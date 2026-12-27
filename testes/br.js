const {chromium}=require('playwright');const {JOGO,SAIDA}=require('./caminhos.js');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:1000,height:640}});const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>m.type()==='error'&&er.push(m.text()));
await p.addInitScript(()=>{window.NOLOOP=1});await p.goto('file://'+JOGO+'/index.html');await p.waitForTimeout(500);
for(const d of ['0','1','2']){await p.selectOption('#od',d);await p.click('#bs');console.log('diff',d,await p.evaluate(()=>[P(1).inc,P(1).ai.diff]));
 if(d!=='1'){await p.evaluate(()=>toMenu());continue;}
 console.log(await p.evaluate(()=>{G.exp.fill(1);UI.paused=false;const c=G.camps.find(c=>c.ty===1);window.C=c;window.us=[0,1,2,3,4,5].map(i=>addU('h_druz',0,c.x-6+(i%3),c.z+5+(i/3|0)));rehash();vision();VIEW.jump(c.x,c.z);UI.select(us.map(u=>u.id),1);for(let i=0;i<200;i++)step();for(let i=0;i<3;i++)tick(.03);const cr=[...G.ents.values()].filter(e=>e.camp===G.camps.indexOf(c));window.cr=cr;return ['parado 10s, criaturas intactas',cr.every(e=>e.hp>=e.mhp-.01)]}));
 const q=await p.evaluate(()=>VIEW.proj(cr[0].x,hAt(cr[0].x,cr[0].z)+.8,cr[0].z));const bb=await p.locator('#gl').boundingBox();
 await p.mouse.click(bb.x+q[0],bb.y+q[1]);await p.evaluate(()=>tick(.03));await p.waitForTimeout(150);console.log('painel pt:',await p.evaluate(()=>{UI.panel();return document.body.innerText.match(/Criatura neutra|Neutral creature/i)?.[0]}));await p.screenshot({path:SAIDA+'/s1.png'});
 await p.evaluate(()=>changeLang('en'));console.log('en:',await p.evaluate(()=>{UI.panel();return document.body.innerText.match(/Criatura neutra|Neutral creature/i)?.[0]}), await p.evaluate(()=>UI.help().includes('Neutral creatures only fight')));await p.evaluate(()=>changeLang('pt-BR'));console.log('ajuda pt',await p.evaluate(()=>UI.help().includes('só lutam se você atacar')));
 await p.evaluate(()=>UI.select(us.map(u=>u.id),1));await p.mouse.click(bb.x+q[0],bb.y+q[1],{button:'right'});console.log('ordem',await p.evaluate(()=>us[0].ord));
 console.log(await p.evaluate(()=>{for(let i=0;i<40*20;i++)step();for(let i=0;i<3;i++)tick(.03);return ['restam',C.n,'itens',G.items.length]}));await p.screenshot({path:SAIDA+'/s2.png'});
 console.log('salvar/retomar',await p.evaluate(()=>{const o=JSON.parse(JSON.stringify(pack()));o.players[1].inc=1;const r=unpack(o);return [r,P(1).inc]}));await p.evaluate(()=>toMenu());}
console.log('erros',er);await b.close()})()
