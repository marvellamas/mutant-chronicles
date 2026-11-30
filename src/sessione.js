// Modalità tavolo (docs/roadmap-equipaggiamento-e-scheda.md, §3): i valori attuali della
// sessione di gioco. Stanno in un blocco `sessione` separato da creazione e livelli e NON si
// ricalcolano: quando un massimo cambia (nuovo livello, tabella modificata) il valore attuale
// viene solo limitato al nuovo massimo, mai riazzerato. Funzioni pure.
//
// sessione = { pvAttuali, pmAttuali, puntiEroe, distintivi, statiAttivi: [id], ferite,
//              affaticamento, munizioni: { uid: { colpi, riserve, parziali, vuoti, celle?, senzaCella?, senzaCaricatore? } }, scorte: { uid: consumate },
//              chroma: { uid: { pmAttuali, iniziale?, unita?, prima?, daConvertire? } } (iniziale: PM impostati per un contenitore trovato, E&L 2; unita 'CM' per le Cariche Mistiche, lotto 171),
//              caricoExtra, crediti, creditiIniziali, condizioniOggetti: [uid], attacchi: { uid: scelte },
//              lanci: { incantesimo: scelte }, integrita: { uid: piAttuali }, nec: { chiave: attuale },
//              round, ultimaTecnica, tecnicheAttive, note }
// round, ultimaTecnica, tecnicheAttive: Tecniche Interiori al tavolo (Giocatore §8.9.1, src/tecniche.js):
// contatore dei Round della sessione («Nuovo Round»), l'ultima attivazione { id, round } per il limite
// di una per Round, gli effetti attivi [{ id, dal, al }] con la loro durata (al = ultimo Round, null =
// finché non si termina). «Nuova sessione» li riporta al Round 1, senza Tecniche attive.
// nec: riserva attuale dei NEC (Equipaggiamento 0.22, §5.4; src/equipaggiamento.js → riserveNec): cariche di NEC, pacchi, CEC,
// MEC e BEC (chiave «uid#c»), cariche, usi o ore degli apparecchi che li comprendono; i nuovi partono carichi; «Nuova sessione»
// non li ricarica. L'elettronica ordinaria non si conta (§5.4.3): i valori salvati prima restano nel file senza contatore, e una
// riserva salvata in Lx, in UE o in ore di un oggetto ora in cariche è «da convertire» (A.193).
// trasformatori: tampone di ogni trasformatore (Equipaggiamento §5.4.6, src/trasformatori.js): { uid: { colore, tamponi } }.
// integrita: PI attuali degli oggetti con PI (Armamenti §7.2.1: «si annotano separatamente quelli
// attuali»), entro 0 e i massimi del catalogo; gli oggetti nuovi partono integri (formato 7).
// lanci: le ultime scelte del pannello «Lancia!» per ogni incantesimo (src/ui/lancio.js).
// attacchi: le ultime scelte del pannello «Attacca!» per ogni arma (src/ui/attacco.js), per il
// prossimo tiro con le stesse scelte (anche l'Imbracciatura).
// munizioni: per ogni arma a distanza della lista, i colpi nel caricatore (limitati alla sua
// capacità, dal catalogo), le riserve (caricatori pieni di scorta), i caricatori parziali tolti
// (colpi rimasti) e quelli vuoti. scorte: munizioni sciolte e celle dell'inventario consumate
// ricaricando (la quantità della voce resta la scelta del giocatore). Ricarica: src/ricarica.js.
// chroma: PM attuali di ogni contenitore di Chroma (Magia sez. 6), limitati alla sua capacità. Non
// si ricaricano con «Ricarica» né con «Nuova sessione»: solo convertendo PM (Magia sez. 6, §7.5.1).
// ferite: 0 = nessuna, 1…5 = gli Stati di Ferita di regole.json (§5.14), 6 = oltre Grave (Morente).
// morente: contatore di Morente (A.159, src/morente.js), { dal: Round d'ingresso, iniziale: COS, tolti? };
//   dal lotto 193 `attivo: false` segna il contatore **disattivato** da una stabilizzazione, che non è un
//   contatore esaurito. morte: la morte registrata dal Direttore, { registrata, quando, da?, motivo? }.
// C'è solo quando il personaggio è Morente; i Round che restano si ricavano dal Round corrente.
// affaticamento: indice in regole.json → affaticamento.stati (§5.19), 0 = Riposato.
// corruzione: indice in regole.json → corruzione.stati (§5.20), 0 = Umano; «Nuova sessione» non lo azzera.
// caricoExtra: kg trasportati oltre all'equipaggiamento (bottino, una creatura trasportata con il
// suo equipaggiamento: §5.2.6), sommati al peso degli oggetti per il carico (src/carico.js).
// condizioniOggetti: oggetti con effetti situazionali la cui condizione è accesa al tavolo (corredo
// di sopravvivenza nell'ambiente scelto, abiti eleganti in un ambiente formale…): i loro effetti
// entrano nei VA effettivi (src/condizioni.js, docs/effetti-oggetti.md).
// crediti: crediti attuali (§2.16.28), null finché la dotazione iniziale non è nell'inventario.
// creditiIniziali: l'ultimo saldo iniziale visto; se il saldo cambia (dotazione rifatta, tabella
// modificata) i crediti attuali si spostano della stessa differenza, così le spese restano.
import { allineaStorico } from './storico.js';
import { allineaTiri } from './tiri-scheda.js';
import { normalizzaCircostanze } from './circostanze.js';
import { normalizzaTemporanei } from './temporanei.js';
import { valoreTiro } from './tiri.js';
import { SENZ_ARMI } from './attacco.js';
import { saldoIniziale } from './dotazioni.js';
import { infoRicarica, eseguiRicarica, perOperazione, allineaCarichini, usaCarichino, riempiCarichino, togliCella, inserisciCella, variaPiCella, separaCellaDiScorta, riempiCaricatori, togliCaricatore, inserisciCaricatore, riempiCaricatore } from './ricarica.js';
import { caricatori, contenitori, normalizzaEquipaggiamento, catalogo, risolvi, riserveNec, granateDaLancio } from './equipaggiamento.js';
import { elencoTrasformatori, statoTrasformatore } from './trasformatori.js';
import { oggettiConPi } from './protezione.js';
import { attivaTecnica, nuovoRound, terminaTecnica, allineaTecnicheAttive, tecnicaDi } from './tecniche.js';
import { allineaIncantesimiAttivi } from './durate-incantesimi.js';
import { allineaImpianti } from './impianti.js';
import { allineaMorente, statoMorente, togliRound } from './morente.js';
import { allineaAttivazioniArmi, attivaArma, terminaArma } from './attivazione-arma.js';
import { allineaContenitori, commutaContenitore } from './schermatura.js';
import { allineaUsiTalenti, usaUnaVolta, azzeraUso, vociConUso, rinnovaSessione } from './usi-talenti.js';
import { interoRiserva, conFrazione } from './cariche-mistiche.js';

const isOggetto = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const limita = (v, min, max) => Math.min(max, Math.max(min, v));
const intero = (v, predefinito) => (Number.isInteger(v) ? v : predefinito);
/** kg ≥ 0 con un decimale; altro → 0. */
const chili = (v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.round(v * 10) / 10 : 0);

/**
 * Massimi e limiti della sessione per il personaggio attuale.
 * @param scheda risultato di calcolaScheda({ creazione, livelli })
 */
