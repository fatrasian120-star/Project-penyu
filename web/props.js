'use strict';
// ============================================================================
// props.js — benda dinamis: ikan (berenang/melompat + riak), padi, guci, peti, papan, koin, dll.
// Semua mengembalikan {node, update(t, tScene)} dan boleh menambah node anak (riak) lewat extra.
// ============================================================================
function makeFish(gx, seed, tintMain, helm) {
  const R = rng(seed), root = new Node(), body = root.add(new Node());
  const m = (k, fn) => gx.cached(k, fn), OL = .004;
  const main = tintMain || [1, .50, .16], belly = [1, .86, .7];
  const b = body.add(Object.assign(new Node(m('fbody', () => sphere(1, 14, 10))), { tint: main, outline: OL })); b.s = [.17, .075, .06];
  const bl = body.add(Object.assign(new Node(m('fbelly', () => sphere(1, 12, 8))), { tint: belly })); bl.p = [.01, -.03, 0]; bl.s = [.14, .05, .05];
  const patch = body.add(Object.assign(new Node(m('fpatch', () => sphere(1, 10, 8))), { tint: [1, .98, .94] })); patch.p = [-.03, .045, .018]; patch.s = [.06, .03, .03];
  const tail = body.add(new Node()); tail.p = [-.15, 0, 0]; {
    const tl = tail.add(Object.assign(new Node(m('ftail', () => lathe([[.0, 0, 1, 0], [.05, -.1, 1, 0], [.0, -.16, 0, -1]], 10))), { tint: mixc(main, [1, .8, .5], .3), outline: OL })); tl.r = [0, 0, PI / 2]; tl.s = [1, .15, 1]; tl.p = [-.0, 0, 0]; }
  const fin = body.add(Object.assign(new Node(m('ffin', () => cylinder(0, .035, .08, 8))), { tint: mixc(main, [1, .7, .4], .3) })); fin.p = [0, .06, 0]; fin.s = [1.3, 1, .25];
  for (const s of [-1, 1]) {
    const e = body.add(Object.assign(new Node(m('feye', () => sphere(1, 8, 6))), { tint: [1, 1, 1] })); e.p = [.1, .022, s * .045]; e.s = [.018, .018, .012];
    const pu = body.add(Object.assign(new Node(m('fpup', () => sphere(1, 6, 5))), { tint: [.05, .04, .06] })); pu.p = [.108, .022, s * .052]; pu.s = [.01, .01, .008];
    const pf = body.add(Object.assign(new Node(m('fpec', () => sphere(1, 8, 6))), { tint: mixc(main, [1, .8, .5], .4) })); pf.p = [.04, -.03, s * .06]; pf.s = [.04, .012, .025]; pf.r = [0, 0, -.4];
  }
  if (helm) { const hm = body.add(Object.assign(new Node(m('fhelm', () => sphere(1, 10, 6))), { tint: [1, .85, .1], outline: OL })); hm.p = [.075, .062, 0]; hm.s = [.055, .036, .055]; hm.r = [0, 0, -.25];
    const br = body.add(Object.assign(new Node(m('fbrim', () => cylinder(.065, .065, .006, 12))), { tint: [1, .75, .05] })); br.p = [.083, .045, 0]; br.r = [0, 0, -.25]; }
  return { root, tail, body };
}

function makeRipple(gx) { const n = new Node(gx.cached('ripple', () => ring(.9, 1.0, 40, [1, 1, 1]))); n.tint = [1, 1, 1]; n.emis = .8; n.noShadow = true; n.alpha = 0; n.visible = false; return n; }

