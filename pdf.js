/* Kleines PDF ohne Bibliothek: Seiten aus Linien, Flächen, Text und Bildern. Alles in mm, Nullpunkt oben links.
   Jede Seite wird gemerkt und kann als PDF geschrieben oder als Vorschau auf ein Canvas gemalt werden. */
const Pdf = (() => {
  const N = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
  const F = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];
  const SONDER = {'€': 128, '„': 132, '…': 133, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151}, BREIT = {'€': 556, '„': 400, '“': 400, '…': 1000, '–': 556, '—': 1000, '×': 584, '°': 400, '²': 333, '·': 278, 'ß': 611};
  const breite = (s, g, fett) => { let b = 0; for (const c of String(s)) { const q = c.normalize('NFD').charCodeAt(0) - 32; b += BREIT[c] ?? (fett ? F : N)[q] ?? 556; } return b / 1000 * g * .352778; };   // g in Punkt, Ergebnis in mm
  const rgb = c => [1, 3, 5].map(i => +(parseInt(c.slice(i, i + 2), 16) / 255).toFixed(3)).join(' ');
  const z = v => +v.toFixed(3), P = 72 / 25.4;
  class Pdf {
    constructor(w = 297, h = 210) { this.w = w; this.h = h; this.seiten = []; }
    seite() { this.seiten.push([]); return this; }
    _(o) { this.seiten.at(-1).push(o); return this; }
    /* f = Linienfarbe, b = Strichstärke in mm, strich = Muster in mm, fuell = Füllfarbe, zu = geschlossen */
    linie(pts, o = {}) { return this._({k: 'l', pts, f: '#222222', b: .18, ...o}); }
    kasten(x, y, w, h, o) { return this.linie([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], {zu: 1, ...o}); }
    kreis(x, y, r, o = {}) { return this.linie(Array.from({length: 40}, (_, i) => [x + r * Math.cos(i * Math.PI / 20), y + r * Math.sin(i * Math.PI / 20)]), {zu: 1, ...o}); }
    /* y = Grundlinie, g = Größe in Punkt, an = links | mitte | rechts, dreh = Grad gegen den Uhrzeigersinn */
    text(x, y, s, o = {}) { return this._({k: 't', x, y, s: String(s), g: 9, f: '#222222', an: 'links', dreh: 0, ...o}); }
    bild(url, x, y, w, h) { return this._({k: 'b', url, x, y, w, h}); }
    async vorschau(i, px) {
      const c = document.createElement('canvas'), s = px / this.w; c.width = px; c.height = Math.round(this.h * s); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.scale(s, s); g.lineJoin = 'round';
      for (const o of this.seiten[i]) {
        if (o.k === 'b') { const m = new Image(); m.src = o.url; await m.decode(); g.drawImage(m, o.x, o.y, o.w, o.h); }
        else if (o.k === 'l') { g.beginPath(); o.pts.forEach(p => g.lineTo(...p)); if (o.zu) g.closePath(); if (o.fuell) { g.fillStyle = o.fuell; g.fill(); } if (o.b) { g.strokeStyle = o.f; g.lineWidth = o.b; g.setLineDash(o.strich || []); g.stroke(); } }
        else { const b = breite(o.s, o.g, o.fett); g.save(); g.translate(o.x, o.y); g.rotate(-o.dreh * Math.PI / 180); g.translate(o.an === 'mitte' ? -b / 2 : o.an === 'rechts' ? -b : 0, 0); g.font = `${o.fett ? 700 : 400} 100px Helvetica,Arial,sans-serif`; const q = o.g * .352778 / 100; g.scale(q * (b / q / (g.measureText(o.s).width || 1)), q); g.fillStyle = o.f; g.fillText(o.s, 0, 0); g.restore(); }
      }
      return c;
    }
    datei({titel = '', notiz = ''} = {}) {   // fertige PDF-Datei als Blob
      const teile = [], orte = []; let laenge = 0; const enc = s => { const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i) & 255; return u; };
      const raus = s => { const u = typeof s === 'string' ? enc(s) : s; teile.push(u); laenge += u.length; };
      const ansi = s => [...s].map(c => SONDER[c] ? String.fromCharCode(SONDER[c]) : c.charCodeAt(0) < 256 ? c : '?').join('').replace(/[\\()]/g, '\\$&');
      const obj = (n, kopf, inhalt) => { orte[n] = laenge; raus(`${n} 0 obj\n`); if (inhalt) { raus(kopf.replace('>>', `/Length ${inhalt.length}>>`) + '\nstream\n'); raus(inhalt); raus('\nendstream'); } else raus(kopf); raus('\nendobj\n'); };
      let nr = 6; const bilder = new Map(), seiten = [];
      raus('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');
      for (const s of this.seiten) for (const o of s) if (o.k === 'b' && !bilder.has(o.url)) {
        const u = enc(atob(o.url.split(',')[1])); let i = 2, w = 0, h = 0; while (i < u.length) { if (u[i] !== 255) { i++; continue; } const m = u[i + 1]; if (m >= 192 && m <= 194) { h = u[i + 5] * 256 + u[i + 6]; w = u[i + 7] * 256 + u[i + 8]; break; } i += 2 + u[i + 2] * 256 + u[i + 3]; }
        const n = nr++; bilder.set(o.url, n); obj(n, `<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode>>`, u);
      }
      for (const s of this.seiten) {
        const H = this.h, x = v => z(v * P), y = v => z((H - v) * P); let t = '1 j 1 J\n';
        for (const o of s) {
          if (o.k === 'b') t += `q ${x(o.w)} 0 0 ${x(o.h)} ${x(o.x)} ${y(o.y + o.h)} cm /B${bilder.get(o.url)} Do Q\n`;
          else if (o.k === 'l') { if (o.fuell) t += rgb(o.fuell) + ' rg '; if (o.b) t += `${rgb(o.f)} RG ${x(o.b)} w [${(o.strich || []).map(x).join(' ')}] 0 d `; o.pts.forEach((p, i) => { t += `${x(p[0])} ${y(p[1])} ${i ? 'l' : 'm'} `; }); t += (o.zu ? 'h ' : '') + (o.fuell && o.b ? 'B' : o.fuell ? 'f' : 'S') + '\n'; }
          else { const b = breite(o.s, o.g, o.fett), a = o.dreh * Math.PI / 180, v = o.an === 'mitte' ? b / 2 : o.an === 'rechts' ? b : 0; t += `BT /F${o.fett ? 2 : 1} ${o.g} Tf ${rgb(o.f)} rg ${z(Math.cos(a))} ${z(Math.sin(a))} ${z(-Math.sin(a))} ${z(Math.cos(a))} ${x(o.x - v * Math.cos(a))} ${y(o.y + v * Math.sin(a))} Tm (${ansi(o.s)}) Tj ET\n`; }
        }
        const c = nr++, p = nr++; obj(c, '<<>>', enc(t)); seiten.push(p);
        obj(p, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${z(this.w * P)} ${z(H * P)}]/Contents ${c} 0 R/Resources<</Font<</F1 3 0 R/F2 4 0 R>>/XObject<<${[...bilder.values()].map(n => `/B${n} ${n} 0 R`).join('')}>>>>>>`);
      }
      obj(1, '<</Type/Catalog/Pages 2 0 R/Lang(de)>>'); obj(2, `<</Type/Pages/Count ${seiten.length}/Kids[${seiten.map(n => n + ' 0 R').join(' ')}]>>`);
      for (const [n, f] of [[3, 'Helvetica'], [4, 'Helvetica-Bold']]) obj(n, `<</Type/Font/Subtype/Type1/BaseFont/${f}/Encoding/WinAnsiEncoding>>`);
      obj(5, `<</Title(${ansi(titel)})/Keywords(${ansi(notiz)})>>`);
      const von = laenge; raus(`xref\n0 ${nr}\n0000000000 65535 f \n`); for (let i = 1; i < nr; i++) raus(String(orte[i]).padStart(10, '0') + ' 00000 n \n'); raus(`trailer\n<</Size ${nr}/Root 1 0 R/Info 5 0 R>>\nstartxref\n${von}\n%%EOF`);
      return new Blob(teile, {type: 'application/pdf'});
    }
  }
  Pdf.breite = breite; return Pdf;
})();
