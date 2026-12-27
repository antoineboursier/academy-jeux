// Flèches : vider la grille en faisant sortir les flèches dont la voie est libre.
const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]], NOM = ['le haut', 'la droite', 'le bas', 'la gauche'];
let S, L, occ, view = { z: 1, x: 0, y: 0 }, anim = [], pre = null, hint = -1, foc = -1, dirty = true, geo = {};

// ---------- Générateur ----------
// On pose les flèches dans l'ordre inverse de leur sortie : chacune doit avoir la voie libre parmi celles déjà posées.
// Retirer une flèche ne fait que libérer des cases, donc aucun coup juste ne peut bloquer la grille.
// hard (0 à 1) : chaque nouvelle flèche se met en travers de celles qui pouvaient sortir, de préférence loin de leur pointe et jamais dans le même sens. On évite ainsi les piles qui partent d'un coup.
function one(R,w,h,max,hard){
 const N=w*h,at=(x,y)=>y*w+x,inn=(x,y)=>x>=0&&y>=0&&x<w&&y<h,oc=new Int16Array(N).fill(-1),A=[],open=[],on=Array.from({length:N},()=>[]);
 const len=(x,y,d)=>{let n=0;for(let u=x+DIR[d][0],v=y+DIR[d][1];inn(u,v);u+=DIR[d][0],v+=DIR[d][1]){if(oc[at(u,v)]>=0)return-1;n++}return n},cut=k=>{let n=0;for(const i of on[k])if(open[i]){const p=A[i].p.at(-1),D=Math.abs(k%w-p[0])+Math.abs((k/w|0)-p[1]);n+=Math.min(1.4,.25+D*.25)}return n},same=(k,d)=>{let n=0;for(const i of on[k])if(open[i]&&A[i].d===d)n++;return n};
 let lh=[w/2,h/2];
 for(;;){
  let c=null,cs=-1e9;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(oc[at(x,y)]<0)for(let d=0;d<4;d++){const bx=x-DIR[d][0],by=y-DIR[d][1];if(!inn(bx,by)||oc[at(bx,by)]>=0)continue;const l=len(x,y,d);if(l<0)continue;const k0=at(x,y),k1=at(bx,by),q=Math.min(3,cut(k0)+cut(k1)),st=same(k0,d);if(!q&&l<hard*4-1&&A.length>3)continue;
   const s=Math.min(l,18)*.8+R()*5+hard*(24*q-120*st-((d%2?y<1||y>h-2:x<1||x>w-2)?30:0)+Math.min(14,Math.abs(x-lh[0])+Math.abs(y-lh[1]))*.9);if(s>cs){cs=s;c=[x,y,d]}}
  if(!c||hard>.4&&cs<-75)break;const[x,y,d]=c,r=[];lh=[x,y];for(let u=x+DIR[d][0],v=y+DIR[d][1];inn(u,v);u+=DIR[d][0],v+=DIR[d][1])r.push(at(u,v));
  const own=new Set(r),p=[[x,y],[x-DIR[d][0],y-DIR[d][1]]],n=2+(R()**(1.4-hard*.35)*(max-1)|0),used=new Set(p.map(q=>at(...q)));let dir=[-DIR[d][0],-DIR[d][1]];
  const ex=(u,v)=>{let n=0;for(const[i,j]of DIR)if(inn(u+i,v+j)&&oc[at(u+i,v+j)]<0&&!used.has(at(u+i,v+j))&&!own.has(at(u+i,v+j)))n++;return n};
  while(p.length<n){const[a,b]=p.at(-1);let best=null,bs=1e9;for(const[u,v]of DIR){const X=a+u,Y=b+v;if(!inn(X,Y))continue;const k=at(X,Y);if(oc[k]>=0||used.has(k)||own.has(k))continue;const e=ex(X,Y),s=(e===0?6:e)*(1-hard*.45)-(u===dir[0]&&v===dir[1]?.9:0)+R()*1.6-hard*4*Math.min(2,cut(k));if(s<bs){bs=s;best=[X,Y,u,v]}}if(!best)break;p.push([best[0],best[1]]);used.add(at(best[0],best[1]));dir=[best[2],best[3]]}
  for(const k of used){oc[k]=A.length;for(const i of on[k])open[i]=0}for(const k of r)on[k].push(A.length);open.push(1);A.push({d,p:p.reverse(),r});
 }
 const last=new Int16Array(N).fill(-1);A.forEach((b,j)=>b.r.forEach(k=>last[k]=j));
 for(let go=true;go;){go=false;A.forEach((a,i)=>{const[x,y]=a.p[0];for(const[u,v]of DIR){const X=x+u,Y=y+v,k=at(X,Y);if(!inn(X,Y)||oc[k]>=0||last[k]>=i)continue;a.p.unshift([X,Y]);oc[k]=i;go=true;return}})}
 // Les trous restants reçoivent des flèches glissées au milieu de l'ordre de sortie : après celles dont elles barrent la voie, avant celles qui barrent la leur
 for(let t=0;t<60;t++){last.fill(-1);A.forEach((b,j)=>b.r.forEach(k=>last[k]=j));let B=null;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(oc[at(x,y)]<0&&(N<200||R()<150/N))for(let d=0;d<4;d++){let lo=N,k0=-1,sm=0;const r=[];for(let u=x+DIR[d][0],v=y+DIR[d][1];inn(u,v);u+=DIR[d][0],v+=DIR[d][1]){const j=oc[at(u,v)];r.push(at(u,v));if(j>=0){if(k0<0){k0=j;sm=A[j].d===d}if(j<lo)lo=j}}
   if(last[at(x,y)]>=lo)continue;const own=new Set(r),p=[[x,y]],used=new Set([at(x,y)]);let dx=-DIR[d][0],dy=-DIR[d][1];while(p.length<max+4){const[a,b]=p.at(-1);let q=null,qs=9;for(const[u,v]of p.length<2?[[dx,dy]]:DIR){const X=a+u,Y=b+v,k=at(X,Y);if(!inn(X,Y)||oc[k]>=0||used.has(k)||own.has(k)||last[k]>=lo)continue;let e=0;for(const[i,j]of DIR)if(inn(X+i,Y+j)&&oc[at(X+i,Y+j)]<0&&!used.has(at(X+i,Y+j)))e++;const s=e+R()*.8;if(s<qs){qs=s;q=[X,Y]}}if(!q)break;p.push(q);used.add(at(...q))}
   if(p.length<2)continue;const s=Math.min(p.length,14)+(k0>=0?5:0)-(sm?7*hard:0)+R();if(!B||s>B.s)B={s,p,d,r,lo}}
  if(!B)break;const z=Math.min(B.lo,A.length);A.splice(z,0,{d:B.d,p:B.p.reverse(),r:B.r});oc.fill(-1);A.forEach((a,i)=>a.p.forEach(q=>oc[at(...q)]=i))}
 return{w,h,A,oc};
}
// On joue la grille à blanc pour la mesurer : départs possibles à chaque instant, piles de même sens, distance entre une flèche et celle qui la bloque
function mes({w,h,A,oc}){const n=A.length,bl=A.map((a,i)=>{const s=[];for(const k of a.r){const j=oc[k];if(j>=0&&j!==i&&!s.includes(j))s.push(j)}return s});const gone=new Uint8Array(n);let F=0,st=0,ds=0,lk=0,ro=0,rr=Rx.rng(7);
 for(let t=0;t<n;t++){const f=[];for(let i=0;i<n;i++)if(!gone[i]&&bl[i].every(j=>gone[j]))f.push(i);if(!f.length)return null;F+=f.length;const j=f[rr()*f.length|0];gone[j]=1;for(let i=0;i<n;i++)if(!gone[i]&&bl[i].includes(j)&&bl[i].every(q=>gone[q])){lk++;const a=A[i].p.at(-1),b=A[j].p.at(-1),D=Math.hypot(a[0]-b[0],a[1]-b[1]);ds+=D;if(A[i].d===A[j].d&&D<8)st++}}
 for(let i=0;i<n;i++)if(bl[i].length){ro+=A[i].r.findIndex(k=>oc[k]>=0&&oc[k]!==i)}
 return{n,free:F/n,stack:st/Math.max(1,lk),dist:ds/Math.max(1,lk)/Math.hypot(w,h)*100,len:A.reduce((a,b)=>a+b.p.length,0)/n,max:Math.max(...A.map(a=>a.p.length)),look:ro/n,nb:bl.reduce((a,b)=>a+b.length,0)/n,holes:oc.filter(v=>v<0).length/oc.length*100}}
