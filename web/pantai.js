'use strict';
// ============================================================================
// pantai.js — dunia "pantai bakau" (pesisir utara Jawa): pasir + lumpur landai ke laut, hutan bakau
// berakar tunjang, kelapa, dermaga, rumah panggung nelayan, perahu cadik, pulau & gunung di cakrawala.
// Ditambah: preset cahaya (pagi / siang / senja / badai / malam / cerah) dan elemen "ambien" dinamis
// (busa ombak, perahu berayun, camar, kepiting, layar jauh) yang murni fungsi waktu.
// ============================================================================
const PASIR_Y = 0.10;   // tinggi pasir tempat tokoh berdiri
const LAUT_Y = 0.0;

// ---------------------------------------------------------------- preset cahaya
const _look = o => Object.assign({ shore: 1, waterShal: mixc(o.waterDeep, [.30, .80, .74], .55), wave: 1.4, ink: [.10, .07, .16], rayCol: [1, .8, .55], cloud: 0, cloudDark: 0, vig: 1.15, sat: 1.12, con: 1.07, grade: [1, 1, 1] }, o, { sunDir: V.norm(o.sunDir), keyDir: V.norm(o.keyDir), rimDir: V.norm(o.rimDir || o.sunDir) });
const LOOKS = {
  pagi: _look({ zen: [.16, .34, .70], mid: [.58, .74, .92], hor: [1, .83, .64], sunCol: [1, .92, .72], sunDir: [.30, .17, -.94], keyDir: [-.42, .62, .60], keyCol: [1.12, 1.0, .86],
    amb: [.60, .70, .90], ground: [.58, .48, .40], rimCol: [1, .80, .55], fogCol: [.86, .80, .76], fogD: .0125, waterDeep: [.04, .38, .44], rayCol: [1, .84, .62] }),
  siang: _look({ zen: [.10, .34, .82], mid: [.50, .74, .96], hor: [.86, .94, 1], sunCol: [1, .96, .84], sunDir: [.15, .62, -.76], keyDir: [-.35, .8, .48], keyCol: [1.22, 1.12, .96],
    amb: [.60, .72, .96], ground: [.56, .52, .44], rimCol: [.9, .9, 1], fogCol: [.80, .90, .96], fogD: .010, waterDeep: [.02, .42, .52], rayCol: [1, .95, .8], sat: 1.2 }),
  senja: _look({ zen: [.10, .09, .32], mid: [.44, .30, .58], hor: [1, .66, .40], sunCol: [1, .86, .58], sunDir: [.13, .15, -.98], keyDir: [-.5, .58, .64], keyCol: [1.15, .98, .80],
    amb: [.52, .54, .80], ground: [.44, .34, .38], rimCol: [1, .72, .42], fogCol: [.82, .58, .60], fogD: .0150, waterDeep: [.08, .22, .30] }),
  badai: _look({ zen: [.09, .11, .17], mid: [.22, .27, .34], hor: [.42, .48, .54], sunCol: [.5, .56, .62], sunDir: [.1, .2, -.97], keyDir: [-.3, .7, .55], keyCol: [.62, .68, .78],
    amb: [.36, .42, .54], ground: [.26, .27, .30], rimCol: [.5, .62, .85], fogCol: [.36, .42, .49], fogD: .030, waterDeep: [.03, .12, .17], waterShal: [.10, .24, .27], wave: 2.6, rayCol: [.5, .58, .68], cloud: .34, cloudDark: .85, sat: .85, con: 1.12 }),
  malam: _look({ zen: [.02, .03, .09], mid: [.06, .08, .18], hor: [.14, .17, .30], sunCol: [.35, .45, .75], sunDir: [.2, .3, -.93], keyDir: [-.3, .7, .55], keyCol: [.34, .42, .72],
    amb: [.16, .20, .36], ground: [.10, .11, .18], rimCol: [.4, .55, .95], fogCol: [.10, .13, .22], fogD: .024, waterDeep: [.01, .05, .10], waterShal: [.03, .08, .14], wave: 2.2, rayCol: [.3, .4, .7], cloud: .3, cloudDark: .9, sat: .9 }),
  cerah: _look({ zen: [.12, .38, .80], mid: [.60, .80, .96], hor: [1, .90, .72], sunCol: [1, .94, .76], sunDir: [-.25, .22, -.94], keyDir: [-.4, .66, .60], keyCol: [1.18, 1.06, .90],
    amb: [.66, .76, .94], ground: [.60, .52, .44], rimCol: [1, .85, .6], fogCol: [.88, .86, .84], fogD: .0105, waterDeep: [.03, .45, .50], rayCol: [1, .88, .66], sat: 1.22, cloud: .1 }),
};
function mixLook(a, b, k) {
  const o = {}; for (const key in a) { const x = a[key], y = b[key]; o[key] = Array.isArray(x) ? x.map((v, i) => lerp(v, y[i], k)) : (typeof x === 'number' ? lerp(x, y, k) : x); }
  o.sunDir = V.norm(o.sunDir); o.keyDir = V.norm(o.keyDir); o.rimDir = V.norm(o.rimDir); return o;
}

