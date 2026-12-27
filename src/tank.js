(() => {
  const canvas = document.getElementById("tank-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  const affichagePv = document.getElementById("tank-pv");
  const affichageVague = document.getElementById("tank-vague");
  const affichageElims = document.getElementById("tank-elims");
  const boutonRejouer = document.getElementById("btn-tank-rejouer");
  const titreTankLeaderboard = document.getElementById("titre-tank-leaderboard");
  const listeTankLeaderboard = document.getElementById("liste-tank-leaderboard");
  const inputCodeSalon = document.getElementById("tank-code-salon");
  const boutonMulti = document.getElementById("btn-tank-multi");
  const boutonSolo = document.getElementById("btn-tank-solo");
  const statutMulti = document.getElementById("tank-multi-statut");

  const URL_FIREBASE = [
    "https://lasntcbien-default-rtdb",
    "europe-west1",
    "firebasedatabase",
    "app"
  ].join(".");
  const CLE_PSEUDO = "capytale_clicker_pseudo_v1";
  const EST_MOBILE = window.matchMedia("(pointer: coarse)").matches
    || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const NOM_LEADERBOARD_TANK = EST_MOBILE
    ? "leaderboard_tank_mobile"
    : "leaderboard_tank_pc";

  if (titreTankLeaderboard) {
    titreTankLeaderboard.textContent = EST_MOBILE
      ? "Top 10 Chars Téléphone (chars détruits)"
      : "Top 10 Chars PC (chars détruits)";
  }

  const L = canvas.width;
  const H = canvas.height;
  const RAYON_CHAR = 15;
  const VITESSE_JOUEUR = 2.2;
  const VITESSE_OBUS = 6.2;
  const COOLDOWN_TIR_JOUEUR = 9;
  const COOLDOWN_TIR_MS = (COOLDOWN_TIR_JOUEUR * 1000) / 60;
  const DUREE_DECOMPTE_MS = 3000;
  const DUREE_BONUS_MS = 5000;
  const FACTEUR_VITESSE_PVP_MOBILE = 0.72;
  const DELAI_ARMEMENT_TIR_PVP_MS = 180;

  const murs = [
    { x: 145, y: 80, w: 32, h: 75 },
    { x: 333, y: 80, w: 32, h: 75 },
    { x: 145, y: 185, w: 32, h: 75 },
    { x: 333, y: 185, w: 32, h: 75 },
    { x: 235, y: 145, w: 40, h: 50 }
  ];

  const touches = { haut: false, bas: false, gauche: false, droite: false };
  const joyMove = { x: 0, y: 0, id: null };
  const joyAim = { x: 0, y: 0, actif: false, id: null };
  const souris = { x: L * 0.7, y: H * 0.5, appui: false };

  let joueur;
  let ennemis = [];
  let obus = [];
  let vague = 1;
  let elimines = 0;
  let etat = "en_cours";
  let finDecompteVague = 0;
  let bonusCarte = null;
  let finBouclier = 0;
  let finVitesse = 0;
  let actif = false;
  let idAnim = null;
  let debutAppuiTir = 0;
  let dernierTickMs = 0;
  let prochainTirMs = 0;
  const pvEstimesAdv = new Map();

  function modeMultiActif() {
    return Boolean(window.TankMulti && window.TankMulti.estActif());
  }

  function lirePseudoTank() {
    if (window.utilisateurConnecte) return String(window.utilisateurConnecte).slice(0, 16);
    const champ = document.getElementById("input-pseudo");
    if (champ && champ.value.trim()) return champ.value.trim().slice(0, 16);
    try {
      const saved = localStorage.getItem(CLE_PSEUDO);
      if (saved && saved.trim()) return saved.trim().slice(0, 16);
    } catch (e) {}
    return "Anonyme";
  }

  function afficherMessageTank(texte) {
    if (!listeTankLeaderboard) return;
    listeTankLeaderboard.textContent = "";
    const li = document.createElement("li");
    li.textContent = texte;
    listeTankLeaderboard.appendChild(li);
  }

  async function chargerLeaderboardTank() {
    if (!listeTankLeaderboard) return;
    try {
      const rep = await fetch(`${URL_FIREBASE}/${NOM_LEADERBOARD_TANK}.json`, { cache: "no-store" });
      if (!rep.ok) throw new Error(`HTTP ${rep.status}`);
      const donnees = await rep.json();
      const scores = donnees
        ? Object.values(donnees).filter((s) => s && typeof s.elims === "number")
        : [];
      scores.sort((a, b) => b.elims - a.elims);
      const top10 = scores.slice(0, 10);
      listeTankLeaderboard.textContent = "";
      if (top10.length === 0) {
        afficherMessageTank("Aucun score enregistré pour le moment.");
        return;
      }
      for (const s of top10) {
        const li = document.createElement("li");
        li.textContent = `${String(s.pseudo || "Anonyme")} — ${s.elims} char(s)`;
        listeTankLeaderboard.appendChild(li);
      }
    } catch (e) {
      afficherMessageTank(`Classement indisponible (${e.message})`);
    }
  }

  async function envoyerScoreTank(nbElims) {
    if (!window.utilisateurConnecte) {
      afficherMessageTank("Connecte-toi à un compte pour enregistrer ton score.");
      return;
    }
    const elims = Math.min(10000, Math.round(nbElims));
    if (elims < 1) return;
    const pseudo = String(window.utilisateurConnecte).slice(0, 16);
    try {
      const repLecture = await fetch(`${URL_FIREBASE}/${NOM_LEADERBOARD_TANK}.json`, { cache: "no-store" });
      if (!repLecture.ok) throw new Error(`HTTP ${repLecture.status}`);
      const donnees = await repLecture.json();

      const scores = donnees
        ? Object.values(donnees)
            .filter((s) => s && typeof s.elims === "number")
            .map((s) => ({
              pseudo: String(s.pseudo || "Anonyme").slice(0, 16),
              elims: Math.max(1, Math.min(10000, Math.round(s.elims)))
            }))
        : [];

      const top10 = [...scores, { pseudo, elims }]
        .sort((a, b) => b.elims - a.elims)
        .slice(0, 10);

      const entreDansTop10 = top10.some((s) => s.pseudo === pseudo && s.elims === elims);
      if (entreDansTop10) {
        const repEcriture = await fetch(`${URL_FIREBASE}/${NOM_LEADERBOARD_TANK}.json`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(top10)
        });
        if (!repEcriture.ok) throw new Error(`HTTP ${repEcriture.status}`);
      }

      await chargerLeaderboardTank();
    } catch (e) {
      afficherMessageTank(`Erreur d'envoi (${e.message})`);
    }
  }
  function chevaucheCercleRect(cx, cy, r, rect) {
    const px = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
    const py = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
    const dx = cx - px;
    const dy = cy - py;
    return dx * dx + dy * dy < r * r;
  }

  function positionLibre(x, y, r) {
    if (x - r < 8 || x + r > L - 8 || y - r < 8 || y + r > H - 8) return false;
    return !murs.some((m) => chevaucheCercleRect(x, y, r, m));
  }

  function deplacerChar(entite, dx, dy) {
    const nx = entite.x + dx;
    if (positionLibre(nx, entite.y, RAYON_CHAR)) entite.x = nx;
    const ny = entite.y + dy;
    if (positionLibre(entite.x, ny, RAYON_CHAR)) entite.y = ny;
  }

  function deplacerIaAvecContournement(e, angleCible, dt) {
    const s = e.sensContournement || 1;
    const ecarts = [0, 0.6 * s, -0.6 * s, 1.15 * s, -1.15 * s, 1.65 * s, -1.65 * s, 2.2 * s, Math.PI];
    const porteeTest = RAYON_CHAR + 10;

    let angleChoisi = angleCible;
    for (const ecart of ecarts) {
      const testAngle = angleCible + ecart;
      const tx = e.x + Math.cos(testAngle) * porteeTest;
      const ty = e.y + Math.sin(testAngle) * porteeTest;
      if (positionLibre(tx, ty, RAYON_CHAR)) {
        angleChoisi = testAngle;
        break;
      }
    }

    const ancienX = e.x;
    const ancienY = e.y;
    const pas = e.vitesse * dt;
    const vx = Math.cos(angleChoisi) * pas;
    const vy = Math.sin(angleChoisi) * pas;
    deplacerChar(e, vx, vy);
    e.angleCorps = angleChoisi;

    const distanceParcourue = Math.hypot(e.x - ancienX, e.y - ancienY);
    if (distanceParcourue < pas * 0.25) {
      e.tempsBloque += dt;
      if (e.tempsBloque >= 18) {
        e.sensContournement = -s;
        e.tempsBloque = 0;
      }
    } else {
      e.tempsBloque = 0;
    }
  }

  function majHud() {
    if (affichagePv) affichagePv.textContent = `${joueur.pv} / 3`;
    if (affichageVague) affichageVague.textContent = modeMultiActif() ? "PvP" : String(vague);
    if (affichageElims) affichageElims.textContent = String(elimines);
  }

  function faireApparaitreBonus() {
    const types = ["vie", "bouclier", "vitesse"];
    const type = types[Math.floor(Math.random() * types.length)];
    for (let essai = 0; essai < 40; essai++) {
      const x = 36 + Math.random() * (L - 72);
      const y = 36 + Math.random() * (H - 72);
      if (positionLibre(x, y, 14) && Math.hypot(x - joueur.x, y - joueur.y) > 65) {
        bonusCarte = { x, y, type };
        return;
      }
    }
    bonusCarte = { x: L / 2, y: H - 36, type };
  }

  function apparaitreVague(num) {
    vague = num;
    ennemis = [];
    const nb = Math.min(2 + num, 6);
    const coins = [
      { x: 42, y: 42 },
      { x: L - 42, y: 42 },
      { x: L - 42, y: H - 42 },
      { x: 42, y: H - 42 },
      { x: L / 2, y: 38 },
      { x: L / 2, y: H - 38 }
    ];
    for (let i = 0; i < nb; i++) {
      const c = coins[i % coins.length];
      ennemis.push({
        x: c.x,
        y: c.y,
        angleCorps: 0,
        angleCanon: 0,
        cooldown: 55 + i * 20,
        vitesse: 0.85 + Math.min(num * 0.1, 0.55),
        sensContournement: i % 2 === 0 ? 1 : -1,
        tempsBloque: 0
      });
    }
    obus = [];
    finDecompteVague = performance.now() + DUREE_DECOMPTE_MS;
    faireApparaitreBonus();
    majHud();
  }

  function reinitialiser() {
    pvEstimesAdv.clear();
    debutAppuiTir = 0;
    dernierTickMs = 0;
    prochainTirMs = 0;

    const pointsDepart = [
      { x: 75, y: H / 2 },
      { x: L - 75, y: H / 2 },
      { x: L / 2, y: 50 },
      { x: L / 2, y: H - 50 }
    ];
    const spawn = modeMultiActif()
      ? pointsDepart[Math.floor(Math.random() * pointsDepart.length)]
      : pointsDepart[0];
    joueur = {
      x: spawn.x,
      y: spawn.y,
      pv: 3,
      angleCorps: 0,
      angleCanon: 0
    };
    obus = [];
    elimines = 0;
    etat = "en_cours";
    bonusCarte = null;
    finBouclier = 0;
    finVitesse = 0;
    if (modeMultiActif()) {
      ennemis = [];
      finDecompteVague = 0;
      majHud();
    } else {
      apparaitreVague(1);
    }
  }

  function tirer(source, angle, estJoueur) {
    obus.push({
      x: source.x + Math.cos(angle) * (RAYON_CHAR + 7),
      y: source.y + Math.sin(angle) * (RAYON_CHAR + 7),
      vx: Math.cos(angle) * VITESSE_OBUS,
      vy: Math.sin(angle) * VITESSE_OBUS,
      estJoueur
    });
  }

  function mettreAJour(dt) {
    if (etat !== "en_cours") return;
    const enMulti = modeMultiActif();
    const maintenant = performance.now();
    if (!enMulti && maintenant < finDecompteVague) return;

    let mx = joyMove.x;
    let my = joyMove.y;
    if (touches.gauche) mx -= 1;
    if (touches.droite) mx += 1;
    if (touches.haut) my -= 1;
    if (touches.bas) my += 1;

    const norme = Math.hypot(mx, my);
    if (norme > 0.08) {
      const facteurBrut = Math.min(1, norme);
      const facteur = enMulti
        ? Math.min(facteurBrut, FACTEUR_VITESSE_PVP_MOBILE)
        : facteurBrut;
      const multVitesse = !enMulti && maintenant < finVitesse ? 2 : 1;
      const vx = (mx / norme) * VITESSE_JOUEUR * facteur * multVitesse * dt;
      const vy = (my / norme) * VITESSE_JOUEUR * facteur * multVitesse * dt;
      deplacerChar(joueur, vx, vy);
      joueur.angleCorps = Math.atan2(vy, vx);
    }

    if (!enMulti && bonusCarte && Math.hypot(joueur.x - bonusCarte.x, joueur.y - bonusCarte.y) < RAYON_CHAR + 12) {
      if (bonusCarte.type === "vie") {
        joueur.pv = Math.min(3, joueur.pv + 1);
        majHud();
      } else if (bonusCarte.type === "bouclier") {
        finBouclier = maintenant + DUREE_BONUS_MS;
      } else if (bonusCarte.type === "vitesse") {
        finVitesse = maintenant + DUREE_BONUS_MS;
      }
      bonusCarte = null;
    }

    if (joyAim.actif) {
      joueur.angleCanon = Math.atan2(joyAim.y, joyAim.x);
    } else {
      joueur.angleCanon = Math.atan2(souris.y - joueur.y, souris.x - joueur.x);
    }

    const demandeTir = souris.appui || joyAim.actif;
    if (demandeTir) {
      if (debutAppuiTir === 0) debutAppuiTir = maintenant;
    } else {
      debutAppuiTir = 0;
    }
    const tirAutorise = !enMulti
      || joyAim.actif
      || (maintenant - debutAppuiTir >= DELAI_ARMEMENT_TIR_PVP_MS);

    if (demandeTir && tirAutorise && maintenant >= prochainTirMs) {
      tirer(joueur, joueur.angleCanon, true);
      if (enMulti) {
        window.TankMulti.publierTir(joueur.x, joueur.y, joueur.angleCanon);
      }
      prochainTirMs = maintenant + COOLDOWN_TIR_MS;
    }

    if (!enMulti) {
      for (const e of ennemis) {
        const dx = joueur.x - e.x;
        const dy = joueur.y - e.y;
        const dist = Math.hypot(dx, dy) || 1;
        e.angleCanon = Math.atan2(dy, dx);

        if (dist > 115) {
          deplacerIaAvecContournement(e, e.angleCanon, dt);
        }

        e.cooldown -= dt;
        if (e.cooldown <= 0) {
          tirer(e, e.angleCanon + (Math.random() - 0.5) * 0.14, false);
          e.cooldown = Math.max(55, 110 - vague * 6);
        }
      }
    }

    const adversaires = enMulti ? window.TankMulti.lireAdversaires() : [];
    if (enMulti) {
      const idsActifs = new Set(adversaires.map((a) => a.id));
      for (const id of pvEstimesAdv.keys()) {
        if (!idsActifs.has(id)) pvEstimesAdv.delete(id);
      }
      for (const adv of adversaires) {
        if (typeof adv.pv === "number") {
          const connu = pvEstimesAdv.get(adv.id);
          if (connu === undefined || adv.pv < connu) {
            pvEstimesAdv.set(adv.id, adv.pv);
          }
        }
      }
    }

    const obusRestants = [];
    for (const b of obus) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x < 8 || b.x > L - 8 || b.y < 8 || b.y > H - 8) continue;
      if (murs.some((m) => chevaucheCercleRect(b.x, b.y, 4, m))) continue;

      if (b.estJoueur) {
        if (enMulti) {
          const advTouche = adversaires.find(
            (adv) => Math.hypot(b.x - adv.x, b.y - adv.y) < RAYON_CHAR + 4
          );
          if (advTouche) {
            const pvAvant = pvEstimesAdv.get(advTouche.id) ?? (advTouche.pv || 3);
            const pvApres = Math.max(0, pvAvant - 1);
            pvEstimesAdv.set(advTouche.id, pvApres);
            if (pvAvant > 0 && pvApres === 0) {
              elimines += 1;
              majHud();
            }
            continue;
          }
        } else {
          const idx = ennemis.findIndex((e) => Math.hypot(b.x - e.x, b.y - e.y) < RAYON_CHAR + 4);
          if (idx !== -1) {
            ennemis.splice(idx, 1);
            elimines += 1;
            if (typeof window.ajouter === "function") window.ajouter(100);
            majHud();
            continue;
          }
        }
      } else if (Math.hypot(b.x - joueur.x, b.y - joueur.y) < RAYON_CHAR + 4) {
        if (enMulti || performance.now() >= finBouclier) {
          joueur.pv -= 1;
          majHud();
          if (joueur.pv <= 0) {
            etat = "perdu";
            if (!enMulti) envoyerScoreTank(elimines);
          }
        }
        continue;
      }
      obusRestants.push(b);
    }
    obus = obusRestants;

    if (!enMulti && etat === "en_cours" && ennemis.length === 0) {
      apparaitreVague(vague + 1);
    }
  }
  function dessinerChar(c, couleurCorps, couleurTourelle) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.angleCorps || 0);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(-16, -15, 32, 6);
    ctx.fillRect(-16, 9, 32, 6);
    ctx.fillStyle = couleurCorps;
    ctx.fillRect(-14, -10, 28, 20);
    ctx.restore();

    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.angleCanon || 0);
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, -3.5, 22, 7);
    ctx.fillStyle = couleurTourelle;
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function dessiner() {
    const enMulti = modeMultiActif();
    ctx.fillStyle = "#d6c7a1";
    ctx.fillRect(0, 0, L, H);
    ctx.strokeStyle = "#57534e";
    ctx.lineWidth = 16;
    ctx.strokeRect(0, 0, L, H);

    for (const m of murs) {
      ctx.fillStyle = "#78716c";
      ctx.fillRect(m.x, m.y, m.w, m.h);
      ctx.strokeStyle = "#44403c";
      ctx.lineWidth = 2;
      ctx.strokeRect(m.x, m.y, m.w, m.h);
    }

    for (const e of ennemis) dessinerChar(e, "#b91c1c", "#ef4444");

    if (enMulti) {
      for (const adv of window.TankMulti.lireAdversaires()) {
        dessinerChar(adv, "#7c3aed", "#a78bfa");
        ctx.textAlign = "center";
        ctx.fillStyle = "#0f172a";
        ctx.font = "600 11px system-ui, sans-serif";
        ctx.fillText(String(adv.pseudo || "Joueur"), adv.x, adv.y - 21);
        ctx.textAlign = "start";
      }
    }

    dessinerChar(joueur, "#0f766e", "#14b8a6");

    if (!enMulti && bonusCarte) {
      const couleurs = { vie: "#16a34a", bouclier: "#2563eb", vitesse: "#eab308" };
      const symboles = { vie: "+", bouclier: "B", vitesse: "2x" };
      ctx.fillStyle = couleurs[bonusCarte.type];
      ctx.beginPath();
      ctx.arc(bonusCarte.x, bonusCarte.y, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 11px system-ui, sans-serif";
      ctx.fillText(symboles[bonusCarte.type], bonusCarte.x, bonusCarte.y + 0.5);
      ctx.textAlign = "start";
      ctx.textBaseline = "alphabetic";
    }

    const maintenant = performance.now();
    if (!enMulti && maintenant < finBouclier) {
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(joueur.x, joueur.y, RAYON_CHAR + 6, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (!enMulti && maintenant < finVitesse) {
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(joueur.x, joueur.y, RAYON_CHAR + 10, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (const b of obus) {
      ctx.fillStyle = b.estJoueur ? "#facc15" : "#fb923c";
      ctx.beginPath();
      ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    const restantMs = finDecompteVague - maintenant;
    if (!enMulti && etat === "en_cours" && restantMs > 0) {
      const chiffre = Math.ceil(restantMs / 1000);
      ctx.fillStyle = "rgba(15, 23, 42, 0.45)";
      ctx.fillRect(0, 0, L, H);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#f8fafc";
      ctx.font = "600 18px system-ui, sans-serif";
      ctx.fillText(`Vague ${vague}`, L / 2, H / 2 - 28);
      ctx.fillStyle = "#fde047";
      ctx.font = "bold 46px system-ui, sans-serif";
      ctx.fillText(String(chiffre), L / 2, H / 2 + 16);
      ctx.textAlign = "start";
      ctx.textBaseline = "alphabetic";
    }

    if (etat === "perdu") {
      ctx.fillStyle = "rgba(15, 23, 42, 0.65)";
      ctx.fillRect(0, 0, L, H);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#fca5a5";
      ctx.font = "bold 28px system-ui, sans-serif";
      ctx.fillText("CHAR DÉTRUIT !", L / 2, H / 2 - 14);
      ctx.fillStyle = "#f8fafc";
      ctx.font = "600 15px system-ui, sans-serif";
      ctx.fillText(`Détruits : ${elimines} — Espace ou Rejouer`, L / 2, H / 2 + 18);
      ctx.textAlign = "start";
      ctx.textBaseline = "alphabetic";
    }
  }

  function boucle(horodatage = performance.now()) {
    if (!actif) return;
    if (dernierTickMs === 0) dernierTickMs = horodatage;
    const dt = Math.min(2, Math.max(0.25, (horodatage - dernierTickMs) / (1000 / 60)));
    dernierTickMs = horodatage;
    mettreAJour(dt);
    dessiner();
    idAnim = requestAnimationFrame(boucle);
  }

  function majClavier(e, appui) {
    if (!actif) return;
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === "INPUT" || tag === "SELECT") return;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
      e.preventDefault();
    }
    if (appui && !e.repeat && e.code === "Space" && etat === "perdu") {
      reinitialiser();
      return;
    }
    if (e.code === "KeyW" || e.code === "ArrowUp") touches.haut = appui;
    if (e.code === "KeyS" || e.code === "ArrowDown") touches.bas = appui;
    if (e.code === "KeyA" || e.code === "ArrowLeft") touches.gauche = appui;
    if (e.code === "KeyD" || e.code === "ArrowRight") touches.droite = appui;
    if (e.code === "Space") souris.appui = appui;
  }

  window.addEventListener("keydown", (e) => majClavier(e, true));
  window.addEventListener("keyup", (e) => majClavier(e, false));

  canvas.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    souris.x = ((e.clientX - r.left) / r.width) * L;
    souris.y = ((e.clientY - r.top) / r.height) * H;
  });
  canvas.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse") {
      const r = canvas.getBoundingClientRect();
      souris.x = ((e.clientX - r.left) / r.width) * L;
      souris.y = ((e.clientY - r.top) / r.height) * H;
      souris.appui = true;
    }
  });
  window.addEventListener("pointerup", (e) => {
    if (e.pointerType === "mouse") souris.appui = false;
  });

  function brancherJoystick(idZone, idPouce, etatJoy, modeVisee) {
    const zone = document.getElementById(idZone);
    const pouce = document.getElementById(idPouce);
    if (!zone || !pouce) return;

    const maj = (clientX, clientY) => {
      const r = zone.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const maxR = r.width / 2 - 20;
      const dx = clientX - cx;
      const dy = clientY - cy;
      const d = Math.hypot(dx, dy);
      const ratio = d > maxR ? maxR / d : 1;
      const ox = dx * ratio;
      const oy = dy * ratio;
      pouce.style.transform = `translate(calc(-50% + ${ox}px), calc(-50% + ${oy}px))`;
      etatJoy.x = ox / maxR;
      etatJoy.y = oy / maxR;
      if (modeVisee) etatJoy.actif = Math.hypot(etatJoy.x, etatJoy.y) > 0.25;
    };

    const reset = () => {
      etatJoy.id = null;
      etatJoy.x = 0;
      etatJoy.y = 0;
      if (modeVisee) etatJoy.actif = false;
      pouce.style.transform = "translate(-50%, -50%)";
    };

    zone.addEventListener("pointerdown", (e) => {
      if (etatJoy.id !== null) return;
      etatJoy.id = e.pointerId;
      zone.setPointerCapture(e.pointerId);
      maj(e.clientX, e.clientY);
    });
    zone.addEventListener("pointermove", (e) => {
      if (e.pointerId === etatJoy.id) maj(e.clientX, e.clientY);
    });
    zone.addEventListener("pointerup", (e) => {
      if (e.pointerId === etatJoy.id) reset();
    });
    zone.addEventListener("pointercancel", (e) => {
      if (e.pointerId === etatJoy.id) reset();
    });
  }

  brancherJoystick("tank-joy-move", "tank-pouce-move", joyMove, false);
  brancherJoystick("tank-joy-aim", "tank-pouce-aim", joyAim, true);

  if (boutonMulti) {
    boutonMulti.addEventListener("click", () => {
      if (!window.TankMulti || !inputCodeSalon) return;
      const code = window.TankMulti.demarrer(
        inputCodeSalon.value,
        () => ({
          pseudo: lirePseudoTank(),
          x: joueur ? joueur.x : 75,
          y: joueur ? joueur.y : H / 2,
          angleCorps: joueur ? joueur.angleCorps : 0,
          angleCanon: joueur ? joueur.angleCanon : 0,
          pv: joueur ? joueur.pv : 0,
          vivant: etat === "en_cours"
        }),
        (t) => tirer(t, t.angle, false)
      );
      if (!code) {
        if (statutMulti) statutMulti.textContent = "Code : 3 à 8 lettres/chiffres";
        return;
      }
      if (statutMulti) statutMulti.textContent = `Salon PvP : ${code}`;
      if (boutonSolo) boutonSolo.hidden = false;
      reinitialiser();
    });
  }

  if (boutonSolo) {
    boutonSolo.addEventListener("click", () => {
      if (window.TankMulti) window.TankMulti.arreter();
      if (statutMulti) statutMulti.textContent = "Mode Solo (IA)";
      boutonSolo.hidden = true;
      reinitialiser();
    });
  }

  if (boutonRejouer) boutonRejouer.addEventListener("click", reinitialiser);

  window.demarrerChars = () => {
    chargerLeaderboardTank();
    if (!actif) {
      reinitialiser();
      actif = true;
      boucle();
    }
  };

  window.arreterChars = () => {
    actif = false;
    touches.haut = false;
    touches.bas = false;
    touches.gauche = false;
    touches.droite = false;
    souris.appui = false;
    if (window.TankMulti) window.TankMulti.arreter();
    if (statutMulti) statutMulti.textContent = "Mode Solo (IA)";
    if (boutonSolo) boutonSolo.hidden = true;
    if (idAnim !== null) cancelAnimationFrame(idAnim);
  };
})();
