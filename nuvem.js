/* Nuvem da dupla: liga os celulares pelo Firebase Realtime Database só com fetch e EventSource (sem SDK e sem login).
   O código digitado vira uma chave longa. As regras do banco aceitam só a primeira chave registrada (a "trava")
   e só abrem a pasta dela; por isso o endereço do banco pode ficar público.
   abrir() devolve a mesma interface de db que o store.js usa no claude.ai. */
{
const TA = window.TA;
const BANCO = 'https://treino-da-dupla-default-rtdb.firebaseio.com';

/* ---------- código ---------- */
const limpar = c => String(c || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');
const ALFA = 'abcdefghjkmnpqrstuvwxyz23456789';                  // sem i, l, o, 0 e 1, que se confundem
async function derivar(codigo) {
  const t = new TextEncoder(), k = await crypto.subtle.importKey('raw', t.encode(limpar(codigo)), 'PBKDF2', false, ['deriveBits']);
  const b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: t.encode('treino-da-dupla'), iterations: 150000 }, k, 256);
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
const pedir = (url, op = {}) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 12000); return fetch(url, Object.assign({ signal: c.signal, cache: 'no-store' }, op)).finally(() => clearTimeout(t)); };

TA.nuvem = {
  disponivel: () => !!BANCO && !TA.noClaude && !!(window.crypto && crypto.subtle) && 'EventSource' in window,
  salvo: () => TA.ls.get('ta.codigo', null),
  gerar() { const n = crypto.getRandomValues(new Uint32Array(8)), s = [...n].map(x => ALFA[x % ALFA.length]).join(''); return s.slice(0, 4) + '-' + s.slice(4); },
  /* 'ok', 'curto', 'errado' ou 'semrede' */
  async entrar(codigo) {
    if (limpar(codigo).length < 8) return 'curto';
    try {
      const chave = await derivar(codigo);
      await pedir(BANCO + '/trava.json?print=silent', { method: 'PUT', body: JSON.stringify(chave) });   // só o primeiro celular consegue; nos outros o banco recusa e tudo bem
      const r = await pedir(BANCO + '/dupla/' + chave + '/dupla.json?shallow=true');
      if (r.status === 401 || r.status === 403) return 'errado';
      if (!r.ok) return 'semrede';
      TA.ls.set('ta.codigo', { codigo: String(codigo).trim().toLowerCase(), chave });
      return 'ok';
    } catch (e) { return 'semrede'; }
  },
  abrirSalva() { const s = TA.nuvem.salvo(); return TA.nuvem.disponivel() && s && /^[0-9a-f]{64}$/.test(s.chave) ? abrir(s.chave) : null; }
};

