import '../tools/guardia-subito.mjs'; // la guardia sulle cartelle vere, comunque si lanci il test
// Lotto 281 (ingombri, 1 di 5): i dati di armi, accessori e protezioni.
// I valori vengono dagli Armamenti 0.95; niente di ciò che si vede o si calcola cambia.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dati, contesto, resa, ESEMPI, TAB } from './scheda-aiuti.js';
import { aggiungiCoseDeiSette } from './pg-come-i-sette.mjs';
import { validaDati } from '../src/validate.js';
import { testoTooltip } from '../src/descrizioni.js';
import { testoManuale } from '../tools/manuali.mjs';
import { abbina, catalogo, leggiIngombri, leggiTutto, TAGLIE } from '../tools/importa-ingombri.mjs';

const MANUALE = testoManuale('armamenti').split(/\r?\n/);
const CAMPI = ['ing', 'ing_gruppo', 'taglia', 'aggancio']; // «ing_gruppo» dal lotto 284
// la `taglia` di uno scudo è la sua categoria, non un campo dell’ingombro (gli scudi: tests/ingombri-282.test.js)
const voci = () => catalogo().filter((v) => v.tipo !== 'scudo');
const voce = (rif) => voci().find((v) => v.rif === rif);
const campi = (o) => Object.fromEntries(CAMPI.filter((k) => o?.[k] !== undefined).map((k) => [k, o[k]]));
const attesi = (d) => campi(d);

test('il validatore non ha niente da dire, e ogni voce coperta ha un ING intero e una taglia ammessa', () => {
  assert.deepEqual(validaDati(dati), []);
  assert.deepEqual(TAGLIE, ['Piccola', 'Media', 'Grande', 'Ingombrante']);
  let coperte = 0;
  for (const v of voci()) {
    if (v.ing === undefined && v.ing_gruppo !== undefined) continue; // a gruppi (lotto 284)
    if (v.ing === undefined) { assert.equal(v.taglia, undefined, v.rif); assert.equal(v.aggancio, undefined, v.rif); continue; }
    coperte += 1;
    assert.ok(Number.isInteger(v.ing) && v.ing > 0, v.rif);
    if (v.taglia !== undefined) assert.ok(TAGLIE.includes(v.taglia), `${v.rif}: ${v.taglia}`);
    if (v.aggancio !== undefined) assert.ok([false, 'fodero', 'fondina', 'cinghia', 'cintura'].includes(v.aggancio), v.rif);
  }
  assert.equal(coperte, 457, 'voci con ING: 333 del lotto 281, 66 del 282 e 58 dispositivi del 284');
  // senza taglia restano solo le armi a distanza di cui il manuale non la scrive (la tabella di pistole e revolver)
  const senzaTaglia = voci().filter((v) => v.ing !== undefined && v.taglia === undefined);
  assert.equal(senzaTaglia.length, 34);
  assert.ok(senzaTaglia.every((v) => v.aggancio === 'fondina'), senzaTaglia.filter((v) => v.aggancio !== 'fondina').map((v) => v.rif).join());
});

test('il validatore rifiuta un ING a zero, una taglia inventata e un supporto inventato', () => {
  for (const [campo, valore] of [['ing', 0], ['taglia', 'Enorme'], ['aggancio', 'tracolla']]) {
    const rotti = structuredClone(dati);
    rotti.equipaggiamento.file.armi.oggetti[0][campo] = valore;
    assert.ok(validaDati(rotti).some((e) => e.chiave.endsWith(`.${campo}`)), campo);
  }
});

test('le voci del catalogo dicono quello che dice il lettore: né un valore in più né uno in meno', () => {
  const { dati: letti, armamenti: { nonTrovate, senzaIngombro, daRappresentare } } = leggiTutto();
  for (const v of voci()) assert.deepEqual(campi(v), attesi(letti.get(v.rif) ?? {}), v.rif);
  assert.equal(nonTrovate.length, 15, nonTrovate.map((x) => x.nome).join(' · '));
  const aGruppi = new Set(daRappresentare.map((g) => g.rif));
  assert.deepEqual(senzaIngombro.filter((v) => !v.rif.startsWith('scudi:') && !voce(v.rif).modulo_di && !voce(v.rif).archiviata && !aGruppi.has(v.rif)).map((v) => v.rif).sort(),
    ['accessori_armi:treppiede', 'armi:baionetta-montata',
      // lotto 284: il manuale scrive «SIA», il catalogo «ASA» (A.342)
      'corredi_dispositivi:corredo-d-intrusione-asa', 'corredi_dispositivi:kit-di-controsorveglianza-asa', 'corredi_dispositivi:valigetta-investigativa-asa',
      'rinforzi:rinforzo-leggero', 'rinforzi:rinforzo-pesante']);
});

