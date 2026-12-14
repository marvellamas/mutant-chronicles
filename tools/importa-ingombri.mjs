// Ingombri degli Armamenti: armi, accessori e protezioni (lotto 281), poi munizioni, caricatori,
// granate, razzi, rinforzi, CyberArmi e dotazione ASA (lotto 282). Piano degli ingombri, 1 e 2 di 5.
// Legge le righe «N ING, taglia X — nomi» degli Armamenti e le associa alle voci del catalogo.
// È uno strumento di estrazione e non sta in src/: l'app non legge il manuale e, per ora, non usa questi dati.
// Non indovina: un nome che non corrisponde a una voce sola resta fuori ed è elencato.
// «1 ING ogni N pezzi» non è un ING per pezzo: non si scrive, si elenca (`daRappresentare`).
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
  munizioni: ['munizioni'],
  rinforzi: ['rinforzi'],
  scudi: ['scudi'],
};

// Voci che il manuale chiama in un altro modo nel paragrafo dell'ingombro: la corrispondenza è
// dichiarata qui, una per una (chiave come nel manuale → nome nel catalogo). Nessuna somiglianza.
export const NOMI_DI_PARAGRAFO = {
  'carichino rapido per tamburo': 'Ricarica per Tamburo',
  'carichino rapido per serbatoio': 'Ricarica per Serbatoio',
  'caricatore di riserva per Arma Leggera': 'Caricatore vuoto per Arma Leggera',
  'caricatore di riserva per Arma Media': 'Caricatore vuoto per Arma Media',
  'caricatore di riserva per Arma Pesante': 'Caricatore vuoto per Arma Pesante',
  'contenitore ordinario di riserva per nastri': 'Contenitore di alimentazione vuoto',
  'contenitore di riserva del Nimrod': 'Contenitore di alimentazione Nimrod',
  'razzo ARG-17': 'Razzo ARG17',
  'razzo SSW5500': 'Razzo SSW5500',
  'Ravvicinato comune': 'Cella ravvicinata comune',
  'KEP 808': 'Cella KEP 808',
  'Nemesis 214': 'Pacco NEC Rosso Nemesis 214',
  'Lanciafiamme commerciale': 'Pacco NEC Rosso del lanciafiamme commerciale',
  'Eruptor': 'Pacco NEC Rosso Eruptor',
  'Plasma commerciale': 'Cella del fucile al plasma commerciale',
  'Purifier': 'Pacco NEC Rosso Purifier',
  'Hellblazer': 'Cella Hellblazer',
  'Intruder': 'Cella Intruder',
  'Gehemmapuker': 'Pacco NEC Rosso Gehemmapuker',
};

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
  const gruppi = []; // «1 ING ogni N pezzi»
  const inAttesa = {}; // righe di tabella che aspettano la frase con taglia e aggancio
  let blocco = null, tagliaBlocco;
  const metti = (nome, ing, tg, n, extra = {}) => righe.push({ nome, ing: Number(ing), taglia: taglia(tg), riga: n, blocco, prefissi: [], ...extra });
  // Una riga con la sua corrispondenza dichiarata; `file` dice dove cercare la voce.
  const voce = (detto, ing, tg, n, file, extra = {}) => metti(NOMI_DI_PARAGRAFO[detto] ?? detto, ing, tg, n, { file, ...extra });
  const gruppo = (nome, pezzi, tg, n, ing = 1) => gruppi.push({ nome, pezzi, ing, taglia: taglia(tg), riga: n });
  const chiudi = (chiaveAttesa, tg) => {
    for (const x of inAttesa[chiaveAttesa] ?? []) voce(x.nome, x.ing, tg, x.riga, ['rinforzi'], { aggancio: false });
    delete inAttesa[chiaveAttesa];
  };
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

    // --- granate (§7.20.3): non si passa dalle famiglie d'arma, quindi nessun supporto dedotto
    if ((m = r.match(/^Ingombro delle granate\. Ogni granata di formato standard \((.+?)\) occupa (\d+) ING di taglia (\w+)\..*?La granata a Frammentazione pesante del Deathlock Drum occupa (\d+) ING di taglia (\w+)/))) {
      for (const tipo of m[1].split(/,\s*|\s+o\s+/)) {
        const nome = tipo.startsWith('Frammentazione') ? 'Granata a frammentazione' : `Granata ${tipo.toLowerCase()}`;
        voce(nome, m[2], m[3], n, ['armi_distanza', 'munizioni']);
      }
      voce('Granata a frammentazione pesante', m[4], m[5], n, ['munizioni']);
      return;
    }

    // --- razzi di riserva (§7.20.4)
    if ((m = r.match(/^Ingombro dei razzi di riserva\. Il razzo standard e il razzo a carica maggiorata del Southpaw occupano ciascuno (\d+) ING di taglia (\w+)\. Il razzo ARG-17 e il razzo SSW5500 occupano ciascuno (\d+) ING di taglia (\w+)/))) {
      for (const nome of ['Razzo standard', 'Razzo a carica maggiorata']) voce(nome, m[1], m[2], n, ['munizioni']);
      for (const nome of ['razzo ARG-17', 'razzo SSW5500']) voce(nome, m[3], m[4], n, ['munizioni']);
      return;
    }

    // --- caricatori e carichini (§7.20.2)
    if ((m = r.match(/^Ingombro di caricatori e carichini\..*?il caricatore standard da 20 colpi occupa (\d+) ING di taglia (\w+) e il maggiorato da 30 colpi occupa (\d+) ING di taglia (\w+)\. Il carichino rapido per tamburo e il carichino rapido per serbatoio, entrambi da 6 colpi, occupano ciascuno (\d+) ING di taglia (\w+)/))) {
      voce('Caricatore standard da 20 colpi della pistola mitragliatrice compatta commerciale', m[1], m[2], n, ['munizioni']);
      voce('Caricatore maggiorato da 30 colpi della pistola mitragliatrice compatta commerciale', m[3], m[4], n, ['munizioni']);
      for (const nome of ['carichino rapido per tamburo', 'carichino rapido per serbatoio']) voce(nome, m[5], m[6], n, ['accessori_armi']);
      return;
    }
    if ((m = r.match(/^Ingombro dei caricatori balistici ordinari di riserva\..*?un caricatore per Arma Leggera occupa (\d+) ING di taglia (\w+), uno per Arma Media occupa (\d+) ING di taglia (\w+) e uno per Arma Pesante occupa (\d+) ING di taglia (\w+)/))) {
      ['Leggera', 'Media', 'Pesante'].forEach((c, k) => voce(`caricatore di riserva per Arma ${c}`, m[1 + 2 * k], m[2 + 2 * k], n, ['munizioni']));
      return;
    }

    // --- nastri fuori dal contenitore e contenitori (§7.20.2)
    if ((m = r.match(/^Ingombro dei nastri di riserva fuori dal contenitore\..*?Un gruppo contiene fino a (\d+) proiettili da fucile, (\d+) proiettili pesanti o (\d+) cartucce Nimrod/))) {
      // il manuale non dà una taglia al gruppo di un nastro
      gruppo('Nastro di proiettili da fucile', Number(m[1]), undefined, n);
      gruppo('Nastro di proiettili pesanti', Number(m[2]), undefined, n);
      gruppo('Nastro di cartucce Nimrod', Number(m[3]), undefined, n);
      return;
    }
    if ((m = r.match(/^Contenitore di riserva del Nimrod\..*?L.ingombro esterno è di (\d+) ING di taglia (\w+)/))) {
      voce('contenitore di riserva del Nimrod', m[1], m[2], n, ['munizioni']);
      return;
    }
    if ((m = r.match(/^Contenitore ordinario di riserva per nastri\..*?Il contenitore occupa (\d+) ING di taglia (\w+)/))) {
      voce('contenitore ordinario di riserva per nastri', m[1], m[2], n, ['munizioni']);
      return;
    }

    // --- caricatori energetici e pacchi (§7.20.5, §7.20.6)
    if ((m = r.match(/^Un NEC singolo occupa (\d+) ING di taglia (\w+)\. Usano questo formato (.+?), oltre ai ricambi (.+?)\.$/))) {
      for (const nome of m[3].split(/,\s*|\s+e\s+/)) voce(nome.replace(/^(il |l.)/i, ''), m[1], m[2], n, ['munizioni']);
      voce('Ricambi NEC sciolti (Blu 3, Rosso 1, Rosso 10, Verde 1, Verde 3)', m[1], m[2], n, [], { motivo: 'accumulatori di nec.json, catalogo dell’Equipaggiamento: lotto successivo' });
      return;
    }
    if ((m = r.match(/^I pacchi da due NEC occupano (\d+) ING di taglia (\w+)\. Rientrano in questo gruppo (.+?)\. I pacchi da tre NEC dell.Hellblazer e dell.Intruder occupano (\d+) ING di taglia (\w+)\. Il pacco da cinque NEC del Gehemmapuker occupa (\d+) ING di taglia (\w+)/))) {
      for (const nome of m[3].split(/,\s*|\s+e\s+/)) voce(nome.replace(/^il /i, ''), m[1], m[2], n, ['munizioni']);
      for (const nome of ['Hellblazer', 'Intruder']) voce(nome, m[4], m[5], n, ['munizioni']);
      voce('Gehemmapuker', m[6], m[7], n, ['munizioni']);
      return;
    }
    if ((m = r.match(/^La CEC Rossa di ricambio per gli esoscheletri occupa (\d+) ING di taglia (\w+)/))) {
      voce('CEC Rossa di ricambio per gli esoscheletri', m[1], m[2], n, [], { motivo: 'accumulatore di nec.json, catalogo dell’Equipaggiamento: lotto successivo' });
      return;
    }
    if ((m = r.match(/^Ingombro dei pacchi di riserva\. Il pacco del Purifier.*?Occupa (\d+) ING di taglia (\w+).*?Il pacco del Gehemmapuker.*?Occupa (\d+) ING di taglia (\w+)/))) {
      voce('Purifier', m[1], m[2], n, ['munizioni']);
      voce('Gehemmapuker', m[3], m[4], n, ['munizioni']);
      return;
    }

    // --- munizioni a gruppi (§7.20.1, §7.20.7, §7.20.9)
    if ((m = r.match(/^Ogni gruppo occupa 1 ING di taglia (\w+)\. Un gruppo contiene fino a (\d+) proiettili da pistola, (\d+) proiettili da fucile, (\d+) cartucce a pallini o (\d+) proiettili pesanti/))) {
      gruppo('Proiettili da pistola', Number(m[2]), m[1], n);
      gruppo('Proiettili da fucile', Number(m[3]), m[1], n);
      gruppo('Cartucce a pallini', Number(m[4]), m[1], n);
      gruppo('Proiettili pesanti', Number(m[5]), m[1], n);
      return;
    }
    const NUMERI = { quattro: 4, cinque: 5 };
    if ((m = r.match(/^Un gruppo di massimo (\w+) frecce da arco occupa 1 ING di taglia (\w+)\. Per i dardi da balestra, fino a (\w+) occupano 1 ING di taglia (\w+) per la balestra piccola o di taglia (\w+) per la balestra grande\. Anche i quadrelli lunari d.osso occupano 1 ING di taglia (\w+) ogni (\w+) pezzi/))) {
      gruppo('Frecce', NUMERI[m[1]], m[2], n);
      gruppo('Dardi da balestra piccola', NUMERI[m[3]], m[4], n);
      gruppo('Dardi da balestra grande', NUMERI[m[3]], m[5], n);
      gruppo('Quadrelli lunari d’osso', NUMERI[m[7]], m[6], n);
      return;
    }
    if ((m = r.match(/^Per i dardi chimici Bauhaus, Stordente o Sedativo, fino a (\w+) dardi occupano 1 ING di taglia (\w+)/))) {
      for (const nome of ['Dardo stordente', 'Dardo sedativo']) gruppo(nome, NUMERI[m[1]], m[2], n);
      return;
    }
    if ((m = r.match(/^Ingombro delle cartucce Nimrod\. Una o due cartucce sciolte occupano 1 ING di taglia (\w+)/))) {
      gruppo('Cartucce Nimrod', 2, m[1], n);
      return;
    }

    // --- rinforzi (§7.23, §7.24)
    if ((m = r.match(/^\|\s*([^|]+?)\s*\|\s*(?:Leggero|Pesante)\s*\|[^|]*?(?:Da riposto occupa|Il kit completo occupa) (\d+) ING\./))) {
      (inAttesa.commerciali ??= []).push({ nome: m[1], ing: m[2], riga: n });
      return;
    }
    if ((m = r.match(/^Per il trasporto, tutti e quattro i rinforzi commerciali sono di taglia (\w+) e privi di aggancio diretto/))) {
      chiudi('commerciali', m[1]);
      return;
    }
    if ((m = r.match(/^Il (Soprabito blu d.ordinanza BLEU) e il (Soprabito SIA) occupano ciascuno (\d+) ING da riposti\. Entrambi sono di taglia (\w+) e privi di aggancio diretto/))) {
      for (const nome of [m[1], m[2]]) voce(nome, m[3], m[4], n, ['rinforzi'], { aggancio: false });
      return;
    }
    let dichiarata;
    if ((dichiarata = r.match(/Tutti i (?:14 )?rinforzi specialistici in tabella sono di taglia (\w+) e privi di aggancio diretto/))) {
      inAttesa.tagliaSpecialistici = dichiarata[1];
      return;
    }
    if ((m = r.match(/^\|\s*[^|]+\|\s*([^|]+?)\s*\|\s*(?:Leggero|Pesante), (\d+) ING\s*\|/)) && inAttesa.tagliaSpecialistici) {
      voce(m[1], m[2], inAttesa.tagliaSpecialistici, n, ['rinforzi'], { aggancio: false });
      return;
    }
    if ((dichiarata = r.match(/^Tutti i nove modelli dedicati .*?Per il trasporto, tutti e nove sono di taglia (\w+) e privi di aggancio diretto/))) {
      inAttesa.tagliaDedicati = dichiarata[1];
      return;
    }
    if ((m = r.match(/^\|\s*[^|]+\|\s*[^|]+\|\s*([^|(]+?) \((\d+) ING\)\s*\|\s*\d/)) && inAttesa.tagliaDedicati) {
      voce(m[1], m[2], inAttesa.tagliaDedicati, n, ['rinforzi'], { aggancio: false });
      return;
    }
    if ((m = r.match(/^(Mantello Venusiano)\. Rinforzo Leggero .*?Da riposto occupa (\d+) ING\. È di taglia (\w+) e privo di aggancio diretto/))) {
      voce(m[1], m[2], m[3], n, ['rinforzi'], { aggancio: false });
      return;
    }

    // --- CyberArmi disattivate (§7.25.6): la regola vale per tutti i modelli
    if ((m = r.match(/^Ingombro delle CyberArmi disattivate\. Tutti i modelli attuali occupano (\d+) ING ciascuno, taglia (\w+)/))) {
      categorie.push({ file: 'armi', prefisso: 'cyberarma', completo: { ing: Number(m[1]), taglia: taglia(m[2]), riga: n } });
      return;
    }

    // --- dotazione ASA riposta (§7.26). Il corpo è privo di aggancio per la regola delle armature
    // dell'Alleanza, l'elmetto per quella degli elmetti riposti; del soprabito il manuale non lo dice.
    if ((m = r.match(/^Ingombro della dotazione ASA riposta\. La Divisa di servizio \(d.ordinanza\) e la Divisa operativa occupano (\d+) ING ciascuna per il solo corpo\. Il Soprabito di ordinanza occupa (\d+) ING e l.Elmetto Recon (\d+) ING\. Tutti e quattro i pezzi sono di taglia (\w+)/))) {
      voce('Divisa di servizio ASA', m[1], m[4], n, ['armature_corporative'], { aggancio: false });
      voce('Divisa Operativa ASA', m[1], m[4], n, ['armature_corporative'], { aggancio: false });
      voce('Soprabito di ordinanza ASA', m[2], m[4], n, ['rinforzi']);
      voce('Elmetto Recon ASA', m[3], m[4], n, ['elmetti'], { aggancio: false });
      return;
    }

    // --- modulo al plasma Banshee (§7.5): era rimasto indietro nel lotto 281
    if ((m = r.match(/Il modulo riposto occupa (\d+) ING \(taglia (\w+)\), con cavo e NEC installato compresi/))) {
      voce('Modulo al plasma Banshee', m[1], m[2], n, ['armi_distanza_corporative']);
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
    if (/^Gli shuriken.*1 ING per ogni gruppo da uno a cinque pezzi/.test(r)) { gruppo('Shuriken', 5, r.match(/di taglia (\w+)/)?.[1], n); return; }
    if (/\bING\b/.test(r) && /occupa|occupano/.test(r) && !SPIEGAZIONI.some((re) => re.test(r))) scarti.push({ nome: r.slice(0, 80), riga: n, blocco, motivo: 'riga in prosa non letta come elenco' });
  });
  return { righe, categorie, scarti, gruppi };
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
  const { righe, categorie, scarti, gruppi } = righeIngombro(testo);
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
  for (const r of righe) {
    const file = r.file ?? r.famiglie.split('+').flatMap((f) => FILE_DELLE_FAMIGLIE[f]);
    const candidate = voci.filter((v) => file.includes(v.file));
    let t = abbina(r.nome, candidate, r.prefissi);
    if (!t.voci.length && r.togli && r.nome.startsWith(r.togli)) t = abbina(r.nome.slice(r.togli.length), candidate);
    if (!t.voci.length) { nonTrovate.push({ nome: r.nome, ing: r.ing, riga: r.riga, blocco: r.blocco, motivo: r.motivo ?? t.motivo }); continue; }
    const aggancio = r.file ? r.aggancio : supporto(r.famiglie, r, t.voci, haFrase);
    for (const v of t.voci) assegna(v, { ing: r.ing, taglia: r.taglia, aggancio, riga: r.riga }, r.nome);
  }
  for (const c of categorie) {
    for (const v of voci.filter((x) => x.file === c.file && (!c.prefisso || x.id.startsWith(c.prefisso)))) {
      if (dati.has(v.rif)) continue;
      if (c.completo) { if (c.prefisso || v.tipo === 'elmetto') assegna(v, c.completo, v.nome); continue; }
      if (v.famiglia === 'Esoscheletri') continue;
      const d = c[String(v.categoria).split(' ')[0]];
      if (d) assegna(v, d, v.nome);
    }
  }
  for (const rif of contese) dati.delete(rif);
  for (const d of dati.values()) for (const k of ['taglia', 'aggancio']) if (d[k] === undefined) delete d[k];
  // Le voci che vanno a gruppi: la variante speciale segue la famiglia ordinaria (§7.20.7).
  const daRappresentare = [];
  for (const g of gruppi) {
    const k = chiave(g.nome);
    const trovate = voci.filter((v) => chiave(v.nome) === k || chiave(v.nome).startsWith(`${k}, `));
    if (!trovate.length) daRappresentare.push({ ...g, rif: null });
    for (const v of trovate) daRappresentare.push({ ...g, rif: v.rif, nome: v.nome });
  }
  const aGruppi = new Set(daRappresentare.map((g) => g.rif));
  const perche = (v) => (aGruppi.has(v.rif) ? 'va a gruppi («1 ING ogni N pezzi»): vedi «da rappresentare»'
    : v.archiviata ? 'archiviata (A.278): il manuale non la elenca più'
      : v.modulo_di ? 'modulo incorporato: il §7.7 lo conta nell’ING dell’arma'
        : v.tipo === 'scudo' ? 'il manuale non scrive l’ingombro di nessuno scudo'
          : 'nessuna riga del manuale porta questo nome');
  const senzaIngombro = voci.filter((v) => !dati.has(v.rif)).map((v) => ({ rif: v.rif, nome: v.nome, motivo: perche(v) }));
  return { dati, nonTrovate, senzaIngombro, daRappresentare, voci };
}

