// Accessori indossabili (lotto 289): i 51 profili del §2.4.2 del Manuale dell'Equipaggiamento (edizione 0.53, letta
// dal testo salvato) — 20 oggetti di uso comune, 4 amuleti, 27 anelli (3 comuni e 24 delle Abilità o di potere).
// Strumento di estrazione: sta in tools/, l'app non lo legge e il file che scrive NON è elencato in
// data/equipaggiamento/index.json, quindi nessuna lista dell'interfaccia lo carica («dati caricati, non contati»).
// Non inventa: un dato che la scheda non dà resta assente (null). Il peso è «completo», i prezzi sono in crediti.
//   node tools/importa-accessori.mjs            (stampa i 51 profili e dice cosa manca)
//   node tools/importa-accessori.mjs --scrivi   (scrive data/equipaggiamento/accessori-indossabili.json)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { fermaSeSconosciuti } from './argomenti.mjs';
import { testoEdizione } from './manuali.mjs';

const RADICE = fileURLToPath(new URL('..', import.meta.url));
export const FILE = join(RADICE, 'data', 'equipaggiamento', 'accessori-indossabili.json');
export const EDIZIONE = '0.53';
export const PARAGRAFO = '§2.4.2';

// Dove si indossa ogni gruppo, dal primo paragrafo del §2.4.2 («una fascia sulla testa, un accessorio agli occhi, un paio
// di auricolari, una maschera sul viso, una collana, un pendente o un amuleto al collo, un braccialetto per polso e due
// anelli in tutto»). Il Respiratore autonomo occupa «insieme viso e occhi» (stesso paragrafo).
const POSIZIONE = {
  Occhiali: 'occhi', Maschere: 'viso', Auricolari: 'orecchie', Braccialetti: 'polso', Fasce: 'testa',
  'Pendenti e collane': 'collo', Amuleti: 'collo', Anelli: 'dita',
};
const TAGLIE = { piccola: 'Piccola', piccolo: 'Piccola', media: 'Media', medio: 'Media', grande: 'Grande' };
const QUALITA = { C: 'Comune', N: 'Non comune', R: 'Rara' };
const COLORI = { Rosso: 'Rosso', Blu: 'Blu', Verde: 'Verde' };

const num = (s) => Number(String(s).replace(/\./g, '').replace(',', '.'));
const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Le righe del §2.4.2 da «Lettura delle schede» a «2.5 Oggetti quotidiani». */
export function righeAccessori(testo) {
  const r = testo.replace(/\r/g, '').split('\n');
  const i0 = r.findIndex((x) => x.startsWith('2.4.2 Accessori indossabili'));
  const s = r.findIndex((x, i) => i > i0 && x.startsWith('Lettura delle schede'));
  const f = r.findIndex((x, i) => i > s && /^2\.5 Oggetti quotidiani/.test(x));
  if (i0 < 0 || s < 0 || f < 0) throw new Error('§2.4.2: non trovo «Accessori indossabili», «Lettura delle schede» o «2.5 Oggetti quotidiani»');
  return { regole: r.slice(i0 + 1, s).filter((x) => x.trim()), lettura: r[s + 1], schede: r.slice(s + 2, f).filter((x) => x.trim()) };
}