// ---------------------------------------------------------------- bangun-bangun
function palmP(B, x, z, h, lean, seed, y0, crown = 11) {
  const r = rng(seed), rr = (a, b) => a + (b - a) * r(), side = (r() - .5) * .08, N = 12, pts = [[x, y0 - .1, z]];
  for (let i = 1; i <= N; i++) { const s = i / N; pts.push([x + lean * h * s * s, y0 + h * s, z + side * h * s * s]); }
  for (let i = 0; i < N; i++) { const s0 = i / N, s1 = (i + 1) / N; B.tube('trunk', pts[i], pts[i + 1], .21 - .09 * s0, .21 - .09 * s1, i % 2 ? [.42, .32, .24] : [.52, .40, .29], 8); }
  const top = pts[N];
  for (let f = 0; f < crown; f++) {
    const th = f / crown * 2 * PI + r() * .5, L = rr(3.0, 3.9), droop = rr(.55, 1.0), up = rr(.5, 1.0), dx = Math.cos(th), dz = Math.sin(th), sx = -dz, sz = dx, NS = 16, rib = [];
    for (let i = 0; i <= NS; i++) { const s = i / NS; rib.push([top[0] + dx * L * s * .82, top[1] + .15 + L * (up * s - droop * s * s * .95) * .85, top[2] + dz * L * s * .82]); }
    for (let i = 1; i <= NS; i++) {
      const s = i / NS, p = rib[i], q = rib[i - 1], ll = (.55 + 1.25 * Math.sin(PI * clamp(s * .9 + .1))) * (1 - .15 * s), al = V.norm(V.sub(p, q));
      for (const sd of [-1, 1]) {
        const out = V.norm(V.add(V.mul([sx * sd, 0, sz * sd], .85), [0, -.52, 0])), tip = V.add(V.add(p, V.mul(out, ll)), V.mul(al, ll * .45)), c0 = [.10, .30, .17], c1 = mixc([.34, .60, .28], [.58, .78, .34], s * .8);
        B.tri('foliage', p, V.add(p, V.mul(al, .22)), tip, c0, c0, c1, V.norm([0, .9, 0]), .3 * s, .3 * s, .55 + .6 * s);
      }
    }
  }
  for (let k = 0; k < 4; k++) B.prim('trunk', sphere(.14, 8, 6), M.T(top[0] + rr(-.25, .25), top[1] - .15, top[2] + rr(-.25, .25)), [.50, .46, .22]);
}

function hutP(B, x, z, ry, sc, roofCol, pile = 1.25, y0 = 0) {   // rumah panggung; pile = panjang tiang di bawah lantai
  const m0 = M.mul(M.T(x, y0, z), M.mul(M.RY(ry), M.S(sc, sc, sc))), P = (a, b, c) => M.pt(m0, [a, b, c]);
  const place = (g, a, b, c, col, emis = 0, rot = null) => { let m = M.T(a, b, c); if (rot) m = M.mul(m, M.mul(M.RY(rot[1] || 0), M.mul(M.RX(rot[0] || 0), M.RZ(rot[2] || 0)))); B.prim('solid', g, M.mul(m0, m), col, emis); };
  const wood = [.64, .46, .30], dark = [.34, .24, .17], fl = pile;
  for (const [px, pz] of [[-1.4, -1.1], [1.4, -1.1], [-1.4, 1.1], [1.4, 1.1], [0, -1.1], [0, 1.1]]) B.tube('solid', P(px, -.6, pz), P(px, fl, pz), .085 * sc, .085 * sc, dark, 7);
  place(box(3.3, .14, 2.7), 0, fl + .03, 0, [.56, .40, .27]);
  place(box(3.0, 1.5, 2.4), 0, fl + .85, 0, wood);
  for (let i = 0; i < 6; i++) place(box(3.02, .035, 2.42), 0, fl + .25 + i * .25, 0, [.52, .37, .25]);
  place(box(.8, 1.15, .06), -.6, fl + .70, 1.21, dark);
  place(box(.64, .56, .06), .85, fl + 1.0, 1.21, [.25, .17, .12]); place(box(.5, .42, .07), .85, fl + 1.0, 1.23, [1, .80, .46], .9);
  place(box(3.4, .1, 1.0), 0, fl + .03, 1.85, [.54, .38, .26]);
  for (const sd of [-1, 1]) place(box(4.0, .14, 2.05), 0, fl + 2.3, sd * .9, roofCol, 0, [sd * -.62, 0, 0]);
  place(box(4.05, .16, .22), 0, fl + 2.87, 0, mulc(roofCol, .8));
  B.tri('solid', P(-1.5, fl + 1.6, 1.2), P(1.5, fl + 1.6, 1.2), P(0, fl + 2.83, 1.2), wood, wood, wood, V.norm(M.nrm(M.nm(m0), [0, 0, 1])));
  B.tri('solid', P(-1.5, fl + 1.6, -1.2), P(1.5, fl + 1.6, -1.2), P(0, fl + 2.83, -1.2), wood, wood, wood, V.norm(M.nrm(M.nm(m0), [0, 0, -1])));
}

