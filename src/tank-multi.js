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
  let timerLecture = null;
  let tirsVus = new Set();
  let adversaires = {};

  function baseSalon() {
    return `${URL_FIREBASE}/salons_tank/${codeSalon}`;
  }

  function majStatut(texte) {
    const el = document.getElementById("tank-multi-statut");
    if (el) el.textContent = texte;
  }

  function arreter() {
    if (timerEnvoi) clearInterval(timerEnvoi);
    if (timerLecture) clearInterval(timerLecture);
    timerEnvoi = null;
    timerLecture = null;
    if (codeSalon) {
      fetch(`${baseSalon()}/joueurs/${monId}.json`, { method: "DELETE" }).catch(() => {});
    }
    codeSalon = null;
    adversaires = {};
    tirsVus = new Set();
  }

  function demarrer(codeBrut, lireEtatLocal, surTirDistant) {
    arreter();
    const code = String(codeBrut || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
    if (code.length < 3) return null;
    codeSalon = code;

    const envoyerPosition = async () => {
      if (!codeSalon) return;
      const etat = lireEtatLocal();
      try {
        const rep = await fetch(`${baseSalon()}/joueurs/${monId}.json`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...etat, maj: Date.now() })
        });
        if (!rep.ok) {
          majStatut(`Erreur écriture Firebase (HTTP ${rep.status})`);
        }
      } catch (e) {
        majStatut(`Erreur réseau (${e.message})`);
      }
    };

    const lireSalon = async () => {
      if (!codeSalon) return;
      try {
        const rep = await fetch(`${baseSalon()}.json`, { cache: "no-store" });
        if (!rep.ok) {
          majStatut(`Erreur lecture Firebase (HTTP ${rep.status})`);
          return;
        }
        const data = await rep.json();
        const maintenant = Date.now();
        const actifs = {};
        if (data && data.joueurs) {
          for (const [id, j] of Object.entries(data.joueurs)) {
            if (id === monId || !j || maintenant - (j.maj || 0) > 10000) continue;
            actifs[id] = j;
          }
        }
        adversaires = actifs;
        const nbTotal = Object.keys(adversaires).length + 1;
        majStatut(`Salon ${codeSalon} (${nbTotal} joueur${nbTotal > 1 ? "s" : ""})`);

        if (data && data.tirs) {
          for (const [idTir, t] of Object.entries(data.tirs)) {
            if (tirsVus.has(idTir) || !t || t.auteur === monId) continue;
            tirsVus.add(idTir);
            if (maintenant - (t.maj || 0) < 2500) {
              surTirDistant(t);
            }
          }
        }        if (data && data.tirs) {
          for (const [idTir, t] of Object.entries(data.tirs)) {
            if (!t) continue;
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
      } catch (e) {
        majStatut(`Erreur réseau (${e.message})`);
      }
    };

    envoyerPosition();
    lireSalon();
    timerEnvoi = setInterval(envoyerPosition, 90);
    timerLecture = setInterval(lireSalon, 90);

    return codeSalon;
  }

    function publierTir(x, y, angle) {
    if (!codeSalon) return;
    const urlTirs = `${baseSalon()}/tirs.json`;
    fetch(urlTirs, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ auteur: monId, x, y, angle, maj: Date.now() })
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
