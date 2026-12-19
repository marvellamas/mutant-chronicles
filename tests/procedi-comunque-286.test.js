import '../tools/guardia-subito.mjs'; // la guardia sulle cartelle vere, comunque si lanci il test
// Lotto 286 (19/12/2026), parte 2 — quando compare la finestrella «Procedi comunque» alla conferma di un livello.
//
// Davide, prova 5 del 17/12: Dimitri è passato da 18/20 a 20/20 incantesimi, ha premuto «Conferma il livello 8» ed è salito
// direttamente, senza la finestrella. Il documento «Test e nuove Features per Davide» diceva che sarebbe comparsa: era la frase
// a essere falsa, non l'app. La finestrella («Avvisi: salita al … livello», src/ui/app.js → `conferma`) compare **solo** quando
// `validaLivello` restituisce almeno un avviso (`procedibile`) e il giocatore non ha già detto «Procedi comunque» all'apertura
// della salita. Con 20/20 e il resto in regola non c'è niente da avvisare: si sale in un tocco, com'è voluto (regola di
// Marcello del 23/11, lotto 241: l'app avvisa quando c'è qualcosa da dire, non fa passi in più).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { datiReali } from './helpers.js';
import { deserializzaPersonaggio } from '../src/character.js';
import { validaLivello } from '../src/avanzamento.js';

const { dati } = await datiReali();
const dimitri = deserializzaPersonaggio(readFileSync(new URL('./fixtures/dimitri-225/Dimitri-Orlav_liv7_2026-11-11.json', import.meta.url), 'utf8'));
const pers = { creazione: dimitri.creazione, livelli: dimitri.livelli };
const DUE = ['Ampliare Sensi', 'Barriera Mentale'];
// una salita completa e in regola: Specializzazione scelta, sette punti su sette Abilità dove contano, incantesimi a quota
const completa = (extra = {}) => ({
  grado: { classe: 'Tecnomante' }, tiroPV: { valore: 3, origine: 'manuale' }, tiroPM: { valore: 2, origine: 'manuale' },
  specializzazione: { id: 'specializzazione-pistole' }, incantesimi: DUE,
  puntiAbilita: { 'Armi leggere': 1, 'Armi medie': 1, 'Armi pesanti': 1, 'Armi da guerra': 1, Occultismo: 1, Rituali: 1, Atletica: 1 },
  ...extra,
});
const campi = (v) => validaLivello(pers, v, dati).map((e) => e.campo);

test('con 20/20 e il resto in regola la conferma non ha avvisi: la finestrella non compare, e va bene così', () => {
  assert.deepEqual(validaLivello(pers, completa(), dati), [], 'nessun avviso: «Conferma il livello 8» sale subito');
});

test('la finestrella compare invece se qualcosa non torna: oltre la quota, Specializzazione mancante, punti non assegnati', () => {
  assert.ok(campi(completa({ incantesimi: [...DUE, 'Muro Elementale'] })).includes('incantesimi'), '21 su 20: avviso');
  const senzaSpec = completa(); delete senzaSpec.specializzazione;
  assert.ok(campi(senzaSpec).includes('specializzazione'), 'senza Specializzazione: avviso');
  assert.ok(campi(completa({ puntiAbilita: {} })).includes('puntiAbilita'), 'punti liberi non assegnati: avviso');
  assert.ok(campi(completa({ incantesimi: DUE.slice(0, 1) })).includes('incantesimi'), '19 su 20: avviso (ne mancano)');
  for (const e of validaLivello(pers, completa({ incantesimi: [...DUE, 'Muro Elementale'] }), dati)) assert.equal(e.procedibile, true, 'sono avvisi, non blocchi');
});

test('nel codice la finestrella dipende solo da questa condizione (avvisi presenti e «Procedi comunque» non già detto all’apertura)', () => {
  const app = readFileSync(new URL('../src/ui/app.js', import.meta.url), 'utf8');
  assert.match(app, /if \(avvisiSalita\.length && !bozza\.procedi\) \{\s*\n\s*const livelloNuovo = 2 \+ stato\.livelli\.length;\s*\n\s*const ok = await chiedi\(\{ titolo: `Avvisi: salita/, 'la finestrella della salita');
  assert.match(app, /const avvisiSalita = errLivello\.filter\(\(e\) => e\.procedibile\);/);
  // all'apertura («Sali al livello N») la stessa parola, detta una volta, vale per la conferma: `procedi: true` zittisce la seconda
  assert.match(app, /stato\.sali = bozzaSalita\(forza \? \{ procedi: true \} : \{\}\)/);
});
