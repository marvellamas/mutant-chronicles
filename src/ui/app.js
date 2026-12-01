// Avvio dell'app: carica e valida i dati, poi mostra home, wizard, scheda a tab, "Sali di
// livello" o stampa. Stato: le scelte della creazione, i livelli acquisiti (cap. 8) e i valori
// di sessione (modalità tavolo) del personaggio aperto; tutto il resto si ricalcola a ogni
// disegno con calcolaScheda / anteprima.
import { conScorrimentoFisso, montaTornaSopra } from './scorrimento.js';
import { consegnaArma, riconduciEsemplare } from '../progetti.js';
import { azzeraDopoIlLancio } from '../lancio.js';
import { aggiornaVivi } from './vivi.js';
import { leggiStatoInstallazione, montaFasciaCopia } from './copia-di-lavoro.js';
import { seguiAltezzaFasce } from './altezza-fasce.js';
import { caricaDati, versioniPersonaggio, FILE_SOLO_TAVOLO } from '../rules.js';
import { impiantiAttivabili, statoProcessore, attivaChip, terminaChip } from '../impianti.js';
import { formattaErrore, trovaTodo } from '../validate.js';
import { calcolaScheda, validaLivello } from '../calc.js';
import { separaEsemplare, restituisciGranate, catalogo, risolvi } from '../equipaggiamento.js';
import { descriviFerite } from '../sessione.js';
import { avviaAttivazione, completaAttivazione, interrompiAttivazione } from '../attivazioni-lunghe.js';
import { usaCapolavoro, rinnovaCapolavori, daRinnovare as daRinnovareCapolavori } from '../capolavori.js';
import {
  nuoveScelte, normalizza, applicaModifica, anteprima, serializza, nomeFileEsportazione, nomeFileCalendario, deserializzaPersonaggio, applicaLivello, annullaUltimoLivello,
  CAMPI_ANAGRAFICA, nuovoPg,
} from '../character.js';
import { h, svuota, scaricaFile } from './dom.js';
import * as archivio from './storage.js';
import { elencoVeicoli, migraNelRegistro } from './veicoli-registro.js';
import { eRiferimento } from '../veicoli-registro.js';
import { provaSostituzione, rigaIncantesimi, sorgenteModifica, confrontaIncantesimi, testoVariazioneIncantesimi, nomiNelloStorico } from '../incantesimi-regole.js';
import { permessoSalita, sfasamento, scelteDelLivello, TIPO_CONCESSIONE, CHIAVE_CONCESSIONE } from '../livello-px.js';
import { eventiConPunti, applicaSpostamento, descriviSpostamento, descriviEccezioni, descriviRiassegnazione, controllaPuntiDaTablet } from '../sposta-punti.js';
import { apriSpostaPunti } from './sposta-punti.js';
import { comunicaAvanzamento, togliAvanzamento, leggiMomento, attoCampagna, serverCartella, elencoCartella, leggiCartella, leggiCartellaConRevisione, scriviCartella, contestoMasterQui, pingMasterQui, salvaBackupMaster, leggiBackupMaster } from './cartella.js';
import { bozzaDi, impostaBozza, leggiBozzaSalvata, salvaBozza } from '../bozza-adeguamento.js';
import { confermaScadenzaVincolo } from '../pietre-di-luna.js';
import { confermaAssegnazione, assegna as assegnaAdeguamento, adeguamentoAperto, puntiDellEvento, conPunti } from '../adeguamento-abilita.js';
import { modalitaMaster, mostraMarchio, statoContestoMaster, registro as registroMaster, nuovaCorrezione, aggiungiCorrezione, annullaCorrezione, avvisoAnnulla, registraDiretta, nascondiNote, differenzeDirette, differenzeOggetti, ripristinoDiretta, descriviScelte, soloScelte, ripristinaScelte, masterDiverso, normalizzaCircostanzeMaster } from '../correzioni-master.js';
import { descriviVoce, postiTalenti, applicaSceltaTalento, eccezioneSpecializzazione, scelteSuccessive, applicaSceltaSuccessiva, adattaScelteSuccessive, contoIncantesimiDelLivello } from '../avanzamento.js';
import { riquadroTalenti } from './talenti-scelta.js';
import { registraTiro as registraTiroAvanzamento, correggiTiro as correggiTiroAvanzamento, liberaTiri as liberaTiriAvanzamento, registraDaEvento as tiriDaEvento, classeBloccata, tiriPerVoce } from '../tiri-avanzamento.js';
import { segnaModalitaMaster, modalitaMasterDi, esciModalitaMaster } from './ritorno.js';
import { fotografia, nuovoPrecedente, chiudiPrecedente, segnaNonAnnullabile, sincronizzaRiferimento, statoAnnulla } from '../annulla-azione.js';
import { statoSalvataggioMaster, controllaRemoto, revisioneDaScrivere, differenzeSessione, testoScelta, indicatoreCollegamento, impronta } from '../collegamento.js';
import { messaggioConflittoVersione } from '../stato-tablet.js';
import { montaStatoTablet, impostaPgAperto, eOffline, impostaRicaricaScheda } from './stato-tablet.js';
import { montaRientro } from './rientro.js';
import { accoda, fissaBase, inCoda, leggiCoda } from './coda-offline.js';
import { impostaPaginaDelDirettore } from './dispositivo.js';
import { testoAggiornamento, conflittoConCoda } from '../aggiornamento-scheda.js';
import { ritiraTutte } from './coda-offline.js';
import { sollecitaInvio } from './stato-tablet.js';
import { difeseNemico } from '../nemico-attacco.js';
import { leggiScontroAperto, leggiScontro, rigaScontro, leggiMovimentoRound } from './scontro.js';
import { elencoUnito, confronta, chiaveDaFile, chiavePersonaggio, messaggioSalvataggio, attesaRitentativo, nomeFileLibero, haNome, fileProvvisorio, ultimiPerPersonaggio } from '../cartella.js';
import { renderTavolo } from './tavolo.js';
// Galleria (N1, 13/10/2026): l'immagine che il master mostra, sopra la scheda, con la ✕ per chiuderla da soli
import { collegaGalleria } from './galleria-giocatori.js';
import { renderMappa } from './mappa/pagina.js';
import { renderGiocatori } from './mappa/giocatori.js';
import { creaAllarme } from './allarme.js';
import { renderGuidaMappa } from './guida.js';
import { avviso, avvisoErrore } from './avvisi.js';
import { armiScadute, fraseTermina } from '../attivazione-arma.js';
import { mandaIstantanea } from './salvataggio.js';
import { controlloInUso } from './ridisegno.js';
import { urlMuovi, alRound, collegamentoScontro, tecnicheScadute, statiScaduti, durateCarta, testoDurata, idPg } from '../round-scontro.js';
import { bloccoControNemico } from './attacco-pg.js';
import { registraIncantesimo, terminaIncantesimo, concentrazioniInterrotte } from '../durate-incantesimi.js';
import { usaConsumabile, consumabiliMistici, applicaCreazione } from '../consumabili-mistici.js';
import { rigaStorico, testoProcedi, allineaStorico } from '../storico.js';
import { leggiBozzaSalita, salvaBozzaSalita } from '../bozza-salita.js';
import { applicaMedita } from '../medita.js';
import { aggiungiTiro } from '../tiri-scheda.js';
import { conAvviso } from './procedi.js';
import { chiedi, chiediTesto, informa } from './finestrella.js';
import { segnaDalTavolo, arrivoDalTavolo, tornaAlTavolo, scorrimentoDaRimettere, dimenticaTavolo, segnaDallaMappa, arrivoDallaMappa, tornaAllaMappa, dimenticaMappa } from './ritorno.js';
import { PASSI, passoVisibile, requisitoPasso } from './passi.js';
import { inizializzaTooltip, nascondiTooltip } from './tooltip.js';
import { renderRiepilogo } from './riepilogo.js';
import { renderSali } from './sali.js';
import { renderCompleta, renderTogli } from './completa.js';
import { validaCompletamento, applicaCompletamento, puntiDaCompletare, motivoCompletamento, statoRimozione, validaRimozione, applicaRimozione, motivoEccesso, personaggioPrimaDi, validaCorrezione, conseguenzeCorrezione, applicaCorrezione } from '../avanzamento.js';
import { renderStampa, esciDallaStampa } from './stampa.js';
import { barraPassi, barraFondoSeServe } from './navigazione.js';
import { cercaSfondi, applicaSfondo } from './sfondi.js';
import { caricaImmagini, iconaPagina } from './immagini.js';
import { preparaStampa, preparaTab, normalizzaOpzioniStampa, versioniCompatte, veicoliDelGruppoStampa } from '../stampa.js';
import { renderTab, tabFissi, ALIAS_TAB, titoloSalvataggio } from './tab.js';
import { dimenticaApribili } from './apribili.js';
import {
  massimiSessione, allineaSessione, variaSessione, modificaSessione, stabilizzaMorente, scalaMorente, registraMorte, annullaMorte, attivaArmaSessione, terminaArmaSessione, commutaContenitoreSessione, commutaStato, commutaCondizioneOggetto, commutaTalento, commutaBonusTalenti, impostaCondizioneArma, riparaOggetto, spendiPmLancio, ricaricaMatrice, attivaArtefatto, usaArtefatto, attivaTecnicaSessione, nuovoRoundSessione, terminaTecnicaSessione, usaUnaVoltaSessione, azzeraUsoSessione, nuovaSessione, convertiDistintivi, sessioneDopoLivello,
  penalitaSessione, variaMunizioni, consumaColpi, scegliGranata, granateDiPartenza, ricaricaArma, togliCellaArma, inserisciCellaArma, variaPiCellaArma, separaCellaArma, riempiCaricatoriArma, togliCaricatoreArma, inserisciCaricatoreArma, riempiCaricatoreArma, caricaDaCarichino, preparaCarichino, variaChroma, variaIntegrita, variaNec, ricaricaConTrasformatore,
} from '../sessione.js';
import { conOrdinale } from '../lingua.js';
import { normalizzaCalendario, calendarioAttivo, attivaCalendario, disattivaCalendario, contaNote, fileCalendario, leggiFileCalendario, momentoCalendario } from '../calendario.js';
import { testoNote } from './calendario.js';
import { impostaChiAvvisa } from '../avvisi-invio.js';
import { mandaAvviso } from '../avvisi-invio.js';
import { installaErroriVisti } from './errori-visti.js';

// Dopo la creazione si possono ancora cambiare solo i campi descrittivi: le altre scelte
// determinano i livelli successivi (ricognizione dell'avanzamento, §8).
const CAMPI_LIBERI_DOPO_LIVELLI = ['nome', 'concetto', 'equipaggiamento', 'dotazione', 'puntiEsperienza', 'ritratto', ...CAMPI_ANAGRAFICA.map((c) => c.campo)];
// L'ultimo passo del wizard è la scheda: si apre come vista a tab (#/p/<id>).
const PASSO_SCHEDA = PASSI.length - 1;
const PASSO_EQUIPAGGIAMENTO = PASSI.findIndex((p) => p.titolo === 'Equipaggiamento');
// tab della scheda (docs/layout-sd.md): gli otto fissi, il Calendario e i vecchi id (magia → poteri)
const TAB = ['identita', 'abilita', 'combattimento', 'poteri', 'artefatti', 'cibernetica', 'inventario', 'veicoli', 'calendario', 'magia'];

const radice = document.getElementById('app');

const stato = {
  dati: null,
  versioni: '',
  id: null,
  scelte: null,
  livelli: [], // scelte dei livelli dal 2° in poi (cap. 8)
  sali: null, // bozza del livello successivo: { voce, passo, ui }. Non si salva fino alla conferma.
  completa: null, // bozza dei Punti Abilità da completare (regole aggiornate): { punti }. Come «sali».
  sessione: null, // valori attuali della modalità tavolo (src/sessione.js); null finché non si apre la scheda
  calendario: null, // calendario di gioco (src/calendario.js); null = mai attivato
  // per «Annulla» (src/annulla-azione.js, una sola, in memoria): { prima: { sessione, calendario }, dopo: fotografia, tipo, nonAnnullabile }
  precedenteTavolo: null,
  // lotto 244: lo stato di riferimento quando non c'è una fotografia (all'apertura o dopo un aggiornamento da fuori): serve a dire che
  // l'ultima azione non si annulla, invece di tacere
  annullaBase: null,
  tab: 'identita',
  messaggioScheda: null,
  passo: 0,
  avvisi: [], // avvisi dell'ultima modifica che ha invalidato scelte a valle
  precedente: null, // scelte prima di quella modifica, per "Annulla"
  messaggioHome: null,
  avvisiDati: [],
  salvataggioOk: true,
  sfondi: [], // sfondi di Corporazione presenti in img/sfondi/ (src/ui/sfondi.js)
  ui: { aperti: new Set(), riepilogoAperto: false, tiroPE: null },
  // Tavolo del Master, pezzo 6: scheda collegata al server (solo con stato.cartella). stato: 'collegato' o
  // 'non_collegato' (ultimo controllo); conflitto: { file, mtime, testo, sessione } del master in attesa di una scelta
  collegamento: { stato: 'collegato', conflitto: null, scrivendo: false },
};

// lotto 250: la pagina non mangia più gli errori — un errore che nessuno gestisce si vede: una riga al giocatore,
// la cosa precisa nel diario del Direttore, l'errore intero in console (src/ui/errori-visti.js). Si installa PRIMA
// di avvia(), perché un errore durante il caricamento dei dati è il primo che non va perso.
installaErroriVisti();

avvia();

async function avvia() {
  let risultato;
  try {
    risultato = await caricaDati();
  } catch (e) {
    return mostraErroriDati([{ file: '(avvio)', chiave: '', problema: e.message }]);
  }
  stato.dati = risultato.dati;
  stato.versioni = versioniDati(risultato.dati);
  const versioni = document.getElementById('versioni');
  versioni.textContent = stato.versioni ? `Dati: ${stato.versioni}` : '';
  versioni.title = versioni.textContent; // la riga si tronca con «…»: il testo intero nel tooltip
  if (risultato.errori.length) return mostraErroriDati(risultato.errori);
  stato.avvisiDati = risultato.avvisi ?? [];
  // 20/10: quanto è in attesa di essere scritto nella cartella si salva appena la pagina si nasconde o si chiude
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') salvaSubitoSeInAttesa(); });
  addEventListener('pagehide', salvaSubitoSeInAttesa);
  inizializzaTooltip(stato.dati);
  // pulsante fisso «torna in cima» per le pagine lunghe (regole.json → interfaccia.torna_sopra)
  montaTornaSopra(stato.dati.regole.interfaccia.torna_sopra);
  // lotto 174: le colonne incollate si fermano sotto le righe ferme in cima (fascia «Copia di prova» e simili)
  seguiAltezzaFasce();
  await caricaImmagini(stato.dati);
  stato.sfondi = cercaSfondi(stato.dati.corporazioni.corporazioni);
  // cartella dei personaggi (server.mjs): se il server non c'è l'app resta com'era
  stato.cartella = await serverCartella();
  // 20/10: su una copia di lavoro una riga in cima a ogni pagina lo dice (src/ui/copia-di-lavoro.js). Sul PC del
  // Direttore non compare niente: dove si gioca non si aggiunge rumore.
  if (stato.cartella) montaFasciaCopia(await leggiStatoInstallazione());
  // «Modifica master»: contesto master = pagina aperta sul PC del server; il tasto MUTANT (S1) solo lì
  stato.master = contestoMasterQui();
  impostaPaginaDelDirettore(stato.master);
  // 13/10: perché non si è master, per la riga di stato del Tavolo (il server vecchio non lo dice)
  stato.statoMaster = statoContestoMaster({ server: stato.cartella, daQuestoPc: stato.master, pingMaster: pingMasterQui(), serverVecchio: document.getElementById('barra-server-vecchio') !== null });
  document.body.classList.toggle('senza-marchio', !mostraMarchio({ server: stato.cartella, daQuestoPc: stato.master }));
  // «il tablet è una vista» (21/10/2026): la riga di stato su ogni pagina, solo per i tablet dei giocatori (il
  // Direttore ha già la sua fascia e il tasto MUTANT, qui aggiungerebbe solo rumore)
  if (stato.cartella && !stato.master) {
    montaStatoTablet(stato.dati);
    // quando il Direttore risponde al rientro, la scheda aperta si riallinea a quello che ha deciso
    impostaRicaricaScheda(() => (stato.id ? ricaricaDaCartella() : null));
  }
  // 22/10/2026: la schermata di rientro, solo sul PC del Direttore. Non compare mai se nessun tablet ha
  // lavorato offline: si apre da sé quando c'è qualcosa in attesa, dovunque Davide si trovi nell'app.
  if (stato.cartella && stato.master) montaRientro();
  // pezzo 6: con il server la scheda aperta controlla il proprio file (come la plancia, ogni 3 secondi)
  // lotto 175: scena e capitolo del server prima della prima scheda (gli usi «per scena» li leggono subito)
  if (stato.cartella) { const m = await leggiMomento(); if (m) stato.momento = { scena: m.scena, capitolo: m.capitolo }; }
  if (stato.cartella) setInterval(controllaScheda, INTERVALLO_COLLEGAMENTO_MS);
  window.addEventListener('hashchange', daIndirizzo);
  // I menu della scheda (Azioni, impostazioni) si chiudono toccando altrove
  document.addEventListener('click', (e) => {
    for (const d of document.querySelectorAll('details.menu-azioni[open]')) if (!d.contains(e.target)) d.open = false;
  });
  window.addEventListener('beforeunload', (e) => {
    if (bozzaModificata()) e.preventDefault();
  });
  daIndirizzo();
}

/**
 * Lotto 212: **la bozza dell'adeguamento è di un personaggio solo.** Stava in una variabile di stato, una per tutta l'app: la prova
 * sulla copia ha mostrato Dimitri con 5 punti assegnati e, aprendo Pablo, «9 punti» da assegnare — i cinque di Dimitri nella scheda
 * di Pablo, e un «Conferma» che li avrebbe scritti a lui. Sul PC del Direttore, che apre le schede una dopo l'altra, è il caso normale.
 * Ora la bozza porta l'id del personaggio e dell'adeguamento, e sopravvive a un ricaricamento (localStorage, per-viewer: se manca
 * si perde soltanto la bozza, mai un punto già confermato).
 */
const statoBozza = { bozza: null, di: null };
function bozzaAdeguamentoDi() {
  return bozzaDi(statoBozza, stato.id, () => {
    const ap = stato.id ? adeguamentoAperto(fileDelPersonaggio(), stato.dati) : null;
    return ap ? leggiBozzaSalvata(globalThis.localStorage, stato.id, ap.riga) : null;
  });
}
function impostaBozzaAdeguamento(bozza, ap) {
  impostaBozza(statoBozza, stato.id, bozza);
  salvaBozza(globalThis.localStorage, stato.id, ap?.riga ?? null, bozza);
  // lotto 215: la plancia del Direttore vede quanti punti ha messo chi sta assegnando, senza che la bozza entri nel file
  const chiave = chiavePersonaggio(stato.scelte?.nome ?? '');
  if (!chiave) return;
  if (bozza && ap) comunicaAvanzamento({ chiave, riga: ap.riga ?? null, monte: ap.monte, assegnati: Object.values(bozza).reduce((s, n) => s + (Number(n) || 0), 0) });
  else togliAvanzamento(chiave);
}

// piè di pagina della stampa: ogni manuale una volta, con la versione più recente (src/stampa.js → versioniCompatte)
function versioniDati(dati) {
  return versioniCompatte(Object.values(versioniPersonaggio(dati)));
}

/**
 * Lotto 206: la riga che dice da quale edizione vengono **le armi** del catalogo, quando è diversa da quella che
 * il resto del catalogo dichiara. Sparisce da sé quando sono la stessa.
 */
function rigaCatalogoArmi(dati) {
  const c = dati?.equipaggiamento?.indice?.catalogo_armi;
  const resto = dati?.equipaggiamento?.versione_manuale ?? null;
  if (!c?.edizione || !resto || c.edizione === resto) return null;
  const mista = Number.isInteger(c.miste) && c.miste > 0 ? ` ${c.miste} voci su ${c.voci} tengono ancora qualche valore di prima e lo dicono nella propria scheda.` : '';
  return h('p', { class: 'nota' },
    `Armi del catalogo: ${c.edizione}. Protezioni, munizioni, accessori e dispositivi vengono ancora da ${resto}.${mista}`);
}

/**
 * Lotto 211: la riga che dice da quale edizione della Magia vengono **le schede degli incantesimi**, quando le regole di
 * Poteri, Chroma e Cariche Mistiche (`regole.json`) vengono ancora da un'altra. Stessa idea della riga delle armi: la riga
 * sopra tiene un numero solo per manuale e da sola direbbe «1.19» per tutto. Sparisce da sé quando le due edizioni coincidono.
 */
function rigaSchedeIncantesimi(dati) {
  const sched = dati?.incantesimi?.corpus?.edizione ?? null;
  const resto = /Magia (\d+\.\d+)/.exec(dati?.regole?.versione_manuale ?? '')?.[1] ?? null;
  if (!sched || !resto || sched === resto) return null;
  return h('p', { class: 'nota' },
    `Schede dei ${dati.incantesimi.corpus.schede} incantesimi: Magia ${sched}. Le regole di Poteri, Chroma e Cariche Mistiche vengono ancora dalla ${resto}.`);
}

/**
 * Lotto 212: come per le armi e per le schede degli incantesimi, la riga sopra tiene un numero solo per manuale. Gli oggetti dell'Equipaggiamento
 * (strumenti, corredi, sanitario, impianti) sono alla 0.42; i blocchi dell'energia (NEC, trasformatori, carico) ancora alla 0.30. Sparisce da sé.
 */
function rigaEquipaggiamento(dati) {
  const ogg = /Equipaggiamento (\d+\.\d+)/.exec(dati?.equipaggiamento?.file?.esplorazione?.versione_manuale ?? '')?.[1] ?? null;
  const resto = /Equipaggiamento (\d+\.\d+)/.exec(dati?.regole?.versione_manuale ?? '')?.[1] ?? null;
  if (!ogg || !resto || ogg === resto) return null;
  return h('p', { class: 'nota' }, `Oggetti dell'Equipaggiamento (strumenti, corredi, sanitario, impianti): ${ogg}. NEC, trasformatori e carico vengono ancora dalla ${resto}.`);
}

function mostraErroriDati(errori) {
  const perFile = Map.groupBy ? Map.groupBy(errori, (e) => e.file) : raggruppa(errori);
  svuota(radice, h('section', { class: 'pagina-errori' },
    h('h1', {}, 'I dati delle regole contengono errori'),
    h('p', {}, 'L’app non parte finché i file in ', h('code', {}, 'data/'), ' non sono corretti, per non mostrare valori sbagliati. Correggi i punti seguenti e ricarica la pagina.'),
    [...perFile].map(([file, lista]) => h('section', {},
      h('h2', {}, file),
      h('ul', {}, lista.map((e) => h('li', {}, e.chiave ? h('code', {}, e.chiave) : null, e.chiave ? ': ' : null, e.problema))))),
    h('details', {}, h('summary', {}, 'Testo semplice (da copiare)'), h('pre', {}, errori.map(formattaErrore).join('\n')))));
}

function raggruppa(errori) {
  const m = new Map();
  for (const e of errori) m.set(e.file, [...(m.get(e.file) ?? []), e]);
  return m;
}

// ---------------------------------------------------------------------------
// Navigazione: #/ è la home, #/p/<id>/<passo> il wizard. Il tasto Indietro del browser funziona.

function vai(indirizzo) {
  if (location.hash === indirizzo) daIndirizzo();
  else location.hash = indirizzo;
}

const bozzaModificata = () => !!stato.sali && (stato.sali.iniziale !== undefined ? JSON.stringify(stato.sali.voce) !== stato.sali.iniziale : Object.keys(stato.sali.voce).length > 0);
const MSG_USCITA = 'Uscire da «Sali di livello»? Le scelte di questo livello non sono salvate e andranno perse.';
let hashDaIgnorare = null;

