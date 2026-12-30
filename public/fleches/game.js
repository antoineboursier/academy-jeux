// Arrows : vider la grille en faisant sortir les flèches dont la voie est libre.
const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]], NOM = ['le haut', 'la droite', 'le bas', 'la gauche'];
IC.modes = '<path d="M12 2.500l8.500 4.800v9.400L12 21.500l-8.500-4.800V7.300zM3.500 7.300L12 12l8.500-4.700M12 12v9.500"/>';
let S, L, occ, view = { z: 1, x: 0, y: 0 }, anim = [], pre = null, hint = -1, foc = -1, dirty = true, geo = {}, spin = null, wait = 0;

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
// La grille s'arrête à 14 × 19 : au-delà il faudrait zoomer, et mesure faite, plus grand n'est pas plus dur. Ensuite, c'est l'emmêlement qui change d'un niveau à l'autre.
const eff = n => 1.7 * (n + (n % 5 === 0 ? 2 : n % 5 === 1 && n > 5 ? -1.5 : 0)), LMAX = 14;
const spec = n => { const e = eff(n), w = Math.min(LMAX, Math.round(5 + e * .42)); return [w, Math.min(19, Math.round(w * 1.38)), e < 22 ? 4 + e * .42 | 0 : [8, 18, 12, 14, 10][n % 5], Math.min(1, e / 22), e < 8 ? 10 : 24]; };
const spec0 = n => { const e = eff(n), w = Math.min(30, Math.round(5 + e * .42)); return [w, Math.min(42, Math.round(w * 1.38)), Math.min(40, 4 + e * .42 | 0), Math.min(1, e / 22), e < 8 ? 10 : w > 24 ? 10 : w > 18 ? 14 : 24]; }; // grilles commencées avant le plafond : on les finit telles quelles
// Les modes arrivent un par un. Qui y a déjà joué les garde.
const DEFI = 5, CUBE = 8, TOURNIS = 10, top_ = () => Math.max(S.lvl, S.top || 0), aDefi = () => top_() >= DEFI || !!S.st.dayDone || !!S.day, aTournis = () => top_() >= TOURNIS || S.tlvl > 1 || S.mode === 1 || !!S.seen, aCube = () => top_() >= CUBE || S.clvl > 1 || S.mode === 2;
const RANG = [[5, 'Échauffement'], [10, 'Facile'], [17, 'Moyen'], [26, 'Corsé'], [38, 'Difficile'], [55, 'Expert']], rang = n => RANG.find(r => eff(n) < r[0])?.[1] || 'Extrême';
function fill() { occ = new Int16Array(L.w * L.h).fill(-1); L.A.forEach((a, i) => { if (!S.out.includes(i)) for (const [x, y] of a.p) occ[y * L.w + x] = i; }); }
function open() {
  clearTimeout(wait); wait = 0; spin = null; vide = 0;
  if (S.mode === 2) { const [n, m, k, t] = cspec(S.clvl); L = buildC(9000 + S.clvl * 173, n, m, k, t); M = biais(); vit = vol = null; Object.assign(view, { z: 1, x: 0, y: 0 }); tint(); fill(); anim = []; hint = foc = -1; pre = null; return ui(); }
  const n = S.mode ? S.tlvl : S.day ? 14 : S.lvl; if (!S.gd && !S.out.length && !S.miss && !S.geo) S.gd = 1; const [w, h, m, k, t] = S.mode ? tspec(n) : (S.gd ? spec : spec0)(n);
  L = build(S.mode ? 5000 + n * 131 : S.day ? S.day * 7 : 1000 + S.lvl * 97 + (S.salt || 0), w, h, m, k, t); Object.assign(view, { z: 1, x: 0, y: 0 }); tint();
  if (S.mode && S.geo) { if (S.geo.length === L.A.length) S.geo.forEach(([d, c, p], i) => { const r = []; for (let x = p.at(-1)[0] + DIR[d][0], y = p.at(-1)[1] + DIR[d][1]; x >= 0 && y >= 0 && x < w && y < h; x += DIR[d][0], y += DIR[d][1]) r.push(y * w + x); L.A[i] = { d, c, p, r }; }); else { reset(0); return open(); } }
  fill(); anim = []; hint = foc = -1; pre = null; ui(); if (S.mode && S.since >= every(S.tlvl)) plan();
}
const plan = () => { wait = setTimeout(doTurn, 450); };
function doTurn() {
  wait = 0; S.since = 0; const alive = L.A.map((_, i) => i).filter(i => !S.out.includes(i)), res = alive.length > 1 && turn(L, alive, Rx.rng(S.tlvl * 977 + S.out.length * 31 + S.miss));
  if (res && res.moves.length) { S.geo = L.A.map(a => [a.d, a.c, a.p]); S.red = []; fill(); hint = foc = -1; pre = null; spin = Rx.calm ? null : { t: 0, m: new Map(res.moves.map(m => [m.i, m])) }; Kit.sfx('put'); $('#left').classList.add('flash'); setTimeout(() => { $('#left').classList.remove('flash'); ui(); }, 1300); say(`Tournis ! ${res.moves.length} flèches ont bougé, ${res.free} peuvent sortir.`); }
  Rx.save(); ui(); kick();
}
function tint() { // voisines de couleurs différentes, pour suivre une flèche à l'œil
  const N = L.A.map(() => new Set()), o = {}; L.A.forEach((a, i) => a.p.forEach(([x, y]) => o[y * L.w + x] = i)); if (L.n) cube(L.n).nb.forEach((b, q) => { const a = o[q >> 2], c = o[b]; if (a !== undefined && c !== undefined && a !== c) { N[a].add(c); N[c].add(a); } }); else for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) for (const [u, v] of [[1, 0], [0, 1]]) { const a = o[y * L.w + x], b = x + u < L.w && y + v < L.h ? o[(y + v) * L.w + x + u] : undefined; if (a !== undefined && b !== undefined && a !== b) { N[a].add(b); N[b].add(a); } }
  L.A.forEach((a, i) => { const c = [0, 0, 0, 0]; for (const j of N[i]) if (L.A[j].c !== undefined) c[L.A[j].c]++; const m = Math.min(...c), k = [0, 1, 2, 3].filter(q => c[q] === m); a.c = k[i % k.length]; });
}

