// Real-browser check: menu, flight, fireballs, growth, boss, end. Fails on any page or shader error.
// usage: PW=/path/to/playwright-core [CHROME=/path/to/chromium] node test/browser.mjs [outdir]
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)(process.env.PW || 'playwright-core');
const out = process.argv[2]; if (out) fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1440, height: 810 } }), errs = [];
p.on('pageerror', (e) => errs.push(e.stack)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
const shot = async (n) => { if (out) await p.screenshot({ path: `${out}/${n}.png` }); }, S = (f) => p.evaluate(f), wait = (t) => p.waitForTimeout(t);
try {
  await p.goto('file://' + fileURLToPath(new URL('../index.html', import.meta.url))); await wait(1500); await shot('1-menu');
  console.log('gpu:', await S(() => { const g = FS.debug.gl.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); return x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : '?'; }));
  await p.click('#play'); await wait(500); assert.equal(await S(() => FS.debug.state), 'play'); await S(() => { FS.debug.sim.p.inv = 1e9; }); const a = await S(() => [FS.debug.sim.p.x, FS.debug.sim.p.z]); await wait(900); const c = await S(() => [FS.debug.sim.p.x, FS.debug.sim.p.z]); assert(Math.hypot(a[0] - c[0], a[1] - c[1]) < 0.5, 'hovers with no input'); await shot('2-hover');
  // a locked pointer sends mouse events to the locked canvas, so click there and not through the HUD
  const at = (type, button) => p.evaluate(([t, b]) => FS.debug.cv.dispatchEvent(new MouseEvent(t, { button: b, bubbles: true })), [type, button]);
  await at('mousedown', 0); await at('mouseup', 0); await wait(120); assert(await S(() => FS.debug.sim.balls.length) > 0, 'a click on the locked canvas fires'); console.log('pointer lock in this browser:', await S(() => !!document.pointerLockElement));
  const y0 = await S(() => FS.debug.sim.p.ay); await p.mouse.move(700, 400); await p.mouse.move(800, 400); await wait(150); assert(await S(() => FS.debug.sim.p.ay) < y0 - 0.05, 'mouse right looks right');
  await S(() => { const q = FS.debug.sim.p; q.z = -1130; q.x = 0; q.y = 95; q.ay = q.yaw = 0; q.ap = -0.12; }); await p.keyboard.down('w'); await wait(700); assert(await S(() => FS.debug.sim.p.speed) > 25, 'W flies'); await at('mousedown', 0); await wait(500); await shot('3-fireballs'); await at('mouseup', 0); await p.keyboard.up('w');
  await S(() => { const q = FS.debug.sim.p; q.z = -1010; q.x = 0; q.y = 95; q.vx = q.vy = q.vz = 0; q.ay = q.yaw = 0; q.ap = -0.2; q.breath = 1; }); await at('mousedown', 2); await wait(1300); assert(await S(() => FS.debug.sim.p.breathing), 'fire breath'); await shot('4-breath'); await at('mouseup', 2);
  await S(() => { const s = FS.debug.sim, q = s.p; for (const f of s.foes.slice()) if (f.fort === 0 && f.kind !== 'house') s.hurt(f, 1e5); q.x = -330; q.z = -900; q.y = 60; q.ay = q.yaw = 0.3; q.ap = 0.05; }); await wait(2500); assert.equal(await S(() => FS.debug.sim.p.heads), 2, 'a fort grows a head'); await shot('5-two-heads');
  await S(() => FS.debug.start(3)); await S(() => { const q = FS.debug.sim.p; q.inv = 1e9; q.x = 40; q.z = -1100; q.y = 85; q.ay = q.yaw = 1.2; q.ap = -0.5; }); await at('mousedown', 2); await wait(1500); await shot('4b-breath3'); await at('mouseup', 2); await S(() => { const s = FS.debug.sim, q = s.p; q.inv = 1e9; q.x = 700; q.z = -330; q.y = 120; q.ay = q.yaw = 0.55; q.ap = -0.08; for (let i = 0; i < 3; i++) s.add('wyvern', q.x + 40 + i * 30, 130 + i * 9, q.z + 130 + i * 20, { yaw: 3 }); }); await wait(500); await shot('6-three-heads'); await p.keyboard.press('q'); await wait(700); assert(await S(() => FS.debug.sim.p.beam) > 0, 'judgement'); await shot('7-judge');
  await wait(2500); await S(() => { const q = FS.debug.sim.p; q.x = -150; q.z = -1150; q.y = 14; q.ay = q.yaw = 0.5; q.ap = 0; }); await p.keyboard.down('w'); await p.keyboard.down('Shift'); await wait(1100); await shot('8-skim'); await p.keyboard.up('w'); await p.keyboard.up('Shift');
  await S(() => { const s = FS.debug.sim, q = s.p; q.x = 0; q.z = 640; q.y = 150; q.ay = 0.5; q.yaw = 3.4; q.ap = -0.15; }); await wait(900); await shot('8b-front');
  await S(() => { const s = FS.debug.sim, q = s.p; for (const f of s.foes.slice()) if (f.kind === 'keep' || f.kind === 'tower') s.hurt(f, 1e6); q.x = 0; q.z = -420; q.y = 230; q.ay = q.yaw = 0; q.ap = 0; s.bossT = 0.1; }); await wait(5500); assert(await S(() => !!FS.debug.sim.boss), 'boss arrives');
  await S(() => { const s = FS.debug.sim, q = s.p, k = s.boss; q.ay = q.yaw = Math.atan2(k.x - q.x, k.z - q.z); q.ap = Math.atan2(k.y - q.y, Math.hypot(k.x - q.x, k.z - q.z)); }); await wait(200); await shot('9-boss');
  const fps = await S(async () => { let n = 0; const t = performance.now(); while (performance.now() - t < 2000) { await new Promise(requestAnimationFrame); n++; } return n / 2; }); console.log('fps in boss fight:', fps.toFixed(0), 'pixel ratio', await S(() => FS.debug.ratio), 'calls', await S(() => FS.debug.info.calls), 'tris', await S(() => FS.debug.info.triangles));
  await S(() => { const s = FS.debug.sim; s.boss.enter = 0; s.hurt(s.boss, 1e6); }); await p.waitForSelector('#end:not([hidden])', { timeout: 8000 }); await shot('A-end');
} catch (e) { errs.push(e.stack); await shot('fail'); }
await b.close(); console.log(errs.length ? errs.slice(0, 6).join('\n') : 'browser ok'); process.exit(errs.length ? 1 : 0);
