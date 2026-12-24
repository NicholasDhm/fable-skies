(function () {
  const FS = globalThis.FS, A = FS.A = { muted: false }; let c, out, nz, wind, windF, beam, mus, next = 0, step = 0; const last = {};
  A.start = function () {
    if (c) { c.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; c = new AC(); out = c.createGain(); out.gain.value = A.muted ? 0 : 0.5; const k = c.createDynamicsCompressor(); out.connect(k); k.connect(c.destination);
    nz = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = nz.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const loop = (type, f) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = nz; s.loop = true; b.type = type; b.frequency.value = f; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(out); s.start(); return [g, b]; };
    [wind, windF] = loop('bandpass', 400); [beam] = loop('lowpass', 700); mus = c.createGain(); mus.gain.value = 0.26; mus.connect(out); next = c.currentTime + 0.1;
  };
  A.mute = function () { A.muted = !A.muted; if (out) out.gain.value = A.muted ? 0 : 0.5; };
  const tone = (f0, f1, d, v, ty, to, at) => { const t = at || c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = ty || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g); g.connect(to || out); o.start(t); o.stop(t + d); };
  const hiss = (f0, f1, d, v, to, at) => { const t = at || c.currentTime, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = nz; b.type = 'lowpass'; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); s.connect(b); b.connect(g); g.connect(to || out); s.start(t, Math.random()); s.stop(t + d); };
  const roar = (b, d, v) => { for (const k of [1, 1.04, 1.5]) tone(b * k * 1.6, b * k * 0.6, d, v * 0.35, 'sawtooth'); hiss(1700, 200, d, v); };
  A.event = function (e, p) {
    if (!c) return; const t = c.currentTime, lim = (k, g) => { if (t - (last[k] || 0) < g) return false; last[k] = t; return true; }, near = e.x === undefined ? 1 : Math.max(0, 1 - Math.hypot(e.x - p.x, e.y - p.y, e.z - p.z) / 700);
    if (e.t === 'fire') { hiss(e.big ? 1200 : 2200, 200, e.big ? 0.8 : 0.28, e.big ? 0.8 : 0.35); tone(e.big ? 160 : 260, 60, e.big ? 0.6 : 0.2, 0.3, 'triangle'); }
    else if (e.t === 'boom' && near > 0.05 && lim('b', 0.05)) { hiss(e.big ? 1500 : 1100, 50, e.big ? 1.3 : 0.5, near * (e.big ? 1 : 0.5)); tone(e.big ? 90 : 130, 28, e.big ? 0.9 : 0.35, near * 0.6); }
    else if (e.t === 'kill') { hiss(2500, 60, 1, near * 0.7); if (e.kind === 'wyvern') tone(720, 240, 0.5, near * 0.25, 'sawtooth'); }
    else if (e.t === 'hurt') tone(210, 60, 0.3, 0.5, 'sawtooth'); else if (e.t === 'roll') hiss(500, 2600, 0.4, 0.45); else if (e.t === 'charge') tone(90, 420, 1.1, 0.2, 'sawtooth'); else if (e.t === 'judge') roar(90, 2.4, 0.8);
    else if (e.t === 'fort') { roar(105, 1.8, 0.7); [392, 494, 587, 784].forEach((f, i) => tone(f, f, 0.6, 0.16, 'triangle', out, t + 0.2 + i * 0.12)); } else if (e.t === 'omen') tone(60, 45, 3, 0.7, 'sawtooth'); else if (e.t === 'boss') roar(62, 2.6, 1); else if (e.t === 'ram') roar(95, 1.1, 0.6); else if (e.t === 'dead') roar(80, 2, 0.8);
    else if ((e.t === 'shot' || e.t === 'bossfire') && near > 0.3 && lim('s', 0.1)) tone(520, 200, 0.16, near * 0.14, 'square');
  };
  const hz = (n) => 440 * Math.pow(2, (n - 69) / 12), RT = [45, 45, 41, 43, 45, 48, 41, 40], ML = [0, 7, 12, 14, 15, 14, 12, 7];
  A.frame = function (sim, live) {
    if (!c) return; const p = sim.p, sp = live ? p.speed : 25; wind.gain.setTargetAtTime(Math.min(0.32, sp / 260), c.currentTime, 0.2); windF.frequency.setTargetAtTime(250 + sp * 9, c.currentTime, 0.2); beam.gain.setTargetAtTime(live && p.beam > 0 ? 0.8 : live && p.breathing ? 0.55 : 0, c.currentTime, 0.08);
    if (live && p.hov > 0.4 && c.currentTime - (last.wing || 0) > 1.05) { last.wing = c.currentTime; hiss(420, 90, 0.42, 0.55 * p.hov); } if (next < c.currentTime - 0.5) next = c.currentTime + 0.05; const d = sim.boss ? 0.13 : 0.17;
    while (next < c.currentTime + 0.15) { const s = step % 16, r = RT[(step >> 4) % 8]; if (s === 0 || s === 6 || s === 10) tone(105, 36, 0.28, 0.9, 'sine', mus, next); if (s % 8 === 4) hiss(1600, 300, 0.2, 0.4, mus, next); if (sim.boss && s % 2 === 0) tone(hz(r - 12), hz(r - 12), 0.12, 0.4, 'sawtooth', mus, next); if (s === 0) for (const k of [0, 7, 12, 15]) tone(hz(r + 12 + k), hz(r + 12 + k), d * 16, 0.08, 'sawtooth', mus, next); if (s % 2 === 0) { const n = r + 24 + ML[(s >> 1) + 0]; tone(hz(n), hz(n), 0.4, 0.13, 'triangle', mus, next); } next += d; step++; }
  };
})();
