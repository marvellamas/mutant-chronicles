import '../tools/guardia-subito.mjs'; // la guardia sulle cartelle vere, comunque si lanci il test
// Lotto 277 — A.304, gruppo 2: il Pursuit T4 (Veicoli 0.25 §18.1) con la dotazione di squadra del §18.2. I dati si
// confrontano campo per campo con la scheda del testo salvato; ciò che viene da un altro posto non si riscrive.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { datiReali } from './helpers.js';
import { testoManuale } from '../tools/manuali.mjs';
import { validaDati } from '../src/validate.js';
import { risolviVeicoli, totaliDotazione } from '../src/veicoli-risolvi.js';
import { nuovoVeicolo, vistaVeicoloPersonaggio, ricaricaBombole, registraViaggio, chiudiGiornata, riparaVeicolo, testoPosti } from '../src/veicoli.js';
import { postiDi, sali, scendi, aBordo, qPerScendere } from '../src/mappa/veicoli-mappa.js';
import { ingombroVeicolo } from '../src/mappa/token.js';
import { quadroTrasporto, datiDaMostrare } from '../src/trasporto-veicolo.js';

const { dati } = await datiReali();
const GREZZO = JSON.parse(readFileSync(new URL('../data/veicoli.json', import.meta.url), 'utf8'));
const ID = 'pursuit-t4';
const profilo = (d = dati) => d.veicoli.profili.find((p) => p.id === ID);
const dotazione = (d = dati) => d.veicoli.dotazioni_squadra['squadra-urbana'];

const RIGHE = testoManuale('veicoli').split(/\r?\n/).map((r) => r.trim()).filter(Boolean);
/** Le righe fra un titolo (l'ultimo: il primo è nell'indice) e quello dopo. */
function tratto(titolo, dopo) {
  const a = RIGHE.lastIndexOf(titolo);
  const b = RIGHE.indexOf(dopo, a);
  assert.ok(a > 0 && b > a, `il paragrafo «${titolo}» non c’è`);
  return RIGHE.slice(a, b);
}
const SCHEDA = tratto('18.1 Pursuit T4', '18.2 Dotazione standard della squadra');
const DOTAZIONE = tratto('18.2 Dotazione standard della squadra', '18.3 Pursuit T4 SIA');
const numeri = (s) => String(s).replaceAll('−', '-').replace(/(\d)\.(\d{3})/g, '$1$2').match(/-?\d+(,\d+)?/g)?.map((x) => Number(x.replace(',', '.'))) ?? [];

