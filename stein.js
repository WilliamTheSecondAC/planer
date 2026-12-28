/* Eigene Farben und Naturstein.
   Farbe an Möbeln: Name aus der Palette oder #rrggbb, davor h = Holzmaserung, s = Stein, m = Metall.
   Eigene Fliese: grundfliese~farbe~muster%~glanz%~breite~höhe~fuge in mm~struktur%~farbspiel~verlegung, z. B. travbeige~d8c4a2~120~30~60~60~3~100~5~h */
/* Relief auf sehr kleinen oder weit entfernten Flächen konnte durch null teilen. Ein einziger solcher Bildpunkt machte das ganze Raumlicht schwarz. */
THREE.ShaderChunk.bumpmap_pars_fragment = THREE.ShaderChunk.bumpmap_pars_fragment.replace(/normalize\( dFd([xy])\( surf_pos\.xyz \) \)/g, 'dFd$1( surf_pos.xyz ) / max( length( dFd$1( surf_pos.xyz ) ), 1e-9 )').replace('return normalize( abs( fDet ) * surf_norm - vGrad );', 'vec3 neuN = abs( fDet ) * surf_norm - vGrad; float laenge = length( neuN ); return laenge > 1e-6 ? neuN / laenge : surf_norm;');
THREE.ShaderChunk.opaque_fragment = THREE.ShaderChunk.opaque_fragment.replace('gl_FragColor = vec4( outgoingLight,', 'if ( ! ( dot( outgoingLight, vec3( 1.0 ) ) < 1e5 ) ) outgoingLight = vec3( 0.5 );\ngl_FragColor = vec4( outgoingLight,');
const EIGENFARBE = /^([hsm]?)(#[0-9a-f]{6})$/, EIGENFLIESE = /^([a-z0-9]+)~([0-9a-f]{6})~(\d{1,3})~(\d{1,3})~(\d{1,3}(?:\.5)?)~(\d{1,3}(?:\.5)?)~(\d{1,2})~(\d{1,3})~(\d{1,2})~([oghdfk])$/;
const VERLEGUNG = [['o', 'Wie vorgesehen'], ['g', 'Gerade'], ['h', 'Halb versetzt'], ['d', 'Drittel versetzt'], ['f', 'Fischgrät'], ['k', 'Diagonal']];
function offeneListe(l, lies) {   // Liste, die zusätzlich zu ihren Einträgen auch selbst gemischte Werte kennt
  const alt = new Map(), hol = k => { if (typeof k !== 'string' || k.length > 60 || !/[#~]/.test(k)) return; if (!alt.has(k)) { if (alt.size > 400) alt.clear(); alt.set(k, lies(k) || null); } return alt.get(k) || undefined; };
  return new Proxy(l, {get: (z, k) => Object.hasOwn(z, k) ? z[k] : hol(k), getOwnPropertyDescriptor: (z, k) => Reflect.getOwnPropertyDescriptor(z, k) || (hol(k) ? {value: hol(k), configurable: true, enumerable: true, writable: true} : undefined)});
}
const ART_NAME = {h: 'Eigener Holzton', s: 'Eigener Stein', m: 'Eigener Metallton'};
const farbliste = (l, erlaubt, mach) => offeneListe(l, k => { const t = k.match(EIGENFARBE); return t && erlaubt.includes(t[1]) ? {n: ART_NAME[t[1]] || 'Eigene Farbe', c: t[2], ...mach(t[1])} : null; });
const glanzVon = r => Math.max(0, Math.min(100, Math.round((1 - r) / .92 * 100)));
const eigeneFliese = l => offeneListe(l, k => {
  const t = k.match(EIGENFLIESE), b = t && Object.hasOwn(l, t[1]) && l[t[1]]; if (!b) return null; const [m, g, w, h, s, u, z] = t.slice(3, 10).map(Number), v = t[10]; if (m > 250 || g > 200 || w < 1 || h < 1 || w > 300 || h > 300 || s > 30 || u > 300 || b.leg === 'fugenlos' && v !== 'o') return null;
  const f = {...b, n: b.n + ', angepasst', basis: t[1], c: '#' + t[2], m: m / 100, r: g > 100 ? .08 - (g - 100) * .0005 : 1 - g / 100 * .92, ...(g > 100 && {hg: (g - 100) / 100}), tw: w, th: h, fg: s, st: u / 100, var: z, lv: v, g: b.leg === 'fugenlos' ? 'ohne Fugen' : `${w} × ${h}`.replaceAll('.', ',')};
  if ('ghdf'.includes(v)) { if (b.art !== 'schach') { delete f.leg; delete f.v; } if (['hexa', 'fischf', 'mosaik'].includes(b.art)) f.art = 'platte'; if (b.art === 'fisch') f.art = 'diele'; if (v === 'h') f.v = .5; if (v === 'd') f.v = 1 / 3; if (v === 'f') { if (h > w) [f.tw, f.th] = [h, w]; f.th = 2 * f.tw / Math.max(3, Math.round(2 * f.tw / f.th)); f.leg = 'graet'; } }
  if (v === 'k') f.schraeg = 1; return f;
});
const fliesenWerte = id => { const f = FLIESEN[id]; return {c: f.c, m: Math.round((f.m ?? 1) * 100), g: f.hg ? Math.round(100 + f.hg * 100) : glanzVon(f.r), w: f.tw, h: f.th, s: fugenBreite(f), u: Math.round((f.st ?? 1) * 100), z: Math.round(f.var || 0), v: f.lv || 'o'}; };
const fliesenCode = (id, o = {}) => { const q = {...fliesenWerte(id), ...o}, z = v => Math.max(1, Math.round(v * 2) / 2); return [FLIESEN[id].basis || id, q.c.replace('#', '').toLowerCase(), Math.round(q.m), Math.round(q.g), z(q.w), z(q.h), Math.round(q.s), Math.round(q.u), Math.round(q.z), q.v].join('~'); };
const fugenBreite = f => f.fg ?? (f.leg === 'fugenlos' ? 0 : ['diele', 'fisch'].includes(f.art) ? 1 : Math.round(Math.max(.2, Math.min(.35, f.th / 30)) * 10));

const Stein = (() => {
  const RGB = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), sanft = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  /* Rauschen, das an allen Rändern nahtlos weiterläuft: fx/fy = Zahl der Wellen quer und hoch */
  function rausch(N, fx, fy, okt, r, abfall = .5) {
    const o = new Float32Array(N * N); let a = 1, sum = 0;
    for (let k = 0; k < okt && fx <= N && fy <= N; k++, fx *= 2, fy *= 2, a *= abfall) {
      const g = new Float32Array(fx * fy); for (let i = 0; i < g.length; i++) g[i] = r(); sum += a;
      const X0 = new Int32Array(N), X1 = new Int32Array(N), T = new Float32Array(N); for (let x = 0; x < N; x++) { const u = x * fx / N, i = u | 0, t = u - i; X0[x] = i; X1[x] = (i + 1) % fx; T[x] = t * t * (3 - 2 * t); }
      for (let y = 0, p = 0; y < N; y++) { const v = y * fy / N, j = v | 0, s = v - j, S = s * s * (3 - 2 * s), A = j * fx, B = (j + 1) % fy * fx; for (let x = 0; x < N; x++, p++) { const t = T[x], q = g[A + X0[x]], w = g[B + X0[x]], m = q + (g[A + X1[x]] - q) * t, n = w + (g[B + X1[x]] - w) * t; o[p] += (m + (n - m) * S) * a; } }
    }
    for (let i = 0; i < o.length; i++) o[i] /= sum; return o;
  }
  /* Ein Steinblock, aus dem jede Fliese ein anderes Stück bekommt */
  function block(f, r, N) {
    const c = RGB(f.c), c2 = RGB(f.c2 || f.c), ad = RGB(f.ader || '#8e8a84'), m = f.m ?? 1, R = (...a) => rausch(N, ...a), n = N * N, D = new Float32Array(n), A = new Float32Array(n), Z = new Float32Array(n), H = new Float32Array(n).fill(.85);   // D heller/dunkler, A Anteil Ader, Z Anteil Zweitfarbe, H Höhe
    const hol = (F, x, y) => F[((y | 0) % N + N) % N * N + ((x | 0) % N + N) % N], alle = q => { for (let y = 0, p = 0; y < N; y++) for (let x = 0; x < N; x++, p++) q(p, x, y); };
    const art = f.art;
    if (art === 'trav') { const W = R(2, 2, 3, r), B = R(1, 11, 4, r, .62), P = R(14, 70, 2, r), C = R(3, 3, 4, r); alle((p, x, y) => { const b = hol(B, x, y + (W[p] - .5) * N * .16), l = sanft(.6, .72, P[p]) * sanft(.42, .6, C[p]); D[p] = (b - .5) * .42 + (C[p] - .5) * .16 - l * .13; Z[p] = sanft(.5, .75, b) * .55; H[p] = .9 - l * .8; }); }
    else if (art === 'sandst') { const W = R(2, 2, 3, r), B = R(1, 24, 3, r), C = R(3, 3, 4, r); alle((p, x, y) => { const b = hol(B, x, y + (W[p] - .5) * N * .3), k = r(); D[p] = (b - .5) * .24 + (C[p] - .5) * .1 + (k - .5) * .07; Z[p] = sanft(.45, .8, b) * .5; H[p] = .72 + k * .2; }); }
    else if (art === 'jura') { const C = R(3, 3, 5, r), F = R(26, 26, 2, r), G = R(5, 5, 4, r); alle(p => { const s = sanft(.66, .74, F[p]) * sanft(.45, .6, G[p]); D[p] = (C[p] - .5) * .2 + s * .1 - sanft(.68, .78, 1 - F[p]) * .07; Z[p] = sanft(.52, .72, G[p]) * .5; A[p] = Math.pow(1 - Math.abs(2 * G[p] - 1), 40) * .25; }); }
    else if (art === 'schief') { const B = R(3, 8, 6, r, .58), C = R(4, 5, 5, r, .55), Q = R(2, 2, 4, r); alle(p => { const h = B[p] * .6 + C[p] * .4, k = Math.abs(h * 7 % 1 - .5); D[p] = (h - .5) * .75 - (k < .06 ? .05 : 0); Z[p] = f.c2 ? sanft(.5, .68, Q[p]) * .75 : 0; H[p] = .25 + h * .75; }); }
    else if (art === 'marm') { const W = R(3, 3, 4, r, .55), V = R(2, 2, 4, r, .5), U = R(5, 4, 4, r), C = R(3, 3, 4, r); alle((p, x, y) => { const q = (W[p] - .5) * N * .5, v = Math.pow(1 - Math.abs(2 * hol(V, x + q, y - q * .4) - 1), 22), u = Math.pow(1 - Math.abs(2 * hol(U, x + q * .5, y + q * .5) - 1), 34), k = sanft(.35, .65, C[p]); A[p] = v * (.35 + .65 * k) * .8 + u * .3 * k; D[p] = (C[p] - .5) * .09; Z[p] = f.c2 ? sanft(.5, .8, W[p]) * .6 : 0; }); }
    else if (art === 'quarz') { const W = R(2, 3, 4, r, .55), B = R(2, 4, 5, r, .55), C = R(5, 5, 4, r); alle((p, x, y) => { const b = hol(B, x, y + (W[p] - .5) * N * .7); D[p] = (b - .5) * .34 + (C[p] - .5) * .12; Z[p] = sanft(.45, .65, b) * .8; A[p] = Math.pow(1 - Math.abs(2 * b - 1), 26) * .55; }); }
    else if (art === 'granit') { const G = R(N >> 1, N >> 1, 1, r), K = R(N >> 2, N >> 2, 2, r, .7), C = R(4, 4, 3, r); alle(p => { D[p] = (C[p] - .5) * .08 + sanft(.62, .8, G[p]) * .13; A[p] = sanft(.63, .75, K[p]) * .7; Z[p] = sanft(.64, .72, 1 - G[p]) * .6; }); }
    else { const C = R(3, 3, 5, r, .56), S = R(5, 16, 3, r), U = R(14, 5, 3, r); alle(p => { D[p] = (C[p] - .5) * .24 + (S[p] - .5) * .06 + (U[p] - .5) * .05; H[p] = .72 + S[p] * .16 + U[p] * .12; }); }   // Putz: weiche Wolken und Spuren der Kelle
    const mach = q => { const k = document.createElement('canvas'); k.width = k.height = N; const g = k.getContext('2d'), d = g.createImageData(N, N); q(d.data); g.putImageData(d, 0, 0); return k; };
    return {bild: mach(d => { for (let p = 0, i = 0; p < n; p++, i += 4) { const a = Math.min(1, A[p] * m), z = Math.min(1, Z[p] * m), l = D[p] * m; for (let k = 0; k < 3; k++) { let v = c[k] + (c2[k] - c[k]) * z; v += (ad[k] - v) * a; d[i + k] = l > 0 ? v + (255 - v) * l : v * (1 + l); } d[i + 3] = 255; } }),
      rel: mach(d => { for (let p = 0, i = 0; p < n; p++, i += 4) { d[i] = d[i + 1] = d[i + 2] = 255 * H[p]; d[i + 3] = 255; } })};
  }
  /* Verlegemuster, die kein Raster sind. zelle(Umriss oder null, x, y, b, h, nr) in cm, die Fläche läuft nahtlos weiter */
  const VERBAND = [[0, 0, 60, 40], [60, 0, 40, 60], [100, 0, 20, 20], [100, 20, 20, 40], [0, 40, 40, 40], [40, 40, 20, 20], [40, 60, 40, 60], [0, 80, 40, 40], [80, 60, 40, 40], [80, 100, 40, 20]];
  function lege(f, r, zelle) {
    if (f.leg === 'roemisch') { const s = f.tw / 60, W = 120 * s; VERBAND.forEach(([x, y, w, h], i) => { for (const a of [-W, 0]) for (const b of [-W, 0]) if (x * s + a + w * s > 0 && y * s + b + h * s > 0) zelle(null, x * s + a, y * s + b, w * s, h * s, i); }); return; }
    const W = 120, H = f.leg === 'riegel' ? Math.max(1, Math.round(W / f.th)) * f.th : W;
    if (f.leg === 'riegel') { let nr = 0; for (let y = 0; y < H - .01; y += f.th) { const l = []; let x = 0; while (x < W) { const b = f.tw * (.45 + r() * .9); l.push(b); x += b; } const k = W / x; x = -r() * l[0]; const x0 = x; for (const b of l) { zelle(null, x, y, b * k, f.th, nr++); if (x < 0) zelle(null, x + W, y, b * k, f.th, nr - 1); x += b * k; } if (x < W) zelle(null, x, y, x0 + W - x, f.th, nr); } return; }
    /* Kiesel und Polygonplatten: Zellen um leicht verschobene Punkte */
    const n = Math.max(3, Math.round(W / f.tw)), P = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) P.push([(i + .5 + (j % 2) * .5 + (r() - .5) * .62) * W / n, (j + .5 + (r() - .5) * .62) * W / n]);
    const S = W / n, um = P.flatMap(([x, y], q) => [-W, 0, W].flatMap(a => [-W, 0, W].map(b => [x + a, y + b, q]))).filter(([x, y]) => x > -2 * S && y > -2 * S && x < W + 2 * S && y < W + 2 * S);
    for (const [x, y, q] of um) { let e = [[x - 2 * S, y - 2 * S], [x + 2 * S, y - 2 * S], [x + 2 * S, y + 2 * S], [x - 2 * S, y + 2 * S]];
      for (const [a, b] of um) { const dx = a - x, dy = b - y, L = Math.hypot(dx, dy); if (L < .01 || L > 3.6 * S) continue; const lim = L / 2, w = ([u, v]) => ((u - x) * dx + (v - y) * dy) / L - lim, o = []; for (let i = 0; i < e.length; i++) { const p = e[i], s = e[(i + 1) % e.length], wp = w(p), ws = w(s); if (wp <= 0) o.push(p); if (wp * ws < 0) { const t = wp / (wp - ws); o.push([p[0] + (s[0] - p[0]) * t, p[1] + (s[1] - p[1]) * t]); } } e = o; if (e.length < 3) break; }
      if (e.length < 3) continue; const xs = e.map(p => p[0]), ys = e.map(p => p[1]), a = Math.min(...xs), b = Math.min(...ys); if (a > W || b > W || Math.max(...xs) < 0 || Math.max(...ys) < 0) continue; zelle(e, a, b, Math.max(...xs) - a, Math.max(...ys) - b, q, x, y); }
  }
  const arten = new Set(['trav', 'sandst', 'jura', 'schief', 'marm', 'quarz', 'granit', 'putz']);
  return {block, lege, ist: f => arten.has(f.art), RGB};
})();
