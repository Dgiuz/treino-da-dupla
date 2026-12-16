/* Corpo: geometria anatômica (frente e costas), mapa de músculos e estatísticas de evolução.
   Só o lado direito é desenhado; o esquerdo é espelho. O corpo muda de forma com t: -1 (magro) a +1 (muito forte). */
{
const TA = window.TA;

/* ---------- estatísticas ---------- */
TA.ESTAGIOS = [[1, 'Iniciante'], [3, 'Pegando ritmo'], [6, 'Forte'], [10, 'Monstro'], [15, 'Lenda da academia']];

TA.stats = id => {
  const ts = TA.treinosDe(id);
  const agora = Date.now();
  const tot = {}, rec = {};
  ts.forEach(t => {
    const recente = agora - (t.inicio || 0) < 14 * 864e5;
    (t.itens || []).forEach(it => {
      const ex = TA.EX[it.ex]; if (!ex) return;
      const n = (it.series || []).length;
      for (const m in ex.musc) {
        tot[m] = (tot[m] || 0) + n * ex.musc[m];
        if (recente) rec[m] = (rec[m] || 0) + n * ex.musc[m];
      }
    });
  });
  const nivel = 1 + Math.floor(ts.length / 6);
  let estagio = TA.ESTAGIOS[0][1];
  TA.ESTAGIOS.forEach(([n, nome]) => { if (nivel >= n) estagio = nome; });
  const prox = TA.ESTAGIOS.find(([n]) => n > nivel);
  return { tot, rec, treinos: ts.length, nivel, estagio, faltam: prox ? (prox[0] - 1) * 6 - ts.length : 0, proxNome: prox ? prox[1] : '' };
};
TA.nivelMusc = v => ({ nv: 1 + Math.floor(v / 30), pct: Math.round((v % 30) / 30 * 100) });
TA.forma = nivel => -1 + 2 * Math.min(1, (nivel - 1) / 15);

/* ---------- curvas ---------- */
const r1 = n => Math.round(n * 10) / 10;
/* pontos → curva suave fechada (Catmull-Rom); um terceiro valor 1 no ponto faz canto vivo */
const curva = p => {
  const n = p.length; let d = 'M' + r1(p[0][0]) + ' ' + r1(p[0][1]);
  for (let i = 0; i < n; i++) {
    const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n], e = p[(i + 2) % n];
    const c1 = b[2] ? [b[0] + (c[0] - b[0]) / 3, b[1] + (c[1] - b[1]) / 3] : [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6];
    const c2 = c[2] ? [c[0] - (c[0] - b[0]) / 3, c[1] - (c[1] - b[1]) / 3] : [c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6];
    d += 'C' + r1(c1[0]) + ' ' + r1(c1[1]) + ' ' + r1(c2[0]) + ' ' + r1(c2[1]) + ' ' + r1(c[0]) + ' ' + r1(c[1]);
  }
  return d + 'Z';
};
const tab = (t, y) => { if (y <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (y <= t[i][0]) { const [a, va] = t[i - 1], [b, vb] = t[i]; return va + (vb - va) * (y - a) / (b - a); } return t[t.length - 1][1]; };

/* ---------- forma do corpo conforme o nível ---------- */
const LARG = [[54, .2], [66, .5], [80, 1], [116, 1], [150, .45], [170, 0], [190, .1], [212, .3]];
const EIXO_PERNA = [[212, 24], [290, 22], [330, 22], [372, 21], [397, 24]], Q_PERNA = [[212, .3], [240, 1], [268, .8], [292, 0], [305, .3], [324, 1], [345, .6], [368, 0]];
const EIXO_BRACO = [[78, 47], [110, 51], [150, 60.5], [205, 77], [243, 82]], Q_BRACO = [[78, .4], [95, 1], [130, 1.15], [150, .5], [165, 1], [190, .4], [206, 0]];
const mapa = {
  b: (x, y, t) => y <= 212 ? [x * (1 + .11 * t * tab(LARG, y)), y] : [tab(EIXO_PERNA, y) + (x - tab(EIXO_PERNA, y)) * (1 + .2 * t * tab(Q_PERNA, y)), y],
  a: (x, y, t) => { const e = tab(EIXO_BRACO, y); return [e + (x - e) * (1 + .3 * t * tab(Q_BRACO, y)) + 5.4 * t, y]; }
};
const põe = (pts, parte, t) => pts.map(p => { const q = mapa[parte](p[0], p[1], t); return [q[0], q[1], p[2]]; });

/* ---------- contornos (lado direito) ---------- */
const TRONCO = [[9.6, 42], [10.4, 57], [15, 66], [27, 71.5], [38, 75], [45, 83], [44.5, 100], [42.5, 116], [39.5, 134], [34, 153], [31, 168], [32, 181], [35.5, 195], [39.8, 211], [42.2, 229], [41, 249], [36.6, 268], [31.8, 284], [30.6, 296], [31.2, 306], [34, 320], [33, 336], [28.6, 354], [25.2, 370], [25.6, 380], [31, 387], [35.5, 393], [31, 397], [20, 397.5], [14, 394], [14.6, 383], [15.6, 371], [14.4, 354], [11.4, 336], [11, 320], [13.4, 304], [13.6, 292], [11.4, 278], [8, 258], [4.2, 238], [1.6, 221]];
const BRACO = [[38, 76], [48, 78], [56, 85], [59.6, 97], [60.3, 110], [62.6, 124], [65.2, 138], [67.6, 150], [73, 162], [77.2, 176], [79.6, 192], [81.4, 205], [85.4, 214], [87.4, 225], [85.6, 237], [81.4, 242.5], [78, 236], [76.2, 227], [72.8, 222.5], [71.6, 214], [73.6, 205], [69, 191], [62.4, 176], [57.4, 162], [54.2, 150], [50.6, 136], [46.6, 122], [43, 108], [39, 92]];
const CABECA = [[0, 3], [9, 4.8], [15.6, 11.5], [17.4, 21.5], [16.8, 32], [14.6, 41], [10.4, 48.5], [5, 53], [0, 54]];

/* ---------- músculos: [grupo, parte, pontos]; grupo null = relevo neutro ---------- */
const FRENTE = [
  ['costas', 'b', [[10.8, 62], [16, 67.4], [27, 72.4], [36, 76], [25, 77.4], [13, 76.8], [8.4, 72]]],
  ['peito', 'b', [[1.4, 83], [13, 79.2], [27, 79.6], [37.6, 83], [42, 91], [44, 101], [41.6, 110], [34, 117], [23, 119.6], [10.6, 117.4], [2, 111.6], [1.2, 98]]],
  ['ombros', 'a', [[39.6, 78.4], [47.6, 79.6], [54.6, 86], [58.4, 97], [58.8, 108.6], [56.4, 115.6], [51.4, 108], [46.8, 97.6], [42.4, 88]]],
  ['triceps', 'a', [[60, 114], [62, 124], [64.4, 137], [65.6, 146.4], [63.4, 145], [62.4, 131], [59.8, 120]]],
  ['biceps', 'a', [[47, 111.6], [51, 110.6], [56.4, 117.6], [60.6, 129], [61.8, 140], [59.6, 148], [56, 146.6], [52.6, 136], [48.6, 123]]],
  [null, 'a', [[63, 149.6], [67.4, 153], [72, 163], [76, 177], [78.2, 192], [79.4, 203], [76.8, 203], [72.8, 190], [67, 175], [62, 161]]],
  [null, 'a', [[56.6, 151], [60.4, 158], [65.4, 172], [71, 187], [75, 203.4], [73.6, 203.6], [69.8, 191], [63.6, 176], [58.6, 162]]],
  ['abdomen', 'b', [[15.8, 124], [24, 123], [31, 120.6], [37.6, 119.4], [38.2, 129], [35.6, 141], [28.6, 147.6], [15.6, 146, 1]]],
  ['abdomen', 'b', [[15.4, 148.2, 1], [27.4, 150], [34.4, 145.6], [31.4, 156], [28.8, 168], [29.6, 180], [32.6, 191], [26, 194.6], [17.4, 191], [14.6, 178], [14.8, 160]]],
  ['abdomen', 'b', [[1.2, 122.4, 1], [12, 121.8], [13.6, 124], [13.6, 131.6], [11.6, 133.6], [1.2, 133.4, 1]]],
  ['abdomen', 'b', [[1.2, 135.4, 1], [11.8, 135.4], [13.6, 137.4], [13.6, 145.6], [11.6, 147.6], [1.2, 147.4, 1]]],
  ['abdomen', 'b', [[1.2, 149.4, 1], [11.6, 149.4], [13.4, 151.4], [13.2, 159.8], [11.2, 161.8], [1.2, 161.6, 1]]],
  ['abdomen', 'b', [[1.2, 163.6, 1], [11.2, 163.8], [13, 166], [12.6, 180], [8.6, 194], [1.2, 205, 1]]],
  ['abdutores', 'b', [[32.4, 195], [36.4, 203], [39.2, 214], [38.2, 221], [34.4, 218], [31.4, 207]]],
  ['adutores', 'b', [[3.4, 218.6], [10, 211], [16.6, 206.6], [18, 216], [15.8, 232], [14, 247], [10.8, 257], [8, 246], [4.8, 231]]],
  ['quadriceps', 'b', [[20.4, 207], [27, 206], [31.4, 217], [32.2, 234], [30.2, 252], [27.2, 268], [24.2, 277], [20.6, 268], [18, 250], [17.6, 232], [19.4, 218]]],
  ['quadriceps', 'b', [[34.4, 222], [38.8, 225], [40.8, 235], [39.4, 250], [35.4, 267], [31, 281], [28.4, 279], [30, 264], [32.4, 248], [34.2, 234]]],
  ['quadriceps', 'b', [[15.6, 249], [17.6, 258], [20, 271], [22, 281], [19.8, 288], [15.6, 287], [13, 278], [11.6, 266], [13, 255]]],
  [null, 'b', [[22.6, 284.6], [27.6, 288], [28.4, 294], [25.4, 299.4], [19.6, 299.4], [16.8, 294], [17.8, 288]]],
  ['panturrilha', 'b', [[13.6, 306], [16.4, 313], [17.4, 326], [16.4, 340], [15.2, 350.6], [13.2, 338], [12.4, 322]]],
  ['panturrilha', 'b', [[30.8, 305], [32.8, 318], [31.9, 334], [28.4, 350], [27.4, 338], [28.8, 322], [29.4, 311]]],
  [null, 'b', [[19, 303.6], [26, 303.6], [27.2, 316], [26.2, 334], [24.4, 352], [22.6, 370], [18.6, 370], [18.2, 352], [19.2, 334], [18.8, 316]]]
];
const COSTAS = [
  ['costas', 'b', [[1, 57], [7.6, 59.6], [14, 66.6], [26, 72.6], [37, 76.8], [30, 84], [20, 92], [13, 104], [6.4, 122], [1, 137]]],
  ['ombros', 'a', [[39.4, 79], [47.6, 79.8], [54.6, 86], [58.4, 97], [58.8, 108.6], [56, 115], [50, 104], [43, 94], [35.4, 86.4]]],
  ['costas', 'b', [[32.4, 87.4], [39.6, 95.4], [45, 104.6], [43, 113], [35, 109.6], [25, 103.4], [17.6, 100.4], [22.6, 93]]],
  ['costas', 'b', [[15.4, 103.6], [24, 106.4], [34, 112.6], [41.4, 117], [39, 131], [34.6, 146], [27.6, 160], [18, 172], [9.4, 180], [6.2, 166], [7.6, 146], [10.2, 124]]],
  ['costas', 'b', [[1.1, 141], [4.4, 150], [4.2, 168], [7.4, 183], [5.4, 197], [1.1, 202]]],
  ['abdomen', 'b', [[29.8, 160], [30.4, 174], [32.6, 187], [24, 184.6], [13, 182], [21.6, 172]]],
  ['triceps', 'a', [[53.8, 115.4], [58.6, 113], [61.6, 123], [64.4, 137], [65.4, 147.4], [61.8, 146], [58.8, 133]]],
  ['triceps', 'a', [[46.8, 111.6], [51.4, 113], [55.4, 124], [58.6, 138], [59.2, 148], [55.8, 148], [52.4, 137], [48.8, 124]]],
  [null, 'a', [[63, 150.6], [67.4, 153], [72, 163], [76, 177], [78.2, 192], [79.4, 203], [76.8, 203], [72.8, 190], [67, 175], [62, 161]]],
  [null, 'a', [[56.6, 151.6], [60.4, 158], [65.4, 172], [71, 187], [75, 203.4], [73.6, 203.6], [69.8, 191], [63.6, 176], [58.6, 162]]],
  ['abdutores', 'b', [[11, 187.4], [22, 187], [32.4, 190], [36.8, 199.6], [38, 210], [30, 203.6], [20, 198]]],
  ['gluteos', 'b', [[1.4, 205], [9.6, 197.4], [20, 201], [31, 207], [38.8, 214], [40, 226], [34, 236.6], [23, 241.6], [10, 239], [3.4, 231], [1.4, 218]]],
  ['posterior', 'b', [[24.6, 246], [34.6, 241], [40, 235], [40.2, 248], [36.4, 265], [31.8, 281], [28.8, 290], [26.4, 282], [26, 264]]],
  ['posterior', 'b', [[6.6, 242.4], [14, 244.6], [22.4, 246.4], [23.8, 264], [22.6, 281], [18, 291], [14.6, 282], [11.6, 268], [8.8, 254]]],
  ['panturrilha', 'b', [[23.6, 300], [29.4, 302], [33, 314], [32.6, 328], [29.4, 342], [24.6, 346], [23.4, 330]]],
  ['panturrilha', 'b', [[21.8, 300], [16, 302], [12.2, 314], [12, 330], [15.6, 346], [21.4, 349], [22.2, 330]]],
  ['panturrilha', 'b', [[16.4, 351.6], [21.8, 353.6], [27.6, 347.6], [25.6, 360], [23, 373], [19, 373]]]
];

/* linhas de relevo (não são músculos clicáveis) */
const LINHAS = { f: 'M27 122.6L36 128M25.4 130.4L35.4 137M24.6 138.6L33.6 145.4', c: '' };

/* ---------- escala de cor: cinza-lilás → índigo (uma cor só, do claro ao escuro) ---------- */
TA.ESCALA = ['#dcdcec', '#bdb9f6', '#948ef1', '#6a64e8', '#4640de'];
/* séries em 14 dias → passo da escala: até 10, 20, 30 e 30+ (umas 15 por semana já é bem treinado) */
TA.calor = v => v <= 0 ? 0 : Math.min(4, 1 + Math.floor(v / 10));

const NOME = Object.fromEntries(TA.MUSC);
let seq = 0;

/* devolve o miolo do SVG de uma figura, centrada em x=0 e com 400 de altura */
TA.geo = {
  curva, CABECA,
  contorno(t) {
    const d = põe(TRONCO, 'b', t), e = d.slice().reverse().map(p => [-p[0], p[1], p[2]]);
    const b = põe(BRACO, 'a', t), be = b.map(p => [-p[0], p[1], p[2]]);
    const c = CABECA.concat(CABECA.slice(1, -1).reverse().map(p => [-p[0], p[1]]));
    return { corpo: curva(d.concat(e)), bracoD: curva(b), bracoE: curva(be), cabeca: curva(c) };
  },
  ponto: (x, y, parte, t) => mapa[parte](x, y, t),
  forma: (pts, parte, t) => curva(põe(pts, parte, t))
};

TA.figura = (vista, o) => {
  const t = o.t ?? 0, k = ++seq, c = TA.geo.contorno(t);
  const base = o.base || '#ececf6', sep = o.sep || '#ffffff', neutro = o.neutro || '#e0e0ee';
  const lado = (vista === 'f' ? FRENTE : COSTAS).map(([g, p, pts]) => '<path d="' + TA.geo.forma(pts, p, t) + '" fill="' + (g ? o.cor(g) : neutro) + '"' + (g && o.titulo ? '><title>' + TA.esc(o.titulo(g, NOME[g])) + '</title></path>' : '/>')).join('') +
    (LINHAS[vista] ? '<path d="' + LINHAS[vista] + '" fill="none" stroke="' + sep + '" stroke-width="1.3"/>' : '');
  const sil = '<path d="' + c.corpo + '"/><path d="' + c.bracoD + '"/><path d="' + c.bracoE + '"/>';
  return '<defs><linearGradient id="lz' + k + '" x1="0" x2="1" y1="0" y2=".25"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#2a2592" stop-opacity=".15"/></linearGradient>' +
    '<radialGradient id="ch' + k + '"><stop offset="0" stop-color="#12132b" stop-opacity=".2"/><stop offset="1" stop-color="#12132b" stop-opacity="0"/></radialGradient><clipPath id="cp' + k + '">' + sil + '</clipPath></defs>' +
    (o.semSombra ? '' : '<ellipse cx="0" cy="396" rx="52" ry="6.5" fill="url(#ch' + k + ')"/>') +
    '<g fill="' + base + '">' + sil + '</g>' +
    '<g stroke="' + sep + '" stroke-width="1.1" stroke-linejoin="round"><g>' + lado + '</g><g transform="scale(-1 1)">' + lado + '</g></g>' +
    (o.semLuz ? '' : '<rect x="-96" y="50" width="192" height="350" fill="url(#lz' + k + ')" clip-path="url(#cp' + k + ')"/>') +
    '<path d="M0 228L-.4 239M3 229.4V241M5.8 227L5.4 238" transform="translate(' + r1(79 + 5.4 * t) + ' 0)" stroke="' + sep + '" stroke-linecap="round"/><path d="M0 228L.4 239M-3 229.4V241M-5.8 227L-5.4 238" transform="translate(' + r1(-79 - 5.4 * t) + ' 0)" stroke="' + sep + '" stroke-linecap="round"/>' +
    '<g transform="translate(0 3) scale(.51)">' + (o.cabeca ? o.cabeca(vista) : '') + '</g>';
};
}
