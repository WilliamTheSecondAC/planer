/* Farben mischen, Fliesen anpassen, einzelne Flächen wählen, Radierer und einrastende Regler.
   Wird vor app.js geladen und nutzt dessen Zustand (D, R, wandwahl, zone, ...) erst beim Aufruf. */

/* ========== Farben ========== */
const FAV = 'badplaner-farben'; let favoriten = [];   // selbst gemischte Farben und Fliesen: {v: Wert, n: Name}
const farbIst = v => typeof v === 'string' && EIGENFARBE.test(v), fliesenIst = v => typeof v === 'string' && v.includes('~') && Object.hasOwn(FLIESEN, v);
const favSauber = l => (Array.isArray(l) ? l : []).filter(f => f && (farbIst(f.v) || fliesenIst(f.v))).slice(0, 80).map(f => ({v: f.v, n: String(f.n || 'Eigene').slice(0, 40)}));
try { favoriten = favSauber(JSON.parse(localStorage.getItem(FAV))); } catch {}
const favSichern = () => { try { localStorage.setItem(FAV, JSON.stringify(favoriten)); } catch {} };
function favRein(l) { for (const f of favSauber(l)) if (!favoriten.some(q => q.v === f.v)) favoriten.push(f); favSichern(); }
const FARBNAMEN = Object.assign({}, ...Object.values(FARBGRUPPEN), WANDFARBEN), farbname = c => FARBNAMEN[c?.toLowerCase()] || favoriten.find(f => f.v === c)?.n || 'Eigene Farbe';
PALETTEN.FUGE = FUGEN;
const farbInfo = (v, pal) => v?.[0] === '#' ? {...PALETTEN[pal]?.[v], n: farbname(v), c: v} : PALETTEN[pal]?.[v] || {n: 'Eigene Farbe', c: v || '#ffffff'};
const punkt = f => f.holz ? `background:repeating-linear-gradient(8deg,#0000 0 4px,#0000001a 4px 6px,#ffffff14 6px 9px),${f.c}` : f.stein ? `background:radial-gradient(circle at 30% 30%,#fff6 0 12%,#0000 30%),radial-gradient(circle at 72% 62%,${f.c2 || f.ader || '#8885'} 0 10%,#0000 34%),linear-gradient(35deg,#0000 46%,${f.ader || '#0002'} 49%,#0000 53%),${f.c}` : f.metall || f.r !== undefined && f.m !== 0 ? `background:linear-gradient(135deg,#0002,#fff9 38%,#0000 55%,#0003),${f.c}` : `background:${f.c}`;
const KATEGORIE = {MAT: ['Holz', 'Stein', 'Farbe', 'Metall'], METALL: ['Metall', 'Farbe'], STOFF: ['Stoff', 'Farbe'], WAND: ['Farbe'], FUGE: ['Farbe']};
function farbGruppen(pal) {   // [Kategorie, [[Überschrift, [Farben]], ...]], überall in derselben Ordnung
  const k = f => Object.entries(PALETTEN[pal] || {}).filter(([, v]) => f(v)).map(([k]) => k), toene = () => Object.entries(FARBGRUPPEN).map(([n, g]) => [n, Object.keys(g)]), m = [...new Set(favoriten.filter(f => farbIst(f.v)).map(f => pal !== 'WAND' && Object.hasOwn(PALETTEN[pal], f.v) ? f.v : f.v.replace(/^[hsm]/, '')))];
  const G = {Holz: () => [['', k(v => v.holz)]], Stein: () => [['', k(v => v.stein)]], Metall: () => [['', pal === 'METALL' ? k(v => v.m !== 0) : [...k(v => v.metall), ...Object.values(METALL).filter(v => v.m !== 0).map(v => 'm' + v.c)]]], Stoff: () => [['', k(() => 1)]], Farbe: () => [...(pal === 'MAT' ? [['Beliebt', k(v => !v.holz && !v.stein && !v.metall)]] : pal === 'FUGE' ? [['Übliche Fugen', k(() => 1)]] : pal === 'METALL' ? [['Lackiert', k(v => v.m === 0)]] : []), ...toene()]};
  return [...KATEGORIE[pal].map(n => [n, G[n]()]), ...(m.length ? [['Meine', [['', m]]]] : [])];
}
const fwGr = {}; let fwAuf = '', misch = null, pipette = null;   // offene Gruppe, offene Zeile, Mischer, Farbe aufnehmen
/* Eine Farbe wählen. id sagt, was gefärbt wird (siehe farbeSetzen), fest = immer offen, sonst eine Zeile zum Aufklappen */
function farbwahl(id, titel, v, pal, fest) {
  const f = farbInfo(v, pal), auf = fest || fwAuf === id, G = farbGruppen(pal), im = G.find(([, l]) => l.some(q => q[1].includes(v)))?.[0] || (f.holz ? 'Holz' : f.stein ? 'Stein' : v?.[0] === '#' ? 'Farbe' : ''), g = G.find(([n]) => n === (fwGr[id] ?? im)) || G[0], knopf = k => { const q = farbInfo(k, pal); return `<button data-fwv="${esc(k)}" style="${punkt(q)}" title="${esc(q.n)}" aria-label="${esc(titel)}: ${esc(q.n)}" aria-pressed="${k === v}"></button>`; };
  return `<div class="fw${auf ? ' auf' : ''}" data-fw="${esc(id)}" data-pal="${pal}"><button class="fwkopf" ${fest ? 'tabindex="-1"' : `data-fwauf aria-expanded="${auf}"`}><i style="${punkt(f)}"></i><span>${esc(titel)}<small>${esc(f.n)}</small></span>${fest ? '' : '<svg class="i" viewBox="0 0 24 24"><path d="m7 10 5 5 5-5"/></svg>'}</button>${auf ? `${G.length > 1 ? `<div class="reihe fein">${G.map(([n]) => `<button data-fwgr="${n}" aria-pressed="${n === g[0]}">${n}</button>`).join('')}</div>` : ''}${g[1].filter(q => q[1].length).map(([n, l]) => `${n ? `<h4>${n}</h4>` : ''}<div class="farben">${l.map(knopf).join('')}</div>`).join('')}<div class="zeile fein"><button class="knopf still" data-fwmisch aria-pressed="${misch?.id === id}">${icon('teil')}Selbst mischen</button><button class="knopf still" data-fwpip>${icon('pipette')}Aufnehmen</button></div>${misch?.id === id ? mischer(v, pal) : ''}` : ''}</div>`;
}
/* HSL und HSV von Hand, damit der Farbton beim Schieben nicht springt */
function hslVon(c) { const [r, g, b] = Stein.RGB(c).map(v => v / 255), a = Math.max(r, g, b), i = Math.min(r, g, b), l = (a + i) / 2, d = a - i, h = !d ? 0 : a === r ? (g - b) / d + (g < b ? 6 : 0) : a === g ? (b - r) / d + 2 : (r - g) / d + 4; return {h: h * 60, s: d ? d / (1 - Math.abs(2 * l - 1)) * 100 : 0, l: l * 100}; }
function hslZu({h, s, l}) { s /= 100; l /= 100; const f = n => { const k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); }
const hsvAus = ({s, l}) => { s /= 100; l /= 100; const v = l + s * Math.min(l, 1 - l); return {s: v ? 2 * (1 - l / v) : 0, v}; }, hslAus = (h, s, v) => { const l = v * (1 - s / 2); return {h, l: l * 100, s: l && l < 1 ? (v - l) / Math.min(l, 1 - l) * 100 : 0}; };
const OBER = {MAT: [['', 'Glatt'], ['h', 'Holz'], ['s', 'Stein'], ['m', 'Metall']], METALL: [['m', 'Metall'], ['', 'Lack']]};
function mischStart(id, v, pal) { const f = farbInfo(v, pal); misch = {id, pal, ...hslVon(f.c), o: pal === 'METALL' ? v[0] === '#' || f.m === 0 ? '' : 'm' : pal === 'MAT' ? f.holz ? 'h' : f.stein ? 's' : f.metall ? 'm' : '' : ''}; }
const mischWert = () => misch.o + hslZu(misch);
const spurFarbe = {h: () => `linear-gradient(90deg,${[0, 60, 120, 180, 240, 300, 360].map(h => hslZu({h, s: Math.max(35, misch.s), l: Math.min(75, Math.max(40, misch.l))}))})`, s: () => `linear-gradient(90deg,${[0, 50, 100].map(s => hslZu({...misch, s}))})`, l: () => `linear-gradient(90deg,${[4, 25, 50, 75, 98].map(l => hslZu({...misch, l}))})`};
function mischer(v, pal) {
  if (hslZu(misch) !== farbInfo(v, pal).c.toLowerCase()) mischStart(misch.id, v, pal); const q = hsvAus(misch);
  return `<div class="mischer"><div class="feld" style="--ton:${hslZu({h: misch.h, s: 100, l: 50})}"><i style="left:${q.s * 100}%;top:${(1 - q.v) * 100}%;background:${hslZu(misch)}"></i></div>${[['h', 'Farbton', 360, '°'], ['s', 'Sättigung', 100, ' %'], ['l', 'Helligkeit', 100, ' %']].map(([k, n, max, e]) => `<label class="spur">${n}<b>${Math.round(misch[k])}${e}</b><input type="range" data-spur="${k}" min="0" max="${max}" value="${Math.round(misch[k])}" style="--spur:${spurFarbe[k]()}"></label>`).join('')}
    ${OBER[pal] ? `<div class="wahl fein">${OBER[pal].map(([k, n]) => `<button data-ober="${k}" aria-pressed="${k === misch.o}">${n}</button>`).join('')}</div>` : ''}<div class="zeile fein"><input type="text" class="hex" value="${hslZu(misch)}" maxlength="7" aria-label="Farbcode" spellcheck="false"><button class="knopf" data-fwmerk>Farbe speichern</button></div></div>`;
}
function mischZeigen(box) {   // Regler und Farbfeld nachführen, ohne neu zu bauen
  const q = hsvAus(misch), c = hslZu(misch), p = box.querySelector('.feld i'); box.querySelector('.feld').style.setProperty('--ton', hslZu({h: misch.h, s: 100, l: 50})); p.style.left = q.s * 100 + '%'; p.style.top = (1 - q.v) * 100 + '%'; p.style.background = c;
  for (const i of box.querySelectorAll('[data-spur]')) { const k = i.dataset.spur; i.style.setProperty('--spur', spurFarbe[k]()); if (document.activeElement !== i || +i.value !== Math.round(misch[k])) i.value = misch[k]; i.previousElementSibling.textContent = Math.round(misch[k]) + (k === 'h' ? '°' : ' %'); }
  const h = box.querySelector('.hex'); if (document.activeElement !== h) h.value = c; box.querySelector('.fwkopf i').style.cssText = punkt(farbInfo(mischWert(), misch.pal)); box.querySelector('.fwkopf small').textContent = farbname(mischWert()); box.querySelectorAll('[data-fwv][aria-pressed=true]').forEach(b => b.setAttribute('aria-pressed', false));
}
/* Was gefärbt wird: teil:Front, fest:mweiss (Baustein ohne eigene Wahl), rahmen, wand, stelle, fl (Fliese), fuge */
function farbeSetzen(id, v) {
  const [a, b] = id.split(/:(.*)/s), it = teil(gewaehlt), glatt = v.replace(/^[hsm]/, '');
  if (a === 'teil') { (it.c ||= {})[b] = v; return 'teil'; } if (a === 'fest') { (it.f ||= {})[b] = v; return 'teil'; } if (a === 'rahmen') { it.b.c = glatt[0] === '#' ? glatt : MAT[v].c; return 'teil'; }
  if (a === 'wand') { wandwahl === 'decke' ? D.decke = glatt : ziele().forEach(z => { if ('mat' in z) { z.mat = v; z.fl = ''; } else if (z.farbe) z.farbe = glatt; }); return 'raum'; }
  if (a === 'stelle') { ziele().forEach(z => { if ('mat' in z) { z.mat = v; z.fl = ''; } else if (z.farbe) z.farbe = glatt; }); return 'raum'; }
  if (a === 'fl' || a === 'flalle') { fliesenZiele().forEach(z => { if (z.fl) z.fl = fliesenCode(z.fl, {c: glatt}); }); return 'raum'; }
  if (a === 'fuge') { ziele().forEach(z => { z.fuge = v; }); return 'raum'; }
}
const zeigWie = wie => wie === 'raum' ? zeigeRaum() : wie === 'teil' && teil(gewaehlt) ? zeigeTeil(teil(gewaehlt)) : ruecke();
let flottEnde = 0, flottDauer = 0, flottUhr; function flott(f) { clearTimeout(flottUhr); const warte = flottEnde + Math.min(500, flottDauer * 2.5) - performance.now(), los = () => { const t = performance.now(); f(); flottEnde = performance.now(); flottDauer = flottEnde - t; }; warte < 8 ? los() : flottUhr = setTimeout(los, warte); }   // beim Schieben nur so oft zeichnen, wie das Gerät schafft
function farbeLive(id, v) { if (id.startsWith('haus:')) return hFarbe.live(id.slice(5), v); regelVor ??= JSON.stringify([D, R]); const wie = farbeSetzen(id, v); flott(() => zeigWie(wie)); }
function farbeFertig(id, v) { if (id.startsWith('haus:')) return hFarbe.fertig(id.slice(5), v); const vor = regelVor ?? JSON.stringify([D, R]); regelVor = null; clearTimeout(flottUhr); zeigWie(farbeSetzen(id, v)); merke(vor); }
document.addEventListener('click', e => {
  const b = e.target.closest('#blatt button, dialog button'); if (!b) return; const s = b.dataset, box = b.closest('.fw'), id = box?.dataset.fw, pal = box?.dataset.pal;
  if (s.fwauf !== undefined) { fwAuf = fwAuf === id ? '' : id; misch = null; male(); }
  else if (s.fwgr) { fwGr[id] = s.fwgr; male(); }
  else if (s.fwv) { if (misch) misch = null; farbeFertig(id, s.fwv); fwGr[id] ??= box.querySelector('[data-fwgr][aria-pressed=true]')?.dataset.fwgr; male(); }
  else if (s.fwmisch !== undefined) { if (misch?.id === id) misch = null; else mischStart(id, farbeLesen(id), pal); male(); $('.mischer')?.scrollIntoView({block: 'nearest', behavior: 'smooth'}); }
  else if (s.fwpip !== undefined) farbeAufnehmen(id, pal);
  else if (s.ober !== undefined) { misch.o = s.ober; if (misch.pal === 'MAT' && s.ober === 'm' && misch.l > 85) misch.l = 80; farbeFertig(id, mischWert()); male(); }
  else if (s.fwmerk !== undefined) merken(mischWert(), farbname(hslZu(misch)) === 'Eigene Farbe' ? 'Meine Farbe' : farbname(hslZu(misch)), id);
  else if (s.flgr) { flGr = s.flgr; male(); }
  else if (s.lege) { aendere(() => ziele().forEach(z => { if (z.fl) z.fl = fliesenCode(z.fl, {v: s.lege}); }), 'raum'); male(); }
  else if (s.flmehr !== undefined) { flMehr = !flMehr; male(); }
  else if (s.flneu !== undefined) { aendere(() => ziele().forEach(z => { if (z.fl) z.fl = FLIESEN[z.fl].basis || z.fl; }), 'raum'); male(); }
  else if (s.flmerk !== undefined) merken(fliesenCode(flaechenziel().fl), FLIESEN[flaechenziel().fl].n.replace(', angepasst', ''));
  else if (s.stueck !== undefined) { const an = () => { zone = s.stueck || null; }; if (e.shiftKey || e.metaKey) mehrFl(an); else { mehrfach = []; an(); } male(); leiste(); markiere(); }
  else if (s.ueber) uebernehmen(s.ueber === 'wand' ? waende().map(w => ({k: w.k, z: null, d: 'wand'})) : [uebertragZiele()[+s.ueber]]);
  else if (s.duschteil) { duschteil = s.duschteil; male(); markiere(); }
  else if (s.pinselgr) { pinsel.gr = s.pinselgr; leiste(); }
  else if (s.groesse) { aendere(() => groesse(teil(gewaehlt), +s.groesse)); male(); }
  else if (s.steht) { aendere(() => schweben(teil(gewaehlt), s.steht === 'schwebt')); male(); }
});
function farbeLesen(id) { if (id.startsWith('haus:')) return hFarbe.lies(id.slice(5)); const [a, b] = id.split(/:(.*)/s), it = teil(gewaehlt), z = flaechenziel(); return a === 'teil' ? it.c?.[b] ?? def(it).c.find(c => c.teil === b).wert : a === 'fest' ? it.f?.[b] ?? festWert(b) : a === 'rahmen' ? it.b.c : a === 'wand' ? wandwahl === 'decke' ? D.decke : z.farbe : a === 'stelle' ? z.mat || 'weiss' : a === 'flalle' ? FLIESEN[fliesenZiele()[0].fl].c : a === 'fl' ? FLIESEN[z.fl].c : z.fuge; }
document.addEventListener('input', e => { const t = e.target, box = t.closest?.('.fw'); if (!box || !misch) return; if (t.dataset.spur) { misch[t.dataset.spur] = +t.value; mischZeigen(box); farbeLive(misch.id, mischWert()); } else if (t.classList.contains('hex') && /^#?[0-9a-f]{6}$/i.test(t.value)) { Object.assign(misch, hslVon('#' + t.value.replace('#', '').toLowerCase())); mischZeigen(box); farbeLive(misch.id, mischWert()); } });
document.addEventListener('change', e => { const t = e.target; if (t.closest?.('.fw') && misch && (t.dataset.spur || t.classList.contains('hex'))) farbeFertig(misch.id, mischWert()); if (t.dataset?.ohne) { aendere(() => { const v = D.wand[t.dataset.ohne]; if (t.checked) delete v.ohne; else v.ohne = true; }, 'raum'); male(); } });
document.addEventListener('pointerdown', e => {   // Farbfeld: Helligkeit und Kraft mit einem Finger
  const f = e.target.closest?.('.feld'); if (!f || !misch) return; e.preventDefault(); f.setPointerCapture(e.pointerId); const box = f.closest('.fw'), zieh = q => { const r = f.getBoundingClientRect(), k = (v, m) => Math.max(0, Math.min(1, v / m)); Object.assign(misch, hslAus(misch.h, k(q.clientX - r.left, r.width), 1 - k(q.clientY - r.top, r.height))); mischZeigen(box); farbeLive(misch.id, mischWert()); };
  zieh(e); f.onpointermove = zieh; f.onpointerup = f.onpointercancel = () => { f.onpointermove = f.onpointerup = f.onpointercancel = null; farbeFertig(misch.id, mischWert()); };
});
function merken(v, n, id) {
  if (favoriten.some(f => f.v === v)) return meldung('Schon gespeichert, unter „Meine“');
  dialog(`<h2>Speichern</h2><p>Danach steht sie überall unter „Meine“.</p><input type="text" id="name" maxlength="40" aria-label="Name" value="${esc(n)}"><div class="zeile" style="margin-bottom:0"><button class="knopf" id="ok">Speichern</button><button class="knopf still" data-zu>Abbrechen</button></div>`);
  $('#ok').onclick = () => { favoriten.unshift({v, n: $('#name').value.trim() || n}); favSichern(); dlg.close(); if (id) fwGr[id] = 'Meine'; else flGr = 'meine'; male(); meldung('Gespeichert unter „Meine“'); };
}
function meineVerwalten() {
  const zeig = () => { dialog(`<h2>Meine Farben und Fliesen</h2>${Object.entries(fliesenbilder).map(([k, f]) => `<div class="karte2 fav"><i style="background:url(${f.u}) center/cover"></i><b>${esc(f.n)}</b><button class="knopf still" data-fbmass="${k}">Maße</button><button class="knopf weg" data-fbweg="${k}">Löschen</button></div>`).join('')}${favoriten.map((f, i) => `<div class="karte2 fav"><i style="${fliesenIst(f.v) ? `background:url(${fliesenBild(f.v).match(/src="(data:image\/jpeg[^"]+)/)?.[1] || ''}) center/cover,${FLIESEN[f.v].c}` : punkt(farbInfo(f.v, 'MAT'))}"></i><b>${esc(f.n)}</b><button class="knopf weg" data-favweg="${i}">Löschen</button></div>`).join('') || (Object.keys(fliesenbilder).length ? '' : '<p>Noch nichts gespeichert.</p>')}<div class="zeile" style="margin-bottom:0"><button class="knopf still" data-zu>Fertig</button></div>`); dlg.querySelectorAll('[data-favweg]').forEach(b => { b.onclick = () => { favoriten.splice(+b.dataset.favweg, 1); favSichern(); male(); zeig(); }; }); dlg.querySelectorAll('[data-fbmass]').forEach(b => { b.onclick = () => { const k = b.dataset.fbmass; fliesenbildMasse(fliesenbilder[k], !fliesenbilder[k].s, k); }; }); dlg.querySelectorAll('[data-fbweg]').forEach(b => { b.onclick = () => { const k = b.dataset.fbweg; if (JSON.stringify([D, [...eigene.values()].map(e => e.d)]).includes(k)) return meldung('Sie liegt noch in einem Entwurf. Nimm dort zuerst eine andere'); delete fliesenbilder[k]; delete FLIESEN[k]; favoriten = favoriten.filter(f => !f.v.startsWith(k + '~')); fliesenbilderSichern(); favSichern(); male(); zeig(); }; }); }; zeig();
}

/* ---------- Pipette: aus dem Raum oder aus einem Bild ---------- */
function farbeAufnehmen(id, pal) {
  dialog(`<h2>Farbe aufnehmen</h2><button class="knopf breit" id="ausraum">${icon('pipette')}Im Raum antippen</button><label class="knopf still breit" style="margin-top:10px">${icon('bild')}Aus einem Bild<input type="file" id="pipbild" accept="image/*" style="position:absolute;opacity:0;width:1px;height:1px"></label><button class="knopf still breit" data-zu style="margin-top:10px">Abbrechen</button>`);
  $('#ausraum').onclick = () => { dlg.close(); pipette = {id, pal}; if (klein()) { $('#app').classList.add('zu'); reiter(); } leiste(); meldung('Tippe im Raum auf die Farbe'); };
  $('#pipbild').onchange = async e => {
    const f = e.target.files[0]; if (!f) return; const u = URL.createObjectURL(f), i = new Image(); i.src = u; try { await i.decode(); } catch { return meldung('Dieses Bild lässt sich nicht öffnen'); }
    dialog('<h2>Tippe auf eine Farbe</h2><canvas class="pipbild"></canvas><div class="zeile" style="margin-bottom:0"><i class="probe"></i><button class="knopf" id="nimm" disabled>Übernehmen</button><button class="knopf still" data-zu>Abbrechen</button></div>', 1);
    const c = dlg.querySelector('canvas'), k = Math.min(1, 900 / Math.max(i.width, i.height)), g = c.getContext('2d', {willReadFrequently: true}); c.width = i.width * k; c.height = i.height * k; g.drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); let farbe;
    const nimm = q => { if (q.type === 'pointermove' && !q.buttons) return; const r = c.getBoundingClientRect(); farbe = mittel(g, (q.clientX - r.left) / r.width * c.width, (q.clientY - r.top) / r.height * c.height, 5); dlg.querySelector('.probe').style.background = farbe; $('#nimm').disabled = false; }; c.onpointerdown = c.onpointermove = nimm;
    $('#nimm').onclick = () => { dlg.close(); farbeGenommen(id, pal, farbe); };
  };
}
function mittel(g, x, y, r) { const w = g.canvas.width, h = g.canvas.height, x0 = klemm(Math.round(x) - r, 0, w - 1), y0 = klemm(Math.round(y) - r, 0, h - 1), d = g.getImageData(x0, y0, Math.min(2 * r + 1, w - x0), Math.min(2 * r + 1, h - y0)).data, s = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) s[k] += d[i + k]; return '#' + s.map(v => Math.round(v / d.length * 4).toString(16).padStart(2, '0')).join(''); }
function farbeGenommen(id, pal, c) { const alt = farbInfo(farbeLesen(id), pal), o = pal === 'METALL' ? 'm' : pal === 'MAT' && alt.holz ? 'h' : ''; farbeFertig(id, o + c); fwAuf = id; mischStart(id, o + c, pal); male(); meldung('Farbe übernommen'); }
function pipetteTreffer(t) {   // die echte Farbe der Oberfläche, ohne Licht und Schatten
  const {id, pal} = pipette, m = [t.o?.material].flat()[0]; pipette = null; leiste(); if (klein()) { $('#app').classList.remove('zu'); reiter(); } if (!m) return meldung('Da war nichts, versuch es noch einmal');
  const b = m.map?.image; let c = '#' + (m.color?.getHexString() || 'ffffff'); if (b?.getContext && t.uv) { const u = m.map.transformUv(t.uv.clone()); c = mittel(b.getContext('2d'), u.x * b.width, u.y * b.height, 6); } farbeGenommen(id, pal, c);
}

/* ---------- Eigene Fliesen aus einem Bild, z. B. Screenshot aus einem Shop ---------- */
const FB = 'badplaner-fliesen', fliesenbilder = {};   // Schlüssel: {n, w, h, s: Fuge in mm, c: Durchschnittsfarbe, u: Bild}
function fliesenbildRein(k, q) {
  if (!/^bild[a-z0-9]{4,20}$/.test(k) || !q || typeof q.u !== 'string' || q.u.length > 120000 || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(q.u) || !/^#[0-9a-f]{6}$/.test(q.c)) return; const z = (v, a, b, s) => Number.isFinite(+v) ? Math.max(a, Math.min(b, +v)) : s, f = {n: String(q.n || 'Eigene Fliese').slice(0, 40), w: z(q.w, 2, 400, 30), h: z(q.h, 2, 400, 30), s: z(q.s, 0, 20, 2), c: q.c, u: q.u}, i = new Image();
  fliesenbilder[k] = f; FLIESEN[k] = {n: f.n, g: `${komma(f.w)} × ${komma(f.h)}`, art: 'foto', tw: f.w, th: f.h, c: f.c, fg: f.s, r: .45, var: 0, e: 45, gr: 'eigen', bild: i}; i.onload = () => { Modelle.vergiss(k); if (typeof bilder !== 'undefined') for (const b of Object.keys(bilder)) if (b.startsWith('f' + k)) delete bilder[b]; if (typeof bau !== 'undefined' && bau && JSON.stringify(D).includes(k)) zeigeRaum(); }; i.src = f.u;
}
const komma = v => String(Math.round(v * 10) / 10).replace('.', ','), fliesenbilderVon = l => { const o = {}, t = JSON.stringify(l); for (const k in fliesenbilder) if (t.includes(k)) o[k] = fliesenbilder[k]; return Object.keys(o).length ? o : null; };
function fliesenbilderSichern() { try { localStorage.setItem(FB, JSON.stringify(fliesenbilder)); return true; } catch { return false; } }
function fliesenbilderRein(o) { if (!o || typeof o !== 'object') return; for (const [k, q] of Object.entries(o).slice(0, 40)) if (!fliesenbilder[k]) fliesenbildRein(k, q); fliesenbilderSichern(); }
try { fliesenbilderRein(JSON.parse(localStorage.getItem(FB))); } catch {} favRein([]);
async function fliesenUpload(datei) {
  const u = URL.createObjectURL(datei), i = new Image(); i.src = u; try { await i.decode(); } catch { return meldung('Dieses Bild lässt sich nicht öffnen'); } finally { URL.revokeObjectURL(u); }
  const c = document.createElement('canvas'), k = Math.min(1, 1400 / Math.max(i.naturalWidth, i.naturalHeight)); c.width = i.naturalWidth * k; c.height = i.naturalHeight * k; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); const E = [[.04, .04], [.96, .04], [.96, .96], [.04, .96]];
  dialog(`<h2>Fliese ausschneiden</h2><p>Zieh die vier Punkte auf die Ecken von einer Fliese.</p>${eckenBild(c.toDataURL('image/jpeg', .85))}<div class="wahl" id="fbart"><button data-a="eine" aria-pressed="true">Eine Fliese</button><button data-a="viele" aria-pressed="false">Verlegte Fläche, Fugen sind im Bild</button></div><div class="zeile fussl"><button class="knopf" id="fbw">Weiter</button><button class="knopf still" data-zu>Abbrechen</button></div>`, 1); eckenZiehen(dlg.querySelector('.tippbild'), E); let viele = false;
  $('#fbart').onclick = e => { const a = e.target.dataset.a; if (!a) return; viele = a === 'viele'; $('#fbart').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.a === a)); };
  $('#fbw').onclick = () => {
    const P = E.map(p => [p[0] * c.width, p[1] * c.height]), l = (a, b) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]), b = Math.max(8, (l(0, 1) + l(3, 2)) / 2), h = Math.max(8, (l(0, 3) + l(1, 2)) / 2), s = Math.min(1, 560 / Math.max(b, h)), t = entzerren(c, P, Math.max(8, Math.round(b * s)), Math.max(8, Math.round(h * s))); let q = .86, bildU; do { bildU = t.toDataURL('image/jpeg', q); q -= .08; } while (bildU.length > 110000 && q > .3);
    const v = h / b, lang = viele ? 120 : 60, W0 = v > 1 ? lang / v : lang, rd = x => Math.max(2, Math.round(x / 5) * 5 || 2); fliesenbildMasse({u: bildU, c: mittel(t.getContext('2d'), t.width / 2, t.height / 2, 4000), n: namenFreiF('Meine Fliese'), w: rd(W0), h: rd(W0 * v), s: viele ? 0 : 2}, viele);
  };
}
const namenFreiF = n => { const l = Object.values(fliesenbilder).map(f => f.n); let i = 2, k = n; while (l.includes(k)) k = `${n} ${i++}`; return k; };
function fliesenbildMasse(q, viele, k) {   // wie groß ist sie in echt?
  const zahlF = (id, n, v, e) => `<label class="feldz">${n}<span><input type="number" id="${id}" value="${v}" min="0" step="any" inputmode="decimal"> ${e}</span></label>`;
  dialog(`<h2>Wie groß ist ${viele ? 'der Ausschnitt' : 'die Fliese'}?</h2><p>Steht meist im Shop neben dem Bild.</p><img class="fbild" alt="Deine Fliese" src="${q.u}"><div class="feldzs">${zahlF('fbb', 'Breite', q.w, 'cm')}${zahlF('fbh', 'Höhe', q.h, 'cm')}${viele ? '' : zahlF('fbs', 'Fuge', q.s, 'mm')}</div><label class="feldz">Name<input type="text" id="name" maxlength="40" value="${esc(q.n)}"></label><p class="fuss">Das Bild bleibt auf diesem Gerät und geht nur beim Teilen mit.</p><div class="zeile fussl"><button class="knopf" id="ok">${k ? 'Speichern' : 'Verlegen'}</button><button class="knopf still" data-zu>Abbrechen</button></div>`);
  $('#ok').onclick = () => { const id = k || 'bild' + neueId(), w = parseFloat($('#fbb').value.replace(',', '.')), h = parseFloat($('#fbh').value.replace(',', '.')); if (!(w >= 2 && h >= 2)) return meldung('Bitte Breite und Höhe eintragen'); fliesenbildRein(id, {...q, w, h, s: viele ? 0 : parseFloat($('#fbs').value) || 0, n: $('#name').value.trim() || q.n}); const ok = fliesenbilderSichern(); dlg.close(); if (wandwahl === 'boden' || WAND[wandwahl] || mehrfach.length || ['alle', 'bereiche', 'decke', 'dusche'].includes(wandwahl)) fliese(id); flGr = 'meine'; flMehr = true; male(); meldung(ok ? 'Verlegt und unter „Meine“ gespeichert' : 'Verlegt. Der Speicher vom Browser ist voll, sie bleibt nur bis zum Schließen'); };
}
document.addEventListener('change', e => { if (e.target.id === 'fliesenbild') { const f = e.target.files[0]; e.target.value = ''; if (f) fliesenUpload(f); } });

