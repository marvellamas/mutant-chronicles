# Licantropi e calendario unico (A.299, A.300, A.301) — ricognizione e piano

**Stato al lotto 275 (03/12/2026): i lotti 1, 2 e 3 sono fatti** (AR per forma, Sciacallo a tre forme, un solo «oggi di gioco»). Restano i lotti 4, 5 e 6, che aspettano A.322–A.326; la A.327, se la risposta è «sì», è un lotto 7. Le tabelle sotto descrivono la situazione **prima** del lotto 275.

Correzione del 275: nel lotto 274 l'oggi di Lucas era scritto «4 aprile 0504»; nell'istantanea del 30/11 è **7 aprile 0504**, mattina.

Lotto 274, 03/12/2026. **Nessun codice**: solo lettura. Fonti rilette oggi: la mail di Davide del 29/11 (`docs/mail-davide-2026-11-29.md`), l'E&L su Drive (modificato il 30/11 alle 11:42 UTC), il Manuale dei Mostri 0.69 (su Drive invariato dal 15/11), l'istantanea del 30/11 alle 23:25.

**Una cosa prima di tutto: A.299, A.300 e A.301 nell'E&L non ci sono.** Stanno solo nella mail. L'E&L contiene i blocchi collegati di prima (A.288, A.273, A.291, A.298), citati sotto. Il blocco più recente è quello del 30/11 sull'Inventario.

## 1. La specifica di Davide

### Licantropi (A.299–A.300)

| Che cosa | Parole sue | Fonte, data |
| --- | --- | --- |
| AR e attacchi per forma | «Armatura naturale e attacchi seguono la forma scelta.» | mail, 29/11 |
| Lupo mannaro | «AR 2 in forma animale o ibrida e 0 in forma umanoide.» | mail, 29/11 |
| Sciacallo mannaro | «il morso in forma animale, il pugnale in forma umanoide ed entrambi in forma ibrida» | mail, 29/11 |
| Una creatura sola | «Il Direttore sceglie la forma iniziale; il cambio di forma aggiorna ingombro, movimento, attacchi e gli eventuali valori specifici, mantenendo identità, iniziativa, PV attuali, condizioni ed effetti.» | E&L, A.273 (17/11) |
| Attacchi dei cinque | tabella per forma | E&L, A.288 (19/11), già applicata |

Il Mostri 0.69 dà il resto, e basta per implementare l'AR:

| Creatura | AR umanoide | AR animale e ibrida | Oggi nell'app (un valore solo) |
| --- | --- | --- | --- |
| Orso mannaro | 0 | 2 | 2 |
| Cinghiale mannaro | 0 | 2 | 2 |
| Ratto mannaro | 0 | 1 | 1 |
| Tigre mannara | 0 | 1 | 1 |
| Lupo mannaro | 0 | 2 | 2 |
| Sciacallo mannaro | «AR 1 biologica», senza distinguere le forme | | 1 |

Quindi **oggi i cinque licantropi in forma umanoide, che è quella di partenza, hanno 2 o 1 punti di AR di troppo**.

Sciacallo mannaro, dal manuale: tre forme (sciacallo, ibrida, il suo unico aspetto umanoide), movimento 8/16/24 uguale in tutte, 1 × 1 Q (lo sciacallo condivisibile), una sola AzP, «Una AzP e un PM per passare» da una forma all'altra, alla morte torna sciacallo.

**Luna piena:** non c'è. Il manuale dice che la prima notte dopo 24 ore e poi una Prova di Volontà per notte «sostituisce il calendario lunare terrestre». Riguarda solo chi viene contagiato, e non è fra le richieste di A.299–A.301.

### Calendario (A.301) e Pietre di Luna

| Che cosa | Parole sue | Fonte, data |
| --- | --- | --- |
| Calendario unico | «Il gruppo usa un calendario unico.» | mail, 29/11 |
| Chi lo muove | «I giocatori possono aggiornare la giornata in corso. Il Direttore preme «Giorno successivo».» | mail, 29/11 |
| Pietre | «Per ogni Pietra di Luna si registra l'ultimo contatto e si segnalano sette giorni consecutivi senza contatto.» | mail, 29/11 |
| Come si conta | «sette giorni consecutivi del calendario della campagna, non giorni reali, sessioni o capitoli. Un nuovo contatto fa ripartire il conteggio» — ultimo contatto il 10, avviso il 17 | E&L, A.298 (19/11) |
| Che cosa fa l'avviso | «L'avviso non modifica la pietra.» La svuota solo la conferma del Direttore | E&L, A.298 e A.291 |
| Data mancante | resta il promemoria; nessuna data presunta per le pietre già in gioco | E&L, A.298 |

