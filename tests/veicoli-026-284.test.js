import '../tools/guardia-subito.mjs'; // la guardia sulle cartelle vere, comunque si lanci il test
// Lotto 284 — Veicoli 0.26: il catalogo resta coerente col manuale corrente, e ciò che la 0.26 dice del FIAT LUX e della
// Neverlost NON è stato scritto (mezzi registrati dei sette: si aspetta il Direttore; docs/diff-veicoli-0-25-0-26.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { datiReali } from './helpers.js';
import { testoManuale } from '../tools/manuali.mjs';
import { leggiSchede, confronta } from '../tools/importa-veicoli.mjs';

const { dati } = await datiReali();
const profili = dati.veicoli.profili;
const profilo = (id) => profili.find((p) => p.id === id);
const TESTO = testoManuale('veicoli');
const SCHEDA_MK4 = readFileSync(new URL('../docs/manuali-txt/asa-scout-mk4-0.6.md', import.meta.url), 'utf8');
const RIGHE = TESTO.split(/\r?\n/).map((r) => r.replace(/\s+/g, ' ').trim());
const riga = (re) => RIGHE.find((r) => re.test(r));
const cr = (n) => n.toLocaleString('de-DE'); // 126510 → «126.510»

test('il manuale corrente è la 0.26 e i profili che il lettore legge non hanno scarti', () => {
  assert.match(TESTO.slice(0, 600), /EDIZIONE 0\.26/);
  assert.deepEqual(confronta(leggiSchede(TESTO), profili).scarti, []);
});

test('il §18.8 dice quello che il confronto elenca (righe citate dal manuale)', () => {
  for (const re of [
    /^Berlina: 20\.000 cr, Comune\./,
    /^Neverlost: 300 \/ 50 \/ 350 t\./,
    /^Shuttle: 12 \/ 2 \/ 14 t\. Mercantile: 240 \/ 200 \/ 440 t\./,
    /^Corvetta: 350 \/ 30 \/ 380 t\./,
    /^Shuttle commerciale: MAN 0\. Mercantile: Qualità Non comune, PS Integrità 12\./,
    /Monocaccia: 150\.000 cr, Rara\./,
    /^FIAT LUX: valore stimato 200\.000 cr, Fuori produzione\. Neverlost: valore stimato 10\.000\.000 cr, Unica\./,
  ]) assert.ok(riga(re), `riga non trovata: ${re}`);
});

// I dieci profili: il prezzo che il catalogo dà è scritto nel manuale corrente (la Neverlost non ha prezzo). Lo Scout MK4
// del FIAT LUX prende il suo dalla scheda tecnica ASA 0.6, non dal Manuale dei Veicoli (lotto 237).
test('i dieci profili del catalogo: ogni prezzo si legge nella 0.26 (lo Scout MK4 nella sua scheda)', () => {
  assert.equal(profili.length, 10);
  for (const p of profili) {
    if (p.id === 'neverlost') { assert.equal(p.prezzo_cr, null); continue; }
    const fonte = p.id === 'asa-scout-mk4' ? SCHEDA_MK4 : TESTO;
    assert.ok(fonte.includes(cr(p.prezzo_cr)), `${p.id}: ${cr(p.prezzo_cr)} non è nel testo da cui viene`);
  }
  assert.equal(profilo('autovettura-civile').reperibilita, 'Comune'); // §18.8 «Berlina … Comune»
  assert.equal(profilo('autovettura-civile').prezzo_cr, 20000);
});

/** Ciò che la 0.26 dà per i mezzi dei sette e che nessuno ha ancora deciso di scrivere. */
function scrittiSenzaDecisione(elenco) {
  const fiat = elenco.find((p) => p.id === 'asa-scout-mk4');
  const nave = elenco.find((p) => p.id === 'neverlost');
  return [
    fiat.reperibilita !== 'Rara' && 'FIAT LUX: reperibilità',
    fiat.prezzo_cr !== 126510 && 'FIAT LUX: prezzo',
    'valore_stimato_cr' in fiat && 'FIAT LUX: valore stimato',
    nave.massa_kg !== undefined && 'Neverlost: massa',
    nave.reperibilita !== null && 'Neverlost: reperibilità',
    'valore_stimato_cr' in nave && 'Neverlost: valore stimato',
  ].filter(Boolean);
}

test('FIAT LUX e Neverlost: nel catalogo non è entrato niente della 0.26', () => {
  assert.deepEqual(scrittiSenzaDecisione(profili), []);
});

test('mutante: se uno di quei valori finisse nel catalogo, il controllo lo vede', () => {
  const sporco = structuredClone(profili);
  sporco.find((p) => p.id === 'asa-scout-mk4').valore_stimato_cr = 200000;
  sporco.find((p) => p.id === 'neverlost').massa_kg = 300000;
  assert.deepEqual(scrittiSenzaDecisione(sporco), ['FIAT LUX: valore stimato', 'Neverlost: massa']);
  const scarto = structuredClone(profili);
  scarto.find((p) => p.id === 'autovettura-civile').prezzo_cr = 21000;
  assert.equal(confronta(leggiSchede(TESTO), scarto).scarti.length, 1);
});
