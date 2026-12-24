// Flight feel, as rules: hover, glide to a stop, quick click, breath. usage: node test/flight.mjs
import assert from 'node:assert';
import '../js/sim.js';
const FS = globalThis.FS, run = (s, q, t) => { for (let i = 0; i < t * 60; i++) s.step(q, 1 / 60); };
let s = new FS.Sim({ seed: 1 }), p = s.p; s.spawnT = 1e9; const x = p.x, y = p.y, z = p.z;
run(s, {}, 5); assert(Math.hypot(p.x - x, p.y - y, p.z - z) < 0.5, 'no input: stays in place'); assert(p.hov > 0.95);
run(s, { dx: 0.02 }, 1); assert(Math.hypot(p.x - x, p.z - z) < 0.5 && Math.abs(p.yaw) < 0.01, 'camera orbits without turning the dragon');
p.ay = 0; run(s, { fwd: 1 }, 3); assert(p.speed > 42 && p.hov < 0.1, 'W flies'); const v = p.speed; run(s, { fwd: 1, boost: 1 }, 2); assert(p.speed > v + 35, 'Shift boosts');
run(s, {}, 4); assert(p.speed < 1 && p.hov > 0.9, 'release: glides to a hover'); const h = p.y; run(s, { up: 1 }, 1.5); assert(p.y > h + 20, 'Space climbs'); const h2 = p.y; run(s, { down: 1 }, 1); assert(p.y < h2 - 5, 'C descends');
s = new FS.Sim({ seed: 1 }); p = s.p; s.spawnT = 1e9; p.ay = 2.8; s.step({ tap: 1 }, 1 / 60); run(s, {}, 0.7); assert(s.balls.length > 0, 'a single quick click fires, even facing away');
s = new FS.Sim({ seed: 1 }); p = s.p; s.spawnT = 1e9; const w = s.add('wyvern', p.x, p.y + 4, p.z + 70); w.cd = 99; const hp = w.hp; s.step({ breath: 1 }, 1 / 60); run(s, { breath: 1 }, 0.3); assert(w.hp < hp && w.burn > 0, 'breath burns');
console.log('flight ok');
