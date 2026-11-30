import '../tools/guardia-subito.mjs'; // la guardia sulle cartelle vere, comunque si lanci il test
// Lotto 261 (30/11/2026) — la CyberArma Verde di Dimitri si attiva, e la stessa arma compare in tre viste.
//
// Il collaudo di Davide (mail del 29/11, `docs/mail-davide-2026-11-29.md`): si parte da 24 PM; una pressione di «Attiva» li porta a
// 22, manifesta la lama per 10 Round e mostra «Termina»; a lama manifesta il Verde dà +1 al VA di attacco, +1 al VA di parata e
// +1 al danno, **una sola volta**; «Attiva» si raggiunge da Combattimento e da Inventario, e la **stessa** arma (non una
// seconda) compare in Artefatti.
//
// La causa trovata (una sola, nei dati): le cinque voci per colore del lotto 235 non avevano `uso_per_classe` (da cui nasce
// «Attiva») né la riga di `artefatti_catalogo` (da cui l'arma compare in Artefatti); l'Inventario non ha mai avuto il comando.
//
// I file veri di Dimitri non si scrivono: si legge l'istantanea del 27/11 e si lavora in memoria.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { installaDomFinto } from './dom-finto.js';
import { datiReali } from './helpers.js';
import { preparaTab } from '../src/stampa.js';
import { deserializzaPersonaggio, normalizza } from '../src/character.js';
import { massimiSessione, allineaSessione, attivaArmaSessione, terminaArmaSessione, modificaSessione, penalitaSessione } from '../src/sessione.js';
import { armiScadute, fraseTermina, statoAttivazioneArma, testoAttivazione } from '../src/attivazione-arma.js';
import { validaDati } from '../src/validate.js';

