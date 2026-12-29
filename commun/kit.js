// Socle commun : sauvegarde (locale + cloud), caméra tactile/souris, interface, sons.
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const eur = n => Math.round(n).toLocaleString('fr-FR') + '\u00a0€';

// Copies de secours : avant de remplacer ou de retirer une partie, on en garde une ici (six par jeu et par joueur). Rien d'autre ne les efface.
const Secours = {
  base() { return this.b ??= new Promise((ok, non) => { const r = indexedDB.open('linu-secours', 1); r.onupgradeneeded = () => r.result.createObjectStore('c', { keyPath: 'n', autoIncrement: true }); r.onsuccess = () => ok(r.result); r.onerror = () => non(r.error); }); },
  async fait(mode, f) { const t = (await this.base()).transaction('c', mode), s = t.objectStore('c'); let v; f(s, x => v = x); return new Promise((ok, non) => { t.oncomplete = () => ok(v); t.onerror = t.onabort = () => non(t.error); }); },
  joueur() { try { return JSON.parse(localStorage.getItem('academy-compte'))?.profil?.id || JSON.parse(localStorage.getItem('academy-proprio')) || ''; } catch { return ''; } },
  tout() { return this.fait('readonly', (s, v) => { s.getAll().onsuccess = e => v(e.target.result); }); },
  async ranger(jeu, r, j = this.joueur()) { if (!r?.s) return; try { const l = (await this.tout()).filter(c => c.jeu === jeu && c.j === j); if (l.some(c => c.t === r.t)) return; await this.fait('readwrite', s => { s.add({ jeu, j, t: r.t, l: r.l || '', s: r.s, quand: Date.now() }); l.sort((a, b) => a.quand - b.quand).slice(0, Math.max(0, l.length - 5)).forEach(c => s.delete(c.n)); }); } catch (e) { console.warn('secours', e); } },
  async liste(j = this.joueur()) { try { return (await this.tout()).filter(c => c.j === j).sort((a, b) => b.t - a.t); } catch { return []; } },
  async vider(j) { try { const l = await this.tout(); await this.fait('readwrite', s => l.forEach(c => (j === undefined || c.j === j) && s.delete(c.n))); } catch {} }
};
const Kit = {
  // ---------- Sauvegarde ----------
  // Copie locale à chaque enregistrement, copie cloud (privée, par personne) toutes les 15 s au plus.
  store: {
    key: '', doc: null, cloud: null, state: 'attente', busy: false, lastSent: 0, allow: false, onCloud: null,
    local() { try { return JSON.parse(localStorage.getItem(this.key)); } catch { return null; } },
    async init(key) {
      this.key = key;
      const done = s => { this.state = s; this.onCloud?.(s); };
      const use = n => Promise.race([self.claude?.use?.(n) ?? null, new Promise(r => setTimeout(() => r(null), 10000))]);
      try {
        const [db, user] = await Promise.all([use('db'), use('user')]);
        const id = db && user && await user.id();
        if (!id) return done('local');
        this.doc = db.collection('data/users/' + id).doc(key);
        const snap = await this.doc.get();
        if (snap.metadata?.fromCache && !snap.exists) return done('local');
        if (snap.exists) { const d = snap.data(); this.cloud = { t: d.t, s: d.s }; }
        done('ok');
      } catch (e) { console.warn('cloud', e); done('local'); }
    },
    best() { const l = this.local(), c = this.cloud; return !l ? c : !c ? l : c.t > l.t ? c : l; },
    put(obj, force) {
      const rec = { t: Date.now(), s: JSON.stringify(obj, (k, v) => typeof v === 'number' && v % 1 ? Math.round(v * 1000) / 1000 : v) }; if (this.label) rec.l = this.label(obj);
      const jour = new Date().toDateString(), kj = 'academy-jour-' + this.key; try { if (localStorage.getItem(kj) !== jour) { localStorage.setItem(kj, jour); Secours.ranger(this.key, this.local()); } } catch {} // une copie par jour
      const txt = JSON.stringify(rec), ecrire = () => { try { localStorage.setItem(this.key, txt); return 1; } catch { return 0; } };
      if (!ecrire()) { for (const j of ['hospital', 'tower', 'ant', 'fleches', 'sudoku']) try { localStorage.removeItem(j + '-avant'); } catch {} if (!ecrire() && !this.plein) { this.plein = 1; Kit.modal('Sauvegarde impossible', '<p>Ton appareil n’a plus de place pour enregistrer la partie. Libère un peu d’espace, puis reviens dans le jeu.</p>', [['Compris', null, 'go']]); } }
      if (this.state === 'ok' && this.allow && !this.busy && (force || Date.now() - this.lastSent > 15000)) {
        this.busy = true; this.lastSent = Date.now();
        this.doc.set(rec).then(() => { this.cloud = rec; this.err = 0; }, e => { this.err = 1; console.warn('cloud', e); }).finally(() => this.busy = false);
      }
    }
  },
  // ---------- Caméra ----------
  cam: { x: 0, y: 0, z: 1, min: .4, max: 2.6 },
  toWorld(px, py) { const c = this.cam; return [(px - innerWidth / 2) / c.z + c.x, (py - innerHeight / 2) / c.z + c.y]; },
  zoomAt(px, py, k) { const c = this.cam, [a, b] = this.toWorld(px, py); c.z = clamp(c.z * k, c.min, c.max); const [d, e] = this.toWorld(px, py); c.x += a - d; c.y += b - e; this.bound?.(); },
  // on.tap(x,y) ; on.paint(phase,x,y) renvoie true si le geste sert à dessiner ; on.hover(x,y)
  input(cv, on) {
    const P = new Map(); let mode = null, moved = 0, last = null, sx = 0, sy = 0;
    cv.addEventListener('pointerdown', e => {
      cv.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]);
      if (P.size === 1) { moved = 0; sx = e.clientX; sy = e.clientY; mode = e.button === 1 || e.button === 2 ? 'pan' : on.paint?.('start', ...this.toWorld(sx, sy)) ? 'paint' : 'pan'; }
      else if (P.size === 2) { if (mode === 'paint') on.paint('cancel'); mode = 'pinch'; last = null; moved = 99; }
    });
    cv.addEventListener('pointermove', e => {
      const o = P.get(e.pointerId);
      if (!o) return on.hover?.(...this.toWorld(e.clientX, e.clientY));
      const dx = e.clientX - o[0], dy = e.clientY - o[1]; P.set(e.pointerId, [e.clientX, e.clientY]);
      moved = Math.max(moved, Math.hypot(e.clientX - sx, e.clientY - sy));
      if (mode === 'paint') on.paint('move', ...this.toWorld(e.clientX, e.clientY));
      else if (mode === 'pan' && moved > 6) { this.cam.x -= dx / this.cam.z; this.cam.y -= dy / this.cam.z; this.bound?.(); }
      else if (mode === 'pinch' && P.size === 2) {
        const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        if (last) { this.zoomAt(mx, my, d / last[0]); this.cam.x -= (mx - last[1]) / this.cam.z; this.cam.y -= (my - last[2]) / this.cam.z; this.bound?.(); }
        last = [d, mx, my];
      }
    });
    const up = e => {
      if (!P.delete(e.pointerId)) return;
      if (mode === 'paint') on.paint(e.type === 'pointerup' ? 'end' : 'cancel', ...this.toWorld(e.clientX, e.clientY));
      else if (mode === 'pan' && moved <= 6 && e.type === 'pointerup') on.tap?.(...this.toWorld(e.clientX, e.clientY));
      if (!P.size) mode = null; else mode = 'pinch', last = null;
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('wheel', e => { e.preventDefault(); this.zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * .0015)); }, { passive: false });
    addEventListener('keydown', e => {
      if (/SELECT|INPUT/.test(e.target.tagName) || !$('#title').hidden || !$('#modal').hidden) return;
      const s = 60 / this.cam.z, k = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key];
      if (k) { this.cam.x += k[0]; this.cam.y += k[1]; this.bound?.(); e.preventDefault(); }
      else if (e.key === '+' || e.key === '=') this.zoomAt(innerWidth / 2, innerHeight / 2, 1.15);
      else if (e.key === '-') this.zoomAt(innerWidth / 2, innerHeight / 2, 1 / 1.15);
      else if (e.key === 'Escape') on.escape?.();
      else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { this.setSpeed(this.speed ? 0 : 1); e.preventDefault(); }
      else if ('123'.includes(e.key)) this.setSpeed([1, 2, 4][e.key - 1]);
    });
  },
  // ---------- Interface ----------
  speed: 0,
  setSpeed(v) { this.speed = v; document.querySelectorAll('.speed [data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v == v)); },
// ---------- Messages de jeu (règles dans REGLES-DE-JEU.md) ----------
  // pop : dans le décor, là où ça se passe. gain : vers un compteur. banner : événement. say : sous-titre. no : refus, sous le doigt.
  fxs: [], fxq: [], jrn: [], ptr: { x: 0, y: 0, t: -9e9 }, calm: () => matchMedia('(prefers-reduced-motion:reduce)').matches,
  lay(id) { let e = document.getElementById(id); if (!e) { e = document.createElement('div'); e.id = id; const m = $('#modal'), c = id === 'kw' && $('#hud'); (c || m).before(e); if (id === 'kl') e.setAttribute('role', 'status'); } return e; },
  off() { return document.hidden || $('#title') && !$('#title').hidden; },
  jot(m, c = '') { if (this.off()) return; this.jrn.unshift({ d: this.G?.stamp?.() || '', m, c }); this.jrn.length = Math.min(this.jrn.length, 40); },
  live(m) { this.lay('kl').textContent = m; },
  num: t => { const m = /^([+−])(\d(?:[\d\s\u202f\u00a0]*\d)?(?:,\d+)?)(.*)$/.exec(t); return m && [(m[1] === '−' ? -1 : 1) * parseFloat(m[2].replace(/[\s\u202f\u00a0]/g, '').replace(',', '.')), m[3]]; },
  pop(x, y, t, k = 'good', wait = 0) {
    if (this.off()) return; if (wait) return void setTimeout(() => this.pop(x, y, t, k), wait); const now = performance.now(), n = this.num(t);
    if (n) for (const f of this.fxs) { const o = f.n; if (o && o[1] === n[1] && f.k === k && now - f.t0 < 900 && Math.hypot(f.x - x, f.y - y) < 60) { o[0] += n[0]; const v = Math.round(Math.abs(o[0]) * 10) / 10; f.e.firstChild.textContent = (o[0] < 0 ? '−' : '+') + v.toLocaleString('fr-FR') + o[1]; f.t0 = now; return; } } // mêmes gains au même endroit : on additionne
    if (this.fxs.length > 9) this.fxs.shift().e.remove(); const e = document.createElement('div'); e.className = 'pop ' + k; e.innerHTML = `<span>${esc(t)}</span>`; this.lay('kw').append(e); for (const f of this.fxs) if (Math.abs(f.x - x) < 110 / (this.cam.z || 1) && Math.abs(f.y - y) < 40 / (this.cam.z || 1)) f.up += 24; this.fxs.push({ x, y, k, n, e, t0: now, up: 0, u: 0 }); // le nouveau pousse les anciens vers le haut
  },
  drawFx(now) { const c = this.cam, calm = this.calm(); this.fxs = this.fxs.filter(f => { const a = (now - f.t0) / 1700, X = (f.x - c.x) * c.z + innerWidth / 2, Y = (f.y - c.y) * c.z + innerHeight / 2; if (a >= 1 || X < -60 || X > innerWidth + 60 || Y < 0 || Y > innerHeight) { f.e.remove(); return false; } const w = f.w ||= f.e.firstChild.offsetWidth / 2 + 6; f.e.style.transform = `translate(${clamp(X, Math.min(w, innerWidth / 2), Math.max(innerWidth - w, innerWidth / 2))}px,${Y - (f.u += (f.up - f.u) * (calm ? 1 : .25)) - (calm ? 0 : a * 38)}px)`; f.e.style.opacity = a > .7 ? (1 - a) / .3 : 1; return true; }); },
  gain(sel, t, k = 'good') {
    if (this.off()) return; const h = $(sel); if (!h) return; const L = this.lay('kh'), n = [...L.children].filter(e => e.dataset.s === sel).length; if (n > 3) return; const e = document.createElement('div'); e.className = 'pop gn ' + k; e.dataset.s = sel; e.innerHTML = `<span>${esc(t)}</span>`; L.append(e);
    const r = (h.closest('.stats div') || h).getBoundingClientRect(), w = e.offsetWidth / 2, x = clamp(r.left + r.width / 2, w + 6, innerWidth - w - 6); e.style.left = x + 'px'; const base = $('#hud').getBoundingClientRect().bottom + 8; e.style.top = base + 'px'; e.style.setProperty('--fly', r.bottom - base - 30 + 'px'); e.style.animationDelay = n * 700 + 'ms';
    setTimeout(() => { const b = h.closest('.stats div') || h; b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }, n * 700 + 1500); setTimeout(() => e.remove(), n * 700 + 1900);
  },
  banner(t, sub = '', k = '') { if (this.off()) return; this.jot(t + (sub ? (/[!?.]$/.test(t) ? ' ' : '. ') + sub : ''), k); if (this.fxq.length < 4) this.fxq.push([t, sub, k]); if (this.fxq.length === 1) this.nextB(); },
  nextB() { const q = this.fxq[0]; if (!q) return; if (!$('#modal').hidden) return void setTimeout(() => this.nextB(), 500); const [t, sub, k] = q, e = document.createElement('div'); e.className = 'bnr ' + k; e.innerHTML = `<b>${esc(t)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}`; this.lay('kh').append(e); if (!$('#sheet')?.hidden && $('#hud')) e.style.top = $('#hud').getBoundingClientRect().bottom + 6 + 'px'; this.live(t + '. ' + sub); setTimeout(() => e.classList.add('bye'), 1900 + sub.length * 40); setTimeout(() => { e.remove(); this.fxq.shift(); this.nextB(); }, 2200 + sub.length * 40); },
  say(m, k = '') { if (this.off()) return; this.jot(m, k); this.live(m); const L = this.lay('kh'); L.querySelectorAll('.sub').forEach(o => o.remove()); const e = document.createElement('div'), s = $('#sheet'), o = s && !s.hidden; e.className = 'sub ' + k; e.innerHTML = `<span>${esc(m)}</span>`; if (o) e.style.bottom = innerHeight - s.getBoundingClientRect().top + 8 + 'px'; L.append(e); setTimeout(() => e.remove(), 1800 + m.length * 50); },
  no(m) { this.live(m); const L = this.lay('kh'), p = this.ptr; L.querySelectorAll('.nope').forEach(o => o.remove()); const e = document.createElement('div'); e.className = 'pop nope bad'; e.innerHTML = `<span>${esc(m)}</span>`; L.append(e); const w = e.offsetWidth / 2, h = e.offsetHeight; e.style.left = clamp(p.x, w + 8, innerWidth - w - 8) + 'px'; e.style.top = Math.max(120, p.y - h - 26) + 'px'; const b = p.el?.closest?.('button'); if (b) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); } setTimeout(() => e.remove(), 1500 + m.length * 40); },
  toast(m, k = '') { k === 'bad' && performance.now() - this.ptr.t < 500 ? this.no(m) : this.say(m, k); },
  journal() { this.modal('Journal', this.jrn.length ? `<div class="jr">${this.jrn.map(o => `<p class="${o.c}"><small>${esc(o.d)}</small>${esc(o.m)}</p>`).join('')}</div>` : '<p>Rien à raconter pour le moment. Les événements de ta partie apparaîtront ici.</p>', [['Fermer', null, 'go']]); },
  panel: null,
  // render() renvoie le HTML ; le panneau se rafraîchit tout seul quand son contenu change
  sheet(id, title, render) {
    if (this.panel?.id === id && id[0] !== '#') return this.close();
    this.panel = { id, title, render, html: '' }; $('#sheet').hidden = false; $('#sheet h2').textContent = title; this.refresh(true); $('#sheet .in').scrollTop = 0;
    document.querySelectorAll('#bar button').forEach(b => b.setAttribute('aria-expanded', b.dataset.p === id));
  },
  refresh(force) {
    const p = this.panel; if (!p) return; const h = p.render(); if (h === null) return this.close();
    if (!force && (h === p.html || $('#sheet').contains(document.activeElement) && /SELECT|INPUT/.test(document.activeElement.tagName))) return;
    const f = document.activeElement?.closest?.('#sheet [data-a]')?.dataset.a; p.html = h; $('#sheet .in').innerHTML = h;
    if (f) [...document.querySelectorAll('#sheet [data-a]')].find(b => b.dataset.a === f)?.focus({ preventScroll: true });
  },
  close() { this.panel = null; $('#sheet').hidden = true; document.querySelectorAll('#bar button').forEach(b => b.setAttribute('aria-expanded', false)); },
  // Prix d'une carte : verrou (pas encore débloqué), fonds insuffisants (ce qui manque), ou prix normal
  price(cost, have, fmt = eur, lock = '', pre = '') {
    if (lock) return `<em class="lk"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" aria-hidden="true"><path d="M5 11h14v10H5zM8 11V8c0-6 8-6 8 0v3"/></svg>${lock}</em>`;
    return cost <= have ? `<em>${pre}${fmt(cost)}</em>` : `<em class="sh">${pre}${fmt(cost)}</em><span class="fund" aria-hidden="true"><i style="width:${Math.round(clamp(have / cost, 0, 1) * 100)}%"></i></span><small class="sh">Il manque ${fmt(Math.ceil(cost - have))}</small>`;
  },
  // Pictos communs à tous les jeux
  I: { gear: '<path d="M10.2 5.2L10.3 2.3L13.7 2.3L13.8 5.2L15.5 5.9L17.7 4.0L20.0 6.3L18.1 8.5L18.8 10.2L21.7 10.3L21.7 13.7L18.8 13.8L18.1 15.5L20.0 17.7L17.7 20.0L15.5 18.1L13.8 18.8L13.7 21.7L10.3 21.7L10.2 18.8L8.5 18.1L6.3 20.0L4.0 17.7L5.9 15.5L5.2 13.8L2.3 13.7L2.3 10.3L5.2 10.2L5.9 8.5L4.0 6.3L6.3 4.0L8.5 5.9z"/><circle cx="12" cy="12" r="3"/>', home: '<path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', ok: '<path d="M4 13l5 5L20 6"/>', play: '<path d="M7 4l13 8-13 8z"/>', next: '<path d="M4 12h15M13 6l6 6-6 6"/>', prev: '<path d="M20 12H5M11 6l-6 6 6 6"/>', again: '<path d="M20 12a8 8 0 11-2.500-5.800M20 3v5h-5"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', out: '<path d="M10 4H4v16h6M9 12h12M17 8l4 4-4 4"/>', plus: '<path d="M12 5v14M5 12h14"/>', big: '<path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/>', load: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>', turn: '<path d="M4 12a8 8 0 0114-5l2 2M20 4v5h-5M20 12a8 8 0 01-14 5l-2-2M4 20v-5h5"/>', move: '<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>', build: '<path d="M4 20l9-9M11 5l8 8 2-2-3-3V5l-3-2z"/>',
    son: '<path d="M4 9v6h4l5 4V5L8 9zM16.500 9a4 4 0 010 6M19 6.500a8 8 0 010 11"/>', note: '<circle cx="7" cy="18" r="3"/><circle cx="17" cy="16" r="3"/><path d="M10 18V6l10-2v12"/>', voix: '<path d="M4 10v4h3l9 5V5L7 10zM8 14l1.500 6H12M19.500 10v4"/>', amb: '<path d="M3 13c2 0 2-5 4-5s2 10 4 10 2-14 4-14 2 9 4 9h2"/>', book: '<path d="M5 4h12a2 2 0 012 2v14H7a2 2 0 01-2-2zM5 18a2 2 0 012-2h12M9 8h6"/>', aide: '<path d="M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5"/>', auto: '<circle cx="12" cy="12" r="8.500"/><path d="M12 3.500v17M12 7h5M12 11h8M12 15h7"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>', moon: '<path d="M20 14A8.500 8.500 0 0110 4a8.500 8.500 0 1010 10z"/>', cell: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/>', num: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M10 9l3-2v10"/>', trois: '<circle cx="5" cy="12" r="2.500"/><circle cx="12" cy="12" r="2.500"/><circle cx="19" cy="12" r="2.500"/>', star: '<path d="M12 3l2.600 6 6.400.500-4.900 4.200 1.500 6.300-5.600-3.400L6.400 20l1.500-6.300L3 9.500 9.400 9z"/>' },
  ic(n) { return `<svg class="pi" viewBox="0 0 24 24" aria-hidden="true">${this.I[n]}</svg>`; },
  // Chapitres : le jeu s'ouvre petit à petit. L'état vit dans la partie (chap : atteint, 99 : tout ouvert ; chd : heure d'ouverture).
  // list[n] = { n: titre, k: 'choses ouvertes', w: [condition écrite, () => [a, b]], a: ce qui arrive }. calme : temps de jeu entre deux chapitres. grace : temps avant qu'une règle compte.
  chapitres(list, { S, key, calme, grace, ouvre }) {
    const KCH = {}; list.forEach((c, i) => c && c.k.split(' ').forEach(k => KCH[k] = i)); const pas = () => S().chap < 99, vu = n => S().chap >= n, suite = () => pas() ? list[S().chap + 1] : null, connu = v => { try { if (v) localStorage.setItem(key + '-connu', 1); else return !!localStorage.getItem(key + '-connu'); } catch {} };
    return { KCH, pas, vu, suite, la: k => vu(KCH[k] || 0), regle: n => vu(n) && S().t >= (S().chd?.[n] ?? -1e9) + (pas() ? grace : 0), connu,
      avance: () => { const c = suite(), s = S(); if (!c || this.tu || this.panel || s.t < (s.cht ?? -1e9) + calme) return; const [a, b] = c.w[1](); if (a < b) return; const n = ++s.chap; s.cht = (s.chd ??= {})[n] = s.t; if (n > 3) connu(1); ouvre(n, c); },
      bientot: () => { const c = suite(); if (!c) return ''; const [a, b] = c.w[1](); return `<div class="row"><p><b>${a < b ? c.w[0] : 'Très bientôt'}</b> : ${c.a}.<span class="meter" role="img" aria-label="Prochain chapitre"><i style="width:${Math.min(100, a / b * 100)}%"></i></span></p><b>${Math.min(a, b)} / ${b}</b></div>`; },
      depart: (tuto, tout) => connu() ? this.modal('Tu connais déjà ?', '<p>Les choix et les règles arrivent petit à petit. Si tu as déjà joué, tu peux tout ouvrir d’un coup.</p>', [['Pas à pas', tuto, 'go'], ['Tout ouvrir', () => { S().chap = 99; tout(); this.saveNow?.(); }]]) : tuto() };
  },
  icOf(t, c) { for (const [r, i] of [[/recommencer|du début|^Nouvelle|Autre niveau/i, 'again'], [/^(Fermer|Refuser|Plus tard|Pas maintenant|Rester|Annuler)/, 'x'], [/^Laisser/, 'out'], [/^(Continuer|Reprendre|La reprendre|C’est parti|Lancer|Y aller|Repartir|Seconde)/, 'play'], [/^Niveau suivant/, 'next'], [/^(Voir|Admirer|Préparer)/, 'eye'], [/^Construire/, 'build'], [/^Agrandir/, 'big'], [/^Embaucher/, 'plus'], [/^Mettre à jour/, 'load'], [/^(Garder|Compris|Accepter|Fascinant)/, 'ok']]) if (r.test(t)) return i; return c === 'go' ? 'ok' : 'next'; },
  // Réglages : la même fenêtre dans tous les jeux, et le seul endroit où vivent les options. groupes() → [[titre, [{ i picto, t mot, on (interrupteur), r (choix unique), f, stay, no }]]]
  menu(sub, groupes) {
    const was = this.speed, m = $('#modal'), shut = () => { m.hidden = true; m.onclick = m.onkeydown = null; this.setSpeed(was); }; this.setSpeed(0); m.hidden = false; let all = [];
    const draw = at => { all = []; m.innerHTML = `<div role="dialog" aria-modal="true" aria-labelledby="mt" class="reg"><header><h2 id="mt">Réglages</h2><button class="rx" aria-label="Fermer">${this.ic('x')}</button></header>${sub ? `<p class="mute">${esc(sub)}</p>` : ''}${groupes().filter(g => g[1].length).map(([t, l]) => `<h3>${esc(t)}</h3><div class="tl">${l.map(o => { all.push(o); return `<button data-n="${all.length - 1}" class="${o.r ? 'ch' : o.on === undefined ? 'do' : 'sw'}" ${o.on === undefined ? '' : `aria-pressed="${!!o.on}"`} ${o.no ? 'disabled' : ''}>${this.ic(o.i)}<span>${esc(o.t)}</span></button>`; }).join('')}</div>`).join('')}</div>`; (m.querySelector(`[data-n="${at}"]`) || m.querySelector('.rx')).focus({ preventScroll: true }); };
    m.onclick = e => { if (e.target === m || e.target.closest('.rx')) return shut(); const b = e.target.closest('[data-n]'); if (!b) return; const o = all[b.dataset.n]; if (o.on === undefined && !o.stay) { shut(); o.f(); } else { o.f(); draw(b.dataset.n); } };
    m.onkeydown = e => { if (e.key === 'Escape') { e.stopPropagation(); shut(); } }; draw();
  },
  app: !!document.documentElement.dataset.app,
  optSon() { return { i: 'son', t: 'Sons', on: !this.mute, f: () => { this.mute = !this.mute; try { localStorage.setItem('rx-mute', this.mute ? '1' : '0'); } catch {} this.sfx('ok'); } }; },
  modal(title, html, btns) { // btns: [[libellé, fn, classe]]
    const was = this.speed; this.setSpeed(0); const m = $('#modal'); m.hidden = false;
    m.innerHTML = `<div role="dialog" aria-modal="true" aria-labelledby="mt"><h2 id="mt">${esc(title)}</h2>${html}<div class="btns"></div></div>`;
    m.onclick = m.onkeydown = null; btns.forEach(([t, f, c = '', sub = '', ko]) => { const b = document.createElement('button'); b.className = c; b.innerHTML = this.ic(this.icOf(t, c)) + `<span>${esc(t)}${sub ? `<small>${esc(sub)}</small>` : ''}</span>`; if (sub) b.classList.add('two'); b.disabled = !!ko; b.onclick = () => { m.hidden = true; this.setSpeed(was || 1); f?.(); }; m.querySelector('.btns').append(b); });
    m.querySelector('button').focus();
  },
  // ---------- Tuto ----------
  // Une consigne à la fois, une flèche sur la prochaine chose à toucher. Étape : { t (texte ou fonction), at() → sélecteurs dans l'ordre de préférence, ou point du décor [x, y], ok() → fait ?, btn, pause }
  tu: null,
  tuto(who, steps, end) {
    this.tutoOff(); const L = document.createElement('div'); L.id = 'tuto'; L.innerHTML = `<div class="tb"><div class="tw">${who}</div><div><p role="status"></p><div class="tn"></div></div></div><i class="tr" hidden></i><svg class="ta" viewBox="0 0 40 52" hidden aria-hidden="true"><path d="M14 2h12v24h11L20 49 3 26h11z"/></svg>`; $('#modal').before(L); document.body.classList.add('tuto');
    const T = this.tu = { i: -1, L, steps, end, key: '' }, next = () => { if (this.tu !== T) return; if (T.read) { T.read = 0; if (!steps[T.i].garde) this.close(); } T.i++; T.seen = 0; const s = steps[T.i]; if (!s) { this.tutoOff(); return end?.(); } s.in?.(); if (s.pause !== undefined) this.setSpeed(s.pause); if (!s.btn && s.ok?.()) return next(); T.i && this.sfx('ok'); draw(); };
    const draw = () => { const s = steps[T.i]; if (!s) return; const t = T.read ? s.lire : typeof s.t === 'function' ? s.t() : s.t, btn = T.read ? (s.garde ? undefined : 'D’accord') : s.btn, p = L.querySelector('p'); if (p.textContent !== t) p.textContent = t; const id = T.i + (btn || ''); if (T.key !== id) { T.key = id; const n = L.querySelector('.tn'); n.innerHTML = `<b class="halt" ${this.speed ? 'hidden' : ''}>Temps arrêté</b><small>${T.i} sur ${steps.length - 1}</small>${T.i || steps.mini ? '<button class="tq">Passer</button>' : '<button class="tq">Non merci</button>'}${btn ? `<button class="go">${btn}</button>` : ''}`; if (!T.i || steps.length < 3) n.querySelector('small').remove(); n.querySelector('.tq').onclick = () => this.tutoOff(1); if (btn) n.querySelector('.go').onclick = next; } };
    const tick = () => { if (this.tu !== T) return; const s = steps[T.i], off = !$('#modal').hidden || !$('#title').hidden; L.style.visibility = off ? 'hidden' : ''; if (!off) { if (T.read) { if (!this.panel) { if (steps.busy?.()) L.style.visibility = 'hidden'; else next(); } } else if (!s.btn && s.ok?.()) { if (s.lire && this.panel) { T.read = 1; this.sfx('ok'); } else next(); } if (this.tu !== T) return; draw(); if (L.style.visibility !== 'hidden') { L.querySelector('.halt').hidden = !!this.speed; this.tutoAim(T, T.read ? {} : steps[T.i]); } } setTimeout(tick, 150); }; next(); tick();
  },
  tutoAim(T, s) {
    const hud = $('#hud').getBoundingClientRect(), box = T.L.querySelector('.tb'); box.style.top = hud.bottom + 10 + 'px'; document.body.style.setProperty('--tub', box.getBoundingClientRect().bottom + 'px'); let a = s.at?.(), r = null; if (a && typeof a[0] === 'number') { const c = this.cam, x = (a[0] - c.x) * c.z + innerWidth / 2, y = (a[1] - c.y) * c.z + innerHeight / 2; r = { left: x - 24, top: y - 24, width: 48, height: 48, w: 1 }; }
    else if (a) for (const q of [].concat(a)) { const e = q && [...document.querySelectorAll(q)].find(e => e.offsetParent !== null || e.getClientRects().length); if (!e) continue; const k = e.closest('#sheet .in'); if (k && T.last !== e) { const b = e.getBoundingClientRect(), v = k.getBoundingClientRect(); if (b.top < v.top + 50 || b.bottom > v.bottom - 6) e.scrollIntoView({ block: 'center' }); } T.last = e; r = e.getBoundingClientRect(); break; }
    const ring = T.L.querySelector('.tr'), ar = T.L.querySelector('.ta'); ring.hidden = !r; ar.toggleAttribute('hidden', !r); if (!r) return; const b = box.getBoundingClientRect(), up = r.top - 62 < (r.top > b.top ? b.bottom : 0) && r.top + r.height + 60 < innerHeight || r.top < 70; Object.assign(ring.style, { left: r.left - 4 + 'px', top: r.top - 4 + 'px', width: r.width + 8 + 'px', height: r.height + 8 + 'px', borderRadius: r.w ? '50%' : '16px' });
    ar.style.left = clamp(r.left + r.width / 2 - 20, 2, innerWidth - 42) + 'px'; ar.style.top = (up ? r.top + r.height + 6 : r.top - 58) + 'px'; ar.classList.toggle('up', up);
  },
  tutoOff(said) { if (!this.tu) return; const T = this.tu; this.tu = null; T.L.remove(); document.body.classList.remove('tuto'); if (!this.speed) this.setSpeed(1); if (said) { T.steps.quit?.(); if (!T.steps.mini) this.say('Tu peux revoir le tuto quand tu veux, dans les réglages.'); } },
  // ---------- Sons ----------
  mute: false, ac: null, q: 2,
  sfx(n) {
    if (this.mute || !$("#title").hidden) return; const s = { ok: [[660, 0], [880, .08]], cash: [[988, 0], [1319, .06]], no: [[196, 0], [165, .1]], put: [[330, 0]], win: [[523, 0], [659, .1], [784, .2], [1047, .3]], bell: [[1175, 0]], sad: [[330, 0], [277, .14], [220, .28]] }[n]; if (!s) return;
    try {
      const a = this.ac ??= new (self.AudioContext || self.webkitAudioContext)(); if (a.state === 'suspended') a.resume();
      for (const [f, d] of s) { const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + d; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.07, t); g.gain.exponentialRampToValueAtTime(.0008, t + .16); o.connect(g).connect(a.destination); o.start(t); o.stop(t + .18); }
    } catch {}
  },
  // ---------- Démarrage ----------
  // G = {key, fresh(), load(obj), dump(), step(dt), draw(ctx,w,h,time), ui(), resume(obj)->texte, act(a,el), started()}
  boot(G) {
    const cv = $('#c'), ctx = cv.getContext('2d'); let W, H, D;
    const size = () => { D = Math.min(devicePixelRatio || 1, this.q); W = innerWidth; H = innerHeight; cv.width = W * D; cv.height = H * D; }; size(); addEventListener('resize', size);
    this.G = G; const S = this.store, app = document.documentElement.dataset.app; let playing = false, base = 0; S.label = o => G.resume(o);
    const save = f => { if (playing && !G.over?.()) S.put(G.dump(), f); };
    const parse = r => { try { return JSON.parse(r.s); } catch { return null; } };
    // Le choix fait ici vaut aussi pour l'accueil : version en ligne reprise, ou écartée
    const tranche = (c, prise) => { if (typeof Compte !== 'undefined') prise ? Compte.vu(S.key, c.t) : Compte.refuser(S.key, c.t); };
    const start = rec => { const o = rec && parse(rec), c = S.cloud; if (c && rec === c) tranche(c, true); else if (c && c.t > (rec?.t || 0)) tranche(c); base = rec?.t || 0; if (o) G.load(o); else { Secours.ranger(S.key, S.best()); G.fresh(); if (S.state !== 'attente') S.allow = true; } playing = true; S.allow = S.state !== 'attente'; $('#title').hidden = true; $('#hud').hidden = $('#bar').hidden = false; this.close(); this.setSpeed(1); this.tutoOff(); G.started?.(!!o); save(); if (o && G.but) setTimeout(() => { const t = !this.tu && !this.panel && $('#modal').hidden && G.but(); if (t) this.say('Prochain objectif : ' + t); }, 1400); };
    this.restart = () => { save(); Secours.ranger(S.key, S.local()); this.tutoOff(); G.fresh(); G.started?.(false); this.close(); save(true); this.setSpeed(1); };
    this.saveNow = () => save(true);
    const title = () => {
      const r = S.best(), o = r && parse(r); $('#cont').hidden = !o; if (o) $('#cont').textContent = 'Continuer : ' + G.resume(o); $('#new').className = o ? '' : 'go';
      $('#cloud').textContent = { attente: 'Recherche de ta sauvegarde…', ok: 'Sauvegarde automatique, reprise possible sur tes autres appareils.', local: app ? 'Sauvegarde automatique sur cet appareil, même hors ligne.' : 'Sauvegarde automatique dans ce navigateur.' }[S.state];
    };
    S.onCloud = () => {
      if (!playing) return title();
      if (S.cloud && S.cloud.t > base) { const o = parse(S.cloud), c = S.cloud; if (o) return this.modal('Partie plus récente trouvée', `<p>Une partie jouée sur un autre appareil est plus avancée : ${esc(G.resume(o))}.</p>`, [['Reprendre celle-là', () => { tranche(c, true); G.load(o); base = c.t; S.allow = true; G.started?.(true); }, 'go'], ['Garder celle en cours', () => { tranche(c); base = c.t; S.allow = true; save(true); }]]); }
      S.allow = true;
    };
    if (app) { // dans l'app : retour au menu, avec sauvegarde
const home = () => { save(true); location.href = '../'; };
      const b = document.createElement('button'); b.className = 'th'; b.innerHTML = this.ic('home') + '<span>Accueil</span>'; b.onclick = home; $('#title .btns').append(b);
    }
    try { this.mute = localStorage.getItem('rx-mute') === '1'; } catch {}
    this.askNew = () => this.modal('Nouvelle partie ?', '<p>La partie en cours sera remplacée. Une copie reste dans Mon compte, sur l’accueil.</p>', [['Garder ma partie', null, 'go'], ['Tout recommencer', () => this.restart(), 'bad']]);
    { const exit = () => { save(true); location.href = '../'; }, h = document.createElement('div'); h.className = 'speed'; h.innerHTML = `<button id="b-set" aria-label="Réglages">${this.ic('gear')}</button>`; $('#hud .speed').before(h);
      if (this.app) { const a = document.createElement('div'); a.className = 'speed hm'; a.innerHTML = `<button id="b-home" aria-label="Accueil des jeux">${this.ic('home')}</button>`; $('#hud').append(a); a.firstChild.onclick = exit; }
      h.firstChild.onclick = () => { save(true); const r = S.best(), o = r && parse(r); this.menu(o ? G.resume(o) + '. Partie sauvegardée.' : '', () => [['Sons', [this.optSon(), ...(G.opts?.() || [])]], ['Partie', [{ i: 'book', t: 'Journal', f: () => this.journal() }, ...(G.tuto ? [{ i: 'aide', t: 'Tuto', f: () => G.tuto() }] : []), { i: 'again', t: 'Nouvelle partie', f: this.askNew }, ...(this.app ? [{ i: 'home', t: 'Accueil', f: exit }] : [])]]]); }; }
    $('#cont').onclick = () => start(S.best());
    $('#new').onclick = () => { const r = S.best(); if (r && parse(r)) this.modal('Nouvelle partie ?', '<p>Ta partie enregistrée sera remplacée.</p>', [['Garder ma partie', () => this.setSpeed(0)], ['Tout recommencer', () => start(null), 'bad']]); else start(null); };
    document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled && b.tagName !== 'SELECT' && b.tagName !== 'INPUT') { G.act(b.dataset.a, b); this.refresh(true); } });
    document.addEventListener('change', e => { const b = e.target.closest('[data-a]'); if (b && /SELECT|INPUT/.test(b.tagName)) { G.act(b.dataset.a, b); b.blur(); this.refresh(true); } });
    document.querySelectorAll('.speed [data-v]').forEach(b => b.onclick = () => this.setSpeed(+b.dataset.v));
    $('#sheet header button').onclick = () => this.close();
    addEventListener('visibilitychange', async () => {
      if (document.hidden) return save(true);
      if (!playing || S.state !== 'ok') return; S.allow = false; // au retour : une autre machine a-t-elle avancé entre-temps ?
      try { const n = await S.doc.get(), d = n.exists && n.data(); if (d && !n.metadata?.fromCache && d.t > Math.max(base, S.cloud?.t || 0)) { S.cloud = { t: d.t, s: d.s }; base = 0; return S.onCloud(); } } catch {} S.allow = true;
    }); addEventListener('pagehide', () => save(true));
    setInterval(() => { if (!document.hidden && this.speed) save(); }, 5000);
    let last = performance.now(), acc = 0, uiT = 0, slow = 0, cnt = 0; const DT = .1;
    const frame = now => {
      requestAnimationFrame(frame); const raw = now - last, el = Math.min(.1, raw / 1000); last = now;
      if (raw < 250) { slow += raw; if (++cnt === 90) { if (slow / 90 > 27 && this.q > 1 && devicePixelRatio > 1) { this.q = Math.max(1, Math.min(this.q, devicePixelRatio) - .4); size(); } cnt = slow = 0; } } // appareil trop lent : on allège l'image
      acc += el * (playing ? this.speed : G.demo ? 1 : 0); let n = 0; while (acc >= DT && n++ < 12) { G.step(DT); acc -= DT; } if (n >= 12) acc = 0;
      ctx.setTransform(D, 0, 0, D, 0, 0); G.draw(ctx, W, H, now / 1000, acc / DT); if (this.fxs.length) this.drawFx(now);
      if (playing && now - uiT > 250) { uiT = now; G.ui(); this.refresh(); }
    };
    G.fresh(); G.demo && G.demoInit?.(); title(); S.init(G.key);
    self.claude?.hot?.snapshot?.(() => { save(true); return { resume: playing }; });
    const back = d => { if (d?.resume && S.local()) start(S.local()); };
    if (self.claude?.hot?.ready) self.claude.hot.ready(back); else back(self.claude?.hot?.data);
    requestAnimationFrame(frame);
  }
};
for (const v of ['pointerdown', 'pointerup']) addEventListener(v, e => { Kit.ptr = { x: e.clientX, y: e.clientY, t: performance.now(), el: e.target }; }, true);
// Mise à jour de l'app depuis un jeu : on vérifie au lancement, au retour sur l'app et toutes les 15 minutes, puis on propose de recharger.
if (document.documentElement.dataset.app && 'serviceWorker' in navigator) {
  const sw = navigator.serviceWorker, had = !!sw.controller; let ready = false, asked = 0; const check = () => sw.getRegistration('../').then(r => r?.update()).catch(() => {});
  const ask = () => { if (!ready || asked || document.hidden) return; if (!$('#modal').hidden || $('#title') && !$('#title').hidden) return void setTimeout(ask, 4000); asked = 1; Kit.modal('Nouvelle version prête', '<p>Ta partie est sauvegardée, tu la retrouves juste après.</p>', [['Mettre à jour', () => { Kit.saveNow?.(); location.reload(); }, 'go'], ['Plus tard']]); };
  sw.addEventListener('controllerchange', () => { if (!had) return; ready = true; if (document.hidden) location.reload(); else if ($('#title') && !$('#title').hidden && $('#title').querySelector('#new')) location.reload(); else ask(); });
  addEventListener('visibilitychange', () => { if (!document.hidden) check(); else if (ready) { Kit.saveNow?.(); location.reload(); } }); setTimeout(check, 3000); setInterval(check, 9e5);
}
