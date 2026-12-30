(() => {
  const URL_PEERJS = "https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js";
  const PREFIXE_SALON = "cookie-course-";
  const monId = "c_" + Math.random().toString(36).slice(2, 12);

  let peer = null;
  let codeSalon = null;
  let estHote = false;
  let connVersHote = null;
  const clientsHote = new Map();
  let timerEnvoi = null;
  let timerNettoyage = null;
  let adversaires = {};

  function majStatut(texte) {
    const el = document.getElementById("course-multi-statut");
    if (el) el.textContent = texte;
  }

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
    balise.addEventListener("error", () => majStatut("Impossible de charger PeerJS"), { once: true });
  }

  function majCompteur() {
    if (!codeSalon) return;
    const nb = Object.keys(adversaires).length + 1;
    majStatut("Salon " + codeSalon + " (" + nb + " pilote" + (nb > 1 ? "s" : "") + ")");
  }

  function traiterMessage(msg, idExpediteur) {
    if (!msg || typeof msg !== "object" || msg.auteur === monId) return;
    if (msg.type === "pos" && msg.etat) {
      adversaires[msg.auteur] = { ...msg.etat, id: msg.auteur, maj: Date.now() };
      majCompteur();
    } else if (msg.type === "depart") {
      delete adversaires[msg.auteur];
      majCompteur();
    }
    if (estHote) {
      for (const [id, conn] of clientsHote.entries()) {
        if (id !== idExpediteur && conn.open) conn.send(msg);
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

  function nettoyer() {
    const t = Date.now();
    let change = false;
    for (const id of Object.keys(adversaires)) {
      if (t - (adversaires[id].maj || 0) > 6000) {
        delete adversaires[id];
        change = true;
      }
    }
    if (change) majCompteur();
  }

  function arreter() {
    if (codeSalon) diffuser({ type: "depart", auteur: monId });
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
    majStatut("Hors salon");
  }

  function lancerEnvoi(lireEtat) {
    const envoyer = () => {
      if (!codeSalon) return;
      const b = lireEtat();
      diffuser({
        type: "pos",
        auteur: monId,
        etat: {
          pseudo: String(b.pseudo || "Pilote").slice(0, 16),
          s: Math.round(b.s * 1000) / 1000,
          lat: Math.round(b.lat * 100) / 100,
          tour: b.tour || 1,
          fini: Boolean(b.fini)
        }
      });
    };
    envoyer();
    timerEnvoi = setInterval(envoyer, 50);
    timerNettoyage = setInterval(nettoyer, 1000);
  }

  function ouvrirEnClient(code, lireEtat) {
    estHote = false;
    const p = new Peer();
    peer = p;
    p.on("open", () => {
      if (peer !== p) return;
      const conn = p.connect(PREFIXE_SALON + code, { reliable: false });
      connVersHote = conn;
      conn.on("open", () => {
        if (peer !== p) return;
        majCompteur();
        lancerEnvoi(lireEtat);
      });
      conn.on("data", (msg) => traiterMessage(msg, conn.peer));
      conn.on("close", () => {
        if (peer === p) majStatut("Hôte déconnecté");
      });
    });
    p.on("error", (err) => {
      if (peer === p) majStatut("Erreur P2P (" + err.type + ")");
    });
  }

  function demarrer(codeBrut, lireEtat) {
    arreter();
    const code = String(codeBrut || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
    if (code.length < 3) return null;
    codeSalon = code;
    if (typeof window.Peer !== "function") {
      majStatut("Chargement de PeerJS...");
      chargerPeerJS(() => {
        if (codeSalon === code) demarrer(code, lireEtat);
      });
      return codeSalon;
    }
    estHote = true;
    majStatut("Connexion au salon " + code + "...");
    const p = new Peer(PREFIXE_SALON + code);
    peer = p;
    p.on("open", () => {
      if (peer !== p) return;
      majCompteur();
      lancerEnvoi(lireEtat);
    });
    p.on("connection", (conn) => {
      if (peer !== p) return;
      clientsHote.set(conn.peer, conn);
      conn.on("data", (msg) => traiterMessage(msg, conn.peer));
      conn.on("close", () => {
        clientsHote.delete(conn.peer);
        majCompteur();
      });
    });
    p.on("error", (err) => {
      if (peer !== p) return;
      if (err.type === "unavailable-id") {
        p.destroy();
        ouvrirEnClient(code, lireEtat);
      } else {
        majStatut("Erreur P2P (" + err.type + ")");
      }
    });
    return codeSalon;
  }

  window.addEventListener("beforeunload", arreter);
  window.CourseMulti = {
    demarrer,
    arreter,
    lireAdversaires: () => Object.values(adversaires),
    estActif: () => Boolean(codeSalon)
  };
})();