/** Le differenze fra il profilo e la scheda del manuale. */
function differenze(p, righe = SCHEDA) {
  const fuori = [];
  const dopo = (k, n = 1) => { const i = righe.indexOf(k); return i < 0 ? undefined : righe[i + n]; };
  const uguale = (nome, dato, atteso) => { if (JSON.stringify(dato) !== JSON.stringify(atteso)) fuori.push(`${nome}: dati ${JSON.stringify(dato)}, manuale ${JSON.stringify(atteso)}`); };
  uguale('nome', righe[0], `18.1 ${p.nome}`);
  uguale('posti e composizione', `${p.equipaggio.posti}: ${p.equipaggio.composizione}`, dopo('Posti complessivi'));
  uguale('scafo', [p.dimensioni.lunghezza_m, p.dimensioni.larghezza_m], numeri(dopo('Dimensioni dello scafo')));
  uguale('altezza', [p.altezza.m], numeri(dopo('Altezza')));
  uguale('ingombro', `${p.dimensioni.ingombro_q} Q Base`, dopo('Ingombro sulla mappa'));
  uguale('massa', p.massa_kg, numeri(dopo('Massa a vuoto'))[0]);
  uguale('carico', p.carico_kg, numeri(dopo('Carico utile'))[0]);
  uguale('massa massima', p.massa_kg + p.carico_kg, numeri(dopo('Massa massima'))[0]);
  uguale('PI', [p.pi.corpo, p.pi.propulsione, p.pi.motore], numeri(dopo('PI Corpo / Propulsione / Motore')));
  uguale('Qualità', `${p.qualita} / ${p.ps_integrita}`.toLowerCase(), dopo('Qualità / PS Integrità').toLowerCase());
  const ignifugo = p.proprieta.find((x) => x.nome.startsWith('Ignifugo'));
  uguale('protezioni', `AR ${p.ar.totale}; Corazzato ${p.corazzato}; Ignifugo ${ignifugo?.valore}`, dopo('Protezioni'));
  uguale('scudo', p.scudo === undefined ? 'Assente' : 'presente', dopo('Scudo energetico'));
  uguale('MAN', p.man, numeri(dopo('MAN'))[0]);
  uguale('autonomia', p.alimentazione.autonomia_km, numeri(dopo('Autonomia di marcia'))[0]);
  uguale('ore d’aria', p.supporto_vitale.aria.ore_massime, numeri(dopo('Supporto vitale'))[0]);
  uguale('armamenti', p.armi.length ? p.armi.map((a) => a.nome).join(', ') : 'Nessuno', dopo('Armamenti del veicolo'));
  uguale('bagagliaio', numeri(p.bagagliaio_litri), numeri(dopo('Bagagliaio complessivo')));
  uguale('vano di sicurezza', numeri(p.vano_sicurezza_litri), numeri(dopo('Vano di sicurezza')));
  uguale('bagagliaio libero', numeri(p.bagagliaio_libero_litri), numeri(dopo('Bagagliaio libero oltre al vano di sicurezza')));
  uguale('Reperibilità', p.reperibilita, dopo('Reperibilità'));
  uguale('prezzo', p.prezzo_cr, numeri(dopo('Prezzo'))[0]);
  uguale('alimentazione', `${p.alimentazione.nec}; ${p.supporto_vitale.verde.nome}`, dopo('Alimentazione'));
  for (const [andatura, volte, i] of [['Controllata', 1, 0], ['Veloce', 2, 1], ['Massima', 3, 2]]) {
    uguale(`velocità ${andatura}`, p.mov_q * volte, numeri(dopo(andatura))[0]);
    uguale(`modificatore ${andatura}`, [0, -2, -4][i], numeri(dopo(andatura, 3))[0]);
  }
  const al = righe.indexOf('Propulsione', righe.indexOf('Energia e autonomia'));
  uguale('MEC', [p.alimentazione.cariche], numeri(righe[al + 1].split(':')[1]));
  uguale('consumo', [p.alimentazione.km_per_carica, p.alimentazione.autonomia_km], numeri(righe[al + 2]));
  const sv = righe.indexOf('Supporto vitale', al);
  uguale('CEC', [p.supporto_vitale.verde.cariche], numeri(righe[sv + 1].split(':')[1]));
  uguale('Verde al giorno', p.supporto_vitale.verde.carica_per_giorno, 1);
  assert.match(righe[sv + 2], /^Una carica per giornata/);
  const os = righe.indexOf('Ossigeno', sv);
  uguale('bombole', `${p.supporto_vitale.aria.bombole === 2 ? 'Due' : p.supporto_vitale.aria.bombole} bombole dimensionate per l’impianto`, righe[os + 1]);
  uguale('aria con occupanti', [p.supporto_vitale.aria.ore_massime], numeri(righe[os + 2]));
  assert.match(righe[os + 2], /con cinque occupanti/);
  return fuori;
}

test('il Pursuit T4 è nel catalogo e i dati sono validi: dieci profili', () => {
  assert.deepEqual(validaDati(dati), []);
  assert.ok(profilo(), 'il Pursuit T4 manca dal catalogo');
  assert.equal(dati.veicoli.profili.length, 10);
});

test('nome, posti, velocità, armi, energia, volumi e costi sono quelli della scheda §18.1', () => {
  assert.deepEqual(differenze(profilo()), []);
  assert.equal(profilo().fonte_edizione, 'Veicoli 0.25');
  assert.equal(profilo().proprieta[0].pilotare_terreno, 1, '«riduce di 1 … le penalità dovute al terreno sconnesso»');
  assert.equal(profilo().sistemi.find((s) => s.km).km, 50);
});

