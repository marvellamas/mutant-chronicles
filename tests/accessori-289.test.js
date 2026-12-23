// Lotto 289 (23/12/2026): i 51 accessori indossabili dell'Equipaggiamento 0.53 §2.4.2 come DATI CARICATI, NON MOSTRATI.
// Il file esiste e dice quello che il manuale dice; nessuna lista dell'app lo vede e nessun calcolo lo usa.
import '../tools/guardia-subito.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { datiReali } from './helpers.js';
import { catalogo, opzioniCascata, cercaNelCatalogo } from '../src/equipaggiamento.js';
import { testoEdizione, voce } from '../tools/manuali.mjs';
import { costruisci, controlli, leggiIntestazione, bonusDi, FILE, EDIZIONE } from '../tools/importa-accessori.mjs';

const RADICE = fileURLToPath(new URL('..', import.meta.url));
const FILE_DATI = JSON.parse(readFileSync(FILE, 'utf8'));
const TESTO = testoEdizione('equipaggiamento', EDIZIONE);
const PRIMA = JSON.parse(readFileSync(new URL('./fixtures/catalogo-prima-289.json', import.meta.url), 'utf8'));

test('i profili sono 51: 20 di uso comune, 4 amuleti, 3 anelli comuni, 24 anelli delle Abilità', () => {
  const o = FILE_DATI.oggetti;
  assert.equal(o.length, 51);
  const n = (t) => o.filter((x) => x.tipo === t).length;
  assert.deepEqual([n('accessorio'), n('amuleto'), n('anello_comune'), n('anello_abilita')], [20, 4, 3, 24]);
  assert.equal(n('amuleto') + n('anello_abilita'), 28, '24 + 4 come dice il manuale');
  assert.equal(new Set(o.map((x) => x.id)).size, 51);
  assert.deepEqual(controlli(o), []);
});

test('ogni profilo cita manuale, edizione e paragrafo', () => {
  for (const o of FILE_DATI.oggetti) assert.deepEqual(o.fonte, { manuale: 'Equipaggiamento', edizione: '0.53', paragrafo: '§2.4.2' }, o.nome);
});

test('il file dice quello che dice il manuale salvato (nessun valore scritto a mano)', () => {
  const dalManuale = costruisci(TESTO).oggetti;
  assert.deepEqual(FILE_DATI.oggetti, dalManuale);
  assert.equal(voce('equipaggiamento').recepimento_in_attesa.versione, '0.53', 'il registro dichiara dove sta la 0.53');
});

test('dove il manuale tace il dato non c’è: nessun valore inventato', () => {
  for (const o of FILE_DATI.oggetti) {
    if (o.cristallo == null) { assert.equal(o.costo_creazione_cr, null, o.nome); assert.equal(o.bonus, null, o.nome); }
    if (o.ing_fonte !== 'scheda') assert.match(o.ing_fonte, /predefinito/);
  }
  // il costo di creazione e il cristallo compaiono solo dove la scheda li scrive: amuleti e anelli delle Abilità
  const conCristallo = FILE_DATI.oggetti.filter((o) => o.cristallo).map((o) => o.tipo);
  assert.ok(conCristallo.every((t) => t === 'amuleto' || t === 'anello_abilita'));
  assert.equal(conCristallo.length, 28);
  // l'intestazione di una scheda con un campo che non conosce lo dichiara invece di ignorarlo
  assert.deepEqual(leggiIntestazione('Prova · 10 cr · 0,1 kg · C/C · 2 PI · campo strano').non_letti, ['campo strano']);
  assert.equal(bonusDi('+1 VA Atletica').valore, 1);
  assert.equal(bonusDi('Voce bidirezionale entro 500 m'), null);
});

test('prezzo di vendita = tre volte la creazione, e il colore dei cristalli è quello della Magia §26.9', () => {
  const colori = { Resistenza: 'Rosso', Determinazione: 'Blu', Reattività: 'Rosso', 'Protezione Mistica': 'Verde' };
  for (const o of FILE_DATI.oggetti.filter((x) => x.cristallo)) assert.equal(o.costo_cr, o.costo_creazione_cr * 3, o.nome);
  for (const [n, c] of Object.entries(colori)) assert.equal(FILE_DATI.oggetti.find((o) => o.nome === `Amuleto della ${n}`).cristallo, c);
  const anelli = FILE_DATI.oggetti.filter((o) => o.tipo === 'anello_abilita');
  assert.deepEqual([...new Set(anelli.map((o) => o.costo_cr))].sort((a, b) => a - b), [3000, 4500, 6000]);
});

test('gli oggetti di Park non sono nel file: restano solo nel testo', () => {
  const testo = JSON.stringify(FILE_DATI.oggetti);
  assert.doesNotMatch(testo, /Park|Anello Oscuro della Velocit/);
  assert.match(FILE_DATI.regole_comuni.join(' '), /Anello Oscuro della Velocità e l’Amuleto di Park sono stati distrutti/);
});

test('il file NON è elencato nell’indice del catalogo e nessun codice dell’app lo legge', () => {
  const indice = JSON.parse(readFileSync(join(RADICE, 'data/equipaggiamento/index.json'), 'utf8'));
  assert.ok(!indice.file.some((f) => /accessori-indossabili/.test(f.file)), 'index.json non lo elenca');
  const cerca = (dir) => readdirSync(join(RADICE, dir), { recursive: true }).filter((f) => /\.(js|mjs|html)$/.test(f)).map((f) => join(dir, f));
  const lettori = [...cerca('src'), 'server.mjs', 'index.html'].filter((f) => /accessori-indossabili/.test(readFileSync(join(RADICE, f), 'utf8')));
  assert.deepEqual(lettori, []);
});

test('le liste dell’app sono identiche a prima: catalogo, «Aggiungi» (cascata) e ricerche', async () => {
  const { dati } = await datiReali();
  const c = catalogo(dati).oggetti.map((o) => `${o.rif}|${o.nome}`).sort();
  assert.deepEqual(c, PRIMA.voci);
  assert.equal(JSON.stringify(opzioniCascata(dati, {})), PRIMA.cascata);
  for (const [t, attesi] of PRIMA.cerca) assert.deepEqual(cercaNelCatalogo(dati, t, 50).map((x) => x.rif ?? x.nome), attesi, `ricerca «${t}»`);
  assert.equal(dati.equipaggiamento.file.accessori_indossabili, undefined);
  assert.equal(dati.equipaggiamento.file['accessori-indossabili'], undefined);
});