/** Interpreta l'intestazione di una scheda: «Nome · 50 cr · 0,1 kg · C/C · 2 PI [· 2 ING medio] [· NEC Verde 1] [· cristallo Rosso · creazione 1000 cr — effetto]». */
export function leggiIntestazione(riga) {
  const [testa, effettoInline] = riga.split(' — ');
  const p = testa.split(' · ').map((x) => x.trim());
  const o = { nome: p[0], costo_cr: null, peso_kg: null, qualita: null, reperibilita: null, pi: null, ing: null, taglia: null, nec: null, cristallo: null, costo_creazione_cr: null, effetto_inline: effettoInline?.trim() ?? null, non_letti: [] };
  for (const x of p.slice(1)) {
    let m;
    if ((m = /^([\d.]+) cr$/.exec(x))) o.costo_cr = num(m[1]);
    else if ((m = /^([\d.,]+) kg$/.exec(x))) o.peso_kg = num(m[1]);
    else if ((m = /^([CNR])\/([CNR])$/.exec(x))) { o.qualita = QUALITA[m[1]]; o.reperibilita = QUALITA[m[2]]; }
    else if ((m = /^(\d+) PI$/.exec(x))) o.pi = Number(m[1]);
    else if ((m = /^(\d+) ING (piccola|piccolo|media|medio|grande)$/.exec(x))) { o.ing = Number(m[1]); o.taglia = TAGLIE[m[2]]; }
    else if ((m = /^NEC (Rosso|Blu|Verde) (\d+)$/.exec(x))) o.nec = { colore: m[1], capacita: Number(m[2]) };
    else if ((m = /^cristallo (Rosso|Blu|Verde)$/.exec(x))) o.cristallo = COLORI[m[1]];
    else if ((m = /^creazione ([\d.]+) cr$/.exec(x))) o.costo_creazione_cr = num(m[1]);
    else o.non_letti.push(x);
  }
  return o;
}

/** Un'intestazione di scheda ha il peso e il prezzo («… · 0,1 kg ·»); un titolo di gruppo no. */
const eScheda = (riga) => / · [\d.,]+ kg(?: · |$)/.test(riga) || / · [\d.,]+ cr · [\d.,]+ kg/.test(riga);

/** Legge i profili. Ritorna { profili, gruppi, regole, lettura, avvisi }. */
export function leggiAccessori(testo = testoEdizione('equipaggiamento', EDIZIONE)) {
  const { regole, lettura, schede } = righeAccessori(testo);
  const profili = []; const gruppi = []; const avvisi = [];
  let gruppo = null; let corrente = null;
  for (const riga of schede) {
    if (eScheda(riga)) {
      const o = leggiIntestazione(riga);
      o.gruppo = gruppo;
      profili.push(o); corrente = o;
      if (o.non_letti.length) avvisi.push(`${o.nome}: campi non letti dall'intestazione: ${o.non_letti.join(' | ')}`);
    } else if (!riga.includes(' · ') && riga.length < 40) { gruppo = riga.trim(); gruppi.push(gruppo); corrente = null; }
    else if (/^(Amuleti|Anelli) · [\d.]+ cr$/.test(riga)) { gruppi.push(riga); corrente = null; } // titolo di un gruppo di prezzo (sotto Amuleti/Anelli)
    else if (corrente && corrente.effetto_inline == null && corrente.descrizione == null) corrente.descrizione = riga.trim();
    else avvisi.push(`riga non assegnata: ${riga.slice(0, 80)}`);
  }
  for (const p of profili) {
    if (p.effetto_inline != null) { p.effetto = p.effetto_inline; }
    else p.effetto = p.descrizione ?? null;
    delete p.effetto_inline; delete p.descrizione;
  }
  return { profili, gruppi, regole, lettura, avvisi };
}

