(() => {
  const URL_FIREBASE = [
    "https://lasntcbien-default-rtdb",
    "europe-west1",
    "firebasedatabase",
    "app"
  ].join(".");

  const monId = "j_" + Math.random().toString(36).slice(2, 12);
  let codeSalon = null;
  let timerEnvoi = null;
  let timerNettoyage = null;
  let fluxSalon = null;
  let dernierEnvoiMs = 0;
  let derniereSignature = "";
  let envoiEnCours = false;
  let tirsVus = new Set();
  let joueursBruts = {};
  let adversaires = {};

  function baseSalon() {
    return `${URL_FIREBASE}/salons_tank/${codeSalon}`;
  }

  function majStatut(texte) {
    const el = document.getElementById("tank-multi-statut");
    if (el) el.textContent = texte;
  }

    function recalculerAdversaires() {
    const maintenant = Date.now();
    const actifs = {};
    for (const [id, j] of Object.entries(joueursBruts)) {
      if (id === monId || !j) continue;
      if (maintenant - (j.maj || 0) > 10000) continue;
      if (j.vivant === false || (typeof j.pv === "number" && j.pv <= 0)) continue;
      actifs[id] = { ...j, id };
    }
    adversaires = actifs;
    if (codeSalon) {
      const nbTotal = Object.keys(adversaires).length + 1;
      majStatut(`Salon ${codeSalon} (${nbTotal} joueur${nbTotal > 1 ? "s" : ""})`);
    }
  }


  function traiterTirs(tirs, surTirDistant) {
    if (!tirs || typeof tirs !== "object") return;
    const maintenant = Date.now();
    for (const [idTir, t] of Object.entries(tirs)) {
      if (!t || typeof t !== "object") continue;
      if (maintenant - (t.maj || 0) > 3000) {
        tirsVus.delete(idTir);
        fetch(`${baseSalon()}/tirs/${idTir}.json`, { method: "DELETE" }).catch(() => {});
        continue;
      }
      if (tirsVus.has(idTir) || t.auteur === monId) continue;
      tirsVus.add(idTir);
      if (maintenant - (t.maj || 0) < 2500) {
        surTirDistant(t);
      }
    }
  }

  function appliquerPatchSSE(chemin, valeur, surTirDistant) {
    if (chemin === "/") {
      joueursBruts = (valeur && valeur.joueurs) || {};
      traiterTirs(valeur && valeur.tirs, surTirDistant);
      recalculerAdversaires();
      return;
    }
    const parts = chemin.split("/").filter(Boolean);
    if (parts[0] === "joueurs" && parts[1]) {
      if (valeur === null) delete joueursBruts[parts[1]];
      else joueursBruts[parts[1]] = valeur;
      recalculerAdversaires();
    } else if (parts[0] === "tirs") {
      if (parts.length === 1 && valeur) {
        traiterTirs(valeur, surTirDistant);
      } else if (parts[1]) {
        if (valeur === null) tirsVus.delete(parts[1]);
        else traiterTirs({ [parts[1]]: valeur }, surTirDistant);
      }
    }
  }

  function arreter() {
    if (timerEnvoi) clearInterval(timerEnvoi);
    if (timerNettoyage) clearInterval(timerNettoyage);
    if (fluxSalon) fluxSalon.close();
    timerEnvoi = null;
    timerNettoyage = null;
    fluxSalon = null;
    if (codeSalon) {
      fetch(`${baseSalon()}/joueurs/${monId}.json`, { method: "DELETE" }).catch(() => {});
    }
    codeSalon = null;
    joueursBruts = {};
    adversaires = {};
    tirsVus = new Set();
    derniereSignature = "";
    dernierEnvoiMs = 0;
  }

  function demarrer(codeBrut, lireEtatLocal, surTirDistant) {
    arreter();
    const code = String(codeBrut || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
    if (code.length < 3) return null;
    codeSalon = code;

    const envoyerPosition = async (forcer = false) => {
      if (!codeSalon || envoiEnCours) return;
      const brut = lireEtatLocal();
      const etat = {
        pseudo: brut.pseudo,
        x: Math.round(brut.x * 10) / 10,
        y: Math.round(brut.y * 10) / 10,
        angleCorps: Math.round((brut.angleCorps || 0) * 100) / 100,
        angleCanon: Math.round((brut.angleCanon || 0) * 100) / 100,
        pv: brut.pv,
        vivant: Boolean(brut.vivant)
      };
      const signature = JSON.stringify(etat);
      const maintenant = Date.now();
      if (!forcer && signature === derniereSignature && maintenant - dernierEnvoiMs < 2500) {
        return;
      }
      envoiEnCours = true;
      derniereSignature = signature;
      dernierEnvoiMs = maintenant;
      try {
        const rep = await fetch(`${baseSalon()}/joueurs/${monId}.json`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...etat, maj: maintenant })
        });
        if (!rep.ok) majStatut(`Erreur écriture Firebase (HTTP ${rep.status})`);
      } catch (e) {
        majStatut(`Erreur réseau (${e.message})`);
      } finally {
        envoiEnCours = false;
      }
    };

    fluxSalon = new EventSource(`${baseSalon()}.json`);
    const onMessageSSE = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg && typeof msg.path === "string") {
          appliquerPatchSSE(msg.path, msg.data, surTirDistant);
        }
      } catch (e) {}
    };
    fluxSalon.addEventListener("put", onMessageSSE);
    fluxSalon.addEventListener("patch", onMessageSSE);

    envoyerPosition(true);
    timerEnvoi = setInterval(() => envoyerPosition(false), 45);
    timerNettoyage = setInterval(recalculerAdversaires, 1000);

    return codeSalon;
  }

  function publierTir(x, y, angle) {
    if (!codeSalon) return;
    fetch(`${baseSalon()}/tirs.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        auteur: monId,
        x: Math.round(x * 10) / 10,
        y: Math.round(y * 10) / 10,
        angle: Math.round(angle * 100) / 100,
        maj: Date.now()
      })
    })
      .then((rep) => (rep.ok ? rep.json() : null))
      .then((res) => {
        if (!res || !res.name || !codeSalon) return;
        const urlCeTir = `${baseSalon()}/tirs/${res.name}.json`;
        setTimeout(() => {
          fetch(urlCeTir, { method: "DELETE" }).catch(() => {});
        }, 3000);
      })
      .catch(() => {});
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
