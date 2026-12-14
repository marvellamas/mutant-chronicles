import '../tools/guardia-subito.mjs'; // la guardia sulle cartelle vere, comunque si lanci il test
// Lotto 282 (ingombri, 2 di 5): il resto dei dati degli Armamenti 0.95 (munizioni, caricatori, granate,
// razzi, rinforzi, CyberArmi, dotazione ASA). Niente di ciò che si vede o si calcola cambia.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dati } from './scheda-aiuti.js';
import { testoTooltip } from '../src/descrizioni.js';
import { testoManuale } from '../tools/manuali.mjs';
import { cartellaTemporanea } from '../tools/cartelle-temporanee.mjs';
import { catalogo, leggiIngombri, leggiTutto, scrivi, NOMI_DI_PARAGRAFO, TAGLIE, FILE_DELLE_FAMIGLIE } from '../tools/importa-ingombri.mjs';

const MANUALE = testoManuale('armamenti').split(/\r?\n/).map((l) => l.replace(/\\/g, ''));
const CAMPI = ['ing', 'ing_gruppo', 'taglia', 'aggancio']; // «ing_gruppo» dal lotto 284
const PRIMA = JSON.parse(readFileSync(new URL('./fixtures/ingombri-282-prima.json', import.meta.url), 'utf8'));
const CARTELLA = fileURLToPath(new URL('../data/equipaggiamento', import.meta.url));
const leggi = (f, dir = CARTELLA) => JSON.parse(readFileSync(join(dir, `${f}.json`), 'utf8'));
const voce = (rif) => catalogo().find((v) => v.rif === rif);