/* ---------- conexão ---------- */
function abrir(chave) {
  const raiz = BANCO + '/dupla/' + chave, voo = new Map(), ouv = [], con = [];
  let arv = null, es = null, visto = 0, ligado = null, seq = 0, tentativa = 0, espera = 0, fechado = false;
  const partes = c => c.split('/').filter(Boolean);
  const pegar = c => partes(c).reduce((n, p) => n && typeof n === 'object' ? n[p] : undefined, arv);
  const por = (c, v) => {
    const ps = partes(c); if (!ps.length) { arv = v && typeof v === 'object' ? v : {}; return; }
    let n = arv || (arv = {}); for (const p of ps.slice(0, -1)) n = n[p] && typeof n[p] === 'object' ? n[p] : (n[p] = {});
    const u = ps[ps.length - 1]; if (v === null || v === undefined) delete n[u]; else n[u] = v;
  };
  const aplicar = (m, c, v) => { if (m === 'PATCH') for (const k in v) por(c + '/' + k, v[k]); else por(c, m === 'DELETE' ? null : v); };

  const meta = { fromCache: false, hasPendingWrites: false };
  const foto = (id, v) => ({ id, exists: v !== undefined && v !== null, data: () => v, metadata: meta });
  const retrato = o => { if (o.doc) return foto(partes(o.c).pop(), pegar(o.c)); const x = pegar(o.c) || {}, docs = Object.keys(x).map(id => foto(id, x[id])); return { docs, size: docs.length, empty: !docs.length, metadata: meta }; };
  const toca = (a, b) => { const x = partes(a), y = partes(b); return x.slice(0, y.length).every((p, i) => p === y[i]); };   // um caminho contém o outro
  const avisar = c => { if (arv) ouv.forEach(o => { if (toca(c, o.c)) o.f(retrato(o)); }); };
  const conexao = v => { if (v !== ligado) { ligado = v; con.forEach(f => f(v)); } };

  async function mandar(m, c, v) {
    const n = ++seq; voo.set(c, { n, m, v });
    if (arv) { aplicar(m, c, v); avisar(c); }
    try {
      const r = await pedir(raiz + '/' + c + '.json?print=silent', { method: m, body: m === 'DELETE' ? undefined : JSON.stringify(v) });
      if (r.status === 401 || r.status === 403) throw { code: 'invalid_argument' };
      if (!r.ok) throw { code: 'unavailable' };
    } catch (e) { throw e && typeof e.code === 'string' ? e : { code: 'unavailable' }; }
    finally { if ((voo.get(c) || {}).n === n) voo.delete(c); }
  }

  function receber(e, mescla) {
    visto = Date.now(); tentativa = 0;
    let d; try { d = JSON.parse(e.data); } catch (x) { return; }
    if (!d) return;
    aplicar(mescla ? 'PATCH' : 'PUT', d.path, d.data);
    voo.forEach((w, c) => aplicar(w.m, c, w.v));                 // o que ainda está subindo vale mais que o que chegou
    avisar(d.path); conexao(true);
  }
  function ligar() {
    if (fechado) return;
    clearTimeout(espera); if (es) es.close();
    visto = Date.now();
    const eu = es = new EventSource(raiz + '.json');
    eu.addEventListener('put', e => receber(e, false));
    eu.addEventListener('patch', e => receber(e, true));
    eu.addEventListener('keep-alive', () => { visto = Date.now(); });
    eu.addEventListener('cancel', () => { eu.close(); conexao(false); });
    eu.onerror = () => { if (eu !== es) return; conexao(false); if (eu.readyState === 2) { clearTimeout(espera); espera = setTimeout(ligar, Math.min(60000, 2000 * 2 ** tentativa++)); } };
  }
  /* o iPhone corta a conexão quando o app vai para o fundo: religa ao voltar, ou se o banco ficar mudo */
  const conferir = () => { if (!document.hidden && (!es || es.readyState === 2 || Date.now() - visto > 45000)) ligar(); };
  document.addEventListener('visibilitychange', conferir);
  window.addEventListener('online', ligar);
  window.addEventListener('offline', () => conexao(false));
  const relogio = setInterval(conferir, 15000);
  ligar();

  const ouvir = o => { ouv.push(o); if (arv) o.f(retrato(o)); };
  const doc = c => ({ set: v => mandar('PUT', c, v), update: v => mandar('PATCH', c, v), delete: () => mandar('DELETE', c), onSnapshot: f => ouvir({ c, f, doc: true }) });
  return {
    doc, collection: c => ({ doc: id => doc(c + '/' + id), onSnapshot: f => ouvir({ c, f }) }),
    conexao: f => { con.push(f); if (ligado !== null) f(ligado); },
    fechar() { fechado = true; clearInterval(relogio); clearTimeout(espera); if (es) es.close(); }
  };
}

/* ---------- telas: cartão, janela do código e trecho do Perfil ---------- */
const $ = s => document.querySelector(s);
const ELO = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 6 .400l2.600-2.600a4 4 0 0 0-5.700-5.700L11.500 7.500M14 10a4 4 0 0 0-6-.400l-2.600 2.600a4 4 0 0 0 5.700 5.700l1.400-1.400"/></svg>';
const ERROS = { curto: 'Use pelo menos 8 letras ou números.', errado: 'Este código é diferente do que o primeiro celular usou. Confira com o parceiro.', semrede: 'Não consegui falar com a nuvem. Veja a internet e tente de novo.' };