installaDomFinto();
globalThis.localStorage ??= { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const { renderTab, tabFissi } = await import('../src/ui/tab.js');
const { dati } = await datiReali();

const ISTANTANEA = 'F:/REPOS/mutant/istantanee/stato_2026-11-27_0015/personaggi/';
const COLORI = ['bianca', 'rossa', 'blu', 'verde', 'viola'].map((c) => `cyberarma-${c}`);
const dimitriTesto = (() => {
  try {
    const f = readdirSync(ISTANTANEA).filter((x) => x.startsWith('Dimitri') && x.endsWith('.json')).sort().pop();
    return f ? readFileSync(ISTANTANEA + f, 'utf8') : null;
  } catch { return null; }
})();
const SALTA = dimitriTesto === null && 'istantanea del 27/11 non presente su questo PC';
const json = (f) => JSON.parse(readFileSync(new URL(`../data/equipaggiamento/${f}.json`, import.meta.url), 'utf8'));

/** Il PG di Dimitri com'è nell'istantanea, con la sessione data (in memoria: il file non si tocca). */
function stato(PM = null) {
  const p = deserializzaPersonaggio(dimitriTesto);
  const creazione = normalizza(p.creazione, dati).scelte;
  const riposo = preparaTab({ creazione, livelli: p.livelli }, dati);
  const massimi = massimiSessione(riposo.scheda, creazione, dati);
  let sessione = allineaSessione(p.sessione, massimi);
  if (PM !== null) sessione = modificaSessione(sessione, { pmAttuali: PM }, massimi);
  return { p, creazione, massimi, sessione };
}
const voceVerde = (s) => s.creazione.equipaggiamento.find((v) => v.rif === 'armi:cyberarma-verde');
function tabDi(s, attiva = 'combattimento') {
  const tab = preparaTab({ creazione: s.creazione, livelli: s.p.livelli }, dati, { sessione: s.sessione });
  tab.tab = tabFissi(tab.tab);
  const chiamate = [];
  const azioni = new Proxy({}, { get: (_, nome) => (...a) => { chiamate.push([nome, ...a]); } });
  const ctx = { dati, tab, attiva, scelte: s.creazione, livelli: s.p.livelli, sessione: s.sessione, massimi: s.massimi, penalita: penalitaSessione(s.sessione, dati), posizione: 'alto', larghezza: 'piena',
    sfondi: [], passi: { background: 0, equipaggiamento: 8 }, ui: {}, azioni, chiamate, partecipanti: [], chi: {}, server: false };
  return { ctx, tab, chiamate };
}
const arma = (s) => tabDi(s).tab.scheda.equipaggiamento.armi.find((a) => a.uid === voceVerde(s).uid);
function resa(ctx) {
  const radice = document.createElement('div');
  radice.append(...renderTab(ctx).filter(Boolean));
  return { radice, tutti: radice.tutti(), testo: radice.textContent };
}
const pulsanti = (r, re) => r.tutti.filter((n) => n.tagName === 'BUTTON' && re.test(n.textContent));
/** Preme «Attiva» come fa la pagina: l'azione vera di sessione, con l'uso calcolato dalla scheda. */
function premiAttiva(s, { forza = false } = {}) {
  const a = arma(s);
  const uso = testoAttivazione({ uso_per_classe: a.usoPerClasse }, tabDi(s).tab.scheda, s.sessione, a.uid);
  const nuova = attivaArmaSessione(s.sessione, a.uid, uso, s.massimi, { forza });
  return nuova ? { ...s, sessione: nuova } : null;
}
const dado = (t) => Number(/([+-]\d+)$/.exec(t)?.[1] ?? 0);

test('la causa: le cinque voci per colore hanno uso_per_classe e la riga di artefatti_catalogo dell’originale', () => {
  const armi = json('armi').oggetti;
  const orig = armi.find((x) => x.id === 'cyberarma');
  const arte = json('artefatti').artefatti_catalogo;
  const rigaOrig = arte.find((x) => x.rif === 'armi:cyberarma');
  assert.equal(COLORI.length, 5);
  for (const id of COLORI) {
    const v = armi.find((x) => x.id === id);
    assert.ok(v, `${id}: la voce c'è`);
    assert.deepEqual(v.uso_per_classe, orig.uso_per_classe, `${id}: uso_per_classe uguale all'originale (A.265, A.314: Tecnomante 2 PM · 10 Round)`);
    const r = arte.find((x) => x.rif === `armi:${id}`);
    assert.ok(r, `${id}: compare in Artefatti (artefatti_catalogo)`);
    for (const k of ['tipologia', 'potenza', 'sintonizzazione', 'sintonizzazione_per_classe', 'sintonizzabile', 'proprieta_attive', 'snt_per_impiego', 'grado', 'sintonizzazione_costruttore']) {
      assert.deepEqual(r[k], rigaOrig[k], `${id}: ${k} come l'originale`);
    }
  }
  assert.deepEqual(validaDati(dati), [], 'il validatore dei dati passa');
});

test('24 → 22 PM, 10 Round, e i tre bonus del Verde una volta sola', { skip: SALTA }, () => {
  const s0 = stato();
  assert.equal(voceVerde(s0).stato, 'impugnata', 'la CyberArma Verde è impugnata, com’è nell’istantanea');
  assert.equal(s0.sessione.pmAttuali, 24, 'si parte da 24 PM');
  const a0 = arma(s0);
  assert.ok(a0.usoPerClasse, '«Attiva» esiste per questa voce');
  assert.equal(statoAttivazioneArma(s0.sessione, a0.uid), null);
  const spenta = { va: a0.vaEffettivo, parata: a0.parata.vaEffettivo, danno: a0.danno.una_mano };
  const s1 = premiAttiva(s0);
  assert.equal(s1.sessione.pmAttuali, 22, 'una pressione: 24 → 22');
  assert.deepEqual({ ...statoAttivazioneArma(s1.sessione, a0.uid) }, { attiva: true, rimasti: 10, dal: 1, round: 10 }, 'la lama dura 10 Round');
  const a1 = arma(s1);
  assert.equal(a1.vaEffettivo, spenta.va + 1, '+1 VA d’attacco');
  assert.equal(a1.parata.vaEffettivo, spenta.parata + 1, '+1 VA di parata');
  assert.equal(dado(a1.danno.una_mano), dado(spenta.danno) + 1, '+1 al danno');
  for (const comp of [a1.scomposizione, a1.parata.scomposizione]) {
    assert.equal(comp.filter((c) => /Focalizzatore/i.test(c.etichetta)).length, 1, 'una riga sola del cristallo');
  }
  // due pressioni di «Attiva» (un rinnovo) non sommano il bonus: il valore resta quello di una lama sola
  const s2 = premiAttiva(s1);
  const a2 = arma(s2);
  assert.deepEqual([a2.vaEffettivo, a2.parata.vaEffettivo, a2.danno.una_mano], [a1.vaEffettivo, a1.parata.vaEffettivo, a1.danno.una_mano], 'due pressioni: gli stessi tre valori');
  assert.equal(Object.keys(s2.sessione.attivazioniArmi).length, 1, 'una sola attivazione');
});

test('«Termina» toglie la lama e i bonus, non rende i PM, e dice che cosa ha tolto; riattivare non lascia bonus doppio', { skip: SALTA }, () => {
  const s0 = stato();
  const a0 = arma(s0);
  const spenta = [a0.vaEffettivo, a0.parata.vaEffettivo, a0.danno.una_mano];
  const s1 = premiAttiva(s0);
  const accesa = arma(s1);
  const fine = terminaArmaSessione(s1.sessione, a0.uid, s1.massimi);
  assert.ok(fine, 'Termina funziona su una lama manifestata');
  const s2 = { ...s1, sessione: fine };
  assert.equal(s2.sessione.pmAttuali, 22, 'i PM spesi non tornano');
  assert.equal(statoAttivazioneArma(s2.sessione, a0.uid), null, 'nessuna attivazione resta');
  const a2 = arma(s2);
  assert.deepEqual([a2.vaEffettivo, a2.parata.vaEffettivo, a2.danno.una_mano], spenta, 'i tre bonus sono spariti');
  const frase = fraseTermina(accesa);
  assert.match(frase, /lama terminata/);
  assert.match(frase, /\+1 VA d'attacco/);
  assert.match(frase, /\+1 VA di parata/);
  assert.match(frase, /\+1 al danno/);
  assert.match(frase, /non tornano/, 'dice che i PM non tornano');
  assert.equal(terminaArmaSessione(s2.sessione, a0.uid, s2.massimi), null, 'Termina senza lama non fa niente');
  // riattiva: 22 → 20, bonus una volta sola
  const s3 = premiAttiva(s2);
  assert.equal(s3.sessione.pmAttuali, 20);
  const a3 = arma(s3);
  assert.deepEqual([a3.vaEffettivo, a3.parata.vaEffettivo, a3.danno.una_mano], [accesa.vaEffettivo, accesa.parata.vaEffettivo, accesa.danno.una_mano], 'riattivata: ancora +1, +1, +1 e non di più');
});

test('la durata scade: dopo 10 Round la lama non c’è più, i bonus spariscono, e la scadenza si dice', { skip: SALTA }, () => {
  const s1 = premiAttiva(stato());
  const uid = arma(s1).uid;
  const alRound = (n) => ({ ...s1, sessione: modificaSessione(s1.sessione, { round: n }, s1.massimi) });
  const r10 = alRound(10);
  assert.equal(statoAttivazioneArma(r10.sessione, uid).attiva, true, 'al Round 10 la lama c’è ancora (l’ultimo Round)');
  const base = arma(stato());
  assert.equal(arma(r10).vaEffettivo, base.vaEffettivo + 1);
  const r11 = alRound(11);
  assert.equal(statoAttivazioneArma(r11.sessione, uid)?.attiva ?? false, false, 'al Round 11 è scaduta');
  const a = arma(r11);
  assert.deepEqual([a.vaEffettivo, a.parata.vaEffettivo, a.danno.una_mano], [base.vaEffettivo, base.parata.vaEffettivo, base.danno.una_mano], 'scaduta: nessun bonus resta');
  assert.deepEqual(armiScadute(s1.sessione, 10, 11), [uid], 'passando dal Round 10 all’11 la scadenza è segnalata');
  assert.deepEqual(armiScadute(s1.sessione, 9, 10), [], 'prima della fine non si dice niente');
  assert.deepEqual(armiScadute(s1.sessione, 11, 12), [], 'una sola volta: già scaduta');
});

test('PM che non bastano: senza forza non parte, con «Procedi comunque» sì, e il motivo dice quanti PM ci sono e quanti ne servono', { skip: SALTA }, () => {
  const povero = stato(1);
  assert.equal(povero.sessione.pmAttuali, 1);
  assert.equal(premiAttiva(povero), null, 'senza forza l’azione non parte');
  const forzata = premiAttiva(povero, { forza: true });
  assert.ok(forzata, 'con «Procedi comunque» parte');
  assert.equal(forzata.sessione.pmAttuali, 0, 'i PM scendono a 0 e non sotto');
  assert.equal(statoAttivazioneArma(forzata.sessione, arma(povero).uid).attiva, true);
  const bottone = pulsanti(resa(tabDi(povero).ctx), /^Attiva/)[0];
  assert.ok(bottone, '«Attiva» c’è anche con PM scarsi: non è un blocco');
  assert.match(bottone.title ?? bottone.attributi?.title ?? '', /hai 1 PM, ne servono 2/, 'il motivo dice quanti PM ci sono e quanti ne servono');
});

test('«Attiva» si raggiunge da Combattimento e da Inventario, e la stessa arma sta in Artefatti: una vista per tab, un solo esemplare', { skip: SALTA }, () => {
  const s = stato();
  const uid = voceVerde(s).uid;
  const per = (attiva) => resa(tabDi(s, attiva).ctx);
  const artefatti = per('artefatti');
  assert.equal(pulsanti(per('combattimento'), /^Attiva/).length, 1, 'Combattimento: un «Attiva»');
  assert.equal(pulsanti(per('inventario'), /^Attiva/).length, 1, 'Inventario: un «Attiva»');
  assert.equal(pulsanti(artefatti, /^Attiva/).length, 1, 'Artefatti: lo stesso «Attiva»');
  // Artefatti mostra l'esemplare che c'è: una scheda sola, quella della voce Verde, e nessun record nuovo
  const schede = artefatti.tutti.filter((n) => (n.className ?? '').split(/\s+/).includes('artefatto-scheda'));
  const dellaCyber = schede.filter((n) => /CyberArma/.test(n.textContent));
  assert.equal(dellaCyber.length, 1, 'una sola scheda CyberArma in Artefatti');
  assert.match(dellaCyber[0].textContent, /CyberArma Verde/);
  const elenco = tabDi(s, 'artefatti').tab.scheda.equipaggiamento.sintonizzazione.artefatti;
  assert.equal(elenco.filter((x) => x.uid === uid).length, 1, 'l’esemplare è nell’elenco della Sintonizzazione una volta sola');
  // premere «Attiva» da ciascuna vista chiama la stessa azione sulla stessa arma
  for (const nome of ['combattimento', 'inventario', 'artefatti']) {
    const { ctx, chiamate } = tabDi(s, nome);
    const b = pulsanti(resa(ctx), /^Attiva/)[0];
    (b.ascolti.click ?? []).forEach((f) => f({ preventDefault() {}, stopPropagation() {}, target: b }));
    assert.deepEqual(chiamate.filter((c) => c[0] === 'attivaArma').map((c) => c[1]), [uid], `${nome}: «Attiva» agisce sull’arma ${uid}`);
  }
});

test('con la lama manifestata ogni vista mostra «Termina» e nessun «Attiva»; l’esemplare resta uno', { skip: SALTA }, () => {
  const s = premiAttiva(stato());
  for (const nome of ['combattimento', 'inventario', 'artefatti']) {
    const r = resa(tabDi(s, nome).ctx);
    assert.equal(pulsanti(r, /^Termina$/).length, 1, `${nome}: «Termina»`);
    assert.equal(pulsanti(r, /^Attiva/).length, 0, `${nome}: niente «Attiva» a lama manifestata`);
  }
  assert.equal(s.creazione.equipaggiamento.filter((v) => /cyberarma/.test(v.rif)).length, 1, 'un solo esemplare nell’equipaggiamento');
  assert.equal(Object.keys(s.sessione.attivazioniArmi).length, 1);
});

test('i file veri non si toccano: la voce di Dimitri nell’istantanea non ha esemplare né Sintonizzazione dichiarata', { skip: SALTA }, () => {
  const v = JSON.parse(dimitriTesto).scelte.equipaggiamento.filter((x) => /cyberarma/.test(x.rif));
  assert.equal(v.length, 1);
  assert.equal(v[0].esemplare, undefined, 'nessun esemplare scritto: il colore viene dal catalogo');
  assert.equal(v[0].sintonizzato, undefined, 'la Sintonizzazione non è cambiata: il file non dichiara niente di nuovo');
});
