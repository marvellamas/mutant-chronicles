// Validatore dei dati delle regole (data/*.json).
// Controlla gli invarianti dei manuali e restituisce errori leggibili: file, chiave, problema.
// Non lancia eccezioni: un file malformato produce errori, non un crash.
import { voceCatalogo } from './veicoli-risolvi.js';
import { validaTabelleConsultazione } from './validate-tabelle.js';
import { TIPI as TIPI_EQUIP, STATI } from './equipaggiamento.js';
import { FILE_MAPPA } from './mappa/scena.js';
import { erroreMenu, erroreStrumenti } from './mappa/menu.js';
import { erroreDatiSovrapposizioni } from './mappa/sovrapposizioni.js';
import { erroreDatiMuriLinee } from './mappa/muri-linee.js';

// Invarianti strutturali dei manuali. I valori numerici "di gioco" stanno in regole.json;
// qui restano solo le forme fisse descritte dai paragrafi citati.
const NUM_CARATTERISTICHE = 6; // §2.1
const ABILITA_CORPORAZIONE = 4; // §2.9: +1 a quattro Abilità
const SPECIALIZZAZIONI_CLASSE = 2; // §3.1
const ABILITA_CLASSE = 5; // §3.1
const GRADI_TALENTI_FISSI = [1, 3, 5]; // §3.2
const TALENTI_A_SCELTA = 5; // §3.2
const SPECIALIZZAZIONE_COMUNE = 'Comune'; // §3.2 (Giocatore 0.54): due opzioni per Indirizzo di Classe, una Comune

const isIntero = (v) => Number.isInteger(v);
const isTesto = (v) => typeof v === 'string' && v.trim() !== '';
const isOggetto = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

// 27/10/2026 (lotto 129): un Talento, una Specializzazione/Maestria o il vantaggio di un Addestramento usabile solo un
// certo numero di volte (src/usi-talenti.js). Lotto 175: le sei frequenze del Giocatore 0.54 §3.2 (regole.json →
// frequenze), al posto dei tre «ambiti»; `per` facoltativo (Hacker: «per ciascun sistema»).
const FREQUENZE_USO = ['combattimento', 'sessione', 'giorno', 'settimana', 'scena', 'capitolo'];
function validaUsi(F, k, usi, err) {
  if (usi === undefined) return;
  if (!isOggetto(usi) || !FREQUENZE_USO.includes(usi.frequenza) || !isIntero(usi.quantita) || usi.quantita < 1) {
    err(F, `${k}.usi`, `serve { frequenza: ${FREQUENZE_USO.join('|')}, quantita: intero ≥ 1, per? }`);
  } else if (usi.per !== undefined && !isTesto(usi.per)) err(F, `${k}.usi.per`, 'testo atteso: che cosa si conta a parte («sistema»)');
  else if (usi.ambito !== undefined) err(F, `${k}.usi.ambito`, 'campo sostituito da «frequenza» (lotto 175)');
}
const isTodo = (v) => typeof v === 'string' && v.startsWith('TODO(');

const FILE_VALIDATI = ['caratteristiche', 'abilita', 'corporazioni', 'addestramenti', 'classi', 'incantesimi', 'regole',
  'talenti_liberi', 'specializzazioni', 'tecniche_interiori', 'dotazioni', 'formato_nemici', 'bestiario', 'mappa', 'galleria'];

/** Formatta un errore come riga leggibile. */
export function formattaErrore(e) {
  return `${e.file}${e.chiave ? ' › ' + e.chiave : ''}: ${e.problema}`;
}

/**
 * Valida l'insieme dei dati delle regole.
 * @param {object} dati { caratteristiche, abilita, corporazioni, addestramenti, classi, incantesimi, regole,
 *   talenti_liberi, specializzazioni, tecniche_interiori }
 *   ciascuno col contenuto del rispettivo file JSON.
 * @returns {{file: string, chiave: string, problema: string}[]} lista vuota se tutto torna.
 */
export function validaDati(dati) {
  const errori = [];
  const err = (file, chiave, problema) => errori.push({ file: `${file}.json`, chiave, problema });

  if (!isOggetto(dati)) {
    err('(dati)', '', 'nessun dato caricato');
    return errori;
  }

  // Lotto 225 (A.293): la regola che annulla le correzioni alle Abilità dopo l'adeguamento sta nei dati, e deve essere completa
  const AA = dati.regole?.adeguamento_abilita?.annulla_correzioni_abilita;
  if (!isOggetto(AA)) err('regole', 'adeguamento_abilita.annulla_correzioni_abilita', 'manca la regola della A.293 (prefisso, giorno, risposta, motivo)');
  else {
    if (!isTesto(AA.prefisso_chiave) || !AA.prefisso_chiave.endsWith(':')) err('regole', 'adeguamento_abilita.annulla_correzioni_abilita.prefisso_chiave', 'serve un prefisso che finisce con «:» (es. «abilita:»): senza i due punti prenderebbe anche la riga della nota di prima («abilita»)');
    if (!isTesto(AA.giorno) || !/^\d{4}-\d{2}-\d{2}$/.test(AA.giorno)) err('regole', 'adeguamento_abilita.annulla_correzioni_abilita.giorno', 'serve un giorno AAAA-MM-GG');
    if (!isTesto(AA.risposta) || !/^A\.\d+$/.test(AA.risposta)) err('regole', 'adeguamento_abilita.annulla_correzioni_abilita.risposta', 'serve il numero della risposta (A.nnn): un’eccezione senza motivo è una dimenticanza');
    if (!isTesto(AA.motivo)) err('regole', 'adeguamento_abilita.annulla_correzioni_abilita.motivo', 'serve il motivo scritto');
    // lotto 252: il criterio largo (tutte le correzioni di calcolo alle Abilità, non solo quelle del giorno) si dichiara col suo perché
    if (AA.tutte_le_correzioni_di_calcolo !== true) err('regole', 'adeguamento_abilita.annulla_correzioni_abilita.tutte_le_correzioni_di_calcolo', 'dal lotto 252 il criterio è «ogni correzione di calcolo a un’Abilità attiva al momento dell’adeguamento»: un elenco per giorno lascia in piedi la correzione del giorno dopo (il −2 di Dimitri del 23/11)');
    if (AA.tutte_le_correzioni_di_calcolo === true && !isTesto(AA.perche_tutte)) err('regole', 'adeguamento_abilita.annulla_correzioni_abilita.perche_tutte', 'serve il perché del criterio largo: una regola senza il suo motivo, fra sei mesi, qualcuno la restringe');
  }
  // lotto 256: il metro di Davide (VA e punti liberi attesi dopo la correzione), che lo strumento ripete prima di scrivere
  const metro = dati.regole?.adeguamento_abilita?.metro;
  if (!Array.isArray(metro) || !metro.length) err('regole', 'adeguamento_abilita.metro', 'manca il metro di Davide (personaggio, abilita, va, punti_disponibili, fonte): lo strumento della compensazione non avrebbe un numero a cui ripetere il conto');
  else metro.forEach((m, k) => {
    const P = `adeguamento_abilita.metro[${k}]`;
    if (!isTesto(m?.personaggio)) err('regole', `${P}.personaggio`, 'serve il nome (o l’inizio del nome) del personaggio');
    if (!isTesto(m?.abilita) || !(dati.abilita?.abilita ?? []).some((a) => a.nome === m.abilita)) err('regole', `${P}.abilita`, 'serve il nome di un’Abilità dei dati');
    if (!isIntero(m?.va)) err('regole', `${P}.va`, 'serve il VA atteso (intero)');
    if (m?.punti_disponibili !== undefined && !(isIntero(m.punti_disponibili) && m.punti_disponibili >= 0)) err('regole', `${P}.punti_disponibili`, 'intero ≥ 0 atteso');
    if (!isTesto(m?.fonte) || !isTesto(m?.perche)) err('regole', `${P}.fonte`, 'servono la fonte e il perché: un numero senza il suo motivo è una dimenticanza');
  });

  // Lotto 225 (A.291): le Pietre di Luna intere sono tre voci distinte (5, 10, 15 PM), con la SnT per colore del §26.8; il conto si pretende
  // (un controllo verde su zero voci ci ha già ingannato)
  {
    const pietre = (dati.equipaggiamento?.file?.manufatti_lunari?.oggetti ?? []).filter((o) => isOggetto(o?.pietra_di_luna));
    const F = 'equipaggiamento/manufatti_lunari';
    if (dati.equipaggiamento?.file?.manufatti_lunari && pietre.length !== 3) err(F, 'oggetti', `le Pietre di Luna intere sono tre voci distinte (5, 10, 15 PM): ne ho trovate ${pietre.length} (A.291)`);
    const potenze = dati.equipaggiamento?.file?.artefatti?.sintonizzazione?.potenze ?? {};
    for (const o of pietre) {
      const P = o.pietra_di_luna;
      const attese = { 5: 1, 10: 2, 15: 3 }[P.capacita_pm];
      if (!attese) { err(F, `${o.id}.pietra_di_luna.capacita_pm`, 'la capacità è 5, 10 o 15 PM (Magia §26.8)'); continue; }
      for (const c of ['Rosso', 'Blu', 'Verde']) if (P.snt_per_colore?.[c] !== attese) err(F, `${o.id}.pietra_di_luna.snt_per_colore.${c}`, `SnT ${attese} per ${P.capacita_pm} PM (§26.8)`);
      if (P.snt_per_colore?.Bianco !== attese + 1) err(F, `${o.id}.pietra_di_luna.snt_per_colore.Bianco`, `il Bianco Universale costa ${attese + 1} (§26.8)`);
      if (P.snt_per_colore?.Viola !== undefined || (P.colori ?? []).includes('Viola')) err(F, `${o.id}.pietra_di_luna`, 'il Viola non rientra in questa procedura (§26.8)');
      if (o.artefatto?.sintonizzazione !== attese || potenze[o.artefatto?.potenza] !== attese) err(F, `${o.id}.artefatto`, 'l’artefatto di base è quello del colore di SnT più bassa, e la potenza deve dare la stessa SnT (§7.10)');
      if (o.costo !== null && o.costo !== undefined) err(F, `${o.id}.costo`, 'il manuale non dà un prezzo alle Pietre di Luna: «da definire», non un numero inventato (A.291)');
    }
  }
  for (const file of FILE_VALIDATI) {
    if (!isOggetto(dati[file])) err(file, '', 'file mancante o non è un oggetto JSON');
    else if (!isTesto(dati[file].versione_manuale)) err(file, 'versione_manuale', 'campo mancante o vuoto');
  }

  const sigle = validaCaratteristiche(dati.caratteristiche, err);
  const nomiAbilita = validaAbilita(dati.abilita, sigle, err);
  const idSalvezze = (dati.caratteristiche?.salvezze ?? []).map((s) => s?.id);
  validaRegole(dati.regole, err, dati);
  if (dati.regole && dati.abilita) validaEffettiCondizioni(dati, err);
  validaCorporazioni(dati.corporazioni, sigle, nomiAbilita, idSalvezze, dati.caratteristiche, err);
  const nomiAddestramenti = validaAddestramenti(dati.addestramenti, nomiAbilita, idSalvezze, dati.regole, err);
  const macrofamiglie = validaIncantesimi(dati.incantesimi, dati.regole, err);
  validaClassi(dati.classi, nomiAddestramenti, nomiAbilita, macrofamiglie, dati.regole, err);
  validaAvanzamento(dati.regole, err);
  const idSpec = validaSpecializzazioni(dati.specializzazioni, nomiAbilita, err);
  validaTalentiLiberi(dati.talenti_liberi, idSpec, err, (dati.addestramenti?.addestramenti ?? []).map((a) => a.nome), dati.classi?.classi ?? []);
  validaSpecializzazioniPerClasse(dati, idSpec, err);
  validaProgressioneTalenti(dati, err);
  validaTecniche(dati.tecniche_interiori, err);
  validaSintesiTalenti(dati, err);
  validaCircostanza(dati, err);
  validaEquipaggiamento(dati.equipaggiamento, [...nomiAbilita], [...(idSpec ?? [])], err, Object.keys(dati.regole?.chroma?.colori ?? {}).filter((c) => !dati.regole.chroma.colori[c]?.esausto && dati.regole.chroma.colori[c]?.contenitore !== false), Object.keys(dati.regole?.corruzione ?? {}), dati.regole?.prezzi_artefatti?.coefficienti ?? {});
  if (dati.regole?.chroma !== undefined) validaChroma(dati, err);
  if (dati.equipaggiamento?.file) validaNec(dati, err);
  if (dati.equipaggiamento?.file?.artefatti?.consumabili !== undefined) validaConsumabili(dati, err);
  if (dati.equipaggiamento?.file) validaUmanita(dati, err);
  if (dati.regole) validaSchedaDigitale(dati, err);
  if (isOggetto(dati.dotazioni)) validaDotazioni(dati, err);
  if (dati.equipaggiamento?.file?.munizioni?.ricarica !== undefined) validaRicarica(dati, err);
  if (dati.regole?.attacco_distanza !== undefined) validaAttaccoDistanza(dati, err);
  if (dati.regole?.protezioni_rapide !== undefined) validaProtezioniRapide(dati, err);
  // A.116: «richiede la vista» per Abilità (regole.json → illuminazione.richiede_vista)
  const RV = dati.regole?.illuminazione?.richiede_vista;
  if (RV !== undefined) {
    const nomi = new Set((dati.abilita?.abilita ?? []).map((x) => x.nome));
    for (const n of [...Object.keys(RV.predefinite ?? {}), ...(RV.escluse ?? [])]) if (nomi.size && !nomi.has(n)) err('regole', 'illuminazione.richiede_vista', `"${n}" non è un'Abilità`);
    if (!isIntero(RV.buio_va) || RV.buio_va >= 0) err('regole', 'illuminazione.richiede_vista.buio_va', 'intero negativo atteso (Accecato)');
    for (const n of Object.keys(RV.predefinite ?? {})) if ((RV.escluse ?? []).includes(n)) err('regole', 'illuminazione.richiede_vista', `"${n}" è sia predefinita sia esclusa`);
  }
  if (dati.regole?.attacco_ravvicinato !== undefined) validaAttaccoRavvicinato(dati, err);
  if (dati.incantesimi?.incantesimi?.some((i) => i.meccanica)) validaMeccanicaIncantesimi(dati, err);
  if (isOggetto(dati.formato_nemici)) validaFormatoNemici(dati, err);
  if (isOggetto(dati.bestiario)) validaBestiario(dati, err);
  if (isOggetto(dati.veicoli)) { validaVeicoli(dati, err); validaCorpusVeicoli(dati, err); }
  if (isOggetto(dati.mappa)) validaMappa(dati, err);
  if (isOggetto(dati.galleria)) validaGalleria(dati, err);
  if (isOggetto(dati.px_partita)) validaPxPartita(dati, err);
  if (isOggetto(dati.png_generici)) validaPngGenerici(dati, err);
  if (dati.incantesimi?.incantesimi?.length) validaDurateIncantesimi(dati, err);
  validaCorpusIncantesimi(dati, err);
  // durate in Round (Giocatore §8.9.1, §5.18): il Round di attivazione conta o no (src/tecniche.js → fineDurata)
  if (dati.regole?.durate_round !== undefined && typeof dati.regole.durate_round?.round_attivazione_conta !== 'boolean') err('regole', 'durate_round.round_attivazione_conta', 'vero o falso: il Round di attivazione conta nella durata?');

  return errori;
}

/** Elenca i punti marcati TODO(Davide) nei dati, per mostrarli nell'app. */
export function trovaTodo(dati) {
  const trovati = [];
  const visita = (v, percorso) => {
    if (typeof v === 'string' && v.includes('TODO(')) trovati.push({ percorso, testo: v });
    else if (Array.isArray(v)) v.forEach((x, i) => visita(x, `${percorso}[${i}]`));
    else if (isOggetto(v)) {
      for (const [k, x] of Object.entries(v)) {
        if (k.startsWith('TODO(')) {
          // una chiave TODO(...) con una lista di domande: una voce per domanda
          const domande = Array.isArray(x) ? x : [x];
          domande.forEach((d, i) => trovati.push({ percorso: `${percorso}.${k}${Array.isArray(x) ? `[${i}]` : ''}`, testo: String(d) }));
          continue;
        }
        visita(x, `${percorso}.${k}`);
      }
    }
  };
  for (const [file, contenuto] of Object.entries(dati ?? {})) visita(contenuto, `${file}.json`);
  return trovati;
}

// ---------------------------------------------------------------------------

function listaNominata(file, contenuto, campo, err) {
  const lista = contenuto?.[campo];
  if (!Array.isArray(lista)) {
    if (isOggetto(contenuto)) err(file, campo, 'deve essere una lista');
    return [];
  }
  const visti = new Set();
  lista.forEach((x, i) => {
    if (!isOggetto(x) || !isTesto(x.nome ?? x.sigla)) {
      err(file, `${campo}[${i}]`, 'voce senza nome');
      return;
    }
    const n = x.nome ?? x.sigla;
    if (visti.has(n)) err(file, `${campo}[${i}]`, `nome "${n}" duplicato`);
    visti.add(n);
  });
  return lista.filter(isOggetto);
}

function validaCaratteristiche(c, err) {
  if (!isOggetto(c)) return new Set();
  const F = 'caratteristiche';
  const lista = listaNominata(F, c, 'caratteristiche', err);
  if (lista.length !== NUM_CARATTERISTICHE) err(F, 'caratteristiche', `attese ${NUM_CARATTERISTICHE} Caratteristiche, trovate ${lista.length}`);
  lista.forEach((x, i) => {
    if (!isTesto(x.sigla) || !isTesto(x.nome)) err(F, `caratteristiche[${i}]`, 'servono "sigla" e "nome"');
    // la descrizione può valere "TODO(Davide)": in quel caso è un avviso (avvisiDati), non un errore
    if (!isTesto(x.descrizione)) err(F, `caratteristiche[${i}] (${x.sigla}).descrizione`, 'descrizione mancante o vuota (usa "TODO(Davide)" se non è ancora disponibile)');
  });
  const sigle = new Set(lista.map((x) => x.sigla));

  const { valore_minimo: min, valore_massimo: max } = c;
  if (!isIntero(min) || !isIntero(max) || min > max) {
    err(F, 'valore_minimo/valore_massimo', 'devono essere interi con minimo ≤ massimo');
  } else {
    for (const tab of ['modificatore_ordinario', 'modificatore_salvezza']) {
      if (!isOggetto(c[tab])) { err(F, tab, 'tabella mancante'); continue; }
      for (let v = min; v <= max; v++) {
        if (!isIntero(c[tab][String(v)])) err(F, `${tab}.${v}`, `manca il modificatore intero per il valore ${v}`);
      }
    }
  }
  const salvezze = Array.isArray(c.salvezze) ? c.salvezze : [];
  if (salvezze.length === 0) err(F, 'salvezze', 'lista delle Salvezze mancante');
  salvezze.forEach((s, i) => {
    if (!isTesto(s?.id) || !isTesto(s?.nome)) err(F, `salvezze[${i}]`, 'servono "id" e "nome"');
    if (!sigle.has(s?.caratteristica)) err(F, `salvezze[${i}].caratteristica`, `"${s?.caratteristica}" non è una Caratteristica`);
  });
  return sigle;
}

function validaAbilita(a, sigle, err) {
  if (!isOggetto(a)) return new Set();
  const F = 'abilita';
  const categorie = new Set(Array.isArray(a.categorie) ? a.categorie : []);
  if (categorie.size === 0) err(F, 'categorie', 'lista delle categorie mancante');
  const lista = listaNominata(F, a, 'abilita', err);
  lista.forEach((x, i) => {
    const k = `abilita[${i}] (${x.nome})`;
    if (!sigle.has(x.caratteristica)) err(F, `${k}.caratteristica`, `"${x.caratteristica}" non è una Caratteristica esistente`);
    if (!categorie.has(x.categoria)) err(F, `${k}.categoria`, `"${x.categoria}" non è fra le categorie`);
    // §4.4: ogni Abilità ha una descrizione estesa (mostrata nei tooltip)
    if (!isTesto(x.descrizione)) err(F, `${k}.descrizione`, 'descrizione mancante o vuota (§4.4)');
  });
  return new Set(lista.map((x) => x.nome));
}

/**
 * Effetti strutturati di Ferite, Affaticamento e Stati (§5.14, §5.18, §5.19), usati per i valori
 * effettivi della modalità tavolo (src/condizioni.js): nomi di Abilità, categorie e gruppi esistenti,
 * valori interi.
 */
function validaEffettiCondizioni(dati, err) {
  const F = 'regole';
  const r = dati.regole;
  const nomi = new Set((dati.abilita.abilita ?? []).map((a) => a.nome));
  const categorie = new Set(dati.abilita.categorie ?? []);
  for (const k of ['ferite', 'affaticamento', 'corruzione']) {
    const a = r[k]?.si_applica_a;
    if (!Array.isArray(a) || !a.length || !a.every((x) => ['abilita', 'salvezze', 'iniziativa'].includes(x))) err(F, `${k}.si_applica_a`, 'lista di "abilita", "salvezze" e/o "iniziativa" mancante (A.220)');
  }
  // categorie di Prove (regole.json → categorie_prove): liste di Abilità (A.16, A.51)
  const gruppi = Object.keys(r.categorie_prove ?? {}).filter((k) => !k.startsWith('_') && k !== 'TODO(Davide)');
  for (const g of gruppi) {
    const l = r.categorie_prove[g];
    if (!Array.isArray(l) || !l.length) err(F, `categorie_prove.${g}`, 'lista di Abilità mancante');
    else l.forEach((n) => { if (!nomi.has(n)) err(F, `categorie_prove.${g}`, `"${n}" non è un'Abilità`); });
  }
  const salvezze = new Set((dati.caratteristiche?.salvezze ?? []).map((s) => s.id));
  // effetti degli Stati: schema degli effetti degli oggetti (docs/effetti-oggetti.md)
  const validaEffettiStato = (lista, P) => {
    if (!Array.isArray(lista)) { err(F, P, 'lista di effetti attesa'); return; }
    lista.forEach((e, j) => {
      const K = `${P}[${j}]`;
      if (!isOggetto(e)) { err(F, K, 'oggetto atteso'); return; }
      if (!['va', 'salvezza'].includes(e.tipo)) err(F, `${K}.tipo`, 'uno fra va, salvezza');
      if (e.tipo === 'va' && (e.abilita === undefined) === (e.prove === undefined)) err(F, K, 'serve «abilita» oppure «prove», non tutti e due');
      if (e.abilita !== undefined && !nomi.has(e.abilita)) err(F, `${K}.abilita`, `"${e.abilita}" non è un'Abilità`);
      if (e.prove !== undefined && e.prove !== 'tutte' && !gruppi.includes(e.prove)) err(F, `${K}.prove`, `categoria sconosciuta (regole.json → categorie_prove, o «tutte»)`);
      if (e.tipo === 'salvezza' && e.salvezza !== 'tutte' && !salvezze.has(e.salvezza)) err(F, `${K}.salvezza`, 'id di una Prova Salvezza o «tutte»');
      if (!isIntero(e.valore) || e.valore === 0) err(F, `${K}.valore`, 'intero diverso da 0 atteso');
      if (!['generale', 'uso_specifico'].includes(e.ambito)) err(F, `${K}.ambito`, 'uno fra generale, uso_specifico');
      if (e.ambito === 'uso_specifico' && !isTesto(e.uso)) err(F, `${K}.uso`, 'etichetta dell’uso mancante');
      if (e.tipo === 'salvezza' && e.ambito !== 'generale') err(F, `${K}.ambito`, 'le Salvezze degli Stati sono generali');
      if (!isTesto(e.condizione)) err(F, `${K}.condizione`, 'frase del manuale mancante');
      if (!isTesto(e.fonte)) err(F, `${K}.fonte`, 'paragrafo del manuale mancante');
    });
  };
  const validaEffetto = (e, P) => {
    if (!isOggetto(e)) { err(F, P, 'deve essere un oggetto'); return; }
    const noti = ['va', 'salvezze', 'va_categorie', 'va_abilita', 'va_gruppi', 'fonte'];
    for (const k of Object.keys(e)) if (!noti.includes(k)) err(F, `${P}.${k}`, `campo sconosciuto (ammessi: ${noti.join(', ')})`);
    for (const k of ['va', 'salvezze']) if (e[k] !== undefined && !isIntero(e[k])) err(F, `${P}.${k}`, 'numero intero atteso');
    const mappa = (k, validi, cosa) => {
      if (e[k] === undefined) return;
      if (!isOggetto(e[k])) { err(F, `${P}.${k}`, 'oggetto {nome: valore} atteso'); return; }
      for (const [n, v] of Object.entries(e[k])) {
        if (!validi.has(n)) err(F, `${P}.${k}.${n}`, `${cosa} inesistente`);
        if (!isIntero(v)) err(F, `${P}.${k}.${n}`, 'numero intero atteso');
      }
    };
    mappa('va_categorie', categorie, 'categoria di Abilità');
    mappa('va_abilita', nomi, 'Abilità');
    mappa('va_gruppi', new Set(gruppi), 'gruppo (serve regole.json → categorie_prove)');
    if (!isTesto(e.fonte)) err(F, `${P}.fonte`, 'paragrafo del manuale mancante');
  };
  (r.stati?.elenco ?? []).forEach((x, i) => {
    const P = `stati.elenco[${i}] (${x?.nome})`;
    if (x?.effetto !== undefined) err(F, `${P}.effetto`, 'sostituito da «effetti» (lista nello schema degli effetti)');
    if (x?.effetti !== undefined) validaEffettiStato(x.effetti, `${P}.effetti`);
    if (x?.limiti !== undefined) {
      const l = x.limiti;
      const chiavi = Object.keys(l ?? {}).filter((k) => !['manovre_vietate', 'solo_azioni_difensive', 'testo', 'fonte'].includes(k));
      if (!isOggetto(l) || chiavi.length) err(F, `${P}.limiti`, 'chiavi ammesse: manovre_vietate, solo_azioni_difensive, testo, fonte');
      else {
        const manovre = new Set([...Object.keys(r.attacco_distanza?.manovre ?? {}), ...Object.keys(r.attacco_ravvicinato?.manovre ?? {})]);
        for (const m of l.manovre_vietate ?? []) if (!manovre.has(m)) err(F, `${P}.limiti.manovre_vietate`, `"${m}" non è una manovra di attacco_distanza o attacco_ravvicinato`);
        if (!isTesto(l.testo) || !isTesto(l.fonte)) err(F, `${P}.limiti`, 'servono «testo» e «fonte»');
      }
    }
    // effetti su Movimento e Azioni (SD, tab Combattimento e Identità)
    if (x?.movimento !== undefined) {
      const m = x.movimento;
      const chiavi = Object.keys(m ?? {}).filter((k) => !['passo_q', 'solo_passo', 'nessuno', 'fonte'].includes(k));
      if (!isOggetto(m) || chiavi.length) err(F, `${P}.movimento`, `chiavi ammesse: passo_q, solo_passo, nessuno, fonte${chiavi.length ? ` (non: ${chiavi.join(', ')})` : ''}`);
      else {
        if (m.passo_q !== undefined && !(isIntero(m.passo_q) && m.passo_q >= 0)) err(F, `${P}.movimento.passo_q`, 'intero ≥ 0 atteso');
        if (!isTesto(m.fonte)) err(F, `${P}.movimento.fonte`, 'paragrafo del manuale mancante');
      }
    }
    if (x?.azioni !== undefined) {
      const a = x.azioni;
      const chiavi = Object.keys(a ?? {}).filter((k) => !['principali', 'movimento', 'fonte'].includes(k));
      if (!isOggetto(a) || chiavi.length) err(F, `${P}.azioni`, 'chiavi ammesse: principali, movimento, fonte');
      else {
        for (const k of ['principali', 'movimento']) if (a[k] !== undefined && !(isIntero(a[k]) && a[k] >= 0)) err(F, `${P}.azioni.${k}`, 'intero ≥ 0 atteso');
        if (!isTesto(a.fonte)) err(F, `${P}.azioni.fonte`, 'paragrafo del manuale mancante');
      }
    }
  });
  if (r.carico !== undefined) validaCarico(dati, validaEffetto, err);
  if (r.integrita !== undefined) validaIntegrita(dati, err);
  if (r.ar !== undefined) validaAR(dati, err);
}

/**
 * Blocco «carico» di regole.json (Giocatore §5.2.6, Equipaggiamento §1.6): Caratteristica esistente,
 * tre livelli (ordinario, sovraccarico, oltre il massimo) con soglie crescenti e l'ultimo senza
 * soglia, effetti nella forma delle condizioni, Talenti moltiplicatori esistenti.
 */
function validaCarico(dati, validaEffetto, err) {
  const F = 'regole';
  const c = dati.regole.carico;
  if (!isOggetto(c)) { err(F, 'carico', 'oggetto mancante'); return; }
  if (!isTesto(c.versione_manuale)) err(F, 'carico.versione_manuale', 'campo mancante o vuoto');
  if (!(dati.caratteristiche?.caratteristiche ?? []).some((x) => x.sigla === c.caratteristica)) err(F, 'carico.caratteristica', `"${c.caratteristica}" non è una Caratteristica`);
  const l = c.livelli;
  if (!Array.isArray(l) || l.length !== 3) { err(F, 'carico.livelli', 'servono tre livelli: ordinario, sovraccarico, oltre il massimo (§5.2.6)'); return; }
  l.forEach((x, i) => {
    const K = `carico.livelli[${i}]`;
    if (!isOggetto(x)) { err(F, K, 'oggetto atteso'); return; }
    for (const k of ['id', 'nome', 'promemoria']) if (!isTesto(x[k])) err(F, `${K}.${k}`, 'testo mancante');
    const ultimo = i === l.length - 1;
    if (ultimo ? x.fino_a_kg_per_punto !== null : !(isIntero(x.fino_a_kg_per_punto) && x.fino_a_kg_per_punto > (i ? l[i - 1].fino_a_kg_per_punto : 0))) {
      err(F, `${K}.fino_a_kg_per_punto`, ultimo ? 'l’ultimo livello non ha soglia (null)' : 'intero positivo, maggiore della soglia precedente');
    }
    if (x.effetto !== null && x.effetto !== undefined) validaEffetto(x.effetto, `carico.livelli[${i}] (${x.nome}).effetto`);
    if (x.movimento_q !== undefined && !(isIntero(x.movimento_q) && x.movimento_q <= 0)) err(F, `${K}.movimento_q`, 'intero ≤ 0 atteso');
  });
  if (l[0]?.effetto) err(F, 'carico.livelli[0].effetto', 'il carico ordinario non ha penalità (null)');
  if (!(isIntero(c.spinta_kg_per_punto) && c.spinta_kg_per_punto >= (l[1]?.fino_a_kg_per_punto ?? 0))) err(F, 'carico.spinta_kg_per_punto', 'intero non inferiore alla soglia massima');
  const talenti = new Set((dati.classi?.classi ?? []).flatMap((cl) => [...(cl.talenti_fissi ?? []), ...(cl.talenti_a_scelta ?? [])].map((t) => t.nome)));
  (Array.isArray(c.moltiplicatori) ? c.moltiplicatori : []).forEach((m, i) => {
    if (!talenti.has(m?.talento)) err(F, `carico.moltiplicatori[${i}].talento`, `"${m?.talento}" non è un Talento di Classe`);
    if (!(typeof m?.fattore === 'number' && m.fattore > 0)) err(F, `carico.moltiplicatori[${i}].fattore`, 'numero positivo atteso');
  });
  if (c.moltiplicatori !== undefined && !Array.isArray(c.moltiplicatori)) err(F, 'carico.moltiplicatori', 'lista attesa');
}

/**
 * Blocco «integrita» di regole.json (Equipaggiamento §1.7, Armamenti §7.2.1): PS Integrità per
 * Qualità costruttiva, interi crescenti; ogni oggetto del catalogo con «qualita» deve avere la
 * «ps_int» corrispondente.
 */
function validaIntegrita(dati, err) {
  const F = 'regole';
  const t = dati.regole.integrita;
  if (!isOggetto(t)) { err(F, 'integrita', 'oggetto mancante'); return; }
  if (!isTesto(t.versione_manuale)) err(F, 'integrita.versione_manuale', 'campo mancante o vuoto');
  const ps = t.ps_per_qualita;
  if (!isOggetto(ps) || !Object.keys(ps).length) { err(F, 'integrita.ps_per_qualita', 'tabella Qualità → PS Integrità mancante'); return; }
  const valori = Object.values(ps);
  if (!valori.every((v, i) => isIntero(v) && v > 0 && (i === 0 || v > valori[i - 1]))) err(F, 'integrita.ps_per_qualita', 'PS intere positive e crescenti con la Qualità');
  // sigle per la SS (foglio 4): una per Qualità, brevi e diverse fra loro
  const sigle = t.sigle_qualita;
  if (sigle !== undefined) {
    const mancanti = Object.keys(ps).filter((q) => !(typeof sigle?.[q] === 'string' && /^[A-Z]{1,3}$/.test(sigle[q])));
    if (mancanti.length) err(F, 'integrita.sigle_qualita', `sigla di 1–3 maiuscole mancante per: ${mancanti.join(', ')}`);
    if (new Set(Object.values(sigle ?? {})).size !== Object.keys(sigle ?? {}).length) err(F, 'integrita.sigle_qualita', 'sigle ripetute');
  }
  for (const [id, f] of Object.entries(dati.equipaggiamento?.file ?? {})) {
    (f.oggetti ?? []).forEach((o, i) => {
      if (o?.qualita === undefined || o.qualita === null) return;
      const K = `oggetti[${i}] (${o.nome})`;
      if (!(o.qualita in ps)) err(`equipaggiamento/${id}`, `${K}.qualita`, `"${o.qualita}" non è una Qualità di regole.json → integrita (${Object.keys(ps).join(', ')})`);
      else if (o.ps_int !== undefined && o.ps_int !== null && o.ps_int !== ps[o.qualita]) err(`equipaggiamento/${id}`, `${K}.ps_int`, `Qualità ${o.qualita} vuole PS Integrità ${ps[o.qualita]}, trovata ${o.ps_int} (§1.7)`);
      if (o.pi !== undefined && o.pi !== null && !(isIntero(o.pi) && o.pi > 0)) err(`equipaggiamento/${id}`, `${K}.pi`, 'PI massimi: intero positivo, o null per i moduli integrati (§7.2.1)');
    });
  }
  // PI tracciati e soglie (docs/ricognizione-ar-pi.md)
  if (t.tipi_tracciati !== undefined) {
    if (!Array.isArray(t.tipi_tracciati) || !t.tipi_tracciati.length) err(F, 'integrita.tipi_tracciati', 'lista di tipi di oggetto attesa');
    else for (const x of t.tipi_tracciati) if (!TIPI_EQUIP.includes(x)) err(F, 'integrita.tipi_tracciati', `"${x}" non è un tipo di oggetto (${TIPI_EQUIP.join(', ')})`);
  }
  if (t.soglie !== undefined) {
    if (!Array.isArray(t.soglie)) err(F, 'integrita.soglie', 'lista attesa');
    else t.soglie.forEach((s, i) => {
      if (!isIntero(s?.pi_fino_a) || s.pi_fino_a < 0) err(F, `integrita.soglie[${i}].pi_fino_a`, 'intero ≥ 0 atteso');
      if (!isTesto(s?.etichetta)) err(F, `integrita.soglie[${i}].etichetta`, 'etichetta mancante');
      if (!['inutilizzabile', 'nessuno'].includes(s?.effetto)) err(F, `integrita.soglie[${i}].effetto`, 'uno fra inutilizzabile, nessuno');
    });
  }
}

/**
 * Blocco «ar» di regole.json (docs/ricognizione-ar-pi.md; Giocatore §5.13, Armamenti §7.4, §7.11):
 * regole di cumulo, etichette, Talenti passivi che danno AR.
 */
function validaAR(dati, err) {
  const F = 'regole';
  const a = dati.regole.ar;
  if (!isOggetto(a)) { err(F, 'ar', 'oggetto atteso'); return; }
  if (!isTesto(a.paragrafo)) err(F, 'ar.paragrafo', 'paragrafo del manuale mancante');
  const REGOLE = ['massimo', 'somma', 'nessuna'];
  for (const k of ['armatura', 'scudo', 'elmetto', 'effetti', 'ar_contro']) {
    if (!REGOLE.includes(a.cumulo?.[k])) err(F, `ar.cumulo.${k}`, `uno fra ${REGOLE.join(', ')}`);
  }
  if (!isTesto(a.etichette?.totale) || !isTesto(a.etichette?.magica)) err(F, 'ar.etichette', 'servono «totale» e «magica»');
  const nomi = new Set((dati.classi?.classi ?? []).flatMap((c) => [...(c.talenti ?? []), ...(c.talenti_a_scelta ?? [])].map((t) => t.nome)));
  (Array.isArray(a.talenti) ? a.talenti : []).forEach((t, i) => {
    const K = `ar.talenti[${i}]`;
    if (!nomi.has(t?.talento)) err(F, `${K}.talento`, `"${t?.talento}" non è un Talento di Classe`);
    if (!isIntero(t?.totale) || !isIntero(t?.magica) || t.magica < 0 || t.magica > t.totale) err(F, K, 'totale e magica interi, 0 ≤ magica ≤ totale');
    if (!['armatura', 'protezione_artefatto', 'nessuno'].includes(t?.richiede)) err(F, `${K}.richiede`, 'uno fra armatura, protezione_artefatto, nessuno');
  });
  if (!isTesto(a.promemoria_danno)) err(F, 'ar.promemoria_danno', 'promemoria per «Attacca!» mancante');
  // A.48: Tecniche Interiori che danno AR, attivabili al tavolo
  const idTec = new Set((dati.tecniche_interiori?.tecniche ?? []).map((t) => t.id));
  (Array.isArray(a.tecniche) ? a.tecniche : []).forEach((t, i) => {
    const K = `ar.tecniche[${i}]`;
    if (idTec.size && !idTec.has(t?.tecnica)) err(F, `${K}.tecnica`, `"${t?.tecnica}" non è una Tecnica Interiore`);
    if (!isIntero(t?.totale) || !isIntero(t?.magica) || t.magica < 0 || t.magica > t.totale) err(F, K, 'totale e magica interi, 0 ≤ magica ≤ totale');
  });
  // A.50: ordine delle riduzioni per «Attacca!»
  const o = a.ordine_riduzioni;
  if (o !== undefined && !(isOggetto(o) && Array.isArray(o.passi) && o.passi.every(isTesto) && isTesto(o.esempio) && isTesto(o.incendiato) && Array.isArray(o.proprieta))) {
    err(F, 'ar.ordine_riduzioni', 'serve { passi: [testi], esempio, incendiato, proprieta: [nomi] }');
  }
}

function validaRegole(r, err, dati = {}) {
  // tab Cibernetica e Veicoli (docs/layout-sd.md, pezzo 5): testo e rimandi
  for (const [k, x] of Object.entries(r?.tab_in_arrivo ?? {}).filter(([k]) => !k.startsWith('_'))) {
    if (!isTesto(x?.testo)) err('regole', `tab_in_arrivo.${k}.testo`, 'testo mancante');
    if (x?.rimandi !== undefined && (!Array.isArray(x.rimandi) || !x.rimandi.every(isTesto))) err('regole', `tab_in_arrivo.${k}.rimandi`, 'elenco di testi');
  }
  // tab Poteri (docs/layout-sd.md, pezzo 4): testo per chi non ha poteri e sezioni in arrivo
  if (r?.poteri !== undefined) {
    if (!isTesto(r.poteri?.nessuno)) err('regole', 'poteri.nessuno', 'testo mancante (Manuale della Magia, sez. 1)');
    (Array.isArray(r.poteri?.in_arrivo) ? r.poteri.in_arrivo : []).forEach((x, i) => {
      if (!isTesto(x?.nome) || !isTesto(x?.nota)) err('regole', `poteri.in_arrivo[${i}]`, 'servono nome e nota');
    });
  }
  if (!isOggetto(r)) return;
  const F = 'regole';
  // dado delle Prove (§1.6): l'app non inventa dadi, lo legge da qui (src/tiri-scheda.js → dadoProva)
  if (!/^\d*d\d+$/.test(String(r?.prova?.dado ?? ''))) err(F, 'prova.dado', 'formula del dado delle Prove, per esempio «1d20» (Giocatore §1.6)');
  const interi = [
    'creazione.punti_caratteristica', 'creazione.massimo_caratteristica', 'creazione.punti_abilita_liberi',
    'creazione.va_minimo_per_punti_liberi', 'creazione.bonus_classe_per_grado',
    'salvezze.base', 'punti_eroe.dadi', 'punti_eroe.facce', 'punti_eroe.fisso', 'punti_eroe.minimo',
    'punti_eroe.massimo', 'punti_eroe.riserva_massima', 'movimento.passo', 'movimento.corsa', 'movimento.scatto',
    'competenze.punti_base_totali', 'taumaturgo.incantesimi_liberi.fisso', 'taumaturgo.incantesimi_liberi.minimo',
    'incantesimi.per_specializzazione',
  ];
  for (const percorso of interi) {
    const v = percorso.split('.').reduce((o, k) => o?.[k], r);
    if (!isIntero(v)) err(F, percorso, 'numero intero mancante');
  }
  // riparazione strutturale (Armamenti §7.2.1, A.46)
  const rip = r.integrita?.riparazione;
  if (rip !== undefined) {
    const ok = isOggetto(rip) && isTesto(rip.abilita) && Array.isArray(rip.esiti) && rip.esiti.length && rip.esiti.every((e) => isTesto(e?.id) && isTesto(e?.nome) && isIntero(e?.pi))
      && isIntero(rip.strumenti_improvvisati_va) && typeof rip.materiali_percentuale === 'number' && rip.materiali_percentuale >= 0 && Array.isArray(rip.tipi) && Array.isArray(rip.esclusi);
    if (!ok) err(F, 'integrita.riparazione', 'serve { abilita, esiti: [{ id, nome, pi }], strumenti_improvvisati_va, materiali_percentuale, tipi, esclusi }');
  }
  // bonus di Caratteristica al danno (Giocatore §5.13; E&L 12)
  const dc = r.danno_caratteristica;
  if (dc !== undefined) {
    const sigle = new Set((dati.caratteristiche?.caratteristiche ?? []).map((c) => c.sigla));
    const fascia = (x, k) => isOggetto(x) && isIntero(x.da) && (x.a === null || isIntero(x.a)) && isIntero(x[k]) && x[k] >= 0;
    if (!Array.isArray(dc.fasce) || !dc.fasce.length || !dc.fasce.every((x) => fascia(x, 'bonus'))) err(F, 'danno_caratteristica.fasce', 'serve [{ da, a (intero o null), bonus ≥ 0 }]');
    if (!Array.isArray(dc.tetto_per_livello) || !dc.tetto_per_livello.length || !dc.tetto_per_livello.every((x) => fascia(x, 'massimo'))) err(F, 'danno_caratteristica.tetto_per_livello', 'serve [{ da, a (intero o null), massimo ≥ 0 }]');
    for (const k of ['senz_armi', 'magia']) if (!sigle.has(dc[k])) err(F, `danno_caratteristica.${k}`, `Caratteristica «${dc[k]}» sconosciuta`);
    for (const [ab, c] of Object.entries(dc.caratteristica_per_abilita ?? {})) {
      if (!(dati.abilita?.abilita ?? []).some((a) => a.nome === ab)) err(F, `danno_caratteristica.caratteristica_per_abilita.${ab}`, 'Abilità sconosciuta');
      if (!sigle.has(c)) err(F, `danno_caratteristica.caratteristica_per_abilita.${ab}`, `Caratteristica «${c}» sconosciuta`);
    }
  }
  // condizioni delle armi al tavolo (Giocatore §5.17, A.49)
  if (r.condizioni_armi !== undefined) {
    const el = r.condizioni_armi?.elenco;
    if (!Array.isArray(el) || !el.length) err(F, 'condizioni_armi.elenco', 'elenco delle condizioni mancante');
    else el.forEach((c, i) => {
      if (!isTesto(c?.id) || !isTesto(c?.nome) || typeof c?.utilizzabile !== 'boolean' || !isIntero(c?.va) || c.va > 0) err(F, `condizioni_armi.elenco[${i}]`, 'serve { id, nome, utilizzabile: booleano, va: intero ≤ 0, testo }');
    });
  }
  // titolo dell'avviso «regole aggiornate» della SD (facoltativo; senza, «Regole aggiornate»)
  if (r.regole_aggiornate !== undefined && !(isOggetto(r.regole_aggiornate) && isTesto(r.regole_aggiornate.punti_abilita))) {
    err(F, 'regole_aggiornate.punti_abilita', 'testo dell’avviso mancante');
  }
  // avviso dei Punti Abilità Liberi in eccesso (E&L del 03/10/2026): «{n}» è il numero dei punti in più
  if (r.regole_aggiornate?.mancanti !== undefined && !(isTesto(r.regole_aggiornate.mancanti) && r.regole_aggiornate.mancanti.includes('{n}'))) {
    err(F, 'regole_aggiornate.mancanti', 'testo dell’avviso dei punti da assegnare mancante o senza «{n}» (il numero dei punti)');
  }
  if (r.regole_aggiornate?.eccesso !== undefined && !(isTesto(r.regole_aggiornate.eccesso) && r.regole_aggiornate.eccesso.includes('{n}'))) {
    err(F, 'regole_aggiornate.eccesso', 'testo dell’avviso dei punti in eccesso mancante o senza «{n}» (il numero dei punti in più)');
  }
  // calendario di gioco della scheda (src/calendario.js): fasce in ordine e le tre bandierine
  const cal = r.calendario;
  const listaIdNome = (v) => Array.isArray(v) && v.length > 0 && v.every((x) => isOggetto(x) && isTesto(x.id) && isTesto(x.nome))
    && new Set(v.map((x) => x.id)).size === v.length;
  if (!isOggetto(cal)) err(F, 'calendario', 'blocco mancante: { fasce, bandierine, ricordare }');
  else {
    if (!listaIdNome(cal.fasce)) err(F, 'calendario.fasce', 'elenco non vuoto di { id, nome } con id diversi, nell’ordine della giornata');
    if (!listaIdNome(cal.bandierine) || cal.bandierine.map((b) => b.id).join() !== 'rosso,giallo,verde') {
      err(F, 'calendario.bandierine', 'servono rosso, giallo e verde, in quest’ordine, ognuna con il suo nome (i colori sono in css/palette.css)');
    }
    if (!isTesto(cal.ricordare?.sigla) || !isTesto(cal.ricordare?.nome)) err(F, 'calendario.ricordare', 'servono sigla e nome');
    // 19/10/2026: campo di scrittura delle note a più righe
    if (!isOggetto(cal.campo_note) || !isIntero(cal.campo_note.righe_minime) || cal.campo_note.righe_minime < 4 || !isIntero(cal.campo_note.colonne_stimate) || cal.campo_note.colonne_stimate < 10) err(F, 'calendario.campo_note', 'servono righe_minime (intero ≥ 4) e colonne_stimate (intero ≥ 10)');
  }
  // §2.16.28: crediti iniziali = fisso + (dadi)d(facce) × moltiplicatore
  const cr = r.crediti_iniziali;
  if (!isOggetto(cr) || !['dadi', 'facce', 'moltiplicatore', 'fisso', 'minimo', 'massimo'].every((k) => isIntero(cr[k]))) {
    err(F, 'crediti_iniziali', 'servono dadi, facce, moltiplicatore, fisso, minimo e massimo interi (§2.16.28)');
  } else {
    if (cr.minimo !== cr.fisso + cr.dadi * cr.moltiplicatore) err(F, 'crediti_iniziali.minimo', `con ${cr.formula} il minimo è ${cr.fisso + cr.dadi * cr.moltiplicatore}`);
    if (cr.massimo !== cr.fisso + cr.dadi * cr.facce * cr.moltiplicatore) err(F, 'crediti_iniziali.massimo', `con ${cr.formula} il massimo è ${cr.fisso + cr.dadi * cr.facce * cr.moltiplicatore}`);
  }
  const pe = r.punti_eroe;
  if (isOggetto(pe) && isIntero(pe.dadi) && isIntero(pe.fisso)) {
    if (pe.minimo !== pe.dadi + pe.fisso) err(F, 'punti_eroe.minimo', `con ${pe.formula} il minimo è ${pe.dadi + pe.fisso}`);
    if (pe.massimo !== pe.dadi * pe.facce + pe.fisso) err(F, 'punti_eroe.massimo', `con ${pe.formula} il massimo è ${pe.dadi * pe.facce + pe.fisso}`);
  }
  if (!Array.isArray(r.salvezze?.avanzamento_per_livello)) err(F, 'salvezze.avanzamento_per_livello', 'tabella mancante');
  if (!Array.isArray(r.iniziativa?.caratteristiche)) err(F, 'iniziativa.caratteristiche', 'lista mancante');
  // §2.3, §8.3, §8.7 (Giocatore del 29/09): categorie di competenza con base, numero di Abilità e
  // formula del limite del VA personale; la somma delle basi è punti_base_totali (122)
  const cc = r.competenze?.categorie;
  if (!isOggetto(cc) || !Object.keys(cc).length) err(F, 'competenze.categorie', 'categorie di competenza mancanti (§2.3)');
  else {
    let totale = 0;
    for (const [id, c] of Object.entries(cc)) {
      const K = `competenze.categorie.${id}`;
      if (!isTesto(c?.nome) || !isIntero(c?.numero) || c.numero < 0 || !isIntero(c?.base)) { err(F, K, 'servono nome, numero di Abilità e base interi (§2.3)'); continue; }
      const L = c.limite;
      if (!isOggetto(L) || !['fisso', 'per_grado_totale', 'per_grado_categoria'].every((x) => isIntero(L[x]) && L[x] >= 0)) err(F, `${K}.limite`, 'serve { fisso, per_grado_totale, per_grado_categoria } interi ≥ 0 (§8.7)');
      totale += c.numero * c.base;
    }
    const n = Object.values(cc).reduce((s, c) => s + (isIntero(c?.numero) ? c.numero : 0), 0);
    if (dati.abilita?.abilita && n !== dati.abilita.abilita.length) err(F, 'competenze.categorie', `le categorie coprono ${n} Abilità, le Abilità sono ${dati.abilita.abilita.length}`);
    if (isIntero(r.competenze.punti_base_totali) && totale !== r.competenze.punti_base_totali) err(F, 'competenze.punti_base_totali', `le basi sommano ${totale}, non ${r.competenze.punti_base_totali} (§2.3)`);
    // Lotto 192: il profilo di prima (competenze.precedente) è il profilo con cui sono salvati i personaggi non
    // ancora adeguati. Se si sfalda, le loro schede cambiano in silenzio: vale esattamente quanto quello nuovo.
    const prec = r.competenze.precedente;
    if (prec !== undefined) {
      const K = 'competenze.precedente';
      if (!isOggetto(prec) || !isOggetto(prec.categorie)) err(F, K, 'serve { categorie, punti_base_totali } (lotto 192)');
      else {
        let tPrec = 0;
        for (const id of Object.keys(cc)) {
          const p = prec.categorie[id];
          if (!isOggetto(p)) { err(F, `${K}.categorie.${id}`, `manca la categoria ${id} nel profilo di prima`); continue; }
          if (!isIntero(p.numero) || p.numero < 0) err(F, `${K}.categorie.${id}.numero`, 'numero di Abilità intero ≥ 0');
          if (!isOggetto(p.limite) || !['fisso', 'per_grado_totale', 'per_grado_categoria'].every((x) => isIntero(p.limite[x]) && p.limite[x] >= 0)) err(F, `${K}.categorie.${id}.limite`, 'serve { fisso, per_grado_totale, per_grado_categoria } interi ≥ 0');
          if (isIntero(p.numero) && isIntero(cc[id]?.base)) tPrec += p.numero * cc[id].base;
        }
        const nPrec = Object.keys(cc).reduce((s, id) => s + (isIntero(prec.categorie[id]?.numero) ? prec.categorie[id].numero : 0), 0);
        if (dati.abilita?.abilita && nPrec !== dati.abilita.abilita.length) err(F, `${K}.categorie`, `il profilo di prima copre ${nPrec} Abilità, le Abilità sono ${dati.abilita.abilita.length}`);
        if (isIntero(prec.punti_base_totali) && tPrec !== prec.punti_base_totali) err(F, `${K}.punti_base_totali`, `le basi del profilo di prima sommano ${tPrec}, non ${prec.punti_base_totali}`);
      }
    }
  }
  for (const tab of ['incantesimi.schema_livello_base']) {
    const v = tab.split('.').reduce((o, k) => o?.[k], r);
    if (!isOggetto(v) || !Object.values(v).every(isIntero)) err(F, tab, 'tabella {valore: quantità} mancante o non numerica');
  }
  if (typeof r.creazione?.dado_pm_massimizzato !== 'boolean') err(F, 'creazione.dado_pm_massimizzato', 'vero o falso mancante');
  // §5.2.8 (regola approvata il 24/11/2026): i Salti ordinari a fasce di Atletica. Il validatore **pretende il
  // conto**: sei fasce contigue, i valori con rincorsa doppi di quelli da fermo, e il passo fra le fasce uguale
  // alla formula dichiarata per quelle ulteriori. Un invariante verde su zero voci ci ha ingannato tre volte,
  // quindi il numero delle fasce è parte del controllo.
  // lotto 268: le dodici categorie dell'Inventario (E&L del 30/11/2026) — dodici, in griglia 4 × 3, e ogni rimando a una categoria esistente
  const inv = r.inventario;
  if (!isOggetto(inv)) err(F, 'inventario', 'blocco delle categorie dell’Inventario mancante (E&L del 30/11/2026)');
  else {
    const ids = (inv.categorie ?? []).map((c) => c?.id);
    const g = inv.griglia ?? {};
    if (ids.length !== 12) err(F, 'inventario.categorie', `dodici categorie attese (E&L del 30/11/2026), trovate ${ids.length}`);
    if (!(g.colonne * g.righe === ids.length)) err(F, 'inventario.griglia', `la griglia ${g.colonne} × ${g.righe} non contiene ${ids.length} categorie`);
    if (new Set(ids).size !== ids.length) err(F, 'inventario.categorie', 'due categorie con lo stesso id');
    for (const [i, c] of (inv.categorie ?? []).entries()) for (const k of ['id', 'etichetta', 'colore', 'contenuto']) if (!isTesto(c?.[k])) err(F, `inventario.categorie[${i}].${k}`, 'testo mancante');
    const esiste = (id) => ids.includes(id);
    for (const [i, x] of (inv.regole ?? []).entries()) {
      if (!esiste(x?.categoria)) err(F, `inventario.regole[${i}].categoria`, `«${x?.categoria}» non è una delle dodici categorie`);
      if (!x?.tipi && !x?.cataloghi) err(F, `inventario.regole[${i}]`, 'una regola senza tipi né cataloghi prenderebbe tutto');
      if (!isTesto(x?.perche)) err(F, `inventario.regole[${i}].perche`, 'il perché (la frase di Davide) è obbligatorio');
    }
    for (const [k, v] of Object.entries(inv.per_rif ?? {})) if (!esiste(v)) err(F, `inventario.per_rif.${k}`, `«${v}» non è una delle dodici categorie`);
    for (const k of ['arma_con_artefatto', 'artefatto_arma']) if (inv.doppie?.[k] && !esiste(inv.doppie[k])) err(F, `inventario.doppie.${k}`, 'categoria inesistente');
    for (const [i, d] of (inv.da_decidere ?? []).entries()) {
      if (!Array.isArray(d?.possibili) || d.possibili.length !== 2 || !d.possibili.every(esiste)) err(F, `inventario.da_decidere[${i}].possibili`, 'due categorie esistenti attese');
      if (d?.rif && inv.per_rif?.[d.rif]) err(F, `inventario.da_decidere[${i}]`, `${d.rif} è da decidere e insieme assegnato in per_rif`);
    }
  }
  const sal = r.salti;
  if (!isOggetto(sal)) err(F, 'salti', 'blocco dei Salti mancante (§5.2.8)');
  else {
    const fa = sal.fasce;
    if (!Array.isArray(fa) || fa.length !== 6) err(F, 'salti.fasce', `sei fasce attese (§5.2.8), trovate ${Array.isArray(fa) ? fa.length : 0}`);
    else fa.forEach((f, i) => {
      for (const k of ['da', 'a', 'lungo_fermo_q', 'lungo_rincorsa_q', 'alto_fermo_cm', 'alto_rincorsa_cm']) {
        if (!isIntero(f?.[k]) || f[k] < 0) err(F, `salti.fasce[${i}].${k}`, 'intero ≥ 0 atteso');
      }
      if (f.a < f.da) err(F, `salti.fasce[${i}]`, 'la fascia finisce prima di cominciare');
      if (i > 0 && f.da !== fa[i - 1].a + 1) err(F, `salti.fasce[${i}].da`, `le fasce devono essere contigue: la precedente finisce a ${fa[i - 1].a}`);
      if (f.lungo_rincorsa_q !== f.lungo_fermo_q * 2) err(F, `salti.fasce[${i}].lungo_rincorsa_q`, 'la rincorsa raddoppia i Q vuoti del lungo (§5.2.8)');
      if (f.alto_rincorsa_cm !== f.alto_fermo_cm * 2) err(F, `salti.fasce[${i}].alto_rincorsa_cm`, 'la rincorsa raddoppia l’altezza (§5.2.8)');
    });
    const o = sal.oltre_la_tabella;
    if (!isOggetto(o) || !isIntero(o.ogni_punti) || o.ogni_punti <= 0 || !isIntero(o.lungo_q) || !isIntero(o.alto_cm)) {
      err(F, 'salti.oltre_la_tabella', 'servono ogni_punti, lungo_q e alto_cm (§5.2.8: ogni ulteriore fascia di 10 punti, +1 Q vuoto e +50 cm)');
    } else if (Array.isArray(fa) && fa.length === 6) {
      // dalla seconda fascia in poi il passo della tabella deve essere quello della formula: due fonti che si
      // contraddicono sono peggio di una sola (la prima fascia parte dal Q adiacente e non fa passo)
      for (let i = 2; i < fa.length; i += 1) {
        if (fa[i].lungo_fermo_q - fa[i - 1].lungo_fermo_q !== o.lungo_q) err(F, `salti.fasce[${i}].lungo_fermo_q`, `il passo fra le fasce deve essere ${o.lungo_q} Q, come oltre_la_tabella`);
        if (fa[i].alto_fermo_cm - fa[i - 1].alto_fermo_cm !== o.alto_cm) err(F, `salti.fasce[${i}].alto_fermo_cm`, `il passo fra le fasce deve essere ${o.alto_cm} cm, come oltre_la_tabella`);
        if (fa[i].a - fa[i].da + 1 !== o.ogni_punti) err(F, `salti.fasce[${i}]`, `una fascia copre ${o.ogni_punti} punti`);
      }
    }
    const ri = sal.rincorsa;
    if (!isOggetto(ri) || !isIntero(ri.q_minimi) || ri.q_minimi <= 0) err(F, 'salti.rincorsa.q_minimi', 'i Q minimi di rincorsa mancano (§5.2.8: almeno 2 Q)');
    if (isOggetto(ri) && ri.serve_corsa !== false) err(F, 'salti.rincorsa.serve_corsa', 'la rincorsa non obbliga a scegliere l’andatura Corsa (§5.2.8): deve essere false');
    if (!isIntero(sal.movimento?.atterraggio_q)) err(F, 'salti.movimento.atterraggio_q', 'il Q di atterraggio manca: «1 Q» è scavalcare un Q vuoto e atterrare nel successivo');
    if (!isTesto(sal.al_tavolo)) err(F, 'salti.al_tavolo', 'manca la frase che dice che la Prova la decide il Direttore (§5.2.8)');
  }
  // §5.14 e §5.18: Stati di Ferita e Stati, stampati sul foglio Combattimento
  const fer = r.ferite?.stati;
  if (!Array.isArray(fer) || !fer.length) err(F, 'ferite.stati', 'elenco {nome, penalita} mancante');
  else fer.forEach((x, i) => {
    if (!isTesto(x?.nome)) err(F, `ferite.stati[${i}].nome`, 'nome mancante');
    if (!isIntero(x?.penalita) || x.penalita > 0) err(F, `ferite.stati[${i}].penalita`, 'penalità intera ≤ 0 mancante');
  });
  // A.159: Morente, il gradino oltre Grave (src/morente.js)
  const mo = r.ferite?.morente;
  if (!isOggetto(mo)) err(F, 'ferite.morente', 'blocco di Morente mancante (A.159)');
  else {
    if (!isTesto(mo.nome)) err(F, 'ferite.morente.nome', 'nome dello Stato mancante');
    if (!isTesto(mo.penalita_come) || !(r.ferite?.stati ?? []).some((x) => x.nome === mo.penalita_come)) err(F, 'ferite.morente.penalita_come', 'deve essere il nome di uno Stato di Ferita (la penalità che si mantiene)');
    if (!isTesto(mo.stato) || !(r.stati?.elenco ?? []).some((x) => x.id === mo.stato)) err(F, 'ferite.morente.stato', 'deve essere l’id di uno Stato di regole.json → stati.elenco (lo Stato che si accende all’ingresso)');
    if (!isTesto(mo.contatore?.caratteristica)) err(F, 'ferite.morente.contatore.caratteristica', 'sigla della Caratteristica del contatore mancante');
    else if (!(dati.caratteristiche?.caratteristiche ?? []).some((c) => c.sigla === mo.contatore.caratteristica)) err(F, 'ferite.morente.contatore.caratteristica', `"${mo.contatore.caratteristica}" non è una Caratteristica`);
    for (const k of ['per_round', 'per_ferita']) {
      if (!isIntero(mo.contatore?.[k]) || mo.contatore[k] < 0) err(F, `ferite.morente.contatore.${k}`, 'intero ≥ 0 mancante (quanti Round cala)');
    }
    if (!isTesto(mo.morto?.avviso)) err(F, 'ferite.morente.morto.avviso', 'avviso da mostrare a 0 Round mancante (non è un blocco)');
    if (!Array.isArray(mo.vie) || !mo.vie.length || !mo.vie.every(isTesto)) err(F, 'ferite.morente.vie', 'elenco delle vie di stabilizzazione (solo testo) mancante');
    // Lotto 193 (§5.14.3): gli interventi che chi soccorre legge prima di spendere l'azione. «stabilizza» non
    // può mancare e non può essere altro che vero o falso: una voce senza quel campo è una voce che non
    // risponde alla sola domanda per cui l'elenco esiste.
    if (!Array.isArray(mo.interventi) || !mo.interventi.length) err(F, 'ferite.morente.interventi', 'elenco degli interventi mancante (§5.14.3)');
    else {
      mo.interventi.forEach((v, i) => {
        const K = `ferite.morente.interventi[${i}]${isTesto(v?.id) ? ` (${v.id})` : ''}`;
        if (!isTesto(v?.id) || !isTesto(v?.nome)) err(F, K, 'servono id e nome');
        if (typeof v?.stabilizza !== 'boolean') err(F, `${K}.stabilizza`, 'vero o falso: è la prima cosa che chi soccorre deve leggere');
        if (!isTesto(v?.costo)) err(F, `${K}.costo`, 'quanto costa l’intervento (Azioni, PM, materiali)');
      });
      if (!mo.interventi.some((v) => v?.stabilizza === true)) err(F, 'ferite.morente.interventi', 'nessun intervento stabilizza: da Morente non si uscirebbe più');
    }
    if (!Array.isArray(mo.non_stabilizzano) || !mo.non_stabilizzano.length) err(F, 'ferite.morente.non_stabilizzano', 'elenco di quello che NON stabilizza mancante (§5.14.3: recuperare PV e arrestare il Sanguinamento)');
    else mo.non_stabilizzano.forEach((v, i) => {
      if (!isTesto(v?.nome) || !isTesto(v?.perche)) err(F, `ferite.morente.non_stabilizzano[${i}]`, 'servono nome e perché: un divieto senza motivo non si ricorda');
    });
    // il contatore esaurito e quello disattivato finiscono sullo stesso numero: i due testi non possono mancare
    // né coincidere, altrimenti la scheda direbbe la stessa cosa a chi è morto e a chi è stato salvato
    for (const k of ['esaurito', 'disattivato']) {
      if (!isTesto(mo.contatore?.[k]?.etichetta) || !isTesto(mo.contatore?.[k]?.testo)) err(F, `ferite.morente.contatore.${k}`, 'servono etichetta e testo (lotto 193)');
    }
    if (isTesto(mo.contatore?.esaurito?.testo) && mo.contatore.esaurito.testo === mo.contatore?.disattivato?.testo) {
      err(F, 'ferite.morente.contatore', 'contatore esaurito e contatore disattivato non possono dire la stessa cosa');
    }
    // la morte la registra il Direttore, e si annulla
    for (const k of ['registra', 'annulla', 'conferma', 'nota']) {
      if (!isTesto(mo.morte?.[k])) err(F, `ferite.morente.morte.${k}`, 'testo mancante (lotto 193: la morte la registra il Direttore e si annulla)');
    }
    if (!isTesto(mo.umc_automatica?.quando) || !Array.isArray(mo.umc_automatica?.non_interviene) || !mo.umc_automatica.non_interviene.length) {
      err(F, 'ferite.morente.umc_automatica', 'quando interviene e i casi in cui non interviene (§5.14.3)');
    }
  }
  const st = r.stati?.elenco;
  if (!Array.isArray(st) || !st.length) err(F, 'stati.elenco', 'elenco {nome, durata} mancante');
  else {
    const ids = new Set();
    st.forEach((x, i) => {
      if (!isTesto(x?.nome)) err(F, `stati.elenco[${i}].nome`, 'nome mancante');
      if (!isTesto(x?.id)) err(F, `stati.elenco[${i}].id`, 'id mancante (serve a salvare gli Stati attivi della sessione)');
      else if (ids.has(x.id)) err(F, `stati.elenco[${i}].id`, `id "${x.id}" ripetuto`);
      else ids.add(x.id);
      // i promemoria sono riassunti nostri, non testo del manuale: va dichiarato
      if (x?.promemoria !== undefined && x.riassunto !== true) err(F, `stati.elenco[${i}].riassunto`, 'il promemoria è un riassunto: serve "riassunto": true');
      // sintesi approvate da Davide (05/10/2026) e A.119: testo per paragrafi, con la fonte
      if (x?.sintesi !== undefined && (!Array.isArray(x.sintesi) || !x.sintesi.length || !x.sintesi.every(isTesto) || !isTesto(x.sintesi_fonte))) err(F, `stati.elenco[${i}].sintesi`, 'elenco di paragrafi e «sintesi_fonte» attesi');
      // Stati implicati (Svenuto cade A Terra): devono esistere
      for (const k of x?.implica ?? []) if (!st.some((y) => y.id === k)) err(F, `stati.elenco[${i}].implica`, `"${k}" non è uno Stato`);
      // A.119: intensità selezionabili (penalità sostitutive, non cumulative)
      if (x?.intensita !== undefined) {
        const I = x.intensita;
        if (!Array.isArray(I?.valori) || !I.valori.length || !I.valori.every((v) => isIntero(v) && v < 0)) err(F, `stati.elenco[${i}].intensita.valori`, 'penalità intere negative, una per intensità');
        if (!isTesto(I?.prove) || (I.prove !== 'tutte' && !r.categorie_prove?.[I.prove])) err(F, `stati.elenco[${i}].intensita.prove`, '«tutte» o una categoria di categorie_prove');
        if (!isTesto(I?.etichetta) || !I.etichetta.includes('{n}') || !I.etichetta.includes('{v}')) err(F, `stati.elenco[${i}].intensita.etichetta`, 'testo con {n} (intensità) e {v} (penalità)');
      }
      // §5.15, §5.18: Stati con una perdita periodica di PV (src/periodici.js)
      if (x?.periodico !== undefined) {
        const P = `stati.elenco[${i}] (${x?.nome}).periodico`;
        const p = x.periodico;
        if (!isOggetto(p)) err(F, P, 'oggetto atteso');
        else {
          const d = p.danno;
          if (d !== 'valore' && d !== 'dalla_fonte' && !/^\d+d\d+([+-]\d+)?$/.test(String(d ?? ''))) err(F, `${P}.danno`, '«valore» (il valore X dello Stato), «dalla_fonte» o una formula di dadi («1d4»)');
          if (!Array.isArray(p.ignora) || !p.ignora.length) err(F, `${P}.ignora`, 'elenco di che cosa non riduce la perdita (armatura, parata, schivata, armatura_non_magica)');
          if (p.non_sotto_zero !== true) err(F, `${P}.non_sotto_zero`, 'true atteso: la perdita non porta i PV sotto 0 (§5.15)');
          if (typeof p.ferita_quando_azzera !== 'boolean') err(F, `${P}.ferita_quando_azzera`, 'booleano atteso (§5.15: arrivando a 0 PV non produce subito una Ferita)');
          if (!isTesto(p.a_zero_pv?.salvezza) || !isTesto(p.a_zero_pv?.testo)) err(F, `${P}.a_zero_pv`, 'servono «salvezza» e «testo»: a 0 PV la perdita richiede una Prova');
          if (!isTesto(p.fine)) err(F, `${P}.fine`, 'come finisce la perdita periodica');
          if (!isTesto(p.paragrafo)) err(F, `${P}.paragrafo`, 'paragrafo del manuale mancante');
          if (!Array.isArray(p.frasi) || !p.frasi.length) err(F, `${P}.frasi`, 'frasi del manuale mancanti');
        }
      }
    });
    // regole comuni delle perdite periodiche (§5.15, §5.18; Magia)
    const PR = r.stati?.periodici;
    if (!isOggetto(PR)) err(F, 'stati.periodici', 'regole comuni delle perdite periodiche mancanti (§5.18)');
    else {
      if (PR.quando !== 'iniziativa_fonte') err(F, 'stati.periodici.quando', '«iniziativa_fonte» atteso (§5.18: le ricorrenze seguono l’Iniziativa di chi ha procurato l’effetto)');
      if (PR.senza_fonte !== 'fine_round') err(F, 'stati.periodici.senza_fonte', '«fine_round» atteso (Magia: una fonte priva di Iniziativa usa la fine del RND)');
      if (PR.max_per_round !== 1) err(F, 'stati.periodici.max_per_round', '1 atteso (§5.18: al massimo una volta per Round)');
      if (!isTesto(PR.avviso) || !PR.avviso.includes('{valore}')) err(F, 'stati.periodici.avviso', 'testo dell’avviso con {stato}, {nome}, {valore}, {prima} e {dopo}');
      if (!Array.isArray(PR.frasi) || !PR.frasi.length) err(F, 'stati.periodici.frasi', 'frasi del manuale mancanti');
    }
  }
  // §1.6: moltiplicatori del danno con il Successo Magistrale (src/danno.js, usato anche da «Attacca!»)
  const MG = r.magistrale;
  if (!isIntero(MG?.raddoppio) || !isIntero(MG?.da_x2) || !isIntero(MG?.massimo)) err(F, 'magistrale', 'raddoppio, da_x2 e massimo interi attesi (§1.6)');
  else if (!(MG.raddoppio <= MG.da_x2 && MG.da_x2 <= MG.massimo)) err(F, 'magistrale', `raddoppio ≤ da_x2 ≤ massimo atteso (${MG.raddoppio}, ${MG.da_x2}, ${MG.massimo})`);
  if (MG?.solo_prima_applicazione !== true) err(F, 'magistrale.solo_prima_applicazione', 'true atteso (§1.6: solo la prima istanza di danno)');
  if (!Array.isArray(MG?.prima_di) || !MG.prima_di.includes('armatura')) err(F, 'magistrale.prima_di', '«difesa» e «armatura» attesi (§1.6: si applica prima della Parata e dell’Armatura)');
  if (!isTesto(MG?.promemoria)) err(F, 'magistrale.promemoria', 'promemoria per «Attacca!» mancante');
  // §5.19: Affaticamento, un unico Stato con la sua penalità
  const aft = r.affaticamento?.stati;
  if (!Array.isArray(aft) || !aft.length) err(F, 'affaticamento.stati', 'elenco {nome, penalita} mancante');
  else aft.forEach((x, i) => {
    if (!isTesto(x?.nome)) err(F, `affaticamento.stati[${i}].nome`, 'nome mancante');
    if (!isIntero(x?.penalita) || x.penalita > 0) err(F, `affaticamento.stati[${i}].penalita`, 'penalità intera ≤ 0 mancante');
  });
  // §5.20: Corruzione Oscura, un unico Stato con la sua penalità; l'ultimo (Oscuro) è irreversibile, senza penalità
  const cros = r.corruzione?.stati;
  if (!Array.isArray(cros) || !cros.length) err(F, 'corruzione.stati', 'elenco {nome, penalita} mancante (Giocatore §5.20)');
  else cros.forEach((x, i) => {
    if (!isTesto(x?.nome)) err(F, `corruzione.stati[${i}].nome`, 'nome mancante');
    if (x?.irreversibile === true ? x.penalita !== null : !isIntero(x?.penalita) || x.penalita > 0) {
      err(F, `corruzione.stati[${i}].penalita`, x?.irreversibile === true ? 'uno Stato irreversibile ha penalità null' : 'penalità intera ≤ 0 mancante');
    }
  });
  if (!isIntero(r.difese?.parata_distanza_arma) || r.difese.parata_distanza_arma > 0) err(F, 'difese.parata_distanza_arma', 'penalità intera ≤ 0 mancante (Giocatore §5.9)');
  if (!isIntero(r.punti_eroe?.distintivi_per_punto_eroe) || r.punti_eroe.distintivi_per_punto_eroe < 1) {
    err(F, 'punti_eroe.distintivi_per_punto_eroe', 'numero intero ≥ 1 mancante (§1.8.3)');
  }
  // Livello massimo degli incantesimi per Gradi taumaturgici (tabella del master): Gradi da 1,
  // senza buchi, livelli non decrescenti
  const t = r.taumaturgo?.livello_massimo_per_gradi;
  if (!Array.isArray(t) || !t.length) err(F, 'taumaturgo.livello_massimo_per_gradi', 'tabella {gradi, livello} mancante');
  else {
    t.forEach((x, i) => {
      if (x?.gradi !== i + 1) err(F, `taumaturgo.livello_massimo_per_gradi[${i}]`, `atteso gradi ${i + 1}, trovato ${JSON.stringify(x?.gradi)}`);
      if (!isIntero(x?.livello) || x.livello < 1) err(F, `taumaturgo.livello_massimo_per_gradi[${i}]`, 'livello intero ≥ 1 mancante');
      else if (i && isIntero(t[i - 1]?.livello) && x.livello < t[i - 1].livello) err(F, `taumaturgo.livello_massimo_per_gradi[${i}]`, 'il livello non può scendere al crescere dei Gradi');
    });
    const gm = r.avanzamento?.grado_massimo;
    if (isIntero(gm) && t.length < gm) err(F, 'taumaturgo.livello_massimo_per_gradi', `servono le righe fino a ${gm} Gradi`);
  }
}

function validaSalvezzeBonus(F, chiave, salvezze, idSalvezze, err) {
  if (!isOggetto(salvezze)) { err(F, chiave, 'bonus alle Salvezze mancanti'); return; }
  for (const id of idSalvezze) {
    if (![0, 1].includes(salvezze[id])) err(F, `${chiave}.${id}`, `deve valere 0 o 1, trovato ${JSON.stringify(salvezze[id])}`);
  }
  for (const id of Object.keys(salvezze)) {
    if (!idSalvezze.includes(id)) err(F, `${chiave}.${id}`, `"${id}" non è una Salvezza`);
  }
}

function validaCorporazioni(c, sigle, nomiAbilita, idSalvezze, car, err) {
  if (!isOggetto(c)) return;
  const F = 'corporazioni';
  const min = car?.valore_minimo, max = car?.valore_massimo;
  const ids = new Set();
  listaNominata(F, c, 'corporazioni', err).forEach((x, i) => {
    const k = `corporazioni[${i}] (${x.nome})`;
    // id stabile per file e immagini (img/corporazioni/<id>-96.png, img/sfondi/<id>.jpg)
    if (!isTesto(x.id) || !/^[a-z0-9-]+$/.test(x.id)) err(F, `${k}.id`, 'id mancante (minuscole, cifre e trattini)');
    else if (ids.has(x.id)) err(F, `${k}.id`, `id "${x.id}" ripetuto`);
    else ids.add(x.id);
    const valori = isOggetto(x.caratteristiche) ? x.caratteristiche : {};
    if (!isOggetto(x.caratteristiche)) err(F, `${k}.caratteristiche`, 'valori mancanti');
    for (const s of sigle) {
      const v = valori[s];
      if (!isIntero(v) || v < min || v > max) err(F, `${k}.caratteristiche.${s}`, `deve essere un intero fra ${min} e ${max}, trovato ${JSON.stringify(v)}`);
    }
    for (const s of Object.keys(valori)) if (!sigle.has(s)) err(F, `${k}.caratteristiche.${s}`, `"${s}" non è una Caratteristica`);

    const ab = Array.isArray(x.abilita_bonus) ? x.abilita_bonus : [];
    if (ab.length !== ABILITA_CORPORAZIONE) err(F, `${k}.abilita_bonus`, `attese ${ABILITA_CORPORAZIONE} Abilità, trovate ${ab.length}`);
    if (new Set(ab).size !== ab.length) err(F, `${k}.abilita_bonus`, 'Abilità ripetute');
    ab.forEach((n) => { if (!nomiAbilita.has(n)) err(F, `${k}.abilita_bonus`, `"${n}" non è un'Abilità esistente`); });
    validaSalvezzeBonus(F, `${k}.salvezze`, x.salvezze, idSalvezze, err);
  });
}

function validaAddestramenti(a, nomiAbilita, idSalvezze, regole, err) {
  if (!isOggetto(a)) return new Set();
  const F = 'addestramenti';
  const lista = listaNominata(F, a, 'addestramenti', err);
  lista.forEach((x, i) => {
    const k = `addestramenti[${i}] (${x.nome})`;
    // §2.2 del 29/09: le basi delle Abilità vengono dalla prima Classe (classi.json → competenze)
    if (x.valori_base !== undefined) err(F, `${k}.valori_base`, 'l’Addestramento non assegna più valori base alle Abilità: si ricavano dalla prima Classe (§2.3)');
    if (!isTesto(x.vantaggio?.nome) || !isTesto(x.vantaggio?.testo)) err(F, `${k}.vantaggio`, 'servono "nome" e "testo" (§2.10)');
    validaUsi(F, `${k}.vantaggio`, x.vantaggio?.usi, err);
    validaSalvezzeBonus(F, `${k}.salvezze`, x.salvezze, idSalvezze, err);
  });
  return new Set(lista.map((x) => x.nome));
}

function validaIncantesimi(inc, regole, err) {
  const macro = new Map();
  if (!isOggetto(inc)) return macro;
  const F = 'incantesimi';
  for (const [i, m] of (Array.isArray(inc.macrofamiglie) ? inc.macrofamiglie : []).entries()) {
    if (!isTesto(m?.nome) || !Array.isArray(m.specializzazioni)) { err(F, `macrofamiglie[${i}]`, 'servono "nome" e "specializzazioni"'); continue; }
    macro.set(m.nome, new Set(m.specializzazioni));
  }
  if (macro.size === 0) err(F, 'macrofamiglie', 'lista mancante');

  const lista = listaNominata(F, inc, 'incantesimi', err);
  // 27/10/2026 (lotto 131): un incantesimo si riconosce dal suo «id», mai dal nome (un nome parziale o un ordine
  // dell'elenco hanno già scambiato Esorcizzare Oscurità con Esorcizzare Corruzione). Id unico, stabile, e nomi che
  // non si confondono fra loro.
  const idVisti = new Map();
  const senzaAccenti = (n) => String(n).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const nomiVisti = new Map();
  lista.forEach((x, i) => {
    const k = `incantesimi[${i}] (${x?.nome})`;
    if (!isTesto(x?.id) || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(x.id)) err(F, `${k}.id`, 'serve un identificativo minuscolo senza spazi (es. esorcizzare-oscurita)');
    else if (idVisti.has(x.id)) err(F, `${k}.id`, `identificativo "${x.id}" duplicato (anche in "${idVisti.get(x.id)}")`);
    else idVisti.set(x.id, x.nome);
    const n = senzaAccenti(x?.nome);
    if (nomiVisti.has(n)) err(F, `${k}.nome`, `nome che si confonde con "${nomiVisti.get(n)}" (stesso nome senza accenti e maiuscole)`);
    else nomiVisti.set(n, x?.nome);
  });
  const perSpec = new Map();
  const schede = new Set();
  lista.forEach((x, i) => {
    const k = `incantesimi[${i}] (${x.nome})`;
    if (!macro.has(x.macrofamiglia)) { err(F, `${k}.macrofamiglia`, `"${x.macrofamiglia}" non è una macrofamiglia`); return; }
    if (!macro.get(x.macrofamiglia).has(x.specializzazione)) {
      err(F, `${k}.specializzazione`, `"${x.specializzazione}" non appartiene alla macrofamiglia ${x.macrofamiglia}`);
      return;
    }
    if (!isIntero(x.livello_base)) err(F, `${k}.livello_base`, 'deve essere un intero');
    validaSchedaIncantesimo(F, k, x, err);
    if (schede.has(x.scheda)) err(F, `${k}.scheda`, `scheda ${x.scheda} duplicata`);
    schede.add(x.scheda);
    const chiave = `${x.macrofamiglia} / ${x.specializzazione}`;
    if (!perSpec.has(chiave)) perSpec.set(chiave, []);
    perSpec.get(chiave).push(x.livello_base);
  });

  const quanti = regole?.incantesimi?.per_specializzazione;
  const schema = regole?.incantesimi?.schema_livello_base ?? {};
  const totaleSpec = [...macro.values()].reduce((s, sp) => s + sp.size, 0);
  if (isIntero(quanti) && lista.length !== quanti * totaleSpec) {
    err(F, 'incantesimi', `attesi ${quanti * totaleSpec} incantesimi (${quanti} × ${totaleSpec} specializzazioni), trovati ${lista.length}`);
  }
  for (const [m, specs] of macro) {
    for (const s of specs) {
      const livelli = perSpec.get(`${m} / ${s}`) ?? [];
      if (isIntero(quanti) && livelli.length !== quanti) err(F, `${m} / ${s}`, `attesi ${quanti} incantesimi, trovati ${livelli.length}`);
      for (const [lv, n] of Object.entries(schema)) {
        const trovati = livelli.filter((l) => l === Number(lv)).length;
        if (trovati !== n) err(F, `${m} / ${s}`, `attesi ${n} incantesimi di livello base ${lv}, trovati ${trovati}`);
      }
      const estranei = livelli.filter((l) => !(String(l) in schema));
      if (estranei.length) err(F, `${m} / ${s}`, `livelli base non previsti: ${estranei.join(', ')}`);
    }
  }
  return macro;
}

/**
 * Scheda di un incantesimo (Magia, sezioni 13 e 16–23). La descrizione è obbligatoria;
 * gli altri campi possono valere "TODO(Davide)" se l'estrazione non è certa.
 */
function validaSchedaIncantesimo(F, k, x, err) {
  if (!isTesto(x.descrizione)) err(F, `${k}.descrizione`, 'descrizione mancante o vuota');
  for (const campo of ['intestazione', 'lancio']) {
    if (x[campo] !== undefined && !isTesto(x[campo])) err(F, `${k}.${campo}`, 'deve essere un testo non vuoto');
  }
  if (x.versioni === undefined || isTodo(x.versioni)) return;
  if (!Array.isArray(x.versioni) || x.versioni.length === 0 || !x.versioni.every(isOggetto)) {
    err(F, `${k}.versioni`, 'deve essere una lista di righe {intestazione: valore} oppure "TODO(Davide)"');
    return;
  }
  const colonne = Object.keys(x.versioni[0]);
  if (!/^Livello/.test(colonne[0] ?? '')) err(F, `${k}.versioni`, `la prima colonna deve essere il Livello, trovato "${colonne[0]}"`);
  x.versioni.forEach((r, j) => {
    if (Object.keys(r).join('|') !== colonne.join('|')) err(F, `${k}.versioni[${j}]`, 'colonne diverse dalla prima riga');
  });
  if (isIntero(x.livello_base) && !x.versioni.some((r) => String(Object.values(r)[0]).trim() === String(x.livello_base))) {
    err(F, `${k}.versioni`, `manca la riga del livello base ${x.livello_base}`);
  }
}

/**
 * Avvisi non bloccanti: valori marcati TODO in campi descrittivi. L'app parte lo stesso,
 * ma li segnala (per esempio le descrizioni delle Caratteristiche, che il manuale non ha).
 */
export function avvisiDati(dati) {
  const avvisi = [];
  const avv = (file, chiave, problema) => avvisi.push({ file: `${file}.json`, chiave, problema });
  (dati?.caratteristiche?.caratteristiche ?? []).forEach((c, i) => {
    if (isTodo(c?.descrizione)) avv('caratteristiche', `caratteristiche[${i}] (${c.sigla}).descrizione`, 'descrizione da completare (TODO)');
  });
  (dati?.incantesimi?.incantesimi ?? []).forEach((x, i) => {
    for (const campo of ['intestazione', 'lancio', 'descrizione', 'versioni', 'regole']) {
      if (isTodo(x?.[campo])) avv('incantesimi', `incantesimi[${i}] (${x.nome}).${campo}`, 'da completare (TODO)');
    }
  });
  // Talenti v1.0 (25/10/2026): un valore che il file non dà si segna «da_definire» (elenco di che cosa manca) e diventa
  // un avviso, mai un errore; vale per Talenti e Specializzazioni
  const daDefinire = (file, lista, nome) => (lista ?? []).forEach((x, i) => {
    for (const d of Array.isArray(x?.da_definire) ? x.da_definire : x?.da_definire ? [x.da_definire] : []) avv(file, `${nome}[${i}] (${x.nome})`, `da definire: ${d}`);
  });
  daDefinire('talenti_liberi', dati?.talenti_liberi?.talenti, 'talenti');
  daDefinire('specializzazioni', dati?.specializzazioni?.specializzazioni, 'specializzazioni');
  (dati?.talenti_liberi?.talenti ?? []).forEach((x, i) => {
    if (x?.provvisorio) avv('talenti_liberi', `talenti[${i}] (${x.nome})`, 'Talento provvisorio: ricavato dalle citazioni del Manuale della Magia, prerequisiti da definire (TODO)');
    else if (isTodo(x?.tipo)) avv('talenti_liberi', `talenti[${i}] (${x.nome}).tipo`, 'passivo o attivo da definire (TODO)');
  });
  (dati?.tecniche_interiori?.tecniche ?? []).forEach((x, i) => {
    for (const c of ['costo', 'azione', 'bersaglio', 'durata']) if (isTodo(x?.[c])) avv('tecniche_interiori', `tecniche[${i}] (${x.nome}).${c}`, 'non indicato nella scheda (TODO)');
  });
  // §2.16: requisiti di FOR del manuale diversi dal catalogo, lasciati in sospeso con un TODO(Davide)
  for (const [classe, c] of Object.entries(dati?.dotazioni?.classi ?? {})) {
    (c?.gruppi ?? []).forEach((g, i) => (g?.opzioni ?? []).forEach((o, j) => {
      const todo = Object.keys(o ?? {}).find((k) => k.startsWith('TODO('));
      if (todo) avv('dotazioni', `classi.${classe}.gruppi[${i}].opzioni[${j}] (${o.nome})`, `${o[todo]}`);
    }));
  }
  return avvisi;
}

// ---------------------------------------------------------------------------
// Avanzamento (cap. 8)

const EVENTO = /^(creazione|talento_libero|grado_classe|(caratteristiche|salvezze|azione_principale):\+\d+|punti_abilita:\d+)$/;

/** Fasce {da, a, <campo>} che coprono 1..max senza buchi né sovrapposizioni. */
function validaFasce(F, chiave, fasce, campo, max, err) {
  if (!Array.isArray(fasce) || !fasce.length) { err(F, chiave, 'tabella mancante'); return; }
  let atteso = 1;
  fasce.forEach((f, i) => {
    if (!isIntero(f?.da) || !isIntero(f?.a) || !isIntero(f?.[campo]) || f.da > f.a) {
      err(F, `${chiave}[${i}]`, `servono da, a e ${campo} interi con da ≤ a`);
      return;
    }
    if (f.da !== atteso) err(F, `${chiave}[${i}]`, `la fascia dovrebbe iniziare dal livello ${atteso}, inizia da ${f.da}`);
    atteso = f.a + 1;
  });
  if (atteso !== max + 1) err(F, chiave, `le fasce devono arrivare al livello ${max}, arrivano al ${atteso - 1}`);
}

function validaAvanzamento(r, err) {
  if (!isOggetto(r)) return;
  const F = 'regole';
  const av = r.avanzamento;
  if (!isOggetto(av)) { err(F, 'avanzamento', 'blocco mancante (cap. 8)'); return; }
  const max = av.livello_massimo;
  if (!isIntero(max) || max < 1) { err(F, 'avanzamento.livello_massimo', 'intero ≥ 1 mancante'); return; }
  const eventi = Array.isArray(av.eventi) ? av.eventi : [];
  // §8.1: una voce per ogni livello, senza buchi
  for (let l = 1; l <= max; l++) {
    const voce = eventi.filter((e) => e?.livello === l);
    if (voce.length !== 1) { err(F, 'avanzamento.eventi', `il livello ${l} deve comparire una volta, compare ${voce.length} volte`); continue; }
    if (!Array.isArray(voce[0].eventi)) { err(F, `avanzamento.eventi (livello ${l})`, 'serve una lista di eventi'); continue; }
    for (const e of voce[0].eventi) if (!EVENTO.test(e)) err(F, `avanzamento.eventi (livello ${l})`, `evento "${e}" sconosciuto`);
  }
  if (!eventi.find((e) => e?.livello === 1)?.eventi?.includes('creazione')) err(F, 'avanzamento.eventi', 'il livello 1 deve essere la creazione');
  for (const e of eventi) if (!isIntero(e?.livello) || e.livello < 1 || e.livello > max) err(F, 'avanzamento.eventi', `livello ${JSON.stringify(e?.livello)} fuori da 1–${max}`);
  validaFasce(F, 'avanzamento.massimo_caratteristica', av.massimo_caratteristica, 'massimo', max, err);
  validaFasce(F, 'salvezze.avanzamento_per_livello', r.salvezze?.avanzamento_per_livello, 'bonus', max, err);
  // coerenza fra gli eventi "salvezze:+N" e la tabella del §1.2.3
  let cumulato = 0;
  for (let l = 1; l <= max; l++) {
    for (const e of eventi.find((x) => x?.livello === l)?.eventi ?? []) {
      const m = /^salvezze:\+(\d+)$/.exec(e);
      if (m) cumulato += Number(m[1]);
    }
    const tab = (r.salvezze?.avanzamento_per_livello ?? []).find((f) => l >= f.da && l <= f.a)?.bonus;
    if (isIntero(tab) && tab !== cumulato) {
      err(F, 'avanzamento.eventi', `al livello ${l} gli eventi danno Salvezze +${cumulato}, la tabella salvezze.avanzamento_per_livello +${tab}`);
      break;
    }
  }
  for (const k of ['classi_massime', 'grado_massimo', 'livello_massimo_incantesimi', 'tetto_salvezza']) {
    if (!isIntero(av[k]) || av[k] < 1) err(F, `avanzamento.${k}`, 'intero ≥ 1 mancante');
  }
  for (const k of ['gradi_talento_fisso', 'gradi_talento_a_scelta']) {
    if (!Array.isArray(av[k]) || !av[k].every(isIntero)) err(F, `avanzamento.${k}`, 'lista di Gradi mancante');
  }
}

function validaSpecializzazioni(s, nomiAbilita, err) {
  const ids = new Set();
  if (!isOggetto(s)) return ids;
  const F = 'specializzazioni';
  const lista = Array.isArray(s.specializzazioni) ? s.specializzazioni : [];
  if (!lista.length) err(F, 'specializzazioni', 'lista mancante');
  lista.forEach((x, i) => {
    const k = `specializzazioni[${i}] (${x?.nome})`;
    if (!isTesto(x?.id) || !isTesto(x?.nome)) { err(F, `specializzazioni[${i}]`, 'servono "id" e "nome"'); return; }
    if (ids.has(x.id)) err(F, `${k}.id`, `id "${x.id}" duplicato`);
    ids.add(x.id);
    if (!['armi', 'mistiche', 'operative_sociali_professionali'].includes(x.gruppo)) err(F, `${k}.gruppo`, `gruppo "${x.gruppo}" sconosciuto`);
    if (!Array.isArray(x.abilita)) err(F, `${k}.abilita`, 'deve essere una lista');
    else x.abilita.forEach((a) => { if (!nomiAbilita.has(a)) err(F, `${k}.abilita`, `"${a}" non è un'Abilità esistente`); });
    if (x.gruppo !== 'armi' && !(x.abilita?.length)) err(F, `${k}.abilita`, 'serve almeno un’Abilità interessata');
    if (!isTesto(x.ambito)) err(F, `${k}.ambito`, 'ambito mancante');
    if (!isOggetto(x.effetto)) err(F, `${k}.effetto`, 'effetto mancante');
    // Talenti v1.0 (25/10/2026): ogni voce dice la sua categoria
    if (x.categoria !== 'specializzazione') err(F, `${k}.categoria`, 'atteso "specializzazione"');
    validaUsi(F, k, x.usi, err);
  });
  if (isIntero(s.attesi?.specializzazioni) && lista.length !== s.attesi.specializzazioni) err(F, 'specializzazioni', `attese ${s.attesi.specializzazioni} Specializzazioni (campo "attesi"), trovate ${lista.length}`);
  return ids;
}

// Talenti v1.0 (25/10/2026): ogni Classe ha il suo elenco di Specializzazioni, ogni voce esiste, ogni Specializzazione
// sta in almeno un elenco; i gruppi e gli accessi da Talento puntano a voci esistenti
function validaSpecializzazioniPerClasse(dati, idSpec, err) {
  const s = dati.specializzazioni;
  if (!isOggetto(s)) return;
  const F = 'specializzazioni';
  const pc = isOggetto(s.per_classe) ? s.per_classe : null;
  if (!pc) { err(F, 'per_classe', 'elenchi delle Specializzazioni per Classe mancanti'); return; }
  const usate = new Set();
  for (const c of dati.classi?.classi ?? []) {
    const l = pc[c.nome];
    if (!Array.isArray(l) || !l.length) { err(F, `per_classe.${c.nome}`, 'la Classe non ha il suo elenco di Specializzazioni'); continue; }
    for (const id of l) { if (!idSpec.has(id)) err(F, `per_classe.${c.nome}`, `"${id}" non è una Specializzazione`); usate.add(id); }
    if (new Set(l).size !== l.length) err(F, `per_classe.${c.nome}`, 'voci ripetute');
  }
  for (const k of Object.keys(pc)) if (!k.startsWith('_') && !(dati.classi?.classi ?? []).some((c) => c.nome === k)) err(F, `per_classe.${k}`, `"${k}" non è una Classe`);
  for (const id of idSpec) if (!usate.has(id)) err(F, 'per_classe', `"${id}" non sta nell’elenco di nessuna Classe`);
  // Giocatore 0.54 §8.10: voci tolte dal manuale (A.229 per il Potere, A.230 per le altre)
  const classeEsiste = (k) => (dati.classi?.classi ?? []).some((c) => c.nome === k);
  for (const [k, l] of Object.entries(isOggetto(s.per_classe_tolte) ? s.per_classe_tolte : {})) {
    if (k.startsWith('_')) continue;
    if (!classeEsiste(k)) { err(F, `per_classe_tolte.${k}`, `"${k}" non è una Classe`); continue; }
    if (!Array.isArray(l)) { err(F, `per_classe_tolte.${k}`, 'elenco di id atteso'); continue; }
    for (const id of l) {
      if (!idSpec.has(id)) err(F, `per_classe_tolte.${k}`, `"${id}" non è una Specializzazione`);
      else if ((pc[k] ?? []).includes(id)) err(F, `per_classe_tolte.${k}`, `"${id}" è tolta ma sta ancora nell’elenco della Classe`);
    }
  }
  // A.229 (Davide, 01/11/2026): gli elenchi sono quelli del manuale; le voci di Potere tenute per la A.185 sono uscite
  if (s.potere_in_attesa_a229 !== undefined) err(F, 'potere_in_attesa_a229', 'la A.229 è risposta (01/11/2026): le voci di Potere stanno fra le tolte (per_classe_tolte), non in attesa');
  for (const [g, l] of Object.entries(isOggetto(s.gruppi) ? s.gruppi : {})) {
    if (g.startsWith('_')) continue;
    if (!Array.isArray(l) || !l.every((id) => idSpec.has(id))) err(F, `gruppi.${g}`, 'elenco di id di Specializzazioni atteso');
  }
  const idTal = new Set((dati.talenti_liberi?.talenti ?? []).map((t) => t.id));
  (Array.isArray(s.accessi_da_talenti) ? s.accessi_da_talenti : []).forEach((a, i) => {
    if (!Array.isArray(a?.talenti) || !a.talenti.every((id) => idTal.has(id))) err(F, `accessi_da_talenti[${i}].talenti`, 'id di Talenti esistenti attesi');
    if (!Array.isArray(s.gruppi?.[a?.gruppo])) err(F, `accessi_da_talenti[${i}].gruppo`, `"${a?.gruppo}" non è un gruppo di «gruppi»`);
  });
}

// regole.json → avanzamento.progressione_talenti: tre categorie, livelli distinti, una scelta per livello (p. 1 del file)
function validaProgressioneTalenti(dati, err) {
  const P = dati.regole?.avanzamento?.progressione_talenti;
  if (P === undefined) return;
  const F = 'regole';
  const max = dati.regole.avanzamento.livello_massimo;
  const tutti = [];
  for (const c of ['talento_libero', 'maestria', 'specializzazione']) {
    const l = P[c];
    if (!Array.isArray(l) || !l.length || !l.every((n) => isIntero(n) && n >= 1 && n <= max)) { err(F, `avanzamento.progressione_talenti.${c}`, `elenco di livelli fra 1 e ${max}`); continue; }
    tutti.push(...l);
  }
  if (new Set(tutti).size !== tutti.length) err(F, 'avanzamento.progressione_talenti', 'un livello compare in più categorie: una scelta per livello');
  if (!P.specializzazione?.includes(1)) err(F, 'avanzamento.progressione_talenti.specializzazione', 'la Specializzazione del Grado iniziale (1° livello) manca');
}

const MOLTEPLICITA = { una: null, per_caratteristica: 'caratteristica', per_salvezza_max2: 'salvezza', illimitata: null, limitata: null };
const EFFETTI_NOTI = new Set(['iniziativa', 'pv', 'pm', 'salvezza', 'movimento', 'tecniche', 'accessoMagia', 'incantesimi', 'livelloMax', 'livelloMaxIncantesimi', 'magia', 'meditazione', 'attacco_distanza', 'attacco_ravvicinato', 'lancio', 'valori']);
// effetti.magia: valori che sostituiscono la base di regole.json → lancio (numeri) o capacità (true)
const EFFETTI_MAGIA = { focalizzazione_va: 'numero', penalita_ingaggio: 'numero', penalita_contromagia: 'numero', tiro_armi_da_lancio: 'numero', contromagia: 'vero', contromagia_senza_conoscenza: 'vero', occultata: 'vero' };
const EFFETTI_MEDITAZIONE = { accesso: 'vero', pm_per_ora: 'numero', moltiplicatore_ore: 'numero' };

// Bonus e malus di circostanza (src/circostanze.js): limiti interi, categorie con Abilità esistenti, senza sovrapporsi
function validaCircostanza(dati, err) {
  const C = dati.regole?.circostanza;
  if (C === undefined) return;
  const F = 'regole';
  if (!isOggetto(C) || !isIntero(C.minimo) || !isIntero(C.massimo) || C.minimo >= 0 || C.massimo <= 0) { err(F, 'circostanza', 'servono «minimo» < 0 e «massimo» > 0 interi'); return; }
  const nomi = new Set((dati.abilita?.abilita ?? []).map((a) => a.nome));
  const viste = new Set();
  const ids = new Set();
  (Array.isArray(C.categorie) ? C.categorie : []).forEach((c, i) => {
    const P = `circostanza.categorie[${i}]`;
    if (!isTesto(c?.id) || ids.has(c.id) || c.id === 'tutto') err(F, `${P}.id`, 'id mancante, ripetuto o riservato («tutto»)');
    ids.add(c?.id);
    if (!isTesto(c?.nome)) err(F, `${P}.nome`, 'nome mancante');
    for (const a of c?.abilita ?? []) {
      if (!nomi.has(a)) err(F, `${P}.abilita`, `«${a}» non è un'Abilità`);
      else if (viste.has(a)) err(F, `${P}.abilita`, `«${a}» è già in un'altra categoria`);
      viste.add(a);
    }
    if (!(c?.abilita?.length || c?.altre_abilita || c?.salvezze || c?.iniziativa)) err(F, P, 'la categoria non tocca nulla');
  });
  if (!ids.size) err(F, 'circostanza.categorie', 'elenco delle categorie mancante');
}

// Sintesi operative dei Talenti per la SS (decisione 112): { testo, rif, stato } con stato «da_verificare» o «approvata»
function validaSintesiTalenti(dati, err) {
  const controlla = (F, k, x) => {
    if (x === undefined) return;
    if (!x || typeof x.testo !== 'string' || !x.testo.trim()) err(F, `${k}.sintesi.testo`, 'serve il testo della sintesi');
    else if (typeof x.rif !== 'string' || !x.rif.trim()) err(F, `${k}.sintesi.rif`, 'serve il riferimento al manuale');
    else if (!['da_verificare', 'approvata'].includes(x.stato)) err(F, `${k}.sintesi.stato`, `«${x.stato}»: atteso da_verificare o approvata`);
  };
  Object.entries(dati.classi?.classi ?? {}).forEach(([i, cl]) => [...(cl?.talenti_fissi ?? []), ...(cl?.talenti_a_scelta ?? [])].forEach((t) => controlla('classi', `classi[${i}] (${cl.nome}) ${t?.nome}`, t?.sintesi)));
  (dati.talenti_liberi?.talenti ?? []).forEach((t, i) => controlla('talenti_liberi', `talenti[${i}] (${t?.nome})`, t?.sintesi));
}

const CATEGORIE_TALENTO = ['talento_libero', 'maestria', 'superato'];
function validaTalentiLiberi(t, idSpec, err, addestramenti = [], classi = []) {
  if (!isOggetto(t)) return;
  const F = 'talenti_liberi';
  const lista = Array.isArray(t.talenti) ? t.talenti : [];
  const ids = new Set();
  lista.forEach((x, i) => {
    if (!isTesto(x?.id) || !isTesto(x?.nome)) { err(F, `talenti[${i}]`, 'servono "id" e "nome"'); return; }
    if (ids.has(x.id) || idSpec.has(x.id)) err(F, `talenti[${i}] (${x.nome}).id`, `id "${x.id}" duplicato (anche fra le Specializzazioni)`);
    ids.add(x.id);
  });
  const condizioni = isOggetto(t.condizioni_prerequisiti) ? t.condizioni_prerequisiti : {};
  for (const [c, v] of Object.entries(condizioni)) {
    if (c.startsWith('_')) continue;
    if (!isOggetto(v) || !isTesto(v.descrizione)) err(F, `condizioni_prerequisiti.${c}`, 'serve { descrizione, addestramento?, talenti?, sempre? }');
    else if (v.sempre !== undefined && v.sempre !== true) err(F, `condizioni_prerequisiti.${c}.sempre`, 'deve valere true (o mancare)');
    else {
      if (v.addestramento !== undefined && !addestramenti.includes(v.addestramento)) err(F, `condizioni_prerequisiti.${c}.addestramento`, `"${v.addestramento}" non è un Addestramento`);
      for (const id of v.talenti ?? []) if (!ids.has(id)) err(F, `condizioni_prerequisiti.${c}.talenti`, `"${id}" non è un Talento`);
      // Talenti v1.0: un Talento di Classe che dà accesso (Arti Marziali Migliorate: Addestramento al Combattimento Senz’Armi)
      const nomiClasse = new Set(classi.flatMap((k) => [...(k.talenti_fissi ?? []), ...(k.talenti_a_scelta ?? [])].map((x) => x.nome)));
      for (const n of v.talenti_di_classe ?? []) if (!nomiClasse.has(n)) err(F, `condizioni_prerequisiti.${c}.talenti_di_classe`, `"${n}" non è un Talento di Classe`);
    }
  }
  // un prerequisito è un Talento o una Specializzazione, una condizione, «addestramento:<nome>»; «non:» lo nega
  const esiste = (p) => {
    const base = p.startsWith('non:') ? p.slice(4) : p;
    if (base.startsWith('addestramento:')) return addestramenti.includes(base.slice('addestramento:'.length));
    return ids.has(base) || idSpec.has(base) || (!base.startsWith('_') && base in condizioni);
  };
  const sezioni = isOggetto(t.sezioni) ? t.sezioni : {};
  lista.forEach((x, i) => {
    if (!isOggetto(x)) return;
    const k = `talenti[${i}] (${x.nome})`;
    if (!(x.sezione in sezioni)) err(F, `${k}.sezione`, `sezione "${x.sezione}" non descritta in "sezioni"`);
    if (!['passivo', 'attivo'].includes(x.tipo) && !isTodo(x.tipo)) err(F, `${k}.tipo`, 'deve essere "passivo", "attivo" o "TODO(Davide)"');
    if (!isTesto(x.testo)) err(F, `${k}.testo`, 'testo mancante');
    if (Array.isArray(x.prerequisiti)) {
      x.prerequisiti.forEach((p) => { if (!esiste(p)) err(F, `${k}.prerequisiti`, `"${p}" non è un Talento, una Specializzazione, una condizione di «condizioni_prerequisiti» o un Addestramento`); });
    } else if (!(isTodo(x.prerequisiti) && x.provvisorio === true)) {
      err(F, `${k}.prerequisiti`, 'lista di id (vuota se nessun prerequisito); "TODO(Davide)" solo per i Talenti provvisori');
    }
    if (!(x.molteplicita in MOLTEPLICITA)) err(F, `${k}.molteplicita`, `"${x.molteplicita}" sconosciuta`);
    // Talenti v1.0 (25/10/2026): categoria; le voci superate dicono da che cosa
    if (!CATEGORIE_TALENTO.includes(x.categoria)) err(F, `${k}.categoria`, `attesa una fra ${CATEGORIE_TALENTO.join(', ')}`);
    if (x.categoria === 'superato') {
      if (!(ids.has(x.sostituito_da) || idSpec.has(x.sostituito_da))) err(F, `${k}.sostituito_da`, `"${x.sostituito_da}" non è un Talento né una Specializzazione`);
      if (x.solo_regime_nuovo) err(F, `${k}.solo_regime_nuovo`, 'una voce superata non può essere solo del regime nuovo');
    } else if (x.sostituito_da !== undefined) err(F, `${k}.sostituito_da`, 'solo le voci superate hanno «sostituito_da»');
    if (x.solo_regime_nuovo && Array.isArray(x.prerequisiti)) {
      for (const p of x.prerequisiti) {
        const base = p.startsWith('non:') ? p.slice(4) : p;
        if (lista.find((y) => y.id === base)?.categoria === 'superato') err(F, `${k}.prerequisiti`, `"${p}" è una voce superata: il prerequisito va riferito alla voce nuova`);
      }
    }
    else if ((MOLTEPLICITA[x.molteplicita] ?? null) !== (x.parametro ?? null)) {
      err(F, `${k}.parametro`, `con molteplicità "${x.molteplicita}" il parametro deve essere ${JSON.stringify(MOLTEPLICITA[x.molteplicita])}`);
    }
    if (x.molteplicita === 'limitata' && (!isIntero(x.max_acquisizioni) || x.max_acquisizioni < 2)) err(F, `${k}.max_acquisizioni`, 'intero ≥ 2 richiesto con molteplicità "limitata"');
    validaUsi(F, k, x.usi, err);
    if (x.effetti !== undefined) {
      if (!isOggetto(x.effetti)) err(F, `${k}.effetti`, 'deve essere un oggetto');
      else for (const e of Object.keys(x.effetti)) {
        if (!EFFETTI_NOTI.has(e)) err(F, `${k}.effetti.${e}`, 'effetto sconosciuto al motore di calcolo');
        const tabella = e === 'magia' ? EFFETTI_MAGIA : e === 'meditazione' ? EFFETTI_MEDITAZIONE : null;
        if (!tabella) continue;
        for (const [c, v] of Object.entries(isOggetto(x.effetti[e]) ? x.effetti[e] : {})) {
          if (!(c in tabella)) err(F, `${k}.effetti.${e}.${c}`, 'effetto sconosciuto al motore di calcolo');
          else if (tabella[c] === 'numero' ? !isIntero(v) : v !== true) err(F, `${k}.effetti.${e}.${c}`, tabella[c] === 'numero' ? 'numero intero atteso' : 'deve valere true');
        }
      }
    }
    for (const inc of x.incompatibile_con ?? []) {
      if (!/^(addestramento|classi|talenti):.+$/.test(inc)) err(F, `${k}.incompatibile_con`, `"${inc}": atteso "addestramento:…", "classi:…" o "talenti:…"`);
    }
  });
  for (const [c, n] of Object.entries(t.attesi_categorie ?? {})) {
    if (c.startsWith('_')) continue;
    const trovati = lista.filter((x) => x?.categoria === c).length;
    if (trovati !== n) err(F, 'talenti', `attese ${n} voci di categoria "${c}" (campo "attesi_categorie"), trovate ${trovati}`);
  }
  for (const [sez, n] of Object.entries(t.attesi ?? {})) {
    if (sez.startsWith('_')) continue;
    const trovati = lista.filter((x) => x?.sezione === sez || x?.sezione?.startsWith(`${sez}.`)).length;
    if (trovati !== n) err(F, 'talenti', `attesi ${n} Talenti nel §${sez} (campo "attesi"), trovati ${trovati}`);
  }
}

function validaTecniche(t, err) {
  if (!isOggetto(t)) return;
  const F = 'tecniche_interiori';
  if (!Array.isArray(t.regole_comuni) || !t.regole_comuni.length) err(F, 'regole_comuni', 'regole comuni del §8.9.1 mancanti');
  const ids = new Set();
  (Array.isArray(t.tecniche) ? t.tecniche : []).forEach((x, i) => {
    const k = `tecniche[${i}] (${x?.nome})`;
    if (!isTesto(x?.id) || !isTesto(x?.nome)) { err(F, `tecniche[${i}]`, 'servono "id" e "nome"'); return; }
    if (ids.has(x.id)) err(F, `${k}.id`, `id "${x.id}" duplicato`);
    ids.add(x.id);
    if (!/^(generica|lottatore|scuola:.+)$/.test(x.gruppo ?? '')) err(F, `${k}.gruppo`, 'atteso "generica", "lottatore" o "scuola:<nome>"');
    for (const c of ['costo', 'azione', 'bersaglio', 'durata', 'testo']) if (!isTesto(x[c])) err(F, `${k}.${c}`, 'campo mancante o vuoto');
    // «Attiva» (§8.9.1, src/tecniche.js): costo in PM fisso, oppure una tabella di costi a scelta
    const opzioni = Array.isArray(x.opzioni_costo) ? x.opzioni_costo : null;
    if (opzioni) {
      if (!opzioni.length) err(F, `${k}.opzioni_costo`, 'tabella dei costi vuota');
      opzioni.forEach((o, j) => { if (!isIntero(o?.pm) || o.pm < 0 || !isTesto(o?.effetto)) err(F, `${k}.opzioni_costo[${j}]`, 'servono "pm" intero ≥ 0 ed "effetto"'); });
    } else if (!isIntero(x.costo_pm) || x.costo_pm < 0) err(F, `${k}.costo_pm`, 'costo in PM intero ≥ 0 (o "opzioni_costo")');
    if (!['round', 'tempo', 'istantanea'].includes(x.durata_tipo)) err(F, `${k}.durata_tipo`, 'atteso "round", "tempo" o "istantanea"');
    if (x.durata_tipo === 'round' && (!isIntero(x.durata_round) || x.durata_round < 0)) err(F, `${k}.durata_round`, 'numero di Round intero ≥ 0 (la durata finisce alla fine del Round R + N)');
  });
  const a = t.attivazione;
  if (!isOggetto(a)) err(F, 'attivazione', 'regole dell’attivazione (§8.9.1) mancanti');
  else if (!isTesto(a.stato_a_zero_pm)) err(F, 'attivazione.stato_a_zero_pm', 'id dello Stato a 0 PM (Svenuto) mancante');
}

function validaDadi(F, chiave, v, err) {
  if (!isOggetto(v) || !isIntero(v.fisso) || !isIntero(v.dado) || v.fisso < 0 || v.dado < 0) {
    err(F, chiave, 'serve {fisso, dado} con interi ≥ 0 (dado 0 = nessun dado)');
  }
}

function validaClassi(c, nomiAddestramenti, nomiAbilita, macrofamiglie, regole, err) {
  if (!isOggetto(c)) return;
  const F = 'classi';
  const taumaturgo = regole?.taumaturgo?.addestramento;
  // Lotto 192: quanti profili di competenza ha guardato davvero. Il difetto del 189 era un controllo che girava a
  // vuoto e diceva verde: qui, se i profili visti non sono tutte le Classi, il validatore lo dice.
  let profiliVisti = 0;
  let profiliPrecedentiVisti = 0;
  const classi = listaNominata(F, c, 'classi', err);
  classi.forEach((x, i) => {
    const k = `classi[${i}] (${x.nome})`;
    if (!nomiAddestramenti.has(x.addestramento)) err(F, `${k}.addestramento`, `"${x.addestramento}" non è un Addestramento esistente`);

    const spec = Array.isArray(x.specializzazioni) ? x.specializzazioni : [];
    if (spec.length !== SPECIALIZZAZIONI_CLASSE || !spec.every(isTesto)) err(F, `${k}.specializzazioni`, `attesi ${SPECIALIZZAZIONI_CLASSE} Indirizzi di Classe (§3.2)`);

    const ab = Array.isArray(x.abilita) ? x.abilita : [];
    if (ab.length !== ABILITA_CLASSE) err(F, `${k}.abilita`, `attese ${ABILITA_CLASSE} Abilità di Classe, trovate ${ab.length}`);
    if (new Set(ab).size !== ab.length) err(F, `${k}.abilita`, 'Abilità ripetute');
    ab.forEach((n) => { if (!nomiAbilita.has(n)) err(F, `${k}.abilita`, `"${n}" non è un'Abilità esistente`); });
    // §2.3 e Capitolo 3 (Giocatore del 29/09): ogni Abilità in una sola categoria di competenza
    const cc = regole?.competenze?.categorie ?? {};
    const comp = isOggetto(x.competenze) ? x.competenze : null;
    if (!comp) err(F, `${k}.competenze`, 'categorie di competenza mancanti (§2.3)');
    else {
      const viste = new Map();
      for (const [cat, lista] of Object.entries(comp)) {
        if (!(cat in cc)) { err(F, `${k}.competenze.${cat}`, `categoria "${cat}" non in regole.json → competenze (${Object.keys(cc).join(', ')})`); continue; }
        if (!Array.isArray(lista)) { err(F, `${k}.competenze.${cat}`, 'serve un elenco di Abilità'); continue; }
        if (lista.length !== cc[cat].numero) err(F, `${k}.competenze.${cat}`, `${cc[cat].nome}: attese ${cc[cat].numero} Abilità, trovate ${lista.length} (§2.3)`);
        for (const n of lista) {
          if (!nomiAbilita.has(n)) err(F, `${k}.competenze.${cat}`, `"${n}" non è un'Abilità esistente`);
          else if (viste.has(n)) err(F, `${k}.competenze.${cat}`, `"${n}" è già fra le ${cc[viste.get(n)]?.nome ?? viste.get(n)}: ogni Abilità sta in una sola categoria`);
          else viste.set(n, cat);
        }
      }
      for (const cat of Object.keys(cc)) if (!(cat in comp)) err(F, `${k}.competenze`, `manca la categoria ${cat} (${cc[cat].nome})`);
      for (const n of nomiAbilita) if (!viste.has(n)) err(F, `${k}.competenze`, `l'Abilità "${n}" non ha una categoria di competenza`);
      profiliVisti += 1;
    }
    // Lotto 192: il profilo di prima della Classe, con i numeri di regole.json → competenze.precedente. Lo usa ogni
    // personaggio che non ha dichiarato il profilo nuovo: se manca, src/competenze.js ripiega su quello nuovo e la
    // scheda di un personaggio salvato cambia senza che nessuno l'abbia deciso. È il cancello, e si controlla.
    const ccP = regole?.competenze?.precedente?.categorie;
    const compP = isOggetto(x.competenze_precedenti) ? x.competenze_precedenti : null;
    if (ccP && !compP) err(F, `${k}.competenze_precedenti`, 'manca il profilo di prima (lotto 192): senza, un personaggio non ancora adeguato prenderebbe quello nuovo');
    else if (ccP && compP) {
      const visteP = new Map();
      for (const [cat, lista] of Object.entries(compP)) {
        if (!(cat in ccP)) { err(F, `${k}.competenze_precedenti.${cat}`, `categoria "${cat}" non in competenze.precedente`); continue; }
        if (!Array.isArray(lista)) { err(F, `${k}.competenze_precedenti.${cat}`, 'serve un elenco di Abilità'); continue; }
        if (lista.length !== ccP[cat].numero) err(F, `${k}.competenze_precedenti.${cat}`, `${cc[cat]?.nome ?? cat}: attese ${ccP[cat].numero} Abilità nel profilo di prima, trovate ${lista.length}`);
        for (const n of lista) {
          if (!nomiAbilita.has(n)) err(F, `${k}.competenze_precedenti.${cat}`, `"${n}" non è un'Abilità esistente`);
          else if (visteP.has(n)) err(F, `${k}.competenze_precedenti.${cat}`, `"${n}" è già fra le ${cc[visteP.get(n)]?.nome ?? visteP.get(n)}: ogni Abilità sta in una sola categoria`);
          else visteP.set(n, cat);
        }
      }
      for (const cat of Object.keys(ccP)) if (!(cat in compP)) err(F, `${k}.competenze_precedenti`, `manca la categoria ${cat} nel profilo di prima`);
      for (const n of nomiAbilita) if (!visteP.has(n)) err(F, `${k}.competenze_precedenti`, `l'Abilità "${n}" non ha una categoria nel profilo di prima`);
      profiliPrecedentiVisti += 1;
    }

    validaDadi(F, `${k}.pv_per_grado`, x.pv_per_grado, err);
    validaDadi(F, `${k}.pm_per_grado`, x.pm_per_grado, err);

    const fissi = Array.isArray(x.talenti_fissi) ? x.talenti_fissi : [];
    const gradi = fissi.map((t) => t?.grado);
    if (fissi.length !== GRADI_TALENTI_FISSI.length || GRADI_TALENTI_FISSI.some((g, j) => gradi[j] !== g)) {
      err(F, `${k}.talenti_fissi`, `attesi ${GRADI_TALENTI_FISSI.length} Talenti fissi ai Gradi ${GRADI_TALENTI_FISSI.join(', ')} (§3.2)`);
    }
    const scelta = Array.isArray(x.talenti_a_scelta) ? x.talenti_a_scelta : [];
    if (scelta.length !== TALENTI_A_SCELTA) err(F, `${k}.talenti_a_scelta`, `attesi ${TALENTI_A_SCELTA} Talenti a scelta, trovati ${scelta.length} (§3.2)`);
    [...fissi.map((t, j) => [t, `talenti_fissi[${j}]`]), ...scelta.map((t, j) => [t, `talenti_a_scelta[${j}]`])].forEach(([t, kt]) => {
      if (!isTesto(t?.nome) || !isTesto(t?.testo)) err(F, `${k}.${kt}`, 'servono "nome" e "testo"');
      validaUsi(F, `${k}.${kt}`, t?.usi, err); // lotto 175: Talenti di Classe con un uso limitato
    });
    scelta.forEach((t, j) => {
      // A.206: un Talento rinominato dal manuale conserva i nomi di prima; non devono coincidere con il nome di un altro Talento
      if (t?.nomi_precedenti !== undefined) {
        const altri = new Set([...fissi, ...scelta].filter((u) => u !== t).map((u) => u?.nome));
        if (!Array.isArray(t.nomi_precedenti) || !t.nomi_precedenti.length || t.nomi_precedenti.some((n) => !isTesto(n) || altri.has(n) || n === t.nome)) {
          err(F, `${k}.talenti_a_scelta[${j}].nomi_precedenti`, 'serve un elenco di nomi diversi dal nome attuale e dai nomi degli altri Talenti della Classe');
        }
      }
      const s = t?.specializzazione;
      if (!isTodo(s) && s !== SPECIALIZZAZIONE_COMUNE && !spec.includes(s)) {
        err(F, `${k}.talenti_a_scelta[${j}].specializzazione`, `"${s}" non è un Indirizzo della Classe né "${SPECIALIZZAZIONE_COMUNE}"`);
      }
    });

    const quote = x.incantesimi;
    if (x.addestramento === taumaturgo && !isOggetto(quote)) err(F, `${k}.incantesimi`, 'le Classi taumaturgiche devono indicare le quote incantesimi (§3.8)');
    if (isOggetto(quote)) {
      for (const fase of ['primo_grado', 'ogni_grado_successivo']) {
        if (!isOggetto(quote[fase])) { err(F, `${k}.incantesimi.${fase}`, 'quote mancanti'); continue; }
        for (const [m, n] of Object.entries(quote[fase])) {
          if (!macrofamiglie.has(m)) err(F, `${k}.incantesimi.${fase}.${m}`, `"${m}" non è una macrofamiglia`);
          if (!isIntero(n) || n < 0) err(F, `${k}.incantesimi.${fase}.${m}`, 'deve essere un intero ≥ 0');
        }
      }
    }
  });
  // Lotto 192: un controllo che non ha guardato nessun profilo non è un controllo che passa, è un controllo che non
  // è girato. Il 189 ne aveva tre scritti così, verdi su zero voci.
  if (classi.length && profiliVisti !== classi.length) err(F, 'classi.competenze', `profili di competenza controllati ${profiliVisti} su ${classi.length} Classi`);
  if (regole?.competenze?.precedente?.categorie && classi.length && profiliPrecedentiVisti !== classi.length) {
    err(F, 'classi.competenze_precedenti', `profili di prima controllati ${profiliPrecedentiVisti} su ${classi.length} Classi: senza, un personaggio non ancora adeguato cambierebbe VA`);
  }
}

// ---------------------------------------------------------------------------
// Equipaggiamento (data/equipaggiamento/, Manuale degli Armamenti)

// formule di danno: «1d6+1», «2», anche somme di dadi come «1d6+1d4» (lama delle Guardie Sacre)
// «4d10×5»: un moltiplicatore finale (Mostri 0.46 §7.12, danni del Dragomedusa) è ammesso; l’app lo mostra, non lo tira da sola
const DADI = /^(\d+d\d+(\+\d+d\d+)*([+-]\d+)?(×\d+)?|\d+)$/;
// effetti strutturati delle proprietà: parata_va (Difensiva X, §7.1.3), va (Precisa X, §7.1.3: VA per colpire)
// penalita (armature, §7.11.4): { annulla: [campi], riduce: { campo: n } }
const EFFETTI_PROPRIETA = ['parata_va', 'va', 'penalita'];
// §7.20.1 e §7.20.9: famiglie di munizioni
const FAMIGLIE_MUNIZIONI = ['pistola', 'fucile', 'pesanti', 'pallini', 'frecce', 'dardi_balestra_piccola', 'dardi_balestra_grande', 'nimrod', 'combustibile'];
const CAMPI_PENALITA = ['attacchi_distanza', 'attacchi_ravvicinati', 'agilita', 'movimento_q', 'lancio_potere'];

let nomiAbilitaPenalita = null; // per validaPenalita: le Abilità esistenti
/**
 * Blocco «chroma» di regole.json (Magia sez. 6; Armamenti §7.5.1; Giocatore §3.9.5): colori con
 * energia e macrofamiglie esistenti, rapporti di conversione, Talenti esistenti, Prova per gruppi,
 * Addestramento richiesto.
 */
function validaChroma(dati, err) {
  const F = 'regole';
  const c = dati.regole.chroma;
  if (!isOggetto(c)) { err(F, 'chroma', 'oggetto mancante'); return; }
  const macro = new Set((dati.incantesimi?.incantesimi ?? []).map((i) => i.macrofamiglia));
  if (!isOggetto(c.colori) || !Object.keys(c.colori).length) err(F, 'chroma.colori', 'elenco dei colori mancante');
  else {
    for (const [nome, x] of Object.entries(c.colori)) {
      const K = `chroma.colori.${nome}`;
      if (!isTesto(x?.energia)) err(F, `${K}.energia`, 'energia mancante');
      if (!Array.isArray(x?.macrofamiglie)) err(F, `${K}.macrofamiglie`, 'lista (anche vuota) delle macrofamiglie alimentate');
      else for (const m of x.macrofamiglie) if (macro.size && !macro.has(m)) err(F, `${K}.macrofamiglie`, `"${m}" non è una macrofamiglia degli incantesimi`);
    }
    if (!Object.values(c.colori).some((x) => x?.esausto === true)) err(F, 'chroma.colori', 'manca il colore del contenitore esausto ("esausto": true, Trasparente)');
  }
  const cv = c.conversione;
  if (!isOggetto(cv)) { err(F, 'chroma.conversione', 'oggetto mancante'); return; }
  if (!isIntero(cv.rapporto_ordinario) || cv.rapporto_ordinario < 1) err(F, 'chroma.conversione.rapporto_ordinario', 'intero ≥ 1 mancante');
  for (const [nome, v] of Object.entries(cv.rapporti_fissi ?? {})) {
    if (!c.colori?.[nome]) err(F, `chroma.conversione.rapporti_fissi.${nome}`, 'colore inesistente');
    if (!isIntero(v) || v < 1) err(F, `chroma.conversione.rapporti_fissi.${nome}`, 'intero ≥ 1 atteso');
  }
  const talenti = new Set([
    ...(dati.talenti_liberi?.talenti ?? []).map((t) => t.nome),
    ...(dati.classi?.classi ?? []).flatMap((cl) => [...(cl.talenti_fissi ?? []), ...(cl.talenti_a_scelta ?? [])].map((t) => t.nome)),
  ]);
  if (!Array.isArray(cv.talenti_riduzione)) err(F, 'chroma.conversione.talenti_riduzione', 'lista dei Talenti mancante');
  else for (const t of cv.talenti_riduzione) if (!talenti.has(t)) err(F, 'chroma.conversione.talenti_riduzione', `"${t}" non è un Talento (Liberi o di Classe)`);
  const r = cv.rapporto_per_talenti;
  if (!Array.isArray(r) || r.length !== (cv.talenti_riduzione?.length ?? 0) + 1 || !r.every((x) => isIntero(x) && x >= 1) || r[0] !== cv.rapporto_ordinario || r.some((x, i) => i && x > r[i - 1])) {
    err(F, 'chroma.conversione.rapporto_per_talenti', 'un rapporto per 0, 1, … Talenti: il primo è quello ordinario, poi non crescente, interi ≥ 1');
  }
  if (!(dati.addestramenti?.addestramenti ?? []).some((a) => a.nome === cv.addestramento_richiesto)) err(F, 'chroma.conversione.addestramento_richiesto', `"${cv.addestramento_richiesto}" non è un Addestramento`);
  // A.20: prelievo dal Chroma Bianco con il solo accesso alla magia
  if (cv.prelievo !== undefined) {
    if (!isOggetto(cv.prelievo) || !Array.isArray(cv.prelievo.colori) || !cv.prelievo.colori.length) err(F, 'chroma.conversione.prelievo', 'serve { colori: [...], richiede }');
    else {
      for (const nome of cv.prelievo.colori) if (!c.colori?.[nome]) err(F, `chroma.conversione.prelievo.colori`, `"${nome}" non è un colore`);
      if (cv.prelievo.richiede !== 'accesso_magia') err(F, 'chroma.conversione.prelievo.richiede', 'valore atteso: "accesso_magia"');
    }
  }
  const pg = cv.prova_gruppi;
  if (!isOggetto(pg) || !isIntero(pg.automatici) || pg.automatici < 1 || !isOggetto(pg.penalita) || !isIntero(pg.per_gruppo_oltre)) {
    err(F, 'chroma.conversione.prova_gruppi', 'serve { automatici ≥ 1, penalita: {gruppi: VA}, per_gruppo_oltre }');
  } else {
    for (const [k, v] of Object.entries(pg.penalita)) if (!/^\d+$/.test(k) || Number(k) <= pg.automatici || !isIntero(v) || v > 0) err(F, `chroma.conversione.prova_gruppi.penalita.${k}`, 'numero di gruppi oltre quelli automatici, penalità intera ≤ 0');
  }
  if (!isIntero(c.contenitori_per_lancio) || c.contenitori_per_lancio < 1) err(F, 'chroma.contenitori_per_lancio', 'intero ≥ 1 mancante');
  if (!['pieno', 'vuoto'].includes(c.contenitore_nuovo)) err(F, 'chroma.contenitore_nuovo', 'deve essere "pieno" o "vuoto"');
  // Magia §26.2: riserve Batteria/Cariche, alimentazione Esclusiva/Universale, una fonte esterna per pagamento
  const R = c.riserve;
  if (!isOggetto(R)) { err(F, 'chroma.riserve', 'manca { tipi, alimentazioni, integrata_predefinita, proprieta_predefinita, fonti_esterne_per_pagamento }'); return; }
  for (const k of ['batteria', 'cariche']) if (!isOggetto(R.tipi?.[k]) || typeof R.tipi[k].fonte_per_pg !== 'boolean') err(F, `chroma.riserve.tipi.${k}`, 'serve { nome, fonte_per_pg: vero o falso, testo }');
  for (const k of ['esclusiva', 'universale']) if (!isOggetto(R.alimentazioni?.[k]) || !Array.isArray(R.alimentazioni[k].fonti) || !R.alimentazioni[k].fonti.every((x) => ['interna', 'personali', 'esterna'].includes(x))) err(F, `chroma.riserve.alimentazioni.${k}`, 'serve { nome, fonti: ["interna" | "personali" | "esterna"], testo }');
  if (!R.tipi?.[R.integrata_predefinita]) err(F, 'chroma.riserve.integrata_predefinita', `"${R.integrata_predefinita}" non è un tipo di riserva`);
  if (!R.alimentazioni?.[R.proprieta_predefinita]) err(F, 'chroma.riserve.proprieta_predefinita', `"${R.proprieta_predefinita}" non è un'alimentazione`);
  if (!isIntero(R.fonti_esterne_per_pagamento) || R.fonti_esterne_per_pagamento < 1) err(F, 'chroma.riserve.fonti_esterne_per_pagamento', 'intero ≥ 1 mancante');
}

/**
 * Dati della scheda digitale in regole.json: soglie delle barre di PV e PM («interfaccia») e
 * modalità di fuoco del §5.10 («modalita_di_fuoco»), con una voce per ogni sigla usata nel
 * catalogo. Nel catalogo, «effetto_breve» è un testo non vuoto.
 */
function validaSchedaDigitale(dati, err) {
  const F = 'regole';
  const b = dati.regole.interfaccia?.barre_pv_pm;
  const frazione = (v) => typeof v === 'number' && v >= 0 && v <= 1;
  if (!isOggetto(b) || !frazione(b.verde_sopra) || !frazione(b.rosso_sotto) || b.rosso_sotto >= b.verde_sopra) {
    err(F, 'interfaccia.barre_pv_pm', 'servono verde_sopra e rosso_sotto fra 0 e 1, con rosso_sotto < verde_sopra');
  }
  validaTabelleConsultazione(dati, err); // 19/10/2026: tabelle di consultazione (src/ui/tabelle.js)
  // 20/10/2026: attesa fra la modifica e la scrittura nella cartella (src/ui/app.js)
  const att = dati.regole.interfaccia?.salvataggio?.attesa_ms;
  if (!isIntero(att) || att < 0 || att > 2000) err(F, 'interfaccia.salvataggio.attesa_ms', 'intero fra 0 e 2000: si salva a ogni modifica, l’attesa serve solo a unire i tocchi ravvicinati');
  // 20/10/2026: recupero dei PM per «Medita» (src/medita.js)
  const rp = dati.regole.recupero_pm;
  const fasiOk = isOggetto(rp) && Array.isArray(rp.fasi) && ['pesante', 'leggera', 'breve', 'completo'].every((id) => rp.fasi.some((f) => f.id === id && isIntero(f.pm_per_ora) && f.pm_per_ora >= 0 && isTesto(f.nome)));
  if (!fasiOk) err(F, 'recupero_pm.fasi', 'servono le fasi pesante, leggera, breve e completo, ciascuna con nome e pm_per_ora intero ≥ 0');
  else {
    if (!isOggetto(rp.recupero_mistico) || !isTesto(rp.recupero_mistico.talento) || !isIntero(rp.recupero_mistico.pm_per_ora) || !Array.isArray(rp.recupero_mistico.escluse)) err(F, 'recupero_pm.recupero_mistico', 'servono talento, pm_per_ora ed escluse');
    else if (!(dati.talenti_liberi?.talenti ?? []).some((t) => t.id === rp.recupero_mistico.talento)) err(F, 'recupero_pm.recupero_mistico.talento', `"${rp.recupero_mistico.talento}" non è un Talento di talenti_liberi.json`);
    if (!isOggetto(rp.conversione) || !isTesto(rp.conversione.azioni)) err(F, 'recupero_pm.conversione', 'servono azioni, esiti e nomi_esiti');
  }
  // 20/10/2026: incantesimi liberi aggiunti a mano (src/incantesimi-a-mano.js)
  const iam = dati.regole.incantesimi_a_mano;
  if (!isOggetto(iam) || !Array.isArray(iam.origini) || iam.origini.length < 2 || !iam.origini.every((o) => isOggetto(o) && isTesto(o.id) && isTesto(o.nome)) || !['a_mano', 'direttore'].every((id) => iam.origini.some((o) => o.id === id))) err(F, 'incantesimi_a_mano', 'servono le origini a_mano e direttore, ciascuna con id e nome');
  // A.176: appreso e solo annotato, con il testo che li spiega; la concessione speciale ha un tetto di lunghezza
  else {
    if (!Array.isArray(iam.tipi) || !['appreso', 'annotato'].every((id) => iam.tipi.some((t) => isOggetto(t) && t.id === id && isTesto(t.nome) && isTesto(t.etichetta) && isTesto(t.frase)))) err(F, 'incantesimi_a_mano.tipi', 'servono i tipi appreso e annotato, ciascuno con nome, etichetta e frase');
    if (!isOggetto(iam.da_classificare) || !isTesto(iam.da_classificare.etichetta) || !isTesto(iam.da_classificare.frase)) err(F, 'incantesimi_a_mano.da_classificare', 'servono etichetta e frase di «da classificare»');
    if (!Number.isInteger(iam.concessione_max) || iam.concessione_max < 50) err(F, 'incantesimi_a_mano.concessione_max', 'serve la lunghezza massima della concessione speciale (intero, almeno 50)');
  }
  // 19/10/2026: pulsante «torna in cima» (src/ui/scorrimento.js)
  const ts = dati.regole.interfaccia?.torna_sopra;
  if (!isOggetto(ts) || !isIntero(ts.soglia_px) || ts.soglia_px < 100 || !isTesto(ts.etichetta)) err(F, 'interfaccia.torna_sopra', 'servono soglia_px (intero ≥ 100) e etichetta');
  const mf = dati.regole.modalita_di_fuoco;
  if (!isOggetto(mf)) { err(F, 'modalita_di_fuoco', 'blocco mancante (§5.10)'); return; }
  for (const [sigla, m] of Object.entries(mf)) {
    if (sigla.startsWith('_')) continue;
    const K = `modalita_di_fuoco.${sigla}`;
    if (!isOggetto(m)) { err(F, K, 'oggetto atteso'); continue; }
    if (!isTesto(m.nome)) err(F, `${K}.nome`, 'nome esteso mancante');
    if (!isTesto(m.regola)) err(F, `${K}.regola`, 'testo della regola mancante');
    if (!isTesto(m.paragrafo)) err(F, `${K}.paragrafo`, 'paragrafo del manuale mancante');
    if (!isTesto(m.colpi_a_segno)) err(F, `${K}.colpi_a_segno`, 'come si determinano i colpi a segno');
    for (const c of ['colpi_consumati', 'azioni_principali']) if (!isIntero(m[c]) || m[c] < 1) err(F, `${K}.${c}`, 'intero ≥ 1 atteso');
    if (!isIntero(m.modificatore_va)) err(F, `${K}.modificatore_va`, 'intero atteso');
  }
  for (const [id, f] of Object.entries(dati.equipaggiamento?.file ?? {})) {
    (f.oggetti ?? []).forEach((o, i) => {
      for (const sigla of o.modalita ?? []) if (!isOggetto(mf[sigla])) err(`equipaggiamento/${id}`, `oggetti[${i}] (${o.nome}).modalita`, `la sigla "${sigla}" non ha una voce in regole.json → modalita_di_fuoco`);
      if (o.effetto_breve !== undefined && !isTesto(o.effetto_breve)) err(`equipaggiamento/${id}`, `oggetti[${i}] (${o.nome}).effetto_breve`, 'testo non vuoto atteso');
      if (o.effetti !== undefined) validaEffettiOggetto(o.effetti, `equipaggiamento/${id}`, `oggetti[${i}] (${o.nome})`, new Set((dati.abilita?.abilita ?? []).map((a) => a.nome)), err, ctxEffetti(dati));
    });
  }
}

function validaEquipaggiamento(eq, nomiAbilita, idSpec, err, coloriChroma = [], fontiCorruzione = [], coefficientiPrezzo = {}) {
  nomiAbilitaPenalita = nomiAbilita;
  const FI = 'equipaggiamento/index';
  if (!isOggetto(eq) || !isOggetto(eq.indice)) {
    err(FI, '', 'indice del catalogo mancante o non è un oggetto JSON');
    return;
  }
  const ind = eq.indice;
  if (!isTesto(ind.versione_manuale)) err(FI, 'versione_manuale', 'campo mancante o vuoto');
  const rep = isOggetto(ind.reperibilita) ? Object.keys(ind.reperibilita) : [];
  if (!rep.length) err(FI, 'reperibilita', 'tabella delle sigle di reperibilità mancante (§7.1.8)');
  if (!Array.isArray(ind.file) || !ind.file.length) {
    err(FI, 'file', 'elenco dei file mancante');
    return;
  }
  const idFile = new Set();
  ind.file.forEach((v, i) => {
    if (!isTesto(v?.id) || !/^[a-z_]+$/.test(v.id)) err(FI, `file[${i}].id`, 'id mancante (solo lettere minuscole e _)');
    else if (idFile.has(v.id)) err(FI, `file[${i}].id`, `id "${v.id}" ripetuto`);
    else idFile.add(v.id);
    if (!isTesto(v?.file) || !v.file.endsWith('.json')) err(FI, `file[${i}].file`, 'nome del file .json mancante');
  });

  const rif = new Set();
  const rimandi = []; // [file, chiave, riferimento] di «stesso_oggetto», controllati alla fine
  const moduli = []; // [file, chiave, riferimento] di «modulo_di» (§7.8), controllati alla fine
  const rimandiMunizioni = []; // [file, chiave, riferimento] di «munizioni_armi» (§7.20.9)
  const rimandiArtefatti = []; // [file, chiave, riferimento] di «artefatti_catalogo» (§7.5.1)
  const artefattiDaControllare = []; // [file, chiave, dati] di Artefatto: potenza e costo (§7.10)
  let potenzeArtefatti = null;
  let gradiArtefatti = null; // §10.1: Grado → potenza (lotto 195)
  let sntSoloPassive = null; // §7.10: SnT degli Artefatti con sole proprietà passive
  const rimandiArmi = []; // [file, chiave, riferimento] di «sin_armi» (§7.15.1): devono essere armi
  // [file, chiave, riferimento, tipi ammessi] di «compatibile_con»: armature per gli accessori
  // (moduli IAS §7.15.4, soprabiti §7.11.2), armi per munizioni, celle e serbatoi (§7.20)
  const rimandiCompatibili = [];
  const famiglie = new Map(); // famiglie di «ing_gruppo»: stessa famiglia, stesso conto
  const tipoDi = new Map(); // rif → { tipo, modulo }
  for (const { id: fileId, file: nomeFile } of ind.file) {
    if (!isTesto(nomeFile) || !nomeFile.endsWith('.json')) continue;
    const F = `equipaggiamento/${nomeFile.slice(0, -5)}`;
    const f = eq.file?.[fileId];
    if (!isOggetto(f)) { err(F, '', 'file mancante o non è un oggetto JSON'); continue; }
    if (!isTesto(f.versione_manuale)) err(F, 'versione_manuale', 'campo mancante o vuoto');
    if (!Array.isArray(f.oggetti)) { err(F, 'oggetti', 'elenco mancante'); continue; }
    if (f.categorie !== undefined) {
      if (!isOggetto(f.categorie)) err(F, 'categorie', 'deve essere un oggetto { categoria: penalità }');
      else for (const [c, p] of Object.entries(f.categorie)) validaPenalita(F, `categorie.${c}`, p, err);
    }
    for (const k of ['abilita_agilita']) {
      if (f[k] !== undefined && (!Array.isArray(f[k]) || f[k].some((a) => !nomiAbilita.includes(a)))) err(F, k, 'elenco di Abilità esistenti');
    }
    if (f.abilita_difese !== undefined && !nomiAbilita.includes(f.abilita_difese)) err(F, 'abilita_difese', `Abilità "${f.abilita_difese}" inesistente`);
    // §7.10: regole di sintonizzazione e Artefatti di altri file
    if (f.sintonizzazione !== undefined) {
      const s = f.sintonizzazione;
      const cap = s?.capacita_per_gradi;
      if (!Array.isArray(cap) || cap.length !== 6 || cap.some((x, i) => !isIntero(x) || (i && x < cap[i - 1]))) err(F, 'sintonizzazione.capacita_per_gradi', 'sei interi non decrescenti (Gradi I–VI)');
      if (!isOggetto(s?.talento) || !isTesto(s.talento.nome) || !isIntero(s.talento.bonus)) err(F, 'sintonizzazione.talento', 'serve { nome, bonus }');
      if (!isOggetto(s?.potenze) || Object.values(s.potenze).some((x) => !isIntero(x) || x < 1)) err(F, 'sintonizzazione.potenze', 'serve { potenza: costo intero ≥ 1 }');
      else potenzeArtefatti = s.potenze;
      // Lotto 195: il primo anello della catena, Grado → potenza (§10.1). Sei Gradi, e ogni potenza che nominano
      // deve stare nella tabella delle SnT: altrimenti un Artefatto di Grado V resterebbe senza coefficiente e
      // senza Snta, com'era l'«Epica» prima della A.261.
      if (s?.gradi !== undefined) {
        const ROMANI = ['I', 'II', 'III', 'IV', 'V', 'VI'];
        if (!isOggetto(s.gradi) || ROMANI.some((r) => !isTesto(s.gradi[r])) || Object.keys(s.gradi).length !== 6) err(F, 'sintonizzazione.gradi', 'serve { I…VI: potenza } (Equipaggiamento §10.1)');
        else {
          gradiArtefatti = s.gradi;
          for (const [g, p] of Object.entries(s.gradi)) {
            if (isOggetto(s.potenze) && s.potenze[p] === undefined) err(F, `sintonizzazione.gradi.${g}`, `la potenza "${p}" non è nella tabella delle SnT (§7.10)`);
            if (coefficientiPrezzo[p] === undefined) err(F, `sintonizzazione.gradi.${g}`, `la potenza "${p}" non ha un coefficiente di prezzo in regole.json → prezzi_artefatti (A.261: l’«Epica» mancava)`);
          }
        }
      }
      // Armamenti §7.10 (01/10 sera): «Un Artefatto con sole proprietà passive ha SnT 0, qualunque sia la sua potenza.»
      if (!isOggetto(s?.solo_passive) || !isIntero(s.solo_passive.snt) || s.solo_passive.snt < 0 || !Array.isArray(s.solo_passive.frasi)) err(F, 'sintonizzazione.solo_passive', 'serve { snt: intero ≥ 0, frasi: [...] , fonte }');
      else sntSoloPassive = s.solo_passive.snt;
    }
    for (const [j, a] of (f.artefatti_catalogo ?? []).entries()) {
      artefattiDaControllare.push([F, `artefatti_catalogo[${j}]`, a]);
      if (!isTesto(a?.rif)) err(F, `artefatti_catalogo[${j}].rif`, 'riferimento "file:id" mancante');
      else rimandiArtefatti.push([F, `artefatti_catalogo[${j}].rif`, a.rif]);
    }
    // §7.20.9: famiglia di munizioni delle armi balistiche
    if (f.munizioni_armi !== undefined) {
      if (!Array.isArray(f.munizioni_armi)) err(F, 'munizioni_armi', 'deve essere un elenco');
      else f.munizioni_armi.forEach((x, j) => {
        if (!isTesto(x?.rif)) err(F, `munizioni_armi[${j}].rif`, 'riferimento "file:id" mancante');
        else rimandiMunizioni.push([F, `munizioni_armi[${j}].rif`, x.rif]);
        if (!FAMIGLIE_MUNIZIONI.includes(x?.famiglia)) err(F, `munizioni_armi[${j}].famiglia`, `famiglia fra ${FAMIGLIE_MUNIZIONI.join(', ')}`);
      });
    }
    // §7.15.1: tabella SIN delle armi
    if (f.sin_armi !== undefined) {
      if (!Array.isArray(f.sin_armi)) err(F, 'sin_armi', 'deve essere un elenco');
      else f.sin_armi.forEach((x, j) => {
        const k = `sin_armi[${j}]`;
        if (!isTesto(x?.rif)) err(F, `${k}.rif`, 'riferimento "file:id" mancante');
        else rimandiArmi.push([F, `${k}.rif`, x.rif]);
        if (![1, 2].includes(x?.valore)) err(F, `${k}.valore`, 'SIN 1 o SIN 2 (§7.15.1: il bonus arriva fino a +2)');
        if (!isTesto(x?.prova)) err(F, `${k}.prova`, 'testo mancante (Prova a cui si applica)');
      });
    }
    // §7.8: «Munizioni di riferimento dei lanciatori» (dati della munizione, non del lanciatore)
    const nomiMunizioni = [];
    if (f.munizioni_riferimento !== undefined) {
      if (!Array.isArray(f.munizioni_riferimento)) err(F, 'munizioni_riferimento', 'deve essere un elenco');
      else f.munizioni_riferimento.forEach((m, j) => {
        const k = `munizioni_riferimento[${j}]${isTesto(m?.nome) ? ` (${m.nome})` : ''}`;
        if (!isTesto(m?.nome)) { err(F, k, 'nome mancante'); return; }
        nomiMunizioni.push(m.nome);
        if (!DADI.test(String(m.danno))) err(F, `${k}.danno`, `"${m.danno}" non è una formula di dadi`);
        if (!((isIntero(m.ac) && m.ac >= 1) || (typeof m.ac === 'string' && DADI.test(m.ac)))) err(F, `${k}.ac`, 'intero ≥ 1 o formula di dadi');
        if (!(isIntero(m.rs_q) && m.rs_q >= 0)) err(F, `${k}.rs_q`, 'raggio di scoppio in Q: intero ≥ 0');
        if (!Array.isArray(m.proprieta) || m.proprieta.some((x) => !isTesto(x))) err(F, `${k}.proprieta`, 'elenco di proprietà (anche vuoto)');
      });
    }

    const ids = new Set();
    f.oggetti.forEach((o, i) => {
      const k = `oggetti[${i}]${isTesto(o?.id) ? ` (${o.id})` : ''}`;
      if (!isOggetto(o)) { err(F, k, 'non è un oggetto'); return; }
      if (!isTesto(o.id) || !/^[a-z0-9-]+$/.test(o.id)) err(F, `${k}.id`, 'id mancante (minuscole, cifre e trattini)');
      else if (ids.has(o.id)) err(F, `${k}.id`, `id "${o.id}" ripetuto`);
      else { ids.add(o.id); rif.add(`${fileId}:${o.id}`); tipoDi.set(`${fileId}:${o.id}`, { tipo: o.tipo, modulo: o.modulo_di !== undefined }); }
      if (o.stesso_oggetto !== undefined) rimandi.push([F, `${k}.stesso_oggetto`, o.stesso_oggetto]);
      // ingombri (lotto 281): campi facoltativi; un valore che il manuale non scrive resta assente, mai 0
      if (o.ing !== undefined && !(Number.isInteger(o.ing) && o.ing > 0)) err(F, `${k}.ing`, 'intero maggiore di zero, oppure il campo non c’è');
      if (o.ing_gruppo !== undefined) { // «1 ING ogni N pezzi» (lotto 284, index.json → ingombri.regola_gruppo)
        const g = o.ing_gruppo;
        if (!(isOggetto(g) && Number.isInteger(g.ing) && g.ing > 0 && Number.isInteger(g.pezzi) && g.pezzi > 1 && isTesto(g.famiglia))) err(F, `${k}.ing_gruppo`, 'servono ing (intero > 0), pezzi (intero > 1) e famiglia');
        else {
          if (o.ing !== undefined) err(F, `${k}.ing_gruppo`, 'la voce ha anche «ing» per pezzo: o l’uno o l’altro');
          const prima = famiglie.get(g.famiglia);
          if (prima && (prima.ing !== g.ing || prima.pezzi !== g.pezzi)) err(F, `${k}.ing_gruppo`, `la famiglia «${g.famiglia}» conta ${prima.ing} ogni ${prima.pezzi} in ${prima.dove}: qui ${g.ing} ogni ${g.pezzi}`);
          else famiglie.set(g.famiglia, { ing: g.ing, pezzi: g.pezzi, dove: k });
        }
      }
      // gli scudi usano «taglia» per la categoria del §7.4 (src/ingombri.js): non è la taglia da ingombro
      if (o.tipo !== 'scudo' && o.taglia !== undefined && !ind.ingombri?.taglie?.includes(o.taglia)) err(F, `${k}.taglia`, `taglia "${o.taglia}" non ammessa (index.json → ingombri.taglie)`);
      if (o.aggancio !== undefined && o.aggancio !== false && !ind.ingombri?.agganci?.includes(o.aggancio)) err(F, `${k}.aggancio`, 'un supporto di index.json → ingombri.agganci, oppure false');
      // proprietà attive di un Artefatto (Guanti, scheda di Lucas 1.0): Pugno mistico a durata e getti istantanei
      if (o.attivazione_artefatto !== undefined) {
        const at = o.attivazione_artefatto;
        // il costo in PM oppure in CM (revisione «Cariche Mistiche», lotto 171), uno solo
        const costo = (x) => [x?.pm, x?.cm].filter((n) => n !== undefined);
        if (!isOggetto(at) || costo(at).length !== 1 || !costo(at).every((n) => isIntero(n) && n > 0) || !isTesto(at.azione) || !isTesto(at.durata)) err(F, `${k}.attivazione_artefatto`, 'servono un costo (pm oppure cm, intero > 0), azione e durata');
        else if (at.va !== undefined && !isIntero(at.va)) err(F, `${k}.attivazione_artefatto.va`, 'intero atteso');
      }
      // lotto 173: attivazione lunga (Anello con Rigenerazione 9, Magia §25.4): le CM si consumano al completamento delle ore
      if (o.attivazione_lunga !== undefined) {
        const al = o.attivazione_lunga;
        const kl = `${k}.attivazione_lunga`;
        if (!isOggetto(al) || !isTesto(al.id) || !isTesto(al.nome)) err(F, kl, 'servono id e nome');
        else {
          if (!(isIntero(al.cm) && al.cm > 0)) err(F, `${kl}.cm`, 'intero > 0 atteso: le CM consumate al completamento');
          if (!(isIntero(al.ore) && al.ore > 0)) err(F, `${kl}.ore`, 'intero > 0 atteso: le ore di attivazione continua');
          if (al.giorni_dopo !== undefined && !(isIntero(al.giorni_dopo) && al.giorni_dopo >= 0)) err(F, `${kl}.giorni_dopo`, 'intero ≥ 0 atteso');
          const cap = o.artefatto?.contenitore?.capacita_cm;
          if (!isIntero(cap)) err(F, kl, 'serve una riserva in CM (artefatto.contenitore.capacita_cm)');
          else if (isIntero(al.cm) && al.cm > cap) err(F, `${kl}.cm`, `${al.cm} CM per uso, ma la riserva ne tiene ${cap}`);
        }
      }
      if (o.getti_artefatto !== undefined) {
        if (!Array.isArray(o.getti_artefatto)) err(F, `${k}.getti_artefatto`, 'elenco atteso');
        else o.getti_artefatto.forEach((g, j) => {
          const kg = `${k}.getti_artefatto[${j}]`;
          if (!isTesto(g?.id) || !isTesto(g?.nome)) { err(F, kg, 'servono id e nome'); return; }
          if ([g.pm, g.cm].filter((n) => n !== undefined).length !== 1 || ![g.pm, g.cm].filter((n) => n !== undefined).every((n) => isIntero(n) && n > 0)) err(F, `${kg}`, 'serve un costo: pm oppure cm, intero > 0');
          if (!(isTesto(g.danno) && DADI.test(g.danno))) err(F, `${kg}.danno`, 'formula di dadi attesa');
          if (!(isIntero(g.getti) && g.getti >= 1)) err(F, `${kg}.getti`, 'intero ≥ 1 atteso');
          if (!isOggetto(g.area) || !isIntero(g.area.lunghezza_q) || !isIntero(g.area.larghezza_q)) err(F, `${kg}.area`, 'servono lunghezza_q e larghezza_q');
          if (g.prova_potere !== null && g.prova_potere !== undefined && !(isOggetto(g.prova_potere) && nomiAbilita.includes(g.prova_potere.abilita) && isIntero(g.prova_potere.modificatore))) err(F, `${kg}.prova_potere`, 'servono un’Abilità esistente e un modificatore intero');
        });
      }
      // progetti seguiti dal Direttore (CyberArma di Dimitri, Armamenti 0.74 §7.25.4; src/progetti.js)
      if (o.progetti !== undefined) {
        if (!Array.isArray(o.progetti)) err(F, `${k}.progetti`, 'elenco atteso');
        else o.progetti.forEach((p, j) => {
          const kp = `${k}.progetti[${j}]`;
          if (!isTesto(p?.id) || !isTesto(p?.nome)) { err(F, kp, 'servono id e nome'); return; }
          if (!Array.isArray(p.giorni) || !p.giorni.length) { err(F, `${kp}.giorni`, 'elenco dei giorni atteso'); return; }
          p.giorni.forEach((g, n) => {
            if (!isIntero(g?.n) || !isIntero(g?.ore) || !isIntero(g?.risorse_cr) || !isTesto(g?.lavoro)) err(F, `${kp}.giorni[${n}]`, 'servono n, ore, risorse_cr e lavoro');
            if (!isOggetto(g?.prova) || !nomiAbilita.includes(g.prova.abilita) || !isIntero(g.prova.modificatore)) err(F, `${kp}.giorni[${n}].prova`, 'serve una Prova con un’Abilità esistente e un modificatore intero');
            if (!isOggetto(p.esiti?.[g?.esiti]) || !['magistrale', 'successo', 'fallimento', 'maldestro'].every((e) => isTesto(p.esiti[g.esiti][e]))) err(F, `${kp}.giorni[${n}].esiti`, 'servono i quattro esiti (magistrale, successo, fallimento, maldestro)');
          });
          const forme = new Set((o.manifestazioni?.elenco ?? []).map((m) => m.id));
          for (const id of p.forma?.elenco ?? []) if (!forme.has(id)) err(F, `${kp}.forma.elenco`, `la forma "${id}" non è fra le manifestazioni dell’arma`);
          if (!isTesto(p.risultato?.rif)) err(F, `${kp}.risultato.rif`, 'serve il riferimento dell’arma che si consegna');
        });
      }
      // §7.8: il modulo integrato non si compra da solo; PI, Qualità e MOV sono dell'arma principale
      const modulo = o.modulo_di !== undefined;
      if (modulo) {
        moduli.push([F, `${k}.modulo_di`, o.modulo_di]);
        for (const c of ['pi', 'reperibilita', 'costo']) if (o[c] !== null) err(F, `${k}.${c}`, 'un modulo integrato ha PI, reperibilità e costo dell’arma principale: deve essere null');
        if (o.tipo !== 'arma_distanza') err(F, `${k}.tipo`, 'un modulo integrato è un’arma a distanza');
      }
      for (const c of ['nome', 'catalogo', 'famiglia', 'paragrafo', 'versione_manuale']) if (!isTesto(o[c])) err(F, `${k}.${c}`, 'testo mancante');
      if (!TIPI_EQUIP.includes(o.tipo)) err(F, `${k}.tipo`, `tipo "${o.tipo}" non ammesso (${TIPI_EQUIP.join(', ')})`);
      if (!Array.isArray(o.nomi_alternativi) || o.nomi_alternativi.some((n) => !isTesto(n))) err(F, `${k}.nomi_alternativi`, 'elenco di nomi (anche vuoto)');
      if (o.note_manuale !== undefined && typeof o.note_manuale !== 'string') err(F, `${k}.note_manuale`, 'deve essere testo');
      numeroOpz(F, `${k}.pi`, o.pi, 0, 999, err);
      numeroOpz(F, `${k}.ps_int`, o.ps_int, 1, 30, err);
      if (o.peso !== undefined && o.peso !== null && !(typeof o.peso === 'number' && Number.isFinite(o.peso) && o.peso >= 0)) err(F, `${k}.peso`, 'peso in kg per unità: numero ≥ 0 (§1.6, §1.10)');
      numeroOpz(F, `${k}.costo`, o.costo, 0, 1e9, err);
      if (o.for_richiesta !== undefined && o.for_richiesta !== null && !(isIntero(o.for_richiesta) && o.for_richiesta >= 1 && o.for_richiesta <= 10)) {
        err(F, `${k}.for_richiesta`, `deve essere un intero da 1 a 10, trovato ${JSON.stringify(o.for_richiesta)}`);
      }
      // tabelle del manuale riportate con l'oggetto (regole di volo, esiti, configurazioni)
      if (o.tabelle !== undefined) {
        if (!Array.isArray(o.tabelle)) err(F, `${k}.tabelle`, 'deve essere un elenco');
        else o.tabelle.forEach((t, j) => {
          const kk = `${k}.tabelle[${j}]`;
          if (!isTesto(t?.titolo) || !Array.isArray(t?.colonne) || !t.colonne.length || !Array.isArray(t?.righe)) err(F, kk, 'serve { titolo, colonne, righe }');
          else t.righe.forEach((r, n) => { if (!Array.isArray(r) || r.length !== t.colonne.length) err(F, `${kk}.righe[${n}]`, `servono ${t.colonne.length} celle`); });
        });
      }
      if (o.artefatto !== undefined) artefattiDaControllare.push([F, `${k}.artefatto`, o.artefatto]);
      // §7.20: munizioni, esplosivi, celle e serbatoi
      if (o.munizione !== undefined) {
        const m = o.munizione;
        if (!isOggetto(m) || !FAMIGLIE_MUNIZIONI.includes(m.famiglia)) err(F, `${k}.munizione.famiglia`, `famiglia fra ${FAMIGLIE_MUNIZIONI.join(', ')}`);
        else if (!(isOggetto(m.confezione) && isIntero(m.confezione.quantita) && m.confezione.quantita >= 1 && isIntero(m.confezione.costo))) err(F, `${k}.munizione.confezione`, 'serve { quantita ≥ 1, costo }');
      }
      if (o.esplosivo !== undefined) {
        const x = o.esplosivo;
        // §7.20.3: la Fumogena non fa danno (danno e AC null)
        const senzaDanno = isOggetto(x) && x.danno === null && x.ac === null;
        if (!isOggetto(x) || !(senzaDanno || (DADI.test(String(x.danno)) && (isIntero(x.ac) || DADI.test(String(x.ac))))) || !(isIntero(x.rs_q) && x.rs_q >= 0) || !Array.isArray(x.proprieta)) err(F, `${k}.esplosivo`, 'serve { danno, ac, rs_q, proprieta } (danno e ac null per una granata senza danno)');
        // una granata che è anche arma da lancio (§7.20.3): esplosivo e lanciatori compatibili insieme
        if (o.tipo === 'arma_distanza' && !Array.isArray(o.compatibile_con)) err(F, `${k}.compatibile_con`, 'una granata da lancio con «esplosivo» indica i lanciatori compatibili');
      }
      // §7.20.3: confezione di più unità (granate da cinque, senza sconto)
      if (o.confezione !== undefined && !(isOggetto(o.confezione) && isIntero(o.confezione.quantita) && o.confezione.quantita >= 2 && isIntero(o.confezione.costo) && o.confezione.costo >= 0)) err(F, `${k}.confezione`, 'serve { quantita ≥ 2, costo }');
      // §7.20.5–7.20.6 (Armamenti 0.58): NEC Blu con riserva in Lx; la ricarica costa 0,01 cr/Lx (anche 2,5 cr)
      if (o.cella !== undefined && !(isOggetto(o.cella) && isIntero(o.cella.capacita) && o.cella.capacita >= 1 && ['cariche', 'colpi', 'getti'].includes(o.cella.unita)
        && Number.isFinite(o.cella.ricarica_costo) && o.cella.ricarica_costo >= 0 && (o.cella.riserva_lx === undefined || (isIntero(o.cella.riserva_lx) && o.cella.riserva_lx >= 1)))) {
        err(F, `${k}.cella`, 'serve { capacita ≥ 1, unita: cariche|colpi|getti, ricarica_costo ≥ 0, riserva_lx? intero ≥ 1 }');
      }
      // §7.19: equipaggiamento sanitario; Equipaggiamento 0.6: toppe, test e aria delle bombole (risorse separate dai PI)
      const UNITA_APPLICAZIONI = ['applicazioni', 'dosi', 'set', 'cartucce chirurgiche', 'toppe', 'test', 'ore d’aria', 'ore-persona d’aria'];
      if (o.nome_applicazioni !== undefined && !UNITA_APPLICAZIONI.includes(o.nome_applicazioni)) err(F, `${k}.nome_applicazioni`, UNITA_APPLICAZIONI.join(', '));
      // Equipaggiamento 0.5, cap. 6: numeri delle cure (src/equipaggiamento.js → testoCura)
      if (o.cura !== undefined) validaCura(F, `${k}.cura`, o.cura, err);
      // §6.8: postazioni medicochirurgiche
      if (o.postazione !== undefined) {
        const p = o.postazione;
        const prova = p?.prova?.tipo === 'operatore' ? isIntero(p.prova.bonus) : p?.prova?.tipo === 'ia' ? isIntero(p.prova.va) && p.prova.va > 0 : false;
        if (!isOggetto(p) || !isTesto(p.modello) || typeof p.mobile !== 'boolean' || !prova) err(F, `${k}.postazione`, 'serve { modello, mobile, prova: { tipo: "operatore", bonus } | { tipo: "ia", va } }');
        else if (!(isIntero(p.riserva_verde_giorni) && p.riserva_verde_giorni > 0 && isIntero(p.operazioni) && p.operazioni > 0 && isOggetto(p.alloggiamenti)
          && ['chirurgiche', 'farmacologiche', 'nutritive'].every((x) => isIntero(p.alloggiamenti[x]) && p.alloggiamenti[x] >= 0))) err(F, `${k}.postazione`, 'servono riserva_verde_giorni, operazioni e alloggiamenti { chirurgiche, farmacologiche, nutritive } interi');
      }
      if (o.strumenti !== undefined && !(isOggetto(o.strumenti) && isIntero(o.strumenti.va) && isTesto(o.strumenti.prova))) err(F, `${k}.strumenti`, 'serve { va, prova }');
      if (o.esiti !== undefined && !(isOggetto(o.esiti) && isTesto(o.esiti.successo) && isTesto(o.esiti.magistrale))) err(F, `${k}.esiti`, 'serve { successo, magistrale }');
      if (o.capacita_cartucce !== undefined && !(isIntero(o.capacita_cartucce) && o.capacita_cartucce >= 1)) err(F, `${k}.capacita_cartucce`, 'intero ≥ 1');
      if (o.effetto !== undefined && !isTesto(o.effetto)) err(F, `${k}.effetto`, 'testo');
      if (o.uno_per_personaggio !== undefined && !isTesto(o.uno_per_personaggio)) err(F, `${k}.uno_per_personaggio`, 'testo (gruppo)');
      // Equipaggiamento §10.10, Magia §28.1: sconto sul costo in PM delle Tecniche Interiori (Hachimaki della Disciplina Interiore)
      if (o.sconto_tecniche !== undefined) {
        const s = o.sconto_tecniche;
        if (!isOggetto(s) || !isIntero(s.pm) || s.pm < 1 || !isIntero(s.minimo) || s.minimo < 0 || typeof s.richiede_sintonizzazione !== 'boolean' || !isTesto(s.fonte)) err(F, `${k}.sconto_tecniche`, 'serve { pm ≥ 1, minimo ≥ 0, richiede_sintonizzazione: vero/falso, fonte }');
        else if (s.richiede_sintonizzazione && !(o.artefatto?.sintonizzabile === true)) err(F, `${k}.sconto_tecniche`, 'con richiede_sintonizzazione l’oggetto deve essere un Artefatto sintonizzabile');
        if (o.tipo !== 'artefatto' || o.indossabile !== true) err(F, `${k}.sconto_tecniche`, 'lo sconto vale solo con l’oggetto in uso: un Artefatto indossabile');
      }
      // §7.19: applicazioni dei kit sanitari e ricarica
      if (o.applicazioni !== undefined && !(isIntero(o.applicazioni) && o.applicazioni >= 1)) err(F, `${k}.applicazioni`, 'intero ≥ 1');
      if (o.ricarica !== undefined && !(isOggetto(o.ricarica) && isIntero(o.ricarica.applicazioni) && isIntero(o.ricarica.costo))) err(F, `${k}.ricarica`, 'serve { applicazioni, costo }');
      // §7.3: accessori montati
      if (o.si_monta_su !== undefined && (!Array.isArray(o.si_monta_su) || !o.si_monta_su.length || o.si_monta_su.some((x) => !['arma_distanza', 'arma_ravvicinata', 'armatura', 'elmetto', 'mirino'].includes(x)))) {
        err(F, `${k}.si_monta_su`, 'elenco fra arma_distanza, arma_ravvicinata, armatura, elmetto, mirino');
      }
      if (o.gruppo_esclusivo !== undefined && !isTesto(o.gruppo_esclusivo)) err(F, `${k}.gruppo_esclusivo`, 'testo');
      // §7.11.2: kit di rinforzo
      if (o.rinforzo !== undefined && !(isOggetto(o.rinforzo) && ['Leggero', 'Pesante'].includes(o.rinforzo.kit) && isIntero(o.rinforzo.ar) && o.rinforzo.ar >= 1 && isIntero(o.rinforzo.for) && o.rinforzo.for >= 0)) {
        err(F, `${k}.rinforzo`, 'serve { kit: "Leggero"|"Pesante", ar ≥ 1, for ≥ 0 }');
      }
      if (o.mirino !== undefined) {
        const m = o.mirino;
        if (!isOggetto(m) || !(isIntero(m.riduzione) && m.riduzione >= 1) || !isTesto(m.testo)) err(F, `${k}.mirino`, 'serve { riduzione ≥ 1, distanza_max_q, azp_minime, testo }');
        else {
          if (m.distanza_max_q !== null && !(isIntero(m.distanza_max_q) && m.distanza_max_q >= 1)) err(F, `${k}.mirino.distanza_max_q`, 'intero ≥ 1 oppure null (gittata dell’arma)');
          if (m.azp_minime !== null && !(isIntero(m.azp_minime) && m.azp_minime >= 1)) err(F, `${k}.mirino.azp_minime`, 'intero ≥ 1 oppure null');
        }
      }
      if (o.effetto_arma !== undefined && !(isOggetto(o.effetto_arma) && isIntero(o.effetto_arma.va ?? 0) && isIntero(o.effetto_arma.danno ?? 0))) err(F, `${k}.effetto_arma`, 'serve { va, danno } interi');
      if (o.bonus_condizionato !== undefined && !(isOggetto(o.bonus_condizionato) && isIntero(o.bonus_condizionato.va) && isTesto(o.bonus_condizionato.condizione))) err(F, `${k}.bonus_condizionato`, 'serve { va, condizione }');
      if (o.tipo === 'accessorio') numeroOpz(F, `${k}.portata_q`, o.portata_q, 1, 999, err);
      if (o.innesto !== undefined && !INNESTI.includes(o.innesto)) err(F, `${k}.innesto`, `innesto sconosciuto (ammessi: ${INNESTI.join(', ')})`);
      if (o.richiede_innesto !== undefined && !INNESTI.includes(o.richiede_innesto)) err(F, `${k}.richiede_innesto`, `innesto sconosciuto (ammessi: ${INNESTI.join(', ')})`);
      // Equipaggiamento §7.1: impianti cibernetici, costo UMN all'installazione e servizio d'installazione
      if (o.tipo === 'impianto' && !(isIntero(o.umn) && o.umn >= 0 && o.umn <= 20)) err(F, `${k}.umn`, 'costo UMN dell’impianto: intero da 0 a 20 (Giocatore §5.21)');
      if (o.tipo !== 'impianto' && o.umn !== undefined) err(F, `${k}.umn`, 'solo per il tipo "impianto"');
      if (o.installazione_costo !== undefined && !(o.tipo === 'impianto' && isIntero(o.installazione_costo) && o.installazione_costo >= 0)) err(F, `${k}.installazione_costo`, 'crediti interi ≥ 0, solo per il tipo "impianto"');
      if (o.cartucce !== undefined && !(isIntero(o.cartucce) && o.cartucce >= 1)) err(F, `${k}.cartucce`, 'intero ≥ 1');
      // impianti attivabili («attivabile», docs/censimento-impianti.md): cariche (iniettori, §7.9), chip del Processore (§7.10,
      // durata in regole.json → impianti.chip), promemoria dell'Azione (§7.4, §7.8); frasi del manuale
      if (o.attivabile !== undefined) {
        const a = o.attivabile;
        if (o.tipo !== 'impianto' || !isOggetto(a) || !ATTIVAZIONI_IMPIANTO.includes(a.tipo)) err(F, `${k}.attivabile`, `solo per gli impianti: tipo fra ${ATTIVAZIONI_IMPIANTO.join(', ')}`);
        else {
          if (!isTesto(a.azione)) err(F, `${k}.attivabile.azione`, 'Azione richiesta (es. "1 AzP")');
          if (!Array.isArray(a.frasi) || !a.frasi.length || !a.frasi.every(isTesto)) err(F, `${k}.attivabile.frasi`, 'frasi del manuale (tools/verifica_frasi.mjs)');
          if (a.tipo === 'cariche' && !(isIntero(o.cartucce) && o.cartucce >= 1)) err(F, `${k}.cartucce`, 'le cariche dell’attivazione: intero ≥ 1');
          if (a.tipo === 'chip' && o.innesto !== 'processore') err(F, `${k}.attivabile`, 'il tipo "chip" è del Processore neurale (innesto "processore")');
        }
      }
      // A.279 (17/11/2026): un modulo che non è un'arma autonoma — si acquista e si impiega solo montato su un oggetto compatibile
      if (o.montabile_su !== undefined) {
        if (!Array.isArray(o.montabile_su) || !o.montabile_su.length) err(F, `${k}.montabile_su`, 'elenco di riferimenti "file:id" degli oggetti su cui si monta');
        else o.montabile_su.forEach((r, j) => rimandiCompatibili.push([F, `${k}.montabile_su[${j}]`, r, ['accessorio', 'armatura']]));
      }
      // A.278 (17/11/2026): un profilo superato si archivia, non si cancella
      if (o.archiviata !== undefined && (!isOggetto(o.archiviata) || !isTesto(o.archiviata.da) || !isTesto(o.archiviata.motivo))) err(F, `${k}.archiviata`, 'serve { da, quando, motivo }');
      if (o.compatibile_con !== undefined) {
        if (!Array.isArray(o.compatibile_con) || !o.compatibile_con.length) err(F, `${k}.compatibile_con`, 'elenco di riferimenti "file:id"');
        else o.compatibile_con.forEach((r, j) => rimandiCompatibili.push([F, `${k}.compatibile_con[${j}]`, r, o.tipo === 'munizioni' || o.cella || o.esplosivo ? ['arma_ravvicinata', 'arma_distanza'] : ['armatura']]));
      }
      // §7.23.10: Abbinamenti ottimizzati, fra le armature compatibili del rinforzo
      if (o.abbinamento_ottimizzato !== undefined) {
        if (!o.rinforzo || !Array.isArray(o.abbinamento_ottimizzato) || !o.abbinamento_ottimizzato.length) err(F, `${k}.abbinamento_ottimizzato`, 'elenco di armature, solo per i rinforzi');
        else o.abbinamento_ottimizzato.forEach((r, j) => {
          rimandiCompatibili.push([F, `${k}.abbinamento_ottimizzato[${j}]`, r, ['armatura']]);
          if (o.compatibile_con && !o.compatibile_con.includes(r)) err(F, `${k}.abbinamento_ottimizzato[${j}]`, `"${r}" non è fra le armature compatibili del rinforzo`);
        });
      }
      if (o.reperibilita !== undefined && !(o.reperibilita === null && (modulo || o.non_in_vendita === true || isOggetto(o.cessione) || isTesto(o['TODO(Davide)']))) && !rep.includes(o.reperibilita)) err(F, `${k}.reperibilita`, `sigla "${o.reperibilita}" non in index.json (${rep.join(', ')})`);
      if (o.proprieta !== undefined) {
        if (!Array.isArray(o.proprieta)) err(F, `${k}.proprieta`, 'deve essere un elenco');
        else o.proprieta.forEach((p, j) => {
          if (!isTesto(p?.nome) || !isTesto(p?.testo)) err(F, `${k}.proprieta[${j}]`, 'servono nome e testo');
          if (p?.effetto !== undefined) {
            if (!isOggetto(p.effetto)) err(F, `${k}.proprieta[${j}].effetto`, 'deve essere un oggetto');
            else for (const [e, v] of Object.entries(p.effetto)) {
              if (!EFFETTI_PROPRIETA.includes(e)) err(F, `${k}.proprieta[${j}].effetto.${e}`, `effetto sconosciuto (ammessi: ${EFFETTI_PROPRIETA.join(', ')})`);
              else if (e === 'penalita') {
                const ok = isOggetto(v) && (v.annulla ?? []).every((c) => CAMPI_PENALITA.includes(c))
                  && Object.entries(v.riduce ?? {}).every(([c, x]) => CAMPI_PENALITA.includes(c) && isIntero(x) && x > 0);
                if (!ok) err(F, `${k}.proprieta[${j}].effetto.penalita`, `serve { annulla: [campi], riduce: { campo: intero > 0 } } con campi fra ${CAMPI_PENALITA.join(', ')}`);
              } else if (!isIntero(v)) err(F, `${k}.proprieta[${j}].effetto.${e}`, 'deve essere un numero intero');
            }
          }
        });
      }
      // risposta A.21: fonte di Corruzione passiva (regole.json → corruzione)
      if (o.corruzione_passiva !== undefined && !fontiCorruzione.includes(o.corruzione_passiva)) err(F, `${k}.corruzione_passiva`, `"${o.corruzione_passiva}" non è in regole.json → corruzione`);
      if (o.tipo === 'arma_ravvicinata' || o.tipo === 'arma_distanza') {
        if (!nomiAbilita.includes(o.abilita)) err(F, `${k}.abilita`, `Abilità "${o.abilita}" inesistente in abilita.json`);
        if (o.specializzazione !== undefined && o.specializzazione !== null && !idSpec.includes(o.specializzazione)) err(F, `${k}.specializzazione`, `Specializzazione "${o.specializzazione}" inesistente`);
        // risposta A.12: la Specializzazione dà solo il +1 VA (Danno calibrato)
        if (o.specializzazione_danno !== undefined && o.specializzazione_danno !== false) err(F, `${k}.specializzazione_danno`, 'ammesso solo false (la Specializzazione non dà il +1 danno)');
        // 0: arma da polso che non impegna la mano (Howler, §7.14.6)
        if (![0, 1, 2, '1/2'].includes(o.mani)) err(F, `${k}.mani`, 'deve essere 0 (da polso), 1, 2 oppure "1/2"');
        if (o.danno_da_munizione === true) {
          // §7.7: «Munizione» nella colonna Danno: il danno viene dalla munizione caricata
          if (o.danno !== null) err(F, `${k}.danno`, 'con "danno_da_munizione": true il danno deve essere null');
        } else if (o.nessun_danno === true) {
          // §7.14.7: la Granata fumogena non infligge danni
          if (o.danno !== null) err(F, `${k}.danno`, 'con "nessun_danno": true il danno deve essere null');
        } else if (!isOggetto(o.danno)) err(F, `${k}.danno`, 'serve { una_mano, due_mani } (oppure "danno_da_munizione": true)');
        else {
          for (const m of ['una_mano', 'due_mani']) if (o.danno[m] !== null && o.danno[m] !== undefined && !DADI.test(o.danno[m])) err(F, `${k}.danno.${m}`, `"${o.danno[m]}" non è una formula di dadi (es. 1d6+1, 2)`);
          if (!o.danno.una_mano && !o.danno.due_mani) err(F, `${k}.danno`, 'manca il danno');
          if (o.mani === 1 && !o.danno.una_mano) err(F, `${k}.danno.una_mano`, 'arma a una mano senza danno a una mano');
          if (o.mani === 2 && !o.danno.due_mani) err(F, `${k}.danno.due_mani`, 'arma a due mani senza danno a due mani');
          if (o.mani === '1/2' && !(o.danno.una_mano && o.danno.due_mani)) err(F, `${k}.danno`, 'arma Versatile: servono entrambi i danni');
        }
        numeroOpz(F, `${k}.portata_q`, o.portata_q, 1, 99, err);
        numeroOpz(F, `${k}.gittata_q`, o.gittata_q, 1, 9999, err);
        numeroOpz(F, `${k}.inc`, o.inc, 1, 10, err);
        if (o.modificatore_va !== undefined && !isIntero(o.modificatore_va)) err(F, `${k}.modificatore_va`, 'deve essere un intero');
        if (o.ac !== undefined && !((isIntero(o.ac) && o.ac >= 1) || (typeof o.ac === 'string' && (DADI.test(o.ac) || o.ac === 'munizione')))) {
          err(F, `${k}.ac`, `applicazioni di danno: intero ≥ 1, formula di dadi o "munizione", trovato ${JSON.stringify(o.ac)}`);
        }
        if (o.gittata_per_for !== undefined && !(isIntero(o.gittata_per_for) && o.gittata_per_for >= 1)) err(F, `${k}.gittata_per_for`, 'moltiplicatore intero ≥ 1 della FOR');
        if (o.tipo === 'arma_distanza' && !o.gittata_q && !o.gittata_per_for) err(F, `${k}.gittata_q`, 'arma a distanza senza gittata (gittata_q o gittata_per_for)');
        if (o.mov !== undefined && !(isIntero(o.mov) && o.mov <= 0)) err(F, `${k}.mov`, 'penalità MOV: intero ≤ 0');
        if (o.munizioni !== undefined) {
          if (!isOggetto(o.munizioni)) err(F, `${k}.munizioni`, 'serve { capacita, ricarica, consumo, riferimento }');
          else {
            if (o.munizioni.unita !== undefined && !['colpi', 'cariche', 'PM'].includes(o.munizioni.unita)) err(F, `${k}.munizioni.unita`, 'colpi, cariche o PM');
            if (o.munizioni.capacita !== null && !(isIntero(o.munizioni.capacita) && o.munizioni.capacita >= 1)) err(F, `${k}.munizioni.capacita`, 'intero ≥ 1 oppure null');
            for (const c of ['ricarica', 'consumo', 'riferimento']) if (o.munizioni[c] !== null && o.munizioni[c] !== undefined && !isTesto(o.munizioni[c])) err(F, `${k}.munizioni.${c}`, 'testo oppure null');
            if (nomiMunizioni.length && o.danno_da_munizione === true && !nomiMunizioni.includes(o.munizioni.riferimento)) {
              err(F, `${k}.munizioni.riferimento`, `"${o.munizioni.riferimento}" non è fra le munizioni_riferimento del file (${nomiMunizioni.join(', ')})`);
            }
          }
        }
        if (o.attivazione !== undefined) {
          const at = o.attivazione;
          if (!isOggetto(at) || !isTesto(at.testo)) err(F, `${k}.attivazione`, 'serve { testo, danno_extra?, natura?, sintonizzazione? }');
          else {
            if (at.danno_extra !== undefined && !DADI.test(at.danno_extra)) err(F, `${k}.attivazione.danno_extra`, `"${at.danno_extra}" non è una formula di dadi`);
            if (at.sintonizzazione !== undefined && !(isIntero(at.sintonizzazione) && at.sintonizzazione >= 1)) err(F, `${k}.attivazione.sintonizzazione`, 'intero ≥ 1');
          }
        }
        if (o.manovre !== undefined && (!Array.isArray(o.manovre) || !o.manovre.length || o.manovre.some((m) => !isTesto(m)))) err(F, `${k}.manovre`, 'elenco delle Manovre compatibili');
        // §7.14.6: arma che protegge anche come Scudo (Rainy Dayer aperta)
        if (o.scudo_integrato !== undefined) {
          const s = o.scudo_integrato;
          if (!isOggetto(s) || !isTesto(s.condizione)) err(F, `${k}.scudo_integrato`, 'serve { condizione, ar, parata }');
          else {
            if (!(isOggetto(s.ar) && isIntero(s.ar.totale) && isIntero(s.ar.magica ?? 0))) err(F, `${k}.scudo_integrato.ar`, 'serve { totale, magica }');
            if (!(isOggetto(s.parata) && isIntero(s.parata.ravvicinata) && isIntero(s.parata.distanza))) err(F, `${k}.scudo_integrato.parata`, 'serve { ravvicinata, distanza } con modificatori interi');
          }
        }
        if (o.natura_danno !== undefined && !['Naturale', 'Magico', 'Etereo'].includes(o.natura_danno)) err(F, `${k}.natura_danno`, 'Naturale, Magico o Etereo');
        if (o.modalita !== undefined) {
          const legenda = isOggetto(f.modalita) ? Object.keys(f.modalita) : [];
          if (!Array.isArray(o.modalita) || !o.modalita.length) err(F, `${k}.modalita`, 'elenco delle modalità di fuoco');
          else for (const m of o.modalita) if (!legenda.includes(m)) err(F, `${k}.modalita`, `modalità "${m}" non nella legenda «modalita» del file`);
        }
      }
      if (o.tipo === 'armatura' || o.tipo === 'scudo') {
        if (!isOggetto(o.ar) || !isIntero(o.ar.totale) || o.ar.totale < 0) err(F, `${k}.ar`, 'serve { totale, magica } con numeri interi');
        else if (!isIntero(o.ar.magica ?? 0) || (o.ar.magica ?? 0) > o.ar.totale) err(F, `${k}.ar.magica`, 'intero non superiore al totale');
        if (o.tipo === 'armatura' && !(isOggetto(f.categorie) && o.categoria in f.categorie) && o.penalita === undefined) {
          err(F, `${k}.categoria`, `categoria "${o.categoria}" senza penalità in «categorie» e senza «penalita» proprie`);
        }
        if (o.penalita !== undefined) validaPenalita(F, `${k}.penalita`, o.penalita, err);
      }
      if (o.tipo === 'armatura') {
        // §7.11.2: kit di rinforzo compatibili
        if (o.rinforzi_ammessi !== undefined && (!Array.isArray(o.rinforzi_ammessi) || o.rinforzi_ammessi.some((r) => !['Leggero', 'Pesante'].includes(r)))) {
          err(F, `${k}.rinforzi_ammessi`, 'elenco di kit: "Leggero", "Pesante" (anche vuoto)');
        }
        // §7.14.2, §7.16.3: profilo a sistema spento delle armature servoassistite
        if (o.profili_alternativi !== undefined) {
          if (!Array.isArray(o.profili_alternativi)) err(F, `${k}.profili_alternativi`, 'deve essere un elenco');
          else o.profili_alternativi.forEach((a, j) => {
            const kk = `${k}.profili_alternativi[${j}]`;
            if (!isTesto(a?.condizione)) err(F, `${kk}.condizione`, 'testo mancante');
            if (a?.for_richiesta !== undefined && !(isIntero(a.for_richiesta) && a.for_richiesta >= 1 && a.for_richiesta <= 10)) err(F, `${kk}.for_richiesta`, 'intero da 1 a 10');
            if (a?.penalita !== undefined) validaPenalita(F, `${kk}.penalita`, a.penalita, err);
            if (a?.for_richiesta === undefined && a?.penalita === undefined && a?.ar === undefined) err(F, kk, 'un profilo alternativo cambia FOR, penalità o AR');
          });
        }
      }
      if (o.tipo === 'scudo') {
        const parata = (v, chiave) => {
          if (!isOggetto(v) || !isIntero(v.ravvicinata) || !isIntero(v.distanza)) err(F, chiave, 'serve { ravvicinata, distanza } con modificatori interi (§7.4.11)');
        };
        parata(o.parata, `${k}.parata`);
        if (o.mov !== undefined && !(isIntero(o.mov) && o.mov <= 0)) err(F, `${k}.mov`, 'penalità MOV: intero ≤ 0');
        if (o.profili_alternativi !== undefined) {
          if (!Array.isArray(o.profili_alternativi)) err(F, `${k}.profili_alternativi`, 'deve essere un elenco');
          else o.profili_alternativi.forEach((a, j) => {
            const kk = `${k}.profili_alternativi[${j}]`;
            if (!isTesto(a?.condizione)) err(F, `${kk}.condizione`, 'testo mancante');
            if (a?.parata !== undefined) parata(a.parata, `${kk}.parata`);
            if (a?.ar !== undefined && !(isOggetto(a.ar) && isIntero(a.ar.totale) && isIntero(a.ar.magica ?? 0))) err(F, `${kk}.ar`, 'serve { totale, magica }');
            if (a?.parata === undefined && a?.ar === undefined) err(F, kk, 'un profilo alternativo cambia la Parata o l’AR');
          });
        }
        if (o.attacco !== undefined) {
          const a = o.attacco;
          if (!isOggetto(a)) err(F, `${k}.attacco`, 'serve { abilita, mani, danno, portata_q }');
          else {
            if (!nomiAbilita.includes(a.abilita)) err(F, `${k}.attacco.abilita`, `Abilità "${a.abilita}" inesistente`);
            if (!DADI.test(String(a.danno))) err(F, `${k}.attacco.danno`, `"${a.danno}" non è una formula di dadi`);
            if (![1, 2].includes(a.mani)) err(F, `${k}.attacco.mani`, 'deve essere 1 o 2');
            numeroOpz(F, `${k}.attacco.portata_q`, a.portata_q, 1, 99, err);
            // stato alternativo al tavolo (lama estratta delle Guardie Sacre, risposta A.10)
            if (a.stato !== undefined) {
              const st = a.stato;
              if (!isOggetto(st) || !isTesto(st.id) || !isTesto(st.nome) || !isTesto(st.nome_opposto) || !isTesto(st.costo)) err(F, `${k}.attacco.stato`, 'serve { id, nome, nome_opposto, danno, costo }');
              else if (!DADI.test(String(st.danno))) err(F, `${k}.attacco.stato.danno`, `"${st.danno}" non è una formula di dadi`);
            }
          }
        }
      }
    });
  }
  for (const [F, k, r] of rimandi) if (!rif.has(r)) err(F, k, `"${r}" non è un oggetto del catalogo (formato "file:id")`);
  for (const [F, k, r] of rimandiArmi) {
    const t = tipoDi.get(r);
    if (!t) err(F, k, `"${r}" non è un oggetto del catalogo (formato "file:id")`);
    else if (!['arma_ravvicinata', 'arma_distanza'].includes(t.tipo)) err(F, k, `"${r}" non è un'arma`);
  }
  for (const [F, k, r, tipi] of rimandiCompatibili) {
    const t = tipoDi.get(r);
    if (!t) err(F, k, `"${r}" non è un oggetto del catalogo (formato "file:id")`);
    else if (!tipi.includes(t.tipo)) err(F, k, `"${r}" non è ${tipi.includes('armatura') ? 'un\'armatura' : 'un\'arma'}`);
  }
  for (const [F, k, r] of rimandiArtefatti) if (!rif.has(r)) err(F, k, `"${r}" non è un oggetto del catalogo (formato "file:id")`);
  for (const [F, k, a] of artefattiDaControllare) {
    // Magia §26.5: Scheggia instabile, senza Grado né potenza, SnT 0, non sintonizzabile, con un contenitore
    if (isOggetto(a) && a.scheggia === true) {
      if (a.sintonizzazione !== 0 || a.sintonizzabile !== false || a.potenza !== undefined) err(F, k, 'una Scheggia instabile ha SnT 0, non è sintonizzabile e non ha potenza (Magia §26.5)');
      if (!isOggetto(a.contenitore) || !coloriChroma.includes(a.contenitore.energia) || !isIntero(a.contenitore.capacita_pm) || a.contenitore.integrato) err(F, `${k}.contenitore`, 'serve { energia, capacita_pm }, non integrato');
      continue;
    }
    // Magia §27: Artefatto consumabile, SnT 0, senza sintonizzazione né riserva del PG (validaConsumabili)
    if (isOggetto(a) && a.consumabile !== undefined) {
      if (a.sintonizzazione !== 0 || a.sintonizzabile !== false || a.potenza !== undefined || a.contenitore !== undefined) err(F, k, 'un Artefatto consumabile ha SnT 0, non è sintonizzabile, non ha potenza né riserva: le Cariche sono sigillate (Magia §27.1)');
      continue;
    }
    if (!isOggetto(a) || !isTesto(a.tipologia) || !isTesto(a.potenza) || !isIntero(a.sintonizzazione)) { err(F, k, 'serve { tipologia, potenza, sintonizzazione, sintonizzabile, contenitore? }'); continue; }
    // Magia §24.2: proprietà infuse di un Artefatto del catalogo (Pietra della Vigilanza): incantesimo e livello
    if (a.infusi !== undefined && !(Array.isArray(a.infusi) && a.infusi.every((x) => isOggetto(x) && isTesto(x.incantesimo) && isIntero(x.livello)))) err(F, `${k}.infusi`, 'serve [{ incantesimo, livello }]');
    // §7.10: con almeno una proprietà attiva SnT della potenza e sintonizzazione; con sole passive SnT 0, senza
    if (typeof a.proprieta_attive !== 'boolean') err(F, `${k}.proprieta_attive`, 'true o false: con sole proprietà passive la SnT è 0 (§7.10)');
    // Equipaggiamento §10.10, Magia §28.1: proprietà passiva con SnT 1 «per il beneficio» (Hachimaki): sintonizzabile, senza riserva
    if (a.snt_beneficio === true) {
      if (a.proprieta_attive !== false || a.sintonizzabile !== true || a.sintonizzazione < 1) err(F, k, 'snt_beneficio: proprietà passive (proprieta_attive false), sintonizzabile true e SnT ≥ 1 (Magia §28.1)');
      if (a.contenitore !== undefined) err(F, `${k}.contenitore`, 'nessuna riserva');
      continue;
    }
    if (a.proprieta_attive === false) {
      if (a.sintonizzabile !== false) err(F, `${k}.sintonizzabile`, 'con sole proprietà passive deve valere false (§7.10)');
      if (sntSoloPassive !== null && a.sintonizzazione !== sntSoloPassive) err(F, `${k}.sintonizzazione`, `con sole proprietà passive la SnT è ${sntSoloPassive} (§7.10), trovato ${a.sintonizzazione}`);
      if (a.contenitore !== undefined) err(F, `${k}.contenitore`, 'una riserva serve a proprietà attive: con sole passive non c’è (Magia §24.2)');
      continue;
    }
    if (a.sintonizzabile !== true) err(F, `${k}.sintonizzabile`, 'deve valere true: le proprietà attive richiedono sintonizzazione (§7.10)');
    if (a.riserva !== undefined) err(F, `${k}.riserva`, 'campo sostituito da "contenitore": { energia, capacita_pm, integrato? }');
    // CyberArma (Armamenti 0.74 §7.25): «Le SnT 1, 2 e 3 sono regole specifiche dei diversi impieghi e non determinano
    // automaticamente danno o Grado»: la SnT viene dall'impiego (snt_per_impiego), non dalla potenza
    if (a.sintonizzazione_per_classe !== undefined && !(isOggetto(a.sintonizzazione_per_classe) && Object.values(a.sintonizzazione_per_classe).every((n) => isIntero(n) && n >= 1))) err(F, `${k}.sintonizzazione_per_classe`, 'serve { Classe: SnT intera ≥ 1 }');
    // A.265 (14/11/2026): la SnT effettiva del Custode che ha costruito la propria CyberArma è 0, e vale solo a
    // quella condizione. Non sta fra le Classi, che non hanno condizioni: sta a parte, con la condizione scritta.
    if (a.sintonizzazione_costruttore !== undefined && !(isOggetto(a.sintonizzazione_costruttore) && isIntero(a.sintonizzazione_costruttore.snt) && a.sintonizzazione_costruttore.snt >= 0 && isTesto(a.sintonizzazione_costruttore.classe) && isTesto(a.sintonizzazione_costruttore.condizione))) err(F, `${k}.sintonizzazione_costruttore`, 'serve { classe, snt: intera ≥ 0, condizione }');
    // Lotto 195: il Grado dichiarato deve dare la potenza del §10.1. Senza questo controllo l'Anello con
    // Rigenerazione 9 è rimasto «Grado III, Molto Rara» per sei giorni, cioè due anelli della catena in disaccordo.
    if (isTesto(a.grado) && gradiArtefatti && !isOggetto(a.snt_eccezione) && gradiArtefatti[a.grado] !== a.potenza) err(F, `${k}.potenza`, `Grado ${a.grado}: la potenza è ${gradiArtefatti[a.grado] ?? 'sconosciuta'} (§10.1), trovata ${a.potenza}`);
    // A.256 e A.263 (06 e 08/11/2026): una rarità decisa da una risposta può non stare nella tabella del §7.10
    // (l'Anello con Rigenerazione 9 è «Molto rara» con la SnT 3 della configurazione approvata). L'eccezione va
    // dichiarata nei dati, con la regola e il motivo: «snt_eccezione»; altrimenti resta un errore.
    if (a.snt_eccezione !== undefined && !(isOggetto(a.snt_eccezione) && isTesto(a.snt_eccezione.regola) && isTesto(a.snt_eccezione.motivo))) err(F, `${k}.snt_eccezione`, 'serve { regola, motivo }: la risposta che la decide e perché (§7.10)');
    // Lotto 195 (A.265): `snt_per_impiego` non esonera più la SnT **base** dalla catena. Autorizza soltanto le
    // riduzioni per impiego (`sintonizzazione_per_classe`, `sintonizzazione_costruttore`), che restano regole a sé.
    // Prima era una scappatoia: la CyberArma stava nei dati come «Comune» con SnT 2 — due anelli in disaccordo —
    // e nessun controllo lo diceva, perché `snt_per_impiego: true` saltava il confronto. L'unica uscita è
    // un'eccezione dichiarata con la regola che la decide e il motivo.
    if (!isOggetto(a.snt_eccezione) && potenzeArtefatti && potenzeArtefatti[a.potenza] !== a.sintonizzazione) err(F, `${k}.sintonizzazione`, `potenza ${a.potenza}: il costo di sintonizzazione è ${potenzeArtefatti[a.potenza] ?? 'sconosciuto'} (§7.10), trovato ${a.sintonizzazione}${a.snt_per_impiego === true ? ' — snt_per_impiego vale per le riduzioni d’impiego, non per la SnT base (A.265)' : ''}`);
    // Magia sez. 6: contenitore di Chroma (colore di regole.json → chroma.colori, non l'esausto)
    if (a.contenitore !== undefined) {
      const c = a.contenitore;
      if (!isOggetto(c)) err(F, `${k}.contenitore`, 'serve { energia, capacita_pm, integrato? }');
      else {
        if (coloriChroma.length && !coloriChroma.includes(c.energia)) err(F, `${k}.contenitore.energia`, `"${c.energia}" non è un colore del Chroma (${coloriChroma.join(', ')})`);
        // revisione «Cariche Mistiche» (02/11/2026, lotto 171): una riserva è in PM (Batterie) oppure in CM (riserve dedicate
        // agli effetti dell'oggetto: integrate, a Cariche, Esclusive), mai tutte e due
        const inCm = c.capacita_cm !== undefined;
        if (inCm === (c.capacita_pm !== undefined)) err(F, `${k}.contenitore`, 'serve capacita_pm (Batteria, in PM) oppure capacita_cm (Cariche Mistiche), uno solo');
        else if (inCm) {
          if (!isIntero(c.capacita_cm) || c.capacita_cm < 1) err(F, `${k}.contenitore.capacita_cm`, 'intero ≥ 1 atteso');
          if (c.integrato !== true || c.riserva !== 'cariche' || c.alimentazione !== 'esclusiva') err(F, `${k}.contenitore`, 'le Cariche Mistiche sono riserve integrate, a Cariche ed Esclusive (revisione del 02/11/2026)');
          if (c.precedente !== undefined && !(isOggetto(c.precedente) && isIntero(c.precedente.capacita_pm) && c.precedente.capacita_pm >= 1)) err(F, `${k}.contenitore.precedente`, 'serve { capacita_pm: intero ≥ 1 } (la capacità di prima, per convertire i salvataggi, A.193)');
        } else if (!isIntero(c.capacita_pm) || c.capacita_pm < 1) err(F, `${k}.contenitore.capacita_pm`, 'intero ≥ 1 atteso');
        if (c.integrato !== undefined && typeof c.integrato !== 'boolean') err(F, `${k}.contenitore.integrato`, 'vero o falso');
        // Magia §26.2: tipo di riserva e alimentazione delle proprietà (solo per le riserve integrate)
        if (c.riserva !== undefined && !['batteria', 'cariche'].includes(c.riserva)) err(F, `${k}.contenitore.riserva`, '"batteria" o "cariche"');
        if (c.alimentazione !== undefined && !['esclusiva', 'universale'].includes(c.alimentazione)) err(F, `${k}.contenitore.alimentazione`, '"esclusiva" o "universale"');
        if ((c.riserva !== undefined || c.alimentazione !== undefined) && c.integrato !== true) err(F, `${k}.contenitore`, 'riserva e alimentazione si indicano per le riserve integrate in un Artefatto');
        // Magia §26.4: Batteria Matrice (Matrice d'origine sulla voce, ricarica automatica)
        if (c.matrice !== undefined && c.matrice !== true) err(F, `${k}.contenitore.matrice`, 'solo true');
        for (const x of Object.keys(c)) if (!['energia', 'capacita_pm', 'capacita_cm', 'precedente', 'integrato', 'riserva', 'alimentazione', 'matrice'].includes(x)) err(F, `${k}.contenitore.${x}`, 'campo sconosciuto');
      }
    }
  }
  for (const [F, k, r] of rimandiMunizioni) {
    const t = tipoDi.get(r);
    if (!t) err(F, k, `"${r}" non è un oggetto del catalogo (formato "file:id")`);
    else if (!['arma_ravvicinata', 'arma_distanza'].includes(t.tipo)) err(F, k, `"${r}" non è un'arma`);
  }
  for (const [F, k, r] of moduli) {
    const t = tipoDi.get(r);
    if (!t) err(F, k, `"${r}" non è un oggetto del catalogo (formato "file:id")`);
    else if (!['arma_ravvicinata', 'arma_distanza'].includes(t.tipo) || t.modulo) err(F, k, `"${r}" non è un'arma principale: un modulo si integra in un'arma che non è a sua volta un modulo`);
  }
}

function validaPenalita(F, k, p, err) {
  if (!isOggetto(p)) { err(F, k, 'deve essere un oggetto di penalità'); return; }
  for (const [c, v] of Object.entries(p)) {
    // penalità a singole Abilità (Furtività −2 dell'APE, §7.13.6)
    if (c === 'abilita') {
      if (!isOggetto(v) || Object.values(v).some((x) => !isIntero(x) || x > 0)) err(F, `${k}.abilita`, 'serve { Abilità: intero ≤ 0 }');
      else for (const a of Object.keys(v)) if (nomiAbilitaPenalita && !nomiAbilitaPenalita.includes(a)) err(F, `${k}.abilita.${a}`, `Abilità "${a}" inesistente`);
      continue;
    }
    if (!CAMPI_PENALITA.includes(c)) err(F, `${k}.${c}`, `penalità sconosciuta (ammesse: ${CAMPI_PENALITA.join(', ')})`);
    else if (!isIntero(v) || v > 0) err(F, `${k}.${c}`, 'deve essere un intero ≤ 0');
  }
}

function numeroOpz(F, k, v, min, max, err) {
  if (v === undefined || v === null) return;
  if (typeof v !== 'number' || !Number.isFinite(v)) err(F, k, `deve essere un numero, trovato ${JSON.stringify(v)}`);
  else if (v < min || v > max) err(F, k, `fuori intervallo (${min}–${max}): ${v}`);
}

// ---------------------------------------------------------------------------
// Nuclei Energetici Cromatici (Equipaggiamento 0.13, §5.4; prima 0.5): catalogo (nec.json), caricatori e campo
// «alimentazione» degli oggetti; regole in regole.json → nec

const COLORI_NEC = ['Rosso', 'Blu', 'Verde'];
const FORMATI_NEC = ['nec1', 'nec3', 'nec5', 'nec10', 'pacco20', 'pacco30', 'cec', 'mec', 'bec'];

function validaNec(dati, err) {
  const R = dati.regole?.nec;
  const FR = 'regole';
  const conAlimentazione = Object.values(dati.equipaggiamento.file).some((f) => (f?.oggetti ?? []).some((o) => o?.alimentazione !== undefined || o?.nec !== undefined));
  if (!isOggetto(R)) {
    if (conAlimentazione) err(FR, 'nec', 'regole dei NEC mancanti (Equipaggiamento §5.4): servono a ricarica e consumi');
    return;
  }
  // Equipaggiamento 0.22, §5.4 (lotto 146): accumulatori NEC, CEC, MEC e BEC; si contano le cariche, le UE sono dimensionamento
  if (R.unita !== 'carica') err(FR, 'nec.unita', 'dall’Equipaggiamento 0.22 le riserve si contano in cariche (§5.4.2)');
  for (const c of COLORI_NEC) {
    const x = R.colori?.[c];
    if (!(isOggetto(x) && isTesto(x.sigla) && isTesto(x.impieghi))) err(FR, `nec.colori.${c}`, 'servono sigla (UER, UEB, UEV) e impieghi (§5.4.1)');
  }
  const TAR = R.tariffe_cr_per_carica;
  if (!(isOggetto(TAR) && ['nec', 'cec', 'mec', 'bec'].every((k) => Number.isFinite(TAR[k]) && TAR[k] > 0))) err(FR, 'nec.tariffe_cr_per_carica', 'servono le tariffe per carica di NEC, CEC, MEC e BEC (§5.4.4)');
  const T = R.trasformatori;
  if (!(isOggetto(T) && isIntero(T.tampone) && T.tampone > 0 && isIntero(T.prelievo_cariche) && T.prelievo_cariche > 0 && isIntero(T.prelievo_ue) && isOggetto(T.minuti_per_carica) && isIntero(T.minuti_per_carica.portatile) && isIntero(T.minuti_per_carica.industriale) && isTesto(T.regola) && isTesto(T.senza_trasformatore))) {
    err(FR, 'nec.trasformatori', 'servono tampone, prelievo (cariche e UE), minuti per carica del portatile e dell’industriale, regola del prelievo e frase «senza trasformatore» (§5.4.6)');
  }
  if (!isOggetto(R.formati) || !['nec', 'cec', 'mec', 'bec'].every((k) => isOggetto(R.formati[k]))) err(FR, 'nec.formati', 'servono i formati NEC, CEC, MEC e BEC (§5.4.4)');
  if (!isTesto(R.elettronica_ordinaria?.in_scheda)) err(FR, 'nec.elettronica_ordinaria.in_scheda', 'serve la riga che la scheda scrive per l’elettronica ordinaria (§5.4.3)');
  if (!isTesto(R.da_convertire?.testo)) err(FR, 'nec.da_convertire.testo', 'serve il testo per le riserve salvate in Lx, UE o ore (A.193)');
  for (const [u, passi] of Object.entries(R.passi_tavolo ?? {})) {
    if (!(Array.isArray(passi) && passi.length && passi.every((p) => isIntero(p) && p > 0))) err(FR, `nec.passi_tavolo.${u}`, 'elenco di passi interi positivi');
  }
  // catalogo
  const nec = new Map();
  const classeDi = (f) => (['cec', 'mec', 'bec'].includes(f) ? f : 'nec');
  for (const [fileId, f] of Object.entries(dati.equipaggiamento.file)) {
    for (const o of f?.oggetti ?? []) {
      if (o?.trasformatore !== undefined) {
        const F = `equipaggiamento/${fileId}`;
        const t = o.trasformatore;
        if (!(isOggetto(t) && isIntero(t.tampone) && t.tampone > 0 && [1, 3].includes(t.colori) && isIntero(t.minuti_per_carica) && t.minuti_per_carica > 0 && ['portatile', 'industriale'].includes(t.impianto))) {
          err(F, `oggetti (${o.id}).trasformatore`, 'serve { tampone, colori: 1|3, minuti_per_carica, impianto: portatile|industriale } (§5.4.7)');
        } else if (T && t.minuti_per_carica !== T.minuti_per_carica[t.impianto]) {
          err(F, `oggetti (${o.id}).trasformatore.minuti_per_carica`, `un ${t.impianto} ripristina una carica in ${T.minuti_per_carica[t.impianto]} minuti (§5.4.6), trovato ${t.minuti_per_carica}`);
        }
      }
      if (o?.nec === undefined) continue;
      const F = `equipaggiamento/${fileId}`;
      const k = `oggetti (${o.id}).nec`;
      const n = o.nec;
      if (!(isOggetto(n) && COLORI_NEC.includes(n.colore) && FORMATI_NEC.includes(n.formato))) {
        err(F, k, `serve { colore: ${COLORI_NEC.join('|')}, formato: ${FORMATI_NEC.join('|')} } (§5.4.4)`);
        continue;
      }
      nec.set(`${fileId}:${o.id}`, o);
      if (n.capacita_lx !== undefined || n.erogazione_lxh !== undefined || n.capacita_ue !== undefined) err(F, k, 'né Lx né UE si contano più (Equipaggiamento 0.22, §5.4.2): capacita_cariche');
      if (!(isIntero(n.capacita_cariche) && n.capacita_cariche > 0)) { err(F, `${k}.capacita_cariche`, 'intero positivo (cariche, §5.4.4)'); continue; }
      const classe = classeDi(n.formato);
      if (['cec', 'mec', 'bec'].includes(n.formato) && n.capacita_cariche !== 10) err(F, `${k}.capacita_cariche`, `CEC, MEC e BEC hanno 10 cariche (§5.4.4), trovato ${n.capacita_cariche}`);
      const sigla = /^nec(\d+)$/.exec(n.formato);
      if (sigla && n.capacita_cariche !== Number(sigla[1])) err(F, `${k}.capacita_cariche`, `un ${n.formato} ha ${sigla[1]} cariche (§5.4.4), trovato ${n.capacita_cariche}`);
      if (n.uso !== undefined && n.uso !== 'elettronica_ordinaria') err(F, `${k}.uso`, 'solo «elettronica_ordinaria»');
      if (TAR && o.ricarica_costo !== n.capacita_cariche * TAR[classe]) err(F, `oggetti (${o.id}).ricarica_costo`, `con ${n.capacita_cariche} cariche a ${TAR[classe]} cr la ricarica completa costa ${n.capacita_cariche * TAR[classe]} cr, trovato ${JSON.stringify(o.ricarica_costo)}`);
      if (!(isIntero(o.costo_vuoto) && o.costo_vuoto > 0 && o.costo_vuoto < o.costo)) err(F, `oggetti (${o.id}).costo_vuoto`, 'serve il prezzo da vuoto (§5.4.4), minore del prezzo carico');
    }
  }
  for (const [fileId, f] of Object.entries(dati.equipaggiamento.file)) {
    for (const o of f?.oggetti ?? []) {
      const F = `equipaggiamento/${fileId}`;
      if (o?.alimentazione === undefined) continue;
      // un oggetto o, con più NEC (postazioni medicochirurgiche: Rosso e Verdi, §6.8.3), un elenco
      const elenco = Array.isArray(o.alimentazione) ? o.alimentazione : [o.alimentazione];
      if (!elenco.length) err(F, `oggetti (${o.id}).alimentazione`, 'elenco vuoto');
      elenco.forEach((a, j) => {
        const k = `oggetti (${o.id}).alimentazione${Array.isArray(o.alimentazione) ? `[${j}]` : ''}`;
        if (!isOggetto(a)) { err(F, k, 'non è un oggetto'); return; }
        if (a.moduli !== undefined && !(isIntero(a.moduli) && a.moduli >= 1)) err(F, `${k}.moduli`, 'intero ≥ 1 (numero di Moduli compresi)');
        if (a.nec !== null && !nec.has(a.nec)) err(F, `${k}.nec`, `"${a.nec}" non è un NEC del catalogo (nec.json); per un NEC dedicato: nec null e «descrizione»`);
        if (a.nec === null && !isTesto(a.descrizione)) err(F, `${k}.descrizione`, 'un NEC dedicato (nec: null) richiede la descrizione');
        if (!isTesto(a.paragrafo)) err(F, `${k}.paragrafo`, 'paragrafo del manuale mancante');
        if (a.consumo_lxh !== undefined || a.lx_per_uso !== undefined) err(F, k, 'i Lx non si usano più (Equipaggiamento 0.22, §5.4.2): cariche, ore, usi oppure «ordinaria»');
        // §5.4.3: l'elettronica ordinaria non si conta
        if (a.ordinaria !== undefined) {
          if (a.ordinaria !== true) err(F, `${k}.ordinaria`, 'solo true');
          if (a.autonomia_ore !== undefined || a.usi !== undefined) err(F, k, 'l’elettronica ordinaria non ha ore né usi da contare (§5.4.3)');
          return;
        }
        // §5.4.2: un solo contatore per riserva, ore oppure usi
        const conOre = a.autonomia_ore !== undefined;
        const conUsi = a.usi !== undefined;
        if (!conOre && !conUsi) err(F, k, 'serve autonomia_ore oppure usi (§5.4.2), oppure «ordinaria: true» (§5.4.3)');
        if (conOre && !(isIntero(a.autonomia_ore) && a.autonomia_ore > 0)) err(F, `${k}.autonomia_ore`, 'intero positivo');
        if (conUsi && !(isIntero(a.usi) && a.usi > 0 && isTesto(a.unita_usi))) err(F, k, 'con «usi» servono usi e unita_usi');
        if (a.ue_per_ora !== undefined && !(isIntero(a.ue_per_ora) && a.ue_per_ora > 0)) err(F, `${k}.ue_per_ora`, 'intero positivo (UE che ripristinano un’ora, §5.4.8)');
        if (a.componenti !== undefined && !(Array.isArray(a.componenti) && a.componenti.length >= 2 && a.componenti.every(isTesto))) err(F, `${k}.componenti`, 'almeno due nomi di componente');
        if (a.esterna !== undefined && a.esterna !== true) err(F, `${k}.esterna`, 'solo true (il NEC non è compreso)');
      });
    }
  }
}

// Equipaggiamento 0.5, cap. 6 e Giocatore §5.16: campo «cura» degli oggetti sanitari
const DADO_CURA = /^\d+d\d+$/;
function validaCura(F, k, c, err) {
  if (!isOggetto(c)) return err(F, k, 'oggetto atteso');
  if (!isTesto(c.fonte)) err(F, `${k}.fonte`, 'paragrafo del manuale mancante');
  if (c.pv !== undefined && !DADO_CURA.test(String(c.pv))) err(F, `${k}.pv`, 'dado dei PV recuperati (es. "1d6")');
  if (c.sanguinamento !== undefined && !['sospende', 'arresta'].includes(c.sanguinamento)) err(F, `${k}.sanguinamento`, '"sospende" o "arresta"');
  if (c.sanguinamento === 'sospende' && !(isIntero(c.round) && c.round > 0)) err(F, `${k}.round`, 'la sospensione dura un numero di Round');
  if (c.ferita_stati !== undefined && !(isIntero(c.ferita_stati) && c.ferita_stati > 0)) err(F, `${k}.ferita_stati`, 'intero positivo');
  if (c.durate !== undefined && !(Array.isArray(c.durate) && c.durate.every((x) => isTesto(x?.stato) && isIntero(x.minuti) && x.minuti > 0 && isTesto(x.esito)))) err(F, `${k}.durate`, 'elenco di { stato, minuti, esito }');
  if (c.intervallo_ore !== undefined && !(isIntero(c.intervallo_ore) && c.intervallo_ore > 0)) err(F, `${k}.intervallo_ore`, 'intero positivo');
  if (c.procedure !== undefined && !(Array.isArray(c.procedure) && c.procedure.every((x) => isTesto(x?.nome) && isTesto(x.tempo) && isTesto(x.effetto)))) err(F, `${k}.procedure`, 'elenco di { nome, tempo, effetto }');
  if (c.degenza_giorni_per_stato !== undefined && !(isIntero(c.degenza_giorni_per_stato) && c.degenza_giorni_per_stato > 0)) err(F, `${k}.degenza_giorni_per_stato`, 'intero positivo');
  if (c.azp !== undefined && !(isIntero(c.azp) && c.azp > 0)) err(F, `${k}.azp`, 'intero positivo');
  if (c.prova !== undefined && c.prova !== false && !isTesto(c.prova)) err(F, `${k}.prova`, 'false (senza Prova) oppure la Prova');
  for (const b of ['senza_sanguinamento', 'tentativo_settimanale']) if (c[b] !== undefined && typeof c[b] !== 'boolean') err(F, `${k}.${b}`, 'true o false');
}

// ---------------------------------------------------------------------------
// Equipaggiamento iniziale (data/dotazioni.json, Giocatore §2.16, E&L A.5–A.5.29)

// Giocatore §5.21 e Equipaggiamento §7.1: Umanità, fasce e impianti; rif_sostituiti dell'indice
/**
 * Artefatti consumabili (Magia §27): la tabella per Grado (creazione = supporto + reagenti, vendita dalla formula del
 * §24.3, livelli della versione del §24.2 contigui da 1 a 18) e le schede del catalogo con un «consumabile»: Grado
 * coerente con il livello, Incantesimo e versione esistenti, PM sigillati della versione, prezzo, creazione e
 * reperibilità del Grado.
 *
 * Lotto 195 (A.261): fino alla Magia 1.11 il §27.2 diceva «Vendita = Creazione × 2» e il controllo cercava quel
 * doppio. La 1.17 usa per i Consumabili la stessa formula di tutti gli altri Artefatti — creazione × 3 ×
 * coefficiente di potenza del Grado, ai 50 cr per eccesso — e il controllo la applica, prendendo i coefficienti da
 * `regole.json` → `prezzi_artefatti`: un prezzo della tabella che non torna è un errore dei dati, non un prezzo da
 * ricalcolare.
 */
function validaConsumabili(dati, err) {
  const F = 'equipaggiamento/artefatti';
  const R = dati.equipaggiamento.file.artefatti.consumabili;
  if (!isOggetto(R)) { err(F, 'consumabili', 'deve essere un oggetto'); return; }
  if (R.snt !== 0) err(F, 'consumabili.snt', 'i Consumabili hanno SnT 0 (Magia §27.1)');
  if (!isOggetto(R.supporto) || !isIntero(R.supporto.costo) || !isIntero(R.supporto.ore)) err(F, 'consumabili.supporto', 'serve { nome, costo, costruzione, ore }');
  if (!isIntero(R.pm_lavoro_per_grado)) err(F, 'consumabili', 'serve pm_lavoro_per_grado intero');
  if (R.vendita_moltiplicatore !== undefined) err(F, 'consumabili.vendita_moltiplicatore', 'campo sostituito dalla formula del §24.3 (A.261): il prezzo è creazione × 3 × coefficiente di potenza del Grado');
  // A.261: la vendita dei Consumabili segue la formula generale, con i coefficienti di regole.json
  const PR = dati.regole?.prezzi_artefatti;
  const potenzaDiGrado = dati.equipaggiamento?.file?.artefatti?.sintonizzazione?.gradi ?? null;
  const vendita = (grado, creazione) => {
    const coef = PR?.coefficienti?.[potenzaDiGrado?.[grado]];
    if (!isIntero(creazione) || !Number.isFinite(coef) || !isIntero(PR?.moltiplicatore)) return null;
    const passo = isIntero(PR?.arrotondamento?.ai_cr) ? PR.arrotondamento.ai_cr : 50;
    return Math.ceil((creazione * PR.moltiplicatore * coef) / passo) * passo;
  };
  if (!isOggetto(R.magistrale) || !Array.isArray(R.magistrale.dimezza) || R.magistrale.dimezza.some((x) => !['pm_lavoro', 'reagenti'].includes(x))) err(F, 'consumabili.magistrale.dimezza', 'elenco fra pm_lavoro e reagenti');
  const romani = ['I', 'II', 'III', 'IV', 'V', 'VI'];
  const gradi = Array.isArray(R.gradi) ? R.gradi : [];
  if (gradi.length !== 6) err(F, 'consumabili.gradi', 'sei righe, Gradi I–VI (Magia §27.2)');
  let atteso = 1;
  gradi.forEach((g, i) => {
    const k = `consumabili.gradi[${i}]`;
    if (g?.grado !== romani[i]) err(F, `${k}.grado`, `atteso "${romani[i]}"`);
    if (!Array.isArray(g?.livelli) || g.livelli.length !== 2 || g.livelli[0] !== atteso || !(g.livelli[1] >= g.livelli[0])) err(F, `${k}.livelli`, `[da, a] con da = ${atteso} (livelli della versione contigui, Magia §24.2)`);
    else atteso = g.livelli[1] + 1;
    if (isIntero(R.supporto?.costo) && g?.creazione !== R.supporto.costo + g?.reagenti) err(F, `${k}.creazione`, `deve valere supporto + reagenti = ${R.supporto.costo + g?.reagenti} (§27.2), trovato ${g?.creazione}`);
    const vAttesa = vendita(g?.grado, g?.creazione);
    if (vAttesa === null) err(F, `${k}.vendita`, 'non posso controllarla: servono prezzi_artefatti (coefficienti, moltiplicatore) e sintonizzazione.gradi');
    else if (g?.vendita !== vAttesa) err(F, `${k}.vendita`, `dalla formula del §24.3: creazione ${g?.creazione} × ${PR?.moltiplicatore} × coefficiente di ${potenzaDiGrado?.[g?.grado]} = ${vAttesa} cr (§27.2), trovato ${g?.vendita}`);
    if (!['MR', 'LE'].includes(g?.reperibilita)) err(F, `${k}.reperibilita`, 'MR o LE (§27.2)');
  });
  if (gradi.length && atteso !== 19) err(F, 'consumabili.gradi', 'i livelli devono arrivare a 18');
  // «Crea consumabile» (§27.2 con il §24): supporti, tre fasi con le tabelle per Grado e la scala della complessità
  const C = R.creazione;
  if (C !== undefined) {
    const complessita = Array.isArray(C?.costruzione?.complessita) ? C.costruzione.complessita : [];
    if (!complessita.length || complessita.some((k) => !isTesto(k?.nome) || !isIntero(k?.va) || !isIntero(k?.ore) || k.ore < 1)) err(F, 'consumabili.creazione.costruzione.complessita', 'serve [{ nome, va, ore }] (§24.4)');
    const supporti = Array.isArray(R.supporti) ? R.supporti : [];
    const perg = supporti.find((x) => x?.id === 'pergamena');
    if (!perg) err(F, 'consumabili.supporti', 'manca la pergamena standard');
    else if (perg.costo !== R.supporto?.costo || perg.complessita !== R.supporto?.costruzione) err(F, 'consumabili.supporti', 'la pergamena deve avere costo e costruzione di consumabili.supporto (§27.2)');
    supporti.forEach((x, i) => { if (x?.complessita !== null && x?.complessita !== undefined && !complessita.some((k) => k.nome === x.complessita)) err(F, `consumabili.supporti[${i}].complessita`, `"${x.complessita}" non è nella scala del §24.4`); });
    for (const fase of ['progetto', 'infusione']) {
      const g = C?.[fase]?.gradi;
      if (!Array.isArray(g) || g.length !== 6 || g.some((x, i) => x?.grado !== romani[i] || !isIntero(x?.va) || !(x?.ore > 0) || (fase === 'progetto' && !isIntero(x?.risorse)))) err(F, `consumabili.creazione.${fase}.gradi`, `sei righe I–VI con va e ore${fase === 'progetto' ? ' e risorse' : ''} (§24.3, §24.5)`);
      if (!isTesto(C?.[fase]?.abilita) || !(dati.abilita?.abilita ?? []).some((a) => a.nome === C[fase].abilita)) err(F, `consumabili.creazione.${fase}.abilita`, 'Abilità esistente');
    }
    for (const fase of ['progetto', 'costruzione']) {
      const t = C?.[fase]?.ritentare;
      if (!isOggetto(t?.fallimento) || !isOggetto(t?.maldestro)) err(F, `consumabili.creazione.${fase}.ritentare`, 'servono fallimento e maldestro (§24.3, §24.4)');
    }
    const es = C?.infusione?.esiti;
    if (!isOggetto(es) || ['fallimento', 'maldestro', 'interrotta'].some((k) => !isOggetto(es[k]) || typeof es[k].pm !== 'boolean' || typeof es[k].reagenti !== 'boolean')) err(F, 'consumabili.creazione.infusione.esiti', 'fallimento, maldestro e interrotta con pm e reagenti (§24.5)');
  }
  const incantesimi = dati.incantesimi?.incantesimi ?? [];
  const colori = Object.keys(dati.regole?.chroma?.colori ?? {});
  const livello = (v) => parseInt(String(v?.Livello ?? v?.['Livello e PM'] ?? '').replace(/[^\d]/g, ''), 10);
  (dati.equipaggiamento.file.artefatti.oggetti ?? []).forEach((o, i) => {
    const c = o?.artefatto?.consumabile;
    if (c === undefined) return;
    const k = `oggetti[${i}] (${o.id}).artefatto.consumabile`;
    const g = gradi.find((x) => x.grado === c?.grado);
    if (!g) { err(F, `${k}.grado`, `"${c?.grado}" non è un Grado della tabella`); return; }
    if (!isIntero(c.livello) || c.livello < g.livelli[0] || c.livello > g.livelli[1]) err(F, `${k}.livello`, `il livello ${c.livello} non è del Grado ${g.grado} (Magia §24.2)`);
    const inc = incantesimi.find((x) => x.nome === c.incantesimo);
    const v = inc?.versioni?.find((x) => livello(x) === c.livello);
    if (!inc) err(F, `${k}.incantesimo`, `Incantesimo "${c.incantesimo}" inesistente in incantesimi.json`);
    else if (!v) err(F, `${k}.livello`, `${c.incantesimo} non ha la versione di livello ${c.livello}`);
    else if (v.PM !== undefined && v.PM !== null && Number(v.PM) !== c.pm_sigillati) err(F, `${k}.pm_sigillati`, `la versione ha ${v.PM} PM, trovato ${c.pm_sigillati}`);
    if (!isIntero(c.pm_sigillati) || c.pm_sigillati < 1) err(F, `${k}.pm_sigillati`, 'intero ≥ 1');
    if (colori.length && !colori.includes(c.energia)) err(F, `${k}.energia`, `"${c.energia}" non è un colore del Chroma`);
    const a = c.attivazione;
    const modi = isOggetto(a) ? ['azp', 'minuti', 'ore'].filter((x) => a[x] !== undefined) : [];
    if (modi.length !== 1 || !isIntero(a[modi[0]]) || a[modi[0]] < 1 || !isTesto(a.testo)) err(F, `${k}.attivazione`, 'serve { testo } con uno solo fra azp, minuti, ore (intero ≥ 1)');
    if (!isTesto(c.effetto)) err(F, `${k}.effetto`, 'testo dell’effetto mancante');
    if (o.costo !== g.vendita) err(F, `oggetti[${i}] (${o.id}).costo`, `prezzo di vendita del Grado ${g.grado}: ${g.vendita} (§27.2), trovato ${o.costo}`);
    if (o.creazione_cr !== g.creazione) err(F, `oggetti[${i}] (${o.id}).creazione_cr`, `creazione del Grado ${g.grado}: ${g.creazione} (§27.2), trovato ${o.creazione_cr}`);
    if (o.reperibilita !== g.reperibilita) err(F, `oggetti[${i}] (${o.id}).reperibilita`, `reperibilità del Grado ${g.grado}: ${g.reperibilita} (§27.2)`);
  });
}

function validaUmanita(dati, err) {
  const FR = 'regole';
  const conImpianti = Object.values(dati.equipaggiamento.file).some((f) => (f?.oggetti ?? []).some((o) => o?.tipo === 'impianto'));
  const U = dati.regole?.umanita;
  if (!isOggetto(U)) {
    if (conImpianti) err(FR, 'umanita', 'regole dell’Umanità mancanti (Giocatore §5.21): servono agli impianti');
  } else {
    if (!(isIntero(U.minimo) && isIntero(U.massimo) && U.minimo < U.massimo)) err(FR, 'umanita.minimo', 'minimo e massimo interi, minimo < massimo');
    if (!(isIntero(U.iniziale) && U.iniziale >= U.minimo && U.iniziale <= U.massimo)) err(FR, 'umanita.iniziale', 'intero fra minimo e massimo');
    if (!isIntero(U.pm_minimo) || !isIntero(U.sintonizzazione_minimo)) err(FR, 'umanita.pm_minimo', 'pm_minimo e sintonizzazione_minimo interi');
    const fasce = Array.isArray(U.fasce) ? U.fasce : [];
    if (!fasce.length) err(FR, 'umanita.fasce', 'elenco delle fasce del §5.21 mancante');
    const coperti = new Map();
    fasce.forEach((f, i) => {
      const k = `umanita.fasce[${i}]`;
      if (!(isOggetto(f) && isIntero(f.min) && isIntero(f.max) && f.min <= f.max && isTesto(f.condizione))) return err(FR, k, 'serve { min ≤ max, condizione }');
      for (const c of ['pm_massimi', 'ps_magia_corruzione', 'sintonizzazione']) if (!(isIntero(f[c]) && f[c] <= 0)) err(FR, `${k}.${c}`, 'modificatore intero ≤ 0');
      for (let v = f.min; v <= f.max; v++) {
        if (coperti.has(v)) err(FR, k, `UMN ${v} è già nella fascia ${coperti.get(v)}`);
        coperti.set(v, i);
      }
    });
    if (fasce.length && isIntero(U.minimo) && isIntero(U.massimo)) {
      const mancanti = [];
      for (let v = U.minimo; v <= U.massimo; v++) if (!coperti.has(v)) mancanti.push(v);
      if (mancanti.length) err(FR, 'umanita.fasce', `valori di UMN senza fascia: ${mancanti.join(', ')}`);
    }
  }
  const I = dati.regole?.impianti;
  if (conImpianti && !isOggetto(I)) err(FR, 'impianti', 'regole degli impianti mancanti (Equipaggiamento §7.1)');
  else if (isOggetto(I)) {
    if (I.stato_installato !== 'installato') err(FR, 'impianti.stato_installato', '"installato" atteso');
    const c = I.chip;
    if (!(isOggetto(c) && isIntero(c.attivi_massimo) && c.attivi_massimo >= 1 && INNESTI.includes(c.innesto))) err(FR, 'impianti.chip', `serve { attivi_massimo ≥ 1, innesto fra ${INNESTI.join(', ')} }`);
  }
  // rif sostituiti: la voce nuova deve esistere, la vecchia non più
  const FI = 'equipaggiamento/index';
  validaCatalogoArmi(dati, err, FI);
  const sost = dati.equipaggiamento.indice?.rif_sostituiti;
  if (sost === undefined) return;
  if (!isOggetto(sost)) return err(FI, 'rif_sostituiti', 'oggetto { "file:id vecchio": { rif, stati? } } atteso');
  const trova = (r) => {
    const [f, id] = String(r).split(':');
    return (dati.equipaggiamento.file[f]?.oggetti ?? []).find((o) => o.id === id);
  };
  for (const [vecchio, v] of Object.entries(sost)) {
    const k = `rif_sostituiti["${vecchio}"]`;
    if (trova(vecchio)) err(FI, k, `"${vecchio}" è ancora nel catalogo`);
    const nuovo = isOggetto(v) ? trova(v.rif) : null;
    if (!nuovo) { err(FI, `${k}.rif`, `"${v?.rif}" non è nel catalogo`); continue; }
    for (const [da, a] of Object.entries(v.stati ?? {})) {
      if (!(STATI[nuovo.tipo] ?? []).includes(a)) err(FI, `${k}.stati.${da}`, `"${a}" non è uno stato del tipo "${nuovo.tipo}"`);
    }
  }
}

/**
 * Lotto 206: **il conto del catalogo delle armi si dichiara e deve tornare coi file.**
 *
 * È la difesa che il Bestiario ci ha insegnato a mettere (lotto 203: `342 = 310 + 32`; 204: i campi letti ed
 * ereditati): un invariante che gira su zero voci resta verde e non prova niente, e ci ha ingannato tre volte.
 * Qui il numero dichiarato in `index.json` → `catalogo_armi` si ricalcola dai file e, se non torna, è un errore
 * con scritto che cosa non torna.
 */
function validaCatalogoArmi(dati, err, F) {
  const C = dati.equipaggiamento.indice?.catalogo_armi;
  if (C === undefined) return;
  if (!isOggetto(C)) return err(F, 'catalogo_armi', 'il conto delle voci d’arma, dichiarato (lotto 206)');
  if (!isTesto(C.edizione)) err(F, 'catalogo_armi.edizione', 'l’edizione del manuale da cui vengono le voci');
  for (const k of ['voci', 'dalla_edizione', 'miste', 'non_nel_manuale']) {
    if (!isIntero(C[k]) || C[k] < 0) err(F, `catalogo_armi.${k}`, 'intero non negativo');
  }
  if (!Array.isArray(C.file) || !C.file.length) err(F, 'catalogo_armi.file', 'i file del catalogo che contengono armi');
  else {
    // il conto deve tornare **coi file veri**, non con sé stesso
    const vere = C.file.reduce((n, f) => n + (dati.equipaggiamento.file?.[String(f).replace(/\.json$/, '')]?.oggetti ?? []).length, 0);
    if (isIntero(C.voci) && vere !== C.voci) err(F, 'catalogo_armi.voci', `dichiarate ${C.voci} voci, nei file ne risultano ${vere}`);
  }
  if (['voci', 'dalla_edizione', 'miste', 'non_nel_manuale'].every((k) => isIntero(C[k]))) {
    const somma = C.dalla_edizione + C.miste + C.non_nel_manuale;
    if (somma !== C.voci) {
      err(F, 'catalogo_armi.voci', `il conto non torna: ${C.dalla_edizione} dall’edizione + ${C.miste} miste + ${C.non_nel_manuale} non nel manuale = ${somma}, ma le voci dichiarate sono ${C.voci}`);
    }
  }
  const CA = C.campi;
  if (!isOggetto(CA)) return err(F, 'catalogo_armi.campi', 'quanti campi vengono dall’edizione corrente e quanti sono ereditati');
  for (const k of ['letti', 'ereditati', 'senza_provenienza']) {
    if (!isIntero(CA[k]) || CA[k] < 0) err(F, `catalogo_armi.campi.${k}`, 'intero non negativo');
  }
  if (!isOggetto(CA.per_campo)) err(F, 'catalogo_armi.campi.per_campo', 'quali campi sono rimasti indietro, e quanti per ciascuno');
  else {
    const somma = Object.values(CA.per_campo).reduce((a, b) => a + (isIntero(b) ? b : 0), 0);
    if (isIntero(CA.ereditati) && somma !== CA.ereditati) {
      err(F, 'catalogo_armi.campi.ereditati', `il conto per campo non torna: la somma di per_campo è ${somma}, ma i campi ereditati dichiarati sono ${CA.ereditati}`);
    }
    for (const [k, n] of Object.entries(CA.per_campo)) if (!isIntero(n) || n <= 0) err(F, `catalogo_armi.campi.per_campo.${k}`, 'intero positivo');
    // **un numero senza il perché non si può ricontrollare**: ogni campo rimasto indietro ha il suo motivo scritto
    for (const k of Object.keys(CA.per_campo)) {
      if (!isTesto(C.motivi?.[k])) err(F, `catalogo_armi.motivi.${k}`, `${CA.per_campo[k]} voci tengono il campo «${k}» di un’edizione precedente: il motivo va scritto`);
    }
  }
}

/**
 * Lotto 211: **il conto delle schede d'incantesimo si dichiara e deve tornare coi dati** (come `342 = 310 + 32`, `493`, `218`).
 *
 * Per ogni scheda, ogni campo letto dal manuale porta la sua edizione (`_edizione.campi`): quelli all'edizione corrente
 * sono il conto «letti», gli altri sono «indietro» e **ognuno ha il suo motivo scritto** (`corpus.motivi_indietro`).
 * Un conto che gira su zero schede resta verde e non prova niente: qui le schede devono essere 90 e il numero deve
 * tornare coi file, non con sé stesso.
 */
function validaCorpusIncantesimi(dati, err) {
  const F = 'incantesimi';
  const inc = dati.incantesimi;
  const C = inc?.corpus;
  if (C === undefined) return;
  if (!isOggetto(C)) return err(F, 'corpus', 'il conto delle schede, dichiarato (lotto 211)');
  if (!isTesto(C.edizione)) err(F, 'corpus.edizione', 'l’edizione della Magia da cui vengono le schede');
  const schede = inc.incantesimi ?? [];
  if (C.schede !== schede.length) err(F, 'corpus.schede', `dichiarate ${C.schede} schede, nei dati ne risultano ${schede.length}`);
  if (schede.length !== 90) err(F, 'incantesimi', `il manuale ha 90 schede (tre macrofamiglie × tre specializzazioni × dieci), nei dati ce ne sono ${schede.length}`);
  const letti = Array.isArray(C.campi_letti) ? C.campi_letti : [];
  if (!letti.length) err(F, 'corpus.campi_letti', 'i campi che il lettore rilegge dal manuale: senza, il conto non prova niente');
  if (!isTesto(C.motivo_campi_nostri)) err(F, 'corpus.motivo_campi_nostri', 'perché id, pagina, livello base e meccanica non vengono dal lettore');
  let indietro = 0;
  const senzaMotivo = new Set();
  const motivi = new Map((C.motivi_indietro ?? []).map((m) => [m.scheda, m]));
  for (const s of schede) {
    const campi = s._edizione?.campi;
    if (!isOggetto(campi)) { err(F, `${s.scheda}._edizione`, `la scheda ${s.scheda} ${s.nome} non dichiara da quale edizione viene ciascun campo`); continue; }
    for (const c of letti) {
      if (!isTesto(campi[c])) { err(F, `${s.scheda}._edizione.campi.${c}`, 'edizione del campo mancante'); continue; }
      if (campi[c] !== C.edizione) {
        indietro++;
        const m = motivi.get(s.scheda);
        if (!m || !Array.isArray(m.campi) || !m.campi.some((x) => (x.campo ?? x) === c) || !isTesto(m.campi.find((x) => (x.campo ?? x) === c)?.motivo)) senzaMotivo.add(`${s.scheda}.${c}`);
      }
    }
  }
  if (C.campi_indietro !== indietro) err(F, 'corpus.campi_indietro', `dichiarati ${C.campi_indietro} campi indietro, nei dati ne risultano ${indietro}`);
  for (const k of senzaMotivo) err(F, `corpus.motivi_indietro.${k}`, `il campo ${k} è di un’edizione precedente: il motivo va scritto, accanto alla scheda`);
  const conf = C.confronto_lotto_211;
  if (isOggetto(conf) && [conf.invariate, conf.cambiate, conf.nuove, conf.sparite].every(isIntero)) {
    const somma = conf.invariate + conf.cambiate;
    if (somma !== schede.length) err(F, 'corpus.confronto_lotto_211', `il conto non torna: ${conf.invariate} invariate + ${conf.cambiate} cambiate = ${somma}, ma le schede sono ${schede.length}`);
    if (Array.isArray(conf.aggiornate) && conf.aggiornate.length !== conf.cambiate) err(F, 'corpus.confronto_lotto_211.aggiornate', `elencate ${conf.aggiornate.length} schede aggiornate, dichiarate ${conf.cambiate} cambiate`);
  }
}

function validaDotazioni(dati, err) {
  const F = 'dotazioni';
  const d = dati.dotazioni;
  const cat = new Map();
  for (const [id, f] of Object.entries(dati.equipaggiamento?.file ?? {})) for (const o of f?.oggetti ?? []) cat.set(`${id}:${o.id}`, o);
  const registro = isOggetto(d.oggetti_dotazione) ? d.oggetti_dotazione : {};
  const sotto = isOggetto(d.sotto_scelte) ? d.sotto_scelte : {};
  const nomiAbilita = new Set((dati.abilita?.abilita ?? []).map((a) => a?.nome));
  if (!isOggetto(d.oggetti_dotazione)) err(F, 'oggetti_dotazione', 'registro degli oggetti non a catalogo mancante');
  for (const [id, o] of Object.entries(registro)) {
    const K = `oggetti_dotazione.${id}`;
    if (!isTesto(o?.nome)) err(F, `${K}.nome`, 'nome mancante');
    if (o?.sostituisce !== undefined && !(o.sostituisce in registro)) err(F, `${K}.sostituisce`, `"${o.sostituisce}" non è un oggetto di dotazione`);
    if (o?.sotto !== undefined && !isOggetto(sotto[o.sotto])) err(F, `${K}.sotto`, `"${o.sotto}" non è in sotto_scelte`);
    if (o?.effetti !== undefined) validaEffettiOggetto(o.effetti, F, K, nomiAbilita, err, ctxEffetti(dati));
    // scheda di catalogo collegata (Equipaggiamento 0.3): deve esistere; peso ed effetti vengono da lì
    if (o?.rif !== undefined && !cat.has(o.rif)) err(F, `${K}.rif`, `"${o.rif}" non esiste nel catalogo (data/equipaggiamento/)`);
    // A.65: una scheda per ogni valore della sotto-scelta (corredo agricolo, strumento musicale)
    if (o?.rif_per_sotto !== undefined) {
      const valori = sotto[o.sotto]?.valori ?? [];
      if (!isOggetto(o.rif_per_sotto) || o.rif !== undefined) err(F, `${K}.rif_per_sotto`, 'oggetto { valore della sotto-scelta: rif }, senza «rif»');
      else for (const [v, r] of Object.entries(o.rif_per_sotto)) {
        if (!valori.includes(v)) err(F, `${K}.rif_per_sotto.${v}`, `"${v}" non è un valore di sotto_scelte.${o.sotto}`);
        if (!cat.has(r)) err(F, `${K}.rif_per_sotto.${v}`, `"${r}" non esiste nel catalogo`);
      }
    }
    if (o?.rif !== undefined && (o.effetti !== undefined || o.peso !== undefined)) err(F, K, 'con «rif» peso ed effetti vengono dalla scheda di catalogo: niente «peso» o «effetti» qui');
    for (const k of ['peso', 'costo']) if (o?.[k] !== undefined && !(typeof o[k] === 'number' && o[k] >= 0)) err(F, `${K}.${k}`, 'numero ≥ 0 atteso (senza il campo: «da definire»)');
  }
  for (const [i, rif] of (d.corporativi?.commerciali ?? []).entries()) if (!cat.has(rif)) err(F, `corporativi.commerciali[${i}]`, `"${rif}" non esiste nel catalogo`);
  // un oggetto: { rif } del catalogo oppure { dotazione } del registro
  const controllaOggetto = (x, K) => {
    if (!isOggetto(x)) return err(F, K, 'oggetto atteso');
    if (x.quantita !== undefined && (!isIntero(x.quantita) || x.quantita < 1)) err(F, `${K}.quantita`, 'intero ≥ 1 atteso');
    if (x.rif !== undefined) {
      if (!cat.has(x.rif)) err(F, `${K}.rif`, `"${x.rif}" non esiste nel catalogo (data/equipaggiamento/)`);
    } else if (!(x.dotazione in registro)) err(F, `${K}.dotazione`, `"${x.dotazione}" non è in oggetti_dotazione`);
  };
  if (!Array.isArray(d.comune?.oggetti) || !d.comune.oggetti.length) err(F, 'comune.oggetti', 'dotazione comune mancante (§2.16.1)');
  else d.comune.oggetti.forEach((x, i) => controllaOggetto(x, `comune.oggetti[${i}]`));

  const classi = isOggetto(d.classi) ? d.classi : {};
  for (const c of dati.classi?.classi ?? []) {
    if (isTesto(c?.nome) && !isOggetto(classi[c.nome])) err(F, `classi.${c.nome}`, `la Classe ${c.nome} non ha una dotazione iniziale (§2.16)`);
  }
  const nomiClassi = new Set((dati.classi?.classi ?? []).map((c) => c?.nome));
  for (const [nome, c] of Object.entries(classi)) {
    const K = `classi.${nome}`;
    if (!nomiClassi.has(nome)) err(F, K, `"${nome}" non è una Classe di classi.json`);
    if (!Array.isArray(c?.gruppi) || !c.gruppi.length) { err(F, `${K}.gruppi`, 'nessun gruppo di scelta'); continue; }
    const ids = new Set();
    c.gruppi.forEach((g, i) => {
      const KG = `${K}.gruppi[${i}]`;
      if (!isTesto(g?.id) || ids.has(g.id)) err(F, `${KG}.id`, 'id mancante o ripetuto');
      ids.add(g?.id);
      if (!isTesto(g?.testo)) err(F, `${KG}.testo`, 'testo del manuale mancante');
      if (!Array.isArray(g?.opzioni) || !g.opzioni.length) return err(F, `${KG}.opzioni`, 'nessuna opzione');
      const idOp = new Set();
      g.opzioni.forEach((o, j) => {
        const KO = `${KG}.opzioni[${j}] (${o?.nome})`;
        if (!isTesto(o?.id) || idOp.has(o.id)) err(F, `${KO}.id`, 'id mancante o ripetuto nel gruppo');
        idOp.add(o?.id);
        if (!Array.isArray(o?.oggetti) || !o.oggetti.length) return err(F, `${KO}.oggetti`, 'nessun oggetto');
        o.oggetti.forEach((x, k) => controllaOggetto(x, `${KO}.oggetti[${k}]`));
        // §2.16: il requisito di FOR scritto nel manuale deve coincidere con il catalogo;
        // una discrepanza si accetta solo con un TODO(Davide) nell'opzione
        if (o.for_dichiarata !== undefined) {
          const r = cat.get(o.oggetti[0].rif)?.for_richiesta;
          const todo = Object.keys(o).some((k) => k.startsWith('TODO('));
          if (!isIntero(o.for_dichiarata)) err(F, `${KO}.for_dichiarata`, 'intero atteso');
          else if (r !== o.for_dichiarata && !todo) err(F, `${KO}.for_dichiarata`, `il §2.16 dichiara FOR ${o.for_dichiarata}, il catalogo FOR ${r ?? '—'}: correggere o aggiungere un "TODO(Davide)"`);
        }
        if (o.munizioni !== undefined) {
          const m = o.munizioni;
          if (!cat.has(m?.rif)) err(F, `${KO}.munizioni.rif`, `"${m?.rif}" non esiste nel catalogo`);
          else if (!cat.get(m.rif).munizione) err(F, `${KO}.munizioni.rif`, `"${m.rif}" non è una munizione`);
          if (!isIntero(m?.colpi) || m.colpi < 1) err(F, `${KO}.munizioni.colpi`, 'intero ≥ 1 atteso');
        }
        if (o.segue !== undefined) {
          const altro = c.gruppi.find((x) => x?.id === o.segue?.gruppo);
          if (!altro) err(F, `${KO}.segue.gruppo`, `nessun gruppo "${o.segue?.gruppo}" nella Classe`);
          else if (!altro.opzioni?.some((x) => x?.id === o.segue.opzione)) err(F, `${KO}.segue.opzione`, `nessuna opzione "${o.segue.opzione}" nel gruppo ${altro.id}`);
        }
      });
    });
  }
  // catalogo di ogni Corporazione: serve agli abbinamenti (§2.16.27) e agli acquisti (§2.16.29)
  const cataloghi = new Set([...cat.values()].map((o) => o.catalogo));
  for (const c of dati.corporazioni?.corporazioni ?? []) {
    const nome = d.cataloghi_corporazioni?.[c?.nome];
    if (!cataloghi.has(nome)) err(F, `cataloghi_corporazioni.${c?.nome}`, `manca il catalogo della Corporazione (trovato ${JSON.stringify(nome)}; cataloghi: ${[...cataloghi].join(', ')})`);
  }
  if (!isOggetto(d.corporativi?.abbinamenti)) err(F, 'corporativi.abbinamenti', 'oggetto { Corporazione: { rif commerciale: { rif } } } atteso (§2.16.27)');
  else {
    const nomiCorp = new Set((dati.corporazioni?.corporazioni ?? []).map((c) => c?.nome));
    for (const [corp, ab] of Object.entries(d.corporativi.abbinamenti)) {
      if (!nomiCorp.has(corp)) err(F, `corporativi.abbinamenti.${corp}`, `"${corp}" non è una Corporazione`);
      for (const [com, x] of Object.entries(ab ?? {})) {
        if (!cat.has(com)) err(F, `corporativi.abbinamenti.${corp}.${com}`, 'il profilo commerciale non esiste nel catalogo');
        if (!cat.has(x?.rif)) err(F, `corporativi.abbinamenti.${corp}.${com}.rif`, `"${x?.rif}" non esiste nel catalogo`);
        if (x?.munizioni !== undefined && !cat.has(x.munizioni)) err(F, `corporativi.abbinamenti.${corp}.${com}.munizioni`, `"${x.munizioni}" non esiste nel catalogo`);
      }
    }
  }
  const v = d.scambio?.valutazione_cessione;
  if (typeof v !== 'number' || v < 0 || v > 1) err(F, 'scambio.valutazione_cessione', 'frazione del prezzo fra 0 e 1 attesa (§2.16.29)');
  // A.35: l'eccedenza del valore ceduto («restituita» in crediti o «persa»)
  if (d.scambio?.eccedenza !== undefined && !['restituita', 'persa'].includes(d.scambio.eccedenza)) err(F, 'scambio.eccedenza', '«restituita» o «persa» atteso (A.35)');
}

// Effetti degli oggetti (docs/effetti-oggetti.md): catalogo e oggetti di dotazione. Tipi: va
// (Abilità), attacco, danno, iniziativa, salvezza, caratteristica, contromisura, ar_contro, ar, movimento
// (Q in più al Movimento: gambe potenziate, Equipaggiamento §7.5).
// Equipaggiamento §7.3, §7.10: innesti che altri oggetti richiedono (SIN, chip)
const INNESTI = ['interfaccia_neurale', 'processore'];
const AMBITI_EFFETTO = ['generale', 'situazionale', 'uso_specifico'];
const TIPI_EFFETTO = {
  // lotto 219: la Collana di papiro dà +1 alle PS Tempra, Volontà e Magia **sempre** (Equipaggiamento §10.14): per gli oggetti
  // la Salvezza può essere anche generale, purché dica quale Prova (controllo più sotto), non solo d'uso specifico
  va: null, attacco: null, danno: null, iniziativa: 'generale', salvezza: null,
  caratteristica: 'uso_specifico', contromisura: 'generale', ar_contro: 'generale', ar: null, movimento: 'generale',
};
// «senz_armi»: solo i pugni («Senz'armi» in «Attacca!»); «contatto_incantesimi»: Prove per colpire in corpo a
// corpo richieste dagli Incantesimi (Guanti da Combattimento Mistico, Armamenti §7.24)
// impianti attivabili (impianti.json → attivabile, src/impianti.js)
const ATTIVAZIONI_IMPIANTO = ['cariche', 'chip', 'promemoria'];
const ATTACCHI_EFFETTO = ['tutti', 'ravvicinati', 'distanza', 'senz_armi', 'contatto_incantesimi'];
// Talenti (docs/censimento-talenti.md): in più il tipo «parata», le Salvezze anche generali o
// situazionali (Scudo Spirituale), «resistenza», il danno per le armi Artefatto e la scelta del
// giocatore («{parametro}», «{annotazione}»)
const TIPI_EFFETTO_TALENTO = {
  ...TIPI_EFFETTO, attacco: 'generale', salvezza: null, parata: 'generale', danno: null, dado_danno: null, cura: null, massimizza: null,
  // riduzione della penalità al VA di uno Stato (Combattere alla Cieca, Sangue Freddo); riduzione della
  // penalità MOV di armatura e scudo (Assalto Armato)
  riduzione_stato: null, movimento_armatura: 'generale',
};
// Talenti di lancio (src/lancio.js): a quali Incantesimi valgono
const INCANTESIMI_EFFETTO = ['offensivi', 'area', 'cura', 'cura_ferite_contatto', 'danno_o_cura'];
function validaEffettiOggetto(effetti, F, K, nomiAbilita, err, ctx = {}) {
  const lista = ctx.chiave ?? `${K}.effetti`;
  if (!Array.isArray(effetti)) return err(F, lista, 'lista attesa');
  const TIPI = ctx.talento ? TIPI_EFFETTO_TALENTO : TIPI_EFFETTO;
  effetti.forEach((e, j) => {
    const KE = `${lista}[${j}]`;
    if (!isOggetto(e)) return err(F, KE, 'oggetto atteso');
    const tipo = e.tipo ?? 'va';
    if (!(tipo in TIPI)) err(F, `${KE}.tipo`, `uno fra ${Object.keys(TIPI).join(', ')}`);
    if (tipo === 'va' && !nomiAbilita.has(e.abilita)) err(F, `${KE}.abilita`, `"${e.abilita}" non è un'Abilità di abilita.json`);
    if (tipo !== 'va' && e.abilita !== undefined) err(F, `${KE}.abilita`, 'solo per il tipo "va"');
    if (TIPI[tipo] && e.ambito !== TIPI[tipo]) err(F, `${KE}.ambito`, `il tipo "${tipo}" ha ambito "${TIPI[tipo]}"`);
    if ((tipo === 'attacco' || tipo === 'danno') && e.incantesimi === undefined && !ATTACCHI_EFFETTO.includes(e.attacchi)) err(F, `${KE}.attacchi`, `uno fra ${ATTACCHI_EFFETTO.join(', ')}`);
    // il danno e l'attacco degli oggetti: generali, o situazionali con la casella in «Attacca!» (Braccio potenziato, §7.5)
    if ((tipo === 'danno' || tipo === 'attacco') && e.incantesimi === undefined && e.ambito === 'uso_specifico') err(F, `${KE}.ambito`, 'danno e attacco: generale o situazionale (casella in «Attacca!»)');
    if (ctx.talento && tipo === 'danno' && e.incantesimi === undefined && e.ambito !== 'generale') err(F, `${KE}.ambito`, 'il danno dei Talenti è generale');
    // lotto 220: la natura del danno che cambia quando la casella è accesa (Quadrelli lunari: il danno dell'arma diventa Magico)
    if (e.natura_danno !== undefined && !(tipo === 'attacco' && e.ambito === 'situazionale' && ['Naturale', 'Magico', 'Etereo'].includes(e.natura_danno))) err(F, `${KE}.natura_danno`, 'Naturale, Magico o Etereo, per un attacco situazionale (casella in «Attacca!»)');
    if (e.se !== undefined && !(['situazionale', 'uso_specifico'].includes(e.ambito) && isTesto(e.se) && e.se.length <= 40)) err(F, `${KE}.se`, 'forma breve della condizione (al più 40 caratteri), per gli effetti situazionali o d’uso specifico');
    // effetto legato a una Manovra ravvicinata dell'arma stessa (Martello Spaccateste, «Stordire +1», Armamenti §7.1.9)
    if (e.manovra !== undefined && !(tipo === 'attacco' && e.ambito === 'situazionale' && (ctx.manovre ?? new Set()).has(e.manovra))) err(F, `${KE}.manovra`, 'id di una Manovra di regole.json → attacco_ravvicinato.manovre, per un attacco situazionale');
    // effetto che vale solo con un innesto installato (SIN dei dispositivi con l'Interfaccia neurale, Equipaggiamento §7.3)
    if (e.richiede_innesto !== undefined && !INNESTI.includes(e.richiede_innesto)) err(F, `${KE}.richiede_innesto`, `innesto sconosciuto (ammessi: ${INNESTI.join(', ')})`);
    // effetti per «Lancia!»: incantesimi, valore per Grado di una Classe, nota del manuale
    if (['dado_danno', 'cura', 'massimizza'].includes(tipo) && e.incantesimi === undefined) err(F, `${KE}.incantesimi`, 'a quali Incantesimi vale: ' + INCANTESIMI_EFFETTO.join(', '));
    if (e.incantesimi !== undefined && !(ctx.talento && INCANTESIMI_EFFETTO.includes(e.incantesimi))) err(F, `${KE}.incantesimi`, `uno fra ${INCANTESIMI_EFFETTO.join(', ')} (solo Talenti)`);
    if (e.incantesimi !== undefined && e.ambito === 'generale') err(F, `${KE}.ambito`, 'gli effetti di lancio sono uso_specifico (sempre) o situazionale (interruttore in «Lancia!»)');
    if (e.valore_per_grado !== undefined) {
      const ok = isOggetto(e.valore_per_grado) && Object.keys(e.valore_per_grado).length && Object.entries(e.valore_per_grado).every(([k, x]) => /^[1-6]$/.test(k) && isIntero(x) && x !== 0);
      if (!ok) err(F, `${KE}.valore_per_grado`, 'oggetto { Grado minimo (1–6): valore intero }');
      if (!(ctx.classi ?? new Set()).has(e.grado_di)) err(F, `${KE}.grado_di`, `"${e.grado_di}" non è una Classe`);
    }
    if (e.nota !== undefined && !isTesto(e.nota)) err(F, `${KE}.nota`, 'frase del manuale attesa');
    if (tipo === 'salvezza' && e.salvezza !== null && !(ctx.salvezze ?? new Set()).has(e.salvezza)) err(F, `${KE}.salvezza`, 'id di una Prova Salvezza, oppure null («la PS già prevista»)');
    if (tipo === 'salvezza' && e.ambito !== 'uso_specifico' && e.salvezza === null) err(F, `${KE}.salvezza`, 'una Salvezza generale o situazionale deve dire quale Prova Salvezza');
    if (e.resistenza !== undefined && !(ctx.talento && tipo === 'salvezza' && e.resistenza === true)) err(F, `${KE}.resistenza`, 'solo true, per le Resistenze specifiche dei Talenti (tipo "salvezza")');
    if (e.armi !== undefined && !(ctx.talento && tipo === 'danno' && e.armi === 'artefatto')) err(F, `${KE}.armi`, 'solo "artefatto", per il danno dei Talenti');
    if (tipo === 'riduzione_stato' && !(ctx.stati ?? new Set()).has(e.stato)) err(F, `${KE}.stato`, `"${e.stato}" non è uno Stato di regole.json → stati.elenco`);
    if (tipo === 'riduzione_stato' && e.prove !== undefined && !(ctx.gruppiProve ?? new Set()).has(e.prove)) err(F, `${KE}.prove`, `"${e.prove}" non è un gruppo di regole.json → categorie_prove`);
    if (tipo === 'riduzione_stato' && e.ambito === 'uso_specifico') err(F, `${KE}.ambito`, 'la riduzione di uno Stato è generale o situazionale');
    if (['riduzione_stato', 'movimento_armatura'].includes(tipo) && !(e.valore > 0)) err(F, `${KE}.valore`, 'la riduzione è un intero positivo');
    if (tipo === 'parata' && (e.con !== 'scudo' || !['distanza', 'ravvicinata'].includes(e.contro))) err(F, KE, 'parata: con "scudo", contro "distanza" o "ravvicinata"');
    const sigla = (c) => (ctx.sigle ?? new Set()).has(c) || (ctx.talento && c === '{parametro}');
    if (tipo === 'caratteristica' && (!Array.isArray(e.caratteristiche) || !e.caratteristiche.length || e.caratteristiche.some((c) => !sigla(c)))) err(F, `${KE}.caratteristiche`, 'sigle di Caratteristiche attese');
    if (tipo === 'contromisura' && (!isTesto(e.effetto) || !(e.valore > 0))) err(F, KE, 'contromisura: effetto aggiuntivo (§5.24) e soglia positiva');
    if (tipo === 'ar_contro' && !isTesto(e.contro)) err(F, `${KE}.contro`, 'tipo di danno mancante');
    if (tipo === 'ar' && e.ambito === 'uso_specifico') err(F, `${KE}.ambito`, 'l’AR è generale o situazionale');
    if (tipo === 'ar' && e.magica !== undefined && !(isIntero(e.magica) && e.magica >= 0 && e.magica <= Math.abs(e.valore))) err(F, `${KE}.magica`, 'componente magica: intero fra 0 e il valore');
    if (tipo !== 'ar' && e.magica !== undefined) err(F, `${KE}.magica`, 'solo per il tipo "ar"');
    if (e.beneficio !== undefined && !isTesto(e.beneficio)) err(F, `${KE}.beneficio`, 'chiave di testo attesa');
    if (e.proprieta !== undefined && !isTesto(e.proprieta)) err(F, `${KE}.proprieta`, 'nome della proprietà atteso');
    if (!isIntero(e.valore) || e.valore === 0) err(F, `${KE}.valore`, 'intero diverso da 0 atteso');
    if (!AMBITI_EFFETTO.includes(e.ambito)) err(F, `${KE}.ambito`, `uno fra ${AMBITI_EFFETTO.join(', ')}`);
    if (e.ambito === 'uso_specifico' && !isTesto(e.uso)) err(F, `${KE}.uso`, 'l’uso specifico ha bisogno di un’etichetta breve (es. "tracce")');
    if (e.ambito !== 'uso_specifico' && e.uso !== undefined) err(F, `${KE}.uso`, 'solo per ambito "uso_specifico"');
    if (!isTesto(e.condizione)) err(F, `${KE}.condizione`, 'frase del manuale mancante (tools/verifica_frasi.mjs)');
  });
}

const ctxEffetti = (dati) => ({
  classi: new Set((dati.classi?.classi ?? []).map((c) => c.nome)),
  salvezze: new Set((dati.caratteristiche?.salvezze ?? []).map((s) => s.id)),
  sigle: new Set((dati.caratteristiche?.caratteristiche ?? []).map((c) => c.sigla)),
  stati: new Set((dati.regole?.stati?.elenco ?? []).map((s) => s.id)),
  gruppiProve: new Set(Object.keys(dati.regole?.categorie_prove ?? {}).filter((k) => !k.startsWith('_'))),
  manovre: new Set(Object.keys(dati.regole?.attacco_ravvicinato?.manovre ?? {})),
});

// Ricarica delle armi a distanza (munizioni.json → ricarica, src/ricarica.js; Armamenti §7.20.2)
function validaRicarica(dati, err) {
  const F = 'equipaggiamento/munizioni';
  const r = dati.equipaggiamento.file.munizioni.ricarica;
  if (!isOggetto(r)) return err(F, 'ricarica', 'oggetto atteso');
  const tutti = Object.entries(dati.equipaggiamento.file).flatMap(([id, f]) => (f.oggetti ?? []).map((o) => ({ ...o, rif: `${id}:${o.id}` })));
  const rif = new Set(tutti.map((o) => o.rif));
  const famiglie = new Set(tutti.map((o) => o.famiglia));
  const ins = r.inserimento_singolo ?? {};
  for (const f of ins.famiglie ?? []) if (!famiglie.has(f)) err(F, 'ricarica.inserimento_singolo.famiglie', `"${f}" non è una famiglia del catalogo`);
  for (const a of ins.armi ?? []) if (!rif.has(a)) err(F, 'ricarica.inserimento_singolo.armi', `"${a}" non esiste nel catalogo`);
  for (const a of ins.caricatore_amovibile ?? []) if (!rif.has(a)) err(F, 'ricarica.inserimento_singolo.caricatore_amovibile', `"${a}" non esiste nel catalogo`);
  if (ins.per_operazione !== undefined && !(isIntero(ins.per_operazione) && ins.per_operazione >= 1)) err(F, 'ricarica.inserimento_singolo.per_operazione', 'intero ≥ 1 atteso');
  // Talenti nuovi (25/10/2026): «talenti», gli id di Ricarica Migliorata (regime vecchio) e di Ricarica Esperta
  const idTal = new Set((dati.talenti_liberi?.talenti ?? []).map((t) => t.id));
  const tuttiTalenti = (x) => Array.isArray(x?.talenti) && x.talenti.length > 0 && x.talenti.every((id) => idTal.has(id));
  if (ins.migliorata !== undefined && !(isOggetto(ins.migliorata) && isIntero(ins.migliorata.per_operazione) && tuttiTalenti(ins.migliorata))) err(F, 'ricarica.inserimento_singolo.migliorata', 'serve { talenti: [id di talenti_liberi.json], per_operazione }');
  if (r.ricarica_rapida !== undefined && !tuttiTalenti(r.ricarica_rapida)) err(F, 'ricarica.ricarica_rapida.talenti', 'serve un elenco di id di talenti_liberi.json');
  // A.135: carichini rapidi (tipo → oggetto del catalogo con «carichino», famiglie e armi a inserimento)
  const CR = r.carichini;
  if (CR !== undefined) {
    if (!(isIntero(CR.colpi) && CR.colpi >= 1) || !(isIntero(CR.per_operazione) && CR.per_operazione >= 1)) err(F, 'ricarica.carichini', 'colpi e per_operazione interi ≥ 1');
    for (const [t, x] of Object.entries(CR.tipi ?? {})) {
      const o = tutti.find((y) => y.rif === x?.rif) ?? null;
      if (!o || o.carichino?.tipo !== t) err(F, `ricarica.carichini.tipi.${t}.rif`, `serve un oggetto del catalogo con carichino.tipo «${t}»`);
      for (const f of x?.famiglie ?? []) if (!famiglie.has(f)) err(F, `ricarica.carichini.tipi.${t}.famiglie`, `"${f}" non è una famiglia del catalogo`);
      for (const a of x?.armi ?? []) if (!rif.has(a)) err(F, `ricarica.carichini.tipi.${t}.armi`, `"${a}" non esiste nel catalogo`);
    }
  }
  for (const f of r.famiglie_celle ?? []) if (!famiglie.has(f)) err(F, 'ricarica.famiglie_celle', `"${f}" non è una famiglia del catalogo`);
  for (const [abilita, x] of Object.entries(r.caricatori_vuoti ?? {})) if (!rif.has(x)) err(F, `ricarica.caricatori_vuoti.${abilita}`, `"${x}" non esiste nel catalogo`);
}

// Attacco a distanza (regole.json → attacco_distanza, src/attacco.js; Giocatore §5.2, §5.8, §5.10, §5.11)
const EFFETTI_ATTACCO = ['modalita', 'mirato', 'impegnato', 'ravvicinato', 'bruciapelo', 'distanza', 'azioni_distanza', 'copertura_propria',
  'movimento_proprio', 'imbracciatura', 'promemoria', 'mira_selettiva', 'analisi_rapida', 'postura_assedio', 'silenzioso',
  'primo_attacco', 'mirato_dopo_armatura', 'preparazione', 'nascosto'];
// A.110: tempi per indossare e togliere le protezioni (regole.json → protezioni_rapide.tempi)
function validaProtezioniRapide(dati, err) {
  const F = 'regole';
  const T = dati.regole.protezioni_rapide?.tempi;
  if (!isOggetto(T)) return err(F, 'protezioni_rapide.tempi', 'oggetto atteso');
  const positivo = (v) => isIntero(v) && v >= 1;
  for (const k of ['scudo', 'elmetto', 'soprabiti_mantelli_tabardo', 'sottogiacca_ies']) {
    if (!positivo(T[k]?.indossare_azp) || !positivo(T[k]?.togliere_azp)) err(F, `protezioni_rapide.tempi.${k}`, 'servono indossare_azp e togliere_azp interi ≥ 1');
  }
  if (dati.regole.elmetti?.azioni_indossare !== undefined && T.elmetto?.indossare_azp !== dati.regole.elmetti.azioni_indossare) err(F, 'protezioni_rapide.tempi.elmetto.indossare_azp', `diverso da elmetti.azioni_indossare (${dati.regole.elmetti.azioni_indossare})`);
  for (const c of ['Leggera', 'Media', 'Pesante']) if (!positivo(T.armatura?.[c]?.indossare_min) || !positivo(T.armatura?.[c]?.togliere_min)) err(F, `protezioni_rapide.tempi.armatura.${c}`, 'servono indossare_min e togliere_min interi ≥ 1');
  for (const k of ['leggero', 'pesante']) if (!positivo(T.rinforzo_strutturale?.[k]?.montare_min) || !positivo(T.rinforzo_strutturale?.[k]?.smontare_min)) err(F, `protezioni_rapide.tempi.rinforzo_strutturale.${k}`, 'servono montare_min e smontare_min interi ≥ 1');
  const rif = new Set(Object.entries(dati.equipaggiamento?.file ?? {}).flatMap(([id, f]) => (f.oggetti ?? []).map((o) => `${id}:${o.id}`)));
  for (const r of T.sottogiacca_ies?.rif ?? []) if (rif.size && !rif.has(r)) err(F, 'protezioni_rapide.tempi.sottogiacca_ies.rif', `"${r}" non esiste nel catalogo`);
  if (!Array.isArray(T.procedura_scheda?.famiglie) || !Array.isArray(T.procedura_scheda?.categorie)) err(F, 'protezioni_rapide.tempi.procedura_scheda', 'servono «famiglie» e «categorie»');
}

function validaAttaccoDistanza(dati, err) {
  const F = 'regole';
  const a = dati.regole.attacco_distanza;
  if (!isOggetto(a)) return err(F, 'attacco_distanza', 'oggetto atteso');
  const sigle = Object.keys(dati.regole.modalita_di_fuoco ?? {}).filter((k) => !k.startsWith('_'));
  const crescenti = (lista, k) => (lista ?? []).every((x, i, l) => isIntero(x?.[k]) && (!i || x[k] > l[i - 1][k]));
  if (!crescenti(a.distanza?.fasce, 'fino_a')) err(F, 'attacco_distanza.distanza.fasce', 'fasce con «fino_a» crescente attese (§5.11)');
  if (!crescenti(a.distanza?.azioni, 'fino_a')) err(F, 'attacco_distanza.distanza.azioni', 'fasce con «fino_a» crescente attese (§5.11)');
  for (const k of Object.keys(a.modalita?.manovre_ammesse ?? {})) if (!sigle.includes(k)) err(F, `attacco_distanza.modalita.manovre_ammesse.${k}`, `"${k}" non è in modalita_di_fuoco`);
  for (const k of a.modalita?.ordine_inferiore ?? []) if (!sigle.includes(k)) err(F, 'attacco_distanza.modalita.ordine_inferiore', `"${k}" non è in modalita_di_fuoco`);
  for (const [id, m] of Object.entries(a.manovre ?? {})) {
    for (const x of m.incompatibili ?? []) if (!a.manovre[x]) err(F, `attacco_distanza.manovre.${id}.incompatibili`, `"${x}" non è una manovra`);
  }
  // A.136: Prova facoltativa di Atletica in Corsa e Scatto, un esito per riga con la penalità propria e per colpirlo
  const PA = a.movimento?.prova_atletica;
  if (PA !== undefined) {
    const K = 'attacco_distanza.movimento.prova_atletica';
    if (!(dati.abilita?.abilita ?? []).some((x) => x.nome === PA.abilita)) err(F, `${K}.abilita`, `"${PA.abilita}" non è un'Abilità`);
    const fasce = Array.isArray(PA.fasce) ? PA.fasce : [];
    if (!fasce.length || fasce.some((x) => a.movimento?.proprio?.[x] === undefined)) err(F, `${K}.fasce`, 'fasce di movimento di «proprio» attese (corsa, scatto)');
    for (const x of fasce) if (!isIntero(PA.modificatore?.[x])) err(F, `${K}.modificatore.${x}`, 'intero atteso');
    for (const e of ['magistrale', 'successo', 'fallimento', 'maldestro']) {
      const x = PA.esiti?.[e];
      if (!isOggetto(x) || typeof x.nome !== 'string') { err(F, `${K}.esiti.${e}`, 'serve { nome, proprio, bersaglio }'); continue; }
      for (const lato of ['proprio', 'bersaglio']) for (const f of fasce) {
        if (!isIntero(x[lato]?.[f]) || x[lato][f] > 0) err(F, `${K}.esiti.${e}.${lato}.${f}`, 'intero ≤ 0 atteso: le riduzioni si fermano a zero');
      }
    }
  }
  const rif = new Set(Object.entries(dati.equipaggiamento?.file ?? {}).flatMap(([id, f]) => (f.oggetti ?? []).map((o) => `${id}:${o.id}`)));
  for (const r of a.imbracciatura?.armi ?? []) if (!rif.has(r)) err(F, 'attacco_distanza.imbracciatura.armi', `"${r}" non esiste nel catalogo`);
  // effetti.valori dei Talenti (Liberi e di Classe): lo schema degli effetti degli oggetti (docs/censimento-talenti.md)
  const nomiAbilitaT = new Set((dati.abilita?.abilita ?? []).map((x) => x.nome));
  const talentiValori = [
    ...(dati.talenti_liberi?.talenti ?? []).map((t) => ({ t, F: 'talenti_liberi' })),
    ...(dati.classi?.classi ?? []).flatMap((c) => [...(c.talenti_fissi ?? []), ...(c.talenti_a_scelta ?? [])].map((t) => ({ t, F: 'classi', classe: c.nome }))),
  ].filter(({ t }) => t.effetti?.valori !== undefined);
  for (const { t, F: file, classe } of talentiValori) {
    const K = classe ? `${classe}.${t.nome}` : t.nome;
    validaEffettiOggetto(t.effetti.valori, file, K, nomiAbilitaT, err, { ...ctxEffetti(dati), talento: true, chiave: `${K}.effetti.valori` });
  }
  // effetti.attacco_distanza dei Talenti (Liberi e di Classe)
  const talenti = [
    ...(dati.talenti_liberi?.talenti ?? []).map((t) => [`talenti_liberi`, t.id, t]),
    ...(dati.classi?.classi ?? []).flatMap((c) => [...(c.talenti_fissi ?? []), ...(c.talenti_a_scelta ?? [])].map((t) => [`classi`, `${c.nome}: ${t.nome}`, t])),
  ];
  for (const [file, nome, t] of talenti) {
    const e = t.effetti?.attacco_distanza;
    if (e === undefined) continue;
    for (const k of Object.keys(e)) if (!EFFETTI_ATTACCO.includes(k)) err(file, `${nome}.effetti.attacco_distanza.${k}`, `effetto sconosciuto (ammessi: ${EFFETTI_ATTACCO.join(', ')})`);
    for (const s2 of Object.keys(e.modalita ?? {})) if (!sigle.includes(s2)) err(file, `${nome}.effetti.attacco_distanza.modalita.${s2}`, `"${s2}" non è in modalita_di_fuoco`);
  }
}

// Campi del lancio degli incantesimi (incantesimi.json → meccanica, tools/estrai_lancio.py) ed
// Attacco ravvicinato (regole.json → attacco_ravvicinato, src/attacco.js; Giocatore §1.6, §5.3–5.7, §5.12, §5.13)
const EFFETTI_RAVVICINATO = ['manovra', 'due_armi', 'mano_non_dominante', 'senz_armi', 'carica', 'imboscata', 'alleato_adiacente', 'ignaro',
  'primo_attacco', 'raffica_di_colpi', 'punto_debole', 'promemoria', 'dopo_attacco_senz_armi', 'controllo', 'padronanza_disciplina', 'combattimento_multiplo'];
const EFFETTI_MANOVRA = ['va', 'danno', 'riduzione', 'dopo_armatura', 'danno_normale'];
const PROMEMORIA_RAVVICINATO = ['sempre', 'senz_armi', 'immobilizzare', 'opportunita'];
const COMBINAZIONI_DUE_ARMI = ['ravvicinate', 'mista', 'leggere_distanza'];
function validaAttaccoRavvicinato(dati, err) {
  const F = 'regole';
  const a = dati.regole.attacco_ravvicinato;
  if (!isOggetto(a)) return err(F, 'attacco_ravvicinato', 'oggetto atteso');
  const manovre = isOggetto(a.manovre) ? a.manovre : {};
  if (!manovre.normale) err(F, 'attacco_ravvicinato.manovre.normale', 'serve l’Attacco normale (§5.12)');
  for (const [id, m] of Object.entries(manovre)) {
    const P = `attacco_ravvicinato.manovre.${id}`;
    if (!isTesto(m?.nome) || !isTesto(m?.paragrafo)) err(F, P, 'nome e paragrafo attesi');
    if (!['generale', 'arma'].includes(m?.compatibilita)) err(F, `${P}.compatibilita`, 'uno fra generale, arma (Armamenti §7.1.7)');
    if (m?.compatibilita === 'arma' && !isTesto(m.nome_catalogo)) err(F, `${P}.nome_catalogo`, 'nome della Manovra nel campo «manovre» del catalogo');
    if (!isIntero(m?.azioni_principali) || m.azioni_principali < 1) err(F, `${P}.azioni_principali`, 'intero ≥ 1 atteso');
    if (m?.va_per_bersagli !== undefined) {
      if (!isOggetto(m.va_per_bersagli) || !Object.values(m.va_per_bersagli).every(isIntero)) err(F, `${P}.va_per_bersagli`, '{ numero di bersagli: VA } atteso');
    } else if (!isIntero(m?.va)) err(F, `${P}.va`, 'modificatore intero atteso');
    if (m?.danno !== null && !isIntero(m?.danno)) err(F, `${P}.danno`, 'bonus intero, oppure null se la Manovra non infligge danno');
    if (!['per_colpire', 'contrapposta'].includes(m?.prova?.tipo)) err(F, `${P}.prova.tipo`, 'per_colpire o contrapposta');
    if (!Array.isArray(m?.frasi) || !m.frasi.length) err(F, `${P}.frasi`, 'frasi del manuale mancanti');
  }
  const C = a.carica;
  if (!isOggetto(C) || !Array.isArray(C.fasce) || !C.fasce.every((f, k) => isIntero(f.da) && (isIntero(f.a) || (f.a === null && k === C.fasce.length - 1)) && isIntero(f.va) && isIntero(f.avversari))) err(F, 'attacco_ravvicinato.carica.fasce', 'fasce { da, a, va, avversari } attese (§5.6); «a»: null solo nell’ultima (fino alla Corsa, A.40)');
  if (!isIntero(a.due_armi?.va) || !isIntero(a.due_armi?.attacchi)) err(F, 'attacco_ravvicinato.due_armi', 'va e attacchi interi attesi (§5.7)');
  if (!isTesto(a.senz_armi?.abilita)) err(F, 'attacco_ravvicinato.senz_armi.abilita', 'Abilità degli attacchi senz’armi mancante');
  // effetti.attacco_ravvicinato dei Talenti (Liberi e di Classe)
  const talenti = [
    ...(dati.talenti_liberi?.talenti ?? []).map((t) => ['talenti_liberi', t.id, t]),
    ...(dati.classi?.classi ?? []).flatMap((c) => [...(c.talenti_fissi ?? []), ...(c.talenti_a_scelta ?? [])].map((t) => ['classi', `${c.nome}: ${t.nome}`, t])),
  ];
  // Talenti con un parametro scelto dal giocatore (Disciplina del Lottatore, §3.5.5): ogni opzione ha i suoi effetti
  const conOpzioni = [];
  for (const [file, nome, t] of talenti) {
    conOpzioni.push([file, nome, t]);
    if (t.parametro === undefined || t.parametro === null || typeof t.parametro === 'string') continue;
    const Q = t.parametro;
    const P = `${nome}.parametro`;
    if (!isOggetto(Q) || !isTesto(Q.chiave) || !isTesto(Q.nome) || !Array.isArray(Q.opzioni) || !Q.opzioni.length) { err(file, P, '{ chiave, nome, opzioni: [{ id, nome, effetti }] } atteso'); continue; }
    const ids = Q.opzioni.map((o) => o?.id);
    if (new Set(ids).size !== ids.length || !Q.opzioni.every((o) => isTesto(o?.id) && isTesto(o?.nome) && isOggetto(o?.effetti))) err(file, `${P}.opzioni`, 'ogni opzione con id (diversi), nome ed effetti');
    for (const o of Q.opzioni) conOpzioni.push([file, `${nome} (${o?.nome})`, { effetti: o?.effetti }]);
    for (const o of Q.opzioni) {
      for (const [k, x] of Object.entries(o?.effetti?.attacco_ravvicinato ?? {})) {
        const tab = x?.danno_per_grado ?? x?.va_per_grado;
        if (tab !== undefined && (!isOggetto(tab) || !Object.keys(tab).every((g) => /^[1-6]$/.test(g)) || !('1' in tab))) err(file, `${P}.${o.id}.${k}`, 'tabella per Grado { "1": …, "3": …, "5": … } attesa');
      }
    }
  }
  for (const [file, nome, t] of conOpzioni) {
    const e = t.effetti?.attacco_ravvicinato;
    if (e === undefined) continue;
    const P = `${nome}.effetti.attacco_ravvicinato`;
    for (const k of Object.keys(e)) if (!EFFETTI_RAVVICINATO.includes(k)) err(file, `${P}.${k}`, `effetto sconosciuto (ammessi: ${EFFETTI_RAVVICINATO.join(', ')})`);
    for (const [id, x] of Object.entries(e.manovra ?? {})) {
      if (!manovre[id]) err(file, `${P}.manovra.${id}`, `"${id}" non è una Manovra di attacco_ravvicinato`);
      for (const k of Object.keys(x ?? {})) if (!EFFETTI_MANOVRA.includes(k)) err(file, `${P}.manovra.${id}.${k}`, `ammessi: ${EFFETTI_MANOVRA.join(', ')}`);
    }
    if (e.due_armi !== undefined && !COMBINAZIONI_DUE_ARMI.includes(e.due_armi.combinazione)) err(file, `${P}.due_armi.combinazione`, `una fra ${COMBINAZIONI_DUE_ARMI.join(', ')}`);
    if (e.promemoria !== undefined && !PROMEMORIA_RAVVICINATO.includes(e.promemoria)) err(file, `${P}.promemoria`, `uno fra ${PROMEMORIA_RAVVICINATO.join(', ')}`);
  }
}

// effetti.lancio dei Talenti (src/lancio.js; Magia sez. 1–3, 12.3)
const CONCENTRAZIONE = ['no', 'obbligatoria', 'a_scelta', 'durante_il_lancio'];
const COMPONENTI = ['focus', 'gesto', 'invocazione'];
const CATEGORIE_ASPETTO = ['area', 'durata', 'gittata', 'bersagli', 'valori', 'altro'];
const EFFETTI_LANCIO = ['pm', 'pm_minimo', 'pm_una_volta_per_scena', 'riduzione_penalita_livello', 'divinazione_va', 'anticipazione_senza_difficolta',
  'anticipazione_senza_raddoppio', 'escludi_componente', 'salvezza_bersaglio', 'promemoria'];
function validaMeccanicaIncantesimi(dati, err) {
  // Magia sez. 2: numeri di Focalizzazione, Ingaggio, componenti mancanti e Contatto (usati da motore e pannello)
  const L = dati.regole?.lancio;
  for (const k of ['focalizzazione.va', 'focalizzazione.azioni_principali_prima', 'ingaggio.va', 'componenti.penalita', 'componenti.massimo', 'contatto.va', 'circostanze.minimo', 'circostanze.massimo', 'circostanze.passo']) {
    if (!isIntero(k.split('.').reduce((o, x) => o?.[x], L))) err('regole', `lancio.${k}`, 'numero intero atteso');
  }
  const F = 'incantesimi';
  dati.incantesimi.incantesimi.forEach((i, k) => {
    const m = i.meccanica;
    const K = `incantesimi[${k}] (${i.nome}).meccanica`;
    if (!isOggetto(m)) return err(F, K, 'campi del lancio mancanti (tools/estrai_lancio.py)');
    // E&L 18: un incantesimo solo rituale con procedura non definita non ha ancora questi campi
    const todo = Object.keys(m).some((x) => x.startsWith('TODO(')) || m.procedura_rituale?.stato === 'non_definita';
    // Magia sez. 25: Rituale definito (Rigenerazione); «L’Anticipazione ordinaria non si applica» (§25.3)
    const rituale = m.procedura_rituale?.stato === 'definita';
    if (rituale) {
      const P = m.procedura_rituale;
      const livelli = new Set((i.versioni ?? []).map((r) => Number(r.Livello)));
      if (!Array.isArray(P.versioni) || !P.versioni.length) err(F, `${K}.procedura_rituale.versioni`, 'tabella del Rituale mancante');
      else P.versioni.forEach((x, j) => {
        const KV = `${K}.procedura_rituale.versioni[${j}]`;
        if (!['livello', 'grado', 'va', 'ore', 'pm', 'reagenti'].every((c) => isIntero(x?.[c])) || !isTesto(x?.rigenerazione)) err(F, KV, 'servono livello, grado, va, ore, pm, reagenti interi e rigenerazione');
        else {
          if (!livelli.has(x.livello)) err(F, `${KV}.livello`, `${x.livello} non è una versione della scheda`);
          if (x.grado < 1 || x.grado > 6) err(F, `${KV}.grado`, 'Grado da 1 a 6');
          if (isIntero(P.reagenti_per_grado) && x.reagenti !== P.reagenti_per_grado * x.grado) err(F, `${KV}.reagenti`, `${P.reagenti_per_grado} per Grado: atteso ${P.reagenti_per_grado * x.grado}`);
        }
      });
      if (!isOggetto(dati.regole?.rituali)) err('regole', 'rituali', 'regole dei Rituali mancanti (Magia §24.6), richieste da un Rituale definito');
    }
    if (!isOggetto(m.azioni) || (!isIntero(m.azioni.azioni_principali) && !isTesto(m.azioni.tempo))) err(F, `${K}.azioni`, '{ azioni_principali } oppure { tempo } atteso');
    if (!Array.isArray(m.componenti) || m.componenti.some((c) => !COMPONENTI.includes(c))) err(F, `${K}.componenti`, `lista fra ${COMPONENTI.join(', ')}`);
    if (m.concentrazione !== null && !CONCENTRAZIONE.includes(m.concentrazione)) err(F, `${K}.concentrazione`, `uno fra ${CONCENTRAZIONE.join(', ')}`);
    if (m.concentrazione === null && !todo) err(F, `${K}.concentrazione`, 'mancante: serve un TODO(Davide)');
    if (!Array.isArray(m.pm_utilizzabili) || !m.pm_utilizzabili.length) err(F, `${K}.pm_utilizzabili`, 'lista mancante');
    const a = m.anticipazione;
    if (a !== null && a !== undefined) {
      if (!isTesto(a.frase)) err(F, `${K}.anticipazione.frase`, 'paragrafo del manuale mancante');
      (a.aspetti ?? []).forEach((x, j) => {
        if (!isTesto(x?.etichetta) || !isTesto(x?.gradino)) err(F, `${K}.anticipazione.aspetti[${j}]`, 'etichetta e gradino attesi');
        if (x?.nome !== undefined && !isTesto(x.nome)) err(F, `${K}.anticipazione.aspetti[${j}].nome`, 'nome breve: testo non vuoto');
        if (!CATEGORIE_ASPETTO.includes(x?.categoria)) err(F, `${K}.anticipazione.aspetti[${j}].categoria`, `una fra ${CATEGORIE_ASPETTO.join(', ')}`);
        // scala del gradino (src/anticipazione.js, tools/scale_anticipazione.mjs): strutturata oppure null con il motivo
        const KA = `${K}.anticipazione.aspetti[${j}]`;
        // con la tabella marcata TODO non si controllano le colonne
        const colonne = Array.isArray(i.versioni) ? new Set(Object.keys(i.versioni[0] ?? {})) : null;
        const scala = x?.scala;
        if (scala === undefined) err(F, `${KA}.scala`, 'mancante: rilanciare tools/scale_anticipazione.mjs --scrivi');
        else if (scala === null) { if (!isTesto(x.scala_motivo)) err(F, `${KA}.scala_motivo`, 'senza scala serve il motivo («da definire al tavolo»)'); }
        else controllaScala(scala, `${KA}.scala`);
        function controllaScala(s, KS) {
        // A.72: scelta fra scale alternative e gradini scritti per versione (tools/anticipazione_approvate.json)
        if (s.tipo === 'scelta') {
          if (!(Array.isArray(s.parti) && s.parti.length >= 2)) err(F, `${KS}.parti`, 'almeno due scelte');
          else s.parti.forEach((q, k) => { if (!isTesto(q?.nome) || !q?.scala) err(F, `${KS}.parti[${k}]`, 'nome e scala attesi'); else controllaScala(q.scala, `${KS}.parti[${k}].scala`); });
        } else if (s.tipo === 'per_versione') {
          if (!s.versioni || typeof s.versioni !== 'object' || !Object.values(s.versioni).every((g) => isTesto(g?.da) && (g.a === null || isTesto(g.a)))) err(F, `${KS}.versioni`, 'per ogni versione { da, a } (a null: massimo)');
        } else if (s.tipo === 'sequenza') {
          if (!(Array.isArray(s.valori) && s.valori.length >= 2 && s.valori.every(isTesto))) err(F, `${KA}.scala.valori`, 'almeno due voci');
          if (colonne && s.colonna !== null && !colonne.has(s.colonna)) err(F, `${KA}.scala.colonna`, `"${s.colonna}" non è una colonna della tabella`);
        } else if (s.tipo === 'incremento') {
          if (colonne && !colonne.has(s.colonna)) err(F, `${KA}.scala.colonna`, `"${s.colonna}" non è una colonna della tabella`);
          if (!(isIntero(s.passo) && s.passo !== 0)) err(F, `${KA}.scala.passo`, 'intero diverso da 0');
          if (s.massimo !== undefined && !isIntero(s.massimo)) err(F, `${KA}.scala.massimo`, 'intero');
          if (s.parte !== undefined && !(isIntero(s.parte) && s.parte >= 0)) err(F, `${KA}.scala.parte`, 'indice della parte (0, 1…)');
        } else if (s.tipo === 'riga_successiva') {
          if (!(Array.isArray(s.colonne) && s.colonne.length && s.colonne.every((c) => !colonne || colonne.has(c)))) err(F, `${KA}.scala.colonne`, 'colonne della tabella');
        } else err(F, `${KS}.tipo`, 'sequenza, incremento, riga_successiva, per_versione o scelta');
        }
        if (x?.conseguenze !== undefined && !(Array.isArray(x.conseguenze) && x.conseguenze.every(isTesto))) err(F, `${KA}.conseguenze`, 'frasi della scheda');
      });
    } else if (!todo && !rituale) err(F, `${K}.anticipazione`, 'mancante: serve un TODO(Davide)');
  });
  const talenti = [
    ...(dati.talenti_liberi?.talenti ?? []).map((t) => ['talenti_liberi', t.id, t]),
    ...(dati.classi?.classi ?? []).flatMap((c) => [...(c.talenti_fissi ?? []), ...(c.talenti_a_scelta ?? [])].map((t) => ['classi', `${c.nome}: ${t.nome}`, t])),
  ];
  for (const [file, nome, t] of talenti) {
    const e = t.effetti?.lancio;
    if (e === undefined) continue;
    for (const x of Object.keys(e)) if (!EFFETTI_LANCIO.includes(x)) err(file, `${nome}.effetti.lancio.${x}`, `effetto sconosciuto (ammessi: ${EFFETTI_LANCIO.join(', ')})`);
    if (e.escludi_componente !== undefined && !COMPONENTI.includes(e.escludi_componente)) err(file, `${nome}.effetti.lancio.escludi_componente`, `una fra ${COMPONENTI.join(', ')}`);
    if (e.anticipazione_senza_raddoppio !== undefined && !CATEGORIE_ASPETTO.includes(e.anticipazione_senza_raddoppio)) err(file, `${nome}.effetti.lancio.anticipazione_senza_raddoppio`, `una fra ${CATEGORIE_ASPETTO.join(', ')}`);
  }
}

// ---------------------------------------------------------------------------
// Formato dei nemici del Tavolo del Master (data/formato_nemici.json, per-davide A.73): il file descrive
// i campi, validaNemico controlla un file nemico. Il Giocatore 0.45 non ha un capitolo dei nemici.

// «immagine»: { file, ridotta? } in mappe/ (mappa di battaglia, A.131): non è una regola, solo l'aspetto del token
const TIPI_CAMPO_NEMICO = ['costante', 'testo', 'intero', 'dadi', 'scelta', 'lista', 'oggetto', 'mappa', 'immagine', 'vero_falso'];

/** Valori ammessi per «valori_da» e «chiavi_da» del formato, presi dagli altri dati. */
export function sorgentiNemico(dati) {
  return {
    caratteristiche: (dati?.caratteristiche?.caratteristiche ?? []).map((c) => c?.sigla),
    salvezze: (dati?.caratteristiche?.salvezze ?? []).map((s) => s?.id),
    stati: (dati?.regole?.stati?.elenco ?? []).map((s) => s?.id),
    modalita_di_fuoco: Object.keys(dati?.regole?.modalita_di_fuoco ?? {}).filter((k) => !k.startsWith('_')),
    nature_danno: dati?.formato_nemici?.nature_danno ?? [],
    // A.73 (E&L del 02/10): Contromisure (questo formato) e Abilità rilevanti (abilita.json)
    contromisure: dati?.formato_nemici?.contromisure ?? [],
    abilita: (dati?.abilita?.abilita ?? []).map((a) => a?.nome),
  };
}

/** Controlla la descrizione di un campo del formato (all'avvio, con gli altri dati). */
function validaSchemaNemico(F, k, s, sorgenti, err) {
  if (!isOggetto(s)) { err(F, k, 'descrizione del campo mancante'); return; }
  if (!TIPI_CAMPO_NEMICO.includes(s.tipo)) { err(F, `${k}.tipo`, `uno fra ${TIPI_CAMPO_NEMICO.join(', ')}`); return; }
  if (s.obbligatorio !== undefined && typeof s.obbligatorio !== 'boolean') err(F, `${k}.obbligatorio`, 'true o false');
  for (const c of ['min', 'max']) if (s[c] !== undefined && !isIntero(s[c])) err(F, `${k}.${c}`, 'intero');
  if (s.modello !== undefined) { try { new RegExp(s.modello); } catch { err(F, `${k}.modello`, 'espressione regolare non valida'); } }
  for (const c of ['valori_da', 'chiavi_da']) if (s[c] !== undefined && !(s[c] in sorgenti)) err(F, `${k}.${c}`, `uno fra ${Object.keys(sorgenti).join(', ')}`);
  if (s.tipo === 'scelta' && !(Array.isArray(s.valori) && s.valori.length) && s.valori_da === undefined) err(F, k, 'una scelta vuole «valori» o «valori_da»');
  if (s.oppure !== undefined && !(s.tipo === 'intero' && Array.isArray(s.oppure) && s.oppure.every(isTesto))) err(F, `${k}.oppure`, 'solo per un intero: elenco di valori testuali');
  if (s.tipo === 'lista') validaSchemaNemico(F, `${k}.voce`, s.voce, sorgenti, err);
  if (s.completo_se !== undefined && !(s.tipo === 'lista' && Array.isArray(s.completo_se) && s.completo_se.every((c) => c in (s.voce?.campi ?? {})))) err(F, `${k}.completo_se`, 'campi della voce della lista');
  if (s.tipo === 'mappa') {
    if (s.chiavi_da === undefined) err(F, `${k}.chiavi_da`, 'mancante');
    validaSchemaNemico(F, `${k}.valore`, s.valore, sorgenti, err);
  }
  if (s.tipo === 'oggetto') {
    if (!isOggetto(s.campi)) { err(F, `${k}.campi`, 'mancante'); return; }
    for (const [n, c] of Object.entries(s.campi)) {
      validaSchemaNemico(F, `${k}.campi.${n}`, c, sorgenti, err);
      if (c?.non_oltre !== undefined && s.campi[c.non_oltre]?.tipo !== 'intero') err(F, `${k}.campi.${n}.non_oltre`, 'deve nominare un campo intero fratello');
      for (const cond of ['richiesto_se', 'ammesso_se']) {
        for (const f of Object.keys(c?.[cond] ?? {})) if (!(f in s.campi)) err(F, `${k}.campi.${n}.${cond}`, `«${f}» non è un campo fratello`);
      }
    }
  }
}

function validaFormatoNemici(dati, err) {
  const f = dati.formato_nemici;
  const F = 'formato_nemici';
  if (!isTesto(f.formato)) err(F, 'formato', 'manca il nome del formato dei file nemico');
  if (!isIntero(f.versione)) err(F, 'versione', 'intero');
  if (!(Array.isArray(f.nature_danno) && f.nature_danno.length && f.nature_danno.every(isTesto))) err(F, 'nature_danno', 'elenco delle nature del danno (§5.24)');
  if (!(Array.isArray(f.contromisure) && f.contromisure.length && f.contromisure.every(isTesto))) err(F, 'contromisure', 'elenco delle Contromisure (§5.24)');
  // A.73, decisioni 6 e 7: stato del nemico al tavolo e parità d'Iniziativa
  const T = f.tavolo;
  const sigle = (dati.caratteristiche?.caratteristiche ?? []).map((c) => c?.sigla);
  if (!isOggetto(T) || !Array.isArray(T.tiene) || !T.tiene.every(isTesto) || typeof T.affaticamento !== 'boolean') err(F, 'tavolo', 'serve { tiene: [...], affaticamento: vero o falso, parita_iniziativa, spareggio }');
  else {
    if (!(Array.isArray(T.parita_iniziativa) && T.parita_iniziativa.every((x) => sigle.includes(x)))) err(F, 'tavolo.parita_iniziativa', 'sigle di Caratteristiche');
    if (!(typeof T.spareggio === 'string' && DADI.test(T.spareggio))) err(F, 'tavolo.spareggio', 'dado dello spareggio, es. «1d10»');
  }
  // i due sistemi di salute (Direttore 0.51 §§9.6.2, 9.9; lotto 197): quale usa un profilo e quale conversione
  // dei PV ha già ricevuto. Un fattore senza arrotondamento dichiarato, o un sistema senza descrizione, sono
  // dichiarazioni a metà: con quelle una seconda importazione gonfia il bestiario in silenzio.
  const SS = f.sistema_salute;
  if (!isOggetto(SS)) err(F, 'sistema_salute', 'i due sistemi di salute vanno dichiarati (Direttore §§9.6.2, 9.9)');
  else {
    if (!isTesto(SS.campo)) err(F, 'sistema_salute.campo', 'il nome del campo che porta il sistema nel profilo');
    if (!isOggetto(SS.sistemi) || !SS.sistemi[SS.predefinito]) err(F, 'sistema_salute.predefinito', 'il sistema predefinito deve essere uno di quelli dichiarati');
    for (const [k, s] of Object.entries(SS.sistemi ?? {})) {
      if (!isTesto(s?.nome) || !isTesto(s?.descrizione)) err(F, `sistema_salute.sistemi.${k}`, 'nome e descrizione');
      if (!(s?.conversione_pv === null || isTesto(s?.conversione_pv))) err(F, `sistema_salute.sistemi.${k}.conversione_pv`, 'la conversione già applicata, o null se non ce n’è');
    }
    const C = SS.conversione_pv;
    if (!isOggetto(C) || !(typeof C.fattore === 'number' && C.fattore > 1) || !isTesto(C.arrotondamento)) err(F, 'sistema_salute.conversione_pv', 'fattore (> 1) e arrotondamento dichiarati');
    else if (!isOggetto(C.esempi) || !Object.values(C.esempi).every((v) => Array.isArray(v) && v.length === 2 && v.every(isIntero) && v[1] === Math.ceil(v[0] * C.fattore))) {
      err(F, 'sistema_salute.conversione_pv.esempi', `ogni esempio [prima, dopo] con dopo = prima × ${C.fattore} arrotondato per eccesso`);
    }
    // Lotto 203: il comportamento senza Ferite non è più «da fare», è dichiarato (Mostri 0.69 §4.2, §4.2.1). Il
    // confine col Morente del lotto 193 si pretende scritto: una creatura a 0 PV **non ha contatore**, e se quel
    // campo diventasse vero al tavolo qualcuno le conterebbe i Round.
    const SF = SS.senza_ferite;
    if (!isOggetto(SF)) err(F, 'sistema_salute.senza_ferite', 'il comportamento al tavolo delle creature senza Ferite va dichiarato (Mostri §4.2, §4.2.1)');
    else {
      if (!isTesto(SF.paragrafo)) err(F, 'sistema_salute.senza_ferite.paragrafo', 'il paragrafo da cui viene');
      const Z = SF.a_zero_pv;
      if (!isOggetto(Z) || !isTesto(Z.testo)) err(F, 'sistema_salute.senza_ferite.a_zero_pv', 'che cosa succede a 0 PV, scritto');
      else {
        if (Z.contatore_morente !== false) err(F, 'sistema_salute.senza_ferite.a_zero_pv.contatore_morente', 'deve essere falso: una creatura senza Ferite non entra in Morente e non ha contatore (§4.2, confine col lotto 193)');
        if (Z.fuori_combattimento !== true) err(F, 'sistema_salute.senza_ferite.a_zero_pv.fuori_combattimento', 'a 0 PV è fuori combattimento');
        if (Z.morte_certa !== false) err(F, 'sistema_salute.senza_ferite.a_zero_pv.morte_certa', 'deve essere falso: 0 PV non certifica la morte');
      }
      for (const [k, atteso] of [['ferita_diretta', 5], ['cura_ferita', 5]]) {
        const x = SF[k];
        if (!isOggetto(x) || x.pv !== atteso || !isTesto(x.testo)) err(F, `sistema_salute.senza_ferite.${k}`, `${atteso} PV, col testo che lo spiega (§4.2.1)`);
      }
      if (SF.ferita_diretta?.ignora_ar !== true) err(F, 'sistema_salute.senza_ferite.ferita_diretta.ignora_ar', 'la Ferita diretta ignora l’Armatura');
      if (SF.danno_minimo?.sotto_zero !== false) err(F, 'sistema_salute.senza_ferite.danno_minimo.sotto_zero', 'il danno non porta i PV sotto 0');
      // il +30% sta nei PV massimi e in nient'altro: dirlo è il modo di non riapplicarlo a danni e cure
      if (!Array.isArray(SF.senza_aumento?.voci) || !SF.senza_aumento.voci.length) err(F, 'sistema_salute.senza_aumento.voci', 'che cosa NON riceve il +30% (cure, rigenerazione, danni)');
      if (!Array.isArray(SF.niente?.voci) || !SF.niente.voci.length) err(F, 'sistema_salute.senza_ferite.niente.voci', 'quello che una creatura senza Ferite non ha');
    }
    if (SS.da_fare !== undefined) err(F, 'sistema_salute.da_fare', 'il comportamento è dichiarato in `senza_ferite` (lotto 203): «da_fare» non deve restare, altrimenti sembra che manchi ancora');
  }
  // Lotto 203: **il conto del corpus si dichiara e deve tornare.** Se i dati dicono di aver controllato le
  // creature, devono dire quante e i numeri devono sommarsi: un invariante verde su zero voci ci ha ingannato tre
  // volte. Che i file sul disco siano davvero tanti lo controlla tests/creature-069-203.test.js, che li conta.
  const CO = f.corpus;
  if (!isOggetto(CO)) err(F, 'corpus', 'quante schede ci sono in esempi/nemici/ e da dove vengono, dichiarato (lotto 203)');
  else {
    for (const k of ['schede', 'dalla_edizione', 'provvisorie', 'non_leggibili']) {
      if (!isIntero(CO[k]) || CO[k] < 0) err(F, `corpus.${k}`, 'intero non negativo');
    }
    if (!isTesto(CO.edizione)) err(F, 'corpus.edizione', 'l’edizione da cui vengono le schede');
    const somma = (CO.dalla_edizione ?? 0) + (CO.provvisorie ?? 0) + (CO.non_leggibili ?? 0);
    if (isIntero(CO.schede) && somma !== CO.schede) {
      err(F, 'corpus.schede', `il conto non torna: ${CO.dalla_edizione} dall’edizione + ${CO.provvisorie} provvisorie + ${CO.non_leggibili} non leggibili = ${somma}, ma le schede dichiarate sono ${CO.schede}`);
    }
    if (!isOggetto(CO.dettaglio) || !['dalla_edizione', 'provvisorie', 'non_leggibili'].every((k) => isTesto(CO.dettaglio[k]))) {
      err(F, 'corpus.dettaglio', 'per ogni gruppo, da dove vengono quelle schede: un numero senza il perché non si può ricontrollare');
    }
    // **Lotto 204: lo stesso conto, per campo.** «Il Bestiario è alla 0.69» non è un'informazione finché non si
    // dice quanti campi ne vengono davvero e quanti sono rimasti indietro. Anche qui i numeri devono sommarsi, e
    // ogni campo ereditato deve avere il suo perché: un elenco senza motivo è un campo dimenticato.
    const CA = CO.campi;
    if (!isOggetto(CA)) err(F, 'corpus.campi', 'quanti campi vengono dall’edizione corrente e quanti sono ereditati (lotto 204)');
    else {
      for (const k of ['letti', 'ereditati', 'senza_provenienza', 'miste']) {
        if (!isIntero(CA[k]) || CA[k] < 0) err(F, `corpus.campi.${k}`, 'intero non negativo');
      }
      if (!isOggetto(CA.ereditati_per_campo)) err(F, 'corpus.campi.ereditati_per_campo', 'quali campi sono rimasti indietro, e quanti per ciascuno');
      else {
        const somma = Object.values(CA.ereditati_per_campo).reduce((a, x) => a + (isIntero(x) ? x : NaN), 0);
        if (isIntero(CA.ereditati) && somma !== CA.ereditati) {
          err(F, 'corpus.campi.ereditati', `il conto per campo non torna: la somma di ereditati_per_campo è ${somma}, ma i campi ereditati dichiarati sono ${CA.ereditati}`);
        }
        for (const [k, n] of Object.entries(CA.ereditati_per_campo)) if (!isIntero(n) || n <= 0) err(F, `corpus.campi.ereditati_per_campo.${k}`, 'intero positivo');
      }
      if (isIntero(CA.miste) && isIntero(CO.dalla_edizione) && CA.miste > CO.dalla_edizione) {
        err(F, 'corpus.campi.miste', `le schede miste (${CA.miste}) non possono essere più di quelle che vengono dall’edizione (${CO.dalla_edizione})`);
      }
      if (!isOggetto(CA.dettaglio) || !['letti', 'ereditati', 'senza_provenienza', 'miste'].every((k) => isTesto(CA.dettaglio[k]))) {
        err(F, 'corpus.campi.dettaglio', 'per ogni numero, il perché: un numero senza motivo non si può ricontrollare');
      }
      // ogni campo che risulta ereditato in quantità deve avere un motivo scritto
      for (const k of Object.keys(CA.ereditati_per_campo ?? {})) {
        if ((CA.ereditati_per_campo[k] ?? 0) >= 50 && !isTesto(CA.dettaglio?.[k])) {
          err(F, `corpus.campi.dettaglio.${k}`, `${CA.ereditati_per_campo[k]} schede tengono il campo «${k}» dell’edizione precedente: il motivo va scritto`);
        }
      }
    }
  }
  // scala del GS (Direttore §9.3.1): nomi unici, PX interi crescenti
  if (!Array.isArray(f.gs_scala) || !f.gs_scala.length) err(F, 'gs_scala', 'lista della scala del GS mancante');
  else {
    const visti = new Set();
    f.gs_scala.forEach((x, i) => {
      if (!isTesto(x?.nome) || visti.has(x.nome)) err(F, `gs_scala[${i}].nome`, 'nome mancante o ripetuto');
      visti.add(x?.nome);
      if (!isIntero(x?.px) || x.px <= 0) err(F, `gs_scala[${i}].px`, 'PX interi positivi');
      else if (i > 0 && x.px <= f.gs_scala[i - 1].px) err(F, `gs_scala[${i}].px`, 'i PX crescono lungo la scala');
    });
  }
  if (!isOggetto(f.campi)) { err(F, 'campi', 'mancante'); return; }
  validaSchemaNemico(F, '(nemico)', { tipo: 'oggetto', campi: f.campi }, sorgentiNemico(dati), err);
  for (const c of ['formato', 'id', 'nome']) if (f.campi[c]?.obbligatorio !== true) err(F, `campi.${c}`, 'campo obbligatorio per riconoscere il file');
}

/**
 * Valida un file nemico (nemici/<id>.json) col formato di data/formato_nemici.json.
 * @param nemico contenuto del file
 * @param dati dati validati dell'app
 * @param file nome da mostrare negli errori
 * @returns {{file: string, chiave: string, problema: string}[]} lista vuota se il nemico è valido
 */
export function validaNemico(nemico, dati, file = 'nemico') {
  const errori = [];
  const err = (chiave, problema) => errori.push({ file, chiave, problema });
  const formato = dati?.formato_nemici;
  if (!isOggetto(formato?.campi)) { err('', 'formato dei nemici non caricato (data/formato_nemici.json)'); return errori; }
  const sorgenti = sorgentiNemico(dati);
  const elenco = (v) => (v.length > 8 ? `${v.slice(0, 8).join(', ')}…` : v.join(', '));
  const controlla = (k, s, v, fratelli = {}) => {
    switch (s.tipo) {
      case 'costante':
        if (v !== s.valore) err(k, `deve valere ${JSON.stringify(s.valore)}`);
        return;
      case 'testo':
        if (!isTesto(v)) err(k, 'testo non vuoto');
        else if (s.modello && !new RegExp(s.modello).test(v)) err(k, `«${v}» non segue il modello ${s.modello}`);
        else if (k === 'spazio') {
          // A.167: larghezza × lunghezza entro creatura_ingombro_max per lato (data/mappa.json → token)
          const max = dati?.mappa?.token?.creatura_ingombro_max;
          if (Number.isInteger(max) && (v.match(/\d+/g) ?? []).some((n) => Number(n) > max)) err(k, `«${v}»: al massimo ${max} Q per lato`);
        }
        return;
      case 'intero':
        // «oppure»: valori testuali ammessi al posto del numero (movimento «non_consentito», A.73)
        if ((s.oppure ?? []).includes(v)) return;
        if (!isIntero(v)) { err(k, (s.oppure ?? []).length ? `numero intero oppure ${s.oppure.map((x) => `«${x}»`).join(', ')}` : 'numero intero'); return; }
        if (s.min !== undefined && v < s.min) err(k, `almeno ${s.min}`);
        if (s.max !== undefined && v > s.max) err(k, `al massimo ${s.max}`);
        if (s.non_oltre !== undefined && isIntero(fratelli[s.non_oltre]) && v > fratelli[s.non_oltre]) err(k, `non oltre ${s.non_oltre} (${fratelli[s.non_oltre]})`);
        return;
      case 'dadi':
        if (!(typeof v === 'string' && DADI.test(v.replace(/\s+/g, '')))) err(k, `dadi come «1d8+2», non ${JSON.stringify(v)}`);
        return;
      // A.115: capacità dichiarata passiva dal profilo
      case 'vero_falso':
        if (typeof v !== 'boolean') err(k, 'vero o falso');
        return;
      case 'immagine':
        // file caricati sul server in mappe/ (src/mappa/scena.js → FILE_MAPPA); la copia ridotta è facoltativa
        if (!isOggetto(v) || !FILE_MAPPA.test(String(v.file ?? ''))) err(k, '{ file, ridotta? }: nomi di immagini in mappe/');
        else if (v.ridotta !== undefined && v.ridotta !== null && !FILE_MAPPA.test(String(v.ridotta))) err(`${k}.ridotta`, 'nome di un\'immagine in mappe/ o null');
        else for (const c of Object.keys(v)) if (!['file', 'ridotta'].includes(c)) err(`${k}.${c}`, 'campo sconosciuto (solo file e ridotta)');
        return;
      case 'scelta': {
        const ammessi = s.valori ?? sorgenti[s.valori_da] ?? [];
        if (!ammessi.includes(v)) err(k, `${JSON.stringify(v)} non ammesso (uno fra ${elenco(ammessi)})`);
        return;
      }
      case 'lista':
        if (!Array.isArray(v)) { err(k, 'elenco'); return; }
        if (s.min !== undefined && v.length < s.min) err(k, `almeno ${s.min} voci`);
        v.forEach((x, i) => controlla(`${k}[${i}]`, s.voce, x));
        return;
      case 'mappa': {
        if (!isOggetto(v)) { err(k, 'oggetto'); return; }
        const chiavi = sorgenti[s.chiavi_da] ?? [];
        for (const c of Object.keys(v)) if (!chiavi.includes(c)) err(`${k}.${c}`, `chiave non ammessa (una fra ${elenco(chiavi)})`);
        // «assenze_da»: un campo fratello elenca le chiavi che la scheda del manuale lascia «—» (un dato assente non vale 0)
        const assenti = s.assenze_da && Array.isArray(fratelli[s.assenze_da]) ? fratelli[s.assenze_da] : [];
        if (s.tutte) for (const c of chiavi) if (v[c] === undefined && !assenti.includes(c)) err(`${k}.${c}`, s.assenze_da ? `mancante (o elencata in ${s.assenze_da})` : 'mancante');
        for (const c of assenti) if (v[c] !== undefined) err(`${k}.${c}`, `ha un valore ma è elencata in ${s.assenze_da}`);
        for (const [c, x] of Object.entries(v)) if (chiavi.includes(c)) controlla(`${k}.${c}`, s.valore, x);
        return;
      }
      case 'oggetto': {
        if (!isOggetto(v)) { err(k || '(nemico)', 'oggetto'); return; }
        const pre = k ? `${k}.` : '';
        const vale = (cond) => Object.entries(cond ?? {}).every(([f, x]) => v[f] === x);
        for (const [n, c] of Object.entries(s.campi)) {
          const presente = v[n] !== undefined && v[n] !== null;
          if (!presente) {
            if (c.obbligatorio || (c.richiesto_se && vale(c.richiesto_se))) err(`${pre}${n}`, 'mancante');
            continue;
          }
          if (c.ammesso_se && !vale(c.ammesso_se)) { err(`${pre}${n}`, `ammesso solo con ${Object.entries(c.ammesso_se).map(([f, x]) => `${f} «${x}»`).join(', ')}`); continue; }
          controlla(`${pre}${n}`, c, v[n], v);
        }
        for (const n of Object.keys(v)) if (!(n in s.campi) && !n.startsWith('_')) err(`${pre}${n}`, 'campo sconosciuto al formato');
        return;
      }
      default:
        err(k, `tipo di campo sconosciuto: ${s.tipo}`);
    }
  };
  controlla('', { tipo: 'oggetto', campi: formato.campi }, nemico);
  // A.288 (19/11/2026): gli attacchi per forma. Un nome che la scheda non ha, o un attacco che nessuna forma offre (irraggiungibile
  // al tavolo), è un dato sbagliato; i limiti per Round vanno su un attacco che esiste e dicono da dove vengono.
  const nomiAtt = new Set((nemico?.attacchi ?? []).map((a) => a?.nome));
  const conElenco = (nemico?.configurazioni ?? []).filter((c) => Array.isArray(c?.attacchi));
  conElenco.forEach((c) => (c.attacchi ?? []).forEach((n) => { if (!nomiAtt.has(n)) err(`configurazioni.${c.id}.attacchi`, `l’attacco «${n}» non è fra gli attacchi della scheda (A.288)`); }));
  if (conElenco.length) {
    const offerti = new Set((nemico.configurazioni ?? []).flatMap((c) => (Array.isArray(c.attacchi) ? c.attacchi : [...nomiAtt])));
    for (const n of nomiAtt) if (!offerti.has(n)) err('attacchi', `«${n}» non è offerto da nessuna forma: al tavolo non si potrebbe mai usare (A.288)`);
  }
  (nemico?.limiti_attacco ?? []).forEach((l, i) => { if (!nomiAtt.has(l?.attacco)) err(`limiti_attacco[${i}].attacco`, `«${l?.attacco}» non è fra gli attacchi della scheda (A.288)`); });
  // A.296: i posti di una cavalcatura. Le fasce coprono da 1 al totale senza buchi né sovrapposizioni: un numero di occupanti senza
  // movimento dichiarato sarebbe una capienza inventata.
  if (isOggetto(nemico?.posti) && Number.isInteger(nemico.posti.totale) && Array.isArray(nemico.posti.fasce)) {
    const { totale, fasce } = nemico.posti;
    const ord = fasce.filter((x) => Number.isInteger(x?.occupanti_da) && Number.isInteger(x?.occupanti_a)).sort((a, b) => a.occupanti_da - b.occupanti_da);
    let atteso = 1;
    for (const x of ord) {
      if (x.occupanti_da !== atteso || x.occupanti_a < x.occupanti_da) { err('posti.fasce', `le fasce devono coprire da 1 a ${totale} occupanti senza buchi né sovrapposizioni (A.296)`); break; }
      atteso = x.occupanti_a + 1;
    }
    if (atteso !== totale + 1 && !errori.some((e) => e.chiave === 'posti.fasce')) err('posti.fasce', `le fasce arrivano a ${atteso - 1} occupanti ma i posti sono ${totale} (A.296)`);
  }
  return errori;
}

// Bestiario proposto (data/bestiario.json, docs/bestiario/bestiario.md; «Crea nemico» e «Prepara scontro» del
// Tavolo del Master). Controlli: gradi e scala (§2.1–2.5), basi per grado (cap. 3), moduli (cap. 4) con Stati,
// Abilità e armi del catalogo esistenti, creature pronte (cap. 5) e tabelle casuali (cap. 6: ogni faccia del
// dado una volta sola, in ordine; gli id dei risultati sono quelli dei dati).
function validaBestiario(dati, err) {
  const b = dati.bestiario;
  const F = 'bestiario';
  const S = sorgentiNemico(dati);
  const num = (v) => typeof v === 'number' && Number.isFinite(v);
  if (!isTesto(b.versione_manuale)) err(F, 'versione_manuale', 'manca (es. «Bestiario, proposta»)');
  if (!Array.isArray(b.gradi) || !b.gradi.length) { err(F, 'gradi', 'elenco dei gradi (§2.1)'); return; }
  const gradi = b.gradi.map((g) => g?.id);
  b.gradi.forEach((g, i) => {
    const k = `gradi[${i}]`;
    if (!isTesto(g?.id) || !isTesto(g?.nome)) err(F, k, 'id e nome');
    for (const c of ['pv', 'va', 'difese', 'ar', 'azp', 'iniziativa', 'passo']) if (!isIntero(g?.[c])) err(F, `${k}.${c}`, 'intero');
    if (!(typeof g?.danno === 'string' && DADI.test(g.danno))) err(F, `${k}.danno`, 'dadi come «2d6+2»');
    if (!num(g?.round_resistenza)) err(F, `${k}.round_resistenza`, 'numero');
    if (!/^\d+–\d+$/.test(g?.livelli ?? '')) err(F, `${k}.livelli`, 'intervallo «a–b»');
    for (const c of ['facile', 'normale', 'duro']) if (!(num(g?.equilibrato?.[c]) && g.equilibrato[c] > 0)) err(F, `${k}.equilibrato.${c}`, 'numero positivo (A.3)');
  });
  (b.equilibrato?.gruppi_misti ?? []).forEach((r, i) => {
    if (!isIntero(r?.livello)) err(F, `equilibrato.gruppi_misti[${i}].livello`, 'intero');
    for (const g of gradi) if (!(num(r?.[g]) && r[g] > 0)) err(F, `equilibrato.gruppi_misti[${i}].${g}`, 'numero positivo (§2.3)');
  });
  if (!(b.equilibrato?.gruppi_misti ?? []).length) err(F, 'equilibrato.gruppi_misti', 'tabella dei gruppi misti (§2.3)');
  if (!Array.isArray(b.equilibrato?.soglie) || b.equilibrato.soglie.at(-1)?.fino_a !== null) err(F, 'equilibrato.soglie', 'soglie in ordine, l’ultima con fino_a null');
  // A.96–A.97 (E&L del 05/10/2026): niente valori del Boss né costi dei moduli nei dati
  for (const k of ['boss', 'costo_massimo']) if (b[k] !== undefined) err(F, k, 'non previsto: il Boss è un’etichetta e i moduli non hanno costo (A.96, A.97)');
  // basi
  const basi = Object.keys(b.basi ?? {});
  if (!basi.length) err(F, 'basi', 'mancanti (cap. 3)');
  for (const [id, base] of Object.entries(b.basi ?? {})) {
    const k = `basi.${id}`;
    if (!isTesto(base?.nome)) err(F, `${k}.nome`, 'testo');
    if (!num(base?.pv_molt)) err(F, `${k}.pv_molt`, 'moltiplicatore dei PV della base rispetto al grado (§3.1)');
    if (base?.va_contro !== undefined) err(F, `${k}.va_contro`, 'non previsto: nessun ±2 VA generico per volo o taglia (A.95)');
    for (const s of base?.immunita ?? []) if (!S.stati.includes(s)) err(F, `${k}.immunita`, `Stato sconosciuto: ${s}`);
    for (const g of gradi) {
      const c = base?.per_grado?.[g];
      const kg = `${k}.per_grado.${g}`;
      if (!isOggetto(c)) { err(F, kg, 'colonna del grado mancante'); continue; }
      if (base.umano) {
        // A.79: per gli umani solo tipo e livello del convertitore
        if (!isTesto(c.tipo) || !isIntero(c.livello)) err(F, kg, 'tipo e livello del bestiario umano (§3.2)');
        continue;
      }
      for (const s of S.caratteristiche) if (!isIntero(c.caratteristiche?.[s])) err(F, `${kg}.caratteristiche.${s}`, 'intero');
      for (const s of S.salvezze) if (!isIntero(c.salvezze?.[s])) err(F, `${kg}.salvezze.${s}`, 'intero');
      for (const x of ['pv', 'ar', 'difese', 'iniziativa', 'passo', 'azp']) if (!isIntero(c[x])) err(F, `${kg}.${x}`, 'intero');
      if (!(c.attacchi ?? []).length) err(F, `${kg}.attacchi`, 'almeno un attacco');
      (c.attacchi ?? []).forEach((a, i) => {
        if (!isIntero(a?.va)) err(F, `${kg}.attacchi[${i}].va`, 'intero');
        if (!(typeof a?.danno === 'string' && DADI.test(a.danno))) err(F, `${kg}.attacchi[${i}].danno`, `dadi, non ${JSON.stringify(a?.danno)}`);
        if (!S.nature_danno.includes(a?.natura)) err(F, `${kg}.attacchi[${i}].natura`, `una fra ${S.nature_danno.join(', ')}`);
      });
      for (const a of c.abilita ?? []) if (!S.abilita.includes(a?.nome) || !isIntero(a?.va)) err(F, `${kg}.abilita`, `Abilità sconosciuta o VA non intero: ${a?.nome}`);
    }
    if (base?.umano && !(Array.isArray(base.tipi) && base.tipi.length && base.tipi.every(isTesto))) err(F, `${k}.tipi`, 'tipi del bestiario umano');
  }
  // moduli
  const M = b.moduli ?? {};
  const mut = (M.mutazioni ?? []).map((m) => m?.id);
  (M.mutazioni ?? []).forEach((m, i) => {
    const k = `moduli.mutazioni[${i}]`;
    if (!isTesto(m?.id) || !isTesto(m?.nome)) err(F, k, 'id e nome');
    for (const x of m?.basi ?? []) if (!basi.includes(x)) err(F, `${k}.basi`, `base sconosciuta: ${x}`);
  });
  const livelli = (M.corrotto?.livelli ?? []).map((l) => l?.id);
  (M.corrotto?.livelli ?? []).forEach((l, i) => {
    const k = `moduli.corrotto.livelli[${i}]`;
    if (!isIntero(l?.manifestazioni?.minori) || !isIntero(l?.manifestazioni?.maggiori)) err(F, k, 'numero di Manifestazioni');
    for (const s of l?.effetti?.immunita ?? []) if (!S.stati.includes(s)) err(F, `${k}.effetti.immunita`, `Stato sconosciuto: ${s}`);
    if (l?.effetti?.attacchi_naturali && !S.nature_danno.includes(l.effetti.attacchi_naturali)) err(F, `${k}.effetti.attacchi_naturali`, 'natura del danno');
  });
  const minori = (M.corrotto?.manifestazioni_minori ?? []).map((x) => x?.id);
  const maggiori = (M.corrotto?.manifestazioni_maggiori ?? []).map((x) => x?.id);
  for (const x of [...(M.corrotto?.manifestazioni_minori ?? []), ...(M.corrotto?.manifestazioni_maggiori ?? [])]) {
    for (const s of x?.effetti?.immunita ?? []) if (!S.stati.includes(s)) err(F, `moduli.corrotto.${x.id}`, `Stato sconosciuto: ${s}`);
  }
  const E = M.equipaggiamento;
  const rif = new Set();
  for (const [fid, f] of Object.entries(dati.equipaggiamento?.file ?? {})) for (const o of f?.oggetti ?? []) rif.add(`${fid}:${o.id}`);
  for (const g of gradi) {
    const e = E?.per_grado?.[g];
    if (!isOggetto(e) || !isIntero(e.ar)) { err(F, `moduli.equipaggiamento.per_grado.${g}`, 'protezione, AR e armi (§4.4)'); continue; }
    if (rif.size) for (const r of e.armi ?? []) if (!rif.has(r)) err(F, `moduli.equipaggiamento.per_grado.${g}.armi`, `arma non nel catalogo: ${r}`);
  }
  const fasce = (E?.fasce ?? []).map((f) => f?.id);
  // capacità che in «Attacca!» valgono come Talenti (src/nemico-attacco.js): Talenti esistenti
  for (const [nome, ids] of Object.entries(b.capacita_come_talenti ?? {})) {
    if (!Array.isArray(ids)) { err(F, `capacita_come_talenti.${nome}`, 'elenco di id di Talenti'); continue; }
    for (const id of ids) if (!(dati.talenti_liberi?.talenti ?? []).some((t) => t.id === id)) err(F, `capacita_come_talenti.${nome}`, `Talento sconosciuto: ${id}`);
  }
  // creature pronte
  (b.creature ?? []).forEach((c, i) => {
    const k = `creature[${i}]`;
    if (!isTesto(c?.id) || !isTesto(c?.nome) || !isTesto(c?.descrizione)) err(F, k, 'id, nome e descrizione');
    if (!basi.includes(c?.base)) err(F, `${k}.base`, `base sconosciuta: ${c?.base}`);
    for (const g of [...(c?.gradi ?? []), ...(c?.boss ? [c.boss.grado] : [])]) if (!gradi.includes(g)) err(F, `${k}.gradi`, `grado sconosciuto: ${g}`);
    for (const m of [c?.moduli, c?.boss?.moduli, ...Object.values(c?.moduli_per_grado ?? {})].filter(Boolean)) {
      for (const x of m.mutazioni ?? []) if (!mut.includes(x)) err(F, `${k}.moduli`, `Mutazione sconosciuta: ${x}`);
      if (m.corrotto) {
        if (!livelli.includes(m.corrotto.livello)) err(F, `${k}.moduli.corrotto`, `livello sconosciuto: ${m.corrotto.livello}`);
        for (const x of m.corrotto.minori ?? []) if (!minori.includes(x)) err(F, `${k}.moduli.corrotto`, `Manifestazione minore sconosciuta: ${x}`);
        for (const x of m.corrotto.maggiori ?? []) if (!maggiori.includes(x)) err(F, `${k}.moduli.corrotto`, `Manifestazione maggiore sconosciuta: ${x}`);
      }
    }
  });
  // tabelle casuali
  const idAmmessi = {
    base: basi, mutazione: mut, corruzione: livelli, manifestazione_minore: minori, manifestazione_maggiore: maggiori, equipaggiamento: fasce,
  };
  for (const [nome, t] of Object.entries(b.tabelle ?? {})) {
    const k = `tabelle.${nome}`;
    const facce = Number(/^d(\d+)$/.exec(t?.dado ?? '')?.[1]);
    if (!facce) { err(F, `${k}.dado`, 'dado come «d20»'); continue; }
    let atteso = 1;
    for (const [i, r] of (t.righe ?? []).entries()) {
      if (r?.da !== atteso || !(r.a >= r.da)) err(F, `${k}.righe[${i}]`, `intervallo che parte da ${atteso}`);
      atteso = (r?.a ?? atteso) + 1;
      if (idAmmessi[nome] && !idAmmessi[nome].includes(r?.id)) err(F, `${k}.righe[${i}].id`, `«${r?.id}» non è nei dati`);
    }
    if (atteso !== facce + 1) err(F, k, `le righe non coprono le ${facce} facce del ${t.dado}`);
  }
}

// Durata degli incantesimi (incantesimi.json → meccanica.durata, tools/durate_incantesimi.mjs; «Lancia!» registra le
// durate in Round come le Tecniche, src/durate-incantesimi.js): tipo noto, colonne presenti in ogni versione, valori
// riconosciuti («N RND», «N minuti», «N ore», «Istantanea», «—»).
const TIPI_DURATA_INCANTESIMO = ['durata', 'istantanea', 'procedura', 'condizione'];
const VALORE_DURATA = /^(\d+ (RND|min|minuti|minuto|ora|ore|giorno|giorni|anno|anni)|Istantanea|Istantanea con risposta|—)$/;
function validaDurateIncantesimi(dati, err) {
  const F = 'incantesimi';
  (dati.incantesimi?.incantesimi ?? []).forEach((inc, i) => {
    const d = inc?.meccanica?.durata;
    const k = `incantesimi[${i}] (${inc?.nome}).meccanica.durata`;
    if (!isOggetto(d)) { err(F, k, 'manca la durata (tools/durate_incantesimi.mjs)'); return; }
    if (!TIPI_DURATA_INCANTESIMO.includes(d.tipo)) { err(F, `${k}.tipo`, `uno fra ${TIPI_DURATA_INCANTESIMO.join(', ')}`); return; }
    const colonne = [d.colonna, d.concentrazione, ...(d.modalita ?? []).map((m) => m?.colonna)].filter(Boolean);
    if (d.tipo === 'durata' && !colonne.length) err(F, k, 'una durata senza colonna');
    (d.modalita ?? []).forEach((m, j) => { if (!isTesto(m?.id) || !isTesto(m?.nome) || !isTesto(m?.colonna)) err(F, `${k}.modalita[${j}]`, 'id, nome e colonna'); });
    for (const v of inc.versioni ?? []) for (const c of colonne) {
      if (!(c in v)) err(F, k, `colonna «${c}» assente in una versione`);
      else if (!VALORE_DURATA.test(String(v[c]).trim())) err(F, k, `«${c}» = «${v[c]}»: valore non riconosciuto`);
    }
  });
}

// Veicoli (veicoli.json, Manuale dei Veicoli 0.2): regole dei cap. 1–7 e profili dei mezzi. La PS Integrità per
// Qualità non si duplica qui: ogni profilo deve riportare quella della sua Qualità in regole.json → integrita.
/**
 * Lotto 213: **il conto dei mezzi del Manuale dei Veicoli si dichiara e deve tornare coi dati** (come 342 = 310 + 32, 493, 218, 90).
 * Ogni mezzo del manuale è un profilo del catalogo oppure è dichiarato in `fuori_catalogo` con il motivo e ciò che servirebbe: un'astronave
 * che resta fuori senza che nessuno sappia perché è proprio quello che questo controllo vieta. Ogni profilo con una provenienza dichiara l'edizione
 * di ciascun campo; un campo di un'edizione diversa da quella corrente ha il suo motivo scritto, e il numero deve tornare.
 */
function validaCorpusVeicoli(dati, err) {
  const F = 'veicoli';
  const v = dati.veicoli;
  const C = v.corpus;
  if (C === undefined) return;
  if (!isOggetto(C)) return err(F, 'corpus', 'il conto dei mezzi del manuale, dichiarato (lotto 213)');
  if (!isTesto(C.edizione)) err(F, 'corpus.edizione', 'l’edizione del Manuale dei Veicoli da cui vengono i profili');
  const profili = v.profili ?? [];
  const FC = v.fuori_catalogo;
  if (!isOggetto(FC) || !Array.isArray(FC.mezzi) || !FC.mezzi.length) err(F, 'fuori_catalogo', 'i mezzi del manuale senza un profilo (le astronavi dei capitoli 14 e 15), dichiarati uno per uno');
  else {
    for (const [i, m] of FC.mezzi.entries()) if (!isTesto(m?.id) || !isTesto(m?.nome) || !isTesto(m?.paragrafo)) err(F, `fuori_catalogo.mezzi[${i}]`, 'id, nome e paragrafo del mezzo');
    if (!isTesto(FC.motivo)) err(F, 'fuori_catalogo.motivo', 'perché i mezzi restano fuori dal catalogo: senza il motivo restano fuori in silenzio');
    if (!Array.isArray(FC.servirebbe) || FC.servirebbe.length < 3 || !FC.servirebbe.every(isTesto)) err(F, 'fuori_catalogo.servirebbe', 'che cosa servirebbe perché l’app sappia tenerli (almeno tre voci, ciascuna un testo)');
    const id = new Set(profili.map((p) => p.id));
    for (const m of FC.mezzi) if (id.has(m.id)) err(F, 'fuori_catalogo', `«${m.id}» è sia un profilo sia fuori catalogo`);
    if (C.fuori_catalogo !== FC.mezzi.length) err(F, 'corpus.fuori_catalogo', `dichiarati ${C.fuori_catalogo} mezzi fuori catalogo, ne risultano ${FC.mezzi.length}`);
  }
  if (C.profili !== profili.length) err(F, 'corpus.profili', `dichiarati ${C.profili} profili, nei dati ne risultano ${profili.length}`);
  if (isOggetto(FC) && Array.isArray(FC.mezzi) && C.mezzi_nel_manuale !== profili.length + FC.mezzi.length) {
    err(F, 'corpus.mezzi_nel_manuale', `il conto non torna: ${profili.length} profili + ${FC.mezzi.length} fuori catalogo = ${profili.length + FC.mezzi.length}, ma i mezzi dichiarati nel manuale sono ${C.mezzi_nel_manuale}`);
  }
  if (!isTesto(C.non_letti)) err(F, 'corpus.non_letti', 'che cosa il lettore non legge: un conto senza il suo limite non si può ricontrollare');
  let indietro = 0; const senzaMotivo = [];
  const motivi = new Map((C.motivi_indietro ?? []).map((m) => [`${m.profilo}.${m.campo}`, m]));
  for (const p of profili) {
    const campi = p._edizione?.campi;
    if (campi === undefined) continue; // moto e furgone dichiarano la loro edizione con `fonte_edizione` (lotto 209)
    if (!isOggetto(campi) || !Object.keys(campi).length) { err(F, `${p.id}._edizione`, 'provenienza vuota: o campi letti o niente'); continue; }
    for (const [k, ed] of Object.entries(campi)) {
      if (!isTesto(ed)) { err(F, `${p.id}._edizione.campi.${k}`, 'edizione mancante'); continue; }
      if (ed !== C.edizione) { indietro++; if (!isTesto(motivi.get(`${p.id}.${k}`)?.motivo)) senzaMotivo.push(`${p.id}.${k}`); }
    }
  }
  if (C.campi_indietro !== indietro) err(F, 'corpus.campi_indietro', `dichiarati ${C.campi_indietro} campi indietro, nei dati ne risultano ${indietro}`);
  for (const k of senzaMotivo) err(F, `corpus.motivi_indietro.${k}`, `il campo ${k} è di un’edizione precedente: il motivo va scritto`);
  const lettiDichiarati = isOggetto(C.campi_letti) ? Object.values(C.campi_letti).reduce((a, b) => a + (isIntero(b) ? b : 0), 0) : 0;
  const lettiVeri = profili.reduce((n, p) => n + Object.keys(p._edizione?.campi ?? {}).length, 0);
  if (lettiDichiarati !== lettiVeri) err(F, 'corpus.campi_letti', `dichiarati ${lettiDichiarati} campi letti, nei profili ne risultano ${lettiVeri}: un conto su zero campi non prova niente`);
  if (lettiVeri === 0) err(F, 'corpus.campi_letti', 'nessun campo letto dal manuale: il conto non prova niente');
}

function validaVeicoli(dati, err) {
  const F = 'veicoli';
  const v = dati.veicoli;
  const S = ['corpo', 'propulsione', 'motore'];
  // §1.2: Pilotare su INT, nessuna Prova per la guida ordinaria
  if (v.pilotare?.abilita !== 'Pilotare') err(F, 'pilotare.abilita', '«Pilotare» atteso (§1.2)');
  if (!(dati.abilita?.abilita ?? []).some((a) => a.nome === 'Pilotare' && a.caratteristica === v.pilotare?.caratteristica)) {
    err(F, 'pilotare.caratteristica', `l’Abilità Pilotare di abilita.json non usa ${v.pilotare?.caratteristica} (§1.2: INT)`);
  }
  // mappa di battaglia (fase 2, lotto 5): immagine e muso del token, rotazione a 90°, posti dal profilo
  if (v.mappa?.rotazione_gradi !== 90) err(F, 'mappa.rotazione_gradi', '90 atteso (i veicoli si girano a passi di 90°)');
  for (const k of ['salire_azioni', 'scendere_azioni']) if (v.mappa?.[k] !== null && !(Number.isInteger(v.mappa?.[k]) && v.mappa[k] >= 0)) err(F, `mappa.${k}`, 'null (A.145, da definire) o un numero di Azioni');
  for (const [i, p] of (v.profili ?? []).entries()) {
    if (p.mappa === undefined) continue;
    if (!/^img\/[\w./-]+\.(png|webp|jpg)$/.test(p.mappa?.immagine ?? '')) err(F, `profili[${i}].mappa.immagine`, 'percorso di un’immagine in img/ (png, webp o jpg)');
    if (!['s', 'o', 'n', 'e'].includes(p.mappa?.muso_immagine)) err(F, `profili[${i}].mappa.muso_immagine`, 's, o, n o e (dove punta il muso nell’immagine)');
  }
  // §1.4: MAN da −2 a +2, una fascia per valore
  const man = v.manovrabilita;
  if (!Array.isArray(man?.fasce) || man.fasce.length !== 5) err(F, 'manovrabilita.fasce', 'cinque fasce da +2 a −2 attese (§1.4)');
  else {
    const valori = man.fasce.map((f) => f.man);
    if (valori.join() !== '2,1,0,-1,-2') err(F, 'manovrabilita.fasce', `valori da +2 a −2 attesi, trovati ${valori.join(', ')}`);
    for (const [i, f] of man.fasce.entries()) if (!isTesto(f.nome)) err(F, `manovrabilita.fasce[${i}].nome`, 'nome mancante');
  }
  // §2.1 e §3.1: quattro andature, moltiplicatore e penalità a Pilotare e agli attacchi
  const A = v.andature?.elenco;
  if (!Array.isArray(A) || A.length !== 4) err(F, 'andature.elenco', 'quattro andature attese: Fermo, Controllata, Veloce, Massima (§2.1)');
  else {
    if (A.map((x) => x.id).join() !== 'fermo,controllata,veloce,massima') err(F, 'andature.elenco', 'ordine atteso: fermo, controllata, veloce, massima');
    for (const [i, x] of A.entries()) {
      const k = `andature.elenco[${i}] (${x?.nome})`;
      if (!isIntero(x?.moltiplicatore) || x.moltiplicatore !== i) err(F, `${k}.moltiplicatore`, `${i} atteso (MOV ×${i})`);
      for (const c of ['pilotare', 'attacco_da_bordo', 'attacco_contro']) {
        if (!isIntero(x?.[c]) || x[c] > 0) err(F, `${k}.${c}`, 'modificatore intero ≤ 0 atteso (§2.1, §3.1)');
      }
    }
  }
  // §2.4: manovre complesse, con la penalità propria e l'andatura di riferimento
  const RIF = ['mantenuta', 'iniziale', 'da_raggiungere'];
  for (const [i, m] of (v.manovre?.elenco ?? []).entries()) {
    const k = `manovre.elenco[${i}] (${m?.nome})`;
    if (!isTesto(m?.id) || !isTesto(m?.nome)) err(F, k, 'id e nome mancanti');
    if (!isIntero(m?.va) || m.va > 0) err(F, `${k}.va`, 'penalità intera ≤ 0 attesa');
    if (!RIF.includes(m?.andatura_di_riferimento)) err(F, `${k}.andatura_di_riferimento`, `uno fra ${RIF.join(', ')} (§2.4)`);
    if (!isTesto(m?.effetto)) err(F, `${k}.effetto`, 'effetto del successo mancante');
  }
  if (!Array.isArray(v.manovre?.esiti) || v.manovre.esiti.length !== 4) err(F, 'manovre.esiti', 'quattro esiti attesi (§2.5)');
  // §4.1 e §4.4: tre strutture e i loro stati, con le soglie di 1/3 e 2/3
  const st = v.strutture;
  if ((st?.elenco ?? []).map((x) => x.id).join() !== S.join()) err(F, 'strutture.elenco', `le tre strutture del §4.1: ${S.join(', ')}`);
  const stati = st?.stati ?? [];
  if (stati.length !== 5) err(F, 'strutture.stati', 'cinque stati attesi: integro, operativo, colpito, danneggiato, rotto (§4.4)');
  for (const [i, s] of stati.entries()) {
    const k = `strutture.stati[${i}] (${s?.nome})`;
    if (!isOggetto(s?.penalita)) { err(F, `${k}.penalita`, 'penalità per struttura attese'); continue; }
    for (const x of S) {
      const p = s.penalita[x];
      if (p !== null && (!isIntero(p) || p > 0)) err(F, `${k}.penalita.${x}`, 'intero ≤ 0, oppure null se la struttura è fuori uso');
    }
  }
  if (st?.solo_penalita_peggiore !== true) err(F, 'strutture.solo_penalita_peggiore', 'true atteso (§4.4: si applica soltanto la peggiore)');
  if ((st?.elenco ?? []).find((x) => x.id === 'propulsione')?.va_a_zero !== -8) err(F, 'strutture.elenco', 'Propulsione a 0 PI: −8 VA, eccezione del §4.4');
  // §4.2: localizzazione con 1d20, righe contigue che coprono le 20 facce
  const L = v.localizzazione;
  if (L?.dado !== '1d20') err(F, 'localizzazione.dado', '«1d20» atteso (§4.2)');
  let atteso = 20;
  for (const [i, r] of (L?.righe ?? []).entries()) {
    const k = `localizzazione.righe[${i}]`;
    if (r?.a !== atteso || !(r.da <= r.a)) err(F, k, `intervallo che finisce a ${atteso} (le righe scendono da 20 a 1)`);
    atteso = (r?.da ?? atteso) - 1;
    if (![...S, 'occupanti'].includes(r?.bersaglio)) err(F, `${k}.bersaglio`, `uno fra ${[...S, 'occupanti'].join(', ')}`);
    if (!isIntero(r?.accurata_va) || r.accurata_va > 0) err(F, `${k}.accurata_va`, 'penalità intera ≤ 0 per la selezione accurata');
  }
  if (atteso !== 0) err(F, 'localizzazione.righe', 'le righe non coprono le 20 facce del d20');
  if (!S.includes(L?.occupanti_non_esposti)) err(F, 'localizzazione.occupanti_non_esposti', 'struttura colpita quando nessun occupante è esposto (§4.2: Motore)');
  // §4.3: conversione del danno in PI, PS e Corazzato
  const D = v.danno;
  if (!isIntero(D?.danni_per_pi) || D.danni_per_pi < 1) err(F, 'danno.danni_per_pi', 'intero ≥ 1 atteso (§4.3: 1 PI ogni 5 danni o frazione)');
  if (D?.ps_per_colpo_e_struttura !== 1) err(F, 'danno.ps_per_colpo_e_struttura', '1 atteso (§4.3: una sola PS per struttura e per colpo)');
  if (D?.ps_riuscita !== 'dimezza_per_eccesso') err(F, 'danno.ps_riuscita', '«dimezza_per_eccesso» atteso (§4.3)');
  if (D?.ps_minimo_pi !== 1) err(F, 'danno.ps_minimo_pi', '1 atteso (§4.3: minimo 1 se esiste una perdita potenziale)');
  if (D?.corazzato_dopo_ps !== true) err(F, 'danno.corazzato_dopo_ps', 'true atteso (§4.3: Corazzato riduce dopo la PS)');
  if (JSON.stringify(D?.ar_per_natura) !== JSON.stringify(dati.regole?.danno_applicato?.ar_per_natura)) {
    err(F, 'danno.ar_per_natura', 'deve coincidere con regole.json → danno_applicato.ar_per_natura (§4.3: stessa regola dei personaggi)');
  }
  // l'esempio del manuale è un test dei dati: 5 PI potenziali e Corazzato 2 → 1 con PS riuscita, 3 con PS fallita
  const E = D?.esempio;
  if (E) {
    const riuscita = Math.max(0, Math.ceil(E.pi_potenziali / 2) - E.corazzato);
    const fallita = Math.max(0, E.pi_potenziali - E.corazzato);
    if (riuscita !== E.ps_riuscita_pi) err(F, 'danno.esempio.ps_riuscita_pi', `${riuscita} atteso dalla procedura del §4.3`);
    if (fallita !== E.ps_fallita_pi) err(F, 'danno.esempio.ps_fallita_pi', `${fallita} atteso dalla procedura del §4.3`);
  }
  // §5.1 e §5.4: collisioni e caduta, un dado ogni N Q
  const C = v.collisioni;
  if (!isIntero(C?.q_per_dado) || C.q_per_dado < 1) err(F, 'collisioni.q_per_dado', 'intero ≥ 1 atteso (§5.1: 1d6 ogni 10 Q o frazione)');
  if (!S.includes(C?.struttura_predefinita)) err(F, 'collisioni.struttura_predefinita', 'struttura colpita di norma (§5.1: Corpo principale)');
  const FORMULE = ['andatura_in_movimento', 'somma', 'differenza', 'maggiore'];
  for (const [i, r] of (C?.riferimento ?? []).entries()) {
    if (!FORMULE.includes(r?.formula)) err(F, `collisioni.riferimento[${i}].formula`, `una fra ${FORMULE.join(', ')} (§5.1)`);
  }
  if (!isIntero(C?.caduta?.q_per_dado) || C.caduta.q_per_dado < 1) err(F, 'collisioni.caduta.q_per_dado', 'intero ≥ 1 atteso (§5.4: 1d6 ogni 2 Q completi)');
  if (C?.caduta?.ar_riduce !== false) err(F, 'collisioni.caduta.ar_riduce', 'false atteso (§5.4: l’AR non riduce il danno da caduta)');
  if (C?.occupanti?.armatura_personale_riduce !== false) err(F, 'collisioni.occupanti.armatura_personale_riduce', 'false atteso (§5.2)');
  if (C?.occupanti?.salvezza !== 'Tempra' || C?.occupanti?.espulsione_salvezza !== 'Riflessi') {
    err(F, 'collisioni.occupanti', 'Tempra riduce il danno, Riflessi decide l’espulsione (§5.2, §5.3)');
  }
  const O = C?.occupanti?.esempio;
  if (O) {
    const dopoCintura = Math.ceil(O.danno / 2);
    if (dopoCintura !== O.dopo_cintura) err(F, 'collisioni.occupanti.esempio.dopo_cintura', `${dopoCintura} atteso (cintura: dimezza per eccesso)`);
    if (Math.ceil(dopoCintura / 2) !== O.dopo_tempra) err(F, 'collisioni.occupanti.esempio.dopo_tempra', `${Math.ceil(dopoCintura / 2)} atteso (Tempra: dimezza per eccesso)`);
  }
  // §6.3: lo Speronamento è un attacco, quindi senza MAN e senza penalità propria
  if (v.speronamento?.man !== false) err(F, 'speronamento.man', 'false atteso (§1.4, §6.3: MAN non modifica questo attacco)');
  if (v.speronamento?.penalita_propria !== 0) err(F, 'speronamento.penalita_propria', '0 atteso (§6.3: nessuna penalità fissa propria)');
  if (v.speronamento?.moltiplicatore_magistrale !== dati.regole?.magistrale?.raddoppio) {
    err(F, 'speronamento.moltiplicatore_magistrale', 'deve coincidere con regole.json → magistrale.raddoppio (§1.6)');
  }
  // §7.1: riparazione, un'ora e una Prova di Tecnologia; gli esiti vanno da +2 a −1 PI
  const RIP = v.riparazione;
  if (RIP?.abilita !== 'Tecnologia') err(F, 'riparazione.abilita', '«Tecnologia» atteso (§7.1)');
  if (RIP?.minuti !== 60) err(F, 'riparazione.minuti', '60 atteso (§7.1: 1 ora)');
  if ((RIP?.esiti ?? []).map((x) => x.pi).join() !== '2,1,0,-1') err(F, 'riparazione.esiti', 'PI attesi: Magistrale 2, Successo 1, Fallimento 0, Maldestro −1 (§7.1)');
  // §7.4: Sovraccarico Tecnico, 1 PI speso e almeno 2 nella riserva
  const SO = v.sovraccarico_tecnico;
  if (SO?.pi_spesi !== 1 || SO?.pi_minimi_richiesti !== 2) err(F, 'sovraccarico_tecnico', '1 PI speso e almeno 2 PI nella riserva (§7.4)');
  for (const [i, r] of (SO?.riserve ?? []).entries()) {
    if (![...S, 'oggetto'].includes(r?.struttura)) err(F, `sovraccarico_tecnico.riserve[${i}].struttura`, `una fra ${[...S, 'oggetto'].join(', ')}`);
  }
  const SP = v.spinta_al_limite?.prova_alla_scadenza;
  if (!S.includes(SP?.struttura) || SP?.fallimento_pi !== 1 || SP?.maldestro_pi !== 2) {
    err(F, 'spinta_al_limite.prova_alla_scadenza', 'Motore, 1 PI col fallimento e 2 col Maldestro (§7.4)');
  }
  // profili dei mezzi (§9, §10)
  const qualita = dati.regole?.integrita?.ps_per_qualita ?? {};
  // lotto 277: le dotazioni di squadra (§18.2): ogni voce è nel catalogo e il costo non si riscrive
  for (const [id, d] of Object.entries(v.dotazioni_squadra ?? {})) {
    if (id.startsWith('_')) continue;
    for (const x of d?._doppioni ?? []) err(F, `dotazioni_squadra.${id}.${x}`, 'scritto in due posti: il costo viene dal catalogo (quantità × prezzo)');
    (d?.voci ?? []).forEach((x, j) => {
      const k = `dotazioni_squadra.${id}.voci[${j}] (${x?.nome})`;
      if (!isTesto(x?.nome) || !isIntero(x?.quantita) || x.quantita < 1) err(F, k, 'nome e quantità intera ≥ 1 attesi');
      if (!voceCatalogo(x?.rif, dati)) err(F, `${k}.rif`, `«${x?.rif}» non è nel catalogo`);
      else if (typeof x.costo_cr !== 'number') err(F, `${k}.rif`, 'la voce del catalogo non ha un prezzo');
      if (typeof x?.peso_kg !== 'number' || x.peso_kg < 0) err(F, `${k}.peso_kg`, 'peso della riga atteso');
    });
  }
  const ids = new Set();
  (v.profili ?? []).forEach((p, i) => {
    const k = `profili[${i}] (${p?.nome})`;
    if (!isTesto(p?.id) || !isTesto(p?.nome)) err(F, k, 'id e nome mancanti');
    else if (ids.has(p.id)) err(F, `${k}.id`, `id «${p.id}» ripetuto`);
    else ids.add(p.id);
    // lotto 276: ciò che viene dal catalogo o dai formati non si riscrive nel profilo (src/veicoli-risolvi.js)
    for (const x of p?._doppioni ?? []) err(F, `${k}.${x}`, 'scritto in due posti: viene già dal catalogo delle armi, dai formati degli accumulatori o dal calcolo');
    if (p?.dotazione_squadra !== undefined && !isOggetto(v.dotazioni_squadra?.[p.dotazione_squadra])) err(F, `${k}.dotazione_squadra`, `«${p.dotazione_squadra}» non è in dotazioni_squadra`);
    for (const [dove, a] of [['alimentazione', p?.alimentazione], ['supporto_vitale.verde', p?.supporto_vitale?.verde]]) {
      if (a?.formato && !v.formati_energia?.[a.formato]) err(F, `${k}.${dove}.formato`, `«${a.formato}» non è in formati_energia`);
    }
    for (const [j, a] of (p?.armi ?? []).entries()) {
      if (a?.dal_catalogo && !voceCatalogo(a.rif, dati)) err(F, `${k}.armi[${j}].rif`, `«${a.rif}» non è nel catalogo delle armi`);
    }
    // Veicoli 0.10 (§9.1, §10): energia in cariche, mai in Lx; km a carica; aria a parte; capacità di prima per la conversione (A.193)
    if (p?.alimentazione !== undefined) {
      const a = p.alimentazione;
      for (const x of ['capacita_lx', 'erogazione_lx_h', 'consumo_lx_km', 'consumo_fermo_lx_h']) if (a?.[x] !== undefined) err(F, `${k}.alimentazione.${x}`, 'l’energia dei veicoli si conta in cariche (Veicoli 0.10), non in Lx');
      if (!isIntero(a?.cariche) || a.cariche < 1) err(F, `${k}.alimentazione.cariche`, 'intero ≥ 1 atteso (cariche dell’accumulatore installato)');
      if (!isIntero(a?.km_per_carica) || a.km_per_carica < 1) err(F, `${k}.alimentazione.km_per_carica`, 'intero ≥ 1 atteso (chilometri per carica)');
      else if (isIntero(a?.cariche) && a.autonomia_km !== a.cariche * a.km_per_carica) err(F, `${k}.alimentazione.autonomia_km`, `${a.cariche * a.km_per_carica} atteso (cariche × km a carica)`);
      if (!isIntero(a?.ricarica_cr_per_carica) || !isIntero(a?.ricarica_minuti_per_carica)) err(F, `${k}.alimentazione`, 'ricarica_cr_per_carica e ricarica_minuti_per_carica interi attesi');
      // lotto 209: un profilo nato dopo la conversione in cariche (motocicletta e furgone, Veicoli 0.19) non ha mai avuto Lx salvati
      if (p.senza_energia_precedente !== true && (!isOggetto(p.energia_precedente) || !isIntero(p.energia_precedente.rosso_lx) || p.energia_precedente.rosso_lx < 1)) err(F, `${k}.energia_precedente.rosso_lx`, 'capacità di prima in Lx attesa (A.193), per convertire le riserve salvate');
    }
    if (p?.supporto_vitale !== undefined) {
      const sv = p.supporto_vitale;
      if (!isIntero(sv?.verde?.cariche) || !isIntero(sv?.verde?.carica_per_giorno) || sv.verde.carica_per_giorno < 1) err(F, `${k}.supporto_vitale.verde`, 'cariche e carica_per_giorno interi attesi (una carica per giorno di utilizzo)');
      const ar = sv?.aria;
      if (!isIntero(ar?.bombole) || !isIntero(ar?.ore_per_bombola) || ar.ore_massime !== ar.bombole * ar.ore_per_bombola) err(F, `${k}.supporto_vitale.aria`, 'ore_massime = bombole × ore_per_bombola attese (Scout 0.6: tre bombole da 8 ore = 24)');
      // lotto 237: come per il Rosso qui sopra, un profilo nato dopo la conversione in cariche non ha mai avuto
      // Lx salvati, quindi non c'è nulla da convertire (A.193). Senza questa riga lo Scout T4 — profilo nuovo, di cui
      // non esiste nessun esemplare — avrebbe dovuto dichiarare una capacità di prima inventata.
      if (p.senza_energia_precedente !== true && !isIntero(p.energia_precedente?.verde_lx)) err(F, `${k}.energia_precedente.verde_lx`, 'capacità di prima del Verde in Lx attesa (A.193)');
    }
    if (!isIntero(p?.mov_q) || p.mov_q < 1) err(F, `${k}.mov_q`, 'MOV intero ≥ 1 atteso');
    if (!isIntero(p?.man) || p.man < -2 || p.man > 2) err(F, `${k}.man`, 'MAN intero fra −2 e +2');
    // la PS Integrità viene dalla Qualità (regole.json → integrita): nel profilo si ricopia, e deve coincidere
    const ps = qualita[p?.qualita];
    if (ps === undefined) err(F, `${k}.qualita`, `«${p?.qualita}» non è una Qualità di regole.json → integrita.ps_per_qualita`);
    else if (p.ps_integrita !== ps) err(F, `${k}.ps_integrita`, `${ps} atteso per la Qualità ${p.qualita} (regole.json → integrita.ps_per_qualita)`);
    if (!isIntero(p?.ar?.totale) || p.ar.totale < 0) err(F, `${k}.ar.totale`, 'AR intera ≥ 0 attesa');
    if (!isIntero(p?.ar?.magica) || p.ar.magica < 0 || p.ar.magica > p?.ar?.totale) err(F, `${k}.ar.magica`, 'componente magica fra 0 e l’AR totale');
    if (!isIntero(p?.corazzato) || p.corazzato < 0) err(F, `${k}.corazzato`, 'Corazzato intero ≥ 0 atteso');
    for (const s of S) {
      if (!isIntero(p?.pi?.[s]) || p.pi[s] < 1) err(F, `${k}.pi.${s}`, 'PI massimi interi ≥ 1 attesi (§4.1)');
    }
    if (p?.equipaggio && p.equipaggio.posti !== (p.equipaggio.conducente ?? 0) + (p.equipaggio.passeggeri ?? 0)) {
      err(F, `${k}.equipaggio.posti`, `${(p.equipaggio.conducente ?? 0) + (p.equipaggio.passeggeri ?? 0)} atteso (conducente + passeggeri)`);
    }
    // armi di bordo: l'Abilità esiste e il profilo dice chi le usa
    (p?.armi ?? []).forEach((a, j) => {
      const ka = `${k}.armi[${j}] (${a?.nome})`;
      if (!isTesto(a?.nome)) err(F, ka, 'nome mancante');
      if (!(dati.abilita?.abilita ?? []).some((x) => x.nome === a?.abilita)) err(F, `${ka}.abilita`, `«${a?.abilita}» non è un'Abilità esistente (§3.1)`);
      if (!isTesto(a?.operatore)) err(F, `${ka}.operatore`, 'chi usa l’arma (§3.1: operatore, postazione, arco di tiro)');
      // lotto 210: il settore di tiro è strutturato (gradi e orientamento), non solo testo; senza centro dichiarato dal manuale lo dice
      if (a?.arco_di_tiro !== undefined) {
        const ar = a.arco;
        if (!isOggetto(ar) || !isIntero(ar.gradi) || ar.gradi < 1 || ar.gradi > 360) err(F, `${ka}.arco.gradi`, 'intero fra 1 e 360 atteso (settore di tiro, lotto 210)');
        else if (![null, 'libero', 'frontale'].includes(ar.orientamento ?? null)) err(F, `${ka}.arco.orientamento`, 'null, «libero» o «frontale» attesi');
        else if (ar.gradi < 360 && (ar.orientamento ?? null) === null && !isTesto(ar.da_definire)) err(F, `${ka}.arco.da_definire`, 'un settore sotto i 360° senza centro dichiarato deve dire quale domanda lo definisce (A.n)');
      }
      if (!isTesto(a?.danno)) err(F, `${ka}.danno`, 'danno mancante');
    });
    // rinforzi di una struttura (Copriruote di Petra): struttura esistente e numeri coerenti
    (p?.rinforzi ?? []).forEach((r, j) => {
      const kr = `${k}.rinforzi[${j}] (${r?.nome})`;
      if (!S.includes(r?.struttura)) err(F, `${kr}.struttura`, `una fra ${S.join(', ')}`);
      if (!isIntero(r?.pi_per_pezzo) || r.pi_per_pezzo < 1) err(F, `${kr}.pi_per_pezzo`, 'PI per pezzo interi ≥ 1');
      if ((r?.installati ?? 0) + (r?.ricambi ?? 0) !== r?.complessivi) err(F, `${kr}.complessivi`, 'installati + ricambi devono fare i complessivi');
      if (r?.protezione_iniziale_pi !== (r?.installati ?? 0) * (r?.pi_per_pezzo ?? 0)) {
        err(F, `${kr}.protezione_iniziale_pi`, `${(r?.installati ?? 0) * (r?.pi_per_pezzo ?? 0)} atteso (installati × PI per pezzo)`);
      }
      if (r?.pi_nelle_scorte !== (r?.ricambi ?? 0) * (r?.pi_per_pezzo ?? 0)) {
        err(F, `${kr}.pi_nelle_scorte`, `${(r?.ricambi ?? 0) * (r?.pi_per_pezzo ?? 0)} atteso (ricambi × PI per pezzo)`);
      }
      if (r?.aumenta_pi_massimi !== false) err(F, `${kr}.aumenta_pi_massimi`, 'false atteso: i rinforzi non aumentano i PI massimi della struttura');
    });
  });
  if (!ids.has('autovettura-civile') || !ids.has('asa-scout-mk4')) err(F, 'profili', 'i due profili del manuale: autovettura-civile (§9) e asa-scout-mk4 (§10)');
}

/**
 * Galleria (data/galleria.json, N1 del 13/10/2026): i parametri della cartella galleria/ e della tab del master.
 * Un numero sbagliato qui farebbe rifiutare ogni immagine o manderebbe l'originale ai tablet.
 */
// Modelli PNG generici Classe / Grado / EQ (data/png_generici.json, Mostri 0.67, Direttore 0.51 §§9.6–9.6.2):
// venticinque modelli, sei Gradi ciascuno, EQ 0–5, tabelle dei PX 6 × 6, armamenti con dado valido, 24 Abilità con
// sei valori, ogni arma dei pronti nella tabella degli armamenti o fra gli alias **dichiarati con il motivo**.
//
// Lotto 197: il controllo conta i modelli e le righe di Grado, e non passa se ne vede meno di venticinque e
// centocinquanta. Un invariante verde su zero voci è il difetto che ci ha ingannato tre volte (lotti 189, 191, 192).
function validaPngGenerici(dati, err) {
  const F = 'png_generici';
  const p = dati.png_generici;
  const GR = ['I', 'II', 'III', 'IV', 'V', 'VI'];
  if (!isTesto(p.versione_manuale)) err(F, 'versione_manuale', 'testo mancante');
  if (JSON.stringify(p.gradi) !== JSON.stringify(GR)) err(F, 'gradi', 'servono i sei Gradi I–VI nell’ordine');
  if (!Array.isArray(p.eq) || p.eq.length !== 6 || !p.eq.every((e, i) => e?.eq === i && isTesto(e?.nome))) err(F, 'eq', 'sei livelli di EQ da 0 a 5, ciascuno con il nome');
  for (const g of GR) {
    const r = p.px?.[g];
    if (!Array.isArray(r) || r.length !== 6 || !r.every((x, i) => isIntero(x) && x > 0 && (i === 0 || x > r[i - 1]))) err(F, `px.${g}`, 'sei PX crescenti, uno per EQ');
  }
  // i livelli delle tre progressioni (Direttore §9.6.2): Specializzazioni 1/4/8/12/16/20, Maestrie 2/6/10/14/18,
  // Talenti Liberi ai nove livelli dispari dal 3 al 19
  const LIV = { specializzazioni: [1, 4, 8, 12, 16, 20], maestrie: [2, 6, 10, 14, 18], talenti_liberi: [3, 5, 7, 9, 11, 13, 15, 17, 19] };
  for (const [k, v] of Object.entries(LIV)) if (JSON.stringify(p.livelli_acquisizioni?.[k]) !== JSON.stringify(v)) err(F, `livelli_acquisizioni.${k}`, `i livelli del §9.6.2 sono ${v.join(', ')}`);
  const DADO = /^\d+d\d+$/;
  const tipi = new Set();
  for (const [i, a] of (p.armamenti ?? []).entries()) {
    if (!isTesto(a?.tipo) || !DADO.test(a?.dado ?? '') || !isIntero(a?.mani) || a.mani < 0) err(F, `armamenti[${i}]`, 'tipo, dado (NdM) e mani interi');
    if (a?.q !== null && (!isIntero(a?.q) || a.q < 1)) err(F, `armamenti[${i}].q`, 'portata o gittata in Q (intero ≥ 1) o null');
    if (a?.q > 1 && !(Array.isArray(a.modalita) && a.modalita.length && a.modalita.every((m) => dati.regole?.modalita_di_fuoco?.[m] !== undefined))) err(F, `armamenti[${i}].modalita`, 'un’arma a distanza ha modalità di fuoco note (regole.json → modalita_di_fuoco)');
    tipi.add(a?.tipo);
  }
  // un alias d'arma vale solo se dichiara la riga, il motivo e la domanda aperta (come `snt_eccezione`): un alias
  // senza motivo è una svista, non una scelta
  for (const [nome, a] of Object.entries(p.alias_armi ?? {})) {
    if (!isTesto(a?.riga) || !tipi.has(a.riga)) err(F, `alias_armi.${nome}.riga`, 'la riga della tabella degli armamenti a cui l’alias rimanda');
    if (!isTesto(a?.motivo) || a.motivo.length < 30) err(F, `alias_armi.${nome}.motivo`, 'un alias senza il motivo scritto è una svista: scriverlo');
    if (!/^A\.\d+$/.test(a?.domanda ?? '')) err(F, `alias_armi.${nome}.domanda`, 'il numero della domanda aperta (A.n)');
  }
  const armaNota = (x) => tipi.has(x) || p.alias_armi?.[x] !== undefined;
  const nomiAb = new Set((dati.abilita?.abilita ?? []).map((a) => a.nome));
  const classi = p.classi;
  if (!isOggetto(classi) || Object.keys(classi).length < 1) { err(F, 'classi', 'almeno un modello'); return; }
  const CAR = ['FOR', 'DES', 'COS', 'INT', 'SAG', 'CAR'];
  const CATEG = ['S', 'P', 'G', 'N'];
  const comp = dati.regole?.competenze?.categorie;
  let modelli = 0; let righeGrado = 0; let voci = 0;
  for (const [id, c] of Object.entries(classi)) {
    const K = `classi.${id}`;
    modelli += 1;
    if (!isTesto(c?.nome) || !isTesto(c?.categoria)) err(F, K, 'nome e categoria');
    if (c?.sistema_salute !== 'PV_e_Ferite') err(F, `${K}.sistema_salute`, 'i modelli completi tengono PV e Ferite ordinari, senza il +30% dei mostri (Direttore §9.6.2, §9.9)');
    // il profilo delle categorie: 4 S, 7 P, 9 G, 4 N e le 24 Abilità distinte (Giocatore 0.62 §2.3, lotto 192)
    for (const cat of CATEG) {
      const lista = c?.competenze?.[cat];
      if (!Array.isArray(lista) || (comp && lista.length !== comp[cat].numero)) err(F, `${K}.competenze.${cat}`, `il profilo del Giocatore vuole ${comp?.[cat]?.numero ?? '?'} Abilità ${cat}`);
      for (const n of lista ?? []) if (!nomiAb.has(n)) err(F, `${K}.competenze.${cat}`, `Abilità sconosciuta: ${n}`);
    }
    if (new Set(CATEG.flatMap((cat) => c?.competenze?.[cat] ?? [])).size !== nomiAb.size) err(F, `${K}.competenze`, `le ${nomiAb.size} Abilità, ciascuna una volta sola`);
    if (!Array.isArray(c?.abilita_automatiche) || c.abilita_automatiche.length !== 5) err(F, `${K}.abilita_automatiche`, 'le cinque Abilità di Classe');
    for (const g of GR) {
      const a = c?.caratteristiche?.[g]; const r = c?.risorse?.[g]; const s = c?.salvezze?.[g]; const t = c?.attacchi?.[g];
      righeGrado += 1;
      if (!a || !CAR.every((x) => isIntero(a[x]) && a[x] >= 0 && a[x] <= 10) || !isIntero(a.livello)) err(F, `${K}.caratteristiche.${g}`, 'livello e sei Caratteristiche da 0 a 10');
      if (!r || !['pv', 'pm', 'ini', 'ap', 'ar', 'difese'].every((x) => isIntero(r[x]) && r[x] >= 0)) err(F, `${K}.risorse.${g}`, 'pv, pm, ini, ap, ar e difese interi');
      else {
        for (const x of ['parata', 'schivata']) if (!(r[x] === null || isIntero(r[x]))) err(F, `${K}.risorse.${g}.${x}`, 'intera, o null se il manuale scrive «—»');
        if (!isIntero(r.ar_magica) || r.ar_magica < 0) err(F, `${K}.risorse.${g}.ar_magica`, 'AR magica intera (0 dove il manuale non la dà)');
        if (!['difese', 'parata', 'schivata'].includes(r.difese_da)) err(F, `${K}.risorse.${g}.difese_da`, 'da quale colonna viene la Difesa del profilo: difese, parata o schivata');
        else if (r.difese !== (r.difese_da === 'difese' ? r.difese : r[r.difese_da])) err(F, `${K}.risorse.${g}.difese`, `non è il valore di ${r.difese_da}`);
      }
      if (!s || !['tempra', 'riflessi', 'volonta', 'magia'].every((x) => isIntero(s[x]))) err(F, `${K}.salvezze.${g}`, 'quattro Salvezze intere');
      if (!Array.isArray(t) || !t.length) err(F, `${K}.attacchi.${g}`, 'almeno un attacco');
      else for (const [j, x] of t.entries()) {
        if (!armaNota(x?.arma)) err(F, `${K}.attacchi.${g}[${j}]`, `l’arma «${x?.arma}» non è nella tabella degli armamenti né fra gli alias dichiarati`);
        if (!isIntero(x?.va) || !/^\d+d\d+([+-]\d+)?$/.test(x?.danno ?? '')) err(F, `${K}.attacchi.${g}[${j}]`, 'VA intero e danno NdM±B');
      }
      // le acquisizioni raggiunte al Grado: cumulative, tutte presenti nelle tre liste del modello
      for (const k of Object.keys(LIV)) {
        const raggiunte = c?.acquisizioni_per_grado?.[g]?.[k];
        if (!Array.isArray(raggiunte)) { err(F, `${K}.acquisizioni_per_grado.${g}.${k}`, 'elenco dei nomi raggiunti al Grado'); continue; }
        const nomi = (c?.acquisizioni?.[k] ?? []).filter((x) => x.livello <= (a?.livello ?? 0)).map((x) => x.nome);
        if (JSON.stringify(raggiunte) !== JSON.stringify(nomi)) err(F, `${K}.acquisizioni_per_grado.${g}.${k}`, `al livello ${a?.livello} le acquisizioni raggiunte sono ${nomi.join(', ') || 'nessuna'}`);
      }
    }
    for (const [k, liv] of Object.entries(LIV)) {
      const lista = c?.acquisizioni?.[k];
      if (!Array.isArray(lista) || lista.length !== liv.length || !lista.every((x, i) => x?.livello === liv[i] && isTesto(x?.nome))) err(F, `${K}.acquisizioni.${k}`, `${liv.length} voci, una per livello: ${liv.join(', ')}`);
    }
    const ab = Object.keys(c?.abilita ?? {});
    for (const n of ab) if (!nomiAb.has(n)) err(F, `${K}.abilita.${n}`, 'Abilità sconosciuta');
    for (const n of nomiAb) if (!ab.includes(n)) err(F, `${K}.abilita`, `manca l’Abilità «${n}»`);
    for (const [n, v] of Object.entries(c?.abilita ?? {})) {
      if (!Array.isArray(v) || v.length !== 6 || !v.every(isIntero)) { err(F, `${K}.abilita.${n}`, 'sei valori, uno per Grado'); continue; }
      voci += v.length;
    }
    for (const g of GR) if (!c?.talenti_classe?.[g]?.nome) err(F, `${K}.talenti_classe.${g}`, 'Talento di Classe del Grado');
  }
  // i conti: venticinque modelli, centocinquanta righe di Grado, 3.600 voci di Abilità
  if (modelli !== 25) err(F, 'classi', `${modelli} modelli: il Mostri 0.67 ne ha venticinque`);
  if (righeGrado !== 150) err(F, 'classi', `${righeGrado} righe di Grado: ne servono centocinquanta`);
  if (voci !== 25 * 6 * nomiAb.size) err(F, 'classi', `${voci} voci di Abilità: ne servono ${25 * 6 * nomiAb.size} (25 modelli × 6 Gradi × ${nomiAb.size} Abilità)`);
}

// A.161: regole del calcolatore «PX della partita». I Titoli coprono i livelli 1–20 senza buchi, con fattori e
// px crescenti; 20 soglie cumulative crescenti; Atti con limite di livello crescente; voti min < max.
function validaPxPartita(dati, err) {
  const F = 'px_partita';
  const p = dati.px_partita;
  if (!isTesto(p.versione_manuale)) err(F, 'versione_manuale', 'testo mancante');
  // voti
  const v = p.voti;
  if (!isOggetto(v) || !isIntero(v.min) || !isIntero(v.max) || v.min >= v.max) err(F, 'voti', 'min e max interi con min < max');
  if (isOggetto(v) && (!isIntero(v.default) || v.default < v.min || v.default > v.max)) err(F, 'voti.default', 'intero fra min e max: il voto di partenza di ogni giocatore');
  if (!Array.isArray(v?.componenti) || v.componenti.length !== 3 || !v.componenti.every(isTesto)) err(F, 'voti.componenti', 'tre nomi di componenti');
  // durata
  if (!Array.isArray(p.durata?.opzioni) || !p.durata.opzioni.length) err(F, 'durata.opzioni', 'almeno una durata');
  else for (const [i, o] of p.durata.opzioni.entries()) {
    if (!isIntero(o?.valore) || !isTesto(o?.nome) || !(typeof o?.moltiplicatore_voti === 'number' && o.moltiplicatore_voti > 0)) err(F, `durata.opzioni[${i}]`, 'valore intero, nome e moltiplicatore_voti positivo');
  }
  // titoli: coprono 1..20 senza buchi né sovrapposizioni, px e fattori crescenti
  const t = p.titoli;
  if (!Array.isArray(t) || !t.length) { err(F, 'titoli', 'almeno un Titolo'); return; }
  let atteso = 1; let pxPrec = 0; let fatPrec = 0;
  for (const [i, x] of t.entries()) {
    if (!isTesto(x?.nome)) err(F, `titoli[${i}].nome`, 'testo mancante');
    if (!isIntero(x?.px) || x.px <= pxPrec) err(F, `titoli[${i}].px`, 'intero crescente');
    if (!isIntero(x?.fattore) || x.fattore <= fatPrec) err(F, `titoli[${i}].fattore`, 'intero crescente');
    if (x?.livello_min !== atteso) err(F, `titoli[${i}].livello_min`, `atteso ${atteso} (i Titoli coprono i livelli senza buchi)`);
    if (!isIntero(x?.livello_max) || x.livello_max < x?.livello_min) err(F, `titoli[${i}].livello_max`, 'intero ≥ livello_min');
    atteso = (x?.livello_max ?? atteso) + 1; pxPrec = x?.px ?? pxPrec; fatPrec = x?.fattore ?? fatPrec;
  }
  const ultimo = t[t.length - 1]?.livello_max;
  // atti: limite di livello crescente, premio ≥ 0, ultimo = livello massimo dei Titoli
  const a = p.atti;
  if (!Array.isArray(a) || !a.length) err(F, 'atti', 'almeno un Atto');
  else {
    let limPrec = 0;
    for (const [i, x] of a.entries()) {
      if (!isTesto(x?.nome)) err(F, `atti[${i}].nome`, 'testo mancante');
      if (!isIntero(x?.limite_livello) || x.limite_livello < limPrec) err(F, `atti[${i}].limite_livello`, 'intero non decrescente');
      if (!isIntero(x?.premio) || x.premio < 0) err(F, `atti[${i}].premio`, 'intero ≥ 0');
      limPrec = x?.limite_livello ?? limPrec;
    }
    if (isIntero(ultimo) && a[a.length - 1]?.limite_livello !== ultimo) err(F, 'atti', `l'ultimo Atto deve sbloccare il livello massimo ${ultimo}`);
  }
  // soglie: una per livello coperto dai Titoli, crescenti, la prima 0
  const s = p.soglie_px;
  if (!Array.isArray(s) || (isIntero(ultimo) && s.length !== ultimo)) err(F, 'soglie_px', `${isIntero(ultimo) ? ultimo : 'N'} soglie (una per livello)`);
  else {
    if (s[0] !== 0) err(F, 'soglie_px[0]', 'la prima soglia è 0');
    for (let i = 1; i < s.length; i += 1) if (!(typeof s[i] === 'number' && s[i] > s[i - 1])) err(F, `soglie_px[${i}]`, 'crescente rispetto alla precedente');
  }
  // incontro e correttivo
  const inc = p.incontro;
  if (!isOggetto(inc) || typeof inc.principale !== 'number' || typeof inc.altri !== 'number') err(F, 'incontro', 'principale e altri numerici');
  const c = p.correttivo_pg;
  if (!isOggetto(c) || !isIntero(c.base) || typeof c.passo !== 'number' || typeof c.minimo !== 'number') err(F, 'correttivo_pg', 'base intero, passo e minimo numerici');
}

function validaGalleria(dati, err) {
  const F = 'galleria';
  const g = dati.galleria;
  if (!isTesto(g.versione_manuale)) err(F, 'versione_manuale', 'testo mancante');
  if (!isOggetto(g.tipi) || !Object.keys(g.tipi).length) err(F, 'tipi', 'almeno un tipo di immagine');
  else {
    for (const [k, t] of Object.entries(g.tipi)) {
      if (!/^[a-z0-9]{2,8}$/.test(t?.estensione ?? '')) err(F, `tipi.${k}.estensione`, 'estensione del file (per esempio «jpg»)');
      if (!/^image\/[a-z0-9.+-]+$/.test(t?.mime ?? '')) err(F, `tipi.${k}.mime`, 'tipo MIME dell’immagine');
    }
  }
  if (!(typeof g.massimo_mb === 'number' && g.massimo_mb > 0)) err(F, 'massimo_mb', 'numero positivo (MB)');
  // 19/10: peso oltre il quale una GIF animata chiede conferma prima di andare ai giocatori
  if (!(typeof g.gif?.peso_avviso_mb === 'number' && g.gif.peso_avviso_mb > 0)) err(F, 'gif.peso_avviso_mb', 'numero positivo (MB)');
  for (const k of ['ridotta', 'miniatura']) {
    const c = g[k];
    if (!isOggetto(c)) { err(F, k, 'oggetto mancante'); continue; }
    if (!isIntero(c.lato_massimo_px) || c.lato_massimo_px < 64) err(F, `${k}.lato_massimo_px`, 'intero da 64 in su');
    if (!g.tipi?.[c.tipo]) err(F, `${k}.tipo`, 'uno dei tipi di galleria.json → tipi');
    if (!(typeof c.qualita === 'number' && c.qualita > 0 && c.qualita <= 1)) err(F, `${k}.qualita`, 'numero fra 0 e 1');
  }
  // la miniatura non può essere più grande della copia ridotta: la griglia del master scaricherebbe di più
  if (isIntero(g.miniatura?.lato_massimo_px) && isIntero(g.ridotta?.lato_massimo_px) && g.miniatura.lato_massimo_px > g.ridotta.lato_massimo_px) {
    err(F, 'miniatura.lato_massimo_px', 'non più grande di ridotta.lato_massimo_px');
  }
  if (!Array.isArray(g.categorie) || !g.categorie.length) err(F, 'categorie', 'almeno una categoria (Luoghi, PNG, Oggetti, Altro)');
  else {
    const visti = new Set();
    g.categorie.forEach((c, i) => {
      if (!isTesto(c?.id)) err(F, `categorie[${i}].id`, 'testo mancante');
      if (!isTesto(c?.nome)) err(F, `categorie[${i}].nome`, 'testo mancante');
      if (visti.has(c?.id)) err(F, `categorie[${i}].id`, `«${c.id}» ripetuta`);
      visti.add(c?.id);
    });
  }
  for (const k of ['fascia', 'nascondi', 'vuota', 'vuota_giocatori', 'gif_pesante']) if (!isTesto(g.testi?.[k])) err(F, `testi.${k}`, 'testo mancante');
  if (isTesto(g.testi?.fascia) && !g.testi.fascia.includes('{nome}')) err(F, 'testi.fascia', '{nome} atteso (il nome dell’immagine mostrata)');
}

/**
 * Mappa di battaglia (data/mappa.json; lotto 1 di docs/battlemap/piano.md). Controlla i limiti che usano
 * src/mappa/scena.js e il server: un numero sbagliato qui renderebbe ogni scena invalida o ogni immagine rifiutata.
 */
function validaMappa(dati, err) {
  const F = 'mappa';
  const m = dati.mappa;
  const positivo = (v) => typeof v === 'number' && v > 0;
  if (m.q_metri !== 1.5) err(F, 'q_metri', '1,5 atteso: 1 Q = 1,5 m (§2 della specifica)');
  const S = m.scena;
  if (!isOggetto(S)) err(F, 'scena', 'oggetto mancante');
  else {
    if (S.formato !== 'mutant-scena') err(F, 'scena.formato', '«mutant-scena» atteso');
    if (!isIntero(S.versione) || S.versione < 1) err(F, 'scena.versione', 'intero da 1 in su');
    for (const k of ['colonne_max', 'righe_max', 'token_max', 'template_max', 'movimenti_max', 'annulla_max']) {
      if (!isIntero(S[k]) || S[k] < 1) err(F, `scena.${k}`, 'intero da 1 in su');
    }
    if (!Array.isArray(S.nebbie_iniziali) || !S.nebbie_iniziali.includes(S.nebbia_iniziale)) err(F, 'scena.nebbia_iniziale', 'uno dei valori di scena.nebbie_iniziali');
    if (!isIntero(S.colonne_predefinite) || S.colonne_predefinite < 1 || S.colonne_predefinite > S.colonne_max) err(F, 'scena.colonne_predefinite', 'intero da 1 a colonne_max');
    // «Mappa semplice» (N3): valore per le scene nuove
    if (typeof S.semplice_predefinita !== 'boolean') err(F, 'scena.semplice_predefinita', 'vero o falso');
    if (!isIntero(S.righe_predefinite) || S.righe_predefinite < 1 || S.righe_predefinite > S.righe_max) err(F, 'scena.righe_predefinite', 'intero da 1 a righe_max');
  }
  // §4 e §12 della specifica: zoom e «Adatta allo schermo» (src/mappa/camera.js)
  const V = m.vista;
  if (!positivo(V?.zoom_min) || !(V?.zoom_max > V?.zoom_min)) err(F, 'vista', 'zoom_min positivo e minore di zoom_max');
  if (!(V?.passo_tasti > 1)) err(F, 'vista.passo_tasti', 'numero maggiore di 1');
  if (!(V?.passo_rotella > 1 && V?.passo_rotella < 1.1)) err(F, 'vista.passo_rotella', 'numero fra 1 e 1,1 (si eleva al deltaY della rotella)');
  if (!(V?.margine_adatta_px >= 0)) err(F, 'vista.margine_adatta_px', 'numero da 0 in su');
  // 09/10: la vista giocatori si riadatta da sola solo per cambi del riquadro oltre questa frazione
  if (!(V?.riadatta_oltre > 0 && V.riadatta_oltre < 1)) err(F, 'vista.riadatta_oltre', 'frazione fra 0 e 1 (per esempio 0,15)');
  if (!positivo(V?.griglia_px_schermo_minimi)) err(F, 'vista.griglia_px_schermo_minimi', 'numero positivo');
  // ritocchi del 06/10: area raggiungibile leggera (src/ui/mappa/disegno-aree.js)
  const A = V?.area;
  if (!isOggetto(A)) err(F, 'vista.area', 'oggetto mancante');
  else {
    for (const k of ['opacita_riempimento', 'opacita_contorno']) if (!(A[k] >= 0 && A[k] <= 1)) err(F, `vista.area.${k}`, 'opacità da 0 a 1');
    if (!positivo(A.spessore_contorno_px)) err(F, 'vista.area.spessore_contorno_px', 'numero positivo');
  }
  // barretta dei PV sui token (07/10)
  const PT = m.pv_token;
  if (!isOggetto(PT)) err(F, 'pv_token', 'oggetto mancante');
  else {
    for (const k of ['colore', 'traccia']) if (!/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(PT[k] ?? '')) err(F, `pv_token.${k}`, 'colore #rrggbb o #rrggbbaa');
    for (const k of ['rispetto_al_bordo', 'spessore_minimo_px', 'mini_token_px']) if (!positivo(PT[k])) err(F, `pv_token.${k}`, 'numero positivo');
  }
  // icone a 0 PV sui token (07/10): immagini in img/, lato rispetto al token
  const PZ = m.pv_zero;
  if (!isOggetto(PZ)) err(F, 'pv_zero', 'oggetto mancante');
  else {
    for (const k of ['nemico', 'pg']) if (!/^img\/[\w./-]+\.(png|webp|svg)$/.test(PZ[k] ?? '')) err(F, `pv_zero.${k}`, 'percorso di un’immagine in img/ (png, webp o svg)');
    if (!(typeof PZ.quota_token === 'number' && PZ.quota_token >= 0.2 && PZ.quota_token <= 1)) err(F, 'pv_zero.quota_token', 'numero da 0.2 a 1');
  }
  // suoni della mappa (07/10, src/mappa/audio.js): evento → file, musica di fondo, volumi predefiniti
  const AU = m.audio;
  if (!isOggetto(AU)) err(F, 'audio', 'oggetto mancante');
  else {
    const NOTI = ['nuovo_round', 'tocca_a_te', 'chiedi_di_muovere', 'attacco_opportunita', 'template_scaduto'];
    if (!isOggetto(AU.effetti)) err(F, 'audio.effetti', 'oggetto evento → file mancante');
    else for (const [k, v] of Object.entries(AU.effetti)) {
      if (!NOTI.includes(k)) err(F, `audio.effetti.${k}`, `evento sconosciuto (noti: ${NOTI.join(', ')})`);
      else if (v !== null && !/^[\w/.-]+\.(mp3|ogg|wav|m4a|aac)$/i.test(v)) err(F, `audio.effetti.${k}`, 'null oppure il percorso di un file audio del progetto (mp3, ogg, wav, m4a, aac)');
    }
    if (!/^[a-z0-9-]+$/.test(AU.musica?.cartella ?? '')) err(F, 'audio.musica.cartella', 'nome semplice di una cartella');
    if (!Array.isArray(AU.musica?.formati) || !AU.musica.formati.length || AU.musica.formati.some((x) => !['mp3', 'ogg', 'wav', 'm4a', 'aac', 'opus', 'flac', 'webm'].includes(x))) err(F, 'audio.musica.formati', 'elenco di formati audio noti');
    for (const k of ['musica', 'effetti']) if (!(typeof AU.volume_predefinito?.[k] === 'number' && AU.volume_predefinito[k] >= 0 && AU.volume_predefinito[k] <= 1)) err(F, `audio.volume_predefinito.${k}`, 'numero da 0 a 1');
    if (typeof AU.giocatori_predefinito !== 'boolean') err(F, 'audio.giocatori_predefinito', 'true o false');
    if (!isIntero(AU.campanella_vista_pausa_max_ms) || AU.campanella_vista_pausa_max_ms < 1000) err(F, 'audio.campanella_vista_pausa_max_ms', 'intero da 1000 in su (ms)');
  }
  // token in volo (08/10, src/mappa/volo.js): icona, movimento del Giocatore §5.2.3, regole di area e linea di tiro
  {
    const VO = m.volo;
    if (!isOggetto(VO)) err(F, 'volo', 'oggetto mancante');
    else {
      if (!/^img\/[\w./-]+\.(png|webp|svg)$/.test(VO.icona ?? '')) err(F, 'volo.icona', 'percorso di un’immagine in img/ (png, webp o svg)');
      if (!(typeof VO.quota_icona === 'number' && VO.quota_icona > 0 && VO.quota_icona <= 1)) err(F, 'volo.quota_icona', 'numero da 0 a 1');
      if (!isIntero(VO.quota_massima) || VO.quota_massima < 1) err(F, 'volo.quota_massima', 'intero da 1 in su');
      for (const k of ['passo', 'corsa', 'scatto']) if (!isIntero(VO.movimento_predefinito?.[k]) || VO.movimento_predefinito[k] < 0) err(F, `volo.movimento_predefinito.${k}`, 'intero da 0 in su (Q)');
      if (!isOggetto(VO.movimento)) err(F, 'volo.movimento', 'oggetto con le regole del movimento in volo');
      else for (const [k, v] of Object.entries(VO.movimento)) if (!k.startsWith('_') && !(k in (m.movimento ?? {}))) err(F, `volo.movimento.${k}`, 'non è una regola di movimento (data/mappa.json → movimento)');
      if (!isOggetto(VO.linea_di_tiro) || typeof VO.linea_di_tiro.ignora_token !== 'boolean' || !Array.isArray(VO.linea_di_tiro.coperture_annullate) || VO.linea_di_tiro.coperture_annullate.some((c) => !['leggera', 'media', 'totale'].includes(c))) err(F, 'volo.linea_di_tiro', '{ ignora_token: sì/no, coperture_annullate: leggera, media, totale }');
      for (const k of ['visibile_oltre_nebbia', 'zoc_quota']) if (typeof VO[k] !== 'boolean') err(F, `volo.${k}`, 'true o false');
    }
  }
  // veicoli ruotati (08/10, src/mappa/forma.js): passi di rotazione in gradi
  {
    const RV = m.token?.rotazione_veicoli;
    // A.147: il passo di base sono i 45° degli otto orientamenti; il passo fine (Maiusc) è l'orientamento libero
    for (const k of ['passo_gradi', 'passo_fine_gradi']) if (!isIntero(RV?.[k]) || RV[k] < 1 || RV[k] > 180 || 360 % RV[k] !== 0) err(F, `token.rotazione_veicoli.${k}`, 'intero da 1 a 180 che divide 360 (gradi)');
    if (isIntero(RV?.passo_gradi) && RV.passo_gradi % 45 !== 0) err(F, 'token.rotazione_veicoli.passo_gradi', 'A.147: il passo di base deve dare gli otto orientamenti a 45° (multiplo di 45)');
  }
  // tablet dei giocatori (fase 2, lotto 7; src/mappa/tablet.js): movimento al turno o sempre, avviso «Tocca a te»
  {
    const T = m.tablet;
    if (!isOggetto(T)) err(F, 'tablet', 'oggetto mancante');
    else {
      if (!['turno', 'sempre'].includes(T.movimento_predefinito)) err(F, 'tablet.movimento_predefinito', 'turno o sempre');
      if (typeof T.avviso_turno_predefinito !== 'boolean') err(F, 'tablet.avviso_turno_predefinito', 'true o false');
      if (!Array.isArray(T.vibrazione_ms) || T.vibrazione_ms.length > 10 || T.vibrazione_ms.some((x) => !isIntero(x) || x < 0 || x > 2000)) err(F, 'tablet.vibrazione_ms', 'elenco di al più 10 interi da 0 a 2000 (ms)');
      if (!isIntero(T.avviso_durata_ms) || T.avviso_durata_ms < 1000) err(F, 'tablet.avviso_durata_ms', 'intero da 1000 in su (ms)');
      if (!isIntero(T.collegato_s) || T.collegato_s < 2) err(F, 'tablet.collegato_s', 'intero da 2 in su (secondi)');
      for (const k of ['testo_muovi', 'testo_turno']) if (typeof T[k] !== 'string' || !T[k].trim()) err(F, `tablet.${k}`, 'testo non vuoto ({nome} = il nome del PG)');
    }
  }
  // «Indietro» nell'Iniziativa (07/10, src/scontro.js → indietro): quanti «Avanti» si possono annullare
  if (!isIntero(m.iniziativa?.indietro_max) || m.iniziativa.indietro_max < 1) err(F, 'iniziativa.indietro_max', 'intero da 1 in su');
  if (!isIntero(m.iniziativa?.centra_px_per_q) || m.iniziativa.centra_px_per_q < 8 || m.iniziativa.centra_px_per_q > 400) err(F, 'iniziativa.centra_px_per_q', 'intero da 8 a 400 (pixel di schermo per Q dopo «Centra»)');
  // fase 2, lotto 4: luci semplici (src/mappa/luce.js): categorie di regole.json → illuminazione, raggi di scoperta
  {
    const LU = m.luci;
    const livelli = (dati.regole?.illuminazione?.livelli ?? []).map((x) => x.id);
    if (!isOggetto(LU)) err(F, 'luci', 'oggetto mancante');
    else {
      if (!Array.isArray(LU.categorie) || LU.categorie.length < 2 || !LU.categorie.every((x) => livelli.includes(x))) err(F, 'luci.categorie', `categorie di regole.json → illuminazione.livelli (${livelli.join(', ')})`);
      else {
        if (!LU.categorie.includes(LU.predefinita)) err(F, 'luci.predefinita', 'una delle categorie');
        // A.142: null = nessun limite (piena luce), 0 = solo la propria pedina (buio)
        for (const id of LU.categorie) if (!(LU.raggio_scoperta_q?.[id] === null || (isIntero(LU.raggio_scoperta_q?.[id]) && LU.raggio_scoperta_q[id] >= 0))) err(F, `luci.raggio_scoperta_q.${id}`, 'intero da 0 in su (Q) o null (nessun limite)');
        if (isIntero(LU.raggio_scoperta_q?.[LU.predefinita]) && isIntero(m.visuale?.raggio_q) && LU.raggio_scoperta_q[LU.predefinita] > m.visuale.raggio_q) err(F, `luci.raggio_scoperta_q.${LU.predefinita}`, 'non oltre visuale.raggio_q');
        for (const k of ['oscurita', 'oscurita_giocatori']) for (const id of LU.categorie) if (id !== LU.predefinita && !(LU[k]?.[id] >= 0 && LU[k][id] <= 1)) err(F, `luci.${k}.${id}`, 'opacità da 0 a 1');
      }
      if (!isIntero(LU.raggio_max_q) || LU.raggio_max_q < 1) err(F, 'luci.raggio_max_q', 'intero da 1 in su');
      // A.143: sensi speciali (id, nome, portata in Q, luci in cui funzionano)
      if (LU.sensi !== undefined && (!Array.isArray(LU.sensi) || !LU.sensi.every((s) => isTesto(s?.id) && isTesto(s.nome) && isIntero(s.portata_q) && s.portata_q >= 1 && Array.isArray(s.luci) && s.luci.length && s.luci.every((x) => (LU.categorie ?? []).includes(x))) || new Set(LU.sensi.map((s) => s.id)).size !== LU.sensi.length)) err(F, 'luci.sensi', '{ id, nome, portata_q, luci: [categorie] } con id distinti');
      if (!Array.isArray(LU.sorgenti) || !LU.sorgenti.length || !LU.sorgenti.every((x) => isTesto(x.id) && isTesto(x.nome) && isIntero(x.raggio_q) && x.raggio_q >= 1 && x.raggio_q <= (LU.raggio_max_q ?? 0))) err(F, 'luci.sorgenti', '{ id, nome, raggio_q } con raggio da 1 a raggio_max_q');
    }
  }
  // menu del clic destro (07/10, src/mappa/menu.js): gruppi e voci note, senza ripetizioni
  { const e = erroreMenu(m.menu); if (e) err(F, e.split(':')[0], e.slice(e.indexOf(':') + 2)); }
  // menu «Strumenti» della barra (ritocchi del 08/10)
  { const e = erroreStrumenti(m.strumenti); if (e) err(F, e.chiave, e.problema); }
  // livelli di «Cosa si vede» (M1 dell'11/10, src/mappa/sovrapposizioni.js)
  { const e = erroreDatiSovrapposizioni(m.sovrapposizioni); if (e) err(F, e.chiave, e.problema); }
  // muri disegnati a mano libera (M2 dell'11/10, src/mappa/muri-linee.js): spessori e limiti del tratto
  { const e = erroreDatiMuriLinee(m.muri_linee); if (e) err(F, e.chiave, e.problema); }
  // zone di controllo (07/10, src/mappa/zoc.js; Giocatore §5.3)
  const Z = m.zoc;
  if (!isOggetto(Z)) err(F, 'zoc', 'oggetto mancante');
  else {
    if (!isIntero(Z.portata_predefinita) || Z.portata_predefinita < 1) err(F, 'zoc.portata_predefinita', 'intero da 1 in su (Q)');
    for (const k of ['opacita_riempimento', 'opacita_contorno']) if (!(Z[k] >= 0 && Z[k] <= 1)) err(F, `zoc.${k}`, 'opacità da 0 a 1');
    if (!/^#[0-9a-f]{6}$/i.test(Z.colore ?? '')) err(F, 'zoc.colore', 'colore #rrggbb');
    if (!Array.isArray(Z.stati_che_impediscono)) err(F, 'zoc.stati_che_impediscono', 'elenco di id di Stati');
    else for (const id of Z.stati_che_impediscono) if (!(dati.regole?.stati?.elenco ?? []).some((s) => s.id === id)) err(F, 'zoc.stati_che_impediscono', `Stato «${id}» non in regole.json`);
    if (!isTesto(Z.frase_eccezione)) err(F, 'zoc.frase_eccezione', 'testo mancante');
    // A.132: ZoC inattiva (Stati che impediscono gli Attacchi di Opportunità), tratteggiata per il master
    if (!isOggetto(Z.inattiva) || !(Z.inattiva.opacita_contorno >= 0 && Z.inattiva.opacita_contorno <= 1)) err(F, 'zoc.inattiva.opacita_contorno', 'opacità da 0 a 1');
    else if (!Array.isArray(Z.inattiva.tratteggio_px) || Z.inattiva.tratteggio_px.length !== 2 || !Z.inattiva.tratteggio_px.every((n) => isIntero(n) && n > 0)) err(F, 'zoc.inattiva.tratteggio_px', '[tratto, spazio] in pixel, interi da 1 in su');
  }
  // colori dei bordi dei token (decisione di Marcello del 06/10, src/mappa/colori.js)
  const CO = m.colori;
  const esa = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
  if (!isOggetto(CO)) err(F, 'colori', 'oggetto mancante');
  else {
    for (const k of ['pg', 'nemici']) {
      if (!Array.isArray(CO[k]) || CO[k].length < 2) { err(F, `colori.${k}`, 'almeno due colori'); continue; }
      const ids = new Set();
      for (const [i, c] of CO[k].entries()) {
        if (!isTesto(c?.id) || ids.has(c.id)) err(F, `colori.${k}[${i}].id`, 'mancante o ripetuto');
        ids.add(c?.id);
        if (!isTesto(c?.nome)) err(F, `colori.${k}[${i}].nome`, 'nome mancante');
        if (!esa(c?.valore)) err(F, `colori.${k}[${i}].valore`, 'colore #rrggbb');
      }
    }
    if (Array.isArray(CO.pg) && Array.isArray(CO.nemici) && CO.pg.some((a) => CO.nemici.some((b) => a.valore?.toLowerCase() === b.valore?.toLowerCase()))) err(F, 'colori', 'le tavolozze dei PG e dei nemici devono essere diverse');
    for (const k of ['nemici_alterno', 'alleati', 'veicolo_del_gruppo', 'senza_colore', 'contorno_scuro', 'contorno_chiaro', 'alone_turno', 'selezione_gruppo']) if (!esa(CO[k])) err(F, `colori.${k}`, 'colore #rrggbb');
    if (!positivo(CO.contrasto_minimo)) err(F, 'colori.contrasto_minimo', 'numero positivo');
  }
  // lotto 6, §11: barra accanto alla mappa (src/mappa/disposizione.js) e barra dell'Iniziativa
  const B = V?.barra;
  if (!isOggetto(B)) err(F, 'vista.barra', 'oggetto mancante');
  else {
    for (const k of ['mappa_grande_px', 'mappa_minima_px', 'riduci_sotto_px', 'iniziativa_px_per_punto']) if (!positivo(B[k])) err(F, `vista.barra.${k}`, 'numero positivo');
    for (const k of ['equilibrata', 'scontro_grande', 'frazione_minima', 'frazione_massima']) if (!(B[k] > 0 && B[k] < 1)) err(F, `vista.barra.${k}`, 'frazione fra 0 e 1');
    if (!(B.frazione_minima <= B.equilibrata && B.equilibrata < B.scontro_grande && B.scontro_grande <= B.frazione_massima)) err(F, 'vista.barra', 'frazione_minima ≤ equilibrata < scontro_grande ≤ frazione_massima');
    if (!(B.riduci_sotto_px > B.mappa_grande_px)) err(F, 'vista.barra.riduci_sotto_px', 'maggiore di mappa_grande_px');
  }
  const I = m.immagini;
  const estensioni = { jpeg: 'jpg', png: 'png', webp: 'webp' }; // quelle che src/mappa/scena.js → FILE_MAPPA accetta
  if (!isOggetto(I?.tipi) || !Object.keys(I.tipi).length) err(F, 'immagini.tipi', 'almeno un tipo di immagine');
  else {
    for (const [t, v] of Object.entries(I.tipi)) {
      if (!estensioni[t]) err(F, `immagini.tipi.${t}`, 'tipo non riconosciuto dal server: jpeg, png o webp');
      else if (v?.estensione !== estensioni[t]) err(F, `immagini.tipi.${t}.estensione`, `«${estensioni[t]}» attesa`);
      if (!isTesto(v?.mime) || !v.mime.startsWith('image/')) err(F, `immagini.tipi.${t}.mime`, 'tipo MIME image/… atteso');
    }
  }
  if (!positivo(I?.massimo_mb)) err(F, 'immagini.massimo_mb', 'numero positivo');
  if (!isIntero(I?.ridotta?.lato_massimo_px) || I.ridotta.lato_massimo_px < 256) err(F, 'immagini.ridotta.lato_massimo_px', 'intero da 256 in su');
  if (!I?.tipi?.[I?.ridotta?.tipo]) err(F, 'immagini.ridotta.tipo', 'uno dei tipi di immagini.tipi');
  if (!(I?.ridotta?.qualita > 0 && I.ridotta.qualita <= 1)) err(F, 'immagini.ridotta.qualita', 'da 0 (escluso) a 1');
  if (!isIntero(I?.token?.lato_massimo_px) || I.token.lato_massimo_px < 32 || I.token.lato_massimo_px > (I?.ridotta?.lato_massimo_px ?? 0)) err(F, 'immagini.token.lato_massimo_px', 'intero da 32 al lato della copia ridotta');
  const G = m.griglia;
  if (!positivo(G?.q_px_min) || !(G?.q_px_max > G?.q_px_min)) err(F, 'griglia', 'q_px_min positivo e minore di q_px_max');
  const P = G?.predefinita;
  if (!(P?.q_px >= G?.q_px_min && P?.q_px <= G?.q_px_max)) err(F, 'griglia.predefinita.q_px', 'dentro q_px_min e q_px_max');
  if (!/^#[0-9a-fA-F]{6}$/.test(String(P?.colore))) err(F, 'griglia.predefinita.colore', '#rrggbb atteso');
  if (!(P?.opacita >= 0 && P?.opacita <= 1)) err(F, 'griglia.predefinita.opacita', 'da 0 a 1');
  if (typeof P?.scosto_x !== 'number' || typeof P?.scosto_y !== 'number') err(F, 'griglia.predefinita', 'scosto_x e scosto_y numerici');
  if (typeof P?.bloccata !== 'boolean') err(F, 'griglia.predefinita.bloccata', 'vero o falso');
  const T = m.token;
  if (!(T?.ritratto_verticale >= 0 && T?.ritratto_verticale <= 1)) err(F, 'token.ritratto_verticale', 'numero da 0 a 1 (0 = in cima)');
  const ammessi = Array.isArray(T?.ingombri_ammessi) ? T.ingombri_ammessi : [];
  if (!ammessi.length || !ammessi.every((n) => isIntero(n) && n >= 1)) err(F, 'token.ingombri_ammessi', 'interi da 1 in su');
  const taglie = dati.formato_nemici?.campi?.taglia?.valori ?? [];
  for (const t of taglie) {
    if (!ammessi.includes(T?.ingombro_per_taglia?.[t])) err(F, `token.ingombro_per_taglia.${t}`, `manca o non è fra gli ingombri ammessi (Taglia di formato_nemici.json)`);
  }
  for (const t of Object.keys(T?.ingombro_per_taglia ?? {})) if (!taglie.includes(t)) err(F, `token.ingombro_per_taglia.${t}`, 'Taglia che formato_nemici.json non conosce');
  // A.126, A.167: il campo «spazio» dei nemici ammette larghezza × lunghezza entro creatura_ingombro_max per lato
  if (!isIntero(T?.creatura_ingombro_max) || T.creatura_ingombro_max < Math.max(...ammessi, 1)) err(F, 'token.creatura_ingombro_max', 'intero non minore dei lati ammessi (ingombri_ammessi)');
  if (!['partecipante', 'veicolo', 'segnaposto'].every((r) => T?.riferimenti?.includes(r))) err(F, 'token.riferimenti', 'partecipante, veicolo e segnaposto attesi');
  if (!isIntero(T?.veicolo_ingombro_max) || T.veicolo_ingombro_max < 1) err(F, 'token.veicolo_ingombro_max', 'intero da 1 in su');
  const vp = T?.veicolo_predefinito;
  if (!Array.isArray(vp) || vp.length !== 2 || !vp.every((n) => isIntero(n) && n >= 1 && n <= (T?.veicolo_ingombro_max ?? 0))) err(F, 'token.veicolo_predefinito', '[colonne, righe] interi entro veicolo_ingombro_max');
  const M = m.movimento;
  for (const k of ['costo_ortogonale', 'costo_diagonale', 'terreno_difficile_moltiplicatore']) if (!positivo(M?.[k])) err(F, `movimento.${k}`, 'numero positivo');
  // A.134: diagonale rasente allo spigolo di un muro
  if (!['un_lato', 'vietata', 'libera'].includes(M?.diagonale_spigolo)) err(F, 'movimento.diagonale_spigolo', 'un_lato, vietata o libera (A.134)');
  for (const k of ['diagonali_alterne', 'attraversa_alleati', 'attraversa_avversari', 'fermarsi_su_alleato', 'blocco_dopo_passo']) {
    if (typeof M?.[k] !== 'boolean') err(F, `movimento.${k}`, 'vero o falso');
  }
  const fasce = Array.isArray(M?.fasce) ? M.fasce : [];
  if (fasce.join() !== 'passo,corsa,scatto') err(F, 'movimento.fasce', 'passo, corsa, scatto attese (§8 della specifica)');
  for (const f of fasce) if (!isIntero(dati.regole?.movimento?.[f])) err(F, `movimento.fasce (${f})`, `regole.json → movimento.${f} mancante`);
  // A.129: le fasce che si dividono (il Passo); le altre sono un blocco unico
  if (!Array.isArray(M?.divisibili) || !M.divisibili.every((f) => fasce.includes(f))) err(F, 'movimento.divisibili', 'elenco di fasce (passo, corsa, scatto)');
  if (!Array.isArray(m.template?.forme) || !m.template.forme.length) err(F, 'template.forme', 'almeno una forma');
  if (!isIntero(m.template?.durata_round_predefinita) || m.template.durata_round_predefinita < 1) err(F, 'template.durata_round_predefinita', 'intero da 1 in su');
  // fase 2, lotto 3: linea di visuale e di tiro (src/mappa/visuale.js)
  const VV = m.visuale ?? {};
  const LIVELLI = ['nessuna', 'leggera', 'media', 'totale'];
  // 07/10: «dal centro», cinque linee (quattro angoli e centro del bersaglio): sei livelli per 0–5 linee bloccate
  if (!Array.isArray(VV.copertura_linee) || VV.copertura_linee.length !== 6 || !VV.copertura_linee.every((x) => LIVELLI.includes(x)) || VV.copertura_linee[0] !== 'nessuna' || VV.copertura_linee[5] !== 'totale') err(F, 'visuale.copertura_linee', 'sei livelli (0–5 linee bloccate), il primo «nessuna» e l’ultimo «totale» (§5.8)');
  if (!isIntero(VV.campioni_per_q) || VV.campioni_per_q < 2 || VV.campioni_per_q > 50) err(F, 'visuale.campioni_per_q', 'intero da 2 a 50');
  // 07/10: token in mezzo alla linea di tiro (A.141, A.144): «protetto» (§5.10) o «copertura» (ostacolo)
  if (!['interposta', 'protetto', 'copertura'].includes(VV.token_in_mezzo)) err(F, 'visuale.token_in_mezzo', 'interposta (A.144), protetto o copertura');
  const RI = dati.regole?.attacco_distanza?.interposta;
  if (RI && !(Number.isInteger(RI.va) && RI.va <= 0)) err('regole.json', 'attacco_distanza.interposta.va', 'intero da 0 in giù (VA)');
  if (VV.raggio_q !== null && !positivo(VV.raggio_q)) err(F, 'visuale.raggio_q', 'numero positivo (Q) o null (nessun limite, A.142)');
  if (!['quadretti', 'euclidea'].includes(VV.metrica)) err(F, 'visuale.metrica', 'quadretti o euclidea');
  if (typeof VV.automatica_predefinita !== 'boolean') err(F, 'visuale.automatica_predefinita', 'vero o falso');
  if (!(VV.opacita_esplorate >= 0 && VV.opacita_esplorate <= 1)) err(F, 'visuale.opacita_esplorate', 'da 0 a 1');
  for (const l of LIVELLI) if (!/^#[0-9a-fA-F]{6}$/.test(String(VV.colori?.[l]))) err(F, `visuale.colori.${l}`, '#rrggbb');
  // fase 2, lotto 2: porte (src/mappa/porte.js; A.125)
  const PP = m.porte ?? {};
  if (['aperta', 'chiusa', 'bloccata'].some((s) => !PP.stati?.includes(s))) err(F, 'porte.stati', 'aperta, chiusa, bloccata attese (A.125)');
  if (!PP.stati?.includes(PP.stato_predefinito)) err(F, 'porte.stato_predefinito', 'uno degli stati');
  if (!isIntero(PP.costo_azp) || PP.costo_azp < 0) err(F, 'porte.costo_azp', 'intero da 0 in su (A.125: 1 AzP)');
  for (const k of ['porte_max', 'azioni_max']) if (!isIntero(PP[k]) || PP[k] < 1) err(F, `porte.${k}`, 'intero da 1 in su');
  if (!Array.isArray(PP.bloccano_vista) || !PP.bloccano_vista.every((s) => PP.stati?.includes(s))) err(F, 'porte.bloccano_vista', 'stati delle porte');
  for (const s of [...(PP.stati ?? []), 'segreta']) if (!/^#[0-9a-fA-F]{6}$/.test(String(PP.colori?.[s]))) err(F, `porte.colori.${s}`, '#rrggbb');
  // M3 (11/10): aggancio al muro (src/mappa/porte.js): lati del Q, spessore e vano del battente, raggio dell'aggancio
  if (!Array.isArray(PP.lati) || PP.lati.join() !== 'n,e,s,o') err(F, 'porte.lati', 'n, e, s, o attesi (i lati del Q, nell’ordine di «Ruota»)');
  for (const k of ['spessore_q', 'larghezza_q', 'aggancio_raggio_q']) if (!(typeof PP[k] === 'number' && PP[k] > 0 && PP[k] <= 4)) err(F, `porte.${k}`, 'numero di Q maggiore di 0');
  // fase 2, lotto 1: template ad area (src/mappa/template.js)
  const TT = m.template ?? {};
  const noteForme = ['cerchio', 'cono', 'linea', 'quadrato', 'rettangolo'];
  for (const f of TT.forme ?? []) if (!noteForme.includes(f)) err(F, 'template.forme', `${f}: forma sconosciuta (${noteForme.join(', ')})`);
  if (!['quadretti', 'euclidea'].includes(TT.metrica_raggio)) err(F, 'template.metrica_raggio', 'quadretti o euclidea');
  if (TT.regola_copertura !== 'almeno_meta') err(F, 'template.regola_copertura', 'almeno_meta (Magia, «Gittate e geometria»)');
  if (!isIntero(TT.campioni_per_lato) || TT.campioni_per_lato < 2 || TT.campioni_per_lato > 32) err(F, 'template.campioni_per_lato', 'intero da 2 a 32');
  for (const k of ['linea_larghezza', 'misura_max_q']) if (!positivo(TT[k])) err(F, `template.${k}`, 'numero positivo');
  // A.138: il cono parte largo zero dal centro del Q d'origine
  if (!(typeof TT.cono_larghezza_iniziale === 'number' && TT.cono_larghezza_iniziale >= 0)) err(F, 'template.cono_larghezza_iniziale', 'numero da 0 in su (Q)');
  if (!['centro', 'bordo'].includes(TT.cono_vertice)) err(F, 'template.cono_vertice', 'centro (A.138) o bordo');
  for (const f of TT.forme ?? []) {
    const lista = TT.misure_proposte?.[f];
    if (!Array.isArray(lista) || !lista.length || !lista.every((x) => x && Object.values(x).every((v) => positivo(v) && v <= TT.misura_max_q))) err(F, `template.misure_proposte.${f}`, 'elenco di misure in Q');
    if (typeof TT.nomi_forme?.[f] !== 'string') err(F, `template.nomi_forme.${f}`, 'nome della forma');
  }
  if (!Array.isArray(TT.colori) || !TT.colori.length || !TT.colori.every((c) => /^#[0-9a-fA-F]{6}$/.test(String(c?.valore)))) err(F, 'template.colori', 'colori #rrggbb');
  for (const k of ['opacita_riempimento', 'opacita_contorno']) if (!(TT[k] >= 0 && TT[k] <= 1)) err(F, `template.${k}`, 'da 0 a 1');
}
