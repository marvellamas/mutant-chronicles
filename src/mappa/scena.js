// Scena della mappa di battaglia (lotto 1 di docs/battlemap/piano.md; §2 e §4 della specifica): un file per scena
// in scene/<id>.json sul server, con la revisione come gli scontri. Funzioni pure, usate da app, server e test.
//
// { formato: "mutant-scena", versione: 1, id, nome, revisione, creato, aggiornato,
//   mappa: { file, ridotta, larghezza, altezza } | null,     immagini in mappe/ (pixel dell'originale)
//   griglia: { q_px, scosto_x, scosto_y, colore, opacita, spessore?, bloccata, colonne, righe },
//   muri, terreno: maschere di Q in base64 (src/mappa/celle.js),
//   nebbia: { iniziale: "coperta" | "scoperta", coperti: maschera },
//   token: [{ id, rif: { tipo: "partecipante" | "veicolo" | "segnaposto", id }, q: [x, y], ingombro, nascosto, nome?, luce?,
//     (segnaposto = token libero, 12/10: nome, colore?, immagine?, angolo?, blocca?: vale come un Q di muro,
//      bersaglio?: si può scegliere come bersaglio nella linea di tiro e in «Attacca!», senza scheda)
//            direzione?, passeggeri? }]  (veicoli: muso e chi è a bordo, fase 2 lotto 5, src/mappa/veicoli-mappa.js)
//   luce?: { ambiente, zone?: { categoria: maschera } }   luci della scena (fase 2, lotto 4; src/mappa/luce.js); token.luce: raggio in Q
//   porte?: [{ id, q: [x, y], stato: aperta | chiusa | bloccata, segreta, orientamento?: orizzontale | verticale }]   porte (fase 2, lotto 2; src/mappa/porte.js; orientamento dal 07/10)
//   visuale?: { automatica }            nebbia automatica dalla visuale dei PG (fase 2, lotto 3; src/mappa/visuale.js)
//   audio?: { giocatori }               suoni anche nella vista giocatori (07/10; src/mappa/audio.js), spento di norma
//   iniziale?: { quando, token, porte, template, nebbia }   posizione iniziale salvata (src/mappa/iniziale.js, 07/10)
//   sovrapposizioni?: { master?: { nascoste, ancheDurata }, giocatori?: { nascoste, ancheDurata } }
//                                       «Mostra / nascondi template»: template senza durata, muri, porte, terreno (07/10)
//   azioni?: [{ id, token, tipo: 'porta', porta, azione, azp, scontro, round, turno?, quando }]  AzP dei token (A.125)
//   template: [{ id, forma, origine: [x, y], misure: { … in Q }, direzione?, colore?, nome?, durata?, fine_round?,
//                escludi?: [[x, y], …]                       i Q della creatura, esclusi dal suo cono (A.126–A.138)
//                scontro?, nascosto }]                       template ad area (fase 2, lotto 1; src/mappa/template.js)
//   collegamento: { scontro: id | null, bozza: id | null },
//   movimenti: [ … ], annulla: [ … ],                          movimenti del Round e azioni del master (lotto 5)
//   rifai?: [{ blocchi, testo, dopoAnnulla }]                  pila di Ctrl+Y (12/10, src/mappa/annulla.js)
//   turni?: { tutti, token: { id: n } },                       «Nuovo turno» senza scontro aperto (src/mappa/annulla.js)
//   colori?: { pg: { chiave: id }, nemici: { tipo: id } },     colori dei bordi dei token (src/mappa/colori.js)
//   bloccaGiocatori?: true,                                    i tablet dei giocatori vedono ma non muovono (fase 2, lotto 7)
//   pvNemiciGiocatori?: true,                                  i giocatori vedono la barretta dei PV dei nemici (07/10)
//   movimentoGiocatori?: false,                                 diretta del movimento nella vista giocatori spenta (07/10)
//   zocGiocatori?: false,                                      ZoC nella diretta spente (07/10)
//   tablet?: { movimento: turno | sempre, avvisoTurno } }      tablet dei giocatori (fase 2, lotto 7; src/mappa/tablet.js)
import { nuovaMaschera, inBase64, mascheraValida } from './celle.js';
import { erroreSovrapposizioni } from './sovrapposizioni.js';
import { erroreLinea } from './muri-linee.js';
import { tokenDentro } from './token.js';
import { erroreTemplate } from './template.js';
import { errorePorta } from './porte.js';
import { erroreIniziale } from './iniziale.js';
import { erroreLuce, erroreLuceToken, erroreSensiToken } from './luce.js';
import { erroreBordo } from './veicoli-mappa.js';
import { erroreVolo } from './volo.js';

