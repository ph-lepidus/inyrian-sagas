// uso: node bal.js worker '<json job>' | node bal.js <set>
const {execFile}=require('child_process'),os=require('os');const {JOGO}=require('./caminhos.js');
const PROF={
 oldEasy:{inc:.75,iv:36,late:1,wk:10,cap:[1e9,0],first:450,gap:80,thr:[1000,1900,2800,3800],brk:4,miss:.65,her:3,tw:2,exp:1e9,flee:0,crp:8},
 oldNormal:{inc:1,iv:22,late:1,wk:10,cap:[1e9,0],first:330,gap:45,thr:[1250,2300,3400,4600],brk:3,miss:.3,her:3,tw:4,exp:380,flee:1,crp:8},
 // jogador casual e iniciante simulados: renda cheia, decisões lentas, construção atrasada
 casual:{inc:1,iv:90,late:1.7,wk:9,cap:[600,135],first:720,gap:90,thr:[1600,2300,3000,3800],brk:0,miss:.7,her:2,tw:2,exp:1e9,flee:0,crp:60},
 novice:{inc:1,iv:160,late:2.3,wk:7,cap:[400,85],first:900,gap:120,thr:[1300,1800,2400,3000],brk:0,miss:.85,her:1,tw:1,exp:1e9,flee:0,crp:120}};
if(process.argv[2]==='worker'){const j=JSON.parse(process.argv[3]);const X=require('./h.js')(JOGO);const ov=JSON.parse(process.env.OV||'{}');for(const t in ov)Object.assign(X.U[t]||X.B[t],ov[t]);if(process.env.AN)Object.assign(X.AIL[1],JSON.parse(process.env.AN));if(process.env.PAC)X.setPac(JSON.parse(process.env.PAC));if(process.env.MIX)X.AI.MIX.v=JSON.parse(process.env.MIX);if(process.env.INC)X.setInc(+process.env.INC);if(process.env.CPF)X.setCpf(+process.env.CPF);const id={easy:0,normal:1,hard:2};
 const lv=n=>{if(n in id)return id[n];X.addProfile(PROF[n]);return X.AIL.length-1};const ds=j.p.map(p=>lv(p[1]));
 X.newGame({seed:j.seed,map:0,players:j.p.map((p,i)=>({f:p[0],ai:1,diff:ds[i]}))});const G=X.G;G.exp.fill(1);const pows=[];let fa=0;
 const max=(j.max||40)*60;while(G.t<max&&!G.over){X.step();if(G.players[1].ai.st==='attack'&&!fa)fa=G.t;if(G.tk%(20*(+process.env.PI||300))===0)pows.push(G.players.map(p=>{let s=[];for(const e of G.ents.values())if(e.o===p.i&&e.k==='u'&&X.U[e.t].role!=='w')s.push(e);return X.AI.pow(s)|0}))}
 console.log(JSON.stringify({p:j.p,seed:j.seed,over:G.over,t:+(G.t/60).toFixed(1),fa:+(fa/60).toFixed(1),pows}));process.exit();}
const run=async(jobs)=>{const res=[];let i=0;await Promise.all([...Array(os.cpus().length)].map(async()=>{while(i<jobs.length){const j=jobs[i++];await new Promise(r=>execFile('node',[__filename,'worker',JSON.stringify(j)],(e,o,se)=>{if(e)console.log('ERR',se.slice(0,300));else res.push(JSON.parse(o));r()}))}}));return res};
module.exports={run};
if(require.main===module)(async()=>{const F=['h','a','o'];const [,,me,foes,n,max]=process.argv;const jobs=[];for(const d of foes.split(','))for(let k=0;k<+n;k++)for(const f of F)jobs.push({seed:100+k*7+F.indexOf(f),max:+max||30,p:[[f,me],[F[(F.indexOf(f)+1+k%2)%3],d]]});
 const r=await run(jobs);for(const d of foes.split(',')){const q=r.filter(x=>x.p[1][1]===d);console.log(me,'vs',d,'W',q.filter(x=>x.over>0).length,'L',q.filter(x=>x.over<0).length,'draw',q.filter(x=>!x.over).length,'| 1st attack',q.map(x=>x.fa).join(' '),'| end',q.map(x=>(x.over>0?'+':x.over<0?'-':'=')+x.t).join(' '));const av=i=>q.map(x=>x.pows[i]).filter(Boolean);console.log('   pow me/foe @5,10,15,20:',[0,1,2,3].map(i=>{const a=av(i);return a.length?[0,1].map(k=>a.reduce((s,x)=>s+x[k],0)/a.length|0).join('/'):'-'}).join('  '))}})();
