// Lotto 273, parte 4: i gruppi della barra della mappa non si restringono e la barra va a capo. Con «nowrap» e il primo
// gruppo che si restringeva, a 820 px il gruppo dello zoom copriva «Mutant». Il DOM dei test non impagina: si legge il CSS.
import '../tools/guardia-subito.mjs'; // la guardia sulle cartelle vere, comunque si lanci il test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../css/style.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const regole = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, sel, corpo]) => ({ sel: sel.trim(), corpo }));
const dichiarazioni = (re, nome) => regole.filter((r) => re.test(r.sel)).map((r) => new RegExp(`(?:^|;)\\s*${nome}\\s*:\\s*([^;]+)`).exec(r.corpo)?.[1].trim()).filter(Boolean);

test('la barra della mappa va a capo e nessun suo gruppo si schiaccia sotto gli altri', () => {
  assert.equal(dichiarazioni(/(^|,)\s*\.mappa-barra$/, 'flex-wrap').at(-1), 'wrap', 'l’ultima regola che vale manda a capo');
  assert.deepEqual(dichiarazioni(/\.mappa-barra > \.mappa-gruppo$/, 'flex'), ['none']);
  assert.deepEqual(dichiarazioni(/\.mappa-barra > \.mappa-gruppo\.gruppo-app$/, 'flex'), [], 'il primo gruppo non ha un’eccezione che lo restringe');
});
