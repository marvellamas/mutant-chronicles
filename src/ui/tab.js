// Scheda digitale a tab (#/p/<id>): otto tab fissi (docs/layout-sd.md: Identità, Abilità, Combattimento,
// Poteri, Artefatti, Cibernetica, Inventario, Veicoli; Poteri contiene la Magia, con accesso
// agli incantesimi), Calendario (solo se attivo dall'ingranaggio: src/ui/calendario.js), docs/roadmap-equipaggiamento-e-scheda.md §3. I contenuti vengono da
// preparaTab() — gli stessi dati dei fogli di stampa, senza troncamenti — più la modalità
// tavolo: i valori attuali della sessione (src/sessione.js), che non si ricalcolano.
// Le penalità di Ferite, Affaticamento e Stati sono solo promemoria: i VA mostrati non le
// includono (le regole del cap. 5 sono situazionali).
import { allineaStorico } from '../storico.js';
import { datiTestata, statiAttiviVista, contoVa, modificatoriAttivi, sintesiMani, sintesiProtezioni, sintesiSintonizzazione, inColonne, variazioneDaTesto } from '../scheda-vista.js';
import { informa, chiedi, chiediTesto } from './finestrella.js';
import { mandaAvviso, chiAvvisa } from '../avvisi-invio.js';
import { registraVivo, azzeraVivi, regioneVivaSe } from './vivi.js';
import { tabellaRecuperoPm, tabellaRecuperoPv } from './tabelle.js';
import { incantesimiDaOggetti, incantesimoDiOggetto, attivazioneOggetto } from '../incantesimi-artefatti.js';
import { pannelloMedita, pulsanteMedita } from './medita.js';
import { aggiungiIncantesimoAMano, incantesimoPerId, cercaIncantesimi, togliIncantesimoAMano, avvisoLivelloAMano, origini, tipi as tipiAMano, tipoDi as tipoAMano, fraseTipo, classificaIncantesimoAMano, dataLeggibile, rigaRegistro as rigaRegistroAMano } from '../incantesimi-a-mano.js';
import { effettoIncantesimo } from '../descrizioni.js';
import { fasciaMaster, toccoMaster, notaCorrezione, sezioneRegistro, conMotivoMaster, bloccoLivelloMaster } from './master.js';
import { pulsanteSpostaPunti } from './sposta-punti.js';
import { pulsanteSchermoIntero } from './schermo-intero.js';
import { eUnaPietra, colorePietra, COLORI_PIETRA, PROMEMORIA_VINCOLO, statoVincolo, registraContatto, toglieContatto, GIORNI_VINCOLO } from '../pietre-di-luna.js';
import { apriTiro, sezioneTiri } from './tira-valore.js';
import { pianoGetto } from '../getti-artefatto.js';
import { costoRiserva, numeroRiserva, testoCosto, interoRiserva, testoCapacita } from '../cariche-mistiche.js';
import { prezzoArtefatto } from '../prezzi-artefatti.js';
import { alimentazioneSceglibile, eCyberArma, opzioniEsemplare, applicaAlimentazioneEsemplare } from '../cyberarma.js';
import { modelliProgetto, apriProgetto, scegliForma, scegliAlimentazione, registraTentativo, togliUltimoTentativo, chiudiProgetto, riapriProgetto, riepilogoProgetto, formaSceglibile, avvisiConsegna, avvisoNonConsegnata, esemplariDi, storicoDi, configurazioneConsegna, ESITI_TENTATIVO, NOMI_ESITO, ESITI_FINALI, NOMI_FINALE } from '../progetti.js';
import { circostanzeMasterAttive } from '../correzioni-master.js';
import { cristalliCyberArma, cambiaCristallo, coloreCristallo } from '../cyberarma.js';
import { conAvviso } from './procedi.js';
import { spegni, motivoLimite } from './spento.js';
import { h, segno, svuota } from './dom.js';
import { avviso } from './avvisi.js';
import { normalizzaTemporanei, variaTemporaneo, durataTemporaneo, togliTemporaneo, derivatiDi } from '../temporanei.js';
import { normalizzaCircostanze, aggiungiCircostanza, variaCircostanza, commutaCategoria, notaCircostanza, togliCircostanza, tutteSpuntate, TUTTO } from '../circostanze.js';
import { info, infoValore, etichettaMacro, pallini, listaProvenienza } from './tooltip.js';
import { stemma, iconaPagina } from './immagini.js';
import { classeMacrofamiglia } from '../palette.js';
import { gruppiIndiceIncantesimi } from '../indice-incantesimi.js';
import { formulaScomposizione, visioniPersonaggio, abilitaVista, intensitaStato, statiConImplicati } from '../condizioni.js';
import { vistaSalti } from '../salti.js';
import { rigaScelte } from './pannello-passi.js';
import { colore, riempimento, condizioniAttiveAbilita } from '../interfaccia.js';
import { statoMorente } from '../morente.js';
import { testoAttivazione } from '../attivazione-arma.js';
import { statoPoteri } from '../poteri-arma.js';
import { testoManifestazione } from '../manifestazione.js';
import { descriviFerite } from '../sessione.js';
import { elencoTrasformatori, statoTrasformatore, bersagliRicaricabili, fontiCec, pianoRicarica } from '../trasformatori.js';
import { statoUsiTalenti, quandoTorna } from '../usi-talenti.js';
import { confrontoLivelloPx, fraseLivelloPx } from '../px-partita.js';
import { statoIntegrita, oggettiRotti } from '../protezione.js';
import { schermaQualcosa, statoContenitore, statoSchermatura } from '../schermatura.js';
import { renderEquipaggiamento } from './equipaggiamento.js';
import { testoDanno } from '../stampa.js';
import { assegnaMani, infoNecSenzaConteggio, legendaModalita, aggiungiDanno, NOMI_FAMIGLIE_MUNIZIONI, NOMI_STATI, consumabili, normalizzaEquipaggiamento, testoEffettoOggetto, catalogo, risolvi, infoArtefattoVoce, infusiDi, regoleSintonizzazione, rapportoConversione, riserveNec, tempiProtezione, cambioProtezione, etichettaValore } from '../equipaggiamento.js';
import { dotazioneApplicata, crediti } from '../dotazioni.js';
import { provenienzaCarico } from '../carico.js';
import { talentiSituazionali } from '../talenti.js';
import { schedaTalento } from '../talenti-testi.js';
import { nomeCheSiApre } from './talento-leggibile.js';
import { riquadroAdeguamento, riquadroNotaDiPrima } from './adeguamento.js';
import { dettagliRicordati } from './apribili.js';
import { rigaProvenienzaIncantesimo, edizioneCorrenteIncantesimi, motivoIndietro } from '../provenienza-incantesimi.js';
import { gradiTaumaturgici } from '../incantesimi.js';
import {
  statoRicarica, disponibili, carichiniDi, celleTolte, riempiCaricatori, caricatoriDiScorta,
  costoOperazione, eProntoColpi, minutiRiempimento, testoMinuti, celleDettaglio, piMassimiCella, motivoRiempimento,
  riservaNonScalata, notaCaricatoriInMano,
} from '../ricarica.js';
import { leggiImpostazioni, salvaImpostazioni } from './storage.js';
import { pannelloAttacco, presetInAttesa } from './attacco.js';
// Galleria (N1, 13/10/2026): le immagini già mostrate dal master in questa campagna
import { apriGalleriaGiocatore } from './galleria-giocatori.js';
// «Cerca nella scheda» (13/10/2026): l'icona 🔍 della testata
import { cercaNellaScheda } from './cerca.js';
import { pugniPotenziati, profiloSenzArmi, profiloOndaInteriore, senzArmiDisponibile, SENZ_ARMI, ONDA, talentiAttacco, valoriDisciplina } from '../attacco.js';
import { pannelloLancio } from './lancio.js';
import { pulsanteMuovi } from '../round-scontro.js';
import { riquadroIncantesimiInCorso } from './incantesimi-in-corso.js';
import { sezioneRisorseInteriori, sezioneStoricoScelte, pannelloTecnica } from './tecniche.js';
import { tecnicaDi, testoFine } from '../tecniche.js';
import { statoPulsanteLancio, attivazioneInfusa, livelloVersione } from '../lancio.js';
import { nomeRiserva, nomeAlimentazione } from '../fonti.js';
import { tabCalendario, pannelloAttivazione, pannelloImportaCalendario, pulsanteImportaCalendario } from './calendario.js';
import { conOrdinale, delNome } from '../lingua.js';
import { regoleRiparazione, esitoRiparazione, vaRiparazione, riparabile } from '../riparazione.js';
import { annullaPerdita, togliRecupero, preventivoIntervento, riabilitazione } from '../umanita.js';
import { impiantiAttivabili, cartucceDi, impostaCartucce, somministra, statoProcessore, attivaChip, terminaChip, nuovoIntervalloChip } from '../impianti.js';
import { tabVeicoli, promemoriaConducente } from './veicoli.js';
import { consumabiliScheda, schedaConsumabile, rigaConsumabile, pannelloCreaConsumabile } from './consumabili.js';
import { incantesimiInCorso } from '../durate-incantesimi.js';
import { talentiDiPrimaPerScheda, testoTalentoDiPrima } from '../talenti-prima.js';

export const POSIZIONI_TAB = [
  { id: 'alto', etichetta: 'In alto, con Punti Eroe, PV e PM a sinistra (predefinita)' },
  { id: 'automatica', etichetta: 'Automatica (sinistra su schermi larghi, in basso su telefono e tablet)' },
  { id: 'sinistra', etichetta: 'Sinistra' },
  { id: 'basso', etichetta: 'In basso' },
];

// icone provvisorie (un carattere) finché la pagina non ha l'immagine nel manifesto (img/immagini.json)
const ICONE_TAB = { identita: '👤', abilita: '🎯', combattimento: '⚔', magia: '✦', poteri: '✦', artefatti: '🔮', cibernetica: '🦾', inventario: '🎒', veicoli: '🚗', calendario: '📅' };

/**
 * Otto tab fissi, uguali per tutti i personaggi (docs/layout-sd.md): «etichetta» nella riga, «titolo»
 * nel pannello, «icona» = id dell'immagine in img/pagine/ (Poteri usa per ora quella della Magia).
 */
export const TAB_FISSI = [
  { id: 'identita', etichetta: 'Identità' },
  { id: 'abilita', etichetta: 'Abilità' },
  { id: 'combattimento', etichetta: 'Combattimento' },
  { id: 'poteri', etichetta: 'Poteri', titolo: 'Poteri', icona: 'magia' },
  { id: 'artefatti', etichetta: 'Artefatti', titolo: 'Artefatti' },
  { id: 'cibernetica', etichetta: 'Cibernetica', titolo: 'Cibernetica' },
  { id: 'inventario', etichetta: 'Inventario', titolo: 'Inventario' },
  { id: 'veicoli', etichetta: 'Veicoli', titolo: 'Veicoli' },
];

/** Vecchi id dei tab che portano a uno dei fissi (#/p/<id>/t/magia apre Poteri). */
export const ALIAS_TAB = { magia: 'poteri' };

/**
 * Dalle tab di preparaTab (Identità, Abilità, Combattimento, Magia se c'è; Calendario aggiunto da
 * app.js) all'elenco fisso: i dati delle tab esistenti restano quelli; Poteri prende quelli della
 * Magia (null senza magia); i tab nuovi non hanno dati. Il Calendario resta in coda, se attivo.
 */
export function tabFissi(elenco) {
  const perId = new Map(elenco.map((t) => [t.id, t]));
  const fissi = TAB_FISSI.map((f) => {
    const origine = perId.get(f.da ?? f.id);
    return { ...f, titolo: (f.da ? f.titolo : origine?.titolo) ?? f.titolo ?? f.etichetta, dati: origine?.dati ?? null, contatore: origine?.contatore ?? null };
  });
  return [...fissi, ...elenco.filter((t) => t.id === 'calendario').map((t) => ({ ...t, etichetta: t.titolo }))];
}

/**
 * Contesto: { dati, tab: risultato di preparaTab, attiva: id della tab, scelte, livelli,
 *   sessione, massimi, penalita, posizione, puoAnnullareSessione, motivoNoSalita, messaggio,
 *   azioni: { vaiTab, sali, annullaLivello, stampa, esporta, modificaCreazione(passo?),
 *     nuovaSessione, annullaSessione, varia(campo, delta), imposta(campo, valore),
 *     commutaStato(id), convertiDistintivi, puntiEsperienza(v), note(v), posizione(v) },
 *   passi: { background, equipaggiamento }, ui }
 */
/**
 * «Scontro in corso» (08/10, tablet dei giocatori): con il server e il PG in uno scontro aperto, il pulsante per
 * muoverlo sulla mappa, attivo solo al suo turno; fuori turno dice chi è di turno.
 */
function riquadroScontro(ctx) {
  const s = ctx.roundScontro;
  const p = pulsanteMuovi(s);
  if (!p || !ctx.azioni.muoviSullaMappa) return null;
  return h('section', { class: `riquadro scontro-in-corso${s.diTurno ? ' tuo-turno' : ''}`, 'aria-label': 'Scontro in corso' },
    h('p', { class: 'scontro-in-corso-testo' }, h('strong', {}, 'Scontro in corso'), ` · ${s.nome} · Round ${s.round}`,
      h('br'), h('span', { class: p.attivo ? 'tuo-turno-testo' : 'nota' }, p.testo)),
    // lotto 247: fuori turno si apre lo stesso, con l'avviso e la riga nello storico (la mappa avvisa di nuovo prima di muovere)
    h('button', { type: 'button', class: `btn primario btn-muovi-mappa${p.avviso ? ' con-avviso' : ''}`,
      title: p.avviso ? `${p.avviso}. Puoi aprire la mappa e muovere lo stesso: resta una riga nello storico e nel registro dello scontro` : 'Apre la mappa dello scontro con il tuo PG scelto: tocca il quadretto di arrivo, poi «Conferma»',
      onclick: () => conAvviso(ctx.azioni.storico, { azione: 'muovere il PG sulla mappa', motivo: p.avviso, fai: () => ctx.azioni.muoviSullaMappa() }),
    }, '🗺 Muovi il PG sulla mappa'));
}

/** Il suggerimento dell'indicatore di salvataggio: il testo intero e, se c'è, il file. */
export const titoloSalvataggio = (s) => [s.testo, s.file ? `File: personaggi/${s.file}` : null].filter(Boolean).join(' · ');

export function renderTab(ctx) {
  azzeraVivi(); // i nodi della scheda sono nuovi: i valori vivi si registrano di nuovo (src/ui/vivi.js)
  const { tab, attiva, azioni } = ctx;
  // P4: se la scheda è stata aperta dalla linea di tiro, si mette sul Combattimento e apre «Attacca!» da sola
  apriDallaLineaDiTiro(ctx);
  const corrente = tab.tab.find((t) => t.id === attiva) ?? tab.tab[0];
  const id = tab.tab[0].dati;
  const livelloMax = ctx.dati.regole.avanzamento.livello_massimo;

  const ritratto = ctx.scelte.ritratto;
  // ingranaggio: il ritratto, sfumato, anche come sfondo dell'intestazione
  const conSfondo = ritratto && ctx.ritrattoIntestazione;
  const barra = h('header', { class: `barra-scheda${conSfondo ? ' con-ritratto' : ''}`, style: conSfondo ? `--ritratto: url("${ritratto}")` : null },
    ritratto ? h('img', { class: 'ritratto-testa', src: ritratto, alt: '' }) : null,
    h('div', { class: 'barra-titolo' },
      // stemma della Corporazione accanto al nome (img/corporazioni/<id>-96; senza file, niente)
      // playtest del 05/10/2026: il pulsante Mutant a sinistra del nome (la riga in alto non c'è più)
      h('div', { class: 'riga-titolo' }, ctx.marchio === false ? null : h('a', { class: 'marchio marchio-in-linea', href: '#/', title: 'Elenco dei personaggi' }, 'Mutant'),
        h('h1', { class: 'titolo-con-stemma' }, stemma(id.corporazione, '96', { classe: 'stemma-testa', alt: '', lato: 40 }), id.nome)),
      h('p', {}, h('strong', {}, `${id.livello}° livello`), ` · ${id.corporazione} · ${id.addestramento} · ${id.classi.map((c) => `${c.nome} ${c.grado}`).join(', ')}`),
      // riepilogo sempre visibile, in ogni tab: PV e PM attuali con la barra
      h('div', { class: 'riepilogo-risorse' },
        // il bordo dice «che cos'è» (palette: PV rosso, PM blu), la barra «come sta»
        barraRisorsa(ctx, 'PV', ctx.sessione.pvAttuali, ctx.massimi.pv, { classe: 'risorsa-pv', viva: { chiave: 'pvAttuali', leggi: () => ctx.sessione.pvAttuali } }),
        ctx.massimi.pm ? barraRisorsa(ctx, 'PM', ctx.sessione.pmAttuali, ctx.massimi.pm, { classe: 'risorsa-pm', viva: { chiave: 'pmAttuali', leggi: () => ctx.sessione.pmAttuali } }) : null)),
    h('div', { class: 'barra-azioni' },
      // aperta dalla plancia del Tavolo del Master (src/ui/ritorno.js)
      ctx.tornaAlTavolo ? h('button', { type: 'button', class: 'btn btn-torna-tavolo', onclick: ctx.tornaAlTavolo, title: 'Torna alla plancia del Tavolo del Master, allo stesso punto' }, '← Torna al tavolo') : null,
      // aperta dalla mappa di battaglia: grande e ben visibile (difetto 2 del 06/10/2026)
      ctx.tornaAllaMappa ? h('button', { type: 'button', class: 'btn primario btn-torna-mappa', onclick: ctx.tornaAllaMappa, title: 'Torna alla mappa: stessa scena, stesso zoom e stessa posizione' }, '← Torna alla mappa') : null,
      // Tavolo del Master, pezzo 6: solo con il server di Mutant
      // verifica del 06/10/2026: «Salvato sul PC del master alle hh:mm» (solo con il server)
      // 29/10 (lotto 140): in barra solo il testo breve (✓, «Non salvato»); quello intero è nel suggerimento e per gli screen reader
      ctx.salvataggioMaster ? h('span', { class: `indicatore-salvataggio ${ctx.salvataggioMaster.stato}`, role: 'status', 'aria-label': ctx.salvataggioMaster.testo, title: titoloSalvataggio(ctx.salvataggioMaster) }, ctx.salvataggioMaster.breve ?? ctx.salvataggioMaster.testo) : null,
      // lotto 221: in barra «tavolo» (con la pallina verde) e non «collegato al tavolo»: 80 px in meno, la barra sta su una riga; «non collegato»
      // resta per intero (è un avviso), e il testo lungo è nel suggerimento e per gli screen reader
      ctx.collegamento ? h('span', { class: `indicatore-collegamento ${ctx.collegamento.stato}`, role: 'status', 'aria-label': ctx.collegamento.testo, title: `${ctx.collegamento.testo}: ${ctx.collegamento.titolo}` },
        ctx.collegamento.stato === 'collegato' ? h('span', { class: 'testo-collegato' }, 'tavolo') : ctx.collegamento.testo) : null,
      // Round collegato allo scontro (src/round-scontro.js): in ogni tab
      ctx.roundScontro ? h('span', { class: 'etichetta round-scontro-testa', role: 'status', title: `Round ${ctx.roundScontro.round} dallo scontro «${ctx.roundScontro.nome}»: il Round lo fa avanzare il master dalla plancia; le durate di Tecniche e Stati scadono con quel Round.` },
        `Round ${ctx.roundScontro.round}`) : null,
      // lotto 221: schermo intero, ricerca e Galleria non sono più in barra (la facevano passare a due righe, +39 px a 820 px): stanno nel
      // menu «Azioni ▾», un tocco più in là (menuAzioni). La ricerca, aperta, compare qui come prima.
      (() => {
        // lotto 244: «Annulla» sempre presente, grande, e onesto (src/annulla-azione.js). Attivo solo se l'ULTIMA azione è una che sa
        // rimettere com'era, e allora dice che cosa annullerà («PV 34 → 40»); altrimenti spento, con il motivo accanto («L'ultima azione non
        // si annulla: …»), mai inerte in silenzio. Sempre nel DOM: una modifica di valore non deve ridisegnare la scheda.
        const titoloAnnulla = h('span', { class: 'annulla-titolo' }, '↶ Annulla');
        const dettaglioAnnulla = h('small', { class: 'annulla-dettaglio' });
        const annulla = h('button', { type: 'button', class: 'btn btn-annulla', onclick: azioni.annullaSessione }, titoloAnnulla, dettaglioAnnulla);
        const aggiornaAnnulla = () => {
          const a = ctx.leggiAnnulla ? ctx.leggiAnnulla()
            : { attivo: !!ctx.puoAnnullareSessione, vuoto: !ctx.puoAnnullareSessione, etichetta: 'ultima modifica', motivo: 'Niente da annullare: non hai ancora fatto nessuna azione.' };
          // lotto 258: come ogni pulsante spento, passa da spegni(): resta toccabile e il tocco mostra il MOTIVO per intero (sul tablet non c'è
          // un suggerimento da leggere). Vuoto («niente da annullare») e non annullabile hanno ciascuno il suo testo, già scritto in a.motivo
          spegni(annulla, a.attivo ? null : (a.motivo || 'Niente da annullare.'));
          annulla.setAttribute('data-stato', a.attivo ? 'attivo' : a.vuoto ? 'vuoto' : 'non-annullabile');
          dettaglioAnnulla.textContent = a.attivo ? a.etichetta : a.vuoto ? 'niente da annullare' : a.motivo.replace(/ Questo pulsante rimette solo.*$/, '');
          annulla.title = a.attivo ? `Annulla l’ultima azione: ${a.etichetta}` : a.motivo;
          annulla.setAttribute('aria-label', a.attivo ? `Annulla: ${a.etichetta}` : `Annulla non disponibile. ${a.motivo}`);
        };
        aggiornaAnnulla();
        registraVivo('annullabile', aggiornaAnnulla);
        return annulla;
      })(),
      id.livello < livelloMax
        // N2: punti in eccesso (A.108) e riassegnazioni in sospeso (A.107) sono un avviso con «Procedi comunque»
        ? h('button', { type: 'button', class: `btn primario${ctx.avvisoSalita ? ' con-avviso' : ''}`, spento: ctx.motivoNoSalita || null, title: ctx.avvisoSalita ?? null, onclick: azioni.sali }, `Sali al livello ${id.livello + 1}`)
        : null,
      // 13/10: «Cerca nella scheda»: un campo e l'elenco di tutto ciò che contiene quella parola (aperta dal menu Azioni dal lotto 221)
      ctx.ui?.cerca?.aperta ? cercaNellaScheda(ctx) : null,
      menuAzioni(ctx),
      menuImpostazioni(ctx)));

  // riga in alto (predefinita) o colonna: con i tab in alto la colonna di sinistra con Punti Eroe, PV
  // e PM è un elemento a sé (colonna-risorse), visibile in ogni tab (docs/layout-sd.md, pezzo 1)
  const inAlto = ctx.posizione === 'alto';
  const nav = h('nav', { class: 'tab-nav', 'aria-label': 'Sezioni della scheda' },
    h('div', { class: 'colonna-tab' },
      h('div', { role: 'tablist' }, tab.tab.map((t) => h('button', {
        type: 'button', role: 'tab', id: `tab-${t.id}`, class: `tab-bottone${t.id === corrente.id ? ' attiva' : ''}`,
        'aria-selected': String(t.id === corrente.id), 'aria-controls': 'pannello-tab',
        onclick: () => azioni.vaiTab(t.id),
      }, iconaPagina(t.icona ?? t.id, '96', { classe: 'tab-icona-img', lato: 30 }) ?? h('span', { class: 'tab-icona', 'aria-hidden': 'true' }, ICONE_TAB[t.id] ?? '•'),
      h('span', { class: 'tab-etichetta' }, t.etichetta ?? t.titolo, t.contatore ? h('small', { class: 'tab-contatore' }, t.contatore) : null)))),
      // Punti Eroe, PV e PM sotto le tab quando stanno a sinistra (da 900 px: css/style.css);
      // su telefono e tablet con le tab in basso restano nella tab Identità
      inAlto ? null : h('div', { class: 'risorse-laterali', 'aria-label': 'Punti Vita, Ferite e Punti Magia' }, colonnaRisorse(ctx, { tab: corrente.id }))));
  const lato = inAlto ? h('aside', { class: 'colonna-risorse', 'aria-label': 'Punti Vita, Ferite e Punti Magia' }, colonnaRisorse(ctx, { tab: corrente.id })) : null;

  const contenuti = {
    identita: tabIdentita, abilita: tabAbilita, combattimento: tabCombattimento, calendario: tabCalendario,
    // Poteri: per ora la tab Magia com'è; senza accesso alla magia «Nessun potere» (docs/layout-sd.md)
    poteri: tabPoteri,
    artefatti: (c) => tabArtefatti(c),
    cibernetica: (c) => tabCibernetica(c),
    inventario: (c) => tabInventario(c),
    veicoli: (c) => tabVeicoli(c),
  };
  // badge della pagina accanto al titolo della tab (solo con l'immagine: senza, il titolo è già nella barra delle tab)
  const badge = iconaPagina(corrente.icona ?? corrente.id, '96', { classe: 'badge-pagina', lato: 48 });
  // filigrana: stemma in grigio nell'angolo di Identità (ingranaggio, predefinito sì)
  const filigrana = corrente.id === 'identita' && ctx.filigrana !== false ? stemma(id.corporazione, '512-grigio', { classe: 'filigrana', alt: '' }) : null;
  const pannello = h('section', { class: `tab-pannello${filigrana ? ' con-filigrana' : ''}`, id: 'pannello-tab', role: 'tabpanel', 'aria-labelledby': `tab-${corrente.id}` },
    filigrana ? h('div', { class: 'filigrana-contenitore', 'aria-hidden': 'true' }, filigrana) : null,
    // S4 (11/10/2026): accanto al titolo di ogni tab Punti Eroe, Distintivi e Crediti
    h('div', { class: 'titolo-tab' }, badge, h('h2', {}, corrente.titolo), testataComune(ctx)),
    ctx.messaggio ? h('p', { class: `riquadro ${ctx.messaggio.tipo}`, role: 'status' }, ctx.messaggio.testo) : null,
    avvisoMaster(ctx.avvisoMaster),
    // Talenti v1.0 (lotto 2): «Da scegliere», in alto in ogni tab finché ci sono posti vuoti (src/ui/talenti-scelta.js)
    ctx.talenti ? ctx.talenti.disegna(ctx.talenti) : null,
    riquadroScontro(ctx),
    // punti liberi in eccesso: nella tab Abilità l'avviso sta sopra la tabella, con le Abilità segnate
    avvisoDatiMancanti(tab.scheda),
    avvisoRegoleAggiornate(ctx, tab.scheda, { eccesso: corrente.id !== 'abilita' }),
    tab.errori?.length ? h('div', { class: 'riquadro attenzione' },
      h('p', {}, h('strong', {}, 'Scheda non ancora completa:')),
      h('ul', {}, tab.errori.slice(0, 6).map((e) => h('li', {}, e.livello > 1 ? `${e.livello}° livello: ${e.problema}` : e.problema)))) : null,
    contenuti[corrente.id](ctx, corrente.dati));

  // pannello «Attacca!» dell'arma scelta (src/ui/attacco.js), sopra la scheda
  // «Senz'armi»: profilo costruito qui (Corpo a corpo e danno dichiarato, src/attacco.js)
  // Onda Interiore (§8.9.4): profilo d'attacco finché la Tecnica è in corso
  const armaAttacco = !ctx.ui?.attacco ? null : ctx.ui.attacco.uid === SENZ_ARMI ? senzArmi(ctx)
    : ctx.ui.attacco.uid === ONDA ? profiloOndaInteriore(tab.scheda, ctx.sessione, ctx.dati)
      : (tab.scheda.equipaggiamento?.armi ?? []).find((a) => a.uid === ctx.ui.attacco.uid);
  if (ctx.ui?.attacco && !armaAttacco) ctx.ui.attacco = null;
  // pannello «Lancia!» dell'incantesimo scelto (src/ui/lancio.js)
  const incLancio = ctx.ui?.lancio ? (ctx.dati.incantesimi.incantesimi.find((i) => i.nome === ctx.ui.lancio.nome) ?? null) : null;
  if (ctx.ui?.lancio && !incLancio) ctx.ui.lancio = null;
  // pannello «Attiva» della Tecnica Interiore scelta (src/ui/tecniche.js)
  const tecAttiva = ctx.ui?.tecnica ? tecnicaDi(ctx.ui.tecnica.id, ctx.dati) : null;
  if (ctx.ui?.tecnica && !tecAttiva) ctx.ui.tecnica = null;
  return [fasciaMaster(ctx), h('div', { class: `scheda-tab pos-${ctx.posizione} larghezza-${ctx.larghezza ?? 'piena'}${ctx.master ? ' in-master' : ''}` }, barra, nav, lato, pannello),
    armaAttacco ? pannelloAttacco(ctx, armaAttacco) : null,
    incLancio ? (() => {
      // un errore nel pannello non deve lasciare il clic senza risposta: si mostra il motivo
      try { return pannelloLancio(ctx, incLancio); } catch (e) {
        console.error(e);
        return h('div', { class: 'riquadro errore', role: 'alert' },
          h('p', {}, h('strong', {}, `«Lancia!» non si è aperto per ${incLancio.nome}. `), 'Segnala il problema con questo testo: ', h('code', {}, String(e?.message ?? e))),
          h('button', { type: 'button', class: 'btn', onclick: () => { ctx.ui.lancio = null; ctx.azioni.ridisegna(); } }, 'Chiudi'));
      }
    })() : null,
    tecAttiva ? pannelloTecnica(ctx, tecAttiva) : null,
    ctx.ui?.medita ? pannelloMedita(ctx) : null,
    ctx.ui?.attivaCalendario ? pannelloAttivazione(ctx) : null,
    ctx.ui?.importaCalendario ? pannelloImportaCalendario(ctx) : null];
}

/**
 * «Attacca questo bersaglio» dalla linea di tiro (P4, 13/10/2026): la scheda aperta dalla mappa va sul Combattimento
 * e apre «Attacca!» sull'arma in mano, così dalla linea al pannello c'è un tocco solo. Con più armi in mano sceglie
 * quella con gittata se il bersaglio è lontano, altrimenti la prima: resta una proposta, l'arma si cambia nel
 * pannello. I valori (distanza, Copertura, bersaglio) li mette src/ui/attacco.js: qui non si decide niente.
 */
function apriDallaLineaDiTiro(ctx) {
  if (ctx.ui?.attacco || !ctx.ui) return;
  const p = presetInAttesa(ctx.tab?.tab?.[0]?.dati?.nome);
  if (!p || ctx.ui.lineaVista === p.quando) return;
  ctx.ui.lineaVista = p.quando; // una volta sola: se non c'è un'arma in mano, la scheda resta dov'è
  const armi = (ctx.tab.tab.find((t) => t.id === 'combattimento')?.dati?.armiCalcolate ?? [])
    .filter((a) => !a.moduloDi && !a.daScudo && a.va !== null && !a.rotta);
  if (!armi.length) return;
  const arma = ((p.distanza ?? 0) > 1 ? armi.find((a) => a.gittataQ) : null) ?? armi[0];
  queueMicrotask(() => {
    ctx.ui.attacco = { uid: arma.uid, passo: 0 };
    if (ctx.attiva === 'combattimento') ctx.azioni.ridisegna();
    else ctx.azioni.vaiTab('combattimento');
  });
}

/**
 * Regole aggiornate (per-davide A.52; Giocatore del 29/09, §8.3): Punti Abilità da completare o da
 * riassegnare (punti che non aumentano più il VA personale) negli eventi passati, con «Assegna» (un
 * evento alla volta, dal più vecchio), e punti in eccesso, soltanto segnalati.
 */
function avvisoRegoleAggiornate(ctx, scheda, { eccesso = true } = {}) {
  const da = scheda?.completamenti ?? [];
  const ecc = eccesso ? scheda?.avvisoPunti ?? null : null;
  if (!da.length && !ecc) return null;
  const n = da.reduce((s, c) => s + c.mancanti, 0);
  const r = da.reduce((s, c) => s + Object.values(c.inattivi ?? {}).reduce((t, v) => t + v, 0), 0);
  const dove = (c, k) => `${k} ${c.livello === 1 ? 'della creazione' : `${conOrdinale('del', c.livello)} livello`}`;
  const assegna = da.length ? h('div', { class: 'riquadro attenzione avviso-regole', role: 'status' },
    // testo di regole.json → regole_aggiornate.mancanti (A.90, 7 punti per Grado dal 04/10/2026)
    h('p', {}, h('strong', {}, ctx.avvisoMancanti ? ctx.avvisoMancanti.replaceAll('{n}', String(n)) : `${ctx.avvisoRegole}: hai ${n} Punti Abilità da assegnare`),
      ` (${da.map((c) => dove(c, c.mancanti)).join(', ')}). `,
      r ? `${r === n ? 'Sono' : `${r} sono`} punti già spesi che non aumentano più il VA personale (limiti delle categorie di competenza, §8.3): si riassegnano, gli altri restano. ` : null,
      h('button', { type: 'button', class: 'btn primario', onclick: ctx.azioni.completaPunti }, 'Assegna'))) : null;
  // i due avvisi sono indipendenti: riquadri separati, quello dell'eccesso per primo (si toglie prima)
  return h('div', { class: 'avvisi-regole' }, ecc ? avvisoPuntiEccesso(ctx, ecc) : null, assegna);
}

/**
 * lotto 248: le righe dei dati delle regole che mancano (gruppo D del registro dei blocchi). Non fermano il calcolo:
 * la scheda si apre con il ripiego dichiarato, e qui si legge che cosa manca, con la chiave del file.
 */
// lotto 259: ogni riga che manca arriva anche al diario del Direttore, una volta per sessione della pagina (la scheda si ridisegna spesso)
const datiMancantiInviati = new Set();
function segnalaDatiMancanti(righe) {
  for (const r of righe) {
    if (datiMancantiInviati.has(r.testo)) continue;
    datiMancantiInviati.add(r.testo);
    mandaAvviso({ chi: chiAvvisa(), cosa: `nei dati delle regole mancano ${r.dato}: la scheda usa ${r.come}`, numeri: r.chiave, motivo: r.testo.replace(/\.\s*Controllalo tu\.$/, ''), dove: 'riquadro in cima alla scheda', gravita: 'media' });
  }
}

function avvisoDatiMancanti(scheda) {
  const righe = scheda?.datiMancanti ?? [];
  if (!righe.length) return null;
  segnalaDatiMancanti(righe);
  return h('div', { class: 'riquadro attenzione avviso-dati-mancanti', role: 'status' },
    h('p', {}, h('strong', {}, righe.length === 1 ? 'Manca una riga nei dati delle regole' : `Mancano ${righe.length} righe nei dati delle regole`),
      ' — la scheda si calcola lo stesso con un ripiego, dichiarato qui sotto. Controllalo tu: i numeri che ne dipendono possono essere diversi da quelli del manuale.'),
    h('ul', {}, righe.map((r) => h('li', {}, r.testo))));
}

/**
 * Punti Abilità Liberi in eccesso (correzione di Davide del 03/10/2026, E&L: 5 per Grado anziché 10): testo
 * di regole.json → regole_aggiornate.eccesso, gli eventi con le Abilità che hanno ricevuto punti liberi e
 * «Togli». La scheda resta utilizzabile: finché non si tolgono, i punti contano nei VA.
 */
function avvisoPuntiEccesso(ctx, a) {
  return h('div', { class: 'riquadro errore avviso-eccesso', role: 'alert' },
    h('p', {}, h('strong', {}, a.testo), ' ',
      ctx.azioni.togliPunti ? h('button', { type: 'button', class: 'btn primario', onclick: () => ctx.azioni.togliPunti() }, 'Togli') : null),
    h('ul', {}, a.eventi.map((e) => h('li', {}, e.testo, ' ',
      ctx.azioni.togliPunti && a.eventi.length > 1 ? h('button', { type: 'button', class: 'btn btn-piccolo', onclick: () => ctx.azioni.togliPunti(e.livello) }, 'Togli da qui') : null))),
    h('p', { class: 'nota' }, 'Scegli tu da quali Abilità togliere: i punti si eliminano, non si riassegnano. Finché non li togli contano ancora nei VA della scheda, ma non puoi salire di livello (A.108).'));
}

/** Punti liberi degli eventi in eccesso ricevuti da un'Abilità: «creazione 2, 4° livello 1», o null. */
function liberiInEccesso(avviso, nome) {
  const voci = (avviso?.eventi ?? []).filter((e) => e.abilita?.[nome]).map((e) => `${e.livello === 1 ? 'creazione' : `${e.livello}° livello`} ${e.abilita[nome]}`);
  return voci.length ? voci.join(', ') : null;
}

function menuAzioni(ctx) {
  const { azioni } = ctx;
  const voce = (testo, onclick, opz = {}) => h('button', { type: 'button', class: `btn${opz.pericolo ? ' pericolo' : ''}`, onclick, spento: opz.disabilitato && (opz.titolo ?? 'Adesso non si può fare.'), title: opz.titolo ?? null }, testo);
  return h('details', { class: 'menu-azioni' },
    h('summary', { class: 'btn' }, 'Azioni ▾'),
    h('div', { class: 'menu-voci' },
      // lotto 221: le tre cose tolte dalla barra, in cima al menu (un tocco in più, 39 px in meno a ogni schermata)
      voce('🔍 Cerca nella scheda', () => { const st = (ctx.ui.cerca ??= { aperta: false, testo: '' }); st.aperta = true; azioni.ridisegna(); }, { titolo: 'Abilità, Prove Salvezza, Talenti, oggetti, incantesimi, Stati…' }),
      ctx.server ? voce('🖼 Galleria', () => apriGalleriaGiocatore(ctx.dati), { titolo: 'Le immagini che il master ha mostrato in questa campagna: un tocco le apre grandi' }) : null,
      // dove il browser non lo permette il pulsante nasce nascosto (src/ui/schermo-intero.js)
      pulsanteSchermoIntero({ classe: 'voce-menu' }),
      h('hr', {}),
      voce('Stampa', azioni.stampa),
      voce('SALVA PG (Esporta JSON)', azioni.esporta),
      // il solo calendario: anche su un personaggio senza calendario (lo crea e attiva la sezione)
      pulsanteImportaCalendario(ctx),
      voce('Modifica creazione', () => azioni.modificaCreazione()),
      // lotto 221: il riquadro «Talenti: tutti scelti» non c'è più; cambiare un Talento si fa da qui (solo se ce n'è uno da poter cambiare)
      ...(() => {
        const T = ctx.talenti;
        const cambiabili = T?.posti?.regime === 'nuovo' && !T.bloccato && T.posti.posti.some((x) => x.scelta && !x.chiuso);
        return cambiabili ? [voce('Cambia un Talento', () => { T.ui.aperto = true; T.azioni.ridisegna(); }, { titolo: 'Apre le scelte dei Talenti: puoi cambiarne uno finché il Direttore non chiude' })] : [];
      })(),
      ctx.livelli.length ? voce('Annulla l’ultimo livello', azioni.annullaLivello, { pericolo: true }) : null,
      h('hr', {}),
      voce('Nuova sessione', azioni.nuovaSessione, { titolo: 'PV e PM ai massimi, Stati, Ferite e Affaticamento a zero, usi «per sessione» di nuovo disponibili' }),
      (() => {
        // lotto 244: la stessa voce dice che cosa annullerà, o perché non si può
        const a = ctx.leggiAnnulla ? ctx.leggiAnnulla() : { attivo: !!ctx.puoAnnullareSessione, etichetta: 'ultima modifica', motivo: 'Niente da annullare.' };
        return voce(a.attivo ? `Annulla: ${a.etichetta}` : 'Annulla ultima modifica', azioni.annullaSessione, { disabilitato: !a.attivo, titolo: a.attivo ? 'Valori di sessione o calendario' : a.motivo });
      })(),
      ctx.motivoNoSalita ?? ctx.avvisoSalita ? h('p', { class: 'nota' }, ctx.motivoNoSalita ?? ctx.avvisoSalita) : null));
}

function menuImpostazioni(ctx) {
  return h('details', { class: 'menu-azioni impostazioni' },
    h('summary', { class: 'btn icona', 'aria-label': 'Impostazioni', title: 'Impostazioni' }, '⚙'),
    h('div', { class: 'menu-voci' },
      h('fieldset', {},
        h('legend', {}, 'Posizione tab'),
        POSIZIONI_TAB.map((p) => h('label', { class: 'scelta-radio' },
          h('input', { type: 'radio', name: 'posizione-tab', value: p.id, checked: ctx.posizione === p.id, onchange: () => ctx.azioni.posizione(p.id) }),
          ` ${p.etichetta}`))),
      h('fieldset', {},
        h('legend', {}, 'Larghezza'),
        [['compatta', 'Compatta (colonna centrale)'], ['piena', 'Piena (usa gli schermi larghi)']].map(([v, etichetta]) => h('label', { class: 'scelta-radio' },
          h('input', { type: 'radio', name: 'larghezza-scheda', value: v, checked: (ctx.larghezza ?? 'piena') === v, onchange: () => ctx.azioni.larghezza(v) }),
          ` ${etichetta}`))),
      // sfondi di Corporazione: solo quelli con il file in img/sfondi/ (README)
      ctx.sfondi?.length ? h('fieldset', {},
        h('legend', {}, 'Sfondo'),
        [{ id: 'nessuno', nome: 'Nessuno' }, ...ctx.sfondi].map((s) => h('label', { class: 'scelta-radio' },
          h('input', { type: 'radio', name: 'sfondo-scheda', value: s.id, checked: (ctx.sfondo ?? 'nessuno') === s.id, onchange: () => ctx.azioni.sfondo(s.id) }),
          ` ${s.nome}`))) : null,
      h('fieldset', {},
        h('legend', {}, 'Filigrana'),
        h('label', { class: 'scelta-radio' },
          h('input', { type: 'checkbox', checked: ctx.filigrana !== false, onchange: (e) => ctx.azioni.filigrana(e.target.checked) }),
          ' Filigrana Corporazione in Identità')),
      h('fieldset', {},
        h('legend', {}, 'Ritratto'),
        h('label', { class: 'scelta-radio' },
          h('input', { type: 'checkbox', checked: !!ctx.ritrattoIntestazione, disabled: !ctx.scelte.ritratto, onchange: (e) => ctx.azioni.ritrattoIntestazione(e.target.checked) }),
          ' Ritratto come sfondo dell’intestazione'),
        ctx.scelte.ritratto ? null : h('p', { class: 'nota' }, 'Nessun ritratto: si carica nel passo Background.')),
      h('p', { class: 'nota' }, 'Salvate in questo browser.'),
      // 13/10: «Bonus dei Talenti» (prima in testa a Combattimento e Poteri): si salva nel personaggio
      interruttoreTalenti(ctx),
      // sezione facoltativa: si salva nel personaggio (e nel file esportato), non nel browser
      h('fieldset', {},
        h('legend', {}, 'Calendario'),
        [[true, 'Attivo'], [false, 'Non attivo']].map(([v, etichetta]) => h('label', { class: 'scelta-radio' },
          h('input', { type: 'radio', name: 'calendario-attivo', checked: !!ctx.calendario?.attivo === v, onchange: () => ctx.azioni.calendarioAttivo(v) }),
          ` ${etichetta}`)),
        h('p', { class: 'nota' }, 'Salvato nel personaggio. Spento, le note restano.'))));
}

// ---------------------------------------------------------------------------
// componenti della modalità tavolo

/** Contatore «attuali / massimi» con pulsanti grandi (≥ 44 px) per il dito. */
/**
 * Barra orizzontale di un valore attuale rispetto al massimo: si accorcia e cambia colore (verde,
 * giallo, rosso; soglie in regole.json → interfaccia.barre_pv_pm). Il numero resta sempre accanto,
 * così si legge anche senza colore.
 */
function barraRisorsa(ctx, etichetta, attuale, massimo, { classe = '', viva = null, unita = '' } = {}) {
  // l'unità accanto al numero quando non è ovvia (Cariche Mistiche, lotto 171); le frazioni con la virgola (A.228)
  const conta = (x) => `${numeroRiserva(x)} / ${massimo}${unita ? ` ${unita}` : ''}`;
  const col = colore(attuale, massimo, ctx.dati.regole.interfaccia.barre_pv_pm);
  const riempimentoEl = h('span', { class: `barra-riempimento ${col ?? ''}`.trim(), style: `width: ${riempimento(attuale, massimo)}%` });
  const traccia = h('span', {
    class: 'barra-traccia', role: 'meter', 'aria-label': etichetta || 'riserva',
    'aria-valuemin': 0, 'aria-valuemax': massimo, 'aria-valuenow': attuale,
  }, riempimentoEl);
  const numeroEl = h('span', { class: 'barra-numero' }, conta(attuale));
  // valore vivo (src/ui/vivi.js): la barra si aggiorna da sola, senza ridisegnare la scheda
  if (viva) {
    registraVivo(viva.chiave, () => {
      const x = viva.leggi();
      const c = colore(x, massimo, ctx.dati.regole.interfaccia.barre_pv_pm);
      traccia.setAttribute('aria-valuenow', x);
      riempimentoEl.className = `barra-riempimento ${c ?? ''}`.trim();
      if (riempimentoEl.style) riempimentoEl.style.width = `${riempimento(x, massimo)}%`;
      numeroEl.textContent = conta(x);
    });
  }
  return h('div', { class: `barra-risorsa ${classe}`.trim() },
    etichetta ? h('span', { class: 'barra-etichetta' }, etichetta) : null,
    traccia,
    numeroEl);
}
function contatoreTavolo(ctx, { titolo, campo, attuale, massimo, passi = [1, 5], nota = null, barra = false, extra = null, classe = '', accanto = null }) {
  const pulsanti = [];
  // **Perché è spento: un posto solo.** Il motivo e lo spegnimento vengono dalla stessa funzione, così non possono
  // più dire cose diverse: il valore vivo (sotto) spegneva il tasto senza dargli il motivo, e dopo una cura ai PV
  // massimi il «+5» restava spento e **muto** — la classe del difetto dei Distintivi del 250, trovata dal ripasso
  // nel browser del lotto 251.
  const motivoTasto = (x, delta) => (delta < 0 && x <= 0 ? `${titolo} già a 0`
    : massimo !== null && delta > 0 && x >= massimo ? `${titolo} già al massimo (${massimo}): per andare oltre, il ✎ del Direttore sul massimo`
    : null);
  const b = (delta) => {
    const motivo = motivoTasto(attuale, delta);
    const el = h('button', {
      // lotto 246: questi due restano spenti, e adesso dicono perché (prima erano muti). Non è un giudizio sulla scelta:
      // allineaSessione tiene i valori di sessione fra 0 e il massimo, quindi un valore oltre tornerebbe indietro da solo
      // e un pulsante che finge è peggio di uno spento (lotto 244). Sopra il massimo si passa dal ✎ di «Modifica master».
      type: 'button', class: 'btn-tavolo', onclick: () => ctx.azioni.varia(campo, delta),
      spento: motivo,
      'aria-label': `${delta > 0 ? 'Aggiungi' : 'Togli'} ${Math.abs(delta)} a ${titolo}`,
    }, delta > 0 ? `+${delta}` : `−${-delta}`);
    pulsanti.push([el, delta]);
    return el;
  };
  const meno = [...passi].reverse().map((p) => b(-p));
  const piu = passi.map((p) => b(p));
  const numeroEl = h('strong', {}, String(attuale));
  // valore vivo (src/ui/vivi.js): numero, barra e tasti si aggiornano senza ridisegnare la scheda
  registraVivo(campo, () => {
    const x = ctx.sessione[campo];
    numeroEl.textContent = String(x);
    for (const [el, delta] of pulsanti) {
      // il motivo segue lo spegnimento: un tasto che si spegne adesso lo dice adesso
      const m = motivoTasto(x, delta);
      spegni(el, m);
    }
  });
  return h('div', { class: `contatore-tavolo ${classe}`.trim() },
    h('h3', {}, titolo, accanto),
    h('p', { class: 'valore-tavolo', 'aria-live': 'polite' },
      numeroEl, massimo !== null ? h('span', {}, ` / ${massimo}`) : null),
    barra && massimo ? barraRisorsa(ctx, '', attuale, massimo, { classe: 'grande', viva: { chiave: campo, leggi: () => ctx.sessione[campo] } }) : null,
    h('div', { class: 'pulsanti-tavolo' }, meno, piu),
    nota ? h('p', { class: 'nota' }, nota) : null,
    extra);
}
/**
 * Riquadri dei Punti Vita e dei Punti Magia con barra, bordo colorato e +/−. Compatti nella colonna
 * di sinistra (senza l'elenco dei cristalli, che resta nella tab Magia).
 */
/**
 * Testata comune (S4, 11/10/2026): accanto al titolo di ogni tab i Punti Eroe (solo il valore e «−»: si spendono; si
 * riottengono convertendo i Distintivi), i Distintivi (− / + e la conversione del §1.8.3) e i Crediti (il totale si
 * scrive, i tasti stanno sotto «±»). Prima stavano in Identità, nella colonna di sinistra e nell'Inventario.
 */
function testataComune(ctx) {
  const t = datiTestata(ctx.sessione, ctx.massimi);
  const s = ctx.sessione;
  const tasto = (campo, delta, motivo, etichetta) => h('button', {
    type: 'button', class: 'btn-tavolo btn-mini', spento: motivo, 'aria-label': etichetta, title: etichetta, onclick: () => ctx.azioni.varia(campo, delta),
  }, delta > 0 ? '+' : '−');
  // pulsanti da 1 a 1000, meno sopra e più sotto, come nel riquadro di prima
  const PASSI_CREDITI = [1, 5, 10, 50, 100, 500, 1000];
  const bc = (delta) => h('button', {
    // lotto 246: resta spento (i crediti negativi li riporta a 0 allineaSessione: un pulsante che finge è peggio di uno
    // spento), ma adesso dice perché — prima era muto
    type: 'button', class: 'btn-tavolo btn-crediti', onclick: () => ctx.azioni.varia('crediti', delta), spento: delta < 0 && s.crediti + delta < 0 && `Hai ${s.crediti} crediti: non si scende sotto zero.`,
    title: `${delta > 0 ? 'Aggiungi' : 'Togli'} ${Math.abs(delta)} crediti`,
    'aria-label': `${delta > 0 ? 'Aggiungi' : 'Togli'} ${Math.abs(delta)} crediti`,
  }, delta > 0 ? `+${delta}` : `−${-delta}`);
  return h('div', { class: 'testata-comune', role: 'group', 'aria-label': 'Punti Eroe, Distintivi e Crediti' },
    segnoTalentiSpenti(ctx),
    h('span', { class: 'voce-testata voce-pe', title: `Punti Eroe: ${t.puntiEroe.valore} su ${t.puntiEroe.massimo ?? '—'}. «−» ne spende uno; si riottengono convertendo i Distintivi (§1.8.3).` },
      h('span', { class: 'etichetta-testata' }, 'Punti Eroe'), h('strong', { 'aria-live': 'polite' }, String(t.puntiEroe.valore)),
      tasto('puntiEroe', -1, !t.puntiEroe.puoTogliere && 'Non hai Punti Eroe da spendere.', 'Spendi 1 Punto Eroe'),
      toccoMaster(ctx, { chiave: 'sessione:puntiEroe', campo: 'puntiEroe', etichetta: 'Punti Eroe', attuale: t.puntiEroe.valore })),
    h('span', { class: 'voce-testata voce-distintivi' },
      h('span', { class: 'etichetta-testata' }, 'Distintivi'), h('strong', { 'aria-live': 'polite' }, String(t.distintivi.valore)),
      tasto('distintivi', -1, !t.distintivi.puoTogliere && 'Non hai Distintivi da togliere.', 'Togli 1 Distintivo'), tasto('distintivi', 1, null, 'Aggiungi 1 Distintivo'),
      // lotto 246: la conversione si legge e si fa lo stesso (il §1.8.3 è una regola, e l'ultima parola è del master)
      h('button', { type: 'button', class: `btn btn-piccolo${t.distintivi.puoConvertire ? '' : ' con-avviso'}`, onclick: ctx.azioni.convertiDistintivi,
        title: `Converti ${t.distintivi.perPuntoEroe} Distintivi in 1 Punto Eroe (§1.8.3: facoltativo, senza superare la riserva massima)${t.distintivi.puoConvertire ? '' : '. Adesso non torna: decide il master'}` }, `${t.distintivi.perPuntoEroe} → 1 PE`)),
    t.crediti
      ? h('span', { class: 'voce-testata voce-crediti' },
        h('label', { class: 'etichetta-testata', for: 'crediti-testata' }, 'Crediti'),
        // il totale si può anche scrivere: si registra come variazione rispetto al valore attuale
        h('input', { id: 'crediti-testata', type: 'number', min: 0, step: 1, inputmode: 'numeric', class: 'input-crediti', value: s.crediti, 'aria-label': 'Crediti attuali',
          onchange: (e) => { const n = Math.round(Number(e.target.value)); if (Number.isFinite(n) && n >= 0 && n !== s.crediti) ctx.azioni.varia('crediti', n - s.crediti); } }),
        h('details', { class: 'tasti-crediti', open: !!ctx.ui?.tastiCrediti || null, ontoggle: (e) => { if (ctx.ui) ctx.ui.tastiCrediti = e.target.open; } },
          h('summary', { class: 'btn btn-piccolo', title: 'Tasti dei crediti: da ±1 a ±1000', 'aria-label': 'Tasti dei crediti' }, '±'),
          h('div', { class: 'tasti-crediti-voci' },
            h('div', { class: 'pulsanti-crediti' },
              h('div', { class: 'fila-crediti' }, [...PASSI_CREDITI].reverse().map((p) => bc(-p))),
              h('div', { class: 'fila-crediti' }, PASSI_CREDITI.map((p) => bc(p)))),
            t.crediti.iniziali !== null ? h('p', { class: 'nota' }, `Saldo iniziale ${crediti(t.crediti.iniziali)} (§2.16.28–29)`) : null)))
      // senza dotazione iniziale (personaggi creati prima del passo guidato): si propone di applicarla
      : h('span', { class: 'voce-testata voce-crediti', title: 'Nessuna dotazione iniziale: crediti e oggetti del §2.16 non sono ancora registrati.' },
        h('span', { class: 'etichetta-testata' }, 'Crediti'), h('strong', {}, '—'),
        h('button', { type: 'button', class: 'btn btn-piccolo', onclick: () => ctx.azioni.modificaCreazione(ctx.passi.equipaggiamento) }, 'Applica la dotazione iniziale')));
}

/**
 * Colonna di sinistra (S5, 11/10/2026): PV, Ferite e PM in ogni tab; sotto, gli Stati attivi in sola lettura (un tocco
 * porta al Combattimento, dove si impostano; nessuno Stato, nessuna riga). Sotto i PM, in ogni tab, i riquadri di Affaticamento
 * e Corruzione (S13; in tutti e otto i tab dal lotto 243); in Combattimento gli Stati stanno in alto nella pagina. Nell'Inventario
 * il Carico sopra i PV (S28).
 */
function colonnaRisorse(ctx, { tab = 'identita' } = {}) {
  const dc = ctx.tab.tab.find((x) => x.id === 'combattimento')?.dati ?? null;
  return [
    tab === 'inventario' ? riquadroCarico(ctx, { compatto: true }) : null,
    ...riquadriPvPm(ctx, { compatti: true, ferite: true }),
    // lotto 243: i due riquadri di Affaticamento e Corruzione stanno sotto i PM in **tutti** i tab, non solo nel Combattimento
    // (il 242 aveva messo una riga di testo nel titolo delle Ferite: non era quello che Marcello aveva chiesto)
    dc ? h('div', { class: 'ferite-sotto-pv' }, affaticamentoCorruzione(ctx, dc)) : null,
    // in Combattimento gli Stati stanno in alto nella pagina; negli altri tab si leggono qui, in sola lettura
    tab === 'combattimento' ? null : statiAttiviColonna(ctx),
  ];
}

/** Stati attivi in sola lettura (S5): un tocco porta alla tab Combattimento. Senza Stati attivi non c'è. */
function statiAttiviColonna(ctx) {
  const lista = statiAttiviVista(ctx.sessione, ctx.dati);
  if (!lista.length) return null;
  return h('button', { type: 'button', class: 'stati-attivi-colonna', title: 'Stati attivi: si impostano nella tab Combattimento (un tocco porta lì)', onclick: () => ctx.azioni.vaiTab('combattimento') },
    h('span', { class: 'etichetta-testata' }, 'Stati attivi'),
    lista.map((x) => h('span', { class: 'stato-attivo-pillola', title: x.promemoria ?? null }, x.nome, x.implicato ? h('small', {}, ' (da Svenuto)') : null)));
}

/** PV e PM; con `ferite` (tab Identità, playtest del 05/10/2026) il riquadro delle Ferite subito sotto i PV. */
function riquadriPvPm(ctx, { compatti = false, ferite = false } = {}) {
  const s = ctx.sessione;
  const m = ctx.massimi;
  const classe = compatti ? ' compatto' : '';
  const cm = ctx.tab.scheda.correzioniMaster ?? {};
  // «Modifica master»: il massimo si corregge con ✎; la riga «Correzione del master +10 (motivo)» resta sotto il valore
  const toccoPv = toccoMaster(ctx, { chiave: 'pv', etichetta: 'Punti Vita massimi', attuale: m.pv, calcolato: cm.pv?.calcolato ?? m.pv, limiti: { minimo: 1 } });
  const toccoPm = toccoMaster(ctx, { chiave: 'pm', etichetta: 'Punti Magia massimi', attuale: m.pm, calcolato: cm.pm?.calcolato ?? m.pm, limiti: { minimo: 0 } });
  return [
    contatoreTavolo(ctx, { titolo: 'Punti Vita', campo: 'pvAttuali', attuale: s.pvAttuali, massimo: m.pv, barra: true, classe: `riquadro-pv${classe}`, extra: [notaCorrezione(cm.pv), pilloleAR(ctx)], accanto: toccoPv }),
    ferite ? h('div', { class: 'ferite-sotto-pv' }, riquadroFerite(ctx)) : null,
    compatti
      // 13/10 (Marcello): sotto i PM personali anche gli Artefatti con PM spendibili (riserve, batterie, schegge,
      // guanti…), ognuno con i suoi tasti; non si sommano mai alla riserva personale (A.112, A.20)
      ? (m.pm || cristalli(ctx).length || ctx.master
        ? contatoreTavolo(ctx, { titolo: 'Punti Magia', campo: 'pmAttuali', attuale: s.pmAttuali, massimo: m.pm, barra: true, classe: `riquadro-pm${classe}`, extra: [notaCorrezione(cm.pm), cristalliCompatti(ctx)], accanto: [toccoPm, m.pm ? pulsanteMedita(ctx) : null] })
        : null)
      : riquadroPM(ctx),
  ];
}

/**
 * AR del personaggio accanto ai PV (docs/ricognizione-ar-pi.md): una pillola per valore (AR contro
 * danno Naturale e Magico, la più grande; contro Etereo; contro esplosioni se c'è Antiesplosione),
 * con la provenienza nel tooltip. Valori al tavolo: condizioni accese, oggetti Rotti esclusi.
 */
function pilloleAR(ctx) {
  const eq = ctx.tab.scheda.equipaggiamento;
  const ar = eq?.arEffettiva ?? eq?.ar;
  if (!ar) return null;
  const R = ctx.dati.regole.ar ?? {};
  const sottotitoli = {
    totale: 'Contro danno Naturale e Magico (§5.13, §5.24)',
    magica: 'Contro danno Etereo vale solo la parte magica (§5.24)',
  };
  // A.48: Tecniche Interiori che danno AR finché sono attive: si accendono con «Attiva» (tab Poteri,
  // §8.9.1) e qui si leggono soltanto, con il Round in cui scadono
  const attive = new Map((ctx.sessione?.tecnicheAttive ?? []).map((x) => [x.id, x]));
  const tecniche = (R.tecniche ?? []).filter((t) => attive.has(t.tecnica));
  return [
    h('div', { class: 'pillole-ar', role: 'group', 'aria-label': 'Armatura' },
      ar.valori.map((v) => infoValore([h('span', { class: 'etichetta-ar' }, v.etichetta), h('strong', {}, String(v.valore))], {
        titolo: `${v.etichetta === 'AR' ? 'AR' : `AR ${v.etichetta}`}: ${v.valore}`,
        sottotitolo: sottotitoli[v.id] ?? `Contro ${v.id.replace(/^contro:/, '')}: l’AR totale più la protezione specifica (§7.11.4, §7.4.3)`,
        provenienza: v.provenienza,
        sezioni: v.id === 'totale' && R.promemoria_cumulo_magia ? [{ testo: R.promemoria_cumulo_magia }] : [],
      }, { classe: `pillola-ar${v.principale ? ' principale' : ''}` }))),
    toccoMaster(ctx, { chiave: 'ar', etichetta: 'AR (Armatura)', attuale: eq.ar?.totale ?? ar.totale, calcolato: eq.ar?.calcolato ?? eq.ar?.totale ?? ar.totale, limiti: { minimo: 0 } }),
    tecniche.length ? h('div', { class: 'pillole-condizionali tecniche-ar' }, tecniche.map((t) => {
      const tec = tecnicaDi(t.tecnica, ctx.dati);
      const nome = tec?.nome ?? t.tecnica;
      const effetto = `+${t.totale} AR${t.magica ? ' magica' : ' non magica'}${t.contro ? ` contro ${t.contro}` : ''}`;
      const fine = tec ? testoFine(tec, attive.get(t.tecnica)) : '';
      return h('span', { class: 'pillola-condizionale attivo', title: `${nome}: ${effetto}, ${fine}; si somma alle altre protezioni (A.48). Si attiva nella tab Poteri.` },
        h('span', { class: 'nome-condizionale' }, nome), h('span', { class: 'effetto-condizionale' }, ` · ${effetto} · ${fine}`));
    })) : null,
  ];
}

/**
 * Punti Integrità degli oggetti (Armamenti §7.2.1), riquadro comprimibile della modalità tavolo:
 * chiuso per impostazione predefinita, con «N oggetti · M danneggiati» nell'intestazione; lo stato
 * aperto/chiuso si ricorda nel browser (impostazioni → integritaAperta). Una riga compatta per
 * oggetto: nome, «PI n/max», − e + piccoli, «Ripara» (A.46), PS Integrità della Qualità. I danneggiati
 * in cima; gli esemplari identici integri in una riga sola con la quantità e «Danneggia uno» (A.47),
 * anche quando sono voci distinte dell'inventario (dotazione e acquisto). A 0 PI: «Rotto» e «Ripara»
 * in evidenza. Solo presentazione: dati e calcoli restano quelli di src/protezione.js.
 */
function sezioneIntegrita(ctx) {
  const lista = ctx.tab.scheda.equipaggiamento?.integrita ?? [];
  // A.162: gli Indistruttibili e quelli con l'Integrità da definire si vedono anche senza PI da tracciare
  const speciali = [...(ctx.tab.scheda.equipaggiamento?.indistruttibili ?? []), ...(ctx.tab.scheda.equipaggiamento?.integritaDaDefinire ?? [])];
  if (!lista.length && !speciali.length) return null;
  const pi = ctx.sessione.integrita ?? {};
  const rip = regoleRiparazione(ctx.dati);
  const attuali = (x) => pi[x.uid] ?? x.piMax;
  // A.47: esemplari identici integri (stesso oggetto, stessi PI e PS) in una riga; i danneggiati a parte
  const righe = [];
  const gruppi = new Map();
  for (const x of lista) {
    const integro = x.gruppo || attuali(x) >= x.piMax;
    if (!integro) { righe.push({ x, n: attuali(x) }); continue; }
    const k = [x.nome, x.tipo, x.piMax, x.ps, x.qualita].join('|');
    const g = gruppi.get(k);
    if (g) { g.quantita += x.gruppo ?? 1; g.voci.push(x); } else {
      const nuovo = { x, n: x.piMax, quantita: x.gruppo ?? 1, voci: [x] };
      gruppi.set(k, nuovo);
      righe.push(nuovo);
    }
  }
  // danneggiati in cima (i Rotti per primi), poi gli integri nell'ordine dell'inventario
  const danno = (r) => (r.n < r.x.piMax ? r.n / r.x.piMax : 2);
  righe.sort((a, b) => danno(a) - danno(b));
  const oggetti = righe.reduce((s, r) => s + (r.quantita ?? 1), 0);
  const danneggiati = righe.filter((r) => r.n < r.x.piMax).length;
  const aperta = leggiImpostazioni().integritaAperta === true;
  const riga = ({ x, n, quantita = 1, voci = [x] }) => {
    const c = controlliPi(ctx, { x, n, quantita, voci });
    return h('tr', { class: c.classe },
      h('th', { scope: 'row' }, c.nome, c.etichetta),
      h('td', { class: 'forte pi-valore' }, c.valore),
      h('td', { class: 'pi-comandi' }, c.comandi),
      h('td', { class: 'pi-ps' }, c.ps));
  };
  // il pannello della riparazione aperto dalla riga dell'Inventario sta nella riga, non qui
  const dalRiquadro = ctx.ui.riparazione && ctx.ui.riparazione.dove !== 'riga';
  return h('details', {
    class: 'sezione-tab sezione-integrita', open: aperta || !!dalRiquadro || null,
    ontoggle: (e) => { if (e.target.open !== aperta) salvaImpostazioni({ ...leggiImpostazioni(), integritaAperta: e.target.open }); },
  },
    h('summary', {},
      h('h2', {}, 'Integrità degli oggetti (§7.2.1)'),
      h('span', { class: `riassunto-integrita${danneggiati ? ' con-danni' : ''}` },
        `${oggetti} ${oggetti === 1 ? 'oggetto' : 'oggetti'} · ${danneggiati} ${danneggiati === 1 ? 'danneggiato' : 'danneggiati'}`)),
    h('div', { class: 'tabella-scorre' }, h('table', { class: 'tabella compatta integrita-tab' },
      h('thead', {}, h('tr', {}, h('th', {}, 'Oggetto'), h('th', {}, 'PI'), h('th', {}, h('span', { class: 'sr' }, 'Comandi')), h('th', { class: 'pi-ps' }, 'PS Integrità'))),
      h('tbody', {}, righe.map(riga)))),
    dalRiquadro ? pannelloRiparazione(ctx, lista, pi, rip) : null,
    campiPiDirettore(ctx),
    // A.162 (16/10/2026): proprietà esplicita, con la sua regola; mai dedotta dal PI mancante
    righeSpeciali(ctx),
    h('p', { class: 'nota' }, 'Un colpo o una Parata ordinari non tolgono PI: si perdono con un attacco per rompere l’oggetto, un Magistrale che lo coinvolge, Corrosivo o Demolitrice e il danno Etereo, se la PS Integrità (1d20 ≤ PS) fallisce. A 0 PI l’oggetto è Rotto: non dà AR né i suoi effetti. Si ripara con «Ripara» (un’ora, Prova di Tecnologia, esito scelto dopo il tiro, A.46); il Direttore può sempre rimettere i PI con +.'));
}

/**
 * Controlli dei PI di un oggetto (Armamenti §7.2.1), comuni al riquadro Integrità e alla riga
 * dell'Inventario: { classe, nome, etichetta, valore, comandi, ps }. «PI n/max», − e +, «Ripara»
 * (A.46); per più esemplari integri «Danneggia uno» (A.47). `dove` dice dove si apre il pannello della
 * riparazione ('riquadro' o 'riga').
 */
function controlliPi(ctx, { x, n, quantita = 1, voci = [x] }, dove = 'riquadro') {
  const rip = regoleRiparazione(ctx.dati);
  const armi = ctx.tab.scheda.equipaggiamento?.armi ?? [];
  const ps = x.ps ? `${x.ps}${x.qualita ? ` (${x.qualita})` : ''}` : '—';
  if (quantita > 1) {
    // «Danneggia uno»: una voce con quantità > 1 si separa (A.47); fra voci distinte si toglie 1 PI all'ultima
    const conQuantita = voci.find((v) => v.gruppo);
    const danneggia = conQuantita ? () => ctx.azioni.danneggiaEsemplare(conQuantita.uid) : () => ctx.azioni.integrita(voci.at(-1).uid, -1);
    return {
      classe: 'gruppo-esemplari', nome: `${x.nome} ×${quantita}`, etichetta: h('span', { class: 'sigla' }, ' · integri'),
      valore: `PI ${x.piMax}/${x.piMax}`,
      comandi: h('button', { type: 'button', class: 'btn btn-piccolo btn-danneggia', title: 'Separa un esemplare in una riga propria, con 1 PI in meno (A.47).', onclick: danneggia }, 'Danneggia uno'),
      ps,
    };
  }
  const soglia = statoIntegrita(n, x.piMax, ctx.dati);
  const rotto = soglia?.effetto === 'inutilizzabile';
  const b = (delta) => h('button', {
    type: 'button', class: 'btn-tavolo btn-mini', onclick: () => ctx.azioni.integrita(x.uid, delta),
    spento: motivoLimite(n, delta, x.piMax, `I PI di ${x.nome}`), 'aria-label': `${delta < 0 ? 'Togli' : 'Aggiungi'} 1 PI a ${x.nome}`,
  }, delta < 0 ? '−' : '+');
  const ripara = rip ? (() => {
    const cond = armi.find((w) => String(w.uid).split(':')[0] === x.uid)?.condizioneArma?.id ?? null;
    const ok = riparabile(x, cond, rip);
    return h('button', { type: 'button', class: `btn btn-piccolo btn-ripara${rotto && ok.si ? ' primario' : ''}`, spento: !ok.si ? ok.motivo : n >= x.piMax ? 'PI già al massimo.' : null,
      title: `Riparazione strutturale: ${rip.ore} ora, Prova di ${rip.abilita} (A.46).`,
      onclick: () => { ctx.ui.riparazione = { uid: x.uid, improvvisati: false, esito: null, dove }; ctx.azioni.ridisegna(); } }, 'Ripara');
  })() : null;
  return {
    classe: `${rotto ? 'rotto' : ''}${n < x.piMax ? ' danneggiato' : ''}`.trim() || null,
    nome: x.nome,
    etichetta: soglia ? h('span', { class: 'etichetta etichetta-rotto', title: 'A 0 PI l’oggetto è Rotto e non può essere utilizzato finché non viene riparato (§7.2.1). La rottura vale dal colpo successivo: non annulla la protezione già data contro il colpo che l’ha causata (A.44).' }, soglia.etichetta) : null,
    valore: `PI ${n}/${x.piMax}`,
    comandi: [b(-1), b(1), ripara],
    ps,
  };
}

/**
 * PI e Ripara nella riga di un oggetto dell'Inventario (docs/layout-sd.md, pezzo 2): gli stessi
 * controlli del riquadro Integrità (una voce con PI ha una sola riga di Integrità, con lo stesso uid);
 * il pannello della riparazione aperto da qui si apre sotto la riga.
 */
function piRigaInventario(ctx, r) {
  const lista = ctx.tab.scheda.equipaggiamento?.integrita ?? [];
  const x = lista.find((o) => o.uid === r.uid);
  if (!x) return null;
  const pi = ctx.sessione.integrita ?? {};
  const n = pi[x.uid] ?? x.piMax;
  // A.47: più esemplari integri restano in una riga, con «Danneggia uno»
  const c = controlliPi(ctx, { x, n, quantita: x.gruppo ?? 1 }, 'riga');
  const stato = ctx.ui.riparazione;
  return h('div', { class: 'pi-riga' },
    h('div', { class: `pi-voce${c.classe ? ` ${c.classe}` : ''}` },
      c.etichetta, h('strong', { class: 'pi-valore' }, c.valore), h('span', { class: 'pi-comandi' }, c.comandi), h('span', { class: 'pi-ps sigla' }, c.ps === '—' ? null : `PS Integrità ${c.ps}`)),
    stato?.dove === 'riga' && stato.uid === x.uid ? pannelloRiparazione(ctx, lista, pi, regoleRiparazione(ctx.dati)) : null);
}

/**
 * Lotto 261: «Attiva» / «Termina» di un'arma a durata (CyberArma) anche nell'Inventario, dalla stessa funzione della
 * tab Combattimento e della scheda in Artefatti: tre viste di un'attivazione sola (sessione.attivazioniArmi[uid]),
 * mai tre attivazioni. Fuori dal deposito comune e solo per le armi che si attivano.
 */
function attivazioneRigaInventario(ctx, r) {
  if (r.deposito || r.fuoriCatalogo || !['arma_ravvicinata', 'arma_distanza'].includes(r.tipo)) return null;
  const a = (ctx.tab.scheda.equipaggiamento?.armi ?? []).find((x) => x.uid === r.uid && !x.moduloDi);
  if (!a?.usoPerClasse) return null;
  return h('div', { class: 'pi-voce attivazione-inventario' }, attivazioneArmaUi(ctx, a));
}

/**
 * Comandi di tavolo nella riga dell'Inventario (docs/layout-sd.md, pezzo 3): condizione dell'arma
 * (A.49, §5.17), caricatori pieni di riserva delle armi a distanza (§7.20.2) e applicazioni dei kit
 * sanitari (§7.19). In Combattimento si vedono soltanto; «Ricarica» resta là.
 */
function tavoloRigaInventario(ctx, r) {
  if (r.deposito || r.fuoriCatalogo) return null;
  const nodi = [];
  // A.163: Contenitori del Silenzio — indicazione «Schermatura attiva/inattiva» e i due stati da toccare.
  // Nessun calcolo della Corruzione: l'app mostra lo stato e la regola.
  if (schermaQualcosa(r.def)) {
    const rotto = oggettiRotti(ctx.sessione, ctx.dati).has(r.uid);
    const stato = statoContenitore(ctx.sessione, r.uid);
    const s = statoSchermatura(stato, { rotto }, ctx.dati);
    const interruttore = (campo, testo) => h('label', { class: 'campo-inline casella-contenitore' },
      h('input', { type: 'checkbox', checked: stato[campo], onchange: () => ctx.azioni.contenitore(r.uid, campo) }), ` ${testo}`);
    nodi.push(h('div', { class: `pi-voce schermatura${s.attiva ? ' schermatura-attiva' : ''}` },
      h('span', { class: `etichetta etichetta-schermatura${s.attiva ? ' attiva' : ''}`, title: r.def.schermatura?.testo ?? null }, s.etichetta),
      interruttore('chiuso', 'chiuso'),
      interruttore('riposto', 'contenuto riposto'),
      s.motivi.length ? h('small', { class: 'motivo' }, ` ${s.motivi.join('; ')}`) : null,
      infoValore('?', { titolo: `${s.nome} (A.163)`, sezioni: [
        { testo: r.def.schermatura?.testo ?? '' },
        { etichetta: 'Condizioni', testo: s.condizioni.map((c) => `${c.ok ? '✔' : '✕'} ${c.nome}`).join(' · ') },
        { testo: s.nota ?? '' },
        { testo: ctx.dati.regole.schermatura?.qualsiasi_contenuto ? 'Vale per qualunque contenuto interamente riposto: l’app non controlla che cosa c’è dentro.' : '' },
      ].filter((x) => x.testo) }, { classe: 'info-gradi' })));
  }
  const condizioni = ctx.dati.regole.condizioni_armi;
  if (condizioni && ['arma_ravvicinata', 'arma_distanza'].includes(r.tipo)) {
    const attuale = ctx.sessione.condizioniArmi?.[r.uid] ?? 'integra';
    nodi.push(h('label', { class: 'condizione-arma campo-inline', title: condizioni.elenco.find((c) => c.id === attuale)?.testo ?? 'Condizione dell’arma dopo una Complicazione (§5.17); distinta dai PI.' },
      h('span', { class: 'sigla' }, 'Condizione '),
      h('select', { onchange: (e) => ctx.azioni.condizioneArma(r.uid, e.target.value) },
        condizioni.elenco.map((c) => h('option', { value: c.id, selected: attuale === c.id }, c.nome)))));
  }
  const info = r.tipo === 'arma_distanza' ? ctx.massimi.ricarica?.[r.uid] ?? null : null;
  if (r.tipo === 'arma_distanza' && ctx.massimi.caricatori?.[r.uid] !== undefined && (!info || info.modo === 'caricatore' || info.modo === null)) {
    const m = ctx.sessione.munizioni?.[r.uid] ?? { riserve: 0 };
    const b = (d) => h('button', { type: 'button', class: 'btn-tavolo btn-mini', spento: d < 0 && m.riserve <= 0 && `Nessun caricatore di riserva per ${r.nome}.`,
      'aria-label': `${d > 0 ? 'Aggiungi' : 'Togli'} un caricatore di riserva a ${r.nome}`, onclick: () => ctx.azioni.munizioni(r.uid, 'riserve', d) }, d > 0 ? '+' : '−');
    const cap = ctx.massimi.caricatori[r.uid];
    // 03/11: ogni caricatore con i suoi colpi, «(15/30)»: quello nell'arma e quelli di scorta (il + aggiunge un pieno)
    const caric = info?.modo === 'caricatore' && Number.isInteger(cap);
    const scorta = caric ? gruppiScorta(m, cap) : [];
    nodi.push(h('div', { class: 'pi-voce' }, h('span', {}, caric ? 'Caricatori ' : 'Riserve '),
      caric ? h('strong', {}, [m.senzaCaricatore ? 'nessuno nell’arma' : 'nell’arma ' + colpiCaricatore(m.colpi ?? 0, cap), scorta.length ? ' · di scorta ' + testoScorta(scorta, cap) : ''].join(''))
        : h('strong', {}, String(m.riserve ?? 0)),
      h('span', { class: 'pi-comandi', title: caric ? 'Caricatori pieni di scorta: − ne toglie uno, + ne aggiunge uno' : null }, b(-1), b(1))));
  }
  // §7.8: moduli integrati con alimentazione distinta (lanciagranate della Punisher…): colpi del modulo e
  // munizioni compatibili dell'Inventario; la ricarica e la scelta della granata sono nella tab Combattimento
  for (const uid of Object.keys(ctx.massimi.caricatori ?? {}).filter((k) => k.startsWith(`${r.uid}:`))) {
    const info = ctx.massimi.ricarica?.[uid];
    const prof = (ctx.tab.scheda.equipaggiamento?.armi ?? []).find((w) => w.uid === uid);
    const m = ctx.sessione.munizioni?.[uid] ?? { colpi: 0 };
    nodi.push(h('div', { class: 'pi-voce modulo-munizioni' },
      h('span', {}, `${prof?.nome ?? 'Modulo'}: `, h('strong', {}, `${m.colpi}`), ` / ${ctx.massimi.caricatori[uid] ?? '—'} colpi`,
        prof?.granataCaricata ? ` · ${prof.granataCaricata.nome}` : ''),
      info ? h('small', { class: 'nota' }, info.scorte.length ? ` · compatibili: ${info.scorte.map((x) => `${x.nome} ×${disponibili(x, ctx.sessione.scorte)}`).join(', ')}` : ' · nessuna munizione compatibile nell’Inventario') : null));
  }
  // NEC (Equipaggiamento 0.13, §5.4): riserva attuale come i PM dei contenitori, con − e + e la provenienza; per
  // l'elettronica ordinaria nessun contatore, solo il NEC compreso come informazione (§5.4.3)
  for (const x of riserveNec([r.voce], ctx.dati)) nodi.push(rigaNec(ctx, r, x));
  // trasformatori (§5.4.6): tampone e ricarica di NEC e celle d'arma
  const trasf = elencoTrasformatori([r.voce], ctx.dati)[0];
  if (trasf && !trasf.deposito) nodi.push(pannelloTrasformatore(ctx, r, trasf));
  const senzaConteggio = infoNecSenzaConteggio(r.voce, ctx.dati);
  if (senzaConteggio) nodi.push(h('small', { class: 'nota nec-info' }, senzaConteggio.testo));
  // Magia §27.4: un Consumabile si vede anche fra i Consumabili dell'equipaggiamento, con lo stesso «Usa»
  const pergamena = r.tipo === 'artefatto' ? consumabiliScheda(ctx).find((x) => x.uid === r.uid) : null;
  if (pergamena) nodi.push(rigaConsumabile(ctx, pergamena));
  const kit = consumabili([r.voce], ctx.dati)[0];
  if (kit) {
    nodi.push(pannelloMunizioni(ctx, { uid: kit.uid, nome: kit.nome, munizioni: { capacita: kit.capacita, unita: kit.unita, ricarica: kit.ricarica ? `${kit.ricarica.applicazioni} ${kit.unita} costano ${kit.ricarica.costo.toLocaleString('it-IT')}` : null } }));
  }
  return nodi.length ? h('div', { class: 'tavolo-riga' }, nodi) : null;
}

/**
 * Trasformatore nella riga dell'Inventario (Equipaggiamento 0.22 §5.4.6–§5.4.7): il tampone di ogni colore e «Ricarica…».
 * Si sceglie il colore, che cosa ricaricare (un NEC o un pacco dell'Inventario, o la cella di un'arma a energia) e, se il
 * tampone è vuoto, la CEC da cui prelevare una carica; l'app mostra quanto si trasferisce, quanto resta nel tampone e
 * quanto tempo ci vuole, e «Ricarica» lo scrive. Senza un trasformatore o una stazione non si travasa (A.67, decisione 76).
 */
function pannelloTrasformatore(ctx, r, tr) {
  const R = ctx.dati.regole.nec ?? {};
  const voci = normalizzaEquipaggiamento(ctx.scelte.equipaggiamento);
  const stato = statoTrasformatore(ctx.sessione.trasformatori, tr.uid);
  const u = ((ctx.ui.trasformatore ??= {})[tr.uid] ??= { aperto: false, colore: null, bersaglio: null, fonte: null, esito: null });
  const colori = tr.colori === 1 ? (stato.colore ? [stato.colore] : ['Rosso', 'Blu', 'Verde']) : ['Rosso', 'Blu', 'Verde'];
  if (!u.colore || !colori.includes(u.colore)) u.colore = colori.length === 1 ? colori[0] : null;
  const attuali = { nec: ctx.sessione.nec, munizioni: ctx.sessione.munizioni };
  const tutti = bersagliRicaricabili(voci, attuali, ctx.massimi.ricarica, ctx.dati);
  const bersagli = u.colore ? tutti.filter((b) => b.colori.includes(u.colore)) : tutti;
  const bersaglio = bersagli.find((b) => b.id === u.bersaglio) ?? null;
  const fonti = u.colore ? fontiCec(voci, ctx.sessione.nec, u.colore, ctx.dati) : [];
  const fonte = fonti.find((f) => f.chiave === u.fonte) ?? fonti[0] ?? null;
  const piano = bersaglio && u.colore ? pianoRicarica({ t: tr, stato, bersaglio, colore: u.colore, fonte }, ctx.dati) : null;
  const tamponi = tr.colori === 1 ? [stato.colore].filter(Boolean) : ['Rosso', 'Blu', 'Verde'];
  const riga = tamponi.length ? tamponi.map((c) => `${c} ${stato.tamponi[c]} / ${tr.tampone}`).join(' · ') : 'vuoto';
  const scegli = (k, v) => () => { u[k] = u[k] === v ? null : v; if (k === 'colore') { u.bersaglio = null; u.fonte = null; } u.esito = null; ctx.azioni.ridisegna(); };
  const btn = (testo, attivo, onclick, titolo) => h('button', { type: 'button', class: `btn btn-piccolo scelta-btn${attivo ? ' scelta' : ''}`, 'aria-pressed': String(!!attivo), title: titolo, onclick }, testo);
  return h('details', { class: 'trasformatore', open: u.aperto || undefined, ontoggle: (e) => { u.aperto = e.target.open; } },
    h('summary', {}, h('strong', {}, 'Tampone'), ` ${riga} cariche NEC · ricarica `, tr.impianto === 'industriale' ? 'una carica ogni 10 minuti' : 'una carica all’ora'),
    h('div', { class: 'corpo-consulta' },
      h('p', { class: 'nota' }, R.trasformatori?.regola ?? '', ' ', R.trasformatori?.senza_trasformatore ?? ''),
      h('div', { class: 'scelta-pulsanti', role: 'group', 'aria-label': 'Colore da ricaricare' }, colori.map((c) => btn(c, u.colore === c, scegli('colore', c)))),
      u.colore ? (bersagli.length
        ? h('div', { class: 'scelta-pulsanti', role: 'group', 'aria-label': 'Che cosa ricaricare' }, bersagli.map((b) => btn(b.inserita ? `${b.nome}: inserita, non si ricarica` : `${b.nome}: mancano ${b.mancanti} ${b.unita}`, u.bersaglio === b.id, scegli('bersaglio', b.id), b.rifiuto)))
        : h('p', { class: 'nota' }, `Niente da ricaricare di colore ${u.colore.toLowerCase()}: i NEC e le celle sono carichi.`)) : h('p', { class: 'nota' }, 'Scegli il colore da ricaricare.'),
      piano?.ok && piano.preleva ? h('div', { class: 'scelta-pulsanti', role: 'group', 'aria-label': 'CEC da cui prelevare' }, fonti.map((f) => btn(`${f.nome}: ${f.cariche} → ${f.cariche - 1} cariche`, fonte?.chiave === f.chiave, scegli('fonte', f.chiave)))) : null,
      piano ? (piano.ok
        ? h('div', { class: 'riepilogo-trasformatore', role: 'status' },
          h('p', {}, piano.senzaFonte ? `Il tampone ${u.colore} si riempie a ${piano.tamponeInizio} senza prelevare da nessuna CEC dell'Inventario.` : piano.preleva ? `Preleva 1 carica da ${piano.fonte.nome} (${piano.fonte.cariche} → ${piano.fonte.cariche - 1}): il tampone ${u.colore} sale a ${piano.tamponeInizio}.` : `Dal tampone ${u.colore}: ${piano.tamponeInizio} cariche.`),
          h('p', {}, h('strong', {}, `Trasferisce ${piano.trasferite} cariche`), ` a ${bersaglio.nome}; nel tampone restano ${piano.tamponeDopo}.`),
          h('p', {}, h('strong', {}, `Tempo: ${piano.durata}`), ` (${tr.impianto === 'industriale' ? 'una carica ogni 10 minuti' : 'una carica all’ora'}, velocità complessiva).`),
          piano.avvisi.map((a) => h('p', { class: 'nota motivo' }, a)),
          h('button', { type: 'button', class: 'btn primario', onclick: () => {
            const fai = () => { u.esito = `Ricaricate ${piano.trasferite} cariche di ${bersaglio.nome} in ${piano.durata}; tampone ${u.colore} ${piano.tamponeDopo}.`; u.bersaglio = null; ctx.azioni.trasformatore({ uid: tr.uid, colore: u.colore, bersaglio, piano }); };
            // lotto 259: senza la CEC nell'Inventario si procede con l'avviso, lo storico e il diario del Direttore (conAvviso)
            return piano.senzaFonte ? conAvviso(ctx.azioni.storico, { azione: `ricaricare ${bersaglio.nome} senza una CEC ${u.colore} nell'Inventario`, motivo: piano.avvisi[0], numeri: `${piano.trasferite} cariche, tampone ${u.colore} ${piano.tamponeInizio} → ${piano.tamponeDopo}`, fai }) : fai();
          } }, `Ricarica (${piano.durata})`))
        : h('p', { class: 'nota motivo', role: 'status' }, piano.errore)) : null,
      u.esito ? h('p', { class: 'nota esito-aggiunta', role: 'status' }, u.esito) : null));
}

/**
 * Riserva di un NEC nella riga dell'Inventario: «NEC 87 / 100 ore» (o Lx, o usi) con i pulsanti dei
 * passi di regole.json → nec.passi_tavolo e la provenienza al tooltip (quale NEC, consumo, paragrafo).
 * Si segna a mano: «Nuova sessione» non ricarica (§5.4.6).
 */
function rigaNec(ctx, r, x) {
  const parte = x.nome !== r.nome ? x.nome.slice(r.nome.length).trim() : '';
  // A.193: la riserva nel file è in Lx, in UE o in ore e il manuale ora la conta in cariche; nessun numero finché Davide non risponde
  const necSessione = ctx.sessione.nec ?? {};
  const chiavePrima = x.chiave in necSessione ? undefined : (x.chiaviPrima ?? []).find((k) => Number.isInteger(necSessione[k]));
  const vecchia = chiavePrima !== undefined ? necSessione[chiavePrima] : undefined;
  if (Number.isInteger(vecchia)) {
    const D = ctx.dati.regole.nec?.da_convertire ?? {};
    return h('div', { class: 'pi-voce riserva-nec da-convertire' },
      parte ? h('span', {}, `${parte}: `) : null,
      infoValore([h('em', {}, D.testo ?? 'riserva da convertire (A.193)')], {
        titolo: `Riserva: ${x.nome}`,
        sottotitolo: `${D.spiegazione ?? ''} Nel file: ${vecchia.toLocaleString('it-IT')} (Lx, UE o ore, secondo la versione di prima) su un massimo di ${x.massimo} ${x.unita}.`.trim(),
      }, { classe: 'valore-nec' }));
  }
  const n = ctx.sessione.nec?.[x.chiave] ?? x.massimo;
  // A.193: riserva convertita da Lx, UE o ore con la frazione residua; il valore di prima resta nel file
  const cv = ctx.sessione.necConvertite?.[x.chiave];
  // A.252 (06/11/2026): il conto esatto resta nello storico e la riserva sale all'intero superiore, una volta sola
  const notaConversione = cv ? ` Convertita da ${cv.valore.toLocaleString('it-IT')} su ${cv.capacita.toLocaleString('it-IT')} (Lx, UE o ore di prima, A.193): ${numeroRiserva(cv.esatto)} cariche su ${cv.massimo}, arrotondate una volta sola a ${Math.min(cv.massimo, Math.ceil(cv.esatto - 1e-9))} (A.252); il valore di prima resta nel file.` : '';
  const b = (d) => h('button', {
    type: 'button', class: 'btn-tavolo btn-mini', spento: motivoLimite(n, d, x.massimo, `Le cariche di ${x.nome}`),
    'aria-label': `${d > 0 ? 'Aggiungi' : 'Togli'} ${Math.abs(d)} ${x.unita} a ${x.nome}`, onclick: () => ctx.azioni.nec(x.chiave, d),
  }, d > 0 ? `+${d}` : `−${-d}`);
  return h('div', { class: `pi-voce riserva-nec${n === 0 ? ' esaurita' : ''}` },
    h('span', {}, `${String(x.unita).startsWith('cariche') ? 'Cariche' : 'NEC'}${parte ? ` ${parte}` : ''} `),
    infoValore([h('strong', {}, numeroRiserva(n)), ` / ${x.massimo.toLocaleString('it-IT')} ${x.unita}`], {
      titolo: `Riserva: ${x.nome}`,
      // A.67 (E&L del 02/10): niente travaso fra NEC senza un trasformatore o una stazione (regole.json → nec.trasformatori)
      sottotitolo: `Si segna a mano (Equipaggiamento §5.4): «Nuova sessione» non ricarica. ${ctx.dati.regole.nec?.trasformatori?.senza_trasformatore ?? ''}${notaConversione}`.trim(),
      provenienza: x.provenienza,
    }, { classe: 'valore-nec' }),
    h('span', { class: 'pi-comandi' }, [...x.passi].reverse().map((p) => b(-p)), x.passi.map((p) => b(p))));
}

/**
 * Peso e carico in testa all'Inventario (§5.2.6, Equipaggiamento §1.6): «peso attuale / soglia», con
 * la provenienza al tooltip (cosa pesa, cosa è escluso perché nel deposito comune, i pesi da
 * definire); soglie, penalità e peso aggiuntivo della sessione sotto. Era nella tab Combattimento.
 */
function riquadroCarico(ctx, { compatto = false } = {}) {
  const c = ctx.tab.scheda.carico;
  if (!c) return null;
  const kg = (v) => v.toLocaleString('it-IT', { maximumFractionDigits: 1 });
  const penalita = !!c.livello.effetto;
  const forza = ctx.tab.scheda.caratteristiche.FOR.valore;
  const esclusi = c.esclusi.length;
  const soglie = `Ordinario fino a ${kg(c.soglie.ordinario)} kg, Sovraccarico fino a ${kg(c.soglie.massimo)} kg; spingere o trascinare su terreno piano fino a ${kg(c.soglie.spinta)} kg (FOR ${forza}${c.soglie.talento ? `, soglie raddoppiate da ${c.soglie.talento}` : ''}).`;
  const promemoria = `${c.parziale && !penalita ? 'Sul peso noto nessuna penalità; con i pesi da definire il carico reale può essere maggiore: decide il Direttore.' : c.livello.promemoria}${c.livello.movimento_q && c.passo !== null ? ` Passo ${c.passo} Q, prima delle altre penalità.` : ''}`;
  // S28 (11/10/2026): compatto nella colonna di sinistra, sopra i PV; soglie e promemoria nel «?» (la penalità resta scritta)
  if (compatto) {
    return h('div', { class: `contatore-tavolo compatto riquadro-carico${penalita ? ' oltre' : ''}` },
      h('h3', {}, 'Carico', infoValore('?', { titolo: 'Carico (§5.2.6)', sezioni: [{ testo: soglie }, { testo: promemoria }] }, { classe: 'info-gradi' })),
      h('p', { class: `valore-tavolo${penalita ? ' oltre' : ''}` },
        infoValore([h('strong', {}, kg(c.peso))], {
          titolo: 'Peso trasportato',
          sottotitolo: `${c.parziale ? 'Totale parziale: un peso mancante non vale 0 kg (E&L 4, A.30). ' : ''}${esclusi ? `${esclusi} ${esclusi === 1 ? 'oggetto' : 'oggetti'} nel deposito comune, fuori dal carico.` : ''}`.trim() || null,
          provenienza: provenienzaCarico(c),
        }, { classe: 'valore-carico' }),
        h('span', {}, ` / ${kg(c.soglie.ordinario)} kg`)),
      h('p', { class: penalita ? 'avviso-carico' : 'nota' }, c.parziale ? `almeno ${c.livello.nome}${c.parziale ? ' (pesi da definire)' : ''}` : c.livello.nome, penalita ? `: ${promemoria}` : ''),
      h('label', { class: 'campo-inline peso-extra', title: 'Peso aggiuntivo: bottino, una creatura trasportata con il suo equipaggiamento…' }, '+ kg ',
        h('input', { type: 'number', min: 0, step: 0.5, value: c.pesoExtra, 'aria-label': 'Peso aggiuntivo in kg', onchange: (e) => ctx.azioni.imposta('caricoExtra', Number(e.target.value) || 0) })));
  }
  return h('div', { class: 'contatore-tavolo riquadro-carico' },
    h('h3', {}, 'Carico (§5.2.6)'),
    // E&L 4 (A.30): un peso mancante è «da definire», non 0 kg; il totale noto è parziale e il livello
    // vale «almeno»: non si attesta l'assenza di penalità
    h('p', { class: `valore-tavolo${penalita ? ' oltre' : ''}` },
      infoValore([h('strong', {}, `${kg(c.peso)} kg`), c.parziale ? ' noti' : null], {
        titolo: 'Peso trasportato',
        sottotitolo: `${c.parziale ? 'Totale parziale: un peso mancante non vale 0 kg (E&L 4, A.30). ' : ''}${esclusi ? `${esclusi} ${esclusi === 1 ? 'oggetto' : 'oggetti'} nel deposito comune, fuori dal carico.` : ''}`.trim() || null,
        provenienza: provenienzaCarico(c),
      }, { classe: 'valore-carico' }),
      h('span', {}, ` / ${kg(c.soglie.ordinario)} kg`),
      h('span', {}, c.parziale ? ` · almeno ${c.livello.nome}` : ` · ${c.livello.nome}`)),
    h('p', { class: 'nota' }, `Ordinario fino a ${kg(c.soglie.ordinario)} kg, Sovraccarico fino a ${kg(c.soglie.massimo)} kg; spingere o trascinare su terreno piano fino a ${kg(c.soglie.spinta)} kg (FOR ${forza}${c.soglie.talento ? `, soglie raddoppiate da ${c.soglie.talento}` : ''}).`),
    h('p', { class: penalita ? 'avviso-carico' : 'nota' },
      // con il totale parziale l'Ordinario non attesta «nessuna penalità» (E&L 4)
      c.parziale && !penalita ? 'Sul peso noto nessuna penalità; con i pesi da definire il carico reale può essere maggiore: decide il Direttore.' : c.livello.promemoria,
      c.livello.movimento_q && c.passo !== null ? ` Passo ${c.passo} Q, prima delle altre penalità.` : ''),
    h('label', { class: 'campo-inline' }, 'Peso aggiuntivo (kg) ',
      h('input', { type: 'number', min: 0, step: 0.5, value: c.pesoExtra, 'aria-label': 'Peso aggiuntivo in kg', onchange: (e) => ctx.azioni.imposta('caricoExtra', Number(e.target.value) || 0) }),
      h('small', { class: 'nota' }, 'bottino, una creatura trasportata con il suo equipaggiamento…')));
}

/**
 * Tab Inventario (docs/layout-sd.md, pezzo 2; ritocchi dell'11/10/2026, S27–S32): l'unica casa degli oggetti del
 * personaggio. Il Carico sta nella colonna di sinistra, sopra i PV; i Crediti nella testata. Gli avvisi
 * dell'equipaggiamento, poi gli oggetti in due colonne, «Addosso» e «Zaino e Deposito», per categoria, con lo stato
 * di ogni oggetto, PI e Ripara nella riga e «Aggiungi» accanto a ogni categoria; sotto il catalogo, con «Aggiungi» e
 * «Compra»; in basso il riquadro Integrità.
 */
/**
 * Lotto 186 (B): nell'Inventario, le armi che esistono solo come progetto del Direttore e non sono ancora oggetti.
 * Davide aveva configurato il progetto della CyberArma e poi l'aveva cercata fra gli oggetti senza trovarla, e
 * l'Inventario non diceva niente. Una riga quieta per progetto, finché non è consegnato.
 */
function righeProgettiNonConsegnati(ctx) {
  const lista = (ctx.scelte.progettiMaster ?? []).map((p) => avvisoNonConsegnata(p, ctx.dati, { equipaggiamento: ctx.scelte.equipaggiamento ?? [] })).filter(Boolean);
  if (!lista.length) return null;
  return h('div', { class: 'riquadro attenzione progetti-non-consegnati' },
    lista.map((a) => h('p', {}, h('strong', {}, `${a.titolo}: `), a.testo, ' ', h('span', { class: 'nota' }, 'Il progetto sta nella tab Artefatti.'))));
}

function tabInventario(ctx) {
  const d = ctx.tab.tab.find((t) => t.id === 'combattimento')?.dati ?? null;
  const applicata = dotazioneApplicata(ctx.scelte.equipaggiamento);
  return [
    // S27, S28 (11/10/2026): i Crediti stanno nella testata; il Carico nella colonna di sinistra, sopra i PV (qui solo
    // dove la colonna non c'è: telefono con le tab in basso)
    h('div', { class: 'griglia-tavolo testa-inventario pv-pm-identita' }, riquadroCarico(ctx)),
    d?.avvisiEquipaggiamento?.length ? h('div', { class: 'riquadro attenzione' },
      h('p', {}, h('strong', {}, 'Equipaggiamento da controllare (avvisi, non blocchi: decide il master):')),
      h('ul', {}, d.avvisiEquipaggiamento.map((a) => h('li', {}, a)))) : null,
    // Lotto 186 (B): un'arma in lavorazione non è un oggetto. Chi la cerca qui deve leggere perché non c'è.
    righeProgettiNonConsegnati(ctx),
    sezione('Oggetti',
      h('p', { class: 'nota' }, 'Solo gli oggetti impugnati, imbracciati o indossati cambiano i valori. Il deposito comune tiene l’oggetto fuori dal carico e fuori dal tavolo.',
        applicata ? ' La dotazione iniziale (§2.16) si cambia dal passo Equipaggiamento della creazione.' : null),
      // senza dotazione iniziale il pulsante per applicarla sta nella testata, accanto ai Crediti
      renderEquipaggiamento({
        dati: ctx.dati, voci: ctx.scelte.equipaggiamento, ui: ctx.ui,
        aggiorna: ctx.azioni.equipaggiamento, ridisegna: ctx.azioni.ridisegna,
        inventario: true, rigaExtra: (r) => [piRigaInventario(ctx, r), tavoloRigaInventario(ctx, r), attivazioneRigaInventario(ctx, r)],
        compra: ctx.azioni.compra, crediti: ctx.sessione.crediti, storico: ctx.azioni.storico,
        // S33: in modalità master «gratis (dato dal DdG)»
        gratis: ctx.master?.gratis ?? null,
      })),
    // S30: l'Integrità degli oggetti in basso
    sezioneIntegrita(ctx),
  ];
}

/**
 * La riga «Fonte» dell'arma: quella calcolata a riposo (src/cyberarma.js → rigaAlimentazione) più le cariche di
 * adesso, che stanno nella sessione e che il calcolo a riposo non vede. Se il contenitore di quella voce non c'è, la
 * riga resta quella a riposo e dice «cariche: da registrare»: nessun numero inventato.
 */
function testoFonteArma(ctx, a) {
  const c = (ctx.tab?.scheda?.equipaggiamento?.contenitori ?? []).find((x) => x.uid === a.uid);
  if (!c || !Number.isFinite(c.pmAttuali)) return a.rigaFonte.testo;
  const round = a.rigaFonte.round ? ` · ${c.pmAttuali * a.rigaFonte.round} Round con queste` : '';
  return `${a.rigaFonte.testo.replace(' · cariche: da registrare', '')} · adesso ${c.pmAttuali}${Number.isFinite(c.capacita) ? ` / ${c.capacita}` : ''} ${c.unita ?? 'CM'}${round}`;
}

/** Gli Artefatti con PM spendibili del personaggio, pronti per primi (trasportati e sintonizzati). */
function cristalli(ctx) {
  return [...(ctx.tab.scheda.equipaggiamento?.contenitori ?? [])]
    .sort((x, y) => Number(y.trasportato && y.sintonizzato) - Number(x.trasportato && x.sintonizzato));
}

/**
 * Gli stessi Artefatti nella colonna di sinistra, sotto i PM (13/10/2026, richiesta di Marcello): una riga per
 * ciascuno con PM attuali/massimi e i tasti della tab Artefatti. Righe a parte: i loro PM non si sommano a quelli
 * del personaggio (A.112, A.20). Chi non ne ha non vede nulla.
 */
function cristalliCompatti(ctx) {
  const tutti = cristalli(ctx);
  if (!tutti.length) return null;
  // lotto 171: le Cariche Mistiche degli oggetti in un gruppo a parte, con il loro nome: non sono PM (revisione del 02/11/2026)
  const pm = tutti.filter((x) => x.unita !== 'CM');
  const cm = tutti.filter((x) => x.unita === 'CM');
  return h('div', { class: 'cristalli cristalli-compatti' },
    // lotto 244: nella colonna solo l'essenziale — nome, simbolo colorato del tipo, barra della carica e i tastini − e + col valore
    // attuale / totale. Sintonizzazione, tipo a parole, note e inserimento manuale si leggono nel tab Artefatti. I titoli dei due
    // gruppi restano (distinguono i PM dalle Cariche Mistiche, che non sono PM); le note lunghe sotto i titoli no.
    pm.length ? [h('h4', {}, 'Artefatti con PM'),
      h('ul', { class: 'elenco-cristalli' }, pm.map((x) => h('li', {}, rigaCristallo(ctx, x, { compatto: true }))))] : null,
    cm.length ? [h('h4', {}, 'Cariche Mistiche (CM) degli oggetti'),
      h('ul', { class: 'elenco-cristalli' }, cm.map((x) => h('li', {}, rigaCristallo(ctx, x, { compatto: true }))))] : null);
}

/**
 * Riquadro dei Punti Magia: la riserva personale e, sotto, i contenitori di Chroma posseduti
 * (trasportati e sintonizzati per primi, gli altri in grigio). Due sottosezioni distinte: i PM dei
 * cristalli non si sommano mai alla riserva personale (Magia sez. 6).
 */
function riquadroPM(ctx) {
  const s = ctx.sessione;
  const contenitori = cristalli(ctx);
  // Magia sez. 6 e Talenti di Meditazione: valori calcolati, le ore non si contano
  const med = ctx.tab.scheda.magia?.meditazione;
  // Convertire Potere e ricaricare (Magia sez. 6): rapporto con i Talenti (Ricarica Efficiente, Conversione Migliorata)
  const cv = rapportoConversione(ctx.tab.scheda, ctx.dati);
  const notaConversione = cv?.disponibile ? h('p', { class: 'nota' }, `Convertire Potere e ricaricare: ${cv.rapporto}:1`,
    cv.talenti.length ? ` (${cv.talenti.join(' e ')})` : '',
    Object.keys(cv.fissi).length ? `; ${Object.entries(cv.fissi).map(([c, n]) => `${c} ${n}:1`).join(', ')} in entrambi i sensi` : '', '.')
    // A.20: senza l'Addestramento Taumaturgo, con l'accesso alla magia, si può soltanto prelevare dal Bianco
    : cv?.prelievo?.disponibile ? h('p', { class: 'nota' }, `Prelievo dal Chroma ${Object.entries(cv.prelievo.rapporto).map(([c, n]) => `${c} ${n}:1`).join(', ')} nella riserva personale (contenitore sintonizzato, con contatto); ricaricarlo richiede l’Addestramento Taumaturgo.`)
    : null;
  return contatoreTavolo(ctx, {
    titolo: 'Punti Magia', campo: 'pmAttuali', attuale: s.pmAttuali, massimo: ctx.massimi.pm, barra: true, classe: 'riquadro-pm',
    accanto: ctx.massimi.pm ? pulsanteMedita(ctx) : null,
    nota: med ? `Recupero PM con Meditazione: ${med.pmPerOra} PM/ora, ${med.orePerGiorno} ${med.orePerGiorno === 1 ? 'ora' : 'ore'}/giorno` : null,
    extra: contenitori.length ? h('div', { class: 'cristalli' },
      h('h4', {}, 'Cristalli e riserve di Chroma'),
      h('p', { class: 'nota' }, 'Riserve separate: non si sommano ai PM personali.'),
      notaConversione,
      h('ul', { class: 'elenco-cristalli' }, contenitori.map((c) => h('li', {}, rigaCristallo(ctx, c, { manuale: false })))) /* lotto 244: nel tab Poteri si usano i tastini; l'inserimento manuale resta nel tab Artefatti */) : notaConversione,
  });
}

/**
 * «Bonus/malus condizionali su Abilità»: interruttori degli oggetti in uso con effetti situazionali
 * (corredo di sopravvivenza nell'ambiente scelto, abiti eleganti in un ambiente formale, Scudo Magico…).
 * Accesi, i loro effetti entrano nei valori effettivi. Una fila di pillole compatte che va a capo
 * solo se non entra; il testo completo dell'effetto nel tooltip. Valore di sessione
 * (src/sessione.js → condizioniOggetti). La lama delle Guardie Sacre ha il suo interruttore nella
 * scheda dell'arma (tab Combattimento).
 */
function condizioniOggetti(ctx) {
  // i chip del Processore si accendono con «Attiva» (tab Cibernetica, §7.10: durata e limite di 24 ore)
  const effetti = (ctx.tab.scheda.equipaggiamento?.effettiOggetti ?? []).filter((e) => e.ambito === 'situazionale' && e.beneficio !== 'chip_processore');
  if (!effetti.length) return null;
  const perUid = new Map();
  for (const e of effetti) (perUid.get(e.uid) ?? perUid.set(e.uid, []).get(e.uid)).push(e);
  const accesi = new Set(ctx.sessione.condizioniOggetti ?? []);
  // nella pillola la forma breve («+2 Sopravvivenza», «+2 AR»); il testo completo nel tooltip
  const breve = (e) => ((e.tipo ?? 'va') === 'va' ? `${segno(e.valore)} ${e.abilita}` : e.tipo === 'ar' ? `${segno(e.valore)} AR` : testoEffettoOggetto(e).replace(/ \(con la condizione attiva\)$/, ''));
  return h('section', { class: 'riquadro condizionali-oggetti', 'aria-label': 'Bonus/malus condizionali su Abilità' },
    h('h3', { title: 'Accendi la condizione quando ricorre (ambiente, situazione formale, osservazione a distanza): l’effetto entra nel valore. Un solo bonus degli strumenti per Prova (Giocatore §1.4.1).' },
      'Bonus/malus condizionali su Abilità'),
    h('div', { class: 'pillole-condizionali' }, [...perUid].map(([uid, lista]) => {
      const acceso = accesi.has(uid);
      const completo = `${lista[0].oggetto}: ${lista.map((e) => testoEffettoOggetto(e)).join('; ')}.${lista.map((e) => e.condizione).filter(Boolean).map((c) => ` ${c}`).join('')}`;
      return h('label', { class: `pillola-condizionale${acceso ? ' attivo' : ''}`, title: completo },
        h('input', { type: 'checkbox', role: 'switch', checked: acceso, 'aria-label': completo, onchange: () => ctx.azioni.condizioneOggetto(uid) }),
        h('span', { class: 'nome-condizionale' }, lista[0].oggetto),
        h('span', { class: 'effetto-condizionale' }, ` · ${lista.map(breve).join(', ')}`));
    })));
}

/**
 * Interruttore «Bonus dei Talenti» (docs/censimento-talenti.md), in testa a Combattimento e Poteri, con
 * lo stesso componente dei toggle situazionali. Spento: i valori al tavolo, «Attacca!» e «Lancia!» non
 * contano i Talenti; la provenienza li elenca barrati.
 */
function interruttoreTalenti(ctx) {
  const effetti = ctx.tab.scheda.effettiTalenti ?? [];
  const on = ctx.tab.scheda.bonusTalenti !== false;
  const testo = on ? 'Bonus dei Talenti: contano nei valori, in «Attacca!» e in «Lancia!»'
    : 'Bonus dei Talenti spenti: i valori non li contano (nella provenienza sono barrati)';
  return h('fieldset', { class: 'opzione-talenti' },
    h('legend', {}, 'Bonus dei Talenti'),
    h('label', { class: 'scelta-radio', title: testo },
      h('input', { type: 'checkbox', checked: on, 'aria-label': 'Bonus dei Talenti', onchange: ctx.azioni.bonusTalenti }),
      on ? ` Accesi${effetti.length ? '' : ' (nessun effetto numerico tipizzato)'}` : ' Spenti'),
    h('p', { class: 'nota' }, on ? 'Contano nei valori, in «Attacca!» e in «Lancia!». Salvato nel personaggio.' : 'I valori non li contano: nella provenienza sono barrati. In testata resta il segno «Talenti spenti».'));
}

/** Segno «Talenti spenti» nella testata di ogni tab (13/10): piccolo, così non si dimentica l'interruttore. */
function segnoTalentiSpenti(ctx) {
  if (ctx.tab.scheda.bonusTalenti !== false) return null;
  return h('button', {
    type: 'button', class: 'segno-talenti-spenti', title: 'I bonus dei Talenti non contano nei valori. Si riaccendono dalle Opzioni (⚙).',
    onclick: ctx.azioni.bonusTalenti,
  }, '⚠ Talenti spenti');
}

/**
 * Talenti situazionali (docs/censimento-talenti.md): un interruttore per acquisizione, lo stesso dei
 * bonus condizionali degli oggetti; il testo completo (la frase del manuale) nel tooltip. `filtro`
 * sceglie quali effetti mostrare (per esempio solo Difese e Salvezze in Combattimento).
 */
function condizioniTalenti(ctx, { titolo = 'Talenti da attivare', filtro = () => true } = {}) {
  const gruppi = talentiSituazionali(ctx.tab.scheda.effettiTalenti ?? []).filter((g) => g.effetti.some(filtro));
  if (!gruppi.length) return null;
  const accesi = new Set(ctx.tab.scheda.talentiAccesi ?? []);
  const off = ctx.tab.scheda.bonusTalenti === false;
  const breve = (e) => ((e.tipo ?? 'va') === 'va' ? `${segno(e.valore)} ${e.abilita}` : e.tipo === 'salvezza' ? `${segno(e.valore)} ${e.salvezza === 'volonta' ? 'Volontà' : e.salvezza[0].toUpperCase() + e.salvezza.slice(1)}` : testoEffettoOggetto(e));
  return h('section', { class: 'riquadro condizionali-oggetti condizionali-talenti', 'aria-label': titolo },
    h('h3', { title: 'Accendi il Talento quando ricorre la circostanza del manuale: il bonus entra nel valore. I bonus dei Talenti si sommano.' }, titolo),
    off ? h('p', { class: 'nota' }, 'Bonus dei Talenti spenti: gli interruttori non hanno effetto.') : null,
    h('div', { class: 'pillole-condizionali' }, gruppi.map((g) => {
      const acceso = accesi.has(g.chiave);
      const completo = `${g.talento}: ${g.condizione}`;
      return h('label', { class: `pillola-condizionale${acceso ? ' attivo' : ''}`, title: completo },
        h('input', { type: 'checkbox', role: 'switch', checked: acceso, 'aria-label': completo, onchange: () => ctx.azioni.talento(g.chiave) }),
        h('span', { class: 'nome-condizionale' }, g.talento),
        h('span', { class: 'effetto-condizionale' }, ` · ${g.effetti.map(breve).join(', ')}`));
    })));
}

/** Usi specifici dei Talenti sulle Prove di Caratteristica (Prova di Caratteristica Migliorata): righe a parte. */
function usiCaratteristicheTalenti(ctx) {
  const lista = ctx.tab.scheda.usiCaratteristicheTalenti ?? [];
  if (!lista.length) return null;
  return h('ul', { class: 'usi-salvezze nota' }, lista.map((u) => h('li', { title: [u.condizione, u.fonte].filter(Boolean).join(' — ') },
    h('strong', {}, `${segno(u.valore)} alle Prove dirette di ${u.caratteristiche.join(', ')}`), ` (${u.talento})`)));
}

/** A.47: PI fissati dal Direttore per gli oggetti senza PI a catalogo (facoltativo, nessun valore predefinito). */
function campiPiDirettore(ctx) {
  const lista = ctx.tab.scheda.equipaggiamento?.senzaPi ?? [];
  if (!lista.length) return null;
  const imposta = (uid, valore) => {
    const n = Number.parseInt(valore, 10);
    const voci = (ctx.scelte.equipaggiamento ?? []).map((v) => {
      if (v.uid !== uid) return v;
      const w = { ...v };
      if (Number.isInteger(n) && n >= 1) w.pi_direttore = n; else delete w.pi_direttore;
      return w;
    });
    ctx.azioni.equipaggiamento(voci);
  };
  return dettagliRicordati('pi-direttore', { class: 'pi-direttore' },
    h('summary', {}, `Oggetti senza PI a catalogo (${lista.length}): PI definiti dal Direttore`),
    h('p', { class: 'nota' }, 'Senza PI a catalogo un oggetto non è indistruttibile e non vale 0: se serve tenerne l’Integrità, il Direttore fissa i PI per analogia con oggetti comparabili (A.47).'),
    h('ul', {}, lista.map((x) => h('li', {}, h('label', {}, `${x.nome}: PI `,
      h('input', { type: 'number', min: 1, max: 99, value: x.piDirettore ?? '', placeholder: '—', 'aria-label': `PI di ${x.nome} definiti dal Direttore`, onchange: (e) => imposta(x.uid, e.target.value) }))))));
}

/** Pannello della riparazione strutturale di un oggetto (A.46): nessun dado, esito scelto dopo il tiro. */
function pannelloRiparazione(ctx, lista, pi, rip) {
  const stato = ctx.ui?.riparazione;
  const x = stato && lista.find((o) => o.uid === stato.uid);
  if (!rip || !x) return null;
  const n = pi[x.uid] ?? x.piMax;
  const va = vaRiparazione(ctx.tab.scheda, stato.improvvisati, rip, stato.uso ?? null);
  const e = stato.esito ? esitoRiparazione({ piAttuali: n, piMax: x.piMax, costo: x.costo }, stato.esito, rip) : null;
  const crediti = ctx.sessione.crediti;
  const chiudi = () => { ctx.ui.riparazione = null; ctx.azioni.ridisegna(); };
  return h('div', { class: 'riquadro pannello-riparazione', role: 'group', 'aria-label': `Riparazione di ${x.nome}` },
    h('h3', {}, `Ripara ${x.nome} · PI ${n}/${x.piMax}`),
    h('p', {}, `${rip.ore} ora di lavoro, Prova di ${rip.abilita}: `, h('strong', {}, va ? `VA ${va.totale}` : '—'),
      va && (va.improvvisati || va.uso) ? h('span', { class: 'sigla' }, ` (${va.base}${va.improvvisati ? ` ${segno(va.improvvisati)} strumenti improvvisati` : ''}${va.uso ? ` ${segno(va.uso.modificatore)} ${va.uso.fonti.join(', ') || va.uso.uso}` : ''})`) : null),
    // usi specifici di riparazione (Talenti, corredi): li sceglie il giocatore, se valgono per questo oggetto
    va?.usi?.length ? h('div', { class: 'scelte-esito' }, h('span', { class: 'nota' }, 'Uso specifico pertinente: '),
      [{ uso: null }, ...va.usi].map((u) => h('button', {
        type: 'button', class: `btn${(stato.uso ?? null) === u.uso ? ' primario' : ''}`, 'aria-pressed': String((stato.uso ?? null) === u.uso),
        title: u.uso ? `${u.fonti.join(', ')}: vale solo se l’oggetto rientra nell’uso` : null,
        onclick: () => { stato.uso = u.uso; ctx.azioni.ridisegna(); },
      }, u.uso ? `${u.uso} ${segno(u.modificatore)}` : 'Nessuno'))) : null,
    h('label', {}, h('input', { type: 'checkbox', checked: stato.improvvisati, onchange: () => { stato.improvvisati = !stato.improvvisati; ctx.azioni.ridisegna(); } }),
      ` Strumenti improvvisati (${segno(rip.strumenti_improvvisati_va)} VA)`),
    h('p', { class: 'nota' }, 'Tira al tavolo, poi scegli l’esito:'),
    h('div', { class: 'scelte-esito' }, rip.esiti.map((es) => h('button', { type: 'button', class: `btn${stato.esito === es.id ? ' primario' : ''}`, 'aria-pressed': String(stato.esito === es.id),
      onclick: () => { stato.esito = es.id; ctx.azioni.ridisegna(); } }, `${es.nome} (${segno(es.pi)} PI)`))),
    e ? h('p', {}, `PI ${n} → `, h('strong', {}, `${e.piNuovi}/${x.piMax}`),
      e.costoMateriali === null ? ' · materiali: prezzo di catalogo assente, costo a cura del Direttore'
        : ` · materiali ${e.costoMateriali.toLocaleString('it-IT')} crediti (${rip.materiali_percentuale}% del prezzo per PI recuperato)`,
      e.costoMateriali && !Number.isInteger(crediti) ? ' — crediti non tracciati: annotali a mano' : null,
      e.costoMateriali && Number.isInteger(crediti) && crediti < e.costoMateriali ? ` — crediti insufficienti (${crediti})` : null) : null,
    h('div', { class: 'barra-azioni' },
      h('button', { type: 'button', class: 'btn primario', spento: !e && 'Scegli prima l’esito della Prova.',
        onclick: () => { ctx.ui.riparazione = null; ctx.azioni.ripara(x.uid, e.piNuovi, e.costoMateriali); } }, 'Conferma'),
      h('button', { type: 'button', class: 'btn', onclick: chiudi }, 'Annulla')));
}

function promemoriaPenalita(ctx, { soloSenzaEffetto = false } = {}) {
  const p = ctx.penalita;
  if (soloSenzaEffetto) {
    const soli = p.stati.filter((s) => !s.effetto);
    return soli.length ? h('div', { class: 'riquadro attenzione promemoria' },
      h('p', {}, h('strong', {}, 'Stati senza effetto numerico, da applicare al tiro: '), soli.map((s) => `${s.nome}: ${s.promemoria}`).join(' '))) : null;
  }
  const parti = [];
  if (ctx.sessione.ferite) parti.push(`Ferite: ${p.ferite.nome}${p.ferite.penalita ? ` ${segno(p.ferite.penalita)} a VA e Prove Salvezza` : ''}`);
  if (p.affaticamento.penalita) parti.push(`Affaticamento: ${p.affaticamento.nome} ${segno(p.affaticamento.penalita)} a tutte le Prove`);
  if (p.corruzione?.penalita) parti.push(`Corruzione: ${p.corruzione.nome} ${segno(p.corruzione.penalita)} a tutte le Prove`);
  if (p.stati.length) parti.push(`Stati: ${p.stati.map((s) => s.nome).join(', ')}`);
  if (!parti.length) return null;
  const soloTesto = p.stati.filter((s) => !s.effetto);
  return h('div', { class: 'riquadro attenzione promemoria' },
    h('p', {}, h('strong', {}, 'Condizioni di sessione. '), parti.join(' · '), '.'),
    h('p', { class: 'nota' }, 'I valori della scheda le includono già: ▼ in rosso i malus, ▲ in verde i bonus rispetto al valore da regole; tocca un valore per la scomposizione. La stampa resta a riposo.',
      soloTesto.length ? ` Senza effetto numerico, da applicare al tiro: ${soloTesto.map((s) => `${s.nome}: ${s.promemoria}`).join(' ')}` : null));
}

const FONTI = { regole: 'regole', equipaggiamento: 'equipaggiamento', oggetto: 'oggetto (condizione accesa)', ferite: 'Ferite (§5.14)', affaticamento: 'Affaticamento (§5.19)', stato: 'Stato (§5.18)' };

/**
 * Valore effettivo della modalità tavolo (regole + equipaggiamento + condizioni). Se differisce dal
 * valore da regole: rosso ▼ (malus) o verde ▲ (bonus); il segno resta leggibile senza colore.
 * Con più di una voce, un tocco o il passaggio del mouse mostra la scomposizione.
 */
function valoreEffettivo(nome, effettivo, daRegole, scomposizione = [], { pillola = false, dettaglio = null, disponibili = [], nonCumulati = [], provenienza = null, tira = null } = {}) {
  if (effettivo === null || effettivo === undefined) return '—';
  const diff = daRegole === null || daRegole === undefined ? 0 : effettivo - daRegole;
  const verso = diff < 0 ? 'malus' : diff > 0 ? 'bonus' : '';
  const figli = [numero(effettivo),
    verso ? h('span', { class: 'segno-verso', 'aria-hidden': 'true' }, diff < 0 ? '▼' : '▲') : null,
    verso ? h('span', { class: 'sr' }, ` (${segno(diff)} rispetto al valore da regole ${numero(daRegole)})`) : null];
  // pillola: il VA finale in evidenza, sempre toccabile (anche con la sola voce «da regole»)
  const classe = `val-eff${pillola ? ' pillola-va' : ''} ${verso}`.trim();
  if (scomposizione.length <= 1 && !pillola && !provenienza && !tira) return h('span', { class: classe }, figli);
  // con la provenienza del motore (src/provenienza.js) la lista sostituisce formula e tabella; i bonus
  // non cumulati sono già righe della lista
  return infoValore(figli, {
    titolo: `${nome}: ${numero(effettivo)}`,
    sottotitolo: `Valore da regole ${numero(daRegole)}`,
    provenienza,
    sezioni: [
      dettaglio ? { etichetta: 'Da regole', testo: dettaglio } : null,
      scomposizione.length > 1 && !provenienza ? { testo: formulaScomposizione(nome, scomposizione) } : null,
      // effetti situazionali con la condizione spenta (docs/effetti-oggetti.md)
      ...disponibili.map((e) => ({ etichetta: 'Disponibile', testo: `${segno(e.valore)} ${e.oggetto} — attiva la condizione (tab Abilità, «Condizioni degli oggetti»)${e.condizione ? `. ${e.condizione}` : ''}` })),
      ...(provenienza ? [] : nonCumulati).map((e) => ({ etichetta: 'Non si somma', testo: `${segno(e.valore)} ${e.oggetto}: un solo modificatore degli strumenti per Prova (Giocatore §1.4.1).` })),
    ].filter(Boolean),
    tabella: provenienza ? undefined : {
      titolo: 'Scomposizione', colonne: ['Voce', 'Valore', 'Fonte'],
      righe: scomposizione.map((x, i) => ({ Voce: x.etichetta, Valore: i ? segno(x.valore) : numero(x.valore), Fonte: FONTI[x.fonte] ?? x.fonte })),
    },
  }, { classe, tira });
}

/** S9: i bonus e i malus già compresi nel valore, in piccolo nella finestrella del tiro. */
function noteScomposizione(scomposizione = []) {
  return scomposizione.slice(1).filter((x) => x.valore).map((x) => `${x.valore > 0 ? '+' : '−'}${Math.abs(x.valore)} ${x.etichetta}`);
}

/** Come sopra per una riga di Abilità (comprese le spunte «a condizione» accese, che sono già nel VA). */
function noteDelValore(a) {
  return noteScomposizione(a.scomposizione);
}

/** Danno dell'arma con il tooltip della provenienza (motore: w.provenienzaDanno); senza, il testo del bonus. */
function dannoConProvenienza(a, testo) {
  if (!a.provenienzaDanno) return h('strong', { title: testoBonusCaratteristica(a.bonusCaratteristica) ?? null }, testo);
  return infoValore(h('strong', {}, testo), {
    titolo: `Danno (${a.nome}): ${testo}`,
    sottotitolo: 'Dado dell’arma e bonus fissi, per ogni colpo (§5.13)',
    provenienza: { ...a.provenienzaDanno, totale: testo },
    sezioni: [],
  }, { classe: 'valore-danno' });
}

/**
 * Valori d'uso specifico accanto alla pillola (docs/effetti-oggetti.md): «tracce 12 ▲», «lancio 8 ▼».
 * Il VA generale non cambia; il tooltip spiega base, modificatore, oggetto, condizione e paragrafo.
 */
/**
 * Bonus condizionali accanto al valore (docs/censimento-impianti.md): «+2 se con la vista» per gli effetti
 * situazionali di oggetti e Talenti su quell'Abilità, spenti o accesi; la casella accende o spegne la
 * condizione (sessione → condizioniOggetti / talentiAccesi), i chip del Processore passano da «Attiva»
 * (src/impianti.js). La frase del manuale nel tooltip.
 */
function condizionaliValore(ctx, nome, disponibili = []) {
  const s = ctx.tab.scheda;
  const accesiOgg = (s.oggettiAccesi ?? []).filter((e) => (e.tipo ?? 'va') === 'va' && e.abilita === nome);
  const talAccesi = new Set(s.talentiAccesi ?? []);
  const accesiTal = (s.effettiTalenti ?? []).filter((e) => (e.tipo ?? 'va') === 'va' && e.abilita === nome && e.ambito === 'situazionale' && talAccesi.has(e.chiave))
    .map((e) => ({ uid: e.chiave, oggetto: e.talento, valore: e.valore, condizione: e.condizione, se: e.se ?? null, talento: true }));
  const voci = [...disponibili.map((e) => ({ ...e, acceso: false })), ...accesiOgg.map((e) => ({ ...e, acceso: true })), ...accesiTal.map((e) => ({ ...e, acceso: true }))];
  if (!voci.length) return null;
  const commuta = (e) => (e.talento ? ctx.azioni.talento(e.uid) : e.beneficio === 'chip_processore' ? ctx.azioni.chip(e.uid) : ctx.azioni.condizioneOggetto(e.uid));
  return h('span', { class: 'condizionali-valore' }, voci.map((e) => {
    const testo = `${segno(e.valore)} ${e.se ? `se ${e.se}` : '(a condizione)'}`;
    const completo = `${e.oggetto}: ${testo}.${e.condizione ? ` ${e.condizione}` : ''}${e.acceso ? ' Accesa: già nel VA.' : ''}`;
    return h('label', { class: `condizionale-valore${e.acceso ? ' attivo' : ''}`, title: completo },
      h('input', { type: 'checkbox', checked: e.acceso, 'aria-label': completo, onchange: () => commuta(e) }), ' ', testo);
  }));
}

function valoriUso(nome, usi = []) {
  return usi.map((u) => {
    const verso = u.modificatore < 0 ? 'malus' : u.modificatore > 0 ? 'bonus' : '';
    return infoValore([h('span', { class: 'uso-etichetta' }, u.uso), ' ', numero(u.valore),
      verso ? h('span', { class: 'segno-verso', 'aria-hidden': 'true' }, u.modificatore < 0 ? '▼' : '▲') : null], {
      titolo: `${nome} per ${u.uso}: ${numero(u.valore)}`,
      sottotitolo: `VA ${numero(u.base)} ${segno(u.modificatore)}, solo per ${u.uso}: il VA di ${nome} non cambia`,
      sezioni: [
        ...u.oggetti.map((o) => ({ etichetta: `${o.oggetto} ${segno(o.valore)}${o.contato ? '' : ' (non si somma)'}`, testo: [o.condizione, o.fonte].filter(Boolean).join(' — ') || '—' })),
        u.assorbito ? { testo: 'Il bonus è già nel VA con la condizione accesa: un solo modificatore degli strumenti per Prova (Giocatore §1.4.1).' } : null,
      ].filter(Boolean),
    }, { classe: `valore-uso ${verso}`.trim() });
  });
}

const sezione = (titolo, ...contenuto) => h('section', { class: 'sezione-tab' }, h('h2', {}, titolo), ...contenuto);
const paragrafi = (testo) => String(testo ?? '').split('\n').filter((x) => x.trim()).map((p) => h('p', {}, p));

// ---------------------------------------------------------------------------
// Identità

function tabIdentita(ctx, d) {
  const vuoti = d.anagrafica.filter((x) => !x.valore).length;
  // Ordine (dall'alto): PV e PM (solo dove non stanno nella colonna di sinistra), anagrafica in una
  // riga espandibile, Caratteristiche e Prove Salvezza affiancate, poi il resto (Punti Eroe, Distintivi e Crediti
  // sono nella testata; Iniziativa, Movimento e Azioni nel Combattimento). Su telefono lo stesso ordine, in una colonna.
  const espansa = leggiImpostazioni().anagraficaEspansa === true;
  const riga = [d.nome, ...d.anagrafica.filter((x) => x.valore).map((x) => (x.campo === 'soprannome' ? `«${x.valore}»` : `${x.etichetta} ${x.valore}`))].join(' · ');
  return [
    promemoriaPenalita(ctx),
    h('div', { class: 'griglia-tavolo pv-pm-identita' }, riquadriPvPm(ctx, { ferite: true })),

    h('section', { class: `sezione-tab anagrafica-sezione${espansa ? ' espansa' : ''}` },
      h('div', { class: 'anagrafica-testa' },
        h('h2', {}, 'Anagrafica'),
        h('button', {
          type: 'button', class: 'btn btn-piccolo', 'aria-expanded': String(espansa), 'aria-controls': 'anagrafica-dettaglio',
          onclick: () => { salvaImpostazioni({ ...leggiImpostazioni(), anagraficaEspansa: !espansa }); ctx.azioni.ridisegna(); },
        }, espansa ? 'Riduci' : 'Espandi')),
      // lotto 132: se il livello preso supera quello che danno i PX lo si dice sempre, anche con l’anagrafica chiusa, senza cambiare niente (A.187)
      // con una concessione del Direttore il livello in più non è più «in più» (A.187)
      (() => { const f = ctx.livelloPx && ctx.livelloPx.oltre === 0 ? '' : fraseLivelloPx(confrontoLivelloPx(d.livello, d.puntiEsperienza, ctx.dati.px_partita)); return f ? h('p', { class: 'nota motivo livello-oltre-px', role: 'status' }, f) : null; })(),
      // A.187: con il server si sale solo con i PX assegnati; il giocatore legge perché il pulsante è spento, il Direttore ha le sue scelte
      (() => { const g = ctx.livelloPx?.permesso; return g && !g.ok && d.livello < ctx.dati.regole.avanzamento.livello_massimo ? h('p', { class: 'nota motivo livello-px-mancano', role: 'status' }, g.motivo) : null; })(),
      bloccoLivelloMaster(ctx, d.livello),
      espansa ? null : h('p', { class: 'anagrafica-riga', title: riga }, riga),
      espansa ? h('div', { id: 'anagrafica-dettaglio' },
      ctx.scelte.ritratto ? h('img', { class: 'ritratto-identita', src: ctx.scelte.ritratto, alt: `Ritratto di ${d.nome}` }) : null,
      // due colonne su desktop e tablet (le righe vanno giù per colonna), una sola su telefono
      h('dl', { class: 'anagrafica anagrafica-colonne', style: `--righe: ${Math.ceil((d.anagrafica.length + 5) / 2)}` },
        h('div', {}, h('dt', {}, 'Corporazione'), h('dd', {}, d.corporazione)),
        h('div', {}, h('dt', {}, 'Addestramento'), h('dd', {}, d.addestramento)),
        h('div', {}, h('dt', {}, 'Classi'), h('dd', {}, d.classi.map((c) => `${c.nome} ${c.grado}`).join(', '))),
        h('div', {}, h('dt', {}, 'Livello'), h('dd', {}, String(d.livello))),
        d.anagrafica.map((x) => h('div', {}, h('dt', {}, x.etichetta), h('dd', { class: x.valore ? null : 'vuoto' }, x.valore || '—'))),
        h('div', {}, h('dt', {}, h('label', { for: 'px' }, 'Punti esperienza')),
          ctx.pxSoloDirettore
            ? h('dd', { id: 'px', title: 'I punti esperienza li assegna il Direttore dal Tavolo: da qui non si cambiano' }, d.puntiEsperienza ?? '—')
            : h('dd', {}, h('input', {
            id: 'px', type: 'number', inputmode: 'numeric', step: 'any', class: 'input-px', value: d.puntiEsperienza ?? '',
            onchange: (e) => ctx.azioni.puntiEsperienza(e.target.value === '' || !Number.isFinite(Number(e.target.value)) ? null : Number(e.target.value)),
          })))),
      h('button', { type: 'button', class: 'btn', onclick: () => ctx.azioni.modificaCreazione(ctx.passi.background) },
        vuoti ? `Completa l’anagrafica (${vuoti} campi vuoti)` : 'Modifica anagrafica e Background')) : null),

    h('div', { class: 'griglia-due' },
      sezione('Caratteristiche',
        h('div', { class: 'tabella-scorre' }, h('table', { class: 'tabella compatta tabella-caratteristiche' },
          h('thead', {}, h('tr', {}, h('th', {}, ''), h('th', {}, 'Valore'), h('th', {}, 'Mod'), h('th', {}, 'Mod Salv.'), h('th', { class: 'col-temporaneo', title: 'Modificatore temporaneo dato dal master' }, 'Temp.'))),
          h('tbody', {}, d.caratteristiche.flatMap((c) => righeCaratteristica(ctx, c))))),
        usiCaratteristicheTalenti(ctx)),
      sezione('Prove Salvezza',
        h('table', { class: 'tabella compatta' },
          h('thead', {}, h('tr', {}, h('th', {}, ''), h('th', {}, 'Car.'), h('th', {}, 'Valore'))),
          h('tbody', {}, d.salvezze.map((x) => h('tr', {},
            h('th', { scope: 'row' }, x.nome), h('td', {}, x.caratteristica),
            h('td', { class: 'cella-va', title: x.limitato ? `Limitato a ${x.tetto} (§1.2.3)` : null },
              valoreEffettivo(x.nome, x.effettivo, x.totale, x.scomposizione, { pillola: true, provenienza: x.provenienza, tira: () => apriTiro(ctx, { genere: 'prova', nome: `Prova Salvezza: ${x.nome}`, va: x.effettivo ?? x.totale, abilita: false, note: noteScomposizione(x.scomposizione) }) }), x.limitato ? '*' : null,
              toccoMaster(ctx, { chiave: `salvezza:${x.id}`, etichetta: `Prova Salvezza: ${x.nome}`, attuale: x.totale, calcolato: ctx.tab.scheda.salvezze?.[x.id]?.calcolato ?? x.totale })))))),
        d.salvezze.some((x) => x.effettivo !== x.totale) ? h('p', { class: 'nota' }, 'Con le condizioni della sessione (Ferite, Affaticamento, Corruzione, Stati).') : null,
        usiSalvezze(ctx, d.salvezze))),

    // S4 (11/10/2026): Punti Eroe e Distintivi stanno nella testata, accanto al titolo di ogni tab

    // S6 (11/10/2026): Iniziativa, Movimento e Azioni stanno nella tab Combattimento

    sezione('Vantaggio dell’Addestramento', h('p', {}, h('strong', {}, `${d.vantaggio.nome}. `), d.vantaggio.testo)),
    sezione('Background', d.background ? h('div', { class: 'testo-lungo' }, paragrafi(d.background)) : h('p', { class: 'vuoto' }, 'Nessun Background scritto.')),

    sezione('Note di sessione',
      h('textarea', {
        class: 'note-sessione', rows: 5, value: ctx.sessione.note, 'aria-label': 'Note di sessione',
        placeholder: 'Appunti della sessione: restano con «Nuova sessione».',
        onfocus: () => ctx.azioni.inizioNote(),
        oninput: (e) => ctx.azioni.note(e.target.value),
      })),

    d.annotazioni.length ? sezione('Note della scheda', h('ul', {}, d.annotazioni.map((a) => h('li', {}, a)))) : null,

    // S9: «Ultimi tiri» del personaggio (src/ui/tiro.js), richiudibile; non c'è finché non si tira
    sezioneTiri(ctx),
    // «Modifiche del master» (12/10/2026): il registro, in sola lettura per i giocatori; in modalità master con «Annulla»
    sezioneRegistro(ctx, ctx.registroMaster ?? []),
    // N2: storico del personaggio (src/storico.js): le volte in cui si è proceduto nonostante un avviso
    (() => { const righe = allineaStorico(ctx.sessione.storico).slice().reverse(); return righe.length ? dettagliRicordati('storico-pg', { class: 'sezione-tab storico-pg' }, h('summary', {}, `Storico (${righe.length})`),
      h('ul', {}, righe.map((x) => h('li', {}, h('small', { class: 'nota' }, `${new Date(x.quando).toLocaleString('it-IT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })} · `), x.testo)))) : null; })(),

    sezione('Progressione',
      h('table', { class: 'tabella compatta' },
        h('thead', {}, h('tr', {}, h('th', {}, 'Livello'), h('th', {}, 'Scelte'))),
        h('tbody', {}, d.progressione.map((r) => h('tr', {},
          h('th', { scope: 'row' }, `${r.livello}°`),
          h('td', {}, r.righe.length ? h('ul', { class: 'righe-livello' }, r.righe.map((x) => h('li', {}, x))) : '—',
            // A.107: un livello passato si corregge; i livelli dopo si ricalcolano
            r.livello >= 2 && ctx.azioni.correggiLivello ? h('button', { type: 'button', class: 'btn btn-piccolo', title: 'Correggi le scelte di questo livello: i livelli successivi si ricalcolano in ordine (A.107)', onclick: () => ctx.azioni.correggiLivello(r.livello) }, 'Correggi') : null,
            // lotto 165: il Direttore sposta i Punti Abilità già spesi in questo livello
            pulsanteSpostaPunti(ctx, r.livello))))))),

    dettagliRicordati('controllo-creazione', { class: 'sezione-tab' },
      h('summary', {}, `Controllo della creazione (§2.17): ${d.checklist.filter((v) => v.ok || v.nonApplicabile).length} / ${d.checklist.length}`),
      h('ul', { class: 'checklist' }, d.checklist.map((v) => h('li', { class: v.nonApplicabile ? 'na' : v.ok ? 'ok' : 'ko' },
        h('span', { class: 'spunta', 'aria-hidden': 'true' }, v.nonApplicabile ? '–' : v.ok ? '✓' : '✗'),
        h('span', { class: 'sr' }, v.nonApplicabile ? 'Non applicabile: ' : v.ok ? 'Fatto: ' : 'Da completare: '),
        v.testo)))),
  ];
}

// ---------------------------------------------------------------------------
// Abilità

/**
 * «Calcolo» (S8, 11/10/2026): finestrella con il conto del VA di un'Abilità. Le colonne che stavano nella riga (Mod,
 * Base, Corp, Avanz, Equip), il limite della categoria, il valore da regole e le voci fino al VA mostrato (la
 * provenienza del motore: gli stessi numeri del tooltip). In più, ciò che stava nella colonna destra e serve alla
 * singola Prova: gli usi specifici e, con luce scarsa, «Richiede la vista» (A.116).
 */
function apriCalcolo(ctx, a) {
  const c = contoVa(a);
  const L = ctx.dati.regole.illuminazione;
  const s = ctx.sessione ?? {};
  const luceScarsa = !!L?.richiede_vista && L.livelli.some((x) => x.id === s.luce && !x.base);
  const vista = luceScarsa ? abilitaVista(s, ctx.dati).find((x) => x.nome === a.nome) : null;
  const contenuto = h('div', { class: 'calcolo-va' },
    h('table', { class: 'tabella compatta calcolo-colonne' },
      h('thead', {}, h('tr', {}, c.colonne.map((x) => h('th', { title: x.voce }, x.sigla)), h('th', { title: 'Equipaggiamento indossato (§7.11.1)' }, 'Equip'))),
      h('tbody', {}, h('tr', {}, c.colonne.map((x) => h('td', {}, x.testo)), h('td', {}, c.equip ? segno(c.equip) : '0')))),
    h('p', { class: 'nota' }, c.formula),
    c.limitato ? h('p', {}, h('span', { class: 'al-limite' }, '⚑ '), `Mod + Base + Corp + Avanz fa ${c.grezzo}: oltre il limite ${c.limiteVero ?? c.limite} della categoria (§8.3), conta ${c.limiteVero ?? c.limite}.`) : null,
    c.oltreLimite ? h('p', {}, h('span', { class: 'eccezione-limite' }, '✦ '), `${c.oltreLimite === 1 ? '1 punto forzato' : `${c.oltreLimite} punti forzati`} dal Direttore oltre il limite ${c.limite} (A.247): il VA sale davvero, il limite della categoria resta ${c.limite}.`) : null,
    // lotto 252: le correzioni del master, con il loro motivo, prima del valore da regole: così la somma torna
    c.correzioniMaster.length ? h('ul', { class: 'tooltip-provenienza correzioni-nel-calcolo' }, c.correzioniMaster.map((x) => h('li', {},
      h('span', {}, x.voce, x.nota ? h('small', { class: 'nota' }, ` · ${x.nota}`) : null), h('strong', {}, x.testo)))) : null,
    h('p', {}, 'Valore da regole: ', h('strong', {}, numero(c.daRegole)),
      c.correzioniMaster.length && c.calcolato !== null ? h('small', { class: 'nota' }, ` (da regole ${numero(c.calcolato)}, con la correzione del master ${numero(c.daRegole)})`) : null),
    a.provenienza ? [h('p', { class: 'tooltip-etichetta' }, 'Conto del VA'), listaProvenienza(a.provenienza, 'VA')]
      : c.condizioni.length ? h('ul', { class: 'tooltip-provenienza' }, c.condizioni.map((x) => h('li', {}, h('span', {}, x.voce), h('strong', {}, x.testo)))) : null,
    h('p', { class: 'calcolo-totale' }, 'VA: ', h('strong', { class: 'pillola-va' }, numero(c.effettivo))),
    (a.usiSpecifici ?? []).length ? h('div', {}, h('p', { class: 'tooltip-etichetta' }, 'Solo per un uso specifico (il VA non cambia)'),
      h('ul', {}, a.usiSpecifici.map((u) => h('li', {}, h('strong', {}, `${u.uso}: ${numero(u.valore)}`), ` (${segno(u.modificatore)}${u.oggetti?.length ? `, ${u.oggetti.map((o) => o.oggetto).join(', ')}` : ''})`)))) : null,
    (a.disponibili ?? []).length ? h('div', {}, h('p', { class: 'tooltip-etichetta' }, 'A condizione (spunta accanto al VA)'),
      h('ul', {}, a.disponibili.map((e) => h('li', {}, `${segno(e.valore)} ${e.oggetto}${e.se ? ` se ${e.se}` : ''}${e.condizione ? `. ${e.condizione}` : ''}`)))) : null,
    (a.nonCumulati ?? []).length && !a.provenienza ? h('ul', {}, a.nonCumulati.map((e) => h('li', { class: 'nota' }, `Non si somma: ${segno(e.valore)} ${e.oggetto} (un solo modificatore degli strumenti per Prova, Giocatore §1.4.1).`))) : null,
    // A.116: con luce scarsa, se questa Prova richiede la vista riceve la penalità di luce (lo corregge il Direttore)
    vista ? h('label', { class: 'casella-luce', title: vista.uso ? `Di solito sì: ${vista.uso}.` : 'Di solito no (conoscenze, ascolto).' },
      h('input', { type: 'checkbox', checked: vista.attiva, onchange: (e) => ctx.azioni.imposta('vistaAbilita', { ...(ctx.sessione.vistaAbilita ?? {}), [a.nome]: e.target.checked }) }),
      ' Questa Prova richiede la vista: riceve la penalità di luce (A.116)') : null);
  return informa({ titolo: `Calcolo: ${a.nome}`, contenuto, classe: 'finestrella-calcolo' });
}

/**
 * Lotto 192: a quale profilo delle Abilità sta questo personaggio. Una riga sola, in coda alla tab, accanto alla
 * legenda: serve perché un VA più basso di quello di un compagno di pari Grado non sembri un errore della scheda.
 * Chi è ancora al profilo di prima vede anche che l'adeguamento si fa al tavolo (§8.3.1).
 */
function rigaProfiloAbilita(ctx) {
  const p = ctx.tab.scheda?.profiloAbilita ?? null;
  if (!p) return null;
  const n = Object.entries(p.numero).map(([k, v]) => `${v} ${k}`).join(' / ');
  return h('p', { class: 'nota' }, p.chiave === 'nuovo'
    ? `Profilo delle Abilità: ${p.nome} (${n}), ${p.punti_base_totali} punti base — Giocatore 0.62 §2.3.`
    : `Profilo delle Abilità: ${p.nome} (${n}), ${p.punti_base_totali} punti base — quello con cui questo personaggio è salvato. Il profilo nuovo del Giocatore 0.62 è 4/7/9/4 con 127 punti base: l'adeguamento si fa al tavolo con il Direttore (§8.3.1).`);
}

function tabAbilita(ctx, d) {
  const meta = Math.ceil(d.categorie.length / 2);
  const eccesso = ctx.tab.scheda?.avvisoPunti ?? null;
  // S8 (11/10/2026): nella riga solo il nome e il VA grande, con accanto bonus e malus attivi e le spunte «a
  // condizione»; Mod, Base, Corp, Avanz ed Equip stanno nel «Calcolo» (finestrella con il conto del VA)
  const tabella = (categorie) => h('table', { class: 'tabella compatta abilita-tab abilita-sintesi' },
    // 20/10/2026: colonne fisse (con `table-layout: fixed` in css/style.css). Senza di queste la tabella non scendeva
    // sotto la propria larghezza minima, sforava la colonna e il pulsante «Calcolo» finiva fuori, sotto il riquadro
    // delle Condizioni attive. La colonna del «Calcolo» ha la larghezza del pulsante: così c'è sempre per intero.
    h('colgroup', {}, h('col', { class: 'col-abilita' }), h('col', { class: 'col-va' }), h('col', { class: 'col-calcolo' })),
    h('thead', {}, h('tr', {}, h('th', {}, 'Abilità'), h('th', {}, 'VA'), h('th', {}, h('span', { class: 'sr' }, 'Calcolo')))),
    categorie.map((cat) => h('tbody', {},
      h('tr', { class: 'categoria' }, h('th', { colspan: 3 }, cat.nome)),
      cat.abilita.map((a) => h('tr', { class: a.diClasse ? 'di-classe' : null },
        h('th', { scope: 'row' }, info('abilita', a.nome), h('span', { class: 'sigla' }, ` ${a.caratteristica}`),
          a.competenza ? h('span', { class: 'sigla', title: `Competenza ${a.competenza} (prima Classe, §2.3)` }, ` ${a.competenza}`) : null, a.diClasse ? ' •' : null,
          // §8.3: VA grezzo oltre il limite del VA personale (il segno resta solo se il VA è davvero tagliato)
          a.limite !== null && a.grezzo > a.limite + (a.oltreLimite ?? 0) ? h('span', { class: 'al-limite', title: `VA grezzo ${a.grezzo} oltre il limite ${a.limite} (§8.3): conta ${a.limite + (a.oltreLimite ?? 0)}` }, ' ⚑') : null,
          // A.247 (06/11/2026): il VA passa il limite perché il Direttore l'ha forzato. Il limite della categoria non è
          // cambiato: è un'eccezione di questo personaggio, e il segno lo dice senza aggiungere una riga
          a.oltreLimite ? h('span', { class: 'eccezione-limite', title: `Eccezione del Direttore (A.247): ${a.oltreLimite === 1 ? '1 punto forzato' : `${a.oltreLimite} punti forzati`} oltre il limite ${a.limite}${a.limiteCategoria ? ` (${a.limiteCategoria})` : ''} della categoria, che non cambia` }, ' ✦') : null,
          // punti liberi ricevuti in un evento con punti in eccesso (E&L del 03/10/2026)
          liberiInEccesso(eccesso, a.nome) ? h('span', { class: 'liberi-eccesso', title: `Punti liberi: ${liberiInEccesso(eccesso, a.nome)}. ${eccesso.testo}` }, ` ✱ liberi: ${liberiInEccesso(eccesso, a.nome)}`) : null),
        h('td', { class: 'cella-va' }, h('span', { class: 'va-con-usi' }, valoreEffettivo(a.nome, a.effettivo, a.totale, a.scomposizione, {
          pillola: true, dettaglio: a.provenienza ? null : `${segno(a.mod)} Mod + ${a.base} Base + ${a.corporazione} Corp + ${a.avanzamento} Avanz = ${a.grezzo}${a.grezzo !== a.totale ? `, limite ${a.totale}` : ''}`,
          disponibili: a.disponibili, nonCumulati: a.nonCumulati, provenienza: a.provenienza,
          // S9: il tocco sul VA tira la Prova (§1.6); la provenienza resta al mouse e nel «Calcolo»
          tira: () => apriTiro(ctx, { genere: 'prova', nome: a.nome, va: a.effettivo, note: noteDelValore(a) }),
        }),
        // bonus e malus attivi accanto al VA (le voci dopo il valore da regole)
        modificatoriAttivi(a).map((x) => h('span', { class: `modificatore-attivo ${x.verso}`, title: x.testo }, x.testo)),
        valoriUso(a.nome, a.usiSpecifici), condizionaliValore(ctx, a.nome, a.disponibili))),
        h('td', { class: 'cella-calcolo' }, toccoMaster(ctx, { chiave: `abilita:${a.nome}`, etichetta: `VA di ${a.nome}`, attuale: a.totale, calcolato: (ctx.tab.scheda.abilita ?? []).find((x) => x.nome === a.nome)?.calcolato ?? a.totale }),
          h('button', { type: 'button', class: 'btn btn-piccolo btn-calcolo', title: `Il conto del VA di ${a.nome}: Mod, Base, Corp, Avanz, Equip e condizioni`, onclick: () => apriCalcolo(ctx, a) }, 'Calcolo')))))));
  const tutte = condizioniAttiveAbilita(ctx.tab.scheda, ctx.dati);
  const condizioni = tutte.filter((c) => c.fonte !== 'uso');
  const usi = tutte.filter((c) => c.fonte === 'uso');
  const rigaCondizione = (c) => h('li', { class: `condizione ${c.fonte}` },
    h('span', { class: `val-eff ${c.verso}` }, h('span', { class: 'segno-verso', 'aria-hidden': 'true' }, c.verso === 'malus' ? '▼' : '▲'), ' '),
    h('strong', {}, `${c.nome}: `), h('span', { class: `effetto-condizione ${c.verso}` }, c.testo),
    c.uso ? h('span', { class: 'nota' }, ` (solo per ${c.uso}: vedi ${c.vedi})`) : null);
  const stati = statiAttiviVista(ctx.sessione, ctx.dati);
  // S7 (11/10/2026): a destra un solo riquadro «Condizioni attive», con gli Stati attivi (sola lettura), ciò che pesa
  // ora sui VA e i bonus di circostanza, che il giocatore continua a mettere qui. Luce, interruttori di oggetti e
  // Talenti e i gradi di Ferite, Affaticamento e Corruzione non stanno più in questa colonna: le spunte «a condizione»
  // sono accanto al VA, «Richiede la vista» (A.116) nel «Calcolo», il resto nel Combattimento e nella colonna sinistra.
  return [
    h('div', { class: 'abilita-layout' },
      h('div', { class: 'abilita-principale' },
        sezione('Abilità',
          // lotto 194: l'adeguamento aperto sta in testa, perché al tavolo è la cosa da fare adesso
          riquadroAdeguamento(ctx),
          eccesso ? avvisoPuntiEccesso(ctx, eccesso) : null,
          h('div', { class: 'abilita-affiancate' }, tabella(d.categorie.slice(0, meta)), tabella(d.categorie.slice(meta))),
          rigaProfiloAbilita(ctx),
          h('p', { class: 'nota' }, `• Abilità di Classe. S / P / G / N: competenza nella prima Classe (§2.3). ⚑: VA oltre il limite della categoria (§8.3). ✦: eccezione del Direttore, il VA passa il limite (A.247). ▼/▲: il VA mostrato comprende le condizioni della sessione. «Calcolo» apre il conto del VA.${eccesso ? ' ✱: punti liberi ricevuti in un evento con punti in eccesso.' : ''}`))),
      h('aside', { class: 'colonna-condizioni', 'aria-label': 'Condizioni attive' },
        h('section', { class: 'riquadro condizioni-attive' },
          h('h2', {}, 'Condizioni attive'),
          stati.length ? h('p', { class: 'stati-condizioni' }, h('strong', {}, 'Stati: '),
            stati.map((x) => h('span', { class: 'stato-attivo-pillola', title: x.promemoria ?? null }, x.nome, x.implicato ? h('small', {}, ' (da Svenuto)') : null))) : null,
          condizioni.length ? h('ul', {}, condizioni.map(rigaCondizione)) : stati.length || usi.length ? null : h('p', { class: 'nota' }, 'Nessuna. Ferite e Stati si segnano nel Combattimento e nella colonna di sinistra, il carico nell’Inventario.'),
          usi.length ? h('ul', { class: 'usi-specifici', 'aria-label': 'Solo per un uso specifico' }, usi.map(rigaCondizione)) : null,
          riquadroCircostanze(ctx)))),
    h('div', { class: 'colonne-larghe' },
    sezione('Talenti di Classe', d.talentiClasse.map((t) => h('div', { class: 'talento' },
      h('h3', {}, t.nome, h('span', { class: 'sigla' }, ` · ${t.classe} ${t.grado}${t.scelto ? `, a scelta${t.indirizzo ? ` · ${t.indirizzo}` : ''}` : ''}`)),
      paragrafi(t.frase)))),
    // 25/10 notte: il nome si tocca e apre la scheda intera del Talento, sotto, come nel riquadro «Da scegliere»
    d.talentiLiberi.length ? sezione('Talenti Liberi', d.talentiLiberi.map((t) => {
      const n = nomeCheSiApre(t.nome, schedaTalento(t.id, ctx.dati), { chiave: 'talento-libero:' + t.id });
      return h('div', { class: 'talento' },
        h('h3', {}, n.nome, t.parametro ? ` (${t.parametro})` : null, t.annotazione ? ` — ${t.annotazione}` : null,
          h('span', { class: 'sigla' }, ` · ${t.livello}° livello`), t.provvisorio ? h('span', { class: 'etichetta' }, 'provvisorio') : null),
        t.provvisorio ? h('p', { class: 'nota' }, 'Talento provvisorio: ricavato dal Manuale della Magia, prerequisiti da definire con il master.') : null,
        paragrafi(t.frase), t.tavolo ? notaTavolo(t.tavolo) : null, n.scheda);
    })) : null),
    d.specializzazioni.length ? sezione('Specializzazioni', h('ul', {}, d.specializzazioni.map((x) => {
      const n = nomeCheSiApre(x.nome, schedaTalento(x.id, ctx.dati), { chiave: 'specializzazione:' + x.id });
      return h('li', {}, n.nome, x.annotazione ? ` (${x.annotazione})` : null, ` — ${x.riga || `${x.abilita}; ${x.effetto}`} (${x.livello}° livello)`,
        // la voce non è più nell'elenco della Classe (Giocatore 0.54): resta, con i suoi effetti, e decide il Direttore,
        // eccezione o sostituzione gratuita (A.229 per il Potere, A.230 per le altre: la stessa procedura)
        x.tolta ? h('p', { class: 'nota motivo' }, `Non è più nell’elenco ${delNome(x.classe)} (Giocatore 0.54): resta con i suoi effetti finché il Direttore decide se tenerla come eccezione o sostituirla gratis (${x.regolaTolta}).`) : null,
        x.eccezione ? h('p', { class: 'nota' }, `Non è più nell’elenco ${delNome(x.classe)}: il Direttore la tiene come eccezione (${x.eccezione.regola ?? 'A.229'})${x.eccezione.motivo ? `: ${x.eccezione.motivo}` : ''}.`) : null,
        x.tavolo ? notaTavolo(x.tavolo) : null, n.scheda);
    }))) : null,
    // 27/10: i Talenti di prima del passaggio ai Talenti nuovi, letti dal registro del master; li vede ogni giocatore
    riquadroTalentiDiPrima(ctx),
    // lotto 194: le Abilità di prima dell'adeguamento, per chi è già stato adeguato (la nota resta anche dopo)
    riquadroNotaDiPrima(ctx),
    // Tecniche Interiori: nella tab Poteri, con «Attiva» (richiesta di Davide del 02/10)
    d.tecniche.length || d.tecnicheAmmesse ? h('p', { class: 'nota rimando-tecniche' }, `Tecniche Interiori (${d.tecniche.length} / ${d.tecnicheAmmesse}): vedi Poteri.`) : null,
  ];
}

// ---------------------------------------------------------------------------
/**
 * I quattro valori di salto nel riquadro del Movimento (§5.2.8). Una riga sola, e il conto dei Q di Movimento nel
 * suggerimento: «1 Q» vuol dire scavalcare un Q vuoto e atterrare nel successivo, quindi il Movimento speso è un Q
 * in più (chiarimento esplicito di Davide). Senza Atletica nella scheda non c’è riga: non si inventa una fascia.
 */
function rigaSalti(ctx, t) {
  const ab = (ctx.tab.scheda.abilita ?? []).find((a) => a.nome === 'Atletica');
  const va = ab?.totale ?? ab?.daRegole ?? null;
  const mov = { passo: t.movimento?.passo?.effettivo, corsa: t.movimento?.corsa?.effettivo, scatto: t.movimento?.scatto?.effettivo };
  const s = vistaSalti(va, ctx.dati.regole, mov);
  if (!s) return null;
  const titolo = [
    `Fascia ${s.fascia} sul VA personale di Atletica ${s.va} (§5.2.8): i modificatori alla Prova non cambiano la fascia.`,
    `In lungo «${s.lungoFermo}» sono i Q vuoti che si scavalcano, atterrando nel Q successivo: da fermo richiede ${s.qFermo} Q di Movimento, con rincorsa ${s.qRincorsa} (compresi i ${s.rincorsa.qMinimi} Q di rincorsa).`,
    s.rincorsa.serveCorsa ? null : 'La rincorsa non obbliga a scegliere l’andatura Corsa.',
    s.nota,
  ].filter(Boolean).join('\n');
  return h('p', { class: 'nota', title: titolo },
    h('strong', {}, 'Salti '), `(§5.2.8, fascia ${s.fascia}): `,
    `lungo ${s.lungoFermo}, con rincorsa ${s.lungoRincorsa} · alto ${s.altoFermo}, con rincorsa ${s.altoRincorsa}`,
    h('br'), h('small', { class: 'sigla' }, `Movimento richiesto: ${s.qFermo} Q da fermo, ${s.qRincorsa} Q con rincorsa`));
}
// Iniziativa, Movimento e Azioni effettivi (scheda.tavolo, src/condizioni.js → valoriTavolo): stesse
// pillole dei VA, con colore ▼/▲ rispetto ai valori da regole e la scomposizione nel tooltip.

/**
 * I Talenti che il personaggio aveva prima del passaggio ai Talenti nuovi, in sola lettura: livello per livello, con la
 * categoria nuova e se il posto è già stato riempito. Vengono dalla riga «Talenti prima del passaggio» del registro del
 * master (src/talenti-prima.js): serve a chi li deve riscegliere dalla scheda, anche dal tablet.
 */
function riquadroTalentiDiPrima(ctx) {
  const nota = talentiDiPrimaPerScheda(ctx.scelte?.correzioniMaster);
  if (!nota) return null;
  const scelti = new Set((ctx.tab.scheda.talentiLiberi ?? []).concat(ctx.tab.scheda.specializzazioni ?? []).map((t) => t.id));
  return h('details', { class: 'sezione-tab talenti-di-prima', open: true },
    h('summary', {}, 'Talenti di prima del passaggio'),
    nota.liberi
      ? h('ul', {}, nota.liberi.map((t) => h('li', {}, `${t.livello}° livello: ${testoTalentoDiPrima(t)}`,
        scelti.has(t.id) ? h('span', { class: 'etichetta' }, 'già ripreso') : null)))
      : h('p', {}, nota.testo),
    nota.classe.length ? h('p', { class: 'nota' }, `Talenti di Classe (restano): ${nota.classe.map((c) => `${c.livello}° livello: ${c.nome}`).join('; ')}.`) : null,
    h('p', { class: 'nota' }, 'Con i Talenti nuovi si riscelgono dal riquadro «Da scegliere»; il Direttore può aiutare a ritrovare i posti.'));
}

/** «Da applicare al tavolo: …» accanto a un Talento: ciò che il suo testo dice e l'app non calcola da sola. */
const notaTavolo = (testo) => h('p', { class: 'nota da-applicare' }, h('strong', {}, 'Da applicare al tavolo: '), testo);

function pillolaTavolo(titolo, parti, formato = numero, tira = null) {
  const peggio = parti.some((p) => p.v.effettivo === null || p.v.effettivo < p.v.daRegole);
  const meglio = !peggio && parti.some((p) => p.v.effettivo > p.v.daRegole);
  const verso = peggio ? 'malus' : meglio ? 'bonus' : '';
  const testo = parti.map((p) => (p.v.effettivo === null ? '—' : formato(p.v.effettivo))).join(' · ');
  const figli = [testo, verso ? h('span', { class: 'segno-verso', 'aria-hidden': 'true' }, peggio ? '▼' : '▲') : null,
    verso ? h('span', { class: 'sr' }, ' (diverso dal valore da regole)') : null];
  return infoValore(figli, {
    titolo: `${titolo}: ${parti.map((p) => `${p.nome ? `${p.nome} ` : ''}${p.v.effettivo === null ? '—' : formato(p.v.effettivo)}`).join(' · ')}`,
    sottotitolo: `Valore da regole ${parti.map((p) => formato(p.v.daRegole)).join(' · ')}`,
    // provenienza del motore (src/condizioni.js → valoriTavolo): una lista per valore, poi le note
    ...(parti.every((p) => p.v.provenienza) ? {
      provenienze: parti.map((p) => ({ etichetta: p.nome || titolo, provenienza: { ...p.v.provenienza, totale: p.v.provenienza.totale === null ? null : formato(p.v.provenienza.totale) } })),
      sezioni: parti.flatMap((p) => p.v.note.map((n) => ({ etichetta: p.nome || null, testo: n }))),
    } : {
      sezioni: parti.map((p) => ({
        etichetta: p.nome || null,
        testo: [p.v.effettivo === null ? 'non disponibile' : formulaScomposizione(p.nome || titolo, p.v.scomposizione), ...p.v.note].join('\n'),
      })),
    }),
    tabella: parti.length === 1 && !parti[0].v.provenienza ? {
      titolo: 'Scomposizione', colonne: ['Voce', 'Valore', 'Fonte'],
      righe: parti[0].v.scomposizione.map((x, i) => ({ Voce: x.etichetta, Valore: i ? segno(x.valore) : formato(x.valore), Fonte: FONTI[x.fonte] ?? x.fonte })),
    } : undefined,
  }, { classe: `val-eff pillola-va ${verso}`.trim(), tira });
}

function riquadriTavolo(ctx) {
  const t = ctx.tab.scheda.tavolo;
  if (!t) return [];
  const u = t.movimento.unita;
  return [
    h('section', { class: 'contatore-tavolo riquadro-valore' }, h('h3', {}, 'Iniziativa', toccoMaster(ctx, (() => { const sc = ctx.tab.scheda; const master = (sc.vociIniziativa ?? []).filter((v) => v.master).reduce((x, v) => x + v.valore, 0); return { chiave: 'iniziativa', etichetta: 'Iniziativa', attuale: sc.iniziativa, calcolato: sc.iniziativa - master }; })())),
      // S15: il tocco sull'Iniziativa tira il dado del combattimento (§2.14) e la somma al valore
      h('p', { class: 'valore-tavolo' }, pillolaTavolo('Iniziativa', [{ nome: '', v: t.iniziativa }], segno, () => apriTiro(ctx, { genere: 'iniziativa', nome: 'Iniziativa', va: t.iniziativa.effettivo ?? t.iniziativa.daRegole })), h('span', {}, ` + ${ctx.dati.regole.iniziativa.dado_in_combattimento}`)),
      h('p', { class: 'nota' }, 'Mod DES + Mod INT e Talenti (§2.14)')),
    h('section', { class: 'contatore-tavolo riquadro-valore' }, h('h3', {}, 'Movimento', toccoMaster(ctx, ['passo', 'corsa', 'scatto'].map((k) => { const mv = ctx.tab.scheda.movimento ?? {}; return { chiave: `movimento:${k}`, etichetta: `Movimento: ${k[0].toUpperCase()}${k.slice(1)} (Q)`, attuale: mv[k], calcolato: mv.correzioniMaster?.[k]?.calcolato ?? mv[k], limiti: { minimo: 0 } }; }))),
      h('p', { class: 'valore-tavolo' }, pillolaTavolo('Movimento', [{ nome: 'Passo', v: t.movimento.passo }, { nome: 'Corsa', v: t.movimento.corsa }, { nome: 'Scatto', v: t.movimento.scatto }]), h('span', {}, ` ${u}`)),
      h('p', { class: 'nota' }, 'Passo · Corsa · Scatto (§5.2)'),
      // Lotto 255 (§5.2.8, regola approvata il 24/11/2026): i quattro valori di salto **già ricavati dalla fascia**,
      // come Davide ha chiesto. La fascia si legge sul VA PERSONALE di Atletica, non su quello effettivo: i
      // modificatori alla Prova — la penalità di un’armatura, uno Stato, un bonus di circostanza — non cambiano la
      // fascia. Non è un calcolatore e non applica niente: quando serve una Prova lo decide il Direttore.
      rigaSalti(ctx, t)),
    h('section', { class: 'contatore-tavolo riquadro-valore' }, h('h3', {}, 'Azioni'),
      h('p', { class: 'valore-tavolo' }, pillolaTavolo('Azioni', [{ nome: 'Principali', v: t.azioni.principali }, { nome: 'di Movimento', v: t.azioni.movimento }])),
      h('p', { class: 'nota' }, 'Principali · di Movimento per Round (§5.1)')),
  ];
}

/** Sensi dati dagli oggetti (visione notturna…): un riquadro a parte, sotto i sei valori (13/10). */
function riquadroSensi(ctx) {
  const sensi = ctx.tab.scheda.sensi ?? [];
  if (!sensi.length) return null;
  return h('section', { class: 'contatore-tavolo riquadro-valore riquadro-sensi' }, h('h3', {}, 'Sensi'),
    sensi.map((s) => h('p', { class: 'valore-tavolo', title: [s.condizione, s.fonte].join(' — ') }, h('strong', {}, `${s.raggioQ} Q`), ` ${s.nome}`)),
    h('p', { class: 'nota' }, sensi.map((s) => s.fonte).join(' · ')));
}

// ---------------------------------------------------------------------------
// Combattimento

/** Cambia lo stato di una voce dell'equipaggiamento (Impugna, Riponi, Indossa…): stesso campo dell'Inventario. */
function cambiaStato(ctx, uid, stato) {
  const base = String(uid).split(':')[0];
  ctx.azioni.equipaggiamento((ctx.scelte.equipaggiamento ?? []).map((v) => (v.uid === base ? { ...v, stato } : v)));
}

/** Stato «a riposo» di un oggetto tolto di mano o di dosso: Addosso se il tipo lo prevede, altrimenti Nello zaino. */
const statoRiposto = (stati) => (stati.includes('pronta') ? 'pronta' : 'zaino');

/**
 * Armi impugnate e scudo imbracciato nei riquadri delle mani (docs/layout-sd.md, pezzo 3): un riquadro
 * «Due mani» per un'arma a due mani, altrimenti mano destra e mano sinistra. A.60 (E&L del 05/10/2026): la mano
 * si registra sulla voce (`mano`: destra o sinistra, «Cambia mano»); senza, vale l'ordine dell'Inventario. Lo
 * scudo occupa la sua mano; due armi in mano non attivano da sole «Combattere con due armi» (casella in
 * «Attacca!»). Oltre le due mani un riquadro a parte (l'avviso sta sopra). I moduli integrati e l'attacco dello
 * scudo stanno con il loro oggetto.
 * @returns {{ riquadri: Node[], slot: { due, destra, sinistra }, oltre: object[] }} i riquadri e chi sta in quale mano
 */
function riquadriMani(ctx, d) {
  const cat = catalogo(ctx.dati);
  const perUid = new Map((ctx.scelte.equipaggiamento ?? []).map((v) => [v.uid, risolvi(v, cat)]));
  const base = (uid) => String(uid).split(':')[0];
  const armi = d.armiCalcolate.filter((a) => !a.moduloDi && !a.daScudo);
  const figli = (uid) => d.armiCalcolate.filter((a) => (a.moduloDi || a.daScudo) && base(a.uid) === uid);
  const scudi = d.protezioniCalcolate.filter((p) => p.tipo === 'scudo' && perUid.get(base(p.uid))?.voce.stato === 'imbracciato');
  const riponi = (uid, nome) => {
    const r = perUid.get(base(uid));
    return r ? h('button', { type: 'button', class: 'btn btn-piccolo', onclick: () => cambiaStato(ctx, uid, statoRiposto(r.stati)), title: `Toglie ${nome} di mano (${NOMI_STATI[statoRiposto(r.stati)]}).` }, 'Riponi') : null;
  };
  const oggetti = [
    ...armi.map((a) => ({ uid: base(a.uid), nome: a.nome, arma: a, mani: a.mani === 2 ? 2 : 1, nodi: [schedaArma(ctx, a), ...figli(a.uid).map((x) => schedaArma(ctx, x))], riponi: riponi(a.uid, a.nome) })),
    ...scudi.map((p) => ({ uid: base(p.uid), nome: p.nome, scudo: p, mani: 1, nodi: [schedaScudoInMano(ctx, p), ...figli(base(p.uid)).map((x) => schedaArma(ctx, x))], riponi: riponi(p.uid, p.nome) })),
  ];
  // S16 (11/10/2026): i due riquadri ci sono sempre, anche a mani libere; con un'arma a due mani uno solo
  const { slot, oltre } = assegnaMani(oggetti, (o) => perUid.get(o.uid)?.voce.mano ?? null);
  // «Cambia mano»: registra la mano sulla voce (A.60); con due oggetti a una mano li scambia
  const registra = (assegnazioni) => ctx.azioni.equipaggiamento((ctx.scelte.equipaggiamento ?? []).map((v) => (assegnazioni[v.uid] ? { ...v, mano: assegnazioni[v.uid] } : v)));
  const cambia = (o, lato) => {
    const altro = lato === 'destra' ? slot.sinistra : slot.destra;
    const nuovo = lato === 'destra' ? 'sinistra' : 'destra';
    return h('button', { type: 'button', class: 'btn btn-piccolo', title: altro ? 'Scambia gli oggetti fra le due mani' : `Passa alla mano ${nuovo}`,
      onclick: () => registra({ [o.uid]: nuovo, ...(altro ? { [altro.uid]: lato } : {}) }) }, altro ? '⇄ Scambia mani' : `→ mano ${nuovo}`);
  };
  const riquadro = (titolo, o, lato = null) => h('section', { class: `riquadro-mano${titolo === 'Due mani' ? ' due-mani' : ''}${titolo === 'Oltre le due mani' ? ' oltre' : ''}`, 'aria-label': titolo },
    h('header', { class: 'testa-mano' }, h('h3', {}, titolo), lato && !(lato === 'sinistra' && slot.destra) ? cambia(o, lato) : null, o.riponi), ...o.nodi);
  const riquadri = [];
  if (slot.due) riquadri.push(riquadro('Due mani', slot.due));
  else {
    riquadri.push(slot.destra ? riquadro('Mano destra', slot.destra, 'destra') : h('section', { class: 'riquadro-mano libera', 'aria-label': 'Mano destra' }, h('header', { class: 'testa-mano' }, h('h3', {}, 'Mano destra')), h('p', { class: 'vuoto' }, 'Libera.')));
    riquadri.push(slot.sinistra ? riquadro('Mano sinistra', slot.sinistra, 'sinistra') : h('section', { class: 'riquadro-mano libera', 'aria-label': 'Mano sinistra' }, h('header', { class: 'testa-mano' }, h('h3', {}, 'Mano sinistra')), h('p', { class: 'vuoto' }, 'Libera.')));
  }
  for (const o of oltre) riquadri.push(riquadro('Oltre le due mani', o));
  return { riquadri, slot, oltre };
}

/** Scudo imbracciato nel riquadro della mano: AR e Parata ravvicinata / a distanza con la provenienza. */
function schedaScudoInMano(ctx, p) {
  return h('article', { class: 'arma-tab scudo-in-mano' },
    h('div', { class: 'arma-testa' }, h('h3', {}, p.nome, h('small', { class: 'sigla' }, ' · Scudo'))),
    h('div', { class: 'arma-valori' },
      h('p', {}, h('span', { class: 'sigla' }, 'AR '), h('strong', {}, testoAr(p.ar))),
      p.parata ? h('p', { class: 'valore-tavolo' }, h('span', {}, 'Parata '),
        valoreEffettivo(`Parata ravvicinata (${p.nome})`, p.parata.ravvicinataEffettiva ?? p.parata.ravvicinata, p.parata.daRegole, p.parata.scomposizioneRavvicinata, { pillola: true, provenienza: p.parata.provenienzaRavvicinata }),
        h('small', { class: 'sigla' }, ' ravv. · '),
        valoreEffettivo(`Parata a distanza (${p.nome})`, p.parata.distanzaEffettiva ?? p.parata.distanza, p.parata.daRegole, p.parata.scomposizioneDistanza, { provenienza: p.parata.provenienzaDistanza }),
        h('small', { class: 'sigla' }, ' dist.')) : null));
}

/**
 * Oggetti disponibili da impugnare o da indossare (non nel deposito comune): una riga ciascuno con lo
 * stato attuale e il pulsante che lo cambia. Lo stesso campo della riga dell'Inventario.
 */
function oggettiDisponibili(ctx, tipi, { verbo, statoAttivo, soloNonAttivi = false, filtro = () => true }) {
  const cat = catalogo(ctx.dati);
  const voci = (ctx.scelte.equipaggiamento ?? []).map((v) => risolvi(v, cat))
    .filter((r) => tipi.includes(r.tipo) && filtro(r) && !r.deposito && !r.fuoriCatalogo && !(soloNonAttivi && r.attivo));
  if (!voci.length) return null;
  return h('ul', { class: 'elenco-disponibili' }, voci.map((r) => {
    const attivo = statoAttivo(r);
    return h('li', { class: r.attivo ? 'attivo' : null },
      h('span', {}, h('strong', {}, r.nome), h('small', { class: 'sigla' }, ` · ${NOMI_STATI[r.voce.stato] ?? 'Con sé'}`)),
      r.attivo
        ? h('button', { type: 'button', class: 'btn btn-piccolo', onclick: () => cambiaStato(ctx, r.uid, statoRiposto(r.stati)) }, r.tipo === 'scudo' || r.tipo === 'arma_ravvicinata' || r.tipo === 'arma_distanza' ? 'Riponi' : 'Togli')
        : attivo ? h('button', { type: 'button', class: 'btn btn-piccolo primario', onclick: () => cambiaStato(ctx, r.uid, attivo) }, verbo(r)) : null);
  }));
}

/**
 * Riga di una Caratteristica nella tab Identità con il modificatore temporaneo (primo playtest, 05/10/2026;
 * src/temporanei.js): − / + nella colonna «Temporaneo», il valore modificato con la base accanto, e sotto la
 * durata (numero − / + e unità) con «Togli». Si ripercuote su ciò che deriva dalla Caratteristica (tooltip).
 */
function righeCaratteristica(ctx, c) {
  const R = ctx.dati.regole.caratteristiche_temporanee;
  const riga = h('tr', { class: c.temporaneo !== undefined ? 'con-temporaneo' : null },
    h('th', { scope: 'row' }, info('caratteristica', c.sigla, `${c.nome} (${c.sigla})`)),
    h('td', { class: 'forte' }, String(c.valore), c.temporaneo !== undefined ? h('small', { class: `nota val-eff ${c.temporaneo < 0 ? 'malus' : 'bonus'}` }, ` (base ${c.base}${c.valore === ctx.dati.caratteristiche.valore_massimo || c.valore === ctx.dati.caratteristiche.valore_minimo ? ', al limite della tabella' : ''})`) : null),
    h('td', {}, segno(c.mod)), h('td', {}, segno(c.modSalvezza)),
    R ? h('td', { class: 'col-temporaneo' }, controlloTemporaneo(ctx, c, R)) : null);
  // «Modifica master»: la Caratteristica corretta (permanente) con la sua riga, e ✎ per correggerla
  const sc = ctx.tab.scheda.caratteristiche?.[c.sigla] ?? {};
  const permanente = c.base ?? c.valore;
  riga.children[1]?.append(...[sc.correzioniMaster ? notaCorrezione({ calcolato: sc.calcolato, righe: sc.correzioniMaster }) : null,
    toccoMaster(ctx, { chiave: `car:${c.sigla}`, etichetta: c.nome, attuale: permanente, calcolato: sc.calcolato ?? permanente, limiti: { minimo: ctx.dati.caratteristiche.valore_minimo ?? 1, massimo: ctx.dati.caratteristiche.valore_massimo ?? Infinity } })].filter(Boolean));
  if (!R) return [riga];
  const x = normalizzaTemporanei(ctx.sessione.caratteristicheTemporanee, R).find((y) => y.sigla === c.sigla);
  if (!x) return [riga];
  const salva = (lista) => ctx.azioni.imposta('caratteristicheTemporanee', lista);
  const u = R.unita.find((y) => y.id === x.unita);
  return [riga, h('tr', { class: 'riga-durata-temporaneo' }, h('td', { colspan: 5 },
    h('div', { class: 'durata-temporaneo' },
      h('span', { class: 'nota' }, `${c.sigla} ${segno(x.valore)} per `),
      h('button', { type: 'button', class: 'btn-tavolo', spento: x.numero <= 1 && 'La durata minima è 1.', 'aria-label': `Durata di ${c.sigla}: togli 1`, onclick: () => salva(durataTemporaneo(ctx.sessione, c.sigla, { numero: x.numero - 1 }, R)) }, '−'),
      h('strong', {}, String(x.numero)),
      h('button', { type: 'button', class: 'btn-tavolo', 'aria-label': `Durata di ${c.sigla}: aggiungi 1`, onclick: () => salva(durataTemporaneo(ctx.sessione, c.sigla, { numero: x.numero + 1 }, R)) }, '+'),
      h('select', { 'aria-label': `Unità della durata di ${c.sigla}`, onchange: (e) => salva(durataTemporaneo(ctx.sessione, c.sigla, { unita: e.target.value }, R)) },
        R.unita.map((y) => h('option', { value: y.id, selected: y.id === x.unita }, y.nome))),
      h('small', { class: 'nota' }, u?.round ? ` dal Round ${x.dal} fino alla fine del Round ${x.al}` : ' · promemoria: si toglie a mano'),
      h('button', { type: 'button', class: 'btn btn-piccolo', onclick: () => salva(togliTemporaneo(ctx.sessione, c.sigla, R)) }, 'Togli'))))];
}

/** − / + del modificatore temporaneo di una Caratteristica; il tooltip dice che cosa ne deriva (dai dati). */
function controlloTemporaneo(ctx, c, R) {
  const salva = (lista) => ctx.azioni.imposta('caratteristicheTemporanee', lista);
  // il modificatore impostato (la Caratteristica modificata si ferma ai limiti della tabella dei modificatori)
  const v = normalizzaTemporanei(ctx.sessione.caratteristicheTemporanee, R).find((y) => y.sigla === c.sigla)?.valore ?? 0;
  const deriva = derivatiDi(c.sigla, ctx.dati);
  return h('div', { class: 'controllo-temporaneo', title: `Modificatore temporaneo di ${c.nome}: vale per ${deriva.join('; ') || 'nessun valore derivato'}.` },
    // lotto 246: i limiti dei dati non valgono contro il Direttore: si legge il minimo e si scende lo stesso
    h('button', { type: 'button', class: `btn-tavolo${v <= R.minimo ? ' con-avviso' : ''}`, title: v <= R.minimo ? `Sotto il minimo dei dati (${R.minimo}): decide il Direttore` : null, 'aria-label': `${c.sigla} temporaneo: togli 1`, onclick: () => salva(variaTemporaneo(ctx.sessione, c.sigla, -1, R)) }, '−'),
    h('span', { class: `valore-temporaneo${v ? (v < 0 ? ' malus' : ' bonus') : ''}` }, v ? segno(v) : '0'),
    h('button', { type: 'button', class: `btn-tavolo${v >= R.massimo ? ' con-avviso' : ''}`, title: v >= R.massimo ? `Oltre il massimo dei dati (${R.massimo}): decide il Direttore` : null, 'aria-label': `${c.sigla} temporaneo: aggiungi 1`, onclick: () => salva(variaTemporaneo(ctx.sessione, c.sigla, 1, R)) }, '+'));
}

/**
 * «Bonus di circostanza» (Giocatore §1.4; primo playtest, 05/10/2026): i modificatori dati dal master, in righe con
 * valore − / + (limiti in regole.json → circostanza), categorie a caselle (al primo valore diverso da 0 si spuntano
 * tutte; «Tutto» le spunta o le toglie tutte), nota e «Togli». Stesso stato in Combattimento, Poteri e Abilità
 * (sessione.circostanze); entrano nei valori effettivi e nelle utility con la provenienza (src/circostanze.js).
 */
function riquadroCircostanze(ctx) {
  const R = ctx.dati.regole.circostanza;
  if (!R) return null;
  const lista = normalizzaCircostanze(ctx.sessione.circostanze, R);
  const salva = (l) => ctx.azioni.imposta('circostanze', l);
  const casella = (x, id, nome, spuntata) => h('label', { class: `casella-circostanza${spuntata ? ' spuntata' : ''}` },
    h('input', { type: 'checkbox', checked: spuntata, onchange: () => salva(commutaCategoria(lista, x.id, id, R)) }), ` ${nome}`);
  const riga = (x) => h('div', { class: `riga-circostanza${x.valore ? '' : ' a-zero'}` },
    h('div', { class: 'valore-circostanza pulsanti-tavolo' },
      h('button', { type: 'button', class: `btn-tavolo${x.valore <= R.minimo ? ' con-avviso' : ''}`, title: x.valore <= R.minimo ? `Sotto il minimo dei dati (${R.minimo}): decide il Direttore` : null, 'aria-label': 'Circostanza: togli 1', onclick: () => salva(variaCircostanza(lista, x.id, -1, R)) }, '−1'),
      h('strong', { 'aria-live': 'polite' }, x.valore ? segno(x.valore) : '0'),
      h('button', { type: 'button', class: `btn-tavolo${x.valore >= R.massimo ? ' con-avviso' : ''}`, title: x.valore >= R.massimo ? `Oltre il massimo dei dati (${R.massimo}): decide il Direttore` : null, 'aria-label': 'Circostanza: aggiungi 1', onclick: () => salva(variaCircostanza(lista, x.id, 1, R)) }, '+1')),
    h('div', { class: 'categorie-circostanza', role: 'group', 'aria-label': 'A che cosa si applica' },
      casella(x, TUTTO, 'Tutto', tutteSpuntate(x, R)),
      R.categorie.map((c) => casella(x, c.id, c.nome, x.categorie.includes(c.id)))),
    h('div', { class: 'piede-circostanza' },
      h('input', { type: 'text', class: 'nota-circostanza', value: x.nota ?? '', maxlength: 120, placeholder: 'nota (facoltativa)', 'aria-label': 'Nota della circostanza',
        onchange: (e) => salva(notaCircostanza(lista, x.id, e.target.value.trim(), R)) }),
      h('button', { type: 'button', class: 'btn btn-piccolo', onclick: () => salva(togliCircostanza(lista, x.id, R)) }, 'Togli')),
    x.valore && !x.categorie.length ? h('small', { class: 'nota motivo' }, 'Nessuna categoria spuntata: non si applica a nulla.') : null);
  return h('section', { class: 'riquadro riquadro-circostanze', 'aria-label': 'Bonus di circostanza' },
    h('header', { class: 'testa-gradi' }, h('h3', {}, `Bonus di circostanza (${R.paragrafo})`),
      infoValore('?', { titolo: 'Bonus di circostanza', sottotitolo: R.paragrafo, sezioni: [{ testo: `Il modificatore che dà il master, da ${R.minimo} a +${R.massimo}. Si somma ai VA mostrati, a «Attacca!», «Lancia!», Prove Salvezza e Iniziativa delle categorie spuntate (Derivate: Prove Salvezza e Iniziativa); i valori da regole e la stampa non cambiano. Più righe si sommano.` }] }, { classe: 'info-gradi' }),
      h('button', { type: 'button', class: 'btn btn-piccolo', onclick: () => salva(aggiungiCircostanza(lista, R)) }, '+ Aggiungi')),
    // S11: quelli mandati dal master dal Tavolo, con «dal master»: sola lettura (li toglie il master)
    circostanzeMasterAttive(ctx.scelte?.circostanzeMaster).map((x) => h('div', { class: 'riga-circostanza dal-master' },
      h('strong', { class: `val-eff ${x.valore < 0 ? 'malus' : 'bonus'}` }, segno(x.valore)),
      h('span', { class: 'etichetta etichetta-master' }, 'dal master'),
      h('span', {}, ` ${x.nota || 'bonus di circostanza'} · ${tutteSpuntate(x, R) ? 'a tutto' : R.categorie.filter((c) => x.categorie.includes(c.id)).map((c) => c.nome).join(', ')}${x.scontro ? ' · solo per questo scontro' : ''}`),
      ctx.master ? h('button', { type: 'button', class: 'btn btn-piccolo', onclick: () => ctx.master.togliCircostanza(x.id) }, 'Togli') : null)),
    lista.length ? lista.map(riga) : h('p', { class: 'nota' }, 'Nessuno: «+ Aggiungi» per segnare un bonus o malus del master.'));
}

/**
 * «Usi» (27/10/2026, lotto 129, dal tavolo del 26/10): Talenti, Specializzazioni/Maestrie o il vantaggio
 * dell'Addestramento usabili solo un certo numero di volte per scontro, sessione o giorno (catalogo → campo
 * «usi»: src/usi-talenti.js). Un contatore a tocco, come le munizioni; per scontro si azzera da solo a un
 * nuovo scontro, per sessione o al giorno solo a mano con «↺». Niente se il personaggio non ne ha nessuno.
 */
/** Lotto 175: il momento di adesso per gli usi limitati (scontro, scena e capitolo del server, giorno del Calendario). */
function momentoUsi(ctx) {
  const c = ctx.calendario;
  return { scontro: ctx.roundScontro?.id ?? null, scena: ctx.momento?.scena ?? null, capitolo: ctx.momento?.capitolo ?? null, data: c?.attivo && c.oggi?.data ? c.oggi.data : null };
}

/**
 * Usi limitati (lotto 129; frequenze del lotto 175, Giocatore 0.54 §3.2, A.233): un tocco sul numero segna un uso, «↺» lo
 * rimette a mano. Un uso consumato dice quando torna sul suo stesso pulsante («↻ nuova scena», «↻ domani»; la frase intera
 * nel titolo), senza righe in più (regola dello spazio in alto). Hacker («per ciascun sistema») chiede il sistema.
 */
function riquadroUsiTalenti(ctx) {
  const momento = momentoUsi(ctx);
  const voci = statoUsiTalenti(ctx.tab.scheda, ctx.sessione, momento);
  if (!voci.length) return null;
  const F = ctx.dati.regole.frequenze ?? {};
  const nomeFreq = (v) => `${F[v.frequenza]?.nome ?? v.frequenza}${v.per ? ` per ciascun ${v.per}` : ''}`;
  const usaPer = async (v) => {
    const s = await chiediTesto({ titolo: `${v.nome}: su quale ${v.per}?`, etichetta: v.sistemi?.length ? `Già usato su: ${v.sistemi.join(', ')}` : `Il ${v.per} su cui lo usi`, conferma: 'Segna l’uso' });
    if (!s) return;
    // già usato su questo sistema: lo si dice, invece di non fare niente in silenzio
    if (v.sistemi?.some((x) => x.toLowerCase() === s.toLowerCase())) { informa({ titolo: `${v.nome}: già usato`, contenuto: h('p', {}, `Su «${s}» è già stato usato ${F[v.frequenza]?.nome ?? ''}: ${quandoTorna(v, F, momento)}.`) }); return; }
    ctx.azioni.usaUnaVoltaTalento(v, momento, { sistema: s });
  };
  return h('section', { class: 'riquadro riquadro-usi-talenti', 'aria-label': 'Usi limitati' },
    h('header', { class: 'testa-gradi' }, h('h3', {}, 'Usi'),
      infoValore('?', { titolo: 'Usi limitati', sezioni: [{ testo: 'Talenti, Specializzazioni, Maestrie, Talenti di Classe o il vantaggio dell’Addestramento usabili solo un certo numero di volte. Un tocco sul numero segna un uso; tornano disponibili da soli: per combattimento a un nuovo scontro, per scena e per capitolo quando il Direttore li comincia, al giorno e alla settimana con il Calendario, per sessione con «Nuova sessione». «↺» li rimette a mano.' }] }, { classe: 'info-gradi' })),
    h('ul', { class: 'elenco-usi-talenti' }, voci.map((v) => {
      const pieno = !v.per && v.usati >= v.quantita;
      const torna = quandoTorna(v, F, momento);
      return h('li', { class: `riga-uso-talento${pieno ? ' esaurito' : ''}` },
        h('span', { class: 'nome-uso', title: `${v.nome} · ${v.quantita === 1 ? 'una volta' : `${v.quantita} volte`} ${nomeFreq(v)}${torna ? ` · ${torna}` : ''}` }, v.nome),
        v.per
          ? h('button', { type: 'button', class: 'btn btn-piccolo', title: `Segna un uso su un ${v.per} (${nomeFreq(v)})${v.sistemi?.length ? `; già usato su: ${v.sistemi.join(', ')} (${torna})` : ''}`, onclick: () => usaPer(v) }, v.usati ? `${v.usati} ${v.per === 'sistema' ? (v.usati === 1 ? 'sistema' : 'sistemi') : v.per}` : 'Usa')
          // consumato: il pulsante stesso dice quando torna, in breve («↻ nuova scena»); la frase intera nel titolo
          // lotto 246: gli usi finiti si leggono e un uso in più si segna lo stesso (lo concede il master)
          : h('button', { type: 'button', class: `btn btn-piccolo${pieno ? ' uso-torna con-avviso' : ''}`, title: pieno ? `Già usato (${v.usati}/${v.quantita}): ${torna}. Un uso in più lo concede il master` : `Segna un uso (${nomeFreq(v)})`, onclick: () => ctx.azioni.usaUnaVoltaTalento(v, momento) }, pieno && F[v.frequenza]?.breve ? `↻ ${F[v.frequenza].breve}` : `${v.usati}/${v.quantita}`),
        v.usati > 0 ? h('button', { type: 'button', class: 'btn btn-piccolo', title: 'Rimetti a mano', 'aria-label': `Azzera gli usi di ${v.nome}`, onclick: () => ctx.azioni.azzeraUsoTalento(v.chiave) }, '↺') : null);
    })));
}

/**
 * Bonus e malus condizionali sulle Abilità, da applicare al tavolo (27/10/2026, lotto 129): le Specializzazioni/
 * Maestrie con una nota «Da applicare al tavolo» (non già calcolata, src/talenti.js → notaDaApplicare) elencano
 * sempre un'Abilità (il loro stesso campo «abilita»): questa è la terza colonna della riga, accanto a Bonus di
 * circostanza e Usi. Niente se nessuna ne ha una.
 */
function riquadroBonusAbilitaTavolo(ctx) {
  const voci = (ctx.tab.scheda.specializzazioni ?? []).filter((s) => s.tavolo);
  if (!voci.length) return null;
  return h('section', { class: 'riquadro riquadro-bonus-abilita', 'aria-label': 'Bonus e malus condizionali sulle Abilità' },
    h('header', { class: 'testa-gradi' }, h('h3', {}, 'Da applicare al tavolo')),
    h('ul', { class: 'elenco-bonus-abilita' }, voci.map((s) => h('li', {},
      h('strong', {}, s.nome), s.abilita?.length ? ` (${s.abilita.join(', ')})` : '', ': ', s.tavolo))));
}

/**
 * La riga a tre: Bonus di circostanza, Usi, bonus condizionali sulle Abilità (lotto 129, parte B): tre riquadri
 * affiancati sulla stessa riga, senza aggiungere altezza; sotto i 900 px la terza va a capo sotto le prime due
 * (CSS: .riga-circostanze-usi). Ogni riquadro manca del tutto (null) se non ha niente da dire.
 */
function rigaCircostanzeEUsi(ctx) {
  return h('div', { class: 'riga-circostanze-usi' }, riquadroCircostanze(ctx), riquadroUsiTalenti(ctx), riquadroBonusAbilitaTavolo(ctx));
}

/** Riga compatta di un riquadro della colonna destra: titolo, stato attuale e gradi cliccabili. */
function gradiCompatti(ctx, { titolo, campo, attuale, gradi, nota, avviso = null, titoloBreve = null, accanto = null }) {
  const g = gradi[attuale];
  return h('section', { class: 'riquadro riquadro-gradi', 'aria-label': titolo },
    h('header', { class: 'testa-gradi' }, h('h3', {}, titoloBreve ?? titolo), accanto,
      h('span', { class: `grado-attuale${g?.penalita ? ' con-penalita' : ''}` }, g ? `${g.nome}${g.penalita ? ` ${segno(g.penalita)}` : ''}` : '—'),
      nota ? infoValore('?', { titolo, sezioni: [{ testo: nota }] }, { classe: 'info-gradi' }) : null),
    h('div', { class: 'gradi-compatti', role: 'radiogroup', 'aria-label': titolo }, gradi.map((x, n) => h('button', {
      type: 'button', role: 'radio', 'aria-checked': String(attuale === n), title: [x.nome, x.penalita === null ? null : x.penalita ? segno(x.penalita) : '0', x.descrizione].filter(Boolean).join(' · '),
      class: `grado${attuale === n ? ' attivo' : ''}${n > 0 && attuale >= n ? ' raggiunto' : ''}`,
      onclick: () => ctx.azioni.imposta(campo, n),
    }, x.breve ?? x.nome))),
    // A.159: avviso del gradino attuale (oltre Grave), non un blocco: l'ultima parola è del master
    avviso ? h('p', { class: 'nota avviso-gradi', role: 'status' }, avviso) : null);
}

/**
 * Tab Combattimento (docs/layout-sd.md, pezzo 3; ritocchi dell'11/10/2026, S12–S16). In alto gli Stati e, sotto, i
 * bonus di circostanza. Al centro: Difese, Iniziativa, Movimento, Azioni, Prove Salvezza e i riquadri Mano destra e
 * Mano sinistra (uno solo con un'arma a due mani), con «Attacca!» e «Ricarica». A destra: Protezioni e Armi, con la
 * sintesi di ciò che è addosso o in mano, l'elenco di ciò che si possiede e i dettagli nel «?». Ferite, Affaticamento
 * e Corruzione stanno nella colonna di sinistra, sotto PV e PM. Integrità, Carico, caricatori di riserva, condizione
 * delle armi e applicazioni sanitarie si cambiano nell'Inventario.
 */
function tabCombattimento(ctx, d) {
  const s = ctx.sessione;
  const m = ctx.massimi;
  const idt = ctx.tab.tab.find((t) => t.id === 'identita')?.dati ?? null;
  const talenti = new Set((ctx.tab.scheda.talentiLiberi ?? []).map((t) => t.id));
  // Parata e Schivata Istintiva (§8.6.7): la «Parata/Schivata Libera» della proposta di Davide
  const istintive = (ctx.dati.talenti_liberi?.talenti ?? []).filter((t) => talenti.has(t.id)
    && (['parata-istintiva', 'schivata-istintiva'].includes(t.id) || (t.prerequisiti ?? []).some((p) => ['parata-istintiva', 'schivata-istintiva'].includes(p))));
  const mani = riquadriMani(ctx, d);
  const sanitari = consumabili(normalizzaEquipaggiamento(ctx.scelte.equipaggiamento), ctx.dati).filter((c) => c.gruppo === 'sanitario');
  return [
    // S12 (11/10/2026): gli Stati in alto; sotto, Bonus di circostanza, Usi e bonus condizionali sulle Abilità
    // affiancati sulla stessa riga (lotto 129, parte B)
    riquadroStati(ctx, d),
    rigaCircostanzeEUsi(ctx),
    promemoriaPenalita(ctx),
    // conducente di un veicolo: andatura e penalità come promemoria, senza cambiare i VA (Veicoli §2.1, §3.1)
    promemoriaConducente(ctx),
    d.avvisiEquipaggiamento.length ? h('div', { class: 'riquadro attenzione' },
      h('p', {}, h('strong', {}, 'Equipaggiamento da controllare (avvisi, non blocchi: decide il master):')),
      h('ul', {}, d.avvisiEquipaggiamento.map((a) => h('li', {}, a)))) : null,
    // interruttori di Talenti e oggetti da attivare: qui tutti (prima stavano anche nella colonna delle Abilità)
    condizioniTalenti(ctx),
    condizioniOggetti(ctx),
    h('div', { class: 'combattimento-layout' },
      h('div', { class: 'combattimento-principale' },
        // dove la colonna di sinistra non c'è (telefono con le tab in basso): PV, Ferite, Affaticamento e Corruzione qui
        h('div', { class: 'pv-pm-identita condizioni-senza-colonna' },
          contatoreTavolo(ctx, { titolo: 'Punti Vita', campo: 'pvAttuali', attuale: s.pvAttuali, massimo: m.pv, barra: true, classe: 'riquadro-pv', extra: pilloleAR(ctx) }),
          riquadroFerite(ctx), ...affaticamentoCorruzione(ctx, d)),
        // 13/10 (Marcello): i sei riquadri dei valori in una griglia ordinata, nell'ordine Difese, Prove Salvezza
        // (la più evidente), Iniziativa, Movimento, Azioni, Luce sul bersaglio; stessa altezza, due o tre per fila
        h('div', { class: 'griglia-valori' },
          d.difese ? h('section', { class: 'contatore-tavolo riquadro-valore' }, h('h3', {}, 'Difese', toccoMaster(ctx, { chiave: 'abilita:Difese', etichetta: 'VA di Difese', attuale: d.difese.totale, calcolato: (ctx.tab.scheda.abilita ?? []).find((x) => x.nome === 'Difese')?.calcolato ?? d.difese.totale })),
            h('p', { class: 'valore-tavolo' }, h('span', {}, 'VA '), valoreEffettivo('Difese', d.difese.effettivo, d.difese.totale, d.difese.scomposizione, { pillola: true, provenienza: d.difese.provenienza,
              // A.78: le Difese si tirano anche con VA 20 o più
              tira: () => apriTiro(ctx, { genere: 'prova', nome: 'Difese', va: d.difese.effettivo, tipo: 'difesa', note: noteScomposizione(d.difese.scomposizione) }) }),
              condizionaliValore(ctx, 'Difese', (ctx.tab.scheda.abilita ?? []).find((x) => x.nome === 'Difese')?.disponibili ?? [])),
            // §3.5.5, Disciplina Guardia: bonus a Difese contro gli attacchi ravvicinati (con Padronanza
            // della Disciplina anche a distanza); Controllo con Padronanza: resistere alle Manovre
            ...valoriDisciplina(ctx.tab.scheda, ctx.dati).map((t) => h('p', { class: 'nota' },
              `${t.testo}: `, t.contro === 'resistenza' ? h('strong', {}, segno(t.valore)) : h('strong', {}, `VA ${numero(d.difese.effettivo + t.valore)}`),
              t.contro === 'resistenza' ? ` (${t.nome})` : ` (${segno(t.valore)} ${t.nome})`)),
            istintive.length ? h('p', { class: 'proprieta-arma' }, istintive.map((t) => h('span', { class: 'etichetta', title: t.testo }, t.nome))) : null) : null,
          // la più evidente: più grande e con un colore di sfondo proprio (css/palette.css → --salvezze-sfondo)
          idt?.salvezze ? h('section', { class: 'contatore-tavolo riquadro-valore salvezze-tavolo riquadro-grande' }, h('h3', {}, 'Prove Salvezza'),
            h('p', { class: 'valore-tavolo pillole-salvezze' }, idt.salvezze.map((x) => h('span', { class: 'salvezza-pillola' }, h('small', { class: 'sigla' }, `${x.nome} `),
              valoreEffettivo(x.nome, x.effettivo, x.totale, x.scomposizione, { pillola: true, provenienza: x.provenienza, tira: () => apriTiro(ctx, { genere: 'prova', nome: `Prova Salvezza: ${x.nome}`, va: x.effettivo ?? x.totale, abilita: false, note: noteScomposizione(x.scomposizione) }) })))),
            usiSalvezze(ctx, idt.salvezze)) : null,
          ...riquadriTavolo(ctx),
          // la luce era in testa alla tab: ora è il sesto riquadro, con gli altri
          h('section', { class: 'contatore-tavolo riquadro-valore riquadro-luce-valore' }, h('h3', {}, 'Luce sul bersaglio (A.106)'),
            selettoreLuce(ctx, { compatto: true, senzaTitolo: true }))),
        riquadroSensi(ctx),

        // S16: al centro Mano destra e Mano sinistra con l'arma impugnata; con un'arma a due mani un riquadro solo
        h('section', { class: 'sezione-tab sezione-mani', 'aria-label': 'In mano' },
          h('div', { class: `riquadri-mani${mani.slot.due ? ' una' : ''}` }, mani.riquadri),
          senzArmiDisponibile(ctx.tab.scheda, ctx.dati) ? h('div', { class: 'armi-tab' }, schedaSenzArmi(ctx)) : null,
          schedaOnda(ctx),
          h('p', { class: 'nota' }, notaCaricatoriInMano([mani.slot.due, mani.slot.destra, mani.slot.sinistra, ...(mani.oltre ?? [])].filter(Boolean).map((o) => o.arma).filter(Boolean), ctx.massimi.ricarica))),

        // §7.10: sintonizzazione e riserve stanno nella tab Artefatti (docs/layout-sd.md, pezzo 4)
        ctx.tab.scheda.equipaggiamento?.sintonizzazione ? h('p', { class: 'nota' }, 'Artefatti: sintonizzazione, attivazioni e riserve di Chroma nella tab Artefatti; qui le armi e le protezioni Artefatto mostrano già i loro effetti nei valori.') : null,

        // Magia §27: Consumabili con attivazione in AzP (pergamene), con «Usa»; gli altri nella tab Artefatti
        consumabiliCombattimento(ctx),
        sanitari.length ? h('p', { class: 'nota' }, `Kit e dispositivi sanitari (${sanitari.map((c) => c.nome).join(', ')}): le applicazioni si contano nella tab Inventario (§7.19).`) : null),

      // S14: a destra, nell'ordine, Protezioni e Armi: la sintesi di ciò che è addosso o in mano, sotto l'elenco di ciò
      // che si può indossare o impugnare; i dettagli completi con «?» o passando il mouse
      h('aside', { class: 'colonna-stati colonna-equip', 'aria-label': 'Protezioni e Armi' },
        riquadroProtezioni(ctx, d),
        riquadroArmi(ctx, d, mani))),
    // 19/10: tabella di consultazione del recupero dei PV, richiudibile e chiusa (sola lettura)
    tabellaRecuperoPv(ctx),
  ];
}

/** Stati (§5.18) in alto nel Combattimento (S12): le caselle da spuntare, con intensità, durate e «?». */
function riquadroStati(ctx, d) {
  const s = ctx.sessione;
  return h('section', { class: 'riquadro riquadro-gradi stati-in-alto', 'aria-label': 'Stati attivi' },
          h('header', { class: 'testa-gradi' }, h('h3', {}, 'Stati (§5.18)'),
            h('span', { class: `grado-attuale${s.statiAttivi.length ? ' con-penalita' : ''}` }, s.statiAttivi.length ? `${s.statiAttivi.length} attiv${s.statiAttivi.length === 1 ? 'o' : 'i'}` : 'nessuno')),
          h('ul', { class: 'stati-compatti' }, d.stati.map((st) => {
            const attivo = s.statiAttivi.includes(st.id);
            // sintesi Svenuto (05/10/2026): cade A Terra; lo Stato implicato si vede, non si spunta a mano
            const implicato = !attivo && statiConImplicati(s.statiAttivi, ctx.dati).includes(st.id);
            // A.119: Ammalato con l'intensità (1–6), che sostituisce la penalità
            const int = attivo ? intensitaStato(st, s.intensitaStati) : null;
            // durata registrata nella plancia dello scontro (src/round-scontro.js)
            const durata = attivo ? ctx.roundScontro?.durate?.find((d) => d.stato === st.id) : null;
            // perdita di PV a ogni Round registrata nella plancia (§5.15, §5.18): valore e fonte
            const perdita = attivo ? ctx.roundScontro?.periodici?.find((p) => p.stato === st.id) : null;
            return h('li', {}, h('label', { class: `stato-compatto${attivo ? ' attivo' : ''}` },
              h('input', { type: 'checkbox', checked: attivo, onchange: () => ctx.azioni.commutaStato(st.id) }),
              h('span', {}, st.nome),
              implicato ? h('small', { class: 'nota' }, ' · da Svenuto') : null,
              int ? h('select', { class: 'intensita-stato', 'aria-label': `Intensità di ${st.nome}`, title: int.etichetta,
                onclick: (e) => e.preventDefault(), onchange: (e) => ctx.azioni.imposta('intensitaStati', { ...(s.intensitaStati ?? {}), [st.id]: Number(e.target.value) }) },
                st.intensita.valori.map((v, k) => h('option', { value: k + 1, selected: k + 1 === int.livello }, st.intensita.etichetta.replace('{n}', String(k + 1)).replace('{v}', `−${-v}`)))) : null,
              perdita ? h('small', { class: 'nota motivo', title: `${st.periodico?.paragrafo ?? '§5.18'}: la perdita la applica la plancia all’Iniziativa della fonte${perdita.fonte ? ` (${perdita.fonte})` : ' (alla fine del Round)'}, una volta per Round` }, ` · ${perdita.valore ?? perdita.formula} PV per Round`) : null,
              durata ? h('small', { class: 'nota', title: `fino alla fine del Round ${durata.al}, dallo scontro` }, ` · ${durata.rimasti} Round`) : null),
            // sintesi approvata da Davide (05/10/2026; Ammalato: A.119), con il promemoria breve
            infoValore('?', { titolo: st.nome, sottotitolo: st.durata, sezioni: st.sintesi?.length
              ? [{ testo: st.promemoria }, { etichetta: 'Sintesi approvata', testo: st.sintesi.join('\n') }, { testo: st.sintesi_fonte }]
              : [{ testo: `${st.promemoria}${st.riassunto ? ' (riassunto, non testo del manuale)' : ''}` }] }, { classe: 'info-gradi' }));
          })));
}

/**
 * Protezioni nella colonna destra del Combattimento (S14): la sintesi di quelle addosso («Nessuna» se non c'è niente),
 * con i dettagli completi (AR, categoria, Parata, penalità, FOR, proprietà) nel «?» di ciascuna; sotto, l'elenco di
 * quelle possedute con «Indossa» / «Togli» e i tempi (A.110).
 */
function riquadroProtezioni(ctx, d) {
  const P = ctx.dati.regole.protezioni_rapide;
  const attive = protezioniDelPg(ctx).filter((r) => r.attivo);
  const sintesi = sintesiProtezioni(attive, P?.voci ?? [{ tipo: 'armatura', nome: 'Armatura' }, { tipo: 'scudo', nome: 'Scudo' }, { tipo: 'elmetto', nome: 'Elmetto' }]);
  const base = (uid) => String(uid).split(':')[0];
  const calcolata = (r) => d.protezioniCalcolate.find((p) => base(p.uid) === r.uid) ?? d.protezioniCalcolate.find((p) => p.nome === r.nome) ?? null;
  const tempo = (r) => tempiProtezione(r, ctx.dati)?.testo ?? null;
  // i dettagli che stavano nella tabella delle Protezioni
  const dettagli = (r) => {
    const p = calcolata(r);
    if (!p) return infoValore('?', { titolo: r.nome, sezioni: [{ testo: tempo(r) ?? 'Rinforzo o protezione senza valori propri: i suoi effetti sono nei valori dell’armatura.' }] }, { classe: 'info-gradi' });
    const categoria = p.tipo === 'elmetto' ? 'Elmetto' : p.categoria !== p.categoriaBase && p.categoriaBase ? `${p.categoriaBase} → ${p.categoria}` : p.categoria ?? p.taglia ?? null;
    return infoValore('?', {
      titolo: `${p.nome}${p.rinforzo ? ` + ${p.rinforzo.nome}` : ''}`,
      sottotitolo: [categoria, tempo(r)].filter(Boolean).join(' · ') || null,
      provenienze: p.parata ? [
        { etichetta: 'Parata ravvicinata', provenienza: p.parata.provenienzaRavvicinata },
        { etichetta: 'Parata a distanza', provenienza: p.parata.provenienzaDistanza },
      ].filter((x) => x.provenienza) : [],
      sezioni: [
        p.tipo === 'elmetto' ? null : { etichetta: 'AR', testo: testoAr(p.ar) },
        p.parata ? { etichetta: 'Parata', testo: `${numero(p.parata.ravvicinataEffettiva ?? p.parata.ravvicinata)} ravvicinata · ${numero(p.parata.distanzaEffettiva ?? p.parata.distanza)} a distanza (Difese ${p.parata.difese}, modificatori dello Scudo ${segno(p.parata.modificatori.ravvicinata)} / ${segno(p.parata.modificatori.distanza)}, §7.4.11)` } : null,
        { etichetta: 'Penalità', testo: testoPenalitaTab({ ...p.penalita, movimento_q: (p.penalita?.movimento_q ?? 0) + (p.mov ?? 0) || undefined }) },
        p.forRichiesta ? { etichetta: 'FOR richiesta', testo: `${p.forRichiesta}${p.forMancante ? ` (−${p.forMancante} VA${p.tipo === 'scudo' ? ' a Parate e attacchi con lo Scudo' : ''})` : ''}` } : null,
        ...p.alternative.map((a) => ({ etichetta: a.condizione, testo: [a.ar ? `AR ${testoAr(a.ar)}` : null, a.parata ? `Parata ${numero(a.parata.ravvicinata)} ravv. · ${numero(a.parata.distanza)} dist.` : null,
          a.forRichiesta ? `FOR ${a.forRichiesta}` : null, a.penalita ? `penalità: ${testoPenalitaTab(a.penalita)}` : null].filter(Boolean).join(' · ') })),
        p.proprieta.length ? { etichetta: 'Proprietà', testo: p.proprieta.map((x) => `${x.nome}${x.testo ? `: ${x.testo}` : ''}`).join('\n') } : null,
        p.modifiche?.length ? { etichetta: p.tipo === 'armatura' ? 'Elmetto standard con' : 'Modifiche', testo: p.modifiche.join(', ') } : null,
        p.effetti?.some((e) => e.proprieta) ? { etichetta: 'Effetti', testo: p.effetti.filter((e) => e.proprieta).map((e) => testoEffettoOggetto(e)).join(' · ') } : null,
        p.promemoria?.length ? { etichetta: 'Promemoria', testo: p.promemoria.join(', ') } : null,
      ].filter(Boolean),
    }, { classe: 'info-gradi' });
  };
  const voce = (r) => {
    const p = calcolata(r);
    return h('span', { class: 'voce-sintesi' }, h('strong', {}, r.nome), p?.ar && p.tipo !== 'elmetto' ? ` · AR ${testoAr(p.ar)}` : '', dettagli(r));
  };
  return h('section', { class: 'riquadro riquadro-equip riquadro-protezioni', 'aria-label': 'Protezioni' },
    h('header', { class: 'testa-gradi' }, h('h3', {}, 'Protezioni'),
      infoValore('?', { titolo: 'Protezioni', sezioni: [{ testo: 'Agilità vale per Schivata e Prove fisiche di Atletica e Furtività ostacolate (già nel VA di quelle Abilità); non per la Parata. La penalità MOV si sottrae una volta al budget di movimento (§7.11.1). La Parata con lo Scudo è già calcolata: Difese con l’equipaggiamento, modificatori propri dello Scudo (§7.4.11) e FOR insufficiente (§7.1.6). L’AR dello Scudo vale anche senza Parata, purché sia imbracciato; due scudi non si sommano (§7.4).' }] }, { classe: 'info-gradi' })),
    sintesi.nessuna ? h('p', { class: 'vuoto sintesi-vuota' }, 'Nessuna')
      : h('ul', { class: 'sintesi-equip' }, sintesi.righe.map((x) => h('li', {}, h('span', { class: 'sigla' }, `${x.titolo} `),
        x.oggetti.length ? x.oggetti.map(voce) : h('span', { class: 'nota' }, '—'),
        x.rinforzi.length ? [h('span', { class: 'sigla' }, ' rinforzi '), x.rinforzi.map(voce)] : null))),
    ctx.roundScontro && P?.round ? h('p', { class: 'nota' }, P.round) : null,
    resistenze(ctx),
    h('h4', { class: 'sotto-equip' }, 'Possedute'),
    protezioniDisponibili(ctx) ?? h('p', { class: 'vuoto' }, 'Nessuna protezione con sé.'));
}

/**
 * Armi nella colonna destra del Combattimento (S14): la sintesi di quelle in mano (destra, sinistra o due mani), con i
 * dettagli nel «?»; sotto, l'elenco di quelle possedute da impugnare.
 */
function riquadroArmi(ctx, d, mani) {
  const righe = sintesiMani(mani.slot, mani.oltre);
  const oggetto = (r) => (r.mano === 'oltre' ? mani.oltre.find((o) => o.nome === r.nome) : mani.slot[r.mano]);
  const dettagli = (o) => {
    const a = o.arma;
    if (!a) {
      const p = o.scudo;
      return infoValore('?', { titolo: p.nome, sottotitolo: 'Scudo imbracciato', sezioni: [{ etichetta: 'AR', testo: testoAr(p.ar) },
        p.parata ? { etichetta: 'Parata', testo: `${numero(p.parata.ravvicinataEffettiva ?? p.parata.ravvicinata)} ravvicinata · ${numero(p.parata.distanzaEffettiva ?? p.parata.distanza)} a distanza` } : null].filter(Boolean) }, { classe: 'info-gradi' });
    }
    return infoValore('?', {
      titolo: a.nome, sottotitolo: [a.abilita, a.mani === 2 ? 'a due mani' : 'a una mano'].filter(Boolean).join(' · '),
      provenienza: a.provenienza ?? null,
      sezioni: [
        { etichetta: 'Danno', testo: a.dannoDaMunizione ? 'dalla munizione caricata' : testoDanno(a.danno) },
        a.portataQ ? { etichetta: 'Portata', testo: `${a.portataQ} Q` } : null,
        a.gittataQ ? { etichetta: 'Gittata', testo: `${a.gittataQ} Q${a.gittataFormula ? ` (${a.gittataFormula})` : ''}` } : null,
        a.modalita?.length ? { etichetta: 'Modalità', testo: a.modalita.join(', ') } : null,
        a.manovre?.length ? { etichetta: 'Manovre', testo: a.manovre.join(', ') } : null,
        a.proprieta?.length ? { etichetta: 'Proprietà', testo: a.proprieta.map((x) => `${x.nome}${x.testo ? `: ${x.testo}` : ''}`).join('\n') } : null,
        a.accessori?.length ? { etichetta: 'Accessori', testo: a.accessori.map((x) => x.nome).join(', ') } : null,
        a.condizioneArma && a.condizioneArma.id !== 'integra' ? { etichetta: 'Condizione', testo: `${a.condizioneArma.nome}: ${a.condizioneArma.testo}` } : null,
        // lotto 206: quando non tutti i valori di questa voce vengono dall'edizione corrente del manuale, si dice
        // quali e da dove; quando è tutta corrente la riga non c'è (il segno si spegne da sé, come il ⚑ del 204)
        // lotto 252 (collaudo del 25/11): che cosa alimenta l'arma, con le cariche di adesso lette dai contenitori
        // del personaggio. Per ogni altra arma la riga non c'è.
        a.rigaFonte ? { etichetta: 'Fonte', testo: testoFonteArma(ctx, a) } : null,
        a.rigaEdizione ? { etichetta: '⚑ Edizione', testo: a.rigaEdizione } : null,
      ].filter(Boolean),
    }, { classe: 'info-gradi' });
  };
  const riga = (r) => {
    const o = r.nome ? oggetto(r) : null;
    const a = o?.arma ?? null;
    return h('li', { class: r.oltre ? 'oltre' : null }, h('span', { class: 'sigla' }, `${r.titolo} `),
      o ? h('span', { class: 'voce-sintesi' }, h('strong', {}, r.nome),
        a && a.va !== null ? ` · VA ${numero(a.vaEffettivo ?? a.va)}` : '', a && !a.dannoDaMunizione ? ` · ${testoDanno(a.danno)}` : '',
        o.scudo ? ` · AR ${testoAr(o.scudo.ar)}` : '', dettagli(o),
        // A.166: la forma manifestata (CyberArma), da cui dipendono famiglia, Specializzazione e Manovre
        a ? manifestazioneUi(ctx, a) : null,
        // A.158: armi che si attivano per un tot di Round (CyberArma), con il costo della propria Classe
        a ? attivazioneArmaUi(ctx, a) : null)
        : h('span', { class: 'nota' }, 'libera'));
  };
  return h('section', { class: 'riquadro riquadro-equip riquadro-armi', 'aria-label': 'Armi' },
    h('header', { class: 'testa-gradi' }, h('h3', {}, 'Armi')),
    h('ul', { class: 'sintesi-equip' }, righe.map(riga)),
    h('h4', { class: 'sotto-equip' }, 'Possedute'),
    oggettiDisponibili(ctx, ['arma_ravvicinata', 'arma_distanza'], { verbo: () => 'Impugna', statoAttivo: (r) => (r.stati.includes('impugnata') ? 'impugnata' : null), soloNonAttivi: true })
      ?? h('p', { class: 'vuoto' }, 'Nessun’altra arma con sé.'),
    // scudi da imbracciare: stanno fra le Protezioni, qui sopra
    // Artefatti che potenziano i pugni (Guanti da Combattimento Mistico, Armamenti §7.24): si indossano da qui
    oggettiDisponibili(ctx, ['artefatto'], { verbo: () => 'Indossa', statoAttivo: (r) => (r.stati.includes('indossata') ? 'indossata' : null), soloNonAttivi: true,
      filtro: (r) => !!r.def?.profilo_pugni }));
}

/**
 * A.166 (16/10/2026): la manifestazione di un'arma che ne ha (CyberArma). L'Abilità resta Armi da mischia;
 * la forma decide famiglia, Specializzazione pertinente e Manovre. Il Custode la sceglie da qui; per il
 * Tecnomante e gli altri è la forma del progetto e si cambia solo in «Modifica master» (modifica del
 * manufatto).
 */
function manifestazioneUi(ctx, a) {
  if (!a.manifestazione || !(a.manifestazioni ?? []).length) return null;
  const puo = a.manifestazioneLibera || !!ctx.master;
  const cambia = (id) => ctx.azioni.equipaggiamento((ctx.scelte.equipaggiamento ?? []).map((v) => (v.uid === a.uid ? { ...v, manifestazione: id } : v)));
  const titolo = `Forma manifestata: ${testoManifestazione(a.manifestazione)}${a.manifestazione.nota ? `. ${a.manifestazione.nota}` : ''}`;
  return h('span', { class: 'manifestazione' },
    h('small', { class: 'nota' }, ' · '),
    puo
      ? h('select', { class: 'scelta-manifestazione', 'aria-label': `Forma manifestata di ${a.nome}`, title: titolo, onchange: (e) => cambia(e.target.value) },
        a.manifestazioni.map((m) => h('option', { value: m.id, selected: m.id === a.manifestazione.id }, m.nome)))
      // lotto 254 (rif. 05): il motivo lo dice il motore (`motivoFormaFissa`), perché cambia con le proprietà da Custode
      : h('span', { class: 'etichetta etichetta-manifestazione', title: `${titolo} · ${a.manifestazioneMotivo ?? 'La forma segue il progetto: si cambia modificando il manufatto (Modifica master).'}` }, a.manifestazione.nome),
    h('small', { class: 'nota' }, ` ${a.manifestazione.famiglia}`),
    a.manifestazione.nota ? infoValore('?', { titolo: 'Manifestazione (A.166)', sezioni: [{ testo: a.manifestazione.nota }] }, { classe: 'info-gradi' }) : null);
}

/**
 * Lotto 235 — cambio del cristallo focalizzatore di una CyberArma (Armamenti §7.25, §7.25.3).
 *
 * Solo in «Modifica master»: montare un frammento è una modifica del manufatto, come la forma e l'alimentazione.
 *
 * **Aggiorna lo stesso esemplare e non ne crea un secondo.** La distinzione è quella del lotto 185 e della A.295: il
 * `rif` è il **profilo** (il modello del catalogo: danno base, proprietà, colore), mentre uid, nome, i PI in
 * `sessione.integrita` e lo `storico` sono il **record**, cioè l’arma che il personaggio ha in mano. Qui cambia il
 * profilo; il record resta intero e si allunga di una riga. Il motore e `cambiaCristallo` (src/cyberarma.js): se il
 * colore non è fra i cinque del manuale si ferma e lo dice, invece di scegliere.
 */
function cristalloUi(ctx, a) {
  if (!ctx.master || typeof a.rif !== 'string' || !a.rif.startsWith('armi:cyberarma')) return null;
  const cristalli = cristalliCyberArma(ctx.dati);
  if (!cristalli.length) return null;
  const voce = (ctx.scelte.equipaggiamento ?? []).find((v) => v.uid === a.uid);
  if (!voce) return null;
  const ora = coloreCristallo(voce, ctx.dati);
  const u = (ctx.ui.cristallo ??= {});
  const scelto = u[a.uid] ?? '';
  const cambia = async () => {
    const c = cristalli.find((x) => x.id === scelto);
    if (!c) return;
    const esito = cambiaCristallo(voce, c.id, ctx.dati, { quando: new Date().toISOString(), da: 'Modifica master', motivo: null });
    if (esito.errore) { await informa({ titolo: 'Cristallo focalizzatore', testo: esito.errore }); return; }
    const ok = await chiedi({
      titolo: `Cambia il cristallo di ${a.nome}`,
      testo: `Il cristallo passa ${ora ? `da ${ora} ` : ''}a ${c.nome}. È lo stesso esemplare: restano il nome, l’Integrità e lo storico, e non nasce una seconda arma. ${c.dannoBase ? `Danno letto dal manuale: ${c.dannoBase}. ` : ''}${c.effettoSulBersaglio ? `Porta ${c.effettoSulBersaglio.proprieta}, che l’app scrive e non applica. ` : ''}${c.corruzione ? 'Porta Corruzione: il valore è del singolo frammento e lo scrivi tu. ' : ''}La riga resta nello storico dell’esemplare.`,
      si: `Monta il cristallo ${c.nome}`, no: 'Lascia',
    });
    if (!ok) return;
    ctx.azioni.equipaggiamento((ctx.scelte.equipaggiamento ?? []).map((v) => (v.uid === a.uid ? esito.voce : v)));
  };
  return h('p', { class: 'nota cristallo-master' },
    h('strong', {}, 'Cristallo focalizzatore: '), ora ?? 'nessuno dichiarato', ' · ',
    h('select', { class: 'scelta-cristallo', 'aria-label': `Cristallo focalizzatore di ${a.nome}`, onchange: (e) => { u[a.uid] = e.target.value; ctx.azioni.ridisegna(); } },
      h('option', { value: '', selected: !scelto }, 'Scegli il cristallo…'),
      cristalli.map((c) => h('option', { value: c.id, selected: c.id === scelto }, c.nome))),
    ' ',
    h('button', { type: 'button', class: 'btn btn-piccolo', spento: !scelto && 'Prima scegli un cristallo.', title: 'Cambia il cristallo di questo esemplare', onclick: cambia }, 'Cambia cristallo'),
    h('br'), h('small', { class: 'sigla' }, 'Aggiorna questo esemplare: nome, Integrità e storico restano, e non nasce una seconda arma (§7.25.3).'));
}
/**
 * Lotto 254 (rif. 05 del collaudo di Davide del 25/11/2026; A.309 del 24/11) — **l'alimentazione è un'opzione di
 * questo esemplare**, non una voce da comprare.
 *
 * Davide: «trattare CyberArma come famiglia e Batteria Verde/NeC come opzioni dello stesso esemplare, conservando la
 * compatibilità con le vecchie schede». E la A.309: «Nessuna voce aggiuntiva per originale, CM, NeC o SIN». Quindi nel
 * catalogo si offrono i cinque colori, e la conversione si fa **qui**, sull'arma che il personaggio ha già.
 *
 * Tre cose che questo pannello rispetta:
 * 1. **dice che cosa si perde prima di essere scelto** (A.309: la conversione toglie i PM personali e le proprietà da
 *    Custode, e una SIN non le ripristina) e **non lo impedisce**: conferma e si procede;
 * 2. **non crea un secondo esemplare e non tocca il record**: uid, nome, Integrità e storico restano, e lo storico si
 *    allunga di una riga (`applicaAlimentazioneEsemplare`, la distinzione del lotto 185 e della A.295);
 * 3. **cambia un numero che resta nel file**, quindi la voce arriva nel diario del Direttore (regola ferrea del 249).
 *
 * La capacità della riserva si legge dai dati e **la A.314 non si risolve qui**: la riga dice il numero che i dati
 * hanno e che aspetta la risposta.
 */
function alimentazioneUi(ctx, a) {
  if (!ctx.master || !eCyberArma({ rif: a.rif })) return null;
  const voce = (ctx.scelte.equipaggiamento ?? []).find((v) => v.uid === a.uid);
  if (!voce) return null;
  const opzioni = opzioniEsemplare(voce, ctx.dati);
  if (opzioni.length < 2) return null;
  const ora = opzioni.find((o) => o.attiva) ?? null;
  const u = (ctx.ui.alimentazione ??= {});
  const scelto = u[a.uid] ?? '';
  const cambia = async () => {
    const o = opzioni.find((x) => x.id === scelto);
    if (!o) return;
    const esito = applicaAlimentazioneEsemplare(voce, o.id, ctx.dati, { quando: new Date().toISOString(), da: 'Modifica master', motivo: null });
    if (esito.errore) { await informa({ titolo: 'Alimentazione', testo: esito.errore }); return; }
    const perde = o.perde.length ? `Si perdono ${o.perde.join(' e ')} (A.251), e una SIN non le ripristina (A.309). ` : '';
    const cap = o.capacita ? `Capacità dichiarata dai dati: ${o.capacita.n} ${o.capacita.unita}, in attesa della ${o.capacita.attesa}. ` : '';
    const ok = await chiedi({
      titolo: `Alimentazione di ${a.nome}`,
      testo: `L'alimentazione passa ${ora ? `da «${ora.nome}» ` : ''}a «${o.nome}». ${perde}${o.consumo?.testo ? `Consumo: ${o.consumo.testo} (A.260). ` : ''}${cap}È lo stesso esemplare: restano nome, Integrità e storico, e non nasce una seconda arma. La riga resta nello storico.`,
      si: `Passa a ${o.nome}`, no: 'Lascia',
    });
    if (!ok) return;
    ctx.azioni.equipaggiamento((ctx.scelte.equipaggiamento ?? []).map((v) => (v.uid === a.uid ? esito.voce : v)));
    mandaAvviso({
      chi: ctx.scelte?.nome ?? chiAvvisa(), cosa: `alimentazione di ${a.nome} cambiata in «${o.nome}»`,
      numeri: o.perde.length ? `si perdono ${o.perde.join(' e ')}` : 'torna ai PM personali',
      motivo: null, dove: 'storico dell’esemplare', gravita: 'grossa',
    });
  };
  return h('p', { class: 'nota alimentazione-master' },
    h('strong', {}, 'Alimentazione: '), ora?.nome ?? 'PM personali', ' · ',
    h('select', { class: 'scelta-alimentazione', 'aria-label': `Alimentazione di ${a.nome}`, onchange: (e) => { u[a.uid] = e.target.value; ctx.azioni.ridisegna(); } },
      h('option', { value: '', selected: !scelto }, 'Scegli l’alimentazione…'),
      opzioni.filter((o) => !o.attiva).map((o) => h('option', { value: o.id, selected: o.id === scelto }, o.nome))),
    ' ',
    h('button', { type: 'button', class: 'btn btn-piccolo', spento: !scelto && 'Prima scegli un’alimentazione.', title: 'Cambia l’alimentazione di questo esemplare', onclick: cambia }, 'Cambia alimentazione'),
    // lotto 251: un pulsante spento dice perché, e il motivo si deve VEDERE — su un tablet il suggerimento non esiste
    scelto ? null : h('small', { class: 'nota' }, ' Prima scegli un’alimentazione.'),
    h('br'), h('small', { class: 'sigla' }, 'Opzione di questo esemplare (A.309): non si compra niente, e nome, Integrità e storico restano.'),
    ...opzioni.filter((o) => o.conversione).map((o) => h('small', { class: 'nota' }, ` · ${o.nome}: ${o.capacita ? `${o.capacita.n} ${o.capacita.unita} (in attesa della ${o.capacita.attesa})` : 'capacità non dichiarata'}`)));
}
/**
 * A.158: attivazione a Round di un'arma (CyberArma, Armamenti §7.25). Costo e durata sono quelli della Classe
 * del personaggio, presi dai dati (uso_per_classe); «Attiva» li scala e segna i Round, «Termina» la spegne.
 * Per le Classi che non la possono usare è un avviso, non un blocco: decide il tavolo.
 */
function attivazioneArmaUi(ctx, a) {
  // zona viva (src/ui/vivi.js): l'avviso «hai N PM, ne servono M» si rilegge quando cambiano i PM
  return regioneVivaSe(['pmAttuali', `chroma:${a.uid}`], () => attivazioneArmaUiCorpo(ctx, a), { tag: 'span' });
}

/**
 * Lotto 219: i poteri cromatici di un'arma-Artefatto (Spada dei Tre Riflessi): un pulsante per colore, 1 CM intera dalla
 * riserva condivisa, `Termina` se uno è attivo. Il sintonizzato e l'impugnatura li giudica il tavolo: l'avviso lo dice.
 */
function poteriArmaUiCorpo(ctx, a) {
  const riserva = ctx.sessione.chroma?.[a.uid]?.pmAttuali;
  const st = statoPoteri(a, ctx.sessione, Number.isFinite(riserva) ? Math.floor(riserva) : null);
  const motivo = st.riserva !== null && st.riserva < st.cm ? `la riserva ha ${numeroRiserva(st.riserva)} CM, ne serve ${st.cm}` : null;
  return h('span', { class: `attivazione-arma poteri-arma${st.attivo ? ' attiva' : ''}` },
    h('small', { class: 'nota' }, ` · ${st.sintesi}${st.riserva !== null ? ` · riserva ${numeroRiserva(st.riserva)} CM` : ''}`),
    ...st.opzioni.map((o) => h('button', {
      type: 'button', class: `btn btn-piccolo${motivo ? ' con-avviso' : ''}${o.attiva ? ' scelta' : ''}`, 'data-potere-arma': o.id, 'aria-pressed': String(o.attiva),
      title: motivo ?? `${st.azione} e ${st.cm} CM: ${o.testo} (${st.richiede})`,
      onclick: () => conAvviso(ctx.azioni.storico, { azione: `attivare ${o.nome} (${a.nome})`, motivo, fai: (forza) => ctx.azioni.attivaArma(a.uid, { cm: st.cm, round: st.round, opzione: o.id }, forza) }),
    }, `${o.attiva ? '● ' : ''}${o.nome} (${o.colore})`)),
    st.attivo ? h('button', { type: 'button', class: 'btn btn-piccolo', title: 'Spegne il potere (la CM spesa non torna)', onclick: () => ctx.azioni.terminaArma(a.uid) }, 'Termina') : null,
    infoValore('?', { titolo: `${a.nome}: poteri`, sezioni: [{ testo: `Riserva condivisa dai tre colori. Un colore alla volta; cambiare o rinnovare costa di nuovo ${st.cm} CM. Il +1d4 è già nel danno.` }, ...st.opzioni.map((o) => ({ etichetta: `${o.nome} (${o.colore})`, testo: o.testo }))] }, { classe: 'info-gradi' }));
}

function attivazioneArmaUiCorpo(ctx, a) {
  if (a.poteriArma) return poteriArmaUiCorpo(ctx, a);
  if (!a.usoPerClasse) return null;
  const u = testoAttivazione({ uso_per_classe: a.usoPerClasse }, ctx.tab.scheda, ctx.sessione, a.uid);
  if (!u) return null;
  // lotto 171: CM della batteria interna (A.236), cariche del NEC inserito (A.237), oppure PM personali: tre riserve diverse
  const chiaveNec = u.nec ? Object.keys(ctx.sessione.nec ?? {}).find((k) => k === a.uid || k.startsWith(`${a.uid}#`)) : null;
  const pm = u.nec ? (chiaveNec ? ctx.sessione.nec[chiaveNec] : 0) : (u.cm || u.cariche) ? ctx.sessione.chroma?.[a.uid]?.pmAttuali ?? 0 : ctx.sessione.pmAttuali;
  const motivo = !u.ammessa ? `${a.nome}: questa configurazione non è utilizzabile dalla tua Classe`
    : u.nec && !chiaveNec ? 'nessun NEC collegato all’arma nell’Inventario'
      : u.nec && pm < u.nec ? `il NEC ha ${pm} caric${pm === 1 ? 'a' : 'he'}`
        : u.cm && pm < u.cm ? `la riserva interna ha ${numeroRiserva(pm)} CM, ne serve ${u.cm}`
          : u.cariche && pm < u.cariche ? `la riserva ha ${pm} caric${pm === 1 ? 'a' : 'he'}`
            : u.pm && !u.cm && pm < u.pm ? `hai ${pm} PM, ne servono ${u.pm}` : null;
  const motivoPm = u.alternativaPm && ctx.sessione.pmAttuali < u.alternativaPm ? `hai ${ctx.sessione.pmAttuali} PM, ne servono ${u.alternativaPm}` : null;
  return h('span', { class: `attivazione-arma${u.attiva ? ' attiva' : ''}` },
    h('small', { class: 'nota' }, ` · ${u.sintesi ?? 'non si attiva'}`),
    u.va ? h('small', { class: 'motivo' }, ` ${numero(u.va)} VA`) : null,
    u.attiva
      ? h('button', { type: 'button', class: 'btn btn-piccolo', title: 'Spegne l’attivazione (il costo resta pagato)', onclick: () => ctx.azioni.terminaArma(a.uid) }, 'Termina')
      : h('button', { type: 'button', class: `btn btn-piccolo${motivo ? ' con-avviso' : ''}`, title: motivo ?? u.testo ?? `Scala ${u.costo} e fa partire ${u.round} Round`,
        onclick: () => conAvviso(ctx.azioni.storico, { azione: `attivare ${a.nome}`, motivo, fai: (forza) => ctx.azioni.attivaArma(a.uid, u, forza) }) }, u.costo ? `Attiva (−${u.costo})` : 'Attiva'),
    !u.attiva && u.alternativaPm ? h('button', { type: 'button', class: `btn btn-piccolo${motivoPm ? ' con-avviso' : ''}`, title: motivoPm ?? `Attiva pagando ${u.alternativaPm} PM personali invece della riserva interna (A.236)`,
      onclick: () => conAvviso(ctx.azioni.storico, { azione: `attivare ${a.nome} con i PM personali`, motivo: motivoPm, fai: (forza) => ctx.azioni.attivaArma(a.uid, { ...u, conPm: true, pm: u.alternativaPm }, forza) }) }, `con i PM (−${u.alternativaPm} PM)`) : null,
    u.testo ? infoValore('?', { titolo: `${a.nome}: attivazione`, sezioni: [{ testo: u.testo }] }, { classe: 'info-gradi' }) : null);
}

/** Riquadro delle Ferite (§5.14), modificabile: sotto i PV nella colonna di sinistra di ogni tab (S5). */
function riquadroFerite(ctx) {
  const m = ctx.massimi;
  const ferite = Array.from({ length: m.ferite + 1 }, (_, n) => ({ n, ...descriviFerite(n, ctx.dati) }))
    .map((g) => ({ nome: g.nome, breve: g.n === 0 ? 'Nessuna' : g.n > ctx.dati.regole.ferite.stati.length ? 'Oltre' : g.nome, penalita: g.penalita, descrizione: g.menomazione ?? null }));
  // A.159 (risposta di Davide del 14/10/2026): oltre Grave si entra in Morente, con il contatore qui sotto
  const oltre = ctx.sessione.ferite > ctx.dati.regole.ferite.stati.length ? descriviFerite(ctx.sessione.ferite, ctx.dati).avviso : null;
  return [
    // lotto 243: Affaticamento e Corruzione non stanno più nel titolo delle Ferite (riga del 242): sono i due riquadri della colonna
    gradiCompatti(ctx, { titolo: 'Ferite (§5.14)', titoloBreve: 'Ferite', campo: 'ferite', attuale: ctx.sessione.ferite, gradi: ferite, avviso: oltre,
      nota: 'Ferite (§5.14). Ogni nuova Ferita fa avanzare di un gradino. La penalità è cumulativa a VA e Prove Salvezza. Oltre Grave il personaggio è Morente (A.159).' }),
    riquadroMorente(ctx),
  ];
}

/**
 * Contatore di Morente (A.159, src/morente.js): i Round che restano in evidenza, «−1» a mano, «Stabilizza» e
 * il promemoria di solo testo delle vie approvate. Niente Prove automatiche: decide il tavolo.
 */
function riquadroMorente(ctx) {
  const mo = statoMorente(ctx.sessione, ctx.dati);
  if (!mo) return null;
  const R = ctx.dati.regole.ferite.morente ?? {};
  // Lotto 193, il contatore **disattivato** da una stabilizzazione: una riga sola, e nessun numero grande.
  // Non è un contatore che corre: è il ricordo che questo personaggio è stato salvato, e serve perché nessuno
  // lo scambi per un contatore esaurito (§5.14.2, A.159 punto 9).
  if (mo.disattivato) {
    return h('section', { class: 'riquadro riquadro-morente morente-salvo', 'aria-label': mo.etichetta },
      h('p', { class: 'nota' }, h('strong', {}, `${mo.etichetta}. `), mo.avviso ?? ''));
  }
  const morte = R.morte ?? {};
  // le tre cose che chi sta morendo deve capire in dieci secondi, nell'ordine in cui servono
  return h('section', { class: `riquadro riquadro-morente${mo.esaurito || mo.morteRegistrata ? ' morente-zero' : ''}`, 'aria-label': mo.nome },
    h('header', { class: 'testa-gradi' }, h('h3', {}, mo.nome),
      h('span', { class: 'contatore-morente' }, mo.cosMancante ? '—' : `${mo.round} Round`),
      infoValore('?', { titolo: `${mo.nome} (${mo.paragrafo ?? '§5.14'})`,
        sezioni: [{ testo: mo.promemoria ?? '' }, { etichetta: 'UMC Automatica', testo: R.umc_automatica?.testo ?? '' },
          { etichetta: R.sospensione?.nome ?? 'Stasi', testo: R.sospensione?.testo ?? '' },
          R.stabilizza?.nota ? { etichetta: R.stabilizza.etichetta ?? 'Stabilizza', testo: R.stabilizza.nota } : null].filter((x) => x && x.testo) },
      { classe: 'info-gradi' })),
    // 1. quanto resta  2. che cosa succede al prossimo turno
    h('p', { class: 'nota' }, mo.cosMancante
      ? (mo.avviso ?? '')
      : `Partito da ${mo.iniziale} (COS intera). Al tuo prossimo turno ${mo.round <= 1 ? 'il contatore si esaurisce' : `restano ${mo.round - 1} Round`}: cala di 1 a ogni Round e di 1 per ogni nuova Ferita. Sei Svenuto e mantieni −8.`),
    mo.esaurito || mo.morteRegistrata ? h('p', { class: 'nota avviso-gradi', role: 'status' }, mo.avviso) : null,
    h('p', { class: 'azioni-morente' },
      h('button', { type: 'button', class: 'btn btn-piccolo', title: 'Toglie 1 Round al contatore: una nuova Ferita fuori scontro, o la correzione del master', onclick: () => ctx.azioni.scalaMorente(1) }, '−1 Round'),
      h('button', { type: 'button', class: 'btn primario btn-piccolo', title: R.stabilizza?.nota ?? 'Riporta a Grave e spegne il contatore', onclick: () => ctx.azioni.stabilizza() }, R.stabilizza?.etichetta ?? 'Stabilizza'),
      // la morte la registra il Direttore, e si annulla: l'app non la dichiara da sé
      mo.morteRegistrata
        ? h('button', { type: 'button', class: 'btn btn-piccolo', title: 'Toglie la morte registrata: il personaggio torna com’era', onclick: () => ctx.azioni.annullaMorte() }, morte.annulla ?? 'Annulla la morte')
        : mo.esaurito ? h('button', { type: 'button', class: 'btn btn-piccolo pericolo', title: morte.nota ?? '', onclick: () => ctx.azioni.registraMorte() }, morte.registra ?? 'Registra la morte') : null),
    // 3. che cosa possono fare gli altri — prima di spendere l'azione
    vieDiSoccorso(ctx, mo));
}

/**
 * Lotto 193 (§5.14.3): quello che gli altri possono fare, **prima** di spendere l'azione. Chi soccorre deve
 * vedere se quello che sta per fare stabilizza o no: è la differenza fra salvarlo e sprecare il turno.
 * Due elenchi, e il primo che si legge è «stabilizza» oppure «non stabilizza».
 */
function vieDiSoccorso(ctx, mo) {
  const si = (mo.interventi ?? []).filter((v) => v.stabilizza);
  const no = mo.nonStabilizzano ?? [];
  if (!si.length && !no.length) return null;
  return dettagliRicordati('vie-morente', { class: 'vie-morente' }, h('summary', {}, 'Come si stabilizza'),
    si.length ? h('ul', { class: 'vie-si' }, si.map((v) => h('li', {},
      h('strong', {}, v.nome), h('small', { class: 'nota' }, ` — ${v.costo}${v.prova ? `, ${v.prova}` : ''}${v.richiede ? `. ${v.richiede}` : ''}`),
      Array.isArray(v.esiti) && v.esiti.length
        ? h('ul', { class: 'esiti-via' }, v.esiti.map((e) => h('li', {}, h('small', { class: 'nota' }, `${e.esito}: ${e.effetto}`))))
        : null,
      v.talenti?.length ? h('ul', { class: 'esiti-via' }, v.talenti.map((x) => h('li', {}, h('small', { class: 'nota' }, x)))) : null))) : null,
    no.length ? [h('p', { class: 'nota' }, h('strong', {}, 'Non stabilizza:')),
      h('ul', { class: 'vie-no' }, no.map((x) => h('li', {}, h('small', { class: 'nota' }, h('strong', {}, `${x.nome}. `), x.perche))))] : null);
}

/**
 * A.162: gli oggetti Indistruttibili e quelli con l'Integrità da definire, nella sezione Integrità.
 * I primi mostrano la dicitura e la loro regola particolare; i secondi un avviso: il dato manca e va
 * completato, senza trattarli come indistruttibili né come rotti.
 */
function righeSpeciali(ctx) {
  const eq = ctx.tab.scheda.equipaggiamento ?? {};
  const S = ctx.dati.regole.integrita?.stati?.elenco ?? [];
  const stato = (id) => S.find((x) => x.id === id) ?? null;
  const ind = eq.indistruttibili ?? [];
  const def = eq.integritaDaDefinire ?? [];
  if (!ind.length && !def.length) return null;
  return h('ul', { class: 'integrita-speciali' }, [
    ...ind.map((o) => h('li', {}, h('strong', {}, o.nome), ' ',
      h('span', { class: 'etichetta etichetta-indistruttibile' }, o.stato?.etichetta ?? 'Indistruttibile'),
      h('small', { class: 'nota' }, ` ${o.stato?.testo ?? ''}${o.nota ? ` ${o.nota}` : ''}`))),
    ...def.map((o) => h('li', {}, h('strong', {}, o.nome), ' ',
      h('span', { class: 'etichetta etichetta-integrita-definire' }, stato('da_definire')?.etichetta ?? 'Integrità da definire'),
      h('small', { class: 'motivo' }, ` ${stato('da_definire')?.testo ?? ''}`))),
  ]);
}

/** Affaticamento (§5.19) e Corruzione (§5.20), modificabili: sotto i PM nella colonna di sinistra del Combattimento (S13). */
function affaticamentoCorruzione(ctx, d) {
  const s = ctx.sessione;
  return [
    gradiCompatti(ctx, { titolo: 'Affaticamento (§5.19)', campo: 'affaticamento', attuale: s.affaticamento, gradi: d.affaticamento,
      nota: 'Si applica solo la penalità dello Stato attuale, a tutte le Prove di Caratteristica, Abilità e Salvezza.' }),
    d.corruzione?.length ? gradiCompatti(ctx, { titolo: 'Corruzione (§5.20)', campo: 'corruzione', attuale: s.corruzione ?? 0,
      gradi: d.corruzione.map((x) => ({ nome: x.nome, penalita: x.penalita, descrizione: x.manifestazioni })),
      nota: 'Corruzione Oscura (CROS): si applica solo la penalità dello Stato attuale, a tutte le Prove di Caratteristica, Abilità e Salvezza, comprese quelle contro ulteriori esposizioni. Non cambia Iniziativa, Movimento, Azioni, danni, Armatura, PV e PM. Oscuro: il personaggio diventa un PNG. «Nuova sessione» non la azzera.' }) : null,
  ];
}

/** Voci risolte delle protezioni del personaggio (non in deposito): armature, scudi, elmetti, rinforzi. */
function protezioniDelPg(ctx) {
  const cat = catalogo(ctx.dati);
  return (ctx.scelte.equipaggiamento ?? []).map((v) => risolvi(v, cat))
    .filter((r) => ['armatura', 'scudo', 'elmetto', 'rinforzo'].includes(r.tipo) && !r.deposito && !r.fuoriCatalogo);
}

/**
 * A.110: «Indossa» / «Togli» (scudo: «Imbraccia» / «Riponi») con i tempi. Nel Round (scontro aperto) le protezioni in AzP
 * spendono l'Azione, armature e rinforzi strutturali no (servono minuti); la Sottogiacca IES sotto un'armatura no.
 * I rinforzi strutturali si montano dall'Inventario («Montata su:»).
 */
function protezioniDisponibili(ctx) {
  const voci = protezioniDelPg(ctx).filter((r) => r.tipo !== 'rinforzo' || r.def?.indossabile_da_solo);
  if (!voci.length) return null;
  const armaturaIndossata = voci.some((r) => r.tipo === 'armatura' && r.attivo);
  const inRound = !!ctx.roundScontro;
  const prova = (r, verso, stato) => {
    const c = cambioProtezione(r, verso, { inRound, armaturaIndossata: armaturaIndossata && !(r.tipo === 'armatura') }, ctx.dati);
    // N2: la regola (tempi di A.110, rinforzi, sottogiacca) avvisa; con «Procedi comunque» si cambia lo stesso
    conAvviso(ctx.azioni.storico, { azione: `${verso === 'indossa' ? 'indossare o imbracciare' : 'togliere o riporre'} ${r.nome}`, motivo: c.ammesso ? null : c.motivo, fai: () => cambia(r, verso, stato, c) });
  };
  const cambia = (r, verso, stato, c) => {
    // soprabiti, mantelli e Tabardo con un'armatura addosso: si fissano su di lei («Montata su:»), senza un montaggio in
    // più (A.110); da soli si indossano
    const armatura = voci.find((x) => x.tipo === 'armatura' && x.attivo);
    if (verso === 'indossa' && r.tipo === 'rinforzo' && armatura && r.stati.includes('in_uso')) {
      ctx.azioni.equipaggiamento((ctx.scelte.equipaggiamento ?? []).map((v) => (v.uid === r.uid ? { ...v, stato: 'in_uso', montato_su: armatura.uid } : v)));
    } else cambiaStato(ctx, r.uid, stato);
    if (c.ammesso && c.testo) avviso(`${r.nome}: ${c.testo}`, { tipo: c.azp ? 'info' : 'ok' });
  };
  return h('ul', { class: 'elenco-disponibili' }, voci.map((r) => {
    const t = tempiProtezione(r, ctx.dati);
    const attivo = ['indossata', 'imbracciato'].find((x) => r.stati.includes(x)) ?? null;
    return h('li', { class: r.attivo ? 'attivo' : null },
      h('span', {}, h('strong', {}, r.nome), h('small', { class: 'sigla' }, ` · ${NOMI_STATI[r.voce.stato] ?? 'Con sé'}`),
        t ? h('small', { class: 'nota', title: t.condizione ?? null }, ` · ${t.testo}`) : null),
      r.attivo
        ? h('button', { type: 'button', class: 'btn btn-piccolo', onclick: () => prova(r, 'togli', statoRiposto(r.stati)) }, r.tipo === 'scudo' ? 'Riponi' : 'Togli')
        : attivo ? h('button', { type: 'button', class: 'btn btn-piccolo primario', onclick: () => prova(r, 'indossa', attivo) }, r.tipo === 'scudo' ? 'Imbraccia' : 'Indossa') : null);
  }));
}

/**
 * A.106 (E&L del 05/10/2026): luce sul bersaglio o sull'oggetto osservato, nella sessione (regole.json →
 * illuminazione). Penombra e luce molto scarsa entrano nei VA effettivi di attacchi e Difese e nella Percezione
 * visiva (valore a parte); il buio vale Accecato. Con una visione del personaggio, la casella la applica.
 */
export function selettoreLuce(ctx, { compatto = false, senzaTitolo = false } = {}) {
  const L = ctx.dati.regole.illuminazione;
  if (!L) return null;
  const s = ctx.sessione ?? {};
  const attuale = L.livelli.some((x) => x.id === s.luce) ? s.luce : L.livelli.find((x) => x.base)?.id;
  const liv = L.livelli.find((x) => x.id === attuale);
  const visioni = visioniPersonaggio(ctx.scelte?.equipaggiamento, s, ctx.dati);
  const contenuto = [
    rigaScelte(senzaTitolo ? '' : 'Luce sul bersaglio (A.106)', L.livelli.map((x) => ({ valore: x.id, etichetta: x.nome, riga: x.riga })), attuale, (x) => ctx.azioni.imposta('luce', x)),
    !compatto && liv?.descrizione ? h('p', { class: 'nota' }, liv.descrizione) : null,
    visioni.length && (L.visione?.elimina ?? []).includes(attuale)
      ? h('label', { class: 'casella-luce', title: L.visione.testo }, h('input', { type: 'checkbox', checked: s.luceVisione === true, onchange: (e) => ctx.azioni.imposta('luceVisione', e.target.checked) }),
        ` La tua visione copre il bersaglio (entro ${visioni.map((v) => `${v.portata_q} Q`).join(' o ')}): nessuna penalità`) : null,
  ];
  return compatto ? h('div', { class: 'scelta-luce' }, contenuto) : h('section', { class: 'riquadro riquadro-luce', 'aria-label': 'Luce' }, contenuto);
}

/**
 * A.116: con luce non sufficiente, «Richiede la vista» per le Abilità il cui uso dipende dalla vista: predefinite dagli
 * esempi della risposta (regole.json → illuminazione.richiede_vista), correggibili dal Direttore. Attacchi e Difese la
 * ricevono sempre, Percezione ha il suo valore visivo, Potere e Prove Salvezza mai.
 */
function testoPenalitaTab(pen = {}) {
  const parti = [];
  if (pen.attacchi_ravvicinati) parti.push(`attacchi ravvicinati ${segno(pen.attacchi_ravvicinati)}`);
  if (pen.attacchi_distanza) parti.push(`a distanza ${segno(pen.attacchi_distanza)}`);
  if (pen.agilita) parti.push(`Agilità ${segno(pen.agilita)}`);
  if (pen.movimento_q) parti.push(`MOV ${segno(pen.movimento_q)} Q`);
  if (pen.lancio_potere) parti.push(`lancio con Potere ${segno(pen.lancio_potere)}`);
  return parti.join(' · ') || 'nessuna';
}

const testoAr = (ar) => (ar ? `${ar.totale}${ar.magica ? ` (${ar.magica} magica)` : ''}` : '—');

/** Numero con il segno meno tipografico, senza «+» (per i VA). */
const numero = (n) => (n < 0 ? `−${-n}` : String(n));

/** Arma impugnata: VA per colpire con la scomposizione, danno, portata o gittata, Parata, munizioni. */
/** Profilo «Senz'armi»: 1d4 o il dado dei Talenti, con il bonus di FOR (§5.13). */
function senzArmi(ctx) {
  return profiloSenzArmi(ctx.tab.scheda, ctx.dati);
}

/** Onda Interiore in corso (§8.9.4): il pugno proiettato a distanza, con «Attacca!». null altrimenti. */
function schedaOnda(ctx) {
  const a = profiloOndaInteriore(ctx.tab.scheda, ctx.sessione, ctx.dati);
  if (!a) return null;
  return h('div', { class: 'armi-tab' }, h('article', { class: 'arma-tab macro-tecnica' },
    h('div', { class: 'arma-testa' },
      h('h3', {}, a.nome, h('small', { class: 'sigla' }, ` · ${a.abilita} · ${a.tecnica.etichetta.replace(/^Tecnica: [^(]*/, '')}`)),
      a.va !== null ? h('button', { type: 'button', class: 'btn primario btn-attacca', onclick: () => { ctx.ui.attacco = { uid: ONDA, passo: 0 }; ctx.azioni.ridisegna(); } }, 'Attacca!') : null),
    h('div', { class: 'arma-valori' },
      h('p', { class: 'valore-tavolo' }, h('span', {}, 'VA '), a.va === null ? h('strong', {}, '—') : valoreEffettivo(`VA Onda Interiore (${a.abilita})`, a.vaEffettivo, a.va, a.scomposizione, { pillola: true, provenienza: a.provenienza })),
      h('p', {}, h('span', { class: 'sigla' }, 'Danno '), dannoConProvenienza(a, a.danno.una_mano ?? '—'), h('small', { class: 'sigla' }, ` ${a.natura}`)),
      h('p', {}, h('span', { class: 'sigla' }, 'Gittata '), `${a.portataQ} Q`))));
}

/** Voce fissa «Senz'armi» fra le armi (se non impugna nulla, ha Arti Marziali o è Lottatore). */
function schedaSenzArmi(ctx) {
  const a = senzArmi(ctx);
  const ultima = ctx.sessione.attacchi?.[SENZ_ARMI]?.ultima ?? null;
  return h('article', { class: 'arma-tab' },
    h('div', { class: 'arma-testa' },
      h('h3', {}, a.nome, h('small', { class: 'sigla' }, ` · ${a.abilita}`)),
      a.va !== null ? h('button', { type: 'button', class: 'btn primario btn-attacca', onclick: () => { ctx.ui.attacco = { uid: SENZ_ARMI, passo: 0 }; ctx.azioni.ridisegna(); } }, 'Attacca!') : null),
    h('div', { class: 'arma-valori' },
      h('p', { class: 'valore-tavolo' }, h('span', {}, 'VA '), a.va === null ? h('strong', {}, '—') : valoreEffettivo(`VA senz’armi (${a.abilita})`, a.vaEffettivo, a.va, a.scomposizione, { pillola: true, provenienza: a.provenienza })),
      h('p', {}, h('span', { class: 'sigla' }, 'Danno '), dannoConProvenienza(a, a.danno.una_mano ?? '—'),
        h('small', { class: 'sigla' }, ` (${a.dannoOrigine === 'base' ? 'base' : a.dannoOrigine}${a.bonusCaratteristica?.bonus ? `, ${a.bonusCaratteristica.sigla} ${segno(a.bonusCaratteristica.bonus)}` : ''}${a.dannoSpecializzazione ? `, Spec. ${segno(a.dannoSpecializzazione)}` : ''})${a.natura ? ` · ${a.natura}` : ''}`)),
      h('p', {}, h('span', { class: 'sigla' }, 'Portata '), `${a.portataQ} Q`)),
    pugniPotenziati(ctx.tab.scheda) ? h('p', { class: 'nota' }, `${pugniPotenziati(ctx.tab.scheda).nome}: nessun bonus sempre attivo; il Pugno mistico (1 CM della riserva interna) si accende nella tab Artefatti e vale qui finché dura.`) : null,
    ultima ? h('p', { class: 'nota' }, `Ultima Manovra: ${ultima.nome}`) : null);
}

/**
 * Bonus alle Prove Salvezza per un uso specifico (effetti «salvezza» dell'equipaggiamento in uso:
 * Filtro respiratorio, Protezione occulta, Elusione…): il valore per quell'uso accanto alla PS, o
 * «+X alla PS già prevista» quando il manuale non dice quale.
 */
function usiSalvezze(ctx, salvezze) {
  const effetti = (ctx.tab.scheda.equipaggiamento?.effettiOggetti ?? []).filter((e) => e.tipo === 'salvezza');
  // Talenti (Resistenze, Addestramento Militare…): già calcolati, con il tetto delle Resistenze (§8.6)
  const talenti = ctx.tab.scheda.usiSalvezzeTalenti ?? [];
  if (!effetti.length && !talenti.length) return null;
  return h('ul', { class: 'usi-salvezze nota' }, effetti.map((e) => {
    const s = e.salvezza ? salvezze.find((x) => x.id === e.salvezza || x.nome.toLowerCase() === e.salvezza) : null;
    return h('li', { title: [e.condizione, e.fonte].filter(Boolean).join(' — ') },
      s ? [h('strong', {}, `${s.nome} ${numero(s.effettivo + e.valore)}`), ` solo ${e.uso} (${segno(e.valore)} ${e.oggetto})`]
        : [h('strong', {}, `${segno(e.valore)} alla PS già prevista`), ` ${e.uso} (${e.oggetto})`]);
  }), talenti.map((u) => h('li', { title: [u.condizione, u.fonte, u.limitato ? 'Limitato dal tetto della Salvezza (Giocatore §8.6)' : null].filter(Boolean).join(' — ') },
    u.nome ? [h('strong', {}, `${u.nome} ${numero(u.valore)}`), ` solo ${u.uso} (${segno(u.modificatore)} ${u.talento}${u.limitato ? ', al tetto' : ''})`]
      : [h('strong', {}, `${segno(u.modificatore)} alla Prova prevista`), ` ${u.uso} (${u.talento})`])));
}

/** Resistenze delle protezioni in uso: Contromisure (soglie del §5.24) e AR contro un tipo di danno. */
function resistenze(ctx) {
  const effetti = (ctx.tab.scheda.equipaggiamento?.effettiOggetti ?? []).filter((e) => e.tipo === 'contromisura' || e.tipo === 'ar_contro' || e.tipo === 'caratteristica');
  if (!effetti.length) return null;
  return h('p', { class: 'resistenze' }, h('strong', {}, 'Resistenze e usi specifici: '),
    effetti.map((e, i) => [i ? ' · ' : '', h('span', { title: [e.condizione, e.fonte].filter(Boolean).join(' — ') }, `${testoEffettoOggetto(e)} (${e.oggetto})`)]));
}

/** Tooltip del bonus di Caratteristica al danno (§5.13). */
function testoBonusCaratteristica(bc) {
  if (!bc) return null;
  if (bc.esclusoDa) return `${bc.esclusoDa}: niente bonus di ${bc.sigla} al danno (§5.13).`;
  return `Bonus di ${bc.sigla} al danno: ${segno(bc.bonus)} (${bc.sigla} ${bc.valore}, con il tetto del livello; §5.13). Già compreso nel danno.`;
}

function schedaArma(ctx, a) {
  const legenda = legendaModalita(ctx.dati);
  const mr = a.munizioneRiferimento;
  // §7.8: il danno dei lanciatori è quello della munizione caricata (qui la munizione di riferimento)
  const dannoTesto = a.dannoDaMunizione
    ? (mr ? aggiungiDanno(mr.danno, a.bonusDanno + (a.bonusCaratteristica?.bonus ?? 0)) : `dalla munizione${a.munizioni?.riferimento ? ` (${a.munizioni.riferimento})` : ''}`)
    : testoDanno(a.danno);
  return h('article', { class: `arma-tab${a.moduloDi ? ' modulo' : ''}` },
    h('div', { class: 'arma-testa' },
      h('h3', {}, a.nome, h('small', { class: 'sigla' }, ` · ${a.abilita ?? 'Abilità non indicata'}`)),
      // A.44: un’arma o uno scudo Rotti (0 PI) non possono attaccare finché non vengono riparati
      // N2: l'arma Rotta o inutilizzabile avvisa; con «Procedi comunque» il pannello si apre lo stesso
      a.va !== null ? (() => {
        const motivo = a.rotta ? 'Rotto (0 PI): non può attaccare finché non viene riparato (§7.2.1, A.44)' : a.condizioneArma?.utilizzabile === false ? `${a.condizioneArma.nome}: ${a.condizioneArma.testo}` : null;
        return h('button', { type: 'button', class: `btn primario btn-attacca${motivo ? ' con-avviso' : ''}`, title: motivo,
          onclick: () => conAvviso(ctx.azioni.storico, { azione: `attaccare con ${a.nome}`, motivo, fai: () => { ctx.ui.attacco = { uid: a.uid, passo: 0 }; ctx.azioni.ridisegna(); } }) }, 'Attacca!');
      })() : null),
    // A.49: condizione dell'arma al tavolo (Giocatore §5.17), distinta dai PI: qui si legge, si cambia
    // nell'Inventario (docs/layout-sd.md, pezzo 3)
    a.condizioneArma && a.condizioneArma.id !== 'integra' ? h('p', { class: 'condizione-arma motivo', title: a.condizioneArma.testo }, h('span', { class: 'sigla' }, 'Condizione '), h('strong', {}, a.condizioneArma.nome)) : null,
    a.moduloDi ? h('p', { class: 'nota' }, `Modulo integrato di ${a.moduloDi}: si sceglie il profilo prima di ogni attacco; alimentazione separata (§7.8).`) : null,
    // lotto 252 (collaudo del 25/11): che cosa alimenta l'arma. Nella carta dell'arma **impugnata**, che è dove
    // Davide ha cercato la fonte: una CyberArma in mano non compare fra le «Armi» possedute.
    a.rigaFonte ? h('p', { class: 'fonte-arma' }, h('span', { class: 'sigla' }, 'Fonte '), h('strong', {}, testoFonteArma(ctx, a))) : null,
    // risposta A.10: stato al tavolo dell'attacco (lama estratta), lo stesso interruttore della tab Abilità
    a.statoAlternativo ? h('label', { class: `stato-tavolo${a.statoAlternativo.acceso ? ' attivo' : ''}` },
      h('input', { type: 'checkbox', checked: !!a.statoAlternativo.acceso, onchange: () => ctx.azioni.condizioneOggetto(a.statoAlternativo.chiave) }),
      h('span', {}, h('strong', {}, a.statoAlternativo.nome.replace(/^./, (c) => c.toUpperCase())), h('small', {}, ` · cambiare costa ${a.statoAlternativo.costo}`))) : null,
    h('div', { class: 'arma-valori' },
      h('p', { class: 'valore-tavolo' }, h('span', {}, 'VA '), a.va === null ? h('strong', {}, '—') : valoreEffettivo(`VA per colpire (${a.nome})`, a.vaEffettivo ?? a.va, a.vaDaRegole ?? a.va, a.scomposizione, { pillola: true, provenienza: a.provenienza })),
      h('p', {}, h('span', { class: 'sigla' }, 'Danno '), dannoConProvenienza(a, dannoTesto)),
      a.ac !== null && a.ac !== 1 ? h('p', {}, h('span', { class: 'sigla', title: 'Applicazioni di danno per colpo a segno' }, 'AC '), a.ac === 'munizione' ? (mr ? String(mr.ac) : 'dalla munizione') : String(a.ac)) : null,
      mr ? h('p', {}, h('span', { class: 'sigla', title: 'Raggio di scoppio della munizione (§5.10)' }, 'RS '), `${mr.rs_q} Q`) : null,
      a.portataQ ? h('p', {}, h('span', { class: 'sigla' }, 'Portata '), `${a.portataQ} Q`) : null,
      a.gittataQ ? h('p', {}, h('span', { class: 'sigla' }, 'Gittata '), `${a.gittataQ} Q`, a.gittataFormula ? h('small', { class: 'sigla' }, ` (${a.gittataFormula})`) : null) : null,
      a.inc ? h('p', {}, h('span', { class: 'sigla', title: 'Affidabilità (tabella di Inceppamento)' }, 'INC '), String(a.inc)) : null,
      a.parata ? h('p', {}, h('span', { class: 'sigla' }, 'Parata '),
        h('strong', {}, valoreEffettivo(`Parata (${a.nome})`, a.parata.vaEffettivo ?? a.parata.va, a.parata.vaDaRegole ?? a.parata.va, a.parata.scomposizione, { provenienza: a.parata.provenienza })),
        a.parata.distanza !== null && a.parata.distanza !== undefined ? h('small', { class: 'sigla', title: 'Parata a distanza con un’arma: −8 VA (Giocatore §5.9)' }, ` · a distanza ${numero(a.parata.distanzaEffettiva ?? a.parata.distanza)}`) : null) : null),
    a.componenti.length ? h('p', { class: 'nota' }, a.componenti.map((c) => `${c.nome} ${segno(c.valore)}`).join(' · '),
      a.bonusDanno ? ` · danno +${a.bonusDanno} (${a.specializzazione})` : null,
      a.bonusCaratteristica?.bonus ? ` · danno ${segno(a.bonusCaratteristica.bonus)} (${a.bonusCaratteristica.sigla} ${a.bonusCaratteristica.valore}, §5.13)` : null,
      a.bonusCaratteristica?.esclusoDa ? ` · niente bonus di ${a.bonusCaratteristica.sigla} al danno (${a.bonusCaratteristica.esclusoDa})` : null) : null,
    a.modalita.length ? h('p', { class: 'proprieta-arma' }, h('span', { class: 'sigla' }, 'Modalità '),
      a.modalita.map((m) => etichettaModalita(ctx, m, legenda[m]))) : null,
    a.mov ? h('p', { class: 'nota' }, `MOV ${segno(a.mov)} Q mentre è impugnata (§7.7)`) : null,
    a.famigliaMunizioni || a.scorte?.length ? h('p', { class: 'nota' }, h('strong', {}, 'Munizioni: '),
      a.famigliaMunizioni ? `${NOMI_FAMIGLIE_MUNIZIONI[a.famigliaMunizioni]} (§7.20.9)` : null,
      // quantità rimasta: la voce meno quanto inserito ricaricando nella sessione (src/ricarica.js)
      a.scorte?.length ? `${a.famigliaMunizioni ? ' · ' : ''}in lista: ${a.scorte.map((x) => `${x.nome} ×${Math.max(0, x.quantita - (ctx.sessione.scorte?.[x.uid] ?? 0))}${ctx.sessione.scorte?.[x.uid] ? ` (di ${x.quantita})` : ''}`).join(', ')}` : null) : null,
    // lotto 210: il focalizzatore della CyberArma, con ciò che dà e da dove viene (§7.25); un colore senza numero lo dice
    a.focalizzatore ? h('p', { class: 'nota focalizzatore', title: a.focalizzatore.senzaNumero ?? a.focalizzatore.condizionale?.testo ?? null },
      h('strong', {}, `Focalizzatore ${a.focalizzatore.colore}: `),
      a.focalizzatore.custode ? 'il Custode usa la sua tabella per Grado, che lo comprende già'
        : [a.focalizzatore.va ? `VA ${segno(a.focalizzatore.va)}` : null, a.focalizzatore.parata ? `Parata ${segno(a.focalizzatore.parata)}` : null, a.focalizzatore.danno ? `danno ${segno(a.focalizzatore.danno)}` : null].filter(Boolean).join(' · ')
          || (a.focalizzatore.proprietaDanno ? `${a.focalizzatore.proprietaDanno} (§5.24), nessun numero nel manuale: la applica il Direttore` : 'nessun numero nel manuale'),
      a.focalizzatore.condizionale ? ` · ${a.focalizzatore.condizionale.testo}` : null,
      // lotto 240 (A.308): i bonus contano solo con l'arma manifestata (§7.25.5); un colore dichiarato dai dati lo dice
      !a.focalizzatore.custode && (a.focalizzatore.va || a.focalizzatore.parata || a.focalizzatore.danno) ? ' · solo con l’arma manifestata (Attiva)' : null,
      a.focalizzatore.dichiarato ? ' · installato secondo il manuale e confermato da Davide (A.308)' : null) : null,
    // lotto 235: il ×2 del Bianco contro l'Oscura Simmetria, scritto per esteso sul danno **completo** del colpo
    // (§7.25: «×2 al danno complessivo del colpo, incluso il +3»), cioè (danno+3)×2 e mai danno×2+3. La forma
    // «(1d8+4)×2» è quella della A.199: il moltiplicatore lo applica leggiDannoMoltiplicato, sul totale.
    a.focalizzatore?.dannoCondizionale ? h('p', { class: 'nota focalizzatore-condizionale' },
      h('strong', {}, `Contro ${a.focalizzatore.dannoCondizionale.contro}: `),
      h('strong', {}, a.focalizzatore.dannoCondizionale.formula),
      ` — si tira il danno, si somma tutto (il ${segno(a.focalizzatore.danno)} del cristallo compreso) e poi si moltiplica per ${a.focalizzatore.dannoCondizionale.moltiplicatore}: mai il dado da solo.`) : null,
    // lotto 235: Plasma ed Elettricità (§5.24). L'app **scrive la condizione e non fa altro**: non tira la PS
    // Tempra, non applica il −2 VA, non blocca le Azioni, non conta i Round. Le due condizioni dipendono dal
    // bersaglio e dal colpo (danno passato oltre l'Armatura, Contromisura superata) e le giudica il Direttore.
    a.focalizzatore?.effettoSulBersaglio ? h('p', { class: 'nota focalizzatore-bersaglio' },
      h('strong', {}, `${a.focalizzatore.effettoSulBersaglio.proprieta}: `),
      a.focalizzatore.effettoSulBersaglio.dettaglio,
      a.focalizzatore.effettoSulBersaglio.quando ? ' ' + a.focalizzatore.effettoSulBersaglio.quando : null,
      h('br'), h('small', { class: 'sigla' }, `Da applicare al tavolo: lo tira e lo applica ${a.focalizzatore.effettoSulBersaglio.laApplica}; l’app non lo conta.`)) : null,
    // lotto 235 (A.246): il Viola è «il Viola eccezionale» del §7.25 e porta Corruzione, il cui valore è del singolo
    // frammento. Nessun valore predefinito: se l'esemplare non lo dichiara, la scheda scrive il posto e lo dice.
    a.focalizzatore?.corruzioneDalFrammento ? h('p', { class: 'nota focalizzatore-corruzione' },
      h('strong', {}, 'Focalizzatore eccezionale. '),
      a.corruzioneFrammento !== null && a.corruzioneFrammento !== undefined
        ? `Corruzione ${numero(a.corruzioneFrammento)} (valore di questo frammento, ${a.focalizzatore.corruzioneDalFrammento.paragrafo}).`
        : `Corruzione: indicare il valore del frammento (${a.focalizzatore.corruzioneDalFrammento.paragrafo}). Il manuale non ne dà uno: lo scrive il Direttore sull’esemplare.`) : null,
    cristalloUi(ctx, a),
    alimentazioneUi(ctx, a),
    a.accessori?.length ? h('p', { class: 'nota' }, h('strong', {}, 'Accessori: '), a.accessori.map((x) => x.nome).join(', '),
      a.dannoAccessori ? ` · danno ${segno(a.dannoAccessori)}` : null) : null,
    a.mirino ? h('p', { class: 'nota', title: a.mirino.testo }, `${a.mirino.nome}: −${a.mirino.riduzione} alla penalità di distanza (fino a 0), ${a.mirino.distanza_max_q ? `fino a ${a.mirino.distanza_max_q} Q` : 'entro la gittata'}${a.mirino.azp_minime ? `, almeno ${a.mirino.azp_minime} AzP` : ''} (§7.3)`) : null,
    ...(a.condizionali ?? []).map((c) => h('p', { class: 'nota' }, `Con ${c.nome}, ${c.condizione}: VA `, h('strong', {}, numero(c.vaTotale)), ` (${segno(c.va)}, §7.3.2)`)),
    a.attivazione ? h('p', { class: 'nota', title: 'Proprietà a carica: si dichiara prima della Prova per colpire (§7.1.4)' },
      h('strong', {}, 'Attivazione: '), `+${a.attivazione.danno_extra} ${a.attivazione.natura}${a.attivazione.anche ? ` e ${a.attivazione.anche}` : ''} al danno del colpo`,
      a.attivazione.sintonizzazione ? ` · Sintonizzazione ${a.attivazione.sintonizzazione}` : null) : null,
    a.naturaDanno && a.naturaDanno !== 'Naturale' ? h('p', { class: 'nota' }, `Danno ${a.naturaDanno}.`) : null,
    a.manovre.length ? h('p', { class: 'nota' }, h('strong', {}, 'Manovre compatibili: '), a.manovre.join(', ')) : null,
    a.proprieta.length ? h('p', { class: 'proprieta-arma' }, a.proprieta.map((p) => h('span', { class: 'etichetta', title: p.testo }, p.nome))) : null,
    mr ? h('p', { class: 'nota' }, `Con ${mr.nome}: ${mr.proprieta.join('; ')}. Danno, AC e RS sono della munizione, non bonus del lanciatore (§7.8).`) : null,
    // §7.5.1: la riserva di Chroma integrata non è un caricatore: +/− manuali, niente «Ricarica»
    a.contenitore ? pannelloChroma(ctx, (ctx.tab.scheda.equipaggiamento?.contenitori ?? []).find((c) => c.uid === a.uid), { conPulsanti: true })
      : a.tipo === 'arma_distanza' || a.munizioni?.capacita ? pannelloMunizioni(ctx, a, { riserveModificabili: false }) : null);
}

const ETICHETTE_MUNIZIONI = { colpi: 'Caricatore', cariche: 'Cariche nella cella', PM: 'PM nella riserva', applicazioni: 'Applicazioni', dosi: 'Dosi', set: 'Set di materiali' };
const SANITARI = ['applicazioni', 'dosi', 'set'];

/** Il nome del Talento che porta a 4 le cartucce per operazione (Ricarica Migliorata o Ricarica Esperta, A.135, A.182). */
function nomeRicaricaMigliore(ctx) {
  const mig = ctx.dati.equipaggiamento.file.munizioni.ricarica.inserimento_singolo?.migliorata ?? {};
  const t = (ctx.tab.scheda.talentiLiberi ?? []).find((x) => (mig.talenti ?? []).includes(x.id));
  return t?.nome ?? mig.nome ?? 'Ricarica Migliorata';
}

const MODI_RICARICA = {
  caricatore: 'si sostituisce il caricatore con uno di scorta, 1 AzP (anche parziale: si sceglie quale); quello tolto resta con i colpi che ha (Armamenti §7.20.2, A.135)',
  inserimento: 'si inseriscono munizioni sciolte compatibili fino alla capacità',
  // armi caricate direttamente (A.135): il testo sta nei dati (munizioni.json → ricarica.inserimento_singolo.testo)
  singolo: 'fino a 2 cartucce per operazione, 1 AzP (A.135)',
  cella: 'si cambia la cella: quella tolta resta con le cariche che ha, anche vuota, e si ricarica fuori dall’arma con un trasformatore (A.215)',
};

/** Riga dei carichini di un'arma (A.135): colpi di ogni carichino, «Usa carichino» e «Prepara». */
function rigaCarichini(ctx, a, info, m, capacita) {
  const C = ctx.dati.equipaggiamento.file.munizioni.ricarica.carichini;
  const stati = info.carichini.flatMap((c) => carichiniDi(ctx.sessione.carichini, c.uid, c.quantita, info.colpiCarichino));
  // A.151 (09/10/2026): a 0 PI il carichino è inutilizzabile finché non si ripara. Come gli altri blocchi per regola
  // (N2) è un avviso con «Procedi comunque»: l'ultima parola è del master.
  const rottiOra = new Set(ctx.tab.scheda.equipaggiamento?.rotti ?? []);
  const rotto = info.carichini.every((c) => rottiOra.has(String(c.uid).split(':')[0]));
  const motivoRotto = rotto ? `${info.carichini[0].nome} a 0 PI: Rotto, inutilizzabile finché non lo ripari (A.151)` : null;
  const pieni = stati.filter((n) => n > 0);
  const spazi = capacita === null ? 0 : capacita - m.colpi;
  const daRiempire = stati.some((n) => n < info.colpiCarichino) && info.scorte.some((s) => disponibili(s, ctx.sessione.scorte) > 0);
  const nome = info.carichini[0].nome;
  return h('div', { class: 'riga-munizioni carichini-tavolo' },
    h('span', {}, `${nome}: `, stati.map((n, i) => h('span', { class: `carichino${n ? '' : ' vuoto'}`, title: n ? `${n} colpi` : 'vuoto' }, `${i ? ' · ' : ''}${n}/${info.colpiCarichino}`))),
    h('button', { type: 'button', class: `btn${motivoRotto ? ' con-avviso' : ''}`, spento: !pieni.length ? 'Nessun carichino preparato.' : spazi <= 0 ? 'L’arma è già piena.' : null, title: motivoRotto ?? (`Trasferisce fino a ${C?.per_operazione ?? 6} colpi in 1 AzP, entro gli spazi liberi; il resto rimane nel carichino (A.135)`),
      onclick: () => conAvviso(ctx.azioni.storico, { azione: `usare ${info.carichini[0].nome}`, motivo: motivoRotto, fai: () => ctx.azioni.usaCarichino(a.uid) }) }, `Usa carichino +${Math.min(spazi, Math.max(0, ...pieni)) || 0}`),
    h('button', { type: 'button', class: `btn${motivoRotto ? ' con-avviso' : ''}`, spento: !daRiempire && 'Nessun carichino da riempire, o nessuna munizione compatibile.', title: motivoRotto ?? `Riempie un carichino con le munizioni sciolte compatibili: ${C?.preparazione ?? 'fuori dal combattimento'} (A.135)`,
      onclick: () => conAvviso(ctx.azioni.storico, { azione: `preparare ${info.carichini[0].nome}`, motivo: motivoRotto, fai: () => ctx.azioni.preparaCarichino(a.uid) }) }, 'Prepara'),
    motivoRotto ? h('small', { class: 'nota motivo' }, motivoRotto) : null);
}

/**
 * A.215 (Davide, 30/10/2026): le celle e i pacchi di un'arma. La cella inserita (o «nessuna cella»), le celle tolte con le
 * loro cariche (piene, parziali o vuote: una vuota non si consuma, si ricarica fuori dall'arma con un trasformatore),
 * «Togli la cella» e «Inserisci». Il costo del cambio è quello del manuale (§7.20.5, §7.20.6); per togliere soltanto o
 * inserire in un'arma vuota il manuale non dà un costo a parte (A.243): l'app non lo inventa.
 */
function rigaCelle(ctx, a, info, m, capacita, azioneCella, nome = 'cella') {
  const piMax = piMassimiCella(ctx.dati);
  const dett = celleDettaglio(m, capacita ?? Infinity, piMax);
  const tolte = dett.map((x) => x.cariche);
  const costi = { estrazione: costoOperazione(ctx.dati, 'estrazione', info), inserimento: costoOperazione(ctx.dati, 'inserimento', info), sostituzione: costoOperazione(ctx.dati, 'sostituzione', info) };
  const scelte = [
    // A.245: una cella distrutta (0 PI) non si inserisce; A.250: con almeno una carica è pronta
    ...dett.map((x, indice) => ({ valore: 't:' + indice, cariche: x.cariche, rotta: x.rotta, pi: x.pi, scelta: { da: 'tolta', indice }, vuota: x.cariche === 0,
      testo: (x.cariche ? 'tolt' + (nome === 'pacco' ? 'o ' : 'a ') + x.cariche + '/' + capacita : (nome === 'pacco' ? 'tolto, vuoto 0/' : 'tolta, vuota 0/') + capacita)
        + (x.rotta ? ' · distrutta' : x.pi < piMax ? ' · ' + x.pi + '/' + piMax + ' PI' : '') })).filter((x) => !x.rotta),
    ...(info.scorte ?? []).filter((x) => disponibili(x, ctx.sessione.scorte) > 0).map((x) => ({ valore: 's:' + x.uid, testo: x.nome + (nome === 'pacco' ? ' pieno ' : ' piena ') + capacita + '/' + capacita, scelta: { da: 'scorta', uid: x.uid }, cariche: capacita })),
  ];
  const u = ((ctx.ui.celle ??= {})[a.uid] ??= { scelta: null });
  // proposta: la più carica (come «Cambia»); il giocatore ne può scegliere un'altra
  const scelta = scelte.find((x) => x.valore === u.scelta) ?? (scelte.length ? scelte.reduce((b, x) => (x.cariche > b.cariche ? x : b)) : null);
  const pacco = nome === 'pacco';
  return h('div', { class: 'celle-tavolo' },
    h('div', { class: 'riga-munizioni' },
      m.senzaCella
        ? [h('select', { 'aria-label': 'Cella da inserire in ' + a.nome, disabled: !scelte.length, onchange: (e) => { u.scelta = e.target.value; } },
          scelte.map((x) => h('option', { value: x.valore, selected: scelta?.valore === x.valore }, x.testo))),
        h('button', { type: 'button', class: 'btn', spento: !scelta && `Scegli prima ${pacco ? 'il pacco' : 'la cella'} da inserire.`, title: 'Mette ' + (pacco ? 'il pacco scelto' : 'la cella scelta') + ' nell’arma vuota: ' + costi.inserimento.azione + ' (A.243)', onclick: () => ctx.azioni.inserisciCella(a.uid, scelta.scelta) }, 'Inserisci')]
        : h('button', { type: 'button', class: 'btn', title: (pacco ? 'Toglie il pacco con i getti che ha' : 'Toglie la cella con le cariche che ha') + ': ' + costi.estrazione.azione + ' (A.243), resta con te e si ricarica fuori dall’arma', onclick: () => ctx.azioni.togliCella(a.uid) }, pacco ? 'Togli il pacco' : 'Togli la cella')),
    rigaPiCelle(ctx, a, m, dett, capacita, piMax, pacco, info),
    h('small', { class: 'nota' }, 'Togliere ' + costi.estrazione.azione + ' · inserire ' + costi.inserimento.azione + ' · sostituire, una sola operazione e non la somma dei due, ' + costi.sostituzione.azione + ' (A.243). '
      + (ctx.dati.equipaggiamento.file.munizioni.ricarica.cambio_cella?.ricarica_fuori ?? '')));
}

/**
 * A.245 (Davide, 06/11/2026): ogni cella ha i suoi PI (2). Una cella danneggiata si **separa dalla pila** e si segue da
 * sola; a 0 PI è distrutta e inutilizzabile, esce dalle scorte e la riga va nello storico (non si cancella in silenzio).
 * «Normalmente non riparabile»: il + resta, per il Direttore, ma non è la cosa che l'app propone.
 */
function rigaPiCelle(ctx, a, m, dett, capacita, piMax, pacco, info) {
  const nome = pacco ? 'pacco' : 'cella';
  const pila = (info?.scorte ?? []).filter((x) => disponibili(x, ctx.sessione.scorte) > 0);
  const riga = (chiave, etichetta, cariche, pi, rotta) => h('li', { class: rotta ? 'cella-rotta' : null },
    h('span', {}, etichetta + ' ' + cariche + '/' + capacita + ' · '),
    h('button', { type: 'button', class: 'btn btn-piccolo', spento: pi <= 0 && 'La cella è già a 0 PI.', title: 'Un PI in meno', onclick: () => ctx.azioni.variaPiCella(a.uid, chiave, -1, etichetta + ' ' + cariche + '/' + capacita) }, '−'),
    h('strong', { class: 'pi-cella' }, pi + '/' + piMax + ' PI'),
    h('button', { type: 'button', class: 'btn btn-piccolo', spento: pi >= piMax && (rotta ? 'Una cella distrutta normalmente non si ripara (A.245): lo decide il Direttore.' : 'La cella è già ai PI massimi.'), title: 'Un PI in più', onclick: () => ctx.azioni.variaPiCella(a.uid, chiave, +1, etichetta) }, '+'),
    rotta ? h('span', { class: 'nota motivo' }, ' distrutta: fuori dalle scorte utilizzabili (A.245)') : null);
  const inserita = !m.senzaCella;
  const piDentro = Number.isInteger(m.piCella) ? m.piCella : piMax;
  const righe = [
    ...(inserita ? [riga('inserita', pacco ? 'nel lanciafiamme' : 'nell’arma', Math.min(m.colpi ?? 0, capacita), piDentro, piDentro <= 0)] : []),
    ...dett.map((x, i) => riga(i, pacco ? 'pacco tolto' : 'cella tolta', x.cariche, x.pi, x.rotta)),
  ];
  if (!righe.length && !pila.length) return null;
  return h('div', { class: 'pi-celle' },
    righe.length ? h('ul', { class: 'elenco-pi-celle' }, righe) : null,
    pila.length ? h('p', { class: 'nota riga-munizioni' },
      h('span', {}, 'Nella pila: ' + pila.map((x) => x.nome + ' ×' + disponibili(x, ctx.sessione.scorte)).join(', ') + ' · '),
      h('button', { type: 'button', class: 'btn btn-piccolo', title: (pacco ? 'Un pacco danneggiato esce' : 'Una cella danneggiata esce') + ' dalla pila e si segue da solo, con i suoi PI (A.245)', onclick: () => ctx.azioni.separaCella(a.uid, pila[0].uid, pila[0].nome) }, pacco ? 'Danneggia un pacco' : 'Danneggia una cella')) : null);
}

/** «(15/30)»: i colpi di un caricatore, attuali su massimi (richiesta di Marcello del 03/11). */
export const colpiCaricatore = (n, cap) => `(${n}/${cap})`;

/** I caricatori di scorta raggruppati per colpi, dal più carico: [{ colpi, quanti }]. */
function gruppiScorta(m, cap) {
  const out = [];
  for (const n of caricatoriDiScorta(m, cap)) {
    const g = out.find((x) => x.colpi === n);
    if (g) g.quanti += 1; else out.push({ colpi: n, quanti: 1 });
  }
  return out;
}
const testoScorta = (gruppi, cap) => gruppi.map((g) => colpiCaricatore(g.colpi, cap) + (g.quanti > 1 ? ' ×' + g.quanti : '')).join(' · ');

/**
 * Caricatori che si tolgono e si rimettono (richiesta di Marcello del 03/11, lo stesso modello delle celle della A.215):
 * quelli di scorta con i loro colpi, «Togli il caricatore», «Cambia» o «Inserisci» con quello scelto (anche parziale;
 * 1 AzP, Armamenti 0.74 §7.20.2), e il riempimento di un caricatore solo con N proiettili sciolti, fuori dal combattimento
 * (il tempo il manuale non lo dice: A.244, l'app non lo segna).
 */
function rigaCaricatori(ctx, a, info, m, capacita, azione) {
  const u = ((ctx.ui.caricatori ??= {})[a.uid] ??= { scelta: null, riempi: 'inserito', quanti: null });
  const gruppi = gruppiScorta(m, capacita);
  const dentro = !m.senzaCaricatore;
  const scelta = gruppi.find((g) => g.colpi === u.scelta) ?? gruppi.find((g) => g.colpi > 0) ?? gruppi[0] ?? null;
  const sciolte = (info.scorte ?? []).reduce((s, x) => s + disponibili(x, ctx.sessione.scorte), 0);
  // A.244: si riempiono solo i caricatori ESTRATTI; quello nell'arma va tolto prima
  const daRiempire = gruppi.filter((g) => g.colpi < capacita).map((g) => ({ valore: String(g.colpi), testo: 'di scorta ' + colpiCaricatore(g.colpi, capacita), colpi: g.colpi }));
  const r = daRiempire.find((x) => x.valore === u.riempi) ?? daRiempire[0] ?? null;
  const spazio = r ? Math.min(capacita - r.colpi, sciolte) : 0;
  const quanti = Math.min(Math.max(1, Number(u.quanti) || spazio), spazio);
  const R = ctx.dati.equipaggiamento.file.munizioni.ricarica.riempimento_caricatori ?? {};
  const minuti = minutiRiempimento(quanti, ctx.dati);
  const costi = { estrazione: costoOperazione(ctx.dati, 'estrazione', info), inserimento: costoOperazione(ctx.dati, 'inserimento', info), sostituzione: costoOperazione(ctx.dati, 'sostituzione', info) };
  return h('div', { class: 'caricatori-tavolo' },
    h('p', { class: 'nota riga-munizioni' }, 'Di scorta: ', gruppi.length ? h('strong', {}, testoScorta(gruppi, capacita)) : 'nessuno'),
    h('div', { class: 'riga-munizioni' },
      dentro ? h('button', { type: 'button', class: 'btn', title: 'Toglie il caricatore con i colpi che ha: ' + costi.estrazione.azione + ' (A.249), resta fra quelli di scorta', onclick: () => ctx.azioni.togliCaricatore(a.uid) }, 'Togli il caricatore') : null,
      gruppi.length ? [
        h('select', { 'aria-label': 'Caricatore di scorta da mettere in ' + a.nome, onchange: (e) => { u.scelta = Number(e.target.value); ctx.azioni.ridisegna?.(); } },
          gruppi.map((g) => h('option', { value: String(g.colpi), selected: scelta?.colpi === g.colpi }, colpiCaricatore(g.colpi, capacita) + (g.quanti > 1 ? ' ×' + g.quanti : '')))),
        h('button', { type: 'button', class: 'btn', spento: !scelta ? 'Scegli prima un caricatore.' : !eProntoColpi(scelta.colpi, ctx.dati) ? 'Un caricatore vuoto non è pronto (A.250).' : null,
          title: !scelta ? null
            : (dentro ? 'Sostituzione diretta: fuori il vecchio, dentro il nuovo — ' + costi.sostituzione.azione + ' in tutto, non la somma di togliere e inserire (A.249)' : 'Mette nell’arma il caricatore scelto: ' + costi.inserimento.azione + ' (A.249)')
              + (scelta.colpi < capacita ? '. Un parziale con almeno un colpo è pronto come un pieno (A.250)' : ''),
          onclick: () => (dentro ? ctx.azioni.ricarica(a.uid, scelta.colpi) : ctx.azioni.inserisciCaricatore(a.uid, scelta.colpi)) }, dentro ? 'Cambia con questo' : 'Inserisci'),
      ] : null),
    r && spazio > 0 ? h('div', { class: 'riga-munizioni' },
      h('span', {}, 'Riempi '),
      h('select', { 'aria-label': 'Caricatore da riempire di ' + a.nome, onchange: (e) => { u.riempi = e.target.value; u.quanti = null; ctx.azioni.ridisegna?.(); } },
        daRiempire.map((x) => h('option', { value: x.valore, selected: r.valore === x.valore }, x.testo))),
      h('span', {}, ' con '),
      h('input', { type: 'number', min: '1', max: String(spazio), value: String(quanti), class: 'campo-numero', 'aria-label': 'Proiettili sciolti da mettere nel caricatore di ' + a.nome, onchange: (e) => { u.quanti = Number(e.target.value); ctx.azioni.ridisegna?.(); } }),
      h('button', { type: 'button', class: 'btn', title: 'Mette i proiettili sciolti nel caricatore estratto scelto, ' + (R.quando ?? 'fuori dal combattimento') + ': ' + testoMinuti(minuti),
        onclick: () => { ctx.azioni.riempiCaricatore(a.uid, { quale: Number(r.valore), quanti }); u.quanti = null; } }, 'Metti ' + quanti + (quanti === 1 ? ' proiettile' : ' proiettili') + ' · ' + testoMinuti(minuti)),
      h('small', { class: 'nota' }, ' ' + (R.quando ?? 'fuori dal combattimento') + ': ' + colpiCaricatore(r.colpi, capacita) + ' → ' + colpiCaricatore(r.colpi + quanti, capacita) + '; sciolti ' + sciolte + ' → ' + (sciolte - quanti) + '. Tempo: ' + testoMinuti(minuti) + ' (' + (R.tempo?.testo ?? '1 minuto ogni 50 colpi') + ', A.244).')) : null,
    dentro && m.colpi < capacita ? h('small', { class: 'nota motivo' }, 'Il caricatore nell’arma si riempie solo da estratto: ' + (motivoRiempimento(info, m, ctx.sessione.scorte, { quale: 'inserito' }) ?? '') + '.') : null,
    !sciolte && daRiempire.length ? h('small', { class: 'nota motivo' }, (motivoRiempimento(info, m, ctx.sessione.scorte) ?? '') + '.') : null);
}

/**
 * A.215: «Riempi i caricatori» fuori dal combattimento, «con un'unica operazione», dalle munizioni sciolte compatibili:
 * il caricatore inserito, poi i parziali e i vuoti tolti. Dice quanti colpi si trasferiscono; il tempo il manuale non lo
 * dà (A.244) e l'app non lo inventa.
 */
function rigaRiempi(ctx, a, info, m, capacita) {
  const prova = riempiCaricatori(info, m, ctx.sessione.scorte, ctx.dati);
  const R = ctx.dati.equipaggiamento.file.munizioni.ricarica.riempimento_caricatori ?? {};
  if (!prova) return null;
  const quando = R.quando ?? 'fuori dal combattimento';
  const minuti = prova.minuti ?? minutiRiempimento(prova.trasferiti, ctx.dati);
  return h('div', { class: 'riga-munizioni' },
    h('button', { type: 'button', class: 'btn', title: 'Riempie i caricatori estratti con le munizioni sciolte compatibili, ' + quando + ': ' + prova.trasferiti + ' colpi, ' + testoMinuti(minuti) + ' (A.215, A.244)', onclick: () => ctx.azioni.riempiCaricatori(a.uid) }, 'Riempi i caricatori (+' + prova.trasferiti + ' colpi · ' + testoMinuti(minuti) + ')'),
    h('small', { class: 'nota' }, ' ' + quando + ': dopo, ' + (gruppiScorta(prova.munizione, capacita).length ? 'di scorta ' + testoScorta(gruppiScorta(prova.munizione, capacita), capacita) : 'niente di scorta') + '. Tempo: ' + testoMinuti(minuti) + ' (' + (R.tempo?.testo ?? '1 minuto ogni 50 colpi') + ', A.244).'));
}

/**
 * Modalità tavolo: colpi nel caricatore e, per le armi a distanza, ricarica dalle riserve
 * (Giocatore §5.1.1, Armamenti §7.20.2, src/ricarica.js): caricatori pieni di riserva (+/−),
 * parziali e vuoti tolti, munizioni sciolte o celle dell'inventario. «Ricarica» è disabilitato,
 * con il motivo, se non c'è niente di compatibile. Le altre riserve si contano a mano.
 */
function pannelloMunizioni(ctx, a, { riserveModificabili = true } = {}) {
  // Armamenti §7.20.3: una granata da lancio non ha caricatore; ogni lancio consuma una granata della voce
  if (a.granata) {
    return h('div', { class: 'munizioni-tavolo' }, h('div', { class: 'riga-munizioni' }, h('span', {}, 'Granate ', h('strong', {}, String(a.granata.disponibili ?? a.granata.quantita)), ` / ${a.granata.quantita}`)),
      h('small', { class: 'nota' }, 'Ogni lancio («Attacca!») ne consuma una. La stessa granata si carica nei lanciagranate compatibili (§7.20.3); la quantità si cambia nell’Inventario.'));
  }
  const m = ctx.sessione.munizioni[a.uid] ?? { colpi: 0, riserve: 0 };
  const capacita = a.munizioni?.capacita ?? null;
  // le armi a distanza e, dalla A.215, le armi ravvicinate a cella (le sole ravvicinate con una voce di ricarica)
  const info = ctx.massimi.ricarica?.[a.uid] ?? null;
  const stato = info ? statoRicarica(info, m, ctx.sessione.scorte) : { possibile: capacita !== null && m.colpi < capacita, motivo: null, avviso: null };
  // Azione della ricarica: quella della scheda dell'arma se la dà (Balestre: «1 AzM»), altrimenti 1 AzP (Giocatore §5.1.1);
  // per le celle e i pacchi il costo del manuale (munizioni.json → ricarica.cambio_cella: §7.20.5, §7.20.6)
  const voceArma = (ctx.scelte.equipaggiamento ?? []).find((v) => v.uid === String(a.uid).split(':')[0]);
  const CC = ctx.dati.equipaggiamento.file.munizioni.ricarica.cambio_cella ?? {};
  const cella = info?.modo === 'cella';
  const azioneCella = cella ? (CC.per_unita?.[info?.cella?.unita]?.azione ?? CC.azione ?? '1 AzP') : null;
  const nomeCella = cella ? (CC.per_unita?.[info?.cella?.unita]?.nome ?? 'cella') : null;
  const azioneRicarica = azioneCella ?? (voceArma?.rif ? catalogo(ctx.dati).perRif.get(voceArma.rif)?.ricarica : null) ?? '1 AzP, Giocatore §5.1.1';
  const caricatore = info?.modo === 'caricatore' && Number.isInteger(capacita);
  const pulsante = (campo, d, etichetta) => h('button', {
    type: 'button', class: 'btn-tavolo', spento: (d < 0 && m[campo] <= 0 && `Non c’è niente da togliere: ${etichetta} a 0.`) || (campo === 'colpi' && d > 0 && capacita !== null && m.colpi >= capacita && 'Il caricatore è già pieno.'),
    'aria-label': `${d > 0 ? 'Aggiungi' : 'Togli'} ${Math.abs(d)} ${etichetta} a ${a.nome}`,
    onclick: () => ctx.azioni.munizioni(a.uid, campo, d),
  }, d > 0 ? `+${d}` : `−${-d}`);
  return h('div', { class: 'munizioni-tavolo' },
    h('div', { class: 'riga-munizioni' },
      // 03/11: un caricatore ha sempre i suoi colpi fra parentesi, «(15/30)»
      caricatore ? h('span', {}, m.senzaCaricatore ? 'Nessun caricatore nell’arma' : ['Caricatore inserito ', h('strong', {}, colpiCaricatore(m.colpi, capacita))])
        : h('span', {}, cella ? (m.senzaCella ? `Nessun${nomeCella === 'pacco' ? ' pacco' : 'a cella'} nell’arma` : `${nomeCella === 'pacco' ? 'Pacco' : 'Cella'} inserit${nomeCella === 'pacco' ? 'o' : 'a'}`) : ETICHETTE_MUNIZIONI[a.munizioni?.unita ?? 'colpi'] ?? 'Caricatore', ' ', m.senzaCella ? null : h('strong', {}, String(m.colpi)), capacita !== null && !m.senzaCella ? ` / ${capacita}` : ''),
      pulsante('colpi', -1, 'colpi'),
      capacita !== null && capacita >= 10 ? pulsante('colpi', -5, 'colpi') : null,
      capacita !== null ? h('button', {
        type: 'button', class: `btn${stato.motivo && !stato.pieno ? ' con-avviso' : ''}`,
        // lotto 246: spento solo quando non cambierebbe niente (arma già piena); se l'app non trova le munizioni avvisa,
        // e con «Procedi comunque» si ricarica lo stesso: la compatibilità sta nei dati, e un dato può mancare
        spento: stato.pieno ? (stato.motivo ? `${stato.motivo[0].toUpperCase()}${stato.motivo.slice(1)}.` : 'L’arma è già piena.') : null,
        onclick: () => conAvviso(ctx.azioni.storico, { azione: `ricaricare ${a.nome}`, motivo: stato.possibile ? null : stato.motivo, fai: (forza) => ctx.azioni.ricarica(a.uid, null, forza ? { forza: true } : {}) }),
        title: stato.motivo ?? `${cella ? 'Cambio' : 'Ricarica'} (${azioneRicarica})` },
        info?.singolo ? `Ricarica +${Math.min(info.perOperazione ?? 1, capacita - m.colpi) || info.perOperazione || 1}` : cella ? (m.senzaCella ? `Inserisci ${nomeCella === 'pacco' ? 'il più carico' : 'la più carica'}` : `Cambia ${nomeCella}`) : caricatore && m.senzaCaricatore ? 'Inserisci il più carico' : 'Ricarica') : pulsante('colpi', 1, 'colpi')),
    stato.motivo && capacita !== null && m.colpi < capacita ? h('small', { class: 'motivo', role: 'status' }, `Ricarica: ${stato.motivo}.`) : null,
    // lotto 221: senza compatibilità nei dati l'avviso e la nota in fondo dicevano la stessa cosa: resta la nota, una volta sola
    stato.avviso && info?.modo !== null ? h('small', { class: 'motivo' }, stato.avviso) : null,
    !info || info.modo === null ? h('div', { class: 'riga-munizioni' },
      h('span', {}, 'Riserve ', h('strong', {}, String(m.riserve))),
      riserveModificabili ? [pulsante('riserve', -1, 'riserve'), pulsante('riserve', 1, 'riserve')] : h('small', { class: 'sigla' }, ' (si cambiano nell’Inventario)')) : null,
    // 03/11: i caricatori di scorta con i loro colpi, «Togli», «Cambia con questo» / «Inserisci» e il riempimento parziale
    caricatore ? rigaCaricatori(ctx, a, info, m, capacita, azioneRicarica) : null,
    // A.215: la cella è una cosa che si sposta: quella inserita, quelle tolte con le loro cariche, «Togli» e «Inserisci»
    cella ? rigaCelle(ctx, a, info, m, capacita, azioneCella, nomeCella) : null,
    // A.215: «Riempi i caricatori» fuori dal combattimento, con le munizioni sciolte compatibili
    info?.modo === 'caricatore' ? rigaRiempi(ctx, a, info, m, capacita) : null,
    // A.135: carichini rapidi del tipo dell'arma, con i colpi di ciascuno; «Usa carichino» (1 AzP, fino a 6 colpi entro gli
    // spazi liberi) e «Prepara» (fuori dal combattimento, dalle munizioni sciolte compatibili)
    info?.carichini?.length ? rigaCarichini(ctx, a, info, m, capacita) : null,
    // §7.20.3: un lanciagranate tiene un tipo di granata alla volta; cambiare tipo lo scarica (le granate tornano nell’Inventario)
    info?.granate && info.scorte.length ? h('label', { class: 'riga-munizioni campo-inline' }, h('span', {}, 'Granata caricata '),
      h('select', { 'aria-label': `Granata caricata in ${a.nome}`, onchange: (e) => ctx.azioni.scegliGranata(a.uid, e.target.value) },
        a.granataCaricata && !a.granataCaricata.uid ? h('option', { value: '', selected: true, disabled: true }, `${a.granataCaricata.nome} (di partenza)`) : null,
        info.scorte.map((x) => h('option', { value: x.uid, selected: a.granataCaricata?.uid === x.uid }, `${x.nome} ×${disponibili(x, ctx.sessione.scorte)}`))),
      h('small', { class: 'sigla' }, ' cambiare tipo scarica il lanciatore')) : null,
    info && info.modo !== 'caricatore' && info.modo !== null ? h('p', { class: 'nota riga-munizioni' },
      info.scorte.length ? `${info.modo === 'cella' ? 'Piene di scorta' : 'Munizioni sciolte'}: ${info.scorte.map((x) => `${x.nome} ×${disponibili(x, ctx.sessione.scorte)}`).join(', ')}`
        : `Nessuna ${info.modo === 'cella' ? 'cella' : 'munizione'} compatibile nell’inventario.`) : null,
    h('small', { class: 'nota' }, [
      info?.modo ? `Ricarica: ${info.singolo ? ctx.dati.equipaggiamento.file.munizioni.ricarica.inserimento_singolo?.testo ?? MODI_RICARICA.singolo : MODI_RICARICA[info.modo]}${info.singolo && info.perOperazione > 2 ? ` (tu: ${info.perOperazione}, ${nomeRicaricaMigliore(ctx)})` : ''}.` : null,
      // Ricarica Rapida (Giocatore §8.6.4): una operazione gratuita per Round
      info?.modo && (ctx.tab.scheda.talentiLiberi ?? []).some((t) => (ctx.dati.equipaggiamento.file.munizioni.ricarica.ricarica_rapida?.talenti ?? []).includes(t.id)) ? ctx.dati.equipaggiamento.file.munizioni.ricarica.ricarica_rapida.promemoria : null,
      capacita === null ? 'Nessun caricatore nella scheda dell’arma: contatore libero.' : null,
      a.munizioni?.ricarica ? `Ricarica: ${a.munizioni.ricarica}.` : null,
      a.munizioni?.consumo ? `${a.munizioni.consumo.replace(/^./, (c) => c.toUpperCase())}.` : null,
      a.munizioni?.riferimento ? `Munizione di riferimento: ${a.munizioni.riferimento}.` : null,
      a.munizioni?.unita === 'PM' ? 'Le riserve si contano a mano.'
        : SANITARI.includes(a.munizioni?.unita) ? 'Si consuma all’inizio di ogni tentativo, anche se fallisce. Le ricariche di scorta si contano a mano.'
          : !riservaNonScalata(a, info) ? null : 'Compatibilità delle munizioni non nei dati: «Ricarica» non scala le riserve (caricatori o celle di scorta), che si contano a mano.',
    ].filter(Boolean).join(' ')));
}

// ---------------------------------------------------------------------------
// Contenitori di Chroma (Magia sez. 6; Armamenti §7.5, §7.5.1, §7.10)

const AGGETTIVI_MACRO = { Fisica: 'Fisici', Mentale: 'Mentali', Spirituale: 'Spirituali' };

/** Quali Incantesimi può alimentare un contenitore, dal colore (regole.json → chroma.colori). */
function testoAlimenta(c) {
  if (c.regoleRimandate) return `Chroma ${c.energia} (energia ${c.energiaNome ?? '—'}): regole di impiego rimandate (Magia sez. 6).`;
  // Magia §26.2: le Cariche alimentano soltanto il proprio Artefatto (le armi del §7.5.1, risposta A.18);
  // una Batteria integrata è anche una fonte per gli Incantesimi compatibili
  if (c.integrato && !c.fontePg) return `Cariche, energia ${c.energiaNome}: alimentano soltanto le attivazioni dell’oggetto; non pagano Incantesimi e non si prelevano (Magia §26.2).`;
  if (!c.macrofamiglie.length) return 'Non alimenta Incantesimi.';
  if (c.macrofamiglie.length >= 3) return `Energia ${c.energiaNome}: alimenta Incantesimi di ogni macrofamiglia.`;
  return `Energia ${c.energiaNome}: alimenta Incantesimi ${c.macrofamiglie.map((m) => AGGETTIVI_MACRO[m] ?? m).join(' e ')}.`;
}

/**
 * Riga di un contenitore di Chroma: colore, PM attuali / capacità, barra e +/− manuali. È l'unico
 * controllo che modifica i PM di un cristallo (riquadro Punti Magia e riserva accanto all'arma).
 * A 0 PM il cristallo è «scarico» e conserva colore e capacità (Magia 1.19 §6; la 1.11 lo chiamava «Trasparente»). L'«Esausto neutro» è un altro stato: non si ricarica più. I contenitori non trasportati o non
 * sintonizzati sono in grigio.
 */
function rigaCristallo(ctx, c, { compatto = false, manuale = true } = {}) {
  const chiave = `chroma:${c.uid}`;
  const leggi = () => ctx.sessione.chroma?.[c.uid]?.pmAttuali ?? 0;
  const pm = leggi();
  const esausto = pm === 0;
  const pronto = c.trasportato && c.sintonizzato;
  const pulsanti = [];
  const motivoChroma = (x, d) => (d < 0 ? (x <= 0 || (x + d < -1e-9 && x % 1 > 1e-9) ? `${c.nome} non ha ${c.unita ?? 'PM'} da togliere.` : null) : x >= c.capacita ? `${c.nome} è già al massimo (${c.capacita} ${c.unita ?? 'PM'}).` : null);
  const pulsante = (d) => {
    const el = h('button', {
      // A.252 (06/11/2026): le riserve sono intere; un − che porterebbe sotto zero resta spento, come sempre
      type: 'button', class: 'btn-tavolo', spento: motivoChroma(pm, d),
      'aria-label': `${d > 0 ? 'Aggiungi' : 'Togli'} ${Math.abs(d)} ${c.unita ?? 'PM'} a ${c.nome}`,
      onclick: () => ctx.azioni.chroma(c.uid, d),
    }, d > 0 ? `+${d}` : `−${-d}`);
    pulsanti.push([el, d]);
    return el;
  };
  // Cariche Mistiche (lotto 171): l'unità sta accanto al colore, così non si scambiano per PM; una riserva da convertire lo dice
  const da = ctx.sessione.chroma?.[c.uid]?.daConvertire;
  const stato = (x) => (x === 0 ? `Scarico (colore ${c.energia})` : `Chroma ${c.energia}`) + (c.unita === 'CM' ? ' · Cariche Mistiche (CM)' : '') + (da ? ' · riserva da convertire (A.193)' : '') + (pronto ? '' : c.sintonizzato ? ' · non trasportato' : ' · non sintonizzato');
  const punto = h('span', { class: `chroma-punto chroma-${c.energia.toLowerCase()}${esausto ? ' esausto' : ''}`, 'aria-hidden': 'true' });
  const sigla = h('small', { class: 'sigla' }, ` · ${stato(pm)}`); // nella riga compatta non si disegna: serve solo al valore vivo
  const bm = pulsante(-1);
  const bp = pulsante(1);
  // valore vivo (src/ui/vivi.js): numero, barra, alone e tasti di QUESTA riga si aggiornano; nient'altro si tocca
  registraVivo(chiave, () => {
    const x = leggi();
    punto.className = `chroma-punto chroma-${c.energia.toLowerCase()}${x === 0 ? ' esausto' : ''}`;
    sigla.textContent = ` · ${stato(x)}`;
    for (const [el, d] of pulsanti) spegni(el, motivoChroma(x, d));
  });
  // 27/10 (lotto 129, parte D): «Ricarica dalla Matrice» anche da qui, non solo dalla tab Artefatti — stesso
  // pannello (ricaricaMatriceUi), un solo calcolo; un tocco lo apre o lo richiude, per non allungare la riga.
  const apertaRicarica = c.matrice && (ctx.ui.ricaricaSidebar ??= {})[c.uid];
  return h('div', { class: `riga-cristallo${pronto || compatto ? '' : ' inattivo'}${compatto ? ' compatta' : ''}` },
    h('div', { class: 'cristallo-testa' },
      punto,
      h('span', { class: 'cristallo-nome' }, c.nome, compatto ? null : sigla),
      c.matrice && !compatto ? h('button', {
        type: 'button', class: 'btn btn-piccolo btn-ricarica-matrice', title: 'Ricarica dalla Matrice',
        onclick: () => { ctx.ui.ricaricaSidebar[c.uid] = !apertaRicarica; ctx.azioni.ridisegna(); },
      }, '⚡') : null),
    h('div', { class: 'cristallo-valori' },
      barraRisorsa(ctx, '', pm, c.capacita, { viva: { chiave, leggi }, unita: c.unita === 'CM' ? 'CM' : '' }),
      bm, bp),
    // 19/10: più PM in un colpo solo: «5» o «+5» aggiungono, «-3» tolgono (il tocco da ±1 resta)
    manuale && !compatto ? campoVariazionePm(ctx, c) : null,
    apertaRicarica && !compatto ? ricaricaMatriceUi(ctx, c) : null);
}
/**
 * Campo «±N» accanto ai tocchi da ±1: recuperare 12 PM a tocchi da 1 è una pena. Invio o «Applica»; il valore finale
 * resta nei limiti 0–capacità (src/sessione.js → variaChroma).
 */
function campoVariazionePm(ctx, c) {
  const campo = h('input', {
    type: 'text', inputmode: 'numeric', class: 'campo-variazione-pm', placeholder: '±N', size: 4, maxlength: 4,
    'aria-label': `Aggiungi o togli più PM a ${c.nome}: 5 o +5 aggiunge, -3 toglie`,
    title: '5 o +5: aggiunge 5 PM · -3: toglie 3 PM',
    oninput: () => { campo.className = 'campo-variazione-pm'; campo.removeAttribute?.('aria-invalid'); },
    onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); applica(); } },
  });
  // il fuoco resta nel campo, con il testo selezionato: si scrive subito il valore successivo (20/10/2026, dal tablet vero)
  const tieniFuoco = () => { campo.focus?.(); campo.select?.(); };
  const applica = () => {
    const d = variazioneDaTesto(campo.value);
    if (d === null) { campo.className = 'campo-variazione-pm non-valido'; campo.setAttribute('aria-invalid', 'true'); tieniFuoco(); return; }
    // A.252: le riserve sono intere; questo controllo resta per un file aperto prima dell'arrotondamento
    const ora = ctx.sessione.chroma?.[c.uid]?.pmAttuali ?? 0;
    if (ora + d < -1e-9 && Math.abs(ora - Math.round(ora)) > 1e-9) { campo.className = 'campo-variazione-pm non-valido'; campo.setAttribute('aria-invalid', 'true'); campo.title = `La riserva ha ${numeroRiserva(ora)} ${c.unita ?? 'PM'}: non basta per ${-d}`; tieniFuoco(); return; }
    // variaChroma tiene il valore fra 0 e la capacità; la scheda non si ridisegna (valore vivo)
    ctx.azioni.chroma(c.uid, d);
    tieniFuoco();
  };
  return h('div', { class: 'cristallo-variazione' }, campo,
    // il tocco su «Applica» non deve togliere il fuoco al campo (si chiuderebbe la tastiera e la pagina si sposterebbe)
    h('button', { type: 'button', class: 'btn btn-piccolo', onpointerdown: (e) => e.preventDefault(), onmousedown: (e) => e.preventDefault(), onclick: applica, 'aria-label': `Applica la variazione di PM a ${c.nome}` }, 'Applica'));
}
/** Riserva di Chroma: la riga del cristallo, con la nota su cosa alimenta e come si ricarica. */
function pannelloChroma(ctx, c, { conPulsanti = true } = {}) {
  if (!c) return null;
  const pm = ctx.sessione.chroma?.[c.uid]?.pmAttuali ?? 0;
  return h('div', { class: 'munizioni-tavolo chroma-tavolo' },
    conPulsanti ? rigaCristallo(ctx, c)
      : regioneVivaSe(`chroma:${c.uid}`, () => {
        const x = ctx.sessione.chroma?.[c.uid]?.pmAttuali ?? 0;
        return [h('span', { class: `chroma-punto chroma-${c.energia.toLowerCase()}${x === 0 ? ' esausto' : ''}`, 'aria-hidden': 'true' }),
          x === 0 ? `Scarico (colore ${c.energia}) ` : `Chroma ${c.energia} `, h('strong', {}, numeroRiserva(x)), ` / ${c.capacita} ${c.unita ?? 'PM'}`];
      }, { tag: 'p', classe: 'riga-chroma-viva' }),
    h('small', { class: 'nota' }, [
      testoAlimenta(c),
      notaConversioneCm(ctx.sessione.chroma?.[c.uid]),
      c.unita === 'CM' ? `Cariche Mistiche: non sono PM e non pagano Incantesimi. ${ctx.dati.regole.chroma.cariche_mistiche?.ricarica?.testo ?? ''} «Nuova sessione» e il riposo non le riempiono.` : 'Si ricarica solo con Convertire Potere (Magia sez. 6): «Nuova sessione» e il riposo non la riempiono.',
    ].join(' ')));
}

/**
 * Da dove viene una riserva in CM convertita (A.193) e, dalla A.252, a quanto è salita: il valore di prima resta scritto
 * nel file e si legge qui, sotto il contenitore. Niente da dire per una riserva che non è stata convertita.
 */
function notaConversioneCm(stato) {
  if (!stato) return '';
  const p = stato.prima;
  // il numero da dire è quello a cui è stata arrotondata, non quello di adesso (che intanto si è speso)
  if (p && Number.isFinite(p.cm_esatte)) {
    return ` Convertita da ${p.pmAttuali} PM su ${p.capacita} (A.193): ${numeroRiserva(p.cm_esatte)} CM, arrotondate una volta sola a ${interoRiserva(p.cm_esatte)} (A.252).`;
  }
  if (stato.a252 && Number.isFinite(stato.a252.prima)) {
    return ` Era ${numeroRiserva(stato.a252.prima)}: arrotondata una volta sola a ${interoRiserva(stato.a252.prima)} (A.252).`;
  }
  if (p && p.pmAttuali !== undefined && !stato.daConvertire) return ` Convertita da ${p.pmAttuali} PM (A.193).`;
  return '';
}

/**
 * Attivazione a durata di un Artefatto (Guanti da Combattimento Mistico, Armamenti §7.24): le CM (o i PM) dalla riserva
 * interna e la condizione accesa in una modifica sola; «Termina» la spegne. L'effetto entra in «Attacca!».
 */
/**
 * Attivazione lunga (lotto 173): l'Anello con Rigenerazione 9 (Magia §25.4, configurazione del 02/11/2026). «Avvia» con la
 * riserva piena dell'uso; «3 ore compiute» consuma le CM e avvia la rigenerazione; «Interrotta» non consuma niente.
 */
function attivazioneLungaUi(ctx, x, r, riserva) {
  const al = r?.def?.attivazione_lunga;
  if (!al || !riserva) return null;
  return regioneVivaSe([`chroma:${riserva.uid}`], () => {
    const cm = ctx.sessione.chroma?.[riserva.uid]?.pmAttuali ?? 0;
    const corso = Boolean(ctx.sessione.attivazioniLunghe?.[x.uid]);
    const motivo = x.deposito ? 'nel deposito comune' : !x.sintonizzato ? 'non sintonizzato' : cm + 1e-9 < al.cm ? `la riserva ha ${numeroRiserva(cm)} CM, ne servono ${al.cm}` : null;
    return h('div', { class: 'attivazione-lunga' },
      h('p', {}, h('strong', {}, `${al.nome}: `), `${al.cm} CM dalla riserva interna al completamento di ${al.ore} ore di attivazione continua${al.giorni_dopo ? `, poi ${al.giorni_dopo} giorni di rigenerazione` : ''}. Un'interruzione prima delle ${al.ore} ore non consuma cariche e non dà l'effetto.`),
      al.condizione ? h('p', { class: 'nota' }, al.condizione) : null,
      corso ? h('p', { class: 'nota' }, h('strong', {}, 'In corso'), ` · le ${al.cm} CM si consumano a ${al.ore} ore compiute.`) : null,
      motivo && !corso ? h('p', { class: 'nota motivo' }, `Non si può avviare: ${motivo}.`) : null,
      h('div', { class: 'riga-azioni' }, corso
        ? [h('button', { type: 'button', class: 'btn primario', onclick: () => ctx.azioni.attivazioneLunga('completa', x.uid, al) }, `${al.ore} ore compiute (−${al.cm} CM)`), ' ',
          h('button', { type: 'button', class: 'btn', onclick: () => ctx.azioni.attivazioneLunga('interrompi', x.uid, al) }, 'Interrotta')]
        // lotto 246: avviare non consuma niente (le CM si spendono alla fine): il motivo si legge e si comincia lo stesso
        : h('button', { type: 'button', class: `btn${motivo ? ' con-avviso' : ''}`, title: motivo ?? `Comincia le ${al.ore} ore: le CM si consumano solo alla fine`,
          onclick: () => conAvviso(ctx.azioni.storico, { azione: `avviare ${x.nome}`, motivo, fai: () => ctx.azioni.attivazioneLunga('avvia', x.uid, al) }) }, motivo ? `Avvia comunque (${al.ore} ore)` : `Avvia (${al.ore} ore)`)));
  });
}

function attivazioneArtefattoUi(ctx, x, r, riserva) {
  return regioneVivaSe([`chroma:${riserva?.uid ?? x.uid}`], () => attivazioneArtefattoUiCorpo(ctx, x, r, riserva));
}

function attivazioneArtefattoUiCorpo(ctx, x, r, riserva) {
  const at = r?.def?.attivazione_artefatto;
  if (!at) return null;
  const chiave = `attivazione:${x.uid}`;
  const accesa = (ctx.sessione.condizioniOggetti ?? []).includes(chiave);
  const pm = riserva ? ctx.sessione.chroma?.[riserva.uid]?.pmAttuali ?? 0 : 0;
  const costo = costoRiserva(at);
  const motivo = x.deposito ? 'nel deposito comune' : !x.sintonizzato ? 'non sintonizzato' : !r.attivo ? 'non indossato' : pm < costo.n ? `la riserva ha ${numeroRiserva(pm)} ${costo.unita}, ne servono ${costo.n}` : null;
  // scheda di Lucas 1.0: il Pugno mistico è l'unico +1 VA dei Guanti; nessun bonus sempre attivo
  const effetto = [at.va ? `+${at.va} VA ai pugni` : null, at.natura ? `danno ${at.natura}` : null, at.danno ? `+${at.danno} al danno` : null].filter(Boolean).join(', ');
  return h('div', { class: 'attivazione-infusa' },
    h('p', {}, h('strong', {}, `${at.nome ?? 'Attivazione'}: `), `${testoCosto(costo)} dalla riserva interna, ${at.azione}, ${at.durata}${effetto ? `: ${effetto}` : ''}.`),
    at.condizione ? h('p', { class: 'nota' }, at.condizione) : null,
    accesa ? h('p', { class: 'nota' }, h('strong', {}, 'Attiva'), ` · ${at.attacchi === 'senz_armi' ? 'vale in «Attacca!» senz’armi; ' : ''}dura ${at.durata}. `,
      h('button', { type: 'button', class: 'btn btn-piccolo', onclick: () => ctx.azioni.condizioneOggetto(chiave) }, 'Termina')) : null,
    motivo && !accesa ? h('p', { class: 'nota motivo' }, `Avviso: ${motivo}. Si può attivare comunque.`) : null,
    h('button', { type: 'button', class: `btn${motivo ? ' con-avviso' : ''}`, title: motivo ?? `Scala ${testoCosto(costo)} dalla riserva e accende l’effetto; una nuova attivazione rinnova la durata`,
      onclick: () => conAvviso(ctx.azioni.storico, { azione: `attivare ${x.nome}`, motivo, fai: (forza) => ctx.azioni.attivaArtefatto(x.uid, costo.n, forza) }) }, accesa ? `Rinnova (−${testoCosto(costo)})` : `Attiva (−${testoCosto(costo)})`),
    (r.def.getti_artefatto ?? []).map((g) => gettoArtefattoUi(ctx, x, r, g, pm)));
}

/**
 * Getto di fuoco e Doppio getto dei Guanti (scheda di Lucas 1.0; src/getti-artefatto.js): «Usa» scala le CM dalla riserva
 * interna, poi i dadi del danno (uno per getto) e, per il Doppio getto, la Prova di Potere −2. Avvisa, non blocca.
 */
function gettoArtefattoUi(ctx, x, r, g, pm) {
  const p = pianoGetto(g, ctx.tab.scheda, { pm, sintonizzato: x.sintonizzato, indossato: r.attivo, deposito: x.deposito });
  const motivo = p.motivi.length ? p.motivi.join('; ') : null;
  const ui = ((ctx.ui.getti ??= {})[x.uid] ??= {});
  const usato = ui.ultimo === g.id;
  return h('div', { class: 'getto-artefatto' },
    h('p', {}, h('strong', {}, `${g.nome}: `), `${testoCosto(p.costo)} dalla riserva interna, ${g.azione}${g.mani_libere ? `, ${g.mani_libere === 2 ? 'entrambe le mani libere' : 'una mano libera'}` : ''}${g.prova_potere ? `, Prova di ${g.prova_potere.abilita} ${g.prova_potere.modificatore < 0 ? '−' : '+'}${Math.abs(g.prova_potere.modificatore)} VA` : ', automatico'}. ${p.testo}`),
    h('p', { class: 'nota' }, g.condizione),
    motivo && !usato ? h('p', { class: 'nota motivo' }, `Avviso: ${motivo}. Si può usare comunque.`) : null,
    h('div', { class: 'riga-azioni' },
      h('button', { type: 'button', class: `btn${motivo ? ' con-avviso' : ''}`, title: (g.cm_anche_se_fallisce || g.pm_anche_se_fallisce) ? `Scala ${testoCosto(p.costo)}: si consumano anche se la Prova fallisce` : `Scala ${testoCosto(p.costo)} dalla riserva`,
        onclick: () => conAvviso(ctx.azioni.storico, { azione: `usare ${g.nome}`, motivo, fai: (forza) => { ui.ultimo = g.id; ctx.azioni.usaArtefatto(x.uid, p.costo.n, forza); } }) }, `Usa (−${testoCosto(p.costo)})`),
      usato && p.prova ? h('button', { type: 'button', class: 'btn', onclick: () => apriTiro(ctx, { genere: 'prova', nome: p.prova.nome, va: p.prova.va, note: p.prova.scomposizione }) }, `Tira Potere (VA ${p.prova.va})`) : null,
      usato ? p.danni.map((d, i) => h('button', { type: 'button', class: 'btn', onclick: () => apriTiro(ctx, { genere: 'danno', nome: `${g.nome}${p.danni.length > 1 ? ` (getto ${i + 1})` : ''}: danno`, formula: d }) },
        `Tira il danno${p.danni.length > 1 ? ` ${i + 1}` : ''} ${d}`)) : null),
    usato ? h('p', { class: 'nota' }, `Usato: ${testoCosto(p.costo)} scalati.${(g.cm_anche_se_fallisce || g.pm_anche_se_fallisce) ? ` Le ${p.costo.unita} restano spese anche se la Prova fallisce.` : ''} Fuoco (§5.24): dopo il danno residuo, PS Riflessi con modificatore 0 per evitare Incendiato, una sola per bersaglio e attacco.`) : null);
}

/**
 * Batteria Matrice (Magia §26.4): Matrice d'origine sulla voce e ricarica automatica per le ore passate entro il
 * raggio della Matrice d'origine (2 PM/ora) o di un'altra dello stesso colore (1 PM/ora). La tabella dei
 * Cristalli Matrice (Magia §26.3) è nel tooltip.
 */
function ricaricaMatriceUi(ctx, c) {
  if (!c.matrice) return null;
  const M = ctx.dati.regole.chroma.matrice;
  const C = ctx.dati.regole.chroma.cristalli_matrice;
  const u = (ctx.ui.matrice ??= {})[c.uid] ??= { ore: 1, presso: 'origine' };
  const cambiaOrigine = (testo) => ctx.azioni.equipaggiamento((ctx.scelte.equipaggiamento ?? []).map((v) => {
    if (v.uid !== c.uid) return v;
    const w = { ...v };
    if (testo.trim()) w.matrice = testo.trim(); else delete w.matrice;
    return w;
  }));
  const raggio = (m) => (m >= 1000 ? `${m / 1000} km` : `${m} m`);
  return h('div', { class: 'ricarica-matrice' },
    h('label', { class: 'campo' }, h('span', {}, 'Matrice d’origine'),
      h('input', { type: 'text', value: c.matrice.origine ?? '', placeholder: 'da registrare (Equipaggiamento §10.3)', onchange: (e) => cambiaOrigine(e.target.value) })),
    h('p', { class: 'nota' }, h('strong', {}, 'Ricarica dalla Matrice'), ` (Magia §26.4): ${M.frasi[0]} ${M.frasi[1]} ${M.frasi[2]}`,
      C ? h('span', { class: 'sottolineato-info', title: C.livelli.map((l) => `Livello ${l.livello}: ${l.altezza_m} × ${l.larghezza_m} m, raggio ${raggio(l.raggio_m)}`).join(' · ') }, ' Raggi dei Cristalli Matrice per livello (Magia §26.3): passa il mouse.') : null),
    h('div', { class: 'riga-azioni' },
      h('select', { onchange: (e) => { u.presso = e.target.value; } },
        h('option', { value: 'origine', selected: u.presso === 'origine' }, `presso la Matrice d’origine (${M.pm_ora_origine} PM/ora)`),
        h('option', { value: 'stesso_colore', selected: u.presso === 'stesso_colore' }, `presso un’altra Matrice ${c.energia} (${M.pm_ora_stesso_colore} PM/ora)`)),
      h('input', { type: 'number', min: 1, step: 1, value: u.ore, 'aria-label': 'Ore passate', onchange: (e) => { u.ore = Math.max(1, Math.round(Number(e.target.value) || 1)); } }),
      h('span', {}, ' ore '),
      h('button', { type: 'button', class: 'btn', onclick: () => ctx.azioni.ricaricaMatrice(c.uid, u.ore, u.presso) }, 'Ricarica dalla Matrice')));
}

/** Scheda di un contenitore: nome, colore, PM, sintonizzazione, trasporto. */
function schedaContenitore(ctx, c) {
  return h('article', { class: 'arma-tab contenitore-tab' },
    h('h3', {}, c.nome, h('small', { class: 'sigla' }, c.integrato ? ` · riserva integrata nell’oggetto: ${nomeRiserva(c.riserva, ctx.dati)}, proprietà ${nomeAlimentazione(c.alimentazione, ctx.dati)}` : c.potenza ? ` · ${c.potenza}` : '')),
    h('p', { class: 'nota' },
      c.scheggia ? 'Scheggia instabile: SnT 0, non si sintonizza; ogni prelievo richiede una Prova di Potere di estrazione (Magia §26.5)'
        : c.sintonizzato ? `✔ Sintonizzato (SnT ${c.costo}, §7.10)` : `○ Non sintonizzato (SnT ${c.costo}): senza sintonizzazione non alimenta lanci`,
      ' · ', c.trasportato ? 'trasportato' : c.integrato ? `oggetto ${NOMI_STATI[c.stato]?.toLowerCase() ?? 'non trasportato'}` : 'nello zaino'),
    // vista estesa: la carica viva e, **qui e solo qui**, l'inserimento manuale (lotto 244: nella colonna di sinistra e nel tab Poteri
    // si usano i tastini − e +; chi deve mettere o togliere più PM in un colpo solo viene a questa scheda)
    pannelloChroma(ctx, c, { conPulsanti: false }),
    campoVariazionePm(ctx, c),
    ricaricaMatriceUi(ctx, c));
}

/** Sigla di una modalità di fuoco con il tooltip del §5.10 (regole.json → modalita_di_fuoco). */
function etichettaModalita(ctx, sigla, nomeCatalogo) {
  const m = ctx.dati.regole.modalita_di_fuoco?.[sigla];
  if (!m) return h('span', { class: 'etichetta', title: nomeCatalogo ?? sigla }, sigla);
  const segnoVa = (v) => (v > 0 ? `+${v}` : v < 0 ? `−${-v}` : '0');
  return infoValore(sigla, {
    titolo: `${sigla} · ${m.nome}`,
    sottotitolo: `Manuale del Giocatore ${m.paragrafo}`,
    sezioni: [
      { etichetta: 'Regola', testo: m.regola },
      { etichetta: 'Colpi consumati', testo: String(m.colpi_consumati) },
      { etichetta: 'Azioni', testo: `${m.azioni_principali} ${m.azioni_principali === 1 ? 'Azione Principale' : 'Azioni Principali'}` },
      { etichetta: 'VA', testo: segnoVa(m.modificatore_va) },
      { etichetta: 'Colpi a segno', testo: m.colpi_a_segno },
      m.migliorata ? { etichetta: m.migliorata.talento, testo: m.migliorata.modificatore_va !== undefined ? `VA ${segnoVa(m.migliorata.modificatore_va)}` : `consumo ${m.migliorata.colpi_consumati}` } : null,
      m.note ? { etichetta: 'Note', testo: m.note } : null,
    ].filter(Boolean),
  }, { classe: 'etichetta' });
}

// ---------------------------------------------------------------------------
// Magia

/**
 * Tab Poteri (docs/layout-sd.md, pezzo 4), per tutti i personaggi: la Magia com'è (PM, contenitori,
 * valori di lancio, incantesimi, «Lancia!»); senza accesso alla magia un riquadro con la riga del
 * manuale (regole.json → poteri.nessuno). Poi gli Artefatti con poteri, in sola lettura, e le sezioni
 * future chiuse (regole.json → poteri.in_arrivo).
 */
function tabPoteri(ctx, d) {
  const p = ctx.dati.regole.poteri ?? {};
  const risorse = sezioneRisorseInteriori(ctx);
  // i dati del foglio Poteri esistono anche con le sole Tecniche (conMagia: false): la Magia solo se c'è
  if (d && d.conMagia === false) d = null;
  return [
    riquadroCircostanze(ctx),
    ...(d ? tabMagia(ctx, d) : elencoUnificato(ctx, null, { vuoto: false }).length ? elencoUnificato(ctx, null, { vuoto: false }) : risorse || (ctx.tab.scheda.incantesimi?.aMano?.length ?? 0) || incantesimiDaOggetti({ voci: ctx.scelte.equipaggiamento ?? [], scheda: ctx.tab.scheda }, ctx.dati).length ? [] : [h('section', { class: 'riquadro nessun-potere' }, h('h2', {}, 'Nessun potere'), p.nessuno ? h('p', { class: 'nota' }, p.nessuno) : null)]),
    // Risorse Interiori (Giocatore §8.9; richiesta di Davide del 02/10): le Tecniche con «Attiva»
    risorse,
    sezioneStoricoScelte(ctx),
    sezioneProprietaDaOggetti(ctx),
    sezioneIncantesimiAMano(ctx),
    // senza la magia propria (nessuna tab Magia) gli incantesimi lanciati da un oggetto hanno comunque i loro «in corso»
    !d && incantesimiInCorso(ctx.sessione).length ? riquadroIncantesimiInCorso(ctx) : null,
    sezioneDaArtefatti(ctx),
    // lotto 242: le riserve esterne in fondo, dopo i poteri (solo con la magia propria, come prima)
    d ? sezioneRiserveEsterne(ctx) : null,
    // 19/10: tabella di consultazione del recupero dei PM, richiudibile e chiusa (sola lettura), per chi ha una riserva di PM
    ctx.massimi.pm ? tabellaRecuperoPm(ctx) : null,
    ...(p.in_arrivo ?? []).map((x) => dettagliRicordati(`in-arrivo:${x.nome}`, { class: 'sezione-tab in-arrivo' },
      h('summary', {}, h('h2', {}, x.nome)), h('p', { class: 'nota' }, x.nota))),
  ];
}

/**
 * «Incantesimi aggiunti a mano» (Poteri, 20/10/2026): un incantesimo del catalogo, scelto per nome, fuori dalle quote
 * normali — un maestro, un ritrovamento, una concessione del Direttore — e il modo di toglierlo. Resta segnato da dove
 * viene («Aggiunto a mano» o «Concesso dal Direttore») con la data, e si lancia come un conosciuto («Lancia!»). Non
 * conta nelle quote di Classe né nei liberi dell'avanzamento e il passaggio di livello non lo tocca
 * (src/incantesimi-a-mano.js). L'app avvisa se il livello base supera il massimo del personaggio, ma non blocca.
 * Dal PC del Direttore (modalità master) l'origine proposta è «Concesso dal Direttore» e la modifica entra nel
 * registro delle modifiche del master; sempre, una riga va nello storico del personaggio.
 */
function sezioneIncantesimiAMano(ctx) {
  const sc = ctx.tab.scheda.incantesimi ?? null;
  const lista = sc?.aMano ?? [];
  // 27/10 (lotto 131): la scelta è un id, non un testo. Si cerca → si tocca l'incantesimo → si vede quale è → si conferma.
  // Il campo di ricerca NON ridisegna la scheda (perdeva il clic su «Aggiungi»): aggiorna solo l'elenco dei risultati.
  const u = (ctx.ui.incantesimoAMano ??= { cerca: '', id: null, origine: ctx.master ? 'direttore' : 'a_mano', tipo: null, concessione: '', nota: '', aperto: false, errore: null, esito: null, sostituisce: null });
  const daClassificare = lista.filter((x) => x.tipo === 'da_classificare');
  const contesto = { livelloMassimo: sc?.livelloMassimo ?? 0, accesso: !!sc?.scalaPotere };
  const scelto = incantesimoPerId(u.id, ctx.dati);
  const avvisoScelto = scelto ? avvisoLivelloAMano(scelto, contesto) : null;
  const attuali = ctx.scelte.incantesimiAMano ?? [];
  const sost = u.sostituisce;
  // A.188: la sostituzione di un incantesimo di un livello segue le regole (quote, famiglie, livello massimo); il Direttore può forzare
  const verifica = sost && scelto ? ctx.azioni.provaSostituzioneIncantesimo?.(sost.livello, sost.nome, scelto.nome) ?? null : null;
  const fuoriRegole = !!verifica && !verifica.ok && !verifica.duplicato;
  const sostituisci = (forza) => {
    const prima = { ...u };
    Object.assign(u, { cerca: '', id: null, nota: '', errore: null, sostituisce: null, esito: `Sostituito: ${sost.nome} con ${scelto.nome}${forza ? ' (forzato)' : ''}` });
    if (!ctx.azioni.sostituisciIncantesimoLivello(sost.livello, sost.nome, scelto.nome, { forza })) { Object.assign(u, prima, { errore: `${scelto.nome} è già fra gli incantesimi del personaggio.` }); ctx.azioni.ridisegna(); }
  };
  const aggiungi = () => {
    if (!scelto) { u.errore = 'Prima cerca e tocca l’incantesimo che vuoi.'; ctx.azioni.ridisegna(); return; }
    // A.176: l'app chiede sempre quale dei due è (appreso o solo annotato); la sostituzione di un incantesimo di un livello non lo chiede
    if (!sost && !u.tipo) { u.errore = 'Dì se l’incantesimo è appreso o solo annotato.'; ctx.azioni.ridisegna(); return; }
    if (sost) {
      if (!fuoriRegole) return sostituisci(false);
      if (!ctx.master) { u.errore = `Le regole non ammettono questa sostituzione: ${verifica.motivo}. La può forzare il Direttore.`; ctx.azioni.ridisegna(); return; }
      return conMotivoMaster(ctx, { titolo: `Forzare la sostituzione di ${sost.nome}?`, testo: `Le regole non la ammettono: ${verifica.motivo}. L’app avvisa e non blocca: se la vuoi lo stesso, resta nel registro del master e nello storico come forzata.`, conferma: 'Forza la sostituzione' }, () => sostituisci(true));
    }
    // A.211: «appreso» lo conferma solo il Direttore; dal giocatore diventa un annotato con la richiesta di conferma
    const richiede = !ctx.master && u.tipo === 'appreso';
    const nuova = aggiungiIncantesimoAMano(attuali, scelto.id, { origine: u.origine, nota: u.nota, tipo: richiede ? 'annotato' : u.tipo, ...(richiede ? { richiesta: true } : {}), ...(ctx.master && u.concessione.trim() ? { concessione: u.concessione } : {}) }, ctx.dati);
    if (!nuova) { u.errore = `${scelto.nome} è già fra quelli aggiunti a mano.`; ctx.azioni.ridisegna(); return; }
    const x = nuova.find((y) => y.nome === scelto.nome);
    Object.assign(u, { cerca: '', id: null, nota: '', concessione: '', tipo: null, errore: null, esito: richiede ? `Aggiunto come annotato: ${scelto.nome}. Hai chiesto al Direttore di confermarlo come appreso.` : `Aggiunto come ${u.tipo === 'appreso' ? 'appreso' : 'solo annotato'}: ${scelto.nome}` });
    ctx.azioni.incantesimiAMano(nuova, rigaRegistroAMano('aggiunto', x, ctx.dati));
  };
  const rigaRisultato = (i) => h('button', {
    type: 'button', role: 'option', class: `btn risultato-incantesimo${u.id === i.id ? ' scelto' : ''}`, 'aria-pressed': String(u.id === i.id), 'data-id': i.id,
    onclick: () => { u.id = i.id; u.errore = null; u.esito = null; ctx.azioni.ridisegna(); },
  }, h('strong', {}, i.nome), h('small', { class: 'sigla' }, ` ${i.macrofamiglia} · ${i.specializzazione} · liv. base ${i.livello_base}`));
  const risultati = h('div', { class: 'risultati-incantesimi', role: 'listbox', 'aria-label': 'Incantesimi trovati' });
  const popola = () => {
    const trovati = cercaIncantesimi(u.cerca, ctx.dati);
    svuota(risultati, trovati.length ? trovati.map(rigaRisultato) : (u.cerca.trim() ? h('p', { class: 'nota' }, `Nessun incantesimo con «${u.cerca.trim()}».`) : null));
  };
  popola();
  return h('details', {
    class: 'sezione-tab incantesimi-a-mano', open: u.aperto || undefined,
    ontoggle: (e) => { u.aperto = e.target.open; },
  },
  h('summary', {}, h('h2', {}, 'Aggiungi un incantesimo a mano'), lista.length ? h('span', { class: 'sigla' }, ` · ${lista.length} già aggiunt${lista.length === 1 ? 'o' : 'i'}, nell’elenco con la loro etichetta`) : null,
    daClassificare.length ? h('span', { class: 'etichetta-da-classificare' }, ` · ${daClassificare.length} da classificare`) : null),
  h('div', { class: 'corpo-consulta' },
    h('p', { class: 'nota' }, 'Un incantesimo fuori dall’avanzamento (un maestro, un ritrovamento, una concessione del Direttore). Va detto se è APPRESO (conta come conosciuto) o SOLO ANNOTATO (una pergamena, un testo, un Artefatto: non è appreso e non si lancia). Va nell’elenco con la sua etichetta; «Togli» è nella sua scheda. Non conta nelle quote né nei liberi e il passaggio di livello non lo toglie. L’app avvisa se il livello è alto, ma non blocca.'),
    daClassificare.length ? h('p', { class: 'nota motivo', role: 'status' }, `${daClassificare.length} incantesimi aggiunti prima della distinzione sono «da classificare»: ${ctx.master ? 'scegli per ciascuno, nella sua scheda, «Segna come appreso» o «Segna come solo annotato».' : 'lo dice il Direttore dalla sua scheda; nel frattempo restano com’erano e non contano come conosciuti.'}`) : null,
    u.esito ? h('p', { class: 'nota esito-aggiunta', role: 'status' }, h('strong', {}, u.esito)) : null,
    sost ? h('p', { class: 'nota motivo' }, `Stai sostituendo ${sost.nome} (${sost.livello}° livello). `, h('button', { type: 'button', class: 'btn btn-piccolo', onclick: () => { u.sostituisce = null; ctx.azioni.ridisegna(); } }, 'Lascia stare')) : null,
    h('div', { class: 'aggiungi-a-mano' },
      h('label', { class: 'campo' }, h('span', {}, 'Cerca un incantesimo del catalogo'),
        h('input', {
          type: 'search', value: u.cerca, placeholder: 'es. Esorcizzare', autocomplete: 'off', 'aria-label': 'Cerca l’incantesimo da aggiungere',
          oninput: (e) => { u.cerca = e.target.value; u.errore = null; popola(); },
        })),
      risultati,
      scelto ? h('p', { class: 'nota scelta-incantesimo', role: 'status' }, h('strong', {}, `Hai scelto: ${scelto.nome}`), ` (${scelto.macrofamiglia} · ${scelto.specializzazione} · liv. base ${scelto.livello_base})`) : h('p', { class: 'nota' }, 'Nessun incantesimo scelto: cerca e tocca quello che vuoi.'),
      sost ? null : h('div', { class: 'scelta-pulsanti', role: 'group', 'aria-label': 'Come l’ha avuto' }, origini(ctx.dati).map((o) => h('button', {
        type: 'button', class: `btn scelta-btn${u.origine === o.id ? ' scelta' : ''}`, 'aria-pressed': String(u.origine === o.id), onclick: () => { u.origine = o.id; ctx.azioni.ridisegna(); },
      }, o.nome))),
      // A.176: il tipo è obbligatorio e non ha un valore di partenza: l'app chiede, non decide
      sost ? null : h('div', { class: 'scelta-pulsanti', role: 'group', 'aria-label': 'Appreso o solo annotato' }, tipiAMano(ctx.dati).map((t) => h('button', {
        type: 'button', class: `btn scelta-btn${u.tipo === t.id ? ' scelta' : ''}`, 'aria-pressed': String(u.tipo === t.id), title: t.frase, onclick: () => { u.tipo = t.id; u.errore = null; ctx.azioni.ridisegna(); },
      }, t.id === 'appreso' && !ctx.master ? ctx.dati.regole.incantesimi_a_mano.richiesta?.bottone_giocatore ?? t.nome : t.nome))),
      sost ? null : h('p', { class: 'nota' }, u.tipo ? fraseTipo(!ctx.master && u.tipo === 'appreso' ? { tipo: 'annotato', richiesta: true } : { tipo: u.tipo }, ctx.dati) : 'Scegli: appreso o solo annotato.'),
      !sost && ctx.master ? h('label', { class: 'campo' }, h('span', {}, 'Concessione speciale (solo il Direttore; facoltativa): come si lancia, con quale Abilità, con quali PM, con quali limiti'),
        h('input', { type: 'text', maxlength: ctx.dati.regole.incantesimi_a_mano.concessione_max, value: u.concessione, placeholder: 'es. con Artefatti VA, 2 PM della Pietra, una volta al giorno', oninput: (e) => { u.concessione = e.target.value; } })) : null,
      sost ? null : h('label', { class: 'campo' }, h('span', {}, 'Nota (facoltativa)'),
        h('input', { type: 'text', maxlength: 160, value: u.nota, placeholder: 'es. insegnato dal maestro Oshi', oninput: (e) => { u.nota = e.target.value; } })),
      fuoriRegole ? h('p', { class: 'nota motivo', role: 'status' }, `Non ammessa dalle regole: ${verifica.motivo}.${ctx.master ? ' Come Direttore puoi forzarla.' : ''}`) : null,
      !sost && avvisoScelto ? h('p', { class: 'nota motivo' }, `Avviso: ${avvisoScelto}`) : null,
      !sost && u.tipo === 'appreso' && !contesto.accesso && !(ctx.master && u.concessione.trim()) ? h('p', { class: 'nota motivo' }, 'Avviso: il personaggio non ha accesso alla magia: l’incantesimo conta come conosciuto ma resta annotato e non lanciabile (A.176).') : null,
      u.errore ? h('p', { class: 'nota motivo', role: 'alert' }, u.errore) : null,
      h('button', { type: 'button', class: `btn primario${avvisoScelto || fuoriRegole ? ' con-avviso' : ''}`, onclick: aggiungi, spento: !scelto ? 'Prima scegli un incantesimo.' : (fuoriRegole && !ctx.master) ? verifica.motivo : null, title: fuoriRegole ? verifica.motivo : avvisoScelto ?? (scelto ? `Aggiunge ${scelto.nome}` : null) },
        scelto ? `${sost ? (fuoriRegole ? (ctx.master ? 'Forza la sostituzione con' : 'Non ammessa:') : 'Sostituisci con') : avvisoScelto ? 'Aggiungi comunque' : 'Aggiungi'} ${scelto.nome}` : 'Aggiungi'))));
}

/**
 * Elenco unico degli incantesimi della tab Poteri (20/10/2026, prova di Marcello: un posto solo dove guardare): gli
 * incantesimi conosciuti, quelli aggiunti a mano («(Aggiunto)») e quelli che arrivano da un oggetto («(Artefatto)»,
 * «(Pergamena)»), tutti sotto la loro macrofamiglia e specializzazione, con lo stesso aspetto e lo stesso «Lancia!».
 * Origine, data e nota stanno nella scheda e nel suggerimento dell'etichetta. I conti non cambiano: «conosciuti / quota»
 * conta solo i conosciuti e le quote non vedono gli altri (src/incantesimi-a-mano.js, src/incantesimi-artefatti.js).
 * @param d dati del foglio Poteri (con le macrofamiglie dei conosciuti e degli aggiunti), o null senza la magia propria
 * @param vuoto se mostrare «Nessun incantesimo scelto» quando non c'è nulla
 */
/** Gli incantesimi della pagina, per macrofamiglia e specializzazione, nell'ordine in cui si leggono (elenco e indice). */
function gruppiIncantesimi(ctx, d) {
  const oggetti = incantesimiDaOggetti({ voci: ctx.scelte.equipaggiamento ?? [], scheda: ctx.tab.scheda }, ctx.dati).filter((e) => e.origine !== 'proprieta');
  const noti = d?.macrofamiglie ?? [];
  const gruppi = ctx.dati.incantesimi.macrofamiglie.map((m) => ({
    nome: m.nome,
    specializzazioni: m.specializzazioni.map((sp) => ({
      nome: sp,
      noti: noti.find((x) => x.nome === m.nome)?.specializzazioni.find((y) => y.nome === sp)?.incantesimi ?? [],
      oggetti: oggetti.filter((e) => { const inc = incantesimoDiOggetto(e, ctx.dati); return inc?.macrofamiglia === m.nome && inc?.specializzazione === sp; }),
    })).filter((s) => s.noti.length || s.oggetti.length),
  })).filter((m) => m.specializzazioni.length);
  return gruppi;
}

function elencoUnificato(ctx, d, { vuoto = true } = {}) {
  const gruppi = gruppiIncantesimi(ctx, d);
  if (!gruppi.length) return vuoto ? [sezione('Incantesimi', h('p', { class: 'vuoto' }, 'Nessun incantesimo scelto.'))] : [];
  return gruppi.map((mf) => sezione(mf.nome,
    mf.specializzazioni.map((sp) => h('div', { class: 'incantesimi-griglia' },
      h('h3', { class: 'spec' }, sp.nome),
      sp.noti.map((i) => articoloIncantesimo(ctx, i, mf.nome)),
      sp.oggetti.map((e) => regioneVivaSe(['pmAttuali', `chroma:${e.riserva?.uid ?? e.uid}`], () => schedaDaOggetto(ctx, e)))))));
}

/** L'identificativo della scheda di un incantesimo nella pagina, per il salto dall'indice (lotto 242). */
export const idIncantesimo = (nome) => `incantesimo-${String(nome).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;

/** I PM del livello base di un incantesimo del catalogo (la prima riga della sua tabella), o null se la scheda non li dà. */
export function pmLivelloBase(inc) {
  const v = inc?.versioni ?? [];
  const riga = v.find((x) => Number(x.Livello) === inc.livello_base) ?? v[0];
  const n = Number.parseInt(String(riga?.PM ?? ''), 10);
  return Number.isFinite(n) ? n : null;
}

/**
 * Lotto 242 (ritocco 2, visto al tavolo da Marcello): nel riquadro «Incantesimi» in cima alla tab (quello del conteggio dei
 * conosciuti), un indice con nome e PM del livello base (dal lotto 243 in ordine alfabetico, una voce per riga); sta nello spazio che il riquadro ha già
 * (è alto quanto i Punti Magia accanto), così si vede appena si apre la tab e non aggiunge altezza; un tocco sul nome porta la scheda di quell'incantesimo in cima a quello che si vede,
 * sotto le fasce ferme in alto (`scroll-margin-top` in css/style.css). Lucas e Dimitri ne hanno 21 e 20: si scorreva per trovarli.
 * È un indice, non una seconda scheda: più nomi per riga. Con un incantesimo solo non serve.
 */
function indiceIncantesimi(ctx, gruppi) {
  // lotto 243: una voce per riga, nome a sinistra e PM a destra; il CSS le mette su due colonne se il riquadro è abbastanza largo.
  // lotto 245: raggruppate per tipo (prima i rossi, poi i blu, poi i verdi, src/indice-incantesimi.js), in ordine alfabetico dentro ogni gruppo;
  // il gruppo si riconosce da un pallino del suo colore davanti al nome (0 px di altezza) e da un piccolo stacco fra un gruppo e l'altro;
  // ogni gruppo è un blocco che non si spezza fra due colonne.
  const tutte = gruppi.flatMap((mf) => mf.specializzazioni.flatMap((sp) => sp.noti.map((i) => ({ nome: i.nome, macro: mf.nome }))));
  const blocchi = gruppiIndiceIncantesimi(tutte, ctx.dati.regole?.chroma?.colori);
  const totale = blocchi.reduce((n, b) => n + b.voci.length, 0);
  if (totale < 2) return null;
  const doc = () => globalThis.document;
  const scheda = (nome) => doc()?.getElementById?.(idIncantesimo(nome)) ?? null;
  const salta = (nome, bottone) => {
    const el = scheda(nome);
    // una scheda che non c'è: l'indice non finge. La voce diventa non cliccabile e si vede (mai un tocco che non porta da nessuna parte)
    if (!el) { bottone?.setAttribute?.('disabled', ''); bottone?.setAttribute?.('class', `${bottone.getAttribute?.('class') ?? ''} senza-scheda`); return; }
    el.scrollIntoView?.({ block: 'start', behavior: 'smooth' });
  };
  return h('nav', { class: 'indice-incantesimi', 'aria-label': `Indice degli incantesimi conosciuti (${totale}), per tipo e in ordine alfabetico` },
    h('div', { class: 'indice-voci' }, blocchi.map((b) => h('ul', { class: 'gruppo-indice', 'data-tipo': b.macro, 'aria-label': b.colore ? `${b.colore} · ${b.macro}` : b.macro }, b.voci.map((v) => {
      v = { ...v, colore: b.colore };
      const inc = ctx.dati.incantesimi.incantesimi.find((x) => x.nome === v.nome);
      const pm = pmLivelloBase(inc);
      const pmTesto = pm !== null ? h('span', { class: 'sigla' }, `${pm} PM`) : null;
      // il tipo, a parole nel suggerimento («Rosso · Fisica»): il pallino è solo colore, e il colore non basta da solo
      const tipo = v.colore ? `${v.colore} · ${v.macro}` : v.macro;
      const pallino = h('span', { class: 'pallino-tipo', 'aria-hidden': 'true', title: tipo });
      const classe = classeMacrofamiglia(v.macro);
      // senza una scheda nel catalogo non c'è dove saltare: la voce c'è ma non è un pulsante, e lo dice
      if (!inc) return h('li', { class: `${classe} senza-scheda`, 'data-tipo': v.macro },
        h('span', { class: 'link-indice senza-scheda', title: `${v.nome}: nessuna scheda nel catalogo da raggiungere` }, pallino, h('span', { class: 'nome-indice' }, v.nome), pmTesto));
      return h('li', { class: classe, 'data-tipo': v.macro },
        h('button', { type: 'button', class: 'link-indice', title: `Vai a ${v.nome} (${tipo})`, onclick: (e) => salta(v.nome, e?.currentTarget ?? e?.target ?? null) },
          pallino, h('span', { class: 'nome-indice' }, v.nome), pmTesto));
    })))));
}

/**
 * Da dove viene ogni incantesimo imparato ai livelli (lotto 131, parte D): quelli che apre un Talento (Incrementare
 * Incantesimi, Usufruitore di Magia) o un aumento di quota, con il livello. { nome: { livello, da } }.
 */
function originiIncantesimiLivelli(ctx) {
  const out = {};
  (ctx.livelli ?? []).forEach((v, i) => {
    const n = i + 2;
    for (const nome of Array.isArray(v?.incantesimi) ? v.incantesimi : []) {
      const talenti = [v.talentoLibero, v.maestria].filter(Boolean).map((t) => ctx.dati.talenti_liberi.talenti.find((x) => x.id === t.id)).filter((d) => d?.effetti?.incantesimi);
      out[nome] = { livello: n, da: talenti.length ? talenti.map((d) => d.nome).join(' e ') : v.grado?.classe ? `Grado di ${v.grado.classe}` : null };
    }
  });
  return out;
}

/** «Togli» di un incantesimo aggiunto a mano: conferma, poi l'azione (con la riga nel registro). */
async function chiediTogliAMano(ctx, x) {
  const ok = await chiedi({ titolo: `Togli ${x.nome}`, testo: `${x.nome} (${x.origine.toLowerCase()} il ${dataLeggibile(x.quando)}) esce dagli incantesimi del personaggio. Non cambia le quote di Classe.`, si: 'Togli', no: 'Lascia' });
  if (!ok) return;
  const nuova = togliIncantesimoAMano(ctx.scelte.incantesimiAMano ?? [], x.nome);
  if (nuova) ctx.azioni.incantesimiAMano(nuova, rigaRegistroAMano('tolto', { nome: x.nome, origine: (ctx.scelte.incantesimiAMano ?? []).find((y) => y.nome === x.nome)?.origine ?? 'a_mano', quando: x.quando }, ctx.dati));
}

/**
 * «Togli» di un incantesimo di Classe (27/10, lotto 129, parte C): ogni giocatore può togliere, in qualunque
 * momento, anche gli incantesimi scelti alla creazione o a un livello, non solo quelli aggiunti a mano — conferma
 * semplice, poi la scelta del personaggio cambia (le quote restano un avviso, mai un blocco).
 */
async function chiediTogliIncantesimoScelto(ctx, nome) {
  const ok = await chiedi({ titolo: `Togli ${nome}`, testo: `${nome} esce dagli incantesimi del personaggio.`, si: 'Togli', no: 'Lascia' });
  if (ok) ctx.azioni.togliIncantesimoScelto(nome);
}

/**
 * A.211: il giocatore chiede al Direttore di confermare come appreso un incantesimo annotato, o ritira la richiesta.
 * Il server accetta solo questo (src/incantesimi-a-mano.js → controllaAManoDaTablet): il tipo resta «annotato».
 */
function richiestaDalGiocatore(ctx, nome, agg) {
  const attuali = ctx.scelte.incantesimiAMano ?? [];
  const chiede = !agg.richiesta;
  const cambia = () => {
    const nuova = attuali.map((x) => (x.nome !== nome ? x : (({ richiesta: _r, ...resto }) => (chiede ? { ...resto, richiesta: true } : resto))(x)));
    ctx.azioni.incantesimiAMano(nuova, null);
  };
  return h('div', { class: 'riga-azioni' }, h('button', { type: 'button', class: 'btn btn-piccolo', onclick: cambia,
    title: chiede ? 'Il Direttore lo conferma come appreso, o lo lascia annotato' : 'Resta solo annotato' }, chiede ? 'Chiedi al Direttore: appreso' : 'Ritira la richiesta'));
}

/**
 * A.176: i pulsanti del Direttore sulla scheda di un incantesimo aggiunto a mano — appreso o solo annotato (anche per
 * quelli «da classificare») e la concessione speciale, con la riga nello storico e nel registro del master.
 */
function classificaDalMaster(ctx, nome, agg) {
  const attuali = ctx.scelte.incantesimiAMano ?? [];
  const cambia = (tipo, extra = {}) => {
    const nuova = classificaIncantesimoAMano(attuali, nome, tipo, extra, ctx.dati);
    if (!nuova) return;
    ctx.azioni.incantesimiAMano(nuova, rigaRegistroAMano('classificato', nuova.find((y) => y.nome === nome), ctx.dati));
  };
  const concedi = async () => {
    const testo = await chiediTesto({ titolo: `Concessione speciale: ${nome}`, etichetta: 'Come si lancia, con quale Abilità, con quali PM, con quali limiti', valore: agg.concessione ?? '', conferma: 'Concedi', massimo: ctx.dati.regole.incantesimi_a_mano.concessione_max });
    if (testo) cambia(tipoAMano(agg), { concessione: testo });
  };
  const btn = (testo, onclick, titolo, attivo = false) => h('button', { type: 'button', class: `btn btn-piccolo${attivo ? ' scelta' : ''}`, 'aria-pressed': attivo ? 'true' : undefined, title: titolo, onclick }, testo);
  const t = tipoAMano(agg);
  return h('div', { class: 'riga-azioni classifica-master', role: 'group', 'aria-label': `Classifica ${nome} (Direttore)` },
    btn('Segna come appreso', () => cambia('appreso'), fraseTipo({ tipo: 'appreso' }, ctx.dati), t === 'appreso'),
    btn('Segna come solo annotato', () => cambia('annotato'), fraseTipo({ tipo: 'annotato' }, ctx.dati), t === 'annotato'),
    // la concessione si dà dopo aver classificato l'incantesimo: il Direttore sceglie prima appreso o annotato
    t === 'da_classificare' ? null : btn(agg.concessione ? 'Cambia la concessione speciale' : 'Concessione speciale…', concedi, 'Il Direttore dice espressamente come si lancia, con quale Abilità, con quali PM e con quali limiti'),
    agg.concessione ? btn('Togli la concessione', () => cambia(t, { concessione: '' }), 'Torna alle regole normali') : null);
}

/** La scheda di un incantesimo nell'elenco: conosciuto, oppure aggiunto a mano (`i.aggiunto`: origine, data, nota, avviso). */
function articoloIncantesimo(ctx, i, nomeMacro) {
  const agg = i.aggiunto ?? null;
  // lotto 244: chiusa, la scheda dice tre cose — come si chiama, quanto costa (PM del livello base), che cosa fa (l'effetto del 243). Il resto
  // (da dove viene, Rituale e PM utilizzabili, regole di lancio, tabella dei livelli) sta in una parte che si apre, con una chiave
  // (lotto 186). Restano sempre visibili le note che dicono che una regola la applica il tavolo o che qualcosa non torna: il segno ⚑
  // dell'edizione, gli avvisi e lo stato degli incantesimi aggiunti a mano. Nasconderle fa cercare un guasto che non c'è.
  const incCatalogo = ctx.dati.incantesimi.incantesimi.find((x) => x.nome === i.nome);
  const costoBase = pmLivelloBase(incCatalogo);
  const rigaEdizione = incCatalogo ? rigaProvenienzaIncantesimo(incCatalogo, edizioneCorrenteIncantesimi(ctx.dati.incantesimi), motivoIndietro(ctx.dati.incantesimi, incCatalogo)) : null;
  const dalLivello = agg ? null : originiIncantesimiLivelli(ctx)[i.nome] ?? null;
  return h('article', { class: `incantesimo-scheda ${classeMacrofamiglia(nomeMacro)}${agg ? ' incantesimo-a-mano' : ''}`, id: idIncantesimo(i.nome) },
    h('div', { class: 'arma-testa' },
      h('h4', {}, info('incantesimo', i.nome),
        agg ? h('small', { class: `etichetta-origine tipo-${agg.tipo ?? 'da_classificare'}`, title: `${agg.etichetta ?? 'Aggiunto'} · ${agg.origine} il ${dataLeggibile(agg.quando)}${agg.nota ? ` · ${agg.nota}` : ''} · fuori dalle quote di Classe` }, ` ${agg.segno ?? '(Aggiunto)'}`) : null,
        ' ', pallini(i.livelloBase), ' ', etichettaMacro(nomeMacro), costoBase === null ? null : h('span', { class: 'sigla costo-incantesimo' }, ` · ${costoBase} PM`)),
      (() => {
        // senza versioni accessibili il pulsante resta, disabilitato con il motivo (mai un pulsante muto)
        const inc = ctx.dati.incantesimi.incantesimi.find((x) => x.nome === i.nome);
        const st = inc ? statoPulsanteLancio(inc, ctx.tab.scheda, ctx.dati) : { disabilitato: true, motivo: 'incantesimo non più nel catalogo' };
        // A.176: un incantesimo solo annotato (o appreso senza accesso alla magia) non si lancia: il pulsante resta, spento, con il motivo
        const nonLanciabile = agg && agg.lancio && !agg.lancio.lanciabile;
        // N2: senza versioni accessibili (livello, Ritualista) il pannello si apre lo stesso, con l'avviso; fermo solo senza dati
        return h('button', { type: 'button', class: `btn primario btn-attacca${st.disabilitato || nonLanciabile ? ' con-avviso' : ''}`, spento: !inc ? 'Incantesimo non più nel catalogo.' : !(inc.versioni ?? []).length ? (st.motivo ?? 'Nessuna versione lanciabile con quello che hai.') : nonLanciabile ? agg.lancio.motivo : null, title: nonLanciabile ? agg.lancio.motivo : st.motivo,
          onclick: () => { ctx.ui.lancio = { nome: i.nome, passo: 0 }; ctx.azioni.ridisegna(); } }, 'Lancia!');
      })(),
      agg
        ? h('button', { type: 'button', class: 'btn btn-piccolo', title: 'Toglie l’incantesimo dalla scheda (non cambia le quote)', onclick: () => chiediTogliAMano(ctx, { nome: i.nome, origine: agg.origine, quando: agg.quando }) }, 'Togli')
        : [dalLivello ? h('button', { type: 'button', class: 'btn btn-piccolo', title: 'Lo sostituisce con un altro incantesimo', onclick: () => { Object.assign(ctx.ui.incantesimoAMano ??= {}, { sostituisce: { nome: i.nome, livello: dalLivello.livello }, aperto: true, cerca: '', id: null, esito: null, errore: null }); ctx.azioni.ridisegna(); } }, 'Sostituisci') : null,
          h('button', { type: 'button', class: 'btn btn-piccolo', title: 'Toglie l’incantesimo dal personaggio', onclick: () => chiediTogliIncantesimoScelto(ctx, i.nome) }, 'Togli')]),
    // lotto 243: l'effetto per primo e in evidenza (il campo `descrizione` intero, mai una frase scelta per posizione); senza un effetto
    // affidabile nei dati niente evidenza. Le regole di lancio (intestazione e Lancio) vengono dopo.
    effettoIncantesimo(i) ? h('div', { class: 'effetto-incantesimo', role: 'note' }, h('strong', { class: 'etichetta-effetto' }, 'Effetto'), h('p', {}, effettoIncantesimo(i))) : null,
    // sempre visibili, a scheda chiusa: ⚑ dell'edizione, stato e avvisi degli aggiunti a mano
    rigaEdizione ? h('p', { class: 'nota edizione-indietro', role: 'note' }, '⚑ ', rigaEdizione) : null,
    agg ? h('p', { class: 'piccolo origine-aggiunto' }, h('strong', {}, agg.etichetta ?? agg.origine), ` · ${agg.origine} il ${dataLeggibile(agg.quando)}`, agg.nota ? ` · ${agg.nota}` : '', ' · fuori dalle quote di Classe.') : null,
    agg?.frase ? h('p', { class: 'piccolo' }, agg.frase) : null,
    agg?.concessione ? h('p', { class: 'piccolo concessione-speciale' }, h('strong', {}, 'Concessione speciale del Direttore: '), agg.concessione) : null,
    agg && agg.lancio && !agg.lancio.lanciabile ? h('p', { class: 'nota motivo', role: 'status' }, `Non si lancia: ${agg.lancio.motivo}`) : null,
    agg && ctx.master ? classificaDalMaster(ctx, i.nome, agg) : null,
    agg && !ctx.master && tipoAMano(agg) === 'annotato' ? richiestaDalGiocatore(ctx, i.nome, agg) : null,
    agg?.avviso ? h('p', { class: 'nota motivo' }, `Avviso: ${agg.avviso}`) : null,
    dettagliRicordati(`incantesimo:${i.nome}`, { class: 'incantesimo-regole' },
      h('summary', {}, `Regole di lancio e livelli · livello base ${i.livelloBase} · scheda ${i.scheda}`),
      dalLivello ? h('p', { class: 'piccolo origine-aggiunto' }, h('strong', {}, dalLivello.da ? `Da ${dalLivello.da}` : 'Imparato'), ` al ${dalLivello.livello}° livello.`) : null,
      i.intestazione ? h('p', { class: 'piccolo' }, i.intestazione) : null,
      i.lancio ? h('p', { class: 'piccolo' }, i.lancio) : null,
      i.righe.length ? h('div', { class: 'tabella-scorre' }, h('table', { class: 'tabella compatta' },
        h('thead', {}, h('tr', {}, i.colonne.map((c) => h('th', {}, c)))),
        h('tbody', {}, i.righe.map((r) => h('tr', {}, r.map((v) => h('td', {}, v)))))))
        : h('p', { class: 'nota' }, `Tabella non disponibile: Manuale della Magia, scheda ${i.scheda}.`)));
}

/**
 * La scheda di un incantesimo che arriva da un oggetto, nell'elenco unico: «(Artefatto)», «(Pergamena)» o «(Consumabile)»
 * accanto al nome, l'oggetto nel suggerimento e nella riga sotto. Il «Lancia!» apre il pannello dell'oggetto (src/ui/lancio.js).
 */
function schedaDaOggetto(ctx, e) {
  const rotti = new Set(ctx.tab.scheda.equipaggiamento?.rotti ?? []);
  const inc = incantesimoDiOggetto(e, ctx.dati);
  const a = attivazioneOggetto(e, { sessione: ctx.sessione, inScontro: !!ctx.roundScontro, rotti }, ctx.dati);
  const riga = (inc?.versioni ?? []).find((v) => livelloVersione(v) === e.livello) ?? null;
  const consumabile = e.origine === 'consumabile';
  const etichetta = consumabile ? (/pergamena/i.test(e.oggetto) ? '(Pergamena)' : '(Consumabile)') : '(Artefatto)';
  return h('article', { class: `incantesimo-scheda ${classeMacrofamiglia(inc?.macrofamiglia)} incantesimo-da-oggetto` },
    h('div', { class: 'arma-testa' },
      h('h4', {}, info('incantesimo', e.incantesimo), h('small', { class: 'etichetta-origine', title: `Da ${e.oggetto}: legato all’oggetto, non è un incantesimo conosciuto` }, ` ${etichetta}`), ' ',
        inc ? etichettaMacro(inc.macrofamiglia) : null,
        h('span', { class: 'sigla' }, ` · livello ${e.livello} · da ${e.oggetto}${consumabile ? ` (× ${e.quantita})` : ''}`)),
      h('button', {
        type: 'button', class: `btn primario btn-attacca${a?.motivo || !riga ? ' con-avviso' : ''}`, title: a?.motivo ?? (!riga ? `Manca la riga del livello ${e.livello} per questo oggetto nei dati: si lancia lo stesso (senza scalare PM) e il Direttore lo legge nel diario.` : null),
        onclick: () => { ctx.ui.lancio = { nome: e.incantesimo, passo: 0, da: e.chiave }; ctx.azioni.ridisegna(); },
      }, 'Lancia!')),
    // lotto 243: anche la scheda di un incantesimo che arriva da un oggetto ha l'effetto per primo (lo stesso campo, lo stesso criterio)
    effettoIncantesimo(inc) ? h('div', { class: 'effetto-incantesimo', role: 'note' }, h('strong', { class: 'etichetta-effetto' }, 'Effetto'), h('p', {}, effettoIncantesimo(inc))) : null,
    h('p', { class: 'piccolo' }, consumabile
      ? `Consumabile: ${a.pm} PM sigillati (non sono PM tuoi) · ${a.tempo} · si consuma al completamento (Magia §27.1).`
      : `${a?.pm ?? '—'} PM ${a?.universale ? 'dalla riserva e, se non bastano, personali' : 'dalla riserva interna'} · ${a?.tempo ?? '—'} · senza Prova di Potere (Magia §24.2).`),
    a?.motivo ? h('p', { class: 'nota motivo' }, `Avviso: ${a.motivo}. Si può lanciare comunque.`) : null,
    riga ? h('div', { class: 'tabella-scorre' }, h('table', { class: 'tabella compatta' },
      h('thead', {}, h('tr', {}, Object.keys(riga).map((c) => h('th', {}, c)))),
      h('tbody', {}, h('tr', {}, Object.values(riga).map((v) => h('td', {}, String(v))))))) : h('p', { class: 'nota motivo' }, `La scheda di ${e.incantesimo} non ha la versione di livello ${e.livello}.`));
}

/**
 * Proprietà attive degli oggetti che i manuali non legano a un Incantesimo (Guanti da Combattimento Mistico, Magia
 * §26.6.2, Armamenti §7.24; A.175): non sono nell'elenco degli incantesimi, hanno la loro attivazione.
 */
function sezioneProprietaDaOggetti(ctx) {
  const elenco = incantesimiDaOggetti({ voci: ctx.scelte.equipaggiamento ?? [], scheda: ctx.tab.scheda }, ctx.dati).filter((e) => e.origine === 'proprieta');
  if (!elenco.length) return null;
  const cat = catalogo(ctx.dati);
  const st = ctx.tab.scheda.equipaggiamento?.sintonizzazione;
  const contenitori = ctx.tab.scheda.equipaggiamento?.contenitori ?? [];
  return sezione('Proprietà attive degli oggetti',
    h('div', { class: 'incantesimi-griglia' }, elenco.map((e) => {
      const x = st?.artefatti.find((y) => y.uid === e.uid);
      const r = risolvi((ctx.scelte.equipaggiamento ?? []).find((v) => v.uid === e.uid), cat);
      return h('article', { class: 'incantesimo-scheda macro-oggetto' },
        h('div', { class: 'arma-testa' }, h('h4', {}, e.oggetto, h('span', { class: 'sigla' }, ' · proprietà attiva (nessun Incantesimo)'))),
        x ? attivazioneArtefattoUi(ctx, x, r, contenitori.find((c) => c.uid === e.uid && c.integrato)) : null);
    })));
}

/**
 * «Da artefatti» (Poteri): gli Artefatti con un potere, cioè un'attivazione (§7.1.4) o una riserva
 * di Chroma integrata (§7.5.1). Sola lettura: sintonizzazione e riserve si gestiscono nella tab
 * Artefatti. Nulla se il personaggio non ne ha.
 */
function sezioneDaArtefatti(ctx) {
  const st = ctx.tab.scheda.equipaggiamento?.sintonizzazione;
  if (!st) return null;
  const cat = catalogo(ctx.dati);
  const perUid = new Map((ctx.scelte.equipaggiamento ?? []).map((v) => [v.uid, risolvi(v, cat)]));
  const conPotere = st.artefatti.map((x) => ({ x, r: perUid.get(x.uid) })).filter(({ r }) => r?.def?.attivazione || infoArtefattoVoce(r, ctx.dati)?.contenitore?.integrato || infusiDi(infoArtefattoVoce(r, ctx.dati)).length);
  const contenitori = ctx.tab.scheda.equipaggiamento?.contenitori ?? [];
  if (!conPotere.length) return null;
  return sezione('Da artefatti',
    h('ul', { class: 'elenco-da-artefatti' }, conPotere.map(({ x, r }) => {
      const at = r.def?.attivazione;
      const ris = infoArtefattoVoce(r, ctx.dati)?.contenitore;
      return h('li', {},
        h('strong', {}, x.nome), h('small', { class: 'sigla' }, ` · ${x.sintonizzato ? 'sintonizzato' : 'non sintonizzato'}${r.deposito ? ' · nel deposito comune' : ''}`),
        at ? h('p', { class: 'nota' }, `Attivazione: +${at.danno_extra} ${at.natura}${at.anche ? ` e ${at.anche}` : ''} al danno del colpo (§7.1.4)${at.sintonizzazione ? `, Sintonizzazione ${at.sintonizzazione}` : ''}.`) : null,
        // lotto 254 (rif. 07): CM o PM secondo il contenitore; «undefined PM» era quello che si leggeva prima
        ris ? h('p', { class: 'nota' }, `Riserva integrata di Chroma ${ris.energia}, ${testoCapacita(ris)}: ${nomeRiserva(ris.riserva ?? ctx.dati.regole.chroma.riserve?.integrata_predefinita, ctx.dati)}, proprietà ${nomeAlimentazione(ris.alimentazione ?? ctx.dati.regole.chroma.riserve?.proprieta_predefinita, ctx.dati)} (Magia §26.2).`) : null,
        attivazioneInfusaUi(ctx, x, r, contenitori.find((c) => c.uid === x.uid && c.integrato), { conPulsante: false }));
    })),
    h('p', { class: 'nota' }, 'Sola lettura: sintonizzazione e riserve si gestiscono nella tab Artefatti.'));
}

/**
 * Tab Artefatti (docs/layout-sd.md, pezzo 4): la gestione degli Artefatti Mistici posseduti. In testa
 * la sintonizzazione (§7.10: capacità per Gradi complessivi, bonus del Talento, cosa occupa quanto);
 * poi una scheda per Artefatto con stato nell'Inventario, «Sintonizzato» (non nel deposito comune),
 * potenza e costo, effetti con la provenienza (VA e danno dell'arma in mano, AR della protezione
 * indossata, attivazione, riserva integrata); infine le riserve di Chroma a sé. Acquisto e possesso
 * restano nell'Inventario. Stesso motore di prima (calcolaEquipaggiamento → sintonizzazione, contenitori).
 */
function tabArtefatti(ctx) {
  const eq = ctx.tab.scheda.equipaggiamento;
  const st = eq?.sintonizzazione;
  const cons = consumabiliScheda(ctx);
  if (!st) {
    // Magia §27: i Consumabili (e «Crea consumabile») ci sono anche senza Artefatti da sintonizzare
    return [cons.length ? null : h('section', { class: 'riquadro nessun-potere' }, h('h2', {}, 'Nessun Artefatto'),
      h('p', { class: 'nota' }, 'Gli Artefatti Mistici si acquistano e si tengono nella tab Inventario (sezione «Artefatti, cristalli e contenitori di Chroma»); qui si gestiscono sintonizzazione, attivazioni e riserve (Armamenti §7.5, §7.10).')),
      sezioneConsumabili(ctx, cons), sezioneProgetti(ctx)];
  }
  const rs = regoleSintonizzazione(ctx.dati);
  const cat = catalogo(ctx.dati);
  const perUid = new Map((ctx.scelte.equipaggiamento ?? []).map((v) => [v.uid, risolvi(v, cat)]));
  const base = (uid) => String(uid).split(':')[0];
  const sintonizza = (uid, si) => ctx.azioni.equipaggiamento((ctx.scelte.equipaggiamento ?? []).map((v) => {
    if (v.uid !== uid) return v;
    const w = { ...v };
    if (si) w.sintonizzato = true; else delete w.sintonizzato;
    return w;
  }));
  const contenitori = eq.contenitori ?? [];
  const esterni = contenitori.filter((c) => !c.integrato);
  const nf = (n) => n.toLocaleString('it-IT');
  /** A.256: la riga del prezzo nella scheda di un Artefatto. null quando non c'è niente da dire. */
  const rigaPrezzoArtefatto = (c, def) => {
    // lotto 254 (rif. 03): un oggetto che non è in vendita non ha un «Prezzo»: ha un valore indicativo, detto
    // una volta sola nella forma di `etichettaValore` (prima: «Prezzo: 7.500 cr · valore indicativo di un pezzo
    // unico: non si compra dal catalogo»).
    const val = etichettaValore(def);
    if (val?.indicativo) return h('p', { class: 'nota' }, h('strong', {}, `${val.etichetta}: `), h('span', { title: val.titolo }, val.valore));
    const pz = prezzoArtefatto(def, c.dati, { numero: nf });
    // A.265: un pezzo unico può avere un valore indicativo scritto nel manuale (la CyberArma, 7.500 cr): si legge,
    // e la riga dice che è un valore e non un listino.
    if (pz.unico && pz.cr === null) return h('p', { class: 'nota' }, h('strong', {}, 'Prezzo: '), h('span', { title: def._nota_unico ?? '' }, 'esemplare unico o reliquia, senza prezzo di catalogo (A.256)'));
    if (pz.cr === null) return pz.motivo ? h('p', { class: 'nota' }, h('strong', {}, 'Prezzo: '), pz.motivo) : null;
    return h('p', { class: 'nota' }, h('strong', {}, 'Prezzo: '),
      `${nf(pz.cr)} cr`,
      pz.unico ? h('span', { title: def._nota_unico ?? '' }, ' · valore indicativo di un pezzo unico: non si compra dal catalogo (A.265)') : null,
      // A.261: i prezzi di catalogo si prendono scritti dal manuale e la formula li verifica. Dove non torna, la
      // riga lo dice: è un'ambiguità dichiarata (Pietra della Vigilanza, Guanti da Combattimento Mistico).
      pz.verifica && !pz.verifica.torna ? h('span', { class: 'nota motivo', title: `La formula del §24.3 darebbe ${pz.verifica.conto}. Il prezzo scritto nel manuale resta quello (A.261).` }, ` · scritto nel manuale; la formula darebbe ${nf(pz.verifica.calcolato)} cr`)
        : pz.verifica ? h('span', { title: `A.261: il prezzo è quello scritto nel manuale, e la formula del §24.3 lo ritrova — ${pz.verifica.conto}` }, ' · dal manuale, confermato dalla formula')
        : pz.fonte === 'A.256' ? h('span', { title: `A.256: ${pz.conto}` }, ' · prezzo di vendita calcolato (A.256)')
        : pz.vendita !== null && pz.vendita !== pz.catalogo ? h('span', { title: `A.256: ${pz.conto}` }, ` · vendita calcolata ${nf(pz.vendita)} cr (A.256)`) : null,
      pz.rarita ? h('span', { class: 'sigla' }, ` · rarità ${pz.rarita}`) : null,
      h('span', { class: 'nota', title: pz.nota ?? '' }, pz.reperibilita ? ` · REP ${pz.reperibilita}` : ' · reperibilità non indicata'));
  };
  const scheda = (x) => {
    const r = perUid.get(x.uid);
    const def = r?.def;
    const arma = (eq.armi ?? []).find((a) => base(a.uid) === x.uid && !a.moduloDi);
    const prot = (eq.protezioni ?? []).find((p) => base(p.uid) === x.uid);
    const riserva = contenitori.find((c) => c.uid === x.uid && c.integrato);
    return h('article', { class: `arma-tab artefatto-scheda${x.sintonizzato ? ' sintonizzato' : ''}${x.deposito ? ' in-deposito' : ''}` },
      h('div', { class: 'arma-testa' },
        h('h3', {}, def ? info('oggetto', def.rif, x.nome) : x.nome, h('small', { class: 'sigla' }, ` · ${x.tipologia ?? 'Artefatto'}${x.potenza ? ` · ${x.potenza}` : ''}`))),
      h('p', { class: 'nota' }, `Nell’Inventario: ${NOMI_STATI[r?.voce.stato] ?? 'con sé'}. SnT ${x.costo}.`),
      // A.256 (Davide, 06/11/2026): prezzo di vendita = costruzione × 3 × coefficiente di rarità, ai 50 cr per
      // eccesso; un pezzo unico o una reliquia non ha prezzo di catalogo. Rarità e reperibilità restano separate.
      def ? rigaPrezzoArtefatto(ctx, def) : null,
      // §7.10: con sole proprietà passive SnT 0, nessuna sintonizzazione; Magia §26.5: Schegge instabili SnT 0
      !x.sintonizzabile ? h('p', { class: 'nota' }, def?.artefatto?.scheggia ? 'Scheggia instabile: SnT 0, non si sintonizza; estrarre PM richiede una Prova di Potere (Magia §26.5).' : 'Sole proprietà passive: SnT 0, si usano senza sintonizzazione (Armamenti §7.10).')
        : h('label', { class: `stato-tavolo${x.sintonizzato ? ' attivo' : ''}`, title: x.deposito ? 'Nel deposito comune la Sintonizzazione resta e occupa la capacità; togli la spunta per interromperla (A.59). Una batteria depositata non alimenta.' : null },
          h('input', { type: 'checkbox', checked: x.sintonizzato, onchange: (e) => sintonizza(x.uid, e.target.checked) }),
          h('span', {}, h('strong', {}, 'Sintonizzato'), h('small', {}, ` · SnT ${x.costo}${x.deposito ? ' · nel deposito comune: occupa la capacità, non alimenta' : ''}`))),
      // A.291 (lotto 225): Pietra di Luna intera — colore scelto alla sintonizzazione, promemoria dei 7 giorni, conferma del Direttore
      def && eUnaPietra(def) ? pietraDiLunaUi(ctx, x, r) : null,
      // effetti con la provenienza, dove entrano: l'arma in mano, la protezione indossata
      arma ? h('p', { class: 'valore-tavolo' }, h('span', {}, 'VA per colpire '),
        valoreEffettivo(`VA per colpire (${arma.nome})`, arma.vaEffettivo ?? arma.va, arma.vaDaRegole ?? arma.va, arma.scomposizione, { pillola: true, provenienza: arma.provenienza }),
        h('span', { class: 'sigla' }, ' · danno '), dannoConProvenienza(arma, testoDanno(arma.danno))) : null,
      prot && prot.tipo !== 'elmetto' ? h('p', {}, h('span', { class: 'sigla' }, 'AR '), h('strong', {}, testoAr(prot.ar))) : null,
      def?.attivazione ? h('p', { class: 'nota', title: 'Proprietà a carica: si dichiara prima della Prova per colpire (§7.1.4)' },
        h('strong', {}, 'Attivazione: '), `+${def.attivazione.danno_extra} ${def.attivazione.natura}${def.attivazione.anche ? ` e ${def.attivazione.anche}` : ''} al danno del colpo`) : null,
      !arma && !prot && (r?.tipo === 'arma_ravvicinata' || r?.tipo === 'arma_distanza' || ['armatura', 'scudo'].includes(r?.tipo))
        ? h('p', { class: 'nota' }, 'Non è in mano né indossato: i suoi effetti non contano ora.') : null,
      // lotto 261: l'arma che si attiva (CyberArma) è la stessa dell'Inventario e del Combattimento, non una copia
      arma?.usoPerClasse ? h('p', { class: 'nota attivazione-artefatti' }, h('strong', {}, 'Lama'), attivazioneArmaUi(ctx, arma)) : null,
      attivazioneInfusaUi(ctx, x, r, riserva, { conPulsante: true }),
      attivazioneArtefattoUi(ctx, x, r, riserva),
      attivazioneLungaUi(ctx, x, r, riserva),
      riserva ? pannelloChroma(ctx, riserva, { conPulsanti: true }) : null);
  };
  // S24 (11/10/2026): la Sintonizzazione in una riga; il «?» dice quali Artefatti impegnano i punti e da dove viene la capacità
  const sn = sintesiSintonizzazione(st);
  const capacita = `Capacità per ${st.gradi} Grad${st.gradi === 1 ? 'o' : 'i'} complessiv${st.gradi === 1 ? 'o' : 'i'}: ${rs.capacita_per_gradi[st.gradi - 1]}${st.talento ? `, +${rs.talento.bonus} da ${st.talento}` : ''}${st.umanita ? `, ${segno(st.umanita)} per l’Umanità (tab Cibernetica)` : ''}.`;
  // S25: gli oggetti in due colonne, «Addosso» e «Zaino e Deposito», come nell'Inventario
  const dueColonne = (lista, rendi) => h('div', { class: 'artefatti-colonne' }, inColonne(lista, (x) => perUid.get(base(x.uid))).map((c) => h('div', { class: `colonna-artefatti ${c.id}`, 'aria-label': c.titolo },
    h('h3', { class: 'titolo-colonna', title: c.nota }, c.titolo, h('small', { class: 'sigla' }, ` (${c.voci.length})`)),
    c.voci.length ? c.voci.map(rendi) : h('p', { class: 'vuoto' }, 'Niente.'))));
  return [
    h('p', { class: `riga-sintonizzazione${sn.oltre ? ' oltre' : ''}` },
      h('span', { class: 'etichetta-testata' }, 'Sintonizzazione'), h('strong', {}, sn.testo),
      infoValore('?', {
        titolo: `Sintonizzazione: ${sn.testo}`, sottotitolo: 'Armamenti §7.10',
        provenienza: st.provenienza ?? null,
        sezioni: [
          { etichetta: 'Impegnano i punti', testo: sn.impegnano.length ? sn.impegnano.map((x) => x.testo).join('\n') : 'Nessun Artefatto sintonizzato.' },
          sn.liberi.length ? { etichetta: 'Non sintonizzati', testo: sn.liberi.map((x) => `${x.nome}: SnT ${x.costo}`).join('\n') } : null,
          { testo: capacita },
        ].filter(Boolean),
      }, { classe: 'info-gradi' }),
      sn.oltre ? h('span', { class: 'avviso-carico' }, ' Oltre la capacità: il personaggio sceglie quali sintonizzazioni interrompere (§7.10).') : null),
    sezione('Artefatti posseduti', dueColonne(st.artefatti, scheda)),
    esterni.length ? sezione('Riserve di Chroma',
      h('p', { class: 'nota' }, 'Cristalli, batterie e contenitori: i PM si modificano anche nel riquadro Punti Magia. Un contenitore alimenta un lancio se trasportato, sintonizzato e compatibile (Magia sez. 6).'),
      dueColonne(esterni, (c) => schedaContenitore(ctx, c))) : null,
    sezioneConsumabili(ctx, cons),
    sezioneProgetti(ctx),
  ];
}

/**
 * Pietra di Luna intera (Magia §26.8, A.291). Il colore si sceglie alla sintonizzazione e si registra sulla voce (`pietra.colore`): da
 * lì la pietra funziona come una Batteria Mistica di quel colore. Il promemoria dei 7 giorni è sempre scritto; la scadenza la conferma
 * soltanto il Direttore (in modalità master) e solo allora la pietra si svuota e torna neutra: l'app non la applica da sola.
 */
function pietraDiLunaUi(ctx, x, r) {
  const voce = r?.voce;
  if (!voce) return null;
  const colore = colorePietra(voce);
  const imposta = (nuovo) => ctx.azioni.equipaggiamento((ctx.scelte.equipaggiamento ?? []).map((v) => {
    if (v.uid !== voce.uid) return v;
    const { pietra: _p, ...resto } = v;
    return nuovo ? { ...resto, pietra: { ...(_p?.ultimoContatto ? { ultimoContatto: _p.ultimoContatto } : {}), colore: nuovo } } : resto;
  }));
  const sostituisciVoce = (nuova) => ctx.azioni.equipaggiamento((ctx.scelte.equipaggiamento ?? []).map((v) => (v.uid === voce.uid ? nuova : v)));
  const vincolo = statoVincolo(voce, ctx.calendario);
  const bloccato = x.sintonizzato === true && !!colore;
  return h('div', { class: 'pietra-di-luna' },
    h('label', { class: 'campo-inline', title: 'Alla sintonizzazione il possessore sceglie il colore: la scelta prevale su quello dell’oasi (Magia §26.8). Il Viola non rientra in questa procedura.' },
      h('strong', {}, 'Colore: '),
      h('select', { 'aria-label': `Colore di ${x.nome}`, disabled: bloccato, onchange: (e) => imposta(e.target.value || null) },
        h('option', { value: '', selected: !colore }, 'neutra (nessun colore)'),
        COLORI_PIETRA.map((c) => h('option', { value: c, selected: colore === c }, c === 'Bianco' ? 'Bianco Universale' : c))),
      bloccato ? h('small', { class: 'nota' }, ' · scelto alla sintonizzazione: cambia solo se il vincolo scade') : null),
    h('p', { class: 'nota' }, colore ? `Funziona come una Batteria Mistica ${colore === 'Bianco' ? 'Bianca (Universale)' : colore}${x.sintonizzato ? '' : ' quando è sintonizzata'}.` : 'Neutra e attiva: senza colore non ha una riserva. Scegli il colore alla sintonizzazione.'),
    h('p', { class: 'nota promemoria-vincolo', role: 'note' }, h('strong', {}, 'Promemoria: '), PROMEMORIA_VINCOLO),
    // A.298 (lotto 228): data dell'ultimo contatto (facoltativa) e avviso «Verifica il vincolo» — l'avviso non tocca la pietra
    colore ? contattoPietra(ctx, voce, vincolo, sostituisciVoce) : null,
    ctx.master && colore ? h('button', { type: 'button', class: 'btn btn-piccolo', title: 'Solo il Direttore: dopo 7 giorni di gioco consecutivi senza contatto la pietra si svuota e torna neutra',
      onclick: async () => {
        const ok = await chiedi({ titolo: 'Conferma la scadenza del vincolo', testo: `La Pietra «${x.nome}» (${colore}) si svuota e torna neutra: i PM residui si disperdono e la sintonizzazione si interrompe. Lo confermi solo se sono passati 7 giorni di gioco consecutivi senza contatto con il possessore.`, si: 'Confermo: il vincolo è scaduto', no: 'Annulla', pericolo: true });
        if (ok) ctx.master.scadenzaPietra(voce.uid);
      } }, 'Conferma la scadenza del vincolo…') : null);
}

/** A.298: «Ultimo contatto» della pietra. Il Direttore lo registra; tutti lo leggono; l'avviso è solo per il Direttore e non modifica la pietra. */
function contattoPietra(ctx, voce, vincolo, sostituisciVoce) {
  const it = (iso) => (iso ? iso.split('-').reverse().join('/') : '');
  const errore = h('small', { class: 'motivo', role: 'alert' });
  const campo = ctx.master ? h('input', { type: 'date', 'aria-label': 'Data dell’ultimo contatto', value: voce.pietra?.ultimoContatto ?? '', class: 'campo-data' }) : null;
  const registra = ctx.master ? h('button', { type: 'button', class: 'btn btn-piccolo', title: 'Un nuovo contatto fa ripartire il conto dei 7 giorni dalla sua data',
    onclick: () => { const r = registraContatto(voce, campo.value); if (!r.ok) { errore.textContent = r.motivo; return; } errore.textContent = ''; sostituisciVoce(r.voce); } }, 'Registra contatto') : null;
  const togli = ctx.master && voce.pietra?.ultimoContatto ? h('button', { type: 'button', class: 'btn btn-piccolo', onclick: () => sostituisciVoce(toglieContatto(voce)) }, 'Togli la data') : null;
  const riga = voce.pietra?.ultimoContatto
    ? `Ultimo contatto: ${it(voce.pietra.ultimoContatto)} · ${GIORNI_VINCOLO} giorni di calendario → ${it(vincolo.scadeIl)}${vincolo.stato === 'calendario_spento' ? ' (calendario non attivo: resta il promemoria)' : ''}`
    : 'Ultimo contatto: non registrato (resta il promemoria).';
  return h('div', { class: 'contatto-pietra' },
    h('p', { class: 'nota' }, riga),
    ctx.master ? h('div', { class: 'riga-azioni' }, campo, ' ', registra, ' ', togli, ' ', errore) : null,
    ctx.master && vincolo.avviso ? h('p', { class: 'avviso-vincolo', role: 'status', title: 'L’avviso non modifica la pietra: la svuota solo la conferma del Direttore' },
      h('strong', {}, `⚑ ${vincolo.avviso}`), `: sono passati ${GIORNI_VINCOLO} giorni di calendario dall’ultimo contatto (${it(vincolo.ultimoContatto)}). Decide il Direttore.`) : null);
}

/**
 * Progetti seguiti dal Direttore (src/progetti.js; la CyberArma di Dimitri a Paradise, Armamenti 0.74 §7.25.4). Il
 * Direttore, in modalità master, apre il progetto, segna gli esiti dei giorni (anche Fallimento e Maldestro), lo chiude e
 * consegna l'arma: è l'unico modo in cui entra nell'inventario. Il giocatore sceglie la forma prima della lavorazione;
 * il resto lo legge soltanto.
 */
function sezioneProgetti(ctx) {
  const lista = ctx.scelte.progettiMaster ?? [];
  const master = !!ctx.master;
  if (!lista.length && !master) return null;
  const ora = () => new Date().toISOString();
  const data = (iso) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? (iso || '—') : d.toLocaleString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); };
  const ui = (ctx.ui.progetti ??= { modello: null, note: {}, chiusura: {}, consegna: {} });
  const applica = (r) => { if (r.errore) { ui.errore = r.errore; ctx.azioni.ridisegna(); return; } ui.errore = null; ctx.azioni.progetti(r.lista); };
  const modelli = modelliProgetto(ctx.dati);
  const apri = master && modelli.length ? h('div', { class: 'riga-azioni' },
    h('select', { 'aria-label': 'Modello di progetto', onchange: (e) => { ui.modello = e.target.value; } },
      modelli.map((m) => h('option', { value: m.id, selected: (ui.modello ?? modelli[0].id) === m.id }, `${m.nome}${m.classe ? ` (${m.classe})` : ''}`))),
    h('button', { type: 'button', class: 'btn', onclick: () => applica(apriProgetto(lista, ui.modello ?? modelli[0].id, ctx.dati, { quando: ora(), da: 'Direttore' })) }, 'Apri un progetto')) : null;
  const abilita = (nome) => (ctx.tab.scheda.abilita ?? []).find((a) => a.nome === nome);
  const scheda = (p) => {
    const r = riepilogoProgetto(p, ctx.dati);
    if (!r) return h('article', { class: 'arma-tab progetto' }, h('h3', {}, p.nome), h('p', { class: 'nota motivo' }, 'Il modello di questo progetto non è più nel catalogo.'));
    const sceglibile = formaSceglibile(p);
    const statoTesto = p.consegna ? `arma consegnata dal Direttore il ${data(p.consegna.quando)}` : p.chiuso ? `chiuso: ${NOMI_FINALE[p.chiuso.esito]} (${data(p.chiuso.quando)})` : 'aperto';
    const forma = h('div', { class: 'progetto-forma' },
      h('h4', {}, 'Forma della manifestazione'),
      p.forma ? h('p', {}, h('strong', {}, r.forma?.nome ?? p.forma.id), ` · ${r.forma ? `${r.forma.mani === 2 ? 'due mani' : 'una mano'}, portata ${r.forma.portata_q} Q` : ''} · scelta ${p.forma.da === 'giocatore' ? 'dal giocatore' : 'dal Direttore'} il ${data(p.forma.quando)}`)
        : h('p', { class: 'nota motivo' }, 'Forma non ancora scelta: la sceglie il giocatore, prima della lavorazione.'),
      sceglibile.si ? h('ul', { class: 'elenco-talenti' }, r.forme.map((fo) => h('li', { class: `voce-talento${p.forma?.id === fo.id ? ' selezionata' : ''}` },
        h('div', {}, h('strong', {}, fo.nome), h('span', { class: 'nota' }, ` · ${fo.esempio}${fo.due_mani_impugnatura ? ' · richiede un’impugnatura a due mani compatibile' : ''}`)),
        p.forma?.id === fo.id ? h('span', { class: 'nota' }, '✓ scelta')
          : h('button', { type: 'button', class: 'btn btn-piccolo', onclick: () => applica(scegliForma(lista, p.id, fo.id, ctx.dati, { quando: ora(), da: master ? 'Direttore' : 'giocatore' })) }, 'Scegli'))))
        : p.forma ? null : h('p', { class: 'nota' }, sceglibile.motivo));
    // A.251 (Davide, 06/11/2026): cristallo e SIN tengono i PM personali; la riserva interna di CM e la
    // conversione a NeC li fanno perdere, insieme alle proprietà da Custode, e non si cumulano fra loro. La
    // scelta non si torna indietro facilmente: che cosa si perde si legge prima di confermare, in chiaro.
    // A.265: la SnT che si applica a questo impiego, con la scala intera accanto (base 3, Tecnomante 2,
    // Custode 1, Custode costruttore 0): si legge, non si indovina al tavolo.
    const sntRiga = r.snt ? h('p', { class: 'progetto-snt' }, h('strong', {}, `Sintonizzazione: SnT ${r.snt.snt}`),
      h('span', { class: 'nota' }, ` · ${r.snt.perche} · nella scala della CyberArma: ${r.snt.scala.map((x) => `${x.chi} ${x.snt}`).join(', ')} (A.265)`)) : null;
    const alimSceglibile = alimentazioneSceglibile(p);
    const alimentazione = r.alimentazioni.length ? h('div', { class: 'progetto-forma progetto-alimentazione' },
      h('h4', {}, 'Alimentazione'),
      r.alimentazione
        ? h('p', {}, h('strong', {}, r.alimentazione.nome),
          h('span', { class: 'nota' }, ` · scelta ${p.alimentazione.da === 'giocatore' ? 'dal giocatore' : 'dal Direttore'} il ${data(p.alimentazione.quando)}`),
          h('br'), h('span', { class: r.alimentazione.conversione ? 'nota motivo' : 'nota' }, r.alimentazione.perdite),
          r.alimentazione.consumo ? h('span', { class: 'nota' }, ` Consumo: ${r.alimentazione.consumo.testo}.`) : null)
        : h('p', { class: 'nota' }, 'Non scelta: l’arma consegnata resta a PM personali, come il progetto base (A.251).'),
      alimSceglibile.si ? h('ul', { class: 'elenco-talenti' }, r.alimentazioni.map((o) => {
        const scelta = p.alimentazione?.id === o.id;
        const puo = o.sceglibile && (!o.soloDirettore || master);
        return h('li', { class: `voce-talento${scelta ? ' selezionata' : ''}` },
          h('div', {}, h('strong', {}, o.nome), h('span', { class: 'nota' }, `${o.compresa ? ' · compresa nei giorni del progetto' : ' · sviluppo successivo'}${o.consumo ? ` · ${o.consumo.testo}` : ''}`)),
          h('div', { class: o.conversione ? 'nota motivo' : 'nota' }, o.perdite),
          scelta ? h('span', { class: 'nota' }, '✓ scelta')
            : h('button', { type: 'button', class: `btn btn-piccolo${o.conversione ? ' con-avviso' : ''}`, spento: !puo && (o.motivo || 'Questa alimentazione non si può scegliere adesso.'), title: puo ? o.testo : null,
              onclick: () => conAvviso(ctx.azioni.storico, {
                azione: `scegliere l’alimentazione «${o.nome}» per «${p.nome}»`,
                motivo: o.conversione ? `${o.perdite} Le due conversioni non si cumulano fra loro. Consumo: ${o.consumo?.testo ?? '—'}.` : null,
                fai: () => applica(scegliAlimentazione(lista, p.id, o.id, ctx.dati, { quando: ora(), da: master ? 'Direttore' : 'giocatore', master })),
              }) }, 'Scegli'));
      })) : h('p', { class: 'nota' }, alimSceglibile.motivo)) : null;
    const giorni = h('div', { class: 'progetto-giorni' }, h('h4', {}, `Lavori: ${r.modello.giorni.length} giorni, ${r.modello.budget?.ore ?? '—'} ore, ${r.modello.budget?.cr ?? '—'} cr`),
      r.giorni.map((g) => {
        const a = abilita(g.prova.abilita);
        const va = a ? (a.effettivo ?? a.totale) + g.prova.modificatore : null;
        const k = `${p.id}#${g.n}`;
        const ultimoOk = ['magistrale', 'successo'].includes(g.tentativi.at(-1)?.esito);
        return h('div', { class: `progetto-giorno ${g.stato === 'riuscito' ? 'ok' : g.stato === 'da ripetere' ? 'attenzione' : ''}` },
          h('p', {}, h('strong', {}, `Giorno ${g.n} · ${g.ore} ore · ${g.lavoro}`)),
          h('p', { class: 'nota' }, `Prova finale: ${g.prova.abilita} ${g.prova.modificatore < 0 ? '−' : '+'}${Math.abs(g.prova.modificatore)} VA${va !== null ? ` (VA ${va})` : ''} · risorse ${g.risorse_cr} cr · ${g.stato} `,
            va !== null ? h('button', { type: 'button', class: 'btn btn-piccolo', onclick: () => apriTiro(ctx, { genere: 'prova', nome: `${p.nome}, giorno ${g.n}: ${g.prova.abilita}`, va, note: [`${g.prova.abilita} ${va - g.prova.modificatore}`, `progetto ${g.prova.modificatore}`] }) }, 'Tira') : null),
          g.tentativi.length ? h('ul', { class: 'progetto-tentativi' }, g.tentativi.map((x, i) => h('li', { title: g.testoEsiti[x.esito] ?? '' },
            `Tentativo ${i + 1}: ${NOMI_ESITO[x.esito]} · ${data(x.quando)}${x.nota ? ` · ${x.nota}` : ''}`))) : null,
          g.tentativi.length && !ultimoOk ? h('p', { class: 'nota motivo' }, g.testoEsiti[g.tentativi.at(-1).esito] ?? '') : null,
          master && !p.chiuso ? h('div', { class: 'riga-azioni' },
            h('input', { type: 'text', placeholder: 'nota (facoltativa)', value: ui.note[k] ?? '', oninput: (e) => { ui.note[k] = e.target.value; } }),
            ESITI_TENTATIVO.map((e) => h('button', { type: 'button', class: `btn btn-piccolo esito-${e}`, title: g.testoEsiti[e] ?? '', onclick: () => { const nota = ui.note[k] ?? ''; ui.note[k] = ''; applica(registraTentativo(lista, p.id, g.n, e, { quando: ora(), nota })); } }, NOMI_ESITO[e])),
            g.tentativi.length ? h('button', { type: 'button', class: 'btn btn-piccolo', onclick: () => applica(togliUltimoTentativo(lista, p.id, g.n)) }, 'Togli l’ultimo') : null) : null);
      }),
      h('p', { class: 'nota' }, `Stima secondo il §24 della Magia: ${r.ore} ore e ${r.cr} cr su ${r.modello.budget?.ore ?? '—'} ore e ${r.modello.budget?.cr ?? '—'} cr (le risorse si scalano a mano dai Crediti).`),
      r.avvisi.map((x) => h('p', { class: 'nota motivo' }, `Avviso: ${x}.`)));
    const kc = p.id;
    const voci = ctx.scelte.equipaggiamento ?? [];
    const comp = (id) => r.modello.componenti?.find((x) => x.id === id);
    const opzioni = (rif) => voci.filter((v) => v.rif === rif);
    const fam = esemplariDi(voci, r.modello);
    const c = (ui.consegna[kc] ??= { provenienza: '', donatore: opzioni(comp('modulo')?.rif)[0]?.uid ?? '', scheggia: opzioni(comp('scheggia')?.rif)[0]?.uid ?? '', esemplare: fam.length === 1 ? fam[0].uid : '' });
    // A.231: l'esemplare su cui si lavora (la CyberArma che c'è già), con il nome e lo storico; il Direttore lo riconduce
    const partenza = r.modello.esemplare_di_partenza;
    const esemplari = partenza ? h('div', { class: 'progetto-esemplare' }, h('h4', {}, 'Esemplare'),
      fam.length ? h('ul', { class: 'progetto-tentativi' }, fam.map((v) => h('li', {},
        h('strong', {}, risolvi(v, catalogo(ctx.dati)).nome), v.esemplare?.provenienza ? ` · ${v.esemplare.provenienza}` : '',
        v.esemplare?.focalizzatore ? ` · focalizzatore ${v.esemplare.focalizzatore}` : '', v.esemplare?.corruzione ? ` · ${v.esemplare.corruzione}` : '',
        !v.esemplare?.nome ? h('span', { class: 'nota motivo' }, ` · da ricondurre a «${partenza.nome}»: la presenza nell’inventario non certifica le modifiche`) : null,
        master && !v.esemplare?.nome && !p.consegna ? h('button', { type: 'button', class: 'btn btn-piccolo', title: `La voce diventa «${partenza.nome}» (${partenza.focalizzatore}, ${partenza.corruzione}); nessuna modifica eseguita (A.231)`, onclick: () => ctx.azioni.riconduciEsemplare(v.uid) }, `Riconduci a «${partenza.nome}»`) : null,
        storicoDi(v).length ? h('ul', { class: 'nota' }, storicoDi(v).map((x) => h('li', {}, `${data(x.quando)} · ${x.nome ?? ''}${x.esito ? ` · ${x.esito}` : ''} · ${x.cosa}`))) : null)))
        : h('p', { class: 'nota motivo' }, `Nell’inventario non c’è la CyberArma da modificare: il progetto lavora su «${partenza.nome}» (${partenza.provenienza}). Il Direttore la aggiunge (Compra, gratis) e la riconduce prima della consegna.`)) : null;
    const nomeVoce = (v) => `${risolvi(v, catalogo(ctx.dati)).nome} (${NOMI_STATI[v.stato] ?? 'con sé'})`;
    const chiusura = master && !p.consegna ? (p.chiuso
      ? h('div', { class: 'riga-azioni' }, h('button', { type: 'button', class: 'btn btn-piccolo', onclick: () => applica(riapriProgetto(lista, p.id)) }, 'Riapri il progetto'))
      : h('div', { class: 'riga-azioni' }, h('span', { class: 'sigla' }, 'Chiudi il progetto: '),
        h('input', { type: 'text', placeholder: 'nota (facoltativa)', value: ui.chiusura[kc] ?? '', oninput: (e) => { ui.chiusura[kc] = e.target.value; } }),
        ESITI_FINALI.map((e) => h('button', { type: 'button', class: 'btn btn-piccolo', onclick: () => { const nota = ui.chiusura[kc] ?? ''; ui.chiusura[kc] = ''; applica(chiudiProgetto(lista, p.id, e, { quando: ora(), nota })); } }, NOMI_FINALE[e])))) : null;
    const avv = avvisiConsegna(p, ctx.dati);
    // lotto 209 (A.271): la configurazione che questa consegna applica, letta prima di confermare
    const bers = fam.length === 1 ? fam[0] : (fam.find((v) => v.uid === c.esemplare) ?? null);
    const cfg = r.modello.risultato?.aggiorna_esemplare && !p.consegna ? configurazioneConsegna(p, bers, ctx.dati) : null;
    const consegna = p.consegna
      ? h('p', { class: 'riquadro ok' }, h('strong', {}, 'Consegnata: '), `${p.consegna.aggiornato ? 'il Direttore ha confermato le modifiche sulla stessa CyberArma' : 'il Direttore ha messo l’arma nell’inventario'} il ${data(p.consegna.quando)}${p.consegna.donatore ? '; la spada donatrice ha perso il SIN' : ''}${p.consegna.scheggia ? '; la scheggia è diventata il focalizzatore ed è uscita dall’inventario' : ''}${p.consegna.estratto ? '; il frammento Viola estratto è nell’inventario, a parte' : ''}.`)
      : master ? h('div', { class: 'progetto-consegna' }, h('h4', {}, 'Consegna (solo il Direttore)'),
        h('p', { class: 'nota' }, r.modello.risultato?.aggiorna_esemplare ? `Le modifiche diventano valide soltanto da qui: si aggiorna la stessa CyberArma («${r.modello.risultato.nome}», provenienza e storico conservati), mai una seconda arma (A.231).` : 'L’arma entra nell’inventario soltanto da qui.'),
        r.modello.risultato?.aggiorna_esemplare && fam.length > 1 ? h('label', { class: 'campo' }, h('span', {}, 'CyberArma da aggiornare'), h('select', { onchange: (e) => { c.esemplare = e.target.value; } },
          h('option', { value: '', selected: !c.esemplare }, 'scegli…'), fam.map((v) => h('option', { value: v.uid, selected: c.esemplare === v.uid }, nomeVoce(v))))) : null,
        h('label', { class: 'campo' }, h('span', {}, 'Provenienza dell’originale'), h('input', { type: 'text', value: c.provenienza, placeholder: partenza?.provenienza ?? 'es. l’originale di Park', oninput: (e) => { c.provenienza = e.target.value; } })),
        h('label', { class: 'campo' }, h('span', {}, 'Spada donatrice del modulo (perde il SIN)'), h('select', { onchange: (e) => { c.donatore = e.target.value; } },
          h('option', { value: '', selected: !c.donatore }, 'nessuna'), opzioni(comp('modulo')?.rif).map((v) => h('option', { value: v.uid, selected: c.donatore === v.uid }, nomeVoce(v))))),
        h('label', { class: 'campo' }, h('span', {}, 'Scheggia diventata focalizzatore (esce dall’inventario)'), h('select', { onchange: (e) => { c.scheggia = e.target.value; } },
          h('option', { value: '', selected: !c.scheggia }, 'nessuna'), opzioni(comp('scheggia')?.rif).map((v) => h('option', { value: v.uid, selected: c.scheggia === v.uid }, nomeVoce(v))))),
        cfg ? h('div', { class: `riquadro configurazione-consegna${cfg.errori.length ? ' attenzione' : ''}`, 'data-configurazione-consegna': '' },
          h('strong', {}, 'Configurazione che applica questa consegna'),
          cfg.da ? h('p', {}, h('span', { class: 'sigla' }, 'Oggi: '), cfg.da.alimentazione, h('span', { class: 'nota' }, ` (voce ${cfg.da.voce})`)) : null,
          h('p', {}, h('span', { class: 'sigla' }, 'Dopo la consegna: '), cfg.a.alimentazione, cfg.a.consumo ? h('span', { class: 'nota' }, ` · ${cfg.a.consumo}`) : null),
          cfg.nomeScelta ? h('p', { class: 'nota' }, `Alimentazione scelta nel progetto: ${cfg.nomeScelta}.`) : null,
          cfg.perde.length ? h('p', { class: 'nota motivo' }, `Si perdono: ${cfg.perde.join(' e ')} (A.251).`) : null,
          cfg.nota ? h('p', { class: 'nota' }, cfg.nota) : null,
          cfg.errori.length ? h('p', { class: 'nota motivo', role: 'alert' }, h('strong', {}, 'La consegna è ferma: '), cfg.errori.join('. ') + '.') : null) : null,
        avv.length ? h('p', { class: 'nota motivo' }, `Avviso: ${avv.join('; ')}.`) : null,
        h('button', { type: 'button', class: `btn primario${avv.length ? ' con-avviso' : ''}`, spento: cfg?.errori.length ? cfg.errori.join('. ') : null,
          onclick: () => conAvviso(ctx.azioni.storico, { azione: `consegnare l’arma del progetto «${p.nome}»`, motivo: avv.join('; ') || null,
            fai: () => ctx.azioni.consegnaArma(p.id, { provenienza: c.provenienza, donatore: c.donatore || null, scheggia: c.scheggia || null, esemplare: c.esemplare || null }) }) }, 'Consegna l’arma'))
        : h('p', { class: 'nota' }, 'Le modifiche diventano valide soltanto quando il Direttore consegna l’arma.');
    // lotto 186 (B): in cima, dove si guarda, che l'arma non è ancora di nessuno finché non si consegna
    const nonConsegnata = avvisoNonConsegnata(p, ctx.dati, { equipaggiamento: ctx.scelte.equipaggiamento ?? [] });
    return h('article', { class: 'arma-tab progetto' },
      h('div', { class: 'arma-testa' }, h('h3', {}, p.nome, h('small', { class: 'sigla' }, ` · ${statoTesto}`))),
      nonConsegnata ? h('p', { class: 'riquadro attenzione avviso-non-consegnata' }, h('strong', {}, `${nonConsegnata.titolo}. `), nonConsegnata.testo) : null,
      h('p', { class: 'nota' }, `Aperto dal ${p.aperto.da} il ${data(p.aperto.quando)}. ${r.modello.descrizione ?? ''}`),
      dettagliRicordati(`progetto-regole:${r.modello?.id ?? r.id ?? ''}`, {}, h('summary', {}, 'Regole del progetto e componenti'),
        ...(r.modello.componenti ?? []).map((x) => h('p', {}, h('strong', {}, `${x.nome}: `), x.nota)),
        ...(r.modello.regole ?? []).map((x) => h('p', { class: 'nota' }, x)),
        h('p', { class: 'nota' }, `Fonte: ${r.modello.fonte}.`)),
      esemplari, forma, sntRiga, alimentazione, giorni, chiusura, consegna);
  };
  return sezione('Progetti', [
    ui.errore ? h('p', { class: 'nota motivo' }, ui.errore) : null,
    lista.length ? lista.map(scheda) : h('p', { class: 'nota' }, 'Nessun progetto aperto.'),
    apri]);
}

/**
 * Sottocategoria «Consumabili» della tab Artefatti (Magia §27.4): una scheda per voce con quantità, effetto e «Usa»;
 * gli effetti a durata si seguono negli «Incantesimi in corso», mostrati qui anche a chi non ha la magia.
 */
function sezioneConsumabili(ctx, cons) {
  const inCorso = incantesimiInCorso(ctx.sessione).length > 0;
  return sezione('Consumabili',
    h('p', { class: 'nota' }, 'Artefatti monouso (Magia §27): SnT 0, niente sintonizzazione; i PM sono sigillati nell’oggetto e non si estraggono. Si consumano solo quando l’attivazione è completata, anche se l’attacco manca o il bersaglio supera la Salvezza; un’attivazione interrotta non consuma nulla.'),
    cons.length ? h('div', { class: 'armi-tab' }, cons.map((x) => schedaConsumabile(ctx, x))) : h('p', { class: 'vuoto' }, 'Nessun Consumabile: si comprano nell’Inventario (Artefatti, famiglia «Consumabili») o si creano qui sotto.'),
    pannelloCreaConsumabile(ctx),
    inCorso ? riquadroIncantesimiInCorso(ctx) : null);
}

/** Tab Combattimento: i Consumabili che si attivano in un Round (1 AzP), con «Usa». */
function consumabiliCombattimento(ctx) {
  const lista = consumabiliScheda(ctx).filter((x) => x.attivazione.inRound && !x.deposito);
  if (!lista.length) return null;
  return h('div', { class: 'consumabili-combattimento' }, h('h3', {}, 'Consumabili'),
    lista.map((x) => h('div', {}, h('strong', {}, x.nome), ' ', rigaConsumabile(ctx, x))),
    h('p', { class: 'nota' }, 'Attivazione in Azione Principale, senza Prove di Potere; restano Prove per colpire, Difese e Salvezze dell’Incantesimo (Magia §27.1). Gli altri Consumabili nella tab Artefatti.'));
}

/**
 * Tab Cibernetica (Equipaggiamento 0.5, cap. 7; Giocatore §5.21): Umanità con la provenienza, gli
 * effetti della fascia, gli impianti installati per famiglia come schede (effetti con la loro
 * provenienza, chip del Processore), le perdite registrate e i recuperi concessi dal Direttore. Gli
 * impianti si comprano e si installano nell'Inventario (sezione «Impianti cibernetici e chip»): lo stato
 * «Installato» registra il costo UMN (src/umanita.js).
 */
/**
 * Parte «al tavolo» della scheda di un impianto attivabile (docs/censimento-impianti.md, src/impianti.js):
 * iniettori con le cartucce e «Somministra» (§7.9); Processore con i chip, «Attiva», «Termina» e «Passate
 * le 24 ore» (§7.10); per gli altri l'Azione per attivarli, come promemoria. Le frasi del manuale nel tooltip.
 */
function attivabile(ctx, imp, mieiChip = []) {
  if (!imp) return null;
  const frasi = imp.frasi.join(' ');
  if (imp.tipo === 'cariche') {
    const n = cartucceDi(ctx.sessione, imp.uid);
    const max = imp.cartucce;
    return h('div', { class: 'attivabile-impianto' },
      h('p', {}, h('strong', {}, 'Cartucce caricate: '),
        h('button', { type: 'button', class: 'btn tondo', 'aria-label': 'Una cartuccia in meno', spento: n <= 0 && 'Nessuna cartuccia da togliere.', onclick: () => ctx.azioni.impianto((s) => impostaCartucce(s, imp.uid, n - 1, max)) }, '−'),
        h('span', { class: 'conteggio-cartucce' }, ` ${n} / ${max} `),
        h('button', { type: 'button', class: 'btn tondo', 'aria-label': 'Una cartuccia in più', spento: n >= max && `Il caricatore è già pieno (${max}).`, onclick: () => ctx.azioni.impianto((s) => impostaCartucce(s, imp.uid, n + 1, max)) }, '+'),
        ' ', h('button', { type: 'button', class: 'btn primario', spento: n <= 0 && 'Nessuna cartuccia caricata da somministrare.', title: frasi, onclick: () => ctx.azioni.impianto((s) => somministra(s, imp.uid), 'Caricatore vuoto: rifornirlo richiede un minuto (§7.9).') }, `Somministra (${imp.azione})`)),
      h('p', { class: 'nota' }, `Una cartuccia del §6.2 o dei naniti del §6.7, con i loro effetti; venduto senza cartucce, rifornimento in un minuto (§7.9). La cartuccia somministrata si toglie dall’Inventario a mano.`));
  }
  if (imp.tipo === 'chip') {
    const st = statoProcessore(ctx.sessione, imp, ctx.dati);
    const nomi = new Map(mieiChip.map((c) => [c.uid, c]));
    return h('div', { class: 'chip-processore attivabile-impianto' },
      h('h4', {}, 'Chip'),
      st.chip.length ? h('ul', {}, st.chip.map((c) => h('li', {},
        nomi.get(c.uid)?.def ? info('oggetto', nomi.get(c.uid).def.rif, c.nome) : c.nome,
        ` · ${c.acceso ? 'attivo' : c.inserito ? 'inserito' : NOMI_STATI[nomi.get(c.uid)?.voce.stato] ?? 'con sé'}`, ' ',
        c.acceso ? h('button', { type: 'button', class: 'btn btn-piccolo', title: 'Interrompe l’effetto: il conteggio delle 24 ore resta (§7.10).', onclick: () => ctx.azioni.impianto((s) => terminaChip(s, imp)) }, 'Termina')
          // N2: chip non inserito o già usato nelle 24 ore: avviso con «Procedi comunque»
          : h('button', { type: 'button', class: `btn btn-piccolo primario${c.motivo ? ' con-avviso' : ''}`, title: c.motivo ?? frasi, onclick: () => conAvviso(ctx.azioni.storico, { azione: `attivare il chip ${c.nome}`, motivo: c.motivo, fai: (forza) => ctx.azioni.impianto((s) => attivaChip(s, imp, c.uid, ctx.dati, { forza }), c.motivo) }) }, `Attiva (${imp.azione})`),
        c.motivo && c.inserito ? h('small', { class: 'motivo' }, ` ${c.motivo}`) : null)))
        : h('p', { class: 'nota' }, 'Nessun chip: si comprano nell’Inventario.'),
      st.attivo ? h('p', { class: 'nota' }, `Chip attivo per ${st.durataMinuti} minuti consecutivi: il bonus è nel VA dell’Abilità. Terminalo a mano quando la durata finisce.`) : null,
      st.usato ? h('p', {}, h('button', { type: 'button', class: 'btn btn-piccolo', onclick: () => ctx.azioni.impianto((s) => nuovoIntervalloChip(s, imp)) }, `Passate le ${st.intervalloOre} ore`),
        h('small', { class: 'nota' }, ` attivazione già usata: una ogni ${st.intervalloOre} ore dal momento dell’attivazione (§7.10)`)) : null,
      h('p', { class: 'nota' }, `Un solo chip alla volta, ${st.durataMinuti} minuti, una attivazione ogni ${st.intervalloOre} ore; il bonus non vale per combattimento, Incantesimi, Risorse Interiori e Sintonizzazione (§7.10).`));
  }
  return h('p', { class: 'nota attivabile-impianto', title: frasi }, h('strong', {}, `Attivare: ${imp.azione}. `), imp.frasi[0],
    imp.todo ? h('span', { class: 'etichetta', title: imp.todo }, ' da chiarire con Davide') : null);
}

function tabCibernetica(ctx) {
  const scheda = ctx.tab.scheda;
  const u = scheda.umanita;
  const eq = scheda.equipaggiamento;
  const cat = catalogo(ctx.dati);
  const voci = (ctx.scelte.equipaggiamento ?? []).map((v) => risolvi(v, cat));
  const installati = voci.filter((r) => r.tipo === 'impianto' && r.voce.stato === 'installato');
  const chip = voci.filter((r) => r.def?.richiede_innesto);
  const versoInventario = h('p', { class: 'nota rimando-inventario' },
    'Gli impianti e i chip si comprano e si installano nella tab ',
    h('button', { type: 'button', class: 'btn-link', onclick: () => ctx.azioni.vaiTab('inventario') }, 'Inventario'),
    ', sezione «Impianti cibernetici e chip»: lo stato «Installato» registra il costo UMN. L’installazione richiede una struttura medica attrezzata e si paga a parte (Equipaggiamento §7.1).');
  if (!u) return [h('section', { class: 'riquadro nessun-potere' }, h('h2', {}, 'Umanità non disponibile'), h('p', { class: 'nota' }, 'Mancano le regole dell’Umanità (regole.json → umanita).'))];

  // Umanità: valore con la provenienza, quadratini (neri = UMN perduta, docs/layout-ss.md), fascia
  const toccoUmanita = toccoMaster(ctx, { chiave: 'umanita', etichetta: 'Umanità (UMN)', attuale: u.valore, calcolato: u.calcolato ?? u.valore, limiti: { minimo: u.minimo, massimo: u.massimo } }, { testo: '✎ Correggi l’Umanità' });
  const quadratini = h('div', { class: 'quadratini-umanita', role: 'img', 'aria-label': `Umanità ${u.valore} su ${u.massimo}: ${u.massimo - u.valore} perduti` },
    Array.from({ length: u.massimo }, (_, i) => h('span', { class: `casella${i >= u.valore ? ' persa' : ''}` })));
  const m = u.modificatori;
  const st = eq?.sintonizzazione;
  const effetti = [
    h('li', {}, h('strong', {}, 'PM Massimi: '), m.pm ? `${segno(m.pm)}${scheda.pmUmanita !== m.pm ? ` (applicato ${segno(scheda.pmUmanita)}: non sotto ${u.pmMinimo})` : ''}` : 'nessuna riduzione'),
    h('li', {}, h('strong', {}, 'PS di Magia contro la Corruzione: '), m.ps_magia_corruzione ? `${segno(m.ps_magia_corruzione)} (solo contro la Corruzione)` : 'nessuna penalità'),
    h('li', {}, h('strong', {}, 'Capacità di Sintonizzazione: '), m.sintonizzazione
      ? [segno(m.sintonizzazione), st ? [' · ', infoValore(`ora ${st.capacita}`, { titolo: `Capacità di Sintonizzazione: ${st.capacita}`, sottotitolo: 'Armamenti §7.10, Giocatore §5.21', provenienza: st.provenienza })] : null, ` (minimo ${u.sintonizzazioneMinimo})`]
      : 'nessuna riduzione'),
    u.risorseInteriori ? null : h('li', { class: 'avviso-carico' }, 'A UMN 0 il personaggio non può utilizzare Risorse Interiori, comprese le Tecniche che ne dipendono.'),
  ];
  const testa = h('div', { class: 'griglia-tavolo' },
    h('div', { class: `contatore-tavolo umanita-tavolo${u.valore < u.massimo ? ' ridotta' : ''}` }, h('h3', {}, 'Umanità (§5.21)'),
      h('p', { class: 'valore-tavolo' }, infoValore(h('strong', {}, String(u.valore)), {
        titolo: `Umanità: ${u.valore}`, sottotitolo: `${u.condizione} · Giocatore §5.21, Equipaggiamento §7.1`, provenienza: u.provenienza,
      }), h('span', {}, ` / ${u.massimo}`)),
      quadratini, toccoUmanita,
      h('p', { class: 'nota' }, h('strong', {}, u.condizione), ` (fascia ${u.fascia.min === u.fascia.max ? u.fascia.min : `${u.fascia.min}–${u.fascia.max}`}). Nessun recupero naturale: cure e riparazioni non restituiscono Umanità.`)),
    h('div', { class: 'contatore-tavolo' }, h('h3', {}, 'Effetti della fascia'), h('ul', { class: 'effetti-umanita' }, effetti)));

  // schede degli impianti installati, per famiglia del manuale (ordine del catalogo)
  const famiglie = [...new Set(installati.map((r) => r.def?.famiglia ?? 'Impianti personalizzati'))];
  // impianti attivabili (src/impianti.js): iniettori, Processore, promemoria dell'Azione
  const attivabili = impiantiAttivabili(ctx.scelte.equipaggiamento, ctx.dati);
  const effettiDi = (uid) => (eq?.effettiOggetti ?? []).filter((e) => e.uid === uid);
  const schedaImpianto = (r) => {
    const def = r.def;
    const miei = effettiDi(r.uid);
    // effetti scartati perché un beneficio equivalente maggiore vale già (§7.1, «Cumulo»)
    const scartati = (r.effetti ?? []).filter((e) => !miei.some((x) => x.condizione === e.condizione && x.valore === e.valore && (x.tipo ?? 'va') === (e.tipo ?? 'va')));
    const piMax = ctx.massimi?.integrita?.[r.uid];
    const pi = Number.isInteger(piMax) ? (ctx.sessione.integrita?.[r.uid] ?? piMax) : null;
    const mieiChip = def?.innesto ? chip.filter((c) => c.def.richiede_innesto === def.innesto) : [];
    return h('article', { class: 'arma-tab impianto-scheda' },
      h('div', { class: 'arma-testa' },
        h('h3', {}, def ? info('oggetto', def.rif, r.nome) : r.nome,
          h('small', { class: 'sigla' }, ` · ${def?.catalogo === 'Cybertronic' ? 'CYBERTRONIC' : 'standard'} · UMN ${def?.umn ?? r.voce.personalizzato?.umn ?? 0}${def?.paragrafo ? ` · ${def.paragrafo}` : ''}`))),
      def?.effetto_breve ? h('p', { class: 'nota' }, def.effetto_breve) : null,
      miei.length ? h('ul', { class: 'effetti-impianto' }, miei.map((e) => h('li', { title: [e.condizione, e.fonte].filter(Boolean).join(' — ') },
        h('strong', {}, testoEffettoOggetto(e)), e.ambito === 'situazionale' ? (e.beneficio === 'chip_processore' ? ' · con «Attiva» del Processore' : ` · casella accanto al valore${e.se ? ` («${segno(e.valore)} se ${e.se}»)` : ''}`) : null))) : null,
      scartati.length ? h('p', { class: 'nota' }, `Non si somma con un beneficio equivalente già attivo (§7.1, «Cumulo»): ${scartati.map((e) => testoEffettoOggetto(e)).join('; ')}.`) : null,
      def?.innesto === 'interfaccia_neurale' ? h('p', { class: 'nota' }, 'Le armi e i dispositivi con SIN in mano ricevono il bonus indicato dalla loro scheda (tab Combattimento).') : null,
      attivabile(ctx, attivabili.find((x) => x.uid === r.uid) ?? null, mieiChip),
      h('p', { class: 'nota' }, [pi !== null ? `PI ${pi} / ${piMax} (Ripara nell’Inventario)` : null, def?.installazione_costo ? `installazione ${def.installazione_costo.toLocaleString('it-IT')} cr` : null].filter(Boolean).join(' · ')),
      pulsanteIntervento(r, 'rimozione'));
  };

  // A.69 (E&L del 05/10/2026): installare, rimuovere e reinstallare con clinica o personaggio (regole.json → impianti.procedure)
  const P = ctx.dati.regole.impianti?.procedure;
  const ui = (ctx.ui.intervento ??= {});
  const pulsanteIntervento = (r, tipo) => (P ? h('button', { type: 'button', class: 'btn btn-piccolo', onclick: () => { ctx.ui.intervento = ui.uid === r.uid && ui.tipo === tipo ? {} : { uid: r.uid, tipo, modo: 'clinica', esito: 'successo', cp: false }; ctx.azioni.ridisegna(); } }, P.interventi[tipo].nome) : null);
  const pannelloIntervento = () => {
    if (!ui.uid || !P) return null;
    const r = voci.find((x) => x.uid === ui.uid);
    if (!r) return null;
    const pr = preventivoIntervento(ui.tipo, r.def, { modo: ui.modo, esito: ui.esito, chirurgiaPrecisa: ui.cp }, ctx.dati);
    const imposta = (k, v) => { ui[k] = v; ctx.azioni.ridisegna(); };
    const applica = () => {
      const voci = pr.completato ? ctx.scelte.equipaggiamento.map((v) => (v.uid === r.uid ? { ...v, stato: pr.statoDopo } : v)) : ctx.scelte.equipaggiamento;
      ctx.ui.intervento = {};
      ctx.azioni.cibernetica({ equipaggiamento: voci }, pr.costo, `${pr.nome} di ${r.nome}: ${pr.completato ? 'completata' : 'non riuscita'} (${pr.ore} ore, ${pr.costo.toLocaleString('it-IT')} cr)${pr.ferita ? '; peggiora di uno lo Stato di Ferita del paziente' : ''}.`);
    };
    return h('section', { class: 'riquadro pannello-veicolo pannello-intervento' },
      h('h3', {}, `${pr.nome}: ${r.nome}`),
      rigaScelte('Chi opera', [{ valore: 'clinica', etichetta: 'Clinica', riga: 'riesce sempre' }, { valore: 'personaggio', etichetta: 'Personaggio', riga: `${P.personaggio.prova}, set ${P.personaggio.set_chirurgico_cr} cr` }], ui.modo, (v) => imposta('modo', v)),
      ui.modo === 'personaggio' ? [h('p', { class: 'nota' }, `Requisiti: ${P.personaggio.requisiti}. ${P.postazioni.testo}`),
        rigaScelte(`Esito della Prova di ${P.personaggio.prova}`, Object.entries(P.esiti).map(([id, e]) => ({ valore: id, etichetta: e.nome })), ui.esito, (v) => imposta('esito', v))] : null,
      h('label', { class: 'casella-veicolo' }, h('input', { type: 'checkbox', checked: ui.cp, onchange: (e) => imposta('cp', e.target.checked) }), ` ${P.chirurgia_precisa.talento} (−${Math.round(P.chirurgia_precisa.riduzione * 100)}% del tempo)`),
      h('ul', {}, h('li', {}, `Tempo: ${String(pr.ore).replace('.', ',')} ore`),
        h('li', {}, 'Costo: ', pr.tariffa === null ? 'tariffa da definire (manca l’installazione nel catalogo)' : `${pr.costo.toLocaleString('it-IT')} cr${pr.materiali ? ` (set chirurgico ${pr.materiali} cr)` : ''}`),
        pr.testo ? h('li', {}, pr.testo) : null,
        h('li', { class: 'nota' }, ui.tipo === 'rimozione' ? 'La rimozione non restituisce UMN: rende recuperabile la perdita con la Riabilitazione (A.70).' : 'Reinstallare lo stesso esemplare non fa ripagare la perdita non recuperata; gli UMN già recuperati per questo impianto si riconsumano (A.69).')),
      h('p', { class: 'riga-azioni' }, h('button', { type: 'button', class: 'btn primario', onclick: applica }, 'Applica e paga'),
        h('button', { type: 'button', class: 'btn', onclick: () => { ctx.ui.intervento = {}; ctx.azioni.ridisegna(); } }, 'Chiudi')));
  };
  // impianti nell'inventario non installati: installare o reinstallare (stesso esemplare con una perdita registrata)
  const fermi = voci.filter((r) => r.tipo === 'impianto' && r.voce.stato !== (ctx.dati.regole.impianti?.stato_installato ?? 'installato') && !r.deposito);
  const nonInstallati = fermi.length ? h('ul', { class: 'impianti-fermi' }, fermi.map((r) => {
    const gia = u.perdite.some((p) => p.uid === r.uid);
    return h('li', {}, h('strong', {}, r.nome), gia ? ' · già installato prima: la perdita resta registrata' : ` · UMN ${r.def?.umn ?? 0} all’installazione`, ' ', pulsanteIntervento(r, gia ? 'reinstallazione' : 'installazione'));
  })) : null;

  // perdite registrate (restano anche se l'impianto si toglie) e recuperi concessi dal Direttore
  const blocco = ctx.scelte.umanita ?? null;
  const NOTE_PERDITA = { installato: 'installato', tolto: 'tolto: la perdita resta', assente: 'non più nell’inventario: la perdita resta' };
  const RB = ctx.dati.regole.umanita?.riabilitazione;
  const ria = (ctx.ui.riabilitazione ??= {});
  const pannelloRiabilitazione = (p) => {
    if (ria.uid !== p.uid || !RB) return null;
    const esito = riabilitazione(blocco, p.uid, { modo: ria.modo ?? 'clinica', esito: ria.esito ?? 'successo' }, u, ctx.dati);
    const imposta = (k, v) => { ria[k] = v; ctx.azioni.ridisegna(); };
    return h('div', { class: 'riquadro pannello-intervento' },
      rigaScelte('Riabilitazione (ciclo di 7 giorni)', [{ valore: 'clinica', etichetta: 'Clinica', riga: `${RB.clinica.cr.toLocaleString('it-IT')} cr, +${RB.clinica.punti}` }, { valore: 'personaggio', etichetta: 'Personaggio', riga: `${RB.personaggio.cr} cr e ${RB.personaggio.prova}` }], ria.modo ?? 'clinica', (v) => imposta('modo', v)),
      (ria.modo ?? 'clinica') === 'personaggio' ? rigaScelte(`Esito della Prova di ${RB.personaggio.prova}`, Object.entries(RB.personaggio.esiti).map(([id, n]) => ({ valore: id, etichetta: id[0].toUpperCase() + id.slice(1), riga: `+${n}` })), ria.esito ?? 'successo', (v) => imposta('esito', v)) : null,
      h('p', {}, `Recupero: +${esito.punti} UMN (recuperabili ${p.recuperabile}), ${esito.costo.toLocaleString('it-IT')} cr, ${esito.giorni} giorni${esito.ferita ? '; Maldestro: peggiora di uno lo Stato di Ferita' : ''}.`),
      h('p', { class: 'riga-azioni' }, h('button', { type: 'button', class: 'btn primario', onclick: () => { ctx.ui.riabilitazione = {}; ctx.azioni.cibernetica({ umanita: esito.blocco }, esito.costo, `Riabilitazione per ${p.nome}: +${esito.punti} UMN.`); } }, 'Applica e paga'),
        h('button', { type: 'button', class: 'btn', onclick: () => { ctx.ui.riabilitazione = {}; ctx.azioni.ridisegna(); } }, 'Chiudi')));
  };
  const perdite = u.perdite.length ? h('ul', { class: 'perdite-umanita' }, u.perdite.map((p) => h('li', {},
    h('strong', {}, `−${p.umn}`), ` ${p.nome} · ${NOTE_PERDITA[p.stato]}`, p.recuperato ? ` · recuperati ${p.recuperato}` : '',
    p.recuperabile > 0 && RB ? h('button', { type: 'button', class: 'btn btn-piccolo', onclick: () => { ctx.ui.riabilitazione = ria.uid === p.uid ? {} : { uid: p.uid }; ctx.azioni.ridisegna(); } }, 'Riabilitazione') : null,
    pannelloRiabilitazione(p),
    p.stato !== 'installato' ? h('button', {
      type: 'button', class: 'btn btn-piccolo', title: 'Solo per un impianto segnato «Installato» per errore: §7.1, la rimozione non restituisce Umanità.',
      // 13/10: in modalità master si scrive il motivo (A.111), che va nel registro «Modifiche del master»
      onclick: () => conMotivoMaster(ctx, { titolo: `Annullare la perdita di ${p.umn} UMN per «${p.nome}»?`, testo: 'Solo se l’impianto era stato segnato installato per errore: la rimozione, da sola, non restituisce Umanità (§7.1).', conferma: 'Annulla la perdita' },
        () => ctx.azioni.umanita(annullaPerdita(blocco, p.uid))),
    }, 'Annulla (errore)') : null))) : h('p', { class: 'vuoto' }, 'Nessuna perdita registrata.');
  const recuperi = h('div', { class: 'recuperi-umanita' },
    u.avvisi?.length ? h('p', { class: 'riquadro attenzione' }, u.avvisi.join(' ')) : null,
    u.recuperi.length ? h('ul', {}, u.recuperi.map((x, i) => h('li', {}, h('strong', {}, `+${x.punti}`), x.legacy ? ` ${x.nota || 'recupero concesso dal Direttore'} (prima della procedura, A.111)` : ` Riabilitazione (${x.nota})${x.riconsumato ? ': riconsumato, impianto reinstallato (A.69)' : ''}`,
      h('button', { type: 'button', class: 'btn btn-piccolo', title: 'Toglie il recupero registrato per errore',
        onclick: () => conMotivoMaster(ctx, { titolo: `Togliere il recupero di ${x.punti} UMN?`, testo: 'Solo se era stato registrato per errore.', conferma: 'Togli il recupero' }, () => ctx.azioni.umanita(togliRecupero(blocco, i))) }, 'Togli')))) : null,
    h('p', { class: 'nota' }, 'L’Umanità si recupera soltanto con la Riabilitazione, dopo la rimozione di un impianto: una volta per perdita, fino a UMN 20 (A.70, A.92).'));

  return [
    testa,
    versoInventario,
    installati.length
      ? famiglie.map((f) => sezione(f, h('div', { class: 'armi-tab' }, installati.filter((r) => (r.def?.famiglia ?? 'Impianti personalizzati') === f).map(schedaImpianto))))
      : sezione('Impianti installati', h('p', { class: 'vuoto' }, 'Nessun impianto installato.')),
    pannelloIntervento(),
    nonInstallati ? sezione('Impianti nell’inventario, non installati', nonInstallati) : null,
    sezione('Perdite e recuperi di Umanità', perdite, recuperi),
  ];
}

/**
 * Riga «Gradi taumaturgici» in fondo al riquadro Incantesimi della tab Poteri (Magia sez. 1): Grado
 * complessivo con le Classi che contribuiscono; nel tooltip la provenienza e il livello massimo che
 * ne deriva. Valore calcolato (src/incantesimi.js → gradiTaumaturgici); senza Classi taumaturgiche
 * non compare.
 */
function rigaGradiTaumaturgici(ctx) {
  const g = gradiTaumaturgici(ctx.tab.scheda, ctx.dati);
  if (!g) return null;
  return h('p', { class: 'nota gradi-taumaturgici' }, 'Gradi taumaturgici: ', infoValore(h('strong', {}, g.testo), {
    titolo: `Gradi taumaturgici: ${g.gradi}`,
    sottotitolo: 'Somma dei Gradi delle Classi taumaturgiche (Magia sez. 1)',
    provenienza: g.provenienza,
  }));
}

function tabMagia(ctx, d) {
  return [
    h('div', { class: 'magia-testa' },
    h('div', { class: 'griglia-tavolo' },
      riquadroPM(ctx),
      h('div', { class: 'contatore-tavolo' }, h('h3', {}, 'Incantesimi'),
        h('p', { class: 'valore-tavolo' }, h('strong', {}, String(d.conosciuti)), h('span', {}, ` / ${d.quota}`)),
        // lotto 242: l'indice degli incantesimi conosciuti, con il salto alla scheda
        indiceIncantesimi(ctx, gruppiIncantesimi(ctx, d)),
        h('p', { class: 'nota' }, `Livello massimo di lancio: ${d.livelloMassimo}`),
        // Magia sez. 2 e 3, con i Talenti di magia (regole.json → lancio)
        (() => {
          const mg = ctx.tab.scheda.magia;
          if (!mg) return null;
          return h('p', { class: 'nota' },
            `Focalizzazione ${segno(mg.focalizzazioneVa)} a Potere · Ingaggio ${segno(mg.penalitaIngaggio)} a Potere · Armi da lancio negli Incantesimi ${segno(mg.tiroArmiDaLancio)}`,
            mg.contromagia ? ` · Contromagia ${segno(mg.contromagia.penalita)} VA${mg.contromagia.serveConoscenza ? ', solo Incantesimi conosciuti' : ', anche Incantesimi non conosciuti'}` : null,
            mg.magiaOccultata ? ' · Magia Occultata: per contrastarti serve una Prova di Occultismo' : null);
        })(),
        (() => {
          // uso specifico «lancio» (armatura, §7.11.1): accanto ai PM, con il VA di Potere per lanciare
          const potere = ctx.tab.scheda.abilita?.find((a) => a.nome === 'Potere');
          const usi = (potere?.usiSpecifici ?? []).filter((u) => u.uso === 'lancio');
          return usi.length ? h('p', { class: 'lancio-potere' }, 'Potere per lanciare: ', valoriUso('Potere', usi)) : null;
        })(),
        rigaGradiTaumaturgici(ctx)),
      // incantesimi lanciati con una durata (src/durate-incantesimi.js)
      riquadroIncantesimiInCorso(ctx)),
    sezione(`Prove di Potere (scala ${d.scalaPotere})`,
      h('div', { class: 'tabella-scorre' }, h('table', { class: 'tabella compatta' },
        h('thead', {}, h('tr', {}, h('th', {}, 'Livello'), h('th', {}, 'Prova'))),
        h('tbody', {}, d.scala.map((r) => h('tr', {}, h('th', { scope: 'row' }, r.livelli), h('td', {}, r.prova)))))))),
    ...elencoUnificato(ctx, d),
  ];
}

/**
 * Lotto 242 (ritocco 1, visto al tavolo da Marcello): le riserve esterne stanno in fondo alla tab Poteri, dopo i poteri. Prima
 * stavano fra il riquadro dei PM e gli incantesimi e spingevano giù quello che si usa a ogni turno.
 */
function sezioneRiserveEsterne(ctx) {
  const contenitori = ctx.tab.scheda.equipaggiamento?.contenitori ?? [];
  if (!contenitori.length) return null;
  const perLancio = ctx.dati.regole.chroma?.contenitori_per_lancio ?? 1;
  return sezione('Riserve esterne',
    h('p', { class: 'nota' }, `Magia sez. 6: il costo di un lancio si paga con i PM personali, con ${perLancio === 1 ? 'un solo contenitore' : `al massimo ${perLancio} contenitori`} trasportato, sintonizzato e compatibile, o con entrambi. Possedere PM in un contenitore non evita lo svenimento a 0 PM personali. I PM dei cristalli si modificano nel riquadro Punti Magia, in cima alla tab.`),
    h('div', { class: 'armi-tab' }, contenitori.map((c) => schedaContenitore(ctx, c))));
}

/**
 * Attivazione di un incantesimo infuso (Magia §24.2; Rigenerazione §25.4): costo in PM della versione
 * dalla riserva integrata, senza Prove; tempo di attivazione. Nella tab Artefatti con il pulsante
 * «Attiva» (scala la riserva, annullabile); in Poteri «Da artefatti» in sola lettura.
 */
function attivazioneInfusaUi(ctx, x, r, riserva, opz) {
  const info = r ? infoArtefattoVoce(r, ctx.dati) : null;
  const infusi = infusiDi(info);
  if (!infusi.length) return null;
  // più proprietà infuse (Pietra della Vigilanza): una riga per ciascuna, la riserva è condivisa
  return infusi.length === 1 ? attivazioneInfusaRiga(ctx, x, infusi[0], riserva, { ...opz, indice: 0 }) : h('div', {}, infusi.map((i, n) => attivazioneInfusaRiga(ctx, x, i, riserva, { ...opz, indice: n })));
}

function attivazioneInfusaRiga(ctx, x, infuso, riserva, opzioni) {
  return regioneVivaSe(['pmAttuali', `chroma:${riserva?.uid ?? x.uid}`], () => attivazioneInfusaRigaCorpo(ctx, x, infuso, riserva, opzioni));
}

function attivazioneInfusaRigaCorpo(ctx, x, infuso, riserva, { conPulsante, indice = 0 }) {
  const pm = riserva ? ctx.sessione.chroma?.[riserva.uid]?.pmAttuali ?? 0 : 0;
  const a = attivazioneInfusa(infuso, riserva ?? null, { pm, personali: ctx.sessione.pmAttuali, sintonizzato: x.sintonizzato, deposito: x.deposito }, ctx.dati);
  if (!a) return h('p', { class: 'nota motivo' }, `Incantesimo infuso «${infuso.incantesimo}» non trovato fra gli incantesimi.`);
  // Magia §26.2: Esclusiva solo dalla riserva interna; Universale anche con PM personali, una sola fonte esterna
  const universale = a.alimentazione === 'universale';
  const quote = a.pagamento && universale && a.pagamento.personali ? `${a.pagamento.interna} dalla riserva e ${a.pagamento.personali} personali` : `${a.pm} PM dalla riserva dell’Artefatto`;
  return h('div', { class: 'attivazione-infusa' },
    h('p', {}, h('strong', {}, `${a.incantesimo} ${a.livello}: `), `${quote} · ${a.tempo} · nessuna Prova (Magia §24.2${a.energie ? ', §25.4' : ''}) · proprietà ${nomeAlimentazione(a.alimentazione, ctx.dati)} (§26.2).`),
    a.motivo ? h('p', { class: 'nota motivo' }, `Avviso: ${a.motivo}. Si può attivare comunque.`) : null,
    // 20/10: «Lancia!» apre lo stesso pannello degli incantesimi conosciuti (src/ui/lancio.js → pannelloLancioOggetto)
    conPulsante ? h('button', { type: 'button', class: `btn primario${a.motivo ? ' con-avviso' : ''}`, title: a.motivo ?? 'Apre il pannello di attivazione: costo, Azioni, durata e bersagli',
      onclick: () => { ctx.ui.lancio = { nome: a.incantesimo, passo: 0, da: `${x.uid}#${indice}` }; ctx.azioni.ridisegna(); } }, 'Lancia!') : null);
}

/**
 * Tavolo del Master, pezzo 6: il master ha cambiato la scheda mentre il giocatore aveva modifiche non
 * ancora salvate nella cartella. «Aggiorna» prende la versione del master, «Tieni la mia» la sovrascrive.
 */
function avvisoMaster(a) {
  if (!a) return null;
  if (a.conCoda) {
    const c = a.conCoda;
    return h('div', { class: 'riquadro attenzione avviso-master', role: 'alert' },
      h('p', {}, h('strong', {}, c.messaggio)),
      h('ul', { class: 'nota' }, ...c.righe.map((r) => h('li', {}, r))),
      a.differenze.length ? h('p', {}, 'Nella versione del Direttore: ', a.differenze.join('; '), '.') : null,
      h('p', { class: 'nota' }, c.spiegazione),
      h('div', { class: 'riga-azioni' },
        h('button', { type: 'button', class: 'btn primario', onclick: a.vedi, title: c.vediTitolo }, c.vedi),
        h('button', { type: 'button', class: 'btn', onclick: a.scarta, title: c.scartaTitolo }, c.scarta)));
  }
  return h('div', { class: 'riquadro attenzione avviso-master', role: 'alert' },
    // parte E (21/10/2026): il messaggio leggibile, «"Aiko" è stata modificata da … … fa» — non sovrascrive,
    // non fonde, non inventa: il giocatore sceglie. Quale PG e quale file (bug del 04/10/2026): chi legge
    // capisce se è davvero il suo personaggio, e c'era una modifica non ancora salvata nella cartella.
    h('p', {}, h('strong', {}, a.messaggio), a.file ? ` (file ${a.file})` : null,
      ' Avevi una modifica non ancora salvata nella cartella.'),
    a.differenze.length ? h('p', {}, 'Nella versione del master: ', a.differenze.join('; '), '.') : null,
    h('div', { class: 'riga-azioni' },
      h('button', { type: 'button', class: 'btn primario', onclick: a.aggiorna, title: 'Prende la versione del master; la tua ultima modifica si perde' }, 'Aggiorna'),
      h('button', { type: 'button', class: 'btn', onclick: a.tieni, title: 'Salva la tua versione al posto di quella del master, solo se nel frattempo non l’ha cambiata ancora' }, 'Tieni la mia')),
    h('p', { class: 'nota' }, 'Finché non scegli, la scheda resta salvata nel browser ma non nella cartella. La scelta va nel registro dello scontro.'));
}