export function massimiSessione(scheda, creazione, dati) {
  const pe = dati.regole.punti_eroe;
  return {
    pv: scheda.pv ?? 0,
    pm: scheda.pm ?? 0,
    puntiEroe: pe.riserva_massima, // §1.8.3, §2.15: il massimo posseduto è sempre 10
    puntiEroeIniziali: valoreTiro(creazione?.puntiEroe) ?? 0,
    distintiviPerPuntoEroe: pe.distintivi_per_punto_eroe,
    ferite: dati.regole.ferite.stati.length + 1, // l'ultimo gradino è «oltre Grave» (Morente, A.159)
    // A.159: contatore di Morente pari alla COS intera effettiva, e le sue regole (src/morente.js)
    cos: ((c) => (c && typeof c === 'object' ? c.valore : c) ?? null)(scheda?.caratteristiche?.[dati.regole.ferite.morente?.contatore?.caratteristica ?? 'COS']),
    morente: dati.regole.ferite.morente ?? null,
    affaticamento: dati.regole.affaticamento.stati.length - 1,
    corruzione: (dati.regole.corruzione?.stati?.length ?? 1) - 1,
    stati: dati.regole.stati.elenco.map((s) => s.id),
    // bonus e malus di circostanza (src/circostanze.js): limiti e categorie dai dati
    circostanza: dati.regole.circostanza ?? null,
    // modificatori temporanei di Caratteristica (src/temporanei.js)
    temporanei: dati.regole.caratteristiche_temporanee ?? null,
    sigle: dati.caratteristiche.caratteristiche.map((c) => c.sigla),
    // uid di tutti gli oggetti della lista: le scelte di «Attacca!» si conservano per ogni arma (anche ravvicinata)
    oggetti: normalizzaEquipaggiamento(creazione?.equipaggiamento).map((v) => v.uid),
    // capacità del caricatore di ogni arma a distanza della lista (uid → numero o null)
    caricatori: caricatori(normalizzaEquipaggiamento(creazione?.equipaggiamento), dati),
    // modo di ricarica e scorte compatibili di ogni arma a distanza (Giocatore §5.1.1, Armamenti §7.20.2)
    // armi caricate direttamente: 2 munizioni per operazione, 4 con Ricarica Migliorata (A.135)
    ricarica: dati.equipaggiamento ? Object.fromEntries(Object.entries(infoRicarica(normalizzaEquipaggiamento(creazione?.equipaggiamento), dati))
      .map(([uid, x]) => [uid, x.singolo ? { ...x, perOperazione: perOperazione(x, (scheda?.talentiLiberi ?? []).map((t) => t.id), dati) } : x])) : {},
    // carichini della lista (A.135): uid della voce → quantità; colpi di ogni carichino
    carichini: dati.equipaggiamento ? quantitaCarichini(normalizzaEquipaggiamento(creazione?.equipaggiamento), dati) : {},
    colpiCarichino: dati.equipaggiamento?.file?.munizioni?.ricarica?.carichini?.colpi ?? 6,
    // regole della ricarica (costi delle operazioni, tempo del riempimento, PI delle celle: A.243–A.245, A.249, A.250)
    regoleRicarica: dati.equipaggiamento?.file?.munizioni?.ricarica ?? null,
    piCella: dati.equipaggiamento?.file?.munizioni?.ricarica?.integrita_celle?.pi_max ?? 2,
    // granate da lancio della lista (uid → quantità): un lancio a mano consuma una granata (Armamenti §7.20.3)
    granate: dati.equipaggiamento ? granateDaLancio(normalizzaEquipaggiamento(creazione?.equipaggiamento), dati) : {},
    // capacità di ogni contenitore di Chroma (uid → PM)
    contenitori: Object.fromEntries(contenitori(normalizzaEquipaggiamento(creazione?.equipaggiamento), dati).map((c) => [c.uid, c.capacita])),
    // revisione «Cariche Mistiche» (lotto 171): i contenitori in CM, con la capacità in PM di prima (per la A.193)
    contenitoriCm: Object.fromEntries(contenitori(normalizzaEquipaggiamento(creazione?.equipaggiamento), dati).filter((c) => c.unita === 'CM').map((c) => [c.uid, { capacita: c.capacita, precedente: c.precedentePm ?? null }])),
    // E&L 2 (A.19): acquistato pieno (regole.json → chroma); trovato con i PM impostati nella voce
    contenitoreNuovo: dati.regole.chroma?.contenitore_nuovo ?? 'pieno',
    contenitoriIniziali: Object.fromEntries(contenitori(normalizzaEquipaggiamento(creazione?.equipaggiamento), dati).filter((c) => c.pmIniziali !== null).map((c) => [c.uid, c.pmIniziali])),
    // oggetti con effetti situazionali: solo questi possono avere la condizione accesa
    oggettiSituazionali: oggettiSituazionali(creazione, dati, scheda),
    // §2.16.28–29: crediti iniziali meno i conguagli, o null senza dotazione iniziale
    creditiIniziali: dati.dotazioni ? saldoIniziale(creazione, dati) : null,
    // condizioni delle armi al tavolo (Giocatore §5.17, A.49): id ammessi
    condizioniArmi: (dati.regole.condizioni_armi?.elenco ?? []).map((c) => c.id),
    // PI massimi degli oggetti con PI (uid → PI), Armamenti §7.2.1
    integrita: dati.equipaggiamento && dati.regole.integrita ? piMassimi(creazione, dati) : null,
    // Tecniche Interiori apprese (id): solo queste possono essere attive (src/tecniche.js)
    tecniche: (scheda?.tecniche ?? []).map((t) => t.id),
    // riserve dei NEC (chiave → massimo in UE, ore o usi; Lx solo per il lotto 2), Equipaggiamento §5.4
    nec: dati.equipaggiamento && dati.regole.nec ? Object.fromEntries(riserveNec(normalizzaEquipaggiamento(creazione?.equipaggiamento), dati).map((x) => [x.chiave, x.massimo])) : null,
    // riserve in cariche che nel file erano in Lx, in UE o in ore (chiave nuova → chiavi di prima): «da convertire», A.193
    necDaConvertire: dati.equipaggiamento && dati.regole.nec ? Object.fromEntries(riserveNec(normalizzaEquipaggiamento(creazione?.equipaggiamento), dati).filter((x) => x.chiaviPrima?.length).map((x) => [x.chiave, x.chiaviPrima])) : null,
    // capacità di prima (Lx, UE o ore) per convertire le riserve con la frazione, A.193: chiave nuova → { chiave di prima: capacità }
    necPrecedenti: dati.equipaggiamento && dati.regole.nec ? Object.fromEntries(riserveNec(normalizzaEquipaggiamento(creazione?.equipaggiamento), dati).filter((x) => x.precedenti).map((x) => [x.chiave, x.precedenti])) : null,
    // trasformatori dell'Inventario (§5.4.6): uid → colori gestiti (1 o 3), per i tamponi al tavolo
    trasformatori: dati.equipaggiamento ? Object.fromEntries(elencoTrasformatori(normalizzaEquipaggiamento(creazione?.equipaggiamento), dati).map((t) => [t.uid, { colori: t.colori, tampone: t.tampone }])) : {},
    // lotto 175: la frequenza degli usi limitati (chiave → frequenza), per «Nuova sessione» (src/usi-talenti.js)
    usi: Object.fromEntries(vociConUso(scheda).map((v) => [v.chiave, v.frequenza])),
  };
}

/** PI massimi degli oggetti della lista che hanno PI (src/protezione.js). */
function piMassimi(creazione, dati) {
  const cat = catalogo(dati);
  const oggetti = normalizzaEquipaggiamento(creazione?.equipaggiamento).map((v) => risolvi(v, cat));
  return Object.fromEntries(oggettiConPi(oggetti, dati).filter((x) => !x.gruppo).map((x) => [x.uid, x.piMax]));
}

/** PI attuali: gli oggetti nuovi partono integri, i valori restano entro 0 e i massimi. */
function allineaIntegrita(v, m) {
  const src = isOggetto(v) ? v : {};
  if (!m.integrita) return Object.fromEntries(Object.entries(src).filter(([, n]) => Number.isInteger(n) && n >= 0));
  return Object.fromEntries(Object.entries(m.integrita).map(([uid, max]) => [uid, limita(intero(src[uid], max), 0, max)]));
}

/**
 * A.193 (risposta di Davide del 30/10/2026): una riserva salvata in Lx, in UE o in ore di un oggetto che ora si conta in
 * cariche passa alle cariche conservando la **frazione** residua (una cella a metà vale metà della capacità nuova, senza
 * equivalenza universale). Il valore di prima resta nel file sotto la sua chiave e il dettaglio in `necConvertite`. Si fa
 * una volta sola: con la chiave nuova già nel file non si ripete. Senza la capacità di prima certa (`necPrecedenti`) la
 * riserva resta «da convertire».
 * A.252 (Davide, 06/11/2026, supera la A.228): nella riserva non resta nessuna frazione. Il conto esatto si fa come
 * prima (31 ore su 40 di una tuta da 10 cariche sono 7,75 cariche) e poi sale all'intero superiore, una volta sola: 8.
 * L'esatto resta nel registro `necConvertite`, cioè nello storico, e dice da dove si viene.
 * @returns {{ da, valore, capacita, esatto, applicato, massimo }|null}
 */
export function convertiRiservaNec(src, m, chiave) {
  const prima = m.necDaConvertire?.[chiave];
  const cap = m.necPrecedenti?.[chiave];
  if (!prima || !cap || chiave in src) return null;
  const da = prima.find((k) => Number.isInteger(src[k]) && Number.isFinite(cap[k]) && cap[k] > 0);
  if (da === undefined) return null;
  const massimo = m.nec[chiave];
  const esatto = Math.round(Math.max(0, Math.min(1, src[da] / cap[da])) * massimo * 1e6) / 1e6;
  const applicato = Math.min(massimo, interoRiserva(esatto));
  // il segno `a252` dice che l'arrotondamento è già stato fatto: spendendo cariche la riserva non deve risalire
  return { da, valore: src[da], capacita: cap[da], esatto, applicato, massimo, ...(conFrazione(esatto) ? { a252: { prima: esatto } } : {}) };
}

const conConvertite = (c) => (Object.keys(c).length ? { necConvertite: c } : {});

/**
 * A.252 (06/11/2026): una conversione registrata prima aveva lasciato nella riserva un valore non intero — per difetto
 * (lotto 149) o con la frazione (A.228, lotto 173). Ora la riserva sale all'intero superiore dell'esatto, **una volta
 * sola**: il segno `a252` nel registro dice che è già stata portata lì, e il valore di prima resta scritto.
 * @returns {number} quanto aggiungere alla riserva salvata, 0 se non c'è niente da fare
 */
function daPortareAllIntero(c, salvato) {
  if (!isOggetto(c) || c.a252 || !Number.isFinite(c.esatto)) return 0;
  const ora = Number.isFinite(salvato) ? salvato : c.applicato;
  if (!Number.isFinite(ora)) return 0;
  const voluto = Math.min(interoRiserva(c.esatto), Number.isFinite(c.massimo) ? c.massimo : Infinity);
  return voluto - ora > 1e-9 ? arrotonda6(voluto - ora) : 0;
}
const arrotonda6 = (x) => Math.round(x * 1e6) / 1e6;

/** Registro delle conversioni fatte (chiave nuova → dettaglio) finché la riserva c'è ancora. */
function allineaNecConvertite(sessioneNec, vecchie, m) {
  const src = isOggetto(sessioneNec) ? sessioneNec : {};
  const out = {};
  for (const [k, c] of Object.entries(isOggetto(vecchie) ? vecchie : {})) {
    if (!(m.nec && k in m.nec && isOggetto(c))) continue;
    const r = daPortareAllIntero(c, isOggetto(sessioneNec) ? sessioneNec[k] : undefined);
    // A.252: la riserva sale all'intero superiore una volta sola; il valore di prima resta qui, nello storico
    out[k] = r ? { ...c, a252: { prima: arrotonda6((Number.isFinite(sessioneNec?.[k]) ? sessioneNec[k] : c.applicato)), aggiunto: r } } : c;
  }
  for (const k of Object.keys(m.nec ?? {})) {
    const c = convertiRiservaNec(src, m, k);
    if (c) out[k] = c;
  }
  return out;
}

/**
 * A.252: le riserve sono intere, quindi un − non può più essere «pagato» con un residuo (il controllo della A.228 non
 * ha più niente da trovare). Resta solo per i file aperti prima dell'arrotondamento, dentro lo stesso giro.
 */
const pagaColResiduo = (valore, delta) => delta < 0 && valore + delta < -1e-9 && conFrazione(valore);

