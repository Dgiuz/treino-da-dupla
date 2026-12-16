/* Aba Treino: check-in de intensidade, escolha A/B, execução das séries, cardio e finalização. */
{
const TA = window.TA;
const $ = s => document.querySelector(s);
const E = TA.esc;

TA.s = TA.s || { perfil: null, aba: 'hoje', sessao: null };
TA.s.prep = Object.assign({ tipo: null, energia: 1, sono: 1, dor: 1, tempo: 'normal', nivel: null, dupla: true }, TA.ls.get('ta.prep', {}));

/* ---------- histórico ---------- */
const e1rm = (kg, reps) => { kg = TA.num(kg); reps = TA.num(reps); return kg > 0 && reps > 0 ? kg * (1 + Math.min(reps, 15) / 30) : 0; };
TA.e1rm = e1rm;
TA.ultimaVez = (perfil, ex, antesDe) => {
  const ts = TA.treinosDe(perfil);
  for (let i = ts.length - 1; i >= 0; i--) {
    if (antesDe && ts[i].id === antesDe) continue;
    const it = (ts[i].itens || []).find(x => x.ex === ex);
    if (it && it.series && it.series.length) return { t: ts[i], it };
  }
  return null;
};
const melhorAntes = (perfil, ex, semId) => {
  let b = 0;
  TA.treinosDe(perfil).forEach(t => { if (t.id === semId) return; (t.itens || []).forEach(it => { if (it.ex === ex) (it.series || []).forEach(s => { b = Math.max(b, e1rm(s.kg, s.reps)); }); }); });
  return b;
};
TA.pontos = t => 10 + (t.cardio ? 5 : 0) + (Array.isArray(t.prs) ? t.prs.length : 0) * 3;
TA.proximoTipo = perfil => { const ts = TA.treinosDe(perfil), u = ts[ts.length - 1]; return u && u.tipo === 'A' ? 'B' : 'A'; };

const PIR = { 2: [12, 8], 3: [12, 10, 8], 4: [15, 12, 10, 8], 5: [15, 12, 10, 8, 6], 6: [15, 12, 10, 8, 8, 6] };
const repsAlvo = (it, si) => {
  const n = it.series.length, p = PIR[Math.min(6, Math.max(2, n))];
  if (it.modo === 'piramide') return String(p[si] ?? p[p.length - 1]);
  if (it.modo === 'piramide_desc') { const r = p.slice().reverse(); return String(r[si] ?? r[r.length - 1]); }
  return it.r;
};
const resumoReps = it => it.modo === 'reta' ? it.r : repsAlvo(it, 0) + '→' + repsAlvo(it, it.series.length - 1);
const sugestoes = (sess, ii) => {
  const it = sess.itens[ii], ult = TA.ultimaVez(sess.perfil, it.ex, sess.id), out = [];
  it.series.forEach((s, si) => {
    let v = 0;
    if (ult) { const us = ult.it.series; const u = us[si] || us[us.length - 1]; v = TA.num(u && u.kg); }
    if (si > 0 && it.modo !== 'reta' && (!ult || ult.it.modo !== it.modo)) {
      const ant = TA.num(it.series[si - 1].kg) || out[si - 1];
      if (ant) v = TA.arred(ant * (it.modo === 'piramide' ? 1.1 : 0.9));
    }
    out.push(v || 0);
  });
  return out;
};

/* ---------- montar sessão ---------- */
const nivelSugerido = p => { const sc = p.energia + p.sono + p.dor; return sc <= 2 ? 'leve' : sc >= 5 ? 'pesado' : 'padrao'; };
function montar(perfil, p) {
  const tipo = p.tipo, nivel = p.nivel || nivelSugerido(p), curto = p.tempo === 'curto';
  const itens = TA.TREINOS[tipo].itens.map(b => {
    const ex = TA.EX[b.ex];
    const s = Math.max(2, b.s - (nivel === 'leve' ? 1 : 0) - (curto ? 1 : 0));
    const series = Array.from({ length: s }, () => ({ kg: '', reps: '', tec: 'normal', feito: false }));
    if (nivel === 'pesado') series[s - 1].tec = ex.semCarga ? 'falha' : ex.comp ? 'restpause' : 'drop';
    else if (nivel === 'padrao' && (ex.musc.abdomen || ex.musc.panturrilha)) series[s - 1].tec = 'falha';
    return { ex: b.ex, r: nivel === 'leve' ? '12–15' : b.r, modo: nivel === 'leve' ? 'reta' : (b.modo || 'reta'), bi: b.bi || null, series };
  });
  return { id: 't' + TA.uid(), perfil, tipo, nivel, curto, dupla: !!p.dupla, inicio: Date.now(), atual: 0, itens, cardio: { seg: 0, rodando: false, desde: 0, feito: false } };
}
const contar = itens => itens.reduce((a, it) => a + it.series.length, 0);
const estimar = itens => {
  let rests = 0;
  itens.forEach((it, i) => { const primeiroBi = it.bi && itens.findIndex(o => o.bi === it.bi) === i; if (!primeiroBi) rests += it.series.length; });
  return Math.round(contar(itens) * 0.75 + rests * 1.75);
};

/* ---------- rascunho (fica no aparelho até finalizar) ---------- */
let rascT = 0;
const salvarRascunho = ja => {
  const s = TA.s.sessao; if (!s) return;
  clearTimeout(rascT);
  const f = () => TA.ls.set('ta.sessao.' + s.perfil, s);
  ja ? f() : (rascT = setTimeout(f, 300));
};
TA.carregarRascunho = perfil => {
  const r = TA.ls.get('ta.sessao.' + perfil, null);
  if (r && r.itens && Date.now() - r.inicio < 12 * 3600e3) { TA.s.sessao = r; return true; }
  TA.s.antigo = r && r.itens ? r : null;
  return false;
};

/* ---------- tela inicial da aba ---------- */
const nomeMusc = m => TA.MUSC.find(x => x[0] === m)[1];
/* figura do cartão: músculos do treino em branco, secundários em lilás claro */
function figuras(tipo) {
  const peso = {};
  TA.TREINOS[tipo].itens.forEach(b => { const m = TA.EX[b.ex].musc; for (const k in m) peso[k] = Math.max(peso[k] || 0, m[k]); });
  const o = { t: .1, base: '#6964ec', neutro: '#7571ef', sep: '#524ce3', semLuz: true, semSombra: true, cor: g => peso[g] >= 1 ? '#ffffff' : peso[g] ? '#bab6fa' : '#7d79f1', cabeca: () => '<path d="' + TA.geo.rosto + '" fill="#6964ec"/>' };
  return ['f', 'c'].map(v => '<svg viewBox="-96 0 192 402" aria-hidden="true">' + TA.figura(v, o) + '</svg>').join('');
}

function renderInicio(v) {
  const me = TA.s.perfil, p = TA.s.prep;
  const ts = TA.treinosDe(me), ult = ts[ts.length - 1], sug = TA.proximoTipo(me);
  // dia novo, outra pessoa ou treino recém-salvo: respostas voltam ao neutro e vale a sugestão
  const chave = [me, TA.hojeStr(), ult ? ult.id : ''].join('|');
  if (!p.tipo || p.para !== chave) { Object.assign(p, { tipo: sug, para: chave, energia: 1, sono: 1, dor: 1, tempo: 'normal', nivel: null }); salvarPrep(); }
  const prev = montar(me, p), T = TA.TREINOS[p.tipo];
  const nv = p.nivel || nivelSugerido(p), nvSug = nivelSugerido(p);
  const seg = (q, ops, atual = p[q]) => '<div class="seg" data-q="' + q + '">' + ops.map(([val, t]) => '<button data-v="' + val + '" aria-pressed="' + (String(atual) === String(val)) + '">' + t + '</button>').join('') + '</div>';
  const motivo = [['energia baixa', 'energia normal', 'energia alta'][p.energia], ['sono ruim', 'sono ok', 'sono bom'][p.sono], ['muita dor', 'pouca dor', 'sem dor'][p.dor]].join(', ');
  const principais = [...new Set(T.itens.flatMap(b => Object.keys(TA.EX[b.ex].musc).filter(m => TA.EX[b.ex].musc[m] >= 1)))].map(nomeMusc);
  const a = TA.s.antigo;
  const aberto = v.querySelector('details') && v.querySelector('details').open;

  v.innerHTML = '<div class="wrap"><h1>Treino de hoje</h1><p class="mute" style="margin-top:4px">' + (ult ? 'Último: Treino ' + E(ult.tipo) + ', ' + TA.quando(ult.data) : 'Primeiro treino: comece pelo A') + '</p>' +
    (a ? '<div class="card" style="margin-top:18px"><h3>Treino de ' + E(new Date(a.inicio).toLocaleDateString('pt-BR')) + ' ficou aberto</h3><p class="p13" style="margin:4px 0 14px">' + a.itens.reduce((x, it) => x + it.series.filter(s => s.feito).length, 0) + ' séries marcadas.</p><div class="row"><button class="btn sm" id="a-salvar">Salvar assim</button><button class="btn sm alt" id="a-desc">Descartar</button></div></div>' : '') +
    '<div class="seg gr" style="margin-top:18px">' + ['A', 'B'].map(t => '<button data-tipo="' + t + '" aria-pressed="' + (p.tipo === t) + '">' + t + ' · ' + TA.TREINOS[t].sub + '</button>').join('') + '</div>' +
    '<div class="hero"><div><span class="chip">' + (p.tipo === sug ? 'Sugerido para hoje' : 'Treino ' + p.tipo) + '</span><h2>' + T.sub + '</h2><p>' + principais.map((m, i) => i ? m.toLowerCase() : m).join(', ') + '</p><p>' + prev.itens.length + ' exercícios, ' + contar(prev.itens) + ' séries<br>~' + estimar(prev.itens) + ' min + ' + TA.CARDIO_MIN + ' de cardio</p></div><div class="fig">' + figuras(p.tipo) + '</div></div></div>' +

    '<div class="wrap sec"><h2>Como você está?</h2><div class="card check">' +
      '<div><span class="lb">Energia</span>' + seg('energia', [[0, 'Baixa'], [1, 'Normal'], [2, 'Alta']]) + '</div>' +
      '<div><span class="lb">Sono</span>' + seg('sono', [[0, 'Ruim'], [1, 'Ok'], [2, 'Bom']]) + '</div>' +
      '<div><span class="lb">Dor</span>' + seg('dor', [[0, 'Muita'], [1, 'Pouca'], [2, 'Sem dor']]) + '</div>' +
      '<div><span class="lb">Tempo</span>' + seg('tempo', [['normal', 'Normal'], ['curto', 'Corrido']]) + '</div><hr>' +
      '<div><span class="lb">Ritmo</span>' + seg('nivel', Object.keys(TA.NIVEIS).map(k => [k, TA.NIVEIS[k].nome]), nv) + '</div>' +
      '<p class="p13">' + (nv === nvSug ? 'Sugestão pelas suas respostas (' + motivo + ').' : 'Você escolheu. A sugestão era ' + TA.NIVEIS[nvSug].nome.toLowerCase() + '.') + ' ' + TA.NIVEIS[nv].desc + '</p></div>' +
      '<button class="card tog" id="t-dupla" role="switch" aria-checked="' + !!p.dupla + '"><span class="row"><span class="par">' + TA.PERFIS.map(x => TA.avatar(x.id)).join('') + '</span><span><b style="display:block;font-size:15px">Treinar em dupla</b><small>Um timer para cada</small></span></span><i></i></button></div>' +

    '<div class="wrap sec"><h2>Exercícios</h2><div class="card"><ol class="lista">' + prev.itens.map((it, i) => {
        const fimBi = it.bi && i && prev.itens[i - 1].bi === it.bi;
        return '<li class="' + (it.bi ? 'bi' : '') + (fimBi ? ' ult' : '') + '"><span class="n num">' + (i + 1) + '</span><span>' + E(TA.EX[it.ex].nome) + (it.bi && !fimBi ? '<small style="display:block">Bi-set com o próximo</small>' : '') + '</span><span class="q num">' + it.series.length + ' × ' + E(resumoReps(it)) + '</span></li>';
      }).join('') + '<li><span class="n num">' + (prev.itens.length + 1) + '</span><span>Cardio à escolha</span><span class="q num">' + TA.CARDIO_MIN + ' min</span></li></ol></div>' +
      '<details class="card" style="padding-block:6px"' + (aberto ? ' open' : '') + '><summary>Por que esse treino' + TA.ic('baixo') + '</summary><ul class="motivos" style="padding-bottom:10px">' + TA.RACIONAL.map(r => '<li>' + r + '</li>').join('') + '</ul></details></div>' +

    '<div class="cta"><div class="wrap"><button class="btn" id="b-comecar">Começar ' + T.nome + '</button></div></div>';

  v.querySelectorAll('[data-tipo]').forEach(b => b.onclick = () => { p.tipo = b.dataset.tipo; salvarPrep(); renderInicio(v); });
  v.querySelectorAll('.seg[data-q] button').forEach(b => b.onclick = () => {
    const q = b.parentElement.dataset.q, val = b.dataset.v;
    if (q === 'nivel') p.nivel = val === nivelSugerido(p) ? null : val;
    else p[q] = q === 'tempo' ? val : +val;
    salvarPrep(); renderInicio(v);
  });
  $('#t-dupla').onclick = () => { p.dupla = !p.dupla; salvarPrep(); $('#t-dupla').setAttribute('aria-checked', p.dupla); };
  $('#b-comecar').onclick = comecar;
  if (a) {
    $('#a-salvar').onclick = async () => { TA.s.antigo = null; TA.ls.del('ta.sessao.' + me); const r = await TA.store.salvarTreino(montarDoc(a, a.inicio + 75 * 60000)); TA.toast(msgSalvo(r)); renderInicio(v); };
    $('#a-desc').onclick = () => { TA.s.antigo = null; TA.ls.del('ta.sessao.' + me); renderInicio(v); };
  }
}
const salvarPrep = () => TA.ls.set('ta.prep', TA.s.prep);

function comecar() {
  TA.som.ativar();
  TA.s.sessao = montar(TA.s.perfil, TA.s.prep); TA.s.antigo = null;
  salvarRascunho(true);
  TA.timer.descansar(TA.s.perfil, 0);
  TA.tela.ligar();
  TA.treino.render();
  window.scrollTo(0, 0);
}

/* ---------- sessão em andamento ---------- */
function cardEx(sess, ii) {
  const it = sess.itens[ii], ex = TA.EX[it.ex];
  const feitas = it.series.filter(s => s.feito).length, total = it.series.length, ok = feitas === total;
  const aberto = ii === sess.atual;
  const grupos = Object.keys(ex.musc).filter(m => ex.musc[m] >= 1).map(nomeMusc).map((m, i) => i ? m.toLowerCase() : m).join(', ');
  let h = '<section class="ex' + (aberto ? ' atual' : '') + (ok ? ' feito' : '') + '" data-ii="' + ii + '"><button class="hd" data-abrir aria-expanded="' + aberto + '"><span class="n">' + (ok ? TA.ic('check') : ii + 1) + '</span><span><span class="nm">' + E(ex.nome) + '</span><span class="meta">' + (it.bi ? 'Bi-set · ' : '') + grupos + '</span></span><span class="cnt num">' + feitas + '/' + total + '</span></button>';
  if (!aberto) return h + '</section>';
  const ult = TA.ultimaVez(sess.perfil, it.ex, sess.id), sug = sugestoes(sess, ii);
  const par = it.bi ? sess.itens.find((o, j) => j !== ii && o.bi === it.bi) : null;
  h += '<div class="bd">';
  if (par) h += '<p class="nota">Bi-set com <b>' + E(TA.EX[par.ex].nome) + '</b>: emende uma série de cada e só então descanse.</p>';
  if (!ex.semCarga) h += '<div><div class="seg" role="group" aria-label="Modelo de séries">' + Object.keys(TA.MODOS).map(m => '<button data-modo="' + m + '" aria-pressed="' + (it.modo === m) + '">' + TA.MODOS[m].nome + '</button>').join('') + '</div><p class="p13" style="margin-top:8px">' + TA.MODOS[it.modo].dica + '</p></div>';
  h += '<div class="sets"><div class="sh"><span></span><span>' + (ex.semCarga ? 'Carga' : 'kg') + '</span><span>Reps</span><span>Técnica</span><span></span></div>';
  it.series.forEach((s, si) => {
    h += '<div class="set' + (s.feito ? ' ok' : '') + '" data-si="' + si + '"><span class="i num">' + (si + 1) + '</span>' +
      '<input id="kg-' + ii + '-' + si + '" data-f="kg" inputmode="decimal" autocomplete="off" aria-label="Carga da série ' + (si + 1) + '" value="' + E(s.kg) + '" placeholder="' + (ex.semCarga ? '–' : sug[si] ? E(TA.kg(sug[si])) : 'kg') + '">' +
      '<input id="rp-' + ii + '-' + si + '" data-f="reps" inputmode="numeric" autocomplete="off" aria-label="Repetições da série ' + (si + 1) + '" value="' + E(s.reps) + '" placeholder="' + E(repsAlvo(it, si)) + '">' +
      '<button class="tec" data-tec data-t="' + s.tec + '" aria-label="Técnica da série ' + (si + 1) + ': ' + TA.TEC[s.tec].nome + '. Tocar para trocar">' + TA.TEC[s.tec].nome + '</button>' +
      '<button class="ck" data-ck aria-pressed="' + !!s.feito + '" aria-label="Série ' + (si + 1) + ' feita">' + TA.ic('check') + '</button></div>';
    if (s.tec !== 'normal' && !s.feito) {
      let d = TA.TEC[s.tec].dica;
      const kg = TA.num(s.kg) || sug[si];
      if (s.tec === 'drop' && kg) d += ' Ex.: ' + TA.kg(kg) + ' → ' + TA.kg(TA.arred(kg * .75)) + ' → ' + TA.kg(TA.arred(kg * .55)) + ' kg.';
      h += '<p class="thint">' + d + '</p>';
    }
  });
  h += '</div><div class="mais"><button data-add>Adicionar série</button>' + (total > 1 && !it.series[total - 1].feito ? '<button data-rem>Tirar a última</button>' : '') + '</div>' +
    '<p class="p13">' + (ult ? '<b style="color:var(--ink2)">Última vez, ' + E(TA.quando(ult.t.data)) + ':</b> ' + ult.it.series.map(s => (ex.semCarga ? '' : E(TA.kg(TA.num(s.kg))) + ' × ') + E(TA.num(s.reps))).join(', ') + '.' : 'Primeira vez aqui: escolha uma carga que deixe 1 ou 2 reps sobrando.') + '<br>' + E(ex.dica) + '</p></div>';
  return h + '</section>';
}

function cardCardio(sess) {
  const c = sess.cardio, seg = cardioSeg(c, Date.now()), tot = TA.CARDIO_MIN * 60;
  return '<section class="card cardio" id="cardio"><span class="anel">' + TA.anel(c.feito ? 100 : seg / tot * 100) + '<span class="t num" id="cardio-t">' + (c.feito ? TA.CARDIO_MIN + ' min' : TA.mmss(tot - seg)) + '</span></span><div><h3>Cardio</h3>' +
    (c.feito ? '<p class="p13" style="margin-bottom:0">Feito. Vale +5 pontos no ranking.</p>' : '<p class="p13">Bike, esteira, escada ou elíptico, no ritmo que você escolher.</p><div class="row"><button class="btn sm" id="c-play">' + (c.rodando ? 'Pausar' : c.seg ? 'Continuar' : 'Começar') + '</button><button class="btn sm alt" id="c-feito">Já fiz</button></div>') + '</div></section>';
}
const cardioSeg = (c, n) => Math.min(TA.CARDIO_MIN * 60, c.seg + (c.rodando ? (n - c.desde) / 1000 : 0));

function renderSessao(v) {
  const sess = TA.s.sessao, T = TA.TREINOS[sess.tipo];
  v.innerHTML = '<div class="wrap row entre"><div><h1 style="font-size:28px">' + T.sub + '</h1><p class="mute" style="font-size:15px;margin-top:2px">' + T.nome + ', ritmo ' + TA.NIVEIS[sess.nivel].nome.toLowerCase() + '</p></div>' +
    '<button class="tog" id="b-dupla" role="switch" aria-checked="' + !!sess.dupla + '" style="width:auto;min-height:44px"><span class="mute" style="font-size:15px">Dupla</span><i></i></button></div>' +
    '<div class="trilho"><div class="wrap"><div class="tr1"><span><b id="relogio" class="num">0:00</b> de ~' + estimar(sess.itens) + ' min</span><span id="progt"></span></div><div class="prog"><i id="progi"></i></div>' +
    (sess.dupla ? '<div class="dupla">' + TA.painelDupla() + '</div><p class="prox" id="prox"></p>' : '') + '</div></div>' +
    '<div class="wrap" id="lista" style="padding-top:6px">' + sess.itens.map((_, i) => cardEx(sess, i)).join('') + cardCardio(sess) +
    '<div class="stack" style="margin-top:24px"><button class="btn" id="b-fim">Finalizar treino</button><button class="btn txt" id="b-descartar">Descartar treino</button></div></div>';
  atualizarProg();
  TA.tick();
}

function atualizarProg() {
  const s = TA.s.sessao; if (!s) return;
  let f = 0, t = 0; s.itens.forEach(it => it.series.forEach(x => { t++; if (x.feito) f++; }));
  const i = $('#progi'); if (i) i.style.width = (f / t * 100) + '%';
  const pt = $('#progt'); if (pt) pt.textContent = f + ' de ' + t + ' séries';
}
function reCard(ii) { const el = document.querySelector('.ex[data-ii="' + ii + '"]'); if (el) el.outerHTML = cardEx(TA.s.sessao, ii); }
function reLista() { TA.s.sessao.itens.forEach((_, i) => reCard(i)); }
function rolarPara(ii) { const el = ii >= 0 ? document.querySelector('.ex[data-ii="' + ii + '"]') : $('#cardio'); if (el) el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); }

