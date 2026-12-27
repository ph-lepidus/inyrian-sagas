'use strict';
/* Geração do mapa (simetria de 120°, três bases) e busca de caminho. */
const N = 128, V = N + 1; let WD = null;
const mulb = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function genWorld(seed, mi) { for (let i = 0; i < 12; i++) { const w = tryWorld(seed + i * 7919, mi); if (w) { w.seed = seed; return WD = w; } } throw new Error('mapa'); }
function tryWorld(seed, mi) {
  const c = N / 2, R = mulb(seed), th = R() * TAU, sg = R() < .5 ? -1 : 1, K = TAU / 3, sd = R() * 1000 | 0;
  const hash = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s + sd, 1274126177); h = Math.imul(h ^ h >>> 13, 1103515245); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const vn = (x, y, s) => { const X = Math.floor(x), Y = Math.floor(y), u = sstep(0, 1, x - X), v = sstep(0, 1, y - Y); return lerp(lerp(hash(X, Y, s), hash(X + 1, Y, s), u), lerp(hash(X, Y + 1, s), hash(X + 1, Y + 1, s), u), v); };
  const ns = (x, y, s) => vn(x, y, s) * .65 + vn(x * 2.1 + 9, y * 2.1 + 5, s + 1) * .35, cs = [0, 1, 2].map(k => [Math.cos(k * K), Math.sin(k * K)]);
  const sym = (x, z, f, s) => { x -= c; z -= c; let t = 0; for (const [a, b] of cs) t += ns((x * a - z * b) * f + 200, (x * b + z * a) * f + 200, s); return (t / 3 - .5) * 1.75 + .5; };
  const pol = (r, a) => [c + Math.cos(a) * r, c + Math.sin(a) * r], tri = (r, d) => [0, 1, 2].map(k => pol(r, th + k * K + sg * d));
  const bases = tri(42, 0), main = tri(50.5, 0), nat = tri(47, .62), mid = tri(25, K / 2), small = tri(40, -.6), far = tri(54, K / 2), ctr = [c, c];
  const circ = [], roads = []; bases.forEach(p => circ.push([...p, 13.5])); main.forEach(p => circ.push([...p, 6])); nat.forEach(p => circ.push([...p, 8.5])); mid.forEach(p => circ.push([...p, 8])); small.forEach(p => circ.push([...p, 5.5])); far.forEach(p => circ.push([...p, 5])); circ.push([c, c, 10]);
  for (let k = 0; k < 3; k++) { const n = (k + 1) % 3, q = (k + 2) % 3, m1 = sg > 0 ? k : k, m0 = q; roads.push([bases[k], mid[m1]], [bases[k], mid[m0]], [mid[k], ctr], [bases[k], nat[k]], [bases[k], small[k]], [nat[k], far[k]], [nat[k], mid[m1]], [small[k], far[m0]], [bases[k], main[k]]); }
  const sD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
  const H = new Float32Array(V * V), spl = new Float32Array(V * V * 4), clr = new Float32Array(V * V), rdv = new Float32Array(V * V);
  for (let z = 0; z < V; z++) for (let x = 0; x < V; x++) {
    const i = z * V + x, wx = x + (ns(x * .13, z * .13, 50) - .5) * 7, wz = z + (ns(x * .13 + 40, z * .13, 51) - .5) * 7, r = Math.hypot(x - c, z - c);
    let cl = 0, bd = 0; for (const [a, b, q] of circ) { const d = Math.hypot(x - a, z - b); cl = Math.max(cl, 1 - sstep(q - 1.5, q + 2.5, d)); bd = Math.max(bd, (1 - sstep(q * .4, q * .85, d)) * .8); }
    let rd = 99; for (const [a, b] of roads) rd = Math.min(rd, sD(wx, wz, a, b)); const rv = 1 - sstep(1.7, 3.8, rd);
    const m = sstep(.6, .72, sym(x, z, .075, 10)), w = sstep(.40, .32, sym(x, z, .055, 20)), e = sstep(58.5, 62.5, r);
    let h = 1 + (sym(x, z, .05, 1) - .5) * 1.5 * (1 - cl); h = lerp(h, 3.6 + ns(x * .3, z * .3, 3) * 3, m * (1 - cl) * (1 - rv)); h = lerp(h, -1.25, w * (1 - cl) * (1 - m) * (1 - rv * .0)); if (rv > 0) h = lerp(h, clamp(h, -.12, 1.35), rv); h = lerp(h, 4.5 + ns(x * .2, z * .2, 4) * 4, e); h += (ns(x * .35, z * .35, 7) - .5) * .16;
    H[i] = h; clr[i] = cl; rdv[i] = rv; spl[i * 4] = Math.max(rv * .85, bd) * (1 - e); 
  }
  const blk = new Int32Array(N * N), tree = new Int16Array(N * N), hc = (x, z) => { const i = z * V + x; return [H[i], H[i + 1], H[i + V], H[i + V + 1]]; };
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) { const q = hc(x, z), a = Math.max(...q), b = Math.min(...q); if (x < 2 || z < 2 || x > N - 3 || z > N - 3 || Math.hypot(x + .5 - c, z + .5 - c) > 60.5 || a - b > .95 || b < -.42) blk[z * N + x] = -1; }
  const groves = []; for (let k = 0; k < 3; k++) { const a = th + k * K; for (const s of [1, -1]) groves.push([bases[k][0] + Math.cos(a + s * 1.35) * 11, bases[k][1] + Math.sin(a + s * 1.35) * 11, 3.5]); }
  for (let z = 1; z < N - 1; z++) for (let x = 1; x < N - 1; x++) {
    const j = z * N + x, i = z * V + x, X = x + .5, Z = z + .5; const r = Math.hypot(X - c, Z - c); let f = 0; if (r < 60 && blk[j]) continue; if (r > 66) continue;
    for (const [a, b, q] of groves) if (Math.hypot(X - a, Z - b) < q) f = .9; const fo = sym(X, Z, .085, 30);
    if (!f && clr[i] < .15 && rdv[i] < .12) { if (fo > .52) f = .82; let bd = 99; for (const b of bases) bd = Math.min(bd, Math.hypot(X - b[0], Z - b[1])); if (bd < 18.5) f = .82; if (r > 57) f = .8; } if (r > 60 && r < 66) f = .45;
    if (f && hash(x, z, 77) < f) { if (r < 60) { blk[j] = -2; tree[j] = 100; } else tree[j] = -1; } if (f) for (const o of [0, 1, V, V + 1]) spl[(i + o) * 4 + 1] = Math.max(spl[(i + o) * 4 + 1], .8);
  }
  // conectividade
  const seen = new Uint8Array(N * N), st = [(bases[0][1] | 0) * N + (bases[0][0] | 0)]; seen[st[0]] = 1; while (st.length) { const j = st.pop(); for (const d of [1, -1, N, -N]) { const k = j + d; if (k > 0 && k < N * N && !seen[k] && !blk[k]) { seen[k] = 1; st.push(k); } } }
  for (const p of [...bases, ...nat, ...mid, ...small, ...far, ctr]) if (!seen[(p[1] | 0) * N + (p[0] | 0)]) return null;
  const pos = new Float32Array(V * V * 3), nor = new Float32Array(V * V * 3); for (let z = 0; z < V; z++) for (let x = 0; x < V; x++) { const i = z * V + x, h = (a, b) => H[clamp(b, 0, N) * V + clamp(a, 0, N)]; pos.set([x, H[i], z], i * 3); nor.set(norm3([h(x - 1, z) - h(x + 1, z), 2, h(x, z - 1) - h(x, z + 1)]), i * 3); }
  const props = []; for (let i = 0; i < 5200; i++) { const x = 3 + R() * (N - 6), z = 3 + R() * (N - 6), j = (z | 0) * N + (x | 0), v = (z | 0) * V + (x | 0); if (blk[j] || spl[v * 4] > .35 || H[v] < .25) continue; const q = R(); props.push({ x, z, k: q < .72 ? 0 : q < .95 ? 1 : 2, s: .7 + R() * .8, a: R() * 6.3 }); }
  return { mi, N, H, spl, pos, nor, blk, tree, props, bases, main, nat, mid, small, far, ctr, th, reach: seen };
}
const hAt = (x, z) => { x = clamp(x, 0, N - .01); z = clamp(z, 0, N - .01); const X = x | 0, Z = z | 0, u = x - X, v = z - Z, i = Z * V + X, H = WD.H; return lerp(lerp(H[i], H[i + 1], u), lerp(H[i + V], H[i + V + 1], u), v); };
const cell = (x, z) => (z | 0) * N + (x | 0), blocked = (x, z) => x < 0 || z < 0 || x >= N || z >= N || WD.blk[cell(x, z)] !== 0;
const passes = (j, ig, ic) => { const b = WD.blk[j]; return b === 0 || (ig && b === ig) || (ic !== undefined && j === ic); };
function losWalk(x0, z0, x1, z1, ig, ic) { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / .35), px = -(z1 - z0) / (d || 1) * .32, pz = (x1 - x0) / (d || 1) * .32; for (let i = 1; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; if (!passes(cell(x, z), ig, ic)) return false; if (i < n - 1 && i > 1 && (!passes(cell(x + px, z + pz), ig, ic) || !passes(cell(x - px, z - pz), ig, ic))) return false; } return true; }
const PF = { g: new Float32Array(N * N), f: new Float32Array(N * N), from: new Int32Array(N * N), st: new Int32Array(N * N), cl: new Int32Array(N * N), s: 0, hp: new Int32Array(N * N * 2) };
function findPath(x0, z0, x1, z1, ig, ic) {
  const { g, f, from, st, cl, hp } = PF, s = ++PF.s, S = cell(x0, z0), tx = clamp(x1 | 0, 0, N - 1), tz = clamp(z1 | 0, 0, N - 1), T = tz * N + tx; let n = 0, best = S, bh = 1e9, ex = 0;
  const h = j => { const dx = Math.abs(j % N - tx), dz = Math.abs((j / N | 0) - tz); return (dx + dz - .586 * Math.min(dx, dz)) * 1.001; };
  const up = i => { const v = hp[i]; while (i > 0) { const p = i - 1 >> 1; if (f[hp[p]] <= f[v]) break; hp[i] = hp[p]; i = p; } hp[i] = v; }, dn = () => { const v = hp[0]; let i = 0; for (; ;) { let k = i * 2 + 1; if (k >= n) break; if (k + 1 < n && f[hp[k + 1]] < f[hp[k]]) k++; if (f[hp[k]] >= f[v]) break; hp[i] = hp[k]; i = k; } hp[i] = v; };
  g[S] = 0; f[S] = h(S); st[S] = s; from[S] = -1; hp[n++] = S;
  while (n) {
    const j = hp[0]; hp[0] = hp[--n]; if (n) dn(); if (cl[j] === s) continue; cl[j] = s; const hh = h(j); if (hh < bh) { bh = hh; best = j; } if (j === T) break; if (++ex > 5200) break; const X = j % N, Z = j / N | 0;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dz) continue; const x = X + dx, z = Z + dz; if (x < 0 || z < 0 || x >= N || z >= N) continue; const k = z * N + x; if (cl[k] === s || !passes(k, ig, ic)) continue; if (dx && dz && (!passes(Z * N + x, ig, ic) || !passes(z * N + X, ig, ic))) continue; const c = g[j] + (dx && dz ? 1.414 : 1); if (st[k] !== s || c < g[k]) { g[k] = c; f[k] = c + h(k); st[k] = s; from[k] = j; if (n < hp.length) { hp[n] = k; up(n++); } } }
  }
  const raw = []; for (let j = best; j !== -1; j = from[j]) raw.push([j % N + .5, (j / N | 0) + .5]); raw.reverse(); if (best === T) raw[raw.length - 1] = [x1, z1]; const out = []; let a = [x0, z0], i = 1; if (raw.length < 2) return raw;
  while (i < raw.length) { let k = i; for (let q = Math.min(raw.length - 1, i + 24); q > i; q -= q - i > 6 ? 3 : 1) if (losWalk(a[0], a[1], raw[q][0], raw[q][1], ig, ic)) { k = q; break; } out.push(raw[k]); a = raw[k]; i = k + 1; } return out;
}
function freeNear(x, z, rad = 9) { x = clamp(x, 1, N - 2); z = clamp(z, 1, N - 2); if (!blocked(x, z)) return [x, z]; for (let r = .7; r < rad; r += .7) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (!blocked(X, Z) && WD.reach[cell(X, Z)]) return [X, Z]; } return [x, z]; }
function treeNear(x, z, rad = 14, from) { let b = -1, bd = 1e9; const X = x | 0, Z = z | 0; for (let r = 0; r <= rad; r++) { if (b >= 0 && r > bd + 1.5) break; for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx += (Math.abs(dz) === r ? 1 : 2 * r || 1)) { const a = X + dx, c = Z + dz; if (a < 1 || c < 1 || a >= N - 1 || c >= N - 1) continue; const j = c * N + a; if (WD.tree[j] <= 0) continue; if (WD.blk[j + 1] && WD.blk[j - 1] && WD.blk[j + N] && WD.blk[j - N]) continue; const d = Math.hypot(a + .5 - x, c + .5 - z) + (from ? Math.hypot(a + .5 - from.x, c + .5 - from.z) * .5 : 0); if (d < bd) { bd = d; b = j; } } } return b; }
function cutTree(j, n) { WD.tree[j] -= n; G.cut[j] = WD.tree[j]; if (WD.tree[j] <= 0) { WD.tree[j] = 0; WD.blk[j] = 0; FX.treeFall(j % N + .5, (j / N | 0) + .5); } }
