// Tavolo del Master, pezzo 1 (docs/tavolo-direttore.md): la plancia dei PG in sola lettura, rotta
// #/tavolo, solo con il server della cartella (server.mjs). Il master sceglie quali personaggi di
// personaggi/ sono «al tavolo» (selezione salvata sul server, tavolo/sessione.json); per ognuno conta il
// file più recente. Le schede si rileggono ogni pochi secondi, solo se il file è cambiato; i valori e
// le provenienze sono quelli di calcolaScheda (src/tavolo.js → vistaPlancia).
import { testoConBlocchiMaster, conCircostanzaMandata, senzaCircostanza, senzaCircostanzeDelloScontro, statoContestoMaster, RIGA_CARTA_NON_MASTER } from '../correzioni-master.js';
import { chiediCircostanza } from './master.js';
import { procediComunque } from '../storico.js';
import { arAttuale } from '../forme-nemico.js';
import { h, svuota } from './dom.js';
import { pulsanteSchermoIntero } from './schermo-intero.js';
import { pulsanteAvvisi, pannelloAvvisi } from './avvisi-direttore.js';
import { infoValore, nascondiTooltip } from './tooltip.js';
import { iconaPagina } from './immagini.js';
import { riempimento } from '../interfaccia.js';
import { togliRound, roundRimasti } from '../morente.js';
import { vistaPlancia, testoConSessione, sessioneDaFile, pgDaAggiungere } from '../tavolo.js';
import { riallinea, alRound, terminaDurate, collegamentoScontro, durateCarta, testoDurata } from '../round-scontro.js';
import { rigaDurate } from './durate.js';
import { ultimiPerPersonaggio, ultimiPerPg, chiaveDaFile, nomiCheSiConfondono } from '../cartella.js';
import { elencoCartella, leggiCartella, leggiCartellaConRevisione, scriviCartella, creaInCartella, leggiMomento, leggiAvanzamenti } from './cartella.js';
import { conAvanzamentoTablet } from '../avanzamento-tablet.js';
import { gruppoMomento } from './momento-plancia.js';
import { apriColpo, specDaFormula } from './colpo.js';
import { tira } from '../tiri.js';
import { apriAttaccoNemico } from './attacco-nemico.js';
import { apriLancioNemico } from './lancio-nemico.js';
import { attacchiDi, difeseNemico } from '../nemico-attacco.js';
import { statiConImplicati } from '../condizioni.js';
import { testoColpo } from '../danno.js';
import { colpoSuNemico } from '../colpo-nemico.js';
import { perditeDovute, applicaPerdita, registraPeriodico, togliPeriodici, allineaPeriodici, periodicoDi, pvDopoPerdita } from '../periodici.js';
import { pannelloScontro, leggiScontroAperto, leggiScontro, salvaScontro, scegliReimposta, chiediIniziativa, leggiMovimentoRound } from './scontro.js';
import { pannelloBestiario, elencoNemici, cartaNemico } from './nemici.js';
// Galleria (N1, 13/10/2026): le immagini da mostrare ai giocatori con un tocco
import { pannelloGalleria, fasciaGalleria, leggiGalleria, nascondiATutti } from './galleria.js';
// PX della partita (A.161): calcolatore e archivio del Direttore, solo sul PC del master
import { pannelloPx, leggiPx, salvaPx, patchPgAssegnazione, dbIniziale } from './px-partita.js';
import { creaArchivioPx, testoSalvataggio } from '../px-archivio.js';
import { deltaAssegnazione, passaggiDiLivello, frasePassaggio, partitaAssegnata, migraGiocatoriAPgStabile, fileDelGiocatore } from '../px-partita.js';
import { chiudi as chiudiScontro, cambiaMusica, diTurno, ordineIniziativa, registraIniziative, senzaIniziativaNuovi, avanti, indietro, anteprimaIndietro, reimpostaIniziativa, reimpostaIniziativaDi, dadoIniziativa, registraColpo, registraAttaccoDescritto, annullaUltimoColpo, registraAttacco, avvisoLimiteAttacco, registraLancioNemico, righeNuove, riduciNemico, confermaRegimeNemico, aggiungiNemici, registraRiga, cambiaStatoNemico } from '../scontro.js';
import { vociBestiario } from '../nemici.js';
import { creaCustode } from './ridisegno.js';
import { avviso, avvisoErrore } from './avvisi.js';
import { apriCreaNemico, apriDaBestiario } from './crea-nemico.js';
import { apriPreparazione, iniziaBozzaDallaMappa } from './preparazione.js';
import { riquadroCollega, leggiRete } from './collega.js';
import { leggiDispositivi } from './dispositivi-tavolo.js';
import { leggiAvvioVuoto, fasciaCartellaVuota } from './cartella-vuota.js';
import { cartaVeicoloPlancia } from './veicoli.js';
import { stessaChiave } from '../veicoli-registro.js';
import { elencoVeicoli, aggiornaVeicolo } from './veicoli-registro.js';
import { statoScene, pannelloScene, apriElencoScene } from './mappa/scene.js';
import { riapriScontro, leggiScontriChiusi } from './riapri-scontro.js';
import { scontriInCorso } from '../mappa/stato-scene.js';
import { elencoScene, leggiScena, salvaScena } from './mappa/api.js';
import { nuovaScena, idScena, collegaAScontro, nomeLibero } from '../mappa/scena.js';
import { semplicePredefinita } from '../mappa/semplice.js';
import { apri as apriFinestrella } from './finestrella.js';
import { mostraCarta } from './mappa/canale.js';
import { linkGuidaMappa } from './guida.js';
import { cartaDallaMappa, arrivoDallaMappa, tornaAllaMappa } from './ritorno.js';
import { scegliImmagineNemico, impostaImmagineNemico } from './immagine-nemico.js';
import { chiediTesto, chiedi } from './finestrella.js';
import { pulsanteSalvaSessione, pulsanteSpegni, pulsanteMandaStato } from './salvataggio.js';
import { senzaFerite } from '../senza-ferite.js';

const INTERVALLO_MS = 3000;
/** Carta con la chiave del suo token (data-pezzo): la mappa di battaglia la cerca al clic sul token (src/ui/mappa/canale.js). */
// 08/10: gruppi richiudibili delle mini-schede nella pagina del Tavolo, aperti o chiusi su questo PC
const GRUPPI_CARTE = 'mutant-tavolo-gruppi';
const leggiGruppi = () => { try { return JSON.parse(localStorage.getItem(GRUPPI_CARTE) ?? '{}') ?? {}; } catch { return {}; } };
const scriviGruppo = (chiave, aperto) => { try { localStorage.setItem(GRUPPI_CARTE, JSON.stringify({ ...leggiGruppi(), [chiave]: aperto })); } catch { /* solo per questa volta */ } };
const conPezzo = (el, chiave, volo = null) => {
  if (el?.dataset) el.dataset.pezzo = chiave;
  // 08/10: nella mappa, «In volo» anche dalla carta (src/ui/mappa/pagina.js → comandoVolo)
  const v = volo?.(chiave);
  if (v && el?.append) {
    el.append(h('div', { class: 'carta-volo' },
      h('button', { type: 'button', role: 'switch', 'aria-checked': String(v.attivo), class: `interruttore-mappa${v.attivo ? ' acceso' : ''}`, title: v.sa ? `Sa volare: Passo in volo ${v.passo} Q` : 'Il volo lo concede una capacità, un Incantesimo o un Artefatto (Giocatore §5.2.3)', onclick: () => v.cambia() },
        h('span', { class: 'interruttore-mappa-pallino', 'aria-hidden': 'true' }), `In volo: ${v.attivo ? 'sì' : 'no'}${v.sa && !v.attivo ? ' (sa volare)' : ''}`)));
  }
  return el;
};
const numero = (n) => (n < 0 ? `−${-n}` : String(n));
/** Nome di un partecipante dello scontro (fonte di una perdita periodica), o null se non c'è. */
const nomePartecipante = (s, id) => (id ? (s?.partecipanti ?? []).find((p) => p.id === id)?.nome ?? null : null);

async function leggiSelezione() {
  try {
    const r = await fetch('api/tavolo', { cache: 'no-store' });
    return r.ok ? (await r.json()).personaggi ?? [] : [];
  } catch {
    return [];
  }
}

async function scriviSelezione(personaggi) {
  const r = await fetch('api/tavolo', { method: 'PUT', body: JSON.stringify({ personaggi }), headers: { 'Content-Type': 'application/json' } });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).errore ?? `errore ${r.status}`);
  return (await r.json()).personaggi;
}

/**
 * Disegna la plancia in `radice` e avvia l'aggiornamento periodico.
 * @param ctx { dati, azioni: { personaggi(), apri(remoto), mappa(id), tornaMappa?(id) }, soloCarta?: () => chiave }
 *   soloCarta (mappa di battaglia, difetto 2 del 06/10/2026): la plancia disegna solo la carta del pezzo indicato
 *   («partecipante:pg:<chiave>», «partecipante:<id>», «veicolo:<id>»), con «Colpito» e i suoi pulsanti, per il pannello
 *   accanto alla mappa; il resto (aggiornamento, salvataggi, «Colpito») è lo stesso della plancia.
 * @returns {() => void} ferma l'aggiornamento (uscendo dalla plancia)
 */
