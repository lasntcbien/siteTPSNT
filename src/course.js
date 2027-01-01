(() => {
  const canvas = document.getElementById("course-canvas");
  if (!canvas) return;
  const URLS_THREE = new Array(
    new Array("https:/", "cdn.jsdelivr.net", "npm", "three@0.147.0", "build", "three.min.js").join("/"),
    new Array("https:/", "https://cloudflare.com", "ajax", "libs", "three.js", "0.147.0", "three.min.js").join("/")
  );
  const URL_FIREBASE = new Array(
    "https://lasntcbien-default-rtdb",
    "europe-west1",
    "firebasedatabase",
    "app"
  ).join(".");
  const EST_MOBILE = window.matchMedia("(pointer: coarse)").matches
    || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const NOM_LB = EST_MOBILE ? "leaderboard_course_mobile" : "leaderboard_course_pc";

  const el = (id) => document.getElementById(id);
  const selectMode = el("course-mode");
  const affTour = el("course-tour");
  const affTimer = el("course-timer");
  const affStatut = el("course-statut");
  const barreMulti = el("course-barre-multi");
  const inputCode = el("course-code-salon");
  const btnMulti = el("btn-course-multi");
  const btnRejouer = el("btn-course-rejouer");
  const titreLb = el("titre-course-leaderboard");
  const listeLb = el("liste-course-leaderboard");

  if (titreLb) {
    titreLb.textContent = EST_MOBILE
      ? "Top 10 Course 3D Téléphone (1 tour)"
      : "Top 10 Course 3D PC (1 tour)";
  }

  const wrap = document.createElement("div");
  wrap.className = "course-scene-wrap";
  canvas.parentNode.insertBefore(wrap, canvas);
  wrap.appendChild(canvas);

  const minimap = document.createElement("canvas");
  minimap.id = "course-minimap";
  minimap.width = 110;
  minimap.height = 110;
  wrap.appendChild(minimap);
  const mctx = minimap.getContext("2d");

  const compteurVitesse = document.createElement("div");
  compteurVitesse.id = "course-vitesse";
  compteurVitesse.textContent = "0 km/h";
  wrap.appendChild(compteurVitesse);

  const LONGUEUR_TOUR = 380;
  const DEMI_LARGEUR = 6.5;
  const OFFSET_BARRIERE = DEMI_LARGEUR + 1.15;
  const LIMITE_LAT = OFFSET_BARRIERE - 1.1;
  const t = { g: false, d: false, accel: false, frein: false };

  let actif = false;
  let idRaf = null;
  let renderer = null;
  let scene = null;
  let camera = null;
  let meshJoueur = null;
  let meshsBots = new Array();
  let meshsAdv = new Map();

  let mode = "chrono";
  let toursCible = 1;
  let s = 0;
  let tour = 1;
  let lat = 0;
  let vitesse = 0;
  let braquage = 0;
  let angleDerive = 0;
  let rotRoues = 0;
  let t0 = 0;
  let ms = 0;
  let tPrev = 0;
  let etat = "en_cours";
  let bots = new Array();

  let dragSouris = false;
  let dernX = 0;
  let dernY = 0;
  let yawCam = 0;
  let pitchCam = 0.28;

  const fmt = (v) => {
    const d = Math.floor(Math.max(0, Math.round(v)) / 100);
    return String(Math.floor(d / 600)).padStart(2, "0") + ":"
      + String(Math.floor((d % 600) / 10)).padStart(2, "0") + "." + (d % 10);
  };

  function pointCircuit(frac) {
    const a = frac * Math.PI * 2;
    const x = Math.sin(a) * 62 + Math.sin(a * 2) * 14;
    const z = Math.cos(a) * 44 + Math.sin(a * 3) * 8;
    const dx = Math.cos(a) * 62 + Math.cos(a * 2) * 28;
    const dz = -Math.sin(a) * 44 + Math.cos(a * 3) * 24;
    const n = Math.hypot(dx, dz) || 1;
    return { x, z, tx: dx / n, tz: dz / n, nx: dz / n, nz: -dx / n };
  }

  function versMinimap(x, z) {
    return { mx: 55 + x * 0.58, my: 55 + z * 0.72 };
  }

  function dessinerMinimap(advs) {
    if (!mctx) return;
    mctx.clearRect(0, 0, minimap.width, minimap.height);
    mctx.strokeStyle = "#94a3b8";
    mctx.lineWidth = 5;
    mctx.beginPath();
    for (let i = 0; i <= 80; i++) {
      const p = pointCircuit(i / 80);
      const pt = versMinimap(p.x, p.z);
      if (i === 0) mctx.moveTo(pt.mx, pt.my);
      else mctx.lineTo(pt.mx, pt.my);
    }
    mctx.closePath();
    mctx.stroke();

    const pDep = pointCircuit(0);
    const dep = versMinimap(pDep.x, pDep.z);
    mctx.fillStyle = "#fef08a";
    mctx.fillRect(dep.mx - 3, dep.my - 3, 6, 6);

    for (const b of bots) {
      const pb = pointCircuit(((b.s % 1) + 1) % 1);
      const pt = versMinimap(pb.x + pb.nx * b.lat, pb.z + pb.nz * b.lat);
      mctx.fillStyle = "#ef4444";
      mctx.beginPath();
      mctx.arc(pt.mx, pt.my, 3, 0, Math.PI * 2);
      mctx.fill();
    }

    for (const a of advs) {
      const pa = pointCircuit((((a.s || 0) % 1) + 1) % 1);
      const pt = versMinimap(pa.x + pa.nx * (a.lat || 0), pa.z + pa.nz * (a.lat || 0));
      mctx.fillStyle = "#3b82f6";
      mctx.beginPath();
      mctx.arc(pt.mx, pt.my, 3, 0, Math.PI * 2);
      mctx.fill();
    }

    const pj = pointCircuit(((s % 1) + 1) % 1);
    const ptJ = versMinimap(pj.x + pj.nx * lat, pj.z + pj.nz * lat);
    mctx.fillStyle = "#22c55e";
    mctx.beginPath();
    mctx.arc(ptJ.mx, ptJ.my, 4, 0, Math.PI * 2);
    mctx.fill();
  }
  function creerVoiture(couleur) {
    const racine = new THREE.Group();
    const chassis = new THREE.Group();
    const corps = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.56, 3.25),
      new THREE.MeshStandardMaterial({ color: couleur, roughness: 0.32, metalness: 0.25 })
    );
    corps.position.y = 0.56;
    chassis.add(corps);

    const cabine = new THREE.Mesh(
      new THREE.BoxGeometry(1.32, 0.48, 1.55),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.2 })
    );
    cabine.position.set(0, 1.04, -0.18);
    chassis.add(cabine);

    const phareMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
    for (const sx of new Array(-0.55, 0.55)) {
      const phare = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.08), phareMat);
      phare.position.set(sx, 0.58, 1.63);
      chassis.add(phare);
    }
    const feuMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    for (const sx of new Array(-0.55, 0.55)) {
      const feu = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.08), feuMat);
      feu.position.set(sx, 0.58, -1.63);
      chassis.add(feu);
    }
    racine.add(chassis);

    const geoPneu = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 14);
    geoPneu.rotateZ(Math.PI / 2);
    const matPneu = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
    const geoJante = new THREE.CylinderGeometry(0.18, 0.18, 0.3, 8);
    geoJante.rotateZ(Math.PI / 2);
    const matJante = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.7, roughness: 0.25 });

    const pivotsAvant = new Array();
    const roues = new Array();
    const positions = new Array(
      { x: -0.9, z: 1.05, avant: true },
      { x: 0.9, z: 1.05, avant: true },
      { x: -0.9, z: -1.05, avant: false },
      { x: 0.9, z: -1.05, avant: false }
    );
    for (const pr of positions) {
      const pivot = new THREE.Group();
      pivot.position.set(pr.x, 0.36, pr.z);
      const roue = new THREE.Group();
      roue.add(new THREE.Mesh(geoPneu, matPneu));
      roue.add(new THREE.Mesh(geoJante, matJante));
      pivot.add(roue);
      racine.add(pivot);
      roues.push(roue);
      if (pr.avant) pivotsAvant.push(pivot);
    }

    racine.userData = { chassis, pivotsAvant, roues };
    return racine;
  }

    function ajouterBarrieres() {
    const segs = 120;
    const matBlanc = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.25,
      roughness: 0.45,
      side: THREE.DoubleSide
    });
    const matRouge = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.5,
      side: THREE.DoubleSide
    });
    const matPoteau = new THREE.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.4,
      roughness: 0.65
    });

    const posBlanc = new Array();
    const posRouge = new Array();
    const matricesPoteaux = new Array();
    const dummy = new THREE.Object3D();

    for (const cote of new Array(-1, 1)) {
      for (let i = 0; i < segs; i++) {
        const p1 = pointCircuit(i / segs);
        const p2 = pointCircuit((i + 1) / segs);
        const x1 = p1.x + p1.nx * cote * OFFSET_BARRIERE;
        const z1 = p1.z + p1.nz * cote * OFFSET_BARRIERE;
        const x2 = p2.x + p2.nx * cote * OFFSET_BARRIERE;
        const z2 = p2.z + p2.nz * cote * OFFSET_BARRIERE;
        const cible = i % 2 === 0 ? posBlanc : posRouge;
        cible.push(
          x1, 0.42, z1,
          x1, 0.88, z1,
          x2, 0.42, z2,
          x1, 0.88, z1,
          x2, 0.88, z2,
          x2, 0.42, z2
        );
        if (i % 2 === 0) {
          dummy.position.set(x1, 0.5, z1);
          dummy.rotation.set(0, Math.atan2(p1.tx, p1.tz), 0);
          dummy.updateMatrix();
          matricesPoteaux.push(dummy.matrix.clone());
        }
      }
    }

    const geoBlanc = new THREE.BufferGeometry();
    geoBlanc.setAttribute("position", new THREE.Float32BufferAttribute(posBlanc, 3));
    geoBlanc.computeVertexNormals();
    scene.add(new THREE.Mesh(geoBlanc, matBlanc));

    const geoRouge = new THREE.BufferGeometry();
    geoRouge.setAttribute("position", new THREE.Float32BufferAttribute(posRouge, 3));
    geoRouge.computeVertexNormals();
    scene.add(new THREE.Mesh(geoRouge, matRouge));

    const poteaux = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.16, 1.0, 0.16),
      matPoteau,
      matricesPoteaux.length
    );
    for (let i = 0; i < matricesPoteaux.length; i++) {
      poteaux.setMatrixAt(i, matricesPoteaux[i]);
    }
    poteaux.instanceMatrix.needsUpdate = true;
    scene.add(poteaux);
  }


  function initScene() {
    if (renderer) return;
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setSize(canvas.width, canvas.height, false);
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x93c5fd);
    scene.fog = new THREE.Fog(0x93c5fd, 45, 145);

    camera = new THREE.PerspectiveCamera(62, canvas.width / canvas.height, 0.2, 220);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x3f6212, 0.9));
    const soleil = new THREE.DirectionalLight(0xffffff, 0.85);
    soleil.position.set(40, 80, 30);
    scene.add(soleil);

    const sol = new THREE.Mesh(
      new THREE.PlaneGeometry(320, 320),
      new THREE.MeshStandardMaterial({ color: 0x4d7c0f })
    );
    sol.rotation.x = -Math.PI / 2;
    scene.add(sol);

    const segs = 160;
    const pos = new Array();
    const idx = new Array();
    for (let i = 0; i <= segs; i++) {
      const p = pointCircuit(i / segs);
      pos.push(p.x - p.nx * DEMI_LARGEUR, 0.04, p.z - p.nz * DEMI_LARGEUR);
      pos.push(p.x + p.nx * DEMI_LARGEUR, 0.04, p.z + p.nz * DEMI_LARGEUR);
      if (i < segs) {
        const b = i * 2;
        idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }
    const geoRoute = new THREE.BufferGeometry();
    geoRoute.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geoRoute.setIndex(idx);
    geoRoute.computeVertexNormals();
    scene.add(new THREE.Mesh(geoRoute, new THREE.MeshStandardMaterial({ color: 0x334155, side: THREE.DoubleSide })));

    ajouterBarrieres();

    const dep = pointCircuit(0);
    const ligne = new THREE.Mesh(
      new THREE.BoxGeometry(DEMI_LARGEUR * 2, 0.06, 1.4),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    ligne.position.set(dep.x, 0.05, dep.z);
    ligne.rotation.y = Math.atan2(dep.tx, dep.tz);
    scene.add(ligne);

    for (let i = 0; i < 36; i++) {
      const p = pointCircuit(i / 36);
      const cote = i % 2 === 0 ? 1 : -1;
      const dist = OFFSET_BARRIERE + 4.5 + (i % 3) * 3;
      const arbre = new THREE.Mesh(
        new THREE.ConeGeometry(2.1, 6.2, 6),
        new THREE.MeshStandardMaterial({ color: 0x166534 })
      );
      arbre.position.set(p.x + p.nx * cote * dist, 3.1, p.z + p.nz * cote * dist);
      scene.add(arbre);
    }

    meshJoueur = creerVoiture(0x0f766e);
    scene.add(meshJoueur);
  }
  function chargerThree(cb, index = 0) {
    if (window.THREE) {
      cb();
      return;
    }
    if (index >= URLS_THREE.length) {
      if (affStatut) affStatut.textContent = "Impossible de charger Three.js";
      return;
    }
    const balise = document.createElement("script");
    balise.src = URLS_THREE[index];
    balise.addEventListener("load", () => {
      if (window.THREE) cb();
      else chargerThree(cb, index + 1);
    }, { once: true });
    balise.addEventListener("error", () => {
      balise.remove();
      chargerThree(cb, index + 1);
    }, { once: true });
    document.head.appendChild(balise);
  }

  function placerMesh(mesh, frac, decLat, lacet = 0, angleRouesAvant = 0, roulis = 0, spin = 0) {
    const p = pointCircuit(((frac % 1) + 1) % 1);
    mesh.position.set(p.x + p.nx * decLat, 0, p.z + p.nz * decLat);
    mesh.rotation.y = Math.atan2(p.tx, p.tz) + lacet;
    if (mesh.userData && mesh.userData.chassis) {
      mesh.userData.chassis.rotation.z = roulis;
      for (const pv of mesh.userData.pivotsAvant) pv.rotation.y = angleRouesAvant;
      for (const r of mesh.userData.roues) r.rotation.x = spin;
    }
  }

  function msgLb(texte) {
    if (!listeLb) return;
    listeLb.textContent = "";
    const li = document.createElement("li");
    li.textContent = texte;
    listeLb.appendChild(li);
  }

  async function chargerLb() {
    if (!listeLb) return;
    try {
      const rep = await fetch(URL_FIREBASE + "/" + NOM_LB + ".json", { cache: "no-store" });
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

  async function envoyerChrono(dureeMs) {
    if (!window.utilisateurConnecte) {
      msgLb("Connecte-toi à un compte pour enregistrer ton chrono.");
      return;
    }
    const pseudo = String(window.utilisateurConnecte).slice(0, 16);
    const tempsMs = Math.max(1000, Math.min(3600000, Math.round(dureeMs)));
    try {
      const rep = await fetch(URL_FIREBASE + "/" + NOM_LB + ".json", { cache: "no-store" });
      if (!rep.ok) throw new Error("HTTP " + rep.status);
      const data = await rep.json();
      const scores = data
        ? Object.values(data).filter((x) => x && typeof x.tempsMs === "number")
        : new Array();
      scores.push({ pseudo, tempsMs });
      scores.sort((a, b) => a.tempsMs - b.tempsMs);
      const top10 = scores.slice(0, 10);
      if (top10.some((x) => x.pseudo === pseudo && x.tempsMs === tempsMs)) {
        await fetch(URL_FIREBASE + "/" + NOM_LB + ".json", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(top10)
        });
      }
      await chargerLb();
    } catch (e) {}
  }

  function hud() {
    if (affTour) affTour.textContent = Math.min(tour, toursCible) + " / " + toursCible;
    if (affTimer) affTimer.textContent = fmt(ms);
    if (compteurVitesse) {
      const kmh = Math.round(Math.abs(vitesse) * 4.5);
      compteurVitesse.textContent = (vitesse < -0.5 ? "-" : "") + kmh + " km/h";
    }
  }

  function reinit() {
    mode = selectMode ? selectMode.value : "chrono";
    toursCible = mode === "chrono" ? 1 : 3;
    if (barreMulti) barreMulti.hidden = mode !== "multi";
    if (mode !== "multi" && window.CourseMulti) window.CourseMulti.arreter();
    s = 0;
    tour = 1;
    lat = 0;
    vitesse = 0;
    braquage = 0;
    angleDerive = 0;
    rotRoues = 0;
    t0 = 0;
    ms = 0;
    tPrev = 0;
    yawCam = 0;
    pitchCam = 0.28;
    etat = "en_cours";
    if (scene) {
      for (const m of meshsBots) scene.remove(m);
      meshsBots = new Array();
      bots = new Array();
      if (mode === "bots") {
        const cols = new Array(0xdc2626, 0xeab308, 0x7c3aed);
        for (let i = 0; i < 3; i++) {
          const m = creerVoiture(cols[i]);
          scene.add(m);
          meshsBots.push(m);
          bots.push({ s: 0.008 * (i + 1), lat: (i - 1) * 2.8, vit: 30 + i * 2.4 });
        }
      }
    }
    if (affStatut) {
      affStatut.textContent = mode === "chrono"
        ? "Contre-la-montre : 1 tour (+400 cookies) — Glisse la souris pour la caméra"
        : mode === "bots"
          ? "3 tours contre 3 bots (+600 cookies) — Glisse la souris pour la caméra"
          : "Multijoueur PeerJS : 3 tours (+600 cookies) — Glisse la souris pour la caméra";
    }
    hud();
  }

  function boucle(now = performance.now()) {
    if (!actif || !renderer) return;
    if (tPrev === 0) tPrev = now;
    const dt = Math.min(0.05, Math.max(0.004, (now - tPrev) / 1000));
    tPrev = now;

    if (etat === "en_cours") {
      if (t0 === 0 && (t.accel || t.frein || t.g || t.d)) t0 = now;
      ms = t0 > 0 ? now - t0 : 0;
      const horsPiste = Math.abs(lat) > DEMI_LARGEUR - 0.5;
      const vMax = horsPiste ? 24 : 42;
      if (t.accel) vitesse = Math.min(vMax, vitesse + 28 * dt);
      else if (t.frein) vitesse = Math.max(-10, vitesse - 38 * dt);
      else vitesse *= Math.pow(0.45, dt);
      if (horsPiste && vitesse > vMax) vitesse -= 22 * dt;

      const cibleVolant = (t.g ? 1 : 0) - (t.d ? 1 : 0);
      braquage += (cibleVolant - braquage) * Math.min(1, dt * 8.5);
      const sensMarche = vitesse >= -0.2 ? 1 : -1;
      const facteurV = Math.min(1, Math.abs(vitesse) / 14);
      const cibleLacet = braquage * 0.42 * facteurV * sensMarche;
      angleDerive += (cibleLacet - angleDerive) * Math.min(1, dt * 7.5);

      lat += Math.sin(angleDerive) * Math.max(Math.abs(vitesse), 8) * dt * (vitesse >= -0.2 ? 1 : -1);
      if (lat > LIMITE_LAT) {
        lat = LIMITE_LAT;
        angleDerive = Math.min(0, angleDerive);
        vitesse *= 0.86;
      } else if (lat < -LIMITE_LAT) {
        lat = -LIMITE_LAT;
        angleDerive = Math.max(0, angleDerive);
        vitesse *= 0.86;
      }

      const avant = s;
      s += (Math.cos(angleDerive) * vitesse * dt) / LONGUEUR_TOUR;
      if (s < 0) s = 0;
      rotRoues += (vitesse * dt) / 0.36;

      if (Math.floor(s) > Math.floor(avant)) {
        tour = Math.floor(s) + 1;
        if (tour > toursCible) {
          etat = "fini";
          const gain = mode === "chrono" ? 400 : 600;
          if (typeof window.ajouter === "function") window.ajouter(gain);
          if (affStatut) affStatut.textContent = "Arrivée en " + fmt(ms) + " ! +" + gain + " cookies";
          if (mode === "chrono") envoyerChrono(ms);
        }
      }
      hud();
    }

    const roulis = -braquage * Math.min(1, Math.abs(vitesse) / 30) * 0.09;
    placerMesh(meshJoueur, s, lat, angleDerive, braquage * 0.45, roulis, rotRoues);

    const p = pointCircuit(((s % 1) + 1) % 1);
    const cx = p.x + p.nx * lat;
    const cz = p.z + p.nz * lat;
    const angleBase = Math.atan2(p.tx, p.tz) + angleDerive * 0.45 + Math.PI + yawCam;
    const distHoriz = 8.4 * Math.cos(pitchCam);
    const hautCam = 1.2 + 8.4 * Math.sin(pitchCam);
    camera.position.set(
      cx + Math.sin(angleBase) * distHoriz,
      hautCam,
      cz + Math.cos(angleBase) * distHoriz
    );
    camera.lookAt(cx, 1.0, cz);

    for (let i = 0; i < bots.length; i++) {
      bots[i].s += (bots[i].vit * dt) / LONGUEUR_TOUR;
      placerMesh(meshsBots[i], bots[i].s, bots[i].lat, 0, 0, 0, (bots[i].s * LONGUEUR_TOUR) / 0.36);
    }

    const advs = window.CourseMulti ? window.CourseMulti.lireAdversaires() : new Array();
    const ids = new Set(advs.map((a) => a.id));
    for (const [id, m] of meshsAdv.entries()) {
      if (!ids.has(id)) {
        scene.remove(m);
        meshsAdv.delete(id);
      }
    }
    for (const adv of advs) {
      let m = meshsAdv.get(adv.id);
      if (!m) {
        m = creerVoiture(0x2563eb);
        scene.add(m);
        meshsAdv.set(adv.id, m);
      }
      placerMesh(m, adv.s || 0, adv.lat || 0, 0, 0, 0, ((adv.s || 0) * LONGUEUR_TOUR) / 0.36);
    }

    dessinerMinimap(advs);
    renderer.render(scene, camera);
    idRaf = requestAnimationFrame(boucle);
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    dragSouris = true;
    dernX = e.clientX;
    dernY = e.clientY;
  });
  window.addEventListener("pointermove", (e) => {
    if (!dragSouris || !actif) return;
    yawCam -= (e.clientX - dernX) * 0.008;
    pitchCam = Math.max(0.08, Math.min(1.15, pitchCam + (e.clientY - dernY) * 0.006));
    dernX = e.clientX;
    dernY = e.clientY;
  });
  window.addEventListener("pointerup", () => {
    dragSouris = false;
  });
  canvas.addEventListener("dblclick", () => {
    yawCam = 0;
    pitchCam = 0.28;
  });

  const blq = new Set(new Array("ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"));
  const onKey = (e, v) => {
    const tag = document.activeElement && document.activeElement.tagName;
    if (!actif || tag === "INPUT" || tag === "SELECT") return;
    if (blq.has(e.code)) e.preventDefault();
    if (e.code === "ArrowUp" || e.code === "KeyW") t.accel = v;
    if (e.code === "ArrowDown" || e.code === "KeyS") t.frein = v;
    if (e.code === "ArrowLeft" || e.code === "KeyA") t.g = v;
    if (e.code === "ArrowRight" || e.code === "KeyD") t.d = v;
  };
  window.addEventListener("keydown", (e) => onKey(e, true));
  window.addEventListener("keyup", (e) => onKey(e, false));

  const lierPad = (id, cle) => {
    const b = el(id);
    if (!b) return;
b.addEventListener("pointerdown", (e) => { e.preventDefault(); t[cle] = true; });
b.addEventListener("pointerup", () => { t[cle] = false; });
b.addEventListener("pointercancel", () => { t[cle] = false; });
b.addEventListener("pointerleave", () => { t[cle] = false; });
};
lierPad("course-gauche", "g");
lierPad("course-droite", "d");
lierPad("course-gaz", "accel");
lierPad("course-frein", "frein");
if (selectMode) selectMode.addEventListener("change", () => { selectMode.blur(); reinit(); });
if (btnRejouer) btnRejouer.addEventListener("click", reinit);
if (btnMulti) {
btnMulti.addEventListener("click", () => {
if (!window.CourseMulti || !inputCode) return;
const code = window.CourseMulti.demarrer(inputCode.value, () => ({
pseudo: window.utilisateurConnecte || "Pilote",
s,
lat,
tour,
fini: etat === "fini"
}));
if (code) reinit();
});
}
window.demarrerCourse = () => {
chargerLb();
chargerThree(() => {
try {
initScene();
if (!actif) {
reinit();
actif = true;
boucle();
}
} catch (err) {
if (affStatut) affStatut.textContent = "Erreur 3D : " + err.message;
}
});
};
window.arreterCourse = () => {
actif = false;
dragSouris = false;
if (window.CourseMulti) window.CourseMulti.arreter();
if (idRaf !== null) cancelAnimationFrame(idRaf);
idRaf = null;
};
})();