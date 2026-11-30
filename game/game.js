'use strict';
(function () {
  const C = Core, fmt = C.fmt, EL = C.EL, HERO = C.HERO;
  const $ = id => document.getElementById(id);
  const cv = $('cv'), ctx = cv.getContext('2d');
  const W = 600, CAMX = 215; let H = 1000, GY = 420, gyK = 0.6;   // 바닥선 위치(맵 높이 비율): 창이 닫히면 0.6, 열리면 위로 올라가 영웅이 가려지지 않게
  function fit() { const r = $('map').getBoundingClientRect(); if (!r.width) return; const nh = Math.max(440, Math.round(W * r.height / r.width)); if (nh !== cv.height) { cv.height = nh; } H = nh; GY = Math.round(H * gyK); }
  const SAVE = 'new_game_save_v2';

  // ── 이미지 ──
  const SDART = { fire: 'sd_fire', lightning: 'sd_lightning', light: 'sd_light', dark: 'sd_dark', earth: 'sd_earth', nature: 'sd_nature' }; // ice는 SD 시트가 아직 없어 기존 일러스트 사용
  const artKey = id => SDART[id] || 'hero_' + id;
  const artSrc = id => IMGSRC[artKey(id)] || 'img/' + artKey(id) + '.png';
  const IM = {};
  const IMGSRC = window.IMG_DATA || {};
  function loadImg(name) {
    const i = new Image(); i.src = IMGSRC[name] || ('img/' + name + '.png'); IM[name] = i; return i;
  }
  ['fire', 'ice', 'lightning', 'light', 'dark', 'earth', 'nature'].forEach(e => { loadImg(SDART[e] || 'hero_' + e); loadImg('mob_' + e); });
  ['fire', 'lightning', 'nature', 'earth'].forEach(e => loadImg('act_' + e));
  const ready = i => i && i.complete && i.naturalWidth > 0;

  // ── 영웅 스프라이트: 옆모습(fire·nature)은 가로 띠로 잘라 구부려 움직이고, 나머지는 정면 그림에 같은 방식 적용 ──
  // 액션 포즈 이미지의 어두운 배경을 깎고 가장자리를 둥글게 지워, 필드 위에 screen 합성해도 사각형이 보이지 않게 만든다
  const SOFT = {};
  function softAct(name) {
    if (SOFT[name]) return SOFT[name]; const im = IM[name]; if (!ready(im)) return null;
    const top = name === 'act_nature' ? 0.1 : 0.02;       // 시트 제목 글자가 있는 윗부분은 잘라냄
    const sh = im.naturalHeight * (1 - top - 0.02), c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = sh; const x = c.getContext('2d');
    x.drawImage(im, 0, im.naturalHeight * top, im.naturalWidth, sh, 0, 0, c.width, c.height);
    x.globalCompositeOperation = 'destination-in';           // 타원형으로 가장자리만 부드럽게(중심은 100% 불투명)
    x.save(); x.translate(c.width / 2, c.height / 2); x.scale(c.width / c.height, 1); const r = c.height / 2;
    const gr = x.createRadialGradient(0, 0, r * 0.78, 0, 0, r * 0.99); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#fff0'); x.fillStyle = gr; x.fillRect(-r * 2, -r, r * 4, r * 2); x.restore();
    return SOFT[name] = c;
  }

  // 영웅 스프라이트: 시트의 SD 캐릭터(배경 제거본). hip=허리 높이 비율(위쪽은 기울고 아래쪽은 흔들림), h=화면 높이(px), kind=공격 자세
  const SPR = {
    fire: { img: 'sd_fire', kind: 'melee', hip: 0.72, h: 130 }, earth: { img: 'sd_earth', kind: 'melee', hip: 0.72, h: 128 },
    nature: { img: 'sd_nature', kind: 'bow', hip: 0.72, h: 120 }, lightning: { img: 'sd_lightning', kind: 'melee', hip: 0.72, h: 112 },
    light: { img: 'sd_light', kind: 'cast', hip: 0.72, h: 112 }, dark: { img: 'sd_dark', kind: 'cast', hip: 0.72, h: 122 },
    ice: { img: 'hero_ice', kind: 'cast', hip: 0.55, h: 160 },
  };
  // 자세 키프레임 [진행도, 기울기(rad), 앞으로 나가는 거리(px), 웅크림]
  const KF = {
    gun: [[0, 0, 0, 0], [0.38, -0.05, 0, 0.02], [0.5, -0.16, 0, 0.03], [1, 0, 0, 0]],
    bow: [[0, 0, 0, 0], [0.38, -0.1, 0, 0.03], [0.5, 0.1, 0, 0], [1, 0, 0, 0]],
    cast: [[0, 0, 0, 0], [0.38, -0.08, 0, 0.03], [0.5, 0.12, 0, 0], [1, 0, 0, 0]],
    melee: [[0, 0, 0, 0], [0.3, -0.2, 0, 0.05], [0.42, 0.34, 0, -0.07], [0.6, 0.3, 0, -0.03], [1, 0, 0, 0]],
    sk: [[0, 0, 0, 0], [0.5, -0.18, 0, 0.07], [0.62, 0.25, 0, 0], [1, 0, 0, 0]],
    skmelee: [[0, 0, 0, 0], [0.45, -0.25, 0, 0.08], [0.6, 0.4, 0, -0.1], [0.75, 0.35, 0, -0.04], [1, 0, 0, 0]],
  };
  function pose(kind, sw) {
    if (!sw) return [0, 0, 0];
    const key = sw.type === 'sk' ? (kind === 'melee' ? 'skmelee' : 'sk') : kind, k = KF[key], p = Math.min(1, sw.t / sw.dur);
    for (let i = 1; i < k.length; i++) if (p <= k[i][0]) {
      const f = (p - k[i - 1][0]) / (k[i][0] - k[i - 1][0]), e = f * f * (3 - 2 * f);
      return [1, 2, 3].map(j => k[i - 1][j] + (k[i][j] - k[i - 1][j]) * e);
    }
    return [0, 0, 0];
  }
  function drawHero(id, x, gy, h, a) {
    const sp = SPR[id], im = IM[sp.img]; if (!ready(im)) return; h = sp.h * (h / 200);
    ctx.save(); ctx.globalAlpha *= 0.25; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(x, gy, h * 0.22, 8, 0, 0, 7); ctx.fill(); ctx.restore();
    const sw = a.sw, kind = sp.kind;
    let [lean, lunge, crouch] = pose(kind, sw);
        const hip = sp.hip, w = im.naturalWidth * h / im.naturalHeight, N = 40, bh = im.naturalHeight / N, bhd = h / N;
    const mv = a.mv ? 1 : 0, t = a.t, ph = a.w;
    const bob = (mv ? Math.abs(Math.sin(ph)) * 5 : Math.sin(t * 2) * 2) * (h / 190), air = a.air || 0;
    const off = yn => { // 띠(0=머리 끝, 1=발 끝)의 x·y 이동량
      const up = yn < hip, lf = up ? 0 : (yn - hip) / (1 - hip);
      let dx = lunge + lean * (hip - Math.min(yn, hip)) * h;
      dx += Math.sin(ph - lf * 3.2) * 13 * mv * lf * (h / 190);       // 걸을 때 하체 흔들림
      if (yn < 0.3) dx += Math.sin(t * 3) * 2; else if (yn > 0.4) dx += Math.sin(t * 2.5 + yn * 5) * 2.4 * yn; // 머리카락·망토
      const dy = (up ? bob : bob * (1 - lf)) + crouch * h * (up ? 1 : 1 - lf) + (mv ? -Math.abs(Math.sin(ph + 1.6)) * 3 * lf : 0) - air;
      return [dx, dy];
    };
    const x0 = x - w / 2, y0 = gy - h;
    // 베기 순간의 잔상(액션 포즈처럼 앞으로 쏠린 자세)
    if (sw && (kind === 'melee' || kind === 'cast') && sw.t > sw.hitAt - 0.05 && sw.t < sw.hitAt + 0.22) {
      const k = 1 - (sw.t - (sw.hitAt - 0.05)) / 0.27;
      for (const gh of [3, 2, 1]) {
        ctx.save(); ctx.globalAlpha = 0.16 * k * (4 - gh) / 3;
        for (let i = 0; i < N; i++) { const [dx, dy] = off((i + 0.5) / N); ctx.drawImage(im, 0, i * bh, im.naturalWidth, bh + 0.6, x0 + dx - gh * 11 * (1 - i / N), y0 + i * bhd + dy, w, bhd + 0.8); }
        ctx.restore();
      }
    }
    // 일반 공격: 타격 직전~직후에 시트의 액션 포즈로 바뀌어 앞으로 튀어나갔다 돌아온다(SD는 그동안 옅어짐)
    const act = softAct('act_' + id); let ap = 0;
    if (sw && sw.type === 'atk' && act) { const q = (sw.t - (sw.hitAt - 0.08)) / 0.34; if (q > 0 && q < 1) ap = Math.sin(q * Math.PI); }
    ctx.save(); ctx.globalAlpha *= ap > 0.35 ? 0 : 1 - ap * 2.6;
    for (let i = 0; i < N; i++) {
      const [dx, dy] = off((i + 0.5) / N);
      ctx.drawImage(im, 0, i * bh, im.naturalWidth, bh + 0.6, x0 + dx, y0 + i * bhd + dy, w, bhd + 0.8);
    }
    ctx.restore();
    if (ap > 0) {
      const ah = h * 1.35, aw = act.width * ah / act.height, ax = x + 30 * ap + lunge, ay = gy - ah * 0.9;
      ctx.save(); ctx.globalAlpha = Math.min(1, ap * 3);
      ctx.drawImage(act, ax - aw * 0.4, ay, aw, ah); ctx.restore();
    }
    // 기운 모으기(스킬 준비) 오라
    if (sw && sw.type === 'sk' && sw.t < sw.hitAt + 0.1) {
      const col = EL[HERO[id].el].c, r = h * (0.25 + 0.35 * (sw.t / sw.hitAt));
      const [gx, gyy] = off(0.45), g = ctx.createRadialGradient(x + gx, y0 + 0.45 * h + gyy, 0, x + gx, y0 + 0.45 * h + gyy, r);
      g.addColorStop(0, col + 'cc'); g.addColorStop(1, col + '00'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x + gx, y0 + 0.45 * h + gyy, r, 0, 7); ctx.fill();
    }
  }


  // 스킬 컷인: 시트의 액션 포즈를 어두운 배경이 사라지도록 screen 합성으로 얹는다(액션 포즈가 없는 영웅은 SD를 크게)
  function drawCutin(B) {
    const ci = B.cutin; if (!ci) return;
    const h = HERO[ci.id], col = EL[h.el].c, p = ci.t / 0.85;
    const a = p < 0.15 ? p / 0.15 : p > 0.75 ? (1 - p) / 0.25 : 1, slide = (1 - Math.min(1, p / 0.25)) * -90;
    ctx.save(); ctx.globalAlpha = a * 0.78; ctx.fillStyle = '#0a0612'; ctx.fillRect(0, 60, W, 250);
    const g = ctx.createLinearGradient(0, 0, W, 0); g.addColorStop(0, col); g.addColorStop(0.75, '#0000'); ctx.globalAlpha = a * 0.35; ctx.fillStyle = g; ctx.fillRect(0, 60, W, 250); ctx.restore();
    const act = IM['act_' + ci.id];
    ctx.save(); ctx.globalAlpha = a;
    if (ready(act)) {
      const hh = 260, ww = act.naturalWidth * hh / act.naturalHeight;
      ctx.globalCompositeOperation = 'screen'; ctx.drawImage(act, 10 + slide, 70, ww, hh);
      ctx.globalCompositeOperation = 'source-over';
    } else { const im = IM[SPR[ci.id].img]; if (ready(im)) { const hh = 230, ww = im.naturalWidth * hh / im.naturalHeight; ctx.drawImage(im, 40 + slide, 70, ww, hh); } }
    ctx.font = 'bold 30px sans-serif'; ctx.lineWidth = 5; ctx.strokeStyle = '#000'; ctx.fillStyle = col; ctx.textAlign = 'left';
    ctx.strokeText(h.sk.name, 330 - slide * -0.2, 120); ctx.fillText(h.sk.name, 330 - slide * -0.2, 120);
    ctx.restore();
  }

  // ── 구역 테마(100구역마다 맵 변경) ──
  const THEMES = [
    { n: '초원', sk: ['#7ec8ff', '#d9f2ff'], far: '#6aa88a', near: '#3f8a58', gr: '#5a9a3c' },
    { n: '사막', sk: ['#f5c978', '#ffeec4'], far: '#d9a860', near: '#c58b3f', gr: '#d9b36a' },
    { n: '설원', sk: ['#aac8e8', '#eaf4ff'], far: '#b8cfe6', near: '#9ab8d6', gr: '#e8f2fb' },
    { n: '화산', sk: ['#3a0d0d', '#b8431a'], far: '#4a1a14', near: '#2e0f0c', gr: '#40201a' },
    { n: '깊은 숲', sk: ['#2c4d3a', '#7ab08a'], far: '#254a35', near: '#183626', gr: '#2c4a2a' },
    { n: '독 늪', sk: ['#3a2f55', '#8a7ab0'], far: '#3f3a5e', near: '#2b2845', gr: '#40503a' },
    { n: '폐허', sk: ['#40454f', '#a9a49a'], far: '#5d5f66', near: '#45474d', gr: '#6a6258' },
    { n: '천공', sk: ['#16124a', '#5a6ad8'], far: '#3a3f9c', near: '#2a2e78', gr: '#7a82d0' },
  ];
  const theme = z => THEMES[(C.stageOf(z) - 1) % THEMES.length];

  function drawBG(B) {
    const T = theme(B.zone), x = B.lx;
    const g = ctx.createLinearGradient(0, 0, 0, GY); g.addColorStop(0, T.sk[0]); g.addColorStop(1, T.sk[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // 먼 산
    for (const [col, par, amp, base] of [[T.far, 0.15, 60, GY - 100], [T.near, 0.4, 45, GY - 50]]) {
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, H);
      for (let sx = 0; sx <= W; sx += 12) { const wx = sx + x * par; ctx.lineTo(sx, base - amp * (0.5 + 0.5 * Math.sin(wx / 130) * Math.cos(wx / 310 + 1)) ); }
      ctx.lineTo(W, H); ctx.fill();
    }
    ctx.fillStyle = T.gr; ctx.fillRect(0, GY, W, H - GY);
    ctx.fillStyle = '#0003'; ctx.fillRect(0, GY, W, 5);
    ctx.fillStyle = '#0002';
    for (let r = 0; GY + 26 + r * 34 < H; r++) for (let i = -1; i < 9; i++) { const sx = (((i * 97 + r * 41) - x * (0.6 + r * 0.12)) % 900 + 900) % 900 - 120; ctx.fillRect(sx, GY + 26 + r * 34, 46, 4); }
  }

  // ── 적(그림 시트 없이 도형으로 임시 표현) ──
  function drawMobArt(m, B, im) {
    // 부유형 적 그림: 왼쪽(영웅 쪽)을 향함. 몸통이 m.x에 오도록 왼쪽 25% 지점을 기준으로 놓는다.
    const sx = m.x - B.lx + CAMX, sc = m.boss ? 1.8 : 1, h = 190 * sc, w = im.naturalWidth * h / im.naturalHeight;
    const dead = m.hp <= 0 ? m.dying / 0.4 : 1;
    const bob = Math.sin(B.t * 2.2 + m.w) * 7 * sc, lunge = m.atkAnim ? -m.atkAnim * 60 : 0;
    ctx.save(); ctx.globalAlpha = Math.max(0, dead) * (m.stun > 0 ? 0.8 : 1);
    ctx.fillStyle = '#0003'; ctx.beginPath(); ctx.ellipse(sx, GY + 2, 40 * sc, 8 * sc, 0, 0, 7); ctx.fill();
    ctx.translate(sx + lunge, GY - 28 * sc - 60 * sc * 0 + bob);
    ctx.rotate(Math.sin(B.t * 1.7 + m.w) * 0.025);
    if (m.flash > 0) ctx.filter = 'brightness(2.2)';
    if (m.slow > 0) ctx.filter = 'hue-rotate(-20deg) saturate(1.3)';
    ctx.drawImage(im, -0.25 * w, -h + 30 * sc, w, h * (m.hp <= 0 ? dead : 1));
    ctx.restore();
    if (m.hp > 0) {
      const bw = 70 * (m.boss ? 1.6 : 1), y = Math.max(76, GY - h + 18 * sc - 6);
      ctx.fillStyle = '#000a'; ctx.fillRect(sx - bw / 2, y, bw, 5);
      ctx.fillStyle = m.boss ? '#ff4a4a' : '#6f6'; ctx.fillRect(sx - bw / 2, y, bw * Math.max(0, m.hp / m.max), 5);
    }
  }
  function drawMob(m, B) {
    const art = IM['mob_' + m.el]; if (ready(art)) return drawMobArt(m, B, art);
    const sx = m.x - B.lx + CAMX, sc = m.boss ? 2.4 : 1, c = EL[m.el].c;
    const w = Math.sin(B.t * 5 + m.w), dead = m.hp <= 0 ? m.dying / 0.4 : 1;
    ctx.save(); ctx.globalAlpha = Math.max(0, dead); ctx.translate(sx, GY);
    ctx.scale(sc, sc * (m.hp <= 0 ? dead : 1)); if (m.atkAnim) ctx.translate(-m.atkAnim * 30, 0);
    ctx.fillStyle = '#0003'; ctx.beginPath(); ctx.ellipse(0, 0, 30, 7, 0, 0, 7); ctx.fill();
    const sq = 1 + w * 0.06;
    ctx.fillStyle = m.flash > 0 ? '#fff' : c;
    ctx.strokeStyle = '#000a'; ctx.lineWidth = 2.5;
    if (m.v === 0) { // 슬라임
      ctx.beginPath(); ctx.ellipse(0, -26 * sq, 32 / sq, 26 * sq, 0, Math.PI, 0); ctx.lineTo(32 / sq, 0); ctx.lineTo(-32 / sq, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (m.v === 1) { // 유령
      ctx.beginPath(); ctx.arc(0, -50, 28, Math.PI, 0); ctx.lineTo(28, -10 + w * 4);
      for (let i = 3; i >= -3; i--) ctx.lineTo(i * 9.3, -8 + (i % 2 ? 6 : -4) + w * 3);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else { // 임프
      ctx.fillRect(-20, -48 * sq, 40, 34); ctx.strokeRect(-20, -48 * sq, 40, 34);
      ctx.fillRect(-16, -14, 10, 14 + w * 3); ctx.fillRect(6, -14, 10, 14 - w * 3);
      ctx.beginPath(); ctx.moveTo(-18, -48 * sq); ctx.lineTo(-26, -66); ctx.lineTo(-8, -50 * sq); ctx.moveTo(18, -48 * sq); ctx.lineTo(26, -66); ctx.lineTo(8, -50 * sq); ctx.fill();
    }
    // 눈
    const ey = m.v === 1 ? -54 : m.v === 2 ? -36 : -30;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-9, ey, 6, 0, 7); ctx.arc(9, ey, 6, 0, 7); ctx.fill();
    ctx.fillStyle = '#200'; ctx.beginPath(); ctx.arc(-10, ey, 3, 0, 7); ctx.arc(8, ey, 3, 0, 7); ctx.fill();
    if (m.boss) { ctx.fillStyle = '#ffd34a'; ctx.beginPath(); ctx.moveTo(-18, -78); ctx.lineTo(-12, -92); ctx.lineTo(-4, -80); ctx.lineTo(0, -95); ctx.lineTo(4, -80); ctx.lineTo(12, -92); ctx.lineTo(18, -78); ctx.fill(); }
    if (m.stun > 0) { ctx.fillStyle = '#ff0'; ctx.font = '16px sans-serif'; ctx.fillText('★ ★', -16, -85); }
    ctx.restore();
    if (m.hp > 0) {
      const bw = 50 * sc * 0.8, y = GY - 62 * sc - 8;
      ctx.fillStyle = '#000a'; ctx.fillRect(sx - bw / 2, y, bw, 5);
      ctx.fillStyle = m.boss ? '#ff4a4a' : '#6f6'; ctx.fillRect(sx - bw / 2, y, bw * Math.max(0, m.hp / m.max), 5);
    }
  }

  function drawEffects(B) {
    for (const e of B.effects) {
      const p = e.t / e.dur, c = EL[e.el].c, cx = CAMX + (e.x !== undefined ? e.x - B.lx : 0);
      ctx.save(); ctx.globalAlpha = 1 - p * 0.8; ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = 4;
      if (e.k === 'orb') {
        const x0 = CAMX + e.x0 - B.lx, x1 = CAMX + e.x1 - B.lx, x = x0 + (x1 - x0) * p, y = GY - 90;
        if (e.fx === 'slash') { ctx.lineWidth = 9 * (1 - p) + 2; ctx.shadowColor = c; ctx.shadowBlur = 12; const sx = x0 + (x1 - x0) * Math.min(1, p * 1.6); ctx.beginPath(); ctx.arc(sx - 30, y, 46, -1.2, 1.2); ctx.stroke(); ctx.globalAlpha *= 0.6; ctx.lineWidth *= 0.5; ctx.beginPath(); ctx.arc(sx - 24, y + 4, 62, -1.0, 1.0); ctx.stroke(); }
        else if (e.fx === 'arrow') { ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 36, y); ctx.lineTo(x + 8, y); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + 8, y); ctx.lineTo(x, y - 4); ctx.lineTo(x, y + 4); ctx.fill(); }
        else { ctx.shadowColor = c; ctx.shadowBlur = 14; ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill(); }
      } else if (e.k === 'skill') {
        const x0 = cx, r = e.rg * Math.min(1, p * 2.2);
        if (e.type === 'pierce' || e.type === 'chain') {
          ctx.shadowColor = c; ctx.shadowBlur = 18; ctx.beginPath(); ctx.moveTo(x0 + 30, GY - 90);
          const n = 10; for (let i = 1; i <= n; i++) { const xx = x0 + 30 + (r * i / n); ctx.lineTo(xx, GY - 90 + (e.type === 'chain' ? (Math.random() - 0.5) * 40 : 0)); }
          ctx.lineWidth = 8; ctx.stroke();
        } else if (e.type === 'single') { ctx.fillRect(x0 + e.rg * 0.5, 0, 14, GY); }
        else { ctx.globalAlpha *= 0.5; ctx.beginPath(); ctx.ellipse(x0 + r * 0.5, GY - 40, r * 0.55, 80 * Math.min(1, p * 3), 0, 0, 7); ctx.fill(); }
      }
      ctx.restore();
    }
  }

  // ── 상태/저장 ──
  let S, B, last = performance.now(), acc = 0, saveT = 0;
  function load() {
    try { const j = localStorage.getItem(SAVE); if (j) { const s = JSON.parse(j); if (s && s.v === 2) return s; } } catch (e) {}
    return C.newState();
  }
  function save() { try { S.saved = Date.now(); localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) {} }
  function toast(t, ms) { const el = $('toast'); el.textContent = t; el.style.display = 'block'; clearTimeout(toast.h); toast.h = setTimeout(() => el.style.display = 'none', ms || 2200); }
  function offline() {
    if (!S.saved) return;
    const sec = Math.min((Date.now() - S.saved) / 1000, 8 * 3600);
    if (sec > 60 && S.gps > 0) { const g = S.gps * sec * 0.5; S.gold += g; toast('방치 보상 +' + fmt(g) + ' 골드 (' + Math.floor(sec / 60) + '분)', 4000); }
  }

  // ── 입력 ──
  const inp = { left: false, right: false, jump: false, roll: false, atk: false, skill: [false, false, false] };
  const KM = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ' ': 'jump', w: 'jump', ArrowUp: 'jump', Shift: 'roll', s: 'roll', j: 'atk', z: 'atk' };
  addEventListener('keydown', e => {
    if (e.key === 'q' || e.key === 'Q') { toggleAuto(); return; }
    if ('123'.includes(e.key) && e.key) inp.skill[+e.key - 1] = true;
    const k = KM[e.key] || KM[e.key.toLowerCase && e.key.toLowerCase()]; if (k) { inp[k] = true; e.preventDefault(); }
  });
  addEventListener('keyup', e => {
    if ('123'.includes(e.key) && e.key) inp.skill[+e.key - 1] = false;
    const k = KM[e.key] || KM[e.key.toLowerCase && e.key.toLowerCase()]; if (k) inp[k] = false;
  });
  function hold(el, key, idx) {
    const on = e => { e.preventDefault(); idx === undefined ? inp[key] = true : inp.skill[idx] = true; };
    const off = e => { e.preventDefault(); idx === undefined ? inp[key] = false : inp.skill[idx] = false; };
    el.addEventListener('pointerdown', on); ['pointerup', 'pointerleave', 'pointercancel'].forEach(n => el.addEventListener(n, off));
  }
  function buildAct() {
    const a = $('act'); a.innerHTML = '';
    const mk = (cls, txt, key, idx, col) => { const d = document.createElement('div'); d.className = 'pb ' + cls; d.innerHTML = txt + '<i class="cdm"></i>'; if (col) d.style.setProperty('--c', col); a.appendChild(d); hold(d, key, idx); return d; };
    mk('manual', '구르기', 'roll'); mk('manual', '점프', 'jump');
    S.party.forEach((id, i) => { const h = HERO[id]; const d = mk('sk', h.sk.name.split(' ')[0], null, i, EL[h.el].c); d.dataset.id = id; });
  }
  function toggleAuto() { S.auto = !S.auto; refreshAuto(); }
  function refreshAuto() { $('autoTx').textContent = S.auto ? '스킬자동' : '스킬수동'; $('bAuto').classList.toggle('on2', S.auto); $('stage').classList.toggle('hide-manual', S.auto); }
  $('bAuto').onclick = toggleAuto;

  // ── 패널 ──
  let panel = null;
  function openPanel(n) { if (panel === n) return closePanel(); panel = n; $('sheet').classList.add('open'); renderPanel(); markNav(); }
  function closePanel() { panel = null; $('sheet').classList.remove('open'); markNav(); }
  function markNav() { document.querySelectorAll('[data-m]').forEach(b => b.classList.toggle('sel', b.dataset.m === panel)); }
  document.querySelectorAll('[data-m]').forEach(b => b.onclick = () => openPanel(b.dataset.m));
  $('pclose').onclick = closePanel;

  function setParty(id) {
    const i = S.party.indexOf(id);
    if (i >= 0) { if (S.party.length > 1) S.party.splice(i, 1); else return; } else if (S.party.length < 3) S.party.push(id); else { S.party.shift(); S.party.push(id); }
    afterPartyChange();
  }
  function afterPartyChange() { const z = S.zone; B = new C.Battle(S); B.startWave(z); buildAct(); }

  function renderPanel() {
    const body = $('pbody'); const title = { upgrade: '스탯 강화', heroes: '영웅 · 편성', summon: '소환', zones: '구역 이동', sys: '설정' }[panel]; $('ptt').textContent = title;
    if (panel === 'upgrade') {
      const L = { lv: '레벨', w: '무기', a: '방어구', s: '스킬' };
      body.innerHTML = '<div class="cards">' + S.party.map(id => {
        const he = HERO[id], st = S.heroes[id], col = EL[he.el].c, val = { lv: 'Lv.' + st.lv, w: '+' + st.w, a: '+' + st.a, s: '+' + st.s };
        return `<div class="card party" style="border-color:${col}88"><img src="${artSrc(id)}"><div class="i">
          <div class="nm">${he.name} <span style="color:${col}">${EL[he.el].n}</span> <span style="color:#ffd34a">${'★'.repeat(st.star)}</span></div>
          공격 ${fmt(C.atkOf(he, st))} · 체력 ${fmt(C.hpOf(he, st))}<br><span class="small">${he.sk.name} ×${(he.sk.mult * C.skMul(st)).toFixed(1)} · ${he.sk.cd}초</span>
          <div class="row">${['lv', 'w', 'a', 's'].map(k => `<button class="btn" data-up="${id}:${k}" ${S.gold < C.COST[k](st) ? 'disabled' : ''}><b>${L[k]} ${val[k]}</b><span>🪙 ${fmt(C.COST[k](st))}</span></button>`).join('')}</div></div></div>`;
      }).join('') + '</div>';
      body.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { const [id, k] = b.dataset.up.split(':'); if (C.upgrade(S, id, k)) { refreshTeam(); renderPanel(); } });
      return;
    }
    if (panel === 'heroes') {
      const ts = C.teamStats(S);
      let h = `<div class="small" style="margin-bottom:8px">편성 ${S.party.length}/3 (카드의 편성 버튼) · 팀 전투력 ${fmt(ts.power)} · 구역 입장 ${fmt(C.entryPower(S.zone))} · 같은 속성 스킬 공명(스택당 +15%), 약점 +25%, 빛+어둠 동시 편성 +30%</div><div class="cards">`;
      for (const he of C.HEROES) {
        const st = S.heroes[he.id], col = EL[he.el].c;
        if (!st) { h += `<div class="card lock"><img src="${artSrc(he.id)}"><div class="i"><div class="nm">??? <span style="color:${col}">${EL[he.el].n}</span></div>소환으로 획득</div></div>`; continue; }
        const row = (k, lab) => `<button class="btn" data-up="${he.id}:${k}" ${S.gold < C.COST[k](st) ? 'disabled' : ''}>${lab} ${fmt(C.COST[k](st))}</button>`;
        h += `<div class="card ${S.party.includes(he.id) ? 'party' : ''}"><img src="${artSrc(he.id)}"><div class="i">
          <div class="nm">${he.name} <span style="color:${col}">${EL[he.el].n}</span> <span style="color:#ffd34a">${'★'.repeat(st.star)}</span></div>
          Lv.${st.lv} · 공격 ${fmt(C.atkOf(he, st))} · 체력 ${fmt(C.hpOf(he, st))}<br>
          <span class="small">무기+${st.w} 방어구+${st.a} 스킬+${st.s}<br>${he.sk.name}: ${he.sk.desc} (×${(he.sk.mult * C.skMul(st)).toFixed(1)}, ${he.sk.cd}초)</span>
          <div class="row">${row('lv', '레벨')}${row('w', '무기')}${row('a', '방어구')}${row('s', '스킬')}
          <button class="btn ${S.party.includes(he.id) ? 'on' : ''}" data-party="${he.id}">${S.party.includes(he.id) ? '편성 해제' : '편성'}</button></div></div></div>`;
      }
      body.innerHTML = h + '</div>';
      body.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { const [id, k] = b.dataset.up.split(':'); if (C.upgrade(S, id, k)) { B.teamHeal(0); refreshTeam(); renderPanel(); } });
      body.querySelectorAll('[data-party]').forEach(b => b.onclick = () => { setParty(b.dataset.party); renderPanel(); });
    } else if (panel === 'summon') {
      body.innerHTML = `<div style="margin-bottom:10px">보석 ${S.gems} <span class="small">(보스를 잡으면 보석을 얻음 · 10번째 소환마다 새 영웅 보장 · 중복은 ★ 상승, 최대 5★)</span></div>
        <button class="btn acc" id="p1" ${S.gems < 100 ? 'disabled' : ''}>1회 소환 (100)</button>
        <button class="btn acc" id="p10" ${S.gems < 900 ? 'disabled' : ''}>10회 소환 (900)</button>
        <div class="small" style="margin-top:14px">보유: ${Object.keys(S.heroes).map(i => HERO[i].name).join(', ')}</div>`;
      $('p1').onclick = () => doPull(1); $('p10').onclick = () => doPull(10);
    } else if (panel === 'zones') {
      const ms = C.stageOf(S.best);
      let h = `<div style="margin-bottom:8px">현재 ${C.stageOf(S.zone)}-${C.waveOf(S.zone)} · 최고 ${ms}-${C.waveOf(S.best)} · <button class="btn ${S.lock ? 'on' : ''}" id="lk">${S.lock ? '현재 구역 반복(파밍) ON' : '자동 진행'}</button>
        <button class="btn" id="tobest">최고 구역으로</button></div><div class="stg">`;
      for (let s = 1; s <= 50; s++) h += `<button class="btn" data-st="${s}" ${s > ms ? 'disabled' : ''}>${s}<br><span class="small">${THEMES[(s - 1) % 8].n}</span></button>`;
      body.innerHTML = h + '</div><div class="small" style="margin-top:8px">스테이지를 누르면 그 스테이지 1구역부터. 10구역마다 보스(보석 보상). 100구역마다 맵이 바뀝니다.</div>';
      $('lk').onclick = () => { S.lock = !S.lock; renderPanel(); };
      $('tobest').onclick = () => { S.zone = S.best; B.startWave(S.zone); closePanel(); };
      body.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { S.zone = (+b.dataset.st - 1) * 100 + 1; B.startWave(S.zone); closePanel(); });
    } else if (panel === 'sys') {
      body.innerHTML = `<p><b>조작</b> 기본 공격은 항상 자동입니다. Q로 스킬 자동/수동 전환 · 수동일 때 1·2·3 스킬, Space 점프, Shift 구르기(적 공격 회피)<br>
        스킬 자동이면 알아서 싸웁니다(방치).</p>
        <p class="small">저장: 브라우저 localStorage(자동 저장). 접속하지 않은 동안 최대 8시간치 골드의 50%를 받습니다.<br>
        일러스트는 AI로 만든 이미지입니다. 상업 이용·AI 공개 표기는 출시 전에 도구 약관 확인 필요. 적 그림은 임시 도형입니다.</p>
        <button class="btn" id="sv">지금 저장</button> <button class="btn" id="rs">처음부터 다시</button>`;
      $('sv').onclick = () => { save(); toast('저장됨'); };
      $('rs').onclick = () => { if (confirm('모든 진행을 지웁니다. 계속할까요?')) { S = C.newState(); save(); B = new C.Battle(S); buildAct(); refreshAuto(); closePanel(); } };
    }
  }
  function refreshTeam() { const ts = C.teamStats(S); const frac = B.hp / B.maxHp; B.maxHp = ts.hp; B.hp = Math.min(ts.hp, ts.hp * Math.max(frac, 0.3)); }


  // 소환 연출
  let revQ = [];
  function doPull(n) {
    const cost = n === 10 ? 900 : 100; if (S.gems < cost) return;
    S.gems -= cost; revQ = []; const hadParty = S.party.length;
    for (let i = 0; i < n; i++) revQ.push(C.pull(S));
    if (S.party.length !== hadParty) afterPartyChange();
    renderPanel(); showReveal();
  }
  function showReveal() {
    const r = revQ.shift(), el = $('reveal'); if (!r) { el.classList.remove('open'); renderPanel(); return; }
    const h = HERO[r.id]; el.style.setProperty('--c', EL[h.el].c);
    $('rvt').textContent = r.isNew ? '✨ 새 영웅 획득!' : r.maxed ? '최대 ★ · 골드 ' + fmt(r.gold) : '중복 → ' + '★'.repeat(r.star) + ' 상승';
    $('rvimg').src = artSrc(r.id);
    $('rvn').innerHTML = `<b style="font-size:20px">${h.name}</b> <span style="color:${EL[h.el].c}">${EL[h.el].n}</span><br><span class="small">${h.sk.name} · ${h.sk.desc}</span>`;
    el.classList.add('open');
  }
  $('rvok').onclick = showReveal;
  
  // ── 렌더 ──
  const A = {}; // 영웅별 애니메이션 상태
  function render() {
    drawBG(B);
    const hs = B.heroes();
    const mvx = B.moving ? 1 : 0;
    // 적(뒤에서 앞으로)
    for (const m of B.mobs.slice().sort((a, b) => b.x - a.x)) drawMob(m, B);
    // 영웅(뒤쪽부터)
    for (let i = hs.length - 1; i >= 0; i--) {
      const he = hs[i], a = A[he.id] || (A[he.id] = { w: 0, t: 0 });
      a.t = B.t + i; if (mvx) a.w += 0.14 * 3; a.mv = mvx; a.sw = B.swing[he.id];
      a.wx = B.hx(i); a.air = i === 0 ? B.ly * 0.5 : 0;
      const roll = i === 0 && B.rollT > 0;
      ctx.save(); if (roll) ctx.globalAlpha = 0.5;
      drawHero(he.id, CAMX + (B.hx(i) - B.lx) + (i ? Math.sin(B.t * 2 + i) * 4 : 0), GY + 14 * i, 200 - i * 8, a);
      ctx.restore();
    }
    drawEffects(B);
    drawCutin(B);
    // 데미지 숫자
    ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center';
    for (const t of B.texts) {
      const p = t.t; ctx.globalAlpha = 1 - p * p; ctx.font = (t.big ? 'bold 24px' : 'bold 17px') + ' sans-serif';
      ctx.lineWidth = 4; ctx.strokeStyle = '#000'; const sx = CAMX + t.x - B.lx, sy = GY - t.y - p * 50;
      ctx.strokeText(t.s, sx, sy); ctx.fillStyle = t.c; ctx.fillText(t.s, sx, sy);
    }
    ctx.globalAlpha = 1; ctx.textAlign = 'left';
    // HUD
    const bw = 270, bx = (W - bw) / 2, by = 52;
    ctx.fillStyle = '#000a'; ctx.fillRect(bx - 2, by - 2, bw + 4, 16); ctx.fillStyle = B.hp / B.maxHp > 0.3 ? '#4fd96a' : '#ff5a4a'; ctx.fillRect(bx, by, bw * Math.max(0, B.hp / B.maxHp), 12);
    ctx.fillStyle = '#fff'; ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(fmt(Math.max(0, B.hp)) + ' / ' + fmt(B.maxHp), W / 2, by + 10);
    ctx.fillText((C.isBoss(B.zone) ? '보스' : '처치') + ' ' + Math.min(B.killed, B.need) + '/' + B.need + ' · 전투력 ' + fmt(C.teamStats(S).power) + ' / 입장 ' + fmt(C.entryPower(S.zone)), W / 2, by + 28);
    // 공명 표시
    let x = bx; ctx.textAlign = 'left';
    for (const k in B.res) if (B.res[k].n > 0) { ctx.fillStyle = EL[k].c; ctx.fillText('공명 ' + EL[k].n + ' ×' + B.res[k].n, x, by + 46); x += 90; }
    // 약점 안내
    ctx.fillStyle = '#fff'; ctx.textAlign = 'right'; ctx.fillText('적: ' + EL[B.el].n + ' · 약점 ' + EL[C.WEAK[B.el]].n, W - 8, 86); ctx.textAlign = 'left';
    if (B.phase === 'dead') { ctx.fillStyle = '#000a'; ctx.fillRect(0, 200, W, 90); ctx.fillStyle = '#fff'; ctx.font = 'bold 28px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('전멸… ' + (S.lock ? '같은 구역 재도전' : '한 구역 뒤로') , W / 2, 255); ctx.textAlign = 'left'; }
    if (B.phase === 'run') { ctx.fillStyle = '#fff'; ctx.font = 'bold 22px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(C.stageOf(S.zone) + '-' + C.waveOf(S.zone) + ' ' + (C.isBoss(S.zone) ? '⚠ 보스' : ''), W / 2, 120); ctx.textAlign = 'left'; }
    // HTML 상단
    $('zone').textContent = `${C.stageOf(B.zone)}-${C.waveOf(B.zone)} ${theme(B.zone).n}${S.lock ? ' 🔁' : ''}`;
    $('gold').textContent = fmt(S.gold) + ' (+' + fmt(S.gps) + '/초)'; $('gems').textContent = S.gems;
    const canUp = S.party.some(id => ['lv', 'w', 'a', 's'].some(k => S.gold >= C.COST[k](S.heroes[id])));
    document.querySelector('[data-m=upgrade]').classList.toggle('badge', canUp && panel !== 'upgrade');
    document.querySelector('[data-m=summon]').classList.toggle('badge', S.gems >= 100);
    document.querySelectorAll('#act .sk').forEach((d, i) => { const id = d.dataset.id; const cd = Math.max(0, B.skcd[id] || 0), mx = HERO[id].sk.cd; d.lastChild.style.height = (cd / mx * 100) + '%'; });
  }

  function frame(now) {
    let dt = (now - last) / 1000; last = now;
    if (dt > 1) { // 탭이 오래 멈췄다 돌아온 경우는 방치 보상으로 처리
      const sec = Math.min(dt, 8 * 3600); const g = S.gps * sec * 0.5; S.gold += g; toast('방치 보상 +' + fmt(g) + ' 골드', 3000); dt = 0.05;
    }
    gyK += ((panel && panel !== 'summon' ? 0.3 : 0.6) - gyK) * Math.min(1, dt * 8); GY = Math.round(H * gyK);
    acc += Math.min(dt, 0.25);
    while (acc >= 1 / 60) { B.step(1 / 60, inp); acc -= 1 / 60; }
    saveT += dt; if (saveT > 5) { saveT = 0; save(); if (panel === 'heroes' || panel === 'upgrade') renderPanel(); }
    render(); requestAnimationFrame(frame);
  }

  fit(); new ResizeObserver(fit).observe($('map')); addEventListener('resize', fit);
  S = load(); offline();
  B = new C.Battle(S); buildAct(); refreshAuto();
  addEventListener('beforeunload', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  window.__game = { get S() { return S; }, get B() { return B; }, C, openPanel, inp };
  requestAnimationFrame(frame);
})();
