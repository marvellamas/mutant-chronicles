import '../tools/guardia-subito.mjs'; // la guardia sulle cartelle vere, comunque si lanci il test
// Lotto 275, parte 2 — le tre forme dello Sciacallo mannaro (mail di Davide del 29/11: morso da animale, pugnale da umanoide, entrambi da
// ibrido; Mostri 0.69: tre forme, Terra 8/16/24 in tutte, 1 × 1 Q). AR 1 in tutte e tre, **provvisorio** finché la A.320 è aperta.
// Il cambio di forma costa 1 AzP e 1 PM, ma l'app non scala niente (A.321 aperta).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installaDomFinto } from './dom-finto.js';
import { datiReali } from './helpers.js';
import { testoManuale } from '../tools/manuali.mjs';
import { configurazioniDi } from '../tools/importa-mostri.mjs';
import { validaNemico } from '../src/validate.js';
import { nuovoScontro, aggiungiNemici, cambiaConfigurazione, configurazioneAttuale, attacchiAttuali } from '../src/scontro.js';
import { arAttuale } from '../src/forme-nemico.js';

installaDomFinto();
const { cartaNemico } = await import('../src/ui/nemici.js');
const { dati } = await datiReali();
const QUANDO = new Date('2026-12-03T20:00:00Z');
const scheda = () => JSON.parse(readFileSync(new URL('../esempi/nemici/mostri/sciacallo-mannaro.json', import.meta.url), 'utf8'));
const ATTACCHI = { umanoide: ['Pugnale'], ibrida: ['Morso', 'Pugnale'], sciacallo: ['Morso'] };
const MANUALE = testoManuale('mostri').split('\n').map((r) => r.trim()).filter(Boolean);
const riga = (nome) => MANUALE[MANUALE.indexOf(nome, MANUALE.lastIndexOf('# Sciacallo mannaro')) + 1];

const scontroNuovo = () => { const s = aggiungiNemici(nuovoScontro({ id: 'sc', nome: 'Prova', pg: [], adesso: QUANDO }), scheda(), 1, {}, QUANDO); return { s, id: s.partecipanti.find((x) => x.tipo === 'nemico').id }; };
const di = (s, id) => s.partecipanti.find((x) => x.id === id);

test('le tre forme esistono, con gli attacchi della mail, movimento e spazio del manuale e AR 1 provvisorio', () => {
  const s = scheda();
  assert.deepEqual(validaNemico(s, dati, 'sciacallo-mannaro'), []);
  assert.deepEqual(s.configurazioni, configurazioniDi('sciacallo-mannaro'), 'importatore e dati dicono lo stesso');
  assert.equal(s.spazio, '1 Q');
  assert.deepEqual(s.configurazioni.map((c) => c.id), ['umanoide', 'ibrida', 'sciacallo']);
  assert.match(riga('Movimento e spazio'), /^Terra 8 \/ 16 \/ 24 Q; umanoide e ibrido 1 × 1 Q, sciacallo 1 Q condivisibile/);
  assert.match(riga('Armatura e Difese'), /^AR 1 biologica; magica 0 /, 'il manuale non distingue le forme (A.320)');
  for (const c of s.configurazioni) {
    assert.deepEqual([c.spazio, c.movimento, c.attacchi], ['1 Q', { passo: 8, corsa: 16, scatto: 24 }, ATTACCHI[c.id]], c.id);
    assert.deepEqual(c.ar, { totale: 1, magica: 0, provvisoria: 'A.320' }, c.id);
  }
});

test('nello scontro entra da umanoide col solo pugnale; la carta dice che l’AR è provvisorio, in ogni forma', () => {
  let { s, id } = scontroNuovo();
  assert.equal(configurazioneAttuale(di(s, id)).id, 'umanoide');
  for (const forma of ['umanoide', 'ibrida', 'sciacallo']) {
    s = cambiaConfigurazione(s, id, forma, QUANDO);
    assert.deepEqual(attacchiAttuali(di(s, id)).map((a) => a.nome), ATTACCHI[forma], forma);
    assert.equal(arAttuale(di(s, id)).totale, 1);
    const nome = configurazioneAttuale(di(s, id)).nome;
    assert.ok(cartaNemico({ dati, ui: {} }, di(s, id), { modifica: null, scontro: s }).textContent.includes(`AR 1 (forma ${nome} · provvisoria, A.320)`), forma);
  }
});

const senzaForma = (p) => { const { configurazione, ...resto } = p; return resto; };
test('il cambio di forma non modifica i PM, né nient’altro del partecipante', () => {
  const { s: s0, id } = scontroNuovo();
  const prima = { ...di(s0, id), pm: { attuali: 7, massimo: 12 } };
  let s = { ...s0, partecipanti: s0.partecipanti.map((x) => (x.id === id ? prima : x)) };
  for (const forma of ['ibrida', 'sciacallo', 'umanoide', 'ibrida']) {
    s = cambiaConfigurazione(s, id, forma, QUANDO);
    assert.deepEqual(di(s, id).pm, { attuali: 7, massimo: 12 }, forma);
    assert.deepEqual(senzaForma(di(s, id)), senzaForma(prima), forma);
  }
});
