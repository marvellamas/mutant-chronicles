import '../tools/guardia-subito.mjs'; // la guardia sulle cartelle vere, comunque si lanci il test
// Lotto 265, parte A — un giocatore che entra a scontro iniziato.
//
// La guida del 264 aveva trovato che un giocatore spuntato in «Chi è al tavolo» dopo «Nuovo scontro al volo» non entrava nello scontro. Il comando
// nuovo (`aggiungiPgAlTavolo`, «Aggiungi i giocatori spuntati allo scontro») lo fa entrare con i valori della sua scheda, «da tirare». Quello che non
// deve mai succedere, ed è quello che il test tiene fermo: l'Iniziativa già tirata degli altri, l'ordine, il turno e il Round restano com'erano — anche
// dopo che il nuovo ha tirato, e anche se tira più alto di chi è di turno —; un giocatore già dentro non si duplica; a metà Round entra lo stesso.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { datiReali } from './helpers.js';
import { nuovoScontro, registraTiro, avanti, ordineIniziativa, diTurno, aggiungiPgAlTavolo, pgFuoriDalloScontro, momentoStrano, aggiungiPartecipante } from '../src/scontro.js';

const { dati } = await datiReali();
const T0 = new Date('2026-12-01T20:00:00Z');
const pg = (chiave, ini, des = 6, int = 5) => ({ chiave, nome: chiave, iniziativa: ini, des, int });
const tiro = (valore) => ({ valore, origine: 'manuale' });

/** Tre giocatori che hanno tirato (Ada 14, Bea 12, Cleo 6) e uno scontro già andato avanti di un turno: di turno è Bea. */
function scontroAvviato() {
  let s = nuovoScontro({ id: 'scontro-prova', nome: 'Prova', pg: [pg('Ada', 5), pg('Bea', 4), pg('Cleo', 2)], adesso: T0 });
  s = registraTiro(s, 'pg:Ada', 'd10', tiro(9), dati, T0);
  s = registraTiro(s, 'pg:Bea', 'd10', tiro(8), dati, T0);
  s = registraTiro(s, 'pg:Cleo', 'd10', tiro(4), dati, T0);
  return avanti(s, T0);
}
const ids = (s) => ordineIniziativa(s).ordinati.map((p) => p.id);
const congelato = (s) => JSON.stringify({ ordine: ids(s), tiri: s.partecipanti.filter((p) => p.d10).map((p) => [p.id, p.d10, p.base]), turno: s.turno, round: s.round, di: diTurno(s)?.id });

test('un giocatore che entra a metà non cambia né l’Iniziativa degli altri, né l’ordine, né il turno, né il Round', () => {
  const s = scontroAvviato();
  assert.equal(diTurno(s).id, 'pg:Bea', 'si parte da un turno già avanzato');
  const prima = congelato(s);
  const { scontro, aggiunti, gia } = aggiungiPgAlTavolo(s, [pg('Dario', 3, 7, 6)], T0);
  assert.deepEqual([aggiunti, gia], [['Dario'], []]);
  assert.equal(congelato(scontro), prima, 'ordine, tiri, turno e Round identici a prima');
  const dario = scontro.partecipanti.find((p) => p.id === 'pg:Dario');
  assert.deepEqual([dario.tipo, dario.lato, dario.base, dario.d10, dario.des, dario.int], ['pg', 'alleato', 3, null, 7, 6], 'con i valori della scheda, «da tirare»');
  assert.ok(ordineIniziativa(scontro).daTirare.some((p) => p.id === 'pg:Dario'), 'sta in «Da tirare»');
  assert.match(scontro.registro.at(-1).testo, /Entra a scontro iniziato: Dario/);
});

test('anche dopo che il nuovo ha tirato, più alto di tutti, chi è di turno resta di turno', () => {
  const s = scontroAvviato();
  const { scontro } = aggiungiPgAlTavolo(s, [pg('Dario', 6)], T0);
  const dopo = registraTiro(scontro, 'pg:Dario', 'd10', tiro(10), dati, T0); // 16: in cima a tutti
  assert.equal(ids(dopo)[0], 'pg:Dario', 'entra nell’ordine al suo posto');
  assert.equal(diTurno(dopo).id, 'pg:Bea', 'il turno in corso non è cambiato');
  assert.equal(dopo.round, s.round);
});

test('un giocatore già dentro non si duplica (un record solo), nemmeno se la lista lo ripete', () => {
  const s = scontroAvviato();
  const { scontro, aggiunti, gia } = aggiungiPgAlTavolo(s, [pg('Ada', 5), pg('Dario', 3), pg('Dario', 3)], T0);
  assert.deepEqual(aggiunti, ['Dario']);
  assert.deepEqual(gia, ['Ada']);
  assert.equal(scontro.partecipanti.filter((p) => p.id === 'pg:Ada').length, 1);
  assert.equal(scontro.partecipanti.filter((p) => p.id === 'pg:Dario').length, 1);
  // di nuovo con gli stessi: niente cambia, e niente riga nuova
  const ancora = aggiungiPgAlTavolo(scontro, [pg('Ada', 5), pg('Dario', 3)], T0);
  assert.equal(ancora.scontro, scontro);
  assert.deepEqual(ancora.aggiunti, []);
});

test('nessun blocco: a metà Round entra lo stesso, e il momento strano si riconosce (per l’avviso al Direttore)', () => {
  const nuovo = nuovoScontro({ id: 'scontro-x', nome: 'X', pg: [pg('Ada', 5)], adesso: T0 });
  assert.equal(momentoStrano(nuovo), false, 'a inizio scontro entrare è normale');
  let s = scontroAvviato();
  for (let i = 0; i < 4; i++) s = avanti(s, T0); // Round 2
  assert.equal(momentoStrano(s), true);
  const { scontro, aggiunti } = aggiungiPgAlTavolo(s, [pg('Dario', 3)], T0);
  assert.deepEqual(aggiunti, ['Dario']);
  assert.equal(scontro.round, s.round);
});

test('pgFuoriDalloScontro dice chi manca, e «Aggiungi partecipante a mano» resta com’è', () => {
  const s = scontroAvviato();
  assert.deepEqual(pgFuoriDalloScontro(s, [pg('Ada', 5), pg('Dario', 3)]).map((p) => p.nome), ['Dario']);
  const manuale = aggiungiPartecipante(s, { nome: 'Passante', base: 3, lato: 'alleato' }, T0);
  assert.equal(manuale.partecipanti.at(-1).tipo, 'manuale');
  assert.equal(manuale.partecipanti.at(-1).provvisorio, true);
});

test('durante l’Iniziativa iniziale chi tira più alto va ancora in cima (la stabilità vale solo a ordine completo)', () => {
  let s = nuovoScontro({ id: 'scontro-y', nome: 'Y', pg: [pg('Ada', 5), pg('Bea', 4)], adesso: T0 });
  s = registraTiro(s, 'pg:Ada', 'd10', tiro(1), dati, T0);
  s = registraTiro(s, 'pg:Bea', 'd10', tiro(10), dati, T0);
  assert.equal(diTurno(s).id, 'pg:Bea');
});
