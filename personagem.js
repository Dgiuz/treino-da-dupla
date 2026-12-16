/* Personagens: rosto, cabelo, barba e acessório em duotone (tons de lilás, índigo e tinta).
   A cabeça é desenhada num espaço próprio: centro x=0, topo do crânio y=0, queixo y=100. */
{
const TA = window.TA;
const C = TA.geo.curva;
const TINTA = '#1b1a3b';
const esp = p => p.concat(p.slice().reverse().map(q => [-q[0], q[1], q[2]]));              // lado direito → contorno inteiro
const meio = p => p.concat(p.slice(1, -1).reverse().map(q => [-q[0], q[1], q[2]]));        // idem, com pontos no eixo

/* ---------- opções do editor ---------- */
TA.AV = {
  pele: [['#f7f4ff', '#dcd6fa', '#8d84d6'], ['#e4dffc', '#c8c0f5', '#776dca'], ['#c0b8ef', '#a198e0', '#584eb0'], ['#8f86d0', '#7469ba', '#382f82']],
  tom: { escuro: ['#1b1a3b', '#403e7a'], medio: ['#4b4799', '#7a76cc'], claro: ['#b4adf0', '#dcd8fc'], grisalho: ['#8587ab', '#b9bbd6'] },
  cabelo: { topete: 'Topete', curto: 'Curto', lado: 'De lado', cacheado: 'Cacheado', raspado: 'Raspado', coque: 'Coque', longo: 'Longo', bone: 'Boné', careca: 'Careca' },
  barba: { nenhuma: 'Sem barba', porfazer: 'Por fazer', curta: 'Curta', cheia: 'Cheia', cavanhaque: 'Cavanhaque', bigode: 'Bigode' },
  acessorio: { nenhum: 'Nenhum', oculos: 'Óculos', fone: 'Fone' },
  tomNome: { escuro: 'Escuro', medio: 'Médio', claro: 'Claro', grisalho: 'Grisalho' }
};
const tem = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
/* aceita só opções conhecidas; o resto vem do padrão */
TA.avatarValido = (a, pad) => {
  a = a && typeof a === 'object' ? a : {};
  return {
    pele: [0, 1, 2, 3].includes(a.pele) ? a.pele : pad.pele,
    tom: tem(TA.AV.tom, a.tom) ? a.tom : pad.tom,
    cabelo: tem(TA.AV.cabelo, a.cabelo) ? a.cabelo : pad.cabelo,
    barba: tem(TA.AV.barba, a.barba) ? a.barba : pad.barba,
    acessorio: tem(TA.AV.acessorio, a.acessorio) ? a.acessorio : pad.acessorio
  };
};

/* mistura duas cores #rrggbb: k = quanto da segunda */
const mistura = TA.mistura = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');

/* ---------- cabeça ---------- */
const ROSTO = C(meio([[0, 0], [17, 3], [29, 15], [33.6, 32], [33.4, 48], [31.6, 62], [28.4, 75.4], [20.4, 89.4], [11.6, 97.8], [0, 100]]));
TA.geo.rosto = ROSTO;
const SOMBRA = C([[30, 18], [33.6, 32], [33.4, 48], [31.6, 62], [28.4, 75.4], [20.4, 89.4], [11.6, 97.8], [3, 99.8], [12.4, 89], [20, 75], [23, 61], [24, 47], [27.4, 32]]);
const CAB = {
  topete: [[-31.4, 27], [-33, 11], [-26, -5], [-10, -14], [9, -16.4], [25, -10.4], [34, 3], [33.4, 19], [30.8, 28], [27.4, 19.4], [21, 14], [9, 15.4], [-5, 13.6], [-17, 16.6], [-26, 21]],
  curto: [[-32.8, 30], [-34.4, 14], [-26.4, -1], [-10, -8.6], [10, -8.6], [26.4, -1], [34.4, 14], [32.8, 30], [28.8, 23.6], [21.6, 20.6], [14.6, 23.4], [7.4, 20], [0, 23.2], [-7.4, 20], [-14.6, 23.4], [-21.6, 20.6], [-28.8, 23.6]],
  lado: [[-33.4, 33], [-34.8, 16], [-28, 1], [-16, -6.6], [3, -12], [22, -8], [33.8, 5.6], [34.8, 23], [32.6, 35], [29.2, 24], [20, 16.4], [6, 13.4], [-7, 8.6], [-14.4, 4], [-18, 12.6], [-25.4, 19], [-29.8, 26]],
  raspado: [[-33.8, 39], [-34.6, 20], [-28.4, 4.6], [-15, -2.8], [0, -4.4], [15, -2.8], [28.4, 4.6], [34.6, 20], [33.8, 39], [30.4, 28], [23.6, 20], [12, 16.8], [0, 18], [-12, 16.8], [-23.6, 20], [-30.4, 28]],
  coque: [[-33.8, 33], [-33.8, 13], [-23, -3.4], [0, -9.4], [23, -3.4], [33.8, 13], [33.8, 33], [29, 20], [17.6, 11.4], [0, 8.4], [-17.6, 11.4], [-29, 20]],
  longo: esp([[1.6, .6, 1], [12, 5], [23, 16], [29.4, 32], [31.4, 52], [33.4, 74], [32.4, 94], [29, 108, 1], [38, 102], [42.6, 86], [42, 60], [39, 30], [31.6, 5], [17, -8.4], [2, -11.6]])
};
const FIOS = {
  topete: 'M-24 9C-15-3 2-8 20-3M-25 15C-13 4 4 1 22 6M-14 13C-6 8 6 7 16 9',
  curto: 'M-22 8C-16 1-8-2 0-2M-12 14C-8 8-2 6 4 6M8 13C12 8 17 6 23 8',
  lado: 'M-12-2C2-5 18-1 27 12M-11 2C4 1 17 6 26 18M-15.4-5.6L-14.8 4',
  coque: 'M-24 12C-18 4-9-1-2-3M24 12C18 4 9-1 2-3M0 5V-5',
  longo: 'M-9-3C-23 5-34 22-36.4 52M9-3C23 5 34 22 36.4 52M-37.6 66C-38 78-37.4 88-35.6 96M37.6 66C38 78 37.4 88 35.6 96M-16-5C-28 3-36 16-38.6 34'
};
const FORA = [[-33.8, 48], [-33, 62], [-29.8, 76.4], [-21.4, 91.4], [-12, 100.8], [0, 103.4], [12, 100.8], [21.4, 91.4], [29.8, 76.4], [33, 62], [33.8, 48], [30.8, 56], [27, 66.4], [20, 71.4], [12, 71.6], [5.2, 70.8], [0, 72.8], [-5.2, 70.8], [-12, 71.6], [-20, 71.4], [-27, 66.4], [-30.8, 56]];
const BOCA = C([[-10.6, 77.6], [-4.4, 75.8], [0, 76.8], [4.4, 75.8], [10.8, 77], [7.4, 83.4], [0, 85.4], [-7.2, 83.8]]);
const BARBA = {
  curta: C(FORA) + BOCA,
  cheia: C(FORA.map(([x, y]) => y > 88 ? [x * 1.05, y + (y - 86) * .7] : [x, y])) + BOCA,
  cavanhaque: C([[-12.8, 75.6], [-5.4, 71.2], [0, 72.8], [5.4, 71.2], [12.8, 75.2], [13.6, 84], [11, 96.4], [0, 102.2], [-11, 96.4], [-13.6, 84]]) + BOCA,
  bigode: C([[-13.6, 78], [-9.6, 72.6], [-4.2, 70.6], [0, 72.4], [4.2, 70.6], [9.6, 72.6], [13.6, 77.4], [6.6, 76], [0, 75.8], [-6.6, 76.2]])
};
const CACHOS = [[-30, 24, 6.6], [-32, 13, 7.4], [-27, 2, 8], [-18, -6.6, 8.4], [-6, -11, 8.8], [7, -11, 8.8], [19, -6.4, 8.4], [28, 2.4, 8], [32.4, 13.4, 7.4], [30.4, 24, 6.4], [-20, 9.6, 7.6], [-9, 6, 7.8], [3, 5.4, 7.8], [14, 7, 7.6], [23, 12, 7]];
const SOBR = C([[6.2, 43.6], [12.4, 39.4], [19.6, 38.8], [26, 43], [20, 42], [13.2, 42.8], [7.2, 46]]);

const P = (d, fill, extra = '') => '<path d="' + d + '" fill="' + fill + '"' + extra + '/>';
const L = (d, cor, w, extra = '') => '<path d="' + d + '" fill="none" stroke="' + cor + '" stroke-width="' + w + '" stroke-linecap="round"' + extra + '/>';
const ESPELHO = s => '<g>' + s + '</g><g transform="scale(-1 1)">' + s + '</g>';
const tomDe = av => TA.AV.tom[av.tom] || TA.AV.tom.escuro;
const cachos = h => CACHOS.map(([x, y, r]) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + h + '"/>').join('');

/* parte do cabelo que passa atrás do pescoço */
const cabeloAtras = (av, h) => av.cabelo === 'longo' ? P(C(esp([[0, 0], [34, 14], [41, 50], [42, 88], [37, 112], [25, 122], [0, 120]])), mistura(h, '#12132b', .28)) : '';

/* o.mono = tons do mapa muscular, sem rosto; o.vista = 'f' (frente) ou 'c' (costas) */
TA.cabeca = (av, cor, o = {}) => {
  const [p, ps, pl] = o.mono ? ['#ececf6', '#dcdcec', '#b4b5d0'] : TA.AV.pele[av.pele];
  let [h, hl] = tomDe(av);
  if (o.mono) { h = mistura('#5e5c99', '#d9d9ea', { escuro: 0, medio: .25, claro: .62, grisalho: .45 }[av.tom]); hl = mistura(h, '#ffffff', .28); }
  const tinta = o.mono ? h : TINTA, roupa = o.mono ? '#8f91b8' : cor, roupa2 = mistura(roupa, '#12132b', .28);
  const orelha = '<ellipse cx="34.6" cy="53" rx="5.4" ry="9.8" transform="rotate(8 34.6 53)" fill="' + p + '"/>' + L('M36.6 47.4Q39 52 36 58', ps, 1.6);
  let s = o.mono ? cabeloAtras(av, h) : '';
  if (av.cabelo === 'coque') s += '<circle cx="0" cy="-14" r="10" fill="' + h + '"/>' + L('M-5-19Q0-22 5-18M-6-13Q0-16 6-12', hl, 1.4);
  s += ESPELHO(orelha) + P(ROSTO, p);

  if (o.vista === 'c') {                                  // nuca
    if (av.cabelo !== 'careca') s += P(C(meio([[0, -8], [19, -5], [31, 6], [35, 25], [33.8, 43], [29.4, 56], [21, 62], [15.6, 74], [8, 78.6], [0, 77.6]])), av.cabelo === 'bone' ? roupa : h, av.cabelo === 'raspado' ? ' fill-opacity=".75"' : '');
    if (av.cabelo === 'cacheado') s += cachos(h);
    if (av.cabelo === 'bone') s += L('M-15 34Q0 24 15 34', roupa2, 2.4);
    if (av.cabelo === 'longo') s += P(C(esp([[0, -11], [26, -3], [38, 18], [42, 50], [42, 84], [35, 110], [0, 114]])), h);
    return s;
  }

  s += P(SOMBRA, ps);
  if (av.barba !== 'nenhuma') s += P(BARBA[av.barba === 'porfazer' ? 'curta' : av.barba], av.barba === 'porfazer' ? mistura(ps, o.mono ? h : '#4b4799', o.mono ? .22 : .26) : h, ' fill-rule="evenodd"');
  if (!o.mono) {
    const limpo = ['nenhuma', 'bigode', 'porfazer'].includes(av.barba);
    s += P('M2.6 47C3.4 55 5 60 7.6 65C8.6 67.6 7 69.4 4.6 69L.4 70.2C3.4 66 2.6 56 2.6 47Z', ps) + L('M-6.2 67.4Q-5.2 70.4-2.2 69.8Q0 71.4 2.4 69.8Q5.4 70.4 6.6 67.2', pl, 1.5);
    s += L('M-10.2 78.8Q-4.6 78.2 0 79.2Q5.6 78.4 11 76.6', mistura(pl, TINTA, .45), 1.8) + (limpo ? L('M-4.6 83.4Q.4 85 5 83', ps, 1.6) : '');
    const sb = mistura(h, TINTA, .35);
    const olho = x => P('M8.4 51.4Q14 45.4 21.6 50.2Q15.4 55.2 8.4 51.4Z', '#ffffff') + '<circle cx="' + x + '" cy="50.2" r="2.8" fill="' + TINTA + '"/>' + L('M8 51.6Q14 44.8 22.2 50.2', TINTA, 1.7) + P(SOBR, sb);
    s += '<g>' + olho(14.8) + '</g><g transform="scale(-1 1)">' + olho(15.4) + '</g>';
  }

  // cabelo: laterais em degradê + massa principal
  if (['topete', 'curto', 'lado', 'bone', 'cacheado'].includes(av.cabelo)) s += ESPELHO(P('M31.4 24C34.6 30 35 42 33 52C31.6 47 30.6 38 30 30Z', h, ' fill-opacity=".55"'));
  if (av.cabelo === 'cacheado') s += P(C(CAB.curto), h) + cachos(h) + CACHOS.filter((_, i) => i % 2 === 0).map(([x, y, r]) => L('M' + (x - r * .5) + ' ' + (y - r * .1) + 'A' + r * .55 + ' ' + r * .55 + ' 0 0 1 ' + (x + r * .5) + ' ' + (y - r * .15), hl, 1.3)).join('');
  else if (av.cabelo === 'bone') s += P(C([[-35.8, 27], [-35.4, 9], [-25, -9], [0, -16], [25, -9], [35.4, 9], [35.8, 27], [18, 20.6], [0, 19], [-18, 20.6]]), roupa) + L('M0-16V19M-19-12C-14-2-13 10-14 20M19-12C14-2 13 10 14 20', mistura(roupa, '#ffffff', .24), 1.1, ' opacity=".7"') + P('M-36 25C-20 14 20 14 36 25C40 32 32 37 27 34C12 26-12 26-27 34C-32 37-40 32-36 25Z', roupa2) + '<circle cx="0" cy="-16" r="2.2" fill="' + roupa2 + '"/>';
  else if (CAB[av.cabelo]) s += P(C(CAB[av.cabelo]), h, av.cabelo === 'raspado' ? ' fill-opacity=".72"' : '') + (FIOS[av.cabelo] ? L(FIOS[av.cabelo], hl, 1.6) : '');
  else s += L('M-19 9Q-12 3-3 2.6', '#ffffff', 3, ' opacity=".8"');

  if (av.acessorio === 'oculos') s += ESPELHO('<rect x="4.6" y="43.2" width="21.6" height="14.6" rx="6" fill="#fff" fill-opacity=".28" stroke="' + tinta + '" stroke-width="2"/>' + L('M26.2 48L33.6 47', tinta, 2)) + L('M-4.6 48.6Q0 46 4.6 48.6', tinta, 2);
  if (av.acessorio === 'fone') s += L('M-38.6 44C-43-4-24-23 0-23C24-23 43-4 38.6 44', roupa2, 4.6) + ESPELHO('<rect x="32.6" y="38" width="12" height="27" rx="6" fill="' + roupa + '"/><rect x="32.6" y="38" width="5" height="27" rx="2.5" fill="' + roupa2 + '"/>');
  return s;
};

/* ---------- busto: avatar redondo (caixa padrão) e cartões altos (outra caixa) ---------- */
let seq = 0;
const TORSO = [[18.6, 78], [18.8, 102], [23, 111], [39, 118.6], [60, 124.6], [77, 133], [88, 149], [93, 171], [94.6, 196], [98, 222], [98, 268, 1], [74, 268, 1], [71, 234], [67.4, 206], [64.6, 186], [63, 206], [60, 232], [57, 268, 1]];
const REGATA = [[0, 150], [14, 146], [26.4, 133], [31, 116.6, 1], [46.6, 120.8, 1], [48.4, 137], [52.6, 154], [59, 169], [65.6, 180, 1], [63.4, 206], [60.4, 232], [57.4, 268, 1], [0, 268, 1]];
TA.busto = (av, cor, caixa) => {
  const k = 'bu' + (++seq), [p, ps, pl] = TA.AV.pele[av.pele];
  const fundo = k => mistura(cor, '#ffffff', k), esc1 = mistura(cor, '#12132b', .2), esc2 = mistura(cor, '#12132b', .36);
  return '<svg viewBox="' + (caixa || '0 0 200 200') + '" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>' +
    '<linearGradient id="' + k + '" gradientUnits="userSpaceOnUse" x1="10" y1="-10" x2="160" y2="210"><stop stop-color="' + fundo(.88) + '"/><stop offset="1" stop-color="' + fundo(.52) + '"/></linearGradient>' +
    '<linearGradient id="' + k + 'r" x1="0" y1="0" x2="1" y2=".35"><stop stop-color="' + fundo(.12) + '"/><stop offset=".55" stop-color="' + cor + '"/><stop offset="1" stop-color="' + esc1 + '"/></linearGradient></defs>' +
    '<rect x="-150" y="-80" width="500" height="420" fill="url(#' + k + ')"/><g transform="translate(100 38) scale(.98)">' +
    cabeloAtras(av, tomDe(av)[0]) + P(C(esp(TORSO)), p) +
    // sombras de pescoço, ombro e braço: a luz vem da esquerda
    P(C([[-18.4, 86], [-12, 99], [0, 104], [12, 99], [18.6, 84], [18.8, 102], [22, 110], [10, 116], [-4, 112], [-16, 102]]), ps) +
    P('M60 124.6C72 130 82 139 88 149C93 160 94 180 95 198L98 222V268H84C88 240 84 214 82 196C80 172 74 146 60 124.6Z', ps) +
    P('M-64.6 186L-67.4 206L-71 234L-74 268H-69C-67 240-65 214-61 196Z', ps) +
    L('M-64.6 186C-70 190-78 192-88 189M64.6 186C70 190 78 192 88 189', pl, 1.8, ' stroke-opacity=".45"') +
    L('M-9 125Q-24 120.6-44 125.4M9 125Q24 120.6 44 125.4M-5 120.6Q0 126.4 5 120.6', ps, 2) +
    // regata: corpo, lado na sombra, volume do peito e viés da gola
    P(C(meio(REGATA)), 'url(#' + k + 'r)') + P('M31 116.6L46.6 120.8C48 140 54 162 65.6 180L63.4 206L57.4 268H36C46 224 40 160 31 116.6Z', esc2, ' opacity=".45"') +
    P('M4 197C18 205 40 204 55 190C49 206 34 213 18 211C10 210 5 205 4 197Z', esc2, ' opacity=".5"') + P('M-4 197C-18 205-40 204-55 190C-49 206-34 213-18 211C-10 210-5 205-4 197Z', esc2, ' opacity=".3"') +
    L('M0 164V192', esc2, 1.6, ' opacity=".4"') + '<path d="M-31 116.6C-29.6 126-27 134-14 146Q0 154 14 146C27 134 29.6 126 31 116.6" fill="none" stroke="' + fundo(.36) + '" stroke-width="1.8" opacity=".8"/>' +
    TA.cabeca(av, cor) + '</g></svg>';
};
}