function avancar(ii) {
  const sess = TA.s.sessao, it = sess.itens[ii];
  let alvo = ii;
  if (it.bi) { const par = sess.itens.findIndex((o, j) => j !== ii && o.bi === it.bi); if (par >= 0 && par < ii && sess.itens[par].series.some(s => !s.feito)) alvo = par; }
  if (sess.itens[alvo].series.every(s => s.feito)) alvo = sess.itens.findIndex(o => o.series.some(s => !s.feito));
  if (alvo !== sess.atual) { sess.atual = alvo; salvarRascunho(true); reLista(); setTimeout(() => rolarPara(alvo), 60); }
}

function concluir(ii, si) {
  const sess = TA.s.sessao, it = sess.itens[ii], s = it.series[si], ex = TA.EX[it.ex];
  if (s.feito) { s.feito = false; s.t = 0; salvarRascunho(true); reCard(ii); atualizarProg(); return; }
  const sug = sugestoes(sess, ii);
  if (s.kg === '' && sug[si] && !ex.semCarga) s.kg = String(sug[si]).replace('.', ',');
  if (s.reps === '') { const n = parseInt(repsAlvo(it, si), 10); if (n) s.reps = String(n); }
  s.feito = true; s.t = Date.now();
  salvarRascunho(true); reCard(ii); atualizarProg();
  const par = it.bi ? sess.itens.findIndex((o, j) => j !== ii && o.bi === it.bi) : -1;
  if (par > ii) {
    TA.toast('Emende agora: ' + TA.EX[sess.itens[par].ex].nome);
    sess.atual = par; salvarRascunho(true); reLista(); setTimeout(() => rolarPara(par), 60);
    return;
  }
  TA.perguntarCansaco(sess.perfil, ex.nome + ', série ' + (si + 1) + ' de ' + it.series.length + '.', (seg, c) => {
    s.cans = c;
    avancar(ii); salvarRascunho(true);
    TA.timer.descansar(sess.perfil, seg);
    if (sess.dupla) TA.timer.revezar(sess.perfil);
  });
}