// bakau (Rhizophora) — satu pohon berukuran satuan (tinggi ≈ 1) sebagai Geo tunggal, dipakai statis & dinamis
function gTube(g, a, b, r0, r1, col, seg = 6, sway = 0) {
  const d = V.sub(b, a), L = V.len(d); if (L < 1e-5) return; const dn = V.mul(d, 1 / L);
  let u = V.norm(V.cross(dn, Math.abs(dn[1]) < .95 ? [0, 1, 0] : [1, 0, 0])); const w = V.cross(dn, u), base = g.n, sl = (r0 - r1) / L, nl = Math.hypot(1, sl);
  for (let k = 0; k < 2; k++) for (let j = 0; j <= seg; j++) {
    const th = 2 * PI * j / seg, rad = [u[0] * Math.cos(th) + w[0] * Math.sin(th), u[1] * Math.cos(th) + w[1] * Math.sin(th), u[2] * Math.cos(th) + w[2] * Math.sin(th)];
    const p = k ? V.add(b, V.mul(rad, r1)) : V.add(a, V.mul(rad, r0)), n = V.norm(V.add(V.mul(rad, 1 / nl), V.mul(dn, sl / nl))); g.vert(p, n, col, 0, sway);
  }
  for (let j = 0; j < seg; j++) { const i0 = base + j, i1 = i0 + 1, i2 = i0 + seg + 1, i3 = i2 + 1; g.tri(i0, i2, i3); g.tri(i0, i3, i1); }
}
function bakauGeo(seed, daun = 1) {
  const g = new Geo(), r = rng(seed), rr = (a, b) => a + (b - a) * r(), brown = [.40, .29, .22], brown2 = [.50, .37, .27];
  gTube(g, [0, .34, 0], [rr(-.04, .04), .80, rr(-.04, .04)], .045, .028, brown, 7);
  const n = 8 + (r() * 4 | 0);
  for (let i = 0; i < n; i++) {   // akar tunjang melengkung keluar
    const a = i / n * 2 * PI + rr(-.35, .35), d = rr(.30, .55), hh = rr(.26, .46), ca = Math.cos(a), sa = Math.sin(a);
    const p0 = [ca * .02, hh, sa * .02], p1 = [ca * d * .5, hh * .72, sa * d * .5], p2 = [ca * d * .85, hh * .28, sa * d * .85], p3 = [ca * d, -.03, sa * d];
    gTube(g, p0, p1, .022, .017, brown2, 5); gTube(g, p1, p2, .017, .014, brown, 5); gTube(g, p2, p3, .014, .010, brown, 5);
  }
  const NB = Math.round((8 + (r() * 3 | 0)) * daun);
  for (let i = 0; i < NB; i++) {   // rimbun daun: bola gepeng bergelombang hijau mengilap
    const a = r() * 2 * PI, d = rr(0, .34), y = rr(.66, 1.02), c = mixc([.14, .36, .16], [.40, .62, .22], r() * r() + (y - .66)), s = rr(.13, .24);
    g.add(sphere(1, 9, 6), M.mul(M.T(Math.cos(a) * d, y, Math.sin(a) * d), M.S(s * 1.25, s * .8, s * 1.25)), c);
  }
  for (let i = 0; i < g.v.length; i += STRIDE) if (g.v[i + 1] > .6) g.v[i + 10] = clamp((g.v[i + 1] - .55) * 1.6, 0, 1);   // goyang di bagian atas
  return g;
}
function bakauStatic(B, x, z, h, seed, y0 = 0) {
  const src = bakauGeo(seed), nm = null, m = M.mul(M.T(x, y0, z), M.S(h, h, h)), dst = B.geo('foliage', x, z), base = dst.n, N = M.nm(m);
  for (let k = 0; k < src.v.length; k += STRIDE) { const p = M.pt(m, [src.v[k], src.v[k + 1], src.v[k + 2]]), n = M.nrm(N, [src.v[k + 3], src.v[k + 4], src.v[k + 5]]); dst.v.push(p[0], p[1], p[2], n[0], n[1], n[2], src.v[k + 6], src.v[k + 7], src.v[k + 8], 0, src.v[k + 10]); }
  for (const i of src.i) dst.i.push(base + i);
}

