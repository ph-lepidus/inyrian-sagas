// Lutas de um grupo de tropas contra Varograd, Dorchaion e Nogoons, com ouro igual. node testes/unit.js v_pike,v_strel
const {JOGO}=require('./caminhos.js');const X=require('./h.js')(JOGO);X.newGame({seed:5,map:0,players:[{f:'v',ai:0},{f:'h',ai:0}]});const G=X.G;const [bx,bz]=X.WD.bases[[0,1,2].find(s=>!G.players.map(p=>p.slot).includes(s))];for(const e of [...G.ents.values()])if(e.k==='u')G.ents.delete(e.id);G.camps.forEach(c=>c.n=0);
const c=t=>X.U[t].g+(X.U[t].w||0);const E=[['h_druz','h_archer','h_volkhv'],['a_archer','a_blade','a_mage'],['o_grunt','t_spear','o_warlock']];
const mk=(L,i,g)=>{const us=[];let k=0,s=0;while(1){const t=L[k%L.length];if(s+c(t)>g)break;s+=c(t);const u=X.addU(t,i,bx+(k%6-2.5)*1.1,bz+(i?9:-9)+(k/6|0)*(i?1:-1));us.push(u);k++}X.groupMove(us,'amove',bx,bz+(i?-9:9));return [us,s]};
const val=us=>us.reduce((s,u)=>X.ent(u.id)&&u.hp>0?s+c(u.t)*u.hp/u.mhp:s,0);
const fight=(A,B2)=>{G.corpses=[];G.zones=[];G.proj=[];const [a,s]=mk(A,0,2000),[b,q]=mk(B2,1,2000);const t0=G.t;do{for(let i=0;i<20;i++)X.step()}while(val(a)>0&&val(b)>0&&G.t-t0<90);const r=val(a)/s-val(b)/q;for(const e of [...G.ents.values()])if(e.k==='u')G.ents.delete(e.id);return r};
for(const set of process.argv[2].split(';')){const A=set.split(',');console.log(set.padEnd(34),E.map(e=>{let r=0;for(let i=0;i<4;i++)r+=fight(A,e);return (r/4).toFixed(2)}).join('  '))}