// ---------- Cube ----------
// Six faces de n × n. Le corps d'une flèche passe d'une face à l'autre ; sa pointe, elle, file tout droit et s'envole au bord de sa face.
// Une case est notée [x, face * n + ligne] : le reste du jeu la voit comme une feuille de n × 6n, sans rien savoir du relief.
const FACE = [[[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]]]; // normale, droite, bas
const FNOM = ['avant', 'droite', 'arrière', 'gauche', 'dessus', 'dessous'], v3 = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], way3 = (f, d) => v3([0, 0, 0], FACE[f][d % 2 ? 1 : 2], d === 1 || d === 2 ? 1 : -1);
const p3 = (n, k) => { const f = k / (n * n) | 0, [N, R, D] = FACE[f], x = k % n, y = (k / n | 0) % n; return v3(v3(N, R, (2 * x + 1) / n - 1), D, (2 * y + 1) / n - 1); };
const CUBES = {}, cube = n => CUBES[n] ??= (() => { // voisines de chaque case dans les quatre sens, bords compris
  const N = 6 * n * n, nb = new Int16Array(N * 4), nd = new Int8Array(N * 4), rays = []; for (let k = 0; k < N; k++) for (let d = 0; d < 4; d++) { const f = k / (n * n) | 0, x = k % n + DIR[d][0], y = (k / n | 0) % n + DIR[d][1]; if (x >= 0 && y >= 0 && x < n && y < n) { nb[k * 4 + d] = f * n * n + y * n + x; nd[k * 4 + d] = d; continue; }
    const v = way3(f, d), g = FACE.findIndex(q => dot(q[0], v) > .5), p = v3(p3(n, k), FACE[f][0], -1 / n), i = Math.round((dot(p, FACE[g][1]) + 1) * n / 2 - .5), j = Math.round((dot(p, FACE[g][2]) + 1) * n / 2 - .5); nb[k * 4 + d] = g * n * n + clamp(j, 0, n - 1) * n + clamp(i, 0, n - 1); nd[k * 4 + d] = [0, 1, 2, 3].find(e => dot(way3(g, e), FACE[f][0]) < -.5); }
  for (let k = 0; k < N; k++) for (let d = 0; d < 4; d++) { const r = [], f = k / (n * n) | 0; for (let q = nb[k * 4 + d]; (q / (n * n) | 0) === f; q = nb[q * 4 + d]) { r.push(q); if (r.length > n) break; } rays.push(r); }
  return { n, N, nb, nd, rays }; })();
function oneC(R, C, max, hard) { // même idée que la grille plate : on pose les flèches dans l'ordre inverse de leur sortie
  const { n, N, nb, rays } = C, F = n * n, oc = new Int16Array(N).fill(-1), A = [], open = [], on = Array.from({ length: N }, () => []), P = k => [k % n, k / n | 0], par = k => [0, 1, 2, 3].map(d => nb[k * 4 + d]);
  const cut = k => { let s = 0; for (const i of on[k]) if (open[i]) s += .6 + (A[i].f !== (k / F | 0) ? .6 : 0); return s; }, last = new Int16Array(N), ages = () => { last.fill(-1); A.forEach((b, j) => b.r.forEach(k => last[k] = j)); };
  let lf = -1; const cnt = [0, 0, 0, 0, 0, 0];
  for (;;) {
    let c = null, cs = -1e9; for (let k = 0; k < N; k++) if (oc[k] < 0) for (let d = 0; d < 4; d++) { const b = nb[k * 4 + (d + 2) % 4]; if (oc[b] >= 0) continue; const r = rays[k * 4 + d]; if (r.some(q => oc[q] >= 0)) continue; const q = Math.min(3, cut(k) + cut(b)), f = k / F | 0, st = on[k].filter(i => open[i] && A[i].d === d).length; if (!q && r.length < hard * 2 && A.length > 5) continue;
      const s = r.length * 1.1 + R() * 5 + hard * (18 * q - 80 * st - (r.length ? 0 : 8)) - cnt[f] * 1.5 - (f === lf ? 3 : 0); if (s > cs) { cs = s; c = [k, d, b]; } }
    if (!c) break; const [k, d, b] = c, r = rays[k * 4 + d], own = new Set(r), p = [k, b], used = new Set(p), len = 2 + (R() ** (1.4 - hard * .35) * (max - 1) | 0); lf = k / F | 0; cnt[lf]++;
    while (p.length < len) { const a = p.at(-1); let best = -1, bs = 1e9; for (const q of par(a)) { if (oc[q] >= 0 || used.has(q) || own.has(q)) continue; const e = par(q).filter(z => oc[z] < 0 && !used.has(z)).length, s = (e || 6) * (1 - hard * .45) + R() * 1.6 - hard * 4 * Math.min(2, cut(q)) - ((q / F | 0) !== (a / F | 0) ? hard * 1.6 : 0); if (s < bs) { bs = s; best = q; } } if (best < 0) break; p.push(best); used.add(best); }
    for (const q of used) { oc[q] = A.length; for (const i of on[q]) open[i] = 0; } for (const q of r) on[q].push(A.length); open.push(1); A.push({ d, f: lf, p: p.reverse(), r });
  }
  const grow = () => { ages(); for (let go = true; go;) { go = false; A.forEach((a, i) => { if (a.p.length > max * 1.5 + 2) return; for (const q of par(a.p[0])) if (oc[q] < 0 && last[q] < i) { a.p.unshift(q); oc[q] = i; go = true; return; } }); } }; grow();
  for (let t = 0; t < 80; t++) { ages(); let B = null; // cases restées vides : une flèche glissée au milieu de l'ordre de sortie
    for (let k = 0; k < N; k++) if (oc[k] < 0) for (let d = 0; d < 4; d++) { let lo = A.length; const r = rays[k * 4 + d]; for (const q of r) if (oc[q] >= 0) lo = Math.min(lo, oc[q]); if (last[k] >= lo) continue; const b = nb[k * 4 + (d + 2) % 4]; if (oc[b] >= 0 || last[b] >= lo) continue; const own = new Set(r), p = [k, b]; while (p.length < max) { const q = par(p.at(-1)).find(q => oc[q] < 0 && !p.includes(q) && !own.has(q) && last[q] < lo); if (q === undefined) break; p.push(q); } const s = p.length + (lo < A.length ? 3 : 0) + R(); if (!B || s > B.s) B = { s, p, d, r, lo }; }
    if (!B) break; A.splice(B.lo, 0, { d: B.d, f: B.p[0] / F | 0, p: B.p.reverse(), r: B.r }); oc.fill(-1); A.forEach((a, i) => a.p.forEach(q => oc[q] = i)); }
  grow(); return { w: n, h: 6 * n, oc, A: A.map(a => ({ d: a.d, p: a.p.map(P), r: a.r })) };
}
function buildC(seed, n, max, hard, tries) { const R = Rx.rng(seed), C = cube(n); let b = null; for (let i = 0; i < tries; i++) { const G = oneC(R, C, max, hard), m = mes(G), v = m ? m.free * (hard < .45 ? .7 : -.5) + m.nb * 1.6 * hard + Math.min(3, m.look) * hard - m.holes * .3 + m.n * .05 * hard : -1e9; if (!b || v > b.v) b = { v, G }; } return { w: n, h: 6 * n, n, A: b.G.A }; }
// Le cube grandit de 3 à 7 cases de côté, puis c'est la longueur des flèches qui varie
const cspec = l => { const n = l < 2 ? 3 : l < 4 ? 4 : l < 8 ? 5 : l < 14 ? 6 : 7; return [n, l < 14 ? Math.min(10, 3 + (l * .6 | 0)) : [8, 13, 10, 7, 11][l % 5], Math.min(1, .1 + l * .075), 14]; };

