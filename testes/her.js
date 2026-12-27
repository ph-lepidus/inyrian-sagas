// cada semente é jogada duas vezes, trocando os lados, porque a distância até a mina varia entre as bases
// node her.js dif s0 n pares : vitórias por par e pelo primeiro herói de Velachia (0 Ludmila, 1 Dmitar)
const {run}=require('./bal.js');(async()=>{const [,,d,s0,n,pr]=process.argv,jobs=[];for(const x of pr.split(','))for(let k=+s0;k<+s0+ +n;k++){const [a,b]=x;jobs.push({seed:300+(k>>1)*13+97*pr.indexOf(x),max:35,p:k%2?[[a,d],[b,d]]:[[b,d],[a,d]]})}
const r=await run(jobs),t={},h={};for(const x of r){const f=x.p.map(y=>y[0]),i=f.indexOf('v'),k=f.slice().sort().join('-');const w=x.over>0?f[0]:x.over<0?f[1]:'emp';(t[k]??={})[w]=(t[k][w]||0)+1;if(i>=0){const q=['Ludmila','Dmitar'][(x.seed+i)%2];(h[q]??=[0,0])[w==='v'?0:1]++}}console.log(d,JSON.stringify(t),JSON.stringify(h))})()
