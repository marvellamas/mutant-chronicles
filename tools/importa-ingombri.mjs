// Ingombri di armi e protezioni (lotto 281, piano degli ingombri 1 di 5).
// Legge le righe «N ING, taglia X — nomi» degli Armamenti e le associa alle voci del catalogo.
// È uno strumento di estrazione e non sta in src/: l'app non legge il manuale e, per ora, non usa questi dati.
// Non indovina: un nome che non corrisponde a una voce sola resta fuori ed è elencato.
//   node tools/importa-ingombri.mjs            (dice cosa legge)
//   node tools/importa-ingombri.mjs --scrivi   (scrive ing, taglia, aggancio nelle voci)
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fermaSeSconosciuti } from './argomenti.mjs';
import { testoManuale } from './manuali.mjs';

const RADICE = fileURLToPath(new URL('..', import.meta.url));
const DIR = join(RADICE, 'data', 'equipaggiamento');

export const FILE_DELLE_FAMIGLIE = {
  mischia: ['armi', 'armi_corporative'],
  distanza: ['armi_distanza', 'armi_distanza_corporative'],
  accessori: ['accessori_armi'],
  protezioni: ['armature', 'armature_corporative', 'elmetti'],
};

// Voci di quei file che appartengono ai lotti successivi (ordine del lotto 281).
export const FUORI_LOTTO = [
  [/:cyberarma/, 'CyberArma (§7.25.6)'],
  [/:granata-/, 'granata (§7.20.3)'],
  [/^accessori_armi:ricarica-per-/, 'carichino (§7.20.2)'],
  [/^armature_corporative:(divisa-d-ordinanza-asa|divisa-operativa-asa|soprabito-asa)$|^elmetti:elmetto-asa-recon$/, 'dotazione ASA (§7.26)'],
];
export const fuoriLotto = (rif) => FUORI_LOTTO.find(([re]) => re.test(rif))?.[1] ?? null;

// Il manuale dice che sono lo stesso oggetto (§7.7, «Ingombro delle armi da lancio»): è l'unico caso in cui
// un nome solo vale per due voci.
export const STESSO_OGGETTO = [
  ['armi:pugnale', 'armi_distanza:pugnale'],
  ['armi:ascia-leggera', 'armi_distanza:ascia-leggera'],
];

// Grafie del manuale che una risposta approvata corregge (chiave come nel manuale → nome nel catalogo).
export const ERRATA = { 'Colt Jamson 45': 'Colt Jemson 45' }; // A.278: la grafia canonica è «Jemson»

export const chiave = (s) => String(s).normalize('NFC').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();
// Le taglie ammesse stanno in un posto solo: data/equipaggiamento/index.json → ingombri.taglie.
export const TAGLIE = JSON.parse(readFileSync(join(DIR, 'index.json'), 'utf8')).ingombri.taglie;
// Il manuale scrive anche «Medio» e «Piccolo» (parlando del corpo o dell'elmetto): è la stessa taglia.
export const taglia = (s) => {
  const t = String(s ?? '').trim().toLowerCase();
  return TAGLIE.find((x) => x.toLowerCase() === t || x.toLowerCase() === t.replace(/o$/, 'a'));
};

export function catalogo(dir = DIR) {
  const voci = [];
  for (const file of Object.values(FILE_DELLE_FAMIGLIE).flat()) {
    const d = JSON.parse(readFileSync(join(dir, `${file}.json`), 'utf8'));
    for (const o of d.oggetti) voci.push({ rif: `${file}:${o.id}`, file, ...o });
  }
  return voci;
}

