// Server di Mutant con la cartella dei personaggi (branch tavolo-direttore, pezzo 0a; docs/tavolo-direttore.md).
// Serve l'app come `npx serve .` (Cache-Control: no-cache per js, css, json e html, come serve.json)
// e in più salva e legge i personaggi in personaggi/. Nessuna dipendenza: solo moduli di Node.
//   node server.mjs                 http://localhost:3000 e, dalla stessa rete Wi-Fi, http://<IP>:3000: ascolta su
//                                    tutte le interfacce e stampa gli indirizzi per i giocatori (src/rete.js)
//   node server.mjs --solo-locale   solo da questo computer (127.0.0.1); --rete resta accettato, non serve più
//   PORTA=8080 node server.mjs      altra porta (oppure --porta=8080)
//   --senza-avvisi                    nessun avviso a Marcello (tools/avvisi.mjs; anche con --cartella=…)
//   --salvataggi=<dir> --autosave=<dir> --config-salvataggi=<file>
//                                    salvataggi (tools/salva-sessione.mjs): di norma salvataggi/, autosave/ e
//                                    config-salvataggi.json dell'app; con --cartella=… accanto alla cartella di prova
//   --cartella=<dir> --tavolo=<dir> --scontri=<dir> --nemici=<dir> --veicoli=<dir> --scene=<dir> --mappe=<dir> --musica=<dir>
//                                    altre cartelle per personaggi, tavolo, scontri, bestiario, veicoli,
//                                    scene e immagini delle mappe (prove, più campagne)
// API (JSON):
//   GET /api/ping                      { ok: true, app: 'mutant', cartella: 'personaggi', versione, avviato, pid }: l'app
//                                      capisce che il server c'è; un nuovo avvio riconosce un Mutant già acceso
//   node server.mjs --sostituisci      se la porta è occupata da un Mutant, lo ferma senza chiedere (avvii senza console)
//   GET /api/rete                      { porta, soloLocale, indirizzi: [{ nome, indirizzo, url }], altri, tuttiPerDubbio }:
//                                      gli indirizzi per i giocatori (riquadro «Collega i giocatori» della plancia)
//   GET /api/personaggi                [{ file, nome, livello, data, mtime, dimensione }] dei file in personaggi/
//   GET /api/personaggi/<file>         il file com'è (testo dell'export, byte per byte)
//   PUT /api/personaggi/<file>         scrive il file (corpo = testo dell'export); risponde { file, mtime }.
//                                      Con l'intestazione X-Mutant-Mtime (la data letta) scrive solo se il file
//                                      non è cambiato nel frattempo, altrimenti 409 con la data attuale (plancia).
//                                      Con X-Mutant-Nuovo: 1 scrive solo se il file non c'è ancora, altrimenti
//                                      409 con { esiste: true } («Aggiungi PG al tavolo»: non sovrascrive mai)
//   GET /api/tavolo                    selezione del Tavolo del Master: { versione, personaggi: [nomi] }
//   PUT /api/tavolo                    la salva in tavolo/sessione.json (fuori da git come personaggi/)
//   GET /api/avvisi                    il diario del Direttore (lotto 249): { da_leggere, grosse, voci: [...] }
//   POST /api/avvisi                   { chi, cosa, numeri?, motivo?, dove?, gravita? }: una voce, da chiunque (il
//                                      tablet e il PC del Direttore); il server scrive «da» e l'ora
//   POST /api/avvisi/letti             { ids: [...] | 'tutte' }, solo dal PC del Direttore: segna lette le voci,
//                                      che **restano** (non cancella niente, qui né nello storico)
//   GET /api/momento                   scena e capitolo della campagna (lotto 175, A.233): { scena, capitolo, ultimo? }
//   POST /api/momento                  { azione: 'scena' | 'capitolo' | 'annulla' }, solo dal PC del master (403 dai
//                                      tablet): numeri in tavolo/momento.json; non scrive nei file dei personaggi
//   GET /api/scontri                   scontri e bozze in scontri/: [{ id, nome, stato, round, revisione, mtime, nemici? }]
//   GET /api/scontri/<id>              lo scontro (src/scontro.js) o la bozza (src/preparazione.js, stato «bozza»);
//                                      a un dispositivo che non è il PC del master arriva filtrato (12/10, punto 2:
//                                      src/scontro.js → scontroPerGiocatori): dei nemici solo id, nome, tipo e lato
//   POST /api/scontri/<id>/riga        { testo }: una riga nel registro dello scontro aperto (i tiri di dado e gli
//                                      attacchi della scheda, anche dal tablet); la scrive il server, revisione +1
//   PUT /api/scontri/<id>              solo dal PC del master (12/10): lo salva se `revisione` è quella del file (altrimenti 409 con lo
//                                      scontro attuale) e porta la revisione a +1; uno scontro «chiuso» o
//                                      una bozza eliminata passa in scontri/archivio/ (non si cancella)
//   GET /api/veicoli                   registro dei veicoli in veicoli/ (A.91): i record completi, con mtime
//   GET /api/veicoli/<id>              un record (src/veicoli-registro.js)
//   PUT /api/veicoli/<id>              lo salva se `revisione` è quella del file (altrimenti 409 con il record attuale)
//   GET /api/nemici                    bestiario in nemici/: [{ file, mtime, nemico } | { file, mtime, errore }];
//                                      /api/nemici* risponde 403 a chi non è il PC del master (12/10, punto 2)
//   POST /api/esempi                   copia esempi/ (PG) in personaggi/ ed esempi/nemici/ in nemici/, solo i
//                                      file che lì non ci sono: { copiati: [...], saltati: [...] }
//   PUT /api/nemici/<id>               salva nemici/<id>.json se è valido (data/formato_nemici.json,
//                                      src/validate.js → validaNemico); altrimenti 400 con gli errori
//   Mappa di battaglia (lotto 1 di docs/battlemap/piano.md; limiti in data/mappa.json):
//   GET /api/scene                     scene in scene/: [{ id, nome, revisione, mappa, colonne, righe, token, collegamento, mtime }]
//   GET /api/scene/<id>                la scena completa (src/mappa/scena.js), solo dal PC del master (12/10, punto 2:
//                                      ha i token nascosti e i muri sotto la nebbia); agli altri 403
//   GET /api/scene/<id>?vista=giocatori  la scena filtrata (src/mappa/vista.js): niente token o template nascosti,
//                                      niente token, muri e terreno sotto la nebbia, solo la copia ridotta
//   PUT /api/scene/<id>                la salva se è valida e se `revisione` è quella del file (altrimenti 409 con
//                                      la scena attuale); le immagini nominate devono essere in mappe/; con
//                                      archiviata: true passa in scene/archivio/ (non si cancella)
//   GET /api/vista-giocatori?firma=…   la vista giocatori della scena in gioco (lotto 4): quella scelta dal master
//                                      o, in automatico, la più recente collegata allo scontro aperto; i token
//                                      visibili con lato, nome, immagine, quota dei PV e turno; { invariata } se la
//                                      firma è quella dell'ultima risposta
//   GET|PUT /api/vista-giocatori/scelta  { scena: id | null } in tavolo/mappa-giocatori.json (null = automatica)
//   PUT /api/vista-giocatori/diretta   il movimento in diretta del master (src/mappa/diretta.js): token scelto, area,
//                                      percorso, ZoC; null = nessuna selezione. Non si salva: resta in memoria
//   POST /api/vista-giocatori/adatta   le viste giocatori aperte fanno «Adatta allo schermo» (evento «adatta»)
//   GET /api/vista-giocatori/diretta   flusso di eventi (text/event-stream) per la vista giocatori: «diretta» con lo
//                                      stato già filtrato (nessun nascosto, niente sotto la nebbia), «aggiorna» quando
//                                      scena, scontro o scelta cambiano (la vista si rilegge subito)
//   GET /api/vista-giocatori?pg=<chiave>  (fase 2, lotto 7) come sopra, più `pgs` (i PG della scena, per «Sono…») e
//                                      `io`: il PG del tablet con mini-scheda (PV, PM, Stati), permesso di muovere e area
//                                      (solo Q fuori dalla nebbia, senza ostacoli nascosti); segna il tablet come collegato
//   POST /api/vista-giocatori/movimento  { scena, pg, a: [x, y], fascia: 1–3, prova? }: il movimento del giocatore dal
//                                      tablet, rifatto sulla scena completa (src/mappa/tablet.js): solo il proprio PG,
//                                      al proprio turno (o sempre, scena.tablet.movimento), non con il blocco del master;
//                                      con prova: true solo il percorso e il costo; altrimenti scrive la scena (revisione
//                                      +1, voce per Ctrl+Z del master) e gli Attacchi di Opportunità nel registro
//   POST /api/vista-giocatori/linea    { scena, pg, token | q }: la linea di tiro dal PG del tablet (08/10), con i soli
//                                      token che il giocatore vede; distanza, Copertura, protetto, luce. Non scrive nulla;
//                                      resta in memoria (12/10, punto 5) e arriva al master e allo schermo dei giocatori
//                                      finché il giocatore la toglie ({ pg, togli: true }) o passa il turno
//   GET /api/vista-giocatori/linee     le linee di tiro dei tablet adesso: { linee: [...] } (la mappa del master)
//   GET /api/vista-giocatori/diretta?pg=<chiave>  il flusso di eventi di un tablet: in più «avviso» (campanellino)
//   GET /api/tablet                    { collegati: [chiavi dei PG con un tablet collegato] } per il master
//   POST /api/tablet/avviso            { pg, nome, tipo: muovi | turno }: «Il master ti chiede di muovere <PG>» (o «Tocca a
//                                      te») ai tablet di quel PG, scheda o mappa aperta; { consegnati }
//   GET /api/tablet/eventi?pg=<chiave> flusso di eventi della scheda del PG sul tablet: solo «avviso» (08/10)
//                                      «Tocca a te» lo manda il server quando, salvando lo scontro, il turno passa a un PG
//                                      e una scena dello scontro ha tablet.avvisoTurno
//   GET /api/scene/<id>?revisione=N    { invariata: true } se la scena è ancora alla revisione N (il master la rilegge
//                                      solo se un tablet l'ha cambiata)
//   GET /api/ritratti/<chiave>         il ritratto del PG (dalla sua scheda), per i token della vista giocatori
//   GET /api/mappe                     immagini in mappe/: [{ file, dimensione, mtime }]
//   GET /api/musica                    musica di fondo in musica/ (07/10): [{ file, dimensione }], formati di
//                                      data/mappa.json → audio.musica.formati
//   GET /api/musica/<file>             il file audio, anche a pezzi (Range), per la ripetizione continua
//   GET /api/mappe/<file>              l'immagine (in cache: il nome contiene l'impronta del contenuto)
//   POST /api/mappe?nome=…[&ridotta=1] corpo = JPG, PNG o WEBP: lo salva come <nome>-<impronta>[-ridotta].<est>
//                                      e risponde { file, tipo, larghezza, altezza, dimensione }; ridotta=1
//                                      controlla il lato massimo della copia per i tablet
//   Salvataggi (08/10, tools/salva-sessione.mjs): autosave ogni N minuti in autosave/ (solo se qualcosa è cambiato) e
//   GET /api/salvataggi                { attivo, locale, autosave: { quando, file, dimensione } | null, ultimo }
//   POST /api/salva-sessione           il salvataggio completo («Salva sessione»): zip in salvataggi/, Drive, ntfy;
//                                      risponde con l'esito ({ ok, riga, drive, ntfy, … })
//   POST /api/istantanea               «Manda lo stato» (lotto 196), solo da questo PC: zip dei personaggi nella
//                                      cartella sincronizzata col cloud; nessun salvataggio completo, nessuna rete
//   POST /api/spegni                   «Spegni Mutant», solo da questo PC (403 dagli altri): salvataggio completo,
//                                      esito, poi il server si spegne (codice 42: avvia-server.bat chiude la finestra)
//   «Il tablet è una vista» (21/10/2026, src/dispositivi.js, tavolo/dispositivi.json): un dispositivo (tablet) è
//   identificato dall'intestazione X-Mutant-Dispositivo (generata una volta dal browser, src/ui/dispositivo.js);
//   può scrivere solo il personaggio che ha scelto.
//   GET /api/dispositivo               con X-Mutant-Dispositivo: { pgId, pgNome } | null (non ha ancora scelto)
//   POST /api/dispositivo              con X-Mutant-Dispositivo, corpo { pgId, pgNome? }: sceglie (o cambia) il
//                                      personaggio di questo dispositivo; pgId deve esistere fra i personaggi
//   GET /api/dispositivi               solo dal PC del master: l'elenco di chi è collegato e a quale PG
//   PUT /api/dispositivi/<id>          solo dal PC del master, corpo { pgId, pgNome? } o { pgId: null } per
//                                      togliere l'abbinamento: corregge l'associazione di quel dispositivo
//   PUT /api/personaggi/<file> rifiuta (403) la scrittura di chi ha dichiarato X-Mutant-Da: giocatore e porta
//   un X-Mutant-Dispositivo associato a un personaggio diverso, o nessuno ancora; senza l'uno o l'altro intestazione
//   (client di prima, strumenti, test) il controllo non si applica, come le altre migrazioni silenziose.
//   «Si può modificare offline, e al rientro Davide approva» (21–22/10/2026, src/giornale.js, src/rientro.js,
//   tavolo/rientro.json): un tablet offline accoda le OPERAZIONI (non lo stato finale), col suo identificativo.
//   POST /api/personaggi/<file>/giornale  corpo { operazioni, ritira? }: NON applica niente — mette le operazioni in
//                                      attesa del Direttore; idempotente (ripresentarle non le duplica, e una
//                                      già decisa non torna in attesa); risponde { inAttesa: [id,…], decise:
//                                      { id: 'approvata' | 'scartata' } }, cioè che cosa è passato e che cosa
//                                      no. Stesso controllo «scrive solo il proprio» di PUT.
//   GET  /api/rientro                  (solo dal PC del Direttore) l'elenco per la schermata di rientro:
//                                      personaggio per personaggio, in ordine di ora, con le due versioni dei
//                                      conflitti veri.
//   POST /api/rientro                  (solo dal PC del Direttore) corpo { pgId, decisioni: { id: 'approva' |
//                                      'scarta' } }: applica le approvate al file e registra gli esiti. Quello
//                                      che non è nelle decisioni resta in attesa: chiudere non è scartare.
// Nessuna cancellazione dal server: i file vecchi si tolgono a mano dalla cartella.
import './tools/guardia-subito.mjs'; // lotto 150: la guardia sulle cartelle vere si accende da sola in una prova
import { proteggiBlocchiMaster } from './src/correzioni-master.js';
import { controllaTalentiDaTablet } from './src/talenti-tablet.js';
import { controllaLivelloDaTablet } from './src/livello-px.js';
import { controllaPuntiDaTablet } from './src/sposta-punti.js';
import { controllaTiriDaTablet } from './src/tiri-avanzamento.js';
import { normalizzaAvanzamento } from './src/avanzamento-tablet.js';
import { confermaAdeguamentoLegittima } from './src/adeguamento-abilita.js';
// lotto 215: chiave del PG → { riga, assegnati, monte, quando }, solo in memoria
const avanzamentiTablet = new Map();
import { nuoviPremiDoppi } from './src/px-partita.js';
import { createServer } from 'node:http';
import { readFileSync, createReadStream } from 'node:fs';
import { readFile, writeFile, readdir, stat, mkdir, rename, copyFile, unlink, constants } from 'node:fs/promises';
import { extname, join, normalize, sep, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { networkInterfaces } from 'node:os';
import { createHash, randomBytes } from 'node:crypto';
import { createInterface } from 'node:readline/promises';
import { chiOccupa, testoDomanda, risposteSi, fermaMutant, sorvegliaFinestra } from './src/porta-occupata.js';
import { indirizziRete, testoAvvio } from './src/rete.js';
import { avvisa, registraErrore } from './tools/avvisi.mjs';
import { leggiConfigAvvisi } from './tools/config-avvisi.mjs';
import { creaGestore, leggiConfig } from './tools/salva-sessione.mjs';
import { avvisoCartellaVuota, postiSalvataggi, rigaSalvataggio } from './tools/ripristina.mjs';
import { bordoToken } from './src/mappa/colori.js';
import { riapri as riapriScontro, chiudi as chiudiScontro, validaScontro, rigaOpportunita, rigaAiutoMaster, rigaMovimentoAvvisato, diTurno, registraRiga, scontroPerGiocatori } from './src/scontro.js';
import { nuovoDiario, normalizzaDiario, aggiungi as aggiungiAvviso, nuovaVoce as nuovaVoceAvviso, segnaLetti as segnaLettiAvvisi, vista as vistaAvvisi } from './src/avvisi-direttore.js';
import { validaBozza, STATO_BOZZA_ELIMINATA } from './src/preparazione.js';
import { NOME_FILE, fileProvvisorio, ultimiPerPersonaggio, ultimiPerPg, fileAttuale, chiaveDaFile, chiavePersonaggio } from './src/cartella.js';
import { conMetadati, serveCopia, copieDaTogliere, idPersonaggio, cartellaStorico, nomeCopiaStorica, CARTELLA_STORICO } from './src/storico-personaggi.js';
import { associazioneDi, dispositivoVisto, conAssociazione, senzaAssociazione, puoScrivere, elencoDispositivi } from './src/dispositivi.js';
import { normalizzaMomento, avanzaMomento, annullaMomento, momentoPubblico } from './src/momento.js';
import { aggiungiOperazioni, normalizzaRientro, rigaOperazione, applicaDecisioni, registraDecisioni, inAttesaDi, righeRitirate, vediRitirate } from './src/rientro.js';
import { NOME_MARCATORE, statoInstallazione, statoDaRuolo } from './src/copia-di-lavoro.js';
import { leggiRuolo } from './tools/ruolo-pc.mjs';
import { cartellaDati, migraSeServe } from './tools/dati-pc.mjs';
import { validaRecord, ID_VEICOLO, migraVeicoli, eRiferimento, stessaChiave } from './src/veicoli-registro.js';
import { normalizzaVeicoli, erroreEsemplareUnico, erroreDoppioneVeicolo, quandoNato } from './src/veicoli.js';
import { CARTELLA_CANCELLATI, citazioniVeicolo, fraseDiConferma, nomeCopia, copiaDiSicurezza, copiaValida, ripristinaDaCopia, rigaCopia } from './src/veicoli-cancella.js';
import { caricaDati } from './src/rules.js';
import { validaNemico, formattaErrore } from './src/validate.js';
import { validaScena, riassuntoScena, ID_SCENA, FILE_MAPPA } from './src/mappa/scena.js';
import { movimentoDelRound } from './src/mappa/annulla.js';
import { vistaGiocatori } from './src/mappa/vista.js';
import { mappaSemplice } from './src/mappa/semplice.js';
import { apriNebbiaConPg } from './src/mappa/visuale.js';
import { validaDiretta, direttaPerGiocatori, visibileAiGiocatori } from './src/mappa/diretta.js';
import { avversariZoc } from './src/mappa/zoc.js';
import { dimensioniImmagine } from './src/mappa/immagine.js';
import { pezziDellaScena } from './src/mappa/partecipanti.js';
import { fermaSeSconosciuti, ARGOMENTI } from './tools/argomenti.mjs';
import { controllaAvvioDiProva, cartelleReali, installaGuardiaScrittura, copiaDiProvaDi } from './tools/protezione-reali.mjs';
import { vistaPlancia } from './src/tavolo.js';
import { INTESTAZIONE as INTESTAZIONE_AIUTO, rifiutoAiuto, assegnaAiuto, ruoloValido, ruoloDopoScontro, eAiuto, pgDaMuovere, ruoloPubblico } from './src/mappa/aiuto-master.js';
import { pgDellaScena, pezzoDelPg, areaPerTablet, provaMovimento, eseguiMovimentoGiocatore, impostazioniTablet, miniScheda, fondiMovimentiTablet, lineaPerTablet } from './src/mappa/tablet.js';
import { indiceGalleria, nomeFileGalleria, conVoce, conMostrata, senzaMostrata, togliDaiGiocatori, senzaImmagine, galleriaGiocatori, immagineAiGiocatori, FILE_GALLERIA } from './src/galleria.js';

const RADICE = fileURLToPath(new URL('.', import.meta.url));
const CARTELLA = 'personaggi';
const TAVOLO = 'tavolo';
const SCONTRI = 'scontri';
const ID_SCONTRO = /^[a-z0-9-]{1,60}$/;
// fusione delle scritture (08/10): per ogni file di scena, le revisioni scritte da un movimento dal tablet
// (revisione → id del movimento). Un PUT del master su una revisione vecchia si fonde se in mezzo ci sono solo queste.
const revisioniTablet = new Map();
const NEMICI = 'nemici';
const VEICOLI = 'veicoli';
const SCENE = 'scene';
const MAPPE = 'mappe';
const MUSICA = 'musica';
const GALLERIA = 'galleria'; // N1: le immagini da mostrare ai giocatori
const PX = 'px'; // A.161: calcolatore e archivio «PX della partita» del Direttore (solo master)
const FILE_PX = 'px.json';
const FILE_DISPOSITIVI = 'dispositivi.json'; // 21/10: dentro tavolo/, come sessione.json
const FILE_RIENTRO = 'rientro.json'; // le modifiche fatte offline, in attesa del Direttore (src/rientro.js), dentro tavolo/
const ID_DISPOSITIVO = /^[A-Za-z0-9_-]{6,64}$/;
const isOggetto = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const ID_NEMICO = /^[a-z0-9-]{1,60}$/;

const TIPI = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon',
  '.pdf': 'application/pdf', '.txt': 'text/plain; charset=utf-8', '.md': 'text/markdown; charset=utf-8',
  '.woff2': 'font/woff2', '.woff': 'font/woff',
  // suoni della mappa (07/10): effetti in Sounds/ e musica di fondo
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.aac': 'audio/aac',
};
// come serve.json: «**/*.@(js|css|json|html)» → Cache-Control: no-cache (docs/cache.md)
const NO_CACHE = new Set(['.js', '.mjs', '.css', '.json', '.html']);

/** Nome di un file personaggio: lo stesso dell'export (src/cartella.js → NOME_FILE, condiviso con la plancia). */
export { NOME_FILE };
const MASSIMO = 10 * 1024 * 1024; // un ritratto grande resta ben sotto

// Identità dei personaggi (bug del 04/10/2026, «Lucas» e «LUCAS»): ogni file porta l'identificativo «pg» del suo
// personaggio (src/character.js → nuovoPg). L'elenco lo riporta, così la scheda riconosce il suo file dal «pg» e non
// dal nome; una scrittura non va mai su un file che contiene un altro personaggio.
const cacheFile = new Map();
/** { pg, nome } del personaggio in un file (letto una volta per data e dimensione del file). */
async function personaggioDelFile(dove, s = null) {
  const st = s ?? await stat(dove);
  const c = cacheFile.get(dove);
  if (c && c.mtime === st.mtimeMs && c.dimensione === st.size) return c.pg;
  let pg = { pg: null, nome: null, aggiornato: null };
  try {
    const o = JSON.parse(await readFile(dove, 'utf8'));
    // `aggiornato`: quando il server ha scritto il file (nel file, quindi resta anche dopo uno zip e un ripristino):
    // serve a capire quale file è l'attuale (src/cartella.js → fileAttuale)
    pg = { pg: typeof o?.pg === 'string' ? o.pg : null, nome: typeof o?.scelte?.nome === 'string' ? o.scelte.nome.trim() : null,
      aggiornato: typeof o?.aggiornato_il === 'string' ? o.aggiornato_il : null };
  } catch { /* file illeggibile: senza identificativo */ }
  cacheFile.set(dove, { mtime: st.mtimeMs, dimensione: st.size, pg });
  return pg;
}
/** Nome di file per il confronto: Windows non distingue le maiuscole; gli accenti confondono chi legge. */
const formaFile = (f) => String(f).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/**
 * Questa installazione è una copia di lavoro? (20/10/2026) Lo dice il file COPIA-DI-LAVORO.txt, nella cartella
 * dell'applicazione o in quella dei personaggi: basta crearlo, senza toccare il codice. Sul PC del Direttore non c'è.
 * La prima riga del file è una nota libera che l'app mostra accanto all'avviso.
 */