class FishProp {
  constructor(gx, spec, i) {
    this.f = makeFish(gx, 900 + i * 13 + (spec.seed || 0), spec.warna ? hex(spec.warna) : null, spec.helm); this.node = this.f.root; this.spec = spec; this.i = i;
    this.ripples = [makeRipple(gx), makeRipple(gx)]; this.extra = this.ripples;
    this.sc = (spec.skala || 1) * 2.4;
    if (spec.hama) { this.bugs = spec.hama.map((h, k) => { const n = new Node(), R = rng(31 + k), body = new Node(gx.cached('bug', () => sphere(1, 8, 6))); body.tint = h.jenis === 'gulma' ? [.25, .62, .18] : [.55, .12, .08]; body.outline = .004; body.s = h.jenis === 'gulma' ? [.07, .02, .05] : [.035, .028, .045]; n.add(body);
      if (h.jenis !== 'gulma') for (const sx of [-1, 1]) { const w = new Node(gx.cached('bugw', () => disc(1, 8))); w.tint = [.9, .92, 1]; w.s = [.035, 1, .018]; w.p = [sx * .03, .03, 0]; w.r = [0, 0, sx * .5]; n.add(w); }
      return n; }); this.extra = this.extra.concat(this.bugs); this.burst = makeRipple(gx); this.extra.push(this.burst); }
    if (spec.kotoran) { this.pel = []; for (let k = 0; k < 4; k++) { const n = new Node(gx.cached('pel', () => sphere(1, 6, 5))); n.tint = [.45, .3, .15]; n.s = [.06, .06, .06]; n.noShadow = true; const g = new Node(gx.cached('pelg', () => sphere(1, 6, 5))); g.tint = [.5, 1, .35]; g.emis = .9; g.noShadow = true; g.s = [.05, .05, .05]; this.pel.push({ n, g }); this.extra.push(n, g); } }
  }
  route(t) {
    const s = this.spec, r = s.rute, ph = this.i * 1.9 + (s.seed || 0), per = r.per || 8, u = (((t * (r.v || 1) + ph) / per) % 1 + 1) % 1, q = u < .5 ? u * 2 : (1 - u) * 2, sm_ = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
    let h = 0; if (u < .03) h = PI + PI * sm_((u + .03) / .06); else if (u < .47) h = 0; else if (u < .53) h = PI * sm_((u - .47) / .06); else if (u < .97) h = PI; else h = PI + PI * sm_((u - .97) / .06);
    return { u, q, h };
  }
  updateRoute(t, W) {
    const s = this.spec, r = s.rute, { u, q, h } = this.route(t), x0 = W.wx(r.x0), x1 = W.wx(r.x1), z = (r.z ?? -2.4) + Math.sin(t * 1.3 + this.i) * .06;
    const x = x0 + (x1 - x0) * q; let pitch = 0;
    if (this.bugs) { this.burst.visible = false;
      s.hama.forEach((hm, k) => { const b = this.bugs[k], eaten = u >= .5 || q >= hm.x, grow = Math.min(1, Math.max(0, u / .1)), bx = x0 + (x1 - x0) * hm.x;
        b.visible = !eaten; b.p = [bx, W.waterY + (hm.jenis === 'gulma' ? .02 : .2 + Math.sin(t * 5 + k) * .03), z + (hm.dz || 0)]; b.s = [grow, grow, grow]; b.r = [0, t * 2 + k, 0];
        const d = q - hm.x; if (u < .5 && Math.abs(d) < .05) { pitch = .55 * (1 - Math.abs(d) / .05); }
        if (u < .5 && d >= 0 && d < .09) { const kk = d / .09; this.burst.visible = true; this.burst.alpha = (1 - kk) * .8; const sc = .08 + kk * .35; this.burst.p = [bx, W.waterY + .02, z]; this.burst.s = [sc, 1, sc]; } });
    }
    const hd = [Math.cos(h), -Math.sin(h)];
    this.node.p = [x, W.waterY + (s.y || 0), z]; this.node.r = [0, h, 0]; this.node.s = [this.sc, this.sc, this.sc];
    this.f.body.r = [0, 0, pitch]; this.f.tail.r = [0, Math.sin(t * 9 + this.i) * .55, 0]; this.f.body.p[1] = Math.sin(t * 2 + this.i) * .008;
    for (const rr of this.ripples) rr.visible = false;
    { const rr = this.ripples[0], k = (t * .8 + this.i) % 1; rr.visible = true; rr.alpha = (1 - k) * .25; const sc = .08 + k * .3; rr.p = [x - hd[0] * .1, W.waterY + .012, z - hd[1] * .1]; rr.s = [sc, 1, sc]; }
    if (this.pel) this.pel.forEach((pl, k) => { const T = 1.3, tt = t - k * T / 4, age = ((tt % T) + T) % T, em = tt - age, rt = this.route(em), xe = x0 + (x1 - x0) * rt.q - Math.cos(rt.h) * .3 * this.sc * .25, ze = (r.z ?? -2.4) + Math.sin(em * 1.3 + this.i) * .06;
      pl.n.visible = em > 0 && age < 1.0; pl.n.p = [xe, W.waterY + .02 - age * .12, ze]; pl.n.alpha = Math.max(0, 1 - age / 1.0) * .95; pl.n.s = [.065, .055, .065];
      pl.g.visible = em > 0 && age > .5 && age < 1.3; const ga = (age - .5) / .8; pl.g.p = [xe + Math.sin(k * 3) * .05, W.waterY + .05 + ga * .35, ze + .1]; pl.g.alpha = Math.max(0, 1 - ga); pl.g.s = [.055, .055, .055]; });
  }
  update(t, ts, W) {
    if (this.spec.rute) return this.updateRoute(t, W);
    const s = this.spec, cx = W.wx(s.x), cz = s.z !== undefined ? s.z : -1.6 + (s.dy || -100) / 60, ph = this.i * 1.9 + (s.seed || 0), rad = .55 + (this.i % 3) * .18;
    const w = (.55 + (this.i % 2) * .15) * (s.hadap < 0 ? -1 : 1), a = t * w + ph, x = cx + Math.cos(a) * rad, z = cz + Math.sin(a) * rad * .6;
    const heading = Math.atan2(-Math.sin(a) * rad * .6 * w, Math.cos(a) * -1 * rad * w * -1 * -1) ;
    // arah gerak = turunan posisi
    const dx = -Math.sin(a) * rad * w, dz = Math.cos(a) * rad * .6 * w; const yaw = Math.atan2(-dz, dx);
    let y = .0, pitch = 0, jump = 0;
    if (s.lompat) { const T = 3.6, u = ((t + ph) % T) / .85; if (u < 1) { jump = 1; y = Math.sin(u * PI) * .8; pitch = (u - .5) * 2.0; } }
    this.node.p = [x, W.levY * 0 + y + W.waterY, z]; this.node.r = [0, yaw, 0]; this.node.s = [this.sc, this.sc, this.sc];
    this.f.body.r = [0, 0, pitch]; this.f.tail.r = [0, Math.sin(t * 9 + ph) * .55, 0]; this.f.body.p[1] = Math.sin(t * 2 + ph) * .008;
    // riak: lompat & mendarat
    const rp = this.ripples;
    for (const r of rp) r.visible = false;
    if (s.lompat) { const T = 3.6, k = ((t + ph) % T); for (const [idx, t0] of [[0, 0], [1, .85]]) { const kk = (k - t0) / 1.2; if (kk > 0 && kk < 1) { const r = rp[idx]; r.visible = true; r.alpha = (1 - kk) * .75; const sc = .1 + kk * .9; r.p = [x + (idx ? dx * .3 : 0), W.waterY + .012, z]; r.s = [sc, 1, sc]; r.r = [0, 0, 0]; } } }
    else { const r = rp[0]; const k = (t * .7 + ph) % 1; r.visible = true; r.alpha = (1 - k) * .28; const sc = .08 + k * .38; r.p = [x - dx * .05, W.waterY + .012, z - dz * .05]; r.s = [sc, 1, sc]; }
  }
}