// ---------- Tournis ----------
// Les flèches restantes pivotent, avancent ou se retournent. Une réorganisation n'est gardée que si la grille reste
// entièrement vidable : sortir une flèche ne fait que libérer des cases, donc aucun coup juste ne peut ensuite bloquer.
const tspec = n => { const w = Math.min(S.gd ? LMAX : 18, 6 + Math.floor((n - 1) * .7)); return [w, Math.round(w * 1.35), Math.min(10, 4 + (n / 3 | 0)), Math.min(.9, .25 + n * .05), 14]; };
const every = n => n < 4 ? 5 : n < 9 ? 4 : 3;
function turn(L, alive, R) {
  const { w, h } = L, inn = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const ray = (p, d) => { const r = []; for (let [x, y] = p.at(-1); inn(x += DIR[d][0], y += DIR[d][1]);) r.push(y * w + x); return r; };
  const dirOf = (a, b) => DIR.findIndex(([u, v]) => u === b[0] - a[0] && v === b[1] - a[1]);
  const shuf = l => { for (let i = l.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };
  let best = null;
  for (let t = 0; t < 8; t++) {
    const cur = {}, oc = new Int16Array(w * h).fill(-1), moves = [];
    for (const i of alive) { const a = L.A[i]; cur[i] = { p: a.p, d: a.d, r: a.r }; for (const [x, y] of a.p) oc[y * w + x] = i; }
    const libre = (i, a, g) => a.r.every(k => oc[k] < 0 || oc[k] === i || g?.has(oc[k]));
    const solv = () => { const g = new Set(); for (let go = true; go;) { go = false; for (const i of alive) if (!g.has(i) && libre(i, cur[i], g)) { g.add(i); go = true; } } return g.size === alive.length; };
    const put = (i, a, v) => { for (const [x, y] of a.p) oc[y * w + x] = v ? i : -1; };
    const rots = (i, a) => { const out = [], xs = a.p.map(q => q[0]), ys = a.p.map(q => q[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
      const piv = [...a.p, [Math.floor(cx), Math.floor(cy)], [Math.ceil(cx), Math.ceil(cy)], [Math.floor(cx) + .5, Math.floor(cy) + .5]];
      for (const [px, py] of piv) for (const s of [1, -1]) { const p = a.p.map(([x, y]) => [px - s * (y - py), py + s * (x - px)]); if (p.every(([x, y]) => Number.isInteger(x) && Number.isInteger(y) && inn(x, y) && (oc[y * w + x] < 0 || oc[y * w + x] === i))) out.push({ k: 'rot', p, d: (a.d + s + 4) % 4, piv: [px, py], s }); }
      return shuf(out).slice(0, 4); };
    const glide = (i, a) => { const out = []; for (let n = 0; n < 3; n++) { let p = a.p; const trail = [...a.p], len = 1 + (R() * 3 | 0); for (let q = 0; q < len; q++) { const [x, y] = p.at(-1), next = shuf([...DIR]).map(([u, v]) => [x + u, y + v]).find(([X, Y]) => inn(X, Y) && (oc[Y * w + X] < 0) && !p.some(c => c[0] === X && c[1] === Y)); if (!next) break; p = [...p.slice(1), next]; trail.push(next); } if (p !== a.p) out.push({ k: 'go', p, d: dirOf(p.at(-2), p.at(-1)), trail }); } return out; };
    const flip = (i, a) => { const p = [...a.p].reverse(); return [{ k: 'flip', p, d: dirOf(p.at(-2), p.at(-1)) }]; };
    const target = Math.ceil(alive.length * .6);
    for (const i of shuf([...alive])) {
      if (moves.length >= target) break;
      const a = cur[i]; let cands = [...rots(i, a), ...glide(i, a)]; cands = R() < .5 ? [...cands, ...flip(i, a)] : [...flip(i, a), ...cands]; if (R() < .6) cands.sort((x, y) => (y.k === 'rot') - (x.k === 'rot'));
      for (const c of cands) {
        put(i, a, 0); c.r = ray(c.p, c.d); put(i, c, 1); cur[i] = c;
        if (!c.r.some(k => oc[k] === i) && solv()) { moves.push({ i, ...c, from: a }); break; }
        put(i, c, 0); put(i, a, 1); cur[i] = a;
      }
    }
    const free = alive.filter(i => libre(i, cur[i])).length; if (free < Math.min(2, alive.length)) continue;
    const score = moves.length - free * .8 + moves.filter(m => m.k === 'rot').length * .4;
    if (!best || score > best.score) best = { score, moves, free };
  }
  if (best) for (const m of best.moves) Object.assign(L.A[m.i], { p: m.p, d: m.d, r: m.r });
  return best;
}

// ---------- Jeu ----------
const block = i => L.A[i].r.find(k => occ[k] >= 0 && occ[k] !== i), rest = () => L.A.length - S.out.length;
function play(i) {
  if (i < 0 || S.out.includes(i) || S.life <= 0 || wait || spin || vide) return; Rx.touched = true; const a = L.A[i], b = block(i); hint = -1;
  if (b === undefined) {
    S.out.push(i); for (const [x, y] of a.p) occ[y * L.w + x] = -1; S.red = S.red.filter(r => r !== i && block(r) !== undefined); anim.push({ i, t: 0, ok: 1 }); Kit.sfx('put'); say(`Sortie. Il en reste ${rest()}.`); if (!rest()) setTimeout(win, 650); else if (S.mode === 1 && ++S.since >= every(S.tlvl) && rest() > 1) plan();
  } else { const deja = S.red.includes(i); if (!deja) { S.life--; S.miss++; S.red.push(i); } anim.push({ i, t: 0, ok: 0, n: a.r.indexOf(b) }); Kit.sfx('no'); navigator.vibrate?.(60); if (!deja && !S.st.appui && S.life > 0) { S.st.appui = 1; Kit.say('Astuce : garde le doigt appuyé sur une flèche pour voir où elle va.'); } else say(deja ? 'Toujours bloquée.' : `Bloquée. ${S.life} vies.`); pre = i; clearTimeout(voir); voir = setTimeout(() => { if (pre === i) { pre = null; kick(); } }, 1400); if (S.life <= 0) setTimeout(lost, 900); }
  Rx.save(); ui(); kick();
}
const say = t => $('#live').textContent = t;
let voir = 0, vide = 0;
const clock = t => `${String(t / 60 | 0).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
function win() {
  const perfect = !S.miss && !S.help, day = S.day, stars = S.cont ? 1 : Math.max(1, S.life), key = S.mode === 2 ? 'c' + S.clvl : S.mode ? 't' + S.tlvl : day ? 'd' + day : 'n' + S.lvl, rec = (S.st.rec ??= {}), old = rec[key], best = !S.help && (!old || S.sec < old); if (best) rec[key] = S.sec;
  window.Reussite?.({ g: key, temps: S.sec, ratees: S.miss, aide: S.help ? 1 : 0 });
  S.st.won++; S.st.stars = (S.st.stars || 0) + stars; if (perfect) S.st.perf++; Kit.sfx('win'); if (day) { Rx.streak(S.st.streak); S.st.dayDone = day; }
  const bilan = `<p class="stars" role="img" aria-label="${stars} étoile${stars > 1 ? 's' : ''} sur 3">${[0, 1, 2].map(n => `<i class="${n < stars ? '' : 'off'}">★</i>`).join('')}</p><p>En ${clock(S.sec)}${old && best ? `, <b>record battu</b> (avant ${clock(old)})` : old ? `. Record : ${clock(old)}` : ''}.${S.cont ? ' Une étoile après « Continuer ».' : ''}</p>${stars < 3 ? '<p class="mute">Trois étoiles : vider la grille sans toucher une flèche bloquée.</p>' : ''}${S.help ? '' : window.Defi?.(key, '', S.sec) || ''}`, title = perfect ? 'Sans faute !' : 'Grille vidée';
  let msg, neuf = '', btn = 'Niveau suivant';
  if (S.mode === 2) { const n = cspec(S.clvl)[0]; S.clvl++; msg = `Prochain niveau : Cube ${S.clvl}.${cspec(S.clvl)[0] > n ? ' Il grandit !' : ''}`; }
  else if (S.mode) { S.tlvl++; msg = `Prochain niveau : Tournis ${S.tlvl}.${every(S.tlvl) < every(S.tlvl - 1) ? ` Ça tourne toutes les ${every(S.tlvl)} sorties.` : ''}`; }
  else if (day) { msg = `Défi du jour réussi. Série : ${S.st.streak.n} jour${S.st.streak.n > 1 ? 's' : ''}.`; btn = 'Reprendre les niveaux'; }
  else { const d0 = aDefi(), t0 = aTournis(), c0 = aCube(); S.top = Math.max(S.top || 0, ++S.lvl); neuf = !d0 && aDefi() ? '<p><b>Nouveau : le défi du jour.</b> Une grille différente chaque jour, dans la barre du bas.</p>' : !c0 && aCube() ? '<p><b>Nouveau mode : le Cube.</b> Les flèches s’enroulent sur six faces. Il est dans Modes, en bas.</p>' : !t0 && aTournis() ? '<p><b>Nouveau mode : Tournis.</b> Les flèches bougent pendant que tu joues. Il est dans Modes, en bas.</p>' : ''; msg = `Prochain niveau : ${S.lvl}, ${rang(S.lvl).toLowerCase()}.${rang(S.lvl) !== rang(S.lvl - 1) && eff(S.lvl) > eff(S.lvl - 1) ? ' Ça se corse.' : ''}`; }
  const choisir = S.st.won === 1 && !S.mode && !day && S.lvl === 2; reset(0); vide = 1; Rx.save(true); Kit.modal(title, `${bilan}<p>${msg}</p>${neuf}`, [[btn, choisir ? ouOu : open, 'go']]); // la grille reste vide derrière la fenêtre
}
const ouOu = () => { const go = n => () => { if (n) { S.top = S.lvl = n; reset(0); } open(); Rx.touched = true; Rx.save(); }; Kit.modal('Tu continues où ?', '<p>Trop facile ? Saute quelques niveaux.</p>', [['Tout doux', go(0), 'go', 'Niveau 2'], ['Moyen', go(7), '', 'Niveau 7'], ['Corsé', go(12), '', 'Niveau 12']]); };
function lost() { Kit.sfx('sad'); Kit.modal('Plus de gouttes', `<p>Il restait ${rest()} flèches. Astuce : garde le doigt appuyé sur une flèche pour voir où elle va.</p>`, [['Recommencer', () => { const d = S.day; reset(d); open(); Rx.save(); }, 'go'], ['Continuer avec 3 gouttes', () => { S.life = 3; S.help++; S.cont = 1; ui(); Rx.save(); }, '', 'La grille comptera une étoile']]); }
const reset = d => Object.assign(S, { day: d, out: [], red: [], life: 3, miss: 0, help: 0, sec: 0, cont: 0, gd: 1 }, S.mode === 1 ? { geo: null, since: 0 } : {});
// Chaque mode garde sa grille en cours : on échange l'une contre l'autre
const VIDE = () => ({ day: 0, out: [], red: [], life: 3, miss: 0, help: 0, sec: 0, cont: 0, gd: 1 });
function setMode(m) {
  if (S.mode === m) return; S.alts[S.mode] = Object.fromEntries(Object.keys(VIDE()).map(k => [k, S[k]])); const back = S.alts[m] || VIDE(); delete S.alts[m];
  Object.assign(S, { gd: 0 }, back, { mode: m }); if (S.day && S.day !== Rx.today()) reset(0); if (S.life <= 0) S.life = 3; open(); Rx.touched = true; Rx.save();
  const dit = m === 1 && !S.seen ? ['Tournis', '<p>Toutes les quelques sorties, les flèches pivotent, avancent ou se retournent.</p><p>Il reste toujours une sortie.</p>'] : m === 2 && !S.seenC ? ['Le Cube', '<p>Glisse le doigt pour faire tourner le cube.</p><p>Une flèche file tout droit et s’envole au bord de sa face. Mais attention, sa queue peut être de l’autre côté !</p>'] : null;
  if (dit) { S[m === 1 ? 'seen' : 'seenC'] = 1; Rx.save(); setTimeout(() => Kit.modal(...dit, [['C\'est parti', null, 'go']]), 250); }
}
function modes() { // un seul bouton pour tout ce qui se joue, avec le prochain mode à découvrir
  const j = Rx.today(), l = []; if (S.mode || S.day) l.push(['Niveaux', () => { if (S.mode) setMode(0); if (S.day) { reset(0); open(); Rx.save(); } }, 'go', `Niveau ${S.lvl}`]);
  if (!S.day) l.push(['Défi du jour', () => { setMode(0); if (!S.day) daily(); }, '', S.st.dayDone === j ? 'Déjà réussi, le prochain est demain' : 'Une grille par jour', S.st.dayDone === j]);
  if (S.mode !== 2) l.push(['Cube', () => setMode(2), '', aCube() ? `Niveau ${S.clvl}` : `Au niveau ${CUBE}`, !aCube()]); if (S.mode !== 1 && (aCube() || aTournis())) l.push(['Tournis', () => setMode(1), '', aTournis() ? `Niveau ${S.tlvl}` : `Au niveau ${TOURNIS}`, !aTournis()]);
  Kit.modal('Modes', '', [...l, ['Fermer', null]]);
}
function giveHint() { const f = L.A.map((_, i) => i).filter(i => !S.out.includes(i) && block(i) === undefined); if (!f.length) return; S.help++; hint = f.sort((a, b) => L.A[b].p.length - L.A[a].p.length)[0]; if (S.mode === 2) { const f = L.A[hint].p.at(-1)[1] / L.n | 0; say(`Essaie une flèche de la face ${FNOM[f]}.`); vers(f); return; } say(`Essaie la flèche vers ${NOM[L.A[hint].d]}.`); { const [x, y] = L.A[hint].p.at(-1), a = geo.ox + x * geo.u, b = geo.oy + y * geo.u; if (a < 30 || b < 30 || a > geo.W - 30 || b > geo.H - 30) { view.x += geo.W / 2 - a; view.y += geo.H / 2 - b; } } kick(); }
function daily() { const t = Rx.today(); if (S.day) { reset(0); open(); return Rx.save(); } if (S.st.dayDone === t) return Kit.toast('Défi du jour déjà réussi. Le prochain arrive demain.', 'good'); const go = () => { reset(t); open(); Rx.touched = true; Rx.save(); }; S.out.length ? Kit.modal('Passer au défi du jour ?', '<p>Le niveau en cours reprendra du début.</p>', [['Y aller', go, 'go'], ['Rester ici']]) : go(); }
function ui() {
  $('#lvl').textContent = S.mode === 2 ? `Cube ${S.clvl}` : S.mode ? `Tournis ${S.tlvl}` : S.day ? 'Défi du jour' : `Niveau ${S.lvl}, ${rang(S.lvl).toLowerCase()}`; const k = S.mode === 1 ? every(S.tlvl) - S.since : 0; $('#left').textContent = $('#left').classList.contains('flash') ? 'Tournis !' : `${rest()} sur ${L.A.length}${S.mode === 1 && rest() > 1 ? k > 0 ? ` · tourne dans ${k}` : ' · ça tourne' : ''}`; $('#t-day').hidden = !aDefi(); $('#tools').style.gridTemplateColumns = $('#t-day').hidden ? '1fr 1fr' : ''; $('#lives').setAttribute('aria-label', `${S.life} gouttes sur 3`);
  $('#lives').innerHTML = [0, 1, 2].map(i => `<svg viewBox="0 0 22 26"><path d="M11 2c5 7 8 10 8 14.500a8 8 0 01-16 0C3 12 6 9 11 2z" fill="${i < S.life ? '#2b9fd8' : 'none'}" stroke="${i < S.life ? '#2b9fd8' : 'var(--mute)'}" stroke-width="2"/></svg>`).join(''); $('#t-day').innerHTML = svg('modes') + 'Modes'; dirty = true; kick();
}

// Vue : zoom et déplacement, la grille ne quitte jamais l'écran
const zMax = u0 => Math.max(1, 52 / u0); function bound(u0) { const { W, H } = geo; view.z = clamp(view.z, 1, zMax(u0)); const u = u0 * view.z, mx = Math.max(0, (u * L.w - W) / 2 + 30), my = Math.max(0, (u * L.h - H) / 2 + 30); view.x = view.z > 1.02 ? clamp(view.x, -mx, mx) : 0; view.y = view.z > 1.02 ? clamp(view.y, -my, my) : 0; return view.z; }
function zoom(k, px, py, dx = 0, dy = 0) { const u0 = geo.u / view.z, z = clamp(view.z * k, 1, zMax(u0)), q = z / view.z, cx = px - geo.W / 2, cy = py - geo.H / 2; view.x = cx - (cx - view.x) * q + dx; view.y = cy - (cy - view.y) * q + dy; view.z = z; kick(); }

// ---------- Dessin ----------
const cv = $('#c'), ctx = cv.getContext('2d'); let raf = 0, last = 0; const css = {};
function size() { const b = $('#wrap').getBoundingClientRect(), D = Math.min(devicePixelRatio || 1, 2.5); cv.width = b.width * D; cv.height = b.height * D; geo = { W: b.width, H: b.height, D }; kick(); }
const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
function poly(p, c, w, head, d, u) { if (p.length < 2 && !head) return; ctx.strokeStyle = ctx.fillStyle = c; ctx.lineWidth = w; ctx.lineJoin = ctx.lineCap = 'round'; ctx.beginPath(); p.forEach((q, i) => i ? ctx.lineTo(...q) : ctx.moveTo(...q)); ctx.stroke(); if (head) { const [x, y] = p.at(-1), [a, b] = d.length ? d : DIR[d], s = u * .33, h = u * .4; ctx.lineWidth = u * .08; ctx.beginPath(); ctx.moveTo(x + a * h, y + b * h); ctx.lineTo(x - b * s - a * s * .35, y + a * s - b * s * .35); ctx.lineTo(x + b * s - a * s * .35, y - a * s - b * s * .35); ctx.closePath(); ctx.fill(); ctx.stroke(); } }
function slice(p, from, len) { // morceau de chemin, pour faire glisser la flèche
  const o = []; const pt = t => { t = clamp(t, 0, p.length - 1); const i = Math.min(p.length - 2, Math.floor(t)), k = t - i; return [p[i][0] + (p[i + 1][0] - p[i][0]) * k, p[i][1] + (p[i + 1][1] - p[i][1]) * k]; }; o.push(pt(from)); for (let i = Math.floor(from) + 1; i < from + len - 1e-6 && i < p.length; i++) o.push(p[i]); o.push(pt(from + len)); return o; }
function frame(now) {
  raf = 0; const dt = Math.min(.05, (now - last) / 1000); last = now; const { W, H, D } = geo, u0 = Math.min((W - 26) / L.w, (H - 16) / L.h, 46), u = u0 * bound(u0), ox = (W - u * (L.w - 1)) / 2 + view.x, oy = (H - u * (L.h - 1)) / 2 + view.y, X = ([x, y]) => [ox + x * u, oy + y * u]; Object.assign(geo, { u, ox, oy }); $('#fit').hidden = view.z < 1.02;
  const dark = matchMedia('(prefers-color-scheme:dark)').matches && document.documentElement.dataset.theme !== 'light' || document.documentElement.dataset.theme === 'dark', P = dark ? ['#7fd3c8', '#f2c078', '#8fbcf5', '#c7d0d4'] : ['#0b7a75', '#a8620a', '#2a62b8', '#3d5058'], red = dark ? '#ff8a80' : '#c22f2a', ok = dark ? '#ffffff' : '#0d1f27';
  if (L.n) return dessineCube(dt, dark, P, red, ok);
  ctx.setTransform(D, 0, 0, D, 0, 0); ctx.clearRect(0, 0, W, H); ctx.fillStyle = dark ? '#3a5560' : '#c3ced2'; for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) if (occ[y * L.w + x] < 0) { ctx.beginPath(); ctx.arc(ox + x * u, oy + y * u, 1.3, 0, 7); ctx.fill(); }
  const w = Math.max(3, u * .17), busy = new Set(anim.map(a => a.i)); L.A.forEach((a, i) => { if (vide || S.out.includes(i) || busy.has(i) || spin?.m.has(i)) return; if (i === hint || i === foc) { poly(a.p.map(X), dark ? '#ffc06b66' : '#ffb14e88', w * 2.7, false, a.d, u); } poly(a.p.map(X), S.red.includes(i) ? red : P[a.c], w, true, a.d, u); });
  if (pre !== null && !S.out.includes(pre)) { const a = L.A[pre], b = block(pre), n = b === undefined ? a.r.length : a.r.indexOf(b), h = a.p.at(-1), e = [h[0] + DIR[a.d][0] * (n + (b === undefined ? .7 : .55)), h[1] + DIR[a.d][1] * (n + (b === undefined ? .7 : .55))]; ctx.setLineDash([u * .16, u * .3]); poly([h, e].map(X), b === undefined ? ok : red, w * .8, false); ctx.setLineDash([]); poly(a.p.map(X), ok, w * 1.25, true, a.d, u); if (b !== undefined) { const j = L.A[occ[b]]; poly(j.p.map(X), red, w, true, j.d, u); } }
  if (spin) { spin.t += dt; const k = Math.min(1, spin.t / .9), e = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2, way = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    for (const [i, m] of spin.m) { if (S.out.includes(i)) continue; const o = m.from, c = P[L.A[i].c]; let p, d, head = null;
      if (m.k === 'rot') { const q = m.s * e * Math.PI / 2, C = Math.cos(q), Z = Math.sin(q), [px, py] = m.piv; p = o.p.map(([x, y]) => [px + (x - px) * C - (y - py) * Z, py + (x - px) * Z + (y - py) * C]); const [a, b] = DIR[o.d]; d = [a * C - b * Z, a * Z + b * C]; }
      else if (m.k === 'go') { p = slice(m.trail, (m.trail.length - o.p.length) * e, o.p.length - 1); d = way(p.at(-2), p.at(-1)); }
      else { p = o.p; const at = (o.p.length - 1) * (1 - e), t = slice(o.p, 0, at); head = t.length > 1 ? t : o.p.slice(0, 2); if (at < .02) { head = [o.p[1], o.p[0]]; } d = at < .02 ? way(o.p[1], o.p[0]) : way(head.at(-1), head.at(-2)); if (e < .5) d = [-d[0], -d[1]]; }
      poly(p.map(X), c + '55', w * 2.6, false, 0, u); if (head) { poly(p.map(X), c, w, false, 0, u); poly(head.slice(-2).map(X), c, w, true, d, u); } else poly(p.map(X), c, w, true, d, u);
    }
    if (k >= 1) spin = null; }
  for (const m of anim) { const a = L.A[m.i], n = a.p.length - 1, h = a.p.at(-1); const far = 26, full = [...a.p, ...Array.from({ length: far + n }, (_, k) => [h[0] + DIR[a.d][0] * (k + 1), h[1] + DIR[a.d][1] * (k + 1)])].map(X); m.t += dt; if (m.ok) { const s = 9 * m.t + 46 * m.t * m.t; poly(slice(full, s, n), P[a.c], w, true, a.d, u); if (s > a.r.length + n + 3) m.done = 1; } else { const s = Math.sin(Math.min(1, m.t / .32) * Math.PI) * (m.n + .35); poly(slice(full, s, n), red, w, true, a.d, u); if (m.t > .32) m.done = 1; } }
  if (Rx.calm) anim.forEach(m => m.done = 1); anim = anim.filter(m => !m.done); if (anim.length || spin) raf = requestAnimationFrame(frame);
}
Rx.calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// Vue du cube : une matrice de rotation, une légère perspective. On ne dessine que les faces tournées vers nous.
const CAM = 6; let M = null, vit = null, vol = null, cg = null;
const mul = (a, b) => a.map(r => [0, 1, 2].map(j => r[0] * b[0][j] + r[1] * b[1][j] + r[2] * b[2][j])), app3 = v => [dot(M[0], v), dot(M[1], v), dot(M[2], v)];
const axe = ([x, y, z], t) => { const c = Math.cos(t), s = Math.sin(t), k = 1 - c; return [[c + x * x * k, x * y * k - z * s, x * z * k + y * s], [y * x * k + z * s, c + y * y * k, y * z * k - x * s], [z * x * k - y * s, z * y * k + x * s, c + z * z * k]]; };
const droit = m => { const u = a => { const l = Math.hypot(...a); return a.map(v => v / l); }, a = u(m[0]), b = u(v3(m[1], a, -dot(a, m[1]))); return [a, b, [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]]; }; // corrige les arrondis
const tourne = (dx, dy) => { const k = 1 / geo.R; M = droit(mul(axe([0, 1, 0], dx * k), mul(axe([1, 0, 0], -dy * k), M))); };
const biais = () => mul(axe([1, 0, 0], -.42), axe([0, 1, 0], -.5));
function vers(f) { const n = app3(FACE[f][0]), t = Math.acos(clamp(n[2], -1, 1)); vit = null; if (t < .5) return; let a = [n[1], -n[0], 0]; const l = Math.hypot(...a); a = l < 1e-3 ? [0, 1, 0] : a.map(v => v / l); const go = t - .3; if (Rx.calm) { M = droit(mul(axe(a, go), M)); return kick(); } vol = { a, go, t: 0, m: M }; kick(); }
const proj = P => { const q = app3(P), s = CAM / (CAM - q[2]) * geo.R; return [geo.W / 2 + q[0] * s, geo.H / 2 + q[1] * s]; }, devant = f => app3(FACE[f][0])[2] > 1 / CAM;
// Trajet d'une flèche dans l'espace : points, face de chaque segment, puis l'envol tout droit au-delà du bord
function fil(a) {
  if (a.fil) return a.fil; const n = L.n, F = n * n, C = cube(n), ks = a.p.map(([x, y]) => y * n + x), P = [], G = []; ks.forEach((k, i) => { const f = k / F | 0; if (i) { const o = ks[i - 1], g = o / F | 0; if (g === f) G.push(f); else { const d = [0, 1, 2, 3].find(d => C.nb[o * 4 + d] === k); P.push(v3(p3(n, o), way3(g, d), 1 / n)); G.push(g, f); } } P.push(p3(n, k)); });
  const f = ks.at(-1) / F | 0, w = way3(f, a.d), T = [0]; for (let i = 1; i < P.length; i++) T.push(T[i - 1] + Math.hypot(...v3(P[i], P[i - 1], -1)) * n / 2); P.push(v3(P.at(-1), w, 40)); G.push(f); T.push(T.at(-1) + 20 * n); return a.fil = { P, G, T, len: T.at(-2), f, w };
}
function troncon({ P, G, T }, s, e) { const o = [], pt = (i, t) => { const k = (t - T[i]) / (T[i + 1] - T[i]); return v3(P[i], v3(P[i + 1], P[i], -1), k); }; for (let i = 0; i < G.length; i++) { const a = Math.max(s, T[i]), b = Math.min(e, T[i + 1]); if (b - a > 1e-6) o.push([pt(i, a), pt(i, b), G[i]]); } return o; }
function trait(a, c, w, s = 0, tete = true, air = false) { // air : la flèche a quitté le cube, on la voit partout
  const q = fil(a), l = troncon(q, s, s + q.len); ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = ctx.fillStyle = c; ctx.beginPath(); let der = null; for (const [A, B, f] of l) { if (!devant(f)) { der = null; continue; } const x = proj(A), y = proj(B); if (!der || Math.hypot(der[0] - x[0], der[1] - x[1]) > .5) ctx.moveTo(...x); ctx.lineTo(...y); der = y; } ctx.stroke();
  if (!tete || !l.length) return; const [, H, f] = l.at(-1); if (!devant(f)) return; const N = FACE[f][0], g = v3(l.at(-1)[1], l.at(-1)[0], -1), m = Math.hypot(...g), u = g.map(v => v / m), z = [N[1] * u[2] - N[2] * u[1], N[2] * u[0] - N[0] * u[2], N[0] * u[1] - N[1] * u[0]], r = 2 / L.n; ctx.lineWidth = Math.max(1, geo.u * .08); ctx.beginPath(); ctx.moveTo(...proj(v3(H, u, r * .42))); ctx.lineTo(...proj(v3(v3(H, u, -r * .13), z, r * .34))); ctx.lineTo(...proj(v3(v3(H, u, -r * .13), z, -r * .34))); ctx.closePath(); ctx.fill(); ctx.stroke();
}
function dessineCube(dt, dark, P, red, ok) {
  const { W, H, D } = geo, n = L.n, R = Math.min(W / 2 / 1.62, H / 2 / 1.72, 190); Object.assign(geo, { R, u: R * 2 / n * 1.18 }); $('#fit').hidden = true; M ??= biais();
  if (vol) { vol.t = Math.min(1, vol.t + dt / .45); const k = 1 - (1 - vol.t) ** 3; M = droit(mul(axe(vol.a, vol.go * k), vol.m)); if (vol.t >= 1) vol = null; } else if (vit && !drag) { tourne(vit[0] * dt, vit[1] * dt); const k = Math.exp(-dt * 4); vit = [vit[0] * k, vit[1] * k]; if (Math.hypot(...vit) < 12) vit = null; }
  ctx.setTransform(D, 0, 0, D, 0, 0); ctx.clearRect(0, 0, W, H);
  for (let f = 0; f < 6; f++) { if (!devant(f)) continue; const [N, r, d] = FACE[f], z = app3(N), l = clamp(.35 + z[2] * .5 - z[1] * .22, 0, 1), mix = (a, b) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * l)).join()})`; ctx.beginPath(); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], i) => { const p = proj(v3(v3(N, r, a), d, b)); i ? ctx.lineTo(...p) : ctx.moveTo(...p); }); ctx.closePath(); ctx.fillStyle = dark ? mix([16, 34, 42], [38, 62, 72]) : mix([205, 216, 220], [255, 255, 255]); ctx.fill(); ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.strokeStyle = dark ? '#5d7a85' : '#8b9da4'; ctx.stroke();
    ctx.fillStyle = dark ? '#4d6b76' : '#b3c1c6'; for (let k = f * n * n; k < (f + 1) * n * n; k++) if (occ[k] < 0) { const [x, y] = proj(p3(n, k)); ctx.beginPath(); ctx.arc(x, y, 1.5, 0, 7); ctx.fill(); } }
  const w = Math.max(3, geo.u * .15), busy = new Set(anim.map(a => a.i)); L.A.forEach((a, i) => { if (vide || S.out.includes(i) || busy.has(i)) return; if (i === hint || i === foc) trait(a, dark ? '#ffc06b66' : '#ffb14e88', w * 2.7, 0, false); trait(a, S.red.includes(i) ? red : P[a.c], w); });
  if (pre !== null && !S.out.includes(pre)) { const a = L.A[pre], b = block(pre), q = fil(a), c = b === undefined ? a.r.length + .9 : a.r.indexOf(b) + .55; if (devant(q.f)) { const h = q.P.at(-2); ctx.setLineDash([geo.u * .16, geo.u * .3]); ctx.strokeStyle = b === undefined ? ok : red; ctx.lineWidth = w * .8; ctx.beginPath(); ctx.moveTo(...proj(h)); ctx.lineTo(...proj(v3(h, q.w, c * 2 / n))); ctx.stroke(); ctx.setLineDash([]); } trait(a, ok, w * 1.25); if (b !== undefined) trait(L.A[occ[b]], red, w * 1.15); }
  for (const m of anim) { const a = L.A[m.i], q = fil(a); m.t += dt; if (m.ok) { const s = 7 * m.t + 34 * m.t * m.t; trait(a, P[a.c], w, s); if (s > q.len + a.r.length + 14) m.done = 1; } else { trait(a, red, w, Math.sin(Math.min(1, m.t / .32) * Math.PI) * (m.n + .35)); if (m.t > .32) m.done = 1; } }
  if (Rx.calm) anim.forEach(m => m.done = 1); anim = anim.filter(m => !m.done); if (anim.length || vol || vit && !drag) raf = requestAnimationFrame(frame);
}
function presC(px, py) { let b = -1, bd = Math.max(20, geo.u * .7); L.A.forEach((a, i) => { if (S.out.includes(i)) return; const q = fil(a); for (const [A, B, f] of troncon(q, 0, q.len)) { if (!devant(f)) continue; const [x, y] = proj(A), [x2, y2] = proj(B), l = (x2 - x) ** 2 + (y2 - y) ** 2 || 1, t = clamp(((px - x) * (x2 - x) + (py - y) * (y2 - y)) / l, 0, 1), d = Math.hypot(px - x - (x2 - x) * t, py - y - (y2 - y) * t); if (d < bd) { bd = d; b = i; } } }); return b; }

