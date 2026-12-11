'use strict';
// ============================================================================
// layar.js — efek layar 2D (di atas 3D, di bawah teks): hujan, angin & daun, konfeti, kilau, gelembung,
// percikan air, garis kecepatan, pelangi, tetes di lensa, kunang-kunang, kelopak, debu cahaya.
// Semua murni fungsi waktu (gt = detik global, ts = detik dalam scene) sehingga aman dirender acak.
// Dipakai lewat kunci scene:  cuaca: "gerimis|hujan|badai",  partikel: ["konfeti","daun",...],  garis: "kecepatan",  pelangi: {mulai}
// ============================================================================
const LYR = (() => {
  const W = 1080, H = 1920, hs = i => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
  const wrap = (v, m) => ((v % m) + m) % m;

  function debu(c, gt, n = 60, col = '255,226,160') {
    for (let i = 0; i < n; i++) { const a = hs(i), b = hs(i + 100), d = hs(i + 200), x = wrap(a * W + gt * (6 + d * 12) + Math.sin(gt * .4 + i) * 30, W + 100) - 50, y = wrap(b * 1700 - gt * (4 + d * 9), 1800) + 60, r = 1.2 + d * 3.2, al = (.18 + .5 * d) * (.6 + .4 * Math.sin(gt * 1.3 + i * 2));
      const g = c.createRadialGradient(x, y, 0, x, y, r * 3.2); g.addColorStop(0, `rgba(${col},${al})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 3.2, 0, 7); c.fill(); }
  }
  function burung(c, gt) {
    const cyc = (gt * .035) % 1; if (cyc > .55) return; const bx = -100 + cyc / .55 * 1300, by = 330 + Math.sin(gt * .6) * 40;
    c.strokeStyle = 'rgba(35,24,48,.85)'; c.lineWidth = 4; c.lineCap = 'round';
    for (let b = 0; b < 7; b++) { const ox = bx - b * 46 - (b % 2) * 18, oy = by + (b % 3) * 26 + Math.abs(b - 3) * 12, fl = Math.sin(gt * 9 + b * 1.7) * 10; c.beginPath(); c.moveTo(ox - 16, oy - fl); c.quadraticCurveTo(ox - 6, oy - 10 - fl * .4, ox, oy); c.quadraticCurveTo(ox + 6, oy - 10 - fl * .4, ox + 16, oy - fl); c.stroke(); }
  }
  function hujan(c, gt, kuat, angin) {   // kuat 0..1 (gerimis..badai); angin: kemiringan
    const n = Math.round(90 + 330 * kuat), sl = .12 + .55 * angin; c.lineCap = 'round';
    for (let i = 0; i < n; i++) { const dep = hs(i + 5), sp = 1500 + dep * 1700 + kuat * 900, L = 30 + dep * 95 * (.6 + kuat), y = wrap(hs(i + 50) * (H + 400) + gt * sp, H + 400) - 200, x = hs(i) * (W + (H + 400) * sl) - y * sl + 40;
      c.strokeStyle = `rgba(215,232,255,${.14 + .34 * dep})`; c.lineWidth = 1.5 + dep * 3.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + L * sl, y - L); c.stroke(); }
    for (let i = 0; i < 22 * kuat + 4; i++) { const ph = wrap(gt * 3 + hs(i + 300) * 5, 1), x = hs(i + 310) * W, y = 1500 + hs(i + 320) * 420, r = 4 + ph * 26 * (.5 + hs(i + 330)); c.strokeStyle = `rgba(230,244,255,${.5 * (1 - ph)})`; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, r * 1.6, r * .5, 0, 0, 7); c.stroke(); }
  }
  function tetes(c, gt, ts) {   // tetes air menempel di lensa kamera
    for (let i = 0; i < 9; i++) { const x = hs(i + 400) * W, y0 = hs(i + 410) * H * .9, life = 3.2 + hs(i + 420) * 3, ph = wrap(ts * .9 + hs(i + 430) * 6, life) / life, y = y0 + ph * ph * 380, r = 14 + hs(i + 440) * 26 * (1 - ph * .5), al = clamp(ph * 6) * (1 - ph);
      const g = c.createRadialGradient(x - r * .3, y - r * .3, r * .1, x, y, r); g.addColorStop(0, `rgba(255,255,255,${.55 * al})`); g.addColorStop(.6, `rgba(190,215,240,${.18 * al})`); g.addColorStop(1, `rgba(120,160,200,${.35 * al})`);
      c.fillStyle = g; c.beginPath(); c.ellipse(x, y, r * .8, r * 1.15, 0, 0, 7); c.fill(); }
  }
  function daun(c, gt, n = 26, kuat = 1, warna = ['#3f9c4a', '#7bc24f', '#c9b04a']) {
    for (let i = 0; i < n; i++) { const sp = (260 + hs(i) * 420) * kuat, x = wrap(hs(i + 1) * (W + 500) - gt * sp * .55 + W * 0, W + 500) * -1 + W + 150, y = wrap(hs(i + 2) * H * 1.1 + gt * sp * .22 + Math.sin(gt * 2 + i) * 40, H + 200) - 100, rot = gt * (2 + hs(i + 3) * 4) + i, s = 16 + hs(i + 4) * 30;
      c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = warna[i % warna.length]; c.strokeStyle = 'rgba(27,21,48,.8)'; c.lineWidth = 3; c.beginPath(); c.moveTo(-s, 0); c.quadraticCurveTo(0, -s * .8, s, 0); c.quadraticCurveTo(0, s * .8, -s, 0); c.fill(); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-s * .8, 0); c.lineTo(s * .8, 0); c.stroke(); c.restore(); }
  }
  function konfeti(c, gt, ts, mulai = 0, n = 120) {   // meriam konfeti dari dua sudut bawah
    const age = ts - mulai; if (age < 0) return; const cols = ['#ff4f5e', '#ffd62e', '#46c2ff', '#6fdc7b', '#ff8ad8', '#ff9a3c'], g = 1700;
    for (let i = 0; i < n; i++) { const a = age - hs(i) * .12; if (a < 0) continue; const side = i % 2 ? 1 : -1, x0 = side > 0 ? 60 : W - 60, y0 = H * .86, vx = side * (150 + hs(i + 2) * 520), vy = -(1150 + hs(i + 3) * 1000), ta = -vy / g;
      const ae = Math.min(a, ta), y = y0 + vy * ae + .5 * g * ae * ae + (a > ta ? (a - ta) * (260 + hs(i + 8) * 160) : 0), x = x0 + vx * (ae + .6 * (a - ae) * 0) * (1 - Math.min(1, a * .5)) + Math.sin(a * 5 + i) * 26 * clamp(a - ta + .2, 0, 3); if (y > H + 60) continue;
      const w = 12 + hs(i + 5) * 16, h = 7 + hs(i + 6) * 9; c.save(); c.translate(x, y); c.rotate(a * (4 + hs(i + 7) * 8) + i); c.scale(1, Math.cos(a * 9 + i)); c.fillStyle = cols[i % cols.length]; c.fillRect(-w / 2, -h / 2, w, h); c.restore(); }
  }
  function kilau(c, gt, n = 18, col = '255,248,200') {
    for (let i = 0; i < n; i++) { const x = hs(i + 600) * W, y = 200 + hs(i + 610) * 1200, ph = wrap(gt * (.5 + hs(i + 620) * .6) + hs(i + 630), 1), s = Math.sin(PI * ph), r = 10 + hs(i + 640) * 26; if (s < .02) continue;
      c.save(); c.translate(x, y); c.rotate(ph * 1.3); c.fillStyle = `rgba(${col},${.9 * s})`; c.beginPath(); for (let k = 0; k < 8; k++) { const rr = k % 2 ? r * .22 : r * s, a = k * PI / 4; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fill(); c.restore(); }
  }
  function gelembung(c, gt, n = 22) {
    for (let i = 0; i < n; i++) { const sp = 90 + hs(i) * 160, y = H + 80 - wrap(gt * sp + hs(i + 1) * 2000, 2100), x = hs(i + 2) * W + Math.sin(gt * 1.4 + i * 2) * 36, r = 14 + hs(i + 3) * 40, al = .25 + hs(i + 4) * .25;
      c.strokeStyle = `rgba(255,255,255,${al + .25})`; c.lineWidth = 3; c.fillStyle = `rgba(190,235,255,${al * .35})`; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke(); c.fillStyle = `rgba(255,255,255,${al + .3})`; c.beginPath(); c.arc(x - r * .35, y - r * .35, r * .18, 0, 7); c.fill(); }
  }
  function kelopak(c, gt, n = 30) { daun(c, gt, n, .55, ['#ffb4d0', '#ffd6e4', '#fff0a8']); }
  function kunang(c, gt, n = 22) {
    for (let i = 0; i < n; i++) { const x = hs(i + 700) * W + Math.sin(gt * .7 + i * 3) * 80, y = 500 + hs(i + 710) * 1000 + Math.cos(gt * .6 + i) * 70, al = .5 + .5 * Math.sin(gt * 2 + i * 5), r = 5 + hs(i + 720) * 8;
      const g = c.createRadialGradient(x, y, 0, x, y, r * 4); g.addColorStop(0, `rgba(255,255,160,${.9 * al})`); g.addColorStop(1, 'rgba(255,255,160,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 4, 0, 7); c.fill(); }
  }
  function garis(c, gt, ts, dur, jenis) {   // garis kecepatan / fokus ala komik
    const cx = W / 2, cy = H * .46, k = jenis === 'fokus' ? .5 + .5 * Math.sin(ts * 14) : 1; c.save(); c.translate(cx, cy);
    for (let i = 0; i < 46; i++) { const a = hs(i) * 6.2832, r0 = 520 + hs(i + 9) * 200 + (jenis === 'kecepatan' ? Math.sin(gt * 30 + i) * 40 : 0), r1 = r0 + 260 + hs(i + 4) * 520; c.strokeStyle = `rgba(255,255,255,${.22 + .3 * hs(i + 7)})`; c.lineWidth = 2 + hs(i + 3) * 7; c.beginPath(); c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0 * 1.3); c.lineTo(Math.cos(a) * r1, Math.sin(a) * r1 * 1.3); c.stroke(); }
    c.restore();
  }
  function pelangi(c, gt, ts, mulai = 0) {
    const k = ease(clamp((ts - mulai) / 1.6)); if (k <= 0) return; const cols = ['#ff4d4d', '#ff9a3c', '#ffe14a', '#5bd36b', '#4aa8ff', '#6b5bff', '#b25bff'], cx = W * .62, cy = 1180, R0 = 980;
    c.save(); c.globalAlpha = .62 * k; c.lineWidth = 34; c.lineCap = 'butt';
    for (let i = 0; i < cols.length; i++) { c.strokeStyle = cols[i]; c.beginPath(); c.arc(cx, cy, R0 - i * 32, PI, PI + PI * k, false); c.stroke(); }
    c.restore();
  }
  function awanPutih(c, gt) { for (let i = 0; i < 5; i++) { const x = wrap(hs(i) * (W + 600) + gt * (14 + i * 5), W + 600) - 300, y = 160 + hs(i + 3) * 380, r = 70 + hs(i + 6) * 80; c.fillStyle = 'rgba(255,255,255,.55)'; for (const [dx, dy, rr] of [[0, 0, r], [r * .9, r * .1, r * .8], [-r * .9, r * .15, r * .7], [r * .3, -r * .35, r * .75]]) { c.beginPath(); c.arc(x + dx, y + dy, rr, 0, 7); c.fill(); } } }

  function draw(c, gt, ts, dur, s, si) {
    c.clearRect(0, 0, W, H); const cw = s.cuaca || '', P = s.partikel || [];
    if (s.debu !== false && cw !== 'badai' && cw !== 'hujan') debu(c, gt, s.debuN ?? 50, s.debuWarna);
    if (s.burung) burung(c, gt);
    if (cw === 'gerimis') hujan(c, gt, .15, .1); else if (cw === 'hujan') hujan(c, gt, .6, .25); else if (cw === 'badai') { hujan(c, gt, 1, .75); daun(c, gt, 18, 2.4); }
    if (cw === 'hujan' || cw === 'badai') tetes(c, gt, ts);
    for (const p of P) { if (p === 'konfeti') konfeti(c, gt, ts, s.konfetiT ?? 0.3); else if (p === 'daun') daun(c, gt, 16, .6); else if (p === 'kilau') kilau(c, gt); else if (p === 'gelembung') gelembung(c, gt); else if (p === 'kelopak') kelopak(c, gt); else if (p === 'kunang') kunang(c, gt); else if (p === 'awan') awanPutih(c, gt); }
    if (s.garis) garis(c, gt, ts, dur, s.garis);
    if (s.pelangi) pelangi(c, gt, ts, s.pelangi.mulai ?? 0);
  }
  return { draw };
})();