export const ID_SCENA = /^[a-z0-9-]{1,60}$/;
/** Nome dei file in mappe/: lo sceglie il server (nome ridotto + impronta del contenuto). */
export const FILE_MAPPA = /^[a-z0-9-]{1,100}\.(jpg|png|webp)$/;
const ID_RIF = /^[A-Za-z0-9:_.-]{1,120}$/;

const isOggetto = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isIntero = (v) => Number.isInteger(v);
const isTesto = (v) => typeof v === 'string' && v.length > 0;
const isQ = (q) => Array.isArray(q) && q.length === 2 && q.every(isIntero);

/**
 * Colonne e righe della griglia sull'immagine (§4): quanti Q, anche parziali, entrano nei pixel dell'originale
 * dopo lo scostamento del primo quadretto.
 */
export function dimensioniGriglia(mappa, griglia) {
  const q = griglia.q_px;
  return {
    colonne: Math.max(1, Math.ceil((mappa.larghezza - (griglia.scosto_x ?? 0)) / q)),
    righe: Math.max(1, Math.ceil((mappa.altezza - (griglia.scosto_y ?? 0)) / q)),
  };
}

/**
 * Scena nuova, con revisione 0 (il server la porta a 1 al primo salvataggio). Senza immagine, griglia vuota di
 * colonne × righe (predefinite in data/mappa.json → scena); con l'immagine si calcolano dalla griglia. Nebbia
 * iniziale dai dati (§5: coperta).
 */
export function nuovaScena({ id, nome, mappa = null, griglia = {}, colonne, righe, nebbia, dati, adesso = new Date(), semplice = undefined, nebbiaConPg = undefined }) {
  const D = dati.mappa;
  const g = { ...D.griglia.predefinita, ...griglia };
  const dim = mappa ? dimensioniGriglia(mappa, g) : { colonne: colonne ?? D.scena.colonne_predefinite, righe: righe ?? D.scena.righe_predefinite };
  const iniziale = nebbia ?? D.scena.nebbia_iniziale;
  const vuota = () => inBase64(nuovaMaschera(dim.colonne, dim.righe));
  return {
    formato: D.scena.formato,
    versione: D.scena.versione,
    id,
    nome,
    revisione: 0,
    creato: adesso.toISOString(),
    mappa: mappa ? { file: mappa.file, ridotta: mappa.ridotta ?? null, larghezza: mappa.larghezza, altezza: mappa.altezza } : null,
    griglia: { ...g, colonne: dim.colonne, righe: dim.righe },
    muri: vuota(),
    terreno: vuota(),
    nebbia: { iniziale, coperti: inBase64(nuovaMaschera(dim.colonne, dim.righe, iniziale === 'coperta')) },
    token: [],
    template: [],
    porte: [],
    azioni: [],
    collegamento: { scontro: null, bozza: null },
    movimenti: [],
    annulla: [],
    // «Mappa semplice» (N3, src/mappa/semplice.js): chi crea la scena dall'app passa il valore predefinito dei dati
    ...(typeof semplice === 'boolean' ? { semplice } : {}),
    // A.198: la scala dichiarata (Q Base o Q Tattici, src/mappa/scala.js); le scene di prima non l'hanno e sono in Q Base
    scala: D.scale?.predefinita ?? 'base',
    // «La nebbia si apre con i PG» (12/10): acceso di base per le scene nuove create dall'app
    ...(typeof nebbiaConPg === 'boolean' ? { visuale: { automatica: nebbiaConPg } } : {}),
  };
}

