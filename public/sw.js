// Service worker simples: guarda os arquivos do jogo para funcionar offline.
// Troque a versão a cada publicação para o iPhone baixar a versão nova.
const CACHE = 'clinica-vet-v44';
// Imagens com carimbo (?v=...): nunca mudam, então ficam guardadas de uma versão para a outra.
const IMAGENS = 'clinica-vet-imagens';

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', './index.html', './manifest.webmanifest'])));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== IMAGENS).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

/** Do guardado, na hora; se não tem, baixa, guarda e joga fora a versão velha da mesma imagem. */
async function imagem(req) {
  const cache = await caches.open(IMAGENS);
  const guardada = await cache.match(req);
  if (guardada) return guardada;
  try {
    const res = await fetch(req);
    if (res.ok) {
      await cache.delete(req, { ignoreSearch: true });
      await cache.put(req, res.clone());
    }
    return res;
  } catch (erro) {
    const velha = await cache.match(req, { ignoreSearch: true });
    if (velha) return velha;
    throw erro;
  }
}

// Rede primeiro (pega atualizações); se estiver offline, usa o que está guardado.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin === location.origin && url.searchParams.has('v')) return e.respondWith(imagem(e.request));
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('./index.html'))),
  );
});
