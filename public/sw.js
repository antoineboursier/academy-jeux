// Tout le jeu est mis en cache à l'installation ; une nouvelle version remplace l'ancienne d'un bloc. FILES = { fichier: empreinte }.
// Un fichier dont l'empreinte n'a pas changé est repris de l'ancienne version, sans le retélécharger.
const V = 'academy-1a2e495787', FILES = {"ant.webp": "a71e80f82f", "ant/game.js": "abfcc126e9", "./ant/": "a23799061f", "compte-ui.js": "cf2ae38f14", "compte.js": "d82031769e", "confidentialite.html": "3ac4b61470", "fleches.svg": "70a9575172", "fleches/game.js": "71ba2da00f", "./fleches/": "704ae36947", "fonts.css": "80687b86d8", "fonts/figtree.woff2": "aadba6ec18", "fonts/lilita-one.woff2": "639d95696d", "fonts/nunito.woff2": "0d20381322", "fonts/outfit.woff2": "5f82d138fb", "fonts/righteous.woff2": "320cab6b85", "fonts/titan-one.woff2": "e310aab4b9", "hospital.webp": "03541fc072", "hospital/game.js": "c2c579acc3", "./hospital/": "78c7d8b3c1", "hospital/voix.mp3": "14b5aa8f5d", "icon-180.png": "d40e9fd243", "icon-192.png": "183a31edb9", "icon-512.png": "5ce725dacf", "./": "93b89c3dbd", "kit.css": "2098895452", "kit.js": "d59e26bdde", "linu-games.svg": "7cf80c8583", "manifest.webmanifest": "b2b4536db3", "nouveautes.js": "c42b3a30a1", "reflex.css": "5871d31052", "reflex.js": "5b4584afc5", "sudoku.svg": "c6c7cc33af", "sudoku/game.js": "c5ed93627b", "./sudoku/": "32fda8e7ab", "suivi.js": "57319dcff1", "tower.webp": "84ff8d9145", "tower/game.js": "2ccfa6a754", "./tower/": "9cd1f36a25"};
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
