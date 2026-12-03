import '../tools/guardia-subito.mjs'; // la guardia sulle cartelle vere, comunque si lanci il test
// Lotto 268 — la griglia delle dodici categorie dell'Inventario (E&L del 30/11/2026, «Inventario dell'app: categorie per
// utilizzo»). I sette sono le copie dei file attuali dell'istantanea del 30/11/2026 (tests/fixtures/inventario-268/; gli
// originali restano in sola lettura). Cinque cose devono restare vere:
//   1. nessun oggetto dei sette sparisce: ognuno sta in una categoria o nella rete «Altro»;
//   2. i numeri sui pulsanti tornano: la somma delle voci per categoria è il totale più i doppioni dichiarati;
//   3. un oggetto in due categorie (un'arma mistica) è un esemplare solo, in tutte e due le viste;
//   4. peso, crediti e carico dei sette sono quelli di prima della griglia (fotografati col codice di prima);
//   5. le dodici etichette sono nell'ordine della specifica.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { contesto, resa, clic, dati } from './scheda-aiuti.js';
import { deserializzaPersonaggio, normalizza } from '../src/character.js';
import { catalogo, risolvi } from '../src/equipaggiamento.js';
import { grigliaInventario, categorieDi, categorieInventario, doveSta } from '../src/inventario-categorie.js';
import { preparaTab } from '../src/stampa.js';
import { massimiSessione, allineaSessione } from '../src/sessione.js';

const DIR = new URL('./fixtures/inventario-268/', import.meta.url);
const FILE = readdirSync(DIR).filter((f) => f.endsWith('.json') && !f.startsWith('_'));
const PRIMA = JSON.parse(readFileSync(new URL('_prima-della-griglia.json', DIR), 'utf8'));
const cat = catalogo(dati);
const personaggio = (f) => {
  const p = deserializzaPersonaggio(readFileSync(new URL(f, DIR), 'utf8'));
  return { p, creazione: normalizza(p.creazione, dati).scelte };
};
const risolte = (f) => personaggio(f).creazione.equipaggiamento.map((v) => risolvi(v, cat));

// La specifica di Davide, scritta qui apposta: è il senso del test (se cambia nei dati senza che cambi qui, è rosso).
const SPECIFICA = ['Armi', 'Protezioni', 'Rinforzi', 'Munizioni', 'Sanitari', 'Sopravvivenza', 'Viveri e Vestiario', 'Lavoro', 'Comunicazioni e Sensori', 'Artefatti', 'Contenitori', 'Valori e Documenti'];

test('sette personaggi, letti dalle copie del 30/11', () => assert.equal(FILE.length, 7));

test('1. NESSUN OGGETTO SPARISCE: ognuno dei sette sta in una categoria o in «Altro»', () => {
  for (const f of FILE) {
    const lista = risolte(f);
    const g = grigliaInventario(lista, dati);
    for (const r of lista) {
      const dove = g.categorie.filter((c) => c.voci.includes(r)).length + (g.altro.includes(r) ? 1 : 0);
      assert.ok(dove >= 1, `${f}: «${r.nome}» non compare in nessuna categoria`);
    }
    // e la rete «Altro» contiene solo oggetti dichiarati «da decidere» (nessun oggetto finisce lì per sbaglio)
    const decidere = new Set(dati.regole.inventario.da_decidere.map((d) => d.rif));
    for (const r of g.altro) assert.ok(decidere.has(r.def?.rif ?? null), `${f}: «${r.nome}» è in «Altro» senza essere fra i «da decidere»`);
  }
});

test('2. I NUMERI TORNANO: somma delle voci per categoria + «Altro» = totale + doppioni', () => {
  let doppie = 0;
  for (const f of FILE) {
    const g = grigliaInventario(risolte(f), dati);
    const somma = g.categorie.reduce((s, c) => s + c.voci.length, 0) + g.altro.length;
    assert.equal(somma, g.totale + g.doppie, `${f}: ${somma} contro ${g.totale} + ${g.doppie}`);
    doppie += g.doppie;
  }
  assert.equal(doppie, 2, 'oggi i doppioni dei sette sono due: la CyberArma Verde di Dimitri e i Guanti di Lucas');
});

