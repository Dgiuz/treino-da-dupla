/* Abas Evolução, Ranking (mês) e Perfil. */
{
const TA = window.TA;
const $ = s => document.querySelector(s);
const E = TA.esc;
const hoje = new Date();
TA.s.mes = { y: hoje.getFullYear(), m: hoje.getMonth() };
TA.s.evoQuem = null;
TA.s.evoEx = 'supino_maq';
TA.s.edit = 'cabelo';

/* ---------- comparações entre os dois (usadas também na tela de perfis) ---------- */
const resumo = ts => ({
  n: ts.length, cardio: ts.filter(t => t.cardio).length, vol: ts.reduce((a, t) => a + TA.num(t.vol), 0),
  prs: ts.reduce((a, t) => a + (Array.isArray(t.prs) ? t.prs.length : 0), 0), min: ts.reduce((a, t) => a + TA.num(t.min), 0), pts: ts.reduce((a, t) => a + TA.pontos(t), 0)
});
TA.duelo = filtro => TA.PERFIS.map(p => Object.assign({ id: p.id, nome: p.nome, cor: TA.perfil(p.id).cor }, resumo(TA.data.treinos.filter(t => t.perfil === p.id && filtro(t)))));
/* linha "valor · rótulo · valor" com a barra repartida embaixo */
TA.linhaVs = ([a, b], rot, k, fmt = x => x) => '<div class="vs"><span class="num">' + fmt(a[k]) + '</span><span class="lb">' + rot + '</span><span class="num">' + fmt(b[k]) + '</span></div><div class="racha' + (a[k] + b[k] ? '' : ' nada') + '">' + [a, b].map(r => r[k] ? '<i style="--c:' + r.cor + ';flex:' + r[k] + ' 1 0"></i>' : '').join('') + '</div>';
const t1 = x => TA.kg(x / 1000) + ' t', h1 = x => TA.kg(x / 60) + ' h';
const COROA = '<span class="coroa"><svg viewBox="0 0 24 24"><path d="M3.500 8l4.600 3.600L12 5.500l3.900 6.100L20.500 8l-1.700 10H5.200z"/></svg></span>';

/* ---------- Ranking ---------- */
function mes(v) {
  const { y, m } = TA.s.mes, pre = y + '-' + TA.pad(m + 1) + '-', nomeMes = TA.MESES[m];
  const doMes = TA.data.treinos.filter(t => String(t.data).startsWith(pre));
  const R = TA.duelo(t => String(t.data).startsWith(pre)), G = TA.duelo(() => true);
  const [a, b] = R, lid = a.pts === b.pts ? null : a.pts > b.pts ? a : b;
  const ini = new Date(y, m, 1).getDay(), dias = new Date(y, m + 1, 0).getDate(), hs = TA.hojeStr();
  let cal = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map(d => '<span class="wd">' + d + '</span>').join('') + '<span></span>'.repeat(ini);
  for (let d = 1; d <= dias; d++) {
    const ds = pre + TA.pad(d), ts = doMes.filter(t => t.data === ds).sort((x, z) => TA.PERFIS.findIndex(p => p.id === x.perfil) - TA.PERFIS.findIndex(p => p.id === z.perfil));
    cal += '<span class="d' + (ds === hs ? ' hj' : '') + '"><span class="num" style="font-weight:inherit">' + d + '</span><span class="marcas">' + ts.map(t => { const c = TA.perfil(t.perfil).cor; return '<span class="mk" style="--c:' + c + ';--ct:' + TA.sobre(c) + '" title="' + E(TA.perfil(t.perfil).nome) + ', Treino ' + (t.tipo === 'B' ? 'B' : 'A') + '">' + (t.tipo === 'B' ? 'B' : 'A') + '</span>'; }).join('') + '</span></span>';
  }
  const lado = r => '<div' + (lid && lid.id === r.id ? ' class="lid"' : '') + '><span class="anel">' + TA.anel(0) + TA.avatar(r.id) + (lid && lid.id === r.id ? COROA : '') + '</span><span class="nm">' + r.nome + '</span><span class="num">' + r.pts + '</span></div>';
  const ultimos = TA.data.treinos.slice().sort((x, z) => (z.inicio || 0) - (x.inicio || 0)).slice(0, 20);

  v.innerHTML = '<div class="wrap"><div class="mesnav"><button id="m-ant" aria-label="Mês anterior">' + TA.ic('esq') + '</button><h2>' + nomeMes + ' ' + y + '</h2><button id="m-prox" aria-label="Próximo mês">' + TA.ic('dir') + '</button></div>' +
    '<div class="card duelo" style="margin-top:18px"><div class="cab">' + lado(a) + '<span class="pl">×</span>' + lado(b) + '</div><p class="lid-msg"><span class="chip">' + (!doMes.length ? 'Ninguém treinou ainda em ' + nomeMes : lid ? lid.nome + ' lidera por ' + Math.abs(a.pts - b.pts) + ' pontos' : 'Empate em pontos') + '</span></p><div style="margin-top:12px">' +
      TA.linhaVs(R, 'Treinos', 'n') + TA.linhaVs(R, 'Cardios completos', 'cardio') + TA.linhaVs(R, 'Volume levantado', 'vol', t1) + TA.linhaVs(R, 'Recordes de carga', 'prs') + TA.linhaVs(R, 'Tempo de treino', 'min', h1) + '</div></div>' +
      '<p class="p13" style="margin-top:12px">Cada treino vale 10 pontos, cardio completo +5 e recorde +3.</p></div>' +

    '<div class="wrap sec"><h2>Calendário</h2><div class="card"><div class="cal">' + cal + '</div><div class="leg">' + R.map(r => '<span><i style="--c:' + r.cor + '"></i>' + r.nome + '</span>').join('') + '</div></div></div>' +
    '<div class="wrap sec"><h2>Desde o começo</h2><div class="card" style="padding-block:8px">' + TA.linhaVs(G, 'Pontos', 'pts') + TA.linhaVs(G, 'Treinos', 'n') + '<div class="leg" style="justify-content:space-between;margin:2px 0 6px">' + G.map(r => '<span><i style="--c:' + r.cor + '"></i>' + r.nome + '</span>').join('') + '</div></div></div>' +

    '<div class="wrap sec"><h2>Últimos treinos</h2><div class="card" style="padding-block:6px">' + (ultimos.length ? '<ul class="hist">' + ultimos.map(t => '<li>' + TA.avatar(t.perfil) + '<span><b>' + E(TA.perfil(t.perfil).nome) + ', Treino ' + (t.tipo === 'B' ? 'B' : 'A') + '</b><small>' + E(TA.parseDia(t.data).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '')) + ' · ' + TA.num(t.min) + ' min · ' + TA.num(t.series) + (TA.num(t.series) === 1 ? ' série' : ' séries') + (t.cardio ? ' · cardio' : '') + '</small></span>' + (t.perfil === TA.s.perfil ? '<button class="lixo" data-apagar="' + E(t.id) + '" aria-label="Apagar este treino">' + TA.ic('lixo') + '</button>' : '<span></span>') + '</li>').join('') + '</ul>' : '<p class="vazio">Os treinos finalizados aparecem aqui.</p>') + '</div></div>';

  const ir = d => { const n = new Date(y, m + d, 1); TA.s.mes = { y: n.getFullYear(), m: n.getMonth() }; mes(v); };
  $('#m-ant').onclick = () => ir(-1);
  $('#m-prox').onclick = () => ir(1);
  v.querySelectorAll('[data-apagar]').forEach(bt => bt.onclick = () => TA.sheet('<h2>Apagar este treino?</h2><p>Ele sai do histórico, do ranking e da evolução. Não dá para desfazer.</p><div class="stack" style="margin-top:22px"><button class="btn" id="x-ok">Apagar treino</button><button class="btn alt" id="x-no">Cancelar</button></div>', el => {
    el.querySelector('#x-no').onclick = TA.fecharSheet;
    el.querySelector('#x-ok').onclick = async () => { TA.fecharSheet(); const ok = await TA.store.apagarTreino(bt.dataset.apagar); TA.toast(ok ? 'Treino apagado' : 'Não consegui apagar agora'); };
  }));
}