TA.ligacao = {
  cartao() {
    if (!TA.nuvem.disponivel() || TA.nuvem.salvo()) return '';
    return '<div class="card convite" style="grid-template-columns:48px minmax(0,1fr)"><span class="ico">' + ELO + '</span><div><b>Ligue os dois celulares</b><p class="p13">Ranking, timers e evolução passam a aparecer para vocês dois.</p><button class="btn sm" data-ligar>Ligar agora</button></div></div>';
  },
  perfil() {
    const s = TA.nuvem.salvo();
    if (TA.nuvem.disponivel() && s) return '<div class="row entre" style="margin-top:14px"><span><small>Código da dupla</small><b id="cod-ver" style="display:block;font-size:18px">••••-••••</b></span><button class="btn sm alt" id="cod-mostra">Mostrar</button></div><button class="btn sm alt" id="cod-envia" style="margin-top:12px">Enviar convite ao parceiro</button>';
    return '<div class="row" style="flex-wrap:wrap;margin-top:14px">' + (TA.nuvem.disponivel() ? '<button class="btn sm" data-ligar>Ligar os dois celulares</button>' : '') + '<button class="btn sm alt" id="link">Enviar o app</button></div>';
  },
  ligar() {
    document.querySelectorAll('[data-ligar]').forEach(b => b.onclick = TA.ligacao.abrir);
    const s = TA.nuvem.salvo(), lk = $('#link'), m = $('#cod-mostra'), e = $('#cod-envia'), d = $('#desligar');
    if (lk) lk.onclick = TA.enviarLink;
    if (m) m.onclick = () => { const v = m.textContent === 'Mostrar'; $('#cod-ver').textContent = v ? s.codigo : '••••-••••'; m.textContent = v ? 'Esconder' : 'Mostrar'; };
    if (e) e.onclick = () => TA.ligacao.convidar(s.codigo);
    if (d) d.onclick = () => TA.sheet('<h2>Desligar este celular?</h2><p>Ele fica com uma cópia dos treinos e para de receber os do parceiro. Nada é apagado da nuvem, e dá para ligar de novo com o mesmo código.</p><div class="stack" style="margin-top:22px"><button class="btn" id="de-ok">Desligar</button><button class="btn alt" id="de-no">Cancelar</button></div>', el => {
      el.querySelector('#de-no').onclick = TA.fecharSheet;
      el.querySelector('#de-ok').onclick = () => { TA.fecharSheet(); TA.store.sairDaDupla(); TA.toast('Este celular foi desligado da nuvem'); };
    });
  },
  abrir() {
    TA.sheet('<h2>Ligar os dois celulares</h2><p>Digite o mesmo código nos dois. O primeiro celular escolhe, e só quem tem o código vê os treinos.</p><div class="campo"><input id="cod" placeholder="Código" aria-label="Código da dupla" autocapitalize="none" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="40"><button class="btn sm alt" id="cod-novo">Gerar</button></div><p class="p13 cod-msg" id="cod-msg" role="status">Se o parceiro já criou um, digite o dele. Senão, toque em Gerar.</p><button class="btn" id="cod-ok">Ligar</button><button class="btn txt" id="cod-no" style="margin-top:6px">Agora não</button>', el => {
      const i = el.querySelector('#cod'), msg = el.querySelector('#cod-msg'), ok = el.querySelector('#cod-ok');
      el.querySelector('#cod-no').onclick = TA.fecharSheet;
      el.querySelector('#cod-novo').onclick = () => { i.value = TA.nuvem.gerar(); msg.className = 'p13 cod-msg'; msg.textContent = 'Código novo. Depois de ligar, mande para o parceiro.'; };
      const ir = async () => {
        ok.disabled = true; ok.textContent = 'Ligando…';
        const r = await TA.nuvem.entrar(i.value);
        ok.disabled = false; ok.textContent = 'Ligar';
        if (r !== 'ok') { msg.className = 'p13 cod-msg erro'; msg.textContent = ERROS[r]; return; }
        TA.store.entrarNaDupla(); TA.ligacao.pronto();
      };
      ok.onclick = ir; i.onkeydown = e => { if (e.key === 'Enter') ir(); };
    });
  },
  pronto() {
    const c = TA.nuvem.salvo().codigo;
    TA.sheet('<h2>Este celular está ligado</h2><p>Agora é usar o mesmo código no celular do parceiro.</p><b class="codigo">' + TA.esc(c) + '</b><button class="btn" id="pr-env">Enviar convite ao parceiro</button><button class="btn txt" id="pr-ok" style="margin-top:6px">Pronto</button>', el => {
      el.querySelector('#pr-env').onclick = () => TA.ligacao.convidar(c);
      el.querySelector('#pr-ok').onclick = TA.fecharSheet;
    });
  },
  async convidar(c) {
    const url = location.origin + location.pathname.replace(/index\.html$/, '');
    const text = 'Nosso app de treino: ' + url + '\n\n1. Abra no Safari e toque em Compartilhar, Adicionar à Tela de Início.\n2. Abra pelo ícone e toque em Ligar agora.\n3. Digite o código: ' + c;
    try { if (navigator.share) { await navigator.share({ text }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text); TA.toast('Convite copiado'); } catch (e) { TA.toast('Código: ' + c); }
  }
};
}