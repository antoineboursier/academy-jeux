// Socle des jeux de réflexion : sauvegarde, thème, réglages, hasard reproductible.
const IC = { home: '<path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z"/>', gear: '<path d="M10.2 5.2L10.3 2.3L13.7 2.3L13.8 5.2L15.5 5.9L17.7 4.0L20.0 6.3L18.1 8.5L18.8 10.2L21.7 10.3L21.7 13.7L18.8 13.8L18.1 15.5L20.0 17.7L17.7 20.0L15.5 18.1L13.8 18.8L13.7 21.7L10.3 21.7L10.2 18.8L8.5 18.1L6.3 20.0L4.0 17.7L5.9 15.5L5.2 13.8L2.3 13.7L2.3 10.3L5.2 10.2L5.9 8.5L4.0 6.3L6.3 4.0L8.5 5.9z"/><circle cx="12" cy="12" r="3"/>', stat: '<path d="M4 20V11M10 20V4M16 20v-6M21 20H3"/>', undo: '<path d="M4 9h10a6 6 0 010 12H8M4 9l5-5M4 9l5 5"/>', bulb: '<path d="M9 18h6M10 21h4M8 14.500a6.500 6.500 0 118 0c-.8.7-1 1.500-1 2.500H9c0-1-.2-1.800-1-2.500z"/>', again: '<path d="M20 12a8 8 0 11-2.500-5.800M20 3v5h-5"/>' };
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
const Rx = {
  rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; },
  today() { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); },
  yesterday() { const d = new Date(); d.setDate(d.getDate() - 1); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); },
  pref(k, v) { try { if (v === undefined) return localStorage.getItem('rx-' + k); localStorage.setItem('rx-' + k, v); } catch { return null; } },
  theme(v) { if (v !== undefined) this.pref('theme', v); const t = this.pref('theme'), h = document.documentElement; if (t === 'light' || t === 'dark') h.dataset.theme = t; else if (this.host === undefined) return; else if (this.host) h.dataset.theme = this.host; else delete h.dataset.theme; },
  streak(s) { const t = this.today(); if (s.last === t) return; s.n = s.last === this.yesterday() ? (s.n || 0) + 1 : 1; s.last = t; s.best = Math.max(s.best || 0, s.n); },
  touched: false,
  // G : key, start(partie|null), dump(), label(partie), opts() → groupes de réglages, stats() → HTML
  boot(G) {
    this.host = document.documentElement.dataset.theme || ''; this.theme(); Kit.mute = this.pref('mute') === '1';
    const S = Kit.store, parse = r => { try { return JSON.parse(r.s); } catch { return null; } }; S.key = G.key; S.label = o => G.label(o);
    const l = S.local(); let base = l?.t || 0; this.save = f => S.put(G.dump(), f); G.start(l && parse(l));
    const tranche = (c, prise) => { if (typeof Compte !== 'undefined') prise ? Compte.vu(G.key, c.t) : Compte.refuser(G.key, c.t); };
    S.onCloud = () => { const c = S.cloud, o = c && c.t > base && parse(c); if (o && !this.touched) { base = c.t; tranche(c, true); G.start(o); } else if (o) return Kit.modal('Partie plus récente trouvée', `<p>Sur un autre appareil : ${esc(G.label(o))}.</p>`, [['La reprendre', () => { tranche(c, true); base = c.t; S.allow = true; G.start(o); }, 'go'], ['Garder celle-ci', () => { tranche(c); base = c.t; S.allow = true; this.save(true); }]]); S.allow = true; };
    S.init(G.key); addEventListener('visibilitychange', () => { if (document.hidden) { G.hide?.(); if (this.touched) this.save(true); } }); addEventListener('pagehide', () => this.touched && this.save(true)); self.claude?.hot?.snapshot?.(() => { this.save(true); return {}; });
    if (document.documentElement.dataset.app) { const b = document.createElement('button'); b.className = 'ib'; b.setAttribute('aria-label', 'Accueil des jeux'); b.innerHTML = svg('home'); b.onclick = () => { if (this.touched) this.save(true); location.href = '../'; }; $('.head').prepend(b); }
    $('#b-stat').onclick = () => Kit.modal('Statistiques', G.stats(), [['Fermer', null, 'go']]);
    const out = () => { if (this.touched) this.save(true); location.href = '../'; };
    const set = () => Kit.menu('', () => { const t = this.pref('theme') || 'auto'; return [...G.opts(), ['Son et couleurs', [Kit.optSon(), ...[['auto', 'Auto', 'auto'], ['light', 'Clair', 'sun'], ['dark', 'Sombre', 'moon']].map(([k, n, i]) => ({ i, t: n, r: 1, on: t === k, f: () => { this.theme(k); G.redraw?.(); } }))]], ...(Kit.app ? [['Partie', [{ i: 'home', t: 'Accueil', f: out }]]] : [])]; });
    $('#b-set').onclick = set;
  }
};
