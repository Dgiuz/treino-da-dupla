/* Timers: descanso inteligente, timers da dupla, som, voz, tela ligada e janelas (sheet/toast). */
{
const TA = window.TA;
const $ = s => document.querySelector(s);

TA.cfg = Object.assign({ som: true, voz: true }, TA.ls.get('ta.cfg', {}));
TA.salvarCfg = () => TA.ls.set('ta.cfg', TA.cfg);

/* ---------- som e voz ---------- */
let ctx = null;
TA.som = {
  ativar() {
    try {
      if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) ctx = new AC(); }
      if (ctx && ctx.state === 'suspended') ctx.resume();
    } catch (e) {}
    try { if (!TA.som.vozPronta && window.speechSynthesis) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); TA.som.vozPronta = true; } } catch (e) {}
  },
  bip(freq = 880, dur = .16, vezes = 1) {
    if (!TA.cfg.som || !ctx) return;
    try {
      for (let i = 0; i < vezes; i++) {
        const t0 = ctx.currentTime + i * (dur + .09);
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'triangle'; o.frequency.value = freq;
        g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(.5, t0 + .01); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
        o.connect(g); g.connect(ctx.destination); o.start(t0); o.stop(t0 + dur + .02);
      }
    } catch (e) {}
  },
  falar(txt) {
    if (!TA.cfg.voz || !window.speechSynthesis) return;
    try { const u = new SpeechSynthesisUtterance(txt); u.lang = 'pt-BR'; u.rate = 1.05; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {}
  }
};
document.addEventListener('pointerdown', () => TA.som.ativar(), { capture: true });

/* ---------- tela ligada ---------- */
let trava = null;
TA.tela = {
  async ligar() { try { if (navigator.wakeLock && !trava) { trava = await navigator.wakeLock.request('screen'); trava.addEventListener('release', () => { trava = null; }); } } catch (e) { trava = null; } },
  soltar() { try { trava && trava.release(); } catch (e) {} trava = null; }
};
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && TA.s && TA.s.sessao) TA.tela.ligar(); });

/* ---------- janelas ---------- */
let toastT = 0;
TA.toast = msg => { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); };
TA.sheet = (html, bind) => {
  const s = $('#sheet');
  s.innerHTML = '<div class="in" role="dialog" aria-modal="true" tabindex="-1">' + html + '</div>';
  s.hidden = false;
  document.documentElement.style.overflow = 'hidden';
  s.onclick = e => { if (e.target === s) TA.fecharSheet(); };
  bind && bind(s.firstElementChild);
  s.firstElementChild.focus({ preventScroll: true });
};
TA.fecharSheet = () => { const s = $('#sheet'); s.hidden = true; s.innerHTML = ''; document.documentElement.style.overflow = ''; };
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#sheet').hidden) TA.fecharSheet(); });

/* anel de progresso: pct de 0 a 100 */
TA.anel = (pct = 0) => '<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="16"/><circle cx="18" cy="18" r="16" pathLength="100" data-anel style="stroke-dashoffset:' + (100 - pct) + ';opacity:' + (pct > 0 ? 1 : 0) + '"/></svg>';
const girar = (el, pct) => { const c = el.querySelector('[data-anel]'); if (c) { c.style.strokeDashoffset = 100 - Math.max(0, Math.min(100, pct)); c.style.opacity = pct > 0 ? 1 : 0; } };
TA.girar = girar;

/* pergunta de cansaço depois da série → tempo de descanso */
TA.perguntarCansaco = (id, titulo, cb) => {
  TA.sheet('<h2>Como foi a série, ' + TA.esc(TA.perfil(id).nome) + '?</h2><p>' + TA.esc(titulo || 'O descanso começa agora.') + '</p><div class="cans">' +
    TA.CANSACO.map((c, i) => '<button data-s="' + c.s + '" data-c="' + c.id + '"><span class="med">' + [0, 1, 2].map(k => '<i' + (k <= i ? ' class="on"' : '') + '></i>').join('') + '</span><span><b>' + c.nome + '</b><small>' + c.desc + '</small></span><span class="num">' + TA.mmss(c.s) + '</span></button>').join('') +
    '<button class="btn txt" data-s="0" data-c="">Seguir sem descanso</button></div>', el => {
    el.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { TA.fecharSheet(); cb(+b.dataset.s, b.dataset.c); });
  });
};

