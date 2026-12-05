# I ventidue mezzi dei capitoli 16–18: ricognizione e piano (lotto 276, 04/12/2026)

Fonti rilette: Manuale dei Veicoli **0.25** (Drive 28/11 11:46:06 UTC; l'esportazione in testo semplice di oggi ha la stessa impronta della copia salvata, `dea5140a87cd`), `docs/mail-davide-2026-11-29.md`, `docs/diff-lotto260-2026-11-30.md`. Approvazione: A.304 e A.305 (mail del 29/11): «Approvati i 22 modelli dei capitoli 16–18… Il Direttore assegna i mezzi e i PG che usano lo stesso veicolo di gruppo rimandano allo stesso esemplare. I dieci sistemi di artiglieria compaiono nelle schede dei veicoli che li montano.»

## 1. I ventidue mezzi

Stato nell'app **prima** di questo lotto: **0 presenti e corretti, 0 presenti ma diversi, 22 assenti.** Lo Scout T4 del §16.1 c'è già (lotto 237) e non è uno dei ventidue. Categoria di tutti: **terra**; aria e acqua: nessuno.

| N. | Mezzo | § | Tipo | Posti | MAN | Armi | Scudo | Riserva Blu | Gruppo |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Recon T6 | 16.2 | ruote, ricognizione | 6 | 0 | Punisher | no | sì | 3 |
| 2 | Vigilant T4 | 16.3 | ruote, pattugliamento | 8 | 0 | Punisher | no | no | **1** |
| 3 | Inspector T6 | 16.4 | ruote, ispezione | 6 | −1 | Punisher | no | sì | 3 |
| 4 | Carrier T6 | 16.5 | ruote, trasporto | 10 | −1 | Punisher | no | no | **1** |
| 5 | Carrier T8 | 16.6 | ruote, trasporto | 18 | −2 | Punisher | no | no | **1** |
| 6 | Carrier TC | 16.7 | cingoli, trasporto | 27 | **−3** | 2 Punisher | no | no | 4 |
| 7 | Vanguard TC | 16.8 | cingoli, fanteria | 11 | −2 | cannone, Punisher, missili | no | no | 7 |
| 8 | Lancer TC | 16.9 | cingoli, carro leggero | 3 | 0 | cannone, Punisher | 100 | sì | 7 |
| 9 | Guardian TC | 16.10 | cingoli, carro medio | 3 | −2 | cannone, Punisher | 200 | sì | 7 |
| 10 | Bastion TC | 16.11 | cingoli, carro pesante | 4 | **−4** | cannone, 2 Punisher | 400 | sì | 7 |
| 11 | Thunder TC | 17.1 | cingoli, artiglieria | 4 | **−3** | obice, Punisher | no | no | 8 |
| 12 | Storm T8 | 17.2 | ruote, lanciamissili | 4 | −2 | 2 batterie, Punisher | no | sì | 8 |
| 13 | Sentinel TC | 17.3 | cingoli, contraerea | 4 | −2 | autocannoni, missili, Punisher | 100 | sì | 8 |
| 14 | Overwatch T8 | 17.4 | ruote, comando | 8 | −2 | Punisher | 100 | sì | 5 |
| 15 | Pioneer TC | 17.5 | cingoli, genio | 4 | **−3** | Punisher | 100 | sì | 6 |
| 16 | Atlas T8 | 17.6 | ruote, rifornimento | 4 | −2 | Punisher | 100 | sì | 5 |
| 17 | Forge T8 | 17.7 | ruote, officina | 6 | −2 | Punisher | 100 | sì | 5 |
| 18 | Titan TC | 17.8 | cingoli, recupero | 8 | **−3** | Punisher | 200 | sì | 6 |
| 19 | Lifeline T6 | 17.9 | ruote, ambulanza | 8 | −1 | Punisher | 100 | sì | 5 |
| 20 | Warden TC | 17.10 | cingoli, contenimento OS | 10 | **−3** | Punisher | 200 | sì | 6 |
| 21 | Pursuit T4 | 18.1 | SUV urbano | 5 | +2 | nessuna | no | no | 2 |
| 22 | Pursuit T4 SIA | 18.3 | SUV urbano | 5 | +2 | nessuna | no | sì | 3 |

## 2. Che cosa serve a un mezzo per essere «completo»

| Campo | Il motore lo sa già? |
|---|---|
| nome, paragrafo, tipo, descrizione, prezzo, Reperibilità, Qualità, PS Integrità | sì |
| posti (conducente + passeggeri), chi è a bordo, salire e scendere sulla mappa | sì |
| composizione dell'equipaggio («pilota e capomezzo/artigliere; …») | **no** → campo nuovo di solo testo (`equipaggio.composizione`), fatto col gruppo 1 |
| MOV, quattro andature, MAN da −2 a +2 | sì |
| **MAN −3 e −4** | **no**: la tabella §1.4 va da +2 a −2 (A.328) → gruppo 4 |
| PI delle tre strutture, AR, Corazzato, proprietà | sì |
| armi di bordo già nel catalogo (Punisher), munizioni, arco | sì |
| **cannoni, obice, autocannoni, missili** (Armamenti §§7.28.2–7.28.3) | **no**: non sono nel catalogo delle armi; area d'impatto, tiro indiretto, raffiche a un tiro, ricarica a uomo, intercettazione → gruppi 7 e 8 |
| energia Rossa e Verde, aria, chiusura della giornata | sì |
| **riserva Blu** (sensori, designazione, strumenti) | **no** (solo la Neverlost, con regole sue) → gruppo 3 |
| **scudo energetico veicolare** (attivazione a MEC Blu per un'ora, recupero dopo tre Round) | **a metà**: c'è lo scudo della Neverlost, con attivazione e recupero diversi → gruppo 5 |
| ingombro sulla mappa, trasporto (ingombro, piazzola, passaggio, massa) | sì (fino a 34 Q) |
| immagine del token | sì, ma per questi mezzi non c'è: il token mostra le iniziali |
| costo dei ricambi per PI, officina | sì il campo; **il manuale non dà il valore** (A.329) |
| bombole: prezzo, peso, tempo di ricarica | sì il campo; **il manuale non dà il valore** (A.330) |
| **moduli** (contenitori dell'Atlas, officina del Forge, gru e traino del Titan, barelle e iniettori del Lifeline, moduli mistici del Warden) | **no**: oggi possono essere solo testo nei «sistemi» → gruppi 5 e 6 |
| **dotazione di squadra** (15 voci, §18.2) | testo sì, elenco con quantità e pesi no → gruppo 2 |

## 3. Regole scritte in più posti

Sei. Le prime cinque toccano il gruppo 1 e sono state unificate in questo lotto.

| N. | Regola | Dove stava | Che cosa si è fatto |
|---|---|---|---|
| 1 | Profilo di un'arma di bordo | ricopiato nel veicolo e nel catalogo delle armi | un mezzo nuovo scrive solo `rif` e come è montata; i numeri vengono dal catalogo (`src/veicoli-risolvi.js`) |
| 2 | Accumulatore: cariche, peso, prezzo, ricarica | ricopiato in ogni profilo, in `nec.json` e in `regole.json` | tabella dei formati in `veicoli.json → formati_energia`; peso e prezzo da `nec.json`, tariffa da `regole.json` |
| 3 | Autonomia in km, ore per bombola, cariche totali | numero derivato scritto a mano e poi controllato | calcolato dallo stesso modulo |
| 4 | Posti: «N (conducente + M)» | scheda, stampa, tre numeri scritti nel profilo | una funzione (`testoPosti`); un mezzo nuovo scrive posti e conducenti, i passeggeri si calcolano |
| 5 | Q per andatura (MOV × moltiplicatore) | `movimentoMassimo` e la vista del personaggio | una sola funzione |
| 6 | Limiti della MAN (−2…+2) | validatore, form «scritto a mano», fasce | **non toccata**: la cambia il gruppo 4, dopo la A.328 |

Resta dichiarato: i profili di prima (autovettura, Scout MK4, Scout T4, Neverlost) continuano a scrivere i loro numeri; un test fallisce se non coincidono con la tabella dei formati o col catalogo delle armi.

## 4. Il piano a gruppi

Un gruppo per volta; il successivo parte quando Davide ha provato il precedente.

| Gruppo | Mezzi | Perché insieme | Stima | Che cosa vede Davide | Come si prova |
|---|---|---|---|---|---|
| **1 (fatto)** | Vigilant T4, Carrier T6, Carrier T8 | ruote, solo Punisher, solo Rosso e Verde, MAN entro la tabella | 1 lotto | tre voci in «Aggiungi veicolo» | aggiungere, mettere in scena, salire e scendere, confrontare la scheda col manuale |
| 2 | Pursuit T4 | urbano senza armi; porta la dotazione di squadra | mezzo lotto | la voce e l'elenco della dotazione | come sopra, più il confronto delle 15 voci |
| 3 | Recon T6, Inspector T6, Pursuit T4 SIA | la riserva Blu e il suo consumo ad attivazione | 1 lotto | terza riserva nella scheda | attivare la scansione e vedere la carica scendere |
| 4 | Carrier TC | MAN −3, due Punisher | mezzo lotto, dopo la A.328 | la voce | Pilotare con MAN −3 |
| 5 | Atlas T8, Forge T8, Lifeline T6, Overwatch T8 | scudo veicolare a MEC Blu; supporto con il solo Punisher | 2 lotti | scudo attivabile, recupero | attivare, colpire, tre Round senza colpi |
| 6 | Pioneer TC, Titan TC, Warden TC | cingolati con scudo, MAN −3 e attrezzature; il Warden ha i moduli mistici (§28.6 Magia, già nel catalogo) | 1–2 lotti, dopo 4 e 5 | le voci e i sistemi | come sopra |
| 7 | Vanguard, Lancer, Guardian, Bastion TC | cannoni e missili anticarro (A.305) | 2 lotti | armi pesanti nella scheda | sparare, ricaricare dall'interno |
| 8 | Thunder TC, Storm T8, Sentinel TC | obice, tiro indiretto, area, intercettazione | 2 lotti | idem | area d'impatto sulla mappa |

Totale: 3 + 1 + 3 + 1 + 4 + 3 + 4 + 3 = **22**. I 19 non ancora fatti sono dichiarati uno per uno in `veicoli.json → da_recepire`.

## 5. Domande per Davide

**A.328 — MAN −3 e −4.** Sei mezzi hanno MAN −3 o −4 (Carrier TC, Thunder, Pioneer, Titan, Warden: −3; Bastion: −4), ma la tabella del §1.4 va da +2 a −2. Si estende la tabella (con quali nomi delle fasce) o le schede sono da correggere? *Nel frattempo:* quei sei mezzi non sono nel catalogo; un mezzo «scritto a mano» tiene la MAN fra −2 e +2.

**A.329 — Riparazioni dei mezzi dei capitoli 16–18.** Le schede non danno il costo dei ricambi per PI né la tariffa d'officina (il §9.1 dice che quelli dell'autovettura valgono solo per lei). Quanto costano? *Nel frattempo:* la riparazione si registra lo stesso e il costo dei ricambi si legge «da definire»; nessuna tariffa d'officina.

**A.330 — Bombole «dimensionate per l'impianto».** Prezzo, peso, tempo e costo di ricarica non ci sono (non abbiamo copiato quelli dello Scout). Quali sono? *Nel frattempo:* «Ricarica le bombole» riporta le ore al pieno e scrive «costo e tempo da definire».

**A.331 — Due o più accumulatori.** Con «2 MEC Rossi: 20 cariche», un ricambio è un MEC solo o l'insieme? E da quale dei due si consuma? *Nel frattempo:* le cariche sono un numero solo (20) e «Aggiungi un ricambio pieno» aggiunge un insieme pieno.

## 6. Dove un dato strano potrebbe fermare il tavolo

| Caso | Che cosa succede |
|---|---|
| Ricambi per PI assenti | la riparazione procede, il costo è «da definire», non zero |
| Bombole senza prezzo e tempo | prima il pulsante sarebbe rimasto spento dicendo «già piene», il falso: ora ricarica le ore e dice che cosa manca |
| Nessuna immagine del token | iniziali sul token |
| 18 o 27 posti | il pannello «A bordo» conta n su N; oltre la capienza vale la regola di oggi |
| MAN fuori tabella, scudo, Blu | il mezzo non è nel catalogo; il Direttore può usarlo «scritto a mano» |
| Mezzo di 9 × 4 Q | entro il limite di 34 della mappa |
| Un profilo che scrive un numero in due posti | l'app lo segnala all'avvio fra gli errori dei dati: lo vede chi prepara, non il tavolo |

## Stato

- Gruppo 1: **fatto** (lotto 276).
- Gruppo 2: **fatto** (lotto 277, Pursuit T4 con la dotazione di squadra; A.332). Restano i gruppi 3–8, 18 mezzi.
- Veicoli 0.25: **recepita** (edizione e testo); `data/veicoli.json` resta dichiarato alla 0.19 per i profili di prima, i tre nuovi dichiarano `fonte_edizione` 0.25.
