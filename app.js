/* Início: escolha de perfil, abas, topo e reação aos dados. */
{
const TA = window.TA;
const $ = s => document.querySelector(s);
const E = TA.esc;

const STATUS = { nuvem: ['Sincronizado', 'var(--acc)'], conectando: ['Conectando…', '#b9bad0'], local: [TA.noClaude ? 'Só neste aparelho' : 'Salvo neste celular', '#b9bad0'], offline: ['Sem conexão', '#b9bad0'] };

function renderPerfis() {
  const hs = TA.hojeStr(), pre = hs.slice(0, 8), mes = TA.MESES[new Date().getMonth()];
  $('#p-data').textContent = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  $('#pick').innerHTML = TA.PERFIS.map(p => {
    const ts = TA.treinosDe(p.id), ult = ts[ts.length - 1], a = TA.ls.get('ta.sessao.' + p.id, null);
    const aberto = a && a.itens && Date.now() - a.inicio < 12 * 3600e3;
    return '<button class="pc" data-p="' + p.id + '"><span class="ret">' + TA.retrato(p.id) + '</span><span class="nome">' + p.nome + '</span><span class="info">' + (ult ? 'Treinou ' + TA.quando(ult.data) : 'Ainda sem treinos') + '</span><span class="chip">' + (aberto ? 'Continuar Treino ' + E(a.tipo) : 'Próximo: Treino ' + TA.proximoTipo(p.id)) + '</span></button>';
  }).join('');
  $('#pick').querySelectorAll('[data-p]').forEach(b => b.onclick = () => entrar(b.dataset.p));
  const R = TA.duelo(t => String(t.data).startsWith(pre));
  const semana = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return d; }).map(d => {
    const ds = TA.hojeStr(d), quem = TA.PERFIS.filter(p => TA.data.treinos.some(t => t.perfil === p.id && t.data === ds));
    return '<div' + (ds === hs ? ' class="hj"' : '') + ' aria-label="' + d.getDate() + ': ' + (quem.map(p => p.nome).join(' e ') || 'sem treino') + '"><span class="wd">' + 'DSTQQSS'[d.getDay()] + '</span><span class="dn num">' + d.getDate() + '</span><span class="pts">' + quem.map(p => '<i style="--c:' + TA.perfil(p.id).cor + '"></i>').join('') + '</span></div>';
  }).join('');
  $('#p-placar').innerHTML = '<div class="card" style="padding:16px 14px 8px"><div class="semana">' + semana + '</div>' + TA.linhaVs(R, 'Treinos em ' + mes, 'n') + '</div>';
  $('#p-convite').innerHTML = TA.convite.html() || TA.ligacao.cartao(); TA.convite.ligar(); TA.ligacao.ligar();
  const s = STATUS[TA.st.modo], el = $('#p-status');
  el.textContent = s[0] + (TA.st.modo === 'nuvem' ? ' entre os dois celulares' : '');
  el.style.setProperty('--sc', s[1]);
}

function renderTopo() {
  if (!TA.s.perfil) return;
  $('#top-av').innerHTML = TA.avatar(TA.s.perfil);
  $('#top-nome').textContent = TA.perfil(TA.s.perfil).nome;
  const s = STATUS[TA.st.modo], el = $('#top-sync');
  el.textContent = TA.st.podeEscrever ? s[0] : 'Só leitura';
  el.style.setProperty('--sc', TA.st.podeEscrever ? s[1] : '#b9bad0');
}

function entrar(id) {
  TA.s.perfil = id; TA.s.evoQuem = null; TA.s.sessao = null; TA.s.antigo = null;
  TA.carregarRascunho(id);
  $('#tela-perfis').hidden = true; $('#tela-app').hidden = false; $('#tabs').hidden = false;
  renderTopo(); abrirAba('hoje');
  if (TA.s.sessao) TA.tela.ligar();
}

function sair() {
  TA.s.perfil = null; TA.s.sessao = null;
  TA.tela.soltar(); $('#restbar').hidden = true;
  $('#tela-app').hidden = true; $('#tabs').hidden = true; $('#tela-perfis').hidden = false;
  renderPerfis(); window.scrollTo(0, 0);
}

function abrirAba(a) {
  TA.s.aba = a;
  document.querySelectorAll('.tabs button').forEach(b => { if (b.dataset.aba === a) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  ['hoje', 'evolucao', 'mes', 'perfil'].forEach(k => { $('#v-' + k).hidden = k !== a; });
  renderAba();
  window.scrollTo(0, 0);
}

/* retrato dos dados que a aba mostra: se nada disso mudou, não precisa redesenhar (os timers da dupla também disparam aviso) */
let chave = '';
const chaveDados = () => [TA.st.modo, TA.st.podeEscrever, TA.store.pendentes().length, JSON.stringify(TA.data.treinos.map(t => [t.id, t.fim])), JSON.stringify(TA.data.perfis)].join('|');

function renderAba() {
  chave = chaveDados();
  const a = TA.s.aba;
  if (a === 'hoje') TA.treino.render();
  else if (a === 'evolucao') TA.telas.evolucao($('#v-evolucao'));
  else if (a === 'mes') TA.telas.mes($('#v-mes'));
  else TA.telas.perfil($('#v-perfil'));
}

document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => abrirAba(b.dataset.aba));
$('#b-trocar').onclick = sair;

/* dados mudaram (outro aparelho salvou, conexão voltou…) */
let pendente = false;
const editando = a => { const el = document.activeElement || document.body; return el.closest('#v-' + a) && /INPUT|SELECT/.test(el.tagName); };
const refazer = () => { const y = window.scrollY; renderAba(); window.scrollTo(0, y); };
TA.onData(() => {
  TA.atualizarSprite();
  if (!TA.s.perfil) { renderPerfis(); return; }
  renderTopo();
  const a = TA.s.aba;
  if (a === 'hoje') { TA.treino.aoMudarDados(); return; }
  if (chaveDados() === chave) return;
  if (editando(a)) { pendente = true; return; }
  refazer();
});
document.addEventListener('focusout', () => { if (pendente) setTimeout(() => { if (pendente && !editando(TA.s.aba)) { pendente = false; if (TA.s.perfil) refazer(); } }, 60); });

TA.app = { entrar, sair, abrirAba, renderPerfis };
TA.atualizarSprite();
renderPerfis();
TA.store.init();
}
