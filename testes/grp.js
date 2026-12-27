const {chromium}=require('playwright');const {JOGO,SAIDA}=require('./caminhos.js');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:1280,height:720},locale:'pt-BR'});const er=[];p.on('pageerror',e=>er.push(e.message));await p.addInitScript(()=>{window.NOLOOP=1});await p.goto('file://'+JOGO+'/index.html');await p.waitForTimeout(400);await p.click('#bs');
await p.evaluate(()=>{const h=P(0).home,mk=(t,n,z)=>[...Array(n)].map((_,i)=>addU(t,0,h[0]+5+i,h[1]+z).id);window.A=mk('h_archer',4,6);window.D=mk('h_druz',3,8);window.R=mk('H_radomir',1,9);rehash();vision();window.S=(x)=>{UI.select(x,1);UI.panel()};window.st=()=>[UI.sel.length,UI.sel.map(i=>ent(i).t)[0]||'-',JSON.stringify(UI.grp)];S([])});
const ok=(n,c)=>console.log(c?'ok ':'FALHA',n);const sel=()=>p.evaluate(()=>UI.sel.slice().sort((a,b)=>a-b).join());const A=await p.evaluate(()=>A.join()),D=await p.evaluate(()=>D.join());const S=x=>p.evaluate(x=>S(window[x]||[]),x),press=k=>p.keyboard.press(k);
await press('Digit1');ok('1 vazio, nada selecionado: avisa',(await p.innerText('#msg')).includes('está vazio'));
await S('A');await press('Digit1');await S('');await press('Digit1');ok('1 guarda; 1 seleciona (Ctrl engolido)',await sel()===A);
let i=2;for(const m of ['Control','Shift','Alt']){await S('D');await press(m+'+Digit'+i);await S('');await press('Digit'+i);ok(m+'+'+i,await sel()===D);i++}
await S('D');await press('Digit1');ok('1 com outra seleção chama o grupo, não troca',await sel()===A);
await S('D');await press('Alt+Digit1');await S('');await press('Digit1');ok('Alt+1 troca',await sel()===D);
await S('A');await p.keyboard.press('Control+Numpad5');await S('');await press('Digit5');ok('Ctrl+Numpad5',await sel()===A);
await p.evaluate(()=>{UI.select(R,1);UI.panel()});await p.click('#grp .ad');await S('');await p.click('#grp [data-g="6"]');ok('botão + e botão do grupo',await p.evaluate(()=>UI.sel.join()===R.join()));
await p.evaluate(()=>VIEW.jump(20,20));await press('Digit1');await press('Digit1');ok('duas vezes centraliza',await p.evaluate(()=>Math.hypot(VIEW.k.x-ent(D[0]).x,VIEW.k.z-ent(D[0]).z)<6));
await S('D');await p.evaluate(()=>{for(let i=0;i<30;i++)tick(.03)});const g=[420,430];await p.mouse.click(g[0],g[1],{button:'right'});console.log(g,await p.evaluate(()=>[JSON.stringify(D.map(i=>ent(i).ord)),VIEW.h,innerWidth]));ok('ordem ao grupo',await p.evaluate(()=>D.every(i=>ent(i).ord&&ent(i).ord.t==='move')));
await p.evaluate(()=>{kill(ent(D[0]),null);UI.panel()});await press('Digit1');ok('morto sai do grupo',(await sel()).split(',').length===2&&await p.innerText('#grp [data-g="1"] sub')==='2');
await p.evaluate(()=>{for(let i=0;i<3;i++)tick(.03);UI.panel()});await p.hover('#grp [data-g="5"]');await p.screenshot({path:SAIDA+'/g1.png'});await p.mouse.move(600,200);
await p.evaluate(()=>{const o=JSON.parse(JSON.stringify(pack()));localStorage.setItem(SK,JSON.stringify(o));toMenu()});await p.click('#bc');await p.waitForTimeout(150);await press('Digit5');ok('grupos voltam ao continuar',await sel()===A);
await p.evaluate(()=>{changeLang('en');UI.panel()});console.log('en:',await p.getAttribute('#grp button','aria-label'));await S('');await press('Digit9');console.log('en:',(await p.innerText('#msg')).trim());
await p.setViewportSize({width:390,height:780});await p.evaluate(()=>{document.body.classList.add('touch');S(D);for(let i=0;i<3;i++)tick(.03);UI.panel()});await p.screenshot({path:SAIDA+'/g2.png'});await p.setViewportSize({width:844,height:390});await p.evaluate(()=>{for(let i=0;i<3;i++)tick(.03)});await p.screenshot({path:SAIDA+'/g3.png'});
await p.evaluate(()=>toMenu());await p.click('#bs');ok('partida nova sem grupos',await p.evaluate(()=>Object.keys(UI.grp).length===0));
console.log('erros',er);await b.close()})()
