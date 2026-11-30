import '../tools/guardia-subito.mjs'; // la guardia sulle cartelle vere, comunque si lanci il test
// Lotto 262 (30/11/2026) — A.313, punti Abilità e correzioni di Caratteristica (mail di Davide del 29/11).
//
// Le tre frasi: (1) le correzioni di Caratteristica aggiornano il VA attuale; (2) i punti spesi ai livelli precedenti restano validi;
// (3) per i punti nuovi vale il VA visibile quando si assegnano.
//
// Il caso è Dimitri (istantanea del 27/11, file del 26/11, livello 8): INT −2 e SAG +2 (26/10), FOR −1, DES +2 e CAR −1 (02/11).
// Com'era prima del lotto 262: (1) già così; (2) già così; (3) DIVERSO — per i punti nuovi l'avviso contava il massimo dei due conti
// (senza e con le correzioni), quindi con DES +2 un 5° punto su Armi da mischia (VA già al limite 11 per come lo vede il giocatore)
// non era segnalato. Corretto solo l'avviso del livello che si assegna; i livelli già scritti restano contati com'erano.
//
// Tutto in memoria: i file dell'istantanea non si scrivono.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { datiReali } from './helpers.js';
import { deserializzaPersonaggio } from '../src/character.js';
import { validaLivello, ricalcolaAvanzamento, calcolaSchedaPersonaggio } from '../src/avanzamento.js';

const { dati } = await datiReali();
const ISTANTANEA = 'F:/REPOS/mutant/istantanee/stato_2026-11-27_0015/personaggi/';
const testo = (() => {
  try { const f = readdirSync(ISTANTANEA).filter((x) => x.startsWith('Dimitri') && x.endsWith('.json')).sort().pop(); return f ? readFileSync(ISTANTANEA + f, 'utf8') : null; } catch { return null; }
})();
const SALTA = testo === null && 'istantanea del 27/11 non presente su questo PC';
const dimitri = () => deserializzaPersonaggio(testo);
const senzaCorrezioni = (p) => ({ ...p, creazione: { ...p.creazione, correzioniMaster: [] } });
const abilita = (p, nome) => calcolaSchedaPersonaggio(p, dati).abilita.find((a) => a.nome === nome);
/** Dimitri com'era al 7° livello, con il livello 8 da assegnare (come nella pagina «Sali di livello»). */
function alLivello8(puntiAbilita) {
  const p = dimitri();
  return { prima: { ...p, livelli: p.livelli.slice(0, 6) }, scelte: { ...p.livelli[6], puntiAbilita } };
}
const avvisiPunti = (puntiAbilita) => {
  const { prima, scelte } = alLivello8(puntiAbilita);
  return validaLivello(prima, scelte, dati, { procedi: true }).filter((e) => /^puntiAbilita\./.test(e.campo ?? ''));
};

test('frase 1 — «già così»: le correzioni di Caratteristica aggiornano il VA attuale', { skip: SALTA }, () => {
  const p = dimitri();
  const con = abilita(p, 'Scienza'), senza = abilita(senzaCorrezioni(p), 'Scienza');
  assert.equal(senza.mod - con.mod, 2, 'INT 9 → 7: il modificatore scende di 2');
  assert.equal(senza.totale - con.totale, 2, 'e il VA in scheda con lui: Scienza 13 → 11');
  const mis = abilita(p, 'Armi da mischia'), misSenza = abilita(senzaCorrezioni(p), 'Armi da mischia');
  assert.equal(mis.mod - misSenza.mod, 2, 'DES 5 → 7: il modificatore sale di 2');
  assert.equal(mis.totale - misSenza.totale, 2, 'Armi da mischia 9 → 11 (il limite della categoria è 11)');
});