test('3. UN OGGETTO IN DUE CATEGORIE È UN ESEMPLARE SOLO: stessa voce in Armi e in Artefatti, e nella pagina lo stesso uid', () => {
  const f = FILE.find((x) => x.startsWith('Dimitri'));
  const { creazione } = personaggio(f);
  const lista = creazione.equipaggiamento.map((v) => risolvi(v, cat));
  const g = grigliaInventario(lista, dati);
  const armi = g.categorie.find((c) => c.id === 'armi').voci;
  const artefatti = g.categorie.find((c) => c.id === 'artefatti').voci;
  const cyber = armi.find((r) => /CyberArma/.test(r.nome));
  assert.ok(cyber, 'la CyberArma è in Armi');
  assert.ok(artefatti.includes(cyber), 'ed è lo stesso oggetto in Artefatti, non una copia');
  assert.equal(creazione.equipaggiamento.filter((v) => v.uid === cyber.uid).length, 1, 'un record solo nel file');
  assert.deepEqual(categorieDi(cyber, dati), ['armi', 'artefatti']);
  // nella pagina: aperta Armi e aperta Artefatti, la carta è la stessa voce (stesso uid), e un cambio da una vista si vede nell'altra
  const ctx = contesto(new URL(f, DIR).href, { attiva: 'inventario' });
  const uidIn = (categoria) => {
    ctx.ui.inventario = { cerca: '', categoria };
    return resa(ctx).classe('categoria-aperta')[0].querySelectorAll('.voce-equip').map((n) => n.textContent).filter((x) => /CyberArma/.test(x));
  };
  const daArmi = uidIn('armi');
  const daArtefatti = uidIn('artefatti');
  assert.equal(daArmi.length, 1);
  assert.equal(daArtefatti.length, 1);
  assert.equal(daArmi[0], daArtefatti[0], 'la stessa carta, con gli stessi valori, nelle due viste');
});

test('4. PESO, CREDITI E CARICO DEI SETTE SONO QUELLI DI PRIMA DELLA GRIGLIA', () => {
  for (const f of FILE) {
    const { p, creazione } = personaggio(f);
    const riposo = preparaTab({ creazione, livelli: p.livelli }, dati);
    const sessione = allineaSessione(p.sessione, massimiSessione(riposo.scheda, creazione, dati));
    const tab = preparaTab({ creazione, livelli: p.livelli }, dati, { sessione });
    assert.deepEqual({ carico: tab.scheda.carico, crediti: sessione.crediti ?? null, voci: creazione.equipaggiamento.length }, PRIMA[f], f);
    // e rendere la tab Inventario non li tocca
    const ctx = contesto(new URL(f, DIR).href, { attiva: 'inventario' });
    const prima = JSON.stringify(ctx.tab.scheda.carico);
    resa(ctx);
    assert.equal(JSON.stringify(ctx.tab.scheda.carico), prima);
  }
});

test('5. LE DODICI ETICHETTE SONO NELL’ORDINE DELLA SPECIFICA, nei dati e sulla pagina (4 × 3, le vuote attenuate e toccabili)', () => {
  assert.deepEqual(categorieInventario(dati).map((c) => c.etichetta), SPECIFICA);
  assert.deepEqual(dati.regole.inventario.griglia, { colonne: 4, righe: 3 });
  const f = FILE.find((x) => x.startsWith('BOTHA'));
  const ctx = contesto(new URL(f, DIR).href, { attiva: 'inventario' });
  const r = resa(ctx);
  const bottoni = r.classe('griglia-categorie')[0].querySelectorAll('.cat-btn');
  const nomi = bottoni.map((b) => b.querySelectorAll('.cat-nome')[0].textContent);
  assert.deepEqual(nomi, SPECIFICA);
  const g = grigliaInventario(risolte(f), dati);
  for (const [i, c] of g.categorie.entries()) {
    assert.equal(bottoni[i].querySelectorAll('.cat-numero')[0].textContent, String(c.voci.length), `${c.etichetta}: il numero sul pulsante`);
    assert.equal(bottoni[i].className.includes('vuota'), c.voci.length === 0, `${c.etichetta}: attenuata solo se vuota`);
  }
  // la griglia ha sempre dodici caselle (4 × 3); la rete «Altro» sta accanto alla ricerca e c'è solo se qualcosa non ha una categoria
  assert.equal(bottoni.length, 12);
  assert.equal(r.classe('barra-inventario')[0].querySelectorAll('.rete').length, g.altro.length ? 1 : 0);
  // una vuota si tocca e dice che è vuota
  const vuota = bottoni.find((b) => b.className.includes('vuota'));
  clic(vuota);
  assert.match(resa(ctx).classe('categoria-aperta')[0].textContent, /Nessuna voce in «/);
});

test('la ricerca dice dove sta ogni oggetto: le etichette delle sue categorie, o «Altro»', () => {
  const lista = risolte(FILE.find((x) => x.startsWith('Dimitri')));
  assert.equal(doveSta(lista.find((r) => /CyberArma/.test(r.nome)), dati), 'Armi · Artefatti');
  assert.equal(doveSta(lista.find((r) => r.nome === 'Zaino da viaggio'), dati), 'Contenitori');
  assert.equal(doveSta(lista.find((r) => r.nome === 'Accendino'), dati), 'Altro');
});