function montarDoc(sess, fim) {
  fim = fim || Date.now();
  let feitas = 0, total = 0, vol = 0;
  const itens = sess.itens.map(it => {
    total += it.series.length;
    const series = it.series.filter(s => s.feito).map(s => ({ kg: TA.num(s.kg), reps: TA.num(s.reps), tec: s.tec, cans: s.cans || '' }));
    feitas += series.length; series.forEach(s => { vol += s.kg * s.reps; });
    return { ex: it.ex, modo: it.modo, series };
  }).filter(it => it.series.length);
  const prs = [];
  itens.forEach(it => {
    const antes = melhorAntes(sess.perfil, it.ex, sess.id);
    const best = it.series.reduce((m, s) => e1rm(s.kg, s.reps) > e1rm(m.kg, m.reps) ? s : m, { kg: 0, reps: 0 });
    if (antes > 0 && e1rm(best.kg, best.reps) > antes + .01) prs.push({ ex: it.ex, kg: best.kg, reps: best.reps });
  });
  const cardioMin = Math.round(cardioSeg(sess.cardio, fim) / 60);
  const doc = { id: sess.id, perfil: sess.perfil, tipo: sess.tipo, nivel: sess.nivel, curto: !!sess.curto, dupla: !!sess.dupla, data: TA.hojeStr(new Date(sess.inicio)), inicio: sess.inicio, fim, min: Math.max(1, Math.round((fim - sess.inicio) / 60000)), series: feitas, total, vol: Math.round(vol), cardio: !!sess.cardio.feito || cardioMin >= TA.CARDIO_MIN, cardioMin, prs, itens };
  doc.pts = TA.pontos(doc);
  return doc;
}
const msgSalvo = r => ({ nuvem: 'Treino salvo e sincronizado', local: 'Treino salvo neste aparelho', pendente: 'Salvo no aparelho. Envio quando tiver sinal', negado: 'Sem permissão no banco: ficou salvo neste aparelho' })[r] || 'Treino salvo';