/* ---------- Jeden Baustein umfärben, auch den ohne eigene Wahl ---------- */
const festMerk = {}, festWert = k => k === 'ker' ? '#fafaf8' : k === 'dkl' ? '#26282a' : k === 'bl' ? '#5c7a52' : k.slice(1);
const festPal = k => Modelle.FESTPAL(k), festListe = it => festMerk[JSON.stringify([it.t, it.o, it.w, it.h, it.d])] ??= Modelle.festeTeile(it);
function farbBlatt(it) {
  const k = def(it), l = k.c.filter(c => !(c.teil === 'Rahmen' && it.o?.Rahmen === 'Ohne' && it.t !== 'standspiegel')).map(c => ['teil:' + c.teil, c.teil, it.c?.[c.teil] ?? c.wert, c.palette]); if (it.b) l.push(['rahmen', 'Seiten und Rahmen', it.b.c, 'MAT']); else for (const f of festListe(it)) l.push(['fest:' + f, Modelle.festName(f), it.f?.[f] ?? festWert(f), festPal(f)]);
  if (!l.length) return ''; if (!l.some(q => q[0] === fwAuf) && fwAuf !== '-') fwAuf = l.length === 1 ? l[0][0] : fwAuf; return `<h3>Farben</h3>${l.length > 1 ? '<p class="fein">Oder den Teil direkt im Bild antippen.</p>' : ''}${l.map(q => farbwahl(...q)).join('')}`;
}
function bausteinTreffer(it, t) {   // welcher Baustein wurde angetippt?
  const m = [t.o?.material].flat()[0]; if (!m) return null; const k = def(it), c = k.c.find(c => { const q = Modelle.mat[c.palette](it.c?.[c.teil] ?? c.wert); return q === m || m.name === 'zw' + q.uuid; }); if (c) return 'teil:' + c.teil; if (it.b) return 'rahmen';
  const f = festListe(it).find(f => m.name === f || f === 'bl' && /^bl/.test(m.name) || it.f?.[f] && Modelle.mat[festPal(f)](it.f[f]) === m); return f ? 'fest:' + f : null;
}