test('ciò che la scheda non scrive non c’è nei dati', () => {
  const g = GREZZO.profili.find((p) => p.id === ID);
  for (const k of ['ingombro_trasporto', 'piazzola', 'passaggio_libero', 'volume_utile_m3', 'ricambi_cr_per_pi', 'scudo']) assert.equal(g[k], undefined, k);
  assert.equal(g.equipaggio.minimo, undefined);
  for (const k of ['ora_officina_cr', 'prezzo_cr', 'ricarica_cr']) assert.equal(g.supporto_vitale.aria[k], undefined, k);
});

test('MUTANTE — un valore ritoccato si vede', () => {
  for (const muta of [(p) => { p.prezzo_cr += 1; }, (p) => { p.equipaggio.posti = 6; }, (p) => { p.mov_q = 40; }, (p) => { p.man = 0; }, (p) => { p.pi.motore = 30; }, (p) => { p.altezza.m = 2.6; }, (p) => { p.armi = [{ nome: 'Mitragliatore Leggero Punisher' }]; }, (p) => { p.alimentazione.km_per_carica = 40; }, (p) => { p.bagagliaio_litri = '600 litri'; }]) {
    const p = structuredClone(profilo());
    muta(p);
    assert.ok(differenze(p).length > 0, String(muta));
  }
});

test('MUTANTE — se manca dal catalogo il conto non torna', () => {
  const senza = structuredClone(dati);
  senza.veicoli.profili = senza.veicoli.profili.filter((p) => p.id !== ID);
  assert.ok(validaDati(senza).some((e) => e.file === 'veicoli.json' && /corpus/.test(e.chiave)));
});

test('MUTANTE — un campo scritto in due posti si vede', () => {
  const g = GREZZO.profili.find((p) => p.id === ID);
  for (const k of ['nec', 'cariche', 'peso_kg', 'prezzo_cr', 'autonomia_km']) assert.equal(g.alimentazione[k], undefined, `alimentazione.${k}`);
  assert.equal(g.equipaggio.passeggeri, undefined);
  for (const [dove, muta] of [['alimentazione.cariche', (p) => { p.alimentazione.cariche = 10; }], ['alimentazione.autonomia_km', (p) => { p.alimentazione.autonomia_km = 1000; }], ['equipaggio.passeggeri', (p) => { p.equipaggio.passeggeri = 4; }], ['supporto_vitale.aria.ore_per_bombola', (p) => { p.supporto_vitale.aria.ore_per_bombola = 8; }]]) {
    const d = structuredClone(dati);
    const p = structuredClone(g);
    muta(p);
    d.veicoli.profili = d.veicoli.profili.map((x) => (x.id === ID ? p : x));
    risolviVeicoli(d);
    assert.ok(validaDati(d).some((e) => e.chiave.endsWith(dove) && /due posti/.test(e.problema)), dove);
  }
});

/** Le righe della dotazione come le scrive il manuale. */
function righeDotazione() {
  const a = DOTAZIONE.indexOf('Peso totale, kg') + 1;
  const b = DOTAZIONE.indexOf('Totale dotazione');
  const celle = DOTAZIONE.slice(a, b);
  assert.equal(celle.length % 4, 0, 'quattro celle per riga');
  const righe = [];
  for (let i = 0; i < celle.length; i += 4) righe.push([numeri(celle[i])[0], celle[i + 1], numeri(celle[i + 2])[0], numeri(celle[i + 3])[0]]);
  return { righe, totale: [numeri(DOTAZIONE[b + 1])[0], numeri(DOTAZIONE[b + 2])[0]] };
}
const comeNeiDati = (d) => d.voci.map((x) => [x.quantita, x.nome, x.costo_cr, x.peso_kg]);

test('la dotazione di squadra: le quindici voci del §18.2 con costo e peso, e i totali calcolati', () => {
  const { righe, totale } = righeDotazione();
  assert.equal(righe.length, 15);
  assert.deepEqual(comeNeiDati(dotazione()), righe);
  assert.deepEqual(Object.values(totaliDotazione(dotazione())), totale);
  assert.deepEqual(totale, [102950, 72.25]);
  assert.equal(profilo().dotazione_squadra, 'squadra-urbana');
});

