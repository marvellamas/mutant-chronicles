import '../tools/guardia-subito.mjs'; // la guardia sulle cartelle vere, comunque si lanci il test
// Lotto 262 (30/11/2026) — A.314: le cariche della CyberArma (mail di Davide del 29/11, docs/mail-davide-2026-11-29.md).
//
// «L'esemplare attuale di Dimitri usa 2 PM personali per 10 round. Le conversioni alternative sono una riserva da 10 CM del colore del
// focalizzatore o un NeC rosso da 5 cariche. Ogni CM o carica intera alimenta la lama per 10 round consecutivi.» I dati avevano i due
// numeri scambiati (5 CM e 10 cariche). Tre cose da tenere ferme:
//  1. i numeri non tornano scambiati (letti dai dati, non scritti nel codice);
//  2. una CyberArma convertita non mostra e non chiede PM: mostra 1 CM, o 1 carica, per 10 Round (e senza una riserva registrata non ferma);
//  3. Dimitri, a PM personali, non cambia: stesso esemplare, 2 PM per 10 Round, nessuna voce in più, nessun cristallo rimontato.
// I file veri non si scrivono: istantanea del 27/11 letta, lavoro in memoria.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { installaDomFinto } from './dom-finto.js';
import { datiReali } from './helpers.js';
import { preparaTab } from '../src/stampa.js';
import { deserializzaPersonaggio, normalizza } from '../src/character.js';
import { massimiSessione, allineaSessione, attivaArmaSessione, modificaSessione, penalitaSessione } from '../src/sessione.js';
import { testoAttivazione, statoAttivazioneArma } from '../src/attivazione-arma.js';
import { capacitaConversione, applicaAlimentazioneEsemplare, usoPerClasseDellaVoce, rigaAlimentazione } from '../src/cyberarma.js';