/* ---------- estado dos timers ---------- */
const est = id => TA.data.dupla[id] || { fase: 'livre', ini: 0, fim: 0, dur: 0 };
TA.parceiro = id => TA.PERFIS.find(p => p.id !== id).id;

TA.timer = {
  descansar(id, seg) {
    const n = Date.now();
    if (seg > 0) TA.store.salvarDupla(id, { fase: 'descanso', ini: n, fim: n + seg * 1000, dur: seg });
    else TA.store.salvarDupla(id, { fase: 'livre', ini: n, fim: 0, dur: 0 });
    restFechado = false;
  },
  serie(id) { TA.store.salvarDupla(id, { fase: 'serie', ini: Date.now(), fim: 0, dur: 0 }); },
  ajustar(id, d) { const e = est(id); if (e.fase !== 'descanso') return; const fim = Math.max(Date.now(), e.fim + d * 1000); TA.store.salvarDupla(id, Object.assign({}, e, { fim, dur: Math.max(1, Math.round((fim - e.ini) / 1000)) })); },
  pular(id) { const e = est(id); if (e.fase === 'descanso') TA.store.salvarDupla(id, Object.assign({}, e, { fim: Date.now() - 1 })); },
  /* quando um termina a série, o parceiro entra na máquina se já descansou */
  revezar(quemTerminou) {
    const p = TA.parceiro(quemTerminou), e = est(p);
    if (e.fase === 'livre' || (e.fase === 'descanso' && e.fim <= Date.now())) TA.timer.serie(p);
  },
  ver(id) {
    const e = est(id), n = Date.now();
    if (e.fase === 'serie') return { cls: 'serie', st: 'na série', t: TA.mmss((n - e.ini) / 1000), bt: 'Terminou a série', pct: 100 };
    if (e.fase === 'descanso') {
      const r = (e.fim - n) / 1000;
      if (r > 0) return { cls: 'desc', st: 'descansando', t: TA.mmss(r), bt: 'Começou a série', r, pct: 100 - r / (e.dur || 1) * 100 };
      return { cls: 'pronto', st: 'pronto, esperando', t: '+' + TA.mmss(-r), bt: 'Começou a série', r, pct: 100 };
    }
    return { cls: '', st: 'parado', t: '0:00', bt: 'Começou a série', pct: 0 };
  }
};

/* cartões da dupla: toque = começou / terminou a série */
const SELO = { play: '<svg viewBox="0 0 24 24"><path d="M9 6.500v11l8.500-5.500z"/></svg>', check: '<svg viewBox="0 0 24 24"><path d="M5.500 12.500l4 4 9-9"/></svg>' };
TA.painelDupla = () => TA.PERFIS.map(p => '<button class="dc" data-dc="' + p.id + '" data-dacao="' + p.id + '"><span class="anel">' + TA.anel() + TA.avatar(p.id) + '<span class="bd"></span></span><span><span class="nm">' + p.nome + '</span><span class="t num">0:00</span></span></button>').join('');

TA.acaoDupla = id => {
  const e = est(id);
  if (e.fase === 'serie') {
    if (id === TA.s.perfil && TA.treino && TA.treino.concluirProxima()) return;
    TA.perguntarCansaco(id, 'O descanso começa agora.', seg => { TA.timer.descansar(id, seg); TA.timer.revezar(id); });
  } else TA.timer.serie(id);
};