// perahu cadik: lambung ramping, kanopi, dua lengan bambu & cadik pelampung
function makePerahu(gx, o = {}) {
  const m = (k, fn) => gx.cached(k, fn), mk = (mesh, p) => Object.assign(new Node(mesh), p), root = new Node(), body = root.add(new Node());
  const c1 = o.warna ? hex(o.warna) : [.85, .26, .20], c2 = o.warna2 ? hex(o.warna2) : [.96, .94, .88];
  const hull = body.add(mk(m('pr_h', () => lathe([[0, -1, 0, -1], [.30, -.88, .8, -.6], [.50, -.5, 1, -.2], [.54, -.05, 1, 0], [.50, .25, .9, .2], [.42, .5, .5, .8], [.2, .7, .3, .9]], 18)), { tint: c1, outline: .006 }));
  hull.r = [0, 0, PI / 2]; hull.s = [.34, 2.0, .50]; hull.p = [0, .20, 0];
  const rim = body.add(mk(m('pr_r', () => cylinder(.5, .5, .06, 24)), { tint: c2, outline: .004 })); rim.r = [PI / 2, 0, 0]; rim.s = [.46 * 1.0, 3.7, .30 * 1.3]; rim.p = [0, .46, -1.0]; rim.visible = false;
  const stripe = body.add(mk(m('pr_s', () => box(3.7, .07, .62)), { tint: c2 })); stripe.p = [0, .43, 0];
  const deck = body.add(mk(m('pr_d', () => box(3.1, .05, .58)), { tint: [.62, .45, .28] })); deck.p = [0, .40, 0];
  const can = body.add(mk(m('pr_c', () => box(.8, .5, .56)), { tint: [.95, .78, .30], outline: .005 })); can.p = [-1.05, .66, 0]; can.tint = c2; can.s = [.8, .8, .9];
  const roof = body.add(mk(m('pr_t', () => box(1.2, .06, .8)), { tint: [.2, .5, .62], outline: .004 })); roof.p = [-1.05, .96, 0]; roof.tint = c1; roof.s = [.72, 1, .9]; roof.r = [0, 0, .04];
  for (const s of [-1, 1]) {
    const arm = body.add(mk(m('pr_a', () => cylinder(.025, .025, 2.35, 6)), { tint: [.72, .6, .32] })); arm.r = [PI / 2, 0, 0]; arm.p = [.35 + s * .6, .44, .0]; arm.visible = false;
    const bar = body.add(mk(m('pr_b', () => cylinder(.03, .03, 2.1, 6)), { tint: [.72, .6, .32], outline: .003 })); bar.r = [PI / 2, 0, 0]; bar.p = [.35 + s * .6, .5, -1.05];
  }
  const flt = body.add(mk(m('pr_f', () => capsule(.10, 3.0, 10)), { tint: c2, outline: .005 })); flt.r = [0, 0, PI / 2]; flt.p = [0, .12, 1.3 * (o.sisi || 1)];
  for (const px of [-.9, .9]) { const bam = body.add(mk(m('pr_g', () => cylinder(.025, .025, 1.3, 6)), { tint: [.72, .6, .32] })); bam.p = [px, .15, .62 * (o.sisi || 1)]; bam.r = [PI / 2 * -(o.sisi || 1) * .98, 0, 0]; bam.s = [1, 1, 1]; }
  const flag = body.add(mk(m('pr_fl', () => box(.5, .25, .02)), { tint: [.9, .12, .14], emis: .1 })); flag.s = [.55, .55, 1]; flag.p = [-1.2, 1.7, 0];
  const pole = body.add(mk(m('pr_pl', () => cylinder(.02, .02, 1.5, 6)), { tint: [.5, .36, .22] })); pole.p = [.6, .45, 0];
  flag.p = [.95, 1.58, 0];
  for (const sg of [-1, 1]) { const tip = body.add(mk(m('pr_tip', () => capsule(.09, .5, 8)), { tint: c1, outline: .004 })); tip.r = [0, 0, sg * (PI / 2 - .7)]; tip.p = [sg * 1.78, .5, 0]; }
  root.body = body; return root;
}

