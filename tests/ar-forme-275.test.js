import '../tools/guardia-subito.mjs'; // la guardia sulle cartelle vere, comunque si lanci il test
// Lotto 275, parte 1 — A.299–A.300 (mail di Davide del 29/11/2026): «Armatura naturale e attacchi seguono la forma scelta.»
// L'AR di ogni forma dei cinque licantropi è quella del Mostri 0.69, e l'AR di un nemico si legge da una funzione sola (arAttuale).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { installaDomFinto } from './dom-finto.js';
import { datiReali } from './helpers.js';
import { testoManuale } from '../tools/manuali.mjs';
import { configurazioniDi } from '../tools/importa-mostri.mjs';
import { validaNemico } from '../src/validate.js';
import { nuovoScontro, aggiungiNemici, cambiaConfigurazione } from '../src/scontro.js';
import { arAttuale, arPerForma } from '../src/forme-nemico.js';
import { collegamentoScontro } from '../src/round-scontro.js';

installaDomFinto();
const { cartaNemico } = await import('../src/ui/nemici.js');
const { dati } = await datiReali();
const QUANDO = new Date('2026-12-03T20:00:00Z');
const RADICE = fileURLToPath(new URL('..', import.meta.url));
const scheda = (id) => JSON.parse(readFileSync(join(RADICE, 'esempi/nemici/mostri', `${id}.json`), 'utf8'));

// La tabella: forma → AR totale (magica 0 in tutte). Umanoide, ibrida, animale.
const TABELLA = {
  'orso-mannaro': { titolo: 'Orso mannaro', forme: { umanoide: 0, ibrida: 2, orso: 2 } },
  'cinghiale-mannaro': { titolo: 'Cinghiale mannaro', forme: { umanoide: 0, ibrida: 2, cinghiale: 2 } },
  'ratto-mannaro': { titolo: 'Ratto mannaro', forme: { umanoide: 0, ibrida: 1, ratto: 1 } },
  'tigre-mannara': { titolo: 'Tigre mannara', forme: { umanoide: 0, ibrida: 1, tigre: 1 } },
  'lupo-mannaro': { titolo: 'Lupo mannaro', forme: { umanoide: 0, ibrida: 2, lupo: 2 } },
};

const MANUALE = testoManuale('mostri').split('\n').map((r) => r.trim()).filter(Boolean);
/** La riga «Armatura e Difese» della scheda del manuale. */
function arDelManuale(titolo) {
  const i = MANUALE.findLastIndex((r) => r === `# ${titolo}`);
  assert.ok(i >= 0, `la scheda «${titolo}» non c'è`);
  const k = MANUALE.indexOf('Armatura e Difese', i);
  return MANUALE[k + 1];
}

const scontroCon = (s) => { const t = aggiungiNemici(nuovoScontro({ id: 'sc', nome: 'Prova', pg: [], adesso: QUANDO }), s, 1, {}, QUANDO); return { s: t, id: t.partecipanti.find((x) => x.tipo === 'nemico').id }; };
const partecipante = (t, id) => t.partecipanti.find((x) => x.id === id);

test('l’AR di ogni forma dei cinque è quella della tabella, e la tabella è quella del manuale', () => {
  for (const [id, { titolo, forme }] of Object.entries(TABELLA)) {
    const m = /^AR (\d+) biologica in forma animale o ibrida; 0 umanoide; magica 0/.exec(arDelManuale(titolo));
    assert.ok(m, `${id}: la riga del manuale non è quella attesa: ${arDelManuale(titolo)}`);
    const animale = id.split('-')[0];
    assert.deepEqual(forme, { umanoide: 0, ibrida: +m[1], [animale]: +m[1] }, id);
    const s = scheda(id);
    assert.deepEqual(validaNemico(s, dati, id), [], id);
    assert.deepEqual(configurazioniDi(id).map((c) => c.ar), s.configurazioni.map((c) => c.ar), `${id}: importatore e dati`);
    let { s: t, id: pid } = scontroCon(s);
    assert.deepEqual(arAttuale(partecipante(t, pid)), { totale: 0, magica: 0 }, `${id}: entra da umanoide`);
    for (const [forma, ar] of [...Object.entries(forme), ['umanoide', 0]]) {
      t = cambiaConfigurazione(t, pid, forma, QUANDO);
      assert.deepEqual(arAttuale(partecipante(t, pid)), { totale: ar, magica: 0 }, `${id} / ${forma}`);
    }
    assert.deepEqual(arPerForma(s).map((g) => [g.ar.totale, g.forme.length]), [[0, 1], [forme.ibrida, 2]], id);
  }
});

