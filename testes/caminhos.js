// Pasta do jogo e pasta das capturas de tela. Para testar outra cópia do jogo: JOGO=/caminho node testes/br.js
const path=require('path'),fs=require('fs');
const JOGO=path.resolve(process.env.JOGO||path.join(__dirname,'..')),SAIDA=path.join(__dirname,'capturas');
fs.mkdirSync(SAIDA,{recursive:true});
module.exports={JOGO,SAIDA};