/* ---------- Evolução ---------- */
const silhueta = (t, cor) => { const c = TA.geo.contorno(t); return '<svg viewBox="-92 0 184 402" aria-hidden="true"><g fill="' + cor + '"><path d="' + c.corpo + '"/><path d="' + c.bracoD + '"/><path d="' + c.bracoE + '"/><g transform="translate(0 3) scale(.51)"><path d="' + TA.geo.rosto + '"/></g></g></svg>'; };
const FASES = [['Iniciante', -1], ['Pegando ritmo', -.5], ['Forte', .05], ['Monstro', .55], ['Lenda', 1]];
let roGraf = null;

function evolucao(v) {
  const quem = TA.s.evoQuem || TA.s.perfil, pf = TA.perfil(quem), st = TA.stats(quem);
  const ex = TA.EX[TA.s.evoEx] ? TA.s.evoEx : 'supino_maq'; TA.s.evoEx = ex;
  const fase = TA.ESTAGIOS.reduce((a, [n], i) => st.nivel >= n ? i : a, 0);
  const o = { t: TA.forma(st.nivel), cor: g => TA.ESCALA[TA.calor(st.rec[g] || 0)], titulo: (g, nome) => nome + ': ' + TA.kg(st.rec[g] || 0) + ' séries em 14 dias', cabeca: w => TA.cabeca(pf.av, pf.cor, { mono: true, vista: w }) };
  const fig = (w, n) => '<figure><svg viewBox="-98 -14 196 420" role="img" aria-label="Mapa muscular ' + (w === 'f' ? 'de frente' : 'de costas') + '">' + TA.figura(w, o) + '</svg><figcaption>' + n + '</figcaption></figure>';
  const tabAberta = v.querySelector('#tab-cargas') && v.querySelector('#tab-cargas').open;

  v.innerHTML = '<div class="wrap"><div class="seg gr" id="evo-quem">' + TA.PERFIS.map(p => '<button data-q="' + p.id + '" aria-pressed="' + (p.id === quem) + '">' + p.nome + '</button>').join('') + '</div>' +
    '<div class="card palco" style="margin-top:14px"><div class="cabe"><div><p class="p13">Nível</p><span class="num">' + st.nivel + '</span></div><div><h3>' + st.estagio + '</h3><p class="p13" style="margin-top:3px">' + st.treinos + (st.treinos === 1 ? ' treino' : ' treinos') + (st.proxNome ? ', faltam ' + st.faltam + '<br>para ' + st.proxNome : '') + '</p></div></div>' +
      '<div class="corpos">' + fig('f', 'Frente') + fig('c', 'Costas') + '</div><div class="escala"><span>Parado</span>' + TA.ESCALA.map(c => '<i style="background:' + c + '"></i>').join('') + '<span>Bem treinado</span></div><p class="p13" style="text-align:center;margin-top:8px">Séries por músculo nos últimos 14 dias</p></div></div>' +

    '<div class="wrap sec"><h2>Fases do corpo</h2><div class="card"><div class="fases">' + FASES.map(([n, t], i) => '<div' + (i === fase ? ' class="on" aria-current="step"' : '') + '>' + silhueta(t, i === fase ? '#4640de' : i < fase ? '#bdb9f6' : '#e2e2ee') + '<span>' + n + '</span></div>').join('') + '</div></div><p class="p13" style="margin-top:12px">O corpo do personagem sobe um nível a cada 6 treinos.</p></div>' +

    '<div class="wrap sec"><h2>Nível por músculo</h2><div class="card musc">' + TA.MUSC.map(([id, nome]) => { const n = TA.nivelMusc(st.tot[id] || 0); return '<div><div class="l1"><span>' + nome + '</span><small>Nível ' + n.nv + '</small></div><div class="barra"><i style="width:' + n.pct + '%"></i></div></div>'; }).join('') + '</div><p class="p13" style="margin-top:12px">30 séries no músculo completam um nível.</p></div>' +

    '<div class="wrap sec"><h2>Cargas</h2><label class="p13" for="evo-ex" hidden>Exercício</label><select id="evo-ex" aria-label="Exercício">' +
      ['A', 'B'].map(t => '<optgroup label="' + TA.TREINOS[t].sub + '">' + TA.TREINOS[t].itens.map(it => '<option value="' + it.ex + '"' + (it.ex === ex ? ' selected' : '') + '>' + E(TA.EX[it.ex].nome) + '</option>').join('') + '</optgroup>').join('') +
    '</select><div class="card" style="margin-top:12px"><p class="p13" id="graf-tit"></p><div class="graf"><svg id="graf" role="img" aria-label="Melhor carga por treino"></svg><div class="dica" id="dica" hidden></div></div><div class="leg" id="graf-leg"></div><details id="tab-cargas"' + (tabAberta ? ' open' : '') + '><summary>Ver em tabela' + TA.ic('baixo') + '</summary><div id="tab-corpo"></div></details></div><div class="recs" id="recs"></div></div>';

  v.querySelectorAll('#evo-quem button').forEach(b => b.onclick = () => { TA.s.evoQuem = b.dataset.q; const y = window.scrollY; evolucao(v); window.scrollTo(0, y); });
  $('#evo-ex').onchange = e => { TA.s.evoEx = e.target.value; detalhes(); desenharGraf(); };
  const g = $('#graf');
  g.addEventListener('pointermove', e => mira(e.clientX - g.getBoundingClientRect().left));
  g.addEventListener('pointerdown', e => mira(e.clientX - g.getBoundingClientRect().left));
  g.addEventListener('pointerleave', () => mira(null));
  detalhes();
  if (roGraf) roGraf.disconnect();
  roGraf = new ResizeObserver(() => desenharGraf());
  roGraf.observe(g);
}

