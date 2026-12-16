/* Aplicativo instalável: uso sem internet, aviso de versão nova, convite para instalar e cópia de segurança. */
{
const TA = window.TA;
const $ = s => document.querySelector(s);
/* dentro do claude.ai não há service worker nem download; lá o banco é o do próprio artifact */
TA.noClaude = !!(window.claude && window.claude.use);
const instalado = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const iphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

if (!TA.noClaude && 'serviceWorker' in navigator && window.isSecureContext) {
  const tinha = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!tinha) return;
    if (TA.s && TA.s.perfil) TA.toast('Versão nova pronta. Ela abre na próxima vez'); else location.reload();
  });
  // pede para o navegador não apagar os dados quando faltar espaço
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {}); } catch (e) {}
}

/* ---------- convite para instalar (tela de perfis) ---------- */
let convite = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); convite = e; if (TA.s && !TA.s.perfil) TA.app.renderPerfis(); });
window.addEventListener('appinstalled', () => { convite = null; if (TA.s && !TA.s.perfil) TA.app.renderPerfis(); });
const COMPARTILHAR = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M8.500 7L12 3.500 15.500 7M8 10.500H6v9.500h12v-9.500h-2"/></svg>';

TA.convite = {
  html() {
    let dispensou = false; try { dispensou = localStorage.getItem('ta.instalar') === 'nao'; } catch (e) {}
    if (TA.noClaude || instalado() || dispensou || !(convite || iphone())) return '';
    return '<div class="card convite"><img src="icone-180.png" alt="" width="48" height="48"><div><b>Instale como aplicativo</b><p class="p13">' +
      (convite ? 'Abre em tela cheia e funciona sem internet.' : 'No Safari, toque em Compartilhar ' + COMPARTILHAR + ' e depois em <b>Adicionar à Tela de Início</b>.') + '</p>' +
      (convite ? '<button class="btn sm" id="ins-ok">Instalar</button>' : '') + '</div><button class="fechar" id="ins-x" aria-label="Dispensar">' + TA.ic('x') + '</button></div>';
  },
  ligar() {
    const x = $('#ins-x'), ok = $('#ins-ok');
    if (x) x.onclick = () => { try { localStorage.setItem('ta.instalar', 'nao'); } catch (e) {} TA.app.renderPerfis(); };
    if (ok) ok.onclick = async () => { const c = convite; convite = null; await c.prompt(); TA.app.renderPerfis(); };
  }
};

/* ---------- mandar o endereço para o parceiro ---------- */
TA.enviarLink = async () => {
  const url = location.origin + location.pathname.replace(/index\.html$/, '');
  try { if (navigator.share) { await navigator.share({ title: 'Treino da dupla', url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); TA.toast('Endereço copiado'); } catch (e) { TA.toast(url); }
};

/* ---------- cópia de segurança: um .json com os treinos e perfis deste aparelho ---------- */
TA.copia = {
  async salvar() {
    const dados = JSON.stringify({ app: 'treino-da-dupla', versao: 1, quando: new Date().toISOString(), treinos: TA.data.treinos, perfis: TA.data.perfis });
    const nome = 'treino-da-dupla-' + TA.hojeStr() + '.json';
    if (!TA.noClaude) {
      const arq = new File([dados], nome, { type: 'application/json' });
      try { if (navigator.canShare && navigator.canShare({ files: [arq] })) { await navigator.share({ files: [arq] }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(arq); a.download = nome; document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000); TA.toast('Cópia salva em Downloads'); return;
    }
    try { await navigator.clipboard.writeText(dados); TA.toast('Cópia na área de transferência'); } catch (e) { TA.toast('O navegador não deixou copiar'); }
  },
  /* aceita o arquivo completo ou só a lista de treinos; ignora o que não tiver o formato certo */
  ler(txt) {
    let d; try { d = JSON.parse(txt); } catch (e) { return null; }
    const lista = Array.isArray(d) ? d : d && Array.isArray(d.treinos) ? d.treinos : null; if (!lista) return null;
    const ok = t => t && typeof t.id === 'string' && /^[\w-]{1,64}$/.test(t.id) && TA.PERFIS.some(p => p.id === t.perfil) && (t.tipo === 'A' || t.tipo === 'B') && /^\d{4}-\d\d-\d\d$/.test(t.data) && Number.isFinite(t.inicio) && Array.isArray(t.itens) && t.itens.every(i => i && typeof i.ex === 'string' && Array.isArray(i.series));
    const tem = new Set(TA.data.treinos.map(t => t.id)), bons = lista.filter(ok);
    const perfis = {};
    if (!Array.isArray(d) && d.perfis && typeof d.perfis === 'object') TA.PERFIS.forEach(p => {
      const s = d.perfis[p.id]; if (!s || typeof s !== 'object' || TA.data.perfis[p.id]) return;   // não passa por cima do que já está aqui
      perfis[p.id] = { avatar: TA.avatarValido(s.avatar, p.av), cor: String(s.cor || ''), foto: String(s.foto || ''), pesos: (Array.isArray(s.pesos) ? s.pesos : []).filter(x => x && /^\d{4}-\d\d-\d\d$/.test(x.d) && TA.num(x.kg)).map(x => ({ d: x.d, kg: TA.num(x.kg) })) };
    });
    return { novos: bons.filter(t => !tem.has(t.id)), repetidos: bons.filter(t => tem.has(t.id)).length, ruins: lista.length - bons.length, perfis };
  },
  async restaurar(arq) {
    const c = TA.copia.ler(await arq.text());
    if (!c) { TA.toast('Este arquivo não é uma cópia do app'); return; }
    const np = Object.keys(c.perfis).length;
    if (!c.novos.length && !np) { TA.toast('Tudo dessa cópia já está aqui'); return; }
    const n = c.novos.length;
    TA.sheet('<h2>Restaurar esta cópia?</h2><p>' + (n ? n + (n === 1 ? ' treino entra' : ' treinos entram') + ' no histórico. ' : '') + (np ? (np === 1 ? 'Um perfil será preenchido. ' : 'Os dois perfis serão preenchidos. ') : '') + 'Nada do que já está aqui é apagado.</p><div class="stack" style="margin-top:22px"><button class="btn" id="r-ok">Restaurar</button><button class="btn alt" id="r-no">Cancelar</button></div>', el => {
      el.querySelector('#r-no').onclick = TA.fecharSheet;
      el.querySelector('#r-ok').onclick = async () => {
        TA.fecharSheet();
        for (const id in c.perfis) try { await TA.store.salvarPerfil(id, c.perfis[id]); } catch (e) {}
        for (const t of c.novos) await TA.store.salvarTreino(t);
        TA.toast('Cópia restaurada');
      };
    });
  }
};
}