const val = (m, hard) => -m.free * .35 - m.stack * 14 * hard + Math.min(4, m.look) * 1.5 * hard + m.dist * .05 + m.nb * 1.2 * hard - m.holes * .14 * (.4 + hard) + m.n * .07 * hard;
function build(seed, w, h, max, hard, tries) { const R = Rx.rng(seed); let b = null; for (let i = 0; i < tries; i++) { const G = one(R, w, h, max, hard), m = mes(G), v = m ? val(m, hard) : -1e9; if (!b || v > b.v) b = { v, G }; } return { w, h, A: b.G.A }; }
// La difficulté monte vite et longtemps : grille plus grande, flèches plus longues et plus emmêlées. Un pic tous les 5 niveaux, puis on souffle.
const eff = n => 1.7 * (n + (n % 5 === 0 ? 2 : n % 5 === 1 && n > 5 ? -1.5 : 0)), spec = n => { const e = eff(n), w = Math.min(30, Math.round(5 + e * .42)); return [w, Math.min(42, Math.round(w * 1.38)), Math.min(40, 4 + e * .42 | 0), Math.min(1, e / 22), e < 8 ? 10 : w > 24 ? 10 : w > 18 ? 14 : 24]; };
const RANG = [[5, 'Échauffement'], [10, 'Facile'], [17, 'Moyen'], [26, 'Corsé'], [38, 'Difficile'], [55, 'Expert']], rang = n => RANG.find(r => eff(n) < r[0])?.[1] || 'Extrême';
function open() { const n = S.day ? 14 : S.lvl, [w, h, m, k, t] = spec(n); L = build(S.day ? S.day * 7 : 1000 + S.lvl * 97 + (S.salt || 0), w, h, m, k, t); Object.assign(view, { z: 1, x: 0, y: 0 }); tint(); occ = new Int16Array(w * h).fill(-1); L.A.forEach((a, i) => { if (!S.out.includes(i)) for (const [x, y] of a.p) occ[y * w + x] = i; }); anim = []; hint = foc = -1; pre = null; ui(); }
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
  if (!day) S.lvl++; reset(0); Rx.save(true); Kit.modal(perfect ? 'Sans faute !' : 'Grille vidée', `<p>${day ? `Défi du jour réussi. Série : ${S.st.streak.n} jour${S.st.streak.n > 1 ? 's' : ''}.` : `Prochain niveau : ${S.lvl}, ${rang(S.lvl).toLowerCase()}.${rang(S.lvl) !== rang(S.lvl - 1) && eff(S.lvl) > eff(S.lvl - 1) ? ' Ça se corse.' : ''}`}</p>`, [[day ? 'Reprendre les niveaux' : 'Niveau suivant', open, 'go']]);
}
function lost() { Kit.sfx('sad'); Kit.modal('Plus de gouttes', `<p>Il restait ${rest()} flèches. Astuce : garde le doigt appuyé sur une flèche pour voir où elle va.</p>`, [['Recommencer', () => { const d = S.day; reset(d); open(); Rx.save(); }, 'go'], ['Continuer avec 3 gouttes', () => { S.life = 3; S.help++; ui(); Rx.save(); }]]); }
const reset = d => Object.assign(S, { day: d, out: [], red: [], life: 3, miss: 0, help: 0 });
function giveHint() { const f = L.A.map((_, i) => i).filter(i => !S.out.includes(i) && block(i) === undefined); if (!f.length) return; S.help++; hint = f.sort((a, b) => L.A[b].p.length - L.A[a].p.length)[0]; say(`Essaie la flèche vers ${NOM[L.A[hint].d]}.`); { const [x, y] = L.A[hint].p.at(-1), a = geo.ox + x * geo.u, b = geo.oy + y * geo.u; if (a < 30 || b < 30 || a > geo.W - 30 || b > geo.H - 30) { view.x += geo.W / 2 - a; view.y += geo.H / 2 - b; } } kick(); }
function daily() { const t = Rx.today(); if (S.day) { reset(0); open(); return Rx.save(); } if (S.st.dayDone === t) return Kit.toast('Défi du jour déjà réussi. Le prochain arrive demain.', 'good'); const go = () => { reset(t); open(); Rx.touched = true; Rx.save(); }; S.out.length ? Kit.modal('Passer au défi du jour ?', '<p>Le niveau en cours reprendra du début.</p>', [['Y aller', go, 'go'], ['Rester ici']]) : go(); }
function ui() {
  $('#lvl').textContent = S.day ? 'Défi du jour' : `Niveau ${S.lvl}, ${rang(S.lvl).toLowerCase()}`; $('#left').textContent = `${rest()} sur ${L.A.length}`; $('#lives').setAttribute('aria-label', `${S.life} gouttes sur 3`);
  $('#lives').innerHTML = [0, 1, 2].map(i => `<svg viewBox="0 0 22 26"><path d="M11 2c5 7 8 10 8 14.500a8 8 0 01-16 0C3 12 6 9 11 2z" fill="${i < S.life ? '#2b9fd8' : 'none'}" stroke="${i < S.life ? '#2b9fd8' : 'var(--mute)'}" stroke-width="2"/></svg>`).join(''); $('#t-day').innerHTML = svg('stat').replace(IC.stat, '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>') + (S.day ? 'Niveaux' : 'Défi du jour'); dirty = true; kick();
}

