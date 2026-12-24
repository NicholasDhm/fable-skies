(function () {
  const FS = globalThis.FS ||= {}, TAU = Math.PI * 2;
  const clamp = FS.clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = FS.wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  FS.dir = (yaw, pitch) => { const c = Math.cos(pitch); return { x: Math.sin(yaw) * c, y: Math.sin(pitch), z: Math.cos(yaw) * c }; };

  const hash = (x, z) => { let h = Math.imul(x, 374761393) + Math.imul(z, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function noise(x, z) { const i = Math.floor(x), j = Math.floor(z), u = sm(x - i), v = sm(z - j), a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  const fbm = FS.fbm = (x, z) => noise(x, z) * 0.55 + noise(x * 2.1 + 7, z * 2.1) * 0.28 + noise(x * 4.3, z * 4.3 + 3) * 0.17;

  FS.FORTS = [
    { x: 0, z: -880, name: 'Forte da Maré' }, { x: 900, z: -60, name: 'Forte do Pinhal' },
    { x: 60, z: 900, name: 'Forte Branco' }, { x: -900, z: 40, name: 'Forte de Cobre' }
  ];
  const ISL = FS.FORTS.map((f, i) => ({ x: f.x, z: f.z, r: 350 + i * 12, h: [95, 125, 170, 135][i] })).concat([
    { x: 560, z: -640, r: 190, h: 120 }, { x: -600, z: -620, r: 210, h: 150 }, { x: -560, z: 620, r: 200, h: 130 }, { x: 610, z: 600, r: 200, h: 150 },
    { x: 1350, z: 500, r: 170, h: 120 }, { x: -1330, z: -430, r: 180, h: 130 }, { x: 420, z: 1420, r: 170, h: 110 }, { x: -380, z: -1400, r: 130, h: 80 }
  ]);
  function raw(x, z) {
    let y = -26; const n = fbm(x / 95, z / 95), m = fbm(x / 34 + 9, z / 34);
    for (const o of ISL) { const d = Math.hypot(x - o.x, z - o.z) + (n - 0.5) * 130, t = 1 - d / o.r; if (t > 0) y += o.h * sm(t * 1.15) * (0.3 + n * 0.95) + 24 * sm(t * 4) + (m - 0.5) * 26 * sm(t * 2); }
    const d = Math.hypot(x, z) + (n - 0.5) * 50, t = 1 - d / 430;
    if (t > 0) y += 330 * Math.pow(Math.min(t, 0.86), 1.55) + 18 * sm(t * 5) + (m - 0.5) * 30 * sm(t * 3) * (1 - sm((t - 0.7) * 5)) - (t > 0.86 ? (t - 0.86) * 520 : 0);
    return y;
  }
  for (const f of FS.FORTS) f.y = Math.max(16, raw(f.x, f.z) * 0.6);
  FS.height = function (x, z) {
    let y = raw(x, z);
    for (const f of FS.FORTS) { const d = Math.hypot(x - f.x, z - f.z); if (d < 165) y += (f.y - y) * (1 - sm((d - 85) / 80)); }
    return y;
  };
  FS.CAM = { back: 31, up: 9.5 };
  FS.BREATH = 135; const R0 = 1750, CEIL = 460;

  FS.Sim = class {
    constructor(o) {
      o = o || {}; this.seed = o.seed || 1; this.t = 0; this.ev = []; this.foes = []; this.balls = []; this.shots = []; this.id = 1; this.over = null; this.kills = 0; this.spawnT = 7; this.bossT = 0; this.boss = null; this.down = 0; this.lock = null;
      this.p = { x: 0, y: 95, z: -1330, yaw: 0, pitch: 0, roll: 0, ay: 0, ap: 0, speed: 0, vx: 0, vy: 0, vz: 0, hp: 100, maxHp: 100, heads: o.heads || 1, breath: 1, blown: false, stam: 1, cd: 0, charge: 0, juizo: o.heads === 3 ? 100 : 0, beam: 0, beamT: 0, rollT: 0, rollCd: 0, rollDir: 1, inv: 2, since: 9, fireT: 0, boost: false, cb: 31, cu: 16.5, grow: 0, hov: 1, turn: 0, attack: 0, dx: 0, dy: 0, dz: 0, breathing: false, brT: 0, latch: 0 };
      FS.FORTS.forEach((f, i) => {
        this.add('keep', f.x, f.y, f.z, { fort: i });
        for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + TAU / 8; this.add('tower', f.x + Math.cos(a) * 58, f.y, f.z + Math.sin(a) * 58, { fort: i }); }
        for (let k = 0; k < 8; k++) { const a = k * TAU / 8 + 0.2, d = k % 2 ? 34 : 88; this.add('house', f.x + Math.cos(a) * d, FS.height(f.x + Math.cos(a) * d, f.z + Math.sin(a) * d), f.z + Math.sin(a) * d, { fort: i, yaw: a }); }
        if (i) this.add('ship', f.x + 130, f.y + 105, f.z, { fort: i, ph: i });
      });
    }
    rng() { this.seed = (this.seed + 0x6D2B79F5) | 0; let t = Math.imul(this.seed ^ (this.seed >>> 15), 1 | this.seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
    r(a, b) { return a + this.rng() * (b - a); }
    e(t, o) { this.ev.push(Object.assign({ t }, o)); }
    add(kind, x, y, z, o) {
      const T = { keep: [600, 17, 16], tower: [150, 10, 16], house: [28, 8, 4], ship: [300, 17, 0], wyvern: [42, 6.5, 0], boss: [12500, 17, 0] }[kind];
      const f = Object.assign({ id: this.id++, kind, x, y: y + T[2], z, base: y, hp: T[0], maxHp: T[0], r: T[1], cd: this.r(1, 3), t: this.r(0, 9), yaw: 0, pitch: 0, roll: 0, vx: 0, vy: 0, vz: 0, flash: 0, fort: -1 }, o); this.foes.push(f); return f;
    }
    alive(i) { return this.foes.filter((f) => !f.dead && f.fort === i && (f.kind === 'keep' || f.kind === 'tower')).length; }

    aim() {
      const p = this.p, d = FS.dir(p.ay, p.ap), ox = p.x - d.x * p.cb, oy = p.y - d.y * p.cb + p.cu, oz = p.z - d.z * p.cb;
      let best = null, bs = 0.13;
      for (const f of this.foes) {
        if (f.enter > 0) continue; const x = f.x - ox, y = f.y - oy, z = f.z - oz, l = Math.hypot(x, y, z); if (l > 560) continue;
        const a = Math.acos(clamp((x * d.x + y * d.y + z * d.z) / l, -1, 1)) - f.r / l * 0.8, s = Math.max(0, a) + (f.kind === 'house' ? 0.05 : 0) + l * 0.00005; if (s < bs) { bs = s; best = f; }
      }
      this.lock = best; if (best) return { x: best.x, y: best.y, z: best.z, f: best };
      for (let s = 40; s < 900; s += 12) { const x = ox + d.x * s, y = oy + d.y * s, z = oz + d.z * s; if (y < Math.max(0, FS.height(x, z))) return { x, y, z }; }
      return { x: ox + d.x * 700, y: oy + d.y * 700, z: oz + d.z * 700 };
    }
    mouth(i) {
      const p = this.p, k = i - (p.heads - 1) / 2, d = FS.dir(p.yaw, p.pitch), rx = -Math.cos(p.yaw), rz = Math.sin(p.yaw);
      const f = 13 - p.hov * 3; return { x: p.x + d.x * f + rx * k * 4.4, y: p.y + d.y * f + 2 + p.hov * 6, z: p.z + d.z * f + rz * k * 4.4 };
    }

    step(q, dt) {
      if (this.over) { return; }
      this.t += dt; const p = this.p;
      this.player(q, dt); this.stepBalls(dt); this.stepFoes(dt); this.stepShots(dt); this.director(dt);
      this.foes = this.foes.filter((f) => !f.dead); if (p.grow > 0) p.grow -= dt;
    }
    player(q, dt) {
      const p = this.p; p.inv -= dt; p.since += dt; p.cd -= dt; p.rollCd -= dt; p.fireT -= dt;
      p.ay = wrap(p.ay + (q.dx || 0)); p.ap = clamp(p.ap + (q.dy || 0), -1.3, 1.25);
      const fw = (q.fwd ? 1 : 0) - (q.back ? 1 : 0), st = (q.right ? 1 : 0) - (q.left ? 1 : 0), up = (q.up ? 1 : 0) - (q.down ? 1 : 0), cd = FS.dir(p.ay, fw > 0 ? p.ap : 0), rx = -Math.cos(p.ay), rz = Math.sin(p.ay);
      let wx = cd.x * fw + rx * st, wy = cd.y * fw, wz = cd.z * fw + rz * st; const wl = Math.hypot(wx, wy, wz); if (wl > 1) { wx /= wl; wy /= wl; wz /= wl; }
      const moving = wl > 0.1; p.attack -= dt; if (q.fire || q.breath || q.charge || p.beam > 0) p.attack = 0.7;
      p.boost = !!q.boost && moving && p.stam > 0 && !(p.tired > 0); p.tired -= dt;
      if (p.boost) { p.stam -= dt / 5; if (p.stam <= 0) p.tired = 1.2; } else p.stam = Math.min(1, p.stam + dt / 5);
      const top = (p.boost ? 98 : 48) - wy * 22;
      if (q.roll && p.rollCd <= 0) { p.rollT = 0.5; p.rollCd = 1.2; p.rollDir = st < 0 ? -1 : 1; const l = Math.hypot(wx, wy, wz); p.dx = l > 0.1 ? wx / l : rx; p.dy = l > 0.1 ? wy / l : 0; p.dz = l > 0.1 ? wz / l : rz; p.inv = Math.max(p.inv, 0.6); this.e('roll', {}); }
      let tx = wx * top, ty = wy * top + up * 28, tz = wz * top, k = moving || up ? (p.boost ? 2.3 : 2) : 1.7;
      if (p.rollT > 0) { p.rollT -= dt; tx = p.dx * 105; ty = p.dy * 105; tz = p.dz * 105; k = 9; }
      const far = Math.hypot(p.x, p.z); if (far > R0) { const o = Math.min(1, (far - R0) / 120) * 130; tx -= p.x / far * o; tz -= p.z / far * o; if (!this.warned) { this.warned = true; this.e('edge', {}); } } else if (far < R0 - 100) this.warned = false;
      k = 1 - Math.exp(-k * dt); p.vx += (tx - p.vx) * k; p.vy += (ty - p.vy) * (up && !moving ? 1 - Math.exp(-4 * dt) : k); p.vz += (tz - p.vz) * k;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const hs = Math.hypot(p.vx, p.vz); p.speed = Math.hypot(hs, p.vy);
      const ey = p.attack > 0 ? wrap(p.ay - p.yaw) : Math.hypot(wx, wz) > 0.1 ? wrap(Math.atan2(wx, wz) - p.yaw) : 0, tr = p.attack > 0 ? 5.5 : 3;
      const yr = clamp(ey * 5, -tr, tr); p.turn += (yr - p.turn) * Math.min(1, dt * 8); p.yaw = wrap(p.yaw + p.turn * dt);
      p.hov += (1 - sm(hs / 34) - p.hov) * Math.min(1, dt * 4);
      const vp = Math.atan2(p.vy, Math.max(hs, 1)) * (1 - p.hov); p.pitch += (vp + (p.attack > 0 ? p.hov * p.ap * 0.5 : 0) - p.pitch) * Math.min(1, dt * 5);
      const side = (p.vx * -Math.cos(p.yaw) + p.vz * Math.sin(p.yaw)) / 70; p.roll += (clamp(-p.turn * 0.42 * (1 - p.hov * 0.7) + side * 0.6, -1.1, 1.1) - p.roll) * Math.min(1, dt * 5);
      const g = Math.max(0, FS.height(p.x, p.z), FS.height(p.x + p.vx * 0.25, p.z + p.vz * 0.25)) + 6 + p.hov * 3;
      if (p.y < g) { p.y += (g - p.y) * Math.min(1, dt * 12); if (p.y < g - 7) p.y = g - 7; if (p.vy < 0) p.vy = 0; } if (p.y > CEIL) { p.y = CEIL; p.vy = Math.min(0, p.vy); }
      const C = FS.CAM, ce = Math.min(1, dt * 2.5), hot = p.beam > 0 || p.breathing; p.cb += (C.back + (p.boost ? 11 : 0) + (1 - p.hov) * 3 + (hot ? 4 : 0) - p.cb) * ce; p.cu += (C.up + p.hov * 7 + (hot ? 3 : 0) - p.cu) * ce;
      if (p.since > 6) p.hp = Math.min(p.maxHp, p.hp + 3 * dt);

      const A = this.aim(); this.aimAt = A;
      if (q.special && p.juizo >= 100 && p.beam <= 0) { p.beam = 3.2; p.juizo = 0; p.charge = 0; this.e('judge', {}); }
      if (p.beam > 0) { p.beam -= dt; p.beamT -= dt; p.fireT = 0.2; if (p.beamT <= 0) { p.beamT = 0.1; this.beams(A); } return; }
      const aligned = Math.abs(wrap(p.ay - p.yaw)) < 1; p.latch = q.tap ? 0.6 : p.latch - dt; let using = false; p.breathing = false;
      if (q.charge && !p.blown) { if (p.charge === 0) this.e('charge', {}); p.charge = Math.min(1, p.charge + dt / 1.1); using = true; }
      else if (p.charge > 0) {
        if (p.charge > 0.25) { const c = p.charge; this.fire(A, true, c); p.breath = Math.max(0, p.breath - 0.3 * c); p.cd = 0.3; } p.charge = 0;
      } else if (q.breath && !p.blown) {
        using = true; if (aligned) { p.breathing = true; p.fireT = 0.2; p.breath -= dt * 0.2; p.brT -= dt; if (p.brT <= 0) { p.brT = 0.1; this.flames(A); } }
      } else if ((q.fire || p.latch > 0) && !p.blown) {
        using = true; p.attack = 0.7; if (p.cd <= 0 && aligned) { p.latch = 0; p.cd = 0.24; p.breath -= 0.042; this.fire(A, false, 0); }
      }
      if (p.breath <= 0) { p.breath = 0; p.blown = true; } if (!using) { p.breath = Math.min(1, p.breath + dt * 0.45); if (p.breath > 0.3) p.blown = false; }
    }
    fire(A, big, c) {
      const p = this.p, n = big ? 1 : p.heads; p.fireT = 0.22;
      for (let i = 0; i < n; i++) {
        const m = this.mouth(big ? (p.heads - 1) / 2 : i), v = big ? 170 : 225; let tx = A.x, ty = A.y, tz = A.z;
        const l0 = Math.hypot(tx - m.x, ty - m.y, tz - m.z); if (A.f) { tx += A.f.vx * l0 / v; ty += A.f.vy * l0 / v; tz += A.f.vz * l0 / v; }
        const l = Math.hypot(tx - m.x, ty - m.y, tz - m.z) || 1, vx = (tx - m.x) / l * v, vy = (ty - m.y) / l * v, vz = (tz - m.z) / l * v;
        this.balls.push({ id: this.id++, x: m.x, y: m.y, z: m.z, vx, vy, vz, r: big ? 2 + c * 3.2 : 1.35, dmg: big ? 60 + 200 * c * (0.7 + p.heads * 0.3) : 21, splash: big ? 20 + 32 * c : 11, life: 4, big, tg: A.f || null });
      }
      this.e('fire', { big });
    }
    flames(A) {
      const p = this.p, m = this.mouth((p.heads - 1) / 2), l = Math.hypot(A.x - m.x, A.y - m.y, A.z - m.z) || 1, d = { x: (A.x - m.x) / l, y: (A.y - m.y) / l, z: (A.z - m.z) / l }, R = FS.BREATH;
      for (const f of this.foes) { const x = f.x - m.x, y = f.y - m.y, z = f.z - m.z, L = Math.hypot(x, y, z) || 1; if (L - f.r > R || f.dead) continue; const u = x * d.x + y * d.y + z * d.z; if (u < -f.r) continue; if (Math.hypot(x - d.x * u, y - d.y * u, z - d.z * u) < f.r + 4 + Math.max(0, u) * 0.13) { this.hurt(f, 6 + 4.5 * p.heads); f.burn = 3; } }
      for (let s = 8; s < R; s += 5) { const x = m.x + d.x * s, y = m.y + d.y * s, z = m.z + d.z * s, g = FS.height(x, z); if (y < Math.max(0, g)) { this.e(g > 0 ? 'scorch' : 'steam', { x, y: Math.max(0, g), z, r: 5 + s * 0.07 }); break; } }
    }
    beams(A) {
      const p = this.p, hits = new Map();
      for (let i = 0; i < p.heads; i++) {
        const m = this.mouth(i), l = Math.hypot(A.x - m.x, A.y - m.y, A.z - m.z) || 1, d = { x: (A.x - m.x) / l, y: (A.y - m.y) / l, z: (A.z - m.z) / l };
        for (const f of this.foes) { const u = clamp((f.x - m.x) * d.x + (f.y - m.y) * d.y + (f.z - m.z) * d.z, 0, l + 20); if (Math.hypot(m.x + d.x * u - f.x, m.y + d.y * u - f.y, m.z + d.z * u - f.z) < f.r + 6) hits.set(f, (hits.get(f) || 0) + 22); }
      }
      for (const [f, d] of hits) this.hurt(f, d); if (!A.f) this.splash(A.x, A.y, A.z, 22, 18); this.e('beamhit', { x: A.x, y: A.y, z: A.z });
    }
    stepBalls(dt) {
      for (const b of this.balls) {
        b.life -= dt;
        if (b.tg && !b.tg.dead) { const f = b.tg, v = Math.hypot(b.vx, b.vy, b.vz), l = Math.hypot(f.x - b.x, f.y - b.y, f.z - b.z) || 1, k = Math.min(1, dt * 3.2), x = b.vx + ((f.x - b.x) / l * v - b.vx) * k, y = b.vy + ((f.y - b.y) / l * v - b.vy) * k, z = b.vz + ((f.z - b.z) / l * v - b.vz) * k, n = Math.hypot(x, y, z) || 1; b.vx = x / n * v; b.vy = y / n * v; b.vz = z / n * v; }
        b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
        let hit = null; for (const f of this.foes) if (!f.dead && Math.hypot(f.x - b.x, f.y - b.y, f.z - b.z) < f.r + b.r + 1) { hit = f; break; }
        const g = FS.height(b.x, b.z), sea = b.y < 0;
        if (hit || sea || b.y < g) { b.life = 0; if (hit) this.hurt(hit, b.dmg); this.splash(b.x, b.y, b.z, b.splash, b.dmg * 0.6, hit); this.e('boom', { x: b.x, y: Math.max(b.y, sea ? 0 : g), z: b.z, r: b.splash, big: b.big, water: sea && !hit && g < 0, foe: !!hit }); }
      }
      this.balls = this.balls.filter((b) => b.life > 0);
    }
    splash(x, y, z, r, dmg, skip) { for (const f of this.foes) if (f !== skip && !f.dead && Math.hypot(f.x - x, f.y - y, f.z - z) < r + f.r) this.hurt(f, dmg); }
    hurt(f, dmg) {
      if (f.dead || f.enter > 0) return; if (f.kind === 'keep' || f.kind === 'tower') dmg /= 1 + 0.3 * this.down; f.hp -= dmg; f.flash = 0.1; if (f.hp > 0) return;
      f.dead = true; this.kills++; const p = this.p, w = { keep: 10, tower: 6, house: 2, ship: 12, wyvern: 5, boss: 0 }[f.kind];
      p.hp = Math.min(p.maxHp, p.hp + w * 1.2); p.juizo = Math.min(100, p.juizo + w * 1.7); this.e('kill', { x: f.x, y: f.y, z: f.z, kind: f.kind, id: f.id, r: f.r });
      if (f.kind === 'boss') { this.boss = null; this.shots.length = 0; this.over = 'win'; return; }
      if ((f.kind === 'keep' || f.kind === 'tower') && this.alive(f.fort) === 0) {
        this.down++; let grew = false; if (p.heads < 3) { p.heads++; grew = true; p.grow = 1.5; } p.maxHp += 20; p.hp = p.maxHp; p.breath = 1; this.e('fort', { i: f.fort, grew, left: 4 - this.down });
        if (this.down === 4) { this.bossT = 6; this.e('omen', {}); }
      }
    }
    damage(d) { const p = this.p; if (p.inv > 0 || this.over) return false; p.hp -= d; p.inv = 0.3; p.since = 0; this.e('hurt', { d }); if (p.hp <= 0) { p.hp = 0; this.over = 'dead'; this.e('dead', { x: p.x, y: p.y, z: p.z }); } return true; }
    shoot(f, v, o) {
      const p = this.p, sx = o.x ?? f.x, sy = o.y ?? f.y, sz = o.z ?? f.z, l = Math.hypot(p.x - sx, p.y - sy, p.z - sz), k = (o.lead ?? 0.8) * l / v, j = o.j ?? 6, x = p.x + p.vx * k + this.r(-j, j) - sx, y = p.y + p.vy * k + this.r(-j, j) - sy, z = p.z + p.vz * k + this.r(-j, j) - sz, n = Math.hypot(x, y, z) || 1, a = o.fan || 0, c = Math.cos(a), s = Math.sin(a);
      this.shots.push({ id: this.id++, x: sx, y: sy, z: sz, vx: (x * c + z * s) / n * v, vy: y / n * v, vz: (z * c - x * s) / n * v, r: o.r || 1.6, dmg: o.dmg, home: o.home || 0, kind: o.kind, life: o.life || 5 });
    }
    stepShots(dt) {
      const p = this.p;
      for (const s of this.shots) {
        s.life -= dt; if (s.home > 0) { const v = Math.hypot(s.vx, s.vy, s.vz), l = Math.hypot(p.x - s.x, p.y - s.y, p.z - s.z) || 1, k = s.home * dt; s.vx += ((p.x - s.x) / l * v - s.vx) * k; s.vy += ((p.y - s.y) / l * v - s.vy) * k; s.vz += ((p.z - s.z) / l * v - s.vz) * k; }
        s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
        if (Math.hypot(s.x - p.x, s.y - p.y, s.z - p.z) < s.r + 3.6) { if (this.damage(s.dmg)) { s.life = 0; this.e('boom', { x: s.x, y: s.y, z: s.z, r: 6, foe: true }); } } else if (s.y < Math.max(0, FS.height(s.x, s.z))) s.life = 0;
      }
      this.shots = this.shots.filter((s) => s.life > 0);
    }
    fly(f, tx, ty, tz, sp, rate, dt) {
      const x = tx - f.x, y = ty - f.y, z = tz - f.z, ey = wrap(Math.atan2(x, z) - f.yaw), tp = Math.atan2(y, Math.hypot(x, z));
      f.yaw = wrap(f.yaw + clamp(ey * 3, -rate, rate) * dt); f.pitch += clamp((clamp(tp, -0.9, 0.9) - f.pitch) * 3, -rate, rate) * dt; f.roll += (clamp(-ey * 1.4, -1.1, 1.1) - f.roll) * Math.min(1, dt * 4);
      const d = FS.dir(f.yaw, f.pitch); f.vx = d.x * sp; f.vy = d.y * sp; f.vz = d.z * sp; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt;
      const g = Math.max(0, FS.height(f.x, f.z)) + f.r + 4; if (f.y < g) { f.y = g; f.pitch = Math.max(f.pitch, 0.25); } return ey;
    }
    stepFoes(dt) {
      const p = this.p;
      for (const f of this.foes) {
        if (f.dead) continue; f.t += dt; f.flash -= dt; f.cd -= dt; if (f.burn > 0) { f.burn -= dt; this.hurt(f, 12 * dt); if (f.dead) continue; } const dx = p.x - f.x, dy = p.y - f.y, dz = p.z - f.z, d = Math.hypot(dx, dy, dz) || 1;
        if (f.kind === 'tower' || f.kind === 'keep') {
          f.yaw = Math.atan2(dx, dz); const R = f.kind === 'keep' ? 330 : 380;
          if (d < R && f.cd <= 0) { f.cd = this.r(2.1, 3.4) - this.down * 0.15; const y = f.y + (f.kind === 'keep' ? 14 : 13); if (f.kind === 'keep') for (const a of [-0.1, 0.1]) this.shoot(f, 105, { y, kind: 'orb', dmg: 9, fan: a, r: 2.2 }); else this.shoot(f, 150, { y, kind: 'bolt', dmg: 8 }); this.e('shot', { x: f.x, y, z: f.z }); }
        } else if (f.kind === 'ship') {
          const F = FS.FORTS[f.fort], a = f.ph + f.t * 0.07, x = F.x + Math.cos(a) * 170, z = F.z + Math.sin(a) * 170, y = f.base + Math.sin(f.t * 0.5) * 6; f.vx = (x - f.x) / dt; f.vz = (z - f.z) / dt; if (Math.hypot(f.vx, f.vz) > 60) f.vx = f.vz = 0; f.x = x; f.y = y; f.z = z; f.yaw = -a;
          if (d < 400 && f.cd <= 0) { f.cd = 3.6; for (const s of [-0.09, 0, 0.09]) this.shoot(f, 110, { y: f.y - 10, kind: 'orb', dmg: 8, fan: s, r: 2 }); this.e('shot', { x: f.x, y: f.y, z: f.z }); }
        } else if (f.kind === 'wyvern') {
          f.away = (f.away || 0) - dt; if (d < 45 && f.away <= 0) { f.away = this.r(2, 3.5); f.ox = this.r(-1, 1); }
          let ey; if (f.away > 0) ey = this.fly(f, f.x - dx + f.ox * 200, p.y + 40 + f.ox * 30, f.z - dz + f.ox * 200, 44, 1.5, dt); else ey = this.fly(f, p.x + Math.sin(f.t + f.id) * 14, p.y + Math.cos(f.t * 0.8 + f.id) * 10, p.z, d > 300 ? 72 : 46, 1.35, dt);
          if (f.away <= 0 && Math.abs(ey) < 0.35 && d < 260 && f.cd <= 0) { f.cd = this.r(2, 3.2); this.shoot(f, 115, { kind: 'orb', dmg: 7, r: 1.7, j: 9 }); f.fireT = 0.4; this.e('shot', { x: f.x, y: f.y, z: f.z }); } f.fireT = (f.fireT || 0) - dt;
        } else if (f.kind === 'boss') this.stepBoss(f, dt, d);
      }
    }
    stepBoss(b, dt, d) {
      const p = this.p, rage = b.hp < b.maxHp * 0.5; b.fireT = (b.fireT || 0) - dt; b.mt -= dt;
      if (b.enter > 0) { b.enter -= dt; b.y += 62 * dt; b.yaw = Math.atan2(p.x - b.x, p.z - b.z); b.pitch = 0.9 * Math.min(1, b.enter); return; }
      if (b.mode === 'ram') {
        if (b.mt > 1.6) { this.fly(b, p.x, p.y, p.z, 12, 2.4, dt); return; }
        this.fly(b, p.x + p.vx * 0.4, p.y + p.vy * 0.4, p.z + p.vz * 0.4, 128, 0.75, dt); if (d < b.r + 5 && !b.did) b.did = this.damage(26); if (b.mt <= 0) { b.mode = 'roam'; b.mt = 2.5; } return;
      }
      const a = b.t * 0.35, R = 135; this.fly(b, p.x + Math.sin(a) * R + p.vx, p.y + 18 + Math.sin(b.t * 0.7) * 25, p.z + Math.cos(a) * R + p.vz, d > 420 ? 120 : rage ? 62 : 52, 1.3, dt);
      const m = { x: b.x + Math.sin(b.yaw) * 22, y: b.y + 4, z: b.z + Math.cos(b.yaw) * 22 };
      if (b.mode === 'stream') { if (b.cd <= 0) { b.cd = 0.13; b.fireT = 0.3; this.shoot(b, 150, Object.assign({ kind: 'dark', dmg: 7, r: 2.2, j: 9, lead: 0.7 }, m)); this.e('shot', m); } if (b.mt <= 0) { b.mode = 'roam'; b.mt = rage ? 1.3 : 2.2; } return; }
      if (b.mt > 0 || d > 420) return;
      const o = ['fan', 'home', 'stream', 'ram'].filter((x) => x !== b.last), k = b.last = o[Math.floor(this.rng() * o.length)]; b.mt = rage ? 1.7 : 2.6; b.fireT = 0.6;
      if (k === 'fan') for (let i = -3; i <= 3; i++) this.shoot(b, 120, Object.assign({ kind: 'dark', dmg: 10, fan: i * 0.1, r: 2.6, j: 0 }, m));
      else if (k === 'home') for (let i = -1; i <= 1; i++) this.shoot(b, 78, Object.assign({ kind: 'dark', dmg: 13, fan: i * 0.6, r: 3.4, home: 1.5, life: 6 }, m));
      else if (k === 'stream') { b.mode = 'stream'; b.mt = rage ? 2.4 : 1.7; b.cd = 0.3; } else { b.mode = 'ram'; b.mt = 2.9; b.did = false; this.e('ram', {}); }
      this.e('bossfire', m);
    }
    director(dt) {
      const p = this.p;
      if (this.bossT > 0) { this.bossT -= dt; if (this.bossT <= 0) { this.boss = this.add('boss', 0, 140, 0, { enter: 2.6, mode: 'roam', mt: 3, last: '' }); this.e('boss', { x: 0, y: 140, z: 0 }); } }
      this.spawnT -= dt; if (this.spawnT > 0) return; this.spawnT = this.r(10, 15);
      const n = this.foes.filter((f) => f.kind === 'wyvern').length; if (n >= (this.boss ? 2 : 3 + this.down)) return;
      for (let i = 0; i < 2; i++) { const a = p.yaw + this.r(-1.2, 1.2), x = p.x + Math.sin(a) * 430, z = p.z + Math.cos(a) * 430; this.add('wyvern', x, Math.max(60, FS.height(x, z) + 40, p.y + this.r(-20, 50)), z, { yaw: a + Math.PI }); }
      this.e('wyverns', {});
    }
  };
})();