function leggiMarcatore(radice, cartella) {
  let marcatore = statoInstallazione(null);
  for (const dove of [join(radice, NOME_MARCATORE), join(cartella, NOME_MARCATORE)]) {
    try { marcatore = statoInstallazione(readFileSync(dove, 'utf8')); break; } catch { /* non c'è: si prova il posto dopo */ }
  }
  // 25/10/2026 («un ingresso solo»): il ruolo scelto da Mutant.bat vale sopra il file; senza ruolo, come prima
  let ruolo = null;
  try { ruolo = leggiRuolo(radice); } catch { /* profilo non leggibile: come prima */ }
  // lotto 252: la copia di prova della cartella in uso (tools/copia-di-prova.mjs) vale sopra il ruolo del PC
  let copia = null;
  try {
    const c = copiaDiProvaDi(cartella);
    if (c) copia = { creata: c.creata, daDove: c.da_dove ?? '' };
  } catch { copia = null; }
  return statoDaRuolo(ruolo, marcatore, copia);
}

/**
 * «Un originale solo» (20/10/2026): la copia del file prima di sovrascriverlo, in `personaggi/storico/<id>/<data-ora>.json`.
 * L'id è quello stabile del personaggio (il suo `pg`, o il «Nome» del file per i file di prima). Si tiene una copia ogni
 * dieci minuti al massimo e si conservano le ultime quaranta (src/storico-personaggi.js). Nessun elenco dell'app mostra
 * questa cartella: `storico` non passa il filtro NOME_FILE dei file dei personaggi.
 */
async function archivia(cartella, file, prima) {
  if (!prima) return null;
  const id = idPersonaggio(prima, chiaveDaFile(file));
  if (!id) return null;
  const dove = join(cartella, CARTELLA_STORICO, cartellaStorico(id));
  await mkdir(dove, { recursive: true });
  const ultime = await readdir(dove).catch(() => []);
  if (!serveCopia(prima, { ultime })) return null;
  const nome = nomeCopiaStorica();
  await scriviAtomico(join(dove, nome), Buffer.from(`${JSON.stringify(prima, null, 2)}\n`, 'utf8'));
  for (const x of copieDaTogliere([...ultime, nome])) await unlink(join(dove, x)).catch(() => null);
  return nome;
}

/**
 * Motivo per non scrivere il personaggio `pg` nel file `file`, o null. Il file (o uno con lo stesso nome a meno
 * di maiuscole e accenti, che su Windows è lo stesso file) contiene un altro personaggio: identificativo diverso,
 * oppure un file di prima senza identificativo con un nome scritto diversamente.
 */
async function altroPersonaggio(cartella, file, pg) {
  let nomi;
  try { nomi = await readdir(cartella); } catch { return null; }
  for (const x of nomi.filter((n) => formaFile(n) === formaFile(file))) {
    const suo = await personaggioDelFile(join(cartella, x));
    const diverso = suo.pg ? suo.pg !== pg : x !== file;
    if (diverso) return `il file ${x} contiene un altro personaggio${suo.nome ? ` (${suo.nome})` : ''}: non sovrascritto. Ricarica la pagina: il personaggio verrà salvato in un file con un altro nome.`;
  }
  return null;
}

/**
 * «Modifica master» (12/10): il file attuale di un PG, per confrontare i blocchi del master con quelli di un
 * salvataggio in arrivo: quello con lo stesso nome se c'è, altrimenti il più recente con lo stesso identificativo
 * (nuovo giorno o nuovo livello: il nome del file cambia). null se il PG non ha ancora un file.
 */
async function fileAttualeDelPg(cartella, file, pg) {
  const leggi = async (nome) => { try { return JSON.parse(await readFile(join(cartella, nome), 'utf8')); } catch { return null; } };
  const stesso = await leggi(file);
  if (stesso) return stesso;
  if (!pg) return null;
  let nomi;
  try { nomi = await readdir(cartella); } catch { return null; }
  const suoi = [];
  for (const x of nomi.filter((n) => NOME_FILE.test(n))) {
    const dove = join(cartella, x);
    let st;
    try { st = await stat(dove); } catch { continue; }
    const d = await personaggioDelFile(dove, st);
    if (d.pg === pg) suoi.push({ file: x, mtime: st.mtimeMs, pg, aggiornato: d.aggiornato });
  }
  // 25/10 sera: quale file è l'attuale lo dice una funzione sola (src/cartella.js → fileAttuale), come per l'app e il menu
  const migliore = fileAttuale(suoi);
  return migliore ? leggi(migliore.file) : null;
}

