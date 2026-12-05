import '../tools/guardia-subito.mjs'; // la guardia sulle cartelle vere, comunque si lanci il test
// Lotto 278 — le prove non lasciano niente nella cartella temporanea.
//   1. un posto solo crea le cartelle (tools/cartelle-temporanee.mjs) e nessun test ne fa di suoi;
//   2. la pulizia parte anche quando il test va in errore, e chiude prima i processi figli;
//   3. il giro (tools/prove.mjs) è rosso se resta qualcosa col nostro nome, e dice di chi è;
//   4. `npm run pulisci-prove` non cancella senza --conferma e non tocca le cartelle con altri nomi.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { cartellaTemporanea, rimastiIn, togliCartellaTemporanea, PREFISSO } from '../tools/cartelle-temporanee.mjs';
import { daPulire } from '../tools/pulisci-prove.mjs';

const RADICE = join(dirname(fileURLToPath(import.meta.url)), '..');
const url = (p) => pathToFileURL(join(RADICE, p)).href;
const aiutante = url('tools/cartelle-temporanee.mjs');
const guardia = url('tools/guardia-subito.mjs');
const testo = (...righe) => righe.join(String.fromCharCode(10));

test('un posto solo crea le cartelle temporanee: nessun test e nessuno strumento le fa da sé', () => {
  // protezione-reali sorveglia mkdtemp, cartelle-temporanee lo usa; l'unica chiamata in un test è quella che la
  // guardia deve RIFIUTARE (dentro una cartella con personaggi)
  const ammessi = new Set(['tools/cartelle-temporanee.mjs', 'tools/protezione-reali.mjs']);
  const fuori = [];
  for (const dir of ['tests', 'tools']) {
    for (const n of readdirSync(join(RADICE, dir)).filter((x) => /\.(js|mjs)$/.test(x))) {
      if (ammessi.has(`${dir}/${n}`)) continue;
      readFileSync(join(RADICE, dir, n), 'utf8').split(/\r?\n/).forEach((r, i) => {
        if (/^\s*(\/\/|\*|\/\*)/.test(r) || /rifiutata\(/.test(r)) return;
        if (/\bmkdtemp(Sync)?\s*\(|mkdirSync\(\s*(path\.)?join\(\s*(os\.)?tmpdir\(\)/.test(r)) fuori.push(`${dir}/${n}:${i + 1}`);
      });
    }
  }
  const io = 'tests/cartelle-temporanee-278.test.js:';
  assert.deepEqual(fuori.filter((x) => !x.startsWith(io)), [], 'usare cartellaTemporanea() di tools/cartelle-temporanee.mjs');
});

/** Lancia un programma finto in un processo suo, con la cartella temporanea `temp`. */
function lancia(temp, righe) {
  const file = join(temp, 'finto.mjs');
  writeFileSync(file, testo(`import { cartellaTemporanea, seguiProcesso } from ${JSON.stringify(aiutante)};`, "import { writeFileSync } from 'node:fs';", "import { spawn } from 'node:child_process';", ...righe));
  const env = { ...process.env, TEMP: temp, TMP: temp, TMPDIR: temp };
  delete env.NODE_TEST_CONTEXT;
  return spawnSync(process.execPath, [file], { env, encoding: 'utf8', timeout: 60000 });
}

test('la cartella si toglie quando il processo finisce bene, con un errore o con process.exit; i figli si chiudono prima', () => {
  const casi = {
    bene: [], errore: ["throw new Error('apposta');"], uscita: ['process.exit(1);'],
    interruzione: ["process.emit('SIGINT');", 'setInterval(() => {}, 1000);'],
    promessa: ["Promise.reject(new Error('apposta'));", 'setInterval(() => {}, 1000);'],
  };
  for (const [nome, fine] of Object.entries(casi)) {
    const temp = cartellaTemporanea(nome);
    const r = lancia(temp, [
      "const d = cartellaTemporanea('mia');",
      "writeFileSync(d + '/dentro.txt', 'x');",
      // un figlio che resterebbe acceso, con la cartella come cartella di lavoro: su Windows la terrebbe bloccata
      "const f = seguiProcesso(spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { cwd: d, stdio: 'ignore' }));",
      'f.unref();',
      "console.log('PID ' + f.pid);",
      ...fine,
    ]);
    assert.equal(r.status === 0, nome === 'bene', `${nome}: ${r.stderr}`);
    assert.deepEqual(rimastiIn(temp), [], `${nome}: la cartella non è stata tolta`);
    const pid = Number(r.stdout.match(/PID (\d+)/)?.[1]);
    assert.ok(pid, r.stdout);
    assert.throws(() => process.kill(pid, 0), `${nome}: il processo figlio è ancora acceso`);
  }
});

test('togliCartellaTemporanea rifiuta una cartella che non è nostra', () => {
  const d = cartellaTemporanea('rifiuto');
  mkdirSync(join(d, 'altra'));
  assert.throws(() => togliCartellaTemporanea(join(d, 'altra')), /non è una cartella temporanea nostra/);
  assert.ok(existsSync(join(d, 'altra')));
});

/** Un giro vero (`tools/prove.mjs`) su un solo test finto, in una cartella temporanea nostra. */
function giro(temp, righe) {
  const file = join(temp, 'finto.test.js');
  writeFileSync(file, testo(`import ${JSON.stringify(guardia)};`, `import { cartellaTemporanea } from ${JSON.stringify(aiutante)};`,
    "import { test } from 'node:test';", "import { mkdirSync } from 'node:fs';", "import { tmpdir } from 'node:os';", "import { join } from 'node:path';", ...righe));
  const env = { ...process.env, TEMP: temp, TMP: temp, TMPDIR: temp };
  delete env.NODE_TEST_CONTEXT;
  delete env.MUTANT_TEMP_PROVA;
  const r = spawnSync(process.execPath, [join(RADICE, 'tools', 'prove.mjs'), file.split(String.fromCharCode(92)).join('/')], { cwd: RADICE, env, encoding: 'utf8', timeout: 120000 });
  return { ...r, tutto: `${r.stdout}${r.stderr}` };
}

test('un test che va in errore: il giro è rosso per il test, ma non resta niente', () => {
  const temp = cartellaTemporanea('giro-errore');
  const r = giro(temp, ["test('rosso apposta', () => { cartellaTemporanea('mia'); throw new Error('apposta'); });"]);
  assert.equal(r.status, 1, r.tutto);
  assert.match(r.tutto, /apposta/);
  assert.match(r.tutto, /niente di nostro rimasto/, r.tutto);
  assert.doesNotMatch(r.tutto, /LASCIATO QUALCOSA/);
  assert.deepEqual(rimastiIn(temp), []);
});

test('un test che lascia una cartella: il giro è rosso anche se il test è verde, e dice che cosa è rimasto', () => {
  const temp = cartellaTemporanea('giro-resto');
  const nome = `${PREFISSO}1-colpevole-AAAAAA`;
  const r = giro(temp, [`test('verde ma sporca', () => { mkdirSync(join(tmpdir(), ${JSON.stringify(nome)})); });`]);
  assert.equal(r.status, 1, r.tutto);
  assert.match(r.tutto, /LASCIATO QUALCOSA/);
  assert.match(r.tutto, new RegExp(`${nome} — lasciata da colpevole`), r.tutto);
  assert.deepEqual(rimastiIn(temp), [], 'la cartella del giro si toglie comunque');
});

test('pulisci-prove: senza --conferma non cancella; con --conferma solo le cartelle delle prove', () => {
  const temp = cartellaTemporanea('pulisci');
  const base = join(temp, 'finta-temp');
  const nostre = [`${PREFISSO}999999999-x-AAAAAA`, 'mutant-datipc-abc123', 'mutant-come-davide-Zz9Zz9', 'mutant-cartelle-di-prova', 'tmp-test-172-16735', 'tmp-t175-10002', 'compensativa-256-abcdef', 'rip215-abcdef'];
  const altrui = ['mutant-scarico', 'mutant-node', 'mutant-aggiorna-0123456789abcdef0123456789abcdef', 'mutant', 'mutant-mio-progetto', 'claude', 'scoped_dir123_456', 'tmp-tizio', 'node-compile-cache',
    `${PREFISSO}${process.pid}-in-corso-AAAAAA`];
  for (const n of [...nostre, ...altrui]) { mkdirSync(join(base, n), { recursive: true }); writeFileSync(join(base, n, 'x.txt'), 'x'); }
  writeFileSync(join(base, 'mutant-datipc-file01'), 'un file, non una cartella');
  const tutte = readdirSync(base).sort();
  const pulisci = (...argomenti) => spawnSync(process.execPath, [join(RADICE, 'tools', 'pulisci-prove.mjs'), ...argomenti], { env: { ...process.env, TEMP: base, TMP: base, TMPDIR: base }, encoding: 'utf8' });
  for (const argomenti of [[], ['--prova'], ['--conferma', '--prova']]) {
    const r = pulisci(...argomenti);
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(readdirSync(base).sort(), tutte, `${argomenti.join(' ')} non deve cancellare niente`);
    assert.match(r.stdout, /8 cartelle delle prove/);
    assert.match(r.stdout, /Niente è stato cancellato/);
  }
  const sbagliato = pulisci('--confema');
  assert.equal(sbagliato.status, 2, 'un flag sbagliato ferma il programma');
  assert.deepEqual(readdirSync(base).sort(), tutte);
  const r = pulisci('--conferma');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Cancellate 8 cartelle su 8/);
  assert.deepEqual(readdirSync(base).sort(), [...altrui, 'mutant-datipc-file01'].sort());
  for (const n of altrui.slice(0, -1)) assert.equal(daPulire(n), null, n);
});
