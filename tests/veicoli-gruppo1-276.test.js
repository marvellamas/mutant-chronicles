import '../tools/guardia-subito.mjs'; // la guardia sulle cartelle vere, comunque si lanci il test
// Lotto 276 — A.304: il primo gruppo dei mezzi dei capitoli 16–18 (Vigilant T4, Carrier T6, Carrier T8). I dati si confrontano con
// le schede del Manuale dei Veicoli 0.25 rilette dal testo salvato; ciò che viene da un altro posto non si riscrive nel mezzo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { datiReali } from './helpers.js';
import { testoManuale } from '../tools/manuali.mjs';
import { validaDati } from '../src/validate.js';
import { risolviVeicoli, voceCatalogo, formatoEnergia, ARMA_DAL_CATALOGO } from '../src/veicoli-risolvi.js';
import { nuovoVeicolo, vistaVeicoloPersonaggio, ricaricaBombole, registraViaggio, chiudiGiornata, riparaVeicolo, testoPosti } from '../src/veicoli.js';
import { postiDi, sali, aBordo, qPerScendere } from '../src/mappa/veicoli-mappa.js';
import { ingombroVeicolo } from '../src/mappa/token.js';

const { dati } = await datiReali();
const GREZZO = JSON.parse(readFileSync(new URL('../data/veicoli.json', import.meta.url), 'utf8'));
const GRUPPO = [['vigilant-t4', '16.3 Vigilant T4', '16.4 Inspector T6'], ['carrier-t6', '16.5 Carrier T6', '16.6 Carrier T8'], ['carrier-t8', '16.6 Carrier T8', '16.7 Carrier TC']];
const profilo = (id) => dati.veicoli.profili.find((p) => p.id === id);

const RIGHE = testoManuale('veicoli').split(/\r?\n/).map((r) => r.trim()).filter(Boolean);
/** Le righe della scheda di un mezzo, fra il suo titolo (l'ultimo: il primo è nell'indice) e quello dopo. */
function scheda(titolo, dopo) {
  const a = RIGHE.lastIndexOf(titolo);
  const b = RIGHE.indexOf(dopo, a);
  assert.ok(a > 0 && b > a, `la scheda «${titolo}» non c’è`);
  return RIGHE.slice(a, b);
}
const numeri = (s) => String(s).replaceAll('−', '-').replace(/(\d)\.(\d{3})/g, '$1$2').replace(/(\d)\.(\d{3})/g, '$1$2').match(/-?\d+(,\d+)?/g)?.map((x) => Number(x.replace(',', '.'))) ?? [];

/** Le differenze fra il profilo e la scheda del manuale. */
function differenze(p, righe) {
  const fuori = [];
  const dopo = (k, n = 1) => { const i = righe.indexOf(k); return i < 0 ? undefined : righe[i + n]; };
  const uguale = (nome, dato, atteso) => { if (JSON.stringify(dato) !== JSON.stringify(atteso)) fuori.push(`${nome}: dati ${JSON.stringify(dato)}, manuale ${JSON.stringify(atteso)}`); };
  uguale('nome', righe[0].endsWith(p.nome), true);
  uguale('posti', p.equipaggio.posti, numeri(dopo('Posti complessivi'))[0]);
  uguale('composizione', p.equipaggio.composizione, dopo('Equipaggio e posti'));
  uguale('scafo', [p.dimensioni.lunghezza_m, p.dimensioni.larghezza_m], numeri(dopo('Dimensioni dello scafo')));
  uguale('altezza', [p.altezza.scafo_m, p.altezza.massima_m], numeri(dopo('Altezza')));
  uguale('ingombro', `${p.dimensioni.ingombro_q} Q Base`, dopo('Ingombro sulla mappa'));
  uguale('massa', p.massa_kg, numeri(dopo('Massa a vuoto'))[0]);
  uguale('carico', p.carico_kg, numeri(dopo('Carico utile'))[0]);
  uguale('vano', p.volume_utile_m3, numeri(dopo('Vano materiali').replace('m³', ''))[0]);
  uguale('PI', [p.pi.corpo, p.pi.propulsione, p.pi.motore], numeri(dopo('PI Corpo / Propulsione / Motore')));
  uguale('Qualità', `${p.qualita} / ${p.ps_integrita}`, dopo('Qualità / PS Integrità'));
  uguale('protezioni', `AR ${p.ar.totale}; Corazzato ${p.corazzato}`, dopo('Protezioni'));
  uguale('scudo', dopo('Scudo energetico'), 'Assente');
  uguale('MAN', p.man, numeri(dopo('MAN'))[0]);
  uguale('Reperibilità', p.reperibilita, dopo('Reperibilità'));
  uguale('prezzo', p.prezzo_cr, numeri(dopo('Prezzo'))[0]);
  for (const [andatura, volte] of [['Controllata', 1], ['Veloce', 2], ['Massima', 3]]) uguale(`velocità ${andatura}`, p.mov_q * volte, numeri(dopo(andatura))[0]);
  const arma = righe.indexOf('Mitragliatore Leggero Punisher');
  uguale('armi', p.armi.map((a) => a.nome), ['Mitragliatore Leggero Punisher']);
  uguale('danno', `${p.armi[0].danno} Naturale`, righe[arma + 1]);
  uguale('VA arma', p.armi[0].va_arma, numeri(righe[arma + 2])[0]);
  uguale('gittata', p.armi[0].gittata_q, numeri(righe[arma + 3])[0]);
  uguale('munizioni', [800, p.armi[0].munizioni_iniziali.caricate, p.armi[0].munizioni_iniziali.riserva], numeri(righe[arma + 4]));
  const al = righe.indexOf('Propulsione', righe.indexOf('Energia e autonomia'));
  uguale('MEC', [p.alimentazione.quantita, p.alimentazione.cariche], numeri(righe[al + 1]));
  uguale('consumo', [1, p.alimentazione.km_per_carica, p.alimentazione.autonomia_km], numeri(righe[al + 2]));
  const sv = righe.indexOf('Supporto vitale', al);
  uguale('CEC', [p.supporto_vitale.verde.formato && GREZZO.profili.find((x) => x.id === p.id).supporto_vitale.verde.quantita, p.supporto_vitale.verde.cariche], numeri(righe[sv + 1]));
  uguale('Verde al giorno', p.supporto_vitale.verde.carica_per_giorno, numeri(righe[sv + 2])[0]);
  const os = righe.indexOf('Ossigeno di riserva');
  uguale('bombole', p.supporto_vitale.aria.bombole, numeri(righe[os + 1])[0]);
  uguale('ore d’aria', [p.supporto_vitale.aria.ore_massime, p.equipaggio.posti], numeri(righe[os + 2]));
  uguale('ingombro di trasporto', [p.ingombro_trasporto.lunghezza_m, p.ingombro_trasporto.larghezza_m, p.ingombro_trasporto.altezza_m], numeri(dopo('Ingombro di trasporto')));
  uguale('passaggio libero', `${p.passaggio_libero} m`, dopo('Passaggio libero consigliato'));
  uguale('piazzola', [p.piazzola.lunghezza_m, p.piazzola.larghezza_m], numeri(dopo('Piazzola di parcheggio')));
  uguale('pieno carico', p.massa_kg + p.carico_kg, numeri(dopo('Massa a pieno carico'))[0]);
  return fuori;
}