// «Modifica master»: copie del file di un PG prima di una modifica alle sue scelte (cartella fuori da git, con rotazione)
const BACKUP_MASTER = 'backup-master';
const BACKUP_MASTER_MASSIMI = 40;
const NOME_BACKUP = /^[\w .'’()\-]+_prima_\d{8}-\d{6}(?:-\d+)?\.json$/u;

/**
 * POST /api/backup-master { nome, testo } → { file }: salva la copia (solo dal PC del master) e tiene le ultime
 * BACKUP_MASTER_MASSIMI. GET /api/backup-master/<file> → il testo della copia (solo dal PC del master).
 */
async function apiBackupMaster(req, res, percorso, dir, master) {
  if (!master) return json(res, 403, { errore: 'Le copie della «Modifica master» si usano solo dal PC dove gira il server.' });
  if (percorso === '/api/backup-master' && req.method === 'POST') {
    let o;
    try { o = JSON.parse((await leggiCorpo(req)).toString('utf8')); } catch (e) { return json(res, 400, { errore: `contenuto non valido: ${e.message}` }); }
    let pg;
    try { pg = JSON.parse(o?.testo ?? ''); if (pg?.formato !== 'mutant-personaggio') throw new Error('non è un personaggio di Mutant'); } catch (e) { return json(res, 400, { errore: `copia non valida: ${e.message}` }); }
    const base = String(o.nome ?? pg.scelte?.nome ?? 'personaggio').trim().replace(/[^\p{L}\p{N} .'’()-]+/gu, '-').slice(0, 60) || 'personaggio';
    const d = new Date();
    const due = (n) => String(n).padStart(2, '0');
    const quando = `${d.getFullYear()}${due(d.getMonth() + 1)}${due(d.getDate())}-${due(d.getHours())}${due(d.getMinutes())}${due(d.getSeconds())}`;
    await mkdir(dir, { recursive: true });
    let file = `${base}_prima_${quando}.json`;
    for (let n = 2; await stat(join(dir, file)).then(() => true, () => false); n++) file = `${base}_prima_${quando}-${n}.json`;
    await scriviAtomico(join(dir, file), Buffer.from(o.testo, 'utf8'));
    // rotazione: restano le più recenti
    const tutte = [];
    for (const x of (await readdir(dir)).filter((n) => NOME_BACKUP.test(n))) tutte.push({ x, m: (await stat(join(dir, x))).mtimeMs });
    tutte.sort((a, b) => b.m - a.m || b.x.localeCompare(a.x));
    for (const { x } of tutte.slice(BACKUP_MASTER_MASSIMI)) if (x !== file) await unlink(join(dir, x)).catch(() => {});
    return json(res, 200, { file });
  }
  if (percorso.startsWith('/api/backup-master/') && req.method === 'GET') {
    const file = percorso.slice('/api/backup-master/'.length);
    if (!NOME_BACKUP.test(file)) return json(res, 400, { errore: 'nome di copia non valido' });
    try {
      const testo = await readFile(join(dir, file));
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' });
      return res.end(testo);
    } catch { return json(res, 404, { errore: 'copia non trovata (forse tolta dalla rotazione)' }); }
  }
  return json(res, 405, { errore: 'metodo non ammesso' });
}

const json = (res, codice, corpo) => {
  res.writeHead(codice, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' });
  res.end(JSON.stringify(corpo));
};

async function leggiCorpo(req, massimo = MASSIMO) {
  const parti = [];
  let n = 0;
  for await (const p of req) {
    n += p.length;
    if (n > massimo) throw Object.assign(new Error('file troppo grande'), { codice: 413 });
    parti.push(p);
  }
  return Buffer.concat(parti);
}

/** Selezione «al tavolo» (pezzo 1 della plancia): solo nomi di personaggi, senza doppioni. */
function selezione(v) {
  const lista = Array.isArray(v?.personaggi) ? v.personaggi.filter((x) => typeof x === 'string' && x.length > 0 && x.length <= 120) : null;
  if (!lista) throw new Error('serve { personaggi: [nomi] }');
  return { versione: 1, personaggi: [...new Set(lista)] };
}

const leggiJson = async (p) => JSON.parse(await readFile(p, 'utf8'));

// Scritture dei file dei dati (errore del test di Marcello del 07/10/2026 su Windows: «EPERM: operation not permitted,
// rename '…scontro-….json.tmp-…' -> '…scontro-….json'» dopo l'avviso di un Attacco di Opportunità, mentre la plancia
// salvava lo stesso scontro). Due regole:
//  - in coda per file (inCoda): le richieste che scrivono lo stesso file passano una alla volta, dal controllo della
//    revisione alla scrittura; prima due PUT ravvicinate potevano leggere la stessa revisione e sovrapporsi;
//  - rinomina con riprova: su Windows rinominare sopra un file tenuto aperto un attimo da altri (antivirus,
//    indicizzazione, una lettura in corso) fallisce con EPERM, EACCES o EBUSY: si ritenta con attese crescenti e, se
//    non basta, si cancella il file temporaneo e si restituisce l'errore. Nessun temporaneo orfano.
/** Riprova della rinomina: tentativi in tutto, prima attesa in ms, fattore di crescita (15, 30, 60, 120, 240 ms). */
export const RIPROVA_RENAME = { tentativi: 6, attesa_ms: 15, fattore: 2 };
const ERRORI_DA_RIPROVARE = new Set(['EPERM', 'EACCES', 'EBUSY']);
/** Operazioni sul disco sostituibili nei test (una rinomina che fallisce). */
export const operazioniFile = { rename };
const codeFile = new Map();
/** Esegue `lavoro` quando sono finiti i lavori già in coda sullo stesso file; restituisce il suo esito. */
export function inCoda(dove, lavoro) {
  const prima = codeFile.get(dove) ?? Promise.resolve();
  const questo = prima.then(lavoro);
  const fine = questo.then(() => {}, () => {});
  codeFile.set(dove, fine);
  fine.then(() => { if (codeFile.get(dove) === fine) codeFile.delete(dove); });
  return questo;
}
/** rename con la riprova di RIPROVA_RENAME sugli errori di file occupato. */
export async function rinomina(da, a) {
  let attesa = RIPROVA_RENAME.attesa_ms;
  for (let i = 1; ; i++) {
    try {
      return await operazioniFile.rename(da, a);
    } catch (e) {
      if (!ERRORI_DA_RIPROVARE.has(e.code) || i >= RIPROVA_RENAME.tentativi) throw e;
      await new Promise((ok) => setTimeout(ok, attesa));
      attesa *= RIPROVA_RENAME.fattore;
    }
  }
}
/** Scrittura atomica: un file temporaneo e poi la rinomina (una lettura non vede mai mezzo file); il temporaneo non resta. */
export async function scriviAtomico(dove, contenuto) {
  const tmp = nomeTmp(dove);
  try {
    await writeFile(tmp, contenuto);
    await rinomina(tmp, dove);
  } catch (e) {
    await unlink(tmp).catch(() => {});
    throw e;
  }
}
const scriviJson = (dove, v) => scriviAtomico(dove, `${JSON.stringify(v, null, 2)}\n`);

/**
 * Lotto 265: gli scontri chiusi (scontri/archivio/) e «Riapri lo scontro». Sta in una funzione sua perché sono rotte nuove e perché il censimento dei
 * blocchi (tools/blocchi.mjs) dà ai rifiuti il nome della rotta in cui li trova. Torna true se la richiesta era sua.
 */
async function apiScontriChiusi(req, res, percorso, scontri, dopoScrittura = null) {
  const master = !!req.mutantMaster;
  if (percorso === '/api/scontri/archivio' && req.method === 'GET') {
    if (!master) return json(res, 403, { errore: 'Gli scontri chiusi li vede solo il PC del master.' });
    const dir = join(scontri, 'archivio');
    let nomi = [];
    try { nomi = (await readdir(dir)).filter((f) => f.endsWith('.json') && ID_SCONTRO.test(f.slice(0, -5))); } catch { /* nessun archivio */ }
    const lista = [];
    for (const f of nomi) {
      try {
        const s = await leggiJson(join(dir, f));
        if (s.stato !== 'chiuso') continue; // le bozze eliminate stanno nello stesso posto e non sono scontri
        lista.push({ id: s.id, nome: s.nome, round: s.round, chiuso: s.chiuso ?? null, partecipanti: (s.partecipanti ?? []).length, mtime: (await stat(join(dir, f))).mtimeMs });
      } catch { /* file rovinato: non si elenca */ }
    }
    return json(res, 200, lista.sort((a, b) => b.mtime - a.mtime));
  }
  const rp = /^\/api\/scontri\/([^/]+)\/riapri$/.exec(percorso);
  if (rp) {
    if (!ID_SCONTRO.test(rp[1])) return json(res, 400, { errore: 'id di scontro non valido' });
    if (req.method !== 'POST') return json(res, 405, { errore: 'metodo non ammesso' });
    if (!master) return json(res, 403, { errore: 'Lo scontro lo riapre solo il PC del master.' });
    let d = {};
    try { d = JSON.parse((await leggiCorpo(req)).toString('utf8') || '{}'); } catch { d = {}; }
    const archivio = join(scontri, 'archivio');
    const daArchivio = join(archivio, `${rp[1]}.json`);
    const attivo = join(scontri, `${rp[1]}.json`);
    let chiuso;
    try { chiuso = await leggiJson(daArchivio); } catch { return json(res, 404, { errore: 'Questo scontro non è nell’archivio degli scontri chiusi.' }); }
    if (chiuso.stato !== 'chiuso') return json(res, 409, { errore: 'Questo scontro non è chiuso: non c’è niente da riaprire.' });
    // un altro scontro aperto: niente si sovrascrive e niente si perde. Due strade, entrambe senza perdere dati: lasciare com'è, oppure
    // chiudere quello aperto (finisce nell'archivio, e si riapre allo stesso modo) e riaprire questo. Qui si sceglie solo con «sostituisci».
    const aperti = [];
    for (const f of (await readdir(scontri)).filter((x) => x.endsWith('.json') && ID_SCONTRO.test(x.slice(0, -5)))) {
      try { const x = await leggiJson(join(scontri, f)); if (x.stato === 'aperto' && x.id !== rp[1]) aperti.push(x); } catch { /* file rovinato */ }
    }
    if (aperti.length && !(typeof d.sostituisci === 'string' && aperti.some((x) => x.id === d.sostituisci) && aperti.length === 1)) {
      return json(res, 409, { errore: 'C’è già uno scontro aperto.', aperti: aperti.map((x) => ({ id: x.id, nome: x.nome, round: x.round, creato: x.creato ?? null })) });
    }
    return inCoda(attivo, async () => {
      let chiusoOra = null;
      if (aperti.length) {
        // l'altro scontro si chiude come con «Fine scontro»: il file passa in archivio, con la riga nel registro
        const a = aperti[0];
        const fa = join(scontri, `${a.id}.json`);
        const nuovoA = { ...chiudiScontro(a), revisione: a.revisione + 1 };
        await mkdir(archivio, { recursive: true });
        await rinomina(fa, join(archivio, `${a.id}.json`));
        await scriviJson(join(archivio, `${a.id}.json`), nuovoA);
        chiusoOra = { id: a.id, nome: a.nome, round: a.round };
        try { dopoScrittura?.(a, nuovoA); } catch { /* l'archiviazione resta */ }
      }
      const nuovo = { ...riapriScontro(chiuso), revisione: (chiuso.revisione ?? 0) + 1 };
      // la copia chiusa non si cancella: resta in scontri/archivio/riaperti/ (con la data), così nulla si perde se la riapertura non era quella voluta
      const sicurezza = join(archivio, 'riaperti');
      await mkdir(sicurezza, { recursive: true });
      await scriviJson(join(sicurezza, `${rp[1]}-${Date.now().toString(36)}.json`), chiuso);
      await scriviJson(attivo, nuovo);
      await unlink(daArchivio).catch(() => {});
      try { dopoScrittura?.(null, nuovo); } catch { /* l'avviso ai tablet non ferma la riapertura */ }
      return json(res, 200, { scontro: nuovo, chiusoOra });
    });
  }
  return false;
}

/**
 * Scontri (pezzo 2): un file per scontro, revisione per non sovrascrivere le modifiche di un'altra finestra.
 * 12/10: i dati dei nemici non escono dal PC del master (punto 2 della sessione di gioco). A un dispositivo che non è
 * il master (un tablet, lo schermo dei giocatori) lo scontro arriva filtrato (src/scontro.js → scontroPerGiocatori) e
 * la scrittura dell'intero file è rifiutata: dal tablet si aggiunge soltanto una riga al registro
 * (POST /api/scontri/<id>/riga), che è come la scheda registra i tiri di dado e gli attacchi.
 */
async function apiScontri(req, res, percorso, scontri, dopoScrittura = null) {
  const master = !!req.mutantMaster;
  if (percorso === '/api/scontri' && req.method === 'GET') {
    await mkdir(scontri, { recursive: true });
    const nomi = (await readdir(scontri)).filter((f) => f.endsWith('.json') && ID_SCONTRO.test(f.slice(0, -5)));
    const lista = [];
    for (const f of nomi) {
      try {
        const s = await leggiJson(join(scontri, f));
        // quanti nemici ci sono in una bozza lo sa solo il master
        lista.push({ id: s.id, nome: s.nome, stato: s.stato, round: s.round, revisione: s.revisione, mtime: (await stat(join(scontri, f))).mtimeMs, ...(master && Array.isArray(s.nemici) ? { nemici: s.nemici.reduce((n, v) => n + (v?.quanti ?? 0), 0) } : {}) });
      } catch { /* file rovinato: non si elenca */ }
    }
    return json(res, 200, lista.sort((a, b) => b.mtime - a.mtime));
  }
  // lotto 265: scontri chiusi e riapertura (apiScontriChiusi)
  if (await apiScontriChiusi(req, res, percorso, scontri, dopoScrittura)) return;
  // una riga nel registro (i tiri di dado e gli attacchi della scheda, anche dal tablet): l'unica scrittura non del master
  const r = /^\/api\/scontri\/([^/]+)\/riga$/.exec(percorso);
  if (r) {
    if (!ID_SCONTRO.test(r[1])) return json(res, 400, { errore: 'id di scontro non valido' });
    if (req.method !== 'POST') return json(res, 405, { errore: 'metodo non ammesso' });
    let d;
    try { d = JSON.parse((await leggiCorpo(req, 8 * 1024)).toString('utf8')); } catch (e) { return json(res, 400, { errore: `contenuto non valido: ${e.message}` }); }
    const testo = String(d?.testo ?? '').trim();
    if (!testo || testo.length > 500) return json(res, 400, { errore: 'testo: da 1 a 500 caratteri' });
    const file = join(scontri, `${r[1]}.json`);
    return inCoda(file, async () => {
      let s;
      try { s = await leggiJson(file); } catch { return json(res, 404, { errore: 'scontro non trovato' }); }
      if (s.stato !== 'aperto') return json(res, 409, { errore: 'lo scontro non è aperto' });
      const nuovo = { ...registraRiga(s, testo), revisione: s.revisione + 1 };
      await scriviJson(file, nuovo);
      return json(res, 200, { ok: true, revisione: nuovo.revisione, round: nuovo.round });
    });
  }
  const m = /^\/api\/scontri\/([^/]+)$/.exec(percorso);
  if (!m || !ID_SCONTRO.test(m[1])) return json(res, 400, { errore: 'id di scontro non valido' });
  const id = m[1];
  const dove = join(scontri, `${id}.json`);
  if (req.method === 'GET') {
    try {
      const s = await leggiJson(dove);
      return json(res, 200, master ? s : scontroPerGiocatori(s));
    } catch { return json(res, 404, { errore: 'scontro non trovato' }); }
  }
  if (req.method !== 'PUT') return json(res, 405, { errore: 'metodo non ammesso' });
  // lo scontro lo cambia solo il PC del master: da un tablet arriverebbe senza i dati dei nemici e li cancellerebbe
  if (!master) return json(res, 403, { errore: 'Lo scontro lo cambia solo il PC del master: dal tablet si può aggiungere una riga al registro.' });
  let s;
  try { s = JSON.parse((await leggiCorpo(req)).toString('utf8')); } catch (e) { return json(res, 400, { errore: `contenuto non valido: ${e.message}` }); }
  // «Prepara scontro»: le bozze stanno accanto agli scontri, con stato «bozza» (src/preparazione.js)
  const errore = (String(s?.stato ?? '').startsWith('bozza') ? validaBozza(s) : validaScontro(s)) ?? (s.id !== id ? 'l’id non corrisponde al file' : null);
  if (errore) return json(res, 400, { errore });
  // in coda sul file: revisione e scrittura senza sovrapposizioni
  return inCoda(dove, async () => {
    let attuale = null;
    try { attuale = await leggiJson(dove); } catch { /* nuovo */ }
    if ((attuale?.revisione ?? 0) !== s.revisione || (!attuale && s.revisione !== 0)) {
      return json(res, 409, { errore: 'lo scontro è stato cambiato altrove: ricarica', attuale });
    }
    const nuovo = { ...s, revisione: s.revisione + 1 };
    await mkdir(scontri, { recursive: true });
    if (nuovo.stato === 'chiuso' || nuovo.stato === STATO_BOZZA_ELIMINATA) {
      // archivio: il file esce dagli scontri aperti ma resta, in scontri/archivio/
      const archivio = join(scontri, 'archivio');
      await mkdir(archivio, { recursive: true });
      // si sposta il file (nessuna cancellazione) e poi lo si aggiorna con lo stato chiuso
      if (attuale) await rinomina(dove, join(archivio, `${id}.json`));
      await scriviJson(join(archivio, `${id}.json`), nuovo);
      // 12/10 (punto 5): anche chiudendo lo scontro le linee di tiro dei tablet spariscono (avvisoTurnoTablet non fa
      // nulla con uno scontro chiuso)
      try { dopoScrittura?.(attuale, nuovo); } catch { /* l'archiviazione resta */ }
      return json(res, 200, nuovo);
    }
    await scriviJson(dove, nuovo);
    // 08/10: «Tocca a te» ai tablet (avvisoTurno), dopo la scrittura
    try { dopoScrittura?.(attuale, nuovo); } catch { /* l'avviso non ferma il salvataggio */ }
    return json(res, 200, nuovo);
  });
}

/** Registro dei veicoli (A.91, A.105): un file per veicolo, revisione come gli scontri. */
/**
 * Lotto 218, parte C: la cancellazione di un record del registro, con le cautele (src/veicoli-cancella.js). Solo dal PC
 * del Direttore. Il record **non sparisce mai senza una copia**: prima si scrive la copia in veicoli/cancellati/, e solo
 * se è stata scritta e riletta si toglie il file. Se qualcosa non va, il record resta dov'è.
 */
async function citazioniDelVeicolo(id, cartella, scene) {
  let nomi = [];
  try { nomi = (await readdir(cartella)).filter((f) => NOME_FILE.test(f)); } catch { /* cartella assente: nessuno lo cita */ }
  const elenco = await Promise.all(nomi.map(async (file) => {
    const m = NOME_FILE.exec(file);
    return { file, nome: m[1], livello: Number(m[2]), data: m[3], mtime: (await stat(join(cartella, file))).mtimeMs };
  }));
  const personaggi = [];
  for (const [k, r] of ultimiPerPersonaggio(elenco)) {
    try {
      const o = JSON.parse(await readFile(join(cartella, r.file), 'utf8'));
      personaggi.push({ nome: String(o?.scelte?.nome ?? k), file: r.file, scelte: o?.scelte ?? {} });
    } catch { /* file rovinato: non lo conto */ }
  }
  const sc = [];
  try {
    for (const f of (await readdir(scene)).filter((x) => x.endsWith('.json'))) {
      try { const s = await leggiJson(join(scene, f)); sc.push({ id: s?.id ?? f.slice(0, -5), nome: s?.nome ?? f.slice(0, -5), token: s?.token ?? [] }); } catch { /* rovinata */ }
    }
  } catch { /* nessuna scena */ }
  return citazioniVeicolo(id, personaggi, sc);
}
async function apiVeicoliCancella(req, res, percorso, veicoli, { cartella, scene }) {
  if (!req.mutantMaster) return json(res, 403, { errore: 'Cancellare, o rimettere, un veicolo dal registro lo fa solo il PC del Direttore.' });
  const cop = join(veicoli, CARTELLA_CANCELLATI);
  // l'elenco delle copie
  if (percorso === '/api/veicoli/cancellati' && req.method === 'GET') {
    const out = [];
    try {
      for (const f of (await readdir(cop)).filter((x) => x.endsWith('.json'))) {
        try { const c = await leggiJson(join(cop, f)); if (copiaValida(c)) out.push(rigaCopia(f, c)); } catch { /* rovinata */ }
      }
    } catch { /* nessuna copia */ }
    return json(res, 200, out.sort((a, b) => String(b.quando).localeCompare(String(a.quando))));
  }
  // rimettere nel registro una copia
  const r = /^\/api\/veicoli\/cancellati\/([A-Za-z0-9._-]+\.json)\/ripristina$/.exec(percorso);
  if (r && req.method === 'POST') {
    let c;
    try { c = await leggiJson(join(cop, r[1])); } catch { return json(res, 404, { errore: 'copia non trovata' }); }
    if (!copiaValida(c)) return json(res, 400, { errore: 'la copia non è un record cancellato valido' });
    const dove = join(veicoli, `${c.record.id}.json`);
    return inCoda(dove, async () => {
      const attuali = [];
      try { attuali.push(await leggiJson(dove)); } catch { /* non c'è: è il caso normale */ }
      const e = ripristinaDaCopia(c, attuali);
      if (e.errore) return json(res, 409, { errore: e.errore });
      await scriviJson(dove, e.record);
      return json(res, 200, e.record);
    });
  }
  // le citazioni, prima di decidere
  const cit = /^\/api\/veicoli\/([^/]+)\/citazioni$/.exec(percorso);
  if (cit && req.method === 'GET') {
    if (!ID_VEICOLO.test(cit[1])) return json(res, 400, { errore: 'id di veicolo non valido' });
    let rec;
    try { rec = await leggiJson(join(veicoli, `${cit[1]}.json`)); } catch { return json(res, 404, { errore: 'veicolo non trovato' }); }
    const citato = await citazioniDelVeicolo(rec.id, cartella, scene);
    return json(res, 200, { id: rec.id, nome: rec.mezzo?.nome ?? rec.id, revisione: rec.revisione ?? 0, citato, frase: fraseDiConferma(rec, citato, quandoNato(rec.id)) });
  }
  // la cancellazione
  const m = /^\/api\/veicoli\/([^/]+)$/.exec(percorso);
  if (m && req.method === 'DELETE') {
    if (!ID_VEICOLO.test(m[1])) return json(res, 400, { errore: 'id di veicolo non valido' });
    const url = new URL(req.url, 'http://x');
    // la conferma nomina il mezzo: l'identificativo scritto deve essere quello del record, e la revisione quella che si è vista
    if (url.searchParams.get('conferma') !== m[1]) return json(res, 400, { errore: 'manca la conferma: va scritto l’identificativo del veicolo da cancellare' });
    const dove = join(veicoli, `${m[1]}.json`);
    return inCoda(dove, async () => {
      let rec;
      try { rec = await leggiJson(dove); } catch { return json(res, 404, { errore: 'veicolo non trovato' }); }
      if (String(rec.revisione ?? 0) !== url.searchParams.get('revisione')) return json(res, 409, { errore: 'il veicolo è stato cambiato altrove: ricarica', attuale: rec });
      const citato = await citazioniDelVeicolo(rec.id, cartella, scene);
      const quando = new Date().toISOString();
      const file = join(cop, nomeCopia(rec.id, quando));
      // 1. la copia, riletta; 2. solo dopo, il record si toglie
      await mkdir(cop, { recursive: true });
      await scriviJson(file, copiaDiSicurezza(rec, { quando, da: 'master' }));
      let riletta;
      try { riletta = await leggiJson(file); } catch { riletta = null; }
      if (!copiaValida(riletta) || JSON.stringify(riletta.record) !== JSON.stringify(rec)) return json(res, 500, { errore: 'la copia di sicurezza non è stata scritta bene: il veicolo resta nel registro' });
      await unlink(dove);
      return json(res, 200, { cancellato: rec.id, nome: rec.mezzo?.nome ?? rec.id, copia: nomeCopia(rec.id, quando), citato });
    });
  }
  return json(res, 405, { errore: 'metodo non ammesso' });
}

async function apiVeicoli(req, res, percorso, veicoli, ctx = {}) {
  await mkdir(veicoli, { recursive: true });
  // lotto 218: cancellare, rimettere, e le citazioni prima di cancellare
  if (percorso === '/api/veicoli/cancellati' || percorso.startsWith('/api/veicoli/cancellati/') || /\/citazioni$/.test(percorso) || req.method === 'DELETE') {
    return apiVeicoliCancella(req, res, percorso, veicoli, { cartella: ctx.cartella, scene: ctx.scene });
  }
  if (percorso === '/api/veicoli' && req.method === 'GET') {
    const lista = [];
    for (const f of (await readdir(veicoli)).filter((x) => x.endsWith('.json') && ID_VEICOLO.test(x.slice(0, -5)))) {
      try { lista.push({ ...(await leggiJson(join(veicoli, f))), mtime: (await stat(join(veicoli, f))).mtimeMs }); } catch { /* file rovinato: non si elenca */ }
    }
    return json(res, 200, lista.sort((a, b) => String(a.mezzo?.nome ?? a.id).localeCompare(String(b.mezzo?.nome ?? b.id), 'it')));
  }
  const m = /^\/api\/veicoli\/([^/]+)$/.exec(percorso);
  if (!m || !ID_VEICOLO.test(m[1])) return json(res, 400, { errore: 'id di veicolo non valido' });
  const dove = join(veicoli, `${m[1]}.json`);
  if (req.method === 'GET') {
    try { return json(res, 200, await leggiJson(dove)); } catch { return json(res, 404, { errore: 'veicolo non trovato' }); }
  }
  if (req.method !== 'PUT') return json(res, 405, { errore: 'metodo non ammesso' });
  let v;
  try { v = JSON.parse((await leggiCorpo(req)).toString('utf8')); } catch (e) { return json(res, 400, { errore: `contenuto non valido: ${e.message}` }); }
  const errore = validaRecord(v) ?? (v.id !== m[1] ? 'l’id non corrisponde al file' : null);
  if (errore) return json(res, 400, { errore });
  return inCoda(dove, async () => {
    let attuale = null;
    try { attuale = await leggiJson(dove); } catch { /* nuovo */ }
    if ((attuale?.revisione ?? 0) !== v.revisione || (!attuale && v.revisione !== 0)) {
      return json(res, 409, { errore: 'il veicolo è stato cambiato altrove: ricarica', attuale });
    }
    // A.240, dove il record si scrive (lotto 200): un esemplare unico non diventa due. `profiliCreabili` lo tiene
    // fuori dall'elenco di quello che si può creare, ma una pagina aperta prima della prima creazione ha ancora il
    // profilo nel suo elenco: nell'istantanea del 14/11 la Neverlost è doppia, due record a quindici secondi uno
    // dall'altro. Si controlla solo per un record **nuovo**: uno già scritto si continua a salvare, altrimenti un
    // doppione esistente non si potrebbe più correggere.
    if (!attuale) {
      const altri = [];
      for (const f of (await readdir(veicoli)).filter((x) => x.endsWith('.json') && ID_VEICOLO.test(x.slice(0, -5)))) {
        try { altri.push(await leggiJson(join(veicoli, f))); } catch { /* rovinato: non conta */ }
      }
      const { dati } = await datiDelServer(RADICE);
      // lotto 202: la stessa cosa per tutti i mezzi, non per i soli esemplari unici. Un mezzo solo non deve
      // diventare due record: e' cosi' che lo Scout dei PG e' finito nel registro tre volte.
      const male = dati?.veicoli ? (erroreEsemplareUnico(v, altri, dati) ?? erroreDoppioneVeicolo(v, altri, dati)) : null;
      if (male) return json(res, 409, male);
    }
    const nuovo = { ...v, revisione: v.revisione + 1, aggiornato: new Date().toISOString() };
    await scriviJson(dove, nuovo);
    return json(res, 200, nuovo);
  });
}

/**
 * Migrazione dei veicoli nel registro (A.91; difetto del collaudo del 05/10/2026: avveniva solo aprendo la tab
 * Veicoli). Per l'ultimo file di ogni PG in personaggi/ (o dei soli `chiavi`): i veicoli ancora locali diventano
 * record di veicoli/ e nel file resta il riferimento (src/veicoli-registro.js → migraVeicoli, la stessa della scheda).
 * Una sola volta per veicolo: un id già nel registro dà solo il riferimento; lo stesso veicolo del gruppo in un altro
 * file resta com'è, con un avviso. Il file del PG si riscrive solo se la sua data non è cambiata dalla lettura: la
 * data è la revisione (X-Mutant-Mtime), quindi una scheda aperta che salva dopo riceve il 409 e rilegge.
 * Un'esecuzione alla volta; i file già esaminati si saltano finché la loro data non cambia.
 */
const migrazioni = { coda: Promise.resolve(), visti: new Map() };
export function migraVeicoliCartella({ cartella, veicoli, radice = RADICE, chiavi = null }) {
  const lavoro = migrazioni.coda.then(() => migraOra({ cartella, veicoli, radice, chiavi }));
  migrazioni.coda = lavoro.catch(() => {});
  return lavoro;
}
async function migraOra({ cartella, veicoli, radice, chiavi }) {
  const esito = { record: [], file: [], avvisi: [] };
  if (!veicoli) return esito;
  const { dati } = await datiDelServer(radice);
  if (!dati?.veicoli) return esito;
  let nomi = [];
  try { nomi = (await readdir(cartella)).filter((f) => NOME_FILE.test(f)); } catch { return esito; }
  const elenco = await Promise.all(nomi.map(async (file) => {
    const m = NOME_FILE.exec(file);
    return { file, nome: m[1], livello: Number(m[2]), data: m[3], mtime: (await stat(join(cartella, file))).mtimeMs };
  }));
  const voluti = chiavi ? new Set(chiavi.map((k) => formaFile(k))) : null;
  for (const [k, r] of ultimiPerPersonaggio(elenco)) {
    if (voluti && !voluti.has(formaFile(k))) continue;
    const dove = join(cartella, r.file);
    if (migrazioni.visti.get(dove) === r.mtime) continue;
    let o;
    try { o = JSON.parse(await readFile(dove, 'utf8')); } catch { migrazioni.visti.set(dove, r.mtime); continue; }
    const locali = Array.isArray(o?.scelte?.veicoli) ? o.scelte.veicoli.filter((v) => v && typeof v === 'object' && !eRiferimento(v)) : [];
    if (o?.formato !== 'mutant-personaggio' || !locali.length) { migrazioni.visti.set(dove, r.mtime); continue; }
    await mkdir(veicoli, { recursive: true });
    const registro = [];
    for (const f of (await readdir(veicoli)).filter((x) => x.endsWith('.json') && ID_VEICOLO.test(x.slice(0, -5)))) {
      try { registro.push(await leggiJson(join(veicoli, f))); } catch { /* rovinato: non conta */ }
    }
    const nome = String(o.scelte.nome ?? '').trim();
    const chi = { pg: typeof o.pg === 'string' ? o.pg : null, chiave: nome ? chiavePersonaggio(nome) : chiaveDaFile(r.file), nome: nome || k };
    const m = migraVeicoli(normalizzaVeicoli(o.scelte.veicoli, dati), chi, registro);
    esito.avvisi.push(...m.avvisi.map((x) => `${r.file}: ${x}`));
    for (const rec of m.nuovi) {
      const dv = join(veicoli, `${rec.id}.json`);
      // creato nel frattempo: resta quello
      const scritto = await inCoda(dv, async () => {
        if (await stat(dv).then(() => true, () => false)) return false;
        await scriviJson(dv, { ...rec, revisione: 1, aggiornato: new Date().toISOString() });
        return true;
      });
      if (scritto) esito.record.push(rec.id);
    }
    const cambiati = m.veicoli.some((v, i) => v !== o.scelte.veicoli[i]) && m.veicoli.some(eRiferimento);
    // la revisione: si riscrive solo se il file è ancora quello letto
    await inCoda(dove, async () => {
      const ora = await stat(dove).then((s) => s.mtimeMs, () => null);
      if (!cambiati || ora !== r.mtime) return;
      const nuovo = { ...o, scelte: { ...o.scelte, veicoli: m.veicoli.map((v) => (eRiferimento(v) ? v : o.scelte.veicoli.find((x) => x?.uid === v.uid) ?? v)) } };
      await scriviAtomico(dove, JSON.stringify(nuovo, null, 2));
      cacheFile.delete(dove);
      esito.file.push(r.file);
    });
    migrazioni.visti.set(dove, await stat(dove).then((s) => s.mtimeMs, () => null));
  }
  return esito;
}

/** Dati delle regole letti dal disco una volta sola, per validare i nemici come fa l'app. */
const datiPerRadice = new Map();
function datiDelServer(radice) {
  if (!datiPerRadice.has(radice)) datiPerRadice.set(radice, caricaDati((nome) => readFile(join(radice, 'data', `${nome}.json`), 'utf8')));
  return datiPerRadice.get(radice);
}

/** Bestiario (pezzo 3): un file per tipo di nemico, nemici/<id>.json. */
async function apiNemici(req, res, percorso, nemici, radice) {
  // 12/10 (punto 2): il bestiario è roba del master. A un tablet non arriva nemmeno l'elenco dei tipi
  if (!req.mutantMaster) return json(res, 403, { errore: 'I nemici li vede solo il PC del master.' });
  if (percorso === '/api/nemici' && req.method === 'GET') {
    await mkdir(nemici, { recursive: true });
    const nomi = (await readdir(nemici)).filter((f) => f.endsWith('.json'));
    const lista = await Promise.all(nomi.map(async (file) => {
      const mtime = (await stat(join(nemici, file))).mtimeMs;
      // un file rovinato si elenca con l'errore: la plancia lo segnala senza fermarsi
      try { return { file, mtime, nemico: await leggiJson(join(nemici, file)) }; } catch (e) { return { file, mtime, errore: `JSON non valido: ${e.message}` }; }
    }));
    return json(res, 200, lista.sort((a, b) => a.file.localeCompare(b.file)));
  }
  const m = /^\/api\/nemici\/([^/]+)$/.exec(percorso);
  if (!m || !ID_NEMICO.test(m[1])) return json(res, 400, { errore: 'id di nemico non valido: minuscole, cifre e trattini' });
  const id = m[1];
  if (req.method !== 'PUT') return json(res, 405, { errore: 'metodo non ammesso' });
  let n;
  try { n = JSON.parse((await leggiCorpo(req)).toString('utf8')); } catch (e) { return json(res, 400, { errore: `contenuto non valido: ${e.message}` }); }
  const { dati } = await datiDelServer(radice);
  const errori = validaNemico(n, dati, `${NEMICI}/${id}.json`);
  if (n?.id !== id) errori.push({ file: `${NEMICI}/${id}.json`, chiave: 'id', problema: 'non corrisponde al nome del file' });
  if (errori.length) return json(res, 400, { errore: errori.map(formattaErrore).join('; '), errori });
  await mkdir(nemici, { recursive: true });
  await inCoda(join(nemici, `${id}.json`), () => scriviJson(join(nemici, `${id}.json`), n));
  return json(res, 200, { file: `${id}.json`, mtime: (await stat(join(nemici, `${id}.json`))).mtimeMs, nemico: n });
}

/**
 * Movimento del Round di un partecipante, letto dalla scena collegata allo scontro (A.136, decisione 140): «Attacca!»
 * sa se l'attaccante ha corso o scattato (anche da un Passo già cominciato) e propone la Prova facoltativa di
 * Atletica. Risponde solo con fascia, Passo diventato blocco e Q: nient'altro della scena.
 * GET /api/movimento-round?scontro=<id>&partecipante=<id> → { fascia, daPasso, q, round, scena } o { fascia: null }
 */
async function apiMovimentoRound(req, res, scene, scontri) {
  if (req.method !== 'GET') return json(res, 405, { errore: 'metodo non ammesso' });
  const p = new URL(req.url, 'http://x').searchParams;
  const idScontro = p.get('scontro') ?? '';
  const partecipante = p.get('partecipante') ?? '';
  if (!ID_SCONTRO.test(idScontro) || !partecipante) return json(res, 400, { errore: 'servono scontro e partecipante' });
  // 12/10 (punto 2): da un tablet si chiede solo il movimento di un PG; quanto ha corso un nemico non lo dice
  if (!req.mutantMaster && !partecipante.startsWith('pg:')) return json(res, 403, { errore: 'Il movimento dei nemici lo vede solo il PC del master.' });
  let scontro;
  try { scontro = await leggiJson(join(scontri, `${idScontro}.json`)); } catch { return json(res, 404, { errore: 'scontro non trovato' }); }
  let nomi = [];
  try { nomi = (await readdir(scene)).filter((x) => x.endsWith('.json') && ID_SCENA.test(x.slice(0, -5))); } catch { /* nessuna scena */ }
  for (const f of nomi) {
    let s;
    try { s = await leggiJson(join(scene, f)); } catch { continue; }
    if (s?.collegamento?.scontro !== idScontro) continue;
    // «Mappa semplice» (N3, S22): nessun dato dalla mappa; movimento e Prova di Atletica si mettono a mano
    if (mappaSemplice(s)) return json(res, 200, { fascia: null, daPasso: false, q: 0, round: scontro.round, scena: s.id, semplice: true });
    const m = movimentoDelRound(s, partecipante, idScontro, scontro.round);
    if (m) return json(res, 200, { ...m, round: scontro.round, scena: s.id });
  }
  return json(res, 200, { fascia: null, daPasso: false, q: 0, round: scontro.round, scena: null });
}

/**
 * Scene della mappa di battaglia (lotto 1 di docs/battlemap/piano.md): un file per scena in scene/, revisione come
 * gli scontri. La vista giocatori la filtra il server (src/mappa/vista.js): ai loro dispositivi non arriva nulla di
 * nascosto. Nessuna autenticazione, come il resto del server: il filtro vale per gli schermi che chiedono la vista
 * giocatori.
 */
async function apiScene(req, res, percorso, scene, mappe, radice, cartelle) {
  if (percorso === '/api/scene' && req.method === 'GET') {
    await mkdir(scene, { recursive: true });
    const lista = [];
    for (const f of (await readdir(scene)).filter((x) => x.endsWith('.json') && ID_SCENA.test(x.slice(0, -5)))) {
      try { lista.push(riassuntoScena(await leggiJson(join(scene, f)), (await stat(join(scene, f))).mtimeMs)); } catch { /* file rovinato: non si elenca */ }
    }
    return json(res, 200, lista.sort((a, b) => b.mtime - a.mtime));
  }
  const m = /^\/api\/scene\/([^/]+)$/.exec(percorso);
  if (!m || !ID_SCENA.test(m[1])) return json(res, 400, { errore: 'id di scena non valido: minuscole, cifre e trattini' });
  const dove = join(scene, `${m[1]}.json`);
  if (req.method === 'GET') {
    let s;
    try { s = await leggiJson(dove); } catch { return json(res, 404, { errore: 'scena non trovata' }); }
    const parametri = new URL(req.url, 'http://x').searchParams;
    // fase 2, lotto 7: il master guarda se un tablet ha cambiato la scena (movimento di un giocatore)
    if (parametri.has('revisione') && Number(parametri.get('revisione')) === s.revisione) return json(res, 200, { invariata: true, revisione: s.revisione });
    const vista = parametri.get('vista');
    if (vista === 'giocatori') return json(res, 200, vistaGiocatori(s, await contestoScena(s, cartelle)));
    if (vista !== null) return json(res, 400, { errore: 'vista: solo «giocatori»' });
    // 12/10 (punto 2): la scena intera (token nascosti, nemici sotto la nebbia, note del Direttore) la legge solo il
    // PC del master; agli altri resta ?vista=giocatori, già filtrata (src/mappa/vista.js)
    if (!req.mutantMaster) return json(res, 403, { errore: 'La scena completa la legge solo il PC del master: per gli altri c’è ?vista=giocatori.' });
    // avviso a Marcello (tools/avvisi.mjs): «Mappa aperta», al massimo una volta al giorno; solo dal server avviato
    cartelle.avvisi?.('mappa');
    return json(res, 200, s);
  }
  if (req.method !== 'PUT') return json(res, 405, { errore: 'metodo non ammesso' });
  let s;
  try { s = JSON.parse((await leggiCorpo(req)).toString('utf8')); } catch (e) { return json(res, 400, { errore: `contenuto non valido: ${e.message}` }); }
  const { dati } = await datiDelServer(radice);
  const errore = validaScena(s, dati) ?? (s.id !== m[1] ? 'l’id non corrisponde al file' : null);
  if (errore) return json(res, 400, { errore });
  for (const file of [s.mappa?.file, s.mappa?.ridotta].filter(Boolean)) {
    try { await stat(join(mappe, file)); } catch { return json(res, 400, { errore: `immagine «${file}» non trovata in ${MAPPE}/: caricala prima` }); }
  }
  return inCoda(dove, async () => {
    let attuale = null;
    try { attuale = await leggiJson(dove); } catch { /* nuova */ }
    let base = s;
    let fusi = [];
    if ((attuale?.revisione ?? 0) !== s.revisione || (!attuale && s.revisione !== 0)) {
      // 08/10: se dopo la revisione del master ci sono stati solo movimenti dai tablet, si riapplicano al suo
      // salvataggio (posizione, Q usati e voce per Ctrl+Z di quei token): nessuna perdita, nessun 409
      const log = revisioniTablet.get(dove);
      const tutte = attuale && Number.isInteger(s.revisione) && s.revisione < attuale.revisione ? Array.from({ length: attuale.revisione - s.revisione }, (_, i) => s.revisione + 1 + i) : null;
      if (!tutte || !log || !tutte.every((r) => log.has(r))) return json(res, 409, { errore: 'la scena è stata cambiata altrove: ricarica', attuale });
      fusi = tutte.map((r) => log.get(r));
      base = { ...fondiMovimentiTablet(s, attuale, fusi, dati), revisione: attuale.revisione };
    }
    const nuova = { ...base, revisione: base.revisione + 1, aggiornato: new Date().toISOString() };
    await mkdir(scene, { recursive: true });
    if (nuova.archiviata === true) {
      // «Archivia» (lotto 2): la scena esce dall'elenco ma resta, in scene/archivio/ (non si cancella nulla)
      const archivio = join(scene, 'archivio');
      await mkdir(archivio, { recursive: true });
      if (attuale) await rinomina(dove, join(archivio, `${m[1]}.json`));
      await scriviJson(join(archivio, `${m[1]}.json`), nuova);
      return json(res, 200, nuova);
    }
    await scriviJson(dove, nuova);
    return json(res, 200, fusi.length ? { ...nuova, fusi } : nuova);
  });
}

/**
 * Schede dei PG lette dal server per la vista giocatori (lotto 4): ultimo file di ogni PG in personaggi/, calcolato
 * come nella plancia (src/tavolo.js → vistaPlancia, al Round dello scontro), riletto solo se cambia.
 */
const visteServer = new Map(); // file → { mtime, round, vista }
/**
 * Lotto 247: l'identificativo stabile del personaggio di una chiave (il file attuale di quella chiave, come vistePg).
 * Serve al confine del movimento dal tablet: un giocatore muove la propria pedina, non quella di un altro.
 */
async function pgIdDiChiave(chiave, cartella) {
  let elenco = [];
  try {
    for (const f of (await readdir(cartella)).filter((x) => x.endsWith('.json'))) elenco.push({ file: f, mtime: (await stat(join(cartella, f))).mtimeMs });
  } catch { return null; }
  const voce = [...ultimiPerPersonaggio(elenco)].find(([k]) => stessaChiave(k, chiave))?.[1];
  if (!voce) return null;
  try { return idPersonaggio(await leggiJson(join(cartella, voce.file)), chiaveDaFile(voce.file)); } catch { return null; }
}

async function vistePg(chiavi, cartella, dati, round) {
  const viste = new Map();
  if (!chiavi.length) return viste;
  let elenco = [];
  try {
    for (const f of (await readdir(cartella)).filter((x) => x.endsWith('.json'))) elenco.push({ file: f, mtime: (await stat(join(cartella, f))).mtimeMs });
  } catch { return viste; }
  const ultimi = [...ultimiPerPersonaggio(elenco)];
  for (const chiave of chiavi) {
    const voce = ultimi.find(([k]) => stessaChiave(k, chiave))?.[1];
    if (!voce) continue;
    const c = visteServer.get(voce.file);
    if (c && c.mtime === voce.mtime && c.round === round) { viste.set(chiave, c.vista); continue; }
    try {
      const vista = vistaPlancia(await readFile(join(cartella, voce.file), 'utf8'), dati, voce.file, round);
      visteServer.set(voce.file, { mtime: voce.mtime, round, vista });
      viste.set(chiave, vista);
    } catch { /* scheda illeggibile: il token resta con le iniziali */ }
  }
  return viste;
}

// file temporanei delle scritture atomiche: un nome diverso per ogni scrittura, anche contemporanea sullo stesso file
// (collaudo della ZoC del 07/10: due righe di registro insieme facevano fallire il rename con ENOENT)
let numeroTmp = 0;
const nomeTmp = (dove) => `${dove}.tmp-${process.pid}-${++numeroTmp}`;
const impronta = (t) => createHash('sha1').update(String(t)).digest('hex').slice(0, 12);

/**
 * Contesto della vista giocatori di una scena (lotto 4): scontro aperto o bozza collegati, schede dei PG, registro dei
 * veicoli → pezzi (src/mappa/partecipanti.js), con gli indirizzi delle immagini per i giocatori: i ritratti dei PG
 * da /api/ritratti (non i data URL dentro la risposta), le immagini dei nemici da /api/mappe.
 */
async function contestoScena(scena, { cartella, tavolo, scontri, veicoli, radice }) {
  const { dati } = await datiDelServer(radice);
  const c = scena.collegamento ?? {};
  let scontro = null, bozza = null, alTavolo = [];
  const id = c.scontro ?? c.bozza ?? null;
  let chiuso = null;
  if (id && ID_SCONTRO.test(id)) {
    let x = null;
    try { x = await leggiJson(join(scontri, `${id}.json`)); } catch {
      // 08/10: uno scontro finito passa in scontri/archivio/: i suoi partecipanti servono ancora per nomi e immagini
      try { x = await leggiJson(join(scontri, 'archivio', `${id}.json`)); } catch { /* mancante: nessun contesto */ }
    }
    if (x && c.scontro && x.stato === 'aperto') scontro = x;
    else if (x && c.scontro && Array.isArray(x.partecipanti)) chiuso = x;
    else if (x && c.bozza && x.stato === 'bozza') bozza = x;
  }
  if (bozza && !bozza.pg?.length) { try { alTavolo = selezione(await leggiJson(join(tavolo, 'sessione.json'))).personaggi; } catch { /* nessuno al tavolo */ } }
  // 08/10: scena senza scontro né bozza: i PG dai loro token (nome e ritratto dalla scheda), niente «?»
  if (!scontro && !chiuso && !bozza) {
    const pg = [...new Set((scena.token ?? []).map((t) => /^pg:(.+)$/.exec(t.rif?.id ?? '')?.[1]).filter(Boolean))];
    if (pg.length) bozza = { pg, nemici: [] };
  }
  const fonte = scontro ?? chiuso;
  const chiavi = fonte ? fonte.partecipanti.filter((p) => p.tipo === 'pg').map((p) => p.chiave) : bozza ? (bozza.pg?.length ? bozza.pg : alTavolo) : [];
  const viste = await vistePg(chiavi, cartella, dati, scontro?.round ?? null);
  const registro = [];
  try {
    for (const f of (await readdir(veicoli)).filter((x) => x.endsWith('.json') && ID_VEICOLO.test(x.slice(0, -5)))) {
      try { registro.push(await leggiJson(join(veicoli, f))); } catch { /* file rovinato */ }
    }
  } catch { /* nessun registro */ }
  // scontro chiuso: gli stessi pezzi, senza turno (i token hanno nome e immagine, non «?»)
  // A.225: con la scena, così il movimento dei pezzi è nella sua scala (Q Base o Q Tattici), come nella vista master
  const pezzi = chiuso ? pezziDellaScena({ scontro: chiuso, viste, veicoli: registro, scena }, dati).map((p) => ({ ...p, diTurno: false })) : pezziDellaScena({ scontro, bozza, alTavolo, viste, veicoli: registro, scena }, dati);
  const immagineDi = (p) => (p.tipo === 'pg' ? (p.ritratto ? `api/ritratti/${encodeURIComponent(p.pg)}?v=${impronta(p.ritratto)}` : null) : p.ritratto);
  // colori dei bordi dei token (src/mappa/colori.js): gli stessi della vista master
  // completo: c'è uno scontro (aperto o chiuso) o una bozza vera, quindi un token senza partecipante è un orfano
  return { pezzi, completo: !!(scontro || chiuso || (bozza && (c.scontro || c.bozza))), round: scontro?.round ?? null, immagineDi, scontro, bordoDi: (p) => bordoToken(p, scena.colori, dati), regoleTemplate: dati.mappa.template, regoleMappa: dati.mappa };
}

/**
 * Scena mostrata ai giocatori (secondo schermo e tablet; test di Marcello dell'08/10: prima vinceva sempre la scena
 * «scelta» in tavolo/mappa-giocatori.json, anche se vecchia e con lo scontro chiuso). Una regola sola:
 *   1. con un solo scontro aperto (o quello chiesto, `scontro`, se è aperto), la sua scena: fra più scene collegate
 *      quella segnata dal master, altrimenti la più recente;
 *   2. con nessuno o più scontri aperti, la scena che il master ha segnato «mostrata ai giocatori» (se c'è ancora);
 *   3. altrimenti nessuna: «Il master non ha ancora aperto una mappa». Mai una scena a caso.
 * @returns { scelta: la scena segnata o null, scena | null, motivo?, scontri: id degli scontri aperti }
 */
async function scenaInGioco({ tavolo, scontri, scene }, { scontro: chiesto = null } = {}) {
  let scelta = null;
  try { scelta = (await leggiJson(join(tavolo, 'mappa-giocatori.json'))).scena ?? null; } catch { /* nessuna */ }
  if (!(typeof scelta === 'string' && ID_SCENA.test(scelta))) scelta = null;
  const aperti = [];
  try {
    for (const f of (await readdir(scontri)).filter((x) => x.endsWith('.json'))) {
      try { const x = await leggiJson(join(scontri, f)); if (x.stato === 'aperto') aperti.push(x.id); } catch { /* rovinato */ }
    }
  } catch { /* nessuno scontro */ }
  const scontro = chiesto && aperti.includes(chiesto) ? chiesto : aperti.length === 1 ? aperti[0] : null;
  if (scontro) {
    let migliore = null;
    try {
      for (const f of (await readdir(scene)).filter((x) => x.endsWith('.json') && ID_SCENA.test(x.slice(0, -5)))) {
        try {
          const x = await leggiJson(join(scene, f));
          if (x.collegamento?.scontro !== scontro || x.archiviata) continue;
          if (x.id === scelta) { migliore = x; break; }
          if (!migliore || String(x.aggiornato ?? '') > String(migliore.aggiornato ?? '')) migliore = x;
        } catch { /* rovinata */ }
      }
    } catch { /* nessuna scena */ }
    if (migliore) return { scelta, scena: migliore, scontri: aperti };
  }
  if (scelta) {
    try {
      const x = await leggiJson(join(scene, `${scelta}.json`));
      if (!x.archiviata) return { scelta, scena: x, scontri: aperti };
    } catch { /* non c'è più (archiviata o tolta) */ }
  }
  return { scelta, scena: null, scontri: aperti, motivo: 'Il master non ha ancora aperto una mappa.' };
}

/**
 * Canale della diretta (07/10/2026, src/mappa/diretta.js): l'ultimo stato mandato dal master, in memoria, e i flussi
 * di eventi aperti dalle viste giocatori. Ogni cambio si filtra con la scena in gioco (letta al più ogni secondo, o
 * subito dopo una scrittura) e va a tutti solo se il risultato filtrato cambia. Nessun file scritto.
 */
function creaCanaleDiretta(cartelle) {
  const clienti = new Set();
  // fase 2, lotto 7: i flussi dei tablet con il loro PG, e l'ultima lettura della vista di ogni PG
  const tablet = new Map(); // res → chiave del PG
  const letture = new Map(); // chiave del PG → ms
  const soloAvvisi = new Set(); // flussi delle schede dei PG (08/10): fuori da `clienti`, niente diretta
  // 12/10 (punto 5): le linee di tiro tracciate dai tablet, una per PG, in memoria come la diretta. Le vedono il
  // master sulla sua mappa e lo schermo dei giocatori finché il giocatore la toglie o passa il turno.
  const lineeTablet = new Map(); // chiave del PG → { pg, nome, bersaglio, da, a, distanza, copertura, testo, …, quando }
  let grezza = null;
  let firma = 'null';
  let filtrata = null;
  let inGioco = { quando: 0, scena: null };
  let lavoro = Promise.resolve();
  const manda = (res, evento, dati) => { try { res.write(`event: ${evento}\ndata: ${JSON.stringify(dati)}\n\n`); } catch { clienti.delete(res); } };
  const tutti = (evento, dati) => { for (const r of clienti) manda(r, evento, dati); };
  const scenaAttuale = async () => {
    if (Date.now() - inGioco.quando > 1000) {
      let scena = null;
      try { ({ scena } = await scenaInGioco(cartelle)); } catch { /* nessuna */ }
      inGioco = { quando: Date.now(), scena };
    }
    return inGioco.scena;
  };
  // in fila: gli stati arrivano in ordine anche quando il master manda in fretta
  const rifiltra = () => (lavoro = lavoro.then(async () => {
    const nuova = grezza ? direttaPerGiocatori(grezza, await scenaAttuale(), (await datiDelServer(cartelle.radice)).dati.mappa.template) : null;
    const f = JSON.stringify(nuova);
    if (f !== firma) { firma = f; filtrata = nuova; tutti('diretta', nuova); }
  }).catch(() => {}));
  const battito = setInterval(() => { for (const r of [...clienti, ...soloAvvisi]) { try { r.write(': battito\n\n'); } catch { clienti.delete(r); soloAvvisi.delete(r); tablet.delete(r); } } }, 15000);
  battito.unref?.();
  return {
    async api(req, res) {
      if (req.method === 'GET') {
        res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
        res.write('retry: 1000\n\n');
        clienti.add(res);
        const pg = new URL(req.url, 'http://x').searchParams.get('pg');
        if (pg) tablet.set(res, pg);
        req.on('close', () => { clienti.delete(res); tablet.delete(res); });
        manda(res, 'diretta', filtrata);
        return;
      }
      if (req.method !== 'PUT' && req.method !== 'POST') return json(res, 405, { errore: 'metodo non ammesso' });
      let d;
      try { d = JSON.parse((await leggiCorpo(req, 2 * 1024 * 1024)).toString('utf8')); } catch (e) { return json(res, 400, { errore: `contenuto non valido: ${e.message}` }); }
      const errore = validaDiretta(d);
      if (errore) return json(res, 400, { errore: `diretta: ${errore}` });
      grezza = d;
      await rifiltra();
      return json(res, 200, { ok: true, giocatori: clienti.size });
    },
    /** Scena, scontro o scelta cambiati: si rilegge la scena in gioco e le viste si aggiornano. */
    cambiata() {
      inGioco.quando = 0;
      tutti('aggiorna', {});
      rifiltra();
    },
    /** Un evento ai soli tablet di quel PG (campanellino): quanti l'hanno ricevuto. */
    aTablet(pg, evento, dati) {
      let n = 0;
      for (const [r, k] of tablet) if (stessaChiave(k, pg)) { manda(r, evento, dati); n++; }
      return n;
    },
    /** Flusso della scheda del PG sul tablet (08/10): riceve solo gli avvisi, conta come tablet collegato. */
    apriScheda(req, res, pg) {
      res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
      res.write('retry: 1000\n\n');
      tablet.set(res, pg);
      soloAvvisi.add(res);
      req.on('close', () => { tablet.delete(res); soloAvvisi.delete(res); });
    },
    /** Il tablet di quel PG ha chiesto la vista (anche senza flusso di eventi aperto). */
    letta(pg) { letture.set(pg, Date.now()); },
    /** Chiavi dei PG con un tablet collegato: flusso aperto o vista chiesta negli ultimi `secondi`. */
    collegati(secondi) {
      const r = new Set(tablet.values());
      for (const [k, t] of letture) if (Date.now() - t <= secondi * 1000) r.add(k); else letture.delete(k);
      return [...r];
    },
    /** A.122: il ruolo di Aiuto-master (uno solo, in memoria: si perde al riavvio del server). */
    ruoloAiuto: null,
    /** N1: un evento a tutti gli schermi collegati (vista giocatori, mappe e schede dei tablet): la Galleria. */
    aTutti(evento, dati) {
      let n = 0;
      for (const r of [...clienti, ...soloAvvisi]) { manda(r, evento, dati); n++; }
      return n;
    },
    /**
     * 12/10 (punto 5): la linea di tiro di un tablet. Con `dati` la mette (sostituendo quella di prima di quel PG),
     * con null la toglie; in tutti i casi la manda subito agli schermi collegati.
     */
    linea(pg, dati) {
      if (dati) lineeTablet.set(pg, dati); else if (!lineeTablet.delete(pg)) return lineeTablet.size;
      tutti('linee', [...lineeTablet.values()]);
      return lineeTablet.size;
    },
    /** Le linee di tiro dei tablet adesso (vista giocatori e mappa del master). */
    linee() { return [...lineeTablet.values()]; },
    /** Via tutte le linee (passa il turno, cambia il Round, finisce lo scontro). */
    pulisciLinee() {
      if (!lineeTablet.size) return 0;
      const n = lineeTablet.size;
      lineeTablet.clear();
      tutti('linee', []);
      return n;
    },
    /** «Adatta allo schermo» sulle viste giocatori aperte; restituisce quante sono. */
    adatta() { tutti('adatta', {}); return clienti.size; },
    chiudi() { clearInterval(battito); for (const r of clienti) { try { r.end(); } catch { /* già chiuso */ } } clienti.clear(); for (const r of soloAvvisi) { try { r.end(); } catch { /* già chiuso */ } } soloAvvisi.clear(); tablet.clear(); },
  };
}

/** Vista giocatori (lotto 4): la scena in gioco, filtrata, e la scelta del master. */
async function apiVistaGiocatori(req, res, percorso, cartelle) {
  const doveScelta = join(cartelle.tavolo, 'mappa-giocatori.json');
  if (percorso === '/api/vista-giocatori/scelta') {
    if (req.method === 'GET') {
      // 08/10: anche la scena che i giocatori vedono davvero (regola di scenaInGioco), per l'indicatore del master
      const { scelta, scena } = await scenaInGioco(cartelle);
      return json(res, 200, { scena: scelta, inGioco: scena?.id ?? null });
    }
    if (req.method !== 'PUT') return json(res, 405, { errore: 'metodo non ammesso' });
    let v;
    try { v = JSON.parse((await leggiCorpo(req)).toString('utf8')); } catch (e) { return json(res, 400, { errore: `contenuto non valido: ${e.message}` }); }
    const scena = v?.scena ?? null;
    if (scena !== null && !(typeof scena === 'string' && ID_SCENA.test(scena))) return json(res, 400, { errore: 'scena: id di una scena o null (automatica)' });
    if (scena) { try { await stat(join(cartelle.scene, `${scena}.json`)); } catch { return json(res, 404, { errore: 'scena non trovata' }); } }
    await mkdir(cartelle.tavolo, { recursive: true });
    await scriviJson(doveScelta, { versione: 1, scena });
    cartelle.canale?.cambiata();
    return json(res, 200, { scena });
  }
  if (percorso === '/api/vista-giocatori/diretta') return cartelle.canale.api(req, res);
  // ritocchi del 07/10: «Adatta lo schermo dei giocatori» dal master (un evento sul flusso della diretta)
  if (percorso === '/api/vista-giocatori/adatta') {
    if (req.method !== 'POST') return json(res, 405, { errore: 'metodo non ammesso' });
    return json(res, 200, { giocatori: cartelle.canale.adatta() });
  }
  if (percorso === '/api/vista-giocatori/movimento') return movimentoDalTablet(req, res, cartelle);
  if (percorso === '/api/vista-giocatori/linea' || percorso === '/api/vista-giocatori/linee') return lineaDalTablet(req, res, cartelle);
  if (percorso !== '/api/vista-giocatori' || req.method !== 'GET') return json(res, 405, { errore: 'metodo non ammesso' });
  const parametri = new URL(req.url, 'http://x').searchParams;
  const pg = parametri.get('pg') || null;
  const chiesto = parametri.get('scontro') || null;
  const { scelta, scena, motivo, scontri: aperti } = await scenaInGioco(cartelle, { scontro: chiesto });
  const contesto = scena ? await contestoScena(scena, cartelle) : null;
  // 12/10 (punto 5): le linee di tiro dei tablet, per lo schermo dei giocatori e per gli altri tablet
  const linee = (cartelle.canale?.linee() ?? []).filter((l) => !scena || l.scena === scena.id);
  const corpo = { scelta, scena: scena ? vistaGiocatori(scena, contesto) : null, ...(linee.length ? { linee } : {}), ...(motivo ? { motivo } : {}),
    // 08/10: il tablet aperto dalla scheda sa se il suo scontro è ancora aperto (alla fine torna alla scheda)
    ...(chiesto ? { scontroAperto: (aperti ?? []).includes(chiesto) } : {}) };
  // fase 2, lotto 7: i PG della scena per «Sono…» e, con ?pg=, il blocco del tablet di quel giocatore
  if (contesto) corpo.pgs = pgDellaScena(contesto.pezzi).map(({ chiave, nome }) => ({ chiave, nome }));
  if (pg) {
    cartelle.canale?.letta(pg);
    if (scena) corpo.io = await perIlTablet(scena, contesto, pg, cartelle);
    // A.122: il tablet dell'Aiuto-master riceve il ruolo (gettone) e il PG di turno da muovere, con la stessa vista dei giocatori
    const ruolo = await ruoloAttuale(cartelle);
    if (ruolo && stessaChiave(ruolo.chiave, pg)) corpo.aiutoMaster = await bloccoAiuto(ruolo, scena, contesto, cartelle);
  }
  const firma = impronta(JSON.stringify(corpo));
  if (parametri.get('firma') === firma) return json(res, 200, { firma, invariata: true });
  return json(res, 200, { firma, ...corpo });
}

/**
 * Il blocco `io` della vista per il tablet di un giocatore (fase 2, lotto 7; src/mappa/tablet.js): mini-scheda del suo
 * PG, permesso di muovere con il motivo, impostazioni del master e l'area di movimento per Passo, Corsa e Scatto (tre
 * maschere già senza i Q sotto la nebbia). Solo i dati del proprio PG.
 */
async function perIlTablet(scena, contesto, pg, cartelle) {
  const { dati } = await datiDelServer(cartelle.radice);
  const pezzo = pezzoDelPg(contesto.pezzi, pg);
  const imp = impostazioniTablet(scena, dati);
  if (!pezzo) return { pg, trovato: false, impostazioni: imp, permesso: { puo: false, motivo: 'Il tuo PG non è in questa scena: chiedi al master di farlo entrare.' } };
  const { permesso, area } = areaPerTablet({ scena, pezzi: contesto.pezzi, scontro: contesto.scontro, chiavePg: pg, fascia: 3, dati });
  const token = permesso.token ?? scena.token.find((t) => t.rif?.id === pezzo.rif.id) ?? null;
  // le ZoC degli avversari che il giocatore vede (Giocatore §5.3), come nella diretta: nessun nascosto, niente sotto la nebbia
  const zoc = permesso.puo && scena.zocGiocatori !== false && !mappaSemplice(scena)
    ? avversariZoc(scena, contesto.pezzi, permesso.token.id, dati, { perGiocatori: true }).filter((a) => visibileAiGiocatori(a.token, scena)).map((a) => ({ q: [...a.token.q], ingombro: a.token.ingombro, portata: a.portata }))
    : [];
  return {
    pg, trovato: true, nome: pezzo.nome, token: token && !token.nascosto ? token.id : null, bordo: permesso.bordo ?? null,
    mini: miniScheda(pezzo), impostazioni: imp, permesso: { puo: permesso.puo, motivo: permesso.motivo, ...(permesso.regola ? { regola: true } : {}) }, area, zoc,
    // «Mappa semplice» (N3): il tablet sposta la pedina senza area né fasce
    ...(mappaSemplice(scena) ? { semplice: true } : {}),
  };
}

/**
 * Movimento dal tablet (fase 2, lotto 7): POST /api/vista-giocatori/movimento. Il server non si fida del tablet: rilegge
 * scena, scontro e schede, rifà il controllo (src/mappa/tablet.js) e solo allora scrive, in coda sul file della scena.
 */
async function movimentoDalTablet(req, res, cartelle) {
  if (req.method !== 'POST') return json(res, 405, { errore: 'metodo non ammesso' });
  let d;
  try { d = JSON.parse((await leggiCorpo(req, 64 * 1024)).toString('utf8')); } catch (e) { return json(res, 400, { errore: `contenuto non valido: ${e.message}` }); }
  if (typeof d?.pg !== 'string' || !d.pg || typeof d.scena !== 'string' || !ID_SCENA.test(d.scena)) return json(res, 400, { errore: 'pg e scena attesi' });
  const { dati } = await datiDelServer(cartelle.radice);
  // A.122: con il gettone dell'Aiuto-master si muove il PG del turno attivo (non il proprio), con gli stessi controlli
  let aiuto = null;
  if (d.aiuto !== undefined || req.headers[INTESTAZIONE_AIUTO]) {
    const ruolo = await ruoloAttuale(cartelle);
    if (!eAiuto(ruolo, d.pg, d.aiuto ?? req.headers[INTESTAZIONE_AIUTO])) return json(res, 403, { ok: false, errore: 'Non sei Aiuto-master: il Direttore ha revocato il ruolo o lo ha dato a un altro tablet.' });
    const turno = pgDaMuovere(ruolo, await scontroDaFile(cartelle, ruolo.scontro), typeof d.bersaglio === 'string' ? d.bersaglio : null);
    if (!turno.ok) return json(res, turno.stato, { ok: false, errore: turno.errore });
    aiuto = { ruolo, chiave: turno.chiave, nome: turno.nome };
    d.scontro = ruolo.scontro;
  }
  const chiavePg = aiuto ? aiuto.chiave : d.pg;
  // lotto 247: liberato il movimento fuori turno, resta il confine — la PROPRIA pedina. Lo controlla il server, con lo
  // stesso abbinamento tablet↔personaggio di PUT /api/personaggi (21/10): fin qui il server si fidava del nome nel
  // corpo, e dal tablet si sarebbe potuta muovere la pedina di un altro. Chi non dichiara il dispositivo (client di
  // prima, strumenti, prove) non ci passa, come allora: migrazione silenziosa. L'Aiuto-master ha il suo gettone (A.122).
  if (!req.mutantMaster && !aiuto && req.headers['x-mutant-da'] === 'giocatore') {
    const idDisp = req.headers['x-mutant-dispositivo'];
    if (typeof idDisp === 'string' && ID_DISPOSITIVO.test(idDisp)) {
      let dbDisp; try { dbDisp = await leggiJson(join(cartelle.tavolo, FILE_DISPOSITIVI)); } catch { dbDisp = { versione: 1, dispositivi: {} }; }
      const a = associazioneDi(dbDisp, idDisp);
      if (!a?.pgId) return json(res, 403, { ok: false, errore: 'Questo tablet non ha ancora scelto un personaggio: sceglilo prima di muovere.', nonAutorizzato: true });
      const suo = await pgIdDiChiave(chiavePg, cartelle.cartella);
      if (!suo || !puoScrivere(dbDisp, idDisp, suo)) {
        return json(res, 403, { ok: false, errore: `Questo tablet muove solo «${a.pgNome ?? 'il personaggio che ha scelto'}»: la pedina di un altro la muove il suo giocatore, o il master.`, nonAutorizzato: true });
      }
    }
  }
  const { scena: inGioco } = await scenaInGioco(cartelle, { scontro: typeof d.scontro === 'string' ? d.scontro : null });
  if (!inGioco || inGioco.id !== d.scena) return json(res, 409, { errore: 'La mappa in gioco è cambiata: attendi un momento.' });
  const dove = join(cartelle.scene, `${d.scena}.json`);
  // lotto 246: gli avvisi del movimento (fascia sbagliata, movimento finito, fuori dall'area) arrivano al tablet, che
  // li mostra e offre «Muovi comunque»: senza questa riga il giocatore vedrebbe un pulsante normale e nessun motivo
  // lotto 247 (trovato nella prova sul tablet): in «Mappa semplice» non ci sono Q né fasce, e senza questo campo il
  // pannello del giocatore scriveva «Arrivo: 0 Q (null)». Il motore lo dice già: basta non perderlo per strada.
  const perTablet = (p) => ({ costo: p.costo, fascia: p.fascia, percorso: p.percorso, blocco: !!p.blocco, persi: p.persi ?? 0, avvisi: p.avvisi ?? [], ...(p.semplice ? { semplice: true } : {}),
    // gli Attacchi di Opportunità si dicono al tablet solo per gli avversari che il giocatore vede
    opportunita: p.opportunita.filter((o) => o.visibile).map((o) => ({ nome: o.nomeDa })) });
  if (d.prova) {
    const contesto = await contestoScena(inGioco, cartelle);
    if (aiuto && contesto.scontro?.id !== aiuto.ruolo.scontro) return json(res, 409, { ok: false, errore: 'La mappa in gioco non è quella dello scontro dell’Aiuto-master.' });
    const p = provaMovimento({ scena: inGioco, pezzi: contesto.pezzi, scontro: contesto.scontro, chiavePg, a: d.a, fascia: d.fascia, dati });
    return p.ok ? json(res, 200, { ok: true, prova: true, ...perTablet(p) }) : json(res, 422, { ok: false, errore: p.errore });
  }
  const esito = await inCoda(dove, async () => {
    let scena;
    try { scena = await leggiJson(dove); } catch { return { stato: 404, corpo: { errore: 'scena non trovata' } }; }
    const contesto = await contestoScena(scena, cartelle);
    if (aiuto && contesto.scontro?.id !== aiuto.ruolo.scontro) return { stato: 409, corpo: { ok: false, errore: 'La mappa in gioco non è quella dello scontro dell’Aiuto-master.' } };
    const r = eseguiMovimentoGiocatore({ scena, pezzi: contesto.pezzi, scontro: contesto.scontro, chiavePg, a: d.a, fascia: d.fascia, dati });
    if (!r.ok) return { stato: 422, corpo: { ok: false, errore: r.errore } };
    // 12/10: «La nebbia si apre con i PG» anche quando il giocatore muove dal tablet (src/mappa/visuale.js → apriNebbiaConPg)
    const nuova = { ...(apriNebbiaConPg(r.scena, dati) ?? r.scena), revisione: scena.revisione + 1, aggiornato: new Date().toISOString() };
    const errore = validaScena(nuova, dati);
    if (errore) return { stato: 500, corpo: { ok: false, errore: `scena non valida dopo il movimento: ${errore}` } };
    await scriviJson(dove, nuova);
    if (!revisioniTablet.has(dove)) revisioniTablet.set(dove, new Map());
    const log = revisioniTablet.get(dove);
    log.set(nuova.revisione, r.movimento.id);
    for (const k of log.keys()) if (k < nuova.revisione - 200) log.delete(k);
    return { stato: 200, corpo: { ok: true, revisione: nuova.revisione, movimento: r.movimento.id, ...perTablet(r.prova) }, scontro: contesto.scontro, prova: r.prova, movimento: r.movimento };
  });
  // Attacchi di Opportunità nel registro dello scontro (Giocatore §5.3: uno per Round per avversario), come fa il master
  if (esito.stato === 200 && esito.scontro && esito.prova.opportunita.length) {
    try { await opportunitaNelRegistro(cartelle.scontri, esito.scontro.id, esito.prova, esito.movimento.id); } catch { /* il movimento resta; il master vede l'avviso sulla mappa */ }
  }
  // lotto 247: un movimento fatto con un avviso (fuori turno, oltre il movimento del Round, fuori dall'area) lascia la
  // sua riga nel registro dello scontro: l'app avvisa e non ferma, ma il Direttore deve vedere che cosa è stato fatto
  if (esito.stato === 200 && esito.scontro && esito.prova?.avvisi?.length) {
    try { await avvisoNelRegistro(cartelle.scontri, esito.scontro.id, { nome: esito.prova.nome, avvisi: esito.prova.avvisi, costo: esito.prova.semplice ? null : esito.prova.costo, modo: NOMI_FASCE[esito.prova.fascia] ?? null, movimento: esito.movimento.id }); } catch { /* il movimento resta; il master lo vede sulla mappa */ }
    // lotto 249: e nel diario del Direttore, che è il posto solo dove legge. Lo scrive il server perché è lui a
    // sapere che il movimento è passato: vale anche se il tablet si spegne subito dopo.
    try {
      await scriviAvvisoDirettore(cartelle.tavolo, {
        chi: esito.prova.nome,
        cosa: `si è mosso con un avviso: ${esito.prova.avvisi.join('; ')}`,
        numeri: esito.prova.semplice ? null : `${esito.prova.costo} Q${esito.movimento?.da && esito.movimento?.a ? `, da ${esito.movimento.da} a ${esito.movimento.a}` : ''}`,
        dove: 'registro dello scontro', da: 'dal tablet', gravita: 'media',
      });
    } catch { /* il movimento resta: il diario non è parte dell'azione */ }
  }
  // A.122: «mosso da Aiuto-master (tablet di …)» nel registro dello scontro
  if (esito.stato === 200 && aiuto) {
    try { await rigaAiutoNelRegistro(cartelle.scontri, aiuto.ruolo.scontro, { nome: esito.prova.nome ?? aiuto.nome, aiuto: aiuto.ruolo.nome, costo: esito.prova.semplice ? null : esito.prova.costo, modo: NOMI_FASCE[esito.prova.fascia] ?? null, movimento: esito.movimento.id }); } catch { /* il movimento resta */ }
  }
  if (esito.stato === 200) cartelle.canale?.cambiata();
  return json(res, esito.stato, esito.corpo);
}

/**
 * Linea di tiro dal tablet (08/10): POST /api/vista-giocatori/linea { scena, pg, token | q, scontro? }. Calcolata qui sulla
 * scena completa con i soli token che il giocatore vede (src/mappa/vista.js → vistaGiocatori); non scrive nulla.
 */
const partenzeLineaAvvisate = new Set();
async function lineaDalTablet(req, res, cartelle) {
  if (req.method === 'GET') return json(res, 200, { linee: cartelle.canale?.linee() ?? [] });
  if (req.method !== 'POST') return json(res, 405, { errore: 'metodo non ammesso' });
  let d;
  try { d = JSON.parse((await leggiCorpo(req, 16 * 1024)).toString('utf8')); } catch (e) { return json(res, 400, { errore: `contenuto non valido: ${e.message}` }); }
  if (typeof d?.pg !== 'string' || !d.pg) return json(res, 400, { errore: 'pg atteso' });
  // 12/10 (punto 5): il giocatore chiude la sua linea: sparisce anche dalla mappa del master e dallo schermo
  if (d.togli === true) { cartelle.canale?.linea(d.pg, null); return json(res, 200, { ok: true, tolta: true }); }
  if (typeof d.scena !== 'string' || !ID_SCENA.test(d.scena)) return json(res, 400, { errore: 'scena attesa' });
  const { dati } = await datiDelServer(cartelle.radice);
  const { scena } = await scenaInGioco(cartelle, { scontro: typeof d.scontro === 'string' ? d.scontro : null });
  if (!scena || scena.id !== d.scena) return json(res, 409, { errore: 'La mappa in gioco è cambiata: attendi un momento.' });
  const contesto = await contestoScena(scena, cartelle);
  const visibili = new Set(vistaGiocatori(scena, contesto).token.map((t) => t.id));
  const r = lineaPerTablet({ scena, pezzi: contesto.pezzi, chiavePg: d.pg, verso: typeof d.token === 'string' ? { token: d.token } : { q: d.q }, visibili, dati, partenza: d.partenza });
  // lotto 259: una linea che non parte dalla pedina del PG (a bordo di un mezzo, o da un quadretto scelto a mano) va nel diario del Direttore,
  // una volta per giocatore e per partenza (ogni tocco successivo non lo ripete)
  if (r.ok && r.partenza) {
    const nome = pezzoDelPg(contesto.pezzi, d.pg)?.nome ?? d.pg;
    const chiave = `${scena.id}|${d.pg}|${r.partenza}|${r.da?.q}`;
    if (!partenzeLineaAvvisate.has(chiave)) {
      partenzeLineaAvvisate.add(chiave);
      try {
        await scriviAvvisoDirettore(cartelle.tavolo, {
          chi: nome, cosa: r.partenza === 'veicolo' ? 'ha misurato una distanza dal mezzo su cui viaggia' : 'ha misurato una distanza senza la sua pedina sulla mappa, da un quadretto scelto a mano',
          numeri: `${r.distanza} Q${r.da?.q ? `, partenza ${r.da.q.join(',')}` : ''}`, dove: 'mappa', da: 'dal tablet', gravita: 'piccola',
        });
      } catch { /* la linea resta: il diario non è parte dell'azione */ }
    }
  }
  // 12/10 (punto 5): la linea riuscita resta in memoria e arriva subito al master e allo schermo dei giocatori
  if (r.ok) {
    const { mini: _m, ...resto } = r;
    cartelle.canale?.linea(d.pg, { ...resto, pg: d.pg, scena: scena.id, tiratore: pezzoDelPg(contesto.pezzi, d.pg)?.nome ?? d.pg, quando: Date.now() });
  }
  return json(res, r.ok ? 200 : 422, r);
}

const NOMI_FASCE = { 1: 'Passo', 2: 'Corsa', 3: 'Scatto', passo: 'Passo', corsa: 'Corsa', scatto: 'Scatto' };

/** Uno scontro dal suo file, o null. */
async function scontroDaFile(cartelle, id) {
  if (!id || !ID_SCONTRO.test(id)) return null;
  try { return await leggiJson(join(cartelle.scontri, `${id}.json`)); } catch { return null; }
}

/** A.122: il ruolo di Aiuto-master se vale ancora (scontro aperto); altrimenti lo toglie e restituisce null. */
async function ruoloAttuale(cartelle) {
  const c = cartelle.canale;
  if (!c?.ruoloAiuto) return null;
  if (!ruoloValido(c.ruoloAiuto, await scontroDaFile(cartelle, c.ruoloAiuto.scontro))) c.ruoloAiuto = null;
  return c.ruoloAiuto;
}

/**
 * A.122: il blocco della vista per il tablet dell'Aiuto-master: il gettone e il PG del turno attivo con permesso, area e
 * ZoC calcolati come per il tablet di quel giocatore (stessi filtri: niente nascosti, niente sotto la nebbia), senza la
 * sua mini-scheda.
 */
async function bloccoAiuto(ruolo, scena, contesto, cartelle) {
  const base = { gettone: ruolo.gettone, nome: ruolo.nome, scontro: ruolo.scontro };
  const t = pgDaMuovere(ruolo, await scontroDaFile(cartelle, ruolo.scontro));
  if (!t.ok) return { ...base, turno: null, motivo: t.errore };
  if (!scena || contesto?.scontro?.id !== ruolo.scontro) return { ...base, turno: null, motivo: 'La mappa in gioco non è quella dello scontro: aspetta il Direttore.' };
  const { mini: _mini, ...turno } = await perIlTablet(scena, contesto, t.chiave, cartelle);
  return { ...base, turno: { ...turno, nome: turno.nome ?? t.nome } };
}

/** A.122: la riga «mosso da Aiuto-master» nel registro dello scontro (revisione +1). */
/**
 * lotto 249: una voce nel diario del Direttore (tavolo/avvisi.json, src/avvisi-direttore.js). La scrive il server
 * quando è lui a sapere che un'azione irregolare è passata (il movimento dal tablet). Non è parte dell'azione: se
 * fallisce, l'azione resta fatta e la traccia resta nel registro dello scontro.
 */
async function scriviAvvisoDirettore(tavolo, voce) {
  const dove = join(tavolo, 'avvisi.json');
  const v = nuovaVoceAvviso(voce);
  if (!v) return null;
  await mkdir(tavolo, { recursive: true });
  return inCoda(dove, async () => {
    let d;
    try { d = normalizzaDiario(JSON.parse(await readFile(dove, 'utf8'))); } catch { d = nuovoDiario(); }
    const nuovo = aggiungiAvviso(d, v);
    await scriviJson(dove, nuovo);
    return nuovo;
  });
}

async function avvisoNelRegistro(scontri, id, riga) {
  if (!ID_SCONTRO.test(id)) return;
  const dove = join(scontri, `${id}.json`);
  await inCoda(dove, async () => {
    const s = await leggiJson(dove);
    if (s.stato !== 'aperto') return;
    const t = rigaMovimentoAvvisato(s, riga, new Date());
    if (t !== s) await scriviJson(dove, { ...t, revisione: s.revisione + 1 });
  });
}

async function rigaAiutoNelRegistro(scontri, id, riga) {
  if (!ID_SCONTRO.test(id)) return;
  const dove = join(scontri, `${id}.json`);
  await inCoda(dove, async () => {
    const s = await leggiJson(dove);
    if (s.stato !== 'aperto') return;
    await scriviJson(dove, { ...rigaAiutoMaster(s, riga, new Date()), revisione: s.revisione + 1 });
  });
}

/** Le righe degli Attacchi di Opportunità di un movimento dal tablet, nel registro dello scontro (revisione +1). */
async function opportunitaNelRegistro(scontri, id, prova, movimento) {
  if (!ID_SCONTRO.test(id)) return;
  const dove = join(scontri, `${id}.json`);
  await inCoda(dove, async () => {
    const s = await leggiJson(dove);
    if (s.stato !== 'aperto') return;
    const adesso = new Date();
    const dopo = prova.opportunita.reduce((x, o) => rigaOpportunita(x, { da: o.da, nomeDa: o.nomeDa, contro: prova.rifId, nomeContro: prova.nome, movimento }, adesso), s);
    if (dopo === s) return;
    await scriviJson(dove, { ...dopo, revisione: s.revisione + 1 });
  });
}

/**
 * Tablet dei giocatori (fase 2, lotto 7): GET /api/tablet (chi è collegato, per il master) e POST /api/tablet/avviso
 * (il campanellino: l'avviso grande al tablet di un PG, con suono e vibrazione).
 */
async function apiTablet(req, res, percorso, cartelle) {
  const { dati } = await datiDelServer(cartelle.radice);
  if (percorso === '/api/tablet' && req.method === 'GET') return json(res, 200, { collegati: cartelle.canale?.collegati(dati.mappa.tablet.collegato_s) ?? [], aiutoMaster: ruoloPubblico(await ruoloAttuale(cartelle)) });
  // A.122: «Rendi Aiuto-master» / «Revoca» dalla lista «Tablet collegati» del Direttore (uno alla volta)
  if (percorso === '/api/tablet/aiuto-master') {
    if (!cartelle.canale) return json(res, 503, { errore: 'tablet non disponibili' });
    if (req.method === 'DELETE') { cartelle.canale.ruoloAiuto = null; cartelle.canale.cambiata(); return json(res, 200, { aiutoMaster: null }); }
    if (req.method !== 'POST') return json(res, 405, { errore: 'metodo non ammesso' });
    let d;
    try { d = JSON.parse((await leggiCorpo(req, 16 * 1024)).toString('utf8')); } catch (e) { return json(res, 400, { errore: `contenuto non valido: ${e.message}` }); }
    if (typeof d?.pg !== 'string' || !d.pg) return json(res, 400, { errore: 'pg atteso (il tablet a cui dare il ruolo)' });
    const scontro = await scontroDaFile(cartelle, typeof d.scontro === 'string' ? d.scontro : null);
    if (!scontro || scontro.stato !== 'aperto') return json(res, 409, { errore: 'Serve uno scontro aperto: il ruolo di Aiuto-master vale per lo scontro in corso.' });
    const nome = typeof d.nome === 'string' && d.nome.trim() ? d.nome.trim().slice(0, 80) : d.pg;
    cartelle.canale.ruoloAiuto = assegnaAiuto({ chiave: d.pg, nome, scontro: scontro.id }, randomBytes(16).toString('hex'));
    cartelle.canale.cambiata();
    return json(res, 200, { aiutoMaster: ruoloPubblico(cartelle.canale.ruoloAiuto) });
  }
  if (percorso === '/api/tablet/eventi' && req.method === 'GET') {
    const pg = new URL(req.url, 'http://x').searchParams.get('pg');
    if (!pg || !cartelle.canale) return json(res, 400, { errore: 'pg atteso' });
    return cartelle.canale.apriScheda(req, res, pg);
  }
  if (percorso === '/api/tablet/avviso' && req.method === 'POST') {
    let d;
    try { d = JSON.parse((await leggiCorpo(req, 16 * 1024)).toString('utf8')); } catch (e) { return json(res, 400, { errore: `contenuto non valido: ${e.message}` }); }
    if (typeof d?.pg !== 'string' || !d.pg) return json(res, 400, { errore: 'pg atteso' });
    const tipo = d.tipo === 'turno' ? 'turno' : 'muovi';
    const nome = typeof d.nome === 'string' && d.nome.trim() ? d.nome.trim().slice(0, 80) : d.pg;
    const testo = (tipo === 'turno' ? dati.mappa.tablet.testo_turno : dati.mappa.tablet.testo_muovi).replace('{nome}', nome);
    const scontro = typeof d.scontro === 'string' && ID_SCONTRO.test(d.scontro) ? d.scontro : null;
    const consegnati = cartelle.canale?.aTablet(d.pg, 'avviso', { tipo, testo, nome, scontro, quando: Date.now() }) ?? 0;
    return json(res, 200, { consegnati });
  }
  return json(res, 405, { errore: 'metodo non ammesso' });
}

/**
 * «Tocca a te» automatico (08/10): salvato lo scontro aperto, se il turno è passato a un PG e una scena collegata a
 * quello scontro ha l'avviso acceso (scena.tablet.avvisoTurno), i tablet di quel PG (scheda o mappa) ricevono l'avviso.
 */
async function avvisoTurnoTablet(prima, dopo, cartelle) {
  if (!cartelle.canale || dopo?.stato !== 'aperto') return;
  const t = diTurno(dopo);
  if (!t || t.tipo !== 'pg' || (prima?.stato === 'aperto' && diTurno(prima)?.id === t.id)) return;
  const { dati } = await datiDelServer(cartelle.radice);
  let acceso = false;
  try {
    for (const f of (await readdir(cartelle.scene)).filter((x) => x.endsWith('.json') && ID_SCENA.test(x.slice(0, -5)))) {
      try { const s = await leggiJson(join(cartelle.scene, f)); if (s.collegamento?.scontro === dopo.id && impostazioniTablet(s, dati).avvisoTurno) { acceso = true; break; } } catch { /* rovinata */ }
    }
  } catch { /* nessuna scena */ }
  if (acceso) cartelle.canale.aTablet(t.chiave, 'avviso', { tipo: 'turno', testo: dati.mappa.tablet.testo_turno.replace('{nome}', t.nome), nome: t.nome, scontro: dopo.id, quando: Date.now() });
}

/** Ritratto di un PG (data URL della scheda) come immagine, per i token della vista giocatori. */
async function apiRitratto(req, res, percorso, { cartella, radice }) {
  if (req.method !== 'GET') return json(res, 405, { errore: 'metodo non ammesso' });
  const chiave = decodeURIComponent(percorso.slice('/api/ritratti/'.length));
  const { dati } = await datiDelServer(radice);
  const vista = (await vistePg([chiave], cartella, dati, null)).get(chiave);
  const m = /^data:(image\/(?:png|jpeg|webp|gif));base64,(.+)$/.exec(vista?.ritratto ?? '');
  if (!m) return json(res, 404, { errore: 'ritratto non trovato' });
  const corpo = Buffer.from(m[2], 'base64');
  // lotto 182 (08/11/2026): il ritratto si chiama con la chiave del personaggio, non con il suo contenuto, quindi un
  // «max-age» teneva in cache il ritratto vecchio fino a un giorno dopo averlo cambiato (su ogni tablet). Adesso:
  // «no-cache» più un ETag sul contenuto, così la risposta è sempre fresca e un ritratto che non è cambiato costa un
  // 304 invece dell'immagine intera.
  const etag = `"${createHash('sha256').update(corpo).digest('hex').slice(0, 16)}"`;
  if (req.headers['if-none-match'] === etag) { res.writeHead(304, { ETag: etag, 'Cache-Control': 'no-cache' }); return res.end(); }
  res.writeHead(200, { 'Content-Type': m[1], 'Content-Length': corpo.length, 'Cache-Control': 'no-cache', ETag: etag });
  return res.end(corpo);
}


/**
 * Galleria (N1, 13/10/2026): le immagini che il master mostra ai giocatori con un tocco, fuori dal combattimento.
 * I file stanno in galleria/ (anche quelli copiati a mano: l'indice si rifà sempre sui file che ci sono davvero,
 * src/galleria.js → indiceGalleria); le schede in galleria/galleria.json. L'originale resta qui: ai giocatori va la
 * copia ridotta, preparata dal browser del master al caricamento (nessuna libreria nativa sul server), come le mappe.
 */
const INDICE_GALLERIA = 'galleria.json';

async function leggiIndiceGalleria(galleria) {
  await mkdir(galleria, { recursive: true });
  let file = [];
  try { file = await readdir(galleria); } catch { /* cartella appena creata */ }
  let salvato = null;
  try { salvato = await leggiJson(join(galleria, INDICE_GALLERIA)); } catch { /* prima volta, o indice cancellato */ }
  return indiceGalleria(file, salvato);
}

/** Scrive l'indice (in coda sul file): le schede, non le immagini. */
async function scriviIndiceGalleria(galleria, indice) {
  const dove = join(galleria, INDICE_GALLERIA);
  await mkdir(galleria, { recursive: true });
  await inCoda(dove, () => scriviJson(dove, indice));
  return indice;
}

/** Legge l'indice, lo cambia e lo riscrive senza che due richieste si sovrappongano. */
function cambiaGalleria(galleria, fn) {
  return inCoda(join(galleria, 'galleria.cambia'), async () => {
    const indice = await leggiIndiceGalleria(galleria);
    const nuovo = await fn(indice);
    if (!nuovo) return indice;
    await scriviIndiceGalleria(galleria, nuovo);
    return nuovo;
  });
}

async function apiGalleria(req, res, percorso, galleria, radice, canale) {
  const { dati } = await datiDelServer(radice);
  const G = dati.galleria;
  // l'elenco per il master: schede, copie e quale immagine è mostrata adesso
  if (percorso === '/api/galleria' && req.method === 'GET') {
    return json(res, 200, await leggiIndiceGalleria(galleria));
  }
  // quello che possono vedere i giocatori: l'immagine mostrata e le sole immagini già mostrate (src/galleria.js)
  if (percorso === '/api/galleria/giocatori' && req.method === 'GET') {
    const indice = await leggiIndiceGalleria(galleria);
    return json(res, 200, { mostrata: immagineAiGiocatori(indice), immagini: galleriaGiocatori(indice) });
  }
  if (percorso === '/api/galleria' && req.method === 'POST') {
    let corpo;
    try { corpo = await leggiCorpo(req, G.massimo_mb * 1024 * 1024); } catch (e) {
      return json(res, e.codice ?? 400, { errore: e.codice === 413 ? `immagine troppo grande: al massimo ${G.massimo_mb} MB` : e.message });
    }
    const d = dimensioniImmagine(new Uint8Array(corpo.buffer, corpo.byteOffset, corpo.length));
    const tipo = d?.tipo ?? (corpo.length > 6 && corpo.subarray(0, 3).toString('latin1') === 'GIF' ? 'gif' : null);
    if (!tipo || !G.tipi[tipo]) return json(res, 415, { errore: 'immagine non riconosciuta: solo JPG, PNG, WEBP o GIF' });
    const p = new URL(req.url, 'http://x').searchParams;
    const variante = p.get('variante') === 'ridotta' ? 'ridotta' : p.get('variante') === 'mini' ? 'mini' : null;
    const di = p.get('di');
    if (variante && (!di || !FILE_GALLERIA.test(di))) return json(res, 400, { errore: 'di: il file dell’immagine a cui appartiene la copia' });
    const impronta = createHash('sha256').update(corpo).digest('hex').slice(0, 12);
    const file = variante
      ? `${di.replace(/\.[^.]+$/, '')}-${variante === 'mini' ? 'mini' : 'ridotta'}.${G.tipi[tipo].estensione}`
      : nomeFileGalleria(p.get('nome') ?? '', impronta, G.tipi[tipo].estensione);
    const dove = join(galleria, file);
    await mkdir(galleria, { recursive: true });
    // stesso contenuto, stesso nome: non si duplica (l'impronta è nel nome); una copia si riscrive
    await inCoda(dove, async () => { if (variante) return scriviAtomico(dove, corpo); try { await stat(dove); } catch { await scriviAtomico(dove, corpo); } });
    const indice = await cambiaGalleria(galleria, (i) => {
      const dentro = indiceGalleria([...i.immagini.flatMap((v) => [v.file, v.ridotta, v.mini].filter(Boolean)), file], i);
      return variante ? conVoce(dentro, di, { [variante]: file }) : conVoce(dentro, file, { nome: p.get('nome') || undefined, categoria: p.get('categoria') || undefined });
    });
    return json(res, 200, { file, tipo, variante, larghezza: d?.larghezza ?? null, altezza: d?.altezza ?? null, indice });
  }
  // «Mostra ai giocatori» e «Nascondi a tutti»: gli schermi lo sanno subito (flusso della diretta)
  if (percorso === '/api/galleria/mostra') {
    if (req.method === 'POST') {
      let d;
      try { d = JSON.parse((await leggiCorpo(req, 16 * 1024)).toString('utf8')); } catch (e) { return json(res, 400, { errore: `contenuto non valido: ${e.message}` }); }
      if (typeof d?.file !== 'string' || !FILE_GALLERIA.test(d.file)) return json(res, 400, { errore: 'file: il nome di un’immagine della galleria' });
      let trovata = true;
      const indice = await cambiaGalleria(galleria, (i) => {
        trovata = i.immagini.some((v) => v.file === d.file);
        return trovata ? conMostrata(i, d.file, Date.now()) : null;
      });
      if (!trovata) return json(res, 404, { errore: 'immagine non trovata nella galleria' });
      const mostrata = immagineAiGiocatori(indice);
      canale?.aTutti('galleria', mostrata);
      return json(res, 200, { mostrata, indice });
    }
    if (req.method === 'DELETE') {
      const indice = await cambiaGalleria(galleria, (i) => senzaMostrata(i));
      canale?.aTutti('galleria', null);
      return json(res, 200, { mostrata: null, indice });
    }
    return json(res, 405, { errore: 'metodo non ammesso' });
  }
  const v = /^\/api\/galleria\/voce\/([^/]+)$/.exec(percorso);
  if (v) {
    const file = decodeURIComponent(v[1]);
    if (!FILE_GALLERIA.test(file)) return json(res, 400, { errore: 'nome di immagine non valido' });
    if (req.method === 'PUT') {
      let d;
      try { d = JSON.parse((await leggiCorpo(req, 16 * 1024)).toString('utf8')); } catch (e) { return json(res, 400, { errore: `contenuto non valido: ${e.message}` }); }
      let trovata = true;
      const indice = await cambiaGalleria(galleria, (i) => {
        trovata = i.immagini.some((x) => x.file === file);
        if (!trovata) return null;
        // «Togli dalla galleria dei giocatori»: l'immagine resta al master
        return d?.daiGiocatori === false ? togliDaiGiocatori(i, file) : conVoce(i, file, { nome: d?.nome, categoria: d?.categoria ?? null, daiGiocatori: d?.daiGiocatori });
      });
      if (!trovata) return json(res, 404, { errore: 'immagine non trovata nella galleria' });
      if (d?.daiGiocatori === false) canale?.aTutti('galleria', immagineAiGiocatori(indice));
      return json(res, 200, indice);
    }
    if (req.method === 'DELETE') {
      let via = [];
      const indice = await cambiaGalleria(galleria, (i) => {
        const r = senzaImmagine(i, file);
        via = r.daCancellare;
        return r.indice;
      });
      for (const f of via) await unlink(join(galleria, f)).catch(() => {});
      if (!indice.mostrata) canale?.aTutti('galleria', null);
      return json(res, 200, indice);
    }
    return json(res, 405, { errore: 'metodo non ammesso' });
  }
  const m = /^\/api\/galleria\/img\/([^/]+)$/.exec(percorso);
  if (!m) return json(res, 404, { errore: 'non trovato' });
  const file = decodeURIComponent(m[1]);
  if (!FILE_GALLERIA.test(file)) return json(res, 400, { errore: 'nome di immagine non valido' });
  if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { errore: 'metodo non ammesso' });
  let st;
  try { st = await stat(join(galleria, file)); } catch { return json(res, 404, { errore: 'immagine non trovata' }); }
  res.writeHead(200, { 'Content-Type': TIPI[extname(file).toLowerCase()] ?? 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': 'no-cache' });
  if (req.method === 'HEAD') return res.end();
  return res.end(await readFile(join(galleria, file)));
}

/** L'elenco dei personaggi in `cartella`, come risponde GET /api/personaggi (estratto il 21/10 perché serve
    anche a risolvere l'identificativo di un personaggio nel lotto «il tablet è una vista»). */
async function elencoPersonaggi(cartella) {
  await mkdir(cartella, { recursive: true });
  const nomi = (await readdir(cartella)).filter((f) => NOME_FILE.test(f));
  const lista = await Promise.all(nomi.map(async (file) => {
    const s = await stat(join(cartella, file));
    const m = /^(.*)_liv(\d+)_(\d{4}-\d{2}-\d{2})\.json$/.exec(file);
    // `pg`: identificativo del personaggio nel file (null nei file di prima)
    const { pg, aggiornato } = await personaggioDelFile(join(cartella, file), s);
    return { file, nome: m[1], livello: Number(m[2]), data: m[3], mtime: s.mtimeMs, dimensione: s.size, pg, aggiornato };
  }));
  return lista.sort((a, b) => b.mtime - a.mtime);
}

/** Il file (un solo per personaggio, src/cartella.js → ultimiPerPg) il cui identificativo stabile è `pgId`, o null. */
function trovaPg(lista, pgId) {
  return ultimiPerPg(lista).find((f) => idPersonaggio({ pg: f.pg }, chiaveDaFile(f.file)) === pgId) ?? null;
}

/**
 * Il giornale delle operazioni, al rientro di un tablet (src/giornale.js, src/rientro.js). **Niente si applica
 * qui**: le operazioni fatte offline vanno in attesa in `tavolo/rientro.json` e il personaggio non cambia di un
 * punto finché Davide non le guarda nella schermata di rientro (apiRientro). Idempotente due volte: ripresentare
 * lo stesso giornale (il tablet lo rimanda a ogni giro finché non sa com'è andata) non duplica niente, e
 * un'operazione già decisa non torna in attesa — torna nella risposta, così il tablet svuota la sua coda e dice
 * al giocatore che cosa è passato e che cosa no.
 */
async function apiGiornale(req, res, file, cartella, tavolo) {
  if (req.method !== 'POST') return json(res, 405, { errore: 'metodo non ammesso' });
  if (!NOME_FILE.test(file)) return json(res, 400, { errore: 'nome di file non ammesso' });
  let corpo;
  try { corpo = JSON.parse((await leggiCorpo(req)).toString('utf8')); } catch (e) { return json(res, 400, { errore: e.message }); }
  const operazioni = Array.isArray(corpo?.operazioni) ? corpo.operazioni : null;
  if (!operazioni) return json(res, 400, { errore: 'manca «operazioni» (l’elenco del giornale)' });
  // 25/10/2026: le voci che il tablet ha ritirato (una modifica tornata com'era, «Scarta le mie modifiche»): escono dall'attesa
  const ritira = Array.isArray(corpo?.ritira) ? corpo.ritira.filter((x) => typeof x === 'string').slice(0, 5000) : [];
  const dove = join(cartella, file);
  const o = await leggiJson(dove).catch(() => null);
  if (!o || o.formato !== 'mutant-personaggio') return json(res, 404, { errore: 'file non trovato' });
  const pgId = idPersonaggio(o, chiaveDaFile(file));
  // stesso controllo di PUT /api/personaggi/<file>: un dispositivo scrive solo il proprio personaggio
  const chiDichiarato = req.headers['x-mutant-da'];
  const idDispositivo = req.headers['x-mutant-dispositivo'];
  if (!req.mutantMaster && chiDichiarato === 'giocatore' && typeof idDispositivo === 'string' && ID_DISPOSITIVO.test(idDispositivo)) {
    let dbDisp; try { dbDisp = await leggiJson(join(tavolo, FILE_DISPOSITIVI)); } catch { dbDisp = { versione: 1, dispositivi: {} }; }
    if (!pgId || !puoScrivere(dbDisp, idDispositivo, pgId)) {
      return json(res, 403, { errore: 'Questo tablet può scrivere solo il personaggio che ha scelto.', nonAutorizzato: true });
    }
  }
  const doveRientro = join(tavolo, FILE_RIENTRO);
  return inCoda(doveRientro, async () => {
    const prima = await leggiJson(doveRientro).catch(() => null);
    const { rientro, inAttesa, decise, rifiutate } = aggiungiOperazioni(prima, pgId, operazioni, { nome: o.scelte?.nome ?? null, ritira });
    await mkdir(tavolo, { recursive: true });
    await scriviJson(doveRientro, rientro);
    return json(res, 200, { inAttesa, decise, ...(rifiutate.length ? { rifiutate } : {}) });
  });
}

/**
 * La schermata di rientro, sul PC del Direttore (22/10/2026). Solo dal suo PC (`req.mutantMaster`, lo stesso
 * controllo di «Spegni Mutant»): le modifiche in attesa di un tablet non sono affari degli altri tablet.
 *   GET  /api/rientro  → { personaggi: [ { pgId, nome, file, righe: [ { etichetta, quando, conflitto? } ] } ] }
 *   POST /api/rientro  → { pgId, decisioni: { <id>: 'approva' | 'scarta' } }: applica le approvate al file del
 *                        personaggio, in ordine di quando sono state fatte, e registra gli esiti. Quello che
 *                        non è nelle decisioni resta in attesa (chiudere la schermata non è scartare).
 */
async function apiRientro(req, res, cartella, tavolo) {
  if (!req.mutantMaster) return json(res, 403, { errore: 'Il rientro dei tablet si guarda solo dal PC dove gira Mutant.' });
  const doveRientro = join(tavolo, FILE_RIENTRO);
  if (req.method === 'GET') {
    const rientro = normalizzaRientro(await leggiJson(doveRientro).catch(() => null));
    const lista = await elencoPersonaggi(cartella);
    const personaggi = [];
    for (const [pgId, pg] of Object.entries(rientro.personaggi)) {
      if (!pg.inAttesa.length && !pg.ritirate?.length) continue;
      const f = trovaPg(lista, pgId);
      const o = f ? await leggiJson(join(cartella, f.file)).catch(() => null) : null;
      const stato = o ? { scelte: o.scelte, sessione: o.sessione, calendario: o.calendario } : {};
      personaggi.push({
        pgId,
        nome: o?.scelte?.nome || pg.nome || 'Personaggio',
        file: f?.file ?? null,
        righe: pg.inAttesa.map((op) => rigaOperazione(op, stato)),
        ritirate: righeRitirate(rientro, pgId),
      });
    }
    return json(res, 200, { personaggi });
  }
  if (req.method !== 'POST') return json(res, 405, { errore: 'metodo non ammesso' });
  let corpo;
  try { corpo = JSON.parse((await leggiCorpo(req)).toString('utf8')); } catch (e) { return json(res, 400, { errore: e.message }); }
  const pgId = typeof corpo?.pgId === 'string' ? corpo.pgId : null;
  const decisioni = isOggetto(corpo?.decisioni) ? corpo.decisioni : null;
  if (!pgId || !decisioni) return json(res, 400, { errore: 'servono «pgId» e «decisioni»' });
  const lista = await elencoPersonaggi(cartella);
  const f = trovaPg(lista, pgId);
  if (!f) return json(res, 404, { errore: 'personaggio non trovato nella cartella' });
  const dove = join(cartella, f.file);
  return inCoda(dove, async () => inCoda(doveRientro, async () => {
    const o = await leggiJson(dove).catch(() => null);
    if (!o) return json(res, 404, { errore: 'file non trovato' });
    const rientro = normalizzaRientro(await leggiJson(doveRientro).catch(() => null));
    const attesa = inAttesaDi(rientro, pgId);
    const { risultato, approvate, scartate } = applicaDecisioni({ scelte: o.scelte, sessione: o.sessione, calendario: o.calendario }, attesa, decisioni);
    if (approvate.length) {
      try { await archivia(cartella, f.file, o); } catch (e) { console.warn(`Copia storica non riuscita (${f.file}): ${e.message}`); }
      const nuovo = conMetadati({ ...o, scelte: risultato.scelte, sessione: risultato.sessione, calendario: risultato.calendario }, o, { chi: 'master' });
      await scriviAtomico(dove, Buffer.from(`${JSON.stringify(nuovo, null, 2)}\n`, 'utf8'));
    }
    await mkdir(tavolo, { recursive: true });
    // A.180: «visto» sulle richieste ritirate dal giocatore le toglie dall'elenco del Direttore
    const viste = Object.entries(decisioni).filter(([, d]) => d === 'visto').map(([id]) => id);
    const dopo = vediRitirate(registraDecisioni(rientro, pgId, { approvate, scartate }), pgId, viste);
    await scriviJson(doveRientro, dopo);
    return json(res, 200, { approvate, scartate, viste, restano: inAttesaDi(dopo, pgId).length });
  }));
}

/**
 * «Il tablet è una vista» (21/10/2026, src/dispositivi.js): un dispositivo (tablet) sceglie il suo personaggio e
 * da lì in avanti può scrivere solo quello (il controllo vero è in PUT /api/personaggi/<file>, qui solo
 * l'abbinamento). GET e POST per sé stesso (ogni dispositivo, nessun controllo master: è un'azione del
 * giocatore); GET dell'elenco e PUT di un abbinamento altrui solo dal PC del Direttore.
 */
async function apiDispositivo(req, res, percorso, tavolo, cartella) {
  const dove = join(tavolo, FILE_DISPOSITIVI);
  const leggi = async () => { try { return await leggiJson(dove); } catch { return { versione: 1, dispositivi: {} }; } };
  if (percorso === '/api/dispositivo') {
    const id = req.headers['x-mutant-dispositivo'];
    if (typeof id !== 'string' || !ID_DISPOSITIVO.test(id)) return json(res, 400, { errore: 'manca l’intestazione X-Mutant-Dispositivo, o non è valida' });
    if (req.method === 'GET') {
      // «si è fatto vivo» (parte B del 21/10 pomeriggio): il riquadro del Direttore mostra da quanto tempo un
      // tablet si è fatto vivo, non solo quando ha scelto l'ultima volta. Scrittura breve, un controllo ogni
      // 15 secondi per tablet: accettabile per il numero di dispositivi di un tavolo.
      let v;
      await mkdir(tavolo, { recursive: true });
      await inCoda(dove, async () => { v = dispositivoVisto(await leggi(), id); await scriviJson(dove, v); });
      return json(res, 200, associazioneDi(v, id));
    }
    if (req.method === 'POST') {
      let corpo;
      try { corpo = JSON.parse((await leggiCorpo(req)).toString('utf8')); } catch (e) { return json(res, 400, { errore: e.message }); }
      const pgId = typeof corpo?.pgId === 'string' ? corpo.pgId.trim() : '';
      if (!pgId) return json(res, 400, { errore: 'manca pgId' });
      const trovato = trovaPg(await elencoPersonaggi(cartella), pgId);
      if (!trovato) return json(res, 404, { errore: 'nessun personaggio con questo identificativo: scegli dall’elenco di /api/personaggi' });
      await mkdir(tavolo, { recursive: true });
      let v;
      await inCoda(dove, async () => { v = conAssociazione(await leggi(), id, pgId, trovato.nome); await scriviJson(dove, v); });
      return json(res, 200, associazioneDi(v, id));
    }
    return json(res, 405, { errore: 'metodo non ammesso' });
  }
  if (!req.mutantMaster) return json(res, 403, { errore: 'L’elenco dei dispositivi collegati lo vede solo il PC del Direttore.' });
  if (percorso === '/api/dispositivi' && req.method === 'GET') {
    const lista = await elencoPersonaggi(cartella);
    // nome aggiornato (non quello salvato al momento della scelta, che può essere vecchio dopo un livello o un nuovo nome)
    return json(res, 200, elencoDispositivi(await leggi()).map((d) => ({ ...d, pgNome: trovaPg(lista, d.pgId)?.nome ?? d.pgNome })));
  }
  const m = /^\/api\/dispositivi\/([^/]+)$/.exec(percorso);
  if (m && req.method === 'PUT') {
    const id = decodeURIComponent(m[1]);
    if (!ID_DISPOSITIVO.test(id)) return json(res, 400, { errore: 'identificativo di dispositivo non valido' });
    let corpo;
    try { corpo = JSON.parse((await leggiCorpo(req)).toString('utf8')); } catch (e) { return json(res, 400, { errore: e.message }); }
    await mkdir(tavolo, { recursive: true });
    let v;
    if (corpo?.pgId === null) {
      // «Stacca» (parte B): il dispositivo resta nell'elenco, senza personaggio, non sparisce
      await inCoda(dove, async () => { v = senzaAssociazione(await leggi(), id); await scriviJson(dove, v); });
      return json(res, 200, associazioneDi(v, id));
    }
    const pgId = typeof corpo?.pgId === 'string' ? corpo.pgId.trim() : '';
    if (!pgId) return json(res, 400, { errore: 'manca pgId (o pgId: null per togliere l’abbinamento)' });
    const trovato = trovaPg(await elencoPersonaggi(cartella), pgId);
    if (!trovato) return json(res, 404, { errore: 'nessun personaggio con questo identificativo' });
    await inCoda(dove, async () => { v = conAssociazione(await leggi(), id, pgId, trovato.nome); await scriviJson(dove, v); });
    return json(res, 200, associazioneDi(v, id));
  }
  return json(res, 404, { errore: 'API sconosciuta' });
}

// A.161: calcolatore e archivio «PX della partita». Un solo file px/px.json (impostazioni di campagna,
// roster e archivio delle partite); SOLO il PC del master lo legge e lo scrive (contiene i nomi dei giocatori
// e gli importi assegnati). L'assegnazione vera ai PG passa dalla «Modifica master» sul file del PG.
const COPIE_PX = 60;
async function copiaStoricaPx(px, dove) {
  const prima = await readFile(dove, 'utf8').catch(() => null);
  if (!prima) return;
  const cartella = join(px, 'storico');
  await mkdir(cartella, { recursive: true });
  const elenco = (await readdir(cartella)).filter((n) => /^px-\d{8}-\d{6}\.json$/.test(n)).sort();
  const ultima = elenco.at(-1);
  const adesso = new Date();
  if (ultima) {
    const m = /^px-(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})\.json$/.exec(ultima);
    if (m && adesso - new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]) < 60_000) return;
    if (await readFile(join(cartella, ultima), 'utf8').catch(() => null) === prima) return;
  }
  const p2 = (n) => String(n).padStart(2, '0');
  const nome = `px-${adesso.getFullYear()}${p2(adesso.getMonth() + 1)}${p2(adesso.getDate())}-${p2(adesso.getHours())}${p2(adesso.getMinutes())}${p2(adesso.getSeconds())}.json`;
  await writeFile(join(cartella, nome), prima, 'utf8');
  for (const vecchio of elenco.slice(0, Math.max(0, elenco.length + 1 - COPIE_PX))) await unlink(join(cartella, vecchio)).catch(() => {});
}

/** L'Atto corrente della campagna (impostazioni dei PX del Direttore); se manca, quello di partenza (A.187). */
async function attoCorrente(px, p) {
  try {
    const d = JSON.parse(await readFile(join(px, FILE_PX), 'utf8'));
    const atto = d?.impostazioni?.atto;
    if (p.atti.some((a) => a.nome === atto)) return atto;
  } catch { /* nessun file dei PX: Atto di partenza */ }
  return p.campagna.atto_default;
}

async function apiPx(req, res, px, master) {
  if (!master) return json(res, 403, { errore: 'I PX della partita li gestisce solo il PC del master.' });
  const dove = join(px, FILE_PX);
  if (req.method === 'GET') {
    try { return json(res, 200, JSON.parse(await readFile(dove, 'utf8'))); } catch { return json(res, 200, null); }
  }
  if (req.method === 'PUT') {
    let d;
    try { d = JSON.parse((await leggiCorpo(req)).toString('utf8')); } catch (e) { return json(res, 400, { errore: e.message }); }
    if (!d || typeof d !== 'object' || Array.isArray(d)) return json(res, 400, { errore: 'il corpo è l’oggetto dei PX della partita' });
    await mkdir(px, { recursive: true });
    let esito = null;
    await inCoda(dove, async () => {
      // A.197 (30/10/2026): il premio di fine Atto non si duplica — blocco, anche da un'altra partita. Un doppione già
      // presente nell'archivio resta finché non lo si corregge con la rettifica; non ne entrano di nuovi.
      let vecchio = null;
      try { vecchio = JSON.parse(await readFile(dove, 'utf8')); } catch { /* archivio nuovo */ }
      const doppi = nuoviPremiDoppi(d.partite ?? [], vecchio?.partite ?? []);
      if (doppi.length) { esito = doppi; return; }
      // 25/10/2026: prima di sovrascrivere, una copia di quello che c'è (al massimo una al minuto, le ultime 60):
      // l'archivio dei PX è scritto a mano dal Direttore e un salvataggio sbagliato non deve poterlo perdere
      try { await copiaStoricaPx(px, dove); } catch (e) { console.warn(`Copia storica dei PX non riuscita: ${e.message}`); }
      await scriviJson(dove, d);
    });
    if (esito) {
      const pg = (id) => (d.giocatori ?? []).find((g) => g?.id === id)?.pg || id;
      const nomi = esito.map((x) => `${pg(x.id)} (Atto ${x.atto}: ${x.partite.map((p) => p.titolo || p.id).join(' e ')})`).join('; ');
      return json(res, 409, { errore: `Il premio di fine Atto è già stato dato a ${nomi}: non si dà due volte. Per correggere un'assegnazione sbagliata serve la rettifica, con il motivo.`, doppi: esito });
    }
    return json(res, 200, d);
  }
  return json(res, 405, { errore: 'metodo non ammesso' });
}

/**
 * Musica di fondo della mappa (richiesta di Marcello del 07/10/2026): i file audio che il master mette nella cartella
 * reale musica/ (fuori da git, come mappe/), con i formati di data/mappa.json → audio.musica.formati. Solo lettura:
 * l'elenco e il file, anche a pezzi (intestazione Range), così il browser lo ripete e lo scorre senza riscaricarlo.
 */
async function apiMusica(req, res, percorso, musica, radice) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { errore: 'metodo non ammesso' });
  const { dati } = await datiDelServer(radice);
  const formati = dati.mappa.audio.musica.formati;
  const valido = (f) => /^[^/\\]+$/.test(f) && !f.startsWith('.') && formati.includes(extname(f).slice(1).toLowerCase());
  if (percorso === '/api/musica') {
    await mkdir(musica, { recursive: true });
    const lista = [];
    for (const file of (await readdir(musica)).filter(valido)) {
      const st = await stat(join(musica, file));
      if (st.isFile()) lista.push({ file, dimensione: st.size });
    }
    return json(res, 200, lista.sort((a, b) => a.file.localeCompare(b.file, 'it')));
  }
  let file;
  try { file = decodeURIComponent(percorso.slice('/api/musica/'.length)); } catch { return json(res, 400, { errore: 'nome di file non valido' }); }
  if (!valido(file)) return json(res, 400, { errore: `file di musica non valido (formati: ${formati.join(', ')})` });
  const dove = join(musica, file);
  let st;
  try { st = await stat(dove); } catch { return json(res, 404, { errore: 'file di musica non trovato' }); }
  const tipo = TIPI[extname(file).toLowerCase()] ?? 'application/octet-stream';
  const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '');
  if (r && (r[1] !== '' || r[2] !== '')) {
    const inizio = r[1] === '' ? Math.max(0, st.size - Number(r[2])) : Number(r[1]);
    const fine = r[1] === '' || r[2] === '' ? st.size - 1 : Math.min(Number(r[2]), st.size - 1);
    if (inizio > fine || inizio >= st.size) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); return res.end(); }
    res.writeHead(206, { 'Content-Type': tipo, 'Content-Length': fine - inizio + 1, 'Content-Range': `bytes ${inizio}-${fine}/${st.size}`, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' });
    if (req.method === 'HEAD') return res.end();
    return createReadStream(dove, { start: inizio, end: fine }).pipe(res);
  }
  res.writeHead(200, { 'Content-Type': tipo, 'Content-Length': st.size, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' });
  if (req.method === 'HEAD') return res.end();
  return createReadStream(dove).pipe(res);
}

/** Nome leggibile per il file di una mappa: minuscole senza accenti, cifre e trattini. */
const nomeMappa = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'mappa';

/**
 * Immagini delle mappe (§4 della specifica): si accettano solo JPG, PNG e WEBP veri (intestazione letta da
 * src/mappa/immagine.js), entro data/mappa.json → immagini.massimo_mb. Il nome contiene l'impronta del contenuto:
 * lo stesso file caricato due volte non si duplica e il browser lo tiene in cache. Non si cancella nulla.
 */
async function apiMappe(req, res, percorso, mappe, radice) {
  if (percorso === '/api/mappe' && req.method === 'GET') {
    await mkdir(mappe, { recursive: true });
    const lista = [];
    for (const file of (await readdir(mappe)).filter((x) => FILE_MAPPA.test(x))) {
      const st = await stat(join(mappe, file));
      lista.push({ file, dimensione: st.size, mtime: st.mtimeMs });
    }
    return json(res, 200, lista.sort((a, b) => b.mtime - a.mtime));
  }
  if (percorso === '/api/mappe' && req.method === 'POST') {
    const { dati } = await datiDelServer(radice);
    const I = dati.mappa.immagini;
    let corpo;
    try { corpo = await leggiCorpo(req, I.massimo_mb * 1024 * 1024); } catch (e) {
      return json(res, e.codice ?? 400, { errore: e.codice === 413 ? `immagine troppo grande: al massimo ${I.massimo_mb} MB` : e.message });
    }
    const d = dimensioniImmagine(new Uint8Array(corpo.buffer, corpo.byteOffset, corpo.length));
    if (!d || !I.tipi[d.tipo]) return json(res, 415, { errore: 'immagine non riconosciuta: solo JPG, PNG o WEBP' });
    const parametri = new URL(req.url, 'http://x').searchParams;
    const ridotta = parametri.get('ridotta') === '1';
    if (ridotta && Math.max(d.larghezza, d.altezza) > I.ridotta.lato_massimo_px) {
      return json(res, 400, { errore: `copia ridotta: lato massimo ${I.ridotta.lato_massimo_px} pixel, questa ne ha ${Math.max(d.larghezza, d.altezza)}` });
    }
    const impronta = createHash('sha256').update(corpo).digest('hex').slice(0, 12);
    const file = `${nomeMappa(parametri.get('nome'))}-${impronta}${ridotta ? '-ridotta' : ''}.${I.tipi[d.tipo].estensione}`;
    await mkdir(mappe, { recursive: true });
    const dove = join(mappe, file);
    await inCoda(dove, async () => { try { await stat(dove); } catch { await scriviAtomico(dove, corpo); } });
    return json(res, 200, { file, tipo: d.tipo, larghezza: d.larghezza, altezza: d.altezza, dimensione: corpo.length });
  }
  const m = /^\/api\/mappe\/([^/]+)$/.exec(percorso);
  if (!m || !FILE_MAPPA.test(m[1])) return json(res, 400, { errore: 'nome di immagine non valido' });
  if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { errore: 'metodo non ammesso' });
  let st;
  try { st = await stat(join(mappe, m[1])); } catch { return json(res, 404, { errore: 'immagine non trovata' }); }
  res.writeHead(200, { 'Content-Type': TIPI[extname(m[1])], 'Content-Length': st.size, 'Cache-Control': 'public, max-age=31536000, immutable' });
  if (req.method === 'HEAD') return res.end();
  return res.end(await readFile(join(mappe, m[1])));
}

/**
 * «Carica esempi» (Tavolo del Master): i personaggi d'esempio del repo (esempi/) nella cartella dei
 * personaggi e i nemici d'esempio (esempi/nemici/ ed esempi/nemici/umani/) nel bestiario. Non sovrascrive mai: un file con lo
 * stesso nome già presente si salta e si segnala (COPYFILE_EXCL, anche fra due richieste contemporanee).
 */
async function caricaEsempi(radice, cartella, nemici) {
  const copiati = [];
  const saltati = [];
  const copia = async (da, a, filtro) => {
    let nomi = [];
    try { nomi = (await readdir(da)).filter(filtro); } catch { return; }
    await mkdir(a, { recursive: true });
    for (const f of nomi.sort()) {
      try { await copyFile(join(da, f), join(a, f), constants.COPYFILE_EXCL); copiati.push(f); } catch (e) {
        if (e.code === 'EEXIST') saltati.push(f); else throw e;
      }
    }
  };
  await copia(join(radice, 'esempi'), cartella, (f) => NOME_FILE.test(f));
  await copia(join(radice, 'esempi', NEMICI), nemici, (f) => f.endsWith('.json') && ID_NEMICO.test(f.slice(0, -5)));
  // bestiario umano proposto (tools/genera_nemici_umani.mjs): nella stessa cartella nemici/ del server
  await copia(join(radice, 'esempi', NEMICI, 'umani'), nemici, (f) => f.endsWith('.json') && ID_NEMICO.test(f.slice(0, -5)));
  // creature del Manuale dei Mostri (tools/estrai_mostri.mjs): nella stessa cartella nemici/ del server
  await copia(join(radice, 'esempi', NEMICI, 'mostri'), nemici, (f) => f.endsWith('.json') && ID_NEMICO.test(f.slice(0, -5)));
  return { copiati, saltati };
}

async function api(req, res, percorso, cartella, tavolo, scontri, nemici, radice, soloLocale, veicoli, migraIn = null, scene = join(RADICE, SCENE), mappe = join(RADICE, MAPPE), canale = null, musica = join(RADICE, MUSICA), avvisi = null, galleria = join(RADICE, GALLERIA), px = join(RADICE, PX)) {
  const cartelle = { cartella, tavolo, scontri, veicoli, scene, radice, canale, avvisi };
  // diretta (07/10): dopo una scrittura riuscita di scena o scontro la vista giocatori si rilegge subito
  const segnala = (r) => { if (req.method !== 'GET' && res.statusCode < 300) canale?.cambiata(); return r; };
  // A.122: le richieste del tablet dell'Aiuto-master (intestazione del ruolo) possono solo leggere e muovere il PG di turno
  if (req.headers[INTESTAZIONE_AIUTO]) {
    const no = rifiutoAiuto(req.method, percorso);
    if (no) return json(res, no.stato, { errore: no.errore });
  }
  if (percorso === '/api/scene' || percorso.startsWith('/api/scene/')) return segnala(await apiScene(req, res, percorso, scene, mappe, radice, cartelle));
  if (percorso === '/api/movimento-round') return apiMovimentoRound(req, res, scene, scontri);
  if (percorso === '/api/vista-giocatori' || percorso.startsWith('/api/vista-giocatori/')) return apiVistaGiocatori(req, res, percorso, cartelle);
  if (percorso.startsWith('/api/ritratti/')) return apiRitratto(req, res, percorso, cartelle);
  if (percorso === '/api/tablet' || percorso.startsWith('/api/tablet/')) return apiTablet(req, res, percorso, cartelle);
  if (percorso === '/api/mappe' || percorso.startsWith('/api/mappe/')) return apiMappe(req, res, percorso, mappe, radice);
  if (percorso === '/api/musica' || percorso.startsWith('/api/musica/')) return apiMusica(req, res, percorso, musica, radice);
  if (percorso === '/api/galleria' || percorso.startsWith('/api/galleria/')) return apiGalleria(req, res, percorso, galleria, radice, canale);
  if (percorso === '/api/px') return apiPx(req, res, px, req.mutantMaster);
  if (percorso === '/api/veicoli' || percorso.startsWith('/api/veicoli/')) return apiVeicoli(req, res, percorso, veicoli, { cartella, scene });
  if (percorso === '/api/rete') {
    const porta = req.socket.localPort;
    return json(res, 200, { porta, soloLocale, ...(soloLocale ? { indirizzi: [], altri: [], tuttiPerDubbio: false } : indirizziRete(networkInterfaces(), porta)) });
  }
  if (percorso === '/api/esempi') return req.method === 'POST' ? json(res, 200, await caricaEsempi(radice, cartella, nemici)) : json(res, 405, { errore: 'metodo non ammesso' });
  if (percorso === '/api/nemici' || percorso.startsWith('/api/nemici/')) return apiNemici(req, res, percorso, nemici, radice);
  if (percorso === '/api/scontri' || percorso.startsWith('/api/scontri/')) {
    return segnala(await apiScontri(req, res, percorso, scontri, (prima, dopo) => {
      if (canale) canale.ruoloAiuto = ruoloDopoScontro(canale.ruoloAiuto, dopo);
      // 12/10 (punto 5): passato il turno (o il Round, o chiuso lo scontro) le linee di tiro dei tablet spariscono
      if (canale && prima && dopo && (prima.turno !== dopo.turno || prima.round !== dopo.round || prima.stato !== dopo.stato)) canale.pulisciLinee();
      avvisoTurnoTablet(prima, dopo, cartelle).catch(() => {});
    }));
  }
  // lotto 175, A.233: «Nuova scena» e «Nuovo capitolo» del Direttore. Il comando cambia soltanto due numeri: gli usi per
  // scena o per capitolo dei PG tornano disponibili perché si ricordano il numero di quando sono stati consumati
  // (src/usi-talenti.js). Nessun file dei personaggi si tocca: PM, munizioni e riserve restano come sono.
  if (percorso === '/api/momento') {
    const dove = join(tavolo, 'momento.json');
    const leggiM = async () => { try { return normalizzaMomento(JSON.parse(await readFile(dove, 'utf8'))); } catch { return normalizzaMomento(null); } };
    if (req.method === 'GET') return json(res, 200, momentoPubblico(await leggiM()));
    if (req.method === 'POST') {
      if (!req.mutantMaster) return json(res, 403, { errore: 'scena e capitolo li comincia il Direttore, dal PC del server (A.233)' });
      let corpo;
      try { corpo = JSON.parse((await leggiCorpo(req)).toString('utf8')); } catch (e) { return json(res, 400, { errore: e.message }); }
      await mkdir(tavolo, { recursive: true });
      let esito = null;
      await inCoda(dove, async () => {
        const m = await leggiM();
        const nuovo = corpo?.azione === 'annulla' ? annullaMomento(m) : avanzaMomento(m, corpo?.azione, new Date().toISOString());
        if (!nuovo) return;
        await scriviJson(dove, nuovo);
        esito = nuovo;
      });
      if (!esito) return json(res, 400, { errore: corpo?.azione === 'annulla' ? 'niente da annullare' : 'azione: scena, capitolo o annulla' });
      return json(res, 200, momentoPubblico(esito));
    }
    return json(res, 405, { errore: 'metodo non ammesso' });
  }
  // lotto 215: l'avanzamento dell'adeguamento delle Abilità comunicato dal tablet (solo in memoria: non scrive nessun file, src/avanzamento-tablet.js)
  if (percorso === '/api/adeguamento/avanzamento') {
    if (req.method === 'GET') return json(res, 200, { avanzamenti: Object.fromEntries(avanzamentiTablet) });
    if (req.method === 'POST') {
      let c;
      try { c = JSON.parse((await leggiCorpo(req, 4096)).toString('utf8')); } catch { return json(res, 400, { errore: 'corpo non valido' }); }
      const av = normalizzaAvanzamento(c);
      if (!av) return json(res, 400, { errore: 'avanzamento non valido' });
      avanzamentiTablet.set(av.chiave, av);
      while (avanzamentiTablet.size > 60) avanzamentiTablet.delete(avanzamentiTablet.keys().next().value);
      return json(res, 200, { ok: true });
    }
    if (req.method === 'DELETE') {
      const chiave = new URL(req.url, 'http://x').searchParams.get('chiave');
      if (chiave) avanzamentiTablet.delete(chiave);
      return json(res, 200, { ok: true });
    }
    return json(res, 405, { errore: 'metodo non ammesso' });
  }
  if (percorso === '/api/tavolo') {
    const dove = join(tavolo, 'sessione.json');
    if (req.method === 'GET') {
      let v;
      try { v = selezione(JSON.parse(await readFile(dove, 'utf8'))); } catch { return json(res, 200, { versione: 1, personaggi: [] }); }
      // A.91: i veicoli dei PG al tavolo nel registro, così la plancia li vede senza che nessuno apra la scheda
      if (v.personaggi.length) await migraVeicoliCartella({ cartella, veicoli: migraIn, radice, chiavi: v.personaggi }).catch(() => null);
      return json(res, 200, v);
    }
    if (req.method === 'PUT') {
      let v;
      try { v = selezione(JSON.parse((await leggiCorpo(req)).toString('utf8'))); } catch (e) { return json(res, 400, { errore: e.message }); }
      await mkdir(tavolo, { recursive: true });
      await inCoda(dove, () => scriviJson(dove, v));
      if (v.personaggi.length) await migraVeicoliCartella({ cartella, veicoli: migraIn, radice, chiavi: v.personaggi }).catch(() => null);
      return json(res, 200, v);
    }
    return json(res, 405, { errore: 'metodo non ammesso' });
  }
  // lotto 249: il diario del Direttore — UN POSTO SOLO dove legge che cosa è successo di irregolare (src/avvisi-direttore.js).
  // Scrive chiunque (il tablet di un giocatore e il PC del Direttore), legge chiunque, ma **segna letto solo il
  // Direttore**: è la sua coda, non un contatore da azzerare per far proseguire il gioco. Il file sta in
  // tavolo/avvisi.json, quindi sopravvive al riavvio del server e lo porta con sé «Salva sessione».
  if (percorso === '/api/avvisi' || percorso === '/api/avvisi/letti') {
    const dove = join(tavolo, 'avvisi.json');
    const leggiD = async () => { try { return normalizzaDiario(JSON.parse(await readFile(dove, 'utf8'))); } catch { return nuovoDiario(); } };
    if (percorso === '/api/avvisi' && req.method === 'GET') return json(res, 200, vistaAvvisi(await leggiD()));
    if (percorso === '/api/avvisi' && req.method === 'POST') {
      let c;
      try { c = JSON.parse((await leggiCorpo(req, 8192)).toString('utf8')); } catch { return json(res, 400, { errore: 'corpo non valido' }); }
      const voce = nuovaVoceAvviso({ ...c, da: c?.da ?? (req.mutantMaster ? 'dal PC del Direttore' : 'dal tablet') });
      if (!voce) return json(res, 400, { errore: 'serve «cosa»: una riga che non dice niente è peggio di nessuna riga' });
      await mkdir(tavolo, { recursive: true });
      let esito = null;
      await inCoda(dove, async () => { esito = aggiungiAvviso(await leggiD(), voce); await scriviJson(dove, esito); });
      return json(res, 200, { ok: true, voce, ...vistaAvvisi(esito) });
    }
    if (percorso === '/api/avvisi/letti' && req.method === 'POST') {
      if (!req.mutantMaster) return json(res, 403, { errore: 'le voci le segna lette il Direttore, dal PC del server' });
      let c;
      try { c = JSON.parse((await leggiCorpo(req, 65536)).toString('utf8')); } catch { return json(res, 400, { errore: 'corpo non valido' }); }
      await mkdir(tavolo, { recursive: true });
      let esito = null;
      await inCoda(dove, async () => { esito = segnaLettiAvvisi(await leggiD(), c?.ids ?? 'tutte'); await scriviJson(dove, esito); });
      return json(res, 200, vistaAvvisi(esito));
    }
    return json(res, 405, { errore: 'metodo non ammesso' });
  }
  if (percorso === '/api/personaggi' && req.method === 'GET') return json(res, 200, await elencoPersonaggi(cartella));
  if (percorso === '/api/dispositivo' || percorso.startsWith('/api/dispositivi')) return await apiDispositivo(req, res, percorso, tavolo, cartella);
  if (percorso === '/api/rientro') return await apiRientro(req, res, cartella, tavolo);
  const mg = /^\/api\/personaggi\/([^/]+)\/giornale$/.exec(percorso);
  if (mg) return await apiGiornale(req, res, decodeURIComponent(mg[1]), cartella, tavolo);
  const m = /^\/api\/personaggi\/([^/]+)$/.exec(percorso);
  if (!m) return json(res, 404, { errore: 'API sconosciuta' });
  const file = decodeURIComponent(m[1]);
  if (!NOME_FILE.test(file)) return json(res, 400, { errore: 'nome di file non ammesso: serve «Nome_livN_AAAA-MM-GG.json»' });
  const dove = join(cartella, file);
  if (req.method === 'GET') {
    // A.91: la scheda che si apre dalla cartella (o la plancia) legge il file già con i riferimenti al registro
    await migraVeicoliCartella({ cartella, veicoli: migraIn, radice, chiavi: [chiaveDaFile(file)] }).catch(() => null);
    try {
      const testo = await readFile(dove);
      const s = await stat(dove);
      // la data del file è la revisione per chi riscrive (Tavolo del Master, pezzo 4)
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache', 'X-Mutant-Mtime': String(s.mtimeMs) });
      return res.end(testo);
    } catch {
      return json(res, 404, { errore: 'file non trovato' });
    }
  }
  if (req.method === 'PUT') {
    let corpo;
    try { corpo = await leggiCorpo(req); } catch (e) { return json(res, e.codice ?? 400, { errore: e.message }); }
    // si scrive solo un personaggio esportato dall'app (src/character.js → serializza)
    let o;
    try {
      o = JSON.parse(corpo.toString('utf8'));
      if (o?.formato !== 'mutant-personaggio') throw new Error('non è un personaggio di Mutant');
    } catch (e) {
      return json(res, 400, { errore: `contenuto non valido: ${e.message}` });
    }
    // mai sopra un altro personaggio (bug del 04/10/2026): identificativo diverso, o un file scritto diversamente
    const altro = await altroPersonaggio(cartella, file, typeof o.pg === 'string' ? o.pg : null);
    if (altro) return json(res, 409, { errore: altro, altroPersonaggio: true });
    // «il tablet è una vista» (21/10/2026): chi dichiara X-Mutant-Da: giocatore e porta un identificativo di
    // dispositivo scrive solo il personaggio che ha scelto. Senza l'una o l'altra intestazione (client di
    // prima, strumenti, test) il controllo non si applica: migrazione silenziosa, come le altre di questo
    // progetto. Il PC del Direttore (req.mutantMaster) non ci passa MAI, qualunque intestazione porti: è
    // sempre autorizzato, come oggi (Modifica master, PX della partita, «Colpito» dalla plancia).
    const chiDichiarato = req.headers['x-mutant-da'];
    const idDispositivo = req.headers['x-mutant-dispositivo'];
    if (!req.mutantMaster && chiDichiarato === 'giocatore' && typeof idDispositivo === 'string' && ID_DISPOSITIVO.test(idDispositivo)) {
      const pgId = idPersonaggio(o, chiaveDaFile(file));
      let db; try { db = await leggiJson(join(tavolo, FILE_DISPOSITIVI)); } catch { db = { versione: 1, dispositivi: {} }; }
      const associazione = associazioneDi(db, idDispositivo);
      if (!associazione?.pgId) return json(res, 403, { errore: 'Questo tablet non ha ancora scelto un personaggio: sceglilo prima di scrivere.', nonAutorizzato: true });
      if (!pgId || !puoScrivere(db, idDispositivo, pgId)) {
        return json(res, 403, { errore: `Questo tablet può scrivere solo «${associazione.pgNome ?? 'il personaggio scelto'}», non questo.`, nonAutorizzato: true });
      }
    }
    // revisione (Tavolo del Master, pezzo 4): la plancia scrive solo se il file è quello che ha letto
    // «Aggiungi PG al tavolo»: un file nuovo non sovrascrive mai quello che c'è già
    // in coda sul file: controllo della data (revisione) e scrittura senza sovrapposizioni
    return inCoda(dove, async () => {
      if (req.headers['x-mutant-nuovo'] === '1' && await stat(dove).then(() => true, () => false)) {
        return json(res, 409, { errore: 'esiste già un file con questo nome: non sovrascritto', esiste: true });
      }
      const attesa = req.headers['x-mutant-mtime'];
      if (attesa !== undefined) {
        const attuale = await stat(dove).then((s) => String(s.mtimeMs), () => null);
        if (attuale !== attesa) return json(res, 409, { errore: 'il personaggio è stato cambiato altrove: rileggi', mtime: attuale });
      }
      // Talenti v1.0 (lotto 2, 25/10/2026): un tablet non torna ai Talenti di prima dopo la migrazione, non cambia le
      // scelte chiuse dal Direttore e non sceglie un'opzione non ammessa (src/talenti-tablet.js)
      if (!req.mutantMaster) {
        // il file attuale del personaggio, anche se il tablet scrive in un file con un nome nuovo (la data di oggi):
        // altrimenti un tablet con la copia di prima aggirerebbe il controllo scrivendo un file nuovo
        const disco = await fileAttualeDelPg(cartella, file, typeof o.pg === 'string' ? o.pg : null);
        const { dati } = await datiDelServer(radice);
        const t = controllaTalentiDaTablet(o, disco, dati);
        if (!t.ok) return json(res, t.stato, { errore: t.errore, talenti: true });
        // A.187 (28/10/2026): un livello in più si registra solo se i PX assegnati dal Direttore lo permettono (o se il
        // Direttore l'ha concesso); il blocco sta qui, non solo nel pulsante della scheda
        const atto = await attoCorrente(px, dati.px_partita);
        const l = controllaLivelloDaTablet(o, disco, { atto, p: dati.px_partita });
        if (!l.ok) return json(res, l.stato, { errore: l.errore, livelloPx: true });
        // lotto 165 (02/11/2026): i Punti Abilità già spesi in un livello li sposta solo il Direttore (src/sposta-punti.js)
        // lotto 215: la «Conferma» dell'adeguamento delle Abilità è l'unica scrittura di un tablet che cambia puntiDirettore e il registro del master;
        // passa solo se è esattamente la conferma legittima di un adeguamento aperto (src/adeguamento-abilita.js → confermaAdeguamentoLegittima)
        const pa = confermaAdeguamentoLegittima(o, disco, dati) ? { ok: true } : controllaPuntiDaTablet(o, disco, dati);
        if (!pa.ok) return json(res, pa.stato, { errore: pa.errore, puntiAbilita: true });
        // lotto 228 (A.297): il primo tiro dei PV e dei PM di un avanzamento non si cambia da un tablet: lo corregge solo il Direttore
        const ti = controllaTiriDaTablet(o, disco);
        if (!ti.ok) return json(res, ti.stato, { errore: ti.errore, tiriLivello: true });
      }
      await mkdir(cartella, { recursive: true });
      // «Modifica master» (12/10): un salvataggio che non arriva dal PC del master (il tablet di un giocatore) non cambia
      // né cancella le correzioni e i bonus del master: nel file restano quelli che ci sono già
      let masterRipristinato = false;
      if (!req.mutantMaster) {
        // A.251: le conversioni dell'alimentazione della CyberArma le decide il Direttore, e per riconoscerle
        // servono i dati del catalogo (src/cyberarma.js → alimentazioneDaTablet)
        const { dati: datiProtezione } = await datiDelServer(radice);
        const discoP = await fileAttualeDelPg(cartella, file, typeof o.pg === 'string' ? o.pg : null);
        // lotto 215: nella conferma legittima la riga della nota passa a «confermato»: non è una modifica del tablet da annullare
        const p = proteggiBlocchiMaster(o, confermaAdeguamentoLegittima(o, discoP, datiProtezione) ? { ...discoP, correzioni_master: o.correzioni_master } : discoP, datiProtezione);
        if (p.ripristinato) { masterRipristinato = true; corpo = Buffer.from(JSON.stringify(p.file, null, 2), 'utf8'); }
      }
      // «un originale solo» (20/10): il file che si sta per sovrascrivere va nello storico, e quello nuovo porta la sua
      // versione, quando e da chi (src/storico-personaggi.js). Se qualcosa qui non riesce, la scrittura del personaggio
      // si fa lo stesso: lo storico non deve mai impedire di salvare.
      const prima = await leggiJson(dove).catch(() => null);
      try { await archivia(cartella, file, prima); } catch (e) { console.warn(`Copia storica non riuscita (${file}): ${e.message}`); }
      const chi = req.headers['x-mutant-da'] ?? (req.mutantMaster ? 'master' : 'giocatore');
      corpo = Buffer.from(`${JSON.stringify(conMetadati(JSON.parse(corpo.toString('utf8')), prima, { chi }), null, 2)}\n`, 'utf8');
      // scrittura atomica: un file temporaneo e poi la rinomina, così una lettura non vede mai mezzo file
      await scriviAtomico(dove, corpo);
      const s = await stat(dove);
      // il PG ha preso il nome: i suoi file provvisori «personaggio_…» (versioni precedenti) diventano questo, non restano accanto
      const rinominati = [];
      if (typeof o.pg === 'string' && !fileProvvisorio(file)) {
        for (const x of (await readdir(cartella)).filter((n) => n !== file && NOME_FILE.test(n) && fileProvvisorio(n))) {
          if ((await personaggioDelFile(join(cartella, x))).pg !== o.pg) continue;
          try { await unlink(join(cartella, x)); cacheFile.delete(join(cartella, x)); rinominati.push(x); } catch { /* resta: niente di grave */ }
        }
      }
      return json(res, 200, { file, mtime: s.mtimeMs, ...(rinominati.length ? { rinominati } : {}), ...(masterRipristinato ? { masterRipristinato: true } : {}) });
    });
  }
  return json(res, 405, { errore: 'metodo non ammesso' });
}

async function statico(req, res, percorso, radice, versioneAvvio = null) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { errore: 'metodo non ammesso' });
  let rel = percorso === '/' ? '/index.html' : percorso;
  // niente uscite dalla cartella del progetto, niente file nascosti né la cartella dei personaggi (passa dall'API)
  const pieno = normalize(join(radice, rel));
  if (!pieno.startsWith(radice) || rel.split('/').some((p) => p.startsWith('.')) || rel.startsWith(`/${CARTELLA}/`) || rel.startsWith(`/${TAVOLO}/`) || rel.startsWith(`/${SCONTRI}/`) || rel.startsWith(`/${NEMICI}/`) || rel.startsWith(`/${VEICOLI}/`) || rel.startsWith(`/${SCENE}/`) || rel.startsWith(`/${MAPPE}/`) || rel.startsWith(`/${MUSICA}/`)) {
    res.writeHead(404); return res.end('Non trovato');
  }
  try {
    let s = await stat(pieno);
    let file = pieno;
    if (s.isDirectory()) { file = join(pieno, 'index.html'); s = await stat(file); rel = `${rel.replace(/\/$/, '')}/index.html`; }
    const est = extname(file).toLowerCase();
    // X-Mutant-Server: l'app capisce che c'è questo server con una HEAD su versione.json, che esiste anche con
    // un server statico qualunque: senza server nessuna richiesta fallita e nessun errore in console
    const intestazioni = { 'Content-Type': TIPI[est] ?? 'application/octet-stream', 'Content-Length': s.size, 'X-Mutant-Server': '1' };
    if (NO_CACHE.has(est)) intestazioni['Cache-Control'] = 'no-cache';
    // la versione dell'app con cui questo server è stato acceso: se versione.json sul disco è cambiato (aggiornamento
    // senza riavvio), l'app lo vede e chiede di riavviare avvia-server.bat (src/versione.js → serverDaRiavviare)
    if (rel === '/versione.json' && versioneAvvio) intestazioni['X-Mutant-Versione-Server'] = versioneAvvio;
    res.writeHead(200, intestazioni);
    if (req.method === 'HEAD') return res.end();
    return res.end(await readFile(file));
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Non trovato');
  }
}