/* ========== Belag der Wände: Grundfläche, Bereiche, Dusche und Radiertes ========== */
const duschen = d => d.teile.filter(i => !i.aus && def(i).k === 2 && !def(i).lose && !['glaswand', 'rinne'].includes(i.t));
/* ---------- Muster an der Ecke weiterlaufen lassen: wand.an = 'l' oder 'r' heißt, die Fugen richten sich nach der Nachbarwand ---------- */
const bisEcke = w => w.len - (w.kb ? 1.8 : 0);   // in der Innenecke verdecken sich die Fliesen je 0,9 cm
function wandVersatz(d, k, da = []) {
  const an = d.wand[k]?.an; if (!an || da.includes(k)) return 0; const ws = waende(), n = ws.length, i = ws.findIndex(w => w.k === k); if (i < 0) return 0;
  const q = ws[(i + (an === 'l' ? n - 1 : 1)) % n]; return wandVersatz(d, q.k, [...da, k]) + (an === 'l' ? bisEcke(q) : -bisEcke(ws[i]));
}
function reihenVersatz(l, k, anker) { let s = 0; const o = {}; for (const w of l) { o[w.k] = s; s += bisEcke(w); } return o[k] - (o[anker] || 0); }
function teilVersatz(d, z, k) { const l = teileVon(z, d), a = (l.find(q => q.z.ga) || l[0])?.w.k; return a ? wandVersatz(d, a) + reihenVersatz(l.map(q => q.w), k, a) : 0; }
function duschVersatz(d, k) { const D = duschen(d), l = waende().map(w => D.some(i => spanne(i, w)) ? w : null), n = l.length, i = Math.max(0, l.findIndex((w, i) => w && !l[(i + n - 1) % n])); return reihenVersatz(l.map((_, j) => l[(i + j) % n]).filter(Boolean), k); }
function anschliessen(ks, start) {   // alle Wände in ks an ihre Nachbarn in ks, von start aus
  const ws = waende(), n = ws.length, i0 = ws.findIndex(w => w.k === start), da = new Set([start]); delete D.wand[start].an; let ok = 0;
  for (let j = 1; j < n; j++) { const w = ws[(i0 + j) % n]; if (!ks.includes(w.k)) continue; if (da.has(ws[(i0 + j - 1) % n].k)) { D.wand[w.k].an = 'l'; da.add(w.k); ok++; } }
  for (let j = 1; j < n; j++) { const w = ws[(i0 - j + n) % n]; if (!ks.includes(w.k) || da.has(w.k)) continue; if (da.has(ws[(i0 - j + 1 + n) % n].k)) { D.wand[w.k].an = 'r'; da.add(w.k); ok++; } }
  return ok;
}
function eckeAn(r) {   // gewählte Wand läuft an der Nachbarwand weiter: gleiche Fliese, gleiche Höhe, durchgehende Fugen
  const v = D.wand[wandwahl], ws = waende(), n = ws.length, i = ws.findIndex(w => w.k === wandwahl), q = ws[(i + (r === 'l' ? n - 1 : 1)) % n], u = D.wand[q.k], ab = v.an === r;
  aendere(() => { if (ab) { delete v.an; return; } if (u.an === (r === 'l' ? 'r' : 'l')) delete u.an; v.an = r; if (u.fl && !u.ohne) { Object.assign(v, {fl: u.fl, fuge: u.fuge, h: u.h}); delete v.ohne; } }, 'raum');
  male(); markiere(); meldung(ab ? 'Muster beginnt wieder links in der Ecke' : u.fl || !u.zonen.length ? `Passt jetzt genau an: ${wandN(q.k)}` : 'Fugen laufen jetzt an der Ecke weiter');
}
const eckWaende = () => mehrfach.length > 1 ? mehrfach.map(q => q.k).filter(k => WAND[k]) : waende().map(w => w.k);
const eckGanz = ks => { const ws = waende(), n = ws.length; return ws.some((w, i) => ks.includes(w.k) && ks.includes(ws[(i + 1) % n].k)); };
const eckLos = ks => ks.filter(k => D.wand[k].an).length >= ks.length - 1;
function eckenAlle() {
  const ks = eckWaende(), weg = eckLos(ks), ws = waende(), n = ws.length, tuer = R.oeffnungen.find(o => o.art === 'tuer')?.wand, start = ks.length === n ? tuer || ks[0] : ws.find((w, i) => ks.includes(w.k) && !ks.includes(ws[(i + n - 1) % n].k)).k; let ok;
  aendere(() => { if (weg) for (const k of ks) delete D.wand[k].an; else for (let l = ks, s = start; l.length; s = l.find(k => { const i = ws.findIndex(w => w.k === k); return !l.includes(ws[(i + n - 1) % n].k); }) || l[0]) { ok = anschliessen(l, s); const da = new Set([s, ...l.filter(k => D.wand[k].an)]); l = l.filter(k => !da.has(k)); } }, 'raum');
  male(); markiere(); meldung(weg ? 'Muster beginnt wieder an jeder Wand neu' : 'Fugen laufen jetzt über die Ecken weiter');
}
function wandBelag(d, w) {   // alles, was auf dieser Wand liegt, von unten nach oben
  const v = d.wand[w.k], du = d.dusche?.wand; let z = v.zonen, fl = v.fl; if (du?.fl) z = [...z, ...duschen(d).map(i => spanne(i, w)).filter(Boolean).map(([a, b]) => ({id: 'dusche', x: a, w: b - a, y: 0, h: du.h || 400, fl: du.fl, fuge: du.fuge, farbe: v.farbe}))];
  if (v.ohne) { fl = ''; z = z.filter(q => !q.fl); } const px = wandVersatz(d, w.k); z = z.map(q => ({...q, px: q.g ? teilVersatz(d, q, w.k) : q.id === 'dusche' && du.an ? duschVersatz(d, w.k) : px}));
  return {...v, px, fl, zonen: z, flecken: v.ohne ? [] : (v.flecken || []).map(([x0, y0, x1, y1, f, fuge]) => ({x0, y0, x1, y1, b: {fl: f, fuge, px}}))};
}
function belagBei(v, x, y) {
  if (v.flecken) for (let i = v.flecken.length - 1; i >= 0; i--) { const f = v.flecken[i]; if (x >= f.x0 && x <= f.x1 && y >= f.y0 && y <= f.y1) return f.b.fl ? f.b : v.zonen.findLast?.(z => !z.fl && x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) || null; }
  for (let i = v.zonen.length - 1; i >= 0; i--) { const z = v.zonen[i]; if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) return z; } return v.fl && y < v.h ? v : null;
}
function deckenBelag(d, decke) {   // Bretter laufen quer zur Schräge, sonst längs durch den Raum
  const g = decke.geometry, p = g.attributes.position, uv = new Float32Array(p.count * 2), laengs = R.schraeg.an ? 'AC'.includes(R.schraeg.seite) : R.l > R.w; for (let i = 0; i < p.count; i++) { uv[2 * i] = laengs ? p.getZ(i) : p.getX(i); uv[2 * i + 1] = laengs ? p.getX(i) : p.getZ(i); } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const m = Modelle.flaeche(d.deckeb.fl, d.deckeb.fuge).clone(); m.side = THREE.DoubleSide; m.emissive = new THREE.Color('#fff'); m.emissiveMap = m.map; decke.material = m;
}
const LEERFL = {fl: '', fuge: 'hell'};
function flaechenSauber(d, aus) {   // Zusatzfelder nur, wenn es sie gibt: alte Entwürfe bleiben Zeichen für Zeichen gleich
  const fl = f => ({fl: Object.hasOwn(FLIESEN, f?.fl) ? f.fl : '', fuge: Object.hasOwn(FUGEN, f?.fuge) ? f.fuge : 'hell'});
  for (const k in aus.wand) { const w = d.wand?.[k]; if (w?.ohne === true) aus.wand[k].ohne = true; const f = (Array.isArray(w?.flecken) ? w.flecken : []).slice(0, 400).filter(f => Array.isArray(f) && f.slice(0, 4).every(Number.isFinite) && f[2] > f[0] && f[3] > f[1]).map(f => [...f.slice(0, 4).map(v => klemm(v, 0, 1200)), Object.hasOwn(FLIESEN, f[4]) ? f[4] : '', Object.hasOwn(FUGEN, f[5]) ? f[5] : 'hell']); if (f.length) aus.wand[k].flecken = f; }
  const w = fl(d.dusche?.wand), b = fl(d.dusche?.boden); if (w.fl || b.fl) aus.dusche = {wand: {...w, h: zahl(d.dusche.wand?.h, 5, 400, 400), ...(d.dusche.wand?.an && {an: 1})}, boden: b};
  const c = fl(d.deckeb); if (c.fl) aus.deckeb = c;
  for (const [k, q] of Object.entries(d.stellen && typeof d.stellen === 'object' ? d.stellen : {}).slice(0, 40)) { if (!/^o\d{1,2}:(brett|laib|rueck)$/.test(k) || !q) continue; const s = {...fl(q), mat: Object.hasOwn(MAT, q.mat) ? q.mat : ''}; if (s.fl || s.mat) (aus.stellen ||= {})[k] = s; } return aus;
}