/* melhor carga (ou reps, quando o exercício não usa carga) de cada treino */
function serie(id, exId) {
  const sc = TA.EX[exId].semCarga;
  return TA.treinosDe(id).map(t => { const it = (t.itens || []).find(x => x.ex === exId); if (!it || !it.series || !it.series.length) return null; return { x: t.inicio || TA.parseDia(t.data).getTime(), y: Math.max(...it.series.map(s => TA.num(sc ? s.reps : s.kg))) }; }).filter(p => p && p.y > 0);
}
const dm = x => new Date(x).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });

function detalhes() {
  const exId = TA.s.evoEx, un = TA.EX[exId].semCarga ? ' reps' : ' kg';
  const L = TA.PERFIS.map(p => ({ id: p.id, nome: p.nome, cor: TA.perfil(p.id).cor, pts: serie(p.id, exId) }));
  $('#graf-tit').textContent = TA.EX[exId].semCarga ? 'Mais repetições em cada treino' : 'Maior carga em cada treino, em kg';
  $('#graf-leg').innerHTML = L.map(l => '<span><i class="li" style="--c:' + l.cor + '"></i>' + l.nome + '</span>').join('');
  $('#recs').innerHTML = L.map(l => {
    const cab = '<div class="row">' + TA.avatar(l.id) + l.nome + '</div>';
    if (!l.pts.length) return '<div class="card">' + cab + '<p class="p13" style="margin-top:10px">Sem registro ainda</p></div>';
    const best = Math.max(...l.pts.map(p => p.y)), d = l.pts[l.pts.length - 1].y - l.pts[0].y;
    return '<div class="card">' + cab + '<span class="num">' + TA.kg(best) + un + '</span><small>Recorde' + (l.pts.length > 1 ? ', ' + (d >= 0 ? '+' : '−') + TA.kg(Math.abs(d)) + ' desde o início' : '') + '</small></div>';
  }).join('');
  const dias = [...new Set(L.flatMap(l => l.pts.map(p => TA.hojeStr(new Date(p.x)))))].sort().reverse().slice(0, 12);
  const val = (l, d) => { const p = l.pts.filter(q => TA.hojeStr(new Date(q.x)) === d).pop(); return p ? TA.kg(p.y) + un : '–'; };
  $('#tab-corpo').innerHTML = dias.length ? '<ul class="lista">' + dias.map(d => '<li style="grid-template-columns:56px 1fr 1fr"><span class="mute num" style="font-weight:400">' + dm(TA.parseDia(d)) + '</span>' + L.map(l => '<span class="num" style="text-align:right">' + val(l, d) + '</span>').join('') + '</li>').join('') + '</ul>' : '<p class="vazio">Nada registrado neste exercício.</p>';
}