// ---------------------------------------------------------------- dunia
function buildPantai(gx) {
  const B = new Batch(gx), R = rng(20261207), rr = (a, b) => a + (b - a) * R(), look = LOOKS.pagi, nodes = [];
  // ---- medan: pasir kering -> pasir basah -> lumpur -> landai ke laut
  const sm = k => { k = clamp(k); return k * k * (3 - 2 * k); };
  const H = (x, z) => { let y = PASIR_Y; if (z < -3.0) y -= .30 * sm((-3.0 - z) / 3.6); if (z > 9) y += sm((z - 9) / 12) * .9 + Math.sin(x * .3) * .06 * sm((z - 9) / 6); return y; };
  const mudK = (x, z) => sm(1 - Math.abs(x) / 9) * sm((z + 4.2) / 1.6) * sm((2.4 - z) / 2.6) + sm(1 - Math.abs(x) / 15) * .35 * sm((z + 4) / 1.5) * sm((-.2 - z) / 2);
  const C = (x, z, y) => {
    const n = Math.sin(x * 2.1 + z * 1.3) * .03 + Math.sin(x * 7.3 - z * 5.1) * .02, dry = [.92 + n, .78 + n, .56 + n], wet = [.66, .52, .38], mud = [.47, .37, .28];
    let c = mixc(dry, wet, sm((.8 - z) / 3.8)); c = mixc(c, mud, clamp(mudK(x, z) * 1.15)); if (y < -.02) c = mixc(c, [.30, .30, .26], clamp(-y * 3)); return c;
  };
  const TILE = 24, step = .45;
  for (let tx = -36; tx < 36; tx += TILE) for (let tz = -9; tz < 24; tz += TILE) {
    const g = new Geo(), nx = Math.ceil(TILE / step), nz = Math.ceil(Math.min(TILE, 24 - tz) / step), id = [], e = .2;
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = tx + i * step, z = tz + j * step, y = H(x, z), n = V.norm([-(H(x + e, z) - H(x - e, z)) / (2 * e), 1, -(H(x, z + e) - H(x, z - e)) / (2 * e)]); id.push(g.vert([x, y, z], n, C(x, z, y), 0, 0)); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = id[j * (nx + 1) + i], b = a + 1, c = a + nx + 1, d = c + 1; g.tri(a, c, d); g.tri(a, d, b); }
    const nd = new Node(gx.mesh(g)); nd.world = M.id(); nd.cull = true; nd.uvEmis = true; nodes.push(nd);
  }
  B.prim('solid', box(500, .3, 80), M.T(0, -.45, 12), [.50, .42, .32]); B.prim('solid', box(500, .6, 130), M.T(0, .12, 95), [.55, .62, .30]);   // dasar & daratan jauh
  // pasir: kerikil, kulit kerang, bintang laut, kayu apung, jejak kaki, genangan
  for (let i = 0; i < 520; i++) { const x = rr(-14, 14), z = rr(-3, 8), k = R(); if (Math.abs(x) < 1.6 && z > -.5 && z < 3 && R() < .8) continue;
    B.prim('solid', sphere(1, 7, 5), M.mul(M.T(x, PASIR_Y + .005, z), M.S(rr(.03, .1), rr(.02, .05), rr(.03, .1))), k < .5 ? [.78, .70, .58] : k < .8 ? [.64, .58, .52] : [.9, .85, .78]); }
  for (let i = 0; i < 60; i++) { const x = rr(-8, 8), z = rr(-2.4, 7), c = [[.98, .78, .74], [.96, .92, .80], [.88, .66, .52], [.78, .82, .92]][i % 4]; B.prim('solid', cylinder(0, .06, .07, 8), M.mul(M.T(x, PASIR_Y + .003, z), M.mul(M.RY(rr(0, 6)), M.RZ(rr(.9, 1.5)))), c, .1); }
  for (let i = 0; i < 9; i++) { const x = rr(-6, 6), z = rr(-1.5, 5), cx = Math.cos(rr(0, 6)), sx = Math.sin(rr(0, 6)); for (let a = 0; a < 5; a++) B.tube('solid', [x, PASIR_Y + .012, z], [x + Math.cos(a * 1.2566 + cx) * .12, PASIR_Y + .012, z + Math.sin(a * 1.2566 + cx) * .12], .028, .008, [.95, .55, .35], 5); }
  for (let i = 0; i < 6; i++) { const x = rr(-9, 9), z = rr(1.8, 6.5); B.tube('trunk', [x, PASIR_Y + .06, z], [x + rr(-.9, .9), PASIR_Y + .07, z + rr(-.4, .4)], .06, .045, [.62, .5, .38], 6); }
  for (let i = 0; i < 28; i++) { const x = rr(-1.4, 1.4) + (i % 2 ? .35 : -.35) * 0, z = 7 - i * .35; B.prim('solid', disc(.06, 8), M.mul(M.T(x + (i % 2 ? .12 : -.12), PASIR_Y + .004, z), M.S(1, 1, 1.7)), [.55, .42, .30]); }
  for (let i = 0; i < 70; i++) { const x = rr(-12, 12), z = rr(-3.4, -.3); B.prim('solid', disc(rr(.1, .45), 10), M.mul(M.T(x, PASIR_Y + .006 + R() * .002, z), M.S(rr(1, 2.4), 1, rr(.5, 1))), [.42, .50, .52], .22); }
  for (let i = 0; i < 40; i++) { const x = rr(-12, 12), z = rr(-3.4, -.4); B.prim('solid', cylinder(.012, .03, .22, 6), M.T(x, PASIR_Y, z), [.34, .30, .22]); }   // lubang & sisa akar
  // rumput pantai (blur di bingkai depan) + pandan laut
  const tuft = (x, z, hmin, hmax, nb = 7, y0 = PASIR_Y) => { const h0 = rr(hmin, hmax); for (let k = 0; k < nb; k++) blade(B, 'foliage', x + rr(-.08, .08), z + rr(-.08, .08), h0 * rr(.6, 1.2), rr(.014, .026), rr(0, 2 * PI), [.38, .46, .20], [rr(.70, .84), rr(.78, .86), rr(.38, .46)], .6, y0); };
  for (let i = 0; i < 130; i++) { const x = rr(-14, 14), z = rr(2.8, 9); if (Math.abs(x) < 2.0 && z < 5.5 && R() < .85) continue; tuft(x, z, .15, .6, 5); }
  for (const sx of [-1, 1]) for (let i = 0; i < 50; i++) tuft(sx * rr(1.5, 3.0), rr(3.4, 5.2), .5, 1.05, 6);
  for (let x = -16; x < 16; x += .5) if (R() < .5) tuft(x + rr(-.2, .2), rr(8, 12), .25, .7, 5, H(x, 9));
  // ---- kelapa
  [[-2.5, -.9, 8.5, .10], [2.7, -.4, 9.5, -.10], [-5.4, -1.6, 10, .05], [5.8, -2.0, 9.5, -.06], [-8.8, -.6, 9, .12], [9.6, 1.0, 10.5, -.08], [-1.5, 11, 8, .04], [4, 13, 9, -.05], [-9, 12, 8.5, .08], [12, 8, 9, -.1]]
    .forEach((p, i) => palmP(B, p[0], p[1], p[2], p[3], p[3] > 0 ? 300 + i * 41 : 700 + i * 29, H(p[0], p[1]), 10));
  // ---- hutan bakau lebat di kiri-kanan & kejauhan (di air dangkal)
  const stand = (cx, cz, w, d, n, h0, h1) => { for (let i = 0; i < n; i++) { const x = cx + rr(-w, w), z = cz + rr(-d, d); bakauStatic(B, x, z, rr(h0, h1), 900 + i * 7 + Math.floor(cx * 3), Math.max(LAUT_Y, H(x, z))); } };
  stand(-9, -8, 5.5, 4, 16, 2.0, 3.2); stand(9.5, -9, 5.5, 4, 16, 2.0, 3.2); stand(-20, -14, 9, 6, 22, 2.4, 3.6); stand(21, -15, 9, 6, 22, 2.4, 3.6);
  stand(-38, -26, 12, 10, 24, 2.6, 4.0); stand(40, -26, 12, 10, 24, 2.6, 4.0); stand(0, -62, 30, 8, 26, 2.8, 4.2);
  // ---- dermaga kayu
  { const x0 = 3.3, w = 1.1; for (let i = 0; i < 26; i++) B.prim('solid', box(w, .06, .22), M.T(x0, .46, -3.2 - i * .3), mulc([.62, .46, .30], .85 + (i % 3) * .08));
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) B.tube('solid', [x0 + s * w / 2, -.7, -3.5 - i * .9], [x0 + s * w / 2, .8, -3.5 - i * .9], .06, .06, [.36, .27, .19], 6);
    for (const s of [-1, 1]) B.prim('solid', box(.06, .05, 8.2), M.T(x0 + s * w / 2, .8, -7.5), [.45, .33, .22]); }
  // ---- rumah panggung di tepi & atas air
  hutP(B, -6.6, -10.4, .4, 1.25, [.72, .30, .22], 1.4, 0); hutP(B, 12.5, -13, -.3, 1.2, [.30, .42, .54], 1.4, 0); hutP(B, -14, -17, .2, 1.3, [.66, .28, .2], 1.4, 0);
  hutP(B, 15, -20, -.45, 1.2, [.42, .30, .20], 1.4, 0); hutP(B, -7.5, 5.8, .5, 1.1, [.70, .32, .22], 1.2, PASIR_Y); hutP(B, 8.5, 6.8, -.4, 1.2, [.34, .44, .56], 1.2, PASIR_Y);
  for (let i = 0; i < 7; i++) hutP(B, rr(-22, 22), rr(16, 28), rr(-.5, .5), 1.2, [[.7, .3, .2], [.4, .28, .18], [.3, .42, .52]][i % 3], .5, H(0, 18));
  for (let i = 0; i < 14; i++) palmP(B, rr(-26, 26), rr(13, 30), rr(8, 12), (R() - .5) * .14, 400 + i * 29, H(0, 16), 10);
  // ---- tiang bendera merah putih (di dermaga) — kecil
  { const px = 3.3, pz = -3.2; B.tube('solid', [px, .5, pz], [px, 3.6, pz], .03, .025, [.78, .78, .8], 6); B.prim('solid', box(.95, .32, .02), M.T(px + .5, 3.4, pz), [.9, .1, .12], .15); B.prim('solid', box(.95, .32, .02), M.T(px + .5, 3.08, pz), [1, 1, 1], .25); }
  // ---- laut + cakrawala
  const water = [];
  { const g = new Geo(), a = g.vert([-300, 0, -2.2], [0, 1, 0], [1, 1, 1]), b = g.vert([300, 0, -2.2], [0, 1, 0], [1, 1, 1]), c = g.vert([300, 0, -400], [0, 1, 0], [1, 1, 1]), d = g.vert([-300, 0, -400], [0, 1, 0], [1, 1, 1]);
    g.tri(a, b, c, false); g.tri(a, c, d, false); const n = new Node(gx.mesh(g)); n.world = M.id(); water.push(n); }
  const ridge = (z, amp, col, ph, step = 4, x0 = -190, x1 = 190, base = .2) => { const g = B.geo('far', 0, z), pts = [];
    for (let x = x0; x <= x1; x += step) { const h = amp * (.45 + .30 * Math.sin(x * .021 + ph) + .20 * Math.sin(x * .057 + ph * 2.3) + .10 * Math.sin(x * .14 + ph * 5)); pts.push([x, Math.max(h, 2) * (x1 - x0 > 300 ? 1 : 1)]); }
    for (let i = 0; i < pts.length - 1; i++) { const [xa, ha] = pts[i], [xb, hb] = pts[i + 1], b0 = g.n, cT = mixc(col, [1, .8, .66], .24);
      g.v.push(xa, -4, z, 0, .4, 1, col[0], col[1], col[2], 0, 0, xa, ha, z, 0, .4, 1, cT[0], cT[1], cT[2], 0, 0, xb, hb, z, 0, .4, 1, cT[0], cT[1], cT[2], 0, 0, xb, -4, z, 0, .4, 1, col[0], col[1], col[2], 0, 0); g.i.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3); } };
  ridge(-210, 22, [.40, .50, .62], 1.0, 4, -120, 40); ridge(-260, 40, [.46, .54, .70], 2.4, 5, -40, 220); ridge(-330, 60, [.54, .60, .76], 4.1, 6, -240, 240);
  { const g = B.geo('far', 60, -190); const cone = (cx, cz, r, h, col) => { for (let k = 0; k < 16; k++) { const a0 = k / 16 * 2 * PI, a1 = (k + 1) / 16 * 2 * PI, cT = mixc(col, [1, .82, .66], .3); g.v.push(cx + Math.cos(a0) * r, -2, cz + Math.sin(a0) * r, 0, .6, 1, col[0], col[1], col[2], 0, 0, cx + Math.cos(a1) * r, -2, cz + Math.sin(a1) * r, 0, .6, 1, col[0], col[1], col[2], 0, 0, cx, h, cz, 0, 1, 0, cT[0], cT[1], cT[2], 0, 0); const b0 = g.n - 3; g.i.push(b0, b0 + 1, b0 + 2); } };
    cone(70, -240, 60, 52, [.42, .48, .66]); }   // gunung berapi jauh
  const statics = B.nodes().concat(nodes); statics.forEach(n => { if (n.wind > 0) n.noShadow = true; });
  return { look, looks: LOOKS, statics, water, shadowCenter: [0, 0, -1], shadowR: 10, levY: PASIR_Y, name: 'pantai', ambient: makeAmbient(gx) };
}