function finalizar() {
  const sess = TA.s.sessao, doc = montarDoc(sess);
  if (!doc.series) { TA.toast('Marque pelo menos uma série antes de finalizar'); return; }
  TA.sheet('<h2>Finalizar treino?</h2><p>' + (doc.cardio ? 'Musculação e cardio na conta.' : 'O cardio ainda não foi marcado: ' + doc.cardioMin + ' de ' + TA.CARDIO_MIN + ' min.') + '</p><div class="blocos"><div><span class="num">' + doc.min + ' min</span><small>duração</small></div><div><span class="num">' + doc.series + ' de ' + doc.total + '</span><small>séries feitas</small></div><div><span class="num">' + TA.kg(doc.vol / 1000) + ' t</span><small>volume levantado</small></div><div><span class="num">+' + doc.pts + '</span><small>pontos no ranking</small></div></div>' +
    (doc.prs.length ? '<p class="nota" style="margin-bottom:18px"><b>Recordes de hoje:</b> ' + doc.prs.map(p => E(TA.EX[p.ex].nome) + ' ' + TA.kg(p.kg) + ' kg × ' + p.reps).join('; ') + '.</p>' : '') +
    '<button class="btn" id="f-ok">Salvar treino</button><button class="btn txt" id="f-volta" style="margin-top:6px">Continuar treinando</button>', el => {
    el.querySelector('#f-volta').onclick = TA.fecharSheet;
    el.querySelector('#f-ok').onclick = async () => {
      TA.fecharSheet();
      const me = sess.perfil;
      TA.s.sessao = null; TA.ls.del('ta.sessao.' + me);
      TA.timer.descansar(me, 0); TA.tela.soltar();
      const envio = TA.store.salvarTreino(montarDoc(sess, doc.fim));
      TA.treino.render(); window.scrollTo(0, 0);
      TA.toast(msgSalvo(await envio));
    };
  });
}

