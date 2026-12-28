/* Zugang, Offline-Betrieb und Installieren. Der Schlüssel steckt im Link hinter #k= und verlässt das Gerät nicht. */
(() => {
  const LS = 'planer-schluessel', $ = i => document.getElementById(i), merk = {lies: k => { try { return localStorage.getItem(k); } catch { return null; } }, schreib: (k, v) => { try { localStorage.setItem(k, v); } catch {} }};
  const basis = location.origin + location.pathname.replace(/index\.html$/, ''), ua = navigator.userAgent, en = /^en/i.test(navigator.language);
  const ios = /iPhone|iPad|iPod/.test(ua) || /Macintosh/.test(ua) && navigator.maxTouchPoints > 1, ipad = ios && !/iPhone|iPod/.test(ua), safari = /Safari/.test(ua) && !/Chrome|Chromium|CriOS|FxiOS|Edg|OPR|Android/.test(ua), mac = /Macintosh/.test(ua) && !ios;
  const installiert = () => matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: minimal-ui)').matches || navigator.standalone === true;
  const teil = (h, n) => h.match(new RegExp('[#&]' + n + '=([\\w:-]+)'))?.[1], hash = () => { try { return decodeURIComponent(location.hash); } catch { return location.hash; } };
  let schluessel = teil(hash(), 'k') || merk.lies(LS), entwurf = teil(hash(), 'e'), angebot = null, hilfe = null;
  /* Apple merkt sich beim Ablegen auf dem Home-Bildschirm die offene Adresse. Ohne Manifest bleibt so der Zugang erhalten. */
  if (ios || mac && safari) document.querySelector('link[rel=manifest]')?.remove();
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); angebot = e; });
  addEventListener('appinstalled', () => { angebot = null; hilfe?.meldung('Fertig installiert'); });

  async function oeffne(k) {   // eure Raumdaten entschlüsseln
    const roh = Uint8Array.from(atob(k.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), key = await crypto.subtle.importKey('raw', roh, 'AES-GCM', false, ['decrypt']);
    const u = new Uint8Array(await (await fetch('raum.bin')).arrayBuffer()); return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv: u.slice(0, 12)}, key, u.slice(12))));
  }
  const zugang = () => `${basis}#k=${schluessel}`, sauber = () => history.replaceState(null, '', ios || mac && safari ? '#k=' + schluessel : location.pathname);

  async function installieren() {
    if (angebot) { const a = angebot; angebot = null; a.prompt(); const {outcome} = await a.userChoice; if (outcome !== 'accepted') angebot = a; return; }
    const s = ios && !safari ? ['Öffne diesen Link in <b>Safari</b>.', 'Tippe dort noch einmal auf „App installieren“.']
      : ios ? [`Tippe ${ipad ? 'oben' : 'unten'} auf <b>${en ? 'Share' : 'Teilen'}</b> (Viereck mit Pfeil). Siehst du es nicht, tippe erst auf <b>•••</b>.`, `Wähle <b>${en ? 'Add to Home Screen' : 'Zum Home-Bildschirm'}</b>.`, `Tippe auf <b>${en ? 'Add' : 'Hinzufügen'}</b> und öffne die App einmal mit Internet.`]
      : mac && safari ? [`Klicke oben im Menü auf <b>${en ? 'File' : 'Ablage'}</b>.`, `Wähle <b>${en ? 'Add to Dock' : 'Zum Dock hinzufügen'}</b>.`, 'Öffne die App einmal mit Internet.']
      : /Android/.test(ua) ? ['Tippe im Browser auf das Menü <b>⋮</b>.', `Wähle <b>${en ? 'Add to Home screen' : 'Zum Startbildschirm hinzufügen'}</b> oder <b>${en ? 'Install app' : 'App installieren'}</b>.`]
      : ['Öffne den Link in <b>Chrome</b> oder <b>Edge</b>.', 'Klicke rechts in der Adresszeile auf das <b>Installieren-Zeichen</b>.'];
    hilfe.dialog(`<h2>App installieren</h2><ol class="weg">${s.map(t => `<li>${t}</li>`).join('')}</ol><button class="knopf breit" data-zu>Alles klar</button>`);
  }
  function anbieten() {   // einmal je Gerät, danach unter „Teilen“
    if (installiert() || merk.lies('planer-gefragt')) return; merk.schreib('planer-gefragt', '1');
    hilfe.dialog(`<h2>Als App auf dieses Gerät?</h2><p>Dann liegt der Planer bei deinen anderen Apps und läuft auch ohne Internet.${ios ? ' Am besten gleich machen: Entwürfe aus Safari wandern nicht von selbst mit.' : ''}</p><button class="knopf breit" id="appja">Installieren</button><button class="knopf still breit" data-zu style="margin-top:8px">Später</button>`); $('appja').onclick = () => { $('dialog').close(); installieren(); };
  }
  async function einlesen(e) {
    try { await hilfe.codeRein(e); } catch { return hilfe.meldung('Der Link ist nicht vollständig'); }
    if (ios && !installiert()) { const url = `${zugang()}&e=${e}`; hilfe.dialog(`<h2>Entwurf ist offen</h2><p>Hast du die App schon auf dem Gerät? Dann so in die App holen:</p><ol class="weg"><li><b>Kopieren</b> antippen</li><li>App öffnen, <b>Teilen</b>, dann <b>Entwurf öffnen</b></li><li><b>Kopierte Nachricht einfügen</b></li></ol><button class="knopf breit" id="fuerapp">Kopieren</button><button class="knopf still breit" data-zu style="margin-top:8px">Hier weiterplanen</button>`); $('fuerapp').onclick = async b => { const k = b.currentTarget; try { await navigator.clipboard.writeText(url); k.textContent = 'Kopiert. Jetzt die App öffnen'; } catch { k.textContent = 'Ging nicht'; } }; } else anbieten();
  }
  window.PLANER = {zugang, installiert, installieren, async bereit(h) {
    hilfe = h; sauber(); if (entwurf) { const e = entwurf; entwurf = null; await einlesen(e); } else setTimeout(anbieten, 900);
    addEventListener('hashchange', () => { const e = teil(hash(), 'e'); sauber(); if (e) einlesen(e); });
    navigator.storage?.persist?.().catch(() => {});
  }};
  async function los() {
    try { window.GEHEIM = await oeffne(schluessel); } catch { return false; }
    merk.schreib(LS, schluessel); $('tor').remove(); $('app').hidden = false;
    for (const f of ['three-0.170.lib.js', 'stein.js', 'daten.js', 'modelle.js', 'zimmer.js', 'mehr.js', 'pdf.js', 'flaechen.js', 'haus.js', 'app.js']) { const s = document.createElement('script'); s.src = f; s.async = false; document.body.append(s); } return true;
  }
  (async () => {
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
    if (schluessel && await los()) return;
    $('app').hidden = true; $('tor').hidden = false; if (schluessel) $('torfehler').textContent = 'Dieser Link passt nicht. Bitte noch einmal den ganzen Link nehmen.';
    $('tor').addEventListener('submit', async e => { e.preventDefault(); const t = $('torwort').value; schluessel = teil(t, 'k'); entwurf = teil(t, 'e'); if (!schluessel || !await los()) $('torfehler').textContent = 'Das ist nicht der ganze Link. Bitte noch einmal kopieren.'; });
  })();
})();
