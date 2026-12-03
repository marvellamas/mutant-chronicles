// Lotto 273, parte 3: il nome che l'app propone a una scena nuova non è mai quello di un'altra scena; uno scritto a mano
// uguale si accetta con un avviso. Si passa dal pannello vero (src/ui/mappa/scene.js), con un server finto in memoria.
import '../tools/guardia-subito.mjs'; // la guardia sulle cartelle vere, comunque si lanci il test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installaDomFinto } from './dom-finto.js';
import { datiReali } from './helpers.js';
import { nomeLibero, nomeGiaUsato } from '../src/mappa/scena.js';

const { dati } = await datiReali();
const documento = installaDomFinto();
const salvate = [];
globalThis.fetch = async (url, opzioni = {}) => {
  const risposta = (corpo) => ({ ok: true, status: 200, json: async () => corpo });
  if (opzioni.method === 'PUT') { const s = JSON.parse(opzioni.body); salvate.push(s); return risposta(s); }
  if (url === 'api/scene') return risposta(salvate.map((s) => ({ id: s.id, nome: s.nome, colonne: 1, righe: 1, revisione: 0 })));
  return risposta([]);
};
const { pannelloScene, statoScene, NOME_NUOVA_SCENA } = await import('../src/ui/mappa/scene.js');

const tutti = (el) => el.tutti();
const bottone = (el, testo) => tutti(el).find((x) => x.tagName === 'BUTTON' && x.textContent === testo);
const clic = (b) => (b.onclick ?? ((e) => b.ascolti.click?.forEach((f) => f(e))))({ preventDefault() {}, stopPropagation() {} });
const aspetta = async (fn) => { for (let i = 0; i < 200; i += 1) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 5)); } throw new Error('non arriva'); };

/** Preme «Nuova scena di battaglia», legge il nome proposto, lo accetta (o scrive `nome`) e aspetta il salvataggio. */
async function creaDalPannello(nome = null) {
  const st = statoScene({ aperto: true });
  st.elenco = [];
  st.lettaAllApertura = true;
  const pannello = pannelloScene({ dati }, st, { ridisegna: () => {}, apri: () => {} });
  const prima = salvate.length;
  clic(bottone(pannello, NOME_NUOVA_SCENA));
  const finestra = await aspetta(() => documento.body.querySelectorAll('.finestrella').at(-1));
  const campo = tutti(finestra).find((x) => x.tagName === 'INPUT');
  const proposto = campo.value;
  if (nome !== null) campo.value = nome;
  clic(bottone(finestra, 'Crea'));
  await aspetta(() => salvate.length > prima);
  return { proposto, salvata: salvate.at(-1).nome };
}

test('due scene nuove di fila hanno nomi diversi', async () => {
  const a = await creaDalPannello();
  const b = await creaDalPannello();
  assert.equal(a.salvata, 'Nuova scena');
  assert.equal(b.salvata, 'Nuova scena 2');
  assert.notEqual(a.salvata, b.salvata);
});

test('un nome scritto a mano uguale a uno che c’è si accetta, con l’avviso; le scene salvate non cambiano nome', async () => {
  const prima = salvate.map((s) => s.nome);
  const c = await creaDalPannello('nuova scena');
  assert.equal(c.salvata, 'nuova scena', 'non blocca e non cambia quello che è stato scritto');
  assert.match(documento.body.textContent, /C’è già una scena che si chiama «nuova scena»/);
  assert.deepEqual(salvate.slice(0, prima.length).map((s) => s.nome), prima);
});

test('nomeLibero: salta i numeri già presi, ignora maiuscole e spazi, non supera 120 caratteri', () => {
  assert.equal(nomeLibero('Cripta', []), 'Cripta');
  assert.equal(nomeLibero('Cripta', ['cripta ', 'Cripta 2']), 'Cripta 3');
  assert.ok(nomeGiaUsato(' CRIPTA', ['Cripta']));
  const lungo = 'x'.repeat(200);
  assert.ok(nomeLibero(lungo, [lungo.slice(0, 120)]).length <= 120);
});

test('anche le altre strade che propongono un nome (copia, bozza, scontro) passano da nomeLibero', () => {
  const sorgente = (f) => readFileSync(new URL(`../src/ui/${f}`, import.meta.url), 'utf8');
  assert.match(sorgente('mappa/scene.js'), /nomeLibero\(`\$\{v\.nome\} \(copia\)`/);
  assert.match(sorgente('preparazione.js'), /valore: nomeLibero\(b\.nome/);
  assert.match(sorgente('tavolo.js'), /nomeLibero\(sc\.nome/);
});

// lotto 274: «Nuova scena…» di Campagna sono gli usi per scena; il pulsante delle mappe ha un nome suo, scritto una volta.
test('il pulsante delle mappe di battaglia si chiama «Nuova scena di battaglia», e il nome è scritto in un posto solo', () => {
  assert.equal(NOME_NUOVA_SCENA, 'Nuova scena di battaglia');
  const st = statoScene({ aperto: true });
  st.elenco = [];
  st.lettaAllApertura = true;
  const pannello = pannelloScene({}, st, { ridisegna: () => {}, apri: () => {} });
  assert.ok(bottone(pannello, NOME_NUOVA_SCENA), 'il pulsante');
  assert.equal(bottone(pannello, 'Nuova scena'), undefined, 'non più il nome vecchio');
  assert.ok(pannello.textContent.includes('Nessuna scena: «Nuova scena di battaglia» ne crea una.'));
  const codice = readFileSync(new URL('../src/ui/mappa/scene.js', import.meta.url), 'utf8');
  assert.equal(codice.split(`'${NOME_NUOVA_SCENA}'`).length - 1, 1, 'una sola stringa, non copie');
  for (const vecchio of ['«Nuova scena»', "}, 'Nuova scena')", "), 'Nuova scena')"]) assert.ok(!codice.includes(vecchio), vecchio);
});