/** Valore di una riserva: un numero finito ≥ 0, altrimenti il predefinito. */
const riserva = (v, predefinito) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? arrotonda6(v) : predefinito);

/** Riserve dei NEC: i nuovi partono carichi, i valori restano entro 0 e il massimo, quelli tolti spariscono. */
function allineaNec(v, m, convertite = null) {
  const src = isOggetto(v) ? v : {};
  // Equipaggiamento 0.13 (28/10/2026): una riserva che non si conta più (elettronica ordinaria, §5.4.3) o salvata in Lx
  // non si perde dal file: resta com'è, senza contatore (A.193)
  const restano = Object.fromEntries(Object.entries(src).filter(([k, n]) => !(m.nec && k in m.nec) && Number.isInteger(n) && n >= 0));
  if (!m.nec) return restano;
  const conti = {};
  for (const [k, max] of Object.entries(m.nec)) {
    // riserva salvata in Lx, in UE o in ore di un oggetto che ora si conta in cariche: «da convertire», nessun numero inventato (A.193)
    const prima = m.necDaConvertire?.[k];
    const conv = convertiRiservaNec(src, m, k);
    if (conv) { conti[k] = limita(conv.applicato, 0, max); continue; }
    if (prima && !(k in src) && prima.some((v) => Number.isInteger(src[v]))) continue;
    // A.252: la riserva di una conversione di prima sale all'intero superiore, una volta sola; e nessun valore salvato
    // resta con la frazione (un file del lotto 173 ha 7,75: diventa 8 e non sale più)
    const salvato = riserva(src[k], max);
    conti[k] = limita(interoRiserva(arrotonda6(salvato + daPortareAllIntero(convertite?.[k], salvato))), 0, max);
  }
  return { ...restano, ...conti };
}

/**
 * Tamponi dei trasformatori (Equipaggiamento 0.22, §5.4.6): per ogni trasformatore dell'Inventario il colore (fissato al
 * primo uso nel monocromatico) e le cariche NEC di ogni colore, da 0 al tampone; quelli tolti spariscono.
 */
function allineaTrasformatori(v, m) {
  const src = isOggetto(v) ? v : {};
  const out = {};
  for (const [uid, t] of Object.entries(m.trasformatori ?? {})) {
    const x = statoTrasformatore(src, uid);
    const tamponi = Object.fromEntries(Object.entries(x.tamponi).map(([c, n]) => [c, limita(n, 0, t.tampone)]));
    // il monocromatico ha un solo colore; il multicromatico un tampone per colore
    const colore = t.colori === 1 ? x.colore ?? Object.keys(tamponi).find((c) => tamponi[c] > 0) ?? null : null;
    if (colore || Object.values(tamponi).some((n) => n > 0)) out[uid] = { colore, tamponi };
  }
  return out;
}

/**
 * Ricarica con un trasformatore (§5.4.6): il piano di src/trasformatori.js → pianoRicarica, applicato alla sessione.
 * Il tampone del colore si aggiorna (con il prelievo di una carica dalla CEC scelta, se serve), le cariche trasferite si
 * aggiungono al NEC o al caricatore dell'arma.
 * @param az { uid, colore, bersaglio: { tipo, chiave?, uid? }, piano }
 */
export function ricaricaConTrasformatore(sessione, az, m) {
  const s = allineaSessione(sessione, m);
  const { piano } = az;
  if (!piano?.ok || !(az.uid in (m.trasformatori ?? {}))) return s;
  const x = statoTrasformatore(s.trasformatori, az.uid);
  const trasformatori = { ...s.trasformatori, [az.uid]: { colore: m.trasformatori[az.uid].colori === 1 ? az.colore : null, tamponi: { ...x.tamponi, [az.colore]: piano.tamponeDopo } } };
  const nec = { ...s.nec };
  if (piano.preleva && piano.fonte?.chiave in nec) nec[piano.fonte.chiave] = Math.max(0, nec[piano.fonte.chiave] - 1);
  const munizioni = { ...s.munizioni };
  if (az.bersaglio?.tipo === 'nec' && az.bersaglio.chiave in nec) nec[az.bersaglio.chiave] += piano.trasferite;
  else if (az.bersaglio?.tipo === 'cella') {
    // A.215: «il comando di ricarica energetica non è disponibile mentre la cella è inserita nell'arma»: si ricarica
    // soltanto una cella tolta (indice fra le celle tolte di quell'arma); una cella inserita non si tocca
    const x = munizioni[az.bersaglio.uid];
    const i = az.bersaglio.indice;
    if (!x || !Number.isInteger(i) || !(i >= 0 && i < (x.celle?.length ?? 0))) return s;
    const cap = m.caricatori?.[az.bersaglio.uid] ?? Infinity;
    munizioni[az.bersaglio.uid] = { ...x, celle: x.celle.map((n, k) => { if (k !== i) return n; const c = Number.isInteger(n) ? n : n.c; const nuovo = Math.min(cap, c + piano.trasferite); return Number.isInteger(n) ? nuovo : { ...n, c: nuovo }; }) };
  }
  return modificaSessione(s, { trasformatori, nec, munizioni }, m);
}

/** Riserva di un NEC al tavolo: +/− manuali (cariche, ore o usi), entro 0 e il massimo (§5.4.2). */
export function variaNec(sessione, chiave, delta, m) {
  const s = allineaSessione(sessione, m);
  if (!(chiave in s.nec)) return s;
  // A.228: ogni uso costa pieno; il residuo (0,75 di una carica) non paga una carica intera, resta per la ricarica
  if (pagaColResiduo(s.nec[chiave], delta)) return s;
  return modificaSessione(s, { nec: { ...s.nec, [chiave]: arrotonda6(s.nec[chiave] + delta) } }, m);
}

/** PI attuali di un oggetto: +/− al tavolo, entro 0 e i massimi (la riparazione la decide il master, A.46). */
export function variaIntegrita(sessione, uid, delta, m) {
  const s = allineaSessione(sessione, m);
  if (!(uid in s.integrita)) return s;
  return modificaSessione(s, { integrita: { ...s.integrita, [uid]: s.integrita[uid] + delta } }, m);
}

/**
 * Uid degli oggetti della lista con almeno un effetto situazionale, e chiavi «uid:stato» degli
 * stati al tavolo degli attacchi (lama estratta dello Scudo delle Guardie Sacre, risposta A.10).
 */
function oggettiSituazionali(creazione, dati, scheda = null) {
  if (!dati.equipaggiamento) return null;
  // Aura di Resistenza e Pelle di Rinoceronte non sono più interruttori: le accende «Attiva» con la
  // durata (sessione.tecnicheAttive); le vecchie chiavi «tecnica:<id>» fra le condizioni cadono qui
  const cat = catalogo(dati);
  const risolti = normalizzaEquipaggiamento(creazione?.equipaggiamento).map((v) => risolvi(v, cat));
  return [
    ...risolti.filter((r) => r.effetti.some((e) => e.ambito === 'situazionale')).map((r) => r.uid),
    ...risolti.filter((r) => r.def?.attacco?.stato).map((r) => `${r.uid}:${r.def.attacco.stato.id}`),
    // attivazione di un Artefatto con durata (Guanti da Combattimento Mistico, Armamenti §7.24): «Attiva» la accende
    ...risolti.filter((r) => r.def?.attivazione_artefatto).map((r) => `attivazione:${r.uid}`),
  ];
}

/** Condizioni accese degli oggetti: uid esistenti, senza doppioni. */
function allineaCondizioniOggetti(v, m) {
  const lista = Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  return [...new Set(m.oggettiSituazionali ? lista.filter((x) => m.oggettiSituazionali.includes(x)) : lista)];
}

/**
 * Riparazione strutturale (A.46, src/riparazione.js): PI nuovi dell'oggetto e materiali sottratti ai
 * crediti attuali, se il personaggio li ha (senza scendere sotto 0).
 */
export function riparaOggetto(sessione, uid, piNuovi, costoMateriali, m) {
  const s = allineaSessione(sessione, m);
  if (!(uid in s.integrita)) return s;
  const modifica = { integrita: { ...s.integrita, [uid]: piNuovi } };
  if (Number.isInteger(s.crediti) && Number.isFinite(costoMateriali) && costoMateriali > 0) modifica.crediti = Math.max(0, s.crediti - costoMateriali);
  return modificaSessione(s, modifica, m);
}

/** Condizione di un'arma al tavolo (Giocatore §5.17, A.49); «integra» la toglie. */
export function impostaCondizioneArma(sessione, uid, id, m) {
  const s = allineaSessione(sessione, m);
  const c = { ...s.condizioniArmi };
  if (!id || id === 'integra') delete c[uid]; else c[uid] = id;
  return modificaSessione(s, { condizioniArmi: c }, m);
}

/** Accende o spegne la condizione di un oggetto con effetti situazionali. */
export function commutaCondizioneOggetto(sessione, uid, m) {
  const s = allineaSessione(sessione, m);
  const lista = s.condizioniOggetti.includes(uid) ? s.condizioniOggetti.filter((x) => x !== uid) : [...s.condizioniOggetti, uid];
  return modificaSessione(s, { condizioniOggetti: lista }, m);
}

/** Accende o spegne un Talento situazionale (chiave dell'acquisizione, src/talenti.js). */
export function commutaTalento(sessione, chiave, m) {
  const s = allineaSessione(sessione, m);
  const lista = s.talentiAccesi.includes(chiave) ? s.talentiAccesi.filter((x) => x !== chiave) : [...s.talentiAccesi, chiave];
  return modificaSessione(s, { talentiAccesi: lista }, m);
}

/** Interruttore «Bonus dei Talenti» (docs/censimento-talenti.md): acceso ↔ spento. */
export function commutaBonusTalenti(sessione, m) {
  const s = allineaSessione(sessione, m);
  return modificaSessione(s, { bonusTalenti: !s.bonusTalenti }, m);
}