// [voce, ING, taglia, supporto, riga del manuale: quello che ci deve essere scritto]
const CAMPIONE = [
  ['armi:coltello', 1, 'Piccola', 'fodero', /1 ING.*taglia Piccola.*Coltello commerciale/],
  ['armi:daga', 3, 'Media', 'fodero', /3 ING.*Daga commerciale/],
  ['armi:spadone', 8, 'Ingombrante', 'fodero', /8 ING.*taglia Ingombrante.*Spadone commerciale/],
  ['armi_corporative:katana', 6, 'Grande', 'fodero', /6 ING.*taglia Grande.*Katana/],
  ['armi_corporative:sbudellatrice', 6, 'Grande', 'fodero', /6 ING.*Sbudellatrice/],
  ['armi:martello-a-due-mani', 8, 'Ingombrante', 'fodero', /8 ING.*Martello commerciale a due mani/],
  ['armi:martello', 3, 'Media', 'fodero', /3 ING.*Martello commerciale\./],
  ['armi_corporative:bordone-templare', 6, 'Ingombrante', 'fodero', /6 ING.*Bordone Templare/],
  ['armi:frusta', 2, 'Media', 'fodero', /2 ING.*Frusta commerciale arrotolata/],
  ['armi:picca', 9, 'Ingombrante', 'fodero', /9 ING.*Picca/],
  ['armi:tirapugni', 1, 'Piccola', 'fodero', /1 ING.*Tirapugni commerciale/],
  ['armi_distanza:pugnale', 2, 'Piccola', 'fodero', /pugnale commerciale occupa 2 ING/],
  ['armi_distanza_corporative:piranha', 2, undefined, 'fondina', /\*\*2\*\*.*Piranha/],
  ['armi_distanza_corporative:punisher', 4, undefined, 'fondina', /\*\*4\*\*.*Pistola Punisher/],
  ['armi_distanza_corporative:jemson-45', 3, undefined, 'fondina', /\*\*3\*\*.*Colt Jamson 45/],
  ['armi_distanza:carabina', 8, 'Grande', 'cinghia', /8 ING.*Carabina commerciale/],
  ['armi_distanza_corporative:carabina-punisher', 10, 'Grande', 'cinghia', /10 ING.*Carabina Punisher/],
  ['armi_distanza:fucile-d-assalto', 12, 'Grande', 'cinghia', /12 ING.*Fucile d’assalto commerciale/],
  ['armi_distanza_corporative:eruptor', 17, 'Grande', 'cinghia', /17 ING.*Eruptor/],
  ['armi_distanza_corporative:nimrod-autocannon', 24, 'Ingombrante', 'cinghia', /24 ING.*Nimrod/],
  ['armi_distanza:balestra-piccola', 4, 'Media', undefined, /4 ING.*Balestra piccola/],
  ['armi_distanza_corporative:lanciarazzi-southpaw', 20, 'Ingombrante', 'cinghia', /20 ING.*Southpaw/],
  ['accessori_armi:mirino-ottico', 2, 'Piccola', false, /mirino ottico occupa 2 ING di taglia Piccola/],
  ['accessori_armi:silenziatore-rinforzato', 2, 'Media', false, /silenziatore.*2 ING di taglia Media nella versione rinforzata/],
  ['accessori_armi:bipiede', 2, 'Media', false, /bipiede occupa 2 ING di taglia Media/],
  ['armature:armatura-civile-media', 9, 'Grande', undefined, /quello della media 9 ING \(Grande\)/],
  ['armature_corporative:armatura-marte', 12, 'Grande', false, /una Pesante 12 ING \(taglia Grande\)/],
  ['armature_corporative:vulkan', 32, 'Ingombrante', false, /quello del Vulkan 32 ING/],
  ['armature_corporative:powersuit', 16, 'Ingombrante', undefined, /Powersuit occupa 16 ING/],
  ['elmetti:elmetto-wacht', 4, 'Media', false, /Ogni elmetto completo occupa 4 ING \(taglia Media\)/],
  ['elmetti:maschera-filtrante', 2, 'Media', false, /maschera filtrante occupano 2 ING ciascuna/],
  ['elmetti:allerta-tattica', 1, 'Piccola', false, /l.allerta tattica|allerta tattica\./],
];

