# Inyrian Sagas

Jogo de estratégia em tempo real (RTS) de alta fantasia, em 3D, que roda no navegador. Inspirado em Warcraft III, ele se passa no continente de Inyria: escolha um povo, construa a base, colete ouro e madeira, treine heróis e tropas e destrua as bases inimigas.

**Jogue no navegador: https://ph-lepidus.github.io/inyrian-sagas/**

Textos em inglês (padrão), português brasileiro e espanhol.

## Facções

| Facção | Estilo | Aliados |
| --- | --- | --- |
| **Principado de Varograd** | Humanos equilibrados: guerreiros, magos e arqueiros | Anões e Limoth |
| **Dorchaion** | Elfos de magia e arqueiros de longo alcance | Goblins azuis e necromantes de Udenhart |
| **Nogoons** | Orcs das estepes: guerreiros corpo a corpo e bruxos que invocam demônios | Trolls e gigantes |
| **Sereníssima República de Velachia** | Pólvora, cavalaria leve e canhões de cerco | Nenhum, mas tem mais tropas próprias |

## Como jogar

Abra o [link do jogo](https://ph-lepidus.github.io/inyrian-sagas/). Para jogar a partir de uma cópia sua, baixe o repositório e abra o arquivo `index.html` no navegador. Não há nada para instalar nem compilar. A internet só é usada para carregar as fontes.

Para usar um servidor local (precisa do [Node.js](https://nodejs.org)):

```
npm start
```

Depois abra http://localhost:8080. Os controles estão em "How to play", no menu do jogo, e as teclas podem ser trocadas em "Settings".

## Arquivos

| Arquivo | Conteúdo |
| --- | --- |
| `index.html` | Página, estilos e estrutura da tela |
| `main.js` | Início, menu, salvamento e laço principal |
| `engine.js` | Motor 3D (WebGL) |
| `models.js`, `velachia.js` | Modelos das tropas e construções |
| `data.js` | Atributos de unidades, heróis, construções e melhorias |
| `world.js` | Mapas e terreno |
| `sim.js` | Regras da partida: movimento, combate, habilidades |
| `ai.js` | Inteligência artificial e níveis de dificuldade |
| `view.js`, `ui.js` | Câmera, efeitos, painéis e comandos |
| `keys.js` | Atalhos de teclado |
| `audio.js` | Sons |
| `lang.js`, `es.js` | Traduções |

No código, as facções usam as chaves `h` (Varograd), `a` (Dorchaion), `o` (Nogoons) e `v` (Velachia).

### Textos e idiomas

Os textos são escritos em português no código, com `_t('...')`, e essa frase é a chave da tradução. Todo texto novo precisa de versão em inglês, em `lang.js`, e em espanhol, em `es.js`.

## Testes

Os testes de regras e de equilíbrio só precisam do Node.js. Os que abrem o navegador usam o Playwright:

```
npm install
npx playwright install chromium
npm test
```

| Comando | O que verifica |
| --- | --- |
| `node testes/idiomas/chk.js` | Traduções que faltam em espanhol |
| `node testes/br.js`, `node testes/brv.js` | Partida completa no navegador, com salvar e retomar |
| `node testes/teclas.js`, `ctrl.js`, `grp.js` | Atalhos e grupos de tropas |
| `node testes/creep.js` | Criaturas neutras só lutam se forem atacadas |
| `node testes/torres.js` | Torres só atiram em construções quando não há tropas no alcance |
| `node testes/her.js normal 0 10 vh,va,vo` | Vitórias da IA contra a IA, por par de facções |
| `node testes/arena.js 4` | Lutas entre exércitos de mesmo custo |

Os testes mostram o resultado no terminal: procure por `FALHA` ou por uma lista de `erros` que não esteja vazia. As capturas de tela vão para `testes/capturas/`.
