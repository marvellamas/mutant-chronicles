// Cartella dei personaggi (branch tavolo-direttore, pezzo 0a): server.mjs e src/cartella.js. Il server
// serve l'app come `serve` e salva in personaggi/ il testo dell'export. Dal 20/10/2026 («un originale solo») il file
// porta in più i metadati del salvataggio: versione_salvataggio, aggiornato_il, aggiornato_da (src/storico-personaggi.js).
// Tolti quelli, il contenuto è ancora esattamente quello dell'export.
import '../tools/guardia-subito.mjs'; // la guardia sulle cartelle vere, comunque si lanci il test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, rmSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { creaServer, NOME_FILE } from '../server.mjs';
import { chiaveDaFile, chiavePersonaggio, ultimiPerPersonaggio, confronta, elencoUnito } from '../src/cartella.js';
import { deserializzaPersonaggio, normalizza, serializza, nomeFileEsportazione } from '../src/character.js';
import { datiReali } from './helpers.js';
import { cartellaTemporanea } from '../tools/cartelle-temporanee.mjs';

const { dati } = await datiReali();
const cartella = cartellaTemporanea('personaggi');
let server;
let base;
before(async () => {
  server = creaServer({ cartella });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => { server.close(); rmSync(cartella, { recursive: true, force: true }); });

test('server: ping, file dell’app con gli header di serve.json, niente uscite dalla cartella', async () => {
  const ping = await (await fetch(`${base}/api/ping`)).json();
  // dice anche chi è (versione, ora di avvio, pid): un nuovo avvio lo riconosce (src/porta-occupata.js)
  // copiaDiLavoro/notaCopia dipendono dall'installazione su cui girano i test (20/10: il marcatore COPIA-DI-LAVORO.txt,
  // che sulla macchina di chi sviluppa c'è e sul PC del Direttore no; dal 25/10 anche il ruolo scelto da Mutant.bat, con il
  // nome del PC): qui non si guardano
  assert.deepEqual({ ...ping, versione: undefined, avviato: undefined, pid: undefined, atto: undefined, copiaDiLavoro: undefined, notaCopia: undefined, nomePc: undefined },
    { ok: true, app: 'mutant', cartella: 'personaggi', versione: undefined, avviato: undefined, pid: undefined, master: true, atto: undefined, copiaDiLavoro: undefined, notaCopia: undefined, nomePc: undefined });
  assert.equal(ping.pid, process.pid);
  assert.match(ping.avviato, /^\d{4}-\d\d-\d\dT/);
  const indice = await fetch(`${base}/`);
  assert.equal(indice.status, 200);
  assert.equal(indice.headers.get('cache-control'), 'no-cache');
  assert.match(indice.headers.get('content-type'), /text\/html/);
  const modulo = await fetch(`${base}/src/calc.js`);
  assert.equal(modulo.headers.get('cache-control'), 'no-cache');
  assert.match(modulo.headers.get('content-type'), /javascript/);
  const immagine = await fetch(`${base}/img/immagini.json`);
  assert.equal(immagine.status, 200);
  // fetch normalizza «..»; la barra rovesciata codificata arriva al server: non deve uscire dal progetto
  for (const p of ['/..%5C..%5Cwindows%5Cwin.ini', '/src/..%5C..%5C..%5Cpackage.json', '/.gitignore', '/personaggi/LEGGIMI.txt', '/node_modules/.package-lock.json']) {
    assert.equal((await fetch(`${base}${p}`)).status, 404, p);
  }
});

test('salvataggio e ricaricamento via server: l’export con in più i metadati del salvataggio', async () => {
  // un personaggio d'esempio (esempi/, tools/genera_esempi.mjs): il testo è quello dell'export dell'app, si rifà qui
  const testo = readFileSync(new URL('../esempi/Nadia-Ferro_liv4_2026-10-02.json', import.meta.url), 'utf8');
  const p = deserializzaPersonaggio(testo);
  const { scelte } = normalizza(p.creazione, dati);
  const esportato = serializza(scelte, { versioniDati: JSON.parse(testo).versioni_dati, livelli: p.livelli, sessione: p.sessione });
  assert.equal(esportato, testo);
  const file = nomeFileEsportazione(scelte.nome, 1 + p.livelli.length, new Date(2026, 9, 1));
  const w = await fetch(`${base}/api/personaggi/${encodeURIComponent(file)}`, { method: 'PUT', body: esportato });
  assert.equal(w.status, 200);
  const r = await w.json();
  assert.equal(r.file, file);
  assert.ok(r.mtime > 0);
  // sul disco e in lettura, lo stesso testo
  // il file sul disco è l'export con i metadati in più (20/10): togliendoli torna identico
  const senzaMetadati = (t) => { const { versione_salvataggio: _v, aggiornato_il: _i, aggiornato_da: _d, ...resto } = JSON.parse(t); return `${JSON.stringify(resto, null, 2)}\n`; };
  const suDisco = readFileSync(join(cartella, file), 'utf8');
  assert.equal(senzaMetadati(suDisco), `${esportato}\n`.replace(/\n\n$/, '\n'));
  const meta = JSON.parse(suDisco);
  assert.equal(meta.versione_salvataggio, 1, 'il primo salvataggio è la versione 1');
  assert.match(meta.aggiornato_il, /^\d{4}-\d\d-\d\dT/);
  assert.equal(meta.aggiornato_da, 'master');
  const letto = await (await fetch(`${base}/api/personaggi/${encodeURIComponent(file)}`)).text();
  assert.equal(senzaMetadati(letto), senzaMetadati(suDisco));
  // ricaricato e riesportato: identico
  const q = deserializzaPersonaggio(letto);
  assert.equal(serializza(normalizza(q.creazione, dati).scelte, { versioniDati: JSON.parse(letto).versioni_dati, livelli: q.livelli, sessione: q.sessione }), testo);
  // l'elenco lo mostra, con nome, livello e data dal nome del file
  const lista = await (await fetch(`${base}/api/personaggi`)).json();
  assert.deepEqual(lista.map((x) => [x.file, x.nome, x.livello, x.data]), [[file, chiaveDaFile(file), 4, '2026-10-01']]);
  // nessun file temporaneo rimasto
  assert.deepEqual(readdirSync(cartella), [file]);
});

test('server: nomi e contenuti non ammessi; nessuna cancellazione', async () => {
  const put = (nome, corpo = '{"formato":"mutant-personaggio"}') => fetch(`${base}/api/personaggi/${encodeURIComponent(nome)}`, { method: 'PUT', body: corpo });
  assert.equal((await put('note.json')).status, 400);
  assert.equal((await put('..\\..\\x_liv1_2026-10-01.json')).status, 400);
  assert.equal((await put('../x_liv1_2026-10-01.json')).status, 400);
  assert.equal((await put('Ada_liv1_2026-10-01.json', '{"formato":"altro"}')).status, 400);
  assert.equal((await put('Ada_liv1_2026-10-01.json', 'non json')).status, 400);
  assert.equal((await fetch(`${base}/api/personaggi/Ada_liv1_2026-10-01.json`, { method: 'DELETE' })).status, 405);
  assert.ok(NOME_FILE.test('Élodie-D’Arco_liv12_2026-10-01.json'));
  assert.ok(!NOME_FILE.test('a b_liv1_2026-10-01.json'));
});

test('stesso personaggio = stesso nome del file; per ogni nome il file più recente', () => {
  assert.equal(chiavePersonaggio('Lucas'), 'Lucas');
  assert.equal(chiavePersonaggio('  Dex  Moreau '), 'Dex-Moreau');
  assert.equal(chiavePersonaggio(''), 'personaggio');
  assert.equal(chiaveDaFile('Dex-Moreau_liv5_2026-10-01.json'), 'Dex-Moreau');
  const u = ultimiPerPersonaggio([
    { file: 'Lucas_liv6_2026-09-28.json', mtime: 100 }, { file: 'Lucas_liv6_2026-10-01.json', mtime: 300 }, { file: 'Ada_liv1_2026-10-01.json', mtime: 200 },
  ]);
  assert.deepEqual([...u].map(([k, v]) => [k, v.file]), [['Lucas', 'Lucas_liv6_2026-10-01.json'], ['Ada', 'Ada_liv1_2026-10-01.json']]);
});

test('«il server vince sempre» (21/10/2026): la cartella cambiata vince sempre, anche su un browser cambiato dopo', () => {
  const t = (s) => new Date(Date.UTC(2026, 9, 1, 12, 0, s)).toISOString();
  const ms = (s) => Date.parse(t(s));
  const sinc = { file: 'Ada_liv1_2026-10-01.json', mtime: ms(0), salvato: t(0) };
  // nessuna modifica
  assert.deepEqual(confronta({ aggiornato: t(0), cartella: sinc }, { file: sinc.file, mtime: ms(0) }), { azione: 'niente', conflitto: false });
  // cambiato solo il browser (la cartella è ferma): si scrive, non è un conflitto
  assert.deepEqual(confronta({ aggiornato: t(30), cartella: sinc }, { file: sinc.file, mtime: ms(0) }), { azione: 'scrivi', conflitto: false });
  // cambiata solo la cartella: si legge
  assert.deepEqual(confronta({ aggiornato: t(0), cartella: sinc }, { file: sinc.file, mtime: ms(30) }), { azione: 'leggi', conflitto: false });
  // cambiati entrambi: vince SEMPRE la cartella, anche se il browser è cambiato dopo (prima vinceva il più
  // recente: è la malattia da cui si esce). «conflitto» resta vero solo per l'avviso: la modifica del browser si perde.
  assert.deepEqual(confronta({ aggiornato: t(40), cartella: sinc }, { file: sinc.file, mtime: ms(30) }), { azione: 'leggi', conflitto: true });
  assert.deepEqual(confronta({ aggiornato: t(30), cartella: sinc }, { file: 'Ada_liv2_2026-10-02.json', mtime: ms(50) }), { azione: 'leggi', conflitto: true });
  // mai sincronizzato: vince comunque la cartella
  assert.equal(confronta({ aggiornato: t(10) }, { file: sinc.file, mtime: ms(50) }).azione, 'leggi');
  assert.equal(confronta({ aggiornato: t(50) }, { file: sinc.file, mtime: ms(10) }).azione, 'leggi');
  // mai sincronizzato, e la cartella non ha niente di diverso da proporre (stesso file, stessa ora): si scrive
  // (è la prima volta che questo browser porta il personaggio nella cartella)
  assert.equal(confronta({ aggiornato: t(10) }, { file: 'Nuovo_liv1_2026-10-05.json', mtime: ms(10) }).azione, 'leggi');
});

test('elenco della pagina iniziale: origine browser, cartella o entrambi; senza server come oggi', () => {
  const locali = [{ id: 'a', scelte: { nome: 'Lucas' } }, { id: 'b', scelte: { nome: 'Ada' } }, { id: 'c', scelte: { nome: 'Lucas' } }];
  assert.deepEqual(elencoUnito(locali, null).map((r) => [r.voce.id, r.origine]), [['a', 'browser'], ['b', 'browser'], ['c', 'browser']]);
  const remoti = [{ file: 'Lucas_liv6_2026-10-01.json', mtime: 1 }, { file: 'Bea_liv2_2026-10-01.json', mtime: 2 }];
  assert.deepEqual(elencoUnito(locali, remoti).map((r) => [r.voce?.id ?? r.remoto.file, r.origine]), [
    ['a', 'entrambi'], ['b', 'browser'], ['c', 'browser'], ['Bea_liv2_2026-10-01.json', 'cartella'],
  ]);
});
