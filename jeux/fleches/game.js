// Flèches : vider la grille en faisant sortir les flèches dont la voie est libre.
const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]], NOM = ['le haut', 'la droite', 'le bas', 'la gauche'];
let S, L, occ, anim = [], pre = null, hint = -1, foc = -1, dirty = true, geo = {};

// ---------- Générateur ----------
// On pose les flèches dans l'ordre inverse de leur sortie : chacune doit avoir la voie libre parmi celles déjà posées.
// Retirer une flèche ne fait que libérer des cases, donc aucun coup juste ne peut bloquer la grille.
function build(seed, w, h, max, hard) {
  const R = Rx.rng(seed), at = (x, y) => y * w + x, inn = (x, y) => x >= 0 && y >= 0 && x < w && y < h; let best = null;
  const ray = (x, y, d) => { const o = []; for (let u = x + DIR[d][0], v = y + DIR[d][1]; inn(u, v); u += DIR[d][0], v += DIR[d][1]) o.push(at(u, v)); return o; };
  for (let t = 0; t < 10; t++) {
    const oc = new Int16Array(w * h).fill(-1), A = [];
    for (;;) {
      let c = null, cs = -1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (oc[at(x, y)] < 0) for (let d = 0; d < 4; d++) { const bx = x - DIR[d][0], by = y - DIR[d][1]; if (!inn(bx, by) || oc[at(bx, by)] >= 0) continue; const r = ray(x, y, d); if (r.some(i => oc[i] >= 0)) continue; const s = r.length * .8 + R() * 5; if (s > cs) { cs = s; c = [x, y, d, r]; } }
      if (!c) break; const [x, y, d, r] = c, own = new Set(r), p = [[x, y], [x - DIR[d][0], y - DIR[d][1]]], n = 2 + (R() ** 1.4 * (max - 1) | 0), used = new Set(p.map(q => at(...q))); let dir = [-DIR[d][0], -DIR[d][1]];
      while (p.length < n) { const [a, b] = p.at(-1), o = DIR.map(([u, v]) => [a + u, b + v, u, v]).filter(([u, v]) => inn(u, v) && oc[at(u, v)] < 0 && !used.has(at(u, v)) && !own.has(at(u, v))); if (!o.length) break; const f = ([u, v, du, dv]) => DIR.filter(([i, j]) => inn(u + i, v + j) && oc[at(u + i, v + j)] < 0 && !used.has(at(u + i, v + j))).length - (du === dir[0] && dv === dir[1] ? .9 : 0) + R() * 1.6; const q = o.map(e => [f(e), e]).sort((a, b) => a[0] - b[0])[0][1]; p.push([q[0], q[1]]); used.add(at(q[0], q[1])); dir = [q[2], q[3]]; }
      for (const q of p) oc[at(...q)] = A.length; A.push({ d, p: p.reverse(), r });
    }
    // Les cases oubliées rallongent une queue quand ça ne gêne personne
    for (let go = true; go;) { go = false; A.forEach((a, i) => { const [x, y] = a.p[0]; for (const [u, v] of DIR) { const X = x + u, Y = y + v, k = at(X, Y); if (!inn(X, Y) || oc[k] >= 0 || a.r.includes(k) || A.some((b, j) => j > i && b.r.includes(k))) continue; a.p.unshift([X, Y]); oc[k] = i; go = true; return; } }); }
    const holes = oc.filter(v => v < 0).length / oc.length, free = A.filter((a, i) => !a.r.some(k => oc[k] >= 0 && oc[k] !== i)).length / A.length, sc = holes * 3 + Math.abs(free - hard); if (!best || sc < best.sc) best = { sc, A };
  }
  return { w, h, A: best.A };
}
const spec = n => { const w = Math.min(15, 6 + Math.floor(n / 4)); return [w, Math.min(21, Math.round(w * 1.35)), Math.min(17, 4 + n * .4 | 0), Math.max(.14, .5 - n * .012)]; };
function open() { const n = S.day ? 22 : S.lvl, [w, h, m, k] = spec(n); L = build(S.day ? S.day * 7 : 1000 + S.lvl * 97 + (S.salt || 0), w, h, m, k); tint(); occ = new Int16Array(w * h).fill(-1); L.A.forEach((a, i) => { if (!S.out.includes(i)) for (const [x, y] of a.p) occ[y * w + x] = i; }); anim = []; hint = foc = -1; pre = null; ui(); }
function tint() { // voisines de couleurs différentes, pour suivre une flèche à l'œil
  const N = L.A.map(() => new Set()), o = {}; L.A.forEach((a, i) => a.p.forEach(([x, y]) => o[y * L.w + x] = i)); for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) for (const [u, v] of [[1, 0], [0, 1]]) { const a = o[y * L.w + x], b = x + u < L.w && y + v < L.h ? o[(y + v) * L.w + x + u] : undefined; if (a !== undefined && b !== undefined && a !== b) { N[a].add(b); N[b].add(a); } }
  L.A.forEach((a, i) => { const c = [0, 0, 0, 0]; for (const j of N[i]) if (L.A[j].c !== undefined) c[L.A[j].c]++; const m = Math.min(...c), k = [0, 1, 2, 3].filter(q => c[q] === m); a.c = k[i % k.length]; });
}

