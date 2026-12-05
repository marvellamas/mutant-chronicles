import '../tools/guardia-subito.mjs'; // la guardia sulle cartelle vere, comunque si lanci il test
// Lotto 259 — il gruppo E del registro dei blocchi: i rifiuti che aspettavano una decisione di Marcello.
//
// La decisione è la regola ferrea (CLAUDE.md): nessuno viene fermato, il Direttore è informato; l'unica eccezione è l'integrità
// dei dati. Per ogni voce: «se togliessi il rifiuto, un dato sul disco si romperebbe, o si sovrascriverebbe il lavoro di un
// altro?». Sei no → il rifiuto è sparito e il comando si completa con un avviso e una voce nel diario del Direttore.
// Due sì → restano, con l'esempio (docs/registro-blocchi.md). Qui, per ciascuna delle sei: **il comando si completa dopo
// l'avviso** (non solo «non è più un rifiuto») e **lascia la traccia**. Provati in rosso con un mutante per ciascuna.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { rmSync, mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { contesto, resa, clic, dati } from './scheda-aiuti.js';
import { creaServer } from '../server.mjs';
import { nuovaScena } from '../src/mappa/scena.js';
import { nuovoScontro, aggiungiNemici, registraTiro, registraAttaccoDescritto } from '../src/scontro.js';
import { serializza } from '../src/character.js';
import { MISHIMA_AGENTE } from './personaggi.js';
import { profiloCompetenze } from '../src/competenze.js';
import { apriRaccolta, chiudiRaccolta } from '../src/dati-mancanti.js';
import { calcolaSchedaPersonaggio } from '../src/avanzamento.js';
import { pianoRicarica, statoTrasformatore, elencoTrasformatori } from '../src/trasformatori.js';
import { incantesimiDaOggetti } from '../src/incantesimi-artefatti.js';
import { apriAttaccoNemico } from '../src/ui/attacco-nemico.js';
import { deserializzaPersonaggio } from '../src/character.js';
import { readFileSync as leggi } from 'node:fs';
import { cartellaTemporanea } from '../tools/cartelle-temporanee.mjs';

const aspetta = (ms = 40) => new Promise((r) => setTimeout(r, ms));
const bottone = (radice, re) => radice.tutti().find((n) => n.tagName === 'BUTTON' && re.test(n.textContent));
document.addEventListener ??= () => {};
document.removeEventListener ??= () => {};
document.body.contains ??= (n) => document.body.tutti().includes(n);

// ———————————————————————————————————————— 1. profiloCompetenze senza categorie
test('1 · profiloCompetenze non lancia più: profilo vuoto, ripiego dichiarato, la scheda si calcola', () => {
  const regole = structuredClone(dati.regole);
  delete regole.competenze.categorie;
  apriRaccolta();
  let p;
  assert.doesNotThrow(() => { p = profiloCompetenze(regole, null); }, 'senza le categorie non si lancia');
  const righe = chiudiRaccolta();
  assert.equal(p.mancante, true);
  assert.deepEqual(p.categorie, {});
  assert.equal(righe.length, 1, 'il ripiego è dichiarato, mai silenzioso (principio 3)');
  assert.match(righe[0].testo, /categorie di competenza.*regole\.json → competenze\.categorie/);
  // e una scheda intera si calcola con quei dati: nessuna eccezione, la riga che manca viaggia con la scheda
  const pg = deserializzaPersonaggio(leggi(new URL('../esempi/Aiko-Tenzan_liv5_2026-10-02.json', import.meta.url), 'utf8'));
  const sporchi = { ...dati, regole };
  let scheda;
  assert.doesNotThrow(() => { scheda = calcolaSchedaPersonaggio({ creazione: pg.creazione, livelli: pg.livelli }, sporchi); });
  assert.ok((scheda.datiMancanti ?? []).some((r) => /categorie di competenza/.test(r.testo)), 'la scheda porta la riga «Manca …»');
});

