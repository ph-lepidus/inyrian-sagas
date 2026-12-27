const {chromium}=require('playwright');const {JOGO,SAIDA}=require('../caminhos.js');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await (await b.newContext({viewport:{width:390,height:844},locale:'es-ES'})).newPage();await p.addInitScript(()=>{window.NOLOOP=1});await p.goto('file://'+JOGO+'/index.html');await p.waitForTimeout(400);await p.click('#bs');
for(const l of ['pt-BR','es']){console.log(l,await p.evaluate(l=>{changeLang(l);UI.end(1);const t=document.querySelector('#dlg table'),d=t.parentElement;return [t.scrollWidth,d.clientWidth,d.scrollWidth]},l))}
await p.screenshot({path:SAIDA+'/end.png'});await b.close()})()
