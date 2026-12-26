(() => {
  const canvas = document.getElementById("jeu-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  const affichagePieces = document.getElementById("jeu-pieces");
  const affichageStatut = document.getElementById("jeu-statut");
  const affichageTimer = document.getElementById("jeu-timer");
let debutChrono = 0;
let tempsEcouleMs = 0;

function formaterTemps(ms) {
  const dixiemes = Math.floor(ms / 100);
  const minutes = String(Math.floor(dixiemes / 600)).padStart(2, "0");
  const secondes = String(Math.floor((dixiemes % 600) / 10)).padStart(2, "0");
  return `${minutes}:${secondes}.${dixiemes % 10}`;
}

  const boutonRejouer = document.getElementById("btn-jeu-rejouer");

  const LARGEUR = canvas.width;
  const HAUTEUR = canvas.height;
  const LARGEUR_MONDE = 1750;
  const GRAVITE = 0.6;
  const VITESSE = 4.2;
  const FORCE_SAUT = -11.5;

  const touches = { gauche: false, droite: false, saut: false };

  let joueur;
  let cameraX = 0;
  let pieces = [];
  let ennemis = [];
  let etatPartie = "en_cours"; // "en_cours" | "gagne" | "perdu"
  let boucleActive = false;
  let idAnimation = null;

  const plateformes = [
    { x: 0, y: 260, w: 380, h: 40 },
    { x: 440, y: 260, w: 300, h: 40 },
    { x: 230, y: 190, w: 110, h: 18 },
    { x: 520, y: 180, w: 120, h: 18 },
    { x: 800, y: 220, w: 160, h: 80 },
    { x: 1020, y: 260, w: 320, h: 40 },
    { x: 1120, y: 175, w: 110, h: 18 },
    { x: 1400, y: 260, w: 350, h: 40 }
  ];

  const drapeau = { x: 1650, y: 140, w: 12, h: 120 };

  function reinitialiserNiveau() {
    joueur = { x: 40, y: 200, w: 26, h: 32, vx: 0, vy: 0, auSol: false };
    cameraX = 0;
    etatPartie = "en_cours";
    debutChrono = performance.now();
tempsEcouleMs = 0;
if (affichageTimer) affichageTimer.textContent = formaterTemps(0);

    pieces = [
      { x: 270, y: 160, prise: false },
      { x: 305, y: 160, prise: false },
      { x: 565, y: 150, prise: false },
      { x: 600, y: 150, prise: false },
      { x: 880, y: 190, prise: false },
      { x: 1160, y: 145, prise: false },
      { x: 1195, y: 145, prise: false },
      { x: 1480, y: 225, prise: false }
    ];
    ennemis = [
      { x: 470, y: 236, w: 26, h: 24, vx: 1.5, minX: 445, maxX: 710, actif: true },
      { x: 1060, y: 236, w: 26, h: 24, vx: 1.8, minX: 1025, maxX: 1310, actif: true }
    ];
    mettreAJourHud();
  }

  function mettreAJourHud() {
    const nbPrises = pieces.filter((p) => p.prise).length;
    affichagePieces.textContent = `${nbPrises} / ${pieces.length}`;
    if (etatPartie === "gagne") {
      affichageStatut.textContent = "Arrivée atteinte ! +250 points bonus";
    } else if (etatPartie === "perdu") {
      affichageStatut.textContent = "Raté ! Clique sur Rejouer";
    } else {
      affichageStatut.textContent = "Atteins le drapeau à droite";
    }
  }

  function chevauche(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  function mettreAJour() {
    if (etatPartie !== "en_cours") return;
        tempsEcouleMs = performance.now() - debutChrono;
    if (affichageTimer) affichageTimer.textContent = formaterTemps(tempsEcouleMs);


    joueur.vx = 0;
    if (touches.gauche) joueur.vx -= VITESSE;
    if (touches.droite) joueur.vx += VITESSE;
    if (touches.saut && joueur.auSol) {
      joueur.vy = FORCE_SAUT;
      joueur.auSol = false;
    }

    // Déplacement horizontal et collisions
    joueur.x += joueur.vx;
    if (joueur.x < 0) joueur.x = 0;
    if (joueur.x + joueur.w > LARGEUR_MONDE) joueur.x = LARGEUR_MONDE - joueur.w;

    for (const p of plateformes) {
      if (chevauche(joueur, p)) {
        if (joueur.vx > 0) joueur.x = p.x - joueur.w;
        else if (joueur.vx < 0) joueur.x = p.x + p.w;
      }
    }

    // Gravité, déplacement vertical et collisions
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

    if (joueur.y > HAUTEUR + 40) {
      etatPartie = "perdu";
      mettreAJourHud();
      return;
    }

    // Jetons dorés
    for (const piece of pieces) {
      if (piece.prise) continue;
      const boite = { x: piece.x - 9, y: piece.y - 9, w: 18, h: 18 };
      if (chevauche(joueur, boite)) {
        piece.prise = true;
        mettreAJourHud();
      }
    }

    // Patrouilleurs (rebondir dessus les neutralise)
    for (const e of ennemis) {
      if (!e.actif) continue;
      e.x += e.vx;
      if (e.x < e.minX || e.x + e.w > e.maxX) e.vx *= -1;

      if (chevauche(joueur, e)) {
        if (joueur.vy > 0 && joueur.y + joueur.h - joueur.vy <= e.y + 8) {
          e.actif = false;
          joueur.vy = -8.5;
        } else {
          etatPartie = "perdu";
          mettreAJourHud();
          return;
        }
      }
    }

    // Drapeau d'arrivée
    if (chevauche(joueur, drapeau)) {
      etatPartie = "gagne";
      mettreAJourHud();
      if (typeof window.ajouter === "function") {
        window.ajouter(250);
      }
    }

    cameraX = Math.max(
      0,
      Math.min(LARGEUR_MONDE - LARGEUR, joueur.x - LARGEUR * 0.35)
    );
  }

  function dessiner() {
    ctx.clearRect(0, 0, LARGEUR, HAUTEUR);

    // Ciel et collines originales
    ctx.fillStyle = "#bae6fd";
    ctx.fillRect(0, 0, LARGEUR, HAUTEUR);

    ctx.fillStyle = "#86efac";
    for (let i = 0; i < 6; i++) {
      const cx = i * 340 - cameraX * 0.4;
      ctx.beginPath();
      ctx.arc(cx, HAUTEUR, 120, Math.PI, 0);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(-cameraX, 0);

    // Plateformes
    for (const p of plateformes) {
      ctx.fillStyle = "#78350f";
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = "#16a34a";
      ctx.fillRect(p.x, p.y, p.w, 8);
    }

    // Jetons
    for (const piece of pieces) {
      if (piece.prise) continue;
      ctx.fillStyle = "#facc15";
      ctx.beginPath();
      ctx.arc(piece.x, piece.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#a16207";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Patrouilleurs
    for (const e of ennemis) {
      if (!e.actif) continue;
      ctx.fillStyle = "#7c3aed";
      ctx.fillRect(e.x, e.y, e.w, e.h);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(e.x + 5, e.y + 6, 5, 5);
      ctx.fillRect(e.x + 16, e.y + 6, 5, 5);
    }

    // Drapeau d'arrivée
    ctx.fillStyle = "#334155";
    ctx.fillRect(drapeau.x, drapeau.y, 6, drapeau.h);
    ctx.fillStyle = "#0ea5e9";
    ctx.beginPath();
    ctx.moveTo(drapeau.x + 6, drapeau.y);
    ctx.lineTo(drapeau.x + 48, drapeau.y + 18);
    ctx.lineTo(drapeau.x + 6, drapeau.y + 36);
    ctx.closePath();
    ctx.fill();

    // Personnage joueur original (cube-robot bleu sarcelle)
    ctx.fillStyle = "#0f766e";
    ctx.fillRect(joueur.x, joueur.y, joueur.w, joueur.h);
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(joueur.x + 5, joueur.y + 8, 6, 6);
    ctx.fillRect(joueur.x + 15, joueur.y + 8, 6, 6);

    ctx.restore();
  }

  function boucle() {
    if (!boucleActive) return;
    mettreAJour();
    dessiner();
    idAnimation = requestAnimationFrame(boucle);
  }

  function definirTouche(e, actif) {
    if (!boucleActive) return;
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "Space"].includes(e.code)) {
      e.preventDefault();
    }
    if (e.code === "ArrowLeft" || e.code === "KeyA") touches.gauche = actif;
    if (e.code === "ArrowRight" || e.code === "KeyD") touches.droite = actif;
    if (e.code === "ArrowUp" || e.code === "KeyW" || e.code === "Space") {
      touches.saut = actif;
    }
  }

  window.addEventListener("keydown", (e) => definirTouche(e, true));
  window.addEventListener("keyup", (e) => definirTouche(e, false));

  document.querySelectorAll("[data-ctrl]").forEach((btn) => {
    const action = btn.dataset.ctrl;
    btn.addEventListener("pointerdown", () => {
      touches[action] = true;
    });
    btn.addEventListener("pointerup", () => {
      touches[action] = false;
    });
    btn.addEventListener("pointerleave", () => {
      touches[action] = false;
    });
  });

  boutonRejouer.addEventListener("click", reinitialiserNiveau);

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
    if (idAnimation !== null) cancelAnimationFrame(idAnimation);
  };
const URL_FIREBASE = [
  "https://lasntcbien-default-rtdb",
  "europe-west1",
  "firebasedatabase",
  "app"
].join(".");

const CLE_PSEUDO = "capytale_clicker_pseudo_v1";
const champPseudo = document.getElementById("input-pseudo");
const listeLeaderboard = document.getElementById("liste-leaderboard");

try {
  champPseudo.value = localStorage.getItem(CLE_PSEUDO) || "";
} catch (e) {}

champPseudo.addEventListener("input", () => {
  try {
    localStorage.setItem(CLE_PSEUDO, champPseudo.value.trim());
  } catch (e) {}
});

async function chargerLeaderboard() {
  if (!listeLeaderboard) return;
  try {
    const rep = await fetch(`${URL_FIREBASE}/leaderboard.json`);
    if (!rep.ok) throw new Error("Lecture impossible");
    const donnees = await rep.json();
    const scores = donnees ? Object.values(donnees) : [];
    scores.sort((a, b) => a.tempsMs - b.tempsMs);
    const top10 = scores.slice(0, 10);
    listeLeaderboard.textContent = "";
    if (top10.length === 0) {
      const li = document.createElement("li");
      li.textContent = "Aucun temps enregistré pour le moment.";
      listeLeaderboard.appendChild(li);
      return;
    }
    for (const s of top10) {
      const li = document.createElement("li");
      li.textContent = `${s.pseudo} — ${formaterTemps(s.tempsMs)}`;
      listeLeaderboard.appendChild(li);
    }
  } catch (e) {
    listeLeaderboard.textContent = "";
    const li = document.createElement("li");
    li.textContent = "Classement indisponible hors ligne.";
    listeLeaderboard.appendChild(li);
  }
}

async function envoyerScore(ms) {
  const pseudo = (champPseudo.value.trim() || "Anonyme").slice(0, 16);
  try {
    await fetch(`${URL_FIREBASE}/leaderboard.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pseudo, tempsMs: Math.round(ms) })
    });
    await chargerLeaderboard();
  } catch (e) {}
}

window.enregistrerScorePlateforme = envoyerScore;
chargerLeaderboard();


})();