test('i dati validi: i tre mezzi del gruppo 1 ci sono e il validatore non dice niente', () => {
  assert.deepEqual(validaDati(dati), []);
  for (const [id] of GRUPPO) assert.ok(profilo(id), `${id} manca dal catalogo`);
});

for (const [id, titolo, dopo] of GRUPPO) {
  test(`${id}: nome, posti, velocità, armi di bordo, energia e costi sono quelli della scheda del manuale 0.25`, () => {
    assert.deepEqual(differenze(profilo(id), scheda(titolo, dopo)), []);
    assert.equal(profilo(id).fonte_edizione, 'Veicoli 0.25');
  });

  test(`MUTANTE — ${id}: un valore ritoccato si vede`, () => {
    for (const muta of [(p) => { p.prezzo_cr += 1; }, (p) => { p.equipaggio.posti -= 1; }, (p) => { p.mov_q = 40; }, (p) => { p.armi = [{ ...p.armi[0], nome: 'Capitol M606' }]; }, (p) => { p.alimentazione.km_per_carica += 5; }]) {
      const p = structuredClone(profilo(id));
      muta(p);
      assert.ok(differenze(p, scheda(titolo, dopo)).length > 0, String(muta));
    }
  });

  test(`MUTANTE — ${id}: se manca dal catalogo il conto non torna`, () => {
    const senza = structuredClone(dati);
    senza.veicoli.profili = senza.veicoli.profili.filter((p) => p.id !== id);
    assert.ok(validaDati(senza).some((e) => e.file === 'veicoli.json' && /corpus/.test(e.chiave)), 'il validatore se ne accorge');
  });

  test(`MUTANTE — ${id}: un campo scritto in due posti si vede`, () => {
    const grezzo = GREZZO.profili.find((p) => p.id === id);
    // il profilo nei dati non scrive niente di ciò che si calcola
    for (const k of Object.keys(ARMA_DAL_CATALOGO)) assert.equal(grezzo.armi[0][k], undefined, `armi[0].${k}`);
    for (const k of ['nec', 'tipo', 'colore', 'cariche', 'peso_kg', 'prezzo_cr', 'ricarica_cr_per_carica', 'ricarica_minuti_per_carica', 'autonomia_km']) assert.equal(grezzo.alimentazione[k], undefined, `alimentazione.${k}`);
    assert.equal(grezzo.equipaggio.passeggeri, undefined);
    assert.equal(grezzo.supporto_vitale.aria.ore_per_bombola, undefined);
    for (const [dove, muta] of [['armi[0].danno', (p) => { p.armi[0].danno = '1d8+3'; }], ['alimentazione.cariche', (p) => { p.alimentazione.cariche = 20; }], ['equipaggio.passeggeri', (p) => { p.equipaggio.passeggeri = 7; }]]) {
      const d = structuredClone(dati);
      const p = structuredClone(grezzo);
      muta(p);
      d.veicoli.profili = d.veicoli.profili.map((x) => (x.id === id ? p : x));
      risolviVeicoli(d);
      assert.ok(validaDati(d).some((e) => e.chiave.endsWith(dove) && /due posti/.test(e.problema)), dove);
    }
  });

  test(`${id}: sulla mappa si sale, il conto dei posti torna e si scende`, () => {
    const p = profilo(id);
    const posti = postiDi(p);
    assert.deepEqual(posti, { conducente: 1, passeggeri: p.equipaggio.posti - 1 });
    const ingombro = ingombroVeicolo(p, dati);
    const scena = { griglia: { colonne: 40, righe: 40 }, annulla: [], token: [
      { id: 'v', rif: { tipo: 'veicolo', id: 'v1' }, q: [10, 10], ingombro: [ingombro[1], ingombro[0]] },
      { id: 'a', rif: { tipo: 'partecipante', id: 'a' }, q: [9, 10], ingombro: 1 },
    ] };
    const su = sali(scena, 'a', 'v', 'passeggero', posti, dati);
    assert.equal(su.errore, undefined);
    assert.equal(aBordo(su.scena.token.find((t) => t.id === 'v')).length, 1);
    assert.ok(qPerScendere(su.scena, 'v', 'a').length > 0, 'c’è dove scendere');
  });

  test(`${id}: l’esemplare nasce pieno, consuma, e dove il manuale tace non si ferma niente`, () => {
    const m = nuovoVeicolo(id, dati);
    const p = profilo(id);
    const w = vistaVeicoloPersonaggio(m, dati);
    assert.deepEqual(w.andature.map((a) => a.q), [0, 30, 60, 90]);
    assert.equal(w.risorse.rosso.cariche, p.alimentazione.cariche);
    assert.equal(w.risorse.verde.cariche, p.supporto_vitale.verde.cariche);
    const g = chiudiGiornata(registraViaggio(m, p.alimentazione.km_per_carica * 2, dati).mezzo, dati).mezzo;
    assert.equal(g.energia.rosso, p.alimentazione.cariche - 2);
    // bombole senza prezzo né tempo (A.330): le ore tornano piene e lo dice, senza un costo inventato
    const r = ricaricaBombole({ ...m, energia: { ...m.energia, aria: 3 } }, dati);
    assert.equal(r.mezzo.energia.aria, p.supporto_vitale.aria.ore_massime);
    assert.equal(r.costo, null);
    assert.match(r.righe.join(' '), /da definire/);
    // ricambi per PI assenti (A.329): la riparazione procede e il costo non è zero finto
    assert.equal(w.daDefinire.ricambi, true);
    assert.equal(riparaVeicolo({ ...m, pi: { ...m.pi, corpo: 10 } }, 'corpo', 'successo', dati).recuperati, 1);
    assert.equal(testoPosti(p), `${p.equipaggio.posti} (conducente + ${p.equipaggio.posti - 1})`);
  });
}

