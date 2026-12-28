'use strict';
/* Simulação em passos fixos de 50 ms. Todo o estado fica em G e é serializável. */
let G = null; const DT = .05, NEU = 3, MAXSUP = 100;
const P = i => G.players[i], UD = e => e.k === 'b' ? B[e.t] : U[e.t], ent = id => G.ents.get(id);
const isAlly = (a, b) => a.o === b.o && b.hp > 0, isFoe = (a, b) => a.o !== b.o && b.hp > 0 && (b.k === 'u' || b.k === 'b') && !b.hid;
const say = (o, m, k) => { if (o === G.me && typeof UI !== 'undefined') UI.msg(m, k); };
const HX = [0, 200, 500, 900, 1400, 2000, 2700, 3500, 4400, 5400];

function newGame(o) { // o: {seed,map,players:[{f,ai,diff}]}
  genWorld(o.seed, o.map); FX.reset && FX.reset();
  G = { v: 2, seed: o.seed, map: o.map, t: 0, tk: 0, nid: 1, me: 0, ents: new Map(), players: [], cut: {}, corpses: [], zones: [], proj: [], items: [], exp: new Uint8Array(N * N), over: 0, camps: [] };
  const sl = [0, 1, 2], r = mulb(o.seed + 5); for (let i = 2; i > 0; i--) { const j = r() * (i + 1) | 0;[sl[i], sl[j]] = [sl[j], sl[i]]; }
  o.players.forEach((p, i) => { G.players.push({ i, f: p.f, ai: p.ai ? { diff: p.diff, st: 'gather', wave: 0, nx: 0 } : null, slot: sl[i], g: 500, w: 180, su: 0, sm: 0, tier: 1, up: [0, 0, 0], dead: [], alive: true, inc: p.ai ? aiInc(p.f, p.diff) : 1, st: { k: 0, l: 0, b: 0, g: 0, w: 0, u: 0 }, name: FACTIONS[p.f].names[0] }); });
  WD.main.forEach(p => mine(p[0], p[1], 11000)); WD.nat.forEach(p => mine(p[0], p[1], 11000)); WD.mid.forEach(p => mine(p[0], p[1], 9000)); mine(WD.ctr[0], WD.ctr[1], 20000);
  for (const p of G.players) { const b = WD.bases[p.slot], h = addB(p.f + '_hall', p.i, Math.floor(b[0]) + .5, Math.floor(b[1]) + .5, 1); const m = WD.main[p.slot], a = Math.atan2(m[1] - b[1], m[0] - b[0]); p.home = [h.x, h.z]; let mn = null; for (const e of G.ents.values()) if (e.k === 'm' && Math.hypot(e.x - m[0], e.z - m[1]) < 2) mn = e; for (let i = 0; i < 5; i++) { const an = a + (i - 2) * .35, w = addU(p.f + '_worker', p.i, h.x + Math.cos(an) * 4, h.z + Math.sin(an) * 4); w.ord = i < 4 ? { t: 'gather', id: mn.id } : { t: 'gather', c: treeNear(h.x, h.z, 18, h) }; } }
  const camp = (pos, ty) => { const id = G.camps.length; G.camps.push({ x: pos[0], z: pos[1], ty, n: CAMPS[ty].length }); CAMPS[ty].forEach((t, i) => { const a = i / CAMPS[ty].length * TAU, q = freeNear(pos[0] + Math.cos(a) * (ty > 2 ? 3.6 : 3.2), pos[1] + Math.sin(a) * (ty > 2 ? 3.6 : 3.2)), u = addU(t, NEU, q[0], q[1]); u.camp = id; u.hx = q[0]; u.hz = q[1]; u.yaw = Math.PI / 2 - a; }); };
  WD.small.forEach(p => camp(p, 0)); WD.nat.forEach(p => camp(p, 1)); WD.mid.forEach(p => camp(p, 2)); WD.far.forEach(p => camp(p, 3)); camp(WD.ctr, 4); supply(); vision(); return G;
}
function mine(x, z, g) { x = Math.round(x); z = Math.round(z); const e = { id: G.nid++, k: 'm', t: 'mine', o: -1, x, z, r: 2, gold: g, bz: 0, hp: 1, mhp: 1, yaw: Math.atan2(N / 2 - x, N / 2 - z) }; if (Math.hypot(x - N / 2, z - N / 2) < 2) e.yaw = 0; G.ents.set(e.id, e); fill(x, z, 4, e.id); return e; }
function fill(x, z, s, v) { const a = Math.round(x - s / 2), b = Math.round(z - s / 2); for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) WD.blk[(b + j) * N + a + i] = v; }
function addU(t, o, x, z) {
  const d = U[t], p = P(o); let hp = d.hp; if (p && p.up[2] && p.f === 'h' && !d.hero && !d.sm) hp = Math.round(hp * 1.15);
  const e = { id: G.nid++, k: 'u', t, o, x, z, ox: x, oz: z, yaw: Math.random() * 6, hp, mhp: hp, mp: d.mp ? d.mp * .6 | 0 : 0, mmp: d.mp || 0, r: d.r || .52, fly: d.fly || 0, ord: null, qu: [], cd: 0, at: 0, buffs: [], ph: 0, wa: 0, au: 1, tk: G.nid % 10, bd: 1, lc: -99 };
  if (d.hero) Object.assign(e, { lv: 1, xp: 0, sp: 1, abl: {}, acd: {}, it: [] }); else if (d.ab) e.acd = {}; G.ents.set(e.id, e); if (p && !d.sm) p.st.u++; return e;
}
function addB(t, o, x, z, pg) { const d = B[t], e = { id: G.nid++, k: 'b', t, o, x, z, ox: x, oz: z, yaw: 0, hp: pg >= 1 ? d.hp : d.hp * .1, mhp: d.hp, r: d.sz / 2, pg: pg || 0, q: [], cd: 0, at: 0, buffs: [], tier: 1, lc: -99, tk: G.nid % 10 }; G.ents.set(e.id, e); fill(x, z, d.sz, e.id); return e; }
const summon = (t, u, x, z, dur) => { const q = freeNear(x, z), e = addU(t, u.o, q[0], q[1]); e.life = e.life0 = dur; e.yaw = u.yaw; e.ord = u.ord && u.ord.t === 'amove' ? { ...u.ord } : null; return e; };

