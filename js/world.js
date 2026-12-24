(function () {
  const FS = globalThis.FS, T = THREE, M = FS.M, SZ = 3700, N = 260;
  FS.FOG = new T.Color('#f3b98c'); const SUN = FS.SUN = new T.Vector3(0.5, 0.42, 0.75).normalize();
  FS.world = function (scene) {
    scene.fog = new T.Fog(FS.FOG, 420, 1900); scene.add(new T.HemisphereLight('#bcd8ff', '#c08a68', 2.1));
    const sun = new T.DirectionalLight('#ffe0b0', 2.7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -170, right: 170, top: 170, bottom: -170, near: 10, far: 900 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 1.2; scene.add(sun, sun.target);

    const sky = new T.Mesh(new T.SphereGeometry(3600, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { s: { value: SUN } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 d;uniform vec3 s;void main(){vec3 n=normalize(d);float h=clamp(n.y,0.,1.);vec3 c=mix(vec3(.955,.725,.55),vec3(.93,.52,.45),smoothstep(0.,.14,h));c=mix(c,vec3(.36,.36,.66),smoothstep(.1,.42,h));c=mix(c,vec3(.13,.17,.42),smoothstep(.4,1.,h));float a=max(dot(n,s),0.);c+=vec3(1.,.72,.38)*(pow(a,14.)*.35+pow(a,90.)*.5);c=mix(c,vec3(1.,.97,.85),smoothstep(.9985,.9991,a));gl_FragColor=vec4(c,1.);}' })); sky.renderOrder = -2; scene.add(sky);

    const g = new T.PlaneGeometry(SZ, SZ, N, N); g.rotateX(-Math.PI / 2); const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new T.Color(), c2 = new T.Color();
    for (let i = 0; i < p.count; i++) p.setY(i, FS.height(p.getX(i), p.getZ(i)));
    const stp = SZ / N, C = (h) => c.set(h);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), sl = Math.hypot(FS.height(x + stp, z) - y, FS.height(x, z + stp) - y) / stp, d = Math.hypot(x, z), n = FS.fbm(x / 40, z / 40), snow = z > 600 && x > -300 && x < 480, vol = d < 440;
      if (y < 5 + n * 5) C(vol ? '#6b5650' : '#f0d59a'); else if (vol) { C(n > 0.5 ? '#5a4146' : '#463439'); if (y < 55) c.lerp(c2.set('#7f8a4a'), 0.6); if (y > 200) c.lerp(c2.set('#a8432a'), 0.45); }
      else if (sl > 0.95) C(n > 0.5 ? '#9a8878' : '#86766a'); else if (snow && y > 34 + n * 22) C('#f4f7ff'); else if (y > 125 + n * 30) C('#b3a694'); else C(n > 0.52 ? '#6fa548' : '#588f42');
      if (y < 0) c.lerp(c2.set('#2a7d8c'), Math.min(1, -y / 14)); c.multiplyScalar(0.93 + n * 0.14); col.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new T.BufferAttribute(col, 3)); g.computeVertexNormals(); const land = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 })); land.receiveShadow = true; scene.add(land);

    const sea = new T.Mesh(new T.PlaneGeometry(9000, 9000, 1, 1).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, uniforms: { t: { value: 0 }, s: { value: SUN }, f: { value: new T.Vector3(0.955, 0.725, 0.55) }, cam: { value: new T.Vector3() } },
      vertexShader: 'varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
      fragmentShader: `varying vec3 w;uniform float t;uniform vec3 s,f,cam;
        float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x),u.y);}
        float H(vec2 p){return n(p*.05+t*.25)*2.+n(p*.13-t*.4)+n(p*.31+t*.7)*.4;}
        void main(){vec3 v=cam-w;float d=length(v);v/=d;float e=.8;float a=H(w.xz);vec3 N=normalize(vec3(a-H(w.xz+vec2(e,0)),e*(1.6+d*.006),a-H(w.xz+vec2(0,e))));
        float fr=pow(1.-max(dot(N,v),0.),3.);vec3 c=mix(vec3(.05,.33,.42),vec3(.1,.47,.52),a*.3);c=mix(c,vec3(.95,.63,.5),fr*.75);vec3 r=reflect(-v,N);float sp=max(dot(r,s),0.);c+=vec3(1.,.8,.5)*(pow(sp,120.)*1.4+pow(sp,12.)*.22);c+=smoothstep(2.5,2.9,a)*.13;
        c=mix(c,f,smoothstep(420.,1900.,d));gl_FragColor=vec4(c,mix(.86,1.,smoothstep(100.,900.,d)));}` })); scene.add(sea);

    let sd = 7; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, pts = [];
    for (let i = 0; i < 26000 && pts.length < 3000; i++) { const x = (R() - 0.5) * SZ * 0.94, z = (R() - 0.5) * SZ * 0.94, y = FS.height(x, z); if (y < 14 || y > 150 || Math.hypot(x, z) < 400 && y > 60) continue; if (FS.FORTS.some((f) => Math.hypot(x - f.x, z - f.z) < 104) || FS.fbm(x / 70, z / 70) < 0.42) continue; if (Math.abs(FS.height(x + 5, z) - y) > 5) continue; pts.push([x, y, z, 0.7 + R() * 0.8, R()]); }
    const trunk = new T.InstancedMesh(new T.CylinderGeometry(0.5, 0.7, 4, 5), M.mat('#6b4630'), pts.length), l1 = new T.InstancedMesh(new T.ConeGeometry(3.6, 7, 6), new T.MeshStandardMaterial({ flatShading: true, roughness: 0.9 }), pts.length), l2 = new T.InstancedMesh(new T.ConeGeometry(2.6, 6, 6), l1.material, pts.length), m = new T.Matrix4(), q = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3();
    pts.forEach(([x, y, z, s, r], i) => { q.setFromAxisAngle(S.set(0, 1, 0), r * 6); S.setScalar(s * 1.25); m.compose(P.set(x, y + 1.5 * s, z), q, S); trunk.setMatrixAt(i, m); m.compose(P.set(x, y + 7 * s, z), q, S); l1.setMatrixAt(i, m); m.compose(P.set(x, y + 11.5 * s, z), q, S); l2.setMatrixAt(i, m); const sn = z > 600 && y > 40; c.set(sn ? '#cfe0e6' : r > 0.86 ? '#e08a35' : r > 0.45 ? '#3f7d43' : '#2f6a40'); l1.setColorAt(i, c); l2.setColorAt(i, c.multiplyScalar(1.15)); });
    for (const o of [trunk, l1, l2]) { o.castShadow = true; o.frustumCulled = false; scene.add(o); }
    const char = (x, z, r) => { let k = 0; pts.forEach((t, i) => { if (!t[5] && Math.hypot(t[0] - x, t[2] - z) < r) { t[5] = 1; k++; c.set('#2a1f20'); l1.setColorAt(i, c); l2.setColorAt(i, c); m.compose(P.set(t[0], t[1] + 5 * t[3], t[2]), q.identity(), S.set(t[3] * 0.35, t[3], t[3] * 0.35)); l1.setMatrixAt(i, m); l2.setMatrixAt(i, m); } }); if (k) for (const o of [l1, l2]) { o.instanceColor.needsUpdate = o.instanceMatrix.needsUpdate = true; } return k; };

    const cl = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshStandardMaterial({ color: '#fff1e2', flatShading: true, roughness: 1, emissive: '#e9a58c', emissiveIntensity: 0.35 }), 420); let k = 0;
    while (k < 420) { const x = (R() - 0.5) * 4600, z = (R() - 0.5) * 4600, y = 270 + R() * 210; if (Math.hypot(x, z) < 330) continue; const w = 26 + R() * 34; for (let j = 0; j < 7 && k < 420; j++) { m.compose(P.set(x + (j - 3) * w * 0.62, y + R() * 9, z + (R() - 0.5) * w), q.identity(), S.set(w * (1 - Math.abs(j - 3) * 0.2), w * 0.42 * (1 - Math.abs(j - 3) * 0.16), w * 0.75)); cl.setMatrixAt(k++, m); } } cl.frustumCulled = false; scene.add(cl);
    const lava = new T.Mesh(new T.CircleGeometry(62, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ff7a22' })); lava.position.y = FS.height(0, 0) + 26; scene.add(lava);
    const map = document.createElement('canvas'); map.width = map.height = 150; const mg = map.getContext('2d'); for (let y = 0; y < 150; y++) for (let x = 0; x < 150; x++) { const wx = (0.5 - x / 150) * SZ, wz = (0.5 - y / 150) * SZ, h = FS.height(wx, wz); mg.fillStyle = h < 0 ? '#2b6f86' : Math.hypot(wx, wz) < 400 ? (h > 180 ? '#e0602c' : '#5b464a') : h < 10 ? '#e8cf98' : h < 90 ? '#6a9c4a' : '#a89a88'; mg.fillRect(x, y, 1, 1); }
    return { sun, sky, sea, lava, char, map, SZ, tick(t, cam, f) { sea.material.uniforms.t.value = t; sea.material.uniforms.cam.value.copy(cam); sky.position.copy(cam); sea.position.set(cam.x, 0, cam.z); sun.position.copy(f).addScaledVector(SUN, 420); sun.target.position.copy(f); lava.material.color.setRGB(1, 0.42 + Math.sin(t * 2) * 0.08, 0.1); } };
  };

  FS.fx = function (scene) {
    const tex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(0.35, 'rgba(255,255,255,.65)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
    function pool(n, add) {
      const g = new T.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 4), sz = new Float32Array(n), P = []; for (let i = 0; i < n; i++) P.push({ l: 0 });
      g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('col', new T.BufferAttribute(col, 4)); g.setAttribute('sz', new T.BufferAttribute(sz, 1));
      const mt = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending, uniforms: { m: { value: tex }, h: { value: 800 } }, vertexShader: 'attribute vec4 col;attribute float sz;varying vec4 c;uniform float h;void main(){c=col;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=min(sz*h/max(1.,-p.z),h*.6);gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform sampler2D m;varying vec4 c;void main(){gl_FragColor=vec4(c.rgb,c.a*texture2D(m,gl_PointCoord).a);}' });
      const o = new T.Points(g, mt); o.frustumCulled = false; o.renderOrder = add ? 3 : 2; scene.add(o); let k = 0;
      return { mt, put(x, y, z, vx, vy, vz, life, s0, s1, r, gg, b, a, grav) { const q = P[k = (k + 1) % n]; q.x = x; q.y = y; q.z = z; q.vx = vx; q.vy = vy; q.vz = vz; q.l = q.m = life; q.s0 = s0; q.s1 = s1; q.r = r; q.g = gg; q.b = b; q.a = a; q.w = grav || 0; }, clear() { for (const q of P) q.l = 0; },
        tick(dt) { for (let i = 0; i < n; i++) { const q = P[i]; if (q.l <= 0) { sz[i] = 0; continue; } q.l -= dt; const e = Math.exp(-1.6 * dt); q.vx *= e; q.vy = q.vy * e + q.w * dt; q.vz *= e; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const t = Math.max(0, q.l / q.m); pos[i * 3] = q.x; pos[i * 3 + 1] = q.y; pos[i * 3 + 2] = q.z; col[i * 4] = q.r; col[i * 4 + 1] = q.g * (0.35 + t * 0.65); col[i * 4 + 2] = q.b * t; if (!add) { col[i * 4 + 1] = q.g; col[i * 4 + 2] = q.b; } col[i * 4 + 3] = q.a * Math.min(1, t * 1.6); sz[i] = q.s0 + (q.s1 - q.s0) * (1 - t); } for (const a of ['position', 'col', 'sz']) g.attributes[a].needsUpdate = true; } };
    }
    const fire = pool(2600, true), smoke = pool(1100, false), rings = [], rg = new T.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2), debris = [], lights = [0, 1, 2].map(() => { const l = new T.PointLight('#ff9a3c', 0, 130, 1.4); scene.add(l); return l; }); let li = 0; const rn = (a) => (Math.random() - 0.5) * 2 * a;
    return { fire, smoke, tex,
      flash(x, y, z, p) { const l = lights[li = (li + 1) % 3]; l.position.set(x, y + 4, z); l.intensity = p; },
      boom(x, y, z, r, o) {
        o = o || {}; const n = Math.min(70, 10 + r * 1.4); if (o.water) { for (let i = 0; i < n; i++) smoke.put(x + rn(r * 0.2), 1, z + rn(r * 0.2), rn(r * 0.8), 12 + Math.random() * r * 1.6, rn(r * 0.8), 0.9, 2, r * 0.35, 0.9, 0.97, 1, 0.7, -38); } else {
          for (let i = 0; i < n; i++) { const v = r * 2.2 * Math.random(); fire.put(x, y, z, rn(v), rn(v) + r * 0.4, rn(v), 0.35 + Math.random() * 0.55, r * 0.5, r * 0.12, o.dark ? 0.8 : 1, o.dark ? 0.25 : 0.62, o.dark ? 1 : 0.2, 0.75); }
          for (let i = 0; i < n * 0.4; i++) smoke.put(x + rn(r * 0.3), y, z + rn(r * 0.3), rn(r * 0.5), 5 + Math.random() * r * 0.7, rn(r * 0.5), 1.3 + Math.random(), r * 0.3, r * 1.1, 0.22, 0.17, 0.18, 0.42, 3); this.flash(x, y, z, r * 260); }
        if (r > 9) this.ring(x, y, z, r * 1.5, o.water ? '#e8fbff' : o.dark ? '#d06bff' : '#ffd08a');
      },
      ring(x, y, z, r, c) { const m = new T.Mesh(rg, new T.MeshBasicMaterial({ color: c, transparent: true, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })); m.position.set(x, y + 1, z); scene.add(m); rings.push({ m, r, l: 0.5 }); },
      debris(x, y, z, r, n, cols) { for (let i = 0; i < n; i++) { const m = M.mesh(M.G.box, M.mat(cols[i % cols.length]), x + rn(r * 0.6), y + rn(r * 0.6), z + rn(r * 0.6), 0.8 + Math.random() * r * 0.16); scene.add(m); debris.push({ m, vx: rn(28), vy: 10 + Math.random() * 34, vz: rn(28), l: 3.2, s: rn(6) }); } },
      clear() { fire.clear(); smoke.clear(); for (const r of rings) scene.remove(r.m); for (const d of debris) scene.remove(d.m); rings.length = debris.length = 0; },
      tick(dt) {
        fire.tick(dt); smoke.tick(dt); for (const l of lights) l.intensity *= Math.exp(-7 * dt);
        for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i]; r.l -= dt; const k = 1 - Math.max(0, r.l) / 0.5; r.m.scale.setScalar(Math.max(0.1, r.r * (1 - (1 - k) * (1 - k)))); r.m.material.opacity = 1 - k; if (r.l <= 0) { scene.remove(r.m); r.m.material.dispose(); rings.splice(i, 1); } }
        for (let i = debris.length - 1; i >= 0; i--) { const d = debris[i], m = d.m; d.l -= dt; d.vy -= 42 * dt; m.position.x += d.vx * dt; m.position.y += d.vy * dt; m.position.z += d.vz * dt; m.rotation.x += d.s * dt; m.rotation.z += d.s * dt; const g = Math.max(-3, FS.height(m.position.x, m.position.z)); if (m.position.y < g) { m.position.y = g; d.vy = Math.abs(d.vy) * 0.3; d.vx *= 0.6; d.vz *= 0.6; } if (d.l < 0.5) m.scale.multiplyScalar(0.9); if (d.l <= 0) { scene.remove(m); debris.splice(i, 1); } }
      } };
  };
})();
