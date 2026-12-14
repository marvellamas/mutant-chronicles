// Ingombri degli Armamenti: armi, accessori e protezioni (lotto 281), poi munizioni, caricatori,
// granate, razzi, rinforzi, CyberArmi e dotazione ASA (lotto 282); corredi, moduli, robot e le dotazioni
// dell’Equipaggiamento 0.46 (lotto 284). Piano degli ingombri, 1, 2 e 3 di 5.
// Legge le righe «N ING, taglia X — nomi» degli Armamenti e le associa alle voci del catalogo.
// È uno strumento di estrazione e non sta in src/: l'app non legge il manuale e, per ora, non usa questi dati.
// Non indovina: un nome che non corrisponde a una voce sola resta fuori ed è elencato.
// «1 ING ogni N pezzi» non è un ING per pezzo: si scrive a parte, in `ing_gruppo` (lotto 284), e si elenca.
//   node tools/importa-ingombri.mjs            (dice cosa legge)
//   node tools/importa-ingombri.mjs --scrivi   (scrive ing, taglia, aggancio nelle voci)
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fermaSeSconosciuti } from './argomenti.mjs';
import { testoManuale, testoEdizione, voce } from './manuali.mjs';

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
  dispositivi: ['corredi_dispositivi', 'unita_robotiche'],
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
      const cat = r.match(/(Alleanza|Catalogo (?:Capitol|Imperial|Cybertronic|Mishima|Fratellanza))/);
      if (cat) inAttesa.catalogo = cat[1].replace('Catalogo ', '').toLowerCase();
      inAttesa.kitMedi = inAttesa.kitCampo = false;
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
        voce(nome, m[2], m[3], n, ['armi_distanza', 'munizioni', 'corredi_dispositivi']);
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

    // --- corredi, moduli, jetpack, paracadute, APE e robot (§7.12–§7.17): ingombro solo negli Armamenti
    const dispositivo = (nome, ing, tg, extra = {}) => metti(nome, ing, tg, n, { file: FILE_DELLE_FAMIGLIE.dispositivi, ...extra });
    let k;
    // i corredi da campo Capitol: taglia Media, il subacqueo Grande; nella tabella non dicono «Corredo»
    if (/I cinque corredi sono privi di aggancio diretto\. Il corredo per operazioni subacquee è di taglia Grande/.test(r)) { inAttesa.kitCampo = true; return; }
    if (inAttesa.kitCampo && (k = r.match(/^\|\s*([^|]+?) \((\d+) ING\)\s*\|/))) {
      dispositivo(k[1], k[2], k[1] === 'Operazioni subacquee' ? 'Grande' : 'Media', { aggancio: false, id: CORREDI_PER_CATALOGO.capitol[k[1]] });
      return;
    }
    if (/Tutti i corredi della tabella sono di taglia Media e privi di aggancio diretto|Per il trasporto, tutti e cinque i corredi sono di taglia Media e privi di aggancio diretto\. Gli ING indicati/.test(r)) { inAttesa.kitMedi = true; return; }
    if (inAttesa.kitMedi && (k = r.match(/^\|\s*([^|]+?) \((\d+) ING\)\s*\|/))) {
      const nome = k[1];
      // in Mishima e Fratellanza la riga dice solo il nome del corredo: la voce è quella del catalogo aperto
      const catalogoAperto = inAttesa.catalogo;
      const id = CORREDI_PER_CATALOGO[catalogoAperto]?.[nome]
        ?? (/^(mishima|fratellanza)$/.test(catalogoAperto ?? '') && nome !== 'Consultazione occultistica' ? `${nome.toLowerCase().replace(/\s+/g, '-')}-${catalogoAperto}` : undefined);
      const suo = id ? { id } : {};
      dispositivo(nome, k[2], 'Media', { aggancio: false, ...suo });
      return;
    }
    if ((k = r.match(/Tutti e cinque i corredi sono di taglia (\w+) e privi di aggancio diretto\. Valigetta investigativa e corredo da artificiere occupano (\d+) ING ciascuno\. Corredo d.intrusione, kit di controsorveglianza e kit trauma occupano (\d+) ING ciascuno/))) {
      for (const nome of ['Valigetta investigativa Capitol', 'Corredo da artificiere Capitol']) dispositivo(nome, k[2], k[1], { aggancio: false });
      for (const nome of ['Corredo d’intrusione Capitol', 'Kit di controsorveglianza Capitol', 'Kit trauma Capitol']) dispositivo(nome, k[3], k[1], { aggancio: false });
      return;
    }
    if ((k = r.match(/Il jetpack riposto occupa (\d+) ING \(taglia (\w+)\)/))) { dispositivo('Propulsore d’assalto Banshee', k[1], k[2]); return; }
    if ((k = r.match(/il Paracadute di emergenza Capitol occupa (\d+) ING \(taglia (\w+)\) e il Paracadute tattico Airborne (\d+) ING \(taglia (\w+)\)/))) {
      dispositivo('Paracadute di emergenza Capitol', k[1], k[2]); dispositivo('Paracadute tattico Airborne', k[3], k[4]); return;
    }
    if ((k = r.match(/il telaio completo dell.APE Capitol occupa (\d+) ING \(taglia (\w+)\) ed è privo di aggancio diretto/))) { dispositivo('APE Capitol', k[1], k[2], { aggancio: false }); return; }
    if ((k = r.match(/il Jet-Chute Pile Driver occupa (\d+) ING \(taglia (\w+)\)/))) { dispositivo('Jet-Chute Pile Driver', k[1], k[2]); return; }
    if ((k = r.match(/il telaio con il NEC Rosso 10 installato occupa (\d+) ING \(taglia (\w+)\)/))) { dispositivo('Iron Mastiff', k[1], k[2]); return; }
    if (/Tutti e cinque i moduli sono privi di aggancio diretto a cintura/.test(r)) { inAttesa.moduliIas = true; return; }
    if (inAttesa.moduliIas && (k = r.match(/^\|\s*((?:IAS\d+|Smorzatore)[^|(]+?) \((\d+) ING, taglia (\w+)\)\s*\|/))) { dispositivo(k[1], k[2], k[3], { aggancio: false }); return; }
    if ((k = r.match(/Da riposto, il corredo completo occupa (\d+) ING \(taglia (\w+)\) ed è privo di aggancio diretto\. I 5 ING comprendono il kit trauma/))) {
      dispositivo('Corredo di assistenza Dr. Diana', k[1], k[2], { aggancio: false }); return;
    }
    if ((k = r.match(/il telaio con la CEC Rossa installata occupa (\d+) ING \(taglia (\w+)\)/))) { dispositivo('Cuirassier Attila', k[1], k[2]); return; }
    if ((k = r.match(/^Modulo robotico con un pacco.*Il generatore con il pacco installato occupa (\d+) ING \(taglia (\w+)\)/))) { dispositivo('Generatore di risonanza RF366', k[1], k[2]); return; }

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
    // Howler e Rainy Dayer sono armi a distanza che il catalogo tiene fra i dispositivi
    const file = r.file ?? r.famiglie.split('+').flatMap((f) => [...FILE_DELLE_FAMIGLIE[f], ...(f === 'distanza' ? ['corredi_dispositivi'] : [])]);
    const candidate = voci.filter((v) => file.includes(v.file));
    let t = r.id ? { voci: candidate.filter((v) => v.id === r.id), motivo: `nessuna voce ${r.id}` } : abbina(r.nome, candidate, r.prefissi);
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
    for (const v of trovate) daRappresentare.push({ ...g, famiglia: g.nome, rif: v.rif, nome: v.nome });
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
  for (const file of [...Object.values(FILE_DELLE_FAMIGLIE).flat(), ...FILE_EQUIPAGGIAMENTO]) {
    const percorso = join(dir, `${file}.json`);
    const grezzo = readFileSync(percorso, 'utf8');
    const d = JSON.parse(grezzo);
    const prima = JSON.stringify(d);
    for (const o of d.oggetti) {
      const x = esito.dati.get(`${file}:${o.id}`);
      const miei = o.tipo === 'scudo' ? ['ing', 'ing_gruppo', 'aggancio'] : ['ing', 'ing_gruppo', 'taglia', 'aggancio'];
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

// ---------------------------------------------------------------------------------------------------------------
// Lotto 284 (ingombri, 3 di 5): le dotazioni del Manuale dell’Equipaggiamento 0.46 (tabelle «ING» e tre paragrafi
// del cap. 2). Contenitori, cinture, zaini, borse, sacche e custodie comuni restano fuori (A.333–A.335).
// «1 ING ogni N pezzi» si scrive come `ing_gruppo { ing, pezzi, famiglia }`: solo un dato, nessuno lo conta.

export const FILE_EQUIPAGGIAMENTO = ['dotazioni_personali', 'esplorazione', 'comunicazione', 'strumenti_professionali',
  'sanitario', 'nec', 'artefatti', 'impianti', 'manufatti_lunari'];

// Lo stesso nome di riga vale per cataloghi diversi: decide il catalogo sotto cui sta la tabella.
export const CORREDI_PER_CATALOGO = {
  capitol: {
    'Ricognizione Rangers': 'corredo-da-ricognizione-rangers', 'Sopravvivenza ambientale': 'corredo-di-sopravvivenza-ambientale-capitol',
    'Assalto verticale': 'corredo-da-assalto-verticale-capitol', 'Operazioni subacquee': 'corredo-per-operazioni-subacquee',
    'Manutenzione da campo': 'corredo-di-manutenzione-da-campo',
  },
  imperial: {
    'Corredo di sopravvivenza ambientale': 'corredo-di-sopravvivenza-ambientale-imperial',
    'Corredo da assalto verticale': 'corredo-da-assalto-verticale-imperial',
  },
};

export const testoEquipaggiamento = () => {
  const v = voce('equipaggiamento');
  return testoEdizione('equipaggiamento', v.recepimento_in_attesa?.versione ?? v.versione);
};

// Le intestazioni delle tabelle con l’ingombro, censite: una nuova compare nel referto, non si indovina.
const INTESTAZIONI_ING = [
  ['Dotazione riposta', 'ING', 'Taglia'],
  ['§', 'Dotazione riposta', 'ING', 'Taglia'],
  ['§', 'Ricambio confezionato', 'ING', 'Taglia'],
  ['Dotazione', 'Quantità', 'ING per pezzo', 'Taglia', 'ING riposti'],
  ['Dotazione', 'ING', 'Taglia', 'Collocazione'],
  ['Elemento trasportato', 'ING', 'Taglia', 'Riferimento'],
  ['Oggetto', 'ING da riposto', 'Taglia', 'Aggancio o trasporto'],
];

const cella = (s) => pulisci(s.replace(/^\t/, ''));

/** Le righe delle tabelle: [{ nome, ing (testo), taglia, riga }] e quello che non si è letto. */
export function righeTabelle(testo) {
  const t = testo.split(/\r?\n/);
  const righe = [], scarti = [];
  for (let i = 1; i < t.length; i++) {
    if (!t[i].startsWith('\t') || t[i - 1].startsWith('\t')) continue;
    let fine = i;
    while (fine + 1 < t.length && t[fine + 1].startsWith('\t') && t[fine + 1].trim()) fine++;
    const celle = [cella(t[i - 1]), ...t.slice(i, fine + 1).map(cella)];
    const da = i; i = fine;
    if (!celle.some((c) => /^ING\b/.test(c))) continue;
    const h = INTESTAZIONI_ING.find((x) => x.every((c, k) => celle[k] === c));
    if (!h) { scarti.push({ nome: celle.slice(0, 5).join(' | '), riga: da, motivo: 'intestazione non censita' }); continue; }
    const col = (re) => h.findIndex((c) => re.test(c));
    const [kNome, kIng, kTg] = [col(/^(Dotazione riposta|Dotazione|Ricambio confezionato|Elemento trasportato|Oggetto)$/), col(/^ING( per pezzo| da riposto)?$/), col(/^Taglia$/)];
    for (let p = h.length; p < celle.length; p += h.length) {
      const r = celle.slice(p, p + h.length);
      const riga = da + p; // riga (1-based) della prima cella
      if (r.length < h.length) { scarti.push({ nome: r.join(' | '), riga, motivo: 'riga spaiata' }); continue; }
      righe.push({ nome: r[kNome], ing: r[kIng], taglia: r[kTg], riga });
    }
  }
  return { righe, scarti };
}

const E = 'esplorazione', C = 'comunicazione', S = 'sanitario', T = 'strumenti_professionali', D = 'dotazioni_personali';
const in_ = (file, id) => [`${file}:${id}`];
const colori = (base) => ['rosso', 'blu', 'verde'].map((c) => `nec:${base}-${c}`);
const inizia = (p) => (v) => v.id.startsWith(p);

// Nome della riga del manuale → voci del catalogo, una per una. Senza una riga qui vale solo il nome identico.
export const CORRISPONDENZE_EQUIPAGGIAMENTO = {
  'Materassino isolante arrotolato': in_(E, 'materassino-isolante'),
  'Telo da campo ripiegato': in_(E, 'telo-da-campo'),
  'Corredo da cucina da campo, con fornello, stoviglie e NEC Rosso 10': in_(E, 'corredo-da-cucina-da-campo'),
  'NEC Rosso 10 di ricambio': ['nec:nec-rosso-10'],
  'Depuratore portatile con primo filtro': in_(E, 'depuratore-portatile'),
  'Corredo da assalto verticale con corda da 20 Q': in_(E, 'corredo-da-assalto-verticale'),
  'Respiratore autonomo con prima bombola': in_(E, 'respiratore-autonomo'),
  'Tuta anticontaminazione ripiegata': in_(E, 'tuta-anticontaminazione'),
  'Decontaminante personale da 1 dose': in_(E, 'decontaminante-personale'),
  'Erogatore ricaricabile con cartuccia da 5 dosi': in_(E, 'erogatore-decontaminante-ricaricabile'),
  'Cartuccia decontaminante di ricambio da 5 dosi': in_(E, 'cartuccia-di-decontaminante'),
  'Scala telescopica chiusa': in_(E, 'scala-telescopica'),
  'Passerella pieghevole chiusa': in_(E, 'passerella-pieghevole'),
  'Verricello portatile Chroma con dotazione di serie': in_(E, 'verricello-portatile-chroma'),
  'Barella pieghevole chiusa': in_(E, 'barella-pieghevole'),
  'Estintore personale monouso': in_(E, 'estintore-personale'),
  'Estintore ricaricabile da 5 dosi': in_(E, 'estintore-ricaricabile'),
  'Ricambio estintore da 5 dosi': in_(E, 'ricambio-estintore'),
  'Nastro tecnico, rotolo da 5 applicazioni': in_(E, 'nastro-tecnico'),
  'Toppe pressurizzate, confezione da 5': in_(E, 'toppe-pressurizzate'),
  'Applicatore di schiuma da 5 dosi': in_(E, 'applicatore-di-schiuma'),
  'Ricambio schiuma da 5 dosi': in_(E, 'ricambio-schiuma'),
  'Tuta extraveicolare con 2 bombole e dotazione di serie': in_(E, 'tuta-extraveicolare'),
  'Riparo pressurizzato ripiegato con 4 bombole e dotazione di serie': in_(E, 'riparo-pressurizzato'),
  'Calzature magnetiche, al paio': in_(E, 'calzature-magnetiche'),

  'Stazione radio portatile con antenna riposta': in_(C, 'stazione-radio-portatile'),
  'Visore notturno autonomo': in_(C, 'visore-notturno'),
  'Visore termico autonomo': in_(C, 'visore-termico'),
  'Kit di videosorveglianza con videocamera e monitor': in_(C, 'kit-di-videosorveglianza'),
  'Kit di allarme perimetrale con filamento, sensore e avvisatore': in_(C, 'kit-di-allarme-perimetrale'),
  'Modulo di cifratura riposto separatamente': in_(C, 'modulo-di-cifratura'),
  'Rilevatore di sorveglianza elettronica con antenna e sonda': in_(C, 'rilevatore-di-sorveglianza'),

  'Corredo di manutenzione da campo con diagnostica e NEC Verde 3': ['corredi_dispositivi:corredo-di-manutenzione-da-campo'],
  'Postazione di lavoro specializzata smontata': in_(T, 'postazione-di-lavoro-specializzata'),
  'Kit di campionamento con contenitori': in_(T, 'kit-di-campionamento'),
  'Corredo di analisi da campo con NEC Verde 3': in_(T, 'corredo-di-analisi-da-campo'),
  'Laboratorio da campo specializzato smontato': in_(T, 'laboratorio-da-campo-specializzato'),
  'NEC singolo da 1 carica': ['nec:nec-rosso-1', 'nec:nec-blu-1', 'nec:verde-compatto'],
  'NEC singolo da 3 cariche': ['nec:nec-rosso-3', 'nec:nec-blu-3', 'nec:verde-standard'],
  'NEC singolo da 5 cariche': ['nec:rosso-standard', 'nec:blu-standard', 'nec:nec-verde-5'],
  'NEC singolo da 10 cariche': ['nec:nec-rosso-10', 'nec:nec-blu-10', 'nec:nec-verde-10'],
  'Pacco da 20 cariche (2 NEC 10)': colori('pacco-20'),
  'Pacco da 30 cariche (3 NEC 10)': colori('pacco-30'),
  CEC: colori('cec'), MEC: colori('mec'), BEC: colori('bec'),
  'Telo mimetico personale ripiegato': in_(T, 'telo-mimetico-personale'),
  'Rete mimetica da campo ripiegata': in_(T, 'rete-mimetica-da-campo'),
  'Utensile laser da taglio e saldatura con occhiali e NEC Rosso 5': in_(T, 'utensile-laser-da-taglio-e-saldatura'),
  'Analizzatore alimentare portatile con 10 test e NEC Verde 3': in_(T, 'analizzatore-alimentare-portatile'),

  'Kit di pronto soccorso Professionale / Kit trauma (5 applicazioni)': in_(S, 'kit-di-pronto-soccorso-professionale'),
  'Ricarica del kit Standard (5 applicazioni)': in_(S, 'ricarica-kit-di-pronto-soccorso-standard'),
  'Ricarica del kit Professionale (5 applicazioni)': in_(S, 'ricarica-kit-di-pronto-soccorso-professionale'),
  'Cartuccia sanitaria Emostatica': in_(S, 'cartuccia-emostatica'),
  'Cartuccia sanitaria Coagulante': in_(S, 'cartuccia-coagulante'),
  'Cartuccia sanitaria Curativa': in_(S, 'cartuccia-curativa'),
  'Cartuccia sanitaria Stabilizzante': in_(S, 'cartuccia-stabilizzante'),
  'UMC Passiva smontata (5 alloggiamenti)': in_(S, 'umc-passiva'),
  'UMC Attiva smontata (10 alloggiamenti)': in_(S, 'umc-attiva'),
  'UMC Automatica smontata (10 alloggiamenti)': in_(S, 'umc-automatica'),
  'Contenitore di ricambio per spray (5 dosi)': in_(S, 'contenitore-di-ricambio-spray-rimarginante'),
  'Set chirurgico di ricambio': in_(S, 'cartuccia-chirurgica'),
  'Cartuccia chirurgica di ricambio': in_(S, 'cartuccia-chirurgica'),
  'Postazione medica da campo smontata (scanner, strumenti e 5 set compresi)': in_(S, 'postazione-medica-da-campo'),
  'Antidoto specifico in monodose': in_(S, 'antidoto-specifico'),
  'Cartuccia di antidoto specifico': in_(S, 'antidoto-specifico'),
  'Farmaco terapeutico specifico in monodose': in_(S, 'farmaco-terapeutico-specifico'),
  'Cartuccia di farmaco terapeutico specifico': in_(S, 'farmaco-terapeutico-specifico'),
  'Naniti medici (1 dose in cartuccia)': in_(S, 'naniti-medici'),
  'Ricarica nutritiva sanitaria (confezione da 2,5 kg)': in_(S, 'ricarica-nutritiva-sanitaria'),

  'Corredo di sopravvivenza ambientale (tutti gli ambienti)': in_(E, 'corredo-di-sopravvivenza-ambientale'),
  'Abiti comuni con calzature': in_(D, 'abiti-comuni'),
  'Borraccia da un litro, piena': in_(D, 'borraccia-da-un-litro'),
  'Corredo personale per igiene e piccoli rammendi': in_(D, 'corredo-personale'),
  'Utensile multiuso chiuso': in_(D, 'utensile-multiuso'),

  'Jetpack Banshee di Pablo': ['corredi_dispositivi:propulsore-d-assalto-banshee'],
  'Modulo al plasma Banshee': ['armi_distanza_corporative:modulo-al-plasma-banshee'],
  'Paracadute di emergenza Capitol': ['corredi_dispositivi:paracadute-di-emergenza-capitol'],
  'Pacco di volo di scorta (2 NEC Rossi da 10)': ['nec:pacco-20-rosso'],
  'NEC Rosso da 10 di scorta per il modulo': ['nec:nec-rosso-10'],
  'Corredo artigianale Professionale del mestiere pertinente': in_(T, 'corredo-artigianale-professionale'),

  'Schegge instabili sciolte': inizia('scheggia-'), 'Schegge instabili': inizia('scheggia-'),
  'Batteria Mistica o Batteria Matrice finita': inizia('batteria-'), 'Batteria Mistica o Batteria Matrice': inizia('batteria-'),
  'Pietra di Luna attiva da 5, 10 o 15 PM': ['manufatti_lunari:pietra-di-luna-5-pm', 'manufatti_lunari:pietra-di-luna-10-pm', 'manufatti_lunari:pietra-di-luna-15-pm'],
  'Pergamene mistiche dei sei tipi del §10.8': inizia('pergamena-'),
  'Spada lunare d’osso e Spada dei Tre Riflessi': ['manufatti_lunari:spada-lunare-d-osso', 'manufatti_lunari:spada-dei-tre-riflessi'],
  'Zaino del Silenzio vuoto e ripiegato': in_(D, 'zaino-del-silenzio'),
  'Guanti da Combattimento Mistico di Lucas': ['artefatti:guanti-da-combattimento-mistico'],
  'CyberArmi attuali, disattivate': (v) => v.id.startsWith('cyberarma'),
  'Hachimaki della Disciplina Interiore ripiegata': ['artefatti:hachimaki-della-disciplina-interiore'],
  'Collana di papiro dei Mutanti': ['manufatti_lunari:collana-di-papiro-dei-mutanti'],
};
// Gli impianti: la riga vale per il modello standard e per il CYBERTRONIC (§7).
for (const [riga, id] of [
  ['Interfaccia neurale', 'interfaccia-neurale'], ['Potenziamento visivo', 'potenziamento-visivo'], ['Visione notturna', 'visione-notturna'],
  ['Visione termica', 'visione-termica'], ['Potenziamento uditivo', 'potenziamento-uditivo'], ['Braccio sostitutivo', 'braccio-sostitutivo'],
  ['Braccio potenziato', 'braccio-potenziato'], ['Gamba sostitutiva', 'gamba-sostitutiva'], ['Filtro respiratorio impiantato', 'filtro-respiratorio-impiantato'],
  ['Filtro ematico', 'filtro-ematico'], ['Termoregolatore interno', 'termoregolatore-interno'], ['Rinforzo sottocutaneo', 'rinforzo-sottocutaneo'],
  ['Acceleratore dei riflessi', 'acceleratore-dei-riflessi'], ['Coordinatore offensivo', 'coordinatore-offensivo'], ['Coordinatore difensivo', 'coordinatore-difensivo'],
  ['Comunicatore impiantato', 'comunicatore-impiantato'], ['Registratore audiovisivo impiantato', 'registratore-audiovisivo-impiantato'],
  ['Microattrezzi integrati', 'microattrezzi-integrati'], ['Iniettore sanitario impiantato', 'iniettore-sanitario-impiantato'],
  ['Iniettore sanitario d’emergenza', 'iniettore-sanitario-d-emergenza'], ['Processore neurale di Abilità', 'processore-neurale-di-abilita'],
  ['Gambe potenziate in coppia', 'gambe-potenziate-in-coppia'],
]) CORRISPONDENZE_EQUIPAGGIAMENTO[riga] = [`impianti:${id}`, `impianti:${id}-cybertronic`];
CORRISPONDENZE_EQUIPAGGIAMENTO['Chip Assistenza e Competenza avanzata, anche misti'] = inizia('chip-');

// Righe che non si assegnano, con il perché.
export const RIGHE_ESCLUSE = {
  'Zaino grande vuoto e ripiegato': 'contenitore: lotto successivo (A.333)',
  'Cintura da Lavoro vuota e arrotolata': 'contenitore: lotto successivo (A.333)',
  'Valigetta investigativa SIA': 'il catalogo ha la voce ASA: le sigle non si scambiano (A.284, A.295)',
  'Strumento musicale acustico o elettronico in custodia compatta': 'ambiguo: il catalogo non distingue la custodia compatta da quella lunga',
  'Strumento musicale acustico o elettronico in custodia lunga': 'ambiguo: il catalogo non distingue la custodia compatta da quella lunga',
  'Zaino del Silenzio stivato con la corazza': 'è lo stato con la corazza dentro, non l’ingombro della voce',
};

// Famiglia di chi va a gruppi: i pezzi di una famiglia si sommano prima di arrotondare.
const FAMIGLIE_PER_RIGA = [
  [/^(Cartuccia sanitaria|Antidoto|Farmaco|Naniti|Cartuccia di antidoto|Cartuccia di farmaco)/, 'dosi sanitarie'],
  [/^Chip /, 'chip'], [/^Schegge/, 'schegge instabili'], [/^Pergamene/, 'pergamene'], [/^Quadrelli/, 'quadrelli lunari d’osso'],
];

// Agganci scritti in prosa (o nella colonna «Aggancio»): la frase deve esserci nel manuale, o non si scrive niente.
export const AGGANCI_DICHIARATI = [
  [['dotazioni_personali:borraccia-da-un-litro'], 'cintura', 'La borraccia da un litro occupa 1 ING di taglia Media ed è agganciabile alla cintura'],
  [['comunicazione:comunicatore-personale', 'comunicazione:comunicatore-da-squadra', 'comunicazione:rilevatore-ambientale'], 'cintura', 'il comunicatore da squadra e il rilevatore ambientale sono agganciabili alla cintura'],
  [['strumenti_professionali:terminale-palmare'], 'cintura', 'Il terminale palmare è agganciabile alla cintura'],
  [['sanitario:kit-di-pronto-soccorso-standard'], 'cintura', 'Il kit Standard è agganciabile alla cintura'],
  [['sanitario:pistola-sanitaria'], 'fondina', 'La Pistola sanitaria si porta nella propria fondina'],
  [['artefatti:pietra-della-vigilanza'], false, 'la Pietra occupa 1 ING (taglia Piccola) ed è priva di aggancio diretto'],
  [['artefatti:guanti-da-combattimento-mistico'], false, 'La coppia è priva di aggancio diretto a cintura'],
  [['artefatti:hachimaki-della-disciplina-interiore'], false, 'la fascia occupa 1 ING (taglia Piccola) ed è priva di aggancio diretto'],
  [['artefatti:tomo-dei-guardiani'], false, 'il Tomo occupa 3 ING (taglia Media) ed è privo di aggancio diretto'],
  [['artefatti:scrigno-del-primo-giuramento'], false, 'nel vano interno dello Zaino Tattico, che occupa per intero. È privo di aggancio diretto'],
  [['dotazioni_personali:custodia-del-silenzio'], 'cintura', 'La Custodia del Silenzio è agganciabile alla cintura'],
  [['dotazioni_personali:cofanetto-del-silenzio'], false, 'Il Cofanetto del Silenzio occupa 2 ING (taglia Media) sia vuoto sia con l’anello e l’amuleto riposti. È privo di aggancio diretto'],
  [['manufatti_lunari:collana-di-papiro-dei-mutanti'], false, 'la collana completa delle tre schegge occupa 1 ING (taglia Piccola) ed è priva di aggancio diretto'],
  [['manufatti_lunari:pugnale-lunare-d-osso', 'manufatti_lunari:spada-lunare-d-osso', 'manufatti_lunari:spada-dei-tre-riflessi'], 'fodero', 'Fodero su un aggancio compatibile'],
  [['manufatti_lunari:balestra-d-osso'], 'cinghia', 'Cinghia su un aggancio compatibile'],
];
const IMPIANTI_SENZA_AGGANCIO = 'Nessuno dispone di un aggancio diretto';

const PROSA = [
  [/Torcia elettrica, lampada frontale e bastoncino luminoso occupano ciascuno (\d+) ING di taglia (\w+)\. La lanterna elettrica occupa (\d+) ING di taglia (\w+)/,
    (m) => [...['Torcia elettrica', 'Lampada frontale', 'Bastoncino luminoso'].map((n) => [n, m[1], m[2]]), ['Lanterna elettrica', m[3], m[4]]]],
  [/Gli abiti comuni, gli abiti eleganti e il completo per caldo estremo occupano (\d+) ING ciascuno\. Gli abiti da viaggio occupano (\d+) ING, il completo invernale (\d+) ING e il poncho impermeabile ripiegato (\d+) ING\. Tutti sono di taglia (\w+)/,
    (m) => [['Abiti comuni', m[1], m[5]], ['Abiti eleganti', m[1], m[5]], ['Completo per caldo estremo', m[1], m[5]], ['Abiti da viaggio', m[2], m[5]], ['Completo invernale', m[3], m[5]], ['Poncho impermeabile', m[4], m[5]]]],
  [/L.accendino e l.utensile multiuso chiuso occupano ciascuno (\d+) ING di taglia (\w+)\. Il corredo personale per igiene e rammendo occupa (\d+) ING di taglia (\w+)/,
    (m) => [['Accendino', m[1], m[2]], ['Utensile multiuso', m[1], m[2]], ['Corredo personale', m[3], m[4]]]],
];

export function catalogoEquipaggiamento(dir = DIR) {
  const voci = [];
  for (const file of [...FILE_EQUIPAGGIAMENTO, ...FILE_DELLE_FAMIGLIE.dispositivi, 'armi', 'armi_distanza', 'armi_corporative', 'armi_distanza_corporative']) {
    const d = JSON.parse(readFileSync(join(dir, `${file}.json`), 'utf8'));
    for (const o of d.oggetti) voci.push({ rif: `${file}:${o.id}`, file, ...o });
  }
  return voci;
}

export function leggiEquipaggiamento(testo = testoEquipaggiamento(), voci = catalogoEquipaggiamento()) {
  const { righe, scarti } = righeTabelle(testo);
  const linee = testo.split(/\r?\n/).map(pulisci);
  const piatto = linee.join('\n');
  linee.forEach((r, i) => {
    for (const [re, fai] of PROSA) {
      const m = r.match(re);
      if (m) for (const [nome, ing, tg] of fai(m)) righe.push({ nome, ing, taglia: tg, riga: i + 1 });
    }
  });
  const dati = new Map(), contese = new Set(), nonTrovate = [...scarti], daRappresentare = [];
  const cerca = (nome) => {
    const dichiarate = CORRISPONDENZE_EQUIPAGGIAMENTO[nome];
    if (typeof dichiarate === 'function') return { voci: voci.filter(dichiarate) };
    if (dichiarate) return { voci: voci.filter((v) => dichiarate.includes(v.rif)) };
    for (const forma of [nome, nome.replace(/\([^)]*\)/g, ' ')]) {
      const trovate = voci.filter((v) => chiave(v.nome) === chiave(forma));
      if (trovate.length === 1) return { voci: trovate };
      if (trovate.length > 1) return { voci: [], motivo: `ambiguo: ${trovate.map((v) => v.rif).join(', ')}` };
    }
    return { voci: [], motivo: 'nessuna voce con questo nome' };
  };
  for (const r of righe) {
    const no = (motivo) => nonTrovate.push({ nome: r.nome, ing: r.ing, riga: r.riga, motivo });
    if (RIGHE_ESCLUSE[r.nome]) { no(RIGHE_ESCLUSE[r.nome]); continue; }
    const t = cerca(r.nome);
    if (!t.voci.length) { no(t.motivo ?? 'nessuna voce con questo nome'); continue; }
    const perPezzo = r.ing.match(/^(\d+)¹?(?: (?:ciascuna|la coppia|per [^,]+))?$/);
    const gruppo = r.ing.match(/^(\d+) ogni (?:\d+[–-])?(\d+)¹?(?: .*)?$/);
    if (!perPezzo && !gruppo) { daRappresentare.push({ nome: r.nome, testo: r.ing, riga: r.riga, rif: t.voci.map((v) => v.rif) }); continue; }
    const tg = taglia(r.taglia);
    const d = gruppo
      ? { ing_gruppo: { ing: Number(gruppo[1]), pezzi: Number(gruppo[2]), famiglia: FAMIGLIE_PER_RIGA.find(([re]) => re.test(r.nome))?.[1] }, ...(tg ? { taglia: tg } : {}), riga: r.riga }
      : { ing: Number(perPezzo[1]), ...(tg ? { taglia: tg } : {}), riga: r.riga };
    for (const v of t.voci) unisci(dati, v.rif, d, contese, (prima) => no(`due valori diversi per ${v.rif} (righe ${prima.riga} e ${r.riga})`));
  }
  for (const [rifs, aggancio, frase] of AGGANCI_DICHIARATI) {
    if (!piatto.includes(frase)) { nonTrovate.push({ nome: frase, riga: 0, motivo: 'la frase dell’aggancio non è nel manuale' }); continue; }
    for (const rif of rifs) if (dati.has(rif)) dati.set(rif, { ...dati.get(rif), aggancio });
  }
  if (piatto.includes(IMPIANTI_SENZA_AGGANCIO)) for (const [rif, d] of dati) if (rif.startsWith('impianti:')) dati.set(rif, { ...d, aggancio: false });
  for (const rif of contese) dati.delete(rif);
  return { dati, nonTrovate, daRappresentare, voci };
}

// Due righe che dicono la stessa voce devono dire lo stesso: altrimenti la voce non si scrive.
function unisci(dati, rif, d, contese, avvisa) {
  const prima = dati.get(rif);
  if (!prima) { dati.set(rif, d); return; }
  const diverso = prima.ing !== d.ing || JSON.stringify(prima.ing_gruppo) !== JSON.stringify(d.ing_gruppo) || (prima.taglia && d.taglia && prima.taglia !== d.taglia);
  if (diverso) { contese.add(rif); avvisa(prima); return; }
  dati.set(rif, { ...d, ...prima });
}

// La famiglia di un gruppo degli Armamenti: i due dardi chimici si sommano insieme (§7.20), il resto per nome.
const famigliaDi = (nome) => (/^Dardo (stordente|sedativo)$/.test(nome) ? 'dardi chimici' : chiave(nome));

// Gli Armamenti e l’Equipaggiamento insieme: quello che `scrivi` mette nelle voci.
export function leggiTutto({ armamenti, equipaggiamento } = {}) {
  const a = leggiIngombri(armamenti ?? testoManuale('armamenti'));
  const e = leggiEquipaggiamento(equipaggiamento ?? testoEquipaggiamento());
  const dati = new Map(a.dati);
  const contese = new Set(), conflitti = [];
  for (const g of a.daRappresentare.filter((x) => x.rif)) {
    const d = { ing_gruppo: { ing: g.ing, pezzi: g.pezzi, famiglia: famigliaDi(g.famiglia) }, ...(g.taglia ? { taglia: g.taglia } : {}), riga: g.riga };
    unisci(dati, g.rif, d, contese, (prima) => conflitti.push({ rif: g.rif, prima, dopo: d }));
  }
  for (const [rif, d] of e.dati) unisci(dati, rif, d, contese, (prima) => conflitti.push({ rif, prima, dopo: d }));
  for (const rif of contese) dati.delete(rif);
  return { dati, conflitti, armamenti: a, equipaggiamento: e };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  fermaSeSconosciuti(process.argv.slice(2), ['scrivi'], 'tools/importa-ingombri.mjs');
  const esito = leggiIngombri();
  console.log(quadro(esito));
  const tutto = leggiTutto();
  console.log(`\nEquipaggiamento: ${tutto.equipaggiamento.dati.size} voci; in tutto ${tutto.dati.size}; conflitti fra i due manuali: ${tutto.conflitti.length}`);
  for (const x of tutto.conflitti) console.log('  ', x.rif, JSON.stringify(x.prima), JSON.stringify(x.dopo));
  for (const x of tutto.equipaggiamento.nonTrovate) console.log(`  E riga ${x.riga} · ${x.nome}${x.ing ? ` (${x.ing})` : ''} · ${x.motivo}`);
  for (const x of tutto.equipaggiamento.daRappresentare) console.log(`  E riga ${x.riga} · da rappresentare: ${x.nome} · ${x.testo}`);
  console.log(`\nNon trovate (${esito.nonTrovate.length}):`);
  for (const x of esito.nonTrovate) console.log(`  riga ${x.riga} · ${x.nome}${x.ing ? ` (${x.ing} ING)` : ''} · ${x.motivo}`);
  console.log(`\nDa rappresentare (${esito.daRappresentare.length}):`);
  for (const g of esito.daRappresentare) console.log(`  riga ${g.riga} · ${g.rif ?? `(senza voce) ${g.nome}`} · ${g.ing} ING ogni ${g.pezzi}${g.taglia ? `, taglia ${g.taglia}` : ''}`);
  console.log(`\nSenza ingombro (${esito.senzaIngombro.length}):`);
  console.log(esito.senzaIngombro.map((x) => `  ${x.rif} · ${x.motivo}`).join('\n'));
  if (process.argv.includes('--scrivi')) { scrivi(tutto); console.log('\nScritto.'); }
}