Il modo di contare il giorno è quindi già deciso. Mancano le regole d'uso del calendario comune.

### Domande (da vedere prima Marcello; vanno nel pacchetto per il prossimo Doc)

- **A.320 — Sciacallo mannaro: AR 1 vale in tutte e tre le forme?** Il manuale scrive «AR 1 biologica» senza forme, i cinque licantropi invece hanno 0 da umanoidi. Nel frattempo: 1 in tutte.
- **A.321 — Cambiare forma costa 1 AzP e 1 PM: l'app deve scalare il PM?** Oppure basta ricordarlo accanto al comando. Nel frattempo: non scala niente.
- **A.322 — «Aggiornare la giornata in corso»: che cosa può fare un giocatore?** Spostare data e fascia comuni, o solo scrivere note nel giorno corrente.
- **A.323 — Da che data parte il calendario unico?** Oggi solo Lucas ha un calendario acceso (7 aprile 0504, 36 note). Proposta: si parte da lì.
- **A.324 — Le note restano di ciascun personaggio o diventano comuni?** Proposta: restano personali, comune è solo il giorno.
- **A.325 — Anche la fascia (mattina… notte) è comune, e chi la sposta?** Proposta: sì; «Giorno successivo» riporta alla mattina.
- **A.326 — L'ultimo contatto di una Pietra lo registra anche il giocatore?** Oggi lo registra solo il Direttore.
- **A.327 — «Giorno successivo» fa altro oltre a cambiare data?** Per esempio chiudere la giornata dei veicoli, contare i 5 giorni dell'Anello o i giorni dei progetti. Nel frattempo: solo la data (e ciò che già la segue).

Primo numero libero dopo queste: **A.328**.

## 2. Che cosa c'è già nell'app

### Forme