export function renderTavolo(radice, ctx) {
  const stato = {
    elenco: [], // file della cartella (server)
    selezione: [], // nomi «al tavolo»
    viste: new Map(), // file → vista calcolata (al Round dello scontro, se il PG è in uno scontro aperto)
    testi: new Map(), // file → testo letto, per ricalcolare la vista quando cambia il Round dello scontro
    errori: new Map(), // file → messaggio
    ultimo: null, // ms dell'ultimo aggiornamento riuscito
    errore: null,
    sceltaAperta: false,
    attivo: true,
    // pezzo 2: scontro aperto (server, scontri/), avviso dopo un conflitto di revisione, registro aperto
    scontro: null,
    avvisoScontro: null,
    registroAperto: false,
    bozza: null,
    // pezzo 3: bestiario (nemici/ sul server), validato a ogni lettura
    bestiario: [],
    firmaBestiario: null,
    bestiarioAperto: false,
    bozzaNemici: null,
    // mappa di battaglia (lotto 2, docs/battlemap/piano.md): elenco delle scene, letto quando si apre
    // 08/10: nella pagina del Tavolo la sezione delle mappe è aperta di partenza
    scene: statoScene({ aperto: !ctx.inMappa }),
    // «Collega i giocatori»: indirizzi della rete (server.mjs → /api/rete), riquadro aperto finché non lo si chiude
    rete: null,
    // 21/10/2026, parte B: dispositivi (tablet) collegati e il loro abbinamento (src/dispositivi.js), per
    // «Tablet e personaggi scelti» dentro «Collega i giocatori»; solo sul PC del master
    dispositivi: null,
    firmaDispositivi: null,
    collegaAperto: !ctx.inMappa,
    // 12/10: cartella dei personaggi vuota all'avvio (server.mjs → /api/avvio)
    avvioVuoto: null,
    // Galleria (N1): indice di galleria/ (schede e immagine mostrata), filtro e ricerca della tab
    galleria: null,
    // PX della partita (A.161): archivio px/px.json (solo master) e stato della tab
    db: null,
    firmaPx: null,
    uiPx: { vista: 'partita', selezione: null },
    firmaGalleria: null,
    uiGalleria: { categoria: null, cerca: '', inCorso: false },
    // A.105: registro unico dei veicoli (veicoli/ sul server), stato dei pannelli «Colpito» delle carte
    veicoli: [],
    scontriChiusi: [],
    firmaVeicoli: null,
    uiVeicoli: {},
  };

  // salva una modifica dello scontro; con una revisione vecchia (altra finestra) ricarica quello attuale
  // dopo il salvataggio riuscito la conferma dell'azione: le righe nuove del registro (src/ui/avvisi.js); gli
  // errori (conflitto di revisione, server spento) in rosso
  const salva = async (nuovo, { conferme = true } = {}) => {
    const prima = stato.scontro;
    try {
      const r = await salvaScontro(nuovo);
      if (r.conflitto !== undefined) {
        stato.scontro = r.conflitto?.stato === 'aperto' ? r.conflitto : null;
        stato.avvisoScontro = 'Lo scontro è stato cambiato in un’altra finestra: ho ricaricato lo stato attuale. Ripeti l’ultima azione se serve ancora.';
        avvisoErrore(`Non salvato: ${stato.avvisoScontro}`);
      } else {
        stato.avvisoScontro = r.scontro.stato === 'chiuso' ? `«${r.scontro.nome}» chiuso e archiviato in scontri/archivio/.` : null;
        stato.scontro = r.scontro.stato === 'aperto' ? r.scontro : null;
        const righe = conferme ? righeNuove(prima, r.scontro) : [];
        // Round collegato (src/round-scontro.js): i file dei PG seguono lo scontro (inizio, Stati scaduti, fine)
        seguiScontro(prima, r.scontro);
        // difetto del test del 07/10: l'Iniziativa non si tira da sola; a chi entra senza (avvio dello scontro, «Inizia»
        // dalla bozza, nemici e partecipanti aggiunti dopo) la chiede la finestra «Iniziativa», solo in questa finestra
        const nuovi = senzaIniziativaNuovi(prima, r.scontro);
        if (nuovi.length) setTimeout(() => iniziativaUi(nuovi), 0);
        // − e + dei PV e dei PM: un avviso per nemico, che si aggiorna ai clic successivi
        for (const x of righe.filter((y) => y.chiave)) avviso(x.testo, { chiave: x.chiave });
        const altre = righe.filter((y) => !y.chiave).map((y) => y.testo);
        if (r.scontro.stato === 'chiuso') altre.push(stato.avvisoScontro);
        if (altre.length) avviso(altre);
      }
      disegna();
      return r.conflitto === undefined;
    } catch (e) {
      stato.avvisoScontro = `Scontro non salvato: ${e.message}`;
      avvisoErrore(`${stato.avvisoScontro}. Controlla che la finestra di avvia-server.bat sia aperta.`);
      disegna();
      return false;
    }
  };
  // Round collegato fra scheda e tavolo (richiesta di Marcello del 03/10, src/round-scontro.js): la plancia scrive
  // nel file del PG solo in tre momenti, con la revisione e un nuovo tentativo se il giocatore ha appena salvato:
  // all'inizio dello scontro le durate in corso passano sul Round dello scontro; quando un nuovo Round chiude la durata
  // di uno Stato del PG, lo Stato si toglie; alla fine dello scontro la sessione passa al Round finale, e la scheda
  // riprende il suo contatore da lì con le durate ancora attive. Fra un momento e l'altro la scheda legge il Round
  // dello scontro e non scrive nulla.
  const aggiornaPg = async (chiave, fn) => {
    const r = ultimiPerPersonaggio(stato.elenco).get(chiave);
    if (!r) return null;
    for (let tentativo = 0; tentativo < 3; tentativo++) {
      try {
        const { testo, mtime } = await leggiCartellaConRevisione(r.file);
        const { testo: nuovo, sessione } = sessioneDaFile(testo, fn, ctx.dati);
        if (nuovo) await scriviCartella(r.file, nuovo, { mtime });
        return sessione;
      } catch (e) {
        if (!e.conflitto) { avvisoErrore(`Scheda di ${chiave.replace(/-/g, ' ')} non aggiornata: ${e.message}`); return null; }
      }
    }
    avvisoErrore(`Scheda di ${chiave.replace(/-/g, ' ')} non aggiornata: è cambiata tre volte di fila. Riprova.`);
    return null;
  };
  // «Modifica master» (12/10/2026): la plancia cambia i blocchi del master nel file di un PG (bonus di circostanza),
  // con la revisione e un nuovo tentativo se il giocatore ha appena salvato
  const aggiornaBlocchiMaster = async (chiave, fn) => {
    const r = ultimiPerPersonaggio(stato.elenco).get(chiave);
    if (!r) return false;
    for (let tentativo = 0; tentativo < 3; tentativo++) {
      try {
        const { testo, mtime } = await leggiCartellaConRevisione(r.file);
        const nuovo = testoConBlocchiMaster(testo, fn);
        if (nuovo) await scriviCartella(r.file, nuovo, { mtime });
        return !!nuovo;
      } catch (e) {
        if (!e.conflitto) { avvisoErrore(`Scheda di ${chiave.replace(/-/g, ' ')} non aggiornata: ${e.message}`); return false; }
      }
    }
    avvisoErrore(`Scheda di ${chiave.replace(/-/g, ' ')} non aggiornata: è cambiata tre volte di fila. Riprova.`);
    return false;
  };
  // S11: il master manda un bonus o malus di circostanza a un PG; lo toglie lui, o «Fine scontro» se è solo per lo scontro
  ctx.master = ctx.master === true;
  // 13/10: la testata dice sempre se questo è il PC del master; se non lo è, perché e che cosa fare
  ctx.statoMaster = ctx.statoMaster ?? statoContestoMaster({ server: true, daQuestoPc: ctx.master, pingMaster: ctx.master });
  ctx.mandaCircostanza = async (v, r) => {
    const R = ctx.dati.regole.circostanza;
    if (!R) return;
    const scontro = stato.scontro?.stato === 'aperto' ? { id: stato.scontro.id, nome: stato.scontro.nome } : null;
    const scelta = await chiediCircostanza({ nome: v.nome, R, scontro });
    if (!scelta) return;
    const fatto = await aggiornaBlocchiMaster(chiaveDaFile(r.file), (b) => conCircostanzaMandata(b, { valore: scelta.valore, categorie: scelta.categorie, nota: scelta.nota, scontro: scelta.soloScontro ? scontro?.id ?? null : null }));
    if (fatto) { avviso(`Bonus di circostanza mandato a ${v.nome}: lo vede nelle «Condizioni attive», con «dal master».`, { tipo: 'ok' }); await aggiorna(); }
  };
  ctx.togliCircostanzaMaster = async (v, r, id) => { if (await aggiornaBlocchiMaster(chiaveDaFile(r.file), (b) => senzaCircostanza(b, id))) await aggiorna(); };
  const seguiScontro = async (prima, dopo) => {
    const pg = (dopo?.partecipanti ?? []).filter((p) => p.tipo === 'pg');
    if (!pg.length) return;
    const nuovo = dopo.stato === 'aperto' && (!prima || prima.id !== dopo.id);
    const fine = dopo.stato === 'chiuso' && prima?.stato === 'aperto';
    if (nuovo) for (const p of pg) await aggiornaPg(p.chiave, (x) => riallinea(x, dopo.round));
    else if (fine) {
      // S11: i bonus del master «solo per questo scontro» si tolgono da soli
      for (const p of pg) await aggiornaBlocchiMaster(p.chiave, (b) => senzaCircostanzeDelloScontro(b, dopo.id));
      // le durate rimaste si leggono dalle sessioni appena scritte nei file
      const ancora = [];
      for (const p of pg) {
        const sessione = await aggiornaPg(p.chiave, (x) => alRound(x, dopo.round));
        if (sessione) ancora.push(...durateCarta(sessione, null, ctx.dati).map((d) => `${p.nome}: ${testoDurata(d)}`));
      }
      if (ancora.length) avviso(`Durate ancora attive nelle schede, che riprendono il loro contatore dal Round ${dopo.round}: ${ancora.join('; ')}. «Termina le durate» le chiude.`, { tipo: 'info', durata: 9000 });
    } else if (prima && dopo.stato === 'aperto' && dopo.round > prima.round) {
      // Stati dei PG la cui durata è finita con il nuovo Round (Giocatore §5.18): si tolgono dalla scheda
      const restano = new Set(dopo.durate.map((d) => `${d.partecipante}|${d.stato}`));
      for (const p of pg) {
        const finiti = prima.durate.filter((d) => d.partecipante === p.id && !restano.has(`${d.partecipante}|${d.stato}`)).map((d) => d.stato);
        if (finiti.length) await aggiornaPg(p.chiave, (x) => ({ ...x, statiAttivi: (x.statiAttivi ?? []).filter((y) => !finiti.includes(y)) }));
      }
    } else if (prima && dopo.stato === 'aperto' && dopo.round < prima.round) {
      // «Indietro» oltre il cambio di Round (07/10): gli Stati dei PG la cui durata torna in corso rientrano nella scheda
      const cerano = new Set(prima.durate.map((d) => `${d.partecipante}|${d.stato}`));
      for (const p of pg) {
        const tornati = dopo.durate.filter((d) => d.partecipante === p.id && !cerano.has(`${d.partecipante}|${d.stato}`)).map((d) => d.stato);
        if (tornati.length) await aggiornaPg(p.chiave, (x) => ({ ...x, statiAttivi: [...new Set([...(x.statiAttivi ?? []), ...tornati])] }));
      }
    } else return;
    await aggiorna(true);
  };
  // Perdite periodiche degli Stati (Giocatore §5.15 Sanguinamento, §5.18 Incendiato e Avvelenato;
  // src/periodici.js). La plancia le applica da sé quando il turno arriva alla fonte, al massimo una volta
  // per Round: per un nemico i PV stanno nello scontro, per un PG nel suo file, scritto con la revisione
  // come le durate. Il campo `ultimo` della perdita rende l'applicazione idempotente, così due «Avanti» in
  // due finestre non la contano due volte. A 0 PV serve una Prova: si segnala e non si applica nulla.
  // bersagli dello scontro con i loro Stati attivi, per l'allineamento delle perdite periodiche
  const bersagliPeriodici = (alTavolo) => [
    ...alTavolo.filter((r) => !r.mancante && stato.viste.get(r.file)?.completa).map((r) => {
      const v = stato.viste.get(r.file);
      return { bersaglio: `pg:${v.chiaveCartella}`, nome: v.nome, tipo: 'pg', chiave: v.chiaveCartella, stati: (v.stati ?? []).map((s) => s.id) };
    }),
    ...nemiciInScontro().map((p) => ({ bersaglio: p.id, nome: p.nome, tipo: 'nemico', stati: p.stati ?? [] })),
  ];
  let periodiciInCorso = false;
  const applicaPeriodici = async () => {
    if (periodiciInCorso || !stato.scontro) return;
    // Stato periodico non più attivo (fermato con Medicina, un Incantesimo, o spento): la perdita si chiude;
    // Stato attivo senza una perdita registrata (messo a mano dalla scheda o sulla carta): serve il valore
    const ultimi = ultimiPerPersonaggio(stato.elenco);
    const alTavolo = stato.selezione.map((k) => ultimi.get(k) ?? { mancante: k });
    const { daRegistrare, daChiudere } = allineaPeriodici(stato.scontro, bersagliPeriodici(alTavolo), ctx.dati);
    if (daChiudere.length) {
      periodiciInCorso = true;
      try {
        for (const p of daChiudere) await modifica((x) => togliPeriodici(x, p.bersaglio, [p.stato], undefined, ctx.dati));
      } finally { periodiciInCorso = false; }
    }
    for (const d of daRegistrare) {
      avviso(`${d.nomeStato} di ${d.nome} è attivo ma non toglie PV: manca il valore. Usa «Sanguinamento» nella barra degli Stati periodici (§5.15).`, { chiave: `periodico-manca-${d.bersaglio}-${d.stato}`, tipo: 'info' });
    }
    const dovute = perditeDovute(stato.scontro, ctx.dati);
    if (!dovute.length) return;
    periodiciInCorso = true;
    try {
      for (const d of dovute) {
        // Incendiato e i veleni hanno una formula: il valore lo tira l'app, e la riga del registro lo dice
        let valore = d.valore;
        let tiro = null;
        if (valore === null && d.formula) {
          const spec = specDaFormula(d.formula);
          if (!spec) { avvisoErrore(`${d.nomeStato} di ${d.nome}: formula «${d.formula}» non riconosciuta, applicala a mano.`); continue; }
          tiro = { valore: tira(spec).tiro.valore, origine: 'app' };
          valore = tiro.valore;
        }
        if (!Number.isInteger(valore) || valore < 1) { avvisoErrore(`${d.nomeStato} di ${d.nome}: manca il valore della perdita.`); continue; }
        if (d.tipo === 'nemico') {
          await modifica((x) => applicaPerdita(x, { ...d, valore, tiro }, null, undefined, ctx.dati));
          continue;
        }
        // PG: i PV stanno nel suo file. Si legge, si scrive, poi si registra la perdita nello scontro.
        const r = ultimiPerPersonaggio(stato.elenco).get(d.chiave);
        if (!r) { avvisoErrore(`${d.nomeStato} di ${d.nome}: scheda non trovata in personaggi/, applicala a mano.`); continue; }
        let pv = null;
        try {
          const { testo, mtime } = await leggiCartellaConRevisione(r.file);
          const v = vistaPlancia(testo, ctx.dati, r.file);
          pv = { pvPrima: v.pv.attuali, pvDopo: pvDopoPerdita(v.pv.attuali, valore) };
          // §5.15: già a 0 PV non si tolgono PV, serve la PS di Tempra: la riga del registro la chiede
          if (pv.pvPrima > 0) await scriviCartella(r.file, testoConSessione(testo, { pvAttuali: pv.pvDopo }, ctx.dati), { mtime });
        } catch (e) {
          avvisoErrore(`${d.nomeStato} di ${d.nome}: PV non aggiornati (${e.message}). Riprovo al prossimo Round.`);
          continue;
        }
        await modifica((x) => applicaPerdita(x, { ...d, valore, tiro }, pv, undefined, ctx.dati));
      }
    } finally {
      periodiciInCorso = false;
    }
    await aggiorna(true);
  };
  // «Termina le durate»: chiude le Tecniche in corso di tutti i PG al tavolo (durate rimaste dopo uno scontro)
  const terminaTutte = async (pgConDurate) => {
    const nomi = [...pgConDurate.map((v) => v.nome), ...((stato.scontro?.effetti ?? []).length ? ['nemici nello scontro'] : [])];
    if (!(await chiedi({ titolo: 'Terminare tutte le durate in corso?', testo: nomi.join(', '), si: 'Termina' }))) return;
    for (const v of pgConDurate) await aggiornaPg(v.chiaveCartella, terminaDurate);
    // incantesimi dei nemici nello scontro
    if ((stato.scontro?.effetti ?? []).length) await modifica((x) => registraRiga({ ...x, effetti: [] }, 'Durate degli incantesimi dei nemici terminate dal master.'));
    avviso(`Durate terminate: ${nomi.join(', ')}.`);
    await aggiorna(true);
  };

  // le modifiche si mettono in fila: ognuna parte dallo scontro salvato dalla precedente (clic rapidi su − e +)
  let coda = Promise.resolve(true);
  const modifica = (fn) => {
    coda = coda.then(async () => {
      if (!stato.scontro) return false;
      let nuovo;
      try { nuovo = fn(stato.scontro); } catch (e) { stato.avvisoScontro = e.message; avvisoErrore(e.message); disegna(); return false; }
      if (nuovo === stato.scontro) return true;
      return salva(nuovo);
    });
    const esito = coda;
    // perdite periodiche degli Stati (§5.15, §5.18): si controllano dopo ogni modifica dello scontro, fuori
    // dalla coda (applicaPeriodici usa a sua volta modifica, e dentro la coda si bloccherebbe con sé stessa)
    esito.then(() => applicaPeriodici()).catch(() => {});
    return esito;
  };

  // il ridisegno periodico non chiude le tendine né toglie il focus ai campi in uso (src/ui/ridisegno.js)
  const custode = creaCustode(radice, { ridisegna: () => disegna() });
  // mappa di battaglia: plancia aperta dalla mappa («Apri nella plancia»): la carta da mostrare e la scena a cui tornare
  // lotto 6: dentro la barra della mappa (ctx.inMappa) la plancia è tutta, senza titolo né «Torna alla mappa»
  let cartaDaMostrare = ctx.soloCarta || ctx.inMappa ? null : cartaDallaMappa(sessionStorage);
  const scenaDiRitorno = () => (ctx.soloCarta || ctx.inMappa ? null : arrivoDallaMappa(sessionStorage));
  // vista del PG al Round dello scontro in cui si trova (durate di Tecniche e incantesimi finite: niente effetti)
  const roundDi = (v) => (v?.chiaveCartella ? collegamentoScontro(stato.scontro, v.chiaveCartella)?.round ?? null : null);
  const vistaAlRound = (file, testo) => {
    const v = vistaPlancia(testo, ctx.dati, file);
    const round = v.completa ? roundDi(v) : null;
    return round ? vistaPlancia(testo, ctx.dati, file, round) : v;
  };
  const allineaViste = () => {
    for (const [file, v] of stato.viste) {
      if (!v?.completa || !stato.testi.has(file) || (roundDi(v) ?? null) === (v.roundVista ?? null)) continue;
      try { stato.viste.set(file, vistaAlRound(file, stato.testi.get(file))); } catch { /* resta la vista di prima */ }
    }
  };
  const disegna = () => {
    allineaViste();
    if (!stato.attivo) return;
    nascondiTooltip();
    const foto = custode.fotografa();
    const ultimi = ultimiPerPersonaggio(stato.elenco);
    const alTavolo = stato.selezione.map((k) => ultimi.get(k) ?? { mancante: k });
    if (ctx.soloCarta) {
      svuota(radice, h('section', { class: 'plancia plancia-carta-sola' }, cartaSola(ctx.soloCarta(), ultimi, alTavolo)));
      custode.ripristina(foto);
      return;
    }
    const ritorno = scenaDiRitorno();
    // i pezzi della plancia, gli stessi a pagina intera e nella barra della mappa (ritocchi del 06/10: a gruppi)
    const aggiornato = h('span', { class: 'nota plancia-aggiornato', 'aria-live': 'polite' }, stato.errore ?? testoAggiornato(stato.ultimo));
    const btnChi = h('button', { type: 'button', class: `btn${stato.sceltaAperta ? ' primario' : ''}`, 'aria-expanded': String(stato.sceltaAperta), onclick: () => { stato.sceltaAperta = !stato.sceltaAperta; disegna(); } }, 'Chi è al tavolo');
    const btnAggiungi = h('button', { type: 'button', class: 'btn', title: 'Sceglie uno o più file JSON di «SALVA PG», li controlla come «Importa», li scrive in personaggi/ senza mai sovrascrivere e li mette al tavolo', onclick: () => sceltaFile.click() }, 'Aggiungi PG al tavolo');
    const btnEsempi = h('button', { type: 'button', class: 'btn', title: 'Copia i personaggi e i nemici d’esempio del repo (esempi/) nelle cartelle del server; non sovrascrive mai un file già presente', onclick: caricaEsempi }, 'Carica esempi');
    // richiesta di Marcello del 03/10: bozze di scontro e nemici dal Bestiario, anche senza scontro aperto
    const btnPrepara = h('button', { type: 'button', class: 'btn', title: 'Bozze di scontro: nemici, quanti, note, difficoltà; «Inizia» le apre e chiede l’Iniziativa', onclick: preparaScontro }, 'Prepara scontro');
    const btnCrea = h('button', { type: 'button', class: 'btn', title: 'Procedura guidata dal Bestiario (base, grado, moduli), oppure tutto a caso', onclick: () => creaNemico() }, 'Crea nemico');
    const btnPersonaggi = h('button', { type: 'button', class: 'btn', title: 'L’elenco dei personaggi', onclick: () => ctx.azioni.personaggi() }, 'Personaggi');
    // A.118: i fogli dei PG al tavolo e i veicoli del gruppo una volta sola
    const btnStampaGruppo = ctx.azioni.stampaGruppo ? h('button', { type: 'button', class: 'btn', title: 'Stampa dei personaggi al tavolo; i veicoli del gruppo una volta sola, in fondo (A.118)', onclick: () => ctx.azioni.stampaGruppo() }, 'Stampa del gruppo') : null;
    // i pezzi della plancia nella barra della mappa (ritocchi del 06/10: a gruppi; lì le scene stanno già nel gruppo
    // «Mappa» e la guida nel pannello «?»)
    const azioniPlancia = h('div', { class: 'riga-azioni' },
      // lotto 6: la plancia a pagina intera resta, con «Torna alla mappa»
      ctx.inMappa ? h('button', { type: 'button', class: 'btn', title: 'La plancia a pagina intera, con «Torna alla mappa»', onclick: () => ctx.azioni.planciaIntera() }, 'Plancia intera') : null,
      aggiornato, btnChi, btnAggiungi, sceltaFile, btnEsempi, btnPrepara, btnCrea, btnPersonaggi,
      // 08/10: salvataggio completo (zip, Drive, ntfy), anche dalla mappa
      pulsanteSalvaSessione());
    /**
     * Testata della pagina del Tavolo (09/10, Marcello): pulsanti in gruppi con un'etichetta piccola, come la barra
     * della mappa; ogni gruppo non si spezza, i gruppi vanno a capo interi; «Sessione» in fondo a destra.
     */
    const gruppoTesta = (etichetta, classe, ...pulsanti) => h('div', { class: `plancia-gruppo ${classe}`, role: 'group', 'aria-label': etichetta },
      h('span', { class: 'plancia-gruppo-etichetta' }, etichetta), ...pulsanti);
    const guida = linkGuidaMappa('Guida della mappa');
    guida.className = 'btn'; // un pulsante come gli altri (apre la guida in una scheda nuova)
    const testataGruppi = () => h('div', { class: 'plancia-gruppi' },
      gruppoTesta('Tavolo', 'gruppo-tavolo', btnChi, btnAggiungi, sceltaFile, btnPersonaggi, btnStampaGruppo),
      gruppoTesta('Gioco', 'gruppo-gioco', btnPrepara,
        h('button', { type: 'button', class: 'btn', title: 'Scene della mappa di battaglia: nuova, apri, rinomina, duplica, archivia', onclick: () => apriElencoScene(stato.scene, disegna) }, 'Mappa'),
        guida),
      gruppoTesta('Nemici', 'gruppo-nemici', btnCrea, btnEsempi),
      // lotto 175 (A.233): «Nuova scena» e «Nuovo capitolo», solo sul PC del Direttore, sempre con conferma e «Annulla»
      ctx.master ? gruppoMomento({ momento: stato.momento, dati: ctx.dati, gruppo: gruppoTesta, dopo: (m) => { stato.momento = m; disegna(); },
        testiAlTavolo: () => alTavolo.filter((r) => r.file && stato.testi.has(r.file)).map((r) => ({ file: r.file, testo: stato.testi.get(r.file) })) }) : null,
      gruppoTesta('Sessione', 'gruppo-sessione', pulsanteSalvaSessione(), pulsanteMandaStato(), pulsanteSpegni()));
    const esitoEsempi = stato.esitoEsempi ? h('p', { class: 'riquadro attenzione', role: 'status' }, stato.esitoEsempi) : null;
    // 08/10: nel riquadro anche l'elenco «Tablet collegati» dei PG al tavolo (stesso dato dell'elenco dell'Iniziativa)
    const iniz = (n) => String(n ?? '?').split(/\s+/).filter(Boolean).map((x) => x[0]).join('').slice(0, 2).toUpperCase();
    const tabletPg = alTavolo.filter((r) => r.file).map((r) => {
      const v = stato.viste.get(r.file);
      const chiave = chiaveDaFile(r.file);
      const nome = v?.nome ?? chiave.replace(/-/g, ' ');
      return { chiave, nome, ritratto: v?.ritratto ?? null, iniziali: iniz(nome), collegato: (stato.tablet ?? []).some((k) => stessaChiave(k, chiave)),
        nelloScontro: (stato.scontro?.partecipanti ?? []).some((p) => p.tipo === 'pg' && stessaChiave(p.chiave, chiave)) };
    });
    const collega = riquadroCollega(stato.rete, {
      aperto: stato.collegaAperto, onToggle: (v) => { stato.collegaAperto = v; },
      tablet: { pg: tabletPg, chiama: stato.scontro ? (p) => chiamaTablet(p) : null, aiuto: { attuale: stato.aiutoMaster?.chiave ?? null, rendi: stato.scontro?.stato === 'aperto' ? (p) => rendiAiuto(p) : null, revoca: (p) => revocaAiuto(p) } },
      // 21/10/2026, parte B: solo sul PC del master (l'API rifiuta gli altri comunque)
      // dopo una correzione si rilegge subito (non si aspetta il giro da 3 secondi): altrimenti l'elenco
      // mostrerebbe per un momento l'abbinamento di prima
      dispositivi: ctx.master ? { elenco: stato.dispositivi, schede: ultimiPerPg(stato.elenco), ridisegna: async () => { await aggiornaDispositivi(); disegna(); } } : null,
    });
    const scelta = stato.sceltaAperta ? sceltaAlTavolo(stato, ultimi, async (nuova) => {
      try {
        stato.selezione = await scriviSelezione(nuova);
        avviso(`Al tavolo: ${stato.selezione.length ? stato.selezione.map((k) => k.replace(/-/g, ' ')).join(', ') : 'nessuno'}.`, { chiave: 'al-tavolo' });
      } catch (e) { avvisoErrore(`Selezione non salvata: ${e.message}`); }
      await aggiorna(true);
    }) : null;
    const stScontro = Object.assign(stato, { pgAlTavolo: alTavolo.map((r) => stato.viste.get(r.file)).filter((v) => v?.completa) });
    const azScontro = { modifica, crea: (s) => salva(s), prepara: () => preparaScontro(), ridisegna: disegna, annullaColpo, indietro: indietroUi, reimposta: (id) => reimpostaUi(id), chiediIniziativa: () => iniziativaUi(null), centra: ctx.inMappa?.centra ? (p) => ctx.inMappa.centra(`partecipante:${p.id}`, ctx.inMappa?.volo ?? ctx.volo) : null, attacca: (p) => attacca(p, alTavolo),
      // fase 2, lotto 7: tablet dei giocatori collegati e campanellino
      tablet: { collegati: stato.tablet ?? [], chiama: (p) => chiamaTablet(p) },
      riapri: ctx.master ? (c) => riapriDalTavolo(c.id, c.nome, 'dall’elenco degli scontri chiusi') : null };
    const cartePg = alTavolo.length
      ? h('div', { class: 'plancia-griglia' }, alTavolo.map((r) => (r.mancante ? cartaMancante(r.mancante)
        : stato.viste.get(r.file) ? conPezzo(cartaPg(ctx, stato.viste.get(r.file), r, turnoDi(r), colpitoPg, durateDi(stato.viste.get(r.file)), roundDi(stato.viste.get(r.file))), `partecipante:pg:${chiaveDaFile(r.file)}`, ctx.inMappa?.volo ?? ctx.volo) : cartaErrore(r, stato.errori.get(r.file)))))
      : h('p', { class: 'vuoto' }, 'Nessun personaggio al tavolo: sceglili con «Chi è al tavolo».');
    const carteNemici = nemiciInScontro().length
      ? h('div', { class: 'plancia-griglia' }, nemiciInCarta().map((p) => conPezzo(cartaNemico(ctx, p, { modifica, scontro: stato.scontro, durate: durateNemico(p), diTurnoOra: diTurno(stato.scontro)?.id === p.id, onColpito: () => colpitoNemico(p), onAttacca: () => attacca(p, alTavolo), onLancia: (i) => lancia(p, i, alTavolo), onRiduci: (v) => modifica((x) => riduciNemico(x, p.id, v)), onRegime: (k, r) => modifica((x) => confermaRegimeNemico(x, p.id, k, r, new Date())), onImmagine: () => immagineNemico(p) }), `partecipante:${p.id}`, ctx.inMappa?.volo ?? ctx.volo)))
      : null;
    const scene = pannelloScene(ctx, stato.scene, { ridisegna: disegna, apri: (id) => ctx.azioni.mappa(id), riapri: ctx.master ? (v) => riapriDalTavolo(v.collegamento.scontro, v.nome, `dalla scena «${v.nome}»`) : null, riapribili: new Set((stato.scontriChiusi ?? []).map((c) => c.id)), scontroAperto: stato.ultimo ? (stato.scontro?.id ?? null) : undefined });
    // Galleria (N1): la stessa tab nella barra della mappa e nella pagina del Tavolo
    const galleria = pannelloGalleria(ctx, Object.assign(stato.uiGalleria, { indice: stato.galleria, errore: stato.erroreGalleria ?? null }), {
      ridisegna: () => { stato.galleria = stato.uiGalleria.indice ?? stato.galleria; stato.firmaGalleria = null; disegna(); },
    });
    const fascia = fasciaGalleria(ctx, stato.galleria, { nascondi: nascondiGalleria, vai: () => (ctx.inMappa?.vaiAlGruppo ? ctx.inMappa.vaiAlGruppo('galleria') : document.querySelector('.galleria-pannello')?.scrollIntoView({ behavior: 'smooth', block: 'start' })) });
    // PX della partita (A.161): la tab, solo sul PC del master e non dentro la mappa
    const px = (ctx.master && !ctx.inMappa && stato.db) ? pannelloPx(ctx, {
      db: stato.db, dati: ctx.dati, uiPx: stato.uiPx, pxGiocatori: pxGiocatori(), livelliPg: livelliPg(),
      // 20/10: un personaggio una volta sola nel menu (prima c'erano tutti i file datati: tre o quattro copie per PG)
      schede: ultimiPerPg(stato.elenco), scontri: stato.scontro ? [stato.scontro] : [],
      // 21/10/2026, parte C: righe non migrate da pgFile a pgStabile (il file non c'è più nell'elenco)
      pxNonMigrati: stato.pxNonMigrati ?? [],
      salvataggio: testoSalvataggio(archivioPx.stato),
    }, { salva: salvaPxDb, ridisegna: disegna, assegna: assegnaPx }) : null;
    const bestiario = pannelloBestiario(ctx, stato.bestiario, {
      aperto: stato.bestiarioAperto,
      onToggle: (v) => { stato.bestiarioAperto = v; },
      salvato: async (n) => { avviso(`Tipo di nemico salvato: ${n?.nome ?? ''} (nemici/${n?.id ?? '…'}.json).`); stato.firmaBestiario = null; await aggiornaBestiario(); disegna(); },
      procedura: (n) => creaNemico(n),
    });
    // ritocchi del 06/10: nella barra della mappa la plancia si divide nei gruppi dei segnalibri (src/ui/mappa/pagina.js)
    const S = ctx.inMappa?.sezioni;
    if (S) {
      // difetto 4 del collaudo del lotto 7: l'Iniziativa è quella dello scontro della scena, non per forza quello aperto
      const c = ctx.inMappa.collegamento?.() ?? null;
      const riquadro = (titolo, testo) => h('section', { class: 'riquadro scontro-pannello' }, h('h2', {}, titolo), h('p', { class: 'nota' }, testo));
      svuota(S.iniziativa, h('div', { class: 'plancia plancia-in-mappa' },
        c?.bozza ? h('section', { class: 'riquadro scontro-pannello' }, h('h2', {}, 'Scontro non ancora iniziato'),
          h('p', { class: 'nota' }, `La scena è collegata alla bozza «${c.nomeBozza ?? c.bozza}»: l’ordine d’Iniziativa compare quando lo scontro inizia.`),
          stato.scontro ? h('p', { class: 'nota' }, `È già aperto lo scontro «${stato.scontro.nome}»: chiudilo con «Fine scontro» prima di iniziarne un altro.`) : null,
          h('button', { type: 'button', class: 'btn primario', spento: stato.scontro && `È già aperto lo scontro «${stato.scontro.nome}»: chiudilo con «Fine scontro» prima di iniziarne un altro.`, title: 'Inizia scontro: come «Inizia» della bozza; poi la finestra «Iniziativa». La bozza resta per rigiocarlo', onclick: () => iniziaDallaMappa(c.bozza) }, 'Inizia scontro'))
          : !c?.scontro ? riquadro('Nessuno scontro collegato', 'Collega la scena a uno scontro o a una bozza dal gruppo «Mappa».')
            : c.scontro !== stato.scontro?.id ? riquadro('Lo scontro della scena non è aperto', stato.scontro ? `È aperto un altro scontro («${stato.scontro.nome}»): collega la scena a quello dal gruppo «Mappa», o chiudilo.` : 'Lo scontro collegato è chiuso: collega la scena a un altro scontro o a una bozza dal gruppo «Mappa».')
              : pannelloScontro(ctx, stScontro, azScontro, 'iniziativa')));
      svuota(S.pg, h('div', { class: 'plancia plancia-in-mappa' }, cartePg, sezioneVeicoli()));
      svuota(S.nemici, h('div', { class: 'plancia plancia-in-mappa' }, carteNemici ?? h('p', { class: 'vuoto' }, stato.scontro ? 'Nessun nemico nello scontro: aggiungili da «Scontro».' : 'Nessuno scontro aperto.')));
      if (S.galleria) svuota(S.galleria, h('div', { class: 'plancia plancia-in-mappa' }, galleria));
      svuota(S.scontro, h('div', { class: 'plancia plancia-in-mappa' },
        h('header', { class: 'plancia-testa' }, azioniPlancia), esitoEsempi, scelta,
        pannelloScontro(ctx, stScontro, azScontro, 'gestione'), barraDurate(alTavolo), barraPeriodici(alTavolo), collega, bestiario));
      svuota(S.mappa, h('div', { class: 'plancia plancia-in-mappa' }, scene));
      custode.ripristina(foto);
      return;
    }
    svuota(radice, h('section', { class: `plancia${ctx.inMappa ? ' plancia-in-mappa' : ''}` },
      // aperta dalla mappa: un pulsante grande per tornare alla scena, allo zoom e alla posizione di prima
      ritorno ? h('button', { type: 'button', class: 'btn primario btn-torna-mappa', onclick: () => { tornaAllaMappa(sessionStorage); ctx.azioni.mappa(ritorno); } }, '← Torna alla mappa') : null,
      ctx.inMappa ? h('header', { class: 'plancia-testa' }, azioniPlancia)
        : h('header', { class: 'plancia-testa plancia-testa-gruppi' },
          h('div', { class: 'riga-titolo' }, h('a', { class: 'marchio marchio-in-linea', href: '#/', title: 'Elenco dei personaggi' }, 'Mutant'),
            h('h1', { class: 'titolo-con-stemma' }, iconaPagina('combattimento', '96', { classe: 'badge-pagina', lato: 40 }), 'Tavolo del Master'),
            aggiornato,
            // lotto 249: il tocco del diario del Direttore, nella riga che c'è già (0 px in più): un tocco e un
            // contatore, mai un pannello sempre aperto (src/ui/avvisi.js)
            pulsanteAvvisi(() => pannelloAvvisi()),
            // lotto 166: schermo intero accanto al titolo (src/ui/schermo-intero.js); nella plancia dentro la mappa c'è quello della mappa
            pulsanteSchermoIntero()),
          testataGruppi()),
      // 13/10: la riga che dice sempre se questo è il PC del master (prima i pulsanti sparivano in silenzio)
      ctx.inMappa ? null : rigaStatoMaster(),
      // 12/10: «Non trovo personaggi in questa cartella», con il percorso in uso e i salvataggi
      ctx.inMappa ? null : fasciaCartellaVuota(stato.avvioVuoto),
      // 12/10: lo scontro in corso in cima, ben visibile, con «Apri la mappa e continua lo scontro»
      ctx.inMappa ? null : testaInCorso(),
      // N1: quando un'immagine è ai giocatori, la fascia in testa al Tavolo
      ctx.inMappa ? null : fascia,
      esitoEsempi,
      ctx.inMappa ? null : h('p', { class: 'nota' }, 'Sola lettura: i valori sono quelli delle schede in personaggi/, ricalcolati con le regole attuali. Per cambiarli si apre il personaggio (clic sulla mini-scheda).'),
      scelta,
      // 08/10 (Marcello): in cima «Scontro» e accanto «Collega i giocatori»; poi durate e perdite del Round, le mappe
      // (aperte), veicoli e bestiario; in fondo le mini-schede di PG e nemici, in gruppi richiudibili (si usano poco qui)
      h('div', { class: 'plancia-riga-scontro' }, pannelloScontro(ctx, stScontro, azScontro), collega),
      barraDurate(alTavolo),
      barraPeriodici(alTavolo),
      scene,
      galleria,
      ctx.inMappa ? null : px,
      bestiario,
      // 08/10: anche i veicoli in un gruppo richiudibile, come le mini-schede
      stato.veicoli.length ? gruppoCarte('veicoli', `Mini-schede dei veicoli (${stato.veicoli.length})`, sezioneVeicoli().slice(1)) : null,
      gruppoCarte('pg', `Mini-schede dei PG${alTavolo.length ? ` (${alTavolo.length})` : ''}`, cartePg),
      gruppoCarte('nemici', `Mini-schede dei nemici${nemiciInScontro().length ? ` (${nemiciInScontro().length})` : ''}`, carteNemici ?? h('p', { class: 'vuoto' }, stato.scontro ? 'Nessun nemico nello scontro.' : 'Nessuno scontro aperto.'))));
    custode.ripristina(foto);
    if (cartaDaMostrare && mostraCarta(radice, cartaDaMostrare)) cartaDaMostrare = null;
  };
  /**
   * Gruppo richiudibile di mini-schede (08/10): aperto o chiuso a scelta, ricordato su questo PC (localStorage
   * GRUPPI_CARTE); di partenza chiuso. Una carta richiesta dalla mappa apre il suo gruppo (src/ui/mappa/canale.js).
   */
  const gruppoCarte = (chiave, titolo, contenuto) => h('details', {
    class: 'riquadro plancia-gruppo-carte', open: leggiGruppi()[chiave] === true,
    ontoggle: (e) => scriviGruppo(chiave, e.target.open),
  }, h('summary', {}, h('strong', {}, titolo)), contenuto);
  // A.131: immagine del token di un tipo di nemico, per tutte le sue copie nello scontro e nel bestiario
  const immagineNemico = async (p) => {
    const img = await scegliImmagineNemico(ctx.dati, p.scheda?.nome ?? p.nome);
    if (!img) return;
    try {
      await impostaImmagineNemico({ tipo: p.nemico, immagine: img, scontro: stato.scontro?.id ?? null, nome: p.scheda?.nome ?? p.nome });
      stato.firmaBestiario = null;
      await aggiorna(true);
    } catch (e) { avvisoErrore(`Immagine non salvata: ${e.message}`); }
  };
  // «Crea nemico» (src/ui/crea-nemico.js): con uno scontro aperto il nemico può entrare subito nello scontro;
  // con un nemico del bestiario creato dalla procedura, la riapre sul suo riepilogo
  const pgAlTavolo = () => stato.selezione.map((k) => ultimiPerPersonaggio(stato.elenco).get(k)).filter(Boolean).map((r) => stato.viste.get(r.file)).filter((v) => v?.completa);
  const livelloTavolo = () => { const l = pgAlTavolo().map((v) => v.livello); return l.length ? Math.round(l.reduce((a, b) => a + b, 0) / l.length) : 8; };
  const bestiarioSalvato = async () => { stato.firmaBestiario = null; await aggiornaBestiario(); disegna(); };
  const creaNemico = (riapri = null) => {
    const opzioni = {
      voci: stato.bestiario, livello: livelloTavolo(), salvato: bestiarioSalvato,
      destinazione: stato.scontro ? { etichetta: 'Aggiungi allo scontro', aggiungi: (n, { quanti, lato }) => modifica((x) => aggiungiNemici(x, n, quanti, { lato })) } : null,
    };
    if (riapri) apriDaBestiario(ctx, riapri, opzioni); else apriCreaNemico(ctx, opzioni);
  };
  // «Prepara scontro» (src/ui/preparazione.js): «Inizia» mette al tavolo i PG scelti nella bozza e apre lo scontro
  // mette al tavolo i PG scelti nella bozza e salva lo scontro (poi la finestra «Iniziativa», dal salvataggio)
  const iniziaScontroBozza = async (scontro, chiaviPg) => {
    if (chiaviPg.length) {
      try { stato.selezione = await scriviSelezione([...new Set([...stato.selezione, ...chiaviPg])]); } catch (e) { avvisoErrore(`Selezione «al tavolo» non salvata: ${e.message}`); }
    }
    const ok = await salva(scontro, { conferme: false });
    await aggiorna(true);
    return ok;
  };
  const preparaScontro = () => apriPreparazione(ctx, {
    bestiario: () => stato.bestiario, alTavolo: pgAlTavolo, scontroAperto: () => !!stato.scontro, salvatoBestiario: bestiarioSalvato,
    inizia: iniziaScontroBozza,
  });
  // ritocchi del 08/10: «Inizia scontro» dalla mappa collegata a una bozza (come «Inizia» della preparazione)
  const iniziaDallaMappa = async (idBozza) => {
    await aggiorna();
    return iniziaBozzaDallaMappa(ctx, idBozza, { alTavolo: pgAlTavolo, scontroAperto: () => !!stato.scontro, inizia: iniziaScontroBozza });
  };
  // «Carica esempi»: copia esempi/ nelle cartelle del server senza sovrascrivere (server.mjs → /api/esempi)
  const caricaEsempi = async () => {
    try {
      const r = await fetch('api/esempi', { method: 'POST' });
      if (!r.ok) throw new Error(`errore ${r.status}`);
      const { copiati, saltati } = await r.json();
      // con il bestiario umano i file sono decine: oltre otto si dice quanti
      const elenco = (xs) => (xs.length > 8 ? `${xs.length} file` : xs.join(', '));
      stato.esitoEsempi = `Esempi: ${copiati.length ? `copiati ${elenco(copiati)}` : 'nessun file nuovo'}${saltati.length ? `; saltati perché già presenti (non sovrascritti): ${elenco(saltati)}` : ''}. I personaggi si mettono al tavolo con «Chi è al tavolo»; i nemici sono nel Bestiario.`;
    } catch (e) {
      stato.esitoEsempi = `Esempi non caricati: ${e.message}`;
      avvisoErrore(stato.esitoEsempi);
    }
    stato.firmaBestiario = null;
    await aggiorna(true);
  };
  // Pezzo 4: «Colpito» (src/danno.js → applicaColpo, finestra src/ui/colpo.js). Serve uno scontro aperto:
  // il colpo va nel registro e si può annullare. Il PG si scrive nel suo file con la revisione (mtime).
  // fonti possibili delle perdite periodiche (§5.15: l'Iniziativa di chi le ha procurate): chi è di turno
  // per primo, poi gli altri partecipanti dello scontro
  const fontiPeriodiche = () => {
    const p = stato.scontro?.partecipanti ?? [];
    const turno = diTurno(stato.scontro)?.id ?? null;
    const voce = (x) => ({ id: x.id, nome: x.id === turno ? `${x.nome} (di turno)` : x.nome });
    return [...p.filter((x) => x.id === turno).map(voce), ...p.filter((x) => x.id !== turno).map(voce)];
  };
  const colpitoPg = (v, r, proposta = {}) => {
    if (!stato.scontro) return;
    // A.159: oltre Grave un PG entra in Morente (i nemici restano come oggi, A.164 aperta)
    const bersaglio = { nome: v.nome, pv: v.pv, ferite: v.ferite.grado, ar: v.ar, morente: true };
    apriColpo(ctx, bersaglio, {
      proposta,
      fonti: fontiPeriodiche(),
      applica: async (ris, colpo, stati, periodici = []) => {
        const { testo, mtime } = await leggiCartellaConRevisione(r.file);
        const ora = vistaPlancia(testo, ctx.dati, r.file);
        if (ora.pv.attuali !== v.pv.attuali || ora.ferite.grado !== v.ferite.grado) throw new Error(`${v.nome} è cambiato nel frattempo (PV ${ora.pv.attuali}, Ferite ${ora.ferite.grado}): chiudi e riapri «Colpito».`);
        const prima = { pv: ora.pv.attuali, ferite: ora.ferite.grado, stati: ora.sessione.statiAttivi ?? [], morente: ora.sessione.morente ?? null };
        const dopo = { pv: ris.pv.dopo, ferite: ris.ferite.dopo, stati: [...new Set([...prima.stati, ...stati])] };
        // A.159, punto 3: il colpo che fa entrare in Morente lascia il contatore pieno; le Ferite prese da
        // chi era già Morente ne togliono 1 Round ciascuna
        const morente = prima.morente && ris.feriteOltre ? togliRound(prima.morente, ris.feriteOltre, ctx.dati) : prima.morente;
        if (morente !== prima.morente) dopo.morente = morente;
        try {
          await scriviCartella(r.file, testoConSessione(testo, { pvAttuali: dopo.pv, ferite: dopo.ferite, statiAttivi: dopo.stati, ...(morente ? { morente } : {}) }, ctx.dati), { mtime });
        } catch (e) {
          throw new Error(e.conflitto ? `${v.nome} è stato salvato altrove proprio ora: chiudi e riapri «Colpito».` : e.scrittura ? `${e.message} Il colpo NON è stato applicato: ${v.nome} è ancora a ${v.pv.attuali} PV.` : e.message);
        }
        const ok = await modifica((x) => {
          let t = registraColpo(x, { bersaglio: `pg:${v.chiaveCartella}`, nome: v.nome, tipo: 'pg', file: r.file, testo: testoColpo(v.nome, colpo, ris), prima, dopo });
          // §5.15: la perdita immediata l'ha già fatta il colpo; qui si registra quella periodica, con la fonte
          for (const p of periodici) t = registraPeriodico(t, { ...p, bersaglio: `pg:${v.chiaveCartella}`, nome: v.nome, tipo: 'pg', chiave: v.chiaveCartella, fonteNome: nomePartecipante(t, p.fonte) }, undefined, ctx.dati);
          return t;
        });
        await aggiorna(true);
        // A.276: la componente successiva dello stesso attacco, sul PG com'è adesso (PV e Ferite dal file appena scritto)
        if (ok && proposta.seguenti?.length) {
          const [prossima, ...resto] = proposta.seguenti;
          setTimeout(() => colpitoPg(stato.viste.get(r.file) ?? v, r, { ...prossima, seguenti: resto }), 0);
        }
        return ok;
      },
    });
  };
  const colpitoNemico = (p, proposta = {}) => {
    if (!stato.scontro) return;
    // A.73, decisione 7: i nemici seguono la procedura dei PG (PS di Tempra a 0 PV, Ferite per fascia, Menomazioni)
    // Lotto 203 (Mostri 0.69 §4.2): una creatura senza tracciato delle Ferite non ne ha nemmeno zero da mostrare.
    // `ferite: null` è la forma che src/danno.js chiama «senza Ferite»: niente riga «Ferite 0» nella testata del
    // pannello, nessuna Ferita nuova, nessuna Menomazione automatica, nessun promemoria di Morente.
    const bersaglio = { nome: p.nome, pv: p.pv, ferite: senzaFerite(p.scheda ?? p, ctx.dati) ? null : (p.ferite ?? 0), ar: arAttuale(p) };
    apriColpo(ctx, bersaglio, {
      proposta,
      fonti: fontiPeriodiche(),
      // la stessa procedura del pannello «Attacca!» dei PG (src/colpo-nemico.js)
      applica: async (ris, colpo, stati, periodici = []) => {
        const ok = await modifica((x) => colpoSuNemico(x, p, ris, colpo, stati, periodici, ctx.dati));
        // A.276: la componente successiva dello stesso attacco, sul nemico com'è adesso (PV e Ferite dopo la prima)
        if (ok && proposta.seguenti?.length) {
          const [prossima, ...resto] = proposta.seguenti;
          setTimeout(() => { const ora = nemiciInScontro().find((q) => q.id === p.id); if (ora) colpitoNemico(ora, { ...prossima, seguenti: resto }); }, 0);
        }
        return ok;
      },
    });
  };
  // Pezzo 5: «Attacca» di un nemico o di un partecipante manuale con un attacco (src/ui/attacco-nemico.js).
  // Bersagli: i PG al tavolo (Difese dalla scheda) e gli altri nemici dello scontro (Difese dal formato).
  const bersagliPer = (p, alTavolo) => {
    const pg = alTavolo.filter((r) => !r.mancante && stato.viste.get(r.file)?.completa).map((r) => {
      const v = stato.viste.get(r.file);
      return { id: `pg:${v.chiaveCartella}`, nome: v.nome, aTerra: statiConImplicati((v.stati ?? []).map((s) => s.id), ctx.dati).includes('a-terra'), descrizione: `PG · PV ${v.pv.attuali}/${v.pv.massimo}${v.difese ? ` · Difese ${v.difese.valore}` : ''} · AR ${v.ar?.valori[0]?.valore ?? 0}`, colpito: (proposta) => colpitoPg(v, r, proposta) };
    });
    const nemici = nemiciInScontro().filter((q) => q.id !== p.id).map((q) => ({
      id: q.id, nome: q.nome, aTerra: statiConImplicati(q.stati, ctx.dati).includes('a-terra'), descrizione: `${q.lato} · PV ${q.pv.attuali}/${q.pv.massimo} · Difese ${difeseNemico(q, ctx.dati).valore} · AR ${arAttuale(q)?.totale ?? 0}`, colpito: (proposta) => colpitoNemico(q, proposta),
    }));
    return [...pg, ...nemici];
  };
  const attacca = (p, alTavolo) => {
    if (!stato.scontro) return;
    apriAttaccoNemico(ctx, p, { bersagli: bersagliPer(p, alTavolo), registra: (a) => modifica((x) => registraAttacco(x, a)), registraDescritto: (a) => modifica((x) => registraAttaccoDescritto(x, a)), avviso: (att) => avvisoLimiteAttacco(stato.scontro, p, att), movimentoMappa: () => leggiMovimentoRound(stato.scontro.id, p.id) });
  };
  // Lotto 8 (A.73, decisione 8): «Lancia!» di un nemico con un incantesimo completo; i PM si scalano nello scontro
  // dopo il lancio di un incantesimo con danno si sceglie il bersaglio e si apre «Colpito», come per «Attacca»
  const lancia = (p, indice, alTavolo) => {
    if (!stato.scontro) return;
    apriLancioNemico(ctx, p, indice, { bersagli: bersagliPer(p, alTavolo), registra: (l) => modifica((x) => registraLancioNemico(x, l, undefined, ctx.dati)) });
  };
  // «Indietro» (ritocchi del 07/10; src/scontro.js → indietro): annulla l'ultimo «Avanti». Lo scontro torna com'era
  // (turno, Round, durate, effetti, Stati dei nemici, perdite periodiche dei nemici); i PV dei PG tolti dalle perdite
  // periodiche di quel turno si rimettono nel loro file, se non sono cambiati; gli Stati dei PG tornati in corso li
  // rimette seguiScontro. Le modifiche fatte dopo l'«Avanti» restano, e l'avviso lo dice.
  const indietroUi = async () => {
    await aggiorna();
    const a = anteprimaIndietro(stato.scontro);
    if (!a) { avviso('Nessun «Avanti» da annullare.', { chiave: 'indietro' }); return false; }
    const ok = await modifica((x) => indietro(x));
    if (!ok) return false;
    const nonRimessi = [];
    for (const pe of a.perditePg) {
      if (!pe.chiave || pe.pvPrima === pe.pvDopo) continue;
      let cambiato = false;
      await aggiornaPg(pe.chiave, (x) => {
        if (x.pvAttuali !== pe.pvDopo) { cambiato = true; return x; }
        return { ...x, pvAttuali: pe.pvPrima };
      });
      if (cambiato) nonRimessi.push(pe.nome);
    }
    const testi = [];
    // 12/10 (punto 3): chi era di turno è stato tolto dallo scontro (un nemico eliminato): il suo turno non torna,
    // e «Indietro» scende al turno vero più vicino. Senza questo sembrava che il pulsante non facesse niente.
    if (a.mancante) testi.push(`Il turno di prima era di ${a.mancante}, che non è più nello scontro: torna il turno di ${a.diTurno?.nome ?? '—'}.`);
    if (a.cambiaRound) testi.push(`Torno al Round ${a.round}: le durate scalate tornano come prima.`);
    if (a.altre) testi.push(`Le modifiche fatte dopo l’«Avanti» (${a.altre === 1 ? '1 riga' : `${a.altre} righe`} del registro: PV, colpi, Stati…) restano: torna solo il turno.`);
    if (nonRimessi.length) testi.push(`PV della perdita periodica non rimessi (cambiati dopo): ${nonRimessi.join(', ')}. Correggili dalla scheda.`);
    if (testi.length) avviso(testi, { tipo: 'info', durata: 9000 });
    await aggiorna(true);
    return true;
  };
  // «Reimposta Iniziativa» (ritocchi del 07/10; src/scontro.js → reimpostaIniziativa, reimpostaIniziativaDi): per tutti,
  // con conferma, o per uno solo (dal suo nome). Chi è di turno resta di turno; «Indietro» la annulla. I dadi li tira
  // l'app, anche gli spareggi fra avversari (A.123); il dado dal vivo o il valore a mano solo per uno.
  const reimpostaUi = async (soloId = null) => {
    await aggiorna();
    if (!stato.scontro) return false;
    const dado = dadoIniziativa(ctx.dati);
    const scelta = await scegliReimposta(stato.scontro, dado, soloId);
    if (!scelta) return false;
    const opz = { indietroMax: ctx.dati.mappa.iniziativa.indietro_max };
    // lotto 248: senza il dado nei dati non si ritira con l'app (tirerebbe 0): si scrive a mano
    if (dado.mancante && scelta.tutti) { avviso(dado.motivo, { tipo: 'info', durata: 10000, chiave: 'dado-mancante' }); return false; }
    const app = () => tira(dado).tiro;
    if (scelta.tutti) {
      if (!await chiedi({ titolo: 'Reimpostare l’Iniziativa di tutti?', testo: `Ognuno ritira ${dado.formula} con l’app; gli spareggi fra avversari si tirano di nuovo. Chi è di turno resta di turno. «Indietro» la annulla.`, si: 'Ritira per tutti' })) return false;
      return modifica((x) => reimpostaIniziativa(x, app, ctx.dati, undefined, opz));
    }
    return modifica((x) => reimpostaIniziativaDi(x, scelta.id, scelta.tiro, ctx.dati, undefined, { ...opz, tiraSpareggio: app }));
  };
  // finestra «Iniziativa» (difetto del test del 07/10): i valori scritti o tirati entrano con registraIniziative; chi
  // resta vuoto resta «da tirare», fuori dall'ordine, e l'avviso lo dice. ids null: tutti quelli ancora senza.
  let iniziativaAperta = false;
  const iniziativaUi = async (ids = null) => {
    if (iniziativaAperta || !stato.scontro) return false;
    iniziativaAperta = true;
    try {
      const dado = dadoIniziativa(ctx.dati);
      const voci = await chiediIniziativa(stato.scontro, dado, ids);
      if (voci?.length) await modifica((x) => registraIniziative(x, voci.filter((v) => x.partecipanti.some((p) => p.id === v.id && !p.d10)), ctx.dati));
      const restano = stato.scontro ? ordineIniziativa(stato.scontro).daTirare : [];
      if (restano.length) avviso(`Senza Iniziativa, fuori dall’ordine finché non hanno un valore: ${restano.map((p) => p.nome).join(', ')}. Scrivila in «Da tirare» della plancia o con «Iniziativa…» nella barra della mappa.`, { tipo: 'info', durata: 10000, chiave: 'da-tirare' });
      return true;
    } finally { iniziativaAperta = false; }
  };
  // «Annulla ultimo colpo»: per un PG si rimettono nel file PV, Ferite e Stati di prima (con la revisione)
  const annullaColpo = async () => {
    let esito;
    try { esito = annullaUltimoColpo(stato.scontro); } catch (e) { stato.avvisoScontro = e.message; avvisoErrore(e.message); disegna(); return; }
    const { colpo } = esito;
    if (colpo.tipo === 'pg' && colpo.file) {
      try {
        const { testo, mtime } = await leggiCartellaConRevisione(colpo.file);
        const ora = vistaPlancia(testo, ctx.dati, colpo.file);
        if (ora.pv.attuali !== colpo.dopo.pv || ora.ferite.grado !== colpo.dopo.ferite) {
          stato.avvisoScontro = `${colpo.nome} è cambiato dopo il colpo (PV ${ora.pv.attuali}): annullamento non fatto, correggi dalla sua scheda.`;
          avvisoErrore(stato.avvisoScontro);
          disegna();
          return;
        }
        // A.159: si rimette anche il contatore di Morente di prima (null se non lo era)
        await scriviCartella(colpo.file, testoConSessione(testo, { pvAttuali: colpo.prima.pv, ferite: colpo.prima.ferite, statiAttivi: colpo.prima.stati, morente: colpo.prima.morente ?? null }, ctx.dati), { mtime });
      } catch (e) {
        stato.avvisoScontro = `Annullamento non fatto: ${e.message}`;
        avvisoErrore(stato.avvisoScontro);
        disegna();
        return;
      }
    }
    await salva(esito.scontro);
    await aggiorna(true);
  };
  ctx.scontroAperto = () => !!stato.scontro;
  ctx.avanzamenti = () => stato.avanzamenti ?? {}; // lotto 215: i punti dell'adeguamento messi sul tablet, per la riga della plancia
  // «Aggiungi PG al tavolo»: file dal computer → controllo come «Importa» → personaggi/ (mai sovrascritti) → al tavolo
  const sceltaFile = h('input', { type: 'file', accept: '.json,application/json', multiple: true, hidden: true, onchange: async (e) => {
    const files = [...e.target.files];
    e.target.value = '';
    if (files.length) await aggiungiPg(files);
  } });
  const aggiungiPg = async (files) => {
    const righe = [];
    const alTavolo = [];
    for (const f of files) {
      const pg = pgDaAggiungere(f.name, await f.text(), ctx.dati);
      if (pg.errore) { righe.push(`${f.name}: non valido (${pg.errore}), non scritto`); continue; }
      try {
        const r = await creaInCartella(pg.file, pg.testo);
        const rinomina = pg.rinominato ? ` (rinominato da ${f.name})` : '';
        righe.push(r.esiste ? `${pg.file}${rinomina}: esiste già, non sovrascritto; messo al tavolo` : `${pg.file}${rinomina}: aggiunto e messo al tavolo`);
        alTavolo.push(chiaveDaFile(pg.file));
      } catch (err) {
        righe.push(`${f.name}: non scritto (${err.message})`);
      }
    }
    if (alTavolo.length) {
      try { stato.selezione = await scriviSelezione([...new Set([...stato.selezione, ...alTavolo])]); } catch (err) { righe.push(`Selezione «al tavolo» non salvata: ${err.message}`); }
    }
    stato.esitoEsempi = `Aggiungi PG al tavolo: ${righe.join(' · ')}.`;
    await aggiorna(true);
  };
  // durate di un PG per la sua carta: Round dello scontro se ci è, altrimenti quello della sua scheda
  const durateDi = (v) => (v?.completa ? [...durateCarta(v.sessione, collegamentoScontro(stato.scontro, v.chiaveCartella), ctx.dati), ...dagliAltriPg(`pg:${v.chiaveCartella}`, v.chiaveCartella)] : []);
  // incantesimi lanciati dai PG su un partecipante (PG o nemico): dalle loro schede, con il Round dello scontro
  const dagliAltriPg = (id, salta = null) => [...stato.viste.values()].filter((w) => w?.completa && w.chiaveCartella !== salta).flatMap((w) => {
    const r = collegamentoScontro(stato.scontro, w.chiaveCartella)?.round ?? w.sessione.round ?? 1;
    return (w.sessione.incantesimiAttivi ?? []).filter((x) => (x.al === null || x.al >= r) && (x.bersagli ?? []).some((b) => b.id === id))
      .map((x) => ({ nome: `${x.nome} (da ${w.nome})`, tipo: 'subito', al: x.al, rimasti: x.al === null ? null : x.al - r + 1, testo: x.testo }));
  });
  // durate di un nemico: i suoi incantesimi in corso, quelli subiti dai nemici e dai PG
  const durateNemico = (p) => {
    const r = stato.scontro?.round ?? 1;
    const effetti = (stato.scontro?.effetti ?? []).filter((e) => e.al === null || e.al === undefined || e.al >= r);
    const dura = (e) => ({ al: e.al, rimasti: e.al === null || e.al === undefined ? null : e.al - r + 1, testo: e.testo });
    return [
      ...effetti.filter((e) => e.da === p.id).map((e) => ({ nome: e.nome, tipo: 'incantesimo', bersagli: e.bersagli, ...dura(e) })),
      ...effetti.filter((e) => e.da !== p.id && (e.bersagli ?? []).some((b) => b.id === p.id)).map((e) => ({ nome: `${e.nome} (da ${e.daNome})`, tipo: 'subito', ...dura(e) })),
      ...dagliAltriPg(p.id),
    ];
  };
  const barraDurate = (alTavolo) => {
    const conDurate = alTavolo.map((r) => stato.viste.get(r.file)).filter((v) => v?.completa && durateDi(v).some((d) => d.tipo === 'tecnica' || d.tipo === 'incantesimo'));
    const nemici = (stato.scontro?.effetti ?? []).length;
    if (!conDurate.length && !nemici) return null;
    return h('p', { class: 'riga-azioni barra-durate' },
      h('span', { class: 'nota' }, [conDurate.length ? `Tecniche e incantesimi in corso nelle schede: ${conDurate.map((v) => v.nome).join(', ')}.` : null, nemici ? ` Incantesimi dei nemici nello scontro: ${nemici}.` : null].filter(Boolean).join('')),
      h('button', { type: 'button', class: 'btn btn-piccolo', title: 'Chiude tutte le Tecniche e gli incantesimi in corso dei PG al tavolo (scrive nei loro file) e quelli dei nemici nello scontro', onclick: () => terminaTutte(conDurate) }, 'Termina le durate'));
  };
  /**
   * Barra degli Stati che togliono PV a ogni Round (§5.15 Sanguinamento, §5.18 Incendiato e Avvelenato):
   * quelli in corso con valore e fonte, e quelli attivi che non hanno ancora un valore, da registrare.
   * Le perdite si applicano da sé all'Iniziativa della fonte: qui si vedono e si fermano.
   */
  const barraPeriodici = (alTavolo) => {
    if (!stato.scontro) return null;
    const inCorso = stato.scontro.periodici ?? [];
    const { daRegistrare } = allineaPeriodici(stato.scontro, bersagliPeriodici(alTavolo), ctx.dati);
    if (!inCorso.length && !daRegistrare.length) return null;
    const fonte = (p) => (p.fonte ? `fonte ${p.fonteNome ?? p.fonte}` : 'fine del Round');
    return h('div', { class: 'riga-azioni barra-durate barra-periodici' },
      h('span', { class: 'nota' }, 'Stati che togliono PV ogni Round (§5.15, §5.18): '),
      inCorso.map((p) => h('span', { class: 'periodico-voce' },
        `${nomeStatoPlancia(p.stato)} ${p.valore ?? p.formula} di ${p.nome} (${fonte(p)}) `,
        h('button', { type: 'button', class: 'btn btn-piccolo', title: 'Lo Stato è stato fermato (Medicina §5.15, un Incantesimo, un antidoto): non toglie più PV', onclick: () => fermaPeriodico(p) }, 'Ferma'))),
      daRegistrare.map((d) => h('span', { class: 'periodico-voce motivo' },
        `${d.nomeStato} di ${d.nome}: manca il valore `,
        h('button', { type: 'button', class: 'btn btn-piccolo', onclick: () => registraAMano(d) }, 'Registra'))));
  };
  const nomeStatoPlancia = (id) => ctx.dati.regole.stati.elenco.find((s) => s.id === id)?.nome ?? id;
  // §5.15: arrestare il Sanguinamento (Medicina, un Incantesimo, un antidoto, spegnere le fiamme) fa finire
  // lo Stato: si toglie anche dalla scheda del PG o dalla carta del nemico, non solo la perdita
  const fermaPeriodico = async (p) => {
    if (!(await chiedi({ titolo: `${nomeStatoPlancia(p.stato)} di ${p.nome}: fermato?`, testo: 'Non toglierà più PV a ogni Round e lo Stato si toglie.', si: 'Fermato' }))) return;
    await modifica((x) => {
      const t = togliPeriodici(x, p.bersaglio, [p.stato], undefined, ctx.dati);
      return p.tipo === 'nemico' ? cambiaStatoNemico(t, p.bersaglio, ctx.dati.regole.stati.elenco.find((s) => s.id === p.stato), false) : t;
    });
    if (p.tipo === 'pg' && p.chiave) await aggiornaPg(p.chiave, (s) => ({ ...s, statiAttivi: (s.statiAttivi ?? []).filter((y) => y !== p.stato) }));
    await aggiorna(true);
  };
  // Stato periodico messo a mano (dalla scheda del giocatore o sulla carta del nemico): valore e fonte
  const registraAMano = async (d) => {
    const per = periodicoDi(d.stato, ctx.dati);
    const atteso = per.danno === 'valore' ? 'quanti PV per Round (per esempio 1)' : `quanti PV per Round, o una formula (per esempio ${per.danno === 'dalla_fonte' ? '1d4' : per.danno})`;
    const scritto = (await chiediTesto({ titolo: `${d.nomeStato} di ${d.nome}`, etichetta: `${atteso[0].toUpperCase()}${atteso.slice(1)}`, valore: per.danno === 'valore' ? '1' : per.danno === 'dalla_fonte' ? '1d4' : per.danno, massimo: 20 })) ?? '';
    if (!scritto) return;
    const numero = Number(scritto);
    const valore = Number.isInteger(numero) && numero > 0 ? numero : null;
    const formula = valore === null && /^\d+d\d+([+-]\d+)?$/.test(scritto) ? scritto : null;
    if (valore === null && !formula) { avvisoErrore(`«${scritto}» non è un numero di PV né una formula come «1d4».`); return; }
    const t = diTurno(stato.scontro);
    const fonte = t && (await chiedi({ titolo: `La fonte è ${t.nome} (di turno)?`, testo: 'Sì: la perdita si applica alla sua Iniziativa. No: alla fine del Round.', si: `Sì, ${t.nome}`, no: 'No, a fine Round' })) ? t.id : null;
    await modifica((x) => registraPeriodico(x, { ...d, ...(valore ? { valore } : {}), ...(formula ? { formula } : {}), fonte, fonteNome: nomePartecipante(x, fonte) }, undefined, ctx.dati));
  };
  /**
   * Carta sola per il pannello della mappa: PG (con «Apri scheda completa»), nemico o veicolo, come nella plancia.
   * Un nemico di una bozza non ha ancora una carta: lo dice.
   */
  const cartaSola = (chiave, ultimi, alTavolo) => {
    if (!chiave) return h('p', { class: 'vuoto' }, 'Nessun token scelto.');
    const pg = /^partecipante:pg:(.+)$/.exec(chiave);
    if (pg) {
      const r = [...ultimi].find(([k]) => stessaChiave(k, pg[1]))?.[1];
      const v = r ? stato.viste.get(r.file) : null;
      if (!r) return h('p', { class: 'nota' }, stato.elenco.length ? `Nessun file di ${pg[1]} in personaggi/.` : 'Lettura delle schede…');
      if (!v) return h('p', { class: 'nota' }, stato.errori.get(r.file) ?? 'Lettura della scheda…');
      return [conPezzo(cartaPg(ctx, v, r, turnoDi(r), colpitoPg, durateDi(v), roundDi(v)), `partecipante:pg:${chiaveDaFile(r.file)}`, ctx.inMappa?.volo ?? ctx.volo),
        h('button', { type: 'button', class: 'btn primario btn-scheda-completa', onclick: () => ctx.azioni.apri(r) }, 'Apri scheda completa')];
    }
    const part = /^partecipante:(.+)$/.exec(chiave);
    if (part) {
      const p = (stato.scontro?.partecipanti ?? []).find((x) => x.id === part[1]);
      if (!p) return h('p', { class: 'nota' }, stato.scontro ? 'Non è nello scontro aperto.' : 'Nessuno scontro aperto: i nemici di una bozza hanno la mini-scheda quando lo scontro parte («Inizia»).');
      if (p.tipo !== 'nemico') return h('article', { class: 'carta-plancia' }, h('h2', {}, p.nome), h('p', { class: 'nota' }, `Scritto a mano nello scontro (${p.lato}): si gestisce dal riquadro dello scontro della plancia.`));
      return conPezzo(cartaNemico(ctx, p, { modifica, scontro: stato.scontro, durate: durateNemico(p), diTurnoOra: diTurno(stato.scontro)?.id === p.id, onColpito: () => colpitoNemico(p), onAttacca: () => attacca(p, alTavolo), onLancia: (i) => lancia(p, i, alTavolo), onRiduci: (v) => modifica((x) => riduciNemico(x, p.id, v)), onRegime: (k, r) => modifica((x) => confermaRegimeNemico(x, p.id, k, r, new Date())), onImmagine: () => immagineNemico(p) }), `partecipante:${p.id}`, ctx.inMappa?.volo ?? ctx.volo);
    }
    const vei = /^veicolo:(.+)$/.exec(chiave);
    const rec = vei ? stato.veicoli.find((x) => x.id === vei[1]) : null;
    return rec ? cartaVeicolo(rec) : h('p', { class: 'nota' }, vei ? 'Lettura del registro dei veicoli…' : 'Mini-scheda non trovata.');
  };

  // A.105: veicoli del registro; conducente e mitragliere fra i PG dello scontro e del tavolo
  const cartaVeicolo = (rec) => {
    const persone = new Map();
    for (const p of stato.scontro?.partecipanti ?? []) if (p.tipo === 'pg' && p.chiave) persone.set(p.chiave, { chiave: p.chiave, nome: p.nome });
    for (const [file, v] of stato.viste) if (stato.selezione.includes(chiaveDaFile(file)) && v?.nome) persone.set(chiaveDaFile(file), { chiave: chiaveDaFile(file), nome: v.nome });
    const vistaDi = (k) => [...stato.viste].find(([f]) => stessaChiave(chiaveDaFile(f), k))?.[1] ?? null;
    // conducente incapace (§5.6): a 0 PV o Svenuto nella sua scheda
    const incapace = (k) => { const v = vistaDi(k); return Boolean(v?.completa && (v.pv.attuali <= 0 || v.stati.some((x) => /svenut/i.test(x.nome)))); };
    const ctxV = { dati: ctx.dati, ui: stato.uiVeicoli, azioni: { ridisegna: disegna } };
    const scrivi = (prima) => async (dopo, messaggio) => {
      try {
        const { record, conflitti } = await aggiornaVeicolo(prima, dopo);
        stato.veicoli = stato.veicoli.map((x) => (x.id === record.id ? record : x));
        if (conflitti.length) avviso(`${record.mezzo.nome}: ${conflitti.join(', ')} cambiati anche altrove, resta il valore del registro.`);
        else if (messaggio) avviso(messaggio);
        // lotto 248: un movimento fatto con un dato che manca (nessun conducente, nessuno scontro) lascia la sua riga
        // nel registro dello scontro, dove il Direttore la rilegge dopo: nel record resta il motivo, qui resta il fatto
        if (record.movimento?.avviso && stato.scontro && record.movimento.scontro === stato.scontro.id) {
          await modifica((x) => registraRiga(x, `${record.mezzo?.nome ?? 'Il veicolo'}: movimento registrato con un avviso — ${record.movimento.avviso}.`));
        }
      } catch (e) { avvisoErrore(`Veicolo non salvato: ${e.message}`); }
      disegna();
    };
    const t = stato.scontro ? diTurno(stato.scontro) : null;
    return conPezzo(cartaVeicoloPlancia(ctxV, rec, { scontro: stato.scontro, diTurno: t, persone: [...persone.values()], incapace, scrivi: scrivi(rec) }), `veicolo:${rec.id}`);
  };
  const sezioneVeicoli = () => {
    if (!stato.veicoli.length) return null;
    return [h('h2', { class: 'plancia-sezione' }, 'Veicoli'),
      h('p', { class: 'nota' }, 'Scheda unica dei veicoli (veicoli/, A.91 e A.105): le stesse modifiche le vedono le schede dei PG. Permessi e nomi provvisori (A.113).'),
      h('div', { class: 'plancia-griglia' }, stato.veicoli.map(cartaVeicolo))];
  };
  const aggiornaVeicoli = async () => {
    const lista = await elencoVeicoli();
    const firma = JSON.stringify(lista.map((x) => [x.id, x.revisione]));
    if (firma === stato.firmaVeicoli) return false;
    stato.firmaVeicoli = firma;
    stato.veicoli = lista;
    return true;
  };
  const nemiciInScontro = () => (stato.scontro?.partecipanti ?? []).filter((p) => p.tipo === 'nemico');
  // nella plancia i nemici a 0 PV vanno in fondo, dopo tutti gli altri (l'ordine dei turni non cambia)
  const nemiciInCarta = () => [...nemiciInScontro().filter((p) => p.pv.attuali > 0), ...nemiciInScontro().filter((p) => p.pv.attuali === 0)];

  // Galleria (N1): l'indice di galleria/ a ogni giro; si ridisegna solo se è cambiato (immagini o immagine mostrata)
  const aggiornaGalleria = async () => {
    const indice = await leggiGalleria();
    const firma = JSON.stringify([indice.mostrata, indice.immagini.map((v) => [v.file, v.nome, v.categoria, v.mini, v.ridotta, v.mostrata, v.daiGiocatori])]);
    if (firma === stato.firmaGalleria) return false;
    stato.firmaGalleria = firma;
    stato.galleria = indice;
    return true;
  };
  // PX della partita (A.161): l'archivio px/px.json, solo sul PC del master. Se non c'è ancora, parte dai
  // valori di default dei dati. Si ridisegna solo quando cambia.
  // PX attuali dai file dei PG associati, anche se non sono al tavolo (il Titolo dipende dal livello): si rileggono
  // solo se il file è cambiato (mtime dell'elenco della cartella)
  const pxDaFile = new Map();
  // 25/10/2026: l'archivio è uno solo, in src/px-archivio.js (salva da solo, una richiesta alla volta, e il giro di
  // aggiornamento non lo sostituisce mai mentre ci sono modifiche da scrivere)
  const archivioPx = creaArchivioPx({
    scrivi: (db, opz) => salvaPx(db, opz),
    aCambio: (s) => {
      const el = radice.querySelector('.px-salvataggio');
      if (el) { const t = testoSalvataggio(s); el.textContent = t.testo; el.dataset.stato = t.tipo; }
      if (s.stato === 'errore' && !stato.avvisatoErrorePx) { stato.avvisatoErrorePx = true; avvisoErrore(`PX della partita non salvati: ${s.errore}. Ci riprovo da solo; controlla che avvia-server.bat sia aperto.`); }
      if (s.stato === 'salvato') stato.avvisatoErrorePx = false;
    },
  });
  // chiudere la pagina o cambiare app non deve perdere l'ultima modifica
  const salvaPxSubito = () => { void archivioPx.salva({ keepalive: true }); };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') salvaPxSubito(); });
  window.addEventListener('pagehide', salvaPxSubito);
  const aggiornaPx = async () => {
    const gettone = archivioPx.gettone();
    const letto = await leggiPx();
    archivioPx.sincronizza(letto, gettone, () => dbIniziale(ctx.dati));
    let db = archivioPx.db;
    // «le code dell'originale» (21/10/2026), parte C: giocatori[].pgFile (nome di file, invecchia) → pgStabile
    // (identificativo stabile): migrazione silenziosa, una volta sola, non indovinando le righe irrisolvibili
    // (il file non c'è più nell'elenco: restano com'erano, in stato.pxNonMigrati per il pannello)
    const migrazione = migraGiocatoriAPgStabile(db, stato.elenco);
    stato.pxNonMigrati = migrazione.nonMigrate;
    if (migrazione.cambiato) {
      // si migra l'archivio che c'è in memoria (non la copia appena letta) e lo si salva come ogni altra modifica
      db = migrazione.db;
      archivioPx.modifica(db);
    }
    for (const g of db.giocatori ?? []) {
      const r = fileDelGiocatore(stato.elenco, g);
      if (!r || pxDaFile.get(g.id)?.mtime === r.mtime) continue;
      try {
        const res = await fetch(`api/personaggi/${encodeURIComponent(r.file)}`, { cache: 'no-store' });
        const o = res.ok ? await res.json() : null;
        pxDaFile.set(g.id, { mtime: r.mtime, px: Number.isFinite(Number(o?.scelte?.puntiEsperienza)) ? Number(o.scelte.puntiEsperienza) : null, livello: Array.isArray(o?.livelli) ? o.livelli.length + 1 : null });
      } catch { /* resta il valore di prima */ }
    }
    const firma = JSON.stringify([db, [...pxDaFile].map(([id, v]) => [id, v.px, v.livello])]);
    if (firma === stato.firmaPx) return false;
    stato.firmaPx = firma;
    stato.db = db;
    return true;
  };
  // i PX attuali di ogni giocatore, dal file del suo PG (scelte.puntiEsperienza); altrimenti i PX iniziali comuni
  const pxGiocatori = () => Object.fromEntries((stato.db?.giocatori ?? []).map((g) => [g.id, pxDaFile.get(g.id)?.px ?? stato.db?.impostazioni?.baseline ?? 0]));
  // lotto 214 (Direttore §9.4, §9.8.2): il livello raggiunto nella scheda, che dopo un avanzamento autorizzato senza PX è più alto di quello dei PX; il Titolo lo segue
  const livelliPg = () => Object.fromEntries((stato.db?.giocatori ?? []).map((g) => [g.id, pxDaFile.get(g.id)?.livello ?? null]).filter(([, l]) => l !== null));
  const salvaPxDb = () => archivioPx.modifica();
  // «Assegna PX della partita»: applica i delta ai PG presenti come Modifica master «diretta» su puntiEsperienza
  const assegnaPx = async (partita) => {
    const p = ctx.dati.px_partita;
    const pxPrima = pxGiocatori(); // gli stessi PX per il delta e per gli importi registrati (un aggiornamento in mezzo non li sposta)
    const livelliSch = livelliPg();
    const delta = deltaAssegnazione(partita, pxPrima, p, livelliSch);
    // 25/10/2026: chi supera la soglia del livello successivo (solo un avviso, calcolato sui PX di prima)
    const livelli = passaggiDiLivello(partita, pxPrima, p, livelliSch).map((x) => frasePassaggio(x, stato.db.giocatori.find((g) => g.id === x.id)?.pg || x.id));
    const etichetta = `PX della partita del ${partita.data || new Date().toISOString().slice(0, 10)}`;
    const senzaPg = [];
    for (const [id, d] of Object.entries(delta)) {
      const g = stato.db.giocatori.find((x) => x.id === id);
      const r = g ? fileDelGiocatore(stato.elenco, g) : null;
      if (!r) { senzaPg.push(g?.pg || id); continue; }
      const res = await fetch(`api/personaggi/${encodeURIComponent(r.file)}`, { cache: 'no-store' });
      if (!res.ok) { senzaPg.push(g.pg || id); continue; }
      const pg = await res.json();
      const dopo = patchPgAssegnazione(pg, d, etichetta);
      const put = await fetch(`api/personaggi/${encodeURIComponent(r.file)}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dopo) });
      if (!put.ok) throw new Error((await put.json().catch(() => ({}))).errore ?? `errore ${put.status} su ${r.file}`);
    }
    const idx = stato.db.partite.findIndex((m) => m.id === partita.id);
    if (idx >= 0) stato.db.partite[idx] = partitaAssegnata(partita, pxPrima, new Date().toISOString().slice(0, 10), p, livelliSch);
    archivioPx.modifica();
    await archivioPx.salva();
    avviso(senzaPg.length ? `PX assegnati. Senza PG associato (non aggiornati): ${senzaPg.join(', ')}. Collegali in «Impostazioni».` : 'PX della partita assegnati ai PG presenti (Modifica master).', { tipo: senzaPg.length ? 'info' : 'ok', durata: 8000 });
    if (livelli.length) avviso(`⚠ ${livelli.join(' ')}`, { tipo: 'info', durata: 15000 });
    await aggiorna(true);
    disegna();
  };

  // 21/10/2026, parte B: dispositivi (tablet) collegati, per «Tablet e personaggi scelti» (si ridisegna solo se
  // cambia: un nuovo tablet, un nuovo abbinamento, o il tempo trascorso che cambia la parola — «un minuto» → «2 minuti»)
  const aggiornaDispositivi = async () => {
    const elenco = await leggiDispositivi();
    if (!elenco) return false;
    const firma = JSON.stringify(elenco);
    if (firma === stato.firmaDispositivi) return false;
    stato.firmaDispositivi = firma;
    stato.dispositivi = elenco;
    return true;
  };

  const nascondiGalleria = async () => {
    try {
      stato.galleria = (await nascondiATutti()).indice;
      stato.firmaGalleria = null;
      avviso('Immagine nascosta a tutti.', { chiave: 'galleria' });
    } catch (e) { avvisoErrore(`Immagine non nascosta: ${e.message}`); }
    disegna();
  };

  // bestiario: si rilegge a ogni giro, si rivalida solo se un file è cambiato (nome e mtime)
  const aggiornaBestiario = async () => {
    const lista = await elencoNemici();
    const firma = JSON.stringify(lista.map((x) => [x.file, x.mtime]));
    if (firma === stato.firmaBestiario) return false;
    stato.firmaBestiario = firma;
    stato.bestiario = vociBestiario(lista, ctx.dati);
    return true;
  };

  const turnoDi = (r) => {
    const t = stato.scontro ? diTurno(stato.scontro) : null;
    return !!t && t.tipo === 'pg' && t.chiave === chiaveDaFile(r.file);
  };

  // 12/10 (Marcello): aprendo il Tavolo, lo scontro in corso sta in cima con «Apri la mappa e continua lo scontro»
  const aggiornaInCorso = async () => {
    const [scontri, scene] = await Promise.all([fetch('api/scontri', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : [])), elencoScene().catch(() => [])]);
    const lista = scontriInCorso(scontri, scene);
    if (JSON.stringify(lista) === JSON.stringify(stato.inCorso ?? [])) return false;
    stato.inCorso = lista;
    return true;
  };
  /** Scontro senza scena: si propone di collegarne una (fra quelle che ci sono, o una nuova) e si apre la mappa. */
  async function collegaScenaUi(sc) {
    let scene = [];
    try { scene = await elencoScene(); } catch (e) { avvisoErrore(`Scene non lette: ${e.message}`); return; }
    // lotto 273: il nome della scena nuova è quello dello scontro, ma se è già di un'altra scena diventa «… 2»
    const nomeNuova = nomeLibero(sc.nome, scene.map((v) => v.nome));
    const scelta = await apriFinestrella('collega-scena', `Collega una scena a «${sc.nome}»`, (fine) => {
      const sel = h('select', { 'aria-label': 'Scena' },
        h('option', { value: '' }, `Nuova scena «${nomeNuova}»`),
        scene.map((v) => h('option', { value: v.id }, `${v.nome}${v.collegamento?.scontro || v.collegamento?.bozza ? ' (già collegata: cambierà collegamento)' : ''}`)));
      return [
        h('p', {}, 'Lo scontro non ha una mappa. Scegli la scena da collegare: si apre con lo scontro già attivo (Round e turno come sono).'),
        h('label', { class: 'finestrella-campo' }, h('span', {}, 'Scena'), sel),
        h('div', { class: 'riga-azioni finestrella-azioni' },
          h('button', { type: 'button', class: 'btn', onclick: () => fine(null) }, 'Annulla'),
          h('button', { type: 'button', class: 'btn primario', onclick: () => fine({ id: sel.value }) }, 'Collega e apri la mappa')),
      ];
    });
    if (!scelta) return;
    try {
      const base = scelta.id ? await leggiScena(scelta.id) : nuovaScena({ id: idScena(nomeNuova), nome: nomeNuova, dati: ctx.dati, semplice: semplicePredefinita(ctx.dati), nebbiaConPg: ctx.dati.mappa.visuale.automatica_predefinita });
      const esito = await salvaScena(collegaAScontro(base, sc.id));
      if (esito.conflitto) { avvisoErrore('La scena è stata cambiata in un’altra finestra: riprova.'); return; }
      ctx.azioni.mappa(esito.scena.id);
    } catch (e) { avvisoErrore(`Scena non collegata: ${e.message}`); }
  }
  /**
   * 13/10 (segnalazione urgente di Marcello): «🛠 Questo PC è il master», oppure il motivo per cui non lo è e che cosa
   * fare. Prima i pulsanti «Modifica master» e «± Bonus di circostanza» sparivano senza dire niente.
   */
  const rigaStatoMaster = () => {
    const s = ctx.statoMaster;
    if (!s) return null;
    return h('p', { class: `riga-stato-master ${s.master ? 'si' : 'no'}`, role: 'status' },
      h('strong', {}, s.master ? '🛠 Questo PC è il master' : s.testo),
      s.motivo ? h('span', { class: 'nota' }, ` · Motivo: ${s.motivo}${s.cosaFare ? ` ${s.cosaFare}` : ''}`) : null);
  };

  /** La testa «Scontro in corso»: uno per scontro aperto, ognuno con il suo pulsante. */
  const testaInCorso = () => {
    const lista = stato.inCorso ?? [];
    if (!lista.length) return null;
    return h('section', { class: 'riquadro scontri-in-corso', 'aria-label': 'Scontri in corso' }, lista.map((sc) => {
      const turno = stato.scontro?.id === sc.id ? diTurno(stato.scontro)?.nome ?? null : null;
      return h('div', { class: 'scontro-in-corso' },
        h('div', { class: 'scontro-in-corso-testo' },
          h('strong', {}, '⚔ Scontro in corso: ', sc.nome),
          h('span', { class: 'nota' }, ` · Round ${sc.round ?? '—'}${turno ? ` · di turno ${turno}` : ''}${sc.scena ? ` · mappa «${sc.scena.nome}»${sc.altreScene ? ` (e altre ${sc.altreScene})` : ''}` : ' · nessuna mappa collegata'}`)),
        sc.scena
          ? h('button', { type: 'button', class: 'btn primario btn-grande', title: 'Apre la mappa della scena collegata, con lo scontro già attivo: Round, turno e pedine come erano', onclick: () => ctx.azioni.mappa(sc.scena.id) }, '🗺 Apri la mappa e continua lo scontro')
          : h('button', { type: 'button', class: 'btn primario btn-grande', title: 'Lo scontro non ha una scena: qui sotto c’è lo scontro nella plancia; il pulsante propone di collegare una scena', onclick: () => { document.querySelector('.scontro-pannello')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); collegaScenaUi(sc); } }, 'Apri lo scontro e collega una scena'));
    }));
  };
  // fase 2, lotto 7: chi ha il tablet collegato (server.mjs → /api/tablet) e il campanellino
  const aggiornaTablet = async () => {
    const r = await fetch('api/tablet', { cache: 'no-store' });
    if (!r.ok) return false;
    const corpo = await r.json();
    const collegati = (corpo.collegati ?? []).slice().sort();
    // A.122: chi è Aiuto-master (si perde a fine scontro o al riavvio del server)
    const aiuto = corpo.aiutoMaster ?? null;
    if (JSON.stringify(collegati) === JSON.stringify(stato.tablet ?? []) && JSON.stringify(aiuto) === JSON.stringify(stato.aiutoMaster ?? null)) return false;
    stato.tablet = collegati;
    stato.aiutoMaster = aiuto;
    return true;
  };
  // A.122: «Rendi Aiuto-master» / «Revoca» (il server ne tiene uno solo)
  async function rendiAiuto(p) {
    try {
      const r = await fetch('api/tablet/aiuto-master', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pg: p.chiave, nome: p.nome, scontro: stato.scontro?.id ?? null }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { avvisoErrore(`Aiuto-master non assegnato: ${j.errore ?? r.status}`, { chiave: 'aiuto-master' }); return; }
      stato.aiutoMaster = j.aiutoMaster;
      avviso(`🛡 ${p.nome} è Aiuto-master: dal suo tablet muove il PG del turno attivo, per questo scontro.`, { chiave: 'aiuto-master' });
    } catch (e) { avvisoErrore(`Aiuto-master non assegnato: ${e.message}`, { chiave: 'aiuto-master' }); }
    disegna();
  }
  async function revocaAiuto(p) {
    try {
      const r = await fetch('api/tablet/aiuto-master', { method: 'DELETE' });
      if (!r.ok) throw new Error(`errore ${r.status}`);
      stato.aiutoMaster = null;
      avviso(`Revocato: ${p.nome} non è più Aiuto-master.`, { chiave: 'aiuto-master' });
    } catch (e) { avvisoErrore(`Revoca non riuscita: ${e.message}`, { chiave: 'aiuto-master' }); }
    disegna();
  }
  async function chiamaTablet(p) {
    try {
      const r = await fetch('api/tablet/avviso', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pg: p.chiave, nome: p.nome, tipo: 'muovi', scontro: stato.scontro?.id ?? null }) });
      const { consegnati = 0 } = await r.json().catch(() => ({}));
      if (consegnati) avviso(`🔔 Chiesto a ${p.nome} di muovere (avviso sul suo tablet).`, { chiave: 'campanello' });
      else avvisoErrore(`Il tablet di ${p.nome} non è collegato: la pagina deve essere aperta (senza HTTPS gli avvisi non arrivano a pagina chiusa).`, { chiave: 'campanello' });
    } catch (e) { avvisoErrore(`Avviso non mandato: ${e.message}`, { chiave: 'campanello' }); }
  }

  // rilegge l'elenco e i file cambiati dei personaggi al tavolo (confronto sull'mtime)
  // 12/10: la fascia «cartella vuota» e' cambiata? allora si ridisegna
  let cambiatoAvvio = false;
  const visti = new Map(); // file → mtime letto
  // lotto 265: «Riapri lo scontro» (src/ui/riapri-scontro.js): il server rimette lo stato com'era; qui i file dei PG si riallineano al Round dello
  // scontro come per uno scontro che comincia (seguiScontro: «nuovo»), e il Tavolo lo mostra subito
  const riapriDalTavolo = (id, nome, da) => riapriScontro({
    id, nome, da,
    dopo: async (scontro) => {
      const prima = stato.scontro;
      stato.scontro = scontro;
      stato.avvisoScontro = null;
      await seguiScontro(prima, scontro);
      stato.scontriChiusi = await leggiScontriChiusi();
      disegna();
    },
  });
  const aggiorna = async (forza = false) => {
    const [elenco, selezione] = await Promise.all([elencoCartella(), forza ? Promise.resolve(stato.selezione) : leggiSelezione()]);
    if (!stato.attivo) return;
    // 12/10: la cartella dei personaggi e' vuota? si richiede a ogni giro, cosi' la fascia sparisce dopo un ripristino
    const vuoto = elenco && elenco.length === 0 ? await leggiAvvioVuoto() : null;
    if (JSON.stringify(vuoto) !== JSON.stringify(stato.avvioVuoto)) { stato.avvioVuoto = vuoto; cambiatoAvvio = true; }
    if (!elenco) { stato.errore = 'cartella personaggi/ non leggibile: il server è acceso?'; aggiornaIndicatore(); return; }
    stato.errore = null;
    stato.elenco = elenco;
    stato.selezione = selezione;
    const ultimi = ultimiPerPersonaggio(elenco);
    let cambiato = forza || cambiatoAvvio;
    cambiatoAvvio = false;
    // carta sola di un PG (pannello della mappa): il suo file si legge anche se non è «al tavolo»
    const pgSolo = /^partecipante:pg:(.+)$/.exec(ctx.soloCarta?.() ?? '')?.[1];
    const daLeggere = [...selezione, ...(pgSolo ? [...ultimi.keys()].filter((k) => stessaChiave(k, pgSolo) && !selezione.includes(k)) : [])];
    for (const k of daLeggere) {
      const r = ultimi.get(k);
      if (!r || visti.get(r.file) === r.mtime) continue;
      try {
        const testo = await leggiCartella(r.file);
        stato.testi.set(r.file, testo);
        stato.viste.set(r.file, vistaAlRound(r.file, testo));
        stato.errori.delete(r.file);
      } catch (e) {
        stato.errori.set(r.file, e.message);
      }
      visti.set(r.file, r.mtime);
      cambiato = true;
    }
    try {
      if (await aggiornaBestiario()) cambiato = true;
    } catch (e) {
      stato.errore = e.message;
    }
    try {
      if (await aggiornaVeicoli()) cambiato = true;
      // lotto 175 (A.233): scena e capitolo della campagna, per il gruppo «Campagna» della testata
      const mo = await leggiMomento();
      if (mo && JSON.stringify(mo) !== JSON.stringify(stato.momento)) { stato.momento = mo; cambiato = true; }
      // lotto 215: quanti punti ha già messo, sul tablet, chi sta assegnando l'adeguamento delle Abilità
      const av = await leggiAvanzamenti();
      if (JSON.stringify(av) !== JSON.stringify(stato.avanzamenti ?? {})) { stato.avanzamenti = av; cambiato = true; }
    } catch (e) {
      stato.errore = e.message;
    }
    try {
      if (await aggiornaGalleria()) cambiato = true;
      if (stato.erroreGalleria) { stato.erroreGalleria = null; cambiato = true; }
    } catch (e) {
      // lotto 249: il motivo del server arriva alla tab, invece di diventare «Nessuna immagine» (la tab lo diceva
      // in un commento e non sullo schermo: un avviso che non dice niente a nessuno)
      if (stato.erroreGalleria !== e.message) { stato.erroreGalleria = e.message; cambiato = true; }
    }
    try {
      // PX della partita: solo sul PC del master (il server risponde 403 agli altri)
      if (ctx.master && !ctx.inMappa && await aggiornaPx()) cambiato = true;
    } catch { /* non master o senza server: la tab non compare */ }
    try {
      if (await aggiornaTablet()) cambiato = true;
    } catch { /* senza server dei tablet: nessun indicatore */ }
    try {
      // 21/10/2026, parte B: solo sul PC del master (l'API rifiuta gli altri)
      if (ctx.master && await aggiornaDispositivi()) cambiato = true;
    } catch { /* non master o senza server: il riquadro resta com'era */ }
    // 12/10: scontri in corso con la loro scena, per la testa del Tavolo («Apri la mappa e continua lo scontro»)
    try {
      if (!ctx.inMappa && await aggiornaInCorso()) cambiato = true;
    } catch { /* senza elenco: la testa non compare */ }
    // lotto 265: gli scontri chiusi, per «Riapri lo scontro» (solo il PC del master, e solo quando non c'è uno scontro aperto)
    try {
      if (ctx.master && !stato.scontro) {
        const chiusi = await leggiScontriChiusi();
        if (JSON.stringify(chiusi) !== JSON.stringify(stato.scontriChiusi ?? [])) { stato.scontriChiusi = chiusi; cambiato = true; }
      }
    } catch { /* senza elenco: la voce non compare */ }
    // scontro aperto: si rilegge quando cambia la revisione (un'altra finestra, un altro PC)
    try {
      const aperto = await leggiScontroAperto();
      if (!aperto && stato.scontro) { stato.scontro = null; cambiato = true; }
      if (aperto && (aperto.id !== stato.scontro?.id || aperto.revisione !== stato.scontro?.revisione)) {
        stato.scontro = await leggiScontro(aperto.id);
        cambiato = true;
      }
    } catch (e) {
      stato.errore = e.message;
    }
    if (!stato.attivo) return;
    stato.ultimo = Date.now();
    if ((cambiato || stato.sceltaAperta) && custode.puoRidisegnare()) disegna();
    else aggiornaIndicatore();
    // anche quando il Round lo fa avanzare un'altra finestra della plancia (§5.18: una volta per Round)
    void applicaPeriodici();
  };
  const aggiornaIndicatore = () => {
    const el = radice.querySelector('.plancia-aggiornato');
    if (el) el.textContent = stato.errore ?? testoAggiornato(stato.ultimo);
  };

  disegna();
  leggiRete().then((r) => { stato.rete = r; if (custode.puoRidisegnare()) disegna(); });
  // tornando da una scheda («← Torna al tavolo»): lo stesso punto di prima, a plancia completa
  aggiorna().then(() => { disegna(); if (Number.isFinite(ctx.scorrimento)) window.scrollTo(0, ctx.scorrimento); });
  const giro = setInterval(() => aggiorna(), INTERVALLO_MS);
  const orologio = setInterval(aggiornaIndicatore, 1000);
  const ferma = () => { void archivioPx.salva(); stato.attivo = false; clearInterval(giro); clearInterval(orologio); custode.smonta(); };
  // la mappa ridisegna la carta sola quando cambia il token scelto
  ferma.ridisegna = () => disegna();
  // lotto 6: un solo «Avanti» per mappa, plancia e vista giocatori: la barra dell'Iniziativa usa questo, con la stessa
  // coda delle modifiche e la stessa revisione dello scontro
  // prima si rilegge lo scontro (un movimento «Libero» della mappa può averne cambiato la revisione)
  ferma.avanti = async () => { await aggiorna(); return modifica((x) => avanti(x, undefined, { indietroMax: ctx.dati.mappa.iniziativa.indietro_max })); };
  // «Indietro» (07/10): lo stesso della plancia; puoIndietro per il pulsante della barra
  ferma.indietro = () => indietroUi();
  ferma.puoIndietro = () => anteprimaIndietro(stato.scontro);
  // «Reimposta Iniziativa» (07/10): la stessa della plancia, per la barra dell'Iniziativa della mappa
  ferma.reimposta = (id = null) => reimpostaUi(id);
  // 08/10: «Fine scontro» dalla mappa, lo stesso della plancia (lo scontro passa in scontri/archivio/)
  ferma.fine = async () => { await aggiorna(); return modifica((x) => chiudiScontro(x)); };
  // la finestra «Iniziativa» per chi è ancora senza (pulsante «Iniziativa…» della barra)
  ferma.chiediIniziativa = () => iniziativaUi(null);
  // musica di fondo dello scontro (07/10), dalla barra della mappa
  ferma.impostaMusica = async (file) => { await aggiorna(); return modifica((x) => cambiaMusica(x, file)); };
  ferma.aggiorna = () => aggiorna();
  // ZoC della mappa (07/10): «Attacca!» dell'avversario con il bersaglio già scelto, dall'avviso dell'Attacco di
  // Opportunità; false se non si può (PG: l'attacco si fa dalla sua scheda). Lotto 259: anche un nemico senza attacchi nel profilo apre il pannello, che scrive «attacco descritto al tavolo»
  // fase 2, lotto 3: `dichiarazione` dalla linea di tiro (distanza, Copertura), modificabile nel pannello
  ferma.attaccaContro = (idDa, idContro, dichiarazione = {}) => {
    const p = (stato.scontro?.partecipanti ?? []).find((x) => x.id === idDa);
    if (!p || p.tipo === 'pg') return false;
    const ultimi = ultimiPerPersonaggio(stato.elenco);
    const alTavolo = stato.selezione.map((k) => ultimi.get(k) ?? { mancante: k });
    const bersagli = bersagliPer(p, alTavolo);
    bersagli.sort((a, b) => (b.id === idContro) - (a.id === idContro));
    apriAttaccoNemico(ctx, p, { bersagli, registra: (a) => modifica((x) => registraAttacco(x, a)), registraDescritto: (a) => modifica((x) => registraAttaccoDescritto(x, a)), avviso: (att) => avvisoLimiteAttacco(stato.scontro, p, att), dichiarazione, movimentoMappa: () => leggiMovimentoRound(stato.scontro.id, p.id) });
    return true;
  };
  ferma.puoAttaccare = (idDa) => { const p = (stato.scontro?.partecipanti ?? []).find((x) => x.id === idDa); return !!p && p.tipo !== 'pg'; };
  return ferma;
}

function testoAggiornato(ms) {
  if (!ms) return 'lettura della cartella…';
  const s = Math.max(0, Math.round((Date.now() - ms) / 1000));
  return `aggiornato ${s} s fa`;
}

/** Elenco dei personaggi della cartella con la casella «al tavolo». */
function sceltaAlTavolo(stato, ultimi, salva) {
  const scelti = new Set(stato.selezione);
  const nomi = [...ultimi.keys()].sort((a, b) => a.localeCompare(b, 'it'));
  // file di personaggi diversi con nomi che si confondono (bug del 04/10/2026): su Windows «Lucas» e «LUCAS» possono
  // finire nello stesso file; i PG nuovi prendono un suffisso, quelli di prima vanno controllati a mano
  const confusi = nomiCheSiConfondono(stato.elenco);
  return h('section', { class: 'riquadro plancia-scelta', 'aria-label': 'Chi è al tavolo' },
    h('h2', {}, 'Chi è al tavolo'),
    confusi.length ? h('div', { class: 'riquadro attenzione' }, confusi.map((c) => h('p', {},
      h('strong', {}, `Da controllare: ${c.nomi.map((x) => x.replace(/-/g, ' ')).join(' e ')}`),
      ` — ${c.motivo}. Su Windows i loro file possono finire nello stesso file: apri ciascuno e controlla che siano personaggi diversi. I PG nuovi prendono un nome di file con un suffisso («-2»).`))) : null,
    nomi.length ? h('ul', { class: 'plancia-scelta-elenco' }, nomi.map((k) => h('li', {},
      h('label', {}, h('input', {
        type: 'checkbox', checked: scelti.has(k),
        onchange: (e) => salva(e.target.checked ? [...stato.selezione, k] : stato.selezione.filter((x) => x !== k)),
      }), ` ${k.replace(/-/g, ' ')} `, h('small', { class: 'nota' }, ultimi.get(k).file)))))
      : h('p', { class: 'vuoto' }, 'La cartella personaggi/ è vuota: i personaggi ci arrivano salvandoli nell’app con il server acceso, o copiando i file.'));
}

const barra = (classe, etichetta, attuale, massimo) => h('div', { class: `plancia-barra ${classe}` },
  h('span', { class: 'barra-etichetta' }, etichetta),
  h('span', { class: 'barra-traccia', role: 'meter', 'aria-label': etichetta, 'aria-valuemin': 0, 'aria-valuemax': massimo, 'aria-valuenow': attuale },
    h('span', { class: 'barra-riempimento', style: `width: ${riempimento(attuale, massimo)}%` })),
  h('span', { class: 'barra-numero' }, `${attuale} / ${massimo}`));

const pillola = (titolo, valore, provenienza, classe = '') => (provenienza
  ? infoValore(h('strong', {}, numero(valore)), { titolo: `${titolo}: ${numero(valore)}`, provenienza }, { classe: `pillola-plancia ${classe}`.trim() })
  : h('strong', { class: `pillola-plancia ${classe}`.trim() }, numero(valore)));

/** Scheda compatta di un PG: risorse, AR e Difese, condizioni, Stati, armi in mano; evidenziata se è di turno. */
function cartaPg(ctx, v, r, diTurnoOra = false, colpito = null, durate = [], roundOra = null) {
  const apri = () => ctx.azioni.apri(r);
  // A.159: Morente, con i Round che restano contati sul Round dello scontro (src/morente.js)
  const morente = v.morente ? { ...v.morente, round: roundRimasti(v.sessione?.morente, roundOra ?? v.sessione?.round ?? 1) ?? v.morente.round } : null;
  const condizioni = [
    morente ? null : v.ferite?.grado ? `Ferita ${v.ferite.nome}` : null,
    v.affaticamento?.grado ? v.affaticamento.nome : null,
    v.corruzione?.grado ? v.corruzione.nome : null,
  ].filter(Boolean);
  const arPrincipale = v.ar?.valori.find((x) => x.principale) ?? v.ar?.valori[0] ?? null;
  return h('article', { class: `carta-plancia${diTurnoOra ? ' di-turno' : ''}`, 'aria-label': diTurnoOra ? `${v.nome}, di turno` : v.nome },
    h('header', { class: 'carta-plancia-testa' },
      v.ritratto ? h('img', { class: 'ritratto-plancia', src: v.ritratto, alt: '' }) : null,
      h('div', {},
        h('h2', {}, h('button', { type: 'button', class: 'btn-link nome-plancia', title: `Apri ${v.nome} (le modifiche si fanno nella sua scheda)`, onclick: apri }, v.nome)),
        h('p', { class: 'nota' }, `${v.livello}° livello · ${v.completa ? [v.corporazione, v.classi.map((c) => `${c.nome} ${c.grado}`).join(', ')].filter(Boolean).join(' · ') : 'scheda incompleta'}`),
        // lotto 194: a che punto è l'adeguamento delle Abilità, così il Direttore non passa la serata a chiedere
        (() => {
          const ad = conAvanzamentoTablet(v.adeguamento, ctx.avanzamenti?.()?.[v.chiaveCartella] ?? null);
          return ad && ad.stato !== 'adeguato'
            ? h('p', { class: `nota adeguamento-plancia adeguamento-${ad.stato.replace(' ', '-')}${ad.sulTablet ? ' sul-tablet' : ''}` }, `Abilità: ${ad.testo}`)
            : null;
        })()),
      v.completa && colpito && ctx.scontroAperto?.() ? pulsanteColpito(ctx, () => colpito(v, r)) : null),
    // «Modifica master» (12/10/2026): solo sul PC del server; apre la scheda in modalità master
    ctx.master !== true ? h('p', { class: 'plancia-master nota non-master', title: ctx.statoMaster?.motivo ?? null }, RIGA_CARTA_NON_MASTER) : h('p', { class: 'plancia-master' },
      ctx.azioni.modificaMaster ? h('button', { type: 'button', class: 'btn btn-piccolo btn-modifica-master', title: `Apre la scheda di ${v.nome} in modalità master: ogni valore si può correggere, ogni modifica viene registrata e si può annullare`, onclick: () => ctx.azioni.modificaMaster(r) }, '🛠 Modifica master') : null,
      v.completa && ctx.mandaCircostanza ? h('button', { type: 'button', class: 'btn btn-piccolo btn-bonus-master', title: `Manda a ${v.nome} un bonus o malus di circostanza: lo vede sulla scheda («dal master») e non lo può togliere`, onclick: () => ctx.mandaCircostanza(v, r) }, '± Bonus di circostanza') : null,
      ...(v.circostanzeMaster ?? []).map((x) => h('span', { class: 'etichetta etichetta-master', title: 'Bonus di circostanza mandato dal master' }, `${x.valore > 0 ? '+' : '−'}${Math.abs(x.valore)}${x.nota ? ` ${x.nota}` : ''}${x.scontro ? ' (scontro)' : ''} `,
        ctx.togliCircostanzaMaster ? h('button', { type: 'button', class: 'btn-link', 'aria-label': 'Togli il bonus', title: 'Togli il bonus', onclick: () => ctx.togliCircostanzaMaster(v, r, x.id) }, '✕') : null))),
    v.completa ? [
      barra('risorsa-pv', 'PV', v.pv.attuali, v.pv.massimo),
      v.pm ? barra('risorsa-pm', 'PM', v.pm.attuali, v.pm.massimo) : null,
      barra('risorsa-pe', 'PE', v.pe.attuali, v.pe.massimo),
      h('p', { class: 'plancia-valori' },
        arPrincipale ? h('span', {}, 'AR ', pillola('AR', arPrincipale.valore, arPrincipale.provenienza, 'pillola-ar'),
          ...v.ar.valori.filter((x) => x !== arPrincipale).map((x) => h('small', { class: 'nota' }, ' · ', x.etichetta, ' ', pillola(`AR ${x.etichetta}`, x.valore, x.provenienza)))) : null,
        v.difese ? h('span', {}, ' · Difese ', pillola('Difese', v.difese.valore, v.difese.provenienza)) : null),
      // A.159: il contatore di Morente in evidenza, con l'avviso a 0 (decide il master)
      morente ? h('p', { class: `plancia-morente${morente.round === 0 ? ' morente-zero' : ''}`, role: 'status' },
        h('strong', {}, `${morente.nome} — ${morente.round} Round`),
        h('small', { class: 'nota' }, ` su ${morente.iniziale} (COS)`),
        morente.round === 0 && morente.avviso ? h('span', { class: 'etichetta avviso-morente' }, morente.avviso) : null) : null,
      h('p', { class: 'plancia-condizioni' }, condizioni.length ? condizioni.map((c) => h('span', { class: 'etichetta condizione-plancia' }, c)) : morente ? null : h('span', { class: 'nota' }, 'Nessuna Ferita, Affaticamento o Corruzione')),
      v.stati.length ? h('p', { class: 'plancia-stati' }, v.stati.map((s) => {
        const d = durate.find((x) => x.tipo === 'stato' && x.nome === s.nome);
        return h('span', { class: 'etichetta stato-plancia', title: d ? `fino alla fine del Round ${d.al}` : null }, d ? `${s.nome} · ${d.rimasti} Round` : s.nome);
      })) : null,
      // modificatori temporanei e circostanze segnati nella scheda (src/temporanei.js, src/circostanze.js)
      v.modificatori?.length ? h('p', { class: 'plancia-modificatori' }, h('small', { class: 'nota' }, 'Modificatori: '), v.modificatori.map((x) => h('span', { class: 'etichetta' }, x))) : null,
      // N2: le volte in cui il giocatore ha proceduto nonostante un avviso (src/storico.js), per il master
      (() => { const righe = procediComunque(v.sessione); return righe.length ? h('details', { class: 'plancia-storico' }, h('summary', {}, `⚠ Procedi comunque (${righe.length})`), h('ul', {}, righe.slice(0, 10).map((x) => h('li', {}, h('small', { class: 'nota' }, `${new Date(x.quando).toLocaleString('it-IT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })} · `), x.testo.replace(/^procedi comunque: /, ''))))) : null; })(),
      // durate di Tecniche e incantesimi attivati dalla scheda, incantesimi subiti, con i Round che restano (src/round-scontro.js)
      rigaDurate(durate, 'tecnica', 'Tecniche in corso'),
      rigaDurate(durate, 'incantesimo', 'Incantesimi in corso'),
      rigaDurate(durate, 'subito', 'Su di lui'),
      v.armi.length ? h('ul', { class: 'plancia-armi' }, v.armi.map((a) => h('li', {},
        h('span', {}, a.moduloDi ? `↳ ${a.nome}` : a.nome, a.rotta ? h('small', { class: 'motivo' }, ' (Rotta)') : null),
        h('span', {}, ' VA ', pillola(`VA ${a.nome}`, a.va, a.provenienza), ' · danno ',
          a.provenienzaDanno ? infoValore(h('strong', {}, a.danno), { titolo: `Danno ${a.nome}: ${a.danno}`, provenienza: a.provenienzaDanno }) : h('strong', {}, a.danno),
          // 03/11: i colpi del caricatore e quelli di scorta, «(15/30)»
          a.caricatore ? h('small', { class: 'nota plancia-caricatore', title: a.caricatore.scorta.length ? `Di scorta: ${a.caricatore.scorta.map((n) => `(${n}/${a.caricatore.capacita})`).join(' · ')}` : 'Nessun caricatore di scorta' },
            ' · ', a.caricatore.colpi === null ? 'senza caricatore' : `(${a.caricatore.colpi}/${a.caricatore.capacita})`,
            a.caricatore.scorta.length ? ` · scorta ${a.caricatore.scorta.map((n) => `(${n}/${a.caricatore.capacita})`).join(' ')}` : '') : null))))
        : h('p', { class: 'nota' }, 'Nessuna arma in mano.'),
    ] : h('p', { class: 'nota' }, 'Il personaggio non ha ancora Corporazione, Addestramento e Classe.'));
}

/** «Colpito» (pezzo 4): serve uno scontro aperto, dove il colpo si registra e si può annullare. */
export function pulsanteColpito(ctx, apri) {
  return h('button', { type: 'button', class: 'btn btn-piccolo btn-colpito', onclick: apri }, 'Colpito');
}

function cartaMancante(k) {
  return h('article', { class: 'carta-plancia mancante' }, h('h2', {}, k.replace(/-/g, ' ')),
    h('p', { class: 'nota' }, 'Nessun file in personaggi/ con questo nome: è stato tolto o rinominato.'));
}

function cartaErrore(r, motivo) {
  return h('article', { class: 'carta-plancia mancante' }, h('h2', {}, chiaveDaFile(r.file).replace(/-/g, ' ')),
    h('p', { class: 'nota' }, motivo ? `File ${r.file} non leggibile: ${motivo}` : 'Lettura in corso…'));
}