// lotto 277: anche il gruppo 2 (Pursuit T4) è nel catalogo
test('i ventidue della A.304: quattro nel catalogo, diciotto dichiarati col loro gruppo, e il manuale li ha tutti', () => {
  const R = dati.veicoli.da_recepire.mezzi;
  assert.equal(R.length + GRUPPO.length + 1, 22);
  for (const m of R) {
    assert.ok(RIGHE.includes(`${m.paragrafo.slice(1)} ${m.nome}`), `${m.nome} ${m.paragrafo}`);
    assert.ok(m.gruppo >= 3 && m.gruppo <= 8, m.nome);
    assert.equal(dati.veicoli.profili.some((p) => p.nome === m.nome), false, m.nome);
  }
});

// i profili di prima scrivono ancora i loro numeri: non devono contraddire il posto unico
test('autovettura, Scout e FIAT LUX: Punisher e accumulatori uguali al catalogo e ai formati', () => {
  const t4 = profilo('asa-scout-t4').armi[0];
  const voce = voceCatalogo(t4.rif, dati);
  for (const [k, f] of Object.entries(ARMA_DAL_CATALOGO)) if (t4[k] !== undefined) assert.deepEqual(t4[k], f(voce, dati), `Scout T4, ${k}`);
  const mec = formatoEnergia('mec-rosso', dati);
  const cec = formatoEnergia('cec-verde', dati);
  for (const id of ['asa-scout-mk4', 'asa-scout-t4']) {
    const p = profilo(id);
    for (const k of ['cariche', 'peso_kg', 'prezzo_cr', 'ricarica_cr_per_carica', 'ricarica_minuti_per_carica', 'sostituzione_minuti']) {
      assert.equal(p.alimentazione[k], mec[k], `${id}, MEC ${k}`);
      assert.equal(p.supporto_vitale.verde[k], cec[k], `${id}, CEC ${k}`);
    }
  }
});
