import '../tools/guardia-subito.mjs'; // la guardia sulle cartelle vere, comunque si lanci il test
// Lotto 265, parte B — «Riapri lo scontro».
//
// La guida del 264: chiuso per sbaglio (il pulsante conferma, ma al tavolo si preme in fretta), uno scontro non si riapriva. Qui si tiene fermo che
// riaprire rimette lo stato com'era alla chiusura — Round, turno, Iniziativa, durate, colpi, partecipanti con PV e Stati — senza ricalcolare niente, e
// che con un altro scontro già aperto non si sovrascrive e non si perde niente: due strade, entrambe salvano i dati (una scelta, mai un blocco muto).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { rmSync, mkdirSync, writeFileSync, readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { creaServer } from '../server.mjs';
import { datiReali } from './helpers.js';
import { nuovoScontro, aggiungiNemici, registraTiro, avanti, chiudi, riapri, variaPvNemico } from '../src/scontro.js';
import { cartellaTemporanea } from '../tools/cartelle-temporanee.mjs';

const { dati } = await datiReali();
const T0 = new Date('2026-12-01T20:00:00Z');
const radice = cartellaTemporanea('riapri');
const c = Object.fromEntries(['personaggi', 'tavolo', 'scontri', 'nemici', 'veicoli', 'scene', 'mappe'].map((k) => [k, join(radice, k)]));
let server, serverTablet, base, baseTablet;
const predone = JSON.parse(readFileSync(new URL('../esempi/nemici/predone-delle-lande.json', import.meta.url), 'utf8'));

before(async () => {
  for (const d of Object.values(c)) mkdirSync(d, { recursive: true });
  const opz = { cartella: c.personaggi, tavolo: c.tavolo, scontri: c.scontri, nemici: c.nemici, veicoli: c.veicoli, scene: c.scene, mappe: c.mappe };
  server = creaServer(opz);
  serverTablet = creaServer({ ...opz, eMaster: () => false });
  await Promise.all([server, serverTablet].map((x) => new Promise((ok) => x.listen(0, '127.0.0.1', ok))));
  base = `http://127.0.0.1:${server.address().port}`;
  baseTablet = `http://127.0.0.1:${serverTablet.address().port}`;
});
after(async () => {
  for (const x of [server, serverTablet]) { x.closeAllConnections?.(); await new Promise((ok) => x.close(ok)); }
  rmSync(radice, { recursive: true, force: true });
});

const json = (url, metodo = 'GET', corpo) => fetch(url, { method: metodo, headers: { 'Content-Type': 'application/json' }, ...(corpo !== undefined ? { body: JSON.stringify(corpo) } : {}) }).then(async (r) => ({ stato: r.status, corpo: await r.json().catch(() => null) }));

/** Uno scontro a metà: due giocatori e un nemico, tutti con l'Iniziativa, due «Avanti», PV del nemico scesi. */
function scontroAMeta(id) {
  let s = nuovoScontro({ id, nome: id, pg: [{ chiave: 'Akira', nome: 'Akira', iniziativa: 9, des: 7, int: 5 }, { chiave: 'Bea', nome: 'Bea', iniziativa: 4, des: 6, int: 5 }], adesso: T0 });
  s = aggiungiNemici(s, predone, 1, {}, T0);
  s = registraTiro(s, 'pg:Akira', 'd10', { valore: 10, origine: 'manuale' }, dati, T0);
  s = registraTiro(s, 'pg:Bea', 'd10', { valore: 5, origine: 'manuale' }, dati, T0);
  s = registraTiro(s, 'nem:predone-delle-lande:1', 'd10', { valore: 1, origine: 'manuale' }, dati, T0);
  s = avanti(avanti(avanti(avanti(s, T0), T0), T0), T0);
  return variaPvNemico(s, 'nem:predone-delle-lande:1', -3, T0);
}
const scrivi = async (s) => json(`${base}/api/scontri/${s.id}`, 'PUT', s);
const CAMPI = ['round', 'turno', 'partecipanti', 'durate', 'ordineAlleati', 'colpi', 'indietro', 'numerazione', 'nome', 'id', 'creato'];
const stato = (s) => JSON.stringify(Object.fromEntries(CAMPI.map((k) => [k, s[k] ?? null])));

test('riapri(): lo stato è quello della chiusura — nessun campo ricalcolato — e il registro dice che è stato riaperto', () => {
  const aperto = scontroAMeta('scontro-a');
  const chiusoS = chiudi(aperto, T0);
  assert.equal(chiusoS.stato, 'chiuso');
  const r = riapri(chiusoS, T0);
  assert.equal(r.stato, 'aperto');
  assert.equal(r.chiuso, undefined, 'il segno di chiusura si toglie');
  assert.equal(stato(r), stato(aperto), 'Round, turno, Iniziativa, durate, colpi, partecipanti e PV come prima della chiusura');
  assert.equal(r.registro.length, chiusoS.registro.length + 1);
  assert.match(r.registro.at(-1).testo, /Scontro riaperto \(era chiuso al Round 2\)/);
  assert.deepEqual(r.riaperto.round, 2);
  assert.equal(riapri(aperto, T0), aperto, 'uno scontro aperto torna com’è');
});