/** Crediti attuali allineati al saldo iniziale (vedi l'intestazione). */
function allineaCrediti(sessione, m) {
  const saldo = Number.isInteger(m.creditiIniziali) ? m.creditiIniziali : null;
  const visto = Number.isInteger(sessione?.creditiIniziali) ? sessione.creditiIniziali : null;
  let crediti = Number.isInteger(sessione?.crediti) ? Math.max(0, sessione.crediti) : null;
  if (saldo !== null && saldo !== visto) crediti = Math.max(0, (crediti ?? visto ?? 0) + saldo - (visto ?? 0));
  return { crediti, creditiIniziali: saldo ?? visto };
}

/**
 * PM attuali dei contenitori di Chroma: i nuovi partono pieni (acquistati) o con i PM impostati nella
 * voce (trovati, E&L 2), i
 * valori non superano la capacità, i contenitori tolti dalla lista spariscono. Le riserve integrate
 * salvate prima come «munizioni» di un'arma (Bordone Templare…) conservano il loro valore.
 */
function allineaChroma(sorgente, munizioniPrecedenti, m) {
  const src = isOggetto(sorgente) ? sorgente : {};
  if (!m.contenitori) return Object.fromEntries(Object.entries(src).filter(([, v]) => isOggetto(v) && (Number.isFinite(v.pmAttuali) || v.daConvertire)));
  const vecchie = isOggetto(munizioniPrecedenti) ? munizioniPrecedenti : {};
  const out = {};
  for (const [uid, capacita] of Object.entries(m.contenitori)) {
    if (m.contenitoriCm?.[uid]) { out[uid] = allineaCm(src[uid], vecchie[uid], m.contenitoriCm[uid]); continue; }
    // E&L 2: se il giocatore cambia i PM «trovato» della voce, il valore di sessione riparte da lì
    const iniziale = m.contenitoriIniziali?.[uid] ?? null;
    const valido = isOggetto(src[uid]) && Number.isInteger(src[uid].pmAttuali) && (src[uid].iniziale ?? null) === iniziale;
    const salvato = valido ? src[uid].pmAttuali
      : iniziale ?? voceMunizioni(vecchie[uid])?.colpi ?? (m.contenitoreNuovo === 'vuoto' ? 0 : capacita);
    out[uid] = { pmAttuali: limita(salvato, 0, capacita), ...(iniziale !== null ? { iniziale } : {}) };
  }
  return out;
}

/** Frazione senza arrotondare per eccesso (A.193): al centesimo, per difetto. */
const perDifetto = (x) => Math.floor(x * 100 + 1e-9) / 100;

/**
 * Cariche Mistiche di un contenitore (revisione del 02/11/2026, lotto 171). Il valore salvato porta l'unità
 * (unita: 'CM'): così un valore in PM di prima si riconosce sempre e si converte una volta sola (A.193):
 *   CM = PM di prima / capacità di prima × capacità nuova, senza arrotondare per eccesso; il valore di prima resta in
 *   `prima`. Senza la capacità di prima la riserva resta «da convertire» (daConvertire, a 0 finché il Direttore
 *   non la imposta). Un contenitore nuovo parte pieno, come prima. Il numero sta in pmAttuali come per ogni
 *   contenitore, ma l'unità è quella della voce: chi lo mostra scrive «CM» (unita del contenitore).
 * Le CM non sono PM: nessuna funzione le somma ai PM del personaggio né alle cariche dei NEC (tests/cariche-mistiche.test.js).
 */
function allineaCm(v, vecchia, { capacita, precedente }) {
  if (isOggetto(v) && v.unita === 'CM') {
    if (v.daConvertire) return { ...v, pmAttuali: limita(Number.isFinite(v.pmAttuali) ? v.pmAttuali : 0, 0, capacita) };
    const n = Number.isFinite(v.pmAttuali) ? v.pmAttuali : capacita;
    // A.252: una riserva salvata con la frazione (4,2 CM del lotto 171) sale all'intero superiore una volta sola, e il
    // valore di prima resta scritto qui, nello storico del contenitore
    if (conFrazione(n)) return { ...v, pmAttuali: limita(interoRiserva(n), 0, capacita), a252: { prima: n } };
    return { ...v, pmAttuali: limita(n, 0, capacita) };
  }
  const pmPrima = isOggetto(v) && Number.isFinite(v.pmAttuali) ? v.pmAttuali : voceMunizioni(vecchia)?.colpi;
  if (pmPrima === undefined || pmPrima === null) return { pmAttuali: capacita, unita: 'CM' };
  const prima = { pmAttuali: pmPrima, ...(precedente ? { capacita: precedente } : {}), unita: 'PM' };
  if (!precedente) return { pmAttuali: 0, unita: 'CM', daConvertire: true, prima };
  // A.252: il conto esatto (7 PM su 10 di una riserva da 6 CM = 4,2) sale all'intero superiore: 5 CM su 6
  const esatte = perDifetto((pmPrima / precedente) * capacita);
  return { pmAttuali: limita(interoRiserva(esatte), 0, capacita), unita: 'CM', prima: { ...prima, cm_esatte: esatte } };
}

/** Munizioni di un'arma: { colpi, riserve, parziali?, vuoti? }; i vecchi valori numerici sono i colpi. */
function voceMunizioni(v) {
  if (Number.isInteger(v) && v >= 0) return { colpi: v, riserve: 0 };
  if (!isOggetto(v)) return null;
  const out = { colpi: Number.isInteger(v.colpi) && v.colpi >= 0 ? v.colpi : 0, riserve: Number.isInteger(v.riserve) && v.riserve >= 0 ? v.riserve : 0 };
  // caricatori tolti ricaricando: parziali (colpi rimasti) e vuoti; si scrivono solo se ci sono
  const parziali = Array.isArray(v.parziali) ? v.parziali.filter((n) => Number.isInteger(n) && n > 0) : [];
  if (parziali.length) out.parziali = parziali;
  if (Number.isInteger(v.vuoti) && v.vuoti > 0) out.vuoti = v.vuoti;
  // §7.20.3: granata caricata in un lanciagranate (uid della voce)
  if (typeof v.tipo === 'string' && v.tipo) out.tipo = v.tipo;
  // A.215: celle tolte dall'arma con le loro cariche (anche 0: una cella vuota non si consuma) e arma senza cella
  // A.245: una cella intera è il numero delle sue cariche, una danneggiata è { c, pi } (src/ricarica.js)
  const celle = Array.isArray(v.celle) ? v.celle.filter((x) => (Number.isInteger(x) && x >= 0) || (isOggetto(x) && Number.isInteger(x.c) && x.c >= 0)) : [];
  if (celle.length) out.celle = celle;
  if (Number.isInteger(v.piCella) && v.piCella >= 0) out.piCella = v.piCella;
  if (v.senzaCella === true) { out.senzaCella = true; out.colpi = 0; }
  // 03/11: arma a caricatore senza caricatore inserito (src/ricarica.js → togliCaricatore)
  if (v.senzaCaricatore === true) { out.senzaCaricatore = true; out.colpi = 0; }
  return out;
}

/** Carichini della lista (A.135): uid della voce → quantità (fuori dal deposito comune). */
function quantitaCarichini(voci, dati) {
  const cat = catalogo(dati);
  const out = {};
  for (const v of voci ?? []) {
    const x = risolvi(v, cat);
    if (x.def?.carichino && !x.deposito) out[v.uid] = v.quantita ?? 1;
  }
  return out;
}

/** Munizioni sciolte consumate: solo le voci ancora compatibili con un'arma, entro la loro quantità. */
function allineaScorte(v, m) {
  const src = isOggetto(v) ? v : {};
  if (!m.ricarica) return Object.fromEntries(Object.entries(src).filter(([, n]) => Number.isInteger(n) && n > 0));
  const quantita = new Map([...Object.values(m.ricarica).flatMap((x) => x.scorte.map((s) => [s.uid, s.quantita])), ...Object.entries(m.granate ?? {})]);
  const out = {};
  for (const [uid, n] of Object.entries(src)) if (quantita.has(uid) && Number.isInteger(n) && n > 0) out[uid] = Math.min(n, quantita.get(uid));
  return out;
}

/**
 * Munizioni allineate alle armi a distanza della lista: le armi nuove partono dal caricatore
 * pieno, i colpi non superano la capacità, le armi tolte dalla lista spariscono.
 */
function allineaMunizioni(sorgente, m) {
  const src = isOggetto(sorgente) ? sorgente : {};
  const out = {};
  if (!m.caricatori) {
    for (const [k, v] of Object.entries(src)) { const x = voceMunizioni(v); if (x) out[k] = x; }
    return out;
  }
  for (const [uid, capacita] of Object.entries(m.caricatori)) {
    const x = voceMunizioni(src[uid]) ?? { colpi: capacita ?? 0, riserve: 0 };
    if (capacita !== null) {
      x.colpi = Math.min(x.colpi, capacita);
      if (x.parziali) x.parziali = x.parziali.map((n) => Math.min(n, capacita));
      if (x.celle) x.celle = x.celle.map((n) => (Number.isInteger(n) ? Math.min(n, capacita) : { ...n, c: Math.min(n.c, capacita) }));
    }
    out[uid] = x;
  }
  return out;
}

/** Sessione nuova: PV e PM ai massimi, Punti Eroe iniziali (§2.15), il resto a zero. */
export function inizializzaSessione(m) {
  return {
    pvAttuali: m.pv,
    pmAttuali: m.pm,
    puntiEroe: limita(m.puntiEroeIniziali, 0, m.puntiEroe),
    distintivi: 0,
    statiAttivi: [],
    ferite: 0,
    affaticamento: 0,
    corruzione: 0,
    munizioni: allineaMunizioni({}, m),
    scorte: {},
    chroma: allineaChroma({}, {}, m),
    caricoExtra: 0,
    ...allineaCrediti({}, m),
    condizioniOggetti: [],
    // Talenti (docs/censimento-talenti.md): interruttore globale e situazionali accesi
    bonusTalenti: true,
    talentiAccesi: [],
    attacchi: {},
    lanci: {},
    integrita: allineaIntegrita({}, m),
    nec: allineaNec({}, m),
    trasformatori: {},
    condizioniArmi: {},
    round: 1,
    ultimaTecnica: null,
    tecnicheAttive: [],
    note: '',
  };
}

