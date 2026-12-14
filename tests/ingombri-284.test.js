import '../tools/guardia-subito.mjs'; // la guardia sulle cartelle vere, comunque si lanci il test
// Lotto 284 (ingombri, 3 di 5): le dotazioni dell’Equipaggiamento 0.46, i corredi e i robot degli Armamenti 0.95,
// e «ing_gruppo» per ciò che si conta a gruppi. Solo dati: niente di ciò che si vede o si calcola cambia.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dati } from './scheda-aiuti.js';
import { validaDati } from '../src/validate.js';
import { testoTooltip } from '../src/descrizioni.js';
import { testoManuale } from '../tools/manuali.mjs';
import { cartellaTemporanea } from '../tools/cartelle-temporanee.mjs';
import { catalogoEquipaggiamento, leggiEquipaggiamento, leggiTutto, scrivi, testoEquipaggiamento, TAGLIE,
  FILE_EQUIPAGGIAMENTO, FILE_DELLE_FAMIGLIE, CORRISPONDENZE_EQUIPAGGIAMENTO } from '../tools/importa-ingombri.mjs';

const pulite = (t) => t.split(/\r?\n/).map((l) => l.replace(/\\/g, '').trim());
const EQUIP = pulite(testoEquipaggiamento());
const ARMI = pulite(testoManuale('armamenti'));
const CARTELLA = fileURLToPath(new URL('../data/equipaggiamento', import.meta.url));
const FILE_LETTI = [...FILE_EQUIPAGGIAMENTO, ...FILE_DELLE_FAMIGLIE.dispositivi];
const CAMPI = ['ing', 'ing_gruppo', 'taglia', 'aggancio'];
const voci = () => catalogoEquipaggiamento().filter((v) => FILE_LETTI.includes(v.file));
const voce = (rif) => voci().find((v) => v.rif === rif);

// Una riga di tabella nel testo semplice: la cella del nome, seguita (dopo quella che c’è) dalla cella con l’ING.
const rigaDiTabella = (nome, ing) => EQUIP.some((l, i) => l === nome && [1, 2].some((k) => EQUIP[i + k] === ing));

