// Socle commun : sauvegarde (locale + cloud), caméra tactile/souris, interface, sons.
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const eur = n => Math.round(n).toLocaleString('fr-FR') + ' €';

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
      try { localStorage.setItem(this.key, JSON.stringify(rec)); } catch {}
      if (this.state === 'ok' && this.allow && !this.busy && (force || Date.now() - this.lastSent > 15000)) {
        this.busy = true; this.lastSent = Date.now();
        this.doc.set(rec).then(() => { this.cloud = rec; this.err = 0; }, e => { this.err = 1; console.warn('cloud', e); }).finally(() => this.busy = false);
      }
    }
  },
  // ---------- Transfert : un code à copier, contenant une ou plusieurs parties ----------
  async pack(o) { let b = new TextEncoder().encode(JSON.stringify(o)), k = 'r'; if (self.CompressionStream) { b = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()); k = 'z'; } let t = ''; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); return 'ACADEMY1' + k + btoa(t); },
  async unpack(c) {
    c = c.replace(/\s/g, ''); if (!/^ACADEMY1[rz]/.test(c)) throw 0; let b = Uint8Array.from(atob(c.slice(9)), x => x.charCodeAt(0)); if (c[8] === 'z') b = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    const o = JSON.parse(new TextDecoder().decode(b)), out = {}, safe = (k, v) => typeof v === 'string' ? v.replace(/[<>&"]/g, '') : v; for (const k of ['hospital', 'tower', 'ant', 'fleches', 'sudoku']) if (o[k]?.s) { const d = JSON.parse(o[k].s, safe); if (d && typeof d === 'object') out[k] = { t: Date.now(), s: JSON.stringify(d), l: safe('', String(o[k].l || 'partie importée')) }; } return out;
  },
  // get() renvoie {jeu: sauvegarde} ; set(parties) les enregistre
  async transfer(get, set, only) {
    const mine = get(), names = { hospital: 'Hospital', tower: 'Tower', ant: 'Ant', fleches: 'Flèches', sudoku: 'Sudoku' }, has = Object.keys(mine).length, code = has ? await this.pack(mine) : ''; let found = null;
    this.modal('Transférer mes parties', `${has ? '<p>Copie ton code, puis colle-le ici même sur l’autre appareil ou dans l’app Academy.</p><button id="x-copy" class="go">Copier mon code</button>' : ''}<label for="x-in"><b>Coller un code</b></label><textarea id="x-in" rows="3" spellcheck="false" autocomplete="off"></textarea><button id="x-go">Importer</button><p id="x-msg" role="status"></p>`, [['Fermer', () => this.setSpeed(0)]]);
    const say = t => $('#x-msg').textContent = t; if (has) $('#x-copy').onclick = async () => { try { await navigator.clipboard.writeText(code); say('Code copié.'); } catch { $('#x-in').value = code; $('#x-in').select(); say('Copie le code sélectionné ci-dessus.'); } };
    $('#x-in').oninput = () => { found = null; $('#x-go').textContent = 'Importer'; };
    $('#x-go').onclick = async () => {
      if (found) { set(found); $('#modal').hidden = true; return; }
      try { const o = await this.unpack($('#x-in').value); if (only) for (const k in o) if (k !== only) delete o[k]; const l = Object.keys(o); if (!l.length) throw 0; const old = l.filter(k => mine[k]); found = o; say(`Trouvé : ${l.map(k => `${names[k]} (${o[k].l})`).join(', ')}. ${old.length ? 'Ta partie actuelle de ' + old.map(k => names[k]).join(' et ') + ' sera remplacée.' : ''}`); $('#x-go').textContent = old.length ? 'Remplacer et importer' : 'Confirmer'; } catch { found = null; say(only ? 'Ce code n’est pas valable pour ce jeu.' : 'Ce code n’est pas valable. Vérifie qu’il est complet.'); }
    };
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
    if (this.fxs.length > 9) this.fxs.shift().e.remove(); const e = document.createElement('div'); e.className = 'pop ' + k; e.innerHTML = `<span>${esc(t)}</span>`; this.lay('kw').append(e); for (const f of this.fxs) if (Math.hypot(f.x - x, f.y - y) < 50) f.up += 24; this.fxs.push({ x, y, k, n, e, t0: now, up: 0, u: 0 }); // le nouveau pousse les anciens vers le haut
  },
  drawFx(now) { const c = this.cam, calm = this.calm(); this.fxs = this.fxs.filter(f => { const a = (now - f.t0) / 1700, X = (f.x - c.x) * c.z + innerWidth / 2, Y = (f.y - c.y) * c.z + innerHeight / 2; if (a >= 1 || X < -60 || X > innerWidth + 60 || Y < 0 || Y > innerHeight) { f.e.remove(); return false; } f.e.style.transform = `translate(${clamp(X, 60, innerWidth - 60)}px,${Y - (f.u += (f.up - f.u) * (calm ? 1 : .25)) - (calm ? 0 : a * 38)}px)`; f.e.style.opacity = a > .7 ? (1 - a) / .3 : 1; return true; }); },
  gain(sel, t, k = 'good') {
    if (this.off()) return; const h = $(sel); if (!h) return; const L = this.lay('kh'), n = [...L.children].filter(e => e.dataset.s === sel).length; if (n > 3) return; const e = document.createElement('div'); e.className = 'pop gn ' + k; e.dataset.s = sel; e.innerHTML = `<span>${esc(t)}</span>`; L.append(e);
    const r = (h.closest('.stats div') || h).getBoundingClientRect(), w = e.offsetWidth / 2, x = clamp(r.left + r.width / 2, w + 6, innerWidth - w - 6); e.style.left = x + 'px'; const base = $('#hud').getBoundingClientRect().bottom + 8; e.style.top = base + 'px'; e.style.setProperty('--fly', r.bottom - base - 30 + 'px'); e.style.animationDelay = n * 700 + 'ms';
    setTimeout(() => { const b = h.closest('.stats div') || h; b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }, n * 700 + 1500); setTimeout(() => e.remove(), n * 700 + 1900);
  },
  banner(t, sub = '', k = '') { if (this.off()) return; this.jot(t + (sub ? (/[!?.]$/.test(t) ? ' ' : '. ') + sub : ''), k); if (this.fxq.length < 4) this.fxq.push([t, sub, k]); if (this.fxq.length === 1) this.nextB(); },
  nextB() { const q = this.fxq[0]; if (!q) return; if (!$('#modal').hidden) return void setTimeout(() => this.nextB(), 500); const [t, sub, k] = q, e = document.createElement('div'); e.className = 'bnr ' + k; e.innerHTML = `<b>${esc(t)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}`; this.lay('kh').append(e); this.live(t + '. ' + sub); setTimeout(() => e.classList.add('bye'), 1900 + sub.length * 40); setTimeout(() => { e.remove(); this.fxq.shift(); this.nextB(); }, 2200 + sub.length * 40); },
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
  modal(title, html, btns) { // btns: [[libellé, fn, classe]]
    const was = this.speed; this.setSpeed(0); const m = $('#modal'); m.hidden = false;
    m.innerHTML = `<div role="dialog" aria-modal="true" aria-labelledby="mt"><h2 id="mt">${esc(title)}</h2>${html}<div class="btns"></div></div>`;
    btns.forEach(([t, f, c = '', sub = '', ko]) => { const b = document.createElement('button'); b.textContent = t; b.className = c; if (sub) { b.classList.add('two'); const s = document.createElement('small'); s.textContent = sub; b.append(s); } b.disabled = !!ko; b.onclick = () => { m.hidden = true; this.setSpeed(was || 1); f?.(); }; m.querySelector('.btns').append(b); });
    m.querySelector('button').focus();
  },
  // ---------- Tuto ----------
  // Une consigne à la fois, une flèche sur la prochaine chose à toucher. Étape : { t (texte ou fonction), at() → sélecteurs dans l'ordre de préférence, ou point du décor [x, y], ok() → fait ?, btn, pause }
  tu: null,
  tuto(who, steps, end) {
    this.tutoOff(); const L = document.createElement('div'); L.id = 'tuto'; L.innerHTML = `<div class="tb"><div class="tw">${who}</div><div><p role="status"></p><div class="tn"></div></div></div><i class="tr" hidden></i><svg class="ta" viewBox="0 0 40 52" hidden aria-hidden="true"><path d="M14 2h12v24h11L20 49 3 26h11z"/></svg>`; $('#modal').before(L); document.body.classList.add('tuto');
    const T = this.tu = { i: -1, L, steps, end, key: '' }, next = () => { if (this.tu !== T) return; T.i++; T.seen = 0; const s = steps[T.i]; if (!s) { this.tutoOff(); return end?.(); } s.in?.(); if (s.pause !== undefined) this.setSpeed(s.pause); if (!s.btn && s.ok?.()) return next(); T.i && this.sfx('ok'); draw(); };
    const draw = () => { const s = steps[T.i]; if (!s) return; const t = typeof s.t === 'function' ? s.t() : s.t, p = L.querySelector('p'); if (p.textContent !== t) p.textContent = t; const id = T.i + (s.btn || ''); if (T.key !== id) { T.key = id; const n = L.querySelector('.tn'); n.innerHTML = `<small>${T.i} sur ${steps.length - 1}</small>${T.i ? '<button class="tq">Passer</button>' : '<button class="tq">Non merci</button>'}${s.btn ? `<button class="go">${s.btn}</button>` : ''}`; if (!T.i) n.querySelector('small').remove(); n.querySelector('.tq').onclick = () => this.tutoOff(1); if (s.btn) n.querySelector('.go').onclick = next; } };
    const tick = () => { if (this.tu !== T) return; const s = steps[T.i], off = !$('#modal').hidden || !$('#title').hidden; L.style.visibility = off ? 'hidden' : ''; if (!off) { if (!s.btn && s.ok?.()) next(); if (this.tu !== T) return; draw(); this.tutoAim(T, steps[T.i]); } setTimeout(tick, 150); }; next(); tick();
  },
  tutoAim(T, s) {
    const hud = $('#hud').getBoundingClientRect(), box = T.L.querySelector('.tb'); box.style.top = hud.bottom + 10 + 'px'; let a = s.at?.(), r = null; if (a && typeof a[0] === 'number') { const c = this.cam, x = (a[0] - c.x) * c.z + innerWidth / 2, y = (a[1] - c.y) * c.z + innerHeight / 2; r = { left: x - 24, top: y - 24, width: 48, height: 48, w: 1 }; }
    else if (a) for (const q of [].concat(a)) { const e = q && [...document.querySelectorAll(q)].find(e => e.offsetParent !== null || e.getClientRects().length); if (!e) continue; const k = e.closest('#sheet .in'); if (k && T.last !== e) { const b = e.getBoundingClientRect(), v = k.getBoundingClientRect(); if (b.top < v.top + 50 || b.bottom > v.bottom - 6) e.scrollIntoView({ block: 'center' }); } T.last = e; r = e.getBoundingClientRect(); break; }
    const ring = T.L.querySelector('.tr'), ar = T.L.querySelector('.ta'); ring.hidden = !r; ar.toggleAttribute('hidden', !r); if (!r) return; const b = box.getBoundingClientRect(), up = r.top - 62 < (r.top > b.top ? b.bottom : 0) && r.top + r.height + 60 < innerHeight || r.top < 70; Object.assign(ring.style, { left: r.left - 4 + 'px', top: r.top - 4 + 'px', width: r.width + 8 + 'px', height: r.height + 8 + 'px', borderRadius: r.w ? '50%' : '16px' });
    ar.style.left = clamp(r.left + r.width / 2 - 20, 2, innerWidth - 42) + 'px'; ar.style.top = (up ? r.top + r.height + 6 : r.top - 58) + 'px'; ar.classList.toggle('up', up);
  },
  tutoOff(said) { if (!this.tu) return; const T = this.tu; this.tu = null; T.L.remove(); document.body.classList.remove('tuto'); if (!this.speed) this.setSpeed(1); if (said) { T.steps.quit?.(); this.say('Tu peux revoir le tuto quand tu veux, dans le menu.'); } },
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
    const start = rec => { const o = rec && parse(rec); base = rec?.t || 0; if (o) G.load(o); else { G.fresh(); if (S.state !== 'attente') S.allow = true; } playing = true; S.allow = S.state !== 'attente'; $('#title').hidden = true; $('#hud').hidden = $('#bar').hidden = false; this.close(); this.setSpeed(1); this.tutoOff(); G.started?.(!!o); save(); };
    this.restart = () => { this.tutoOff(); G.fresh(); G.started?.(false); this.close(); save(true); this.setSpeed(1); };
    this.saveNow = () => save(true);
    const title = () => {
      const r = S.best(), o = r && parse(r); $('#cont').hidden = !o; if (o) $('#cont').textContent = 'Continuer : ' + G.resume(o); $('#new').className = o ? '' : 'go';
      $('#cloud').textContent = { attente: 'Recherche de ta sauvegarde…', ok: 'Sauvegarde automatique, reprise possible sur tes autres appareils.', local: app ? 'Sauvegarde automatique sur cet appareil, même hors ligne.' : 'Sauvegarde automatique dans ce navigateur.' }[S.state];
    };
    S.onCloud = () => {
      if (!playing) return title();
      if (S.cloud && S.cloud.t > base) { const o = parse(S.cloud), c = S.cloud; if (o) return this.modal('Partie plus récente trouvée', `<p>Une partie jouée sur un autre appareil est plus avancée : ${esc(G.resume(o))}.</p>`, [['Reprendre celle-là', () => { G.load(o); base = c.t; S.allow = true; G.started?.(true); }, 'go'], ['Garder celle en cours', () => { S.allow = true; }]]); }
      S.allow = true;
    };
    { const b = document.createElement('button'); b.id = 'xfer'; b.textContent = 'Transférer ma partie'; $('#title .btns').append(b); b.onclick = () => this.transfer(() => { const r = S.best(); return r && parse(r) ? { [G.key]: { l: G.resume(parse(r)), ...r } } : {}; }, o => { try { localStorage.setItem(G.key, JSON.stringify(o[G.key])); } catch {} title(); }, G.key); }
    if (app) { // dans l'app : retour au menu, avec sauvegarde
const home = () => { save(true); location.href = '../'; };
      const b = document.createElement('button'); b.textContent = 'Menu'; b.onclick = home; $('#title .btns').append(b);
    }
    // Menu de la partie : reprendre, recommencer, sortir. Le même dans tous les jeux de gestion
    this.askNew = () => this.modal('Nouvelle partie ?', '<p>La partie en cours sera effacée. Tu peux d’abord la garder avec un code, dans « Transférer ».</p>', [['Garder ma partie', null, 'go'], ['Tout recommencer', () => this.restart(), 'bad']]);
    { const h = document.createElement('div'); h.className = 'speed'; h.innerHTML = '<button aria-label="Menu de la partie"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" style="display:block;margin:auto" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>'; $('#hud .speed').before(h);
      h.firstChild.onclick = () => { save(true); const r = S.best(), o = r && parse(r); this.modal('Partie en cours', `<p>${o ? esc(G.resume(o)) + '. ' : ''}Elle est sauvegardée.</p>`, [['Reprendre', null, 'go'], ['Journal', () => this.journal()], ...(G.tuto ? [['Tuto', () => G.tuto()]] : []), ['Nouvelle partie', this.askNew], ...(document.documentElement.dataset.app ? [['Tous les jeux', () => { save(true); location.href = '../'; }]] : [])]); }; }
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
