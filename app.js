/* Einrichtungsplaner: Zustand, 3D-Bühne, Bedienung, Speichern. */
const T = THREE, PI = Math.PI, $ = s => document.querySelector(s), kopie = o => JSON.parse(JSON.stringify(o));
const klemm = (v, a, b) => Math.min(Math.max(v, a), Math.max(a, b)), rund = Math.round;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const neueId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const def = it => { const k = KATALOG[it.t]; return it.b ? {...k, n: it.n || k.n, w: it.b.w, d: it.b.d, h: it.b.h, y: 0, ...FOTOART[it.b.art], n: it.n || k.n, d: it.b.d} : it.n ? {...k, n: it.n} : k; }, wert = (it, k) => it[k] ?? def(it)[k] ?? 0;
const euro = n => rund(n).toLocaleString('de-DE') + ' €';

/* ========== Eingaben von außen prüfen (geteilte Codes, gespeicherte Daten) ========== */
const zahl = (v, a, b, sonst) => Number.isFinite(v) ? klemm(v, a, b) : sonst;
const farbwert = (v, sonst) => /^#[0-9a-f]{6}$/i.test(v) ? v : sonst;
/* Teile aus einem Foto: Das Bild liegt vorne drauf. Es bleibt auf dem Gerät und reist nur beim Verschicken mit. */
const FOTOART = {schrank: {n: 'Schrank oder Kommode', d: 45, b: 100, rueck: 1, flaeche: 1}, regal: {n: 'Regal', d: 32, b: 90, rueck: 1, flaeche: 1}, spiegel: {n: 'Spiegel', d: 3, b: 70, y: 115, ort: 'wand'}, bild: {n: 'Bild', d: 3, b: 60, y: 120, ort: 'wand'}, wand: {n: 'Anderes an der Wand', d: 14, b: 60, y: 125, ort: 'wand'}, teppich: {n: 'Teppich', d: 140, b: 200, flach: 1}};
const FO = 'badplaner-fotos', fotos = new Map(), FOTOFORM = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
function fotoRein(id, u) { if (!saubereId(id) || typeof u !== 'string' || u.length > 90000 || !FOTOFORM.test(u)) return false; fotos.set(id, u); Modelle.foto(id, u, () => { neu(); ren.shadowMap.needsUpdate = true; }); return true; }
function fotosSichern() { try { localStorage.setItem(FO, JSON.stringify(Object.fromEntries(fotos))); return true; } catch { return false; } }
function saubererBau(b) { return b && Object.hasOwn(FOTOART, b.art) && saubereId(b.foto) ? {art: b.art, foto: b.foto, w: zahl(b.w, 2, 600, 60), d: zahl(b.d, .5, 400, 40), h: zahl(b.h, .5, 400, 60), c: farbwert(b.c, '#d8cfc2'), ...(b.rund === true && {rund: true}), ...(['Schmal', 'Breit', 'Mit Rand', 'Schattenfuge', 'Ohne'].includes(b.ra) && {ra: b.ra})} : null; }
function saubererEntwurf(d) {
  d = d && typeof d === 'object' ? d : {};
  const fl = (f) => ({fl: Object.hasOwn(FLIESEN, f?.fl) ? f.fl : '', fuge: Object.hasOwn(FUGEN, f?.fuge) ? f.fuge : 'hell'}), wand = {};
  for (const k of 'ABCDEF') { const w = d.wand?.[k], farbe = farbwert(w?.farbe, '#f7f5f0'); wand[k] = {...fl(w), ...(['l', 'r'].includes(w?.an) && {an: w.an}), h: zahl(w?.h, 0, 400, 0), farbe, zonen: (Array.isArray(w?.zonen) ? w.zonen : []).slice(0, 12).filter(z => z && typeof z === 'object').map((z, i) => ({id: 'z' + i, ...fl(z), x: zahl(z.x, 0, 1200, 0), w: zahl(z.w, 5, 1200, 60), y: zahl(z.y, 0, 400, 0), h: zahl(z.h, 5, 400, 60), farbe: farbwert(z.farbe, farbe), ...(/^g\d{1,3}$/.test(z.g) && {g: z.g, ...(z.ga && {ga: 1})})}))}; }
  let roh = Array.isArray(d.teile) ? d.teile : [];
  if (!d.sitzfrei) roh = roh.flatMap(i => {   // früher fest an der Dusche, jetzt ein eigenes Teil zum Verschieben
    if (i?.t !== 'duschefront' || i.o?.Sitz === 'Ohne') return [i]; const a = (+i.rot || 0) * PI / 180, x = (i.o?.Brause === 'Links' ? .2 : -.2) * (i.w || 130), z = KATALOG.klappsitz.d / 2 - (i.d || 90) / 2;
    return [i, {id: i.id + 's', t: 'klappsitz', x: i.x + x * Math.cos(a) + z * Math.sin(a), z: i.z - x * Math.sin(a) + z * Math.cos(a), rot: i.rot, ...(i.aus && {aus: true})}];
  });
  const teile = roh.slice(0, 150).filter(i => i && Object.hasOwn(KATALOG, i.t)).map(i => {
    const k = KATALOG[i.t], n = {id: String(i.id || neueId()).replace(/[^\w-]/g, '').slice(0, 24) || neueId(), t: i.t, x: zahl(i.x, -50, 1500, 50), z: zahl(i.z, -50, 1500, 50), rot: zahl(i.rot, 0, 360, 0) % 360};
    for (const m of ['w', 'd', 'h']) if (Number.isFinite(i[m])) n[m] = klemm(i[m], 1, 600);
    if (i.aus === true) n.aus = true; if (Number.isFinite(i.y)) n.y = klemm(i.y, 0, 400); if (Number.isFinite(i.e)) n.e = klemm(i.e, 0, 1e6);
    if (i.zu === true) n.zu = true; if (i.li && typeof i.li === 'object') { const li = {...(Number.isFinite(i.li.h) && {h: klemm(Math.round(i.li.h), 5, 100)}), ...(Number.isFinite(i.li.k) && {k: klemm(Math.round(i.li.k), 1800, 6500)})}; if (Object.keys(li).length) n.li = li; } if (typeof i.n === 'string' && i.n) n.n = i.n.slice(0, 48); if (i.t === 'eigen') { n.b = saubererBau(i.b); if (!n.b) return null; }
    for (const c of k.c) if (Object.hasOwn(PALETTEN[c.palette], i.c?.[c.teil])) (n.c ||= {})[c.teil] = i.c[c.teil];
    if (Number.isFinite(i.gl) && (i.t === 'duschefront' || i.t === 'dusche')) n.gl = klemm(i.gl, 5, 600);
    if (i.auf && typeof i.auf === 'object' && Number.isFinite(i.auf.h) && i.auf.H > 0) n.auf = {id: String(i.auf.id).replace(/[^\w-]/g, '').slice(0, 24), h: klemm(i.auf.h, 0, 600), H: klemm(i.auf.H, 1, 600)};
    if (i.sw === true) n.sw = true; if (i.f && typeof i.f === 'object') for (const [f, v] of Object.entries(i.f).slice(0, 24)) if (/^(ker|dkl|bl|[mes][a-z]{3,16})$/.test(f) && Object.hasOwn(PALETTEN[Modelle.FESTPAL(f)], v)) (n.f ||= {})[f] = v;
    for (const [o, l] of Object.entries(k.o || {})) if (l.includes(i.o?.[o])) (n.o ||= {})[o] = i.o[o];
    return n;
  }).filter(Boolean);
  const ids = new Set(); for (const t of teile) { while (ids.has(t.id)) t.id = neueId(); ids.add(t.id); }
  const preise = {}; for (const [k, v] of Object.entries(d.preise || {})) if ((Object.hasOwn(FLIESEN, k) || k === 'farbe') && Number.isFinite(v)) preise[k] = klemm(v, 0, 1e5);
  const L = d.licht || {}, licht = {tag: zahl(L.tag, 0, 100, LICHT.tag), lampen: zahl(L.lampen, 0, 100, LICHT.lampen), farbe: zahl(L.farbe, 1800, 6500, LICHT.farbe), led: zahl(L.led, 0, 100, LICHT.led)};
  return flaechenSauber(d, {sitzfrei: true, licht, boden: fl(d.boden), decke: farbwert(d.decke, '#ffffff'), wand, teile, preise, arbeit: zahl(d.arbeit, 0, 1e6, 0), rw: zahl(d.rw, 80, 1200, RAUM.w), rl: zahl(d.rl, 80, 1200, RAUM.l)});
}
function saubererRaum(r) {
  const s = kopie(RAUM); if (!r || typeof r !== 'object') return s;
  s.w = zahl(r.w, 80, 1200, s.w); s.l = zahl(r.l, 80, 1200, s.l); s.h = zahl(r.h, 180, 400, s.h); s.beispiel = r.beispiel !== false; s.kosten = r.kosten === true; s.v = zahl(r.v, 0, 1e6, 0); if (Object.hasOwn(RAUMARTEN, r.art) && r.art !== 'bad') s.art = r.art;
  if (r.schraeg) s.schraeg = {an: r.schraeg.an === true, seite: 'ABCD'.includes(r.schraeg.seite) && r.schraeg.seite?.length === 1 ? r.schraeg.seite : 'D', h: zahl(r.schraeg.h, 50, s.h, Math.min(230, s.h)), ...(r.schraeg.bis > 0 && {bis: zahl(r.schraeg.bis, 20, 1200, 150)}), ...(r.schraeg.beide === true && {beide: true})};
  if (r.ecke) s.ecke = {an: r.ecke.an === true, ort: rund(zahl(r.ecke.ort, 0, 3, 1)), w: zahl(r.ecke.w, 5, s.w - 40, 60), l: zahl(r.ecke.l, 5, s.l - 40, 60)};
  const wd = w => Object.hasOwn(WAND, w) ? w : 'A';
  if (Array.isArray(r.oeffnungen)) s.oeffnungen = r.oeffnungen.slice(0, 12).filter(Boolean).map((o, i) => ({id: 'o' + i, art: ['tuer', 'nische'].includes(o.art) ? o.art : 'fenster', wand: wd(o.wand), x: zahl(o.x, 0, 1200, 20), w: zahl(o.w, 20, 400, 80), h: zahl(o.h, 20, 300, 100), y: zahl(o.y, 0, 300, 0), anschlag: o.anschlag === 'rechts' ? 'rechts' : 'links', innen: o.innen !== false, kasten: zahl(o.kasten, 0, 40, 0), d: zahl(o.d, 2, 60, 15), ...(o.art === 'fenster' && {tief: zahl(o.tief, 2, 40, 16), brett: Object.hasOwn(MAT, o.brett) ? o.brett : 'wand', ueber: zahl(o.ueber, 0, 20, 0)})}));
  if (Array.isArray(r.anschluesse)) s.anschluesse = r.anschluesse.slice(0, 20).filter(Boolean).map((o, i) => ({id: 'a' + i, art: Object.hasOwn(ANSCHLUSS, o.art) ? o.art : 'wasser', wand: wd(o.wand), x: zahl(o.x, 0, 1200, 20), y: zahl(o.y, 0, 300, 50), ...(o.art === 'abfluss' ? {d: zahl(o.d, 0, 1200, 40)} : null), ...(o.ca === true ? {ca: true} : null)}));
  return s;
}

/* ========== Zustand ========== */
const LS = 'badplaner1', ablage = {lies() { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch { return {}; } }, schreib(o) { try { localStorage.setItem(LS, JSON.stringify(o)); return true; } catch { return false; } }};
let R = saubererRaum(), D, eigene = new Map(), offen = 't-nord', gewaehlt = null, tab = 'entwuerfe', filter = -1, suche = '', wandwahl = 'alle';
/* Räume: „haus“ ist das echte Bad mit seinen Vorlagen. Weitere Räume haben eigene Maße und eigene Entwürfe (e.raum). */
const HAUS = 'haus', raeume = new Map(), zuletzt = {}; let hier = HAUS, haus = R;
const raumVon = e => e?.raum || HAUS, raumR = id => id === HAUS ? haus : raeume.get(id)?.r, raumName = id => id === HAUS ? 'Euer Bad' : raeume.get(id)?.name || 'Raum', hierEigene = () => [...eigene.values()].filter(e => raumVon(e) === hier);
const artHier = () => R.art || 'bad', istBad = () => artHier() === 'bad', ort = (bad, sonst) => istBad() ? bad : sonst;
const NEUTRAL = {A: 'Wand hinten', B: 'Wand rechts', C: 'Wand vorne', D: 'Wand links', E: 'Wand an der Ecke, 1', F: 'Wand an der Ecke, 2'}, wandN = k => (R === haus ? WAND : NEUTRAL)[k] || '';
function merkR() { if (hier === HAUS) { haus = R; return; } const e = raeume.get(hier); if (!e) return; if (R.neu) { delete R.neu; e.t = Date.now(); } e.r = R; }
const saubererName = (n, sonst) => String(n || sonst).slice(0, 60), saubereId = i => typeof i === 'string' && /^[\w-]{1,40}$/.test(i);
function neuerEntwurf(name, d, mehr) { const id = neueId(), e = {id, name, d, t: Date.now(), ...(hier !== HAUS && {raum: hier}), ...mehr}; eigene.set(id, e); return e; }
const raumEintrag = e => ({id: e.id, name: saubererName(e.name, 'Raum'), r: saubererRaum(e.r), t: zahl(e.t, 0, 9e15, 0)});
let zeigeAnschluss = false, abend = false, clean = false, leer = false, platz = false, undo = [], redo = [], stand = '', speicherbar = true;
const vorlage = id => VORLAGEN.find(v => v.id === id);
const da = () => D.teile.filter(t => !t.aus);   // ausgeblendete Teile bleiben gespeichert, zählen aber nirgends mit
const kleinkram = it => def(it).ort === 'auf';   // Deko, Flaschen, Seife: verschwindet mit „Clean“
const teil = id => D.teile.find(t => t.id === id);

/* ---------- Raumgeometrie: Wände im Uhrzeigersinn, Normale zeigt nach innen ---------- */
function waende(r = R) {
  const P = [[0, 0], [r.w, 0], [r.w, r.l], [0, r.l]], K = [...'ABCD'], liste = [], e = r.ecke, n = e.an ? klemm(e.ort, 0, 3) : -1;
  const pts = P.map((p, i) => ({p, k: K[i]}));
  if (n >= 0) {
    const [x, z] = P[n], sx = x ? -1 : 1, sz = z ? -1 : 1, a = [x + sx * e.w, z], b = [x, z + sz * e.l], m = [x + sx * e.w, z + sz * e.l];
    const vorherWaagerecht = P[(n + 3) % 4][1] === z;
    pts.splice(n, 1, {p: vorherWaagerecht ? a : b, k: 'E'}, {p: m, k: 'F'}, {p: vorherWaagerecht ? b : a, k: K[n]});
  }
  pts.forEach(({p: a, k}, i) => {
    const b = pts[(i + 1) % pts.length].p, c = pts[(i + 2) % pts.length].p, z = pts[(i + pts.length - 1) % pts.length].p;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / len, dz = (b[1] - a[1]) / len;
    const konvex = (o, p, q) => (p[0] - o[0]) * (q[1] - p[1]) - (p[1] - o[1]) * (q[0] - p[0]) > 0;
    liste.push({k, a, b, len, dx, dz, nx: -dz, nz: dx, rot: (rund(Math.atan2(-dz, dx) * 180 / PI) + 360) % 360, ka: konvex(z, a, b), kb: konvex(a, b, c)});
  });
  return liste;
}
const eckblock = (r = R) => { if (!r.ecke.an) return null; const o = r.ecke.ort, x = o === 1 || o === 2, z = o > 1; return {x0: x ? r.w - r.ecke.w : 0, x1: x ? r.w : r.ecke.w, z0: z ? r.l - r.ecke.l : 0, z1: z ? r.l : r.ecke.l}; };
const flaecheM2 = () => (R.w * R.l - (R.ecke.an ? R.ecke.w * R.ecke.l : 0)) / 1e4;

/* ---------- Wandbelag: Grundfläche der Wand plus frei gesetzte Bereiche, der letzte liegt oben ---------- */

/* ---------- Decke: flach oder schräg, seite = Wand mit der niedrigsten Stelle ---------- */
const dachTiefe = r => 'AC'.includes(r.schraeg.seite) ? r.l : r.w, dachAbstand = (x, z, r) => ({A: z, B: r.w - x, C: r.l - z, D: x})[r.schraeg.seite];
function deckeBei(x, z, r = R) {   // ganz schräg, schräg bis zu einem Abstand und dann gerade (bis), oder von zwei Seiten (beide)
  const q = r.schraeg; if (!q?.an) return r.h; const L = dachTiefe(r); let d = dachAbstand(x, z, r); if (q.beide) d = Math.min(d, L - d);
  const k = d / Math.min(q.bis || 1e9, q.beide ? L / 2 : L); return q.h + (r.h - q.h) * (q.bis || q.beide ? Math.min(1, k) : k);
}
function dachKnicke(r = R) { const q = r.schraeg; if (!q?.an || !q.bis && !q.beide) return []; const L = dachTiefe(r); if (!q.beide) return q.bis < L ? [q.bis] : []; return q.bis && q.bis < L / 2 ? [q.bis, L - q.bis] : [L / 2]; }
function wandKnicke(w, r = R) { const a = r.schraeg?.an ? dachAbstand(...w.a, r) : 0, b = r.schraeg?.an ? dachAbstand(...w.b, r) : 0; return Math.abs(a - b) < 1 ? [] : dachKnicke(r).map(k => (k - a) / (b - a) * w.len).filter(t => t > .5 && t < w.len - .5).sort((x, y) => x - y); }
const wandOben = w => [0, ...wandKnicke(w), w.len].map(t => [t, deckeBei(w.a[0] + w.dx * t, w.a[1] + w.dz * t)]);
function deckeFuer(it) { const h = halb(it); return Math.min(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => deckeBei(klemm(it.x + a * h.x, 0, R.w), klemm(it.z + b * h.z, 0, R.l)))); }

/* ---------- Platz und Abstände der Teile ---------- */
function halb(it) { const a = it.rot * PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), w = wert(it, 'w') / 2, d = wert(it, 'd') / 2; return {x: c * w + s * d, z: s * w + c * d}; }
function hoehe(it) { return def(it).ort === 'decke' ? deckeBei(it.x, it.z) - wert(it, 'h') : wert(it, 'y'); }
function kiste(it) { const h = halb(it), y = hoehe(it); return {x0: it.x - h.x, x1: it.x + h.x, z0: it.z - h.z, z1: it.z + h.z, y0: y, y1: y + wert(it, 'h')}; }
function einhalten(it) {   // im Raum halten
  const h = halb(it), e = eckblock();
  it.x = h.x * 2 > R.w ? R.w / 2 : klemm(it.x, h.x, R.w - h.x); it.z = h.z * 2 > R.l ? R.l / 2 : klemm(it.z, h.z, R.l - h.z);
  if (e) {
    const k = kiste(it), ux = Math.min(k.x1, e.x1) - Math.max(k.x0, e.x0), uz = Math.min(k.z1, e.z1) - Math.max(k.z0, e.z0);
    if (ux > .05 && uz > .05) { if (ux < uz) it.x += e.x0 > 0 ? -ux : ux; else it.z += e.z0 > 0 ? -uz : uz; }
  }
  if (Number.isFinite(it.y)) it.y = klemm(it.y, 0, Math.max(0, deckeFuer(it) - wert(it, 'h')));
}
function naechsteWand(x, z, max = 1e9) {
  let best = null;
  for (const w of waende()) { const t = (x - w.a[0]) * w.dx + (z - w.a[1]) * w.dz, n = (x - w.a[0]) * w.nx + (z - w.a[1]) * w.nz, ab = Math.hypot(Math.max(0, -t, t - w.len), n); if (ab <= max && (!best || ab < best.ab)) best = {...w, t, n, ab}; }
  return best;
}
function anWand(it, w, t) { const b = wert(it, 'w') / 2, d = wert(it, 'd') / 2; t = klemm(t, Math.min(b, w.len / 2), Math.max(w.len - b, w.len / 2)); it.rot = w.rot; it.x = w.a[0] + w.dx * t + w.nx * d; it.z = w.a[1] + w.dz * t + w.nz * d; }
function wandVon(it) {   // Wand, an der die Rückseite anliegt (in Ecken kann eine andere Wand näher sein)
  for (const w of waende()) { if (w.rot !== it.rot) continue; const t = (it.x - w.a[0]) * w.dx + (it.z - w.a[1]) * w.dz, n = (it.x - w.a[0]) * w.nx + (it.z - w.a[1]) * w.nz; if (Math.abs(n - wert(it, 'd') / 2) < 2 && t > -1 && t < w.len + 1) return {...w, t, n}; }
  return null;
}
/* In einer Wandnische rutscht Wandhängendes nach hinten, Deko an der Wand steht auf der Ablage */
const brettTief = n => n.art === 'nische' ? n.d : n.tief ?? 16;
function nischenplatz(it) {
  const o = def(it).ort; if (it.auf && traeger(it) || o !== 'wand' && o !== 'auf' || !R.oeffnungen.some(n => n.art === 'nische' || n.art === 'fenster' && o === 'auf')) return null;
  const w = o === 'wand' ? wandVon(it) : waende().map(w => ({...w, t: (it.x - w.a[0]) * w.dx + (it.z - w.a[1]) * w.dz, n: (it.x - w.a[0]) * w.nx + (it.z - w.a[1]) * w.nz})).find(w => { const h = halb(it); return w.t > 0 && w.t < w.len && w.n > -.1 && w.n - (Math.abs(w.nx) > .5 ? h.x : h.z) < 1.5; }); if (!w) return null;
  const b = wert(it, 'w') / 2, n = R.oeffnungen.find(n => (n.art === 'nische' || n.art === 'fenster' && o === 'auf') && n.wand === w.k && (o === 'auf' ? w.t > n.x + 3 && w.t < n.x + n.w - 3 : w.t - b > n.x - 1.5 && w.t + b < n.x + n.w + 1.5 && wert(it, 'y') > n.y - 1.5)); if (!n) return null;
  const s = o === 'auf' ? w.n + brettTief(n) / 2 : n.d; return {y: n.y, x: -w.nx * s, z: -w.nz * s};
}
const DIR = {links: [-1, 0], rechts: [1, 0], hinten: [0, -1], vorne: [0, 1]};
function abstand(it, seite) {   // Abstand zur Wand aus Sicht des Teils
  const a = it.rot * PI / 180, [lx, lz] = DIR[seite], x = rund(lx * Math.cos(a) + lz * Math.sin(a)), z = rund(-lx * Math.sin(a) + lz * Math.cos(a)), k = kiste(it), e = eckblock();
  let d = x > 0 ? R.w - k.x1 : x < 0 ? k.x0 : z > 0 ? R.l - k.z1 : k.z0;
  if (e) { if (x && k.z1 > e.z0 + .1 && k.z0 < e.z1 - .1) { const q = x > 0 ? e.x0 - k.x1 : k.x0 - e.x1; if (q > -1) d = Math.min(d, q); } if (z && k.x1 > e.x0 + .1 && k.x0 < e.x1 - .1) { const q = z > 0 ? e.z0 - k.z1 : k.z0 - e.z1; if (q > -1) d = Math.min(d, q); } }
  return {d: Math.max(0, d), x, z};
}
const trifft = (a, b, t = 1.5) => a.x0 < b.x1 - t && a.x1 > b.x0 + t && a.z0 < b.z1 - t && a.z1 > b.z0 + t && a.y0 < b.y1 - t && a.y1 > b.y0 + t;
const haengtFrei = it => def(it).ort === 'decke' && !['balkenlampe', 'aufbaustrahler', 'strahler', 'schiene'].includes(it.t) && def(it).h >= 45;
const belanglos = it => def(it).flach || def(it).ort === 'decke' || def(it).ort === 'auf' || ['nische', 'paneel', 'haltegriff', 'duschablage', 'klappsitz', 'gardine', 'rollo', 'krueck', 'eckregal', 'spenderwand', 'duschpaneel', 'raffrollo', 'jalousie', 'plissee', 'girlande', 'lichterkette', 'wandteppich', 'makramee', 'wandkerze', 'duschkorb'].includes(it.t);
const AUFBECKEN = new Set(['handwasch', 'wandbecken']), kollision = it => belanglos(it) || it.aus ? null : da().find(o => o !== it && !belanglos(o) && o.auf?.id !== it.id && it.auf?.id !== o.id && !(SITZE.has(it.t) && TISCHE.has(o.t) || SITZE.has(o.t) && TISCHE.has(it.t)) && trifft(kiste(it), kiste(o)));
function absetzen() {   // Deko steht auf dem höchsten Möbel darunter, einzelne Waschbecken auf dem Unterschrank mit Ausschnitt
  for (const it of da()) if (AUFBECKEN.has(it.t)) { const u = da().find(o => o.t === 'rillenwasch' && /^Ohne/.test(o.o?.Becken) && Math.hypot(o.x - it.x, o.z - it.z) < Math.max(15, wert(o, 'w') / 3)); if (u) it.y = kiste(u).y1; }
  for (const it of da()) if (def(it).ort === 'auf') {
    const n = nischenplatz(it); if (n) { it.y = n.y; continue; } let y = 0;
    for (const o of da()) { const k = kiste(o); if ((def(o).flaeche || o.t === 'wcv' || o.t === 'waschplatte' || o.t === 'waschtisch' || o.t === 'rillenwasch' || o.t === 'waschkommode' || o.t === 'wanne' && Math.min(it.x - k.x0, k.x1 - it.x, it.z - k.z0, k.z1 - it.z) < 9) && it.x > k.x0 && it.x < k.x1 && it.z > k.z0 && it.z < k.z1) { let top = o.t === 'waschplatte' ? k.y0 + 4 : o.t === 'waschtisch' && /^Aufsatz/.test(o.o?.Becken) ? k.y1 - 12 : o.t === 'rillenwasch' && /^Aufsatz/.test(o.o?.Becken) ? k.y1 - 13 : o.t === 'waschkommode' ? k.y1 - 14 : k.y1 - (def(o).oben || 0); if (o.t === 'wcv' && Math.hypot(it.x - o.x, it.z - o.z) < 20) continue; y = Math.max(y, top); } }
    it.y = y;
  }
  for (const it of D.teile) if (it.auf) { const y = aufHoehe(it); if (y !== null) it.y = rund(y); else if (def(it).ort !== 'auf') delete it.y; }
}
/* Möbel wandern mit ihrer nächsten Wand mit, wenn sich der Raum ändert */
function einpassen(d) {
  const dw = R.w - d.rw, dl = R.l - d.rl;
  for (const it of d.teile) { if (dw && it.x > d.rw / 2) it.x += dw; if (dl && it.z > d.rl / 2) it.z += dl; }
  d.rw = R.w; d.rl = R.l; const alt = D; D = d; for (const it of d.teile) einhalten(it); absetzen(); D = alt; return d;
}
const ladeEntwurf = id => einpassen(saubererEntwurf(kopie(vorlage(id)?.d || eigene.get(id)?.d || VORLAGEN[0].d)));

/* ---------- Tipps: Faustregeln, keine Fachplanung ---------- */
function pruefen() {
  const tipps = [], gesehen = new Set(), n = it => def(it).n;
  for (const it of da()) {
    if (hoehe(it) + wert(it, 'h') > deckeFuer(it) + 1 && def(it).ort !== 'decke') tipps.push([it.id, `${n(it)} ist zu hoch für die Schräge: Hier sind nur ${rund(deckeFuer(it))} cm Platz.`]);
    const o = kollision(it); if (o && !gesehen.has(o.id + it.id)) { gesehen.add(it.id + o.id); tipps.push([it.id, `${n(it)} und ${n(o)} überschneiden sich.`]); }
    if (def(it).platz && it.rot % 90 === 0) {
      const q = def(it).platz, v = abstand(it, 'vorne'), k = kiste(it), s = {...k, y0: 0, y1: 180};
      if (v.x > 0) { s.x0 = k.x1; s.x1 += q; } else if (v.x < 0) { s.x1 = k.x0; s.x0 -= q; } else if (v.z > 0) { s.z0 = k.z1; s.z1 += q; } else { s.z1 = k.z0; s.z0 -= q; }
      const w = da().find(p => p !== it && !belanglos(p) && def(p).ort !== 'wand' && !SITZE.has(p.t) && trifft(s, kiste(p), 4));
      if (v.d < q - 1) tipps.push([it.id, `Vor „${n(it)}“ sind nur ${rund(v.d)} cm frei. Bequem sind etwa ${q} cm.`]); else if (w) tipps.push([it.id, `${n(w)} steht im Bewegungsraum vor „${n(it)}“ (etwa ${q} cm).`]);
    }
  }
  const W = waende();
  for (const o of R.oeffnungen) {
    const w = W.find(q => q.k === o.wand); if (!w || o.art === 'nische') continue;
    const ecke = (t, m) => [w.a[0] + w.dx * t + w.nx * m, w.a[1] + w.dz * t + w.nz * m], tief = o.art === 'tuer' ? (o.innen ? o.w : 25) : 25, p = ecke(o.x, 0), q = ecke(o.x + o.w, tief);
    const z = {x0: Math.min(p[0], q[0]), x1: Math.max(p[0], q[0]), z0: Math.min(p[1], q[1]), z1: Math.max(p[1], q[1]), y0: o.y, y1: o.y + o.h};
    for (const it of da()) if (!belanglos(it) && trifft(z, kiste(it), 3)) tipps.push([it.id, o.art === 'tuer' ? `${n(it)} steht der Tür im Weg.` : `${n(it)} verdeckt einen Teil vom Fenster.`]);
  }
  const orte = R.anschluesse.map(a => { const w = W.find(q => q.k === a.wand); return w && {art: a.art, x: w.a[0] + w.dx * a.x + w.nx * (a.d || 0), z: w.a[1] + w.dz * a.x + w.nz * (a.d || 0)}; }).filter(Boolean);
  for (const it of da()) {   // Anschlüsse nur versetzen, wenn nötig: ab 40 cm Abstand Bescheid sagen
    const art = def(it).abfluss ? 'wc' : [0, 2, 3].includes(def(it).k) && !def(it).lose && !['glaswand', 'rinne'].includes(it.t) ? 'wasser' : null, nah = orte.filter(o => o.art === art); if (!nah.length) continue;
    const k = kiste(it), m = Math.min(...nah.map(o => Math.hypot(Math.max(k.x0 - o.x, 0, o.x - k.x1), Math.max(k.z0 - o.z, 0, o.z - k.z1))));
    const abl = [2].includes(def(it).k) && !def(it).lose && !['glaswand', 'rinne'].includes(it.t) && orte.find(o => o.art === 'abfluss'); if (abl && (abl.x < k.x0 || abl.x > k.x1 || abl.z < k.z0 || abl.z > k.z1)) tipps.push([it.id, `${n(it)}: Der Bodenablauf liegt außerhalb und müsste versetzt werden.`]);
    if (m > 40) tipps.push([it.id, `${n(it)}: Der nächste ${art === 'wc' ? 'WC-Abfluss' : 'Wasseranschluss'} ist ${rund(m)} cm weg und müsste versetzt werden.`]);
  }
  if (hier === HAUS && da().length > 3 && !da().some(i => def(i).k === 3 && !def(i).lose)) tipps.push(['', 'In diesem Entwurf fehlt die Wanne.']);
  return tipps;
}

/* ========== 3D-Bühne ========== */
const buehne = $('#buehne'); let ren;
try { ren = new T.WebGLRenderer({antialias: true, preserveDrawingBuffer: false, powerPreference: 'high-performance'}); } catch { $('#laden').innerHTML = '<div><b>3D geht in diesem Browser nicht</b><br>Bitte Chrome, Safari, Edge oder Firefox aktualisieren.</div>'; throw new Error('Kein WebGL'); }
const schwach = (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4, dpr = Math.min(devicePixelRatio || 1, schwach ? 1.5 : 2);   // schwächere Geräte rechnen weniger Bildpunkte und kleinere Schatten
ren.setPixelRatio(dpr); ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; ren.shadowMap.autoUpdate = false;
ren.toneMapping = T.NeutralToneMapping; ren.domElement.tabIndex = 0; ren.domElement.setAttribute('aria-label', '3D-Ansicht vom Raum. Teil antippen, dann ziehen.');
buehne.prepend(ren.domElement);
const szene = new T.Scene(), kam = new T.PerspectiveCamera(38, 1, .05, 80), welt = new T.Group(); welt.scale.setScalar(.01); szene.add(welt);
{ const p = new T.PMREMGenerator(ren); szene.environment = p.fromScene(new T.RoomEnvironment(), .04).texture; p.dispose(); }
const standardLicht = szene.environment;
const himmel = new T.HemisphereLight('#ffffff', '#d8cfc2', .9), sonne = new T.DirectionalLight('#fff3e2', 2.1); szene.add(himmel, sonne, sonne.target);
sonne.castShadow = true; sonne.shadow.mapSize.setScalar(schwach ? 1024 : 2048); sonne.shadow.radius = 5; sonne.shadow.bias = -.0004; sonne.shadow.normalBias = .025;
const lampen = [0, 1, 2, 3].map(() => { const l = new T.PointLight('#ffe8cf', 0, 7, 1.5); szene.add(l); return l; });
const strahler = new T.SpotLight('#ffffff', 0, 9, 1.25, 1, 1.5); strahler.castShadow = true; strahler.shadow.mapSize.setScalar(schwach ? 512 : 1024); strahler.shadow.radius = 4; strahler.shadow.bias = -.0006; strahler.shadow.normalBias = .02; strahler.shadow.autoUpdate = false; strahler.shadow.camera.near = .04; szene.add(strahler, strahler.target);   // nur für den Feinschliff: Lampen mit Schatten
const auswahl = new T.Group(); welt.add(auswahl);
let bau = null, schmutzig = true;
const neu = () => { schmutzig = true; };
const aufraeumen = g => g.traverse(o => { o.geometry?.dispose(); if (o.userData.spiegel) o.dispose(); });

let schattenTex; // weicher Bodenschatten
function weich() { if (schattenTex) return schattenTex; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), d = g.createImageData(64, 64); for (let i = 0; i < 4096; i++) { const f = v => { const t = Math.min(v, 63 - v) / 16; return t > 1 ? 1 : t * t * (3 - 2 * t); }; d.data[4 * i + 3] = 255 * f(i % 64) * f(i / 64 | 0); } g.putImageData(d, 0, 0); return schattenTex = new T.CanvasTexture(c); }
let kantenTex; // dunklere Raumkanten
function kanten() { if (kantenTex) return kantenTex; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), d = g.createImageData(128, 128); for (let i = 0; i < 16384; i++) { const r = Math.min(i % 128, 127 - i % 128) / 127, s = Math.min(i / 128 | 0, 127 - (i / 128 | 0)) / 127, f = v => Math.exp(-v * 16); d.data[4 * i + 3] = 255 * Math.min(1, f(r) + f(s)) * .26; } g.putImageData(d, 0, 0); return kantenTex = new T.CanvasTexture(c); }

let gartenTex; // heller, unscharfer Blick nach draußen
function draussen() { if (gartenTex) return gartenTex; const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'), v = g.createLinearGradient(0, 0, 0, 128); v.addColorStop(0, '#eef6fb'); v.addColorStop(.62, '#f1f5ef'); v.addColorStop(.8, '#d3dfc9'); v.addColorStop(1, '#bfd0b4'); g.fillStyle = v; g.fillRect(0, 0, 64, 128); for (let i = 0; i < 26; i++) { const x = (i * 37) % 64, y = 84 + (i * 23) % 44, r = 7 + i % 5 * 2, k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, i % 3 ? 'rgba(168,192,152,.5)' : 'rgba(240,246,228,.6)'); k.addColorStop(1, 'rgba(168,192,152,0)'); g.fillStyle = k; g.fillRect(0, 0, 64, 128); } gartenTex = new T.CanvasTexture(c); gartenTex.colorSpace = T.SRGBColorSpace; return gartenTex; }
let saumTex; // dunklerer Rand am Boden entlang der Wände
function saum() { if (saumTex) return saumTex; const c = document.createElement('canvas'); c.width = 4; c.height = 64; const g = c.getContext('2d'), d = g.createImageData(4, 64); for (let i = 0; i < 256; i++) d.data[4 * i + 3] = 62 * Math.exp(-(i >> 2) / 14) * (1 - (i >> 2) / 64); g.putImageData(d, 0, 0); return saumTex = new T.CanvasTexture(c); }
function baueRaum(d) {
  const g = new T.Group(), W = [], M = Modelle, dicke = 22, farbe = c => M.mat.farbe(c);
  const pts = waende(), form = new T.Shape(pts.map(w => new T.Vector2(w.a[0], -w.a[1]))), flGeo = new T.ShapeGeometry(form); flGeo.rotateX(-PI / 2);
  const estrich = d.boden.fl ? M.flaeche(d.boden.fl, d.boden.fuge) : farbe('#c9c6bf'), boden = M.mesh(flGeo, estrich); boden.castShadow = false; boden.userData.boden = 1;
  const rand = new T.Shape(pts.map((w, i) => { const v = pts[(i + pts.length - 1) % pts.length]; return new T.Vector2(w.a[0] - (w.nx + v.nx) * dicke, -(w.a[1] - (w.nz + v.nz) * dicke)); }));
  const platte = new T.Mesh(new T.ExtrudeGeometry(rand, {depth: 6, bevelEnabled: false}).rotateX(-PI / 2), farbe('#cfcac2')); platte.position.y = -6.2;
  let dGeo = new T.ShapeGeometry(rand).rotateX(-PI / 2), dp = dGeo.attributes.position; for (let i = 0; i < dp.count; i++) dp.setY(i, deckeBei(dp.getX(i), dp.getZ(i))); { const x = dGeo.index.array; for (let i = 0; i < x.length; i += 3) [x[i], x[i + 1]] = [x[i + 1], x[i]]; } dGeo.computeVertexNormals();
  if (dachKnicke().length) {   // Decke an den Knicken in Streifen teilen
    const L = dachTiefe(R), kn = [-60, ...dachKnicke(), L + 60], P = rand.getPoints().map(v => [v.x, -v.y]), pos = [];
    for (let i = 0; i < kn.length - 1; i++) {
      let q = P; for (const [g, vz] of [[kn[i], 1], [kn[i + 1], -1]]) { const n = [], f = p => (dachAbstand(p[0], p[1], R) - g) * vz; q.forEach((a, j) => { const b = q[(j + 1) % q.length], u = f(a), v = f(b); if (u >= 0) n.push(a); if (u * v < 0) { const t = u / (u - v); n.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }); q = n; }
      if (q.length > 2) for (const [a, b, c] of T.ShapeUtils.triangulateShape(q.map(p => new T.Vector2(p[0], -p[1])), [])) for (const e of [a, c, b]) pos.push(q[e][0], deckeBei(q[e][0], q[e][1]), q[e][1]);
    }
    dGeo = new T.BufferGeometry(); dGeo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); dGeo.computeVertexNormals();
  }
  const decke = new T.Mesh(dGeo, new T.MeshStandardMaterial({color: d.decke, roughness: 1, side: T.DoubleSide, emissive: d.decke, emissiveIntensity: 0}));
  if (d.deckeb?.fl) deckenBelag(d, decke);
  g.add(boden, platte, decke); if (d.dusche?.boden.fl) for (const it of duschen(d)) if (!def(it).c.some(c => c.teil === 'Boden')) { const k = kiste(it), b = M.box(k.x1 - k.x0, .8, k.z1 - k.z0, M.flaeche(d.dusche.boden.fl, d.dusche.boden.fuge), (k.x0 + k.x1) / 2, 0, (k.z0 + k.z1) / 2, 0); M.kastenUV(b.geometry); b.castShadow = false; b.userData.boden = 1; g.add(b); }
  if (!R.ecke.an) { const k = new T.Mesh(new T.PlaneGeometry(R.w, R.l).rotateX(-PI / 2), new T.MeshBasicMaterial({map: kanten(), transparent: true, depthWrite: false})); k.position.set(R.w / 2, .25, R.l / 2); k.userData.durch = 1; g.add(k); }
  for (const w of pts) {
    const v = wandBelag(d, w), G = new T.Group(); let korb = null; G.position.set(w.a[0], 0, w.a[1]); G.rotation.y = w.rot * PI / 180;
    const oben = x => deckeBei(w.a[0] + w.dx * x, w.a[1] + w.dz * x), knicke = wandKnicke(w);
    let stelle = ''; const name = (o, was) => 'o' + R.oeffnungen.findIndex(p => p.id === o.id) + ':' + was, S = (o, was) => { const q = d.stellen?.[name(o, was)]; return !q ? null : q.fl ? M.flaeche(q.fl, q.fuge) : q.mat ? M.mat.MAT(q.mat) : null; };
    let px = 0; const keil = (a, b, u, o, tief, z, m, tex) => {   // Wandstück, oben von der Decke oder bei o begrenzt
      const kn = knicke.find(k => k > a + .1 && k < b - .1); if (kn) { keil(a, kn, u, o, tief, z, m, tex); keil(kn, b, u, o, tief, z, m, tex); return; }
      const oa = oben(a), ob = oben(b); if (b - a < .1 || Math.max(Math.min(o, oa), Math.min(o, ob)) <= u) return;
      if ((oa - o) * (ob - o) < 0 && Math.abs(oa - ob) > .1) { const k = a + (b - a) * (o - oa) / (ob - oa); if (k - a > .1 && b - k > .1) { keil(a, k, u, o, tief, z, m, tex); keil(k, b, u, o, tief, z, m, tex); return; } }
      const q = new T.BoxGeometry(b - a, 1, tief).translate((a + b) / 2, .5, z), p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) < .5 ? u : Math.max(u, Math.min(o, oben(p.getX(i)))));
      if (tex) { M.kastenUV(q); if (px) { const t = q.attributes.uv; for (let i = 0; i < t.count; i++) t.setX(i, t.getX(i) + px); } }   // px: Muster läuft von der Nachbarwand weiter
      if (korb) { (korb.get(m) || korb.set(m, []).get(m)).push(q); return; } const e = new T.Mesh(q, m); if (stelle) e.userData.stelle = stelle; e.receiveShadow = true; e.userData.wand = w.k; G.add(e);
    };
    const O = R.oeffnungen.filter(o => o.wand === w.k && o.x < w.len - 5).map(o => ({...o, x1: Math.min(o.x + o.w, w.len), y1: Math.min(o.y + o.h, o.art === 'nische' ? 1e3 : Math.min(oben(o.x), oben(Math.min(o.x + o.w, w.len))) - 1)}));
    const xs = [...new Set([0, w.len, ...O.flatMap(o => [o.x, o.x1])])].sort((a, b) => a - b);
    const xz = [...new Set([...xs, ...v.zonen.flatMap(z => [z.x, z.x + z.w]).filter(x => x > 0 && x < w.len), ...v.flecken.flatMap(f => [f.x0, f.x1]).filter(x => x > 0 && x < w.len)])].sort((a, b) => a - b);
    const streifen = (x, von, bis) => {   // welcher Belag liegt an der Stelle x zwischen zwei Höhen?
      const ys = [...new Set([von, bis, v.h, ...v.zonen.flatMap(z => [z.y, z.y + z.h]), ...v.flecken.flatMap(f => x > f.x0 && x < f.x1 ? [f.y0, f.y1] : []), ...O.flatMap(o => [o.y, o.y1])])].filter(y => y >= von && y <= bis).sort((a, b) => a - b), l = [];
      for (let i = 0; i < ys.length - 1; i++) { const m = (ys[i] + Math.min(ys[i + 1], 399)) / 2, b = belagBei(v, x, Math.min(m, 399)), o = O.find(o => x > o.x && x < o.x1 && m > o.y && m < o.y1) || null, a = l.at(-1); if (a && a.b === b && a.o === o) a.y1 = ys[i + 1]; else l.push({y0: ys[i], y1: ys[i + 1], b, o}); } return l;
    };
    const belag = b => b.fl ? M.flaeche(b.fl, b.fuge) : farbe(b.farbe);
    for (const o of O) if (o.art === 'nische' && o.y1 >= Math.min(oben(o.x), oben(o.x1)) - 1) o.y1 = 1e3;
    const stuecke = H => { const s = []; for (let i = 0; i < xs.length - 1; i++) { let y = 0; for (const o of O.filter(o => o.x <= xs[i] && o.x1 >= xs[i + 1]).sort((a, b) => a.y - b.y)) { if (Math.min(o.y, H) > y) s.push([xs[i], xs[i + 1], y, Math.min(o.y, H)]); y = Math.max(y, o.y1); } if (H > y) s.push([xs[i], xs[i + 1], y, H]); } return s; };
    for (const [a0, b0, u, o] of stuecke(1e3)) keil(a0 === 0 && w.ka ? -dicke : a0, b0 === w.len && w.kb ? b0 + dicke : b0, u, o, dicke, -dicke / 2, farbe(v.farbe));
    korb = new Map();
    for (let i = 0; i < xz.length - 1; i++) for (const {y0, y1, b, o} of streifen((xz[i] + xz[i + 1]) / 2, 0, 1e3)) if (b && (!o || o.art === 'nische' && !S(o, 'rueck'))) { const t = b.fl ? .9 : .4; px = b.px || 0; keil(xz[i], xz[i + 1], y0, y1, t, t / 2 - (o ? o.d : 0), belag(b), 1); } px = 0;
    for (const [m, l] of korb) { const e = new T.Mesh(buendel(l), m); e.receiveShadow = true; e.userData.wand = w.k; G.add(e); } korb = null;
    { const k = new T.Mesh(new T.PlaneGeometry(w.len, R.h), new T.MeshBasicMaterial({map: kanten(), transparent: true, depthWrite: false, opacity: .8})); k.position.set(w.len / 2, R.h / 2, 1.05); k.userData.durch = 1; const p = k.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, oben(p.getX(i) + w.len / 2) - R.h / 2); if (!O.length) G.add(k); }
    if (R.ecke.an) { const k = new T.Mesh(new T.PlaneGeometry(w.len, 26).rotateX(-PI / 2), new T.MeshBasicMaterial({map: saum(), transparent: true, depthWrite: false})); k.position.set(w.len / 2, .25, 13); k.userData.durch = 1; G.add(k); }
    for (const o of O.filter(o => o.art === 'nische')) {
      const t = o.d, mf = farbe(v.farbe);
      stelle = name(o, 'rueck'); keil(o.x, o.x1, o.y, o.y1, S(o, 'rueck') ? 5 : 4, S(o, 'rueck') ? -t - 1.5 : -t - 2, S(o, 'rueck') || mf, 1); stelle = name(o, 'laib');
      for (const [a, b, x] of [[o.x - 1, o.x, o.x + 1], [o.x1, o.x1 + 1, o.x1 - 1]]) for (const s of streifen(x, o.y, o.y1)) keil(a, b, s.y0, s.y1, t, -t / 2, S(o, 'laib') || (s.b ? belag(s.b) : mf), 1);
      const xb = xz.filter(x => x >= o.x && x <= o.x1); for (let i = 0; i < xb.length - 1; i++) { const m = (xb[i] + xb[i + 1]) / 2, u = belagBei(v, m, o.y - 3), br = M.box(xb[i + 1] - xb[i], 1.2, t + 1.4, S(o, 'brett') || (u ? belag(u) : M.mat.MAT('weiss')), m, o.y - .6, -t / 2 + .7, 0); stelle = ''; br.userData.wand = w.k; br.userData.stelle = name(o, 'brett'); br.castShadow = false; G.add(br); }
      if (o.y1 < 1e3) { const s = M.box(o.x1 - o.x, 1, t, mf, (o.x + o.x1) / 2, o.y1, -t / 2, 0); s.userData.wand = w.k; G.add(s); }
    }
    for (const o of O.filter(o => o.art !== 'nische')) {
      const b = o.x1 - o.x, h = o.y1 - o.y, m = new T.Group(), weiss = M.mat.MAT('weiss'); m.position.set(o.x + b / 2, o.y, 0);
      if (o.art === 'fenster') {   // Rahmen sitzt hinten in der Laibung; Laibung und Brett sind bündig mit der Wand und so gefliest wie sie
        const tief = o.tief ?? 16, mf = farbe(v.farbe), z = -tief - 2.5, s = new T.Mesh(new T.PlaneGeometry(b, h), new T.MeshBasicMaterial({map: draussen()})); s.userData.scheibe = 1; s.position.set(0, h / 2, z - 1);
        const f = 5, hf = h - (o.kasten || 0); if (o.kasten) m.add(M.box(b, o.kasten, 7, weiss, 0, hf, z + 1.5, .3)); m.add(s, M.box(b, 3, 4, weiss, 0, 0, z), M.box(b, f + 2, 5, weiss, 0, 2.6, z), M.box(b, f, 5, weiss, 0, hf - f, z), M.box(f, hf, 5, weiss, -b / 2 + f / 2, 0, z), M.box(f, hf, 5, weiss, b / 2 - f / 2, 0, z));
        for (const [a, e, x] of [[o.x - 1, o.x, o.x - 2], [o.x1, o.x1 + 1, o.x1 + 2]]) for (const q of streifen(klemm(x, .5, w.len - .5), o.y, o.y1)) { stelle = name(o, 'laib'); keil(a - (a < o.x ? 0 : .2), e + (a < o.x ? .2 : 0), q.y0, q.y1, tief, -tief / 2 + .4, S(o, 'laib') || (q.b ? belag(q.b) : mf), 1); stelle = ''; }
        const ue = o.ueber || 0; const sb = S(o, 'brett'), bm = o.brett && o.brett !== 'wand' && (sb || M.mat.MAT(o.brett)); if (bm) m.add(...[M.box(b + (ue > 0 ? 4 : -.4), 2.5, 1, bm, 0, -2.4, ue + .5, .2), M.box(b - .4, 2.5, tief + ue, bm, 0, -2.4, (ue - tief) / 2, .2)].map(q => { q.userData.stelle = name(o, 'brett'); return q; }));
        else { const xb = [...new Set([o.x, o.x1, ...xz.filter(x => x > o.x && x < o.x1)])].sort((p, q) => p - q); for (let i = 0; i < xb.length - 1; i++) { const u = belagBei(v, (xb[i] + xb[i + 1]) / 2, o.y - 3), q = M.box(xb[i + 1] - xb[i], 1.2, tief + .8, sb || (u ? belag(u) : mf), (xb[i] + xb[i + 1]) / 2, o.y - .9, -tief / 2 + .4, 0); q.userData.wand = w.k; q.userData.stelle = name(o, 'brett'); q.castShadow = false; G.add(q); } }
        if (b > 100) m.add(M.box(f + 2, h, 5, weiss, 0, 0, z)); m.add(M.box(1.8, 11, 2, M.mat.METALL('stahl'), b > 100 ? 4 : b / 2 - 2.6, hf / 2 - 5, z + 3.5));
      } else {
        const z = o.innen ? -1.5 : -dicke + 2, li = o.anschlag === 'links' ? 1 : -1;
        m.add(M.box(b - 1, h - 1, 4, weiss, 0, 0, z, .3), M.box(7, h + 6, 1.6, weiss, -b / 2 - 3, 0, .8, .2), M.box(7, h + 6, 1.6, weiss, b / 2 + 3, 0, .8, .2), M.box(b, 7, 1.6, weiss, 0, h - .5, .8, .2));
        m.add(M.stab([li * (b / 2 - 7), 103, z + 2], [li * (b / 2 - 7), 103, z + 7], 1, M.mat.METALL('stahl')), M.stab([li * (b / 2 - 7), 103, z + 6.5], [li * (b / 2 - 19), 103, z + 6.5], 1, M.mat.METALL('stahl')));
        if (o.innen) { const kurve = [], N = 24; for (let i = 0; i <= N; i++) { const a = i / N * PI / 2; kurve.push(new T.Vector3(-li * b / 2 + li * b * Math.cos(a), .7, b * Math.sin(a))); } kurve.push(new T.Vector3(-li * b / 2, .7, 0)); const l = new T.Line(new T.BufferGeometry().setFromPoints(kurve), new T.LineBasicMaterial({color: '#6b7478'})); l.userData.plan = 1; m.add(l); }
      }
      m.traverse(x => { x.castShadow = false; if (x.isMesh) x.userData.wand = w.k; }); G.add(m);
    }
    for (const a of R.anschluesse.filter(a => a.wand === w.k && a.x < w.len)) { const s = new T.Mesh(new T.CylinderGeometry(a.art === 'wc' ? 5.5 : 3.5, a.art === 'wc' ? 5.5 : 3.5, 2.5, 28), new T.MeshStandardMaterial({color: ANSCHLUSS[a.art][1], roughness: .5})); if (a.art === 'abfluss') s.position.set(a.x, 2.5, a.d || 0); else { s.rotation.x = PI / 2; s.position.set(a.x, a.y, 2); } s.userData.anschluss = a; G.add(s); }
    G.traverse(o => { if (o.userData.anschluss) o.visible = zeigeAnschluss; });
    g.add(G); W.push({...w, G});
  }
  return {g, W, decke};
}
const HOCH = new T.Vector3(0, 1, 0);
function buendel(l) {   // viele kleine Stücke mit derselben Oberfläche zu einem zusammenfassen
  if (l.length === 1) return l[0]; const n = l.reduce((a, g) => a + g.attributes.position.count, 0), aus = new T.BufferGeometry(), ix = []; for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2]]) { const f = new Float32Array(n * s); let o = 0; for (const g of l) { f.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } aus.setAttribute(k, new T.BufferAttribute(f, s)); }
  let o = 0; for (const g of l) { for (const i of g.index.array) ix.push(i + o); o += g.attributes.position.count; g.dispose(); } aus.setIndex(ix); return aus;
}
function stelleHin(o, it) {
  const p = nischenplatz(it); o.position.set(it.x + (p?.x || 0), hoehe(it), it.z + (p?.z || 0)); o.rotation.set(0, it.rot * PI / 180, 0);
  if (R.schraeg.an && def(it).ort === 'decke' && !haengtFrei(it)) { const c = deckeBei(it.x, it.z), n = new T.Vector3(c - deckeBei(it.x + 1, it.z), 1, c - deckeBei(it.x, it.z + 1)).normalize(), h = wert(it, 'h'); o.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(HOCH, n)); o.position.set(it.x - n.x * h, deckeBei(it.x, it.z) - n.y * h, it.z - n.z * h); }
}
function baueTeil(it, leicht) {
  const wk = def(it).k === 3 && wandVon(it), g = Modelle.moebel(it, leicht, {...(wk && (b => b?.fl ? {fl: b.fl, fuge: b.fuge} : null)(belagBei(wandBelag(D, waende().find(w => w.k === wk.k)), wk.t, 20))), ...(def(it).k === 2 && D.dusche?.boden.fl && {boden: Modelle.flaeche(D.dusche.boden.fl, D.dusche.boden.fuge)}), clean, frei: deckeFuer(it) - hoehe(it) - wert(it, 'h')}), w = wert(it, 'w'), d = wert(it, 'd'); g.userData.id = it.id;
  if (!def(it).ort && !def(it).flach && (it.auf || hoehe(it) < 60)) { const s = new T.Mesh(new T.PlaneGeometry(w + 14, d + 14).rotateX(-PI / 2), new T.MeshBasicMaterial({map: weich(), color: 0, transparent: true, depthWrite: false, opacity: it.auf ? .22 : .3 * (1 - hoehe(it) / 90)})); s.position.y = it.auf ? .4 : .4 - hoehe(it); s.userData.durch = 1; g.add(s); }
  g.traverse(o => { if (o.userData.spiegel) { const alt = o.onBeforeRender; o.onBeforeRender = (...a) => { const v = bau.W.map(q => q.G.visible), dv = bau.decke.visible, av = auswahl.visible; bau.W.forEach(q => q.G.visible = true); bau.decke.visible = true; auswahl.visible = false; const tv = [...bau.teile.values()].map(t => t.visible); bau.teile.forEach(t => t.visible = true); alt.apply(o, a); bau.W.forEach((q, i) => q.G.visible = v[i]); bau.decke.visible = dv; auswahl.visible = av; let i = 0; bau.teile.forEach(t => t.visible = tv[i++]); }; } });
  stelleHin(g, it); return g;
}
function alles(d, leicht) { const b = baueRaum(d); b.teile = new Map(); for (const it of d.teile) if (!it.aus) { const o = baueTeil(it, leicht); b.teile.set(it.id, o); b.g.add(o); } return b; }
function zeigeAlles() { if (bau) { welt.remove(bau.g); aufraeumen(bau.g); } bau = alles(D); welt.add(bau.g); lichtSetzen(); markiere(); }
function zeigeRaum() { const n = baueRaum(D), alt = bau; for (const o of alt.teile.values()) n.g.add(o); n.teile = alt.teile; n.nass = !!D.dusche; welt.remove(alt.g); aufraeumen(alt.g); bau = n; welt.add(n.g); for (const it of da()) if (it.o?.Verkleidung === 'Gefliest' || (D.dusche || alt.nass) && def(it).k === 2) { const o = bau.teile.get(it.id); bau.g.remove(o); aufraeumen(o); const x = baueTeil(it); bau.teile.set(it.id, x); bau.g.add(x); } else stelleHin(bau.teile.get(it.id), it); lichtSetzen(); markiere(); }
function zeigeTeil(it) { const a = bau.teile.get(it.id); if (a) { bau.g.remove(a); aufraeumen(a); } const o = baueTeil(it); bau.teile.set(it.id, o); bau.g.add(o); lichtSetzen(); markiere(); }
function ruecke() { for (const it of D.teile) { const o = bau.teile.get(it.id); if (o) stelleHin(o, it); } lichtSetzen(); markiere(); }

/* ---------- Licht: Tageslicht von außen, Lampen und LED mit eigener Stärke und Farbe ---------- */
let tagAn = false, lampeAuf = '';   // tagAn: ein Nacht-Entwurf wird kurz bei Tag gezeigt
const lichtWerte = () => tagAn && !abend ? {...D.licht, tag: 90} : abend ? {...D.licht, tag: 0, lampen: Math.max(D.licht.lampen, 65), led: Math.max(D.licht.led, 60)} : D.licht;
function kelvin(k) { k /= 100; const f = v => klemm(v / 255, 0, 1); return new T.Color().setRGB(k <= 66 ? 1 : f(329.7 * (k - 60) ** -.1332), f(k <= 66 ? 99.47 * Math.log(k) - 161.1 : 288.1 * (k - 60) ** -.0755), k >= 66 ? 1 : k <= 19 ? 0 : f(138.5 * Math.log(k - 10) - 305), T.SRGBColorSpace); }
const leuchtet = it => def(it).licht || it.t === 'ledleiste' || it.t === 'spiegelschrank' || ['Leuchtrand', 'LED'].includes(it.o?.Licht);
const LAMPTYP = new Set(['pendel', 'deckenlampe', 'spots', 'spotleiste', 'wandlampe', 'spiegellampe', 'updown', 'haengelampe3', 'stehlampe', 'tischlampe', 'kamin', 'laterne']), istLed = it => !def(it).quelle && !LAMPTYP.has(it.t);   // indirektes Licht hat einen eigenen Regler
function lampNamen(l) { const n = l.map(t => t.n || LAMPNAME[t.t] || def(t).n), z = {}; return n.map(q => n.filter(p => p === q).length > 1 ? `${q} ${z[q] = (z[q] || 0) + 1}` : q); }
function lichtFest() { if (abend || tagAn) Object.assign(D.licht, lichtWerte()); abend = tagAn = false; }   // was man gerade sieht, wird zum Ausgangspunkt
function lampeAn(l, an) { for (const it of l) { if (an) delete it.zu; else it.zu = true; const k = istLed(it) ? 'led' : 'lampen'; if (an && D.licht[k] < 5) D.licht[k] = 60; zeigeTeil(it); } }
const lampenTeil = it => `${regler('H.' + it.id, 'Helligkeit', it.li?.h ?? 100, 5, 100, 'Prozent')}<h3>Lichtfarbe</h3><div class="wahl">${[['', 'Wie alle'], ...LICHTFARBEN].map(([k, n]) => `<button data-lampk="${it.id}" data-wert="${k}" aria-pressed="${(it.li?.k ?? '') === k}">${n}</button>`).join('')}</div>`;
function lampenGruppe(titel, k, l, L) {
  if (!l.length) return ''; const N = lampNamen(l), an = l.some(t => !t.zu) && L[k] > 0;
  return `<div class="karte2 lampen"><label class="schalter"><b>${titel}</b><input type="checkbox" data-lampen="${k}" aria-label="${titel}" ${an ? 'checked' : ''}></label>${regler('L.' + k, l.length > 1 ? 'Helligkeit für alle' : 'Helligkeit', L[k], 0, 100, 'Prozent')}${l.map((t, i) => `<div class="lampe"><button data-lampauf="${t.id}" aria-expanded="${lampeAuf === t.id}"><span>${esc(N[i])}</span>${icon('ab')}</button><input type="checkbox" data-lampe="${t.id}" aria-label="${esc(N[i])}" ${t.zu || !L[k] ? '' : 'checked'}></div>${lampeAuf === t.id ? `<div class="lampmehr">${lampenTeil(t)}</div>` : ''}`).join('')}</div>`;
}
function quellen() {   // alle Lichtquellen als Punkte: Ort in m, Stärke, Größe, Hauptrichtung
  const L = lichtWerte(), l = [], weiss = new T.Color('#fff'), alle = kelvin(L.farbe).lerp(weiss, .58);
  for (const it of da()) { if (it.zu || !leuchtet(it)) continue; const eig = (it.li?.h ?? 100) / 100, lam = L.lampen / 100 * eig, led = L.led / 100 * eig, F = it.li?.k ? kelvin(it.li.k).lerp(weiss, .58) : alle; const n = nischenplatz(it), a = it.rot * PI / 180, c = Math.cos(a), s = Math.sin(a), w = wert(it, 'w'), h = wert(it, 'h'), y = hoehe(it), x0 = it.x + (n?.x || 0), z0 = it.z + (n?.z || 0);
    const dazu = (u, v, hy, p, r, dir) => { if (p > .001) l.push({p: new T.Vector3((x0 + c * u + s * v) / 100, hy / 100, (z0 - s * u + c * v) / 100), s: p, r: r / 100, dir, f: F}); }, vor = new T.Vector3(s, -.35, c), ab = new T.Vector3(0, -1, 0);
    const Q = def(it).quelle; if (Q) for (const [u, v, hy, p, r, dir] of Q(w, h, wert(it, 'd'), y, it.o || {})) dazu(u, v, hy, p * lam, r, dir === 'vor' ? vor : dir === 'hoch' ? new T.Vector3(0, 1, 0) : ab);
    else if (it.t === 'pendel') dazu(0, 0, y + w / 2 - 4, 4.4 * lam, 6, ab);
    else if (it.t === 'deckenlampe') dazu(0, 0, y - 8, 5.6 * lam, w / 3, ab);
    else if (it.t === 'spots') { const d = wert(it, 'd'); for (const u of [-1, 1]) for (const v of [-1, 1]) { const px = u * (w / 2 - 5), pz = v * (d / 2 - 5); dazu(px, pz, deckeBei(x0 + c * px + s * pz, z0 - s * px + c * pz) - 6, 1.9 * lam, 3, ab); } }
    else if (it.t === 'spotleiste') dazu(0, 6, y - 6, 3.4 * lam, w / 3, ab);
    else if (it.t === 'wandlampe') dazu(0, 12, y + h * .6, 1.9 * lam, 5, vor);
    else if (it.t === 'spiegellampe') dazu(0, 14, y - 3, 2.2 * lam, w / 3, vor);
    else if (it.t === 'updown') { dazu(0, 9, y + h + 5, 1.1 * lam, 4, new T.Vector3(s * .3, 1, c * .3)); dazu(0, 9, y - 5, 1.1 * lam, 4, ab); }
    else if (it.t === 'haengelampe3') for (const u of [-1, 0, 1]) dazu(u * (w / 2 - 13), 0, y - 3, 1.7 * lam, 5, ab);
    else if (it.t === 'stehlampe') dazu(it.o?.Form === 'Bogen' ? w / 2 - 8 : 0, 0, y + h - (it.o?.Form === 'Bogen' ? 24 : 6), 2.6 * lam, 8, ab);
    else if (it.t === 'tischlampe') dazu(0, 0, y + h + 4, 1.1 * lam, 6, vor);
    else if (it.t === 'kamin') dazu(0, 32, y + h * .45, .8 * lam, 8, vor);
    else if (it.t === 'koben') dazu(0, 2, y - 5, .6 * led * w / 60, w / 3, ab);
    else if (it.t === 'laterne') dazu(0, 0, y + 18, .35 * lam, 4, vor);
    else if (it.t === 'nische') dazu(0, 6, y + h * .6, .45 * led, w / 4, vor);
    else if (it.t === 'ledleiste') dazu(0, 12, y + (it.o?.Richtung === 'Nach unten' ? -8 : 10), .9 * led * w / 100, w / 3, it.o?.Richtung === 'Nach unten' ? ab : vor);
    else dazu(0, 16, y + h * (it.t === 'spiegelschrank' ? 1 : .5), 1.6 * led, w / 3, vor); }
  return l;
}
const nacht = () => lichtWerte().tag < 12;
let lichtStand = 0, raumlicht = null, raumlichtStand = -1;   // Spiegelbild des Raums als weiches Umgebungslicht
const drinnen = () => blick.art === 'innen';
function lichtSetzen() {
  if (!bau) return; lichtStand++;
  const B = Math.max(R.w, R.l) / 100, c = [R.w / 200, 0, R.l / 200], L = lichtWerte(), t = L.tag / 100, f = kelvin(L.farbe).lerp(new T.Color('#fff'), .58), Q = quellen(), fe = drinnen() && R.oeffnungen.find(o => o.art === 'fenster'), fw = fe && waende().find(w => w.k === fe.wand);
  if (fw) { const x = fe.x + fe.w / 2, m = [(fw.a[0] + fw.dx * x) / 100, (fe.y + fe.h * .5) / 100, (fw.a[1] + fw.dz * x) / 100]; sonne.target.position.set(m[0], m[1], m[2]); const q = new T.Vector3(-fw.nx + fw.dx * .42, .82, -fw.nz + fw.dz * .42).normalize().multiplyScalar(B * 1.6); sonne.position.set(m[0] + q.x, m[1] + q.y, m[2] + q.z); }   // Sonne scheint wirklich durchs Fenster
  else { sonne.position.set(c[0] + B * .45, R.h / 100 + B * 1.15, c[2] + B * .55); sonne.target.position.set(c[0], .3, c[2]); }
  const s = sonne.shadow.camera, q = B * (fw ? 1.25 : .95); s.left = s.bottom = -q; s.right = s.top = q; s.near = .1; s.far = B * 5; s.updateProjectionMatrix();
  sonne.intensity = fw ? 2.6 * t : .08 + 1.35 * t; himmel.userData.voll = (fw ? 1.1 : .85) * t + .05 + .16 * Math.min(1, Q.reduce((a, q) => a + q.s, 0) / 8); szene.userData.standard = .04 + (fw ? .5 : .5) * t + .06 * L.lampen / 100;
  himmel.color.set('#ffffff').lerp(f, .75 * (1 - t)); himmel.groundColor.set(fw ? '#efe8de' : '#d8cfc2').lerp(f, .5 * (1 - t)); ren.toneMappingExposure = 1 + .22 * (1 - t);
  umgebung();
  const K = Q.map(q => ({p: q.p.clone(), s: q.s, f: q.f.clone()}));   // nur vier echte Lichter: was nah beieinander hängt, leuchtet als eines
  while (K.length > lampen.length) { let b = [1e9]; for (let i = 0; i < K.length; i++) for (let j = 0; j < i; j++) { const m = K[i].p.distanceToSquared(K[j].p) * K[i].s * K[j].s / (K[i].s + K[j].s); if (m < b[0]) b = [m, i, j]; } const [q] = K.splice(b[1], 1), z = K[b[2]], t = q.s / (q.s + z.s); z.p.lerp(q.p, t); z.f.lerp(q.f, t); z.s += q.s; }
  lampen.forEach((l, i) => { const k = K[i]; l.intensity = k ? k.s : 0; l.color.copy(k ? k.f : f); if (k) l.position.copy(k.p); });
  Modelle.glanzLicht.value.copy(f).multiplyScalar(L.lampen / 100 * 1.4 + .1).add(new T.Color('#fff').multiplyScalar(L.tag / 100 * 3.6));
  Modelle.licht(f, L.lampen / 100, L.led / 100, k => kelvin(k).lerp(new T.Color('#fff'), .58)); if (!hausAn) $('#abend').setAttribute('aria-pressed', nacht());
  bau.W.forEach(w => w.G.traverse(o => { if (o.userData.scheibe) o.material.color.set('#16222e').lerp(new T.Color('#ffffff'), Math.min(1, t * 1.6)); }));
  bau.decke.material.emissiveIntensity = fw ? .1 * t : .05; wandSchatten(!!fw);
  if (nacht() !== thema.nacht) thema(); ren.shadowMap.needsUpdate = true; neu();
}
function wandSchatten(an) { bau.W.forEach(w => w.G.traverse(o => { if (o.isMesh && o.userData.wand && !o.material.isMeshBasicMaterial) o.castShadow = an; })); bau.decke.castShadow = an; }
function umgebung() { const r = raumlicht && !studioLicht; szene.environment = r ? raumlicht.texture : standardLicht; szene.environmentIntensity = r ? .8 : szene.userData.standard; himmel.intensity = himmel.userData.voll * (r ? .5 : 1); }
let studioLicht = false;
function raumlichtHolen() {   // einmal rundum fotografieren, damit Chrom, Glas und Wände das echte Bad widerspiegeln
  if (raumlichtStand === lichtStand) return; raumlichtStand = lichtStand; const alt = raumlicht; raumlicht = null; umgebung();
  const rt = new T.WebGLCubeRenderTarget(128, {type: T.HalfFloatType}), k = new T.CubeCamera(.05, 30, rt), v = [bau.decke.visible, auswahl.visible, szene.background], sicht = bau.W.map(w => w.G.visible), weg = []; bau.g.traverse(o => { if (o.userData.spiegel && o.visible) { o.visible = false; weg.push(o); } });
  bau.decke.visible = true; auswahl.visible = false; bau.W.forEach(w => { w.G.visible = true; }); const e = eckblock(), m = [R.w / 200, R.l / 200]; if (e) { m[0] += e.x0 > 0 ? -.2 : .2; m[1] += e.z0 > 0 ? -.3 : .3; } k.position.set(m[0], 1.5, m[1]); szene.background = new T.Color('#888'); k.updateMatrixWorld(); k.update(ren, szene);
  const p = new T.PMREMGenerator(ren); raumlicht = p.fromCubemap(rt.texture); p.dispose(); rt.dispose(); alt?.dispose(); [bau.decke.visible, auswahl.visible, szene.background] = v; bau.W.forEach((w, i) => { w.G.visible = sicht[i]; }); weg.forEach(o => { o.visible = true; }); umgebung(); ren.shadowMap.needsUpdate = true;
}

/* ---------- Rundgang: Laufknopf, Tasten, Handybewegung, Schritte ---------- */
const OBEN = new T.Vector3(0, 1, 0), lauf = {an: false, vx: 0, vz: 0, lage: null, dreh: 0, rest: 0, schritte: false, tasten: new Set()};
function frei(x, z) { const e = eckblock(), r = 16; if (x < r || z < r || x > R.w - r || z > R.l - r) return false; const t = k => x > k.x0 - r && x < k.x1 + r && z > k.z0 - r && z < k.z1 + r; if (e && t(e)) return false;
  return !da().some(it => { const k = def(it); if (k.ort || k.flach || ['dusche', 'duschkabine', 'hocker', 'pflanze', 'korb'].includes(it.t)) return false; return t(kiste(it)); }); }
function gehe(vor, seit) {   // vor/seit in cm, bezogen auf die Blickrichtung
  const v = new T.Vector3(); kam.getWorldDirection(v); v.y = 0; if (v.lengthSq() < 1e-4) return; v.normalize(); const x = v.x * vor - v.z * seit, z = v.z * vor + v.x * seit, fest = !frei(blick.ex, blick.ez);
  const nx = klemm(blick.ex + x, 16, R.w - 16), nz = klemm(blick.ez + z, 16, R.l - 16); if (fest || frei(nx, blick.ez)) blick.ex = nx; if (fest || frei(blick.ex, nz)) blick.ez = nz; neu();
}
let laufT = 0;
function laufTakt(t) {
  const dt = Math.min(.05, (t - laufT) / 1000); laufT = t; if (blick.art !== 'innen') return; const k = lauf.tasten;
  const vor = -lauf.vz + (k.has('w') ? 1 : 0) - (k.has('s') ? 1 : 0), seit = lauf.vx + (k.has('d') ? 1 : 0) - (k.has('a') ? 1 : 0); if (vor || seit) gehe(vor * 110 * dt, seit * 110 * dt);
  if (lauf.rest > 0) { const s = Math.min(lauf.rest, 130 * dt); lauf.rest -= s; gehe(s, 0); }
}
function rundgang(an) {
  lauf.an = an; $('#app').classList.toggle('lauf', an); if (an) { waehle(null); blick.art = 'innen'; lichtSetzen(); ansichtKnopf(); ren.setPixelRatio(Math.min(dpr, 1.5)); } else { bewegungAus(); ren.setPixelRatio(dpr); lauf.vx = lauf.vz = 0; lauf.tasten.clear(); }
  $('#bewegen').hidden = !!window.claude?.use || !matchMedia('(pointer:coarse)').matches;   // in Claude gibt es keine Bewegungsdaten
  gB = 0; ren.shadowMap.needsUpdate = true; neu();
}
const euler = new T.Euler(), qSchirm = new T.Quaternion(), qKipp = new T.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2), blickNach = q => { const v = new T.Vector3(0, 0, -1).applyQuaternion(q); return Math.atan2(v.x, -v.z); };
let lageKam = 0;
function beiLage(e) {
  if (e.alpha === null || e.beta === null) return; lageKam = Date.now(); const g = PI / 180, q = new T.Quaternion().setFromEuler(euler.set(e.beta * g, e.alpha * g, -e.gamma * g, 'YXZ')).multiply(qKipp).multiply(qSchirm.setFromAxisAngle(new T.Vector3(0, 0, 1), -(screen.orientation?.angle ?? window.orientation ?? 0) * g));
  if (!lauf.lage) { lauf.dreh = blickNach(q) - blick.gier; lauf.lage = q; neu(); } else if (q.angleTo(lauf.lage) > .0012) { lauf.lage.slerp(q, .5); neu(); }
}
let ruhe = 9.8, letzter = 0, hoch = false;
function beiStoss(e) { const a = e.accelerationIncludingGravity; if (!lauf.schritte || !a || a.x === null) return; const m = Math.hypot(a.x, a.y, a.z); ruhe += (m - ruhe) * .04; const d = m - ruhe, t = Date.now(); if (d > 1.4 && !hoch && t - letzter > 330) { hoch = true; letzter = t; lauf.rest = Math.min(lauf.rest + 45, 90); } else if (d < .4) hoch = false; }
async function bewegungAn() {
  const k = $('#bewegen'), nicht = () => { bewegungAus(); meldung('Dieses Gerät gibt keine Bewegungsdaten frei'); };
  try {
    for (const E of [window.DeviceOrientationEvent, window.DeviceMotionEvent]) if (E?.requestPermission && await E.requestPermission() !== 'granted') return nicht();
  } catch { return nicht(); }
  const start = Date.now(); addEventListener('deviceorientation', beiLage); addEventListener('devicemotion', beiStoss); k.setAttribute('aria-pressed', 'true');
  setTimeout(() => { if (lageKam < start) nicht(); else { $('#schritte').hidden = false; meldung('Halte das Handy hoch und dreh dich'); } }, 1300);
}
function bewegungAus() { removeEventListener('deviceorientation', beiLage); removeEventListener('devicemotion', beiStoss); if (lauf.lage) { const v = new T.Vector3(); kam.getWorldDirection(v); blick.gier = Math.atan2(v.x, -v.z); blick.neig = klemm(Math.asin(v.y), -1.2, 1.1); lauf.lage = null; } lauf.schritte = false; lauf.rest = 0; $('#bewegen').setAttribute('aria-pressed', 'false'); $('#schritte').setAttribute('aria-pressed', 'false'); $('#schritte').hidden = true; neu(); }
{ const st = $('#stick'), kn = st.firstElementChild, setz = e => { const r = st.getBoundingClientRect(), R0 = r.width / 2; let x = (e.clientX - r.left - R0) / (R0 * .7), y = (e.clientY - r.top - R0) / (R0 * .7); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } lauf.vx = Math.abs(x) < .15 ? 0 : x; lauf.vz = Math.abs(y) < .1 ? 0 : y; kn.style.transform = `translate(${x * R0 * .55}px,${y * R0 * .55}px)`; }, aus = () => { lauf.vx = lauf.vz = 0; kn.style.transform = ''; };
  st.addEventListener('pointerdown', e => { try { st.setPointerCapture(e.pointerId); } catch {} st.dataset.p = e.pointerId; setz(e); }); st.addEventListener('pointermove', e => { if (st.dataset.p == e.pointerId) setz(e); }); for (const x of ['pointerup', 'pointercancel', 'lostpointercapture']) st.addEventListener(x, () => { delete st.dataset.p; aus(); }); }
const ansichtKnopf = () => { document.querySelectorAll('#ansicht button').forEach(x => x.setAttribute('aria-pressed', x.dataset.ansicht === blick.art)); $('#los').hidden = blick.art !== 'innen'; };

/* ---------- Kamera ---------- */
const blick = {art: '3d', az: .62, pol: .88, dist: 7, zx: 0, zz: 0, planD: 1, planX: 0, planZ: 0, ex: 0, ez: 0, gier: 0, neig: -.1};
function blickMitte() { const e = R; blick.az = .62; blick.pol = .88; blick.zoom = 1; blick.zx = blick.zz = 0; blick.planD = 1; blick.planX = blick.planZ = 0; const t = R.oeffnungen.find(o => o.art === 'tuer'), w = t && waende().find(q => q.k === t.wand); const m = w ? [w.a[0] + w.dx * (t.x + t.w / 2) + w.nx * 22, w.a[1] + w.dz * (t.x + t.w / 2) + w.nz * 22] : [e.w / 2, e.l - 20]; blick.ex = m[0]; blick.ez = m[1]; blick.gier = Math.atan2(e.w * .55 - m[0], -(e.l * .3 - m[1])); blick.neig = -.16; blick.winkel = 72; neu(); }
function stelleKamera(B = buehne.clientWidth, H = buehne.clientHeight) {
  const as = B / H, w = R.w / 100, l = R.l / 100, h = R.h / 100;
  kam.aspect = as; kam.up.set(0, 1, 0);
  if (blick.art === '3d') {
    kam.fov = 34; const r = Math.hypot(w, l, h) / 2, half = Math.min(kam.fov * PI / 360, Math.atan(Math.tan(kam.fov * PI / 360) * as)), dist = r / Math.sin(half) * 1.04 * (blick.zoom || 1);
    const z = [w / 2 + blick.zx, h * .42, l / 2 + blick.zz]; kam.position.set(z[0] + dist * Math.sin(blick.pol) * Math.sin(blick.az), z[1] + dist * Math.cos(blick.pol), z[2] + dist * Math.sin(blick.pol) * Math.cos(blick.az)); kam.lookAt(...z);
  } else if (blick.art === 'plan') {
    kam.fov = 14; const rand = B < 700 ? 74 : 0, t = Math.tan(kam.fov * PI / 360), dist = Math.max((l + 1.15) / 2 / t, (w + 1.15) / 2 / t / (as - rand / H)) * blick.planD; kam.up.set(0, 0, -1); const x = w / 2 + blick.planX + rand * dist * t / H, z = l / 2 + blick.planZ; kam.position.set(x, dist + h, z); kam.lookAt(x, 0, z);
  } else { const AH = 1.6; kam.fov = as < 1 ? klemm(blick.winkel * 1.08, 40, 92) : klemm(blick.winkel * .84, 32, 80); kam.position.set(blick.ex / 100, AH, blick.ez / 100); if (lauf.lage) { kam.quaternion.setFromAxisAngle(OBEN, lauf.dreh).multiply(lauf.lage); } else kam.lookAt(kam.position.x + Math.sin(blick.gier) * Math.cos(blick.neig), AH + Math.sin(blick.neig), kam.position.z - Math.cos(blick.gier) * Math.cos(blick.neig)); }
  kam.near = blick.art === 'innen' ? .04 : .3; kam.updateProjectionMatrix(); kam.updateMatrixWorld();
}
function sichtbarkeit(b) {
  const kx = kam.position.x * 100, kz = kam.position.z * 100, zu = {};
  for (const w of b.W) { w.G.visible = blick.art !== '3d' || (kx - w.a[0]) * w.nx + (kz - w.a[1]) * w.nz > 0; zu[w.k] = !w.G.visible; }
  for (const c of auswahl.children) if (c.userData.wand) { c.visible = !zu[c.userData.wand] && blick.art !== 'plan'; const f = 24 / Math.max(gH, 200) * 2 * Math.tan(kam.fov * PI / 360) * 100; for (const s of c.children) if (s.userData.griff) s.scale.set(f, f, 1); }
    else if (c.userData.teilgriffe) { const f = 16 / Math.max(gH, 200) * 2 * Math.tan(kam.fov * PI / 360) * 100; for (const s of c.children) s.scale.set(f * s.userData.griff, f * s.userData.griff, 1); }
  b.decke.visible = blick.art === 'innen'; b.g.traverse(o => { if (o.userData.plan) o.visible = blick.art === 'plan'; });
  for (const [id, o] of b.teile) { const it = (b.d || D).teile.find(t => t.id === id), k = it && def(it); let v = !(clean && k && kleinkram(it)); if (leer && k && !istWanne(it)) v = false; else if (k?.ort === 'wand' && it.t !== 'klappsitz' && blick.art === '3d') { const w = wandVon(it) || naechsteWand(it.x, it.z); v = !(w && zu[w.k]); } if (k?.ort === 'decke' && (blick.art === 'plan' || blick.art === '3d' && !haengtFrei(it))) v = id === gewaehlt; if (o.visible !== v) { o.visible = v; ren.shadowMap.needsUpdate = true; } }
}
const thema = () => { const d = document.documentElement.dataset.theme, dunkel = d ? d === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches; thema.nacht = !!D && nacht(); szene.background = new T.Color(thema.nacht ? '#23282b' : dunkel ? '#33393c' : '#d9d6d0'); neu(); };
let gB = 0, gH = 0;
function zeichne() {
  if (hausAn) return hausZeichne();
  const B = buehne.clientWidth, H = buehne.clientHeight; if (B < 2 || H < 2) return;
  if (B !== gB || H !== gH) { gB = B; gH = H; ren.setSize(B, H, false); }
  stelleKamera(); sichtbarkeit(bau); feinHalt(); ren.render(szene, kam); masszahlen();
}

/* ---------- Feinschliff: Steht das Bild still, wird es über viele Lichtrichtungen gemittelt. Das ergibt weiche Schatten und glatte Kanten. ---------- */
const SCHRITTE = 60, fein = {n: 0, ab: 0, aus: false, zeit: 0};
const feinM = new T.ShaderMaterial({depthTest: false, depthWrite: false, toneMapped: false, uniforms: {a: {value: null}, b: {value: null}, k: {value: 1}}, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform sampler2D a, b; uniform float k; varying vec2 u; void main(){ gl_FragColor = mix(texture2D(a, u), texture2D(b, u), k); }'});
const zeigM = new T.ShaderMaterial({depthTest: false, depthWrite: false, uniforms: {a: {value: null}, b: {value: null}, k: {value: 1}, grund: {value: new T.Color()}}, vertexShader: feinM.vertexShader, fragmentShader: `uniform sampler2D a, b; uniform float k; uniform vec3 grund; varying vec2 u;
  void main(){ vec4 c = mix(texture2D(a, u), texture2D(b, u), k); gl_FragColor = vec4(c.rgb / max(c.a, .001), 1.);
  #include <tonemapping_fragment>
  gl_FragColor.rgb = mix(grund, gl_FragColor.rgb, min(c.a, 1.));
  #include <colorspace_fragment>
  }`});
const tafel = new T.Mesh(new T.PlaneGeometry(2, 2), feinM), tafelSz = new T.Scene(), tafelK = new T.Camera(); tafel.frustumCulled = false; tafelSz.add(tafel);
const wechsel = [0, 1, 2, 3].map(() => new T.WebGLRenderTarget(4, 4, {type: T.HalfFloatType}));   // 0 normales Bild, 1 einzelner Schritt, 2 und 3 Mittelwert
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = i / b | 0; } return r; };
function feinHalt() { if (fein.n) { fein.n = 0; ren.shadowMap.needsUpdate = true; } fein.ab = performance.now() + 160; }
function feinRender(ziel) { const h = szene.background, a = ren.getClearAlpha(); szene.background = null; ren.setClearColor(0, 0); ren.setRenderTarget(ziel); ren.render(szene, kam); ren.setRenderTarget(null); szene.background = h; ren.setClearColor(0, a); }
function feinSchritt(B, H) {   // ein Schritt mehr, danach steht alles wieder wie vorher
  const g = ren.getDrawingBufferSize(new T.Vector2()), n = fein.n;
  if (!n) { for (const t of wechsel) t.setSize(g.x, g.y); if (fein.gut || location.hash === '#fein') raumlichtHolen(); fein.q = quellen(); feinRender(wechsel[0]); }
  const t = lichtWerte().tag / 100, fe = drinnen() && t > .02 && R.oeffnungen.find(o => o.art === 'fenster'), arten = ['sonne', 'himmel', ...(fein.q.length ? ['lampe'] : []), ...(fe ? ['fenster'] : [])], K = arten.length, art = arten[n % K], i = n / K | 0;
  const p = sonne.position.clone(), si = sonne.intensity, hi = himmel.intensity, ziel = sonne.target.position.clone(), r = p.distanceTo(ziel), u = halton(i + 1, 2), v = halton(i + 1, 3) * 2 * PI, li = lampen.map(l => l.intensity);
  himmel.intensity = hi * .4; sonne.intensity = 0; lampen.forEach(l => { l.intensity = 0; });
  if (art === 'himmel') { const c = 1 - .95 * u, s = Math.sqrt(1 - c * c), m = [R.w / 200, .3, R.l / 200]; sonne.target.position.set(...m); sonne.position.set(m[0] + r * s * Math.cos(v), m[1] + r * c, m[2] + r * s * Math.sin(v)); sonne.intensity = hi * 1.3 * K; wandSchatten(false); sonne.color.copy(himmel.color); }   // Licht von überall: dunkle Ecken, weiche Schatten
  else if (art === 'sonne') { const w = Math.sqrt(u) * r * (drinnen() ? .05 : .13); sonne.position.x += w * Math.cos(v); sonne.position.z += w * Math.sin(v); sonne.intensity = si * K; }
  else {
    let q; if (art === 'fenster') { const w = waende().find(w => w.k === fe.wand), x = fe.x + fe.w * (.1 + .8 * u), y = fe.y + (fe.h - (fe.kasten || 0)) * (.1 + .8 * halton(i + 1, 3)); q = {p: new T.Vector3((w.a[0] + w.dx * x + w.nx * 3) / 100, y / 100, (w.a[1] + w.dz * x + w.nz * 3) / 100), dir: new T.Vector3(w.nx, -.25, w.nz), r: 0}; strahler.color.set('#eaf3ff'); strahler.intensity = 3 * t * K; }
    else { const S = fein.q.reduce((a, q) => a + q.s, 0); let z = halton(i + 1, 2) * S; q = fein.q.find(q => (z -= q.s) <= 0) || fein.q[0]; strahler.color.copy(q.f); strahler.intensity = S * 1.35 * K; }
    const j = q.r * Math.sqrt(halton(i + 1, 5)), a = halton(i + 1, 7) * 2 * PI; strahler.position.copy(q.p).add(new T.Vector3(j * Math.cos(a), q.dir.y < -.9 ? 0 : j * Math.sin(a) * .6, j * Math.sin(a))); strahler.target.position.copy(strahler.position).add(q.dir); strahler.shadow.needsUpdate = true;
  }
  strahler.updateMatrixWorld(); strahler.target.updateMatrixWorld(); sonne.shadow.autoUpdate = art === 'sonne' || art === 'himmel';
  ren.shadowMap.needsUpdate = true; kam.setViewOffset(B, H, halton(n + 1, 5) - .5, halton(n + 1, 7) - .5, B, H); feinRender(wechsel[1]); kam.clearViewOffset();
  sonne.position.copy(p); sonne.target.position.copy(ziel); sonne.intensity = si; sonne.color.set('#fff3e2'); sonne.shadow.autoUpdate = true; himmel.intensity = hi; strahler.intensity = 0; lampen.forEach((l, i) => { l.intensity = li[i]; }); if (art === 'himmel') wandSchatten(drinnen() && R.oeffnungen.some(o => o.art === 'fenster'));
  const alt = wechsel[2 + n % 2], ziel2 = wechsel[2 + (n + 1) % 2]; tafel.material = feinM; feinM.uniforms.a.value = alt.texture; feinM.uniforms.b.value = wechsel[1].texture; feinM.uniforms.k.value = 1 / (n + 1); ren.setRenderTarget(ziel2); ren.render(tafelSz, tafelK); ren.setRenderTarget(null);
  fein.n = n + 1; const q = Math.min(1, fein.n / 20); tafel.material = zeigM; zeigM.uniforms.a.value = wechsel[0].texture; zeigM.uniforms.b.value = ziel2.texture; zeigM.uniforms.k.value = q * q * (3 - 2 * q); zeigM.uniforms.grund.value.copy(szene.background); ren.render(tafelSz, tafelK);
}
function feinTakt(t) {
  if (fein.aus || !bau || zug || kneif || document.hidden || fein.n >= SCHRITTE || t < fein.ab) return;
  const g = ren.getDrawingBufferSize(new T.Vector2()); if (g.x * g.y > 6e6) return;
  if (fein.n === 1) fein.zeit = t; if (fein.n === 3 && t - fein.zeit > 360 && location.hash !== '#fein') { fein.aus = true; neu(); return; } if (fein.n === 4 && !fein.gut) { fein.gut = 1; neu(); return; }   // schnell genug: noch einmal mit Raumspiegelung; zu langsames Gerät: normales Bild behalten
  try { feinSchritt(gB, gH); } catch { fein.aus = true; neu(); }
}
function takt(t) { requestAnimationFrame(takt); if (mappeLaeuft) return; if (!hausAn) laufTakt(t); if (raumNeu && bau) { raumNeu = false; zeigeRaum(); } if (schmutzig && bau && !document.hidden) { schmutzig = false; zeichne(); } else if (hausAn) { if (hSchmutz) { hSchmutz = false; hausZeichne(); } } else if (!schlange.length) feinTakt(performance.now()); bilderHolen(); }
const roBuehne = new ResizeObserver(neu); roBuehne.observe(buehne);

/* ---------- Auswahlrahmen und Maße ---------- */
const linieM = new T.LineBasicMaterial({color: '#1c7f9e', depthTest: false, transparent: true}), rotM = new T.LineBasicMaterial({color: '#d2481f', depthTest: false, transparent: true});
let striche = [];
function markiere() {
  auswahl.children.slice().forEach(c => { auswahl.remove(c); c.traverse(o => { if (o.isSprite) o.material.dispose(); else o.geometry?.dispose(); }); }); striche = []; zeichneZone(); zeichneStrecken(); zeichneTeilgriffe(); { const q = tab === 'licht' && !gewaehlt && lampeAuf && teil(lampeAuf); if (q && !q.aus) { const o = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(wert(q, 'w') + 4, wert(q, 'h') + 4, wert(q, 'd') + 4)), linieM), n = nischenplatz(q); o.position.set(q.x + (n?.x || 0), hoehe(q) + wert(q, 'h') / 2, q.z + (n?.z || 0)); o.rotation.y = q.rot * PI / 180; o.renderOrder = 9; auswahl.add(o); } }
  const it = gewaehlt && teil(gewaehlt); if (it) {
    const w = wert(it, 'w'), h = wert(it, 'h'), d = wert(it, 'd'), r = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(w + 1.5, h + 1.5, d + 1.5)), kollision(it) ? rotM : linieM); const np = nischenplatz(it); r.position.set(it.x + (np?.x || 0), hoehe(it) + h / 2, it.z + (np?.z || 0)); r.rotation.y = it.rot * PI / 180; r.renderOrder = 9; auswahl.add(r);
    if (it.rot % 90 === 0) { const k = kiste(it), y = Math.max(hoehe(it), 2), pts = []; for (const s of ['links', 'rechts', 'vorne', 'hinten']) { const a = abstand(it, s); if (a.d < 1.5) continue; const p = [a.x > 0 ? k.x1 : a.x < 0 ? k.x0 : it.x, y, a.z > 0 ? k.z1 : a.z < 0 ? k.z0 : it.z], q = [p[0] + a.x * a.d, y, p[2] + a.z * a.d]; pts.push(new T.Vector3(...p), new T.Vector3(...q)); striche.push({p: [(p[0] + q[0]) / 2, y, (p[2] + q[2]) / 2], t: rund(a.d)}); } if (pts.length) { const l = new T.LineSegments(new T.BufferGeometry().setFromPoints(pts), linieM); l.renderOrder = 9; auswahl.add(l); } }
  }
  neu();
}
/* ---------- Maße an den Wänden: jedes freie Stück zwischen Ecken, Möbeln und Tür ---------- */
const istWanne = it => def(it).k === 3 && !def(it).lose;
function freieStrecken() {
  const steht = da().filter(it => { const k = def(it); return (!leer || istWanne(it)) && !k.flach && !['decke', 'auf'].includes(k.ort) && !(k.ort === 'wand' && (hoehe(it) >= 80 || wert(it, 'd') < 5)); }).map(kiste);
  return waende().flatMap(w => {
    const zu = R.oeffnungen.filter(o => o.art === 'tuer' && o.wand === w.k).map(o => [o.x, o.x + o.w]);
    for (const k of steht) { const e = [[k.x0, k.z0], [k.x1, k.z1]].map(([x, z]) => [(x - w.a[0]) * w.dx + (z - w.a[1]) * w.dz, (x - w.a[0]) * w.nx + (z - w.a[1]) * w.nz]), t = [e[0][0], e[1][0]].sort((p, q) => p - q), n = [e[0][1], e[1][1]].sort((p, q) => p - q); if (n[0] < 12 && n[1] > 1 && t[1] > 1 && t[0] < w.len - 1) zu.push(t); }   // steht an dieser Wand
    const l = []; let ab = 0; for (const [p, q] of [...zu.sort((p, q) => p[0] - q[0]), [w.len, w.len]]) { if (p - ab >= 3) l.push([ab, p]); ab = Math.max(ab, q); }
    return l.filter(([p, q]) => q - p < w.len - 1).map(([p, q]) => ({w, p, q}));
  });
}
const streckeM = new T.LineBasicMaterial({color: '#c2410c', depthTest: false, transparent: true});
let strecken = [];
function zeichneStrecken() {
  strecken = []; if (!platz) return; const pkt = [], ort = (w, t, n) => [w.a[0] + w.dx * t + w.nx * n, 2, w.a[1] + w.dz * t + w.nz * n], strich = (a, b) => pkt.push(new T.Vector3(...a), new T.Vector3(...b));
  for (const {w, p, q} of freieStrecken()) { for (const n of [5.6, 6, 6.4]) strich(ort(w, p, n), ort(w, q, n)); for (const t of [p + .4, q - .4]) strich(ort(w, t, 1), ort(w, t, 11)); strecken.push({orte: [6, 20, 34, 48].map(n => ort(w, (p + q) / 2, n)), t: rund(q - p)}); }
  if (pkt.length) { const l = new T.LineSegments(new T.BufferGeometry().setFromPoints(pkt), streckeM); l.renderOrder = 9; auswahl.add(l); }
}
function setzePlatz(an) { platz = an; document.querySelectorAll('[data-platz]').forEach(k => k.setAttribute('aria-pressed', an)); if (an) { waehle(null); if (blick.art !== 'plan') document.querySelector('[data-ansicht=plan]').click(); if (klein()) { $('#app').classList.add('zu'); reiter(); } } tippsZeigen(); markiere(); }
function setzeLeer(an) { leer = an; document.querySelectorAll('[data-leer]').forEach(k => k.setAttribute('aria-pressed', an)); if (an && gewaehlt && !istWanne(teil(gewaehlt))) waehle(null); ren.shadowMap.needsUpdate = true; markiere(); }
function masszahlen() {
  const M = [...striche.map(s => [s.p, s.t + ' cm', '']), ...strecken.sort((a, b) => b.t - a.t).map(s => [s.orte[0], s.t, 'strecke', s.orte])];
  if (blick.art === 'plan' || platz && blick.art === '3d') for (const w of waende()) M.push([[(w.a[0] + w.b[0]) / 2 - w.nx * 22, 0, (w.a[1] + w.b[1]) / 2 - w.nz * 22], rund(w.len) + ' cm', 'raum']);
  const box = $('#masse'); while (box.children.length < M.length) box.append(document.createElement('div')); while (box.children.length > M.length) box.lastChild.remove();
  const px = p => { const v = new T.Vector3(p[0] / 100, p[1] / 100, p[2] / 100).project(kam); return {x: (v.x + 1) / 2 * gB, y: (1 - v.y) / 2 * gH, weg: v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1}; }, belegt = [];
  const stelle = ([p, t, k, orte], i) => { let q = px(p); if (orte) q = orte.map(px).find(o => !belegt.some(b => Math.abs(b.x - o.x) < b.b + 17 && Math.abs(b.y - o.y) < 21)) || q; const e = box.children[i]; e.className = 'mass ' + k; e.textContent = t; e.style.display = q.weg ? 'none' : ''; e.style.left = klemm(q.x, 30, gB - 30) + 'px'; e.style.top = klemm(q.y, 14, gH - 14) + 'px'; if (!q.weg) belegt.push({...q, b: k === 'strecke' ? 17 : 32}); };
  M.forEach((q, i) => { if (!q[3]) stelle(q, i); }); M.forEach((q, i) => { if (q[3]) stelle(q, i); });   // die freien Stücke weichen den Wandlängen aus
}

/* ---------- Zeigen, Ziehen, Drehen, Zoomen ---------- */
const strahl = new T.Raycaster(), finger = new Map(); let zug = null, kneif = null;
const richte = e => { const r = ren.domElement.getBoundingClientRect(); strahl.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), kam); };
const sichtbar = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
function treffer(e) { richte(e); const h = strahl.intersectObject(bau.g, true).filter(x => sichtbar(x.object)); const f = h.find(x => !x.object.userData.durch && !x.object.isLine) || null; if (!f) return {}; let o = f.object; while (o && !o.userData.id) o = o.parent; return {id: o?.userData.id, o: f.object, uv: f.uv, p: f.point.multiplyScalar(100), wand: f.object.userData.wand, stelle: f.object.userData.stelle, boden: f.object.userData.boden}; }
const ebene = y => { const v = new T.Vector3(); return strahl.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -y / 100), v) && v.multiplyScalar(100); };
function aufWand() { let best; for (const w of bau.W) { if (!w.G.visible) continue; const v = new T.Vector3(), pl = new T.Plane().setFromNormalAndCoplanarPoint(new T.Vector3(w.nx, 0, w.nz), new T.Vector3(w.a[0] / 100, 0, w.a[1] / 100)); if (strahl.ray.direction.dot(pl.normal) >= 0 || !strahl.ray.intersectPlane(pl, v)) continue; v.multiplyScalar(100); const t = (v.x - w.a[0]) * w.dx + (v.z - w.a[1]) * w.dz, aus = Math.max(0, -t, t - w.len) + Math.max(0, -v.y, v.y - R.h); if (!best || aus < best.aus) best = {w, t, y: v.y, aus}; } return best; }

const sitzIn = it => { if (it.t !== 'duschefront') return []; const k = kiste(it); return D.teile.filter(q => q.t === 'klappsitz' && q.x > k.x0 && q.x < k.x1 && q.z > k.z0 && q.z < k.z1); };   // der Klappsitz gehört zur Dusche, in der er hängt
function ziehStart(it, e) {
  const o = def(it).ort; richte(e); zug = {id: it.id, vorher: JSON.stringify([D, R]), mit: [], auf0: it.auf?.id}; if (stellbar(it) && (o === 'auf' || it.auf)) { const np = nischenplatz(it), b = new T.Vector3(it.x + (np?.x || 0), hoehe(it), it.z + (np?.z || 0)).multiplyScalar(.01).project(kam), r = ren.domElement.getBoundingClientRect(); zug.drauf = [(b.x + 1) / 2 * r.width + r.left - e.clientX, (1 - b.y) / 2 * r.height + r.top - e.clientY]; }
  if (o === 'wand' && blick.art !== 'plan') { const a = aufWand(), w = wandVon(it); zug.wand = 1; zug.dt = 0; zug.dy = 0; if (a && w && a.w.k === w.k) { zug.dt = w.t - a.t; zug.dy = hoehe(it) - a.y; } }
  else { zug.y = o === 'decke' ? deckeBei(it.x, it.z) : hoehe(it) + (blick.art === 'plan' ? wert(it, 'h') : 0); const p = ebene(zug.y); zug.dx = p ? it.x - p.x : 0; zug.dz = p ? it.z - p.z : 0;
    const k = kiste(it); if (o !== 'auf') zug.mit = da().filter(q => def(q).ort === 'auf' && !q.auf && q.y > 0 && Math.abs(q.y - k.y1) < 14 && q.x > k.x0 && q.x < k.x1 && q.z > k.z0 && q.z < k.z1).concat(sitzIn(it)).map(q => ({q, a: it.rot, r: q.rot, x: q.x - it.x, z: q.z - it.z})); for (const q of obendrauf(it.id)) if (traeger(q) && !zug.mit.some(m => m.q === q)) zug.mit.push({q, a: it.rot, r: q.rot, x: q.x - it.x, z: q.z - it.z}); }
}
function rasteSeiten(it) {   // Kante an Kante mit Nachbarn
  if (it.rot % 90) return; const k = kiste(it);
  for (const o of da()) { if (o === it || belanglos(o) || (def(o).ort === 'wand') !== (def(it).ort === 'wand')) continue; const q = kiste(o), nz = k.z0 < q.z1 && k.z1 > q.z0, nx = k.x0 < q.x1 && k.x1 > q.x0;
    const w = wandVon(it), laengsX = !w || Math.abs(w.dx) > .5, laengsZ = !w || Math.abs(w.dz) > .5;
    if (nz && laengsX) { if (Math.abs(k.x0 - q.x1) < 4) { it.x += q.x1 - k.x0; return; } if (Math.abs(k.x1 - q.x0) < 4) { it.x += q.x0 - k.x1; return; } }
    if (nx && laengsZ) { if (Math.abs(k.z0 - q.z1) < 4) { it.z += q.z1 - k.z0; return; } if (Math.abs(k.z1 - q.z0) < 4) { it.z += q.z0 - k.z1; return; } } }
}
function ziehen(e) {
  const it = teil(zug.id); if (!it) return; richte(e); const o = def(it).ort;
  if (zug.wand) { const a = aufWand(); if (!a) return; anWand(it, a.w, rund(a.t + zug.dt)); it.y = klemm(rund(a.y + zug.dy), 0, deckeFuer(it) - wert(it, 'h')); rasteSeiten(it); }
  else if (zug.drauf && (richte({clientX: e.clientX + zug.drauf[0], clientY: e.clientY + zug.drauf[1]}), aufFlaeche(it, strahl.ray))) {}
  else {
    if (zug.drauf) { vomTraeger(it); zug.y = zug.dx = zug.dz = 0; const np = nischenplatz(it), q = np && ebene(np.y); if (q && naechsteWand(q.x, q.z).n < 12) zug.y = np.y; }
    const p = ebene(zug.y); if (!p || Math.hypot(p.x - R.w / 2, p.z - R.l / 2) > 3000) return; let x = p.x + zug.dx, z = p.z + zug.dz;
    if (o === 'wand') { const w = naechsteWand(x, z); anWand(it, w, rund(w.t)); }
    else { it.x = rund(x); it.z = rund(z);
      if (def(it).rueck) { const w = naechsteWand(x, z), d = wert(it, 'd') / 2; if (w && w.n < d + 16) anWand(it, w, rund(w.t)); }
      einhalten(it); if (o !== 'decke' && o !== 'auf' && !def(it).flach) rasteSeiten(it); einhalten(it); }
  }
  for (const m of zug.mit) { const a = (it.rot - m.a) * PI / 180; m.q.x = it.x + m.x * Math.cos(a) + m.z * Math.sin(a); m.q.z = it.z - m.x * Math.sin(a) + m.z * Math.cos(a); if (m.q.t === 'klappsitz' || m.q.auf) m.q.rot = (m.r + it.rot - m.a + 720) % 360; einhalten(m.q); }
  absetzen(); zug.bewegt = 1; for (const t of D.teile) { const b = bau.teile.get(t.id); if (b) stelleHin(b, t); } if (leuchtet(it)) lichtSetzen(); if (def(it).k === 2 && D.dusche) raumNeu = true; ren.shadowMap.needsUpdate = true; markiere();
}
const cv = ren.domElement;
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => {
  try { cv.setPointerCapture(e.pointerId); } catch {}
  finger.set(e.pointerId, {x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: Date.now(), knopf: e.button});
  if (finger.size === 2) { if (zug?.zone === 'malt') zonenAbbruch(); if (zug?.zone === 'pinsel') { const v = zug.vorher; zug = null; clearTimeout(flottUhr); [D] = JSON.parse(v); zeigeRaum(); } if (zug?.bewegt) ziehEnde(); zug = null; const [a, b] = [...finger.values()]; kneif = {d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2}; return; }
  if (finger.size > 2 || e.button) return;
  const t = treffer(e), it = t.id && teil(t.id); finger.get(e.pointerId).treffer = t;
  if (lauf.an || pipette || drauf || uebertrag) return; if (gewaehlt && teilgriffStart(e)) return; if (!zusatz(e) && zonenStart(e, t) || malt) return; if (it && t.id === gewaehlt) ziehStart(it, e);   // nur ein schon ausgewähltes Teil lässt sich ziehen, sonst dreht sich die Ansicht
  else if (gewaehlt && e.pointerType !== 'mouse') { const g = bau.teile.get(gewaehlt), s = teil(gewaehlt); if (s && def(s).ort === 'auf' && g && strahl.ray.intersectsBox(new T.Box3().setFromObject(g).expandByScalar(.05))) ziehStart(s, e); }
});
cv.addEventListener('pointermove', e => {
  const f = finger.get(e.pointerId); if (!f) return; const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY;
  if (kneif && finger.size === 2) { const [a, b] = [...finger.values()], d = Math.hypot(a.x - b.x, a.y - b.y), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2; zoome(kneif.d / Math.max(d, 1)); schiebe(x - kneif.x, y - kneif.y); kneif = {d, x, y}; return; }
  if (finger.size > 1) return;
  if (!f.weit && Math.hypot(e.clientX - f.x0, e.clientY - f.y0) < (e.pointerType === 'mouse' ? 4 : 9)) return;
  f.weit = 1;
  if (zug) return zug.zone === 'teil' ? teilgriffZug(e) : zug.zone === 'pinsel' ? pinselZug(e) : zug.zone ? zonenZug(e) : ziehen(e);
  if (f.knopf === 2 || blick.art === 'plan') return schiebe(dx, dy);
  if (blick.art === '3d') { blick.az -= dx * .007; blick.pol = klemm(blick.pol - dy * .006, .12, 1.5); } else if (lauf.lage) lauf.dreh += dx * .0045; else { blick.gier -= dx * .0045; blick.neig = klemm(blick.neig + dy * .004, -1.2, 1.1); } neu();
});
function nichtsMehr() {   // alles abwählen, laufendes Werkzeug beenden
  const w = uebertrag ? 'ueberaus' : drauf ? 'draufaus' : pipette ? 'pipaus' : malt ? 'malenaus' : ''; if (w) TUN[w](); else if (pinsel) pinselAus(); mehrfach = []; zone = null; wandwahl = 'alle'; lampeAuf = ''; fwAuf = ''; misch = null; if (gewaehlt) waehle(null); else { male(); leiste(); markiere(); } neu();
}
const los = e => {
  const f = finger.get(e.pointerId); if (!f) return; finger.delete(e.pointerId); if (kneif) { if (!finger.size) { kneif = null; if (gewaehlt && !lauf.an) markiere(); } return; }
  if (!f.weit && !zug && !lauf.an && e.type === 'pointerup' && f.treffer && !f.treffer.o) return nichtsMehr();   // daneben, ins Leere
  if (uebertrag) { if (!f.weit && e.type === 'pointerup') uebertragTreffer(f.treffer || {}); zug = null; return; }
  if (drauf) { if (!f.weit && e.type === 'pointerup') draufTreffer(e, f.treffer || {}); zug = null; return; }
  if (pipette) { if (!f.weit && e.type === 'pointerup') pipetteTreffer(f.treffer || {}); zug = null; return; } if (zug?.zone === 'pinsel') return pinselEnde(); if (zug?.bewegt) ziehEnde(); else if (pinsel) {} else if (malt) { if (!f.weit && !lauf.an) meldung('Finger auf die Wand legen und ziehen'); } else if (!f.weit && e.type === 'pointerup' && f.treffer) {
    const t = f.treffer; if (lauf.an) { if (t.boden) { blick.ex = klemm(t.p.x, 16, R.w - 16); blick.ez = klemm(t.p.z, 16, R.l - 16); neu(); } } else if (t.id && t.id === gewaehlt) { const b = bausteinTreffer(teil(t.id), t); if (b && tab === 'teil') { fwAuf = b; misch = null; male(); $(`[data-fw="${CSS.escape(b)}"]`)?.scrollIntoView({block: 'nearest', behavior: 'smooth'}); } else if (!b && e.pointerType !== 'mouse') waehle(null); } else if (t.id) waehle(t.id);
    else { if (!gewaehlt && blick.art === 'innen' && t.boden) { blick.ex = klemm(t.p.x, 15, R.w - 15); blick.ez = klemm(t.p.z, 15, R.l - 15); neu(); } if (tab === 'flaechen' && (t.wand || t.boden)) { flaecheAntippen(t, zusatz(e)); if (!gewaehlt) { male(); leiste(); markiere(); } } waehle(null); }
  }
  zug = null; if (f.weit && gewaehlt && !lauf.an) markiere();   // Griffe neu setzen, die Ansicht hat sich gedreht
};
cv.addEventListener('pointerup', los); cv.addEventListener('pointercancel', los);
function ziehEnde() { if (zug.zone === 'teil') { const v = zug.vorher, it = teil(zug.id); zug = null; clearTimeout(flottUhr); zeigeTeil(it); if (def(it).k === 2 && D.dusche) zeigeRaum(); merke(v); if (tab === 'teil') male(); return; } if (zug.zone) return zonenEnde(); const v = zug.vorher, zt = teil(zug.id), k = kollision(zt); if (zt?.auf?.id !== zug.auf0) zeigeTeil(zt); merke(v); if (k) meldung(`Überschneidet sich mit: ${def(k).n}`); if (tab === 'teil') male(); }
cv.addEventListener('wheel', e => { e.preventDefault(); const f = e.deltaMode ? 30 : 1, dx = e.deltaX * f, dy = e.deltaY * f; if (e.ctrlKey) zoome(Math.exp(klemm(dy, -40, 40) * .011)); else if (Math.abs(dx) > Math.abs(dy) * 1.2) drehe(klemm(-dx, -60, 60) * .6); else zoome(Math.exp(klemm(dy, -120, 120) * .0014)); }, {passive: false});   // Trackpad: zwei Finger auf und ab oder Aufziehen = Zoom, seitlich = Drehen
let spreiz = 1; cv.addEventListener('gesturestart', e => { e.preventDefault(); spreiz = 1; }); cv.addEventListener('gesturechange', e => { e.preventDefault(); if (!finger.size && e.scale > 0) { zoome(spreiz / e.scale); spreiz = e.scale; } });   // Safari am Mac
function drehe(dx) { if (blick.art === '3d') blick.az -= dx * .007; else if (blick.art === 'plan') schiebe(dx, 0); else if (lauf.lage) return; else blick.gier -= dx * .0045; neu(); }
function zoome(f) { if (blick.art === '3d') blick.zoom = klemm(blick.zoom * f, .25, 1.8); else if (blick.art === 'plan') blick.planD = klemm(blick.planD * f, .25, 1.6); else blick.winkel = klemm(blick.winkel * f, 34, 95); neu(); }
function schiebe(dx, dy) { const m = kam.position.y * Math.tan(kam.fov * PI / 360) * 2 / gH; if (blick.art === 'plan') { blick.planX = klemm(blick.planX - dx * m, -R.w / 150, R.w / 150); blick.planZ = klemm(blick.planZ - dy * m, -R.l / 150, R.l / 150); } else if (blick.art === '3d') { const c = Math.cos(blick.az), s = Math.sin(blick.az), k = .006 * blick.zoom; blick.zx = klemm(blick.zx - (dx * c + dy * s) * k, -R.w / 130, R.w / 130); blick.zz = klemm(blick.zz + (dx * s - dy * c) * k, -R.l / 130, R.l / 130); } neu(); }

/* ========== Änderungen, Rückgängig, Speichern ========== */
function merke(vorher) {   // nach jeder abgeschlossenen Änderung
  const jetzt = JSON.stringify([D, R]); if (jetzt === vorher) return;
  undo.push(vorher); if (undo.length > 80) undo.shift(); redo = []; stand = jetzt; sichern(vorher.slice(vorher.lastIndexOf('{"v":')) !== jetzt.slice(jetzt.lastIndexOf('{"v":')));
}
function sichern(raumNeu) {
  if (vorlage(offen)) { const n = vorlage(offen).name; let name = n === 'Komplett leer' ? 'Mein Entwurf' : n + ', angepasst', i = 2; const da = new Set(hierEigene().map(e => e.name)); while (da.has(name)) name = name.replace(/ \d+$/, '') + ' ' + i++; offen = neuerEntwurf(name, null).id; }
  const e = eigene.get(offen); e.d = kopie(D); e.t = Date.now(); delete bilder['v' + offen]; if (raumNeu) R.neu = 1;
  schreibeLokal(); kopf(); tippsZeigen();
}
function zustand() { merkR(); const {neu: _, ...r} = haus; zuletzt[hier] = offen; return {raum: r, offen, eigene: [...eigene.values()], ...(raeume.size && {raeume: [...raeume.values()], zuletzt}), ...(HP && {hausplan: HP})}; }
function schreibeLokal() { speicherbar = ablage.schreib(zustand()); }
function springe(von, nach) { if (!von.length) return; nach.push(JSON.stringify([D, R])); const [d, r] = JSON.parse(von.pop()), raumNeu = JSON.stringify(r) !== JSON.stringify(R); D = d; R = r; if (!teil(gewaehlt)) gewaehlt = null; if (!stueckDa()) zone = null; mehrfach = []; uebertrag = null; stand = JSON.stringify([D, R]); zeigeAlles(); sichern(raumNeu); leiste(); male(); }
function aendere(f, wie = 'teil') { const v = JSON.stringify([D, R]); f(); fertig(wie); merke(v); }
function fertig(wie) { absetzen(); const it = teil(gewaehlt); if (D.dusche && it && def(it).k === 2 && ['teil', 'lage', undefined].includes(wie)) { einhalten(it); if (wie === 'teil') zeigeTeil(it); return zeigeRaum(); } if (wie === 'raum') zeigeRaum(); else if (wie === 'alles') zeigeAlles(); else if (wie === 'teil' && it) { einhalten(it); zeigeTeil(it); ruecke(); } else ruecke(); }
function raumWechsel(id) {
  merkR(); aufgaben.clear(); zuletzt[hier] = offen; hier = id; R = raumR(id); for (let i = schlange.length; i--;) if (schlange[i][0][0] === 'v') { delete bilder[schlange[i][0]]; schlange.splice(i, 1); }   // offene Vorschaubilder gehören zum alten Raum
  wandwahl = 'alle'; filter = -1; suche = ''; raumAuf = ''; if (tab === 'teil' || tab === 'kosten' && !R.kosten) tab = 'entwuerfe'; if (platz) setzePlatz(false); leer = false; document.querySelectorAll('[data-leer]').forEach(k => k.setAttribute('aria-pressed', false)); blickMitte();
}
function raumOeffnen(id) {   // den zuletzt offenen Entwurf des Raums zeigen
  const l = [...eigene.values()].filter(e => raumVon(e) === id).sort((a, b) => b.t - a.t), z = zuletzt[id], e = l.find(e => e.id === z) || l[0]; if (id === HAUS && (vorlage(z) || !e)) return oeffne(vorlage(z) ? z : 't-nord');
  oeffne(e ? e.id : neuerEntwurf('Leer', leererEntwurf(), {raum: id}).id);
}
const leererEntwurf = () => saubererEntwurf({boden: {fl: 'eiche'}, sitzfrei: true});
function oeffne(id) { const ziel = raumVon(eigene.get(id)); if (ziel !== hier && raumR(ziel)) raumWechsel(ziel); offen = id; zone = null; malt = false; pinsel = pipette = misch = null; mehrfach = []; uebertrag = null; D = ladeEntwurf(id); gewaehlt = null; undo = []; redo = []; stand = JSON.stringify([D, R]); merkeAnfang(); zeigeAlles(); schreibeLokal(); kopf(); leiste(); tippsZeigen(); }

/* ---------- Früher lagen Entwürfe auch im Claude-Konto. Sie werden einmal auf das Gerät geholt, danach braucht es kein Konto ---------- */
async function altesHolen() {
  const GE = 'badplaner-geholt'; let schon; try { schon = localStorage.getItem(GE); } catch {} if (schon || !window.claude?.use) return; const db = await window.claude.use('db').catch(() => null); if (!db) return;
  const hol = q => new Promise(r => { let ab; const zeit = setTimeout(() => { ab?.(); r(null); }, 15000); ab = q.onSnapshot(s => { if (s.metadata?.fromCache) return; clearTimeout(zeit); setTimeout(() => ab?.()); r(s); }, () => { clearTimeout(zeit); r(null); }); });
  const [e, z] = await Promise.all([hol(db.collection('entwuerfe')), hol(db.doc('raum/aktuell'))]); if (!e) return; let n = 0;
  for (const q of e.docs) { const w = q.data(), l = eigene.get(q.id); if (!saubereId(q.id) || !w?.d || l && l.t >= w.t) continue; eigene.set(q.id, {id: q.id, name: saubererName(w.name, 'Entwurf'), d: saubererEntwurf(w.d), t: zahl(w.t, 0, 9e15, 0)}); delete bilder['v' + q.id]; if (q.id === offen && !undo.length && !zug) { D = ladeEntwurf(offen); stand = JSON.stringify([D, R]); zeigeAlles(); } n++; }
  const w = z?.exists && z.data(); merkR(); if (w && frisch && (w.v ?? 0) >= RAUM.v) { haus = saubererRaum(w); if (hier === HAUS) { R = haus; raumFrisch(); } }
  if (schreibeLokal() !== false && speicherbar) try { localStorage.setItem(GE, '1'); } catch {} if (n) { kopf(); if (tab === 'entwuerfe') male(); }
}
let frisch = false;   // auf diesem Gerät war noch nichts gespeichert
function raumFrisch() { D = einpassen(D); stand = JSON.stringify([D, R]); zeigeAlles(); blickMitte(); schreibeLokal(); reiter(); tippsZeigen(); if (tab === 'raum' || tab === 'kosten') male(); }

/* ========== Oberfläche ========== */
const I = {ab: '<path d="m6 9 6 6 6-6"/>', haken: '<path d="m5 13 4 4L19 7"/>', drauf: '<path d="M12 3v9M8 8.500l4 4 4-4M4 16h16M6 16v5M18 16v5"/>', haus: '<path d="M3 11 12 4l9 7M5 10v10h14V10M10 20v-6h4v6"/>', baum: '<path d="M12 21v-7M12 14a5 5 0 0 1-3-9 4 4 0 0 1 7 1 4.5 4.5 0 0 1-1 8zM8 21h8"/>', zurueckpfeil: '<path d="M19 12H5M11 6l-6 6 6 6"/>', pipette: '<path d="m14 6 4 4M12 8l4 4-8 8H4v-4zM15 5l2-2 4 4-2 2"/>', radierer: '<path d="m4 15 9-9 7 7-7 7H9zM8 11l7 7M13 20h8"/>', pinsel: '<path d="M14 10 20 4M14 10l-4-1-5 6 4 4 6-5zM5 15l-1 5 5-1"/>', pdf: '<path d="M6 3h8l5 5v13H6zM14 3v5h5M9 13h7M9 17h7"/>', bild: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m4 18 6-5 3 3 3-3 5 4"/>', senden: '<path d="M21 3 10 14M21 3l-7 18-4-7-7-4z"/>', oeffnen: '<path d="M3 19V6h6l2 2h10v11zM12 11v5M9.5 13.5 12 11l2.5 2.5"/>', licht: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>', malen: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M9 9h6v6H9z"/>', entwuerfe: '<rect x="3" y="4" width="18" height="14" rx="2"/><path d="m3 15 5-5 5 5 3-3 5 5"/>', einbauen: '<path d="M12 5v14M5 12h14"/>', flaechen: '<path d="M4 4h16v16H4zM4 12h16M12 4v8M8 12v8M16 12v8"/>', raum: '<path d="M4 20V4h16v16zM4 9h3M4 14h3M10 4v3M15 4v3"/>', kosten: '<path d="M17 6.5A6.5 6.5 0 1 0 17 17.5M4 10.5h9M4 13.5h8"/>', teil: '<path d="M4 8h10M18 8h2M4 16h2M10 16h10"/><circle cx="16" cy="8" r="2"/><circle cx="8" cy="16" r="2"/>', drehen: '<path d="M20 11a8 8 0 1 0-2.3 6.3M20 5v6h-6"/>', doppelt: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>', weg: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', tausch: '<path d="M7 4 3 8l4 4M3 8h14M17 12l4 4-4 4M21 16H7"/>', zu: '<path d="m6 6 12 12M18 6 6 18"/>', punkte: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'};
const icon = n => `<svg class="i" viewBox="0 0 24 24">${I[n]}</svg>`;
const klein = () => matchMedia('(max-width:860px)').matches;
let mt; function meldung(t) { const m = $('#meldung'); m.textContent = t; m.classList.add('an'); clearTimeout(mt); mt = setTimeout(() => m.classList.remove('an'), 2600); }
function kopf() {
  if (hausAn) return hausKopf();
  const e = eigene.get(offen), v = vorlage(offen); $('#titel b').textContent = v?.name || e?.name || 'Entwurf';
  $('#titel span').textContent = (raeume.size ? raumName(hier) + ' · ' : '') + (v ? 'Vorlage. Änderungen werden dein eigener Entwurf' : speicherbar ? 'Gespeichert auf diesem Gerät' : 'Nicht gespeichert: Browser erlaubt es nicht');
  $('#zurueck').disabled = !undo.length; $('#vor').disabled = !redo.length;
}
function reiter() { if (hausAn) return hausReiter(); const l = [['entwuerfe', 'Entwürfe'], ['einbauen', 'Einbauen'], ['flaechen', 'Flächen'], ['licht', 'Licht'], ['raum', 'Raum'], ...(R.kosten ? [['kosten', 'Kosten']] : [])]; if (tab === 'kosten' && !R.kosten) tab = 'raum'; $('#reiter').innerHTML = l.map(([k, n]) => `<button role="tab" data-tab="${k}" aria-selected="${tab === k && !$('#app').classList.contains('zu')}">${icon(k)}${n}</button>`).join(''); }
function geheZu(t) { $('#meldung').classList.remove('an'); const a = $('#app'); if (klein() && tab === t && !a.classList.contains('zu')) a.classList.add('zu'); else { a.classList.remove('zu'); tab = t; $('#blatt').scrollTop = 0; } malt = false; pinsel = pipette = null; if (t !== 'flaechen') { zone = null; mehrfach = []; uebertrag = null; } male(); reiter(); leiste(); markiere();  leiste(); }
function tippsZeigen() { const t = platz ? [] : pruefen(); $('#hinweis').innerHTML = (platz ? '<div class="chip"><i></i>frei an der Wand, in cm</div>' : '') + (R.beispiel ? '<div class="chip">Maße noch prüfen</div>' : '') + (t.length ? `<button class="chip" id="tipps">${t.length === 1 ? '1 Tipp' : t.length + ' Tipps'} ansehen</button>` : ''); }
function leiste() {
  const l = $('#leiste'), it = teil(gewaehlt), z = tab === 'flaechen' && zoneObj(), b = (a, i, n) => `<button data-tun="${a}">${icon(i)}${n}</button>`; l.hidden = !it && !z && !malt && !pinsel && !pipette && !uebertrag; l.classList.toggle('immer', !!(malt || pinsel || pipette || drauf || uebertrag)); if (l.hidden) return;
  if (uebertrag) { l.innerHTML = `<b>Tippe an, was genauso aussehen soll</b><div>${b('ueberalle', 'flaechen', 'Alle Wände')}${b('ueberaus', 'haken', 'Fertig')}</div>`; return; }
  if (drauf && it) { l.innerHTML = `<b>Tippe an, worauf es stehen soll</b><div>${b('draufaus', 'zu', 'Abbrechen')}</div>`; return; }
  if (pipette) { l.innerHTML = `<b>Tippe auf die Farbe, die du haben willst</b><div>${b('pipaus', 'zu', 'Abbrechen')}</div>`; return; }
  if (pinsel) { l.innerHTML = `<b>${pinsel.art === 'weg' ? 'Radierer: über die Fliesen wischen' : 'Auftragen: ' + esc(FLIESEN[pinsel.fl].n)}</b><div class="pinselleiste">${[['fein', 'Fein'], ['fliese', 'Fliese'], ['breit', 'Breit']].map(([k, n]) => `<button data-pinselgr="${k}" aria-pressed="${pinsel.gr === k}">${n}</button>`).join('')}${pinsel.art === 'weg' ? b('auftragen', 'pinsel', 'Auftragen') : b('radierer', 'radierer', 'Radieren')}${b('pinselaus', 'zu', 'Fertig')}</div>`; return; }
  if (malt) { l.innerHTML = `<b>Zieh ein Rechteck, auch um die Ecke</b><div>${b('malenaus', 'zu', 'Abbrechen')}</div>`; return; }
  if (!it) { l.innerHTML = `<b>${z.g ? 'Bereich um die Ecke' : 'Bereich an der ' + esc(wandN(wandwahl))}</b><div>${b('zoneauf', 'teil', 'Anpassen')}${b('malen', 'malen', 'Neuer')}${b('zoneweg', 'weg', 'Weg')}</div>`; return; }
  const k = def(it);
  l.innerHTML = `<b>${esc(k.n)}</b><div>${klein() || tab !== 'teil' ? b('anpassen', 'teil', 'Anpassen') : ''}${stellbar(it) ? b('draufan', 'drauf', 'Draufstellen') : ''}${k.ort === 'wand' ? '' : b('drehen', 'drehen', 'Drehen')}${b('doppelt', 'doppelt', 'Kopie')}${b('weg', 'weg', 'Weg')}</div>`;
}
let tabVorher = 'einbauen';
function waehle(id, still) {   // neben dem Bad ist Platz: dort öffnen sich gleich die Einstellungen
  const auf = id && !still && !klein() && tab !== 'teil'; if (gewaehlt === id && !auf) return; gewaehlt = id; if (drauf !== id) drauf = null; if (id) uebertrag = null; if (id) { malt = false; pinsel = null; mehrfach = []; } if (auf) { tabVorher = tab; tab = 'teil'; $('#blatt').scrollTop = 0; reiter(); } markiere(); if (tab === 'teil') { if (!id) { tab = tabVorher; reiter(); } male(); } leiste(); if (id && !still && !waehle.erklaert) { waehle.erklaert = 1; meldung(glasVon(teil(id)) || teil(id)?.t === 'glaswand' ? 'Am Pfeil ziehen macht das Glas breiter' : 'Jetzt ziehen zum Verschieben'); } }

/* ---------- Kleine Vorschaubilder, nacheinander gerendert ---------- */
const bilder = {}, schlange = [];
const aufgaben = new Map(), seher = new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { const k = e.target.dataset.bild; seher.unobserve(e.target); if (k && !bilder[k] && aufgaben.has(k)) { bilder[k] = 'offen'; schlange.push([k, aufgaben.get(k)]); } } }, {rootMargin: '160px'}), sieh = b => { seher.disconnect(); b.querySelectorAll('[data-bild]').forEach(i => seher.observe(i)); };   // nur zeichnen, was man gleich sieht
function bild(key, aufgabe) { if (!bilder[key]) aufgaben.set(key, aufgabe); return bilder[key] && bilder[key] !== 'offen' ? `<img alt="" src="${bilder[key]}">` : `<img alt="" data-bild="${esc(key)}" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==">`; }
function bilderHolen() {
  if (!schlange.length || !bau || zug || finger.size) return; const t0 = performance.now();
  while (schlange.length && performance.now() - t0 < 24) { const [k, f] = schlange.shift(); bilder[k] = f(); document.querySelectorAll(`[data-bild="${CSS.escape(k)}"]`).forEach(i => { i.src = bilder[k]; i.removeAttribute('data-bild'); }); }
  gB = 0; zeichne(); 
}
const studio = new T.Scene(); studio.background = new T.Color('#e8e5df'); studio.environment = szene.environment; studio.environmentIntensity = .75; { const s = new T.DirectionalLight('#fff', 1.7); s.position.set(1.5, 3, 2.5); studio.add(s, new T.HemisphereLight('#fff', '#cfc7ba', .8)); }
function knips(b, h, sz, k) { ren.setPixelRatio(1); ren.setSize(b, h, false); ren.render(sz, k); const u = ren.domElement.toDataURL('image/jpeg', .85); ren.setPixelRatio(lauf.an ? Math.min(dpr, 1.5) : dpr); return u; }
function teilBild(t, extra) { const e = abendAus(() => { const g = Modelle.moebel({t, ...extra}, true), box = new T.Box3(), m = (g.updateMatrixWorld(true), g.children.forEach(q => q.userData.durch || box.expandByObject(q)), box).getCenter(new T.Vector3()), r = box.getSize(new T.Vector3()).length() / 2, k = new T.PerspectiveCamera(26, 4 / 3, 1, 5000), v = new T.Vector3(.5, KATALOG[t].flach ? 1.1 : def({t, ...extra}).ort === 'decke' ? -.25 : .42, 1).normalize(); k.position.copy(m).addScaledVector(v, r / Math.sin(13 * PI / 180) * .96); k.lookAt(m); studio.add(g); const u = knips(240, 180, studio, k); studio.remove(g); aufraeumen(g); return u; }); return e; }
function abendAus(f) { const x = ren.toneMappingExposure; ren.toneMappingExposure = 1; const r = f(); ren.toneMappingExposure = x; return r; }
function szeneBild(d, b, h, blickNeu) {   // anderen Entwurf kurz aufbauen und fotografieren
  const altL = leer; leer = false; const altD = D, altB = bau, altG = gewaehlt, altBlick = {...blick}; D = d; gewaehlt = null; welt.remove(altB.g); auswahl.visible = false; bau = alles(d, true); welt.add(bau.g); studioLicht = true; lichtSetzen();
  if (blickNeu) Object.assign(blick, blickNeu); stelleKamera(); kam.aspect = b / h; if (blickNeu) { const r = Math.hypot(R.w, R.l, R.h) / 200, z = new T.Vector3(R.w / 200, R.h / 238, R.l / 200); kam.fov = 30; kam.position.sub(z).setLength(r / Math.sin(15 * PI / 180) * .86).add(z); } kam.updateProjectionMatrix(); sichtbarkeit(bau); ren.shadowMap.needsUpdate = true;
  const u = knips(b, h, szene, kam); welt.remove(bau.g); aufraeumen(bau.g); Object.assign(blick, altBlick); D = altD; bau = altB; leer = altL; gewaehlt = altG; welt.add(bau.g); auswahl.visible = true; studioLicht = false; lichtStand -= 2; lichtSetzen(); return u;
}
const entwurfBild = id => bild('v' + id, () => { const a = abend, c = clean, ta = tagAn; abend = clean = tagAn = false; const u = szeneBild(ladeEntwurf(id), 320, 240, {art: '3d', az: .62, pol: .86, zoom: 1, zx: 0, zz: 0}); abend = a; clean = c; tagAn = ta; lichtStand--; lichtSetzen(); return u; });
function fliesenBild(id, fuge = 'hell') { return bild('f' + id + fuge, () => { const q = Modelle.leinwand(id, fuge, 1), c = document.createElement('canvas'); c.width = 208; c.height = 156; const cm = Math.max(60, Math.min(q.f.tw * 1.6, 130)), g = c.getContext('2d'), s = 208 / (cm * q.px); g.scale(s, s); if (q.f.art === 'fischf' || q.f.leg === 'graet' || q.f.schraeg) g.rotate(Math.PI / 4); g.fillStyle = g.createPattern(q.bild, 'repeat'); g.fillRect(-300 / s, -300 / s, 900 / s, 900 / s); return c.toDataURL('image/jpeg', .85); }); }

/* ---------- Bausteine der Seitenleiste ---------- */
const regler = (id, n, v, a, b, einheit = 'cm') => `<div class="regler" data-regler="${id}"><label for="r-${id}">${n}<small class="rast"></small></label><div><button data-schritt="-1" aria-label="${n} kleiner">−</button><input type="number" id="n-${id}" inputmode="numeric" value="${rund(v)}" min="${a}" max="${b}" aria-label="${n} in ${einheit}"><button data-schritt="1" aria-label="${n} größer">+</button></div><input type="range" id="r-${id}" min="${a}" max="${b}" value="${rund(v)}">${marken(id, a, b)}</div>`;
const marken = (id, a, b) => { const p = [...new Set(rastpunkte(id).map(q => q[0]).filter(v => v > a && v < b))].slice(0, 12); return p.length ? `<div class="marken">${p.map(v => `<i style="left:calc(11px + (100% - 22px) * ${((v - a) / (b - a)).toFixed(4)})"></i>`).join('')}</div>` : ''; };
const wahl = (name, l, v) => `<div class="wahl">${l.map(x => { const [k, n] = Array.isArray(x) ? x : [x, x]; return `<button data-${name}="${esc(k)}" aria-pressed="${k === v}">${esc(n)}</button>`; }).join('')}</div>`;
/* Suche: andere Wörter, Einzahl und Mehrzahl, Umlaute und kleine Tippfehler */
const schlicht = w => w.toLowerCase().replace(/ä|ae/g, 'a').replace(/ö|oe/g, 'o').replace(/ü|ue/g, 'u').replace(/ß/g, 'ss').replace(/[^a-z0-9]/g, '').replace(/(.)\1/g, '$1');
const wortliste = t => t.split(/[^\p{L}\d]+/u).map(schlicht).filter(w => w.length > 1), stamm = w => w.length > 5 ? w.replace(/(ern|en|er|es|e|n|s)$/, '') : w.length > 3 ? w.replace(w.length > 4 ? /[ens]$/ : /s$/, '') : w;
function tippweite(a, b, max) {   // wie viele Buchstaben unterscheiden sich, vertauschte zählen einmal
  if (Math.abs(a.length - b.length) > max) return 9; let v = [], z = Array.from({length: b.length + 1}, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) { n[j] = Math.min(z[j] + 1, n[j - 1] + 1, z[j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) n[j] = Math.min(n[j], v[j - 2] + 1); } v = z; z = n; } return z[b.length];
}
function passt(q, worte) {   // 4 = Wortanfang, 3 = steckt drin, 2 = anderes Ende, 1 = Tippfehler, 0 = nichts; bei mehreren Wörtern zählt das schwächste
  const f = q.split(/\s+/).map(schlicht).filter(w => w && !['mit', 'fur', 'und', 'der', 'die', 'das', 'ein', 'eine'].includes(w)); if (!f.length) return 0;
  return Math.min(...f.map(w => { const s = stamm(w), max = w.length > 7 ? 2 : w.length > 3 ? 1 : 0; let b = 0; for (const x of worte) { const p = x.startsWith(w) || s.length > 4 && x.startsWith(s) ? 4 : w.length > 2 && x.includes(w) ? 3 : s.length > 2 && x.startsWith(s) || s.length > 3 && x.includes(s) ? 2 : max && (tippweite(w, x, max) <= max || x.length > w.length && tippweite(w, x.slice(0, w.length), 1) <= 1 && w.length > 4) ? 1 : stamm(x).length > 5 && w.startsWith(stamm(x)) ? .5 : 0; if (p > b) b = p; } return b; }));
}
function finde(suchtext) {
  const alleWorte = ([t, k]) => wortliste(`${k.n} ${WORTE[t] || ''} ${KAT[k.k]} ${k.c.map(c => c.teil === 'Armatur' ? 'Armatur Wasserhahn Mischbatterie Hahn' : c.teil).join(' ')}`), teile = suchtext.split(/\s+/), kennt = teile.filter(w => Object.entries(KATALOG).some(e => passt(w, alleWorte(e)) > 1)), q = (kennt.length ? kennt : teile).join(' ');   // „Schrank weiß“: Wörter, die kein Teil kennt, zählen nicht mit
  const l = Object.entries(KATALOG).filter(([t]) => t !== 'eigen').map(([t, k], i) => { const a = passt(q, wortliste(k.n)), b = passt(q, wortliste(WORTE[t] || '')), c = passt(q, wortliste(KAT[k.k])), alle = a || b || c ? 0 : passt(q, alleWorte([t, k])); return {t, i, p: Math.max(a > 3 ? 14 : a > 1 ? a + 5 : a, b > 1 ? b + 5 : b, c > 2 ? 4 : 0, alle > 1 ? 3 : 0)}; }).filter(x => x.p), hierDa = l.filter(x => erlaubt(x.t) && x.p > 1), m = hierDa.length ? hierDa : l.filter(x => !(istBad() && x.t === 'waschmaschine')), best = Math.max(...m.map(x => x.p));   // erst was in diesen Raum gehört, sonst aus den anderen Räumen
  const kat = RAUMARTEN[artHier()].kat, K = x => { const i = kat.indexOf(KATALOG[x.t].k); return i < 0 ? 99 : i; };
  return m.filter(x => best > 1 ? x.p > 1 : x.p === best).sort((a, b) => b.p - a.p || K(a) - K(b) || a.i - b.i).map(x => x.t);
}
let maßeAuf = false, zone = null, malt = false, raumNeu = false;   // gewählter Fliesenbereich, Aufzieh-Modus
const alleZonen = () => waende().flatMap(w => D.wand[w.k].zonen);
const BLATT = {
  licht() {
    const L = lichtWerte(), l = da().filter(leuchtet), gleich = q => Object.keys(q).every(k => q[k] === L[k]), zeit = L.tag >= 60 ? 95 : L.tag >= 12 ? 35 : 0;
    return `<h2>Licht</h2><h3>Fertige Stimmungen</h3><div class="wahl">${Object.entries(STIMMUNG).map(([k, [n, q]]) => `<button data-stimmung="${k}" aria-pressed="${gleich(q)}">${k === 'bad' && !['bad', 'gaestewc'].includes(artHier()) ? 'Gemütlich' : n}</button>`).join('')}</div>
      <h3>Draußen</h3>${wahl('zeit', TAGESZEIT, zeit)}<div style="margin-top:12px">${regler('L.tag', 'Tageslicht', L.tag, 0, 100, 'Prozent')}</div>
      <h3>Drinnen</h3>${l.length ? lampenGruppe('Lampen', 'lampen', l.filter(t => !istLed(t)), L) + lampenGruppe('LED und indirektes Licht', 'led', l.filter(istLed), L) : '<p>Noch keine Lampe eingebaut.</p>'}<div class="zeile"><button class="knopf still" data-filter="${KAT.indexOf('Licht')}">+ Lampe einbauen</button></div>
      ${l.length ? `<h3>Lichtfarbe für alle</h3>${wahl('kelvin', LICHTFARBEN, L.farbe)}` : ''}`;
  },
  entwuerfe() {
    const l = hierEigene().sort((a, b) => b.t - a.t), karte = (id, n, t) => `<button class="karte" data-oeffne="${id}" aria-pressed="${id === offen}">${entwurfBild(id)}<span>${esc(n)}${t ? `<small>${esc(t)}</small>` : ''}</span></button>`;
    return raumChips() + `<button class="knopf breit ausbild" data-tun="ausbild">${icon('bild')}Aus einem Bild übernehmen</button>` + (l.length ? `<h2>Eure Entwürfe</h2><div class="gitter breit" style="margin-top:12px">${l.map(e => `<div class="eigen">${karte(e.id, e.name, new Date(e.t).toLocaleDateString('de-DE', {day: 'numeric', month: 'long'}))}<button class="rund mehr" data-mehr="${e.id}" aria-label="Mehr zu ${esc(e.name)}">${icon('punkte')}</button></div>`).join('')}</div>` : '')
      + (hier !== HAUS ? `<h2 style="margin-top:24px">Farbwelten</h2><p>Macht aus dem offenen Entwurf einen neuen in anderen Farben.</p>${weltKarten('farbwelt')}` : `<h2${l.length ? ' style="margin-top:24px"' : ''}>Vorlagen</h2><p>Antippen und einfach umbauen. Das Original bleibt erhalten.</p><div class="gitter breit">${VORLAGEN.map(v => karte(v.id, v.name, v.text)).join('')}</div>`)
      + `<div class="zeile"><button class="knopf still" data-tun="vergleich">Vergleichen</button><button class="knopf still" data-tun="einfuegen">Entwurf öffnen</button></div>`;
  },
  einbauen() {
    const q = suche.trim(), l = q ? finde(q).map(t => [t, KATALOG[t]]) : Object.entries(KATALOG).filter(([t, k]) => erlaubt(t) && (filter < 0 || k.k === filter)).sort((a, b) => filter < 0 ? RAUMARTEN[artHier()].kat.indexOf(a[1].k) - RAUMARTEN[artHier()].kat.indexOf(b[1].k) : 0), wo = q ? WOANDERS.filter(([w]) => passt(q, wortliste(w)) > 1) : [];
    return `${schalter()}<h2>Einbauen</h2><p>Antippen stellt das Teil ${ort('ins Bad', 'in den Raum')}. Zum Verschieben erst antippen, dann ziehen.</p><button class="knopf still breit" data-tun="ausbild" style="margin-bottom:10px">${icon('bild')}Möbel aus einem Bild</button><label class="knopf still breit" style="margin-bottom:10px">${icon('bild')}Eigenes Bild aufhängen<input type="file" id="wandbild" accept="image/*" style="position:absolute;opacity:0;width:1px;height:1px"></label>${eigenKarten(q)}<input type="text" id="suche" placeholder="Suchen, z. B. Spiegel" value="${esc(suche)}" aria-label="Teil suchen" autocomplete="off"><div class="reihe" style="margin-top:10px"><button data-filter="-1" aria-pressed="${filter < 0}">Alles</button>${RAUMARTEN[artHier()].kat.map(i => `<button data-filter="${i}" aria-pressed="${filter === i}">${KAT[i]}</button>`).join('')}</div>
      ${wo.map(([, t, n]) => `<div class="zeile"><button class="knopf still" data-tab="${t}">${n}: hier entlang</button></div>`).join('')}<div class="gitter">${l.map(([t, k]) => `<button class="karte" data-neu="${t}">${bild('k' + t, () => teilBild(t))}<span>${esc(k.n)}<small>${k.w} × ${k.d} cm</small></span></button>`).join('')}</div>${l.length || wo.length ? '' : '<p>Nichts gefunden. Unter „Bauen“ gibt es einen Block mit freien Maßen.</p>'}
      <div class="zeile"><button class="knopf weg" data-tun="ausraeumen">${ort('Bad', 'Raum')} komplett ausräumen</button></div>`;
  },
  flaechen: () => flaechenBlatt(),
  teil() {
    const it = teil(gewaehlt); if (!it) return BLATT.einbauen(); const k = def(it), gerade = it.rot % 90 === 0;
    let h = `<h2>${esc(k.n)}</h2><p>Alle Maße in cm.</p>${leuchtet(it) ? `<label class="schalter karte2"><b>Lampe an</b><input type="checkbox" data-lampe="${it.id}" ${it.zu ? '' : 'checked'}></label>${it.zu ? '' : `<details class="karte2" ${lampeAuf === it.id ? 'open' : ''} data-lampdet="${it.id}"><summary>Helligkeit und Lichtfarbe</summary>${lampenTeil(it)}</details>`}` : ''}${wandbreite(it) ? '<div class="zeile"><button class="knopf still" data-tun="ganz">Von Wand zu Wand</button><button class="knopf still" data-tun="aus">Ausblenden</button></div>' : '<div class="zeile"><button class="knopf still" data-tun="aus">Ausblenden</button></div>'}<h3>Größe</h3><div class="wahl fein">${GROESSEN.map(([f, n]) => `<button data-groesse="${f}" aria-pressed="${Math.abs(faktor(it) - f) < .02}">${n}</button>`).join('')}</div>${regler('gr', 'Alles zusammen in Prozent', faktor(it) * 100, 30, 300, 'Prozent')}${schwebbar(it) ? `<h3>Stand</h3><div class="wahl fein"><button data-steht="steht" aria-pressed="${hoehe(it) < 1}">Steht am Boden</button><button data-steht="schwebt" aria-pressed="${hoehe(it) >= 1}">Schwebt an der Wand</button></div>` : ''}<h3>Maße</h3>${regler('w', 'Breite', wert(it, 'w'), 1, Math.max(300, R.w, R.l))}${regler('d', k.ort === 'wand' ? 'Tiefe ab Wand' : 'Tiefe', wert(it, 'd'), 1, 300)}${regler('h', 'Höhe', wert(it, 'h'), 1, k.ort === 'decke' ? 150 : deckeFuer(it))}`;
    const gm = glasVon(it); if (gm) h += regler('gl', 'Breite vom Glas', gm.v, Math.ceil(gm.min), Math.floor(gm.max));
    if (k.ort !== 'decke' && k.ort !== 'auf' && !k.flach) h += regler('y', 'Höhe über dem Boden', hoehe(it), 0, deckeFuer(it) - 5);
    if (gerade) h += regler('links', 'Abstand links', abstand(it, 'links').d, 0, Math.max(R.w, R.l)) + (k.ort === 'wand' ? '' : regler('hinten', 'Abstand hinten', abstand(it, 'hinten').d, 0, Math.max(R.w, R.l)));
    if (k.ort === 'wand') h += `<h3>Wand</h3>${wahl('anwand', waende().map(w => [w.k, wandN(w.k)]), wandVon(it)?.k)}`;
    if (k.ort !== 'wand') h += `<h3>Drehung</h3>${wahl('rot', [0, 45, 90, 135, 180, 225, 270, 315].map(r => [r, r + '°']), it.rot)}`;
    h += farbBlatt(it);
    for (const [o, l] of Object.entries(k.o || {})) if (!(it.t === 'rillenwasch' && (o === 'Beckengröße' && /^(Direkt|Ohne)/.test(it.o?.Becken ?? 'Direkt') || o === 'Wasserhahn' && /^Ohne/.test(it.o?.Becken)))) h += `<h3>${o}</h3><div class="wahl">${l.map(x => `<button data-option="${o}" data-wert="${x}" aria-pressed="${(it.o?.[o] ?? l[0]) === x}">${x}</button>`).join('')}</div>`;
    if (it.b && ['spiegel', 'bild', 'teppich'].includes(it.b.art)) h += '<h3>Form</h3>' + wahl('bform', ['Eckig', 'Rund'], it.b.rund ? 'Rund' : 'Eckig') + (it.b.art === 'bild' && !it.b.rund ? '<h3>Rahmen</h3>' + wahl('bra', RAHMENART, it.b.ra || 'Ohne') : '');
    if (it.n) h += `<div class="zeile"><button class="knopf still" data-tun="teilname">Umbenennen</button></div>`;
    const g = Object.entries(KATALOG).filter(([t, q]) => q.k === k.k && t !== it.t && erlaubt(t)); if (!g.length) return h;
    return h + `<h3>Tauschen gegen</h3><div class="gitter">${g.map(([t, q]) => `<button class="karte" data-tausch="${t}">${bild('k' + t, () => teilBild(t))}<span>${esc(q.n)}</span></button>`).join('')}</div>`;
  },
  raum() {
    const ws = waende(), wo = (k, i) => `<div class="wahl" style="margin:4px 0">${ws.map(w => `<button data-${k}wand="${w.k}" data-nr="${i}" aria-pressed="${w.k === (k === 'o' ? R.oeffnungen : R.anschluesse)[i].wand}">${wandN(w.k)}</button>`).join('')}</div>`;
    return `${raumChips()}<h2>${hier === HAUS ? 'Raum' : esc(raumName(hier))}</h2><p>Die Maße gelten für alle Entwürfe ${hier === HAUS ? 'im Bad' : 'in diesem Raum'}. Möbel rücken mit ihrer Wand mit.</p>${hier === HAUS ? '' : `<div class="namen" style="margin-bottom:12px"><input type="text" id="raumname" maxlength="60" aria-label="Name vom Raum" value="${esc(raumName(hier))}"></div>`}${regler('R.w', 'Breite', R.w, 80, 800)}${regler('R.l', 'Länge', R.l, 80, 800)}${regler('R.h', R.schraeg.an ? 'Höhe an der höchsten Stelle' : 'Raumhöhe', R.h, 180, 400)}
      <label class="schalter">Decke ist schräg<input type="checkbox" id="schraeg" ${R.schraeg.an ? 'checked' : ''}></label>${R.schraeg.an ? wahl('dachform', [['schraeg', 'Ganz schräg'], ['teils', 'Schräge und gerade'], ['zwei', 'Zwei Schrägen']], R.schraeg.beide ? 'zwei' : R.schraeg.bis ? 'teils' : 'schraeg') + regler('S.h', 'Höhe an der niedrigsten Stelle', R.schraeg.h, 50, R.h) + (R.schraeg.bis && !R.schraeg.beide ? regler('S.bis', 'Schräge reicht so weit in den Raum', R.schraeg.bis, 30, dachTiefe(R)) : '') + '<h3>Niedrig ist es an</h3>' + wahl('schraeg', [...'ABCD'].map(k => [k, wandN(k)]), R.schraeg.seite) : ''}
      <label class="schalter">Raum hat eine Ecke oder einen Schacht<input type="checkbox" id="ecke" ${R.ecke.an ? 'checked' : ''}></label>${R.ecke.an ? wahl('ecke', [[0, 'Hinten links'], [1, 'Hinten rechts'], [2, 'Vorne rechts'], [3, 'Vorne links']], R.ecke.ort) + regler('E.w', 'Ecke Breite', R.ecke.w, 5, R.w - 40) + regler('E.l', 'Ecke Länge', R.ecke.l, 5, R.l - 40) : ''}
      <h3>Türen, Fenster und Nischen</h3>${R.oeffnungen.map((o, i) => `<details class="karte2" ${raumAuf === 'o' + i ? 'open' : ''} data-auf="o${i}"><summary>${{tuer: 'Tür', nische: 'Nische mit Ablage'}[o.art] || 'Fenster'}, ${wandN(o.wand)}</summary>${wo('o', i)}${regler(`O${i}.x`, 'Abstand zur linken Ecke', o.x, 0, 600)}${regler(`O${i}.w`, 'Breite', o.w, 20, 300)}${regler(`O${i}.h`, 'Höhe', o.h, 20, 300)}${o.art === 'nische' ? regler(`O${i}.y`, 'Höhe der Ablage', o.y, 0, 220) + regler(`O${i}.d`, 'Tiefe', o.d, 2, 60) : o.art === 'fenster' ? regler(`O${i}.y`, 'Höhe vom Fensterbrett', o.y, 0, 220) + regler(`O${i}.tief`, 'Tiefe vom Fensterbrett', o.tief ?? 16, 2, 40) + `<h3>Fensterbrett</h3><div class="wahl"><button data-brett="wand" data-nr="${i}" aria-pressed="${!o.brett || o.brett === 'wand'}">Gefliest wie die Wand</button></div><div class="farben" style="margin-top:10px">${Object.entries(MAT).filter(([, v]) => !v.metall).map(([m, v]) => `<button data-brett="${m}" data-nr="${i}" style="background:${v.holz ? 'repeating-linear-gradient(8deg,#0000 0 5px,#0001 5px 7px),' : ''}${v.c}" title="${v.n}" aria-label="Fensterbrett: ${v.n}" aria-pressed="${o.brett === m}"></button>`).join('')}</div>${o.brett && o.brett !== 'wand' ? regler(`O${i}.ueber`, 'Steht vor', o.ueber || 0, 0, 20) : ''}` : `<div class="wahl"><button data-anschlag="${i}">Scharnier: ${o.anschlag}</button><button data-innen="${i}">Öffnet nach ${o.innen ? 'innen' : 'außen'}</button></div>`}<button class="knopf weg" data-loesche="o${i}">Entfernen</button></details>`).join('')}
      <div class="zeile"><button class="knopf still" data-plus="fenster">+ Fenster</button><button class="knopf still" data-plus="tuer">+ Tür</button><button class="knopf still" data-plus="nische">+ Nische</button></div>
      <h3>Anschlüsse</h3><label class="schalter">Im 3D-Bild anzeigen<input type="checkbox" id="anschluss" ${zeigeAnschluss ? 'checked' : ''}></label>${R.anschluesse.map((a, i) => `<details class="karte2" ${raumAuf === 'a' + i ? 'open' : ''} data-auf="a${i}"><summary>${ANSCHLUSS[a.art][0]}, ${wandN(a.wand)}${a.ca ? ' (Höhe geschätzt)' : ''}</summary>${wo('a', i)}${regler(`A${i}.x`, 'Abstand zur linken Ecke', a.x, 0, 600)}${a.art === 'abfluss' ? regler(`A${i}.d`, 'Abstand von der Wand', a.d || 0, 0, 600) : regler(`A${i}.y`, 'Höhe über dem Boden', a.y, 0, 260)}<button class="knopf weg" data-loesche="a${i}">Entfernen</button></details>`).join('')}
      <div class="zeile">${Object.entries(ANSCHLUSS).map(([k, [n]]) => `<button class="knopf still" data-plusa="${k}">+ ${n}</button>`).join('')}</div>
      <h3>Einstellungen</h3><label class="schalter">Alle Maße sind nachgemessen<input type="checkbox" id="echt" ${R.beispiel ? '' : 'checked'}></label><label class="schalter">Kostenschätzung anzeigen<input type="checkbox" id="kostenan" ${R.kosten ? 'checked' : ''}></label>${hier === HAUS ? '' : `<div class="zeile"><button class="knopf weg" data-tun="raumweg">Raum löschen</button></div>`}`;
  },
  kosten() {
    const p = posten(), s = p.reduce((a, x) => a + x.summe, 0) + D.arbeit;
    return `<h2>Kosten</h2><div class="summe" id="summe">${euro(s)}</div><p>Mengen sind aus dem Plan berechnet, Fliesen mit 10 % Verschnitt. Die Preise sind grobe Schätzungen, keine Angebote. Trage echte Preise ein, dann wird es genau. Was ihr schon habt: 0 eintragen.</p>
      ${p.map((x, i) => `<div class="posten"><div>${esc(x.n)}<small>${x.info}</small></div><input type="number" inputmode="decimal" id="p-${i}" data-preis="${x.key}" value="${x.preis}" min="0" aria-label="Preis ${esc(x.n)}"></div>`).join('')}
      <div class="posten"><div><b>Handwerker</b><small>Angebot eintragen, ist sonst nicht enthalten</small></div><input type="number" inputmode="decimal" id="p-arbeit" data-preis="arbeit" value="${D.arbeit}" min="0" aria-label="Handwerker"></div>`;
  },
};
let raumAuf = '';
function schalter() {   // Wanne, alter Heizkörper und alles Ausgeblendete per Klick
  const l = D.teile.filter(t => t.aus || def(t).k === 3 && !def(t).lose || t.t === 'heizkoerper'); if (!l.length) return '';
  return `<h2>Ein- und ausblenden</h2><div class="karte2">${l.map(t => `<label class="schalter">${esc(def(t).n)}<input type="checkbox" id="an-${t.id}" data-an="${t.id}" ${t.aus ? '' : 'checked'}></label>`).join('')}</div>`;
}
const wandbreite = it => { const w = it.rot % 90 === 0 && !['decke', 'auf'].includes(def(it).ort) && wandVon(it); return w || null; };
function posten() {
  const m = {}; const dazu = (k, q, immer) => { if (immer || q > .005) m[k] = (m[k] || 0) + q; }; let boden = flaecheM2(), farbe = 0;
  if (D.dusche?.boden.fl) for (const it of duschen(D)) { const q = wert(it, 'w') * wert(it, 'd') / 1e4; boden -= q; dazu(D.dusche.boden.fl, q); }
  if (D.boden.fl) dazu(D.boden.fl, boden);
  if (D.deckeb?.fl) { let s = 0; for (let i = 0; i < 100; i++) { const x = R.w * (i % 10 + .5) / 10, z = R.l * ((i / 10 | 0) + .5) / 10, y = deckeBei(x, z); s += Math.hypot(1, deckeBei(x + 1, z) - y, deckeBei(x, z + 1) - y); } dazu(D.deckeb.fl, flaecheM2() * s / 100); }   // Schräge ist länger als der Grundriss
  for (const w of waende()) {   // alle 2 cm nachsehen, was an der Wand ist
    const v = wandBelag(D, w), O = R.oeffnungen.filter(o => o.art !== 'nische' && o.wand === w.k), nx = Math.ceil(w.len / 2), b = w.len / nx;
    for (let i = 0; i < nx; i++) { const x = (i + .5) * b, H = deckeBei(w.a[0] + w.dx * x, w.a[1] + w.dz * x), q = O.filter(o => x > o.x && x < o.x + o.w); for (let y = 1; y < H; y += 2) { if (q.some(o => y > o.y && y < o.y + o.h)) continue; const f = belagBei(v, x, y)?.fl, m = b * Math.min(2, H - y + 1) / 1e4; if (f) dazu(f, m, 1); else farbe += m; } }
  }
  const z = n => n.toFixed(1).replace('.', ','), l = Object.entries(m).map(([k, q]) => { const preis = D.preise[k] ?? FLIESEN[k].e, b = q * 1.1; return {key: 'f:' + k, n: FLIESEN[k].n, info: `${z(b)} m², Preis pro m²`, preis, summe: preis * b}; });
  if (farbe > .1) { const preis = D.preise.farbe ?? 3; l.push({key: 'f:farbe', n: 'Wandfarbe', info: `${z(farbe)} m², Preis pro m²`, preis, summe: preis * farbe}); }
  return [...da().map(it => ({key: 't:' + it.id, n: def(it).n, info: `${rund(wert(it, 'w'))} × ${rund(wert(it, 'd'))} × ${rund(wert(it, 'h'))} cm`, preis: it.e ?? def(it).e, summe: it.e ?? def(it).e})).filter(x => x.key), ...l];
}
function male() { const b = $('#blatt'), y = b.scrollTop, r = b.querySelector('.reihe')?.scrollLeft || 0; b.innerHTML = `<button class="rund" id="zu" aria-label="Schließen">${icon('zu')}</button>` + (hausAn ? HBLATT[hTab]() : BLATT[tab]()); sieh(b); b.scrollTop = y; const q = b.querySelector('.reihe'); if (q) q.scrollLeft = r; }

/* ---------- Teil einbauen: freien Platz suchen ---------- */
function einbau(t, mehr) {
  const it = {...mehr, id: neueId(), t, x: R.w / 2, z: R.l / 2, rot: 0}, k = def(it), kw = wert(it, 'w'); let ok = false; D.teile.push(it);
  const frei = () => !kollision(it) && !R.oeffnungen.some(o => { if (o.art === 'nische') return false; const w = waende().find(q => q.k === o.wand); if (!w) return false; const p = [w.a[0] + w.dx * o.x, w.a[1] + w.dz * o.x], q = [p[0] + w.dx * o.w + w.nx * (o.art === 'tuer' ? o.w : 25), p[1] + w.dz * o.w + w.nz * (o.art === 'tuer' ? o.w : 25)]; return trifft(kiste(it), {x0: Math.min(p[0], q[0]), x1: Math.max(p[0], q[0]), z0: Math.min(p[1], q[1]), z1: Math.max(p[1], q[1]), y0: o.y, y1: o.y + o.h}); });
  if (k.ort === 'auf') { const h = da().filter(o => def(o).flaeche || o.t === 'waschplatte').find(o => !da().some(q => q !== it && def(q).ort === 'auf' && Math.hypot(q.x - o.x, q.z - o.z) < 14)); if (h) { it.x = h.x; it.z = h.z; it.rot = h.rot; if (h.t === 'waschplatte') { const a = h.rot * PI / 180, v = wert(h, 'w') / 2 - 12; it.x += Math.cos(a) * v; it.z -= Math.sin(a) * v; } } }
  else if (k.rueck || k.ort === 'wand') { const W = bau.W.filter(w => w.G.visible).concat(bau.W.filter(w => !w.G.visible)); suche: for (const w of W) { const b = kw / 2, n = Math.floor((w.len - 2 * b) / 5); if (n < 0) continue; for (let i = 0; i <= n; i++) { anWand(it, w, b + i * 5); if (frei()) { ok = true; break suche; } } } if (!ok) { anWand(it, W[0], W[0].len / 2); } }
  else if (k.ort !== 'decke') { let best = 1e9, p = [it.x, it.z]; const h = halb(it); for (let x = h.x; x <= R.w - h.x; x += 10) for (let z = h.z; z <= R.l - h.z; z += 10) { it.x = x; it.z = z; const q = Math.hypot(x - R.w / 2, z - R.l / 2); if (q < best && (k.flach || frei())) { best = q; p = [rund(x), rund(z)]; } } [it.x, it.z] = p; }
  einhalten(it); return it;
}

/* ---------- Fliesenbereiche: aufziehen, verschieben, Größe ändern, Schnellwahl ---------- */
const SCHNELL = {dusche: 'Nur Dusche', nass: 'Dusche, Wanne, Waschbecken', halb: 'Halbhoch', hoch: 'Raumhoch', keine: 'Keine Fliesen'};
const wandhoehe = w => rund(Math.max(...wandOben(w).map(q => q[1])));
function spanne(it, w, rand = 6) {   // Abschnitt der Wand, an dem das Teil steht
  const k = kiste(it), P = [[k.x0, k.z0], [k.x1, k.z0], [k.x1, k.z1], [k.x0, k.z1]], n = Math.min(...P.map(p => (p[0] - w.a[0]) * w.nx + (p[1] - w.a[1]) * w.nz)), t = P.map(p => (p[0] - w.a[0]) * w.dx + (p[1] - w.a[1]) * w.dz); if (Math.abs(n) > rand) return null;
  const O = R.oeffnungen.filter(o => o.wand === w.k).flatMap(o => [o.x, o.x + o.w]), fang = v => { const q = klemm(v, 0, w.len); return O.find(o => Math.abs(o - q) < 3) ?? q; }, a = fang(Math.min(...t)), b = fang(Math.max(...t)); return b - a > 8 ? [a, b] : null;
}
const letzteFliese = () => { const f = [flaechenziel(), ...alleZonen(), ...waende().map(w => D.wand[w.k])].find(z => z?.fl && z !== D.boden); return f ? {fl: f.fl, fuge: f.fuge} : {fl: 'riemsalbei', fuge: 'hell'}; };
const zonenId = v => { let i = 0; while (v.zonen.some(z => z.id === 'z' + i)) i++; return 'z' + i; };
function schnell(art) {
  const f = letzteFliese(), teile = da().filter(i => !def(i).lose && (def(i).k === 2 && !['glaswand', 'rinne'].includes(i.t) || art === 'nass' && (def(i).k === 3 || def(i).k === 0)));
  if (art === 'dusche' && !teile.length) return meldung('Bau zuerst eine Dusche ein');
  zone = null; aendere(() => { for (const w of waende()) { const v = D.wand[w.k]; v.zonen = []; Object.assign(v, f, art === 'halb' ? {h: 120} : art === 'hoch' ? {h: 400} : {fl: '', h: 0}); if (art === 'dusche' || art === 'nass') for (const it of teile) { const g = def(it).k, s = spanne(it, w); if (s) { const m = g === 0 ? 10 : 0, a = Math.max(0, s[0] - m), b = Math.min(w.len, s[1] + m); v.zonen.push({id: zonenId(v), x: a, w: b - a, y: 0, h: g === 2 ? 400 : 126, ...f, farbe: v.farbe}); } } } }, 'raum');
  wandwahl = art === 'dusche' || art === 'nass' ? 'bereiche' : 'alle'; male(); leiste(); markiere(); meldung({dusche: 'Nur die Dusche ist gefliest. Unten die Fliese wählen', nass: 'Gefliest ist nur, wo Wasser hinkommt', keine: 'Alle Wände sind gestrichen'}[art] || 'Alle Wände sind gefliest');
}
function zeigeWand(k) {   // Kamera so drehen, dass man die Wand sieht
  const w = waende().find(w => w.k === k); if (!w || blick.art === 'plan') return; if (blick.art === 'innen') { blick.gier = Math.atan2(-w.nx, w.nz); return; }
  const n = Math.atan2(w.nx, w.nz), d = Math.atan2(Math.sin(blick.az - n), Math.cos(blick.az - n)); if (Math.abs(d) > 1.15) blick.az = n + Math.sign(d || 1) * .5;
}
function punktAuf(w) { const v = new T.Vector3(), pl = new T.Plane().setFromNormalAndCoplanarPoint(new T.Vector3(w.nx, 0, w.nz), new T.Vector3(w.a[0] / 100, 0, w.a[1] / 100)); if (strahl.ray.direction.dot(pl.normal) >= -.02 || !strahl.ray.intersectPlane(pl, v)) return null; const weit = v.distanceTo(strahl.ray.origin); v.multiplyScalar(100); return {t: (v.x - w.a[0]) * w.dx + (v.z - w.a[1]) * w.dz, y: v.y, weit}; }
function wandUnter() { let b = null; for (const w of bau.W) { if (!w.G.visible) continue; const p = punktAuf(w); if (!p) continue; const aus = Math.max(0, -p.t, p.t - w.len) + Math.max(0, -p.y, p.y - wandhoehe(w)); if (aus < 14 && (!b || aus < b.aus - .1 || Math.abs(aus - b.aus) <= .1 && p.weit < b.p.weit)) b = {w, p, aus}; } return b; }
function fangLinien(w, ausser) {
  const O = R.oeffnungen.filter(o => o.wand === w.k), Z = D.wand[w.k].zonen.filter(z => z !== ausser && !(ausser?.g && z.g === ausser.g)), M = da().filter(i => ![6, 7, 8].includes(def(i).k) && !def(i).flach).map(i => [i, spanne(i, w, 18)]).filter(q => q[1]);
  return {x: [0, w.len, ...O.flatMap(o => [o.x, o.x + o.w]), ...Z.flatMap(z => [z.x, z.x + z.w]), ...M.flatMap(q => q[1])], y: [0, wandhoehe(w), ...O.flatMap(o => [o.y, o.y + o.h]), ...Z.flatMap(z => [z.y, z.y + z.h]), ...M.map(q => kiste(q[0]).y1)]};
}
const fange = (v, l, tol = 4) => { const b = l.reduce((a, q) => Math.abs(q - v) < Math.abs(a - v) ? q : a, 1e9); return Math.abs(b - v) <= tol ? b : rund(v); }, KANTE = 7;   // näher als so viele cm an einer Kante schließt eine Fläche bündig an
const griffe = [];
function griffBei(e) { const r = ren.domElement.getBoundingClientRect(), max = e.pointerType === 'mouse' ? 16 : 30; let b = null; for (const g of griffe) { const v = g.p.clone().multiplyScalar(.01).project(kam), d = Math.hypot((v.x + 1) / 2 * r.width + r.left - e.clientX, (1 - v.y) / 2 * r.height + r.top - e.clientY); if (v.z < 1 && d < max && (!b || d < b.d)) b = {...g, d}; } return b; }
function zonenStart(e, t) {   // true, wenn der Finger einen Bereich bearbeitet
  richte(e); const vorher = JSON.stringify([D, R]);
  if (malt) { const u = wandUnter(); if (!u) return false; const c = eckKette(null, u.w); zug = {zone: 'malt', w: u.w, c, s: u.p.t, H: wandhoehe(u.w), x: klemm(fange(u.p.t, c.l.x), 0, u.w.len), y: klemm(fange(u.p.y, c.l.y), 0, wandhoehe(u.w)), vorher}; return true; }
  if (pinsel) { const u = wandUnter(); if (!u) return false; zug = {zone: 'pinsel', w: u.w, vorher}; pinselZug(e); return true; }
  let z = tab === 'flaechen' && !gewaehlt && !mehrfach.length && zoneObj(); if (tab === 'flaechen' && !gewaehlt && !mehrfach.length && zone === 'u') { const g = griffBei(e), w = bau.W.find(w => w.k === wandwahl), v = D.wand[wandwahl]; if (!g || !w?.G.visible) return false; const p = punktAuf(w); if (!p) return false; if (!g.s[0] && g.s[1] === 1) { zug = {zone: 'hoehe', w, l: fangLinien(w), p, h: Math.min(v.h, wandhoehe(w)), vorher}; return true; } if (v.zonen.length > 11) return false; z = {id: zonenId(v), fl: v.fl, fuge: v.fuge, farbe: v.farbe, x: 0, w: w.len, y: 0, h: v.h}; v.zonen.unshift(z); v.fl = ''; zone = z.id; } if (!z) return false; const g = griffBei(e), tz = teileVon(z).find(q => q.w.k === (g?.k || t.wand)); if (tz) { wandwahl = tz.w.k; zone = tz.z.id; z = tz.z; }
  const w = bau.W.find(w => w.k === wandwahl); if (!w?.G.visible) return false; const p = punktAuf(w); if (!p) return false;
  const k = [z.x, Math.min(z.x + z.w, w.len), z.y, Math.min(z.y + z.h, wandhoehe(w))]; if (!g && !(t.wand === wandwahl && p.t > k[0] && p.t < k[1] && p.y > k[2] && p.y < k[3])) return false;
  const c = eckKette(z, w); k[0] = c.a; k[1] = c.b; zug = {zone: g ? 'griff' : 'schieb', g, w, c, k, p, s: p.t, vorher}; return true;
}
function zonenZug(e) {
  richte(e); const w = zug.w, H = wandhoehe(w), c = zug.c; if (zug.zone === 'hoehe') { const p = punktAuf(w); if (!p) return; const y = klemm(fange(zug.h + p.y - zug.p.y, zug.l.y), 5, H); D.wand[w.k].h = y >= H - KANTE ? 400 : y; zug.bewegt = 1; raumNeu = true; return; }
  if (zug.zone === 'malt') {
    const p = umEcke(); if (!p) return; const h = Math.max(H, wandhoehe(p.w)), x = klemm(fange(p.s, c.l.x), c.lo, c.hi), y = klemm(fange(p.y, c.l.y), 0, h), a = Math.min(x, zug.x), b = Math.max(x, zug.x), u = Math.min(y, zug.y), o = Math.max(y, zug.y); if (b - a < 5 || o - u < 5) return;
    if (c.basis[w.k].zonen.length > 11) { meldung('Mehr als 12 Bereiche pro Wand gehen nicht'); return; } verteile(c, a, b, u, o >= h - .5 ? 400 - u : o - u);
  } else {
    const fest = zug.zone === 'schieb' && !c.g || zug.g && !zug.g.s[0], q = punktAuf(w), p = fest ? q && {s: q.t, y: q.y} : umEcke(); if (!p) return; const dx = p.s - zug.p.t, dy = p.y - zug.p.y, X = c.l.x, Y = c.l.y; let [a, b, u, o] = zug.k;
    if (zug.zone === 'griff') { const [sx, sy] = zug.g.s; if (sx < 0) a = klemm(fange(a + dx, X), c.lo, b - 5); if (sx > 0) b = klemm(fange(b + dx, X), a + 5, c.hi); if (sy < 0) u = klemm(fange(u + dy, Y), 0, o - 5); if (sy > 0) o = klemm(fange(o + dy, Y), u + 5, H); }
    else { const B = b - a, h = o - u, f = (n, g, l) => { const c = fange(n, l), d = fange(n + g, l) - g; return Math.abs(c - n) <= Math.abs(d - n) ? c : d; }, [l0, l1] = c.g ? [c.lo, c.hi] : [0, w.len]; a = klemm(f(a + dx, B, X), l0, l1 - B); b = a + B; u = klemm(f(u + dy, h, Y), 0, H - h); o = u + h; }
    if (zug.alt === (zug.alt = [a, b, u, o].join()) || !zug.alt) return; verteile(c, a, b, u, o >= H - .5 ? 400 - u : o - u);
  }
  zug.bewegt = 1; raumNeu = true;
}
function zonenEnde() { const neuer = zug.zone === 'malt', z = zoneObj(); raumNeu = false; if (z) { if (zug.c && (neuer || zug.bewegt)) zonenGlatt(zug.c, neuer); else if (!zug.c) glattziehen(zug.w, z); } if (neuer) malt = false; zeigeRaum(); merke(zug.vorher); leiste(); if (neuer) { $('#app').classList.remove('zu'); $('#blatt').scrollTop = 0; reiter(); meldung('Unten die Fliese wählen. An den Punkten ziehst du weiter, auch um die Ecke'); } male(); }
function zonenAbbruch() { if (zug?.zone !== 'malt') return; if (zug.c.da) { [D] = JSON.parse(zug.vorher); zone = null; zeigeRaum(); } zug = null; }
let pfeilTex; function pfeilBild() {   // der Griff am Glas: gefüllt mit Doppelpfeil, damit er auffällt
  if (pfeilTex) return pfeilTex; const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.arc(48, 48, 46, 0, 7); g.fill(); g.fillStyle = '#1b5566'; g.beginPath(); g.arc(48, 48, 39, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 8; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D('M22 48H74M34 35 21 48 34 61M62 35 75 48 62 61')); pfeilTex = new T.CanvasTexture(c); pfeilTex.colorSpace = T.SRGBColorSpace; return pfeilTex;
}
let griffTex; function griffBild() { if (griffTex) return griffTex; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#1c7f9e'; g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(32, 32, 21, 0, 7); g.fill(); griffTex = new T.CanvasTexture(c); griffTex.colorSpace = T.SRGBColorSpace; return griffTex; }

/* ---------- Regler anwenden ---------- */
function setze(id, v) {
  const it = teil(gewaehlt), [a, b] = id.split('.');
  if (a === 'L') { lichtFest(); D.licht[b] = v; if (v && (b === 'lampen' || b === 'led')) { const l = da().filter(t => leuchtet(t) && istLed(t) === (b === 'led')); if (l.length && l.every(t => t.zu)) lampeAn(l, true); } return 'licht'; }
  if (a === 'H') { const q = teil(b); if (!q) return; q.li = {...q.li, h: v}; if (v >= 100) delete q.li.h; if (!Object.keys(q.li).length) delete q.li; zeigeTeil(q); return 'licht'; }
  if (a === 'zu') { const l = teileVon(zoneObj()), q = l.find(q => q.w.k === b); if (!q) return; if (q === l[0]) q.z.x = q.w.len - v; q.z.w = v; return 'raum'; }
  if (/^z[wxyh]$/.test(id)) { const z = zoneObj(), w = waende().find(w => w.k === wandwahl), H = w && wandhoehe(w); if (!z) return; if (id === 'zx') { z.x = v; z.w = Math.min(z.w, w.len - v); } if (id === 'zw') { z.w = v; z.x = Math.min(z.x, w.len - v); } if (id === 'zy') { const o = Math.min(z.y + z.h, H); z.y = v; z.h = o >= H - .5 ? 400 - v : Math.max(5, Math.min(z.h, H - v)); } if (id === 'zh') { z.y = Math.min(z.y, H - v); z.h = v >= H - z.y ? 400 - z.y : v; } for (const q of teileVon(z)) { q.z.y = z.y; q.z.h = z.h; } return 'raum'; }
  if (a === 'F') { fliesenZiele().forEach(z => { if (z.fl) z.fl = fliesenCode(z.fl, {[b]: v}); }); return 'raum'; }
  if (id === 'dh') { ziele()[0].h = v >= R.h ? 400 : v; return 'raum'; } if (id === 'gr') { groesse(it, v / 100); return 'teil'; }
  if (id === 'fh') { ziele().forEach(z => z.h = v); return 'raum'; }
  if (a === 'S') { R.schraeg[b] = v; D.teile.forEach(einhalten); return 'raum'; }
  if (a === 'R') { R[b] = v; R.schraeg.h = Math.min(R.schraeg.h, R.h); if (b === 'h') D.teile.forEach(einhalten); else { R.ecke.w = Math.min(R.ecke.w, R.w - 40); R.ecke.l = Math.min(R.ecke.l, R.l - 40); einpassen(D); } return 'raum'; }
  if (a === 'E') { R.ecke[b] = v; D.teile.forEach(einhalten); return 'raum'; }
  if (/^O\d/.test(a)) { R.oeffnungen[+a.slice(1)][b] = v; return 'raum'; }
  if (/^A\d/.test(a)) { const q = R.anschluesse[+a.slice(1)]; q[b] = v; if (b === 'y') delete q.ca; return 'raum'; }
  if (!it) return; const w = it.rot % 90 === 0 && wandVon(it), links = w && abstand(it, 'links').d;
  if (id === 'links' || id === 'hinten') { const q = abstand(it, id), m = q.d - v; mitnehmen(it, () => { it.x += q.x * m; it.z += q.z * m; einhalten(it); }); return 'lage'; }
  if (id === 'y') { delete it.auf; it.y = v; return 'lage'; }
  it[id] = v; if (w && (id === 'w' || id === 'd')) { anWand(it, w, w.t); if (id === 'w') { const q = abstand(it, 'links'), m = q.d - links; it.x += q.x * m; it.z += q.z * m; } } einhalten(it); return 'teil';
}
let regelVor = null;
function regle(el, v, ende) {
  const box = el.closest('.regler'); if (N && box.closest('#dialog')) return neuRegle(box, v, ende); const n = box.querySelector('[type=number]'), r = box.querySelector('[type=range]'); let name = ''; if (el === r) [v, name] = raste(box.dataset.regler, +v, +r.min, +r.max); v = klemm(rund(v), +r.min, +r.max); if (!Number.isFinite(v)) return; const zei = box.querySelector('.rast'); if (zei) zei.textContent = name; if (el === r && !ende && +n.value === v && regelVor) return;
  regelVor ??= JSON.stringify([D, R]); const wie = setze(box.dataset.regler, v); absetzen(); const it = teil(gewaehlt), nass = wie !== 'licht' && D.dusche && it && def(it).k === 2, mal = () => { if (wie === 'teil') zeigeTeil(it); if (wie === 'raum' || nass) zeigeRaum(); else if (wie === 'licht') lichtSetzen(); else if (wie === 'lage') ruecke(); }; if (ende || wie === 'licht' || wie === 'lage' && !nass) { clearTimeout(flottUhr); mal(); } else flott(mal); if (el !== n) n.value = v; if (ende || el !== r) r.value = v;
  if (ende) { const x = regelVor; regelVor = null; merke(x); if (/^(z|L\.|H\.|F\.|gr$|y$)/.test(box.dataset.regler)) male(); if (tab === 'teil') for (const k of ['links', 'hinten']) { const q = $(`[data-regler=${k}]`); if (q && q !== box) q.querySelectorAll('input').forEach(i => i.value = rund(abstand(teil(gewaehlt), k).d)); } }
}

/* ---------- Dialoge ---------- */
const dlg = $('#dialog'); function dialog(h, gross) { dlg.className = gross ? 'gross' : ''; dlg.innerHTML = h; if (!dlg.open) dlg.showModal(); }
dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-zu]')) dlg.close(); });
const b64 = u => { let s = ''; for (const c of u) s += String.fromCharCode(c); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
async function packe(o) { const u = new TextEncoder().encode(JSON.stringify(o)); if (!window.CompressionStream) return 'BAD0:' + b64(u); return 'BAD1:' + b64(new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer())); }
async function entpacke(t) {
  const m = t.replace(/\s/g, '').match(/BAD([01]):([\w-]+)/); if (!m) throw 0; let u = Uint8Array.from(atob(m[2].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  if (m[1] === '1') { const r = new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), teile = []; let n = 0; for (;;) { const {done, value} = await r.read(); if (done) break; n += value.length; if (n > 2e7) throw 0; teile.push(value); } u = new Uint8Array(await new Blob(teile).arrayBuffer()); }
  return JSON.parse(new TextDecoder().decode(u));
}
const fotosVon = l => { const o = {}; for (const d of l) for (const t of d?.teile || []) if (t.b && fotos.has(t.b.foto)) o[t.b.foto] = fotos.get(t.b.foto); const fb = fliesenbilderVon(l); return Object.keys(o).length || fb ? {...(Object.keys(o).length && {fo: o}), ...(fb && {fb})} : null; }, fotosRein = o => { fliesenbilderRein(o?.fb); if (o?.fo && typeof o.fo === 'object') { for (const [k, v] of Object.entries(o.fo).slice(0, 60)) if (!fotos.has(k)) fotoRein(k, v); fotosSichern(); } };
const paket = () => { const {neu: _, ...r} = R; return {n: entwurfName(), d: D, r, ...(hier !== HAUS && {raum: hier, rn: raumName(hier)}), ...fotosVon([D])}; };
const allesPaket = () => ({...zustand(), alle: 1, ...fotosVon([...eigene.values()].map(e => e.d)), mt: eigenteile().map(nurTeil), ...(favoriten.length && {mf: favoriten})});
function allesRein(o) {   // komplette Sicherung: Neueres gewinnt, nichts wird gelöscht
  fotosRein(o); if (o.mf) favRein(o.mf); let n = 0; const neuer = (m, e) => !m.has(e.id) || (m.get(e.id).t || 0) < (e.t || 0); merkR(); if (o.raum && (o.raum.v ?? 0) >= RAUM.v && JSON.stringify(haus) === JSON.stringify(saubererRaum(RAUM))) { haus = saubererRaum(o.raum); if (hier === HAUS) R = haus; }
  for (const e of Array.isArray(o.raeume) ? o.raeume : []) if (e && saubereId(e.id) && e.r && neuer(raeume, e)) { const q = raumEintrag(e); raeume.set(e.id, q); if (hier === e.id) R = q.r; }
  for (const e of Array.isArray(o.eigene) ? o.eigene : []) if (e && saubereId(e.id) && e.d && neuer(eigene, e)) { eigene.set(e.id, {id: e.id, name: saubererName(e.name, 'Entwurf'), d: saubererEntwurf(e.d), t: zahl(e.t, 0, 9e15, 0), ...(saubereId(e.raum) && raeume.has(e.raum) && {raum: e.raum})}); delete bilder['v' + e.id]; n++; }
  if (o.hausplan && (!HP || HP.t < o.hausplan.t)) HP = hausSauber(o.hausplan);
  for (const t of Array.isArray(o.mt) ? o.mt.slice(0, 40) : []) { const q = saubererEntwurf({sitzfrei: true, teile: [t]}).teile[0]; if (q?.n && !eigenteile().some(x => x.n === q.n)) merkeTeil(q); } oeffne(offen); return n;
}
const grundriss = r => JSON.stringify([r.w, r.l, r.h, r.schraeg, r.ecke, r.oeffnungen.map(o => [o.art, o.wand, o.x, o.w, o.h, o.y])]);
function paketRaum(o) {   // Raum zum geöffneten Entwurf: den gleichen nehmen, sonst als weiteren Raum anlegen. Das echte Bad wird nie überschrieben
  if (!o.r || typeof o.r !== 'object' || !saubereId(o.raum) && (o.r.v ?? 0) < RAUM.v) return HAUS; const r = saubererRaum(o.r); merkR();
  if (!saubereId(o.raum)) { const eng = q => JSON.stringify([q.w, q.l, q.h, q.schraeg, q.ecke]); if (eng(r) === eng(haus)) return HAUS; }
  const gleich = [...raeume.values()].find(e => grundriss(e.r) === grundriss(r) && (e.id === o.raum || e.name === o.rn)); if (gleich) return gleich.id;
  const id = saubereId(o.raum) && !raeume.has(o.raum) ? o.raum : neueId(); raeume.set(id, {id, name: saubererName(o.rn, saubereId(o.raum) ? 'Raum' : 'Euer Bad, andere Maße'), r, t: Date.now()}); return id;
}
async function codeRein(t) {   // Code, Link oder ganze Nachricht: Entwurf öffnen. Kommt er ein zweites Mal, entsteht keine Kopie
  const o = await entpacke(t); if (o.alle) { const n = allesRein(o); schreibeLokal(); reiter(); male(); return meldung(n ? `${n} ${n === 1 ? 'Entwurf' : 'Entwürfe'} übernommen` : 'Hier war schon alles da'); }
  if (!o.d) throw 0; fotosRein(o); const z = paketRaum(o), d = saubererEntwurf(o.d), n = saubererName(o.n, 'Entwurf'), j = JSON.stringify(d), da = [...eigene.values()].find(e => e.name === n && raumVon(e) === z && JSON.stringify(saubererEntwurf(kopie(e.d))) === j);
  oeffne(da ? da.id : neuerEntwurf(n, d, {raum: z === HAUS ? undefined : z}).id); male(); meldung('Entwurf geöffnet');
}
const APP = window.PLANER;   // nur auf der eigenen Adresse: {link, zugang, installieren, installiert}
const TUN = {
  ausbild: () => ausBild(), neuerraum: () => neuStart(), raumweg: () => raumLoeschen($('[data-tun=raumweg]')),
  teilname() { const it = teil(gewaehlt); dialog(`<h2>Name vom Teil</h2><input type="text" id="name" maxlength="40" aria-label="Name" value="${esc(it.n)}"><div class="zeile" style="margin-bottom:0"><button class="knopf" id="ok">Speichern</button><button class="knopf still" data-zu>Abbrechen</button></div>`); $('#ok').onclick = () => { const n = $('#name').value.trim(); if (n) { aendere(() => { it.n = n; }, 'lage'); merkeTeil(it); } dlg.close(); male(); leiste(); }; },
  malen() { malt = true; pinsel = null; mehrfach = []; zone = null; if (blick.art === 'plan') { blick.art = '3d'; lichtSetzen(); ansichtKnopf(); } waehle(null); tab = 'flaechen'; if (klein()) $('#app').classList.add('zu'); reiter(); markiere(); leiste(); },
  malenaus() { malt = false; leiste(); $('#app').classList.remove('zu'); reiter(); male(); },
  meine: () => meineVerwalten(), radierer: () => pinselAn('weg'), auftragen: () => pinselAn('auf'), pinselaus: () => pinselAus(), pipaus() { pipette = null; leiste(); $('#app').classList.remove('zu'); reiter(); }, flweg: () => fliesenWeg(), einzeln() { mehrfach = []; male(); markiere(); },
  zoneauf() { $('#app').classList.remove('zu'); $('#blatt').scrollTop = 0; male(); reiter(); neu(); },
  zoneweg() { const z = zoneObj(); if (!z) return; aendere(() => { zoneRaus(z); zone = null; }, 'raum'); leiste(); male(); meldung('Bereich gelöscht. Oben rechts rückgängig machen'); },
  zonebreit() { aendere(() => teileVon(zoneObj()).forEach(({w, z}) => { z.x = 0; z.w = w.len; }), 'raum'); male(); leiste(); },
  zonehoch() { aendere(() => teileVon(zoneObj()).forEach(({z}) => { z.y = 0; z.h = 400; }), 'raum'); male(); leiste(); },
  zonelinks() { zoneWeiter(-1); }, zonerechts() { zoneWeiter(1); }, zonerund() { zoneWeiter(0); },
  anpassen() { if (tab !== 'teil') tabVorher = tab; tab = 'teil'; $('#app').classList.remove('zu'); $('#blatt').scrollTop = 0; male(); reiter(); leiste(); neu(); },
  ueberan: () => uebertragStart(), ueberaus: () => uebertragAus(), ueberalle: () => uebernehmen(waende().map(w => ({k: w.k, z: null, d: 'wand'}))),
  draufan() { drauf = gewaehlt; if (klein()) { $('#app').classList.add('zu'); reiter(); } leiste(); }, draufaus() { drauf = null; leiste(); },
  drehen() { aendere(() => { const it = teil(gewaehlt); mitnehmen(it, () => { it.rot = (Math.floor(it.rot / 90) * 90 + 90) % 360; if (def(it).rueck) { const w = waende().find(q => q.rot === it.rot && q.k === naechsteWand(it.x, it.z).k); if (w && !it.auf) anWand(it, w, naechsteWand(it.x, it.z).t); } }); absetzen(); }); if (tab === 'teil') male(); },
  doppelt() { const a = teil(gewaehlt); const v = JSON.stringify([D, R]), n = {...kopie(a), id: neueId()}, k = halb(a), r = a.rot * PI / 180; const m = wert(a, 'w'); for (const s of [1, -1]) { n.x = a.x + Math.cos(r) * m * s; n.z = a.z - Math.sin(r) * m * s; einhalten(n); if (Math.hypot(n.x - a.x, n.z - a.z) > m * .8) break; } D.teile.push(n); absetzen(); zeigeTeil(n); ruecke(); merke(v); waehle(n.id, true); if (tab === 'teil') male(); },
  weg() { const v = JSON.stringify([D, R]), ids = [teil(gewaehlt), ...sitzIn(teil(gewaehlt))].map(t => t.id); D.teile = D.teile.filter(t => !ids.includes(t.id)); for (const id of ids) { const o = bau.teile.get(id); if (o) { bau.g.remove(o); aufraeumen(o); bau.teile.delete(id); } } waehle(null); absetzen(); ruecke(); merke(v); meldung('Entfernt. Oben rechts rückgängig machen'); },
  ganz() { aendere(() => { const it = teil(gewaehlt), w = wandbreite(it); if (!w) return; it.w = rund(w.len); if (it.t === 'dusche') (it.o ||= {}).Glas = 'Vorne'; anWand(it, w, w.len / 2); }); male(); },
  aus() { const it = teil(gewaehlt), n = def(it).n; waehle(null); aendere(() => { for (const t of [it, ...sitzIn(it)]) t.aus = true; }, 'alles'); male(); meldung(`${n} ausgeblendet. Zurückholen unter „Einbauen“`); },
  ausraeumen() { const v = JSON.stringify([D, R]); D.teile = []; waehle(null); zeigeAlles(); merke(v); meldung(ort('Bad', 'Raum') + ' ist leer. Mit Rückgängig kommt alles zurück'); },
  vergleich: () => vergleichen(),
  teilen: () => verschicken(`Entwurf „${entwurfName()}“`, 'Entwurf verschicken', paket()),
  alles: () => verschicken('Alle Räume und Entwürfe', 'Alles mitnehmen', allesPaket()),
  einfuegen() {
    dialog(`<h2>Entwurf öffnen</h2><label class="knopf still breit">PDF oder Datei aussuchen<input type="file" id="pdfdatei" accept="application/pdf,.pdf,.txt,text/plain" style="position:absolute;opacity:0;width:1px;height:1px"></label>${APP ? '<button class="knopf breit" id="ablage" style="margin-top:10px">Kopierte Nachricht einfügen</button>' : ''}<p style="margin:14px 0 6px">${APP ? 'Oder hier von Hand:' : 'Oder die ganze Nachricht einfügen:'}</p><textarea id="code" rows="5" aria-label="Code"></textarea><p id="cf" style="color:var(--warn)"></p><div class="zeile"><button class="knopf" id="nimm">Öffnen</button><button class="knopf still" data-zu>Abbrechen</button></div>`);
    $('#pdfdatei').onchange = async e => { try { const c = new TextDecoder('latin1').decode(await e.target.files[0].arrayBuffer()).match(/BAD[01]:[\w-]+/); if (!c) throw 0; $('#code').value = c[0]; $('#nimm').click(); } catch { $('#cf').textContent = 'In dieser Datei steckt kein Entwurf.'; } };
    $('#nimm').onclick = async () => { try { await codeRein($('#code').value); dlg.close(); } catch { $('#cf').textContent = 'Das ist nicht vollständig. Bitte die ganze Nachricht kopieren.'; } };
    if ($('#ablage')) $('#ablage').onclick = async () => { try { $('#code').value = await navigator.clipboard.readText(); $('#nimm').click(); } catch { $('#cf').textContent = 'Bitte ins Feld tippen und einfügen.'; } };
  },
};
async function teilen(titel, text, url) {   // Teilen-Menü vom Gerät, sonst kopieren
  try { if (navigator.share) { await navigator.share({title: titel, text, url}); return true; } } catch (e) { if (e.name === 'AbortError') return true; } return false;
}
function linkDialog(titel, satz, text, url, mehr = '') {
  dialog(`<h2>${titel}</h2><p>${satz}</p><div class="zeile"><button class="knopf" id="senden">${icon('senden')}Teilen</button><button class="knopf still" id="kopiere">Link kopieren</button></div>${mehr}<p class="fuss" id="vh"></p><button class="knopf still breit" data-zu>Fertig</button>`);
  const kopiere = async () => { const k = $('#kopiere'); try { await navigator.clipboard.writeText(`${text}\n${url}`); k.textContent = 'Kopiert'; } catch { $('#vh').innerHTML = `<textarea rows="4" readonly>${esc(url)}</textarea>`; } };
  $('#kopiere').onclick = kopiere; $('#senden').onclick = async () => { if (!await teilen(titel, text, url)) kopiere(); };
}
async function verschicken(was, titel, inhalt) {
  if (APP) {
    if (hier === HAUS && !inhalt.alle && JSON.stringify(saubererRaum(inhalt.r)) === JSON.stringify(saubererRaum(RAUM))) delete inhalt.r;   // der Raum ist bekannt, der Link bleibt kurz
    const code = await packe(inhalt), url = `${APP.zugang()}&e=${code}`;
    if (url.length < 12000) return linkDialog(titel, inhalt.alle ? 'Den Link an dich selbst schicken und auf dem anderen Gerät antippen. Dann ist alles da.' : 'Wer den Link antippt, sieht den Entwurf sofort und kann weiterplanen. Deiner bleibt, wie er ist.', was + ' im Einrichtungsplaner', url);
    dialog(`<h2>${titel}</h2><p>Durch Fotos oder viele Entwürfe ist das zu groß für einen Link. Schick es als Datei. Auf dem anderen Gerät: „Teilen“, dann „Entwurf öffnen“.</p><button class="knopf breit" id="datei">Datei teilen</button><p class="fuss" id="vh"></p><button class="knopf still breit" data-zu>Fertig</button>`);
    $('#datei').onclick = async e => { if (!await sichere(e.currentTarget, (inhalt.alle ? 'Einrichtungsplaner-alles' : dateiname('x').slice(0, -2)) + '.txt', new Blob([code], {type: 'text/plain'}))) $('#vh').textContent = 'Das hat nicht geklappt. Bitte noch einmal.'; }; return;
  }
  const c = await packe(inhalt), text = `${was}. Im Einrichtungsplaner auf „Teilen“ und „Entwurf öffnen“ tippen und diese ganze Nachricht einfügen:\n\n${c}`, lang = text.length > 60000;
  dialog(`<h2>${titel}</h2><p>${lang ? 'Für WhatsApp ist das zu lang. Kopieren und als E-Mail oder Notiz schicken, oder als Datei speichern.' : 'Kopieren und zum Beispiel per WhatsApp senden.'} Auf dem anderen Gerät auf „Teilen“ und „Entwurf öffnen“ tippen.</p><textarea id="code" rows="5" readonly>${esc(text)}</textarea><p class="fuss" id="vh"></p><div class="zeile" style="margin-bottom:0"><button class="knopf" id="kopiere">Kopieren</button><button class="knopf still" id="datei">Als Datei</button><button class="knopf still" data-zu>Fertig</button></div>`);
  $('#kopiere').onclick = async e => { const k = e.currentTarget; try { await navigator.clipboard.writeText(text); k.textContent = 'Kopiert'; } catch { $('#code').select(); k.textContent = 'Markiert, bitte kopieren'; } };
  $('#datei').onclick = async e => { if (!await sichere(e.currentTarget, (inhalt.alle ? 'Einrichtungsplaner-alles' : dateiname('x').slice(0, -2)) + '.txt', new Blob([text], {type: 'text/plain'}))) $('#vh').textContent = 'Hier lässt sich keine Datei speichern. Bitte kopieren.'; };
}
function umbenennen(id) {
  const e = eigene.get(id); if (!e) return meldung('Ändere etwas, dann wird es dein eigener Entwurf');
  dialog(`<h2>Entwurf</h2><p>Name</p><input type="text" id="name" maxlength="60" value="${esc(e.name)}"><div class="zeile"><button class="knopf" id="ok">Speichern</button><button class="knopf still" id="kop">Kopie anlegen</button><button class="knopf weg" id="loeschen">Löschen</button></div>`);
  $('#ok').onclick = () => { e.name = $('#name').value.trim() || e.name; e.t = Date.now(); schreibeLokal(); dlg.close(); kopf(); male(); };
  $('#kop').onclick = () => { const n = neuerEntwurf(e.name + ' Kopie', kopie(e.d), {raum: e.raum}).id; dlg.close(); oeffne(n); male(); };
  $('#loeschen').onclick = async b => { const k = b.currentTarget; if (!k.dataset.sicher) { k.dataset.sicher = 1; k.textContent = 'Wirklich löschen?'; return; } eigene.delete(id); dlg.close(); delete zuletzt[raumVon(e)]; if (offen === id) { offen = 't-nord'; raumOeffnen(raumVon(e)); } schreibeLokal(); male(); };
}

function setzeClean(an) { clean = an; document.querySelectorAll('[data-clean]').forEach(k => k.setAttribute('aria-pressed', an)); if (an && gewaehlt && kleinkram(teil(gewaehlt))) waehle(null); zeigeAlles(); }

/* ---------- Klicks und Eingaben ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const s = b.dataset;
  if (s.tab) geheZu(s.tab); else if (b.id === 'zu') { $('#app').classList.add('zu'); reiter(); neu(); }
  else if (s.tun) TUN[s.tun]();
  else if (s.ansicht) { blick.art = s.ansicht; lichtSetzen(); ansichtKnopf(); leiste(); ren.shadowMap.needsUpdate = true; markiere(); }
  else if (b.id === 'zurueck') springe(undo, redo); else if (b.id === 'vor') springe(redo, undo); else if (b.id === 'titel') umbenennen(offen);
  else if (s.platz !== undefined) setzePlatz(!platz);
  else if (s.leer !== undefined) { setzeLeer(!leer); meldung(leer ? (da().some(istWanne) ? 'Alles ausgeblendet, nur die Wanne bleibt' : 'Alles ausgeblendet') + '. Nochmal tippen holt alles zurück' : 'Alles wieder da'); }
  else if (s.anwand) { aendere(() => { const it = teil(gewaehlt), w = waende().find(q => q.k === s.anwand); anWand(it, w, rund((it.x - w.a[0]) * w.dx + (it.z - w.a[1]) * w.dz)); einhalten(it); }); male(); zeigeWand(s.anwand); }
  else if (s.clean !== undefined) { setzeClean(!clean); meldung(clean ? 'Alles Herumliegende ist weg. Nochmal tippen holt es zurück' : 'Alles wieder da'); }
  else if (b.id === 'mitte') blickMitte(); else if (b.id === 'abend') { if (hausAn) b.setAttribute('aria-pressed', abend = !abend); else if (abend || tagAn) abend = tagAn = false; else if (D.licht.tag < 12) tagAn = true; else abend = true; lichtSetzen(); if (tab === 'licht') male(); }
  else if (b.id === 'foto') foto(); else if (b.id === 'vorher') vergleichen(); else if (b.id === 'speichern') speichern(); else if (b.id === 'los') { rundgang(true); meldung(matchMedia('(pointer:coarse)').matches ? 'Links laufen, rechts umsehen' : 'Tasten W A S D zum Laufen, ziehen zum Umsehen'); } else if (b.id === 'fertig') rundgang(false); else if (b.id === 'bewegen') lauf.lage ? bewegungAus() : bewegungAn(); else if (b.id === 'schritte') { lauf.schritte = !lauf.schritte; b.setAttribute('aria-pressed', lauf.schritte); if (lauf.schritte) meldung('Geh langsam los und pass auf echte Möbel auf'); } else if (b.id === 'tipps') dialog(`<h2>Tipps</h2><p>Einfache Faustregeln. Die Planung vom Installateur ersetzen sie nicht.</p>${pruefen().map(([id, t]) => `<button class="karte2" style="display:block;width:100%;text-align:left;min-height:48px" data-zeig="${id}">${esc(t)}</button>`).join('')}<div class="zeile"><button class="knopf still" data-zu>Fertig</button></div>`);
  else if (s.n && N) neuKlick(s, b); else if (s.raum) { if (s.raum !== hier) { raumOeffnen(s.raum); reiter(); male(); } } else if (s.farbwelt) farbwelt(s.farbwelt); else if (s.eigen) { const q = eigenteile().find(t => t.n === s.eigen); if (q) { teilRein(q); meldung('Eingebaut. Jetzt ziehen zum Verschieben'); } }
  else if (s.bfarbe) { aendere(() => { teil(gewaehlt).b.c = s.bfarbe; }); male(); } else if (s.bra) { aendere(() => { teil(gewaehlt).b.ra = s.bra; }); male(); } else if (s.bform) { aendere(() => { const b = teil(gewaehlt).b; if (s.bform === 'Rund') b.rund = true; else delete b.rund; }); male(); }
  else if (s.dachform) { aendere(() => { const q = R.schraeg; delete q.bis; delete q.beide; if (s.dachform === 'teils') q.bis = rund(dachTiefe(R) / 2); if (s.dachform === 'zwei') q.beide = true; D.teile.forEach(einhalten); }, 'raum'); male(); }
  else if (s.zeig !== undefined) { dlg.close(); if (s.zeig) waehle(s.zeig); }
  else if (s.oeffne) { oeffne(s.oeffne); male(); } else if (s.mehr) umbenennen(s.mehr);
  else if (s.filter) { filter = +s.filter; suche = ''; if (tab === 'licht') geheZu('einbauen'); else male(); }
  else if (s.stimmung || s.kelvin || s.zeit) { aendere(() => { if (s.stimmung) abend = tagAn = false; else lichtFest(); Object.assign(D.licht, s.kelvin ? {farbe: +s.kelvin} : s.zeit ? {tag: +s.zeit} : STIMMUNG[s.stimmung][1]); if (s.kelvin) for (const t of da()) if (t.li?.k) { delete t.li.k; if (!Object.keys(t.li).length) delete t.li; zeigeTeil(t); } }, 'lage'); male(); }
  else if (s.ecke) eckeAn(s.ecke);
  else if (s.glanz) { aendere(() => setze('F.g', +s.glanz), 'raum'); male(); }
  else if (s.lampauf) { lampeAuf = lampeAuf === s.lampauf ? '' : s.lampauf; male(); markiere(); }
  else if (s.lampk) { aendere(() => { const t = teil(s.lampk); t.li = {...t.li, k: +s.wert}; if (!s.wert) delete t.li.k; if (!Object.keys(t.li).length) delete t.li; zeigeTeil(t); }, 'lage'); male(); }
  else if (s.neu) { const v = JSON.stringify([D, R]), it = einbau(s.neu); if (leer && !istWanne(it)) setzeLeer(false); if (clean && kleinkram(it)) setzeClean(false); absetzen(); zeigeTeil(it); ruecke(); merke(v); waehle(it.id, true); if (klein()) { $('#app').classList.add('zu'); reiter(); } meldung(kollision(it) ? 'Kaum Platz frei. Zieh es an die richtige Stelle' : 'Eingebaut. Jetzt ziehen zum Verschieben'); }
  else if (s.tausch) { aendere(() => { const it = teil(gewaehlt), w = wandVon(it), n = KATALOG[s.tausch], alt = it.t, y = it.y; for (const k of ['w', 'd', 'h', 'y', 'c', 'o', 'e', 'n', 'b', 'gl', 'auf']) delete it[k]; it.t = s.tausch; if (n.ort === 'wand' && KATALOG[alt].ort === 'wand') it.y = y; if ((n.rueck || n.ort === 'wand')) { const q = w || naechsteWand(it.x, it.z); anWand(it, q, q.t); } }); leiste(); male(); }
  else if (s.ziel) { wandwahl = s.ziel; zone = null; zeigeWand(s.ziel); male(); leiste(); markiere(); }
  else if (s.schnell) schnell(s.schnell); else if (s.zone !== undefined) { zone = s.zone || null; male(); leiste(); markiere(); }
  else if (s.wandfarbe) { wandfarbe(s.wandfarbe); male(); }
  else if (s.fliese !== undefined) { fliese(s.fliese); male(); }
  else if (s.fuge) { aendere(() => ziele().forEach(z => z.fuge = s.fuge), 'raum'); male(); }
  else if (s.rot) { aendere(() => { const it = teil(gewaehlt); mitnehmen(it, () => { it.rot = +s.rot; }); absetzen(); }); male(); }
  else if (s.material) { aendere(() => { const it = teil(gewaehlt); (it.c ||= {})[s.teil] = s.material; }); male(); }
  else if (s.option) { aendere(() => { const it = teil(gewaehlt), ohne = /^Ohne/.test(it.o?.Becken); (it.o ||= {})[s.option] = s.wert; if (it.t === 'dusche' && s.option === 'Glas') delete it.gl; if (it.t === 'rillenwasch' && ohne !== /^Ohne/.test(it.o.Becken)) it.h = klemm(wert(it, 'h') + (ohne ? 13 : -13), 30, 130);   /* ohne Becken bleibt Platz für ein eigenes */ }); male(); }
  else if (s.ecke) { aendere(() => { R.ecke.ort = +s.ecke; D.teile.forEach(einhalten); }, 'raum'); male(); }
  else if (s.schraeg) { aendere(() => { R.schraeg.seite = s.schraeg; D.teile.forEach(einhalten); }, 'raum'); male(); }
  else if (s.owand) { aendere(() => R.oeffnungen[s.nr].wand = s.owand, 'raum'); male(); } else if (s.awand) { aendere(() => R.anschluesse[s.nr].wand = s.awand, 'raum'); male(); }
  else if (s.brett) { aendere(() => { R.oeffnungen[s.nr].brett = s.brett; }, 'raum'); male(); }
  else if (s.anschlag) { aendere(() => { const o = R.oeffnungen[s.anschlag]; o.anschlag = o.anschlag === 'links' ? 'rechts' : 'links'; }, 'raum'); male(); } else if (s.innen) { aendere(() => { const o = R.oeffnungen[s.innen]; o.innen = !o.innen; }, 'raum'); male(); }
  else if (s.loesche) { aendere(() => (s.loesche[0] === 'o' ? R.oeffnungen : R.anschluesse).splice(+s.loesche.slice(1), 1), 'raum'); raumAuf = ''; male(); }
  else if (s.plus) { raumAuf = 'o' + R.oeffnungen.length; aendere(() => R.oeffnungen.push({id: neueId(), art: s.plus, wand: s.plus === 'nische' ? 'C' : 'B', x: s.plus === 'nische' ? 30 : 60, w: s.plus === 'tuer' ? 80 : 60, h: {tuer: 203, nische: 35}[s.plus] || 80, y: s.plus === 'tuer' ? 0 : 120, anschlag: 'links', innen: true, d: 12, kasten: 0}), 'raum'); male(); }
  else if (s.plusa) { raumAuf = 'a' + R.anschluesse.length; zeigeAnschluss = true; aendere(() => R.anschluesse.push({id: neueId(), art: s.plusa, wand: 'A', x: 40, y: s.plusa === 'strom' ? 110 : 50, ...(s.plusa === 'abfluss' ? {d: 40} : null)}), 'raum'); male(); }
  else if (s.schritt) { const n = b.parentNode.querySelector('input'); regle(b, +n.value + +s.schritt, 1); }
});
function wandfarbe(c, live) { const f = () => wandwahl === 'decke' ? D.decke = c : ziele().forEach(z => z.farbe = c); if (live) { regelVor ??= JSON.stringify([D, R]); f(); zeigeRaum(); } else if (regelVor) { f(); zeigeRaum(); const v = regelVor; regelVor = null; merke(v); } else aendere(f, 'raum'); }
$('#blatt').addEventListener('input', e => { const t = e.target; if (t.type === 'range') { if (t.closest('.regler')) regle(t, +t.value); } else if (t.id === 'eigenfarbe') wandfarbe(t.value, 1); else if (t.id === 'suche') { suche = t.value; const p = t.selectionStart; male(); const n = $('#suche'); n.focus(); n.setSelectionRange(p, p); } });
$('#blatt').addEventListener('change', e => {
  const t = e.target; if (t.closest('.regler')) { if (t.value !== '') regle(t, +t.value, 1); t.closest('.regler').querySelector('[type=number]').value = t.closest('.regler').querySelector('[type=range]').value; }
  else if (t.id === 'eigenfarbe') { wandfarbe(t.value); male(); }
  else if (t.id === 'ecke') { aendere(() => { R.ecke.an = t.checked; D.teile.forEach(einhalten); }, 'raum'); male(); }
  else if (t.id === 'schraeg') { aendere(() => { R.schraeg.an = t.checked; D.teile.forEach(einhalten); }, 'raum'); male(); }
  else if (t.dataset.lampe) { aendere(() => { lichtFest(); lampeAn([teil(t.dataset.lampe)], t.checked); lichtSetzen(); }, 'lage'); male(); }
  else if ('ecken' in t.dataset) eckenAlle();
  else if ('eckendusche' in t.dataset) { aendere(() => { if (t.checked) D.dusche.wand.an = 1; else delete D.dusche.wand.an; }, 'raum'); male(); }
  else if (t.dataset.lampen) { aendere(() => { lichtFest(); lampeAn(da().filter(q => leuchtet(q) && istLed(q) === (t.dataset.lampen === 'led')), t.checked); lichtSetzen(); }, 'lage'); male(); }
  else if (t.dataset.bfarbeFrei !== undefined) { aendere(() => { teil(gewaehlt).b.c = t.value; }); male(); }
  else if (t.id === 'raumname') { const e = raeume.get(hier); e.name = saubererName(t.value.trim(), e.name); e.t = Date.now(); schreibeLokal(); kopf(); male(); }
  else if (t.dataset.an) { const it = teil(t.dataset.an); if (gewaehlt === it.id) waehle(null); aendere(() => { if (it.aus) delete it.aus; else it.aus = true; }, 'alles'); male(); }
  else if (t.id === 'anschluss') { zeigeAnschluss = t.checked; zeigeRaum(); }
  else if (t.id === 'echt' || t.id === 'kostenan') { t.id === 'echt' ? R.beispiel = !t.checked : R.kosten = t.checked; R.neu = 1; stand = JSON.stringify([D, R]); schreibeLokal(); tippsZeigen(); reiter(); if (t.id === 'kostenan' && t.checked) meldung('Der Bereich „Kosten“ ist jetzt da'); }
  else if (t.dataset.preis) { const v = klemm(+t.value || 0, 0, 1e6), k = t.dataset.preis, vor = JSON.stringify([D, R]); if (k === 'arbeit') D.arbeit = v; else if (k[0] === 't') teil(k.slice(2)).e = v; else D.preise[k.slice(2)] = v; merke(vor); $('#summe').textContent = euro(posten().reduce((a, x) => a + x.summe, 0) + D.arbeit); }
});
$('#blatt').addEventListener('toggle', e => { if (e.target.dataset?.masse !== undefined) maßeAuf = e.target.open; if (e.target.dataset?.auf) { if (e.target.open) raumAuf = e.target.dataset.auf; else if (raumAuf === e.target.dataset.auf) raumAuf = ''; } }, true);
addEventListener('keydown', e => {
  if (dlg.open || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; const k = e.key;
  if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'z') { e.preventDefault(); return e.shiftKey ? springe(redo, undo) : springe(undo, redo); } if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'y') { e.preventDefault(); return springe(redo, undo); }
  if (blick.art === 'innen') { const w = {ArrowUp: 'w', ArrowDown: 's', ArrowLeft: 'a', ArrowRight: 'd'}[k] || k.toLowerCase(); if (k === 'Escape' && lauf.an) return rundgang(false); if ('wasd'.includes(w) && w.length === 1 && !gewaehlt && !e.ctrlKey && !e.metaKey) { e.preventDefault(); lauf.tasten.add(w); return; } }
  const it = teil(gewaehlt); if (!it || e.ctrlKey || e.metaKey) return; const p = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[k];
  if (p) { if (e.target.closest?.('[role=tablist]')) return; e.preventDefault(); const v = JSON.stringify([D, R]), s = e.shiftKey ? 10 : 1; it.x += p[0] * s; it.z += p[1] * s; if (def(it).ort === 'wand') { const w = naechsteWand(it.x, it.z); anWand(it, w, w.t); } einhalten(it); absetzen(); ruecke(); merke(v); if (tab === 'teil') male(); }
  else if (k === 'Delete' || k === 'Backspace') TUN.weg(); else if (k.toLowerCase() === 'r' && def(it).ort !== 'wand') TUN.drehen(); else if (k === 'Escape') waehle(null);
});
addEventListener('keyup', e => lauf.tasten.delete({ArrowUp: 'w', ArrowDown: 's', ArrowLeft: 'a', ArrowRight: 'd'}[e.key] || e.key.toLowerCase())); addEventListener('blur', () => lauf.tasten.clear());
async function foto() {
  const g = gewaehlt; waehle(null, true); auswahl.visible = false; const B = buehne.clientWidth, H = buehne.clientHeight, f = Math.min(3, 2400 / Math.max(B, H)); stelleKamera(); sichtbarkeit(bau); const b2 = rund(B * f), h2 = rund(H * f); let u = knips(b2, h2, szene, kam); if (!fein.aus) try { feinHalt(); ren.setPixelRatio(1); ren.setSize(b2, h2, false); while (fein.n < SCHRITTE) feinSchritt(b2, h2); u = ren.domElement.toDataURL('image/jpeg', .92); ren.setPixelRatio(lauf.an ? Math.min(dpr, 1.5) : dpr); } catch { fein.aus = true; } auswahl.visible = true; gB = 0; neu(); if (g) waehle(g, true);
  bildRaus(u);
}
function bildRaus(u) {
  dialog(`<img alt="Bild vom Raum" src="${u}"><p style="margin:10px 0 0">Am Handy: lange auf das Bild drücken, um es zu speichern oder zu teilen.</p><div class="zeile" style="margin-bottom:0"><button class="knopf" id="laden2">Bild speichern</button><button class="knopf still" data-zu>Fertig</button></div>`, 1);
  const k = $('#laden2'); k.onclick = async () => { const s = atob(u.split(',')[1]); if (!await sichere(k, dateiname('jpg'), new Blob([Uint8Array.from(s, c => c.charCodeAt(0))], {type: 'image/jpeg'}))) k.hidden = true; };
}

/* ========== PDF-Mappe: Bilder, Grundrisse, Wände, Liste ========== */
let mappeLaeuft = false; const MAPPE = {bilder: ['Bilder vom Raum', true], plan: ['Grundriss ohne Maße', true], masse: ['Grundriss mit Maßen', true], waende: ['Alle Wände mit Maßen', true], liste: ['Liste mit Möbeln und Material', true]};
const pause = () => new Promise(r => setTimeout(r));
const entwurfName = () => vorlage(offen)?.name || eigene.get(offen)?.name || 'Entwurf';
async function belichten(b, h, schritte) {   // aktuelle Kamera fotografieren, wenn das Gerät schnell genug ist mit weichem Licht
  ren.setPixelRatio(1); ren.setSize(b, h, false); ren.shadowMap.needsUpdate = true;
  if (!fein.aus) try { feinHalt(); let t = performance.now(); while (fein.n < schritte) { feinSchritt(b, h); if (fein.n < schritte && performance.now() - t > 90) { await pause(); t = performance.now(); } } return ren.domElement.toDataURL('image/jpeg', .9); } catch { fein.aus = true; }
  ren.render(szene, kam); return ren.domElement.toDataURL('image/jpeg', .9);
}
async function raumBild(q, b, h, schritte = 36) { Object.assign(blick, q); lichtSetzen(); szene.background = new T.Color(q.art === '3d' ? '#f3f1ed' : '#d9d6d0'); stelleKamera(b, h); sichtbarkeit(bau); return belichten(b, h, schritte); }
async function planBild(mitte, vor, hoch, bm, hm, zeig, px = 1500) {   // maßstäbliches Bild: Kamera sehr weit weg, dadurch ohne Fluchtlinien
  blick.art = '3d'; lichtSetzen(); szene.background = new T.Color('#ffffff'); const W = 300, f = kam.far, b = rund(px * Math.min(1, bm / hm)), h = rund(b * hm / bm);
  kam.fov = 2 * Math.atan(hm / 2 / W) * 180 / PI; kam.aspect = bm / hm; kam.near = W - 12; kam.far = W + 12; kam.up.set(...hoch); kam.position.set(...mitte).addScaledVector(new T.Vector3(...vor), W); kam.lookAt(...mitte); kam.updateProjectionMatrix(); kam.updateMatrixWorld();
  sichtbarkeit(bau); bau.decke.visible = false; zeig(); const u = await belichten(b, h, 24); kam.far = f; return u;
}
const anDerWand = (it, w) => !['decke'].includes(def(it).ort) && !def(it).flach ? spanne(it, w, def(it).ort === 'auf' ? 30 : 8) : null;
function blickpunkte() {   // gute Standpunkte im Raum: genug Abstand, freie Sicht auf Waschplatz, WC, Dusche und Wanne
  const hohe = da().filter(i => !belanglos(i) && hoehe(i) + wert(i, 'h') > 140 && wert(i, 'd') > 14 && def(i).k !== 2).map(kiste), dusche = da().filter(i => def(i).k === 2 && !def(i).lose).map(kiste), e = eckblock(), l = [], haengt = da().filter(i => def(i).ort === 'decke' && wert(i, 'h') > 40);
  const in_ = (k, x, z, r) => x > k.x0 - r && x < k.x1 + r && z > k.z0 - r && z < k.z1 + r, platz = (x, z) => x > 18 && z > 18 && x < R.w - 18 && z < R.l - 18 && !(e && in_(e, x, z, 18)) && ![...hohe, ...dusche].some(k => in_(k, x, z, 14)) && !haengt.some(i => Math.hypot(i.x - x, i.z - z) < 85);
  for (const [k, n, nur] of [[0, 'Blick zum Waschplatz'], [3, 'Blick zur Wanne'], [2, 'Blick zur Dusche'], [1, 'Blick zum WC'], [9, 'Blick zur Küchenzeile', ['kspuele', 'kherd', 'kunter']], [11, 'Blick zum Esstisch', ['esstisch', 'eckbank']], [12, 'Blick zum Sofa', ['sofa', 'sessel']], [12, 'Blick zum Fernseher', ['tvmoebel']], [13, 'Blick zum Bett', ['bett']], [16, 'Blick zum Kinderbett', ['kinderbett', 'babybett']], [14, 'Blick zum Schrank', ['kleiderschrank', 'buecherregal']], [15, 'Blick zum Schreibtisch', ['schreibtisch']], [17, 'Blick zur Garderobe', ['garderobe']]]) {
    if (l.length > 5) break; const it = da().filter(i => def(i).k === k && !def(i).lose && (!nur || nur.includes(i.t)) && !['papier', 'papierst', 'buerste', 'rinne', 'glaswand'].includes(i.t) && !i.t.startsWith('eimer')).sort((a, b) => wert(b, 'w') - wert(a, 'w'))[0]; if (!it) continue;
    const a = it.rot * PI / 180, vx = Math.sin(a), vz = Math.cos(a), soll = k === 1 ? 170 : nur ? 215 + wert(it, 'w') * .25 : 215; let best = null;
    for (let x = 20; x < R.w; x += 12) for (let z = 20; z < R.l; z += 12) { if (!platz(x, z)) continue; const dx = x - it.x, dz = z - it.z, m = Math.hypot(dx, dz), c = (dx * vx + dz * vz) / m; let zu = 0; for (const u of [-.42, 0, .42]) for (let t = .06; t < .8; t += .06) { const X = x - (dx - vz * u * wert(it, 'w')) * t, Z = z - (dz + vx * u * wert(it, 'w')) * t; if (e && in_(e, X, Z, 1) || hohe.some(q => q.x0 !== kiste(it).x0 && in_(q, X, Z, 1))) zu++; } const p = Math.abs(m - soll) / 100 + Math.abs(c - (k === 2 ? 1 : .82)) * 1.6 + zu * .6; if (m > 70 && (!best || p < best.p)) best = {p, x, z, m}; }
    if (best) l.push([n, {art: 'innen', ex: best.x, ez: best.z, gier: Math.atan2(it.x - best.x, best.z - it.z), neig: -Math.atan2(160 - (k === 3 ? 65 : k === 1 ? 80 : 105), best.m), winkel: 76}]);
  }
  return l;
}
/* ---------- Zeichnen im Maßstab ---------- */
const DUNKEL = '#22282b', FEIN = '#6b7478', BLAU = '#1c5468';
const massstab = (b, h, platzB, platzH) => [15, 20, 25, 30, 40, 50, 75, 100, 150].find(m => b * 10 / m <= platzB && h * 10 / m <= platzH) || 200;
function kette(p, pkt, werte, o = {}) {   // Maßkette: pkt(wert) liefert den Ort, werte aufsteigend; quer = Richtung nach außen
  const [qx, qy] = o.quer, dreh = o.dreh || 0; const L = werte.map(v => [v, pkt(v)]); if (L.length < 2) return; p.linie([L[0][1], L.at(-1)[1]], {f: FEIN, b: .13});
  for (const [, [x, y]] of L) { const s = .9; p.linie([[x - qx * 1.6, y - qy * 1.6], [x + qx * 1.2, y + qy * 1.2]], {f: FEIN, b: .1}); const tx = -qy, ty = qx; p.linie([[x - (tx + qx) * s, y - (ty + qy) * s], [x + (tx + qx) * s, y + (ty + qy) * s]], {f: DUNKEL, b: .28}); }
  for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], t = rund(b[0] - a[0]), m = Math.hypot(b[1][0] - a[1][0], b[1][1] - a[1][1]), g = o.g || 7; if (t < 1 || m < 1.6) continue; const eng = Pdf.breite(t, g) > m - .6 ? Math.max(4.6, g * (m - .5) / Pdf.breite(t, g)) : g, r = dreh * PI / 180, aus = qx > .5 || qy > .5, n = aus ? -.9 - eng * .26 : .9, X = (a[1][0] + b[1][0]) / 2 - Math.sin(r) * n, Y = (a[1][1] + b[1][1]) / 2 - Math.cos(r) * n, B = Pdf.breite(t, eng) / 2 + .3, H = eng * .26; p.linie(dreh ? [[X + .3, Y - B], [X + .3, Y + B], [X - H - .2, Y + B], [X - H - .2, Y - B]] : [[X - B, Y + .3], [X + B, Y + .3], [X + B, Y - H - .2], [X - B, Y - H - .2]], {zu: 1, b: 0, fuell: '#ffffff'}).text(X, Y, t, {g: eng, an: 'mitte', dreh, fett: o.fett, f: DUNKEL}); }
}
const stufen = (l, max, min = 4) => { const r = [0, max]; for (const v of l) if (v >= .8 && max - v >= .8 && r.every((q, i) => i < 2 || Math.abs(q - v) >= min)) r.push(v); return r.sort((a, b) => a - b); };   // Wichtiges zuerst: Was zu nah an einem schon gemerkten Maß liegt, entfällt
const wichtig = l => [...l].sort((a, b) => (def(a).ort ? 1 : 0) - (def(b).ort ? 1 : 0) || wert(b, 'w') - wert(a, 'w'));
function planLage(platzB, platzH, x0, y0, rand) { const m = massstab(R.w + 2 * rand, R.l + 2 * rand, platzB, platzH), s = 10 / m, ox = x0 + (platzB - R.w * s) / 2, oy = y0 + (platzH - R.l * s) / 2; return {m, s, X: x => ox + x * s, Y: z => oy + z * s}; }
function planWaende(p, L) {   // Wände mit Fenster, Tür und Nische
  const {s, X, Y} = L, D1 = 18, W = waende(), P = (w, t, n) => [X(w.a[0] + w.dx * t + w.nx * n), Y(w.a[1] + w.dz * t + w.nz * n)];
  for (const w of W) { const a = w.ka ? -D1 : 0, b = w.len + (w.kb ? D1 : 0); p.linie([P(w, a, 0), P(w, b, 0), P(w, b, -D1), P(w, a, -D1)], {zu: 1, b: 0, fuell: '#3b4347'}); }
  for (const w of W) for (const o of R.oeffnungen.filter(o => o.wand === w.k && o.x < w.len)) {
    const a = o.x, b = Math.min(w.len, o.x + o.w), feld = (t, n0, n1, f) => p.linie([P(w, a, n0), P(w, b, n0), P(w, b, n1), P(w, a, n1)], {zu: 1, fuell: f, ...t});
    if (o.art === 'nische') { const t = Math.min(o.d, D1 - 3); feld({b: 0}, .2, -t, '#ffffff'); p.linie([P(w, a, 0), P(w, a, -t), P(w, b, -t), P(w, b, 0)], {f: DUNKEL, b: .2}); p.linie([P(w, a, 0), P(w, b, 0)], {f: FEIN, b: .13, strich: [1, .7]}); }
    else if (o.art === 'fenster') { feld({f: DUNKEL, b: .2}, 0, -D1, '#ffffff'); for (const n of [-D1 * .42, -D1 * .62]) p.linie([P(w, a, n), P(w, b, n)], {f: DUNKEL, b: .18}); }
    else { feld({b: 0}, .4, -D1 - .4, '#ffffff'); const re = o.anschlag === 'rechts', h = re ? b : a, v = re ? -1 : 1, i = o.innen ? 1 : -1, n0 = o.innen ? 0 : -D1, B = b - a, pts = []; for (let k = 0; k <= 16; k++) { const q = k / 16 * PI / 2; pts.push(P(w, h + v * B * Math.cos(q), n0 + i * B * Math.sin(q))); } p.linie(pts, {f: FEIN, b: .13, strich: [1, .8]}); p.linie([P(w, h, n0), P(w, h, n0 + i * B)], {f: FEIN, b: .3}); for (const t of [a, b]) p.linie([P(w, t, 0), P(w, t, -D1)], {f: DUNKEL, b: .25}); }
  }
}
function planMoebel(p, L, nummer) {   // Möbel als Zeichnung, von unten nach oben
  const {s, X, Y} = L, l = da().filter(i => def(i).ort !== 'decke').sort((a, b) => (def(b).flach ? 1 : 0) - (def(a).flach ? 1 : 0) || hoehe(a) - hoehe(b)), marken = [];
  for (const it of l) {
    const k = def(it), n = nischenplatz(it), a = it.rot * PI / 180, c = Math.cos(a), q = Math.sin(a), w = wert(it, 'w'), d = wert(it, 'd'), x0 = it.x + (n?.x || 0), z0 = it.z + (n?.z || 0), P = (u, v) => [X(x0 + c * u + q * v), Y(z0 - q * u + c * v)];
    const eck = (w, d, o, u = 0, v = 0) => p.linie([P(u - w / 2, v - d / 2), P(u + w / 2, v - d / 2), P(u + w / 2, v + d / 2), P(u - w / 2, v + d / 2)], {zu: 1, f: DUNKEL, b: .16, ...o}), oval = (w, d, u, v, o, e = 2) => p.linie(Array.from({length: 40}, (_, i) => { const t = i * PI / 20, C = Math.cos(t), S = Math.sin(t); return P(u + w / 2 * Math.sign(C) * Math.abs(C) ** (2 / e), v + d / 2 * Math.sign(S) * Math.abs(S) ** (2 / e)); }), {zu: 1, f: DUNKEL, b: .16, ...o});
    const hell = {fuell: '#ffffff'}, holz = {fuell: '#efe9df'};
    if (k.ort === 'wand' && k.k >= 9 && hoehe(it) > 110) eck(w, d, {f: FEIN, b: .1});   // hängt darüber: nur als Umriss
    else if (k.flach) { it.o?.Form === 'Rund' || it.b?.rund ? oval(w, d, 0, 0, {fuell: '#f4f2ee', f: '#a9aeb0'}) : eck(w, d, {fuell: '#f4f2ee', f: '#a9aeb0'}); }
    else if (k.abfluss) { const t = {wcv: 20, stehwc: 18, wcretro: 20, wcmodul: 11}[it.t] || 0; if (t) eck(w, t, hell, 0, -d / 2 + t / 2); oval(Math.min(w, 38), d - t, 0, t / 2, hell, 2.6); oval(Math.min(w, 38) * .62, (d - t) * .6, 0, t / 2 + 3, {f: FEIN}, 2.2); }
    else if (k.k === 3 && !k.lose) { const f = it.t === 'freiwanne' && it.o?.Form !== 'Eckig' ? 2.2 : 12; oval(w, d, 0, 0, hell, f); oval(w - 13, d - 13, 0, 0, {f: FEIN}, f === 12 ? 6 : 2.2); oval(4, 4, w * .3, 0, {f: FEIN}); }
    else if (k.k === 2 && !k.lose && !['glaswand', 'rinne'].includes(it.t)) { eck(w, d, {fuell: '#eef4f5'}); p.linie([P(-w / 2, -d / 2), P(w / 2, d / 2)], {f: '#a9b8bc', b: .12}); p.linie([P(w / 2, -d / 2), P(-w / 2, d / 2)], {f: '#a9b8bc', b: .12}); oval(6, 6, 0, 0, {...hell, f: FEIN}); }
    else if (/^Ohne/.test(it.o?.Becken)) eck(w, d, holz);
    else if (k.k === 0) { eck(w, d, holz); const zwei = it.o?.Becken === 'Zwei'; for (const u of zwei ? [-w / 4, w / 4] : [0]) oval(Math.min(52, (zwei ? w / 2 : w) - 10), d - 16, u, 3, {...hell, f: FEIN}, /rund|oval/.test(it.o?.Becken) || it.t === 'waschplatte' ? 2 : 6); }
    else if (['bett', 'kinderbett', 'babybett'].includes(it.t)) { eck(w, d, holz); const n = w > 125 ? 2 : 1, b = (w - 14) / n; for (let i = 0; i < n; i++) eck(b - 8, 34, {...hell, f: FEIN}, (i - (n - 1) / 2) * b, -d / 2 + 30); p.linie([P(-w / 2 + 4, -d / 2 + 62), P(w / 2 - 4, -d / 2 + 62)], {f: FEIN, b: .12}); }
    else if (['sofa', 'sessel'].includes(it.t)) { eck(w, d, holz); const a = Math.min(18, w * .16), n = Math.max(1, rund((w - 2 * a) / 75)), b = (w - 2 * a) / n; for (let i = 0; i < n; i++) eck(b, d - 22, {...hell, f: FEIN}, (i - (n - 1) / 2) * b, 11); }
    else if (it.t === 'kherd') { eck(w, d, holz); for (const u of [-.22, .22]) for (const v of [-.2, .2]) oval(w * .3, w * .3, w * u, d * v, {...hell, f: FEIN}); }
    else if (it.t === 'kspuele') { eck(w, d, holz); eck(Math.min(w - 12, 50), d * .62, {...hell, f: FEIN}, 0, 3); }
    else if (['pflanze', 'olivenbaum', 'korb', 'hocker', 'tischchen', 'pouf', 'barhocker', 'buerostuhl', 'stehlampe', 'schirmstaender', 'tipi'].includes(it.t) || k.k === 19 || (it.o?.Form ?? k.o?.Form?.[0]) === 'Rund' || it.b?.rund || k.ort === 'auf') oval(w, d, 0, 0, {fuell: [7, 19].includes(k.k) ? '#e6ece2' : '#efe9df', f: k.ort === 'auf' ? FEIN : DUNKEL, b: k.ort === 'auf' ? .1 : .16});
    else eck(w, d, holz);
    const nr = nummer?.get(it.id); if (nr) { let v = 0; if (d * s < 5) v = d / 2 + 6; marken.push([P(0, v), nr]); }
  }
  for (let i = 0; i < 80; i++) marken.forEach((m, a) => { for (const n of marken.slice(a + 1)) { const dx = m[0][0] - n[0][0] || .2, dy = m[0][1] - n[0][1] || .1, l = Math.hypot(dx, dy); if (l < 4.5) { const k = (4.5 - l) / 2.2 / l; m[0] = [m[0][0] + dx * k, m[0][1] + dy * k]; n[0] = [n[0][0] - dx * k, n[0][1] - dy * k]; } } });
  for (const [[x, y], nr] of marken) { p.kreis(x, y, 2, {fuell: BLAU, b: 0}); p.text(x, y + .95, nr, {g: nr > 9 ? 6.4 : 7.2, fett: 1, f: '#ffffff', an: 'mitte'}); }
}
const anschlussPunkte = (p, ort) => { for (const a of R.anschluesse) { const w = waende().find(w => w.k === a.wand), q = w && ort(a, w); if (q) p.kreis(...q, 1.1, {fuell: ANSCHLUSS[a.art][1], f: '#ffffff', b: .25}); } };
function massleiste(p, x, y, m) { const s = 10 / m, n = m > 60 ? 200 : 100; for (let i = 0; i < 4; i++) p.kasten(x + i * n / 4 * s, y, n / 4 * s, 1.3, {b: .13, f: DUNKEL, fuell: i % 2 ? '#ffffff' : DUNKEL}); p.text(x, y + 4.4, '0', {g: 6.5, f: FEIN}); p.text(x + n * s, y + 4.4, n / 100 + ' m', {g: 6.5, f: FEIN, an: 'mitte'}); p.text(x + n * s + 7, y + 1.4, `Maßstab 1:${m} auf A4 ohne Verkleinern gedruckt`, {g: 7, f: FEIN}); }
function tabelle(p, x, y, b, spalten, zeilen, o = {}) { const zh = o.zh || 5.6, g = o.g || 8, passt = (t, br, fett) => { t = String(t ?? ''); if (Pdf.breite(t, g, fett) <= br) return t; while (t && Pdf.breite(t + '…', g, fett) > br) t = t.slice(0, -1); return t + '…'; }; for (const zl of zeilen) { let q = x; spalten.forEach(([br, an], i) => { const r = an === 'rechts'; p.text(r ? q + br - 1 : q, y, passt(zl[i], br - 1.5, i === o.fett), {g, an: r ? 'rechts' : 'links', fett: i === o.fett, f: i ? '#444b4e' : DUNKEL}); q += br; }); p.linie([[x, y + 1.7], [x + b, y + 1.7]], {f: '#dcd8d2', b: .1}); y += zh; } return y; }

async function mappe(wahl, stand) {
  const p = new Pdf(), RA = 14, name = entwurfName(), datum = new Date().toLocaleDateString('de-DE', {day: 'numeric', month: 'long', year: 'numeric'}), titel = (t, u) => { p.seite().text(RA, 18, t, {g: 18, fett: 1, f: DUNKEL}); if (u) p.text(RA, 24, u, {g: 9, f: FEIN}); };
  const altBlick = {...blick}, altG = gewaehlt, altAnschluss = zeigeAnschluss; mappeLaeuft = true; waehle(null, true); auswahl.visible = false; const nummer = new Map(); da().filter(i => def(i).ort !== 'auf' && !['decke'].includes(def(i).ort)).forEach(i => nummer.set(i.id, nummer.size + 1));
  try {
    const P2 = blickpunkte(); blickMitte(); const tuerBlick = {...blick, art: 'innen', winkel: 80}, haupt = P2.findIndex(q => q[0] === 'Blick zum WC'), titelBlick = haupt < 0 ? tuerBlick : {...P2[haupt][1], winkel: 88}; if (haupt >= 0) P2[haupt] = ['Blick von der Tür', tuerBlick]; const schritte = (wahl.bilder ? 5 + P2.length : 0) + (wahl.plan ? 1 : 0) + (wahl.waende ? waende().length : 0) || 1; let n = 0; const weiter = async t => { stand(n++ / schritte, t); await pause(); };
    if (wahl.bilder) {
      await weiter('Titelbild'); const u = await raumBild(titelBlick, 1900, 1140, 60); p.seite().bild(u, 0, 0, 297, 178.2).text(RA, 192, name, {g: 24, fett: 1, f: DUNKEL}).text(RA, 200, `${hier === HAUS ? 'Badentwurf' : raumName(hier)} vom ${datum}`, {g: 10.5, f: FEIN}).text(283, 192, `${(flaecheM2()).toFixed(1).replace('.', ',')} m²`, {g: 15, fett: 1, an: 'rechts', f: BLAU}).text(283, 200, `${rund(R.w)} × ${rund(R.l)} cm, Decke ${R.schraeg.an ? rund(R.schraeg.h) + ' bis ' : ''}${rund(R.h)} cm`, {g: 10.5, an: 'rechts', f: FEIN});
      for (let i = 0; i < P2.length; i += 2) { titel('Im Raum'); for (let j = i; j < Math.min(i + 2, P2.length); j++) { await weiter(P2[j][0]); const x = RA + (j - i) * 136.5; p.bild(await raumBild(P2[j][1], 1060, 1240), x, 26, 132.5, 155).text(x, 188, P2[j][0], {g: 10, fett: 1, f: DUNKEL}); } }
      titel('Von allen Seiten'); for (let i = 0; i < 4; i++) { await weiter('Ansicht ' + (i + 1)); p.bild(await raumBild({art: '3d', az: .62 + i * PI / 2, pol: .86, zoom: 1.02, zx: 0, zz: 0}, 1180, 740), RA + i % 2 * 136.5, 26 + (i / 2 | 0) * 86, 132.5, 83.1); }
    }
    if (wahl.plan) {
      await weiter('Grundriss'); titel('Grundriss'); const L = planLage(269, 158, RA, 26, 19), w = R.w * L.s, h = R.l * L.s;
      const u = await planBild([R.w / 200, 0, R.l / 200], [0, 1, 0], [0, 0, -1], R.w / 100, R.l / 100, () => { for (const [id, o] of bau.teile) { const it = teil(id); o.visible = def(it).ort !== 'decke' && !(clean && kleinkram(it)); } bau.W.forEach(q => { q.G.visible = true; }); }); p.bild(u, L.X(0), L.Y(0), w, h);
      const e = eckblock(); if (e) p.linie([[L.X(e.x0), L.Y(e.z0)], [L.X(e.x1), L.Y(e.z0)], [L.X(e.x1), L.Y(e.z1)], [L.X(e.x0), L.Y(e.z1)]].map(([x, y]) => [x + (x > L.X(R.w / 2) ? .3 : -.3) * 0, y]), {zu: 1, b: 0, fuell: '#ffffff'}); planWaende(p, L); massleiste(p, RA, 190, L.m);
    }
    if (wahl.masse) {
      titel('Grundriss mit Maßen', 'Alle Maße in cm'); const L = planLage(165, 158, RA, 27, 46), W = waende(); planMoebel(p, L, nummer); planWaende(p, L);
      for (const w of W) { const A = (n) => v => [L.X(w.a[0] + w.dx * v - w.nx * n), L.Y(w.a[1] + w.dz * v - w.nz * n)], quer = [-w.nx, -w.nz], dreh = Math.abs(w.dz) > .5 ? 90 : 0, v = wichtig(da().filter(i => def(i).ort !== 'auf' && !def(i).flach)).map(i => anDerWand(i, w)).filter(Boolean).flat(), T = R.oeffnungen.filter(o => o.wand === w.k && o.art === 'tuer').flatMap(o => [o.x, o.x + o.w]), k = stufen(T.length ? T : v, w.len, T.length ? 2 : 5), o = T.length ? {quer: [w.nx, w.nz], dreh} : {quer, dreh}; if (k.length > 2) kette(p, A(T.length ? -7 : 25), k, {...o, g: 6.4}); kette(p, A(T.length ? -18 : k.length > 2 ? 37 : 27), [0, w.len], {...o, g: 8, fett: 1}); }   // an der Türwand stehen die Maße innen, außen schwingt die Tür
      anschlussPunkte(p, (a, w) => [L.X(w.a[0] + w.dx * a.x + w.nx * (a.d || 3)), L.Y(w.a[1] + w.dz * a.x + w.nz * (a.d || 3))]);
      const l = [...nummer].map(([id, n]) => { const i = teil(id); return [n, def(i).n, `${rund(wert(i, 'w'))} × ${rund(wert(i, 'd'))} × ${rund(wert(i, 'h'))}`]; }), zh = Math.min(5.6, 128 / (l.length + 1)); p.text(186, 33, 'Möbel', {g: 10, fett: 1}).text(283, 33, 'Breite × Tiefe × Höhe', {g: 7, f: FEIN, an: 'rechts'}); let y = tabelle(p, 186, 39, 97, [[7], [55], [35, 'rechts']], l, {zh, g: Math.min(8, zh * 1.5), fett: 0});
      y = Math.max(y + 3, 172); [...new Set(R.anschluesse.map(a => a.art))].forEach((a, i) => { const x = 187 + i % 3 * 33, Y = y + (i / 3 | 0) * 5; p.kreis(x, Y - 1, 1.1, {fuell: ANSCHLUSS[a][1], b: 0}).text(x + 2.4, Y, ANSCHLUSS[a][0], {g: 7.5, f: '#444b4e'}); }); massleiste(p, RA, 190, L.m);
    }
    if (wahl.waende) {
      const W = waende(), hm = Math.max(...W.map(wandhoehe)), platz = 269, L = 14, m = Math.max(massstab(Math.max(...W.map(w => w.len)), hm, platz - L, 132), 25), s = 10 / m; let x = 1e9;
      for (const w of [...W].sort((a, b) => 'DACBFE'.indexOf(a.k) - 'DACBFE'.indexOf(b.k))) {
        await weiter(wandN(w.k)); const b = w.len * s, H = wandhoehe(w), h = H * s; if (x + b + L > RA + platz + 1) { titel('Wände mit Maßen', 'Von innen auf die Wand geschaut, alle Maße in cm'); massleiste(p, RA, 192, m); x = RA; } x += L; const y = 36 + hm * s, dran = da().filter(i => anDerWand(i, w)), ids = new Set(dran.map(i => i.id));
        const u = await planBild([(w.a[0] + w.b[0]) / 200, H / 200, (w.a[1] + w.b[1]) / 200], [w.nx, 0, w.nz], [0, 1, 0], w.len / 100, H / 100, () => { bau.W.forEach(q => { q.G.visible = q.k === w.k; }); for (const [id, o] of bau.teile) o.visible = ids.has(id) && !(clean && kleinkram(teil(id))); }, 1300); p.bild(u, x, y - h, b, h);
        const oben = t => deckeBei(w.a[0] + w.dx * t, w.a[1] + w.dz * t); p.linie([[x, y], [x + b, y], ...wandOben(w).reverse().map(([t, h]) => [x + t * s, y - h * s])], {zu: 1, f: DUNKEL, b: .3}); if (wandhoehe(w) > Math.max(oben(0), oben(w.len)) + 2) { const [t, h] = wandOben(w).reduce((a, q) => q[1] > a[1] ? q : a); p.text(x + t * s, y - h * s - 1.2, `Höhe ${rund(h)}`, {g: 6.8, an: 'mitte', f: FEIN}); }
        const O = R.oeffnungen.filter(o => o.wand === w.k), gross = wichtig(dran.filter(i => !def(i).ort || def(i).ort === 'wand' && wert(i, 'w') > 25)), X = stufen([...O.flatMap(o => [o.x, o.x + o.w]), ...gross.flatMap(i => anDerWand(i, w))], w.len, 5), Yl = stufen([...O.flatMap(o => o.art === 'nische' ? [o.y] : [o.y, o.y + o.h]), ...gross.filter(i => def(i).k !== 2).flatMap(i => [hoehe(i), hoehe(i) + wert(i, 'h')]), ...D.wand[w.k].zonen.flatMap(z => [z.y, z.y + z.h]), D.wand[w.k].fl ? D.wand[w.k].h : 0].filter(v => v > 0 && v < oben(0) - 4), oben(0), 7);
        if (X.length > 2) kette(p, v => [x + v * s, y + 5], X, {quer: [0, 1], g: 6.4}); kette(p, v => [x + v * s, y + (X.length > 2 ? 10.5 : 6)], [0, w.len], {quer: [0, 1], g: 8, fett: 1}); if (Yl.length > 2) kette(p, v => [x - 4, y - v * s], Yl, {quer: [-1, 0], dreh: 90, g: 6.4}); kette(p, v => [x - (Yl.length > 2 ? 9.5 : 5), y - v * s], [0, oben(0)], {quer: [-1, 0], dreh: 90, g: 7.6, fett: 1}); if (Math.abs(oben(0) - oben(w.len)) > 2) { const auf = oben(w.len) > oben(0), Y = y - oben(w.len) * s + (auf ? -1.2 : 4.6); if (!auf) p.kasten(x + b - 13, Y - 2.6, 12.4, 3.6, {b: 0, fuell: '#ffffff'}); p.text(x + b - 1.2, Y, `Höhe ${rund(oben(w.len))}`, {g: 6.8, an: 'rechts', f: FEIN}); }
        for (const a of R.anschluesse) if (a.wand === w.k && a.art !== 'abfluss' && a.x < w.len) p.kreis(x + a.x * s, y - a.y * s, 1.1, {fuell: ANSCHLUSS[a.art][1], f: '#ffffff', b: .3}); p.text(x, y + (X.length > 2 ? 17.5 : 13), wandN(w.k), {g: 9, fett: 1, f: DUNKEL}); x += b + 2;
      }
    }
    if (wahl.liste) {
      const po = posten(), farben = i => [...Object.values(i.o ? Object.fromEntries(Object.entries(i.o).filter(([k, v]) => v !== 'Ohne')) : {}), ...def(i).c.map(c => `${c.teil} ${PALETTEN[c.palette][i.c?.[c.teil] ?? c.wert].n}`)].join(', '), preis = i => R.kosten ? euro(i.e ?? def(i).e) : '';
      const l = da().map(i => [nummer.get(i.id) || '·', def(i).n, `${rund(wert(i, 'w'))} × ${rund(wert(i, 'd'))} × ${rund(wert(i, 'h'))}`, farben(i), preis(i)]).sort((a, b) => (+a[0] || 999) - (+b[0] || 999)), je = 27;
      for (let i = 0; i < l.length; i += je) { titel('Möbel und Ausstattung', 'Breite × Tiefe × Höhe in cm. Die Nummern stehen auch im Grundriss.'); tabelle(p, RA, 33, 269, R.kosten ? [[9], [70], [34], [134], [22, 'rechts']] : [[9], [70], [34], [156]], l.slice(i, i + je), {fett: 1}); }
      titel('Fliesen und Farben', 'Fliesen mit 10 % Verschnitt gerechnet'); let y = 32; const F = po.filter(x => x.key.startsWith('f:')); for (const f of F.slice(0, 9)) { const id = f.key.slice(2), t = FLIESEN[id]; if (t) { const q = Modelle.leinwand(id, 'hell'), c = document.createElement('canvas'); c.width = 330; c.height = 180; const g = c.getContext('2d'), k = 330 / (Math.max(70, Math.min(t.tw * 1.6, 150)) * q.px); g.scale(k, k); g.fillStyle = g.createPattern(q.bild, 'repeat'); g.fillRect(0, 0, 330 / k, 180 / k); p.bild(c.toDataURL('image/jpeg', .88), RA, y, 27.5, 15); } else p.kasten(RA, y, 27.5, 15, {fuell: Object.values(D.wand)[0].farbe, f: '#c9c6bf'}); p.text(RA + 33, y + 6, f.n + (t ? `, ${t.g}${/\d$/.test(t.g) ? ' cm' : ''}` : ''), {g: 10, fett: 1}).text(RA + 33, y + 11.5, f.info.replace(', Preis pro m²', ''), {g: 9, f: FEIN}); if (R.kosten) p.text(140, y + 6, euro(f.summe), {g: 9, an: 'rechts'}); y += 19; }
      let y2 = 36; p.text(160, y2, 'Wandfarben', {g: 10, fett: 1}); y2 += 5; const nach = {}; for (const w of waende()) (nach[D.wand[w.k].farbe] ||= []).push(wandN(w.k)); for (const [c, w] of Object.entries(nach)) { p.kasten(160, y2, 9, 9, {fuell: c, f: '#c9c6bf'}).text(173, y2 + 4, WANDFARBEN[c.toLowerCase()] || 'Farbton ' + c, {g: 9, fett: 1}).text(173, y2 + 8, w.length === waende().length ? 'Alle Wände' : w.join(', '), {g: 7.5, f: FEIN}); y2 += 13; }
      if (R.kosten) p.text(160, y2 + 8, `Geschätzte Summe: ${euro(po.reduce((a, x) => a + x.summe, 0) + D.arbeit)}`, {g: 12, fett: 1, f: BLAU}).text(160, y2 + 13, 'Grobe Schätzung, kein Angebot', {g: 8, f: FEIN});
    }
    p.seiten.forEach((s, i) => { if (i || !wahl.bilder) { const q = p.seiten.length; s.push({k: 't', x: RA, y: 203, s: `${name}, ${datum}`, g: 7.5, f: FEIN, an: 'links', dreh: 0}, {k: 't', x: 283, y: 203, s: `Seite ${i + 1} von ${q}`, g: 7.5, f: FEIN, an: 'rechts', dreh: 0}); } });
    return p;
  } finally { mappeLaeuft = false; Object.assign(blick, altBlick); auswahl.visible = true; ren.setPixelRatio(lauf.an ? Math.min(dpr, 1.5) : dpr); gB = 0; thema(); lichtSetzen(); feinHalt(); if (altG) waehle(altG, true); neu(); }
}

/* ---------- Speichern und teilen: ein Fenster für alles ---------- */
const dateiname = e => entwurfName().replace(/[^\wäöüÄÖÜß -]/g, '').trim().replace(/\s+/g, '-') + '.' + e;
const speicherweg = Promise.resolve().then(() => window.claude?.use?.('downloads')).catch(() => null);
async function sichere(knopf, name, blob) {   // Datei auf das Gerät: über die Seite, sonst über das Teilen-Menü des Geräts
  const alt = knopf.textContent, sag = t => { knopf.textContent = t; }, laden = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); sag('Gespeichert'); return true; };
  if (APP && !matchMedia('(pointer:coarse)').matches) return laden(); const d = await Promise.race([speicherweg, new Promise(r => setTimeout(r, 2500, null))]);
  try { if (d) { await d.save({filename: name, data: blob}); sag('Gespeichert'); return true; } const f = new File([blob], name, {type: blob.type}); if (navigator.canShare?.({files: [f]})) { await navigator.share({files: [f]}); return true; } } catch (e) { if (['declined', 'AbortError'].includes(e.code || e.name)) { sag(alt); return true; } }
  if (APP) return laden(); sag(alt); return false;
}
function nameSpeichern(n) {   // Vorlage wird zum eigenen Entwurf, eigener Entwurf bekommt den Namen
  n = n.trim().slice(0, 60) || entwurfName(); let e = eigene.get(offen); if (!e) { e = neuerEntwurf(n, kopie(D)); offen = e.id; } else { e.name = n; e.d = kopie(D); e.t = Date.now(); } schreibeLokal(); kopf(); male(); meldung(speicherbar ? 'Gespeichert' : 'Speichern ging nicht. Bitte als PDF sichern');
}
function speichern() {
  dialog(`<h2>Speichern und teilen</h2><p>Änderungen werden automatisch auf diesem Gerät gespeichert.</p><div class="namen"><input type="text" id="name" maxlength="60" aria-label="Name vom Entwurf" value="${esc(entwurfName())}"><button class="knopf" id="ok">Speichern</button></div>
    <div class="wege"><button data-weg="pdf">${icon('pdf')}<span><b>PDF erstellen</b>Bilder, Grundrisse, Maße und Liste</span></button><button data-weg="bild">${icon('bild')}<span><b>Bild speichern</b>So wie der Raum gerade zu sehen ist</span></button><button data-weg="teilen">${icon('senden')}<span><b>Entwurf verschicken</b>${APP ? 'Als Link, zum Beispiel per WhatsApp' : 'Zum Weiterplanen auf einem anderen Gerät'}</span></button><button data-weg="einfuegen">${icon('oeffnen')}<span><b>Entwurf öffnen</b>Aus PDF, Datei oder Nachricht</span></button><button data-weg="alles">${icon('doppelt')}<span><b>Alles mitnehmen</b>Alle Räume und Entwürfe auf ein anderes Gerät</span></button>${APP ? `<button data-weg="app">${icon('einbauen')}<span><b>App weitergeben</b>Ein Link, der den Planer öffnet</span></button>${APP.installiert() ? '' : `<button data-weg="holen">${icon('oeffnen')}<span><b>App installieren</b>Auf dieses Gerät, läuft dann ohne Internet</span></button>`}` : ''}</div><button class="knopf still breit" data-zu>Fertig</button>`);
  $('#ok').onclick = () => { nameSpeichern($('#name').value); dlg.close(); };
  dlg.querySelectorAll('[data-weg]').forEach(b => { b.onclick = () => ({pdf: pdfWahl, bild: () => { dlg.close(); foto(); }, teilen: TUN.teilen, alles: TUN.alles, app: () => linkDialog('App weitergeben', 'Wer den Link antippt, kann den Planer sofort nutzen, auch mit eurem Bad.', 'Unser Einrichtungsplaner', APP.zugang()), holen: () => APP.installieren(), einfuegen: TUN.einfuegen})[b.dataset.weg](); });
}
function pdfWahl() {
  dialog(`<h2>PDF erstellen</h2><p>Was soll hinein?</p>${Object.entries(MAPPE).map(([k, [n, an]]) => `<label class="schalter">${n}<input type="checkbox" data-mappe="${k}" ${an ? 'checked' : ''}></label>`).join('')}<div class="zeile" style="margin-bottom:0"><button class="knopf" id="pdflos">PDF erstellen</button><button class="knopf still" data-zu>Abbrechen</button></div>`);
  dlg.querySelectorAll('[data-mappe]').forEach(c => { c.onchange = () => { MAPPE[c.dataset.mappe][1] = c.checked; $('#pdflos').disabled = !Object.values(MAPPE).some(m => m[1]); }; }); $('#pdflos').onclick = pdfBauen;
}
async function pdfBauen() {
  if (leer) setzeLeer(false); if (platz) setzePlatz(false);
  const wahl = Object.fromEntries(Object.entries(MAPPE).map(([k, m]) => [k, m[1]])); dialog('<h2>PDF wird erstellt</h2><p id="ps">Einen Moment bitte</p><progress id="pb" max="1" value="0"></progress>'); const halt = e => e.preventDefault(); dlg.addEventListener('cancel', halt); let p, blob, seiten;
  try { await pause(); p = await mappe(wahl, (v, t) => { $('#pb').value = v; $('#ps').textContent = t; }); $('#ps').textContent = 'Seiten werden zusammengesetzt'; $('#pb').value = 1; await pause(); blob = p.datei({titel: entwurfName(), notiz: await packe(paket())}); seiten = []; for (let i = 0; i < p.seiten.length; i++) { seiten.push((await p.vorschau(i, 1400)).toDataURL('image/jpeg', .86)); await pause(); } }
  catch (e) { console.error(e); dialog('<h2>Das hat nicht geklappt</h2><p>Bitte noch einmal versuchen. Hilft das nicht, weniger Inhalte auswählen.</p><button class="knopf" data-zu>Fertig</button>'); return; } finally { dlg.removeEventListener('cancel', halt); }
  dialog(`<div class="oben"><button class="knopf" id="pdfsichern">PDF speichern</button><button class="knopf still" data-zu>Fertig</button><span>${seiten.length === 1 ? "1 Seite" : seiten.length + " Seiten"}, ${(blob.size / 1e6).toFixed(1).replace('.', ',')} MB</span></div><p id="pf">Das PDF lässt sich im Planer auch wieder öffnen und weiterplanen.</p><div class="seiten">${seiten.map((u, i) => `<img alt="Seite ${i + 1}" src="${u}">`).join('')}</div>`, 1); dlg.scrollTop = 0;
  $('#pdfsichern').onclick = async e => { if (!await sichere(e.currentTarget, dateiname('pdf'), blob) && $('#pf')) $('#pf').textContent = 'Auf dieser Seite lässt sich keine Datei speichern. So geht es trotzdem: lange auf eine Seite drücken (am Rechner Rechtsklick) und das Bild speichern.'; };
}

/* ========== Farben und Fliesen aus einem Beispielbild ==========
   Alles rechnet auf dem Gerät, ohne Konto und ohne Netz. */
const UEBERNEHMEN = {farben: 'Farben und Holz', fliesen: 'Fliesen und Boden'};
const WO = {Waschwand: 'D', Fensterwand: 'A', Heizkörperwand: 'B', Türwand: 'E'};

function stilFlaechen(s, d, was) {   // Boden, Wandfarbe und Fliesen
  const farbe = farbwert(s.wandfarbe, '#f7f5f0'), neu = was.has('fliesen'); if (neu) { d.boden = s.boden; const alt = d.wand; d.wand = w4('', 0); for (const k in d.wand) d.wand[k].farbe = alt[k].farbe; }
  if (was.has('farben')) { d.decke = s.decke; for (const w of Object.values(d.wand)) { w.farbe = farbe; for (const z of w.zonen || []) z.farbe = farbe; } } if (!neu) return;
  for (const f of (Array.isArray(s.fliesen) ? s.fliesen : []).slice(0, 6)) {
    if (!Object.hasOwn(FLIESEN, f?.fl)) continue; const h = zahl(+f.h, 60, 400, 400), z = (x, w) => ({x, w, y: 0, h, fl: f.fl, fuge: f.fuge});
    for (const wo of [].concat(f.wo || [])) if (wo === 'Dusche') { for (const w of waende()) d.wand[w.k].zonen = duschen(d).map(i => spanne(i, w)).filter(Boolean).map(([a, b]) => z(a, b - a)); } else if (Object.hasOwn(WO, wo)) Object.assign(d.wand[WO[wo]], {fl: f.fl, h, fuge: f.fuge});
  }
}
function faerben(l, f) {   // Teile in den Hauptfarben des Bildes; Keramik bleibt weiß
  const rahmen = {schwarzm: 'schwarz', messing: 'messingm', bronze: 'raeucher', kupfer: 'kirsche'}[f.metall];
  for (const it of l) for (const c of def(it).c) {
    if (['Rand', 'Profil'].includes(c.teil)) continue; const alt = it.c?.[c.teil] || c.wert;
    const neu = c.palette === 'METALL' ? f.metall : c.palette === 'STOFF' ? f.stoff : /^(Front|Holz|Gestell|Ablage)$/.test(c.teil) || MAT[alt]?.holz && c.teil !== 'Rahmen' ? f.holz : c.teil === 'Rahmen' ? rahmen || f.holz : c.teil === 'Topf' || c.teil === 'Vase' || c.teil === 'Metall' ? f.akzent : null;
    if (neu && Object.hasOwn(PALETTEN[c.palette], neu)) (it.c ||= {})[c.teil] = neu;
  }
}
function ausStil(s, was) {   // was = Menge aus UEBERNEHMEN; alles andere bleibt wie im offenen Entwurf
  const d = kopie(D); d.preise = {}; stilFlaechen(s, d, was); if (was.has('farben')) faerben(d.teile.filter(t => t.t !== 'heizkoerper'), s.farben); return saubererEntwurf(d);
}

function lab(r, g, b) { [r, g, b] = [r, g, b].map(v => (v /= 255) > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92); const f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116, x = f((.4124 * r + .3576 * g + .1805 * b) / .9505), y = f(.2126 * r + .7152 * g + .0722 * b), z = f((.0193 * r + .1192 * g + .9505 * b) / 1.089); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; }
const labHex = c => lab(...[1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))), fern = (a, b) => Math.hypot((a[0] - b[0]) * .7, a[1] - b[1], a[2] - b[2]);
const naechste = (p, l, farbe) => l.reduce((a, k) => { const e = fern(p, labHex(farbe(k))); return e < a[1] ? [k, e] : a; }, [null, 1e9])[0];
function farbenLesen(bild) {
  const n = 96, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(bild, 0, 0, n, n); const d = g.getImageData(0, 0, n, n).data, P = []; for (let i = 0; i < d.length; i += 4) P.push(lab(d[i], d[i + 1], d[i + 2]));
  let M = [P[0]]; while (M.length < 8) { let b = P[0], w = -1; for (let i = 0; i < P.length; i += 7) { const e = Math.min(...M.map(m => fern(m, P[i]))); if (e > w) { w = e; b = P[i]; } } M.push(b); }   // weit auseinanderliegende Startfarben
  let G; for (let r = 0; r < 14; r++) { G = M.map(() => [0, 0, 0, 0]); for (const p of P) { let k = 0, w = 1e9; M.forEach((m, i) => { const e = fern(m, p); if (e < w) { w = e; k = i; } }); const q = G[k]; q[0] += p[0]; q[1] += p[1]; q[2] += p[2]; q[3]++; } M = M.map((m, i) => G[i][3] ? G[i].slice(0, 3).map(v => v / G[i][3]) : m); }
  const F = M.map((p, i) => ({p, a: G[i][3] / P.length, bunt: Math.hypot(p[1], p[2]), ton: (Math.atan2(p[2], p[1]) * 180 / PI + 360) % 360})).filter(q => q.a > .008);
  const teilP = f => P.filter(f).length / P.length, hell = F.filter(q => q.p[0] > 60 && q.a > .05).sort((a, b) => b.p[0] - a.p[0])[0] || {p: [96, 0, 2]};
  const holzig = q => q.ton > 45 && q.ton < 88 && q.bunt > 13 && q.p[0] > 22 && q.p[0] < 80, holz = F.filter(holzig).sort((a, b) => b.a * b.bunt - a.a * a.bunt)[0];
  const bunt = F.filter(q => !holzig(q) && q.bunt > (q.ton > 88 && q.ton < 300 ? 5 : 14) && q.p[0] > 18 && q.a > .03).sort((a, b) => b.a * b.bunt - a.a * a.bunt)[0];
  const gold = teilP(p => p[0] > 45 && p[2] > 38 && p[1] < 22 && p[1] > 0), dunkel = teilP(p => p[0] < 20 && Math.hypot(p[1], p[2]) < 9), unten = P.slice(n * n * .82 | 0), bodenP = [0, 1, 2].map(i => unten.map(p => p[i]).sort((a, b) => a - b)[unten.length >> 1]);
  const fc = k => FLIESEN[k].c, bunteFliesen = ['riemsalbei', 'riemquer', 'fischpetrol', 'fischsalbei', 'terra10', 'tanne10', 'riemblau', 'riemtanne', 'blau10', 'salbei10', 'schiefer'], ruhige = ['riemweiss', 'zellige', 'riemsand', 'steinsand', 'beige60', 'travertin', 'beton60', 'marmor', 'dunkel60'];
  const rest = F.filter(q => q !== holz && q !== bunt && q.p[0] < hell.p[0] - 4 && q.p[0] > 35).sort((a, b) => b.a - a.a)[0] || hell, fl = bunt ? naechste(bunt.p, bunteFliesen, fc) : naechste(rest.p, ruhige, fc), akz = bunt || rest;
  return {
    lokal: true, farben: {holz: holz ? naechste(holz.p, Object.keys(MAT).filter(k => MAT[k].holz), k => MAT[k].c) : naechste(rest.p, ['weiss', 'greige', 'grau', 'anthrazit', 'sand'], k => MAT[k].c), metall: gold > .012 && gold < .15 ? 'messing' : dunkel > .02 ? 'schwarzm' : 'chrom', stoff: naechste(akz.p, Object.keys(STOFF), k => STOFF[k].c), akzent: naechste(akz.p, ['weiss', 'greige', 'salbei', 'nebel', 'terra', 'olive', 'petrol', 'tanne', 'nacht', 'rose', 'anthrazit', 'sand'], k => MAT[k].c)},
    wandfarbe: naechste(hell.p, Object.keys(WANDFARBEN), k => k), decke: '#ffffff', boden: {fl: naechste(bodenP, ['weiss60', 'sand60', 'beton60', 'steinsand', 'kalkstein', 'beige60', 'dunkel60', 'eiche', 'dielehell', 'dielenuss', 'schiefer'], fc), fuge: 'hell'},
    fliesen: [{fl, fuge: 'hell', wo: ['Dusche'], h: 400}, {fl, fuge: 'hell', wo: ['Waschwand'], h: 126}],
  };
}

let vorbild = null;   // {bild: Canvas, url, was: Set, ecken}; bleibt nur im Speicher, bis die Seite zugeht
function ausBild() {
  dialog(`<h2>Aus einem Bild übernehmen</h2><p>Lade ein Bild hoch: ein ganzes Zimmer oder nur ein Möbelstück, das dir gefällt.</p><label class="knopf breit">Bild aussuchen<input type="file" id="vbdatei" accept="image/*" class="datei"></label><p id="vf" class="warn" role="status"></p><button class="knopf still breit" data-zu>Abbrechen</button>`);
  $('#vbdatei').onchange = async e => { const f = e.target.files[0]; if (!f) return; const u = URL.createObjectURL(f); try { $('#vf').textContent = 'Bild wird geladen'; const i = new Image(); i.src = u; await i.decode(); const s = Math.min(1, 1400 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, rund(i.naturalWidth * s)); c.height = Math.max(1, rund(i.naturalHeight * s)); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height); vorbild = {bild: c, url: c.toDataURL('image/jpeg', .85), was: vorbild?.was || new Set(Object.keys(UEBERNEHMEN)), ecken: [[.2, .2], [.8, .2], [.8, .8], [.2, .8]]}; if (dlg.open) bildArt(); } catch { if ($('#vf')) $('#vf').textContent = 'Dieses Bild lässt sich nicht öffnen. Am besten ein JPG oder PNG nehmen.'; } finally { URL.revokeObjectURL(u); } };
}
function bildWahl() {
  dialog(`<h2>Was soll übernommen werden?</h2><img class="vorbild" alt="Dein Beispielbild" src="${vorbild.url}"><div class="mehrwahl">${Object.entries(UEBERNEHMEN).map(([k, n]) => `<button data-was="${k}" aria-pressed="${vorbild.was.has(k)}">${n}</button>`).join('')}</div>
    <p class="fuss">Es entsteht ein neuer Entwurf. Die Möbel bleiben wie in „${esc(entwurfName())}“. Das Bild bleibt auf diesem Gerät.</p><div class="zeile fussl"><button class="knopf still" id="vz">Zurück</button><button class="knopf" id="vlos">Entwurf machen</button></div>`);
  dlg.querySelectorAll('[data-was]').forEach(b => { b.onclick = () => { const k = b.dataset.was, an = !vorbild.was.has(k); vorbild.was[an ? 'add' : 'delete'](k); b.setAttribute('aria-pressed', an); $('#vlos').disabled = !vorbild.was.size; }; });
  $('#vz').onclick = bildArt; $('#vlos').onclick = () => hier === HAUS ? bildFertig(ausStil(farbenLesen(vorbild.bild), vorbild.was)) : bildFertig(raumAusBild(vorbild.was));
}
function bildFertig(d) {
  const basis = entwurfName().replace(/, neue Farben.*$/, '').slice(0, 40) + ', neue Farben', namen = new Set(hierEigene().map(e => e.name)); let name = basis, i = 2; while (namen.has(name)) name = `${basis} ${i++}`; const id = neuerEntwurf(name, d).id; oeffne(id); male();
  const b = szeneBild(ladeEntwurf(id), 900, 675, {art: '3d', az: .62, pol: .86, zoom: 1, zx: 0, zz: 0}); gB = 0; neu();
  dialog(`<h2>${esc(name)}</h2><div class="paar"><figure><img alt="Dein Beispielbild" src="${vorbild.url}"><figcaption>Dein Bild</figcaption></figure><figure><img alt="Neuer Entwurf" src="${b}"><figcaption>${esc(raumName(hier))}</figcaption></figure></div><p class="fuss">Als neuer Entwurf gespeichert. Alles lässt sich noch ändern.</p><div class="zeile" style="margin-bottom:0"><button class="knopf" data-zu>Im Raum ansehen</button><button class="knopf still" id="nochmal">Auswahl ändern</button></div>`, 1); dlg.scrollTop = 0; $('#nochmal').onclick = bildWahl;
}

/* ========== Weitere Räume: anlegen, einrichten, umfärben ========== */
const erlaubt = (t, k = KATALOG[t]) => k.k !== undefined && RAUMARTEN[artHier()].kat.includes(k.k) && !(istBad() || artHier() === 'gaestewc' ? NIEBAD : NURBAD).has(t);
/* Tisch und Stuhl dürfen ineinander stehen */
const SITZE = new Set(['stuhl', 'barhocker', 'buerostuhl', 'hocker', 'rollcontainer', 'pouf']), TISCHE = new Set(['esstisch', 'schreibtisch', 'insel', 'schminktisch', 'tischchen', 'waschplatte']);
const raeumeListe = () => [[HAUS, raumName(HAUS)], ...[...raeume.values()].map(e => [e.id, e.name])];
const eigenKarten = q => { const l = eigenteile().filter(t => !q || passt(q, wortliste(t.n + ' eigene aus Bild')) > 1); return l.length ? `<h3>Aus deinen Bildern</h3><div class="gitter" style="margin-bottom:12px">${l.map(t => `<button class="karte" data-eigen="${esc(t.n)}">${t.b && fotos.has(t.b.foto) ? `<img alt="" class="fotok" src="${fotos.get(t.b.foto)}">` : bild('g' + t.n + JSON.stringify(t.c || ''), () => teilBild(t.t, nurTeil(t)))}<span>${esc(t.n)}<small>${rund(wert(t, 'w'))} × ${rund(wert(t, 'd'))} cm</small></span></button>`).join('')}</div>` : ''; };
const raumChips = () => `<div class="reihe raeume" role="group" aria-label="Räume">${raeumeListe().map(([id, n]) => `<button data-raum="${id}" aria-pressed="${id === hier}">${esc(n)}</button>`).join('')}<button data-tun="neuerraum" class="plus">+ Neuer Raum</button></div><button class="knopf still breit" data-hausauf style="margin-bottom:8px">${icon('haus')}Haus und Garten</button>`;

/* ---------- Farbwelt auf Boden, Wände und Möbel legen ---------- */
function weltFarben(l, F) {
  for (const it of l) for (const c of def(it).c) {
    const h = MAT[c.wert]?.holz, n = c.teil, neu = c.palette === 'METALL' ? F.metall : c.palette === 'STOFF' ? (/^(Decke|Schirm|Handtücher)$/.test(n) ? null : /^(Kissen|Überwurf|Jacken)$/.test(n) ? (F.stoff === 'leinen' ? 'salbeis' : 'leinen') : F.stoff)
      : n === 'Arbeitsplatte' ? F.platte : n === 'Front' && !h ? F.front : /^(Topf|Vase|Boxen)$/.test(n) || it.t === 'buecher' ? F.akzent : h ? F.holz : null;
    if (neu && Object.hasOwn(PALETTEN[c.palette], neu)) (it.c ||= {})[n] = neu;
  }
}
function weltFlaechen(d, F, alles) { d.boden = {fl: ['bad', 'gaestewc'].includes(artHier()) ? 'beige60' : F.boden, fuge: 'hell'}; for (const w of Object.values(d.wand)) { w.farbe = F.wand; for (const z of w.zonen) { z.farbe = F.wand; z.fl = F.fliese; } if (alles && w.fl) w.fl = F.fliese; } }
function farbwelt(k) {
  const F = FARBWELTEN[k], d = kopie(D); weltFlaechen(d, F, true); weltFarben(d.teile, F); const namen = new Set(hierEigene().map(e => e.name)); let n = F.n, i = 2; while (namen.has(n)) n = `${F.n} ${i++}`;
  const id = neuerEntwurf(n, d).id; oeffne(id); male(); meldung(`Neuer Entwurf „${n}“. Der alte bleibt erhalten`);
}

/* ---------- Möbel sinnvoll aufstellen ---------- */
function einrichten(art, welt) {   // füllt D im offenen Raum R; was nicht passt, bleibt weg
  const W = waende().sort((a, b) => 'ADEFBC'.indexOf(a.k) - 'ADEFBC'.indexOf(b.k)), F = FARBWELTEN[welt]; let streng = true; const ist = (t, m) => ({id: neueId() + D.teile.length, t, x: 0, z: 0, rot: 0, ...kopie(m || {})}), mit = t => da().filter(i => i.t === t);
  const schwung = R.oeffnungen.filter(o => o.art === 'tuer').map(o => { const w = W.find(q => q.k === o.wand); if (!w) return null; const p = [w.a[0] + w.dx * (o.x - 4), w.a[1] + w.dz * (o.x - 4)], t = o.w + 6, q = [p[0] + w.dx * (o.w + 8) + w.nx * t, p[1] + w.dz * (o.w + 8) + w.nz * t]; return {x0: Math.min(p[0], q[0]), x1: Math.max(p[0], q[0]), z0: Math.min(p[1], q[1]), z1: Math.max(p[1], q[1]), y0: 0, y1: 230}; }).filter(Boolean);
  const vorne = (it, q) => { const k = kiste(it), a = it.rot * PI / 180, vx = rund(Math.sin(a)), vz = rund(Math.cos(a)), s = {...k, y0: 0, y1: 180}; if (vx > 0) { s.x0 = k.x1; s.x1 = k.x1 + q; } else if (vx < 0) { s.x1 = k.x0; s.x0 = k.x0 - q; } else if (vz > 0) { s.z0 = k.z1; s.z1 = k.z1 + q; } else { s.z1 = k.z0; s.z0 = k.z0 - q; } return s; };
  const fensterZu = it => R.oeffnungen.some(o => { if (o.art !== 'fenster') return false; const w = W.find(q => q.k === o.wand); if (!w) return false; const p = [w.a[0] + w.dx * o.x, w.a[1] + w.dz * o.x], q = [p[0] + w.dx * o.w + w.nx * 25, p[1] + w.dz * o.w + w.nz * 25]; return trifft(kiste(it), {x0: Math.min(p[0], q[0]), x1: Math.max(p[0], q[0]), z0: Math.min(p[1], q[1]), z1: Math.max(p[1], q[1]), y0: o.y, y1: o.y + o.h}, 2); });
  const drin = it => { const h = halb(it), e = eckblock(), k = kiste(it); return it.x - h.x > -1 && it.x + h.x < R.w + 1 && it.z - h.z > -1 && it.z + h.z < R.l + 1 && !(e && trifft({...k, y0: 0, y1: 9}, {...e, y0: 0, y1: 9}, .5)); };
  const geht = (it, lose) => drin(it) && hoehe(it) + wert(it, 'h') <= deckeFuer(it) - 1 && (belanglos(it) || !kollision(it) && !schwung.some(s => trifft(kiste(it), s, 1)) && !fensterZu(it)
    && (lose || !def(it).platz || (() => { const s = vorne(it, streng ? def(it).platz : Math.min(def(it).platz, 60)); return s.x0 > -2 && s.z0 > -2 && s.x1 < R.w + 2 && s.z1 < R.l + 2 && !da().some(p => p !== it && !belanglos(p) && !SITZE.has(p.t) && def(p).ort !== 'wand' && trifft(s, kiste(p), 4)); })())
    && (lose || SITZE.has(it.t) || !da().some(p => p !== it && def(p).platz && !belanglos(p) && def(it).ort !== 'wand' && trifft(vorne(p, streng ? def(p).platz : Math.min(def(p).platz, 55)), kiste(it), 4))));
  const probier = (it, orte, lose) => { D.teile.push(it); let b = null; for (const f of orte) { f.setz(it); if (geht(it, lose) && (!b || f.p < b.p)) b = {p: f.p, s: {x: it.x, z: it.z, rot: it.rot, y: it.y}}; } if (!b) { D.teile.pop(); return null; } Object.assign(it, b.s); if (it.y === undefined) delete it.y; return it; };
  const anDen = (it, punkte) => W.flatMap(w => { const b = wert(it, 'w') / 2, l = []; if (w.len < 2 * b - 1) return l; for (let t = b; t <= w.len - b + .1; t += Math.max(5, Math.min(12, (w.len - 2 * b) / 6 || 5))) l.push({p: punkte(w, t, b), setz: i => anWand(i, w, t)}); if (w.len > 2 * b) l.push({p: punkte(w, w.len - b, b), setz: i => anWand(i, w, w.len - b)}, {p: punkte(w, w.len / 2, b), setz: i => anWand(i, w, w.len / 2)}); return l; });
  const lokal = (b, u, v) => { const a = b.rot * PI / 180; return [b.x + Math.cos(a) * u + Math.sin(a) * v, b.z - Math.sin(a) * u + Math.cos(a) * v]; };
  const REGEL = {
    wand: it => anDen(it, (w, t, b) => (['waschtisch', 'rillenwasch', 'handwasch', 'schuhschrank', 'sideboard', 'spielkiste'].includes(it.t) && R.oeffnungen.some(o => o.wand === w.k && o.art === 'fenster' && t + b + 6 > o.x && t - b - 6 < o.x + o.w) ? 3 : 0) + Math.min(t - b, w.len - t - b) / 40 + (w.k === 'C' ? .6 : 0) + (mit(it.t).length > 1 ? 1 : 0)),
    lang: it => anDen(it, (w, t) => -w.len / 60 + Math.abs(t - w.len / 2) / 60 + (R.oeffnungen.some(o => o.wand === w.k && o.art === 'fenster') ? .8 : 0) + (R.oeffnungen.some(o => o.wand === w.k && o.art === 'tuer') ? 1.4 : 0)),
    ecke: it => anDen(it, (w, t, b) => Math.min(t - b, w.len - t - b) / 5),
    fenster: it => anDen(it, (w, t) => { const o = R.oeffnungen.find(o => o.wand === w.k && o.art === 'fenster'); return o ? Math.abs(t - o.x - o.w / 2) / 50 : 6; }),
    neben: (it, b) => [-1, 1].flatMap(s => [4, 10, 18].map(g => ({p: g, setz: i => { i.rot = b.rot; const u = s * (wert(b, 'w') / 2 + wert(i, 'w') / 2 + g); [i.x, i.z] = lokal(b, u, -wert(b, 'd') / 2 + wert(i, 'd') / 2); }}))),
    vor: (it, b) => [{Sofa: 38}[def(b).n] ?? (SITZE.has(it.t) ? -12 : 6), 45, 20].map((g, p) => ({p, setz: i => { i.rot = SITZE.has(i.t) ? (b.rot + 180) % 360 : b.rot; [i.x, i.z] = lokal(b, 0, wert(b, 'd') / 2 + wert(i, 'd') / 2 + g); }})),
    gegenueber: (it, b) => [330, 290, 260, 230, 200, 370, 420].flatMap((m, p) => [0, -20, 20, -40, 40].map(u => ({p: p + Math.abs(u) / 40, setz: i => { i.rot = (b.rot + 180) % 360; [i.x, i.z] = lokal(b, u, m - wert(b, 'd') / 2 - wert(i, 'd') / 2); }}))).concat(anDen(it, (w, t) => { const x = w.a[0] + w.dx * t + w.nx * wert(it, 'd') / 2, z = w.a[1] + w.dz * t + w.nz * wert(it, 'd') / 2, m = Math.hypot(x - b.x, z - b.z); return w.rot === (b.rot + 180) % 360 && m < 430 ? -5 + Math.abs((x - b.x) * Math.abs(w.dx) + (z - b.z) * Math.abs(w.dz)) / 30 : 20; })),
    seite: (it, b) => [90, 270].flatMap(r => [0, 15, 30].map(g => ({p: g, setz: i => { i.rot = (b.rot + r) % 360; const s = r === 90 ? -1 : 1; [i.x, i.z] = lokal(b, s * (wert(b, 'w') / 2 + wert(i, 'd') / 2 + 32 + g), 0); }}))),
    mitte: it => { const l = [], h = Math.max(wert(it, 'w'), wert(it, 'd')) / 2, e = eckblock(); for (const rot of [0, 90]) for (let x = 20; x < R.w; x += 10) for (let z = 20; z < R.l; z += 10) { const rand = Math.min(x, z, R.w - x, R.l - z); l.push({p: Math.hypot(x - R.w / 2, z - R.l / 2) / 60 + ((R.w > R.l) === (rot === 0) ? 0 : .3), rot, x, z, setz: i => { i.rot = rot; i.x = x; i.z = z; }}); } return l; },
  };
  const setzen = (t, regel, bezug, mehr = {}) => {
    const k = KATALOG[t]; if (!k) return; const it = ist(t, mehr);
    if (regel === 'um') { const b = mit(bezug)[0]; if (!b) return; const n = typeof mehr === 'number' ? mehr : 4, w = wert(b, 'w'), d = wert(b, 'd'), je = n >= 6 && w > 150 ? 2 : n > 2 && w > 115 ? 2 : 1, P = []; for (const s of [1, -1]) for (let i = 0; i < je; i++) P.push([(i - (je - 1) / 2) * (w / je), s * (d / 2 + 12), s > 0 ? 180 : 0]); if (n > P.length) P.push([w / 2 + 12, 0, 270], [-w / 2 - 12, 0, 90]); for (const [u, v, r] of P.slice(0, n)) { const s = ist(t); D.teile.push(s); [s.x, s.z] = lokal(b, u, v); s.rot = (b.rot + r) % 360; if (!drin(s) || kollision(s) || schwung.some(q => trifft(kiste(s), q, 12))) D.teile.pop(); } return; }
    if (regel === 'auf') { for (const b of mit(bezug)) { if (def(b).k === 11 || !da().some(q => q !== b && def(q).ort === 'auf' && Math.hypot(q.x - b.x, q.z - b.z) < 30)) { const s = ist(t, mehr); const u = wert(b, 'w') > 90 && !['esstisch', 'schreibtisch', 'couchtisch'].includes(b.t) ? -wert(b, 'w') * .28 : 0; [s.x, s.z] = lokal(b, u, 0); s.rot = b.rot; D.teile.push(s); } } return; }
    if (regel === 'ueber') { const b = mit(bezug)[0], w = b && wandVon(b); if (!w) return; anWand(it, w, w.t); it.y ??= k.y; D.teile.push(it); it.y = Math.min(it.y, deckeFuer(it) - wert(it, 'h') - 4); if (it.y < hoehe(b) + wert(b, 'h') * (b.t === 'bett' ? .9 : 1) + 2 && b.t !== 'sofa' || fensterZu(it) || kollision(it)) D.teile.pop(); return; }
    if (regel === 'ueberTisch') { const b = mit(bezug)[0]; if (!b) return; it.x = b.x; it.z = b.z; it.rot = b.rot; it.h = klemm(deckeBei(b.x, b.z) - 160, 20, 140); D.teile.push(it); return; }
    if (regel === 'unter' || regel === 'unterVorne') { const b = mit(bezug)[0]; if (!b) return; it.rot = b.rot; [it.x, it.z] = lokal(b, 0, regel === 'unter' ? 0 : wert(b, 'd') * .22); const e = eckblock(), frei = Math.min(it.x, R.w - it.x, 1e3) * 2 - 20, fz = Math.min(it.z, R.l - it.z) * 2 - 20, q = b.rot % 180 === 0; it.w = klemm(regel === 'unter' ? wert(it, 'w') : wert(b, 'w') + 90, 80, q ? frei : fz); it.d = klemm(wert(it, 'd'), 60, q ? fz : frei); if (it.w > 85 && !(e && !drin(it))) D.teile.push(it); return; }
    if (k.ort === 'decke') { it.x = R.w / 2; it.z = R.l / 2; const e = eckblock(); if (e && it.x > e.x0 && it.x < e.x1 && it.z > e.z0 && it.z < e.z1) { it.x = e.x0 ? e.x0 / 2 : (e.x1 + R.w) / 2; } if (R.l > R.w && wert(it, 'w') > wert(it, 'd')) it.rot = 90; if (t === 'haengelampe3') it.h = klemm(deckeBei(it.x, it.z) - 190, 25, 95); if (t === 'spots' && !mehr.w) { it.w = rund(R.w * .6); it.d = rund(R.l * .6); it.rot = 0; } D.teile.push(it); return; }
    if (k.flach) { it.x = R.w / 2; it.z = R.l / 2; it.w = Math.min(wert(it, 'w'), R.w - 60); it.d = Math.min(wert(it, 'd'), R.l - 60); D.teile.push(it); return; }
    const b = bezug && mit(bezug)[0]; if (['neben', 'vor', 'gegenueber', 'seite'].includes(regel) && !b) regel = 'wand'; const w0 = wert(it, 'w');
    for (const f of ['bett', 'stuhl', 'sessel', 'nachttisch', 'buerostuhl', 'pflanze', 'wc', 'kinderbett', 'spiegel'].includes(t) ? [1] : [1, .85, .7, .55]) for (const s of ['tipi', 'pflanze', 'sessel', 'kommode', 'spielkiste', 'buecherregal', 'hochschrank'].includes(t) ? [true] : [true, false]) { streng = s; if (f < 1) it.w = rund(w0 * f); const ok = probier(it, REGEL[regel](it, b), regel === 'vor'); streng = true; if (ok) return; }
    if (t === 'bett') { for (const w of [150, 130, 100]) { it.w = w; if (probier(it, REGEL.lang(it)) || probier(it, REGEL.ecke(it), true)) return; } }
  };
  const kueche = () => {   // eine Zeile an der besten freien Wand, Spüle möglichst unter dem Fenster
    let b = null; for (const w of W) { const zu = R.oeffnungen.filter(o => o.wand === w.k && (o.art === 'tuer' || o.art === 'fenster' && o.y < 90)).map(o => [o.x - 8, o.x + o.w + 8]).sort((p, q) => p[0] - q[0]); let x = 0; for (const [p, q] of [...zu, [w.len, w.len]]) { let a = x, e = p; for (const s of schwung) { const t = ist('kunter', {w: 10}); for (; a < e - 100; a += 10) { anWand(t, w, a + 5); if (!trifft(kiste(t), s, 1)) break; } for (; e > a + 100; e -= 10) { anWand(t, w, e - 5); if (!trifft(kiste(t), s, 1)) break; } } if (e - a > (b ? b.e - b.a : 100)) b = {w, a, e}; x = q; } }
    if (!b) return; const {w} = b, L = Math.min(b.e - b.a, 480), hoch = t => { const i = ist('khoch'); anWand(i, w, t); return deckeFuer(i) >= 219; }; let T = L >= 260 ? ['kgeschirr'] : []; const kuehl = L >= 200; let rest = L - (kuehl ? 60 : 0) - 60 - 60 - T.length * 60;
    let sp = 60; if (rest >= 20) { sp = 80; rest -= 20; } const n = rest < 28 ? 0 : rest < 95 ? 1 : rest < 190 ? 2 : 3; if (!n && rest > 0) { sp = Math.min(100, sp + rest); rest = 0; } const u = n ? Math.min(100, rest / n) : 0, U = {t: 'kunter', w: u};
    const Z = [...(kuehl ? [{t: 'khoch', w: 60}] : []), ...(n > 2 ? [U] : []), {t: 'kspuele', w: sp}, ...T.map(t => ({t, w: 60})), ...(n ? [U] : []), {t: 'kherd', w: 60}, ...(n > 1 ? [{...U, o: {Front: u > 60 ? 'Zwei Türen' : 'Eine Tür'}}] : [])], fen = R.oeffnungen.find(o => o.wand === w.k && o.art === 'fenster');
    const lage = l => { let x = b.a; return l.map(q => { const r = {...q, x: x}; x += q.w; return r; }); }, schlecht = l => { const s = l.find(q => q.t === 'kspuele'), k = l.find(q => q.t === 'khoch'); return (fen ? Math.abs(s.x + s.w / 2 - fen.x - fen.w / 2) / 100 : 0) + (k && fen && k.x < fen.x + fen.w && k.x + k.w > fen.x ? 5 : 0) + (k && !hoch(k.x + 30) ? 4 : 0); }, V = [lage(Z), lage([...Z].reverse())].sort((p, q) => schlecht(p) - schlecht(q))[0];
    const zeile = []; for (const q of V) { let it = ist(q.t, {w: Math.round(q.w * 10) / 10, ...(q.o && {o: q.o})}); if (q.t === 'khoch') { it.o = {Art: 'Kühlschrank eingebaut'}; const zuF = fen && q.x < fen.x + fen.w && q.x + q.w > fen.x; if (!hoch(q.x + 30) || zuF) it = ist('kunter', {w: 60, o: {Front: 'Eine Tür'}}); } anWand(it, w, q.x + q.w / 2); D.teile.push(it); if (kollision(it)) D.teile.pop(); else zeile.push([q, it]); }
    const basis = zeile.filter(([, i]) => i.t !== 'khoch'); if (!basis.length) return; const x0 = Math.min(...basis.map(([q]) => q.x)), x1 = Math.max(...basis.map(([q]) => q.x + q.w)); D.wand[w.k].zonen.push({id: 'z0', fl: F.fliese, fuge: 'hell', x: x0, w: x1 - x0, y: 90, h: Math.min(55, (fen ? fen.y + 200 : 400)), farbe: F.wand});
    for (const [q, i] of basis) { const o = ist(i.t === 'kherd' ? 'haube' : 'koben', i.t === 'kherd' ? {w: 60} : {w: i.w, ...(i.w > 65 && {o: {Front: 'Zwei Türen'}})}); anWand(o, w, q.x + q.w / 2); D.teile.push(o); if (o.t === 'haube') o.h = klemm(deckeFuer(o) - 155, 40, 70); if (hoehe(o) + wert(o, 'h') > deckeFuer(o) - 1 || fensterZu(o) || kollision(o)) D.teile.pop(); }
    const ab = basis.filter(([, i]) => ['kunter', 'kgeschirr'].includes(i.t)); ['kaffee', 'brettset', 'pflanzeklein'].forEach((t, i) => { const z = ab[i]; if (z) { const s = ist(t); s.x = z[1].x - w.nx * 6; s.z = z[1].z - w.nz * 6; s.rot = w.rot; D.teile.push(s); } });
  };
  for (const [t, regel, bezug, mehr] of START[art] || []) t === 'KUECHE' ? kueche() : setzen(t, regel, bezug || '', mehr ?? {});
  if (art === 'bad') { const du = mit('duschkabine')[0]; if (du) for (const w of W) { const s = spanne(du, w); if (s) D.wand[w.k].zonen.push({id: 'z0', fl: F.fliese, fuge: 'hell', x: s[0], w: s[1] - s[0], y: 0, h: 400, farbe: F.wand}); } }
  for (const o of ['schlafen', 'wohnen'].includes(art) ? R.oeffnungen.filter(o => o.art === 'fenster') : []) { const w = W.find(q => q.k === o.wand); if (!w) continue; const it = ist('gardine', {w: Math.min(o.w + 60, w.len - 4)}); anWand(it, w, o.x + o.w / 2); D.teile.push(it); const H = deckeFuer(it) - 6; it.h = Math.min(H, o.y + o.h + 22); if (it.h < o.y + o.h || kollision({...it, t: 'block'})) D.teile.pop(); }
  weltFarben(D.teile, F); absetzen();
}

/* ---------- Assistent für einen neuen Raum ---------- */
let N = null;   // Angaben im Assistenten
const DACH = {gerade: 'Gerade', schraeg: 'Ganz schräg', teils: 'Schräge und gerade', zwei: 'Zwei Schrägen'};
function neuRaum() {   // Angaben in einen Raum übersetzen
  const q = N.dach !== 'gerade' && {an: true, seite: N.seite, h: N.sh, ...(N.dach === 'teils' && {bis: N.bis}), ...(N.dach === 'zwei' && {beide: true})};
  return saubererRaum({v: RAUM.v, art: N.art, beispiel: false, w: N.w, l: N.l, h: N.h, schraeg: q || {an: false, seite: 'D', h: Math.min(N.h, 150)}, ecke: {an: N.form === 'L', ort: N.ort, w: N.ew, l: N.el}, oeffnungen: N.o, anschluesse: []});
}
function planSVG(r, waehlbar) {   // Grundriss zum Antippen
  const W = waende(r), m = 34, d = 13, e = eckblock(r), s = [`<path class="raumf" d="M${W.map(w => w.a.join(' ')).join('L')}Z"/>`];
  if (r.schraeg.an) { const L = dachTiefe(r), quer = 'AC'.includes(r.schraeg.seite), kn = dachKnicke(r), band = (a, b) => { const lo = 'AD'.includes(r.schraeg.seite) ? a : L - b; return quer ? `<rect class="dach" x="0" y="${lo}" width="${r.w}" height="${b - a}"/>` : `<rect class="dach" x="${lo}" y="0" width="${b - a}" height="${r.l}"/>`; }; s.push(r.schraeg.beide ? band(0, L * .24) + band(L * .76, L) : band(0, kn[0] ?? L * .45)); if (e) s.push(`<rect class="weg" x="${e.x0}" y="${e.z0}" width="${e.x1 - e.x0}" height="${e.z1 - e.z0}"/>`); }
  for (const w of W) { const x = w.a[0] - w.nx * d / 2, z = w.a[1] - w.nz * d / 2; s.push(`<line class="wandl" x1="${x - w.dx * (w.ka ? d / 2 : 0)}" y1="${z - w.dz * (w.ka ? d / 2 : 0)}" x2="${x + w.dx * (w.len + (w.kb ? d / 2 : 0))}" y2="${z + w.dz * (w.len + (w.kb ? d / 2 : 0))}" stroke-width="${d}"/>`); }
  r.oeffnungen.forEach((o, i) => { const w = W.find(w => w.k === o.wand); if (!w) return; const P = (t, n) => `${w.a[0] + w.dx * t + w.nx * n} ${w.a[1] + w.dz * t + w.nz * n}`, b = Math.min(o.x + o.w, w.len); s.push(`<path class="${o.art === 'tuer' ? 'tuer' : 'fens'}${N.nr === i ? ' an' : ''}" d="M${P(o.x, -d / 2)}L${P(b, -d / 2)}" stroke-width="${d}"/>`); if (o.art === 'tuer') { const li = o.anschlag === 'links', a = li ? o.x : b; s.push(`<path class="bogen" d="M${P(a, 0)}L${P(a, o.innen ? o.w : -o.w)}A${o.w} ${o.w} 0 0 ${li === o.innen ? 0 : 1} ${P(li ? b : o.x, 0)}"/>`); } });
  for (const w of W) { const x = (w.a[0] + w.b[0]) / 2 - w.nx * 25, z = (w.a[1] + w.b[1]) / 2 - w.nz * 25; if (w.len > 40) s.push(`<text x="${x}" y="${z}"${Math.abs(w.dz) > .5 ? ` transform="rotate(-90 ${x} ${z})"` : ''}>${rund(w.len)}</text>`); if (waehlbar) s.push(`<line class="tipp" data-nwand="${w.k}" role="button" aria-label="${NEUTRAL[w.k]}" x1="${w.a[0]}" y1="${w.a[1]}" x2="${w.b[0]}" y2="${w.b[1]}"/>`); }
  return `<svg class="plan" viewBox="${-m} ${-m} ${r.w + 2 * m} ${r.l + 2 * m}" ${waehlbar ? 'data-waehlbar' : 'aria-hidden="true"'}>${s.join('')}</svg>`;
}
function schnittSVG(r) {   // Seitenansicht der Decke
  const L = dachTiefe(r), q = r.schraeg.an && 'BC'.includes(r.schraeg.seite), t = [0, ...dachKnicke(r).sort((a, b) => a - b), L], H = v => { const s = {...r.schraeg}; const x = {A: [r.w / 2, v], B: [r.w - v, 1], C: [1, r.l - v], D: [v, 1]}[s.seite]; return deckeBei(...x, r); };
  const X = v => q ? L - v : v, p = r.schraeg.an ? t.map(v => [X(v), H(v)]) : [[0, r.h], [L, r.h]], o = [...p].sort((a, b) => a[0] - b[0]);
  return `<svg class="plan flachp" viewBox="-60 ${-r.h - 24} ${L + 120} ${r.h + 34}" aria-hidden="true"><path class="raumf" d="M0 0L${o.map(([x, y]) => `${x} ${-y}`).join('L')}L${L} 0Z"/><path class="kontur" d="M0 0L${o.map(([x, y]) => `${x} ${-y}`).join('L')}L${L} 0Z"/><g class="person" transform="translate(${L / 2} 0)"><circle cx="0" cy="-161" r="11"/><path d="M-15-143h30l-5 72h-4L4 0h-8l-2-71h-4z"/></g><text x="-26" y="${-o[0][1] / 2}">${rund(o[0][1])}</text><text x="${L + 28}" y="${-o.at(-1)[1] / 2}">${rund(o.at(-1)[1])}</text>${o.length > 2 ? `<text x="${o[1][0]}" y="${-Math.max(...o.map(q => q[1])) - 9}">${rund(r.h)}</text>` : ''}</svg>`;
}
const SCHRITT = [
  () => `<div class="arten">${Object.entries(RAUMARTEN).map(([k, a]) => `<button data-n="art" data-w="${k}" aria-pressed="${N.art === k}">${a.n}</button>`).join('')}</div>`,
  () => planSVG(neuRaum()) + wahl2('form', [['R', 'Rechteck'], ['L', 'L-Form']], N.form) + (N.form === 'L' ? '<h3>Welche Ecke fehlt?</h3>' + wahl2('ort', [[0, 'Hinten links'], [1, 'Hinten rechts'], [2, 'Vorne rechts'], [3, 'Vorne links']], N.ort) : '') + regler('N.w', 'Breite', N.w, 80, 1000) + regler('N.l', 'Länge', N.l, 80, 1000) + regler('N.h', 'Raumhöhe', N.h, 180, 400) + (N.form === 'L' ? regler('N.ew', 'Fehlende Ecke, Breite', N.ew, 20, N.w - 60) + regler('N.el', 'Fehlende Ecke, Länge', N.el, 20, N.l - 60) : ''),
  () => schnittSVG(neuRaum()) + wahl2('dach', Object.entries(DACH), N.dach) + (N.dach === 'gerade' ? '' : (N.dach === 'zwei' ? '<h3>Die Schrägen sind</h3>' + wahl2('seite', [['D', 'Links und rechts'], ['A', 'Hinten und vorne']], 'BD'.includes(N.seite) ? 'D' : 'A') : '<h3>Niedrig ist es</h3>' + wahl2('seite', [['A', 'Hinten'], ['B', 'Rechts'], ['C', 'Vorne'], ['D', 'Links']], N.seite)) + regler('N.sh', 'Höhe an der niedrigen Seite', N.sh, 50, N.h) + (N.dach === 'teils' ? regler('N.bis', 'Schräge reicht so weit in den Raum', N.bis, 30, dachTiefe(neuRaum())) : '') + regler('N.h', 'Höhe an der höchsten Stelle', N.h, 180, 400)),
  () => { const o = N.o[N.nr]; return `<p class="fuss" style="margin:0 0 8px">Wähle aus und tippe im Plan auf die Wand.</p>` + wahl2('was', [['tuer', 'Tür'], ['fenster', 'Fenster']], N.was) + planSVG(neuRaum(), true) + (o ? `<h3>${o.art === 'tuer' ? 'Tür' : 'Fenster'}, ${NEUTRAL[o.wand]}</h3>` + regler('N.o.x', 'Abstand zur linken Ecke', o.x, 0, Math.max(0, wandLang(o.wand) - o.w)) + regler('N.o.w', 'Breite', o.w, 30, Math.min(400, wandLang(o.wand))) + (o.art === 'fenster' ? regler('N.o.y', 'Höhe über dem Boden', o.y, 0, 220) : '') + regler('N.o.h', 'Höhe', o.h, 30, 280) + (o.art === 'tuer' ? `<div class="wahl"><button data-n="anschlag">Scharnier: ${o.anschlag}</button><button data-n="innen">Öffnet nach ${o.innen ? 'innen' : 'außen'}</button></div>` : '') + '<button class="knopf weg" data-n="weg">Entfernen</button>' : ''); },
  () => `<div id="nbild" class="nbild">${planSVG(neuRaum())}</div><input type="text" id="nname" maxlength="60" aria-label="Name vom Raum" value="${esc(N.name)}"><label class="schalter">Mit Möbeln starten<input type="checkbox" id="nvoll" ${N.voll ? 'checked' : ''}></label><h3>Farben</h3>${weltKarten('welt', N.welt)}`,
];
const TITEL = ['Was für ein Raum?', 'Form und Maße', 'Wie ist die Decke?', 'Türen und Fenster', 'Name und Farben'], wandLang = k => waende(neuRaum()).find(w => w.k === k)?.len || 100;
const wahl2 = (n, l, v) => `<div class="wahl">${l.map(([k, t]) => `<button data-n="${n}" data-w="${k}" aria-pressed="${String(k) === String(v)}">${t}</button>`).join('')}</div>`;
const weltKarten = (name, v) => `<div class="welten">${Object.entries(FARBWELTEN).map(([k, F]) => `<button data-${name === 'welt' ? 'n="welt" data-w' : 'farbwelt'}="${k}" aria-pressed="${k === v}"><i style="background:${F.wand}"></i><i style="background:${FLIESEN[F.boden].c}"></i><i style="background:${MAT[F.front].c}"></i><i style="background:${STOFF[F.stoff].c}"></i><i style="background:${METALL[F.metall].c}"></i><span>${F.n}</span></button>`).join('')}</div>`;
function neuStart() {
  N = {s: 0, art: '', form: 'R', ort: 1, w: 320, l: 380, h: 250, ew: 120, el: 140, dach: 'gerade', seite: 'D', sh: 120, bis: 150, o: [], nr: -1, was: 'fenster', name: '', voll: true, welt: 'hell'}; neuZeigen();
}
function neuZeigen(oben) {
  const y = dlg.scrollTop; dialog(`<div class="schrittk"><span>Neuer Raum, Schritt ${N.s + 1} von 5</span><i style="--p:${(N.s + 1) * 20}%"></i></div><h2>${TITEL[N.s]}</h2><div id="nteil">${SCHRITT[N.s]()}</div><div class="zeile fussl">${N.s ? '<button class="knopf still" data-n="zurueck">Zurück</button>' : '<button class="knopf still" data-zu>Abbrechen</button>'}${N.s === 4 ? '<button class="knopf" data-n="fertig">Raum anlegen</button>' : N.s ? '<button class="knopf" data-n="weiter">Weiter</button>' : ''}</div>`); dlg.scrollTop = oben ? 0 : y; if (N.s === 4) setTimeout(neuVorschau, 60);
}
function imRaum(r, f) { const a = [R, D, hier, gewaehlt]; R = r; hier = 'neu'; gewaehlt = null; try { return f(); } finally { [R, D, hier, gewaehlt] = a; } }
function neuEntwurf() { return imRaum(neuRaum(), () => { D = leererEntwurf(); D.rw = R.w; D.rl = R.l; weltFlaechen(D, FARBWELTEN[N.welt]); if (N.voll) einrichten(N.art, N.welt); else D.teile = []; return D; }); }
function neuVorschau() {
  if (!dlg.open || N?.s !== 4 || !$('#nbild')) return; try { const r = neuRaum(), d = saubererEntwurf(neuEntwurf()); N.fertig = d; const a = abend; abend = false; const u = imRaum(r, () => szeneBild(d, 720, 480, {art: '3d', az: .62, pol: .8, zoom: 1, zx: 0, zz: 0})); abend = a; lichtSetzen(); gB = 0; neu(); $('#nbild').innerHTML = `<img alt="Vorschau vom neuen Raum" src="${u}">`; } catch (e) { console.error(e); }
}
function neuKlick(s, b) {
  const v = s.w, o = N.o[N.nr];
  if (s.n === 'art') { const A = RAUMARTEN[v]; if (N.art !== v) { Object.assign(N, {art: v, w: A.w, l: A.l, ew: rund(A.w * .4), el: rund(A.l * .35), name: '', nr: -1}); const fw = Math.min(['wohnen', 'schlafen', 'essen'].includes(v) ? 180 : v === 'gaestewc' ? 50 : 120, A.w - 40), nass = ['bad', 'kueche', 'gaestewc'].includes(v); N.o = [{art: 'fenster', wand: 'A', x: rund((A.w - fw) / 2), w: fw, y: nass ? 112 : 90, h: nass ? 100 : 130, tief: 16, brett: 'weiss'}, {art: 'tuer', wand: 'C', x: 14, w: 86, y: 0, h: 203, anschlag: 'links', innen: v !== 'gaestewc'}]; } N.s = 1; return neuZeigen(1); }
  if (s.n === 'weiter') { N.s++; if (N.s === 4 && !N.name) { const n = RAUMARTEN[N.art].n, da = new Set(raeumeListe().map(q => q[1])); let i = 2; N.name = n; while (da.has(N.name)) N.name = `${n} ${i++}`; } return neuZeigen(1); }
  if (s.n === 'zurueck') { N.s--; return neuZeigen(1); }
  if (s.n === 'form' || s.n === 'dach' || s.n === 'seite' || s.n === 'was' || s.n === 'welt') N[s.n] = v; if (s.n === 'ort') N.ort = +v; if (s.n === 'dach') { N.sh = Math.min(N.sh, N.h - 20); N.bis = Math.min(N.bis, dachTiefe(neuRaum()) * .8 | 0); }
  if (s.n === 'anschlag') o.anschlag = o.anschlag === 'links' ? 'rechts' : 'links'; if (s.n === 'innen') o.innen = !o.innen; if (s.n === 'weg') { N.o.splice(N.nr, 1); N.nr = -1; }
  if (s.n === 'form') neuPassend(); if (s.n === 'fertig') return neuFertig(b); neuZeigen();
}
function neuPassend() { N.ew = klemm(N.ew, 20, N.w - 60); N.el = klemm(N.el, 20, N.l - 60); N.sh = Math.min(N.sh, N.h); const W = waende(neuRaum()); N.o = N.o.filter(o => W.some(w => w.k === o.wand)); for (const o of N.o) { const l = W.find(w => w.k === o.wand).len; o.w = Math.min(o.w, l - 4); o.x = klemm(o.x, 0, l - o.w); } if (N.nr >= N.o.length) N.nr = -1; }
function neuRegle(box, v, ende) {   // Regler im Assistenten
  const n = box.querySelector('[type=number]'), r = box.querySelector('[type=range]'); v = klemm(rund(v), +r.min, +r.max); if (!Number.isFinite(v)) return; const [, a, b] = box.dataset.regler.split('.'); if (a === 'o') N.o[N.nr][b] = v; else N[a] = v; neuPassend(); if (document.activeElement !== n || ende) n.value = v; r.value = v;
  if (ende) return neuZeigen(); const p = dlg.querySelector('svg.plan'); if (p) p.outerHTML = N.s === 2 ? schnittSVG(neuRaum()) : planSVG(neuRaum(), N.s === 3);
}
function neuWand(k, e) {   // Tür oder Fenster an die angetippte Stelle setzen
  const r = neuRaum(), w = waende(r).find(w => w.k === k), svg = dlg.querySelector('svg.plan'), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()), t = (p.x - w.a[0]) * w.dx + (p.y - w.a[1]) * w.dz, da = N.o.findIndex(o => o.wand === k && t > o.x - 8 && t < o.x + o.w + 8); if (da >= 0) { N.nr = da; return neuZeigen(); }
  if (N.o.length > 11) return; const b = Math.min(N.was === 'tuer' ? 86 : 100, w.len - 4); N.o.push(N.was === 'tuer' ? {art: 'tuer', wand: k, x: 0, w: b, y: 0, h: 203, anschlag: 'links', innen: true} : {art: 'fenster', wand: k, x: 0, w: b, y: 95, h: 120, tief: 16, brett: 'weiss'}); N.o.at(-1).x = klemm(rund(t - b / 2), 0, w.len - b); N.nr = N.o.length - 1; neuZeigen();
}
function neuFertig() {
  const id = neueId(), r = neuRaum(), d = saubererEntwurf(neuEntwurf()), name = saubererName($('#nname')?.value.trim() || N.name, 'Raum'); raeume.set(id, {id, name, r, t: Date.now()}); const e = neuerEntwurf(N.voll ? FARBWELTEN[N.welt].n : 'Mein Entwurf', d, {raum: id}); N = null; dlg.close(); tab = 'entwuerfe'; const imPlan = hausAn; if (imPlan) hausZu(); oeffne(e.id); if (imPlan) { meldung(`„${name}“ ist angelegt. Jetzt an seinen Platz ziehen`); return hausNachNeu(id); } tab = d.teile.length ? 'entwuerfe' : 'einbauen'; reiter(); male(); if (klein()) { $('#app').classList.add('zu'); reiter(); } meldung(`„${name}“ ist angelegt`);
}
dlg.addEventListener('click', e => { const w = e.target.closest?.('[data-nwand]'); if (w && N) neuWand(w.dataset.nwand, e); });
dlg.addEventListener('input', e => { const b = e.target.closest('.regler'); if (N && b && e.target.type === 'range') neuRegle(b, +e.target.value); if (N && e.target.id === 'nname') N.name = e.target.value; });
dlg.addEventListener('change', e => { const b = e.target.closest('.regler'); if (N && b && e.target.value !== '') neuRegle(b, +e.target.value, 1); if (N && e.target.id === 'nvoll') { N.voll = e.target.checked; neuVorschau(); } });
dlg.addEventListener('close', () => { N = null; });
async function raumLoeschen(k) {
  if (!k.dataset.sicher) { k.dataset.sicher = 1; k.textContent = 'Mit allen Entwürfen löschen?'; return; } const id = hier, e = raeume.get(id), l = hierEigene();
  for (const q of l) eigene.delete(q.id); raumOeffnen(HAUS); raeume.delete(id); delete zuletzt[id]; schreibeLokal(); tab = 'entwuerfe'; kopf(); reiter(); male(); meldung(`„${e.name}“ ist gelöscht`);
}

/* ========== Einzelnes Möbelstück aus einem Bild ========== */
const EIGENE = 'badplaner-teile', eigenteile = () => {   // alles, was schon einmal aus einem Bild kam, auch aus anderen Entwürfen
  const m = new Map(); try { for (const q of JSON.parse(localStorage.getItem(EIGENE)) || []) { const s = saubererEntwurf({sitzfrei: true, teile: [q]}).teile[0]; if (s?.n) m.set(s.n, s); } } catch {} for (const e of [{d: D}, ...eigene.values()]) for (const t of e.d?.teile || []) if (t.n && !m.has(t.n)) m.set(t.n, t); return [...m.values()];
};
const nurTeil = ({t, w, h, d, y, c, o, n, b}) => kopie({t, w, h, d, y, c, o, n, b});
function merkeTeil(it) { const l = eigenteile().filter(q => q.n !== it.n).map(nurTeil); l.push(nurTeil(it)); try { localStorage.setItem(EIGENE, JSON.stringify(l.slice(-40))); } catch {} }
function teilRein(q) {   // fertiges Teil in den offenen Raum stellen, der Entwurf bleibt sonst gleich
  const v = JSON.stringify([D, R]), it = einbau(q.t, nurTeil(q)); if (leer && !istWanne(it)) setzeLeer(false); if (clean && kleinkram(it)) setzeClean(false); absetzen(); zeigeTeil(it); ruecke(); merke(v); waehle(it.id, true); if (klein()) $('#app').classList.add('zu'); else tab = 'teil'; reiter(); male(); leiste(); return it;
}
/* Vier Ecken der Vorderseite gerade ziehen, auch wenn das Foto schräg aufgenommen ist */
function entzerren(bild, E, B, H) {
  const [a, b, c, d] = E, sx = a[0] - b[0] + c[0] - d[0], sy = a[1] - b[1] + c[1] - d[1], x1 = b[0] - c[0], x2 = d[0] - c[0], y1 = b[1] - c[1], y2 = d[1] - c[1], n = x1 * y2 - x2 * y1 || 1e-6, g = (sx * y2 - x2 * sy) / n, h = (x1 * sy - sx * y1) / n;
  const M = [b[0] - a[0] + g * b[0], d[0] - a[0] + h * d[0], a[0], b[1] - a[1] + g * b[1], d[1] - a[1] + h * d[1], a[1]], q = bild.getContext('2d').getImageData(0, 0, bild.width, bild.height), W = bild.width, HH = bild.height, z = document.createElement('canvas'); z.width = B * 2; z.height = H * 2; const G = z.getContext('2d'), o = G.createImageData(B * 2, H * 2);
  for (let y = 0; y < H * 2; y++) for (let x = 0; x < B * 2; x++) { const u = (x + .5) / (B * 2), v = (y + .5) / (H * 2), t = g * u + h * v + 1, X = klemm((M[0] * u + M[1] * v + M[2]) / t, 0, W - 1.001), Y = klemm((M[3] * u + M[4] * v + M[5]) / t, 0, HH - 1.001), i = X | 0, j = Y | 0, fx = X - i, fy = Y - j, p = (j * W + i) * 4, k = (y * B * 2 + x) * 4; for (let m = 0; m < 3; m++) o.data[k + m] = (q.data[p + m] * (1 - fx) + q.data[p + 4 + m] * fx) * (1 - fy) + (q.data[p + W * 4 + m] * (1 - fx) + q.data[p + W * 4 + 4 + m] * fx) * fy; o.data[k + 3] = 255; }
  G.putImageData(o, 0, 0); const r = document.createElement('canvas'); r.width = B; r.height = H; const R2 = r.getContext('2d'); R2.imageSmoothingQuality = 'high'; R2.drawImage(z, 0, 0, B, H); return r;
}
function namenFrei(n) { const l = new Set(eigenteile().map(t => t.n)); let i = 2, k = n; while (l.has(k)) k = `${n} ${i++}`; return k; }
function eckenZiehen(box, E) {   // vier Punkte auf dem Bild, mit Finger, Maus oder Pfeiltasten
  const mal = () => { box.querySelector('path').setAttribute('d', `M0 0H1V1H0ZM${E.map(p => p.join(' ')).join('L')}Z`); box.querySelectorAll('.ecke').forEach((b, i) => { b.style.left = E[i][0] * 100 + '%'; b.style.top = E[i][1] * 100 + '%'; }); }; mal(); let i = -1;
  const zieh = e => { const r = box.getBoundingClientRect(); E[i] = [klemm((e.clientX - r.left) / r.width, 0, 1), klemm((e.clientY - r.top) / r.height, 0, 1)]; mal(); };
  box.onpointerdown = e => { e.preventDefault(); const r = box.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; i = E.map((p, k) => [Math.hypot(p[0] * r.width - x, p[1] * r.height - y), k]).sort((a, b) => a[0] - b[0])[0][1]; box.setPointerCapture(e.pointerId); zieh(e); }; box.onpointermove = e => { if (i >= 0) zieh(e); }; box.onpointerup = box.onpointercancel = () => { i = -1; };
  box.onkeydown = e => { const k = e.target.dataset.e, p = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[e.key]; if (k === undefined || !p) return; e.preventDefault(); E[k] = [klemm(E[k][0] + p[0] * .01, 0, 1), klemm(E[k][1] + p[1] * .01, 0, 1)]; mal(); };
}
const ECKEN = ['Oben links', 'Oben rechts', 'Unten rechts', 'Unten links'], eckenBild = url => `<div class="tippbild"><img alt="Dein Bild" src="${url}" draggable="false"><svg viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true"><path/></svg>${ECKEN.map((n, i) => `<button class="ecke" data-e="${i}" aria-label="${n}"></button>`).join('')}</div>`;
function teilWahl() {   // Vorderseite mit vier Punkten festlegen
  const E = vorbild.ecken; dialog(`<h2>Möbelstück ausschneiden</h2><p>Zieh die vier Punkte auf die Ecken vom Möbel.</p>${eckenBild(vorbild.url)}<h3 style="margin-top:0">Was ist es?</h3><div class="arten klein">${Object.entries(FOTOART).map(([k, a]) => `<button data-fa="${k}">${a.n}</button>`).join('')}<button data-fa="">Tisch, Stuhl, Sofa, Lampe …</button></div><p class="fuss">Die Maße sind geschätzt und lassen sich danach ändern. Das Bild bleibt auf diesem Gerät.</p><div class="zeile fussl"><button class="knopf still" id="vz">Zurück</button></div>`);
  eckenZiehen(dlg.querySelector('.tippbild'), E);
  $('#vz').onclick = bildArt; dlg.querySelectorAll('[data-fa]').forEach(b => { b.onclick = () => b.dataset.fa ? teilAusFoto(b.dataset.fa) : teilSuchen(); });
}
const ausschnitt = max => { const c = vorbild.bild, P = vorbild.ecken.map(p => [p[0] * c.width, p[1] * c.height]), l = (a, b) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]), b = Math.max(8, (l(0, 1) + l(3, 2)) / 2), h = Math.max(8, (l(0, 3) + l(1, 2)) / 2), s = Math.min(1, max / Math.max(b, h)); return {bild: entzerren(c, P, Math.max(4, rund(b * s)), Math.max(4, rund(h * s))), v: klemm(h / b, .05, 20)}; };
function teilAusFoto(art) {
  const A = FOTOART[art], {bild: c, v} = ausschnitt(400), id = neueId(), g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height).data, rand = [[], [], []]; let q = .78, u; do { u = c.toDataURL('image/jpeg', q); q -= .1; } while (u.length > 60000 && q > .3);
  for (let y = 0; y < c.height; y++) for (const x of [.03, .05, .95, .97]) { const p = (y * c.width + (x * c.width | 0)) * 4; for (let k = 0; k < 3; k++) rand[k].push(d[p + k]); } const farbe = '#' + rand.map(l => l.sort((a, b) => a - b)[l.length >> 1].toString(16).padStart(2, '0')).join('');
  let w = A.b, h = w * v; if (A.flach) { h = 1.6; } else if (!A.ort) { if (v > 1.5) { h = 200; w = h / v; } else if (v < .95) { h = 85; w = h / v; } if (w > 260) { w = 260; h = w * v; } } else if (h > 130) { h = 130; w = h / v; }
  if (!fotoRein(id, u)) return meldung('Das Bild ist zu groß'); const m = {w: rund(w), h: A.flach ? 1.6 : Math.max(2, rund(h)), d: A.flach ? rund(w * v) : A.d}, it = saubererEntwurf({sitzfrei: true, teile: [{t: 'eigen', n: namenFrei(A.n + ' aus Bild'), b: {art, foto: id, c: farbe, ...m}, ...(A.y && {y: A.y})}]}).teile[0]; const ok = fotosSichern(); dlg.close(); teilFertig(it); if (!ok) meldung('Eingebaut. Der Speicher vom Browser ist voll, das Bild bleibt nur bis zum Schließen');
}
function teilFertig(it) { merkeTeil(it); const neuT = teilRein(it); meldung(kollision(neuT) ? `„${it.n}“ ist da, aber kaum Platz frei` : `„${it.n}“ ist eingebaut. Die Maße sind geschätzt`); }
function teilSuchen() {   // ohne Konto: ähnlichstes Teil wählen, Farbe aus dem Bild
  dialog(`<h2>Such das ähnlichste Teil</h2><p>Die Farbe kommt aus deinem Bild.</p><input type="text" id="ts" placeholder="Suchen, z. B. Sessel" aria-label="Teil suchen" autocomplete="off"><div class="gitter" id="tl" style="margin-top:12px"></div><div class="zeile fussl"><button class="knopf still" data-zu>Abbrechen</button></div>`);
  const zeig = () => { const q = $('#ts').value.trim(), l = (q ? finde(q) : Object.keys(KATALOG).filter(t => erlaubt(t))).filter(t => t !== 'eigen').slice(0, 24); $('#tl').innerHTML = l.map(t => `<button class="karte" data-nimm="${t}">${bild('k' + t, () => teilBild(t))}<span>${esc(KATALOG[t].n)}</span></button>`).join('') || '<p>Nichts gefunden.</p>'; sieh($('#tl')); }; zeig(); $('#ts').oninput = zeig;
  $('#tl').onclick = e => { const t = e.target.closest('[data-nimm]')?.dataset.nimm; if (!t) return; const c = ausschnitt(80).bild, d = c.getContext('2d').getImageData(c.width * .2, c.height * .2, Math.max(2, c.width * .6), Math.max(2, c.height * .6)).data, P = []; for (let i = 0; i < d.length; i += 4) if (d[i + 3]) P.push(lab(d[i], d[i + 1], d[i + 2])); const p = [0, 1, 2].map(i => P.map(q => q[i]).sort((a, b) => a - b)[P.length >> 1] || 0), k = KATALOG[t], h = k.c[0], it = {t, n: namenFrei(k.n + ' nach Bild'), c: {}}; if (h) it.c[h.teil] = naechste(p, Object.keys(PALETTEN[h.palette]), q => PALETTEN[h.palette][q].c); dlg.close(); teilFertig(it); };
}
function bildArt() {   // nach dem Hochladen: ganzer Entwurf oder nur ein Teil
  dialog(`<h2>Was möchtest du daraus machen?</h2><img class="vorbild" alt="Dein Bild" src="${vorbild.url}"><div class="wege"><button id="bteil">${icon('einbauen')}<span><b>Nur ein Möbelstück</b>Ausschneiden und in den offenen Entwurf stellen</span></button><button id="bganz">${icon('entwuerfe')}<span><b>Farben vom ganzen Bild</b>Wände, Boden und Möbel in diesen Farben, als neuer Entwurf</span></button></div><button class="knopf still breit" data-zu>Abbrechen</button>`);
  $('#bteil').onclick = teilWahl; $('#bganz').onclick = bildWahl;
}
function raumAusBild(was) {
  const s = farbenLesen(vorbild.bild), d = kopie(D), f = s.farben; if (was.has('fliesen')) { d.boden = ['bad', 'gaestewc', 'kueche'].includes(artHier()) ? s.boden : {fl: naechste(labHex(FLIESEN[s.boden.fl].c), ['eiche', 'dielehell', 'dielenuss', 'eichegrau', 'fischhell', 'fisch'].filter(k => FLIESEN[k]), k => FLIESEN[k].c), fuge: 'hell'}; for (const w of Object.values(d.wand)) for (const z of w.zonen) z.fl = s.fliesen[0].fl; }
  if (!was.has('farben')) return d; d.decke = s.decke; for (const w of Object.values(d.wand)) w.farbe = s.wandfarbe;
  weltFarben(d.teile, {front: ['weiss', 'greige', 'grau', 'anthrazit'].includes(f.akzent) ? f.akzent : 'weiss', platte: f.holz, holz: f.holz, metall: f.metall, stoff: f.stoff, akzent: f.akzent}); return d;
}

/* ========== Start ========== */
function start(alt) {
  const g = alt?.eigene ? alt : ablage.lies(); frisch = !g.raum && !g.eigene; try { for (const [k, v] of Object.entries(JSON.parse(localStorage.getItem(FO)) || {})) fotoRein(k, v); } catch {} if (g.raum && (g.raum.v ?? 0) >= RAUM.v) R = haus = saubererRaum(g.raum);
  for (const e of Array.isArray(g.raeume) ? g.raeume : []) if (e && saubereId(e.id) && e.r) raeume.set(e.id, raumEintrag(e)); if (g.zuletzt && typeof g.zuletzt === 'object') for (const [k, v] of Object.entries(g.zuletzt)) if (saubereId(v)) zuletzt[k] = v;
  for (const e of Array.isArray(g.eigene) ? g.eigene : []) if (e && /^[\w-]{1,40}$/.test(e.id) && e.d) eigene.set(e.id, {id: e.id, name: String(e.name || 'Entwurf').slice(0, 60), d: saubererEntwurf(e.d), t: zahl(e.t, 0, 9e15, 0), ...(saubereId(e.raum) && {raum: e.raum})});
  if (g.hausplan) HP = hausSauber(g.hausplan);
  offen = vorlage(g.offen) || eigene.has(g.offen) && raumR(raumVon(eigene.get(g.offen))) ? g.offen : 't-nord'; hier = raumVon(eigene.get(offen)); R = raumR(hier); if (klein()) $('#app').classList.add('zu');
  D = ladeEntwurf(offen); stand = JSON.stringify([D, R]); merkeAnfang(); blickMitte(); thema(); zeigeAlles(); reiter(); male(); kopf(); tippsZeigen(); $('#laden').remove();
  if (APP) APP.bereit({dialog, codeRein, meldung}); else altesHolen();
}
new MutationObserver(thema).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']}); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', thema);
cv.addEventListener('webglcontextlost', e => e.preventDefault()); cv.addEventListener('webglcontextrestored', () => { thema(); zeigeAlles(); });
requestAnimationFrame(takt);
const hot = window.claude?.hot; hot?.snapshot?.(zustand);
hot?.ready ? hot.ready(start) : start(hot?.data);
