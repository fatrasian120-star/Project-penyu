'use strict';
// ============================================================================
// main.js — menjalankan scene: dunia (sawah / pantai), cahaya & cuaca, aktor, kamera, props, transisi, overlay.
// Dipanggil oleh render.js (Playwright). Semua keluaran murni fungsi (scene, detik) -> bisa dirender acak.
// ============================================================================
const FRAME_W = 2.9, wx = x => (x - .5) * FRAME_W;
let ST, WORLD, SB, CHARS = {}, STARTS = [], SCENEPROPS = {}, FXCTX, TRCTX;
const WORLDS = {}, $ = id => document.getElementById(id);

function worldName(s) { return s.set === 'pantai' ? 'pantai' : 'sawah'; }
function useWorld(name) {
  if (!WORLDS[name]) WORLDS[name] = name === 'pantai' ? buildPantai(ST.gx) : buildSawah(ST.gx);
  const w = WORLDS[name]; if (WORLD !== w) { WORLD = w; ST.renderShadowStatic(w); } return w;
}

window.boot = (sb) => {
  SB = sb; ST = new Stage($('gl'), 720, 1280); const w = useWorld(worldName(sb.scenes[0]));
  FXCTX = $('fxc').getContext('2d'); TRCTX = $('trc').getContext('2d'); let acc = 0; STARTS = sb.scenes.map(s => { const a = acc; acc += s.durasi; return a; });
  for (const id in sb.tokoh) CHARS[id] = new Char(ST.gx, sb.tokoh[id], id);
  return { tris: w.statics.reduce((a, n) => a + n.mesh.count / 3, 0), chunks: w.statics.length, clumps: w.clumps, samples: ST.samples };
};

function scenePropsFor(si) {
  if (SCENEPROPS[si]) return SCENEPROPS[si];
  const s = SB.scenes[si], arr = []; (s.props || []).forEach((p, i) => { if (p.jenis === 'teks') return; arr.push(makeProp(ST.gx, p, si * 10 + i)); });
  return (SCENEPROPS[si] = arr);
}

// cahaya per scene: s.waktu = "pagi|siang|senja|badai|malam|cerah" atau {dari, ke, mulai, akhir} (peralihan di dalam scene)
function lookFor(s, t, dur, w) {
  if (!w.looks) return w.look; const wk = s.waktu || 'pagi';
  if (typeof wk === 'string') return w.looks[wk] || w.look;
  const k = ease((t / dur - (wk.mulai || 0)) / Math.max(.02, (wk.akhir ?? 1) - (wk.mulai || 0))); return mixLook(w.looks[wk.dari || 'pagi'], w.looks[wk.ke || 'pagi'], k);
}

function rollUp(cam, deg) {   // kemiringan kamera (dutch angle): putar vektor atas mengelilingi sumbu pandang
  if (!deg) return cam; const f = V.norm(V.sub(cam.target, cam.pos)), r = deg * PI / 180, s = V.cross(f, [0, 1, 0]), up = V.add(V.mul([0, 1, 0], Math.cos(r)), V.mul(V.cross(s, f), 0));
  const rt = V.norm(V.cross(f, [0, 1, 0])), u0 = V.cross(rt, f); cam.up = V.add(V.mul(u0, Math.cos(r)), V.mul(rt, Math.sin(r))); return cam;
}