test('la carta del nemico mostra l’AR della forma, e dice quale', () => {
  const ctx = { dati, ui: {} };
  for (const [id, { forme }] of Object.entries(TABELLA)) {
    let { s: t, id: pid } = scontroCon(scheda(id));
    for (const [forma, ar] of Object.entries(forme)) {
      t = cambiaConfigurazione(t, pid, forma, QUANDO);
      const carta = cartaNemico(ctx, partecipante(t, pid), { modifica: null, scontro: t });
      const testo = carta.textContent;
      const nome = scheda(id).configurazioni.find((c) => c.id === forma).nome;
      assert.ok(testo.includes(`AR ${ar} (forma ${nome})`), `${id} / ${forma}: ${/AR[^·]*·/.exec(testo)?.[0]}`);
    }
  }
});

test('una scheda salvata prima del lotto (forme senza AR) e una creatura senza forme tengono l’AR della scheda, senza errori', () => {
  const vecchia = scheda('lupo-mannaro');
  vecchia.configurazioni = vecchia.configurazioni.map(({ ar, ...c }) => c);
  const { s: t, id } = scontroCon(vecchia);
  assert.deepEqual(arAttuale(partecipante(t, id)), vecchia.ar);
  assert.equal(arPerForma(vecchia), null);
  const murena = scheda('ammantato');
  assert.deepEqual(arAttuale({ scheda: murena }), murena.ar);
});

test('«Attacca!» di un PG vede l’AR della forma attuale del nemico', () => {
  const orso = scontroCon(scheda('orso-mannaro'));
  const conPg = { ...orso.s, partecipanti: [...orso.s.partecipanti, { id: 'pg:x', tipo: 'pg', nome: 'X' }] };
  const arVista = (t) => collegamentoScontro(t, 'x').partecipanti.find((p) => p.id === orso.id).ar;
  assert.equal(arVista(conPg), 0);
  assert.equal(arVista(cambiaConfigurazione(conPg, orso.id, 'ibrida', QUANDO)), 2);
});

// ——— un posto solo ———————————————————————————————————————————————————————————————————————————————————————————————————————————
const LETTURA = /(?:\bscheda|\bnemico|(?<![\w.])n)\??\.ar\b/;
const AMMESSI = {
  'src/forme-nemico.js': 'la funzione unica',
  'src/crea-nemico.js': 'costruisce l’AR di un tipo nuovo dai moduli: scrive, non legge l’AR di un nemico in scontro',
};
const sorgenti = (d) => readdirSync(join(RADICE, d)).flatMap((f) => { const p = `${d}/${f}`; return statSync(join(RADICE, p)).isDirectory() ? sorgenti(p) : /\.js$/.test(f) ? [p] : []; });
const senzaCommenti = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((r) => r.replace(/(^|\s)\/\/.*$/, '')).join('\n');
// «Attacca!» dei PG legge `n.ar` dal riassunto di src/round-scontro.js, che è un numero già calcolato da arAttuale (provato sopra)
const RIASSUNTO = { 'src/ui/attacco-pg.js': 'n.ar !== null && n.ar !== undefined' };
const lettureFuoriPosto = (file, testo) => (AMMESSI[file] ? [] : senzaCommenti(testo).split('\n').filter((r) => LETTURA.test(r) && !(RIASSUNTO[file] && r.includes(RIASSUNTO[file]))).map((r) => `${file}: ${r.trim().slice(0, 120)}`));

test('nessuno legge l’AR di un nemico fuori dalla funzione unica', () => {
  assert.deepEqual(sorgenti('src').flatMap((f) => lettureFuoriPosto(f, readFileSync(join(RADICE, f), 'utf8'))), []);
});

test('MUTANTE — una lettura diretta rimessa nella carta, in «Colpito» o in «Attacca!» dei PG viene trovata', () => {
  for (const [file, riga] of [
    ['src/ui/nemici.js', "String(n.ar.totale)"],
    ['src/ui/tavolo.js', 'const bersaglio = { ar: p.scheda.ar };'],
    ['src/ui/attacco-pg.js', 'apriColpo(ctx, { ar: p.scheda?.ar })'],
    ['src/preparazione.js', '`AR ${v.nemico.ar.totale}`'],
    ['src/round-scontro.js', 'const x = { ar: p.scheda?.ar?.totale ?? null };'],
  ]) assert.equal(lettureFuoriPosto(file, `${readFileSync(join(RADICE, file), 'utf8')}\n${riga}\n`).length, 1, `${file}: ${riga}`);
});