// Vue : zoom et déplacement, la grille ne quitte jamais l'écran
const zMax = u0 => Math.max(1, 52 / u0); function bound(u0) { const { W, H } = geo; view.z = clamp(view.z, 1, zMax(u0)); const u = u0 * view.z, mx = Math.max(0, (u * L.w - W) / 2 + 30), my = Math.max(0, (u * L.h - H) / 2 + 30); view.x = view.z > 1.02 ? clamp(view.x, -mx, mx) : 0; view.y = view.z > 1.02 ? clamp(view.y, -my, my) : 0; return view.z; }
function zoom(k, px, py, dx = 0, dy = 0) { const u0 = geo.u / view.z, z = clamp(view.z * k, 1, zMax(u0)), q = z / view.z, cx = px - geo.W / 2, cy = py - geo.H / 2; view.x = cx - (cx - view.x) * q + dx; view.y = cy - (cy - view.y) * q + dy; view.z = z; kick(); }

// ---------- Dessin ----------
const cv = $('#c'), ctx = cv.getContext('2d'); let raf = 0, last = 0; const css = {};
function size() { const b = $('#wrap').getBoundingClientRect(), D = Math.min(devicePixelRatio || 1, 2.5); cv.width = b.width * D; cv.height = b.height * D; geo = { W: b.width, H: b.height, D }; kick(); }
const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
function poly(p, c, w, head, d, u) { if (p.length < 2 && !head) return; ctx.strokeStyle = ctx.fillStyle = c; ctx.lineWidth = w; ctx.lineJoin = ctx.lineCap = 'round'; ctx.beginPath(); p.forEach((q, i) => i ? ctx.lineTo(...q) : ctx.moveTo(...q)); ctx.stroke(); if (head) { const [x, y] = p.at(-1), [a, b] = DIR[d], s = u * .33, h = u * .4; ctx.lineWidth = u * .08; ctx.beginPath(); ctx.moveTo(x + a * h, y + b * h); ctx.lineTo(x - b * s - a * s * .35, y + a * s - b * s * .35); ctx.lineTo(x + b * s - a * s * .35, y - a * s - b * s * .35); ctx.closePath(); ctx.fill(); ctx.stroke(); } }
function slice(p, from, len) { // morceau de chemin, pour faire glisser la flèche
  const o = []; const pt = t => { t = clamp(t, 0, p.length - 1); const i = Math.min(p.length - 2, Math.floor(t)), k = t - i; return [p[i][0] + (p[i + 1][0] - p[i][0]) * k, p[i][1] + (p[i + 1][1] - p[i][1]) * k]; }; o.push(pt(from)); for (let i = Math.floor(from) + 1; i < from + len - 1e-6 && i < p.length; i++) o.push(p[i]); o.push(pt(from + len)); return o; }