class SimpleProp {
  constructor(gx, spec, i) {
    this.spec = spec; this.extra = []; const k = spec.jenis, sc = spec.skala || 1, n = this.node = new Node();
    const m = (key, fn) => gx.cached(key, fn), mk = (mesh, o) => Object.assign(new Node(mesh), o);
    const col = spec.warna ? hex(spec.warna) : null;
    if (k === 'padi') {
      const g = new Geo(), r = rng(77 + i);
      for (let b = 0; b < 26; b++) { const ph = r() * 2 * PI, h = .55 + r() * .35, lean = .12 + r() * .25, w = .028;
        const ux = -Math.sin(ph) * w, uz = Math.cos(ph) * w, tx = Math.cos(ph) * h * lean, tz = Math.sin(ph) * h * lean, c0 = [.14, .36, .14], c1 = [.62, .82, .3];
        const a0 = g.vert([ux, 0, uz], [0, 1, 0], c0, 0, 0), a1 = g.vert([-ux, 0, -uz], [0, 1, 0], c0, 0, 0), a2 = g.vert([tx, h, tz], [0, 1, 0], c1, 0, 1); g.tri(a0, a1, a2, false);
        if (b % 3 === 0) { const sp = g.vert([tx, h, tz], [0, 1, 0], [.95, .78, .3], 0, 1), sp2 = g.vert([tx * 1.3 + .02, h * .85, tz * 1.3], [0, 1, 0], [.95, .78, .3], 0, 1), sp3 = g.vert([tx * 1.6, h * .9, tz * 1.6 + .02], [0, 1, 0], [.9, .7, .25], 0, 1); g.tri(sp, sp2, sp3, false); } }
      const nd = new Node(m('padiprop' + i, () => g)); nd.cull = false; nd.wind = .06; nd.s = [sc * 1.3, sc * 1.3, sc * 1.3]; n.add(nd); this.wind = true;
    } else if (k === 'guci') {
      const pot = mk(m('guci', () => lathe([[.0, 0, 0, -1], [.22, .02, .9, -.3], [.4, .28, 1, 0], [.36, .55, .8, .6], [.2, .72, .4, .9], [.19, .8, 1, 0], [.25, .86, 1, 0]], 22)), { tint: col || [.78, .45, .25], outline: .008 }); pot.s = [sc, sc, sc]; n.add(pot);
    } else if (k === 'peti') {
      n.add(mk(m('petibox', () => box(.8, .5, .55)), { tint: col || [.6, .4, .24], outline: .008 })).p = [0, .25, 0];
      const lid = n.add(mk(m('petilid', () => box(.84, .14, .6)), { tint: mixc(col || [.6, .4, .24], [1, .85, .6], .2), outline: .008 })); lid.p = [0, .57, 0];
      n.add(mk(m('petilock', () => box(.1, .14, .04)), { tint: [1, .8, .25] })).p = [0, .46, .29]; n.s = [sc, sc, sc];
    } else if (k === 'koin') {
      for (let c = 0; c < (spec.jumlah || 6); c++) { const co = n.add(mk(m('koin', () => cylinder(.2, .2, .035, 20)), { tint: col || [1, .8, .22], outline: .006 })); co.p = [Math.sin(c * 2.1) * .015, .035 * c, 0]; co.r = [0, c * .6, 0]; } n.s = [sc, sc, sc];
    } else if (k === 'bola') { n.add(mk(m('bola', () => sphere(.28, 16, 12)), { tint: col || [.9, .35, .28], outline: .008 })).p = [0, .28, 0]; n.s = [sc, sc, sc]; }
    else if (k === 'batu') { const b = n.add(mk(m('batu', () => sphere(1, 12, 9)), { tint: col || [.55, .52, .6], outline: .008 })); b.p = [0, .22 * sc, 0]; b.s = [.5 * sc, .32 * sc, .4 * sc]; }
    else if (k === 'meja') { n.add(mk(m('mejatop', () => box(1.3, .09, .7)), { tint: col || [.55, .36, .22], outline: .008 })).p = [0, .75, 0]; for (const sx of [-1, 1]) for (const sz of [-1, 1]) n.add(mk(m('mejaleg', () => box(.08, .72, .08)), { tint: [.4, .26, .16] })).p = [sx * .56, .36, sz * .26]; n.s = [sc, sc, sc]; }
    else if (k === 'papan') {
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const x = cv.getContext('2d'); x.fillStyle = '#e9d2a0'; x.fillRect(0, 0, 512, 256); x.strokeStyle = '#5a3a1e'; x.lineWidth = 14; x.strokeRect(7, 7, 498, 242);
      x.fillStyle = '#2b1a10'; x.font = 'bold 74px Poppins, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; const L = (spec.teks || '').split('\n'); L.forEach((l, ii) => x.fillText(l, 256, 128 + (ii - (L.length - 1) / 2) * 84));
      const tex = gx.texture(cv, false);
      n.add(mk(m('papanpost', () => cylinder(.04, .04, 1.4, 8)), { tint: [.4, .27, .16] }));
      const bd = n.add(mk(m('papanbd', () => box(1.2, .6, .06)), { tint: [1, 1, 1], tex, outline: .008 })); bd.p = [0, 1.5, 0]; bd.texScale = [-1, 1]; n.s = [sc, sc, sc];
    }
  }
  update(t, ts, W) {
    const s = this.spec, x = W.wx(s.x), z = s.z !== undefined ? s.z : .55; let y = W.levY;
    if (s.jenis === 'padi') { y = W.levY; } this.node.p = [x, y, z];
    if (s.anim === 'jatuh') this.node.p[1] += (1 - ease((ts - (s.mulai || .3)) / .6)) * 6;
    if (s.anim === 'muncul') { const k = back((ts - (s.mulai || .2)) / .45); this.node.s = [k, k, k]; }
    if (s.anim === 'goyang') this.node.r = [0, 0, Math.sin(t * 6) * .06];
    if (s.anim === 'melayang') this.node.p[1] += .3 + Math.sin(t * 3) * .1;
  }
}
// ---- hutan bakau yang tumbuh (barisan pohon; ukuran naik dari `tumbuh[0]` ke `tumbuh[1]` selama mulai..akhir)
class BakauProp {
  constructor(gx, spec, i) {
    this.spec = spec; this.node = new Node(); this.extra = []; const n = spec.n || 6, R = rng(40 + i * 7 + (spec.seed || 0)); this.ts = [];
    for (let k = 0; k < n; k++) { const v = k % 3, nd = Object.assign(new Node(gx.cached('bakau' + v, () => bakauGeo(31 + v * 5))), { outline: .004, wind: .09, cull: false }); this.extra.push(nd); this.ts.push({ nd, jx: R() - .5, jz: R() - .5, sz: .82 + R() * .36, ry: R() * 6.28 }); }
  }
  update(t, ts, W) {
    const s = this.spec, n = this.ts.length, [g0, g1] = s.tumbuh || [1, 1], k = ease((ts / W.dur - (s.mulai || 0)) / Math.max(.02, (s.akhir ?? 1) - (s.mulai || 0))), g = lerp(g0, g1, k) * (s.skala || 1);
    this.ts.forEach((q, i) => { const u = n > 1 ? i / (n - 1) : .5, x = lerp(s.x0, s.x1, u) + q.jx * (s.sebar ?? .06), z = (s.z ?? -2) + q.jz * (s.dalam ?? 1.2), sc = Math.max(.001, g * q.sz), tg = s.dunia ? x : W.wx(x);
      q.nd.p = [tg, W.levY - .02 * 0 + (z < -3 ? -.12 : 0), z]; q.nd.r = [0, q.ry, Math.sin(t * .9 + i) * .012]; q.nd.s = [sc, sc, sc]; q.nd.visible = g > .02; });
  }
}
// ---- bibit/tunas bakau yang ditancapkan satu per satu
class TunasProp {
  constructor(gx, spec, i) { this.spec = spec; this.node = new Node(); this.extra = []; this.ks = (spec.pos || []).map(() => { const k = buildTool(gx, 'tunas'); k.visible = true; this.extra.push(k); return k; }); }
  update(t, ts, W) { const s = this.spec; this.ks.forEach((k, i) => { const t0 = ((s.mulai || 0) * W.dur) + i * (s.jeda ?? .45), a = back((ts - t0) / .35), [x, z] = s.pos[i]; k.visible = ts >= t0; const sc = Math.max(.001, a) * (s.skala || 1) * 1.15; k.p = [W.wx(x), W.levY - .01, z]; k.s = [sc, sc, sc]; k.r = [0, i * 1.7, Math.sin(t * 1.5 + i) * .02]; }); }
}
// ---- perahu cadik (diam di pasir, atau mengambang & berayun)
class PerahuProp {
  constructor(gx, spec, i) { this.spec = spec; this.extra = []; this.node = makePerahu(gx, spec); }
  update(t, ts, W) { const s = this.spec, sc = (s.skala || 1) * 1.0, w = s.goyang ? Math.sin(t * 1.3) : 0; this.node.p = [W.wx(s.x), (s.laut ? 0 : W.levY) + (s.y || 0) + w * .04, s.z ?? -1.6]; this.node.r = [0, s.rot || 0, w * .04]; this.node.s = [sc, sc, sc]; }
}
// ---- ombak besar: dinding air bergulung maju dari laut; tingginya diredam saat melewati sabuk bakau (zA..zB)
class OmbakProp {
  constructor(gx, spec, i) {
    this.spec = spec; this.node = new Node(); this.extra = [];
    const mk = () => { const g = new Geo(), W2 = 9, NX = 36,
        P = [[-7, 0], [-5, .12], [-3.4, .38], [-2.2, .85], [-1.3, 1.4], [-.6, 1.9], [0, 2.2], [.6, 2.25], [1.15, 2.05], [1.55, 1.7], [1.7, 1.3], [1.45, 1.1], [1.0, 1.2], [.55, 1.05], [.15, .65], [.05, .25], [.3, 0]], N = P.length;
      for (let j = 0; j <= NX; j++) { const x = -W2 + 2 * W2 * j / NX, hv = .86 + .16 * Math.sin(x * .45 + 1) + .08 * Math.sin(x * 1.3), lip = .8 + .3 * Math.sin(x * .9 + 2);
        for (let k = 0; k < N; k++) { const [z0, y0] = P[k], z = z0 > .6 ? .6 + (z0 - .6) * lip : z0, p0 = P[Math.max(k - 1, 0)], p1 = P[Math.min(k + 1, N - 1)], tz = p1[0] - p0[0], ty = p1[1] - p0[1], nl = Math.hypot(tz, ty) || 1;
          const nn = V.norm([0, tz / nl, -ty / nl]), u = k / (N - 1), top = k <= 10, h = y0 * hv, fo = clamp((y0 - 1.55) / .6) * (top ? 1 : .6) * (.65 + .35 * Math.sin(x * 2.7 + k)) + (k >= 8 && k <= 11 ? .5 : 0);
          let col = top ? mixc([.02, .26, .34], [.12, .60, .64], clamp(y0 / 2.0)) : mixc([.16, .62, .62], [.35, .85, .76], clamp(1 - y0 / 1.3));
          col = mixc(col, [.97, 1, 1], clamp(fo)); g.vert([x, h, z], nn, col, 0, 0); } }
      for (let j = 0; j < NX; j++) for (let k = 0; k < N - 1; k++) { const a = j * N + k, b = a + N, c = a + 1, d = b + 1; g.tri(a, b, d, false); g.tri(a, d, c, false); g.tri(a, d, b, false); g.tri(a, c, d, false); }
      return g; };
    this.wave = Object.assign(new Node(gx.cached('ombak2', mk)), { tint: [1, 1, 1], emis: .16, noShadow: true, cull: false }); this.extra.push(this.wave);
    const R = rng(91); this.sp = []; for (let q = 0; q < 26; q++) { const n = Object.assign(new Node(gx.cached('mist', () => sphere(1, 8, 6))), { tint: [1, 1, 1], emis: .9, noShadow: true, alpha: .8 }); this.extra.push(n); this.sp.push({ n, a: R(), b: R(), c: R(), d: R() }); }
  }
  update(t, ts, W) {
    const s = this.spec, u = clamp((ts / W.dur - (s.mulai || 0)) / Math.max(.02, (s.akhir ?? 1) - (s.mulai || 0))), k = ease(u), z = lerp(s.z0 ?? -22, s.z1 ?? -2.2, k), zA = s.zA ?? -9, zB = s.zB ?? -3, red = s.redam ?? .66;
    const dm = 1 - red * ease(clamp((z - zA) / (zB - zA))), h = (s.tinggi ?? 2.2) * dm * (u < .02 ? 0 : 1), vis = u > 0 && u < 1.0;
    this.wave.visible = vis; this.wave.p = [0, 0, z]; this.wave.s = [1, Math.max(.01, h / 2.2), 1 + (1 - dm) * .2];
    this.sp.forEach(q => { const age = clamp((z - zA) / (zA - zB) * -1 + 0, 0, 2); const ph = ((ts * (.8 + q.a * .4) + q.b) % 1), on = vis && z > (s.zA ?? -9) - 1 && u < .98;
      q.n.visible = on; if (!on) return; const x = (q.c - .5) * 24, y = (h * .85 + ph * 1.6 * (.4 + q.d)) * (1 - ph * .3) + ph * (1 - ph) * 2, sc = (.05 + q.d * .08) * (1 - ph * .6);
      q.n.p = [x, Math.max(0, y), z + (q.b - .5) * 1.2 + ph * .5]; q.n.s = [sc, sc, sc]; q.n.alpha = .85 * (1 - ph); });
  }
}

