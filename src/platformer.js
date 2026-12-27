(() => {
  const canvas = document.getElementById("jeu-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  const affichagePieces = document.getElementById("jeu-pieces");
  const affichageStatut = document.getElementById("jeu-statut");
  const affichageTimer = document.getElementById("jeu-timer");
  const selectNiveau = document.getElementById("select-niveau");
  const boutonRejouer = document.getElementById("btn-jeu-rejouer");
  const champPseudo = document.getElementById("input-pseudo");
  const listeLeaderboard = document.getElementById("liste-leaderboard");
  const titreLeaderboard = document.getElementById("titre-leaderboard");

  const URL_FIREBASE = [
    "https://lasntcbien-default-rtdb",
    "europe-west1",
    "firebasedatabase",
    "app"
  ].join(".");
  const CLE_PSEUDO = "capytale_clicker_pseudo_v1";
  const EST_MOBILE = window.matchMedia("(pointer: coarse)").matches
    || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const RACINE_LEADERBOARD = EST_MOBILE ? "leaderboard_mobile" : "leaderboard_pc";

  const sonChute = new Audio("assets/Wilhelm_scream.mp3");
  sonChute.preload = "auto";

  function jouerCriChute() {
    sonChute.currentTime = 0;
    sonChute.play().catch(() => {});
  }

  const LARGEUR = canvas.width;
  const HAUTEUR = canvas.height;
  const GRAVITE = 0.6;
  const VITESSE = 4.2;
  const FORCE_SAUT = -11.5;

  const NIVEAUX = [
    {
      largeurMonde: 1750,
      hauteurMonde: HAUTEUR,
      depart: { x: 40, y: 200 },
      ciel: "#bae6fd",
      colline: "#86efac",
      bonus: 250,
      plateformes: [
        { x: 0, y: 260, w: 380, h: 40 },
        { x: 440, y: 260, w: 300, h: 40 },
        { x: 230, y: 190, w: 110, h: 18 },
        { x: 520, y: 180, w: 120, h: 18 },
        { x: 800, y: 220, w: 160, h: 80 },
        { x: 1020, y: 260, w: 320, h: 40 },
        { x: 1120, y: 175, w: 110, h: 18 },
        { x: 1400, y: 260, w: 350, h: 40 }
      ],
      drapeau: { x: 1650, y: 140, w: 12, h: 120 },
      pieces: [
        { x: 270, y: 160 }, { x: 305, y: 160 },
        { x: 565, y: 150 }, { x: 600, y: 150 },
        { x: 880, y: 190 }, { x: 1160, y: 145 },
        { x: 1195, y: 145 }, { x: 1480, y: 225 }
      ],
      ennemis: [
        { x: 470, y: 236, w: 26, h: 24, vx: 1.5, minX: 445, maxX: 710 },
        { x: 1060, y: 236, w: 26, h: 24, vx: 1.8, minX: 1025, maxX: 1310 }
      ]
    },
    {
      largeurMonde: 2100,
      hauteurMonde: HAUTEUR,
      depart: { x: 40, y: 200 },
      ciel: "#fed7aa",
      colline: "#fb923c",
      bonus: 500,
      plateformes: [
        { x: 0, y: 260, w: 260, h: 40 },
        { x: 330, y: 225, w: 140, h: 18 },
        { x: 540, y: 185, w: 150, h: 18 },
        { x: 760, y: 245, w: 310, h: 55 },
        { x: 870, y: 165, w: 100, h: 18 },
        { x: 1140, y: 215, w: 130, h: 18 },
        { x: 1340, y: 255, w: 320, h: 45 },
        { x: 1450, y: 170, w: 110, h: 18 },
        { x: 1730, y: 220, w: 120, h: 18 },
        { x: 1900, y: 255, w: 200, h: 45 }
      ],
      drapeau: { x: 2010, y: 135, w: 12, h: 120 },
      pieces: [
        { x: 380, y: 195 }, { x: 420, y: 195 },
        { x: 615, y: 155 }, { x: 920, y: 135 },
        { x: 1205, y: 185 }, { x: 1485, y: 140 },
        { x: 1525, y: 140 }, { x: 1790, y: 190 }
      ],
      ennemis: [
        { x: 780, y: 221, w: 26, h: 24, vx: 2.1, minX: 765, maxX: 1040 },
        { x: 1360, y: 231, w: 26, h: 24, vx: 2.2, minX: 1345, maxX: 1630 },
        { x: 1465, y: 146, w: 26, h: 24, vx: 1.4, minX: 1452, maxX: 1532 }
      ]
    },
    {
      largeurMonde: 2200,
      hauteurMonde: HAUTEUR,
      depart: { x: 40, y: 200 },
      ciel: "#0f172a",
      colline: "#1e293b",
      bonus: 750,
      plateformes: [
        { x: 0, y: 260, w: 280, h: 40 },
        { x: 350, y: 225, w: 120, h: 18 },
        { x: 540, y: 180, w: 120, h: 18 },
        { x: 730, y: 235, w: 150, h: 65 },
        { x: 960, y: 195, w: 130, h: 18 },
        { x: 1170, y: 250, w: 290, h: 50 },
        { x: 1260, y: 165, w: 110, h: 18 },
        { x: 1540, y: 215, w: 130, h: 18 },
        { x: 1750, y: 175, w: 120, h: 18 },
        { x: 1940, y: 245, w: 260, h: 55 }
      ],
      drapeau: { x: 2090, y: 125, w: 12, h: 120 },
      pieces: [
        { x: 410, y: 195 }, { x: 600, y: 150 },
        { x: 805, y: 205 }, { x: 1025, y: 165 },
        { x: 1315, y: 135 }, { x: 1605, y: 185 },
        { x: 1810, y: 145 }, { x: 2020, y: 215 }
      ],
      ennemis: [
        { x: 745, y: 211, w: 26, h: 24, vx: 2.0, minX: 735, maxX: 850 },
        { x: 1190, y: 226, w: 26, h: 24, vx: 2.5, minX: 1175, maxX: 1425 },
        { x: 1960, y: 221, w: 26, h: 24, vx: 2.1, minX: 1945, maxX: 2060 }
      ]
    },
    {
      largeurMonde: LARGEUR,
      hauteurMonde: 920,
      depart: { x: 60, y: 810 },
      ciel: "#1e1b4b",
      colline: "#312e81",
      bonus: 1000,
      plateformes: [
        { x: 0, y: 870, w: 510, h: 50 },
        { x: 310, y: 790, w: 160, h: 18 },
        { x: 90, y: 710, w: 170, h: 18 },
        { x: 290, y: 630, w: 170, h: 18 },
        { x: 70, y: 550, w: 180, h: 18 },
        { x: 270, y: 470, w: 170, h: 18 },
        { x: 80, y: 390, w: 170, h: 18 },
        { x: 280, y: 310, w: 170, h: 18 },
        { x: 100, y: 230, w: 170, h: 18 },
        { x: 250, y: 150, w: 220, h: 22 }
      ],
      drapeau: { x: 420, y: 30, w: 12, h: 120 },
      pieces: [
        { x: 390, y: 760 }, { x: 175, y: 680 },
        { x: 375, y: 600 }, { x: 160, y: 520 },
        { x: 355, y: 440 }, { x: 165, y: 360 },
        { x: 365, y: 280 }, { x: 185, y: 200 }
      ],
      ennemis: [
        { x: 110, y: 526, w: 26, h: 24, vx: 1.6, minX: 75, maxX: 220 },
        { x: 100, y: 366, w: 26, h: 24, vx: 1.8, minX: 85, maxX: 220 }
      ]
    }
  ];

  const touches = { gauche: false, droite: false, saut: false };
  let indexNiveau = 0;
  let plateformes = NIVEAUX[0].plateformes;
  let drapeau = NIVEAUX[0].drapeau;
  let largeurMonde = NIVEAUX[0].largeurMonde;
  let hauteurMonde = NIVEAUX[0].hauteurMonde;
  let joueur;
  let cameraX = 0;
  let cameraY = 0;
  let pieces = [];
  let ennemis = [];
  let etatPartie = "en_cours";
  let debutChrono = 0;
  let tempsEcouleMs = 0;
  let boucleActive = false;
  let idAnimation = null;

  function urlLeaderboard(numNiveau = indexNiveau) {
    return `${URL_FIREBASE}/${RACINE_LEADERBOARD}/niveau_${numNiveau + 1}.json`;
  }

  function majTitreLeaderboard() {
    if (!titreLeaderboard) return;
    const appareil = EST_MOBILE ? "Téléphone" : "PC";
    titreLeaderboard.textContent = `Top 10 ${appareil} — Niveau ${indexNiveau + 1}`;
  }
  function formaterTemps(ms) {
    const surMs = Math.max(0, Math.round(ms));
    const dixiemes = Math.floor(surMs / 100);
    const minutes = String(Math.floor(dixiemes / 600)).padStart(2, "0");
    const secondes = String(Math.floor((dixiemes % 600) / 10)).padStart(2, "0");
    return `${minutes}:${secondes}.${dixiemes % 10}`;
  }

  function afficherTimer(ms) {
    if (affichageTimer) affichageTimer.textContent = formaterTemps(ms);
  }

  function mettreAJourHud() {
    if (affichagePieces) {
      const nbPrises = pieces.filter((p) => p.prise).length;
      affichagePieces.textContent = `${nbPrises} / ${pieces.length}`;
    }
    if (!affichageStatut) return;
    if (etatPartie === "gagne") {
      affichageStatut.textContent = `Niveau ${indexNiveau + 1} fini en ${formaterTemps(tempsEcouleMs)} !`;
    } else if (etatPartie === "perdu") {
      affichageStatut.textContent = `Perdu au niveau ${indexNiveau + 1} ! Espace ou Rejouer`;
    } else {
      affichageStatut.textContent = `Niveau ${indexNiveau + 1} / ${NIVEAUX.length}`;
    }
  }

  function chargerNiveau(numero) {
    indexNiveau = Math.max(0, Math.min(NIVEAUX.length - 1, numero));
    if (selectNiveau) selectNiveau.value = String(indexNiveau);
    const niv = NIVEAUX[indexNiveau];
    plateformes = niv.plateformes;
    drapeau = niv.drapeau;
    largeurMonde = niv.largeurMonde;
    hauteurMonde = niv.hauteurMonde;
    const depart = niv.depart;
    joueur = { x: depart.x, y: depart.y, w: 26, h: 32, vx: 0, vy: 0, auSol: false };
    cameraX = 0;
    cameraY = Math.max(0, Math.min(hauteurMonde - HAUTEUR, joueur.y - HAUTEUR * 0.6));
    etatPartie = "en_cours";
    debutChrono = performance.now();
    tempsEcouleMs = 0;
    afficherTimer(0);
    pieces = niv.pieces.map((p) => ({ x: p.x, y: p.y, prise: false }));
    ennemis = niv.ennemis.map((e) => ({ ...e, actif: true }));
    majTitreLeaderboard();
    mettreAJourHud();
    chargerLeaderboard(indexNiveau);
  }

  function reinitialiserNiveau() {
    sonChute.pause();
    sonChute.currentTime = 0;
    const choisi = selectNiveau ? Number(selectNiveau.value) || 0 : indexNiveau;
    chargerNiveau(choisi);
  }

  function chevauche(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function terminerPartie(resultat) {
    if (etatPartie !== "en_cours") return;
    tempsEcouleMs = performance.now() - debutChrono;
    afficherTimer(tempsEcouleMs);
    etatPartie = resultat;
    mettreAJourHud();

    if (resultat === "gagne") {
      if (typeof window.ajouter === "function") {
        window.ajouter(NIVEAUX[indexNiveau].bonus);
      }
      envoyerScore(indexNiveau, tempsEcouleMs);
    }
  }

  function mettreAJour() {
    if (etatPartie !== "en_cours") return;
    tempsEcouleMs = performance.now() - debutChrono;
    afficherTimer(tempsEcouleMs);

    joueur.vx = 0;
    if (touches.gauche) joueur.vx -= VITESSE;
    if (touches.droite) joueur.vx += VITESSE;
    if (touches.saut && joueur.auSol) {
      joueur.vy = FORCE_SAUT;
      joueur.auSol = false;
    }

    joueur.x += joueur.vx;
    if (joueur.x < 0) joueur.x = 0;
    if (joueur.x + joueur.w > largeurMonde) joueur.x = largeurMonde - joueur.w;

    for (const p of plateformes) {
      if (chevauche(joueur, p)) {
        if (joueur.vx > 0) joueur.x = p.x - joueur.w;
        else if (joueur.vx < 0) joueur.x = p.x + p.w;
      }
    }

    joueur.vy += GRAVITE;
    joueur.y += joueur.vy;
    joueur.auSol = false;

    for (const p of plateformes) {
      if (chevauche(joueur, p)) {
        if (joueur.vy > 0) {
          joueur.y = p.y - joueur.h;
          joueur.vy = 0;
          joueur.auSol = true;
        } else if (joueur.vy < 0) {
          joueur.y = p.y + p.h;
          joueur.vy = 0;
        }
      }
    }

    if (joueur.y > hauteurMonde + 40) {
      jouerCriChute();
      terminerPartie("perdu");
      return;
    }

    for (const piece of pieces) {
      if (piece.prise) continue;
      if (chevauche(joueur, { x: piece.x - 10, y: piece.y - 10, w: 20, h: 20 })) {
        piece.prise = true;
        mettreAJourHud();
      }
    }

    for (const e of ennemis) {
      if (!e.actif) continue;
      e.x += e.vx;
      if (e.x < e.minX || e.x + e.w > e.maxX) e.vx *= -1;
      if (chevauche(joueur, e)) {
        if (joueur.vy > 0 && joueur.y + joueur.h - joueur.vy <= e.y + 8) {
          e.actif = false;
          jouerCriChute();
          joueur.vy = -8.5;
        } else {
          terminerPartie("perdu");
          return;
        }
      }
    }

    if (chevauche(joueur, drapeau)) {
      terminerPartie("gagne");
      return;
    }

    cameraX = Math.max(0, Math.min(largeurMonde - LARGEUR, joueur.x - LARGEUR * 0.35));
    cameraY = Math.max(0, Math.min(hauteurMonde - HAUTEUR, joueur.y - HAUTEUR * 0.55));
  }
  function dessiner() {
    const niv = NIVEAUX[indexNiveau];
    ctx.clearRect(0, 0, LARGEUR, HAUTEUR);
    ctx.fillStyle = niv.ciel;
    ctx.fillRect(0, 0, LARGEUR, HAUTEUR);

    ctx.fillStyle = niv.colline;
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(i * 340 - cameraX * 0.4, HAUTEUR, 120, Math.PI, 0);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(-cameraX, -cameraY);

    for (const p of plateformes) {
      ctx.fillStyle = "#78350f";
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = "#16a34a";
      ctx.fillRect(p.x, p.y, p.w, 8);
    }

    for (const piece of pieces) {
      if (piece.prise) continue;
      ctx.fillStyle = "#c68642";
      ctx.beginPath();
      ctx.arc(piece.x, piece.y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#78350f";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = "#3e2723";
      ctx.beginPath();
      ctx.arc(piece.x - 4, piece.y - 3, 1.8, 0, Math.PI * 2);
      ctx.arc(piece.x + 3, piece.y - 4, 1.6, 0, Math.PI * 2);
      ctx.arc(piece.x + 4, piece.y + 3, 1.9, 0, Math.PI * 2);
      ctx.arc(piece.x - 3, piece.y + 4, 1.5, 0, Math.PI * 2);
      ctx.arc(piece.x, piece.y + 1, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const e of ennemis) {
      if (!e.actif) continue;
      ctx.fillStyle = "#7c3aed";
      ctx.fillRect(e.x, e.y, e.w, e.h);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(e.x + 5, e.y + 6, 5, 5);
      ctx.fillRect(e.x + 16, e.y + 6, 5, 5);
    }

    ctx.fillStyle = "#334155";
    ctx.fillRect(drapeau.x, drapeau.y, 6, drapeau.h);
    ctx.fillStyle = "#0ea5e9";
    ctx.beginPath();
    ctx.moveTo(drapeau.x + 6, drapeau.y);
    ctx.lineTo(drapeau.x + 48, drapeau.y + 18);
    ctx.lineTo(drapeau.x + 6, drapeau.y + 36);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#0f766e";
    ctx.fillRect(joueur.x, joueur.y, joueur.w, joueur.h);
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(joueur.x + 5, joueur.y + 8, 6, 6);
    ctx.fillRect(joueur.x + 15, joueur.y + 8, 6, 6);

    ctx.restore();

    if (etatPartie !== "en_cours") {
      ctx.fillStyle = "rgba(15, 23, 42, 0.62)";
      ctx.fillRect(0, 0, LARGEUR, HAUTEUR);

      const titre = etatPartie === "gagne"
        ? `NIVEAU ${indexNiveau + 1} TERMINÉ !`
        : `PERDU (Niveau ${indexNiveau + 1})`;
      const sousTitre = etatPartie === "gagne"
        ? `Temps : ${formaterTemps(tempsEcouleMs)} — Espace ou Rejouer`
        : "Appuie sur Espace ou Rejouer";

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = etatPartie === "gagne" ? "#fde047" : "#fca5a5";
      ctx.font = "bold 28px system-ui, sans-serif";
      ctx.fillText(titre, LARGEUR / 2, HAUTEUR / 2 - 16);

      ctx.fillStyle = "#f8fafc";
      ctx.font = "600 16px system-ui, sans-serif";
      ctx.fillText(sousTitre, LARGEUR / 2, HAUTEUR / 2 + 20);
      ctx.textAlign = "start";
      ctx.textBaseline = "alphabetic";
    }
  }

  function boucle() {
    if (!boucleActive) return;
    mettreAJour();
    dessiner();
    idAnimation = requestAnimationFrame(boucle);
  }

  function afficherMessageClassement(texte) {
    if (!listeLeaderboard) return;
    listeLeaderboard.textContent = "";
    const li = document.createElement("li");
    li.textContent = texte;
    listeLeaderboard.appendChild(li);
  }

  async function chargerLeaderboard(numNiveau = indexNiveau) {
    if (!listeLeaderboard) return;
    try {
      const rep = await fetch(urlLeaderboard(numNiveau), { cache: "no-store" });
      if (!rep.ok) throw new Error(`HTTP ${rep.status}`);
      const donnees = await rep.json();
      if (numNiveau !== indexNiveau) return;
      const scores = donnees
        ? Object.values(donnees).filter((s) => s && typeof s.tempsMs === "number")
        : [];
      scores.sort((a, b) => a.tempsMs - b.tempsMs);
      const top10 = scores.slice(0, 10);
      listeLeaderboard.textContent = "";
      if (top10.length === 0) {
        afficherMessageClassement("Aucun temps enregistré pour ce niveau.");
        return;
      }
      for (const s of top10) {
        const li = document.createElement("li");
        li.textContent = `${String(s.pseudo || "Anonyme")} — ${formaterTemps(s.tempsMs)}`;
        listeLeaderboard.appendChild(li);
      }
    } catch (e) {
      afficherMessageClassement(`Classement indisponible (${e.message})`);
    }
  }

    async function envoyerScore(numNiveau, ms) {
    if (!window.utilisateurConnecte) {
      afficherMessageClassement("Connecte-toi à un compte pour enregistrer ton temps.");
      return;
    }
    const pseudo = String(window.utilisateurConnecte).slice(0, 16);
    const tempsMs = Math.max(1000, Math.min(3600000, Math.round(ms)));
    try {
      const repLecture = await fetch(urlLeaderboard(numNiveau), { cache: "no-store" });
      if (!repLecture.ok) throw new Error(`HTTP ${repLecture.status}`);
      const donnees = await repLecture.json();

      const scores = donnees
        ? Object.values(donnees)
            .filter((s) => s && typeof s.tempsMs === "number")
            .map((s) => ({
              pseudo: String(s.pseudo || "Anonyme").slice(0, 16),
              tempsMs: Math.max(1000, Math.min(3600000, Math.round(s.tempsMs)))
            }))
        : [];

      const top10 = [...scores, { pseudo, tempsMs }]
        .sort((a, b) => a.tempsMs - b.tempsMs)
        .slice(0, 10);

      const entreDansTop10 = top10.some((s) => s.pseudo === pseudo && s.tempsMs === tempsMs);
      if (entreDansTop10) {
        const repEcriture = await fetch(urlLeaderboard(numNiveau), {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(top10)
        });
        if (!repEcriture.ok) throw new Error(`HTTP ${repEcriture.status}`);
      }

      await chargerLeaderboard(numNiveau);
    } catch (e) {
      afficherMessageClassement(`Erreur d'envoi (${e.message})`);
    }
  }

  if (champPseudo) {
    try {
      champPseudo.value = localStorage.getItem(CLE_PSEUDO) || "";
    } catch (e) {}
    champPseudo.addEventListener("input", () => {
      try {
        localStorage.setItem(CLE_PSEUDO, champPseudo.value.trim());
      } catch (e) {}
    });
  }

  function definirTouche(e, actif) {
    if (!boucleActive) return;
        const tagActif = document.activeElement && document.activeElement.tagName;
    if (tagActif === "INPUT" || tagActif === "SELECT") return;

    if (["ArrowLeft", "ArrowRight", "ArrowUp", "Space"].includes(e.code)) {
      e.preventDefault();
    }
    if (actif && !e.repeat && e.code === "Space" && etatPartie !== "en_cours") {
      reinitialiserNiveau();
      return;
    }
    if (e.code === "ArrowLeft" || e.code === "KeyA") touches.gauche = actif;
    if (e.code === "ArrowRight" || e.code === "KeyD") touches.droite = actif;
    if (e.code === "ArrowUp" || e.code === "KeyW" || e.code === "Space") {
      touches.saut = actif;
    }
  }

  window.addEventListener("keydown", (e) => definirTouche(e, true));
  window.addEventListener("keyup", (e) => definirTouche(e, false));

  const zoneJoystick = document.getElementById("joystick-zone");
  const pouceJoystick = document.getElementById("joystick-pouce");
  const boutonSautMobile = document.getElementById("btn-saut-mobile");
  let idDoigtJoystick = null;

  function reinitialiserJoystick() {
    idDoigtJoystick = null;
    touches.gauche = false;
    touches.droite = false;
    if (pouceJoystick) pouceJoystick.style.transform = "translate(-50%, -50%)";
  }

  function majJoystick(clientX) {
    if (!zoneJoystick || !pouceJoystick) return;
    const rect = zoneJoystick.getBoundingClientRect();
    const centreX = rect.left + rect.width / 2;
    const maxDeplacement = rect.width / 2 - 22;
    const dx = Math.max(-maxDeplacement, Math.min(maxDeplacement, clientX - centreX));
    const seuil = 10;

    pouceJoystick.style.transform = `translate(calc(-50% + ${dx}px), -50%)`;
    touches.gauche = dx < -seuil;
    touches.droite = dx > seuil;
  }

  if (zoneJoystick) {
    zoneJoystick.addEventListener("pointerdown", (e) => {
      if (idDoigtJoystick !== null) return;
      idDoigtJoystick = e.pointerId;
      zoneJoystick.setPointerCapture(e.pointerId);
      majJoystick(e.clientX);
    });
    zoneJoystick.addEventListener("pointermove", (e) => {
      if (e.pointerId !== idDoigtJoystick) return;
      majJoystick(e.clientX);
    });
    const relacherJoystick = (e) => {
      if (e.pointerId !== idDoigtJoystick) return;
      reinitialiserJoystick();
    };
    zoneJoystick.addEventListener("pointerup", relacherJoystick);
    zoneJoystick.addEventListener("pointercancel", relacherJoystick);
  }

  if (boutonSautMobile) {
    boutonSautMobile.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      touches.saut = true;
    });
    const relacherSaut = () => { touches.saut = false; };
    boutonSautMobile.addEventListener("pointerup", relacherSaut);
    boutonSautMobile.addEventListener("pointercancel", relacherSaut);
    boutonSautMobile.addEventListener("pointerleave", relacherSaut);
  }

  if (boutonRejouer) boutonRejouer.addEventListener("click", reinitialiserNiveau);

  if (selectNiveau) {
    selectNiveau.addEventListener("change", () => {
      const choisi = Number(selectNiveau.value) || 0;
      selectNiveau.blur();
      sonChute.pause();
      sonChute.currentTime = 0;
      chargerNiveau(choisi);
    });
  }

  window.demarrerPlateforme = () => {
    if (!boucleActive) {
      reinitialiserNiveau();
      boucleActive = true;
      boucle();
    }
  };

  window.arreterPlateforme = () => {
    boucleActive = false;
    touches.gauche = false;
    touches.droite = false;
    touches.saut = false;
    reinitialiserJoystick();
    if (idAnimation !== null) cancelAnimationFrame(idAnimation);
  };

  majTitreLeaderboard();
  chargerLeaderboard(0);
})();