// [voce, ING (numero, o [ing, pezzi, famiglia]), taglia, supporto, la riga del manuale]
const T = (nome, ing) => () => rigaDiTabella(nome, ing);
const E = (re) => () => EQUIP.some((l) => re.test(l));
const A = (re) => () => ARMI.some((l) => re.test(l));
const CAMPIONE = [
  ['dotazioni_personali:torcia-elettrica', 1, 'Piccola', undefined, E(/Torcia elettrica, lampada frontale e bastoncino luminoso occupano ciascuno 1 ING/)],
  ['dotazioni_personali:lanterna-elettrica', 2, 'Media', undefined, E(/La lanterna elettrica occupa 2 ING di taglia Media/)],
  ['dotazioni_personali:abiti-da-viaggio', 4, 'Media', undefined, E(/Gli abiti da viaggio occupano 4 ING/)],
  ['dotazioni_personali:poncho-impermeabile', 1, 'Media', undefined, E(/il poncho impermeabile ripiegato 1 ING/)],
  ['dotazioni_personali:utensile-multiuso', 1, 'Piccola', undefined, E(/utensile multiuso chiuso occupano ciascuno 1 ING/)],
  ['dotazioni_personali:borraccia-da-un-litro', 1, 'Media', 'cintura', E(/La borraccia da un litro occupa 1 ING di taglia Media/)],
  ['dotazioni_personali:zaino-del-silenzio', 4, 'Grande', undefined, T('Zaino del Silenzio vuoto e ripiegato', '4')],
  ['dotazioni_personali:cofanetto-del-silenzio', 2, 'Media', false, E(/Il Cofanetto del Silenzio occupa 2 ING/)],
  ['esplorazione:materassino-isolante', 2, 'Media', undefined, T('Materassino isolante arrotolato', '2')],
  ['esplorazione:passerella-pieghevole', 12, 'Ingombrante', undefined, T('Passerella pieghevole chiusa', '12')],
  ['esplorazione:riparo-pressurizzato', 24, 'Ingombrante', undefined, T('Riparo pressurizzato ripiegato con 4 bombole e dotazione di serie', '24')],
  ['esplorazione:corredo-di-sopravvivenza-ambientale', 6, 'Media', undefined, T('Corredo di sopravvivenza ambientale (tutti gli ambienti)', '6')],
  ['comunicazione:comunicatore-personale', 1, 'Piccola', 'cintura', E(/il comunicatore da squadra e il rilevatore ambientale sono agganciabili alla cintura/)],
  ['comunicazione:stazione-radio-portatile', 4, 'Media', undefined, T('Stazione radio portatile con antenna riposta', '4')],
  ['strumenti_professionali:laboratorio-da-campo-specializzato', 40, 'Ingombrante', undefined, T('Laboratorio da campo specializzato smontato', '40')],
  ['strumenti_professionali:terminale-palmare', 1, 'Piccola', 'cintura', E(/Il terminale palmare è agganciabile alla cintura/)],
  ['sanitario:kit-di-pronto-soccorso-standard', 2, 'Piccola', 'cintura', E(/Il kit Standard è agganciabile alla cintura/)],
  ['sanitario:postazione-medica-da-campo', 40, 'Ingombrante', undefined, T('Postazione medica da campo smontata (scanner, strumenti e 5 set compresi)', '40')],
  ['sanitario:ricarica-nutritiva-sanitaria', 3, 'Media', undefined, T('Ricarica nutritiva sanitaria (confezione da 2,5 kg)', '3')],
  ['sanitario:cartuccia-emostatica', [1, 5, 'dosi sanitarie'], 'Piccola', undefined, T('Cartuccia sanitaria Emostatica', '1 ogni 5¹')],
  ['nec:nec-blu-3', 1, 'Piccola', undefined, T('NEC singolo da 3 cariche', '1')],
  ['nec:pacco-30-verde', 3, 'Media', undefined, T('Pacco da 30 cariche (3 NEC 10)', '3')],
  ['nec:bec-rosso', 256, 'Ingombrante', undefined, T('BEC', '256')],
  ['artefatti:guanti-da-combattimento-mistico', 2, 'Piccola', false, T('Guanti da Combattimento Mistico di Lucas', '2 la coppia')],
  ['artefatti:scrigno-del-primo-giuramento', 12, 'Grande', false, E(/Lo scrigno è di taglia Grande e occupa 12 ING/)],
  ['artefatti:pergamena-di-cura-ferite-3', [1, 3, 'pergamene'], 'Piccola', undefined, T('Pergamene mistiche dei sei tipi del §10.8', '1 ogni 1–3 pergamene')],
  ['manufatti_lunari:balestra-d-osso', 8, 'Grande', 'cinghia', E(/Cinghia su un aggancio compatibile/)],
  ['impianti:gamba-sostitutiva', 8, 'Grande', false, T('Gamba sostitutiva', '8')],
  ['impianti:gamba-sostitutiva-cybertronic', 8, 'Grande', false, E(/Nessuno dispone di un aggancio diretto/)],
  ['impianti:chip-assistenza-atletica', [1, 5, 'chip'], 'Piccola', false, E(/Chip Assistenza e Competenza avanzata/)],
  ['corredi_dispositivi:propulsore-d-assalto-banshee', 12, 'Grande', undefined, A(/Il jetpack riposto occupa 12 ING/)],
  ['corredi_dispositivi:iron-mastiff', 16, 'Ingombrante', undefined, A(/il telaio con il NEC Rosso 10 installato occupa 16 ING/)],
  ['corredi_dispositivi:ape-capitol', 20, 'Ingombrante', false, A(/il telaio completo dell.APE Capitol occupa 20 ING/)],
  ['corredi_dispositivi:corredo-per-operazioni-subacquee', 6, 'Grande', false, A(/Operazioni subacquee \(6 ING\)/)],
  ['corredi_dispositivi:artificiere-mishima', 4, 'Media', false, A(/Artificiere \(4 ING\)/)],
  ['corredi_dispositivi:consultazione-occultistica', 3, 'Media', false, A(/Consultazione occultistica \(3 ING\)/)],
  ['corredi_dispositivi:ias3200-imbracatura-antigravita', 12, 'Grande', false, A(/IAS3200[^|]*\(12 ING/)],
  ['unita_robotiche:cuirassier-attila', 32, 'Ingombrante', undefined, A(/il telaio con la CEC Rossa installata occupa 32 ING/)],
];

test(`campione di ${CAMPIONE.length} voci delle famiglie del 284 contro il manuale`, () => {
  assert.ok(CAMPIONE.length >= 30);
  for (const [rif, ing, taglia, aggancio, nelManuale] of CAMPIONE) {
    const v = voce(rif);
    const detto = Array.isArray(ing) ? [v.ing_gruppo?.ing, v.ing_gruppo?.pezzi, v.ing_gruppo?.famiglia] : v.ing;
    assert.deepEqual([detto, v.taglia, v.aggancio], [ing, taglia, aggancio], rif);
    assert.ok(nelManuale(), `${rif}: la riga citata non è nel manuale`);
  }
});

test('le voci dicono quello che dice il lettore: un campo nuovo che manca, o uno in più, si vede', () => {
  const { dati: letti, conflitti } = leggiTutto();
  assert.deepEqual(conflitti, []);
  const campi = (o) => Object.fromEntries(CAMPI.filter((k) => o?.[k] !== undefined).map((k) => [k, o[k]]));
  for (const v of voci()) assert.deepEqual(campi(v), campi(letti.get(v.rif)), v.rif);
  for (const v of voci()) {
    if (v.taglia !== undefined) assert.ok(TAGLIE.includes(v.taglia), `${v.rif}: ${v.taglia}`);
    if (v.ing !== undefined || v.ing_gruppo) assert.ok(v.taglia, `${v.rif}: senza taglia`);
  }
});

test('restano senza ingombro i contenitori, le voci che il manuale non scrive e quelle ambigue', () => {
  const senza = voci().filter((v) => v.ing === undefined && !v.ing_gruppo).map((v) => v.id).sort();
  assert.deepEqual(senza, [
    'anello-di-rigenerazione-9', 'borsa-a-tracolla', 'chroma-viola-frammento', 'cintura-attrezzata', 'cofanetto-del-silenzio-corazzato-warden-tc',
    'confezione-da-cinque-cartucce-chirurgiche', 'corredo-agricolo-standard-allevamento', 'corredo-d-intrusione-asa', 'custodia-impermeabile',
    'gambe-potenziate-in-coppia', 'gambe-potenziate-in-coppia-cybertronic', 'kit-di-controsorveglianza-asa', 'kit-di-pronto-soccorso-improvvisato',
    'modulo-esorcizzare-corruzione-12-warden-tc', 'modulo-individuare-6-warden-tc', 'sacca-pieghevole', 'strumento-musicale-portatile-acustico',
    'strumento-musicale-portatile-elettronico', 'valigetta-investigativa-asa', 'zaino-da-viaggio',
  ]);
});

test('a gruppi: 90 voci, comprese le 29 degli Armamenti, una famiglia conta allo stesso modo ovunque', () => {
  const tutte = [...voci(), ...catalogoEquipaggiamento().filter((v) => v.file === 'armi_distanza'),
    ...JSON.parse(readFileSync(join(CARTELLA, 'munizioni.json'), 'utf8')).oggetti];
  const aGruppi = new Map(tutte.filter((v) => v.ing_gruppo).map((v) => [v.id, v]));
  assert.equal(aGruppi.size, 90);
  const conArmi = leggiTutto().armamenti.daRappresentare.filter((g) => g.rif);
  assert.equal(conArmi.length, 29);
  for (const g of conArmi) assert.deepEqual([aGruppi.get(g.rif.split(':')[1]).ing_gruppo.pezzi, aGruppi.get(g.rif.split(':')[1]).ing], [g.pezzi, undefined], g.rif);
  assert.equal(aGruppi.get('dardo-stordente').ing_gruppo.famiglia, aGruppi.get('dardo-sedativo').ing_gruppo.famiglia);
});

test('un nome ambiguo o una sigla diversa non si assegnano', () => {
  assert.equal(CORRISPONDENZE_EQUIPAGGIAMENTO['Valigetta investigativa SIA'], undefined);
  const tabella = ['Dotazione riposta', '\tING', '\tTaglia', '\tTorcia doppia', '\t1', '\tPiccola', '\tValigetta investigativa SIA', '\t4', '\tMedia', ''].join('\n');
  const doppie = [{ rif: 'esplorazione:a', file: 'esplorazione', id: 'a', nome: 'Torcia doppia' }, { rif: 'comunicazione:b', file: 'comunicazione', id: 'b', nome: 'Torcia doppia' },
    { rif: 'corredi_dispositivi:c', file: 'corredi_dispositivi', id: 'c', nome: 'Valigetta investigativa SIA' }];
  const esito = leggiEquipaggiamento(tabella, doppie);
  assert.equal(esito.dati.size, 0);
  assert.match(esito.nonTrovate.find((x) => x.nome === 'Torcia doppia').motivo, /ambiguo/);
  assert.match(esito.nonTrovate.find((x) => x.nome === 'Valigetta investigativa SIA').motivo, /sigle/);
});

test('il validatore rifiuta un gruppo incoerente', () => {
  assert.deepEqual(validaDati(dati), []);
  const errori = (cambia) => {
    const rotti = structuredClone(dati);
    const l = rotti.equipaggiamento.file.sanitario.oggetti;
    cambia(l.find((o) => o.id === 'cartuccia-emostatica'), l.find((o) => o.id === 'cartuccia-curativa'));
    return validaDati(rotti).map((e) => e.chiave);
  };
  for (const [detto, cambia] of [
    ['ing per pezzo insieme al gruppo', (a) => { a.ing = 1; }],
    ['stessa famiglia, altro conto', (a, b) => { b.ing_gruppo.pezzi = 6; }],
    ['pezzi a uno', (a) => { a.ing_gruppo.pezzi = 1; }],
    ['senza famiglia', (a) => { delete a.ing_gruppo.famiglia; }],
    ['ing del gruppo a zero', (a) => { a.ing_gruppo.ing = 0; }],
  ]) assert.ok(errori(cambia).some((k) => k.endsWith('.ing_gruppo')), detto);
});

test('nessun campo di prima è cambiato, in nessuna voce del catalogo', () => {
  const prima = JSON.parse(readFileSync(new URL('./fixtures/ingombri-284-prima.json', import.meta.url), 'utf8'));
  let confrontate = 0;
  for (const [f, { versione, voci: era }] of Object.entries(prima.file)) {
    const d = JSON.parse(readFileSync(join(CARTELLA, `${f}.json`), 'utf8'));
    if (d.versione_manuale !== versione) continue; // edizione nuova: le voci cambiano apposta
    for (const o of d.oggetti) {
      const x = era[o.id];
      if (!x) continue;
      const senza = Object.fromEntries(Object.entries(o).filter(([k]) => !CAMPI.includes(k) || x.aveva.includes(k)));
      assert.equal(createHash('sha256').update(JSON.stringify(senza)).digest('hex').slice(0, 16), x.h, `${f}:${o.id} non è più quella di prima`);
      confrontate += 1;
    }
  }
  assert.ok(confrontate === 0 || confrontate > 800, String(confrontate));
});

test('a schermo e nei suggerimenti non cambia niente, su tutto il catalogo', () => {
  const file = readdirSync(CARTELLA).filter((f) => f !== 'index.json').map((f) => f.slice(0, -5));
  const rifs = file.flatMap((f) => Object.entries(dati.equipaggiamento.file).find(([id]) => id === f)?.[1].oggetti.map((o) => `${f}:${o.id}`) ?? []);
  assert.ok(rifs.length > 800, String(rifs.length));
  const tutti = () => rifs.map((r) => testoTooltip('oggetto', r, dati));
  const con = tutti();
  const salvati = structuredClone(dati.equipaggiamento.file);
  for (const f of Object.values(dati.equipaggiamento.file)) for (const o of f.oggetti) {
    delete o.ing; delete o.ing_gruppo; delete o.aggancio;
    if (o.tipo !== 'scudo') delete o.taglia;
  }
  try { assert.deepEqual(tutti(), con); } finally { dati.equipaggiamento.file = salvati; }
});

test('rifare la scrittura sui dati di oggi non cambia un byte', () => {
  const dir = cartellaTemporanea('ingombri-284-');
  cpSync(CARTELLA, dir, { recursive: true });
  scrivi(leggiTutto(), dir);
  for (const f of readdirSync(CARTELLA)) assert.equal(readFileSync(join(dir, f), 'utf8'), readFileSync(join(CARTELLA, f), 'utf8'), f);
});
