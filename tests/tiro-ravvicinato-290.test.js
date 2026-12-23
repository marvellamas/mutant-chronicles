// Lotto 290 (23/12/2026), E&L del 15/12/2026 «Tiro Ravvicinato e Raffica ad Area», prima parte: a 1 Q il bersaglio è
// adiacente e il Tiro Ravvicinato è obbligatorio, salvo il Tiro a Bruciapelo quando ne ricorrono i requisiti; la sola
// adiacenza non equivale al Contatto; la prima fascia del tiro ordinario va da 2 a 10 Q senza penalità.
// (Giocatore §5.10 e §5.11, edizione 0.74; Armamenti §7.1.)
import '../tools/guardia-subito.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calcolaAttaccoDistanza, dichiarazioneDistanza, fasciaDistanza, vincoliDistanza } from '../src/attacco.js';
import { fasceDistanza } from '../src/attacco-sintesi.js';
import { datiReali } from './helpers.js';

const { dati } = await datiReali();
const arma = (abilita = 'Armi leggere', extra = {}) => ({
  uid: 'f', rif: 'armi_distanza:fucile-di-precisione', nome: 'Pistola', tipo: 'arma_distanza', abilita, va: 18, vaEffettivo: 18,
  scomposizione: [{ etichetta: `VA ${abilita}`, valore: 18, fonte: 'regole' }], danno: { una_mano: '1d6', due_mani: null }, mani: 1, ac: 1, gittataQ: 1500,
  modalita: ['S', 'RB', 'RM', 'RL', 'TR'], mirino: null, accessori: [], ...extra,
});
const pg = (liberi = []) => ({ scheda: { talentiLiberi: liberi.map((id) => ({ id })), classi: [{ talenti: [] }], azioni: { principali: 1 } }, sessione: { munizioni: { f: { colpi: 30, riserve: 0 } } } });
// l'arma della fotografia (la stessa di snap290: fucile 1d8+1)
const armaFoto = (abilita) => arma(abilita, { nome: 'Fucile', danno: { una_mano: '1d8+1', due_mani: null } });
const attacca = (a, d, liberi = []) => calcolaAttaccoDistanza(pg(liberi), a, d, dati);
const testo = (r) => r.promemoria.join(' ');

test('a 1 Q con un’arma da fuoco leggera il Tiro Ravvicinato è obbligatorio e si applica da sé: −2 VA e +3 danni', () => {
  const r = attacca(arma('Armi leggere'), { distanza: 1 });
  assert.equal(r.va_finale, 16);
  assert.equal(r.danno_per_colpo, '1d6+3');
  assert.equal(r.impossibile, null);
  assert.ok(r.provenienza.righe.some((x) => x.fonte === 'Tiro Ravvicinato' && x.valore === -2), 'la riga è nel «Calcolo»');
  assert.match(testo(r), /adiacente.*Tiro Ravvicinato è obbligatorio/);
});

test('con un’Arma media la penalità è −4; con Tiro Ravvicinato Migliorato 0 e −2, +5 danni', () => {
  assert.equal(attacca(arma('Armi medie'), { distanza: 1 }).va_finale, 14);
  const m = attacca(arma('Armi leggere'), { distanza: 1 }, ['tiro-ravvicinato-istintivo', 'tiro-ravvicinato-migliorato']);
  assert.deepEqual([m.va_finale, m.danno_per_colpo], [18, '1d6+5']);
});

test('a 2 Q, a 10 Q: nessun Tiro Ravvicinato e nessuna penalità di distanza; a 11 Q la fascia dopo (−2)', () => {
  for (const q of [2, 3, 10]) {
    const r = attacca(arma('Armi leggere'), { distanza: q });
    assert.deepEqual([r.va_finale, r.danno_per_colpo, r.impossibile], [18, '1d6', null], `${q} Q`);
    assert.ok(!r.provenienza.righe.some((x) => x.fonte === 'Tiro Ravvicinato'), `${q} Q`);
  }
  assert.equal(attacca(arma('Armi leggere'), { distanza: 11 }).va_finale, 16);
  assert.equal(fasciaDistanza(2, dati).va, 0);
  assert.equal(fasciaDistanza(10, dati).va, 0);
  assert.equal(fasciaDistanza(11, dati).va, -2);
});

test('a 2 Q il Tiro Ravvicinato scelto a mano non è ammesso (prima era «entro 3 Q»)', () => {
  const v = vincoliDistanza(pg(), arma('Armi leggere'), dichiarazioneDistanza({ distanza: 2 }), dati);
  assert.match(v.ravvicinato, /adiacente \(1 Q\)/);
  assert.match(attacca(arma('Armi leggere'), { distanza: 3, ravvicinato: true }).impossibile.motivo, /adiacente/);
});

test('Tiro a Bruciapelo a 1 Q con i requisiti: danno ×2, nessun Tiro Ravvicinato aggiunto (−2 e +3 non si applicano)', () => {
  const r = attacca(arma('Armi leggere'), { distanza: 1, bruciapelo: true, bersaglio: { ignaro: true } });
  assert.deepEqual([r.va_finale, r.danno_per_colpo, r.impossibile], [18, '(1d6) ×2', null]);
  assert.ok(!r.provenienza.righe.some((x) => x.fonte === 'Tiro Ravvicinato'));
});

test('Bruciapelo senza i requisiti (bersaglio consapevole): avviso sui requisiti, il Tiro Ravvicinato non scatta da solo', () => {
  const r = attacca(arma('Armi leggere'), { distanza: 1, bruciapelo: true });
  assert.match(r.impossibile.motivo, /ignaro, immobilizzato o incapace di reagire/);
  assert.ok(!r.provenienza.righe.some((x) => x.fonte === 'Tiro Ravvicinato'));
});

