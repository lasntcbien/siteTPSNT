(() => {
  const canvas = document.getElementById("tank-canvas");
  const ctx = canvas.getContext("2d");
  const affPv = document.getElementById("tank-pv");
  const affVague = document.getElementById("tank-vague");
  const affElims = document.getElementById("tank-elims");
  const titreTankLb = document.getElementById("titre-tank-leaderboard");
  const listeTankLb = document.getElementById("liste-tank-leaderboard");
  const inputCode = document.getElementById("tank-code-salon");
  const btnMulti = document.getElementById("btn-tank-multi");
  const btnSolo = document.getElementById("btn-tank-solo");
  const statutMulti = document.getElementById("tank-multi-statut");

  const URL_FIREBASE = new Array(
    "https://lasntcbien-default-rtdb",
    "europe-west1",
    "firebasedatabase",
    "app"
  ).join(".");
  const CLE_PSEUDO = "cookie_clicker_pseudo_v1";
  const EST_MOBILE = window.matchMedia("(pointer: coarse)").matches
    || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const NOM_LB_TANK = EST_MOBILE ? "leaderboard_tank_mobile" : "leaderboard_tank_pc";

  if (titreTankLb) {
    titreTankLb.textContent = EST_MOBILE
      ? "Top 10 Chars Téléphone (chars détruits)"
      : "Top 10 Chars PC (chars détruits)";
  }

  const L = canvas.width;
  const H = canvas.height;
  const R = 15;
  const FACTEUR_PVP = 0.72;
  const DELAI_TIR_PVP = 180;
  const murs = new Array(
    { x: 145, y: 80, w: 32, h: 75 },
    { x: 333, y: 80, w: 32, h: 75 },
    { x: 145, y: 185, w: 32, h: 75 },
    { x: 333, y: 185, w: 32, h: 75 },
    { x: 235, y: 145, w: 40, h: 50 }
  );
  const t = { h: false, b: false, g: false, d: false };
  const jM = { x: 0, y: 0, id: null };
  const jA = { x: 0, y: 0, actif: false, id: null };
  const souris = { x: L * 0.7, y: H * 0.5, appui: false };
  const pvEstimes = new Map();
  let j = null;
  let enns = new Array();
  let obus = new Array();
  let vague = 1;
  let elims = 0;
  let etat = "en_cours";
  let finDec = 0;
  let bonus = null;
  let finB = 0;
  let finV = 0;
  let actif = false;
  let idA = null;
  let debutTir = 0;
  let tPrev = 0;
  let tTir = 0;

  const enMulti = () => Boolean(window.TankMulti && window.TankMulti.estActif());
  const lireReglagesPvp = () => {
    if (window.TankMulti && typeof window.TankMulti.lireReglages === "function") {
      const r = window.TankMulti.lireReglages();
      if (r && typeof r.vitesse === "number" && typeof r.cadenceTir === "number") {
        return r;
      }
    }
    return { vitesse: 1, cadenceTir: 1 };
  };
  const lirePseudoTank = () => {
    if (window.utilisateurConnecte) return String(window.utilisateurConnecte).slice(0, 16);
    const champ = document.getElementById("input-pseudo");
    if (champ && champ.value.trim()) return champ.value.trim().slice(0, 16);
    try {
      const saved = localStorage.getItem(CLE_PSEUDO);
      if (saved && saved.trim()) return saved.trim().slice(0, 16);
    } catch (e) {}
    return "Anonyme";
  };
  const msgTankLb = (texte) => {
    if (!listeTankLb) return;
    listeTankLb.textContent = "";
    const li = document.createElement("li");
    li.textContent = texte;
    listeTankLb.appendChild(li);
  };
  async function chargerLbTank() {
    if (!listeTankLb) return;
    const ctrl = new AbortController();
    const chrono = setTimeout(() => ctrl.abort(), 6000);
    try {
      const rep = await fetch(URL_FIREBASE + "/" + NOM_LB_TANK + ".json", {
        cache: "no-store",
        signal: ctrl.signal
      });
      if (!rep.ok) throw new Error("HTTP " + rep.status);
      const data = await rep.json();
      const scores = data
        ? Object.values(data).filter((s) => s && typeof s.elims === "number")
        : new Array();
      scores.sort((a, b) => b.elims - a.elims);
      const top10 = scores.slice(0, 10);
      listeTankLb.textContent = "";
      if (top10.length === 0) {
        msgTankLb("Aucun score enregistré pour le moment.");
        return;
      }
      for (const s of top10) {
        const li = document.createElement("li");
        li.textContent = String(s.pseudo || "Anonyme") + " — " + s.elims + " char(s)";
        listeTankLb.appendChild(li);
      }
    } catch (e) {
      msgTankLb("Classement indisponible (" + e.message + ")");
    } finally {
      clearTimeout(chrono);
    }
  }
    async function envoyerScoreTank(nbElims) {
    const count = Math.min(10000, Math.round(nbElims));
    if (count < 1) return;
    if (!window.utilisateurConnecte) {
      msgTankLb("Connecte-toi à un compte pour enregistrer ton score.");
      return;
    }
    const pseudo = String(window.utilisateurConnecte).slice(0, 16);
    try {
      const rep = await fetch(URL_FIREBASE + "/" + NOM_LB_TANK + ".json", { cache: "no-store" });
      if (!rep.ok) throw new Error("HTTP " + rep.status);
      const data = await rep.json();
      const scores = data
        ? Object.values(data)
            .filter((s) => s && typeof s.elims === "number")
            .map((s) => ({
              pseudo: String(s.pseudo || "Anonyme").slice(0, 16),
              elims: Math.max(1, Math.min(10000, Math.round(s.elims)))
            }))
        : new Array();
      scores.push({ pseudo, elims: count });
      scores.sort((a, b) => b.elims - a.elims);
      const top10 = scores.slice(0, 10);
      if (top10.some((s) => s.pseudo === pseudo && s.elims === count)) {
        const put = await fetch(URL_FIREBASE + "/" + NOM_LB_TANK + ".json", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(top10)
        });
        if (!put.ok) throw new Error("HTTP " + put.status);
      }
      await chargerLbTank();
    } catch (e) {
      msgTankLb("Erreur d'envoi (" + e.message + ")");
    }
  }
  const hitR = (cx, cy, r, m) => {
    const dx = cx - Math.max(m.x, Math.min(cx, m.x + m.w));
    const dy = cy - Math.max(m.y, Math.min(cy, m.y + m.h));
    return dx * dx + dy * dy < r * r;
  };
  const libre = (x, y, r) => (
    x - r >= 8 && x + r <= L - 8 && y - r >= 8 && y + r <= H - 8
    && !murs.some((m) => hitR(x, y, r, m))
  );
  const mov = (e, dx, dy) => {
    if (libre(e.x + dx, e.y, R)) e.x += dx;
    if (libre(e.x, e.y + dy, R)) e.y += dy;
  };
  const hud = () => {
    affPv.textContent = j.pv + " / 3";
    affVague.textContent = enMulti() ? "PvP" : String(vague);
    affElims.textContent = String(elims);
  };
  const nvVague = (n) => {
    vague = n;
    enns = new Array();
    obus = new Array();
    const coins = new Array(
      { x: 42, y: 42 }, { x: L - 42, y: 42 }, { x: L - 42, y: H - 42 },
      { x: 42, y: H - 42 }, { x: L / 2, y: 38 }, { x: L / 2, y: H - 38 }
    );
    for (let i = 0; i < Math.min(2 + n, 6); i++) {
      const c = coins[i % coins.length];
      enns.push({
        x: c.x, y: c.y, ac: 0, an: 0, cd: 55 + i * 20,
        v: 0.85 + Math.min(n * 0.1, 0.55), s: i % 2 === 0 ? 1 : -1, blq: 0
      });
    }
    finDec = performance.now() + 3000;
    const types = new Array("vie", "bouclier", "vitesse");
    const type = types[Math.floor(Math.random() * 3)];
    bonus = { x: L / 2, y: H - 36, type };
    for (let k = 0; k < 40; k++) {
      const x = 36 + Math.random() * (L - 72);
      const y = 36 + Math.random() * (H - 72);
      if (libre(x, y, 14) && Math.hypot(x - j.x, y - j.y) > 65) {
        bonus = { x, y, type };
        break;
      }
    }
    hud();
  };
  const reinit = () => {
    pvEstimes.clear();
    debutTir = 0;
    tPrev = 0;
    tTir = 0;
    const departs = new Array(
      { x: 75, y: H / 2 },
      { x: L - 75, y: H / 2 },
      { x: L / 2, y: 50 },
      { x: L / 2, y: H - 50 }
    );
    const dep = enMulti()
      ? departs[Math.floor(Math.random() * departs.length)]
      : departs[0];
    j = { x: dep.x, y: dep.y, pv: 3, ac: 0, an: 0 };
    obus = new Array();
    elims = 0;
    etat = "en_cours";
    bonus = null;
    finB = 0;
    finV = 0;
    if (enMulti()) {
      enns = new Array();
      finDec = 0;
      hud();
    } else {
      nvVague(1);
    }
  };
  const tirer = (s, a, estJ) => obus.push({
    x: s.x + Math.cos(a) * (R + 7),
    y: s.y + Math.sin(a) * (R + 7),
    vx: Math.cos(a) * 6.2,
    vy: Math.sin(a) * 6.2,
    estJ
  });
  const drawChar = (c, c1, c2) => {
    const ac = c.ac !== undefined ? c.ac : (c.angleCorps || 0);
    const an = c.an !== undefined ? c.an : (c.angleCanon || 0);
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(ac);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(-16, -15, 32, 6);
    ctx.fillRect(-16, 9, 32, 6);
    ctx.fillStyle = c1;
    ctx.fillRect(-14, -10, 28, 20);
    ctx.restore();
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(an);
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, -3.5, 22, 7);
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  const bCols = { vie: "#16a34a", bouclier: "#2563eb", vitesse: "#eab308" };
  const bSyms = { vie: "+", bouclier: "B", vitesse: "2x" };
  const boucle = (now = performance.now()) => {
    if (!actif) return;
    if (tPrev === 0) tPrev = now;
    const dt = Math.min(2, Math.max(0.25, (now - tPrev) / (1000 / 60)));
    tPrev = now;
    const multi = enMulti();
    const reg = multi ? lireReglagesPvp() : { vitesse: 1, cadenceTir: 1 };
    if (etat === "en_cours" && (multi || now >= finDec)) {
      const mx = jM.x + (t.d ? 1 : 0) - (t.g ? 1 : 0);
      const my = jM.y + (t.b ? 1 : 0) - (t.h ? 1 : 0);
      const n = Math.hypot(mx, my);
      if (n > 0.08) {
        const facteur = multi ? Math.min(1, n, FACTEUR_PVP) * reg.vitesse : Math.min(1, n);
        const multV = !multi && now < finV ? 2 : 1;
        const pas = facteur * multV * 2.2 * dt;
        const vx = (mx / n) * pas;
        const vy = (my / n) * pas;
        mov(j, vx, vy);
        j.ac = Math.atan2(vy, vx);
      }
      if (!multi && bonus && Math.hypot(j.x - bonus.x, j.y - bonus.y) < R + 12) {
        if (bonus.type === "vie") { j.pv = Math.min(3, j.pv + 1); hud(); }
        else if (bonus.type === "bouclier") finB = now + 5000;
        else finV = now + 5000;
        bonus = null;
      }
      j.an = jA.actif
        ? Math.atan2(jA.y, jA.x)
        : Math.atan2(souris.y - j.y, souris.x - j.x);
      const veutTirer = souris.appui || jA.actif;
      if (veutTirer) {
        if (debutTir === 0) debutTir = now;
      } else {
        debutTir = 0;
      }
      const tirOk = !multi || jA.actif || (now - debutTir >= DELAI_TIR_PVP);
      if (veutTirer && tirOk && now >= tTir) {
        tirer(j, j.an, true);
        if (multi) window.TankMulti.publierTir(j.x, j.y, j.an);
        tTir = now + Math.round(150 / reg.cadenceTir);
      }
      if (!multi) {
        for (const e of enns) {
          const dx = j.x - e.x;
          const dy = j.y - e.y;
          const d = Math.hypot(dx, dy) || 1;
          e.an = Math.atan2(dy, dx);
          if (d > 115) {
            let ang = e.an;
            const ecs = new Array(0, 0.6 * e.s, -0.6 * e.s, 1.15 * e.s, -1.15 * e.s, Math.PI);
            for (const ec of ecs) {
              if (libre(e.x + Math.cos(ang + ec) * (R + 10), e.y + Math.sin(ang + ec) * (R + 10), R)) {
                ang += ec;
                break;
              }
            }
            const ax = e.x;
            const ay = e.y;
            const pas = e.v * dt;
            mov(e, Math.cos(ang) * pas, Math.sin(ang) * pas);
            e.ac = ang;
            if (Math.hypot(e.x - ax, e.y - ay) < pas * 0.25) {
              e.blq += dt;
              if (e.blq >= 18) { e.s *= -1; e.blq = 0; }
            } else {
              e.blq = 0;
            }
          }
          e.cd -= dt;
          if (e.cd <= 0) {
            tirer(e, e.an + (Math.random() - 0.5) * 0.14, false);
            e.cd = Math.max(55, 110 - vague * 6);
          }
        }
      }
      const advs = multi ? window.TankMulti.lireAdversaires() : new Array();
      if (multi) {
        const idsActifs = new Set(advs.map((a) => a.id));
        for (const id of pvEstimes.keys()) {
          if (!idsActifs.has(id)) pvEstimes.delete(id);
        }
        for (const adv of advs) {
          if (typeof adv.pv === "number") {
            const connu = pvEstimes.get(adv.id);
            if (connu === undefined || adv.pv < connu) pvEstimes.set(adv.id, adv.pv);
          }
        }
      }
      obus = obus.filter((b) => {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.x < 8 || b.x > L - 8 || b.y < 8 || b.y > H - 8) return false;
        if (murs.some((m) => hitR(b.x, b.y, 4, m))) return false;
        if (b.estJ) {
          if (multi) {
            const adv = advs.find((x) => Math.hypot(b.x - x.x, b.y - x.y) < R + 4);
            if (adv) {
              const av = pvEstimes.get(adv.id) !== undefined ? pvEstimes.get(adv.id) : (adv.pv || 3);
              const ap = Math.max(0, av - 1);
              pvEstimes.set(adv.id, ap);
              if (av > 0 && ap === 0) {
                elims += 1;
                hud();
              }
              return false;
            }
          } else {
            const i = enns.findIndex((e) => Math.hypot(b.x - e.x, b.y - e.y) < R + 4);
            if (i !== -1) {
              enns.splice(i, 1);
              elims += 1;
              window.ajouter(100);
              hud();
              return false;
            }
          }
        } else if (Math.hypot(b.x - j.x, b.y - j.y) < R + 4) {
          if (multi || now >= finB) {
            j.pv -= 1;
            hud();
            if (j.pv <= 0) {
              etat = "perdu";
              if (!multi) envoyerScoreTank(elims);
            }
          }
          return false;
        }
        return true;
      });
      if (!multi && etat === "en_cours" && enns.length === 0) nvVague(vague + 1);
    }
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
    enns.forEach((e) => drawChar(e, "#b91c1c", "#ef4444"));
    if (multi) {
      for (const adv of window.TankMulti.lireAdversaires()) {
        drawChar(adv, "#7c3aed", "#a78bfa");
        ctx.textAlign = "center";
        ctx.fillStyle = "#0f172a";
        ctx.font = "600 11px system-ui, sans-serif";
        ctx.fillText(String(adv.pseudo || "Joueur"), adv.x, adv.y - 21);
        ctx.textAlign = "start";
      }
    }
    drawChar(j, "#0f766e", "#14b8a6");
    if (!multi && bonus) {
      ctx.fillStyle = bCols[bonus.type];
      ctx.beginPath();
      ctx.arc(bonus.x, bonus.y, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#fff";
      ctx.font = "bold 11px system-ui, sans-serif";
      ctx.fillText(bSyms[bonus.type], bonus.x, bonus.y + 0.5);
      ctx.textAlign = "start";
      ctx.textBaseline = "alphabetic";
    }
    if (!multi && now < finB) {
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(j.x, j.y, R + 6, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (!multi && now < finV) {
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(j.x, j.y, R + 10, 0, Math.PI * 2);
      ctx.stroke();
    }
        obus.forEach((b) => {
      const ang = Math.atan2(b.vy, b.vx);
      const colHalo = b.estJ ? "rgba(250, 204, 21, 0.42)" : "rgba(239, 68, 68, 0.42)";
      const colCorps = b.estJ ? "#facc15" : "#ef4444";
      ctx.save();
      ctx.strokeStyle = colCorps;
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x - Math.cos(ang) * 16, b.y - Math.sin(ang) * 16);
      ctx.stroke();
      ctx.fillStyle = colHalo;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = colCorps;
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(b.x, b.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    const rest = finDec - now;
    if (!multi && etat === "en_cours" && rest > 0) {
      ctx.fillStyle = "rgba(15,23,42,0.45)";
      ctx.fillRect(0, 0, L, H);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#f8fafc";
      ctx.font = "600 18px system-ui, sans-serif";
      ctx.fillText("Vague " + vague, L / 2, H / 2 - 28);
      ctx.fillStyle = "#fde047";
      ctx.font = "bold 46px system-ui, sans-serif";
      ctx.fillText(String(Math.ceil(rest / 1000)), L / 2, H / 2 + 16);
      ctx.textAlign = "start";
      ctx.textBaseline = "alphabetic";
    }
    if (etat === "perdu") {
      ctx.fillStyle = "rgba(15,23,42,0.65)";
      ctx.fillRect(0, 0, L, H);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#fca5a5";
      ctx.font = "bold 28px system-ui, sans-serif";
      ctx.fillText("CHAR DÉTRUIT !", L / 2, H / 2 - 14);
      ctx.fillStyle = "#f8fafc";
      ctx.font = "600 15px system-ui, sans-serif";
      ctx.fillText("Détruits : " + elims + " — Espace ou Rejouer", L / 2, H / 2 + 18);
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
    if (v && !e.repeat && e.code === "Space" && etat === "perdu") { reinit(); return; }
    if (e.code === "KeyW" || e.code === "ArrowUp") t.h = v;
    if (e.code === "KeyS" || e.code === "ArrowDown") t.b = v;
    if (e.code === "KeyA" || e.code === "ArrowLeft") t.g = v;
    if (e.code === "KeyD" || e.code === "ArrowRight") t.d = v;
    if (e.code === "Space") souris.appui = v;
  };
  window.addEventListener("keydown", (e) => onKey(e, true));
  window.addEventListener("keyup", (e) => onKey(e, false));
  canvas.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    souris.x = ((e.clientX - r.left) / r.width) * L;
    souris.y = ((e.clientY - r.top) / r.height) * H;
  });
  canvas.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") souris.appui = true; });
  window.addEventListener("pointerup", (e) => { if (e.pointerType === "mouse") souris.appui = false; });

  const joy = (idZ, idP, st, aim) => {
    const z = document.getElementById(idZ);
    const p = document.getElementById(idP);
    const mv = (cx, cy) => {
      const r = z.getBoundingClientRect();
      const max = r.width / 2 - 20;
      const dx = cx - (r.left + r.width / 2);
      const dy = cy - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy);
      const k = d > max ? max / d : 1;
      p.style.transform = "translate(calc(-50% + " + (dx * k) + "px), calc(-50% + " + (dy * k) + "px))";
      st.x = (dx * k) / max;
      st.y = (dy * k) / max;
      if (aim) st.actif = Math.hypot(st.x, st.y) > 0.25;
    };
    const rst = () => {
      st.id = null; st.x = 0; st.y = 0;
      if (aim) st.actif = false;
p.style.transform = "translate(-50%, -50%)";
};
z.addEventListener("pointerdown", (e) => {
st.id = e.pointerId;
z.setPointerCapture(e.pointerId);
mv(e.clientX, e.clientY);
});
z.addEventListener("pointermove", (e) => { if (e.pointerId === st.id) mv(e.clientX, e.clientY); });
z.addEventListener("pointerup", (e) => { if (e.pointerId === st.id) rst(); });
z.addEventListener("pointercancel", (e) => { if (e.pointerId === st.id) rst(); });
};
joy("tank-joy-move", "tank-pouce-move", jM, false);
joy("tank-joy-aim", "tank-pouce-aim", jA, true);
if (btnMulti) {
btnMulti.addEventListener("click", () => {
if (!window.TankMulti || !inputCode) return;
const code = window.TankMulti.demarrer(
inputCode.value,
() => ({
pseudo: lirePseudoTank(),
x: j ? j.x : 75,
y: j ? j.y : H / 2,
angleCorps: j ? j.ac : 0,
angleCanon: j ? j.an : 0,
pv: j ? j.pv : 0,
vivant: etat === "en_cours"
}),
(tir) => tirer(tir, tir.angle, false)
);
if (!code) {
if (statutMulti) statutMulti.textContent = "Code : 3 à 8 lettres/chiffres";
return;
}
if (btnSolo) btnSolo.hidden = false;
reinit();
});
}
if (btnSolo) {
btnSolo.addEventListener("click", () => {
if (window.TankMulti) window.TankMulti.arreter();
if (statutMulti) statutMulti.textContent = "Mode Solo (IA)";
btnSolo.hidden = true;
reinit();
});
}
document.getElementById("btn-tank-rejouer").addEventListener("click", reinit);
window.demarrerChars = () => {
chargerLbTank();
if (!actif) { reinit(); actif = true; boucle(); }
};
window.arreterChars = () => {
actif = false;
if (window.TankMulti) window.TankMulti.arreter();
if (statutMulti) statutMulti.textContent = "Mode Solo (IA)";
if (btnSolo) btnSolo.hidden = true;
if (idA !== null) cancelAnimationFrame(idA);
};
chargerLbTank();
})();