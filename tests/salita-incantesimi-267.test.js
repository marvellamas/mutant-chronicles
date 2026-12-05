import '../tools/guardia-subito.mjs'; // la guardia sulle cartelle vere, comunque si lanci il test
// Lotto 267 — il T10 di Davide (collaudo del 1/12): Dimitri, salita dal 7° all'8°, passo «Incantesimi». Quattro difetti in una riga:
//   1. il contatore contava sulla scheda calcolata, dove l'incantesimo oltre quota va nello storico (A.184): tre spunte e «20/20»;
//   2. nessun avviso oltre quota (il motivo stava solo accanto alle caselle non spuntate);
//   3. la bozza della salita viveva solo in memoria: Safari su iPhone ricarica la pagina e le spunte sparivano («18/20»);
//   4. non si sapeva che cosa la conferma avrebbe scritto.
// Il file di prova è la copia dell'istantanea del 17/11 (tests/fixtures/dimitri-225/), lo stesso giorno della prova di Davide.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { installaDomFinto } from './dom-finto.js';
import { datiReali } from './helpers.js';
import { deserializzaPersonaggio, applicaLivello, serializza } from '../src/character.js';
import { passiDelLivello, contoIncantesimiDelLivello } from '../src/avanzamento.js';
import { leggiBozzaSalita, salvaBozzaSalita } from '../src/bozza-salita.js';
import { cartellaTemporanea } from '../tools/cartelle-temporanee.mjs';