/** Il bonus strutturato dove il testo lo dice in forma semplice («+1 VA Atletica», «+1 a tutte le PS Tempra»); altrimenti null (resta il testo). */
export function bonusDi(effetto) {
  let m;
  if (!effetto) return null;
  if ((m = /^\+(\d+) VA ([A-Za-zÀ-ÿ' ]+?)\.?$/.exec(effetto))) return { tipo: 'VA', valore: Number(m[1]), su: m[2].trim() };
  if ((m = /^\+(\d+) a tutte le PS ([A-Za-zÀ-ÿ]+)(, compresa la Concentrazione)?\.$/.exec(effetto))) return { tipo: 'PS', valore: Number(m[1]), su: m[2], nota: m[3] ? 'compresa la Concentrazione' : null };
  return null;
}

/** Il tipo che il manuale dice del profilo: amuleto, anello delle Abilità (24), anello comune (3) o accessorio. */
function tipoDi(p) {
  if (p.gruppo === 'Amuleti') return 'amuleto';
  if (/^Anell/.test(p.gruppo ?? '') || p.gruppo?.startsWith('Anelli')) return p.cristallo ? 'anello_abilita' : 'anello_comune';
  return 'accessorio';
}

/** Costruisce il file. Gruppo di prezzo di amuleti e anelli: i titoli «Anelli · 4500 cr» non sono gruppi di posizione. */
export function costruisci(testo) {
  const l = leggiAccessori(testo);
  let gruppoPos = null; let gruppoPrezzo = null;
  const oggetti = [];
  // Ricostruisce il gruppo di posizione scorrendo di nuovo le righe: «Anelli · 4500 cr» sta dentro «Anelli».
  const { schede } = righeAccessori(testo);
  const mappaGruppo = new Map();
  for (const riga of schede) {
    if (eScheda(riga)) { const n = riga.split(' · ')[0].split(' — ')[0]; mappaGruppo.set(n, { gruppoPos, gruppoPrezzo }); }
    else if (/^(Amuleti|Anelli) · [\d.]+ cr$/.test(riga)) { gruppoPos = riga.split(' · ')[0]; gruppoPrezzo = num(/([\d.]+) cr/.exec(riga)[1]); }
    else if (!riga.includes(' · ') && riga.length < 40) { gruppoPos = riga.trim(); gruppoPrezzo = null; }
  }
  for (const p of l.profili) {
    const g = mappaGruppo.get(p.nome);
    const gruppo = g.gruppoPos;
    const tipo = gruppo === 'Amuleti' ? 'amuleto' : gruppo === 'Anelli' ? (p.cristallo ? 'anello_abilita' : 'anello_comune') : 'accessorio';
    const ingEsplicito = p.ing != null;
    oggetti.push({
      id: slug(p.nome),
      nome: p.nome,
      tipo,
      gruppo,
      posizione: p.nome === 'Respiratore autonomo' ? ['viso', 'occhi'] : [POSIZIONE[gruppo]],
      costo_cr: p.costo_cr,
      peso_kg: p.peso_kg,
      qualita: p.qualita,
      reperibilita: p.reperibilita,
      pi: p.pi,
      ps_integrita: p.qualita === 'Comune' ? 10 : p.qualita === 'Non comune' ? 12 : null,
      ing: ingEsplicito ? p.ing : 1,
      taglia: ingEsplicito ? p.taglia : 'Piccola',
      ing_fonte: ingEsplicito ? 'scheda' : 'predefinito («Salvo eccezioni, taglia piccola e 1 ING», Lettura delle schede)',
      nec: p.nec,
      cristallo: p.cristallo,
      costo_creazione_cr: p.costo_creazione_cr,
      prezzo_gruppo_cr: g.gruppoPrezzo,
      effetto: p.effetto,
      bonus: bonusDi(p.effetto),
      fonte: { manuale: 'Equipaggiamento', edizione: EDIZIONE, paragrafo: PARAGRAFO },
    });
  }
  return { ...l, oggetti };
}

/** Controlli che il manuale permette: 51 profili, 24 + 4, vendita = 3 × creazione, gli stessi nomi non due volte. */
export function controlli(oggetti) {
  const e = [];
  const conta = (t) => oggetti.filter((o) => o.tipo === t).length;
  if (oggetti.length !== 51) e.push(`i profili sono ${oggetti.length}, non 51`);
  if (conta('anello_abilita') !== 24) e.push(`gli anelli con un cristallo sono ${conta('anello_abilita')}, non 24`);
  if (conta('amuleto') !== 4) e.push(`gli amuleti sono ${conta('amuleto')}, non 4`);
  if (new Set(oggetti.map((o) => o.id)).size !== oggetti.length) e.push('nomi doppi');
  for (const o of oggetti) {
    if (o.costo_creazione_cr != null && o.costo_cr !== o.costo_creazione_cr * 3) e.push(`${o.nome}: prezzo ${o.costo_cr} ≠ 3 × creazione ${o.costo_creazione_cr}`);
    if (o.prezzo_gruppo_cr != null && o.prezzo_gruppo_cr !== o.costo_cr) e.push(`${o.nome}: prezzo ${o.costo_cr} ≠ titolo del gruppo ${o.prezzo_gruppo_cr}`);
  }
  return e;
}

const CAMPI_DA_DICHIARARE = ['costo_cr', 'peso_kg', 'qualita', 'reperibilita', 'pi', 'effetto'];

export function riepilogo(f) {
  const righe = [];
  const per = {};
  for (const o of f.oggetti) (per[o.tipo] ??= []).push(o);
  righe.push(`Profili letti: ${f.oggetti.length} (${Object.entries(per).map(([t, a]) => `${t}: ${a.length}`).join(', ')})`);
  righe.push('');
  for (const o of f.oggetti) righe.push(`${o.tipo.padEnd(14)} ${o.nome.padEnd(34)} ${String(o.costo_cr ?? '—').padStart(5)} cr  ${String(o.peso_kg ?? '—').padStart(5)} kg  ${o.qualita?.[0] ?? '—'}/${o.reperibilita?.[0] ?? '—'}  ${o.pi ?? '—'} PI  ${o.ing} ING ${o.taglia}${o.nec ? `  NEC ${o.nec.colore} ${o.nec.capacita}` : ''}${o.cristallo ? `  cristallo ${o.cristallo}` : ''}`);
  righe.push('');
  const mancano = [];
  for (const o of f.oggetti) for (const c of CAMPI_DA_DICHIARARE) if (o[c] == null) mancano.push(`${o.nome}: ${c}`);
  righe.push(mancano.length ? `Campi che la scheda non dà (restano null): ${mancano.length}\n  ${mancano.join('\n  ')}` : 'Nessun campo mancante fra i sei principali.');
  const err = controlli(f.oggetti);
  righe.push(err.length ? `DISCORDANZE:\n  ${err.join('\n  ')}` : 'Controlli del manuale: 51 profili, 24 anelli, 4 amuleti, vendita = 3 × creazione: tutto torna.');
  if (f.avvisi.length) righe.push(`Avvisi di lettura:\n  ${f.avvisi.join('\n  ')}`);
  return righe.join('\n');
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  fermaSeSconosciuti(process.argv.slice(2), ['scrivi'], 'tools/importa-accessori.mjs');
  const f = costruisci(testoEdizione('equipaggiamento', EDIZIONE));
  console.log(riepilogo(f));
  if (process.argv.includes('--scrivi')) {
    const dati = {
      versione_manuale: `Equipaggiamento ${EDIZIONE} ${PARAGRAFO}`,
      riscontri: 'Riletti il 23/12/2026 sugli stessi paragrafi e coincidenti: Magia 1.21 §26.9 (le 28 carte di amuleti e anelli), Giocatore 0.74 (Dotazione corporativa e accessori, §2.16.1) e Armamenti 0.100 §7.21.1 (compatibilità).',
      fonte: 'Lotto 289: i 51 accessori indossabili approvati il 15/12/2026 (E&L). Generato da tools/importa-accessori.mjs dal testo salvato dell\'Equipaggiamento 0.53.',
      _nota: 'DATI CARICATI, NON MOSTRATI. Questo file NON è elencato in data/equipaggiamento/index.json: nessuna lista dell\'app (Inventario, «Aggiungi», catalogo, negozio, stampa) lo legge e nessun calcolo lo usa. Un campo null è un dato che la scheda non dà, non zero. «ing_fonte» dice se l\'ingombro è scritto nella scheda o è il predefinito del manuale. Gli oggetti di Park (Anello Oscuro della Velocità, Amuleto di Park) sono distrutti: restano solo nel testo, non nel catalogo.',
      regole_comuni: f.regole,
      lettura_delle_schede: f.lettura,
      conti: { profili: f.oggetti.length, amuleti: 4, anelli_delle_abilita: 24, anelli_comuni: 3, accessori_di_uso_comune: 20 },
      oggetti: f.oggetti,
    };
    writeFileSync(FILE, JSON.stringify(dati, null, 2) + '\n');
    console.log(`\nScritto ${FILE}`);
  }
}
