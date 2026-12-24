// Flies full runs headless. usage: node test/bot.mjs [firstSeed] [lastSeed]
import '../js/sim.js';
const FS = globalThis.FS, a = +process.argv[2] || 1, z = +process.argv[3] || 4; let bad = 0;
for (let seed = a; seed <= z; seed++) {
  const s = new FS.Sim({ seed }), marks = []; let away = 0, jit = 0;
  while (!s.over && s.t < 900) {
    const p = s.p; let n = null, nd = 1e9;
    for (const f of s.foes) { if (f.kind === 'house') continue; const d = Math.hypot(f.x - p.x, f.y - p.y, f.z - p.z) * (f.kind === 'wyvern' || f.kind === 'ship' ? 3.5 : 1); if (d < nd) { nd = d; n = f; } }
    if (nd < 60 && away <= 0) away = 2.6; away -= 1 / 60; jit += (s.rng() - 0.5) * 0.003 - jit * 0.02;
    let ty = 0, tp = 0; if (n) { ty = Math.atan2(n.x - p.x, n.z - p.z); tp = Math.atan2(n.y - p.y - 6, Math.hypot(n.x - p.x, n.z - p.z)); } if (away > 0) { ty += 2.4; tp = 0.35; }
    const c = (v) => FS.clamp(v, -0.05, 0.05), risk = s.shots.some((q) => Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) < 32);
    s.step({ dx: c(FS.wrap(ty - p.ay)) + jit, dy: c(tp - p.ap), fire: nd < 420, special: nd < 300 && n.kind !== 'wyvern', fwd: nd > 170 || away > 0, breath: nd < 110, boost: nd > 500, roll: risk && s.rng() < 0.08, left: Math.sin(s.t) > 0.3, right: Math.sin(s.t) < -0.3, up: p.y < 70 }, 1 / 60);
    for (const e of s.ev) if (e.t === 'fort' || e.t === 'boss') marks.push(`${e.t}@${Math.round(s.t)}s`); s.ev.length = 0;
    if (![p.x, p.y, p.z, p.hp, p.yaw, p.pitch].every(Number.isFinite)) { console.log('NaN state'); bad++; break; }
  }
  if (!s.over) bad++;
  console.log(`seed ${seed}: ${s.over} t=${Math.round(s.t)}s hp=${Math.round(s.p.hp)} heads=${s.p.heads} kills=${s.kills} ${marks.join(' ')}`);
}
process.exit(bad ? 1 : 0);