- **`configurazioni`** (A.203, A.273, A.288): ingombro, movimento, attacchi e limiti per Round. `src/scontro.js` → `configurazioneAttuale`, `cambiaConfigurazione`, `attacchiAttuali`; ingombro in `src/mappa/token.js` → `spazioConfigurato`; movimento in `src/mappa/partecipanti.js`; scelta nella carta del nemico (`src/ui/nemici.js`). **Non ha l'AR.**
- I cinque licantropi hanno le tre forme (`esempi/nemici/mostri/*-mannar*.json`, scritte dalla tabella `CONFIGURAZIONI_A273` di `tools/importa-mostri.mjs`). **Lo Sciacallo mannaro non ne ha nessuna.**
- **`forme`** (A.202, un'altra cosa): la Murena eterea o corporea. Non serve ai licantropi.
- L'AR di un nemico si legge direttamente da `scheda.ar` in tre punti: la carta (`src/ui/nemici.js`) e «Colpito», due volte (`src/ui/tavolo.js`); più l'anteprima di «Crea nemico».
- La riduzione contro le armi non argentate l'app non la calcola (resta scritta nella scheda): fuori da questo piano.

### Calendario e Pietre

- **Un calendario per personaggio**, facoltativo: blocco `calendario` nel file (`{ attivo, inizio, oggi: { data, fascia }, note }`), `src/calendario.js`, `src/ui/calendario.js` («+ fascia», «+ giorno», note).
- Lo leggono: gli usi «per giorno» e «per settimana» (`src/usi-talenti.js`), i promemoria delle durate a tempo (`src/ui/app.js` → `momentoCalendario`), le Pietre di Luna (`src/pietre-di-luna.js` → `statoVincolo`), il confronto fra versioni dello stesso PG.
- **Pietre:** `voce.pietra.{ colore, ultimoContatto }`, «Registra contatto» e l'avviso «Verifica il vincolo» ci sono già (lotto 228), ma solo sulla scheda di quel PG, aperta dal Direttore, e contano sul calendario di quel PG.
- Sul server c'è già un «momento» comune (`tavolo/momento.json`: scena e capitolo, li muove solo il PC del Direttore): è il modello naturale per il giorno comune.

### Regole scritte in più posti: sì, e vanno unificate prima

| Regola | Dove | Che cosa fare |
| --- | --- | --- |
| «Che giorno è?» (calendario acceso e data) | `ui/tab.js` (`momentoUsi`), `pietre-di-luna.js` (`statoVincolo`), `ui/app.js` (promemoria) | una funzione sola, **prima** del calendario comune |
| Conto dei sette giorni | `usi-talenti.js` (una sua differenza fra date) e `calendario.js` (`aggiungiGiorni`, usata dalle Pietre) | una sola |
| «Giornata» | calendario del PG; «Chiudi la giornata» dei veicoli (`src/veicoli.js`, senza data); ore di Meditazione «di oggi» scritte a mano; giorni dei progetti | restano distinte finché Davide non risponde alla A.327 |
| AR di un nemico | tre letture dirette di `scheda.ar` | una funzione `arAttuale`, nello stesso lotto dell'AR per forma |
| Forme dei licantropi | tabella nel generatore e dati delle schede | va bene: il test rilegge il manuale |

## 3. I sette PG (istantanea del 30/11)

**Nessuno è un licantropo e nessuno ha forme.** Nessuna Pietra di Luna intera nei sette inventari (Lucas ha la «Pietra della Vigilanza», che è un altro oggetto). Nelle scene e negli scontri dell'istantanea non ci sono licantropi.

| PG | Calendario | Che cosa cambierebbe |
| --- | --- | --- |
| Botha, Dimitri, Duncan, Michele, Oshi, Pablo | nessuno | vedrebbero il giorno comune; gli usi «per giorno» e «per settimana» tornerebbero da soli invece che a mano |
| Lucas | acceso: oggi 7 aprile 0504, mattina; inizio 14 marzo; 36 note | la sua data diventa o segue quella comune (A.323); le note non si perdono |

Nessun PG si tocca in questo lotto, e il piano non chiede di riscrivere file: il giorno comune sta sul server.

## 4. Il piano a lotti

L'idea di partire dal calendario regge, perché è indipendente dalle forme. **Propongo però di partire dall'AR:** si può fare subito, senza risposte, ed è un numero che oggi in combattimento è sbagliato. Il calendario comune aspetta quattro risposte (A.322–A.325).

| # | Lotto | Che cosa fa | Che cosa vede Davide | Dimensione | Come si prova | Aspetta |
| --- | --- | --- | --- | --- | --- | --- |
| 1 ✅ | AR per forma | `ar` dentro `configurazioni`, una funzione `arAttuale` per carta e «Colpito» | lupo umanoide AR 0; cambia forma e l'AR diventa 2 | piccolo | test che rilegge il manuale per i cinque; un «Colpito» nel browser nelle due forme | niente |
| 2 ✅ | Sciacallo mannaro a tre forme | forme e attacchi dello Sciacallo nei dati | il selettore della forma; solo Morso, solo Pugnale o entrambi | piccolo | come il test della A.288; scontro nel browser | niente (A.320 in parallelo) |
| 3 ✅ | Un «oggi di gioco» solo | unifica le letture di data e il conto dei giorni; niente di nuovo a schermo | niente (è la base) | piccolo | i test di Pietre e usi restano verdi, senza ritocchi | niente |
| 4 | Calendario unico | giorno comune sul server, «Giorno successivo» e «Annulla» del Direttore, i tablet lo leggono | la stessa data su tutte le schede | medio-grande | due ruoli, due tablet; senza server resta il calendario di oggi; copia dell'istantanea con le note di Lucas | A.323, A.324, A.325 |
| 5 | I giocatori aggiornano la giornata | quello che dirà la A.322 | il comando sul tablet | piccolo | tablet e PC insieme | A.322 |
| 6 | Allarme delle Pietre per tutto il gruppo | conto sul giorno comune; elenco per il Direttore e voce nel diario | «Verifica il vincolo» senza aprire le schede una per una | piccolo-medio | copia di prova con una Pietra aggiunta: contatto il 10, avviso il 17 e non il 16 | A.326, lotto 4 |

Ogni lotto si verifica da solo; il successivo parte dopo l'esito di Davide. Se risponde alla A.327 con «sì», è un lotto 7 a parte.

## 5. Rischi per la regola «nessun blocco»

| Dove | Rischio | Come si evita |
| --- | --- | --- |
| Cambio forma senza PM | il comando si ferma | si cambia lo stesso, con avviso e voce nel diario |
| Forma grande senza spazio (il manuale dice che il tentativo non si completa) | la mappa rifiuta la forma | avviso «Procedi comunque», come per le sagome |
| AR 0 da umanoide su uno scontro in corso | un numero che cambia senza dirlo | la carta scrive la forma accanto all'AR |
| Schede già salvate in `nemici/` o in scontri aperti | non hanno l'AR per forma | resta l'AR unica di prima; nessun errore |
| Calendario comune mai avviato, o server spento | Pietre e usi smettono di funzionare | come oggi: calendario del PG o «↺» e promemoria a mano |
| «Giorno successivo» premuto per sbaglio | sette giorni contati in più | conferma e «Annulla», come «Nuova scena…» |
| Due persone cambiano il giorno insieme | un tablet resta rifiutato | il server applica il comando, non il file; chi arriva dopo vede il nuovo giorno |
| Data nel passato | rifiuto | si accetta con avviso |
| L'istantanea non porta `tavolo/` | il giorno comune non ci arriva | nel lotto 4 va aggiunto all'istantanea (nel salvataggio di sessione c'è già) |
