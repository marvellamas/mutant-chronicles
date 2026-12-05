// Lotto 278 (05/12/2026): toglie le cartelle vecchie che le prove hanno lasciato nella cartella temporanea.
//
//   npm run pulisci-prove                 elenca che cosa toglierebbe e quanto pesa: NON tocca niente
//   npm run pulisci-prove -- --conferma   cancella davvero quello che ha elencato
//
// Guarda soltanto il primo livello della cartella temporanea e prende soltanto cartelle con il nostro prefisso
// (`mutant-prova-…`) o con uno dei nomi che le prove hanno usato fino al lotto 277. Le cartelle dell'app vera
// (`mutant-scarico`, `mutant-aggiorna-…`, `mutant-node`) e tutto il resto non si toccano, nemmeno `claude\`.
import { readdirSync, lstatSync, rmSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import { join, dirname, resolve, relative, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fermaSeSconosciuti, ARGOMENTI } from './argomenti.mjs';
import { PREFISSO, REGISTRO_GUARDIA } from './cartelle-temporanee.mjs';

const RADICE = join(dirname(fileURLToPath(import.meta.url)), '..');

/** I nomi che le prove hanno dato alle loro cartelle prima del lotto 278 (dalla storia di tests/ e tools/). */
const STORICI = ['compensativa-256', 'parata', 'rip215', ...(
  '199 199-cloud 241 267 a136 a187 a188 a271 agg aggiungi aggiungi-nemici aggiungi-personaggi aggiungi-scontri aggiungi-tavolo aiuto altri app app2 av215 avvisi bozze '
  + 'browser-250 cache-182 cancella-218 cartella-vera cfg clic cloud cloud2 cloud3 colpo colpo-nemici colpo-personaggi colpo-scontri colpo-tavolo come-davide copia copia-252 '
  + 'dati2 datipc difetto1 difetto3 diretta dispositivi doppioni-202 due-tablet esempi esempi-nemici esempi-personaggi esempi-scontri esempi-tavolo fermo galleria giocatori '
  + 'giornale gruppo-e guardia-auto identita imp installazione-vuota ist istantanea-210 linea mappa master master-contesto mia migrazione momento muri musica nemici nemici-203 '
  + 'nota p6-nemici p6-personaggi p6-scontri p6-tavolo personaggi ping pipeline pixel-223 porta premio prof prof-srv profilo profilo-cdl profilo-prova profilo-test provvisorio '
  + 'prova-250 pulizia px px-tablet rapporto reali reg-201 rete rete-nemici rete-personaggi rete-scontri rete-tavolo riapri riavvio ricognizione ripara ripassa-250 ripristina '
  + 'round round-personaggi round-scontri round-tavolo salva scelta scontri scritture scrivi-210 segreti semplice sicuro spariti sposta tablet talenti tavolo una-inst unico veicoli voci vuota zip'
).split(' ').map((x) => `mutant-${x}`)];

const RE_STORICO = new RegExp(`^(?:${STORICI.join('|')})-[A-Za-z0-9]{6}$`);
/** Le cartelle temporanee che le sessioni di lavoro creavano a mano attorno a `npm test`. */
const RE_SESSIONI = /^(?:tmp-test([-_].*)?|tmp-t\d{3}-\d+)$/;

/** Il nome è di una cartella lasciata dalle prove? Torna il motivo, o null. */
export function daPulire(nome) {
  if (nome.startsWith(PREFISSO)) return 'prefisso delle prove';
  if (nome === REGISTRO_GUARDIA) return 'registro della guardia';
  if (RE_STORICO.test(nome)) return 'prove di prima del lotto 278';
  if (RE_SESSIONI.test(nome)) return 'cartella temporanea di un giro a mano';
  return null;
}

const vivo = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };

function peso(p) {
  let byte = 0, file = 0;
  const gira = (d) => {
    let voci;
    try { voci = readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const v of voci) {
      if (v.isDirectory()) gira(join(d, v.name));
      else { file += 1; try { byte += lstatSync(join(d, v.name)).size; } catch { /* sparito */ } }
    }
  };
  gira(p);
  return { byte, file };
}

/** Che cosa toglierebbe in `base`: { voci: [{ nome, perche, byte, file }], inCorso: [nomi] }. Non tocca niente. */
export function elenco(base) {
  const voci = [], inCorso = [];
  for (const v of readdirSync(base, { withFileTypes: true })) {
    const perche = v.isDirectory() ? daPulire(v.name) : null; // solo cartelle vere: file e collegamenti restano
    if (!perche) continue;
    const m = v.name.match(/^mutant-prova-(\d+)-/);
    if (m && vivo(Number(m[1]))) { inCorso.push(v.name); continue; }
    voci.push({ nome: v.name, perche, ...peso(join(base, v.name)) });
  }
  return { voci, inCorso };
}

const dentro = (figlia, madre) => { const r = relative(madre, figlia); return !r || (!r.startsWith('..') && !isAbsolute(r)); };
const MB = (b) => `${(b / 1e6).toFixed(1)} MB`;

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const argv = process.argv.slice(2);
  fermaSeSconosciuti(argv, ARGOMENTI['pulisci-prove.mjs'], 'tools/pulisci-prove.mjs');
  const conferma = argv.includes('--conferma') && !argv.includes('--prova');
  const base = resolve(tmpdir());
  // la cartella temporanea non può essere il repo, un suo antenato, la cartella dell'utente o una radice di disco
  if (dentro(base, resolve(RADICE)) || dentro(resolve(RADICE), base) || dentro(resolve(homedir()), base) || dirname(base) === base) {
    console.error(`${base} non è una cartella temporanea in cui pulire: non tocco niente.`);
    process.exit(2);
  }
  const { voci, inCorso } = elenco(base);
  console.log(`Cartella temporanea: ${base}`);
  for (const x of voci) console.log(`  ${x.nome}  ${MB(x.byte)}, ${x.file} file  (${x.perche})`);
  if (inCorso.length) console.log(`Lasciate stare perché un giro le sta usando: ${inCorso.join(', ')}`);
  const tot = voci.reduce((a, x) => ({ byte: a.byte + x.byte, file: a.file + x.file }), { byte: 0, file: 0 });
  console.log(`${voci.length} cartelle delle prove, ${MB(tot.byte)}, ${tot.file} file.`);
  if (!conferma) {
    console.log(voci.length ? 'Niente è stato cancellato. Per cancellarle: npm run pulisci-prove -- --conferma' : 'Niente da pulire.');
  } else {
    let andate = 0;
    for (const x of voci) {
      try { rmSync(join(base, x.nome), { recursive: true, force: true, maxRetries: 3 }); andate += 1; } catch (e) { console.log(`  non cancellata: ${x.nome} (${e.code})`); }
    }
    console.log(`Cancellate ${andate} cartelle su ${voci.length}.`);
  }
}
