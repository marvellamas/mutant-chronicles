import '../tools/guardia-subito.mjs'; // la guardia sulle cartelle vere, comunque si lanci il test
// Lotto 286 (19/12/2026), parte 1 — la tabella delle armi di bordo mostra VA e natura del danno.
//
// Davide, il 18/12: nelle schede di Vigilant T4, Carrier T6 e Carrier T8 la tabella del Mitragliatore Leggero Punisher
// non mostrava il +1 al VA né la natura del danno. Il +1 era già nei dati (`va_arma`, dal catalogo delle armi), la tabella
// non lo mostrava; la natura nei dati non c'era e il manuale la scrive (Veicoli 0.26 §16.3, §16.5, §16.6: «1d8+3 Naturale»).
//
// **Che cosa questo test NON prova, e va detto:** «Attacca!» non legge le armi di bordo dei mezzi (usa solo le armi del
// personaggio, scheda.equipaggiamento.armi): il +1 si vede nella scheda del mezzo, non entra in nessun calcolo. Un test
// sul calcolo non c'è perché il calcolo non esiste.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installaDomFinto } from './dom-finto.js';
import { datiReali } from './helpers.js';
import { testoEdizione } from '../tools/manuali.mjs';

installaDomFinto();
globalThis.localStorage ??= { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const { dati } = await datiReali();
const { armiEProprieta } = await import('../src/ui/veicoli.js');

/** La tabella delle armi di bordo di un profilo, resa nel DOM finto: righe di celle di testo (la prima è l'intestazione). */
function tabella(id) {
  const p = dati.veicoli.profili.find((x) => x.id === id);
  const r = armiEProprieta({ profilo: p });
  return r.tutti().filter((n) => n.tagName === 'TR').map((tr) => tr.children.map((c) => c.textContent));
}
const colonna = (righe, nome) => righe[0].indexOf(nome);

// Il manuale, per sezione: la riga del Punisher nella tabella «Armamento standard» (celle una per riga, con tabulazione).
const MANUALE = testoEdizione('veicoli', '0.26').replace(/\\/g, '').replace(/\*\*/g, '');
const sezione = (da, a) => MANUALE.slice(MANUALE.indexOf(da), MANUALE.indexOf(a));
const SCHEDE = [
  ['vigilant-t4', '16.3 Vigilant T4', '16.4 Inspector T6'],
  ['carrier-t6', '16.5 Carrier T6', '16.6 Carrier T8'],
  ['carrier-t8', '16.6 Carrier T8', '16.7 Carrier TC'],
];

for (const [id, da, a] of SCHEDE) {
  test(`${id}: la tabella mostra «+1» e «Naturale» come dice il manuale (0.26 ${da.split(' ')[0]})`, () => {
    // 1) il manuale
    const s = sezione(da, a);
    assert.match(s, /Mitragliatore Leggero Punisher\s+1d8\+3 Naturale\s+\+1\s+600 Q Base/, `${id}: il manuale dà danno, natura e VA in questa riga`);
    // 2) la scheda
    const t = tabella(id);
    const riga = t.find((r) => /Punisher/.test(r[0]));
    assert.ok(riga, `${id}: c'è la riga del Punisher`);
    assert.equal(riga[colonna(t, 'Danno')], '1d8+3');
    assert.equal(riga[colonna(t, 'Natura')], 'Naturale', `${id}: la natura del danno si vede`);
    assert.equal(riga[colonna(t, 'VA')], '+1', `${id}: il +1 al VA si vede`);
  });
}

test('la natura e il VA stanno nei dati dei tre mezzi, e il VA viene dal catalogo delle armi (non è scritto due volte)', () => {
  for (const [id] of SCHEDE) {
    const a = dati.veicoli.profili.find((x) => x.id === id).armi[0];
    assert.equal(a.natura, 'Naturale');
    assert.equal(a.va_arma, 1);
  }
  const arma = dati.equipaggiamento.file.armi_distanza_corporative.oggetti.find((o) => o.id === 'mitragliatore-leggero-punisher');
  assert.equal(arma.modificatore_va, 1, 'il +1 è del profilo dell’arma (Armamenti §7.28.1): il supporto non ne aggiunge');
});

test('la tabella delle altre armi di bordo non è cambiata: stesse celle di prima, con le due colonne nuove in più', () => {
  const prima = JSON.parse(readFileSync(new URL('./fixtures/armi-di-bordo-prima-286.json', import.meta.url), 'utf8'));
  const visti = [];
  for (const [id, righePrima] of Object.entries(prima)) {
    const t = tabella(id);
    assert.deepEqual(t[0].slice(0, 3), ['Arma di bordo', 'Abilità', 'Danno']);
    assert.deepEqual(t[0].slice(3, 5), ['Natura', 'VA'], `${id}: le due colonne nuove stanno dopo il Danno`);
    const senzaNuove = t.map((r) => r.filter((_, i) => i !== 3 && i !== 4));
    // i tre Punisher del lotto 276 non hanno una tabella «di prima» diversa: le altre colonne sono quelle di sempre
    assert.deepEqual(senzaNuove, righePrima, `${id}: le colonne di prima sono invariate`);
    visti.push(id);
  }
  assert.deepEqual(visti.sort(), ['asa-scout-mk4', 'asa-scout-t4', 'carrier-t6', 'carrier-t8', 'neverlost', 'vigilant-t4']);
});

test('dove il manuale non dice la natura o il VA la tabella scrive «—» e non inventa (Scout T4, FIAT LUX, Neverlost)', () => {
  const natura = (id) => { const t = tabella(id); return t.slice(1).map((r) => r[colonna(t, 'Natura')]); };
  const va = (id) => { const t = tabella(id); return t.slice(1).map((r) => r[colonna(t, 'VA')]); };
  assert.deepEqual(natura('asa-scout-mk4'), ['—'], 'il manuale non dà la natura della M606');
  assert.deepEqual(va('asa-scout-mk4'), ['0'], 'M606: VA 0 (Armamenti 0.95)');
  assert.deepEqual(natura('asa-scout-t4'), ['—'], 'il cap. 10 non scrive la natura del Punisher dello Scout T4');
  assert.deepEqual(va('asa-scout-t4'), ['+1']);
  assert.deepEqual(natura('neverlost'), ['Naturale', 'Naturale', 'Naturale', 'Naturale'], 'la Neverlost: «Danno Naturale» nell’intestazione del manuale');
  assert.deepEqual(va('neverlost'), ['—', '—', '—', '—'], 'il manuale della Neverlost non dà un VA per arma');
});

test('«Attacca!» non legge le armi di bordo: il +1 non entra in nessun calcolo (lo dice il test, perché sia vero finché lo è)', () => {
  for (const f of ['../src/attacco.js', '../src/attacco-sintesi.js', '../src/ui/pannello-passi.js']) {
    const sorgente = readFileSync(new URL(f, import.meta.url), 'utf8');
    assert.doesNotMatch(sorgente, /profilo\.armi|\.va_arma|veicol/i, `${f}: se compare un riferimento ai veicoli, il +1 va guardato nel calcolo`);
  }
});