let G = null;                                                   // geometria do último desenho, para a mira
const passo = x => { const e = 10 ** Math.floor(Math.log10(x)), f = x / e; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e; };
function desenharGraf() {
  const svg = $('#graf'); if (!svg) return;
  const exId = TA.s.evoEx, quem = TA.s.evoQuem || TA.s.perfil;
  const L = TA.PERFIS.map(p => ({ id: p.id, nome: p.nome, cor: TA.perfil(p.id).cor, pts: serie(p.id, exId) })).sort((a, b) => (a.id === quem) - (b.id === quem));
  const todos = L.flatMap(l => l.pts), W = svg.clientWidth || 300, H = 210, pl = 32, pr = 40, pt = 14, pb = 28;
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); G = null; mira(null);
  if (!todos.length) { svg.innerHTML = '<text x="' + W / 2 + '" y="' + H / 2 + '" text-anchor="middle">Faça este exercício para abrir o gráfico</text>'; return; }
  let x0 = Math.min(...todos.map(p => p.x)), x1 = Math.max(...todos.map(p => p.x)); if (x1 - x0 < 864e5) { x0 -= 432e6; x1 += 432e6; }
  const mn = Math.min(...todos.map(p => p.y)), mx = Math.max(...todos.map(p => p.y)), ps = passo(Math.max(2, mx - mn) / 3);
  let y0 = Math.max(0, Math.floor(mn / ps) * ps), y1 = Math.ceil(mx / ps) * ps; if (y1 - y0 < ps * 2) y1 = y0 + ps * 2;
  const X = x => pl + (x - x0) / (x1 - x0) * (W - pl - pr), Y = y => pt + (1 - (y - y0) / (y1 - y0)) * (H - pt - pb);
  let g = '';
  for (let k = y0; k <= y1 + ps / 100; k += ps) g += '<line x1="' + pl + '" x2="' + (W - pr + 6) + '" y1="' + Y(k) + '" y2="' + Y(k) + '" stroke="#ebebf4"/><text x="' + (pl - 8) + '" y="' + (Y(k) + 4.5) + '" text-anchor="end">' + TA.kg(k) + '</text>';
  g += '<text x="' + pl + '" y="' + (H - 4) + '">' + dm(x0) + '</text><text x="' + (W - pr + 6) + '" y="' + (H - 4) + '" text-anchor="end">' + dm(x1) + '</text><line id="cruz" y1="' + pt + '" y2="' + (H - pb) + '" stroke="#b4b5cc" visibility="hidden"/>';
  const com = L.filter(l => l.pts.length), fim = l => Y(l.pts[l.pts.length - 1].y);
  const colide = com.length === 2 && Math.abs(fim(com[0]) - fim(com[1])) < 17 && Math.abs(X(com[0].pts[com[0].pts.length - 1].x) - X(com[1].pts[com[1].pts.length - 1].x)) < 44;
  com.forEach(l => {
    const d = l.pts.map(p => X(p.x).toFixed(1) + ' ' + Y(p.y).toFixed(1)), u = l.pts[l.pts.length - 1];
    if (l.id === quem && l.pts.length > 1) g += '<path d="M' + d.join('L') + 'L' + X(u.x).toFixed(1) + ' ' + (H - pb) + 'L' + X(l.pts[0].x).toFixed(1) + ' ' + (H - pb) + 'Z" fill="' + l.cor + '" opacity=".1"/>';
    g += '<path d="M' + d.join('L') + '" fill="none" stroke="' + l.cor + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="' + X(u.x) + '" cy="' + Y(u.y) + '" r="5" fill="' + l.cor + '" stroke="#fff" stroke-width="2"/>';
    if (!colide || l.id === quem) g += '<text class="v" x="' + (X(u.x) + 10) + '" y="' + (Y(u.y) + 4.5) + '">' + TA.kg(u.y) + '</text>';
  });
  svg.innerHTML = g + '<g id="pontos"></g>';
  G = { X, Y, L: com, W, un: TA.EX[exId].semCarga ? ' reps' : ' kg', dias: [...new Set(todos.map(p => TA.hojeStr(new Date(p.x))))].sort() };
}
/* mira: encosta no dia mais próximo e mostra os dois valores */
function mira(px) {
  const dica = $('#dica'), cruz = $('#cruz'), pts = $('#pontos'); if (!dica) return;
  if (px === null || !G) { dica.hidden = true; if (cruz) cruz.setAttribute('visibility', 'hidden'); if (pts) pts.innerHTML = ''; return; }
  const doDia = d => G.L.map(l => ({ l, p: l.pts.filter(q => TA.hojeStr(new Date(q.x)) === d).pop() })).filter(q => q.p);
  const pos = d => { const q = doDia(d); return G.X(q[0].p.x); };
  const d = G.dias.reduce((a, b) => Math.abs(pos(b) - px) < Math.abs(pos(a) - px) ? b : a), q = doDia(d), x = pos(d);
  cruz.setAttribute('x1', x); cruz.setAttribute('x2', x); cruz.setAttribute('visibility', 'visible');
  pts.innerHTML = q.map(k => '<circle cx="' + G.X(k.p.x) + '" cy="' + G.Y(k.p.y) + '" r="5" fill="' + k.l.cor + '" stroke="#fff" stroke-width="2"/>').join('');
  dica.innerHTML = dm(TA.parseDia(d)) + q.slice().reverse().map(k => '<div><i style="--c:' + k.l.cor + '"></i><b>' + TA.kg(k.p.y) + G.un + '</b>' + k.l.nome + '</div>').join('');
  dica.hidden = false;
  const w = dica.offsetWidth; dica.style.left = Math.max(0, Math.min(G.W - w, x < G.W / 2 ? x + 12 : x - w - 12)) + 'px';
}