/* ---- consultas espaciais ---- */
const SH = { c: 4, w: 32, a: Array.from({ length: 1024 }, () => []) };
function rehash() { for (const a of SH.a) a.length = 0; for (const e of G.ents.values()) if (e.hp > 0 && !e.hid && e.k !== 'm') SH.a[clamp(e.z / 4 | 0, 0, 31) * 32 + clamp(e.x / 4 | 0, 0, 31)].push(e); }
function forNear(x, z, r, fn) { const R = r + 2.6, a = clamp((x - R) / 4 | 0, 0, 31), b = clamp((x + R) / 4 | 0, 0, 31), c = clamp((z - R) / 4 | 0, 0, 31), d = clamp((z + R) / 4 | 0, 0, 31); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) for (const e of SH.a[j * 32 + i]) if (e.hp > 0 && edge(x, z, e) <= r) fn(e); }
/* distância até a borda */
const edge = (x, z, e) => e.k === 'u' ? Math.hypot(e.x - x, e.z - z) - e.r : Math.hypot(Math.max(0, Math.abs(e.x - x) - e.r), Math.max(0, Math.abs(e.z - z) - e.r));
const gap = (u, t) => edge(u.x, u.z, t) - u.r;
const near = (u, r, f, sc) => { let b = null, bs = 1e9; forNear(u.x, u.z, r, e => { if (f(e)) { const s = sc ? sc(e) : Math.hypot(e.x - u.x, e.z - u.z); if (s < bs) { bs = s; b = e; } } }); return b; };
/* criaturas neutras são pacíficas: só entram na mira automática de quem já as atacou (e.prv, um bit por jogador) ou de quem avança atacando até o acampamento */
const calm = (u, e) => { if (e.o !== NEU || e.camp === undefined || e.prv >> u.o & 1) return false; const o = u.ord, c = G.camps[e.camp]; return !(o && o.t === 'amove' && Math.hypot(o.x - c.x, o.z - c.z) < 11); };
const foe = (u, r, f) => near(u, r, e => isFoe(u, e) && e.k === 'u' && !calm(u, e) && (!f || f(e)));
const foesIn = (o, x, z, r, fn) => forNear(x, z, r, e => { if (e.o !== o && e.k !== 'm') fn(e); }), alliesIn = (o, x, z, r, fn) => forNear(x, z, r, e => { if (e.o === o) fn(e); });
const corpseNear = (u, r) => G.corpses.find(c => G.t - c.t < 26 && G.t - c.t > 1.2 && c.b && Math.hypot(c.x - u.x, c.z - u.z) < r);
const inFight = u => G.t - u.lc < 2.5;
/* ---- efeitos ---- */
const bv = (u, k) => { let s = 0; for (const b of u.buffs) if (b.k === k) s += b.v; return s; }, hasB = (u, n) => u.buffs.some(b => b.n === n);
function buff(t, n, k, d, v) { if (t.k !== 'u' || t.hp <= 0) return; if ((k === 'stun' || k === 'slow') && hasB(t, 'fury')) return; const b = t.buffs.find(b => b.n === n); if (b) { b.t = Math.max(b.t, d); b.v = v; } else t.buffs.push({ n, k, t: d, v }); }
const heal = (t, a) => { if (t.hp > 0) t.hp = Math.min(t.mhp, t.hp + a); };
const itS = (u, k) => { let s = 0; if (u.it) for (const i of u.it) { const q = IT[i.k].s; if (q && q[k]) s += q[k]; } return s; };
const armorOf = e => { const d = UD(e), p = P(e.o); return d.ar + (p && e.k === 'u' ? p.up[1] * 2 : 0) + bv(e, 'arm') + (e.lv ? (e.lv - 1) * .5 : 0) + itS(e, 'ar'); };
const dmgMul = u => { const p = P(u.o), d = UD(u); return (1 + (p && u.k === 'u' ? p.up[0] * .12 : 0)) * (1 + bv(u, 'dmg') + (d.rg > 2 ? bv(u, 'rdmg') : 0)) * (u.bd || 1); };
const dmgRange = u => { const d = UD(u), a = (u.lv ? (u.lv - 1) * 4 : 0) + itS(u, 'd'), m = dmgMul(u); return [(d.d[0] + a) * m, (d.d[1] + a) * m]; };
const rangeOf = u => { const d = UD(u); if (!(d.rg > 2)) return d.rg + .25; const p = P(u.o); return d.rg + bv(u, 'rng') + (p && p.f === 'a' && p.up[2] && (u.t === 'a_archer' || u.t === 'H_naevys') ? 2 : 0) + (p && d.gp && p.up[2] ? 1 : 0); };
const speedOf = u => UD(u).sp * Math.max(.2, 1 + bv(u, 'haste') * .5 - bv(u, 'slow') + itS(u, 'sp'));
const asOf = u => { let s = 1 + bv(u, 'haste') - bv(u, 'slow') * .8; const p = P(u.o); if (UD(u).gp && p && p.up[2]) s += .12; if (UD(u).bers) s += .7 * (1 - u.hp / u.mhp); return Math.max(.25, s); };
function hurt(t, a, dt, src, quiet) {
  if (t.hp <= 0 || t.k === 'm') return 0; const d = UD(t); a *= DMGT[dt][d.ac]; if (dt !== 'm') { const r = armorOf(t); a *= r >= 0 ? 1 - r * .05 / (1 + r * .05) : 1.2; } if (dt === 'm' && src && src.k === 'u') a *= 1 + bv(src, 'mdmg'); if (t.k === 'b' && t.pg < 1) a *= 1.2;
  t.hp -= a; t.lc = G.t; t.fl = quiet ? .25 : .5; if (src && src.id) { src.lc = G.t; t.la = src.id; }
  if (t.o === G.me && G.t - (G.al || -99) > 14 && src && src.o !== t.o) { if (t.k === 'b' || UD(t).role === 'w') { G.al = G.t; UI.alert(t.k === 'b' ? _t('Sua base está sob ataque!') : _t('Seus trabalhadores estão sob ataque!'), t.x, t.z); } else if (typeof VIEW !== 'undefined' && !VIEW.inView(t.x, t.z)) { G.al = G.t; UI.alert(_t('Suas tropas estão em combate!'), t.x, t.z); } }
  if (t.k === 'u' && src && src.hp > 0 && src.o !== t.o) { if (t.camp !== undefined) { const an = e => { if (e.camp !== t.camp) return; e.prv |= 1 << src.o; if (!e.tg && !e.back) e.tg = src.id; }; an(t); forNear(t.x, t.z, 9, an); } else if (!t.ord && !t.tg && d.role !== 'w' && canHit(t, src)) t.tg = src.id; }
  if (P(t.o) && P(t.o).ai) { const A = P(t.o).ai; if (src && src.o !== NEU && (t.k === 'b' || Math.hypot(t.x - P(t.o).home[0], t.z - P(t.o).home[1]) < 20)) { A.def = G.t; A.dx = src.x; A.dz = src.z; } }
  if (t.hp <= 0) kill(t, src); return a;
}
function kill(t, src) {
  t.hp = 0; const d = UD(t), p = P(t.o), k = src && P(src.o); if (k && src.o !== t.o) { k.st.k++; let g = 0; if (t.o === NEU) g = 6 + d.lv * 9; if (UD(src).loot) g += UD(src).loot; if (g) { k.g += g; FX.gold(t.x, t.z, g, src.o); }
    const xp = t.o === NEU ? d.lv * 24 : t.k === 'b' ? 60 : d.sm ? 12 : d.hero ? 80 + t.lv * 40 : 14 + d.s * 16, hs = []; forNear(t.x, t.z, 16, e => { if (e.o === src.o && e.lv) hs.push(e); }); for (const h of hs) if (!(t.o === NEU && h.lv >= 6)) gainXP(h, xp / Math.sqrt(hs.length)); }
  if (p && !d.sm) p.st.l++;
  if (t.k === 'b') { fill(t.x, t.z, d.sz, 0); if (k) k.st.b++; FX.collapse(t); G.corpses.push({ x: t.x, z: t.z, y: t.yaw, t: G.t, m: meshKey(t), o: t.o, s: 1 }); say(t.o, _f`${d.n} foi destruído.`, 'bad'); if (p) for (const q of t.q) refund(p, q, 1); G.ents.delete(t.id); }
  else {
    if (d.sm) FX.poof(t); else { G.corpses.push({ x: t.x, z: t.z, y: t.yaw, t: G.t, m: t.t, o: t.o, s: 1, b: !d.mech && !d.fly && !d.hero ? 1 : 0, fly: t.fly }); FX.die(t); }
    if (d.hero && p) { p.dead.push({ t: t.t, lv: t.lv, xp: t.xp, sp: t.sp, abl: t.abl, it: t.it }); say(t.o, _f`${d.n} caiu em batalha. Reviva no ${B[p.f + '_altar'].n}.`, 'bad'); if (p.i !== G.me && k && k.i === G.me) UI.msg(_f`${d.n}, herói inimigo, foi derrotado!`, 'good'); }
    if (t.camp !== undefined) { const c = G.camps[t.camp]; if (--c.n <= 0 && k) { const l = DROPS[clamp(c.ty - (c.ty > 1 ? 1 : 0), 0, 3)], it = l[Math.random() * l.length | 0]; G.items.push({ id: G.nid++, k: it, x: t.x, z: t.z, ch: IT[it].ch || 0 }); } }
    G.ents.delete(t.id);
  } supply();
}
function gainXP(h, x) { h.xp += x; while (h.lv < 10 && h.xp >= HX[h.lv]) { h.lv++; h.sp++; h.mhp += 85; h.hp += 85; h.mmp += 28; h.mp += 28; FX.level(h); say(h.o, _f`${U[h.t].n} alcançou o nível ${h.lv}!`, 'good'); } }
function learn(h, k) { const i = U[h.t].ab.indexOf(k), l = h.abl[k] || 0; if (!h.sp || !canLearn(h, k)) return false; h.abl[k] = l + 1; h.sp--; return true; }
const canLearn = (h, k) => { const l = h.abl[k] || 0; return AB[k].ult ? l < 1 && h.lv >= 6 : l < 3 && h.lv >= l * 2 + 1; };
/* ---- ataques ---- */
const canHit = (u, t) => { const d = UD(u); if (t.fly && (!(d.rg > 2) || d.dt === 's')) return false; return true; };
const PRJ = { arrow: [22, 1.1], bullet: [40, 0], spear: [17, 1.2], moon: [15, 0], star: [14, 0], fire: [13, .3], ice: [15, 0], skull: [13, 0], wisp: [12, .5], bomb: [11, 3], rock: [12, 5], ball: [24, 2], marrow: [26, .6], umbral: [24, 0] };
function shoot(u, t, o) { const pr = o.pr, [sp, arc] = PRJ[pr], h = u.k === 'b' ? 3.4 : u.fly ? 3 : UD(u).hero ? 1.7 : 1.35, x = u.x + Math.sin(u.yaw) * .5, z = u.z + Math.cos(u.yaw) * .5, d = Math.hypot(t.x - x, t.z - z); G.proj.push({ x0: x, z0: z, y0: hAt(x, z) + h, x, z, y: 0, id: t.id, tx: t.x, tz: t.z, ty: hAt(t.x, t.z) + (t.fly ? 2.9 : t.k === 'b' ? 1.6 : .95), p: 0, T: Math.max(.08, d / sp), arc: arc * Math.min(1, d / 9), pr, src: u.id, o: u.o, d: o.d, dt: o.dt, spl: o.spl || 0, b: o.b || 0 }); FX.shot(u, pr); }
function strike(u, t) {
  const d = UD(u), [a, b] = dmgRange(u), dm = a + Math.random() * (b - a); u.lc = G.t; if (d.rg > 2) return shoot(u, t, { d: dm, dt: d.dt, pr: d.pr, spl: d.spl });
  const tv = t.k === 'u' ? UD(t).ev : 0; if (tv && Math.random() < tv) { FX.text(t, 'esquivou', [.8, .9, 1]); return; } const r = hurt(t, dm, d.dt, u); FX.hit(t, d.r > .7 ? 2 : 1, u); if (d.spl) foesIn(u.o, t.x, t.z, d.spl, e => { if (e !== t && !e.fly) hurt(e, dm * .5, d.dt, u); });
  if (d.bash && t.k === 'u' && Math.random() < d.bash) buff(t, 'bashp', 'stun', UD(t).hero ? .5 : 1.1, 1); const ls = (d.ls || 0) + bv(u, 'life'); if (ls && t.k === 'u') heal(u, r * ls); if (d.r >= .85) shake(u, .12);
}
function chain(u, t, n, d, f, col) { const hit = new Set(); let from = u; for (let i = 0; i < n && t; i++) { hit.add(t.id); FX.bolt(from, t, col); hurt(t, d, 'm', u); d *= f; from = t; const c = t; t = near(c, 6, e => e.o !== u.o && e.k === 'u' && !hit.has(e.id) && !calm(u, e)); } }
function zone(k, u, x, z, r, t, iv, l) { G.zones.push({ k, o: u.o, src: u.id, x, z, r, t, iv, nt: iv, l: l || 1, T: t }); FX.zone(k, x, z, r, t); }
function shake(e, a) { FX.shake(e.x, e.z, a); }
/* ---- movimento ---- */
function go(u, x, z, reach, ig, ic) {
  const d = Math.hypot(x - u.x, z - u.z); if (d <= reach) { u.path = null; return true; }
  if (u.fly) { steer(u, x, z); return false; }
  if (!u.path || Math.hypot(u.gx - x, u.gz - z) > (d > 12 ? 3 : 1.1)) {
    if (u.rp > G.t) { if (!u.path) return false; } else if (losWalk(u.x, u.z, x, z, ig, ic)) { u.path = [[x, z]]; u.pi = 0; u.gx = x; u.gz = z; u.rp = G.t + .15; }
    else if (G.pq < 14) { G.pq++; u.path = findPath(u.x, u.z, x, z, ig, ic); u.pi = 0; u.gx = x; u.gz = z; u.rp = G.t + .4 + Math.random() * .3; } else if (!u.path) return false;
  }
  const p = u.path; if (u.pi >= p.length) { u.path = null; return Math.hypot(x - u.x, z - u.z) < reach + 2 ? true : (u.skn = (u.skn || 0) + 1) > 5 ? (u.skn = 0, true) : false; }
  const n = p[u.pi], dn = Math.hypot(n[0] - u.x, n[1] - u.z); if (dn < (u.pi < p.length - 1 ? .45 : .2)) { u.pi++; return false; }
  if (u.ld !== undefined && u.lpi === u.pi && dn > u.ld - speedOf(u) * DT * .3) { u.sk = (u.sk || 0) + DT; if (u.sk > .7) { u.sk = 0; u.path = null; u.skn = (u.skn || 0) + 1; u.rp = 0; if (u.skn > 4) { u.skn = 0; if (d < reach + 3.5 || (u.ord && u.ord.t === 'move')) return true; const q = freeNear(u.x + (Math.random() - .5) * 2, u.z + (Math.random() - .5) * 2, 3); u.x = q[0]; u.z = q[1]; } } } else { u.sk = Math.max(0, (u.sk || 0) - DT * .5); if (dn < u.ld) u.skn = Math.max(0, (u.skn || 0) - .02); }
  u.ld = dn; u.lpi = u.pi; steer(u, n[0], n[1]); return false;
}
function steer(u, x, z) { if (u.at > 0 && u.at < .55) return; const a = Math.atan2(x - u.x, z - u.z); turn(u, a, 11); const s = speedOf(u) * DT, d = Math.hypot(x - u.x, z - u.z), k = Math.min(1, d / s) * s; mv(u, Math.sin(a) * k, Math.cos(a) * k); u.mv = 1; }
function mv(u, dx, dz) { if (u.fly) { u.x = clamp(u.x + dx, 3, N - 3); u.z = clamp(u.z + dz, 3, N - 3); return; } const o = WD.blk[cell(u.x, u.z)]; const ok = (x, z) => { const b = WD.blk[cell(x, z)]; return b === 0 || b === o; }; if (ok(u.x + dx, u.z + dz)) { u.x += dx; u.z += dz; } else if (ok(u.x + dx, u.z)) u.x += dx; else if (ok(u.x, u.z + dz)) u.z += dz; }
function turn(u, a, s) { let d = a - u.yaw; d = ((d + Math.PI) % TAU + TAU) % TAU - Math.PI; const m = s * DT; u.yaw += clamp(d, -m, m); return Math.abs(d) < .5; }
function separate() {
  for (const u of G.ents.values()) { if (u.k !== 'u' || u.hid || u.gsn) continue; let px = 0, pz = 0; const cx = u.x / 4 | 0, cz = u.z / 4 | 0; for (let j = Math.max(0, cz - 1); j <= Math.min(31, cz + 1); j++) for (let i = Math.max(0, cx - 1); i <= Math.min(31, cx + 1); i++) for (const e of SH.a[j * 32 + i]) { if (e === u || e.k !== 'u' || e.gsn || !e.fly !== !u.fly || e.hp <= 0) continue; const dx = u.x - e.x, dz = u.z - e.z, R = (u.r + e.r) * .96, q = dx * dx + dz * dz; if (q < R * R) { const d = Math.sqrt(q) || .01, w = u.at > 0 ? .3 : e.at > 0 ? .8 : u.r < e.r ? .7 : .45, k = (R - d) / d * w * .8; px += dx * k + (q < .001 ? (u.id % 3 - 1) * .05 : 0); pz += dz * k + (q < .001 ? .03 : 0); if (u.mv && !e.mv) { px += dz / d * .015; pz -= dx / d * .015; } } } const l = Math.hypot(px, pz); if (l > .2) { px *= .2 / l; pz *= .2 / l; } if (l > .001) mv(u, px, pz); }
}
/* ---- comportamento ---- */
function fight(u, t, noMove) {
  const d = UD(u), g = gap(u, t), R = rangeOf(u); if (g <= R + (u.at > 0 ? .8 : 0) && g >= (d.mrg || 0) - .6) { u.path = null; const f = turn(u, Math.atan2(t.x - u.x, t.z - u.z), 13); if (f && u.cd <= 0 && u.at === 0) { u.at = .001; u.aid = t.id; const c = d.cd / asOf(u); u.cd = c; u.ad = Math.min(c * .8, .85); } return true; }
  if (noMove) return false; if (g < (d.mrg || 0)) { const a = Math.atan2(u.x - t.x, u.z - t.z); go(u, u.x + Math.sin(a) * 3, u.z + Math.cos(a) * 3, .3); return true; } go(u, t.x, t.z, .1, t.k === 'b' ? t.id : 0); return true;
}
function acquire(u, r, o) { const w = UD(u).dt === 's'; return near(u, r, e => isFoe(u, e) && canHit(u, e) && gap(u, e) >= (UD(u).mrg || 0) && (u.o === NEU ? e.k !== 'b' && u.prv >> e.o & 1 : !calm(u, e)), e => { const d = UD(e); let s = gap(u, e); if (e.k === 'b') s += w ? -6 : d.d && e.pg >= 1 ? 1 : 9; else if (d.role === 'w') s += 3; else if (d.mp && !d.hero) s -= .7; if (u.tg === e.id) s -= 1.5; return s; }); }
const acqR = u => Math.max(7.5, rangeOf(u) + 1.5);
function engage(u, lx, lz, leash) { // procura e combate; devolve true se ocupado
  let t = u.tg && ent(u.tg); if (t && (!isFoe(u, t) || !canHit(u, t))) t = null; if (t && leash && Math.hypot(u.x - lx, u.z - lz) > leash && gap(u, t) > rangeOf(u) + 1) { u.tg = 0; u.noaq = G.t + 1.2; return false; }
  if ((!t || (G.tk + u.id) % 14 === 0) && !(u.noaq > G.t) && (G.tk + u.id) % 5 === 0) { const n = acquire(u, acqR(u)); if (n && (!t || (n.k === 'u' && t.k === 'b') || gap(u, t) > rangeOf(u) + .5 || n === t)) t = n; else if (!t) t = null; } u.tg = t ? t.id : 0; if (!t) return false; if (gap(u, t) > 18) { u.tg = 0; return false; } fight(u, t); return true;
}
const next = u => { u.ord = u.qu.shift() || null; u.path = null; u.gs = 0; u.sk = u.skn = 0; u.tg = 0; u.hx = u.x; u.hz = u.z; };
function stepU(u) {
  const d = U[u.t]; u.ox = u.x; u.oz = u.z; u.mv = 0; u.gsn = 0; if (u.fl > 0) u.fl -= DT * 3; if (u.cd > 0) u.cd -= DT; if (u.life !== undefined && (u.life -= DT) <= 0) { kill(u, null); return; }
  if (u.buffs.length) { let reg = 0, mr = 0, wh = 0; for (const b of u.buffs) { b.t -= DT; if (b.k === 'regen') reg += b.v; if (b.k === 'mregen') mr += b.v; if (b.k === 'whirl') wh = b.v; } if (reg) heal(u, reg * DT); if (mr && u.mmp) u.mp = Math.min(u.mmp + itS(u, 'mp'), u.mp + mr * DT); if (wh && (G.tk + u.id) % 5 === 0) foesIn(u.o, u.x, u.z, 3, e => hurt(e, wh * DT * 5 * (e.k === 'b' ? .4 : 1), 'm', u, 1)); u.buffs = u.buffs.filter(b => b.t > 0); if (u.fury && !hasB(u, 'fury')) { u.mhp -= u.fury; u.hp = Math.min(u.hp, u.mhp); u.fury = 0; } }
  const rest = !inFight(u); heal(u, ((d.rgn || .35) + (rest ? .7 : 0) + (d.hero ? .7 + u.lv * .1 : 0)) * DT); if (u.mmp) u.mp = Math.min(u.mmp, u.mp + ((d.hero ? 1 + u.lv * .1 : .85) + itS(u, 'mr')) * DT);
  if (u.hid) { harvest(u); return; } if (bv(u, 'stun')) { u.at = 0; return; }
  if (u.at > 0) { const a = u.at; u.at += DT / u.ad; if (a < .5 && u.at >= .5 && u.aid) { const t = ent(u.aid); if (t && t.hp > 0 && gap(u, t) < rangeOf(u) + 2.2) strike(u, t); u.aid = 0; } if (u.at >= 1) u.at = 0; }
  if (d.ab && !d.hero && u.au && (G.tk + u.id) % 9 === 0 && !(u.ord && u.ord.t === 'move')) for (const k of d.ab) { const A = AB[k]; if (A.k === 'auto' && u.mp >= A.mp && !(u.acd[k] > G.t)) { const t = A.pick(u); if (t && cast(u, k, t.x, t.z, t)) break; } }
  if (u.lv && (G.tk + u.id) % 10 === 0) for (const k in u.abl) { const A = AB[k]; if (A.k === 'aura' && u.abl[k]) alliesIn(u.o, u.x, u.z, A.rad, e => { if (e.k !== 'u') return; buff(e, 'A' + k, A.b[0], .8, A.b[1][u.abl[k] - 1]); if (A.b2) buff(e, 'B' + k, A.b2[0], .8, A.b2[1][u.abl[k] - 1]); }); }
  const o = u.ord; if (!o) {
    if (d.role === 'w') { if (u.last && G.t - (u.idl || G.t) > .6) { u.ord = u.last; u.last = null; u.gs = 0; } if (!u.idl) u.idl = G.t; return; }
    if (u.hx === undefined) { u.hx = u.x; u.hz = u.z; } if (u.camp !== undefined) { if (u.back) { if (go(u, u.hx, u.hz, .6)) u.back = 0; heal(u, u.mhp * .05 * DT); return; } if (Math.hypot(u.x - u.hx, u.z - u.hz) > 15) { u.back = 1; u.tg = u.prv = 0; return; } if (!u.prv) { u.tg = 0; if (Math.hypot(u.x - u.hx, u.z - u.hz) > 1) go(u, u.hx, u.hz, 1); return; } }
    if (!engage(u, u.hx, u.hz, u.camp !== undefined ? 14 : 13) && (u.camp !== undefined || Math.hypot(u.x - u.hx, u.z - u.hz) > 5)) { if (u.camp !== undefined && !inFight(u)) u.prv = 0; go(u, u.hx, u.hz, 1); } return;
  } u.idl = 0;
  switch (o.t) {
    case 'move': if (go(u, o.x, o.z, .3)) next(u); break;
    case 'amove': if (!engage(u) && go(u, o.x, o.z, .5)) next(u); break;
    case 'patrol': if (!engage(u) && go(u, o.x, o.z, .5)) { const x = o.x, z = o.z; o.x = o.x2; o.z = o.z2; o.x2 = x; o.z2 = z; u.path = null; } break;
    case 'attack': { const t = ent(o.id); if (!t || !isFoe(u, t) || !canHit(u, t)) next(u); else fight(u, t); break; }
    case 'hold': { let t = u.tg && ent(u.tg); if (!t || !isFoe(u, t) || gap(u, t) > rangeOf(u)) t = (G.tk + u.id) % 4 === 0 ? acquire(u, rangeOf(u) + u.r) : null; u.tg = t ? t.id : 0; if (t) fight(u, t, true); break; }
    case 'follow': { const t = ent(o.id); if (!t || t.hp <= 0) next(u); else go(u, t.x, t.z, t.r + u.r + 1); break; }
    case 'gather': harvest(u); break;
    case 'build': { const D = B[o.b]; if (Math.max(Math.abs(u.x - o.x), Math.abs(u.z - o.z)) - D.sz / 2 <= .9 || go(u, o.x, o.z, D.sz / 2 + .4)) { const p = P(u.o); if (!canPlace(o.b, o.x, o.z, u.o, u)) { say(u.o, _t('O terreno está bloqueado.'), 'bad'); next(u); break; } if (!pay(p, D)) { next(u); break; } const e = addB(o.b, u.o, o.x, o.z, 0); FX.place(e); for (const w of G.ents.values()) if (w.k === 'u' && !w.fly && WD.blk[cell(w.x, w.z)] === e.id) { const a = Math.atan2(w.x - e.x, w.z - e.z), q = freeNear(e.x + Math.sin(a) * (e.r + .7), e.z + Math.cos(a) * (e.r + .7)); w.x = w.ox = q[0]; w.z = w.oz = q[1]; w.path = null; } u.ord = { t: 'repair', id: e.id }; u.path = null; } break; }
    case 'repair': { const t = ent(o.id); if (!t || t.hp <= 0 || t.k !== 'b' && !UD(t).mech || (t.k === 'b' ? t.pg >= 1 : 1) && t.hp >= t.mhp) { next(u); break; } if (gap(u, t) > .75) { go(u, t.x, t.z, .1, t.k === 'b' ? t.id : 0); break; } u.path = null; turn(u, Math.atan2(t.x - u.x, t.z - u.z), 10); if (u.at === 0) { u.at = .001; u.ad = .9; u.aid = 0; FX.work(u, t); } if (t.k === 'b' && t.pg < 1) t.bw = (t.bw || 0) + 1; else { const p = P(u.o), c = t.mhp / 45 * DT; if (p.g >= .1) { p.g -= .11 * (UD(t).g || 100) / 100 * DT * 10 * .3; heal(t, c); } } break; }
    case 'cast': { const A = AB[o.k], t = o.id ? ent(o.id) : null; if (o.id && (!t || t.hp <= 0)) { next(u); break; } if (t) { o.x = t.x; o.z = t.z; } if (A.rg && A.k !== 'none' && o.k !== 'blink' && (t ? gap(u, t) : Math.hypot(o.x - u.x, o.z - u.z)) > A.rg) { go(u, o.x, o.z, .5, t && t.k === 'b' ? t.id : 0); break; } cast(u, o.k, o.x, o.z, t); next(u); break; }
    case 'pick': { const i = G.items.find(i => i.id === o.id); if (!i) { next(u); break; } if (go(u, i.x, i.z, .9)) { if (u.it.length >= 6) say(u.o, _t('O inventário está cheio.'), 'bad'); else { G.items.splice(G.items.indexOf(i), 1); giveItem(u, i); } next(u); } break; }
    default: next(u);
  }
}
function giveItem(u, i) { const s = IT[i.k].s; const e = IT[i.k].use && u.it.find(q => q.k === i.k); if (e) e.ch += i.ch; else u.it.push({ k: i.k, ch: i.ch }); if (s && s.hp) { u.mhp += s.hp; u.hp += s.hp; } if (s && s.mp) u.mmp += s.mp; FX.level(u, 1); say(u.o, _f`${U[u.t].n} recebeu: ${IT[i.k].n}.`, 'good'); }
function useItem(u, n) { const i = u.it[n]; if (!i || !IT[i.k].use || (u.icd || 0) > G.t || u.hp <= 0) return false; IT[i.k].fx(u); u.icd = G.t + 3; if (--i.ch <= 0) u.it.splice(n, 1); return true; }
function cast(u, k, x, z, t) { const A = AB[k], l = u.lv ? u.abl[k] || 0 : 1; if (!l || u.mp < A.mp || (u.acd[k] || 0) > G.t || bv(u, 'stun')) return false; u.acd[k] = G.t + A.cd; const n0 = u.acd[k]; if (A.fx(u, l, x, z, t) === false) { u.acd[k] = 0; return false; } if (k === 'blink') u.acd[k] = G.t + 10 - l * 2; u.mp -= A.mp; if (k !== 'whirl') { u.at = .001; u.ad = .8; u.aid = 0; if (x !== undefined && (x !== u.x || z !== u.z)) u.yaw = Math.atan2(x - u.x, z - u.z); } FX.cast(u, k); return true; }
/* ---- economia ---- */
const halls = o => { const r = []; for (const e of G.ents.values()) if (e.k === 'b' && e.o === o && B[e.t].k === 'hall' && e.pg >= 1) r.push(e); return r; };
function harvest(u) {
  const o = u.ord, p = P(u.o); if (!o || o.t !== 'gather') { u.hid = 0; return; } u.gsn = 1;
  if (u.hid) { if (G.t >= u.gt) { u.hid = 0; const m = ent(o.id); if (m) { const g = Math.min(10, m.gold); m.gold -= g; u.car = ['g', g]; const h = nearHall(u) || u, a = Math.atan2(h.x - m.x, h.z - m.z), q = freeNear(m.x + Math.sin(a) * 2.5, m.z + Math.cos(a) * 2.5, 4); u.x = u.ox = q[0]; u.z = u.oz = q[1]; if (m.gold <= 0) { fill(m.x, m.z, 4, 0); G.ents.delete(m.id); say(u.o, _t('Uma mina de ouro se esgotou.'), 'bad'); FX.collapse({ x: m.x, z: m.z, r: 2 }); } } u.gs = 2; u.path = null; } return; }
  if (u.car && u.gs !== 2 && (u.car[0] === 'g') !== !!o.id) u.car = null; if (u.car) u.gs = 2;
  if (u.gs === 2) { const h = u.hl && ent(u.hl) || nearHall(u); if (!h) { u.ord = null; return; } u.hl = h.id; if (gap(u, h) < .55) { if (u.car) { const n = u.car[1] * (p.inc || 1); if (u.car[0] === 'g') { p.g += n; p.st.g += n; } else { p.w += n; p.st.w += n; } FX.deposit(u, h); } u.car = null; u.hl = 0; u.gs = 0; u.path = null; if (u.qu.length) next(u); } else go(u, h.x, h.z, .1, h.id); return; }
  if (o.id) { const m = ent(o.id); if (!m) { let b = null, bd = 16; for (const e of G.ents.values()) if (e.k === 'm') { const d = Math.hypot(e.x - u.x, e.z - u.z); if (d < bd) { bd = d; b = e; } } if (b) o.id = b.id; else { o.id = 0; o.c = treeNear(u.x, u.z, 20); if (o.c < 0) next(u); } return; } if (gap(u, m) < .55) { u.path = null; if (m.bz <= G.t) { m.bz = G.t + .62; u.hid = 1; u.gt = G.t + 2.2; } } else go(u, m.x, m.z, .1, m.id); return; }
  if (o.c === undefined || o.c < 0 || WD.tree[o.c] <= 0) { const h = nearHall(u); o.c = treeNear(u.x, u.z, 16, h); u.path = null; u.gt = 0; if (o.c < 0) next(u); return; } const tx = o.c % N + .5, tz = (o.c / N | 0) + .5;
  if (Math.hypot(tx - u.x, tz - u.z) < 1.35) { u.path = null; turn(u, Math.atan2(tx - u.x, tz - u.z), 10); if (!u.gt) u.gt = G.t + 4.2; if (u.at === 0) { u.at = .001; u.ad = .8; u.aid = 0; FX.chop(tx, tz); } if (G.t >= u.gt) { u.gt = 0; cutTree(o.c, 10); u.car = ['w', 10]; u.gs = 2; } } else { u.gt = 0; if (go(u, tx, tz, .9, 0, o.c)) { u.x += (tx - u.x) * .1; u.z += (tz - u.z) * .1; if ((u.tf = (u.tf || 0) + 1) > 20) { u.tf = 0; o.c = -1; } } }
}
const nearHall = u => { let b = null, bd = 1e9; for (const h of halls(u.o)) { const d = Math.hypot(h.x - u.x, h.z - u.z); if (d < bd) { bd = d; b = h; } } return b; };
const afford = (p, c) => p.g >= c.g && p.w >= (c.w || 0);
function pay(p, c) { if (!afford(p, c)) { say(p.i, p.g < c.g ? _t('Falta ouro.') : _t('Falta madeira.'), 'bad'); return false; } p.g -= c.g; p.w -= c.w || 0; return true; }
function supply() { for (const p of G.players) { p.su = 0; p.sm = 0; } for (const e of G.ents.values()) { const p = P(e.o); if (!p) continue; if (e.k === 'u') p.su += U[e.t].s; else if (e.k === 'b') { if (e.pg >= 1) p.sm += B[e.t].sup || 0; for (const q of e.q) if (q.k === 'u' || q.k === 'rev') p.su += U[q.t].s; } } for (const p of G.players) p.sm = Math.min(MAXSUP, p.sm); }
function canPlace(t, x, z, o, w) { const d = B[t], s = d.sz, a = Math.round(x - s / 2), b = Math.round(z - s / 2); let lo = 99, hi = -99; for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const X = a + i, Z = b + j; if (X < 2 || Z < 2 || X > N - 3 || Z > N - 3 || WD.blk[Z * N + X]) return false; const h = WD.H[Z * V + X]; lo = Math.min(lo, h); hi = Math.max(hi, h); if (o === G.me && !G.exp[Z * N + X]) return false; } if (hi - lo > 1.3 || lo < .02) return false; if (d.k === 'hall') for (const e of G.ents.values()) if (e.k === 'm' && Math.max(Math.abs(e.x - x), Math.abs(e.z - z)) < 7) return false; for (const i of G.items) if (Math.abs(i.x - x) < s / 2 && Math.abs(i.z - z) < s / 2) return false; let ok = true; forNear(x, z, s / 2 + .2, e => { if (e.k === 'u' && e.o !== o && !e.fly) ok = false; }); return ok; }
const hasBld = (p, k) => { for (const e of G.ents.values()) if (e.k === 'b' && e.o === p.i && B[e.t].k === k && e.pg >= 1) return true; return false; };
function reqMiss(p, d) { if ((d.ti || 1) > p.tier) return _t('Requer ') + TIERN[p.f][d.ti - 1]; for (const r of d.req || []) if (!hasBld(p, r)) return _t('Requer ') + B[p.f + '_' + r].n; return ''; }
const findHero = (p, t) => { for (const e of G.ents.values()) if (e.o === p.i && e.t === t && e.k === 'u') return e; for (const e of G.ents.values()) if (e.o === p.i && e.k === 'b') for (const q of e.q) if (q.t === t) return q; return null; };
const nHeroes = p => { let n = p.dead.length; for (const e of G.ents.values()) if (e.o === p.i) { if (e.lv) n++; if (e.k === 'b') for (const q of e.q) if (q.k === 'u' && U[q.t].hero) n++; } return n; };
const upCost = (p, i) => i === 2 ? UPS : UPC[p.up[i]];
function train(b, k, t) { // k: u | up | tier | rev
  const p = P(b.o); if (b.pg < 1 || b.q.length >= 6) return false; let c, bt, d;
  if (k === 'u') { d = U[t]; const m = reqMiss(p, d); if (m) { say(b.o, m + '.', 'bad'); return false; } if (d.hero) { if (findHero(p, t) || p.dead.some(x => x.t === t)) return false; if (nHeroes(p) >= p.tier) { say(b.o, _t('Melhore seu centro para ter outro herói.'), 'bad'); return false; } } c = d.hero && nHeroes(p) === 0 ? { g: 0, w: 0 } : d; bt = d.bt; if (p.su + d.s > p.sm) { say(b.o, p.sm >= MAXSUP ? _t('Limite máximo de suprimento.') : _f`Falta suprimento: construa mais ${B[p.f + '_house'].n}.`, 'bad'); return false; } }
  else if (k === 'rev') { d = U[t]; const r = p.dead.find(x => x.t === t); if (!r) return false; c = { g: 150 + r.lv * 50, w: 0 }; bt = 18 + r.lv * 3; if (p.su + d.s > p.sm) { say(b.o, _t('Falta suprimento.'), 'bad'); return false; } }
  else if (k === 'up') { if (upBusy(p, t)) return false; c = upCost(p, t); if (!c || (t === 2 && p.up[2])) return false; const ti = t === 2 ? 2 : p.up[t] + 1; if (ti > p.tier) { say(b.o, _t('Requer ') + TIERN[p.f][ti - 1] + '.', 'bad'); return false; } bt = c.bt; }
  else { if (p.tier >= 3 || tierBusy(p)) return false; if (p.tier === 1 && !hasBld(p, 'barr')) { say(b.o, _t('Requer ') + B[p.f + '_barr'].n + '.', 'bad'); return false; } if (p.tier === 2 && !hasBld(p, 'forge')) { say(b.o, _t('Requer ') + B[p.f + '_forge'].n + '.', 'bad'); return false; } c = TIERC[p.tier + 1]; bt = c.bt; }
  if (!pay(p, c)) return false; const it = { k, t, tm: 0, tot: bt, c: [c.g, c.w || 0] }; if (k === 'rev') { it.r = p.dead.find(x => x.t === t); p.dead = p.dead.filter(x => x.t !== t); } b.q.push(it); supply(); return true;
}
const upBusy = (p, i) => { for (const e of G.ents.values()) if (e.k === 'b' && e.o === p.i) for (const q of e.q) if (q.k === 'up' && q.t === i) return true; return false; }, tierBusy = p => { for (const e of G.ents.values()) if (e.k === 'b' && e.o === p.i) for (const q of e.q) if (q.k === 'tier') return true; return false; };
function refund(p, q, f) { p.g += q.c[0] * f; p.w += q.c[1] * f; if (q.k === 'rev') p.dead.push(q.r); }
function cancelQ(b, i) { const q = b.q[i]; if (!q) return; b.q.splice(i, 1); refund(P(b.o), q, 1); supply(); }
function stepB(b) {
  const d = B[b.t], p = P(b.o); b.ox = b.x; b.oz = b.z; if (b.fl > 0) b.fl -= DT * 3;
  if (b.pg < 1) { const w = b.bw || 0; b.bw = 0; if (w) { const k = DT / d.bt * (1 + (Math.min(w, 5) - 1) * .5); b.pg += k; b.hp = Math.min(b.mhp, b.hp + b.mhp * .9 * k); if (b.pg >= 1) { b.pg = 1; FX.done(b); supply(); say(b.o, _f`${d.n}: construção concluída.`, 'good'); } } return; }
  const q = b.q[0]; if (q) { q.tm += DT; if (q.tm >= q.tot) { b.q.shift(); if (q.k === 'u' || q.k === 'rev') { const r = b.rl, a = r ? Math.atan2(r.x - b.x, r.z - b.z) : .2, s = freeNear(b.x + Math.sin(a) * (b.r + .8), b.z + Math.cos(a) * (b.r + .8)), u = addU(q.t, b.o, s[0], s[1]); u.yaw = a; if (q.r) { u.lv = q.r.lv; u.xp = q.r.xp; u.sp = q.r.sp; u.abl = q.r.abl; u.it = q.r.it; u.mhp += (u.lv - 1) * 85 + itS(u, 'hp'); u.hp = u.mhp; u.mmp += (u.lv - 1) * 28 + itS(u, 'mp'); u.mp = u.mmp * .6; } if (U[q.t].hero) { FX.level(u, 1); if (b.o === G.me) UI.msg(q.r ? _f`${U[q.t].n}, ${U[q.t].ti2}, retorna ao campo de batalha.` : _f`${U[q.t].n}, ${U[q.t].ti2}, chega ao campo de batalha.`, 'good'); } if (r) { const t = r.id && ent(r.id); if (U[q.t].role === 'w' && (t && t.k === 'm' || r.c !== undefined)) u.ord = { t: 'gather', id: t ? t.id : 0, c: r.c }; else u.ord = t && t.k !== 'm' && t.o === b.o ? { t: 'follow', id: t.id } : { t: U[q.t].role === 'w' ? 'move' : 'amove', x: r.x, z: r.z }; } FX.born(u); }
      else if (q.k === 'up') { p.up[q.t]++; if (q.t === 2 && p.f === 'h') for (const e of G.ents.values()) if (e.o === b.o && e.k === 'u' && !U[e.t].hero && !U[e.t].sm) { const a = Math.round(U[e.t].hp * .15); e.mhp += a; e.hp += a; } say(b.o, _f`Pesquisa concluída: ${FACTIONS[p.f].up[q.t]}.`, 'good'); }
      else { p.tier++; for (const h of halls(b.o)) h.tier = p.tier; b.mhp += 500; b.hp += 500; FX.done(b); say(b.o, _f`Seu centro agora é: ${TIERN[p.f][p.tier - 1]}.`, 'good'); } supply(); } }
  if (d.d) { if (b.cd > 0) b.cd -= DT; if (b.cd <= 0 && (G.tk + b.id) % 4 === 0) { const foe = k => near(b, rangeOf(b) + b.r, e => isFoe(b, e) && e.k === k && !calm(b, e)), t = foe('u') || d.k === 'tower' && foe('b'); if (t) { b.cd = d.cd; b.yaw2 = Math.atan2(t.x - b.x, t.z - b.z); const y = b.yaw; b.yaw = b.yaw2; strike(b, t); b.yaw = y; } } }
}
function stepProj() {
  for (const p of G.proj) { const t = p.id && ent(p.id); if (t && t.hp > 0) { p.tx = t.x; p.tz = t.z; p.ty = hAt(t.x, t.z) + (t.fly ? 2.9 : t.k === 'b' ? 1.6 : .95); } p.lx = p.x; p.ly = p.y; p.lz = p.z; p.p = Math.min(1, p.p + DT / p.T); p.x = lerp(p.x0, p.tx, p.p); p.z = lerp(p.z0, p.tz, p.p); p.y = lerp(p.y0, p.ty, p.p) + Math.sin(p.p * Math.PI) * p.arc;
    if (p.p >= 1) { p.dn = 1; const s = ent(p.src) || { o: p.o, buffs: [], x: p.x0, z: p.z0, k: 'x' }; FX.impact(p); if (p.spl) { foesIn(p.o, p.tx, p.tz, p.spl, e => { if (e.fly && p.dt === 's') return; hurt(e, p.d * (t && e.id === t.id ? 1 : .55), p.dt, s.id ? s : null); }); } else if (t && t.hp > 0) { const ev = t.k === 'u' && p.dt !== 'm' ? UD(t).ev : 0; if (ev && Math.random() < ev) FX.text(t, 'esquivou', [.8, .9, 1]); else { hurt(t, p.d, p.dt, s.id ? s : null); if (p.b) buff(t, ...p.b); } } } }
  if (G.proj.some(p => p.dn)) G.proj = G.proj.filter(p => !p.dn);
}
/* ---- visão ---- */
const VIS = new Uint8Array(N * N);
const isNight = () => { const t = (G.t / 480 + .12) % 1; return t > .62 && t < .97; }, sightOf = e => { const s = e.k === 'b' ? (e.pg < 1 ? 5 : B[e.t].sight) : UD(e).hero ? 12.5 : e.fly ? 12 : 11; return isNight() && !(P(e.o) && P(e.o).f === 'a') ? s * .78 : s; };
function vision() { VIS.fill(0); for (const e of G.ents.values()) { if (e.o !== G.me && !G.reveal) continue; if (e.k === 'm') continue; const r = sightOf(e), r2 = r * r, a = Math.max(0, e.x - r | 0), b = Math.min(N - 1, e.x + r | 0), c = Math.max(0, e.z - r | 0), d = Math.min(N - 1, e.z + r | 0); for (let z = c; z <= d; z++) for (let x = a; x <= b; x++) { const q = (x + .5 - e.x) ** 2 + (z + .5 - e.z) ** 2; if (q < r2) { VIS[z * N + x] = 1; G.exp[z * N + x] = 1; } } } for (const e of G.ents.values()) if ((e.k === 'b' || e.k === 'm') && !e.seen && visEnt(e)) e.seen = 1; }
const visAt = (x, z) => VIS[cell(clamp(x, 0, N - 1), clamp(z, 0, N - 1))] === 1;
const visEnt = e => { if (e.o === G.me) return true; if (e.k === 'u') return visAt(e.x, e.z); const r = e.r + .4; for (const [a, b] of [[0, 0], [r, r], [-r, r], [r, -r], [-r, -r], [r, 0], [-r, 0], [0, r], [0, -r]]) if (visAt(e.x + a, e.z + b)) return true; return false; };
const meshKey = e => e.k === 'm' ? 'b_mine' : e.k === 'b' ? 'b_' + e.t + (B[e.t].k === 'hall' && P(e.o).tier > 1 ? P(e.o).tier : '') : e.t;
/* ---- passo geral ---- */
function step() {
  if (G.over && !G.cont) { return; } G.t += DT; G.tk++; G.pq = 0; rehash();
  for (const e of [...G.ents.values()]) { if (e.hp <= 0) continue; if (e.k === 'u') stepU(e); else if (e.k === 'b') stepB(e); } separate(); stepProj();
  for (const Z of G.zones) { Z.t -= DT; Z.nt -= DT; if (Z.nt <= 0) { Z.nt += Z.iv; const s = ent(Z.src); AB[Z.k].tick(Z.o, Z, s && s.hp > 0 ? s : null); } } G.zones = G.zones.filter(z => z.t > 0);
  if (G.tk % 4 === 0) vision(); if (G.tk % 100 === 0) G.corpses = G.corpses.filter(c => G.t - c.t < 32 && G.t - c.t >= 0);
  for (const p of G.players) if (p.ai && p.alive) AI.step(p);
  if (G.tk % 20 === 0) { for (const p of G.players) if (p.alive) { let n = 0; for (const e of G.ents.values()) if (e.k === 'b' && e.o === p.i) n++; if (!n) { p.alive = false; for (const e of [...G.ents.values()]) if (e.o === p.i) kill(e, null); if (p.i !== G.me) UI.msg(_f`${FACTIONS[p.f].names[0]} foi eliminado!`, 'good'); } } if (!G.over) { if (!P(G.me).alive) { G.over = -1; UI.end(false); } else if (G.players.length > 1 && G.players.every(p => p.i === G.me || !p.alive)) { G.over = 1; UI.end(true); } } }
}
/* ---- ordens ---- */
function give(u, o, q) { if (u.k !== 'u') return; if (UD(u).role === 'w' && u.ord && u.ord.t === 'gather' && o.t !== 'gather') u.last = { t: 'gather', id: u.ord.id, c: u.ord.c }; if (o.t === 'gather') u.last = null; if (o.t === 'move' || o.t === 'stop' || o.t === 'hold') u.last = null; if (u.hid) { u.hid = 0; const m = ent(u.ord.id); if (m) { const q2 = freeNear(m.x, m.z + 2.5); u.x = u.ox = q2[0]; u.z = u.oz = q2[1]; } }
  if (q && u.ord) { u.qu.push(o); return; } u.qu = []; u.path = null; u.gs = 0; u.gt = 0; u.tg = 0; u.sk = u.skn = 0; u.rp = 0; if (u.at < .5) { u.at = 0; } u.back = 0; if (o.t === 'stop') { u.ord = null; u.hx = u.x; u.hz = u.z; } else u.ord = o; }