/**
 * Crea il server. `radice`: cartella dell'app; `cartella`: dove stanno i personaggi (per i test, una
 * cartella temporanea).
 */
/**
 * La richiesta viene da questo PC? (08/10: «Spegni Mutant» solo dal PC del master; 13/10: anche «Modifica master» e i
 * bonus di circostanza). È questo PC se l'indirizzo di chi chiede è di loopback (localhost, 127.x, ::1) oppure uno
 * degli indirizzi delle schede di rete di questo computer: così il master che apre Mutant con l'indirizzo di rete del
 * suo PC (http://192.168.x.x:3000) è riconosciuto come gli altri. I tablet e gli altri dispositivi no.
 * 13/10: l'indirizzo si confronta senza il prefisso ::ffff: (IPv4 dentro IPv6), senza la zona degli IPv6 locali
 * (fe80::1%Ethernet) e senza maiuscole, perché Windows e Node le scrivono in modi diversi.
 */
const normalizzaIndirizzo = (x) => String(x ?? '').trim().replace(/^\[|\]$/g, '').replace(/^::ffff:/i, '').replace(/%.*$/, '')
  .toLowerCase();

export function daQuestoPc(indirizzo, interfacce = networkInterfaces()) {
  const a = normalizzaIndirizzo(indirizzo);
  if (!a) return false;
  if (a === '::1' || a === '0:0:0:0:0:0:0:1' || a.startsWith('127.')) return true;
  return Object.values(interfacce).flat().some((i) => i && normalizzaIndirizzo(i.address) === a);
}