/* ---------- Perfil ---------- */
const ABAS = [['cabelo', 'Cabelo'], ['tom', 'Cor do cabelo'], ['barba', 'Barba'], ['pele', 'Pele'], ['acessorio', 'Acessório'], ['cor', 'Regata']];
const ZOOM = { cabelo: '38 8 124 124', tom: '38 8 124 124', barba: '50 64 100 100', pele: '40 34 120 120', acessorio: '34 6 132 132' };
function opcoes(k, me, pf) {
  if (k === 'cor') { const usada = TA.perfil(TA.parceiro(me)).cor; return Object.entries(TA.CORES).map(([c, n]) => '<button data-v="' + c + '" aria-pressed="' + (pf.cor === c) + '"' + (c === usada && c !== pf.cor ? ' disabled aria-label="' + n + ', em uso pelo parceiro"' : '') + '><span class="cor" style="--c:' + c + '"></span>' + n + '</button>').join(''); }
  const ops = k === 'pele' ? [[0, 'Tom 1'], [1, 'Tom 2'], [2, 'Tom 3'], [3, 'Tom 4']] : Object.entries(k === 'tom' ? TA.AV.tomNome : TA.AV[k]);
  return ops.map(([val, n]) => '<button data-v="' + val + '" aria-pressed="' + (!pf.foto && pf.av[k] === val) + '"><span class="av">' + TA.busto(Object.assign({}, pf.av, { [k]: val }), pf.cor, ZOOM[k]) + '</span>' + n + '</button>').join('');
}

