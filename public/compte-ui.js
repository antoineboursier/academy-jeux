// Fenêtre « Mon compte » de l'accueil. Rien ne s'affiche tant qu'aucune connexion n'est activée côté serveur.
{
const C = Compte, bt = $('#compte'), NOM = { hospital: 'Hospital', tower: 'Tower', ant: 'Colony', fleches: 'Arrows', sudoku: 'Sudoku' };
let etat = '', google = C.mem('academy-google') === 1, occupe = false;
const pastille = () => { const c = C.c; bt.hidden = !(google || C.MAIL || c); bt.querySelector('i').textContent = c && (c.perdu || !c.profil) ? '!' : ''; rappel(); bt.querySelector('b').textContent = c?.profil ? [...c.profil.pseudo][0].toUpperCase() : ''; bt.classList.toggle('oui', !!c?.profil); bt.setAttribute('aria-label', c?.profil ? `Mon compte, joueur ${c.profil.pseudo}` : 'Mon compte'); };
// Sans compte, les parties ne vivent que sur l'appareil : on le dit une fois pour toutes, au calme, en bas de l'accueil
const rappel = () => { let e = $('#rappel'); const oui = google && !C.c && C.JEUX.some(j => C.mem(j)?.s); if (!oui) return e?.remove(); if (e) return; e = document.createElement('p'); e.id = 'rappel'; e.innerHTML = 'Tes parties ne sont que sur cet appareil. <button>Les garder en ligne</button>'; e.querySelector('button').onclick = () => entrer(); $('#foot').prepend(e); };
const duel = (jeu, a, d) => new Promise(ok => { const q = t => new Date(t).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }), n = r => `${r.l || 'Partie'}`; Kit.modal(`Deux parties de ${NOM[jeu]}`, '<p>Laquelle veux-tu garder ?</p>', [[`Cet appareil : ${n(a)}`, () => ok('ici'), a.t > d.t ? 'go' : '', q(a.t)], [`Ton compte : ${n(d)}`, () => ok('ligne'), a.t > d.t ? '' : 'go', q(d.t)]]); });
const synchro = async () => { if (occupe || !C.c?.profil || C.c.perdu) return; occupe = true; try { const r = await C.sync(async (...x) => { while (!$('#modal').hidden) await new Promise(k => setTimeout(k, 400)); return duel(...x); }); etat = r === 'ok' ? 'Parties à jour en ligne.' : ''; } catch { etat = navigator.onLine ? 'Sauvegarde en ligne impossible pour le moment.' : 'Hors ligne : envoi au retour du réseau.'; } occupe = false; dispatchEvent(new Event('academy-parties')); pastille(); return etat; };

const feuille = (titre, html, btns = [['Fermer']]) => { Kit.modal(titre, `<div class="cpt">${html}</div>`, btns); return $('#modal .cpt'); };
const dire = t => { const e = $('#modal .cpt .dit'); if (e) e.textContent = t; };
const RETENU = '<details><summary>Ce qui est gardé</summary><p>L’e-mail et le nom de ton compte Google, les pseudos et les parties. Rien n’est vendu ni prêté. Tu peux tout effacer ici, à tout moment.</p></details>';

