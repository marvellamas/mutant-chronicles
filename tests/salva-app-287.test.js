// Lotto 287 (19/12/2026): la rete di sicurezza dell'APP. Si salva il codice prima di un aggiornamento e si può rimetterlo
// («Torna alla versione precedente dell'app»), senza mai toccare i dati. Tutto su cartelle temporanee: l'app vera e le
// cartelle vere non si toccano (e la guardia lo garantisce).
import '../tools/guardia-subito.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, statSync, cpSync, unlinkSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';
import { cartellaTemporanea } from '../tools/cartelle-temporanee.mjs';
import { creaZip } from '../tools/salva-sessione.mjs';
import {
  CARTELLE_APP, FILE_APP, FILE_ATTESI, NOME_MANIFESTO, ZIP_DA_TENERE, elencoApp, improntaApp, salvaApp, ripristinaApp, controllaZipApp,
  elencoZipApp, nomeZipApp, eNomeDiApp,
} from '../tools/salva-app.mjs';
import { elencoLocali } from '../tools/dati-locali.mjs';
import { VOCI } from '../tools/menu.mjs';

const REPO = new URL('..', import.meta.url);
const leggi = (p) => readFileSync(new URL(p, REPO), 'utf8');

/** Un'app finta con i file attesi, due versioni possibili, e dati e impostazioni accanto. */
function appFinta(nome, versione = 'v1') {
  const r = cartellaTemporanea(nome);
  const w = (f, t) => { mkdirSync(join(r, f, '..'), { recursive: true }); writeFileSync(join(r, f), t); };
  for (const f of FILE_ATTESI) w(f, `${f} ${versione}\n`);
  w('versione.json', JSON.stringify({ versione, data: '2026-12-19 10:00' }));
  w('novita.json', JSON.stringify({ titolo: 'Prova' }));
  w('css/style.css', `body{} /* ${versione} */`);
  w('tools/file-locali.json', readFileSync(new URL('tools/file-locali.json', REPO), 'utf8'));
  // dati e impostazioni di questo PC: non sono mai app
  w('personaggi/Oshi.json', '{"nome":"Oshi"}');
  w('veicoli/v1.json', '{}');
  w('scene/s1.json', '{}');
  w('istantanee/x/stato.json', '{}');
  w('salvataggi/sessione_2026-12-19_1000.zip', 'dati');
  w('config-salvataggi.json', '{"autosave_minuti":5}');
  w('avvisi/avvisi.json', '{}');
  w('.versione', 'x');
  w('img/originali/grande.png', 'locale');
  w('node_modules/pacchetto/index.js', 'x');
  return r;
}
const sha = (b) => createHash('sha1').update(b).digest('hex');
/** Impronta di un'intera cartella (nomi e contenuti), per provare che i dati non si sono mossi. */
function improntaCartella(dir) {
  const h = createHash('sha1');
  const giro = (d) => { for (const n of readdirSync(d).sort()) { const p = join(d, n); if (statSync(p).isDirectory()) giro(p); else h.update(`${relative(dir, p)}|${sha(readFileSync(p))}\n`); } };
  if (existsSync(dir)) giro(dir);
  return h.digest('hex');
}
const DATI = ['personaggi', 'veicoli', 'scene', 'istantanee', 'avvisi', 'img/originali', 'node_modules'];
const improntaDati = (r) => ({ ...Object.fromEntries(DATI.map((d) => [d, improntaCartella(join(r, d))])), config: sha(readFileSync(join(r, 'config-salvataggi.json'))), versione: sha(readFileSync(join(r, '.versione'))) });
const minuto = (k) => new Date(2026, 11, 19, 10, k);