function frame(now) {
  raf = 0; const dt = Math.min(.05, (now - last) / 1000); last = now; const { W, H, D } = geo, u0 = Math.min((W - 26) / L.w, (H - 16) / L.h, 46), u = u0 * bound(u0), ox = (W - u * (L.w - 1)) / 2 + view.x, oy = (H - u * (L.h - 1)) / 2 + view.y, X = ([x, y]) => [ox + x * u, oy + y * u]; Object.assign(geo, { u, ox, oy }); $('#fit').hidden = view.z < 1.02;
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
let hold = 0, down = -1, drag = null, two = null; const pos = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }, T = new Map(), stop = () => { clearTimeout(hold); hold = 0; down = -1; drag = null; if (pre !== null) { pre = null; kick(); } };
// Un doigt : toucher, appui long pour voir la voie, glisser pour se promener une fois zoomé. Deux doigts : zoomer et se promener.
cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); T.set(e.pointerId, pos(e)); if (T.size > 1) { stop(); two = 1; return; } if (two) return; const p = pos(e); down = near(...p); drag = { p, on: 0 }; foc = -1; clearTimeout(hold); hold = setTimeout(() => { hold = 0; if (geo.u < 15) return; pre = down >= 0 ? down : null; kick(); }, 260); };
cv.onpointermove = e => {
  if (!T.has(e.pointerId)) return; const p = pos(e), o = T.get(e.pointerId); if (T.size === 2) { const [q] = [...T].filter(([k]) => k !== e.pointerId).map(([, v]) => v), d0 = Math.hypot(o[0] - q[0], o[1] - q[1]) || 1, d1 = Math.hypot(p[0] - q[0], p[1] - q[1]); T.set(e.pointerId, p); return zoom(d1 / d0, (o[0] + q[0]) / 2, (o[1] + q[1]) / 2, (p[0] - o[0]) / 2, (p[1] - o[1]) / 2); }
  T.set(e.pointerId, p); if (two || !drag) return; if (pre !== null) { const n = near(...p); if (n !== pre && n >= 0) { pre = n; kick(); } return; }
  if (!drag.on && Math.hypot(p[0] - drag.p[0], p[1] - drag.p[1]) > 10) { drag.on = 1; clearTimeout(hold); } if (drag.on && view.z > 1.02) { view.x += p[0] - o[0]; view.y += p[1] - o[1]; kick(); }
};
cv.onpointerup = e => {
  T.delete(e.pointerId); if (two) { if (!T.size) two = null; return; } const p = pos(e), moved = drag?.on, held = pre !== null || !hold; clearTimeout(hold); hold = 0; drag = null; if (pre !== null) { pre = null; kick(); } const n = moved || held ? -1 : near(...p);
  if (!moved && geo.u < 21 && zMax(geo.u / view.z) > 1.3) { zoom(30 / geo.u, ...p); if (!zoom.said) { zoom.said = 1; Kit.toast('Grande grille : zoome et déplace-toi à deux doigts.'); } } else if (n >= 0 && n === down) play(n); down = -1; // trop petit pour viser juste : on s'approche au lieu de risquer une goutte
};
cv.onpointercancel = e => { T.delete(e.pointerId); if (!T.size) two = null; stop(); }; cv.oncontextmenu = e => e.preventDefault(); cv.addEventListener('wheel', e => { e.preventDefault(); const p = pos(e); e.ctrlKey || !e.shiftKey && Math.abs(e.deltaX) < 1 ? zoom(Math.exp(-e.deltaY * .002), ...p) : zoom(1, ...p, -e.deltaX, -e.deltaY); }, { passive: false });
$('#fit').onclick = () => { Object.assign(view, { z: 1, x: 0, y: 0 }); kick(); };
cv.onkeydown = e => { const l = L.A.map((_, i) => i).filter(i => !S.out.includes(i)); if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const k = l.indexOf(foc); foc = l[(k + (e.key === 'ArrowRight' ? 1 : -1) + l.length) % l.length]; const a = L.A[foc]; say(`Flèche de ${a.p.length} cases vers ${NOM[a.d]}, pointe colonne ${a.p.at(-1)[0] + 1}, ligne ${a.p.at(-1)[1] + 1}.`); kick(); } else if (e.key === 'Enter' || e.key === ' ') { const f = foc; foc = -1; play(f); } else if (e.key === 'h') giveHint(); else if (e.key === '+' || e.key === '-') zoom(e.key === '+' ? 1.3 : .77, geo.W / 2, geo.H / 2); else return; e.preventDefault(); };