function groupMove(us, t, x, z, q) { us = us.filter(u => u.k === 'u'); if (us.length === 1) { const p = us[0].fly ? [x, z] : freeNear(x, z); return give(us[0], { t, x: p[0], z: p[1], x2: us[0].x, z2: us[0].z }, q); } let cx = 0, cz = 0; for (const u of us) { cx += u.x / us.length; cz += u.z / us.length; } const a = Math.atan2(x - cx, z - cz), n = us.length, cols = Math.ceil(Math.sqrt(n * 1.8)); const rk = u => { const d = UD(u); return (d.rg > 2 ? d.dt === 's' ? 30 : 20 : d.role === 'w' ? 40 : 0) + (d.hero ? 5 : 0) - (d.hp / 1000); }; us = [...us].sort((a, b) => rk(a) - rk(b)); let row = 0, i = 0; while (i < n) { const line = us.slice(i, i + cols), wd = line.reduce((s, u) => s + u.r * 2 + .35, 0); let o = -wd / 2; line.sort((p, q) => ((p.x - cx) * Math.cos(a) - (p.z - cz) * Math.sin(a)) - ((q.x - cx) * Math.cos(a) - (q.z - cz) * Math.sin(a))); let dep = 0; for (const u of line) { o += u.r + .17; const X = x + Math.cos(a) * o - Math.sin(a) * row, Z = z - Math.sin(a) * o - Math.cos(a) * row, p = u.fly ? [X, Z] : freeNear(X, Z); give(u, { t, x: p[0], z: p[1], x2: u.x, z2: u.z }, q); o += u.r + .17; dep = Math.max(dep, u.r); } row += dep * 2 + .45; i += cols; } }
/* ---- salvar ---- */
function pack() { const o = { ...G, ents: [...G.ents.values()].map(e => ({ ...e, path: null })), exp: '' }; let s = '', c = 0, v = G.exp[0]; const r = []; for (let i = 0; i < G.exp.length; i++) { if (G.exp[i] === v) c++; else { r.push(c); c = 1; v = G.exp[i]; } } r.push(c); o.exp = [G.exp[0], ...r]; return o; }
function unpack(o) { if (!o || o.v !== 2) return false; genWorld(o.seed, o.map); FX.reset && FX.reset(); const x = new Uint8Array(N * N); let v = o.exp[0], i = 0; for (const c of o.exp.slice(1)) { x.fill(v, i, i + c); i += c; v ^= 1; } G = { ...o, exp: x, ents: new Map(o.ents.map(e => [e.id, e])) }; for (const p of G.players) if (p.ai) p.inc = aiInc(p.f, p.ai.diff); for (const k in G.cut) { WD.tree[k] = G.cut[k]; if (G.cut[k] <= 0) { WD.tree[k] = 0; WD.blk[k] = 0; } } for (const e of G.ents.values()) if (e.k === 'b') fill(e.x, e.z, B[e.t].sz, e.id); else if (e.k === 'm') fill(e.x, e.z, 4, e.id); rehash(); supply(); vision(); return true; }