installaDomFinto();
globalThis.localStorage ??= { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const { renderSali } = await import('../src/ui/sali.js');
const { dati } = await datiReali();
const FILE = new URL('./fixtures/dimitri-225/Dimitri-Orlav_liv7_2026-11-11.json', import.meta.url);
const dimitri = () => deserializzaPersonaggio(readFileSync(FILE, 'utf8'));
const pers = () => { const p = dimitri(); return { creazione: p.creazione, livelli: p.livelli }; };
const DUE = ['Ampliare Sensi', 'Barriera Mentale'];
const TRE = [...DUE, 'Muro Elementale'];
// i dadi del Grado (A.297) si scrivono a parte: qui sono già tirati, altrimenti la conferma resta ferma per un dato mancante
const voce = (incantesimi) => ({ grado: { classe: 'Tecnomante' }, tiroPV: { valore: 3, origine: 'manuale' }, tiroPM: { valore: 2, origine: 'manuale' }, ...(incantesimi ? { incantesimi } : {}) });

/** Il passo `id` della salita, reso nel DOM finto. */
function passo(v, id = 'incantesimi') {
  const personaggio = pers();
  const i = passiDelLivello(personaggio, v, dati).passi.findIndex((p) => p.id === id);
  assert.ok(i >= 0, `il passo ${id} c’è`);
  const radice = document.createElement('div');
  radice.append(...renderSali({ dati, personaggio, voce: v, passo: i, ui: { aperti: new Set(), filtroTalenti: null }, master: false,
    aggiornaVoce() {}, vaiPasso() {}, conferma() {}, esci() {} }).filter(Boolean));
  return radice;
}
// il DOM finto mette il testo proprio prima dei figli: il numero si legge dal suo <strong>
const contatore = (r) => r.querySelector('.contatore').children.find((x) => x.tagName === 'STRONG').textContent;
/** I nomi degli incantesimi spuntati (non quelli già conosciuti, che sono spuntati e spenti). */
const spuntate = (r) => r.tutti().filter((l) => l.tagName === 'LABEL' && String(l.className).includes('incantesimo'))
  .filter((l) => l.tutti().some((x) => x.tagName === 'INPUT' && x.checked && !x.disabled))
  .map((l) => l.tutti().find((x) => x.tagName === 'STRONG').textContent);

test('1. TRE SPUNTE, TRE IN PIÙ: il contatore conta le scelte presenti (18 → 20 con due, 21 con tre), non la scheda che ne nasconde una', () => {
  assert.match(contatore(passo(voce())), /^18 \/ 20/, 'si parte da 18/20, come per Davide');
  assert.match(contatore(passo(voce(DUE))), /^20 \/ 20/, 'due scelte: 20/20');
  const r = passo(voce(TRE));
  assert.equal(spuntate(r).length, 3, 'tre spunte');
  assert.match(contatore(r), /^21 \/ 20/, 'tre spunte e «20/20» non possono stare insieme');
  // lo stesso conto della conferma
  const c = contoIncantesimiDelLivello(pers(), voce(TRE), dati);
  assert.deepEqual([c.imparati, c.totale, c.oltre], [21, 20, 1]);
});

test('2. OLTRE LA QUOTA: l’avviso c’è, con i numeri, e la conferma resta accesa (regola ferrea)', () => {
  assert.equal(passo(voce(DUE)).querySelector('.avviso-oltre-quota'), null, 'nel caso normale nessun avviso');
  const a = passo(voce(TRE)).querySelector('.avviso-oltre-quota');
  assert.ok(a, 'oltre la quota l’avviso compare');
  assert.match(a.textContent, /Hai scelto 21 incantesimi, la quota è 20/);
  assert.match(a.textContent, /procedere comunque/);
  assert.match(a.textContent, /diario/);
  const conferma = passo(voce(TRE), 'riepilogo').tutti().find((b) => b.tagName === 'BUTTON' && /Conferma il livello/.test(b.textContent));
  assert.ok(conferma, 'il pulsante di conferma c’è');
  assert.notEqual(conferma.getAttribute('aria-disabled'), 'true', 'e non è spento');
  assert.equal(conferma.disabled ?? false, false);
});

test('3. «INDIETRO» E RITORNO, ANCHE DOPO UN RICARICAMENTO: la bozza torna uguale, spunte comprese, e il contatore non torna a 18/20', () => {
  const mem = new Map();
  const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
  const prima = passo(voce(TRE));
  salvaBozzaSalita(storage, 'pg-dimitri', 8, { voce: voce(TRE), passo: 3 });
  // un ricaricamento: la memoria è persa, resta il browser
  const tornata = leggiBozzaSalita(storage, 'pg-dimitri', 8);
  assert.ok(tornata, 'la bozza c’è dopo il ricaricamento');
  const dopo = passo(tornata.voce);
  assert.deepEqual(spuntate(dopo), spuntate(prima), 'le stesse spunte');
  assert.equal(contatore(dopo), contatore(prima), 'lo stesso contatore');
  // un'altra salita (un altro livello) non eredita la bozza; la conferma la toglie
  assert.equal(leggiBozzaSalita(storage, 'pg-dimitri', 9), null);
  assert.equal(leggiBozzaSalita(storage, 'pg-altro', 8), null);
  salvaBozzaSalita(storage, 'pg-dimitri', 8, null);
  assert.equal(leggiBozzaSalita(storage, 'pg-dimitri', 8), null);
  // e l'app la usa: al ritorno sul passo prima la bozza salvata, poi una nuova
  const app = readFileSync(new URL('../src/ui/app.js', import.meta.url), 'utf8');
  assert.match(app, /leggiBozzaSalita\(globalThis\.localStorage, stato\.id, 2 \+ stato\.livelli\.length\)/);
  assert.match(app, /bozza\.voce = voce;\n\s*salvaBozzaSali\(\);/, 'ogni scelta si salva subito');
});

test('4. COSA VIENE SALVATO = COSA È ELENCATO: il file scritto ha esattamente gli incantesimi che il passo nomina', () => {
  const dir = cartellaTemporanea('267');
  try {
    for (const scelte of [DUE, TRE]) {
      const v = voce(scelte);
      const riga = passo(v).querySelector('.da-registrare');
      // il DOM finto mette il testo proprio prima dei figli: si toglie il titolo (<strong>) e resta l'elenco
      const elenco = riga.textContent.replace(riga.children.find((x) => x.tagName === 'STRONG').textContent, '').replace(/\.$/, '').split(', ');
      const riepilogo = passo(v, 'riepilogo').textContent;
      assert.match(riepilogo, new RegExp(`Incantesimi: ${elenco.join(', ')}`), 'il Riepilogo dice gli stessi nomi');
      // la conferma: applicaLivello, poi il file su disco, riletto
      const dopo = applicaLivello(pers(), v);
      const p = dimitri();
      const f = join(dir, `Dimitri-${scelte.length}.json`);
      writeFileSync(f, serializza(dopo.creazione, { livelli: dopo.livelli, sessione: p.sessione }));
      const riletto = deserializzaPersonaggio(readFileSync(f, 'utf8'));
      assert.equal(riletto.livelli.length, p.livelli.length + 1, 'un livello in più');
      assert.deepEqual(riletto.livelli.at(-1).incantesimi, elenco, `${scelte.length} scelte: salvate esattamente quelle elencate`);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
