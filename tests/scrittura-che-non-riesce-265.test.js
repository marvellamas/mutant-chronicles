import '../tools/guardia-subito.mjs'; // la guardia sulle cartelle vere, comunque si lanci il test
// Lotto 265, parte C — una scrittura che non riesce lo dice; e la copia di prova nasce scrivibile.
//
// Il 264 trovò «Colpito» su un giocatore che, con il file in sola lettura, mostrava il testo del sistema («EPERM: operation not permitted, rename
// 'C:\…\Dimitri….json.tmp-20972-19' -> …») e nessun avviso al Direttore. Tutte le scritture di un personaggio passano da `scriviCartella`: la
// traduzione sta lì, quindi è una sola per «Colpito», l'annullo del colpo, le perdite periodiche, i bonus del master e il salvataggio della scheda.
// E `tools/copia-di-prova.mjs` copiava i file in sola lettura delle istantanee: la copia nasceva già rotta.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rmSync, mkdirSync, writeFileSync, chmodSync } from 'node:fs';
import { join } from 'node:path';
import { installaDomFinto } from './dom-finto.js';
import { datiReali } from './helpers.js';
import { copiaScrivibile, fileNonScrivibili, riparaCopia } from '../tools/copia-scrivibile.mjs';
import { cartellaTemporanea } from '../tools/cartelle-temporanee.mjs';

