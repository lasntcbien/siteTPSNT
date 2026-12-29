(() => {
  const canvas = document.getElementById("snake-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const affScore = document.getElementById("snake-score");
  const affRecord = document.getElementById("snake-record");
  const affStatut = document.getElementById("snake-statut");
  const titreSnakeLb = document.getElementById("titre-snake-leaderboard");
  const listeSnakeLb = document.getElementById("liste-snake-leaderboard");

  const URL_FIREBASE = new Array(
    "https://lasntcbien-default-rtdb",
    "europe-west1",
    "firebasedatabase",
    "app"
  ).join(".");
  const EST_MOBILE = window.matchMedia("(pointer: coarse)").matches
    || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const NOM_LB_SNAKE = EST_MOBILE ? "leaderboard_snake_mobile" : "leaderboard_snake_pc";

  if (titreSnakeLb) {
    titreSnakeLb.textContent = EST_MOBILE
      ? "Top 10 Snake Téléphone (cookies)"
      : "Top 10 Snake PC (cookies)";
  }

  const CLE_RECORD = "cookie_clicker_snake_record_v1";
  const CASE = 20;
  const COLS = Math.floor(canvas.width / CASE);
  const LIGS = Math.floor(canvas.height / CASE);

  let record = 0;
  try {
    record = Math.max(0, parseInt(localStorage.getItem(CLE_RECORD) || "0", 10) || 0);
  } catch (e) {}

  let serpent = new Array();
  let dir = { x: 1, y: 0 };
  let prochaineDir = { x: 1, y: 0 };
  let pomme = { x: 12, y: 8 };
  let score = 0;
  let etat = "attente";
  let actif = false;
  let timer = null;

  const msgSnakeLb = (texte) => {
    if (!listeSnakeLb) return;
    listeSnakeLb.textContent = "";
    const li = document.createElement("li");
    li.textContent = texte;
    listeSnakeLb.appendChild(li);
  };

  async function chargerLbSnake() {
    if (!listeSnakeLb) return;
    const ctrl = new AbortController();
    const chrono = setTimeout(() => ctrl.abort(), 6000);
    try {
      const rep = await fetch(URL_FIREBASE + "/" + NOM_LB_SNAKE + ".json", {
        cache: "no-store",
        signal: ctrl.signal
      });
      if (!rep.ok) throw new Error("HTTP " + rep.status);
      const data = await rep.json();
      const scores = data
        ? Object.values(data).filter((s) => s && typeof s.pommes === "number")
        : new Array();
      scores.sort((a, b) => b.pommes - a.pommes);
      const top10 = scores.slice(0, 10);
      listeSnakeLb.textContent = "";
      if (top10.length === 0) {
        msgSnakeLb("Aucun score enregistré pour le moment.");
        return;
      }
      for (const s of top10) {
        const li = document.createElement("li");
        li.textContent = String(s.pseudo) + " — " + s.pommes + " cookie(s)";
        listeSnakeLb.appendChild(li);
      }
    } catch (e) {
      msgSnakeLb("Classement indisponible (" + e.message + ")");
    } finally {
      clearTimeout(chrono);
    }
  }

  async function envoyerScoreSnake(nbPommes) {
    const count = Math.min(1000, Math.round(nbPommes));
    if (count < 1) return;
    if (!window.utilisateurConnecte) {
      msgSnakeLb("Connecte-toi à un compte pour enregistrer ton score.");
      return;
    }
    const pseudo = String(window.utilisateurConnecte).slice(0, 16);
    try {
      const rep = await fetch(URL_FIREBASE + "/" + NOM_LB_SNAKE + ".json", { cache: "no-store" });
      if (!rep.ok) throw new Error("HTTP " + rep.status);
      const data = await rep.json();
      const scores = data
        ? Object.values(data)
            .filter((s) => s && typeof s.pommes === "number" && s.pseudo)
            .map((s) => ({
              pseudo: String(s.pseudo).slice(0, 16),
              pommes: Math.max(1, Math.min(1000, Math.round(s.pommes)))
            }))
        : new Array();
      scores.push({ pseudo, pommes: count });
      scores.sort((a, b) => b.pommes - a.pommes);
      const top10 = scores.slice(0, 10);
      if (top10.some((s) => s.pseudo === pseudo && s.pommes === count)) {
        const put = await fetch(URL_FIREBASE + "/" + NOM_LB_SNAKE + ".json", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(top10)
        });
        if (!put.ok) throw new Error("HTTP " + put.status);
      }
      await chargerLbSnake();
    } catch (e) {
      msgSnakeLb("Erreur d'envoi (" + e.message + ")");
    }
  }

  function majHud() {
    if (affScore) affScore.textContent = String(score);
    if (affRecord) affRecord.textContent = String(record);
    if (!affStatut) return;
    if (etat === "perdu") {
      affStatut.textContent = "Perdu ! Espace ou Rejouer";
    } else if (etat === "attente") {
      affStatut.textContent = "Flèches ou ZQSD pour démarrer";
    } else {
      affStatut.textContent = "+25 points par cookie mangé";
    }
  }

  function placerPomme() {
    for (let k = 0; k < 200; k++) {
      const x = Math.floor(Math.random() * COLS);
      const y = Math.floor(Math.random() * LIGS);
      if (!serpent.some((s) => s.x === x && s.y === y)) {
        pomme = { x, y };
        return;
      }
    }
  }

  function dessiner() {
    ctx.fillStyle = "#14532d";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#166534";
    for (let y = 0; y < LIGS; y++) {
      for (let x = 0; x < COLS; x++) {
        if ((x + y) % 2 === 0) {
          ctx.fillRect(x * CASE, y * CASE, CASE, CASE);
        }
      }
    }

    const px = pomme.x * CASE + CASE / 2;
    const py = pomme.y * CASE + CASE / 2;
    ctx.fillStyle = "#c68642";
    ctx.beginPath();
    ctx.arc(px, py, CASE * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3e2723";
    ctx.fillRect(px - 3, py - 3, 2, 2);
    ctx.fillRect(px + 2, py - 1, 2, 2);
    ctx.fillRect(px - 1, py + 2, 2, 2);

    serpent.forEach((seg, index) => {
      ctx.fillStyle = index === 0 ? "#4ade80" : "#22c55e";
      ctx.fillRect(seg.x * CASE + 1, seg.y * CASE + 1, CASE - 2, CASE - 2);
    });

    if (etat === "perdu") {
      ctx.fillStyle = "rgba(15, 23, 42, 0.65)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#fca5a5";
      ctx.font = "bold 26px system-ui, sans-serif";
      ctx.fillText("PERDU !", canvas.width / 2, canvas.height / 2 - 14);
      ctx.fillStyle = "#f8fafc";
      ctx.font = "600 15px system-ui, sans-serif";
      ctx.fillText("Cookies : " + score + " — Espace ou Rejouer", canvas.width / 2, canvas.height / 2 + 16);
      ctx.textAlign = "start";
      ctx.textBaseline = "alphabetic";
    }
  }

  function arreterBoucle() {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  }

  function planifierTick() {
    arreterBoucle();
    if (!actif || etat !== "en_cours") return;
    const delai = Math.max(70, 145 - score * 3);
    timer = setTimeout(tick, delai);
  }

  function tick() {
    if (!actif || etat !== "en_cours") return;
    dir = { x: prochaineDir.x, y: prochaineDir.y };
    const tete = { x: serpent[0].x + dir.x, y: serpent[0].y + dir.y };

    const horsGrille = tete.x < 0 || tete.x >= COLS || tete.y < 0 || tete.y >= LIGS;
    const mange = tete.x === pomme.x && tete.y === pomme.y;
    const corpsAVerifier = mange ? serpent : serpent.slice(0, serpent.length - 1);
    const autoCollision = corpsAVerifier.some((s) => s.x === tete.x && s.y === tete.y);

    if (horsGrille || autoCollision) {
      etat = "perdu";
      envoyerScoreSnake(score);
      majHud();
      dessiner();
      return;
    }

    serpent.unshift(tete);
    if (mange) {
      score += 1;
      if (score > record) {
        record = score;
        try { localStorage.setItem(CLE_RECORD, String(record)); } catch (e) {}
      }
      if (typeof window.ajouter === "function") window.ajouter(25);
      placerPomme();
      majHud();
    } else {
      serpent.pop();
    }

    dessiner();
    planifierTick();
  }

  function reinit() {
    arreterBoucle();
    const cx = Math.floor(COLS / 2);
    const cy = Math.floor(LIGS / 2);
    serpent = new Array(
      { x: cx, y: cy },
      { x: cx - 1, y: cy },
      { x: cx - 2, y: cy }
    );
    dir = { x: 1, y: 0 };
    prochaineDir = { x: 1, y: 0 };
    score = 0;
    etat = "attente";
    placerPomme();
    majHud();
    dessiner();
  }

  function changerDirection(dx, dy) {
    if (!actif) return;
    if (etat === "perdu") {
      reinit();
    }
    if (etat === "attente") {
      if (dx === -1 && dy === 0) return;
      dir = { x: dx, y: dy };
      prochaineDir = { x: dx, y: dy };
      etat = "en_cours";
      majHud();
      planifierTick();
      return;
    }
    if (dx === -dir.x && dy === -dir.y) return;
    prochaineDir = { x: dx, y: dy };
  }

  const touchesBloquees = new Set(new Array("ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"));
  window.addEventListener("keydown", (e) => {
    const tag = document.activeElement && document.activeElement.tagName;
    if (!actif || tag === "INPUT" || tag === "SELECT") return;
    if (touchesBloquees.has(e.code)) e.preventDefault();
    if (e.code === "Space" && etat === "perdu") {
      reinit();
      return;
    }
    if (e.code === "ArrowUp" || e.code === "KeyW") changerDirection(0, -1);
    else if (e.code === "ArrowDown" || e.code === "KeyS") changerDirection(0, 1);
    else if (e.code === "ArrowLeft" || e.code === "KeyA") changerDirection(-1, 0);
    else if (e.code === "ArrowRight" || e.code === "KeyD") changerDirection(1, 0);
  });

  const lierBouton = (id, dx, dy) => {
    const btn = document.getElementById(id);
    if (!btn) return;
    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      changerDirection(dx, dy);
    });
  };
  lierBouton("snake-haut", 0, -1);
  lierBouton("snake-bas", 0, 1);
  lierBouton("snake-gauche", -1, 0);
  lierBouton("snake-droite", 1, 0);

  const btnRejouer = document.getElementById("btn-snake-rejouer");
  if (btnRejouer) btnRejouer.addEventListener("click", reinit);

window.demarrerSnake = () => {
chargerLbSnake();
if (!actif) {
actif = true;
reinit();
}
};
window.arreterSnake = () => {
actif = false;
arreterBoucle();
};
chargerLbSnake();
})();