/* ---------- Einzelne Fläche wählen ---------- */
let duschteil = 'wand', flGr = '', flMehr = false, pinsel = null;   // pinsel: {art: 'weg' | 'auf', gr: 'fliese' | 'fein' | 'breit', fl, fuge}
const STELLEN = {fenster: [['brett', 'Fensterbank'], ['laib', 'Fensterlaibung']], nische: [['brett', 'Ablage'], ['rueck', 'Wand über der Ablage'], ['laib', 'Seiten der Nische']]};
const stellenVon = k => R.oeffnungen.flatMap((o, i) => o.wand === k ? (STELLEN[o.art] || []).map(([s, n]) => ['o' + i + ':' + s, n]) : []);
const istStelle = () => zone?.includes(':'), zoneObj = () => zone && WAND[wandwahl] ? D.wand[wandwahl]?.zonen.find(z => z.id === zone) || null : null;
function stuecke(k) { const v = D.wand[k], w = waende().find(w => w.k === k); if (!w) return []; const l = [['', 'Ganze Wand']]; if (v.fl) { l.push(['u', 'Fliesen']); if (v.h < wandhoehe(w) - 1) l.push(['o', 'Wand darüber']); } v.zonen.forEach((z, i) => l.push([z.id, 'Bereich ' + (i + 1)])); return [...l, ...stellenVon(k)]; }
/* Mehrere Flächen auf einmal: am Rechner mit gedrückter Umschalttaste */
let mehrfach = []; const zusatz = e => e.pointerType === 'mouse' && (e.shiftKey || e.metaKey), jetztFl = () => ({k: wandwahl, z: zone, d: duschteil}), gleichFl = (a, b) => a.k === b.k && a.z === b.z && (a.k !== 'dusche' || a.d === b.d);
const setzFl = q => { wandwahl = q.k; zone = q.z; duschteil = q.d; };
function jede(f) { if (mehrfach.length < 2) return f(); const da = jetztFl(), l = []; mehrfach = mehrfach.map(q => { setzFl(q); l.push(f()); return {...jetztFl(), h: gleichFl(q, da)}; }); setzFl(mehrfach.find(q => q.h) || mehrfach[0]); return l.flat().filter(Boolean); }
function mehrFl(neuW) {   // eine Fläche dazunehmen oder wieder abwählen
  const alt = jetztFl(); if (!mehrfach.length && (WAND[alt.k] || ['boden', 'decke', 'dusche'].includes(alt.k))) mehrfach = [alt]; neuW(); const n = jetztFl(), i = mehrfach.findIndex(q => gleichFl(q, n)); if (i >= 0) { if (mehrfach.length > 1) mehrfach.splice(i, 1); setzFl(mehrfach.at(-1)); } else mehrfach.push(n); if (mehrfach.length < 2) mehrfach = [];
}
const stueckDa = () => !zone || !!zoneObj() || WAND[wandwahl] && stuecke(wandwahl).some(q => q[0] === zone);
const flaechenziel = () => wandwahl === 'dusche' ? D.dusche?.[duschteil] || LEERFL : wandwahl === 'decke' ? D.deckeb || LEERFL : istStelle() ? D.stellen?.[zone] || {...LEERFL, mat: ''} : zone === 'o' ? {...LEERFL, farbe: D.wand[wandwahl].farbe} : zoneObj() || wandwahl === 'bereiche' && alleZonen()[0] || (wandwahl === 'boden' ? D.boden : D.wand[WAND[wandwahl] ? wandwahl : waende()[0].k]);
const ziele = () => jede(ziel);
const vieleFl = () => mehrfach.length > 1 || ['alle', 'bereiche'].includes(wandwahl);
function fliesenZiele() {   // jede geflieste Stelle der Auswahl, bei ganzen Wänden auch Bereiche, Aufgetragenes, Laibungen und Dusche
  if (!vieleFl()) return ziele(); const l = new Set(), stueck = z => { if (z?.fl) l.add(z); }, fleck = f => ({get fl() { return f[4]; }, set fl(v) { f[4] = v; }});
  const wand = k => { const v = D.wand[k]; stueck(v); v.zonen.forEach(stueck); for (const f of v.flecken || []) if (f[4]) l.add(fleck(f)); for (const [n, q] of Object.entries(D.stellen || {})) if (R.oeffnungen[+n.slice(1).split(':')[0]]?.wand === k) stueck(q); };
  const eins = q => { if (q.k === 'alle') { waende().forEach(w => wand(w.k)); stueck(D.dusche?.wand); } else if (q.k === 'bereiche') alleZonen().forEach(stueck); else if (WAND[q.k] && !q.z) wand(q.k); else { const da = jetztFl(); setzFl(q); if (stueckDa()) ziel().forEach(stueck); setzFl(da); } };
  (mehrfach.length > 1 ? mehrfach : [jetztFl()]).forEach(eins); return [...l];
}
const alleFarbe = () => { const l = vieleFl() ? fliesenZiele() : []; return l.length ? farbwahl('flalle', 'Farbe aller Fliesen', FLIESEN[l[0].fl].c, 'WAND') : ''; };
/* ---------- Bereiche um die Ecke: Teile an mehreren Wänden mit gleichem z.g, von Ecke zu Ecke verbunden ---------- */
function teileVon(z, d = D) {   // alle Teile von links nach rechts, bei einem normalen Bereich nur er selbst
  const ws = waende(); if (!z) return []; if (!z.g) { const w = ws.find(w => d.wand[w.k].zonen.includes(z)); return w ? [{w, z}] : []; }
  const l = ws.map(w => ({w, z: d.wand[w.k].zonen.find(q => q.g === z.g)})), n = l.length, i = Math.max(0, l.findIndex((q, i) => q.z && !l[(i + n - 1) % n].z)); return l.map((_, j) => l[(i + j) % n]).filter(q => q.z);
}
function zoneRaus(z) { for (const q of teileVon(z)) { const v = D.wand[q.w.k]; v.zonen = v.zonen.filter(p => p !== q.z); } }
function eckKette(z, w) {   // Wände als ein langer Streifen: 0 ist die linke Ecke der Wand w, rechts und links geht es an den Nachbarwänden weiter
  const ws = waende(), n = ws.length, i0 = ws.findIndex(q => q.k === w.k), K = [{w: ws[i0], off: 0}], teile = teileVon(z), p = teile.findIndex(q => q.w.k === w.k), da = new Set(teile.map(q => q.w.k)), basis = {}, frei = k => da.has(k) || D.wand[k].zonen.length < 12;
  let off = ws[i0].len; for (let j = 1; j < n; j++) { const q = ws[(i0 + j) % n]; if (!frei(q.k)) break; K.push({w: q, off}); off += q.len; }
  let lo = 0; for (let j = 1; j < n; j++) { const q = ws[(i0 - j + n) % n]; if (!frei(q.k)) break; lo -= q.len; K.unshift({w: q, off: lo}); }
  for (const q of ws) { const v = D.wand[q.k], m = teile.find(t => t.w.k === q.k)?.z; basis[q.k] = {fl: v.fl, ohne: v.ohne, zonen: v.zonen.filter(t => t !== m), pos: m ? v.zonen.indexOf(m) : v.zonen.length, id: m ? m.id : zonenId(v), alt: !!m}; }
  const c = {K, lo, hi: off, basis, g: z?.g, anker: teile.find(q => q.z.ga)?.w.k || w.k, muster: z ? {fl: z.fl, fuge: z.fuge, farbe: z.farbe} : {...letzteFliese(), farbe: D.wand[w.k].farbe}, basisWand: w.k, l: {x: [], y: []}};
  for (const q of K) { const l = fangLinien(q.w, z); c.l.x.push(...l.x.map(x => x + q.off)); c.l.y.push(...l.y); }
  if (z) { let a = z.x, b = Math.min(z.x + z.w, w.len), o = 0; for (let j = p + 1; j < teile.length; j++) { o += teile[j - 1].w.len; b = o + Math.min(teile[j].z.x + teile[j].z.w, teile[j].w.len); } o = 0; for (let j = p - 1; j >= 0; j--) { o -= teile[j].w.len; a = o + teile[j].z.x; } c.a = a; c.b = b; }
  return c;
}
function verteile(c, a, b, y, h) {   // den Streifen von a bis b auf die Wände legen
  const s = []; for (const {w, off} of c.K) { const x0 = Math.max(a, off), x1 = Math.min(b, off + w.len); if (x1 - x0 > .5 && !s.some(q => q.w === w)) s.push({w, x: x0 - off, b: x1 - x0}); }
  const gut = s.length > 1 ? s.filter(q => q.b >= Math.min(KANTE, q.w.len)) : s; if (!gut.length) return;
  const g = gut.length > 1 ? c.g ||= (() => { const da = new Set(Object.values(D.wand).flatMap(v => v.zonen.map(z => z.g))); let i = 0; while (da.has('g' + i)) i++; return 'g' + i; })() : null;
  for (const [k, q] of Object.entries(c.basis)) { const v = D.wand[k], t = gut.find(t => t.w.k === k), leer = t && q.ohne && !q.alt; v.fl = leer ? '' : q.fl; if (q.ohne && !leer) v.ohne = q.ohne; else delete v.ohne; v.zonen = leer ? q.zonen.filter(z => !z.fl) : [...q.zonen]; if (t) v.zonen.splice(leer ? v.zonen.length : q.pos, 0, {id: q.id, ...c.muster, x: t.x, w: t.b, y, h, ...(g && {g, ...(k === (gut.some(q => q.w.k === c.anker) ? c.anker : gut[0].w.k) && {ga: 1})})}); }
  const t = gut.find(t => t.w.k === c.basisWand) || gut[0]; wandwahl = t.w.k; zone = c.basis[t.w.k].id; c.da = 1;
}
function umEcke() {   // Punkt unter dem Finger auf dem langen Streifen, auch auf der Nachbarwand
  const u = wandUnter(), l = u ? zug.c.K.filter(q => q.w.k === u.w.k) : []; let q, p;
  if (l.length) { p = u.p; q = l.reduce((a, b) => Math.abs(b.off + p.t - zug.s) < Math.abs(a.off + p.t - zug.s) ? b : a); }
  else { q = zug.c.K.find(q => q === zug.auf) || zug.c.K.find(q => !q.off); p = punktAuf(q.w); if (!p) return null; }
  zug.auf = q; zug.s = q.off + klemm(p.t, 0, q.w.len); return {s: zug.s, y: p.y, w: q.w};
}
function zonenGlatt(c, neuer) {
  const z = zoneObj(), l = teileVon(z), eins = l.length < 2; for (const q of l) { const {y, h} = q.z; glattziehen(q.w, q.z); if (!eins && q.z !== z) Object.assign(q.z, {y, h}); }
  for (const q of l) { q.z.y = z.y; q.z.h = z.h; if (neuer || !c.basis[q.w.k].alt) fleckRein(D.wand[q.w.k], [q.z.x, z.y, q.z.x + q.z.w, z.y + z.h], null); }
}
function zoneWeiter(r) {   // eine Wand weiter nach links (-1) oder rechts (1), oder rundum (0)
  const z = zoneObj(); if (!z) return; const c = eckKette(z, waende().find(w => w.k === wandwahl)); let {a, b} = c;
  if (!r) { b = c.hi; a = 0; } else if (r > 0) { const q = c.K.find(q => q.off + q.w.len > b + .5); if (q) b = q.off + q.w.len; } else { const q = c.K.findLast(q => q.off < a - .5); if (q) a = q.off; }
  aendere(() => { verteile(c, a, b, z.y, z.h); zonenGlatt(c); }, 'raum'); male(); leiste(); markiere();
}
function ziel() {
  if (wandwahl === 'dusche') { D.dusche ||= {wand: {...LEERFL, h: 400}, boden: {...LEERFL}}; return [D.dusche[duschteil]]; } if (wandwahl === 'decke') return [D.deckeb ||= {...LEERFL}]; if (istStelle()) return [(D.stellen ||= {})[zone] ||= {...LEERFL, mat: ''}];
  return zoneObj() ? teileVon(zoneObj()).map(q => q.z) : wandwahl === 'bereiche' ? alleZonen() : wandwahl === 'boden' ? [D.boden] : wandwahl === 'alle' ? Object.values(D.wand) : [D.wand[wandwahl]];
}
function flaecheAntippen(t, dazu) { if (dazu) return mehrFl(() => stueckBei(t)); mehrfach = []; stueckBei(t); }
function stueckBei(t) {   // genau das Stück unter dem Finger
  if (!t.wand) { wandwahl = 'boden'; zone = null; return; } wandwahl = t.wand; const w = waende().find(w => w.k === t.wand), v = D.wand[w.k]; if (t.stelle) { zone = t.stelle; return; }
  const x = (t.p.x - w.a[0]) * w.dx + (t.p.z - w.a[1]) * w.dz, b = belagBei(wandBelag(D, w), x, t.p.y); if (b?.id === 'dusche') { wandwahl = 'dusche'; duschteil = 'wand'; zone = null; return; } zone = belagBei({zonen: v.zonen}, x, t.p.y)?.id || (v.fl ? t.p.y < v.h ? 'u' : 'o' : null);
}
function fliese(id) {
  aendere(() => { jede(() => {
    if (zone === 'o' && id) { const v = D.wand[wandwahl], w = waende().find(w => w.k === wandwahl), n = {id: zonenId(v), ...letzteFliese(), fl: id, x: 0, w: w.len, y: v.h, h: 400 - v.h, farbe: v.farbe}; if (v.zonen.length < 12) { v.zonen.unshift(n); zone = n.id; } return; }
    for (const z of ziel()) { if (id && z.zonen && !z.h) z.h = 120; z.fl = id; if (id) delete z.ohne; if (istStelle()) z.mat = ''; }
    if (!id && zone === 'u') zone = null;
  }); }, 'raum'); leiste(); markiere();
}
function fliesenWeg() {   // die gewählte Fläche ganz entfernen
  const viele = mehrfach.length > 1; if (zoneObj() && !viele) return TUN.zoneweg();
  aendere(() => { jede(() => { const z = zoneObj(); if (z) return zoneRaus(z);
    if (wandwahl === 'dusche') delete D.dusche; else if (wandwahl === 'decke') delete D.deckeb; else if (istStelle()) { if (D.stellen) delete D.stellen[zone]; } else if (wandwahl === 'boden') D.boden.fl = '';
    else if (zone === 'u') D.wand[wandwahl].fl = ''; else for (const v of ziel()) { if (v.zonen) { v.fl = ''; v.zonen = v.zonen.filter(q => !q.fl); delete v.flecken; delete v.ohne; } else v.fl = ''; }
  }); }, 'raum'); mehrfach = []; if (!istStelle()) zone = null; leiste(); male(); markiere(); meldung('Fliesen entfernt. Oben rechts rückgängig machen');
}

