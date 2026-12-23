# Novità in attesa

Aggiornato al 23/12/2026 (lotto 290). Chi le ha chieste è Davide: il 18/12/2026 ha scritto nel Doc «Test e nuove Features per Davide» «procedere con le novità della sezione 3, una alla volta, indicandomi per ciascuna cosa cambia a schermo e come provarla». La richiesta è **registrata e non ancora applicata**: ogni novità si fa in un lotto suo, e a fine lotto si dice a Davide che cosa cambia a schermo e come provarla. Nessuna meccanica nuova finché la novità precedente non è provata.

## Da fare, in quest'ordine

**Prima di tutto, il lotto 287** (torna alla versione precedente dell'app: la voce V di `Mutant.bat`, la copia dell'app prima di ogni aggiornamento): viene **prima dei 51 accessori** e delle altre regole di combattimento, perché senza la rete di sicurezza dell'app ogni novità è un rischio che non si può annullare. Non cambia niente a schermo e nessuna regola.

1. **Punisher nelle schede dei mezzi** — fatta nel lotto 286 (colonne «Natura» e «VA» nella tabella delle armi di bordo; nessun calcolo cambiato).
2. **51 accessori indossabili** (E&L del 15/12; 24 anelli delle Abilità, 4 amuleti e gli altri) — **dati caricati, non mostrati** (lotto 289: `data/equipaggiamento/accessori-indossabili.json`, fuori dall'indice del catalogo, nessuna lista e nessun calcolo li usa). **Per mostrarli** servono: la risposta di Davide su collo e polsi (**A.344**: un solo oggetto al collo o uno per tipo? **A.345**: due braccialetti in tutto?), il collegamento dei due duplicati già nel catalogo (Respiratore autonomo, Maschera filtrante) e la decisione sugli ING di tasche e vani (A.333–A.335, ogni accessorio occupa 1 ING Piccola salvo la Maschera filtrante 2 e il Respiratore 5). «Cosa cambierebbe a schermo» in `docs/diff-lotto289-2026-12-23.md`.
3. **Tiro Ravvicinato** (E&L del 15/12) — **applicato nel lotto 290, da provare da Davide** (test in tre passi in `docs/pacchetto-per-davide-2026-12-23-lotto290.md`): a 1 Q il bersaglio è adiacente e il Tiro Ravvicinato si applica da sé (salvo Bruciapelo con il Contatto); la sola adiacenza non è Contatto; la prima fascia del tiro ordinario è 2–10 Q. Un tiro ordinario a 1 Q avvisa («Spara comunque», riga nel diario) e non blocca. Restano a Davide i casi che il manuale non descrive (A.346).
4. **Raffica ad Area** (E&L del 15/12, §5.10) — area 3 × 3, 10 munizioni, una sola Prova a −6 VA, un colpo per creatura. Cambia gli attacchi sulla mappa. — **è la prossima.**

## Ferme perché aspettano una risposta di Davide

- **Ingombri nei vani** (A.333–A.335): i dati di ING e taglia sono nell'app, non si contano e non si mostrano.
- **Calendario unico e licantropi** (A.322–A.327).
- **FIAT LUX e Neverlost dalla Veicoli 0.26** (A.340).
- **Gli altri 18 veicoli** dei capitoli 16–18.

## Manuali su Drive più avanti del registro (controllo del 19/12/2026)

Letti i soli metadati, non recepiti: **Giocatore 0.73** (registro 0.69; la 0.70 è già letta), **Armamenti 0.99** (registro 0.95), **Magia 1.21** (registro 1.20), **Equipaggiamento 0.53** (registro 0.42; la 0.46 è già letta), **Veicoli 0.27** (registro 0.26). Mostri e Direttore invariati. Ogni recepimento è un lotto a sé, con confronto prima di toccare i dati.