// Forme di un nome del manuale, dalla più fedele alla più spoglia: si prende la prima che trova una voce.
// Ogni taglio è dichiarato qui; nessuna somiglianza.
const TAGLI = [
  / (arrotolata|raccolta|con le impugnature affiancate|con la catena ripiegata|con lame ritratte.*)$/i,
  / da (un|\d+) (razzo|razzi|granate)$/i,
  / (bauhaus|mishima|cybertronic|imperiale|della fratellanza)$/i,
  / commercial[ei]\b/i,
  / (a una mano|a due mani)$/i,
];
export function forme(nome) {
  let n = nome.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
  const out = [n];
  for (const t of TAGLI) {
    const m = n.replace(t, '').replace(/\s+/g, ' ').trim();
    if (m !== n) { n = m; out.push(n); }
  }
  return out;
}

// Le voci che si chiamano così. Una sola, o quelle dello stesso oggetto dichiarato; altrimenti niente.
export function abbina(nome, voci, prefissi = []) {
  for (const f of forme(nome)) {
    for (const p of ['', ...prefissi]) {
      const k = chiave(p + f);
      const trovate = voci.filter((v) => chiave(v.nome) === k);
      if (!trovate.length) continue;
      if (trovate.length === 1) return { voci: trovate };
      const rif = trovate.map((v) => v.rif).sort().join();
      if (STESSO_OGGETTO.some((c) => [...c].sort().join() === rif)) return { voci: trovate };
      return { voci: [], motivo: `ambiguo: ${trovate.map((v) => v.rif).join(', ')}` };
    }
  }
  return { voci: [], motivo: 'nessuna voce con questo nome' };
}