function cameraFor(si, t, s, focusPos) {
  const dur = s.durasi, p = ease(t / dur), cam = s.kamera || ['geser-kanan', 'geser-kiri'][si % 2];
  if (typeof cam === 'object' && cam.orbit) {   // kamera mengorbit: {c:[x,y,z] pusat, r, h, a0, a1 (derajat), t0, t1 (target), fov, aper, roll}
    const o = cam.orbit, u = clamp(t / dur), k = u * .85 + ease(u) * .15, a = lerp(o.a0, o.a1, k) * PI / 180;
    return rollUp({ pos: [o.c[0] + o.r * Math.sin(a), lerp(o.h, o.h1 ?? o.h, k) + Math.sin(t * 1.1) * .015, o.c[2] - o.r * Math.cos(a)], target: o.t0.map((v, j) => lerp(v, (o.t1 || o.t0)[j], k)), fov: o.fov ?? 40, aper: o.aper ?? .8 }, o.roll || 0);
  }
  if (typeof cam === 'object') {   // kamera kunci-frame: [{t:0..1, pos:[x,y,z], target:[x,y,z], fov, aper, roll}, ...]
    const ks = cam.kunci, u = t / dur; let i = 0; while (i < ks.length - 2 && u > ks[i + 1].t) i++;
    const A = ks[i], B = ks[Math.min(i + 1, ks.length - 1)], k = B.t === A.t ? 1 : ease((u - A.t) / (B.t - A.t));
    const L = (a, b) => a.map((v, j) => lerp(v, b[j], k)), gy = cam.goyang ?? 1;
    const o = { pos: L(A.pos, B.pos), target: L(A.target, B.target), fov: lerp(A.fov ?? 40, B.fov ?? 40, k), aper: lerp(A.aper ?? .8, B.aper ?? .8, k) };
    o.pos[0] += Math.sin(t * .8 + si) * .02 * gy; o.pos[1] += Math.sin(t * 1.1 + si * 2) * .012 * gy;
    if (s.cuaca === 'badai') { o.pos[0] += Math.sin(t * 13 + si) * .018; o.pos[1] += Math.cos(t * 11) * .012; }
    return rollUp(o, lerp(A.roll ?? 0, B.roll ?? 0, k));
  }
  let cx = 0, cy = 1.30, cz = 6.4, tx = 0, ty = 1.22, tz = 0, fov = 40, aper = .8;
  if (cam === 'geser-kanan') { cx = -.55 + 1.1 * p; tx = cx * .6; }
  else if (cam === 'geser-kiri') { cx = .55 - 1.1 * p; tx = cx * .6; }
  else if (cam === 'zoom-in') { cz = 7.0 - 1.7 * p; }
  else if (cam === 'zoom-out') { cz = 5.2 + 1.7 * p; }
  else if (cam === 'dekat') {
    const k = ease(t / .55), f = focusPos || [0, 1.5, 0];
    cx = lerp(0, f[0] + .35, k); cy = lerp(1.30, f[1] + .05, k); cz = lerp(6.4, 2.35, k); tx = lerp(0, f[0], k); ty = lerp(1.22, f[1] - .02, k); fov = lerp(38, 33, k); aper = lerp(.8, 2.4, k);
  }
  if (si > 0 && cam !== 'dekat') cx += (1 - ease(t / .4)) * (si % 2 ? .5 : -.5);
  cx += Math.sin(t * .8 + si) * .035; cy += Math.sin(t * 1.1 + si * 2) * .02;
  if (s.efek === 'guncang' || s.efek === 'puing') { const q = Math.max(0, 1 - t / .9); cx += Math.sin(t * 60) * .07 * q; cy += Math.cos(t * 53) * .05 * q; }
  if (s.cuaca === 'badai') { cx += Math.sin(t * 13 + si) * .02; cy += Math.cos(t * 11) * .014; }
  return { pos: [cx, cy, cz], target: [tx, ty, tz], fov, aper };
}

// kilat berulang untuk cuaca "badai": jadwal deterministik (kilat ganda), keluaran 0..1
function kilatBadai(gt, t, s) {
  if (s.cuaca !== 'badai' || s.kilat === false) return 0; let f = 0; const T = s.kilatJeda ?? 2.3;
  for (let k = -1; k < 2; k++) { const base = Math.floor(gt / T) * T + k * T, o = (Math.sin(base * 12.9898) * 43758.5 % 1 + 1) % 1, t0 = base + o * T * .8; for (const [d, a] of [[0, 1], [.16, .7]]) { const x = gt - (t0 + d); if (x >= 0 && x < .22) f = Math.max(f, a * (1 - x / .22)); } }
  return f * .7;
}