$('#b-stat').innerHTML = svg('stat'); $('#b-set').innerHTML = svg('gear'); $('#t-again').innerHTML = svg('again') + 'Recommencer'; $('#t-hint').innerHTML = svg('bulb') + 'Astuce';
$('#t-hint').onclick = () => { Rx.touched = true; giveHint(); }; $('#t-day').onclick = daily; $('#t-again').onclick = () => { if (!S.out.length && !S.miss) return; reset(S.day); open(); Rx.touched = true; Rx.save(); };
new ResizeObserver(size).observe($('#wrap')); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', kick); const themeWatch = new MutationObserver(kick); themeWatch.observe(document.documentElement, { attributes: true });
const Game = { key: 'fleches', dump: () => S, label: o => o.day ? 'Défi du jour' : 'Niveau ' + o.lvl, redraw: () => kick(),
  start(o) { S = { v: 1, g: 3, lvl: 1, day: 0, out: [], red: [], life: 3, miss: 0, help: 0, ...o, st: { won: 0, perf: 0, streak: {}, dayDone: 0, ...o?.st } }; if (o && o.g !== 3) { S.g = 3; reset(0); } if (S.day && S.day !== Rx.today()) reset(0); if (S.life <= 0) S.life = 3; open(); if (!o) setTimeout(() => Kit.toast('Touche une flèche dont la voie est libre. Appui long : voir où elle va.'), 500); },
  stats: () => `<table class="tb"><tbody><tr><td>Niveau atteint</td><td>${S.lvl}</td></tr><tr><td>Grilles vidées</td><td>${S.st.won}</td></tr><tr><td>Sans faute ni astuce</td><td>${S.st.perf}</td></tr><tr><td>Défi du jour, série en cours</td><td>${S.st.streak.last >= Rx.yesterday() ? S.st.streak.n : 0}</td></tr><tr><td>Meilleure série</td><td>${S.st.streak.best || 0}</td></tr></tbody></table>`,
  settings: () => `<p><b>Niveau</b> ${S.lvl}</p><div class="seg"><button data-s="lvl:-1" ${S.lvl < 2 || S.day ? 'disabled' : ''}>Précédent</button><button data-s="lvl:1" ${S.day ? 'disabled' : ''}>Passer ce niveau</button></div>`, act: (k, v) => { if (k === 'lvl') { S.lvl = Math.max(1, S.lvl + +v); reset(0); open(); Rx.touched = true; Rx.save(); } } };
geo = { W: 300, H: 400, D: 1 }; Rx.boot(Game); size();