// ---- sarang penyu: gundukan pasir, jejak dari laut, kayu tanda, telur (gali) dan pasir bergerak saat menetas
class SarangProp {
  constructor(gx, spec, i) {
    this.spec = spec; this.node = new Node(); this.extra = []; const R = rng(57), m = (k, fn) => gx.cached(k, fn), add = n => { this.extra.push(n); return n; };
    this.mound = add(Object.assign(new Node(m('smound', () => sphere(1, 16, 8))), { tint: [.86, .72, .48], noShadow: false })); this.mound.s = [.42, .07, .36];
    this.hole = add(Object.assign(new Node(m('shole', () => disc(1, 18))), { tint: [.30, .20, .12], noShadow: true }));
    this.eggs = []; for (let k = 0; k < 16; k++) { const a = R() * 6.28, r = Math.sqrt(R()) * .15; this.eggs.push({ n: add(Object.assign(new Node(m('segg', () => sphere(1, 10, 8))), { tint: [.98, .94, .84], emis: .05, outline: .006 })), x: Math.cos(a) * r, z: Math.sin(a) * r * .8, y: R() * .03, d: R() }); }
    this.stick = add(Object.assign(new Node(m('sstick', () => cylinder(.018, .022, 1, 8))), { tint: [.55, .36, .2], outline: .004 }));
    this.flag = add(Object.assign(new Node(m('sflag', () => cylinder(.07, .07, .012, 3))), { tint: [1, .85, .15], outline: .004 }));
    this.trk = []; const nT = 14; for (let k = 0; k < nT; k++) for (const sx of [-1, 1]) this.trk.push({ n: add(Object.assign(new Node(m('strk', () => sphere(1, 8, 5))), { tint: [.5, .38, .24], noShadow: true })), k, sx });
    this.drag = add(Object.assign(new Node(m('sdrag', () => sphere(1, 8, 5))), { tint: [.62, .5, .33], noShadow: true }));
  }
  update(t, ts, W) {
    const s = this.spec, u = ts / W.dur, x = W.wx(s.x), z = s.z ?? -.4, y = W.levY, sc = s.skala || 1, gali = Array.isArray(s.gali) ? lerp(s.gali[0], s.gali[1], clamp(ts / W.dur)) : (s.gali ?? 0), moving = s.bergerak ? clamp((u - s.bergerak) / .3) : 0, wob = moving * Math.sin(t * 22) * .006;
    this.mound.p = [x, y - .02, z]; this.mound.s = [.42 * sc, (.075 + moving * .05 * (.5 + .5 * Math.sin(t * 9))) * sc, .36 * sc]; this.mound.r = [Math.sin(t * 17) * moving * .05, 0, wob * 8];
    this.hole.visible = gali > .02; this.hole.p = [x, y + .113 * sc / 1.7 * 1.0 + .0, z]; this.hole.s = [.2 * gali * sc, 1, .17 * gali * sc];
    this.eggs.forEach(q => { q.n.visible = gali > .3 && !s.sembunyiTelur; const sz = .05 * sc; q.n.p = [x + q.x * sc, y + .135 * sc / 1.7 + q.y * sc - (1 - gali) * .1, z + q.z * sc]; q.n.s = [sz, sz * 1.04, sz]; });
    this.stick.visible = !!s.kayu; const kt = s.kayu ? back((ts - (s.kayuT || 0)) / .35) : 0; this.stick.p = [x + .34 * sc, y - .04, z + .1]; this.stick.s = [1, .8 * kt + .001, 1]; this.stick.r = [0, 0, .08];
    this.flag.visible = !!s.kayu; this.flag.p = [x + .34 * sc + .05, y + .62 * kt, z + .1]; this.flag.s = [kt, kt, kt]; this.flag.r = [PI / 2, 0, 0.3];
    const tr = s.jejak ? 1 : 0, z1 = s.jejakDari ?? -3.0;
    this.trk.forEach(q => { q.n.visible = !!tr; const f = q.k / 13, zz = lerp(z1, z + .35, f); q.n.p = [x + q.sx * .2 + Math.sin(f * 3) * .05, y - .015, zz]; q.n.s = [.3, .03, .1]; q.n.r = [0, q.sx * .5 + .1, 0]; });
    this.drag.visible = !!tr; this.drag.p = [x, y - .02, (z1 + z + .35) / 2]; this.drag.s = [.09, .012, Math.abs(z + .35 - z1) / 2];
  }
}
// ---- tukik: kawanan penyu kecil berlari dari sarang ke laut mengikuti cahaya bulan
class TukikProp {
  constructor(gx, spec, i) {
    this.spec = spec; this.node = new Node(); this.extra = []; const n = spec.n || 14, R = rng(77), m = (k, fn) => gx.cached(k, fn); this.ks = [];
    for (let k = 0; k < n; k++) { const root = new Node(); root.visible = false; this.extra.push(root);
      const sh = root.add(Object.assign(new Node(m('tkshell', () => sphere(1, 12, 8))), { tint: [.30, .48, .30], emis: .12, outline: .005 })); sh.s = [.07, .032, .055]; sh.p = [0, .035, 0];
      const pl = root.add(Object.assign(new Node(m('tkpl', () => sphere(1, 10, 6))), { tint: [.85, .8, .6] })); pl.s = [.06, .018, .048]; pl.p = [0, .012, 0];
      const hd = root.add(Object.assign(new Node(m('tkhead', () => sphere(1, 10, 8))), { tint: [.42, .56, .34], emis: .1, outline: .004 })); hd.s = [.03, .026, .028]; hd.p = [.075, .035, 0];
      const fl = []; for (const sx of [-1, 1]) { const f = root.add(Object.assign(new Node(m('tkfl', () => sphere(1, 8, 5))), { tint: [.38, .52, .3], emis: .1, outline: .003 })); f.s = [.045, .01, .02]; f.p = [.03, .02, sx * .06]; fl.push({ f, sx }); }
      this.ks.push({ root, fl, d: R(), ph: R() * 6.28, dx: (R() - .5) * 2, sp: .75 + R() * .5 }); }
  }
  update(t, ts, W) {
    const s = this.spec, u = clamp((ts / W.dur - (s.mulai || 0)) / Math.max(.05, (s.akhir ?? 1) - (s.mulai || 0))), sc = s.skala || 1.3, x0 = W.wx(s.x), z0 = s.z0 ?? -.4, z1 = s.z1 ?? -3.2, sebar = s.sebar ?? 1.2;
    this.ks.forEach((q, i) => { const st = q.d * (s.tunda ?? .35), v = clamp((u - st) / Math.max(.05, 1 - (s.tunda ?? .35))) * q.sp, p = clamp(v), on = u > st && p < 1;
      q.root.visible = on; if (!on) return; const e = lerp(0, 1, p), zz = lerp(z0, z1, e), xx = x0 + q.dx * sebar * Math.sin(e * 1.6) + Math.sin(t * 6 + q.ph) * .02, yy = W.levY + Math.max(0, Math.sin(t * 14 + q.ph)) * .008, rise = clamp(p * 6);
      q.root.p = [xx, yy - (1 - rise) * .08, zz]; q.root.r = [0, -PI / 2 + Math.atan2(q.dx * sebar * Math.cos(e * 1.6) * 1.6, -(z1 - z0)) * -1 * .0 + q.dx * .25, Math.sin(t * 14 + q.ph) * .05]; const k2 = sc * rise; q.root.s = [k2, k2, k2];
      q.fl.forEach(o => { o.f.r = [Math.sin(t * 14 + q.ph + (o.sx > 0 ? 0 : PI)) * .8, 0, o.sx * .4]; }); });
  }
}