// ---------- Jeu ----------
const block = i => L.A[i].r.find(k => occ[k] >= 0 && occ[k] !== i), rest = () => L.A.length - S.out.length;
function play(i) {
  if (i < 0 || S.out.includes(i) || S.life <= 0) return; Rx.touched = true; const a = L.A[i], b = block(i); hint = -1;
  if (b === undefined) {
    S.out.push(i); S.red = S.red.filter(r => r !== i); for (const [x, y] of a.p) occ[y * L.w + x] = -1; anim.push({ i, t: 0, ok: 1 }); Kit.sfx('put'); say(`Sortie. Il en reste ${rest()}.`); if (!rest()) setTimeout(win, 650);
  } else { S.life--; S.miss++; if (!S.red.includes(i)) S.red.push(i); anim.push({ i, t: 0, ok: 0, n: a.r.indexOf(b) }); Kit.sfx('no'); navigator.vibrate?.(60); say(`Bloquée. ${S.life} vies.`); if (S.life <= 0) setTimeout(lost, 600); }
  Rx.save(); ui(); kick();
}
const say = t => $('#live').textContent = t;
function win() {
  const perfect = !S.miss && !S.help; S.st.won++; if (perfect) S.st.perf++; Kit.sfx('win'); if (S.day) { Rx.streak(S.st.streak); S.st.dayDone = S.day; } const day = S.day;
  if (!day) S.lvl++; reset(0); Rx.save(true); Kit.modal(perfect ? 'Sans faute !' : 'Grille vidée', `<p>${day ? `Défi du jour réussi. Série : ${S.st.streak.n} jour${S.st.streak.n > 1 ? 's' : ''}.` : `Prochain niveau : ${S.lvl}.`}</p>`, [[day ? 'Reprendre les niveaux' : 'Niveau suivant', open, 'go']]);
}
function lost() { Kit.sfx('sad'); Kit.modal('Plus de gouttes', `<p>Il restait ${rest()} flèches. Astuce : garde le doigt appuyé sur une flèche pour voir où elle va.</p>`, [['Recommencer', () => { const d = S.day; reset(d); open(); Rx.save(); }, 'go'], ['Continuer avec 3 gouttes', () => { S.life = 3; S.help++; ui(); Rx.save(); }]]); }
const reset = d => Object.assign(S, { day: d, out: [], red: [], life: 3, miss: 0, help: 0 });
function giveHint() { const f = L.A.map((_, i) => i).filter(i => !S.out.includes(i) && block(i) === undefined); if (!f.length) return; S.help++; hint = f.sort((a, b) => L.A[b].p.length - L.A[a].p.length)[0]; say(`Essaie la flèche vers ${NOM[L.A[hint].d]}.`); kick(); }
function daily() { const t = Rx.today(); if (S.day) { reset(0); open(); return Rx.save(); } if (S.st.dayDone === t) return Kit.toast('Défi du jour déjà réussi. Le prochain arrive demain.', 'good'); const go = () => { reset(t); open(); Rx.touched = true; Rx.save(); }; S.out.length ? Kit.modal('Passer au défi du jour ?', '<p>Le niveau en cours reprendra du début.</p>', [['Y aller', go, 'go'], ['Rester ici']]) : go(); }
function ui() {
  $('#lvl').textContent = S.day ? 'Défi du jour' : 'Niveau ' + S.lvl; $('#left').textContent = `${rest()} sur ${L.A.length}`; $('#lives').setAttribute('aria-label', `${S.life} gouttes sur 3`);
  $('#lives').innerHTML = [0, 1, 2].map(i => `<svg viewBox="0 0 22 26"><path d="M11 2c5 7 8 10 8 14.500a8 8 0 01-16 0C3 12 6 9 11 2z" fill="${i < S.life ? '#2b9fd8' : 'none'}" stroke="${i < S.life ? '#2b9fd8' : 'var(--mute)'}" stroke-width="2"/></svg>`).join(''); $('#t-day').innerHTML = svg('stat').replace(IC.stat, '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>') + (S.day ? 'Niveaux' : 'Défi du jour'); dirty = true; kick();
}

