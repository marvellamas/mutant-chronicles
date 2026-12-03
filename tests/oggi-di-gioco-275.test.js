import '../tools/guardia-subito.mjs'; // la guardia sulle cartelle vere, comunque si lanci il test
// Lotto 275, parte 3 — un solo «oggi di gioco»: «che giorno è» (src/calendario.js → oggiDiGioco) e il conto dei sette giorni
// (settimanaPassata) stanno in un posto solo, e i risultati sono quelli di prima. Solo pulizia: nessuna regola nuova.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { datiReali } from './helpers.js';
import { normalizzaCalendario, oggiDiGioco, momentoDiOggi, settimanaPassata, aggiungiGiorni } from '../src/calendario.js';
import { statoVincolo, COLORI_PIETRA } from '../src/pietre-di-luna.js';
import { usatiDi, usaUnaVolta } from '../src/usi-talenti.js';

const { dati } = await datiReali();
const RADICE = fileURLToPath(new URL('..', import.meta.url));

// Il calendario di Lucas nella forma dell'istantanea del 30/11 (inizio 14 marzo, oggi 7 aprile 504, mattina; le note sono 36)
const NOTE = Array.from({ length: 36 }, (_, i) => ({ id: `n${i}`, data: aggiungiGiorni('0504-03-14', i % 25), fascia: 'mattina', testo: `nota ${i}`, colore: null, ricordare: false, creato: null }));
const LUCAS = { attivo: true, inizio: '0504-03-14', oggi: { data: '0504-04-07', fascia: 'mattina' }, note: NOTE };

test('il calendario di Lucas esce identico: normalizzato, oggi e momento come prima', () => {
  assert.deepEqual(normalizzaCalendario(structuredClone(LUCAS), dati), LUCAS);
  assert.equal(oggiDiGioco(LUCAS), '0504-04-07');
  assert.equal(momentoDiOggi(LUCAS, dati), 'lun 7 apr 504, mattina');
});

test('a calendario vuoto o spento non c’è un oggi, e niente si ferma', () => {
  for (const c of [null, undefined, {}, { ...LUCAS, attivo: false }, { attivo: true }]) {
    assert.equal(oggiDiGioco(c), null);
    assert.equal(momentoDiOggi(c, dati), null);
  }
});

const pietra = (ultimoContatto) => ({ rif: 'artefatti:pietra-di-luna', pietra: { colore: COLORI_PIETRA[0], ultimoContatto } });
const usoSettimana = (usato, oggi) => { const v = { chiave: 'k', frequenza: 'settimana', quantita: 1 }; return usatiDi(usaUnaVolta({}, v, { data: usato }), v, { data: oggi }); };

test('sette giorni: Pietre e usi «a settimana» scadono lo stesso giorno, come prima', () => {
  // contatto o uso il 31/3, oggi 7/4: sono sette giorni
  assert.equal(statoVincolo(pietra('0504-03-31'), LUCAS).stato, 'verifica');
  assert.equal(statoVincolo(pietra('0504-04-01'), LUCAS).stato, 'in_corso');
  assert.equal(usoSettimana('0504-03-31', '0504-04-07'), 0);
  assert.equal(usoSettimana('0504-04-01', '0504-04-07'), 1);
  assert.equal(statoVincolo(pietra('0504-04-01'), null).stato, 'calendario_spento');
  assert.equal(statoVincolo(pietra(undefined), LUCAS).stato, 'senza_data');
});

test('una data che non si legge non lancia errori: l’uso si rinnova (com’era) e la Pietra non conta', () => {
  assert.equal(settimanaPassata('x', '0504-04-07'), true);
  assert.equal(usoSettimana('x', '0504-04-07'), 0);
  assert.equal(statoVincolo(pietra('0504-04-01'), { attivo: true, oggi: { data: 'x' } }).stato, 'calendario_spento');
});

// ——— un posto solo ———————————————————————————————————————————————————————————————————————————————————————————————————————————
const OGGI = /\boggi\??\.data\b/;
const GIORNI = /86400000/;
// chi disegna o confronta il proprio calendario non chiede «che giorno è» a una regola
const AMMESSI = { 'src/calendario.js': 'il posto solo', 'src/ui/calendario.js': 'la tab Calendario disegna il proprio calendario', 'src/confronto-personaggi.js': 'cerca la data più recente fra due versioni di un file' };
const sorgenti = (d) => readdirSync(join(RADICE, d)).flatMap((f) => { const p = `${d}/${f}`; return statSync(join(RADICE, p)).isDirectory() ? sorgenti(p) : /\.js$/.test(f) ? [p] : []; });
const senzaCommenti = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((r) => r.replace(/(^|\s)\/\/.*$/, '')).join('\n');
const fuoriPosto = (file, testo) => (AMMESSI[file] ? [] : senzaCommenti(testo).split('\n').filter((r) => OGGI.test(r) || GIORNI.test(r) || /momentoCalendario\(/.test(r)).map((r) => `${file}: ${r.trim().slice(0, 120)}`));

test('l’«oggi di gioco» e il conto dei sette giorni non si riscrivono fuori da src/calendario.js', () => {
  assert.deepEqual(sorgenti('src').flatMap((f) => fuoriPosto(f, readFileSync(join(RADICE, f), 'utf8'))), []);
});

test('MUTANTE — la lettura o il conto rimessi nei tre posti di prima vengono trovati', () => {
  for (const [file, riga] of [
    ['src/ui/tab.js', 'const data = c?.attivo && c.oggi?.data ? c.oggi.data : null;'],
    ['src/pietre-di-luna.js', 'const oggi = calendario.oggi.data;'],
    ['src/ui/app.js', 'const quando = momentoCalendario(stato.calendario, dati);'],
    ['src/usi-talenti.js', 'const g = (a, b) => (Date.parse(b) - Date.parse(a)) / 86400000;'],
  ]) assert.equal(fuoriPosto(file, `${readFileSync(join(RADICE, file), 'utf8')}\n${riga}\n`).length, 1, `${file}: ${riga}`);
});