// ---------- Gestes ----------
const near = (px, py) => { if (L.n) return presC(px, py); let b = -1, bd = .75; L.A.forEach((a, i) => { if (S.out.includes(i)) return; for (let k = 0; k < a.p.length; k++) { const [x, y] = a.p[k], [x2, y2] = a.p[Math.min(k + 1, a.p.length - 1)], gx = (px - geo.ox) / geo.u, gy = (py - geo.oy) / geo.u, l = Math.hypot(x2 - x, y2 - y) || 1, t = clamp(((gx - x) * (x2 - x) + (gy - y) * (y2 - y)) / (l * l), 0, 1), d = Math.hypot(gx - x - (x2 - x) * t, gy - y - (y2 - y) * t); if (d < bd) { bd = d; b = i; } } }); return b; };
let hold = 0, down = -1, drag = null, two = null; const pos = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }, T = new Map(), stop = () => { clearTimeout(hold); hold = 0; down = -1; drag = null; if (pre !== null) { pre = null; kick(); } };
// Un doigt : toucher, appui long pour voir la voie, glisser pour se promener une fois zoomé. Deux doigts : zoomer et se promener.
cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); T.set(e.pointerId, pos(e)); if (T.size > 1) { stop(); two = 1; return; } if (two) return; const p = pos(e); down = near(...p); drag = { p, on: 0, t: performance.now() }; vit = null; foc = -1; clearTimeout(hold); hold = setTimeout(() => { hold = 0; if (geo.u < 15 && !L.n) return; pre = down >= 0 ? down : null; kick(); }, 260); };
cv.onpointermove = e => {
  if (!T.has(e.pointerId)) return; const p = pos(e), o = T.get(e.pointerId); if (T.size === 2) { const [q] = [...T].filter(([k]) => k !== e.pointerId).map(([, v]) => v), d0 = Math.hypot(o[0] - q[0], o[1] - q[1]) || 1, d1 = Math.hypot(p[0] - q[0], p[1] - q[1]); T.set(e.pointerId, p); if (L.n) return tourne((p[0] - o[0]) / 2, (p[1] - o[1]) / 2), kick(); return zoom(d1 / d0, (o[0] + q[0]) / 2, (o[1] + q[1]) / 2, (p[0] - o[0]) / 2, (p[1] - o[1]) / 2); }
  T.set(e.pointerId, p); if (two || !drag) return; if (pre !== null) { const n = near(...p); if (n !== pre && n >= 0) { pre = n; kick(); } return; }
  if (!drag.on && Math.hypot(p[0] - drag.p[0], p[1] - drag.p[1]) > 10) { drag.on = 1; clearTimeout(hold); } if (drag.on && L.n) { const n = performance.now(), dt = Math.max(8, n - drag.t) / 1000, k = Math.min(1, dt * 18); vol = null; tourne(p[0] - o[0], p[1] - o[1]); drag.v = [0, 1].map(i => (drag.v?.[i] || 0) * (1 - k) + (p[i] - o[i]) / dt * k); drag.t = n; kick(); } else if (drag.on && view.z > 1.02) { view.x += p[0] - o[0]; view.y += p[1] - o[1]; kick(); }
};
cv.onpointerup = e => {
  T.delete(e.pointerId); if (two) { if (!T.size) two = null; return; } const p = pos(e), moved = drag?.on, held = pre !== null || !hold; clearTimeout(hold); hold = 0; if (L.n && drag?.v && performance.now() - drag.t < 60 && !Rx.calm) { const m = Math.hypot(...drag.v), k = Math.min(1, 1400 / (m || 1)); vit = drag.v.map(v => v * k); } drag = null; if (vit) kick(); if (pre !== null) { pre = null; kick(); } const n = moved || held ? -1 : near(...p);
  if (!moved && !L.n && geo.u < 17 && zMax(geo.u / view.z) > 1.3) { zoom(30 / geo.u, ...p); if (!zoom.said) { zoom.said = 1; Kit.toast('Grande grille : zoome et déplace-toi à deux doigts.'); } } else if (n >= 0 && n === down) play(n); down = -1; // trop petit pour viser juste : on s'approche au lieu de risquer une goutte
};
cv.onpointercancel = e => { T.delete(e.pointerId); if (!T.size) two = null; stop(); }; cv.oncontextmenu = e => e.preventDefault(); cv.addEventListener('wheel', e => { e.preventDefault(); const p = pos(e); if (L.n) return tourne(-e.deltaX, -e.deltaY), kick(); e.ctrlKey || !e.shiftKey && Math.abs(e.deltaX) < 1 ? zoom(Math.exp(-e.deltaY * .002), ...p) : zoom(1, ...p, -e.deltaX, -e.deltaY); }, { passive: false });
$('#fit').onclick = () => { Object.assign(view, { z: 1, x: 0, y: 0 }); kick(); };
cv.onkeydown = e => { const l = L.A.map((_, i) => i).filter(i => !S.out.includes(i)); if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const k = l.indexOf(foc); foc = l[(k + (e.key === 'ArrowRight' ? 1 : -1) + l.length) % l.length]; const a = L.A[foc]; if (L.n) vers(a.p.at(-1)[1] / L.n | 0); say(L.n ? `Flèche de ${a.p.length} cases, face ${FNOM[a.p.at(-1)[1] / L.n | 0]}. ${block(foc) === undefined ? 'Voie libre.' : 'Bloquée.'}` : `Flèche de ${a.p.length} cases vers ${NOM[a.d]}, pointe colonne ${a.p.at(-1)[0] + 1}, ligne ${a.p.at(-1)[1] + 1}.`); kick(); } else if (e.key === 'Enter' || e.key === ' ') { const f = foc; foc = -1; play(f); } else if (e.key === 'h') giveHint(); else if (e.key === '+' || e.key === '-') zoom(e.key === '+' ? 1.3 : .77, geo.W / 2, geo.H / 2); else return; e.preventDefault(); };