/** Salvataggi del server (08/10): GET /api/salvataggi, POST /api/salva-sessione, POST /api/spegni. */
async function apiSalvataggi(req, res, percorso, salvataggi) {
  if (!salvataggi) return json(res, 404, { errore: 'salvataggi non attivi su questo server' });
  const locale = daQuestoPc(req.socket.remoteAddress);
  if (percorso === '/api/salvataggi') {
    if (req.method !== 'GET') return json(res, 405, { errore: 'metodo non ammesso' });
    return json(res, 200, { attivo: true, locale, autosave: salvataggi.autosave?.() ?? null, ultimo: salvataggi.ultimo?.() ?? null, istantanea: salvataggi.ultimaIstantanea?.() ?? null, cartellaIstantanee: locale ? salvataggi.cartellaIstantanee?.() ?? null : null });
  }
  if (req.method !== 'POST') return json(res, 405, { errore: 'metodo non ammesso' });
  if (percorso === '/api/salva-sessione') return json(res, 200, await salvataggi.salva('Salva sessione'));
  // lotto 196: l'istantanea dello stato per Marcello. Solo dal PC del server — i dati del gruppo non li manda un
  // tablet — e senza salvataggio completo: è una copia dei personaggi, non un backup della sessione.
  if (percorso === '/api/istantanea') {
    if (!locale) return json(res, 403, { errore: '«Manda lo stato» funziona solo dal PC dove gira il server.' });
    let origine = 'Manda lo stato';
    try {
      const corpo = JSON.parse((await leggiCorpo(req, 8 * 1024)).toString('utf8') || '{}');
      if (typeof corpo?.origine === 'string' && corpo.origine.length <= 60) origine = corpo.origine;
    } catch { /* senza corpo: «Manda lo stato» */ }
    return json(res, 200, await salvataggi.istantanea(origine));
  }
  // «Spegni Mutant»: solo dal PC del server (un tablet non spegne il tavolo)
  if (!locale) return json(res, 403, { errore: '«Spegni Mutant» funziona solo dal PC dove gira il server.' });
  const esito = await salvataggi.salva('Spegni Mutant', { seCambiato: true });
  // lotto 196: fine sessione = istantanea. Qui c'è tempo (la risposta non è ancora partita), a differenza della
  // chiusura brusca della finestra.
  const istantanea = await salvataggi.istantanea?.('Spegni Mutant');
  res.on('finish', () => salvataggi.spegni?.(esito));
  return json(res, 200, { ...esito, spento: true, istantanea: istantanea ?? null });
}