// ---- GL + aktor + props untuk satu scene pada detik t. Kembalikan data yang diperlukan overlay.
function renderGL(si, t) {
  const s = SB.scenes[si], dur = s.durasi, gt = STARTS[si] + t, world = useWorld(worldName(s)), look = lookFor(s, t, dur, world);
  const present = new Set(), info = {}, Wd = { badai: s.cuaca === 'badai', wx, levY: world.levY, waterY: 0, chars: CHARS, info, dur };
  let focusPos = null;
  for (const a of (s.aktor || [])) {
    const ch = CHARS[a.id]; if (!ch) continue; present.add(a.id);
    const x0 = a.x ?? .5, x1 = a.jalan_ke ?? x0, wk = clamp((t / dur - (a.mulai || 0)) / Math.max(a.lama ?? .85, .05));
    const walking = x1 !== x0, mv = walking ? wk : 0, mj = a.maju ? ease(clamp((t / dur - (a.maju_mulai || 0)) / ((a.maju_akhir || 1) - (a.maju_mulai || 0)))) : 0, ax = lerp(x0, x1, mv) + (a.maju || 0) * mj;   // jalan: kecepatan konstan
    let act = a.aksi || 'diam', mt = t; const sw = (a.ganti ?? .6) * dur;
    // fase langkah mengikuti jarak tempuh (1 siklus = 1.36 m) -> kaki tidak "meluncur" & tidak jalan di tempat
    const dist = Math.abs(ax - x0) * FRAME_W, ph = dist / 1.36 * 2 * PI, gait = a.lari || act === 'lari' ? 'lari' : 'jalan';
    const amp = walking ? Math.min(1, Math.min(wk, 1 - wk) / .07) : 0;
    if (act === 'jalan' || act === 'lari') act = 'diam';
    let P;
    if (a.aksi_akhir && t > sw) { act = a.aksi_akhir; mt = t - sw; const k = clamp(mt / .22); P = lerpPose(poseOf(a.aksi && a.aksi !== 'jalan' && a.aksi !== 'lari' ? a.aksi : 'diam', gt, t), poseOf(act, gt, mt), ease(k)); }
    else P = poseOf(act, gt, mt);
    if (amp > 0) { const B = P; P = lerpPose(P, poseOf(gait, gt, mt, ph), Math.min(1, amp)); for (const k of ['tool', 'hand', 'spray', 'pour', 'lift']) if (B[k] !== undefined) P[k] = B[k]; act = 'jalan'; }
    if (a.maju && act === 'gali' && mj > 0 && mj < 1) { const st = Math.abs((a.maju || 0) * mj) * FRAME_W / .62 * 2 * PI; P.lL = .32 + Math.sin(st) * .26; P.lR = -.26 - Math.sin(st) * .26; }
    if (a.geleng) { const g = clamp((t - (a.geleng.mulai ?? 0) * dur) / .25); const G = poseOf('geleng', gt, mt); for (const k of ['hy', 'hx', 'smile', 'browA', 'eye', 'mo']) P[k] = lerp(P[k], G[k], g); }
    if (a.noleh) { const g = ease(clamp((t - (a.noleh.mulai ?? 0) * dur) / .5)); P.hy = lerp(P.hy, (x1 >= x0 ? 1 : -1) * .95, g); P.hx = lerp(P.hx, .05, g); P.smile = lerp(P.smile, .1, g); P.browL = lerp(P.browL, .3, g); P.browR = lerp(P.browR, .3, g); }
    let face = a.hadap ?? (x1 >= x0 ? 1 : -1); if (amp > 0) face = x1 >= x0 ? 1 : -1;
    const base = ch.spec.anak ? .72 : .92;
    ch.spec.hadap = face; ch.setTransform(wx(ax), a.z ?? 0, (amp > .5 ? face * 1.15 : (a.yaw !== undefined && act !== 'jalan' ? (a.yaw_akhir !== undefined ? lerp(a.yaw, a.yaw_akhir, ease((t - sw) / .4)) : a.yaw) : face * .5)), a.skala ? base * a.skala : base); ch.root.p[1] = world.levY + (a.y || 0);
    { // lip-sync: mulut mengikuti amplitudo suara narasi (hero = narator; tokoh lain saat mengucap kutipan bubble)
      const env = (window.ENVA && ENVA[Math.min(ENVA.length - 1, Math.max(0, Math.round(gt * 60)))]) || 0;
      const bsp = s.bubble && s.bubble.oleh === a.id && t >= (s.bubble.mulai ?? .15) * dur;
      const narr = a.id === 'hero' && !(s.bubble && s.bubble.oleh !== 'hero'), calm = ['diam', 'bicara', 'tunjuk', 'jalan', 'tolak', 'pikir', 'sombong', 'duduk', 'jongkok_diam', 'bangga', 'tunjuk_laut', 'cemberut', 'malu', 'pegang_bibit', 'pegang_senter', 'senter_mati', 'bawa', 'heran', 'takut'].includes(act);
      if (window.ENVA && calm && (bsp || narr)) { const e = Math.min(1, env * 1.25); P.mo = e > .12 ? .15 + e * .75 : 0; P.mw = .9 + e * .25; P.smile = P.mo ? .1 : Math.max(P.smile, .3); }
      else if (window.ENVA && act === 'bicara') P.mo = 0; }
    if (!P.lookx) { const o = (s.aktor || []).find(q => q !== a && CHARS[q.id]); if (o) { const ox = o.jalan_ke !== undefined ? lerp(o.x ?? .5, o.jalan_ke, clamp((t / dur - (o.mulai || 0)) / Math.max(o.lama ?? .85, .05))) : (o.x ?? .5); P.lookx = Math.sign(ox - ax) * .45; } }
    ch.apply(P, gt); ch.root.update(null); info[a.id] = { act, mt, ax, a, P };
    if (a.id === (s.fokus || (s.bubble || {}).oleh) || !focusPos) focusPos = [wx(ax), world.levY + 1.5, 0];
  }
  const props = scenePropsFor(si), dyn = [];
  for (const id in CHARS) { CHARS[id].root.visible = present.has(id); dyn.push(CHARS[id].root); }
  for (const p of props) { p.update(gt, t, Wd); dyn.push(p.node); for (const e of (p.extra || [])) dyn.push(e); }
  if (world.ambient && s.ambien !== false) { world.ambient.update(gt, Wd); for (const n of world.ambient.nodes) dyn.push(n); }
  const cam = cameraFor(si, t, s, focusPos), dist = V.len(V.sub(cam.pos, cam.target));
  if (world.name === 'sawah' && s.sawah === 'kering') { if (!window.MUD) { const mn = new Node(ST.gx.cached('mud', () => box(240, .04, 90))); mn.tint = [.36, .25, .17]; mn.noShadow = true; mn.p = [0, .0, -46.3]; window.MUD = mn; } dyn.push(window.MUD); }
  let wr = Object.assign({}, world, { look }); if (world.name === 'sawah' && s.sawah === 'kering') wr.water = [];
  if (s.kabut !== undefined) wr.look = Object.assign({}, wr.look, { fogD: wr.look.fogD * s.kabut });
  const kb = kilatBadai(gt, t, s), kl = s.efek === 'kilat' ? (t >= (s.kilatT || 0) * dur ? Math.max(0, 1 - (t - (s.kilatT || 0) * dur) / .25) * .8 : 0) : 0, flash = Math.max(kb, kl);
  const q = s.cuaca === 'badai' ? 1 : 0, ps = s.denyut ? Math.max(0, Math.sin(t * s.denyut) * .5) : 0;
  ST.renderFrame({ world: wr, dyn, cam, time: gt, focus: dist, aper: cam.aper, maxR: 7, bloom: s.bloom ?? .30, rays: s.sinar ?? .38, skyCoc: .22, flash, chroma: flash > .2 ? flash * .02 : (s.chroma || 0), pulse: ps, sat: s.sat, con: s.kontras, grade: s.warna ? ({ hangat: [1.06, 1.0, .9], dingin: [.9, .98, 1.08], ceria: [1.04, 1.04, .96], pudar: [1, 1, 1] }[s.warna] || undefined) : undefined });
  return { s, dur, gt, info, focusPos };
}

