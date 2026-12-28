/* Wie breit ist das feste Glas einer Dusche? Ohne eigenes Maß (gl) steht es wie immer. x/z: freie Kante, dx/dz: Ziehrichtung, von der Mitte des Teils aus */
function glasMass(t, w, d, o = {}, gl) {
  let q = null; const e = o.Einstieg || 'Offen', g = o.Glas || 'Rechts';
  if (t === 'duschefront' && e !== 'Vorhang') {
    const s = o.Brause === 'Links' ? -1 : 1, std = w - Math.min(e === 'Schiebetür' ? 65 : 75, w - 20), tuer = {Offen: w - 10, Schiebetür: w / 1.6}[e] || 100;
    q = {std, min: Math.min(std, Math.max(10, Math.ceil(w - tuer))), max: Math.max(std, w - 45), einstieg: w, kante: v => [s * (w / 2 - v), d / 2 - 1.5], dx: -s, dz: 0};
  }
  if (t === 'dusche' && (g === 'Rechts' || g === 'Links')) { const s = g === 'Links' ? -1 : 1; q = {std: d, min: Math.min(d, 30), max: d, mit: 'd', kante: v => [s * (w / 2 - 1), v - d / 2], dx: 0, dz: 1}; }
  if (t === 'dusche' && g === 'Vorne') q = {std: w * .62, min: Math.min(w * .62, 30), max: w, einstieg: w, kante: v => [v - w / 2, d / 2 - 1], dx: 1, dz: 0};
  if (q) { q.v = Number.isFinite(gl) ? Math.min(q.max, Math.max(q.min, gl)) : q.std; [q.x, q.z] = q.kante(q.v); } return q;
}
/* Texturen, Materialien und 3D-Modelle. Alles wird aus Maßen in cm berechnet, es gibt keine Modelldateien.
   Ein Modell steht mit der Mitte auf dem Nullpunkt, die Rückseite zeigt nach -z, vorne ist +z. */
