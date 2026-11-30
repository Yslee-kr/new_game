'use strict';
(function () {
  const C = Core, fmt = C.fmt, EL = C.EL, HERO = C.HERO;
  const $ = id => document.getElementById(id);
  const cv = $('cv'), ctx = cv.getContext('2d');
  const W = 960, H = 540, GY = 430, CAMX = 300;
  const SAVE = 'new_game_save_v1';

  // ── 이미지 ──
  const IM = {};
  const IMGSRC = window.IMG_DATA || {};
  function loadImg(name) {
    const i = new Image(); i.src = IMGSRC[name] || ('img/' + name + '.png'); IM[name] = i; return i;
  }
  ['fire', 'ice', 'lightning', 'light', 'dark', 'physical', 'nature'].forEach(e => { loadImg('hero_' + e); loadImg('mob_' + e); });
  const PARTS = {
    fire: ['cape', 'hair', 'legL', 'legR', 'torso', 'cannon', 'armR', 'armL', 'head'],
    nature: ['cape', 'hair', 'quiver', 'legL', 'legR', 'torso', 'armL', 'armR', 'bow', 'head'],
  };
  for (const id in PARTS) PARTS[id].forEach(p => loadImg(id + '_' + p));
  const ready = i => i && i.complete && i.naturalWidth > 0;

  // 파츠 조립 배치(도구/layout.json 형식: w,h,pv=회전중심 비율,at=놓일 자리,rot=CCW 도)
  const LAY = {
    fire: { g: [258, 875], parts: {
      cape: { w: 300, h: 430, pv: [.5, 0], at: [258, 225] }, hair: { w: 182, h: 239, pv: [.5, .8], at: [258, 238] },
      legL: { w: 90, h: 420, pv: [.5, .04], at: [225, 458] }, legR: { w: 92, h: 420, pv: [.5, .04], at: [292, 458] },
      torso: { w: 255, h: 260, pv: [.5, 0], at: [258, 215] }, cannon: { w: 380, h: 115, pv: [.5, .5], at: [335, 385], flip: true },
      armR: { w: 72, h: 212, pv: [.5, .06], at: [372, 250], rot: 10 }, armL: { w: 70, h: 208, pv: [.5, .06], at: [145, 250], rot: -10 },
      head: { w: 182, h: 239, pv: [.5, .8], at: [258, 238] } } },
    nature: { g: [258, 865], parts: {
      cape: { w: 400, h: 570, pv: [.5, 0], at: [262, 205] }, hair: { w: 210, h: 365, pv: [.5, .1], at: [255, 90] },
      quiver: { w: 62, h: 190, pv: [.5, .2], at: [335, 215], rot: -20 }, legL: { w: 100, h: 385, pv: [.5, .05], at: [232, 480] },
      legR: { w: 92, h: 385, pv: [.5, .05], at: [298, 480] }, torso: { w: 218, h: 350, pv: [.5, 0], at: [258, 178] },
      armL: { w: 84, h: 228, pv: [.55, .06], at: [178, 232], rot: -30 }, armR: { w: 90, h: 238, pv: [.45, .06], at: [345, 232], rot: 30 },
      bow: { w: 150, h: 560, pv: [.5, .5], at: [488, 430], rot: 0 }, head: { w: 182, h: 166, pv: [.5, .75], at: [255, 198] } } },
  };

  function drawPuppet(id, x, gy, h, a) {
    const L = LAY[id], s = h / 870;
    const w = a.w, mv = a.mv ? 1 : 0, atk = a.atk;
    const bob = mv ? Math.abs(Math.sin(w)) * 7 : Math.sin(a.t * 2) * 2.5;
    const ofs = {
      legL: Math.sin(w) * 26 * mv, legR: -Math.sin(w) * 26 * mv,
      armL: -Math.sin(w) * 20 * mv, armR: Math.sin(w) * 20 * mv - atk * 28,
      cape: Math.sin(a.t * 3) * 3 + mv * 4, hair: Math.sin(a.t * 3 + 1) * 2, bow: atk * 6, quiver: 0, torso: 0, head: 0, cannon: atk * 5,
    };
    ctx.save(); ctx.translate(x, gy - bob * s * 2 - (a.air || 0)); ctx.scale(s, s); ctx.translate(-L.g[0], -L.g[1]);
    for (const n of PARTS[id]) {
      const p = L.parts[n], im = IM[id + '_' + n]; if (!ready(im)) continue;
      ctx.save();
      let ax = p.at[0], ay = p.at[1];
      if (n === 'cannon') ax -= atk * 14;
      ctx.translate(ax, ay + (n === 'head' || n === 'hair' ? -bob * 0.4 : 0));
      ctx.rotate(-((p.rot || 0) + (ofs[n] || 0)) * Math.PI / 180);
      if (p.flip) ctx.scale(-1, 1);
      const px = p.flip ? 1 - p.pv[0] : p.pv[0];
      ctx.drawImage(im, -px * p.w, -p.pv[1] * p.h, p.w, p.h);
      ctx.restore();
    }
    ctx.restore();
  }
  function drawArt(id, x, gy, h, a) {
    const im = IM['hero_' + id]; if (!ready(im)) return;
    const mv = a.mv ? 1 : 0, bob = mv ? Math.abs(Math.sin(a.w)) * 7 : Math.sin(a.t * 2) * 2.5;
    const sw = im.naturalWidth * h / im.naturalHeight;
    ctx.save(); ctx.translate(x, gy - bob - (a.air || 0)); ctx.rotate((mv * Math.sin(a.w) * 0.03) + a.atk * 0.06);
    ctx.drawImage(im, -sw / 2, -h, sw, h); ctx.restore();
  }
  function drawHero(id, x, gy, h, a) {
    ctx.save(); ctx.globalAlpha = 0.25; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(x, gy, h * 0.2, 8, 0, 0, 7); ctx.fill(); ctx.restore();
    if (PARTS[id]) drawPuppet(id, x, gy, h, a); else drawArt(id, x, gy, h * 1.1, a);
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
    for (const [col, par, amp, base] of [[T.far, 0.15, 60, 330], [T.near, 0.4, 45, 380]]) {
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, H);
      for (let sx = 0; sx <= W; sx += 12) { const wx = sx + x * par; ctx.lineTo(sx, base - amp * (0.5 + 0.5 * Math.sin(wx / 130) * Math.cos(wx / 310 + 1)) ); }
      ctx.lineTo(W, H); ctx.fill();
    }
    ctx.fillStyle = T.gr; ctx.fillRect(0, GY, W, H - GY);
    ctx.fillStyle = '#0003'; ctx.fillRect(0, GY, W, 5);
    ctx.fillStyle = '#0002';
    for (let i = -1; i < 12; i++) { const sx = ((i * 100 - x) % 1100 + 1100) % 1100 - 100; ctx.fillRect(sx, GY + 30 + (i % 3) * 22, 50, 4); }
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
        if (e.mel) { ctx.beginPath(); ctx.arc(x1, y, 10 + p * 30, 0, 7); ctx.stroke(); }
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
    try { const j = localStorage.getItem(SAVE); if (j) { const s = JSON.parse(j); if (s && s.v === 1) return s; } } catch (e) {}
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
  hold($('pL'), 'left'); hold($('pR'), 'right');
  function buildAct() {
    const a = $('act'); a.innerHTML = '';
    const mk = (cls, txt, key, idx, col) => { const d = document.createElement('div'); d.className = 'pb ' + cls; d.innerHTML = txt + '<i class="cdm"></i>'; if (col) d.style.setProperty('--c', col); a.appendChild(d); hold(d, key, idx); return d; };
    mk('manual', '구르기', 'roll'); mk('manual', '점프', 'jump'); mk('manual', '공격', 'atk');
    S.party.forEach((id, i) => { const h = HERO[id]; const d = mk('sk', h.sk.name.split(' ')[0], null, i, EL[h.el].c); d.dataset.id = id; });
  }
  function toggleAuto() { S.auto = !S.auto; refreshAuto(); }
  function refreshAuto() { const b = $('bAuto'); b.textContent = S.auto ? '자동 ON' : '수동'; b.classList.toggle('on', S.auto); $('stage').classList.toggle('hide-manual', S.auto); }
  $('bAuto').onclick = toggleAuto;

  // ── 패널 ──
  let panel = null;
  function openPanel(n) { panel = n; $('panel').classList.add('open'); renderPanel(); }
  function closePanel() { panel = null; $('panel').classList.remove('open'); }
  document.querySelectorAll('[data-m]').forEach(b => b.onclick = () => panel === b.dataset.m ? closePanel() : openPanel(b.dataset.m));
  $('pclose').onclick = closePanel;

  function setParty(id) {
    const i = S.party.indexOf(id);
    if (i >= 0) { if (S.party.length > 1) S.party.splice(i, 1); else return; } else if (S.party.length < 3) S.party.push(id); else { S.party.shift(); S.party.push(id); }
    afterPartyChange();
  }
  function afterPartyChange() { const z = S.zone; B = new C.Battle(S); B.startWave(z); buildAct(); }

  function renderPanel() {
    const body = $('pbody'); const title = { heroes: '영웅 · 성장', summon: '소환', zones: '구역 이동', sys: '설정' }[panel]; $('ptt').textContent = title;
    if (panel === 'heroes') {
      const ts = C.teamStats(S);
      let h = `<div class="small" style="margin-bottom:8px">편성 ${S.party.length}/3 (카드의 편성 버튼) · 팀 전투력 ${fmt(ts.power)} · 구역 입장 ${fmt(C.entryPower(S.zone))} · 같은 속성 스킬 공명(스택당 +15%), 약점 +25%, 빛+어둠 동시 편성 +30%</div><div class="cards">`;
      for (const he of C.HEROES) {
        const st = S.heroes[he.id], col = EL[he.el].c;
        if (!st) { h += `<div class="card lock"><img src="${IMGSRC['hero_' + he.id] || 'img/hero_' + he.id + '.png'}"><div class="i"><div class="nm">??? <span style="color:${col}">${EL[he.el].n}</span></div>소환으로 획득</div></div>`; continue; }
        const row = (k, lab) => `<button class="btn" data-up="${he.id}:${k}" ${S.gold < C.COST[k](st) ? 'disabled' : ''}>${lab} ${fmt(C.COST[k](st))}</button>`;
        h += `<div class="card ${S.party.includes(he.id) ? 'party' : ''}"><img src="${IMGSRC['hero_' + he.id] || 'img/hero_' + he.id + '.png'}"><div class="i">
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
      body.innerHTML = `<p><b>조작</b> ← → / A D 이동 · Space 점프 · Shift 구르기 · J 공격 · 1·2·3 스킬 · Q 자동 전환<br>
        자동 ON이면 알아서 싸웁니다(방치). 수동 모드에서는 점프·구르기로 적 공격을 피할 수 있습니다.</p>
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
    $('rvimg').src = IMGSRC['hero_' + r.id] || 'img/hero_' + r.id + '.png';
    $('rvn').innerHTML = `<b style="font-size:20px">${h.name}</b> <span style="color:${EL[h.el].c}">${EL[h.el].n}</span><br><span class="small">${h.sk.name} · ${h.sk.desc}</span>`;
    el.classList.add('open');
  }
  $('rvok').onclick = showReveal;
  $('rot').onclick = () => $('rot').style.display = 'none';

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
      const he = hs[i], a = A[he.id] || (A[he.id] = { w: 0, t: 0, atk: 0 });
      a.t = B.t + i; if (mvx) a.w += 0.14 * 3; a.mv = mvx;
      if (he.atkAnim > 0) { a.atk = he.atkAnim / 0.25; he.atkAnim = Math.max(0, he.atkAnim - 1 / 60); } else a.atk = 0;
      a.air = i === 0 ? B.ly * 0.5 : 0;
      const roll = i === 0 && B.rollT > 0;
      ctx.save(); if (roll) ctx.globalAlpha = 0.5;
      drawHero(he.id, CAMX + (B.hx(i) - B.lx) + (i ? Math.sin(B.t * 2 + i) * 4 : 0), GY + 14 * i - (i === 0 ? 0 : 0), 190 - i * 8, a);
      ctx.restore();
    }
    drawEffects(B);
    // 데미지 숫자
    ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center';
    for (const t of B.texts) {
      const p = t.t; ctx.globalAlpha = 1 - p * p; ctx.font = (t.big ? 'bold 24px' : 'bold 17px') + ' sans-serif';
      ctx.lineWidth = 4; ctx.strokeStyle = '#000'; const sx = CAMX + t.x - B.lx, sy = GY - t.y - p * 50;
      ctx.strokeText(t.s, sx, sy); ctx.fillStyle = t.c; ctx.fillText(t.s, sx, sy);
    }
    ctx.globalAlpha = 1; ctx.textAlign = 'left';
    // HUD
    const bw = 300, bx = (W - bw) / 2, by = 36;
    ctx.fillStyle = '#000a'; ctx.fillRect(bx - 2, by - 2, bw + 4, 16); ctx.fillStyle = B.hp / B.maxHp > 0.3 ? '#4fd96a' : '#ff5a4a'; ctx.fillRect(bx, by, bw * Math.max(0, B.hp / B.maxHp), 12);
    ctx.fillStyle = '#fff'; ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(fmt(Math.max(0, B.hp)) + ' / ' + fmt(B.maxHp), W / 2, by + 10);
    ctx.fillText((C.isBoss(B.zone) ? '보스' : '처치') + ' ' + Math.min(B.killed, B.need) + '/' + B.need, W / 2, by + 28);
    // 공명 표시
    let x = bx; ctx.textAlign = 'left';
    for (const k in B.res) if (B.res[k].n > 0) { ctx.fillStyle = EL[k].c; ctx.fillText('공명 ' + EL[k].n + ' ×' + B.res[k].n, x, by + 46); x += 90; }
    // 약점 안내
    ctx.fillStyle = '#fff'; ctx.textAlign = 'right'; ctx.fillText('이 구역 적: ' + EL[B.el].n + ' · 약점 ' + EL[C.WEAK[B.el]].n, W - 8, 62); ctx.textAlign = 'left';
    if (B.phase === 'dead') { ctx.fillStyle = '#000a'; ctx.fillRect(0, 200, W, 90); ctx.fillStyle = '#fff'; ctx.font = 'bold 28px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('전멸… ' + (S.lock ? '같은 구역 재도전' : '한 구역 뒤로') , W / 2, 255); ctx.textAlign = 'left'; }
    if (B.phase === 'run') { ctx.fillStyle = '#fff'; ctx.font = 'bold 22px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(C.stageOf(S.zone) + '-' + C.waveOf(S.zone) + ' ' + (C.isBoss(S.zone) ? '⚠ 보스' : ''), W / 2, 120); ctx.textAlign = 'left'; }
    // HTML 상단
    $('zone').textContent = `${C.stageOf(B.zone)}-${C.waveOf(B.zone)} ${theme(B.zone).n}${S.lock ? ' 🔁' : ''}`;
    $('gold').textContent = '🪙 ' + fmt(S.gold); $('gems').textContent = '💎 ' + S.gems;
    $('info').textContent = '초당 ' + fmt(S.gps) + ' 골드';
    document.querySelectorAll('#act .sk').forEach((d, i) => { const id = d.dataset.id; const cd = Math.max(0, B.skcd[id] || 0), mx = HERO[id].sk.cd; d.lastChild.style.height = (cd / mx * 100) + '%'; });
  }

  function frame(now) {
    let dt = (now - last) / 1000; last = now;
    if (dt > 1) { // 탭이 오래 멈췄다 돌아온 경우는 방치 보상으로 처리
      const sec = Math.min(dt, 8 * 3600); const g = S.gps * sec * 0.5; S.gold += g; toast('방치 보상 +' + fmt(g) + ' 골드', 3000); dt = 0.05;
    }
    acc += Math.min(dt, 0.25);
    while (acc >= 1 / 60) { B.step(1 / 60, inp); acc -= 1 / 60; }
    saveT += dt; if (saveT > 5) { saveT = 0; save(); if (panel === 'heroes') renderPanel(); }
    render(); requestAnimationFrame(frame);
  }

  S = load(); offline();
  B = new C.Battle(S); buildAct(); refreshAuto();
  addEventListener('beforeunload', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  window.__game = { get S() { return S; }, get B() { return B; }, C, openPanel, inp };
  requestAnimationFrame(frame);
})();