/**
 * «Prepara la mappa» di una bozza (ritocchi del 06/10 sul lotto 6): la scena da proporre fra quelle dell'elenco
 * (riassunti di GET /api/scene). Prima quella già collegata alla bozza, poi nessuna (si sceglie o se ne crea una).
 */
export const scenaDellaBozza = (elenco, idBozza) => elenco.find((v) => v.collegamento?.bozza === idBozza)?.id ?? null;

/**
 * Le scene da ricollegare quando la bozza `idBozza` diventa lo scontro `idScontro` («Inizia», difetto 5 del collaudo
 * del lotto 7): gli id dei riassunti (GET /api/scene) collegati a quella bozza.
 */
export const sceneDellaBozza = (elenco, idBozza) => elenco.filter((v) => v.collegamento?.bozza === idBozza && !v.collegamento?.scontro).map((v) => v.id);

/** La scena collegata allo scontro `idScontro` (i token preparati sulla bozza restano: gli id coincidono). */
export const collegaAScontro = (s, idScontro) => ({ ...s, collegamento: { scontro: idScontro, bozza: null } });

/** La scena collegata alla bozza `idBozza` (al posto di qualunque collegamento di prima). */
export const collegaABozza = (s, idBozza) => ({ ...s, collegamento: { scontro: null, bozza: idBozza } });

/** Voce dell'elenco delle scene (GET /api/scene). */
export function riassuntoScena(s, mtime = null) {
  return {
    id: s.id, nome: s.nome, revisione: s.revisione,
    mappa: s.mappa?.file ?? null,
    colonne: s.griglia?.colonne, righe: s.griglia?.righe,
    token: s.token?.length ?? 0,
    collegamento: s.collegamento ?? null,
    semplice: s.semplice === true,
    // ritocchi del 08/10: «Prepara scontro» dice se la posizione iniziale è salvata
    iniziale: s.iniziale?.quando ?? null,
    ...(mtime !== null ? { mtime } : {}),
  };
}

/**
 * Controlla una scena prima di salvarla. Restituisce il primo problema (testo che dice cosa e dove) o null.
 * I limiti vengono da data/mappa.json.
 */
