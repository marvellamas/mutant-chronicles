import '../tools/guardia-subito.mjs'; // la guardia sulle cartelle vere, comunque si lanci il test
// Lotto 264 — la guida rapida del Direttore (docs/quickstart-master.md).
//
// Davide non saprebbe accorgersi di un pulsante che la guida nomina e lo schermo non ha: per questo ogni nome fra «…» nella guida
// deve comparire nel codice dell'interfaccia (src/), dove i nomi dei pulsanti sono scritti. Le sole eccezioni sono i testi che
// l'app compone al momento (un numero di Round, il nome di un mostro, una misura): stanno qui sotto, uno per uno, col motivo.
// Provato in rosso: un nome rinominato nella guida, o tolto dal codice, fa fallire il test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const RADICE = new URL('../', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const GUIDA = join(RADICE, 'docs', 'quickstart-master.md');

/** Testo composto al momento: si legge sullo schermo, ma nel codice non c'è come stringa intera. */
const COMPOSTI = {
  'Round 1': 'il numero del Round lo scrive l\'app',
  'Scontro in corso': 'compare come «Scontro in corso: nome · Round N …» (parte fissa del titolo)',
  'Aarakocra 1': 'nome di un mostro del Bestiario, con il suo numero',
  'Scelto:': 'parte fissa di «Scelto: nome»',
  'Colpito:': 'parte fissa di «Colpito: nome»',
  'Sessione salvata: zip': 'parte fissa della riga con la dimensione dello zip',
  'Comincia la scena 2': 'il numero della scena lo scrive l\'app',
  'Nuova scena': 'il nome della scena nuova lo scrive l\'app',
  '4 Q · nessuna Copertura': 'esempio di misura: la scrive l\'app',
  'Non c\'è posto per:': 'parte fissa del messaggio, segue il nome del pezzo',
  'Tira 1d10': 'il dado lo scrive l app (Tira piu tipo di dado)',
  'Mappa semplice:': 'segue sì o no, secondo lo stato della scena',
  'Libero (Maiusc)': 'composto dal nome del movimento e dal tasto',
  'Area di movimento nascosta (M per mostrarla)': 'composto dal tasto',
  'Scontro terminato': 'stato della scena, composto',
};

function sorgenti() {
  const out = [];
  const giro = (d) => {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) giro(p);
      else if (/\.(js|html)$/.test(f)) out.push(readFileSync(p, 'utf8'));
    }
  };
  giro(join(RADICE, 'src'));
  out.push(readFileSync(join(RADICE, 'index.html'), 'utf8'));
  return out.join('\n').replace(/’/g, '\'');
}

const pulisci = (s) => s.replace(/’/g, '\'').replace(/\s+/g, ' ').trim();
const SENZA_PUNTINI = (s) => pulisci(s).replace(/\s*…\s*$/, '').replace(/\s*…\s*/g, ' ').trim();

/** I nomi fra «…» della guida (non annidati). */
export function nomiCitati(testo) {
  return [...testo.matchAll(/«([^«»]+)»/g)].map((m) => pulisci(m[1]));
}

/** I nomi della guida che né il codice né l'elenco dei testi composti spiegano. */
export function mancanti(testo, codice) {
  const out = [];
  for (const nome of new Set(nomiCitati(testo))) {
    if (Object.keys(COMPOSTI).some((c) => pulisci(c) === nome || nome.startsWith(pulisci(c)))) continue;
    const parti = nome.split(/\s*…\s*/).map((x) => x.trim()).filter(Boolean);
    const ok = parti.every((p) => codice.includes(SENZA_PUNTINI(p)) || codice.includes(p));
    if (!ok) out.push(nome);
  }
  return out;
}

const guida = readFileSync(GUIDA, 'utf8');
const codice = sorgenti();

test('ogni nome fra «…» nella guida compare nel codice dell\'interfaccia (o è un testo composto dichiarato)', () => {
  assert.ok(nomiCitati(guida).length >= 60, 'la guida cita i suoi pulsanti: ne leggo almeno sessanta');
  assert.deepEqual(mancanti(guida, codice), [], 'nomi nella guida che lo schermo non ha');
});

test('il nome nidificato dell\'attacco e i tasti dichiarati esistono (Avanti: «Attacca!» →, M, Z, L)', () => {
  assert.ok(guida.includes('Avanti: «Attacca!» →'));
  assert.ok(codice.includes('Avanti: «Attacca!» →'), 'il pulsante dell\'attacco ha proprio questa scritta');
  for (const tasto of ['M', 'Z', 'L']) assert.match(codice, new RegExp(`\\(tasto ${tasto}\\)|\\(${tasto}\\)|\\[${tasto}\\]|'${tasto.toLowerCase()}'`), `il tasto ${tasto} è dichiarato nell'interfaccia`);
});

test('la guida è corta e le immagini ci sono: 5 immagini, tabella sotto le trenta righe, sotto le 1.400 parole', () => {
  const parole = guida.split(/\s+/).filter(Boolean).length;
  assert.ok(parole <= 1400, `${parole} parole`);
  const righe = guida.split('\n').filter((r) => r.startsWith('| ') && !r.startsWith('| ---')).length - 1;
  assert.ok(righe <= 30, `${righe} righe di tabella`);
  const img = [...guida.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)].map((m) => m[1]);
  assert.equal(img.length, 5, 'una immagine per base: scontro, mappa, mostro, pedina, giocatore in ritardo');
  for (const i of img) assert.ok(existsSync(join(RADICE, 'docs', i)), `immagine mancante: ${i}`);
});

test('niente parole del codice nella guida (token, istantanea, record, id)', () => {
  // «Senza token» è il titolo di un elenco com'è scritto sullo schermo: l'unica occorrenza ammessa
  const senza = guida.replace(/«Senza token»/g, '');
  for (const parola of ['token', 'istantanea', 'record', 'json', 'backend']) assert.doesNotMatch(senza.toLowerCase(), new RegExp(`\\b${parola}\\b`), `parola del codice: ${parola}`);
});

test('mutante: un nome rinominato nella guida, o tolto dal codice, il controllo lo vede', () => {
  const rinominato = guida.replace('«Nuovo scontro al volo»', '«Crea lo scontro»');
  assert.deepEqual(mancanti(rinominato, codice), ['Crea lo scontro']);
  const toltoDalCodice = codice.replaceAll('Tira con l\'app per tutti', 'x');
  assert.ok(mancanti(guida, toltoDalCodice).includes('Tira con l\'app per tutti'), 'un pulsante tolto dall\'app esce come mancante');
  const inventato = guida + '\nPremi «Pulsante che non esiste».';
  assert.deepEqual(mancanti(inventato, codice), ['Pulsante che non esiste']);
});
