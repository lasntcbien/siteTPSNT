(() => {
  const canvas = document.getElementById("jeu-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const L = canvas.width;
  const H = canvas.height;
  const LARGEUR_MONDE = 2200;

  const URL_FIREBASE = new Array(
    "https://lasntcbien-default-rtdb",
    "europe-west1",
    "firebasedatabase",
    "app"
  ).join(".");

  const el = (id) => document.getElementById(id);
  const btnToggle = el("btn-toggle-editeur");
  const barre = el("barre-editeur");
  const selectPerso = el("select-niveau-perso");
  const btnRafraichir = el("btn-rafraichir-persos");
  const inputTitre = el("editeur-titre");
  const selectOutil = el("editeur-outil");
  const btnGauche = el("btn-ed-gauche");
  const btnDroite = el("btn-ed-droite");
  const btnTester = el("btn-ed-tester");
  const btnPublier = el("btn-ed-publier");
  const btnVider = el("btn-ed-vider");
  const statut = el("editeur-statut");

  let modeEdition = false;
  let camX = 0;
  let idRaf = null;
  let cacheNiveaux = {};

  function creerBrouillon() {
    return {
      w: LARGEUR_MONDE,
      h: H,
      ciel: "#bae6fd",
      col: "#86efac",
      bonus: 150,
      dep: { x: 40, y: 200 },
      drap: { x: 900, y: 140, w: 12, h: 120 },
      plats: new Array({ x: 0, y: 260, w: 300, h: 40 }),
      pcs: new Array(),
      enns: new Array()
    };
  }

  let brouillon = creerBrouillon();
  const snap = (v) => Math.round(v / 10) * 10;

    function clonerNiveau(src) {
    const plats = Array.isArray(src.plats)
      ? src.plats.map((p) => ({ x: p.x, y: p.y, w: p.w, h: p.h }))
      : new Array();
    const pcs = Array.isArray(src.pcs)
      ? src.pcs.map((p) => ({ x: p.x, y: p.y }))
      : new Array();
    const enns = Array.isArray(src.enns)
      ? src.enns.map((e) => {
          const type = e.type === "volant" || e.type === "blinde" ? e.type : "normal";
          const y = Number(e.y) || 0;
          return {
            x: Number(e.x) || 0,
            y,
            w: 26,
            h: 24,
            vx: Number(e.vx) || (type === "volant" ? 1.9 : type === "blinde" ? 1.1 : 1.6),
            minX: Number(e.minX) || 0,
            maxX: Number(e.maxX) || 160,
            type,
            baseY: typeof e.baseY === "number" ? e.baseY : y,
            pv: typeof e.pv === "number" ? e.pv : (type === "blinde" ? 3 : 1)
          };
        })
      : new Array();
    return {
      titre: String(src.titre || "Sans titre"),
      auteur: String(src.auteur || "Anonyme"),
      w: Math.max(L, Math.min(4200, Number(src.w) || LARGEUR_MONDE)),
      h: H,
      ciel: "#bae6fd",
      col: "#86efac",
      bonus: 150,
      dep: { x: Number(src.dep && src.dep.x) || 40, y: Number(src.dep && src.dep.y) || 200 },
      drap: { x: Number(src.drap && src.drap.x) || 900, y: Number(src.drap && src.drap.y) || 140, w: 12, h: 120 },
      plats,
      pcs,
      enns
    };
  }

  function dessinerEditeur() {
    if (!modeEdition) return;
    ctx.fillStyle = brouillon.ciel;
    ctx.fillRect(0, 0, L, H);
    ctx.strokeStyle = "rgba(15, 23, 42, 0.08)";
    ctx.lineWidth = 1;
    for (let x = -(camX % 40); x < L; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(-camX, 0);
    for (const p of brouillon.plats) {
      ctx.fillStyle = "#78350f";
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = "#16a34a";
      ctx.fillRect(p.x, p.y, p.w, 8);
    }
    for (const pc of brouillon.pcs) {
      ctx.fillStyle = "#c68642";
      ctx.beginPath();
      ctx.arc(pc.x, pc.y, 10, 0, Math.PI * 2);
      ctx.fill();
    }
        for (const e of brouillon.enns) {
      ctx.fillStyle = e.type === "blinde" ? "#334155" : e.type === "volant" ? "#0284c7" : "#7c3aed";
      ctx.fillRect(e.x, e.y, e.w, e.h);
      if (e.type === "volant") {
        ctx.fillStyle = "#e2e8f0";
        ctx.fillRect(e.x - 6, e.y + 6, 6, 4);
        ctx.fillRect(e.x + e.w, e.y + 6, 6, 4);
      } else if (e.type === "blinde") {
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(e.x + 3, e.y - 5, e.w - 6, 5);
      }
    }
    ctx.fillStyle = "#334155";
    ctx.fillRect(brouillon.drap.x, brouillon.drap.y, 6, brouillon.drap.h);
    ctx.fillStyle = "#0ea5e9";
    ctx.fillRect(brouillon.drap.x + 6, brouillon.drap.y, 38, 28);
    ctx.fillStyle = "#0f766e";
    ctx.fillRect(brouillon.dep.x, brouillon.dep.y, 26, 32);
    ctx.restore();
    idRaf = requestAnimationFrame(dessinerEditeur);
  }

  function activerEdition(oui, relancerOfficiel = true) {
    modeEdition = oui;
    if (barre) barre.hidden = !oui;
    if (btnToggle) btnToggle.textContent = oui ? "Fermer éditeur" : "Éditeur";
    if (idRaf !== null) {
      cancelAnimationFrame(idRaf);
      idRaf = null;
    }
    if (oui) {
      if (typeof window.arreterPlateforme === "function") window.arreterPlateforme();
      if (statut) statut.textContent = "Clique sur le canvas pour placer";
      dessinerEditeur();
    } else if (relancerOfficiel && typeof window.demarrerPlateforme === "function") {
      window.demarrerPlateforme();
    }
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (!modeEdition) return;
    const r = canvas.getBoundingClientRect();
    const wx = snap(((e.clientX - r.left) / r.width) * L + camX);
    const wy = snap(((e.clientY - r.top) / r.height) * H);
    const outil = selectOutil ? selectOutil.value : "plat";

    if (outil === "plat" && brouillon.plats.length < 40) {
      brouillon.plats.push({ x: wx - 60, y: wy - 9, w: 120, h: 18 });
    } else if (outil === "sol" && brouillon.plats.length < 40) {
      brouillon.plats.push({ x: wx - 100, y: Math.min(H - 20, wy), w: 200, h: 40 });
    } else if (outil === "pc" && brouillon.pcs.length < 30) {
      brouillon.pcs.push({ x: wx, y: wy });
    } else if (outil === "enn" && brouillon.enns.length < 15) {
      const minX = Math.max(0, wx - 80);
      const maxX = Math.min(brouillon.w - 26, wx + 80);
      brouillon.enns.push({ x: wx - 13, y: wy - 12, w: 26, h: 24, vx: 1.7, minX, maxX });
    } else if (outil === "dep") {
      brouillon.dep = { x: Math.max(0, wx - 13), y: Math.max(0, Math.min(H - 40, wy - 16)) };
    } else if (outil === "drap") {
      brouillon.drap = { x: Math.max(40, wx), y: Math.max(10, Math.min(H - 120, wy - 60)), w: 12, h: 120 };
    } else if (outil === "gomme") {
      brouillon.plats = brouillon.plats.filter((p) => !(wx >= p.x && wx <= p.x + p.w && wy >= p.y && wy <= p.y + p.h));
      brouillon.pcs = brouillon.pcs.filter((p) => Math.hypot(wx - p.x, wy - p.y) > 16);
      brouillon.enns = brouillon.enns.filter((en) => !(wx >= en.x && wx <= en.x + en.w && wy >= en.y && wy <= en.y + en.h));
    }
  });

  async function chargerListePersos() {
    if (!selectPerso) return;
    try {
      const rep = await fetch(URL_FIREBASE + "/niveaux_communaute.json", { cache: "no-store" });
      if (!rep.ok) throw new Error("HTTP " + rep.status);
      const data = await rep.json();
      cacheNiveaux = data && typeof data === "object" ? data : {};
      selectPerso.textContent = "";
      const optVide = document.createElement("option");
      optVide.value = "";
      optVide.textContent = "Niveaux joueurs...";
      selectPerso.appendChild(optVide);
      for (const id of Object.keys(cacheNiveaux)) {
        const n = cacheNiveaux[id];
        if (!n || !n.titre) continue;
        const opt = document.createElement("option");
        opt.value = id;
        opt.textContent = n.titre + " (" + (n.auteur || "?") + ")";
        selectPerso.appendChild(opt);
      }
    } catch (e) {}
  }

  async function publierNiveau() {
    if (!window.utilisateurConnecte) {
      if (statut) statut.textContent = "Connecte-toi pour publier.";
      return;
    }
    const titre = (inputTitre ? inputTitre.value.trim() : "").slice(0, 24);
    if (titre.length < 3) {
      if (statut) statut.textContent = "Titre : 3 à 24 caractères.";
      return;
    }
    if (brouillon.plats.length < 1) {
      if (statut) statut.textContent = "Ajoute au moins une plateforme.";
      return;
    }
    const id = "niv_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const payload = {
      titre,
      auteur: String(window.utilisateurConnecte).slice(0, 16),
      w: brouillon.w,
      dep: brouillon.dep,
      drap: { x: brouillon.drap.x, y: brouillon.drap.y },
      plats: brouillon.plats,
      pcs: brouillon.pcs,
      enns: brouillon.enns
    };
    if (statut) statut.textContent = "Publication...";
    try {
      const rep = await fetch(URL_FIREBASE + "/niveaux_communaute/" + id + ".json", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (!rep.ok) throw new Error("HTTP " + rep.status);
      if (statut) statut.textContent = "Niveau publié !";
      await chargerListePersos();
    } catch (e) {
      if (statut) statut.textContent = "Erreur (" + e.message + ")";
    }
  }

  if (btnToggle) btnToggle.addEventListener("click", () => activerEdition(!modeEdition));
  if (btnGauche) btnGauche.addEventListener("click", () => { camX = Math.max(0, camX - 240); });
  if (btnDroite) btnDroite.addEventListener("click", () => { camX = Math.min(brouillon.w - L, camX + 240); });
  if (btnVider) btnVider.addEventListener("click", () => { brouillon = creerBrouillon(); camX = 0; });
  if (btnPublier) btnPublier.addEventListener("click", publierNiveau);
  if (btnRafraichir) btnRafraichir.addEventListener("click", chargerListePersos);
  function lancerCustom(objetNiv) {
    activerEdition(false, false);
    if (typeof window.chargerNiveauCustom === "function") {
      window.chargerNiveauCustom(clonerNiveau(objetNiv));
    } else if (statut) {
      statut.textContent = "window.chargerNiveauCustom manquant dans platformer.js";
    }
  }

  if (btnTester) {
    btnTester.addEventListener("click", () => {
      lancerCustom(brouillon);
    });
  }
  if (selectPerso) {
    selectPerso.addEventListener("change", () => {
      const id = selectPerso.value;
      if (!id || !cacheNiveaux[id]) return;
      lancerCustom(cacheNiveaux[id]);
    });
  }
  chargerListePersos();
  const hudJeu = selectNiv ? selectNiv.parentNode : null;
  let pouvoirActif = "glace";
  let dirJoueur = 1;
  let projectiles = new Array();
  let dernierTir = 0;

  if (hudJeu && !el("select-pouvoir")) {
    const selPouv = document.createElement("select");
    selPouv.id = "select-pouvoir";
    const opts = new Array(
      new Array("glace", "Pouvoir : Glace (F)"),
      new Array("feu", "Pouvoir : Feu (F)"),
      new Array("saut", "Pouvoir : Super saut"),
      new Array("plane", "Pouvoir : Chute lente")
    );
    for (const o of opts) {
      const op = document.createElement("option");
      op.value = o[0];
      op.textContent = o[1];
      selPouv.appendChild(op);
    }
    selPouv.addEventListener("change", () => {
      pouvoirActif = selPouv.value;
      selPouv.blur();
    });
    hudJeu.appendChild(selPouv);

    const btnTir = document.createElement("button");
    btnTir.id = "btn-pouvoir-tir";
    btnTir.type = "button";
    btnTir.textContent = "Tirer";
    btnTir.addEventListener("click", () => lancerPouvoir());
    hudJeu.appendChild(btnTir);
  }

  if (selectOutil && !selectOutil.querySelector("option[value='enn_volant']")) {
    const opV = document.createElement("option");
    opV.value = "enn_volant";
    opV.textContent = "Ennemi volant";
    selectOutil.appendChild(opV);
    const opB = document.createElement("option");
    opB.value = "enn_blinde";
    opB.textContent = "Ennemi blindé (sans saut)";
    selectOutil.appendChild(opB);
  }

  let pasGrille = 20;
  let survol = null;
  if (barre && !el("select-grille-editeur")) {
    const selGrille = document.createElement("select");
    selGrille.id = "select-grille-editeur";
    for (const pas of new Array(10, 20, 40)) {
      const op = document.createElement("option");
      op.value = String(pas);
      op.textContent = "Grille " + pas + " px";
      if (pas === pasGrille) op.selected = true;
      selGrille.appendChild(op);
    }
    selGrille.addEventListener("change", () => {
      pasGrille = Number(selGrille.value) || 20;
      selGrille.blur();
    });
    barre.firstElementChild.appendChild(selGrille);
  }

  const aimanter = (v) => Math.round(v / pasGrille) * pasGrille;

  canvas.addEventListener("pointermove", (e) => {
    if (!modeEdition) {
      survol = null;
      return;
    }
    const r = canvas.getBoundingClientRect();
    survol = {
      x: aimanter(((e.clientX - r.left) / r.width) * L + camX),
      y: aimanter(((e.clientY - r.top) / r.height) * H)
    };
  });

  const tracerGrilleEtApercu = () => {
    if (!modeEdition) return;
    ctx.save();
    for (let x = -(camX % pasGrille); x <= L; x += pasGrille) {
      const mondeX = Math.round(x + camX);
      ctx.strokeStyle = mondeX % (pasGrille * 4) === 0
        ? "rgba(15, 23, 42, 0.24)"
        : "rgba(15, 23, 42, 0.09)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y <= H; y += pasGrille) {
      ctx.strokeStyle = y % (pasGrille * 4) === 0
        ? "rgba(15, 23, 42, 0.24)"
        : "rgba(15, 23, 42, 0.09)";
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(L, y);
      ctx.stroke();
    }
    if (survol) {
      ctx.fillStyle = "rgba(14, 165, 233, 0.35)";
      ctx.strokeStyle = "#0284c7";
      ctx.fillRect(survol.x - camX - 10, survol.y - 10, 20, 20);
      ctx.strokeRect(survol.x - camX - 10, survol.y - 10, 20, 20);
    }
    ctx.restore();
    requestAnimationFrame(tracerGrilleEtApercu);
  };

  if (btnToggle) {
    btnToggle.addEventListener("click", () => {
      if (modeEdition) tracerGrilleEtApercu();
    });
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (!modeEdition || !selectOutil) return;
    const outil = selectOutil.value;
    if (outil !== "enn_volant" && outil !== "enn_blinde") return;
    const r = canvas.getBoundingClientRect();
    const wx = aimanter(((e.clientX - r.left) / r.width) * L + camX);
    const wy = aimanter(((e.clientY - r.top) / r.height) * H);
    if (brouillon.enns.length < 15) {
      brouillon.enns.push({
        x: wx - 13,
        y: wy - 12,
        w: 26,
        h: 24,
        vx: outil === "enn_volant" ? 1.9 : 1.1,
        minX: Math.max(0, wx - 90),
        maxX: Math.min(brouillon.w - 26, wx + 90),
        type: outil === "enn_volant" ? "volant" : "blinde",
        baseY: wy - 12,
        pv: outil === "enn_blinde" ? 3 : 1
      });
    }
  });

  function lancerPouvoir() {
    if (modeEdition) return;
    const now = performance.now();
    if (now - dernierTir < 260) return;
    if (pouvoirActif !== "glace" && pouvoirActif !== "feu") return;
    dernierTir = now;
    projectiles.push({
      x: 120,
      y: 150,
      vx: dirJoueur * 7.5,
      type: pouvoirActif,
      vie: 90
    });
  }

  window.PlatformerPlus = {
    lirePouvoir: () => pouvoirActif,
    lireProjectiles: () => projectiles,
    tirer: lancerPouvoir,
    majEnnemi: (e, dtSec, maintenant) => {
      if (e.gele && e.gele > maintenant) return false;
      if (e.brule && e.brule > maintenant) {
        e.pv = (typeof e.pv === "number" ? e.pv : 1) - dtSec * 1.4;
        if (e.pv <= 0) {
          e.actif = false;
          return false;
        }
      }
      if (e.type === "volant") {
        const refY = typeof e.baseY === "number" ? e.baseY : e.y;
        e.baseY = refY;
        e.y = refY + Math.sin(maintenant * 0.004 + e.minX * 0.05) * 26;
      }
      return true;
    },
    peutEcraser: (e) => e.type !== "blinde"
  };

  window.addEventListener("keydown", (e) => {
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === "INPUT" || tag === "SELECT") return;
    if (e.code === "ArrowLeft" || e.code === "KeyA") dirJoueur = -1;
    if (e.code === "ArrowRight" || e.code === "KeyD") dirJoueur = 1;
    if (e.code === "KeyF") lancerPouvoir();
  });
})();