test('campione di 32 voci contro la riga del manuale che le dà', () => {
  assert.ok(CAMPIONE.length >= 25);
  for (const [rif, ing, taglia, aggancio, riga] of CAMPIONE) {
    const v = voce(rif);
    assert.deepEqual([v.ing, v.taglia, v.aggancio], [ing, taglia, aggancio], rif);
    assert.ok(MANUALE.some((l) => riga.test(l.replace(/\\/g, ''))), `${rif}: la riga citata non è nel manuale (${riga})`);
  }
});

test('nessun campo di prima è cambiato', () => {
  const prima = JSON.parse(readFileSync(new URL('./fixtures/ingombri-281-prima.json', import.meta.url), 'utf8'));
  let confrontate = 0;
  for (const f of Object.keys(prima.file)) { // gli otto file del 281
    const d = JSON.parse(readFileSync(new URL(`../data/equipaggiamento/${f}.json`, import.meta.url), 'utf8'));
    if (d.versione_manuale !== prima.file[f].versione_manuale) continue; // edizione nuova: le voci cambiano apposta
    for (const o of d.oggetti) {
      const era = prima.file[f].voci[o.id];
      if (!era) continue;
      const senza = Object.fromEntries(Object.entries(o).filter(([k]) => !CAMPI.includes(k)));
      assert.equal(createHash('sha256').update(JSON.stringify(senza)).digest('hex').slice(0, 16), era, `${f}:${o.id} non è più quella di prima`);
      confrontate += 1;
    }
  }
  assert.ok(confrontate === 0 || confrontate > 300);
});

test('un nome che vale per due voci non si assegna a nessuna', () => {
  const doppie = [{ rif: 'armi:a', file: 'armi', nome: 'Daga' }, { rif: 'armi_corporative:b', file: 'armi_corporative', nome: 'Daga' }];
  const t = abbina('Daga commerciale', doppie);
  assert.deepEqual(t.voci, []);
  assert.match(t.motivo, /ambiguo/);
  const testo = '#### **Ingombro di coltelli e pugnali**\n\n**3 ING**, taglia Media — Daga commerciale.';
  const esito = leggiIngombri(testo, doppie);
  assert.equal(esito.dati.size, 0);
  assert.match(esito.nonTrovate[0].motivo, /ambiguo/);
});

test('due valori diversi per la stessa voce non si scelgono; il supporto viene solo dalla frase del manuale', () => {
  const una = [{ rif: 'armi:daga', file: 'armi', nome: 'Daga', tipo: 'arma_ravvicinata' }];
  const testo = '#### **Ingombro di coltelli e pugnali**\n\n**3 ING**, taglia Media — Daga.\n\n**4 ING**, taglia Media — Daga.';
  const esito = leggiIngombri(testo, una);
  assert.equal(esito.dati.size, 0);
  assert.match(esito.nonTrovate[0].motivo, /due valori diversi/);
  const sola = leggiIngombri('#### **Ingombro di coltelli e pugnali**\n\n**3 ING**, taglia Media — Daga.', una);
  assert.deepEqual(sola.dati.get('armi:daga').aggancio, undefined, 'senza la frase dei supporti il campo manca');
});

// Niente di tutto questo si vede: le otto tab, rese con e senza i campi nuovi, dicono le stesse cose.
test('a schermo non cambia niente: tab dei PG di prova e suggerimenti, con e senza i campi', () => {
  const pg = [...ESEMPI.map((f) => [f, null]), ['Torvald-Krane_liv6_2026-10-02.json', (s) => aggiungiCoseDeiSette(s, dati).scelte]];
  const rendi = () => pg.flatMap(([f, scelte]) => TAB.map((t) => resa(contesto(f, { attiva: t, scelte })).testo()));
  const rifs = voci().map((v) => v.rif);
  const suggerimenti = () => [...rifs, 'scudi:scudo-medio'].map((r) => testoTooltip('oggetto', r, dati));
  const conT = rendi();
  const conS = suggerimenti();
  assert.ok(conS.at(-1).includes('Medio'), 'la taglia dello scudo si legge come prima');
  for (const f of Object.values(dati.equipaggiamento.file)) for (const o of f.oggetti) {
    delete o.ing; delete o.ing_gruppo; delete o.aggancio;
    if (o.tipo !== 'scudo') delete o.taglia;
  }
  assert.deepEqual(rendi(), conT);
  assert.deepEqual(suggerimenti(), conS);
});