/* ---------- Einstellung einer Fläche auf andere übernehmen ---------- */
let uebertrag = null;   // {fl, fuge, farbe, h, von, da: schon übernommen}
const flName = q => q.k === 'boden' ? 'Boden' : q.k === 'decke' ? 'Decke' : q.k === 'dusche' ? q.d === 'boden' ? 'Boden der Dusche' : 'Wände der Dusche' : q.z && q.z !== 'u' && q.z !== 'o' ? `${stuecke(q.k).find(s => s[0] === q.z)?.[1] || 'Bereich'}, ${wandN(q.k)}` : wandN(q.k);
const ganzFl = q => ({...q, z: q.z === 'u' || q.z === 'o' ? null : q.z || null}), imFl = (q, f) => { const da = jetztFl(); setzFl(q); const e = f(); setzFl(da); return e; };
function uebertragStart() {
  const von = ganzFl(jetztFl()), z = flaechenziel(), stelle = istStelle(), frei = z.fl ? '' : stelle ? z.mat : z.farbe; uebertrag = {fl: z.fl || '', fuge: z.fuge || 'hell', farbe: wandwahl === 'decke' ? D.decke : stelle ? z.mat || D.wand[wandwahl].farbe : z.farbe || frei || '', h: WAND[wandwahl] && !zoneObj() && !stelle ? z.h : 0, von, da: []};
  if (klein()) { $('#app').classList.add('zu'); reiter(); } male(); leiste(); $('#blatt').scrollTop = 0;
}
function uebertragAus() { if (!uebertrag) return; uebertrag = null; male(); leiste(); markiere(); }
function uebernehmen(l) {
  const u = uebertrag; l = l.map(ganzFl).filter(q => !gleichFl(q, u.von)); if (!l.length) return meldung('Das ist die Fläche selbst. Tippe eine andere an'); if (!u.fl && l.every(q => q.k === 'boden' || q.k === 'dusche')) return meldung('Ohne Fliese geht das nur an Wand und Decke');
  aendere(() => { for (const q of l) imFl(q, () => {
    if (q.k === 'decke' && !u.fl) { delete D.deckeb; D.decke = u.farbe; return; } if ((q.k === 'boden' || q.k === 'dusche') && !u.fl) return;
    for (const z of ziel()) { z.fl = u.fl; if (u.fl) { z.fuge = u.fuge; delete z.ohne; } if (z.zonen) z.h = u.fl ? u.h || 400 : 0; if (istStelle()) z.mat = !u.fl && Object.hasOwn(MAT, u.farbe) ? u.farbe : ''; else if (u.farbe && 'farbe' in z) z.farbe = u.farbe; }
  }); if (u.fl && WAND[u.von.k] && !u.von.z) { const ks = l.filter(q => WAND[q.k] && !q.z).map(q => q.k); if (ks.length) { const an = D.wand[u.von.k].an, i = waende().findIndex(w => w.k === u.von.k), nb = an && waende().at((i + (an === 'l' ? -1 : 1)) % waende().length).k; anschliessen([u.von.k, ...ks], u.von.k); if (an && !ks.includes(nb)) D.wand[u.von.k].an = an; } } }, 'raum'); for (const q of l) if (!u.da.some(p => gleichFl(p, q))) u.da.push(q); male(); leiste(); markiere(); meldung(l.length > 1 ? 'Übernommen für alle Wände' : 'Übernommen: ' + flName(l[0]));
}
function uebertragTreffer(t) { if (!t.wand && !t.boden) return meldung('Tippe eine Wand oder den Boden an'); const da = jetztFl(); stueckBei(t); const q = jetztFl(); setzFl(da); uebernehmen([q]); }
const uebertragZiele = () => [{k: 'boden', z: null, d: 'wand'}, ...waende().flatMap(w => [{k: w.k, z: null, d: 'wand'}, ...stuecke(w.k).filter(s => s[0] && s[0] !== 'u' && s[0] !== 'o').map(s => ({k: w.k, z: s[0], d: 'wand'}))]), ...(duschen(D).length ? [{k: 'dusche', z: null, d: 'wand'}, {k: 'dusche', z: null, d: 'boden'}] : []), {k: 'decke', z: null, d: 'wand'}].filter(q => !gleichFl(q, uebertrag.von));
const uebertragBlatt = () => `<h2>Übernehmen</h2><p>Von: <b>${esc(flName(uebertrag.von))}</b>. Tippe im Bild oder hier an, was genauso aussehen soll.</p><div class="wahl"><button data-ueber="wand">Alle Wände</button>${uebertragZiele().map((q, i) => `<button data-ueber="${i}" aria-pressed="${uebertrag.da.some(p => gleichFl(p, q))}">${esc(flName(q))}</button>`).join('')}</div><div class="zeile"><button class="knopf" data-tun="ueberaus">Fertig</button></div>`;

/* ---------- Blatt „Flächen“ ---------- */
function fliesenTeil(z, was) {   // Auswahl und Regler für die Fliese einer Fläche
  const meine = [...Object.entries(fliesenbilder).map(([v, q]) => ({v, n: q.n})), ...favoriten.filter(f => fliesenIst(f.v))], f = z.fl && FLIESEN[z.fl], basis = f && (f.basis || z.fl), G = [...(meine.length ? [['meine', 'Meine']] : []), ...FLIESENGRUPPEN]; let g = flGr || (f ? fliesenGruppe(f) : was === 'Decke' ? 'holz' : 'stein'); if (!G.some(q => q[0] === g)) g = 'stein';
  const l = g === 'meine' ? meine.map(q => [q.v, {...FLIESEN[q.v], n: q.n}]) : Object.entries(FLIESEN).filter(([, q]) => fliesenGruppe(q) === g && q.gr !== 'eigen'); const ausBild = f && f.art === 'foto'; let h = '';
  if (f) {
    const q = fliesenWerte(z.fl), putz = f.leg === 'fugenlos', holz = ['diele', 'fisch'].includes(f.art), fest = putz || ['mosaik', 'terrazzo'].includes(f.art) && false;
    h += `<div class="karte2 flkarte">${fliesenBild(z.fl)}<span><b>${esc(f.n)}</b><small>${f.g}${putz ? '' : ' cm'}</small></span><button class="knopf ${flMehr ? '' : 'still'}" data-flmehr aria-expanded="${flMehr}">Anpassen</button></div>${ausBild ? `<div class="hinw"><span>${f.basis ? '<b>Weicht vom Original ab.</b> So gibt es die Fliese im Shop nicht.' : '<b>Original</b>, wie auf deinem Bild.'}</span>${f.basis ? '<button class="knopf" data-flneu>Zurück zum Original</button>' : ''}</div>` : ''}`;
    h += `<div class="karte2">${regler('F.g', 'Glanz', q.g, 0, 200, 'Prozent')}<div class="wahl">${[[5, 'Matt'], [55, 'Seidig'], [92, 'Glänzend'], [200, 'Hochglanz']].map(([v, n], i, l) => `<button data-glanz="${v}" aria-pressed="${l.reduce((a, b) => Math.abs(b[0] - q.g) < Math.abs(a[0] - q.g) ? b : a)[0] === v}">${n}</button>`).join('')}</div></div>`;
    if (flMehr) h += `<div class="flregler">${vieleFl() ? '' : farbwahl('fl', 'Farbe und Helligkeit', f.c, 'WAND')}${regler('F.u', 'Struktur', q.u, 0, 300, 'Prozent')}${regler('F.m', holz ? 'Maserung' : 'Musterung', q.m, 0, 250, 'Prozent')}${putz ? '' : regler('F.z', 'Farbspiel von Fliese zu Fliese', q.z, 0, 60, 'Prozent') + regler('F.w', 'Breite der Fliese', q.w, 2, 240) + regler('F.h', 'Höhe der Fliese', q.h, 2, 240) + `<h3>Verlegung</h3><div class="wahl">${VERLEGUNG.filter(([k]) => f.art !== 'schach' || 'ok'.includes(k)).map(([k, n]) => `<button data-lege="${k}" aria-pressed="${k === q.v}">${n}</button>`).join('')}</div><div style="margin-top:12px">${regler('F.s', 'Breite der Fuge in mm', q.s, 0, 20, 'mm')}</div>${farbwahl('fuge', 'Farbe der Fuge', z.fuge, 'FUGE')}`}<div class="zeile"><button class="knopf" data-flmerk>Fliese speichern</button>${f.basis && !ausBild ? '<button class="knopf still" data-flneu>Zurücksetzen</button>' : ''}</div></div>`;
  }
  if (mehrfach.length < 2 && (f || WAND[wandwahl]) && !['alle', 'bereiche'].includes(wandwahl)) h += `<button class="knopf still breit" style="margin-top:12px" data-tun="ueberan">${icon('doppelt')}Auf andere Flächen übernehmen</button>`;
  return h + `<label class="knopf still breit" style="margin-top:12px">${icon('bild')}Eigene Fliese hochladen<input type="file" id="fliesenbild" accept="image/*" style="position:absolute;opacity:0;width:1px;height:1px"></label><div class="reihe fein" style="margin-top:12px">${G.map(([k, n]) => `<button data-flgr="${k}" aria-pressed="${k === g}">${n}</button>`).join('')}</div><div class="gitter"><button class="karte" data-fliese="" aria-pressed="${!z.fl}"><img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="><span>${was === 'Boden' ? 'Roher Boden' : ['Dusche', 'Stelle'].includes(was) ? 'Wie die Wand' : 'Keine, nur Farbe'}</span></button>${l.map(([k, q]) => `<button class="karte" data-fliese="${k}" aria-pressed="${k === (g === 'meine' ? z.fl : basis)}">${fliesenBild(k)}<span>${esc(q.n)}<small>${q.g}${/\d/.test(q.g) && !/cm|Formate/.test(q.g) ? ' cm' : ''}</small></span></button>`).join('')}</div>${g === 'meine' ? '<div class="zeile"><button class="knopf still" data-tun="meine">Gespeichertes verwalten</button></div>' : ''}`;
}
const eckKnopf = () => { const ks = eckWaende(); return ks.length > 1 && eckGanz(ks) && ks.some(k => D.wand[k].fl || D.wand[k].zonen.some(q => q.fl)) ? `<label class="schalter karte2"><b>Muster über die Ecken weiterführen</b><input type="checkbox" data-ecken ${eckLos(ks) ? 'checked' : ''}></label>` : ''; };
function flaechenBlatt() {
  if (uebertrag) return uebertragBlatt();
  const ws = waende(), nz = alleZonen().length, B = wandwahl === 'boden', decke = wandwahl === 'decke', nass = wandwahl === 'dusche', eine = !!WAND[wandwahl];
  if (mehrfach.length > 1 && !mehrfach.every(q => !WAND[q.k] || ws.some(w => w.k === q.k))) mehrfach = [];
  if (eine && !ws.some(w => w.k === wandwahl) || wandwahl === 'bereiche' && !nz || nass && !duschen(D).length) { wandwahl = 'alle'; zone = null; } if (!stueckDa()) zone = null; const z = flaechenziel(), Z = zoneObj(), S = istStelle(), alle = wandwahl === 'alle';
  if (mehrfach.length > 1) return `<h2>${mehrfach.length} Flächen</h2><p>Was du hier wählst, gilt für alle zusammen. Mit ⇧ nimmst du weitere dazu oder wieder weg.</p><div class="zeile"><button class="knopf still" data-tun="einzeln">Auswahl aufheben</button><button class="knopf weg" data-tun="flweg">Fliesen entfernen</button></div>${alleFarbe()}${eckKnopf()}${mehrfach.every(q => q.k === 'boden' || q.k === 'dusche' || q.k === 'decke' && z.fl) ? '' : farbwahl('wand', 'Farbe', z.farbe || z.mat || '#f7f5f0', 'WAND')}<h3>Fliesen</h3>${fliesenTeil(z, 'Wand')}`;
  let h = `<h2>Flächen</h2><p>Tippe im Bild auf die Fläche, die du ändern willst.${matchMedia('(pointer:fine)').matches ? ' Mit gedrückter ⇧-Taste wählst du mehrere.' : ''}</p><div class="reihe">${[['boden', 'Boden'], ['alle', 'Alle Wände'], ...(duschen(D).length ? [['dusche', 'Dusche']] : []), ...ws.map(w => [w.k, wandN(w.k)]), ...(nz > 1 ? [['bereiche', `Alle ${nz} Bereiche`]] : []), ['decke', 'Decke']].map(([k, n]) => `<button data-ziel="${k}" aria-pressed="${k === wandwahl}">${n}</button>`).join('')}</div>`;
  if (B) return h + '<h3>Bodenbelag</h3>' + fliesenTeil(z, 'Boden') + (z.fl ? '<div class="zeile"><button class="knopf weg" data-tun="flweg">Belag entfernen</button></div>' : '');
  if (decke) return h + (z.fl ? '' : farbwahl('wand', 'Farbe der Decke', D.decke, 'WAND')) + '<h3>Holz oder anderer Belag</h3>' + fliesenTeil(z, 'Decke');
  if (nass) return h + `<div class="wahl"><button data-duschteil="wand" aria-pressed="${duschteil === 'wand'}">Wände der Dusche</button><button data-duschteil="boden" aria-pressed="${duschteil === 'boden'}">Boden der Dusche</button></div>${duschteil === 'wand' && z.fl ? `<label class="schalter karte2" style="margin-top:12px"><b>Muster über die Ecken weiterführen</b><input type="checkbox" data-eckendusche ${D.dusche?.wand.an ? 'checked' : ''}></label>` : ''}<p class="fein" style="margin-top:10px">Gilt nur in der Dusche und wandert mit, wenn du sie verschiebst.</p>${duschteil === 'wand' && z.fl ? regler('dh', 'Fliesenhöhe', Math.min(z.h || 400, R.h), 10, R.h) : ''}${fliesenTeil(z, 'Dusche')}${D.dusche ? '<div class="zeile"><button class="knopf weg" data-tun="flweg">Dusche wieder wie der Rest</button></div>' : ''}`;
  if (eine) h += `<div class="wahl stuecke">${stuecke(wandwahl).map(([k, n]) => `<button data-stueck="${k}" aria-pressed="${k === (zone || '')}">${n}</button>`).join('')}</div>`;
  if (S) { const n = stellenVon(wandwahl).find(q => q[0] === zone)[1]; return h + `<h3>${n}</h3>${farbwahl('stelle', 'Farbe, Holz oder Stein', z.mat || (zone.endsWith('brett') ? 'weiss' : D.wand[wandwahl].farbe), 'MAT', 1)}<h3>Oder Fliesen</h3>${fliesenTeil(z, 'Stelle')}${D.stellen?.[zone] ? '<div class="zeile"><button class="knopf weg" data-tun="flweg">Wieder wie die Wand</button></div>' : ''}`; }
  if (!eine) h += alleFarbe();
  h += `<div class="werkzeug"><button data-tun="malen">${icon('malen')}Bereich aufziehen</button><button data-tun="radierer">${icon('radierer')}Fliesen radieren</button><button data-tun="auftragen">${icon('pinsel')}Fliesen auftragen</button></div>`;
  if (alle) h += `<h3>Schnellwahl</h3><div class="wahl">${Object.entries(SCHNELL).map(([k, n]) => `<button data-schnell="${k}">${n}</button>`).join('')}</div>`;
  if (alle && ws.some(w => D.wand[w.k].fl || D.wand[w.k].zonen.some(q => q.fl))) h += `<h3>Fliesen an oder aus</h3><div class="karte2">${ws.filter(w => D.wand[w.k].fl || D.wand[w.k].zonen.some(q => q.fl)).map(w => `<label class="schalter">${wandN(w.k)}<input type="checkbox" data-ohne="${w.k}" ${D.wand[w.k].ohne ? '' : 'checked'}></label>`).join('')}</div>`;
  if (eine && !zone && (z.fl || z.zonen.some(q => q.fl))) h += `<label class="schalter karte2"><b>Fliesen an dieser Wand</b><input type="checkbox" data-ohne="${wandwahl}" ${z.ohne ? '' : 'checked'}></label>`;
  if (eine && !zone) h += `<h3>Muster an der Ecke weiterführen</h3><div class="wahl"><button data-ecke="l" aria-pressed="${z.an === 'l'}">← Wie linke Wand</button><button data-ecke="r" aria-pressed="${z.an === 'r'}">Wie rechte Wand →</button></div>`;
  if (alle) h += eckKnopf();
  if (Z) { const w = ws.find(w => w.k === wandwahl), H = wandhoehe(w), ET = teileVon(Z), EB = ET.reduce((s, q) => s + Math.min(q.z.w, q.w.len - q.z.x), 0); h += `<h3>Um die Ecke weiter</h3><div class="wahl"><button data-tun="zonelinks">← Links</button><button data-tun="zonerechts">Rechts →</button><button data-tun="zonerund">Rundum</button></div><details class="karte2" ${maßeAuf ? 'open' : ''} data-masse><summary>Größe: ${rund(EB)} × ${rund(Math.min(Z.h, H - Z.y))} cm</summary>${ET.length > 1 ? [ET[0], ET.at(-1)].map(q => regler('zu.' + q.w.k, 'Breite ' + wandN(q.w.k), Math.min(q.z.w, q.w.len - q.z.x), 5, q.w.len)).join('') : regler('zw', 'Breite', Math.min(Z.w, w.len - Z.x), 5, w.len)}${regler('zh', 'Höhe', Math.min(Z.h, H - Z.y), 5, H)}${ET.length > 1 ? '' : regler('zx', 'Abstand links', Z.x, 0, w.len - 5)}${regler('zy', 'Beginnt über dem Boden', Z.y, 0, H - 5)}<div class="zeile"><button class="knopf still" data-tun="zonebreit">Ganze Breite</button><button class="knopf still" data-tun="zonehoch">Boden bis Decke</button></div></details>`; }
  if (!Z && zone !== 'o' && wandwahl !== 'bereiche' && z.fl) h += regler('fh', 'Fliesenhöhe', Math.min(z.h, R.h), 10, R.h);
  if (!(Z && Z.fl) && zone !== 'u' && wandwahl !== 'bereiche') h += farbwahl('wand', Z ? 'Farbe im Bereich' : 'Wandfarbe', z.farbe, 'WAND');
  h += `<h3>Fliesen</h3>${fliesenTeil(z, 'Wand')}`; if (z.fl || Z || z.zonen?.some(q => q.fl) || z.flecken) h += `<div class="zeile"><button class="knopf weg" data-tun="flweg">${Z ? 'Bereich entfernen' : alle ? 'Alle Fliesen entfernen' : 'Fliesen entfernen'}</button></div>`; return h;
}

