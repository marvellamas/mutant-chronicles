// La rete di sicurezza dell'APP (lotto 287, 19/12/2026): i personaggi si salvano da sempre, il codice no. Se un aggiornamento
// rompe qualcosa, qui c'è la copia della versione di prima e il modo di rimetterla.
//
//   node tools/salva-app.mjs salva      la copia della versione attuale in <salvataggi>/app-<versione>_<data>_<ora>.zip
//                                       (la fa la voce 2 «Aggiorna» prima di toccare qualcosa; se non riesce, non si aggiorna)
//   node tools/salva-app.mjs elenco     gli zip dell'app che ci sono (versione, data, dimensione)
//
// «Torna alla versione precedente dell'app» (voce V di Mutant.bat) è in tools/console.mjs e usa `ripristinaApp` di qui.
//
// **Che cosa è «l'app» e che cosa no.** L'app è il codice e i cataloghi: i file in CARTELLE_APP e FILE_APP, tolto ciò che
// tools/file-locali.json dichiara locale di questo PC (img/originali, img/sfondi/*.jpg…). Non lo sono mai i dati (personaggi,
// salvataggi, istantanee, veicoli, scene, tavolo, scontri, mappe, galleria, px…), le impostazioni (config-salvataggi.json,
// avvisi/, il profilo di Windows) e le cartelle che si rigenerano (node_modules). Una lista sola per dirlo: chi aggiunge una
// cartella di codice la aggiunge qui, e `tests/salva-app-287.test.js` controlla che nessuna cartella di dati ci finisca dentro.
//
// Uno zip dell'app riporta il codice com'era, e basta: il controllo sul contenuto (controllaZipApp) rifiuta uno zip che nomina
// una cartella di dati o un file fuori dall'elenco, e il confronto per impronta (improntaApp) dice se il codice è tornato identico.
import { existsSync, readdirSync, statSync, readFileSync, writeFileSync, mkdirSync, unlinkSync, renameSync, rmSync } from 'node:fs';
import { join, dirname, sep, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { creaZip, leggiZip, dimensione, nomeLibero } from './salva-sessione.mjs';
import { elencoLocali } from './dati-locali.mjs';
import { fermaSeSconosciuti, ARGOMENTI } from './argomenti.mjs';

const RADICE = fileURLToPath(new URL('..', import.meta.url));
const due = (n) => String(n).padStart(2, '0');

/** Le cartelle del codice e dei cataloghi. */
export const CARTELLE_APP = ['css', 'data', 'src', 'tools', 'img', 'esempi', 'Sounds', 'distribuzione'];
/** I file in cima alla cartella dell'app. */
export const FILE_APP = [
  'index.html', 'versione.json', 'serve.json', 'package.json', 'package-lock.json', 'novita.json', 'server.mjs',
  'Mutant.bat', 'aggiorna.bat', 'avvia-server.bat', 'config-salvataggi.esempio.json', 'README.md',
];
/** I file che uno zip dell'app deve avere: senza, non è uno zip dell'app e non si rimette. */
export const FILE_ATTESI = ['index.html', 'server.mjs', 'versione.json', 'package.json', 'Mutant.bat', 'aggiorna.bat', 'tools/salva-app.mjs', 'tools/console.mjs', 'src/rules.js', 'data/regole.json'];
export const NOME_MANIFESTO = 'APP-VERSIONE.json';
/** Quanti zip dell'app si tengono (per genere: gli aggiornamenti e le copie «prima del ritorno»). Scelta nostra, si cambia qui. */
export const ZIP_DA_TENERE = 5;
export const SUFFISSO_RITORNO = '-prima-del-ritorno';

/** «img/sfondi/*.jpg» → espressione regolare (l'asterisco non attraversa le cartelle); vale anche per ciò che sta sotto. */
const regola = (p) => new RegExp(`^${p.split('*').map((x) => x.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('[^/]*')}(/|$)`);

/** I file locali di questo PC che non sono app, dal solo file che li dichiara (tools/file-locali.json). */
export function esclusioniApp(radice = RADICE) {
  const e = elencoLocali(radice);
  return [...(e.annidati ?? []), ...(e.cartelle ?? []), ...(e.file ?? [])].map(regola);
}

/** I file dell'app di `radice`: [{ nome (con le barre dritte), file, mtime, dimensione }], in ordine. */
export function elencoApp(radice = RADICE) {
  const fuori = esclusioniApp(radice);
  const escluso = (nome) => fuori.some((r) => r.test(nome));
  const out = [];
  const giro = (dir, prefisso) => {
    for (const n of readdirSync(dir).sort()) {
      const nome = prefisso ? `${prefisso}/${n}` : n;
      const p = join(dir, n);
      let s;
      try { s = statSync(p); } catch { continue; }
      if (escluso(nome) || /\.tmp-\d+(-\d+)?$/.test(n)) continue;
      if (s.isDirectory()) giro(p, nome);
      else if (s.isFile()) out.push({ nome, file: p, mtime: s.mtime, dimensione: s.size });
    }
  };
  for (const c of CARTELLE_APP) if (existsSync(join(radice, c))) giro(join(radice, c), c);
  for (const f of FILE_APP) {
    const p = join(radice, f);
    if (!existsSync(p) || !statSync(p).isFile() || escluso(f)) continue;
    const s = statSync(p);
    out.push({ nome: f, file: p, mtime: s.mtime, dimensione: s.size });
  }
  return out.sort((a, b) => (a.nome < b.nome ? -1 : a.nome > b.nome ? 1 : 0));
}

const sha = (b) => createHash('sha1').update(b).digest('hex');

/** L'impronta del CODICE di `radice`: nome e contenuto di ogni file dell'app (non le date: un ripristino riscrive le date). */
export function improntaApp(radice = RADICE) {
  const h = createHash('sha1');
  for (const f of elencoApp(radice)) h.update(`${f.nome}|${sha(readFileSync(f.file))}\n`);
  return h.digest('hex');
}

/** La versione che l'app dichiara (versione.json): { versione, data, titolo } — «sconosciuta» se non si legge. */
export function versioneApp(radice = RADICE) {
  const v = { versione: 'sconosciuta', data: null, titolo: null };
  try { const j = JSON.parse(readFileSync(join(radice, 'versione.json'), 'utf8')); v.versione = String(j.versione ?? 'sconosciuta'); v.data = j.data ?? null; } catch { /* senza versione */ }
  try { v.titolo = JSON.parse(readFileSync(join(radice, 'novita.json'), 'utf8')).titolo ?? null; } catch { /* senza titolo */ }
  return v;
}

/** app-<versione>_<AAAA-MM-GG>_<hhmm>[-prima-del-ritorno].zip */
export const nomeZipApp = (versione, d, { ritorno = false } = {}) =>
  `app-${String(versione).replace(/[^A-Za-z0-9.-]/g, '') || 'sconosciuta'}_${d.getFullYear()}-${due(d.getMonth() + 1)}-${due(d.getDate())}_${due(d.getHours())}${due(d.getMinutes())}${ritorno ? SUFFISSO_RITORNO : ''}.zip`;

const RE_NOME = /^app-([A-Za-z0-9.-]+)_(\d{4})-(\d{2})-(\d{2})_(\d{2})(\d{2})(-prima-del-ritorno)?(?:_\d+)?\.zip$/;

/** Gli zip dell'app in una cartella, dal più recente: [{ nome, percorso, versione, quando (Date), dimensione, ritorno }]. */
export function elencoZipApp(cartella) {
  if (!existsSync(cartella)) return [];
  return readdirSync(cartella).map((nome) => {
    const m = RE_NOME.exec(nome);
    if (!m) return null;
    const percorso = join(cartella, nome);
    let s;
    try { s = statSync(percorso); } catch { return null; }
    return { nome, percorso, versione: m[1], quando: new Date(+m[2], +m[3] - 1, +m[4], +m[5], +m[6]), dimensione: s.size, mtime: s.mtime, ritorno: !!m[7] };
  }).filter(Boolean).sort((a, b) => b.quando - a.quando || b.mtime - a.mtime || b.nome.localeCompare(a.nome));
}

/** Il nome di un file dello zip, ripulito: barre dritte; null se esce dalla cartella dell'app. */
function nomePulito(grezzo) {
  const nome = String(grezzo).replace(/\\/g, '/');
  if (nome.split('/').some((p) => p === '..' || p === '' || p === '.') || /^[a-z]:/i.test(nome) || nome.startsWith('/')) return null;
  return nome;
}

/** Il nome sta nell'elenco dell'app (una cartella del codice o un file in cima)? Un dato o un'impostazione no. */
export const eNomeDiApp = (nome) => (nome === NOME_MANIFESTO) || FILE_APP.includes(nome) || CARTELLE_APP.some((c) => nome.startsWith(`${c}/`));

/**
 * Lo zip si può rimettere? Lo legge per intero (con il controllo del CRC), cerca il manifesto e i file attesi, e rifiuta
 * qualunque nome che non sia del codice dell'app. Non scrive niente.
 * @returns { ok, motivo?, manifesto?, voci?: { nome: Buffer } }
 */
export function controllaZipApp(buf, radice = RADICE) {
  let grezze;
  try { grezze = leggiZip(buf); } catch (e) { return { ok: false, motivo: `lo zip e' rovinato o non e' uno zip (${e.message})` }; }
  const voci = {};
  for (const [g, d] of Object.entries(grezze)) {
    const nome = nomePulito(g);
    if (!nome) return { ok: false, motivo: `un file dello zip esce dalla cartella dell'app («${g}»)` };
    voci[nome] = d;
  }
  let manifesto;
  try { manifesto = JSON.parse(voci[NOME_MANIFESTO]?.toString('utf8') ?? ''); } catch { /* sotto */ }
  if (manifesto?.tipo !== 'mutant-app') return { ok: false, motivo: `non e' uno zip dell'app di Mutant: manca ${NOME_MANIFESTO}` };
  const manca = FILE_ATTESI.filter((f) => !(f in voci));
  if (manca.length) return { ok: false, motivo: `mancano file dell'app: ${manca.join(', ')}` };
  const estranei = Object.keys(voci).filter((n) => !eNomeDiApp(n));
  if (estranei.length) return { ok: false, motivo: `contiene ${estranei.length} file che non sono del codice dell'app (per esempio «${estranei[0]}»): non lo rimetto` };
  const locali = esclusioniApp(radice);
  const dati = Object.keys(voci).filter((n) => locali.some((r) => r.test(n)));
  if (dati.length) return { ok: false, motivo: `contiene file locali di questo PC (per esempio «${dati[0]}»): non lo rimetto` };
  return { ok: true, manifesto, voci };
}

/** Scrive atomicamente (file temporaneo accanto, poi rinomina). */
function scrivi(p, dati) {
  mkdirSync(dirname(p), { recursive: true });
  const t = `${p}.tmp-${process.pid}`;
  writeFileSync(t, dati);
  renameSync(t, p);
}

/**
 * Salva l'app com'è adesso in uno zip nuovo dentro `salvataggi`. Lo scrive con un nome provvisorio, lo rilegge (CRC, file
 * attesi, stesse impronte dei file sul disco), lo rinomina, e SOLO DOPO toglie gli zip più vecchi oltre `tieni` (dello stesso
 * genere). Non lancia: { ok: false, motivo } e niente di toccato, tranne il file provvisorio, che si toglie.
 */
export function salvaApp({ radice = RADICE, salvataggi, adesso = new Date(), ritorno = false, tieni = ZIP_DA_TENERE } = {}) {
  if (!salvataggi) return { ok: false, motivo: 'manca la cartella dei salvataggi' };
  let provvisorio = null;
  try {
    const file = elencoApp(radice);
    if (!file.some((f) => f.nome === 'index.html')) return { ok: false, motivo: `in ${radice} non trovo il codice dell'app (manca index.html)` };
    const v = versioneApp(radice);
    const voci = file.map((f) => ({ nome: f.nome, dati: readFileSync(f.file), mtime: f.mtime }));
    const manifesto = { tipo: 'mutant-app', versione: v.versione, data: v.data, titolo: v.titolo, file: voci.length, creato: adesso.toISOString(), motivo: ritorno ? 'prima del ritorno a una versione precedente' : 'prima di un aggiornamento' };
    voci.push({ nome: NOME_MANIFESTO, dati: Buffer.from(`${JSON.stringify(manifesto, null, 2)}\n`), mtime: adesso });
    const buf = creaZip(voci);
    mkdirSync(salvataggi, { recursive: true });
    const nome = nomeLibero(salvataggi, nomeZipApp(v.versione, adesso, { ritorno }));
    provvisorio = join(salvataggi, `${nome}.tmp-${process.pid}`);
    writeFileSync(provvisorio, buf);
    const letto = controllaZipApp(readFileSync(provvisorio), radice);
    if (!letto.ok) throw new Error(`riletto e non buono: ${letto.motivo}`);
    for (const f of voci) if (sha(letto.voci[f.nome] ?? Buffer.alloc(0)) !== sha(f.dati)) throw new Error(`riletto e diverso: ${f.nome}`);
    const finale = join(salvataggi, nome);
    renameSync(provvisorio, finale);
    provvisorio = null;
    // i più vecchi si tolgono solo adesso che il nuovo è scritto e riletto
    const vecchi = elencoZipApp(salvataggi).filter((z) => z.ritorno === ritorno && z.nome !== nome).slice(Math.max(0, tieni - 1));
    const tolti = [];
    for (const z of vecchi) { try { unlinkSync(z.percorso); tolti.push(z.nome); } catch { /* resta: non importa */ } }
    return { ok: true, zip: finale, nome, versione: v.versione, data: v.data, file: voci.length - 1, byte: buf.length, tolti };
  } catch (e) {
    if (provvisorio) { try { unlinkSync(provvisorio); } catch { /* non importa */ } }
    return { ok: false, motivo: e.message };
  }
}

/** Toglie le cartelle vuote sotto `dir` (non `dir` stessa se `radiceCodice`). */
function vuote(dir, radiceCodice = false) {
  let rimasti;
  try { rimasti = readdirSync(dir); } catch { return true; }
  for (const n of rimasti) { const p = join(dir, n); try { if (statSync(p).isDirectory()) vuote(p); } catch { /* sparito */ } }
  let ancora;
  try { ancora = readdirSync(dir); } catch { return true; }
  if (!ancora.length && !radiceCodice) { try { rmSync(dir, { recursive: false }); return true; } catch { return false; } }
  return !ancora.length;
}

/**
 * Rimette il codice dell'app da uno zip. L'ordine è questo e non cambia:
 *   1. il server deve essere spento (altrimenti { ok: false }, niente toccato);
 *   2. lo zip si controlla per intero (rovinato o senza i file attesi: niente toccato);
 *   3. la versione attuale si salva in un altro zip («-prima-del-ritorno»): se non riesce, niente toccato;
 *   4. si riscrivono i file dell'app e si tolgono quelli dell'app che lo zip non ha (la versione di prima non li aveva);
 *   5. si rilegge il disco e si confronta con lo zip.
 * Non tocca mai un dato o un'impostazione: lo zip non ne può contenere (passo 2), e i file locali non si cancellano.
 */
export async function ripristinaApp({ radice = RADICE, zip, salvataggi, serverAcceso = async () => false, adesso = new Date() }) {
  if (await serverAcceso()) return { ok: false, motivo: 'Mutant e\' acceso: spegnilo prima (dal Tavolo del Master: «Spegni Mutant»), poi riprova' };
  let buf;
  try { buf = readFileSync(zip); } catch (e) { return { ok: false, motivo: `non riesco a leggere lo zip (${e.message})` }; }
  const c = controllaZipApp(buf, radice);
  if (!c.ok) return { ok: false, motivo: c.motivo };
  const copia = salvaApp({ radice, salvataggi, adesso, ritorno: true });
  if (!copia.ok) return { ok: false, motivo: `non riesco a salvare la versione di adesso, quindi non tocco niente: ${copia.motivo}` };
  try {
    const nelloZip = new Set(Object.keys(c.voci).filter((n) => n !== NOME_MANIFESTO));
    let scritti = 0;
    for (const n of [...nelloZip].sort()) {
      const p = join(radice, ...n.split('/'));
      if (!normalize(p).startsWith(normalize(radice + sep))) continue;
      scrivi(p, c.voci[n]);
      scritti++;
    }
    const tolti = [];
    for (const f of elencoApp(radice)) if (!nelloZip.has(f.nome)) { try { unlinkSync(f.file); tolti.push(f.nome); } catch { /* resta */ } }
    for (const cartella of CARTELLE_APP) vuote(join(radice, cartella), true);
    const diversi = [...nelloZip].filter((n) => { try { return sha(readFileSync(join(radice, ...n.split('/')))) !== sha(c.voci[n]); } catch { return true; } });
    return { ok: diversi.length === 0, motivo: diversi.length ? `dopo la scrittura ${diversi.length} file non sono come nello zip (per esempio «${diversi[0]}»): rimetti la copia ${copia.nome}` : undefined, copia, rimessa: c.manifesto, scritti, tolti };
  } catch (e) {
    return { ok: false, motivo: `ripristino interrotto: ${e.message}. La versione di prima e' nello zip ${copia.nome} (stessa voce di menu)`, copia };
  }
}

/** Una riga per la console: «19/12/2026 10:30  versione 724ab8d4d4  5,2 MB». */
export const rigaZipApp = (z) => `${due(z.quando.getDate())}/${due(z.quando.getMonth() + 1)}/${z.quando.getFullYear()} ${due(z.quando.getHours())}:${due(z.quando.getMinutes())}  versione ${z.versione}  ${dimensione(z.dimensione)}${z.ritorno ? '  (copia fatta prima di un ritorno)' : ''}`;

// ---------------------------------------------------------------------------------------------------------------
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  fermaSeSconosciuti(process.argv.slice(2), ARGOMENTI['salva-app.mjs'], 'salva-app.mjs');
  const arg = (k) => process.argv.find((x) => x.startsWith(`--${k}=`))?.slice(k.length + 3);
  const radice = arg('radice') ?? RADICE;
  let salvataggi = arg('salvataggi');
  if (!salvataggi) {
    const { cartellaDati } = await import('./dati-pc.mjs');
    salvataggi = join(cartellaDati(radice).cartella, 'salvataggi');
  }
  const comando = process.argv[2];
  if (comando === 'salva') {
    const e = salvaApp({ radice, salvataggi });
    if (e.ok) {
      console.log(` Copia dell'app: ${e.nome} (versione ${e.versione}, ${e.file} file, ${dimensione(e.byte)}) in ${salvataggi}`);
      if (e.tolti.length) console.log(` Tolti gli zip dell'app piu' vecchi (se ne tengono ${ZIP_DA_TENERE}): ${e.tolti.length}.`);
    } else {
      console.error(` Copia dell'app NON riuscita: ${e.motivo}`);
      process.exitCode = 1;
    }
  } else if (comando === 'elenco') {
    const z = elencoZipApp(salvataggi);
    if (!z.length) console.log(` Nessuno zip dell'app in ${salvataggi}.`);
    for (const x of z) console.log(`  ${x.nome}   ${rigaZipApp(x)}`);
  } else {
    console.error('Comandi: salva, elenco');
    process.exitCode = 2;
  }
}
