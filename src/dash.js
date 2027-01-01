(() => {
  const FICHIER_MUSIQUE_MENU = "assets/MenuScreen.mp3";
  const FICHIER_MUSIQUE_NIVEAU = "assets/StereoMadness.mp3";
  const SEUIL_DEBLOCAGE = 6000;
  const CASE = 30;
  const SOL_Y = 210;
  const LARGEUR = 510;
  const HAUTEUR = 260;

  const el = (id) => document.getElementById(id);
  let btnDash = el("btn-dash");
  let zoneDash = el("zone-dash");

  if (!btnDash) {
    const btnCourse = el("btn-course");
    if (btnCourse && btnCourse.parentNode) {
      btnDash = document.createElement("button");
      btnDash.id = "btn-dash";
      btnDash.className = "btndash";
      btnDash.type = "button";
      btnDash.textContent = "Dash (" + SEUIL_DEBLOCAGE + ")";
      btnDash.style.color = "#fff";
      btnDash.style.backgroundColor = "#7c3aed";
      btnDash.style.textShadow = "1px 1px 1px #000";
      btnCourse.parentNode.appendChild(btnDash);
    }
  }

  if (!zoneDash) {
    const boite = document.querySelector(".boite-clicker");
    if (boite) {
      zoneDash = document.createElement("section");
      zoneDash.id = "zone-dash";
      zoneDash.style.display = "none";
      zoneDash.style.marginTop = "16px";
      const hudDiv = document.createElement("div");
      hudDiv.className = "jeu-hud";
      hudDiv.innerHTML =
        '<span>Stereo Madness : <strong id="dash-pct">0 %</strong></span>' +
        '<span>Essai : <strong id="dash-essai">1</strong></span>' +
        '<span>Record : <strong id="dash-record">0 %</strong></span>' +
        '<button id="btn-dash-jouer" type="button">Jouer</button>' +
        '<button id="btn-dash-son" type="button">Son : ON</button>';
      const statutDiv = document.createElement("div");
      statutDiv.id = "dash-statut";
      statutDiv.textContent = "Menu — Clique sur Jouer ou appuie sur Espace";
      const cvs = document.createElement("canvas");
      cvs.id = "dash-canvas";
      cvs.width = LARGEUR;
      cvs.height = HAUTEUR;
      cvs.style.display = "block";
      cvs.style.width = "100%";
      cvs.style.height = "auto";
      cvs.style.border = "2px solid #5b21b6";
      cvs.style.borderRadius = "10px";
      cvs.style.touchAction = "none";
      zoneDash.appendChild(hudDiv);
      zoneDash.appendChild(statutDiv);
      zoneDash.appendChild(cvs);
      boite.appendChild(zoneDash);
    }
  }

  const canvas = el("dash-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const affPct = el("dash-pct");
  const affEssai = el("dash-essai");
  const affRecord = el("dash-record");
  const affStatut = el("dash-statut");
  const btnJouer = el("btn-dash-jouer");
  const btnSon = el("btn-dash-son");

  const audioMenu = new Audio(FICHIER_MUSIQUE_MENU);
  audioMenu.loop = true;
  audioMenu.preload = "auto";
  const audioNiveau = new Audio(FICHIER_MUSIQUE_NIVEAU);
  audioNiveau.preload = "auto";

  let sonActif = true;
  let actif = false;
  let etat = "menu";
  let idRaf = null;
  let essai = 1;
  let record = 0;
  let maintien = false;
  let tPrev = 0;
  let finMort = 0;
  let eclats = new Array();
  let mortX = 0;
  let mortY = 0;

  try {
    const recSave = Number(localStorage.getItem("cookie_dash_record_v1") || 0);
    if (!Number.isNaN(recSave)) record = Math.max(0, Math.min(100, recSave));
  } catch (e) {}

    function construireStereoMadness() {
    const blocs = new Array();
    const pics = new Array();
    const portails = new Array();
    const bloc = (col, hCases, lCases = 1) => {
      blocs.push({
        x: col * CASE,
        y: SOL_Y - hCases * CASE,
        w: lCases * CASE,
        h: hCases * CASE
      });
    };
    const blocAir = (col, rangBas, hCases, lCases = 1) => {
      blocs.push({
        x: col * CASE,
        y: SOL_Y - (rangBas + hCases) * CASE,
        w: lCases * CASE,
        h: hCases * CASE
      });
    };
    const pic = (col, nb = 1, rangBas = 0) => {
      for (let i = 0; i < nb; i++) {
        pics.push({
          x: (col + i) * CASE,
          y: SOL_Y - (rangBas + 1) * CASE,
          w: CASE,
          h: CASE
        });
      }
    };

    pic(14, 1);
    pic(24, 2);

    bloc(34, 1, 1);
    bloc(39, 2, 1);
    bloc(44, 3, 2);

    pic(54, 2);

    bloc(63, 1, 5);
    pic(65, 1, 1);

    pic(76, 2);

    bloc(86, 1, 1);
    bloc(91, 2, 1);
    bloc(96, 2, 4);

    pic(108, 2);
    pic(119, 3);

    bloc(130, 1, 2);
    bloc(136, 2, 2);
    bloc(142, 3, 3);

    pic(153, 2);

    portails.push({ x: 163 * CASE, mode: "vaisseau" });
    for (let c = 170; c <= 210; c += 10) {
      const haut = ((c - 170) / 10) % 2 === 0;
      if (haut) {
        blocAir(c, 4, 2, 2);
        blocAir(c + 5, 0, 2, 2);
      } else {
        blocAir(c, 0, 2, 2);
        blocAir(c + 5, 4, 2, 2);
      }
    }

    portails.push({ x: 221 * CASE, mode: "cube" });
    pic(231, 2);

    bloc(240, 1, 1);
    bloc(245, 2, 1);
    bloc(250, 3, 2);

    pic(260, 3);

    bloc(271, 1, 3);
    pic(282, 2);

    bloc(292, 1, 1);
    bloc(297, 2, 2);
    pic(307, 2);

    return { blocs, pics, portails, finX: 318 * CASE };
  }
  const NIVEAU = construireStereoMadness();
  const joueur = { x: 96, y: SOL_Y - CASE, vy: 0, angle: 0, sol: true, mode: "cube" };
  function stopperAudios() {
    audioMenu.pause();
    audioNiveau.pause();
  }

  function jouerAudio(piste, reset = false) {
    stopperAudios();
    if (!sonActif || !actif) return;
    try {
      if (reset) piste.currentTime = 0;
      const p = piste.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    } catch (e) {}
  }

  function majHud() {
    const pct = Math.max(0, Math.min(100, Math.floor(((joueur.x - 96) / (NIVEAU.finX - 96)) * 100)));
    if (pct > record) {
      record = pct;
      try { localStorage.setItem("cookie_dash_record_v1", String(record)); } catch (e) {}
    }
    if (affPct) affPct.textContent = pct + " %";
    if (affEssai) affEssai.textContent = String(essai);
    if (affRecord) affRecord.textContent = record + " %";
  }

  function lancerEssai() {
    joueur.x = 96;
    joueur.y = SOL_Y - CASE;
    joueur.vy = 0;
    joueur.angle = 0;
    joueur.sol = true;
    joueur.mode = "cube";
    eclats = new Array();
    etat = "jeu";
    tPrev = 0;
    if (affStatut) affStatut.textContent = "Stereo Madness — Espace / clic pour sauter";
    jouerAudio(audioNiveau, true);
    majHud();
  }

  function mourir() {
    if (etat !== "jeu") return;
    etat = "mort";
    finMort = performance.now() + 550;
    mortX = joueur.x + CASE / 2;
    mortY = joueur.y + CASE / 2;
    eclats = new Array();
    for (let i = 0; i < 42; i++) {
      const ang = Math.random() * Math.PI * 2;
      const vit = 70 + Math.random() * 240;
      eclats.push({
        x: mortX,
        y: mortY,
        vx: Math.cos(ang) * vit,
        vy: Math.sin(ang) * vit - 45,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 14,
        l: 5 + Math.random() * 5,
        h: 3 + Math.random() * 4
      });
    }
    essai += 1;
    audioNiveau.pause();
    if (typeof window.jouerWilhelm === "function") window.jouerWilhelm();
    majHud();
  }

  function chevauche(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  function majPhysique(dt, now) {
    if (etat === "mort") {
      if (now >= finMort) lancerEssai();
      return;
    }
    if (etat !== "jeu") return;

    const vitX = 311.5;
    joueur.x += vitX * dt;

    for (const pt of NIVEAU.portails) {
      if (Math.abs(joueur.x - pt.x) < 16) joueur.mode = pt.mode;
    }

    if (joueur.mode === "vaisseau") {
      joueur.vy += (maintien ? -1380 : 1320) * dt;
      joueur.vy = Math.max(-340, Math.min(340, joueur.vy));
      joueur.y += joueur.vy * dt;
      joueur.angle = joueur.vy * 0.0014;
      if (joueur.y < 14) { joueur.y = 14; joueur.vy = 0; }
      if (joueur.y + CASE >= SOL_Y) { joueur.y = SOL_Y - CASE; joueur.vy = 0; }
    } else {
      if (maintien && joueur.sol) {
        joueur.vy = -592;
        joueur.sol = false;
      }
      joueur.vy += 2820 * dt;
      joueur.y += joueur.vy * dt;
      joueur.sol = false;
      if (joueur.y + CASE >= SOL_Y) {
        joueur.y = SOL_Y - CASE;
        joueur.vy = 0;
        joueur.sol = true;
      }
      if (joueur.sol) {
        joueur.angle = Math.round(joueur.angle / (Math.PI / 2)) * (Math.PI / 2);
      } else {
        joueur.angle += 7.5 * dt;
      }
    }

    for (const b of NIVEAU.blocs) {
      if (b.x + b.w < joueur.x - 10 || b.x > joueur.x + CASE + 10) continue;
      if (!chevauche(joueur.x + 2, joueur.y + 2, CASE - 4, CASE - 4, b.x, b.y, b.w, b.h)) continue;
      const venaitDuHaut = joueur.vy >= 0 && joueur.y + CASE - joueur.vy * dt <= b.y + 12;
      if (venaitDuHaut) {
        joueur.y = b.y - CASE;
        joueur.vy = 0;
        joueur.sol = true;
      } else {
        mourir();
        return;
      }
    }

    for (const p of NIVEAU.pics) {
      if (p.x + p.w < joueur.x || p.x > joueur.x + CASE) continue;
      if (chevauche(joueur.x + 6, joueur.y + 6, CASE - 12, CASE - 12, p.x + 8, p.y + 9, p.w - 16, p.h - 11)) {
        mourir();
        return;
      }
    }

    if (joueur.x >= NIVEAU.finX) {
      etat = "gagne";
      if (typeof window.ajouter === "function") window.ajouter(800);
      if (affStatut) affStatut.textContent = "Stereo Madness terminé ! +800 cookies";
      jouerAudio(audioMenu, true);
    }
    majHud();
  }
  function dessiner() {
    const now = performance.now();
    const camX = etat === "menu" ? (now * 0.08) % 600 : joueur.x - 115;
    const progress = Math.max(0, Math.min(1, joueur.x / NIVEAU.finX));
    const colFond = progress < 0.48 ? "#2325b8" : progress < 0.72 ? "#5b1fa6" : "#0f6a6e";
    const colPanneau = progress < 0.48 ? "#1c1ea0" : progress < 0.72 ? "#4a168a" : "#0c5659";
    const colTeinte = progress < 0.48 ? "rgba(48, 56, 220, 0.58)" : progress < 0.72 ? "rgba(126, 34, 206, 0.58)" : "rgba(20, 184, 166, 0.52)";

    ctx.fillStyle = colFond;
    ctx.fillRect(0, 0, LARGEUR, HAUTEUR);

    const pScroll = ((camX * 0.22) % 150 + 150) % 150;
    ctx.fillStyle = colPanneau;
    ctx.strokeStyle = "rgba(12, 14, 70, 0.45)";
    ctx.lineWidth = 2;
    for (let x = -pScroll - 150; x < LARGEUR + 150; x += 150) {
      ctx.fillRect(x + 8, 8, 134, 92);
      ctx.strokeRect(x + 8, 8, 134, 92);
      ctx.fillRect(x + 48, 112, 134, 90);
      ctx.strokeRect(x + 48, 112, 134, 90);
    }

    const motifMontagne = 260;
    const decMontagne = ((camX * 0.38) % motifMontagne + motifMontagne) % motifMontagne;
    const sommets = new Array(
      new Array(18, 42, 34),
      new Array(62, 26, 22),
      new Array(136, 54, 44),
      new Array(184, 30, 24),
      new Array(228, 38, 30)
    );
    ctx.save();
    for (let base = -decMontagne - motifMontagne; base < LARGEUR + motifMontagne; base += motifMontagne) {
      for (const s of sommets) {
        const cx = base + s[0];
        const demi = s[1] * 0.5;
        const h = s[2];
        const gradMont = ctx.createLinearGradient(0, SOL_Y - h, 0, SOL_Y);
        gradMont.addColorStop(0, "rgba(255, 255, 255, 0.92)");
        gradMont.addColorStop(0.75, "rgba(224, 231, 255, 0.65)");
        gradMont.addColorStop(1, "rgba(199, 210, 254, 0.15)");
        ctx.fillStyle = gradMont;
        ctx.beginPath();
        ctx.moveTo(cx - demi, SOL_Y);
        ctx.lineTo(cx, SOL_Y - h);
        ctx.lineTo(cx + demi, SOL_Y);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();

    ctx.save();
    ctx.translate(-camX, 0);

    const debutHerbe = Math.floor(camX / 12) * 12 - 12;
    ctx.fillStyle = "#04050a";
    ctx.beginPath();
    ctx.moveTo(debutHerbe, SOL_Y);
    for (let hx = debutHerbe; hx < camX + LARGEUR + 24; hx += 12) {
      const pointe = 7 + ((Math.abs(hx * 7) % 5) * 1.4);
      ctx.lineTo(hx + 6, SOL_Y - pointe);
      ctx.lineTo(hx + 12, SOL_Y);
    }
    ctx.closePath();
    ctx.fill();

    for (const b of NIVEAU.blocs) {
      if (b.x + b.w < camX - 24 || b.x > camX + LARGEUR + 24) continue;
      const teteH = Math.min(CASE, b.h);
      const resteH = b.h - teteH;

      if (resteH > 0) {
        const yCol = b.y + teteH;
        ctx.fillStyle = "#060712";
        ctx.fillRect(b.x, yCol, b.w, resteH);
        ctx.strokeStyle = "#313ad4";
        ctx.lineWidth = 2;
        for (let gx = b.x + 10; gx < b.x + b.w - 2; gx += 10) {
          ctx.beginPath();
          ctx.moveTo(gx, yCol);
          ctx.lineTo(gx, yCol + resteH);
          ctx.stroke();
        }
        for (let gy = yCol + 12; gy < yCol + resteH - 2; gy += 12) {
          ctx.beginPath();
          ctx.moveTo(b.x, gy);
          ctx.lineTo(b.x + b.w, gy);
          ctx.stroke();
        }
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.strokeRect(b.x, yCol, b.w, resteH);
      }

      const grad = ctx.createLinearGradient(0, b.y, 0, b.y + teteH);
      grad.addColorStop(0, "#03040a");
      grad.addColorStop(0.65, "#08091a");
      grad.addColorStop(1, colTeinte);
      ctx.fillStyle = grad;
      ctx.fillRect(b.x, b.y, b.w, teteH);

      ctx.save();
      ctx.shadowColor = "#ffffff";
      ctx.shadowBlur = 7;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.2;
      ctx.strokeRect(b.x, b.y, b.w, teteH);
      ctx.restore();

      if (b.y + b.h >= SOL_Y - 1 && b.w <= CASE * 2) {
        const cx = b.x + b.w / 2;
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, b.y - 2);
        ctx.lineTo(cx, b.y - 8);
        ctx.stroke();
        ctx.save();
        ctx.shadowColor = "#ffffff";
        ctx.shadowBlur = 6;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, b.y - 16, 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    for (const p of NIVEAU.pics) {
      if (p.x + p.w < camX - 24 || p.x > camX + LARGEUR + 24) continue;
      const gradPic = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
      gradPic.addColorStop(0, "#04050c");
      gradPic.addColorStop(1, colTeinte);
      ctx.save();
      ctx.shadowColor = "#e0e7ff";
      ctx.shadowBlur = 6;
      ctx.fillStyle = gradPic;
      ctx.strokeStyle = "#cbd5ff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x + 2, p.y + p.h);
      ctx.lineTo(p.x + p.w / 2, p.y + 3);
      ctx.lineTo(p.x + p.w - 2, p.y + p.h);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    for (const pt of NIVEAU.portails) {
      ctx.fillStyle = pt.mode === "vaisseau" ? "rgba(236, 72, 153, 0.55)" : "rgba(56, 189, 248, 0.55)";
      ctx.fillRect(pt.x - 8, 12, 16, SOL_Y - 12);
    }

    if (etat === "mort") {
      const age = Math.max(0, 1 - (finMort - now) / 550);
      ctx.fillStyle = "rgba(241, 245, 249, " + (0.68 * (1 - age * 0.45)).toFixed(2) + ")";
      ctx.beginPath();
      ctx.arc(mortX, mortY, 20 + age * 14, 0, Math.PI * 2);
      ctx.fill();
      for (const ec of eclats) {
        const px = ec.x + ec.vx * age * 0.55;
        const py = ec.y + ec.vy * age * 0.55 + 160 * age * age * 0.3;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(ec.rot + ec.vRot * age * 0.55);
        ctx.fillStyle = "#fde047";
        ctx.fillRect(-ec.l / 2, -ec.h / 2, ec.l, ec.h);
        ctx.restore();
      }
    } else {
      ctx.save();
      ctx.translate(joueur.x + CASE / 2, joueur.y + CASE / 2);
      ctx.rotate(joueur.angle);
      if (joueur.mode === "vaisseau") {
        ctx.fillStyle = "#f472b6";
        ctx.beginPath();
        ctx.moveTo(15, 0);
        ctx.lineTo(-13, -10);
        ctx.lineTo(-9, 0);
        ctx.lineTo(-13, 10);
        ctx.closePath();
        ctx.fill();
     } else {
        ctx.fillStyle = "#22c55e";
        ctx.fillRect(-CASE / 2, -CASE / 2, CASE, CASE);
        ctx.strokeStyle = "#f8fafc";
        ctx.lineWidth = 2;
        ctx.strokeRect(-CASE / 2, -CASE / 2, CASE, CASE);
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-CASE / 2 + 2, -CASE / 2 + 2, CASE - 4, CASE - 4);
        ctx.fillStyle = "#4c1d95";
        ctx.fillRect(-9, -9, 18, 18);
        ctx.strokeStyle = "#0f172a";
        ctx.strokeRect(-9, -9, 18, 18);
        ctx.fillStyle = "#84cc16";
        ctx.fillRect(-4, -4, 8, 8);
      }

      ctx.restore();
    }

    ctx.restore();

    ctx.fillStyle = "#020308";
    ctx.fillRect(0, SOL_Y, LARGEUR, HAUTEUR - SOL_Y);
    ctx.save();
    ctx.shadowColor = "#ffffff";
    ctx.shadowBlur = 8;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, SOL_Y - 1, LARGEUR, 3);
    ctx.restore();

    if (etat === "menu" || etat === "gagne") {
      ctx.fillStyle = "rgba(8, 10, 32, 0.45)";
      ctx.fillRect(0, 0, LARGEUR, HAUTEUR);
      ctx.fillStyle = "#fde047";
      ctx.textAlign = "center";
      ctx.font = "bold 22px system-ui, sans-serif";
      ctx.fillText(etat === "menu" ? "STEREO MADNESS" : "NIVEAU TERMINÉ !", LARGEUR / 2, HAUTEUR / 2 - 8);
      ctx.fillStyle = "#f8fafc";
      ctx.font = "600 13px system-ui, sans-serif";
      ctx.fillText("Espace ou clic pour lancer", LARGEUR / 2, HAUTEUR / 2 + 18);
      ctx.textAlign = "start";
    }
  }

  function boucle(now = performance.now()) {
    if (!actif) return;
    if (tPrev === 0) tPrev = now;
    const dt = Math.min(0.035, Math.max(0.002, (now - tPrev) / 1000));
    tPrev = now;
    majPhysique(dt, now);
    dessiner();
    idRaf = requestAnimationFrame(boucle);
  }

  const onAction = (v) => {
    maintien = v;
    if (v && actif && (etat === "menu" || etat === "gagne")) lancerEssai();
  };
  canvas.addEventListener("pointerdown", (e) => { e.preventDefault(); onAction(true); });
  window.addEventListener("pointerup", () => { maintien = false; });
  window.addEventListener("pointercancel", () => { maintien = false; });
  window.addEventListener("keydown", (e) => {
    const tag = document.activeElement && document.activeElement.tagName;
    if (!actif || tag === "INPUT" || tag === "SELECT") return;
    if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
      e.preventDefault();
      onAction(true);
    }
  });
  window.addEventListener("keyup", (e) => {
    if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") maintien = false;
  });

  if (btnJouer) btnJouer.addEventListener("click", () => lancerEssai());
  if (btnSon) {
    btnSon.addEventListener("click", () => {
      sonActif = !sonActif;
      btnSon.textContent = "Son : " + (sonActif ? "ON" : "OFF");
      if (!sonActif) stopperAudios();
      else jouerAudio(etat === "jeu" ? audioNiveau : audioMenu, false);
    });
  }

  const majDeblocage = () => {
    const sv = el("score-val");
    if (btnDash && sv) btnDash.disabled = (Number(sv.textContent) || 0) < SEUIL_DEBLOCAGE;
  };
  setInterval(majDeblocage, 250);
  majDeblocage();

  window.demarrerDash = () => {
    zoneDash.style.display = "block";
    actif = true;
    etat = "menu";
    tPrev = 0;
    majHud();
    jouerAudio(audioMenu, true);
    if (idRaf !== null) cancelAnimationFrame(idRaf);
    idRaf = requestAnimationFrame(boucle);
  };
  window.arreterDash = () => {
    actif = false;
    maintien = false;
    stopperAudios();
    if (idRaf !== null) cancelAnimationFrame(idRaf);
    idRaf = null;
    if (zoneDash) zoneDash.style.display = "none";
  };

  if (btnDash) {
    btnDash.addEventListener("click", () => {
      for (const id of new Array("zone-video", "zone-snake", "zone-jeu", "zone-tank", "zone-course")) {
        const z = el(id);
        if (z) z.style.display = "none";
      }
    if (typeof window.arreterSnake === "function") window.arreterSnake();
    if (typeof window.arreterPlateforme === "function") window.arreterPlateforme();
    if (typeof window.arreterChars === "function") window.arreterChars();
    if (typeof window.arreterCourse === "function") window.arreterCourse();
    window.demarrerDash();
    });
  }
})();