/** A.159: il contatore di Morente per le Ferite attuali (null se non è Morente). */
function morenteDi(sessione, m) {
  return allineaMorente(sessione.morente, limita(intero(sessione.ferite, 0), 0, m.ferite),
    Number.isInteger(sessione.round) && sessione.round >= 1 ? sessione.round : 1, m);
}

/**
 * Stati attivi, con lo Stato previsto dai dati acceso quando si entra in Morente (A.159: «sviene
 * automaticamente»). Si accende solo all'ingresso: dopo si può togliere a mano, come ogni altro Stato.
 */
function statiConMorente(sessione, m) {
  const attivi = Array.isArray(sessione.statiAttivi) ? [...new Set(sessione.statiAttivi.filter((id) => m.stati.includes(id)))] : [];
  const stato = m.morente?.stato;
  // lotto 193: un contatore disattivato dalla stabilizzazione non è un ingresso; un episodio nuovo sì
  const prima = isOggetto(sessione.morente) && sessione.morente.attivo !== false;
  const adesso = morenteDi(sessione, m);
  const entra = !prima && !!adesso && adesso.attivo !== false;
  if (entra && stato && m.stati.includes(stato) && !attivi.includes(stato)) attivi.push(stato);
  return attivi;
}

/**
 * Porta una sessione salvata (o assente) a una forma valida per i massimi attuali: se manca la
 * inizializza; altrimenti limita i valori ai massimi senza riazzerarli.
 */
export function allineaSessione(sessione, m) {
  if (!isOggetto(sessione)) return inizializzaSessione(m);
  const munizioni = allineaMunizioni(sessione.munizioni, m);
  return {
    pvAttuali: limita(intero(sessione.pvAttuali, m.pv), 0, m.pv),
    pmAttuali: limita(intero(sessione.pmAttuali, m.pm), 0, m.pm),
    puntiEroe: limita(intero(sessione.puntiEroe, m.puntiEroeIniziali), 0, m.puntiEroe),
    distintivi: Math.max(0, intero(sessione.distintivi, 0)),
    statiAttivi: statiConMorente(sessione, m),
    ferite: limita(intero(sessione.ferite, 0), 0, m.ferite),
    affaticamento: limita(intero(sessione.affaticamento, 0), 0, m.affaticamento),
    corruzione: limita(intero(sessione.corruzione, 0), 0, m.corruzione ?? 0),
    munizioni,
    scorte: allineaScorte(sessione.scorte, m),
    chroma: allineaChroma(sessione.chroma, sessione.munizioni, m),
    caricoExtra: chili(sessione.caricoExtra),
    ...allineaCrediti(sessione, m),
    condizioniOggetti: allineaCondizioniOggetti(sessione.condizioniOggetti, m),
    bonusTalenti: sessione.bonusTalenti !== false,
    talentiAccesi: Array.isArray(sessione.talentiAccesi) ? [...new Set(sessione.talentiAccesi.filter((x) => typeof x === 'string'))] : [],
    attacchi: Object.fromEntries(Object.entries(isOggetto(sessione.attacchi) ? sessione.attacchi : {})
      .filter(([uid, v]) => isOggetto(v) && (!m.caricatori || uid in m.caricatori || uid === SENZ_ARMI || (m.oggetti ?? []).includes(uid)))),
    lanci: Object.fromEntries(Object.entries(isOggetto(sessione.lanci) ? sessione.lanci : {}).filter(([, v]) => isOggetto(v))),
    integrita: allineaIntegrita(sessione.integrita, m),
    nec: allineaNec(sessione.nec, m, isOggetto(sessione.necConvertite) ? sessione.necConvertite : null),
    ...conConvertite(allineaNecConvertite(sessione.nec, sessione.necConvertite, m)),
    trasformatori: allineaTrasformatori(sessione.trasformatori, m),
    // condizione di ogni arma (uid → id; «integra» non si salva)
    condizioniArmi: Object.fromEntries(Object.entries(isOggetto(sessione.condizioniArmi) ? sessione.condizioniArmi : {})
      .filter(([uid, id]) => id !== 'integra' && (m.condizioniArmi ?? []).includes(id) && (!m.oggetti || m.oggetti.includes(uid)))),
    // Tecniche Interiori (§8.9.1, src/tecniche.js)
    round: Number.isInteger(sessione.round) && sessione.round >= 1 ? sessione.round : 1,
    ultimaTecnica: isOggetto(sessione.ultimaTecnica) && typeof sessione.ultimaTecnica.id === 'string' && Number.isInteger(sessione.ultimaTecnica.round)
      ? { id: sessione.ultimaTecnica.id, round: sessione.ultimaTecnica.round } : null,
    tecnicheAttive: allineaTecnicheAttive(sessione.tecnicheAttive, m.tecniche ?? null),
    // incantesimi lanciati con una durata (src/durate-incantesimi.js): la chiave c'è solo se ce ne sono, così le
    // sessioni di sempre restano identiche
    ...(() => { const inc = allineaIncantesimiAttivi(sessione.incantesimiAttivi); return inc.length ? { incantesimiAttivi: inc } : {}; })(),
    // impianti attivabili (src/impianti.js): cartucce degli iniettori e Processore; la chiave c'è solo se serve
    ...(() => { const imp = allineaImpianti(sessione.impianti, m.oggetti ?? null); return imp ? { impianti: imp } : {}; })(),
    // carichini (A.135): colpi di ogni carichino preparato; la chiave c'è solo se qualcuno ha dei colpi
    ...(() => { const c = allineaCarichini(sessione.carichini, m.carichini ?? {}, m.colpiCarichino); return Object.keys(c).length ? { carichini: c } : {}; })(),
    // A.106: luce della scena (regole.json → illuminazione) e visione che copre il bersaglio; solo se servono
    ...(typeof sessione.luce === 'string' && sessione.luce && sessione.luce !== 'sufficiente' ? { luce: sessione.luce } : {}),
    ...(sessione.luceVisione === true ? { luceVisione: true } : {}),
    // A.119: intensità degli Stati che ne hanno (Ammalato 1–6), solo per quelli attivi e solo se ce ne sono
    ...(() => { const v = Object.fromEntries(Object.entries(isOggetto(sessione.intensitaStati) ? sessione.intensitaStati : {}).filter(([k, n]) => (Array.isArray(sessione.statiAttivi) && sessione.statiAttivi.includes(k)) && Number.isInteger(n) && n >= 1 && n <= 6)); return Object.keys(v).length ? { intensitaStati: v } : {}; })(),
    // A.116: correzioni del Direttore a «Richiede la vista» per Abilità (src/condizioni.js → abilitaVista); solo se ce ne sono
    ...(() => { const v = isOggetto(sessione.vistaAbilita) ? Object.fromEntries(Object.entries(sessione.vistaAbilita).filter(([k, x]) => typeof k === 'string' && typeof x === 'boolean')) : {}; return Object.keys(v).length ? { vistaAbilita: v } : {}; })(),
    // circostanze del Direttore (src/circostanze.js): la chiave c'è solo se ce ne sono
    ...(() => { const c = normalizzaCircostanze(sessione.circostanze, m.circostanza); return c.length ? { circostanze: c } : {}; })(),
    // usi limitati di Talenti/Specializzazioni e del vantaggio dell'Addestramento (27/10, src/usi-talenti.js)
    ...(() => { const u = allineaUsiTalenti(sessione.usiTalenti); return Object.keys(u).length ? { usiTalenti: u } : {}; })(),
    ...(() => { const t = normalizzaTemporanei(sessione.caratteristicheTemporanee, m.temporanei, m.sigle); return t.length ? { caratteristicheTemporanee: t } : {}; })(),
    // N2: storico del personaggio («procedi comunque: …», src/storico.js); la chiave c'è solo se ci sono righe
    ...(() => { const st = allineaStorico(sessione.storico); return st.length ? { storico: st } : {}; })(),
    // S9 (13/10/2026): gli ultimi tiri fatti con l'app (src/tiri-scheda.js); la chiave c'è solo se si è tirato
    ...(() => { const t = allineaTiri(sessione.tiri); return t.length ? { tiri: t } : {}; })(),
    // A.159: contatore di Morente (src/morente.js); la chiave c'è solo quando il personaggio è Morente
    ...(() => { const mo = morenteDi(sessione, m); return mo ? { morente: mo } : {}; })(),
    // Lotto 193: la morte **registrata dal Direttore** (src/morente.js). La chiave c'è solo se l'ha registrata:
    // il contatore esaurito da solo non la scrive mai, e «Annulla la morte» la toglie.
    ...(isOggetto(sessione.morte) && sessione.morte.registrata === true ? { morte: { ...sessione.morte, registrata: true } } : {}),
    // A.158: armi attivate a Round (CyberArma, src/attivazione-arma.js); la chiave c'è solo se ce n'è una in corso
    ...(() => { const at = allineaAttivazioniArmi(sessione.attivazioniArmi, m.oggetti ?? null, sessione.round); return Object.keys(at).length ? { attivazioniArmi: at } : {}; })(),
    // lotto 173: attivazioni lunghe in corso (Anello con Rigenerazione 9, src/attivazioni-lunghe.js); solo se ce n'è una
    ...(() => { const al = isOggetto(sessione.attivazioniLunghe) ? Object.fromEntries(Object.entries(sessione.attivazioniLunghe).filter(([uid, x]) => isOggetto(x) && typeof x.id === 'string' && (!m.contenitori || uid in m.contenitori))) : {}; return Object.keys(al).length ? { attivazioniLunghe: al } : {}; })(),
    // A.163: «chiuso» e «contenuto riposto» dei Contenitori del Silenzio; la chiave c'è solo se se ne è toccato uno
    ...(() => { const c = allineaContenitori(sessione.contenitori, m.oggetti ?? null); return Object.keys(c).length ? { contenitori: c } : {}; })(),
    note: typeof sessione.note === 'string' ? sessione.note : '',
  };
}

