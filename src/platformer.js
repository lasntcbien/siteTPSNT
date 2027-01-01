(() => {
  const canvas = document.getElementById("jeu-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const L = canvas.width;
  const H = canvas.height;

  const URL_FIREBASE = new Array(
    "https://lasntcbien-default-rtdb",
    "europe-west1",
    "firebasedatabase",
    "app"
  ).join(".");
  const EST_MOBILE = window.matchMedia("(pointer: coarse)").matches
    || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const RACINE_LB = EST_MOBILE ? "leaderboard_mobile" : "leaderboard_pc";

  const el = (id) => document.getElementById(id);
  const selectNiv = el("select-niveau");
  const affPieces = el("jeu-pieces");
  const affTimer = el("jeu-timer");
  const affStatut = el("jeu-statut");
  const btnRejouer = el("btn-jeu-rejouer");
  const joyZone = el("joystick-zone");
  const joyPouce = el("joystick-pouce");
  const btnSaut = el("btn-saut-mobile");
  const titreLb = el("titre-leaderboard");
  const listeLb = el("liste-leaderboard");

  const audioCri = new Audio("assets/Wilhelm_scream.mp3");
  audioCri.preload = "auto";
  const cri = () => {
    if (typeof window.jouerWilhelm === "function") {
      window.jouerWilhelm();
      return;
    }
    try {
      audioCri.currentTime = 0;
      const p = audioCri.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    } catch (e) {}
  };

  const pepites = new Array(
    { x: -4, y: -3 },
    { x: 3, y: -4 },
    { x: -2, y: 3 },
    { x: 4, y: 2 },
    { x: 0, y: 0 }
  );

  const NIVEAUX = new Array(
    {
      w: 1400,
      h: 300,
      ciel: "#bae6fd",
      col: "#86efac",
      bonus: 250,
      dep: { x: 36, y: 200 },
      drap: { x: 1320, y: 140, w: 12, h: 120 },
      plats: new Array(
        { x: 0, y: 260, w: 360, h: 40 },
        { x: 420, y: 225, w: 180, h: 18 },
        { x: 660, y: 195, w: 190, h: 18 },
        { x: 910, y: 235, w: 190, h: 18 },
        { x: 1150, y: 260, w: 250, h: 40 }
      ),
      pcs: new Array(
        { x: 240, y: 220 },
        { x: 510, y: 185 },
        { x: 755, y: 155 },
        { x: 1005, y: 195 },
        { x: 1230, y: 220 }
      ),
      enns: new Array(
        { x: 690, y: 171, w: 26, h: 24, vx: 1.5, minX: 665, maxX: 845 },
        { x: 940, y: 211, w: 26, h: 24, vx: 1.6, minX: 915, maxX: 1095 }
      )
    },
    {
      w: 1800,
      h: 300,
      ciel: "#a5f3fc",
      col: "#4ade80",
      bonus: 500,
      dep: { x: 36, y: 200 },
      drap: { x: 1710, y: 120, w: 12, h: 120 },
      plats: new Array(
        { x: 0, y: 260, w: 280, h: 40 },
        { x: 340, y: 225, w: 140, h: 18 },
        { x: 550, y: 180, w: 150, h: 18 },
        { x: 770, y: 220, w: 210, h: 18 },
        { x: 1050, y: 175, w: 160, h: 18 },
        { x: 1280, y: 215, w: 190, h: 18 },
        { x: 1530, y: 240, w: 270, h: 60 }
      ),
      pcs: new Array(
        { x: 410, y: 185 },
        { x: 625, y: 140 },
        { x: 875, y: 180 },
        { x: 1130, y: 135 },
        { x: 1375, y: 175 },
        { x: 1610, y: 200 }
      ),
      enns: new Array(
        { x: 800, y: 196, w: 26, h: 24, vx: 1.8, minX: 775, maxX: 975 },
        { x: 1310, y: 191, w: 26, h: 24, vx: 2.0, minX: 1285, maxX: 1465 }
      )
    },
    {
      w: 2100,
      h: 300,
      ciel: "#1e293b",
      col: "#334155",
      bonus: 750,
      dep: { x: 36, y: 200 },
      drap: { x: 2010, y: 120, w: 12, h: 120 },
      plats: new Array(
        { x: 0, y: 260, w: 260, h: 40 },
        { x: 330, y: 220, w: 140, h: 18 },
        { x: 540, y: 180, w: 140, h: 18 },
        { x: 760, y: 150, w: 160, h: 18 },
        { x: 1000, y: 215, w: 220, h: 18 },
        { x: 1300, y: 175, w: 150, h: 18 },
        { x: 1530, y: 215, w: 210, h: 18 },
        { x: 1820, y: 240, w: 280, h: 60 }
      ),
      pcs: new Array(
        { x: 400, y: 180 },
        { x: 610, y: 140 },
        { x: 840, y: 110 },
        { x: 1110, y: 175 },
        { x: 1375, y: 135 },
        { x: 1635, y: 175 },
        { x: 1910, y: 200 }
      ),
      enns: new Array(
        { x: 1030, y: 191, w: 26, h: 24, vx: 2.1, minX: 1005, maxX: 1215 },
        { x: 1560, y: 191, w: 26, h: 24, vx: 2.2, minX: 1535, maxX: 1735 }
      )
    },
    {
      w: 620,
      h: 920,
      ciel: "#c7d2fe",
      col: "#818cf8",
      bonus: 1000,
      dep: { x: 60, y: 820 },
      drap: { x: 470, y: 60, w: 12, h: 120 },
      plats: new Array(
        { x: 0, y: 880, w: 620, h: 40 },
        { x: 180, y: 800, w: 190, h: 18 },
        { x: 360, y: 720, w: 190, h: 18 },
        { x: 140, y: 640, w: 200, h: 18 },
        { x: 60, y: 555, w: 180, h: 18 },
        { x: 260, y: 475, w: 200, h: 18 },
        { x: 370, y: 390, w: 180, h: 18 },
        { x: 150, y: 310, w: 200, h: 18 },
        { x: 90, y: 225, w: 190, h: 18 },
        { x: 310, y: 180, w: 260, h: 22 }
      ),
      pcs: new Array(
        { x: 275, y: 760 },
        { x: 455, y: 680 },
        { x: 240, y: 600 },
        { x: 360, y: 435 },
        { x: 250, y: 270 },
        { x: 390, y: 140 }
      ),
      enns: new Array(
        { x: 170, y: 616, w: 26, h: 24, vx: 1.7, minX: 145, maxX: 335 },
        { x: 290, y: 451, w: 26, h: 24, vx: 1.8, minX: 265, maxX: 455 },
        { x: 180, y: 286, w: 26, h: 24, vx: 1.9, minX: 155, maxX: 345 }
      )
    },
    {
      w: 4200,
      h: 300,
      ciel: "#fde68a",
      col: "#fbbf24",
      bonus: 1500,
      dep: { x: 36, y: 200 },
      drap: { x: 4080, y: 120, w: 12, h: 120 },
      plats: new Array(
        { x: 0, y: 260, w: 320, h: 40 },
        { x: 400, y: 225, w: 190, h: 18 },
        { x: 670, y: 185, w: 190, h: 18 },
        { x: 950, y: 230, w: 240, h: 18 },
        { x: 1280, y: 190, w: 200, h: 18 },
        { x: 1570, y: 225, w: 240, h: 18 },
        { x: 1900, y: 180, w: 210, h: 18 },
        { x: 2200, y: 230, w: 260, h: 18 },
        { x: 2550, y: 190, w: 220, h: 18 },
        { x: 2860, y: 225, w: 250, h: 18 },
        { x: 3200, y: 180, w: 220, h: 18 },
        { x: 3510, y: 220, w: 230, h: 18 },
        { x: 3820, y: 240, w: 380, h: 60 }
      ),
      pcs: new Array(
        { x: 495, y: 185 },
        { x: 765, y: 145 },
        { x: 1070, y: 190 },
        { x: 1380, y: 150 },
        { x: 1690, y: 185 },
        { x: 2005, y: 140 },
        { x: 2330, y: 190 },
        { x: 2660, y: 150 },
        { x: 2985, y: 185 },
        { x: 3310, y: 140 },
        { x: 3625, y: 180 },
        { x: 3960, y: 200 }
      ),
      enns: new Array(
        { x: 990, y: 206, w: 26, h: 24, vx: 2.0, minX: 955, maxX: 1185 },
        { x: 1610, y: 201, w: 26, h: 24, vx: 2.1, minX: 1575, maxX: 1805 },
        { x: 2240, y: 206, w: 26, h: 24, vx: 2.2, minX: 2205, maxX: 2455 },
        { x: 2900, y: 201, w: 26, h: 24, vx: 2.3, minX: 2865, maxX: 3105 },
        { x: 3550, y: 196, w: 26, h: 24, vx: 2.3, minX: 3515, maxX: 3735 }
      )
    }
  );
  NIVEAUX.push(
    {
      w: 2200,
      h: 300,
      ciel: "#7dd3fc",
      col: "#38bdf8",
      bonus: 1800,
      dep: { x: 36, y: 200 },
      drap: { x: 2110, y: 120, w: 12, h: 120 },
      plats: new Array(
        { x: 0, y: 260, w: 260, h: 40 },
        { x: 330, y: 225, w: 170, h: 18 },
        { x: 580, y: 190, w: 160, h: 18 },
        { x: 820, y: 230, w: 190, h: 18 },
        { x: 1090, y: 185, w: 180, h: 18 },
        { x: 1360, y: 220, w: 170, h: 18 },
        { x: 1610, y: 175, w: 180, h: 18 },
        { x: 1870, y: 240, w: 330, h: 60 }
      ),
      pcs: new Array(
        { x: 415, y: 185 },
        { x: 660, y: 150 },
        { x: 915, y: 190 },
        { x: 1180, y: 145 },
        { x: 1445, y: 180 },
        { x: 1700, y: 135 }
      ),
      enns: new Array(
        { x: 380, y: 165, w: 26, h: 24, vx: 1.9, minX: 300, maxX: 520, type: "volant", baseY: 165, pv: 1 },
        { x: 640, y: 135, w: 26, h: 24, vx: 2.1, minX: 560, maxX: 790, type: "volant", baseY: 135, pv: 1 },
        { x: 1010, y: 160, w: 26, h: 24, vx: 2.0, minX: 880, maxX: 1180, type: "volant", baseY: 160, pv: 1 },
        { x: 1340, y: 150, w: 26, h: 24, vx: 2.2, minX: 1220, maxX: 1520, type: "volant", baseY: 150, pv: 1 },
        { x: 1680, y: 130, w: 26, h: 24, vx: 2.3, minX: 1560, maxX: 1860, type: "volant", baseY: 130, pv: 1 }
      )
    },
    {
      w: 2400,
      h: 300,
      ciel: "#cbd5e1",
      col: "#64748b",
      bonus: 2200,
      dep: { x: 36, y: 200 },
      drap: { x: 2300, y: 140, w: 12, h: 120 },
      plats: new Array(
        { x: 0, y: 260, w: 540, h: 40 },
        { x: 610, y: 225, w: 380, h: 75 },
        { x: 1060, y: 250, w: 460, h: 50 },
        { x: 1590, y: 215, w: 370, h: 85 },
        { x: 2030, y: 260, w: 370, h: 40 }
      ),
      pcs: new Array(
        { x: 320, y: 215 },
        { x: 760, y: 180 },
        { x: 1230, y: 205 },
        { x: 1380, y: 205 },
        { x: 1770, y: 170 },
        { x: 2140, y: 215 }
      ),
      enns: new Array(
        { x: 290, y: 236, w: 26, h: 24, vx: 1.1, minX: 200, maxX: 500, type: "blinde", pv: 3 },
        { x: 720, y: 201, w: 26, h: 24, vx: 1.25, minX: 630, maxX: 950, type: "blinde", pv: 3 },
        { x: 1180, y: 226, w: 26, h: 24, vx: 1.3, minX: 1080, maxX: 1480, type: "blinde", pv: 3 },
        { x: 1320, y: 155, w: 26, h: 24, vx: 1.9, minX: 1120, maxX: 1480, type: "volant", baseY: 155, pv: 1 },
        { x: 1720, y: 191, w: 26, h: 24, vx: 1.35, minX: 1610, maxX: 1920, type: "blinde", pv: 3 }
      )
    }
  );

  let idx = 0;
  let niveauCustom = null;
  let actif = false;
  let idA = null;
  let etatP = "en_cours";
  let camX = 0;
  let camY = 0;
  let t0 = 0;
  let ms = 0;
  let j = { x: 36, y: 200, w: 26, h: 32, vx: 0, vy: 0, sol: false };
  let pcs = new Array();
  let enns = new Array();
  let bombes = new Array();
  const t = { g: false, d: false, s: false };

  const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const fmt = (v) => {
    const d = Math.floor(Math.max(0, Math.round(v)) / 100);
    return String(Math.floor(d / 600)).padStart(2, "0") + ":"
      + String(Math.floor((d % 600) / 10)).padStart(2, "0") + "." + (d % 10);
  };

  function msgLb(texte) {
    if (!listeLb) return;
    listeLb.textContent = "";
    const li = document.createElement("li");
    li.textContent = texte;
    listeLb.appendChild(li);
  }

  async function chargerLb(n) {
    const num = n + 1;
    if (titreLb) {
      titreLb.textContent = "Top 10 " + (EST_MOBILE ? "Téléphone" : "PC") + " — Niveau " + num;
    }
    if (!listeLb) return;
    try {
      const url = URL_FIREBASE + "/" + RACINE_LB + "/niveau_" + num + ".json";
      const rep = await fetch(url, { cache: "no-store" });
      if (!rep.ok) throw new Error("HTTP " + rep.status);
      const data = await rep.json();
      const scores = data
        ? Object.values(data).filter((x) => x && typeof x.tempsMs === "number")
        : new Array();
      scores.sort((a, b) => a.tempsMs - b.tempsMs);
      const top10 = scores.slice(0, 10);
      listeLb.textContent = "";
      if (top10.length === 0) {
        msgLb("Aucun chrono enregistré.");
        return;
      }
      for (const x of top10) {
        const li = document.createElement("li");
        li.textContent = String(x.pseudo || "Anonyme") + " — " + fmt(x.tempsMs);
        listeLb.appendChild(li);
      }
    } catch (e) {
      msgLb("Classement indisponible (" + e.message + ")");
    }
  }

  async function envoyerScore(n, dureeMs) {
    if (!window.utilisateurConnecte) {
      msgLb("Connecte-toi à un compte pour enregistrer ton chrono.");
      return;
    }
    const pseudo = String(window.utilisateurConnecte).slice(0, 16);
    const tempsMs = Math.max(1000, Math.min(3600000, Math.round(dureeMs)));
    const url = URL_FIREBASE + "/" + RACINE_LB + "/niveau_" + (n + 1) + ".json";
    try {
      const rep = await fetch(url, { cache: "no-store" });
      if (!rep.ok) throw new Error("HTTP " + rep.status);
      const data = await rep.json();
      const scores = data
        ? Object.values(data).filter((x) => x && typeof x.tempsMs === "number")
        : new Array();
      scores.push({ pseudo, tempsMs });
      scores.sort((a, b) => a.tempsMs - b.tempsMs);
      const top10 = scores.slice(0, 10);
      if (top10.some((x) => x.pseudo === pseudo && x.tempsMs === tempsMs)) {
        await fetch(url, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(top10)
        });
      }
      await chargerLb(n);
    } catch (e) {}
  }

  function hud() {
    const prises = pcs.filter((p) => p.prise).length;
    if (affPieces) affPieces.textContent = prises + " / " + pcs.length;
    if (affTimer) affTimer.textContent = fmt(ms);
    if (affStatut) {
      affStatut.textContent = niveauCustom
        ? (niveauCustom.titre || "Niveau perso") + " (" + (niveauCustom.auteur || "?") + ")"
        : "Niveau " + (idx + 1) + " / " + NIVEAUX.length;
    }
  }

  const charger = (n) => {
    idx = Math.max(0, Math.min(NIVEAUX.length - 1, n));
    if (selectNiv) selectNiv.value = String(idx);
    const niv = niveauCustom || NIVEAUX[idx];
    j = { x: niv.dep.x, y: niv.dep.y, w: 26, h: 32, vx: 0, vy: 0, sol: false };
    camX = 0;
    camY = Math.max(0, Math.min(niv.h - H, j.y - H * 0.6));
    pcs = niv.pcs.map((p) => ({ x: p.x, y: p.y, prise: false }));
    enns = niv.enns.map((e) => ({ ...e, actif: true, prochainLargage: 0 }));
    bombes = new Array();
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
      if (typeof window.ajouter === "function") window.ajouter(niv.bonus);
      if (!niveauCustom) envoyerScore(idx, ms);
    }
    hud();
  };
  const boucle = () => {
    if (!actif) return;
    const niv = niveauCustom || NIVEAUX[idx];
    const plus = window.PlatformerPlus;
    const maintenant = performance.now();

    if (etatP === "en_cours") {
      if (t0 === 0 && (t.g || t.d || t.s)) t0 = maintenant;
      ms = t0 > 0 ? maintenant - t0 : 0;
      const pouvoir = plus && typeof plus.lirePouvoir === "function" ? plus.lirePouvoir() : "";
      j.vx = (t.d ? 4.2 : 0) - (t.g ? 4.2 : 0);
      if (t.s && j.sol) {
        j.vy = pouvoir === "saut" ? -14.8 : -11.5;
        j.sol = false;
      }
      j.x = Math.max(0, Math.min(niv.w - j.w, j.x + j.vx));
      for (const p of niv.plats) {
        if (hit(j, p)) j.x = j.vx > 0 ? p.x - j.w : p.x + p.w;
      }
      j.vy += 0.6;
      if (pouvoir === "plane" && j.vy > 2.1) j.vy = 2.1;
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

      if (plus && typeof plus.lireProjectiles === "function") {
        const projs = plus.lireProjectiles();
        for (let i = projs.length - 1; i >= 0; i--) {
          const pr = projs[i];
          if (!pr.init) {
            pr.x = j.x + j.w / 2;
            pr.y = j.y + j.h / 2;
            pr.init = true;
          }
          pr.x += pr.vx;
          pr.vie -= 1;
          let touche = pr.vie <= 0 || pr.x < 0 || pr.x > niv.w;
          if (!touche) {
            for (const p of niv.plats) {
              if (hit({ x: pr.x - 5, y: pr.y - 5, w: 10, h: 10 }, p)) {
                touche = true;
                break;
              }
            }
          }
          if (!touche) {
            for (const e of enns) {
              if (!e.actif) continue;
              if (hit({ x: pr.x - 6, y: pr.y - 6, w: 12, h: 12 }, e)) {
                if (pr.type === "glace") {
                  e.gele = maintenant + 3000;
                } else if (pr.type === "feu") {
                  e.brule = maintenant + 3000;
                  e.pv = (typeof e.pv === "number" ? e.pv : 1) - 1;
                  if (e.pv <= 0) { e.actif = false; cri(); }
                }
                touche = true;
                break;
              }
            }
          }
          if (touche) projs.splice(i, 1);
        }
      }

      for (const e of enns) {
        if (!e.actif) continue;
        const gele = Boolean(e.gele && e.gele > maintenant);
        const bouge = !plus || typeof plus.majEnnemi !== "function"
          ? !gele
          : plus.majEnnemi(e, 1 / 60, maintenant);
        if (!e.actif) continue;
        if (bouge) {
          e.x += e.vx;
          if (e.x < e.minX || e.x + e.w > e.maxX) e.vx *= -1;
        }
        if (e.type === "volant" && !gele && e.x > camX - 160 && e.x < camX + L + 160) {
          if (!e.prochainLargage) e.prochainLargage = maintenant + 500;
          if (maintenant >= e.prochainLargage) {
            e.prochainLargage = maintenant + 1400;
            bombes.push({
              x: e.x + e.w / 2,
              y: e.y + e.h + 4,
              vy: 0.8,
              explosee: false,
              finOnde: 0
            });
          }
        }
        if (hit(j, e)) {
          const estBlinde = e.type === "blinde"
            || (plus && typeof plus.peutEcraser === "function" && !plus.peutEcraser(e));
          if (estBlinde) {
            if (!gele) {
              cri();
              finir("perdu");
            }
          } else if (j.vy > 0 && j.y + j.h - j.vy <= e.y + 8) {
            e.actif = false;
            cri();
            j.vy = -8.5;
          } else if (!gele) {
            finir("perdu");
          }
        }
      }

      const jCx = j.x + j.w / 2;
      const jCy = j.y + j.h / 2;
      for (let i = bombes.length - 1; i >= 0; i--) {
        const b = bombes[i];
        if (!b.explosee) {
          b.vy += 0.16;
          b.y += b.vy;
          let impact = b.y >= niv.h;
          if (!impact) {
            for (const p of niv.plats) {
              if (hit({ x: b.x - 7, y: b.y - 7, w: 14, h: 14 }, p)) {
                impact = true;
                break;
              }
            }
          }
          if (!impact && hit(j, { x: b.x - 8, y: b.y - 8, w: 16, h: 16 })) {
            impact = true;
          }
          if (impact) {
            b.explosee = true;
            b.finOnde = maintenant + 360;
            if (Math.hypot(jCx - b.x, jCy - b.y) <= 52) {
              cri();
              finir("perdu");
            }
          }
        } else if (maintenant >= b.finOnde) {
          bombes.splice(i, 1);
        }
      }

      if (hit(j, niv.drap)) finir("gagne");
      camX = Math.max(0, Math.min(niv.w - L, j.x - L * 0.35));
      const margeHaut = 90;
      const margeBas = 70;
      const posEcranY = j.y - camY;
      if (posEcranY < margeHaut) camY = j.y - margeHaut;
      else if (posEcranY + j.h > H - margeBas) camY = j.y + j.h - (H - margeBas);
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
      if (e.type === "volant") {
        const aile = Math.sin(maintenant * 0.02) * 6;
        ctx.fillStyle = "#cbd5e1";
        ctx.fillRect(e.x - 8, e.y + 6 + aile, 8, 5);
        ctx.fillRect(e.x + e.w, e.y + 6 + aile, 8, 5);
      }
      ctx.fillStyle = e.type === "blinde" ? "#334155" : e.type === "volant" ? "#0284c7" : "#7c3aed";
      ctx.fillRect(e.x, e.y, e.w, e.h);
      if (e.type === "blinde") {
        ctx.fillStyle = "#ef4444";
        for (let px = 2; px < e.w - 4; px += 8) {
          ctx.beginPath();
          ctx.moveTo(e.x + px, e.y);
          ctx.lineTo(e.x + px + 3, e.y - 7);
          ctx.lineTo(e.x + px + 6, e.y);
          ctx.closePath();
          ctx.fill();
        }
      }
      if (e.gele && e.gele > maintenant) {
        ctx.fillStyle = "rgba(125, 211, 252, 0.55)";
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2;
        ctx.fillRect(e.x - 2, e.y - 2, e.w + 4, e.h + 4);
        ctx.strokeRect(e.x - 2, e.y - 2, e.w + 4, e.h + 4);
      }
      if (e.brule && e.brule > maintenant) {
        ctx.fillStyle = "#f97316";
        ctx.beginPath();
        ctx.arc(e.x + e.w / 2, e.y - 4, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#fff";
      ctx.fillRect(e.x + 5, e.y + 6, 5, 5);
      ctx.fillRect(e.x + 16, e.y + 6, 5, 5);
    }
    if (plus && typeof plus.lireProjectiles === "function") {
      for (const pr of plus.lireProjectiles()) {
        if (!pr.init) continue;
        ctx.fillStyle = pr.type === "glace" ? "#38bdf8" : "#f97316";
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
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
    for (const b of bombes) {
      if (!b.explosee) {
        ctx.fillStyle = "#0f172a";
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(b.x, b.y, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#ef4444";
        ctx.beginPath();
        ctx.arc(b.x, b.y - 9, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.arc(b.x, b.y - 9, 1.8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const prog = 1 - Math.max(0, (b.finOnde - maintenant) / 360);
        const rayon = 14 + prog * 38;
        ctx.fillStyle = "rgba(249, 115, 22, " + (0.62 * (1 - prog)).toFixed(2) + ")";
        ctx.strokeStyle = "rgba(220, 38, 38, " + (0.95 * (1 - prog)).toFixed(2) + ")";
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(b.x, b.y, rayon, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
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
const blq = new Set(new Array("ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"));
const onKey = (e, v) => {
const tag = document.activeElement && document.activeElement.tagName;
if (!actif || tag === "INPUT" || tag === "SELECT") return;
if (blq.has(e.code)) e.preventDefault();
if (e.code === "ArrowLeft" || e.code === "KeyA") t.g = v;
if (e.code === "ArrowRight" || e.code === "KeyD") t.d = v;
if (e.code === "ArrowUp" || e.code === "KeyW" || e.code === "Space") {
t.s = v;
if (v && etatP !== "en_cours" && e.code === "Space") charger(idx);
}
};
window.addEventListener("keydown", (e) => onKey(e, true));
window.addEventListener("keyup", (e) => onKey(e, false));
if (joyZone && joyPouce) {
let idJoy = null;
const majJoy = (cx, cy) => {
const r = joyZone.getBoundingClientRect();
const max = r.width / 2 - 18;
const dx = cx - (r.left + r.width / 2);
const dy = cy - (r.top + r.height / 2);
const d = Math.hypot(dx, dy);
const k = d > max ? max / d : 1;
joyPouce.style.transform = "translate(calc(-50% + " + (dx * k) + "px), calc(-50% + " + (dy * k) + "px))";
const nx = (dx * k) / max;
t.g = nx < -0.25;
t.d = nx > 0.25;
};
const razJoy = () => {
idJoy = null;
t.g = false;
t.d = false;
joyPouce.style.transform = "translate(-50%, -50%)";
};
joyZone.addEventListener("pointerdown", (e) => {
e.preventDefault();
idJoy = e.pointerId;
joyZone.setPointerCapture(e.pointerId);
majJoy(e.clientX, e.clientY);
});
joyZone.addEventListener("pointermove", (e) => {
if (e.pointerId === idJoy) majJoy(e.clientX, e.clientY);
});
joyZone.addEventListener("pointerup", (e) => { if (e.pointerId === idJoy) razJoy(); });
joyZone.addEventListener("pointercancel", (e) => { if (e.pointerId === idJoy) razJoy(); });
}
if (btnSaut) {
btnSaut.addEventListener("pointerdown", (e) => { e.preventDefault(); t.s = true; });
btnSaut.addEventListener("pointerup", () => { t.s = false; });
btnSaut.addEventListener("pointercancel", () => { t.s = false; });
btnSaut.addEventListener("pointerleave", () => { t.s = false; });
}
if (btnRejouer) btnRejouer.addEventListener("click", () => charger(idx));
if (selectNiv) {
selectNiv.addEventListener("change", () => {
selectNiv.blur();
niveauCustom = null;
charger(Number(selectNiv.value) || 0);
});
}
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