// ---- senter: badan + berkas cahaya kerucut; menyala lalu dimatikan pada fraksi `mati` (berkedip sebelum padam)
class SenterProp {
  constructor(gx, spec, i) {
    this.spec = spec; this.node = new Node(); this.extra = []; const m = (k, fn) => gx.cached(k, fn);
    this.body = Object.assign(new Node(m('snbody', () => cylinder(.03, .035, .2, 10))), { tint: [.25, .27, .32], outline: .004 }); this.head = Object.assign(new Node(m('snhead', () => cylinder(.055, .035, .06, 10))), { tint: [.9, .85, .4], emis: .3 });
    this.beam = Object.assign(new Node(m('snbeam', () => cylinder(.4, .02, 1.6, 20, [1, 1, 1], false))), { tint: [1, .95, .7], emis: 1, noShadow: true, alpha: .22, cull: false });
    this.extra.push(this.body, this.head, this.beam);
  }
  update(t, ts, W) {
    const s = this.spec, u = ts / W.dur, mati = s.mati ?? 2, on = u < mati ? 1 : 0, kedip = u > mati - .08 && u < mati ? (Math.sin(t * 40) > 0 ? 1 : .2) : on, rot = s.rot ?? 2.5, x = W.wx(s.x), y = (s.y ?? .5) + W.levY;
    for (const n of [this.body, this.head]) { n.p = [x, y, s.z ?? .3]; n.r = [0, 0, rot]; }
    this.head.p = [x - Math.sin(rot) * .2, y + Math.cos(rot) * .2, s.z ?? .3];
    this.beam.p = [x - Math.sin(rot) * .26, y + Math.cos(rot) * .26, s.z ?? .3]; this.beam.r = [0, 0, rot]; this.beam.visible = kedip > 0; this.beam.alpha = .2 * kedip; this.head.emis = .3 + kedip * .9;
  }
}
function makeProp(gx, spec, i) {
  switch (spec.jenis) {
    case 'bakau': return new BakauProp(gx, spec, i);
    case 'tunas': return new TunasProp(gx, spec, i);
    case 'perahu': return new PerahuProp(gx, spec, i);
    case 'ombak': return new OmbakProp(gx, spec, i);
    case 'sarang': return new SarangProp(gx, spec, i);
    case 'senter': return new SenterProp(gx, spec, i);
    case 'tukik': return new TukikProp(gx, spec, i);
  }
  return makeProp0(gx, spec, i);
}
function makeProp0(gx, spec, i) {
  switch (spec.jenis) {
    case 'ikan': return new FishProp(gx, spec, i);
    case 'parit': return new ParitProp(gx, spec, i);
    case 'tanah': return new TanahFx(gx, spec, i);
    case 'kabut': return new KabutFx(gx, spec, i);
    case 'hujan-ikan': return new HujanIkanFx(gx, spec, i);
    case 'karung': return new KarungProp(gx, spec, i);
    case 'hektar': return new HektarFx(gx, spec, i);
    case 'kios': return new KiosProp(gx, spec, i);
  }
  return new SimpleProp(gx, spec, i);
}
