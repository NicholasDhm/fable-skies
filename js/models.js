(function () {
  const FS = globalThis.FS, T = THREE, M = FS.M = {}, V = (x, y, z) => new T.Vector3(x, y, z), Z = V(0, 0, 1), cache = {};
  const mat = M.mat = (c, o) => { const k = c + JSON.stringify(o || 0); return cache[k] ||= new T.MeshStandardMaterial(Object.assign({ color: c, flatShading: true, roughness: 0.62, metalness: 0.08 }, o)); };
  const G = { ball: new T.IcosahedronGeometry(1, 1), cone: new T.ConeGeometry(1, 1, 5), box: new T.BoxGeometry(1, 1, 1), cyl: new T.CylinderGeometry(1, 1, 1, 9), roof: new T.ConeGeometry(1, 1, 4), rock: new T.IcosahedronGeometry(1, 0) }; M.G = G;
  const mesh = M.mesh = (g, m, x, y, z, sx, sy, sz) => { const o = new T.Mesh(g, m); o.position.set(x || 0, y || 0, z || 0); o.scale.set(sx ?? 1, sy ?? sx ?? 1, sz ?? sx ?? 1); o.castShadow = true; return o; };
  function rod(a, b, r0, r1, m) { const d = b.clone().sub(a), o = new T.Mesh(new T.CylinderGeometry(r1, r0, d.length(), 6), m); o.position.copy(a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); o.castShadow = true; return o; }
  function sheet(tris, m) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(tris.flatMap((p) => [p.x, p.y, p.z]), 3)); g.computeVertexNormals(); const o = new T.Mesh(g, m); o.castShadow = true; return o; }

  M.GOLD = { a: '#ffc53d', b: '#d98a1c', w: '#d8481f', h: '#fff0cf', e: '#8ff0ff', s: '#b3301a' };
  M.DARK = { a: '#4d3f78', b: '#2a2147', w: '#8e2fd6', h: '#d9d0ee', e: '#ff3355', s: '#c23bff' };
  M.WYV = { a: '#4f8f86', b: '#2f5c60', w: '#c98a4a', h: '#efe3c8', e: '#ffd34a', s: '#23454c' };

  M.dragon = function (pal, heads, lite) {
    const root = new T.Group(), body = new T.Group(); root.add(body);
    const A = mat(pal.a, { metalness: 0.25, roughness: 0.45 }), B = mat(pal.b, { metalness: 0.2, roughness: 0.5 }), S = mat(pal.s), H = mat(pal.h), W = mat(pal.w, { side: T.DoubleSide, roughness: 0.75, emissive: pal.w, emissiveIntensity: 0.13 }), E = mat(pal.e, { emissive: pal.e, emissiveIntensity: 1.4 }), IN = mat('#5a1020');
    body.add(mesh(G.ball, A, 0, 0, 1.6, 2.1, 1.85, 2.9), mesh(G.ball, A, 0, -0.1, -1.6, 1.65, 1.45, 3.1), mesh(G.ball, B, 0, -0.75, 0.9, 1.6, 1.4, 3.3));
    for (let i = 0; i < 6; i++) { const s = mesh(G.cone, S, 0, 1.75 - Math.abs(i - 2) * 0.13, 2.8 - i * 1.15, 0.28, 1.25, 0.6); s.rotation.x = -0.75; body.add(s); }
    for (const s of [-1, 1]) { body.add(mesh(G.ball, A, s * 1.35, -0.7, -1.9, 0.85, 0.95, 1.35)); const l = rod(V(s * 1.5, -1.1, -2.2), V(s * 1.55, -1.7, -4.6), 0.48, 0.26, A); body.add(l); for (let k = -1; k < 2; k++) { const c = mesh(G.cone, H, s * 1.55 + k * 0.3, -1.75, -5, 0.15, 0.8, 0.15); c.rotation.x = -1.6; body.add(c); } }

    const wings = [1, -1].map((s) => {
      const sh = new T.Group(); sh.position.set(s * 1.5, 0.95, 2); body.add(sh); const w = V(5.4 * s, 0.25, 1.5), o = V(0, 0, 0), rear = V(0, -0.2, -4.4), mid = V(5.9 * s, 0, -4.9), sc = V(3 * s, 0.15, -3.5);
      sh.add(rod(o, w, 0.55, 0.34, A), sheet([o, w, sc, o, sc, rear, w, mid, sc], W));
      const out = new T.Group(); out.position.copy(w); sh.add(out); const t = [V(9.6 * s, 0, 0.6), V(9.3 * s, 0, -3.6), V(5.8 * s, 0, -6.4), V(0.5 * s, -0.25, -6.4)], tr = [];
      for (let i = 0; i < 3; i++) { const c = t[i].clone().add(t[i + 1]).multiplyScalar(0.5).lerp(o, 0.2); tr.push(o, t[i], c, o, c, t[i + 1]); } out.add(sheet(tr, W)); t.forEach((q, i) => out.add(rod(o, q, i ? 0.2 : 0.32, 0.06, i ? B : A)));
      const cl = mesh(G.cone, H, 0, 0.3, 0.7, 0.26, 1.3, 0.26); cl.rotation.x = 1.3; out.add(cl); return { sh, out, s };
    });

    const NN = lite ? 6 : 9, NT = lite ? 8 : 14, necks = [], tails = [];
    const seg = (r, i, spike) => { const g = new T.Group(); g.add(mesh(G.ball, i % 2 ? A : B, 0, 0, 0, r, r * 0.95, r * 1.3)); if (spike) { const s = mesh(G.cone, S, 0, r * 1.05, -r * 0.2, r * 0.22, r * 1.05, r * 0.5); s.rotation.x = -0.7; g.add(s); } body.add(g); return g; };
    function head() {
      const h = new T.Group(); h.add(mesh(G.ball, A, 0, 0.1, 0, 0.92, 0.78, 1.05));
      const sn = (y, sy, m, len) => { const g = new T.CylinderGeometry(0.42, 0.88, len, 4); g.rotateY(Math.PI / 4); g.rotateX(Math.PI / 2); const o = mesh(g, m, 0, y, len / 2 + 0.25, 1, sy, 1); return o; };
      h.add(sn(0.18, 0.62, A, 2.35)); const jaw = new T.Group(); jaw.position.set(0, -0.25, 0.1); jaw.add(sn(-0.08, 0.34, B, 2.05)); h.add(jaw); h.add(mesh(G.box, IN, 0, -0.12, 1.1, 0.8, 0.18, 1.7));
      for (const s of [-1, 1]) {
        const h1 = rod(V(s * 0.5, 0.6, -0.4), V(s * 0.95, 1.35, -1.6), 0.25, 0.17, H), h2 = rod(V(s * 0.95, 1.35, -1.6), V(s * 0.8, 1.65, -2.9), 0.17, 0.02, H); h.add(h1, h2, rod(V(s * 0.8, 0.05, -0.4), V(s * 1.5, 0.15, -1.6), 0.2, 0.02, S), mesh(G.ball, E, s * 0.62, 0.42, 0.62, 0.2, 0.17, 0.3));
        const br = mesh(G.box, B, s * 0.62, 0.68, 0.6, 0.42, 0.16, 0.85); br.rotation.z = -s * 0.35; h.add(br);
        for (let k = 0; k < 3; k++) { const f = mesh(G.cone, H, s * (0.5 - k * 0.07), -0.2, 1 + k * 0.65, 0.09, 0.42, 0.09); f.rotation.x = Math.PI; h.add(f); }
      }
      h.scale.setScalar(1.18); body.add(h); return { h, jaw };
    }
    const addNeck = () => { const q = []; for (let i = 0; i < NN; i++) q.push(seg(1.12 - i / NN * 0.45, i, i % 2)); necks.push(Object.assign({ q, grow: 1 }, head())); };
    for (let i = 0; i < heads; i++) addNeck();
    for (let j = 0; j < (lite ? 1 : 2); j++) { const q = []; for (let i = 0; i < NT; i++) q.push(seg(0.92 * (1 - i / NT) + 0.15, i, i % 2 === 0)); const tip = new T.Group(); tip.add(sheet([V(0, 0, 0.4), V(1.1, 0, -0.9), V(0, 0, -2.6), V(0, 0, 0.4), V(0, 0, -2.6), V(-1.1, 0, -0.9)], W)); body.add(tip); tails.push({ q, tip, yaw: 0, pit: 0 }); }

    const d = { root, body, necks, wings, ph: Math.random() * 6, addHead() { addNeck(); necks[necks.length - 1].grow = 0.02; }, mouths: necks };
    const a = V(), b = V(), dirv = V(), qn = new T.Quaternion();
    d.update = function (s, dt) { // s: {t, flap 0..1, ay, ap (aim relative to the body), fire, turn, climb, tuck}
      d.ph += dt * (3 + s.flap * 7.5); const f = Math.sin(d.ph), amp = 0.12 + s.flap * 0.62, tk = d.tk = (d.tk || 0) + ((s.tuck || 0) - (d.tk || 0)) * Math.min(1, dt * 5);
      for (const w of wings) { w.sh.rotation.z = w.s * (f * amp + 0.13); w.sh.rotation.y = w.s * tk * 0.75; w.out.rotation.z = w.s * (Math.sin(d.ph - 0.95) * amp * 1.05 - 0.08); w.out.rotation.y = w.s * tk * 0.85; } body.position.y = -f * amp * 0.75;
      const n = necks.length;
      necks.forEach((N, i) => {
        N.grow = Math.min(1, N.grow + dt * 0.8); const k = i - (n - 1) / 2, base = N.x === undefined ? k : N.x; N.x = base + (k - base) * Math.min(1, dt * 3); const kk = N.x, L = (kk === 0 ? 7.2 : 6.7) * N.grow, w = Math.sin(s.t * 1.6 + i * 2.1);
        a.set(kk * 1.15, 0.55, 3.4); const ay = FS.clamp(s.ay, -0.9, 0.9), ap = FS.clamp(s.ap, -0.7, 0.7);
        for (let j = 0; j < NN; j++) { const t = (j + 1) / NN, y = kk * 0.62 * (1 - t * 0.85) + ay * t + w * 0.1 * Math.sin(t * 3), p = 0.62 * (1 - t * 1.25) + ap * t + Math.sin(s.t * 1.9 + i + t * 2) * 0.06; dirv.set(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)); b.copy(a).addScaledVector(dirv, L / NN); N.q[j].position.copy(a).lerp(b, 0.5); N.q[j].quaternion.setFromUnitVectors(Z, dirv); a.copy(b); }
        N.h.position.copy(a).addScaledVector(dirv, 0.5 * N.grow); N.h.rotation.set(-ap, ay + kk * 0.04, w * 0.06, 'YXZ'); N.h.scale.setScalar(1.18 * Math.max(0.05, N.grow)); N.jo = (N.jo || 0) + ((s.fire ? 0.62 : 0.05 + Math.max(0, Math.sin(s.t * 0.8 + i * 2)) * 0.08) - (N.jo || 0)) * Math.min(1, dt * 14); N.jaw.rotation.x = N.jo;
      });
      tails.forEach((N, j) => {
        const side = tails.length > 1 ? j * 2 - 1 : 0; N.yaw += (s.turn * 0.5 - N.yaw) * Math.min(1, dt * 2.5); N.pit += (s.climb * 0.5 - N.pit) * Math.min(1, dt * 2.5); a.set(side * 0.65, 0, -3.9);
        for (let i = 0; i < NT; i++) { const t = i / NT, y = side * 0.32 * (1 - t * 1.3) + N.yaw * t * 1.6 + Math.sin(s.t * 2.2 - i * 0.42 + j * 1.7) * 0.24, p = -N.pit * t * 1.4 + Math.sin(s.t * 1.7 - i * 0.4 + j) * 0.13; dirv.set(Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p)); b.copy(a).addScaledVector(dirv, lite ? 1.05 : 0.98); N.q[i].position.copy(a).lerp(b, 0.5); qn.setFromUnitVectors(Z, dirv.clone().negate()); N.q[i].quaternion.copy(qn); a.copy(b); }
        N.tip.position.copy(a); N.tip.quaternion.copy(qn);
      });
    };
    return d;
  };

  const STONE = ['#c9bda6', '#a99b86'], ROOF = ['#c4452f', '#2f7f8f', '#5a6fb8', '#b8742a'];
  M.foe = function (f) {
    const g = new T.Group(), st = mat(STONE[0]), s2 = mat(STONE[1]), rf = mat(ROOF[Math.max(0, f.fort)]), wood = mat('#7a5233');
    if (f.kind === 'tower') { g.add(mesh(G.cyl, st, 0, 11, 0, 5.2, 34, 5.2), mesh(G.cyl, s2, 0, 28, 0, 6.6, 3.4, 6.6), mesh(G.cone, rf, 0, 36.5, 0, 7, 10, 7)); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.add(mesh(G.box, st, Math.cos(a) * 5.9, 31, Math.sin(a) * 5.9, 1.7, 3, 1.7)); } g.position.set(f.x, f.base, f.z); }
    else if (f.kind === 'keep') { g.add(mesh(G.box, st, 0, 10, 0, 27, 32, 27), mesh(G.box, s2, 0, 27, 0, 30, 3, 30), mesh(G.roof, rf, 0, 36, 0, 19, 16, 19)); g.children[2].rotation.y = Math.PI / 4; for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(mesh(G.cyl, s2, x * 14, 14, z * 14, 4, 42, 4), mesh(G.cone, rf, x * 14, 39.5, z * 14, 5.4, 9, 5.4)); g.add(mesh(G.box, wood, 0, 4, 13.8, 7, 11, 1), mesh(G.cyl, wood, 0, 48, 0, 0.35, 12, 0.35), mesh(G.box, mat('#ffd34a'), 2.6, 51, 0, 5, 3, 0.25)); g.position.set(f.x, f.base, f.z); }
    else if (f.kind === 'house') { g.add(mesh(G.box, mat('#efe2c4'), 0, 2, 0, 8, 9, 9.5)); const r = mesh(G.roof, rf, 0, 9, 0, 8, 6, 8.6); r.rotation.y = Math.PI / 4; g.add(r, mesh(G.box, wood, 0, 1.4, 4.9, 2, 4, 0.3)); g.position.set(f.x, f.base, f.z); g.rotation.y = f.yaw; }
    else { const c1 = mat('#e9d9b4'), c2 = mat(ROOF[f.fort]); g.add(mesh(new T.IcosahedronGeometry(1, 2), c1, 0, 4, 0, 10, 10, 24)); for (const z of [-11, 0, 11]) g.add(mesh(new T.CylinderGeometry(1, 1, 1, 16, 1, true), c2, 0, 4, z, 1, 1, 1)); g.children.slice(1).forEach((o, i) => { const r = i === 1 ? 10.3 : 9.2; o.geometry.rotateX(Math.PI / 2); o.scale.set(r, r, 2.6); }); g.add(mesh(G.box, wood, 0, -9, 0, 5.5, 4.5, 16), mesh(G.box, c2, 0, 4, -23, 0.6, 17, 8), mesh(G.box, c2, 0, 4, -23, 17, 0.6, 8)); for (const s of [-1, 1]) for (const z of [-5, 5]) g.add(rod(V(s * 2.5, -7, z), V(s * 5, -2, z), 0.2, 0.2, wood)); g.userData.prop = mesh(G.box, wood, 0, -9, -9, 9, 0.8, 0.3); g.add(g.userData.prop); }
    g.traverse((o) => { if (o.isMesh) o.receiveShadow = true; }); return g;
  };
})();
