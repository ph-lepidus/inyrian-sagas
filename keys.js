'use strict';
/* Teclas de atalho: padrão, troca pelo jogador, nomes na tela. Cada ação guarda o código físico da tecla (e.code). */
const KB = {
  def: { ...Object.fromEntries([...'QWERASDFZXCV'].map((k, i) => ['c' + i, 'Key' + k])), ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => ['g' + n, 'Digit' + n])), h1: 'F1', h2: 'F2', h3: 'F3', ...Object.fromEntries([1, 2, 3, 4, 5, 6].map(n => ['i' + n, 'Numpad' + n])),
    up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', alert: 'Space', army: 'Backquote', idle: 'Period', type: 'Tab', bars: 'Alt', pause: 'KeyP' },
  map: {}, lab: {}, gm: 'any', cap: null,
  /* nomes das ações, em português; a tradução fica em lang.js */
  ttl(a) { const n = +a.slice(1); if (/^c\d/.test(a)) return [4, 5, 6, 7].includes(n) ? _t(['Atacar', 'Parar', 'Manter posição', 'Patrulhar'][n - 4]) : _f`Botão ${n + 1}`; if (/^g\d/.test(a)) return _f`Grupo ${n}`; if (/^h\d/.test(a)) return _f`Herói ${n}`; if (/^i\d/.test(a)) return _f`Item ${n}`; return _t({ up: 'Câmera para cima', down: 'Câmera para baixo', left: 'Câmera para a esquerda', right: 'Câmera para a direita', alert: 'Ir ao último alerta', army: 'Selecionar todo o exército', idle: 'Próximo trabalhador parado', type: 'Alternar o tipo de unidade', bars: 'Mostrar barras de vida (segurar)', pause: 'Pausar' }[a]); },
  code(e) { const c = e.code || (/^[a-z]$/i.test(e.key) ? 'Key' + e.key.toUpperCase() : /^\d$/.test(e.key) ? 'Digit' + e.key : e.key || ''); return c.replace(/^(Alt|Control|Shift|Meta)(Left|Right|Graph)$/, '$1').replace(/^OS(Left|Right)$/, 'Meta'); },
  act(c) { for (const a in this.map) if (this.map[a] === c) return a; return c === 'F4' ? 'army' : ''; },
  is(c, a) { return this.map[a] === c; },
  name(c) { if (!c) return '—'; if (this.lab[c]) return this.lab[c]; const m = /^(?:Key|Digit)(.)$/.exec(c); if (m) return m[1]; if (/^Numpad./.test(c)) { const k = c.slice(6); return 'Num ' + ({ Add: '+', Subtract: '-', Multiply: '*', Divide: '/', Decimal: ',', Comma: '.' }[k] || k); }
    return { Space: _t('Espaço'), ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Period: '.', Comma: ',', Slash: '/', Semicolon: ';', Minus: '-', Equal: '=', Quote: '"', Backquote: LANG === 'en' ? '`' : "'", BracketLeft: '[', BracketRight: ']', Backslash: '\\', IntlBackslash: '\\', Control: 'Ctrl', Delete: 'Del', Insert: 'Ins', PageUp: 'PgUp', PageDown: 'PgDn', CapsLock: 'Caps' }[c] || c; },
  k(a) { return this.name(this.map[a]); },
  esc(s) { return s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); },
  h(a) { return this.esc(this.k(a)); },
  /* aprende o que está escrito na tecla, pois muda de teclado para teclado */
  learn(e) { const c = e.code; if (!/^(Key|Digit|Period|Comma|Slash|Semicolon|Minus|Equal|Quote|Back|Bracket|Intl)/.test(c) || c === 'Backspace' || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey || !e.key || [...e.key].length !== 1) return; const l = e.key.toUpperCase(); if (this.name(c) !== l) { this.lab[c] = l; UI.csig = UI.gs = null; } },
  mod(e) { return this.gm === 'any' ? e.altKey || e.shiftKey || e.ctrlKey || e.metaKey : this.gm === 'alt' ? e.altKey : this.gm === 'shift' ? e.shiftKey : e.ctrlKey || e.metaKey; },
  mods() { return { any: _t('Alt, Shift ou Ctrl'), alt: 'Alt', shift: 'Shift', ctrl: 'Ctrl' }[this.gm]; }, mod1() { return { any: 'Alt', alt: 'Alt', shift: 'Shift', ctrl: 'Ctrl' }[this.gm]; },
  /* devolve [deu certo, aviso]; se a tecla já tem uso, as duas ações trocam de tecla */
  set(a, c) {
    if (!c || /^(Unidentified|Dead|Process)$/.test(c)) return [false, _t('Não reconheci essa tecla. Tente outra.')]; const m = /^(Alt|Control|Shift|Meta)$/.test(c); if (m && !(a === 'bars' && (c === 'Alt' || c === 'Control'))) return [false, _t('Shift, Ctrl e Alt combinam com outras teclas e não podem ser usadas sozinhas aqui.')];
    const old = this.map[a], b = Object.keys(this.map).find(x => x !== a && this.map[x] === c); if (b && /^(Alt|Control)$/.test(old)) return [false, _f`Essa tecla já é usada em “${this.ttl(b)}”. Escolha uma livre.`];
    this.map[a] = c; if (b) { this.map[b] = old; return [true, _f`“${this.ttl(a)}” agora usa ${this.name(c)}, e “${this.ttl(b)}” passou para ${this.name(old)}.`]; } return [true, _f`“${this.ttl(a)}” agora usa ${this.name(c)}.`];
  },
  reset() { this.map = { ...this.def }; this.gm = 'any'; },
  pack() { const m = {}; for (const a in this.def) if (this.map[a] !== this.def[a]) m[a] = this.map[a]; return { m, l: this.lab, g: this.gm }; },
  load(o) { this.reset(); if (!o || typeof o !== 'object') return; const m = { ...this.def }; for (const a in this.def) if (o.m && typeof o.m[a] === 'string') m[a] = o.m[a]; if (new Set(Object.values(m)).size === Object.keys(m).length) this.map = m; if (['any', 'alt', 'shift', 'ctrl'].includes(o.g)) this.gm = o.g; for (const c in o.l || {}) if (typeof o.l[c] === 'string' && [...o.l[c]].length === 1) this.lab[c] = o.l[c]; },
  /* troca {cmds}, {c4}, {groups}... nos textos da ajuda pelas teclas atuais */
  fill(s) { const L = p => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(n => this.def[p + n]).map(n => p + n), run = p => { const l = L(p), d = l.every(a => this.map[a] === this.def[a]) && !l.some(a => this.lab[this.map[a]] && !/^\d$/.test(this.lab[this.map[a]])); return d ? this.h(l[0]) + _t(' a ') + this.h(l[l.length - 1]) : l.map(a => this.h(a)).join(' '); };
    return s.replace(/\{(\w+)\}/g, (_, t) => t === 'cmds' ? [0, 4, 8].map(r => [0, 1, 2, 3].map(i => this.h('c' + (r + i))).join(' ')).join(' · ') : t === 'groups' ? run('g') : t === 'heroes' ? run('h') : t === 'items' ? run('i') : t === 'mods' ? this.mods() : t === 'cam' ? ['up', 'down', 'left', 'right'].map(a => this.h(a)).join(' ') : this.def[t] ? this.h(t) : _); }
};
KB.reset();
/* onde o navegador informa o teclado, usa os nomes reais das teclas desde o início */
try { navigator.keyboard && navigator.keyboard.getLayoutMap && navigator.keyboard.getLayoutMap().then(m => { m.forEach((v, c) => { if (!KB.lab[c] && [...v].length === 1 && KB.name(c) !== v.toUpperCase()) KB.lab[c] = v.toUpperCase(); }); UI.csig = UI.gs = null; }).catch(() => { }); } catch (e) { }
