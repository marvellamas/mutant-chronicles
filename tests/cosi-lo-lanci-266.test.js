import '../tools/guardia-subito.mjs'; // la guardia sulle cartelle vere, comunque si lanci il test
// Lotto 266 — «Così lo lanci» nella finestra «Lancia» (richiesta di Marcello: con Piattaforma Levitante non capiva mai con che potenza
// lanciava, perché la riga della versione stava dietro «Altro ▾»). Due cose devono restare vere:
//   1. il riquadro c'è, a vista, e CAMBIA quando si cambia il livello (cinque incantesimi di famiglie diverse: carico, danno, durata,
//      area, e uno le cui colonne che cambiano sono parole e non numeri);
//   2. il riquadro dice gli STESSI numeri che il lancio applica: la durata che «Lancia» registra, i PM che spende, il danno che si tira.
//      Un numero calcolato in due posti è un numero che un giorno diverge.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contesto, resa, clic, dati, ESEMPI } from './scheda-aiuti.js';
import { calcolaLancio, cosiLoLanci, livelloVersione } from '../src/lancio.js';
import { durataLancio } from '../src/durate-incantesimi.js';

const ANSELMO = ESEMPI.find((f) => f.startsWith('Fratello-Anselmo'));
const inc = (nome) => dati.incantesimi.incantesimi.find((x) => x.nome === nome);

/** Il pannello «Lancia» di `nome` alla versione `livello` (anche oltre il massimo: il riquadro si legge lo stesso). */
function pannello(nome, livello, cambia = null) {
  const ctx = contesto(ANSELMO, { attiva: 'poteri' });
  ctx.ui.lancio = { nome, passo: 0 };
  ctx.sessione.lanci = { [nome]: { versione: livello } };
  // il PG d'esempio non conosce tutti gli incantesimi: la scheda li riceve come conosciuti, il pannello è lo stesso
  const conosciuti = ctx.tab.scheda.incantesimi.conosciuti ?? [];
  if (!conosciuti.some((x) => x.nome === nome)) ctx.tab.scheda.incantesimi.conosciuti = [...conosciuti, { nome }];
  cambia?.(ctx);
  const r = resa(ctx);
  const p = r.classe('lancio-pannello')[0];
  return { ctx, p, cosi: p?.querySelector('.cosi-lo-lanci') };
}
/** Le voci del riquadro come { colonna: valore } (il dd, senza la nota fra parentesi). */
function voci(cosi) {
  const out = {};
  for (const div of cosi.querySelector('.cosi-voci').children) {
    const [dt, dd] = div.children;
    out[dt.textContent] = dd.children.length ? dd.textContent.replace(/\s*\([^)]*\)\s*$/, '') : dd.textContent;
  }
  return out;
}

const CASI = [
  // nome, livello basso, livello alto, colonna che deve cambiare, perché
  ['Piattaforma Levitante', 6, 9, 'Carico max', 'il peso trasportabile (la richiesta di Marcello)'],
  ['Colpo Elementale', 1, 5, 'Danno per colpo', 'il danno, col bonus di SAG che il lancio tira'],
  ['Armatura di Forza', null, null, 'Durata', 'la durata che «Lancia» registra'],
  ['Esplosione Elementale', null, null, 'Raggio Q', 'l’area'],
  ['Catene di Forza', null, null, 'Stato', 'una colonna di parole (Rallentato → Immobilizzato): si cita, non si inventa un numero'],
];

test('«Così lo lanci» è a vista e cambia col livello: carico, danno, durata, area e una colonna di parole', () => {
  for (const [nome, basso0, alto0, colonna, perche] of CASI) {
    const livelli = inc(nome).versioni.map(livelloVersione);
    // il primo e l'ultimo livello in cui la colonna cambia davvero
    const valore = (l) => voci(pannello(nome, l).cosi)[colonna];
    const basso = basso0 ?? livelli[0];
    const alto = alto0 ?? livelli.find((l) => valore(l) !== valore(basso));
    const a = pannello(nome, basso);
    assert.ok(a.cosi, `${nome}: il riquadro «Così lo lanci» c’è`);
    assert.ok(!a.cosi.closest?.('details') || a.cosi.closest('details').open, `${nome}: è a vista, non dietro «Altro ▾»`);
    assert.match(a.cosi.textContent, new RegExp(`livello ${basso}`), `${nome}: dice il livello scelto`);
    assert.ok(alto, `${nome}: esiste un livello in cui ${colonna} cambia`);
    const b = pannello(nome, alto);
    assert.notEqual(voci(a.cosi)[colonna], voci(b.cosi)[colonna], `${nome}: ${perche} — al livello ${basso} e al ${alto} deve leggersi diverso`);
  }
});

