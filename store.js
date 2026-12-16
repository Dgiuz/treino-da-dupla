/* Armazenamento. O resto do app não sabe onde os dados moram:
   - no claude.ai: banco do artifact (window.claude.use('db'));
   - no site, com o código da dupla: TA.nuvem (Firebase);
   - no site, sem código: só neste aparelho (localStorage).
   O que não conseguiu subir fica em filas no aparelho e sobe quando a conexão volta. */
{
const TA = window.TA;

TA.ls = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} }
};

TA.data = { treinos: [], perfis: {}, dupla: {} };
TA.st = { modo: 'conectando', podeEscrever: true, perfisOk: false, treinosOk: false };

const ouvintes = [];
TA.onData = fn => ouvintes.push(fn);
let agendado = 0;
const emitir = () => { if (agendado) return; agendado = setTimeout(() => { agendado = 0; ouvintes.forEach(f => { try { f(); } catch (e) { console.error(e); } }); }, 0); };
TA.emitir = emitir;

let db = null, enviando = false, servidor = { treinos: [], perfis: {} };
const emVoo = new Set();                                        // treinos sendo gravados agora
const duplaPend = {};                                           // timers que não subiram
const cadeia = {};
const fila = (k, fn) => (cadeia[k] = (cadeia[k] || Promise.resolve()).then(fn, fn));
const comTempo = (p, ms = 15000) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej({ code: 'timeout' }), ms))]);

function marcarErro(e) {
  if (e && e.code === 'invalid_argument') { TA.st.podeEscrever = false; emitir(); }
  if (e && (e.code === 'revoked' || e.code === 'not_granted')) { TA.st.modo = 'offline'; emitir(); }
}

/* ---------- filas no aparelho ---------- */
const pend = () => TA.ls.get('ta.pendentes', []), apagados = () => TA.ls.get('ta.apagados', []), perfPend = () => TA.ls.get('ta.perfisPend', {});
const tirar = (k, id) => TA.ls.set(k, TA.ls.get(k, []).filter(x => (x && x.id || x) !== id));
const somarPesos = (a, b) => { const m = new Map((Array.isArray(b) ? b : []).concat(Array.isArray(a) ? a : []).map(p => [p.d, p])); return [...m.values()].sort((x, y) => x.d < y.d ? -1 : 1).slice(-120); };
/* completar = perfil que veio de um aparelho sem nuvem: o da nuvem manda, e os pesos se somam */
const juntarPerfil = (nuvem, f) => !f.completar || !nuvem ? f.dados : Object.assign({}, nuvem, { pesos: somarPesos(nuvem.pesos, f.dados.pesos) });

/* o que aparece na tela = servidor + o que ainda vai subir */
const visaoTreinos = docs => { const ap = new Set(apagados()), m = new Map(docs.filter(t => !ap.has(t.id)).map(t => [t.id, t])); pend().forEach(t => { if (!m.has(t.id)) m.set(t.id, t); }); return [...m.values()]; };
const visaoPerfis = p => { const r = Object.assign({}, p), f = perfPend(); for (const id in f) r[id] = juntarPerfil(p[id], f[id]); return r; };

function salvarCache() {
  const recentes = TA.data.treinos.slice().sort((a, b) => (b.inicio || 0) - (a.inicio || 0)).slice(0, 500);
  TA.ls.set('ta.cache', { treinos: recentes, perfis: TA.data.perfis });
}
function carregarLocal() {
  TA.st.modo = 'local'; TA.st.podeEscrever = TA.st.perfisOk = TA.st.treinosOk = true;
  TA.data = { treinos: TA.ls.get('ta.treinos', []), perfis: TA.ls.get('ta.perfis', {}), dupla: TA.ls.get('ta.dupla', {}) };
  emitir();
}

