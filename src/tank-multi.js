(() => {
    const URL_PEERJS = [
    "https://unpkg",
    "com/peerjs@1.5.4/dist/peerjs.min.js"
  ].join(".");

  function chargerPeerJS(quandPret) {
    if (typeof window.Peer === "function") {
      quandPret();
      return;
    }
    let balise = document.getElementById("script-peerjs");
    if (!balise) {
      balise = document.createElement("script");
      balise.id = "script-peerjs";
      balise.src = URL_PEERJS;
      document.head.appendChild(balise);
    }
    balise.addEventListener("load", quandPret, { once: true });
    balise.addEventListener("error", () => {
      majStatut("Impossible de charger PeerJS");
    }, { once: true });
  }
  const PREFIXE_SALON = "cookie-tank-";
  const monId = "j_" + Math.random().toString(36).slice(2, 12);

  let peer = null;
  let codeSalon = null;
  let estHote = false;
  let connVersHote = null;
  const clientsHote = new Map();
  let timerEnvoi = null;
  let timerNettoyage = null;
  let adversaires = {};

  function majStatut(texte) {
    const el = document.getElementById("tank-multi-statut");
    if (el) el.textContent = texte;
  }

  function majCompteurSalon() {
    if (!codeSalon) return;
    const nb = Object.keys(adversaires).length + 1;
    const role = estHote ? "hôte" : "client";
    majStatut(`Salon ${codeSalon} (${nb} joueur${nb > 1 ? "s" : ""}, ${role})`);
  }

  function traiterMessage(msg, surTirDistant, idExpediteur) {
    if (!msg || typeof msg !== "object" || msg.auteur === monId) return;

    if (msg.type === "etat" && msg.etat) {
      const e = msg.etat;
      const mort = e.vivant === false || (typeof e.pv === "number" && e.pv <= 0);
      if (mort) {
        delete adversaires[msg.auteur];
      } else {
        adversaires[msg.auteur] = { ...e, id: msg.auteur, maj: Date.now() };
      }
      majCompteurSalon();
    } else if (msg.type === "tir" && msg.tir) {
      surTirDistant(msg.tir);
    } else if (msg.type === "depart") {
      delete adversaires[msg.auteur];
      majCompteurSalon();
    }

    if (estHote) {
      for (const [peerId, conn] of clientsHote.entries()) {
        if (peerId !== idExpediteur && conn.open) {
          conn.send(msg);
        }
      }
    }
  }

  function diffuser(msg) {
    if (estHote) {
      for (const conn of clientsHote.values()) {
        if (conn.open) conn.send(msg);
      }
    } else if (connVersHote && connVersHote.open) {
      connVersHote.send(msg);
    }
  }

  function nettoyerAdversaires() {
    const maintenant = Date.now();
    let change = false;
    for (const [id, adv] of Object.entries(adversaires)) {
      if (maintenant - (adv.maj || 0) > 6000) {
        delete adversaires[id];
        change = true;
      }
    }
    if (change) majCompteurSalon();
  }

  function arreter() {
    if (codeSalon) {
      diffuser({ type: "depart", auteur: monId });
    }
    if (timerEnvoi) clearInterval(timerEnvoi);
    if (timerNettoyage) clearInterval(timerNettoyage);
    timerEnvoi = null;
    timerNettoyage = null;
    if (connVersHote) connVersHote.close();
    connVersHote = null;
    for (const conn of clientsHote.values()) conn.close();
    clientsHote.clear();
    if (peer) peer.destroy();
    peer = null;
    codeSalon = null;
    estHote = false;
    adversaires = {};
  }

  function lancerEnvoiPeriodique(lireEtatLocal) {
    const envoyer = () => {
      if (!codeSalon) return;
      const b = lireEtatLocal();
      diffuser({
        type: "etat",
        auteur: monId,
        etat: {
          pseudo: b.pseudo,
          x: Math.round(b.x * 10) / 10,
          y: Math.round(b.y * 10) / 10,
          angleCorps: Math.round((b.angleCorps || 0) * 100) / 100,
          angleCanon: Math.round((b.angleCanon || 0) * 100) / 100,
          pv: b.pv,
          vivant: Boolean(b.vivant)
        }
      });
    };
    envoyer();
    timerEnvoi = setInterval(envoyer, 45);
    timerNettoyage = setInterval(nettoyerAdversaires, 1000);
  }

  function ouvrirEnClient(code, lireEtatLocal, surTirDistant) {
    estHote = false;
    const p = new Peer();
    peer = p;
    p.on("open", () => {
      if (peer !== p) return;
      const conn = p.connect(PREFIXE_SALON + code, { reliable: false });
      connVersHote = conn;
      conn.on("open", () => {
        if (peer !== p) return;
        majCompteurSalon();
        lancerEnvoiPeriodique(lireEtatLocal);
      });
      conn.on("data", (msg) => traiterMessage(msg, surTirDistant, conn.peer));
      conn.on("close", () => {
        if (peer === p) majStatut("Hôte déconnecté");
      });
    });
    p.on("error", (err) => {
      if (peer === p) majStatut(`Erreur P2P (${err.type})`);
    });
  }

  function demarrer(codeBrut, lireEtatLocal, surTirDistant) {
    arreter();
    const code = String(codeBrut || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
    if (code.length < 3) return null;
        if (typeof window.Peer !== "function") {
      majStatut("Chargement de PeerJS...");
      chargerPeerJS(() => {
        if (codeSalon === code) demarrer(code, lireEtatLocal, surTirDistant);
      });
      return codeSalon;
    }

    codeSalon = code;
    estHote = true;
    majStatut(`Connexion au salon ${code}...`);

    const p = new Peer(PREFIXE_SALON + code);
    peer = p;

    p.on("open", () => {
      if (peer !== p) return;
      majCompteurSalon();
      lancerEnvoiPeriodique(lireEtatLocal);
    });

    p.on("connection", (conn) => {
      if (peer !== p) return;
      clientsHote.set(conn.peer, conn);
      conn.on("data", (msg) => traiterMessage(msg, surTirDistant, conn.peer));
      conn.on("close", () => {
        clientsHote.delete(conn.peer);
        majCompteurSalon();
      });
    });

    p.on("error", (err) => {
      if (peer !== p) return;
      if (err.type === "unavailable-id") {
        p.destroy();
        ouvrirEnClient(code, lireEtatLocal, surTirDistant);
      } else {
        majStatut(`Erreur P2P (${err.type})`);
      }
    });

    return codeSalon;
  }

  function publierTir(x, y, angle) {
    if (!codeSalon) return;
    diffuser({
      type: "tir",
      auteur: monId,
      tir: {
        x: Math.round(x * 10) / 10,
        y: Math.round(y * 10) / 10,
        angle: Math.round(angle * 100) / 100
      }
    });
  }

  window.addEventListener("beforeunload", arreter);
  window.TankMulti = {
    demarrer,
    arreter,
    publierTir,
    lireAdversaires: () => Object.values(adversaires),
    estActif: () => Boolean(codeSalon)
  };
})();