test('frase 2 — «già così»: i punti dei livelli già scritti restano validi, anche quando la correzione arriva dopo', { skip: SALTA }, () => {
  const p = dimitri();
  const R = ricalcolaAvanzamento(p, dati).stato, R0 = ricalcolaAvanzamento(senzaCorrezioni(p), dati).stato;
  assert.deepEqual(R.inattivi, [], 'con le correzioni nessun punto speso è «da riassegnare»');
  // quelli del 4° livello (Percezione 2, Armi da lancio 2, Armi da guerra 1, Potere 1, Artefatti 1) contano uguale con e senza correzioni
  for (const n of ['Percezione', 'Armi da lancio', 'Armi da guerra', 'Potere', 'Artefatti']) {
    assert.equal(abilita(p, n).avanzamento, abilita(senzaCorrezioni(p), n).avanzamento, `${n}: stessi punti contati`);
  }
  // e i punti dell'8° livello su Tecnologia (2) e Rituali (1), che senza correzioni sarebbero stati «da riassegnare», con la INT corretta contano
  assert.deepEqual(R0.inattivi.map((x) => [x.abilita, x.punti]), [['Tecnologia', 2], ['Rituali', 1]]);
  assert.deepEqual(R.inattivi, []);
  // una correzione che arriva DOPO (DES +3 in più) non toglie punti già spesi: Armi da mischia 4 punti all'8° livello restano 4
  const dopo = dimitri();
  const des = dopo.creazione.correzioniMaster.find((c) => c.chiave === 'car:DES' && c.stato !== 'annullata');
  dopo.creazione = { ...dopo.creazione, correzioniMaster: [...dopo.creazione.correzioniMaster, { ...des, id: 'prova-a313', numero: 3 }] };
  assert.equal(abilita(dopo, 'Armi da mischia').avanzamento, 4, 'i 4 punti dell’8° livello restano contati');
  assert.deepEqual(ricalcolaAvanzamento(dopo, dati).stato.inattivi, [], 'nessun punto diventa «da riassegnare» a posteriori');
});

test('frase 3 — era «diverso», ora «già così»: per i punti nuovi vale il VA visibile quando si assegnano', { skip: SALTA }, () => {
  // 4 punti su Armi da mischia: il VA visibile arriva al limite (11) e non c'è niente da dire
  assert.deepEqual(avvisiPunti({ 'Armi da mischia': 4, Difese: 3 }), []);
  // 5 punti: il 5° non aumenta il VA che il giocatore vede (limite 11). Prima del lotto 262 non era segnalato, perché senza le correzioni
  // (DES 5, modificatore 0) sarebbe servito: ora lo si dice, con i numeri, e si procede comunque
  const cinque = avvisiPunti({ 'Armi da mischia': 5, Difese: 2 });
  assert.equal(cinque.length, 1);
  assert.equal(cinque[0].inattivi, 1);
  assert.match(cinque[0].problema, /Armi da mischia 5 punti su VA 7, il limite della categoria è 11 — 1 punto non aumenta il VA/);
  assert.equal(cinque[0].procedibile, true, 'un avviso, non un blocco (regola ferrea, lotto 241)');
  assert.equal(avvisiPunti({ 'Armi da mischia': 6, Difese: 1 })[0].inattivi, 2);
  // chi non ha correzioni non vede nessuna differenza: il conto è uno solo
  const { prima, scelte } = alLivello8({ 'Armi da mischia': 5, Difese: 2 });
  const nude = validaLivello(senzaCorrezioni(prima), scelte, dati, { procedi: true }).filter((e) => /^puntiAbilita\./.test(e.campo ?? ''));
  assert.deepEqual(nude, [], 'senza correzioni, 5 punti su Armi da mischia (DES 5) sono tutti utili');
});

test('A.313: la scheda dopo il 5° punto: il VA resta al limite e il punto è segnalato, i livelli già scritti non si ricalcolano', { skip: SALTA }, () => {
  const { prima, scelte } = alLivello8({ 'Armi da mischia': 5, Difese: 2 });
  const a = calcolaSchedaPersonaggio({ ...prima, livelli: [...prima.livelli, scelte] }, dati).abilita.find((x) => x.nome === 'Armi da mischia');
  assert.equal(a.totale, 11, 'il VA visibile non sale oltre il limite');
  // i file veri non si toccano: la stessa Dimitri riletta dall'istantanea è identica byte per byte
  assert.equal(readFileSync(ISTANTANEA + readdirSync(ISTANTANEA).filter((x) => x.startsWith('Dimitri') && x.endsWith('.json')).sort().pop(), 'utf8'), testo);
});