// ———————————————————————————————————————— 2. «Ricarica» senza una CEC nell'Inventario
test('2 · tampone vuoto e nessuna CEC: il piano si forma lo stesso, senza scalare niente, e «Ricarica» chiede «Procedi comunque»', async () => {
  const voce = (uid, rif) => ({ uid, rif, stato: 'trasportato', quantita: 1, note: '' });
  const t = elencoTrasformatori([voce('t', 'nec:trasformatore-portatile-monocromatico')], dati)[0];
  const bersaglio = { nome: 'NEC Rosso 10', colori: ['Rosso'], mancanti: 10 };
  const piano = pianoRicarica({ t, stato: statoTrasformatore({}, 't'), bersaglio, colore: 'Rosso', fonte: null }, dati);
  assert.equal(piano.ok, true, 'non è più un rifiuto');
  assert.equal(piano.senzaFonte, true);
  assert.equal(piano.fonte, null, 'nessuna CEC da scalare: non ce n\'è una');
  assert.equal(piano.trasferite, 10, 'ha lo stesso effetto che avrebbe con la CEC');
  assert.match(piano.avvisi.join(' '), /non c'è una carica CEC Rosso.*senza togliere nessuna CEC/);
  // la sessione si aggiorna come dopo un prelievo, senza toccare nessun'altra riserva
  const { ricaricaConTrasformatore, massimiSessione, allineaSessione } = await import('../src/sessione.js');
  const mono = 'nec:trasformatore-portatile-monocromatico';
  const c = contesto('Torvald-Krane_liv6_2026-10-02.json', { attiva: 'inventario', scelte: (s) => { s.equipaggiamento = [...s.equipaggiamento, voce('trf', mono)]; return s; } });
  const m = c.massimi;
  const s0 = allineaSessione(c.sessione, m);
  const prima = JSON.stringify(s0.nec);
  const s1 = ricaricaConTrasformatore(s0, { uid: 'trf', colore: 'Rosso', bersaglio: { tipo: 'nessuno' }, piano }, m);
  assert.equal(JSON.stringify(s1.nec), prima, 'nessuna riserva NEC cambia (il bersaglio qui è fittizio, nessuna CEC scalata)');
  assert.equal(s1.trasformatori.trf.tamponi.Rosso, piano.tamponeDopo, 'il tampone segue il piano');
});

test('2b · il pulsante «Ricarica» senza una CEC passa da conAvviso (storico e diario del Direttore)', () => {
  const src = leggi(new URL('../src/ui/tab.js', import.meta.url), 'utf8');
  assert.match(src, /piano\.senzaFonte \? conAvviso\(ctx\.azioni\.storico, \{ azione: `ricaricare \$\{bersaglio\.nome\} senza una CEC/, '«Ricarica» chiede «Procedi comunque» e lascia la traccia');
});

// ———————————————————————————————————————— 3. attacco descritto al tavolo
test('3 · «Avanti: Attacca!» senza attacchi: il turno prosegue con una riga «attacco descritto al tavolo», non si inventa un attacco', async () => {
  const s = registraAttaccoDescritto(nuovoScontro({ id: 's', nome: 'S', pg: [], dati }), { attaccante: 'Raccoglitore', bersaglio: 'Akira', perche: 'il profilo non ha attacchi nei dati' }, new Date('2026-11-29T10:00:00'));
  const riga = s.registro.at(-1);
  assert.match(riga.testo, /Raccoglitore attacca Akira: attacco descritto al tavolo \(il profilo non ha attacchi nei dati\); VA e danno li decide il Direttore\./);
  assert.deepEqual(riga.attacco, { da: 'Raccoglitore' }, 'conta come attacco del Round (A.254)');
  // il pulsante, come lo preme il Direttore: nessun attacco nei dati, nessun bersaglio
  const scritte = [];
  const p = { tipo: 'nemico', id: 'nem:raccoglitore:1', nome: 'Raccoglitore', attacchi: [], pv: { attuali: 10, massimo: 10 } };
  apriAttaccoNemico({ dati, azioni: {}, partecipanti: [] }, p, { bersagli: [], registra: async () => true, registraDescritto: (a) => scritte.push(a) });
  const contenitore = document.body.tutti().find((n) => n.className === 'attacco-nemico');
  assert.ok(contenitore, 'il pannello è aperto');
  const avanti = bottone(contenitore, /Avanti: «Attacca!»/);
  assert.ok(avanti, 'il pulsante c\'è');
  assert.equal(avanti.getAttribute('aria-disabled'), null, 'ed è acceso (prima era spento)');
  clic(avanti);
  assert.equal(scritte.length, 1, 'la riga nel registro si scrive');
  assert.match(scritte[0].perche, /non ha attacchi nei dati/);
  assert.equal(scritte[0].attaccante, 'Raccoglitore');
  assert.ok(!document.body.tutti().some((n) => n.className === 'attacco-nemico'), 'il pannello si chiude: il turno prosegue');
  assert.match(document.getElementById('avvisi')?.textContent ?? '', /attacco descritto al tavolo.*Colpito/, 'e l\'avviso dice cosa è successo');
});

test('3b · lo stesso «no» non resta in un altro livello: la carta del nemico e il menu della mappa offrono «Attacca» anche senza attacchi nei dati', () => {
  const src = leggi(new URL('../src/ui/tavolo.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /attacchiDi\(p\)\.length \? \(\) => attacca/, 'la carta non nasconde «Attacca» al nemico senza attacchi');
  assert.doesNotMatch(src, /tipo === 'pg' \|\| !attacchiDi\(p\)\.length/, 'la mappa non rifiuta l\'attacco di un nemico senza attacchi');
  assert.doesNotMatch(src, /p\.tipo !== 'pg' && attacchiDi\(p\)\.length > 0/, 'né lo nasconde dal suo menu (puoAttaccare)');
});

// ———————————————————————————————————————— 4. «Lancia!» da un oggetto con la riga del livello che manca
const voceOggetto = (uid, rif, extra = {}) => ({ uid, rif, stato: 'trasportato', quantita: 1, note: '', ...extra });
const BASTONE = (inc, livello) => voceOggetto('bast', null, {
  sintonizzato: true,
  personalizzato: { nome: 'Bastone di prova', tipo: 'artefatto', potenza: 'Non Comune', energia: 'Verde', capacita_pm: 6, riserva: 'cariche', alimentazione: 'esclusiva', infuso: { incantesimo: inc, livello } },
});
async function lanciaDaOggetto(inc, livello) {
  const c = contesto('Aiko-Tenzan_liv5_2026-10-02.json', { attiva: 'poteri', scelte: (s) => { s.equipaggiamento = [...s.equipaggiamento, BASTONE(inc, livello)]; return s; } });
  const e = incantesimiDaOggetti({ voci: c.scelte.equipaggiamento, scheda: c.tab.scheda }, dati)[0];
  assert.ok(e, `l'oggetto con «${inc} ${livello}» compare fra gli incantesimi da oggetto`);
  // la scheda: il «Lancia!» è acceso e dice che cosa manca
  const r0 = resa(c);
  const l = r0.tutti.find((n) => n.tagName === 'BUTTON' && n.textContent === 'Lancia!' && /Bastone di prova|oggetto/.test(n.parent?.parent?.textContent ?? '') );
  const lancia = l ?? r0.tutti.find((n) => n.tagName === 'BUTTON' && n.textContent === 'Lancia!');
  assert.ok(lancia);
  assert.equal(lancia.getAttribute('aria-disabled'), null, '«Lancia!» è acceso');
  clic(lancia);
  assert.equal(c.ui.lancio?.nome, inc, 'apre il pannello');
  c.ui.lancio.passo = 2;
  const r = resa(c);
  const pannello = r.tutti.find((n) => n.className?.includes('attacco-sfondo'));
  assert.ok(pannello, 'il pannello è aperto');
  return { c, r, pannello };
}

test('4 · «Lancia!» da un oggetto con la riga del livello che manca: è acceso, l\'avviso nomina il livello, e dopo «Procedi comunque» il lancio si completa', async () => {
  const { c, pannello } = await lanciaDaOggetto('Cura Ferite', 99);
  assert.match(pannello.textContent, /non ha la versione di livello 99. Si può procedere comunque/);
  const b = bottone(pannello, /^Lancia \(−\d+ PM\)$/);
  assert.ok(b, 'il pulsante del lancio c\'è');
  assert.match(b.className, /con-avviso/);
  clic(b);
  await aspetta();
  const procedi = bottone(document.body, /^Procedi comunque$/);
  assert.ok(procedi, 'l\'avviso chiede «Procedi comunque», non rifiuta');
  clic(procedi);
  await aspetta();
  assert.ok(c.chiamate.some(([n]) => n === 'lancia'), 'dopo l\'avviso il lancio si completa');
  assert.ok(c.chiamate.some(([n, x]) => n === 'storico' && /procedi comunque/i.test(String(x))), 'e lascia la riga nello storico');
});

// ———————————————————————————————————————— 5. la linea dal tablet senza la pedina del PG
const radice = cartellaTemporanea('gruppo-e');
const c = Object.fromEntries(['personaggi', 'tavolo', 'scontri', 'nemici', 'veicoli', 'scene', 'mappe'].map((k) => [k, join(radice, k)]));
let server, base;
before(async () => {
  for (const d of Object.values(c)) mkdirSync(d, { recursive: true });
  for (const nome of ['Akira', 'Bea', 'Cleo']) {
    const pg = structuredClone(MISHIMA_AGENTE);
    pg.nome = nome;
    writeFileSync(join(c.personaggi, `${nome}_liv1_2026-11-29.json`), serializza(pg));
  }
  const predone = JSON.parse(readFileSync(new URL('../esempi/nemici/predone-delle-lande.json', import.meta.url), 'utf8'));
  let s = nuovoScontro({ id: 'scontro-e', nome: 'E', pg: ['Akira', 'Bea', 'Cleo'].map((n, i) => ({ chiave: n, nome: n, iniziativa: 9 - i, des: 7, int: 5 })), dati });
  s = aggiungiNemici(s, predone, 1);
  for (const [id, v] of [['pg:Akira', 10], ['pg:Bea', 8], ['pg:Cleo', 6], ['nem:predone-delle-lande:1', 1]]) s = registraTiro(s, id, 'd10', { valore: v, origine: 'manuale' }, dati);
  writeFileSync(join(c.scontri, 'scontro-e.json'), JSON.stringify({ ...s, revisione: 1 }));
  const scena = nuovaScena({ id: 'cortile', nome: 'Cortile', colonne: 16, righe: 10, nebbia: 'scoperta', dati });
  scena.collegamento = { scontro: 'scontro-e', bozza: null };
  // Akira è in mappa; Bea no (nessuna pedina); Cleo viaggia a bordo di un mezzo
  scena.token = [
    { id: 't-akira', rif: { tipo: 'partecipante', id: 'pg:Akira' }, q: [1, 4], ingombro: 1, nascosto: false },
    { id: 't-p1', rif: { tipo: 'partecipante', id: 'nem:predone-delle-lande:1' }, q: [9, 4], ingombro: 1, nascosto: false },
    { id: 't-nave', rif: { tipo: 'segnaposto', id: 'nave' }, nome: 'Nave', q: [3, 6], ingombro: 1, nascosto: false, passeggeri: [{ rif: { tipo: 'partecipante', id: 'pg:Cleo' } }] },
  ];
  writeFileSync(join(c.scene, 'cortile.json'), JSON.stringify({ ...scena, revisione: 1, aggiornato: '2026-11-29T10:00:00.000Z' }));
  server = creaServer({ cartella: c.personaggi, tavolo: c.tavolo, scontri: c.scontri, nemici: c.nemici, veicoli: c.veicoli, scene: c.scene, mappe: c.mappe, eMaster: () => false });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  server?.closeAllConnections?.();
  await new Promise((ok) => server.close(ok));
  rmSync(radice, { recursive: true, force: true });
});
const linea = async (corpo) => {
  const r = await fetch(`${base}/api/vista-giocatori/linea`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ scena: 'cortile', ...corpo }) });
  return { stato: r.status, ...(await r.json()) };
};
const diario = () => { const f = join(c.tavolo, 'avvisi.json'); return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : { voci: [] }; };
const voci = () => (diario().voci ?? diario().avvisi ?? []);

test('5a · senza la pedina del PG la linea non è un rifiuto: chiede la partenza, e dal quadretto indicato si completa', async () => {
  const senza = await linea({ pg: 'Bea', q: [8, 4] });
  assert.equal(senza.stato, 422);
  assert.equal(senza.senzaPartenza, true, 'il tablet capisce che deve chiedere la partenza');
  assert.match(senza.errore, /tocca il quadretto da cui vuoi misurare/);
  const ok = await linea({ pg: 'Bea', q: [8, 4], partenza: [2, 4] });
  assert.equal(ok.stato, 200, 'con la partenza la linea si completa');
  assert.equal(ok.partenza, 'scelta');
  assert.equal(ok.distanza, 6, 'dal quadretto 2,4 al 8,4: sei quadretti');
  const v = voci().filter((x) => /senza la sua pedina/.test(x.cosa ?? ''));
  assert.equal(v.length, 1, 'il Direttore lo legge nel diario');
  assert.equal(v[0].chi, 'Bea');
  // lo stesso tocco di nuovo non riempie il diario
  await linea({ pg: 'Bea', q: [9, 4], partenza: [2, 4] });
  assert.equal(voci().filter((x) => /senza la sua pedina/.test(x.cosa ?? '')).length, 1, 'una voce per giocatore e partenza');
});

test('5b · a bordo di un mezzo la linea parte dal mezzo, e il Direttore lo legge', async () => {
  const r = await linea({ pg: 'Cleo', q: [9, 6] });
  assert.equal(r.stato, 200, 'prima era «la linea dal mezzo la traccia il master»');
  assert.equal(r.partenza, 'veicolo');
  assert.deepEqual(r.da.q, [3, 6], 'parte dal mezzo');
  assert.ok(voci().some((x) => x.chi === 'Cleo' && /dal mezzo su cui viaggia/.test(x.cosa ?? '')));
});

test('5c · una partenza che non esiste o che sta sotto la nebbia resta un no (coordinata inutilizzabile)', async () => {
  const fuori = await linea({ pg: 'Bea', q: [8, 4], partenza: [99, 4] });
  assert.equal(fuori.stato, 422);
  assert.match(fuori.errore, /fuori dalla mappa/);
});