test('MUTANTE — dotazione: una voce in meno, un costo riscritto, un rif che non c’è', () => {
  const { righe } = righeDotazione();
  const d = structuredClone(dotazione());
  d.voci.pop();
  assert.notDeepEqual(comeNeiDati(d), righe);
  // il costo viene dal catalogo: nei dati grezzi non è scritto, e se lo si scrive il validatore lo dice
  const g = GREZZO.dotazioni_squadra['squadra-urbana'];
  assert.ok(g.voci.every((x) => x.costo_cr === undefined));
  for (const [muta, cerca] of [[(x) => { x.voci[0].costo_cr = 40000; }, /due posti/], [(x) => { x.voci[3].rif = 'munizioni:non-esiste'; }, /non è nel catalogo/]]) {
    const dd = structuredClone(dati);
    dd.veicoli.dotazioni_squadra['squadra-urbana'] = structuredClone(g);
    muta(dd.veicoli.dotazioni_squadra['squadra-urbana']);
    risolviVeicoli(dd);
    assert.ok(validaDati(dd).some((e) => cerca.test(e.problema)), String(cerca));
  }
});

test('sulla mappa «Sali» e «Scendi»: un conducente, quattro passeggeri, ingombro 4 × 2', () => {
  const p = profilo();
  const posti = postiDi(p);
  assert.deepEqual(posti, { conducente: 1, passeggeri: 4 });
  const ingombro = ingombroVeicolo(p, dati);
  assert.deepEqual([...ingombro].sort(), [2, 4]);
  const scena = { griglia: { colonne: 40, righe: 40 }, annulla: [], token: [
    { id: 'v', rif: { tipo: 'veicolo', id: 'v1' }, q: [10, 10], ingombro: [ingombro[1], ingombro[0]] },
    { id: 'a', rif: { tipo: 'partecipante', id: 'a' }, q: [9, 10], ingombro: 1 },
  ] };
  const su = sali(scena, 'a', 'v', 'conducente', posti, dati);
  assert.equal(su.errore, undefined);
  assert.equal(aBordo(su.scena.token.find((t) => t.id === 'v')).length, 1);
  const q = qPerScendere(su.scena, 'v', 'a');
  assert.ok(q.length > 0, 'c’è dove scendere');
  const giu = scendi(su.scena, 'v', 'a', q[0], dati);
  assert.equal(giu.errore, undefined);
  assert.equal(aBordo(giu.scena.token.find((t) => t.id === 'v')).length, 0);
});

test('l’esemplare nasce pieno, consuma, e dove il manuale tace non si ferma niente', () => {
  const m = nuovoVeicolo(ID, dati);
  const w = vistaVeicoloPersonaggio(m, dati);
  assert.deepEqual(w.andature.map((a) => a.q), [0, 50, 100, 150]);
  assert.equal(w.risorse.rosso.cariche, 10);
  assert.equal(w.risorse.verde.cariche, 10);
  const g = chiudiGiornata(registraViaggio(m, 200, dati).mezzo, dati).mezzo;
  assert.equal(g.energia.rosso, 8);
  const r = ricaricaBombole({ ...m, energia: { ...m.energia, aria: 3 } }, dati);
  assert.equal(r.mezzo.energia.aria, 16);
  assert.equal(r.costo, null);
  assert.match(r.righe.join(' '), /da definire/);
  assert.equal(w.daDefinire.ricambi, true);
  assert.equal(riparaVeicolo({ ...m, pi: { ...m.pi, corpo: 10 } }, 'corpo', 'successo', dati).recuperati, 1);
  assert.equal(testoPosti(profilo()), '5 (conducente + 4)');
});

// A.332: il capitolo 18 non ha la tabella del trasporto. Il «Nel frattempo» della domanda è questo.
test('trasporto: valgono le dimensioni della scheda, senza piazzola né passaggio libero; i tre volumi si leggono', () => {
  const q = quadroTrasporto(profilo(), dati);
  assert.deepEqual([q.ingombro.lunghezza_m, q.ingombro.larghezza_m, q.ingombro.altezza_m], [5.4, 2.1, 2.1]);
  assert.equal(q.piazzola, null);
  assert.equal(q.massa.kg, 4000);
  assert.equal(q.navi.find((n) => n.id === 'neverlost').esito.esito, 'ci sta');
  assert.deepEqual(datiDaMostrare(profilo(), dati).map((x) => x.campo), ['bagagliaio_litri', 'vano_sicurezza_litri', 'bagagliaio_libero_litri']);
});
