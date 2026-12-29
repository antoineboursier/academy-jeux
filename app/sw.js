// Tout le jeu est mis en cache à l'installation ; une nouvelle version remplace l'ancienne d'un bloc. FILES = { fichier: empreinte }.
// Un fichier dont l'empreinte n'a pas changé est repris de l'ancienne version, sans le retélécharger.
const V = 'academy-__V__', FILES = __FILES__;
async function installer() {
  const c = await caches.open(V), vieux = [], manque = [];
  for (const k of await caches.keys()) if (k.startsWith('academy-') && k !== V) { const o = await caches.open(k), h = await o.match('empreintes'); if (h) vieux.push([o, await h.json()]); }
  for (const f in FILES) { let r; for (const [o, h] of vieux) if (h[f] === FILES[f] && (r = await o.match(f))) break; r ? await c.put(f, r) : manque.push(f); }
  await c.addAll(manque.map(f => new Request(f, { cache: 'reload' })));
  await c.put('empreintes', new Response(JSON.stringify(FILES)));
  await skipWaiting();
}
addEventListener('install', e => e.waitUntil(installer()));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('academy-') && x !== V).map(x => caches.delete(x)))).then(() => clients.claim())));
addEventListener('fetch', e => { if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return; e.respondWith(caches.open(V).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request))); });