/* ---------- Gewählte Fläche im Bild: dicker Rahmen und Griffe ---------- */
const rahmenM = new THREE.MeshBasicMaterial({color: '#1c7f9e', depthTest: false, transparent: true, opacity: .95}), hauchM = new THREE.MeshBasicMaterial({color: '#1c7f9e', depthTest: false, transparent: true, opacity: .2, side: THREE.DoubleSide, depthWrite: false}); let hauchUhr;
let teilMalt = 0, enden = [1, 1];
function zeichneZone() { const eck = tab === 'flaechen' && !gewaehlt && mehrfach.length < 2 && zoneObj()?.g ? teileVon(zoneObj()) : []; if (eck.length > 1) { const da = [wandwahl, zone]; griffe.length = 0; teilMalt = 1; eck.forEach((q, i) => { wandwahl = q.w.k; zone = q.z.id; enden = [!i, i === eck.length - 1]; rahmenUm(); }); [wandwahl, zone] = da; enden = [1, 1]; teilMalt = 0; return hauchWeg(); }
  griffe.length = 0; mehrfach.length > 1 ? (() => { const da = jetztFl(); for (const q of mehrfach) { setzFl(q); rahmenUm(); } setzFl(da); griffe.length = 0; auswahl.traverse(o => { if (o.userData.griff) o.visible = false; }); })() : rahmenUm(); }
function rahmenUm() {
  const k = wandwahl === 'dusche' ? null : wandwahl; if (tab !== 'flaechen' || gewaehlt || !bau) return; const T = THREE, G = new T.Group();
  const kante = (a, b, r = .8) => { const v = b.clone().sub(a), l = v.length(); if (l < .5) return; const m = new T.Mesh(new T.CylinderGeometry(r, r, l, 6), rahmenM); m.position.copy(a).addScaledVector(v, .5); m.quaternion.setFromUnitVectors(HOCH, v.normalize()); m.renderOrder = 9; G.add(m); }, ring = l => l.forEach((p, i) => kante(p, l[(i + 1) % l.length]));
  const fuell = l => { if (mehrfach.length > 1) return; /* bei mehreren Flächen nur Umrisse, sonst verfälscht das Blau die Farben */ const g = new T.BufferGeometry().setFromPoints(l), ix = []; for (let i = 1; i < l.length - 1; i++) ix.push(0, i, i + 1); g.setIndex(ix); const m = new T.Mesh(g, hauchM); m.renderOrder = 8; m.userData.hauch = 1; G.add(m); };
  if (wandwahl === 'dusche') { for (const it of duschen(D)) for (const w of bau.W) { const s = spanne(it, w); if (!s) continue; const P = (x, y) => new T.Vector3(w.a[0] + w.dx * x + w.nx * 1.8, y, w.a[1] + w.dz * x + w.nz * 1.8), o = x => Math.min(duschteil === 'boden' ? 4 : D.dusche?.wand.h || 400, deckeBei(w.a[0] + w.dx * x, w.a[1] + w.dz * x)); const l = [P(s[0], 1), P(s[1], 1), P(s[1], o(s[1])), P(s[0], o(s[0]))]; const g0 = G.children.length; ring(l); fuell(l); G.children.slice(g0).forEach(c => { c.userData.wand = w.k; }); } auswahl.add(G); return hauchWeg(); }
  const w = bau.W.find(w => w.k === k); if (!w) { if (k === 'boden' || k === 'decke' && mehrfach.length > 1) { ring(waende().map(q => new T.Vector3(q.a[0], k === 'boden' ? 1 : deckeBei(...q.a) - 1, q.a[1]))); auswahl.add(G); } return; } G.userData.wand = w.k; const v = D.wand[w.k], z = zoneObj(), H = x => deckeBei(w.a[0] + w.dx * x, w.a[1] + w.dz * x), P = (x, y, n = 1.6) => new T.Vector3(w.a[0] + w.dx * x + w.nx * n, y, w.a[1] + w.dz * x + w.nz * n);
  if (istStelle()) { const [o, was] = [R.oeffnungen[+zone.slice(1).split(':')[0]], zone.split(':')[1]]; if (!o) return; const x1 = Math.min(o.x + o.w, w.len), t = -(o.art === 'nische' ? o.d : o.tief ?? 16), oben = Math.min(o.y + o.h, H(o.x) - 1); if (was === 'brett') { const l = [P(o.x, o.y + 1, 1), P(x1, o.y + 1, 1), P(x1, o.y + 1, t), P(o.x, o.y + 1, t)]; ring(l); fuell(l); } else if (was === 'rueck') { const l = [P(o.x, o.y, t + 1.5), P(x1, o.y, t + 1.5), P(x1, oben, t + 1.5), P(o.x, oben, t + 1.5)]; ring(l); fuell(l); } else for (const x of [o.x, x1]) { const l = [P(x, o.y, 1), P(x, o.y, t), P(x, oben, t), P(x, oben, 1)]; ring(l); fuell(l); } auswahl.add(G); return hauchWeg(); }
  const u0 = z ? z.y : zone === 'o' ? v.h : 0, a = z ? z.x : 0, b = z ? Math.min(z.x + z.w, w.len) : w.len, o = x => z ? Math.min(z.y + z.h, H(x)) : zone === 'u' ? Math.min(v.h, H(x)) : H(x); if (b <= a) return;
  const e = [P(a, u0), P(b, u0), P(b, o(b)), P(a, o(a))], r = [e[0], e[1], e[2], ...wandKnicke(w).filter(t => t > a && t < b).reverse().map(t => P(t, o(t))), e[3]]; ring(r); fuell(r); auswahl.add(G); hauchWeg(); if (!z && zone !== 'u') return;
  const m = (a + b) / 2; for (const [sx, sy, p] of [[-1, -1, e[0]], [1, -1, e[1]], [1, 1, e[2]], [-1, 1, e[3]], [0, -1, P(m, u0)], [0, 1, P(m, o(m))], [-1, 0, P(a, (u0 + o(a)) / 2)], [1, 0, P(b, (u0 + o(b)) / 2)]]) if (!(sx < 0 && !enden[0] || sx > 0 && !enden[1])) griffPunkt(G, p, {s: [sx, sy], k});
  if (w.G.visible) striche.push({p: P(m, o(m) - Math.min(16, (o(m) - u0) / 4)).toArray(), t: rund(b - a)}, ...(enden[0] ? [{p: P(a + Math.min(16, (b - a) / 3), (u0 + o(a)) / 2).toArray(), t: rund(Math.max(o(a), o(b)) - u0)}] : []));
}
function griffPunkt(G, p, mehr) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: mehr.pfeil ? pfeilBild() : griffBild(), depthTest: false, sizeAttenuation: false})); s.position.copy(p); s.renderOrder = 10; s.userData.griff = mehr.pfeil ? 1.7 : 1; G.add(s); griffe.push({p, ...mehr}); }
let hauchFuer = ''; function hauchWeg() { if (teilMalt) return; const k = wandwahl + zone + duschteil + mehrfach.length; if (mehrfach.length < 2 && hauchFuer === k || zug) { auswahl.traverse(o => { if (o.userData.hauch) o.visible = false; }); return; } if (mehrfach.length > 1) return; hauchFuer = k; clearTimeout(hauchUhr); hauchUhr = setTimeout(() => { auswahl.traverse(o => { if (o.userData.hauch) o.visible = false; }); neu(); }, 900); }   // kurz einfärben, danach stört es die Farbe nicht

function glattziehen(w, z) {   // schmale Reste an Boden, Decke, Ecken, Fenstern und Nachbarn vermeiden
  const l = fangLinien(w, z), H = wandhoehe(w), kante = (v, l) => { const b = l.reduce((a, q) => Math.abs(q - v) < Math.abs(a - v) ? q : a, 1e9); return Math.abs(b - v) <= KANTE ? b : v; }; let a = kante(z.x, l.x), b = kante(Math.min(z.x + z.w, w.len), l.x), u = kante(z.y, l.y), o = kante(Math.min(z.y + z.h, H), l.y);
  if (b - a >= 5) { z.x = a; z.w = b - a; } if (o - u >= 5) { z.y = u; z.h = o >= H - .5 ? 400 - u : o - u; }
}

/* ---------- Radierer und Auftragen: rechteckige Stücke auf der Wand ---------- */
function fleckRein(v, r, b) {   // r = [x0, y0, x1, y1], b = {fl, fuge}, fl leer = Fliesen weg, b null = nur Radiertes zurücknehmen
  const l = []; for (const f of v.flecken || []) { const [x0, y0, x1, y1, ...q] = f; if (x0 >= r[2] || x1 <= r[0] || y0 >= r[3] || y1 <= r[1]) { l.push(f); continue; } const a = Math.max(x0, r[0]), c = Math.min(x1, r[2]); for (const n of [[x0, y0, r[0], y1], [r[2], y0, x1, y1], [a, y0, c, r[1]], [a, r[3], c, y1]]) if (n[2] - n[0] > .05 && n[3] - n[1] > .05) l.push([...n, ...q]); }
  if (b) { let n = [...r, b.fl, b.fuge]; for (let geht = 1; geht;) { geht = 0; for (let i = 0; i < l.length; i++) { const f = l[i], g = (p, q) => Math.abs(f[p] - n[q]) < .05; if (f[4] !== n[4] || f[5] !== n[5]) continue; const quer = g(1, 1) && g(3, 3) && (g(2, 0) || g(0, 2)), hoch = g(0, 0) && g(2, 2) && (g(3, 1) || g(1, 3)); if (quer || hoch) { n = [Math.min(f[0], n[0]), Math.min(f[1], n[1]), Math.max(f[2], n[2]), Math.max(f[3], n[3]), n[4], n[5]]; l.splice(i, 1); geht = 1; break; } } } l.push(n); }
  if (l.length) v.flecken = l; else delete v.flecken;
}
function pinselZelle(w, x, y) {   // das Stück unter dem Finger, bei „Fliese“ genau eine Fliese
  const v = wandBelag({...D, wand: {...D.wand, [w.k]: {...D.wand[w.k], flecken: pinsel.art === 'weg' ? D.wand[w.k].flecken : []}}}, w), b = pinsel.art === 'auf' ? {fl: pinsel.fl} : belagBei(v, x, y), f = b?.fl && FLIESEN[b.fl]; px = (pinsel.art === 'auf' ? v.px : b?.px) || 0; let tw = 10, th = 10, vs = 0;
  if (pinsel.gr === 'breit') tw = th = 40; else if (pinsel.gr === 'fliese') { if (f && !f.leg && !f.schraeg && !['fisch', 'fischf', 'hexa', 'diele'].includes(f.art)) { tw = f.tw; th = f.th; vs = f.v || 0; while (tw < 5) tw += f.tw; } else tw = th = 15; }
  const H = wandhoehe(w), j = Math.floor(y / th); let ny = Math.max(1, Math.ceil(100 / th)); if (vs === .5 && ny % 2) ny++; const ab = vs ? ((((ny - 1 - j) % ny + ny) % ny * vs + 1e-6) % 1) * tw : 0, i = Math.floor((x + px - ab) / tw); return [Math.max(0, i * tw + ab - px), Math.max(0, j * th), Math.min(w.len, (i + 1) * tw + ab - px), Math.min(400, (j + 1) * th >= H ? 400 : (j + 1) * th)].map(q => Math.round(q * 100) / 100);
}
function pinselTupf(w, x, y) {
  if (x < 0 || x > w.len || y < 0 || y > wandhoehe(w)) return false; const v = D.wand[w.k], r = pinselZelle(w, x, y); if (r[2] - r[0] < .5) return false; const m = [(r[0] + r[2]) / 2, Math.min((r[1] + r[3]) / 2, wandhoehe(w) - .5)]; if ((v.flecken?.length || 0) > 380) { meldung('Mehr geht an dieser Wand nicht. Zieh lieber einen Bereich auf'); return false; }
  const jetzt = belagBei(wandBelag(D, w), ...m); if (pinsel.art === 'weg') { if (!jetzt?.fl) return false; const drunter = belagBei({...wandBelag(D, w), flecken: null}, ...m); fleckRein(v, r, drunter?.fl ? LEERFL : null); return true; }
  if (jetzt?.fl === pinsel.fl) return false; const u = belagBei({...wandBelag(D, w), flecken: null}, ...m); delete v.ohne; fleckRein(v, r, u?.fl === pinsel.fl ? null : {fl: pinsel.fl, fuge: pinsel.fuge}); return true;
}
function pinselZug(e) { richte(e); const p = punktAuf(zug.w); if (!p) return; const a = zug.p || p, n = Math.max(1, Math.ceil(Math.hypot(p.t - a.t, p.y - a.y) / 4)); let neu = false; for (let i = 1; i <= n; i++) neu = pinselTupf(zug.w, a.t + (p.t - a.t) * i / n, a.y + (p.y - a.y) * i / n) || neu; zug.p = p; if (neu) { zug.bewegt = 1; flott(() => zeigeRaum()); } }
function pinselEnde() { const v = zug.vorher; clearTimeout(flottUhr); zug = null; zeigeRaum(); merke(v); }
function pinselAn(art) {
  const f = letzteFliese(), z = flaechenziel(); pinsel = {art, gr: 'fliese', ...f, ...(z.fl && wandwahl !== 'boden' && wandwahl !== 'decke' && {fl: z.fl, fuge: z.fuge})}; malt = false; zone = null; if (blick.art === 'plan') { blick.art = '3d'; lichtSetzen(); ansichtKnopf(); } waehle(null); tab = 'flaechen'; if (klein()) $('#app').classList.add('zu'); reiter(); markiere(); leiste();
}
function pinselAus() { pinsel = null; leiste(); $('#app').classList.remove('zu'); reiter(); male(); markiere(); }