function entrer(mot = '') {
  const f = feuille('Garder tes parties', `<p>Retrouve-les sur tous tes appareils. Le jeu marche aussi sans compte.</p><label class="ck"><input type="checkbox" id="cp-age"><span>J’ai 15 ans ou plus. Pour un enfant, c’est un parent qui se connecte.</span></label>${google ? '<button class="go" data-k="google">Continuer avec Google</button>' : ''}${C.MAIL ? '<label class="ch2">Ton e-mail<input id="cp-mail" type="email" autocomplete="email" inputmode="email"></label><button data-k="mail">Recevoir un code</button>' : ''}<p class="dit" role="status">${mot}</p><button data-k="secours">Retrouver une ancienne partie</button>${RETENU}`, [['Plus tard']]);
  const age = () => { if ($('#cp-age').checked) return true; dire('Coche d’abord la case.'); $('#cp-age').focus(); };
  f.onclick = async e => { const k = e.target.closest('button')?.dataset.k; if (k === 'secours') return copies(); if (!k || !age()) return; if (!navigator.onLine) return dire('Il faut du réseau pour se connecter.');
    if (k === 'google') { dire('Ouverture de Google…'); return C.google(); }
    const m = $('#cp-mail').value.trim(); if (!/^\S+@\S+\.\S+$/.test(m)) return dire('Cet e-mail semble incomplet.'); dire('Envoi du code…'); try { await C.auth('otp', { email: m, create_user: true }); code(m); } catch (x) { dire(x.http === 429 ? 'Trop d’essais. Réessaie dans quelques minutes.' : 'L’envoi n’a pas marché. Réessaie.'); } };
}
function code(m) {
  const f = feuille('Ton code', `<p>Envoyé à ${esc(m)}. Regarde aussi dans les indésirables.</p><label class="ch2">Code reçu<input id="cp-code" inputmode="numeric" autocomplete="one-time-code" maxlength="8"></label><button class="go" data-k="valider">Valider</button><p class="dit" role="status"></p>`, [['Annuler']]);
  f.onclick = async e => { if (e.target.closest('button')?.dataset.k !== 'valider') return; dire('Vérification…'); try { C.ouvrir(await C.auth('verify', { type: 'email', email: m, token: $('#cp-code').value.trim() })); joueurs(); } catch { dire('Code faux ou trop vieux.'); } };
}
// Qui joue ? Premier passage, changement de joueur, ajout
async function joueurs(mot = '') {
  let l; try { l = await C.api('profils?select=id,pseudo,suivi&order=cree'); } catch { return feuille('Mon compte', '<p>Impossible de lire ton compte. Vérifie le réseau et réessaie.</p>'); }
  const act = C.c.profil?.id, seul = !l.length;
  const f = feuille(seul ? 'Ton pseudo' : 'Qui joue ?', `${l.map(p => `<button class="jo" data-k="joueur" data-id="${p.id}" ${p.id === act ? 'aria-current="true"' : ''}><b>${esc([...p.pseudo][0].toUpperCase())}</b><span>${esc(p.pseudo)}</span></button>`).join('')}${l.length < 3 ? `<label class="ch2">${seul ? 'Un surnom, pas ton nom complet' : 'Ajouter un joueur'}<input id="cp-nom" maxlength="20" autocomplete="off" autocapitalize="words"></label><button data-k="ajouter" ${seul ? 'class="go"' : ''}>${seul ? 'C’est moi' : 'Ajouter'}</button>` : ''}<p class="dit" role="status">${mot}</p>`, act ? [['Fermer']] : [['Plus tard']]);
  let pris = false; f.onclick = async e => { const b = e.target.closest('button'); if (!b || pris) return; pris = true; try {
    if (b.dataset.k === 'joueur') { if (b.dataset.id !== act) return await passer(l.find(p => p.id === b.dataset.id)); return moi(); }
    const n = $('#cp-nom').value.trim(); if (!n) return dire('Écris un pseudo.'); dire('Un instant…'); const [p] = await C.api('profils?select=id,pseudo,suivi', 'POST', { pseudo: n }, { Prefer: 'return=representation' }); await passer(p); } catch (x) { dire(/trois_joueurs/.test(x.message) ? 'Trois joueurs au maximum.' : 'Ça n’a pas marché. Réessaie.'); } finally { pris = false; } };
}
// Après connexion : on rend les parties sans rien demander quand il n'y a pas de doute sur le joueur
async function arrivee(seule) {
  let l; try { l = await C.api('profils?select=id,pseudo,suivi&order=cree'); } catch { return seule ? 0 : joueurs(); } if (seule) while (!$('#modal').hidden) await new Promise(k => setTimeout(k, 400)); if (C.c?.profil || !C.c) return;
  const p = l.find(p => p.id === C.mem('academy-proprio')) || l.length === 1 && l[0]; if (p) { try { return await passer(p); } catch { return joueurs('Ça n’a pas marché. Réessaie.'); } } if (l.length || !seule) joueurs(l.length ? 'Choisis ton joueur pour retrouver tes parties.' : '');
}
// Changer de joueur : on range d'abord les parties du précédent, jamais de perte si le réseau manque
async function passer(p) {
  if (C.c.profil) { dire('Je range les parties en cours…'); const m = $('#modal'); let blo = false; const r = await C.sync(async () => { blo = true; return 'attente'; }); if (r !== 'ok') { if (blo) { m.hidden = true; await synchro(); return joueurs('Voilà, tu peux changer de joueur.'); } throw new Error('sync'); } await C.ranger(); C.vider(); }
  else { const q = C.mem('academy-proprio'); if (q && q !== p.id) { await C.ranger(); C.vider(); } } // parties laissées ici par quelqu'un d'autre : mises de côté à son nom, jamais mélangées
  await C.choisir(p); $('#modal').hidden = true; await synchro(); C.mem('academy-accord-' + p.id) === null && !p.suivi ? accord() : moi();
}
function accord() { const p = C.c.profil; C.mem('academy-accord-' + p.id, 1); feuille('Aide-nous à améliorer les jeux', `<p>Avec ton accord, on relie la progression de ${esc(p.pseudo)} à son pseudo, pour voir où l’on bloque et corriger ce qui coince.</p><p><b>Rien n’est vendu ni donné à des tiers : c’est juste pour améliorer les jeux !</b></p><p>Pour un enfant, décidez ensemble. Sans accord, ces informations restent anonymes, et tu peux changer d’avis quand tu veux.</p>`, [['Non, rester anonyme', () => moi()], ['Oui, j’aide', async () => { await suivre(true); moi(); }]]); }
async function suivre(oui) { const p = C.c.profil; await C.api('profils?id=eq.' + p.id, 'PATCH', { suivi: oui }, { Prefer: 'return=minimal' }); await C.choisir({ ...p, suivi: oui }); }
function moi(mot = '') {
  const c = C.c; if (!c) return entrer(); if (c.perdu) return entrer('Ta connexion a expiré. Tes parties sont toujours sur cet appareil.'); if (!c.profil) return joueurs();
  const f = feuille('Mon compte', `<div class="jo" ><b>${esc([...c.profil.pseudo][0].toUpperCase())}</b><span>${esc(c.profil.pseudo)}<small>${esc(c.mail || '')}</small></span></div><p class="dit" role="status">${mot || etat || 'Vérification des parties…'}</p><button data-k="changer">Changer de joueur</button><button data-k="secours">Retrouver une ancienne partie</button><label class="ck"><input type="checkbox" id="cp-suivi" ${c.profil.suivi ? 'checked' : ''}><span>Relier la progression au pseudo, pour améliorer les jeux</span></label><button data-k="quitter">Se déconnecter</button><details><summary>Effacer des données</summary><p>Définitif, pour tous les appareils.</p><button data-k="effacer-joueur">Effacer ce joueur</button><button class="bad" data-k="effacer-compte">Effacer tout le compte</button></details>`);
  $('#cp-suivi').onchange = async e => { const v = e.target.checked; try { await suivre(v); dire(v ? 'Progression reliée au pseudo.' : 'Progression anonyme.'); } catch { e.target.checked = !v; dire('Il faut du réseau pour changer ce choix.'); } };
  f.onclick = async e => { const k = e.target.closest('button')?.dataset.k; if (k === 'changer') joueurs(); else if (k === 'secours') copies(); else if (k === 'quitter') quitter(); else if (k === 'effacer-joueur') effacer(false); else if (k === 'effacer-compte') effacer(true); };
}
// Copies gardées avant chaque remplacement, ici et en ligne
async function copies() {
  const l = await Secours.liste(), vus = new Set(l.map(c => c.jeu + c.t)), q = t => new Date(t).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  if (C.c?.profil && !C.c.perdu) try { for (const s of await C.api(`saves?profil=eq.${C.c.profil.id}&select=jeu,avant`)) if (s.avant && !vus.has(s.jeu + s.avant.t)) l.push({ jeu: s.jeu, ...await C.clair(s.avant) }); } catch {}
  const v = l.filter(c => C.mem(c.jeu)?.t !== c.t).sort((a, b) => b.t - a.t), f = feuille('Anciennes parties', v.length ? `<p>Des copies gardées automatiquement. La partie en cours sera mise de côté à son tour.</p>${v.map((c, i) => `<button class="jo" data-i="${i}"><span>${NOM[c.jeu]}<small>${esc(c.l || 'Partie')}<br>${q(c.t)}</small></span></button>`).join('')}<p class="dit" role="status"></p>` : '<p>Aucune copie pour l’instant. Le jeu en garde une chaque jour, et avant chaque nouvelle partie.</p>', [['Fermer']]);
  f.onclick = async e => { const b = e.target.closest('[data-i]'); if (!b) return; const c = v[b.dataset.i]; await Secours.ranger(c.jeu, C.mem(c.jeu)); if (!C.mem(c.jeu, { t: Date.now(), l: c.l, s: c.s })) return dire('Pas assez de place sur l’appareil.'); $('#modal').hidden = true; dispatchEvent(new Event('academy-parties')); pastille(); await synchro(); feuille('C’est fait', `<p>${NOM[c.jeu]} : ${esc(c.l || 'ta partie')} est de retour.</p>`, [['Super', null, 'go']]); };
}
// Se déconnecter ne retire plus rien : les parties restent ici, marquées au nom du joueur
function quitter() { feuille('Se déconnecter ?', '<p>Tes parties restent sur cet appareil et en ligne.</p><details><summary>Cet appareil n’est pas à toi ?</summary><p>Tu peux aussi retirer tes parties d’ici. Tu les retrouveras en te reconnectant.</p><button data-k="retirer">Me déconnecter et les retirer</button><p class="dit" role="status"></p></details>', [['Rester connecté', () => moi(), 'go'], ['Se déconnecter', async () => { await synchro(); partir(); }]]).onclick = async e => { if (e.target.closest('button')?.dataset.k !== 'retirer') return; dire('Je mets tout en ligne…'); if (await synchro() !== 'Parties à jour en ligne.') return dire('Pas encore : tes dernières parties ne sont pas en ligne. Vérifie le réseau.'); const j = C.c.profil?.id; await Secours.vider(j); partir(true); $('#modal').hidden = true; }; }
async function partir(retirer) { const j = await C.jeton(); C.auth('logout?scope=local', {}, j).catch(() => {}); fini(retirer); }
function fini(retirer) { if (retirer) { C.vider(); C.mem('academy-proprio', null); } C.c = null; C.lier(null); etat = ''; dispatchEvent(new Event('academy-parties')); pastille(); }
function effacer(tout) { const p = C.c.profil; feuille(tout ? 'Effacer le compte ?' : 'Effacer ce joueur ?', `<p>${tout ? 'Le compte, ses joueurs et toutes leurs parties' : `${esc(p.pseudo)} et toutes ses parties`} seront effacés, ici et en ligne. Impossible de revenir en arrière.</p>`, [['Garder', () => moi(), 'go'], ['Effacer pour de bon', async () => { try { if (tout) { await C.api('rpc/effacer_compte', 'POST', {}); await Secours.vider(); fini(true); feuille('C’est effacé', '<p>Ton compte n’existe plus.</p>'); } else { await C.api('profils?id=eq.' + p.id, 'DELETE'); await Secours.vider(p.id); C.mem('academy-proprio', null); C.vider(); const c = C.c; delete c.profil; C.c = c; C.lier(null); dispatchEvent(new Event('academy-parties')); pastille(); joueurs(); } } catch { moi('L’effacement n’a pas marché. Vérifie le réseau.'); } }, 'bad']]); }