// Markdown del Doc → testo: via barre rovesciate, grassetti e cancelletti.
const pulisci = (r) => r.replace(/\\([+\-.()\[\]*_#])/g, '$1').replace(/\*\*/g, '').replace(/^#+\s*/, '').trim();

// L'elenco di una riga finisce al primo punto seguito da una frase nuova.
const primaFrase = (s) => s.split(/\.(?:\s+(?=[A-ZÈ])|\s*$)/)[0];

function nomiDellElenco(s) {
  return primaFrase(s)
    .replace(/\([^)]*\)/g, ' ')
    .replace(/, compreso il pugnale triangolare/i, '')
    .replace(/, (anch'essa|anch’essa|staffa da polso|entrambi|per un guanto|lanciafiamme incorporato|con lanciagranate).*$/i, '')
    .replace(/ con (lame ritratte e supporto compreso|lanciagranate incorporato|lanciafiamme incorporato)/gi, '')
    .replace(/ e supporto compreso/gi, '')
    .split(/,\s*|\s+e\s+/)
    .map((x) => x.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

// Frasi degli stessi blocchi che spiegano la regola e non nominano voci.
const SPIEGAZIONI = [/^La baionetta montata si conteggia/, /^Ingombro degli accessori montati/, /^L.ING corrisponde allo spazio occupato/];

const BLOCCHI_ELENCO = /^Ingombro (di coltelli|delle spade|di asce|di mazze|delle armi flessibili|delle armi ad asta|delle armi da pugno|delle armi a sega|di pistole|delle carabine|delle doppiette|dei fucili d|dei fucili di|dei mitragliatori|dei lanciatori|delle armi da lancio|dei modelli commerciali|delle armi al plasma)/;
const MISCHIA = /coltelli|spade|asce|mazze|flessibili|ad asta|da pugno|a sega/;

// Le righe del manuale: [{ nome, ing, taglia?, aggancio?, riga, blocco, prefissi, famiglie }]
export function righeIngombro(testo) {
  const linee = testo.split(/\r?\n/);
  const righe = [];
  const scarti = [];
  const categorie = [];
  let blocco = null, tagliaBlocco;
  const metti = (nome, ing, tg, n, extra = {}) => righe.push({ nome, ing: Number(ing), taglia: taglia(tg), riga: n, blocco, prefissi: [], ...extra });
  linee.forEach((grezza, i) => {
    const n = i + 1;
    const r = pulisci(grezza);
    if (/^#+ /.test(grezza)) {
      blocco = BLOCCHI_ELENCO.test(r) ? r : null;
      tagliaBlocco = undefined;
      return;
    }
    let m;

    // --- accessori (§7.3): prosa, una frase per gruppo
    if ((m = r.match(/^Mirini, illuminazione e moduli\. (.+?) occupano 1 ING ciascuno \(taglia (\w+)\)\. Il mirino ottico occupa (\d+) ING di taglia (\w+).*?Il mirino di precisione occupa (\d+) ING di taglia (\w+)/))) {
      blocco = 'Ingombro degli accessori smontati';
      const x = { prefissi: ['Mirino '], aggancio: false, famiglie: 'accessori' };
      for (const nome of m[1].split(/,\s*|\s+e\s+/)) metti(nome, 1, m[2], n, x);
      metti('Mirino ottico', m[3], m[4], n, x);
      metti('Mirino di precisione', m[5], m[6], n, x);
      return;
    }
    if ((m = r.match(/^Dispositivi di riduzione del rumore\. (\w+), (\w+) e (\w+) occupano ciascuno (\d+) ING di taglia (\w+) nella versione standard e (\d+) ING di taglia (\w+) nella versione rinforzata/))) {
      blocco = 'Ingombro degli accessori smontati';
      const x = { aggancio: false, famiglie: 'accessori' };
      for (const nome of [m[1], m[2], m[3]]) { metti(nome, m[4], m[5], n, x); metti(`${nome} rinforzato`, m[6], m[7], n, x); }
      return;
    }
    if ((m = r.match(/^Supporti ripiegati\. Il bipiede occupa (\d+) ING di taglia (\w+), il treppiede per armi medie (\d+) ING di taglia (\w+) e il treppiede per armi pesanti (\d+) ING di taglia (\w+)/))) {
      blocco = 'Ingombro degli accessori smontati';
      const x = { aggancio: false, famiglie: 'accessori' };
      metti('Bipiede', m[1], m[2], n, x);
      metti('Treppiede per armi medie', m[3], m[4], n, x);
      metti('Treppiede per armi pesanti', m[5], m[6], n, x);
      return;
    }

    // --- protezioni
    if ((m = r.match(/^Ingombro delle armature corporative, dell.Alleanza e della Fratellanza\..*?Il corpo di un.armatura Leggera occupa (\d+) ING \(taglia (\w+)\), quello di una Media (\d+) ING \(taglia (\w+)\) e quello di una Pesante (\d+) ING \(taglia (\w+)\)\. Il corpo è privo di aggancio diretto/))) {
      const t = (a, b) => ({ ing: Number(m[a]), taglia: taglia(m[b]), aggancio: false, riga: n });
      categorie.push({ file: 'armature_corporative', Leggera: t(1, 2), Media: t(3, 4), Pesante: t(5, 6) });
      return;
    }
    if ((m = r.match(/^Ingombro delle armature civili riposte\. Il corpo dell.armatura leggera occupa (\d+) ING \((\w+)\), quello della media (\d+) ING \((\w+)\) e quello della pesante (\d+) ING \((\w+)\)/))) {
      const t = (a, b) => ({ ing: Number(m[a]), taglia: taglia(m[b]), riga: n });
      categorie.push({ file: 'armature', Leggera: t(1, 2), Media: t(3, 4), Pesante: t(5, 6) });
      return;
    }
    if ((m = r.match(/Per il trasporto, il telaio completo del (.+?) occupa (\d+) ING e quello del (\w+) (\d+) ING\. Entrambi sono di taglia (\w+) e privi di aggancio diretto/))) {
      blocco = 'Esoscheletri Bauhaus';
      metti(m[1], m[2], m[5], n, { aggancio: false, famiglie: 'protezioni' });
      metti(m[3], m[4], m[5], n, { aggancio: false, famiglie: 'protezioni' });
      return;
    }
    if ((m = r.match(/^Ingombro degli esoscheletri Mishima\. Per il trasporto, il telaio completo del (\w+) occupa (\d+) ING\. I telai completi dello (.+?) e del (\w+) occupano (\d+) ING ciascuno\. Tutti e tre sono di taglia (\w+)/))) {
      blocco = 'Ingombro degli esoscheletri Mishima';
      const x = { famiglie: 'protezioni' };
      metti(m[1], m[2], m[6], n, x); metti(m[3], m[5], m[6], n, x); metti(m[4], m[5], m[6], n, x);
      return;
    }
    if ((m = r.match(/^Ingombro degli elmetti riposti\. Ogni elmetto completo occupa (\d+) ING \(taglia (\w+)\).*?privi di aggancio diretto/))) {
      categorie.push({ file: 'elmetti', completo: { ing: Number(m[1]), taglia: taglia(m[2]), aggancio: false, riga: n } });
      return;
    }
    if ((m = r.match(/^Ricambi separati\. La visiera antibagliore e la maschera filtrante occupano (\d+) ING ciascuna \(taglia (\w+)\)\. Il visore notturno, il visore termico e il NEC Verde 3 occupano (\d+) ING ciascuno \(taglia (\w+)\)\. Valgono (\d+) ING ciascuno \(taglia (\w+)\) anche (.+)\.$/))) {
      blocco = 'Ricambi degli elmetti';
      const x = { aggancio: false, famiglie: 'protezioni' };
      metti('Visiera antibagliore', m[1], m[2], n, x);
      metti('Maschera filtrante', m[1], m[2], n, x);
      metti('Visore notturno', m[3], m[4], n, x);
      metti('Visore termico', m[3], m[4], n, x);
      const coda = m[7];
      const detti = [
        [/modulo di protezione acustica/, ['Protezione acustica']],
        [/ciascun sensore visivo o acustico/, ['Sensori visivi 1', 'Sensori visivi 2', 'Sensori acustici 1', 'Sensori acustici 2']],
        [/interfaccia di pilotaggio o neurale/, ['Interfaccia di pilotaggio', 'Interfaccia neurale percettiva 1', 'Interfaccia neurale percettiva 2']],
        [/assistenza offensiva o difensiva/, ['Assistenza offensiva', 'Assistenza difensiva']],
        [/allerta tattica/, ['Allerta tattica']],
      ];
      for (const [re, nomi] of detti) if (re.test(coda)) for (const nome of nomi) metti(nome, m[5], m[6], n, x);
      return;
    }

    // --- armi: blocchi a elenco
    if (!blocco) return;
    if (/^Tutt[ie]( e quattro)? (i modelli|le carabine) elencat[ie] sono di taglia (\w+)/.test(r)) {
      tagliaBlocco = r.match(/di taglia (\w+)/)[1];
      return;
    }
    const famiglie = MISCHIA.test(blocco) ? 'mischia' : 'distanza';
    const prefissi = /pistole/.test(blocco) ? ['Pistola '] : /lanciatori/.test(blocco) ? ['Lanciarazzi ', 'Lanciagranate '] : [];
    if (/pistole/.test(blocco) && (m = r.match(/^\|\s*(\d+)\s*\|(.+)\|$/))) {
      // «Pistola Punisher» nella tabella delle pistole è la voce «Punisher»
      for (const nome of nomiDellElenco(m[2]).map((x) => ERRATA[x] ?? x)) metti(nome, m[1], undefined, n, { famiglie, prefissi, togli: 'Pistola ', aggancio: 'fondina' });
      return;
    }
    if ((m = r.match(/^(\d+) ING(?:, taglia (\w+))? — (.+)$/))) {
      const tg = m[2] ?? m[3].match(/^[^.]*\(taglia (\w+)\)/)?.[1] ?? tagliaBlocco;
      for (const nome of nomiDellElenco(m[3])) metti(nome, m[1], tg, n, { famiglie, prefissi });
      return;
    }
    if ((m = r.match(/^(Il pugnale commerciale|L.ascia leggera, detta anche accetta,) occupa (\d+) ING \(taglia (\w+)\)/))) {
      // lo stesso oggetto in mischia e da lancio: si cerca nelle due famiglie
      metti(m[1].startsWith('Il') ? 'Pugnale' : 'Ascia leggera', m[2], m[3], n, { famiglie: 'mischia+distanza' });
      return;
    }
    if (/\bING\b/.test(r) && /occupa|occupano/.test(r) && !SPIEGAZIONI.some((re) => re.test(r))) scarti.push({ nome: r.slice(0, 80), riga: n, blocco, motivo: /^Gli shuriken/.test(r) ? '1 ING ogni gruppo da 1 a 5 pezzi: non è un ING per pezzo (lotto delle munizioni)' : 'riga in prosa non letta come elenco' });
  });
  return { righe, categorie, scarti };
}

// §7 «Dotazione per il trasporto»: fodero per le armi ravvicinate, fondina per le piccole a distanza,
// cinghia per le grandi a distanza. Se il manuale non dà il supporto, il campo manca.
export const FRASE_SUPPORTI = 'Ogni arma ravvicinata comprende un fodero. Ogni arma a distanza piccola comprende una fondina. Le armi a distanza grandi e gli scudi comprendono una cinghia.';
function supporto(famiglie, riga, voci, haFrase) {
  if (riga.aggancio !== undefined) return riga.aggancio;
  if (!haFrase) return undefined;
  if (famiglie === 'mischia' || voci.some((v) => v.tipo === 'arma_ravvicinata')) return 'fodero';
  if (famiglie !== 'distanza') return undefined;
  if (riga.taglia === 'Piccola') return 'fondina';
  if (riga.taglia === 'Grande' || riga.taglia === 'Ingombrante') return 'cinghia';
  return undefined;
}

export function leggiIngombri(testo = testoManuale('armamenti'), voci = catalogo()) {
  const { righe, categorie, scarti } = righeIngombro(testo);
  const haFrase = pulisci(testo).includes(FRASE_SUPPORTI) || testo.includes(FRASE_SUPPORTI);
  const dati = new Map(); // rif → { ing, taglia?, aggancio?, riga }
  const nonTrovate = [...scarti];
  const contese = new Set();
  const assegna = (v, d, nome) => {
    const prima = dati.get(v.rif);
    if (prima && (prima.ing !== d.ing || (prima.taglia && d.taglia && prima.taglia !== d.taglia))) {
      contese.add(v.rif);
      nonTrovate.push({ nome, riga: d.riga, blocco: '', motivo: `due valori diversi per ${v.rif} (righe ${prima.riga} e ${d.riga})` });
      return;
    }
    dati.set(v.rif, { ...d, ...prima, taglia: prima?.taglia ?? d.taglia });
  };
  const nelLotto = voci.filter((v) => !fuoriLotto(v.rif));
  for (const r of righe) {
    const file = r.famiglie.split('+').flatMap((f) => FILE_DELLE_FAMIGLIE[f]);
    const candidate = voci.filter((v) => file.includes(v.file));
    let t = abbina(r.nome, candidate, r.prefissi);
    if (!t.voci.length && r.togli && r.nome.startsWith(r.togli)) t = abbina(r.nome.slice(r.togli.length), candidate);
    const dentro = t.voci.filter((v) => !fuoriLotto(v.rif));
    if (!t.voci.length) { nonTrovate.push({ nome: r.nome, ing: r.ing, riga: r.riga, blocco: r.blocco, motivo: t.motivo }); continue; }
    if (!dentro.length) continue; // voce di un lotto successivo
    const aggancio = supporto(r.famiglie, r, dentro, haFrase);
    for (const v of dentro) assegna(v, { ing: r.ing, taglia: r.taglia, aggancio, riga: r.riga }, r.nome);
  }
  for (const c of categorie) {
    for (const v of nelLotto.filter((x) => x.file === c.file)) {
      if (dati.has(v.rif)) continue;
      if (c.completo) { if (v.tipo === 'elmetto') assegna(v, c.completo, v.nome); continue; }
      if (v.famiglia === 'Esoscheletri') continue;
      const d = c[String(v.categoria).split(' ')[0]];
      if (d) assegna(v, d, v.nome);
    }
  }
  for (const rif of contese) dati.delete(rif);
  for (const d of dati.values()) for (const k of ['taglia', 'aggancio']) if (d[k] === undefined) delete d[k];
  const senzaIngombro = nelLotto.filter((v) => !dati.has(v.rif)).map((v) => ({ rif: v.rif, nome: v.nome,
    motivo: v.archiviata ? 'archiviata (A.278): il manuale non la elenca più' : v.modulo_di ? 'modulo incorporato: il §7.7 lo conta nell’ING dell’arma' : 'nessuna riga del manuale porta questo nome (vedi «non trovate»)' }));
  const fuori = voci.filter((v) => fuoriLotto(v.rif)).map((v) => ({ rif: v.rif, nome: v.nome, motivo: fuoriLotto(v.rif) }));
  return { dati, nonTrovate, senzaIngombro, fuori, voci };
}

export function quadro(esito = leggiIngombri()) {
  return Object.fromEntries(Object.entries(FILE_DELLE_FAMIGLIE).map(([famiglia, file]) => {
    const tutte = esito.voci.filter((v) => file.includes(v.file));
    const dentro = tutte.filter((v) => !fuoriLotto(v.rif));
    const con = dentro.filter((v) => esito.dati.has(v.rif));
    return [famiglia, {
      voci: dentro.length,
      ing: con.length,
      taglia: con.filter((v) => esito.dati.get(v.rif).taglia).length,
      aggancio: con.filter((v) => esito.dati.get(v.rif).aggancio !== undefined).length,
      senza: dentro.length - con.length,
      fuori: tutte.length - dentro.length,
    }];
  }));
}

// Scrive i soli tre campi nuovi, in coda alla voce. Gli altri campi non si toccano.
export function scrivi(esito, dir = DIR) {
  for (const file of Object.values(FILE_DELLE_FAMIGLIE).flat()) {
    const percorso = join(dir, `${file}.json`);
    const grezzo = readFileSync(percorso, 'utf8');
    const d = JSON.parse(grezzo);
    for (const o of d.oggetti) {
      const x = esito.dati.get(`${file}:${o.id}`);
      for (const k of ['ing', 'taglia', 'aggancio']) delete o[k];
      if (!x) continue;
      o.ing = x.ing;
      if (x.taglia !== undefined) o.taglia = x.taglia;
      if (x.aggancio !== undefined) o.aggancio = x.aggancio;
    }
    const rientro = grezzo.match(/\n( +)"/)[1].length;
    const nuovo = `${JSON.stringify(d, null, rientro)}\n`;
    writeFileSync(percorso, grezzo.includes('\r\n') ? nuovo.replace(/\n/g, '\r\n') : nuovo);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  fermaSeSconosciuti(process.argv.slice(2), ['scrivi'], 'tools/importa-ingombri.mjs');
  const esito = leggiIngombri();
  console.log(quadro(esito));
  console.log(`\nNon trovate (${esito.nonTrovate.length}):`);
  for (const x of esito.nonTrovate) console.log(`  riga ${x.riga} · ${x.nome}${x.ing ? ` (${x.ing} ING)` : ''} · ${x.motivo}`);
  console.log(`\nSenza ingombro (${esito.senzaIngombro.length}):`);
  console.log(esito.senzaIngombro.map((x) => `  ${x.rif} · ${x.motivo}`).join('\n'));
  if (process.argv.includes('--scrivi')) { scrivi(esito); console.log('\nScritto.'); }
}