// [voce, ING, taglia, supporto, riga del manuale: quello che ci deve essere scritto]
const CAMPIONE = [
  ['munizioni:caricatore-vuoto-per-arma-leggera', 1, 'Piccola', undefined, /per Arma Leggera occupa 1 ING di taglia Piccola/],
  ['munizioni:caricatore-vuoto-per-arma-media', 2, 'Piccola', undefined, /per Arma Media occupa 2 ING di taglia Piccola/],
  ['munizioni:caricatore-vuoto-per-arma-pesante', 3, 'Media', undefined, /per Arma Pesante occupa 3 ING di taglia Media/],
  ['accessori_armi:ricarica-per-tamburo', 1, 'Piccola', undefined, /carichino rapido per tamburo.*ciascuno 1 ING di taglia Piccola/],
  ['accessori_armi:ricarica-per-serbatoio', 1, 'Piccola', undefined, /carichino rapido per serbatoio.*ciascuno 1 ING di taglia Piccola/],
  ['munizioni:contenitore-di-alimentazione-vuoto', 6, 'Media', undefined, /contenitore occupa 6 ING di taglia Media/i],
  ['munizioni:contenitore-di-alimentazione-nimrod', 12, 'Media', undefined, /ingombro esterno è di 12 ING di taglia Media/],
  ['armi_distanza:granata-a-frammentazione', 1, 'Piccola', undefined, /formato standard \(Frammentazione standard.*occupa 1 ING di taglia Piccola/],
  ['munizioni:granata-a-frammentazione-pesante', 2, 'Piccola', undefined, /Frammentazione pesante del Deathlock Drum occupa 2 ING di taglia Piccola/],
  ['munizioni:razzo-standard', 4, 'Media', undefined, /razzo standard.*occupano ciascuno 4 ING di taglia Media/],
  ['munizioni:razzo-a-carica-maggiorata', 4, 'Media', undefined, /razzo a carica maggiorata del Southpaw occupano ciascuno 4 ING/],
  ['munizioni:razzo-arg17', 6, 'Grande', undefined, /razzo ARG-17.*6 ING di taglia Grande/],
  ['munizioni:razzo-ssw5500', 6, 'Grande', undefined, /SSW5500 occupano ciascuno 6 ING di taglia Grande/],
  ['munizioni:cella-ravvicinata-comune', 1, 'Piccola', undefined, /NEC singolo occupa 1 ING.*Ravvicinato comune/],
  ['munizioni:pacco-nec-nemesis-214', 1, 'Piccola', undefined, /NEC singolo.*il Nemesis 214/],
  ['munizioni:cella-del-fucile-al-plasma-commerciale', 2, 'Piccola', undefined, /pacchi da due NEC occupano 2 ING.*Plasma commerciale/],
  ['munizioni:pacco-nec-purifier', 2, 'Piccola', undefined, /pacco del Purifier.*Occupa 2 ING di taglia Piccola/],
  ['munizioni:cella-hellblazer', 3, 'Media', undefined, /tre NEC dell.Hellblazer.*occupano 3 ING di taglia Media/],
  ['munizioni:pacco-nec-gehemmapuker', 5, 'Media', undefined, /cinque NEC del Gehemmapuker occupa 5 ING di taglia Media/],
  ['rinforzi:soprabito-balistico', 3, 'Media', false, /Soprabito balistico.*Da riposto occupa 3 ING/],
  ['rinforzi:mantello-balistico', 2, 'Media', false, /Mantello balistico.*Da riposto occupa 2 ING/],
  ['rinforzi:kit-di-piastre-supplementari-pesanti', 4, 'Media', false, /piastre supplementari pesanti.*occupa 4 ING/],
  ['rinforzi:soprabito-sia', 3, 'Media', false, /Soprabito SIA occupano ciascuno 3 ING/],
  ['rinforzi:piastre-eisenwall', 4, 'Media', false, /Piastre Eisenwall \| Pesante, 4 ING/],
  ['rinforzi:rivestimento-cs-r10', 2, 'Media', false, /Rivestimento CS-R10 \| Leggero, 2 ING/],
  ['rinforzi:soprabito-asa-riservato', 3, 'Media', false, /Soprabito SIA riservato \| Leggero, 3 ING/],
  ['rinforzi:piastre-flessibili-etoiles', 3, 'Media', false, /Piastre flessibili Étoiles \(3 ING\)/],
  ['rinforzi:rinforzo-flessibile-mortificator', 2, 'Media', false, /Rinforzo flessibile Mortificator \(2 ING\)/],
  ['rinforzi:mantello-venusiano', 2, 'Media', false, /Da riposto occupa 2 ING\. È di taglia Media/],
  ['armi:cyberarma', 2, 'Media', undefined, /CyberArmi disattivate.*occupano 2 ING ciascuno, taglia Media/],
  ['armi:cyberarma-verde', 2, 'Media', undefined, /Tutti i modelli attuali occupano 2 ING/],
  ['armature_corporative:divisa-d-ordinanza-asa', 6, 'Media', false, /Divisa operativa occupano 6 ING ciascuna/],
  ['armature_corporative:divisa-operativa-asa', 6, 'Media', false, /Divisa operativa occupano 6 ING ciascuna/],
  ['rinforzi:soprabito-asa', 3, 'Media', undefined, /Soprabito di ordinanza occupa 3 ING/],
  ['elmetti:elmetto-asa-recon', 4, 'Media', false, /Elmetto Recon 4 ING/],
  ['armi_distanza_corporative:modulo-al-plasma-banshee', 3, 'Media', undefined, /modulo riposto occupa 3 ING \(taglia Media\)/],
];

test(`campione di ${CAMPIONE.length} voci delle famiglie del 282 contro la riga del manuale`, () => {
  assert.ok(CAMPIONE.length >= 25);
  for (const [rif, ing, taglia, aggancio, riga] of CAMPIONE) {
    const v = voce(rif);
    assert.deepEqual([v.ing, v.taglia, v.aggancio], [ing, taglia, aggancio], rif);
    assert.ok(MANUALE.some((l) => riga.test(l)), `${rif}: la riga citata non è nel manuale (${riga})`);
  }
});

test('coperte le voci che il manuale dà, con ING e taglia; le altre restano senza campo, non a zero', () => {
  const quante = Object.fromEntries(Object.entries(FILE_DELLE_FAMIGLIE).map(([f, file]) => {
    const tutte = catalogo().filter((v) => file.includes(v.file));
    for (const v of tutte.filter((x) => x.ing !== undefined)) {
      assert.ok(Number.isInteger(v.ing) && v.ing > 0, v.rif);
      if (v.tipo !== 'arma_distanza' || v.taglia !== undefined) assert.ok(TAGLIE.includes(v.taglia), `${v.rif}: ${v.taglia}`);
    }
    return [f, `${tutte.filter((v) => v.ing !== undefined).length}/${tutte.length}`];
  }));
  assert.deepEqual(quante, { mischia: '75/76', distanza: '130/151', accessori: '15/16', protezioni: '128/128', munizioni: '20/48', rinforzi: '31/33', scudi: '0/37', dispositivi: '58/61' });
  for (const rif of ['rinforzi:rinforzo-leggero', 'rinforzi:rinforzo-pesante', 'scudi:scudo-medio']) assert.equal(voce(rif).ing, undefined, rif);
});

test('«1 ING ogni N pezzi» non diventa un ING per pezzo: si elenca, con i numeri', () => {
  const { daRappresentare } = leggiIngombri();
  const conVoce = daRappresentare.filter((g) => g.rif);
  assert.equal(conVoce.length, 29, 'munizioni sciolte, speciali, frecce, dardi, Nimrod e shuriken');
  for (const g of conVoce) assert.equal(voce(g.rif).ing, undefined, g.rif);
  assert.deepEqual(daRappresentare.filter((g) => !g.rif).map((g) => [g.nome, g.pezzi]),
    [['Quadrelli lunari d’osso', 5], ['Nastro di proiettili da fucile', 20], ['Nastro di proiettili pesanti', 5], ['Nastro di cartucce Nimrod', 2]]);
  const pezzi = Object.fromEntries(conVoce.map((g) => [g.rif, g.pezzi]));
  assert.deepEqual(['proiettili-da-pistola', 'proiettili-da-fucile-incendiaria', 'cartucce-a-pallini', 'proiettili-pesanti', 'frecce', 'dardo-sedativo', 'cartucce-nimrod'].map((x) => pezzi[`munizioni:${x}`]),
    [30, 20, 10, 5, 5, 4, 2]);
});

test('le corrispondenze di nome sono dichiarate, e un nome che vale per due voci non si assegna', () => {
  assert.equal(NOMI_DI_PARAGRAFO['razzo ARG-17'], 'Razzo ARG17');
  const doppie = [{ rif: 'munizioni:a', file: 'munizioni', nome: 'Razzo standard' }, { rif: 'munizioni:b', file: 'munizioni', nome: 'Razzo standard' }];
  const riga = 'Ingombro dei razzi di riserva. Il razzo standard e il razzo a carica maggiorata del Southpaw occupano ciascuno 4 ING di taglia Media. Il razzo ARG-17 e il razzo SSW5500 occupano ciascuno 6 ING di taglia Grande.';
  const esito = leggiIngombri(riga, doppie);
  assert.equal(esito.dati.size, 0);
  assert.match(esito.nonTrovate.find((x) => x.nome === 'Razzo standard').motivo, /ambiguo/);
});

test('nessun campo di prima è cambiato, in nessuna delle voci', () => {
  let confrontate = 0;
  for (const [f, { versione_manuale: versione, voci }] of Object.entries(PRIMA.file)) {
    const d = leggi(f);
    if (d.versione_manuale !== versione) continue; // edizione nuova: le voci cambiano apposta
    for (const o of d.oggetti) {
      const era = voci[o.id];
      if (!era) continue;
      const senza = Object.fromEntries(Object.entries(o).filter(([k]) => !CAMPI.includes(k) || era.aveva.includes(k)));
      assert.equal(createHash('sha256').update(JSON.stringify(senza)).digest('hex').slice(0, 16), era.h, `${f}:${o.id} non è più quella di prima`);
      confrontate += 1;
    }
  }
  assert.ok(confrontate === 0 || confrontate > 450, String(confrontate));
});

test('gli scudi non si toccano: stessa categoria in scheda, nessun campo nuovo, il file non si riscrive', () => {
  const scudi = leggi('scudi').oggetti;
  for (const o of scudi) {
    assert.equal(o.ing, undefined, o.id);
    assert.equal(o.aggancio, undefined, o.id);
    assert.ok(o.taglia, o.id);
    assert.ok(testoTooltip('oggetto', `scudi:${o.id}`, dati).includes(o.taglia), o.id);
  }
  // anche se domani il lettore desse un ingombro a uno scudo, la sua categoria resta
  const dir = cartellaTemporanea('ingombri-282-');
  cpSync(CARTELLA, dir, { recursive: true });
  const grezzo = readFileSync(join(dir, 'scudi.json'), 'utf8');
  const esito = leggiTutto();
  scrivi(esito, dir);
  assert.equal(readFileSync(join(dir, 'scudi.json'), 'utf8'), grezzo, 'senza ingombri il file resta byte per byte');
  esito.dati.set(`scudi:${scudi[0].id}`, { ing: 7, taglia: 'Media' });
  scrivi(esito, dir);
  const dopo = leggi('scudi', dir).oggetti[0];
  assert.deepEqual([dopo.ing, dopo.taglia], [7, scudi[0].taglia]);
});

test('rifare la scrittura sui dati di oggi non cambia un byte', () => {
  const dir = cartellaTemporanea('ingombri-282-');
  cpSync(CARTELLA, dir, { recursive: true });
  scrivi(leggiTutto(), dir);
  for (const f of Object.values(FILE_DELLE_FAMIGLIE).flat()) {
    assert.equal(readFileSync(join(dir, `${f}.json`), 'utf8'), readFileSync(join(CARTELLA, `${f}.json`), 'utf8'), f);
  }
});