// ---- snapshot frame terakhir scene lama (untuk transisi)
function ensureSnap(i) {
  if (TR.captured() === i) return; const d = SB.scenes[i].durasi; renderGL(i, Math.max(0, d - 1 / 60)); TR.capture($('gl'), i);
}

window.drawFrame = (si, t) => {
  const s0 = SB.scenes[si], tr = si > 0 && s0.trans && s0.trans.jenis !== 'potong' ? s0.trans : null, lama = tr ? (tr.lama || .55) : 0, inTr = tr && t < lama;
  if (inTr) ensureSnap(si - 1);
  const { s, dur, gt, info, focusPos } = renderGL(si, t); UI.begin();
  const scr = (id, dy = 0) => { const h = CHARS[id].headWorld(); h[1] += dy; return ST.project(h); };
  // ------- overlay
  for (const a of (s.aktor || [])) {
    const inf = info[a.id]; if (!inf) continue; const [sx, sy] = scr(a.id, .18);
    if (a.label) UI.label(a.id, a.label, sx, sy - 30, a.warnaLabel);
    const k = clamp(inf.mt / .25);
    if (inf.act === 'tertawa') UI.emote('ha' + a.id, (Math.floor(gt * 4) % 2) ? 'HA HA!' : 'HA HA', sx + (info[a.id].a.hadap < 0 ? -190 : 190), sy + 10, 1, Math.sin(gt * 9) * 7, 'ha');
    if (inf.act === 'kaget') UI.emote('ex' + a.id, '!', sx, sy - 70, k, Math.sin(gt * 30) * 5, 'ex');
    if (inf.act === 'heran') UI.emote('hr' + a.id, '?', sx, sy - 70, k, Math.sin(gt * 9) * 6, 'ex');
    if (inf.act === 'takut') UI.emote('tk' + a.id, '!!', sx, sy - 70, k, Math.sin(gt * 40) * 6, 'ex');
    if (inf.act === 'pikir') UI.thought(a.id, sx, sy, gt);
    if (a.stiker) { const st = a.stiker, kk = (t - (st.mulai ?? .2) * dur) / .35; if (kk > 0) UI.stiker({ ikon: st.ikon, x: (sx + (st.dx ?? 130)) / 1080, y: (sy + (st.dy ?? -60)) / 1920, ukuran: st.ukuran, rot: st.rot }, clamp(kk), 'stk' + a.id + (st.ikon || ''), t); }
  }
  if (s.bubble && info[s.bubble.oleh]) { const [sx, sy] = scr(s.bubble.oleh, .08); UI.bubble(s.bubble.teks.replace(/^["“]|["”]$/g, ''), sx, sy, (t - dur * (s.bubble.mulai ?? .15)) / .35); }
  (s.props || []).forEach((p, i) => { if (p.jenis === 'teks') UI.card({ jenis: 'starburst', teks: p.teks, sub: p.sub, mulai: p.mulai ?? .2, x: .5, y: .3 }, t, dur, 100 + i); });
  (s.kartu || []).forEach((c, i) => UI.card(c, t, dur, i));
  UI.caption(s.narasi, t, dur); UI.hide();
  LYR.draw(FXCTX, gt, t, dur, s, si);
  if (inTr) { let pos = null; if (tr.fokus && info[tr.fokus]) { const [sx, sy] = scr(tr.fokus, .1); pos = [sx, sy]; } else if (tr.x !== undefined) pos = [tr.x * 1080, (tr.y ?? .5) * 1920]; TR.draw(TRCTX, tr.jenis, t / lama, gt, pos); }
  else TRCTX.clearRect(0, 0, 1080, 1920);
  return true;
};