const Modelle = (() => {
  const T = THREE, PI = Math.PI;
  const zufall = s => () => ((s = Math.imul(s ^ (s >>> 15), 1 | s) + 0x6D2B79F5 | 0, ((s ^ (s >>> 14)) >>> 0) / 4294967296));
  const ton = (hex, d) => { const c = new T.Color(hex), h = {}; c.getHSL(h); return '#' + c.setHSL(h.h, h.s, Math.min(1, Math.max(0, h.l + d / 100))).getHexString(); };

  /* ---------- Texturen ---------- */
  function maserung(g, x, y, w, h, c, r, dichte = 1, kraft = 1) {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.fillStyle = c; g.fillRect(x, y, w, h);
    const n = Math.round(h * .55 * dichte), p1 = r() * 6, p2 = r() * 6;
    for (let i = 0; i < n; i++) {
      const y0 = y + r() * h, a = h * .03 * r(), dunkel = r() > .3;
      g.strokeStyle = ton(c, dunkel ? -9 - r() * 8 : 5); g.globalAlpha = Math.min(1, (.1 + r() * .22) * kraft); g.lineWidth = .6 + r() * 1.8;
      g.beginPath();
      for (let k = 0; k <= 16; k++) { const t = k / 16 * 2 * PI; g.lineTo(x + w * k / 16, y0 + a * Math.sin(t + p1) + a * .5 * Math.sin(2 * t + p2)); }
      g.stroke();
    }
    g.restore();
  }
  function flecken(g, x, y, w, h, c, r, kraft = 1) {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = c; g.fillRect(x, y, w, h);
    for (let i = 0; i < 26; i++) {
      const R = w * (.08 + r() * .3), px = x + r() * w, py = y + r() * h, v = g.createRadialGradient(px, py, 0, px, py, R), f = ton(c, (r() > .5 ? 3 : -4) * kraft);
      v.addColorStop(0, f + '55'); v.addColorStop(1, f + '00'); g.fillStyle = v; g.fillRect(x, y, w, h);
    }
    for (let i = 0; i < w * h / 260; i++) { g.fillStyle = ton(c, r() > .5 ? 6 : -8); g.globalAlpha = .25; g.fillRect(x + r() * w, y + r() * h, 1.4, 1.4); }
    g.restore();
  }
  /* Fliese aus einem Bild: umgefärbt über den Farbton des Originals, Relief aus den hellen und dunklen Stellen */
  const fotoMerk = new Map();
  function fotoStueck(f, kr) {
    const i = f.bild, key = f.basis + f.c + kr + '|' + i.src.length, alt = fotoMerk.get(key); if (alt) return alt; const c = document.createElement('canvas'), z = document.createElement('canvas'); c.width = z.width = i.naturalWidth; c.height = z.height = i.naturalHeight; const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(i, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height), o = new ImageData(c.width, c.height), orig = FLIESEN[f.basis]?.c || f.c, hex = s => [1, 3, 5].map(k => parseInt(s.slice(k, k + 2), 16) / 255), a = hex(orig), n = hex(f.c), eng = v => Math.min(.985, Math.max(.015, v)), L = a.map((v, k) => { const e = orig === f.c ? 1 : Math.log(eng(n[k])) / Math.log(eng(v)); return Uint8ClampedArray.from({length: 256}, (_, q) => 255 * Math.min(1, Math.max(0, v + (q / 255 - v) * kr)) ** e); });
    for (let p = 0; p < d.data.length; p += 4) { const l = d.data[p] * .3 + d.data[p + 1] * .59 + d.data[p + 2] * .11; for (let k = 0; k < 3; k++) { d.data[p + k] = L[k][d.data[p + k]]; o.data[p + k] = 150 + l * .35; } o.data[p + 3] = 255; } g.putImageData(d, 0, 0); z.getContext('2d').putImageData(o, 0, 0); if (fotoMerk.size > 5) fotoMerk.delete(fotoMerk.keys().next().value); const s = {c, z}; fotoMerk.set(key, s); return s;
  }
  function fotoFliese(f, g, b, x, y, w, h, r, kr) {
    if (!f.bild?.complete || !f.bild.naturalWidth) { g.fillStyle = f.c; g.fillRect(x, y, w, h); return; } const s = fotoStueck(f.basis ? f : {...f, basis: f.n}, kr); g.imageSmoothingQuality = 'high'; g.drawImage(s.c, x, y, w, h); b.drawImage(s.z, x, y, w, h);
    if (f.var) { const k = (r() - .5) * f.var * .02; g.fillStyle = k > 0 ? `rgba(255,255,255,${k * 1.6})` : `rgba(30,20,10,${-k * 1.6})`; g.fillRect(x, y, w, h); }
  }
  const vergiss = k => { fotoMerk.clear(); for (const o of [cache, tex]) for (const q of Object.keys(o)) if (q.startsWith(k)) delete o[q]; };
  const cache = {}, eng = (o, max, weg) => { const l = Object.keys(o).filter(k => /[#~]/.test(k)); for (const k of l.slice(0, Math.max(0, l.length - max))) { weg(o[k]); delete o[k]; } };   // selbst gemischte Farben nicht endlos aufheben
  function leinwand(id, fuge, klein) {   // klein = nur für ein Vorschaubild
    const key = id + '|' + fuge;
    if (cache[key]) return cache[key];
    const f = FLIESEN[id], fc = (FUGEN[fuge] || FUGEN.hell).c, kr = f.m ?? 1, r1 = zufall((f.basis || id).length * 977 + Math.round(f.tw * 31)), r = () => (r2 || r1)(), stein = Stein.ist(f), graetS = f.leg === 'graet', wabe = f.art === 'hexa' || f.leg === 'hexa', frei = ['roemisch', 'riegel', 'polygon', 'kiesel'].includes(f.leg);
    const holz = f.art === 'diele' || f.art === 'fisch', graet = f.art === 'fisch' || f.art === 'fischf' || graetS;
    let r2 = null;
    // Kachelbare Fläche in cm, immer ein Vielfaches der Fliese
    let W = f.tw, H = f.th;
    if (graet) W = H = f.tw * 2;
    else { while (W < 100) W += f.tw; while (H < 100) H += f.th; if (f.v && Math.round(H / f.th) % 2 && f.v === .5) H += f.th; if (f.v === 1 / 3) while (Math.round(H / f.th) % 3) H += f.th; if (f.art === 'schach') { W = H = 80; } if (wabe) { W = f.tw * Math.max(2, Math.round(90 / f.tw)); H = Math.max(1, Math.round(78 / f.th / 1.5)) * 2 * f.th * .75; } if (f.leg === 'roemisch') W = H = f.tw * 2; else if (frei) { W = H = 120; if (f.leg === 'riegel') H = Math.max(1, Math.round(120 / f.th)) * f.th; } else if (f.leg === 'fugenlos') W = H = 200; }
    const px = Math.min((klein ? 380 : 1024) / Math.max(W, H), 10), cw = Math.round(W * px), ch = Math.round(H * px);
    const bild = document.createElement('canvas'), rel = document.createElement('canvas');
    bild.width = rel.width = cw; bild.height = rel.height = ch;
    const g = bild.getContext('2d'), b = rel.getContext('2d');
    const spalt = f.fg !== undefined ? f.fg / 10 : holz ? .1 : Math.max(.2, Math.min(.35, f.th / 30)), bk = stein && Stein.block(f, r, klein ? 192 : 512), bcm = f.leg === 'fugenlos' ? 200 : f.tw < 12 ? 40 : 110;
    g.fillStyle = holz ? ton(f.c, -22) : fc; g.fillRect(0, 0, cw, ch); b.fillStyle = '#555'; b.fillRect(0, 0, cw, ch);
    const fliese = (x, y, w, h, nr) => {
      if (stein) {   // jede Fliese ist ein anderes Stück aus demselben Block
        const N = bk.bild.width, sw = Math.min(N, Math.max(2, w / px / bcm * N)), sh = Math.min(N, Math.max(2, h / px / bcm * N)), sx = r() * (N - sw), sy = r() * (N - sh), k = (r() - .5) * (f.var || 0) * .02, dreh = r() > .5;
        for (const [q, b0] of [[g, bk.bild], [b, bk.rel]]) { q.save(); q.beginPath(); q.rect(x, y, w, h); q.clip(); q.translate(x + w / 2, y + h / 2); if (dreh) q.rotate(PI); q.drawImage(b0, sx, sy, sw, sh, -w / 2, -h / 2, w, h); q.restore(); }
        g.fillStyle = k > 0 ? `rgba(255,255,255,${k * 1.6})` : `rgba(30,20,10,${-k * 1.6})`; g.fillRect(x, y, w, h); if (w > 24 && h > 24) { g.strokeStyle = 'rgba(40,30,20,.16)'; g.lineWidth = 1; g.strokeRect(x + .5, y + .5, w - 1, h - 1); } return;
      }
      if (f.art === 'foto') { fotoFliese(f, g, b, x, y, w, h, r, kr); return; }
      const c = f.var ? ton(f.c, (r() - .5) * f.var * .55 * kr) : f.c;
      if (holz) { maserung(g, x, y, w, h, ton(f.c, (r() - .5) * 9 * Math.min(1.6, kr)), r, 1.1, kr); if (f.ast) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); for (let i = 0; i < 3; i++) if (r() > .6) { const a = h * (.06 + r() * .07), X = x + r() * w, Y = y + h * (.2 + r() * .6); for (const [k, al] of [[2.6, .08], [1.6, .16], [1, .28], [.5, .22]]) { g.globalAlpha = al * Math.min(1.5, kr); g.fillStyle = ton(f.c, k > 1 ? -14 : -34); g.beginPath(); g.ellipse(X, Y, a * k * 1.5, a * k * .7, 0, 0, 7); g.fill(); } } g.restore(); } }
      else if (f.art === 'kalk') { flecken(g, x, y, w, h, ton(c, (r() - .5) * 3), r, kr); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); for (let i = 0; i < 90; i++) { const a = x + r() * w, q = y + r() * h; g.fillStyle = ton(c, r() > .4 ? -9 : 5); g.globalAlpha = .12 + r() * .16; g.beginPath(); g.ellipse(a, q, 2 + r() * 14, .6 + r() * 1.6, (r() - .5) * .5, 0, 7); g.fill(); } g.restore(); }
      else if (f.art === 'stein') flecken(g, x, y, w, h, ton(c, (r() - .5) * 2), r, kr);
      else if (f.art === 'terrazzo') {
        g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = c; g.fillRect(x, y, w, h);
        const farben = f.farben || ['#b9a58c', '#8f9489', '#cfc6b8', '#a8755a', '#6f7577', '#ddd2bf'];
        for (let i = 0; i < 260 * kr; i++) {
          const R = px * (f.korn || 1) * (.25 + r() * r() * 1.5), mx = x + r() * w, my = y + r() * h, a0 = r() * 6;
          g.fillStyle = farben[r() * 6 | 0]; g.globalAlpha = .75; g.beginPath();
          for (let k = 0; k < 5; k++) { const a = a0 + k * 1.257, q = R * (.6 + r() * .5); g.lineTo(mx + q * Math.cos(a), my + q * Math.sin(a)); }
          g.fill();
        }
        g.restore();
      } else if (f.art === 'marmor') {
        flecken(g, x, y, w, h, c, r); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
        for (let i = 0; i < 7; i++) {
          let mx = x + r() * w * .7, my = y; g.strokeStyle = '#8e9296'; g.globalAlpha = Math.min(1, (.1 + r() * .22) * kr); g.lineWidth = .8 + r() * 3; g.beginPath(); g.moveTo(mx, my);
          while (my < y + h) { mx += (r() - .2) * w * .07; my += h * .07; g.lineTo(mx, my); } g.stroke();
        }
        g.restore();
      } else if (f.art === 'mosaik') {   // Blüten aus vier Blättern, mit Mosaikfugen
        g.fillStyle = c; g.fillRect(x, y, w, h); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x + w / 2, y + h / 2); const L = Math.hypot(w, h) / 2;
        for (let k = 0; k < 4; k++) { g.save(); g.rotate(PI / 4 + k * PI / 2); g.fillStyle = '#f3f0ea'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L / 2, L * .42, L, 0); g.quadraticCurveTo(L / 2, -L * .42, 0, 0); g.fill(); g.restore(); }
        g.strokeStyle = 'rgba(150,145,135,.55)'; g.lineWidth = Math.max(1, w / 90); for (let k = -6; k <= 6; k++) { g.beginPath(); g.moveTo(k * w / 12, -h); g.lineTo(k * w / 12, h); g.moveTo(-w, k * h / 12); g.lineTo(w, k * h / 12); g.stroke(); } g.restore();
      } else { g.fillStyle = f.art === 'schach' && nr % 2 ? f.c2 : c; g.fillRect(x, y, w, h);
        if (f.var) { const v = g.createLinearGradient(x, y, x + w, y + h); v.addColorStop(0, 'rgba(255,255,255,.12)'); v.addColorStop(1, 'rgba(0,0,0,.05)'); g.fillStyle = v; g.fillRect(x, y, w, h); } }
      const hell = 215 + r() * 40 | 0; b.fillStyle = `rgb(${hell},${hell},${hell})`;
      if (f.glanz) {   // handgemachte Fliesen: jede leicht gekippt und gewellt, dadurch glänzt jede etwas anders
        const v = b.createLinearGradient(x, y, x + (r() - .5) * 2 * w, y + (r() > .5 ? h : -h)), t = 14 + r() * 26, g1 = q => { const n = hell - t * q | 0; return `rgb(${n},${n},${n})`; }; v.addColorStop(0, g1(0)); v.addColorStop(.35, g1(.55)); v.addColorStop(.6, g1(.4)); v.addColorStop(1, g1(1)); b.fillStyle = v;
        const e = g.createLinearGradient(x, y, x, y + h); e.addColorStop(0, 'rgba(255,255,255,.16)'); e.addColorStop(.25 + r() * .4, 'rgba(255,255,255,0)'); e.addColorStop(1, 'rgba(20,40,35,.13)'); g.fillStyle = e; g.fillRect(x, y, w, h);
      }
      b.fillRect(x, y, w, h);
      if ((f.st ?? 1) > 1 && !f.glanz && !holz) { const k = Math.min(1, (f.st - 1) / 2); b.save(); b.beginPath(); b.rect(x, y, w, h); b.clip(); for (let i = 0; i < 14; i++) { const R = Math.max(w, h) * (.1 + r() * .22), X = x + r() * w, Y = y + r() * h, G = b.createRadialGradient(X, Y, 0, X, Y, R); G.addColorStop(0, r() > .5 ? `rgba(255,255,255,${.5 * k})` : `rgba(60,60,60,${.45 * k})`); G.addColorStop(1, 'rgba(128,128,128,0)'); b.fillStyle = G; b.fillRect(x, y, w, h); } b.restore(); }
    };
    const s = spalt * px;
    if (f.leg === 'fugenlos') { g.drawImage(bk.bild, 0, 0, cw, ch); b.drawImage(bk.rel, 0, 0, cw, ch); }
    else if (frei) {
      Stein.lege(f, r, (e, x, y, w, h, nr, mx, my) => {
        if (!e) return fliese(x * px + s / 2, y * px + s / 2, w * px - s, h * px - s, nr);
        /* gleiche Zelle an der anderen Kante muss gleich aussehen */ const alt = r2; r2 = zufall(nr * 7919 + 13); const kies = f.leg === 'kiesel', k = 1 - spalt / Math.max(w, h) * (kies ? 1.1 : 1), P = e.map(([u, v]) => [(mx + (u - mx) * k) * px, (my + (v - my) * k) * px]);
        for (const q of [g, b]) { q.save(); q.beginPath(); if (kies) { P.forEach((p, i) => { const n = P[(i + 1) % P.length], m = [(p[0] + n[0]) / 2, (p[1] + n[1]) / 2]; if (!i) { const l = P.at(-1); q.moveTo((l[0] + p[0]) / 2, (l[1] + p[1]) / 2); } q.quadraticCurveTo(...p, ...m); }); } else P.forEach(p => q.lineTo(...p)); q.closePath(); q.clip(); }
        fliese(x * px, y * px, w * px, h * px, nr); if (kies) { const G = b.createRadialGradient(mx * px, my * px, 0, mx * px, my * px, Math.max(w, h) * px * .55); G.addColorStop(0, 'rgba(255,255,255,.5)'); G.addColorStop(1, 'rgba(60,60,60,.75)'); b.fillStyle = G; b.fillRect(x * px, y * px, w * px, h * px); const L = g.createRadialGradient((mx - w * .12) * px, (my - h * .14) * px, 0, mx * px, my * px, Math.max(w, h) * px * .56); L.addColorStop(0, 'rgba(255,255,255,.2)'); L.addColorStop(.6, 'rgba(255,255,255,0)'); L.addColorStop(1, 'rgba(30,20,10,.22)'); g.fillStyle = L; g.fillRect(x * px, y * px, w * px, h * px); }
        g.restore(); b.restore(); r2 = alt;
      });
      if (f.leg === 'riegel') { /* Steine stehen verschieden weit vor */ const z = zufall(5); b.globalCompositeOperation = 'multiply'; for (let i = 0; i < 140; i++) { b.fillStyle = `rgba(90,90,90,${z() * .5})`; b.fillRect(z() * cw, Math.floor(z() * H / f.th) * f.th * px, f.tw * px * (.4 + z() * .6), f.th * px); } b.globalCompositeOperation = 'source-over'; }
    } else if (graet) {
      // Treppenmuster: waagerechte und senkrechte Stäbe im Wechsel, läuft nach zwei Stablängen wieder glatt an
      const B = f.th * px, L = f.tw * px, N = Math.round(W / f.th);
      const stab = (x, y, w, h) => { for (const dx of [-cw, 0, cw]) for (const dy of [-ch, 0, ch]) if (x + dx < cw && y + dy < ch && x + dx + w > 0 && y + dy + h > 0) {
        if (w > h) fliese(x + dx + s / 2, y + dy + s / 2, w - s, h - s, 0);
        else { g.save(); b.save(); for (const q of [g, b]) { q.translate(x + dx + w, y + dy); q.rotate(PI / 2); } fliese(s / 2, s / 2, h - s, w - s, 0); g.restore(); b.restore(); } } };
      for (let i = 0; i < N; i++) { stab(i * B, i * B, L, B); stab(i * B, (i + 1) * B, B, L); stab(i * B + L, i * B, B, L); stab(i * B + L, i * B + L, L, B); }
    } else if (wabe) {
      const a = f.tw * px, hh = f.th * px, reihe = hh * .75;
      for (let j = -1; j <= Math.ceil(ch / reihe); j++) for (let i = -1; i <= Math.ceil(cw / a); i++) {
        const mx = i * a + (((j % 2) + 2) % 2 ? a / 2 : 0), my = j * reihe;
        const farbe = ton(f.c, (((i + 6) % 6 * 7 + (j + 6) % 6 * 11) % 5 - 2) * .9);
        if (stein) { r2 = zufall(((i + 60) % Math.round(W / f.tw)) * 31 + ((j + 60) % Math.round(H / reihe * px)) * 517 + 3); for (const q of [g, b]) { q.save(); q.beginPath(); for (let k = 0; k < 6; k++) { const w = PI / 6 + k * PI / 3, R = hh / 2 - s * .6; q.lineTo(mx + R * Math.cos(w), my + R * Math.sin(w)); } q.closePath(); q.clip(); } fliese(mx - a / 2, my - hh / 2, a, hh, 0); g.restore(); b.restore(); r2 = null; continue; }
        for (const [q, c] of [[g, farbe], [b, '#eee']]) { q.fillStyle = c; q.beginPath(); for (let k = 0; k < 6; k++) { const w = PI / 6 + k * PI / 3, R = hh / 2 - s * .6; q.lineTo(mx + R * Math.cos(w), my + R * Math.sin(w)); } q.fill(); }
      }
    } else {
      const nx = Math.round(W / f.tw), ny = Math.round(H / f.th), tw = cw / nx, th = ch / ny;
      for (let j = 0; j < ny; j++) for (let i = -1; i < nx; i++) {
        const v = f.v === .5 ? (j % 2) * .5 : f.v ? (j * f.v + 1e-6) % 1 : 0, x = (i + v) * tw;
        if (x + tw <= 0) continue;
        if (!v && i < 0) continue;
        fliese(x + s / 2, j * th + s / 2, tw - s, th - s, i + j);
      }
    }
    const fertig = {bild, rel, W, H, px, f}; if (klein) return fertig; eng(cache, 14, () => {}); return cache[key] = fertig;
  }
  const tex = {};
  const glanzLicht = {value: new T.Color(3, 3, 3)};
  function flaeche(id, fuge) {
    const key = id + '|' + fuge;
    if (tex[key]) return tex[key];
    const q = leinwand(id, fuge), mach = (c, srgb) => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / q.W, 1 / q.H); if (q.f.art === 'fischf' || q.f.leg === 'graet' || q.f.schraeg) t.rotation = PI / 4; t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; return t; };
    eng(tex, 12, m => { m.map.dispose(); m.bumpMap.dispose(); m.dispose(); });
    const hg = q.f.hg || 0;   // über 100 % Glanz: Glasur als eigene spiegelnde Schicht
    const m = tex[key] = new T[hg ? 'MeshPhysicalMaterial' : 'MeshStandardMaterial']({map: mach(q.bild, 1), bumpMap: mach(q.rel), bumpScale: (1 - hg * .4) * (q.f.st ?? 1) * (({schief: 3, putz: .5, trav: .75, sandst: 1.2})[q.f.art] * (q.f.leg === 'riegel' ? 2.4 : 1) || (q.f.leg === 'riegel' ? 3 : q.f.leg === 'kiesel' ? 2.5 : 1.2)), roughness: q.f.r, envMapIntensity: .9 + hg * .4, ...(hg && {clearcoat: hg, clearcoatRoughness: .02})});
    if (hg) m.onBeforeCompile = p => {   // heller Raum mit Fenstern, der sich in der Glasur spiegelt; gerechnet statt fotografiert, kostet fast nichts
      p.uniforms.glanzLicht = glanzLicht; p.uniforms.hochglanz = {value: hg};
      p.fragmentShader = 'uniform vec3 glanzLicht; uniform float hochglanz;\n' + p.fragmentShader.replace('#include <opaque_fragment>', `{ vec3 gv = normalize(vViewPosition), gn = normalize(mix(nonPerturbedNormal, normal, .3)), gr = inverseTransformDirection(reflect(-gv, gn), viewMatrix);
        vec3 gp = (vec4(-vViewPosition, 0.) * viewMatrix).xyz + cameraPosition + gr * 2.2; float ga = abs(fract((gp.x + gp.z) * .5 + gp.y * .12) - .5), gf = smoothstep(.17, .08, ga);
        outgoingLight += glanzLicht * hochglanz * gf * (.05 + .95 * pow(1. - saturate(dot(gv, gn)), 5.)); }
        #include <opaque_fragment>`);
    };
    return m;
  }
  const mats = {};
  let eigenLicht = '';   // Leuchte mit eigener Helligkeit oder Farbe: '@Prozent@Kelvin'
  const merk = (k, f) => { if (eigenLicht && /^(lic|led|papier|ndl|sch(led|lam).*)$/.test(k)) k += eigenLicht; if (mats[k]) return mats[k]; if (k.includes('#')) eng(mats, 70, m => { m.map?.dispose(); m.dispose(); }); const m = mats[k] = f(); if (m.isMaterial) m.name = k; return m; };
  function holzTex(c, ast) {   // Maserung für Möbel
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; maserung(cv.getContext('2d'), 0, 0, 1024, 512, c, zufall(c.charCodeAt(2) * 91 + 7), .8);
    if (ast) { const g = cv.getContext('2d'), r = zufall(23); for (let i = 0; i < 17; i++) { const x = r() * 1024, y = r() * 512, a = 3 + r() * 5; for (const [k, al] of [[3.4, .1], [2.2, .16], [1.3, .45], [.7, .7]]) { g.globalAlpha = al; g.fillStyle = k < 1 ? '#3b2413' : '#7a5230'; g.beginPath(); g.ellipse(x, y, a * k * 1.5, a * k * .75, 0, 0, 7); g.fill(); } g.globalAlpha = .5; g.strokeStyle = '#4a2f1a'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - a * 4, y + r() * 4 - 2); g.lineTo(x + a * 3, y); g.stroke(); } g.globalAlpha = 1; }
    const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / 160, 1 / 60); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  function steinTex(m) { const t = new T.CanvasTexture(Stein.block({c: m.c, c2: m.c2 || ton(m.c, -9), ader: m.ader || ton(m.c, 12), art: m.stein}, zufall(77), 384).bild); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / 100, 1 / 100); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }
  const mat = {
    MAT: k => merk('m' + k, () => { const m = MAT[k]; return new T.MeshStandardMaterial(m.stein ? {map: steinTex(m), roughness: m.stein === 'marm' ? .28 : .6} : m.holz ? {map: holzTex(m.c, m.ast), roughness: .62} : m.metall ? {color: m.c, roughness: .28, metalness: 1} : {color: m.c, roughness: .55}); }),
    METALL: k => merk('e' + k, () => { const m = METALL[k]; return new T.MeshStandardMaterial({color: m.c, roughness: m.r, metalness: m.m ?? 1}); }),
    STOFF: k => merk('s' + k, () => new T.MeshStandardMaterial({color: STOFF[k].c, roughness: 1, side: T.DoubleSide, bumpMap: webTex(), bumpScale: 1.5})),
    farbe: c => merk('f' + c, () => new T.MeshStandardMaterial({color: c, roughness: .92})),
    keramik: _ => merk('ker', () => new T.MeshPhysicalMaterial({color: '#fafaf8', roughness: .16, clearcoat: .6, clearcoatRoughness: .1, side: T.DoubleSide})),
    dunkel: () => merk('dkl', () => new T.MeshStandardMaterial({color: '#26282a', roughness: .6})),
    glas: () => merk('gls', () => new T.MeshStandardMaterial({color: '#cfe2e0', roughness: .04, metalness: .1, transparent: true, opacity: .2, depthWrite: false, side: T.DoubleSide, envMapIntensity: 1.6})),
    kante: () => merk('kan', () => new T.MeshStandardMaterial({color: '#8fb5ae', roughness: .2, transparent: true, opacity: .75})),
    licht: () => zu ? mat.lichtAus() : merk('lic', () => new T.MeshStandardMaterial({color: '#fff', emissive: '#ffe9c9', emissiveIntensity: .9, roughness: .5})),
    led: () => zu ? mat.lichtAus() : merk('led', () => new T.MeshStandardMaterial({color: '#fff', emissive: '#ffe9c9', emissiveIntensity: .9, roughness: .5})),
    lichtAus: () => merk('lia', () => new T.MeshStandardMaterial({color: '#f3f1ec', roughness: .45})),
    schein: (k, art) => merk('sch' + k + art, () => new T.MeshBasicMaterial({map: scheinTex(art), color: '#ffd9a8', transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, side: T.DoubleSide})),
    blatt: d => merk('bl' + d, () => new T.MeshStandardMaterial({color: ['#5c7a52', '#48674a', '#738f62'][d], roughness: .7, side: T.DoubleSide})),
  };
  /* Jeder Baustein lässt sich umfärben, auch was keine eigene Farbwahl hat: it.f = {Schlüssel: Farbe}. Schlüssel = Name des Materials */
  let feste = null;   // während ein Möbel gebaut wird: {um: Umfärbungen, da: gefundene Bausteine}
  const FESTPAL = k => k[0] === 'e' ? 'METALL' : k[0] === 's' ? 'STOFF' : 'MAT', M0 = {...mat};
  const festName = k => k === 'ker' ? 'Keramik' : k === 'dkl' ? 'Dunkle Teile' : k === 'bl' ? 'Blätter' : k[0] === 'e' ? METALL[k.slice(1)]?.n : k[0] === 's' ? 'Stoff ' + STOFF[k.slice(1)]?.n : k[0] === 'm' ? MAT[k.slice(1)]?.n : null;
  for (const [art, vor] of [['MAT', 'm'], ['METALL', 'e'], ['STOFF', 's'], ['keramik', 'ker'], ['dunkel', 'dkl'], ['blatt', 'bl']]) mat[art] = k => {
    if (!feste || art === 'keramik' && k === 1) return M0[art](k); const key = ['keramik', 'dunkel', 'blatt'].includes(art) ? vor : vor + k; feste.da.add(key); const v = feste.um[key]; if (!v) return M0[art](k);
    if (art !== 'blatt') return M0[FESTPAL(key)](v); const c = ton(MAT[v].c, [0, -6, 6][k]); return merk('blatt' + c, () => { const q = M0.blatt(k).clone(); q.color.set(c); return q; });
  };
  function festeTeile(it) { const da = new Set(); feste = {um: {}, da}; try { moebel({...it, f: undefined}, true); } finally { feste = null; } return [...da].filter(festName); }
  let zu = false;   // Lampe ausgeschaltet
  const scheine = {};
  function scheinTex(art) {   // weicher Lichtschein: 'rand' um ein Rechteck, 'rund' als Fleck, 'band' läuft nach oben aus
    if (scheine[art]) return scheine[art]; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), d = g.createImageData(128, 128);
    for (let i = 0; i < 16384; i++) { const x = (i % 128 + .5) / 128, y = ((i / 128 | 0) + .5) / 128; let a; if (art === 'rund') a = Math.max(0, 1 - Math.hypot(x - .5, y - .5) * 2); else if (art === 'band') a = y * Math.min(1, x * 7, (1 - x) * 7); else { const u = Math.min(x, 1 - x) / .25, v = Math.min(y, 1 - y) / .25; a = Math.max(0, 1 - Math.hypot(Math.max(0, 1 - u), Math.max(0, 1 - v))); } a = a * a * (art === 'rund' ? .8 : 1); d.data[4 * i] = d.data[4 * i + 1] = d.data[4 * i + 2] = 255 * a; d.data[4 * i + 3] = 255; }
    g.putImageData(d, 0, 0); return scheine[art] = new T.CanvasTexture(c);
  }
  function schein(k, art, w, h, x, y, z) { if (zu) return null; const o = new T.Mesh(new T.PlaneGeometry(w, h), mat.schein(k, art)); o.position.set(x, y, z); o.userData.durch = 1; o.renderOrder = 2; return o; }
  function randschein(w, h, z, frei) {   // Schein hinter einem Spiegel, Rand 30 cm, oben höchstens bis zur Decke
    const o = schein('led', 'rand', w + 60, h + 60, 0, h / 2, z); if (!o) return null; const p = o.geometry.attributes.position, uv = o.geometry.attributes.uv; const g = new T.PlaneGeometry(w + 60, h + 60, 3, 3); o.geometry.dispose(); o.geometry = g;
    const P = g.attributes.position, U = g.attributes.uv, X = [-w / 2 - 30, -w / 2, w / 2, w / 2 + 30], ob = Math.max(1, Math.min(30, frei ?? 30)), Y = [h / 2 + ob, h / 2, -h / 2, -h / 2 - 30], u = [0, .25, .75, 1], v = [.75 + .25 * ob / 30, .75, .25, 0]; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { P.setXYZ(j * 4 + i, X[i], Y[j], 0); U.setXY(j * 4 + i, u[i], v[j]); } g.computeBoundingSphere(); return o;
  }
  /* Farbe und Stärke der Leuchten überall anpassen */
  function licht(farbe, lampen, led, kelvin) {
    mat.licht(); mat.led();
    for (const [n, m] of Object.entries(mats)) {
      const [k, h, K] = n.split('@'), a = h === undefined ? 1 : h / 100, f = K ? kelvin(+K) : farbe;
      if (k === 'lic' || k === 'led') { m.emissive.copy(f).lerp(new T.Color('#fff'), .35); m.emissiveIntensity = .12 + (k === 'lic' ? lampen : led) * a * 1.25; }
      else if (k.startsWith('sch') && m.isMeshBasicMaterial) m.color.copy(f).multiplyScalar(a * (k.startsWith('schled') ? led * .2 : lampen * .3));
      else if (k === 'papier') { m.emissive.copy(f); m.emissiveIntensity = .05 + lampen * a * .75; }
      else if (k === 'ndl') { m.color.copy(f); m.opacity = led * a; }
    }
  }
  let web;
  function webTex() {
    if (web) return web;
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#888'; g.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { g.fillStyle = (i + j) % 2 ? '#bbb' : '#555'; g.fillRect(i * 4, j * 4, 3, 3); }
    web = new T.CanvasTexture(c); web.wrapS = web.wrapT = T.RepeatWrapping; web.repeat.set(1 / 6, 1 / 6); return web;
  }

  /* ---------- Bausteine ---------- */
  function kastenUV(geo, hoch) {   // Textur in echter Größe auf alle Seiten legen
    const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
      let u, v; if (ax >= ay && ax >= az) [u, v] = [z, y]; else if (ay >= az) [u, v] = [x, z]; else [u, v] = [x, y];
      if (hoch && !(ay > ax && ay > az)) [u, v] = [v, u];
      uv[2 * i] = u; uv[2 * i + 1] = v;
    }
    geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); return geo;
  }
  const mesh = (geo, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
  // Kasten: x/z = Mitte, y = Unterkante
  const box = (w, h, d, m, x = 0, y = 0, z = 0, r = .4, hoch) => { w = Math.max(w, .1); h = Math.max(h, .1); d = Math.max(d, .1); r = Math.min(r, w / 2.2, h / 2.2, d / 2.2);
    return mesh(kastenUV(r > .05 ? new T.RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d), hoch), m, x, y + h / 2, z); };
  const zyl = (r1, r2, h, m, x = 0, y = 0, z = 0, n = 40) => mesh(kastenUV(new T.CylinderGeometry(r1, r2, h, n)), m, x, y + h / 2, z);
  const stab = (a, b, r, m) => { const v = new T.Vector3(...b).sub(new T.Vector3(...a)), o = mesh(new T.CylinderGeometry(r, r, v.length(), 14), m); o.position.set(...a).addScaledVector(v, .5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()); return o; };
  const rohr = (pts, r, m) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), false, 'catmullrom', .25), 40, r, 12), m);
  const kugel = (r, m, x, y, z) => mesh(new T.SphereGeometry(r, 32, 20), m, x, y, z);
  /* Keramikform aus Querschnitten: {y, w, d, z, h = Rundung hinten, v = Rundung vorne} (2 = Ellipse, 8 = fast eckig) */
  function form(ebenen, m, deckelOben, deckelUnten) {
    const N = 64, p = [], ix = [];
    for (const e of ebenen) for (let i = 0; i < N; i++) {
      const t = i / N * 2 * PI, c = Math.cos(t), s = Math.sin(t), n = s < 0 ? e.h || 2 : e.v || 2;
      p.push((e.x || 0) + e.w / 2 * Math.sign(c) * Math.abs(c) ** (2 / n), e.y, (e.z || 0) + e.d / 2 * Math.sign(s) * Math.abs(s) ** (2 / n));
    }
    for (let j = 0; j < ebenen.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + (i + 1) % N; ix.push(a, a + N, b, b, a + N, b + N); }
    const kappe = (j, auf) => { const e = ebenen[j], k = p.length / 3; p.push(e.x || 0, e.y, e.z || 0); for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + (i + 1) % N; auf ? ix.push(k, b, a) : ix.push(k, a, b); } };
    if (deckelOben) kappe(ebenen.length - 1, true); if (deckelUnten) kappe(0, false);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
    return mesh(kastenUV(g), m);
  }
  const auftrag = (g, ...o) => { for (const x of o.flat(9)) if (x) g.add(x); return g; };

  const hahn = (m, x, y, z, s = 1) => [zyl(2.3 * s, 2.5 * s, 13 * s, m, x, y, z), rohr([[x, y + 11 * s, z], [x, y + 13 * s, z + 5 * s], [x, y + 12 * s, z + 13 * s], [x, y + 10 * s, z + 14 * s]], 1.1 * s, m), stab([x, y + 13 * s, z], [x, y + 16.5 * s, z - 3 * s], .7 * s, m)];
  const griff = (m, x, y, z, w) => [box(w, 1, 1, m, x, y, z + 2.4, .3), box(.8, .8, 2.4, m, x - w / 2 + 1, y, z + 1.2, .1), box(.8, .8, 2.4, m, x + w / 2 - 1, y, z + 1.2, .1)];
  const knopf = (m, x, y, z) => { const k = zyl(1.5, 1.2, 2.2, m, x, y - 1.1, z + 1.1, 24); k.rotation.x = PI / 2; return k; };
  function becken(w, d, h, x, y) {   // eckiges Becken mit Mulde, Oberkante bei y
    const iw = w - 9, id = d - 14, z = 3;
    return [form([{y: y - 2, w, d, h: 14, v: 14, x}, {y: y - .4, w, d, h: 14, v: 14, x}, {y, w: w - .8, d: d - .8, h: 14, v: 14, x}, {y, w: iw + 1, d: id + 1, z, h: 7, v: 7, x}, {y: y - 1, w: iw, d: id, z, h: 7, v: 7, x}, {y: y - h * .8, w: iw - 5, d: id - 4, z, h: 6, v: 6, x}, {y: y - h, w: iw - 14, d: id - 11, z, h: 5, v: 5, x}], mat.keramik(), true), zyl(2, 2, .4, mat.METALL('chrom'), x, y - h, z)];
  }
  const schale = (r1, h, m, x, y, z) => form([{y, w: r1 * 1.1, d: r1 * 1.1, x, z}, {y: y + h * .45, w: r1 * 1.8, d: r1 * 1.8, x, z}, {y: y + h, w: r1 * 2, d: r1 * 2, x, z}, {y: y + h, w: r1 * 2 - 1.6, d: r1 * 2 - 1.6, x, z}, {y: y + h * .5, w: r1 * 1.7, d: r1 * 1.7, x, z}, {y: y + 1.2, w: r1 * .8, d: r1 * .8, x, z}], m, true, true);
  function blatt(l, b, m) {   // gebogenes Blatt, wächst nach +y
    const g = new T.PlaneGeometry(b, l, 4, 8), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const t = p.getY(i) / l + .5, q = Math.sin(PI * Math.min(1, t * .93 + .05)) ** .7; p.setXYZ(i, p.getX(i) * q, t * l * (1 - .18 * t * t), t * t * l * .45 + Math.abs(p.getX(i)) * .25); }
    g.computeVertexNormals(); return mesh(g, m);
  }
  function strauch(g, y, h, r, n, b, seed) {
    const q = zufall(seed);
    for (let i = 0; i < n; i++) { const a = i * 2.4 + q() * .5, kipp = .15 + .75 * (i / n), l = h * (1 - .38 * (i / n)) * (.85 + q() * .2), o = blatt(l, b * (.8 + q() * .4), mat.blatt(i % 3)); const h1 = new T.Group(); o.rotation.x = kipp * Math.min(1, r / h * 1.5); h1.rotation.y = a; h1.position.y = y; h1.add(o); g.add(h1); }
  }
  let rein = false;   // „Clean“: ohne Handtücher und Regalinhalt
  const handtuch = (w, l, m, x, y, z) => { if (rein) return []; const o = [box(w, l, 1.1, m, x, y - l, z + 1.4, .5), box(w, l * .7, 1.1, m, x, y - l * .7, z - 1.4, .5), zyl(1.95, 1.95, w, m, x, y, z, 20)]; o[2].rotation.z = PI / 2; o[2].position.y = y; return o; };
  const dreher = o => { o.rotation.x = PI / 2; return o; };   // Zylinder zur Wand drehen
  function spiegel(geo, x, y, z, leicht) {
    if (leicht) return mesh(geo, merk('spg', () => new T.MeshStandardMaterial({color: '#dfe7ea', metalness: 1, roughness: .06})), x, y, z);
    const s = new T.Reflector(geo, {textureWidth: 768, textureHeight: 768, color: 0xc4c8c8, multisample: 4, clipBias: .001});
    s.position.set(x, y, z); s.userData.spiegel = 1; return s;
  }
  function kunst(motiv, w, h) {
    return merk('kunst' + motiv, () => {
      const c = document.createElement('canvas'); c.width = 320; c.height = 440; const g = c.getContext('2d'); g.fillStyle = '#f3eee4'; g.fillRect(0, 0, 320, 440);
      const huegel = (y, a, f, p) => { g.fillStyle = f; g.beginPath(); g.moveTo(0, 440); for (let x = 0; x <= 320; x += 8) g.lineTo(x, y + a * Math.sin(x / 70 + p)); g.lineTo(320, 440); g.fill(); };
      if (motiv === 'Bogen') [['#c58c70', 130], ['#e3c4b2', 95], ['#f3eee4', 60], ['#93a289', 34]].forEach(([f, r]) => { g.fillStyle = f; g.beginPath(); g.arc(160, 230, r, PI, 0); g.lineTo(160 + r, 390); g.lineTo(160 - r, 390); g.fill(); });
      else if (motiv === 'Aquarell') { const q = zufall(21); g.fillStyle = '#f5f2ea'; g.fillRect(0, 0, 320, 440); g.filter = 'blur(5px)'; for (let i = 0; i < 46; i++) { const y = 150 + (q() + q()) * 110; g.fillStyle = ['#7d8a68', '#a9b395', '#4f5c45', '#d8cba8', '#c9b27c', '#b9c4bb'][q() * 6 | 0]; g.globalAlpha = .12 + q() * .3; g.beginPath(); g.ellipse(q() * 320, y, 20 + q() * 70, 5 + q() * 22, (q() - .5) * .5, 0, 7); g.fill(); } g.filter = 'none'; g.globalAlpha = 1; }
      else if (motiv === 'Zweig') { g.strokeStyle = '#5f7358'; g.lineWidth = 4; g.beginPath(); g.moveTo(150, 410); g.quadraticCurveTo(140, 220, 190, 50); g.stroke(); g.fillStyle = '#7f9377'; for (let i = 0; i < 12; i++) { g.save(); g.translate(150 + (i / 11) ** 2 * 40, 370 - i * 27); g.rotate(i % 2 ? .7 : -.7 + PI); g.beginPath(); g.ellipse(36, 0, 36, 13, 0, 0, 7); g.fill(); g.restore(); } }
      else if (motiv === 'Insel') { g.fillStyle = '#c8dcd8'; g.fillRect(0, 0, 320, 440); g.fillStyle = '#4b8b95'; g.fillRect(0, 230, 320, 210); huegel(300, 4, '#3a7682', 1); g.fillStyle = '#e5d6ae'; g.fillRect(30, 226, 270, 9); const q = zufall(8); for (let i = 0; i < 70; i++) { g.fillStyle = ['#56734b', '#6b8a57', '#43603f'][i % 3]; g.beginPath(); g.ellipse(45 + q() * 235, 215 - q() * 90 * Math.sin(i / 70 * PI), 20, 11, q() * 3, 0, 7); g.fill(); } }
      else { g.fillStyle = '#dba97e'; g.beginPath(); g.arc(215, 140, 42, 0, 7); g.fill(); huegel(230, 24, '#cdd8dd', 0); huegel(285, 26, '#93a9b3', 2); huegel(345, 20, '#4f6b78', 4); }
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return new T.MeshStandardMaterial({map: t, roughness: .8});
    });
  }
  function brause(m, x, z, h) { return [stab([x, 95, z + 4], [x, h, z + 4], 1.1, m), rohr([[x, h - 1, z + 4], [x, h + 3, z + 8], [x, h + 3, z + 34], [x, h + 1, z + 38]], 1.1, m), zyl(12, 12, 1.2, m, x, h - 1, z + 38), box(26, 4.5, 5, m, x, 102, z + 4, 1.5), stab([x + 1, 150, z + 5], [x + 3, 158, z + 14], 1.3, m), rohr([[x + 1, 150, z + 6], [x + 14, 120, z + 9], [x + 10, 80, z + 9], [x + 2, 101, z + 6]], .6, m)]; }
  function brauseUP(m, x, z, h) {   // Unterputz: Regenbrause aus der Wand, Thermostat und Handbrause daneben
    const ros = (r, y, dx, t = 1.2) => { const q = zyl(r, r, t, m, 0, 0, 0, 36); q.rotation.x = PI / 2; q.position.set(x + dx, y, z + t / 2); return q; };
    return [ros(3, h, 0), rohr([[x, h, z], [x, h, z + 30], [x, h - .6, z + 35], [x, h - 4, z + 36]], 1.2, m), zyl(13, 13, 1, m, x, h - 6, z + 36, 48), zyl(2, 2, 2.4, m, x, h - 5.2, z + 36, 24), ros(8, 112, 0), ros(4, 112, 0, 5), stab([x, 112, z + 5], [x, 118, z + 6], .6, m), ros(2.6, 112, -17), stab([x - 17, 112, z], [x - 17, 112, z + 5], 1.1, m), stab([x - 17, 106, z + 5.4], [x - 17, 127, z + 5.4], 1.3, m), rohr([[x - 17, 106, z + 5.4], [x - 19.5, 82, z + 6], [x - 16, 66, z + 6], [x - 12.5, 82, z + 5], [x - 15, 109, z + 2]], .6, m)];
  }
  function vorhang(b, h, x, y, z) { const q = new T.PlaneGeometry(b, h, 60, 1), p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 2.2 * Math.sin(p.getX(i) / b * 2 * PI * 5)); q.computeVertexNormals(); return mesh(q, mat.STOFF('wolke'), x, y + h / 2, z); }
  const holzfuss = (g, w, h, d) => { if (Modelle.schwebt) return; for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(box(4, h, 4, mat.MAT('natur'), x * (w / 2 - 3), 0, z * (d / 2 - 4), .3, 1)); };
  const aufFuessen = (g, f, w, h, d, n) => { const u = new T.Group(); f(u, h - n); u.position.y = n; g.add(u); holzfuss(g, w, n, d); };
  let gitter;
  function gitterholz(c) { return merk('git' + c, () => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); maserung(g, 0, 0, 128, 128, c, zufall(5), .5); g.fillStyle = '#3a2a1b'; g.fillRect(44, 44, 46, 46); gitter = new T.CanvasTexture(cv); gitter.wrapS = gitter.wrapT = T.RepeatWrapping; gitter.repeat.set(1 / 6, 1 / 6); gitter.colorSpace = T.SRGBColorSpace; gitter.anisotropy = 8; return new T.MeshStandardMaterial({map: gitter, roughness: .65}); }); }
  const scheibe = (w, h, x, y, z, quer, m = mat.METALL('schwarzm'), schlank) => { const g = new T.Group(); g.add(box(w, h, .8, mat.glas(), 0, 0, 0, 0), box(.5, h, .9, mat.kante(), w / 2, 0, 0, 0), ...(schlank ? [box(w, .5, 1, m, 0, 0, 0, 0), box(w, .35, .9, mat.dunkel(), 0, h - .35, 0, 0), box(.35, h, .9, mat.dunkel(), w / 2 - .1, 0, 0, 0), box(2.2, h, 2.4, m, -w / 2 + 1.1, 0, 0, 0)] : [box(w, 1.6, 1.8, m, 0, 0, 0, 0), box(1.6, h, 1.8, m, -w / 2 + .8, 0, 0, 0)])); g.children[0].castShadow = false; g.children[0].userData.durch = 1; g.position.set(x, y, z); if (quer) g.rotation.y = quer; return g; };

  const wandhahn = (m, x, y, z) => { const a = zyl(2.8, 2.8, .8, m, 0, 0, 0, 32), c = zyl(2.8, 2.8, .8, m, 0, 0, 0, 32), k = zyl(1.7, 1.7, 4, m, 0, 0, 0, 24); for (const [q, dx, dz] of [[a, -4, .4], [c, 5, .4], [k, 5, 2.6]]) { q.rotation.x = PI / 2; q.position.set(x + dx, y, z + dz); } return [a, c, k, rohr([[x - 4, y, z], [x - 4, y, z + 12], [x - 4, y - .6, z + 18.5], [x - 4, y - 3, z + 20]], 1.1, m), stab([x + 5, y, z + 4], [x + 5, y + 6, z + 5], .5, m)]; };
  /* Unterschrank ohne Becken: Schubladen, Türen oder geriffelt, auf Wunsch mit Lattenablage */
  function waschkorpus(g, w, h, d, m, o) {
    const f = m.Front, z = d / 2 - 1.6, ab = o.Fronten === 'Geriffelt mit Ablage' ? Math.max(22, h - 42) : 0, k = h - ab, paar = w > 70;
    auftrag(g, box(w, k, d - 2.6, f, 0, ab, -1.3, .3));
    if (/^Geriffelt/.test(o.Fronten)) {
      const n = Math.round(w / 2.4), b = w / n, q = new T.InstancedMesh(new T.CylinderGeometry(b * .52, b * .52, k - 2, 10), f, n), M = new T.Matrix4(); for (let i = 0; i < n; i++) q.setMatrixAt(i, M.makeTranslation((i + .5) * b - w / 2, ab + k / 2, d / 2 - 2)); q.castShadow = q.receiveShadow = true; q.computeBoundingSphere(); g.add(q);
      for (const x of paar ? [-w / 4, w / 4] : [0]) auftrag(g, box(5, 1, 2, m.Armatur, x, h - 3, d / 2 - .4, .3)); if (paar) g.add(box(.5, k - 1, 2, mat.dunkel(), 0, ab + .5, d / 2 - 1.5, 0));
      if (ab) { for (const x of [-1, 1]) for (const s of [-1, 1]) g.add(box(4, ab + 1, 4, f, x * (w / 2 - 2), 0, s * (d / 2 - 3), .3, 1)); const l = Math.round((d - 8) / 5); for (let i = 0; i <= l; i++) g.add(box(w - 6, 1.8, 3, f, 0, 10, -d / 2 + 4 + i * (d - 8) / l, .3)); if (!rein) auftrag(g, box(w * .36, 15, d * .6, mat.MAT('sand'), -w * .24, 12, 0, 1.5), [0, 1].map(i => box(w * .34, 6, d * .6, mat.STOFF('moos'), w * .22, 12 + i * 6.1, 0, 2.6))); }
    } else if (o.Fronten === 'Türen') for (const v of [-1, 1]) auftrag(g, box(w / 2 - .4, k - .6, 2, f, v * w / 4, ab + .3, z + .6, .3), knopf(m.Armatur, v * 4, ab + k - 8, z + 1.6));
    else { const s = k / 2; for (let i = 0; i < 2; i++) auftrag(g, box(w - .4, s - 2, 2, f, 0, ab + i * s + .2, z + .6, .3), box(w - 1, 1.8, .4, mat.dunkel(), 0, ab + (i + 1) * s - 1.8, z - .2, 0)); }
  }
  /* Tür mit senkrechten Rillen: n Stück über die ganze Breite, damit sie über zwei Türen durchlaufen */
  const rillenfront = (w, h, x, y, z, m, tueren) => { const n = Math.max(4, Math.round(w / 3.1)), b = w / n, o = []; for (let i = 0; i < tueren; i++) o.push(box(w / tueren - .25, h, 1.8, m.Front, x - w / 2 + (i + .5) * w / tueren, y, z, .1, 1)); for (let i = 1; i < n; i++) if (tueren < 2 || Math.abs(i - n / 2) > .3) o.push(box(.38, h, .3, m.Rillen, x - w / 2 + i * b, y, z + .82, 0)); return o; };
  const rillengriff = (m, w, x, y, z, tueren) => (tueren < 2 ? [w / 2 - 5] : [-2.6, 2.6]).map(q => box(1.5, 13, 2.4, m.Griffe, x + q, y, z + 2, .3));
  const rillenfuesse = (g, w, d) => { if (Modelle.schwebt) return; for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(zyl(2.6, 2.6, 3.4, mat.dunkel(), x * (w / 2 - 6), 0, z * (d / 2 - 5), 24)); };
  const rundform = (w, h, r) => { const s = new T.Shape(), x = w / 2, y = h / 2, u = Math.min(r[1], x, y); s.moveTo(-x + u, -y); s.lineTo(x - u, -y); s.absarc(x - u, -y + u, u, -PI / 2, 0); r = Math.min(r[0], x, h - u); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, PI / 2, PI); s.lineTo(-x, -y + u); s.absarc(-x + u, -y + u, u, PI, PI * 1.5); return s; };

  /* ---------- Toiletten ---------- */
  const weisser = q => !q || q.name === 'mweiss' ? mat.keramik(1) : q;
  function wcform(g, w, h, d, deckel, art) {   // hängende Schüssel mit Deckel
    const k = mat.keramik(), v = art === 'Eckig' ? 5.5 : 2.4, n = art === 'Kompakt' ? .88 : 1; d *= n; const z = -(d / n - d) / 2;
    const e = (y, b, t, zz, r) => ({y, w: w * b, d: d * t, z: z + d * zz, h: 9, v: r});
    auftrag(g, form([e(h - 33, .62, .5, -.25, v), e(h - 26, .78, .74, -.13, v), e(h - 12, .96, .95, -.025, v), e(h - 5, 1, 1, 0, v)], k, 1, 1), form([{...e(h - 4.4, .99, .92, .035, v), h: 5}, {...e(h - .7, .99, .92, .035, v), h: 5}, {...e(h, .94, .88, .035, v), h: 5}], weisser(deckel), 1, 1));
  }
  function standfuss(g, w, h, d, deckel, art) {   // Schüssel bis zum Boden, hinten gerade an der Wand
    const k = mat.keramik(), v = art === 'Eckig' ? 5.5 : 2.4, e = (y, b, t, r = 9) => ({y, w: w * b, d: d * t, z: -d * (1 - t) / 2, h: r, v});
    auftrag(g, form([e(0, .68, .8), e(h * .35, .72, .84), e(h * .72, .93, .96), e(h - 5, 1, 1)], k, 1, 1), form([{...e(h - 4.4, .99, .92, 5), z: d * .035}, {...e(h - .7, .99, .92, 5), z: d * .035}, {...e(h, .94, .88, 5), z: d * .035}], weisser(deckel), 1, 1));
  }
  function druecker(g, m, y, z, art) {
    auftrag(g, box(24, 15, 1.2, m, 0, y, z + .6, .5)); if (art === 'Runde Tasten') for (const [x, r] of [[-4, 4.4], [6, 2.8]]) { const q = zyl(r, r, .7, m, 0, 0, 0, 32); q.rotation.x = PI / 2; q.position.set(x, y + 7.5, z + 1.5); g.add(q); }
    else auftrag(g, box(9, 9, .6, m, -5, y + 3, z + 1.4, .2), box(6, 9, .6, m, 5, y + 3, z + 1.4, .2));
  }

  /* ---------- Modelle: (g = Gruppe, w, h, d, m = Materialien je Teil, o = Ausführung, L = leichte Vorschau) ---------- */
  const B = {
    waschtisch(g, w, h, d, m, o) {
      if (o.Füße === 'Holz') return aufFuessen(g, (u, n) => B.waschtisch(u, w, n, d, m, {...o, Füße: ''}), w, h, d, Math.min(20, h * .3));
      if (/^Aufsatz/.test(o.Becken)) {   // Platte mit aufgesetzter Schale, h zählt bis zum Beckenrand
        const H = h - 12, rund = o.Becken !== 'Aufsatz eckig', u = new T.Group(), z = 2, bw = Math.min({'Aufsatz rund': 40, 'Aufsatz oval': 58}[o.Becken] || 50, w - 8), bd = Math.min(o.Becken === 'Aufsatz rund' ? 38 : 36, d - 9);
        waschkorpus(u, w, H - 2.5, d, m, o); auftrag(g, u, box(w + .6, 2.5, d + .6, m.Platte, 0, H - 2.5, .3, .4));
        const e = rund ? 2.2 : 9; auftrag(g, form([{y: H, w: bw - 4, d: bd - 4, z, h: e, v: e}, {y: H + 1.5, w: bw - 1.4, d: bd - 1.4, z, h: e, v: e}, {y: h - .4, w: bw, d: bd, z, h: e, v: e}, {y: h, w: bw - .5, d: bd - .5, z, h: e, v: e}, {y: h, w: bw - 1.8, d: bd - 1.8, z, h: e, v: e}, {y: H + 4, w: bw - 3.4, d: bd - 3.4, z, h: e, v: e}, {y: H + 2, w: bw - 9, d: bd - 9, z, h: e, v: e}], m.Aufsatzbecken.name === 'mweiss' ? mat.keramik(1) : m.Aufsatzbecken, 1, 1), zyl(2, 2, .4, mat.METALL('chrom'), 0, H + 2, z));
        return void auftrag(g, o.Wasserhahn === 'Aus der Wand' ? wandhahn(m.Armatur, 0, h + 12, -d / 2) : hahn(m.Armatur, Math.min(bw / 2 + 5, w / 2 - 4), H, -d / 2 + 8, 1.45));
      }
      const f = m.Front, n = o.Becken === 'Zwei' ? 2 : 1, kh = h - 2, s = kh / 2;
      if (/^Geriffelt/.test(o.Fronten)) { waschkorpus(g, w, kh, d, m, o); for (let i = 0; i < n; i++) { const x = n === 1 ? 0 : (i - .5) * w / 2; auftrag(g, becken(w / n, d, 11, x, h), o.Wasserhahn === 'Aus der Wand' ? wandhahn(m.Armatur, x, h + 20, -d / 2) : hahn(m.Armatur, x, h, -d / 2 + 6)); } return; }
      auftrag(g, box(w, kh, 1.8, f, 0, 0, -d / 2 + .9), box(1.8, kh, d - 2, f, -w / 2 + .9, 0, -.2), box(1.8, kh, d - 2, f, w / 2 - .9, 0, -.2), box(w - 2, 1.8, d - 3, f), box(w - 3, kh - 2, 1, mat.dunkel(), 0, 1, d / 2 - 3.4, 0));
      if (o.Fronten === 'Türen') for (const v of [-1, 1]) auftrag(g, box(w / 2 - .5, kh - 1.4, 2, f, v * w / 4, .2, d / 2 - 1.6, .3), box(w * .2, 2, 2.4, mat.MAT('natur'), v * w * .13, kh - 7, d / 2 + .4, .4));
      else for (let i = 0; i < 2; i++) auftrag(g, box(w - .6, s - 1.6, 2, f, 0, i * s + .2, d / 2 - 1.6, .3));
      for (let i = 0; i < n; i++) { const x = n === 1 ? 0 : (i - .5) * w / 2; auftrag(g, becken(w / n, d, 11, x, h), o.Wasserhahn === 'Aus der Wand' ? wandhahn(m.Armatur, x, h + 20, -d / 2) : hahn(m.Armatur, x, h, -d / 2 + 6)); }
    },
    wandbecken(g, w, h, d, m, o) {
      auftrag(g, form([{y: 0, w: w - 6, d: d - 5, z: -1, h: 14, v: 10}, {y: h - 2, w, d, h: 14, v: 14}], mat.keramik(), 0, 1), becken(w, d, Math.min(11, h - 1.5), 0, h), o.Wasserhahn === 'Aus der Wand' ? wandhahn(m.Armatur, 0, h + 20, -d / 2) : hahn(m.Armatur, 0, h, -d / 2 + 6));
      if (o.Darunter === 'Handtuchstange') auftrag(g, stab([-w / 2 + 6, -9, d / 2 - 3], [w / 2 - 6, -9, d / 2 - 3], .8, m.Armatur), stab([-w / 2 + 6, -9, d / 2 - 3], [-w / 2 + 6, 3, d / 2 - 6], .8, m.Armatur), stab([w / 2 - 6, -9, d / 2 - 3], [w / 2 - 6, 3, d / 2 - 6], .8, m.Armatur), handtuch(Math.min(34, w * .5), 40, mat.STOFF('leinen'), -w * .12, -9, d / 2 - 3));
    },
    konsole(g, w, h, d, m) {
      const s = h - 12, G = m.Gestell; auftrag(g, form([{y: s, w: w - 4, d: d - 4, h: 14, v: 14}, {y: h - 2, w, d, h: 14, v: 14}], mat.keramik(), 0, 1), becken(w, d, 10, 0, h), hahn(m.Armatur, 0, h, -d / 2 + 6), box(w - 5, 2, d - 7, m.Ablage, 0, 20, 0, .4));
      for (const x of [-1, 1]) { for (const z of [-1, 1]) g.add(box(2, s + .5, 2, G, x * (w / 2 - 3), 0, z * (d / 2 - 3.5), .2)); auftrag(g, box(2, 2, d - 7, G, x * (w / 2 - 3), 18, 0, .2), box(2, 2, d - 7, G, x * (w / 2 - 3), s - 2, 0, .2)); } for (const z of [-1, 1]) g.add(box(w - 7, 2, 2, G, 0, s - 2, z * (d / 2 - 3.5), .2));
      if (!rein) auftrag(g, [0, 1, 2].map(i => box(30, 6, d * .6, mat.STOFF('wolke'), -w * .22, 22 + i * 6.2, 0, 2.6)), form([{y: 22, w: 26, d: 24, h: 6, v: 6}, {y: 38, w: 29, d: 27, h: 6, v: 6}], mat.MAT('sand'), 1, 1).translateX(w * .24));
    },
    standbecken(g, w, h, d, m) { auftrag(g, form([{y: 0, w: w * .78, d: d * .78}, {y: h * .5, w: w * .82, d: d * .82}, {y: h - 1, w, d}, {y: h, w: w - 1, d: d - 1}, {y: h, w: w - 3.4, d: d - 3.4}, {y: h - 9, w: w - 9, d: d - 9}, {y: h - 13, w: w * .4, d: d * .4}], weisser(m.Säule), 1, 1), zyl(2, 2, .4, mat.METALL('chrom'), 0, h - 13, 0), wandhahn(m.Armatur, 0, h + 16, -d / 2)); },
    waschkommode(g, w, h, d, m) {
      const H = h - 14, s = (H - 20) / 2; auftrag(g, box(w, 3, d, m.Holz, 0, H - 3, 0, .8), box(w - 5, H - 17, d - 4, m.Holz, 0, 14, 0, .4), schale(Math.min(21, d / 2 - 2), 14, weisser(m.Schale), 0, H, 1), hahn(m.Armatur, -Math.min(27, w / 2 - 5), H, -d / 2 + 10, 1.5));
      for (let i = 0; i < 2; i++) for (const x of [-1, 1]) auftrag(g, box(w / 2 - 6, s - 1.6, 1.6, m.Holz, x * (w / 4 - 1.4), 15.4 + i * s, d / 2 - 1.8, .6), knopf(m.Griffe, x * (w / 4 - 1.4), 15 + (i + .5) * s, d / 2 - 1));
      for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(form([{y: 0, w: 3, d: 3, x: x * (w / 2 - 6), z: z * (d / 2 - 6)}, {y: 14, w: 5.4, d: 5.4, x: x * (w / 2 - 6), z: z * (d / 2 - 6)}], m.Holz, 1, 1));
    },
    rillenwasch(g, w, h, d, m, o) {   // hohler Unterschrank, das Becken sitzt ohne Abstand auf oder in der Oberkante
      const art = o.Becken, auf = /^Aufsatz/.test(art), ohne = /^Ohne/.test(art), H = h - (auf ? 13 : art === 'Direkt aufliegend' ? 5 : 0), f = /^Ohne/.test(o.Füße) ? 0 : 3.2, F = m.Front, z = d / 2, k = m.Waschbecken.name === 'mweiss' ? mat.keramik(1) : m.Waschbecken, gr = {Klein: .8, Groß: 1.2}[o.Beckengröße] || 1; if (f) rillenfuesse(g, w, d);
      auftrag(g, box(1.6, H - f - 1.6, d - 2, F, -w / 2 + .8, f, -1, .1, 1), box(1.6, H - f - 1.6, d - 2, F, w / 2 - .8, f, -1, .1, 1), box(w - 3, 1.6, d - 2, F, 0, f, -1, .1), box(w - 3, H - f - 2, .8, F, 0, f, -z + 2.2, 0), rillenfront(w, H - f - 2, 0, f + .1, z - .9, m, w < 48 ? 1 : 2), rillengriff(m, w, 0, H - 19, z - .9, w < 48 ? 1 : 2));
      const platte = (bw, tief, vorn, r) => { const s = new T.Shape(), y1 = d / 2, x = w / 2, a = bw / 2, v = -y1 + vorn, q = Math.min(r, a - .1, tief - .1); /* y im Umriss: hinten = +y1 */ s.moveTo(-x, -y1); s.lineTo(x, -y1); s.lineTo(x, y1); if (ohne) { s.lineTo(a, y1); s.lineTo(a, v + q); s.absarc(a - q, v + q, q, 0, -PI / 2, true); s.lineTo(-a + q, v); s.absarc(-a + q, v + q, q, -PI / 2, -PI, true); s.lineTo(-a, y1); } s.lineTo(-x, y1); s.closePath();
        if (!ohne && bw) { const l = new T.Path(); l.moveTo(-a, v); l.lineTo(-a, v + tief); l.lineTo(a, v + tief); l.lineTo(a, v); l.closePath(); s.holes.push(l); } const e = mesh(new T.ExtrudeGeometry(s, {depth: 1.6, bevelEnabled: false, curveSegments: 16}), F, 0, H - 1.6, 0); e.rotation.x = -PI / 2; const u = e.geometry.attributes.position, t = e.geometry.attributes.uv; for (let i = 0; i < u.count; i++) t.setXY(i, u.getX(i), u.getY(i)); return e; };
      const wand = o.Wasserhahn === 'Aus der Wand', ablauf = (y, zz) => zyl(2, 2, .4, mat.METALL('chrom'), 0, y, zz);
      if (ohne) return void auftrag(g, platte(Math.min(28, w - 16), d * .5, d * .5, 7), box(w - 4, 1, d - 4, mat.dunkel(), 0, f + 1.7, -1, 0));
      if (auf) {
        const eckig = art === 'Aufsatz eckig', e = eckig ? 9 : 2.2, zz = 2, bw = Math.min({'Aufsatz rund': 38, 'Aufsatz oval': 54}[art] * gr || 48 * gr, w - 4), bd = Math.min(d - (wand ? 5 : 9), (art === 'Aufsatz rund' ? 38 : 34) * gr), L = (y, a, r = e) => ({y, w: bw - a, d: bd - a, z: zz, h: r, v: r});
        auftrag(g, platte(0), form([L(H, 4), L(H + 1.5, 1.4), L(h - .4, 0), L(h, .5), L(h, 1.8), L(H + 4, 3.4), L(H + 2, 9)], k, 1, 1), ablauf(H + 2, zz));
        return void auftrag(g, wand ? wandhahn(m.Armatur, 0, h + 12, -z) : hahn(m.Armatur, bw / 2 + 5 < w / 2 - 2 ? bw / 2 + 5 : 0, H, -z + (bw / 2 + 5 < w / 2 - 2 ? 8 : 4), 1.45));
      }
      const buendig = art === 'Bündig eingelassen', bw = buendig ? Math.min(w - 7, 50 * gr) : w, bd = buendig ? d - 8 : d, zb = buendig ? 1 : 0, iw = bw - (buendig ? 2.4 : 9), id = bd - (buendig ? 9 : 14), zi = zb + (buendig ? 2.6 : 3), T0 = Math.min(12, H - f - 6), L = (y, a, b, zz, r) => ({y, w: a, d: b, z: zz, h: r, v: r}), top = h + (buendig ? .1 : 0);
      if (!buendig) g.add(platte(iw - 2, id - 1, d / 2 - zi - id / 2 + .5, 1));
      if (buendig) auftrag(g, platte(bw - 1, bd - 1, d / 2 - zb - bd / 2 + .5, 1)); 
      auftrag(g, form([...(buendig ? [L(top - 1.5, bw, bd, zb, 9)] : [L(H, bw - 1, bd - 1, 0, 26), L(H + .6, bw, bd, 0, 26), L(top - .5, bw, bd, 0, 26)]), L(top, bw - .8, bd - .8, zb, buendig ? 9 : 26), L(top, iw + 1, id + 1, zi, 7), L(top - 1, iw, id, zi, 7), L(top - T0 * .8, iw - 5, id - 4, zi, 6), L(top - T0, iw - 14, id - 11, zi, 5)], k, true), ablauf(top - T0, zi), wand ? wandhahn(m.Armatur, 0, h + 18, -z) : hahn(m.Armatur, 0, top, -z + (buendig ? 8 : 6)));
    },
    waschplatte(g, w, h, d, m, o) {
      const r = Math.min(20, d / 2 - 3, w / 2 - 3), z = 2;
      auftrag(g, box(w, 4, d, m.Platte, 0, 0, 0, .5), schale(r, h - 4, m.Schale.name === 'mweiss' ? mat.keramik(1) : m.Schale, 0, 4, z), hahn(m.Armatur, -r - 5 > -w / 2 + 3 ? -r - 5 : 0, 4, -d / 2 + 8, 1.5).map((e, i) => e));
      if (o.Darunter === 'Schublade') auftrag(g, box(w - 4, 24, d - 3, m.Platte, 0, -24.4, -.5, .4), box(w - 4.6, 1, .6, mat.dunkel(), 0, -2, d / 2 - 1.8, 0));
      if (o.Darunter === 'Ablage') { auftrag(g, box(w, 3, d - 6, m.Platte, 0, -40, -3, .4), box(3, 40, d - 6, m.Platte, -w / 2 + 1.5, -40, -3, .4), box(3, 40, d - 6, m.Platte, w / 2 - 1.5, -40, -3, .4)); if (!rein) for (let i = 0; i < 3; i++) auftrag(g, box(28, 6, 24, mat.STOFF('wolke'), w / 4, -37 + i * 6.2, -4, 2.6)); }
    },
    handwasch(g, w, h, d, m) { auftrag(g, form([{y: 0, w: w * .7, d: d * .75, z: -d * .12, h: 9, v: 4}, {y: h - 1, w, d, h: 14, v: 7}, {y: h, w: w - 1, d: d - 1, h: 14, v: 7}, {y: h, w: w - 6, d: d - 9, z: 2.5, h: 5, v: 5}, {y: h * .3, w: w - 12, d: d - 13, z: 2.5, h: 4, v: 4}], mat.keramik(), 1, 1), hahn(m.Armatur, -w / 2 + 6, h, -d / 2 + 4, .8)); },
    saeule(g, w, h, d, m) { auftrag(g, form([{y: 0, w: 21, d: 19, z: -d / 2 + 14, h: 4}, {y: 6, w: 17, d: 16, z: -d / 2 + 14, h: 4}, {y: h - 18, w: 19, d: 18, z: -d / 2 + 15, h: 4}], mat.keramik(), 1, 1), form([{y: h - 20, w: w * .5, d: d * .55, z: -d * .15, h: 6}, {y: h - 6, w: w * .95, d: d * .95, h: 9, v: 2.6}, {y: h - 1, w, d, h: 9, v: 2.6}, {y: h, w: w - 1.5, d: d - 1.5, h: 9, v: 2.6}, {y: h, w: w - 11, d: d - 17, z: 3, h: 3}, {y: h - 8, w: w - 18, d: d - 23, z: 3}, {y: h - 14, w: 14, d: 10, z: 3}], mat.keramik(), 1, 1), hahn(m.Armatur, 0, h, -d / 2 + 7)); },
    wc(g, w, h, d, m, o) {
      wcform(g, w, h, d, m.Deckel, o.Form); druecker(g, m.Drückerplatte, 96, -d / 2, o.Platte);
    },
    wckomfort(g, w, h, d, m, o) { B.wc(g, w, h, d, m, o); },
    duschwc(g, w, h, d, m) { wcform(g, w, h, d, m.Deckel, 'Oval'); druecker(g, m.Drückerplatte, 96, -d / 2); auftrag(g, box(w * .96, 9, 17, mat.keramik(), 0, h - 5, -d / 2 + 8.5, 2.5), box(2.2, 4, 12, mat.METALL('stahl'), w / 2 + .4, h - 8, -d * .08, .8), kugel(.7, mat.led(), w / 2 + 1.5, h - 5.6, d * .02)); },
    wcwand(g, w, h, d, m, o) { standfuss(g, w, h, d, m.Deckel); druecker(g, m.Drückerplatte, 96, -d / 2, o.Platte); },
    wcv(g, w, h, d, m, o) { const t = 20, u = new T.Group(); wcform(u, 37, 42, d - t, m.Deckel, o.Form); u.position.z = t / 2; const z = -d / 2 + t; auftrag(g, u, box(w, h - 2.5, t, m.Vorwand, 0, 0, -d / 2 + t / 2, .2), box(w, 2.5, t + 1, m.Ablage, 0, h - 2.5, -d / 2 + t / 2 + .5, .3)); druecker(g, m.Drückerplatte, Math.min(90, h - 22), z, o.Platte); },
    wcmodul(g, w, h, d, m, o) {   // schmale Glasplatte vor der Wand, der Spülkasten steckt dahinter
      const t = 11, u = new T.Group(), glas = m.Glas.clone(); glas.roughness = .08; (o.Art === 'Stehend' ? standfuss : wcform)(u, 36, 42, d - t, m.Deckel, 'Oval'); u.position.z = t / 2;
      auftrag(g, u, box(w, h, t - 1, m.Rahmen, 0, 0, -d / 2 + t / 2 - .5, .4), box(w - .8, h - .8, 1, glas, 0, .4, -d / 2 + t - .5, .3), box(9, .5, .4, mat.METALL('chrom'), -3, h - 13, -d / 2 + t + .2, .1), box(4, .5, .4, mat.METALL('chrom'), 6, h - 13, -d / 2 + t + .2, .1));
    },
    stehwc(g, w, h, d, m, o) {
      const k = mat.keramik(), s = 42, u = new T.Group(), v = d - 16; standfuss(u, w, s, v, m.Deckel, o.Form); u.position.z = 8; const r = o.Form === 'Eckig' ? .8 : 2.5;
      auftrag(g, u, box(w, h - s + 6, 17, k, 0, s - 6, -d / 2 + 8.5, r), box(w + 1, 3, 18, k, 0, h - 3, -d / 2 + 9, r / 2), zyl(2.4, 2.4, 1, mat.METALL('chrom'), 0, h, -d / 2 + 9));
    },
    wcretro(g, w, h, d, m) {
      const u = new T.Group(), s = 43, k = mat.keramik(); standfuss(u, 38, s, d - 10, m.Deckel, 'Rund'); u.position.z = 5; const y = h - 34, z = -d / 2;
      auftrag(g, u, form([{y, w: w - 6, d: 17, z: z + 10, h: 9, v: 6}, {y: y + 26, w: w - 1, d: 19, z: z + 10, h: 9, v: 6}, {y: y + 30, w: w, d: 20, z: z + 10, h: 9, v: 6}, {y: y + 34, w: w - 6, d: 17, z: z + 10, h: 9, v: 6}], k, 1, 1), stab([0, s - 8, z + 7], [0, y + 2, z + 7], 1.7, m.Rohr), zyl(2.8, 2.8, 3, m.Rohr, 0, y - 2, z + 7), zyl(2.8, 2.8, 3, m.Rohr, 0, s - 9, z + 7), stab([w / 2 - 6, y + 30, z + 17], [w / 2 - 6, y - 52, z + 17], .25, m.Rohr), zyl(1, 1.6, 8, mat.MAT('nuss'), w / 2 - 6, y - 60, z + 17, 18));
    },
    bidet(g, w, h, d, m) { auftrag(g, form([{y: h - 32, w: w * .62, d: d * .5, z: -d * .25, h: 9, v: 2.6}, {y: h - 12, w: w * .96, d: d * .95, z: -d * .025, h: 9, v: 2.4}, {y: h - 1, w, d, h: 9, v: 2.3}, {y: h, w: w - 1, d: d - 1, h: 9, v: 2.3}, {y: h, w: w - 8, d: d - 17, z: 5}, {y: h - 9, w: w - 14, d: d - 24, z: 5}, {y: h - 14, w: 9, d: 12, z: 5}], mat.keramik(), 1, 1), hahn(m.Armatur, 0, h, -d / 2 + 7, .8)); },
    papierst(g, w, h, d, m) { const r = (y, x, z) => { const q = zyl(5.2, 5.2, 10, mat.STOFF('wolke'), x, y, z, 28); return q; }; auftrag(g, zyl(w / 2 - .5, w / 2, 1.4, m.Metall), stab([0, 0, 0], [0, h, 0], .8, m.Metall), rohr([[0, h, 0], [6, h + .4, 0], [10, h - 1, 0]], .7, m.Metall)); if (!rein) auftrag(g, [0, 1, 2].map(i => r(1.6 + i * 10.2, 0, 0))); },
    buerste(g, w, h, d, m) { auftrag(g, form([{y: 0, w: w * .9, d: d * .9}, {y: 1, w, d}, {y: h * .36, w: w * .96, d: d * .96}, {y: h * .37, w: w * .8, d: d * .8}], m.Behälter, 1, 1), stab([0, h * .3, 0], [0, h - 1, 0], .7, m.Stiel), kugel(1.3, m.Stiel, 0, h - 1.3, 0)); },
    eimer(g, w, h, d, m) { auftrag(g, form([{y: 1, w: w * .92, d: w * .92, z: -2}, {y: h - 4, w, d: w, z: -2}], m.Farbe, 1, 1), form([{y: h - 3.6, w: w + .6, d: w + .6, z: -2}, {y: h - 1.6, w: w * .92, d: w * .92, z: -2}, {y: h, w: w * .5, d: w * .5, z: -2}], m.Farbe, 1, 1), zyl(w * .47, w * .47, 1, mat.dunkel(), 0, 0, -2), box(6, .8, 7, mat.METALL('stahl'), 0, 1, d / 2 - 3.5, .3)); },
    eimergross(g, w, h, d, m) { B.eimer(g, w, h, d, m); },
    eimereckig(g, w, h, d, m, o) {   // schmal für die Lücke neben WC oder Schrank
      const t = o.Deckel, R = {h: 9, v: 9}, l = t === 'Offen' ? 0 : 5, tief = t === 'Mit Pedal' ? d - 3 : d, z = (tief - d) / 2;
      auftrag(g, form([{y: 1, w: w * .94, d: tief * .96, z, ...R}, {y: h - l, w, d: tief, z, ...R}, ...(l ? [] : [{y: h, w: w - 1.4, d: tief - 1.4, z, ...R}, {y: 3, w: w * .86, d: tief * .9, z, ...R}])], m.Farbe, 1, 1), box(w * .9, 1, tief * .92, mat.dunkel(), 0, 0, z, .3));
      if (t === 'Mit Pedal') auftrag(g, form([{y: h - 4.6, w, d: tief, z, ...R}, {y: h - 1, w, d: tief, z, ...R}, {y: h, w: w - 2, d: tief - 2, z, ...R}], m.Deckel, 1, 1), box(6, .8, 6, mat.METALL('stahl'), 0, 1.2, d / 2 - 3, .3));
      if (t === 'Schwingdeckel') { auftrag(g, form([{y: h - 4.8, w, d: tief, z, ...R}, {y: h, w: w - 2, d: tief - 3, z, ...R}], m.Deckel, 1, 1)); auftrag(g, box(w - 4.5, .5, tief - 8, m.Deckel, 0, h, z, .2)); }
    },
    eimerschwing(g, w, h, d, m) {
      auftrag(g, form([{y: 0, w: w * .8, d: d * .8}, {y: 1, w: w * .84, d: d * .84}, {y: h * .7, w, d}], m.Farbe, 1, 1), form([{y: h * .705, w: w + .4, d: d + .4}, {y: h * .76, w: w + .4, d: d + .4}, {y: h * .9, w: w * .82, d: d * .82}, {y: h, w: w * .36, d: d * .36}], m.Deckel, 1, 1));
      const k = box(w * .5, h * .19, .7, m.Deckel, 0, -h * .095, 0, .3), a = new T.Group(); a.add(k); a.position.set(0, h * .86, d * .42); a.rotation.x = -.62; g.add(a, stab([-w * .27, h * .955, d * .33], [w * .27, h * .955, d * .33], .45, mat.METALL('stahl')));
    },
    eimerwand(g, w, h, d, m) {
      const R = {h: 6, v: 6}; auftrag(g, form([{y: 0, w: w * .86, d: d * .84, z: -d * .06, ...R}, {y: h - 3.4, w, d: d - .8, z: -.4, ...R}], m.Farbe, 1, 1), form([{y: h - 3, w, d: d - .4, z: -.2, ...R}, {y: h - .8, w, d: d - .4, z: -.2, ...R}, {y: h, w: w - 2, d: d - 2.4, z: -.2, ...R}], m.Deckel, 1, 1), box(w * .5, 4, .8, mat.METALL('stahl'), 0, h - 9, -d / 2 + .4, .2), box(5, 1, 1.6, mat.METALL('stahl'), 0, h - 2.6, d / 2 - .4, .3));
    },
    eimeroffen(g, w, h, d, m) { auftrag(g, form([{y: 0, w: w * .78, d: d * .78}, {y: .8, w: w * .8, d: d * .8}, {y: h - .4, w, d}, {y: h, w: w - .5, d: d - .5}, {y: h - .4, w: w - 1.4, d: d - 1.4}, {y: 1.6, w: w * .8 - 1.4, d: d * .8 - 1.4}], m.Farbe, 1, 1)); },
    papier(g, w, h, d, m) { auftrag(g, dreher(zyl(2.4, 2.4, 1.2, m.Metall, -w / 2 + 2, h - 3, -d / 2 + .6)), rohr([[-w / 2 + 2, h - 2.4, -d / 2 + 1], [-w / 2 + 2, h - 2.4, d / 2 - 5], [w / 2, h - 2.4, d / 2 - 5]], .7, m.Metall)); const r = zyl(5, 5, w - 5, mat.STOFF('wolke'), 1.5, 0, 0, 28); r.rotation.z = PI / 2; r.position.set(1.5, h - 5.5, d / 2 - 5); g.add(r); },
    duschefront(g, w, h, d, m, o, leicht, umfeld, it) {   // zwischen zwei Wänden: festes Glas auf der Seite der Brause, Einstieg daneben
      const M = m.Armatur, s = o.Brause === 'Links' ? -1 : 1, f = glasMass('duschefront', w, d, o, it?.gl)?.v ?? w - 75, tuer = w - f, z = d / 2 - 1.5, t = o.Stufe === 'Bodengleich' ? 2 : 5, H = h - t;
      auftrag(g, box(w, t, d, m.Boden, 0, 0, 0, .5), o.Ablauf === 'Rinne' ? box(Math.min(80, w - 30), .5, 7, mat.METALL('stahl'), 0, t - .2, d * .19, .1) : box(12, .5, 12, mat.METALL('stahl'), w * .02, t - .2, d * .19, .1));
      const b = new T.Group(); auftrag(b, o.Brausestil === 'Unterputz' ? brauseUP(M, 0, 0, 205) : brause(M, 0, 0, 205)); if (o.Brause === 'Hinten') b.position.z = -d / 2; else { b.rotation.y = -s * PI / 2; b.position.x = s * w / 2; } g.add(b);
      if (o.Einstieg === 'Vorhang') { const r = stab([-w / 2, h, z], [w / 2, h, z], 1.2, mat.METALL('weissm')); return void auftrag(g, r, vorhang(34, h - t - 5, -s * (w / 2 - 19), t + 3, z)); }
      const schlank = o.Glas !== 'Mit Rahmen'; g.add(scheibe(f, H, s * (w - f) / 2, t, z, s > 0 ? PI : 0, M, schlank));
      const blatt = (b, x, zz, a) => { const u = new T.Group(); u.position.set(x, 0, zz); u.rotation.y = a; u.add(scheibe(b, H - 1, s * b / 2, t + .5, 0, s > 0 ? 0 : PI, M, schlank)); g.add(u); return u; }, x0 = -s * w / 2, a = .6;
      const knauf = u => auftrag(u, stab([s * (tuer - 7), 92, 3], [s * (tuer - 7), 118, 3], .8, M), stab([s * (tuer - 7), 92, -3], [s * (tuer - 7), 118, -3], .8, M));
      if (o.Einstieg === 'Schwingtür außen') knauf(blatt(tuer - 1, x0, z, -s * a)); if (o.Einstieg === 'Schwingtür innen') knauf(blatt(tuer - 1, x0, z, s * a));
      if (o.Einstieg === 'Falttür') { const t = tuer / 2 - .5, w1 = .95; blatt(t, x0, z, s * w1); blatt(t, x0 + s * t * Math.cos(w1), z - t * Math.sin(w1), -s * w1); }
      if (o.Einstieg === 'Schiebetür') { auftrag(g, stab([-w / 2, h, z - 2.5], [w / 2, h, z - 2.5], 1.1, M)); knauf(blatt(tuer + 2, x0 + s * Math.min(tuer * .55, w - tuer - 2), z - 2.5, 0)); }
      if (o.Einstieg === 'Offen') g.add(schlank ? box(1.4, 3, d - 1, M, s * (w / 2 - f + 5), h - 3.2, 0, .2) : stab([s * (w / 2 - f + 1), h, z], [x0, h, z], .8, M));   // Haltestange zur Rückwand oder quer
    },
    dusche(g, w, h, d, m, o, leicht, umfeld, it) {
      const tief = o.Boden === 'Duschwanne', b = glasMass('dusche', w, d, o, it?.gl)?.v;
      if (o.Glas === 'Vorhang') auftrag(g, rohr([[w / 2, h, -d / 2], [w / 2, h, d * .1], [w * .38, h, d * .38], [w * .1, h, d / 2], [-w / 2, h, d / 2]], 1.3, mat.METALL('weissm')), vorhang(26, h - 14, -w / 2 + 15, 12, d / 2));
      if (tief) auftrag(g, form([{y: 0, w, d, h: 14, v: 14}, {y: 14, w, d, h: 14, v: 14}, {y: 14, w: w - 9, d: d - 9, h: 9, v: 9}, {y: 5, w: w - 14, d: d - 14, h: 9, v: 9}], mat.keramik(), 1), zyl(4, 4, .4, mat.METALL('chrom'), w * .3, 5, d * .3), brause(m.Armatur, 0, -d / 2, 200));
      else auftrag(g, box(w, 2, d, m.Boden, 0, 0, 0, .5), box(Math.min(60, w - 20), .5, 7, mat.METALL('stahl'), 0, 1.8, -d / 2 + 12, .1), brause(m.Armatur, 0, -d / 2, Math.max(h + 5, 205)));
      const M = m.Armatur;
      if (o.Glas === 'Rechts') g.add(scheibe(b, h, w / 2 - 1, 2, (b - d) / 2, PI / 2, M)); if (o.Glas === 'Links') g.add(scheibe(b, h, -w / 2 + 1, 2, (b - d) / 2, PI / 2, M)); if (o.Glas === 'Vorne') g.add(scheibe(b, h, (b - w) / 2, 2, d / 2 - 1, 0, M));
      if (o.Glas === 'Rechts' || o.Glas === 'Links') auftrag(g, stab([(o.Glas === 'Links' ? -1 : 1) * (w / 2 - 1), h, b - d / 2 - 12], [(o.Glas === 'Links' ? -1 : 1) * (w / 2 - 1), h, -d / 2], .8, M));
    },
    duschkabine(g, w, h, d, m, o) { const M = m.Armatur; auftrag(g, box(w, 4, d, m.Boden, 0, 0, 0, 1), zyl(5, 5, .6, mat.METALL('stahl'), 0, 3.8, 0), brause(M, 0, -d / 2, 205), scheibe(w / 2 - .5, h, -w / 4, 4, d / 2 - 1, 0, M), scheibe(w / 2 - .5, h, w / 4, 4, d / 2 - 1, PI, M), griff(M, 0, 0, 0, 20).map(e => { e.visible = false; return e; }), stab([-3, 95, d / 2 + 2.5], [-3, 120, d / 2 + 2.5], .8, M)); if (o.Wand !== 'Rechts') g.add(scheibe(d, h, w / 2 - 1, 4, 0, PI / 2, M)); if (o.Wand !== 'Links') g.add(scheibe(d, h, -w / 2 + 1, 4, 0, PI / 2, M)); },
    duschrund(g, w, h, d, m, o) {   // die Rückwand und eine Seite liegen an der Wand, vorne rund
      const s = o.Ecke === 'Rechts' ? -1 : 1, M = m.Armatur, r = Math.min(w, d) * .62, f = new T.Shape(), X = w / 2, Z = d / 2; f.moveTo(-X, Z); f.lineTo(X, Z); f.lineTo(X, Z - (d - r)); f.absarc(X - r, -Z + r, r, 0, -PI / 2, true); f.lineTo(-X, -Z); f.lineTo(-X, Z);
      const u = new T.Group(), platte = mesh(kastenUV(new T.ExtrudeGeometry(f, {depth: 4, bevelEnabled: false, curveSegments: 32}).rotateX(-PI / 2)), m.Boden); auftrag(u, platte, zyl(5, 5, .6, mat.METALL('stahl'), 0, 3.8, 0), scheibe(d - r, h - 4, X - 1, 4, -Z + (d - r) / 2, PI / 2, M), scheibe(w - r, h - 4, -X + (w - r) / 2, 4, Z - 1, 0, M));
      const bogen = (R, H, y, q) => { const a = new T.CylinderGeometry(R, R, H, 40, 1, true, 0, PI / 2), k = mesh(a, q, X - r, y + H / 2, Z - r); k.castShadow = false; u.add(k); }; bogen(r - 1, h - 4, 4, mat.glas()); for (const y of [h - 1.6, 4]) { const k = mesh(new T.TorusGeometry(r - 1, .8, 8, 40, PI / 2), M, X - r, y, Z - r); k.rotation.x = PI / 2; u.add(k); }
      const c = X - r + (r + 1.6) * .707, zz = Z - r + (r + 1.6) * .707; for (const v of [-1, 1]) u.add(stab([c + v * 2.4, 92, zz - v * 2.4], [c + v * 2.4, 120, zz - v * 2.4], .8, M));
      u.scale.x = s; if (s < 0) platte.material = m.Boden; auftrag(g, u, brause(M, -s * w * .1, -d / 2, 205));
    },
    klappsitz(g, w, h, d, m) { const y = h - 3, r = -d / 2; auftrag(g, box(w, 3, d - 2, m.Sitz, 0, y, 1, 1.4), box(w - 4, 7, 2, m.Halter, 0, 0, r + 1, .4)); for (const v of [-1, 1]) g.add(stab([v * (w / 2 - 5), y - 4, r + 1], [v * (w / 2 - 5), y, d / 2 - 8], 1, m.Halter)); },
    duschhocker(g, w, h, d, m) { for (let i = 0; i < 5; i++) g.add(box(w, 2.4, d / 5 - 1, m.Holz, 0, h - 2.4, (i - 2) * d / 5, .5)); for (const x of [-1, 1]) { for (const z of [-1, 1]) g.add(box(3, h - 2.4, 3, m.Holz, x * (w / 2 - 3), 0, z * (d / 2 - 3), .5, 1)); auftrag(g, box(2, 4, d - 8, m.Holz, x * (w / 2 - 3), h - 7, 0, .4), box(2, 3, d - 8, m.Holz, x * (w / 2 - 3), 12, 0, .4)); } g.add(box(w - 8, 2, d * .5, m.Holz, 0, 13, 0, .4)); },
    duschablage(g, w, h, d, m) { auftrag(g, box(w, .8, d, m.Metall, 0, 0, 0, .2), box(w, h, .6, m.Metall, 0, 0, -d / 2 + .3, .2), stab([-w / 2, h, d / 2 - .4], [w / 2, h, d / 2 - .4], .4, m.Metall), stab([-w / 2, h, d / 2 - .4], [-w / 2, h, -d / 2], .4, m.Metall), stab([w / 2, h, d / 2 - .4], [w / 2, h, -d / 2], .4, m.Metall)); if (!rein) auftrag(g, zyl(3, 3, 16, m.Flaschen, -w * .28, .8, 0), zyl(1, 1, 3, mat.dunkel(), -w * .28, 16.8, 0), zyl(3, 3, 13, mat.MAT('weiss'), -w * .04, .8, 0), box(8, 3, 5, mat.MAT('sand'), w * .27, .8, 0, 1.2)); },
    glaswand(g, w, h, d, m) { g.add(scheibe(w, h, 0, 0, 0, 0, m.Profil)); },
    rinne(g, w, h, d, m) { auftrag(g, box(w, h, d, m.Metall, 0, 0, 0, .1), box(w - 4, .2, .8, mat.dunkel(), 0, h, 0, 0)); },
    wanne(g, w, h, d, m, o, L, um) {
      const r = 14, iw = w - 14, id = d - 14, seite = {Links: -1, Rechts: 1}[o.Wasserhahn] || 0;
      if (o.Verkleidung === 'Gefliest') m = {...m, Schürze: flaeche(um?.fl || 'creme20', um?.fuge || 'hell')};
      auftrag(g, box(w - 2, h - 4, 2, m.Schürze, 0, 0, d / 2 - 2, .2), box(2, h - 4, d - 3, m.Schürze, -w / 2 + 2, 0, -.5, .2), box(2, h - 4, d - 3, m.Schürze, w / 2 - 2, 0, -.5, .2));
      auftrag(g, form([{y: h - 4, w, d, h: r, v: r}, {y: h - .6, w, d, h: r, v: r}, {y: h, w: w - 1.2, d: d - 1.2, h: r, v: r}, {y: h, w: iw + 1.4, d: id + 1.4, h: 5, v: 5}, {y: h - 1, w: iw, d: id, h: 5, v: 5}, {y: h * .5, w: iw - 10, d: id - 6, h: 5, v: 5}, {y: 14, w: iw - 26, d: id - 14, h: 4, v: 4}, {y: 11, w: iw - 42, d: id - 26, h: 4, v: 4}], mat.keramik(), 1));
      const u = new T.Group(); auftrag(u, box(22, 4, 5, m.Armatur, 0, h + 16, 4, 1.5), rohr([[0, h + 16, 6], [0, h + 15, 15], [0, h + 12, 17]], 1.4, m.Armatur), rohr([[4, h + 16, 6], [10, h + 6, 9], [14, h + 20, 8], [13, h + 42, 6]], .6, m.Armatur), stab([13, h + 40, 5], [13, h + 52, 9], 1.4, m.Armatur));
      if (seite) { u.rotation.y = -seite * PI / 2; u.position.x = seite * w / 2; } else u.position.set(w * .12, 0, -d / 2); g.add(u);
      const s = o.Duschwand; if (s && s !== 'Ohne') { const v = s === 'Links' ? -1 : 1; auftrag(g, scheibe(80, 140, v * (w / 2 - 41), h, d / 2 - 3, v > 0 ? PI : 0, m.Armatur)); const u = new T.Group(); auftrag(u, brause(m.Armatur, v * (w / 2 - 38), -d / 2, 210)); g.add(u); }
    },
    freiwanne(g, w, h, d, m, o) {
      const f = weisser(m.Außen), v = o.Form === 'Eckig' ? 7 : 2, e = (y, a, b, r = v) => ({y, w: w * a, d: d * b, h: r, v: r});
      if (o.Form === 'Retro mit Füßen') { const n = 13; auftrag(g, form([e(n, .72, .5), e(n + 4, .82, .7), e(h * .6, .92, .9), e(h - 3, .97, .94), e(h - 1, 1, 1)], f, 0, 1), form([e(h - 2, .98, .97), e(h - .8, 1, 1), e(h, .985, .97), e(h - .6, .95, .92), e(h * .55, .86, .78), e(n + 6, .72, .54), e(n + 3, .5, .3)], mat.keramik(), 1)); for (const x of [-1, 1]) for (const z of [-1, 1]) auftrag(g, rohr([[x * w * .27, n + 6, z * d * .27], [x * w * .3, n - 2, z * d * .34], [x * w * .3, 4, z * d * .3], [x * w * .32, 2, z * d * .36]], 1.8, m.Armatur), kugel(2.4, m.Armatur, x * w * .32, 2.4, z * d * .36)); }
      else {
        const q = o.Form === 'Mit hohen Enden', a = form([e(0, .8, .74), e(3, .82, .77), e(h * .5, .9, .88), e(h - 1, 1, 1)], f, 0, 1), i = form([e(h - 1, 1, 1), {y: h, w: w - 1.5, d: d - 1.5, h: v, v}, {y: h - .6, w: w - 4, d: d - 4, h: v, v}, e(h * .55, .85, .8), e(13, .7, .58), e(10, .55, .4)], mat.keramik(), 1);
        if (q) for (const k of [a, i]) { const p = k.geometry.attributes.position; for (let j = 0; j < p.count; j++) { const x = Math.abs(p.getX(j)) / (w / 2), y = p.getY(j); if (y > h * .3) p.setY(j, y + (x ** 2.4 * 13 - 3) * (y - h * .3) / (h * .7)); } k.geometry.computeVertexNormals(); }
        auftrag(g, a, i);
      }
      g.add(zyl(2.4, 2.4, .5, mat.METALL('chrom'), 0, o.Form === 'Retro mit Füßen' ? 16 : 10, 0));
      if (o.Armatur !== 'Ohne') auftrag(g, zyl(6, 6, 1, m.Armatur, w * .2, 0, -d / 2 - 6), stab([w * .2, 0, -d / 2 - 6], [w * .2, h + 28, -d / 2 - 6], 1.6, m.Armatur), rohr([[w * .2, h + 26, -d / 2 - 6], [w * .2, h + 30, -d / 2 - 2], [w * .2, h + 29, -d / 2 + 12], [w * .2, h + 25, -d / 2 + 14]], 1.5, m.Armatur), stab([w * .2 - 9, h + 20, -d / 2 - 6], [w * .2 + 9, h + 20, -d / 2 - 6], 1.3, m.Armatur));
    },
    vorwanne(g, w, h, d, m) { const e = (y, a, b, z = 0) => ({y, w: w * a, d: d * b, z: -d * (1 - b) / 2 + z, h: 14, v: 2.6}); auftrag(g, form([e(0, .88, .9), e(h * .5, .95, .95), e(h - 1, 1, 1)], weisser(m.Außen), 0, 1), form([e(h - 1, 1, 1), e(h, .99, .985), {y: h, w: w * .92, d: d * .78, z: 3, h: 4, v: 2.6}, {y: h * .5, w: w * .84, d: d * .68, z: 3, h: 4, v: 2.6}, {y: 12, w: w * .66, d: d * .5, z: 3, h: 3, v: 2.4}, {y: 10, w: w * .5, d: d * .34, z: 3, h: 3, v: 2.4}], mat.keramik(), 1), zyl(2.4, 2.4, .5, mat.METALL('chrom'), 0, 10, 3), wandhahn(m.Armatur, 0, h + 18, -d / 2)); },
    wannenbrett(g, w, h, d, m, o) { auftrag(g, box(w, 1.8, d, m.Holz, 0, 0, 0, .5)); if (o.Darauf !== 'Leer' && !rein) auftrag(g, zyl(3.6, 3.6, 8, mat.MAT('weiss'), -w * .3, 1.8, 0), box(16, 1.4, 12, mat.MAT('sand'), w * .06, 1.8, 0, .3), box(15.4, 1, 11.4, mat.MAT('weiss'), w * .06, 3.2, 0, .2), box(12, 4, 12, mat.STOFF('moos'), w * .33, 1.8, 0, 1.8)); },
    rillenhoch(g, w, h, d, m, o) {   // oben und unten Türen mit Rillen, dazwischen ein offenes Fach
      const f = /^Ohne/.test(o.Füße) ? 0 : 3.2, F = m.Front, K = h - f, zu = o.Mitte === 'Ganz zu', a = f + K * .4, b = zu ? a : a + K * .185, n = o.Türen === 'Je eine' || w < 38 ? 1 : 2, z = d / 2 - .9; if (f) rillenfuesse(g, w, d);
      auftrag(g, [-1, 1].map(s => box(1.6, K - 1.6, d - 2, F, s * (w / 2 - .8), f, -1, .1, 1)), box(w + .4, 1.6, d + .2, F, 0, h - 1.6, 0, .15), box(w - 3, 1.6, d - 2, F, 0, f, -1, .1), box(w - 3, K - 2, .8, F, 0, f, -d / 2 + 2.2, 0, 1), zu ? null : [box(w - 3, 1.6, d - 2, F, 0, a - 1.6, -1, .1), box(w - 3, 1.6, d - 2, F, 0, b, -1, .1)]);
      auftrag(g, rillenfront(w, a - f - .2, 0, f, z, m, n), rillengriff(m, w, 0, a - 19, z, n), rillenfront(w, h - 1.8 - b, 0, b, z, m, n), rillengriff(m, w, 0, b + 5, z, n)); if (o.Mitte === 'Fach mit Licht') g.add(box(w - 8, .6, 2, mat.led(), 0, b - .7, d / 2 - 6, 0));
      if (!zu && !rein) auftrag(g, [0, 1, 2].map(i => box(w * .42, 5.4, d * .62, mat.STOFF(['wolke', 'leinen', 'wolke'][i]), -w * .2, a + i * 5.5, 0, 2.2)), zyl(3.6, 3.6, 13, mat.MAT('weiss'), w * .16, a, 0, 24), zyl(3, 3, 9, mat.dunkel(), w * .31, a, 1, 24));
    },
    hochschrank(g, w, h, d, m, o) {
      if (o.Füße === 'Holz') return aufFuessen(g, (u, n) => B.hochschrank(u, w, n, d, m, {...o, Füße: ''}), w, h, d, 11);
      if (o.Türen === 'Nebeneinander') { auftrag(g, box(w, h, d - 2.2, m.Front, 0, 0, -1.1, .3, 1)); for (const v of [-1, 1]) auftrag(g, box(w / 2 - .4, h - .5, 1.9, m.Front, v * w / 4, .25, d / 2 - 1, .3, 1), box(1.8, 16, 2.2, m.Griffe, v * 4, h * .44, d / 2 + 1, .4)); return; }
      const f = m.Front, z = d / 2 - 1;
      const fach = o.Türen === 'Mit offenem Fach', H = fach ? h * .36 : 0, y0 = h * .32;
      if (!fach) auftrag(g, box(w, h, d - 2.2, f, 0, 0, -1.1, .3, 1)); else auftrag(g, box(w, y0, d - 2.2, f, 0, 0, -1.1, .3, 1), box(w, h - y0 - H, d - 2.2, f, 0, y0 + H, -1.1, .3, 1), box(1.8, H, d - 2.2, f, -w / 2 + .9, y0, -1.1, 0, 1), box(1.8, H, d - 2.2, f, w / 2 - .9, y0, -1.1, 0, 1), box(w, H, 1.5, f, 0, y0, -d / 2 + .8, 0, 1), rein ? null : [box(w * .6, 5, d * .6, mat.STOFF('leinen'), 0, y0, 0, 2.2), box(w * .6, 5, d * .6, mat.STOFF('wolke'), 0, y0 + 5.2, 0, 2.2)]);
      const teile = o.Türen === 'Eine' ? [[0, h]] : fach ? [[0, y0], [y0 + H, h]] : [[0, h * .5], [h * .5, h]];
      for (const [a, b] of teile) auftrag(g, box(w - .5, b - a - .5, 1.9, f, 0, a + .25, z, .3, 1), stab([w / 2 - 4, (a + b) / 2 - 7, z + 3], [w / 2 - 4, (a + b) / 2 + 7, z + 3], .5, m.Griffe));
    },
    haengeschrank(g, w, h, d, m, o) {
      const f = m.Front, z = d / 2 - 1; if (o.Türen === 'Offen') { auftrag(g, box(w, h, 1.2, f, 0, 0, -d / 2 + .6, 0), box(1.8, h, d, f, -w / 2 + .9, 0, 0, .2, 1), box(1.8, h, d, f, w / 2 - .9, 0, 0, .2, 1), [0, h / 2 - .9, h - 1.8].map(y => box(w - 3, 1.8, d, f, 0, y, 0, .2))); if (!rein) auftrag(g, [0, 1, 2].map(i => box(w * .4, 5, d * .7, mat.STOFF('wolke'), -w * .2, 1.8 + i * 5.1, 0, 2)), zyl(4, 4, 14, mat.MAT('nuss'), w * .15, 1.8, 0), zyl(3.4, 3.4, 10, mat.MAT('salbei'), w * .32, 1.8, 0), box(w * .5, h * .28, d * .7, mat.MAT('sand'), w * .1, h / 2 + .9, 0, 1.4)); return; }
      const n = o.Türen === 'Eine' ? 1 : 2, b = w / n; auftrag(g, box(w, h, d - 2.2, f, 0, 0, -1.1, .3, 1)); for (let i = 0; i < n; i++) { const x = (i + .5) * b - w / 2; auftrag(g, box(b - .4, h - .4, 1.9, f, x, .2, z, .3, 1), stab([x + (n === 1 ? 1 : i ? -1 : 1) * (b / 2 - 4), 5, z + 2.6], [x + (n === 1 ? 1 : i ? -1 : 1) * (b / 2 - 4), 17, z + 2.6], .5, m.Griffe)); }
    },
    sideboard(g, w, h, d, m, o) { const n = {Eine: 1, Drei: 3}[o.Schubladen] || 2, b = w / n; auftrag(g, box(w + .6, 2, d + .6, m.Platte, 0, h - 2, 0, .3), box(w, h - 2, d - 2.4, m.Front, 0, 0, -1.2, .3), box(w - 1, 1.6, 1, mat.dunkel(), 0, h - 4, d / 2 - 2.2, 0)); for (let i = 0; i < n; i++) g.add(box(b - .5, h - 4.6, 2, m.Front, (i + .5) * b - w / 2, .3, d / 2 - 1.2, .3)); },
    rollwagen(g, w, h, d, m) { const M = m.Metall; for (const x of [-1, 1]) { auftrag(g, rohr([[x * (w / 2 - 1.5), 6, -d / 2 + 2], [x * (w / 2 - 1.5), h - 4, -d / 2 + 2], [x * (w / 2 - 1.5), h, 0], [x * (w / 2 - 1.5), h - 4, d / 2 - 2], [x * (w / 2 - 1.5), 6, d / 2 - 2]], .9, M)); for (const z of [-1, 1]) { const r = zyl(2.6, 2.6, 1.8, mat.dunkel(), 0, 0, 0, 20); r.rotation.z = PI / 2; r.position.set(x * (w / 2 - 1.5), 2.6, z * (d / 2 - 2)); g.add(r); } } for (const y of [8, h * .42, h - 16]) { auftrag(g, box(w - 4, .8, d - 3, M, 0, y, 0, .2)); for (const z of [-1, 1]) g.add(box(w - 4, 7, .7, M, 0, y, z * (d / 2 - 1.8), .2)); for (const x of [-1, 1]) g.add(box(.7, 7, d - 4, M, x * (w / 2 - 2.4), y, 0, .2)); if (!rein) auftrag(g, y > h / 2 ? [zyl(3.4, 3.4, 13, mat.MAT('nuss'), -9, y + .8, 0), zyl(3, 3, 10, mat.MAT('weiss'), -1, y + .8, 3), zyl(4, 4, 7, mat.MAT('sand'), 9, y + .8, 0)] : [0, 1].map(i => box(w - 12, 5.4, d - 10, mat.STOFF('wolke'), 0, y + .8 + i * 5.5, 0, 2.2))); } },
    vitrine(g, w, h, d, m) { const R = m.Rahmen; for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(box(2.4, h, 2.4, R, x * (w / 2 - 1.2), 0, z * (d / 2 - 1.2), .2, 1)); auftrag(g, box(w, 2.4, d, R, 0, 5, 0, .2), box(w, 2.4, d, R, 0, h - 2.4, 0, .2), box(w - 3, h - 8, .6, R, 0, 6, -d / 2 + .8, 0), box(w - 4, h - 12, .5, mat.glas(), 0, 7.4, d / 2 - 1, 0), stab([w / 2 - 4, h * .5 - 8, d / 2 + 1.6], [w / 2 - 4, h * .5 + 8, d / 2 + 1.6], .5, mat.METALL('messing'))); for (const x of [-1, 1]) g.add(box(.5, h - 12, d - 5, mat.glas(), x * (w / 2 - 1), 7.4, 0, 0)); const n = 4, s = (h - 10) / n; for (let i = 0; i < n; i++) { const y = 7.4 + i * s; if (i) g.add(box(w - 4, .9, d - 4, mat.kante(), 0, y - .9, 0, 0)); if (!rein) auftrag(g, i % 2 ? [zyl(4, 4, 15, mat.MAT('nuss'), -10, y, 0), zyl(3.4, 3.4, 11, mat.MAT('weiss'), 0, y, 2), zyl(5, 5, 8, mat.MAT('salbei'), 11, y, 0)] : [0, 1, 2].map(k => box(w * .66, 5.4, d * .66, m.Handtücher, 0, y + k * 5.5, 0, 2.3))); } },
    kommode(g, w, h, d, m, o) { const n = {Zwei: 2, Vier: 4}[o.Schubladen] || 3, s = (h - 14.5) / n; auftrag(g, box(w, 2.5, d, m.Platte, 0, h - 2.5, 0, .4), box(w - 1, h - 14.5, d - 3, m.Front, 0, 12, -1.5, .3)); for (let i = 0; i < n; i++) auftrag(g, box(w - 1.6, s - .8, 1.8, m.Front, 0, 12.3 + i * s, d / 2 - 1.2, .4), w > 60 ? [knopf(m.Griffe, -w / 4, 12 + (i + .5) * s, d / 2 - .4), knopf(m.Griffe, w / 4, 12 + (i + .5) * s, d / 2 - .4)] : knopf(m.Griffe, 0, 12 + (i + .5) * s, d / 2 - .4)); for (const x of [-1, 1]) for (const z of [-1, 1]) auftrag(g, zyl(1.8, 1.2, 12, m.Platte, x * (w / 2 - 6), 0, z * (d / 2 - 6), 20)); },
    regal(g, w, h, d, m, o) {
      const n = Math.max(3, Math.round(h / 38)); for (const x of [-1, 1]) for (const z of [-1, 1]) auftrag(g, box(2.6, h, 2.6, m.Holz, x * (w / 2 - 1.3), 0, z * (d / 2 - 1.3), .3, 1));
      for (let i = 0; i < n; i++) { const y = 8 + i * (h - 12) / (n - 1); auftrag(g, box(w - .4, 2, d - .4, m.Holz, 0, y, 0, .3)); if (o.Inhalt !== 'Leer' && !rein && i < n - 1) { if (i % 3 === 0) auftrag(g, form([{y: y + 2, w: w * .66, d: d * .74, h: 6, v: 6}, {y: y + 18, w: w * .74, d: d * .82, h: 6, v: 6}], mat.MAT('sand'), 1, 1)); else if (i % 3 === 1) for (let k = 0; k < 3; k++) auftrag(g, box(w * .62, 5.4, d * .72, m.Handtücher, 0, y + 2 + k * 5.5, 0, 2.4)); else auftrag(g, zyl(4, 4, 15, mat.MAT('nuss'), -w * .2, y + 2, 0), zyl(3.4, 3.4, 11, mat.MAT('weiss'), 0, y + 2, 2), zyl(5, 5, 8, mat.MAT('salbei'), w * .24, y + 2, 0)); } }
    },
    leiter(g, w, h, d, m) { const z = y => d / 2 - 2 - (d - 4) * y / h; for (const x of [-1, 1]) g.add(stab([x * (w / 2 - 2), 0, z(0)], [x * (w / 2 - 2), h, z(h)], 1.6, m.Holz)); for (let i = 1; i <= 5; i++) { const y = h * i / 5.6; g.add(stab([-w / 2 + 2, y, z(y)], [w / 2 - 2, y, z(y)], 1.2, m.Holz)); if (i === 4 || i === 2) auftrag(g, handtuch(w - 14, 42, m.Handtuch, 0, y, z(y))); } },
    hocker(g, w, h, d, m) { auftrag(g, form([{y: h - 3.4, w: w - 2, d: d - 2}, {y: h - 2.6, w, d}, {y: h - .8, w, d}, {y: h, w: w - 1.6, d: d - 1.6}], m.Holz, 1, 1)); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; g.add(stab([Math.cos(a) * w * .46, 0, Math.sin(a) * d * .46], [Math.cos(a) * w * .3, h - 3, Math.sin(a) * d * .3], 1.4, m.Holz)); } },
    bank(g, w, h, d, m) { auftrag(g, box(w, 3.5, d, m.Holz, 0, h - 3.5, 0, .8), box(w - 12, 2, d - 8, m.Holz, 0, 12, 0, .5)); for (const x of [-1, 1]) for (const z of [-1, 1]) auftrag(g, box(3.4, h - 3.5, 3.4, m.Holz, x * (w / 2 - 4), 0, z * (d / 2 - 4), .5, 1)); },
    tischchen(g, w, h, d, m) { const r = Math.min(w, d) / 2; auftrag(g, zyl(r, r, 2, m.Platte, 0, h - 2, 0, 60), zyl(r - 3, r - 3, 1.4, m.Platte, 0, 10, 0, 60)); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; g.add(stab([Math.cos(a) * (r - 2.4), 0, Math.sin(a) * (r - 2.4)], [Math.cos(a) * (r - 2.4), h - 2, Math.sin(a) * (r - 2.4)], .7, m.Gestell)); } },
    korb(g, w, h, d, m, o) {
      if (o.Art === 'Draht mit Handtüchern') { const D = mat.METALL('schwarzm'), r = y => w * (.38 + .12 * y / h); for (let i = 0; i < 6; i++) { const y = .6 + i * (h - 1.2) / 5, t = mesh(new T.TorusGeometry(r(y), i === 5 ? .7 : .35, 6, 48), D, 0, y, 0); t.rotation.x = PI / 2; t.scale.set(1, d / w, 1); g.add(t); } for (let i = 0; i < 20; i++) { const a = i * PI / 10; g.add(stab([Math.cos(a) * r(0), .6, Math.sin(a) * r(0) * d / w], [Math.cos(a) * r(h), h - .6, Math.sin(a) * r(h) * d / w], .3, D)); }
        if (!rein) for (let i = 0; i < 9; i++) { const e = i % 3, a = i * 2.2, q = w * .19, t = zyl(5.6, 5.6, w * .56, mat.STOFF('wolke'), Math.cos(a) * q * .5, 0, 0, 24); t.rotation.set(PI / 2, 0, a); t.position.set(Math.cos(e * 2.094 + a * .2) * q, 7 + (i / 3 | 0) * 11.5 + e * 3, Math.sin(e * 2.094 + a * .2) * q); t.rotation.set(PI / 2 - .25 * (e - 1), 0, e * 1.05 + i); g.add(t); } return; }
      auftrag(g, form([{y: 0, w: w * .82, d: d * .82}, {y: h * .5, w: w * .97, d: d * .97}, {y: h - 6, w: w * .95, d: d * .95}], m.Geflecht, 1, 1), form([{y: h - 6, w, d}, {y: h - 2, w, d}, {y: h, w: w * .9, d: d * .9}], m.Geflecht, 1, 1), kugel(1.8, mat.MAT('eiche'), 0, h + 1, 0)); for (let i = 1; i < 7; i++) { const t = mesh(new T.TorusGeometry(w * .485, .5, 6, 48), m.Geflecht, 0, i * (h - 6) / 7, 0); t.rotation.x = PI / 2; t.scale.set(1, d / w, 1); if (i > 2) g.add(t); } },
    truhe(g, w, h, d, m) { const q = m.Holz.name === 'mnuss' ? '#7d5638' : '#b08146', k = gitterholz(q), r = mat.MAT(m.Holz.name === 'mnuss' ? 'nuss' : 'natur'); auftrag(g, box(w - 5, h - 9, d - 5, k, 0, 4, 0, 0), box(w - 9, 2, d - 9, k, 0, h - 2.2, 0, 0)); for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(box(4, h - 3, 4, r, x * (w / 2 - 2), 0, z * (d / 2 - 2), .4, 1)); for (const z of [-1, 1]) auftrag(g, box(w, 3.4, 6, r, 0, h - 3.4, z * (d / 2 - 3), .5)); for (const x of [-1, 1]) auftrag(g, box(6, 3.4, d - 11, r, x * (w / 2 - 3), h - 3.4, 0, .5)); },
    spiegelrund(g, w, h, d, m, o, L, U) { const ohne = o.Rahmen === 'Ohne', rand = ohne ? .15 : 1.1, t = ohne ? .6 : d - .6, r = dreher(zyl(w / 2, w / 2, t, ohne ? mat.kante() : m.Rahmen, 0, 0, 0, 72)); r.position.set(0, h / 2, ohne ? d / 2 - .8 : -.3); r.scale.z = h / w; const s = spiegel(new T.CircleGeometry(w / 2 - rand, 72), 0, h / 2, d / 2, L); s.scale.y = (h - 2 * rand) / (w - 2 * rand); auftrag(g, r, s); if (ohne) { const q = dreher(zyl(w / 2 - 4, w / 2 - 4, d - .8, mat.dunkel(), 0, 0, 0, 48)); q.position.set(0, h / 2, -.4); q.scale.z = h / w; g.add(q); } if (o.Licht === 'Leuchtrand') { const t = mesh(new T.TorusGeometry(w / 2 + .3, .9, 8, 72), mat.led(), 0, h / 2, -d / 2 + .9); t.scale.y = h / w; t.castShadow = false; auftrag(g, t, randschein(w * .8, h * .8, -d / 2 + 1.3, U?.frei)); } },
    spiegel(g, w, h, d, m, o, L, U) {   // ohne Rahmen: dünnes Glas bis zum Rand, die Halterung liegt unsichtbar dahinter
      const ohne = o.Rahmen === 'Ohne', R = ohne ? mat.kante() : m.Rahmen; if (ohne) g.add(box(w * .7, h * .7, d - .8, mat.dunkel(), 0, h * .15, -.4, 0));
      if (o.Ecken !== 'Eckig') { const r = o.Ecken === 'Rund' ? [w * .16, w * .16] : o.Ecken === 'Oval' ? [Math.min(w, h) / 2, Math.min(w, h) / 2] : [w / 2, 1], f = (b, t, q, z) => { const e = mesh(kastenUV(new T.ExtrudeGeometry(rundform(w + b, h + b, r.map(v => v + b / 2)), {depth: t, bevelEnabled: false, curveSegments: 24})), q, 0, h / 2, z); g.add(e); return e; }; f(0, ohne ? .6 : d - .3, R, ohne ? d / 2 - 1.1 : -d / 2); const e = ohne ? .3 : 2.4; g.add(spiegel(new T.ShapeGeometry(rundform(w - e, h - e, r.map(v => Math.max(.5, v - e / 2))), 24), 0, h / 2, d / 2, L)); if (o.Licht === 'Leuchtrand') { f(ohne ? -4 : 2, .8, mat.led(), -d / 2 + .1).castShadow = false; auftrag(g, randschein(w, h, -d / 2 + 1.3, U?.frei)); } return; }
      auftrag(g, ohne ? box(w, h, .6, R, 0, 0, d / 2 - .8, .1) : box(w, h, d - .4, R, 0, 0, -.2, .3), spiegel(new T.PlaneGeometry(w - (ohne ? .3 : 3), h - (ohne ? .3 : 3)), 0, h / 2, d / 2, L)); if (o.Licht === 'Leuchtrand') { const b = ohne ? -4 : 2, l = box(w + b, h + b, .8, mat.led(), 0, -b / 2, -d / 2 + .5, .3); l.castShadow = false; auftrag(g, l, randschein(w, h, -d / 2 + 1.3, U?.frei)); } },
    spiegelschrank(g, w, h, d, m, o, L) { const ohne = o.Rahmen === 'Ohne', e = ohne ? .5 : 1, n = {Eine: 1, Drei: 3}[o.Türen] || 2, b = w / n; auftrag(g, box(w, h, d - 1.4, m.Korpus, 0, 0, -.7, .3), box(w * .6, 1.6, 5, mat.led(), 0, h, d / 2 - 5, .5)); for (let i = 0; i < n; i++) auftrag(g, box(b - (ohne ? .3 : .5), h - (ohne ? 0 : .4), 1.2, ohne ? mat.kante() : m.Korpus, (i + .5) * b - w / 2, ohne ? 0 : .2, d / 2 - (ohne ? 1.1 : .8), .1), spiegel(new T.PlaneGeometry(b - e, h - (ohne ? .2 : 1)), (i + .5) * b - w / 2, h / 2, d / 2, L)); },
    wandregal(g, w, h, d, m) { auftrag(g, box(w, h, d, m.Holz, 0, 0, 0, .4)); },
    handtuchheizung(g, w, h, d, m, o) { const z = -d / 2 + 5; for (const x of [-1, 1]) auftrag(g, stab([x * (w / 2 - 1.5), 0, z], [x * (w / 2 - 1.5), h, z], 1.7, m.Metall), stab([x * (w / 2 - 1.5), h - 12, z], [x * (w / 2 - 1.5), h - 12, -d / 2], .9, m.Metall), stab([x * (w / 2 - 1.5), 12, z], [x * (w / 2 - 1.5), 12, -d / 2], .9, m.Metall)); const n = Math.round(h / 6); for (let i = 1; i < n; i++) if (i % 7) g.add(stab([-w / 2 + 1.5, i * h / n, z + 1], [w / 2 - 1.5, i * h / n, z + 1], 1.1, m.Metall)); if (o.Handtuch !== 'Ohne') auftrag(g, handtuch(w - 12, Math.min(48, h * .45), m.Handtuch, 0, h * .74, z + 1.4)); },
    heizkoerper(g, w, h, d) { const m = merk('hk', () => new T.MeshStandardMaterial({color: '#efeee9', roughness: .4})), n = Math.max(3, Math.round(w / 4.5)); auftrag(g, box(w, h, d * .5, m, 0, 0, -d * .12, 1)); for (let i = 0; i < n; i++) auftrag(g, box(w / n * .62, h - 8, 2, m, (i + .5) * w / n - w / 2, 4, d * .16, .9)); auftrag(g, zyl(2.2, 2.2, 6, mat.MAT('weiss'), w / 2 + 3, h - 8, 0)); },
    heizflach(g, w, h, d, m, o) { auftrag(g, box(w, h, 2, m.Farbe, 0, 0, d / 2 - 1.2, .6), box(w - 6, h - 8, d - 3, mat.MAT('grau'), 0, 4, -1, .3)); if (o.Front === 'Senkrechte Rillen') { const n = Math.round(w / 5); for (let i = 0; i < n; i++) g.add(box(w / n - 1.6, h - 3, 1.6, m.Farbe, (i + .5) * w / n - w / 2, 1.5, d / 2 - .2, .7)); } },
    haltegriff(g, w, h, d, m) { const z = d / 2 - 1.7; auftrag(g, stab([-w / 2 + 3, h / 2, z], [w / 2 - 3, h / 2, z], 1.6, m.Metall)); for (const x of [-1, 1]) { const r = dreher(zyl(3.6, 3.6, 1, m.Metall, 0, 0, 0, 32)); r.position.set(x * (w / 2 - 3), h / 2, -d / 2 + .5); auftrag(g, r, stab([x * (w / 2 - 3), h / 2, -d / 2], [x * (w / 2 - 3), h / 2, z], 1.6, m.Metall), kugel(1.6, m.Metall, x * (w / 2 - 3), h / 2, z)); } },
    klappgriff(g, w, h, d, m) { auftrag(g, box(w, h, 1.6, m.Metall, 0, 0, -d / 2 + .8, .6), rohr([[0, h - 3, -d / 2 + 1], [0, h - 3, d / 2 - 8], [0, h - 7, d / 2 - 2], [0, h - 12, d / 2 - 8], [0, 4, -d / 2 + 14], [0, 4, -d / 2 + 1]], 1.6, m.Metall)); },
    handtuchring(g, w, h, d, m) { const r = w * .36, t = mesh(new T.TorusGeometry(r, .6, 10, 48), m.Metall, 0, h - r - 2, d / 2 - 2.6), k = dreher(zyl(2.4, 2.4, 1.2, m.Metall, 0, 0, 0, 28)); k.position.set(0, h - 2, -d / 2 + .6); auftrag(g, k, stab([0, h - 2, -d / 2], [0, h - 2, d / 2 - 2.6], .8, m.Metall), t, handtuch(w * .5, h - r * 2 - 2, m.Handtuch, 0, h - 2 * r - 2, d / 2 - 2.6)); },
    paneel(g, w, h, d, m) { g.add(box(w, h, 1, mat.dunkel(), 0, 0, -d / 2 + .5, 0)); const n = Math.max(2, Math.round(w / 4)), b = w / n, q = new T.InstancedMesh(kastenUV(new T.BoxGeometry(b * .68, h, d - 1), 1), m.Holz, n), M = new T.Matrix4(); for (let i = 0; i < n; i++) q.setMatrixAt(i, M.makeTranslation((i + .5) * b - w / 2, h / 2, .5)); q.castShadow = q.receiveShadow = true; q.computeBoundingSphere(); g.add(q); },
    uhr(g, w, h, d, m) { const a = dreher(zyl(w / 2, w / 2, d - 1, m.Rahmen, 0, 0, 0, 60)), b = dreher(zyl(w / 2 - 1, w / 2 - 1, .4, mat.MAT('weiss'), 0, 0, 0, 60)), y = h / 2, z = d / 2 - .3; a.position.set(0, y, -.5); b.position.set(0, y, d / 2 - .9); auftrag(g, a, b, stab([0, y, z], [-w * .17, y + w * .12, z], .45, mat.dunkel()), stab([0, y, z], [w * .24, y + w * .22, z], .32, mat.dunkel()), kugel(.8, m.Rahmen, 0, y, z)); for (let i = 0; i < 12; i++) { const c = Math.cos(i * PI / 6), s = Math.sin(i * PI / 6); g.add(stab([c * w * .39, y + s * w * .39, z - .3], [c * w * .44, y + s * w * .44, z - .3], .25, mat.dunkel())); } },
    kosmetik(g, w, h, d, m, o, L) { const r = w / 2 - .5, z = d / 2 - 1.5, q = dreher(zyl(r, r, 1.4, m.Metall, 0, 0, 0, 48)), k = dreher(zyl(3, 3, 1.2, m.Metall, 0, 0, 0, 28)); q.position.set(0, h - r - .5, z); k.position.set(0, h * .3, -d / 2 + .6); auftrag(g, q, k, stab([0, h * .3, -d / 2], [w * .3, h * .3, 0], .7, m.Metall), stab([w * .3, h * .3, 0], [0, h * .3, z], .7, m.Metall), stab([0, h * .28, z], [0, h * .4, z], .7, m.Metall), spiegel(new T.CircleGeometry(r - .7, 48), 0, h - r - .5, d / 2 - .7, true)); },
    stange(g, w, h, d, m) { const y = h - 1.5; auftrag(g, stab([-w / 2, y, d / 2 - 2], [w / 2, y, d / 2 - 2], .9, m.Metall), stab([-w / 2 + 1, y, -d / 2], [-w / 2 + 1, y, d / 2 - 2], .9, m.Metall), stab([w / 2 - 1, y, -d / 2], [w / 2 - 1, y, d / 2 - 2], .9, m.Metall), handtuch(w * .62, h - 6, m.Handtuch, w * .05, y, d / 2 - 2)); },
    haken(g, w, h, d, m) { auftrag(g, box(w, h, 1.8, m.Holz, 0, 0, -d / 2 + .9, .5)); const n = Math.max(2, Math.round(w / 14)); for (let i = 0; i < n; i++) auftrag(g, knopf(m.Haken, (i + .5) * w / n - w / 2, h / 2, -d / 2 + 1.8), kugel(1.7, m.Haken, (i + .5) * w / n - w / 2, h / 2, -d / 2 + 4.8)); },
    bild(g, w, h, d, m, o) { auftrag(g, box(w, h, d - .3, m.Rahmen, 0, 0, -.1, .2), mesh(new T.PlaneGeometry(w - 3, h - 3), kunst(o.Motiv || 'Hügel'), 0, h / 2, d / 2)); },
    dekorstreifen(g, w, h, d, m, o) { auftrag(g, mesh(kastenUV(new T.BoxGeometry(w, h, d).translate(w / 2, h / 2, 0)), flaeche({Nebelblau: 'blau10', Salbei: 'salbei10', Terrazzo: 'terrazzo'}[o.Muster] || 'mosaik', 'hell'), -w / 2, 0, 0)); },
    spotleiste(g, w, h, d, m) { const n = Math.max(2, Math.round(w / 20)); auftrag(g, zyl(4.5, 4.5, 2.4, m.Metall, 0, h - 2.4, 0), stab([-w / 2, h - 5, 0], [w / 2, h - 5, 0], .7, m.Metall)); for (let i = 0; i < n; i++) { const x = (i + .5) * w / n - w / 2; auftrag(g, stab([x, h - 5, 0], [x, h - 8, 1], .6, m.Metall), zyl(2.4, 2.4, 3.5, m.Metall, x, h - 10, 1, 20), zyl(2.7, 2.7, h - 10, mat.licht(), x, 0, 1, 20)); } g.children.forEach(c => c.castShadow = false); },
    pendel(g, w, h, d, m, o) { const r = w / 2; auftrag(g, zyl(5, 5, 2, m.Schirm, 0, h - 2, 0), stab([0, r, 0], [0, h - 2, 0], .3, mat.dunkel())); if (o.Form === 'Zylinder' || o.Form === 'Geflecht') { const H = w * (o.Form === 'Zylinder' ? 1.1 : .8), q = m.Schirm.clone(); q.side = T.DoubleSide; const s = o.Form === 'Zylinder' ? form([{y: 0, w: w * .7, d: d * .7}, {y: H, w: w * .7, d: d * .7}], q) : null; if (s) { s.castShadow = false; auftrag(g, s, zyl(w * .35, w * .35, .8, m.Schirm, 0, H, 0)); } else for (let i = 0; i < 11; i++) { const t = i / 10, R = r * (.35 + .65 * Math.sin(.35 + t * 2.5)), k = mesh(new T.TorusGeometry(R, .55, 6, 40), m.Schirm, 0, t * H, 0); k.rotation.x = PI / 2; k.castShadow = false; g.add(k); } auftrag(g, kugel(r * .34, mat.licht(), 0, H * .45, 0), stab([0, H * .5, 0], [0, h - 2, 0], .3, mat.dunkel())); }
      else if (o.Form === 'Glocke') { const s = form([{y: 0, w, d}, {y: r * .7, w: w * .8, d: d * .8}, {y: r * 1.25, w: w * .25, d: d * .25}], m.Schirm); s.material = m.Schirm.clone(); s.material.side = T.DoubleSide; s.castShadow = false; auftrag(g, s, kugel(r * .38, mat.licht(), 0, r * .35, 0)); } else { const k = kugel(r, mat.licht(), 0, r, 0); k.castShadow = false; auftrag(g, k, zyl(3, 4, 5, m.Schirm, 0, w - 2, 0)); } },
    deckenlampe(g, w, h, d, m, o) { if (o.Form === 'Eckig') { const a = box(w, h - 1, d, m.Rand, 0, 1, 0, .5), b = box(w - 3, 1, d - 3, mat.licht(), 0, .2, 0, .3); a.castShadow = b.castShadow = false; g.add(a, b); return; } const a = zyl(w / 2, w / 2, h - 1, m.Rand, 0, 1, 0, 60), b = zyl(w / 2 - 1.4, w / 2 - 1.4, 1, mat.licht(), 0, .2, 0, 60); a.castShadow = b.castShadow = false; a.scale.z = b.scale.z = d / w; auftrag(g, a, b); },
    spots(g, w, h, d, m) { for (const x of [-1, 1]) for (const z of [-1, 1]) { const a = zyl(4.5, 4.5, 1, m.Rand, x * (w / 2 - 5), h - 1, z * (d / 2 - 5)), b = zyl(3.2, 3.2, .6, mat.licht(), x * (w / 2 - 5), h - 1.5, z * (d / 2 - 5)); a.castShadow = b.castShadow = false; g.add(a, b); } },
    ledleiste(g, w, h, d, m, o) { const auf = o.Richtung !== 'Nach unten', ab = o.Richtung !== 'Nach oben', z = -d / 2 + 1.2; auftrag(g, box(w, h, d, m.Profil, 0, 0, 0, .2)); for (const [an, v] of [[auf, 1], [ab, -1]]) if (an) { const l = box(w - 1, .5, d * .6, mat.led(), 0, v > 0 ? h : -.4, 0, 0), s = schein('led', 'band', w + 16, 34, 0, v > 0 ? h + 17 : -17, z); l.castShadow = false; if (s && v < 0) s.rotation.z = PI; auftrag(g, l, s); } },
    wandlampe(g, w, h, d, m, o) {
      auftrag(g, schein('lam', 'rund', 90, 90, 0, h * .6, -d / 2 + 1.3));
      if (o.Form === 'Stab' || o.Form === 'Doppelt') { const z = d / 2 - w * .32, r = w * .3, p = dreher(zyl(w / 2, w / 2, 1.4, m.Metall, 0, h / 2, -d / 2 + .7)); auftrag(g, p, stab([0, h / 2, -d / 2], [0, h / 2, z], 1, m.Metall), zyl(r + .6, r + .6, 4, m.Metall, 0, h / 2 - 2, z)); for (const v of o.Form === 'Stab' ? [0] : [-1, 1]) auftrag(g, v ? zyl(r, r, h * .38, mat.licht(), 0, v < 0 ? h * .08 : h * .54, z) : zyl(r, r, h, mat.licht(), 0, 0, z)); g.children.forEach(c => c.castShadow = false); return; }
      auftrag(g, dreher(zyl(4.5, 4.5, 1.6, m.Metall, 0, h * .3, -d / 2 + .8)), rohr([[0, h * .34, -d / 2 + 1], [0, h * .34, d / 2 - w / 2], [0, h * .42, d / 2 - w / 2]], .8, m.Metall), kugel(w / 2, mat.licht(), 0, h - w / 2, d / 2 - w / 2), zyl(3, 3, 3, m.Metall, 0, h * .4, d / 2 - w / 2)); g.children.forEach(c => c.castShadow = false); },
    spiegellampe(g, w, h, d, m) { const z = d / 2 - 2; auftrag(g, box(9, h, 1.6, m.Metall, 0, 0, -d / 2 + .8, .3), stab([0, h / 2, -d / 2], [0, h / 2, z], .8, m.Metall), box(w, 2.4, 3, m.Metall, 0, h / 2, z, .4), box(w - 1, 1, 2.4, mat.licht(), 0, h / 2 - 1, z, .2), schein('lam', 'rund', w + 40, 60, 0, -8, -d / 2 + 1.3)); g.children.forEach(c => c.castShadow = false); },
    updown(g, w, h, d, m) { const z = 1; auftrag(g, dreher(zyl(3, 3, 1, m.Metall, 0, h / 2, -d / 2 + .5)), zyl(w / 2, w / 2, h - 1, m.Metall, 0, .5, z), zyl(w / 2 - .8, w / 2 - .8, .6, mat.licht(), 0, 0, z), zyl(w / 2 - .8, w / 2 - .8, .6, mat.licht(), 0, h - .6, z)); for (const v of [1, -1]) { const s = schein('lam', 'band', 46, 46, 0, v > 0 ? h + 22 : -22, -d / 2 + 1.2); if (s && v < 0) s.rotation.z = PI; auftrag(g, s); } g.children.forEach(c => c.castShadow = false); },
    laterne(g, w, h, d, m) { const R = m.Rahmen, H = h - 7; for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(box(1.1, H, 1.1, R, x * (w / 2 - .6), 0, z * (d / 2 - .6), .1)); auftrag(g, box(w, 1.2, d, R, 0, 0, 0, .1), box(w, 1.2, d, R, 0, H - 1.2, 0, .1), form([{y: H, w: w * .8, d: d * .8, h: 9, v: 9}, {y: H + 3, w: w * .35, d: d * .35, h: 9, v: 9}], R, 1, 1), zyl(3, 3, 11, mat.MAT('weiss'), 0, 1.2, 0), form([{y: 12.4, w: .8, d: .8}, {y: 13.6, w: 1.5, d: 1.5}, {y: 16.4, w: .2, d: .2}], mat.licht(), 1, 1)); const t = mesh(new T.TorusGeometry(3, .4, 8, 30), R, 0, h - 3.4, 0); auftrag(g, t); for (const x of [-1, 1]) g.add(box(.3, H - 2.4, d - 2, mat.glas(), x * (w / 2 - .6), 1.2, 0, 0)); },
    ampel(g, w, h, d, m) { const r = w * .3, y = h * .32; auftrag(g, form([{y, w: r * .9, d: r * .9}, {y: y + 5, w: r * 1.7, d: r * 1.7}, {y: y + 14, w: r * 2, d: r * 2}, {y: y + 14, w: r * 1.75, d: r * 1.75}, {y: y + 12, w: r * 1.75, d: r * 1.75}], m.Topf, 1, 1), zyl(1.6, 1.6, 1, m.Topf, 0, h - 1, 0)); for (let i = 0; i < 3; i++) { const a = i * 2.094; g.add(stab([Math.cos(a) * r, y + 13, Math.sin(a) * r], [0, h - 1, 0], .25, mat.STOFF('jute'))); } strauch(g, y + 12, h * .2, w * .4, 9, w * .16, 3);
      const q = zufall(11), f = new T.CircleGeometry(1, 10).scale(1.5, 2.2, 1), n = 13, je = 11, I = new T.InstancedMesh(f, mat.blatt(0), n * je), M = new T.Matrix4(), e = new T.Euler(), Q = new T.Quaternion(), E = new T.Vector3(1, 1, 1); let c = 0; for (let i = 0; i < n; i++) { const a = i * 2.4, l = (y + 12) * (.45 + q() * .5); for (let j = 0; j < je; j++) { const t = j / je, R = r + 2 + Math.sin(t * 3) * 2; e.set(q() * .9 - .4, a + q() * 2, q() * 1.6 - .8); I.setMatrixAt(c++, M.compose(new T.Vector3(Math.cos(a) * R + q() * 2, y + 13 - t * l, Math.sin(a) * R + q() * 2), Q.setFromEuler(e), E)); } } I.castShadow = true; I.computeBoundingSphere(); g.add(I); },
    kerzen(g, w, h, d, m) { for (const [x, z, r, H] of [[-.28, 0, .17, .92], [.05, .16, .15, .62], [.32, -.1, .15, .4]]) auftrag(g, zyl(w * r, w * r, h * H - 2, m.Kerzen, x * w, 0, z * d), stab([x * w, h * H - 2, z * d], [x * w, h * H - 1.2, z * d], .15, mat.dunkel()), form([{y: h * H - 1.4, w: .5, d: .5, x: x * w, z: z * d}, {y: h * H - .6, w: 1.1, d: 1.1, x: x * w, z: z * d}, {y: h * H + 1.2, w: .1, d: .1, x: x * w, z: z * d}], mat.licht(), 1, 1)); },
    becher(g, w, h, d, m) { const H = h * .5; auftrag(g, form([{y: 0, w: w * .8, d: d * .8}, {y: H, w: w * .92, d: d * .92}, {y: H, w: w * .76, d: d * .76}, {y: 1, w: w * .66, d: d * .66}], m.Becher, 0, 1)); for (const [v, f] of [[-1, 'salbei'], [1, 'natur']]) auftrag(g, stab([0, 1, 0], [v * w * .34, h - 2, v], .4, mat.MAT(f)), box(1.2, 2.6, 1.4, mat.MAT('weiss'), v * w * .36, h - 3, v, .3)); },
    waage(g, w, h, d, m) { auftrag(g, box(w, h - .6, d, m.Farbe, 0, .6, 0, .8), box(w * .3, .2, d * .13, mat.MAT('grau'), 0, h, -d * .3, .05)); },
    pflanze(g, w, h, d, m) { const th = h * .27, r = Math.min(w, d) * .3; auftrag(g, form([{y: 0, w: r * 1.5, d: r * 1.5}, {y: th * .3, w: r * 1.85, d: r * 1.85}, {y: th, w: r * 2, d: r * 2}, {y: th, w: r * 1.8, d: r * 1.8}, {y: th - 3, w: r * 1.8, d: r * 1.8}], m.Topf, 0, 1), zyl(r * .9, r * .9, .6, mat.MAT('nuss'), 0, th - 3.4, 0)); strauch(g, th - 3, (h - th) * 1.05, w * .62, 15, w * .24, 5); },
    olivenbaum(g, w, h, d, m) {
      const q = zufall(17), r = w * .24, th = h * .23, kr = h * .74, R = Math.min(w, d) / 2, holz = merk('olst', () => new T.MeshStandardMaterial({color: '#8d8069', roughness: .9}));
      auftrag(g, form([{y: 0, w: r * 1.5, d: r * 1.5}, {y: th * .5, w: r * 1.95, d: r * 1.95}, {y: th - 3, w: r * 2, d: r * 2}, {y: th - 3, w: r * 2.14, d: r * 2.14}, {y: th, w: r * 2.14, d: r * 2.14}, {y: th, w: r * 1.8, d: r * 1.8}, {y: th - 4, w: r * 1.8, d: r * 1.8}], m.Topf, 0, 1), zyl(r * .9, r * .9, .6, mat.MAT('nuss'), 0, th - 4, 0), rohr([[0, th - 4, 0], [1.2, h * .38, .6], [-.6, h * .5, 0], [0, h * .62, .4]], 1.3, holz));
      const n = 42, je = 17, blatt = new T.CircleGeometry(1, 8).scale(.75, 3.2, 1), M = new T.Matrix4(), e = new T.Euler(), Q = new T.Quaternion(), eins = new T.Vector3(1, 1, 1), I = [0, 1].map(i => { const f = new T.InstancedMesh(blatt, merk('ol' + i, () => new T.MeshStandardMaterial({color: ['#8a9a76', '#66774f'][i], roughness: .65, side: T.DoubleSide})), n * je); f.count = 0; f.castShadow = f.receiveShadow = true; return f; });
      for (let i = 0; i < n; i++) { const a = i * 2.4, v = 1 - 2 * (i + .5) / n, s = Math.sqrt(1 - v * v) * (.75 + q() * .25), p = [Math.cos(a) * s * R * .95, kr + v * h * .235, Math.sin(a) * s * R * .95], b = [0, h * (.52 + q() * .12), 0]; g.add(stab(b, p, .3, holz));
        for (let j = 0; j < je; j++) { const t = .35 + .68 * j / je, f = I[(i + j) % 2]; e.set(q() * 6.3, q() * 6.3, q() * 6.3); f.setMatrixAt(f.count++, M.compose(new T.Vector3(b[0] + (p[0] - b[0]) * t + (q() - .5) * 6, b[1] + (p[1] - b[1]) * t + (q() - .5) * 6, b[2] + (p[2] - b[2]) * t + (q() - .5) * 6), Q.setFromEuler(e), eins)); } }
      I.forEach(f => { f.computeBoundingSphere(); g.add(f); });
    },
    pflanzeklein(g, w, h, d, m) { const r = w * .3, th = h * .4; auftrag(g, form([{y: 0, w: r * 1.6, d: r * 1.6}, {y: th, w: r * 2, d: r * 2}, {y: th, w: r * 1.75, d: r * 1.75}, {y: th - 1.4, w: r * 1.75, d: r * 1.75}], m.Topf, 1, 1)); strauch(g, th - 1, h * .72, w * .65, 13, w * .22, 9); },
    vase(g, w, h, d, m, o) {
      if (o.Zweige === 'Eukalyptus') { const v = h * .48, r = w * .3, q = zufall(4), f = new T.CircleGeometry(1.9, 10); auftrag(g, form([{y: 0, w: r * 1.7, d: r * 1.7}, {y: v * .7, w: r * 2, d: r * 2}, {y: v * .86, w: r * .9, d: r * .9}, {y: v, w: r, d: r}, {y: v - 2, w: r * .7, d: r * .7}], m.Vase, 1, 1)); for (let i = 0; i < 6; i++) { const a = i * 1.05 + q() * .4, R = w * (.25 + q() * .35), e = [Math.cos(a) * R, h * (.78 + q() * .22), Math.sin(a) * R]; g.add(stab([0, v - 2, 0], e, .14, mat.MAT('nuss'))); for (let j = 0; j < 9; j++) { const t = .25 + j * .09, b = mesh(f, mat.blatt(2 - (i + j) % 2 * 2), e[0] * t + (q() - .5) * 3.4, v - 2 + (e[1] - v + 2) * t, e[2] * t + (q() - .5) * 3.4); b.rotation.set(q() * 2 - 1.6, q() * 6, 0); g.add(b); } } return; }
      const v = h * .45, r = w * .38; auftrag(g, form([{y: 0, w: r * 1.2, d: r * 1.2}, {y: v * .35, w: r * 2, d: r * 2}, {y: v * .75, w: r * .9, d: r * .9}, {y: v, w: r * 1.05, d: r * 1.05}, {y: v - 2, w: r * .8, d: r * .8}], m.Vase, 1, 1)); const q = zufall(3), z = mat.MAT('natur'), b = mat.STOFF('leinen'); for (let i = 0; i < 6; i++) { const a = i * 1.05, k = w * .3 * (.5 + q() * .5), e = [Math.cos(a) * k, h * (.82 + q() * .18), Math.sin(a) * k]; g.add(stab([0, v - 3, 0], e, .16, z)); for (let j = 0; j < 5; j++) { const t = .5 + j * .125; g.add(kugel(.9, b, e[0] * t, v - 3 + (e[1] - v + 3) * t, e[2] * t)); } } },
    seife(g, w, h, d, m) { const x = -w * .2; auftrag(g, zyl(3, 3, h * .65, m.Flasche, x, 0, 0), zyl(1, 1, h * .2, mat.dunkel(), x, h * .65, 0, 16), box(1.4, 1, 5, mat.dunkel(), x, h * .84, 1.6, .3), box(8, 1.2, 6, mat.keramik(), w * .25, 0, 0, .5), box(5.6, 2, 3.8, mat.MAT('sand'), w * .25, 1.2, 0, .9)); },
    flaschen(g, w, h, d, m) { const n = Math.max(2, Math.round(w / 7)), q = zufall(11), f = [m.Flaschen, mat.MAT('weiss'), mat.MAT('sand')]; for (let i = 0; i < n; i++) { const r = Math.min(2.9, w / n / 2 - .3, d / 2), H = h * (.62 + q() * .3), x = (i + .5) * w / n - w / 2; auftrag(g, zyl(r, r, H, f[i % 3], x, 0, 0, 24), zyl(r * .55, r * .6, h * .08, mat.dunkel(), x, H, 0, 20)); } },
    koerbchen(g, w, h, d, m) { auftrag(g, form([{y: 0, w: w * .86, d: d * .86, h: 5, v: 5}, {y: h * .6, w, d, h: 5, v: 5}, {y: h * .6, w: w - 1.6, d: d - 1.6, h: 5, v: 5}, {y: 2, w: w * .8, d: d * .8, h: 5, v: 5}], m.Korb, 0, 1), zyl(2.2, 2.2, h * .8, mat.MAT('weiss'), -w * .22, 1.5, 0, 20), zyl(2.6, 2.6, h * .7, mat.MAT('salbei'), w * .04, 1.5, -d * .1, 20), zyl(1.8, 1.8, h * .95, mat.MAT('sand'), w * .25, 1.5, d * .08, 20)); },
    handtuecher(g, w, h, d, m) { const n = Math.max(1, Math.round(h / 6)); for (let i = 0; i < n; i++) auftrag(g, box(w - i % 2, h / n - .2, d - i % 2, m.Stoff, 0, i * h / n, 0, 2.6)); },
    teppich(g, w, h, d, m, o) { if (o.Form === 'Rund') { const q = form([{y: 0, w, d}, {y: h, w: w - .6, d: d - .6}], m.Stoff, 1); auftrag(g, q); for (let i = 1; i < 5; i++) if (o.Muster !== 'Uni') { const t = mesh(new T.TorusGeometry(w / 2 * i / 5, .7, 6, 60), o.Muster === 'Streifen' ? mat.STOFF('graphit') : m.Stoff, 0, h - .2, 0); t.rotation.x = PI / 2; t.scale.y = d / w; t.scale.z = .5; g.add(t); } return; } auftrag(g, box(w, h, d, m.Stoff, 0, 0, 0, .7)); if (o.Muster === 'Streifen') for (let i = 1; i < 8; i++) auftrag(g, box(1.6, .3, d - 1, m.Stoff.name === 'swolke' ? mat.STOFF('graphit') : mat.STOFF('wolke'), i * w / 8 - w / 2, h - .15, 0, .1)); if (o.Muster === 'Waffel') { const n = Math.round(w / 4), k = Math.round(d / 4), q = new T.InstancedMesh(new T.BoxGeometry(2.7, .7, 2.7), m.Stoff, n * k), M = new T.Matrix4(); for (let i = 0; i < n * k; i++) q.setMatrixAt(i, M.makeTranslation((i % n + .5) * w / n - w / 2, h + .2, ((i / n | 0) + .5) * d / k - d / 2)); q.receiveShadow = true; q.computeBoundingSphere(); g.add(q); } },
    trennwand(g, w, h, d, m) { auftrag(g, box(w, h, d, m.Farbe, 0, 0, 0, .3)); },
    ablage(g, w, h, d, m) { auftrag(g, box(w, h - 2.5, d, m.Wand, 0, 0, 0, .2), box(w, 2.5, d + 1, m.Ablage, 0, h - 2.5, .5, .3)); },
    nische(g, w, h, d, m, o) { if (o.Licht === 'LED') { const l = box(w - 4, .8, 1, mat.led(), 0, h - 2.4, -d / 2 + 1.2, 0), s = mesh(new T.PlaneGeometry(w - 3.4, h - 3.4), merk('ndl', () => { const c = document.createElement('canvas'); c.width = 4; c.height = 64; const q = c.getContext('2d'), v = q.createLinearGradient(0, 0, 0, 64); v.addColorStop(0, 'rgba(255,255,255,.9)'); v.addColorStop(1, 'rgba(255,255,255,.18)'); q.fillStyle = v; q.fillRect(0, 0, 4, 64); return new T.MeshBasicMaterial({map: new T.CanvasTexture(c), transparent: true, depthWrite: false}); }), 0, h / 2, -d / 2 + 1); l.castShadow = s.castShadow = false; g.add(l); if (!zu) g.add(s); } auftrag(g, box(w, h, .6, m.Innen, 0, 0, -d / 2 + .3, 0), box(w, 1.6, d, m.Innen, 0, 0, 0, .1), box(w, 1.6, d, m.Innen, 0, h - 1.6, 0, .1), box(1.6, h, d, m.Innen, -w / 2 + .8, 0, 0, .1), box(1.6, h, d, m.Innen, w / 2 - .8, 0, 0, .1), box(w - 3.2, h - 3.2, .3, merk('nd', () => new T.MeshStandardMaterial({color: '#6b5b49', roughness: .9})), 0, 1.6, -d / 2 + .8, 0), rein ? null : [zyl(3, 3, Math.min(16, h * .6), mat.MAT('weiss'), -w * .2, 1.6, .2), zyl(2.6, 2.6, Math.min(12, h * .5), mat.MAT('salbei'), -w * .05, 1.6, .2)]); },
    block(g, w, h, d, m) { auftrag(g, box(w, h, d, m.Farbe, 0, 0, 0, .4)); },
  };

  function moebel(it, leicht, umfeld) {
    const def = it.b ? {...KATALOG[it.t], w: it.b.w, h: it.b.h, d: it.b.d} : KATALOG[it.t], g = new T.Group(), m = {}, o = {}; rein = !!umfeld?.clean; zu = !!it.zu; eigenLicht = it.li ? `@${it.li.h ?? 100}@${it.li.k ?? ''}` : '';
    const merkF = feste; feste = null; for (const c of def.c || []) m[c.teil] = mat[c.palette](it.c?.[c.teil] ?? c.wert); feste = merkF;
    for (const [k, l] of Object.entries(def.o || {})) o[k] = it.o?.[k] ?? l[0];
    const alt = feste; if (it.f) feste = {um: it.f, da: new Set()}; if (umfeld?.boden && m.Boden) m.Boden = umfeld.boden;
    Modelle.schwebt = !!it.sw; try { B[it.t](g, it.w ?? def.w, it.h ?? def.h, it.d ?? def.d, m, o, leicht, umfeld, it); } finally { feste = alt; Modelle.schwebt = false; }
    if (it.sw) { const y0 = new T.Box3().setFromObject(g).min.y, H = it.h ?? def.h; if (y0 > .5 && y0 < H * .6) { const k = H / (H - y0), i = new T.Group(); i.add(...g.children); i.scale.y = k; i.position.y = -y0 * k; g.add(i); } }
    zu = false; eigenLicht = ''; return g;
  }
  const foto = (() => { const t = new Map(); return (id, u, fertig) => { if (!u) return t.get(id); const q = new T.Texture(), i = new Image(); q.colorSpace = T.SRGBColorSpace; q.anisotropy = 8; i.onload = () => { q.image = i; q.needsUpdate = true; fertig?.(); }; i.src = u; t.set(id, new T.MeshStandardMaterial({map: q, roughness: .7})); }; })();
  const dazu = f => Object.assign(B, f({T, B, schein, dreher, blatt, mat, box, zyl, stab, rohr, kugel, form, auftrag, knopf, schale, mesh, strauch, spiegel, kunst, merk, zufall, foto, sauber: () => rein}));
  return {vergiss, glanzLicht, licht, foto, dazu, ton, festeTeile, festName, FESTPAL, moebel, flaeche, leinwand, mat, box, zyl, stab, mesh, rohr, kastenUV};
})();