/**
 * Sessione dopo un cambio di livello (conferma o annullamento): PV e PM attuali cambiano della stessa
 * quantità dei massimi, così un personaggio illeso resta illeso e i danni già subiti restano.
 * Giocatore §8.1.2 (E&L A.6): «l’aumento dei PV massimi si aggiunge anche ai PV attuali e l’aumento
 * dei PM massimi si aggiunge anche ai PM attuali»; annullando un livello, l'inverso.
 */
export function sessioneDopoLivello(sessione, prima, dopo) {
  if (!isOggetto(sessione)) return inizializzaSessione(dopo);
  const s = allineaSessione(sessione, prima);
  return allineaSessione({ ...s, pvAttuali: s.pvAttuali + (dopo.pv - prima.pv), pmAttuali: s.pmAttuali + ((dopo.pm ?? 0) - (prima.pm ?? 0)) }, dopo);
}

/** Applica una modifica (campi parziali) e riporta tutto entro i limiti. */
export function modificaSessione(sessione, modifica, m) {
  return allineaSessione({ ...allineaSessione(sessione, m), ...modifica }, m);
}

/** Aggiunge `delta` a un valore numerico della sessione, entro i limiti. */
export function variaSessione(sessione, campo, delta, m) {
  const s = allineaSessione(sessione, m);
  return modificaSessione(s, { [campo]: s[campo] + delta }, m);
}

/** Varia i colpi o le riserve di un'arma a distanza, entro 0 e la capacità del caricatore. */
export function variaMunizioni(sessione, uid, campo, delta, m) {
  const s = allineaSessione(sessione, m);
  const x = s.munizioni[uid] ?? { colpi: 0, riserve: 0 };
  return modificaSessione(s, { munizioni: { ...s.munizioni, [uid]: { ...x, [campo]: Math.max(0, x[campo] + delta) } } }, m);
}

/**
 * Colpi sparati da «Attacca!»: dal caricatore dell'arma; per una granata da lancio (Armamenti §7.20.3) dalla
 * quantità della voce, come le munizioni sciolte (sessione → scorte), entro la quantità.
 */
export function consumaColpi(sessione, uid, n, m) {
  const s = allineaSessione(sessione, m);
  if (m.granate?.[uid] !== undefined && m.caricatori?.[uid] === undefined) {
    const usate = Math.min(m.granate[uid], (s.scorte[uid] ?? 0) + n);
    return modificaSessione(s, { scorte: { ...s.scorte, [uid]: usate } }, m);
  }
  return variaMunizioni(s, uid, 'colpi', -n, m);
}

/**
 * Granate della carica di partenza che tornano nell'Inventario cambiando tipo (§7.20.3): il lanciatore le ha
 * dall'acquisto, sono la sua munizione di riferimento (§7.8) e non vengono da una voce. { rif, quantita } o null.
 * Le aggiunge alle scelte src/equipaggiamento.js → restituisciGranate.
 */
export function granateDiPartenza(sessione, uid, voceUid, m) {
  const s = allineaSessione(sessione, m);
  const info = m.ricarica?.[uid];
  const x = s.munizioni[uid];
  if (!info?.granate || !info.rifRiferimento || !x || x.tipo || x.colpi <= 0 || x.tipo === voceUid) return null;
  return { rif: info.rifRiferimento, quantita: x.colpi };
}

/**
 * Granata da caricare in un lanciagranate (§7.20.3; un tipo alla volta). Cambiare tipo scarica il lanciatore:
 * le granate dentro tornano alla loro voce dell'Inventario; quelle della carica di partenza tornano come munizione
 * di riferimento (granateDiPartenza, nelle scelte). Poi «Ricarica» inserisce il tipo scelto.
 */
export function scegliGranata(sessione, uid, voceUid, m) {
  const s = allineaSessione(sessione, m);
  const info = m.ricarica?.[uid];
  if (!info?.granate || !info.scorte.some((x) => x.uid === voceUid)) return s;
  const x = s.munizioni[uid] ?? { colpi: 0, riserve: 0 };
  if (x.tipo === voceUid) return s;
  const scorte = { ...s.scorte };
  if (x.colpi > 0 && x.tipo) scorte[x.tipo] = Math.max(0, (scorte[x.tipo] ?? 0) - x.colpi);
  return modificaSessione(s, { munizioni: { ...s.munizioni, [uid]: { ...x, colpi: 0, tipo: voceUid } }, scorte }, m);
}

/** PM di un contenitore di Chroma: solo +/− manuali, entro 0 e la capacità (Magia sez. 6). */
export function variaChroma(sessione, uid, delta, m) {
  const s = allineaSessione(sessione, m);
  if (!s.chroma[uid]) return s;
  // A.228: un uso costa pieno anche in CM: con 0,2 CM non si toglie 1 CM (il residuo resta per la ricarica)
  if (pagaColResiduo(s.chroma[uid].pmAttuali, delta)) return s;
  return modificaSessione(s, { chroma: { ...s.chroma, [uid]: { ...s.chroma[uid], pmAttuali: arrotonda6(s.chroma[uid].pmAttuali + delta) } } }, m);
}

/**
 * «Ricarica» (Giocatore §5.1.1, Armamenti §7.20.2). Armi a distanza con dati di ricarica: dalle
 * riserve della sessione o dalle scorte dell'inventario (src/ricarica.js); senza riserve non
 * cambia nulla. Altre armi e armi senza dati di compatibilità: il caricatore torna alla capacità.
 * Le riserve di Chroma non sono caricatori e non si toccano: si ricaricano solo convertendo PM
 * (Magia sez. 6, §7.5.1).
 */
/**
 * «Usa carichino» (A.135): un carichino preparato trasferisce fino a 6 colpi in 1 AzP entro gli spazi liberi dell'arma; i
 * colpi non trasferiti restano nel carichino. La sessione non cambia se non si può.
 */
export function caricaDaCarichino(sessione, uid, m) {
  const s = allineaSessione(sessione, m);
  const r = usaCarichino(m.ricarica?.[uid], s.munizioni[uid], s.carichini ?? {});
  return r ? modificaSessione(s, { munizioni: { ...s.munizioni, [uid]: r.munizione }, carichini: r.carichini }, m) : s;
}

/**
 * «Prepara carichino» (A.135: fuori dal combattimento, 1 minuto ogni 50 colpi o frazione): riempie un carichino con le
 * munizioni sciolte compatibili dell'arma `uid`, che si contano come consumate.
 */
export function preparaCarichino(sessione, uid, m) {
  const s = allineaSessione(sessione, m);
  const r = riempiCarichino(m.ricarica?.[uid], s.carichini ?? {}, s.scorte);
  return r ? modificaSessione(s, { carichini: r.carichini, scorte: r.consumi }, m) : s;
}

/** «Togli la cella» (A.215): la cella esce con le cariche che ha e resta fra le tolte dell'arma. */
export function togliCellaArma(sessione, uid, m) {
  const s = allineaSessione(sessione, m);
  if (m.ricarica?.[uid]?.modo !== 'cella') return s;
  const x = togliCella(s.munizioni[uid] ?? { colpi: 0, riserve: 0 }, m.piCella ?? 2);
  return x ? modificaSessione(s, { munizioni: { ...s.munizioni, [uid]: x } }, m) : s;
}

/**
 * A.245 (Davide, 06/11/2026): i PI di una cella («quale» = 'inserita' o l'indice fra le tolte). A 0 PI la cella è
 * distrutta: resta scritta ma esce dalle scorte utilizzabili. Chi chiama registra l'evento nello storico.
 * @returns {{ sessione, cella, distrutta } } o { sessione } se non è cambiato niente
 */
export function variaPiCellaArma(sessione, uid, quale, delta, m) {
  const s = allineaSessione(sessione, m);
  if (m.ricarica?.[uid]?.modo !== 'cella') return { sessione: s };
  const r = variaPiCella(s.munizioni[uid] ?? { colpi: 0, riserve: 0 }, quale, delta, m.piCella ?? 2);
  if (!r) return { sessione: s };
  return { sessione: modificaSessione(s, { munizioni: { ...s.munizioni, [uid]: r.munizione } }, m), cella: r.cella, distrutta: r.distrutta };
}

/** A.245: una cella della pila che si danneggia esce dalla quantità e si segue da sola, con i suoi PI. */
export function separaCellaArma(sessione, uid, scortaUid, danno, m) {
  const s = allineaSessione(sessione, m);
  const info = m.ricarica?.[uid];
  if (info?.modo !== 'cella') return { sessione: s };
  const r = separaCellaDiScorta(info, s.munizioni[uid] ?? { colpi: 0, riserve: 0 }, s.scorte, scortaUid ?? null, danno ?? 1, m.piCella ?? 2);
  if (!r) return { sessione: s };
  return { sessione: modificaSessione(s, { munizioni: { ...s.munizioni, [uid]: r.munizione }, scorte: r.consumi }, m), cella: r.cella, distrutta: r.cella.rotta };
}

/** «Inserisci» (A.215) in un'arma senza cella: una cella tolta o una piena di scorta (senza scelta, la più carica). */
export function inserisciCellaArma(sessione, uid, scelta, m) {
  const s = allineaSessione(sessione, m);
  const info = m.ricarica?.[uid];
  if (info?.modo !== 'cella') return s;
  const r = inserisciCella(info, s.munizioni[uid] ?? { colpi: 0, riserve: 0 }, s.scorte, scelta, m.piCella ?? 2);
  return r ? modificaSessione(s, { munizioni: { ...s.munizioni, [uid]: r.munizione }, scorte: r.consumi }, m) : s;
}

/** «Riempi i caricatori» fuori dal combattimento (A.215), con le munizioni sciolte compatibili. */
export function riempiCaricatoriArma(sessione, uid, m) {
  const s = allineaSessione(sessione, m);
  const r = riempiCaricatori(m.ricarica?.[uid], s.munizioni[uid], s.scorte, m.regoleRicarica);
  return r ? modificaSessione(s, { munizioni: { ...s.munizioni, [uid]: r.munizione }, scorte: r.consumi }, m) : s;
}

