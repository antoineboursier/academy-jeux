// Compte facultatif : on joue toujours sans. Il garde les parties en ligne, un profil par joueur (supabase/comptes.sql).
// Dans un jeu, il fournit à Kit.store la même interface que la sauvegarde des artefacts Claude (db, user).
const Compte = {
  url: 'https://jacbrklhloenihpciarw.supabase.co', cle: 'sb_publishable_s9lfVI8lnQBWeSEMpGEfFQ_zx8T_2pI', MAIL: false, // MAIL : passer à true quand l'envoi d'e-mails est branché
  JEUX: ['hospital', 'tower', 'ant', 'fleches', 'sudoku'],
  mem(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return v; } catch { return null; } },
  get c() { return this.mem('academy-compte'); }, set c(v) { this.mem('academy-compte', v); },
  uuid() { return crypto.randomUUID(); },
  appareil() { return this.mem('academy-appareil') || this.mem('academy-appareil', this.uuid()) || this.uuid(); },

  // ---------- Connexion ----------
  async auth(chemin, corps, jeton) {
    const r = await fetch(this.url + '/auth/v1/' + chemin, { method: 'POST', headers: { apikey: this.cle, 'Content-Type': 'application/json', ...(jeton ? { Authorization: 'Bearer ' + jeton } : {}) }, body: JSON.stringify(corps || {}) });
    const d = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(d.error_code || d.msg || r.status), { http: r.status }); return d;
  },
  ouvrir(d) { const o = this.c, meme = o?.uid === d.user.id; this.c = { ...(meme ? o : {}), at: d.access_token, rt: d.refresh_token, exp: Date.now() + d.expires_in * 1000, uid: d.user.id, mail: d.user.email, perdu: 0 }; },
  async jeton() {
    const vite = () => { const c = this.c; return c && !c.perdu && c.exp - 60000 > Date.now() ? c.at : null; }; if (vite()) return vite(); if (!this.c || this.c.perdu) return null;
    const f = async () => { if (vite()) return vite(); try { this.ouvrir(await this.auth('token?grant_type=refresh_token', { refresh_token: this.c.rt })); return this.c.at; } catch (e) { if (e.http >= 400 && e.http < 500 && e.http !== 429) this.c = { ...this.c, perdu: 1 }; return null; } };
    return navigator.locks ? navigator.locks.request('academy-jeton', f) : f(); // un seul renouvellement à la fois, même avec deux onglets
  },
  async google() {
    const v = [...crypto.getRandomValues(new Uint8Array(48))].map(x => 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'[x % 56]).join(''), h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v));
    this.mem('academy-pkce', v); location.href = this.url + '/auth/v1/authorize?' + new URLSearchParams({ provider: 'google', redirect_to: location.origin + location.pathname, code_challenge: btoa(String.fromCharCode(...new Uint8Array(h))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, ''), code_challenge_method: 's256', prompt: 'select_account' });
  },
  async retour() { // retour de Google : ?code=… ou ?error=…
    const q = new URLSearchParams(location.search), code = q.get('code'), v = this.mem('academy-pkce'); if (!code && !q.get('error')) return ''; history.replaceState(null, '', location.pathname); this.mem('academy-pkce', null);
    if (!code || !v) return 'non'; try { this.ouvrir(await this.auth('token?grant_type=pkce', { auth_code: code, code_verifier: v })); return 'ok'; } catch { return 'non'; }
  },

  // ---------- Base ----------
  async api(chemin, methode = 'GET', corps, entetes = {}, plus = {}) {
    const j = await this.jeton(); if (!j) throw new Error('hors ligne');
    const r = await fetch(this.url + '/rest/v1/' + chemin, { method: methode, headers: { apikey: this.cle, Authorization: 'Bearer ' + j, 'Content-Type': 'application/json', ...entetes }, body: corps === undefined ? undefined : typeof corps === 'string' ? corps : JSON.stringify(corps), ...plus });
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).message || r.status); return r.status === 204 || r.status === 201 && !entetes.Prefer?.includes('representation') ? null : r.json();
  },
  // Partie compressée quand le navigateur sait faire : une grosse tour passe de quelques centaines de Ko à quelques dizaines
  async zip(s) { if (!self.CompressionStream) return { s }; const b = await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'))).blob(); return { z: await new Promise(k => { const f = new FileReader(); f.onload = () => k(f.result.split(',')[1]); f.readAsDataURL(b); }) }; },
  async clair(r) { if (r.s) return r; const s = await new Response(new Blob([Uint8Array.from(atob(r.z), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); return { t: r.t, l: r.l, s }; },
  vu(jeu, t) { const o = this.mem('academy-sync') || {}; o[jeu] = t; this.mem('academy-sync', o); },
  // Ce que le joueur a déjà tranché : la version en ligne qu'il a écartée. On ne la lui repropose pas.
  refuser(jeu, t) { const o = this.mem('academy-refus') || {}; o[jeu] = t; this.mem('academy-refus', o); },
  async envoyer(jeu, r, fin) { // academy-sync est noté avant l'envoi : la page peut se fermer avant la réponse
    const p = this.c?.profil?.id; if (!p) return; if (this.mem('academy-sync')?.[jeu] === undefined) this.vu(jeu, 0);
    const corps = JSON.stringify({ profil: p, jeu, t: r.t, appareil: this.appareil(), rec: { t: r.t, l: r.l, ...await this.zip(r.s) } });
    await this.api('saves?on_conflict=profil,jeu', 'POST', corps, { Prefer: 'resolution=merge-duplicates,return=minimal' }, { keepalive: !!fin && corps.length < 60000 }); if (this.c?.profil?.id === p) this.vu(jeu, r.t);
  },
  // Deux sens : ce qui n'a bougé que d'un côté est recopié ; ce qui a bougé des deux côtés est demandé au joueur.
  async sync(demander) {
    const p = this.c?.profil?.id; if (!p) return 'sans'; const l = await this.api(`saves?profil=eq.${p}&select=jeu,t,rec,appareil`), sy = this.mem('academy-sync') || {}, duel = [];
    for (const jeu of this.JEUX) {
      const loc = this.mem(jeu), a = loc?.s ? loc : null, d = l.find(x => x.jeu === jeu); if (!a && !d || a && d && a.t === d.t) { if (d) this.vu(jeu, d.t); continue; }
      // Écrite en dernier par cet appareil, ou déjà écartée par le joueur : ce n'est pas une autre partie, on ne demande rien
      const mienne = a && d && d.appareil === this.appareil() && sy[jeu] !== undefined, ecartee = a && d && this.mem('academy-refus')?.[jeu] === d.t;
      if (!d || ecartee || a && d.t === sy[jeu] || mienne && a.t > d.t) await this.envoyer(jeu, a); else if (!a || mienne || a.t === sy[jeu]) { await Secours.ranger(jeu, a); this.mem(jeu, await this.clair(d.rec)); this.vu(jeu, d.t); } else duel.push([jeu, a, d]);
    }
    for (const [jeu, a, d] of duel) { const choix = await demander(jeu, a, d.rec); if (choix === 'ici') { this.refuser(jeu, d.t); await this.envoyer(jeu, a); } else if (choix === 'ligne') { await Secours.ranger(jeu, a); this.mem(jeu + '-avant', a); this.mem(jeu, await this.clair(d.rec)); this.vu(jeu, d.t); } else return 'attente'; }
    return 'ok';
  },
  async ranger() { for (const j of this.JEUX) await Secours.ranger(j, this.mem(j)); }, // copie de tout, au nom du joueur dont ce sont les parties
  vider() { for (const j of this.JEUX) this.mem(j, null), this.mem(j + '-avant', null); this.mem('academy-sync', null); this.mem('academy-refus', null); },
  // Un numéro de suivi neuf par joueur ; relié au pseudo seulement avec l'accord
  async lier(p) { const id = this.uuid(); this.mem('academy-suivi-id', { id, t: Date.now() }); if (p?.suivi) await this.api('suivi_liens', 'POST', { visiteur: id, profil: p.id }, { Prefer: 'return=minimal' }).catch(() => {}); },
  async choisir(p) { this.c = { ...this.c, profil: { id: p.id, pseudo: p.pseudo, suivi: p.suivi } }; this.mem('academy-proprio', p.id); await this.lier(p); },

  // ---------- Dans un jeu ----------
  brancher() {
    if (self.claude || !this.c?.profil || this.c.perdu) return; let garde = null, dernier = 0, min = 0; const moi = this;
    const partir = async fin => { if (!garde) return; const [jeu, r] = garde; garde = null; dernier = Date.now(); clearTimeout(min); min = 0; try { await moi.envoyer(jeu, r, fin); } catch { garde ??= [jeu, r]; } };
    const doc = jeu => ({
      async get() { const l = await moi.api(`saves?profil=eq.${moi.c.profil.id}&jeu=eq.${jeu}&select=t,rec`), d = l[0] && l[0].t !== moi.mem('academy-refus')?.[jeu] && await moi.clair(l[0].rec); return { exists: !!d, data: () => d, metadata: {} }; },
      async set(r) { garde = [jeu, r]; const reste = dernier + 60000 - Date.now(); if (reste <= 0 || document.hidden) await partir(document.hidden); else min ||= setTimeout(partir, reste); } // une fois par minute au plus, et en quittant
    });
    addEventListener('visibilitychange', () => document.hidden && setTimeout(() => partir(true))); addEventListener('online', () => partir());
    self.claude = { use: async n => n === 'db' ? { collection: () => ({ doc }) } : n === 'user' ? { id: async () => moi.c?.uid } : null };
  }
};
if (document.querySelector('#title') || document.querySelector('.head')) Compte.brancher();
