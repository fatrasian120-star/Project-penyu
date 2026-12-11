'use strict';
// ============================================================================
// trans.js — transisi antar-scene. Frame terakhir scene lama ditangkap (snapshot) lalu "dibuka"
// di atas scene baru yang tetap dirender hidup. Semua murni fungsi k (0..1) -> deterministik.
//   jenis: fade | geser-kiri | geser-kanan | geser-atas | iris | bintang | ombak | tirai | gelembung | zoom | kilat | hati
// ============================================================================
const TR = (() => {
  const W = 1080, H = 1920, snapC = document.createElement('canvas'); snapC.width = 720; snapC.height = 1280; const sx = snapC.getContext('2d');
  let have = -1;
  const INK = '#1b1530';
  const hash = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const img = (c, a = 1, dx = 0, dy = 0, sc = 1) => { c.globalAlpha = a; c.drawImage(snapC, (W - W * sc) / 2 + dx, (H - H * sc) / 2 + dy, W * sc, H * sc); c.globalAlpha = 1; };
  const holeClip = (c, path) => { c.save(); c.beginPath(); c.rect(-50, -50, W + 100, H + 100); path(c); c.clip('evenodd'); };
  const starPath = (c, cx, cy, r, rot = -PI / 2) => { for (let i = 0; i < 10; i++) { const a = rot + i * PI / 5, rr = i % 2 ? r * .46 : r; i ? c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : c.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } c.closePath(); };
  const heartPath = (c, cx, cy, r) => { c.moveTo(cx, cy + r * .9); c.bezierCurveTo(cx - r * 1.6, cy - r * .1, cx - r * .9, cy - r * 1.3, cx, cy - r * .45); c.bezierCurveTo(cx + r * .9, cy - r * 1.3, cx + r * 1.6, cy - r * .1, cx, cy + r * .9); c.closePath(); };

  function capture(glCanvas, idx) { sx.clearRect(0, 0, 720, 1280); sx.drawImage(glCanvas, 0, 0, 720, 1280); have = idx; }
  const captured = () => have;

  // k: 0 = scene lama penuh, 1 = scene lama hilang. t = detik global (animasi busa dsb). pos = titik fokus iris (px)
  function draw(c, kind, k, t, pos) {
    c.clearRect(0, 0, W, H); const e = ease(k), px = pos ? pos[0] : W / 2, py = pos ? pos[1] : H * .5;
    switch (kind) {
      case 'fade': img(c, 1 - e); break;
      case 'geser-kiri': case 'geser-kanan': { const d = kind === 'geser-kiri' ? -1 : 1, off = d * e * W; img(c, 1, off);
        const edge = d < 0 ? W + off : off, x0 = d < 0 ? edge : edge - 60, gr = c.createLinearGradient(x0, 0, x0 + 60, 0);
        gr.addColorStop(d < 0 ? 0 : 1, 'rgba(0,0,0,.38)'); gr.addColorStop(d < 0 ? 1 : 0, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(x0, 0, 60, H);
        c.fillStyle = INK; c.fillRect(d < 0 ? edge - 10 : edge, 0, 10, H); break; }
      case 'geser-atas': img(c, 1, 0, -e * H); c.fillStyle = INK; c.fillRect(0, H - e * H - 12, W, 12); break;
      case 'iris': case 'bintang': case 'hati': {
        const R = Math.hypot(Math.max(px, W - px), Math.max(py, H - py)) * 1.25 * (kind === 'iris' ? 1 : 1.18), r = e * R;
        holeClip(c, cc => { if (kind === 'iris') cc.arc(px, py, Math.max(.01, r), 0, 7, true); else if (kind === 'bintang') starPath(cc, px, py, Math.max(.01, r), -PI / 2 + e * 1.2); else heartPath(cc, px, py, Math.max(.01, r * .7)); });
        img(c); c.restore();
        c.lineWidth = 22; c.strokeStyle = INK; c.beginPath(); if (kind === 'iris') c.arc(px, py, Math.max(.01, r), 0, 7); else if (kind === 'bintang') starPath(c, px, py, Math.max(.01, r), -PI / 2 + e * 1.2); else heartPath(c, px, py, Math.max(.01, r * .7)); c.stroke();
        c.lineWidth = 8; c.strokeStyle = '#ffd62e'; c.stroke(); break; }
      case 'ombak': {   // dinding air naik dari bawah dengan busa & gelembung; scene baru terbuka di bawah garis ombak
        const edge = (1 - e) * (H + 220) - 60, amp = 46 * Math.sin(PI * clamp(k)) + 14, yAt = x => edge + Math.sin(x * .011 + t * 6) * amp + Math.sin(x * .027 - t * 4) * amp * .45;
        c.save(); c.beginPath(); c.moveTo(0, -50); c.lineTo(W, -50); for (let x = W; x >= 0; x -= 12) c.lineTo(x, yAt(x)); c.closePath(); c.clip(); img(c); c.restore();
        const g = c.createLinearGradient(0, edge - 30, 0, edge + 190); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.12, 'rgba(150,230,225,.9)'); g.addColorStop(1, 'rgba(24,130,150,0)');
        c.beginPath(); c.moveTo(0, H + 50); c.lineTo(0, yAt(0)); for (let x = 0; x <= W; x += 12) c.lineTo(x, yAt(x)); c.lineTo(W, H + 50); c.closePath(); c.save(); c.clip(); c.fillStyle = g; c.fillRect(0, edge - 120, W, 420); c.restore();
        c.lineWidth = 18; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.96)'; c.beginPath(); for (let x = 0; x <= W; x += 12) x ? c.lineTo(x, yAt(x) + 8) : c.moveTo(x, yAt(x) + 8); c.stroke();
        for (let i = 0; i < 26; i++) { const bx = hash(i) * W, by = yAt(bx) + 18 + hash(i + 40) * 160, br = 6 + hash(i + 9) * 18; c.beginPath(); c.arc(bx, by, br, 0, 7); c.fillStyle = 'rgba(255,255,255,.55)'; c.fill(); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.9)'; c.stroke(); } break; }
      case 'tirai': {   // jendela jalusi: strip horizontal membuka bergantian
        const n = 9, sh = H / n; c.save(); c.beginPath(); for (let i = 0; i < n; i++) { const kk = ease(clamp(k * 1.5 - i * .06 * (i % 2 ? 1 : 0) - (i / n) * .5)), hh = sh * (1 - kk); c.rect(0, i * sh + (sh - hh) / 2, W, hh); } c.clip(); img(c); c.restore(); break; }
      case 'gelembung': {   // lingkaran-lingkaran membesar membuka scene baru
        holeClip(c, cc => { for (let i = 0; i < 16; i++) { const bx = (i % 4 + .5 + (hash(i) - .5) * .5) / 4 * W, by = (Math.floor(i / 4) + .5 + (hash(i + 7) - .5) * .5) / 4 * H, r = clamp(k * 1.7 - hash(i + 3) * .7) * 520; if (r > .5) { cc.moveTo(bx + r, by); cc.arc(bx, by, r, 0, 7, true); } } });
        img(c); c.restore(); break; }
      case 'zoom': { const sc = 1 + e * .6; img(c, 1 - e * e, 0, 0, sc); c.save(); c.translate(W / 2, H / 2); for (let i = 0; i < 40; i++) { const a = hash(i) * 6.28, r0 = 200 + e * 300, r1 = r0 + 300 + hash(i + 3) * 400; c.strokeStyle = `rgba(255,255,255,${.35 * Math.sin(PI * clamp(k))})`; c.lineWidth = 3 + hash(i + 9) * 6; c.beginPath(); c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); c.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); c.stroke(); } c.restore(); break; }
      case 'kilat': { img(c, k < .5 ? 1 : 0); c.fillStyle = '#fff'; c.globalAlpha = Math.sin(PI * clamp(k)); c.fillRect(0, 0, W, H); c.globalAlpha = 1; break; }
      default: img(c, 1 - e);
    }
  }
  return { capture, captured, draw };
})();
