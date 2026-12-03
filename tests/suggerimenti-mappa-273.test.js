// Lotto 273, parte 2: un suggerimento della mappa che cita un tasto dice quello che il tasto fa davvero. Prima «Muro (M)»
// e «Porta (P)» mentivano: M mostra l’area di movimento, P i PV, e nessun tasto sceglie uno strumento.
import '../tools/guardia-subito.mjs'; // la guardia sulle cartelle vere, comunque si lanci il test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installaDomFinto } from './dom-finto.js';

installaDomFinto();
const { barraStrumenti } = await import('../src/ui/mappa/strumenti.js');
const sorgente = (f) => readFileSync(new URL(`../src/ui/mappa/${f}`, import.meta.url), 'utf8');
const pagina = sorgente('pagina.js');

// Che cosa fa ogni tasto: la riga del gestore (suTasto) che lo prova, e di che cosa deve parlare chi lo cita.
const TASTI = {
  A: { gestore: /e\.key === 'a' \|\| e\.key === 'A'.*adattaSchermo\(\)/, parla: /adatta/i },
  M: { gestore: /e\.key === 'm' \|\| e\.key === 'M'.*cambiaMostraArea\(\)/, parla: /area/i },
  Z: { gestore: /e\.key === 'z' \|\| e\.key === 'Z'.*cambiaMostraZoc\(\)/, parla: /controllo|ZoC/i },
  P: { gestore: /e\.key === 'p' \|\| e\.key === 'P'.*cambiaMostraPv\(\)/, parla: /\bPV\b/ },
  T: { gestore: /template\.tasto && st\.scena && !st\.tpl\.anteprima\).*nuovoTemplateUi\(\)/, parla: /template|piazzi/i },
  L: { gestore: /visuale\.tasto && !e\.shiftKey && st\.scena\).*iniziaLinea/, parla: /linea/i },
};
const CON_MAIUSC = { T: /template/i, M: /muri/i, L: /linea/i };
const CITAZIONE = /\((?:tasto )?(Maiusc\+)?([A-Z])\b[^)]*\)/g;

/** Le citazioni sbagliate di un testo: tasti che non esistono, o che fanno altro. */
function sbagliate(testo) {
  return [...testo.matchAll(CITAZIONE)].filter(([, maiusc, tasto]) => {
    const parla = maiusc ? CON_MAIUSC[tasto] : TASTI[tasto]?.parla;
    return !parla || !parla.test(testo.replace(CITAZIONE, ''));
  }).map((m) => m[0]);
}

test('i tasti della tabella fanno davvero quello che dice il gestore della tastiera', () => {
  for (const [tasto, { gestore }] of Object.entries(TASTI)) assert.match(pagina, gestore, tasto);
});

test('i suggerimenti degli strumenti (Muro, Porta, Gomma…) non citano tasti che non li scelgono', () => {
  const { el } = barraStrumenti({});
  const titoli = el.tutti().filter((x) => x.tagName === 'BUTTON').map((b) => b.getAttribute('title'));
  assert.equal(titoli.length, 6);
  for (const t of titoli) assert.deepEqual(sbagliate(t), [], t);
  const di = (nome) => titoli.find((t) => t.startsWith(`${nome} —`));
  assert.ok(di('Muro') && di('Gomma'), 'il nome a schermo apre il suggerimento');
  assert.match(di('Gomma'), /muri, porte e terreno/);
});

test('ogni suggerimento della mappa scritto nel codice che cita un tasto dice quello che il tasto fa', () => {
  let citazioni = 0;
  for (const file of ['pagina.js', 'pannello-scontro.js', 'template.js', 'giocatori.js']) {
    for (const [, , testo] of sorgente(file).matchAll(/title: (['`])((?:(?!\1).)*)\1/g)) {
      citazioni += [...testo.matchAll(CITAZIONE)].length;
      assert.deepEqual(sbagliate(testo), [], `${file}: ${testo}`);
    }
  }
  assert.ok(citazioni >= 8, `controllate ${citazioni} citazioni: il test deve guardare qualcosa`);
});

test('il controllo riconosce i due errori di prima', () => {
  assert.deepEqual(sbagliate('Muro (M) — Trascina per disegnare un muro'), ['(M)']);
  assert.deepEqual(sbagliate('Gomma (G) — Cancella quello che tocchi'), ['(G)']);
  assert.deepEqual(sbagliate('Porta (P) — Clic su un muro: mette una porta'), ['(P)']);
});
