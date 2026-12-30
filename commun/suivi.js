// Suivi anonyme (claude/plan-suivi-joueurs-academy.md, niveau A). Ni nom, ni e-mail, ni position, ni outil tiers.
// Rien n'est mesuré tant que URL et CLE sont vides, ni sur la version Test, ni par un robot.
{
const URL_ = 'https://jacbrklhloenihpciarw.supabase.co', CLE = 'sb_publishable_s9lfVI8lnQBWeSEMpGEfFQ_zx8T_2pI', SITE = 'academy-jeux.vercel.app', V = '__NEWS__';
const mem = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { return null; } };
const essai = mem('academy-suivi-essai'), url = essai || URL_;
const actif = !!url && (!!essai || location.hostname === SITE && !navigator.webdriver);
if (actif) {
  const JEU = (location.pathname.match(/(hospital|tower|ant|fleches|sudoku)\/?(index\.html)?$/) || [])[1] || 'menu';
  const uuid = () => crypto.randomUUID?.() || '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
  const off = () => mem('academy-suivi-off') === '1';
  const visiteur = () => { let o; try { o = JSON.parse(mem('academy-suivi-id')); } catch {} if (!o || Date.now() - o.t > 395 * 864e5) { o = { id: uuid(), t: Date.now() }; mem('academy-suivi-id', JSON.stringify(o)); } return o.id; }; // 13 mois au plus
  const seance = uuid(), appareil = !matchMedia('(pointer:coarse)').matches ? 'ordi' : Math.min(screen.width, screen.height) >= 600 ? 'tablette' : 'mobile';
  const installe = matchMedia('(display-mode: standalone)').matches || !!navigator.standalone;
  const file = () => { try { return JSON.parse(mem('academy-suivi-q')) || []; } catch { return []; } };
  const note = (nom, data = {}) => { if (off()) return; const q = file(); q.push({ k: uuid(), t: Date.now(), v: visiteur(), s: seance, n: nom, j: JEU, ver: V, a: appareil, i: installe, d: data }); mem('academy-suivi-q', JSON.stringify(q.slice(-400))); };
  let envoi = false;
  const envoyer = async () => {
    const lot = file().slice(0, 40); if (envoi || off() || !lot.length || !navigator.onLine) return; envoi = true;
    try {
      const r = await fetch(url + '/rest/v1/rpc/track', { method: 'POST', keepalive: true, headers: { apikey: CLE, 'Content-Type': 'application/json' }, body: JSON.stringify({ p: lot.map(({ t, ...e }) => ({ ...e, age: Math.round((Date.now() - t) / 1000) })) }) });
      if (r.ok) { const ok = new Set(lot.map(e => e.k)); mem('academy-suivi-q', JSON.stringify(file().filter(e => !ok.has(e.k)))); }
    } catch {} envoi = false;
  };
  const net = s => String(s).replace(/\d[\d\s\u00a0\u202f]*/g, '# ').trim().slice(0, 90);

  // Temps où l'app est visible, et zones touchées (la cible, pas le pixel)
  let depuis = document.hidden ? 0 : performance.now(), z = {}, der = '';
  // Temps de jeu actif : écran visible et un geste dans les 2 dernières minutes
  let actif = 0, geste = performance.now();
  for (const ev of ['pointerdown', 'pointermove', 'keydown', 'wheel']) addEventListener(ev, () => { geste = performance.now(); }, true);
  setInterval(() => { if (!document.hidden && performance.now() - geste < 120000) actif++; }, 1000);
  // Fluidité, jointe à session_end (champ p) : c ouverture complète et a premier affichage (ms), i images par seconde, l % d'images lentes (> 50 ms), g gels (> 250 ms),
  // r pire réponse à un geste (ms), rl réponses lentes (> 200 ms), h joué sans réseau, w servi depuis l'appareil, m cœurs du processeur
  const f = { n: 0, s: 0, l: 0, g: 0, r: 0, rl: 0 }, vu0 = !document.hidden; let av = 0, dit = false, sans = !navigator.onLine;
  addEventListener('offline', () => sans = true);
  if (['hospital', 'tower', 'ant'].includes(JEU)) { const tic = t => { requestAnimationFrame(tic); const d = t - av; if (av && !document.hidden && d < 5000) { f.n++; f.s += d; if (d > 50) f.l++; if (d > 250) f.g++; } av = document.hidden ? 0 : t; }; requestAnimationFrame(tic); }
  try { new PerformanceObserver(l => l.getEntries().forEach(e => { if (e.interactionId) { f.r = Math.max(f.r, e.duration); if (e.duration > 200) f.rl++; } })).observe({ type: 'event', durationThreshold: 40 }); } catch {}
  const fluide = () => {
    const p = { h: sans || !navigator.onLine ? 1 : 0, m: navigator.hardwareConcurrency || 0 }, n = performance.getEntriesByType('navigation')[0];
    if (!dit && vu0 && n?.loadEventEnd) { dit = true; p.c = Math.round(n.loadEventEnd); p.a = Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime || 0); p.w = n.workerStart > 0 ? 1 : 0; }
    if (f.n > 60) Object.assign(p, { i: Math.round(1000 * f.n / f.s), l: Math.round(1000 * f.l / f.n) / 10, g: f.g });
    if (f.r) Object.assign(p, { r: Math.round(f.r), rl: f.rl });
    f.n = f.s = f.l = f.g = f.r = f.rl = 0; sans = !navigator.onLine; return p;
  };
  const clore = () => { if (!depuis) return; const d = Math.round((performance.now() - depuis) / 1000); depuis = 0; if (d < 1 && !Object.keys(z).length) return; releve(true); const top = Object.fromEntries(Object.entries(z).sort((a, b) => b[1] - a[1]).slice(0, 30)); note('session_end', { d, da: Math.min(actif, d), z: top, ecran: der, p: fluide() }); z = {}; actif = 0; }; // borné : au-delà de 2000 octets la base refuse la ligne
  addEventListener('visibilitychange', () => { if (document.hidden) { clore(); envoyer(); } else depuis = geste = performance.now(); });
  addEventListener('pagehide', () => { clore(); envoyer(); });
  addEventListener('online', envoyer);
  setInterval(() => { if (!document.hidden) { clore(); depuis = performance.now(); } }, 300000); // rien n'est perdu si l'app est tuée
  const nom = e => {
    const b = e.target.closest?.('button,a,[data-a],[data-i]'); if (!b) return e.target.id || e.target.closest?.('[id]')?.id || e.target.tagName;
    const o = b.dataset; if (o.i !== undefined) return 'case'; if (o.n !== undefined && !b.closest('.reg')) return 'chiffre';
    return (b.disabled ? 'grisé:' : '') + net(o.a || o.k || b.id || o.d || b.getAttribute('aria-label') || b.textContent || b.tagName).slice(0, 30);
  };
  let taps = [], rageT = 0;
  addEventListener('pointerdown', e => {
    const cle = nom(e);
    der = cle; if (Object.keys(z).length < 60 || cle in z) z[cle] = (z[cle] || 0) + 1;
    const now = performance.now(); taps = [...taps.filter(t => now - t[0] < 1000 && Math.hypot(t[1] - e.clientX, t[2] - e.clientY) < 40), [now, e.clientX, e.clientY]];
    if (taps.length >= 4 && now - rageT > 5000 && !/^(undo|c|g|case|chiffre)$/.test(cle)) { rageT = now; note('rage', { sur: cle }); }
  }, true);
  let err = 0; const panne = (f, l) => { if (err++ < 5) note('error', { ou: String(f || '').split('/').slice(-2).join('/') + ':' + (l || 0) }); };
  addEventListener('error', e => panne(e.filename, e.lineno)); addEventListener('unhandledrejection', () => panne('promesse'));

  // Ce que le socle affiche : refus, panneaux, fenêtres, réglages, tuto
  const banner = Kit.banner, no = Kit.no, sheet = Kit.sheet, modal = Kit.modal, menu = Kit.menu, tuto = Kit.tuto, tutoOff = Kit.tutoOff;
  Kit.banner = function (t, ...r) { if (!this.off()) note('fenetre', { t: net(t), b: 1 }); return banner.call(this, t, ...r); };
  Kit.no = function (m) { note('refus', { m: net(m) }); return no.call(this, m); };
  Kit.sheet = function (id, ...r) { const avant = this.panel?.id; const x = sheet.call(this, id, ...r); if (this.panel?.id === id && avant !== id) note('panel_open', { p: net(id) }); return x; };
  Kit.modal = function (titre, ...r) { if (titre !== MOI) note('fenetre', { t: net(titre) }); return modal.call(this, titre, ...r); };
  Kit.menu = function (sub, groupes) { return menu.call(this, sub, () => [...groupes().map(([t, l]) => [t, l.map(o => ({ ...o, f: () => { note('settings_change', { o: net(o.t) }); o.f(); } }))]), ['Vie privée', [{ i: 'eye', t: 'Ce que le jeu retient', f: info }]]]); };
  let pas = 0;
  Kit.tuto = function (who, steps, end) { pas = 0; return tuto.call(this, who, steps, () => { if (!steps.mini) note('tuto_done'); end?.(); }); };
  Kit.tutoOff = function (said) { if (said && this.tu && !this.tu.steps.mini) note('tuto_skip', { pas: this.tu.i }); return tutoOff.call(this, said); };

  // Progression : un relevé quand elle change
  const tranche = n => n < 0 ? -1 : n < 1e4 ? 0 : n < 5e4 ? 1 : n < 2e5 ? 2 : n < 1e6 ? 3 : 4;
  const RELEVE = {
    hospital: () => [`${S.year}.${S.chap}`, { etape: S.year, chapitre: S.chap, jour: S.day, gueris: S.st.cured, diplomes: S.st.grad, perdus: S.st.lost, reputation: Math.round(S.rep), salles: S.rooms.length, equipe: S.staff.length, caisse: tranche(S.money), pct: Math.round(100 * YEARS[S.year].g.reduce((a, [, f]) => { const [x, y] = f(); return a + Math.min(1, x / y); }, 0) / (YEARS[S.year].g.length || 1)) }],
    tower: () => [`${S.rank}.${S.ch}`, { etoiles: S.rank, chapitre: S.ch, jour: S.day, etudiants: nStu(), etages: floors().length, moral: Math.round(S.ppl.filter(p => !p.v).reduce((a, p) => a + p.sat, 0) / (nStu() || 1)), pieces: S.rooms.length, caisse: tranche(S.money) }],
    ant: () => [`${S.year}.${S.chap}`, { saison: S.year, chapitre: S.chap, jour: S.day, fourmis: S.ants.length, chambres: S.ch.length, pertes: S.st.lost, reserves: Math.round(S.food), faim: S.hungry ? 1 : 0, raids: S.st.raids || 0 }],
    fleches: () => [`${S.lvl}.${S.tlvl}.${S.clvl}.${S.st.won}.${S.miss}`, { gouttes: S.life, ratees: S.miss, restantes: rest(), niveau: S.lvl, tournis: S.tlvl, cube: S.clvl, grilles: S.st.won, etoiles: S.st.stars || 0, temps: S.sec, mode: S.mode }],
    sudoku: () => { const n = Object.values(S.st.dif).reduce((a, x) => a + x.n, 0); return [`${n}.${S.err}`, { restantes: S.p ? S.val.filter((v, i) => v !== S.sol[i]).length : 0, grilles: n, niveau: S.dif, temps: S.sec, erreurs: S.err, indice: S.help, fortes: S.deep || 0 }]; }
  };
  let cle = null, dernier = 0;
  function releve(fin) {
    if (document.querySelector('#title:not([hidden])')) return; let r; try { r = RELEVE[JEU]?.(); } catch { return; } if (!r) return;
    if (fin || r[0] !== cle || performance.now() - dernier > 180000) { cle = r[0]; dernier = performance.now(); note('progres', r[1]); }
  }
  setInterval(() => { if (document.hidden) return; if (Kit.tu && !Kit.tu.steps.mini && Kit.tu.i !== pas) note('tuto_step', { pas: pas = Kit.tu.i }); releve(); }, 2000);

  // Grille réussie : notée à la victoire, avant que le jeu remette le chrono à zéro (un « progres » avec fin: 1)
  window.Reussite = d => note('progres', { fin: 1, ...d });

  // Temps à battre (supabase/defis.sql) : le serveur ne répond qu'à partir de 10 joueurs. Sans réponse, rien ne s'affiche.
  if (JEU === 'fleches' || JEU === 'sudoku') {
    const vus = {}, duree = s => s < 60 ? `${s} s` : `${Math.ceil(s / 60)} min`;
    const chercher = async (g, niveau) => {
      const c = g + '|' + niveau; if (c in vus || !navigator.onLine) return vus[c]; vus[c] = null;
      try { const r = await fetch(url + '/rest/v1/rpc/defi', { method: 'POST', headers: { apikey: CLE, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_jeu: JEU, p_g: g, p_niveau: niveau }) }); if (r.ok) vus[c] = await r.json(); else delete vus[c]; } catch { delete vus[c]; }
      return vus[c];
    };
    const grille = () => {
      if (document.querySelector('#title:not([hidden])')) return;
      if (JEU === 'sudoku') return S.p && !S.over ? [S.day ? 'd' + S.day : 'libre', S.dif, S.sec] : null;
      return [S.mode === 2 ? 'c' + S.clvl : S.mode ? 't' + S.tlvl : S.day ? 'd' + S.day : 'n' + S.lvl, '', S.sec];
    };
    const dit = new Set();
    setInterval(async () => {
      let x; try { x = grille(); } catch {} if (!x || document.hidden) return;
      const [g, niveau, sec] = x, c = g + '|' + niveau, d = await chercher(g, niveau);
      if (!d || dit.has(c) || sec > 10 || !document.querySelector('#modal').hidden) return;
      dit.add(c); Kit.toast(g === 'libre' ? `À ce niveau, la moitié des ${d.n} joueurs finit en moins de ${duree(d.med)}. Peux-tu faire mieux ?` : `${d.n} joueurs l’ont fini, la moitié en moins de ${duree(d.med)}. Peux-tu les battre ?`);
    }, 2000);
    // La phrase de la fenêtre de victoire, d'après les chiffres reçus pendant la grille
    window.Defi = (g, niveau, t) => {
      const d = vus[g + '|' + niveau]; if (!d) return '';
      return `<p><b>${g !== 'libre' && t < d.min ? 'Meilleur temps de tous les joueurs !' : t <= d.top ? 'Dans les 10 % les plus rapides !' : t < d.med ? 'Plus rapide que la moitié des joueurs.' : g === 'libre' ? `À ce niveau, la moitié des joueurs finit en moins de ${duree(d.med)}.` : `${d.n} joueurs l’ont fini, la moitié en moins de ${duree(d.med)}.`}</b></p>`;
    };
  }

  // La page qui explique, et l'interrupteur
  const MOI = 'Ce que le jeu retient';
  function info() {
    const coupe = off();
    Kit.modal(MOI, '<p>Pour améliorer les jeux, Linu Games note ce qui se passe pendant une partie : le temps joué, les écrans ouverts, les boutons utilisés, les refus, les pannes, la fluidité et ta progression.</p><p>Jamais ton nom, ton e-mail ni l’endroit où tu es. Ton appareil porte un numéro tiré au hasard, changé au bout de 13 mois. Rien n’est vendu ni prêté, et tout est effacé après 13 mois.</p>' + (typeof Compte !== "undefined" && Compte.c?.profil?.suivi ? '<p>Avec ton accord, la progression est reliée à ton pseudo. Tu peux l’arrêter dans Mon compte.</p>' : '') + `<p><b>Le suivi est ${coupe ? 'coupé' : 'activé'} sur cet appareil.</b></p>`,
      [['Fermer', null, 'go'], coupe ? ['Réactiver le suivi', () => mem('academy-suivi-off', null)] : ['Couper le suivi', () => { mem('academy-suivi-off', '1'); mem('academy-suivi-q', null); mem('academy-suivi-id', null); }]]);
  }
  const pied = document.getElementById('foot');
  if (pied) { const b = document.createElement('button'); b.textContent = MOI; b.onclick = info; pied.append(b); }

  note(JEU === 'menu' ? 'app_open' : 'game_open');
  setTimeout(envoyer, 3000); setInterval(envoyer, 30000);
}
}