if (C.c?.profil) C.mem('academy-proprio', C.c.profil.id);
bt.onclick = () => C.c && !C.c.profil && !C.c.perdu ? arrivee() : moi();
document.querySelectorAll('.g').forEach(a => a.addEventListener('click', e => { if (!occupe) return; e.preventDefault(); const h = a.href, fin = Date.now() + 2500, t = setInterval(() => { if (!occupe || Date.now() > fin) { clearInterval(t); if ($('#modal').hidden) location.href = h; } }, 60); })); // on finit de ranger avant d'entrer dans un jeu
pastille();
(async () => {
  const r = await C.retour(); if (r === 'ok') { pastille(); C.c.profil ? (await synchro(), moi()) : arrivee(); } else if (r === 'non') entrer('La connexion n’a pas abouti. Réessaie.');
  fetch(C.url + '/auth/v1/settings', { headers: { apikey: C.cle } }).then(r => r.json()).then(d => { google = !!d.external?.google; C.mem('academy-google', google ? 1 : 0); pastille(); }).catch(() => {});
  if (r !== 'ok') C.c && !C.c.profil && !C.c.perdu ? arrivee(true) : synchro();
})();
addEventListener('visibilitychange', () => document.hidden || synchro()); addEventListener('pageshow', e => e.persisted && synchro()); addEventListener('online', synchro);
}