// ---------------------------------------------------------------- unsur dinamis dunia (fungsi waktu global gt)
function makeAmbient(gx) {
  const nodes = [], m = (k, fn) => gx.cached(k, fn), mk = (mesh, p) => Object.assign(new Node(mesh), p);
  // busa ombak di garis pantai (3 lapis maju-mundur)
  const foam = [0, 1, 2].map(i => { const n = mk(m('busa', () => box(70, .012, .16)), { tint: [1, 1, 1], emis: .9, noShadow: true, alpha: .0 }); nodes.push(n); return n; });
  const lacing = [0, 1, 2, 3, 4, 5].map(i => { const n = mk(m('busa2', () => box(.9, .012, .12)), { tint: [1, 1, 1], emis: .9, noShadow: true, alpha: 0 }); nodes.push(n); return n; });
  // perahu bergoyang (jauh) + layar kecil di cakrawala
  const boats = [[-4.2, -14, 1.2, '#2a6fb0', '#f3ecdc', 1], [5.2, -19, -1.9, '#e0aa28', '#f3ecdc', 1], [-12, -32, .6, '#d44b3a', '#f3ecdc', -1], [14, -41, 2.4, '#2f9a62', '#f3ecdc', 1], [1.5, -58, 1.6, '#c8312b', '#f3ecdc', -1]].map(([x, z, ry, c1, c2, sd]) => {
    const b = makePerahu(gx, { warna: c1, warna2: c2, sisi: sd }); b.p = [x, 0, z]; b.r = [0, ry, 0]; const s = 1.1 + Math.abs(z) * .01; b.s = [s, s, s]; nodes.push(b); return { b, x, z, ry }; });
  const sails = [0, 1, 2].map(i => { const n = new Node(), h = n.add(mk(m('layar_h', () => box(1.4, .22, .5)), { tint: [.3, .22, .18] })); h.p = [0, .1, 0]; const s = n.add(mk(m('layar_s', () => { const g = new Geo(); const a = g.vert([-.4, .2, 0], [0, 0, 1], [1, 1, 1]), b = g.vert([-.4, 1.9, 0], [0, 0, 1], [1, 1, 1]), c = g.vert([.9, .2, 0], [0, 0, 1], [.95, .85, .7]); g.tri(a, b, c, false); g.tri(a, c, b, false); return g; }), { tint: i % 2 ? [.98, .94, .86] : [.95, .55, .35], emis: .35 })); n.s = [3, 3, 3]; nodes.push(n); return n; });
  // camar
  const gulls = [0, 1, 2, 3, 4].map(i => { const root = new Node(), body = root.add(mk(m('g_b', () => capsule(.05, .22, 8)), { tint: [1, 1, 1], outline: .004 })); body.r = [0, 0, PI / 2]; const wings = [-1, 1].map(s => { const piv = root.add(new Node()); const w = piv.add(mk(m('g_w', () => sphere(1, 8, 6)), { tint: [.96, .96, .98], outline: .004 })); w.s = [.07, .012, .30]; w.p = [0, 0, s * .28]; return { piv, s }; });
    const hd = root.add(mk(m('g_h', () => sphere(.045, 8, 6)), { tint: [1, 1, 1] })); hd.p = [.16, .02, 0]; const bk = root.add(mk(m('g_k', () => cylinder(0, .02, .08, 6)), { tint: [1, .7, .15] })); bk.r = [0, 0, -PI / 2]; bk.p = [.22, .01, 0]; root.s = [1.7, 1.7, 1.7]; nodes.push(root); return { root, wings, i }; });
  // kepiting
  const crabs = [0, 1, 2, 3].map(i => { const root = new Node(), b = root.add(mk(m('k_b', () => sphere(1, 10, 7)), { tint: [.92, .38, .22], outline: .004 })); b.s = [.09, .045, .065]; b.p = [0, .045, 0];
    for (const s of [-1, 1]) { const e = root.add(mk(m('k_e', () => sphere(.014, 6, 5)), { tint: [1, 1, 1] })); e.p = [.05, .105, s * .03]; const c = root.add(mk(m('k_c', () => sphere(1, 8, 6)), { tint: [.98, .46, .26], outline: .003 })); c.s = [.045, .03, .035]; c.p = [.1, .06, s * .09];
      for (let l = 0; l < 3; l++) { const lg = root.add(mk(m('k_l', () => cylinder(.006, .006, .09, 4)), { tint: [.8, .3, .18] })); lg.p = [-.03 + l * .035, .035, s * .07]; lg.r = [s * .9, 0, 0]; } }
    root.s = [1.7, 1.7, 1.7]; nodes.push(root); return { root, i, claws: [] }; });
  return { nodes, update(gt, W) {
    foam.forEach((n, i) => { const ph = gt * .55 + i * 2.1, u = ph % (2 * PI), k = (Math.sin(u) * .5 + .5); n.p = [0, .045 + i * .002, -4.05 - k * .55 - i * .16]; n.alpha = (.25 + .55 * (1 - Math.abs(Math.sin(u))) ) * (1 - i * .22); n.s = [1, 1, .6 + .6 * (1 - k)]; });
    lacing.forEach((n, i) => { const ph = gt * .5 + i * 1.3, k = (Math.sin(ph) * .5 + .5); n.p = [-6 + i * 2.3 + Math.sin(gt * .3 + i) * .5, .046, -4.35 - k * .6]; n.alpha = .55 * (1 - Math.abs(Math.sin(ph))); n.s = [1.5 + Math.sin(ph + i) * .6, 1, 1]; });
    boats.forEach((o, i) => { const b = o.b, w = Math.sin(gt * (.9 + i * .13) + i * 2); b.p[1] = .02 + w * .045; b.r = [Math.sin(gt * .7 + i) * .035, o.ry + Math.sin(gt * .31 + i) * .06, w * .05]; });
    sails.forEach((n, i) => { const x = lerp(-60, 60, (((gt * (.004 + i * .002) + i * .37) % 1 + 1) % 1)); n.p = [x, .05, -120 - i * 30]; n.r = [0, 0, Math.sin(gt * .5 + i) * .02]; });
    gulls.forEach(g => { g.root.visible = !W.badai; const T = 26 + g.i * 4.5, u = ((gt + g.i * 7.3) % T) / T, x = lerp(-14, 14, u) * (g.i % 2 ? -1 : 1), y = 6.2 + g.i * .7 + Math.sin(gt * .8 + g.i) * .5, z = -10 - g.i * 5.5 + Math.sin(u * 6) * 2, fl = Math.sin(gt * (7 + g.i * .6) + g.i) * .55;
      g.root.p = [x, y, z]; g.root.r = [0, (g.i % 2 ? PI : 0) + Math.sin(u * 6) * .15, Math.sin(gt * .8 + g.i) * .12]; g.wings.forEach(w => { w.piv.r = [w.s * fl, 0, 0]; }); });
    crabs.forEach(c => { const T = 9, u = ((gt * .8 + c.i * 2.3) % T) / T, side = Math.sin(u * 2 * PI), x = (c.i - 1.5) * 2.0 + side * 1.0; c.root.p = [x, PASIR_Y, -1.9 - c.i * .35]; c.root.r = [0, PI / 2 * (Math.cos(u * 2 * PI) > 0 ? 1 : -1) * 1 + (c.i % 2) * .3, Math.sin(gt * 18 + c.i) * .04]; });
  } };
}
