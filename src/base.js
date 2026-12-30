(() => {
  const CLE_SAVE = "cookie_clicker_sauvegarde_v1";
  let etat = { points: 0, plus2Debloque: false };
  try {
    const brut = localStorage.getItem(CLE_SAVE) || window.name;
    if (brut) {
      const p = JSON.parse(brut);
      if (p && typeof p.points === "number") {
        etat = {
          points: Math.max(0, p.points),
          plus2Debloque: Boolean(p.plus2Debloque)
        };
      }
    }
  } catch (e) {}

  const el = (id) => document.getElementById(id);
  const scoreVal = el("score-val");
  const btnPlus2 = el("btn-plus2");
  const btnAchat = el("btn-achat");
  const btnSalut = el("btn-salut");
  const btnSnake = el("btn-snake");
  const btnJeu = el("btn-jeu");
  const btnTank = el("btn-tank");
  const btnCourse = el("btn-course");
  const zoneVideo = el("zone-video");
  const zoneSnake = el("zone-snake");
  const zoneJeu = el("zone-jeu");
  const zoneTank = el("zone-tank");
  const zoneCourse = el("zone-course");
  const videoEl = el("video-recompense");
  const videoStatut = el("video-statut");

  const sauver = () => {
    const json = JSON.stringify(etat);
    try { localStorage.setItem(CLE_SAVE, json); } catch (e) {}
    try { window.name = json; } catch (e) {}
  };

  const majUi = () => {
    if (scoreVal) scoreVal.textContent = String(etat.points);
    if (btnPlus2) btnPlus2.disabled = !etat.plus2Debloque;
    if (btnAchat) {
      btnAchat.disabled = etat.plus2Debloque || etat.points < 100;
      btnAchat.classList.toggle("achete", etat.plus2Debloque);
      btnAchat.textContent = etat.plus2Debloque ? "+2 débloqué" : "Débloquer +2 (100)";
    }
    if (btnSalut) btnSalut.disabled = etat.points < 1000;
    if (btnSnake) btnSnake.disabled = etat.points < 1500;
    if (btnJeu) btnJeu.disabled = etat.points < 2500;
    if (btnTank) btnTank.disabled = etat.points < 4000;
    if (btnCourse) btnCourse.disabled = etat.points < 5000;
  };

  window.ajouter = (v) => {
    etat.points = Math.max(0, etat.points + v);
    sauver();
    majUi();
  };

  const fermerAutres = (garder) => {
    if (garder !== "video") {
      if (zoneVideo) zoneVideo.style.display = "none";
      if (videoEl) videoEl.pause();
    }
    if (garder !== "snake") {
      if (zoneSnake) zoneSnake.style.display = "none";
      if (typeof window.arreterSnake === "function") window.arreterSnake();
    }
    if (garder !== "jeu") {
      if (zoneJeu) zoneJeu.style.display = "none";
      if (typeof window.arreterPlateforme === "function") window.arreterPlateforme();
    }
    if (garder !== "tank") {
      if (zoneTank) zoneTank.style.display = "none";
      if (typeof window.arreterChars === "function") window.arreterChars();
    }
    if (garder !== "course") {
      if (zoneCourse) zoneCourse.style.display = "none";
      if (typeof window.arreterCourse === "function") window.arreterCourse();
    }
  };

  const confettis = () => {
    const c = el("confetti-canvas");
    if (!c) return;
    const cx = c.getContext("2d");
    c.width = window.innerWidth;
    c.height = window.innerHeight;
    const cols = new Array("#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#a855f7");
    const grains = Array.from({ length: 80 }, () => ({
      x: Math.random() * c.width,
      y: -10 - Math.random() * 120,
      vy: 2 + Math.random() * 3,
      vx: (Math.random() - 0.5) * 2,
      col: cols[Math.floor(Math.random() * cols.length)]
    }));
    let f = 0;
    const step = () => {
      cx.clearRect(0, 0, c.width, c.height);
      for (const g of grains) {
        g.x += g.vx;
        g.y += g.vy;
        cx.fillStyle = g.col;
        cx.fillRect(g.x, g.y, 7, 7);
      }
      if (++f < 150) requestAnimationFrame(step);
      else cx.clearRect(0, 0, c.width, c.height);
    };
    step();
  };

  el("btn-plus1").addEventListener("click", () => window.ajouter(1));
  btnPlus2.addEventListener("click", () => { if (etat.plus2Debloque) window.ajouter(2); });
  btnAchat.addEventListener("click", () => {
    if (!etat.plus2Debloque && etat.points >= 100) {
      etat.plus2Debloque = true;
      window.ajouter(-100);
    }
  });
  el("btn-plus100").addEventListener("click", () => window.ajouter(100));
  el("btn-reset").addEventListener("click", () => {
    etat = { points: 0, plus2Debloque: false };
    sauver();
    majUi();
  });
  btnSalut.addEventListener("click", () => {
    fermerAutres("video");
    zoneVideo.style.display = "block";
    confettis();
    if (videoStatut) videoStatut.textContent = "";
    videoEl.play().catch(() => {
      if (videoStatut) videoStatut.textContent = "Clique sur Lecture dans le lecteur vidéo.";
    });
  });
  if (btnSnake) {
    btnSnake.addEventListener("click", () => {
      fermerAutres("snake");
      if (zoneSnake) zoneSnake.style.display = "block";
      if (typeof window.demarrerSnake === "function") window.demarrerSnake();
    });
  }
  btnJeu.addEventListener("click", () => {
    fermerAutres("jeu");
    zoneJeu.style.display = "block";
    if (typeof window.demarrerPlateforme === "function") window.demarrerPlateforme();
  });
  btnTank.addEventListener("click", () => {
    fermerAutres("tank");
    zoneTank.style.display = "block";
    if (typeof window.demarrerChars === "function") window.demarrerChars();
  });
  if (btnCourse) {
    btnCourse.addEventListener("click", () => {
      fermerAutres("course");
      if (zoneCourse) zoneCourse.style.display = "block";
      if (typeof window.demarrerCourse === "function") window.demarrerCourse();
    });
  }

  majUi();
})();