// ---------- Dessin ----------
const cv = $('#c'), ctx = cv.getContext('2d'); let raf = 0, last = 0; const css = {};
function size() { const b = $('#wrap').getBoundingClientRect(), D = Math.min(devicePixelRatio || 1, 2.5); cv.width = b.width * D; cv.height = b.height * D; geo = { W: b.width, H: b.height, D }; kick(); }
const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
function poly(p, c, w, head, d, u) { if (p.length < 2 && !head) return; ctx.strokeStyle = ctx.fillStyle = c; ctx.lineWidth = w; ctx.lineJoin = ctx.lineCap = 'round'; ctx.beginPath(); p.forEach((q, i) => i ? ctx.lineTo(...q) : ctx.moveTo(...q)); ctx.stroke(); if (head) { const [x, y] = p.at(-1), [a, b] = DIR[d], s = u * .33, h = u * .4; ctx.lineWidth = u * .08; ctx.beginPath(); ctx.moveTo(x + a * h, y + b * h); ctx.lineTo(x - b * s - a * s * .35, y + a * s - b * s * .35); ctx.lineTo(x + b * s - a * s * .35, y - a * s - b * s * .35); ctx.closePath(); ctx.fill(); ctx.stroke(); } }
function slice(p, from, len) { // morceau de chemin, pour faire glisser la flèche
  const o = []; const pt = t => { t = clamp(t, 0, p.length - 1); const i = Math.min(p.length - 2, Math.floor(t)), k = t - i; return [p[i][0] + (p[i + 1][0] - p[i][0]) * k, p[i][1] + (p[i + 1][1] - p[i][1]) * k]; }; o.push(pt(from)); for (let i = Math.floor(from) + 1; i < from + len - 1e-6 && i < p.length; i++) o.push(p[i]); o.push(pt(from + len)); return o; }
function frame(now) {
  raf = 0; const dt = Math.min(.05, (now - last) / 1000); last = now; const { W, H, D } = geo, u = Math.min((W - 26) / L.w, (H - 16) / L.h, 46), ox = (W - u * (L.w - 1)) / 2, oy = (H - u * (L.h - 1)) / 2, X = ([x, y]) => [ox + x * u, oy + y * u]; Object.assign(geo, { u, ox, oy });
  const dark = matchMedia('(prefers-color-scheme:dark)').matches && document.documentElement.dataset.theme !== 'light' || document.documentElement.dataset.theme === 'dark', P = dark ? ['#7fd3c8', '#f2c078', '#8fbcf5', '#c7d0d4'] : ['#0b7a75', '#a8620a', '#2a62b8', '#3d5058'], red = dark ? '#ff8a80' : '#c22f2a', ok = dark ? '#ffffff' : '#0d1f27';
  ctx.setTransform(D, 0, 0, D, 0, 0); ctx.clearRect(0, 0, W, H); ctx.fillStyle = dark ? '#3a5560' : '#c3ced2'; for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) if (occ[y * L.w + x] < 0) { ctx.beginPath(); ctx.arc(ox + x * u, oy + y * u, 1.3, 0, 7); ctx.fill(); }
  const w = Math.max(3, u * .17), busy = new Set(anim.map(a => a.i)); L.A.forEach((a, i) => { if (S.out.includes(i) || busy.has(i)) return; if (i === hint || i === foc) { poly(a.p.map(X), dark ? '#ffc06b66' : '#ffb14e88', w * 2.7, false, a.d, u); } poly(a.p.map(X), S.red.includes(i) ? red : P[a.c], w, true, a.d, u); });
  if (pre !== null && !S.out.includes(pre)) { const a = L.A[pre], b = block(pre), n = b === undefined ? a.r.length : a.r.indexOf(b), h = a.p.at(-1), e = [h[0] + DIR[a.d][0] * (n + (b === undefined ? .7 : .55)), h[1] + DIR[a.d][1] * (n + (b === undefined ? .7 : .55))]; ctx.setLineDash([u * .16, u * .3]); poly([h, e].map(X), b === undefined ? ok : red, w * .8, false); ctx.setLineDash([]); poly(a.p.map(X), ok, w * 1.25, true, a.d, u); if (b !== undefined) { const j = L.A[occ[b]]; poly(j.p.map(X), red, w, true, j.d, u); } }
  for (const m of anim) { const a = L.A[m.i], n = a.p.length - 1, h = a.p.at(-1); const far = 26, full = [...a.p, ...Array.from({ length: far + n }, (_, k) => [h[0] + DIR[a.d][0] * (k + 1), h[1] + DIR[a.d][1] * (k + 1)])].map(X); m.t += dt; if (m.ok) { const s = 9 * m.t + 46 * m.t * m.t; poly(slice(full, s, n), P[a.c], w, true, a.d, u); if (s > a.r.length + n + 3) m.done = 1; } else { const s = Math.sin(Math.min(1, m.t / .32) * Math.PI) * (m.n + .35); poly(slice(full, s, n), red, w, true, a.d, u); if (m.t > .32) m.done = 1; } }
  if (Rx.calm) anim.forEach(m => m.done = 1); anim = anim.filter(m => !m.done); if (anim.length) raf = requestAnimationFrame(frame);
}
Rx.calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---------- Gestes ----------
const near = (px, py) => { let b = -1, bd = .75; L.A.forEach((a, i) => { if (S.out.includes(i)) return; for (let k = 0; k < a.p.length; k++) { const [x, y] = a.p[k], [x2, y2] = a.p[Math.min(k + 1, a.p.length - 1)], gx = (px - geo.ox) / geo.u, gy = (py - geo.oy) / geo.u, l = Math.hypot(x2 - x, y2 - y) || 1, t = clamp(((gx - x) * (x2 - x) + (gy - y) * (y2 - y)) / (l * l), 0, 1), d = Math.hypot(gx - x - (x2 - x) * t, gy - y - (y2 - y) * t); if (d < bd) { bd = d; b = i; } } }); return b; };
let hold = 0, down = -1; const pos = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); down = near(...pos(e)); foc = -1; clearTimeout(hold); hold = setTimeout(() => { hold = 0; pre = down >= 0 ? down : null; kick(); }, 260); };
cv.onpointermove = e => { if (pre === null) return; const n = near(...pos(e)); if (n !== pre) { pre = n >= 0 ? n : pre; kick(); } };
cv.onpointerup = e => { clearTimeout(hold); if (pre !== null || !hold) { pre = null; kick(); } else { const n = near(...pos(e)); if (n === down) play(n); } hold = 0; down = -1; };
cv.onpointercancel = () => { clearTimeout(hold); pre = null; down = -1; kick(); }; cv.oncontextmenu = e => e.preventDefault();
cv.onkeydown = e => { const l = L.A.map((_, i) => i).filter(i => !S.out.includes(i)); if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const k = l.indexOf(foc); foc = l[(k + (e.key === 'ArrowRight' ? 1 : -1) + l.length) % l.length]; const a = L.A[foc]; say(`Flèche de ${a.p.length} cases vers ${NOM[a.d]}, pointe colonne ${a.p.at(-1)[0] + 1}, ligne ${a.p.at(-1)[1] + 1}.`); kick(); } else if (e.key === 'Enter' || e.key === ' ') { const f = foc; foc = -1; play(f); } else if (e.key === 'h') giveHint(); else return; e.preventDefault(); };

