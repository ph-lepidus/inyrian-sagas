const {chromium}=require('playwright');const {JOGO,SAIDA}=require('./caminhos.js');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:1000,height:640},locale:'pt-BR'});const er=[];p.on('pageerror',e=>er.push(e.message));await p.addInitScript(()=>{window.NOLOOP=1;
 /* imita o aplicativo: engole o aperto de Ctrl + número */ addEventListener('keydown',e=>{if(window.SW&&e.ctrlKey&&/^Digit/.test(e.code)){e.stopImmediatePropagation();e.preventDefault()}},true)});
await p.goto('file://'+JOGO+'/index.html');await p.waitForTimeout(400);await p.click('#bs');const ev=(f,a)=>p.evaluate(f,a),ok=(n,c)=>console.log(c?'ok ':'FALHA',n);
await ev(()=>{const h=P(0).home,mk=(t,n,z)=>[...Array(n)].map((_,i)=>addU(t,0,h[0]+5+i,h[1]+z).id);window.A=mk('h_archer',4,6);window.D=mk('h_druz',3,8);rehash();vision();window.S=x=>{UI.select(x,1);UI.panel()};S(A);SW=1});const k=p.keyboard;
await k.press('Control+Digit1');ok('Ctrl+1 engolido guarda ao soltar',await ev(()=>UI.grp[1]&&UI.grp[1].join()===A.join()));
await ev(()=>S(D));await k.down('Control');await k.down('Digit2');await k.up('Control');await k.up('Digit2');ok('Ctrl solto antes do número',await ev(()=>UI.grp[2]&&UI.grp[2].join()===D.join()));
await p.waitForTimeout(400);await ev(()=>S([]));await k.press('Digit1');ok('1 seleciona',await ev(()=>UI.sel.length===4));
await k.press('Digit2');ok('2 seleciona, grupo 2 intacto',await ev(()=>UI.sel.length===3&&UI.grp[2].length===3));
await ev(()=>{SW=0;S(D)});let n=await ev(()=>{window.cn=0;const f=UI.setGroup;UI.setGroup=function(n){cn++;return f.call(this,n)};return 0});await k.press('Control+Digit3');ok('Ctrl+3 normal guarda uma vez só',await ev(()=>cn===1));
await k.down('Digit1');await k.down('Control');await k.up('Digit1');await k.up('Control');ok('1 e depois Ctrl não troca o grupo',await ev(()=>UI.grp[1].join()===A.join()&&cn===1));
await k.press('Alt+Digit4');await k.press('Shift+Digit5');ok('Alt e Shift',await ev(()=>UI.grp[4]&&UI.grp[5]&&cn===3));
await ev(()=>{KB.gm='alt';SW=1});await k.press('Control+Digit6');ok('respeita a escolha Alt',await ev(()=>!UI.grp[6]));console.log('erros',er);await b.close()})()
