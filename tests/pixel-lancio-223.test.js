import '../tools/guardia-subito.mjs'; // la guardia sulle cartelle vere, comunque si lanci il test
// Lotto 223, parte C.3 — la soglia del pulsante del lancio **in pixel veri**, non in righe.
//
// Il test del lotto 221 (`tests/lancio-sintetico-221.test.js`) è un PROXY: il DOM finto non impagina, quindi conta le righe di testo che
// precedono il pulsante e cade oltre 34. Un giorno il pannello potrebbe stare sotto il bordo con poche righe lunghe e quel test
// resterebbe verde per la ragione sbagliata (come la guardia del 151, le descrizioni del 177, i controlli del 188, le Tecniche
// Interiori del 189 e l'annullamento del 207). Questo test apre l'app in un browser vero (Edge o Chrome, senza finestra), a 820 × 1180,
// apre «Lancia!» e misura dove sta il pulsante. Niente dipendenze npm: il browser si pilota col suo protocollo (CDP) sul WebSocket
// che Node ha già.
//
// Se sul PC non c'è un browser il test SALTA, e lo dice nel nome e nell'uscita: «soglia in pixel NON verificata, vale il proxy».
// Un controllo che passa in silenzio senza avere misurato niente è proprio il difetto che questo test deve evitare: per questo
// il salto è visibile (la riga «saltato» di `npm test`), e per chi ha un browser in un posto strano c'è `MUTANT_BROWSER=<percorso>`.
// Più lento di un test puro (qualche secondo), e va nel gruppo dei test che avviano processi.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, copyFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as dormi } from 'node:timers/promises';
import { creaServer } from '../server.mjs';
import { BROWSER, avviaBrowser, cdp, chiudiBrowser } from './browser-vero.js';
import { cartellaTemporanea, togliCartellaTemporanea } from '../tools/cartelle-temporanee.mjs';

const LARGHEZZA = 820, ALTEZZA = 1180;

test(BROWSER ? 'a 820 × 1180 il pulsante «Lancia» sta DENTRO la finestra: misurato in pixel in un browser vero' : 'SALTATO — nessun browser (Edge/Chrome) trovato: la soglia in pixel del pulsante del lancio NON è verificata, vale il proxy in righe (MUTANT_BROWSER=<percorso> per indicarlo)', { timeout: 120000 }, async (t) => {
  if (!BROWSER) { t.skip('nessun browser trovato'); return; }
  const base = cartellaTemporanea('pixel', { conProcessi: true });
  const cartella = join(base, 'personaggi');
  mkdirSync(cartella);
  const esempi = new URL('../esempi/', import.meta.url);
  const anselmo = readdirSync(esempi).find((f) => f.startsWith('Fratello-Anselmo') && f.endsWith('.json'));
  copyFileSync(new URL(anselmo, esempi), join(cartella, anselmo));
  const c = Object.fromEntries(['tavolo', 'scontri', 'nemici', 'veicoli', 'scene', 'mappe', 'px'].map((k) => [k, join(base, k)]));
  for (const x of Object.values(c)) mkdirSync(x, { recursive: true });
  const srv = creaServer({ cartella, ...c, eMaster: () => false });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${srv.address().port}/`;
  let sessione = null;
  let figlio = null;
  try {
    const avviato = await avviaBrowser(base, { larghezza: LARGHEZZA, altezza: ALTEZZA });
    figlio = avviato.figlio;
    sessione = cdp(avviato.url);
    await sessione.pronto;
    await sessione.manda('Emulation.setDeviceMetricsOverride', { width: LARGHEZZA, height: ALTEZZA, deviceScaleFactor: 1, mobile: false });
    await sessione.manda('Page.navigate', { url });
    const attendi = async (cond, cosa) => { for (let i = 0; i < 150; i++) { if (await sessione.valuta(cond)) return; await dormi(100); } throw new Error(`timeout: ${cosa}`); };
    // la lista dei personaggi, poi «Apri» sulla scheda di Anselmo
    await attendi(`return [...document.querySelectorAll('button,a')].some((x) => /^Apri$/.test(x.textContent.trim()))`, 'la lista dei personaggi');
    await sessione.valuta(`[...document.querySelectorAll('button,a')].find((x) => /^Apri$/.test(x.textContent.trim())).click(); return 1`);
    await attendi(`return /\\/p\\/[^/]+/.test(location.hash)`, 'la scheda aperta');
    await sessione.valuta(`location.hash = location.hash.replace(/\\/t\\/.*$/, '') + '/t/poteri'; return 1`);
    await attendi(`return [...document.querySelectorAll('button')].some((x) => /^Lancia!$/.test(x.textContent.trim()))`, 'la tab Poteri con «Lancia!»');
    await sessione.valuta(`[...document.querySelectorAll('button')].find((x) => /^Lancia!$/.test(x.textContent.trim())).click(); return 1`);
    await attendi(`return !!document.querySelector('.lancio-pannello') && [...document.querySelectorAll('.lancio-pannello button')].some((x) => /^Lancia( comunque)? \\(/.test(x.textContent.trim()))`, 'il pannello del lancio col suo pulsante');
    const m = await sessione.valuta(`const p = document.querySelector('.lancio-pannello'); const b = [...p.querySelectorAll('button')].find((x) => /^Lancia( comunque)? \\(/.test(x.textContent.trim())); const r = b.getBoundingClientRect(); const rp = p.getBoundingClientRect(); return { alto: Math.round(r.top), basso: Math.round(r.bottom), pannelloBasso: Math.round(rp.bottom), finestra: innerHeight, larghezza: innerWidth, altezzaPannello: Math.round(rp.height) }`);
    console.log(`# misura vera a ${m.larghezza} × ${m.finestra}: pulsante ${m.alto}–${m.basso} px, pannello alto ${m.altezzaPannello} px (fine a ${m.pannelloBasso})`);
    assert.equal(m.larghezza, LARGHEZZA, 'la finestra emulata è quella chiesta');
    assert.equal(m.finestra, ALTEZZA);
    // la soglia vera: il pulsante entra tutto nella finestra, senza scorrere
    assert.ok(m.basso <= ALTEZZA, `il pulsante del lancio finisce a ${m.basso} px: sotto il bordo di una finestra da ${ALTEZZA}`);
    assert.ok(m.alto > 0, 'e non sopra: è un pulsante visibile');
  } finally {
    if (sessione) await chiudiBrowser(sessione);
    figlio?.kill();
    srv.closeAllConnections?.();
    await new Promise((ok) => srv.close(ok));
    togliCartellaTemporanea(base);
  }
});