export function creaServer({ radice = RADICE, cartella = join(RADICE, CARTELLA), tavolo = join(RADICE, TAVOLO), scontri = join(RADICE, SCONTRI), nemici = join(RADICE, NEMICI), veicoli: veicoliDati = null, scene = join(RADICE, SCENE), mappe = join(RADICE, MAPPE), musica = join(RADICE, MUSICA), galleria = join(RADICE, GALLERIA), px = join(RADICE, PX), soloLocale = false, avvisi = null, salvataggi = null, backupMaster = null, avvio = null, eMaster = (req) => daQuestoPc(req.socket.remoteAddress) } = {}) {
  // copie della «Modifica master»: accanto alla cartella dei personaggi (con cartelle di prova non si tocca il progetto)
  backupMaster ??= normalize(cartella) === normalize(join(RADICE, CARTELLA)) ? join(RADICE, BACKUP_MASTER) : join(dirname(cartella), BACKUP_MASTER);
  const veicoli = veicoliDati ?? join(RADICE, VEICOLI);
  // versione dell'app all'accensione (versione.json): il codice del server resta questo finché non lo si riavvia
  let versioneAvvio = null;
  try { versioneAvvio = JSON.parse(readFileSync(join(radice, 'versione.json'), 'utf8')).versione ?? null; } catch { /* senza versione.json: nessun controllo */ }
  // A.91: la migrazione dei veicoli scrive nel registro solo se la sua cartella è indicata o con le cartelle del
  // progetto (un server di prova su un'altra cartella dei PG non tocca veicoli/ del progetto)
  const migraIn = veicoliDati ?? (normalize(cartella) === normalize(join(RADICE, CARTELLA)) ? veicoli : null);
  // all'avvio, i veicoli ancora nei file dei PG passano nel registro (una sola volta per veicolo)
  const migrazione = migraVeicoliCartella({ cartella, veicoli: migraIn, radice }).catch((e) => ({ errore: e.message }));
  const base = normalize(radice.endsWith(sep) ? radice : radice + sep);
  // chi è questo server (per un nuovo avvio che trova la porta occupata, src/porta-occupata.js)
  const identita = { versione: versioneAvvio, avviato: new Date().toISOString(), pid: process.pid };
  const canale = creaCanaleDiretta({ tavolo, scontri, scene, radice });
  const server = createServer(async (req, res) => {
    try {
      const percorso = decodeURI(new URL(req.url, 'http://x').pathname);
      // contesto master: la richiesta arriva dal PC dove gira il server (lo stesso controllo di «Spegni Mutant»)
      req.mutantMaster = eMaster(req);
      if (percorso === '/api/ping') {
        // 20/10: l'app deve dire su quale installazione sta girando (src/copia-di-lavoro.js). Il marcatore si legge a
        // ogni ping: metterlo o toglierlo ha effetto ricaricando la pagina, senza riavviare il server.
        const c = leggiMarcatore(radice, cartella);
        // A.187: l'Atto corrente (il limite di livello dei PX) lo conosce anche la scheda del giocatore, che non legge i PX
        let atto = null;
        try { atto = await attoCorrente(px, (await datiDelServer(base)).dati.px_partita); } catch { /* i dati non si leggono: la scheda usa l'Atto di partenza */ }
        return json(res, 200, { ok: true, app: 'mutant', cartella: CARTELLA, ...identita, master: req.mutantMaster, ...(atto ? { atto } : {}), ...(c.copiaDiLavoro ? { copiaDiLavoro: true, notaCopia: c.nota, ...(c.nomePc ? { nomePc: c.nomePc } : {}), ...(c.copiaDiProva ? { copiaDiProva: c.copiaDiProva } : {}) } : {}) });
      }
      // Cartella dei personaggi vuota all'avvio (12/10/2026): il Tavolo lo dice al master, con il percorso in uso
      if (percorso === '/api/avvio') return json(res, 200, avvio ? avvio() : { vuota: false, percorso: cartella, salvataggi: [], testo: '' });
      if (percorso === '/api/backup-master' || percorso.startsWith('/api/backup-master/')) return await apiBackupMaster(req, res, percorso, backupMaster, req.mutantMaster);
      // A.122: il tablet dell'Aiuto-master non salva, non spegne e non scrive nulla fuori dal movimento del PG di turno
      if (req.headers[INTESTAZIONE_AIUTO] && percorso.startsWith('/api/')) {
        const no = rifiutoAiuto(req.method, percorso);
        if (no) return json(res, no.stato, { errore: no.errore });
      }
      if (percorso === '/api/salvataggi' || percorso === '/api/salva-sessione' || percorso === '/api/spegni' || percorso === '/api/istantanea') return await apiSalvataggi(req, res, percorso, salvataggi);
      if (percorso.startsWith('/api/')) return await api(req, res, percorso, cartella, tavolo, scontri, nemici, base, soloLocale, veicoli, migraIn, scene, mappe, canale, musica, avvisi, galleria, px);
      return await statico(req, res, percorso, base, versioneAvvio);
    } catch (e) {
      if (!res.headersSent) json(res, 500, { errore: e.message });
      else res.end();
    }
  });
  server.migrazione = migrazione; // per i test e per il messaggio di avvio
  // i flussi della diretta restano aperti: chiudendo il server si chiudono anche loro
  const chiudi = server.close.bind(server);
  server.close = (cb) => { canale.chiudi(); return chiudi(cb); };
  return server;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  // 29/10/2026 (lotto 145): un flag che non esiste ferma il server (un «--personaggi=» ignorato aprì la cartella vera)
  fermaSeSconosciuti(process.argv.slice(2), ARGOMENTI['server.mjs'], 'server.mjs');
  const daArg = process.argv.find((x) => x.startsWith('--porta='))?.slice(8);
  const porta = Number(daArg ?? process.env.PORTA ?? 3000);
  // tutte le interfacce, così i telefoni e i PC della stessa rete Wi-Fi lo raggiungono (richiesta del 03/10/2026);
  // --solo-locale per tenerlo chiuso a questo computer
  const soloLocale = process.argv.includes('--solo-locale');
  const host = soloLocale ? '127.0.0.1' : '0.0.0.0';
  // --cartella=… e --tavolo=…: altre cartelle (prove, più campagne); di norma quelle del progetto
  const arg = (k) => process.argv.find((x) => x.startsWith(`--${k}=`))?.slice(k.length + 3);
  // 26/10/2026: la cartella dei dati di questo PC (personaggi, PX, tavolo, salvataggi…) è un'impostazione del profilo di
  // Windows (tools/dati-pc.mjs), non la cartella dell'app: una copia nuova dell'app, ovunque sia, trova gli stessi
  // personaggi. La prima volta la scrive da sé la copia che ha già i personaggi. Con --cartella=… (prove) non si usa.
  if (!arg('cartella')) { try { migraSeServe(RADICE); } catch (e) { console.log(`Attenzione: ${e.message}`); } }
  const dati = arg('cartella') ? { cartella: RADICE, fonte: 'app', problema: null } : cartellaDati(RADICE);
  const DATI = dati.cartella;
  if (dati.problema) console.log(`Attenzione: ${dati.problema}. Uso la cartella dell'app: ${RADICE}. Per ritrovare i personaggi: Mutant.bat, voce P «Cerca i personaggi».`);
  const cartella = arg('cartella') ? normalize(arg('cartella')) : join(DATI, CARTELLA);
  // con --cartella=… (una prova) le cartelle non indicate stanno accanto a quella di prova, mai in quelle dell'app
  const BASE = arg('cartella') ? dirname(normalize(arg('cartella'))) : DATI;
  const tavolo = arg('tavolo') ? normalize(arg('tavolo')) : join(BASE, TAVOLO);
  const scontri = arg('scontri') ? normalize(arg('scontri')) : join(BASE, SCONTRI);
  const nemici = arg('nemici') ? normalize(arg('nemici')) : join(BASE, NEMICI);
  const veicoli = arg('veicoli') ? normalize(arg('veicoli')) : join(BASE, VEICOLI);
  const scene = arg('scene') ? normalize(arg('scene')) : join(BASE, SCENE);
  const mappe = arg('mappe') ? normalize(arg('mappe')) : join(BASE, MAPPE);
  const musica = arg('musica') ? normalize(arg('musica')) : join(BASE, MUSICA);
  const galleria = arg('galleria') ? normalize(arg('galleria')) : join(BASE, GALLERIA);
  const px = arg('px') ? normalize(arg('px')) : join(BASE, PX);
  // avvisi a Marcello (tools/avvisi.mjs, avvisi/LEGGIMI.txt): solo dal server avviato da qui, mai nei test né con cartelle
  // di prova (--cartella=…) o con --senza-avvisi; in silenzio
  const senzaAvvisi = process.argv.includes('--senza-avvisi') || !!arg('cartella');
  const avvisi = senzaAvvisi ? null : (evento) => { avvisa(evento, { radice: RADICE }).catch(() => {}); };
  // Salvataggi (08/10, tools/salva-sessione.mjs, salvataggi/LEGGIMI.txt): con cartelle di prova (--cartella=…) i
  // salvataggi, l'autosave e la configurazione stanno accanto alla cartella di prova, mai in quelli dell'app
  const prova = !!arg('cartella');
  const baseSalvataggi = prova ? dirname(cartella) : DATI;
  const dirSalvataggi = arg('salvataggi') ? normalize(arg('salvataggi')) : join(baseSalvataggi, 'salvataggi');
  const dirAutosave = arg('autosave') ? normalize(arg('autosave')) : join(baseSalvataggi, 'autosave');
  const fileConfig = arg('config-salvataggi') ? normalize(arg('config-salvataggi')) : join(baseSalvataggi, 'config-salvataggi.json');
  // 29/10/2026 (lotto 145): una prova (altra porta o cartelle indicate) non apre le cartelle vere e non ci scrive
  {
    const controllo = controllaAvvioDiProva({ porta, argv: process.argv.slice(2), radice: RADICE, cartelle: { personaggi: cartella, tavolo, scontri, nemici, veicoli, scene, mappe, musica, galleria, px, salvataggi: dirSalvataggi, autosave: dirAutosave, 'config-salvataggi': fileConfig } });
    if (!controllo.ok) { console.error(['', 'Mutant non parte.', ...controllo.errori, ''].join('\n')); process.exit(2); }
    // lotto 161: --dati-reali spegne la guardia solo per il server vero acceso apposta su un'altra porta (senza cartelle
    // indicate); con cartelle indicate resta una prova, e una cartella con personaggi non si scrive
    const cartelleIndicate = process.argv.slice(2).some((x) => /^--(cartella|tavolo|scontri|nemici|veicoli|scene|mappe|musica|galleria|px|salvataggi|autosave)=/.test(x));
    if (controllo.prova && !(process.argv.includes('--dati-reali') && !cartelleIndicate)) installaGuardiaScrittura(cartelleReali(RADICE));
  }
  // l'argomento ntfy degli avvisi a Marcello (avvisi/avvisi.json); con cartelle di prova solo quello del file di prova
  const gestore = creaGestore({
    cartelle: { personaggi: cartella, veicoli, scontri, nemici, tavolo, scene, mappe, galleria },
    salvataggi: dirSalvataggi,
    autosave: dirAutosave,
    config: () => { try { return leggiConfig(fileConfig); } catch (e) { console.log(`Attenzione: ${e.message}`); return {}; } },
    avvisi: () => { if (senzaAvvisi) return null; try { return leggiConfigAvvisi(RADICE)?.conf ?? null; } catch { return null; } },
    // backup su Drive o notifica non riusciti: nel registro (avvisi/registro.txt) che la console mostra all'avvio
    registra: (x) => registraErrore(baseSalvataggi, x),
    // lotto 196: il rapporto della voce C entra nell'istantanea, così Davide non deve più mandarlo a mano
    statoTxt: join(RADICE, 'stato-mutant.txt'),
  });
  const minuti = gestore.minuti();
  // autosave ogni N minuti, solo se qualcosa è cambiato; resta sul PC
  const timerAutosave = minuti ? setInterval(gestore.faiAutosave, minuti * 60 * 1000) : null;
  let spegnendo = false;
  const salvataggi = {
    ...gestore,
    // «Spegni Mutant»: il salvataggio è già fatto; codice 42 = avvia-server.bat chiude la sua finestra senza pausa
    spegni: () => {
      spegnendo = true;
      clearInterval(timerAutosave);
      console.log('\nMutant si spegne («Spegni Mutant» dal Tavolo del Master).');
      server.close();
      setTimeout(() => process.exit(42), 300);
    },
  };
  // Cartella dei personaggi vuota (12/10/2026): si ricalcola a ogni richiesta, così sparisce appena si ripristina
  // lotto 252: se la cartella in uso è una copia di prova dichiarata (tools/copia-di-prova.mjs) lo dice l'app, non
  // solo chi l'ha fatta: chi apre la cartella sbagliata lo deve vedere subito, non dopo aver scritto qualcosa
  const copiaDiProva = () => {
    try {
      const c = copiaDiProvaDi(cartella);
      return c ? { cartella: c.cartella, creata: c.creata, daDove: c.da_dove ?? '', avviso: c.avviso ?? '' } : null;
    } catch { return null; }
  };
  const avvisoPersonaggiVuoti = () => {
    try {
      const posti = postiSalvataggi(baseSalvataggi, leggiConfig(fileConfig));
      return { ...avvisoCartellaVuota({ cartella, ...posti, salvataggi: dirSalvataggi, autosave: dirAutosave }), copia: copiaDiProva() };
    } catch { return { vuota: false, percorso: cartella, quanti: 0, salvataggi: [], testo: '', copia: copiaDiProva() }; }
  };
  const server = creaServer({ cartella, tavolo, scontri, nemici, veicoli, scene, mappe, musica, galleria, px, soloLocale, avvisi, salvataggi, avvio: avvisoPersonaggiVuoti });
  // si spegne quando si chiude la finestra di avvia-server.bat (o con Ctrl+C), senza restare in ascolto da solo; prima
  // prova il salvataggio completo (08/10): Windows concede pochi secondi alla chiusura con la X, per questo ntfy ha un
  // tempo breve e GitHub si salta; l'autosave copre gli spegnimenti bruschi
  const PERCHE = { SIGINT: 'Ctrl+C', SIGHUP: 'finestra chiusa', SIGBREAK: 'finestra chiusa', SIGTERM: 'arresto' };
  const esci = async (perche) => {
    if (spegnendo) return;
    spegnendo = true;
    clearInterval(timerAutosave);
    console.log(`\nMutant si spegne (${perche}): salvo la sessione…`);
    setTimeout(() => process.exit(0), 15000).unref();
    try { await gestore.salva(`chiusura: ${perche}`, { seCambiato: true, veloce: true }); } catch { /* niente da fare */ }
    // lotto 196: l'istantanea è una copia di file locali, senza rete: sta nei pochi secondi che Windows concede
    try { await gestore.istantanea(`chiusura: ${perche}`); } catch { /* niente da fare */ }
    server.close();
    process.exit(0);
  };
  for (const segnale of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK']) process.on(segnale, () => esci(PERCHE[segnale] ?? segnale));
  sorvegliaFinestra(esci);
  const avvia = () => server.listen(porta, host, () => {
    console.log(testoAvvio(indirizziRete(networkInterfaces(), porta), porta, { soloLocale }));
    console.log(`Personaggi salvati in ${cartella}${dati.fonte === 'profilo' ? ' (la cartella dei dati di questo PC)' : ''}`);
    // lotto 252: la copia di prova si annuncia da sé, in grande, nella finestra nera
    const copia = copiaDiProva();
    if (copia) {
      console.log(`\n${'='.repeat(70)}\nCOPIA DI PROVA — QUESTA NON È LA CARTELLA VERA`);
      console.log(`Fatta il ${new Date(copia.creata).toLocaleString('it-IT')} da ${copia.daDove || '(sorgente non scritta)'}`);
      console.log('Quello che si scrive qui non arriva ai personaggi della campagna.');
      console.log('='.repeat(70));
    }
    console.log(minuti ? `Salvataggio automatico ogni ${minuti} minuti in ${dirAutosave}; «Salva sessione» e «Spegni Mutant» nel Tavolo del Master.` : 'Salvataggio automatico spento (config-salvataggi.json → autosave_minuti: 0).');
    // Cartella dei personaggi vuota (12/10/2026, docs/diagnosi-dati-spariti-2026-10-12.md): lo si dice subito,
    // con il percorso in uso e i salvataggi da cui si può ripartire. Lo stesso avviso arriva al Tavolo (/api/avvio).
    const a = avvisoPersonaggiVuoti();
    if (a?.vuota) {
      console.log(`\n${'='.repeat(70)}\n${a.testo}`);
      for (const s of a.salvataggi) console.log(`  ${rigaSalvataggio(s)}`);
      if (a.salvataggi.length) console.log('Per rimetterne uno: chiudi questa finestra, apri Mutant.bat e scegli 4 (Ripristina un salvataggio).');
      console.log('='.repeat(70));
    }
    avvisi?.('avvio');
    server.migrazione.then((e) => {
      if (e?.record?.length) console.log(`Veicoli spostati nel registro (veicoli/): ${e.record.join(', ')}.`);
      for (const a of e?.avvisi ?? []) console.log(`Attenzione: ${a}`);
    });
  });
  server.on('error', async (e) => {
    if (e.code !== 'EADDRINUSE') { console.error(e.message); process.exit(1); }
    const chi = await chiOccupa(porta);
    if (chi.tipo === 'nessuno') { avvia(); return; } // liberata nel frattempo
    if (chi.tipo !== 'mutant') {
      console.error(`\nLa porta ${porta} è occupata da ${chi.descrizione}.\nMutant non può partire: chiudi quel programma oppure avvia Mutant su un'altra porta (node server.mjs --porta=3001).`);
      process.exit(1);
    }
    // un Mutant già acceso: si chiede (o si ferma senza chiedere con --sostituisci)
    let si = process.argv.includes('--sostituisci');
    if (!si) {
      if (!process.stdin.isTTY) {
        console.error(`\n${testoDomanda(chi).replace(/ \[S\/N\] $/, '')}\nSenza una finestra per rispondere non lo fermo: chiudilo, oppure avvia con --sostituisci.`);
        process.exit(1);
      }
      const rl = createInterface({ input: process.stdin, output: process.stdout });
      si = risposteSi(await rl.question(`\n${testoDomanda(chi)}`));
      rl.close();
    }
    if (!si) { console.log('Va bene: resta acceso quello di prima. Questa finestra si può chiudere.'); process.exit(1); }
    const esito = await fermaMutant(porta, chi);
    if (!esito.fermato) { console.error(`Non sono riuscito a fermarlo: ${esito.motivo}. Riavvia il computer o chiudilo da Gestione attività (node.exe).`); process.exit(1); }
    console.log('Fermato. Riparto…');
    avvia();
  });
  avvia();
}