test('la sola adiacenza non è Contatto: senza la dichiarazione il Bruciapelo non c’è, e la scheda lo dice', () => {
  const r = attacca(arma('Armi leggere'), { distanza: 1 });
  assert.match(testo(r), /sola adiacenza non equivale al Contatto/);
  assert.doesNotMatch(r.danno_per_colpo, /×2/);
  assert.match(vincoliDistanza(pg(), arma(), dichiarazioneDistanza({ distanza: 2 }), dati).bruciapelo, /Contatto \(a 1 Q: la sola adiacenza non basta\)/);
});

test('tiro ordinario a 1 Q: nessun blocco, l’avviso c’è (e al tavolo diventa «Spara comunque» con la riga nel diario) e i numeri sono quelli del tiro ordinario', () => {
  const r = attacca(arma('Armi leggere'), { distanza: 1, ordinarioA1Q: true });
  assert.match(r.impossibile.motivo, /A 1 Q il bersaglio è adiacente e il Tiro Ravvicinato è obbligatorio/);
  assert.match(r.impossibile.motivo, /decide il Direttore|il Direttore lo decide/);
  assert.deepEqual([r.va_finale, r.danno_per_colpo], [18, '1d6']);
});

test('a 1 Q dove il Tiro Ravvicinato non è ammesso (Raffica Media, Tiro Mirato): avviso col motivo, nessun numero inventato', () => {
  const raf = attacca(arma('Armi leggere'), { distanza: 1, modalita: 'RM' });
  assert.match(raf.impossibile.motivo, /obbligatorio.*non è ammesso: Tiro Ravvicinato si usa solo con/);
  assert.equal(raf.danno_per_colpo, '1d6');
  const mir = attacca(arma('Armi leggere'), { distanza: 1, mirato: true });
  assert.match(mir.impossibile.motivo, /non si combina con/);
});

test('Armi pesanti e da lancio a 1 Q: il manuale non dà il Tiro Ravvicinato, nessun avviso e nessun numero (resta un promemoria)', () => {
  for (const ab of ['Armi pesanti', 'Armi da lancio']) {
    const r = attacca(arma(ab), { distanza: 1 });
    assert.equal(r.impossibile, null, ab);
    assert.equal(r.va_finale, 18, ab);
    assert.match(testo(r), /Armi leggere e medie.*decide il Direttore/, ab);
  }
});

test('il tiro ravvicinato dichiarato a mano a 1 Q dà lo stesso risultato del tiro che scatta da solo', () => {
  const da = attacca(arma('Armi leggere'), { distanza: 1 });
  const mano = attacca(arma('Armi leggere'), { distanza: 1, ravvicinato: true });
  assert.deepEqual([da.va_finale, da.danno_per_colpo], [mano.va_finale, mano.danno_per_colpo]);
});

test('l’interfaccia: i pulsanti di distanza hanno «1 Q» (adiacente) e poi «2–10 Q»', () => {
  const f = fasceDistanza({ gittataQ: 40 }, dati);
  assert.deepEqual(f.map((x) => x.etichetta), ['1 Q', '2–10 Q', '11–20 Q', '21–40 Q']);
  assert.equal(f[0].q, 1);
});

test('gli attacchi esistenti fuori da questi casi producono gli stessi risultati di prima (966 casi, fotografia del 23/12/2026)', () => {
  // fotografia scritta con il codice di HEAD (prima del lotto 290): 3 abilità × 8 distanze da 2 a 100 Q × 4 modalità × 2 serie di
  // Talenti × 5 situazioni, più i casi a 1 Q che già prima applicavano il Tiro Ravvicinato o il Bruciapelo a mano
  const prima = JSON.parse(readFileSync(new URL('./fixtures/attacco-distanza-prima-290.json', import.meta.url), 'utf8'));
  const abil = ['Armi leggere', 'Armi medie', 'Armi pesanti'];
  const tal = [[], ['tiro-ravvicinato-istintivo', 'tiro-ravvicinato-migliorato']];
  const base = [{}, { mirato: true }, { movimento: 'corsa' }, { bersaglio: { copertura: 'leggera', impegnato: true } }, { bersaglio: { aTerra: true } }];
  let n = 0;
  const confronta = (chiave, r) => {
    const ora = JSON.parse(JSON.stringify([r.va_finale, r.danno_per_colpo, r.impossibile?.motivo ?? null, ...(chiave.startsWith('1Q') ? [] : [r.azioni_principali, r.munizioni]), r.provenienza.righe.map((x) => [x.fonte, x.valore])]));
    const era = prima[chiave];
    assert.deepEqual(ora, era, chiave);
    n++;
  };
  for (const a of abil) for (const q of [2, 3, 5, 10, 11, 20, 40, 100]) for (const m of ['S', 'RB', 'RM', 'RL']) for (const [ti, t] of tal.entries()) for (const [bi, b] of base.entries()) {
    confronta(`${a}|${q}|${m}|t${ti}|b${bi}`, attacca(armaFoto(a), { distanza: q, modalita: m, ...b }, t));
  }
  for (const a of ['Armi leggere', 'Armi medie']) for (const [nome, d] of [['rav', { ravvicinato: true }], ['bruc-ignaro', { bruciapelo: true, bersaglio: { ignaro: true } }], ['tiImpegna', { bersaglio: { tiImpegna: true } }]]) {
    const r = attacca(armaFoto(a), { distanza: 1, ...d });
    confronta(`1Q|${a}|${nome}`, r);
  }
  assert.equal(n, 966);
});