/* ========== Regler, die sauber einrasten ========== */
function rastpunkte(id) {   // [Wert, Name]: sinnvolle Stellen für diesen Regler
  const P = [], p = (v, n) => { if (Number.isFinite(v)) P.push([v, n]); }, it = teil(gewaehlt), [a, b] = id.split('.'), fenster = R.oeffnungen.filter(o => o.art === 'fenster'), tuer = R.oeffnungen.find(o => o.art === 'tuer'), nische = R.oeffnungen.find(o => o.art === 'nische');
  const hoehen = f => { for (const o of fenster) { p(f(o.y), 'Fensterbank'); p(f(o.y + o.h), 'Fenster oben'); } if (tuer) p(f(tuer.h), 'Türhöhe'); if (nische) p(f(nische.y), 'Ablage'); };
  if (a === 'F') { if (b === 'w' || b === 'h') for (const v of [5, 10, 15, 20, 30, 40, 60, 80, 90, 120]) p(v, ''); else if (b === 'u' || b === 'm') p(100, 'normal'); else if (b === 's') for (const v of [0, 2, 3, 5]) p(v, v ? '' : 'ohne Fuge'); return P; }
  if (['L', 'E', 'A'].includes(a[0]) && b) return P; if (a === 'R' && b === 'h' || a === 'S') { for (const v of [220, 240, 250, 260]) p(v, ''); return P; } if (/^O\d/.test(a)) { const o = R.oeffnungen[+a.slice(1)], w = waende().find(w => w.k === o.wand); if (b === 'x' && w) { p(0, 'an der Ecke'); p((w.len - o.w) / 2, 'mittig'); p(w.len - o.w, 'an der Ecke'); } if (b === 'h' && o.art === 'tuer') { p(200, ''); p(210, ''); } return P; }
  if (['fh', 'dh', 'zh', 'zy'].includes(id)) { const w = waende().find(w => w.k === wandwahl), z = zoneObj(), ab = id === 'zh' && z ? z.y : 0; hoehen(v => v - ab); p(120 - ab, 'halbhoch'); p((w ? wandhoehe(w) : R.h) - ab, 'bis zur Decke'); if (id === 'zy') p(0, 'Boden'); const wt = da().find(i => def(i).k === 0 && !def(i).ort); if (wt) p(hoehe(wt) + wert(wt, 'h') - ab, 'Waschtisch'); return P; }
  if (id === 'zw' || id === 'zx') { const w = waende().find(w => w.k === wandwahl), z = zoneObj(); if (!w || !z) return P; const l = fangLinien(w, z).x; for (const x of l) p(id === 'zx' ? x : x - z.x, x === w.len ? 'bis zur Ecke' : 'Kante'); if (id === 'zx') p((w.len - z.w) / 2, 'mittig'); return P; }
  if (!it) return P; const k = def(it), gerade = it.rot % 90 === 0, nah = da().filter(o => o !== it && !def(o).flach && def(o).ort !== 'auf' && def(o).ort !== 'decke' && !istWanne(o)), dr = (o, v) => p(v, 'wie ' + def(o).n);
  if (id === 'gl') { const m = glasVon(it); if (m) { p(m.std, 'Standard'); p(m.max, 'so breit wie möglich'); if (m.einstieg) for (const v of [60, 70, 80, 90, 100]) p(m.einstieg - v, `Einstieg ${v} cm`); else p(m.max / 2, 'halbe Tiefe'); } }
  if (id === 'w' || id === 'd' || id === 'h') p(k[id], 'Standard');
  if (id === 'w' && gerade) { const l = abstand(it, 'links').d, r = abstand(it, 'rechts').d; p(wert(it, 'w') + l + r, 'füllt die Lücke'); for (const o of nah) if (def(o).k === k.k) dr(o, wert(o, 'w')); }
  if (id === 'd') for (const o of nah) if (!def(o).ort && def(o).k === k.k) dr(o, wert(o, 'd'));
  if (id === 'h') { p(deckeFuer(it) - hoehe(it), 'bis zur Decke'); hoehen(v => v - hoehe(it)); for (const o of nah) p(hoehe(o) + wert(o, 'h') - hoehe(it), 'bündig mit ' + def(o).n); }
  if (id === 'y') { p(0, 'am Boden'); hoehen(v => v); for (const o of nah) { p(hoehe(o) + wert(o, 'h') - wert(it, 'h'), 'oben bündig mit ' + def(o).n); p(hoehe(o), 'unten bündig mit ' + def(o).n); } p(k.y, 'Standard'); }
  if ((id === 'links' || id === 'hinten') && gerade) { const g = id === 'links' ? ['links', 'rechts'] : ['hinten', 'vorne'], s = abstand(it, g[0]).d + abstand(it, g[1]).d; p(0, 'direkt dran'); p(s / 2, 'mittig'); p(s, 'direkt dran'); }
  return P;
}
function raste(id, v, a, b) {   // [eingerasteter Wert, Name]
  const weite = b - a, tol = Math.max(1.5, weite * .016); let best = null; for (const q of rastpunkte(id)) if (q[0] >= a && q[0] <= b && Math.abs(q[0] - v) <= tol && (!best || Math.abs(q[0] - v) < Math.abs(best[0] - v))) best = q;
  return best || [klemm(weite > 60 ? Math.round(v / 5) * 5 : Math.round(v), a, b), ''];
}

/* ========== Dinge aufeinander stellen: it.auf = {id, h, H}, h ist die Höhe der Fläche am Möbel, H dessen Höhe dabei ========== */
let drauf = null;   // gerade wird gewählt, worauf dieses Teil kommt
const stellbar = it => it && !['wand', 'decke'].includes(def(it).ort);
function lokalVon(o, x, z) { const a = o.rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), dx = x - o.x, dz = z - o.z; return [c * dx - s * dz, s * dx + c * dz]; }
function traeger(it) { const o = it.auf && D.teile.find(q => q.id === it.auf.id && !q.aus && q !== it); if (!o) return null; const [u, v] = lokalVon(o, it.x, it.z); return Math.abs(u) <= wert(o, 'w') / 2 + .5 && Math.abs(v) <= wert(o, 'd') / 2 + .5 ? o : null; }
function aufHoehe(it, n = 0) { const o = n < 8 && traeger(it); return o ? (o.auf && aufHoehe(o, n + 1) || hoehe(o)) + it.auf.h * wert(o, 'h') / it.auf.H : null; }
function obendrauf(id, l = []) { for (const q of D.teile) if (q.auf?.id === id && !l.includes(q) && q.id !== id) { l.push(q); obendrauf(q.id, l); } return l; }   // alles, was darauf steht, auch gestapelt
function mitnehmen(it, f) {   // was obendrauf steht, geht beim Drehen und Schieben mit
  const l = obendrauf(it.id).filter(traeger).map(q => [q, ...lokalVon(it, q.x, q.z), q.rot - it.rot]), v = f(), a = it.rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  for (const [q, u, w, r] of l) { q.x = it.x + c * u + s * w; q.z = it.z - s * u + c * w; q.rot = (r + it.rot + 720) % 360; } return v;
}
const steil = h => { const n = h.face?.normal.clone().transformDirection(h.object.matrixWorld); return !n || Math.abs(n.y) < .55; };
const fest = h => sichtbar(h.object) && h.object.isMesh && !h.object.userData.durch;
function aufFlaeche(it, strahl2) {   // stellt das Teil auf das Möbel, das der Strahl trifft
  const oben = obendrauf(it.id), ray = new THREE.Raycaster(strahl2.origin, strahl2.direction), B = new THREE.Box3(), l = [];
  for (const o of da()) { if (o === it || oben.includes(o) || def(o).ort === 'decke' || def(o).flach || def(o).ort === 'wand' && wert(o, 'd') < 5) continue; const g = bau.teile.get(o.id); if (!g?.visible) continue; const k = kiste(o), np = nischenplatz(o), x = np?.x || 0, z = np?.z || 0; B.min.set((k.x0 + x) / 100, k.y0 / 100, (k.z0 + z) / 100); B.max.set((k.x1 + x) / 100, k.y1 / 100 + .3, (k.z1 + z) / 100); if (!np && ray.ray.intersectsBox(B)) { const h = ray.intersectObject(g, true).find(fest); if (h) l.push([h, o, g]); } }
  l.sort((a, b) => a[0].distance - b[0].distance); if (!l[0]) return false; const [h, o, g] = l[0], k = kiste(o), px = h.point.x * 100, pz = h.point.z * 100, py = h.point.y * 100, seite = steil(h); if (seite && k.y1 - py > 45) return false;
  const [u0, v0] = lokalVon(o, px, pz), W = wert(o, 'w') / 2, T = wert(o, 'd') / 2, ein = m => Math.min(6, m * .6), u = klemm(u0, ein(W) - W, W - ein(W)), v = klemm(v0, ein(T) - T, T - ein(T)), a = o.rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), alt = [it.x, it.z];
  it.x = rund(o.x + c * u + s * v); it.z = rund(o.z - s * u + c * v); const ab = seite ? k.y1 + 30 : py + 2, tief = (x, z) => { const q = new THREE.Raycaster(new THREE.Vector3(x / 100, ab / 100, z / 100), new THREE.Vector3(0, -1, 0)).intersectObject(g, true).find(h => fest(h) && !steil(h)); return q ? q.point.y * 100 : null; };
  let y = tief(it.x, it.z) ?? (seite ? null : py); const w = Math.min(wert(it, 'w'), 2 * W) * .32, d = Math.min(wert(it, 'd'), 2 * T) * .32; for (const [x, z] of [[w, d], [-w, d], [w, -d], [-w, -d]]) { const q = tief(it.x + x, it.z + z); if (q !== null && (y === null || q > y && q < y + 12)) y = q; }
  if (y === null || y + wert(it, 'h') > deckeFuer(it) + 1) { [it.x, it.z] = alt; return false; }
  it.auf = {id: o.id, h: Math.max(0, rund(y - hoehe(o))), H: wert(o, 'h')}; it.y = y; delete it.sw; return true;
}
function vomTraeger(it) { if (it.auf) { delete it.auf; delete it.y; } }
function draufTreffer(e, t) {
  const it = teil(drauf); drauf = null; $('#app').classList.remove('waehlt'); if (!it) return leiste(); const v = JSON.stringify([D, R]); richte(e); let n = '';
  mitnehmen(it, () => { if (aufFlaeche(it, strahl.ray)) n = `Steht jetzt auf: ${def(traeger(it) || it).n}`; else if (t.boden) { vomTraeger(it); it.x = rund(t.p.x); it.z = rund(t.p.z); einhalten(it); n = 'Steht jetzt am Boden'; } });
  if (!n) { leiste(); return meldung('Hier ist kein Platz. Tippe oben auf ein Möbel'); } absetzen(); zeigeTeil(it); ruecke(); merke(v); leiste(); if (tab === 'teil') male(); meldung(n);
}

