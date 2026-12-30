(() => {
  const canvas = document.getElementById("jeu-canvas");
  const ctx = canvas.getContext("2d");
  const affPieces = document.getElementById("jeu-pieces");
  const affStatut = document.getElementById("jeu-statut");
  const affTimer = document.getElementById("jeu-timer");
  const selectNiv = document.getElementById("select-niveau");
  const son = new Audio("assets/Wilhelm_scream.mp3");
  son.preload = "auto";
  son.volume = 1;

  const L = canvas.width;
  const H = canvas.height;
  const NIVEAUX = [
    {
      w: 1750, h: H, dep: { x: 40, y: 200 }, ciel: "#bae6fd", col: "#86efac", bonus: 250,
      plats: [
        { x: 0, y: 260, w: 380, h: 40 }, { x: 440, y: 260, w: 300, h: 40 },
        { x: 230, y: 190, w: 110, h: 18 }, { x: 520, y: 180, w: 120, h: 18 },
        { x: 800, y: 220, w: 160, h: 80 }, { x: 1020, y: 260, w: 320, h: 40 },
        { x: 1120, y: 175, w: 110, h: 18 }, { x: 1400, y: 260, w: 350, h: 40 }
      ],
      drap: { x: 1650, y: 140, w: 12, h: 120 },
      pcs: [
        { x: 270, y: 160 }, { x: 305, y: 160 }, { x: 565, y: 150 }, { x: 600, y: 150 },
        { x: 880, y: 190 }, { x: 1160, y: 145 }, { x: 1195, y: 145 }, { x: 1480, y: 225 }
      ],
      enns: [
        { x: 470, y: 236, w: 26, h: 24, vx: 1.5, minX: 445, maxX: 710 },
        { x: 1060, y: 236, w: 26, h: 24, vx: 1.8, minX: 1025, maxX: 1310 }
      ]
    },
    {
      w: 2100, h: H, dep: { x: 40, y: 200 }, ciel: "#fed7aa", col: "#fb923c", bonus: 500,
      plats: [
        { x: 0, y: 260, w: 260, h: 40 }, { x: 330, y: 225, w: 140, h: 18 },
        { x: 540, y: 185, w: 150, h: 18 }, { x: 760, y: 245, w: 310, h: 55 },
        { x: 870, y: 165, w: 100, h: 18 }, { x: 1140, y: 215, w: 130, h: 18 },
        { x: 1340, y: 255, w: 320, h: 45 }, { x: 1450, y: 170, w: 110, h: 18 },
        { x: 1730, y: 220, w: 120, h: 18 }, { x: 1900, y: 255, w: 200, h: 45 }
      ],
      drap: { x: 2010, y: 135, w: 12, h: 120 },
      pcs: [
        { x: 380, y: 195 }, { x: 420, y: 195 }, { x: 615, y: 155 }, { x: 920, y: 135 },
        { x: 1205, y: 185 }, { x: 1485, y: 140 }, { x: 1525, y: 140 }, { x: 1790, y: 190 }
      ],
      enns: [
        { x: 780, y: 221, w: 26, h: 24, vx: 2.1, minX: 765, maxX: 1040 },
        { x: 1360, y: 231, w: 26, h: 24, vx: 2.2, minX: 1345, maxX: 1630 },
        { x: 1465, y: 146, w: 26, h: 24, vx: 1.4, minX: 1452, maxX: 1532 }
      ]
    },
    {
      w: 2200, h: H, dep: { x: 40, y: 200 }, ciel: "#0f172a", col: "#1e293b", bonus: 750,
      plats: [
        { x: 0, y: 260, w: 280, h: 40 }, { x: 350, y: 225, w: 120, h: 18 },
        { x: 540, y: 180, w: 120, h: 18 }, { x: 730, y: 235, w: 150, h: 65 },
        { x: 960, y: 195, w: 130, h: 18 }, { x: 1170, y: 250, w: 290, h: 50 },
        { x: 1260, y: 165, w: 110, h: 18 }, { x: 1540, y: 215, w: 130, h: 18 },
        { x: 1750, y: 175, w: 120, h: 18 }, { x: 1940, y: 245, w: 260, h: 55 }
      ],
      drap: { x: 2090, y: 125, w: 12, h: 120 },
      pcs: [
        { x: 410, y: 195 }, { x: 600, y: 150 }, { x: 805, y: 205 }, { x: 1025, y: 165 },
        { x: 1315, y: 135 }, { x: 1605, y: 185 }, { x: 1810, y: 145 }, { x: 2020, y: 215 }
      ],
      enns: [
        { x: 745, y: 211, w: 26, h: 24, vx: 2.0, minX: 735, maxX: 850 },
        { x: 1190, y: 226, w: 26, h: 24, vx: 2.5, minX: 1175, maxX: 1425 },
        { x: 1960, y: 221, w: 26, h: 24, vx: 2.1, minX: 1945, maxX: 2060 }
      ]
    },
    {
      w: L, h: 920, dep: { x: 60, y: 810 }, ciel: "#1e1b4b", col: "#312e81", bonus: 1000,
      plats: [
        { x: 0, y: 870, w: 510, h: 50 }, { x: 310, y: 790, w: 160, h: 18 },
        { x: 90, y: 710, w: 170, h: 18 }, { x: 290, y: 630, w: 170, h: 18 },
        { x: 70, y: 550, w: 180, h: 18 }, { x: 270, y: 470, w: 170, h: 18 },
        { x: 80, y: 390, w: 170, h: 18 }, { x: 280, y: 310, w: 170, h: 18 },
        { x: 100, y: 230, w: 170, h: 18 }, { x: 250, y: 150, w: 220, h: 22 }
      ],
      drap: { x: 420, y: 30, w: 12, h: 120 },
      pcs: [
        { x: 390, y: 760 }, { x: 175, y: 680 }, { x: 375, y: 600 }, { x: 160, y: 520 },
        { x: 355, y: 440 }, { x: 165, y: 360 }, { x: 365, y: 280 }, { x: 185, y: 200 }
      ],
      enns: [
        { x: 110, y: 526, w: 26, h: 24, vx: 1.6, minX: 75, maxX: 220 },
        { x: 100, y: 366, w: 26, h: 24, vx: 1.8, minX: 85, maxX: 220 }
      ]
    },
    {
      w: 4200, h: H, dep: { x: 40, y: 200 }, ciel: "#7f1d1d", col: "#450a0a", bonus: 1500,
      plats: [
        { x: 0, y: 260, w: 260, h: 40 },
        { x: 330, y: 225, w: 120, h: 18 },
        { x: 520, y: 185, w: 120, h: 18 },
        { x: 710, y: 245, w: 280, h: 55 },
        { x: 800, y: 165, w: 95, h: 18 },
        { x: 1060, y: 215, w: 115, h: 18 },
        { x: 1250, y: 175, w: 115, h: 18 },
        { x: 1440, y: 250, w: 300, h: 50 },
        { x: 1540, y: 165, w: 100, h: 18 },
        { x: 1820, y: 215, w: 110, h: 18 },
        { x: 2000, y: 175, w: 110, h: 18 },
        { x: 2180, y: 145, w: 110, h: 18 },
        { x: 2370, y: 245, w: 320, h: 55 },
        { x: 2480, y: 160, w: 100, h: 18 },
        { x: 2770, y: 210, w: 110, h: 18 },
        { x: 2950, y: 170, w: 105, h: 18 },
        { x: 3130, y: 245, w: 300, h: 55 },
        { x: 3230, y: 165, w: 100, h: 18 },
        { x: 3510, y: 210, w: 110, h: 18 },
        { x: 3690, y: 170, w: 110, h: 18 },
        { x: 3880, y: 245, w: 320, h: 55 }
      ],
      drap: { x: 4090, y: 125, w: 12, h: 120 },
      pcs: [
        { x: 390, y: 195 }, { x: 580, y: 155 }, { x: 848, y: 135 },
        { x: 1118, y: 185 }, { x: 1308, y: 145 }, { x: 1590, y: 135 },
        { x: 1875, y: 185 }, { x: 2055, y: 145 }, { x: 2235, y: 115 },
        { x: 2530, y: 130 }, { x: 2825, y: 180 }, { x: 3002, y: 140 },
        { x: 3280, y: 135 }, { x: 3960, y: 215 }
      ],
      enns: [
        { x: 730, y: 221, w: 26, h: 24, vx: 2.2, minX: 715, maxX: 960 },
        { x: 1460, y: 226, w: 26, h: 24, vx: 2.4, minX: 1445, maxX: 1710 },
        { x: 2390, y: 221, w: 26, h: 24, vx: 2.5, minX: 2375, maxX: 2660 },
        { x: 2485, y: 136, w: 26, h: 24, vx: 1.5, minX: 2480, maxX: 2554 },
        { x: 3150, y: 221, w: 26, h: 24, vx: 2.6, minX: 3135, maxX: 3400 },
        { x: 3900, y: 221, w: 26, h: 24, vx: 2.3, minX: 3885, maxX: 4050 }
      ]
    }
  ];
  const pepites = [
    { x: -4, y: -3 }, { x: 3, y: -4 }, { x: 4, y: 3 }, { x: -3, y: 4 }, { x: 0, y: 1 }
  ];
  const t = { g: false, d: false, s: false };
  let idx = 0;
  let j = null;
  let camX = 0;
  let camY = 0;
  let pcs = [];
  let enns = [];
  let etatP = "en_cours";
  let t0 = 0;
  let ms = 0;
  let actif = false;
  let idA = null;

  const URL_FIREBASE = new Array(
    "https://lasntcbien-default-rtdb",
    "europe-west1",
    "firebasedatabase",
    "app"
  ).join(".");

  const CLE_PSEUDO = "cookie_clicker_pseudo_v1";
  const EST_MOBILE = window.matchMedia("(pointer: coarse)").matches
    || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const RACINE_LB = EST_MOBILE ? "leaderboard_mobile" : "leaderboard_pc";
  const champPseudo = document.getElementById("input-pseudo");
  const titreLb = document.getElementById("titre-leaderboard");
  const listeLb = document.getElementById("liste-leaderboard");

  if (champPseudo) {
    try { champPseudo.value = localStorage.getItem(CLE_PSEUDO) || ""; } catch (e) {}
    champPseudo.addEventListener("input", () => {
      try { localStorage.setItem(CLE_PSEUDO, champPseudo.value.trim()); } catch (e) {}
    });
  }

  const cri = () => {
    son.currentTime = 0;
    son.play().catch(() => {});
  };
  const fmt = (v) => {
    const d = Math.floor(Math.max(0, Math.round(v)) / 100);
    return String(Math.floor(d / 600)).padStart(2, "0") + ":"
      + String(Math.floor((d % 600) / 10)).padStart(2, "0") + "." + (d % 10);
  };
  const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const lirePseudo = () => {
    if (window.utilisateurConnecte) return String(window.utilisateurConnecte).slice(0, 16);
    const val = champPseudo ? champPseudo.value.trim() : "";
    return (val || "Anonyme").slice(0, 16);
  };
  const urlLb = (n) => URL_FIREBASE + "/" + RACINE_LB + "/niveau_" + (n + 1) + ".json";
  const majTitreLb = () => {
    if (!titreLb) return;
    titreLb.textContent = "Top 10 " + (EST_MOBILE ? "Téléphone" : "PC") + " — Niveau " + (idx + 1);
  };
  const msgLb = (texte) => {
    if (!listeLb) return;
    listeLb.textContent = "";
    const li = document.createElement("li");
    li.textContent = texte;
    listeLb.appendChild(li);
  };

  async function chargerLb(n = idx) {
    majTitreLb();
    if (!listeLb) return;
    const ctrl = new AbortController();
    const chrono = setTimeout(() => ctrl.abort(), 6000);
    try {
      const rep = await fetch(urlLb(n), { cache: "no-store", signal: ctrl.signal });
      if (!rep.ok) throw new Error("HTTP " + rep.status);
      const data = await rep.json();
      if (n !== idx) return;
      const scores = data
        ? Object.values(data).filter((s) => s && typeof s.tempsMs === "number")
        : [];
      scores.sort((a, b) => a.tempsMs - b.tempsMs);
      const top10 = scores.slice(0, 10);
      listeLb.textContent = "";
      if (top10.length === 0) {
        msgLb("Aucun temps enregistré pour ce niveau.");
        return;
      }
      for (const s of top10) {
        const li = document.createElement("li");
        li.textContent = String(s.pseudo || "Anonyme") + " — " + fmt(s.tempsMs);
        listeLb.appendChild(li);
      }
    } catch (e) {
      msgLb("Classement indisponible (" + e.message + ")");
    } finally {
      clearTimeout(chrono);
    }
  }

  async function envoyerScore(n, dureeMs) {
    if (!window.utilisateurConnecte) {
      msgLb("Connecte-toi à un compte pour enregistrer ton temps.");
      return;
    }
    const pseudo = String(window.utilisateurConnecte).slice(0, 16);
    const tempsMs = Math.max(1000, Math.min(3600000, Math.round(dureeMs)));
    try {
      const rep = await fetch(urlLb(n), { cache: "no-store" });
      if (!rep.ok) throw new Error("HTTP " + rep.status);
      const data = await rep.json();
      const scores = data
        ? Object.values(data)
            .filter((s) => s && typeof s.tempsMs === "number")
            .map((s) => ({
              pseudo: String(s.pseudo || "Anonyme").slice(0, 16),
              tempsMs: Math.max(1000, Math.min(3600000, Math.round(s.tempsMs)))
            }))
        : new Array();
      scores.push({ pseudo, tempsMs });
      scores.sort((a, b) => a.tempsMs - b.tempsMs);
      const top10 = scores.slice(0, 10);
      if (top10.some((s) => s.pseudo === pseudo && s.tempsMs === tempsMs)) {
        const put = await fetch(urlLb(n), {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(top10)
        });
        if (!put.ok) throw new Error("HTTP " + put.status);
      }
      await chargerLb(n);
    } catch (e) {
      msgLb("Erreur d'envoi (" + e.message + ")");
    }
  }

const hud = () => {
affPieces.textContent = pcs.filter((p) => p.prise).length + " / " + pcs.length;
affTimer.textContent = fmt(ms);
affStatut.textContent = etatP === "gagne"
? "Niveau " + (idx + 1) + " fini en " + fmt(ms) + " !"
: etatP === "perdu" ? "Perdu ! Espace ou Rejouer" : "Niveau " + (idx + 1) + " / " + NIVEAUX.length;
};
let niveauCustom = null;

const charger = (n) => {
  idx = Math.max(0, Math.min(NIVEAUX.length - 1, n));
  selectNiv.value = String(idx);
  const niv = niveauCustom || NIVEAUX[idx];
  j = { x: niv.dep.x, y: niv.dep.y, w: 26, h: 32, vx: 0, vy: 0, sol: false };
  camX = 0;
  camY = Math.max(0, Math.min(niv.h - H, j.y - H * 0.6));
  pcs = niv.pcs.map((p) => ({ x: p.x, y: p.y, prise: false }));
  enns = niv.enns.map((e) => ({ ...e, actif: true }));
  etatP = "en_cours";
  t0 = 0;
  ms = 0;
  hud();
  if (!niveauCustom) chargerLb(idx);
};

const finir = (r) => {
  if (etatP !== "en_cours") return;
  ms = t0 > 0 ? performance.now() - t0 : 0;
  etatP = r;
  if (r === "gagne") {
    const niv = niveauCustom || NIVEAUX[idx];
    window.ajouter(niv.bonus);
    if (!niveauCustom) envoyerScore(idx, ms);
  }
  hud();
};

const boucle = () => {
  if (!actif) return;
  const niv = niveauCustom || NIVEAUX[idx];
  if (etatP === "en_cours") {
    if (t0 === 0 && (t.g || t.d || t.s)) {
      t0 = performance.now();
    }
    ms = t0 > 0 ? performance.now() - t0 : 0;
    j.vx = (t.d ? 4.2 : 0) - (t.g ? 4.2 : 0);
    if (t.s && j.sol) { j.vy = -11.5; j.sol = false; }
    j.x = Math.max(0, Math.min(niv.w - j.w, j.x + j.vx));
    for (const p of niv.plats) if (hit(j, p)) j.x = j.vx > 0 ? p.x - j.w : p.x + p.w;
    j.vy += 0.6;
    j.y += j.vy;
    j.sol = false;
    for (const p of niv.plats) {
      if (hit(j, p)) {
        if (j.vy > 0) { j.y = p.y - j.h; j.vy = 0; j.sol = true; }
        else if (j.vy < 0) { j.y = p.y + p.h; j.vy = 0; }
      }
    }
    if (j.y > niv.h + 40) { cri(); finir("perdu"); }
    for (const pc of pcs) {
      if (!pc.prise && hit(j, { x: pc.x - 10, y: pc.y - 10, w: 20, h: 20 })) pc.prise = true;
    }
    for (const e of enns) {
      if (!e.actif) continue;
      e.x += e.vx;
      if (e.x < e.minX || e.x + e.w > e.maxX) e.vx *= -1;
      if (hit(j, e)) {
        if (j.vy > 0 && j.y + j.h - j.vy <= e.y + 8) {
          e.actif = false;
          cri();
          j.vy = -8.5;
        } else {
          finir("perdu");
        }
      }
    }
    if (hit(j, niv.drap)) finir("gagne");
    camX = Math.max(0, Math.min(niv.w - L, j.x - L * 0.35));
    const margeHaut = 90;
    const margeBas = 70;
    const posEcranY = j.y - camY;
    if (posEcranY < margeHaut) {
      camY = j.y - margeHaut;
    } else if (posEcranY + j.h > H - margeBas) {
      camY = j.y + j.h - (H - margeBas);
    }
    camY = Math.max(0, Math.min(niv.h - H, camY));
    hud();
  }
  ctx.fillStyle = niv.ciel;
  ctx.fillRect(0, 0, L, H);
  ctx.fillStyle = niv.col;
  for (let i = 0; i < 14; i++) {
    ctx.beginPath();
    ctx.arc(i * 340 - camX * 0.4, H, 120, Math.PI, 0);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(-camX, -camY);
  for (const p of niv.plats) {
    ctx.fillStyle = "#78350f";
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.fillStyle = "#16a34a";
    ctx.fillRect(p.x, p.y, p.w, 8);
  }
  for (const pc of pcs) {
    if (pc.prise) continue;
    ctx.fillStyle = "#c68642";
    ctx.beginPath();
    ctx.arc(pc.x, pc.y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#78350f";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#3e2723";
    for (const q of pepites) {
      ctx.beginPath();
      ctx.arc(pc.x + q.x, pc.y + q.y, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (const e of enns) {
    if (!e.actif) continue;
    ctx.fillStyle = "#7c3aed";
    ctx.fillRect(e.x, e.y, e.w, e.h);
    ctx.fillStyle = "#fff";
    ctx.fillRect(e.x + 5, e.y + 6, 5, 5);
    ctx.fillRect(e.x + 16, e.y + 6, 5, 5);
  }
  ctx.fillStyle = "#334155";
  ctx.fillRect(niv.drap.x, niv.drap.y, 6, niv.drap.h);
  ctx.fillStyle = "#0ea5e9";
  ctx.beginPath();
  ctx.moveTo(niv.drap.x + 6, niv.drap.y);
  ctx.lineTo(niv.drap.x + 48, niv.drap.y + 18);
  ctx.lineTo(niv.drap.x + 6, niv.drap.y + 36);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#0f766e";
  ctx.fillRect(j.x, j.y, j.w, j.h);
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(j.x + 5, j.y + 8, 6, 6);
  ctx.fillRect(j.x + 15, j.y + 8, 6, 6);
  ctx.restore();
  if (etatP !== "en_cours") {
    ctx.fillStyle = "rgba(15,23,42,0.62)";
    ctx.fillRect(0, 0, L, H);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = etatP === "gagne" ? "#fde047" : "#fca5a5";
    ctx.font = "bold 26px system-ui, sans-serif";
    const titreFin = niveauCustom
      ? (niveauCustom.titre || "NIVEAU PERSO") + " TERMINÉ !"
      : "NIVEAU " + (idx + 1) + " TERMINÉ !";
    ctx.fillText(etatP === "gagne" ? titreFin : "PERDU !", L / 2, H / 2 - 14);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "600 15px system-ui, sans-serif";
    ctx.fillText(fmt(ms) + " — Espace ou Rejouer", L / 2, H / 2 + 18);
    ctx.textAlign = "start";
    ctx.textBaseline = "alphabetic";
  }
  idA = requestAnimationFrame(boucle);
};
const blq = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "Space"]);
const onKey = (e, v) => {
const tag = document.activeElement && document.activeElement.tagName;
if (!actif || tag === "INPUT" || tag === "SELECT") return;
if (blq.has(e.code)) e.preventDefault();
if (v && !e.repeat && e.code === "Space" && etatP !== "en_cours") { charger(idx); return; }
if (e.code === "ArrowLeft" || e.code === "KeyA") t.g = v;
if (e.code === "ArrowRight" || e.code === "KeyD") t.d = v;
if (e.code === "ArrowUp" || e.code === "KeyW" || e.code === "Space") t.s = v;
};
window.addEventListener("keydown", (e) => onKey(e, true));
window.addEventListener("keyup", (e) => onKey(e, false));
const zJ = document.getElementById("joystick-zone");
const pJ = document.getElementById("joystick-pouce");
let idD = null;
const mvJ = (cx) => {
const r = zJ.getBoundingClientRect();
const max = r.width / 2 - 22;
const dx = Math.max(-max, Math.min(max, cx - (r.left + r.width / 2)));
pJ.style.transform = "translate(calc(-50% + " + dx + "px), -50%)";
t.g = dx < -10;
t.d = dx > 10;
};
zJ.addEventListener("pointerdown", (e) => {
idD = e.pointerId;
zJ.setPointerCapture(e.pointerId);
mvJ(e.clientX);
});
zJ.addEventListener("pointermove", (e) => { if (e.pointerId === idD) mvJ(e.clientX); });
const endJ = (e) => {
if (e.pointerId !== idD) return;
idD = null;
t.g = false;
t.d = false;
pJ.style.transform = "translate(-50%, -50%)";
};
zJ.addEventListener("pointerup", endJ);
zJ.addEventListener("pointercancel", endJ);
const bS = document.getElementById("btn-saut-mobile");
bS.addEventListener("pointerdown", (e) => { e.preventDefault(); t.s = true; });
bS.addEventListener("pointerup", () => { t.s = false; });
bS.addEventListener("pointercancel", () => { t.s = false; });
bS.addEventListener("pointerleave", () => { t.s = false; });
document.getElementById("btn-jeu-rejouer").addEventListener("click", () => charger(idx));
selectNiv.addEventListener("change", () => {
  selectNiv.blur();
  niveauCustom = null;
  charger(Number(selectNiv.value) || 0);
});
window.chargerNiveauCustom = (objetNiv) => {
  niveauCustom = objetNiv;
  charger(idx);
  if (!actif) {
    actif = true;
    boucle();
  }
};
window.demarrerPlateforme = () => {
  if (!actif) {
    charger(idx);
    actif = true;
    boucle();
  }
};
window.arreterPlateforme = () => {
  actif = false;
  if (idA !== null) cancelAnimationFrame(idA);
};
chargerLb(0);
})();
