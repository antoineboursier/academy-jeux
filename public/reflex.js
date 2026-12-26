// Socle des jeux de réflexion : sauvegarde, thème, réglages, hasard reproductible.
const IC = { home: '<path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z"/>', gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2.100 2.100M16.600 16.600l2.100 2.100M18.700 5.300l-2.100 2.100M7.400 16.600l-2.100 2.100"/>', stat: '<path d="M4 20V11M10 20V4M16 20v-6M21 20H3"/>', undo: '<path d="M4 9h10a6 6 0 010 12H8M4 9l5-5M4 9l5 5"/>', bulb: '<path d="M9 18h6M10 21h4M8 14.500a6.500 6.500 0 118 0c-.8.7-1 1.500-1 2.500H9c0-1-.2-1.800-1-2.500z"/>', again: '<path d="M20 12a8 8 0 11-2.500-5.800M20 3v5h-5"/>' };
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
const Rx = {
  rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; },
  today() { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); },
  yesterday() { const d = new Date(); d.setDate(d.getDate() - 1); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); },
  pref(k, v) { try { if (v === undefined) return localStorage.getItem('rx-' + k); localStorage.setItem('rx-' + k, v); } catch { return null; } },
  theme(v) { if (v !== undefined) this.pref('theme', v); const t = this.pref('theme'), h = document.documentElement; if (t === 'light' || t === 'dark') h.dataset.theme = t; else if (this.host === undefined) return; else if (this.host) h.dataset.theme = this.host; else delete h.dataset.theme; },
  streak(s) { const t = this.today(); if (s.last === t) return; s.n = s.last === this.yesterday() ? (s.n || 0) + 1 : 1; s.last = t; s.best = Math.max(s.best || 0, s.n); },
  touched: false,
  // G : key, start(partie|null), dump(), label(partie), settings() → HTML, act(nom, valeur), stats() → HTML
  boot(G) {
    this.host = document.documentElement.dataset.theme || ''; this.theme(); Kit.mute = this.pref('mute') === '1';
    const S = Kit.store, parse = r => { try { return JSON.parse(r.s); } catch { return null; } }; S.key = G.key; S.label = o => G.label(o);
    const l = S.local(); let base = l?.t || 0; this.save = f => S.put(G.dump(), f); G.start(l && parse(l));
    S.onCloud = () => { const c = S.cloud, o = c && c.t > base && parse(c); if (o && !this.touched) { base = c.t; G.start(o); } else if (o) return Kit.modal('Partie plus récente trouvée', `<p>Sur un autre appareil : ${esc(G.label(o))}.</p>`, [['La reprendre', () => { base = c.t; S.allow = true; G.start(o); }, 'go'], ['Garder celle-ci', () => { S.allow = true; this.save(true); }]]); S.allow = true; };
    S.init(G.key); addEventListener('visibilitychange', () => { if (document.hidden) { G.hide?.(); if (this.touched) this.save(true); } }); addEventListener('pagehide', () => this.touched && this.save(true)); self.claude?.hot?.snapshot?.(() => { this.save(true); return {}; });
    if (document.documentElement.dataset.app) { const b = document.createElement('button'); b.className = 'ib'; b.setAttribute('aria-label', 'Menu Academy'); b.innerHTML = svg('home'); b.onclick = () => { if (this.touched) this.save(true); location.href = '../'; }; $('.head').prepend(b); }
    $('#b-stat').onclick = () => Kit.modal('Statistiques', G.stats(), [['Fermer', null, 'go']]);
    const set = () => { const t = this.pref('theme') || 'auto'; Kit.modal('Réglages', `<div id="set">${G.settings()}<p><b>Thème</b></p><div class="seg">${[['auto', 'Auto'], ['light', 'Clair'], ['dark', 'Sombre']].map(([k, n]) => `<button data-s="theme:${k}" aria-pressed="${t === k}">${n}</button>`).join('')}</div><p><b>Sons</b></p><div class="seg"><button data-s="mute:0" aria-pressed="${!Kit.mute}">Activés</button><button data-s="mute:1" aria-pressed="${Kit.mute}">Coupés</button></div><button data-s="xfer:1" style="width:100%;margin-top:14px">Transférer mes parties</button></div>`, [['Fermer', null, 'go']]); $('#set').onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; const [k, v] = b.dataset.s.split(':'); if (k === 'theme') this.theme(v); else if (k === 'mute') { Kit.mute = v === '1'; this.pref('mute', v); } else if (k === 'xfer') { this.save(true); return Kit.transfer(() => { const r = S.local(); return r ? { [G.key]: r } : {}; }, o => { try { localStorage.setItem(G.key, JSON.stringify(o[G.key])); } catch {} base = o[G.key].t; G.start(parse(o[G.key])); this.touched = true; }, G.key); } else G.act(k, v); if ($('#set')) set(); G.redraw?.(); }; };
    $('#b-set').onclick = set;
  }
};