installaDomFinto();
globalThis.localStorage ??= { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const { dati } = await datiReali();
const { scriviCartella, spiegaScrittura, nomeDelFile } = await import('../src/ui/cartella.js');
const { apriColpo } = await import('../src/ui/colpo.js');

const RAW = 'EPERM: operation not permitted, rename \'C:\\Users\\x\\Dimitri-Orlav_liv8_2026-11-26.json.tmp-20972-19\' -> \'C:\\Users\\x\\Dimitri-Orlav_liv8_2026-11-26.json\'';
const FILE = 'Dimitri-Orlav_liv8_2026-11-26.json';

/** Un server che rifiuta la scrittura come il vero con un file in sola lettura (500 con il testo del sistema); registra ciò che gli si manda. */
function serverRotto(chiamate) {
  globalThis.fetch = async (url, opz = {}) => {
    chiamate.push({ url: String(url), metodo: opz.method ?? 'GET', corpo: opz.body });
    if (/api\/personaggi\//.test(url) && opz.method === 'PUT') return { ok: false, status: 500, json: async () => ({ errore: RAW }), headers: new Map() };
    return { ok: true, status: 200, json: async () => ({ da_leggere: 0, grosse: 0, voci: [] }), headers: new Map() };
  };
}

test('un file che non si salva: il messaggio è in parole da tavolo, dice cosa fare e non mostra il testo del sistema', async () => {
  const chiamate = [];
  serverRotto(chiamate);
  const errore = await scriviCartella(FILE, '{}', { mtime: '1' }).then(() => null, (e) => e);
  assert.ok(errore, 'la scrittura fallisce con un errore, non in silenzio');
  assert.equal(errore.scrittura, true);
  assert.match(errore.message, /Il file di Dimitri Orlav non si riesce a salvare/);
  assert.match(errore.message, /sola lettura/);
  assert.match(errore.message, /riprova/);
  assert.doesNotMatch(errore.message, /EPERM|rename|\.tmp|C:\\/, 'niente testo tecnico davanti al Direttore');
  assert.match(errore.tecnico, /EPERM/, 'ma il testo vero resta, per chi deve cercare il guasto');
});

test('lo stesso errore arriva al diario del Direttore, una volta (il messaggio si ripete a ogni tentativo, il diario no)', async () => {
  const chiamate = [];
  serverRotto(chiamate);
  const file = 'Altro-Pg_liv3_2026-12-01.json';
  for (let i = 0; i < 3; i++) await scriviCartella(file, '{}', {}).catch(() => {});
  const voci = chiamate.filter((x) => /api\/avvisi/.test(x.url) && x.metodo === 'POST').map((x) => JSON.parse(x.corpo));
  assert.equal(voci.length, 1, 'tre tentativi, una voce');
  assert.equal(voci[0].cosa, 'file non salvato');
  assert.equal(voci[0].chi, 'Altro Pg');
  assert.equal(voci[0].gravita, 'grossa', 'una modifica che non è stata scritta cambia un numero: è una voce grossa');
});

test('i casi che non sono una scrittura rotta restano come erano: il conflitto di revisione non diventa «non si salva»', async () => {
  globalThis.fetch = async () => ({ ok: false, status: 409, json: async () => ({ errore: 'cambiato altrove' }), headers: new Map() });
  const e = await scriviCartella(FILE, '{}', { mtime: '1' }).then(() => null, (x) => x);
  assert.equal(e.conflitto, true);
  assert.equal(e.scrittura, undefined);
  assert.equal(spiegaScrittura(FILE, 'ENOSPC: no space left').causa, 'il disco è pieno');
  assert.equal(spiegaScrittura(FILE, 'EBUSY: resource busy').causa, 'il file è aperto in un altro programma');
  assert.equal(nomeDelFile(FILE), 'Dimitri Orlav');
});

test('«Colpito» non resta appeso: se il file non si salva la finestra lo dice e si può riprovare', async () => {
  const chiamate = [];
  serverRotto(chiamate);
  const ctx = { dati };
  const bersaglio = { nome: 'Dimitri Orlav', pv: { attuali: 20, massimo: 20 }, ferite: 0, ar: { totale: 0, magica: 0 }, morente: true };
  // la stessa «applica» della plancia: scrive il file del PG e, se non riesce, lo dice con il colpo non applicato
  const applica = async () => {
    try { await scriviCartella(FILE, '{}', { mtime: '1' }); } catch (e) { throw new Error(e.scrittura ? `${e.message} Il colpo NON è stato applicato: Dimitri Orlav è ancora a 20 PV.` : e.message); }
    return true;
  };
  apriColpo(ctx, bersaglio, { applica, proposta: { formula: '1d8+2', natura: 'Naturale', tipo: 'ravvicinato' } });
  const finestra = document.body.tutti().find((n) => n.tagName === 'DIALOG');
  const clic = (n) => { for (const f of n.ascolti?.click ?? []) f({ target: n, currentTarget: n, shiftKey: false, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {} }); if (typeof n.onclick === 'function') n.onclick({ target: n }); };
  const bottone = (testo) => finestra.tutti().find((n) => n.tagName === 'BUTTON' && n.textContent.trim() === testo);
  clic(bottone('Tira con l’app'));
  await new Promise((ok) => setTimeout(ok, 0));
  clic(bottone('Applica'));
  await new Promise((ok) => setTimeout(ok, 30));
  const allarme = finestra.tutti().find((n) => n.getAttribute?.('role') === 'alert');
  assert.ok(allarme, 'compare un messaggio, non il silenzio');
  assert.match(allarme.textContent, /non si riesce a salvare/);
  assert.match(allarme.textContent, /Il colpo NON è stato applicato/);
  const di = bottone('Applica');
  assert.ok(di && di.getAttribute('aria-disabled') !== 'true', 'e il pulsante torna acceso: «Un attimo: sto applicando il colpo» non resta');
  assert.ok(finestra.open !== false, 'la finestra resta aperta: il colpo non si è perso, si può riprovare');
});

test('la copia di prova nasce scrivibile: anche da una sorgente in sola lettura (come le istantanee)', () => {
  const radice = cartellaTemporanea('copia');
  try {
    const src = join(radice, 'istantanea'); const dst = join(radice, 'copia');
    mkdirSync(src); mkdirSync(dst);
    writeFileSync(join(src, 'pg.json'), '{}');
    chmodSync(join(src, 'pg.json'), 0o444); // come in istantanee/
    copiaScrivibile(join(src, 'pg.json'), join(dst, 'pg.json'));
    assert.deepEqual(fileNonScrivibili(dst), [], 'nessun file non scrivibile');
    writeFileSync(join(dst, 'pg.json'), '{"scritto":true}'); // e davvero si scrive
    // il controllo vede una copia rotta, e la riparazione la sistema
    chmodSync(join(dst, 'pg.json'), 0o444);
    assert.equal(fileNonScrivibili(dst).length, 1);
    assert.equal(riparaCopia(dst), 1);
    assert.deepEqual(fileNonScrivibili(dst), []);
  } finally {
    rmSync(radice, { recursive: true, force: true });
  }
});

test('lo strumento usa la copia scrivibile e non copia più con copyFileSync (se tornasse, la copia nascerebbe di nuovo rotta)', async () => {
  const { readFileSync } = await import('node:fs');
  const t = readFileSync(new URL('../tools/copia-di-prova.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(t.replace(/import [^\n]*\n/g, ''), /\bcopyFileSync\(/, 'ogni copia passa da copiaScrivibile');
  assert.match(t, /fileNonScrivibili\(dove\)/, 'e a fine copia lo strumento controlla');
});