// Lotto 269: al tablet i pulsanti delle categorie erano bassi (20,8 px) e sei giocatori su sette faticavano a toccarli.
// Il doppio (41,6 px) è sotto i 44 px di un bersaglio da dito, quindi vale 44 (2,75rem) come altezza minima — anche per
// «Altro» — con 8 px fra un pulsante e l'altro. Il DOM dei test non impagina, quindi il controllo legge il foglio di stile:
// ogni regola che tocca .cat-btn, anche dentro una media query, non può portarlo sotto i 44 px.
const ALTEZZA_MIN_PX = 44;
const GAP_MIN_PX = 8;
const px = (v) => { const m = String(v).trim().match(/^([\d.]+)(px|rem)$/); return m ? Number(m[1]) * (m[2] === 'rem' ? 16 : 1) : null; };
const regoleCss = (testo) => [...testo.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .map(([, sel, corpo]) => ({ sel: sel.trim(), decl: Object.fromEntries(corpo.split(';').map((d) => d.split(':')).filter((d) => d.length >= 2).map(([k, ...v]) => [k.trim(), v.join(':').trim()])) }));

test('lotto 269: i pulsanti delle categorie e «Altro» sono alti almeno 44 px, con 8 px fra l’uno e l’altro', () => {
  const regole = regoleCss(readFileSync(new URL('../css/style.css', import.meta.url), 'utf8'));
  const di = (sel) => regole.find((r) => r.sel === sel);
  assert.ok(px(di('.griglia-categorie .cat-btn')?.decl['min-height']) >= ALTEZZA_MIN_PX, 'i dodici pulsanti: min-height ≥ 44 px');
  assert.ok(px(di('.cat-btn.rete')?.decl['min-height']) >= ALTEZZA_MIN_PX, '«Altro»: min-height ≥ 44 px');
  assert.ok(px(di('.griglia-categorie')?.decl.gap) >= GAP_MIN_PX, 'spazio fra i pulsanti ≥ 8 px');
  for (const r of regole.filter((x) => /\.cat-btn/.test(x.sel))) {
    for (const k of ['height', 'max-height', 'min-height']) {
      const v = r.decl[k];
      if (v == null) continue;
      assert.ok(px(v) != null && px(v) >= ALTEZZA_MIN_PX, `«${r.sel}» porta ${k}: ${v}, sotto i 44 px`);
    }
  }
});

// Lotto 270: nei 44 px del 269 il testo ha più spazio, e lo usa. Etichetta 0,9rem (14,4 px): a 820 px, con un numero a due
// cifre, già a 0,95rem «Sopravvivenza» e «Comunicazioni e Sensori» non entrano più (misurato nel browser, il DOM dei test
// non impagina). Il numero, che si legge a colpo d'occhio, 1,25rem. Il carattere di questi pulsanti sta in un posto solo.
test('lotto 270: il carattere dei pulsanti delle categorie è 0,9rem (numero 1,25rem), scritto in un posto solo', () => {
  const regole = regoleCss(readFileSync(new URL('../css/style.css', import.meta.url), 'utf8'));
  const conCarattere = regole.filter((r) => /\.cat-(btn|nome|numero)/.test(r.sel) && r.decl['font-size'] != null);
  assert.deepEqual(conCarattere.map((r) => r.sel).sort(), ['.cat-btn', '.cat-btn .cat-numero'], 'il carattere dei pulsanti delle categorie sta solo in .cat-btn e nel suo numero');
  const di = (sel) => px(conCarattere.find((r) => r.sel === sel).decl['font-size']);
  assert.equal(di('.cat-btn'), 0.9 * 16, 'etichetta 0,9rem: più grande taglia le etichette lunghe con due cifre, più piccola spreca lo spazio');
  assert.ok(di('.cat-btn .cat-numero') >= 1.25 * 16, 'il numero almeno 1,25rem');
});

// Lotto 273: le categorie vuote sono più pallide (opacità), ma si devono leggere: almeno 3:1 sul fondo, nei due temi.
// Il contrasto si calcola dai colori e dall’opacità scritti nel foglio di stile (il pulsante ha il fondo della pagina).
const luminanza = (rgb) => { const [r, g, b] = rgb.map((v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrasto = (a, b) => { const [x, y] = [luminanza(a), luminanza(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const rgbDi = (esa) => [1, 3, 5].map((i) => parseInt(esa.slice(i, i + 2), 16));

test('lotto 273: il contrasto delle categorie vuote è almeno 3:1, in tema chiaro e scuro', () => {
  const css = readFileSync(new URL('../css/style.css', import.meta.url), 'utf8');
  const opacita = regoleCss(css).filter((r) => /\.cat-btn\.vuota/.test(r.sel) && r.decl.opacity != null);
  assert.equal(opacita.length, 1, 'l’opacità delle vuote sta scritta in un posto solo');
  const a = Number(opacita[0].decl.opacity);
  assert.ok(a < 1, 'le vuote restano più pallide delle piene');
  const colori = (nome) => [...css.matchAll(new RegExp(nome + ':\\s*(#[0-9a-fA-F]{6})', 'g'))].map((m) => rgbDi(m[1]));
  const [testi, fondi] = [colori('--testo'), colori('--sfondo')];
  for (const [i, tema] of ['chiaro', 'scuro'].entries()) {
    const mescolato = testi[i].map((v, k) => v * a + fondi[i][k] * (1 - a));
    const c = contrasto(mescolato, fondi[i]);
    assert.ok(c >= 3, 'tema ' + tema + ': ' + c.toFixed(2) + ':1, sotto 3:1');
  }
});