/* ---------- conexão ---------- */
function conectar(ns) {
  db = ns;
  const meu = f => x => { if (db === ns) f(x); };              // ignora avisos de uma conexão já trocada
  const c = TA.ls.get('ta.cache', null) || {};
  servidor = { treinos: c.treinos || [], perfis: c.perfis || {} };
  TA.data = { treinos: visaoTreinos(servidor.treinos), perfis: visaoPerfis(servidor.perfis), dupla: {} };
  Object.assign(TA.st, { modo: 'conectando', podeEscrever: true, perfisOk: false, treinosOk: false }); emitir();
  const limite = setTimeout(meu(() => { if (!TA.st.treinosOk) { TA.st.modo = 'offline'; emitir(); } }), 10000);

  ns.collection('treinos').onSnapshot(meu(snap => {
    servidor.treinos = snap.docs.map(d => Object.assign({}, d.data(), { id: d.id }));
    TA.data.treinos = visaoTreinos(servidor.treinos);
    if (!snap.metadata.fromCache) { TA.st.treinosOk = true; TA.st.modo = 'nuvem'; clearTimeout(limite); }
    salvarCache(); emitir(); TA.store.enviarPendentes();
  }), meu(e => { clearTimeout(limite); TA.st.modo = 'offline'; marcarErro(e); emitir(); }));

  ns.collection('perfis').onSnapshot(meu(snap => {
    servidor.perfis = {}; snap.docs.forEach(d => { servidor.perfis[d.id] = d.data(); });
    TA.data.perfis = visaoPerfis(servidor.perfis);
    if (!snap.metadata.fromCache) TA.st.perfisOk = true;
    salvarCache(); emitir(); TA.store.enviarPendentes();
  }), meu(marcarErro));

  ns.doc('dupla/agora').onSnapshot(meu(snap => {
    TA.data.dupla = Object.assign({}, snap.exists ? JSON.parse(JSON.stringify(snap.data())) : {}, duplaPend);
    emitir();
  }), meu(marcarErro));

  if (ns.conexao) ns.conexao(meu(v => {
    if (v) { clearTimeout(limite); TA.st.modo = 'nuvem'; for (const id in duplaPend) Date.now() - duplaPend[id].ini < 30 * 60000 ? TA.store.salvarDupla(id, duplaPend[id]) : delete duplaPend[id]; TA.store.enviarPendentes(); }
    else if (TA.st.modo === 'nuvem') TA.st.modo = 'offline';
    emitir();
  }));
}
window.addEventListener('online', () => TA.store.enviarPendentes());

TA.store = {
  async init() {
    let ns = null;
    if (TA.noClaude) { emitir(); try { ns = await window.claude.use('db'); } catch (e) { ns = null; } } else ns = TA.nuvem.abrirSalva();
    ns ? conectar(ns) : carregarLocal();
  },

  nuvem() { return !!db; },
  pendentes: pend,

  /* este celular acabou de entrar na dupla: o que estava só nele vai para a fila de subida */
  entrarNaDupla() {
    const ts = TA.ls.get('ta.treinos', []), ps = TA.ls.get('ta.perfis', {}), tem = new Set(pend().map(t => t.id));
    if (ts.length) TA.ls.set('ta.pendentes', pend().concat(ts.filter(t => !tem.has(t.id))));
    const f = perfPend(); for (const id in ps) f[id] = { dados: ps[id], completar: true }; TA.ls.set('ta.perfisPend', f);
    TA.ls.set('ta.antes', { treinos: ts, perfis: ps });          // guarda uma cópia de como estava
    ['ta.treinos', 'ta.perfis', 'ta.dupla', 'ta.cache'].forEach(TA.ls.del);
    conectar(TA.nuvem.abrirSalva());
  },
  /* volta a guardar só neste aparelho, levando uma cópia do que está na tela */
  sairDaDupla() {
    if (db && db.fechar) db.fechar(); db = null;
    TA.ls.set('ta.treinos', TA.data.treinos); TA.ls.set('ta.perfis', TA.data.perfis);
    ['ta.codigo', 'ta.cache', 'ta.pendentes', 'ta.apagados', 'ta.perfisPend', 'ta.dupla'].forEach(TA.ls.del);
    carregarLocal();
  },

  async salvarTreino(t) {
    if (!db) {
      const l = TA.ls.get('ta.treinos', []).filter(x => x.id !== t.id); l.push(t);
      TA.ls.set('ta.treinos', l); TA.data.treinos = l; emitir(); return 'local';
    }
    // fica na fila até o banco confirmar (academia costuma ter sinal ruim)
    TA.ls.set('ta.pendentes', pend().filter(x => x.id !== t.id).concat([t]));
    emVoo.add(t.id);
    if (!TA.data.treinos.some(x => x.id === t.id)) { TA.data.treinos = TA.data.treinos.concat([t]); emitir(); }
    try { await fila('t:' + t.id, () => comTempo(db.collection('treinos').doc(t.id).set(t))); tirar('ta.pendentes', t.id); return 'nuvem'; }
    catch (e) { marcarErro(e); return e && e.code === 'invalid_argument' ? 'negado' : 'pendente'; }
    finally { emVoo.delete(t.id); }
  },

  /* esvazia as filas: treinos novos, apagados e perfis */
  async enviarPendentes() {
    if (!db || enviando || !TA.st.treinosOk || !TA.st.perfisOk) return;
    const ts = pend().filter(t => !emVoo.has(t.id)), ap = apagados(), pf = perfPend();
    if (!ts.length && !ap.length && !Object.keys(pf).length) return;
    enviando = true;
    try {
      for (const t of ts) { await comTempo(db.collection('treinos').doc(t.id).set(t)); tirar('ta.pendentes', t.id); }
      for (const id of ap) { await comTempo(db.collection('treinos').doc(id).delete()); tirar('ta.apagados', id); }
      for (const id in pf) { await comTempo(db.doc('perfis/' + id).set(juntarPerfil(servidor.perfis[id], pf[id]))); soltarPerfil(id, pf[id]); }
    } catch (e) { marcarErro(e); }
    enviando = false; emitir();
  },

  async apagarTreino(id) {
    TA.data.treinos = TA.data.treinos.filter(x => x.id !== id); tirar('ta.pendentes', id); emitir();
    if (!db) { TA.ls.set('ta.treinos', TA.data.treinos); return true; }
    TA.ls.set('ta.apagados', apagados().filter(x => x !== id).concat([id])); salvarCache();
    try { await fila('t:' + id, () => comTempo(db.collection('treinos').doc(id).delete())); tirar('ta.apagados', id); return true; }
    catch (e) { marcarErro(e); if (e && e.code === 'invalid_argument') { tirar('ta.apagados', id); return false; } return true; }
  },

  async salvarPerfil(id, patch) {
    if (db && !TA.st.perfisOk && !TA.ls.get('ta.cache', null)) throw { code: 'carregando' };
    const novo = Object.assign({}, TA.data.perfis[id] || {}, patch);
    TA.data.perfis = Object.assign({}, TA.data.perfis, { [id]: novo }); emitir();
    if (!db) { TA.ls.set('ta.perfis', TA.data.perfis); return; }
    const f = perfPend(), item = f[id] = { dados: novo }; TA.ls.set('ta.perfisPend', f); salvarCache();
    try { await fila('p:' + id, () => comTempo(db.doc('perfis/' + id).set(novo))); soltarPerfil(id, item); }
    catch (e) { marcarErro(e); if (e && e.code === 'invalid_argument') { soltarPerfil(id, item); throw e; } }   // sem sinal: sobe depois
  },

  /* estado dos timers da dupla: um campo por atleta, mesclado (não apaga o do parceiro) */
  salvarDupla(id, est) {
    TA.data.dupla = Object.assign({}, TA.data.dupla, { [id]: est }); emitir();
    if (!db) { TA.ls.set('ta.dupla', TA.data.dupla); return; }
    const ref = db.doc('dupla/agora'); duplaPend[id] = est;
    const subiu = () => { if (duplaPend[id] === est) delete duplaPend[id]; };
    fila('dupla', async () => {
      if (duplaPend[id] !== est) return;                         // já há um estado mais novo na fila
      try { await comTempo(ref.update({ [id]: est }), 10000); subiu(); }
      catch (e) {
        if (e && e.code === 'invalid_argument') { try { await comTempo(ref.set(Object.assign({}, TA.data.dupla)), 10000); } catch (e2) { marcarErro(e2); } subiu(); }
        else if (!db || !db.conexao) subiu();                    // esse banco reenvia sozinho
      }
    });
  }
};
/* tira da fila só se ninguém mudou o perfil enquanto subia */
function soltarPerfil(id, enviado) { const f = perfPend(); if (JSON.stringify(f[id]) === JSON.stringify(enviado)) { delete f[id]; TA.ls.set('ta.perfisPend', f); } }
/* perfil completo = padrão + o que foi salvo; cor ou personagem fora das opções atuais cai no padrão */
TA.perfil = id => {
  const base = TA.PERFIS.find(p => p.id === id) || TA.PERFIS[0];
  const s = TA.data.perfis[id] || {};
  const cor = typeof s.cor === 'string' && Object.prototype.hasOwnProperty.call(TA.CORES, s.cor) ? s.cor : base.cor;
  const foto = typeof s.foto === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s.foto) ? s.foto : '';
  return { id: base.id, nome: base.nome, cor, av: TA.avatarValido(s.avatar, base.av), foto, pesos: Array.isArray(s.pesos) ? s.pesos : [] };
};

