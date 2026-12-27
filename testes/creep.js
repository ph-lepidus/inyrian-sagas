// Criaturas neutras só lutam se forem atacadas. node creep.js: provocar e recuar | node creep.js 0 (ou 1, 2): um terço das tropas parado no acampamento
const {JOGO}=require('./caminhos.js'),load=require('./h.js');
const run=(X,s)=>{for(let i=0;i<s*20;i++)X.step()};
const setup=(X,seed=5)=>{X.newGame({seed,map:0,players:[{f:'a',ai:0},{f:'o',ai:0}]});X.G.exp.fill(1);return X.G};
const creeps=(G,c)=>[...G.ents.values()].filter(e=>e.camp===c);
const full=a=>a.every(e=>e.hp>=e.mhp-.01);
const SH=process.argv[2]||'x';let k=0;{const X=load(JOGO);let bad=0,tot=0,bn=[];
 for(const t of Object.keys(X.U)){if(t[0]==='c'&&t[1]==='_')continue;for(const ty of [0,2,4]){if(SH==='x'||k++%3!=SH)continue;let G=setup(X);const c=G.camps.findIndex(c=>c.ty===ty),C=G.camps[c],cr=creeps(G,c);const us=[0,1,2].map(i=>X.addU(t,0,C.x+(i-1),C.z+.5));us.forEach(u=>{u.mp=u.mmp;u.mhp=u.hp=5000;u.lv&&(u.abl={});});run(X,20);tot++;if(!full(cr)||us.some(u=>u.hp<5000&&u.hp>0&&X.ent(u.id))){bad++;bn.push(t+ty)}}}
 console.log('idle inside camp: fights',bad,'/',tot,bn);
 if(SH!=='x')process.exit();
 // attack -> whole camp retaliates; retreat -> calm
 for(const ty of [0,1,2,3,4]){const G=setup(X),c=G.camps.findIndex(c=>c.ty===ty),C=G.camps[c],cr=creeps(G,c);const hx=cr.map(e=>[e.x,e.z]);const u=X.addU('a_archer',0,C.x+7,C.z);const by=X.addU('o_grunt',1,C.x+1,C.z);u.hp=u.mhp=by.hp=by.mhp=1e5;X.give(u,{t:'attack',id:cr[0].id});run(X,6);const mad=cr.filter(e=>e.tg===u.id||e.hp<=0).length,byhit=by.hp<1e5;
  X.give(u,{t:'move',x:G.players[0].home[0],z:G.players[0].home[1]});run(X,45);const live=cr.filter(e=>X.ent(e.id));
  console.log('camp',ty,'provoked',mad+'/'+cr.length,'attacker hurt',u.hp<1e5,'bystander hit',byhit,'after retreat calm',live.every(e=>!e.prv&&!e.tg),'home',live.every(e=>Math.hypot(e.x-e.hx,e.z-e.hz)<2.5));}
 // amove through vs into
 {const G=setup(X),c=G.camps.findIndex(c=>c.ty===0),C=G.camps[c],cr=creeps(G,c);const us=[...Array(8)].map((_,i)=>X.addU('a_archer',0,C.x+(i%4),C.z+3));X.groupMove(us,'amove',...G.players[0].home);run(X,40);console.log('amove away: untouched',full(cr));X.groupMove(us,'amove',C.x,C.z);run(X,60);console.log('amove into: left',G.camps[c].n,'items',G.items.length,'us',us.filter(u=>X.ent(u.id)).length);}
 // group right-click attack on one creep clears all
 {const G=setup(X),c=G.camps.findIndex(c=>c.ty===1),C=G.camps[c],cr=creeps(G,c);const us=[...Array(8)].map((_,i)=>X.addU('a_blade',0,C.x+7+(i%4),C.z+3));us.forEach(u=>X.give(u,{t:'attack',id:cr[0].id}));run(X,60);console.log('attack one: left',G.camps[c].n);}
 // tower beside, workers beside
 {const G=setup(X),c=G.camps.findIndex(c=>c.ty===1),C=G.camps[c],cr=creeps(G,c);X.addB('a_tower',0,Math.round(C.x)+4,Math.round(C.z),1);run(X,20);console.log('tower: untouched',full(cr));}
 // hero ability
 {const G=setup(X),c=G.camps.findIndex(c=>c.ty===1),C=G.camps[c],cr=creeps(G,c);const h=X.addU('H_ildrath',0,C.x+6,C.z);h.abl={nova:1};h.mp=200;X.give(h,{t:'cast',k:'nova',x:C.x,z:C.z});run(X,3);console.log('spell provokes',cr.filter(e=>e.prv).length)}
 // save round trip + old save
 {const G=setup(X);const o=JSON.parse(JSON.stringify(X.pack()));o.ents.forEach(e=>{if(e.camp!==undefined)e.tg=9});console.log('unpack',X.unpack(o));run(X,5);console.log('ok',[...X.G.ents.values()].filter(e=>e.camp!==undefined).every(e=>!e.tg));}
}
