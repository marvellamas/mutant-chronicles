// Lotto 280 (E&L di Davide del 05/12/2026, Armamenti 0.95 §7.8): Colt Hammershot ed Equalizer.
import '../tools/guardia-subito.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogo } from '../src/equipaggiamento.js';
import { testoManuale } from '../tools/manuali.mjs';
import { profiliArmi } from '../tools/importa-armi.mjs';
import { piano, quadro } from '../tools/lotti/lotto_206_armi.mjs';
import { datiReali } from './helpers.js';

const { dati } = await datiReali();
const cat = catalogo(dati);
const arma = (id) => cat.perRif.get(`armi_distanza_corporative:${id}`);
const profilo = (a) => [a.danno.una_mano, a.modificatore_va, a.munizioni.capacita, a.modalita.join(' ')];

test('Colt Hammershot: danno 1d6+3, VA 0, 4 colpi, S e TR', () => {
  assert.deepEqual(profilo(arma('colt-hammershot')), ['1d6+3', 0, 4, 'S TR']);
});

test('Equalizer: danno 1d6+2, VA +1, 4 colpi, S e TR', () => {
  assert.deepEqual(profilo(arma('equalizer')), ['1d6+2', 1, 4, 'S TR']);
});

test('la nota della Colt dice quattro colpi, non sei', () => {
  const n = arma('colt-hammershot').note_manuale;
  assert.match(n, /tamburo fisso da quattro colpi/);
  assert.doesNotMatch(n, /\bsei\b|fino a 6/);
});

test('dalla 0.92 alla 0.95 nei profili d’arma del manuale cambiano solo quei due valori, e il catalogo coincide', () => {
  const prima = profiliArmi(readFileSync(new URL('../docs/manuali-txt/archivio/armamenti-0.92.md', import.meta.url), 'utf8'));
  const dopo = profiliArmi(testoManuale('armamenti'));
  const mappa = (x) => new Map(x instanceof Map ? x : Object.entries(x));
  const A = mappa(prima);
  const B = mappa(dopo);
  assert.ok(A.size > 300, `profili letti: ${A.size}`);
  assert.equal(B.size, A.size);
  const cambi = [];
  for (const [k, v] of A) {
    const w = B.get(k);
    assert.ok(w, `sparito: ${k}`);
    for (const c of new Set([...Object.keys(v.letti), ...Object.keys(w.letti)])) {
      if (JSON.stringify(v.letti[c]) !== JSON.stringify(w.letti[c])) cambi.push(`${w.nome ?? k}|${c}`.toLowerCase());
    }
  }
  assert.equal(cambi.length, 2, cambi.join('; '));
  assert.ok(cambi.some((x) => /hammershot.*modificatore_va/.test(x)), cambi.join('; '));
  assert.ok(cambi.some((x) => /equalizer.*danno/.test(x)), cambi.join('; '));
  const q = quadro(piano());
  assert.equal(q.differenze, 0, 'il catalogo e il manuale corrente coincidono');
});
