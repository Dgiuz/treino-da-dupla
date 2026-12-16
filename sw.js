/* Guarda o app no aparelho para abrir sem internet.
   A cada atualização publicada, mude VERSAO: é isso que faz os celulares baixarem os arquivos novos. */
const VERSAO = 'edf66ac1c2';
const CACHE = 'treino-' + VERSAO, FONTES = 'treino-fontes';
const ARQUIVOS = ['index.html', 'app.css', 'dados.js', 'pwa.js', 'corpo.js', 'personagem.js', 'store.js', 'nuvem.js', 'timers.js', 'treino.js', 'telas.js', 'app.js', 'manifest.webmanifest', 'icone-180.png', 'icone-192.png', 'icone-512.png'];
const CSS_FONTE = 'https://fonts.googleapis.com/css2?family=Geist:wght@400..700&display=swap';

/* a folha da Geist e os arquivos que ela cita */
async function guardarFontes() {
  const c = await caches.open(FONTES);
  if (await c.match(CSS_FONTE)) return;
  const r = await fetch(CSS_FONTE, { mode: 'cors' }); if (!r.ok) return;
  const css = await r.clone().text();
  await Promise.all([...new Set(css.match(/https:\/\/fonts\.gstatic\.com\/[^)'"\s]+/g) || [])].map(async u => { const f = await fetch(u, { mode: 'cors' }); if (f.ok) await c.put(u, f); }));
  await c.put(CSS_FONTE, r);
}

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  await c.addAll(ARQUIVOS.map(u => new Request(u, { cache: 'reload' })));   // todos da mesma versão, ou nenhum
  await guardarFontes().catch(() => {});
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('treino-') && k !== CACHE && k !== FONTES) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === self.location.origin) {
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      return (await c.match(r.mode === 'navigate' ? 'index.html' : r, { ignoreSearch: true })) || fetch(r);
    })());
  } else if (u.host === 'fonts.googleapis.com' || u.host === 'fonts.gstatic.com') {
    e.respondWith((async () => (await (await caches.open(FONTES)).match(r.url)) || fetch(r))());
  }
});