test('Piattaforma Levitante: al livello 6 il riquadro dice 200 kg, 2×1 Q, gittata 6 Q; al 9 400 kg, 2×2 Q, 10 Q (la riga del manuale)', () => {
  const v6 = voci(pannello('Piattaforma Levitante', 6).cosi);
  const v9 = voci(pannello('Piattaforma Levitante', 9).cosi);
  assert.deepEqual([v6['Carico max'], v6.Dimensioni, v6.Gittata], ['200 kg', '2×1Q', '6Q']);
  assert.deepEqual([v9['Carico max'], v9.Dimensioni, v9.Gittata], ['400 kg', '2×2Q', '10 Q']);
  // una durata sola, quella della modalità che vale per questo lancio (non le due colonne della tabella)
  assert.equal(Object.keys(v6).filter((k) => /^Durata/.test(k)).length, 1, 'una durata sola');
});

test('una colonna di parole si cita com’è nella tabella del manuale: nessun numero inventato', () => {
  const C = inc('Catene di Forza');
  for (const riga of C.versioni) {
    const v = voci(pannello('Catene di Forza', livelloVersione(riga)).cosi);
    assert.equal(v.Stato, riga.Stato, `livello ${livelloVersione(riga)}: «${riga.Stato}» com’è nella scheda`);
  }
});

test('STESSI NUMERI DEL LANCIO: la durata è quella che «Lancia» registra, i PM quelli che spende, il danno quello che si tira', () => {
  let lanciati = 0;
  for (const nome of ['Piattaforma Levitante', 'Armatura di Forza', 'Colpo Elementale']) {
    for (const riga of inc(nome).versioni) {
      const livello = livelloVersione(riga);
      const { ctx, p, cosi } = pannello(nome, livello);
      const v = voci(cosi);
      const r = calcolaLancio({ scheda: ctx.tab.scheda, sessione: ctx.sessione }, inc(nome), { ...ctx.sessione.lanci[nome] }, dati);
      // il costo
      assert.match(cosi.textContent, new RegExp(`Costo${r.pm_costo} PM`), `${nome} ${livello}: il costo è r.pm_costo (${r.pm_costo})`);
      // il danno: la stessa riga che il risultato mette da tirare
      for (const x of r.danno?.voci ?? []) assert.equal(v[x.colonna], x.testo, `${nome} ${livello}: ${x.colonna}`);
      // la durata: quella che «Lancia» registra (la funzione è una: durataLancio)
      const d = durataLancio(inc(nome), r.livello, {});
      if (v.Durata !== undefined) assert.equal(v.Durata, d.testo, `${nome} ${livello}: la durata del riquadro è quella registrata`);
      // e il pulsante, premuto, registra proprio quella e spende proprio quei PM
      const lancia = p.tutti().find((x) => x.tagName === 'BUTTON' && /^Lancia( comunque)? \(/.test(x.textContent));
      if (r.impossibile) continue; // oltre il massimo il pulsante chiede conferma: quella strada la prova il lotto 241
      clic(lancia);
      const chiamata = ctx.chiamate.find((c) => c[0] === 'lancia');
      assert.ok(chiamata, `${nome} ${livello}: «Lancia» ha lanciato`);
      lanciati++;
      const [, fonte, registrazione] = chiamata;
      assert.equal((fonte.personali ?? 0) + (fonte.contenitore?.pm ?? 0), r.pm_costo, `${nome} ${livello}: spende i PM del riquadro`);
      if (registrazione && v.Durata !== undefined) assert.equal(registrazione.durata.testo, v.Durata, `${nome} ${livello}: registra la durata del riquadro`);
    }
  }
  assert.ok(lanciati >= 3, `il confronto col lancio vero è stato fatto (${lanciati} lanci): un controllo che salta tutto è verde per la ragione sbagliata`);
});

test('con la Concentrazione la durata del riquadro diventa quella a Concentrazione (Piattaforma Levitante 9: 5 minuti → 1 ora)', () => {
  const senza = voci(pannello('Piattaforma Levitante', 9).cosi).Durata;
  const con = voci(pannello('Piattaforma Levitante', 9, (ctx) => { ctx.ui.durataLancio = { nome: 'Piattaforma Levitante', modalita: null, concentrazione: true, se: null, ids: [], altri: '' }; }).cosi).Durata;
  assert.deepEqual([senza, con], ['5 minuti', '1 ora']);
});

test('il motore è puro e senza numeri suoi: cosiLoLanci legge solo la riga, r e la durata', () => {
  const P = inc('Piattaforma Levitante');
  const c = cosiLoLanci(P, { livello: 12, pm_costo: 12, azioni: { azioni_principali: 1 }, fonte_pm: { personali: 12 } }, durataLancio(P, 12, {}));
  assert.deepEqual(c.righe.map((x) => [x.colonna, x.valore]), [['Gittata', '15 Q'], ['Dimensioni', '2×2Q'], ['Carico max', '600 kg'], ['Bonus stabilità', '+1'], ['Durata', '10 minuti']]);
  assert.equal(c.pm, 12);
  // un incantesimo istantaneo dice comunque la durata
  const C = inc('Colpo Elementale');
  assert.ok(cosiLoLanci(C, { livello: 1 }, durataLancio(C, 1, {})).righe.some((x) => x.colonna === 'Durata' && x.valore === 'istantanea'));
});