/* ========== Größe und Schweben ========== */
const GROESSEN = [[.75, 'Klein'], [1, 'Standard'], [1.25, 'Groß'], [1.6, 'Sehr groß']];
const achsen = it => def(it).ort === 'wand' ? ['w', 'h'] : def(it).flach ? ['w', 'd'] : ['w', 'd', 'h'], faktor = it => wert(it, 'w') / (def(it).w || 1);
function groesse(it, f) { const w = it.rot % 90 === 0 && wandVon(it), y = hoehe(it) + wert(it, 'h') / 2; for (const a of achsen(it)) { it[a] = Math.max(1, Math.round(def(it)[a] * f * 2) / 2); if (f === 1) delete it[a]; } if (def(it).ort === 'wand') it.y = Math.max(0, rund(y - wert(it, 'h') / 2)); if (w) anWand(it, w, w.t); einhalten(it); }
const schwebbar = it => { const k = def(it); return k.rueck && !k.ort && !k.flach && ![1, 2, 3, 8].includes(k.k); };
function schweben(it, an) { delete it.auf; if (an) { it.y = KATALOG[it.t].y || (wert(it, 'h') > 140 ? 20 : 25); if (!KATALOG[it.t].y) it.sw = true; } else { it.y = 0; delete it.sw; } einhalten(it); }
const glasVon = it => it && glasMass(it.t, wert(it, 'w'), wert(it, 'd'), it.o, it.gl);
const untenFrei = it => { const o = def(it).ort; return o === 'wand' || !o && !it.auf && (hoehe(it) > 1 || it.t === 'glaswand'); };   // lässt sich auch von unten ziehen
function zeichneTeilgriffe() {   // am gewählten Teil ziehen macht es größer oder kleiner
  const it = teil(gewaehlt); if (!it || lauf.an || !bau) return; const w = wert(it, 'w'), h = wert(it, 'h'), d = wert(it, 'd'), a = it.rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), y = hoehe(it), np = nischenplatz(it), X = it.x + (np?.x || 0), Z = it.z + (np?.z || 0), P = (u, v, q) => new THREE.Vector3(X + c * u + s * v, q, Z - s * u + c * v), G = new THREE.Group(), l = [], plan = blick.art === 'plan', k = def(it), gerade = it.rot % 90 === 0, gm = glasVon(it), du = gm?.dx && Math.abs(gm.x) < w * .2 ? (gm.x > 0 ? -w / 4 : w / 4) : 0;   // du: der Griff für die Tiefe weicht der Glaskante aus
  l.push(['w', 1, P(w / 2, 0, y + h / 2), [c, 0, -s]], ['w', -1, P(-w / 2, 0, y + h / 2), [-c, 0, s]]); if (k.ort !== 'wand') l.push(['d', 1, P(du, d / 2, y + h * (gm ? .25 : .5)), [s, 0, c]]); if (k.ort !== 'wand' && !(k.rueck && gerade && abstand(it, 'hinten').d < 2)) l.push(['d', -1, P(0, -d / 2, y + h / 2), [-s, 0, -c]]); if (!plan && !k.flach && untenFrei(it)) l.push(['h', -1, P(0, 0, y), [0, -1, 0]]); if (!plan && !k.flach) l.push(k.ort === 'decke' ? ['h', -1, P(0, 0, y), [0, -1, 0]] : ['h', 1, P(0, 0, y + h), [0, 1, 0]]);
  const px = p => { const v = p.clone().multiplyScalar(.01).project(kam); return [(v.x + 1) / 2 * gB, (1 - v.y) / 2 * gH]; }, m = px(P(0, 0, y + h / 2)); const [mx, my] = m, um = p => { const r = px(p); return Math.hypot(r[0] - mx, r[1] - my); };
  for (const [teil, seite, p, dir] of l) { if (it.t === 'glaswand' && teil === 'd') continue;   // bei kleinen Teilen rückt der Griff etwas nach außen, damit man ihn mit dem Finger trifft
    const D3 = new THREE.Vector3(...dir), q = p.clone(), a = px(p), b = px(p.clone().addScaledVector(D3, 10)); if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 2.5) continue; for (let i = 0; i < 40 && um(q) < 42; i++) q.addScaledVector(D3, 2); if (um(q) < 26) continue;
    griffPunkt(G, q, {pfeil: it.t === 'glaswand' && teil === 'w', teil, seite, dir: D3});
  }
  if (gm) { const e = P(gm.x, gm.z, y + h * .72), zieht = zug?.g?.teil === 'gl'; griffPunkt(G, e, {pfeil: true, teil: 'gl', seite: 1, dir: new THREE.Vector3(c * gm.dx + s * gm.dz, 0, -s * gm.dx + c * gm.dz)}); if (zieht) striche.push({p: e.clone().setY(y + h * .86).toArray(), t: 'Glas ' + rund(gm.v)}); }
  G.userData.teilgriffe = 1; auswahl.add(G);
}
function teilgriffStart(e) {
  const it = teil(gewaehlt), g = it && griffe.some(g => g.teil) && griffBei(e); if (!g?.teil) return false;
  if (g.teil !== 'gl') { const v = new THREE.Vector3(it.x, hoehe(it) + wert(it, 'h') / 2, it.z).multiplyScalar(.01).project(kam), r = ren.domElement.getBoundingClientRect(); if (Math.hypot((v.x + 1) / 2 * r.width + r.left - e.clientX, (1 - v.y) / 2 * r.height + r.top - e.clientY) < g.d * 1.4) return false; }   // näher an der Mitte: verschieben statt ziehen
  richte(e); zug = {zone: 'teil', id: it.id, g, t0: aufAchse(g), w0: g.teil === 'gl' ? glasVon(it).v : wert(it, g.teil), frei: freiBis(it, g), d0: wert(it, 'd'), oben: hoehe(it) + wert(it, 'h'), x0: it.x, z0: it.z, vorher: JSON.stringify([D, R])}; return true;
}
function aufAchse(g) {   // nächster Punkt des Blickstrahls auf der Ziehrichtung, in cm
  const o = strahl.ray.origin.clone().multiplyScalar(100).sub(g.p), r = strahl.ray.direction, b = g.dir.dot(r), n = 1 - b * b; return n < .02 ? 0 : (g.dir.dot(o) - b * r.dot(o)) / n;
}
function freiBis(it, g) {   // so groß kann das Teil werden, bis es auf der gezogenen Seite an die Wand stößt
  if (it.rot % 90 || g.teil === 'h') return 600; const h = halb(it), x = Math.round(g.dir.x), z = Math.round(g.dir.z); return Math.max(wert(it, g.teil === 'gl' ? 'd' : g.teil), x > 0 ? R.w - it.x + h.x : x < 0 ? it.x + h.x : z > 0 ? R.l - it.z + h.z : it.z + h.z);
}
function glasZug(it, g) {
  const m = glasVon(it), roh = zug.w0 + aufAchse(g) - zug.t0; let v; if (!m) return;
  if (m.mit && roh > zug.d0 + 2) { v = Math.min(zug.frei, Math.round(roh)); delete it.gl; it.d = v; } else { if (m.mit) { if (zug.d0 === KATALOG[it.t].d) delete it.d; else it.d = zug.d0; } const q = glasVon(it); [v] = raste('gl', klemm(roh, q.min, q.max), q.min, q.max); if (Math.abs(v - q.std) < .1) delete it.gl; else it.gl = v; }
  if (m.mit) { const b = (wert(it, 'd') - zug.d0) / 2; it.x = zug.x0 + g.dir.x * b; it.z = zug.z0 + g.dir.z * b; }   // über die Kante hinaus wächst die Dusche mit
  zug.bewegt = 1; flott(() => { zeigeTeil(it); });
}
function untenZug(it, g) {   // die Oberkante bleibt, die Unterkante folgt dem Finger
  let y = klemm(zug.oben - zug.w0 - aufAchse(g) + zug.t0, 0, zug.oben - 2); const n = da().filter(o => o !== it && !def(o).ort && !def(o).flach).map(o => hoehe(o) + wert(o, 'h')).concat(0, R.oeffnungen.filter(o => o.art !== 'tuer').map(o => o.y)).filter(q => Math.abs(q - y) < 3 && q < zug.oben - 2).sort((a, b) => Math.abs(a - y) - Math.abs(b - y))[0];
  y = n ?? Math.round(y); if (y === hoehe(it)) return; it.y = y; it.h = rund(zug.oben - y); absetzen(); zug.bewegt = 1; flott(() => { zeigeTeil(it); });
}
function teilgriffZug(e) {
  const it = teil(zug.id); if (!it) return; richte(e); const {g, w0} = zug, k = g.teil; if (k === 'gl') return glasZug(it, g); if (k === 'h' && g.seite < 0 && def(it).ort !== 'decke') return untenZug(it, g); const max = k === 'h' ? def(it).ort === 'decke' ? 150 : deckeFuer(it) - hoehe(it) : Math.min(600, zug.frei); let v = klemm(w0 + aufAchse(g) - zug.t0, 2, max), n = ''; [v, n] = raste(k, v, 2, Math.max(40, max)); if (max > 60 && !n) v = w0 < 40 ? Math.round(klemm(w0 + aufAchse(g) - zug.t0, 2, max)) : v; if (Math.abs(max - v) < 3 && k !== 'h') v = max; if (v === wert(it, k)) return; const alt = [it[k], it.x, it.z]; it[k] = v;
  if (k !== 'h') { it.x = zug.x0 + g.dir.x * (v - w0) / 2; it.z = zug.z0 + g.dir.z * (v - w0) / 2; } einhalten(it); if (it.rot % 90 && Math.hypot(it.x - zug.x0 - g.dir.x * (v - w0) / 2, it.z - zug.z0 - g.dir.z * (v - w0) / 2) > .1 && k !== 'h') { [it[k], it.x, it.z] = alt; return; }   // schräg gestellt: an der Wand ist Schluss
  absetzen(); zug.bewegt = 1; flott(() => { zeigeTeil(it); });
}

/* ========== Eigenes Bild aufhängen ========== */
const RAHMENART = ['Schmal', 'Breit', 'Mit Rand', 'Schattenfuge', 'Ohne'];
document.addEventListener('change', e => { if (e.target.id === 'wandbild') { const f = e.target.files[0]; e.target.value = ''; if (f) wandbild(f); } });
async function wandbild(datei) {
  const u = URL.createObjectURL(datei), i = new Image(); i.src = u; try { await i.decode(); } catch { return meldung('Dieses Bild lässt sich nicht öffnen'); } finally { URL.revokeObjectURL(u); }
  const W = i.naturalWidth, H = i.naturalHeight; let ra = 'Schmal', holz = 'eiche', gr = 60, weich = 0, bildU = '';
  const mach = () => { let s = Math.min(1, 620 / Math.max(W, H)), q = .84; do { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = Math.max(8, Math.round(W * s)); c.height = Math.max(8, Math.round(H * s)); g.imageSmoothingQuality = 'high'; if (weich) { const k = document.createElement('canvas'), f = Math.max(10, 150 / weich); k.width = Math.max(4, Math.round(W / Math.max(W, H) * f)); k.height = Math.max(4, Math.round(H / Math.max(W, H) * f)); const e = k.getContext('2d'); e.imageSmoothingQuality = 'high'; e.drawImage(i, 0, 0, k.width, k.height); g.drawImage(k, 0, 0, c.width, c.height); } else g.drawImage(i, 0, 0, c.width, c.height); bildU = c.toDataURL('image/jpeg', q); q -= .08; if (q < .5) s *= .85; } while (bildU.length > 88000 && s > .1); };
  const zeig = () => { const q = $('#wbv'); q.src = bildU; q.style.cssText = `border:${{Schmal: 5, Breit: 14, 'Mit Rand': 5, Schattenfuge: 4, Ohne: 0}[ra]}px solid ${MAT[holz].c};padding:${ra === 'Mit Rand' ? 22 : ra === 'Schattenfuge' ? 3 : 0}px;background:${ra === 'Schattenfuge' ? '#222' : '#fff'}`; };
  const wahlB = (id, l, w) => `<div class="wahl fein" id="${id}">${l.map(([k, n]) => `<button data-w="${k}" aria-pressed="${String(k) === String(w)}">${n}</button>`).join('')}</div>`;
  mach(); dialog(`<h2>Eigenes Bild aufhängen</h2><img id="wbv" class="wbv" alt="Dein Bild"><h3>Rahmen</h3>${wahlB('wbr', RAHMENART.map(k => [k, k]), ra)}${wahlB('wbh', ['eiche', 'nuss', 'weiss', 'schwarz', 'messingm'].map(k => [k, MAT[k].n]), holz)}<h3>Längste Seite</h3>${wahlB('wbg', [30, 45, 60, 80, 100, 130].map(k => [k, k + ' cm']), gr)}<h3>Weichzeichnen</h3>${wahlB('wbw', [[0, 'Scharf'], [1, 'Weich'], [3, 'Sehr weich']], 0)}<p class="fuss">Größe, Rahmen und Farbe lassen sich danach ändern. Das Bild bleibt auf diesem Gerät und geht nur beim Teilen mit.</p><div class="zeile fussl"><button class="knopf" id="ok">Aufhängen</button><button class="knopf still" data-zu>Abbrechen</button></div>`); zeig();
  const an = (id, f) => { $('#' + id).onclick = e => { const b = e.target.closest('[data-w]'); if (!b) return; $('#' + id).querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', q === b)); f(b.dataset.w); zeig(); }; };
  an('wbr', v => { ra = v; }); an('wbh', v => { holz = v; }); an('wbg', v => { gr = +v; }); an('wbw', v => { weich = +v; mach(); });
  $('#ok').onclick = () => { const id = neueId(), k = gr / Math.max(W, H); if (!fotoRein(id, bildU)) return meldung('Das Bild ist zu groß'); const it = saubererEntwurf({sitzfrei: true, teile: [{t: 'eigen', n: namenFrei('Eigenes Bild'), y: Math.max(20, Math.round(155 - H * k / 2)), b: {art: 'bild', foto: id, c: MAT[holz].c, w: Math.max(5, Math.round(W * k)), h: Math.max(5, Math.round(H * k)), d: 3, ra}}]}).teile[0], ok = fotosSichern(); dlg.close(); merkeTeil(it); teilRein(it); meldung(ok ? 'Dein Bild hängt' : 'Dein Bild hängt. Der Speicher vom Browser ist voll, es bleibt nur bis zum Schließen'); };
}

/* ========== Vorher und nachher ========== */
let anfang = null; const merkeAnfang = () => { anfang = {id: offen, d: kopie(D), r: JSON.stringify(R)}; };   // Stand beim Öffnen
function vergleichen() {   // zwei Standbilder aus genau diesem Blick, mit Schieber in der Mitte
  const l = [...hierEigene().filter(e => e.id !== offen).map(e => [e.id, e.name]), ...(hier === HAUS ? VORLAGEN.filter(v => v.id !== offen).map(v => [v.id, v.name]) : [])], neuD = anfang && anfang.r === JSON.stringify(R) && JSON.stringify(anfang.d) !== JSON.stringify(D); if (hier === HAUS) l.sort((a, b) => (b[0] === 't-heute') - (a[0] === 't-heute'));
  const L = [...(hier === HAUS && offen !== 't-heute' ? [['t-heute', 'Bad wie heute']] : []), ...(neuD ? [['*anfang', 'Vor meinen Änderungen']] : []), ['*leer', 'Leerer Raum'], ...l.filter(q => q[0] !== 't-heute')]; let wahlV = neuD && hier !== HAUS ? '*anfang' : L[0][0]; const jetzt = blick.art === 'plan' ? {art: '3d', az: .62, pol: .88, zoom: 1, zx: 0, zz: 0} : null;
  dialog(`<div class="vkopf"><h2>Vorher und nachher</h2><select id="va" aria-label="Vorher">${L.map(([k, n]) => `<option value="${k}" ${k === wahlV ? 'selected' : ''}>Vorher: ${esc(n)}</option>`).join('')}</select></div><div id="vgl"></div><div class="zeile" style="margin-bottom:0"><button class="knopf" id="vbild">${icon('bild')}Als Bild</button><button class="knopf still" data-zu>Fertig</button></div>`, 1);
  const g = $('#vgl'), seite = {}, b = Math.min(dlg.clientWidth - 28, 1070), h = Math.min(innerHeight * .62, b * .75), f = Math.min(2, devicePixelRatio || 1) * (klein() ? 1 : 1.25);
  const foto = d => { const fensterB = [gB, gH]; const u = szeneBild(d, Math.round(b * f), Math.round(h * f), jetzt); [gB, gH] = fensterB; return u; }, vor = () => wahlV === '*leer' ? {...kopie(D), teile: []} : wahlV === '*anfang' ? kopie(anfang.d) : ladeEntwurf(wahlV);
  const mal = () => { seite.a = foto(vor()); seite.b ||= foto(D); g.innerHTML = `<img alt="Vorher" src="${seite.a}"><img alt="Nachher" src="${seite.b}"><i></i><span class="vl">Vorher</span><span class="vr">Nachher</span>`; gB = 0; neu(); };
  const zieh = e => { if (e.buttons || e.type === 'pointerdown') { const r = g.getBoundingClientRect(); g.style.setProperty('--t', klemm((e.clientX - r.left) / r.width * 100, 0, 100) + '%'); } }; g.onpointerdown = e => { g.setPointerCapture(e.pointerId); zieh(e); }; g.onpointermove = zieh; $('#va').onchange = e => { wahlV = e.target.value; mal(); }; mal();
  $('#vbild').onclick = async () => { const l = await Promise.all([seite.a, seite.b].map(async u => { const i = new Image(); i.src = u; await i.decode(); return i; })), c = document.createElement('canvas'), q = c.getContext('2d'), w = l[0].width, hh = l[0].height; c.width = w * 2 + 12; c.height = hh; q.fillStyle = '#fff'; q.fillRect(0, 0, c.width, hh); l.forEach((i, k) => { q.drawImage(i, k * (w + 12), 0); q.font = `600 ${Math.round(hh / 24)}px Inter, sans-serif`; const t = k ? 'Nachher' : 'Vorher', m = q.measureText(t).width; q.fillStyle = 'rgba(20,24,26,.78)'; q.fillRect(k * (w + 12) + hh / 40, hh / 40, m + hh / 20, hh / 15); q.fillStyle = '#fff'; q.textBaseline = 'middle'; q.fillText(t, k * (w + 12) + hh / 20, hh / 40 + hh / 30); }); bildRaus(c.toDataURL('image/jpeg', .9), 'Vorher und nachher'); };
}