test('dal server: chiuso e riaperto, lo stato è identico; la copia chiusa non si cancella (archivio/riaperti/)', async () => {
  const s = scontroAMeta('scontro-b');
  assert.equal((await scrivi(s)).stato, 200);
  const attuale = (await json(`${base}/api/scontri/scontro-b`)).corpo;
  const c1 = await scrivi({ ...chiudi(attuale, T0) });
  assert.equal(c1.stato, 200);
  assert.ok(existsSync(join(c.scontri, 'archivio', 'scontro-b.json')) && !existsSync(join(c.scontri, 'scontro-b.json')), 'chiuso: in archivio');
  const elenco = (await json(`${base}/api/scontri/archivio`)).corpo;
  assert.deepEqual(elenco.map((x) => [x.id, x.round]), [['scontro-b', 2]]);
  const r = await json(`${base}/api/scontri/scontro-b/riapri`, 'POST', {});
  assert.equal(r.stato, 200);
  assert.equal(stato(r.corpo.scontro), stato(attuale), 'identico alla chiusura');
  assert.equal(r.corpo.scontro.stato, 'aperto');
  assert.equal(r.corpo.chiusoOra, null);
  assert.ok(existsSync(join(c.scontri, 'scontro-b.json')) && !existsSync(join(c.scontri, 'archivio', 'scontro-b.json')), 'di nuovo fra gli scontri aperti');
  assert.ok(readdirSync(join(c.scontri, 'archivio', 'riaperti')).some((f) => f.startsWith('scontro-b-')), 'la copia chiusa resta');
  // il file letto di nuovo dice la stessa cosa, e si può chiudere di nuovo
  const letto = (await json(`${base}/api/scontri/scontro-b`)).corpo;
  assert.equal(stato(letto), stato(attuale));
  assert.equal((await scrivi(chiudi(letto, T0))).stato, 200);
  assert.deepEqual((await json(`${base}/api/scontri/archivio`)).corpo.map((x) => x.id), ['scontro-b']);
});

test('con un altro scontro aperto niente si sovrascrive e niente si perde: 409 con i nomi; «sostituisci» chiude quello e riapre questo', async () => {
  // «scontro-b» è chiuso (dal test prima); se ne apre un altro
  const altro = scontroAMeta('scontro-c');
  assert.equal((await scrivi(altro)).stato, 200);
  const su = readFileSync(join(c.scontri, 'scontro-c.json'), 'utf8');
  const r1 = await json(`${base}/api/scontri/scontro-b/riapri`, 'POST', {});
  assert.equal(r1.stato, 409);
  assert.deepEqual(r1.corpo.aperti, [{ id: 'scontro-c', nome: 'scontro-c', round: 2, creato: T0.toISOString() }], 'dice quale è aperto, col nome, il Round e quando è nato (due scontri possono chiamarsi uguale)');
  assert.equal(readFileSync(join(c.scontri, 'scontro-c.json'), 'utf8'), su, 'l’altro scontro è intatto');
  assert.ok(existsSync(join(c.scontri, 'archivio', 'scontro-b.json')), 'e quello chiuso è ancora in archivio');
  // una scelta sbagliata (un id che non è aperto) non fa nulla
  assert.equal((await json(`${base}/api/scontri/scontro-b/riapri`, 'POST', { sostituisci: 'scontro-zzz' })).stato, 409);
  // la scelta giusta: c si chiude (e sta in archivio, riapribile), b si riapre
  const r2 = await json(`${base}/api/scontri/scontro-b/riapri`, 'POST', { sostituisci: 'scontro-c' });
  assert.equal(r2.stato, 200);
  assert.deepEqual(r2.corpo.chiusoOra, { id: 'scontro-c', nome: 'scontro-c', round: 2 });
  assert.equal(JSON.parse(readFileSync(join(c.scontri, 'archivio', 'scontro-c.json'), 'utf8')).stato, 'chiuso');
  assert.equal(JSON.parse(readFileSync(join(c.scontri, 'scontro-b.json'), 'utf8')).stato, 'aperto');
  // e c si riapre allo stesso modo, sostituendo b: nessuno dei due si è perso
  const r3 = await json(`${base}/api/scontri/scontro-c/riapri`, 'POST', { sostituisci: 'scontro-b' });
  assert.equal(r3.stato, 200);
  assert.equal(stato(r3.corpo.scontro), stato(altro));
});

test('uno scontro che non c’è, o non è chiuso, o richiesto da un tablet: un errore che dice perché, mai un silenzio', async () => {
  assert.equal((await json(`${base}/api/scontri/scontro-nessuno/riapri`, 'POST', {})).stato, 404);
  const r = await json(`${base}/api/scontri/scontro-c/riapri`, 'POST', {});
  assert.ok([404, 409].includes(r.stato) && /non è|archivio|chiuso/.test(r.corpo.errore));
  const t = await json(`${baseTablet}/api/scontri/scontro-b/riapri`, 'POST', {});
  assert.equal(t.stato, 403);
  assert.match(t.corpo.errore, /PC del master/);
  assert.equal((await json(`${baseTablet}/api/scontri/archivio`)).stato, 403);
});