/* ---------- eventos da lista ---------- */
function ligarEventos(v) {
  v.addEventListener('input', e => {
    const inp = e.target.closest('input[data-f]'); if (!inp || !TA.s.sessao) return;
    const ii = +inp.closest('.ex').dataset.ii, si = +inp.closest('.set').dataset.si;
    TA.s.sessao.itens[ii].series[si][inp.dataset.f] = inp.value.replace(/[^\d.,]/g, '').slice(0, 6);
    salvarRascunho();
  });
  v.addEventListener('click', e => {
    const sess = TA.s.sessao; if (!sess) return;
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'b-dupla') { sess.dupla = !sess.dupla; salvarRascunho(true); renderSessao(v); return; }
    if (b.id === 'b-fim') return finalizar();
    if (b.id === 'b-descartar') return TA.sheet('<h2>Descartar o treino?</h2><p>As séries marcadas hoje serão perdidas.</p><div class="stack" style="margin-top:22px"><button class="btn" id="d-ok">Descartar</button><button class="btn alt" id="d-no">Voltar ao treino</button></div>', el => {
      el.querySelector('#d-no').onclick = TA.fecharSheet;
      el.querySelector('#d-ok').onclick = () => { TA.fecharSheet(); TA.ls.del('ta.sessao.' + sess.perfil); TA.s.sessao = null; TA.timer.descansar(sess.perfil, 0); TA.tela.soltar(); TA.treino.render(); window.scrollTo(0, 0); };
    });
    if (b.id === 'c-play') { const c = sess.cardio, n = Date.now(); if (c.rodando) { c.seg = cardioSeg(c, n); c.rodando = false; } else { c.rodando = true; c.desde = n; TA.som.ativar(); } salvarRascunho(true); $('#cardio').outerHTML = cardCardio(sess); return; }
    if (b.id === 'c-feito') { const c = sess.cardio; c.seg = cardioSeg(c, Date.now()); c.rodando = false; c.feito = true; salvarRascunho(true); $('#cardio').outerHTML = cardCardio(sess); return; }
    if (b.dataset.dacao) return TA.acaoDupla(b.dataset.dacao);
    const card = b.closest('.ex'); if (!card) return;
    const ii = +card.dataset.ii, it = sess.itens[ii];
    if (b.dataset.abrir !== undefined) { sess.atual = sess.atual === ii ? -2 : ii; salvarRascunho(true); reLista(); if (sess.atual === ii) setTimeout(() => rolarPara(ii), 60); return; }
    if (b.dataset.modo) { it.modo = b.dataset.modo; salvarRascunho(true); reCard(ii); return; }
    if (b.dataset.add !== undefined) { const u = it.series[it.series.length - 1]; it.series.push({ kg: u ? u.kg : '', reps: '', tec: 'normal', feito: false }); salvarRascunho(true); reCard(ii); atualizarProg(); return; }
    if (b.dataset.rem !== undefined) { it.series.pop(); salvarRascunho(true); reCard(ii); atualizarProg(); return; }
    const row = b.closest('.set'); if (!row) return;
    const si = +row.dataset.si;
    if (b.dataset.tec !== undefined) { const s = it.series[si]; s.tec = TA.TEC_ORDEM[(TA.TEC_ORDEM.indexOf(s.tec) + 1) % TA.TEC_ORDEM.length]; salvarRascunho(true); reCard(ii); const nb = document.querySelector('.ex[data-ii="' + ii + '"] .set[data-si="' + si + '"] [data-tec]'); nb && nb.focus({ preventScroll: true }); return; }
    if (b.dataset.ck !== undefined) concluir(ii, si);
  });
}