/* ---------- barra de descanso + relógio ---------- */
let restFechado = false;
const avisos = {};
const txt = (el, v) => { if (el && el.textContent !== v) el.textContent = v; };
function tick() {
  const n = Date.now();
  const sess = TA.s && TA.s.sessao;
  // cartões da dupla
  document.querySelectorAll('[data-dc]').forEach(c => {
    const id = c.dataset.dc, v = TA.timer.ver(id), cls = 'dc ' + v.cls;
    if (c.className !== cls) c.className = cls;
    txt(c.querySelector('.t'), v.t);
    girar(c, v.pct);
    const selo = v.cls === 'serie' ? 'check' : 'play', bd = c.querySelector('.bd');
    if (bd.dataset.k !== selo) { bd.dataset.k = selo; bd.innerHTML = SELO[selo]; c.setAttribute('aria-label', TA.perfil(id).nome + ', ' + v.st + '. Tocar: ' + v.bt.toLowerCase()); }
  });
  const prox = $('#prox');
  if (prox) {
    const vs = TA.PERFIS.map(p => Object.assign({ id: p.id, nome: p.nome }, TA.timer.ver(p.id)));
    const maq = vs.find(v => v.cls === 'serie'), f = vs.filter(v => v.cls !== 'serie' && v.r !== undefined).sort((a, b) => a.r - b.r)[0];
    const h = maq ? '<b>' + maq.nome + '</b> na máquina' + (f ? ', depois <b>' + f.nome + '</b>' + (f.r > 0 ? ' em ' + TA.mmss(f.r) : ', que já descansou') : '')
      : f ? (f.r > 0 ? 'Próxima série: <b>' + f.nome + '</b> em ' + TA.mmss(f.r) : 'Pode ir, <b>' + f.nome + '</b>') : 'Toque no cartão quando alguém começar a série';
    if (prox.dataset.h !== h) { prox.dataset.h = h; prox.innerHTML = h; }
  }
  // avisos sonoros: o meu sempre, o do parceiro só no modo dupla
  TA.PERFIS.forEach(p => {
    const e = est(p.id);
    if (e.fase !== 'descanso' || !sess) return;
    if (p.id !== TA.s.perfil && !sess.dupla) return;
    const r = (e.fim - n) / 1000, k = p.id + e.fim;
    if (r <= 10 && r > 9 && avisos[k] !== 10) { avisos[k] = 10; TA.som.bip(660, .12, 1); }
    if (r <= 0 && r > -5 && avisos[k] !== 0) { avisos[k] = 0; TA.som.bip(988, .18, 3); TA.som.falar(p.nome + ', bora! Próxima série.'); }
  });
  // barra do meu descanso
  const bar = $('#restbar');
  const me = TA.s && TA.s.perfil, e = me ? est(me) : null;
  if (!sess || !e || e.fase !== 'descanso' || restFechado || (n - e.fim) > 60000) { if (!bar.hidden) bar.hidden = true; }
  else {
    const r = (e.fim - n) / 1000, fim = r <= 0, k = fim + '|' + e.ini;
    if (bar.hidden || bar.dataset.k !== k) {
      bar.hidden = false; bar.dataset.k = k; bar.className = fim ? 'fim' : '';
      const depois = TA.esc(TA.treino ? TA.treino.proxTexto() : '');
      bar.innerHTML = fim
        ? '<span class="tx"><b class="t">Sua vez, ' + TA.esc(TA.perfil(me).nome) + '</b><small>' + (depois || 'Descanso terminado') + '</small></span><button class="ac" data-r="+30">+30 s</button><button class="ac" data-r="x" aria-label="Fechar">' + TA.ic('x') + '</button>'
        : '<span class="anel">' + TA.anel() + '</span><span class="tx"><span class="t num"></span><small>Descanso</small></span><button class="ac" data-r="-15" aria-label="Menos 15 segundos">−15</button><button class="ac" data-r="+15" aria-label="Mais 15 segundos">+15</button><button class="ac" data-r="p" aria-label="Pular o descanso">' + TA.ic('pular') + '</button>';
      bar.querySelectorAll('[data-r]').forEach(b => b.onclick = () => {
        const a = b.dataset.r;
        if (a === 'x') { restFechado = true; bar.hidden = true; }
        else if (a === 'p') TA.timer.pular(me);
        else if (a === '+30') TA.timer.descansar(me, 30);
        else TA.timer.ajustar(me, +a);
      });
    }
    if (!fim) { txt(bar.querySelector('.t'), TA.mmss(r)); girar(bar, 100 - r / (e.dur || 1) * 100); }
  }
  // relógio do treino e cardio
  if (sess) {
    txt($('#relogio'), TA.mmss((n - sess.inicio) / 1000));
    TA.treino && TA.treino.tickCardio(n);
  }
}
setInterval(tick, 250);
TA.tick = tick;
}
