# La rete di sicurezza del tavolo

Se prima di una serata qualcosa si rompe. Tutto si fa sul PC dove si gioca, da `Mutant.bat`.

**I personaggi veri** sono i file `.json` nella cartella dei personaggi (voce **C «Controlla lo stato»**, riga «Cartella dei personaggi»). Per ognuno conta quello scritto dopo «attuale:»; i più vecchi sono la sua storia. Gli zip, gli esempi e le cartelle `COPIA-DI-PROVA` non sono i personaggi.

## 1. Prima della serata (cinque minuti)

1. Voce **1 «Avvia Mutant»**, poi **«Tavolo del Master»**.
2. **«Salva sessione»**: crea `sessione_data_ora.zip` nella cartella `salvataggi`, accanto a quella dei personaggi.
3. **«Manda lo stato»**: crea `mutant-stato_data_ora.zip` nella cartella scelta con la voce **9 «Impostazioni»**, punto 3.
4. Copia lo zip `sessione_…` in `Documenti\Mutant copie buone`, senza rinominarlo. Tienine cinque.
5. **«Stampa del gruppo»**, **«Stampa»**, «Salva come PDF» con «Grafica di sfondo». Controlla che ci siano tutti.

## 2. Dopo un aggiornamento (dieci secondi)

1. In fondo alla pagina iniziale leggi «Versione del …».
2. Apri un personaggio.
3. Apri **«Inventario»**.

**Torna indietro se:** la pagina è bianca; compare il riquadro «Cartella personaggi/» con «non leggibile»; manca un personaggio; livello o punti esperienza sono più bassi; l'Inventario è vuoto.

## 3. Tornare indietro

**Tutti i personaggi:**

1. Voce **4 «Ripristina un salvataggio»**.
2. Scegli il numero di uno zip **di prima del guaio**, guardando l'ora. Non per forza il primo.
3. Rispondi **S** per spegnere Mutant e **S** a «Procedo?». Se chiede di scrivere una parola, scrivi quella.
4. Voce **1**. Se un tablet lo chiede, premi **«Aggiorna»**, non «Tieni la mia».

Tornano a quell'ora anche scontri, veicoli e mappe. Lo stato di adesso resta in `prima-del-ripristino_….zip`. Una copia da «Mutant copie buone» va prima rimessa in `salvataggi`.

**Un solo personaggio**, dallo zip `mutant-stato_…`:

1. Premi «Spegni Mutant».
2. Sposta in un'altra cartella (non cancellare) il suo file «attuale» e ogni suo file più nuovo di quello che rimetti.
3. Apri lo zip e copia il suo file nella cartella dei personaggi.
4. Voce **1** e controlla la scheda.

**La versione di prima dell'app:** non si può. Non esiste uno strumento. Per questo aggiorna almeno il giorno prima.

## 4. La sera stessa, se niente funziona

Si gioca con i PDF del punto 5: Punti Vita, Punti Magia e munizioni a matita. Se Mutant si accende, una scheda si stampa da **«Azioni»**, **«Stampa»**. **A Mutant spento non contare sulla stampa**: esce senza impaginazione.

## 5. File veri e copia di prova

`Mutant.bat` (porta 3000) usa i file veri: niente prove lì. Le novità si provano con `node tools/copia-di-prova.mjs`, che prepara una copia e scrive il comando per la porta 3001.

---

## Cosa manca

Lotto 285: passi provati il 14/12/2026 su una copia con personaggi finti.

- Tornare alla versione precedente dell'app: non si può. Proposta: la voce 2 salvi anche l'app in uno zip, e una voce nuova la rimetta.
- La voce 4 non elenca le istantanee `mutant-stato_…`. Proposta: aggiungerle all'elenco.
- L'istantanea non ha una voce in `Mutant.bat`. Proposta: farla anche con la voce 3.
- La voce 5 apre `salvataggi` nella cartella dell'app, che può non essere quella dei dati. Proposta: aprire quella dei dati.
- A Mutant spento la stampa perde l'impaginazione. Proposta: caricarla all'apertura dell'app.