$('#b-stat').innerHTML = svg('stat'); $('#b-set').innerHTML = svg('gear'); $('#t-again').innerHTML = svg('again') + 'Recommencer'; $('#t-hint').innerHTML = svg('bulb') + 'Astuce';
$('#t-hint').onclick = () => { Rx.touched = true; if (S.help || S.miss) return giveHint(); Kit.modal('Une astuce ?', '<p>Elle annule le « Sans faute » et le record de temps de cette grille.</p>', [['Voir l’astuce', giveHint, 'go'], ['Chercher encore']]); };
setInterval(() => { if (S && !vide && (S.out.length || S.miss) && !document.hidden && $('#modal').hidden && S.life > 0) S.sec = (S.sec || 0) + 1; }, 1000); $('#t-day').onclick = modes; $('#t-again').onclick = () => { if (!S.out.length && !S.miss) return; reset(S.day); open(); Rx.touched = true; Rx.save(); };
new ResizeObserver(size).observe($('#wrap')); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', kick); const themeWatch = new MutationObserver(kick); themeWatch.observe(document.documentElement, { attributes: true });
const Game = { key: 'fleches', dump: () => S, label: o => o.mode === 2 ? 'Cube, niveau ' + o.clvl : o.mode ? 'Tournis, niveau ' + o.tlvl : o.day ? 'Défi du jour' : 'Niveau ' + o.lvl, redraw: () => kick(),
  start(o) { S = { v: 1, g: 3, lvl: 1, day: 0, out: [], red: [], life: 3, miss: 0, help: 0, mode: 0, tlvl: 1, clvl: 1, since: 0, geo: null, alts: {}, gd: o ? 0 : 1, ...o, st: { won: 0, perf: 0, streak: {}, dayDone: 0, ...o?.st } }; if (S.alt) { S.alts[S.mode ? 0 : 1] = S.alt; } delete S.alt; if (o && o.g !== 3) { S.g = 3; reset(0); } if (S.day && S.day !== Rx.today()) reset(0); if (S.life <= 0) S.life = 3; open(); if (!o) setTimeout(() => Kit.toast('Touche une flèche dont la voie est libre.'), 700); },
  stats: () => `<table class="tb"><tbody>${[['Niveau atteint', S.lvl], ['Grilles vidées', S.st.won], ['Étoiles gagnées', S.st.stars], ['Sans faute ni astuce', S.st.perf], ['Défi du jour, série en cours', S.st.streak.last >= Rx.yesterday() ? S.st.streak.n : 0], ['Meilleure série', S.st.streak.best], ['Cube, niveau atteint', S.clvl > 1 && S.clvl], ['Tournis, niveau atteint', S.tlvl > 1 && S.tlvl]].filter(r => r[1]).map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody></table>`,
  opts: () => { const key = ['lvl', 'tlvl', 'clvl'][S.mode], go = d => () => { S[key] = Math.max(1, S[key] + d); reset(0); open(); Rx.touched = true; Rx.save(); }; return [...(aDefi() ? [['Mode', [{ i: 'cell', t: 'Classique', r: 1, on: !S.mode, f: () => setMode(0) }, ...(aCube() ? [{ i: 'cell', t: 'Cube', r: 1, on: S.mode === 2, f: () => setMode(2) }] : []), ...(aTournis() ? [{ i: 'again', t: 'Tournis', r: 1, on: S.mode === 1, f: () => setMode(1) }] : [])]]] : []), [S.day ? 'Défi du jour' : `Niveau ${S[key]}`, [{ i: 'prev', t: 'Précédent', stay: 1, no: S[key] < 2 || S.day, f: go(-1) }, { i: 'next', t: 'Passer', stay: 1, no: !!S.day, f: go(1) }]]]; } };
geo = { W: 300, H: 400, D: 1 }; Rx.boot(Game); size();
