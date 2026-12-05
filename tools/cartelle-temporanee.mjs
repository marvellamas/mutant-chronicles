// Lotto 278 (05/12/2026) — le cartelle temporanee delle prove: **un posto solo le crea e uno solo le toglie.**
//
// Perché. Ogni test faceva da sé il suo `mkdtempSync`, e ventuno file non cancellavano: un giro lasciava 110 elementi,
// 27 MB e 2.900 file in %TEMP%. A forza di giri, il server di prova partiva in 10 secondi invece di 0,3.
//
// Il nome dice di chi è: `mutant-prova-<processo>-<chi>-<nome>-XXXXXX`. La cartella si toglie quando il processo
// finisce — bene, con un errore, per un'eccezione non gestita o per un'interruzione — dopo aver chiuso i processi
// seguiti. Se il processo viene ucciso di netto ci pensa il giro (`tools/prove.mjs`), che fa girare tutto dentro una
// cartella sua e la toglie; i resti vecchi li toglie `npm run pulisci-prove`.
import { mkdtempSync, rmSync, existsSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, basename } from 'node:path';
import { execFileSync } from 'node:child_process';

export const PREFISSO = 'mutant-prova-';
/** La cartella del giro (`npm test`): `mutant-prova-<processo>-giro-XXXXXX`. */
export const RE_GIRO = /^mutant-prova-(\d+)-giro-[A-Za-z0-9]{6}$/;
/** Il registro della guardia (lotto 161): è di servizio e sta nella cartella temporanea del processo, non è un resto. */
export const REGISTRO_GUARDIA = 'mutant-cartelle-di-prova';

const mie = new Map(); // cartella → { conProcessi }
const figli = new Set();
let inAscolto = false;

/** Chi sta creando: il nome del file lanciato (il test o lo strumento), corto per non allungare i percorsi. */
const diChi = () => basename(process.argv[1] || 'node').replace(/(\.test)?\.m?js$/, '').replace(/[^A-Za-z0-9-]/g, '-').slice(0, 28);

function quandoFinisce() {
  if (inAscolto) return;
  inAscolto = true;
  process.on('exit', pulisciTutto);
  for (const [segnale, codice] of [['SIGINT', 130], ['SIGTERM', 143], ['SIGHUP', 129], ['SIGBREAK', 149]]) {
    // se qualcun altro ascolta lo stesso segnale (il server vero ha la sua chiusura) decide lui: si pulisce all'uscita
    process.on(segnale, () => { if (process.listenerCount(segnale) === 1) process.exit(codice); });
  }
}

/**
 * Una cartella temporanea nuova, che si toglie da sé.
 * @param nome etichetta breve · `dentro` dove crearla · `conProcessi`: prima di toglierla si chiudono i processi che la
 * nominano nella riga di comando (il browser senza finestra, che non è figlio di chi lo lancia).
 */
export function cartellaTemporanea(nome = '', { dentro = tmpdir(), conProcessi = false } = {}) {
  quandoFinisce();
  const d = mkdtempSync(join(dentro, `${PREFISSO}${process.pid}-${diChi()}-${nome ? `${nome}-` : ''}`));
  mie.set(d, { conProcessi });
  return d;
}

/** Un processo avviato da una prova: se è ancora vivo alla fine, si chiude prima di cancellare le cartelle. */
export function seguiProcesso(figlio) {
  quandoFinisce();
  figli.add(figlio);
  figlio.once('exit', () => figli.delete(figlio));
  return figlio;
}

/** I processi (node, browser) che nominano `percorso` nella riga di comando, escluso questo. */
export function processiSu(percorso) {
  try {
    if (process.platform === 'win32') {
      const cmd = "Get-CimInstance Win32_Process -Filter \"Name='node.exe' OR Name='msedge.exe' OR Name='chrome.exe'\" | Where-Object { $_.CommandLine -and $_.CommandLine.Contains($env:MUTANT_CERCA) } | ForEach-Object { \"$($_.ProcessId) $($_.Name)\" }";
      const t = execFileSync('powershell', ['-NoProfile', '-NonInteractive', '-Command', cmd], { env: { ...process.env, MUTANT_CERCA: percorso }, encoding: 'utf8', timeout: 30000 });
      return t.split(/\r?\n/).filter(Boolean).map((r) => ({ pid: Number(r.split(' ')[0]), nome: r.split(' ')[1] })).filter((p) => p.pid !== process.pid);
    }
    return execFileSync('ps', ['-eo', 'pid=,args='], { encoding: 'utf8' }).split('\n').filter((r) => r.includes(percorso))
      .map((r) => ({ pid: Number(r.trim().split(/\s+/)[0]), nome: r.trim().split(/\s+/)[1] })).filter((p) => p.pid !== process.pid);
  } catch { return []; }
}

const chiudi = (pid) => {
  try {
    if (process.platform === 'win32') execFileSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore' });
    else process.kill(pid, 'SIGKILL');
  } catch { /* era già uscito */ }
};

/** Chiude i processi che nominano la cartella; torna quelli che ha trovato. */
export function chiudiProcessiSu(percorso) {
  const trovati = processiSu(percorso);
  for (const p of trovati) chiudi(p.pid);
  return trovati;
}

const rimuovi = (d) => { try { rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch { /* si riprova */ } return !existsSync(d); };

/** Toglie una cartella temporanea nostra. Se è tenuta aperta, chiude chi la nomina e riprova. true se non c'è più. */
export function togliCartellaTemporanea(d, { conProcessi = mie.get(d)?.conProcessi } = {}) {
  if (!basename(d).startsWith(PREFISSO)) throw new Error(`${d} non è una cartella temporanea nostra (${PREFISSO}…): non si cancella`);
  if (conProcessi && existsSync(d)) chiudiProcessiSu(d);
  const andata = rimuovi(d) || (chiudiProcessiSu(d), rimuovi(d));
  if (andata) mie.delete(d);
  return andata;
}

/** Chiude i processi seguiti e toglie tutte le cartelle di questo processo. La chiama l'uscita; si può chiamare prima. */
export function pulisciTutto() {
  for (const f of figli) if (f.exitCode === null && f.signalCode === null) chiudi(f.pid);
  figli.clear();
  for (const d of [...mie.keys()].reverse()) {
    try { if (!togliCartellaTemporanea(d)) process.stderr.write(`Non sono riuscito a togliere la cartella di prova ${d}\n`); } catch (e) { process.stderr.write(`${e.message}\n`); }
  }
}

/** Il controllo di fine giro: che cosa di nostro è rimasto in `dir`, con chi l'ha lasciato. */
export function rimastiIn(dir) {
  let nomi = [];
  try { nomi = readdirSync(dir); } catch { return []; }
  return nomi.filter((n) => /^mutant/i.test(n) && n !== REGISTRO_GUARDIA).map((n) => {
    const m = n.match(/^mutant-prova-\d+-(.+)-[A-Za-z0-9]{6}$/);
    return { nome: n, chi: m ? m[1] : 'sconosciuto (cartella creata senza passare da tools/cartelle-temporanee.mjs)' };
  });
}