installaDomFinto();
globalThis.localStorage ??= { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const { renderTab, tabFissi } = await import('../src/ui/tab.js');
const { dati } = await datiReali();
const json = (f) => JSON.parse(readFileSync(new URL(`../data/equipaggiamento/${f}.json`, import.meta.url), 'utf8'));
const ISTANTANEA = 'F:/REPOS/mutant/istantanee/stato_2026-11-27_0015/personaggi/';
const dimitriTesto = (() => {
  try { const f = readdirSync(ISTANTANEA).filter((x) => x.startsWith('Dimitri') && x.endsWith('.json')).sort().pop(); return f ? readFileSync(ISTANTANEA + f, 'utf8') : null; } catch { return null; }
})();
const SALTA = dimitriTesto === null && 'istantanea del 27/11 non presente su questo PC';

/** Dimitri com'è nel file; con `conversione` la voce Verde è la stessa voce (stesso uid) con l'alimentazione convertita. */
function stato({ conversione = null, PM = null } = {}) {
  const p = deserializzaPersonaggio(dimitriTesto);
  const base = normalizza(p.creazione, dati).scelte;
  let equipaggiamento = base.equipaggiamento;
  if (conversione) {
    equipaggiamento = equipaggiamento.map((v) => {
      if (v.rif !== 'armi:cyberarma-verde') return v;
      const esito = applicaAlimentazioneEsemplare(v, conversione, dati, { quando: '2026-11-30T10:00:00Z', da: 'prova', motivo: null });
      assert.ok(!esito.errore, esito.errore);
      return esito.voce;
    });
  }
  const creazione = { ...base, equipaggiamento };
  const riposo = preparaTab({ creazione, livelli: p.livelli }, dati);
  const massimi = massimiSessione(riposo.scheda, creazione, dati);
  let sessione = allineaSessione(p.sessione, massimi);
  if (PM !== null) sessione = modificaSessione(sessione, { pmAttuali: PM }, massimi);
  return { p, creazione, massimi, sessione };
}
const voceVerde = (s) => s.creazione.equipaggiamento.find((v) => v.rif === 'armi:cyberarma-verde');
function tabDi(s) {
  const tab = preparaTab({ creazione: s.creazione, livelli: s.p.livelli }, dati, { sessione: s.sessione });
  tab.tab = tabFissi(tab.tab);
  const chiamate = [];
  const azioni = new Proxy({}, { get: (_, nome) => (...a) => { chiamate.push([nome, ...a]); } });
  const ctx = { dati, tab, attiva: 'combattimento', scelte: s.creazione, livelli: s.p.livelli, sessione: s.sessione, massimi: s.massimi, penalita: penalitaSessione(s.sessione, dati), posizione: 'alto', larghezza: 'pieno',
    sfondi: [], passi: { background: 0, equipaggiamento: 8 }, ui: {}, azioni, chiamate, partecipanti: [], chi: {}, server: false };
  return { ctx, tab, chiamate };
}
const armaDi = (s) => tabDi(s).tab.scheda.equipaggiamento.armi.find((a) => a.uid === voceVerde(s).uid);
function resa(ctx) {
  const radice = document.createElement('div');
  radice.append(...renderTab(ctx).filter(Boolean));
  return radice.tutti();
}
const testo = (n) => n.textContent;
const attivaDi = (s) => resa(tabDi(s).ctx).find((n) => n.tagName === 'BUTTON' && /^Attiva/.test(n.textContent));
const uso = (s) => testoAttivazione({ uso_per_classe: armaDi(s).usoPerClasse }, tabDi(s).tab.scheda, s.sessione, voceVerde(s).uid);

test('A.314: i numeri non tornano scambiati — 10 CM e 5 cariche, letti dai dati', () => {
  assert.deepEqual(capacitaConversione('riserva_cm', dati), { n: 10, unita: 'CM', rif: 'armi:cyberarma-batteria-verde' });
  assert.deepEqual(capacitaConversione('nec', dati), { n: 5, unita: 'cariche', rif: 'armi:cyberarma-nec' });
  // la fonte è nei dati e non nel codice: se qualcuno rimette 5 CM o 10 cariche nei dati il test lo vede da qui
  const riga = json('artefatti').artefatti_catalogo.find((x) => x.rif === 'armi:cyberarma-batteria-verde');
  assert.equal(riga.contenitore.capacita_cm, 10);
  assert.equal(json('armi').oggetti.find((o) => o.id === 'cyberarma-nec').alimentazione.usi, 5);
  // una CM o una carica intera per 10 Round: 100 e 50 Round di autonomia
  assert.equal(capacitaConversione('riserva_cm', dati).n * 10, 100);
  assert.equal(capacitaConversione('nec', dati).n * 10, 50);
  // A.314 è risolta: nessun testo dell'app dice più che aspetta
  for (const [id, n, u] of [['riserva_cm', 10, 'CM'], ['nec', 5, 'cariche']]) {
    const r = rigaAlimentazione(applicaAlimentazioneEsemplare({ rif: 'armi:cyberarma-verde' }, id, dati).voce, dati);
    assert.doesNotMatch(r.testo, /in attesa/);
    assert.match(r.testo, new RegExp(`capacità ${n} ${u}`));
  }
});

test('A.314: gli oggetti che NON sono la riserva di conversione restano come sono (NEC Rosso 10, Anello, prezzi del manuale)', () => {
  assert.equal(json('armi').oggetti.find((o) => o.id === 'cyberarma-nec').alimentazione.nec, 'nec:nec-rosso-10', 'il riferimento non si è inventato un NEC Rosso da 5');
  assert.ok(json('nec').oggetti.some((o) => o.id === 'nec-rosso-10'), 'il NEC Rosso 10 del catalogo (A.237) esiste ancora');
  const anello = json('artefatti').oggetti.find((o) => o.id === 'anello-di-rigenerazione-9');
  assert.equal(anello.artefatto.contenitore.capacita_cm, 5, 'l’Anello con Rigenerazione 9 ha la sua riserva da 5 CM (Magia §25.4)');
  const mod = json('armi').oggetti.find((o) => o.id === 'cyberarma').modifiche;
  assert.deepEqual([mod.riserva_cm_5.cr, mod.riserva_cm_10.cr], [2000, 4000], 'i prezzi del manuale per 5 e 10 CM non si toccano');
});

test('una CyberArma convertita a riserva di CM mostra 1 CM per 10 Round, non PM (stessa voce, stesso uid)', { skip: SALTA }, () => {
  const s = stato({ conversione: 'riserva_cm' });
  assert.equal(voceVerde(s).uid, voceVerde(stato()).uid, 'è la stessa voce, non una seconda');
  const u = uso(s);
  assert.deepEqual([u.costo, u.cm, u.pm, u.round], ['1 CM', 1, null, 10]);
  const b = attivaDi(s);
  assert.ok(b, 'il pulsante Attiva c’è');
  assert.match(testo(b), /1 CM/);
  assert.doesNotMatch(testo(b), /PM/, 'una conversione non offre «Attiva (−2 PM)»');
  assert.ok(armaDi(s).usoPerClasse.classi.every((c) => c.pm == null), 'nessuna riga dell’uso chiede PM personali');
});

test('una CyberArma convertita a NeC mostra 1 carica per 10 Round, non PM', { skip: SALTA }, () => {
  const s = stato({ conversione: 'nec' });
  const u = uso(s);
  assert.deepEqual([u.nec, u.pm, u.round], [1, null, 10]);
  assert.match(u.costo, /1 carica/);
  const b = attivaDi(s);
  assert.ok(b);
  assert.doesNotMatch(testo(b), /PM/);
});

test('convertita e senza riserva registrata: con «Procedi comunque» si attiva (nessun blocco) e i PM personali non si toccano', { skip: SALTA }, () => {
  const s = stato({ conversione: 'riserva_cm', PM: 24 });
  const u = uso(s);
  assert.equal(attivaArmaSessione(s.sessione, voceVerde(s).uid, u, s.massimi), null, 'senza «Procedi comunque» la funzione non scrive');
  const forzata = attivaArmaSessione(s.sessione, voceVerde(s).uid, u, s.massimi, { forza: true });
  assert.ok(forzata, 'con «Procedi comunque» si attiva lo stesso');
  assert.equal(forzata.pmAttuali, 24, 'i PM personali non si pagano per una CyberArma convertita');
  assert.equal(statoAttivazioneArma(forzata, voceVerde(s).uid).rimasti, 10);
});

test('Dimitri non cambia: PM personali, 2 PM per 10 Round, 24 → 22, stesso esemplare, nessuna voce in più, nessun cristallo rimontato', { skip: SALTA }, () => {
  const s = stato({ PM: 24 });
  const v = voceVerde(s);
  assert.equal(v.esemplare?.alimentazione, undefined, 'nel file di Dimitri non c’è nessuna conversione');
  assert.equal(s.creazione.equipaggiamento.filter((x) => /cyberarma/.test(x.rif)).length, 1, 'una sola CyberArma');
  const def = dati.equipaggiamento.file.armi.oggetti.find((o) => o.id === 'cyberarma-verde');
  assert.deepEqual(armaDi(s).usoPerClasse, def.uso_per_classe, 'l’uso è quello della voce, identico a prima');
  assert.equal(usoPerClasseDellaVoce(v, def, dati), def.uso_per_classe);
  const u = uso(s);
  assert.deepEqual([u.costo, u.pm, u.cm, u.nec, u.round], ['2 PM', 2, null, null, 10]);
  assert.match(testo(attivaDi(s)), /Attiva \(−2 PM\)/);
  const dopo = attivaArmaSessione(s.sessione, v.uid, u, s.massimi);
  assert.equal(dopo.pmAttuali, 22);
  assert.equal(statoAttivazioneArma(dopo, v.uid).rimasti, 10);
  assert.equal(v.rif, 'armi:cyberarma-verde', 'il cristallo è sempre il Verde del file');
});

test('un’arma che non è una CyberArma ha l’uso della sua voce, qualunque cosa dica un esemplare', () => {
  const finta = { rif: 'armi:spada-lunga', esemplare: { alimentazione: { id: 'nec', conversione: 'nec' } } };
  assert.equal(usoPerClasseDellaVoce(finta, { uso_per_classe: 'X' }, dati), 'X');
  assert.equal(usoPerClasseDellaVoce(finta, {}, dati), null);
});
