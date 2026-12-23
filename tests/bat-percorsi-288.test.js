// Lotto 288 (23/12/2026): due piccole correzioni di Mutant.bat. (1) Un percorso scritto "%QUI%tools" + "console.mjs" senza barra
// non parte: nessun .bat deve avere %QUI% (o %~dp0, %DEST%, %BACKUP%) seguito da una lettera dove va una barra verso un file di tools.
// (2) La voce 5 apre la cartella «salvataggi» di «Salva sessione» (accanto ai personaggi), non quella dell'app.
import '../tools/guardia-subito.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cartellaTemporanea } from '../tools/cartelle-temporanee.mjs';
import { cartellaSalvataggi } from '../tools/console.mjs';

const REPO = new URL('..', import.meta.url);
const leggi = (p) => readFileSync(new URL(p, REPO), 'utf8');
const BAT = ['Mutant.bat', 'aggiorna.bat', 'avvia-server.bat', ...readdirSync(new URL('distribuzione/', REPO)).filter((f) => f.endsWith('.bat')).map((f) => `distribuzione/${f}`)];

/** Percorsi con una variabile della cartella e subito una "tools" o "console" attaccata: la barra manca. */
export function barreMancanti(testo) {
  return testo.split(/\r?\n/).map((r, i) => ({ r, n: i + 1 })).filter(({ r }) => /%(QUI|DEST|BACKUP)%(tools|console|src|data|docs|css)(?!\\)/i.test(r));
}

test('nessun .bat ha un percorso con la barra mancante dopo la cartella', () => {
  for (const f of BAT) assert.deepEqual(barreMancanti(leggi(f)).map((x) => `${f}:${x.n} ${x.r.trim()}`), [], f);
});
test('il controllo vede davvero la barra mancante (mutante)', () => {
  assert.equal(barreMancanti('node "%QUI%toolsconsole.mjs" talenti-nota').length, 1);
  assert.equal(barreMancanti('node "%QUI%tools\\console.mjs" talenti-nota').length, 0);
});
test('ogni "node ... %QUI%tools" di Mutant.bat punta a un file che esiste', () => {
  const t = leggi('Mutant.bat');
  const file = [...t.matchAll(/%QUI%tools\\([\w.-]+)/g)].map((m) => m[1]);
  assert.ok(file.length >= 15);
  const esistenti = new Set(readdirSync(new URL('tools/', REPO)));
  for (const f of file) assert.ok(esistenti.has(f), `tools/${f} non esiste`);
});

test('voce 5: la cartella è quella dei dati, non quella dell\'app', () => {
  const t = leggi('Mutant.bat');
  const voce = t.slice(t.indexOf(':cartella'), t.indexOf(':controlla'));
  assert.doesNotMatch(voce, /%QUI%salvataggi/, 'la voce 5 non deve più aprire %QUI%salvataggi');
  assert.match(voce, /cartella-salvataggi/);
  assert.equal((t.match(/explorer/gi) ?? []).length, 1);
});
test('voce 5: la cartella si legge dalla stessa impostazione di «Salva sessione» (accanto ai personaggi)', () => {
  const app = cartellaTemporanea('app288');
  const profilo = cartellaTemporanea('profilo288');
  const dati = cartellaTemporanea('dati288');
  mkdirSync(join(dati, 'personaggi'));
  mkdirSync(join(dati, 'salvataggi'));
  writeFileSync(join(profilo, 'dati.json'), JSON.stringify({ cartella: dati }));
  const prima = process.env.MUTANT_CONFIG_DIR;
  process.env.MUTANT_CONFIG_DIR = profilo;
  try {
    const s = cartellaSalvataggi(app);
    assert.equal(s.esiste, true);
    assert.equal(s.percorso, join(dati, 'salvataggi'));
    assert.notEqual(s.percorso, join(app, 'salvataggi'));
  } finally { if (prima === undefined) delete process.env.MUTANT_CONFIG_DIR; else process.env.MUTANT_CONFIG_DIR = prima; }
});
test('voce 5: se la cartella non esiste dice come stanno le cose e non lancia né crea niente', () => {
  const app = cartellaTemporanea('app288b');
  const s = cartellaSalvataggi(app);
  assert.equal(s.esiste, false);
  assert.match(s.messaggio, /Non c'e' ancora una cartella dei salvataggi/);
  assert.match(s.messaggio, /Salva sessione/);
  assert.deepEqual(readdirSync(app), []);
});