/** «Togli il caricatore» (03/11): esce con i colpi che ha e resta fra quelli di scorta. */
export function togliCaricatoreArma(sessione, uid, m) {
  const s = allineaSessione(sessione, m);
  const x = togliCaricatore(m.ricarica?.[uid], s.munizioni[uid] ?? { colpi: 0, riserve: 0 });
  return x ? modificaSessione(s, { munizioni: { ...s.munizioni, [uid]: x } }, m) : s;
}

/** «Inserisci» (03/11) in un'arma senza caricatore: quello di scorta con `colpi` colpi (senza, il più carico). */
export function inserisciCaricatoreArma(sessione, uid, colpi, m) {
  const s = allineaSessione(sessione, m);
  const x = inserisciCaricatore(m.ricarica?.[uid], s.munizioni[uid] ?? { colpi: 0, riserve: 0 }, colpi ?? null);
  return x ? modificaSessione(s, { munizioni: { ...s.munizioni, [uid]: x } }, m) : s;
}

/** Riempie un caricatore, anche in parte, con le munizioni sciolte (03/11, fuori dal combattimento): { quale, quanti }. */
export function riempiCaricatoreArma(sessione, uid, scelta, m) {
  const s = allineaSessione(sessione, m);
  const r = riempiCaricatore(m.ricarica?.[uid], s.munizioni[uid], s.scorte, scelta ?? {}, m.regoleRicarica);
  return r ? modificaSessione(s, { munizioni: { ...s.munizioni, [uid]: r.munizione }, scorte: r.consumi }, m) : s;
}

/** «Ricarica»; per le armi a caricatore `colpi` sceglie quale caricatore di scorta entra (03/11: anche un parziale). */
export function ricaricaArma(sessione, uid, m, colpi = null, { forza = false } = {}) {
  const s = allineaSessione(sessione, m);
  const capacita = m.caricatori?.[uid];
  if (capacita === null || capacita === undefined) return s;
  const info = m.ricarica?.[uid];
  if (info) {
    const r = eseguiRicarica(info, s.munizioni[uid], s.scorte, colpi);
    if (r) return modificaSessione(s, { munizioni: { ...s.munizioni, [uid]: r.munizione }, scorte: r.consumi }, m);
    // lotto 246: l'app non trova munizioni, celle o caricatori compatibili. Prima il pulsante era spento e in mezzo a un
    // combattimento non c'era modo di ricaricare (il «+» a mano c'è solo per le armi senza capacità dichiarata): la
    // compatibilità viene dai dati del catalogo, e un dato mancante non può fermare un'azione da 1 AzP. Con «Procedi
    // comunque» l'arma si carica al massimo e resta la riga nello storico: che le munizioni ci siano lo dice il master.
    if (!forza) return s;
  }
  return modificaSessione(s, { munizioni: { ...s.munizioni, [uid]: { ...(s.munizioni[uid] ?? { riserve: 0 }), colpi: capacita } } }, m);
}

/**
 * «Lancia!»: spende i PM di un lancio (Magia sez. 6), personali e/o da un solo contenitore, in una
 * sola modifica di sessione (così «Annulla» la copre tutta). null se i PM non bastano.
 */
export function spendiPmLancio(sessione, { personali = 0, contenitore = null }, m, { forza = false } = {}) {
  const s = allineaSessione(sessione, m);
  // N2: con `forza` («Procedi comunque») i PM che non bastano scendono a 0, non sotto
  if (personali > s.pmAttuali && !forza) return null;
  const chroma = { ...s.chroma };
  if (contenitore) {
    const c = chroma[contenitore.uid];
    if (!c || (contenitore.pm > c.pmAttuali && !forza)) return null;
    chroma[contenitore.uid] = { ...c, pmAttuali: Math.max(0, c.pmAttuali - contenitore.pm) };
  }
  return modificaSessione(s, { pmAttuali: Math.max(0, s.pmAttuali - personali), chroma }, m);
}

/** Attiva o disattiva uno Stato. */
export function commutaStato(sessione, id, m) {
  const s = allineaSessione(sessione, m);
  const attivi = s.statiAttivi.includes(id) ? s.statiAttivi.filter((x) => x !== id) : [...s.statiAttivi, id];
  return modificaSessione(s, { statiAttivi: attivi }, m);
}

/**
 * «Nuova sessione / riposo completo»: PV e PM ai massimi, Stati, Ferite e Affaticamento a zero.
 * Restano note, Punti Eroe, Distintivi, munizioni, peso aggiuntivo, PI degli oggetti e lo Stato di
 * Corruzione (§5.20.2: si recupera solo con la purificazione).
 */
/**
 * Ricarica automatica di una Batteria Matrice (Magia §26.4; regole.json → chroma.matrice): `ore` passate entro
 * il raggio della Matrice d'origine (`presso: 'origine'`, 2 PM/ora) o di un'altra Matrice dello stesso colore
 * (`'stesso_colore'`, 1 PM/ora); senza Prove, PM personali o sintonizzazione, fino alla capacità.
 * La applica il pulsante «Ricarica dalla Matrice» (tab Artefatti): «Nuova sessione» non riempie i contenitori.
 */
export function ricaricaMatrice(sessione, uid, ore, presso, dati, m) {
  const s = allineaSessione(sessione, m);
  const M = dati.regole.chroma?.matrice;
  const velocita = presso === 'origine' ? M?.pm_ora_origine : presso === 'stesso_colore' ? M?.pm_ora_stesso_colore : 0;
  if (!s.chroma[uid] || !Number.isInteger(ore) || ore <= 0 || !velocita) return s;
  const max = m.contenitori?.[uid] ?? s.chroma[uid].pmAttuali;
  const pm = Math.min(max, s.chroma[uid].pmAttuali + ore * velocita);
  return modificaSessione(s, { chroma: { ...s.chroma, [uid]: { ...s.chroma[uid], pmAttuali: pm } } }, m);
}

/**
 * Attivazione di un Artefatto con durata (Guanti da Combattimento Mistico, Armamenti §7.24): le CM (o i PM) dalla riserva
 * interna (proprietà Esclusiva) e la condizione «attivazione:<uid>» accesa, in una modifica sola. null se la
 * riserva non basta. Si termina spegnendo la condizione.
 */
export function attivaArtefatto(sessione, uid, pm, m, { forza = false } = {}) {
  const s = allineaSessione(sessione, m);
  const c = s.chroma[uid];
  // N2: con `forza` («Procedi comunque») si attiva lo stesso; la riserva scende a 0, non sotto
  if (!c || (c.pmAttuali < pm && !forza)) return null;
  // A.252 (lotto 231): una Carica Mistica si spende intera, anche con «Procedi comunque» — un costo in CM non intero non si scala mai
  if (c.unita === 'CM' && !(Number.isInteger(pm) && pm >= 1)) return null;
  const chiave = `attivazione:${uid}`;
  return modificaSessione(s, { chroma: { ...s.chroma, [uid]: { ...c, pmAttuali: Math.max(0, arrotonda6(c.pmAttuali - pm)) } }, condizioniOggetti: [...new Set([...s.condizioniOggetti, chiave])] }, m);
}

/**
 * Uso istantaneo di una proprietà di un Artefatto (Getto di fuoco, Doppio getto dei Guanti, scheda di Lucas 1.0): i PM
 * dalla riserva interna, senza condizioni da accendere. null se la riserva non basta; con `forza` («Procedi comunque»)
 * la riserva scende a 0, non sotto. Il Doppio getto consuma i 10 PM anche se la Prova di Potere fallisce: si scalano qui.
 */
export function usaArtefatto(sessione, uid, pm, m, { forza = false } = {}) {
  const s = allineaSessione(sessione, m);
  const c = s.chroma[uid];
  if (!c || (c.pmAttuali < pm && !forza)) return null;
  // A.252 (lotto 231): una Carica Mistica si spende intera, anche con «Procedi comunque»
  if (c.unita === 'CM' && !(Number.isInteger(pm) && pm >= 1)) return null;
  return modificaSessione(s, { chroma: { ...s.chroma, [uid]: { ...c, pmAttuali: Math.max(0, arrotonda6(c.pmAttuali - pm)) } } }, m);
}

export function nuovaSessione(sessione, m) {
  // «Nuova sessione»: anche gli incantesimi in corso finiscono
  // A.159: «Nuova sessione» azzera le Ferite, quindi anche il contatore di Morente
  const { incantesimiAttivi: _inc, morente: _mor, ...resto } = allineaSessione(sessione, m);
  const temporanei = (resto.caratteristicheTemporanee ?? []).filter((x) => x.al === null);
  delete resto.caratteristicheTemporanee;
  // A.233 (lotto 175): «Gli usi per sessione si rinnovano all'inizio della partita»; gli altri usi restano
  const usi = rinnovaSessione(resto.usiTalenti, m.usi ?? {});
  delete resto.usiTalenti;
  return { ...resto, pvAttuali: m.pv, pmAttuali: m.pm, statiAttivi: [], ferite: 0, affaticamento: 0, round: 1, ultimaTecnica: null, tecnicheAttive: [], ...(temporanei.length ? { caratteristicheTemporanee: temporanei } : {}), ...(Object.keys(usi).length ? { usiTalenti: usi } : {}) };
}

/**
 * «Attiva» una Tecnica Interiore (Giocatore §8.9.1, src/tecniche.js): PM personali scalati, limite di
 * una per Round, effetto attivo con la durata, Svenuto se la riserva resta a 0. null se non si può.
 */
export function attivaTecnicaSessione(sessione, scheda, id, dati, opz, m) {
  const t = tecnicaDi(id, dati);
  if (!t) return null;
  const nuova = attivaTecnica(scheda, allineaSessione(sessione, m), t, dati, opz);
  return nuova ? allineaSessione(nuova, m) : null;
}

