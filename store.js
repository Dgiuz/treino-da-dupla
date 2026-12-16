/* Armazenamento: banco compartilhado do artifact (db) com reserva local quando não houver conexão. */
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

let db = null;
const emVoo = new Set();                                        // treinos sendo gravados agora
const filas = {};
const fila = (k, fn) => (filas[k] = (filas[k] || Promise.resolve()).then(fn, fn));
const comTempo = (p, ms = 15000) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej({ code: 'timeout' }), ms))]);

function marcarErro(e) {
  if (e && e.code === 'invalid_argument') { TA.st.podeEscrever = false; emitir(); }
  if (e && (e.code === 'revoked' || e.code === 'not_granted')) { TA.st.modo = 'offline'; emitir(); }
}

/* ---------- modo local ---------- */
function carregarLocal() {
  TA.data.treinos = TA.ls.get('ta.treinos', []);
  TA.data.perfis = TA.ls.get('ta.perfis', {});
  TA.data.dupla = TA.ls.get('ta.dupla', {});
  TA.st.perfisOk = TA.st.treinosOk = true;
}

/* ---------- conexão ---------- */
TA.store = {
  async init() {
    // mostra o último estado conhecido enquanto conecta
    const cache = TA.ls.get('ta.cache', null);
    if (cache) { TA.data.treinos = cache.treinos || []; TA.data.perfis = cache.perfis || {}; }
    emitir();
    let ns = null;
    try { ns = window.claude && window.claude.use ? await window.claude.use('db') : null; } catch (e) { ns = null; }
    if (!ns) { TA.st.modo = 'local'; carregarLocal(); emitir(); return; }
    db = ns;
    TA.st.modo = 'conectando'; emitir();
    const limite = setTimeout(() => { if (!TA.st.treinosOk) { TA.st.modo = 'offline'; emitir(); } }, 10000);

    db.collection('treinos').onSnapshot(snap => {
      TA.data.treinos = snap.docs.map(d => Object.assign({}, d.data(), { id: d.id }));
      if (!snap.metadata.fromCache) { TA.st.treinosOk = true; TA.st.modo = 'nuvem'; clearTimeout(limite); TA.store.enviarPendentes(); }
      salvarCache(); emitir();
    }, e => { clearTimeout(limite); TA.st.modo = 'offline'; marcarErro(e); emitir(); });

    db.collection('perfis').onSnapshot(snap => {
      const p = {}; snap.docs.forEach(d => { p[d.id] = d.data(); });
      TA.data.perfis = p;
      if (!snap.metadata.fromCache) TA.st.perfisOk = true;
      salvarCache(); emitir();
    }, e => { marcarErro(e); });

    db.doc('dupla/agora').onSnapshot(snap => {
      TA.data.dupla = snap.exists ? JSON.parse(JSON.stringify(snap.data())) : {};
      emitir();
    }, e => { marcarErro(e); });

    window.addEventListener('online', () => TA.store.enviarPendentes());
  },

  nuvem() { return !!db; },

  pendentes() { return TA.ls.get('ta.pendentes', []); },

  async salvarTreino(t) {
    if (!db) {
      const l = TA.ls.get('ta.treinos', []).filter(x => x.id !== t.id); l.push(t);
      TA.ls.set('ta.treinos', l); TA.data.treinos = l; emitir(); return 'local';
    }
    // guarda como pendente até o banco confirmar (academia costuma ter sinal ruim)
    const pend = TA.ls.get('ta.pendentes', []).filter(x => x.id !== t.id); pend.push(t); TA.ls.set('ta.pendentes', pend);
    emVoo.add(t.id);
    if (!TA.data.treinos.some(x => x.id === t.id)) { TA.data.treinos = TA.data.treinos.concat([t]); emitir(); }
    try {
      await fila('t:' + t.id, () => comTempo(db.collection('treinos').doc(t.id).set(t)));
      TA.ls.set('ta.pendentes', TA.ls.get('ta.pendentes', []).filter(x => x.id !== t.id));
      return 'nuvem';
    } catch (e) { marcarErro(e); return e && e.code === 'invalid_argument' ? 'negado' : 'pendente'; }
    finally { emVoo.delete(t.id); }
  },

  async enviarPendentes() {
    if (!db || TA.st.enviando) return;
    const pend = TA.ls.get('ta.pendentes', []).filter(t => !emVoo.has(t.id)); if (!pend.length) return;
    TA.st.enviando = true;
    for (const t of pend) {
      try { await comTempo(db.collection('treinos').doc(t.id).set(t)); TA.ls.set('ta.pendentes', TA.ls.get('ta.pendentes', []).filter(x => x.id !== t.id)); }
      catch (e) { marcarErro(e); break; }
    }
    TA.st.enviando = false; emitir();
  },

  async apagarTreino(id) {
    TA.data.treinos = TA.data.treinos.filter(x => x.id !== id);
    TA.ls.set('ta.pendentes', TA.ls.get('ta.pendentes', []).filter(x => x.id !== id));
    emitir();
    if (!db) { TA.ls.set('ta.treinos', TA.data.treinos); return true; }
    try { await fila('t:' + id, () => comTempo(db.collection('treinos').doc(id).delete())); return true; }
    catch (e) { marcarErro(e); return false; }
  },

  async salvarPerfil(id, patch) {
    if (db && !TA.st.perfisOk) throw { code: 'carregando' };
    const novo = Object.assign({}, TA.data.perfis[id] || {}, patch);
    TA.data.perfis = Object.assign({}, TA.data.perfis, { [id]: novo }); emitir();
    if (!db) { TA.ls.set('ta.perfis', TA.data.perfis); return; }
    try { await fila('p:' + id, () => comTempo(db.doc('perfis/' + id).set(novo))); }
    catch (e) { marcarErro(e); throw e; }
  },

  /* estado dos timers da dupla: um campo por atleta, mesclado (não apaga o do parceiro) */
  salvarDupla(id, est) {
    TA.data.dupla = Object.assign({}, TA.data.dupla, { [id]: est }); emitir();
    if (!db) { TA.ls.set('ta.dupla', TA.data.dupla); return; }
    const ref = db.doc('dupla/agora');
    fila('dupla', async () => {
      try { await comTempo(ref.update({ [id]: est }), 10000); }
      catch (e) {
        if (e && e.code === 'invalid_argument') { try { await comTempo(ref.set(Object.assign({}, TA.data.dupla)), 10000); } catch (e2) { marcarErro(e2); } }
      }
    });
  }
};

function salvarCache() {
  const recentes = TA.data.treinos.slice().sort((a, b) => (b.inicio || 0) - (a.inicio || 0)).slice(0, 120);
  TA.ls.set('ta.cache', { treinos: recentes, perfis: TA.data.perfis });
}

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
