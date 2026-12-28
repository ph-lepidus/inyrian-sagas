// torres atiram em construções inimigas só quando não há tropa inimiga no alcance. node torres.js
const { JOGO } = require('./caminhos.js'), X = require('./h.js')(JOGO); let falhas = 0;
const ok = (n, c) => { console.log((c ? 'ok     ' : 'FALHA  ') + n); if (!c) falhas++; }, anda = s => { for (let i = 0; i < s * 20; i++) X.step(); };
for (const f of 'hoav') {
  X.newGame({ seed: 42, map: 0, players: [{ f, ai: 0, diff: 1 }, { f: f === 'h' ? 'o' : 'h', ai: 0, diff: 1 }] }); const G = X.G, h = [...G.ents.values()].find(e => e.k === 'b' && e.o === 0), r = G.players[1].f;
  const x = h.x, z = h.z + 14, casa = X.addB(r + '_house', 1, x, z, 1), forte = X.addB(f + '_hall', 0, x - 7, z, 1); anda(5);
  ok(f + ': a fortaleza não atira em construção', casa.hp === casa.mhp); X.G.ents.delete(forte.id);
  const torre = X.addB(f + '_tower', 0, x + 5, z, 1); anda(6); ok(f + ': a torre atira em construção', casa.hp < casa.mhp);
  const t = X.addU(r + (r === 'h' ? '_druz' : '_grunt'), 1, x + 5, z + 5); t.hp = t.mhp = 5000; anda(1.5); const v = casa.hp; anda(5);
  ok(f + ': com tropa no alcance, deixa a construção', casa.hp === v && t.hp < t.mhp); t.hp = 0; G.ents.delete(t.id); torre.hp = torre.mhp; anda(5); ok(f + ': sem a tropa, volta à construção', casa.hp < v);
}
console.log(falhas + ' falha(s)'); process.exit(falhas ? 1 : 0);
