// 화면 없이 빠르게 돌려 진행 속도를 재는 시뮬레이션: node game/sim.js [게임시간(시간)] [시드]
const C = require('./core.js');
const hours = +process.argv[2] || 2;
let seed = +process.argv[3] || 1;
const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
const S = C.newState();
for (let i = 0; i < 2; i++) C.pull(S, rnd); S.gems -= 200; // 시작 보석 3회 중 2회 사용
let B = new C.Battle(S, rnd);
const dt = 0.1; let t = 0, nextRep = 600, lastZone = 1;
function spend() {
  // 가장 싼 업그레이드를 계속 산다(탐욕)
  for (let n = 0; n < 50; n++) {
    let best = null, bc = Infinity;
    for (const id of S.party) for (const k of ['lv', 'w', 'a', 's']) {
      if (k === 's') continue;
      const c = C.COST[k](S.heroes[id]); if (c < bc) { bc = c; best = [id, k]; }
    }
    if (!best || S.gold < bc) return; C.upgrade(S, best[0], best[1]);
  }
}
while (t < hours * 3600) {
  B.step(dt); t += dt;
  if (Math.floor(t * 10) % 10 === 0) { spend(); }
  if (S.gems >= 100 && S.party.length < 3) { C.pull(S, rnd); S.gems -= 100; }
  if (t >= nextRep) { const ts = C.teamStats(S);
    console.log(`${(t / 3600).toFixed(2)}h  구역 ${C.stageOf(S.zone)}-${C.waveOf(S.zone)} (z${S.zone})  최고 ${S.best}  전투력 ${C.fmt(ts.power)}  입장 ${C.fmt(C.entryPower(S.zone))}  골드 ${C.fmt(S.gold)}  파티 ${S.party.join(',')}`);
    nextRep += 600; }
}