/** «Nuovo Round»: avanza il contatore e fa scadere le Tecniche finite (§8.9.1). */
export function nuovoRoundSessione(sessione, m) {
  return allineaSessione(nuovoRound(allineaSessione(sessione, m)), m);
}

/** Un uso in più di un Talento/vantaggio limitato (tab Combattimento, src/usi-talenti.js). */
export function usaUnaVoltaSessione(sessione, voce, momento, m, opzioni = {}) {
  // momento: l'id dello scontro (come dal lotto 129) o { scontro, scena, capitolo, data } (lotto 175)
  return allineaSessione(usaUnaVolta(allineaSessione(sessione, m), voce, momento, m, opzioni), m);
}

/** «Azzera» a mano un contatore di usi (src/usi-talenti.js). */
export function azzeraUsoSessione(sessione, chiave, m) {
  return allineaSessione(azzeraUso(allineaSessione(sessione, m), chiave), m);
}

/** Termina a mano una Tecnica attiva (durate in minuti, ore, fino all'interruzione). */
export function terminaTecnicaSessione(sessione, id, m) {
  return allineaSessione(terminaTecnica(allineaSessione(sessione, m), id), m);
}

/** §1.8.3: 5 Distintivi diventano 1 Punto Eroe, senza superare la riserva massima. null se non si può. */
export function convertiDistintivi(sessione, m) {
  const s = allineaSessione(sessione, m);
  if (s.distintivi < m.distintiviPerPuntoEroe || s.puntiEroe >= m.puntiEroe) return null;
  return { ...s, distintivi: s.distintivi - m.distintiviPerPuntoEroe, puntiEroe: s.puntiEroe + 1 };
}

/**
 * Descrizione del gradino di Ferita `n` (0 = nessuna).
 * Oltre Grave (A.159, risposta di Davide del 14/10/2026): il personaggio è Morente, mantiene i malus dello
 * Stato indicato da `regole.json` → `ferite.oltre_penalita_come` (Grave, −8), sviene e ha il contatore di
 * Round di `ferite.morente` (src/morente.js). Non è un blocco: a 0 l'app avvisa e decide il master.
 */
export function descriviFerite(n, dati) {
  const f = dati.regole.ferite;
  if (!n) return { nome: 'Nessuna Ferita', penalita: 0 };
  if (n <= f.stati.length) return { ...f.stati[n - 1] };
  const come = f.oltre_penalita_come ? f.stati.find((s) => s.nome === f.oltre_penalita_come) ?? null : null;
  return { nome: `Oltre Grave: ${f.oltre}`, penalita: come?.penalita ?? null, come: come?.nome ?? null, avviso: f.oltre_avviso ?? null };
}

/**
 * A.159: «Stabilizza». Registra l'esito di una cura che stabilizza: da Morente si torna a Grave (l'ultimo
 * Stato di Ferita) e il contatore si spegne. Non concede nulla: PV, PM, applicazioni e cartucce si segnano
 * a parte. null se il personaggio non è Morente.
 */
export function stabilizzaMorente(sessione, m, { quando = null } = {}) {
  const s = allineaSessione(sessione, m);
  if (!s.morente || s.morente.attivo === false) return null;
  // Lotto 193: il contatore si **disattiva**, non sparisce. Un contatore disattivato a 0 non è un contatore
  // esaurito, e la scheda deve poterlo dire: «stabilizzato», non «morto» (§5.14.2, A.159 punto 9).
  const mo = { ...s.morente, attivo: false, quando: quando ?? new Date().toISOString() };
  return modificaSessione(s, { ferite: Math.max(0, m.ferite - 1), morente: mo, morte: null }, m);
}

/**
 * Lotto 193 (§5.14.2 e CLAUDE.md): la morte la **registra il Direttore**, non l'app. Il contatore esaurito è
 * un avviso; questo comando è l'unico modo in cui un personaggio risulta morto, e `annullaMorte` lo disfa.
 * Un tocco sbagliato nel momento più teso della serata non può essere definitivo.
 */
export function registraMorte(sessione, m, { da = null, motivo = null, quando = null } = {}) {
  const s = allineaSessione(sessione, m);
  const morte = { registrata: true, quando: quando ?? new Date().toISOString(), ...(da ? { da } : {}), ...(motivo ? { motivo } : {}) };
  return modificaSessione(s, { morte }, m);
}

/** Lotto 193: toglie la morte registrata. Il contatore e le Ferite restano come erano. */
export function annullaMorte(sessione, m) {
  const s = allineaSessione(sessione, m);
  if (!isOggetto(s.morte) || s.morte.registrata !== true) return null;
  return modificaSessione(s, { morte: null }, m);
}

/**
 * A.159: toglie `n` Round al contatore di Morente (il «−1» a mano e le nuove Ferite subite da Morente:
 * 1 Round per Ferita). Il gradino di Ferita non cambia. null se il personaggio non è Morente.
 */
export function scalaMorente(sessione, n, m, dati) {
  const s = allineaSessione(sessione, m);
  if (!s.morente) return null;
  const mo = togliRound(s.morente, n, dati);
  return mo === s.morente ? null : modificaSessione(s, { morente: mo }, m);
}

/**
 * A.158: «Attiva» di un'arma che dura un tot di Round (CyberArma). Scala il costo previsto dai dati per la
 * Classe di chi la impugna (PM personali, oppure una carica della riserva integrata) e fa partire la durata
 * dal Round corrente. null se non si può (riserva o PM insufficienti) e `forza` è falso; con `forza` si
 * attiva lo stesso e la riserva non va sotto 0 (N2, «procedi comunque»).
 */
export function attivaArmaSessione(sessione, uid, uso, m, { forza = false } = {}) {
  const s = allineaSessione(sessione, m);
  if (!uso?.round) return null;
  // lotto 219 (A.252): una carica si spende intera. Un costo in CM che non è un intero ≥ 1 non si paga mai.
  if (uso.cm !== undefined && uso.cm !== null && !(Number.isInteger(uso.cm) && uso.cm >= 1)) return null;
  const modifica = {};
  // A.237 (Davide, 02/11/2026): la CyberArma convertita consuma una carica del NEC Rosso che ha inserito (il contatore del
  // NEC sulla voce, Inventario), una per attivazione; la carica residua resta lì
  if (uso.nec && !uso.conPm) {
    const chiave = Object.keys(s.nec ?? {}).find((k) => k === uid || k.startsWith(`${uid}#`));
    if (!chiave) { if (!forza) return null; }
    else {
      if (s.nec[chiave] < uso.nec && !forza) return null;
      modifica.nec = { ...s.nec, [chiave]: Math.max(0, s.nec[chiave] - uso.nec) };
    }
  // revisione «Cariche Mistiche» e A.236: la batteria interna della CyberArma, 1 CM; con conPm i PM personali previsti dal profilo
  } else if (uso.cm && !uso.conPm) {
    const c = s.chroma[uid];
    // lotto 262: una riserva non ancora registrata sull'esemplare convertito non ferma il gioco (come il NEC qui sopra)
    if (!c) { if (!forza) return null; }
    else {
      if (c.pmAttuali < uso.cm && !forza) return null;
      modifica.chroma = { ...s.chroma, [uid]: { ...c, pmAttuali: Math.max(0, c.pmAttuali - uso.cm) } };
    }
  } else if (uso.cariche) {
    const c = s.chroma[uid];
    if (!c) return null;
    if (c.pmAttuali < uso.cariche && !forza) return null;
    modifica.chroma = { ...s.chroma, [uid]: { ...c, pmAttuali: Math.max(0, c.pmAttuali - uso.cariche) } };
  } else if (uso.pm) {
    if (s.pmAttuali < uso.pm && !forza) return null;
    modifica.pmAttuali = Math.max(0, s.pmAttuali - uso.pm);
  }
  modifica.attivazioniArmi = attivaArma(s, uid, uso.round);
  // lotto 219: il colore scelto (Spada dei Tre Riflessi); un'altra attivazione sostituisce il colore e riparte dalla durata completa
  if (typeof uso.opzione === 'string' && uso.opzione) modifica.attivazioniArmi[uid] = { ...modifica.attivazioniArmi[uid], opzione: uso.opzione };
  return modificaSessione(s, modifica, m);
}

/** A.158: «Termina» l'attivazione di un'arma (niente si restituisce: il costo è già pagato). */
export function terminaArmaSessione(sessione, uid, m) {
  const s = allineaSessione(sessione, m);
  if (!s.attivazioniArmi?.[uid]) return null;
  return modificaSessione({ ...s, attivazioniArmi: terminaArma(s, uid) }, {}, m);
}

/** A.163: accende o spegne «chiuso» o «contenuto riposto» di un Contenitore del Silenzio. */
export function commutaContenitoreSessione(sessione, uid, campo, m) {
  const s = allineaSessione(sessione, m);
  return modificaSessione(s, { contenitori: commutaContenitore(s.contenitori, uid, campo) }, m);
}

/** A.159: i Round che restano al contatore, o null se il personaggio non è Morente. */
export function morenteSessione(sessione, dati) {
  return statoMorente(sessione, dati);
}

/**
 * Promemoria delle penalità di sessione. Le regole del cap. 5 sono situazionali: queste
 * penalità NON modificano i VA calcolati, si mostrano accanto ai valori.
 */
export function penalitaSessione(sessione, dati) {
  const ferite = descriviFerite(sessione.ferite, dati);
  const aft = dati.regole.affaticamento.stati[sessione.affaticamento] ?? dati.regole.affaticamento.stati[0];
  const stati = dati.regole.stati.elenco.filter((s) => sessione.statiAttivi.includes(s.id));
  const crosStati = dati.regole.corruzione?.stati ?? [{ nome: 'Umano', penalita: 0 }];
  const corruzione = crosStati[sessione.corruzione ?? 0] ?? crosStati[0];
  // §5.14: le Ferite penalizzano VA e Prove Salvezza; §5.19 e §5.20: Affaticamento e Corruzione tutte le Prove
  const totale = (ferite.penalita ?? 0) + aft.penalita + (corruzione.penalita ?? 0);
  return { ferite, affaticamento: aft, corruzione, stati, totale };
}