export function validaScena(s, dati) {
  const D = dati?.mappa;
  if (!D) return 'dati della mappa mancanti (data/mappa.json)';
  if (!isOggetto(s)) return 'la scena non è un oggetto';
  if (s.formato !== D.scena.formato) return `formato: «${D.scena.formato}» atteso`;
  if (s.versione !== D.scena.versione) return `versione: ${D.scena.versione} attesa`;
  if (!isTesto(s.id) || !ID_SCENA.test(s.id)) return 'id: lettere minuscole, cifre e trattini (al massimo 60)';
  if (!isTesto(s.nome) || s.nome.length > 120) return 'nome: testo da 1 a 120 caratteri';
  if (!isIntero(s.revisione) || s.revisione < 0) return 'revisione: intero da 0 in su';

  // immagine (§4)
  if (s.mappa !== null && s.mappa !== undefined) {
    const m = s.mappa;
    if (!isOggetto(m)) return 'mappa: oggetto o null';
    if (!FILE_MAPPA.test(String(m.file))) return 'mappa.file: nome di un file di mappe/ atteso';
    if (m.ridotta !== null && m.ridotta !== undefined && !FILE_MAPPA.test(String(m.ridotta))) return 'mappa.ridotta: nome di un file di mappe/ o null';
    if (!isIntero(m.larghezza) || m.larghezza < 1 || !isIntero(m.altezza) || m.altezza < 1) return 'mappa: larghezza e altezza in pixel attese';
  }

  // griglia (§4)
  const g = s.griglia;
  if (!isOggetto(g)) return 'griglia mancante';
  if (typeof g.q_px !== 'number' || g.q_px < D.griglia.q_px_min || g.q_px > D.griglia.q_px_max) return `griglia.q_px: da ${D.griglia.q_px_min} a ${D.griglia.q_px_max} pixel per Q`;
  if (typeof g.scosto_x !== 'number' || typeof g.scosto_y !== 'number') return 'griglia: scosto_x e scosto_y numerici attesi';
  if (typeof g.opacita !== 'number' || g.opacita < 0 || g.opacita > 1) return 'griglia.opacita: da 0 a 1';
  // 13/10: spessore delle linee in pixel; manca nelle scene salvate prima (vale griglia.predefinita.spessore)
  if (g.spessore !== undefined && !(typeof g.spessore === 'number' && g.spessore > 0 && g.spessore <= 10)) return 'griglia.spessore: numero di pixel da 0 a 10, o assente';
  if (!/^#[0-9a-fA-F]{6}$/.test(String(g.colore))) return 'griglia.colore: #rrggbb atteso';
  if (typeof g.bloccata !== 'boolean') return 'griglia.bloccata: vero o falso';
  const { colonne, righe } = g;
  if (!isIntero(colonne) || colonne < 1 || colonne > D.scena.colonne_max) return `griglia.colonne: da 1 a ${D.scena.colonne_max}`;
  if (!isIntero(righe) || righe < 1 || righe > D.scena.righe_max) return `griglia.righe: da 1 a ${D.scena.righe_max}`;

  // maschere (§5, §6)
  if (!mascheraValida(s.muri, colonne, righe)) return 'muri: maschera di Q della dimensione della griglia attesa';
  if (!mascheraValida(s.terreno, colonne, righe)) return 'terreno: maschera di Q della dimensione della griglia attesa';
  // A.224 (03/11): la roccia, facoltativa (le scene di prima non l'hanno). Conta solo dove c'è anche il muro
  // (src/mappa/porte.js → rocciaEffettiva): un Q tolto dai muri non resta roccia da attraversare.
  if (s.roccia !== undefined && !mascheraValida(s.roccia, colonne, righe)) return 'roccia: maschera di Q della dimensione della griglia attesa';
  if (!isOggetto(s.nebbia) || !D.scena.nebbie_iniziali.includes(s.nebbia.iniziale)) return `nebbia.iniziale: ${D.scena.nebbie_iniziali.join(' o ')}`;
  if (!mascheraValida(s.nebbia.coperti, colonne, righe)) return 'nebbia.coperti: maschera di Q della dimensione della griglia attesa';

  // token (§7)
  if (!Array.isArray(s.token) || s.token.length > D.scena.token_max) return `token: elenco di al massimo ${D.scena.token_max}`;
  const idToken = new Set();
  const rifPartecipanti = new Set();
  for (const [i, t] of s.token.entries()) {
    const k = `token[${i}]`;
    if (!isOggetto(t) || !isTesto(t.id) || !ID_RIF.test(t.id)) return `${k}.id mancante o non valido`;
    if (idToken.has(t.id)) return `${k}: id «${t.id}» ripetuto`;
    idToken.add(t.id);
    if (!isOggetto(t.rif) || !D.token.riferimenti.includes(t.rif.tipo)) return `${k}.rif.tipo: ${D.token.riferimenti.join(', ')}`;
    if (t.rif.tipo !== 'segnaposto' && (!isTesto(t.rif.id) || !ID_RIF.test(t.rif.id))) return `${k}.rif.id mancante`;
    if (t.rif.tipo === 'segnaposto' && (!isTesto(t.nome) || t.nome.length > 60)) return `${k}.nome: il segnaposto ha un nome (al massimo 60 caratteri)`;
    // 12/10: token liberi (richiesta di Davide, src/mappa/editor.js): pedine fuori dallo scontro, senza scheda e
    // senza regole — un carro, una statua, un PNG di passaggio. «blocca» le fa valere come un Q di muro.
    if (t.rif.tipo === 'segnaposto') {
      if (t.blocca !== undefined && typeof t.blocca !== 'boolean') return `${k}.blocca: vero o falso`;
      // 12/10 (punto 6): «Bersaglio»: si può scegliere nella linea di tiro e in «Attacca!», senza scheda
      if (t.bersaglio !== undefined && typeof t.bersaglio !== 'boolean') return `${k}.bersaglio: vero o falso`;
      if (t.colore !== undefined && (!isTesto(t.colore) || !/^#[0-9a-f]{6}$/i.test(t.colore))) return `${k}.colore: #rrggbb`;
      if (t.immagine !== undefined && t.immagine !== null && (!isTesto(t.immagine) || t.immagine.length > 200)) return `${k}.immagine: nome del file della Galleria`;
      if (t.angolo !== undefined && t.angolo !== null && (!Number.isFinite(t.angolo) || t.angolo < 0 || t.angolo >= 360)) return `${k}.angolo: da 0 a 359 gradi`;
    } else if (t.blocca !== undefined || t.bersaglio !== undefined) {
      return `${k}.${t.blocca !== undefined ? 'blocca' : 'bersaglio'}: solo per i token liberi`;
    }
    if (t.rif.tipo === 'partecipante') {
      if (rifPartecipanti.has(t.rif.id)) return `${k}: il partecipante «${t.rif.id}» ha già un token`;
      rifPartecipanti.add(t.rif.id);
    }
    // A.167 (18/10): anche le creature hanno l'ingombro della scheda, rettangolare e oltre 3 × 3 (data/mappa.json →
    // token.creatura_ingombro_max); i veicoli restano al loro massimo; i token liberi ai lati ammessi
    const rettangolo = Array.isArray(t.ingombro);
    const massimo = t.rif.tipo === 'veicolo' ? D.token.veicolo_ingombro_max : D.token.creatura_ingombro_max;
    // lotto 172 (A.238): una sagoma ruotata ha un riquadro più grande dei suoi lati (la Neverlost 34 × 20 a 45° sta in circa
    // 38 × 38): il massimo vale per i lati veri (`base`), il riquadro deve solo essere intero e positivo
    const lati = Array.isArray(t.base) && t.base.length === 2 && Number.isFinite(t.angolo) ? t.base : null;
    const entro = (n) => isIntero(n) && n >= 1 && (lati ? true : n <= massimo);
    if (lati && !lati.every((n) => isIntero(n) && n >= 1 && n <= massimo)) return `${k}.base: i lati della sagoma da 1 a ${massimo} Q`;
    if (rettangolo && (!['veicolo', 'partecipante'].includes(t.rif.tipo) || t.ingombro.length !== 2 || !t.ingombro.every(entro))) {
      return `${k}.ingombro: [colonne, righe] solo per i veicoli e le creature, da 1 a ${massimo} Q`;
    }
    if (!rettangolo && !D.token.ingombri_ammessi.includes(t.ingombro) && !(t.rif.tipo === 'partecipante' && isIntero(t.ingombro) && t.ingombro >= 1 && t.ingombro <= D.token.creatura_ingombro_max)) {
      return `${k}.ingombro: ${D.token.ingombri_ammessi.join(', ')} Q per lato${t.rif.tipo === 'partecipante' ? ` (le creature fino a ${D.token.creatura_ingombro_max})` : ''}`;
    }
    if (!isQ(t.q) || !tokenDentro(t, colonne, righe)) return `${k}.q: il token deve stare tutto dentro la griglia`;
    // A.223 (03/11): il segno della testa spostato a mano dal Direttore, nel sistema del corpo (src/mappa/sagoma.js → spostaTesta)
    if (t.testa !== undefined && !(isOggetto(t.testa) && ['avanti', 'lato'].every((c) => Number.isFinite(t.testa[c]) && Math.abs(t.testa[c]) <= massimo))) return `${k}.testa: { avanti, lato } in Q, entro la sagoma`;
    if (typeof t.nascosto !== 'boolean') return `${k}.nascosto: vero o falso`;
    { const e = erroreLuceToken(t.luce, dati); if (e) return `${k}.${e}`; }
    // A.143: sensi speciali accesi dal master (visione notturna, termica, Vista Felina)
    { const e = erroreSensiToken(t.sensi, dati); if (e) return `${k}.${e}`; }
    // veicoli (fase 2, lotto 5): muso e chi è a bordo; un partecipante a bordo non ha anche un token in mappa
    { const e = erroreBordo(t, D); if (e) return `${k}.${e}`; }
    // 08/10: token in volo (src/mappa/volo.js)
    { const e = erroreVolo(t, D); if (e) return `${k}.${e}`; }
    for (const p of t.passeggeri ?? []) {
      if (rifPartecipanti.has(p.rif.id)) return `${k}.passeggeri: il partecipante «${p.rif.id}» ha già un token`;
      rifPartecipanti.add(p.rif.id);
      if (idToken.has(p.id)) return `${k}.passeggeri: id «${p.id}» ripetuto`;
      idToken.add(p.id);
    }
  }

  // template ad area (§10; fase 2, lotto 1: src/mappa/template.js → erroreTemplate)
  if (!Array.isArray(s.template) || s.template.length > D.scena.template_max) return `template: elenco di al massimo ${D.scena.template_max}`;
  const idTemplate = new Set();
  for (const [i, t] of s.template.entries()) {
    const k = `template[${i}]`;
    if (!isOggetto(t) || !isTesto(t.id) || !ID_RIF.test(t.id) || idTemplate.has(t.id)) return `${k}.id mancante o ripetuto`;
    idTemplate.add(t.id);
    const e = erroreTemplate(t, D.template);
    if (e) return `${k}.${e}`;
    if (!isQ(t.origine) || t.origine[0] < 0 || t.origine[1] < 0 || t.origine[0] >= colonne || t.origine[1] >= righe) return `${k}.origine: un Q della griglia`;
    if (!isOggetto(t.misure) || !Object.values(t.misure).every((v) => typeof v === 'number' && v > 0)) return `${k}.misure: misure in Q positive`;
    if (t.scontro !== undefined && t.scontro !== null && !(isTesto(t.scontro) && ID_SCENA.test(t.scontro))) return `${k}.scontro: id di scontro o null`;
    if (t.fine_round !== undefined && t.fine_round !== null && !isIntero(t.fine_round)) return `${k}.fine_round: intero o null`;
    if (typeof t.nascosto !== 'boolean') return `${k}.nascosto: vero o falso`;
  }

  if (s.visuale !== undefined && (!isOggetto(s.visuale) || typeof s.visuale.automatica !== 'boolean')) return 'visuale: { automatica: vero o falso } atteso';
  // «Mappa semplice» (N3): facoltativo; le scene di prima non lo hanno e valgono come spento
  if (s.semplice !== undefined && typeof s.semplice !== 'boolean') return 'semplice: vero o falso atteso';
  // A.198: la scala dichiarata; facoltativa (le scene di prima sono in Q Base)
  if (s.scala !== undefined && !(dati?.mappa?.scale?.elenco ?? [{ id: 'base' }]).some((x) => x.id === s.scala)) return `scala: una fra ${(dati?.mappa?.scale?.elenco ?? [{ id: 'base' }]).map((x) => x.id).join(', ')}`;
  if (s.audio !== undefined && (!isOggetto(s.audio) || typeof s.audio.giocatori !== 'boolean')) return 'audio: { giocatori: vero o falso } atteso';
  // fase 2, lotto 4: luci (facoltative; scene di prima: Luce sufficiente)
  if (s.luce !== undefined) { const e = erroreLuce(s.luce, dati, (m) => mascheraValida(m, colonne, righe)); if (e) return `luce.${e}`; }
  if (s.iniziale !== undefined) { const e = erroreIniziale(s.iniziale, (m) => mascheraValida(m, colonne, righe)); if (e) return `iniziale.${e}`; }
  // Cosa si vede sopra la mappa (M1 dell'11/10): un interruttore per livello e per lato; il formato di prima
  // ({ nascoste, ancheDurata }) resta valido e si converte alla lettura (src/mappa/sovrapposizioni.js)
  { const e = erroreSovrapposizioni(s.sovrapposizioni, dati); if (e) return e; }
  // muri disegnati a mano libera (M2 dell'11/10; src/mappa/muri-linee.js): facoltativi, le scene di prima non li hanno
  if (s.muriLinee !== undefined) {
    const ML = dati.mappa?.muri_linee ?? {};
    if (!Array.isArray(s.muriLinee) || s.muriLinee.length > (ML.linee_max ?? 0)) return `muriLinee: elenco di al massimo ${ML.linee_max}`;
    const idLinee = new Set();
    for (const [i, l] of s.muriLinee.entries()) {
      const e = erroreLinea(l, ML, colonne, righe);
      if (e) return `muriLinee[${i}].${e}`;
      if (idLinee.has(l.id)) return `muriLinee[${i}].id ripetuto`;
      idLinee.add(l.id);
    }
  }
  // porte (fase 2, lotto 2; A.125): un Q ciascuna, stato e segreta; le azioni dei token (AzP del Round)
  if (s.porte !== undefined) {
    if (!Array.isArray(s.porte) || s.porte.length > (D.porte?.porte_max ?? 0)) return `porte: elenco di al massimo ${D.porte?.porte_max}`;
    const idPorte = new Set();
    const posti = new Set();
    for (const [i, p] of s.porte.entries()) {
      const e = errorePorta(p, colonne, righe);
      if (e) return `porte[${i}].${e}`;
      if (idPorte.has(p.id)) return `porte[${i}].id ripetuto`;
      if (posti.has(p.q.join())) return `porte[${i}].q: c'è già una porta su quel Q`;
      idPorte.add(p.id);
      posti.add(p.q.join());
    }
  }
  if (s.azioni !== undefined) {
    if (!Array.isArray(s.azioni) || s.azioni.length > (D.porte?.azioni_max ?? 0)) return `azioni: elenco di al massimo ${D.porte?.azioni_max}`;
    for (const [i, a] of s.azioni.entries()) {
      if (!isOggetto(a) || !isTesto(a.token) || a.tipo !== 'porta' || !['apri', 'chiudi'].includes(a.azione) || !isIntero(a.azp)) return `azioni[${i}]: { token, tipo: porta, azione: apri | chiudi, azp } atteso`;
    }
  }

  // collegamento allo scontro o alla bozza di «Prepara scontro» (§4)
  const c = s.collegamento;
  if (!isOggetto(c)) return 'collegamento: { scontro, bozza } atteso';
  for (const campo of ['scontro', 'bozza']) {
    if (c[campo] !== null && c[campo] !== undefined && !(isTesto(c[campo]) && ID_SCENA.test(c[campo]))) return `collegamento.${campo}: id di scontro o null`;
  }

  if (s.archiviata !== undefined && typeof s.archiviata !== 'boolean') return 'archiviata: vero o falso';
  if (!Array.isArray(s.movimenti) || s.movimenti.length > D.scena.movimenti_max) return `movimenti: elenco di al massimo ${D.scena.movimenti_max}`;
  if (!Array.isArray(s.annulla) || s.annulla.length > D.scena.annulla_max) return `annulla: elenco di al massimo ${D.scena.annulla_max}`;
  // 12/10: pila «rifai» (Ctrl+Y, src/mappa/annulla.js). Facoltativa: le scene di prima non ce l'hanno.
  if (s.rifai !== undefined && (!Array.isArray(s.rifai) || s.rifai.length > D.scena.annulla_max)) return `rifai: elenco di al massimo ${D.scena.annulla_max}`;
  if (s.bloccaGiocatori !== undefined && typeof s.bloccaGiocatori !== 'boolean') return 'bloccaGiocatori: vero o falso';
  if (s.pvNemiciGiocatori !== undefined && typeof s.pvNemiciGiocatori !== 'boolean') return 'pvNemiciGiocatori: vero o falso';
  for (const k of ['movimentoGiocatori', 'zocGiocatori']) if (s[k] !== undefined && typeof s[k] !== 'boolean') return `${k}: vero o falso`;
  // fase 2, lotto 7: tablet dei giocatori (src/mappa/tablet.js)
  if (s.tablet !== undefined) {
    const t = s.tablet;
    if (!isOggetto(t)) return 'tablet: { movimento, avvisoTurno } atteso';
    if (t.movimento !== undefined && !['turno', 'sempre'].includes(t.movimento)) return 'tablet.movimento: turno o sempre';
    if (t.avvisoTurno !== undefined && typeof t.avvisoTurno !== 'boolean') return 'tablet.avvisoTurno: vero o falso';
  }
  if (s.colori !== undefined) {
    if (!isOggetto(s.colori) || !isOggetto(s.colori.pg) || !isOggetto(s.colori.nemici)) return 'colori: { pg, nemici } attesi';
    for (const [k, tav] of [['pg', D.colori.pg], ['nemici', D.colori.nemici]]) {
      for (const [chi, id] of Object.entries(s.colori[k])) if (!tav.some((c) => c.id === id)) return `colori.${k}.${chi}: colore «${id}» non nella tavolozza`;
    }
  }
  if (s.turni !== undefined) {
    if (!isOggetto(s.turni) || !isIntero(s.turni.tutti) || s.turni.tutti < 0 || !isOggetto(s.turni.token)) return 'turni: { tutti, token } attesi';
    for (const [id, n] of Object.entries(s.turni.token)) if (!isIntero(n) || n < 0) return `turni.token.${id}: intero da 0 in su`;
  }
  return null;
}

/** Nome della scena ridotto a id: minuscole senza accenti, cifre e trattini. */
const ridotto = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'scena';
const due = (n) => String(n).padStart(2, '0');

// Lotto 273: due scene con lo stesso nome nell'elenco non si distinguono. Il nome che l'app propone è sempre libero; uno
// scritto a mano uguale a un altro si accetta, con un avviso. Le scene già salvate non cambiano nome.
const confronto = (t) => String(t ?? '').trim().toLocaleLowerCase('it');

/** C'è già una scena che si chiama così? (maiuscole e spazi ai bordi non contano) */
export function nomeGiaUsato(nome, esistenti = []) {
  return esistenti.some((e) => confronto(e) === confronto(nome));
}

/** Il nome proposto se è libero, altrimenti «proposto 2», «proposto 3»… (al massimo 120 caratteri). */
export function nomeLibero(proposto, esistenti = []) {
  const base = String(proposto ?? '').trim().slice(0, 120) || 'Nuova scena';
  let nome = base;
  for (let n = 2; nomeGiaUsato(nome, esistenti); n += 1) nome = `${base.slice(0, 119 - String(n).length)} ${n}`;
  return nome;
}

/** La frase dell'avviso quando il nome scelto è già di un'altra scena. */
export const avvisoNomeDoppio = (nome) => `C’è già una scena che si chiama «${nome}»: nell’elenco avranno lo stesso nome (si cambia con «Rinomina»).`;

/** Id di una scena nuova dal nome e dall'ora: «cripta-20261006-201500» (id e nome del file in scene/). */
export function idScena(nome, d = new Date()) {
  return `${ridotto(nome)}-${d.getFullYear()}${due(d.getMonth() + 1)}${due(d.getDate())}-${due(d.getHours())}${due(d.getMinutes())}${due(d.getSeconds())}`;
}

/**
 * Copia di una scena con un altro id e un altro nome («Duplica» della plancia): stessa immagine, stessa griglia,
 * stesse maschere e token; revisione 0, senza registro dei movimenti né annulla, non archiviata.
 */
export function duplicaScena(s, { id, nome, adesso = new Date() }) {
  const { aggiornato, archiviata, turni, ...resto } = structuredClone(s);
  return { ...resto, id, nome, revisione: 0, creato: adesso.toISOString(), movimenti: [], annulla: [] };
}