export function quadro(esito = leggiIngombri()) {
  return Object.fromEntries(Object.entries(FILE_DELLE_FAMIGLIE).map(([famiglia, file]) => {
    const tutte = esito.voci.filter((v) => file.includes(v.file));
    const con = tutte.filter((v) => esito.dati.has(v.rif));
    return [famiglia, {
      voci: tutte.length,
      ing: con.length,
      taglia: con.filter((v) => esito.dati.get(v.rif).taglia).length,
      aggancio: con.filter((v) => esito.dati.get(v.rif).aggancio !== undefined).length,
      gruppi: tutte.filter((v) => esito.daRappresentare.some((g) => g.rif === v.rif)).length,
      senza: tutte.length - con.length,
    }];
  }));
}

// Scrive i soli campi dell'ingombro, in coda alla voce. Gli altri campi non si toccano; la `taglia`
// di uno scudo è la sua categoria e non è di questo lettore. Un file che non cambia non si riscrive.
export function scrivi(esito, dir = DIR) {
  for (const file of Object.values(FILE_DELLE_FAMIGLIE).flat()) {
    const percorso = join(dir, `${file}.json`);
    const grezzo = readFileSync(percorso, 'utf8');
    const d = JSON.parse(grezzo);
    const prima = JSON.stringify(d);
    for (const o of d.oggetti) {
      const x = esito.dati.get(`${file}:${o.id}`);
      const miei = o.tipo === 'scudo' ? ['ing', 'aggancio'] : ['ing', 'taglia', 'aggancio'];
      for (const k of miei) delete o[k];
      if (!x) continue;
      for (const k of miei) if (x[k] !== undefined) o[k] = x[k];
    }
    if (JSON.stringify(d) === prima) continue;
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
  console.log(`\nDa rappresentare (${esito.daRappresentare.length}):`);
  for (const g of esito.daRappresentare) console.log(`  riga ${g.riga} · ${g.rif ?? `(senza voce) ${g.nome}`} · ${g.ing} ING ogni ${g.pezzi}${g.taglia ? `, taglia ${g.taglia}` : ''}`);
  console.log(`\nSenza ingombro (${esito.senzaIngombro.length}):`);
  console.log(esito.senzaIngombro.map((x) => `  ${x.rif} · ${x.motivo}`).join('\n'));
  if (process.argv.includes('--scrivi')) { scrivi(esito); console.log('\nScritto.'); }
}
