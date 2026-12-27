// node arena.js reps '<overrides>' : lutas com valor igual, exércitos montados como a IA monta
const {JOGO}=require('./caminhos.js');const X=require('./h.js')(JOGO);
const reps=+process.argv[2]||4,ov=JSON.parse(process.argv[3]||'{}');for(const t in ov)Object.assign(X.U[t],ov[t]);
X.newGame({seed:5,map:0,players:[{f:'h',ai:1,diff:1},{f:'a',ai:1,diff:1}]});const G=X.G;G.exp.fill(1);
const used=G.players.map(p=>p.slot),S=[0,1,2].find(s=>!used.includes(s));const [bx,bz]=X.WD.bases[S];
for(const e of [...G.ents.values()])if(e.k==='u')G.ents.delete(e.id);G.camps.forEach(c=>c.n=0);
X.AI.step=function(p){if((G.tk+p.i*7)%8===0)this.micro(p)};
const LV={H_radomir:['cry','bash'],H_miroslava:['bolt','bear'],H_grukh:['stomp','whirl'],H_zharka:['embers','hound'],H_naevys:['umbral','volley'],H_ildrath:['nova','font'],H_ludmila:['vcharge','vrein'],H_dmitar:['vkeg','vdrill']},HER={h:['H_radomir','H_miroslava'],a:['H_naevys','H_ildrath'],o:['H_grukh','H_zharka'],v:['H_ludmila','H_dmitar']};
const army=(f,i,gold,tier,x,z,hero,up)=>{const M=X.AI.MIX[f],c={};let g=gold;const L=[];for(;;){const o=Object.keys(M).filter(t=>(X.U[t].ti||1)<=tier&&!X.U[t].mech&&t!=='g_bomber'&&t!=='y_hill').sort((a,b)=>(c[a]||0)/M[a]+Math.random()*.25-(c[b]||0)/M[b]-Math.random()*.25)[0];const d=X.U[o],k=d.g+(d.w||0);if(k>g)break;g-=k;c[o]=(c[o]||0)+1;L.push(o)}
 if(hero!==null)L.push(HER[f][hero]);const us=L.map((t,n)=>{const u=X.addU(t,i,x+(n%6-2.5)*1.1,z+(n/6|0)*1.1*(i?1:-1));if(u.lv){for(let l=1;l<3;l++){u.lv++;u.mhp+=85;u.hp+=85;u.mmp+=28}u.sp=0;u.abl={};for(const k of LV[t])u.abl[k]=1;u.abl[LV[t][0]]=2;u.mp=u.mmp*.7}return u});X.groupMove(us,'amove',bx,bz+(i?-1:1)*9);return us};
const val=us=>us.reduce((s,u)=>X.ent(u.id)&&u.hp>0?s+(X.U[u.t].hero?400:X.U[u.t].g+(X.U[u.t].w||0))*u.hp/u.mhp:s,0);
const duel=(a,b,gold,tier,hero)=>{G.players[0].f=a;G.players[1].f=b;for(const p of G.players){p.home=[bx,bz+(p.i?9:-9)];p.dead=[];p.up=tier>1?[1,1,0]:[0,0,0]}G.corpses=[];G.zones=[];G.proj=[];const A=army(a,0,gold,tier,bx,bz-9,hero),B=army(b,1,gold,tier,bx,bz+9,hero);const t0=G.t;let va,vb;do{for(let i=0;i<20;i++)X.step();va=val(A);vb=val(B)}while(va>0&&vb>0&&G.t-t0<100);for(const e of [...G.ents.values()])if(e.k==='u')G.ents.delete(e.id);return (va-vb)/(gold+(hero===null?0:400))};

// matriz de heróis: exército pequeno (como no Normal), um herói nível 3 de cada lado
const F=(process.env.FR||'v')[0];const foes=['h','a','o','v'].filter(f=>f!==F);const old=army;
const duel2=(a,ha,b,hb,gold,tier)=>{G.players[0].f=a;G.players[1].f=b;for(const p of G.players){p.home=[bx,bz+(p.i?9:-9)];p.dead=[];p.up=[0,0,0]}G.corpses=[];G.zones=[];G.proj=[];const A=army(a,0,gold,tier,bx,bz-9,ha),B=army(b,1,gold,tier,bx,bz+9,hb);const t0=G.t;let va,vb;do{for(let i=0;i<20;i++)X.step();va=val(A);vb=val(B)}while(va>0&&vb>0&&G.t-t0<100);for(const e of [...G.ents.values()])if(e.k==='u')G.ents.delete(e.id);return (va-vb)/(gold+400)};
for(const h of [0,1,null]){let l=(h===null?'sem':HER[F][h]).padEnd(12);for(const f of foes)for(const g of (h===null?[null]:[0,1])){let r=0;const n=+process.argv[2]*2;for(let k=0;k<n;k++)r+=k%2?duel2(F,h,f,g,900,2):-duel2(f,g,F,h,900,2);l+=(g===null?f:HER[f][g].slice(2,8))+' '+(r/n).toFixed(2)+'  '}console.log(l)}
