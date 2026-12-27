const {JOGO}=require('../caminhos.js');const vm=require('vm'),fs=require('fs'),d=JOGO+'/';const c={};vm.createContext(c);
vm.runInContext(['lang','es'].map(f=>fs.readFileSync(d+f+'.js','utf8')).join('\n')+';globalThis.X={EN,ES:DICT.es,HELP}',c);const {EN,ES,HELP}=c.X;
const ph=s=>(s.match(/\{\w+\}/g)||[]).sort().join(),nm=s=>(s.replace(/\{\w+\}/g,'').replace(/,(\d)/g,'.$1').match(/\d+(\.\d+)?/g)||[]).sort().join();
console.log(Object.keys(EN).length,Object.keys(ES).length);
console.log('sem tradução:',Object.keys(EN).filter(k=>!(k in ES)));console.log('chave errada:',Object.keys(ES).filter(k=>!(k in EN)));
console.log('marcadores:',Object.keys(ES).filter(k=>ph(k)!==ph(ES[k])),ph(HELP.en)===ph(HELP.es));console.log('números:',Object.keys(ES).filter(k=>nm(k)!==nm(ES[k])));
console.log('resto de português:',Object.values(ES).concat(HELP.es).filter(s=>/[ãõçêôà]|(?<!\p{L})(não|com|uma|ou|em|dos|das|do|da)(?!\p{L})/iu.test(s)));