/* primeira série por fazer, começando pelo exercício aberto */
function pendente() {
  const sess = TA.s.sessao; if (!sess) return null;
  const abre = i => i >= 0 && sess.itens[i] && sess.itens[i].series.some(s => !s.feito);
  const ii = abre(sess.atual) ? sess.atual : sess.itens.findIndex(o => o.series.some(s => !s.feito));
  return ii < 0 ? null : [ii, sess.itens[ii].series.findIndex(s => !s.feito)];
}

TA.treino = {
  render() {
    const v = $('#v-hoje');
    if (!v.dataset.ligado) { ligarEventos(v); v.dataset.ligado = '1'; }
    TA.s.sessao ? renderSessao(v) : renderInicio(v);
  },
  aoMudarDados() { if (!TA.s.sessao && TA.s.aba === 'hoje') renderInicio($('#v-hoje')); },
  concluirProxima() { const p = pendente(); if (!p) return false; concluir(p[0], p[1]); return true; },
  proxTexto() { const p = pendente(); if (!p) return 'Falta o cardio'; const it = TA.s.sessao.itens[p[0]]; return 'Série ' + (p[1] + 1) + ' de ' + it.series.length + ', ' + TA.EX[it.ex].nome; },
  tickCardio(n) {
    const sess = TA.s.sessao, c = sess && sess.cardio; if (!c || c.feito) return;
    const seg = cardioSeg(c, n), tot = TA.CARDIO_MIN * 60, t = $('#cardio-t');
    if (t && c.rodando) { t.textContent = TA.mmss(tot - seg); TA.girar($('#cardio'), seg / tot * 100); }
    if (c.rodando && seg >= tot) {
      c.seg = tot; c.rodando = false; c.feito = true; salvarRascunho(true);
      TA.som.bip(988, .2, 4); TA.som.falar('Cardio concluído. Pode finalizar o treino.');
      const el = $('#cardio'); if (el) el.outerHTML = cardCardio(sess);
    }
  }
};
}