/* cada personagem é desenhado uma vez no #sprite e reaproveitado com <use> */
let chaveSprite = '';
TA.atualizarSprite = () => {
  const ps = TA.PERFIS.map(p => TA.perfil(p.id)), k = JSON.stringify(ps.map(p => [p.av, p.cor]));
  if (k === chaveSprite) return;
  chaveSprite = k;
  document.querySelector('#sprite').innerHTML = ps.map(p => TA.busto(p.av, p.cor).replace(/^<svg[^>]*>/, '<symbol id="av-' + p.id + '" viewBox="0 0 200 200">').replace(/<\/svg>$/, '</symbol>')).join('');
};
TA.avatar = id => {
  const p = TA.perfil(id);
  return '<span class="av">' + (p.foto ? '<img alt="" src="' + p.foto + '">' : '<svg viewBox="0 0 200 200" aria-hidden="true"><use href="#av-' + p.id + '"/></svg>') + '</span>';
};
/* retrato grande dos cartões */
TA.retrato = (id, caixa) => { const p = TA.perfil(id); return p.foto ? '<img alt="" src="' + p.foto + '">' : TA.busto(p.av, p.cor, caixa || '8 -8 184 244'); };

/* texto legível sobre uma cor da paleta */
const lum = h => { const f = i => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }; return .2126 * f(1) + .7152 * f(3) + .0722 * f(5); };
TA.sobre = cor => lum(cor) > .2 ? '#14152e' : '#ffffff';
TA.treinosDe = id => TA.data.treinos.filter(t => t.perfil === id).sort((a, b) => (a.inicio || 0) - (b.inicio || 0));
}
