// Espanhol no navegador: detecção, menu de idiomas, textos sem tradução, larguras. Esperado: erros [], faltas só nomes próprios
const {chromium}=require('playwright');const {JOGO,SAIDA}=require('../caminhos.js');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const er=[];
for(const loc of ['es-MX','pt-BR','en-US','fr-FR']){const c=await b.newContext({locale:loc});const p=await c.newPage();await p.addInitScript(()=>{window.NOLOOP=1});await p.goto('file://'+JOGO+'/index.html');await p.waitForTimeout(300);console.log(loc,await p.evaluate(()=>[LANG,document.title]));await c.close()}
const p=await (await b.newContext({viewport:{width:1000,height:640},locale:'en-US'})).newPage();p.on('pageerror',e=>er.push(e.message));p.on('console',m=>m.type()==='error'&&!/ERR_|Failed to load/.test(m.text())&&er.push(m.text()));
await p.addInitScript(()=>{window.NOLOOP=1});await p.goto('file://'+JOGO+'/index.html');await p.waitForTimeout(400);
await p.click('#bl');await p.waitForTimeout(300);await p.screenshot({path:SAIDA+'/l0.png'});await p.click('[data-l=es]');await p.screenshot({path:SAIDA+'/l1.png'});await p.click('#p1');
await p.click('[data-f=a]');await p.evaluate(()=>VIEW.frame(.05,1));await p.screenshot({path:SAIDA+'/m1.png'});
const ov=()=>p.evaluate(()=>{const o=[];if(document.documentElement.scrollWidth>innerWidth)o.push('PAGINA');for(const e of document.querySelectorAll('button,select,#hud *,#dlg *')){if(e.offsetParent&&e.clientWidth&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline'&&getComputedStyle(e).overflowX!=='auto')o.push([e.id||e.className||e.tagName,e.innerText&&e.innerText.slice(0,30),e.scrollWidth,e.clientWidth])}return o});
for(const l of ['pt-BR','es']){await p.evaluate(x=>changeLang(x),l);for(const [w,h] of [[1280,720],[390,844],[844,390]]){await p.setViewportSize({width:w,height:h});console.log('menu',l,w,JSON.stringify(await ov()))}await p.setViewportSize({width:390,height:844});if(l==='es')await p.screenshot({path:SAIDA+'/m2.png'})}
await p.setViewportSize({width:1000,height:640});
for(const [q,n] of [['#bh','ajuda'],['#bo','config']]){await p.click(q);await p.waitForTimeout(200);await p.screenshot({path:SAIDA+'/'+n+'.png'});await p.evaluate(()=>UI.dlg())}
await p.click('#bs');
console.log('textos',await p.evaluate(()=>{const bad=new Set(),pt=new Set(Object.keys(EN).filter(k=>DICT.es[k]&&DICT.es[k]!==k));UI.paused=false;const h=P(0).home,scan=()=>{const w=document.createTreeWalker(document.body,4);let n;while(n=w.nextNode()){const s=n.data.trim();if(s&&!/SCRIPT|STYLE/.test(n.parentNode.nodeName)&&(pt.has(s)||/[ãõçêô]|\b(não|uma|com)\b/i.test(s)))bad.add(s)}};
let n=0;for(const t in U){try{const u=addU(t,0,h[0]+6+(n%9),h[1]+8+(n/9|0));n++;if(U[t].hero){u.lv=5;u.sp=3}UI.select([u.id],1);UI.csig=UI.hs=UI.isg=null;UI.panel();scan()}catch(e){bad.add(t+': '+e.message)}}
let i=0;for(const t in B){try{const u=addB(t,0,h[0]+30+(i%6)*5+.5,h[1]+20+(i/6|0)*5+.5,1);i++;UI.select([u.id],1);UI.csig=null;UI.panel();scan()}catch(e){bad.add(t+': '+e.message)}}return [n,i,[...bad]]}));
await p.evaluate(()=>{toMenu();document.getElementById('bs').click();const h=P(0).home;for(let i=0;i<3;i++)addU('H_naevys',0,h[0]+4,h[1]+6);rehash();vision();const u=[...G.ents.values()].find(e=>e.t==='H_naevys');u.lv=3;u.sp=2;UI.select([u.id],1);UI.csig=null;UI.panel();VIEW.frame(.03,1)});await p.waitForTimeout(200);await p.screenshot({path:SAIDA+'/g1.png'});
for(const l of ['pt-BR','es']){await p.evaluate(x=>{changeLang(x);UI.panel()},l);for(const [w,h] of [[1280,720],[390,844],[844,390]]){await p.setViewportSize({width:w,height:h});console.log('jogo',l,w,JSON.stringify(await ov()))}}
await p.setViewportSize({width:1000,height:640});await p.evaluate(()=>{const u=[...G.ents.values()].find(e=>e.o===0&&e.k==='b');UI.select([u.id],1);UI.csig=null;UI.panel();VIEW.frame(.03,1)});await p.hover('#cmd button, .cmd button').catch(e=>console.log('hover',e.message.slice(0,80)));await p.screenshot({path:SAIDA+'/g2.png'});
await p.evaluate(()=>UI.pauseMenu());await p.screenshot({path:SAIDA+'/g3.png'});await p.evaluate(()=>UI.dlg());
await p.reload();await p.waitForTimeout(400);console.log('depois de recarregar',await p.evaluate(()=>[LANG,document.documentElement.lang,document.title]));
console.log('erros',er);await b.close()})()