function daIndirizzo() {
  if (hashDaIgnorare !== null && location.hash === hashDaIgnorare) {
    hashDaIgnorare = null;
    return;
  }
  esciDallaStampa();
  applicaSfondo(null); // lo sfondo scelto vale solo nella SD (renderScheda)
  // «il tablet è una vista» (21/10/2026): fuori da una scheda non c'è niente da proteggere; il ramo della scheda
  // qui sotto lo imposta di nuovo con il PG vero, appena aperta
  if (stato.cartella && !stato.master) impostaPgAperto(null);
  // Tavolo del Master (docs/tavolo-direttore.md, pezzo 1): uscendo si ferma l'aggiornamento periodico
  stato.fermaTavolo?.();
  stato.fermaTavolo = null;
  // A.118: la stampa complessiva del gruppo (dal Tavolo), con i veicoli del gruppo una volta sola
  if (location.hash === '#/gruppo/stampa') return apriStampaGruppo();
  if (location.hash === '#/tavolo') {
    stato.id = null;
    stato.scelte = null;
    stato.livelli = [];
    if (!stato.cartella) {
      stato.messaggioHome = { tipo: 'attenzione', testo: 'Il Tavolo del Master serve il server di Mutant: avvia l’app con avvia-server.bat (node server.mjs).' };
      return vai('#/');
    }
    document.title = 'Tavolo del Master · Mutant';
    // «← Torna al tavolo» da una scheda: la plancia rimette lo scorrimento di prima (src/ui/ritorno.js)
    const scorrimento = scorrimentoDaRimettere(sessionStorage);
    stato.fermaTavolo = renderTavolo(radice, { dati: stato.dati, scorrimento, master: stato.master, statoMaster: stato.statoMaster, azioni: { personaggi: () => vai('#/'), apri: (r) => apriDaCartella(r, { dalTavolo: true }), modificaMaster: (r) => apriDaCartella(r, { dalTavolo: true, master: true }), mappa: (id) => vai(`#/mappa/${id}`), stampaGruppo: () => vai('#/gruppo/stampa') } });
    return;
  }
  // guida della mappa per il master (docs/battlemap/guida-davide.md): file statico, anche senza il server
  if (location.hash === '#/guida-mappa') {
    stato.id = null;
    stato.scelte = null;
    stato.livelli = [];
    document.title = 'Guida della mappa · Mutant';
    renderGuidaMappa(radice);
    return;
  }
  // Mappa di battaglia, lotto 4: vista giocatori (televisore, proiettore, tablet), solo lettura, solo con il server
  // 08/10: dalla scheda del PG, #/mappa/giocatori?pg=<chiave>&scontro=<id>&scheda=<id>: il PG già scelto, «Torna alla scheda»
  const vistaGiocatori = location.hash.match(/^#\/mappa\/giocatori(?:\?(.*))?$/);
  if (vistaGiocatori) {
    stato.id = null;
    stato.scelte = null;
    stato.livelli = [];
    if (!stato.cartella) {
      stato.messaggioHome = { tipo: 'attenzione', testo: 'La vista giocatori della mappa serve il server di Mutant acceso sul PC del master.' };
      return vai('#/');
    }
    document.title = 'Giocatori · Mappa · Mutant';
    const p = new URLSearchParams(vistaGiocatori[1] ?? '');
    stato.fermaTavolo = renderGiocatori(radice, { dati: stato.dati, pg: p.get('pg'), scontro: p.get('scontro'), scheda: p.get('scheda'), tornaAllaScheda: (id) => vai(`#/p/${id}`) });
    return;
  }
  // Mappa di battaglia (lotto 2, docs/battlemap/piano.md): la scena nella vista master, solo con il server
  const scenaMappa = location.hash.match(/^#\/mappa\/([a-z0-9-]{1,60})$/);
  if (scenaMappa) {
    stato.id = null;
    stato.scelte = null;
    stato.livelli = [];
    if (!stato.cartella) {
      stato.messaggioHome = { tipo: 'attenzione', testo: 'La mappa di battaglia serve il server di Mutant: avvia l’app con avvia-server.bat (node server.mjs).' };
      return vai('#/');
    }
    document.title = 'Mappa · Mutant';
    stato.fermaTavolo = renderMappa(radice, {
      dati: stato.dati, id: scenaMappa[1],
      // difetto 2 (06/10/2026): la scheda completa aperta dalla mappa ha «Torna alla mappa»
      // lotto 6: la plancia nella barra della mappa porta anche alla pagina dei personaggi e alle altre scene
      azioni: { tavolo: () => vai('#/tavolo'), apriScheda: (r, dallaMappa) => apriDaCartella(r, { dallaMappa }), personaggi: () => vai('#/'), mappa: (id) => vai(`#/mappa/${id}`) },
    });
    return;
  }
  const sali = location.hash.match(/^#\/p\/([\w-]+)\/sali\/(\d+)$/);
  // Uscire dalla bozza del livello (tasto Indietro, link, indirizzo) chiede conferma.
  if (stato.sali && !(sali && sali[1] === stato.id)) {
    if (bozzaModificata() && !confirm(MSG_USCITA)) {
      hashDaIgnorare = `#/p/${stato.id}/sali/${stato.sali.passo}`;
      location.hash = hashDaIgnorare;
      return;
    }
    chiudiBozzaSali();
  }
  const completa = location.hash.match(/^#\/p\/([\w-]+)\/(completa|togli)$/);
  if (stato.completa && !(completa && completa[1] === stato.id && completa[2] === stato.completa.modo)) stato.completa = null;
  const stampa = location.hash.match(/^#\/p\/([\w-]+)\/(stampa)$/);
  const scheda = location.hash.match(/^#\/p\/([\w-]+)(?:\/t\/(\w+))?$/);
  const m = sali ?? completa ?? stampa ?? scheda ?? location.hash.match(/^#\/p\/([\w-]+)\/(\d+)$/);
  if (!m) {
    stato.id = null;
    stato.scelte = null;
    stato.livelli = [];
    // la pagina iniziale: le schede aperte da qui non hanno «Torna al tavolo»
    dimenticaTavolo(sessionStorage);
    dimenticaMappa(sessionStorage);
    esciModalitaMaster(sessionStorage);
    return renderHome();
  }
  const [, id, passoTesto] = m;
  const appenaCaricato = stato.id !== id;
  if (appenaCaricato) {
    const salvato = archivio.carica(id);
    if (!salvato) {
      stato.messaggioHome = { tipo: 'errore', testo: 'Personaggio non trovato in questo browser.' };
      return vai('#/');
    }
    const { scelte, avvisi } = normalizza(salvato.scelte, stato.dati);
    // lotto 186 (A): le chiavi di ciò che era aperto valgono per il personaggio che si stava leggendo, non per questo
    dimenticaApribili();
    stato.id = id;
    // «il tablet è una vista» (21/10/2026, parte C): il PG che la scheda mostra adesso, per spegnere i comandi
    // quando non è il proprio («gli altri li vede, in sola lettura»)
    if (stato.cartella && !stato.master) impostaPgAperto(salvato.pg ?? null);
    // un PG di prima riceve l'identificativo alla prima apertura (bug del 04/10/2026), senza cambiare altro: con il
    // server si prende quello del suo file, se c'è già, e il file lo registra subito
    if (!salvato.pg) {
      if (!stato.cartella) assicuraPg(id);
      else elencoCartella().then((lista) => { if (!archivio.carica(id)?.pg && lista) { assicuraPg(id, lista); scriviInCartella(id, { revisione: id === stato.id }); } }, () => {});
    }
    stato.scelte = scelte;
    stato.livelli = Array.isArray(salvato.livelli) ? salvato.livelli : [];
    stato.sessione = salvato.sessione ?? null;
    stato.calendario = normalizzaCalendario(salvato.calendario, stato.dati);
    // la prima apertura di un personaggio è anche la prima base nota per le differenze offline (parte B): senza
    // questo, la primissima modifica accodata offline confronterebbe col vuoto e la coda sarebbe un diluvio
    if (stato.cartella && !stato.master) fissaBase(chiaveCoda(salvato, id), stato.scelte, stato.sessione, stato.calendario);
    stato.opzioniStampa = normalizzaOpzioniStampa(salvato.stampa);
    stato.precedenteTavolo = null;
    stato.annullaBase = fotoStatoApp();
    stato.collegamento.conflitto = null;
    stato.ui.calendario = null;
    stato.ui.attivaCalendario = null;
    stato.ui.importaCalendario = null;
    stato.messaggioScheda = null;
    stato.avvisi = avvisi.length ? ['Il personaggio salvato non era più coerente con i dati attuali:', ...avvisi] : [];
    stato.precedente = null;
    stato.ui.aperti.clear();
    stato.ui.tiroPE = null;
    if (avvisi.length) persisti();
  }
  if (sali) return apriSali(Number(passoTesto));
  if (completa) return completa[2] === 'togli' ? apriTogli() : apriCompleta();
  if (stampa) return apriStampa();
  if (scheda) return apriScheda(TAB.includes(passoTesto) ? (ALIAS_TAB[passoTesto] ?? passoTesto) : null);
  const passo = Math.min(Number(passoTesto), PASSI.length - 1);
  // L'ultimo passo del wizard è la scheda a tab
  if (passo === PASSO_SCHEDA) return vai(`#/p/${id}`);
  // Gli avvisi riguardano l'ultima modifica: cambiando passo non servono più.
  if (!appenaCaricato && passo !== stato.passo) {
    stato.avvisi = [];
    stato.precedente = null;
  }
  stato.passo = passo;
  persisti();
  renderWizard();
  window.scrollTo(0, 0);
}

const vaiAlPasso = (i) => vai(`#/p/${stato.id}/${i}`);

const personaggio = () => ({ creazione: stato.scelte, livelli: stato.livelli });

// ---------------------------------------------------------------------------
// Persistenza

/** Avviso quando il salvataggio nel browser non riesce: spazio esaurito o storage bloccato. */
function testoSalvataggioFallito() {
  return archivio.erroreSalvataggio() === 'quota'
    ? 'Spazio del browser esaurito: le ultime modifiche NON sono salvate. Usa «SALVA PG (Esporta JSON)» subito, poi esporta e rimuovi i personaggi vecchi (o i ritratti) dalla pagina iniziale.'
    : 'Il browser non permette il salvataggio: usa «SALVA PG (Esporta JSON)» per non perdere il personaggio.';
}

/**
 * Lotto 194: il personaggio come file, per i motori che lavorano sui file (src/adeguamento-abilita.js). Le
 * correzioni del master in memoria viaggiano con le scelte (`scelte.correzioniMaster`); nel file stanno a parte.
 */
function fileDelPersonaggio() {
  const { correzioniMaster, ...scelte } = stato.scelte ?? {};
  return { scelte, livelli: stato.livelli ?? [], ...(Array.isArray(correzioniMaster) && correzioniMaster.length ? { correzioni_master: correzioniMaster } : {}) };
}

function persisti() {
  if (!stato.id) return;
  stato.salvataggioOk = archivio.salva({ id: stato.id, scelte: stato.scelte, livelli: stato.livelli, sessione: stato.sessione, calendario: stato.calendario, stampa: stato.opzioniStampa ?? null, passo: stato.passo });
  if (stato.cartella) programmaCartella(stato.id);
}

/**
 * Nome e testo dell'export di un personaggio: gli stessi per «SALVA PG» e per la cartella. `pg`: identificativo
 * del personaggio (src/character.js → nuovoPg), scritto nel file. `radice`: il «Nome» del file, quando non è
 * quello del nome del PG (nella cartella, con il suffisso di src/cartella.js → nomeFileLibero).
 */
function fileEsportazione(scelte, livelli = [], sessione = null, calendario = null, pg = null, radice = null) {
  const versioniDatiFile = versioniPersonaggio(stato.dati);
  return { file: nomeFileEsportazione(radice ?? scelte.nome, 1 + livelli.length), testo: serializza(scelte, { versioniDati: versioniDatiFile, livelli, sessione, calendario, pg }) };
}

/**
 * L'identificativo del personaggio della voce `id`: quello che ha, oppure quello del suo file nella cartella
 * (un PG di prima la cui copia è già stata scritta altrove con l'identificativo), oppure uno nuovo. Si dà alla
 * voce senza cambiare altro (prima apertura di un PG di prima, bug del 04/10/2026).
 */
function assicuraPg(id, lista = null) {
  const p = archivio.carica(id);
  if (!p) return null;
  if (p.pg) return p.pg;
  const delFile = p.cartella?.file ? (lista ?? []).find((x) => x.file === p.cartella.file)?.pg ?? null : null;
  const pg = delFile ?? nuovoPg();
  archivio.segnaPg(id, pg);
  return pg;
}

function esporta(scelte, livelli = [], sessione = null, calendario = null, pg = null) {
  const { file, testo } = fileEsportazione(scelte, livelli, sessione, calendario, pg);
  scaricaFile(file, testo);
}

// Cartella dei personaggi (server.mjs, src/cartella.js): dopo ogni salvataggio nel browser il personaggio
// si scrive anche in personaggi/, con il testo dell'export; le scritture ravvicinate si raccolgono
// Ritentativo del salvataggio quando il server non risponde (richiesta di Davide del 04/10/2026):
// si riprova ogni «ritenta_ogni_s» secondi (regole.json → interfaccia.salvataggio) finché il server
// torna; appena scrive, l'avviso diventa «Salvato nella cartella personaggi/». Un solo ritentativo
// alla volta, per il personaggio aperto: le modifiche successive aggiornano il contenuto da scrivere.
const ritentativo = { id: null, timer: null, opzioni: null };
function programmaRitentativo(id, opzioni = {}) {
  if (ritentativo.id === id && ritentativo.timer) { ritentativo.opzioni = opzioni; return; }
  clearTimeout(ritentativo.timer);
  ritentativo.id = id;
  ritentativo.opzioni = opzioni;
  ritentativo.timer = setTimeout(() => {
    ritentativo.timer = null;
    scriviInCartella(id, { revisione: id === stato.id, ...ritentativo.opzioni });
  }, attesaRitentativo(stato.dati));
}
function fineRitentativo(id) {
  clearTimeout(ritentativo.timer);
  ritentativo.id = null;
  ritentativo.timer = null;
  ritentativo.opzioni = null;
  const m = messaggioSalvataggio({ riuscito: true, ritentato: true }, stato.dati);
  stato.messaggioScheda = { tipo: m.tipo, testo: m.testo };
  mostraMessaggioScheda(id);
}

/**
 * Mostra subito `stato.messaggioScheda` nella scheda aperta: il salvataggio nella cartella gira da sé un
 * secondo e mezzo dopo l'ultima modifica, quindi senza questo il messaggio si vedrebbe solo al ridisegno
 * successivo. Usa lo stesso ridisegno prudente dell'aggiornamento periodico, che rinvia se il giocatore sta
 * usando un controllo.
 */
function mostraMessaggioScheda(id) {
  if (id !== stato.id) return;
  ridisegnaSchedaQuandoLibera();
}

const attesaCartella = new Map();
function programmaCartella(id, { subito = false } = {}) {
  clearTimeout(attesaCartella.get(id));
  // pezzo 6: con un aggiornamento del master in attesa di una scelta la scheda non scrive
  if (id === stato.id && stato.collegamento.conflitto && !stato.collegamento.conflitto.inCoda) return;
  // 20/10: si salva a ogni modifica, non alla chiusura. L'attesa (regole.json → interfaccia.salvataggio.attesa_ms)
  // unisce i tocchi ravvicinati in una scrittura sola; con `subito` (la pagina si chiude o si nasconde) si scrive ora.
  const attesa = subito ? 0 : stato.dati?.regole?.interfaccia?.salvataggio?.attesa_ms ?? 400;
  attesaCartella.set(id, setTimeout(() => { attesaCartella.delete(id); scriviInCartella(id, { revisione: id === stato.id }); }, attesa));
}

/**
 * La pagina si chiude, si nasconde o il tablet passa a un'altra app: ciò che è in attesa si scrive subito (20/10/2026).
 * Spegnere il server o chiudere la scheda non deve poter perdere una modifica già fatta.
 */
function salvaSubitoSeInAttesa() {
  for (const id of [...attesaCartella.keys()]) programmaCartella(id, { subito: true });
}

/**
 * Scrive il personaggio nella cartella. Con `revisione` (la scheda aperta, pezzo 6) scrive solo se il file
 * non è cambiato dall'ultima sincronizzazione, come la plancia (pezzo 4): altrimenti apre il conflitto.
 * `mtime`: revisione da usare al posto di quella ricordata («Tieni la mia»).
 */
/**
 * La chiave della coda offline e della sua base (src/ui/coda-offline.js): l'identificativo STABILE del
 * personaggio, non quello della voce del browser. Deve essere lo stesso con cui la riga di stato legge la coda
 * (src/ui/stato-tablet.js → pg.pgId, da src/storico-personaggi.js → idPersonaggio): con due chiavi diverse la
 * coda si riempirebbe da una parte e si leggerebbe dall'altra, cioè non partirebbe mai.
 */
const chiaveCoda = (p, id) => p?.pg ?? id;

async function scriviInCartella(id, { revisione = false, mtime = null } = {}) {
  if (!archivio.carica(id)) return null;
  // un PG senza nome resta nel browser (05/10/2026): nella cartella va un solo file, con il nome giusto
  if (!haNome(archivio.carica(id).scelte)) return null;
  // Offline, o con modifiche già in coda, un tablet non scrive il file: accoda (vedi sotto). Lo si decide PRIMA di
  // chiedere l'elenco al server: con il WiFi spento la richiesta può restare appesa a lungo e la modifica non
  // finirebbe in coda finché non scade. L'identificativo stabile c'è già nelle schede aperte dalla cartella; se
  // manca (un PG di prima) si prosegue col percorso lungo, che lo ricava dall'elenco.
  {
    const v = archivio.carica(id);
    if (stato.cartella && !stato.master && v.pg && (eOffline() || inCoda(chiaveCoda(v, id)))) {
      accoda(chiaveCoda(v, id), v.scelte, v.sessione, normalizzaCalendario(v.calendario, stato.dati));
      return null;
    }
  }
  // il nome del file è unico per personaggio (src/cartella.js → nomeFileLibero): serve l'elenco della cartella
  let elenco = null;
  try { elenco = await elencoCartella(); } catch { elenco = null; }
  assicuraPg(id, elenco);
  const p = archivio.carica(id);
  // «Si può modificare offline, e al rientro Davide approva» (21–22/10/2026): un tablet (mai il PC del
  // Direttore) scrive il file solo quando è collegato E non ha niente in attesa. Offline accoda le operazioni
  // (src/giornale.js, src/ui/coda-offline.js); e **finché la coda non è vuota continua ad accodare anche da
  // collegato**, altrimenti le modifiche successive scavalcherebbero la fila e finirebbero nel file senza che
  // Davide le abbia viste — mentre quelle di prima aspettano la sua risposta. Quando ha risposto, la coda si
  // svuota, la scheda si riallinea al server e si torna a scrivere normalmente.
  if (stato.cartella && !stato.master && (eOffline() || inCoda(chiaveCoda(p, id)))) {
    accoda(chiaveCoda(p, id), p.scelte, p.sessione, normalizzaCalendario(p.calendario, stato.dati));
    return null;
  }
  const { scelte } = normalizza(p.scelte, stato.dati);
  const radice = elenco ? nomeFileLibero({ ...p, scelte }, elenco) : null;
  const { file, testo } = fileEsportazione(scelte, p.livelli ?? [], p.sessione ?? null, normalizzaCalendario(p.calendario, stato.dati), p.pg, radice);
  const conRevisione = revisione && p.cartella;
  // pezzo 6: il contenuto è quello già nella cartella (la scheda si è solo riaperta): niente da scrivere
  if (conRevisione && !mtime && p.cartella.file === file && p.cartella.impronta === impronta(testo)) return null;
  if (conRevisione) stato.collegamento.scrivendo = true;
  try {
    let rev = mtime ?? (conRevisione ? revisioneDaScrivere(p, file) : null);
    if (conRevisione && !rev) {
      // file nuovo (nuovo giorno o livello): prima si controlla che quello vecchio non sia cambiato
      const lista = await elencoCartella();
      if (lista && controllaRemoto(p, lista).azione !== 'niente') { stato.collegamento.scrivendo = false; await apriConflitto(); return null; }
      rev = lista?.some((f) => f.file === file) ? String(lista.find((f) => f.file === file).mtime) : null;
    }
    const r = await scriviCartella(file, testo, { mtime: rev });
    archivio.segnaCartella(id, { file: r.file, mtime: r.mtime, salvato: p.aggiornato, impronta: impronta(testo) });
    // la scrittura è andata a buon fine: questa è la nuova base nota per le differenze offline (parte B)
    if (stato.cartella && !stato.master) fissaBase(chiaveCoda(p, id), scelte, p.sessione, normalizzaCalendario(p.calendario, stato.dati));
    // «Modifica master»: il server ha tenuto le correzioni del master al posto di quelle (vecchie) di questa scheda
    if (r.masterRipristinato && id === stato.id) await ricaricaDaCartella();
    if (id === stato.id) aggiornaIndicatoreSalvataggio();
    // il server è tornato dopo un salvataggio fallito: lo si dice, e il ritentativo si ferma
    if (ritentativo.id === id) fineRitentativo(id);
    return r;
  } catch (e) {
    if (conRevisione && e.conflitto) { stato.collegamento.scrivendo = false; await apriConflitto(); return null; }
    // richiesta di Davide del 04/10: col server spento un messaggio comprensibile, e si ritenta da soli
    const m = messaggioSalvataggio({ errore: e }, stato.dati);
    if (m.tecnico) console.warn(`Salvataggio nella cartella non riuscito (${file}):`, m.tecnico);
    const nuovo = stato.messaggioScheda?.testo !== m.testo;
    stato.messaggioScheda = { tipo: m.tipo, testo: m.testo };
    // il salvataggio gira da sé un secondo e mezzo dopo l'ultima modifica: il messaggio va mostrato subito,
    // altrimenti si vedrebbe solo al ridisegno successivo. Si ridisegna una volta sola (non a ogni
    // ritentativo) e mai mentre si sta scrivendo in un campo, per non far perdere il segno.
    if (nuovo) mostraMessaggioScheda(id);
    if (m.ritenta) programmaRitentativo(id, { mtime });
    return null;
  } finally {
    if (conRevisione) stato.collegamento.scrivendo = false;
  }
}

// ---------------------------------------------------------------------------
// Tavolo del Master, pezzo 6: scheda del giocatore collegata (src/collegamento.js)

const INTERVALLO_COLLEGAMENTO_MS = 3000;
// la scheda a tab del personaggio aperto (non il wizard, «Sali», «Assegna» o la stampa)
const inScheda = () => !!stato.id && new RegExp(`^#/p/${stato.id}(?:/t/\\w+)?$`).test(location.hash);
/** Lotto 244: lo stato che conta per l'annullo (src/annulla-azione.js), letto dal modulo e non dalla chiusura della scheda. */
const fotoStatoApp = () => fotografia({ sessione: stato.sessione, calendario: stato.calendario, scelte: stato.scelte, livelli: stato.livelli });
const nomeStato = (id) => stato.dati.regole.stati?.elenco?.find((s) => s.id === id)?.nome ?? id;

/** Le armi della scheda (calcolate adesso): per dare un nome alla lama che termina o scade (lotto 261). */
function armiDellaScheda() {
  try { return preparaTab(personaggio(), stato.dati, { sessione: stato.sessione }).scheda.equipaggiamento?.armi ?? []; }
  catch { return []; } // il nome è un di più: l'avviso parte lo stesso, con la frase generica
}

/** Lotto 261: «Lama di X: durata finita» per le armi la cui attivazione scade passando dal Round `da` al Round `a`. */
function lamaScaduta(sessione, da, a) {
  const uids = armiScadute(sessione, da, a);
  if (!uids.length) return [];
  const armi = armiDellaScheda();
  return uids.map((uid) => `lama di ${armi.find((x) => x.uid === uid)?.nome ?? 'un’arma'} (durata finita: i bonus non contano più)`);
}

/** Indicatore in testa alla scheda: si aggiorna sul posto, senza ridisegnare. */
function mostraCollegamento(nuovo) {
  if (stato.collegamento.stato === nuovo) return;
  stato.collegamento.stato = nuovo;
  const el = document.querySelector('.indicatore-collegamento');
  if (!el) return;
  const i = indicatoreCollegamento(true, nuovo === 'collegato');
  el.className = `indicatore-collegamento ${i.stato}`;
  el.textContent = i.testo;
  el.title = i.titolo;
}

/** Un giro di controllo: il file del personaggio è cambiato sul server? E il Round dello scontro? */
async function controllaScheda() {
  if (!inScheda() || stato.collegamento.scrivendo) return;
  const id = stato.id;
  const lista = await elencoCartella();
  mostraCollegamento(lista ? 'collegato' : 'non_collegato');
  if (!lista || id !== stato.id || !inScheda() || stato.collegamento.scrivendo) return;
  const voce = archivio.carica(id);
  const { azione } = controllaRemoto(voce, lista, !!stato.collegamento.conflitto, improntaLocale(id));
  if (azione === 'ricarica') await ricaricaDaCartella();
  else if (azione === 'conflitto') await apriConflitto();
  // verifica del 06/10/2026: una modifica fatta col server irraggiungibile (o con un altro PG aperto) e non ancora
  // nella cartella si scrive appena il server risponde, senza aspettare la pagina iniziale
  else if (!stato.collegamento.conflitto && !attesaCartella.has(id) && !ritentativo.timer && haNome(voce.scelte)
    && (!voce.cartella || voce.cartella.impronta !== improntaLocale(id))) programmaCartella(id);
  aggiornaIndicatoreSalvataggio();
  await aggiornaRoundScontro();
  await aggiornaMomento();
}

/**
 * Lotto 175 (A.233): scena e capitolo li cambia il Direttore dalla plancia; la scheda aperta (anche sul tablet) li
 * rilegge a ogni giro e, se sono cambiati, ridisegna: gli usi «per scena» o «per capitolo» tornano disponibili da soli.
 */
async function aggiornaMomento() {
  const m = await leggiMomento();
  if (!m || !inScheda()) return;
  const prima = stato.momento;
  stato.momento = { scena: m.scena, capitolo: m.capitolo };
  if (prima && (prima.scena !== m.scena || prima.capitolo !== m.capitolo)) renderScheda({ mantieniScorrimento: true });
}

// Round collegato fra scheda e tavolo (richiesta di Marcello del 03/10, src/round-scontro.js): con il server e il PG
// in uno scontro aperto il Round è quello dello scontro, che fa avanzare solo la plancia. La scheda mostra la sua
// sessione vista a quel Round (Tecniche finite, limite di una per Round) senza scriverla: la scrive solo quando il
// giocatore fa qualcosa. Fuori da uno scontro, o senza server, il contatore è quello della scheda, come prima.
// stato.scontroPg: { id, nome, round, durate } | null; stato.roundFinale: { id, round } dopo la fine dello scontro.

// 08/10: avvisi del master alla scheda del PG aperta sul tablet («Chiedi di muovere», «Tocca a te»): un flusso di
// eventi (server.mjs → /api/tablet/eventi) finché il PG è in uno scontro aperto e la scheda è aperta
// N1: il flusso resta aperto anche fuori da uno scontro, perché la Galleria arrivi comunque (punto 5)
let flussoAvvisi = null; // { pg, es }
let allarmeScheda = null;
let galleriaScheda = null;
function flussoAvvisiScheda(chiave) {
  const vuole = chiave && inScheda() ? chiave : null;
  if (flussoAvvisi?.pg === vuole) return;
  flussoAvvisi?.es.close();
  flussoAvvisi = null;
  galleriaScheda?.chiudi();
  galleriaScheda = null;
  if (!vuole || typeof EventSource !== 'function') return;
  const es = new EventSource(`api/tablet/eventi?pg=${encodeURIComponent(vuole)}`);
  galleriaScheda = collegaGalleria(es);
  es.addEventListener('avviso', (e) => {
    let a;
    try { a = JSON.parse(e.data); } catch { return; }
    allarmeScheda ??= creaAllarme(stato.dati);
    const id = stato.id;
    const scontro = a.scontro ?? stato.scontroPg?.id ?? null;
    allarmeScheda.mostra({ testo: a.testo, tipo: a.tipo, azioni: scontro ? [{ testo: '🗺 Muovi il PG sulla mappa', primario: true, fai: () => vai(urlMuovi(vuole, scontro, id)) }] : [] });
  });
  flussoAvvisi = { pg: vuole, es };
}
window.addEventListener('hashchange', () => { if (!inScheda()) { flussoAvvisiScheda(null); allarmeScheda?.chiudi(); } });

/** Chiave del personaggio aperto nella cartella del server (src/cartella.js), o null se non c'è. */
function chiaveCartellaAperta() {
  const f = archivio.carica(stato.id)?.cartella?.file;
  return f ? chiaveDaFile(f) : null;
}

/** Sessione della scheda vista al Round dello scontro (o al Round finale, finché il file non lo riporta). */
function sessioneVista() {
  const s = stato.sessione;
  if (stato.scontroPg) return alRound(s, stato.scontroPg.round);
  if (stato.roundFinale?.id === stato.id) return alRound(s, stato.roundFinale.round);
  return s;
}

let ultimoScontroLetto = null; // { id, revisione, scontro }
/** Legge lo scontro aperto (solo con il server) e confronta il Round con quello visto prima: avvisi e ridisegno. */
async function aggiornaRoundScontro() {
  if (!stato.cartella || !stato.id || !stato.sessione) return;
  const chiave = chiaveCartellaAperta();
  let coll = null;
  try {
    const aperto = chiave ? await leggiScontroAperto() : null;
    if (aperto) {
      if (ultimoScontroLetto?.id !== aperto.id || ultimoScontroLetto?.revisione !== aperto.revisione) {
        ultimoScontroLetto = { ...aperto, scontro: await leggiScontro(aperto.id) };
      }
      coll = collegamentoScontro(ultimoScontroLetto.scontro, chiave, (p) => difeseNemico(p, stato.dati).valore);
    }
  } catch {
    return; // server spento: resta quello che c'era, l'indicatore del collegamento lo dice
  }
  const prima = stato.scontroPg;
  stato.scontroPg = coll;
  flussoAvvisiScheda(chiave);
  const dati = stato.dati;
  if (!prima && coll) {
    stato.roundFinale = null;
    avviso(`Sei nello scontro «${coll.nome}»: il Round lo fa avanzare il master dalla plancia (Round ${coll.round}).`, { tipo: 'info', chiave: 'round-scontro' });
  } else if (prima && coll && prima.id !== coll.id) {
    // lotto 175: uno scontro chiuso e il successivo aperto fra due letture (meno di 3 secondi) è uno scontro nuovo: si
    // ridisegna, così gli usi «per combattimento» tornano disponibili subito (prima restavano consumati, con lo stesso Round)
    stato.roundFinale = null;
    avviso(`Sei nello scontro «${coll.nome}»: il Round lo fa avanzare il master dalla plancia (Round ${coll.round}).`, { tipo: 'info', chiave: 'round-scontro' });
  } else if (prima && coll && coll.round !== prima.round) {
    const scadute = [...tecnicheScadute(alRound(stato.sessione, prima.round), prima.round, coll.round, dati), ...statiScaduti(prima, coll), ...lamaScaduta(stato.sessione, prima.round, coll.round)];
    avviso([`Round ${coll.round} (dallo scontro).`, scadute.length ? `Scadut${scadute.length === 1 ? 'a' : 'e'}: ${scadute.join(', ')}.` : null].filter(Boolean), { tipo: scadute.length ? 'ok' : 'info', chiave: 'round-scontro' });
  } else if (prima && !coll) {
    stato.roundFinale = { id: stato.id, round: prima.round };
    const ancora = durateCarta(alRound(stato.sessione, prima.round), null, dati);
    avviso([`Lo scontro «${prima.nome}» è finito: il contatore dei Round torna alla scheda (Round ${prima.round}).`,
      ancora.length ? `Durate ancora attive, con i Round che restano: ${ancora.map(testoDurata).join(', ')}.` : null].filter(Boolean), { tipo: 'info', durata: 9000, chiave: 'round-scontro' });
  } else if (!(prima && coll && JSON.stringify([prima.durate, prima.effetti, prima.diTurno, prima.turnoDi]) !== JSON.stringify([coll.durate, coll.effetti, coll.diTurno, coll.turnoDi]))) return;
  ridisegnaSchedaQuandoLibera();
}

/**
 * Ridisegno della scheda dopo un aggiornamento periodico: se il giocatore sta usando un controllo (tendina, campo,
 * pannello «Attiva» o «Lancia!» aperto) si rinvia, come nella plancia (src/ui/ridisegno.js).
 */
function ridisegnaSchedaQuandoLibera() {
  if (!inScheda()) return;
  const occupato = controlloInUso(radice, document.activeElement) || !!stato.ui?.tecnica || !!document.querySelector('.attacco-sfondo');
  if (!occupato) { renderScheda({ mantieniScorrimento: true }); return; }
  if (stato.ridisegnoRinviato) return;
  stato.ridisegnoRinviato = true;
  const riprova = () => {
    if (!stato.ridisegnoRinviato) return;
    if (controlloInUso(radice, document.activeElement) || !!stato.ui?.tecnica || !!document.querySelector('.attacco-sfondo')) { setTimeout(riprova, 1000); return; }
    stato.ridisegnoRinviato = false;
    if (inScheda()) renderScheda({ mantieniScorrimento: true });
  };
  setTimeout(riprova, 1000);
}

/** Impronta del testo che l'export (e la cartella) darebbe oggi al personaggio. */
function improntaLocale(id) {
  const p = archivio.carica(id);
  if (!p) return null;
  return impronta(fileEsportazione(normalizza(p.scelte, stato.dati).scelte, p.livelli ?? [], p.sessione ?? null, normalizzaCalendario(p.calendario, stato.dati), p.pg ?? null).testo);
}

/** «Modifica master»: nel file del server ci sono correzioni o bonus del master diversi da quelli di questa scheda? */
function masterIntervenuto(id, testoRemoto) {
  const p = archivio.carica(id);
  if (!p) return false;
  try {
    const locale = fileEsportazione(normalizza(p.scelte, stato.dati).scelte, p.livelli ?? [], p.sessione ?? null, normalizzaCalendario(p.calendario, stato.dati), p.pg ?? null).testo;
    return masterDiverso(JSON.parse(testoRemoto), JSON.parse(locale));
  } catch { return false; }
}

/** Indicatore «Salvato sul PC del master alle hh:mm» della scheda aperta, o null senza server. */
function indicatoreSalvataggio(id) {
  const p = id ? archivio.carica(id) : null;
  if (!p) return null;
  return statoSalvataggioMaster({ server: !!stato.cartella, haNome: haNome(p.scelte), cartella: p.cartella ?? null, improntaLocale: improntaLocale(id) }, stato.dati);
}
/** Aggiorna l'indicatore sul posto, senza ridisegnare la scheda. */
function aggiornaIndicatoreSalvataggio() {
  const el = document.querySelector('.indicatore-salvataggio');
  const i = indicatoreSalvataggio(stato.id);
  if (!el || !i) return;
  el.className = `indicatore-salvataggio ${i.stato}`;
  el.textContent = i.breve ?? i.testo;
  el.setAttribute('aria-label', i.testo);
  el.title = titoloSalvataggio(i);
}

/** Registra la sincronizzazione con il file `file` alla revisione `mtime`, con l'impronta del contenuto attuale. */
function segnaSincronizzato(id, file, mtime) {
  archivio.segnaCartella(id, { file, mtime, salvato: archivio.carica(id).aggiornato, impronta: improntaLocale(id) });
}

/** Ultima versione del file del personaggio aperto: { file, mtime, testo, sessione } o null. */
async function versioneRemota() {
  const voce = archivio.carica(stato.id);
  const lista = await elencoCartella();
  const { remoto } = controllaRemoto(voce, lista ?? []);
  if (!remoto) return null;
  const { testo, mtime } = await leggiCartellaConRevisione(remoto.file);
  const p = deserializzaPersonaggio(testo);
  const { scelte } = normalizza(p.creazione, stato.dati);
  // chi ha scritto questa versione (src/storico-personaggi.js → conMetadati): per il messaggio leggibile del
  // conflitto, «"Aiko" è stata modificata da … … fa» (parte E, 21/10/2026)
  const o = JSON.parse(testo);
  return {
    file: remoto.file, mtime: Number(mtime), testo, nome: String(scelte.nome ?? '').trim() || 'Senza nome',
    sessione: sessioneAllineata(scelte, p.livelli ?? [], p.sessione),
    chi: typeof o?.aggiornato_da === 'string' ? o.aggiornato_da : null, quando: typeof o?.aggiornato_il === 'string' ? o.aggiornato_il : null,
  };
}

/**
 * Carica nella scheda la versione del file (il master l'ha cambiata): la voce del browser prende il
 * testo del file, la scheda resta sulla stessa tab e allo stesso punto.
 */
async function ricaricaDaCartella(v = null) {
  const id = stato.id;
  try {
    v ??= await versioneRemota();
  } catch {
    return false;
  }
  if (!v || id !== stato.id) return false;
  const prima = stato.sessione;
  const inAttesa = stato.cartella && !stato.master ? leggiCoda(chiaveCoda(archivio.carica(id), id)).length : 0;
  clearTimeout(attesaCartella.get(id));
  attesaCartella.delete(id);
  const voce = archivio.carica(id);
  salvaDaTesto(v.testo, id, voce?.passo ?? PASSO_SCHEDA);
  const ora = archivio.carica(id);
  segnaSincronizzato(id, v.file, v.mtime);
  stato.scelte = normalizza(ora.scelte, stato.dati).scelte;
  stato.livelli = ora.livelli ?? [];
  stato.sessione = ora.sessione;
  stato.calendario = normalizzaCalendario(ora.calendario, stato.dati);
  // quello che arriva dal server è la nuova base nota per le differenze offline (parte B): non solo dopo una
  // scrittura riuscita, anche dopo un ricaricamento come questo
  if (stato.cartella && !stato.master) fissaBase(chiaveCoda(ora, id), stato.scelte, stato.sessione, stato.calendario);
  // «Annulla» riporterebbe i valori di prima del master
  stato.precedenteTavolo = null;
  stato.annullaBase = fotoStatoApp();
  // modalità master: ciò che arriva dalla cartella non è una modifica del master da registrare
  stato.masterVisto = null;
  stato.collegamento.conflitto = null;
  const diff = differenzeSessione(prima, stato.sessione, nomeStato);
  // 25/10: chi ha scritto, su quale pagina, e se il giocatore ha modifiche offline in attesa (src/aggiornamento-scheda.js)
  stato.messaggioScheda = testoAggiornamento({ chi: v.chi, perMaster: !!stato.master, differenze: diff, inCoda: inAttesa }, stato.dati);
  if (inScheda()) renderScheda({ mantieniScorrimento: true });
  return true;
}

/** Il file è cambiato mentre la scheda aveva modifiche da scrivere: avviso con «Aggiorna» e «Tieni la mia». */
async function apriConflitto() {
  const id = stato.id;
  // nessuna modifica vera (il contenuto è quello già sincronizzato): si ricarica e basta
  const voce = archivio.carica(id);
  const righeInCoda = stato.cartella && !stato.master ? leggiCoda(chiaveCoda(voce, id)) : [];
  if (!stato.collegamento.conflitto && !righeInCoda.length && voce?.cartella?.impronta && voce.cartella.impronta === improntaLocale(id)) return ricaricaDaCartella();
  let v;
  try {
    v = await versioneRemota();
  } catch {
    return;
  }
  if (!v || id !== stato.id) return;
  // «Modifica master» (12/10): se nel file ci sono modifiche del master che questa scheda non ha, non si sceglie: la
  // scheda prende la versione del master (un tablet con dati vecchi non la sovrascrive)
  if (!righeInCoda.length && masterIntervenuto(id, v.testo)) {
    if (await ricaricaDaCartella(v)) { stato.messaggioScheda = { tipo: 'attenzione', testo: 'Il master ha modificato la tua scheda mentre la stavi cambiando: è stata aggiornata con la sua versione. Controlla i valori e rifai l’ultima modifica, se serve.' }; if (inScheda()) renderScheda({ mantieniScorrimento: true }); }
    return;
  }
  clearTimeout(attesaCartella.get(id));
  attesaCartella.delete(id);
  const c = stato.collegamento.conflitto;
  if (c && c.file === v.file && c.mtime === v.mtime) return;
  // tablet con modifiche offline in attesa: niente «Tieni la mia» (niente si applica prima del Direttore)
  stato.collegamento.conflitto = righeInCoda.length ? { ...v, inCoda: righeInCoda.length } : v;
  if (inScheda()) renderScheda({ mantieniScorrimento: true });
}

/**
 * Riga nel registro dello scontro aperto (se c'è). 12/10 (punto 2): la aggiunge il server
 * (POST /api/scontri/<id>/riga), senza riscrivere il file: così funziona anche dal tablet, a cui lo scontro arriva
 * senza i dati dei nemici, e non si può perdere nulla di quello che il master ha scritto nel frattempo.
 */
async function rigaRegistro(testo) {
  try {
    const aperto = await leggiScontroAperto();
    if (!aperto) return;
    await rigaScontro(aperto.id, testo);
  } catch {
    // il registro è un promemoria: senza scontro leggibile la scelta vale comunque
  }
}

/** Scelte dell'avviso. «Aggiorna»: la versione del master. «Tieni la mia»: la scheda riscrive il file. */
async function sceltaConflitto(scelta) {
  const c = stato.collegamento.conflitto;
  if (!c) return;
  const nome = stato.scelte.nome.trim() || 'Personaggio';
  if (scelta === 'vedi' || scelta === 'scarta') {
    const chiave = chiaveCoda(archivio.carica(stato.id), stato.id);
    const righe = leggiCoda(chiave);
    const testo = conflittoConCoda({ conflitto: c, righe }, stato.dati).scartate;
    if (scelta === 'scarta') { ritiraTutte(chiave); sollecitaInvio(); }
    if (await ricaricaDaCartella()) {
      if (scelta === 'scarta') stato.messaggioScheda = { tipo: 'ok', testo };
      if (inScheda()) renderScheda({ mantieniScorrimento: true });
    }
    return;
  }
  if (scelta === 'aggiorna') {
    const diff = differenzeSessione(stato.sessione, c.sessione, nomeStato);
    // la versione più recente del file, se nel frattempo è cambiata ancora
    if (await ricaricaDaCartella()) rigaRegistro(testoScelta(nome, 'aggiorna', diff));
    return;
  }
  const diff = differenzeSessione(c.sessione, stato.sessione, nomeStato);
  stato.collegamento.conflitto = null;
  // con la revisione vista nell'avviso: se il master ha scritto ancora, l'avviso torna con i suoi valori nuovi
  const r = await scriviInCartella(stato.id, { revisione: true, mtime: String(c.mtime) });
  if (r) {
    stato.messaggioScheda = { tipo: 'ok', testo: 'Hai tenuto la tua versione: è stata salvata nella cartella al posto di quella del master.' };
    rigaRegistro(testoScelta(nome, 'tieni', diff));
  }
  if (inScheda()) renderScheda({ mantieniScorrimento: true });
}

/** Sessione allineata ai massimi attuali (inizializzata se manca), o null se la scheda non si calcola. */
function sessioneAllineata(creazione, livelli, sessione) {
  const scheda = calcolaScheda({ creazione, livelli }, stato.dati);
  if (!scheda.caratteristiche) return sessione ?? null;
  return allineaSessione(sessione, massimiSessione(scheda, creazione, stato.dati));
}

/**
 * Personaggio dal testo di un export (file importato o file della cartella), salvato nel browser con
 * `id` (nuovo se manca). @returns {{ id, scelte, avvisi }}
 */
function salvaDaTesto(testo, id = archivio.nuovoId(), passo = null) {
  const { creazione, livelli, sessione: sessioneFile, calendario: calendarioFile, pg } = deserializzaPersonaggio(testo);
  const { scelte, avvisi } = normalizza(creazione, stato.dati);
  const errLivelli = livelli.length ? calcolaScheda({ creazione: scelte, livelli }, stato.dati).errori.filter((e) => e.campo.startsWith('livelli')) : [];
  if (errLivelli.length) avvisi.push(`Livelli con errori rispetto ai dati attuali: ${errLivelli[0].problema}`);
  // punti liberi in eccesso con le regole correnti (7 per Grado dal 04/10/2026, A.90): si segnalano all'import
  const eccesso = calcolaScheda({ creazione: scelte, livelli }, stato.dati).avvisoPunti;
  if (eccesso) avvisi.push(`${eccesso.testo} (${eccesso.eventi.map((e) => e.testo).join('; ')}).`);
  const sessione = sessioneAllineata(scelte, livelli, sessioneFile);
  const calendario = normalizzaCalendario(calendarioFile, stato.dati);
  if (!archivio.salva({ id, scelte, livelli, sessione, calendario, pg, passo: passo ?? (livelli.length || calcolaScheda(scelte, stato.dati).completa ? PASSO_SCHEDA : 0) })) {
    throw new Error(archivio.erroreSalvataggio() === 'quota' ? 'spazio del browser esaurito: esporta e rimuovi personaggi vecchi, poi riprova.' : 'il browser non permette di salvare (navigazione privata o permessi).');
  }
  return { id, scelte, avvisi };
}

/**
 * Sincronizza browser e cartella (src/cartella.js → confronta). «Il server vince sempre» (21/10/2026, «le
 * code dell'originale», parte A): la cartella sul PC del Direttore è l'originale, il browser è una cache —
 * se la cartella è cambiata si ricarica da lì, anche scartando una modifica del browser non ancora scritta
 * (con un avviso che lo dice). Il browser scrive solo quando la cartella non è cambiata: è il salvataggio
 * normale, non un conflitto.
 * @returns elenco unito per la pagina iniziale, con gli avvisi
 */
async function sincronizzaCartella() {
  const remoti = await elencoCartella();
  if (!remoti) return { righe: elencoUnito(archivio.elenco(), null), avvisi: ['Cartella personaggi/ non leggibile: elenco del solo browser.'] };
  const avvisi = [];
  for (const r of elencoUnito(archivio.elenco(), remoti).filter((x) => x.origine === 'entrambi')) {
    const { azione, conflitto } = confronta(r.voce, r.remoto);
    const nome = r.voce.scelte?.nome?.trim() || 'Senza nome';
    if (azione === 'leggi') {
      try {
        const testo = await leggiCartella(r.remoto.file);
        salvaDaTesto(testo, r.voce.id, r.voce.passo);
        segnaSincronizzato(r.voce.id, r.remoto.file, r.remoto.mtime);
        avvisi.push(conflitto
          ? `«${nome}»: la cartella (${r.remoto.file}) è cambiata altrove; la modifica non ancora salvata di questo browser è stata scartata e sostituita con quella della cartella.`
          : `«${nome}»: caricata dalla cartella (${r.remoto.file}).`);
      } catch (e) {
        avvisi.push(`«${nome}»: file ${r.remoto.file} non leggibile (${e.message}); resta la copia del browser.`);
      }
    } else if (azione === 'scrivi') {
      await scriviInCartella(r.voce.id);
    }
  }
  // personaggi del browser mai salvati nella cartella (creati prima del server): ci vanno ora; chi è già
  // stato sincronizzato e non ha più il file è stato tolto a mano dalla cartella, e non si ricrea
  // (l'abbinamento ai file è per identificativo: un PG nuovo non prende mai il file di un altro con un nome simile)
  for (const r of elencoUnito(archivio.elenco(), remoti).filter((x) => x.origine === 'browser' && !x.voce.cartella)) await scriviInCartella(r.voce.id);
  return { righe: elencoUnito(archivio.elenco(), await elencoCartella()), avvisi };
}

async function importa(file) {
  try {
    const { id, scelte, avvisi } = salvaDaTesto(await file.text());
    if (stato.cartella) await scriviInCartella(id);
    stato.messaggioHome = {
      tipo: avvisi.length ? 'attenzione' : 'ok',
      testo: `Importato «${scelte.nome || file.name}».`,
      dettagli: avvisi,
    };
  } catch (e) {
    stato.messaggioHome = { tipo: 'errore', testo: `Import non riuscito: ${e.message}` };
  }
  renderHome();
}


// ---------------------------------------------------------------------------
// Home

/**
 * Pagina iniziale. Con il server della cartella (server.mjs) prima si mostra il browser, poi si
 * sincronizza con personaggi/ e si ridisegna con l'elenco unito (`unito`: { righe, avvisi }).
 */
function renderHome(unito = null) {
  nascondiTooltip();
  document.title = 'Mutant — Creazione personaggio';
  const righe = unito?.righe ?? elencoUnito(archivio.elenco(), null);
  // i punti da chiarire delle regole del personaggio: il Bestiario proposto (solo Tavolo del Master) ha i suoi
  const todo = trovaTodo(Object.fromEntries(Object.entries(stato.dati).filter(([k]) => !FILE_SOLO_TAVOLO.includes(k))));
  const msg = stato.messaggioHome ?? (unito?.avvisi.length ? { tipo: 'attenzione', testo: 'Cartella personaggi/', dettagli: unito.avvisi } : null);
  stato.messaggioHome = null;
  if (stato.cartella && !unito) {
    sincronizzaCartella().then((u) => { if (['', '#', '#/'].includes(location.hash)) renderHome(u); });
  }

  const inputFile = h('input', { type: 'file', accept: '.json,application/json', class: 'nascosto',
    onchange: (e) => e.target.files[0] && importa(e.target.files[0]) });

  svuota(radice, h('section', { class: 'home' },
    h('h1', {}, 'I tuoi personaggi'),
    msg ? h('div', { class: `riquadro ${msg.tipo}`, role: 'status' }, h('p', {}, msg.testo),
      msg.dettagli?.length ? h('ul', {}, msg.dettagli.map((d) => h('li', {}, d))) : null) : null,
    h('div', { class: 'riga-azioni' },
      h('button', { type: 'button', class: 'btn primario', onclick: nuovoPersonaggio }, 'Nuovo personaggio'),
      h('button', { type: 'button', class: 'btn', onclick: () => inputFile.click() }, 'Importa file JSON'),
      // Tavolo del Master: solo con il server della cartella (server.mjs)
      stato.cartella ? h('button', { type: 'button', class: 'btn btn-tavolo-direttore', onclick: () => vai('#/tavolo') },
        iconaPagina('combattimento', '96', { classe: 'icona-pulsante', lato: 24 }), 'Tavolo del Master') : null,
      inputFile),
    righe.length
      ? h('ul', { class: 'elenco-personaggi' }, righe.map((r) => (r.voce ? rigaPersonaggio(r.voce, r.origine, r.remoto) : rigaCartella(r.remoto))))
      : h('p', { class: 'vuoto' }, stato.cartella ? 'Nessun personaggio nel browser né nella cartella personaggi/.' : 'Nessun personaggio salvato in questo browser.'),
    h('p', { class: 'nota' }, stato.cartella
      ? 'I personaggi si salvano in questo browser e nella cartella personaggi/ del progetto (server di Mutant): i file sono gli stessi di «SALVA PG». Se le due copie differiscono vince la più recente, con un avviso.'
      : 'I personaggi si salvano automaticamente in questo browser. Per spostarli su un altro dispositivo o passarli al master, usa «SALVA PG (Esporta JSON)» e Importa.'),
    h('section', { class: 'info-dati' },
      h('h2', {}, 'Dati delle regole'),
      h('p', {}, stato.versioni),
      // Lotto 206: il catalogo è a due edizioni, e la riga qui sopra tiene la più **bassa** per ogni manuale
      // (`versioniCompatte` sceglie una versione sola). Dire «Armamenti 0.86» manderebbe fuori strada chi cerca
      // un valore di un'armatura; dire solo 0.74 manderebbe fuori strada chi cerca un valore di un'arma. Si
      // dicono entrambe, e questa riga sparisce da sé quando il catalogo è tutto alla stessa edizione.
      rigaCatalogoArmi(stato.dati),
      rigaSchedeIncantesimi(stato.dati),
      rigaEquipaggiamento(stato.dati),
      stato.avvisiDati.length ? h('details', {}, h('summary', {}, `${stato.avvisiDati.length} avvisi sui dati (non bloccanti)`),
        h('ul', {}, stato.avvisiDati.map((a) => h('li', {}, h('code', {}, `${a.file} › ${a.chiave}`), ': ', a.problema)))) : null,
      todo.length ? h('details', {}, h('summary', {}, `${todo.length} valori o domande marcati TODO(Davide) nei dati`),
        h('ul', {}, todo.map((t) => h('li', {}, h('code', {}, t.percorso), ' — ', t.testo)))) : null)));
}

// origine di un personaggio nella pagina iniziale, con il server della cartella
const ORIGINI = { browser: 'solo browser', entrambi: 'cartella e browser', cartella: 'solo cartella' };
// suggerimenti al passaggio del mouse: che cosa vuol dire l'etichetta e che cosa si può fare
const SPIEGA_ORIGINI = {
  browser: 'Solo browser: il personaggio è salvato in questo browser ma non nella cartella personaggi/ del server. Aprilo e salvalo per metterne una copia nella cartella.',
  entrambi: 'Cartella e browser: il file è in personaggi/ ed è aperto anche in questo browser. Le modifiche fatte qui si salvano anche nella cartella.',
  cartella: 'Solo cartella: il file è in personaggi/ ma non è mai stato aperto in questo browser. Aprilo per lavorarci.',
};

/**
 * «Modifica master» nell'elenco dei personaggi (20/10/2026): prima il Direttore doveva passare dalle mini-schede di uno
 * scontro per correggere un PG. Compare solo sul PC del server (contesto master) e solo con la cartella: apre la scheda
 * in modalità master, dove ogni valore si corregge con ✎ e ogni modifica resta nel registro.
 * `remoto`: la voce della cartella del personaggio, o null se è solo nel browser (non si può aprire in modalità master).
 */
function pulsanteModificaMaster(remoto) {
  if (!stato.cartella || !stato.master || !remoto) return null;
  return h('button', {
    type: 'button', class: 'btn btn-modifica-master',
    title: 'Apre la scheda in modalità master: ogni valore si può correggere, e ogni modifica resta nel registro del personaggio',
    onclick: () => apriDaCartella(remoto, { master: true }),
  }, 'Modifica master');
}

function rigaPersonaggio(p, origine = 'browser', remoto = null) {
  const s = p.scelte ?? {};
  const livelli = Array.isArray(p.livelli) ? p.livelli : [];
  const data = p.aggiornato ? new Date(p.aggiornato).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' }) : '';
  return h('li', { class: 'carta personaggio' },
    h('div', {},
      h('h2', {}, s.nome?.trim() || 'Senza nome', stato.cartella ? h('span', { class: 'etichetta origine-personaggio', title: SPIEGA_ORIGINI[origine] }, ORIGINI[origine]) : null),
      h('p', {}, h('strong', {}, `Livello ${1 + livelli.length}`), ' · ', [s.corporazione, s.addestramento, s.classe].filter(Boolean).join(' · ') || 'Appena iniziato'),
      h('p', { class: 'nota' }, `Modificato ${data}`, p.cartella?.file ? ` · cartella: ${p.cartella.file}` : '')),
    h('div', { class: 'riga-azioni' },
      h('button', { type: 'button', class: 'btn primario', onclick: () => vai(p.passo === PASSO_SCHEDA ? `#/p/${p.id}` : `#/p/${p.id}/${p.passo ?? 0}`) }, 'Apri'),
      pulsanteModificaMaster(remoto),
      h('button', { type: 'button', class: 'btn', onclick: () => esporta(normalizza(s, stato.dati).scelte, livelli, p.sessione ?? null, normalizzaCalendario(p.calendario, stato.dati), assicuraPg(p.id)) }, 'SALVA PG (Esporta JSON)'),
      h('button', { type: 'button', class: 'btn pericolo', onclick: () => {
        if (confirm(`Eliminare «${s.nome?.trim() || 'Senza nome'}» da questo browser? L’operazione non si annulla (esporta prima il file se vuoi conservarlo).`)) {
          archivio.elimina(p.id);
          renderHome();
        }
      } }, 'Elimina')));
}

/**
 * Apre nell'app un personaggio della cartella (pagina iniziale, Tavolo del Master): prima si
 * sincronizzano browser e cartella (vince il più recente), poi si apre la copia del browser; se il
 * personaggio è solo nella cartella lo si porta nel browser.
 */
async function apriDaCartella(r, { dalTavolo = false, dallaMappa = null, master = false } = {}) {
  try {
    await sincronizzaCartella();
    const locale = elencoUnito(archivio.elenco(), [r]).find((x) => x.origine === 'entrambi')?.voce ?? null;
    let id = locale?.id ?? null;
    if (!id) {
      const testo = await leggiCartella(r.file);
      const nuovo = salvaDaTesto(testo);
      id = nuovo.id;
      segnaSincronizzato(id, r.file, r.mtime);
      if (nuovo.avvisi.length) stato.messaggioScheda = { tipo: 'attenzione', testo: nuovo.avvisi.join(' ') };
    }
    const p = archivio.carica(id);
    // aperta dalla plancia: la scheda mostra «← Torna al tavolo» (anche dopo F5)
    if (dalTavolo) segnaDalTavolo(sessionStorage, id, window.scrollY);
    // «Modifica master» dal Tavolo: la scheda si apre in modalità master; «Apri» la apre come sempre
    if (master && stato.master) segnaModalitaMaster(sessionStorage, id); else esciModalitaMaster(sessionStorage);
    // aperta dalla mappa di battaglia: «Torna alla mappa» riporta alla scena, allo zoom e alla posizione di prima
    if (dallaMappa) segnaDallaMappa(sessionStorage, { scena: dallaMappa.scena, id, vista: dallaMappa.vista });
    vai(p.passo === PASSO_SCHEDA ? `#/p/${id}` : `#/p/${id}/${p.passo ?? 0}`);
  } catch (e) {
    stato.messaggioHome = { tipo: 'errore', testo: `Apertura di ${r.file} non riuscita: ${e.message}` };
    vai('#/');
  }
}

/** Personaggio presente solo nella cartella (creato su un altro PC o copiato a mano): «Apri» lo porta nel browser. */
function rigaCartella(r) {
  const data = new Date(r.mtime).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' });
  const apri = () => apriDaCartella(r);
  // file provvisorio di un PG senza nome (versioni precedenti): «senza nome», con che cosa fare
  const provvisorio = fileProvvisorio(r.file);
  return h('li', { class: 'carta personaggio' },
    h('div', {},
      h('h2', {}, provvisorio ? 'Senza nome' : r.nome.replace(/-/g, ' '), provvisorio
        ? h('span', { class: 'etichetta origine-personaggio', title: 'File provvisorio di un personaggio salvato prima di avere un nome (versioni precedenti): aprilo e dagli un nome, e il file prende il nome giusto; se non serve, toglilo dalla cartella personaggi/.' }, 'senza nome')
        : h('span', { class: 'etichetta origine-personaggio', title: SPIEGA_ORIGINI.cartella }, ORIGINI.cartella)),
      h('p', {}, h('strong', {}, `Livello ${r.livello}`), ' · ', r.file),
      h('p', { class: 'nota' }, `Modificato ${data}`)),
    h('div', { class: 'riga-azioni' },
      h('button', { type: 'button', class: 'btn primario', onclick: apri }, 'Apri'),
      pulsanteModificaMaster(r)));
}

function nuovoPersonaggio() {
  const id = archivio.nuovoId();
  // l'identificativo nasce con il personaggio (src/character.js → nuovoPg): non dipende dal nome
  // Talenti v1.0 (lotto 2, 25/10/2026): un personaggio nuovo nasce con le tre categorie (Specializzazione al 1° livello)
  // lotto 192: un personaggio creato da zero nasce col profilo delle Abilità 4/7/9/4 (regimeAbilita: 2) e con i
  // Talenti nuovi: sono le regole correnti, e per lui non c'è niente da migrare.
  if (!archivio.salva({ id, scelte: { ...nuoveScelte(), regimeTalenti: 2, regimeAbilita: 2 }, passo: 0, pg: nuovoPg() })) {
    stato.messaggioHome = { tipo: 'attenzione', testo: 'Il browser non permette di salvare: il personaggio andrà perso chiudendo la pagina. Usa Esporta per conservarlo.' };
  }
  stato.id = null;
  vai(`#/p/${id}/0`);
}

// ---------------------------------------------------------------------------
// Wizard

function contesto() {
  const { dati, scelte } = stato;
  const scheda = calcolaScheda(scelte, dati);
  const schedaPersonaggio = calcolaScheda(personaggio(), dati);
  const ctx = {
    dati,
    scelte,
    scheda,
    schedaPersonaggio,
    livelli: stato.livelli,
    // N2: eccessi e riassegnazioni in sospeso avvisano («Procedi comunque»); creazione incompleta ed errori dei livelli fermano
    // lotto 241: punti, Talenti da scegliere ed errori dei livelli avvisano («Procedi comunque»); fermano creazione incompleta e PX
    // lotto 246: la creazione incompleta è un avviso, non più un pulsante spento (il 23/11 un nostro difetto di conto
    // l'ha spento a tutti e sette insieme). Resta spento solo per i PX e l'Atto (A.187), che decide il Direttore.
    avvisoSalita: [scheda.completa ? null : 'La creazione non risulta completa (passi precedenti): controlla, o sali lo stesso.', permessoPx()?.avviso ?? null, avvisoPrimaDiSalire(schedaPersonaggio)].filter(Boolean).join('; ') || null,
    motivoNoSalita: permessoPx()?.motivo ?? null,
    saliDiLivello,
    stampa: () => vai(`#/p/${stato.id}/stampa`),
    annullaUltimoLivello: annullaLivello,
    ante: anteprima(scelte, dati),
    ui: stato.ui,
    versioni: stato.versioni,
    aggiorna,
    esporta: () => esporta(stato.scelte, stato.livelli, stato.sessione, stato.calendario, assicuraPg(stato.id)),
    ridisegnaRiepilogo,
    ridisegna: () => renderWizard(),
  };
  return ctx;
}

/** Applica una modifica alle scelte, invalida ciò che non torna più a valle e salva. */
function aggiorna(modifica, { ridisegna = true } = {}) {
  // Con livelli acquisiti la creazione è bloccata: cambiarla renderebbe incoerenti i livelli.
  const bloccati = Object.keys(modifica).filter((k) => !CAMPI_LIBERI_DOPO_LIVELLI.includes(k));
  if (stato.livelli.length && bloccati.length) {
    stato.avvisi = [`La creazione è bloccata perché il personaggio è ${conOrdinale('al', 1 + stato.livelli.length)} livello. Per cambiarla annulla prima i livelli dalla scheda finale.`];
    stato.precedente = null;
    return renderWizard();
  }
  const prima = stato.scelte;
  const { scelte, avvisi } = applicaModifica(prima, modifica, stato.dati);
  stato.scelte = scelte;
  // un personaggio già in gioco (con la scheda aperta almeno una volta) che cambia gli incantesimi della creazione: nello storico
  if (stato.sessione) storicoVariazione({ creazione: prima, livelli: stato.livelli }, personaggio(), 'creazione');
  if (avvisi.length) {
    stato.avvisi = avvisi;
    stato.precedente = prima;
  } else if (ridisegna) {
    stato.avvisi = [];
    stato.precedente = null;
  }
  persisti();
  if (ridisegna || avvisi.length) renderWizard();
  else ridisegnaRiepilogo();
}

function annulla() {
  stato.scelte = stato.precedente;
  stato.precedente = null;
  stato.avvisi = [];
  persisti();
  renderWizard();
}

function ridisegnaRiepilogo() {
  const vecchio = radice.querySelector('.riepilogo');
  if (vecchio) vecchio.replaceWith(renderRiepilogo(contesto()));
}

function renderWizard() {
  nascondiTooltip();
  const ctx = contesto();
  const visibili = PASSI.map((_, i) => i).filter((i) => passoVisibile(i, ctx));
  if (!visibili.includes(stato.passo)) stato.passo = visibili.find((i) => i > stato.passo) ?? visibili.at(-1);
  const passo = PASSI[stato.passo];
  const requisito = requisitoPasso(stato.passo, ctx);
  const pos = visibili.indexOf(stato.passo);
  const prec = visibili[pos - 1];
  const succ = visibili[pos + 1];
  const requisitoSucc = succ === undefined ? null : requisitoPasso(succ, ctx);
  document.title = `${stato.scelte.nome.trim() || 'Nuovo personaggio'} — ${passo.titolo} · Mutant`;

  const nav = h('nav', { class: 'passi', 'aria-label': 'Passi della creazione' },
    h('ol', {}, visibili.map((i, n) => {
      const p = PASSI[i];
      const req = requisitoPasso(i, ctx);
      const completo = !req && p.completo(ctx);
      return h('li', {}, h('button', {
        type: 'button',
        'aria-current': i === stato.passo ? 'step' : null,
        // lotto 248: un passo che dipende da una scelta non ancora fatta si apre e si legge (dentro c'è scritto che
        // cosa scegliere prima): non è un giudizio su una scelta, è un dato che manca
        class: `passo-link${i === stato.passo ? ' attuale' : ''}${completo ? ' completo' : ''}${req && i !== stato.passo ? ' con-avviso' : ''}`,
        title: req ?? (completo ? 'Completo' : 'Da completare'),
        onclick: () => vaiAlPasso(i),
      }, h('span', { class: 'num' }, completo ? '✓' : String(n)), h('span', { class: 'etichetta-passo' }, p.titolo)));
    })));

  const avvisi = stato.avvisi.length ? h('div', { class: 'riquadro attenzione avvisi', role: 'alert' },
    h('p', {}, h('strong', {}, stato.precedente ? 'La modifica ha cambiato scelte successive:' : 'Attenzione:')),
    h('ul', {}, stato.avvisi.map((a) => h('li', {}, a))),
    h('div', { class: 'riga-azioni' },
      stato.precedente ? h('button', { type: 'button', class: 'btn', onclick: annulla }, 'Annulla la modifica') : null,
      h('button', { type: 'button', class: 'btn', onclick: () => { stato.avvisi = []; stato.precedente = null; renderWizard(); } }, 'Ho capito'))) : null;

  // lotto 248: con un requisito non soddisfatto il passo si apre lo stesso: in cima la riga che dice che cosa
  // scegliere prima, e sotto quello che si riesce a disegnare (se non si riesce, solo la riga: niente si rompe).
  const corpo = requisito
    ? [h('p', { class: 'riquadro attenzione', role: 'status' }, requisito, ' Qui sotto c’è quello che si può già vedere.'),
      ...(() => { try { return passo.render(ctx) ?? []; } catch { return [h('p', { class: 'nota' }, 'Il resto del passo si disegna quando la scelta è fatta.')]; } })()]
    : passo.render(ctx);
  // la stessa barra in cima e (se il passo supera lo schermo) in fondo: src/ui/navigazione.js
  const barra = (posizione) => barraPassi({
    posizione,
    indietro: prec !== undefined ? { etichetta: '← Indietro', onclick: () => vaiAlPasso(prec) } : { etichetta: '← Personaggi', onclick: () => vai('#/') },
    avanti: succ !== undefined
      // lotto 248: «Avanti» non si spegne più per un requisito: si va al passo e lì si legge che cosa manca
      ? { etichetta: `${PASSI[succ].titolo} →`, corta: 'Avanti →', motivo: requisitoSucc, onclick: () => vaiAlPasso(succ) }
      : { etichetta: 'Torna ai personaggi', primario: false, onclick: () => vai('#/') },
  });
  const fondo = barra('fondo');

  svuota(radice, h('div', { class: 'wizard' },
    nav,
    h('div', { class: 'layout' },
      h('section', { class: 'passo', 'aria-labelledby': 'titolo-passo' },
        h('header', { class: 'passo-testa' },
          h('p', { class: 'sopratitolo' }, `Passo ${pos} di ${visibili.length - 1} · ${passo.rif}`),
          h('h1', { id: 'titolo-passo' }, passo.titolo)),
        stato.salvataggioOk ? null : h('p', { class: 'riquadro errore', role: 'alert' }, testoSalvataggioFallito()),
        stato.livelli.length && stato.passo !== PASSO_SCHEDA ? h('p', { class: 'riquadro attenzione no-stampa' },
          `Personaggio ${conOrdinale('al', 1 + stato.livelli.length)} livello: la creazione si può consultare ma non modificare (tranne nome, Background, ritratto, anagrafica ed equipaggiamento). Per cambiarla annulla i livelli dalla scheda finale.`) : null,
        barra('cima'),
        avvisi,
        corpo,
        fondo),
      renderRiepilogo(ctx))));
  barraFondoSeServe(fondo, radice);
  // Su telefono la barra dei passi scorre: tiene visibile il passo corrente.
  // (solo scorrimento orizzontale della barra: la pagina non deve saltare)
  const attuale = nav.querySelector('.attuale');
  if (attuale && nav.scrollWidth > nav.clientWidth) {
    const a = attuale.getBoundingClientRect();
    const n = nav.getBoundingClientRect();
    nav.scrollLeft += a.left + a.width / 2 - (n.left + n.width / 2);
  }
}

// ---------------------------------------------------------------------------
// Sali di livello (cap. 8): bozza in memoria, salvata solo con "Conferma"

/** Riga nello storico del personaggio aperto (src/storico.js): «procedi comunque: …». */
function registraStorico(testo) {
  stato.sessione = rigaStorico(stato.sessione, testo);
  persisti();
}

/**
 * «Sali al livello N». N2: con punti in eccesso (A.108) o riassegnazioni in sospeso (A.107) l'app avvisa e chiede;
 * con «Procedi comunque» la salita si apre lo stesso e nello storico resta la riga.
 */
/** La bozza di una salita nuova. A.297: se il primo tiro di questo livello è già registrato, riparte da lì (Classe e dadi), anche dopo aver chiuso la schermata. */
/** Lotto 267: la bozza della salita si salva nel browser a ogni cambio (un ricaricamento non la perde) e si toglie quando la salita finisce. */
function salvaBozzaSali() {
  if (stato.sali && !stato.sali.correzione) salvaBozzaSalita(globalThis.localStorage, stato.id, 2 + stato.livelli.length, stato.sali);
}
function chiudiBozzaSali() {
  if (stato.sali && !stato.sali.correzione) salvaBozzaSalita(globalThis.localStorage, stato.id, 2 + stato.livelli.length, null);
  stato.sali = null;
}

function bozzaSalita(extra = {}) {
  const liv = 2 + stato.livelli.length;
  const classe = classeBloccata(stato.scelte, liv);
  const voce = classe ? { grado: { classe }, ...tiriPerVoce(stato.scelte, liv, classe) } : {};
  // la parte che viene dal registro non è una modifica dell'utente: uscire dalla schermata non chiede conferma per quella
  return { voce, passo: 0, ui: { aperti: new Set(), filtroTalenti: null }, ...(classe ? { iniziale: JSON.stringify(voce) } : {}), ...extra };
}

/**
 * Lotto 241 (regola di Marcello, 23/11/2026): che cosa dire prima di aprire «Sali di livello». Prima il pulsante si spegneva con
 * «Correggi gli errori dei livelli» o «Scegli prima i Talenti»: la sera del 22/11 è il primo dei blocchi che hanno fermato il tavolo.
 * Ora è un avviso, con i numeri, e la salita si apre lo stesso («Procedi comunque», riga nello storico).
 * @param sp la scheda calcolata (eccessi, completamenti, errori dei livelli)
 * @returns il testo dell'avviso, o null
 */
function avvisoPrimaDiSalire(sp, { talentiDaScegliere = null } = {}) {
  const errori = sp?.errori ?? [];
  const daScegliere = talentiDaScegliere ?? restaDaScegliere(errori);
  const altri = errori.filter((e) => !eSceltaTalento(e) && !eSceltaSuccessivaVuota(e) && !eIncantesimoFuoriRegola(e));
  const parti = [];
  if (sp?.eccessi?.length) parti.push(motivoEccesso(sp.eccessi));
  if (sp?.completamenti?.length) parti.push(motivoCompletamento(sp.completamenti));
  if (daScegliere) parti.push('nel riquadro «Da scegliere» della scheda c’è ancora un Talento da scegliere: lo puoi scegliere anche dopo');
  if (altri.length) {
    const ev = (e) => (Number.isInteger(e.livello) ? (e.livello === 1 ? 'creazione' : `${e.livello}° livello`) : '');
    parti.push(`nei livelli già acquisiti ${altri.length === 1 ? 'c’è una scelta fuori dalle regole di oggi' : `ci sono ${altri.length} scelte fuori dalle regole di oggi`} (${altri.slice(0, 2).map((e) => [ev(e), e.problema].filter(Boolean).join(': ')).join('; ')}${altri.length > 2 ? '; …' : ''}): restano com’erano`);
  }
  return parti.length ? parti.join('; ') : null;
}

async function saliDiLivello() {
  const g = permessoPx();
  if (g && !g.ok) { stato.messaggioScheda = { tipo: 'attenzione', testo: g.motivo }; return renderScheda({ mantieniScorrimento: true }); }
  const sp = calcolaScheda({ creazione: stato.scelte, livelli: stato.livelli }, stato.dati);
  // lotto 246: anche la creazione incompleta passa di qui, come avviso con «Procedi comunque» e riga nello storico
  const motivo = [sp.completa === false ? 'la creazione non risulta completa' : null, avvisoPrimaDiSalire(sp)].filter(Boolean).join('; ') || null;
  await conAvviso(registraStorico, { azione: `Sali al livello ${2 + stato.livelli.length}`, motivo, fai: (forza) => {
    stato.sali = bozzaSalita(forza ? { procedi: true } : {});
    salvaBozzaSali();
    vai(`#/p/${stato.id}/sali/0`);
  } });
}

/**
 * A.107 (E&L del 05/10/2026): correzione di un livello passato. Si riapre la procedura di «Sali di livello» con le
 * scelte di allora; con «Conferma» la voce si sostituisce e i livelli successivi si ricalcolano in ordine: i punti
 * liberi che non aumentano più il VA si riassegnano poi con «Assegna» nello stesso evento.
 */
function correggiLivello(livello) {
  const voce = structuredClone(stato.livelli[livello - 2] ?? {});
  delete voce.livello;
  stato.sali = { voce, passo: 0, ui: { aperti: new Set(), filtroTalenti: null }, correzione: livello, iniziale: JSON.stringify(voce) };
  vai(`#/p/${stato.id}/sali/0`);
}

/**
 * A.187: si sale di livello solo con i PX assegnati dal Direttore (o con una sua concessione). Vale con il server, dove
 * ci sono i PX della partita e l'Atto; senza server (nessun Direttore, nessun PX assegnato) il blocco non c'è.
 */
function datiLivelloPx() {
  const p = stato.dati.px_partita;
  if (!stato.cartella || !p || !stato.scelte) return null;
  return { livello: 1 + stato.livelli.length, px: stato.scelte.puntiEsperienza, atto: attoCampagna() ?? p.campagna.atto_default, correzioni: stato.scelte.correzioniMaster ?? [] };
}
const permessoPx = () => { const d = datiLivelloPx(); return d ? permessoSalita(d, stato.dati.px_partita) : null; };
const sfasamentoPx = () => { const d = datiLivelloPx(); return d ? sfasamento(d, stato.dati.px_partita) : null; };

/** Per la scheda: il conto dei PX e, in modalità master, le due scelte sul livello in più (A.187). */
function infoLivelloPx() {
  const g = permessoPx();
  if (!g) return null;
  const s = sfasamentoPx();
  return { permesso: g, oltre: s?.oltre ?? 0, livelloPx: s?.livelloPx ?? null };
}

/** A.188: da dove arriva la modifica agli incantesimi, per la riga dello storico (tablet, PC, Direttore, app). */
const sorgenteIncantesimi = () => sorgenteModifica({ server: stato.cartella, daQuestoPc: stato.master, master: modalitaMaster({ server: stato.cartella, daQuestoPc: stato.master, aperta: modalitaMasterDi(sessionStorage), id: stato.id }) });
/** Scrive nello storico del personaggio la riga di una modifica agli incantesimi, con data, ora e provenienza. */
const storicoIncantesimi = (testo) => { stato.sessione = rigaStorico(stato.sessione, rigaIncantesimi(testo, sorgenteIncantesimi())); };
/** Lotto 140 (A.188): una riga nello storico per ciò che è cambiato fra due personaggi (livello salito, annullato, corretto, Talento tolto…). */
function storicoVariazione(prima, dopo, dove, escludi = []) {
  const t = testoVariazioneIncantesimi(confrontaIncantesimi(prima, dopo), dove, escludi);
  if (t) storicoIncantesimi(t);
}

/** Massimi di sessione del personaggio attuale (null se la scheda non si calcola). */
function massimiAttuali() {
  const scheda = calcolaScheda(personaggio(), stato.dati);
  return scheda.caratteristiche ? massimiSessione(scheda, stato.scelte, stato.dati) : null;
}

/** Cambia i livelli e porta PV e PM attuali insieme ai massimi (sessioneDopoLivello). */
function cambiaLivelli(livelli) {
  const prima = massimiAttuali();
  stato.livelli = livelli;
  const dopo = massimiAttuali();
  if (prima && dopo && stato.sessione) stato.sessione = sessioneDopoLivello(stato.sessione, prima, dopo);
}

const inMasterOra = () => modalitaMaster({ server: stato.cartella, daQuestoPc: stato.master, aperta: modalitaMasterDi(sessionStorage), id: stato.id });

function annullaLivello({ conferma = true } = {}) {
  const n = 1 + stato.livelli.length;
  if (!stato.livelli.length || (conferma && !confirm(`Annullare ${conOrdinale('il', n)} livello? Le sue scelte andranno perse (si torna ${conOrdinale('al', n - 1)} livello).`))) return;
  const prima = personaggio();
  // A.297 (lotto 228): i tiri di quel livello restano nel file: rifarlo restituisce gli stessi dadi. Solo il Direttore, annullando, li libera.
  const ev = stato.livelli.at(-1);
  if (inMasterOra()) stato.scelte = liberaTiriAvanzamento(stato.scelte, n, { master: true }).scelte;
  else {
    const def = ev?.grado?.classe ? stato.dati.classi.classi.find((x) => x.nome === ev.grado.classe) : null;
    stato.scelte = tiriDaEvento(stato.scelte, n, ev, { PV: def?.pv_per_grado?.dado || undefined, PM: def?.pm_per_grado?.dado || undefined });
  }
  cambiaLivelli(annullaUltimoLivello(personaggio()).livelli);
  storicoVariazione(prima, personaggio(), `annullato il ${n}° livello`);
  persisti();
  stato.messaggioScheda = { tipo: 'ok', testo: `${n}° livello annullato.` };
  renderScheda();
}

// ---------------------------------------------------------------------------
// Completamento dei Punti Abilità di un evento passato (regole aggiornate, per-davide A.52):
// bozza in memoria, salvata nell'evento a cui appartiene solo con «Conferma»

function apriCompleta() {
  if (!stato.completa) stato.completa = { modo: 'completa', punti: {} };
  renderCompletaPagina();
  window.scrollTo(0, 0);
}

function renderCompletaPagina() {
  nascondiTooltip();
  const { dati } = stato;
  const bozza = stato.completa;
  document.title = `${stato.scelte.nome.trim() || 'Personaggio'} — Punti Abilità da assegnare · Mutant`;
  svuota(radice, ...renderCompleta({
    dati,
    personaggio: personaggio(),
    bozza: bozza.punti,
    titoloAvviso: dati.regole.regole_aggiornate?.punti_abilita ?? 'Regole aggiornate',
    aggiornaBozza(punti) {
      bozza.punti = punti;
      renderCompletaPagina();
    },
    conferma() {
      const ev = puntiDaCompletare(personaggio(), dati)[0];
      if (!ev || validaCompletamento(personaggio(), ev.livello, bozza.punti, dati).length) return renderCompletaPagina();
      // i punti inattivi dell'evento escono, quelli della bozza entrano (§8.3)
      const p = applicaCompletamento(personaggio(), ev.livello, bozza.punti, ev.inattivi);
      stato.scelte = p.creazione;
      stato.livelli = p.livelli;
      stato.completa = null;
      // A.248 (Davide, 06/11/2026): «La riassegnazione va registrata.» Una riga nello storico con chi l'ha fatta,
      // quando, in quale evento e dove sono andati i punti
      {
        const testo = descriviRiassegnazione(ev, bozza.punti);
        if (testo) stato.sessione = rigaStorico(stato.sessione, rigaIncantesimi(testo, sorgenteIncantesimi()));
      }
      persisti();
      const restano = puntiDaCompletare(personaggio(), dati).reduce((s, c) => s + c.mancanti, 0);
      stato.messaggioScheda = { tipo: 'ok', testo: `Punti Abilità ${ev.livello === 1 ? 'della creazione' : `${conOrdinale('del', ev.livello)} livello`} ${ev.riassegna ? 'riassegnati' : 'assegnati'}.${restano ? ` Ne restano ${restano} da assegnare.` : ''}` };
      if (!stato.salvataggioOk) alert(`Punti assegnati, ma non salvati nel browser. ${testoSalvataggioFallito()}`);
      vai(`#/p/${stato.id}`);
    },
    esci() {
      stato.completa = null;
      vai(`#/p/${stato.id}`);
    },
  }));
  const fondo = radice.querySelector('.barra-fondo');
  if (fondo) barraFondoSeServe(fondo, radice);
}

// Punti Abilità Liberi in eccesso (correzione di Davide del 03/10/2026, E&L: 5 per Grado anziché 10): bozza
// in memoria, tolta dall'evento a cui appartiene solo con «Conferma»
function apriTogli() {
  if (!stato.completa) stato.completa = { modo: 'togli', punti: {}, livello: null };
  renderTogliPagina();
  window.scrollTo(0, 0);
}

function renderTogliPagina() {
  nascondiTooltip();
  const { dati } = stato;
  const bozza = stato.completa;
  const avviso = calcolaScheda(personaggio(), dati).avvisoPunti;
  document.title = `${stato.scelte.nome.trim() || 'Personaggio'} — Punti Abilità in eccesso · Mutant`;
  svuota(radice, ...renderTogli({
    dati,
    personaggio: personaggio(),
    bozza: bozza.punti,
    livello: bozza.livello ?? null,
    // A.108: l'evento lo sceglie il giocatore; cambiando evento la bozza riparte vuota
    scegliEvento(livello) {
      bozza.livello = livello;
      bozza.punti = {};
      renderTogliPagina();
    },
    testoAvviso: avviso?.testo ?? (dati.regole.regole_aggiornate?.punti_abilita ?? 'Regole aggiornate'),
    aggiornaBozza(punti) {
      bozza.punti = punti;
      renderTogliPagina();
    },
    conferma() {
      const ev = statoRimozione(personaggio(), {}, dati, bozza.livello ?? null);
      if (!ev || validaRimozione(personaggio(), ev.livello, bozza.punti, dati).length) return renderTogliPagina();
      const p = applicaRimozione(personaggio(), ev.livello, bozza.punti);
      stato.scelte = p.creazione;
      stato.livelli = p.livelli;
      stato.completa = null;
      persisti();
      const restano = calcolaScheda(personaggio(), dati).avvisoPunti?.totale ?? 0;
      stato.messaggioScheda = { tipo: 'ok', testo: `Tolti ${ev.eccesso} Punti Abilità ${ev.livello === 1 ? 'della creazione' : `${conOrdinale('del', ev.livello)} livello`}.${restano ? ` Ne restano ${restano} da togliere.` : ''}` };
      if (!stato.salvataggioOk) alert(`Punti tolti, ma non salvati nel browser. ${testoSalvataggioFallito()}`);
      vai(`#/p/${stato.id}`);
    },
    esci() {
      stato.completa = null;
      vai(`#/p/${stato.id}`);
    },
  }));
  const fondo = radice.querySelector('.barra-fondo');
  if (fondo) barraFondoSeServe(fondo, radice);
}

function apriSali(passo) {
  // A.187: l'indirizzo scritto a mano non aggira il blocco dei PX (la correzione di un livello passato non è una salita)
  const g = !stato.sali ? permessoPx() : null;
  if (g && !g.ok) { stato.messaggioScheda = { tipo: 'attenzione', testo: g.motivo }; return vai(`#/p/${stato.id}`); }
  if (!stato.sali) {
    // lotto 267: dopo un ricaricamento (Safari su iPhone ricarica le schede in secondo piano) la bozza torna dal browser, spunte comprese
    const salvata = leggiBozzaSalita(globalThis.localStorage, stato.id, 2 + stato.livelli.length);
    stato.sali = salvata ? { ...bozzaSalita(), ...salvata, ui: { aperti: new Set(), filtroTalenti: null } } : bozzaSalita();
  }
  stato.sali.passo = passo;
  salvaBozzaSali();
  renderSaliPagina();
  window.scrollTo(0, 0);
}

function renderSaliPagina() {
  nascondiTooltip();
  const { dati } = stato;
  const bozza = stato.sali;
  const L = bozza.correzione ?? null;
  document.title = `${stato.scelte.nome.trim() || 'Personaggio'} — ${L ? `Correggi il livello ${L}` : `Sali al livello ${2 + stato.livelli.length}`} · Mutant`;
  svuota(radice, ...renderSali({
    dati,
    // A.107: in correzione la procedura parte dal personaggio fino al livello prima, con le regole di allora
    personaggio: L ? personaggioPrimaDi(personaggio(), L) : personaggio(),
    correzione: L ? {
      livello: L,
      valida: (voce) => validaCorrezione(personaggio(), L, voce, dati),
      conseguenze: (voce) => conseguenzeCorrezione(personaggio(), L, voce, dati),
    } : null,
    voce: bozza.voce,
    procedi: !!bozza.procedi,
    master: modalitaMaster({ server: stato.cartella, daQuestoPc: stato.master, aperta: modalitaMasterDi(sessionStorage), id: stato.id }),
    passo: bozza.passo,
    ui: bozza.ui,
    // A.297: il primo risultato dei dadi si scrive subito nel file e non si cambia; solo il Direttore lo corregge o lo libera
    registraTiro(dado, tiro, classe, facce) {
      const livelloTiri = L ?? (2 + stato.livelli.length);
      const r = registraTiroAvanzamento(stato.scelte, livelloTiri, dado, tiro, { classe, facce });
      if (!r.ok) { informa({ titolo: 'Tiro dei dadi', contenuto: h('p', {}, r.motivo) }); return renderSaliPagina(); }
      stato.scelte = r.scelte;
      bozza.voce = { ...bozza.voce, ['tiro' + dado]: { valore: tiro.valore, origine: tiro.origine } };
      persisti();
      renderSaliPagina();
    },
    correggiTiro(dado, valore, motivo) {
      const livelloTiri = L ?? (2 + stato.livelli.length);
      const r = correggiTiroAvanzamento(stato.scelte, livelloTiri, dado, valore, { master: inMasterOra(), motivo });
      if (!r.ok) return { errore: r.motivo };
      stato.scelte = r.scelte;
      bozza.voce = { ...bozza.voce, ['tiro' + dado]: { valore, origine: stato.scelte.tiriAvanzamento[String(livelloTiri)][dado].origine } };
      registraStorico('Correzione del Direttore: tiro dei ' + dado + ' del ' + livelloTiri + '° livello da ' + r.da + ' a ' + valore + ' (' + String(motivo).trim() + ').');
      persisti();
      renderSaliPagina();
      return undefined;
    },
    liberaTiri() {
      const livelloTiri = L ?? (2 + stato.livelli.length);
      const r = liberaTiriAvanzamento(stato.scelte, livelloTiri, { master: inMasterOra() });
      if (!r.ok) return;
      stato.scelte = r.scelte;
      bozza.voce = { ...bozza.voce, tiroPV: undefined, tiroPM: undefined };
      registraStorico('Il Direttore ha liberato i tiri dei dadi del ' + livelloTiri + '° livello.');
      persisti();
      renderSaliPagina();
    },
    aggiornaVoce(modifica) {
      const voce = { ...bozza.voce, ...modifica };
      // le chiavi vuote si tolgono: il motore rifiuta le scelte non previste dal livello
      for (const [k, v] of Object.entries(voce)) {
        if (v === undefined || v === null || (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length) || (Array.isArray(v) && !v.length)) delete voce[k];
      }
      bozza.voce = voce;
      salvaBozzaSali();
      renderSaliPagina();
    },
    vaiPasso: (i) => vai(`#/p/${stato.id}/sali/${i}`),
    async conferma() {
      if (L) {
        // lotto 165: con il server, da un tablet i Punti Abilità già spesi li sposta solo il Direttore (lo rifiuta anche il server)
        if (stato.cartella && !stato.master) {
          const file = (p) => ({ scelte: p.creazione, livelli: p.livelli });
          const no = controllaPuntiDaTablet(file(applicaCorrezione(personaggio(), L, bozza.voce)), file(personaggio()), dati);
          if (!no.ok) { await informa({ titolo: 'Punti Abilità già spesi', contenuto: h('p', {}, `${no.errore} Le altre scelte del livello si correggono come prima, lasciando i punti dove sono.`) }); return undefined; }
        }
        // N2: un livello dopo che diventerebbe irregolare è un avviso; gli altri errori fermano
        const err = validaCorrezione(personaggio(), L, bozza.voce, dati);
        if (err.some((e) => !e.procedibile)) return renderSaliPagina();
        if (err.length) {
          const ok = await chiedi({ titolo: `Avviso: correzione del ${L}° livello`, testo: `${err.map((e) => e.problema).join('; ')}. L’app avvisa e non blocca: se il master è d’accordo puoi procedere; resta una riga nello storico del personaggio.`, si: 'Procedi comunque' });
          if (!ok) return undefined;
          registraStorico(testoProcedi(`correzione del ${L}° livello`, err.map((e) => e.problema).join('; ')));
          // lotto 249: al Direttore, sempre (cambia le scelte di un livello già registrato)
          mandaAvviso({ chi: stato.scelte?.nome, cosa: `correzione del ${L}° livello con «Procedi comunque»`, motivo: err.map((e) => e.problema).join('; '), dove: 'storico del personaggio', gravita: 'grossa' });
        }
        const dopo = conseguenzeCorrezione(personaggio(), L, bozza.voce, dati);
        const primaCorrezione = personaggio();
        cambiaLivelli(applicaCorrezione(personaggio(), L, bozza.voce).livelli);
        storicoVariazione(primaCorrezione, personaggio(), `correzione del ${L}° livello`);
        stato.sali = null;
        persisti();
        const n = dopo.reduce((s, c) => s + Object.values(c.abilita).reduce((t, v) => t + v, 0), 0);
        stato.messaggioScheda = { tipo: n ? 'attenzione' : 'ok', testo: `${L}° livello corretto.${n ? ` ${n === 1 ? 'Un punto libero dei livelli dopo non aumenta più il VA: va riassegnato' : `${n} punti liberi dei livelli dopo non aumentano più il VA: vanno riassegnati`} con «Assegna», nello stesso livello (A.107).` : ''}` };
        if (!stato.salvataggioOk) alert(`Correzione fatta, ma non salvata nel browser. ${testoSalvataggioFallito()}`);
        return vai(`#/p/${stato.id}`);
      }
      // Lotto 241 (regola di Marcello, 23/11/2026): nell'avanzamento nessun controllo sulla distribuzione impedisce di concludere.
      // Gli avvisi (procedibile) si leggono in una finestrella sola, con i numeri, e si procede; resta una riga nello storico.
      // Fermano solo le scritture sbagliate (src/avanzamento.js → scritturaSbagliata): la pagina le mostra al loro passo.
      const errLivello = validaLivello(personaggio(), bozza.voce, dati, { procedi: !!bozza.procedi });
      if (errLivello.some((e) => !e.procedibile)) return renderSaliPagina();
      const avvisiSalita = errLivello.filter((e) => e.procedibile);
      const forzati = avvisiSalita.filter((e) => e.campo === 'incantesimi' && e.tipo === 'violazione');
      if (avvisiSalita.length && !bozza.procedi) {
        const livelloNuovo = 2 + stato.livelli.length;
        const ok = await chiedi({ titolo: `Avvisi: salita ${conOrdinale('al', livelloNuovo)} livello`, testo: `${avvisiSalita.map((e) => e.problema).join('; ')}. L’app avvisa e non blocca: puoi procedere comunque, e resta una riga nello storico del personaggio.`, si: 'Procedi comunque' });
        if (!ok) return undefined;
        bozza.procedi = true;
        registraStorico(testoProcedi(`salita ${conOrdinale('al', livelloNuovo)} livello`, avvisiSalita.map((e) => e.problema).join('; ')));
        // lotto 267: al Direttore, come la correzione di un livello (lotto 249): mancava per la salita
        mandaAvviso({ chi: stato.scelte?.nome, cosa: `salita ${conOrdinale('al', livelloNuovo)} livello con «Procedi comunque»`, motivo: avvisiSalita.map((e) => e.problema).join('; '), dove: 'storico del personaggio', gravita: 'grossa' });
      }
      // lotto 267 (regola ferrea): la salita oltre la quota non si ferma, e il Direttore la legge nel diario con nome, quota e scelte
      const contoInc = contoIncantesimiDelLivello(personaggio(), bozza.voce, dati);
      if (contoInc?.oltre) mandaAvviso({ chi: stato.scelte?.nome, cosa: `salita ${conOrdinale('al', 2 + stato.livelli.length)} livello con incantesimi oltre la quota`, numeri: `${contoInc.imparati} su ${contoInc.totale} di quota (liberi ${contoInc.liberiUsati} su ${contoInc.liberi}); scelti: ${contoInc.daRegistrare.join(', ')}`, motivo: `${contoInc.oltre === 1 ? 'uno resta' : `${contoInc.oltre} restano`} nello storico, senza effetto`, dove: 'storico del personaggio', gravita: 'grossa' });
      if (forzati.length) storicoIncantesimi(`Aggiunti ${(bozza.voce.incantesimi ?? []).join(', ')} (${2 + stato.livelli.length}° livello) oltre le regole, con l’avviso: ${forzati[0].problema}`);
      const primaSalita = personaggio();
      cambiaLivelli(applicaLivello(personaggio(), bozza.voce).livelli);
      // gli incantesimi forzati hanno già la loro riga (sopra); gli altri, scelti nelle regole, una riga qui
      if (!forzati.length) storicoVariazione(primaSalita, personaggio(), `${1 + stato.livelli.length}° livello`);
      chiudiBozzaSali();
      stato.passo = PASSO_SCHEDA;
      persisti();
      if (!stato.salvataggioOk) alert(`Livello aggiunto, ma non salvato nel browser. ${testoSalvataggioFallito()}`);
      vai(`#/p/${stato.id}`);
    },
    esci() {
      if (bozzaModificata() && !confirm(MSG_USCITA)) return;
      chiudiBozzaSali();
      vai(`#/p/${stato.id}`);
    },
  }));
  const fondoSali = radice.querySelector('.barra-fondo');
  if (fondoSali) barraFondoSeServe(fondoSali, radice);
}

// ---------------------------------------------------------------------------
// Vista di stampa: quattro fogli A4 orizzontali dai soli valori calcolati

/**
 * A.118 (Davide, 03/11/2026): la stampa complessiva del gruppo. I fogli dei personaggi al tavolo (o, senza nessuno al
 * tavolo, di tutti quelli della cartella), ciascuno senza i veicoli del gruppo, poi un foglio «Veicoli del gruppo» con
 * ogni veicolo del gruppo una volta sola. Solo lettura: non scrive niente nei file né nel registro.
 */
async function apriStampaGruppo() {
  stato.id = null;
  stato.scelte = null;
  stato.livelli = [];
  if (!stato.cartella) {
    stato.messaggioHome = { tipo: 'attenzione', testo: 'La stampa del gruppo serve il server di Mutant: avvia l’app con avvia-server.bat (node server.mjs).' };
    return vai('#/');
  }
  nascondiTooltip();
  document.title = 'Stampa del gruppo · Mutant';
  svuota(radice, h('p', { class: 'nota' }, 'Preparo la stampa del gruppo…'));
  const torna = () => vai('#/tavolo');
  const [elenco, alTavolo, record] = await Promise.all([
    elencoCartella(),
    fetch('api/tavolo', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : {})).then((x) => x.personaggi ?? []).catch(() => []),
    elencoVeicoli().catch(() => []),
  ]);
  const ultimi = ultimiPerPersonaggio(elenco ?? []);
  const chiavi = alTavolo.length ? alTavolo : [...ultimi.keys()];
  const parti = [];
  let barra = null;
  let quanti = 0;
  for (const k of chiavi) {
    const r = ultimi.get(k);
    if (!r) continue;
    try {
      const { creazione, livelli, sessione, pg } = deserializzaPersonaggio(await leggiCartella(r.file));
      const scelte = normalizza(creazione, stato.dati).scelte;
      const chi = { pg: pg ?? null, chiave: chiavePersonaggio(scelte.nome ?? ''), nome: String(scelte.nome ?? '').trim() };
      const st = preparaStampa({ creazione: scelte, livelli, sessione }, stato.dati, { versioniDati: stato.versioni, registroVeicoli: { record, chi }, modificatori: sessione });
      const [b, contenuto] = renderStampa({ stampa: st, senzaGruppo: true, torna, testoTorna: 'Torna al Tavolo' });
      barra ??= b;
      parti.push(contenuto);
      quanti += 1;
    } catch (e) {
      parti.push(h('p', { class: 'nota errore' }, `${r.file}: ${e.message}`));
    }
  }
  const delGruppo = veicoliDelGruppoStampa(record, stato.dati, { versioniDati: stato.versioni });
  if (delGruppo) {
    const [b, contenuto] = renderStampa({ stampa: delGruppo, torna, testoTorna: 'Torna al Tavolo' });
    barra ??= b;
    parti.push(contenuto);
  }
  const n = delGruppo?.fogli[0]?.dati.veicoli.length ?? 0;
  const riepilogo = h('p', { class: 'nota no-stampa riepilogo-stampa-gruppo' },
    `Stampa del gruppo: ${quanti} ${quanti === 1 ? 'personaggio' : 'personaggi'} ${alTavolo.length ? 'al tavolo' : 'della cartella'}${n ? `, poi ${n === 1 ? 'il veicolo' : `i ${n} veicoli`} del gruppo una volta sola` : ''} (A.118).`);
  svuota(radice, ...(barra ? [barra] : [h('div', { class: 'barra-stampa' }, h('button', { type: 'button', class: 'btn', onclick: torna }, 'Torna al Tavolo'))]), riepilogo, ...parti);
  window.scrollTo(0, 0);
}

async function apriStampa() {
  nascondiTooltip();
  document.title = `${stato.scelte.nome.trim() || 'Personaggio'} — Stampa · Mutant`;
  // A.91: con il server i veicoli si stampano dal registro unico; se non risponde, il foglio lo dice
  let registroVeicoli = null;
  if (stato.cartella) {
    const chi = { pg: archivio.carica(stato.id)?.pg ?? null, chiave: chiavePersonaggio(stato.scelte?.nome ?? ''), nome: String(stato.scelte?.nome ?? '').trim() };
    try { registroVeicoli = { record: await elencoVeicoli(), chi }; } catch (e) { registroVeicoli = { record: [], chi, errore: e.message }; }
  }
  const stampa = preparaStampa(personaggio(), stato.dati, { versioniDati: stato.versioni, registroVeicoli, modificatori: stato.sessione });
  const opzioni = normalizzaOpzioniStampa(stato.opzioniStampa);
  // le preferenze di stampa si salvano con il personaggio: ogni giocatore le ritrova come le ha lasciate
  const cambiaOpzioni = (modifica) => {
    stato.opzioniStampa = normalizzaOpzioniStampa({ ...opzioni, ...modifica });
    persisti();
    apriStampa();
  };
  svuota(radice, ...renderStampa({ stampa, opzioni, cambiaOpzioni, torna: () => vai(`#/p/${stato.id}`) }));
  window.scrollTo(0, 0);
}

// ---------------------------------------------------------------------------
// Scheda a tab (#/p/<id>) e modalità tavolo

function apriScheda(tab) {
  if (tab) stato.tab = tab;
  stato.passo = PASSO_SCHEDA;
  persisti();
  renderScheda();
  window.scrollTo(0, 0);
  migraVeicoliAllApertura();
}

/**
 * A.91 (difetto del collaudo del 05/10/2026): con il server i veicoli ancora nel file del PG passano nel registro
 * appena si apre la scheda, non solo dalla tab Veicoli; nel PG resta il riferimento.
 */
function migraVeicoliAllApertura() {
  if (!stato.cartella || !(stato.scelte?.veicoli ?? []).some((v) => v && typeof v === 'object' && !eRiferimento(v))) return;
  const id = stato.id;
  const prima = stato.scelte.veicoli;
  const chi = { pg: archivio.carica(id)?.pg ?? null, chiave: chiavePersonaggio(stato.scelte?.nome ?? ''), nome: String(stato.scelte?.nome ?? '').trim() };
  migraNelRegistro(prima, chi).then((m) => {
    if (stato.id !== id || stato.scelte.veicoli !== prima) return; // cambiato nel frattempo: ci pensa la tab
    if (!m.veicoli.some((v, i) => eRiferimento(v) && !eRiferimento(prima[i]))) return;
    const { scelte } = applicaModifica(stato.scelte, { veicoli: m.veicoli }, stato.dati);
    stato.scelte = scelte;
    stato.messaggioScheda = { tipo: m.avvisi.length ? 'attenzione' : 'ok', testo: [`Veicoli nel registro unico del Tavolo (A.91): ${m.nuovi.map((x) => x.mezzo.nome).join(', ') || 'riferimenti aggiornati'}.`, ...m.avvisi].join(' ') };
    persisti();
    if (stato.passo === PASSO_SCHEDA) renderScheda({ mantieniScorrimento: true });
  }).catch(() => { /* registro non raggiungibile: resta la copia locale */ });
}

/** Cambia tab senza aggiungere voci alla cronologia: il tasto Indietro non scorre le tab. */
function vaiTab(id) {
  stato.tab = id;
  history.replaceState(null, '', `#/p/${stato.id}/t/${id}`);
  renderScheda();
  window.scrollTo(0, 0);
}

// ---------------------------------------------------------------------------
// «Modifica master» (12/10/2026, src/correzioni-master.js)

const istantaneaMaster = () => ({ id: stato.id, sessione: stato.sessione, equip: stato.scelte.equipaggiamento,
  scelte: JSON.stringify(soloSenzaOggetti()), testo: fileEsportazione(stato.scelte, stato.livelli, stato.sessione, stato.calendario, archivio.carica(stato.id)?.pg ?? null).testo,
  personaggio: structuredClone({ creazione: stato.scelte, livelli: stato.livelli }) });
/** Le scelte del personaggio senza i blocchi del master e senza gli oggetti (che hanno le loro righe nel registro). */
function soloSenzaOggetti(p = { creazione: stato.scelte, livelli: stato.livelli }) {
  const s = soloScelte(p);
  const { equipaggiamento: _e, ...creazione } = s.creazione;
  return { creazione, livelli: s.livelli };
}
const correzioniAttuali = () => stato.scelte.correzioniMaster ?? [];
function scriviCorrezioni(lista) { stato.scelte = { ...stato.scelte, correzioniMaster: lista }; }

/**
 * In modalità master ogni modifica entra nel registro: a ogni ridisegno la scheda confronta i valori «a mano» (Crediti,
 * Punti Eroe, Ferite, quantità degli oggetti…) e le scelte (creazione e livelli) con quelli visti l'ultima volta. Per le
 * scelte salva prima una copia del file (backup-master/ sul PC del master), che «Annulla» rimette.
 */
function registraModificheMaster() {
  const prima = stato.masterVisto?.id === stato.id ? stato.masterVisto : null;
  if (!prima) { stato.masterVisto = istantaneaMaster(); return; }
  const dati = stato.dati;
  const nomi = {
    ferite: (n) => descriviFerite(n, dati).nome,
    affaticamento: (n) => dati.regole.affaticamento?.stati?.[n]?.nome ?? String(n),
    corruzione: (n) => dati.regole.corruzione?.stati?.[n]?.nome ?? String(n),
    stato: nomeStato,
  };
  const cat = catalogo(dati);
  const dirette = [...differenzeDirette(prima.sessione, stato.sessione, nomi), ...differenzeOggetti(prima.equip, stato.scelte.equipaggiamento, (v) => risolvi(v, cat).nome)];
  const motivoOra = stato.masterMotivo ?? '';
  const scelteOra = JSON.stringify(soloSenzaOggetti());
  const scelteCambiate = scelteOra !== prima.scelte;
  if (!dirette.length && !scelteCambiate) return;
  // gli incantesimi cambiati dal Direttore vanno anche nello storico, se la loro azione non l'ha già scritto
  {
    const v = confrontaIncantesimi(prima.personaggio, personaggio());
    const righeNuove = allineaStorico(stato.sessione?.storico).slice((prima.sessione?.storico ?? []).length);
    storicoVariazione(prima.personaggio, personaggio(), 'modifica del Direttore', nomiNelloStorico(righeNuove, [...v.aggiunti, ...v.tolti]));
  }
  let lista = correzioniAttuali();
  for (const d of dirette) lista = registraDiretta(lista, d, { motivo: motivoOra });
  stato.masterMotivo = null;
  let attesa = null;
  if (scelteCambiate) {
    // lotto 165: «Sposta i punti» scrive la sua riga in italiano («Spostati 2 punti da … a … nel 4° livello (PC, …)»)
    const descr = stato.masterEtichetta ?? descriviScelte(soloSenzaOggetti(prima.personaggio), soloSenzaOggetti(), (v) => { try { return [descriviVoce(v, dati)].flat().map(String); } catch { return ['scelte del livello']; } }) ?? 'Scelte del personaggio';
    stato.masterEtichetta = null;
    // 13/10: il motivo scritto nella finestrella dell'azione («Annulla (errore)» dell'Umanità, A.111) finisce qui
    const riga = nuovaCorrezione({ chiave: 'scelte', etichetta: descr, tipo: 'scelta', motivo: motivoOra });
    lista = aggiungiCorrezione(lista, riga);
    // A.247: ogni eccezione al limite ha la sua riga, con l'Abilità, l'evento, da che VA a che VA e il limite passato
    for (const testo of stato.masterEccezioni ?? []) {
      lista = aggiungiCorrezione(lista, nuovaCorrezione({ chiave: 'eccezione-limite', etichetta: testo, tipo: 'eccezione', motivo: motivoOra }));
    }
    stato.masterEccezioni = null;
    // la copia del file com'era prima: «Annulla» rimette le scelte da lì
    attesa = { id: stato.id, riga: riga.id, nome: stato.scelte.nome, testo: prima.testo };
  }
  scriviCorrezioni(lista);
  stato.masterVisto = istantaneaMaster();
  persisti();
  if (attesa) {
    salvaBackupMaster(attesa.nome, attesa.testo).then((file) => {
      if (stato.id !== attesa.id) return;
      scriviCorrezioni(correzioniAttuali().map((x) => (x.id === attesa.riga ? { ...x, copia: file } : x)));
      stato.masterVisto = istantaneaMaster();
      persisti();
      if (inScheda()) renderScheda({ mantieniScorrimento: true });
    }).catch((e) => avvisoErrore(`Copia del file prima della modifica non salvata (${e.message}): la modifica resta nel registro, ma «Annulla» non potrà rimettere le scelte di prima.`));
  }
}

// ---------------------------------------------------------------------------
// Talenti v1.0 (lotto 2, 25/10/2026): la scelta guidata nella scheda. Il conto dei posti e il controllo delle scelte
// sono di postiTalenti / controllaSceltaTalento (src/avanzamento.js); qui si applica la scelta e si salva come ogni
// altra modifica (il server ricontrolla le scelte dei tablet: src/talenti-tablet.js).

/** Un errore che è solo un posto dei Talenti v1.0 ancora vuoto (lo mostra il riquadro, non l'elenco degli errori). */
const eSceltaTalento = (e) => stato.scelte?.regimeTalenti === 2 && /(^|\.)(talentoLibero|maestria|specializzazione|specializzazioneIniziale)$/.test(e.campo ?? '');
// A.188: un incantesimo fuori dalle regole (forzato dal Direttore, o di prima) è un avviso, non ferma la salita
const eIncantesimoFuoriRegola = (e) => e.tipo === 'violazione' && /(^|\.)incantesimi$/.test(e.campo ?? '');
const ePostoTalentoVuoto = (e) => eSceltaTalento(e) && e.tipo === 'incompleto';
// 25/10 sera: «restano N incantesimi / Tecniche da scegliere» di un livello: con i Talenti nuovi lo dice il riquadro, con il
// suo «Scegli» (un avviso senza un modo per sistemarlo non serve)
const eSceltaSuccessivaVuota = (e) => stato.scelte?.regimeTalenti === 2 && e.tipo === 'incompleto' && /^livelli\[\d+\]\.(incantesimi|tecniche)$/.test(e.campo ?? '');
/**
 * Resta qualcosa da scegliere nel riquadro: un posto dei Talenti vuoto o una scelta successiva aperta. Le scelte successive
 * vengono da scelteSuccessive, che conta anche quelle già fatte in un livello dopo (le Tecniche rimaste dal passaggio,
 * A.184): il messaggio del singolo livello no, e da solo bloccherebbe «Sali di livello» senza niente da scegliere.
 */
function restaDaScegliere(errori) {
  if (errori.some(ePostoTalentoVuoto)) return true;
  if (stato.scelte?.regimeTalenti !== 2 || !errori.some(eSceltaSuccessivaVuota)) return false;
  try { return scelteSuccessive(personaggio(), stato.dati, { opzioni: false }).length > 0; } catch { return false; }
}
// una scelta non ammessa c'è solo se l'ha forzata il Direttore (il server non la accetta da un tablet): il riquadro la
// mostra come tale, e non blocca niente (l'app avvisa, non blocca)

/** Perché, adesso, da qui non si sceglie: senza connessione, o con modifiche offline in attesa del Direttore. */
function talentiBloccati() {
  if (!stato.cartella || stato.master) return null;
  if (eOffline()) return 'Per scegliere i Talenti serve la connessione con il PC del Direttore: adesso il tablet è offline. Riprova quando torna collegato.';
  const v = archivio.carica(stato.id);
  if (v && inCoda(chiaveCoda(v, stato.id))) return 'Ci sono modifiche fatte offline in attesa del Direttore: i Talenti si scelgono quando lui le ha decise («Vedi la coda»).';
  return null;
}

/** Il numero della risposta di Davide che vale per la voce tolta del posto: A.229 (Potere) o A.230 (le altre). */
const regolaDelPosto = (posto) => posto.problemi?.find((e) => (e.tipo === 'tolta' || e.tipo === 'eccezione') && e.regola)?.regola ?? 'A.229';

function contestoTalenti(inMaster) {
  if (stato.scelte?.regimeTalenti !== 2) return null;
  if (stato.uiTalenti?.id !== stato.id) stato.uiTalenti = { id: stato.id, aperto: false, posto: null, filtro: '' };
  let posti;
  let successive = [];
  try { posti = postiTalenti(personaggio(), stato.dati); } catch { return null; }
  try { successive = scelteSuccessive(personaggio(), stato.dati); } catch { successive = []; }
  const ridisegna = ({ fuoco = null } = {}) => {
    renderScheda({ mantieniScorrimento: true });
    if (fuoco) { const el = document.getElementById(fuoco); if (el) { el.focus(); el.setSelectionRange?.(el.value.length, el.value.length); } }
  };
  const nome = (id) => stato.dati.talenti_liberi.talenti.find((t) => t.id === id)?.nome ?? stato.dati.specializzazioni.specializzazioni.find((s) => s.id === id)?.nome ?? id;
  const applica = (posto, scelta) => {
    const p = applicaSceltaTalento(personaggio(), posto, scelta);
    stato.scelte = { ...stato.scelte, specializzazioneIniziale: p.creazione.specializzazioneIniziale ?? null };
    cambiaLivelli(p.livelli);
  };
  return {
    posti, successive, dati: stato.dati, ui: stato.uiTalenti, master: !!inMaster, bloccato: talentiBloccati(),
    azioni: {
      ridisegna,
      scegli: (posto, scelta, { forzata = null, avviso = null } = {}) => {
        if (talentiBloccati()) { ridisegna(); return; }
        // lotto 241: dal tablet una scelta fuori dalle regole si fa con l'avviso, che resta nello storico
        if (avviso && !forzata) registraStorico(`Scelto ${nome(scelta.id)} al ${posto.livello}° livello con un avviso: ${avviso}`);
        // la forzatura (solo in «Modifica master») finisce nel registro del master con il motivo
        if (forzata) stato.masterMotivo = `Talento forzato dal Direttore: ${nome(scelta.id)} al ${posto.livello}° livello (${forzata})`;
        applica(posto, scelta);
        stato.uiTalenti.posto = null;
        stato.uiTalenti.filtro = '';
        // 25/10 sera: se il Talento apre una scelta (Incantesimi, Tecniche), è il passo seguente, subito
        let aperta = null;
        try { aperta = scelteSuccessive(personaggio(), stato.dati, { opzioni: false }).find((s) => s.livello === posto.livello) ?? null; } catch { aperta = null; }
        if (aperta) stato.uiTalenti.posto = `succ:${aperta.tipo}:${aperta.livello}`;
        stato.messaggioScheda = { tipo: 'ok', testo: `Scelto: ${nome(scelta.id)} (${posto.livello}° livello). L’effetto è già nella scheda.${aperta ? ` Adesso scegli ${aperta.quanti} ${aperta.tipo === 'incantesimi' ? (aperta.quanti === 1 ? 'Incantesimo' : 'Incantesimi') : (aperta.quanti === 1 ? 'Tecnica Interiore' : 'Tecniche Interiori')}.` : ''}` };
        persisti();
        ridisegna();
      },
      // 25/10 sera: un Incantesimo o una Tecnica aperti da un Talento, nella voce del livello (come in «Sali di livello»)
      scegliSuccessiva: (s, id, { forzata = null, avviso = null } = {}) => {
        if (talentiBloccati()) { ridisegna(); return; }
        const nomeScelta = s.tipo === 'tecniche' ? stato.dati.tecniche_interiori.tecniche.find((x) => x.id === id)?.nome ?? id : id;
        if (avviso && !forzata) registraStorico(`Scelto ${nomeScelta} al ${s.livello}° livello con un avviso: ${avviso}`);
        if (forzata) stato.masterMotivo = `Scelta forzata dal Direttore: ${nomeScelta} al ${s.livello}° livello (${forzata})`;
        const p = applicaSceltaSuccessiva(personaggio(), s, id);
        cambiaLivelli(p.livelli);
        if (s.tipo === 'incantesimi') storicoIncantesimi(`Aggiunto ${nomeScelta} (${s.livello}° livello)${forzata ? ', forzato dal Direttore' : ''}`);
        stato.uiTalenti.filtro = '';
        const resta = s.quanti - 1;
        if (!resta) stato.uiTalenti.posto = null;
        stato.messaggioScheda = { tipo: 'ok', testo: `Scelto: ${nomeScelta} (${s.livello}° livello).${resta ? ` Ne ${resta === 1 ? 'resta' : 'restano'} ${resta}.` : ''}` };
        persisti();
        ridisegna();
      },
      // A.229 (01/11/2026) e A.230 (02/11/2026): la Specializzazione tolta dal manuale resta come eccezione del Direttore
      // (o, con `togli`, torna da decidere). Solo in «Modifica master»; la riga va nel registro con il motivo.
      eccezione: async (posto, { togli = false } = {}) => {
        const nomeSp = nome(posto.scelta.id);
        const regola = regolaDelPosto(posto);
        let motivo = '';
        if (!togli) {
          const r = await chiediTesto({ titolo: `Tenere ${nomeSp} come eccezione?`, etichetta: 'Motivo (va nel registro del master)', valore: 'decisione del Direttore', conferma: 'Tienila come eccezione' });
          if (r === null) return;
          motivo = r;
        }
        stato.masterMotivo = togli
          ? `${regola}: tolta l’eccezione su ${nomeSp} (${posto.livello}° livello): torna da decidere`
          : `${regola}: ${nomeSp} (${posto.livello}° livello) tenuta come eccezione dal Direttore${motivo.trim() ? ` — ${motivo.trim()}` : ''}`;
        const p = eccezioneSpecializzazione(personaggio(), posto, { motivo, togli });
        stato.scelte = { ...stato.scelte, specializzazioneIniziale: p.creazione.specializzazioneIniziale ?? null };
        cambiaLivelli(p.livelli);
        stato.messaggioScheda = { tipo: 'ok', testo: togli ? `${nomeSp}: eccezione tolta, torna da decidere.` : `${nomeSp}: tenuta come eccezione. Resta nel registro del master.` };
        persisti();
        ridisegna();
      },
      svuota: (posto, { a229 = false } = {}) => {
        // A.229, A.230: «sostituzione gratuita con una scelta consentita, senza perdere l'acquisizione spesa»: il posto resta
        if (a229) stato.masterMotivo = `${regolaDelPosto(posto)}: sostituzione gratuita di ${nome(posto.scelta.id)} (${posto.livello}° livello), non più nell’elenco della Classe`;
        const primaSvuota = personaggio();
        applica(posto, null);
        // gli Incantesimi e le Tecniche che quel Talento dava e che le quote non ammettono più si tolgono, e lo si dice
        let tolti = [];
        if (posto.livello >= 2) {
          const a = adattaScelteSuccessive(personaggio(), posto.livello, stato.dati);
          if (a.tolti.length) { cambiaLivelli(a.personaggio.livelli); tolti = a.tolti; }
        }
        storicoVariazione(primaSvuota, personaggio(), `li dava il Talento tolto al ${posto.livello}° livello`);
        if (tolti.length) stato.messaggioScheda = { tipo: 'attenzione', testo: `Tolti anche ${tolti.join(', ')}: li dava il Talento che hai tolto.` };
        stato.uiTalenti.posto = `${posto.categoria}:${posto.livello}`;
        stato.uiTalenti.aperto = true;
        persisti();
        ridisegna();
      },
      chiudi: () => { stato.scelte = { ...stato.scelte, talentiChiusiFino: 1 + stato.livelli.length }; persisti(); ridisegna(); },
      riapri: () => { stato.scelte = { ...stato.scelte, talentiChiusiFino: null }; persisti(); ridisegna(); },
    },
    disegna: riquadroTalenti,
  };
}

/** Le azioni della modalità master per la scheda (ctx.master). */
function azioniMaster() {
  const ridisegna = () => renderScheda({ mantieniScorrimento: true });
  const massimi = () => massimiAttuali();
  return {
    // correzione applicata dopo il calcolo («Aggiungi / togli N», «Imposta a N»)
    correggi: ({ chiave, etichetta, tipo, numero, motivo, notaNascosta = false }) => {
      scriviCorrezioni(aggiungiCorrezione(correzioniAttuali(), nuovaCorrezione({ chiave, etichetta, tipo, numero, motivo, ...(notaNascosta ? { notaNascosta: true } : {}) })));
      persisti();
      ridisegna();
    },
    // lotto 243: toglie dalla vista (o rimette) le note «Correzione del master» di tutte le correzioni attive; solo il Direttore
    // (ctx.master), e il server non lascia a un tablet cambiare il registro. Valori e registro non cambiano.
    nascondiNote: (nascondi) => {
      scriviCorrezioni(nascondiNote(correzioniAttuali(), nascondi));
      persisti();
      ridisegna();
    },
    // valore «a mano» della sessione (Punti Eroe…) impostato dal master, con il motivo
    diretta: ({ campo, valore, motivo }) => {
      stato.masterMotivo = motivo || null;
      stato.precedenteTavolo = nuovoPrecedente({ sessione: stato.sessione, calendario: stato.calendario }, 'master');
      stato.sessione = modificaSessione(stato.sessione, { [campo]: valore }, massimi());
      { const snap = stato.precedenteTavolo; queueMicrotask(() => { if (stato.precedenteTavolo === snap) chiudiPrecedente(snap, { sessione: stato.sessione, calendario: stato.calendario, scelte: stato.scelte, livelli: stato.livelli }); }); }
      persisti();
      ridisegna();
    },
    // «gratis (dato dal DdG)» in Compra (S33): l'oggetto entra nell'Inventario senza scalare i crediti
    gratis: (voce, nome) => {
      const { scelte, avvisi } = applicaModifica(stato.scelte, { equipaggiamento: [...stato.scelte.equipaggiamento, voce] }, stato.dati);
      stato.scelte = scelte;
      scriviCorrezioni(aggiungiCorrezione(correzioniAttuali(), nuovaCorrezione({ chiave: `oggetto:${voce.uid}`, etichetta: `${nome}: gratis, dato dal DdG`, tipo: 'gratis', uid: voce.uid })));
      stato.messaggioScheda = avvisi.length ? { tipo: 'attenzione', testo: avvisi.join(' ') } : { tipo: 'ok', testo: `${nome}: dato dal DdG, senza scalare i crediti.` };
      stato.masterVisto = istantaneaMaster();
      persisti();
      ridisegna();
    },
    // bonus di circostanza mandato dal master: lo toglie solo il master
    togliCircostanza: (id) => {
      stato.scelte = { ...stato.scelte, circostanzeMaster: normalizzaCircostanzeMaster(stato.scelte.circostanzeMaster).filter((x) => x.id !== id) };
      scriviCorrezioni(correzioniAttuali().map((x) => (x.tipo === 'circostanza' && x.circostanza === id && x.stato === 'attiva' ? { ...x, stato: 'annullata', annullataIl: new Date().toISOString() } : x)));
      persisti();
      ridisegna();
    },
    // «Annulla» di una riga del registro: non la cancella, la segna annullata e toglie l'effetto
    annulla: async (id) => {
      const lista = correzioniAttuali();
      const x = lista.find((y) => y.id === id);
      if (!x || x.stato !== 'attiva') return;
      let avv = avvisoAnnulla(lista, id);
      const rip = x.tipo === 'diretta' ? ripristinoDiretta(x, { sessione: stato.sessione, equipaggiamento: stato.scelte.equipaggiamento }) : null;
      if (rip?.cambiato) avv = `${avv ? `${avv} ` : ''}Il valore è stato cambiato ancora dopo questa modifica: annullando torna a «${x.prima}».`;
      let copia = null;
      if (x.tipo === 'scelta') {
        if (!x.copia) { avvisoErrore('Per questa modifica non c’è una copia del file: le scelte di prima non si possono rimettere da qui.'); return; }
        try { copia = deserializzaPersonaggio(await leggiBackupMaster(x.copia)); } catch (e) { avvisoErrore(`Copia non letta: ${e.message}`); return; }
      }
      if (avv && !(await chiedi({ titolo: 'Annullare questa modifica?', testo: avv, si: 'Procedi comunque' }))) return;
      if (copia) {
        const r = ripristinaScelte({ creazione: stato.scelte, livelli: stato.livelli }, { creazione: normalizza(copia.creazione, stato.dati).scelte, livelli: copia.livelli ?? [] });
        // gli oggetti restano quelli di adesso: le loro modifiche hanno le proprie righe
        stato.scelte = normalizza({ ...r.creazione, equipaggiamento: stato.scelte.equipaggiamento }, stato.dati).scelte;
        stato.livelli = r.livelli;
      }
      if (rip?.sessione) stato.sessione = modificaSessione(stato.sessione, { [rip.sessione.campo]: rip.sessione.valore }, massimi() ?? {});
      if (rip?.oggetto || x.tipo === 'gratis') {
        const o = rip?.oggetto ?? { uid: x.uid, azione: 'togli' };
        const voci = stato.scelte.equipaggiamento;
        const nuove = o.azione === 'quantita' ? voci.map((v) => (v.uid === o.uid ? { ...v, quantita: o.quantita } : v))
          : o.azione === 'togli' ? voci.filter((v) => v.uid !== o.uid)
            : voci.some((v) => v.uid === o.uid) ? voci : [...voci, o.voce];
        stato.scelte = applicaModifica(stato.scelte, { equipaggiamento: nuove }, stato.dati).scelte;
      }
      if (x.tipo === 'circostanza') stato.scelte = { ...stato.scelte, circostanzeMaster: normalizzaCircostanzeMaster(stato.scelte.circostanzeMaster).filter((y) => y.id !== x.circostanza) };
      scriviCorrezioni(annullaCorrezione(stato.scelte.correzioniMaster, id));
      // ciò che l'annullamento rimette non è una nuova modifica da registrare
      stato.masterVisto = istantaneaMaster();
      stato.precedenteTavolo = null;
      stato.annullaBase = fotoStatoApp();
      persisti();
      ridisegna();
    },
    // A.187: passaggio di livello anticipato. Il motivo è obbligatorio, i PX non cambiano, il giocatore non lo vede come PX
    // A.291 (lotto 225): la scadenza del vincolo di una Pietra di Luna, confermata dal Direttore (src/pietre-di-luna.js): l'unico punto in cui una pietra si svuota
    scadenzaPietra: (uid) => {
      const r = confermaScadenzaVincolo(stato.scelte.equipaggiamento, stato.sessione, uid, { dalDirettore: true });
      if (!r.ok) { stato.messaggioScheda = { tipo: 'attenzione', testo: r.motivo }; ridisegna(); return false; }
      const { scelte } = applicaModifica(stato.scelte, { equipaggiamento: r.voci }, dati);
      stato.scelte = scelte;
      stato.sessione = rigaStorico(r.sessione, r.riga);
      stato.messaggioScheda = { tipo: 'ok', testo: r.riga };
      persisti();
      ridisegna();
      return true;
    },
    concediLivello: ({ livello, motivo }) => {
      const m = String(motivo ?? '').trim();
      if (!m) return false;
      scriviCorrezioni(aggiungiCorrezione(correzioniAttuali(), nuovaCorrezione({ chiave: CHIAVE_CONCESSIONE, etichetta: `Passaggio al livello ${livello} concesso dal Direttore (i PX non cambiano)`, tipo: TIPO_CONCESSIONE, motivo: m, livello })));
      stato.messaggioScheda = { tipo: 'ok', testo: `Concesso il passaggio al livello ${livello}: il giocatore può salire.` };
      persisti();
      ridisegna();
      return true;
    },
    // A.187: nelle schede con un livello più dei PX, il Direttore sceglie «Annulla l'ultimo livello» (dopo aver visto le
    // scelte che si perdono) o «Tieni come concessione» (il motivo resta nel registro)
    annullaUltimoLivello: () => annullaLivello({ conferma: false }),
    scelteUltimoLivello: () => { try { return [descriviVoce(stato.livelli[stato.livelli.length - 1], stato.dati)].flat().map(String); } catch { return scelteDelLivello(stato.livelli[stato.livelli.length - 1]); } },
    // lotto 165 (02/11/2026): «Sposta i punti» dei Punti Abilità già spesi in un livello (src/ui/sposta-punti.js). La conferma
    // cambia le scelte: registraModificheMaster salva la copia del file di prima e scrive la riga, «Annulla» la rimette
    spostaPunti: {
      livelli: () => { try { return eventiConPunti(personaggio(), stato.dati).map((e) => e.livello); } catch { return []; } },
      apri: (livello) => apriSpostaPunti({
        personaggio: () => structuredClone(personaggio()),
        dati: stato.dati,
        applica: ({ bozza, decisioni, motivo }) => {
          const quando = new Date().toISOString();
          const prima = personaggio();
          const etichetta = descriviSpostamento(prima, bozza, { quando });
          if (!etichetta) return;
          const n = applicaSpostamento(prima, bozza, stato.dati, { quando, motivo, ...decisioni });
          // A.247: una forzatura oltre il limite lascia la sua riga nel registro, a parte da quella dello spostamento
          stato.masterEccezioni = descriviEccezioni(prima, n, stato.dati, { quando });
          stato.masterMotivo = motivo || null;
          stato.masterEtichetta = etichetta;
          stato.scelte = { ...stato.scelte, puntiAbilitaLiberi: n.creazione.puntiAbilitaLiberi, puntiDirettore: n.creazione.puntiDirettore ?? null };
          cambiaLivelli(n.livelli);
          stato.messaggioScheda = { tipo: 'ok', testo: `${etichetta}. Si annulla dal registro «Modifiche del master» (tab Identità).` };
          persisti();
          ridisegna();
        },
      }, livello),
    },
    // 13/10: il motivo scritto in una finestrella vale per la prossima modifica registrata (anche una scelta)
    motivoProssima: (motivo) => { stato.masterMotivo = motivo || null; },
    esci: () => { esciModalitaMaster(sessionStorage); stato.masterVisto = null; ridisegna(); },
  };
}

/**
 * Ridisegna la scheda. Con `mantieniScorrimento` (ogni modifica di un valore) la pagina resta dov'è: sul tablet il
 * ridisegno la riportava in cima a ogni tocco (src/ui/scorrimento.js).
 */
function renderScheda(opzioni = {}) {
  if (!opzioni.mantieniScorrimento) return renderSchedaInterna(opzioni);
  return conScorrimentoFisso(radice, () => renderSchedaInterna(opzioni));
}

function renderSchedaInterna({ mantieniScorrimento = false } = {}) {
  nascondiTooltip();
  // lotto 249: chi sta usando la scheda adesso, così ogni voce del diario del Direttore porta il nome senza che i
  // 32 punti di «Procedi comunque» debbano passarlo (src/avvisi-invio.js)
  impostaChiAvvisa(stato.scelte?.nome);
  const y = window.scrollY;
  const { dati } = stato;
  // Round collegato allo scontro (src/round-scontro.js): la sessione vista al Round dello scontro, in memoria; si
  // salva solo con la prossima modifica del giocatore
  if (stato.sessione) stato.sessione = sessioneVista();
  if (stato.roundFinale && (stato.roundFinale.id !== stato.id || (stato.sessione?.round ?? 1) >= stato.roundFinale.round)) stato.roundFinale = null;
  // le tab mostrano i valori effettivi con le condizioni della sessione; la stampa no
  const tab = preparaTab(personaggio(), dati, { sessione: stato.sessione });
  // quinta tab, solo con il calendario attivo (non tocca preparaTab: la stampa resta com'è)
  if (tab.tab.length && calendarioAttivo(stato.calendario)) tab.tab.push({ id: 'calendario', titolo: 'Calendario', contatore: testoNote(contaNote(stato.calendario)) });
  // gli otto tab fissi (docs/layout-sd.md): preparaTab non cambia, la stampa resta com'è
  if (tab.tab.length) tab.tab = tabFissi(tab.tab);
  // Talenti v1.0 (lotto 2): i posti vuoti li dice il riquadro «Da scegliere», non l'elenco degli errori
  const talentiDaScegliere = tab.errori ? restaDaScegliere(tab.errori) : false;
  if (tab.errori) tab.errori = tab.errori.filter((e) => !eSceltaTalento(e) && !eSceltaSuccessivaVuota(e) && !eIncantesimoFuoriRegola(e));
  document.title = `${stato.scelte.nome.trim() || 'Personaggio'} — Scheda · Mutant`;
  if (!tab.tab.length) {
    svuota(radice, h('section', { class: 'passo' },
      h('h1', {}, stato.scelte.nome.trim() || 'Personaggio'),
      h('p', { class: 'nota errore' }, 'La scheda non si può ancora calcolare: completa la creazione.'),
      h('button', { type: 'button', class: 'btn primario', onclick: () => vaiAlPasso(0) }, 'Continua la creazione')));
    return;
  }
  const massimi = massimiSessione(tab.scheda, stato.scelte, dati);
  // Se i massimi sono cambiati (nuovo livello, tabella modificata) i valori attuali si limitano,
  // senza riazzerarli; alla prima apertura la sessione si inizializza ai massimi.
  const primaApertura = !stato.sessione;
  const allineata = allineaSessione(stato.sessione, massimi);
  if (JSON.stringify(allineata) !== JSON.stringify(stato.sessione)) {
    stato.sessione = allineata;
    // la creazione appena finita (scheda aperta la prima volta, al 1° livello): gli incantesimi scelti vanno nello storico
    if (primaApertura && !stato.livelli.length) storicoVariazione({ creazione: { incantesimi: [] }, livelli: [] }, personaggio(), 'creazione');
    persisti();
  }
  // «Modifica master» (12/10/2026): la scheda aperta dal Tavolo con «Modifica master», sul PC del server
  const inMaster = modalitaMaster({ server: stato.cartella, daQuestoPc: stato.master, aperta: modalitaMasterDi(sessionStorage), id: stato.id });
  if (inMaster) registraModificheMaster(); else stato.masterVisto = null;
  const richiesta = ALIAS_TAB[stato.tab] ?? stato.tab;
  const attiva = tab.tab.some((t) => t.id === richiesta) ? richiesta : 'identita';
  const impostazioni = archivio.leggiImpostazioni();
  applicaSfondo(stato.sfondi.find((s) => s.id === impostazioni.sfondo)?.url ?? null);
  const schedaCreazione = calcolaScheda(stato.scelte, dati);
  const messaggio = stato.messaggioScheda;
  stato.messaggioScheda = null;

  // Ogni modifica di sessione salva subito e tiene da parte lo stato precedente per «Annulla».
  // lotto 244: la fotografia «di prima» e, appena l'azione sincrona ha finito (microtask), quella «di dopo»: se prima di premere «Annulla»
  // lo stato è diverso da quella di dopo, è successa un'altra cosa che il pulsante non sa annullare, e non annulla «quella di prima».
  const fotoStato = () => fotografia({ sessione: stato.sessione, calendario: stato.calendario, scelte: stato.scelte, livelli: stato.livelli });
  const ricordaPrecedente = (tipo = 'sessione') => {
    const snap = nuovoPrecedente({ sessione: stato.sessione, calendario: stato.calendario }, tipo);
    stato.precedenteTavolo = snap;
    queueMicrotask(() => { if (stato.precedenteTavolo === snap) chiudiPrecedente(snap, fotoStato()); });
    return snap;
  };
  /** Lo stato del pulsante, riletto adesso (la scheda lo chiede a ogni disegno e ai valori vivi). */
  const leggiAnnulla = () => statoAnnulla(stato.precedenteTavolo, stato.annullaBase, fotoStato(), { differenze: differenzeSessione, nomeStato });
  /** Un cambiamento che non è un'azione (memoria delle scelte di «Attacca!» e «Lancia!»): il riferimento lo segue. */
  const senzaAzione = () => { stato.annullaBase = sincronizzaRiferimento(stato.precedenteTavolo, stato.annullaBase, fotoStato()); };
  // Valori vivi (src/ui/vivi.js): PV e PM del personaggio e PM di un cristallo cambiano SENZA ridisegnare la scheda: si
  // aggiornano i soli nodi che li mostrano, così la pagina, il fuoco e la tastiera restano dove sono (tablet vero, 20/10/2026)
  const cambiaVivo = (nuova, chiavi) => {
    if (!nuova) return;
    ricordaPrecedente();
    stato.sessione = nuova;
    persisti();
    if (stato.ctxScheda) { stato.ctxScheda.sessione = nuova; stato.ctxScheda.puoAnnullareSessione = true; }
    aggiornaVivi([...chiavi, 'annullabile']);
  };
  const cambiaSessione = (nuova, { ridisegna = true } = {}) => {
    if (!nuova) return;
    ricordaPrecedente();
    stato.sessione = nuova;
    persisti();
    if (ridisegna) renderScheda({ mantieniScorrimento: true });
  };

  // `ctxScheda` resta in `stato`: una modifica di valore lo aggiorna e rilegge solo i nodi che lo mostrano (src/ui/vivi.js)
  const ctxScheda = {
    dati,
    tab,
    attiva,
    scelte: stato.scelte,
    livelli: stato.livelli,
    sessione: stato.sessione,
    massimi,
    penalita: penalitaSessione(stato.sessione, dati),
    posizione: impostazioni.posizioneTab,
    larghezza: impostazioni.larghezzaScheda,
    sfondi: stato.sfondi,
    sfondo: impostazioni.sfondo,
    ritrattoIntestazione: impostazioni.ritrattoIntestazione,
    filigrana: impostazioni.filigranaCorporazione,
    puoAnnullareSessione: leggiAnnulla().attivo,
    leggiAnnulla,
    // scheda aperta dalla plancia del Tavolo del Master: il pulsante per tornarci (src/ui/ritorno.js)
    tornaAlTavolo: arrivoDalTavolo(sessionStorage, stato.id) ? () => { tornaAlTavolo(sessionStorage); vai('#/tavolo'); } : null,
    // scheda aperta dalla mappa di battaglia: il pulsante grande per tornarci (src/ui/ritorno.js)
    tornaAllaMappa: arrivoDallaMappa(sessionStorage, stato.id) ? () => { const scena = tornaAllaMappa(sessionStorage); vai(`#/mappa/${scena}`); } : null,
    // pezzo 6: indicatore e avviso del collegamento, solo con il server della cartella
    collegamento: indicatoreCollegamento(stato.cartella, stato.collegamento.stato === 'collegato'),
    // verifica del 06/10/2026: dove sta la scheda (src/collegamento.js → statoSalvataggioMaster)
    salvataggioMaster: indicatoreSalvataggio(stato.id),
    // 25/10/2026: con il server della cartella i PX li cambia solo il Direttore (il server li protegge comunque)
    pxSoloDirettore: !!stato.cartella && !stato.master,
    avvisoMaster: stato.cartella && stato.collegamento.conflitto ? {
      differenze: differenzeSessione(stato.sessione, stato.collegamento.conflitto.sessione, nomeStato),
      ora: new Date(stato.collegamento.conflitto.mtime),
      // quale PG e quale file (bug del 04/10/2026): chi legge capisce se è davvero il suo
      nome: stato.collegamento.conflitto.nome ?? null,
      file: stato.collegamento.conflitto.file ?? null,
      // parte E (21/10/2026): il messaggio leggibile, «"Aiko" è stata modificata da … … fa»
      messaggio: messaggioConflittoVersione({
        nome: stato.collegamento.conflitto.nome, chi: stato.collegamento.conflitto.chi ?? 'master',
        quando: stato.collegamento.conflitto.quando ?? stato.collegamento.conflitto.mtime,
      }, stato.dati),
      conCoda: stato.collegamento.conflitto.inCoda ? conflittoConCoda({ conflitto: stato.collegamento.conflitto, righe: leggiCoda(chiaveCoda(archivio.carica(stato.id), stato.id)) }, stato.dati) : null,
      vedi: () => sceltaConflitto('vedi'),
      scarta: () => sceltaConflitto('scarta'),
      aggiorna: () => sceltaConflitto('aggiorna'),
      tieni: () => sceltaConflitto('tieni'),
    } : null,
    calendario: stato.calendario,
    // Round dello scontro (src/round-scontro.js): { id, nome, round, durate, effetti, partecipanti } o null
    roundScontro: stato.scontroPg,
    // lotto 175 (A.233): scena e capitolo del server, per gli usi «per scena» e «per capitolo»; null senza server
    momento: stato.momento ?? null,
    // bersagli di un incantesimo con durata, nel pannello «Lancia!»: gli altri partecipanti dello scontro
    partecipanti: stato.scontroPg?.partecipanti ?? [],
    spazioQuasiEsaurito: archivio.spazioQuasiEsaurito(),
    // A.108: i punti in eccesso bloccano la salita prima di tutto (si tolgono, poi si riassegna)
    // N2: avviso con «Procedi comunque» (riga nello storico); restano fermi creazione incompleta ed errori dei livelli
    // lotto 241: nell'avanzamento nessun controllo sulla distribuzione impedisce di salire: punti, Talenti da scegliere ed errori dei
    // livelli già acquisiti sono un avviso, con i numeri, e «Procedi comunque». Fermano solo la creazione incompleta e i PX (A.187)
    avvisoSalita: [permessoPx()?.avviso ?? null, avvisoPrimaDiSalire({ ...tab.scheda, errori: tab.errori ?? [] }, { talentiDaScegliere })].filter(Boolean).join('; ') || null,
    motivoNoSalita: permessoPx()?.motivo ?? null, // lotto 246: la creazione incompleta avvisa (sopra), non spegne
    // regole aggiornate (regole.json → regole_aggiornate): punti da completare e in eccesso
    avvisoRegole: dati.regole.regole_aggiornate?.punti_abilita ?? 'Regole aggiornate',
    avvisoMancanti: dati.regole.regole_aggiornate?.mancanti ?? null,
    // A.91: registro unico dei veicoli solo con il server; il PG si riconosce dal suo identificativo e dalla chiave
    server: Boolean(stato.cartella),
    chi: { pg: archivio.carica(stato.id)?.pg ?? null, chiave: chiavePersonaggio(stato.scelte?.nome ?? ''), nome: String(stato.scelte?.nome ?? '').trim() },
    messaggio: messaggio ?? (stato.salvataggioOk ? null : { tipo: 'errore', testo: testoSalvataggioFallito() }),
    passi: { background: 0, equipaggiamento: PASSO_EQUIPAGGIAMENTO },
    ui: stato.ui,
    // S1: il tasto MUTANT con il server solo sul PC del master
    marchio: mostraMarchio({ server: stato.cartella, daQuestoPc: stato.master }),
    // «Modifiche del master» (tab Identità): tutti lo leggono; in modalità master si annulla
    registroMaster: registroMaster(stato.scelte.correzioniMaster),
    master: inMaster ? azioniMaster() : null,
    // lotto 247: «Sposta i punti» non è più solo del Direttore. Il giocatore sposta i PROPRI punti già spesi dal suo
    // dispositivo: gli avvisi sono gli stessi (coi numeri, lotto 241), il blocco `puntiDirettore` non si tocca e di
    // quello che ha fatto resta una riga nello storico del personaggio, che il Direttore legge.
    spostaPuntiGiocatore: inMaster ? null : {
      livelli: () => { try { return eventiConPunti(personaggio(), stato.dati).map((e) => e.livello); } catch { return []; } },
      apri: (livello) => apriSpostaPunti({
        giocatore: true,
        personaggio: () => structuredClone(personaggio()),
        dati: stato.dati,
        applica: ({ bozza }) => {
          const quando = new Date().toISOString();
          const prima = personaggio();
          // «dal tuo dispositivo», non «PC»: a spostare è il giocatore, e la riga dello storico lo dice
          const etichetta = descriviSpostamento(prima, bozza, { quando, dove: 'dal tuo dispositivo' });
          if (!etichetta) return;
          const n = applicaSpostamento(prima, bozza, stato.dati, { quando, giocatore: true });
          stato.scelte = { ...stato.scelte, puntiAbilitaLiberi: n.creazione.puntiAbilitaLiberi };
          cambiaLivelli(n.livelli);
          registraStorico(etichetta);
          stato.messaggioScheda = { tipo: 'ok', testo: `${etichetta}. Resta nello storico del personaggio.` };
          persisti();
          // lotto 249: qui 'ridisegna' non esiste in questo contesto — era un ReferenceError che la pagina si mangiava,
          // e il pannello del giocatore restava aperto come se non fosse successo niente (lo ha trovato la prova nel
          // browser, non il test: dal 247 il salvataggio avveniva e il resto no)
          renderScheda({ mantieniScorrimento: true });
        },
      }, livello),
    },
    // A.187: il conto dei PX per il livello (nota in Identità e scelte del Direttore)
    livelloPx: infoLivelloPx(),
    // Talenti v1.0 (lotto 2): il riquadro «Da scegliere» (src/ui/talenti-scelta.js); i posti da postiTalenti, il conto unico
    talenti: contestoTalenti(inMaster),
    // Lotto 194: l'adeguamento delle Abilità (§8.3.1). Il pannello legge il file com'è adesso; la bozza è il numero
    // che il giocatore vede, non un'aggiunta a qualcosa di nascosto, così «−» torna indietro senza ricominciare.
    fileAdeguamento: () => fileDelPersonaggio(),
    bozzaAdeguamento: bozzaAdeguamentoDi(),
    azioni: {
      vaiTab,
      // Lotto 194: l'adeguamento delle Abilità, una scelta alla volta
      adeguamento: {
        punto: (nome, delta) => {
          const file = fileDelPersonaggio();
          const ap = adeguamentoAperto(file, dati);
          if (!ap) return;
          const bozza = bozzaAdeguamentoDi() ?? puntiDellEvento(file, ap.livello);
          impostaBozzaAdeguamento(assegnaAdeguamento(file, bozza, nome, delta, dati), ap);
          renderScheda({ mantieniScorrimento: true });
        },
        azzera: () => { impostaBozzaAdeguamento({}, adeguamentoAperto(fileDelPersonaggio(), dati)); renderScheda({ mantieniScorrimento: true }); },
        conferma: () => {
          const file = fileDelPersonaggio();
          const ap = adeguamentoAperto(file, dati);
          if (!ap) return;
          const bozza = bozzaAdeguamentoDi() ?? puntiDellEvento(file, ap.livello);
          const esito = confermaAssegnazione(file, bozza, dati);
          if (!esito.ok) { stato.messaggioScheda = { tipo: 'errore', testo: esito.motivo }; renderScheda({ mantieniScorrimento: true }); return; }
          stato.scelte = { ...esito.file.scelte, correzioniMaster: esito.file.correzioni_master ?? stato.scelte.correzioniMaster };
          stato.livelli = esito.file.livelli;
          impostaBozzaAdeguamento(null, ap);
          persisti();
          stato.messaggioScheda = { tipo: 'ok', testo: 'Adeguamento confermato: la scheda è quella nuova. La nota di prima resta, se qualcosa non torna.' };
          renderScheda({ mantieniScorrimento: true });
        },
      },
      // 08/10: «Muovi il PG sulla mappa» (riquadro «Scontro in corso»): la vista tablet della scena dello scontro, con il PG
      muoviSullaMappa: stato.scontroPg && chiaveCartellaAperta() ? () => vai(urlMuovi(chiaveCartellaAperta(), stato.scontroPg.id, stato.id)) : null,
      // A.136: in «Attacca!» la Corsa o lo Scatto del PG nel Round, dalla scena dello scontro
      movimentoMappa: stato.scontroPg && chiaveCartellaAperta() ? () => leggiMovimentoRound(stato.scontroPg.id, idPg(chiaveCartellaAperta())) : null,
      sali: saliDiLivello,
      completaPunti: () => vai(`#/p/${stato.id}/completa`),
      // A.108: «Togli» dell'evento scelto (di norma il primo in eccesso)
      togliPunti: (livello = null) => { stato.completa = { modo: 'togli', punti: {}, livello }; vai(`#/p/${stato.id}/togli`); },
      // A.107: correzione di un livello passato con la procedura di «Sali di livello»
      correggiLivello,
      annullaLivello,
      stampa: () => vai(`#/p/${stato.id}/stampa`),
      esporta: () => esporta(stato.scelte, stato.livelli, stato.sessione, stato.calendario, assicuraPg(stato.id)),
      modificaCreazione: (passo = 0) => vaiAlPasso(passo),
      nuovaSessione: () => {
        // A.259: gli usi dei Capolavori stanno sulle voci degli oggetti, non nella sessione: si rinnovano qui
        const capolavori = daRinnovareCapolavori(stato.scelte.equipaggiamento);
        if (!confirm(`Nuova sessione: PV e PM tornano ai massimi, Stati, Ferite e Affaticamento si azzerano, il Round torna a 1 senza Tecniche attive, gli usi «per sessione» tornano disponibili (A.233)${capolavori ? `, compres${capolavori === 1 ? 'o 1 Capolavoro' : `i ${capolavori} Capolavori`} (A.259)` : ''}. Note, Punti Eroe, Distintivi e gli altri usi restano. Procedere?`)) return;
        if (capolavori) stato.scelte = applicaModifica(stato.scelte, { equipaggiamento: rinnovaCapolavori(stato.scelte.equipaggiamento) }, stato.dati).scelte;
        cambiaSessione(nuovaSessione(stato.sessione, massimi));
        // lotto 244: i Capolavori rinnovati stanno nelle scelte (sulle voci degli oggetti): «Annulla» non li rimetterebbe com'erano
        if (capolavori) segnaNonAnnullabile(stato.precedenteTavolo, 'ha rinnovato l\u2019uso dei Capolavori degli oggetti, che questo pulsante non rimette');
        // lotto 196: «Nuova sessione» è il momento in cui la serata finisce, quindi è il momento dell'istantanea
        // dello stato per Marcello (src/ui/salvataggio.js). Non blocca e non avvisa: se la cartella non è impostata
        // lo dice il server nella sua finestra, una volta.
        mandaIstantanea('Nuova sessione');
      },
      // A.259: l'inventario come sta ADESSO. Il ctx della scheda si rifà a ogni disegno, ma una finestrella aperta
      // tiene quello di quando è stata aperta: senza questa lettura viva mostrerebbe un Capolavoro già usato come
      // ancora disponibile finché non si ricarica.
      equipaggiamentoOra: () => stato.scelte.equipaggiamento,
      // A.259 (Davide, 06/11/2026): un Capolavoro usato in una prova. Il segno va **sulla voce dell'oggetto**, così
      // resta anche se l'oggetto passa a un compagno: l'uso è dell'oggetto, non di chi lo porta.
      usaCapolavoro: (uid, prova) => {
        const r = usaCapolavoro(stato.scelte.equipaggiamento, uid, stato.dati, { quando: new Date().toISOString(), prova });
        if (r.errore) return { errore: r.errore };
        stato.scelte = applicaModifica(stato.scelte, { equipaggiamento: r.equipaggiamento }, stato.dati).scelte;
        persisti();
        renderScheda({ mantieniScorrimento: true });
        return { prova: r.prova };
      },
      annullaSessione: () => {
        // lotto 244: si ricontrolla al momento di premere. Solo l'ultima azione, solo se il pulsante sa rimetterla com'era; mai più indietro.
        const ora = leggiAnnulla();
        if (!ora.attivo) {
          // spento: non fa niente, ma dice perché (mai inerte in silenzio)
          if (!ora.vuoto) stato.messaggioScheda = { tipo: 'attenzione', testo: ora.motivo };
          renderScheda({ mantieniScorrimento: true });
          return;
        }
        ({ sessione: stato.sessione, calendario: stato.calendario } = stato.precedenteTavolo.prima);
        stato.precedenteTavolo = null;
        stato.annullaBase = fotoStato();
        persisti();
        renderScheda({ mantieniScorrimento: true });
      },
      varia: (campo, delta) => (['pvAttuali', 'pmAttuali'].includes(campo)
        ? cambiaVivo(variaSessione(stato.sessione, campo, delta, massimi), [campo])
        : cambiaSessione(variaSessione(stato.sessione, campo, delta, massimi))),
      imposta: (campo, valore) => cambiaSessione(modificaSessione(stato.sessione, { [campo]: valore }, massimi)),
      // A.163: «chiuso» e «contenuto riposto» di un Contenitore del Silenzio (src/schermatura.js)
      contenitore: (uid, campo) => cambiaSessione(commutaContenitoreSessione(stato.sessione, uid, campo, massimi)),
      // A.158: «Attiva» e «Termina» di un'arma a durata (CyberArma, src/attivazione-arma.js)
      attivaArma: (uid, uso, forza = false) => {
        const nuova = attivaArmaSessione(stato.sessione, uid, uso, massimi, { forza });
        if (!nuova) { stato.messaggioScheda = { tipo: 'attenzione', testo: 'Attivazione non possibile: controlla PM o cariche.' }; renderScheda({ mantieniScorrimento: true }); return; }
        cambiaSessione(nuova);
      },
      terminaArma: (uid) => {
        const n = terminaArmaSessione(stato.sessione, uid, massimi);
        if (!n) return;
        // lotto 261: dice che cosa si è tolto (la lama e i suoi bonus); i PM e le cariche spesi non tornano
        const arma = armiDellaScheda().find((x) => x.uid === uid);
        cambiaSessione(n);
        avviso(fraseTermina(arma), { tipo: 'ok', chiave: `lama-${uid}` });
      },
      // A.159: «−1» al contatore di Morente (nuove Ferite fuori scontro, o il master che lo scala a mano)
      scalaMorente: (n = 1) => {
        const nuova = scalaMorente(stato.sessione, n, massimi, dati);
        if (nuova) cambiaSessione(nuova);
      },
      // A.159: «Stabilizza» registra l'esito di una cura riuscita: si torna a Grave e il contatore si spegne
      stabilizza: () => {
        const nuova = stabilizzaMorente(stato.sessione, massimi);
        if (!nuova) return;
        cambiaSessione(nuova);
        stato.messaggioScheda = { tipo: 'ok', testo: dati.regole.ferite.morente?.stabilizza?.nota ?? 'Stabilizzato: si torna a Grave.' };
        renderScheda({ mantieniScorrimento: true });
      },
      // Lotto 193: la morte la **registra il Direttore**, non l'app, e si annulla. Il contatore esaurito
      // resta un avviso: un tocco sbagliato nel momento più teso della serata non può essere definitivo.
      registraMorte: async () => {
        const R = dati.regole.ferite.morente?.morte ?? {};
        const nome = stato.scelte?.nome || 'questo personaggio';
        const ok = await chiedi({ titolo: R.registra ?? 'Registra la morte', testo: (R.conferma ?? 'Registrare la morte di {nome}?').replace('{nome}', nome), si: R.registra ?? 'Registra', pericolo: true });
        if (!ok) return;
        cambiaSessione(registraMorte(stato.sessione, massimi, { da: stato.master ? 'Direttore' : null }));
        stato.messaggioScheda = { tipo: 'avviso', testo: R.nota ?? 'Morte registrata: si può annullare.' };
        renderScheda({ mantieniScorrimento: true });
      },
      annullaMorte: () => {
        const nuova = annullaMorte(stato.sessione, massimi);
        if (!nuova) return;
        cambiaSessione(nuova);
        stato.messaggioScheda = { tipo: 'ok', testo: 'Morte annullata: il personaggio torna com’era.' };
        renderScheda({ mantieniScorrimento: true });
      },
      commutaStato: (id) => cambiaSessione(commutaStato(stato.sessione, id, massimi)),
      condizioneOggetto: (uid) => cambiaSessione(commutaCondizioneOggetto(stato.sessione, uid, massimi)),
      // impianti attivabili (src/impianti.js): «Somministra», cartucce, «Attiva» dei chip; null = non si può
      impianto: (fn, motivo = null) => {
        const nuova = fn(modificaSessione(stato.sessione, {}, massimi));
        if (!nuova) { stato.messaggioScheda = { tipo: 'attenzione', testo: motivo ?? 'Azione non possibile.' }; renderScheda({ mantieniScorrimento: true }); return; }
        cambiaSessione(modificaSessione(nuova, {}, massimi));
      },
      // chip del Processore dalla nota «+4 se con il chip attivo» (tab Abilità): «Attiva» o «Termina»
      chip: (uid) => {
        const imp = impiantiAttivabili(stato.scelte.equipaggiamento, dati).find((x) => x.chip.some((c) => c.uid === uid));
        if (!imp) { stato.messaggioScheda = { tipo: 'attenzione', testo: 'Il chip conta solo con un Processore neurale di Abilità installato (Equipaggiamento §7.10).' }; renderScheda({ mantieniScorrimento: true }); return; }
        const st = statoProcessore(stato.sessione, imp, dati);
        const c = st.chip.find((x) => x.uid === uid);
        const nuova = c.acceso ? terminaChip(stato.sessione, imp) : attivaChip(stato.sessione, imp, uid, dati);
        if (!nuova) { stato.messaggioScheda = { tipo: 'attenzione', testo: `${c.nome}: ${c.motivo ?? 'non si può attivare'}.` }; renderScheda({ mantieniScorrimento: true }); return; }
        cambiaSessione(modificaSessione(nuova, {}, massimi));
      },
      // Talenti (docs/censimento-talenti.md): situazionali e interruttore globale
      talento: (chiave) => cambiaSessione(commutaTalento(stato.sessione, chiave, massimi)),
      bonusTalenti: () => cambiaSessione(commutaBonusTalenti(stato.sessione, massimi)),
      condizioneArma: (uid, id) => cambiaSessione(impostaCondizioneArma(stato.sessione, uid, id, massimi)),
      ripara: (uid, piNuovi, costo) => cambiaSessione(riparaOggetto(stato.sessione, uid, piNuovi, costo, massimi)),
      // pannello «Attacca!»: le scelte si ricordano senza diventare «l'ultima modifica» da annullare;
      // «Spara» sì, così «Annulla» lo copre
      ricordaAttacco: (uid, scelte) => {
        stato.sessione = modificaSessione(stato.sessione, { attacchi: { ...(stato.sessione?.attacchi ?? {}), [uid]: scelte } }, massimi);
        senzaAzione(); // la memoria delle scelte non è un'azione: non toglie l'annullo a quella di prima
        persisti();
        renderScheda({ mantieniScorrimento: true });
      },
      // granate da lancio: il colpo si scala dalla voce (Armamenti §7.20.3, src/sessione.js → consumaColpi)
      spara: (uid, munizioni) => cambiaSessione(consumaColpi(stato.sessione, uid, munizioni, massimi)),
      // ritocchi del 07/10: nello scontro aperto, «Attacca!» contro un nemico dello scontro con «Applica il danno»
      // (src/ui/attacco-pg.js); il bersaglio proposto dalla linea di tiro della mappa, se c'è
      controNemico: stato.scontroPg && stato.cartella ? (c, a, r) => bloccoControNemico(c, a, r, {
        scontro: stato.scontroPg, pg: { id: idPg(chiaveCartellaAperta()), nome: stato.scelte.nome.trim() || 'PG' },
        bersaglio: stato.sessione?.attacchi?.[a.uid]?.bersaglioScontro ?? null,
        aggiorna: () => aggiornaRoundScontro(),
      }) : null,
      // pannello «Lancia!»: come per l'attacco, le scelte si ricordano senza diventare l'ultima modifica
      ricordaLancio: (nome, scelte) => {
        stato.sessione = modificaSessione(stato.sessione, { lanci: { ...(stato.sessione?.lanci ?? {}), [nome]: scelte } }, massimi);
        senzaAzione();
        persisti();
        renderScheda({ mantieniScorrimento: true });
      },
      // «Lancia!»: PM spesi e, se l'incantesimo ha una durata, fra gli incantesimi in corso (src/durate-incantesimi.js); in
      // uno scontro il Round è quello del server al momento del lancio
      lancia: async (fonte, registrazione = null, forza = false, nome = null) => {
        if (stato.scontroPg && registrazione) { await aggiornaRoundScontro(); stato.sessione = sessioneVista(); }
        let nuova = spendiPmLancio(stato.sessione, fonte, massimi, { forza });
        // lotto 242: la Focalizzazione torna a zero (il livello resta: src/lancio.js → azzeraDopoIlLancio), nella stessa modifica (un «Annulla» rimette tutto)
        if (nuova && nome) nuova = azzeraDopoIlLancio(nuova, nome);
        if (nuova && registrazione) {
          const quando = calendarioAttivo(stato.calendario) ? momentoCalendario(stato.calendario, dati) : null;
          const con = registraIncantesimo(nuova, { ...registrazione, ...(quando ? { quando } : {}) }, dati);
          const interrotte = concentrazioniInterrotte(nuova, con);
          if (interrotte.length) avviso(`Concentrazione interrotta: ${interrotte.join(', ')} (si mantiene un solo incantesimo).`, { tipo: 'info' });
          nuova = modificaSessione(con, {}, massimi);
        }
        cambiaSessione(nuova);
      },
      // Magia §27: «Usa» di un Consumabile completato: un esemplare in meno nell'Inventario (§27.4) e, se l'effetto ha
      // una durata, fra gli incantesimi in corso come un lancio; in uno scontro solo le attivazioni in AzP
      // Magia §27.2: «Crea consumabile» registrato: crediti e PM personali scalati, il Consumabile creato nell'Inventario
      creaConsumabile: (piano, forza = false) => {
        const uid = `e${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
        const esito = applicaCreazione({ voci: stato.scelte.equipaggiamento, sessione: stato.sessione }, piano, massimi, uid, { forza });
        if (!esito) { avvisoErrore('Creazione non registrata: il piano ha ancora dei problemi.'); renderScheda({ mantieniScorrimento: true }); return; }
        const { scelte, avvisi } = applicaModifica(stato.scelte, { equipaggiamento: esito.voci }, dati);
        stato.scelte = scelte;
        stato.sessione = esito.sessione;
        stato.messaggioScheda = avvisi.length ? { tipo: 'attenzione', testo: avvisi.join(' ') }
          : { tipo: 'ok', testo: `${piano.creato ? `Creato: ${piano.voce.personalizzato.nome}.` : 'Nessun Consumabile creato.'} Spesi ${piano.crediti.toLocaleString('it-IT')} cr e ${piano.pm} PM; ${piano.ore} ore di lavoro.` };
        persisti();
        renderScheda({ mantieniScorrimento: true });
      },
      usaConsumabile: async (uid, registrazione = null, forza = false) => {
        if (stato.scontroPg && registrazione) { await aggiornaRoundScontro(); stato.sessione = sessioneVista(); }
        const nome = consumabiliMistici(stato.scelte.equipaggiamento, dati).find((x) => x.uid === uid)?.nome ?? 'consumabile';
        const esito = usaConsumabile(stato.scelte.equipaggiamento, uid, dati, { inScontro: !!stato.scontroPg, forza });
        if (!esito) { avvisoErrore('Consumabile non utilizzabile ora (nel deposito comune, oppure non si attiva in un Round).'); renderScheda({ mantieniScorrimento: true }); return; }
        const { scelte, avvisi } = applicaModifica(stato.scelte, { equipaggiamento: esito.voci }, dati);
        stato.scelte = scelte;
        if (registrazione) {
          const quando = calendarioAttivo(stato.calendario) ? momentoCalendario(stato.calendario, dati) : null;
          const con = registraIncantesimo(stato.sessione, { ...registrazione, ...(quando ? { quando } : {}) }, dati);
          const interrotte = concentrazioniInterrotte(stato.sessione, con);
          if (interrotte.length) avviso(`Concentrazione interrotta: ${interrotte.join(', ')} (si mantiene un solo incantesimo).`, { tipo: 'info' });
          stato.sessione = con;
        }
        stato.messaggioScheda = avvisi.length ? { tipo: 'attenzione', testo: avvisi.join(' ') }
          : { tipo: 'ok', testo: `Usato: ${nome}. ${esito.esaurito ? 'Era l’ultimo: esaurito.' : `Ne restano ${esito.rimasti}.`}` };
        persisti();
        renderScheda({ mantieniScorrimento: true });
      },
      // S9: un tiro fatto dalla scheda (toccando un valore): va negli «Ultimi tiri» del personaggio e, in uno scontro,
      // nel registro della plancia, così il master vede tutto (niente tiri nascosti)
      tiro: (riga, testoScontro) => {
        stato.sessione = aggiungiTiro(stato.sessione, riga);
        persisti();
        if (stato.scontroPg && testoScontro) rigaRegistro(testoScontro);
        renderScheda({ mantieniScorrimento: true });
      },
      // N2: riga nello storico del personaggio («procedi comunque: …», src/storico.js)
      storico: (testo) => { stato.sessione = rigaStorico(stato.sessione, testo); persisti(); renderScheda({ mantieniScorrimento: true }); },
      terminaIncantesimo: (uid) => cambiaSessione(modificaSessione(terminaIncantesimo(stato.sessione, uid), {}, massimi)),
      // Batteria Matrice (Magia §26.4) e Artefatti con attivazione a durata (Armamenti §7.24): modifiche annullabili
      ricaricaMatrice: (uid, ore, presso) => cambiaSessione(ricaricaMatrice(stato.sessione, uid, ore, presso, dati, massimi)),
      attivaArtefatto: (uid, pm, forza = false) => cambiaSessione(attivaArtefatto(stato.sessione, uid, pm, massimi, { forza })),
      usaArtefatto: (uid, pm, forza = false) => cambiaSessione(usaArtefatto(stato.sessione, uid, pm, massimi, { forza })),
      // lotto 173: attivazione lunga (Anello con Rigenerazione 9, src/attivazioni-lunghe.js); la riga va nello storico
      attivazioneLunga: (tipo, uid, att) => {
        const fn = { avvia: avviaAttivazione, completa: completaAttivazione, interrompi: interrompiAttivazione }[tipo];
        const r = fn?.(stato.sessione, uid, att, massimi, { quando: new Date().toISOString() });
        if (r && !r.errore) cambiaSessione(rigaStorico(r.sessione, r.riga));
      },
      // Tecniche Interiori (Giocatore §8.9.1, src/tecniche.js): ogni passo è una modifica annullabile
      // in uno scontro il Round è quello del server al momento dell'attivazione: si rilegge prima (vale l'ordine del server)
      attivaTecnica: async (id, opz) => {
        if (stato.scontroPg) { await aggiornaRoundScontro(); stato.sessione = sessioneVista(); }
        const nuova = attivaTecnicaSessione(stato.sessione, tab.scheda, id, dati, opz, massimi);
        if (!nuova) { avvisoErrore('Tecnica non attivata: il Round o i PM sono cambiati nel frattempo (una sola Tecnica per Round, §8.9.1).'); renderScheda({ mantieniScorrimento: true }); return; }
        cambiaSessione(nuova);
      },
      // con lo scontro il Round lo fa avanzare la plancia: il pulsante è disattivato (src/ui/tecniche.js)
      nuovoRound: () => {
        if (stato.scontroPg) return;
        const prima = stato.sessione;
        const dopo = nuovoRoundSessione(prima, massimi);
        const scadute = [...tecnicheScadute(prima, prima.round ?? 1, dopo.round, dati), ...lamaScaduta(prima, prima.round ?? 1, dopo.round)];
        if (scadute.length) avviso(`Round ${dopo.round}. Scadut${scadute.length === 1 ? 'a' : 'e'}: ${scadute.join(', ')}.`, { chiave: 'round-scheda' });
        cambiaSessione(dopo);
      },
      terminaTecnica: (id) => cambiaSessione(terminaTecnicaSessione(stato.sessione, id, massimi)),
      // Usi limitati di Talenti/vantaggi (27/10, src/usi-talenti.js): un tocco sul contatore, come le munizioni;
      // «scontro» lo passa la UI (ctx.roundScontro?.id), così si azzera da solo cambiando scontro.
      usaUnaVoltaTalento: (voce, momento, opzioni = {}) => cambiaSessione(usaUnaVoltaSessione(stato.sessione, voce, momento, massimi, opzioni)),
      azzeraUsoTalento: (chiave) => cambiaSessione(azzeraUsoSessione(stato.sessione, chiave, massimi)),
      // §1.8.3. Il pulsante resta acceso (non si blocca nessuno) ma **dice perché** quando il conto non torna:
      // prima non accadeva niente e non si leggeva niente, e il motivo stava nel solo `title`, che su un tablet
      // nessuno vede — un pulsante che finge, la riga di mezzo del lotto 246. Trovato dal ripasso del 250.
      convertiDistintivi: () => {
        const dopo = convertiDistintivi(stato.sessione, massimi);
        if (dopo) { cambiaSessione(dopo); return; }
        const s = stato.sessione ?? {};
        const perUno = massimi.distintiviPerPuntoEroe;
        avviso(Number(s.distintivi ?? 0) < perUno
          ? `Non basta: ${s.distintivi ?? 0} Distintivi su ${perUno} per 1 Punto Eroe (§1.8.3). Decide il master.`
          : `Punti Eroe già al massimo (${s.puntiEroe} su ${massimi.puntiEroe}): la conversione non si applica (§1.8.3). Decide il master.`);
      },
      // le note si salvano a ogni tasto; l'annullamento riporta al testo di prima della modifica
      inizioNote: () => ricordaPrecedente('note'),
      // calendario: ogni modifica (note, «Avanza», attivazione) salva ed è annullabile
      cambiaCalendario: (nuovo, { tab: vaiA = null } = {}) => {
        if (!nuovo) return;
        ricordaPrecedente();
        stato.calendario = nuovo;
        persisti();
        if (vaiA) return vaiTab(vaiA);
        renderScheda({ mantieniScorrimento: true });
      },
      // file del solo calendario (src/calendario.js → fileCalendario): l'export del personaggio non cambia
      esportaCalendario: () => {
        if (stato.calendario) scaricaFile(nomeFileCalendario(stato.scelte.nome), `${JSON.stringify(fileCalendario(stato.calendario, stato.scelte.nome), null, 2)}\n`);
      },
      // import: prima si legge e si controlla il file, poi un riquadro chiede conferma (ui.importaCalendario)
      leggiCalendario: async (file) => {
        stato.ui.importaCalendario = leggiFileCalendario(await file.text(), dati);
        renderScheda({ mantieniScorrimento: true });
      },
      confermaCalendario: () => {
        const r = stato.ui.importaCalendario;
        stato.ui.importaCalendario = null;
        if (!r?.ok) return renderScheda({ mantieniScorrimento: true });
        ricordaPrecedente();
        stato.calendario = r.calendario;
        persisti();
        vaiTab('calendario');
      },
      annullaImportCalendario: () => {
        stato.ui.importaCalendario = null;
        renderScheda({ mantieniScorrimento: true });
      },
      // ingranaggio: la prima attivazione chiede inizio e fascia (pannello); poi si accende e spegne
      calendarioAttivo: (attivo) => {
        if (attivo && !stato.calendario) {
          const oggi = new Date();
          const due = (n) => String(n).padStart(2, '0');
          stato.ui.attivaCalendario = { inizio: `${oggi.getFullYear()}-${due(oggi.getMonth() + 1)}-${due(oggi.getDate())}`, fascia: dati.regole.calendario.fasce[0].id };
          return renderScheda({ mantieniScorrimento: true });
        }
        ricordaPrecedente();
        stato.calendario = attivo ? attivaCalendario(stato.calendario, {}, dati) : disattivaCalendario(stato.calendario);
        persisti();
        if (attivo) return vaiTab('calendario');
        if (stato.tab === 'calendario') return vaiTab('identita');
        renderScheda({ mantieniScorrimento: true });
      },
      note: (testo) => {
        stato.sessione = modificaSessione(stato.sessione, { note: testo }, massimi);
        // la digitazione è un'unica azione: la fotografia l'ha scattata inizioNote, e il riferimento «di dopo» segue le battute
        if (stato.precedenteTavolo?.tipo === 'note' && stato.precedenteTavolo.dopo) stato.precedenteTavolo.dopo.sessione = stato.sessione;
        persisti();
      },
      // equipaggiamento: modificabile anche con livelli acquisiti (campo descrittivo della creazione)
      // progetti seguiti dal Direttore (src/progetti.js): elenco nuovo nei blocchi del master
      progetti: (lista) => {
        stato.scelte = { ...stato.scelte, progettiMaster: lista };
        persisti();
        renderScheda({ mantieniScorrimento: true });
      },
      // A.231: «Riconduci all'esemplare di Park»: la CyberArma che c'è diventa l'esemplare di partenza; solo in modalità master
      riconduciEsemplare: (uid) => {
        const inMaster = modalitaMaster({ server: stato.cartella, daQuestoPc: stato.master, aperta: modalitaMasterDi(sessionStorage), id: stato.id });
        const r = riconduciEsemplare(stato.scelte, uid, dati, { quando: new Date().toISOString(), master: !!inMaster });
        if (r.errore) { stato.messaggioScheda = { tipo: 'attenzione', testo: r.errore }; renderScheda({ mantieniScorrimento: true }); return; }
        stato.masterMotivo = `A.231: ${r.voce.esemplare.nome} — la CyberArma dell’inventario ricondotta all’esemplare recuperato, nessuna modifica eseguita`;
        const { scelte, avvisi } = applicaModifica(stato.scelte, { equipaggiamento: r.creazione.equipaggiamento }, dati);
        stato.scelte = scelte;
        stato.messaggioScheda = { tipo: avvisi.length ? 'attenzione' : 'ok', testo: avvisi.length ? avvisi.join(' ') : `Ricondotta: ${r.voce.esemplare.nome}.` };
        persisti();
        renderScheda({ mantieniScorrimento: true });
      },
      // «Consegna l'arma»: l'unico modo in cui il profilo modificato del progetto diventa disponibile; solo in modalità master
      consegnaArma: (id, opz = {}) => {
        const inMaster = modalitaMaster({ server: stato.cartella, daQuestoPc: stato.master, aperta: modalitaMasterDi(sessionStorage), id: stato.id });
        const r = consegnaArma(stato.scelte, id, dati, { ...opz, quando: new Date().toISOString(), master: !!inMaster, uid: `e${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}` });
        if (r.errore) { stato.messaggioScheda = { tipo: 'attenzione', testo: r.errore }; renderScheda({ mantieniScorrimento: true }); return; }
        const { scelte, avvisi } = applicaModifica(stato.scelte, { equipaggiamento: r.creazione.equipaggiamento }, dati);
        stato.scelte = { ...scelte, progettiMaster: r.creazione.progettiMaster };
        if (avvisi.length) stato.messaggioScheda = { tipo: 'attenzione', testo: avvisi.join(' ') };
        persisti();
        renderScheda({ mantieniScorrimento: true });
      },
      equipaggiamento: (voci) => {
        const { scelte, avvisi } = applicaModifica(stato.scelte, { equipaggiamento: voci }, dati);
        stato.scelte = scelte;
        if (avvisi.length) stato.messaggioScheda = { tipo: 'attenzione', testo: avvisi.join(' ') };
        persisti();
        renderScheda({ mantieniScorrimento: true });
      },
      // «Medita» (src/medita.js): il recupero dei PM (e, se scelto, il versamento nel cristallo con la conversione) in una modifica
      // annullabile sola, con una riga nel registro del personaggio; il conto lo ha già mostrato il pannello
      medita: (piano) => {
        const nuova = applicaMedita(stato.sessione, piano, massimi);
        cambiaSessione(rigaStorico(nuova, piano.registro));
        avviso(piano.registro, { tipo: 'ok' });
      },
      // Poteri: incantesimi liberi aggiunti o tolti a mano (src/incantesimi-a-mano.js); in modalità master la modifica entra
      // anche nel registro del master, e sempre una riga nello storico del personaggio
      incantesimiAMano: (lista, riga = null) => {
        const { scelte, avvisi } = applicaModifica(stato.scelte, { incantesimiAMano: lista }, dati);
        stato.scelte = scelte;
        if (riga) stato.sessione = rigaStorico(stato.sessione, rigaIncantesimi(riga.replace(/\.$/, ''), sorgenteIncantesimi()));
        stato.messaggioScheda = avvisi.length ? { tipo: 'attenzione', testo: avvisi.join(' ') } : riga ? { tipo: 'ok', testo: riga } : null;
        persisti();
        renderScheda({ mantieniScorrimento: true });
      },
      // Poteri (lotto 129 e 131): il giocatore toglie e sostituisce sempre i propri incantesimi, anche quelli presi con
      // un Talento (nella voce del livello), senza passare dal Direttore: la chiusura dei posti dei Talenti non li
      // riguarda e le quote restano un avviso (src/quote-incantesimi.js)
      togliIncantesimoScelto: (nome) => {
        const livelli = stato.livelli.map((v) => {
          if (!Array.isArray(v.incantesimi) || !v.incantesimi.includes(nome)) return v;
          const { incantesimi, ...resto } = v;
          const rimasti = incantesimi.filter((n) => n !== nome);
          return rimasti.length ? { ...resto, incantesimi: rimasti } : resto;
        });
        if (livelli.some((v, i) => v !== stato.livelli[i])) cambiaLivelli(livelli);
        const { scelte, avvisi } = applicaModifica(stato.scelte, { incantesimi: (stato.scelte.incantesimi ?? []).filter((n) => n !== nome) }, dati);
        stato.scelte = scelte;
        storicoIncantesimi(`Tolto ${nome}`);
        stato.messaggioScheda = avvisi.length ? { tipo: 'attenzione', testo: avvisi.join(' ') } : { tipo: 'ok', testo: `Tolto: ${nome}.` };
        persisti();
        renderScheda({ mantieniScorrimento: true });
      },
      // A.188: le regole valgono di nuovo (quote, famiglie, livello massimo): questo dice se la sostituzione è ammessa
      provaSostituzioneIncantesimo: (livello, vecchio, nuovo) => provaSostituzione(personaggio(), livello, vecchio, nuovo, dati),
      sostituisciIncantesimoLivello: (livello, vecchio, nuovo, { forza = false } = {}) => {
        const i = livello - 2;
        const voce = stato.livelli[i];
        if (!voce || !Array.isArray(voce.incantesimi) || !voce.incantesimi.includes(vecchio) || voce.incantesimi.includes(nuovo)) return false;
        const prova = provaSostituzione(personaggio(), livello, vecchio, nuovo, dati);
        if (!prova.ok && !forza) return false;
        storicoIncantesimi(`Sostituito ${vecchio} con ${nuovo}${!prova.ok ? ', forzato dal Direttore' : ''}`);
        const livelli = stato.livelli.map((v, k) => (k === i ? { ...v, incantesimi: v.incantesimi.map((n) => (n === vecchio ? nuovo : n)) } : v));
        cambiaLivelli(livelli);
        stato.messaggioScheda = { tipo: 'ok', testo: `Sostituito: ${vecchio} con ${nuovo}.` };
        persisti();
        renderScheda({ mantieniScorrimento: true });
        return true;
      },
      // tab Inventario (docs/layout-sd.md, pezzo 2): acquisto al tavolo, oggetto e crediti insieme
      compra: (voce, costo) => {
        const { scelte, avvisi } = applicaModifica(stato.scelte, { equipaggiamento: [...stato.scelte.equipaggiamento, voce] }, dati);
        stato.scelte = scelte;
        stato.sessione = variaSessione(stato.sessione, 'crediti', -costo, massimi);
        stato.messaggioScheda = avvisi.length ? { tipo: 'attenzione', testo: avvisi.join(' ') } : null;
        persisti();
        renderScheda({ mantieniScorrimento: true });
      },
      ridisegna: () => renderScheda({ mantieniScorrimento: true }),
      // tab Veicoli: i mezzi del personaggio (scelte.veicoli: copie locali senza server, riferimenti al registro con il server, A.91)
      veicoli: (lista, messaggio = null) => {
        const { scelte, avvisi } = applicaModifica(stato.scelte, { veicoli: lista }, dati);
        stato.scelte = scelte;
        stato.messaggioScheda = avvisi.length ? { tipo: 'attenzione', testo: avvisi.join(' ') } : messaggio ? { tipo: 'ok', testo: messaggio } : null;
        persisti();
        renderScheda({ mantieniScorrimento: true });
      },
      // tab Cibernetica, A.69 e A.70 (E&L del 05/10/2026): intervento su un impianto o Riabilitazione, con i crediti
      cibernetica: (modifica, costo = 0, messaggio = null) => {
        const { scelte, avvisi } = applicaModifica(stato.scelte, modifica, dati);
        stato.scelte = scelte;
        if (costo) stato.sessione = variaSessione(stato.sessione, 'crediti', -costo, massimi);
        stato.messaggioScheda = avvisi.length ? { tipo: 'attenzione', testo: avvisi.join(' ') } : messaggio ? { tipo: 'ok', testo: messaggio } : null;
        persisti();
        renderScheda({ mantieniScorrimento: true });
      },
      // tab Cibernetica: perdite annullate per errore e recuperi concessi dal Direttore (Giocatore §5.21)
      umanita: (blocco) => {
        stato.scelte = applicaModifica(stato.scelte, { umanita: blocco }, dati).scelte;
        persisti();
        renderScheda({ mantieniScorrimento: true });
      },
      // A.47: separa un esemplare danneggiato dal gruppo, con 1 PI in meno
      danneggiaEsemplare: (uid) => {
        const { voci, uid: nuovo } = separaEsemplare(stato.scelte.equipaggiamento, uid);
        if (!nuovo) return;
        stato.scelte = applicaModifica(stato.scelte, { equipaggiamento: voci }, dati).scelte;
        const m2 = massimiSessione(calcolaScheda(personaggio(), dati), stato.scelte, dati);
        stato.sessione = variaIntegrita(allineaSessione(stato.sessione, m2), nuovo, -1, m2);
        persisti();
        renderScheda({ mantieniScorrimento: true });
      },
      munizioni: (uid, campo, delta) => cambiaSessione(variaMunizioni(stato.sessione, uid, campo, delta, massimi)),
      ricarica: (uid, colpi = null, opz = {}) => cambiaSessione(ricaricaArma(stato.sessione, uid, massimi, colpi, opz)),
      togliCaricatore: (uid) => cambiaSessione(togliCaricatoreArma(stato.sessione, uid, massimi)),
      inserisciCaricatore: (uid, colpi) => cambiaSessione(inserisciCaricatoreArma(stato.sessione, uid, colpi, massimi)),
      riempiCaricatore: (uid, scelta) => cambiaSessione(riempiCaricatoreArma(stato.sessione, uid, scelta, massimi)),
      // A.245: i PI di una cella; a 0 PI è distrutta, esce dalle scorte utilizzabili e l'evento va nello storico
      variaPiCella: (uid, quale, delta, nome) => {
        const r = variaPiCellaArma(stato.sessione, uid, quale, delta, massimi);
        ricordaPrecedente(); // lotto 244: i PI di una cella sono un valore di sessione: si annullano come gli altri
        stato.sessione = r.sessione;
        if (r.distrutta) stato.sessione = rigaStorico(stato.sessione, `Cella distrutta (0 PI, A.245): ${nome ?? 'una cella'} — fuori dalle scorte utilizzabili, normalmente non riparabile.`);
        persisti();
        renderScheda({ mantieniScorrimento: true });
      },
      separaCella: (uid, scortaUid, nome) => {
        const r = separaCellaArma(stato.sessione, uid, scortaUid, 1, massimi);
        ricordaPrecedente();
        stato.sessione = r.sessione;
        if (r.cella) stato.sessione = rigaStorico(stato.sessione, `Cella danneggiata (A.245): ${nome ?? 'una cella'} separata dalla pila, ${r.cella.pi} PI.`);
        persisti();
        renderScheda({ mantieniScorrimento: true });
      },
      // A.215: la cella si toglie e si rimette; i caricatori si riempiono fuori dal combattimento
      togliCella: (uid) => cambiaSessione(togliCellaArma(stato.sessione, uid, massimi)),
      inserisciCella: (uid, scelta) => cambiaSessione(inserisciCellaArma(stato.sessione, uid, scelta, massimi)),
      riempiCaricatori: (uid) => cambiaSessione(riempiCaricatoriArma(stato.sessione, uid, massimi)),
      // A.135: carichini rapidi
      usaCarichino: (uid) => cambiaSessione(caricaDaCarichino(stato.sessione, uid, massimi)),
      preparaCarichino: (uid) => cambiaSessione(preparaCarichino(stato.sessione, uid, massimi)),
      // §7.20.3: granata da caricare in un lanciagranate (un tipo alla volta)
      // le granate della carica di partenza tornano nell'Inventario come munizione di riferimento (§7.8)
      scegliGranata: (uid, voceUid) => {
        const ritorno = granateDiPartenza(stato.sessione, uid, voceUid, massimi);
        if (!ritorno) { cambiaSessione(scegliGranata(stato.sessione, uid, voceUid, massimi)); return; }
        stato.sessione = scegliGranata(stato.sessione, uid, voceUid, massimi);
        stato.scelte = applicaModifica(stato.scelte, { equipaggiamento: restituisciGranate(stato.scelte.equipaggiamento, ritorno, `e${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, dati) }, dati).scelte;
        persisti();
        renderScheda({ mantieniScorrimento: true });
      },
      chroma: (uid, delta) => cambiaVivo(variaChroma(stato.sessione, uid, delta, massimi), [`chroma:${uid}`]),
      integrita: (uid, delta) => cambiaSessione(variaIntegrita(stato.sessione, uid, delta, massimi)),
      // riserva di un NEC (Equipaggiamento §5.4): ore, usi o Lx
      nec: (chiave, delta) => cambiaSessione(variaNec(stato.sessione, chiave, delta, massimi)),
      // ricarica con un trasformatore (Equipaggiamento §5.4.6): tampone, CEC di prelievo e cariche trasferite
      trasformatore: (az) => cambiaSessione(ricaricaConTrasformatore(stato.sessione, az, massimi)),
      puntiEsperienza: (valore) => {
        stato.scelte = applicaModifica(stato.scelte, { puntiEsperienza: valore }, dati).scelte;
        persisti();
        renderScheda({ mantieniScorrimento: true });
      },
      posizione: (valore) => {
        archivio.salvaImpostazioni({ ...archivio.leggiImpostazioni(), posizioneTab: valore });
        renderScheda({ mantieniScorrimento: true });
      },
      larghezza: (valore) => {
        archivio.salvaImpostazioni({ ...archivio.leggiImpostazioni(), larghezzaScheda: valore });
        renderScheda({ mantieniScorrimento: true });
      },
      sfondo: (valore) => {
        archivio.salvaImpostazioni({ ...archivio.leggiImpostazioni(), sfondo: valore });
        renderScheda({ mantieniScorrimento: true });
      },
      ritrattoIntestazione: (valore) => {
        archivio.salvaImpostazioni({ ...archivio.leggiImpostazioni(), ritrattoIntestazione: valore });
        renderScheda({ mantieniScorrimento: true });
      },
      filigrana: (valore) => {
        archivio.salvaImpostazioni({ ...archivio.leggiImpostazioni(), filigranaCorporazione: valore });
        renderScheda({ mantieniScorrimento: true });
      },
    },
  };
  stato.ctxScheda = ctxScheda;
  svuota(radice, ...renderTab(ctxScheda));
  if (mantieniScorrimento) window.scrollTo(0, y);
}