test('l\'elenco dell\'app: codice e cataloghi, mai dati, impostazioni o ciò che si rigenera', () => {
  const dati = elencoLocali(new URL('.', REPO).pathname.replace(/^\/([A-Za-z]:)/, '$1')).cartelle;
  for (const c of CARTELLE_APP) assert.ok(!dati.includes(c), `«${c}» è una cartella di dati e sta fra quelle dell'app`);
  for (const f of FILE_APP) assert.ok(!dati.includes(f) && f !== 'config-salvataggi.json', f);
  const r = appFinta('elenco');
  const nomi = elencoApp(r).map((f) => f.nome);
  assert.ok(nomi.includes('index.html') && nomi.includes('css/style.css') && nomi.includes('tools/file-locali.json'));
  for (const n of nomi) assert.ok(eNomeDiApp(n), n);
  for (const vietato of ['personaggi/', 'veicoli/', 'scene/', 'istantanee/', 'salvataggi/', 'avvisi/', 'img/originali/', 'node_modules/', 'config-salvataggi.json', '.versione']) {
    assert.equal(nomi.filter((n) => n === vietato || n.startsWith(vietato)).length, 0, `«${vietato}» nell'elenco dell'app`);
  }
  // sull'app vera: pochi MB, lontano dai 100
  const vera = elencoApp(new URL('.', REPO).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
  assert.ok(vera.length > 100);
  assert.ok(vera.reduce((s, f) => s + f.dimensione, 0) < 100 * 1024 * 1024, 'il codice dell\'app pesa più di 100 MB');
});

test('salvaApp: zip con versione e data nel nome, solo codice, e riletto', () => {
  const r = appFinta('salva');
  const sal = join(r, 'salvataggi');
  const e = salvaApp({ radice: r, salvataggi: sal, adesso: minuto(5) });
  assert.equal(e.ok, true, e.motivo);
  assert.equal(e.nome, 'app-v1_2026-12-19_1005.zip');
  assert.equal(e.nome, nomeZipApp('v1', minuto(5)));
  const c = controllaZipApp(readFileSync(e.zip), r);
  assert.equal(c.ok, true);
  assert.equal(c.manifesto.versione, 'v1');
  assert.ok(Object.keys(c.voci).every(eNomeDiApp));
  assert.ok(!Object.keys(c.voci).some((n) => /^(personaggi|salvataggi|istantanee|veicoli|scene|avvisi|node_modules)\//.test(n) || n === 'config-salvataggi.json'));
  assert.equal(readdirSync(sal).filter((n) => n.includes('.tmp-')).length, 0, 'resta un file provvisorio');
  assert.equal(elencoZipApp(sal)[0].versione, 'v1');
});

test('si tengono gli ultimi cinque zip, e i vecchi si tolgono solo dopo che il nuovo c\'è', () => {
  const r = appFinta('cinque');
  const sal = join(r, 'salvataggi');
  for (let k = 1; k <= 7; k++) assert.equal(salvaApp({ radice: r, salvataggi: sal, adesso: minuto(k) }).ok, true);
  const dopo = elencoZipApp(sal);
  assert.equal(ZIP_DA_TENERE, 5);
  assert.equal(dopo.length, 5);
  assert.deepEqual(dopo.map((z) => z.quando.getMinutes()), [7, 6, 5, 4, 3]);
  // la copia «prima di un ritorno» ha il suo conto, e non porta via quelle degli aggiornamenti
  assert.equal(salvaApp({ radice: r, salvataggi: sal, adesso: minuto(20), ritorno: true }).ok, true);
  assert.equal(elencoZipApp(sal).filter((z) => !z.ritorno).length, 5);
  // se il salvataggio non riesce, nessuno zip vecchio sparisce
  const prima = readdirSync(sal).sort();
  const intralcio = join(r, 'non-una-cartella');
  writeFileSync(intralcio, 'file');
  const x = salvaApp({ radice: r, salvataggi: join(intralcio, 'dentro'), adesso: minuto(30) });
  assert.equal(x.ok, false);
  assert.match(x.motivo, /\S/);
  assert.deepEqual(readdirSync(sal).sort(), prima);
});

test('senza il codice dell\'app (niente index.html) la copia non parte, e lo dice', () => {
  const r = cartellaTemporanea('vuota');
  const e = salvaApp({ radice: r, salvataggi: join(r, 'salvataggi') });
  assert.equal(e.ok, false);
  assert.match(e.motivo, /index\.html/);
  assert.equal(existsSync(join(r, 'salvataggi')), false);
});

test('torna alla versione precedente: il codice è identico, i dati non si muovono, e il ritorno si può annullare', async () => {
  const r = appFinta('ritorno', 'v1');
  const sal = join(r, 'salvataggi');
  const z1 = salvaApp({ radice: r, salvataggi: sal, adesso: minuto(1) });
  assert.equal(z1.ok, true);
  const impronta1 = improntaApp(r);
  const datiPrima = improntaDati(r);
  // «aggiornamento» che rompe: file cambiati, un file nuovo, uno tolto
  writeFileSync(join(r, 'src/rules.js'), 'ROTTO');
  writeFileSync(join(r, 'src/nuovo.js'), 'solo in v2');
  unlinkSync(join(r, 'css/style.css'));
  writeFileSync(join(r, 'versione.json'), JSON.stringify({ versione: 'v2', data: '2026-12-19 11:00' }));
  assert.notEqual(improntaApp(r), impronta1);
  const datiDopoRottura = improntaDati(r);
  assert.deepEqual(datiDopoRottura, datiPrima);
  const e = await ripristinaApp({ radice: r, zip: z1.zip, salvataggi: sal, adesso: minuto(2) });
  assert.equal(e.ok, true, e.motivo);
  assert.equal(improntaApp(r), impronta1, 'il codice non è tornato identico');
  assert.equal(existsSync(join(r, 'src/nuovo.js')), false, 'un file che nella versione di prima non c\'era è rimasto');
  assert.deepEqual(improntaDati(r), datiPrima, 'un dato o un\'impostazione è cambiato');
  assert.equal(readFileSync(join(r, 'salvataggi/sessione_2026-12-19_1000.zip'), 'utf8'), 'dati');
  // la versione di prima del ritorno è stata salvata, e si può tornarci
  assert.equal(e.copia.nome, 'app-v2_2026-12-19_1002-prima-del-ritorno.zip');
  const indietro = await ripristinaApp({ radice: r, zip: e.copia.zip, salvataggi: sal, adesso: minuto(3) });
  assert.equal(indietro.ok, true, indietro.motivo);
  assert.equal(readFileSync(join(r, 'src/rules.js'), 'utf8'), 'ROTTO');
  assert.deepEqual(improntaDati(r), datiPrima);
});

test('server acceso, zip rovinato, zip senza i file attesi o con dati dentro: non si tocca niente', async () => {
  const r = appFinta('rifiuti');
  const sal = join(r, 'salvataggi');
  const buono = salvaApp({ radice: r, salvataggi: sal, adesso: minuto(1) });
  writeFileSync(join(r, 'src/rules.js'), 'MODIFICATO');
  const fotografia = () => ({ app: improntaApp(r), dati: improntaDati(r), zip: readdirSync(sal).sort() });
  const prima = fotografia();

  // server acceso
  const acceso = await ripristinaApp({ radice: r, zip: buono.zip, salvataggi: sal, serverAcceso: async () => true });
  assert.equal(acceso.ok, false);
  assert.match(acceso.motivo, /acceso/);
  assert.deepEqual(fotografia(), prima);

  // zip rovinato (un byte cambiato dentro un file) e non-zip
  const rovinato = join(sal, 'app-v1_2026-12-19_1009.zip');
  const bytes = Buffer.from(readFileSync(buono.zip));
  bytes[30 + bytes.readUInt16LE(26) + 1] ^= 0xff; // un byte dei dati del primo file
  writeFileSync(rovinato, bytes);
  const brutto = await ripristinaApp({ radice: r, zip: rovinato, salvataggi: sal });
  assert.equal(brutto.ok, false);
  const nonZip = join(sal, 'app-v1_2026-12-19_1008.zip');
  writeFileSync(nonZip, 'non sono uno zip');
  assert.equal((await ripristinaApp({ radice: r, zip: nonZip, salvataggi: sal })).ok, false);

  // zip senza un file atteso
  const voci = (extra = [], senza = []) => [
    ...FILE_ATTESI.filter((f) => !senza.includes(f)).map((f) => ({ nome: f, dati: Buffer.from('x'), mtime: minuto(1) })),
    { nome: NOME_MANIFESTO, dati: Buffer.from(JSON.stringify({ tipo: 'mutant-app', versione: 'vX', file: 1 })), mtime: minuto(1) },
    ...extra.map((n) => ({ nome: n, dati: Buffer.from('x'), mtime: minuto(1) })),
  ];
  const senzaFile = join(sal, 'app-vX_2026-12-19_1007.zip');
  writeFileSync(senzaFile, creaZip(voci([], ['server.mjs'])));
  const r1 = await ripristinaApp({ radice: r, zip: senzaFile, salvataggi: sal });
  assert.equal(r1.ok, false);
  assert.match(r1.motivo, /server\.mjs/);

  // zip con un dato dentro, o con un percorso che esce dalla cartella
  for (const extra of ['personaggi/Oshi.json', 'config-salvataggi.json', 'img/originali/x.png', '../fuori.txt']) {
    const z = join(sal, `app-vX_2026-12-19_10${String(10 + extra.length % 40)}.zip`);
    writeFileSync(z, creaZip(voci([extra])));
    const e = await ripristinaApp({ radice: r, zip: z, salvataggi: sal });
    assert.equal(e.ok, false, extra);
  }
  // uno zip senza manifesto
  const senzaManifesto = join(sal, 'app-vY_2026-12-19_1006.zip');
  writeFileSync(senzaManifesto, creaZip(FILE_ATTESI.map((f) => ({ nome: f, dati: Buffer.from('x'), mtime: minuto(1) }))));
  assert.equal((await ripristinaApp({ radice: r, zip: senzaManifesto, salvataggi: sal })).ok, false);

  const dopo = fotografia();
  assert.equal(dopo.app, prima.app, 'il codice è cambiato');
  assert.deepEqual(dopo.dati, prima.dati);
  // gli zip di prova che ho scritto io sono gli unici in più: nessuna «copia prima del ritorno» è nata
  assert.equal(readdirSync(sal).filter((n) => n.includes(SUFFISSO)).length, 0);
});
const SUFFISSO = 'prima-del-ritorno';

test('se la copia della versione di adesso non riesce, il ritorno non parte', async () => {
  const r = appFinta('senzacopia');
  const sal = join(r, 'salvataggi');
  const buono = salvaApp({ radice: r, salvataggi: sal, adesso: minuto(1) });
  writeFileSync(join(r, 'src/rules.js'), 'MODIFICATO');
  const prima = improntaApp(r);
  // «salvataggi» di destinazione impossibile: un file al posto della cartella
  const finta = join(r, 'file-al-posto-della-cartella');
  writeFileSync(finta, 'x');
  const e = await ripristinaApp({ radice: r, zip: buono.zip, salvataggi: join(finta, 'sotto') });
  assert.equal(e.ok, false);
  assert.match(e.motivo, /non tocco niente/);
  assert.equal(improntaApp(r), prima);
});

test('la voce V esiste nel menu, nel .bat e in console, e la voce 2 salva l\'app prima di aggiornare', () => {
  const v = VOCI.find((x) => x.id === 'app-indietro');
  assert.ok(v, 'manca la voce nel menu');
  assert.equal(v.tasto, 'V');
  assert.match(v.descrizione, /SI|conferma/);
  assert.doesNotMatch(`${v.etichetta}${v.descrizione}`, /[^\x09\x0a\x0d\x20-\x7e]/, 'solo ASCII');
  assert.match(leggi('tools/console.mjs'), /comando === 'app-indietro'/);
  const bat = leggi('Mutant.bat');
  assert.match(bat, /^:app-indietro\r?$/m);
  assert.match(bat, /console\.mjs" app-indietro/);
  const agg = leggi('aggiorna.bat');
  // la copia dell'app sta dentro «:prima», che gira PRIMA del pull (riga 32: call :prima & … git pull)
  const dentroPrima = agg.slice(agg.search(/^:prima\r?$/m), agg.search(/^:dopo\r?$/m));
  assert.match(agg, /\(call :prima & if not errorlevel 1 \(git checkout[^\n]*git pull --ff-only/, 'la copia (in :prima) non gira prima del pull');
  assert.match(dentroPrima, /salva-app\.mjs salva[\s\S]*if errorlevel 1[\s\S]*Non aggiorno[\s\S]*exit \/b 1/, 'se la copia non riesce, non si aggiorna');
  // …e prima della copia dallo zip nell'altro
  const riga = agg.split(/\r?\n/).find((l) => l.includes('1_scarica_o_aggiorna_app.bat" &'));
  assert.ok(riga.indexOf('salva-app.mjs salva') > 0 && riga.indexOf('salva-app.mjs salva') < riga.indexOf('call "%~dp0..\\1_scarica_o_aggiorna_app.bat"'));
  assert.match(riga, /salva-app\.mjs salva & if errorlevel 1 \(echo\. & echo  Non aggiorno[^)]*& pause & exit \/b 1\)/);
});
