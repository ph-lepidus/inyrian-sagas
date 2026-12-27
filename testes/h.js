const fs=require('fs'),vm=require('vm'),path=require('path');
module.exports=(dir,extra='')=>{const nop=()=>{};const pr=new Proxy(nop,{get:(t,k)=>k===Symbol.toPrimitive?()=>0:pr,apply:()=>pr});
const ctx={console,Math,performance,FX:new Proxy({},{get:()=>nop}),UI:new Proxy({},{get:()=>nop}),window:{},document:pr};vm.createContext(ctx);
let src='';for(const f of ['engine','world','data','lang','sim','ai'])src+=(f==='engine'?fs.readFileSync(path.join(dir,'engine.js'),'utf8').split('\n').filter((l,i)=>i<37).join('\n'):fs.readFileSync(path.join(dir,f+'.js'),'utf8').replace(/^'use strict';/,''))+'\n';
src+=extra+`;globalThis.X={get G(){return G},newGame,step,give,groupMove,U,B,UD,ent,NEU,AI,addU,addB,hurt,inFight,pack,unpack,CAMPS,AIL:typeof AIL==='undefined'?null:AIL,cast,get WD(){return WD},setPac:o=>Object.assign(PAC,o),setCpf:x=>CPF.v=x,setInc:x=>INCF.v=x,addProfile:o=>AIL.push(o)};`;
vm.runInContext(src,ctx);return ctx.X;};
