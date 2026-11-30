'use strict';
// 코어: 화면과 무관한 게임 규칙. 브라우저(전역 Core)와 Node(시뮬레이션) 양쪽에서 쓴다.
(function (root) {
  const K = 1.04;          // 구역당 난이도·보상 증가 비율
  const MAXZ = 5000;        // 50스테이지 × 100구역
  const UNITS = ['', '만', '억', '조', '경', '해', '자', '양', '구', '간', '정', '재', '극', '항하사', '아승기', '나유타', '불가사의', '무량대수'];

  function fmt(n) {
    if (!isFinite(n)) return '∞';
    n = Math.max(0, n);
    if (n < 10000) return String(Math.floor(n));
    let i = 0, v = n;
    while (v >= 10000 && i < UNITS.length - 1) { v /= 10000; i++; }
    let s = v >= 1000 ? v.toFixed(0) : v >= 100 ? v.toFixed(1) : v.toFixed(2);
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s + UNITS[i];
  }

  const EL = {
    fire: { n: '화염', c: '#ff6a3a' }, ice: { n: '얼음', c: '#6fd3ff' }, lightning: { n: '번개', c: '#ffe14a' },
    light: { n: '빛', c: '#fff3b0' }, dark: { n: '어둠', c: '#b46bff' }, physical: { n: '물리', c: '#d6d6e0' }, nature: { n: '자연', c: '#7ddc5a' },
  };
  const WEAK = { fire: 'ice', ice: 'lightning', lightning: 'nature', nature: 'fire', light: 'dark', dark: 'light', physical: 'light' };
  const ELS = Object.keys(EL);

  // 영웅: A=공격 배율, H=체력 배율, ai=공격 간격(초), rg=사거리, sk=스킬
  const HEROES = [
    { id: 'fire', name: '이그나', el: 'fire', A: 1.15, H: 0.9, ai: 0.9, rg: 430, mult: 1.0,
      sk: { name: '화염포', type: 'aoe', mult: 6, cd: 6, rg: 360, desc: '전방 광역 대포' } },
    { id: 'ice', name: '프리나', el: 'ice', A: 1.0, H: 1.0, ai: 0.85, rg: 420, mult: 1.0,
      sk: { name: '빙결 폭풍', type: 'aoe', mult: 4, cd: 7, rg: 340, slow: 3, desc: '광역 + 둔화' } },
    { id: 'lightning', name: '볼타', el: 'lightning', A: 1.05, H: 0.85, ai: 0.6, rg: 420, mult: 0.8,
      sk: { name: '연쇄 번개', type: 'chain', mult: 5, cd: 6, rg: 520, n: 5, desc: '최대 5체 연쇄' } },
    { id: 'light', name: '루미엘', el: 'light', A: 0.85, H: 1.2, ai: 0.9, rg: 420, mult: 1.0,
      sk: { name: '성광', type: 'heal', mult: 3, cd: 9, rg: 400, heal: 0.18, desc: '광역 피해 + 팀 회복' } },
    { id: 'dark', name: '녹스', el: 'dark', A: 1.2, H: 0.8, ai: 0.9, rg: 420, mult: 1.0,
      sk: { name: '혼 흡수', type: 'single', mult: 9, cd: 7, rg: 480, heal: 0.06, desc: '단일 강타 + 흡혈' } },
    { id: 'physical', name: '브론', el: 'physical', A: 1.1, H: 1.4, ai: 1.0, rg: 120, mult: 1.5,
      sk: { name: '분쇄 강타', type: 'single', mult: 10, cd: 6, rg: 140, stun: 1.5, desc: '단일 강타 + 기절' } },
    { id: 'nature', name: '실바', el: 'nature', A: 1.0, H: 0.95, ai: 0.8, rg: 480, mult: 0.9,
      sk: { name: '관통 화살', type: 'pierce', mult: 5, cd: 5, rg: 620, desc: '일직선 관통' } },
  ];
  const HERO = {}; HEROES.forEach(h => HERO[h.id] = h);

  // ── 성장 ──
  function newHero() { return { lv: 1, w: 0, a: 0, s: 0, star: 1 }; }
  function atkOf(h, st) { return 8 * h.A * Math.pow(1.05, st.lv - 1) * Math.pow(1.07, st.w) * Math.pow(1.25, st.star - 1); }
  function hpOf(h, st) { return 80 * h.H * Math.pow(1.05, st.lv - 1) * Math.pow(1.07, st.a) * Math.pow(1.25, st.star - 1); }
  function skMul(st) { return Math.pow(1.10, st.s); }
  const COST = {
    lv: st => 25 * Math.pow(1.13, st.lv - 1),
    w: st => 60 * Math.pow(1.16, st.w),
    a: st => 60 * Math.pow(1.16, st.a),
    s: st => 100 * Math.pow(1.18, st.s),
  };
  function upgrade(S, id, kind) {
    const st = S.heroes[id]; if (!st) return false;
    const c = COST[kind](st);
    if (S.gold < c) return false;
    S.gold -= c; st[kind]++; return true;
  }

  // ── 구역 ──
  const stageOf = z => Math.floor((z - 1) / 100) + 1;
  const waveOf = z => ((z - 1) % 100) + 1;
  const isBoss = z => waveOf(z) % 10 === 0;
  const entryPower = z => 200 * Math.pow(K, z - 1);
  const mobHp = z => entryPower(z) * 0.054 * (4 + 0.6 * Math.sqrt(z));
  const mobHit = z => entryPower(z) * 0.45 * (1.2 + 0.12 * Math.sqrt(z)) / 100 / Math.pow(1 + z / 70, 0.6);
  const goldPerMob = z => 9.6 * Math.pow(K, z - 1);
  const stageEl = z => ELS[(stageOf(z) - 1) % ELS.length];

  function teamStats(S) {
    let atk = 0, hp = 0;
    for (const id of S.party) { const st = S.heroes[id]; atk += atkOf(HERO[id], st); hp += hpOf(HERO[id], st); }
    return { atk, hp, power: Math.min(atk * 10 / 0.54, hp / 0.45) };
  }

  function newState() {
    return { v: 1, gold: 0, gems: 300, heroes: { fire: newHero() }, party: ['fire'], zone: 1, best: 1, lock: false, auto: true, gps: 0, saved: 0, pulls: 0 };
  }

  // ── 소환 ──
  function pull(S, rnd) {
    rnd = rnd || Math.random;
    S.pulls++;
    const un = HEROES.filter(h => !S.heroes[h.id]);
    let h;
    if (un.length && S.pulls % 10 === 0) h = un[Math.floor(rnd() * un.length)];
    else h = HEROES[Math.floor(rnd() * HEROES.length)];
    if (!S.heroes[h.id]) { S.heroes[h.id] = newHero(); if (S.party.length < 3) S.party.push(h.id); return { id: h.id, isNew: true }; }
    const st = S.heroes[h.id];
    if (st.star < 5) { st.star++; return { id: h.id, isNew: false, star: st.star }; }
    const g = goldPerMob(S.best) * 50; S.gold += g; return { id: h.id, isNew: false, maxed: true, gold: g };
  }

  // ── 전투 ──
  class Battle {
    constructor(S, rnd) {
      this.S = S; this.rnd = rnd || Math.random;
      this.t = 0; this.effects = []; this.texts = []; this.res = {};
      this.lx = 0; this.ly = 0; this.vy = 0; this.rollT = 0; this.face = 1;
      this.cd = {}; this.skcd = {}; this.swing = {};
      this.goldGained = 0;
      this.dead = 0; this.runT = 0;
      this.startWave(S.zone);
    }
    startWave(z) {
      this.zone = z; this.mobs = []; this.killed = 0;
      this.need = isBoss(z) ? 1 : 8;
      this.spawned = 0; this.spawnT = 0.3; this.phase = 'fight';
      const ts = teamStats(this.S); this.maxHp = ts.hp; this.hp = ts.hp;
      this.el = stageEl(z);
    }
    heroes() { return this.S.party.map(id => ({ id, h: HERO[id], st: this.S.heroes[id] })); }
    teamHeal(f) { this.hp = Math.min(this.maxHp, this.hp + this.maxHp * f); }
    addText(x, y, s, c, big) { this.texts.push({ x, y, s, c, t: 0, big }); if (this.texts.length > 60) this.texts.shift(); }

    dmg(hero, mult, el, mob) {
      const r = this.res[el]; let m = 1 + (r ? 0.15 * r.n : 0);
      const weak = WEAK[mob.el] === el; if (weak) m *= 1.25;
      const ids = this.S.party;
      if ((el === 'light' || el === 'dark') && ids.includes('light') && ids.includes('dark')) m *= 1.3;
      const crit = this.rnd() < 0.1; if (crit) m *= 2;
      return { v: atkOf(hero.h, hero.st) * mult * m, weak, crit };
    }
    hit(mob, hero, mult, el, kind) {
      if (mob.hp <= 0) return;
      const d = this.dmg(hero, mult, el, mob);
      mob.hp -= d.v; mob.flash = 0.12;
      this.addText(mob.x, 150 + this.rnd() * 20, fmt(d.v) + (d.weak ? '!' : ''), EL[el].c, d.crit || kind === 'sk');
      if (mob.hp <= 0) this.kill(mob);
    }
    kill(mob) {
      const g = goldPerMob(this.zone) * (mob.boss ? 10 : 1);
      this.S.gold += g; this.goldGained += g; mob.dying = 0.4;
      if (mob.boss) { const gem = 5 + stageOf(this.zone); this.S.gems += gem; this.addText(mob.x, 200, '+' + gem + ' 보석', '#7fe0ff', true); }
      this.killed++;
    }
    alive() { return this.mobs.filter(m => m.hp > 0); }
    nearest(x, rg) {
      let b = null, bd = 1e9;
      for (const m of this.mobs) { if (m.hp <= 0) continue; const d = m.x - x; if (d > -40 && d < rg && d < bd) { bd = d; b = m; } }
      return b;
    }
    stack(el) { const r = this.res[el] || (this.res[el] = { n: 0, t: 0 }); r.n = Math.min(5, r.n + 1); r.t = 6; }
    effect(e) { e.t = 0; this.effects.push(e); if (this.effects.length > 80) this.effects.shift(); }

    cast(i, hero) {
      const sk = hero.h.sk, x = this.hx(i), el = hero.h.el;
      const mult = sk.mult * skMul(hero.st);
      this.skcd[hero.id] = sk.cd; this.stack(el);
      const near = this.alive().filter(m => m.x - x > -40 && m.x - x < sk.rg);
      near.sort((a, b) => a.x - b.x);
      this.effect({ k: 'skill', el, x, rg: sk.rg, type: sk.type, dur: 0.5 });
      this.addText(x, 220, sk.name, EL[el].c, true);
      if (sk.type === 'aoe' || sk.type === 'heal') near.forEach(m => { this.hit(m, hero, mult, el, 'sk'); if (sk.slow) m.slow = sk.slow; });
      else if (sk.type === 'pierce') near.forEach(m => this.hit(m, hero, mult, el, 'sk'));
      else if (sk.type === 'chain') near.slice(0, sk.n).forEach((m, k) => this.hit(m, hero, mult * (1 - k * 0.08), el, 'sk'));
      else if (sk.type === 'single') {
        const t = near.find(m => m.boss) || near[0];
        if (t) { this.hit(t, hero, mult, el, 'sk'); if (sk.stun) t.stun = sk.stun; }
      }
      if (sk.heal) this.teamHeal(sk.heal);
    }
    hx(i) { return this.lx - 100 * i; }

    step(dt, inp) {
      inp = inp || {}; const S = this.S; this.t += dt;
      { const gg = this.goldGained - (this._g0 || 0); this._g0 = this.goldGained; S.gps += (gg / dt - S.gps) * Math.min(1, dt / 120); }
      // 공명 감쇠
      for (const k in this.res) { const r = this.res[k]; r.t -= dt; if (r.t <= 0) r.n = 0; }
      for (const e of this.effects) e.t += dt;
      this.effects = this.effects.filter(e => e.t < e.dur);
      for (const t of this.texts) t.t += dt;
      this.texts = this.texts.filter(t => t.t < 1);
      // 점프/구르기
      if (this.ly > 0 || this.vy > 0) { this.vy -= 1500 * dt; this.ly += this.vy * dt; if (this.ly <= 0) { this.ly = 0; this.vy = 0; } }
      if (this.rollT > 0) this.rollT -= dt;

      if (this.phase === 'dead') {
        this.dead -= dt;
        if (this.dead <= 0) { if (!S.lock && S.zone > 1) S.zone--; this.startWave(S.zone); }
        return;
      }
      const hs = this.heroes();
      const auto = S.auto;
      // 이동
      let mv = 0;
      if (this.phase === 'run') { mv = 1; this.runT -= dt; if (this.runT <= 0) this.startWave(S.zone); }
      else if (auto) {
        const front = this.nearest(this.lx, 9999);
        const rg = hs[0].h.rg * 0.8;
        if (front && front.x - this.lx > rg) mv = 1;
      } else { mv = (inp.right ? 1 : 0) - (inp.left ? 1 : 0); }
      if (mv) this.lx += mv * 220 * dt;
      this.moving = !!mv;
      if (!auto && this.phase === 'fight') {
        if (inp.jump && this.ly === 0) this.vy = 560, this.ly = 0.01;
        if (inp.roll && this.rollT <= -0.3) this.rollT = 0.4;
      }
      if (this.phase === 'run') return;

      // 스폰
      if (this.spawned < this.need) {
        this.spawnT -= dt;
        if (this.spawnT <= 0 && this.alive().length < 5) {
          const boss = isBoss(this.zone), z = this.zone;
          const hp = mobHp(z) * (boss ? 10 : 1);
          this.mobs.push({ x: this.lx + 720, hp, max: hp, hit: mobHit(z) * (boss ? 2 : 1), spd: boss ? 45 : 55 + this.rnd() * 25,
            el: this.el, boss, cd: 1, slow: 0, stun: 0, flash: 0, dying: 0, v: Math.floor(this.rnd() * 3), w: this.rnd() * 6 });
          this.spawned++; this.spawnT = 0.9;
        }
      }
      // 적 이동·공격
      const sorted = this.mobs.filter(m => m.hp > 0).sort((a, b) => a.x - b.x);
      let front = this.lx + 150;
      for (const m of sorted) {
        m.stun = Math.max(0, m.stun - dt); m.slow = Math.max(0, m.slow - dt);
        const stop = front;
        if (m.stun <= 0) {
          if (m.x > stop) m.x = Math.max(stop, m.x - m.spd * (m.slow > 0 ? 0.4 : 1) * dt);
          else {
            m.cd -= dt;
            if (m.cd <= 0) {
              m.cd = m.boss ? 2.2 : 1.6; m.atkAnim = 0.25;
              if (this.rollT <= 0 && this.ly < 30) { this.hp -= m.hit; this.addText(this.lx, 130, '-' + fmt(m.hit), '#ff5a5a'); }
              else this.addText(this.lx, 130, '회피', '#9fe');
            }
          }
        }
        if (m.atkAnim) m.atkAnim = Math.max(0, m.atkAnim - dt);
        front = m.x + (m.boss ? 90 : 50);
      }
      for (const m of this.mobs) { if (m.flash > 0) m.flash -= dt; if (m.dying > 0) m.dying -= dt; }
      this.mobs = this.mobs.filter(m => m.hp > 0 || m.dying > 0);

      // 영웅 공격·스킬 (모션: 준비 → 타격 시점에 피해 → 마무리)
      hs.forEach((hero, i) => {
        const x = this.hx(i), manual = i === 0 && !auto, id = hero.id;
        this.cd[id] = (this.cd[id] || 0) - dt;
        this.skcd[id] = (this.skcd[id] || 0) - dt;
        let sw = this.swing[id];
        if (sw) {
          sw.t += dt;
          if (!sw.done && sw.t >= sw.hitAt) {
            sw.done = true;
            if (sw.type === 'sk') this.cast(i, hero);
            else {
              const tt = this.nearest(x, hero.h.rg);
              if (tt) {
                this.hit(tt, hero, hero.h.mult, hero.h.el, 'atk');
                this.effect({ k: 'orb', el: hero.h.el, x0: x + (hero.h.rg < 200 ? 30 : 70), x1: tt.x, dur: 0.18, mel: hero.h.rg < 200 });
              }
            }
          }
          if (sw.t >= sw.dur) this.swing[id] = sw = null;
        }
        if (sw) return;
        if (this.skcd[id] <= 0) {
          const want = !auto ? !!(inp.skill && inp.skill[i]) : (this.nearest(x, hero.h.sk.rg) && hero.h.sk.type !== 'heal') ||
            (hero.h.sk.type === 'heal' && (this.nearest(x, hero.h.sk.rg) || this.hp < this.maxHp * 0.6));
          if (want) { this.skcd[id] = hero.h.sk.cd; this.swing[id] = { type: 'sk', t: 0, hitAt: 0.28, dur: 0.7, done: false, tx: (this.nearest(x, hero.h.sk.rg) || { x: x + 200 }).x }; return; }
        }
        const t = this.nearest(x, hero.h.rg);
        if (this.cd[id] <= 0 && t && (!manual || inp.atk)) {
          this.cd[id] = hero.h.ai;
          this.swing[id] = { type: 'atk', t: 0, hitAt: 0.16, dur: 0.42, done: false, tx: t.x };
        }
      });

      // 팀 사망/웨이브 클리어
      if (this.hp <= 0) { this.phase = 'dead'; this.dead = 2.5; return; }
      if (this.killed >= this.need && this.spawned >= this.need) {
        if (!S.lock && S.zone < MAXZ) S.zone++;
        if (S.zone > S.best) S.best = S.zone;
        this.zone = S.zone; this.phase = 'run'; this.runT = 1.0; this.mobs = [];
      }
    }
  }

  root.Core = { K, MAXZ, fmt, EL, ELS, WEAK, HEROES, HERO, COST, newState, newHero, atkOf, hpOf, skMul, upgrade,
    stageOf, waveOf, isBoss, entryPower, mobHp, mobHit, goldPerMob, stageEl, teamStats, pull, Battle };
  if (typeof module !== 'undefined') module.exports = root.Core;
})(typeof window !== 'undefined' ? window : globalThis);
