# Registro delle domande a Davide — A.1 e seguenti

**Questo file è contabilità nostra, non un documento per Davide.** Il testo integrale di ogni risposta approvata sta nel suo Doc [«E&L – Risposte e correzioni approvate»](https://docs.google.com/document/d/1VaqZaAe4NK5P8A956Eahua_ZT60eh3ohnR2xSqh-tVs/edit), che è il documento canonico; le domande che aspettano una sua decisione, o il lavoro ancora in corso, stanno nel Doc «Per Davide» (sezioni 1, 2 e 3). Qui c’è **una riga per numero**: che cos’era, quando ha risposto, se e quando l’app l’ha applicata, e in quale nostro lotto.

**Perché esiste** (lotto 233, 21/11/2026). Fino al lotto 232 questo elenco stava dentro il Doc, e ricopiava nel documento di una persona una contabilità che serve soltanto a noi: il controllo «nessuna domanda persa». Un documento da 127 pagine non lo rilegge nessuno, e quello che non si rilegge è il posto dove le contraddizioni restano per settimane — nel 232 ne abbiamo trovate tre, voci dichiarate «da applicare» da sei settimane che erano applicate. Il controllo adesso lo fa **`tests/registro-domande-233.test.js`**, che fallisce se un numero non ha la sua riga qui o nel Doc, e lo fa a ogni `npm test` invece che quando qualcuno rilegge.

**Come si legge la colonna «Applicata».** Una data vuol dire che l’app fa quello che Davide ha deciso; «già così» che lo faceva già prima della risposta; «vedi A.n» che il numero è trattato dentro un’altra voce; «chiusa», «ritirata» o «mai usato» che non c’è niente da applicare. Dove la risposta ne supera un’altra, o dove resta una riserva, è scritto nella stessa riga.

**I numeri che non sono qui sono nel Doc**, perché riguardano Davide o sono lavoro in corso: A.296, A.301, A.304, A.305, A.312 e da A.315 a A.339. (La A.311 è qui: l’abbiamo ritirata.)

## Decisioni ricevute per mail il 29/11/2026 — ricevute; A.306, A.313 e A.314 applicate (lotto 262), le altre in implementazione

Davide ha risposto a Marcello **per mail**, non nel Doc né nell'E&L: il testo integro, com'è arrivato, sta in [`docs/mail-davide-2026-11-29.md`](mail-davide-2026-11-29.md) (fonte primaria). Sono **ricevute e non ancora applicate** — i lotti dopo — tranne la priorità di quel giorno, la CyberArma Verde di Dimitri («Attiva», lotto 261, `docs/diff-lotto261-2026-11-30.md`). Finché non compaiono nell'E&L restano voci vive del Doc «Per Davide» (sezioni 1–3): la riga qui, con la data e il lotto, si scrive quando l'app le applica.

- **A.299–A.300** licantropi: armatura naturale e attacchi seguono la forma (lupo mannaro AR 2 in animale o ibrida, 0 in umanoide; sciacallo mannaro: morso in animale, pugnale in umanoide, entrambi in ibrida).
- **A.301** calendario unico del gruppo; i giocatori aggiornano la giornata, il Direttore preme «Giorno successivo»; ultimo contatto di ogni Pietra di Luna e segnalazione dei sette giorni.
- **A.302–A.303** ogni pubblicazione, anche minima, aumenta la versione e conserva lo stesso documento su Drive; Veicoli v0.25 («Veloce», settore frontale di 180° anche in didascalia).
- **A.304–A.305** approvati i 22 modelli dei capitoli 16–18 (compatibilmente con le priorità per lunedì); il Direttore assegna i mezzi e i PG che usano lo stesso veicolo di gruppo rimandano allo stesso esemplare; i dieci sistemi di artiglieria compaiono nelle schede dei veicoli che li montano.
- **A.306** Warden TC: moduli rimovibili 0,5 kg, Non Comune, PS Integrità 12, 4 PI, reperibilità Molto Rara; anche il Cofanetto del Silenzio corazzato Molto Rara. **Applicata il 30/11 (lotto 262)**: i due moduli e il Cofanetto nel catalogo; nessuno dei sette li porta. Resta fuori il veicolo Warden TC (A.304). **A.304: primo gruppo applicato il 04/12 (lotto 276)**, Vigilant T4, Carrier T6 e Carrier T8; poi il Pursuit T4 il 05/12 (lotto 277); restano 18 mezzi (docs/piano-veicoli-16-18.md).
- **A.313** le correzioni di Caratteristica aggiornano il VA attuale; i punti spesi ai livelli precedenti restano validi; per i nuovi vale il VA visibile quando si assegnano. **Applicata il 30/11 (lotto 262)**: le prime due frasi erano già così (solo il test che le blocca); la terza era diversa e l'avviso dei punti nuovi ora conta il solo VA visibile. Nessun file di personaggio toccato.
- **A.314** CyberArma: l'esemplare attuale di Dimitri usa 2 PM personali per 10 round; conversioni alternative = riserva da 10 CM del colore del focalizzatore o NeC rosso da 5 cariche; ogni CM o carica intera alimenta la lama per 10 round consecutivi (autonomia 100 o 50 round). **Applicata il 30/11 (lotto 262)** per i numeri della riserva di conversione (10 CM, 5 cariche) e per il costo di «Attiva» su un'arma convertita; restano fuori il NEC Rosso da 5 cariche (non c'è nel catalogo) e i prezzi delle modifiche (A.261, il manuale elenca 5 e 10 CM).

## Le domande, una riga per numero

| N. | Oggetto | Risposta del | Applicata | Lotto |
| :---- | :---- | :---- | :---- | :---- |
| A.1 | Descrizioni delle Caratteristiche; Prova Salvezza Volontà su CAR | — | 26/09 | — |
| A.2 | Schede dei 14 Talenti di magia | — | 26/09 | — |
| A.3 | Tipo di tre Talenti Liberi | — | 26/09 | — |
| A.4 | Chiusa a settembre, con le prime risposte | — | chiusa | — |
| A.5 | Durata di tre Tecniche Interiori | — | 26/09 | — |
| A.6 | Equipaggiamento iniziale | — | 27/09 | — |
| A.7 | Pistola mitragliatrice compatta | — | 28/09 | — |
| A.8 | Pugnale e Ascia leggera | — | 28/09 | — |
| A.9 | Famiglie delle 12 armi ravvicinate corporative | — | 28/09 | — |
| A.10 | Scudo delle Guardie Sacre | — | 28/09 | — |
| A.11 | Specializzazioni delle 16 armi a distanza corporative | — | 28/09 | — |
| A.12 | Specializzazioni delle altre armi corporative per analogia | — | 28/09 | — |
| A.13 | Rainy Dayer | — | 28/09 | — |
| A.14 | Batterie da 5 PM | — | 28/09 | — |
| A.15 | Chiusa a settembre, con le prime risposte | — | chiusa | — |
| A.16 | Prove fisiche | — | 29/09 | — |
| A.17 | Terrorizzato anche alle Prove Salvezza | — | 29/09 | — |
| A.18 | Riserve integrate nelle armi | — | 02/10 | — |
| A.19 | Contenitori Chroma | — | 29/09 | — |
| A.20 | Prelievo dal Chroma Bianco | — | 09/10 | — |
| A.21 | Chroma Viola come fonte di Corruzione passiva | — | 28/09 | — |
| A.22 | Senz’armi 1d4 più il bonus di FOR | — | 29/09 | — |
| A.23 | Mano non dominante −4 | — | 29/09 | — |
| A.24 | Incalzare | — | 29/09 | — |
| A.25 | Copertura anche nel ravvicinato | — | 29/09 | — |
| A.26 | Superiorità numerica | — | 29/09 | — |
| A.27 | Spazzata | — | 29/09 | — |
| A.28 | Sbilanciare e Disarmare | — | 29/09 | — |
| A.29 | Magistrale | — | 29/09 | — |
| A.30 | Pesi mancanti «da definire» | — | 29/09 | — |
| A.31 | Oltre il carico massimo | — | 29/09 | — |
| A.32 | Confermati i 18 Talenti magici | — | già così | — |
| A.33 | Pistole corporative | — | 29/09 | — |
| A.34 | Oggetti della dotazione con scheda | — | 05/10 | — |
| A.35 | Acquisti iniziali | — | 09/10 | — |
| A.36 | Bonus degli oggetti solo quando si usano | — | già così | — |
| A.37 | Ricarica | — | 29/09 | — |
| A.38 | Sette chiarimenti sull’attacco a distanza | — | applicata — `regole.json` → `attacco_distanza` (Movimento Evasivo, Copertura, Mira Selettiva…) | — |
| A.39 | Anticipazione senza Addestramento, Colpo Elementale, Rigenerazione (punti 1–3) | — | 29/09 | — |
| A.40 | Carica fino alla Corsa massima | — | applicata — `attacco_ravvicinato.carica`: fasce 3–6 e 7–Corsa, danno ×2, nessun limite di 12 Q | — |
| A.41 | Sbilanciare e Disarmare con l’Abilità del mezzo dichiarato | — | 29/09 | — |
| A.42 | Spazzata anche senz’armi | — | 29/09 | — |
| A.43 | AR complessiva | — | 28/09 | — |
| A.44 | Armatura, scudo ed elmetto a 0 PI | — | 28/09 | — |
| A.45 | Kit di rinforzo a 0 PI | — | 28/09 | — |
| A.46 | Riparazione strutturale | — | 28/09 | — |
| A.47 | Oggetti senza PI | — | 28/09 | — |
| A.48 | Corazza Potenziata, Aura di Resistenza e Pelle di Rinoceronte si sommano | — | 28/09 | — |
| A.49 | Condizioni delle armi (§5.17) | — | 28/09 | — |
| A.50 | Ordine delle riduzioni dell’AR | — | 28/09 | — |
| A.51 | Categorie di Prove degli Stati | — | 28/09 | — |
| A.52 | Addestramenti a 76 punti e 10 Punti Abilità Liberi | — | 28/09 | — |
| A.53 | Corazza Potenziata solo con armatura o scudo classificati come Artefatto e con almeno… | — | già così | — |
| A.54 | Revolver: 1 AzP riempie il tamburo, anche in parte | — | già così | — |
| A.55 | Caratteristica del bonus al danno per Abilità | — | già così | — |
| A.56 | Basi dalla prima Classe | — | già così | — |
| A.57 | Punti liberi ricostruiti evento per evento, con i limiti del momento | — | 09/10 | — |
| A.58 | Il \+1 di Corporazione resta nel calcolo e torna utile quando il limite sale | — | già così | — |
| A.59 | Depositare un Artefatto non interrompe la Sintonizzazione | — | applicata — `artefatti.json` → `sintonizzazione.deposito` | — |
| A.60 | Otto schede | — | — | — |
| A.61 | Capolavoro del Corazzaio | 02/10 | 02/10 | — |
| A.62 | Katana Ryūjin | 02/10 | 02/10 | — |
| A.63 | Esoscheletri | 02/10 | 02/10 | — |
| A.64 | Moduli IAS | 02/10 | 02/10 | — |
| A.65 | Dotazioni con più schede | 02/10 | 02/10 | — |
| A.66 | Corredo da cucina | 02/10 | 02/10 | — |
| A.67 | Modulo Blu del Gehemmapuker | 02/10 | 02/10 | — |
| A.68 | Interfaccia neurale standard | 02/10 | 02/10 | — |
| A.69 | Installazione, rimozione e reinstallazione degli impianti | — | applicata — `regole.json` → `impianti` (clinica, tempi, tariffe) | — |
| A.70 | Recuperi di Umanità, procedura di Riabilitazione (con A.92) | — | applicata — `regole.json` → `umanita.riabilitazione` (cicli di 7 giorni, 500 cr, clinica 1.000) | — |
| A.71 | Cartuccia chirurgica | 02/10 | 02/10 | — |
| A.72 | Anticipazione senza scala leggibile | — | 07/10 | — |
| A.73 | Formato dei nemici per il Tavolo del Master | — | 02/10 | — |
| A.74 | Rituale di Rigenerazione | 02/10 | 02/10 | — |
| A.75 | Batterie oltre i 5 PM | 02/10 | 02/10 | — |
| A.76 | Sanguinante | — | quasi conforme — quasi conforme | — |
| A.77 | Perforante riduce l’AR non magica totale a ogni applicazione di danno, senza erosione | — | già così | — |
| A.78 | Attacco con VA finale 20 o più | 02/10 | 02/10 | — |
| A.79 | Umani costruiti come PG | — | applicata — profilo del convertitore «costruito come PG» | — |
| A.80 | Si indossano da soli soprabiti, mantelli, Tabardo consacrato e Sottogiacca IES, con… | — | 03/10 | — |
| A.81 | Pelle di Rinoceronte | — | 03/10 | — |
| A.82 | Onda Interiore | — | 03/10 | — |
| A.83 | REP Epica | — | 03/10 | — |
| A.84 | Regime di lancio dei nemici | — | applicata — regime di lancio dei nemici nei dati | — |
| A.85 | Bonus di SAG al danno magico | — | applicata — bonus di SAG calcolato per gli umani, dichiarato per le creature | — |
| A.86 | Granate e razzi | — | 03/10 | — |
| A.87 | Artefatti del gruppo già assegnati nei file dei PG, niente deposito comune | — | — — residui in A.112 | — |
| A.88 | Individuare a Concentrazione | — | 03/10 | — |
| A.89 | Correzione proposta per i 5 punti liberi | — | superata dalla A.90 | — |
| A.90 | Punti Abilità liberi | — | 04/10 — supera l’E&L con 5 punti | — |
| A.91 | Scheda unica del veicolo condivisa fra PG e Tavolo, proprietario distinto dal… | — | applicata — registro unico dei veicoli (04/10) | — |
| A.92 | Recuperi di Umanità — **vedi A.70** | — | vedi A.70 | — |
| A.93 | Corpi cyborg completi non disponibili ai PG | — | già così | — |
| A.94 | Interfaccia SIN | — | già così | — |
| A.95 | Volo, taglia, Boss come etichetta, calibrazione dei moduli (con A.96 e A.97) | — | applicata — nessun −2 per il volo né +2 per la taglia; Boss solo etichetta (A.96, A.97) | — |
| A.96 | Boss come etichetta — **vedi A.95** | — | vedi A.95 | — |
| A.97 | Calibrazione dei moduli — **vedi A.95** | — | vedi A.95 | — |
| A.98 | Rune e Tatuaggi | — | applicata — nessuna sezione vuota nell’app | — |
| A.99 | Prevale la decisione approvata più recente | — | nessun codice — nessun codice | — |
| A.100 | Di chi è il veicolo | — | non usato: doppione della A.91 | — |
| A.101 | ASA Scout MK4 approvato | — | 05/10 | — |
| A.102 | Autovettura civile | — | 05/10 | — |
| A.103 | Esempio del §4.3 generico | — | 05/10 | — |
| A.104 | Per le collisioni conta l’andatura attuale, distinta da quella scelta per dopo | — | 05/10 | — |
| A.105 | Veicolo nel Tavolo del Master | — | applicata — il veicolo si muove all’INI del conducente (04/10) | — |
| A.106 | Penombra −2, luce molto scarsa −4, buio come Accecato | — | applicata — le penalità di luce sono nei valori al tavolo | — |
| A.107 | Correzioni retroattive dell’avanzamento | — | 09/10 | — |
| A.108 | Punti Abilità liberi in eccesso | — | 09/10 | — |
| A.109 | Anticipazione, regola comune e 32 aspetti | 08/10 | 09/10 | — |
| A.110 | Indossare e togliere protezioni | — | 09/10 | — |
| A.112 | Artefatti del gruppo, residui | — | 09/10 | — |
| A.113 | Veicoli: il Direttore modifica tutti i veicoli della campagna, anche quelli personali… | 15/10 | 16/10 | — |
| A.114 | Chip del Processore e strumenti | — | 09/10 — supera l’ipotesi chip/strumenti | — |
| A.115 | Capacità dei nemici | 15/10 | 16/10 | — |
| A.116 | Luce e attività pratiche visive | — | 09/10 | — |
| A.117 | L’Eretico corrotto | 03/11 | 05/11 | — |
| A.118 | La stampa dei veicoli del gruppo | 03/11 | 05/11 | — |
| A.119 | Ammalato: sei intensità selezionabili, con penalità −1, −2, −4, −6, −8 e −10 a tutte… | — | 09/10 | — |
| A.120 | Bonus e malus temporanei di COS e SAG non cambiano i PV e i PM massimi né quelli… | — | già così | — |
| A.121 | Riuso del codice della tua app per la mappa | — | — — ritirata | — |
| A.122 | Aiuto-master | — | 09/10 | — |
| A.123 | Iniziativa sulla mappa | — | 06/10 () | — |
| A.125 | Porte e illuminazione | — | — — decisione di Marcello | — |
| A.126 | Ingombro e campo Spazio | 15/10 | 16/10 | — |
| A.129 | Movimento diviso | — | — | — |
| A.130 | Scelta tecnica di Marcello, non una domanda per te | — | ritirata il 06/10 | — |
| A.131 | Immagine dei nemici sulle pedine | — | 06/10 | — |
| A.132 | Uno Stordito non fa Attacchi di Opportunità | — | — | — |
| A.133 | Portata delle creature grandi | — | già così | — |
| A.134 | Diagonale rasente allo spigolo di un muro | — | 07/10 (mappa) | — |
| A.135 | Ricarica e carichini | — | 09/10 | — |
| A.136 | Corsa o Scatto dopo un Passo già cominciato e Prova facoltativa di Atletica | — | 09/10 | — |
| A.137 | Raggio di un’Area sulla griglia | — | già così | — |
| A.138 | Forma del Cono | — | 09/10 | — |
| A.139 | Porta «adiacente» in diagonale | — | già così | — |
| A.140 | Copertura sulla mappa | — | già così | — |
| A.141 | Creature in mezzo alla linea di tiro (con A.144) | — | 09/10 | — |
| A.142 | Fin dove vedono i PG | — | 09/10 | — |
| A.143 | Sensi speciali e nebbia | — | 09/10 | — |
| A.144 | Creature in mezzo alla linea di tiro — **vedi A.141** | — | vedi A.141 | — |
| A.145 | Azioni sui veicoli | 15/10 | 16/10 | — |
| A.146 | Veicoli e AdO | 15/10 | 16/10 | — |
| A.147 | Veicoli a 45° | 15/10 | 16/10 | — |
| A.148 | Copertura verso e da un token in volo | — | 09/10 | — |
| A.149 | La quota conta per la portata | — | già così | — |
| A.150 | Un token in volo si vede da lontano | — | 09/10 | — |
| A.151 | Carichini | 09/10 | 13/10 | — |
| A.152 | Colt Hammershot | 09/10 | 13/10 | — |
| A.153 | A Terra e Copertura a distanza | — | già così | — |
| A.154 | Cartuccia del decontaminante | 10/10 | 13/10 | — |
| A.155 | Pergamene standard | 10/10 | 13/10 | — |
| A.156 | Infusione fallita | — | già così | — |
| A.157 | «Rituale: non consentito» vieta solo il lancio come Rituale: l’infusione è permessa e… | 10/10 | 13/10 | — |
| A.158 | CyberArma | 13/10 | 15/10 | — |
| A.159 | Morente, contatore di sopravvivenza e cure specifiche | — | 13/11 | — |
| A.160 | Avversari costruiti come PG | — | 16/10 | — |
| A.161 | PX della partita | — | 16/10 | — |
| A.162 | Integrità degli oggetti in tre stati | — | 16/10 | — |
| A.163 | Contenitori del Silenzio | — | 16/10 | — |
| A.164 | Morente anche per i nemici | — | 16/10 | — |
| A.165 | A.109 nel Doc E\&L | — | 16/10 — chiusa | — |
| A.166 | CyberArma | — | 16/10 | — |
| A.167 | Ingombri rettangolari e orientamento delle creature | 18/10 | 18/10 | — |
| A.168 | Fasce dei Titoli per i PX | — | 18/10 | — |
| A.169 | Abilità del bestiario, VA degli attacchi e Prove di Caratteristica | 18/10 | 18/10 | — |
| A.170 | Soglie, Atti e fattori di calcolo dei PX | 18/10 | 18/10 | — |
| A.171 | Portata degli attacchi degli Sciami | 21/10 | 22/10 | — |
| A.172 | Sagome ruotate, quadretti occupati e portata | 21/10 | 22/10 | — |
| A.173 | Hachimaki, costi delle Tecniche e sintonizzazione | 21/10 | 22/10 | — |
| A.174 | «Ricarica e medita» | 23/10 | 28/10 | — |
| A.175 | Guanti da Combattimento Mistico | 23/10 | già così | — |
| A.176 | Incantesimi aggiunti a mano | — | 29/10 | — |
| A.177 | Modifiche dal tablet dopo la partita | 23/10 | 27/10 () | — |
| A.178 | Manuale del Giocatore 0.49 | 23/10 | già così | — |
| A.179 | AR di Aura e Pelle | 25/10 | già così | — |
| A.180 | Scheda del tablet e modifiche in attesa | 25/10 | — — app aggiornata | — |
| A.181 | Nuova progressione di Talenti, Maestrie e Specializzazioni | 25/10 | già così | — |
| A.182 | Ricarica Esperta | 25/10 | già così | — |
| A.183 | Conversione dei personaggi esistenti | 25/10 | già così | — |
| A.184 | Incantesimi e Tecniche legati ai Talenti | 25/10 | 27/10 () | — |
| A.185 | Specializzazione del primo livello | 25/10 | già così | — |
| A.186 | Numero non usato (il 25/10 non è servito) | — | mai usato | — |
| A.187 | Si sale di livello solo con i PX | 28/10 | 28/10 | — |
| A.188 | Incantesimi: il giocatore cambia, ma le regole valgono | 28/10 | 28/10 | — |
| A.189 | Il trasformatore e la regola del «niente travaso» | 30/10 | 30/10 | — |
| A.190 | Il pacco del Gehemmapuker | 30/10 | 01/11 | — |
| A.191 | I moduli IAS | 30/10 | 01/11 | — |
| A.192 | L’energia dei mezzi: Autovettura e Scout | 30/10 | 31/10 | — |
| A.193 | Le riserve salvate in Lx, UE o ore | 30/10 | 31/10 | — |
| A.194 | Il Dragomedusa: PX e GS | — | 29/10 | — |
| A.195 | Lo scudo Punisher Wächter | 30/10 | 01/11 | — |
| A.196 | La Neverlost nella scheda dei veicoli e nella plancia | 30/10 | 01/11 | — |
| A.197 | Il premio di fine Atto non si duplica | 30/10 | 30/10 | — |
| A.198 | Le sagome più grandi e la scala della mappa | 30/10 | 30/10 | — |
| A.199 | I danni con moltiplicatore | 30/10 | 30/10 | — |
| A.200 | L’Iniziativa dei PNG umani | 30/10 | 30/10 | — |
| A.201 | I nomi dei draghi metallici | 30/10 | 30/10 | — |
| A.202 | La Murena della Roccia cucciolo | 30/10 | 30/10 | — |
| A.203 | La Madre delle Murene | 30/10 | 30/10 | — |
| A.204 | L’ordine delle misure dei draghi | 30/10 | 30/10 | — |
| A.205 | Diplomazia e Oratoria | 30/10 | 30/10 | — |
| A.206 | Parata a Mani Nude del Lottatore | 30/10 | 30/10 | — |
| A.207 | Natura del danno e AC delle armi | 30/10 | 30/10 | — |
| A.211 | «Appreso» lo conferma il Direttore | 30/10 | 02/11 | — |
| A.213 | Incantesimi aggiunti prima della distinzione | 30/10 | — | — |
| A.214 | Pacchi da 15 e 50 getti, IAS: peso e formato | — | — — ritirata: la risolvono i manuali del 30/10 | — |
| A.215 | Le celle e i caricatori si tolgono, si riempiono e si rimettono | 30/10 | 02/11 | — |
| A.216 | Le riserve salvate in ore | — | — — ritirata: la risolve la A.193 | — |
| A.217 | Vecchi Banchi e Moduli | 30/10 | — | — |
| A.218 | Il Bestiario v0.64 | 30/10 | — | — |
| A.219 | «Chiudi la giornata» | 30/10 | — | — |
| A.220 | Le Ferite abbassano l’Iniziativa anche dei personaggi | 02/11 | 02/11 | — |
| A.221 | Il Magistrale su un ×5 | 02/11 | — | — |
| A.222 | Il Dragomedusa | 03/11 | 04/11 | — |
| A.223 | La testa della Madre delle Murene | 03/11 | 04/11 | — |
| A.224 | La roccia | 03/11 | 04/11 | — |
| A.225 | Le distanze nella scala della scena | 03/11 | 04/11 | — |
| A.226 | Lo Scout della campagna, FIAT LUX | — | 05/11 — superata in un punto dalla A.257 (08/11) | — |
| A.227 | I ricambi del FIAT LUX | 02/11 | 05/11 | — |
| A.228 | Le frazioni | 02/11 | 05/11 — superata dalla A.252 (07/11) | — |
| A.229 | Specializzazioni di Potere per Classe | 01/11 | 02/11 | — |
| A.230 | Armi Inastate e Archi e Balestre | 02/11 | 02/11 | — |
| A.231 | La CyberArma di Dimitri | 02/11 | 02/11 — il comando è in sezione 8 | — |
| A.232 | Specializzazioni ai pugni con i Guanti | 02/11 | 04/11 | — |
| A.233 | Capitolo, scena e rinnovo degli usi | 02/11 | 05/11 | — |
| A.234 | Prova di Potere del Doppio getto | 02/11 | 04/11 | — |
| A.235 | La CyberArma degli Armamenti aggiornati | 02/11 | 02/11 | — |
| A.236 | Batteria interna della CyberArma | 02/11 | 04/11 | — |
| A.237 | NEC della CyberArma convertita | 02/11 | 04/11 | — |
| A.238 | La Neverlost in una scena in Q Base | 03/11 | 04/11 | — |
| A.239 | Le munizioni della Neverlost | 02/11 | 05/11 | — |
| A.240 | La Neverlost non è a listino | — | 05/11 | — |
| A.241 | Le Specializzazioni tolte che non sono di Potere | — | — — ritirata: confluita nella A.230 | — |
| A.242 | Il documento Talenti, Specializzazioni e Maestrie v1.1 | — | — | — |
| A.243 | Quanto costa togliere e mettere una cella (con A.249) | — | 08/11 | — |
| A.244 | Quanto tempo per riempire i caricatori | 06/11 | 08/11 | — |
| A.245 | Le celle danneggiate | 06/11 | 08/11 | — |
| A.246 | La Corruzione del frammento Viola | 06/11 | 08/11 | — |
| A.247 | Il punto forzato oltre il limite | 06/11 | 07/11 | — |
| A.248 | Chi riassegna i punti divenuti inefficaci | 06/11 | 07/11 | — |
| A.249 | Quanto costa togliere e mettere un caricatore — **vedi A.243** | 06/11 | vedi A.243 | 180 |
| A.250 | Il caricatore parziale è pronto | 06/11 | 08/11 | — |
| A.251 | Come si alimenta la CyberArma modificata | 06/11 | 08/11 | — |
| A.252 | Niente frazioni nelle riserve | 06/11 | 07/11 | — |
| A.253 | Decollo e atterraggio della Neverlost | 06/11 | 08/11 | — |
| A.254 | Dove si può mettere la testa della Madre delle Murene | 06/11 | 08/11 | — |
| A.255 | La Murena eterea dentro la roccia | 06/11 | 08/11 | — |
| A.256 | Il prezzo di vendita degli artefatti | 06/11 | 08/11 — due voci non tornano: sezione 4 | — |
| A.257 | Quanto vale il FIAT LUX | 06/11 | 08/11 | — |
| A.258 | Gli Eretici e il vecchio catalogo dei nemici | 06/11 | 08/11 | — |
| A.259 | L’uso dei Capolavori | 06/11 | 08/11 | — |
| A.260 | Quanto dura una carica della CyberArma convertita | 15/11 | 16/11 — supera la A.251 | — |
| A.261 | La formula del prezzo contro i prezzi già scritti nei manuali | — | 14/11 — due voci non tornano: sezione 4 | — |
| A.262 | Il coefficiente dell’«Epica» | — | 14/11 | — |
| A.263 | Grado e SnT dell’Anello con Rigenerazione 9 | — | 14/11 | — |
| A.264 | Quanto vale un accumulatore di ricambio scarico | — | 14/11 | — |
| A.265 | La potenza della CyberArma | — | 14/11 | — |
| A.266 | I NEC in cariche o in Unità Energetiche | — | 14/11 | — |
| A.267 | Adeguamento straordinario e diminuzione del VA | 15/11 | 16/11 | — |
| A.268 | Lo stato dei sette personaggi | 15/11 | — — ritirata da noi | — |
| A.269 | «Armi da Guerra», «Spada» e «Spade» | 15/11 | 16/11 — resta la prosa del §9.6: sezione 4 | — |
| A.270 | Parata a mani nude del Lottatore | 15/11 | 14/11 | — |
| A.271 | Che CyberArma ha Dimitri | — | 17/11 — il file di Dimitri: sezione 8 | — |
| A.272 | Da che livello si fa l’adeguamento | — | 16/11 — la scelta della strada è tua | — |
| A.273 | Creature con due forme | 17/11 | 18/11 | 218 |
| A.274 | Attacchi senza Natura del danno | 17/11 | 18/11 | 218 |
| A.275 | Taglia e ingombro | 17/11 | 18/11 | 218 |
| A.276 | Attacchi con più componenti di danno | 17/11 | 18/11 | 218 |
| A.277 | Collocazione delle regole comuni nel Bestiario | 17/11 | — — correzione al tuo manuale; le schede miste: sezione 4 | — |
| A.278 | Denominazioni delle sei armi | 17/11 | 18/11 | 218 |
| A.279 | Profili del manuale che l’app non offre | 17/11 | 18/11 | 218 |
| A.280 | FIAT LUX ASA: l’arco frontale sulla mappa | 18/11 | 18/11 — la mappa non controlla i settori (sez. 4); il manuale dice ancora 120° (sez. 5) | 223 |
| A.281 | Redistribuzione dei punti liberi e correzioni di Dimitri | 18/11 | 19/11 | 225 |
| A.286 | Concessione individuale del livello 8, e Titolo per i PX | 18/11 | 18/11 | 223 |
| A.287 | Gli incantesimi liberi di Dimitri | 18/11 | già così | 216 |
| A.288 | Gli attacchi di ogni forma dei licantropi, e i bersagli dell'Ammantato | 19/11 | 19/11 | 227 |
| A.289 | Il Modulo al plasma Banshee: Capitol, non Bauhaus | 19/11 | già così | 225 |
| A.290 | Balestre d’osso e quadrelli dei Mutanti | 19/11 | 19/11 | 225 |
| A.291 | Le Pietre di Luna intere | 19/11 | 19/11 | 225 |
| A.292 | Il peso della Cartuccia Stabilizzante | 19/11 | 19/11 | 225 |
| A.293 | Dimitri: le correzioni di Caratteristica del 2 novembre | 19/11 | 19/11 | 225 |
| A.294 | Le funzioni dell'Elmetto Recon ASA | 19/11 | 20/11 | 228 |
| A.295 | Le voci SIA nel catalogo, e i soprabiti dei PG | 19/11 | 20/11 — la migrazione del soprabito: nell’istantanea del 27/11 resta da fare solo per Botha (il 21/11 erano cinque); sezione 8 | 228 |
| A.297 | Il tiro dei PV e dei PM alla salita di livello | 19/11 | 20/11 | 228 |
| A.298 | Pietre di Luna: l'ultimo contatto e l'avviso «Verifica il vincolo» | 19/11 | 20/11 | 228 |
| A.299 | L’AR segue la forma del licantropo | 29/11 (mail) | 03/12 — cinque licantropi: AR 0 da umanoidi, `arAttuale` | 275 |
| A.300 | Lo Sciacallo mannaro a tre forme | 29/11 (mail) | 03/12 — morso, pugnale, entrambi; AR 1 provvisoria (A.320), il cambio di forma non scala PM (A.321) | 275 |
| A.302 | I due «120°» del FIAT LUX e il doppio nome «Veloce»/«Rapida» nel Manuale dei Veicoli | 29/11 (mail) | chiusa: la Veicoli 0.25 scrive «settore frontale di 180°» anche in didascalia e «Veloce» ovunque (letta nel lotto 260, nessun valore cambia; la 0.25 si recepisce con i ventidue mezzi, A.304) | 260, 271 |
| A.303 | Un numero di versione nuovo a ogni pubblicazione, anche per un paragrafo | 29/11 (mail) | 02/12 — scritta come regola di Davide nel protocollo (`docs/protocollo-davide.md`) | 271 |
| A.306 | Warden TC: peso, Qualità, PS, PI e Reperibilità dei due moduli e del Cofanetto | 29/11 (mail) | 30/11 — moduli 0,5 kg, Non comune, PS 12, 4 PI, Molto rara; Cofanetto Molto rara; nessuno dei sette li porta | 262 |
| A.307 | Il cristallo Viola del Tecnomante: 1d8 Magico senza bonus fisso | 24/11 | già così — verificato nei dati il 26/11 (il Viola non ha il bonus fisso, e porta la Corruzione del singolo frammento) | 255 |
| A.308 | Il focalizzatore Verde sulla CyberArma di Dimitri | 21/11 | 23/11 — sì, installato (riferito da Marcello; scritto poi nell’E&L del 24/11). Applicata: VA 10, danno 1d8+2, Parata 9 solo con l’arma manifestata, dichiarato nei dati per quell’esemplare | 240 |
| A.309 | Le voci di CyberArma visibili sono cinque | 24/11 | 26/11 — cinque CyberArma nel catalogo, una per colore; originale, Batteria Verde e NeC restano `non_elencata` (si leggono, non si offrono) e l’alimentazione è un’opzione dello stesso esemplare | 254, 255 |
| A.310 | L’Elmetto Recon ASA: 7.500 cr, Non comune, PS 12, RA | 24/11 | già così — verificato nei dati il 26/11; ASA e SIA restano due voci distinte | 255 |
| A.311 | L’arco di tiro del Mitragliatore Leggero Punisher sullo Scout T4 di serie (domanda del lotto 237) | — | ritirata il 23/11: **errore nostro**, il manuale lo dà (Veicoli 0.23 §10, «rotazione orizzontale di 360° nei limiti degli ostacoli reali»); nei dati l’arco manca ancora e lo scriviamo noi | 239 |
| A.313 | Le correzioni di Caratteristica e i punti Abilità dei livelli passati | 29/11 (mail) | 30/11 — le prime due frasi erano già così (solo un test che le blocca); la terza no: per i punti nuovi conta il VA visibile quando si assegnano. Nessun file di personaggio toccato | 262 |
| A.314 | Le cariche della CyberArma: 10 CM di conversione e 5 cariche di NeC, ogni carica intera 10 Round | 29/11 (mail) | 30/11 — i due numeri della conversione erano scambiati nei dati; Dimitri a PM personali non cambia. Domande nuove A.315 (NEC Rosso da 5) e A.316 (prezzo della conversione a 10 CM) | 262 |

## Voci senza numero (manuali recepiti, schede, lavori nostri)

| Oggetto | Applicata | Lotto |
| :---- | :---- | :---- |
| I manufatti lunari dei Mutanti | 18/11 | 219 |
| La Parata \+1 del Verde e il danno Magico dei Quadrelli | 18/11 | 220 |
| Cancellare un record dal registro dei veicoli | 18/11 | 218 |
| Anello con Rigenerazione 9 | 05/11 | — |
| Revisione «Cariche Mistiche» | 04/11 | — |
| Esiti dei tuoi test del 24/10 | 25/10 | — |
| Incantesimi: scelta affidabile | 27/10 | — |
| I personaggi non si perdono con un aggiornamento | 26–27/10 | — |
| Esploratore, Specializzazioni dei Talenti a scelta; «minimo 1» ai 2 \+ Mod INT… | — | — |
| PV e PM attuali al passaggio di livello | 27/09 | — |
| 18 Talenti magici e mistici nuovi del 27/09 | 27/09 | — |
| Manuale degli Armamenti v0.52 e v0.53 | 28/09 | — |
| Manuale del Giocatore del 27/09 | 28/09 | — |
| Manuale dei Mostri 0.23 — catalogo completo | 16–18/10 | — |
| Stati 1/11–11/11 | 09/10 | — |
| Manuale dell’Equipaggiamento 0.6 | 09/10 | — |
| Magia §27 — Artefatti consumabili | 09/10 | — |
| Manuali del 12/10 (Giocatore 0.48, Armamenti 0.61) | 13/10 | — |
| Manuale dell’Equipaggiamento 0.8, §§10.8–10.11 | 19/10 | — |
| Le due distanze dei manufatti lunari (Parata +1 del Verde, danno Magico dei Quadrelli) | 18/11 | 220 |
| Il Morente, per intero (§§5.14.2–5.14.3 e la tua A.159 completa) | 13/11 | 193 |
| Il profilo delle Abilità 4/7/9/4 del Giocatore 0.62 | 13/11 | 192 |
| L’adeguamento delle Abilità, pronto e da fare al tavolo | 13/11 e 16/11 | 194, 207 |
| Il Bestiario alla 0.69, campo per campo | 15–16/11 | 203–205 |
| Le armi del catalogo alla 0.86, poi 0.87 | 16/11 e 18/11 | 206, 223 |
| I venticinque modelli PNG generici (Mostri 0.67) | 14/11 | 197 |
| I prezzi degli Artefatti, letti dal manuale | 14/11 | 195 |
| I riferimenti che non puntano a niente (mezzi e pedine) | 15/11 | 201, 202 |
| I manuali nuovi recepiti: Giocatore 0.64, Magia 1.19, Armamenti 0.87, Equipaggiamento 0.42, Veicoli 0.19, Mostri 0.69, Direttore 0.51 | 17–18/11 | 209–214, 223 |
| I focalizzatori della CyberArma nei calcoli | 17/11 | 216 |
| I settori di tiro delle armi di bordo, nei dati | 17/11 | 213 |
| Il valore del FIAT LUX: 188.510 cr, non 189.110 | 17/11 | 214 |
| Gli strumenti da riga di comando non rovinano più i metadati di un personaggio | 17/11 | 210 |
| La serata dell’adeguamento, provata dal lato dei tablet | 15–17/11 | 215 |
| Il lanciatore delle prove non muore più in silenzio | 17/11 | 215 |
| L’app al tavolo, misurata: «Attacca!» legge metà delle righe di ottobre | 18/11 | 220, 221 |
| La serata del 23 rifatta per intero sull’app di oggi | 19/11 | 224 |
| La soglia del «Lancia!» misurata in pixel veri a ogni giro di test | 19/11 | 223, 224 |
| I tre manuali del 19/11 recepiti: Giocatore 0.65, Armamenti 0.89, Veicoli 0.21 | 20/11 | 229 |
| Magia 1.20 e Armamenti 0.90: il Warden TC nel catalogo, l’artiglieria no | 20/11 | 231 |
| Un test nuovo: un dato non può contraddire una tua risposta approvata | 20/11 | 229 |
| I cinque cristalli focalizzatori della CyberArma (A.246, A.251, A.260 e §7.25.5) | 23/11 | 235 |
| Il Manuale dei Veicoli si legge in testo semplice: la richiesta di dividerlo è ritirata, ed è merito di Davide | 23/11 | 236 |
| Lo Scout T4 di serie e il FIAT LUX: due profili distinti (Veicoli §16.1, A.284) | 23/11 | 237 |
| Il trasporto a bordo di una nave (ingombro, altezza, piazzola) e il recupero dello scudo solo dentro uno scontro aperto | 23/11 | 238 |
| Giocatore 0.66, Equipaggiamento 0.43 e Direttore 0.52 (veleni e malattie a fasi, playtest a matita): letti, non recepiti | 23/11 | 239 |
| Il collaudo di Davide del 25/11: Dimitri (Armi da mischia), la copia scrivibile dei sette, la riga «Fonte» della CyberArma, le due Neverlost confrontate | 26/11 | 252 |
| Le quattro voci di «Catalogo e interfaccia» del collaudo (valore indicativo, cinque CyberArma, «+1» dell’Elmetto, decollo e «Veloce») | 26/11 | 254 |
| Gli Scudi per categoria (24/11), con il Movimento di Michele | 26/11 | 255 |
| I Salti ordinari a fasce di Atletica (24/11) | 26/11 | 255 |
| Lo strumento della compensazione verifica la premessa prima di scrivere (D1: l’adeguamento di Dimitri nei file che ci arrivano non c’è) | 27/11 | 256 |
| I pulsanti spenti dicono perché al tocco, con una funzione sola (`spento:`, src/ui/spento.js): 43 muti e 65 col motivo nel solo `title`, convertiti; nessun blocco in più né in meno | 27/11 | 258 |

| I blocchi del gruppo E liberati con l’avviso nel diario (sei), quattro passati a B con il motivo | 29/11 | 259 |
| Veicoli 0.25 letta contro la 0.24 (180° e «Veloce»); non recepita, `recepimento_in_attesa` | 30/11 | 260 |
| La CyberArma di Dimitri si attiva: «Attiva» e «Termina» da Combattimento e Inventario, compare in Artefatti | 30/11 | 261 |
| La guida rapida del Direttore e le sue lacune: «Aggiungi i giocatori spuntati allo scontro», «Riapri lo scontro», messaggi di scrittura, copia di prova scrivibile | 01/12 | 264, 265 |
| «Così lo lanci» nella finestra «Lancia» (riquadro a vista, una funzione sola) | 01/12 | 266 |
| Il passo «Incantesimi» della salita dice il vero, e la bozza della salita non si perde (T10 del collaudo) | 01/12 | 267 |
| La griglia delle dodici categorie dell’Inventario (E&L del 30/11), pulsanti alti 44 px, carattere più grande; oggetti non assegnati in «Altro» (A.317–A.319) | 02/12 | 268, 269, 270 |
| Il Doc «Per Davide» in pari con i lotti 258–270 e la sezione 7 col titolo vero (modifica di Marcello su Drive mantenuta) | 02/12 | 271 |
| Cinque ritocchi: contrasto delle categorie vuote, suggerimenti e barra della mappa, nome proposto alle scene nuove, anteprima di «Colpito» mentre si scrive | 03/12 | 273 |
| «Nuova scena di battaglia»; ricognizione e piano per licantropi (A.299–A.300) e calendario unico (A.301), domande A.320–A.327 nel pacchetto | 03/12 | 274 |
| AR per forma dei cinque licantropi e tre forme dello Sciacallo mannaro (AR 1 provvisoria, A.320); un solo «oggi di gioco» nel codice | 03/12 | 275 |
| Veicoli 0.25 recepita; piano dei ventidue mezzi e primo gruppo (Vigilant T4, Carrier T6, Carrier T8); domande A.328–A.331 nel pacchetto | 04/12 | 276 |
| Secondo gruppo: Pursuit T4 con la dotazione di squadra; domanda A.332 nel pacchetto | 05/12 | 277 |
| Le prove automatiche non lasciano più niente nella cartella temporanea del PC (nessuna domanda) | 05/12 | 278 |
| Il Doc «Per Davide» in pari con i lotti 273–277 (domande A.320–A.332), E&L del 05/12 e tre manuali nuovi letti e non recepiti | 08/12 | 279 |
| Colt Hammershot ed Equalizer (E&L del 05/12) e ricognizione di Giocatore 0.70, Armamenti 0.95, Equipaggiamento 0.46; domande A.333–A.335 nel pacchetto | 08/12 | 280 |
| Ingombri, lotto 1 di 5: dati di armi, accessori e protezioni (l’app non li usa ancora); domande A.336–A.338 nel pacchetto | 13/12 | 281 |
| Ingombri, lotto 2 di 5: munizioni, caricatori, granate, razzi, rinforzi, CyberArmi, dotazione ASA; domanda A.339 nel pacchetto | 14/12 | 282 |
| Veicoli 0.26 recepita nel testo (nessun dato cambiato) e ingombri, lotto 3 di 5: Equipaggiamento 0.46, corredi e robot, «a gruppi»; domande A.340–A.342 nel pacchetto | 14/12 | 284 |