function perfil(v) {
  const me = TA.s.perfil, pf = TA.perfil(me), k = TA.s.edit;
  const pesos = pf.pesos.filter(p => p && TA.num(p.kg)).slice().sort((a, b) => a.d < b.d ? -1 : 1), ult = pesos[pesos.length - 1];
  const st = { nuvem: 'Sincronizado: o que você salva aparece no celular do parceiro.', conectando: 'Conectando ao banco…', local: TA.noClaude ? 'Só neste aparelho. Entre na sua conta para sincronizar.' : 'Por enquanto seus treinos ficam só neste celular, e os do parceiro no dele.', offline: 'Sem conexão agora. Os treinos ficam guardados e são enviados depois.' }[TA.st.modo];
  const pend = TA.store.pendentes().length, rol = v.querySelector('.abinhas') ? v.querySelector('.abinhas').scrollLeft : 0;

  v.innerHTML = '<div class="wrap"><div class="card editor"><div class="ret">' + TA.retrato(me, '-30 -4 260 194') + '</div><div class="abinhas" role="group" aria-label="O que mudar">' + ABAS.map(([id, n]) => '<button data-ed="' + id + '" aria-pressed="' + (id === k) + '">' + n + '</button>').join('') + '</div><div class="opc' + (['tom', 'pele', 'cor'].includes(k) ? ' q4' : '') + '" id="opc">' + opcoes(k, me, pf) + '</div></div>' +
      '<div class="row" style="margin-top:12px"><label class="btn sm alt" for="foto" style="cursor:pointer">' + TA.ic('camera') + (pf.foto ? 'Trocar foto' : 'Usar uma foto') + '</label><input type="file" id="foto" accept="image/*" hidden>' + (pf.foto ? '<button class="btn sm alt" id="foto-x">Usar personagem</button>' : '') + '</div></div>' +

    '<div class="wrap sec"><h2>Peso corporal</h2><div class="card"><div class="peso"><input id="peso" inputmode="decimal" autocomplete="off" placeholder="' + (ult ? E(TA.kg(TA.num(ult.kg))) + ' kg' : 'Ex.: 80,5 kg') + '" aria-label="Peso de hoje em kg"><button class="btn sm" id="peso-ok" style="min-height:48px">Salvar</button></div>' +
      (ult ? '<div class="spark" style="margin-top:16px"><div class="row entre"><span class="num" style="font-size:26px">' + TA.kg(TA.num(ult.kg)) + ' kg</span><small>' + (pesos.length > 1 ? (ult.kg - pesos[0].kg >= 0 ? '+' : '−') + TA.kg(Math.abs(ult.kg - pesos[0].kg)) + ' kg desde ' + E(dm(TA.parseDia(pesos[0].d))) : 'Primeiro registro') + '</small></div>' + (pesos.length > 1 ? '<svg id="spark" viewBox="0 0 300 64" preserveAspectRatio="none" aria-hidden="true"></svg>' : '') + '</div>' : '') + '</div></div>' +

    '<div class="wrap sec"><h2>Avisos do descanso</h2><div class="card ops" style="padding-block:6px"><button class="tog" data-cfg="som" role="switch" aria-checked="' + !!TA.cfg.som + '"><span>Bipe nos 10 s finais e no fim</span><i></i></button><button class="tog" data-cfg="voz" role="switch" aria-checked="' + !!TA.cfg.voz + '"><span>Voz chamando quem é a vez</span><i></i></button></div><p class="p13" style="margin-top:12px">Com a tela do iPhone bloqueada o som não toca.</p></div>' +

    '<div class="wrap sec"><h2>Parceiro e dados</h2><div class="card"><p style="font-size:15px">' + st + (TA.st.podeEscrever ? '' : ' Seu acesso é só de leitura: peça acesso de Colaborador ao dono do app.') + '</p>' +
      (pend ? '<div class="row entre" style="margin-top:12px"><span class="mute">' + pend + (pend === 1 ? ' treino' : ' treinos') + ' para enviar</span><button class="btn sm alt" id="enviar">Enviar agora</button></div>' : '') +
      (TA.noClaude ? '<p class="p13" style="margin:10px 0 14px">Para o parceiro usar no celular dele, compartilhe o app com acesso de Colaborador.</p><claude-share></claude-share>' : TA.ligacao.perfil()) + '</div>' +
      '<div class="stack" style="margin-top:14px"><button class="btn alt" id="copia">Salvar cópia de segurança</button><label class="btn alt" for="restaurar" style="cursor:pointer">Restaurar cópia</label><input type="file" id="restaurar" accept=".json,application/json" hidden><button class="btn txt" id="trocar2">Trocar de perfil</button>' + (TA.nuvem.salvo() ? '<button class="btn txt" id="desligar" style="margin-top:0">Desligar este celular da nuvem</button>' : '') + '</div></div>';

  v.querySelector('.abinhas').scrollLeft = rol;
  const salvar = async (patch, msg) => { try { await TA.store.salvarPerfil(me, patch); if (msg) TA.toast(msg); } catch (e) { TA.toast(e && e.code === 'carregando' ? 'Ainda conectando. Tente em alguns segundos' : 'Não consegui salvar agora'); } };
  v.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => { TA.s.edit = b.dataset.ed; const y = window.scrollY; perfil(v); window.scrollTo(0, y); });
  v.querySelectorAll('#opc [data-v]').forEach(b => b.onclick = () => {
    const val = b.dataset.v;
    salvar(k === 'cor' ? { cor: val } : { avatar: Object.assign({}, pf.av, { [k]: k === 'pele' ? +val : val }), foto: '' });
  });
  $('#foto').onchange = e => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    const url = URL.createObjectURL(f), img = new Image();
    img.onload = () => { const S = 320, c = document.createElement('canvas'); c.width = c.height = S; const r = Math.min(img.width, img.height); c.getContext('2d').drawImage(img, (img.width - r) / 2, (img.height - r) / 2, r, r, 0, 0, S, S); URL.revokeObjectURL(url); salvar({ foto: c.toDataURL('image/jpeg', .82) }, 'Foto salva'); };
    img.onerror = () => { URL.revokeObjectURL(url); TA.toast('Não consegui abrir essa imagem'); };
    img.src = url;
  };
  const fx = $('#foto-x'); if (fx) fx.onclick = () => salvar({ foto: '' });
  $('#peso-ok').onclick = () => {
    const kg = TA.num($('#peso').value); if (kg < 30 || kg > 300) { TA.toast('Digite o peso em kg, ex.: 80,5'); return; }
    const d = TA.hojeStr(), l = pf.pesos.filter(p => p.d !== d); l.push({ d, kg }); $('#peso').blur(); salvar({ pesos: l.slice(-120) }, 'Peso salvo');
  };
  const sp = $('#spark');
  if (sp) { const ys = pesos.map(p => TA.num(p.kg)), a = Math.min(...ys) - .5, b = Math.max(...ys) + .5, d = pesos.map((p, i) => (i / (pesos.length - 1) * 300).toFixed(1) + ' ' + (60 - (TA.num(p.kg) - a) / (b - a) * 54).toFixed(1)).join('L'); sp.innerHTML = '<path d="M' + d + 'L300 64L0 64Z" fill="#4640de" opacity=".1"/><path d="M' + d + '" fill="none" stroke="#4640de" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>'; }
  v.querySelectorAll('[data-cfg]').forEach(b => b.onclick = () => { const c = b.dataset.cfg; TA.cfg[c] = !TA.cfg[c]; TA.salvarCfg(); b.setAttribute('aria-checked', TA.cfg[c]); if (TA.cfg[c]) { TA.som.ativar(); c === 'som' ? TA.som.bip(880, .12, 1) : TA.som.falar('Voz ligada.'); } });
  const en = $('#enviar'); if (en) en.onclick = async () => { await TA.store.enviarPendentes(); perfil(v); };
  $('#copia').onclick = TA.copia.salvar;
  $('#restaurar').onchange = e => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) TA.copia.restaurar(f); };
  TA.ligacao.ligar();
  $('#trocar2').onclick = () => TA.app.sair();
}

TA.telas = { mes, evolucao, perfil };
}