$('#b-stat').innerHTML = svg('stat'); $('#b-set').innerHTML = svg('gear'); $('#t-again').innerHTML = svg('again') + 'Recommencer'; $('#t-hint').innerHTML = svg('bulb') + 'Astuce';
$('#t-hint').onclick = () => { Rx.touched = true; giveHint(); }; $('#t-day').onclick = daily; $('#t-again').onclick = () => { if (!S.out.length && !S.miss) return; reset(S.day); open(); Rx.touched = true; Rx.save(); };
new ResizeObserver(size).observe($('#wrap')); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', kick); const themeWatch = new MutationObserver(kick); themeWatch.observe(document.documentElement, { attributes: true });
const Game = { key: 'fleches', dump: () => S, label: o => o.day ? 'Défi du jour' : 'Niveau ' + o.lvl, redraw: () => kick(),
  start(o) { S = { v: 1, lvl: 1, day: 0, out: [], red: [], life: 3, miss: 0, help: 0, ...o, st: { won: 0, perf: 0, streak: {}, dayDone: 0, ...o?.st } }; if (S.day && S.day !== Rx.today()) reset(0); if (S.life <= 0) S.life = 3; open(); if (!o) setTimeout(() => Kit.toast('Touche une flèche dont la voie est libre. Appui long : voir où elle va.'), 500); },
  stats: () => `<table class="tb"><tbody><tr><td>Niveau atteint</td><td>${S.lvl}</td></tr><tr><td>Grilles vidées</td><td>${S.st.won}</td></tr><tr><td>Sans faute ni astuce</td><td>${S.st.perf}</td></tr><tr><td>Défi du jour, série en cours</td><td>${S.st.streak.last >= Rx.yesterday() ? S.st.streak.n : 0}</td></tr><tr><td>Meilleure série</td><td>${S.st.streak.best || 0}</td></tr></tbody></table>`,
  settings: () => `<p><b>Niveau</b> ${S.lvl}</p><div class="seg"><button data-s="lvl:-1" ${S.lvl < 2 || S.day ? 'disabled' : ''}>Précédent</button><button data-s="lvl:1" ${S.day ? 'disabled' : ''}>Passer ce niveau</button></div>`, act: (k, v) => { if (k === 'lvl') { S.lvl = Math.max(1, S.lvl + +v); reset(0); open(); Rx.touched = true; Rx.save(); } } };
geo = { W: 300, H: 400, D: 1 }; Rx.boot(Game); size();
