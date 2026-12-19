# Risposte del master

Decisioni di Davide sui punti ambigui o errati dei manuali. **In caso di conflitto fra i
manuali e questo documento vale questo documento** (vedi CLAUDE.md). Ogni decisione indica
dove è stata applicata nei dati o nel codice.

## 25 settembre 2026

1. **Esploratore, Specializzazioni dei Talenti a scelta** (§3.5.2 non le indica).
   Terrestre: Segni di Passaggio, Adattamento Estremo. Spaziale: Mappa Mentale, Rotta
   Alternativa. Comune: Avanguardia.
   → `data/classi.json`, Esploratore.

2. **Incantesimi liberi «2 + Mod INT»: minimo 1**, sia per l'Addestramento Taumaturgo sia
   per Usufruitore di Magia (con INT 1–2 la formula darebbe un numero negativo).
   → `data/regole.json` (`taumaturgo.incantesimi_liberi.minimo`), `data/talenti_liberi.json`
   (Usufruitore di Magia), `incantesimiLiberi()` in `src/calc.js`.

3. **Quote di Classe per macrofamiglia**: si spendono liberamente fra le tre
   specializzazioni della macrofamiglia (es. «3 Fisici» = qualunque combinazione di
   Elementi, Cambiamento, Manifestazione).
   → `data/regole.json` (`taumaturgo.quote_classe`).

4. **Incantesimi liberi di qualunque famiglia**: quelli dell'Addestramento Taumaturgo e di
   Usufruitore di Magia possono essere di qualunque macrofamiglia e specializzazione.
   → `data/regole.json` (`taumaturgo.famiglie_incantesimi_liberi`).

5. **Livello massimo degli incantesimi per Gradi taumaturgici complessivi**: tabella del
   master, diversa dalla formula del Manuale della Magia (sezione 1: «3 volte i Gradi
   taumaturgici complessivi, fino a 18», cioè 3, 6, 9, 12, 15, 18).

   | Gradi | I | II | III | IV | V | VI |
   |---|---|---|---|---|---|---|
   | Livello massimo | 3 | 8 | 11 | 14 | 17 | 18 |

   Sono ammessi gli incantesimi con livello base non superiore al livello massimo: al 1°
   livello (I Grado) quelli di livello base 1 e 3. Questo chiude anche la domanda aperta
   sul 1° livello.
   → `data/regole.json` (`taumaturgo.livello_massimo_per_gradi`, con nota sulla
   discrepanza), `livelloMassimoIncantesimi()` in `src/calc.js`.

6. **Al 1° livello sono massimizzati sia il dado dei PV sia quello dei PM.** Il §2.12 e il
   §3.3 del Manuale del Giocatore (che massimizzano solo i PV) contengono un errore. Alla
   creazione il tiro dei PM non esiste più (né nelle scelte né nell'interfaccia); nei Gradi
   successivi al primo i dadi di PV e PM si tirano come prima. I personaggi salvati con un
   tiro dei PM alla creazione lo perdono al caricamento e i PM si ricalcolano.
   → `data/regole.json` (`creazione.dado_pm_massimizzato`), `puntiMagiaCreazione()` in
   `src/calc.js`, `src/character.js`.

## 26 settembre 2026

Testi completi, parola per parola: `docs/risposte-master-2026-09-26.md` (copia del Google Doc
«E&L – Risposte e correzioni approvate»). Il master dice di averli già inseriti nei manuali
condivisi (Giocatore §§1.2.3, 2.1, 2.11, 2.14, §8.6, §8.6.10; Magia sezioni 1, 2, 6).

7. **Descrizioni delle sei Caratteristiche** (A.1): due-tre frasi ciascuna, per il §2.1 e i
   tooltip.
   → `data/caratteristiche.json` (`descrizione`), testo del master parola per parola.

8. **La Prova Salvezza Volontà usa Carisma (CAR) al posto di Intelligenza (INT)** (A.1), con
   il modificatore specifico delle Salvezze; restano base 8, Addestramento, Avanzamento e
   Corporazione. Differenza per i personaggi esistenti: modificatore di CAR meno quello di INT.
   → `data/caratteristiche.json` (`salvezze`, Volontà → CAR); calcolo, tooltip e stampa
   seguono il dato. Esempio del §2.14 (Agente, INT 5 e CAR 5): Volontà resta 9. Collaudo:
   Varek 9 → 10, Sorella Ilaria 14 → 13, Dex 12 → 11.

9. **Schede dei Talenti di magia** (A.2.1–A.2.14): tipo, prerequisiti, molteplicità e testo di
   Usufruitore di Magia, Potenziale Mistico Migliorato, Incrementare Incantesimi, Lancio in
   Combattimento, Focalizzazione Migliorata, Contromagia, Contromagia Migliorata, Incantesimi da
   Lancio, Conversione Migliorata, Recupero Meditativo, Meditazione Migliorata, Meditazione
   Estesa, più i nuovi **Contromagia Universale** e **Magia Occultata**. Punti da ricordare:
   - «capacità personale di lanciare Incantesimi» = Addestramento Taumaturgo oppure Usufruitore
     di Magia; Usufruitore è incompatibile con l'Addestramento Taumaturgo e con Risorse
     Interiori;
   - Potenziale Mistico Migliorato vale solo per gli Usufruitori (non per i Taumaturghi):
     +3 per acquisizione, fino a 18, al massimo cinque volte;
   - Incrementare Incantesimi: +2 Incantesimi, fino a cinque volte, anche per i Taumaturghi;
   - Recupero Meditativo richiede di non avere già la Meditazione, che di base ha solo chi ha
     l'Addestramento Taumaturgo (Magia sez. 6; nessuna Classe la concede);
   - Focalizzazione Migliorata +6 (base +4), Lancio in Combattimento toglie il −2 d'Ingaggio,
     Incantesimi da Lancio +2 (base +2 → +4), Contromagia Migliorata toglie il −2, Conversione
     Migliorata 2:1 (1:1 con Ricarica Efficiente, Bianco sempre 2:1);
   - Meditazione: 3 + Mod SAG PM per ora (minimo 3), 2 + Mod SAG + Mod COS ore al giorno
     (minimo 1); Migliorata +2 PM/ora, Estesa raddoppia le ore.
   → `data/talenti_liberi.json` (schede, `condizioni_prerequisiti`, `effetti`),
   `data/regole.json` (`lancio`, `meditazione`, `chroma.conversione`), prerequisiti in
   `controllaTalentoLibero()` e valori in `magiaDelPersonaggio()` (`src/avanzamento.js`). La
   scheda digitale mostra il recupero con Meditazione e i modificatori di lancio.

10. **Tipo di tre Talenti Liberi** (A.3): Attivazione Tempestiva, Risorse Interiori e Tecniche
    Interiori Supplementari sono **Passivi**.
    → `data/talenti_liberi.json` (`tipo`).

11. **Durata di tre Tecniche Interiori** (E&L A.4, per-davide A.5; Doc E&L delle 15:20 UTC):
    Vipera dal Cappuccio «istantanea (un singolo attacco); l’eventuale Sanguinamento 2 prosegue
    secondo le regole dello Stato»; Presa dell’Anima «una singola Prova per il bonus di +3 VA;
    l’eventuale presa prosegue finché non si interrompe» (sulle creature incorporee, Eteree o non
    afferrabili senza altri PM, già nel testo della scheda); Contraccolpo Interiore «istantanea (un
    singolo attacco reattivo)». Testi del campo Durata del §8.9 nel Google Doc del Giocatore.
    → `data/tecniche_interiori.json` (`durata`), tolti i tre TODO.

12. **Equipaggiamento iniziale: struttura** (E&L A.5, per-davide A.6): scelte guidate. Una
    dotazione comune per tutti, una dotazione legata alla Classe iniziale (scelte predefinite fra
    armi, protezioni e strumenti), modelli e varianti legati alla Corporazione; ogni scelta rispetta
    i requisiti degli oggetti; gli oggetti scelti entrano da soli nell’inventario con quantità,
    munizioni e cariche. Le tabelle delle dotazioni e l’eventuale denaro iniziale **restano da
    scrivere** (Giocatore §2.16 del Google Doc).
    → Nessun dato ancora: il passo del wizard resta a inserimento manuale finché non arrivano le
    tabelle; la forma decisa guida il lavoro successivo (per-davide A.6 aggiornata).

13. **Dotazione iniziale comune** (E&L A.5.1, Doc delle 16:07 UTC; Giocatore §2.16.1 del Google
    Doc). Ogni personaggio riceve:
    - abiti comuni, calzature comprese (1 completo);
    - zaino da viaggio, cintura attrezzata (1 ciascuno);
    - borraccia da un litro piena d’acqua (2);
    - torcia elettrica, comunicatore personale (1 ciascuno);
    - corredo per igiene e piccoli rammendi, utensile multiuso, accendino, sacco a pelo (1 ciascuno);
    - razione da viaggio (3).

    Torcia e comunicatore hanno ciascuno batteria carica, cavo e alimentatore, con 24 ore di
    autonomia. Le scorte sono tre giorni di cibo e due litri d’acqua (un giorno di consumo).
    Dotazioni delle Classi, varianti di Corporazione e denaro iniziale restano da approvare.
    → **Non ancora nell’app**: serve il passo guidato dell’equipaggiamento iniziale (A.5), da
    pianificare. Gli oggetti non sono nel catalogo degli Armamenti.

14. **Dotazione iniziale dell’Agente** (E&L A.5.2, Doc delle 16:19 UTC; Giocatore §2.16.2).
    Oltre alla dotazione comune: Pistola semiautomatica (tre caricatori da 15 proiettili
    ordinari) oppure Revolver (18 proiettili, 6 nel tamburo e 12 di riserva); Coltello oppure
    Randello (anche manganello); Armatura civile leggera con elmetto standard (AR 1, l’elmetto non
    aggiunge AR); Binocolo; Registratore audiovisivo (batteria, cavo e alimentatore, 24 ore).
    Requisiti: armi da fuoco, Randello e armatura FOR 3, Coltello FOR 2. Profili commerciali; le
    varianti di Corporazione arriveranno con le rispettive dotazioni. Chiude la domanda sul
    §2.16.2 non annunciato.
    → Non ancora nell’app, come la 13: serve il passo guidato.

15. **Dotazione iniziale del Cacciatore** (E&L A.5.3, Doc delle 16:52 UTC; Giocatore §2.16.3).
    Oltre alla dotazione comune: Carabina (tre caricatori da 15) oppure Fucile a pompa (18
    cartucce a pallini, 6 nel serbatoio e 12 di riserva); Pugnale (anche da caccia) oppure Ascia
    leggera (anche accetta); Armatura civile leggera con elmetto standard (AR 1); Binocolo;
    Corredo di sopravvivenza ambientale con un ambiente a scelta fra Artico, Forestale,
    Desertico, Urbano, Pianure, Sottosuolo, Apocalittico (+2 VA a Sopravvivenza in
    quell’ambiente, secondo la sua scheda). Requisiti: Carabina, Fucile a pompa e Ascia leggera
    FOR 4, armatura FOR 3, Pugnale FOR 2.
    → Non ancora nell’app, come la 13 e la 14: serve il passo guidato.

## 27 settembre 2026

Testi completi in `docs/risposte-master-2026-09-26.md` (copia del Doc E&L, versione delle 01:56
UTC); i paragrafi corrispondenti sono nel Manuale del Giocatore §2.16.1–§2.16.29.

16. **Dotazioni iniziali delle 25 Classi** (E&L A.5.4–A.5.26; Giocatore §2.16.4–§2.16.26), dopo
    Agente (14) e Cacciatore (15): per ogni Classe gruppi di scelta fra armi, protezioni e
    strumenti, con munizioni, requisiti di FOR e note.
    → `data/dotazioni.json`, passo «Equipaggiamento iniziale» del wizard.

17. **Armamenti corporativi di base** (A.5.27; §2.16.27). La Classe assegna direttamente il
    modello di base della Corporazione che corrisponde al profilo commerciale delle tabelle
    (stessa tipologia e funzione), senza conguaglio; nell’inventario va il modello corporativo con
    i suoi valori, requisiti e prezzo; munizioni e accessori compatibili; i Freelance usano il
    catalogo Commerciale. Gli abbinamenti puntuali commerciale → corporativo sono ancora da
    completare.
    → `data/dotazioni.json` → `corporativi` (vuoto finché il master non li dà: si assegna il
    profilo commerciale con la nota «modello corporativo da definire (A.5.27)»).

18. **Crediti iniziali** (A.5.28; §2.16.28): 1.000 + 2d6 × 100 crediti (da 1.200 a 2.200, media
    1.700), per acquisti e conguagli; il resto rimane al personaggio.
    → `data/regole.json` → `crediti_iniziali`, tiro con `src/tiri.js`.

19. **Acquisti e miglioramenti iniziali** (A.5.29; §2.16.29). Alla creazione si possono cedere gli
    armamenti di base assegnati, valutati al 100 % del prezzo di catalogo del modello assegnato, e
    pagare con i crediti la differenza per un equipaggiamento migliore del catalogo della propria
    Corporazione; la valutazione integrale vale solo alla creazione.
    → `data/dotazioni.json` → `scambio`, passo «Equipaggiamento iniziale».

20. **27/09, 09:52 UTC — Munizioni dei modelli corporativi** (A.5.27; §2.16.27). Il totale dei
    colpi resta quello della Classe, assegnato nel tipo ordinario compatibile con il modello
    corporativo, senza costi; i caricatori hanno la capacità reale del modello e la ripartizione fra
    arma, caricatori e riserva si adegua senza cambiare il totale. L'Applicazione aggiunge che «le
    corrispondenze delle pistole sono già definite» e che restano fucili, armature e scudi.
    → `src/dotazioni.js` (voce delle munizioni della dotazione). Le corrispondenze delle pistole non
    sono scritte in nessuno dei Doc condivisi: per-davide A.33.

21. **27/09, 11:19 UTC — Modelli corporativi di base: fucili, armature e scudi** (A.5.30;
    Giocatore §2.16.27; Armamenti v0.52 §7.22). 48 corrispondenze per Bauhaus, Capitol, Cybertronic,
    Fratellanza, Imperiali e Mishima: 24 fucili (carabina, assalto, precisione, pompa), 12 armature
    (leggera, media), 12 scudi (piccolo, medio). 41 profili nuovi; i 7 già presenti conservano i loro
    valori. Munizioni: totali della Classe invariati (45, 90, 15, 18); tre caricatori per le armi a
    caricatore, uno inserito; i nuovi fucili a pompa hanno serbatoio fisso. «Le pistole restano quelle
    già definite».
    → `data/equipaggiamento/` (armi_distanza_corporative, armature_corporative, scudi: generatore
    `tools/lotti/lotto_7_22_corporativi_base.mjs`), `data/dotazioni.json` → `corporativi.abbinamenti`.
    Le pistole restano senza abbinamento: per-davide A.33.

22. **27/09, 11:19 UTC — Veicoli esclusi dalle dotazioni iniziali** (A.5.31; Giocatore §2.16.30).
    Nessuna Classe, Pilota compreso, riceve un veicolo; il Direttore di Gioco decide se e quali
    fornirne al gruppo.
    → `data/dotazioni.json` (testo del §2.16 e della dotazione del Pilota); l'app non assegna veicoli.

23. **27/09, 11:30 UTC — PV e PM attuali al passaggio di livello** (A.6; Giocatore §8.1.2).
    L'aumento dei PV massimi si aggiunge ai PV attuali e quello dei PM massimi ai PM attuali; PV
    mancanti e PM consumati restano, salire di livello non è un recupero completo (40/47 + 6 PV →
    46/53; 12/20 + 4 PM → 16/24). Conferma la soluzione provvisoria dell'app (per-davide A.15, chiusa).
    → `src/sessione.js` → `sessioneDopoLivello` (già così; tolto il TODO).

## 28 settembre 2026 — risposte nel Doc «per-davide.md» (sezione 7)

24. **Famiglie delle 12 armi ravvicinate corporative e Specializzazione Armi a Sega** (A.9;
    Armamenti §7.1.9, Giocatore §8.8.1). Katana, Wakizashi, Lama Mushashi, Lama Demontooth → Spade;
    Kriss → Coltelli e Pugnali; Nunchaku, Nunchaku elettrificato, Catena chiodata → Armi Flessibili;
    Bordone Templare → Mazze e Bastoni; Elettrosega CSB600, Chainreaper, Sbudellatrice → nuova
    famiglia Armi a Sega, con la nuova Specializzazione Armi a Sega (+1 VA, +1 danno). La famiglia
    non cambia l'Abilità della scheda (Katana Armi da guerra, Wakizashi Armi da mischia).
    → `data/specializzazioni.json` (85 Specializzazioni), `data/equipaggiamento/armi_corporative.json`
    (`famiglia`, `specializzazione`; tolto il TODO).

25. **Specializzazioni delle 16 armi a distanza corporative** (A.11; Armamenti §7.8), riferite al
    profilo principale. Fucili di Precisione: Eruptor, Mefisto, Archer, Assailant. Fucili d'Assalto:
    M50, AR3000, Volcano, Invader, Shogun, Panzerknacker (non Carabine: profilo come il M50).
    Mitragliatori: Justifier, Purifier. Carabine: Mandible, Interceptor, Airbrush, Windrider N4.
    I moduli integrati tengono la propria (Lanciagranate del Volcano, Lanciafiamme dell'Eruptor).
    → `data/equipaggiamento/armi_distanza_corporative.json` (tolto il TODO).

26. **Specializzazioni delle altre armi corporative per analogia con il §7.7** (A.12). Pistole e
    pistole mitragliatrici → Pistole; pesanti automatiche (MG40, Deathlock Drum, Kensai, Nimrod
    Autocannon) → Mitragliatori; plasma (Hellblazer, Plasma Intruder) → Armi al Plasma, l'Hellblazer
    con l'Abilità Armi leggere; MP105 GW e Nemesis 21 → Carabine; lanciafiamme, lanciarazzi e moduli
    integrati tengono la propria. SA30 a dardi → Pistole, ma solo +1 VA: Danno calibrato esclude il
    +1 danno. Conferma le assegnazioni già nei dati.
    → `armi_distanza_corporative.json` (SA30: `specializzazione_danno: false`), `src/equipaggiamento.js`
    (il bonus al danno della Specializzazione rispetta il campo), `src/validate.js`, `docs/effetti-oggetti.md`.

27. **Pistola mitragliatrice compatta** (A.7; Armamenti §7.7). Famiglia Pistole anche in Raffica Breve
    o Media; Specializzazione Mitragliatori non si applica; Abilità Armi leggere in tutte le modalità.
    Conferma la scelta dell'app. → `data/equipaggiamento/armi_distanza.json` (tolto il TODO).

28. **Pugnale e Ascia leggera, uso ravvicinato e lancio** (A.8; Armamenti §§7.1.1, 7.7). In mischia
    Coltelli e Pugnali / Asce; al lancio Armi da Lancio (Abilità Armi da lancio). Mai cumulate né a
    scelta: vale quella dell'attacco effettuato. Conferma la scelta dell'app: i due profili del
    catalogo (ravvicinato in `armi.json`, a distanza in `armi_distanza.json`, collegati da
    `stesso_oggetto`) portano ciascuno la propria Specializzazione, e «Attacca!» usa quella del
    pannello aperto. → `armi_distanza.json` (tolto il TODO).

29. **Scudo delle Guardie Sacre, lama retrattile** (A.10; Armamenti §§7.1.9, 7.4.10). Danno base
    1d6+1 Naturale con la lama ritratta, 1d6+1+1d4 Naturale con la lama estratta: vale il §7.1.9, il
    §7.4.10 (1d6+1d4) va corretto. Un unico colpo, l'Armatura si applica una volta. Estrarre o
    ritrarre la lama costa 1 Azione Principale; nessun PM, nessuna Sintonizzazione; indipendente da
    Scudo Magico.
    → `data/equipaggiamento/scudi.json` (`attacco.stato`, danno scritto 1d6+1d4+1 per il formato dei
    dadi; tolto il TODO), `src/equipaggiamento.js`, `src/condizioni.js` (stato «lama estratta» al
    tavolo, interruttore fra le «Condizioni degli oggetti» della SD), `src/sessione.js`, `src/validate.js`.

30. **Disponibilità degli Artefatti Mistici** (A.14). Pochi e non commercializzati, nessun negozio
    ordinario; la Fratellanza è l'unica a produrne in quantità ma non li vende fuori dalla congrega;
    Bauhaus, Imperiali e Mishima ne producono molto meno; nei sistemi esterni qualche Tecnomistico
    indipendente li produce e vende a prezzi elevati. Testo, senza effetto sui calcoli.
    → `data/regole.json` → `artefatti_mistici.disponibilita`, mostrato nel tooltip di ogni Artefatto
    (`src/descrizioni.js`).

31. **Batterie da 5 PM e scala di reperibilità** (A.14; Armamenti §7.10; prezzi superati dalla decisione 66 del 02/10). Rosso, Blu e Verde:
    reperibilità Molto rara, valore indicativo 10.000 crediti; Bianco: Leggendaria, 50.000. Tutte:
    capacità 5 PM, Qualità Comune, PS Integrità 10, PI 3, peso 0,2 kg, cariche all'acquisto (5/5,
    come A.19). Potenza mistica e costo di Sintonizzazione invariati (Comune 1, Bianco Non comune 2);
    Leggendaria non porta il costo a 6. Scala di reperibilità: Comune, Non comune, Rara, Molto rara,
    Leggendaria (superiore a Molto rara, per disponibilità eccezionali del Direttore di Gioco). I valori
    sono riferimenti per gli scambi, non un listino: serve un produttore o possessore disposto a
    cedere; l'Oratoria da sola non crea disponibilità. I valori provvisori (500 e 1.000 crediti) non
    erano nei dati: le batterie avevano il prezzo vuoto.
    → `data/equipaggiamento/artefatti.json` (tolto il TODO), `data/equipaggiamento/index.json`
    (sigla `LE` e `_nota_reperibilita`: la scala sta con le sigle del catalogo, che il validatore e i
    tooltip già leggono, non in `regole.json`).

32. **Chroma Viola e Corruzione passiva** (A.21; Magia sez. 6, Giocatore §5.20.1). Saturo di Energia
    Oscura, la sola vicinanza corrompe; non reperibile in commercio. Non è una batteria né un oggetto
    inerte: è una fonte di Corruzione passiva (la soluzione provvisoria «contenitore inerte» non è
    adottata). Fasce: contatto diretto Intensa −2, 2 Stati; entro 1 Q Normale 0, 1 Stato; oltre 1 e
    fino a 6 Q Debole +2, 1 Stato; oltre 6 e fino a 12 Q (frammento trasportabile) Flebile +4, 1 Stato;
    oltre 12 Q (18 m) nessuna esposizione; cristalli grandi e giacimenti: raggio del Direttore di
    Gioco. Una PS di Magia per ogni ora complessiva di esposizione; fuori dall'aura il conteggio si
    sospende senza azzerarsi; vale la fascia più grave dell'ora; un contatto brevissimo conta nel tempo
    accumulato. Esiti del §5.20.1, con i modificatori da CROS e Umanità. Le regole per impiegarne
    l'Energia Oscura restano da sviluppare.
    → `data/regole.json` → `corruzione.chroma_viola` (fasce, frequenza, esiti, avviso) e
    `chroma.colori.Viola` (`contenitore: false`: non si sceglie più come energia di un contenitore);
    `data/equipaggiamento/artefatti.json` → «Chroma Viola (frammento)» (`corruzione_passiva`), senza
    PM, con le fasce nel tooltip e l'avviso nella SD; `src/character.js`: i contenitori personalizzati
    Viola salvati prima diventano il frammento, con un avviso al caricamento. Tracker dell'esposizione:
    `docs/backlog.md`, voce 13.

## 28 settembre 2026, pomeriggio — seconda serie di risposte nel Doc «per-davide.md» (sezione 7), riportate anche nei manuali delle 13:20

33. **Addestramenti e punti liberi** (A.52; Giocatore §§2.3–2.8, 2.13, 8.1, 8.3). Confermati: 76 punti
    base (8 × 4, 12 × 3, 4 × 2); 10 Punti Abilità Liberi alla creazione (sono quelli del 1° livello) e ai
    livelli 4, 8, 12, 16, 20, 60 in tutto. Limiti di Avanzamento: 3 ai livelli 1–3, 4 ai 4–7, 5 agli 8–11,
    6 ai 12–15, 7 ai 16–19, 8 al 20°; il limite comprende punti di Classe e punti liberi (prima quelli di
    Classe), VA ≥ 1 prima dei liberi. Nessun cambio: `regole.json` coincide.
    → `data/regole.json` → `regole_aggiornate.punti_abilita` («confermato da Davide il 28/09»).

34. **Categorie di Prove degli Stati** (A.51; Giocatore §§5.5, 5.18). Le liste sono di riferimento, non
    chiuse: conta l'azione. A Terra: Armi da guerra, Armi da mischia, Corpo a corpo, Difese; Atletica per
    l'equilibrio. Accecato: attacchi, Difese, Pilotare e altre Prove che richiedono la vista; Percezione
    non ha una penalità generale. Assordato: −4 quando l'udito è importante ma non indispensabile
    (Percezione, Intrattenere). Un'azione esclusivamente visiva (Accecato) o uditiva (Assordato) fallisce
    automaticamente. «Prove fisiche» come A.16 (la lista dell'app).
    → `data/regole.json` → `categorie_prove.vista` (tolta Percezione), promemoria di Accecato e Assordato;
    `tests/stati.test.js`.

35. **AR unica** (A.43; Giocatore §5.10, Magia sez. 7 e scheda 22.2). Un'AR complessiva «totale, di cui
    magica», senza zone del corpo; Armatura Mistica converte l'AR dell'armatura incantata e aggiunge il
    bonus una volta. Conferma l'app. Nel manuale della Magia la correzione è già fatta.

36. **Oggetti a 0 PI** (A.44; Armamenti §§7.2.1, 7.4, 7.11.1, 7.21.3). Rotto e inutilizzabile finché non
    riparato: un'armatura perde AR (anche magica) e benefici, uno scudo non dà AR e non attacca né para,
    un elmetto perde i suoi vantaggi; peso e penalità restano; la rottura vale dal colpo successivo.
    Conferma l'app. → `src/ui/tab.js`: «Attacca!» disattivato per armi e scudi Rotti, nota nel tooltip
    di «Rotto»; `tests/risposte-davide-2.test.js`.

37. **Rinforzo a 0 PI** (A.45; Armamenti §§7.11.2, 7.23.9). Perde AR e proprietà; montato conserva peso,
    FOR richiesta e penalità della configurazione rinforzata; tolto, l'armatura torna al suo profilo.
    Esempio: civile leggera + rinforzo pesante 3/5/Media → rinforzo rotto 1/5/Media → tolto 1/3/Leggera.
    Conferma l'app (chiude A.45). → `tests/risposte-davide-2.test.js`.

38. **Rainy Dayer** (A.13; Armamenti §7.14.6). Specializzazione Carabine sul profilo di tiro (+1 VA,
    +1 danno; Armi medie, due mani aperta o chiusa, 30 Q); la copertura (AR +1, Parata con Difese) non
    prende il +1. → `data/equipaggiamento/corredi_dispositivi.json` (tolto il TODO).

41. **Cumulo dell'AR: Corazza Potenziata, Aura di Resistenza, Pelle di Rinoceronte** (A.48; Giocatore
    §§3.9.5, 5.13, 8.9). Si sommano fra loro e alle altre protezioni; «solo il maggiore» resta fra Pelle
    Corazzata, Armatura di Forza e bonus di Armatura Mistica. Corazza Potenziata: +1 AR magica una volta,
    solo con un'armatura indossata o uno scudo imbracciato classificati Artefatto Mistico o TecnoMistico,
    utilizzabili e con almeno 1 PI (Guardie Sacre sì, anche con Scudo Magico spento; Sacri Guerrieri no;
    tecnologia, Fratellanza o un incantesimo temporaneo non bastano). Aura di Resistenza +1 AR magica per
    3 Round; Pelle di Rinoceronte +1 non magica solo contro il ravvicinato Naturale o Magico, 3 Round.
    Insieme: +3 contro il ravvicinato, +2 contro il resto, +2 magica.
    → `data/regole.json` → `ar.talenti` (`richiede: protezione_artefatto`), `ar.tecniche`; «Artefatto» è la
    classificazione già nel catalogo (`artefatti.json` → `artefatti_catalogo`, tipologia «Protezioni»),
    non un campo nuovo: un solo posto per il dato. `src/protezione.js`, `src/equipaggiamento.js`
    (`protezioni[].artefatto`), `src/sessione.js` (interruttori «tecnica:<id>»), `src/ui/tab.js`
    (interruttori accanto all'AR, per chi possiede le Tecniche; «contro ravvicinato» come valore a parte).
    Le 14 armature con AR magica propria restano senza il +1 finché Davide non risponde: per-davide A.53.

43. **Perforante, Laser, Incendiato** (A.50; Giocatore §§5.13, 5.18, 5.24, Armamenti §7.1.3). Prima l'AR
    della natura del danno; poi Perforante X sulla sola parte non magica, una volta per colpo, minimo 0;
    poi Laser dimezza per difetto il totale rimasto, magica compresa; Riflettente annulla Laser, non
    Perforante; contro l'Etereo solo la parte magica e Perforante non la tocca. Perforante riduce l'AR
    Naturale di Pelle Corazzata e Scudo (incantesimo), non quella Magica di Armatura di Forza. Incendiato:
    il d4 ignora l'AR non magica, l'AR magica lo riduce fino a 0 senza spegnere lo Stato; Ignifugo non
    riduce il danno. → `data/regole.json` → `ar.ordine_riduzioni`, promemoria in «Attacca!»
    (`src/ui/attacco.js`, aperto con Perforante, Laser o Incendiaria); nessun calcolo del danno al bersaglio.

42. **Condizioni delle armi e PI** (A.49; Giocatore §5.17, Armamenti §§7.2, 7.2.1). Distinte: una
    Complicazione (Inceppata, Inutilizzabile, Rotta, Danneggiata) non azzera i PI salvo una perdita
    espressa; a 0 PI l'arma è comunque Rotta; la riparazione sul campo del §5.17 toglie il guasto con la
    penalità prevista (−3 o −5 VA fino alla riparazione completa) ma non restituisce PI; recuperare PI
    (A.46) non toglie una condizione; Distrutta non si ripara in modo ordinario. Le condizioni non erano
    nell'app: ora sono uno stato dell'arma al tavolo.
    → `data/regole.json` → `condizioni_armi`; `src/sessione.js` (`condizioniArmi`, `impostaCondizioneArma`);
    `src/condizioni.js` (penalità nel VA effettivo, quindi anche in «Attacca!»); `src/ui/tab.js` (scelta
    nella scheda dell'arma, «Attacca!» disattivato se l'arma non è utilizzabile).

39. **Riparazione strutturale degli oggetti personali** (A.46; Armamenti §7.2.1 del 28/09). La procedura
    dei veicoli si estende ad armi, armature, scudi, elmetti e rinforzi: un oggetto, 1 ora, Prova di
    Tecnologia; Successo +1 PI, Magistrale +2, Fallimento nessuno (tempo consumato), Maldestro −1 fino a
    0 senza PS Integrità; mai oltre il massimo; strumenti improvvisati −2 VA; riduzioni di tempo dei
    Talenti non sotto metà; materiali 5% del prezzo di catalogo per PI effettivamente recuperato (armatura
    da 2.000: 100 crediti per PI); manodopera esterna a parte. Rotto a 0 PI torna utilizzabile con 1 PI;
    Distrutti e componenti mistiche: procedure specifiche.
    → `data/regole.json` → `integrita.riparazione`; `src/riparazione.js` (funzioni pure);
    `src/sessione.js` → `riparaOggetto` (PI e crediti); `src/ui/tab.js`: «Ripara» nella sezione Integrità
    con il pannello (VA di Tecnologia, strumenti improvvisati, esito scelto dopo il tiro, materiali).

40. **Oggetti senza PI e oggetti multipli** (A.47; Armamenti §7.2.1, Equipaggiamento §§1.7, 1.10–1.11).
    Senza PI a catalogo un oggetto non è indistruttibile né a 0: nessun valore finché il Direttore non lo
    fissa per analogia. Il materiale sanitario si traccia (kit Standard 4, Professionale 6, iniettore
    manuale 2); consumabili: quantità, dosi o applicazioni. Ogni esemplare ha i propri PI; gli identici
    restano insieme finché integri e si separano quando uno viene danneggiato.
    → `data/regole.json` → `integrita.tipi_tracciati` (+ sanitario), nota senza TODO; `src/protezione.js`
    (`oggettiConPi`: gruppi e `pi_direttore`, `oggettiSenzaPi`); `src/equipaggiamento.js`
    (`separaEsemplare`, `pi_direttore` della voce); `src/ui/tab.js` (riga «×N integri» con «Danneggia uno»,
    campo «PI definiti dal Direttore»); `src/ui/app.js`.

## 29 settembre 2026 — risposte ai 19 quesiti dell'app (Doc E&L, sezione in fondo), testo nei manuali del 28/09

Le risposte sono numerate 1–19 come nel Doc E&L; tra parentesi la domanda del Doc «per-davide.md».
Ricognizione e stime: `docs/ricognizione-2026-09-28.md`.

44. **Bonus di Caratteristica al danno; danno senz'armi** (E&L 12, A.22; Giocatore §5.13, §4.4; Magia
    sez. 7). Bonus = fascia del valore (1–5 → 0, 6–7 → +1, 8–9 → +2, 10 → +3) limitata dal livello
    (1–7 → +1, 8–14 → +2, 15+ → +3), mai sotto 0; a ogni colpo o applicazione, prima di moltiplicatore,
    Difese e Armatura. FOR senz'armi; per le armi la Caratteristica dell'Abilità (le coppie «FOR o DES» e
    «DES o INT» del §5.13 tornano), Armi pesanti INT; SAG per la magia. Esclusioni espresse: Danno
    calibrato (SA30, SA50F: anche il +1 della Specializzazione della SA50F, finora mancante). Senz'armi
    1d4 + bonus; Arti Marziali 1d6; la Disciplina del Lottatore il suo dado se maggiore. Tolto il campo
    «danno senz'armi».
    → `data/regole.json` → `danno_caratteristica`, `attacco_ravvicinato.senz_armi.danno`; `src/calc.js`
    (`bonusDannoCaratteristica`, `caratteristicaDanno`); `src/equipaggiamento.js` (bonus nel danno di ogni
    arma e dell'attacco con lo scudo, `bonusCaratteristica`); `src/attacco.js` (`profiloSenzArmi`);
    `src/lancio.js` (danno della versione con SAG in «Lancia!»); SD, «Attacca!», SS.

45. **Spazzata** (E&L 6, A.27 e A.42; Giocatore §5.12). Bersagli adiacenti fra loro e tutti entro la
    portata, senza spostarsi (la sola portata non basta); una Prova, −4 contro due e −6 contro tre; ogni
    bersaglio con le sue Difese e la sua AR; per tutti anche senz'armi con Corpo a corpo; Spazzata
    Migliorata −2; oltre tre bersagli solo Combattimento Multiplo.
    → `regole.json` → `attacco_ravvicinato.manovre.spazzata` (`senz_armi`, TODO tolto); promemoria di «Attacca!».

46. **Sbilanciare e Disarmare** (E&L 7–8, A.28 e A.41; §5.12). L'attaccante dichiara prima del tiro se
    agisce senz'armi o con un'arma e usa l'Abilità di quel mezzo, non il VA maggiore; Prova contrapposta
    con −4 (−2 con la Migliorata); il bersaglio sceglie prima del tiro fra Atletica e Difese (Sbilanciare)
    o fra Corpo a corpo e l'Abilità dell'arma impugnata (Disarmare), se praticabili.
    → `prova.abilita: ["mezzo"]`, `prova.scelta_bersaglio`; `src/attacco.js` (niente più «il migliore»,
    `opposizione` nella dichiarazione, avviso finché non è scelta); pannello: scelta dell'opposizione.

47. **Incalzare** (E&L 9, A.24; §5.5). Normale Prova per colpire a −4 contro le Difese, non contrapposta;
    1 AzP, spinta 2 Q, nessun danno; Incalzare Migliorato aggiunge il danno. Già così: tolto «provvisorio».

48. **Mano non dominante** (E&L 10, A.23; §5.7). −4 salvo Ambidestro; con Combattere con due armi solo la
    penalità della manovra; Ambidestro non la riduce, Schermidore, Pistolero e Duellante sì. Già così:
    tolti TODO e «provvisorio».

49. **Magistrale e bonus fissi** (E&L 11, A.29; §§5.13, 1.6). I bonus ordinari (Colpo Mirato, Affondo,
    Carica Brutale, Caratteristica) si sommano prima del moltiplicatore; quelli espressamente dopo l'AR non
    si moltiplicano e richiedono almeno 1 danno residuo; ×2 diventa ×3, ×3 resta ×3; nelle applicazioni
    multiple solo la prima.
    → `attacco_ravvicinato.magistrale` (`promemoria`), nel risultato di «Attacca!» ravvicinato e a distanza.

50. **Copertura nel ravvicinato** (E&L 13, A.25; §5.8). Vale se l'ostacolo protegge davvero dalla
    direzione dell'attacco e la portata consente di colpire: Leggera −2, Media −4, Totale impedisce
    l'attacco diretto; Copertura Migliorata −4 / −6. Ora modificatore vero, non più promemoria.
    → `attacco_ravvicinato.copertura` (`bersaglio`, `bersaglio_migliorata`); la Copertura Migliorata del
    bersaglio anche a distanza (`attacco_distanza.copertura.bersaglio_migliorata`, stesso §5.8).

51. **Superiorità numerica** (E&L 14, A.26; §5.3). Ogni attaccante in ravvicinato contro lo stesso
    bersaglio: 1–2 → 0, 3–5 → +1, 6–7 → +2, 8+ → +3 VA, massimo +3; quanti partecipano davvero lo decide
    il Direttore.
    → `attacco_ravvicinato.superiorita_numerica`; campo «attaccanti in ravvicinato contro il bersaglio»
    nel pannello.

52. **Prove fisiche** (E&L 3, A.16; Giocatore §5.18). Lista di riferimento confermata (Armi da lancio,
    leggere, medie, pesanti, da guerra, da mischia, Corpo a corpo, Difese, Atletica, Furtività); conta
    l'azione, non la Caratteristica; il Direttore può aggiungerne; le penalità fisiche non si estendono a
    Potere né alle Salvezze (verificato con un test); prevalgono le indicazioni dello Stato.
    → `regole.json` → `categorie_prove` (`_nota_fisiche`, TODO tolto).

53. **Pesi mancanti** (E&L 4, A.30; Giocatore §5.2.6, Equipaggiamento §1.6). Si conta tutto ciò che si
    trasporta, senza doppioni; un peso mancante è «da definire», non 0 kg; il totale noto è parziale e
    non attesta l'assenza di penalità.
    → `src/carico.js` (`parziale`); SD: «N kg noti · M oggetti con peso da definire · totale parziale»,
    «almeno <livello>», niente «nessuna penalità»; SS: «da definire, totale parziale».

54. **Oltre il carico massimo** (E&L 5, A.31; §5.2.6). Oltre FOR × 20 kg Movimento 0 Q finché non si
    riduce il carico o non arriva un aiuto; −2 alle Prove fisiche; nessuna penalità alle Salvezze; le
    soglie modificate si applicano prima (Forza da Lavoro: massimo FOR × 40, trascinamento FOR × 80).
    → `carico.livelli.oltre_il_massimo` (`movimento_zero`); `src/carico.js`, `src/condizioni.js` (Passo 0,
    Corsa e Scatto non disponibili).

55. **Oggetti delle dotazioni senza scheda** (E&L 15, A.34; Equipaggiamento 0.3 §§4.2–4.3, Giocatore
    §2.16.29). Binocolo 0,8 kg e 500 crediti, Registratore audiovisivo 0,2 kg e 200 crediti; gli altri
    restano «da definire» (peso assente non è 0 kg, prezzo assente non dà credito di scambio) finché non
    arrivano i lotti dei cap. 2–6 dell'Equipaggiamento; gli oggetti della dotazione che non sono armamenti
    assegnati non si cedono.
    → `dotazioni.json` → `oggetti_dotazione` (`peso`, `costo`, `paragrafo`), `_nota_oggetti_dotazione`;
    `tools/genera_dotazioni.py`; `src/dotazioni.js` (il peso entra nella voce e nel carico); validatore.

56. **Pistole corporative** (E&L 16, A.33; E&L A.5.27 e A.5.30; Giocatore §2.16.27). Pistola
    semiautomatica di base: HG10 (Bauhaus), Bolter 10 (Capitol), P500 (Cybertronic), Nemesis 100
    (Fratellanza), Belliger (Imperiali), Ronin 25 AP (Mishima); Freelance commerciale. Il Revolver resta
    commerciale, senza la nota «da definire». Munizioni: il totale della Classe, la capacità del modello.
    → `dotazioni.json` → `corporativi.abbinamenti` (6 voci in più), `corporativi.commerciali`;
    `src/dotazioni.js` (`modelloAssegnato`).

57. **Ricarica di doppiette, fucili a pompa e revolver** (E&L 19, A.37; Giocatore §§5.1.1, 8.6.4). La
    ricarica segue il sistema di alimentazione del modello. Doppiette e fucili a pompa ordinari e di base
    (e archi e balestre): una operazione inserisce 1 munizione e costa 1 AzP; Ricarica Migliorata fino a 3,
    senza accelerare caricatori, celle o serbatoi. Ricarica Rapida: una operazione gratuita per Round,
    combinabile con la Migliorata. M310 e SA SG2001: caricatore amovibile specifico. Revolver: tamburo;
    scelta dell'app, una operazione riempie il tamburo con munizioni pronte (§5.1.1; come la Colt
    Hammershot degli Armamenti 0.54).
    → `munizioni.json` → `ricarica.inserimento_singolo` (`caricatore_amovibile`, `per_operazione`,
    `migliorata`), `ricarica.tamburo`, `ricarica.ricarica_rapida`; `src/ricarica.js` (modo «tamburo»,
    `perOperazione`); `src/sessione.js` (massimi con il Talento); SD: «Ricarica +1 / +3», promemoria di
    Ricarica Rapida.

58. **Anticipazione senza Addestramento Taumaturgo** (E&L 1, A.39.1; Magia §12.3). Confermata la colonna
    «altri utilizzatori» con un ulteriore −2: 1–3 → −2, 4–6 → −4, 7–9 → −6, 10–12 → −8, 13–15 → −10,
    16–18 → −12. La Prova di Potere resta obbligatoria; Anticipazione Migliorata toglie solo il −2
    aggiuntivo; l'Anticipazione ordinaria modifica un solo aspetto di una scala e raddoppia il costo base.
    Già così: TODO tolto (`regole.json` → `lancio.anticipazione._nota_altri`).

59. **Carica dei contenitori Chroma** (E&L 2, A.19; Magia §6). Acquistato: pieno. Trovato: la carica la
    stabilisce il Direttore; l'app la fa impostare, senza considerarla pari alla capacità.
    → `regole.json` → `chroma` (TODO tolto); voce dell'equipaggiamento `pm_iniziali` («Trovato» e «PM
    attuali» nella lista, `src/ui/equipaggiamento.js`); `src/sessione.js`: il contenitore nuovo parte da
    lì e, se il giocatore cambia il valore della voce, la sessione lo segue.

60. **Colpo Elementale** (E&L 17, A.39.2; Magia §§12.1–12.2, 13.1). Colpisce automaticamente (gittata,
    visibilità, ostacoli); Parata e Schivata sì, Elusione no. «Mod PS» solo per gli effetti secondari,
    dopo danno e Contromisure: Fuoco e Aria Riflessi, Gelo e Fulmine Tempra, Acqua e Terra nessuna; almeno
    1 danno residuo; una PS per tipo di effetto e per bersaglio a ogni lancio.
    → `incantesimi.json` (13.1: `salvezza`, `colpo`; da `tools/estrai_lancio.py`, CORREZIONI); «Lancia!».

61. **Rigenerazione** (E&L 18, A.39.3; Magia §§21.10, 12.4). Solo mediante Rituale; componenti,
    procedura e costo finale arriveranno con le regole dei Rituali; i PM della tabella sono la base del
    costo rituale; i tempi sono della rigenerazione dopo il Rituale; contatto durante il Rituale;
    bersaglio vivente e consenziente oppure incosciente e soccorso, senza PS; Anticipazione ordinaria non
    applicabile.
    → `incantesimi.json` (21.10: `procedura_rituale` «non_definita»); «Lancia!» la segnala e non calcola;
    il validatore accetta i campi mancanti per la procedura non definita.

Restano aperti di A.39 i punti 4 (tiro di contatto con i consenzienti) e 5 (Talenti fuori dal cumulo
della sez. 7).

## 30 settembre 2026 — manuali del 29/09 sera (Giocatore 23:45, Armamenti 0.55)

Non sono risposte a domande dell'app ma cambi di regola nei manuali, applicati come fonte corrente
(`docs/diff-manuali-2026-09-30.md`).

62. **Abbinamenti ottimizzati e Mantello Venusiano** (Armamenti 0.55 §§7.23.10–7.23.11). Le coppie
    armatura + rinforzo elencate restano nella categoria originaria anche ad AR 3 o più; il beneficio è
    della coppia, non del nome o del marchio. → `rinforzi.json` (`abbinamento_ottimizzato`, 10 voci nuove),
    `src/equipaggiamento.js`, validatore.

63. **Mishima: +1 ad Armi da guerra** (Giocatore §2.2, §2.17 del 29/09), non più ad Armi da mischia.
    → `corporazioni.json`.

64. **2 naturale Magistrale con VA finale ≥ 21** (Giocatore §1.6), nelle Prove di Abilità.
    → `regole.json` → `magistrale_naturale`; promemoria in «Attacca!» e «Lancia!».

65. **Categorie di competenza** (Giocatore del 29/09, 23:45: §1.2.1, §2.3, §2.13, §8.3, §8.4, §8.7), applicate il 30/09.
    È testo del manuale, non una risposta: si registra qui perché supera la decisione 33 (76 punti, basi 2–4,
    limite di Avanzamento 3). Dei 76 punti resta solo la conferma dei 10 Punti Abilità Liberi per assegnazione.
    Basi dalla prima Classe (S 7, P 6, G 5, N 3); VA personale = min(grezzo, limite della categoria migliore
    fra le Classi possedute); +1 di Classe sempre registrato; punti liberi solo dove aumentano il VA personale.
    → `classi.json` → `competenze`, `regole.json` → `competenze`, `src/competenze.js`, `calc.js`, `avanzamento.js`.
    Scelte provvisorie dell'app, in attesa di Davide: A.56 (vale il manuale del 29/09), A.57 (i punti già spesi
    che non aumentano più il VA si riassegnano, finché non si riassegnano non contano e l'avanzamento è bloccato),
    A.58 (il +1 di Corporazione sta sotto il limite).

## 2 ottobre 2026 — manuali ed E&L del 01/10 sera (21:25–21:50 UTC)

Ricognizione in `docs/diff-manuali-2026-10-02.md`; qui i lotti 1 e 2. Le decisioni 66 e 67 vengono dall'E&L
(«Regole consolidate — creazione di artefatti, batterie e Rigenerazione») e dai manuali; la 68 è testo dei
manuali; la 69 chiude in parte una domanda.

66. **Prezzi delle batterie mistiche** (A.14, già chiusa con 10.000 e 50.000; Armamenti §7.5, Magia §24.7,
    Equipaggiamento §9.3, E&L «Partecipazione e risorse»). Batterie da 5 PM: prezzo indicativo **1.000 crediti**
    le Rosse, Blu e Verdi, **5.000** la Bianca (200 e 1.000 crediti per PM; Chroma grezzo 100 e 400 per PM).
    Reperibilità, Qualità, PS, PI, peso, potenza e SnT restano quelli della decisione 31. «I prezzi restano
    soggetti al playtest e non garantiscono la reperibilità.» → `artefatti.json` (costo delle quattro batterie,
    `note_manuale`). Effetto: prezzo in Inventario e SS, materiali di «Ripara» (5% del prezzo per PI).

67. **Riserve integrate** (A.18; Magia §24.2 e §24.7, Armamenti §7.5). La riserva integrata di un Artefatto
    alimenta soltanto le funzioni di quell'Artefatto: «non permette di prelevare PM né di alimentare gli
    incantesimi personali». Conferma il «Nel frattempo». → `src/lancio.js` (`contenitoriLancio`: la riserva
    integrata non è più fra le fonti di PM di «Lancia!»; prima veniva offerta per un incantesimo della stessa
    macrofamiglia), testo della riserva nella tab Poteri e nella SS.

68. **SnT 0 con sole proprietà passive** (Armamenti 0.58 §7.10 e Magia §24.2 del 01/10 sera). «Un Artefatto con
    sole proprietà passive ha SnT 0, qualunque sia la sua potenza»; con almeno una proprietà attiva la SnT è il
    Grado finale (la tabella delle potenze). SnT è la sigla del costo di Sintonizzazione, distinta da SIN
    (interfaccia neurale). Controllo voce per voce: tutte le voci del catalogo hanno proprietà attive
    (attivazione offensiva o Scudo Magico, §7.5.1) o sono batterie autonome (SnT = Grado): nessuna SnT cambia.
    → `artefatti.json` → `sintonizzazione.solo_passive` e `proprieta_attive` per voce, validatore, Artefatto
    personalizzato con «Sole proprietà passive (SnT 0)», tab Artefatti e foglio 6 della SS.

69. **Ritualista Minore e Maggiore** (A.32, in parte; Magia §24.1 e §25.1). Diventano i requisiti operativi
    dell'Officiante: Ritualista Minore per i Gradi I–III, Maggiore per i Gradi IV–VI (infusione degli Artefatti
    Mistici e delle batterie autonome, Rituale di Rigenerazione). Conferma indiretta che i due Talenti sono
    definitivi; A.32 resta aperta per gli altri 16 Talenti. → `talenti_liberi.json` (fonte dei due Talenti;
    il testo aveva già i Gradi I–III e IV–VI).

70. **Rigenerazione: Rituale della sez. 25 e attivazione da Artefatto** (A.39 punto 3, già chiuso con
    «procedura non ancora definita»: supera la decisione E&L 18; E&L del 01/10 sera, Magia 21.10, sez. 25,
    §24.6, Armamenti §7.10). Esecuzione diretta: Rituale con un'unica Prova di Rituali dell'Officiante al
    termine (penalità del Grado: −4 per III, −6, −8, −10), Ritualista Minore per il Grado III, Maggiore per
    IV–VI; PM della tabella = **costo totale** (9, 10, 12, 15, 18), l'Officiante ne versa almeno il Grado;
    Canali fino al Grado, con aiuto al VA da +0 a +4 e massimo +5; celebrazione di 3, 3, 4, 6, 8 ore con
    contatto; reagenti 500 cr per Grado; Magistrale a metà PM e reagenti; Maldestro: niente nuovo Rituale per
    24 ore; interruzione: reagenti persi, PM no. Da Artefatto (§25.4): chi soddisfa la SnT lo attiva senza
    Ritualista, senza Prove e senza Canali; l'intero costo dalla riserva integrata Verde o Bianca; l'attivazione
    continua dura quanto la celebrazione. → `incantesimi.json` (Rigenerazione: `procedura_rituale`),
    `regole.json` → `rituali` (§24.6), `src/lancio.js` (`calcolaRituale`, `attivazioneInfusa`), «Lancia!»
    (passi Versione, Rituale, Risultato), tab Artefatti e «Da artefatti», Artefatto personalizzato con
    «Incantesimo infuso». Scelte provvisorie nella nuova domanda **A.74** (VA del Canale = Rituali;
    Magistrale: i Canali tengono la quota; PM solo personali; conta Ritualista, non il livello massimo).
71. **Attacchi e Difese con VA finale 20 o più** (A.78; E&L del 02/10/2026, «Risposte approvate ai 52
    riferimenti dell'app», decisione 3). Gli attacchi e le Difese attive si tirano anche con VA finale 20 o
    più; restano le eccezioni esplicite che colpiscono automaticamente (Colpo Elementale). Naturali
    Magistrali: 1 con VA finale 20, 1–2 da VA 21; con Successo Magistrale Migliorato 1–2 con VA 20 e 1–2–3
    da VA 21 (correzione al manuale: il 3 diventa Magistrale già da VA 21); il 20 resta Maldestro. Le altre
    Prove seguono il §1.7 (successo automatico da 20, salvo le Prove obbligatorie del §1.7.1). →
    `regole.json` → `prova` (`tiro_sempre`, `magistrale_migliorato`; TODO tolto), `src/prova.js`
    (`esitoProva` con `tipo`, `limiteMagistrale`), promemoria di «Attacca!» e «Lancia!» (`src/attacco.js` →
    `promemoriaMagistraleNaturale`).
72. **Batterie oltre i 5 PM: peso, Qualità, PS e PI** (A.75; E&L del 02/10/2026, decisione 16; Equipaggiamento
    0.5 §10.1). Tutte le Batterie del campionario usano il supporto base: 0,2 kg, Qualità Comune, PS Integrità 10,
    3 PI, anche oltre i 5 PM e anche per le Batterie Matrice; non vale per Pietra della Vigilanza e Guanti. →
    `artefatti.json` (19 TODO tolti; `tools/lotti/lotto_artefatti_cap10.mjs`, con il catalogo del cap. 10:
    Batterie Matrice, Schegge instabili, Pietra, Guanti). REP «Epica» nuova sigla (`index.json`, EP), con la
    domanda A.83 sulla Prova di ricerca.
73. **Katana Ryūjin** (A.62; E&L del 02/10/2026, decisione 15). Natura Naturale; attiva 1d8 + 1 + 1d6 con la
    proprietà Plasma, un solo colpo (Difese e AR una volta); «Plasma» non è una Natura. → `armi_corporative.json`
    (attivazione: natura Naturale, «anche» la proprietà Plasma).
74. **Esoscheletri e armature servoassistite** (A.63; decisione 18). NEC Rossi di formato dedicato al modello,
    con autonomia, ricarica e ricambio della scheda (XO-102 8 h, 1.500 cr; Vulkan 8 h, 3.000; APE 6 h, 2.000;
    Mk IV Felis 8 h, 2.000; Powersuit 8 h, 2.000; Shoa Ace Custom 6 h, 2.500; Demonhunter 6 h, 2.500);
    sostituzione 1 minuto; nessuna intercambiabilità implicita. → `alimentazione` in ore (riserva al tavolo).
75. **NEC Blu IAS** (A.64; decisione 20). 1.000 Lx = 20 cariche IAS da 50 Lx: Blink 20, Power Blink 10,
    Antigrav 20 Round, Mirrorshard 20 minuti, Disturbatore 20 Round, Silent 20 minuti; ricambio 1.000 cr,
    ricarica 50 cr in 1 ora, sostituzione 1 minuto a sistema spento. → `alimentazione` a usi dei 5 moduli.
76. **Modulo Blu del Gehemmapuker; niente travaso fra NEC** (A.67; decisione 14). Il Gehemmapuker usa
    `nec:modulo-blu` (2.500 Lx, 50 Lx per attacco, 50 getti; cambio 1 AzP); una sola voce di catalogo. Regola
    generale: l'energia di un NEC non si riversa in un altro; si sposta solo il NEC fisico. → `nec.json` (cella
    e compatibilità del Modulo Blu), voce `munizioni:pacco-nec-gehemmapuker` tolta con migrazione
    (`index.json` → `rif_sostituiti`), `regole.json` → `nec.travaso`; `src/ricarica.js` accetta un NEC come cella.
77. **Dotazioni con più schede** (A.65; decisioni 10 e 11). Nuova scheda «Corredo agricolo Standard —
    Allevamento» (2 kg, 200 cr, CO, +0); la coltivazione resta sugli Attrezzi agricoli di base. Strumento
    musicale portatile a scelta, acustico (2 kg, 400 cr) o elettronico (3 kg, 800 cr, NEC Verde compatto), senza
    sovrapprezzo. → `strumenti_professionali.json`, `dotazioni.json` (`rif_per_sotto`, sotto-scelta
    «strumento_musicale» nel wizard), `src/equipaggiamento.js` → `schedaDiDotazione`.
78. **Pasto con il Corredo da cucina** (A.66; decisione 19). 30 minuti per fino a quattro persone, senza Prova;
    NEC Rosso standard da 500 Lx, 50 Lx a preparazione (10); cambio 1 AzP; ricarica 1 ora, 5 cr. → TODO tolto
    (i dati coincidevano).
79. **Interfaccia neurale standard** (A.68; decisione 21). 3.500 cr + 2.000 di installazione, 2 UMN; profilo
    come la CYBERTRONIC; associazione a equipaggiamento CYBERTRONIC con 1 minuto e una Prova di Tecnologia.
    → `impianti.json` (prezzo: si compra).
80. **Cartuccia chirurgica e set chirurgico** (A.71; decisione 17). Un solo consumabile, «Cartuccia chirurgica —
    set sterile monouso», 500 cr o 2.500 per cinque, consumato all'inizio di ogni procedura. → `sanitario.json`
    (una voce, con la confezione), voci del set tolte con migrazione (la confezione diventa cinque cartucce).
81. **Rituale di Rigenerazione: i quattro punti** (A.74; E&L del 02/10/2026, decisioni 1, 2, 12, 13). 1. Il VA
    pertinente del Canale è il suo VA di Rituali (contributo +0…+4 per fascia, massimo +5 in tutto; il +2 della
    costruzione Magistrale del supporto è a parte e non consuma il limite). 2. Dopo un Successo Magistrale il
    costo si dimezza una volta (per eccesso) e la ripartizione è libera: somma uguale al nuovo costo, nessuno
    oltre la quota dichiarata, Officiante almeno metà Grado, ogni Canale con un contributo almeno 1 PM, quello con
    quota 0 resta a 0 (supera la scelta provvisoria «i Canali tengono la quota»). 3. Il Rituale diretto si paga
    solo con PM personali di Officiante e Canali; l'attivazione da Artefatto segue Esclusiva/Universale (§26.2).
    4. Le versioni dipendono da Ritualista (Minore 9–10, Maggiore 12–18) e dalla procedura, non dal livello
    massimo degli Incantesimi. → `regole.json` → `rituali` (`magistrale`, `bonus_costruzione_magistrale`,
    `decisioni`; TODO tolti), `incantesimi.json` (Rigenerazione: `decisioni`), `src/lancio.js` →
    `ripartizioneMagistrale`, passo Risultato del Rituale in «Lancia!» con le quote modificabili.
82. **Capolavoro del Corazzaio** (A.61, per il Corazzaio; E&L del 02/10/2026, decisione 4). Il «+1 Protezione»
    dell'armatura Capolavoro diventa +1 a una sola Contromisura numerica scelta alla costruzione (Ignifugo,
    Termico, Isolante, Dissipante, Imbottita, Anticorrosivo): assente vale 1, con valore X passa a X + 1; non
    aumenta l'AR né riduce i danni ai PV; Riflettente esclusa. → `classi.json` (Corazzaio:
    `capolavoro_armatura`, TODO tolto), scelta sulla voce dell'armatura (`capolavoro`) nell'Inventario,
    effetto «contromisura» nelle Resistenze e riga di provenienza nell'AR (`src/equipaggiamento.js` →
    `effettoCapolavoro`, `src/protezione.js`). Restano aperte per A.61 gli altri Talenti del censimento.
83. **Formato dei nemici** (A.73; E&L del 02/10/2026, decisioni 5–9). Formato confermato, a valori già
    calcolati e comune all'app e al futuro bestiario, con quattro campi in più: azioni per turno (AzP, AzM ed
    eccezioni), Contromisure con nomi e valori, Abilità rilevanti con VA, talenti e capacità speciali con effetto,
    costo e limiti. Le sei Caratteristiche nel bestiario, facoltative nell'app (mancante ≠ 0, nessun
    ricalcolo); parità d'Iniziativa DES → INT → 1d10 se manca una Caratteristica. Al tavolo PV attuali e
    massimi, Ferita e Menomazioni con la procedura dei PG (§5.14); nessun Affaticamento. Incantesimi con
    «Lancia!» quando ci sono nome, versione, VA di lancio e costo in PM (PM dalla riserva del nemico);
    incompleti, promemoria. Movimento: Passo obbligatorio, Corsa 2× e Scatto 3× se mancano, «non consentito»
    distinto da «mancante». → `data/formato_nemici.json` (TODO tolti, `decisioni`, `tavolo`, `contromisure`,
    campi `azioni`, `contromisure`, `abilita`, `capacita`, incantesimi con `livello`, movimento «non_consentito»),
    `src/validate.js` (`oppure`, sorgenti `abilita` e `contromisure`). Il Tavolo del Master (branch
    `tavolo-direttore`) applica Ferite, «Lancia!» e i campi nuovi.

## 3 ottobre 2026 — durate degli Incantesimi lanciati: domande aperte

Lavoro sulle durate degli Incantesimi (`tools/durate_incantesimi.mjs` → `incantesimi.json` → `meccanica.durata`,
`src/durate-incantesimi.js`). Una domanda nuova, nel pacchetto per il Doc «per-davide.md»:

- **A.88 — Durata a Concentrazione di Individuare** (Magia, scheda di Individuare). *In attesa.* La scheda fa
  scegliere fra Concentrazione e durata fissa, ma la tabella delle versioni dà solo la durata fissa: qual è la durata
  massima a Concentrazione di ogni versione? Nel frattempo l'app usa la durata fissa anche con Concentrazione e mostra
  la domanda nel riquadro «Durata e bersagli» di «Lancia!» (TODO(Davide) in `meccanica.durata`).

Scelte prese senza domanda, perché il manuale le dice:

- Scadenza: dal Round del lancio alla fine del Round R + N, il Round del lancio non conta (Magia, «Scadenze e
  interruzione degli effetti»: 5 RND lanciato nel Round 2 termina alla fine del Round 7), come `regole.json` →
  `durate_round`.
- Concentrazione: un solo incantesimo mantenuto; avviarne un altro a Concentrazione termina il precedente (Magia,
  «Durata e Concentrazione»).
- Scudo: con Concentrazione la durata massima è il doppio della durata fissa (`concentrazione_doppia`).
- Incantesimi Estesi non allunga da sé la durata: toglie il raddoppio dei PM quando si Anticipa la Durata, e la
  durata passa al gradino successivo della scala della scheda (sez. 12.3, `src/anticipazione.js`).
- Marchio Psichico: le durate per inseguimento e combattimento della seconda tabella della scheda mancavano nei
  dati; ora sono le colonne «Durata inseguimento» e «Durata combattimento» delle versioni.

## 3 ottobre 2026 — risposte ai 6 quesiti dell'app e 5 punti Abilità liberi (E&L del 03/10/2026)

Doc «E&L – Risposte e correzioni approvate», versione del 03/10/2026 14:13 UTC, blocco «Risposte approvate ai 6
nuovi quesiti dell’app e punti Abilità liberi» (testo in `docs/risposte-master-2026-09-26.md`).

84. **Pelle di Rinoceronte: manovre di forza** (A.81, risposta 1). Il +3 vale solo nelle Prove già previste da
    Immobilizzare (Corpo a corpo o Atletica per afferrare, resistere, mantenere la presa o liberarsi), Sbilanciare
    (Prova offensiva di Corpo a corpo e opposizione con Atletica), Disarmare (Prove offensive o difensive con Corpo a
    corpo) e Incalzare (Prova offensiva di Corpo a corpo); fuori dalle manovre, +3 ad Atletica solo per uno sforzo di
    forza (sollevare, spingere, trascinare, forzare un’apertura). Mai a Difese o all’Abilità dell’arma; nessun tiro in
    più; non a Attacchi normali, Stordire, Affondo, Spazzata, Colpo Mirato. → `tecniche_interiori.json`
    (`tools/effetti_tecniche.mjs`: usi specifici «Sforzo di forza», «Immobilizzare e opposizione a Sbilanciare»,
    «Immobilizzare, Sbilanciare, Disarmare, Incalzare»; `attacco.manovre_forza.manovre`), `src/attacco.js` (+3
    sommato in «Attacca!» quando la Prova usa Corpo a corpo, promemoria altrimenti). TODO tolto.
85. **Onda Interiore: bonus di SAG al danno** (A.82, risposta 2). Dado della Disciplina e del Grado, più il bonus di
    SAG del §5.13 (tetti +1/+2/+3 per livello), non FOR; Prova di Corpo a corpo, Vettore Distanza, danno Magico; il +2
    Ravvicinato di Pelle di Rinoceronte non si applica. → `tecniche_interiori.json` (`onda.bonus_caratteristica: "SAG"`),
    `src/attacco.js` → `profiloSenzArmi`. Corregge il provvisorio «bonus di FOR sì».
86. **Rinforzi indossati da soli e armatura tolta** (A.80, risposta 3). Indossabili da soli: tutti i soprabiti e
    mantelli, Tabardo consacrato e Sottogiacca protettiva IES; gli altri (kit, piastre, inserti, Rivestimento CS-R10,
    Rivestimento flessibile Ghost, Rinforzo flessibile Mortificator) solo montati. Profilo autonomo approvato: Rinforzo
    Leggero, AR 1 ordinaria, FOR 3, categoria Leggera (−1 VA al lancio con Potere, normali penalità per FOR
    insufficiente); PI, Qualità, PS, prezzo e proprietà della scheda, che valgono anche da soli. Con un’armatura
    compatibile il capo si usa come rinforzo e il profilo autonomo non si somma; togliendo l’armatura un rinforzo
    strutturale resta montato e non dà nulla, un capo autonomo che resta indossato usa il proprio profilo; più capi
    sovrapposti non aggirano i limiti. → `regole.json` → `rinforzi` (`da_solo.ar: "profilo_autonomo"`,
    `profilo_autonomo`, `uno_solo`, `decisione`; TODO tolto), `rinforzi.json` (`tools/lotti/lotto_rinforzi_armature.mjs`:
    16 indossabili da soli), `src/equipaggiamento.js` (penalità della categoria), `src/protezione.js` (AR).
87. **Granate e razzi senza bonus di Caratteristica** (A.86, risposta 4). Confermato il provvisorio: danno completo
    della munizione con i bonus fissi della scheda (Granata standard a frammentazione 1d6+1 a qualsiasi livello), per
    granate a mano, lanciagranate anche integrati e lanciarazzi. → `regole.json` → `danno_caratteristica.esplosivi`
    (`decisione`, TODO tolto).
88. **Individuare a Concentrazione** (A.88, risposta 5). La scheda 23.9 ha già la colonna «Concentrazione massima»
    (nei dati «Concentr. massima»): 6–8 10 minuti, 9–11 30 minuti, 12–14 1 ora, 15–17 2 ore, 18 4 ore; durata fissa
    5 RND, 10 RND, 20 RND, 5 minuti, 10 minuti. La modalità si sceglie al lancio; l’Anticipazione alza di un gradino
    solo la durata scelta. → `tools/durate_incantesimi.mjs` riconosce la colonna, `incantesimi.json` →
    `meccanica.durata.concentrazione` (TODO tolto).
89. **Reperibilità Epica** (A.83, risposta 6). EP fra Molto Rara e Leggendaria: ricerca con Oratoria −6 VA, se il
    Direttore stabilisce che esiste una possibilità concreta di reperimento (per gli Artefatti un’offerta o una
    commissione); un successo non obbliga a vendere né toglie prezzo, autorizzazioni o tempi. Batterie Matrice colorate
    Epiche, Bianche Leggendarie. → `equipaggiamento/index.json` → `reperibilita.EP` (TODO tolto).
90. **5 Punti Abilità Liberi a ogni Grado, compreso il primo** («Correzione aggiuntiva»). *Superata dalla decisione 92
    (7 punti, 04/10/2026).* Sostituisce i 10 del §2.13 e
    del §8.3 (Doc del 27/09, per-davide A.52): 5 alla creazione e ai livelli 4, 8, 12, 16 e 20. → `regole.json` →
    `creazione.punti_abilita_liberi: 5`, `avanzamento.eventi` → `punti_abilita:5`. I personaggi salvati con 10 per
    Grado hanno punti in eccesso: la scheda resta utilizzabile, l’avviso «Con la nuova regola di Davide hai X punti
    Abilità liberi in più del consentito: togline X» (`regole.json` → `regole_aggiornate.eccesso`) compare in testa
    alla SD, nella tab Abilità (con le Abilità che hanno ricevuto punti liberi), nella stampa e all’import; «Togli»
    toglie i punti un evento alla volta (`src/avanzamento.js` → `avvisoPuntiEccesso`, `statoRimozione`,
    `validaRimozione`, `applicaRimozione`; `src/ui/completa.js` → `renderTogli`). I PG d’esempio e il bestiario umano
    sono rigenerati con 5 punti. Il testo del Giocatore (§2.0, §2.13 con l’esempio dell’Agente, §2.17, §8.1, §8.3)
    dice ancora 10: errata proposta A.89. Nell’esempio del §2.13 Percezione 2 + Raggirare 4 non stanno più in 5 punti:
    i test usano Percezione 2 + Raggirare 3 (Percezione VA 12, Raggirare VA 11) finché Davide non rifà l’esempio.
91. **Incursore: Armi da guerra Professionale, Armi da mischia Generica** (Manuale del Giocatore §3.7, Doc del
    03/10/2026 19:16). Nel profilo di competenza dell'Incursore le due Abilità si scambiano di categoria; i conteggi
    2 S / 6 P / 12 G / 4 N e le basi 7/6/5/3 restano. → `classi.json` → Incursore `competenze` (`versione_manuale`
    aggiornata al Doc del 03/10). Conseguenze: *Armi da guerra* guadagna +1 di base (5 → 6) e il limite del VA
    personale sale alla fascia P (9 al I Grado, 19 al VI); *Armi da mischia* perde 1 di base (6 → 5) e scende alla
    fascia G (7 al I Grado, 17 al VI), **pur restando una delle cinque Abilità di Classe** che ricevono +1 per Grado:
    quei +1 si registrano sempre ma, oltre il limite G, restano inattivi (§8.3, `src/competenze.js` → `puntiUtili`),
    e i punti liberi già spesi che non aumentano più il VA si riassegnano con «Assegna». I tre Eretici del bestiario
    umano e l'Eretico corrotto del Bestiario proposto (§5.5.1) combattono da Incursore: il VA del Pugnale da
    combattimento cala di 2 a ogni grado (9/11/13 → 7/9/11) e i «Round per abbattere un PG» della taratura salgono
    (9 → 11,6; 8,9 → 11,2; 6,6 → 8). Esempi e bestiario umano rigenerati, `docs/bestiario/bestiario.md` e `.html`
    aggiornati.

## 4 ottobre 2026 — 7 Punti Abilità Liberi (Davide a Marcello, risposta alla A.90)

Messaggio di Davide a Marcello del 04/10/2026, in risposta alla A.90 («Punti Abilità Liberi: 5 o 7?»): «non vedo le
modifiche che ho fatto ieri, quelle delle abilità (7 punti invece che 5) e della modifica dell'incursore».

92. **7 Punti Abilità Liberi a ogni Grado, compreso il primo** (A.90; fonte: Davide a Marcello, 04/10/2026). Vale il
    Manuale del Giocatore del 03/10/2026 sera (§2.0 passo 5, §2.13, §2.18, §8.1, §8.3, §8.7): 7 alla creazione e ai
    livelli 4, 8, 12, 16 e 20. L'E&L del 03/10 con 5 punti (decisione 90) e il Manuale dei Mostri §5.2 sono superati.
    → `regole.json` → `creazione.punti_abilita_liberi: 7`, `avanzamento.eventi` → `punti_abilita:7`. Personaggi
    salvati: chi ha 5 punti per Grado ha 2 punti da assegnare per evento, con l'avviso «Con la regola aggiornata di
    Davide hai X punti Abilità liberi ancora da assegnare» (`regole.json` → `regole_aggiornate.mancanti`) e
    «Assegna»; chi ne ha 10 ha 3 punti in eccesso per evento, con l'avviso e «Togli» già esistenti (testo
    `regole_aggiornate.eccesso`, ora «Con la regola aggiornata di Davide…»). Nessun punto si toglie o si aggiunge da
    solo. L'esempio del Mishima Agente del §2.13 torna quello del manuale (Percezione 2, Tecnologia 1, Cultura 1,
    Raggirare 3): i test lo usano. PG d'esempio e bestiario umano rigenerati con 7 punti.

## 5 ottobre 2026 — risposte in blocco (E&L del 05/10/2026), primo lotto applicato

Fonte: E&L del 05/10/2026, «Risposte approvate — aggiornamento dei quesiti aperti» (testo in
`docs/risposte-master-2026-09-26.md`, ricognizione in `docs/ricognizione-2026-10-05.md`). Qui le voci applicate;
le altre si registrano lotto per lotto.

93. **Dotazioni collegate alle schede del catalogo** (A.34). Gli oggetti della dotazione sono voci della loro scheda
    di catalogo (con il nome della dotazione in `nome_dotazione` se differisce), non voci personalizzate; i PG salvati
    si migrano all'apertura (`migraVociDotazione`, stessi uid, stato, quantità e PI attuali). Cassetta degli attrezzi,
    Attrezzi agricoli di base, Corredo agricolo Standard per allevamento: Comune, PS 10, 4 PI; Corredo artigianale
    professionale e Corredo di analisi da campo: Non comune, PS 12, 4 PI (`strumenti_professionali.json`). Lo
    scambio al 100% resta solo per gli armamenti ammessi.
94. **ASA Scout MK4: profilo e dotazione approvati** (A.101). Valore 202.520 cr con le voci; M606 dal catalogo
    (19.000 cr, 3 cr a colpo, 400 caricate + 800 di riserva); copriruote 150 cr e sollecitazione delle Terre del
    Fuoco (PS fallita: −1 PI al copriruota attivo o alla Propulsione); trazione Rossa in due banchi da 50.000 Lx,
    200 Lx/km, 100 Lx/ora da fermo, ricambio da 50.000; Modulo Verde 10.000 Lx con supporto vitale 200 Lx/ora e
    ricambio; aria 8 ore fisse + 2 bombole da 8; riparazioni 300/250/500 cr per PI, officina 100 cr/ora, corredo di
    manutenzione +2 a Tecnologia; dotazione sanitaria e accessori nel testo della dotazione. → `data/veicoli.json`,
    `src/veicoli.js` (`energia`, `munizioni`, `consumaRisorse`, `installaRicambioEnergia`,
    `munizioniArmaVeicolo`, `sollecitazioneFallita`), tab Veicoli e foglio Veicoli della SS. Il vecchio
    `nec: { lx }` riempie i banchi in ordine; le riserve che il file non aveva partono dalla dotazione approvata.
95. **Autovettura civile: REP Comune** (A.102).
96. **Esempio del §4.3 generico** (A.103): lo Scout resta Corazzato 1; prima la PS, poi Corazzato, minimo 0
    (`veicoli.json` → `danno.esempio.nota`; motore già conforme).
97. **Andatura attuale e scelta** (A.104): `andatura` è quella attuale, `andatura_scelta` quella da adottare;
    «Esegui il cambio» sposta l'attuale di una fascia (1 AzM), fuori dal Round si può impostare subito.

98. **Attacco a distanza: sette chiarimenti** (A.38). (1) Movimento Tattico e Movimento Fluido si sommano fino ad
    annullare la penalità del proprio movimento (Scatto −6 → −4 → −2). (2) Attaccare dalla Copertura: 1 AzM + 1 AzP,
    uscita e rientro entro 6 Q; dal livello 12 le due AzP prima di completare il movimento (promemoria). (3) Seconda
    Prova a −4 con i soli modificatori personali, Fuoco di Precisione −2, Fuoco Controllato la elimina: già così.
    (4) Mira Selettiva: già così. (5) Imbracciare costa 1 AzM, senza Prova; Imbracciatura Rapida gratuita una volta
    per Round; il movimento la fa perdere. (6) Tiro a Bruciapelo Migliorato contro chi impegna al Contatto: penalità del
    Tiro Ravvicinato e danno ×2 senza +3/+5: già così. (7) Movimento Evasivo: almeno 1 Q, non con «Fermo»; il bersaglio
    ha anche il Passo. → `regole.json` → `attacco_distanza` (`copertura.due_azp_dal_livello`,
    `imbracciatura.azioni_movimento`, `testo_a38`), `src/attacco.js`, `src/ui/attacco.js` («Imbracciatura»: già,
    ora, senza).

99. **Carica fino alla Corsa massima** (A.40). Almeno 3 Q di percorso rettilineo, 1 AzM + 1 AzP; da 3 a 6 Q −2 al
    proprio VA e −4 agli avversari, da 7 Q fino alla Corsa massima −4 e −6, danno ×2; tolto il limite di 12 Q, nessuna
    terza fascia. → `regole.json` → `attacco_ravvicinato.carica.fasce` (ultima fascia con `a: null`, `decisione`),
    `src/attacco.js` → `fasciaCarica`, pulsanti dei Q in «Attacca!» con la Corsa, testo della SS.

100. **Sanguinante X da un attacco** (A.76). Si applica se almeno 1 danno del colpo supera l'AR: prima il danno,
    poi subito X PV ignorando AR, Parata e Schivata, una sola volta per bersaglio per attacco (con più colpi o più voci,
    la maggiore); poi all'INI della fonte, al massimo una volta per Round, la perdita iniziale già contata; fra più
    sanguinamenti il maggiore; nessuna Ferita immediata a 0 PV. → `regole.json` → `stati` (Sanguinamento:
    `richiede_penetrazione`, `iniziale_una_per_attacco`, `decisione`), `src/danno.js` → `applicaColpo` (il controllo
    dell'AR passa dall'interfaccia al motore). Periodicità e maggiore erano già in `src/periodici.js`.

101. **Regime di lancio dei nemici** (A.84). Taumaturgo (versioni 1–3 senza Prova salvo le condizioni che la
    impongono, poi 0/−2/−4/−6/−8), altro utilizzatore autorizzato (Prova sempre, 0/−2/−4/−6/−8/−10), capacità specifica
    (segue il profilo: promemoria). Per gli umani dall'Addestramento effettivo; una creatura capace di magia non è
    automaticamente un Taumaturgo; senza regime la voce è incompleta. → `formato_nemici.json` → `incantesimi.voce.regime`
    (in `completo_se`), `regimi_lancio`; `src/nemico-lancio.js` (colonna giusta, via l'assunzione «tutti Taumaturghi»
    e il suo promemoria); `src/nemico-da-pg.js` scrive il regime. Corretto l'errore della ricognizione: un PG non
    Taumaturgo convertito in nemico aveva il VA di lancio ricalcolato con la penalità del Taumaturgo. Il Legionario
    oscuro d'esempio resta senza regime (incompleto) finché il profilo non lo dichiara.
102. **Bonus di SAG al danno magico dei nemici** (A.85). Non è nel danno del catalogo: per gli umani costruiti come PG
    si calcola con i tetti +1/+2/+3 (`nemicoDaPg`), per le creature si dichiara nel profilo
    (`bonus_danno_magico`, intero o «incluso» se la formula lo contiene già); si aggiunge una sola volta; se manca, il
    danno lo segnala («bonus di SAG da dichiarare») e non lo assume 0. Bestiario umano rigenerato.

103. **Deposito e Sintonizzazione** (A.59). Depositare un Artefatto non interrompe la Sintonizzazione, che continua a
    occupare la capacità; si interrompe solo volontariamente (la casella «Sintonizzato», attiva anche nel deposito).
    Riprendere un oggetto ancora sintonizzato non richiede una nuova procedura. Una batteria depositata non alimenta gli
    Incantesimi (non è trasportata). Collocazione e Sintonizzazione restano distinte. → `artefatti.json` →
    `sintonizzazione.deposito` (`interrompe: false`), `src/equipaggiamento.js` (capacità e contenitori), tab Artefatti.
    Sostituisce la regola provvisoria del pezzo 4 del layout (`docs/layout-sd.md`).

104. **Illuminazione e penalità visive** (A.106). Luce sufficiente nessuna penalità; penombra −2 VA; luce molto scarsa
    −4 VA; buio totale come Accecato (−8, niente Tiro o Colpo Mirato), senza sommare luce e Accecato. Riguarda la
    Percezione visiva (valore a parte), gli attacchi e le Difese che dipendono dalla vista; non udito, Potere o PS. La
    visione notturna (impianto 80 Q, termica 40 Q, Vista Felina 20 Q) elimina −2/−4 entro la portata, mai nel buio
    assoluto; Visione Perfetta riduce di 3, fino a 0, la penalità alla Percezione visiva. → `regole.json` →
    `illuminazione` e `categorie_prove.luce`; `src/condizioni.js` (`luceAttiva`, `statiEffettivi`,
    `visioniPersonaggio`); sessione `luce` e `luceVisione` (scritte solo se servono); «Luce sul bersaglio» nelle tab
    Combattimento e Abilità e in «Attacca!». Tolti i TODO A.106 degli impianti. Resta il `TODO(Davide)` A.116: quali
    Abilità sono «attività pratiche che richiedono visione» (per ora solo attacchi e Difese).

105. **Regime di lancio dei nemici già esistenti** (seguito di A.84). Il Legionario oscuro d'esempio dichiara
    «capacità specifica» (creatura); il bestiario umano ha già il regime; il Bestiario proposto non ha incantesimi. Per i
    nemici salvati senza regime la carta della plancia propone il regime quando è certo (umano convertito da un PG:
    dalla Classe indicata in «fonte», Taumaturgo o altro utilizzatore; creatura: capacità specifica) con «Conferma»,
    che lo scrive nello scontro con una riga di registro; nulla cambia da solo. → `src/nemico-lancio.js` →
    `regimeProposto`, `src/scontro.js` → `confermaRegimeNemico`, `src/ui/nemici.js`, `src/ui/tavolo.js`.

106. **Rune e Tatuaggi** (A.98). Ampliamento futuro dei Poteri Sciamanici: nessuna sezione vuota né bonus nell'app. →
    tolta la sezione chiusa della tab Poteri (`regole.json` → `poteri.in_arrivo` vuoto); voce 26 di `docs/backlog.md`.

107. **Bestiario umano** (A.79). Avversari umani costruiti come PG: Recluta 2°, Veterano 5°, Élite 8°, PV con la media
    del dado arrotondata per eccesso, 7 punti liberi per Grado. Le etichette Recluta/Veterano/Élite/Boss e il numero dei
    PG non danno PV, danni o Azioni: «Crea nemico» usa il profilo del convertitore com'è (via moltiplicatore dei PV, AzP
    del grado e bonus di grado al danno del §3.2); il bonus resta solo per l'equipaggiamento dell'Umanoide mostruoso
    (§4.4, ultima colonna). Eretico: «Eretico — profilo umano senza poteri oscuri», nessun Dono dell'Oscura Simmetria,
    nessuna Corruzione dal nome; tolto il TODO. → `tools/genera_nemici_umani.mjs`, `src/crea-nemico.js`,
    `docs/bestiario/bestiario.md` (§3.2, §4.4, §5.5.1), `data/bestiario.json`; schede del cap. 5 riallineate con
    `tools/aggiorna_creature_bestiario.mjs` (Eretico corrotto).

108. **Bestiario: volo, taglia, Boss e moduli** (A.95, A.96, A.97). Tolti il −2 VA contro chi vola e il +2 VA contro le
    creature grandi (dati, motore, carte, formato dei nemici, documento); restano le andature e le regole specifiche di
    taglia (Sbalzante). Boss è un'etichetta: niente PV, AzP o resistenza agli Stati automatici, resta la capacità
    propria della creatura pronta. Via il costo universale dei moduli e il grado effettivo; la difficoltà di «Prepara
    scontro» e i Round di resistenza sono una «Stima sperimentale, da verificare al tavolo» (`bestiario.json` →
    `equilibrato.etichetta`). Ritaratura con lo stesso peso del modello dell'Appendice A: Alato PV × 1 (prima 0,85),
    Gigante × 1,1 (prima 1,25); le schede del cap. 5 ricalcolate dal motore (`tools/aggiorna_creature_bestiario.mjs`),
    le colonne Boss con i valori del loro grado. → `tools/lotti/lotto_bestiario_dati.mjs`, `src/crea-nemico.js`,
    `src/ui/crea-nemico.js`, `src/ui/preparazione.js`, `src/ui/nemici.js`, `tools/taratura_bestiario.mjs`,
    `docs/bestiario/bestiario.md` e `.html` (§1.2, §1.7, §2.1, §2.3–§2.5, §3.1, §4.1–§4.4, cap. 5–6, nota in Appendice A).

109. **Impianti: installare, rimuovere e reinstallare** (A.69). Clinica: riesce sempre, tariffa del catalogo
    (installazione e reinstallazione 100%, rimozione 50%). Personaggio: Medico I e struttura, una Prova di Medicina, set
    chirurgico da 500 cr per tentativo; Magistrale metà tempo, fallimento incompleto senza costo UMN, Maldestro peggiora
    una Ferita. Tempi 4/2/4 ore (sostituzione 6), Chirurgia Precisa −20%, riduzioni al massimo 50%. L'impianto rimosso
    resta nell'inventario e la perdita resta; reinstallare lo stesso esemplare non la fa ripagare e riconsuma gli UMN
    recuperati. → `regole.json` → `impianti.procedure`, `src/umanita.js` → `preventivoIntervento`, tab Cibernetica
    («Rimozione» sugli impianti installati, «Installazione»/«Reinstallazione» su quelli nell'inventario, con i crediti).
110. **Recupero dell'Umanità** (A.70 e A.92). Solo con la Riabilitazione dopo la rimozione di un impianto: cicli di 7
    giorni; personaggio 500 cr e Prova di Medicina (Magistrale +2, successo +1, altrimenti 0, Maldestro peggiora una
    Ferita); clinica 1.000 cr per +1; ogni perdita una sola volta, fino a UMN 20. → `regole.json` →
    `umanita.riabilitazione`, `src/umanita.js` → `riabilitazione` (recuperi legati alla perdita, `uid` e `procedura`),
    tab Cibernetica («Riabilitazione» sulle perdite recuperabili; tolto il recupero libero). I recuperi registrati prima,
    senza rimozione, restano nel calcolo con un avviso, senza modifiche automatiche: `TODO(Davide)` A.111.
111. **Scheda unica del veicolo** (A.91 e A.105). Un veicolo ha un solo record, condiviso fra le schede dei PG e il
    Tavolo del Master: cartella `veicoli/` del server (fuori da git, `LEGGIMI.txt` tracciato), un file per veicolo con
    revisione e conflitto 409 come gli scontri (`server.mjs` → `/api/veicoli`); proprietario (un PG o il gruppo)
    distinto dal conducente, mitragliere a parte. Nel file del PG resta il riferimento `{ uid, rif, nome }`; un veicolo
    salvato prima nel file diventa un record alla prima apertura con il server (PI, energia, munizioni, andature
    conservati); lo stesso veicolo del gruppo in più file si segnala e non si unisce da solo. Le modifiche concorrenti
    si riapplicano campo per campo sul record nuovo (`applicaPatch`). Senza server il veicolo resta nel file del PG,
    con l'avviso. In scontro il mezzo non ha Iniziativa né Azioni: si muove all'Iniziativa del conducente, una volta
    per Round, e il cambio di conducente non concede un secondo movimento; conducente a 0 PV o Svenuto → movimento
    residuo del §5.6. Carta del veicolo nella plancia con «Muovi» e «Colpito». → `src/veicoli-registro.js`,
    `src/ui/veicoli-registro.js`, tab Veicoli, `src/ui/tavolo.js`. Permessi e nome della struttura provvisori:
    `TODO(Davide)` A.113 (`veicoli.json` → `personaggio`).
112. **Sintesi operative dei Talenti in stampa** (E&L del 05/10/2026, impostazione approvata). Nel foglio 2 della SS
    ogni Talento stampa una sintesi dedicata (effetto e valori, condizioni, costi in Azioni o PM, frequenza,
    riferimento al manuale) al posto della prima frase; se un Talento non si riassume senza perdere limiti, la sintesi
    lo dice e rinvia al testo completo. Campo `sintesi` { testo, rif, stato } in `classi.json` e
    `talenti_liberi.json` (validatore). Scritte il 05/10 le 41 sintesi dei Talenti dei sette PG reali e dei PG
    d'esempio (`tools/lotti/lotto_sintesi_talenti.mjs`), tutte `da_verificare` (asterisco in stampa, elenco in
    `docs/sintesi-talenti-da-approvare.md`); gli altri Talenti stampano la prima frase con «sintesi da redigere».
113. **Anticipazione: esempi approvati** (A.72, E&L del 05/10/2026). Criterio: un solo aspetto, un solo gradino
    previsto, versione invariata; costo base raddoppiato e Potere più difficile di una categoria, Prova sempre; i
    cinque Talenti degli aspetti tolgono il raddoppio, Anticipazione Migliorata solo la difficoltà; nessun gradino
    inventato. Scale approvate (12 aspetti): Irrobustire PV temporanei 4 → … → 28 e Durata 10 Round → … → 4 ore (una
    sola scala); Telecinesi Durata per versione, Concentrazione oppure fissa; Mente Disincarnata 1 → 3 → 6 → 10 km
    (alla versione 18 nessun gradino); Illusione, complessità per versione, massimo dalla 9; natura del danno di Muro,
    Esplosione e Cono Elementale e natura del danno reattivo di Armatura Elementale Naturale → Magico → Etereo;
    Resistenza Fisica +1 al solo bonus scelto (generale o mirato); Efficienza modalità B, +1 al VA oppure al danno.
    → `tools/anticipazione_approvate.json` (rispettato da `tools/scale_anticipazione.mjs --scrivi`, `approvata:
    "A.72"`), nuovi tipi `scelta`, `per_versione` e `incremento` con `parte` in `src/anticipazione.js`. Gli altri 32
    aspetti, compreso il Mod. PS di Armatura Elementale, restano «da definire al tavolo» con `TODO(Davide)` A.109.
114. **Struttura della scheda digitale** (A.60, E&L del 05/10/2026), parti decise. Otto schede (già così). Mani
    registrate: campo facoltativo `mano` (destra o sinistra) sulla voce dell'arma o dello scudo, «Cambia mano» e «Scambia
    mani» nei riquadri della tab Combattimento; senza il campo vale l'ordine dell'Inventario; un'arma a due mani occupa
    «Due mani»; due armi in mano non attivano da sole «Combattere con due armi» (`src/equipaggiamento.js` →
    `assegnaMani`). Vista rapida «Protezioni addosso» (armatura con i rinforzi, scudo, elmetto) con il costo per
    indossare o togliere: elmetto 1 AzP a mani libere (Armamenti §7.21.1); armatura, rinforzi e scudo «costo da definire»
    (`regole.json` → `protezioni_rapide`, `TODO(Davide)` A.110). Ferite, Affaticamento, Corruzione e Stati modificabili
    anche nella tab Abilità, sugli stessi campi della sessione.

## 6 ottobre 2026 — Mappa di battaglia (specifica, bozza 2)

Fonte: Google Doc «Mutant — Mappa di battaglia (specifica)», bozza 2 (ID `1UB3U98NoumK35w4nL5KHOwg7Nc-ET_-FMot7weanM3s`),
approvata da Marcello; copia in `docs/battlemap/specifica.md`, piano in `docs/battlemap/piano.md` (branch `battlemap`).

115. **Iniziativa della mappa di battaglia** (A.123, 06/10/2026). Si usa il sistema del Manuale del Giocatore di Mutant:
    Mod DES + Mod INT + 1d10 (§2.14), parità per DES, poi INT, poi scelta fra alleati o 1d10 fra avversari (§5.1),
    cioè quello che la plancia del Tavolo già calcola (`src/scontro.js`). Il d12 con le Caratteristiche 1–30 dell'app
    di Davide («EROI & LEGGENDE – Tavolo Digitale», `docs/ricognizione-battlemap.md`) appartiene al sistema
    precedente e non si usa.

116. **Nessun riuso del codice dell'app di Davide** (decisione di Marcello, 06/10/2026). La mappa di battaglia si
    scrive tutta da zero sul modello a celle; dall'app «EROI & LEGGENDE» (`F:\REPOS\Eroi-Leggende`, solo in lettura)
    non si copia né si adatta codice. La domanda A.121 (riuso del suo codice) è ritirata: nel pacchetto per il Doc va
    spostata fra le risolte come «ritirata, nessun riuso».

117. **Immagine dei nemici sui token** (A.131, decisione di Marcello del 06/10/2026). Non è una regola di gioco:
    il formato dei nemici (`data/formato_nemici.json`) ha un campo facoltativo «immagine» { file, ridotta } con
    un'immagine caricata come le mappe (in `mappe/`, con la copia ridotta per il token: `data/mappa.json` →
    immagini.token). Si imposta da «Crea nemico», dall'editor del bestiario, dalla carta del nemico nella plancia e
    dal pannello del token della mappa, e vale per tutte le copie del tipo nello scontro o nella bozza e nel bestiario.
    Senza immagine il token mostra le iniziali. Nel pacchetto per il Doc: A.131 fra le risolte.

118. **Mappa sotto la nebbia nel browser dei giocatori** (A.130, scelta tecnica di Marcello del 06/10/2026, per ora
    accettata: si gioca in casa). L'immagine di fondo arriva intera ai dispositivi dei giocatori; la nebbia è piena sul
    disegno, quindi a schermo non si vede nulla, e il server toglie dalla vista token, muri e posizioni sotto la nebbia.
    Chi apre gli strumenti del browser può vedere la mappa intera: si accetta. Non è una domanda per Davide: A.130 esce
    dalle domande (nel pacchetto per il Doc non va aggiunta). Se un giorno servisse la segretezza piena, la via è il
    frame calcolato dal master (`docs/battlemap/piano.md`, §3).

**Aperte** (testi nella sezione 15 della specifica; da mettere nel Doc «per-davide.md» con il pacchetto). A.122,
A.124 e A.125 hanno avuto risposta il 06/10 (decisioni 128–130); restano la voce «Aiuto-master» di A.122 e le vecchie
etichette numeriche delle luci di A.125 (i veicoli: risposta di Marcello del 07/10, decisione 136). A.132 e A.134 qui
sotto: risposte di Marcello del 07/10 (decisioni 134 e 135).

- **A.132 — Stordito e Attacchi di Opportunità** (07/10/2026, zone di controllo della mappa). Uno Stordito (§5.18:
  nessuna Azione Principale) può fare un Attacco di Opportunità, che per il §5.3 «non consuma Azioni»? **Risolta** dalla
  risposta di Marcello del 07/10 (decisione 134): no.
- **A.133 — Portata delle creature grandi** (07/10/2026). Una creatura Grande (2 × 2 Q) o Enorme (3 × 3 Q) ha la portata
  del suo profilo (i profili del Manuale dei Mostri dicono «portata 1 Q») attorno a tutto l'ingombro, o una portata
  maggiore per la Taglia (Marcello aveva proposto 2 Q per i 2 × 2 e 3 Q per i 3 × 3)? Provvisorio: quella del profilo.
- **A.134 — Diagonale accanto allo spigolo di un muro** (07/10/2026). La A.124 fissa la diagonale a 1 Q e dice che
  non permette di attraversare muri o passaggi ostruiti, ma non dice se una diagonale può passare rasente allo spigolo
  di un muro (i due quadretti ai lati: uno libero, uno murato). **Risolta** dalla risposta di Marcello del 07/10
  (decisione 135): sì.

## 7 ottobre 2026 — risposte del 06/10 (E&L «Risposte approvate — regole tecniche e Stati», sezione 7 di «per-davide.md»)

Fonte: E&L del 06/10/2026, 17:23 UTC, blocco «Risposte approvate — regole tecniche e Stati» (testo in
`docs/risposte-master-2026-09-26.md`), riportato tale e quale nella sezione 7 del Doc «per-davide.md» del 07/10
(«Allineamento delle risposte approvate — regole tecniche e Stati»). Controllo del 07/10, rapporto in
`docs/diff-manuali-2026-10-07.md`: applicato nei dati solo ciò che non chiede codice; il resto è nei lotti del rapporto.

119. **COS e SAG temporanee: PV e PM** (A.120). Bonus e malus temporanei di COS non cambiano i PV massimi, quelli di SAG
    non cambiano i PM massimi; non cambiano neppure i valori attuali, né all'inizio né alla fine dell'effetto. La
    Caratteristica modificata vale per le Prove e i bonus pertinenti (COS sulla Tempra, SAG su Potere). Un effetto cambia
    PV o PM solo se lo dice. È l'ipotesi già in uso: `regole.json` → `caratteristiche_temporanee.massimi_pv_pm: false`,
    con la `decisione` al posto del `TODO(Davide)`. **Applicata.**
120. **Indossare e togliere le protezioni** (A.110). «Combattimento con armatura» è la vista delle protezioni nella tab
    Combattimento, non una manovra. Scudo accessibile: 1 AzP per prepararlo e impugnarlo, 1 AzP per riporlo, nella mano
    della scheda. Elmetto: 1 AzP per indossarlo, 1 per toglierlo, a mani libere (già così). Armature: Leggera 1 minuto /
    1 minuto, Media 5 / 1, Pesante 10 / 5 (indossare / togliere, da soli, a mani libere, senza Prova; benefici solo a
    protezione interamente indossata; le procedure delle servoassistite prevalgono). Soprabiti, mantelli e Tabardo
    consacrato 1 AzP / 1 AzP, a mani libere, fissati; con un'armatura compatibile non si aggiunge un montaggio. Sottogiacca
    IES 1 AzP / 1 AzP, togliendo prima l'armatura che la copre. Rinforzi strutturali sull'armatura tolta, con gli
    strumenti: leggero 1 minuto / 1 minuto, pesante 5 / 5; un rinforzo già montato non aggiunge tempo. → `regole.json` →
    `protezioni_rapide` (scudo `azioni: 1`; `tempi` per armature, rinforzi, soprabiti e sottogiacca; `decisione`).
    **Applicata** il 09/10 (lotto R3): `protezioni_rapide.tempi` con scudo, elmetto, armature per categoria, soprabiti,
    Sottogiacca IES, rinforzi strutturali e `procedura_scheda` (esoscheletri e servoassistite); `src/equipaggiamento.js` →
    `tempiProtezione`, `cambioProtezione`; tab Combattimento: vista rapida con i tempi e «Indossa»/«Togli» (nel Round, PG in
    uno scontro aperto, solo le protezioni in AzP, con l'avviso dell'AzP; armature e rinforzi no; Sottogiacca sotto
    l'armatura no; soprabiti con l'armatura addosso «Montata su:»). Benefici solo a protezione indossata (già così).
    **In parte:** la vista rapida mostra scudo ed elmetto; per armatura e rinforzi deve leggere `tempi` (lotto R3 del
    rapporto).
121. **Correzioni retroattive dell'avanzamento** (A.107). Si può correggere un evento vecchio: l'app ricalcola in ordine
    tutti gli eventi successivi; un punto libero successivo che nella cronologia corretta non aumenta più il VA si
    riassegna nello stesso avanzamento, con i limiti di allora; le altre assegnazioni restano; la salita di livello è
    bloccata finché ricostruzione e riassegnazioni non sono finite. Un punto legittimo non si restituisce perché un aumento
    automatico successivo supera il limite. Sostituisce il divieto provvisorio. **Applicata** il 09/10 (lotto R1): «Correggi»
    accanto a ogni livello nella Progressione (tab Identità) riapre la procedura di «Sali di livello» con le scelte di
    allora; `src/avanzamento.js` → `validaCorrezione` (regole di quel livello, 7 punti, livelli dopo che non devono
    diventare irregolari), `conseguenzeCorrezione` (punti da riassegnare e punti che tornano validi, per evento),
    `applicaCorrezione`, `personaggioPrimaDi`. Il ricalcolo in ordine e la riassegnazione nello stesso evento con i limiti
    di allora c'erano già (`ricalcola`, punti inattivi valutati all'assegnazione, «Assegna»); idem il blocco della salita
    e il punto legittimo che resta dopo un aumento automatico (test in `tests/avanzamento-a107-a108.test.js`).
122. **Punti Abilità liberi in eccesso** (A.108). Confermati 7 punti a ogni Grado, compreso il primo. I punti residui dei
    10 per Grado vanno eliminati e **bloccano** la salita di livello finché la scheda non è riconciliata; se l'eccesso è
    stato speso il giocatore sceglie quali assegnazioni togliere (l'app non sceglie da sola); i punti eccedenti si
    eliminano, non si riassegnano; poi la cronologia si ricalcola come A.107. Punti non assegnati in eccesso: si eliminano
    senza toccare le Abilità. **Applicata** il 09/10 (lotto R1): l'eccesso blocca la salita (`validaLivello` →
    `motivoEccesso`, «Sali di livello» disattivato con il motivo); «Togli» con l'evento scelto dal giocatore («Togli da
    qui» per evento, `statoRimozione(…, livello)`) e le Abilità scelte da lui, nessuna scelta automatica; i punti tolti non
    si riassegnano; in «Togli» l'indicazione dei punti che già non aumentano il VA. I punti non assegnati della vecchia
    regola non sono nei file: nulla da togliere. PG reali (`personaggi/`, `PersonaggiBackup/`, ultima versione di ognuno):
    nessuno da riconciliare, tutti a 7 + 7. **A.57** (ricostruzione dei punti) è ora coperta: ricostruzione evento per
    evento con i limiti del momento, punti legali non rimborsati, salita bloccata finché manca qualcosa.
123. **Recuperi di Umanità pregressi** (A.111). I recuperi pregressi concessi e confermati dal Direttore restano nel
    calcolo come «Recupero straordinario di Umanità — concessione del Direttore», distinti dalla Riabilitazione; dopo la
    conferma l'avviso diventa una nota nello storico; nessuna rimozione inventata, nessun doppio conteggio. Quelli di
    provenienza incerta restano «da verificare», nel calcolo, con UMN provvisoria; il Direttore li conferma o li annulla
    lasciando traccia. L'assenza di un impianto dall'inventario non prova una rimozione. Resta aperto il caso di Pablo
    Zaion (Interfaccia neurale). **Da implementare** (lotto R2); `TODO(Davide)` A.111 riscritto per il solo caso aperto.
124. **Chip del Processore e strumenti** (A.114). Il bonus del chip si somma al modificatore degli strumenti (non è un
    secondo strumento); resta un solo modificatore complessivo degli strumenti (§1.4.1); benefici tecnologici equivalenti
    al chip non si sommano (Equipaggiamento §7.1). Esempio: Medicina 10, chip +2, Kit trauma Professionale +2 → VA 14.
    Superata l'ipotesi «vale il maggiore» (`src/condizioni.js`, usi specifici). **Applicata** il 09/10 (lotto R2, parte A.114):
    `regole.json` → `impianti.chip.strumenti` «si_somma» ed `equivalenti` (impianti, elmetti, esoscheletri: Equipaggiamento
    §7.1, «Cumulo»); `src/condizioni.js` → `effettiOggettiAbilita`: il chip si somma al migliore degli strumenti e fa il
    maggiore con i benefici tecnologici equivalenti, anche con un bonus generale già nel VA. Restano i limiti del Processore.
125. **Luce e attività pratiche visive** (A.116). La penalità di luce dipende dall'impiego concreto, non dall'Abilità:
    esempi Pilotare a vista, Tecnologia su componenti, Medicina per esami visivi, Scienza su campioni, Sopravvivenza su
    tracce, Atletica su appigli; non conoscenze, ascolto, Potere, Prove Salvezza. −2 / −4 / Accecato (−8, impossibili le
    attività solo visive). L'app deve poter segnare il singolo uso come «richiede la vista», con correzione del Direttore,
    una sola volta. **Applicata** il 09/10 (lotto R4): `regole.json` → `illuminazione.richiede_vista` (predefinite le Abilità
    degli esempi, escluse Potere e Percezione, −8 nel buio) al posto del `TODO(Davide)`; `src/condizioni.js` → `abilitaVista`
    e la penalità una volta sola (niente doppioni con attacchi e Difese o con Accecato); sessione `vistaAbilita` con le
    correzioni del Direttore; caselle «Richiede la vista» nella tab Abilità sotto la luce (dalla mappa o scelta a mano).
126. **Stati: sintesi operative approvate** (E&L del 06/10, «Stato 1/11»–«11/11»). Undici sintesi da usare nell'app al
    posto dei promemoria; nuovi rispetto ai nostri: A Terra striscia 3 Q con un'AzM, buttarsi o rialzarsi AzM o AzP;
    Accecato con PS Riflessi dimezza la durata e dura quanto il buio; Avvelenato con PS Tempra che dimezza il danno
    periodico (o la durata); Immobilizzato da presa (1 AzP e Prova contrapposta; chi tiene può infliggere il danno
    senz'armi con 1 AzP); Incendiato spento con 1 AzP e Riflessi o senza Prova con un mezzo adeguato; Sanguinamento con
    la procedura di Medicina in 10 Round e gli esiti per kit; Stordito con PS Volontà e Prova di Potere subito per
    Concentrazione e Focalizzazione; Svenuto a 0 PM fino a 1 PM; Terrorizzato terminato da Oratoria di un alleato
    adiacente. Nessun valore numerico già nei dati cambia. **Applicata** il 09/10 (lotto R5): `regole.json` → `stati.elenco[].sintesi`
    (testo approvato, per paragrafi, nel tooltip della SD) e promemoria rifatti sulle sintesi; allineati A Terra (striscia
    3 Q: `movimento.passo_q` 3; a distanza −2 a chi lo attacca: `attacco_distanza.a_terra`, casella «Bersaglio A Terra»),
    Svenuto (cade A Terra: `implica`), Accecato (niente penalità di luce in più, il −8 anche alle Abilità con «Richiede la
    vista»), durate scritte come nelle sintesi. Gli Stati dei nemici entrano nel VA dei loro attacchi e nelle loro Difese
    (`src/nemico-attacco.js` → `conStatiNemico`, `difeseNemico`); il bersaglio A Terra si propone da solo. Cumulo A Terra e
    Copertura a distanza: domanda A.153.
127. **Ammalato** (A.119). Sei intensità selezionabili con penalità −1, −2, −4, −6, −8, −10 a tutte le Prove di Abilità,
    compresi attacchi e Difese, non alle Prove Salvezza; si mostra «Ammalato 3 — penalità −4»; cambiare intensità
    sostituisce la penalità; niente durata generica 1+1d3; contagio, incubazione, durata e cure nel futuro Manuale del
    Direttore. **Applicata** il 09/10 (lotto R5): `regole.json` → `stati` (Ammalato con `intensita`, via il `TODO(Davide)`),
    `src/condizioni.js` → `intensitaStato`, sessione `intensitaStati`, menu dell'intensità nella SD e nella plancia
    (`src/scontro.js` → `cambiaIntensitaNemico`), penalità anche negli attacchi e nelle Difese dei nemici.
128. **Priorità delle funzioni della mappa** (A.122). Indispensabili: immagine e griglia in Q; pedine con dimensioni e
    rotazione; Iniziativa e turno; misura di distanze e movimento; muri e porte; nebbia ed esplorazione; luci e linea di
    vista; template delle aree. Aggiuntive: mappe video (sfondi animati, senza effetti di regola) e costruttore di
    stanze. Veicoli sulla mappa rimandati. Resta da precisare «Aiuto-master». → `docs/battlemap/piano.md` (branch
    `battlemap`).
129. **Azioni, movimento e diagonali sulla mappa** (A.124). Livelli 1–11: 1 AzM e 1 AzP per Round; 12–20: 1 AzM e 2 AzP,
    nella stessa Iniziativa (niente turni a INI −3/−6). Passo 6, Corsa 12, Scatto 18 Q con i modificatori; il Direttore
    può correggere a mano. Ogni diagonale costa 1 Q. Conferma `data/mappa.json` → movimento (costo_diagonale 1).
    **Applicata** il 07/10 (branch `battlemap`): via il `TODO(Davide)` delle diagonali, nota della decisione nel dato.
130. **Porte e illuminazione sulla mappa** (A.125). Aprire o chiudere una porta normale non bloccata: 1 AzP, senza Prova,
    adiacenti e con una mano libera; attraversarla costa il movimento normale; «chiusa» e «bloccata» sono distinte.
    Illuminazione con le categorie di A.106; la mappa distingue la portata della sorgente (in Q) dalla luce della zona; le
    lampade del catalogo hanno una sola portata; i vecchi «livelli» non si convertono. Restano aperti i veicoli e la
    corrispondenza delle vecchie etichette numeriche. **Porte applicate** il 07/10 (branch `battlemap`, fase 2, lotto 2:
    `src/mappa/porte.js`, `data/mappa.json` → porte); l'illuminazione è il prossimo lotto (linea di visuale).
131. **Quadretti occupati** (A.127). Alleati attraversabili al costo normale; nemici no, salvo capacità; non si termina
    né ci si ferma in un quadretto occupato; per una pedina grande serve libero tutto l'ingombro d'arrivo; attraversare
    un alleato non evita gli Attacchi di Opportunità. Conferma `data/mappa.json` → movimento.
    **Applicata** il 07/10 (branch `battlemap`): via il `TODO(Davide)` dell'occupazione, nota della decisione nel dato.
132. **Terreno difficile** (A.128). 2 Q per quadretto, anche in diagonale, anche in Corsa e Scatto; percorsi misti
    contati a tratti; nessuna penalità o Prova aggiunta. Conferma `data/mappa.json` → terreno_difficile_moltiplicatore 2.
    **Applicata** il 07/10 (branch `battlemap`): via il `TODO(Davide)` del terreno, nota della decisione nel dato.
133. **Movimento diviso, Corsa e Scatto** (A.129). Solo il Passo si divide prima, fra e dopo le AzP; Corsa e Scatto
    (1 AzM, nessuna AzP in più) sono un blocco unico da completare prima delle AzP, con la Prova di Atletica compresa
    (Scatto −2) e le penalità d'andatura −2 / −6 alle altre Azioni; nella stessa Iniziativa niente Incantesimi dopo Corsa
    o Scatto. **Cambia** la regola provvisoria della mappa (movimento diviso consentito con ogni andatura): lotto R6 del
    rapporto, nel branch della mappa. **Applicata** il 07/10 (branch `battlemap`): `data/mappa.json` → movimento.divisibili
    ["passo"]; il caso «Corsa dopo un Passo cominciato» è la A.136.

**Sospese** (E&L del 06/10, «Quesiti sospesi»; risposte dell'08/10 per A.109, A.111, A.112 e A.122: decisioni 151–154): A.109 (Davide chiede l'elenco con il nome dell'incantesimo e
dell'aspetto: nel pacchetto del 07/10), A.111 (solo Pablo Zaion), A.112, A.113, A.115, A.122 («Aiuto-master»), A.125
(vecchie etichette delle luci; i veicoli hanno la decisione 136), A.126.

**Nuova** (07/10/2026):

- (risposta dell'08/10: **decisione 139**) **A.135 — Ricarica dei fucili a pallini semiautomatici e automatici** (Armamenti 0.59, §7.7). La famiglia distingue i
  modelli a pompa (solo Colpo Singolo) dai semiautomatici (HD14M, SA SG2001, Airbrush) e dagli automatici (Mandible),
  ma non dice come si ricaricano: una cartuccia per operazione come i fucili a pompa, o un caricatore che si sostituisce?
  Provvisorio: come prima (HD14M una cartuccia per operazione, SA SG2001 a caricatore per la A.37, Mandible e Airbrush a
  caricatore); `TODO(Davide)` in `munizioni.json` → `ricarica.inserimento_singolo`.
- (risposta dell'08/10: **decisione 140**) **A.136 — Corsa o Scatto dopo un Passo già cominciato** (07/10/2026, lotto R6 della mappa). La A.129 dice che solo il
  Passo si divide e che Corsa e Scatto sono un blocco unico da completare prima delle AzP, tutti al costo dell'unica AzM.
  Un personaggio che ha già percorso una parte del Passo (per esempio 2 Q, prima di ogni AzP) può trasformare l'AzM in
  Corsa o Scatto, con i Q già fatti contati nel blocco (2 + 10 = 12)? Provvisorio: no, Corsa e Scatto partono solo da
  fermi; il master annulla il movimento e lo rifà come Corsa, o usa «Libero» (`data/mappa.json` →
  movimento.blocco_dopo_passo false, con il `TODO(Davide)`).
- (risposta dell'08/10: **decisione 141**) **A.137 — Raggio di un'Area sulla griglia** (07/10/2026, template ad area della mappa, fase 2). Magia, «Gittate e
  geometria»: il Raggio è la «distanza dal centro al limite» e «un Q rientra nell'Area se è incluso per almeno metà»;
  il Giocatore (§5.10, Scarto) e la A.124 contano la diagonale come 1 Q. Il raggio si misura a quadretti (raggio 2 Q =
  quadrato di 5 × 5 Q, granata con RS 1 Q = il Q e gli otto attorno) o è un cerchio vero, con i Q coperti per metà?
  Provvisorio: a quadretti, anche la lunghezza di coni e linee in diagonale (`data/mappa.json` →
  template.metrica_raggio «quadretti»; «euclidea» per il cerchio vero).
- (risposta dell'08/10: **decisione 142**) **A.138 — Forma del Cono** (07/10/2026, template ad area). Il Cono è «lunghezza × larghezza finale, con apertura
  progressiva» e «parte dal bordo dello spazio del Taumaturgo» (Cono Elementale, da 3 × 2 a 18 × 9 Q), ma non dice quanto
  è largo all'inizio né come si contano le larghezze finali pari (3 × 2, 12 × 6) quando il cono è dritto su una fila.
  Provvisorio: largo 1 Q al bordo del lanciatore, poi si allarga in modo uniforme; con la larghezza pari i Q di bordo
  coperti per meno di metà restano fuori (`data/mappa.json` → template.cono_larghezza_iniziale 1).
- (risposta dell'08/10: **decisione 143**) **A.139 — Porta «adiacente» in diagonale** (07/10/2026, porte della mappa, fase 2). La A.125 chiede di essere
  adiacenti alla porta per aprirla o chiuderla (1 AzP). Basta essere in diagonale rispetto al Q della porta? Provvisorio:
  sì, come la portata di 1 Q (`data/mappa.json` → porte, `TODO(Davide)`). La mano libera l'app non la controlla.
- (risposta dell'08/10: **decisione 144**) **A.140 — Copertura sulla griglia** (07/10/2026, linea di tiro della mappa, fase 2). Il §5.8 dà gli effetti della
  Copertura (Leggera −2, Media −4, Totale) ma non dice come si stabilisce dalla posizione sulla mappa. Provvisorio «dal
  centro» (punto di partenza deciso da Marcello il 07/10, decisione 137): dal centro del Q di chi tira cinque linee verso
  i quattro angoli e il centro del bersaglio; linee bloccate da muri o porte chiuse 0 = nessuna, 1–2 = Leggera,
  3–4 = Media, 5 = Totale (`data/mappa.json` → visuale.copertura_linee). Va bene la tabella?
- (risposta dell'08/10: **decisione 145**) **A.141 — Token fra chi tira e il bersaglio** (07/10/2026). Danno Copertura? Provvisorio: no, il §5.8 parla di
  ostacoli; vale il «bersaglio impegnato o protetto» del §5.10 (−4 VA e seconda Prova), che dal 07/10 la linea di tiro
  propone in «Attacca!» (`data/mappa.json` → visuale.token_in_mezzo «protetto»).
- (risposta dell'08/10: **decisione 145**) **A.144 — Creature in mezzo: Copertura o «bersaglio protetto»?** (07/10/2026, richiesta di Marcello di contare i token
  come ostacoli). Il Giocatore §5.10 dà per chi spara «contro un nemico impegnato in Ravvicinato, protetto da un alleato o
  che usa un ostaggio» −4 VA e una seconda Prova a −4 (con successo manca tutti, altrimenti colpisce il bersaglio
  secondario); il §5.8 dà la Copertura degli ostacoli. Una creatura fra chi tira e il bersaglio (anche un alleato di chi
  tira o un neutrale, anche una creatura grande che lo nasconde del tutto) dà anche Copertura, con la tabella delle linee,
  o vale solo il §5.10? Provvisorio: solo §5.10, come dice il manuale; l'app ha anche il valore «copertura» (i token come
  ostacoli, proposta di Marcello), da scegliere in `data/mappa.json` → visuale.token_in_mezzo. Non contano i token a 0 PV o
  A Terra; per i giocatori nemmeno i nascosti.
- (risposta dell'08/10: **decisione 146**) **A.142 — Fin dove vedono i PG** (07/10/2026, nebbia automatica). Con luce sufficiente, entro quanti Q la nebbia si
  apre da sola? Provvisorio: 30 Q (45 m), contati a quadretti; con le luci (lotto 4, decisione 138) Penombra 6 Q, Luce
  scarsa 3 Q, Buio solo il Q accanto.
- (risposta dell'08/10: **decisione 147**) **A.143 — Visione notturna e nebbia automatica** (07/10/2026, luci della mappa, fase 2, lotto 4). La Visione notturna
  (80 Q), la visione termica (40 Q) e la Vista Felina (20 Q) eliminano le penalità di Penombra e Luce molto scarsa entro
  la portata (A.106; `regole.json` → illuminazione.visione). Sulla mappa devono anche allargare la nebbia automatica
  per il PG che le ha (per esempio Penombra e Luce scarsa come Luce entro la portata)? Provvisorio: no, la nebbia usa
  solo la luce della zona (`data/mappa.json` → luci, `TODO(Davide)`).

## 7 ottobre 2026 — risposte di Marcello (decisioni del gruppo)

Fonte: prompt di Marcello del 07/10/2026 sera, decisioni del gruppo di gioco sulle domande della mappa. Sono «risposta di
Marcello»: Davide può rivederle (nel pacchetto per il Doc vanno fra le Risolte con questa dicitura).

134. **Stordito e Attacchi di Opportunità** (A.132; risposta di Marcello, 07/10). Un token Stordito non fa Attacchi di
    Opportunità, come chi è Svenuto o a 0 PV: la sua ZoC non genera l'avviso. Sulla mappa il master la vede tratteggiata,
    senza riempimento («inattiva», per capire perché non c'è l'avviso); i giocatori non la vedono; a 0 PV non si mostra.
    **Applicata** il 07/10 (branch `battlemap`): `data/mappa.json` → zoc.stati_che_impediscono [stordito, svenuto] e
    zoc.inattiva, `src/mappa/zoc.js` → avversariZocInattivi; via il `TODO(Davide)`.
135. **Diagonale rasente allo spigolo di un muro** (A.134; risposta di Marcello, 07/10). In diagonale basta che sia libero
    il quadretto d'arrivo e che la diagonale non attraversi un muro: uno dei due quadretti ai lati può essere murato. Se
    lo sono entrambi (passaggio chiuso a spigolo) la diagonale resta vietata. Le porte chiuse o bloccate contano come
    muri. **Applicata** il 07/10 (branch `battlemap`): `data/mappa.json` → movimento.diagonale_spigolo «un_lato» (al
    posto di taglio_angoli_muri), area di movimento e percorso in `src/mappa/area.js`; via il `TODO(Davide)`.
136. **Veicoli sulla mappa: quando si muovono** (A.125, parte dei veicoli; risposta di Marcello, 07/10). Un veicolo si
    muove all'Iniziativa del suo conducente, come già nella plancia (A.105). Solo registrazione: i veicoli sulla mappa
    sono il lotto successivo (decisione 128: rimandati), e lì si applicherà questa regola. Della A.125 resta aperta solo
    la corrispondenza delle vecchie etichette numeriche delle luci.
137. **Linea di visuale: punto di partenza** (A.140, in parte; decisione di Marcello, 07/10). Le linee di controllo
    partono dal centro del Q di chi tira, non da un suo vertice, verso i quattro angoli e il centro del bersaglio. Tabella
    ricalibrata sulle cinque linee: 0 nessuna, 1–2 Leggera, 3–4 Media, 5 Totale. Token grandi: dal centro del Q
    dell'ingombro più favorevole a chi tira; bersaglio grande ai suoi angoli e al centro. La nebbia automatica partiva già
    dal centro del Q del PG. Resta da confermare con Davide la tabella (A.140). **Applicata** il 07/10 (branch
    `battlemap`): `src/mappa/visuale.js` → copertura, `data/mappa.json` → visuale.copertura_linee (sei livelli).
138. **Luci della mappa, versione semplice** (A.106, A.116, A.125; decisione di Marcello, 07/10). Nella vecchia app le
    luci erano complesse e facevano perdere tempo: qui si preparano in pochi secondi e non si ritoccano in gioco. Niente
    ombre dinamiche, intensità o livelli numerici: le quattro categorie di A.106 (Luce, Penombra −2, Luce scarsa −4, Buio
    come Accecato). Luce della scena (una per scena), zone a pennello facoltative, luci portate dai token con il raggio in
    Q (raggi del catalogo: bastoncino 2, lanterna e lampada frontale 6, torcia 10; il fascio si semplifica in un cerchio);
    i muri non fermano la luce. Nebbia automatica: il raggio dipende dalla luce del Q visto (Luce 30 Q, Penombra 6, Luce
    scarsa 3, Buio 1). In «Attacca!» dalla linea di tiro si propone la luce della zona del bersaglio (modificabile). Le
    vecchie etichette numeriche delle luci dell'app di Davide non si usano: la parte aperta della A.125 è **superata**.
    **Applicata** il 07/10 (branch `battlemap`, fase 2, lotto 4): `src/mappa/luce.js`, `data/mappa.json` → luci;
    domanda nuova A.143 (visione notturna e nebbia).

## 9 ottobre 2026 — Aggiornamento cumulativo di Davide (E&L e «per-davide.md» dell'08/10 sera)

Fonte: E&L dell'08/10/2026, 21:10 UTC, blocco «Aggiornamento cumulativo — risposte tecniche approvate» (testo in
`docs/risposte-master-2026-09-26.md`), riportato tale e quale in coda alla sezione 7 del Doc «per-davide.md» (21:10).
«Approvato» non significa «già implementato»: lo stato di ogni decisione è in fondo alla voce. Lotti e stime in
`docs/diff-davide-2026-10-08.md`.

139. **Ricarica delle armi a caricamento diretto e carichini** (A.135). Ogni arma caricata direttamente, con tamburo o
    serbatoio interno (anche revolver e doppiette), inserisce fino a 2 cartucce in 1 AzP, fino a 4 con Ricarica
    Migliorata, senza superare la capacità. **Supera** il tamburo completo in 1 AzP (risposta 19 del 29/09) e le 3
    cartucce di Ricarica Migliorata. Carichini rapidi riutilizzabili: Ricarica per Tamburo, 6 colpi, 100 cr a vuoto;
    Ricarica per Serbatoio, 6 colpi, 150 cr a vuoto; trasferiscono fino a 6 colpi in 1 AzP (Ricarica Migliorata non lo
    aumenta), i colpi non trasferiti restano nel carichino; prepararli costa 1 minuto ogni 50 colpi o frazione. Cambio di
    caricatore o cella: 1 AzP. Ricarica Rapida: una sola ricarica gratuita per Round, alla propria Iniziativa (2, 4 con
    Ricarica Migliorata, fino a 6 col carichino, o un cambio di caricatore/cella). Modelli: HD14M a serbatoio interno; SA
    SG2001, Airbrush e Mandible a caricatore. Peso, Qualità, Integrità e Reperibilità dei carichini non sono definiti:
    domanda nuova A.151. **Applicata** il 09/10 (lotto «armi», `tools/lotti/lotto_ricarica_a135.mjs`): `munizioni.json` →
    `ricarica.inserimento_singolo` (2 / 4, revolver compresi; via il tamburo pieno e il `TODO(Davide)`), `ricarica.carichini`
    e `ricarica_rapida`; carichini nel catalogo (`accessori_armi.json`, peso, Qualità, PI e Reperibilità `null` con il
    `TODO(Davide)` A.151); `src/ricarica.js` (usaCarichino, riempiCarichino), sessione `carichini`, «Usa carichino» e
    «Prepara» nella tab Combattimento, una fila per carichino nella SS. Un carichino si usa con le armi della sua famiglia
    (tamburo: revolver; serbatoio: pompa e pallini a serbatoio interno): che sia del modello giusto lo verifica il master.
140. **Corsa o Scatto dopo un Passo già cominciato e Prova facoltativa di Atletica** (A.136). Prima di ogni AzP, a
    movimento in corso, il Passo si trasforma in Corsa o Scatto: i Q fatti si sottraggono al nuovo totale, una sola AzM,
    il resto in un blocco prima delle AzP. **Cambia** il provvisorio (no). Prova di Atletica facoltativa, dichiarata prima
    di tirare (0 Corsa, −2 Scatto su terra); i Q non cambiano con l'esito (12 e 18). Penalità personale / agli attacchi
    contro, fino alla propria Iniziativa successiva: senza Prova Corsa −2/−2, Scatto −6/−4; Magistrale 0/−6 e −2/−8;
    Successo 0/−4 e −4/−6; Fallimento −4/0 e −8/−2; Maldestro −6/0 e −10/0. Superati gli aumenti o riduzioni dei Q per
    esito e il +4/−4 alla Prova successiva. **Applicata** il 09/10 per la mappa: `data/mappa.json` → movimento.blocco_dopo_passo
    true, via il `TODO(Davide)`. **Applicata** il 09/10 in «Attacca!» (lotto «combattimento»): tabella in `regole.json` →
    `attacco_distanza.movimento.prova_atletica` (Atletica, 0 Corsa / −2 Scatto, quattro esiti con penalità propria e per
    colpirlo; validatore), motore `src/attacco.js` → `penalitaMovimento`, `esitoAtletica` (d20 dal vivo o dall'app; il
    successo automatico vale Successo). A distanza la Prova di chi attacca e quella del bersaglio in Corsa o Scatto; in
    mischia la penalità personale dopo Corsa o Scatto (fissa o dell'esito; non con la Carica, che ha le sue). PG e nemici
    (pannello comune). Dalla mappa: `src/mappa/annulla.js` → `movimentoDelRound` e `server.mjs` → `/api/movimento-round`
    (fascia del Round, Passo diventato Corsa o Scatto, Q): «Attacca!» imposta il movimento e propone la Prova. Nessun
    `TODO(Davide)` da togliere in «Attacca!» (c'era solo quello della mappa).
141. **Aree con raggio in quadretti** (A.137). Diagonale 1 Q: raggio 1 = 3 × 3 Q, 2 = 5 × 5, 3 = 7 × 7; non cambia i
    coni. Conferma il provvisorio (`data/mappa.json` → template.metrica_raggio «quadretti»). **Applicata** il 09/10: era già così; via il `TODO(Davide)` (`template._nota_metrica`). (via il
    `TODO(Davide)`).
142. **Cono** (A.138). Vertice al centro del Q di chi usa il template; si sceglie direzione, distanza e ampiezza finale;
    si allarga in modo lineare da zero all'ampiezza finale; un Q è colpito se coperto per almeno metà; il Q d'origine è
    escluso; niente file a larghezza prefissata. **Cambia** il provvisorio (largo 1 Q al bordo del lanciatore). Resta
    da raccordare l'origine delle creature grandi (con le taglie, A.126 e A.133). **Applicata** il 09/10: `data/mappa.json` → template.cono_vertice «centro», cono_larghezza_iniziale 0, via il `TODO(Davide)`; `src/mappa/template.js`. Resta da raccordare l'origine per le creature grandi (A.126, A.133).
143. **Porte** (A.139). Anche dalla diagonale, se la porta è raggiungibile dal proprio lato; 1 AzP e una mano libera;
    non attraverso una parete; attraversarla è movimento a parte; serrature prima. Conferma il provvisorio. **Applicata** il 09/10: era già così; via il `TODO(Davide)` (`porte._nota_adiacenza`).
144. **Copertura** (A.140). Cinque linee dal centro del Q di chi attacca al centro e ai quattro angoli del bersaglio: 0
    nessuna, 1–2 Leggera −2, 3–4 Media −4, 5 Totale; il solo contatto con un angolo non blocca; il Direttore corregge per
    altezza, postura e situazione. Conferma la decisione 137. **Rinviata** la tabella automatica per tipo e altezza
    dell'ostacolo (anche se blocca una sola linea, con la postura). **Applicata** il 09/10: era già così (decisione 137); via il `TODO(Davide)` (`visuale._nota_a140`), testo dell'avviso della linea di tiro. La tabella per tipo e altezza dell'ostacolo resta rinviata.
145. **Bersaglio ingaggiato e creature interposte** (A.141, A.144). Il bersaglio ingaggiato resta al §5.10 (−4 e seconda
    Prova). Una creatura che interferisce con la linea di tiro dà solo −2, cumulabile con le altre penalità, una volta
    sola qualunque sia il numero, senza seconda Prova; la creatura già contata nell'ingaggio non aggiunge il −2, un'altra
    sì. Ostaggi invariati. **Cambia** il provvisorio della mappa («bersaglio protetto», −4 e seconda Prova, per ogni
    token in mezzo) e la proposta di Marcello del 07/10 (i token come ostacoli della Copertura). **Applicata** il 09/10: `data/mappa.json` → visuale.token_in_mezzo «interposta», via il `TODO(Davide)`; `regole.json` → attacco_distanza.interposta (−2); «Creatura interposta» in «Attacca!» (proposta dalla linea di tiro della mappa e del tablet); «impegnato» resta a mano.
146. **Illuminazione e visibilità ordinaria** (A.142). Piena luce: nessun limite fisso in Q; Penombra 10 Q; Luce scarsa
    5 Q; Buio completo nessun Q (resta visibile la propria pedina, nessun Q adiacente). Conta la luce della zona
    osservata. **Cambia** il provvisorio (30 / 6 / 3 / 1, decisione 138). **Applicata** il 09/10: `data/mappa.json` → luci.raggio_scoperta_q { sufficiente: null, penombra 10, scarsa 5, buio 0 } e visuale.raggio_q null (nessun limite), via il `TODO(Davide)`; `src/mappa/luce.js`, `src/mappa/visuale.js`, validatore.
147. **Sensi speciali** (A.143). Visione notturna 80 Q (penombra e luce scarsa, non al buio); visione termica 40 Q (anche
    al buio naturale, solo contrasto termico); Vista Felina 20 Q nel buio naturale (forme, non colori). Quando attivi
    rivelano la mappa entro la portata; pareti e porte chiuse li bloccano; non accorciano la vista in piena luce.
    **Cambia** il provvisorio (la nebbia usa solo la luce). **Applicata** il 09/10: `data/mappa.json` → luci.sensi (portata e luci di ogni senso), via il `TODO(Davide)`; il master li accende sul token del PG («Sensi speciali…» nel menu del token, campo `sensi`); `src/mappa/visuale.js` allarga la nebbia automatica per quel token.
148. **Volo e Copertura** (A.148). La Copertura dipende dalla traiettoria reale (quote e altezza degli ostacoli);
    Leggera, Media e Totale valgono anche in volo quando proteggono davvero; una creatura interposta dà −2 solo se
    interferisce davvero; il volo da solo non dà un −2 universale. Finché non ci sono le altezze il Direttore conferma o
    corregge; «in volo» non deve spegnere tutte le Coperture. **Cambia** l'indicazione di Marcello dell'08/10 (in volo
    niente Leggera e Media, niente token in mezzo). **Applicata** il 09/10: `data/mappa.json` → volo.linea_di_tiro (ignora_token false, coperture_annullate vuoto), via il `TODO(Davide)`; la linea di tiro dice «in volo: il master corregge per le quote».
149. **Distanza verticale** (A.149). Distanza = maggiore fra orizzontale e differenza di quota, diagonale 1 Q; salire da
    dentro a fuori portata può provocare un Attacco di Opportunità, chi era già fuori no. Conferma il provvisorio
    (`data/mappa.json` → volo.zoc_quota). **Applicata** il 09/10: era già così; nota della decisione in `volo._nota_zoc` (il `TODO(Davide)` comune ad A.148 e A.149 si toglie con la A.148).
150. **Visibilità dei bersagli in volo** (A.150). Stesse regole dei bersagli a terra (luce, sensi, occlusione,
    occultamento); il volo non rivela; il Direttore può rivelare a mano. **Cambia** l'indicazione di Marcello (in volo
    visibile oltre la nebbia). **Applicata** il 09/10: `data/mappa.json` → volo.visibile_oltre_nebbia false, nota della decisione; `src/mappa/vista.js` (filtro della vista giocatori sul server) invariato nel codice, cambia il dato.
151. **Aiuto-master** (A.122). Ruolo facoltativo, assegnato e revocato dal Direttore, senza pagina separata: muove il PG
    del turno attivo entro i limiti ordinari di movimento e ostacoli; vede la vista giocatori, senza segreti; non
    modifica schede, risorse, Iniziativa o scena; gli spostamenti eccezionali restano al Direttore. **Applicata** il 09/10
    (lotto 7): «Rendi Aiuto-master» / «Revoca» nella lista «Tablet collegati» del Direttore, uno alla volta, per lo scontro
    aperto (si perde alla sua chiusura o al riavvio del server); il tablet vede «Sei Aiuto-master» e «Muovi <PG di turno>»;
    il server muove solo il PG del turno attivo con gli stessi controlli del tablet del giocatore e rifiuta ogni altra
    scrittura del ruolo (403 con il motivo); la vista è quella dei giocatori; ogni movimento lascia nel registro «mosso da
    Aiuto-master (tablet di …)» (`src/mappa/aiuto-master.js`, `server.mjs`, `tests/mappa-aiuto-master.test.js`).
152. **Pablo Zaion** (A.111). Pablo non ha mai avuto Interfacce neurali: la perdita di 2 UMN del file viene dalle prove
    dell'app e va eliminata, ricalcolando l'Umanità e conservando una nota; niente rimozioni o recuperi fittizi. Resta la
    regola dei recuperi pregressi (decisione 123). **Da fare sulla copia del file di Pablo** (cartelle reali e PG reali
    intoccabili: a cura di Marcello o di Davide); il `TODO(Davide)` di `regole.json` perde il caso di Pablo.
153. **Riserve di Lucas e Dimitri** (A.112). Confermati i valori dei file: Guanti 10, Pietra della Vigilanza 10, due
    Batterie Matrice da 10, quattro Schegge da 5; artefatti carichi, nessuna correzione. **Nessuna azione.**
154. **Anticipazione: regola comune e 32 aspetti** (A.109). Un solo aspetto per lancio, di un solo gradino; si parte da
    una versione accessibile; PM base raddoppiati; Prova di Potere obbligatoria, di una categoria più difficile (salvo i
    Talenti); il resto invariato; mai due aspetti insieme. Poi i 32 punti con i gradini (elementi +1 fino a 3; Mod. PS di
    Armatura Elementale e Devastazione fino a −6; Catene di Forza 0 → −2 → −4 → −6 su tutte e tre le PS; e gli altri:
    testo completo nell'E&L). **Applicata** il 09/10 (lotto «magia»): regola comune in `regole.json` → `lancio.anticipazione.decisione`
    (il motore di «Lancia!» la seguiva già: test in `tests/lancio.test.js`); i 32 gradini in `tools/anticipazione_approvate.json`
    con `approvata: "A.109"` e una `nota` con le condizioni della risposta, applicati da `tools/scale_anticipazione.mjs --scrivi`
    (319 aspetti su 319 con la scala, nessuno «da definire al tavolo»); la nota compare accanto al gradino nel riquadro
    dell'Anticipazione. I 32 `TODO(Davide)` A.109 sono tolti.
155. **Conferme e rinvii.** Davide dà per già approvate A.20 (il Chroma bianco resta riservato a chi ha accesso alla
    magia; non basta essere coscienti) e A.35 (l'eccedenza del valore degli armamenti ceduti viene restituita in crediti).
    **A.35 cambia** l'ipotesi dell'app (eccedenza persa, `TODO(Davide)` in `src/dotazioni.js`). **A.35 applicata** il 09/10
    (lotto «equipaggiamento»): `dotazioni.json` → `scambio.eccedenza` «restituita» con la decisione; `contiDotazione` mette
    l'eccedenza nel saldo («restituito»), la procedura di acquisto mostra «Eccedenza restituita: +N cr», anche rifacendo gli
    acquisti con «Modifica creazione»; via il `TODO(Davide)`. Nessun PG reale aveva un'eccedenza. **A.20** verificata il 09/10 (lotto «magia»): l'app non permetteva il prelievo a chi non ha accesso alla
    magia (nessuna azione di prelievo; la nota del Bianco 2:1 solo al Taumaturgo); la regola sta ora in `regole.json` →
    `chroma.conversione.prelievo` (accesso alla magia: Addestramento, Gradi taumaturgici o Talenti) e la SD la mostra a chi
    ha l'accesso senza essere Taumaturgo. **Rinviate:** A.113, A.115, parte dei veicoli di A.125,
    A.126, A.133, A.145–A.147, la tabella per tipo e altezza degli ostacoli di A.140; malattie e cure al Manuale del
    Direttore. I loro `TODO(Davide)` restano.

**Nuove** (09/10/2026, lotto Magia §27, parte 2: «Crea consumabile»):

- **A.156 — PM consumati dall'infusione fallita di un Consumabile** (Magia §27.2, §24.5). Con un Fallimento o un
  Maldestro dell'infusione il §24.5 consuma «PM e reagenti»; per un Consumabile i PM sono quelli di lavoro (3 × Grado) più
  quelli da sigillare. Si perdono tutti, o solo quelli di lavoro? Provvisorio: tutti (`artefatti.json` →
  `consumabili.creazione.infusione`, `TODO(Davide)`).
- **A.157 — Schede «Rituale: non consentito» nei Consumabili** (Magia §27; schede 13.1, 13.7, 17.4, 18.4, 18.9, 21.8 e
  23.5). L’intestazione di sette schede dice «Rituale: non consentito». Vale anche per l'infusione in un Consumabile (e in
  un Artefatto)? Provvisorio: l'infusione è permessa, con un avviso nel modulo (`artefatti.json` →
  `consumabili.creazione`, `TODO(Davide)`).

**Nuova** (09/10/2026, lotto Magia §27, parte 1):

- **A.155 — Dati fisici delle pergamene** (Magia §27.3). Il campionario dà Grado, PM, attivazione, costi e REP, ma non peso,
  Qualità, PS Integrità e PI delle pergamene. Quanto pesa una pergamena, e ha PI come gli altri oggetti? Provvisorio: peso
  vuoto (non pesa sul carico), nessun PI (`artefatti.json` → `pergamena-di-*`, `TODO(Davide)`). Il §27 è applicato nei
  dati e nella scheda il 09/10 (lotto 5 di `docs/diff-davide-2026-10-08.md`, parte 1).

**Nuova** (09/10/2026, lotto Equipaggiamento 0.6):

- **A.154 — Peso della cartuccia del decontaminante** (Equipaggiamento 0.6, §3.5.1). Nella tabella il peso della «Cartuccia
  di ricambio» (5 dosi, 500 cr, NC) è «—»: è trascurabile (0 kg) o manca il dato? Provvisorio: peso vuoto, non pesa sul carico
  (`esplorazione.json` → `cartuccia-di-decontaminante`, `TODO(Davide)`).

**Nuova** (09/10/2026, lotto Stati):

- **A.153 — A Terra e Copertura a distanza** (sintesi A Terra del 05/10). Chi attacca a distanza un personaggio A Terra
  subisce −2 VA. Se il bersaglio è anche in Copertura (−2 Leggera, −4 Media), le due penalità si sommano? La sintesi non lo
  dice. Provvisorio: si sommano, come due modificatori distinti (`regole.json` → `attacco_distanza.a_terra`, `TODO(Davide)`).

**Nuova** (09/10/2026):

- **A.151 — Dati dei carichini** (A.135). La risposta definisce Ricarica per Tamburo (6 colpi, 100 cr a vuoto) e
  Ricarica per Serbatoio (6 colpi, 150 cr a vuoto), ma dice che «Peso, Qualità, Integrità e Reperibilità dei nuovi
  accessori non sono stati definiti». Quali sono? Provvisorio per il lotto «armi»: nel catalogo con quei valori a `null` e il
  `TODO(Davide)`; carico e PI non li contano.

## 13 ottobre 2026 — risposte A.151–A.157 e Guanti a 0 mani

Fonte: sezione 7 del Doc «per-davide.md» (versione del 13/10/2026 06:29 UTC, scaricata in `docs/per-davide.md`),
blocchi «Ripristino delle risposte A.151–A.152 già approvate il 9 ottobre 2026» e «Risposte approvate ai quesiti
dell'app A.153–A.157 — 10 ottobre 2026»; manuali del 12/10 per i Guanti (`docs/diff-manuali-2026-10-12.md`).
Tutte applicate il 13/10 e verificate con i test; i `TODO(Davide)` corrispondenti sono tolti.

151. **Carichini: peso, Qualità, Integrità e Reperibilità** (A.151, approvata il 09/10/2026). Ricarica per Tamburo:
    peso a vuoto 0,1 kg. Ricarica per Serbatoio: 0,2 kg. Entrambi Qualità Comune, PS Integrità 10, PI massimi 2,
    Reperibilità Comune (CO); capacità, costi, preparazione e funzionamento restano quelli della A.135. Il peso delle
    munizioni contenute si aggiunge al peso a vuoto e ogni cartuccia si conta una sola volta nell'inventario; a 0 PI
    il carichino è inutilizzabile finché non viene riparato. **Applicata:** `data/equipaggiamento/accessori_armi.json`
    (peso, qualita, ps_int, pi, reperibilita) e nota in `munizioni.json` → `ricarica.carichini`; nell'app le cartucce
    restano contate nella loro voce e a 0 PI «Usa carichino» e «Prepara» avvisano con «Procedi comunque» (N2).
152. **Colt Hammershot: munizioni e scheda** (A.152, approvata il 09/10/2026). Usa proiettili da pistola (§7.8,
    §7.20.9): «revolver pesante» non cambia la famiglia delle munizioni e l'associazione del catalogo dell'app era
    già corretta. Nella scheda la vecchia indicazione del tamburo completo in 1 AzP è sostituita dalla A.135.
    **Applicata:** nota e testo in `armi_distanza_corporative.json`, con il test del catalogo. **Resta da fare a
    Marcello:** nel file di Michele Giorgetti sostituire i 6 «proiettili pesanti» della Colt con 6 «proiettili da
    pistola» (passi nel riepilogo della sessione del 13/10).
153. **A Terra e Copertura a distanza** (A.153, approvata il 10/10/2026). Il −2 per attaccare a distanza un bersaglio
    A Terra si somma alla penalità della Copertura, perché postura e ostacolo sono modificatori distinti: A Terra
    senza Copertura −2, con Copertura Leggera −4, con Copertura Media −6. La Copertura dev'essere effettivamente
    presente rispetto alla linea di tiro; se l'ostacolo nasconde del tutto il bersaglio valgono le regole che
    impediscono il tiro diretto. **Conferma il comportamento dell'app:** decisione registrata in `regole.json` →
    `attacco_distanza.a_terra` (`con_copertura: "somma"`), con i tre numeri in `tests/a153-a-terra.test.js`.
154. **Peso della cartuccia del decontaminante** (A.154, approvata il 10/10/2026). La cartuccia di ricambio da 5 dosi
    pesa 0,5 kg da piena; nel §3.5.1 il trattino va sostituito con 0,5 kg. Per semplicità il peso resta 0,5 kg finché
    la cartuccia è nell'inventario, senza ricalcolarlo a ogni dose usata. **Applicata:** `esplorazione.json`, con il
    peso nel carico.
155. **Dati fisici delle pergamene** (A.155, approvata il 10/10/2026). Peso 0,1 kg, Qualità Comune, PS Integrità 10,
    PI massimi 1, uguali per tutti i Gradi; peso e Integrità per ciascun esemplare. A 0 PI la pergamena è
    inutilizzabile e non può essere attivata, e la sua distruzione non libera l'incantesimo. **Applicata:** le sei
    pergamene del campionario in `artefatti.json` e il supporto «Pergamena standard», così anche le pergamene fatte
    con «Crea consumabile» nascono con peso e PI; a 0 PI «Usa» avvisa con «Procedi comunque» (N2).
156. **PM persi quando fallisce l'infusione** (A.156, approvata il 10/10/2026). Con un Fallimento o un Fallimento
    Maldestro si perdono tutti i PM impegnati: i PM di lavoro (3 × Grado) più i PM da sigillare (costo della
    versione); anche i reagenti si consumano e il Consumabile non viene creato. Esempio: Grado II con 4 PM da
    sigillare, 6 + 4 = 10 PM, tutti persi. **Conferma il comportamento dell'app:** nota in `artefatti.json` →
    `consumabili.creazione.infusione`, esempio in `tests/a156-a157.test.js`.
157. **«Rituale: non consentito» e infusione** (A.157, approvata il 10/10/2026). L'indicazione vieta soltanto il
    lancio dell'incantesimo come Rituale: l'infusione in un Consumabile o in un Artefatto è permessa, con requisiti e
    limiti della creazione, e la procedura rituale di fabbricazione non rende disponibile una versione rituale.
    Restano validi i divieti specifici della scheda. Vale anche per le sette schede del quesito (§§13.1, 13.7, 17.4,
    18.4, 18.9, 21.8, 23.5). **Applicata:** in «Crea consumabile» l'avviso di dubbio è diventato una nota informativa
    che spiega la risposta.
158. **Guanti da Combattimento Mistico: 0 mani** (manuali del 12/10/2026: Armamenti 0.61 §7.24, Equipaggiamento 0.7
    cap. 10, Magia 1.4 sez. 26, Giocatore 0.48 §5.13; non è una risposta a un quesito dell'app). Un oggetto può essere
    contemporaneamente un'Arma e un Artefatto Mistico o TecnoMistico: sono viste della stessa istanza e quantità,
    peso, Integrità, riserve e SnT si contano una sola volta. I Guanti sono Arma ravvicinata (famiglia Armi da pugno,
    tipo «Guanti da combattimento», Corpo a corpo su FOR, portata 1 Q, Manovra Stordire) e insieme Artefatto Mistico,
    **indossati e con 0 mani occupate**: si può impugnare un'arma per mano, o un'arma a due mani. Col pugno vale il
    profilo dei Guanti, con l'arma impugnata quello dell'arma; i pugni conservano il danno senz'armi e i benefici
    pertinenti (Arti Marziali, dado del Lottatore) e i poteri dei Guanti non passano alle armi impugnate. I Tirapugni
    ordinari restano impugnati e occupano una mano. **Applicata** nel catalogo e verificata con i test. La CyberArma
    (§7.25) resta fuori dal catalogo finché Davide non risponde alla A.158.

## Domande aperte sui Veicoli (lotto 2 del 04/10/2026)

Il Manuale dei Veicoli 0.2 è completo di numeri e il lotto 2 (dati e motore) non ha dovuto inventare nulla. Restano
questi punti, con un `TODO(Davide)` dove serve; nel pacchetto per il Doc «per-davide.md» sono A.91 e A.101–A.105 (la domanda «di chi è il veicolo», chiamata prima A.100, è un doppione di A.91 ed è unificata lì: il numero A.100 resta inutilizzato).

- **A.91 — Di chi è il veicolo** (unificata il 04/10: era anche A.100, doppione). L'ASA Scout è «il vostro Scout»: un mezzo per tutta la squadra. Scheda del gruppo,
  come il deposito comune, o voce del personaggio che lo possiede? E PI, andatura e autonomia li tiene il Direttore o
  il giocatore? Il modello dati di `src/veicoli.js` va bene in entrambi i casi. **Decisione provvisoria di Marcello
  (04/10/2026, lotto 3), finché Davide non risponde:** il veicolo sta nel file del personaggio che lo possiede
  (`scelte.veicoli`, scritto solo se non vuoto), con una casella «Veicolo del gruppo» solo informativa: nessuna
  sincronizzazione fra le schede, PI, andatura e NEC li aggiorna chi ha la scheda (`data/veicoli.json` → `personaggio`,
  con il `TODO(Davide)`). Se Davide sceglie la scheda del gruppo cambia solo dove si salva.
- **A.101 — I «da definire» della scheda dello Scout.** Formato e numero delle bombole del supporto vitale, consumo in
  Lx/km e autonomia di viaggio, scorte energetiche di partenza, prezzo completo e costi di riparazione per PI delle
  tre strutture. Nei dati sono `null` con il `TODO(Davide)`: «un dato indicato come da definire non vale 0 e non
  costituisce una dotazione gratuita» (§8.1).
- **A.102 — Reperibilità dell'autovettura civile.** Il §9 dice «Da definire nel catalogo». Le altre voci del catalogo
  hanno una Reperibilità (`equipaggiamento/index.json` → `reperibilita`): quale ha l'autovettura?
- **A.103 — Esempio del §4.3 e Corazzato dello Scout.** L'esempio della procedura usa Corazzato 2, mentre lo Scout ha
  Corazzato 1: è solo un esempio generico o un mezzo diverso? Nei test ho verificato la procedura con entrambi i
  valori, e torna; serve solo sapere se la scheda dello Scout è giusta.
- **A.104 — Collisione contro un bersaglio che deve ancora muoversi.** Il §6.3 dice che «A conserva l'andatura anche
  se deve ancora muoversi alla propria Iniziativa», e il §2.2 che «un veicolo che deve ancora muoversi alla propria
  Iniziativa conserva l'andatura corrente ai fini di attacchi e collisioni». Quindi per i Q di riferimento vale
  l'andatura *dichiarata* anche se il mezzo in quel Round non si è ancora mosso: confermi?
- **A.105 — Veicoli in uno scontro della plancia.** Il mezzo non ha Iniziativa propria (§1.3), quindi non è un
  partecipante dello scontro, ma ha tre riserve di PI e una procedura di danno sua. Nella plancia lo mettiamo come
  carta collegata al conducente (si muove alla sua Iniziativa) o come partecipante a sé con l'Iniziativa del
  conducente? È il lotto 4 della ricognizione, serve prima di scrivere l'interfaccia.
- **A.145 — Salire su un veicolo e scenderne: quante Azioni?** (07/10/2026, veicoli sulla mappa, fase 2, lotto 5). Il
  Manuale dei Veicoli 0.2 dice che il mezzo si muove all'Iniziativa del conducente e che «essere trasportati non consuma
  la loro AzM» (§1.3), ma non quanto costa salire a bordo, prendere il posto di guida o scendere (1 AzM? 1 AzP? niente,
  se il mezzo è fermo?). Provvisorio: la mappa non le conta, il master le applica a voce (`veicoli.json` → mappa,
  `TODO(Davide)`).
- **A.146 — Veicoli e zone di controllo** (07/10/2026, veicoli sulla mappa). Un veicolo che esce dalla zona di
  controllo di un avversario provoca un Attacco di Opportunità (contro il mezzo, o contro chi è a bordo e si espone)? E un
  avversario a bordo minaccia la zona attorno al mezzo? Provvisorio: no, i veicoli non provocano e non controllano zone,
  come prima (`veicoli.json` → mappa, `TODO(Davide) opportunita`).
- **A.147 — Girare il veicolo sulla mappa costa movimento?** (08/10/2026, orientamento libero dei veicoli). Il Manuale
  dei Veicoli dice che «Curve ordinarie e normali regolazioni dell’andatura sono comprese nella conduzione» (§1.3) e che
  Sterzata stretta e Inversione rapida sono manovre complesse da 1 AzP con Prova (§2.4), ma non se girare il mezzo sulla
  griglia consumi Q, né da quanti gradi una curva smette di essere ordinaria (per esempio 90° in un Round, o girarsi sul
  posto da fermo). Provvisorio: la rotazione è libera prima e dopo lo spostamento e non consuma Q; le manovre complesse
  le applica il master a voce (`mappa.json` → token.rotazione_veicoli, `TODO(Davide)`).

## Domande aperte sui token in volo (08/10/2026, fase 2 della mappa)

- (risposta dell'08/10: **decisione 148**) **A.148 — Copertura verso e da un token in volo.** Il Giocatore §5.8 dice che «La Copertura è direzionale» e che vale
  «quando l’ostacolo protegge realmente dalla direzione dell’attacco», senza parlare dell’altezza; Mostri §4.5: «Essere in
  volo non impone un nuovo −2 universale a chi attacca». Indicazione di Marcello: un nemico in volo «non ha coperture».
  Provvisorio: verso e da un token in volo non contano i token in mezzo (§5.10, bersaglio protetto) né la Copertura
  Leggera e Media; un muro pieno blocca comunque (Copertura Totale). Va bene, o conta l’altezza rispetto all’ostacolo?
  (`mappa.json` → volo.linea_di_tiro, `TODO(Davide)`.)
- (risposta dell'08/10: **decisione 149**) **A.149 — La quota conta per la portata delle armi ravvicinate?** Il Giocatore §5.2.3 dice che «Uscire
  volontariamente dalla portata di un avversario, anche salendo, può provocare Attacchi di Opportunità», ma non come si
  misura la portata in altezza. Provvisorio: ZoC e Attacchi di Opportunità come a terra, con la distanza pari alla maggiore fra quella
  sulla griglia e la differenza di quota (diagonale 1 Q, A.124): chi vola più in alto della portata non è nella ZoC.
  (`mappa.json` → volo.zoc_quota.)
- (risposta dell'08/10: **decisione 150**) **A.150 — Un token in volo si vede da lontano?** Indicazione di Marcello: «un nemico in volo in generale è sempre
  visibile». Provvisorio: un token in volo non nascosto dal master si vede nella vista giocatori anche sotto la nebbia,
  manuale o automatica, se dal centro di almeno un PG in mappa c’è una linea di vista senza muri né porte chiuse; il
  master può sempre nasconderlo. Vale anche al buio (Accecato e luce non cambiano la mappa)? (`mappa.json` →
  volo.visibile_oltre_nebbia.)

## Domande aperte sugli impianti (censimento del 04/10/2026)

Il censimento degli impianti (`docs/censimento-impianti.md`) ha trovato i numeri del manuale già nei dati, salvo il +1 danno del Braccio potenziato. Era generale e il §7.5 lo limita «agli attacchi ravvicinati effettuati con quell’arto»: è stato corretto senza domanda, perché il testo è chiaro. Resta un punto, con il `TODO(Davide)` in `data/equipaggiamento/impianti.json`:

- **A.106 — Penalità per scarsa illuminazione.** La Visione notturna «entro 80 Q elimina le penalità per scarsa
  illuminazione» (Equipaggiamento §7.4); lo stesso fanno il visore dell'elmetto e il modulo del mirino (Armamenti).
  Il Manuale del Giocatore non dà un valore per queste penalità, quindi la scheda non ha un numero da togliere e
  l'impianto resta un promemoria. Quanto vale la penalità (per esempio −2 in penombra, −4 al buio con luce residua)
  e a quali Prove si applica: Percezione, attacchi, altro?

## Domanda aperta sulla CyberArma (manuali del 12/10/2026)

Il controllo dei manuali del 12 ottobre (`docs/diff-manuali-2026-10-12.md`) ha trovato il nuovo §7.25 degli
Armamenti 0.61, con la CyberArma descritta nei due impieghi (Custode e Tecnomante) ma con i parametri di
catalogo dichiarati da completare. Nessun dato applicato: la CyberArma non è ancora nel catalogo dell'app.

- **A.158 — CyberArma: parametri mancanti (Armamenti §7.25).** **RISOLTA: risposta del 13/10/2026 applicata il 15/10 sera (blocco «lotto personaggi»): due configurazioni nel catalogo, uso per Classe, saldo in cariche, costruzione e modifica. Resta aperta la sola A.166 sulla famiglia dell'arma.** Il paragrafo dice espressamente che «SnT del
  progetto originale, parametri commerciali e costi e procedura specifici di costruzione e modifica restano
  da completare nel catalogo» e che «colore energetico, capacità, SnT e costo della batteria e della modifica
  devono essere definiti nella relativa configurazione; non è assegnata automaticamente una batteria Verde da
  10 PM». Servono: SnT del progetto originale; prezzo, Reperibilità, Qualità, PS Integrità, PI e peso; costo e
  procedura della costruzione tramite Maestro d'Arma (III Grado) e della modifica per la batteria interna;
  colore, capacità, SnT e costo della batteria compatibile. *Nel frattempo:* nessuna scheda nel catalogo.


## 16 ottobre 2026 — risposte A.160, A.162, A.163, A.164 e A.166 applicate

Fonte: sezione 7 del Doc «per-davide.md» (16/10 09:55 UTC), blocchi del 16/10. Dettaglio del lavoro in
`docs/lotto-risposte-2026-10-16.md`; pacchetto per il Doc in `docs/pacchetto-per-davide-2026-10-16.md`.
Manuali ricontrollati lo stesso giorno: **Mostri 0.9** (il §5.2 dice 7 punti, il §4.2 applica Morente alle
creature, il §3.1 «un dato assente non vale 0»), **Armamenti 0.64** (solo le linee delle pistole; il §7.25
della CyberArma non è cambiato: vale la risposta), E&L del 15/10 sera (solo la rettifica della A.109).

- **A.160 — Punti Abilità liberi degli avversari costruiti come PG** (approvata il 16/10). Il «5» del
  Manuale dei Mostri §5.2 era un refuso: 7 punti alla creazione e a ogni Grado, come per i personaggi, con i
  normali limiti di assegnazione. Non impone di ricostruire con quella procedura le creature che hanno un
  profilo autonomo. **L'app faceva già così** (regole.json → creazione e avanzamento, stesso motore per PG,
  bestiario umano e «PG → nemico»): verificato e bloccato dai test. Corretto anche nel manuale (0.4 e
  seguenti).
- **A.162 — Proprietà Indistruttibile e Integrità degli oggetti** (16/10). Tre stati espliciti: integrità
  ordinaria (PS Integrità e PI come sempre), **Indistruttibile** (dicitura visibile, il danno non toglie PI e
  non rompe) e **Integrità da definire** (dato mancante, segnalato). Un PI assente non significa
  indistruttibile e non significa rotto. Attiva per lo **Scrigno del Primo Giuramento**, con la regola che il
  danneggiamento non consente di forzarne l'apertura; non si estende ai Sigilli, al contenuto, né a un
  oggetto per il fatto di essere un Artefatto. Dati in `regole.json` → `integrita.stati`.
- **A.163 — Schermatura estesa a qualsiasi contenuto** (16/10). I Contenitori del Silenzio schermano
  **qualunque** contenuto interamente riposto: CyberArma, armatura, anello e amuleto sono esempi d'uso, non
  un elenco di oggetti ammessi. L'indicazione «Schermatura attiva / inattiva» dipende solo da contenuto
  riposto, contenitore chiuso e schermatura integra. Non elimina la Corruzione dell'oggetto né quella già
  accumulata; l'app mostra lo stato e la regola e **non calcola** la Corruzione.
- **A.164 — Morente, morte e stabilizzazione dei nemici** (16/10). Morente vale anche per i nemici del
  Tavolo del Direttore, con la procedura della A.159. Precisazioni valide anche per i PG: il contatore parte
  dalla COS intera all'ingresso, fissata per quell'episodio; il **primo decremento avviene dopo un Round
  completo, alla stessa posizione d'Iniziativa dell'ingresso**; le Ferite eccedenti del colpo d'ingresso non
  lo abbreviano; ogni nuova Ferita successiva toglie un Round; a 0 si muore (avviso al master). 0 PV da soli
  non portano a Morente. «Stabilizza» torna a Grave e spegne il contatore; un contatore spento a 0 non
  uccide. **COS mancante:** l'app lo segnala e chiede il dato al Direttore — non lo ricava da Tempra o PV,
  non lo tratta come 0, non dichiara morto nessuno; inserito a scontro in corso contano i Round già
  trascorsi. Raccordo: Mostri 0.5 §4.2 e §3.1 (nella 0.9 che abbiamo letto, confermati).
- **A.166 — Manifestazioni della CyberArma** (16/10). L'Abilità è sempre **Armi da mischia**; la
  manifestazione è un campo a parte da cui dipendono famiglia, Specializzazione pertinente e Manovre: lama
  lunga o spada → Spade, frusta → Armi flessibili, ascia → Asce, lancia → Armi inastate; per le altre forme
  la famiglia del catalogo. Il **Custode** sceglie la forma; il Tecnomante e gli altri usano quella del
  progetto (lama lunga) e la cambiano solo modificando il manufatto. Una sola Specializzazione pertinente,
  mai cumulata. Sostituisce l'associazione provvisoria di ogni CyberArma alle Spade.
- **A.165 — Anticipazione: rettifica dello stato della A.109** (16/10). Solo editoriale: la A.109 è risolta
  e le 32 risposte dell'8/10 restano quelle. Niente da applicare nell'app.
- **A.161 — PX della partita** (approvata il 16/10): assegnazione manuale dei PX e calcolatore nel Tavolo del
  Direttore. **RISOLTA: calcolatore applicato il 16/10** (`docs/lotto-px-partita-2026-10-16.md`). Tab «PX della
  partita» del Tavolo (solo master): componenti e totale suggerito, totale finale modificabile, «Assegna PX
  della partita» che aggiorna i PG presenti con una Modifica master; archivio, riepilogo/CSV, impostazioni di
  campagna. L'app non assegna mai da sola. I fattori (Titoli, soglie dei livelli, Atti, incontro 100%/50%,
  correttivo dei PG) vengono dal gestore di Davide (`docs/riferimenti/`), da confermare: **A.170** (le fasce dei Titoli sono state corrette da Davide il 18/10: A.168).

## 16 ottobre 2026 — lotto «mappa e plancia»: A.113, A.115, A.126, A.133, A.145, A.146, A.147 e A.126–A.138

Secondo lotto dopo la ricognizione del 15/10. Le sette voci passano da «ricevute, in implementazione» a
**risolte**; restano in implementazione soltanto i manuali nuovi del 15/10. Dettaglio in
`docs/lotto-mappa-plancia-2026-10-16.md`; lotti in `tools/lotti/lotto_veicoli_a113_a147.mjs`,
`tools/lotti/lotto_spazio_a126.mjs` e `tools/lotti/lotto_capacita_a115.mjs`.

**Rinumerazione.** La domanda del 15/10 sera sulla CyberArma passa da A.165 ad **A.166**: nel Doc di Davide
la A.165 è già usata (A.109 sospesa). Le prossime domande partono da A.167.

- **A.147 — Curve, rotazioni e 45°** (applicata il 16/10). Sulla mappa ← → girano il veicolo di **45°**, gli
  otto orientamenti della risposta anche in diagonale; con Maiusc il passo fine (10°), che resta per
  l'orientamento libero scelto dal master. Il controllo del passaggio usa l'ingombro nell'orientamento
  effettivo (era già così). Girare non consuma Q. Sterzata stretta (+1 AzP, Pilotare −2), Inversione rapida
  (+1 AzP, −4) e rotazione sul posto sono un **promemoria** nella scheda del veicolo e nella plancia.
- **A.113 — Veicoli: permessi e denominazioni** (16/10). Permessi nei dati (`veicoli.json` →
  `personaggio.permessi`): il Direttore modifica tutti i mezzi, la proprietà resta al PG. **Senza server** il
  veicolo condiviso si consulta in **sola lettura** nell'ultima copia, che adesso viaggia nel file del PG
  accanto al riferimento. Le tre denominazioni (Corpo principale, Propulsione, Motore) erano già giuste.
- **A.145 — Azioni sui veicoli** (16/10). Tabella completa delle operazioni approvate, da consultare nella
  scheda e nella plancia. I costi sono testo: **nessun conteggio automatico** delle Azioni.
- **A.146 — Veicoli e Attacchi di Opportunità** (16/10). Regola registrata e riga nella tabella; **nessun
  avviso automatico** sulla mappa (le condizioni dipendono dal tavolo). Il mezzo non ha zona di controllo.
- **A.126 — Ingombro e campo Spazio** (16/10). Campo `spazio` del profilo (1 Q, 2 × 2 Q, 3 × 3 Q), preso dal
  profilo e non dedotto dalla Taglia; la pedina lo usa. I nemici senza il campo restano come oggi.
- **A.133 — Portata delle creature grandi** (16/10). Era già misurata attorno all'ingombro: adesso è scritta
  nei dati e bloccata dai test. 2 × 2 e 3 × 3 non allungano la portata; con «Mappa semplice» accesa non si
  calcola nulla.
- **A.126–A.138 — Origine dei coni** (16/10). Il cono di una creatura grande parte dal centro di un quadretto
  periferico sul lato dell'emissione, spostabile con un tocco; i quadretti della creatura sono esclusi dal
  suo cono. Per le creature 1 × 1 nulla cambia.
- **A.115 — Capacità dei nemici** (16/10). Descrizione completa più i parametri che il profilo dà (Prova,
  Azioni, risorsa, limiti d'uso, «passiva»). Con un limite numerico c'è il contatore «N su M» con «Usa» e
  annulla: a 0 **avvisa e basta**, e i limiti «per Round» si azzerano con il Round. Senza dati, solo il testo.

Restano aperte A.160–A.164 (ricognizione del 15/10) e A.166 (famiglia della CyberArma). Nessuna domanda
nuova da questo lotto.

## 15 ottobre 2026, sera — lotto «personaggi»: A.159 e A.158 applicate

Primo lotto dopo la ricognizione del 15/10 (`docs/diff-davide-2026-10-15.md`). Le due voci passano da
«ricevute, in implementazione» a **risolte**; le altre otto restano in implementazione.

**A.159 — Ferite, Morente e stabilizzazione** (approvata il 14/10, applicata il 15/10 sera). Supera la
decisione provvisoria di Marcello del 13/10 («oltre Grave vale come Grave e basta»), registrata più sotto.
Nei dati, `regole.json` → `ferite.morente`; motore puro in `src/morente.js`; test in `tests/morente.test.js`.

- oltre Grave il personaggio entra in **Morente**: mantiene −8, sviene (lo Stato Svenuto si accende da solo
  e si può togliere a mano) e apre un contatore di Round pari alla **COS intera** del momento;
- il contatore cala di 1 per ogni Round passato — nello scontro lo fa avanzare la plancia — e di 1 per ogni
  **nuova** Ferita; il colpo che fa entrare in Morente lascia il contatore pieno (punto 3 della risposta);
- a 0 l'app scrive «È morto (A.159) — decide il master»: **nessun blocco, nessuna cancellazione**;
- «Stabilizza» riporta a Grave e spegne il contatore, senza concedere cure: PV, PM, applicazioni del kit,
  cartucce e Azioni si segnano a parte;
- le vie approvate (Stabilizzazione d'emergenza Medicina −2 in 2 Round, Guarigione d'emergenza 3 PM e 1 AzP,
  Cartuccia Stabilizzante, UMC Automatica a fine attacco) sono un **promemoria di solo testo**: nessuna Prova
  automatica, nessuna procedura guidata (forma leggera decisa con Marcello);
- **Cartuccia Stabilizzante** nel catalogo: 2.000 cr, MR, monouso. Peso, PS Integrità e PI non sono nella
  risposta e restano vuoti;
- i nemici restano come oggi (oltre Grave è la morte): **A.164 aperta**.

**A.158 — CyberArma** (approvata il 13/10, applicata il 15/10 sera), con il §7.25.1 degli Armamenti 0.62. Il
§7.25 del manuale non riporta ancora i parametri: vale la risposta. Lotto in
`tools/lotti/lotto_cyberarma_a158.mjs`, test in `tests/cyberarma-a158.test.js`.

- due configurazioni, una sola voce di inventario fra Armi e Artefatti (§7.25.1, Equipaggiamento §10.9):
  **modello originale** Grado I, SnT 1, Qualità fisica Non comune, PS Integrità 12, 4 PI, 0,5 kg,
  Reperibilità Epica, **senza prezzo di catalogo** (la proposta di 3.000 cr è ritirata: nell'app il prezzo
  risulta non disponibile, non zero); **con Batteria Verde** Grado II, SnT 2, 0,7 kg, 5 cariche;
- con una riserva integrata il Grado è il maggiore fra arma e riserva e la **sintonizzazione si conta una
  volta sola**: SnT 2, non 1 + 2;
- uso per Classe nei dati (`uso_per_classe`): Custode 1 PM per 15 Round e +1 al danno; Tecnomante 1 AzP e
  2 PM per 10 Round, 1d8 Magico; altre Classi **soltanto con la batteria** e a −2 al VA. Il modello originale
  avvisa la Classe che non lo può usare, senza bloccare;
- il saldo della batteria è in **cariche** (per esempio 3/5), riserva Esclusiva: non alimenta Incantesimi
  personali né altri oggetti. Una carica intera per attivazione, senza mezze cariche;
- «Attiva» scala il costo della propria Classe e fa partire la durata; la scheda e «Attacca!» mostrano costo
  e **Round che restano**; «Termina» la spegne (il costo resta pagato);
- costruzione e modifica (punti 6 e 7) sono **solo testo** nella voce: 1.250 cr / 17 ore / 3 PM con il
  progetto, 2.000 cr / 10 ore / 6 PM per la modifica, batteria a 0/5 cariche alla fine;
- **Custodia del Silenzio** (§7.25.1, Equipaggiamento §10.13.1) fra i contenitori: 0,3 kg, SnT 0,
  schermatura passiva della Corruzione 1 con l'arma disattivata e il contenitore chiuso; non è
  indistruttibile. Prezzo e Reperibilità non sono nei manuali: restano da completare.

### Domanda nuova

- **A.166 — Famiglia, Specializzazione e Manovre della CyberArma** (Armamenti §7.25; A.158). **RISOLTA: risposta del 16/10/2026 applicata lo stesso giorno (manifestazioni).** *Numerata A.165
  il 15/10 sera e rinumerata il 16/10: nel Doc di Davide la A.165 era già usata (A.109 sospesa). Le prossime
  domande partono da A.167.* Né il paragrafo
  né la risposta dicono a quale famiglia d'arma appartiene la CyberArma, quindi quale Specializzazione le si
  applica e quali Manovre consente. L'invariante dell'app (A.13: ogni arma del catalogo ha una
  Specializzazione) ne richiede una. *Nel frattempo:* registrata fra le **Spade** (lama a una mano, Armi da
  mischia) con le sole Manovre generali, con il `TODO(Davide)` nel lotto. Se la famiglia è un'altra cambiano
  il +1 VA e il +1 al danno della Specializzazione (§8.8.1).

## 15 ottobre 2026 — dieci risposte ricevute (ricognizione, nulla applicato)

Fonte: sezione 7 del Doc «per-davide.md» (15/10 13:25 UTC) ed E&L (14/10 12:25), con i manuali del 15/10.
**Nessun dato dell'app è stato cambiato:** la ricognizione completa, con lavoro stimato, automazioni segnalate e
lotti proposti, è in `docs/diff-davide-2026-10-15.md`; il pacchetto per il Doc in
`docs/pacchetto-per-davide-2026-10-15.md`. Le voci passano dalle «aperte» alle «ricevute, in implementazione».

- **A.158 — CyberArma** (approvata il 13/10): Grado I, SnT 1, Non Comune, PS Integrità 12, 4 PI, 0,5 kg, Epica,
  nessun prezzo di catalogo; Custode 1 PM/15 Round, Tecnomante 2 PM/10 Round e 1d8 Magico, altre Classi solo con
  la batteria e a −2 VA; configurazione con Batteria Verde da 5 cariche (Grado II, SnT 2, 0,7 kg), saldo in
  cariche; costi e Prove di costruzione e modifica. Il §7.25 degli Armamenti non è ancora aggiornato: vale questa.
- **A.159 — Ferite, Morente e stabilizzazione** (approvata il 14/10): oltre Grave si entra in Morente (−8, Svenuto,
  contatore di Round pari alla COS intera, −1 per Round e −1 per ogni nuova Ferita, morte a 0); stabilizzazione
  che riporta a Grave; Stabilizzazione d'emergenza (Medicina −2, 2 Round), Guarigione d'emergenza (3 PM, 1 AzP),
  Cartuccia Stabilizzante (2.000 cr, MR), UMC Automatica dopo l'intero attacco.
  **Supera la decisione di Marcello del 13/10** registrata qui sotto: fino al recepimento l'app resta com'è.
- **A.115 — Capacità dei nemici** (15/10). **RISOLTA: applicata il 16/10 (lotto «mappa e plancia»).** descrizione completa e parametri (Prove, Azioni, risorse, limiti) dal
  profilo; niente costi per analogia.
- **A.126 — Ingombro e campo Spazio** (15/10). **RISOLTA: applicata il 16/10.** campo Spazio in Q (1×1, 2×2, 3×3) nel profilo, distinto dalla Taglia
  e dalla portata.
- **A.133 — Portata delle creature grandi** (15/10). **RISOLTA: applicata il 16/10.** quella del singolo attacco, misurata attorno all'ingombro.
- **A.126–A.138 — Origine dei coni** (15/10). **RISOLTA: applicata il 16/10.** dal centro di un quadretto periferico sul lato dell'emissione, con
  l'asse che esce dall'ingombro; origine e direzione scelte prima dei tiri.
- **A.113 — Veicoli** (15/10). **RISOLTA: applicata il 16/10.** il Direttore modifica tutti i mezzi; senza server il veicolo condiviso è in sola
  lettura; nomi ufficiali Corpo principale, Propulsione, Motore.
- **A.145 — Azioni sui veicoli** (15/10). **RISOLTA: applicata il 16/10.** tabella completa (salire/scendere 1 AzP, comandi 1 AzP, avvio 1 AzP,
  condurre 1 AzM, manovra complessa +1 AzP) per auto, moto, imbarcazioni, remi, vele, velivoli e astronavi.
- **A.146 — Veicoli e Attacchi di Opportunità** (15/10). **RISOLTA: applicata il 16/10.** possibili, bersaglio mezzo o occupante esposto, una sola
  occasione per nemico; non fermano il movimento. *Supera il provvisorio «no in entrambi i casi».*
- **A.147 — Curve e rotazioni** (15/10). **RISOLTA: applicata il 16/10.** curva ordinaria nell'AzM, Sterzata stretta +1 AzP e −2, Inversione rapida
  +1 AzP e −4, nessun costo per i gradi; l'app deve permettere gli otto orientamenti a 45° (oggi ruota di 10°).

Manuali del 15/10, in ricognizione: Magia 1.5 (sez. 28: Hachimaki, Scrigno del Primo Giuramento, Contenitori del
Silenzio, Tomo dei Guardiani), Armamenti 0.62 (§7.25.1, CyberArma come voce unica e Custodia del Silenzio),
Equipaggiamento 0.8 (cap. 10 ampliato), Mostri 0.3 (nove caste della Covata, il Lorath e quindici creature con
Spazio, portata per attacco e GS/PX).

## 16 ottobre 2026 — lotto «Manuale dei Mostri 0.13»: catalogo nel bestiario

Dopo il controllo d'inizio sessione: il Manuale dei Mostri è passato da 0.9 a **0.13** (Doc
`11Uxmz9GM2vU2knngtIPk_80532ABlHC3xL8ZvAXX7rE`, modificato il 16/10 13:47), con **115 creature** (le 0.9 ne
avevano 75), le nove caste della Covata e il Lorath. Gli altri manuali e «per-davide.md» invariati (solo i
riassunti della sezione 1). Dettaglio in `docs/lotto-mostri-2026-10-16.md` e
`docs/mostri-0.13-ricognizione-2026-10-16.md`; generatori `tools/genera_mostri_covata.mjs` e
`tools/genera_mostri_bestie.mjs`.

**Regole operative (cap. 4 e §8): nessun cambiamento, nessuna automazione nuova.** Verificate coerenti con le
risposte già applicate — §4.2 Morente = A.159/A.164, §4.5 spazio = A.126/A.133, §4.6 Abilità non riportate =
A.116, §5.2 = A.160 (7 punti), §3.1 = A.164 (un dato assente non vale 0). Dove il manuale dà un ingombro
diverso dalle regole già approvate **non si è cambiato**: vedi A.167 qui sotto.

- **GS e PX (A.161, «nel frattempo»).** Aggiunto il campo `gs_px` al formato dei nemici (`{ gs, px, per_pg }`),
  **informativo**: la mini-scheda lo mostra («GS Principiante · 10 PX per 4 PG»), l'app **non calcola i PX** e
  **non unifica** la scala GS (Principiante…Leggenda) ai gradi del bestiario proposto (Minore…Molto potente, 7
  PG). Il calcolatore «PX della partita» resta la A.161, prossimo lotto.
- **Profili aggiunti al bestiario come prestabiliti** (`esempi/nemici/mostri/`, caricati da «Carica esempi» e da
  «+ Aggiungi nemico» come gli altri): le **nove caste della Covata e il Lorath** (cap. 7, «Fauna di Iris»); il
  blocco **«Bestie e predatori»** del catalogo (cap. 8): Lupo, Lupo feroce, Orso bruno, Cinghiale gigante,
  Leone, Iena gigante, Ragno gigante, Scorpione gigante, Serpente costrittore gigante, Coccodrillo gigante.
  Tutti con Spazio, portata per attacco, capacità con i parametri del manuale e GS/PX.
- **Seguito del 16/10 sera (Manuale dei Mostri passato a 0.16, 145 creature nel cap. 8).** Blocco
  **«Bande e grandi avversari»** (cap. 8): Goblin, Hobgoblin, Bugbear, Coboldo, Orco, Gnoll, Ogre, Ettin,
  Minotauro, Troll. Scelte ricorrenti sugli umanoidi con equipaggiamento (criterio delle bestie, da correggere
  una volta sola): AR «con scudo» nel campo e «senza scudo» nelle note; Difese = Parata (difesa con scudo), con
  Schivata/Elusione nelle note; nomi d'Abilità del catalogo (Mischia → Armi da mischia, Lancio → Armi da
  lancio, Guerra → Armi da guerra); armi a distanza «massimo N Q» come attacchi di tipo distanza; «tutti gli
  attacchi Naturali, AC 1». Poi il blocco **«Non morti»**: Scheletro, Zombie, Ghoul, Ghast, Wight, Ombra,
  Spettro, Wraith, Mummia, Progenie vampirica. Scelte del blocco: natura dell'attacco dai dati
  (Naturale/Etereo/Magico); immunità `sanguinamento` nel campo e le altre immunità biologiche nelle note; lo
  Sguardo terribile (senza danni) come capacità; le presenze incorporee (Spettro, Wraith) con movimento di
  volo (passo 0, Corsa/Scatto non consentiti a terra). Poi il blocco **«Costrutti e creature elementali»**:
  Armatura animata, Spada volante, Tappeto soffocante, Gargoyle, Azer, Magmin e i quattro Elementali Maggiori
  (Acqua, Aria, Fuoco, Terra). Scelte del blocco: attacchi ad area o senza tiro (VA «—»: Esplosione finale,
  Fiammata, Terremoto) come capacità; elemento del danno nella proprietà dell'attacco; AR magica degli
  Elementali (`ar.magica`); immunità come Stati del formato, le altre nelle note; Elementali evocati con
  `iniziativa: 0` e nota «agisce dopo l'evocatore». Poi il blocco **«Giganti e abitanti delle montagne»**:
  Ciclope, Giganti delle colline / delle pietre / del gelo / del fuoco / delle nuvole / delle tempeste,
  Fomorian, Yeti, Yeti abominevole. Scelte del blocco: poteri innati a PM (Nebbia, Sostentamento, Passo nelle
  nubi, Scarica tempestosa, Levitazione, Malocchio, Sguardo e Soffio gelido) come capacità con `risorsa`;
  Difese = Parata per i giganti corazzati (Schivata nelle note); armi con due componenti (Artiglio dello Yeti)
  con il danno fisico nel campo e il Ghiaccio nella capacità; GS/PX anche con valori non tondi (77/100/110).
  Bestiario online rigenerato.
- **Seguito del 17/10 (Manuale dei Mostri passato a 0.18, 165 creature nel cap. 8).** La 0.18 aggiunge in coda
  i blocchi «Cavalcature e animali da lavoro» e «Mephit e creature elementali» e non cambia le schede già
  trascritte. Blocco **«Creature del sottosuolo»**: Mantoscuro, Perforatore, Roper, Rugginofago, Umber Hulk,
  Orrore uncinato, Grimlock, Troglodita, Stirge, Vermeiena. Scelte del blocco: attacchi senza danno ai PV
  (Oscuramento, Filamento, Antenne, Sguardo perturbante, Suzione) come capacità; la Caduta perforante del
  Perforatore (portata verticale da 2 a 6 Q, non rappresentabile come portata in Q) fra le capacità; Furtività
  con valori condizionati: nel campo il valore senza condizione, il condizionato nelle note; Vermeiena 1 × 2 Q
  fuori dal campo Spazio (A.167). **Taglia:** corretta nei blocchi precedenti: «Grande» solo se l'ingombro
  contiene 2 × 2 Q o se il manuale la dice (Regine della Covata, Aboleth), non più per i 2 × 1 Q (Lupo feroce,
  Leone, Iena gigante, Tappeto soffocante). Poi le **prime quindici schede del cap. 8** (Aarakocra, Aboleth,
  Ankheg, Arpia, Basilisco, Bestia distorcente, Bulette, Chimera, Cockatrice, Ettercap, Grick, Grifone,
  Ippogrifo, Manticora, Orsogufo): attacchi senza danno o ad area come capacità; AR condizionale con il primo
  valore nel campo e la condizione come capacità; modulo «tana» dell'Aboleth come capacità distinte con GS/PX
  del profilo base (la variante Leggenda, 100 PX, nella nota). Poi il blocco **«Melme funghi e imitatori»**
  (Melma grigia, Gelatina ocra, Budino nero, Cubo gelatinoso, Fungo stridente, Fungo violetto, Spora gassosa,
  Miconide germoglio, Miconide adulto, Mimic). **Novità del formato dei nemici:** melme e funghi senza mente
  hanno «Volontà —»: un dato assente non vale 0, perciò il campo nuovo `senza_salvezza` (es. `["volonta"]`) ed
  il validatore accetta una Salvezza mancante solo se elencata. Corrosivo solo dove dichiarato (Melma grigia e
  Budino nero), l'acido senza Corrosivo nella nota; Frammento come attacco con la condizione nella nota;
  Inglobare, Digerire, Stridio e Rottura del sacco come capacità. Poi il blocco **«Vegetali e custodi delle foreste»** (Arbusto risvegliato,
  Albero risvegliato, Avvizzito ramoso / spinoso / rampicante, Driade, Cumulo strisciante, Treant, Pegaso,
  Unicorno): Rovi viventi, poteri a PM e Afferrare/Inglobare/Comprimere come capacità; Corno in carica come
  attacco con la condizione nella nota. **Abilità non nel catalogo** («Tiro naturale», «Attacco a distanza»,
  «Prove di FOR»): nella nota, nessuna Abilità inventata (domanda **A.169**); Diplomazia → Oratoria.
  Bestiario online rigenerato. (Il seguito è nel punto del 18/10.)
- **Seguito del 18/10 (Manuale dei Mostri passato a 0.23, 215 creature nel cap. 8).** La 0.23 aggiunge in coda
  cinque blocchi («Costrutti e Modron», «Capi e varianti dei popoli guerrieri», «Predatori straordinari», «Popoli
  delle terre selvagge», «Fauna delle terre aperte») e non cambia le schede già trascritte. Blocco **«Grandi rettili
  e predatori mostruosi»**: Allosauro, Anchilosauro, Plesiosauro, Pteranodonte, Triceratopo, Tirannosauro, Viverna,
  Idra, Behir, Drago tartaruga. Scelte del blocco: tipo di danno fisico nella proprietà dell'attacco; soffi e prese
  (Stringere, Stringere le fauci, Soffio elettrico, Soffio di vapore) come capacità; Calpestare e la Coda del Drago
  tartaruga come attacchi con la condizione nella nota; Idra con Opportunità speciali in `azioni.eccezioni`;
  Drago tartaruga 4 × 4 Q fuori dal campo Spazio (A.167). Poi il blocco **«Creature delle acque e popoli sommersi»** (Granchio gigante, Polpo gigante, Squalo delle
  scogliere / cacciatore / gigante, Marinide, Merrow, Sahuagin, Kuo-toa, Chuul): Nuoto come capacità, squali senza
  moto a terra, lance a una/due mani/scagliate, Rete, Stringere, Inchiostro e Tentacoli velenosi come capacità.
  Poi il blocco **«Predatori e grandi erbivori»** (Pantera, Tigre, Tigre dai denti a sciabola, Orso polare,
  Rinoceronte, Elefante, Mammut, Alce gigante, Scimmione, Scimmione gigante): Assalto/Impeto come capacità con
  Tempra e dimensione massima dal manuale; Impeto, Calpestare e Zoccoli con formula propria come attacchi con la
  condizione nella nota; Masso e Pietra a distanza; Tigre 2 × 1 Q fuori dal campo Spazio (A.167). Poi il blocco **«Creature alate e piccoli predatori»** (Aquila gigante, Gufo gigante, Avvoltoio gigante, Pipistrello gigante, Vespa gigante, Scarabeo di fuoco gigante, Centopiedi gigante, Serpente velenoso, Serpente velenoso gigante, Ragno lupo gigante): Passo di volo in `movimento.volo` (Corsa e Scatto in volo con Atletica −2 e −4 nella capacità «Ali e volo»); quattro creature 2 × 2 Q di taglia Grande; i veleni minori (Vespa, Centopiedi, i due Serpenti, Ragno lupo) come capacità con Tempra senza modificatore, danno interno e durata dal manuale, e «poi veleno» nella nota dell'attacco; ecolocalizzazione, percezione di prossimità e luce biologica come capacità; Passaggio in volo solo del Gufo; Ali vibranti della Vespa. Poi il blocco **«Sciami e piccola fauna»** (Pipistrello, Corvo, Ratto, Quipper, Sciame di pipistrelli, Sciame di corvi, Sciame di ratti, Sciame di insetti, Sciame di quipper, Sciame di serpenti velenosi): gli Sciami sono un solo avversario da 1 × 1 Q condivisibile, con i due profili di danno per fascia di PV come due attacchi (quello ridotto sostituisce l'altro); «Corpo distribuito» (resistenza fisica dimezzata per eccesso, nessun recupero di PV), «Spazio condiviso» e «Ferite e dispersione» come capacità comuni, immune ad A Terra, Immobilizzato, Stordito e Terrorizzato negli Stati (fascinazione, paralisi e pietrificazione nel testo); portata 0 Q condiviso resa come 1 Q con la condizione in nota (nuova A.171); Quipper senza moto a terra, Frenesia del sangue e Imitazione del Corvo come capacità; veleno ofidico dello Sciame di serpenti con Tempra senza modificatore. Poi il blocco **«Cavalcature e animali da lavoro»** (Cammello, Cavallo da tiro, Cavallo da sella, Cavallo da guerra, Mulo, Pony, Mastino, Capra, Capra gigante, Alce): soglie di carico (ordinario / massimo / spinta) della tabella finale del blocco come capacità «Carico» o «Trasporto robusto» per creatura, con sovraccarico e rapporto cavaliere-animale nella capacità comune «Animale da lavoro»; Impeto del Cavallo da guerra come capacità, mentre Cornata in Impeto (Capra, Capra gigante) e Corna in Impeto dell'Alce, con formula propria, restano attacchi con la condizione nella nota; Calpestare e Zoccoli dell'Alce su vittima A Terra come attacchi con la condizione; Piede saldo (+2 circoscritto) e Atterrare del Mastino come capacità; cammello, cavalli, capra gigante e alce 2 × 2 Q di taglia Grande. Poi il blocco **«Mephit e creature elementali»** (Mephit della polvere, Mephit del ghiaccio, Mephit del magma, Mephit del fango, Mephit del fumo, Mephit del vapore, Serpente di fuoco, Salamandra, Galeb Duhr, Xorn): danno misto (per esempio Taglio + Gelo): la prima componente in `danno` con la sua proprietà e la seconda nella nota dell'attacco, come per Azer e Yeti; Soffi e poteri innati (Sonno, Nebbia, Metallo caldo, Luci danzanti, Sfocatura, Animare massi) come capacità con `azioni`, `risorsa` in PM e, dove il manuale dice un uso ogni 24 ore, `usi` per giorno (la cadenza R + 3 dei Soffi nei `limiti`); dissoluzione dei Mephit come capacità passiva, una per creatura; negli Stati di immunità solo ciò che è uno Stato dell'app (Avvelenato, Sanguinamento, Incendiato), il resto (Sonno, soffocamento, Paralizzato, pietrificazione, Gelo) nelle capacità; Stringere della Salamandra, Animare massi del Galeb Duhr (scheda derivata del masso a 30 PX) e Passaggio minerale dello Xorn come capacità; Schianto in Impeto con formula propria come attacco; Salamandra 2 × 2 Q di taglia Grande. Poi il blocco **«Costrutti e Modron»** (Spaventapasseri, Orrore in elmo, Golem di carne, Golem di argilla, Guardiano protettore, Monodrone, Duodrone, Tridrone, Quadrone, Pentadrone): AR «con scudo» nel campo (Orrore in elmo 6, 4 senza Scudo in nota); PM — e Volontà — del Golem di argilla e del Guardiano con `pm` assente e `senza_salvezza`; immunità negli Stati solo per Avvelenato, Sanguinamento, Terrorizzato, Stordito, Accecato e Assordato (Sonno, soffocamento, Paralizzato, Affaticamento, fascinazione e pietrificazione nella capacità «Corpo animato»); i Modron, viventi, senza immunità; armi della dotazione come attacchi (Giavellotto lanciato e Arco con gittata); Sguardo terribile, Gas paralizzante (3 dosi al giorno), Accelerazione, Furia, Colpo maledetto, trasferimento del danno e carica preparata del Guardiano come capacità con `azioni`, `risorsa` e `usi`; Schianto dei Golem di natura Magica; PX non tondi dei Modron (11, 22, 33) riportati così; Taglia non dedotta dall'ingombro (A.167). Poi il blocco **«Capi e varianti dei popoli guerrieri»** (Capo goblin, Capitano hobgoblin, Signore della guerra hobgoblin, Capobanda bugbear, Coboldo alato, Capobranco gnoll, Zanna di Yeenoghu, Capoguerra orco, Occhio di Gruumsh, Mezzogre (Ogrillon)): Difese = Parata dove il manuale la dà (Schivata / Elusione nelle note) e AR «con scudo» nel campo (senza scudo nelle note); i bonus personali (Forza brutale, Furia) già nei danni e quindi nessuna capacità che li aggiunga; armi della dotazione come attacchi (Giavellotti e Arco con gittata e modalità S; Lancia a una e a due mani come due attacchi); Disciplina hobgoblin, Attacco coordinato (+3 non incluso nei danni), Frenesia gnoll, Incitare la Frenesia, Urlo di guerra, Agguato, Protezione opportunista, Sgusciare, Avanzata aggressiva e Urto di Scudo come capacità con `azioni`, `risorsa` e `usi`; Tossina della Zanna come evento separato dal Morso; repertorio chiuso dell'Occhio (Benedizione 3, Comando 3, Dardo Spirituale 3) come capacità, come per la Driade; GS «Elite» (Signore della guerra) e PX non tondi (11, 22, 33, 77) riportati così; Taglia non dedotta dall'ingombro (Mezzogre 2 × 2 Q senza Taglia). Poi il blocco **«Predatori straordinari»** (Worg, Lupo invernale, Segugio infernale, Cane della morte, Cane intermittente, Ragno di fase, Remorhaz giovane, Remorhaz, Peryton, Roc): Soffi (Lupo invernale, Segugio infernale) come capacità da 2 AzP con cadenza R + 3 e PS di Elusione, non attacchi; danno misto del Morso ardente con la prima componente in `danno` e il Fuoco nella nota (una AC); Digestione, presa delle fauci, Inghiottire, Presa e trasporto del Roc, malattia del Cane della morte, veleno e Passaggio di fase del Ragno e Balzo del Cane intermittente come capacità; immunità negli Stati solo per Incendiato (Segugio e Remorhaz), il Gelo e le altre nelle capacità; Worg 2 × 1 Q e Roc 6 × 6 Q fuori dal campo Spazio, con l'ingombro nelle note e il rimando ad A.167 (approvata il 18/10, in implementazione), e nessuna Taglia dedotta dall'ingombro. Poi il blocco **«Popoli delle terre selvagge»** (Bullywug, Centauro, Kenku, Satiro, Lucertoloide, Sciamano lucertoloide, Re o Regina lucertoloide, Quaggoth, Quaggoth Thonot, Orog): Difese = Parata per l'Orog (Schivata in nota) e AR «con scudo» nel campo (Bullywug 2, Lucertoloide 3; senza scudo in nota); Lancia a una e a due mani come due attacchi; armi della dotazione con gittata e modalità S; Nuoto nativo, apnea di 15 minuti (150 Round), Salto del Bullywug, Carica del Centauro, Agguato e Imitazione del Kenku, Impalare del Re e Avanzata aggressiva dell'Orog come capacità; i repertori dello Sciamano lucertoloide (tre incantesimi) e del Quaggoth Thonot (cinque, più Caduta protetta) come capacità con `azioni` e `risorsa` in PM, come per la Driade e l'Occhio di Gruumsh; la forma di Coccodrillo dello Sciamano come capacità sulla stessa scheda (un solo corpo, stesse risorse); immunità negli Stati solo per Avvelenato (Quaggoth e Thonot) e Terrorizzato (Re o Regina); Taglia non dedotta dall'ingombro (Centauro 2 × 2 Q senza Taglia). Poi il blocco **«Fauna delle terre aperte»** (Babbuino, Tasso, Orso nero, Cinghiale, Cervo, Aquila, Falco, Iena, Avvoltoio, Sciacallo): tutti 1 × 1 Q, senza Taglia e senza immunità; Branco (Babbuino, Iena, Avvoltoio, Sciacallo) come capacità passiva con il VA risultante nel testo e il VA base nel campo; Fiuto, Vista acuta e Udito e fiuto come capacità con il +2 a Percezione; Carica delle zanne e Abbattimento del Cinghiale come capacità e Tenacia con `usi` una volta per Scena; volo di Aquila, Falco e Avvoltoio, scavo del Tasso e arrampicata come capacità. Bestiario online rigenerato. **Il catalogo del cap. 8 è completo: 215 creature su 215** (18/10, ultimo blocco «Fauna delle terre aperte»).

## Domande aperte dalla ricognizione del 15 ottobre 2026

- **A.160 — Punti Abilità liberi nel Manuale dei Mostri** (Mostri 0.3, §5.2). **RISOLTA: risposta del 16/10/2026 (refuso), verificata nell’app il 16/10; il manuale 0.9 dice 7.** Il paragrafo dice ancora «5 punti
  Abilità liberi a ogni Grado», mentre la regola approvata è 7 (A.90, decisione 92). Refuso o taratura diversa per
  gli avversari umani? *Nel frattempo:* 7 per tutti.
- **A.161 — GS e PX dei Mostri 0.3 e bestiario dell'app.** **Risposta ricevuta il 16/10/2026 (assegnazione manuale dei PX e calcolatore «PX della partita» nel Tavolo del Direttore): da applicare nel prossimo lotto.** Le schede danno GS (Principiante…Leggenda) e PX per 4
  PG; il bestiario proposto usa i cinque gradi Minore…Molto potente su 7 PG (A.97). Le scale si unificano? Servono
  i PX anche per «Crea nemico»? *Nel frattempo (applicato il 16/10):* campo `gs_px` informativo nelle schede del
  catalogo, mostrato dalla mini-scheda; scale distinte, nessun PX calcolato. Il calcolatore «PX della partita»
  resta il prossimo lotto.
- **A.162 — Oggetti indistruttibili** (Equipaggiamento §10.12, Magia §28.2). **RISOLTA: risposta del 16/10/2026 applicata lo stesso giorno (tre stati dell’Integrità, proprietà esplicita).** Lo Scrigno «non perde PI»: basta
  registrarlo senza PI con una nota, o serve un valore «indistruttibile» riutilizzabile? *Nel frattempo:* nessun
  PI e una nota.
- **A.163 — Schermatura dei Contenitori del Silenzio** (Equipaggiamento §10.13, Magia §28.3). **RISOLTA: precisazione del 16/10/2026 applicata lo stesso giorno (indicazione attiva/inattiva, qualsiasi contenuto).** Serve uno stato
  «chiuso / aperto» con effetto sulla Corruzione, o basta un promemoria? La Corruzione degli oggetti oggi non è
  modellata. *Nel frattempo:* promemoria.
- **A.164 — Morente e i nemici** (A.159). **RISOLTA: risposta del 16/10/2026 applicata lo stesso giorno (Morente anche per i nemici, con le precisazioni).** Vale anche per i nemici della plancia, o per loro resta la morte oltre
  Grave? E le creature senza COS indicata? *Nel frattempo:* nessun contatore per i nemici.

## Domanda aperta dal lotto «Manuale dei Mostri 0.13» del 16 ottobre 2026

- **A.167 — Spazio delle creature non quadrato o maggiore di 3 × 3 Q** (Mostri 0.13, cap. 7 e 8; contraddice
  A.126). **RISOLTA: approvata da Davide il 18/10, applicata il 18/10 (sagome sulla mappa; `docs/sagome-a167-2026-10-18.md`).** Risposta di Davide:
  pedine che rispettano larghezza e lunghezza della scheda (anche rettangolari e oltre 3 × 3 Q: Corazzato 1 × 2,
  Regina Comandante 2 × 3, Incubatrice 3 × 5, Madre 3 × 10), senza arrotondare al quadrato maggiore; posizionamento
  anche a 45°; ingombro, sovrapposizioni e passaggio fra gli ostacoli sulla sagoma ruotata, non sul centro. Taglia,
  spazio occupato e portata degli attacchi sono dati distinti; la Taglia deriva dalla scheda e non si assegna
  «Grande» perché la sagoma contiene un 2 × 2. **Applicato il 18/10:** il campo `spazio` dei
  profili è «1 Q» o «larghezza × lunghezza Q», fino a 12 per lato (`data/formato_nemici.json`, `data/mappa.json` →
  `token.creatura_ingombro_max`); le 17 creature che avevano l'ingombro nelle note ora lo hanno nel campo (note di
  ripiego tolte); la Taglia «Grande» è tolta dove veniva dedotta dall'ingombro (restano Aboleth e le Regine della
  Covata, dove la dice il manuale); la mappa disegna, muove e gira la sagoma vera (rotazione a 45° con ← →, ZoC,
  luce, selezione, posizione iniziale e vista dei giocatori sui quadretti veri). **Non applicato:** la rotazione di
  una pedina quadrata (4 × 4, 6 × 6: un rombo non è una sagoma della scheda) e il disegno del percorso fantasma
  sulla sagoma (usa il rettangolo che la contiene); vedi `docs/sagome-a167-2026-10-18.md`.
  Prima (domanda originale): La A.126 (approvata il 15/10) ammette solo ingombri **quadrati**: 1 × 1 Q, 2 × 2 Q, 3 × 3 Q. Diverse
  schede del Manuale dei Mostri 0.13 danno ingombri **non quadrati o più grandi**: Covata — Corazzato 1 × 2 Q,
  Regina Comandante 2 × 3 Q, Incubatrice 3 × 5 Q, Madre 3 × 10 Q; Bestie — Lupo feroce, Leone e Iena 2 × 1 Q,
  Coccodrillo 3 × 2 Q; nella prima parte del catalogo compaiono anche 2 × 3 Q, 3 × 2 Q e 4 × 4 Q. Che cosa
  vale al tavolo: pedine quadrate (arrotondate al lato maggiore, 2 × 2 o 3 × 3) o pedine rettangolari da
  gestire sulla mappa? *Nel frattempo:* il campo `spazio` resta ai soli valori quadrati della A.126; gli
  ingombri non ammessi sono scritti nelle **note** della creatura con il rimando ad A.167; la taglia resta
  quella del formato dei nemici (Grande solo se l’ingombro contiene 2 × 2 Q, o se il manuale la dice, come per
  le Regine della Covata e l’Aboleth). Nessun valore inventato.

- **A.169 — Abilità del Manuale dei Mostri che non esistono nel catalogo** (Mostri 0.18, cap. 8). **RISOLTA: approvata da Davide il 18/10, applicata il 18/10.** Mischia → Armi da mischia, Lancio → Armi da lancio, Guerra → Armi da guerra, Diplomazia → Oratoria (Driade: Armi da mischia 9, Oratoria 13), valori invariati; «Tiro naturale» e «Attacco a distanza» non sono Abilità né danno Armi da lancio: il VA resta nell'attacco (Avvizzito spinoso, Aghi 10; Treant, Roccia 13; Elementale dell'Acqua, Dardo d'acqua 14; dell'Aria, Dardo d'aria 16); «Prove di FOR 15» dell'Elementale della Terra è la Prova di Forza (FOR 10, +5, valore 10 + 5 = 15, il modificatore non si somma due volte), mostrata a parte dalle Abilità (capacità «Prova di Forza»). Controllate tutte le creature: nessuna Abilità impropria nell'elenco (`tests/mostri-vegetali.test.js`). Domanda originale: Alcune schede
  elencano Abilità con nomi che le 24 del Giocatore non hanno: «Tiro naturale» (Avvizzito spinoso 10, Treant 13),
  «Attacco a distanza» (Elementale dell’Acqua 14, dell’Aria 16), «Prove di FOR» (Elementale della Terra 15).
  «Diplomazia» (Driade 13) è nel Giocatore come «Oratoria per diplomazia e seduzione». Vanno lette come Abilità di
  catalogo (per esempio Armi da lancio per il tiro naturale e per gli attacchi a distanza, Atletica per le Prove
  di FOR) oppure come valori propri della scheda, da usare così come sono? E le abbreviazioni «Mischia», «Lancio»
  e «Guerra» sono Armi da mischia, Armi da lancio e Armi da guerra? *Nel frattempo:* Diplomazia → Oratoria e le
  tre abbreviazioni → i nomi di catalogo; «Tiro naturale», «Attacco a distanza» e «Prove di FOR» restano **nella
  nota** della creatura (nessuna Abilità inventata) e il VA degli attacchi è già in tabella.

## Domanda aperta dal lotto «PX della partita» del 16 ottobre 2026

- **A.168 — Fasce dei Titoli per i PX** (risposta di Davide del 18/10/2026). **RISOLTA: applicata il 18/10** in
  `data/px_partita.json`. Principiante 1–3 ×1, Inesperto 4–7 ×2, Esperto 8–11 ×3, Veterano 12–15 ×4, Eroe 16–19
  ×5, Leggenda 20+ ×6. Sostituiscono le fasce del gestore (Inesperto 4–6, Esperto 7–10, Veterano 11–14, Eroe
  15–18, Leggenda 19–20). Titolo del PG, soglie cumulative di PX e Grado di Sfida dell’avversario restano dati
  distinti. Effetto: i livelli 7, 11, 15 e 19 scendono di un Titolo (fattore −1); gli altri non cambiano.
  **Riassegnazione (18/10, richiesta di Marcello):** il Titolo di una partita dipende dai PX che il PG aveva prima
  di quella assegnazione (`pxPrima`, salvato alla prima assegnazione e riusato nelle correzioni; il Direttore può
  cambiarlo a mano dal menu «Titolo»), così il premio della stessa partita non sposta il PG in una fascia più alta.
- **A.170 — Il resto dei fattori dei PX** (seguito della A.168). **RISOLTA: confermata da Davide il 18/10.** Soglie dei livelli 1–20, limiti e premi degli Atti, correttivo `max(0,5; 1 + 0,1 × (4 − n))`, voti × Titolo con raddoppio solo dei voti nelle partite lunghe, bonus eccezionale × Titolo senza raddoppio, incontri e premi degli Atti senza Titolo né raddoppio, Titolo posseduto all'inizio della partita, nessun fattore per l'equipaggiamento: il calcolatore già li applicava (verificato, `tests/px-partita.test.js`). Unica differenza trovata: «il premio di fine Atto una sola volta per personaggio» non era controllato; ora un avviso (non un blocco) segnala se i giocatori presenti hanno già avuto il premio dello stesso Atto in un'altra partita. Domanda originale: Il Manuale del Direttore §9.3 non è fra i Doc che
  controlliamo e Davide ha confermato solo le fasce dei Titoli. Restano da confermare: (a) le soglie cumulative
  dei livelli 1–20 `[0, 50, 110, 180, 340, 520, 720, 1050, 1410, 1800, 2220, 2820, 3460, 4140, 4860, 5810, 6810,
  7860, 8960, 10340]`; (b) limiti di livello e premi degli Atti (I → 8 / 150, II → 12 / 200, III → 15 / 250, IV →
  17 / 250, V → 19 / 300, VI → 20 / 300); (c) il correttivo per il numero di PG `max(0,5; 1 + 0,1 × (4 − n))`;
  (d) il raddoppio della sola componente voti nelle partite lunghe e il bonus eccezionale × Titolo. *Nel
  frattempo:* valgono i valori del gestore, tutti in `data/px_partita.json` e modificabili dal Direttore.
- **A.172 — Quadretti occupati da una sagoma ruotata** (A.167, 18/10). **RISOLTA: risposta di Davide del
  21/10/2026, applicata il 22/10.** Confermata la regola della metà quadretto, con una distinzione che l'app non
  faceva: *occupazione e portata* si misurano sulla copertura di almeno metà quadretto (e va bene che una 3 × 10
  ruotata risulti occupare 28 Q: «le sue dimensioni fisiche restano invariate; cambia soltanto la
  rappresentazione sulla griglia»); *collisioni con muri, ostacoli e altre pedine* si controllano invece sulla
  **sagoma geometrica effettiva, comprese le parti che coprono meno di metà quadretto** — «la rotazione non deve
  consentire di attraversare un muro con un angolo della pedina». La portata si misura dal quadretto occupato
  più favorevole, mai dal centro, restando valide linea di visuale, coperture e impedimenti: non si può
  scegliere un'origine che permetta di colpire attraverso un ostacolo invalicabile.
- **A.171 — Portata 0 Q degli Sciami** (Manuale dei Mostri 0.23, «Sciami e piccola fauna»). **RISOLTA: risposta
  di Davide del 21/10/2026, applicata il 22/10.** «L'app deve accettare portata 0 Q. Per gli attacchi che
  richiedono lo spazio condiviso, lo Sciame può colpire soltanto un bersaglio con cui condivide almeno un
  quadretto occupato. Registrare direttamente portata 0 Q, così che i bersagli soltanto adiacenti non risultino
  validi per questi attacchi.» Non era l'ipotesi dell'app (1 Q con la condizione in nota): è cambiato il formato.

## Decisione di Marcello del 13 ottobre 2026 (da rivedere con Davide)

- **Ferite «oltre Grave» con i malus di Grave** (Giocatore §5.14). Marcello: «lo stato di Ferite *Oltre* deve
  dare gli stessi malus dello stato *Grave*, perché il PG potrebbe restare in piedi per qualche motivo».
  Applicato il 13/10 in `data/regole.json` → `ferite.oltre_penalita_come: "Grave"` (penalità −8 a VA e Prove
  Salvezza, cumulativa come gli altri gradini): prima «oltre Grave» non dava nessuna penalità. Nessun blocco
  aggiunto: la morte del §5.14 resta un avviso («Oltre Grave di norma è la morte… decide il master»), nel
  riquadro Ferite della scheda e nel promemoria di «Colpito». Si torna indietro mettendo `null` nel dato.
  **Superata il 15/10 sera dalla A.159 e recepita: oltre Grave adesso è Morente, con il contatore di Round
  (blocco del 15 ottobre sera qui sopra). La penalità di Grave resta, ed è quella che Morente mantiene.**
- **A.159 — «Oltre Grave» dà penalità?** (Giocatore §5.14). **RISOLTA: risposta del 14/10/2026 applicata il 15/10 sera (blocco «lotto personaggi» qui sopra). Oltre Grave si entra in Morente, con il contatore di Round pari alla COS.** Il manuale elenca cinque Stati di Ferita con la
  penalità cumulativa e dice che oltre Grave è la morte, senza dire che cosa vale se il personaggio
  sopravvive (Punto Eroe, cure immediate, intervento del Direttore). *Decisione di Marcello del 13/10, «puoi
  rivederla»:* valgono i malus di Grave (−8). Serve una conferma o una regola diversa.

## 19 ottobre 2026 — Equipaggiamento 0.8 §§10.8–10.11: Hachimaki e Tomo nel catalogo (una domanda aperta: A.173)

Nessuna risposta di Davide: il lavoro applica schede già scritte nel manuale (Equipaggiamento 0.8 §10.10 e §10.11, Magia 1.5 §28.1 e §28.4), con la ricerca dei possessori in `docs/hachimaki-tomo-2026-10-19.md`. Le tre regole dello sconto (minimo 1 PM, Tecnica gratuita invariata, nessun cumulo) sono **nel manuale**, con le frasi citate in quel documento; solo l'estensione alle opzioni di costo di Imposizione della Mano Curativa è nostra: **A.173**.

- **Chi li possiede:** nessun PG, nemico, bozza o scontro salvato (ricerca per nomi interi, parziali e storpiati). Il catalogo non assegna nulla a nessuno.
- **Hachimaki della Disciplina Interiore** (§10.10): Grado II, Non comune, SnT 1 (passiva con +1 per il beneficio), nessuna riserva, 0,05 kg, PS Integrità 12, 2 PI, Molto Rara, 1.500 cr indicativi. Il −1 PM vale solo per le Tecniche Interiori personali, con la fascia indossata e sintonizzata, minimo 1 PM per un costo positivo, Tecnica gratuita invariata, nessun cumulo (vale la fonte più favorevole). Si vede nel costo («4 PM della scheda − 1 per Hachimaki»), non è applicato di nascosto.
- **Tomo dei Guardiani** (§10.11): reliquia di campagna; peso, SnT, riserva e Integrità non definiti dal manuale: peso «da definire» (carico parziale), Integrità «da definire» (A.162), `TODO(Davide)` nel dato. Non concede Incantesimi, bonus o riserve.
- **Già nel catalogo:** pergamene (§10.8, A.155), Scrigno (§10.12), Contenitori del Silenzio (§10.13, A.163), CyberArma (§10.9, A.158/A.166).

- **A.173 — Hachimaki della Disciplina Interiore e Tecniche con più costi (Equipaggiamento §10.10, Magia §28.1).** **RISOLTA: risposta di Davide del 21/10/2026, verificata il 22/10 — l'app faceva già esattamente così, nessun dato cambiato.** «La riduzione di 1 PM si applica sul costo dell'uso scelto, ogni volta che si attiva la Tecnica. I costi positivi hanno minimo 1 PM; una Tecnica gratuita resta gratuita. Costo ordinario → costo con Hachimaki: 0 → 0; 1 → 1; 2 → 1; 4 → 3; 10 → 9. I quattro usi di Imposizione della Mano Curativa sono alternative: si sceglie l'effetto e si paga il relativo costo ridotto. Non si applicano più riduzioni allo stesso costo. L'app mostra costo base e costo finale.» Verifica in `tests/a173-hachimaki.test.js`. **Sulla sintonizzazione** Davide va oltre e dà ragione all'app: l'Hachimaki mantiene **SnT 1**, e la regola «artefatti esclusivamente passivi → SnT 0» va dichiarata soggetta alla maggiorazione prevista per i benefici sui PM (0 di base + 1 per la riduzione del costo in PM), da recepire nei paragrafi generali **Armamenti §7.10** e **Magia §24.2**: non è più una contraddizione aperta fra manuali, è una correzione approvata da fare. Magia §24.2 ed Equipaggiamento §10.10 la dicono già; Armamenti §7.10 no (verificato il 22/10 sul testo corrente: dice ancora «sole proprietà passive → SnT 0, qualunque sia la sua potenza»).

## 20 ottobre 2026 — difetti del tablet del 19/10 (nessuna domanda nuova)

Dettagli in `docs/tablet-2026-10-19.md`. Ammalato e le Prove Salvezza: già escluso dalla **A.119** (risposta di Davide, 05/10/2026, decisione 127), verificato con un test; nessuna A.174.

## 20 ottobre 2026 — incantesimi dagli oggetti, incantesimi aggiunti a mano, «Medita»: domande aperte A.174–A.176

Dettagli e regole del manuale con i paragrafi in `docs/incantesimi-medita-2026-10-20.md`. Nessuna risposta di Davide da applicare (controllo del 20/10: manuali invariati, «per-davide.md» del 19/10 senza risposte nuove).

- **A.174 — «Medita» e la ricarica dei cristalli** (Magia, «Meditazione» e sez. 6). *(aperta; chiarimento di Marcello del 20/10)* Non è un’infrazione: «Medita» unisce due azioni lecite — spendere i propri PM per ricaricare il cristallo e recuperarli meditando — con tutti i costi di entrambe. **Nel frattempo** mostra il conto (recupero nei limiti delle ore giornaliere, rapporto di conversione dai Talenti, PM spesi, PM entrati nel cristallo, 1 AzP) e lo applica dopo la conferma; l’Addestramento Taumaturgo, il contatto e la sintonizzazione mancanti sono un avviso con «Procedi comunque», registrato; da due gruppi la conversione non si applica finché non si indica l’esito della Prova di Potere; i PM recuperati si versano nel cristallo man mano, anche quelli oltre il massimo personale.
- **A.175 — Guanti da Combattimento Mistico e incantesimo infuso** (Magia §26.6.2, Armamenti §7.24). *(aperta)* I manuali non dicono da quale Incantesimo derivi la loro proprietà attiva. **Nel frattempo** l'attivazione (3 PM, 1 AzP, 5 RND) sta nello stesso elenco degli incantesimi dagli oggetti, senza scheda di Incantesimo.
- **A.176 — Incantesimi aggiunti a mano.** *(aperta)* Se contano come «conosciuti» per gli altri usi e come si lancia senza accesso alla magia. **Nel frattempo** fuori dalle quote e dai liberi, non tolti dal passaggio di livello, validi per infondere un Consumabile, lanciati con la scala di Potere del Taumaturgo con avviso di livello.
- **A.177 — Una modifica offline fatta dopo la fine della sessione conta?** (21/10/2026, quarta parte della pipeline dei salvataggi). *(aperta)* Un giocatore può continuare a toccare la sua scheda offline anche dopo che il tavolo si è sciolto (per esempio a casa, nei giorni dopo), e quella modifica arriva comunque al Direttore al primo collegamento, come se fosse successa durante la sessione. **Nel frattempo** il giornale non distingue: ogni operazione accodata offline si somma (o va in conflitto) al rientro, qualunque sia il momento in cui è stata fatta; non c'è un taglio per «fine sessione». Se Davide vuole un taglio (per esempio: le modifiche di un tablet vanno scartate, o segnalate a parte, se arrivano dopo che lui ha chiuso il Tavolo), è una regola da aggiungere alla schermata di rientro (parte D, non ancora fatta).
- **A.178 — I costi di Imposizione della Mano Curativa: vale la regola o la tabella?** (22/10/2026, seguito della A.173). **RECEPITA il 22/10, in attesa di conferma: non è un blocco.** La risposta A.173 del 21/10 elenca i costi «0 → 0; 1 → 1; 2 → 1; 4 → 3; 10 → 9»: sono i quattro usi della Tecnica come stanno nel **Giocatore 0.48**. Il **Giocatore 0.49**, pubblicato lo stesso 21 ottobre cinque ore dopo la risposta, porta la tabella a **1 / 2 / 2 / 4 PM**, e con l'Hachimaki i numeri diventano **1 / 1 / 1 / 3**. La regola non cambia (−1 PM sull'uso scelto, minimo 1, gratuita resta gratuita, nessun cumulo): cambiano i costi a cui si applica. **L'app segue l'ultima versione del manuale**, quindi i dati sono alla 0.49 e l'Hachimaki dà 1 / 1 / 1 / 3, calcolati dalla regola e non da una tabella scritta a mano. Resta da confermare che la tabella della A.173 fosse l'esempio sui costi di allora e non una decisione sui numeri. Recepito insieme il limite nuovo (riduzione della Ferita una sola volta ogni 24 ore per beneficiario, condiviso con Guarigione): l'app lo ricorda, non lo conta.
- **A.179 — Il §5.13 della 0.49 supera la decisione A.48 sull'AR delle Tecniche?** (22/10/2026). *(RISOLTA il 25/10/2026: vedi in fondo)* La **decisione 41** di questo documento (risposta A.48 di Davide, 29/09) fissa «Aura di Resistenza +1 AR magica per 3 Round; Pelle di Rinoceronte +1 non magica solo contro il ravvicinato, 3 Round. Insieme: +3 contro il ravvicinato, +2 contro il resto, +2 magica». Il **§5.13 del Giocatore 0.49** dice invece: Aura di Resistenza **+2 AR magica**, durata **5 Round**, Pelle di Rinoceronte 5 Round, «insieme concedono **+4** contro il Ravvicinato Naturale o Magico, **+3** contro gli altri danni Naturali o Magici e **+3** contro l'Etereo». **L'app ha seguito il manuale** (è più recente) e **la decisione 41 non è stata riscritta**: resta il verbale di quello che Davide approvò allora. Domanda: si conferma che la A.48 è superata su questi numeri dal §5.13 della 0.49, o i valori approvati valevano apposta e il manuale va corretto?

## 20 ottobre 2026, sera — pipeline dei salvataggi, prima parte: «un originale solo» (nessuna domanda nuova)

Lavoro tecnico deciso con Marcello il 20/10, senza regole del manuale in gioco: niente da chiedere a Davide (le domande restano A.171, A.172 e A.174–A.176). Mappa completa in `docs/personaggi-pipeline-2026-10-20.md`.

- **L'id stabile del personaggio è il `pg`** che ogni file porta dalla nascita: i 26 file di `personaggi/` sono 7 personaggi. Ogni salvataggio scrive `versione_salvataggio` (contatore), `aggiornato_il` e `aggiornato_da` (giocatore, master, px); la copia di prima va in `personaggi/storico/<id>/`, che nessun elenco mostra.
- **Un personaggio una volta sola** negli elenchi (`ultimiPerPg`): il menu dei PX mostrava tre o quattro copie di ogni PG, ora ne mostra una.
- **Si salva a ogni modifica** (400 ms, e subito quando la pagina si chiude o si nasconde): spegnere il server non perde più niente.
- **«Apri» e «Modifica master»** su ogni riga dell'elenco dei personaggi, senza passare dalle mini-schede di uno scontro.
- **Fermato:** rinominare i file in `personaggi/<id>.json`. Il nome del file è oggi la chiave con cui i PG sono scritti dentro `tavolo/sessione.json`, gli scontri (anche archiviati), le scene e i veicoli: rinominare romperebbe quei riferimenti. Va disaccoppiata prima la chiave del tavolo; il documento spiega come.

## 20 ottobre 2026, sera — chi tiene l'originale dei personaggi (nessuna domanda nuova)

Chiarimento di Marcello: i personaggi veri stanno sul PC di Davide; le altre installazioni sono copie di lavoro. Niente da chiedere a Davide (restano aperte A.171, A.172 e A.174–A.176). Dettagli in `docs/personaggi-pipeline-2026-10-20.md`.

- **Marcatore `COPIA-DI-LAVORO.txt`:** dove c'è, una riga in cima a ogni pagina lo dice (scheda, Tavolo, plancia, mappa, tablet). Sul PC del Direttore non compare niente. Non è tracciato da git.
- **Prima di sovrascrivere** (ripristino, salvataggio caricato) si dice da dove arrivano i dati; da una copia di lavoro verso l'originale serve la conferma scritta `SOVRASCRIVI`.
- **Il rapporto della pulizia guarda dentro i file** (livello, PX, PV, PM, oggetti, crediti, calendario di gioco, Ferite, Affaticamento, Stati), non solo la data: dove i segni non concordano dichiara un **caso dubbio** e non sceglie. Per Davide c'è `distribuzione\4_controlla_personaggi.bat`, che stampa il rapporto, lo scrive in un file di testo e chiede «SI» solo alla fine.

## 21 ottobre 2026 — il tablet è una vista, non un proprietario: seconda parte della pipeline (nessuna domanda nuova)

Lavoro tecnico deciso con Marcello il 21/10, senza regole del manuale in gioco: niente da chiedere a Davide (restano aperte A.171, A.172 e A.174–A.176). Mappa completa in `docs/personaggi-pipeline-2026-10-20.md` (sezione aggiunta in coda).

- **Il personaggio arriva sempre dal server:** l'elenco è quello di `GET /api/personaggi` (già deduplicato per `pg`, parte 1); aprire un personaggio da un tablet lo porta nel browser come prima, ma non è più «l'originale» — lo protegge solo il controllo di versione del server (già esistente, basato sulla revisione del file).
- **Ogni tablet (dispositivo) sceglie il suo personaggio una volta**, e da lì in avanti può scrivere solo quello: l'abbinamento sta in `tavolo/dispositivi.json` (`src/dispositivi.js`), un identificativo generato dal browser stesso (mai dal personaggio). Il server rifiuta (403) una scrittura dichiarata «giocatore» verso un personaggio che non è quello scelto da quel dispositivo; il PC del Direttore non è mai soggetto al controllo. L'abbinamento giocatore–PG del pannello PX (`px/px.json`) resta il suo: non se ne è creato un secondo, sono due cose diverse (quel pannello traccia i PX per nome del giocatore, questo traccia quale tablet scrive quale file).
- **Riga di stato su ogni pagina del tablet** (non sul PC del Direttore): «collegato · Aiko · aggiornata 21:14» o «offline da 3 minuti · stai vedendo una copia · non puoi modificare». Il controllo gira ogni 15 secondi e quando il tablet torna in primo piano. Offline, o guardando un personaggio che non è il proprio, i comandi che modificano si spengono (un controllo largo sull'intera scheda, non comando per comando: **temporaneo**, il prossimo lotto — offline con il giornale delle operazioni e la schermata di rientro — lo sostituisce con qualcosa di più preciso).
- **Il messaggio del conflitto di versione** è leggibile: «"Aiko" è stata modificata da il Direttore un minuto fa. Ricarica e riprova.» (riquadro già esistente «Il master ha aggiornato», con «Aggiorna» e «Tieni la mia»: non sovrascrive, non fonde, non inventa).
- **Non toccato in questo lotto** (fuori perimetro, segnalato nel riepilogo): uno sforamento della tabella delle Caratteristiche in «Modifica master» a 820–912 px, trovato dalla rete di sicurezza del lotto precedente mentre si provava questo — stesso meccanismo («min-width: auto»), elemento diverso.

## 21 ottobre 2026, pomeriggio — le code dell'originale (nessuna domanda nuova)

Quattro cose rimaste aperte dai due lotti precedenti, chiuse prima dell'offline e del rientro. Lavoro tecnico: niente da chiedere a Davide (restano A.171, A.172 e A.174–A.176). Dettagli in `docs/personaggi-pipeline-2026-10-20.md`.

- **Il server vince sempre:** aprendo un personaggio, se la cartella è cambiata vince sempre lei, anche scartando una modifica del browser non ancora scritta (prima vinceva «il più recente»: era il principio paritario da cui si esce).
- **«Tablet e personaggi scelti»** nel Tavolo del Master, dentro «Collega i giocatori»: chi è collegato, a quale personaggio, da quanto tempo si è fatto vivo; si riassegna o si stacca da lì, senza riga di comando.
- **Il pannello PX usa l'identificativo stabile del personaggio**, non più il nome del file: un livello o un nuovo nome non stacca più l'abbinamento. La migrazione di quello che c'era prima è andata a buon fine per tutte le righe con un PG riconoscibile; le righe che non si risolvono (il file non è più nell'elenco) sono segnalate, non indovinate.
- **Chiuso lo sforamento** della tabella delle Caratteristiche in «Modifica master» a 820–912 px (stesso «min-width: auto» del resto): rigirata la rete di sicurezza del lotto «condizioni attive» (112 combinazioni), pulita ovunque.

## 21 ottobre 2026, pomeriggio — si può modificare offline, e al rientro Davide approva: quarta parte (una domanda nuova, A.177)

Lavoro tecnico deciso con Marcello il 21/10: niente di nuovo da chiedere a Davide sulle regole del manuale (restano A.171–A.176), salvo una domanda sul funzionamento del tavolo stesso (A.177, sopra). Mappa completa in `docs/personaggi-pipeline-2026-10-20.md` (sezione aggiunta in coda). **Fermato dopo il giornale e la coda, con il permesso esplicito di Marcello**: la schermata di rientro sul PC del Direttore (parte D) resta per il prossimo lotto.

- **Tolta la misura temporanea del lotto precedente:** offline non spegne più i comandi. Un tablet senza connessione scrive in un giornale locale di operazioni (`src/giornale.js`), non più nel vuoto.
- **Le operazioni sono di due specie:** quelle che si sommano a quello che è successo nel frattempo (un numero che cambia, un elemento aggiunto o tolto a un elenco) non sono mai un conflitto; quelle che sostituiscono un valore intero (una nota, una scelta) lo sono solo se anche il server è cambiato nel frattempo per lo stesso valore.
- **La fascia di stato** dice «offline da {tempo} · N modifiche in attesa · le vedrà il Direttore quando torni collegato», con «Vedi la coda» per togliere un tocco sbagliato prima che arrivi.
- **Al rientro**, il server applica subito le variazioni e le assegnazioni non in conflitto (idempotente: ripresentare lo stesso giornale non duplica nulla) e mette da parte i conflitti veri in `tavolo/rientro.json`, in attesa della schermata del prossimo lotto.
- **Non fatto:** la schermata di rientro sul PC del Direttore (approva/scarta, la domanda per ogni conflitto con le due versioni).

## 22 ottobre 2026 — la classificazione dei campi e la schermata di rientro: pipeline chiusa (nessuna domanda nuova)

Lavoro tecnico deciso con Marcello il 22/10: niente da chiedere a Davide sulle regole del manuale (restano A.171–A.176, più A.177 sul funzionamento del tavolo). Il documento che descrive la pipeline **com'è adesso** — dove vive un personaggio, chi lo scrive, che cosa succede offline, che cosa vede il Direttore — è la prima parte di `docs/personaggi-pipeline-2026-10-20.md`.

- **Rovesciato il default della classificazione dei campi.** Fino a ieri ogni numero era una somma, salvo due eccezioni: sbagliato nella direzione pericolosa. FOR, un gradino di Ferita, i punti di un'Abilità, il Round sono numeri ma non sono contatori; portarli da un valore a un altro è una sostituzione, non una variazione da sommare. Adesso **si somma solo ciò che è dichiarato contatore** (PV, PM, Punti Eroe, Distintivi, crediti, munizioni, PM dei contenitori, PI, riserve dei NEC, cartucce degli iniettori) **e tutto il resto si assegna**: sbagliare così costa una domanda in più al Direttore, sbagliare nell'altro verso produce una Caratteristica falsa su una scheda che resta plausibile. Un campo numerico nuovo non classificato fa fallire un test.
- **Una modifica dentro un elenco non sparisce più in silenzio:** una nota del calendario riscritta, la quantità di un oggetto, i PI di un veicolo. Prima non erano né un'aggiunta né una rimozione, quindi si perdevano; ora sono una sostituzione di quell'elemento, e vanno in conflitto se anche il Direttore l'ha toccato.
- **Niente si applica prima della conferma.** Quello che un tablet ha fatto offline resta in attesa sul PC del Direttore: il personaggio non cambia di un punto finché lui non risponde.
- **La schermata «Rientro dei tablet»** (sul suo PC, mai altrove): si apre da sé solo quando c'è qualcosa in attesa — a tavolo normale, con i tablet collegati, Davide non vede niente. Elenco in italiano personaggio per personaggio e in ordine di ora («−5 PV (21:40)»), approva o scarta a riga o tutte insieme, e per i conflitti veri le due versioni affiancate con la scelta esplicita. **Chiudere non è scartare**: quello che non decide resta in attesa e si ripresenta, anche dopo un riavvio. Quando risponde, il tablet se ne accorge, svuota le righe decise, dice al giocatore che cosa è passato e che cosa no, e la sua scheda si riallinea a quello che il Direttore ha deciso.
- **Due difetti trovati dalla prova nel browser** (con i test che li fermano): la coda del tablet si riempiva con un identificativo e si leggeva con un altro, quindi non sarebbe mai partita; e al rientro la scrittura normale riprendeva, mandando tutto lo stato locale e scavalcando l'approvazione. Ora un tablet scrive il file solo quando è collegato **e** non ha niente in attesa.

## 22 ottobre 2026 — A.171, A.172 e A.173 applicate (una domanda nuova: A.178)

Tre risposte di Davide del 21 ottobre, sezione 7 del Doc «per-davide.md». Le tre voci passano fra le **Risolte** (sopra). Diff dei manuali del giorno in `docs/diff-manuali-2026-10-22.md`; domande aperte: A.174–A.177 e la nuova A.178.

- **A.171 — gli Sciami hanno portata 0 Q.** Il formato dei dati l'accetta (`portata_q` da 0 in su; una portata negativa resta un errore) e i sei Sciami ce l'hanno davvero, senza più la nota di ripiego. Portata 0 vuol dire «solo nello spazio condiviso»: un bersaglio con cui si condivide almeno un quadretto occupato. Un bersaglio soltanto adiacente non è valido, e il pannello d'attacco lo dice con parole sue («serve lo spazio condiviso: qui la portata è 0 Q») invece di proporre un attacco impossibile. L'app avvisa, non blocca.
- **A.172 — due criteri diversi, che l'app confondeva in un calcolo solo.** *Occupazione e portata*: un quadretto conta quando la sagoma ne copre almeno metà, e va bene che una 3 × 10 ruotata risulti occupare 28 Q invece di 30. *Collisioni con muri, ostacoli e altre pedine*: la sagoma geometrica effettiva, comprese le parti che coprono meno di metà quadretto — «la rotazione non deve consentire di attraversare un muro con un angolo della pedina». Fino al 21/10 tutti e due usavano il primo criterio, e un angolo entrava nel muro senza che nessuno al tavolo se ne accorgesse. La portata si misura dal quadretto occupato più favorevole, mai dal centro, ma linea di visuale, coperture e impedimenti restano: non si colpisce attraverso un ostacolo invalicabile.
- **A.173 — l'Hachimaki: confermato, niente da cambiare.** Verificato che l'app faccia esattamente come dice Davide: riduzione di 1 PM sul costo dell'**uso scelto** (i quattro usi di Imposizione della Mano Curativa sono alternative), minimo 1 PM sui costi positivi, gratuita resta gratuita, nessun cumulo, costo base e costo finale sempre visibili. Nessun dato toccato. Sulla **sintonizzazione** Davide dà ragione all'app e va oltre: l'Hachimaki tiene SnT 1, e la regola «artefatti solo passivi → SnT 0» va dichiarata soggetta alla maggiorazione per i benefici sui PM. Non è più una contraddizione aperta fra manuali: è una **correzione approvata**, da fare nei paragrafi generali Armamenti §7.10 e Magia §24.2 (Magia ed Equipaggiamento la dicono già; Armamenti no).
- **Trovato strada facendo, non applicato:** il Manuale del Giocatore è passato alla 0.49 il 21/10 alle 12:08, cioè dopo le risposte delle 07:02, e riequilibra 11 Tecniche Interiori su 28, il recupero della Meditazione e l'AR dell'Aura di Resistenza (+1 → +2 magica). Fra queste, la tabella di Imposizione della Mano Curativa passa a 1 / 2 / 2 / 4 PM: da qui la domanda **A.178**. È un lotto a parte, con l'elenco puntuale in `docs/diff-manuali-2026-10-22.md`.

## 22 ottobre 2026, pomeriggio — Manuale del Giocatore 0.49 recepito (una domanda nuova: A.179)

Vale la regola di sempre: **l'app segue l'ultima versione del manuale**. La 0.49 è del 21/10 ed è uscita cinque ore dopo le risposte di Davide dello stesso giorno; dove i due si sovrappongono vale il manuale. Ricontrollati tutti i Doc su Drive prima di cominciare: **nessuna 0.50**, nessun altro manuale cambiato (Magia 1.6, Armamenti 0.64, Equipaggiamento 0.8, Mostri 0.3, E&L del 15/10 — tutti invariati), e nessuna risposta nuova nella sezione 7 del Doc. Dettaglio in `docs/diff-manuali-2026-10-22.md`.

- **Undici Tecniche Interiori su 28 riequilibrate:** Aura di Resistenza 3 PM / 5 Round, Salto della Tigre 4 PM, Pelle di Rinoceronte 4 PM / 5 Round, Vipera dal Cappuccio 5 PM, Passo dell'Ombra 5 Round, Corsa di Nomura 5 Round, Illusione Lunare 3 PM / 5 Round, Mani di Yorama 3 PM, Radici della Montagna 2 PM / 5 Round, Onda Interiore 3 PM, Corpo Infrangibile 3 PM. I valori sono stati **letti dalle schede del manuale**, non ricopiati: una prova rilegge il manuale scheda per scheda e confronta costo e durata di tutte e 28.
- **Imposizione della Mano Curativa:** la tabella dei quattro usi passa da 1 / 2 / 4 / 10 PM a **1 / 2 / 2 / 4**. Con l'Hachimaki indossato e sintonizzato i costi diventano **1 / 1 / 1 / 3**, e **escono dal calcolo**: la regola (−1 PM sull'uso scelto, minimo 1 sui costi positivi) si applica ai costi che la scheda ha in quel momento. Nel codice non c'è nessuna tabella di costi ridotti scritta a mano, e nemmeno nei test: controllato apposta, perché era il difetto da cercare.
- **Limite nuovo:** la riduzione della Ferita è consentita una sola volta ogni 24 ore per beneficiario, condiviso con Guarigione, e una nuova Ferita non lo azzera. L'app lo **ricorda** come promemoria della Tecnica: non lo conta, perché è un limite che tiene il tavolo (e vale anche per capacità che l'app non traccia).
- **Meditazione Profonda:** il recupero per ora completa passa da «3 PV, 2 PM e 1 punto di recupero dell'Affaticamento» a «**1d6 + Mod COS PV (minimo 1, come nel Riposo breve), 3 PM e 2 punti di recupero dell'Affaticamento**». Aggiornati il testo della Tecnica, il promemoria e la riga breve che la tab Poteri stampa. Resta un recupero **informativo**: l'app non lo applica da sola, come prima.
- **Aura di Resistenza: +1 → +2 AR magica**, durata 5 Round (anche Pelle di Rinoceronte passa a 5 Round). I totali cumulati del §5.13 (+4 / +3 / +3) l'app li somma, non li tiene scritti.
- **Visione del Vero:** effetto nuovo, **+5 alle PS Magia** espressamente previste per riconoscere illusioni visive, accanto al +5 a Percezione che aveva già. (Nella ricognizione di stamattina questa Tecnica era stata chiamata «Rivelare l'Inganno», che non esiste: errore mio, corretto.)
- **Trovato applicando:** i campi di testo `costo`, `azione`, `bersaglio` e `durata` di ogni Tecnica — quelli che la tab Poteri stampa nella riga di consultazione — erano rimasti alla 0.48 mentre i numeri erano già passati alla 0.49. La scheda avrebbe scritto «4 PM» accanto a un costo di 3. Quindici campi allineati, e ora una prova impedisce che testo e numeri si separino di nuovo.
- **I personaggi già esistenti non vanno migrati:** nel file di un PG le Tecniche sono solo identificativi, e costi, durate ed effetti si leggono dal catalogo a ogni calcolo. Cambiando il catalogo si aggiornano da soli, anche i PG salvati con la 0.45 (verificato su Aiko Tenzan, file del 02/10). Nessun personaggio reale è stato aperto né scritto.
- **Una decisione approvata che il manuale supera:** la decisione 41 (A.48) fissava Aura +1 AR magica / 3 Round e i cumulati +3 / +2 / +2. La decisione **non è stata riscritta** — è il verbale di quello che Davide approvò il 29/09 — e la differenza è la domanda **A.179**.

## 25 ottobre 2026 — prova al tavolo del 24/10 (una domanda nuova: A.180)

Nessuna risposta di Davide da applicare in questa sessione. Correzioni da difetti trovati al tavolo (`docs/personaggi-pipeline-2026-10-20.md`, «Prova al tavolo del 24/10»): conflitto con la coda a due scelte vere, fascia «Rientro dei tablet» su ogni pagina, una modifica = una voce, configurazione ntfy fuori dalla cartella dell'app.

- **A.180 — Cosa deve vedere il tablet finché il Direttore non ha deciso?** (25/10/2026). *(RISOLTA il 25/10/2026: vedi in fondo)* Oggi, con modifiche offline in attesa, la scheda del tablet mostra la versione del server («Vedi la scheda del Direttore») e le modifiche restano in coda: coerente con «niente si applica prima della conferma», ma il giocatore non vede più ciò che ha scritto. L'alternativa è mostrare la sua versione con un segno «in attesa». Seconda parte: una modifica già arrivata al Direttore può essere ritirata dal giocatore (oggi sì, con «Scarta»)? Scelta provvisoria: server vince, ritiro permesso.

## 25 ottobre 2026, sera — pannello «PX della partita» dopo la prova di Davide del 24/10

Nessuna domanda nuova per Davide: sono correzioni e una precisazione già approvata. Dettaglio prima/dopo in `docs/diff-px-pannello-2026-10-25.md`.

- **Salvataggio** (difetto): il giro del Tavolo, ogni 3 secondi, sostituiva l'archivio in memoria con la copia del server e la «migrazione» dei giocatori scriveva la copia appena letta sopra quanto digitato; i campi della pagina, che tenevano in mano gli oggetti di prima, scrivevano in oggetti orfani. Ora un archivio solo (`src/px-archivio.js`): salvataggio dopo una pausa, una richiesta alla volta, alla chiusura della pagina, con la riga «Salvato ora» e una copia storica sul server prima di ogni scrittura (`px/storico/`, 60 copie). I dati registrati a mano il 24/10 non sono stati toccati.
- **Voto base** (richiesta di Davide): le tre categorie partono a **3** (`data/px_partita.json` → `voti.default`, validato); si cambiano dove serve. Le partite già create restano com'erano.
- **PX degli incontri** (difetto): il campo non c'era — «+ Incontro a mano» creava un incontro senza nemici, a 0 PX. Ora «PX dell'incontro (per 4 PG)» per ogni incontro, oppure i nemici con PX, quantità e principale; il correttivo per i presenti (`correttivo_pg`) si applica uguale.
- **Premio di fine Atto per Atto** (precisazione alla **A.170**, già approvata): è dell'Atto, non della partita. Si dispone giocatore per giocatore (`partita.premiAtto`), anche a chi è assente da quella partita (da assente prende solo il premio); il vecchio interruttore unico vale ancora per i presenti. La traccia per Atto (ricevuto / disposto in bozza, in quale partita) si ricava da tutte le partite e si vede da qualunque partita e nell'Archivio; l'avviso «già dato» vale per Atto e per giocatore. Un premio da assente non conta come partita giocata nel riepilogo.
- **Avviso di passaggio di livello** (richiesta): chi con l'assegnazione supera la soglia del livello successivo (`soglie_px`, A.170) è segnalato nella riga, nella conferma di «Assegna» e dopo; solo un avviso, non blocca né cambia nulla, e dice se l'Atto frena il livello.
- **PX riservati al Direttore** (richiesta): `scelte.puntiEsperienza` era un'«assegnazione dichiarata» del giornale (lotto 114) e quindi un tablet poteva accodarla e un salvataggio normale poteva scriverla. Ora: nessuna operazione nasce da un tablet (`NON_ACCODABILI` in `src/giornale.js`), una che arriva lo stesso è scartata dal server, il server tiene i PX del disco in ogni scrittura che non viene dal PC del Direttore (`proteggiPuntiEsperienza`), e la scheda del tablet li mostra in sola lettura.

## 25 ottobre 2026 — Talenti, Specializzazioni e Maestrie: regola di precedenza (domande nuove: A.181–A.185)

**Regola di precedenza.** Davide ha riscritto i Talenti, ora divisi in Talenti Liberi, Maestrie e Specializzazioni
(`docs/Talenti-nuovi/SIMPLY_RPG_Proposta_Talenti_Specializzazioni_Maestrie_v1.0.pdf`, v1.0 del 7/10/2026). **Sui Talenti
quel file sovrascrive il Manuale del Giocatore**, finché Davide non incolla lo stesso testo nel manuale (riferito da
Marcello il 25/10). Dove i due differiscono vale il file; dove il file non riscrive una scheda, vale la scheda del
manuale. Nessun lotto futuro deve riportare l'app al §8 del manuale; quando il manuale sarà aggiornato, se ne controlla
la coincidenza con il file (`docs/manuali-drive.md`, «Regola di precedenza: Talenti»).

**Fra le fonti:** questo documento resta sopra sia il manuale sia il file. La **decisione 139 (A.135, 4 cartucce con
Ricarica Migliorata)** contraddice la Ricarica Esperta del file («fino a tre»): non è cambiata, e la scelta è chiesta
nella A.182.

Nessun dato applicato: è una ricognizione (`docs/talenti-nuovi-ricognizione-2026-10-25.md`).

- **A.181 — Il file sui Talenti è adottato?** *(RISOLTA il 25/10/2026: vedi in fondo)* Il PDF dice ancora «proposta, da discutere prima
  dell'eventuale adozione». Si conferma che la versione 1.0 è definitiva e vale da lunedì 26/10?
- **A.182 — Ricarica Esperta: «fino a tre» munizioni (file) o 2/4 cartucce per AzP (A.135)?** *(RISOLTA il 25/10/2026: vedi in fondo)* Anche per
  l'operazione gratuita per Round.
- **A.183 — Conversione dei PG esistenti.** *(RISOLTA il 25/10/2026: vedi in fondo)* (a) Prerequisiti in ordine di livello (la Maestria del 2° non
  può richiedere un Talento del 3°) o tutto insieme al livello attuale? (b) La Specializzazione del 1° dall'elenco della
  prima Classe e quella del 4° dall'elenco della Classe del Grado II?
- **A.184 — Incantesimi e Tecniche legati a un Talento tolto.** *(RISOLTA il 25/10/2026: vedi in fondo)* Restano se il Talento si riprende, si perdono
  se no, si riscelgono?
- **A.185 — Specializzazione del 1° livello nella creazione.** *(RISOLTA il 25/10/2026: vedi in fondo)* In quale fase del §2.0, e per i Taumaturghi
  già con le nove di Potere?

## 25 ottobre 2026, sera — Talenti v1.0 nell'app: dati e motore (lotto 1, branch `talenti-nuovi`)

Applicato sul branch `talenti-nuovi` (non in `main`: il PC di Davide resta com'è finché il passaggio non è completo).
Dettaglio in `docs/diff-talenti-2026-10-25.md`. Nessuna domanda nuova: restano aperte A.181–A.185.

- **Catalogo**: 39 Talenti Liberi, 72 Maestrie, 86 Specializzazioni (con Sport), elenchi delle 25 Classi dal file del
  7/10; le voci accorpate o cambiate restano come «superate» per i personaggi salvati prima.
- **Progressione**: Talenti Liberi 3…19, Maestrie 2/6/10/14/18, Specializzazioni a ogni Grado dall'elenco della Classe
  aumentata, per i personaggi con `scelte.regimeTalenti = 2`; gli altri restano con i Talenti di prima, identici.
- **Ricarica Esperta (A.182, aperta)**: finché Davide non risponde vale la **decisione 139** (A.135): 4 cartucce per
  operazione a inserimento con il Talento, 2 senza. Il «fino a tre» del file non è applicato; lo dice la scheda del
  Talento.

## 25 ottobre 2026, notte — Talenti v1.0: scelta guidata e passaggio dei PG (lotto 2)

Dettaglio in `docs/diff-talenti-lotto2-2026-10-25.md`. Nessuna domanda nuova. Le aperte restano con il loro «nel
frattempo»:

- **A.181** (adozione del file): nel frattempo vale il file v1.0 (regola di precedenza del 25/10).
- **A.182** (Ricarica Esperta): nel frattempo 4 cartucce, decisione 139.
- **A.183** (ordine dei prerequisiti nei PG esistenti): nel frattempo **ordine di livello**, come per un PG nuovo; il
  Direttore può forzare da «Modifica master» (Dimitri: Ritualista Maggiore va al 6°, oppure si forza al 2°).
- **A.184** (Tecniche e incantesimi legati a un Talento tolto): nel frattempo **non si toccano**; la scheda avvisa
  «Tecniche conosciute N, ammesse M» e decide il Direttore (Oshi: riprendendo Risorse Interiori l'avviso sparisce).
- **A.185** (Specializzazione del 1° livello): nel frattempo si sceglie **subito dopo la Classe**.

Scelte di funzionamento (non regole): il giocatore sceglie solo opzioni ammesse; il Direttore può forzare (resta nel
registro) e chiudere le scelte; senza connessione non si sceglie; il passaggio si fa con
`distribuzione\5_passa_ai_talenti_nuovi.bat` e si annulla con lo stesso programma.

## 25 ottobre 2026, notte — Un ingresso solo: `Mutant.bat` e basta

Nessuna regola di gioco cambia e nessuna domanda nuova per Davide. Dettaglio in
`docs/diff-ingresso-unico-2026-10-25.md`; la pagina per chi usa Mutant è `docs/come-si-usa-mutant.md`.

- Tutto si fa dal menu di `Mutant.bat`: il passaggio ai Talenti nuovi è la **voce 7** e si annulla con la **voce 8**
  (prima erano `distribuzione\5_passa_ai_talenti_nuovi.bat` e la sua risposta «RIPRISTINA», qui sopra); il controllo
  dei file dei PG è la voce 6. I `.bat` separati non ci sono più.
- Il ruolo del PC si sceglie una volta (PC del Direttore o copia di prova); sulle copie l'app mostra una fascia, sul PC
  del Direttore nessuna.
- La sequenza di lunedì per Davide è nel pacchetto `docs/pacchetto-per-davide-2026-10-25-ingresso-unico.md` (sezione 8),
  al posto di quella del lotto 2 dei Talenti.

## 25 ottobre 2026, sera — Talenti v1.0: la scelta nel riquadro «Da scegliere»

Nessuna regola nuova e nessuna domanda nuova per Davide (niente A.186: ogni scelta che un Talento apre è spiegata dalle
regole). Dettaglio in `docs/diff-talenti-scelta-2026-10-25.md`.

- Ogni opzione dice che cosa fa, la categoria, i requisiti e le scelte che apre; «Dettagli» apre il testo completo del
  catalogo (cioè del manuale; per le voci nuove o cambiate, del file del 7/10). Due righe brevi sono riassunte dal testo
  della scheda: Arti Marziali Migliorate e Sport.
- Le scelte aperte da un Talento (gli Incantesimi di Usufruitore di Magia e di Incrementare Incantesimi, le Tecniche di
  Risorse Interiori e di Tecniche Interiori Supplementari) si fanno nel riquadro, subito dopo il Talento o più tardi.
  Si registrano nel livello del Talento, come in «Sali di livello». Caratteristica, Salvezza, disciplina di Sport e lingue
  di Poliglotta si chiedono insieme al Talento.
- A.184 (aperta), nel frattempo: le Tecniche e gli Incantesimi rimasti da un Talento tolto nel passaggio contano quando il
  giocatore riprende quel Talento (Oshi riprende Risorse Interiori: le sue tre Tecniche restano e non se ne scelgono altre).
  Se il Talento non si riprende, restano come prima e decide il Direttore.
- Non aprono scelte: Potenziale Mistico Migliorato («non concede nuovi Incantesimi») e Ritualista Minore e Maggiore (le
  procedure dei Rituali si apprendono una per una).

## 25 ottobre 2026, sera tardi — Il passaggio ai Talenti nuovi sull'installazione vera

Nessuna regola nuova e nessuna domanda per Davide. Diagnosi e correzioni in `docs/diagnosi-passaggio-talenti-2026-10-25.md`.

- Quale file di un personaggio è «l'attuale» lo dice una funzione sola (`src/cartella.js → fileAttuale`), per l'app, il
  server e il menu: conta quando il server ha scritto il file (`aggiornato_il`), che resta uguale dopo uno zip e un
  ripristino.
- La voce 7 passa ogni personaggio una volta (il suo file attuale) e, se sono già tutti passati, non fa niente; la voce 8
  torna dallo zip più recente che ha davvero i Talenti di prima.
- Le voci 7 e 8 finiscono con il controllo sul server, come lo vede l'app («Controllato sul server: 7 personaggi su 7 con
  i Talenti nuovi»), e scrivono «fatto» solo se torna. Voce nuova C «Controlla lo stato», anche in `stato-mutant.txt`.

## 25 ottobre 2026, notte — Talenti: testo completo dal manuale, nome che si apre, elenco dei posti

Nessuna regola nuova. Dettaglio in `docs/diff-talenti-leggibili-2026-10-25.md`. Nei dati: il testo di ogni Talento è il
corpo della sua scheda nel manuale, con la riga d'intestazione (tipo, requisiti, acquisizioni) in `intestazione`;
Successo Magistrale Migliorato era la versione di prima. Le voci del 7/10 tengono il testo del file.

## 26 ottobre 2026 — I personaggi non si perdono più con un aggiornamento

Nessuna regola nuova e nessuna domanda per Davide. Diagnosi e correzione in
`docs/diagnosi-personaggi-dopo-aggiornamento-2026-10-26.md`.

- Dove sono i dati di Mutant (personaggi, PX, tavolo, salvataggi) è un'impostazione di questo PC, nel profilo di Windows
  (`%APPDATA%\Mutant\dati.json`, `tools/dati-pc.mjs`), come ruolo e avvisi: qualunque copia dell'app, nuova o vecchia,
  usa la stessa cartella; nessun aggiornamento la tocca.
- La voce 2 annota personaggi e PX prima di aggiornare e li ricontrolla dopo, dal server (verde o rosso con i nomi);
  la voce 7 mostra cartella e PX prima del SI; la voce C mostra i PX.
- Voce nuova P «Cerca i personaggi»: legge soltanto, trova le copie (cartelle, zip, storici, Drive, file esportati) e il
  pannello PX, e con numero e SI sceglie quale cartella usa questo PC.

## 26 ottobre 2026, sera — «Cerca i personaggi» guardava solo un desktop

Nessuna regola nuova e nessuna domanda per Davide. Diagnosi e correzione in
`docs/diff-cerca-personaggi-2026-10-26-sera.md`.

- Due cartelle «distribuzione» viste insieme sullo stesso desktop vogliono dire che Explorer sta mostrando cartelle
  diverse (utente, pubblica, OneDrive): la voce P guardava solo quella dell'utente. Ora guarda anche il desktop
  pubblico e ogni cartella OneDrive del profilo (qualunque nome, anche aziendale), più Documenti e Download nelle
  stesse varianti, ad almeno 5 livelli di profondità, riconoscendo i personaggi dal contenuto del file e non dal nome
  della cartella.
- Si può anche scrivere (o incollare da Esplora risorse) il percorso della cartella, se la ricerca non la trova.
- La voce C «Controlla lo stato» dice anche se sul PC ci sono altre copie di Mutant, e quali.

## 27 ottobre 2026 — Una sola installazione: Mutant si accorge da solo di essere la copia sbagliata

Nessuna regola nuova e nessuna domanda per Davide. Diagnosi e correzione in
`docs/diff-una-installazione-2026-10-27.md`.

- Il pacchetto `distribuzione` serve solo a installare Mutant la prima volta, su un PC dove non c'è ancora: se lo si
  apre di nuovo e Mutant è già installato, non crea una seconda copia, dice dov'è la prima.
- All'avvio (e quindi anche subito dopo un aggiornamento), se la cartella dei dati di questo PC è vuota, Mutant
  cerca da sé un'altra installazione (o una copia: cloud, copia di sicurezza) con i personaggi: una domanda sola,
  con SI si sistema da sola (cartella dei dati, collegamento sul desktop, codice dell'altra installazione messo al
  passo); la copia vuota si rinomina in «…-NON-USARE» (mai cancellata) non appena non è più in uso.

## 27 ottobre 2026 (lotto 131) — Incantesimi: scelta affidabile, un solo conto, quote sempre un avviso

Nessuna regola nuova e nessuna domanda per Davide. Diagnosi in `docs/diagnosi-incantesimi-2026-10-27.md`.

- Ogni incantesimo si riconosce dal suo `id` nel catalogo, non dal nome; aggiunta a mano in tre passi (cerca, tocca, conferma).
- Il conto delle quote è uno solo (`src/quote-incantesimi.js`): quota di Classe più quote dei Talenti, meno gli incantesimi
  imparati; artefatti e aggiunti a mano non occupano posti. Quote e livello massimo sono un avviso, per tutti.
- Gli incantesimi presi con un Talento si vedono, si tolgono e si sostituiscono dalla tab Poteri.

## 27 ottobre 2026 (lotto 132) — PX e livello: nessuno sfalsamento nel conto, segnalato il livello in più

Diagnosi in `docs/diagnosi-px-livello-2026-10-27.md`. Nessuna regola cambiata: il conto «PX → livello» (`livelloDaPx`) è
uno solo e coincide con le soglie approvate (A.170) e con il Gestore PX di Davide; i livelli presi nella scheda non
dipendono dai PX. Ora la scheda (Identità) e «Controlla lo stato» segnalano un personaggio con più livelli di quelli che
gli danno i PX, senza toccare niente.

- **A.187 — APERTA.** Un personaggio con un livello in più di quelli che danno i PX: che cosa si fa? (pacchetto
  `docs/pacchetto-per-davide-2026-10-27-px-livello.md`; nel frattempo solo segnalato.)

## 27 ottobre 2026 (lotto 133) — Risposte di Davide del 23 e del 25/10 recepite (una domanda nuova: A.188)

Il Doc «per-davide.md» (modificato il 25/10 alle 22:32 UTC) contiene le risposte di Davide del 23/10 (A.174–A.178, dopo la copia del 21/10) e del 25/10 (A.179–A.185). Manuali invariati: Giocatore 0.49, Magia 1.6, Armamenti 0.64, Equipaggiamento 0.8. Dettaglio per risposta in `docs/diff-risposte-davide-2026-10-25.md`.

**Decisioni del 25/10:**

- **A.179 — 0.49 sostituisce la A.48.** *(RISOLTA)* Aura di Resistenza +2 AR magica per 5 Round; Pelle di Rinoceronte +1 AR non magica contro Ravvicinati Naturali o Magici per 5 Round. Cumuli: Aura + Pelle = +3 contro il Ravvicinato, +2 contro gli altri danni Naturali o Magici, +2 contro l'Etereo; con Corazza Potenziata +4 / +3 / +3 (i totali +4/+3/+3 comprendono le tre protezioni). Contributi aggiuntivi alle altre protezioni compatibili. **La decisione 41 (A.48) resta nello storico: i suoi numeri (+1 AR per 3 Round, cumuli +3/+2/+2) sono sostituiti da questa.** App: già così (lotto 116), ora con una prova sul calcolo vero (`tests/ar-cumuli-a179.test.js`).
- **A.180 — Scheda del tablet e modifiche in attesa.** *(RISOLTA)* La scheda mostra i valori approvati; la coda mostra per ogni modifica valore precedente, valore proposto e «In attesa di approvazione»; il giocatore ritira una richiesta finché è pendente, il ritiro risulta al Direttore e non tocca la scheda; dopo l'approvazione un ripensamento è una richiesta nuova. App: la scheda mostrava già il server («server vince»); **nuovi** il dettaglio precedente/proposto (`src/coda-dettaglio.js`, `prima`/`dopo` sulle somme), il pulsante «Ritira» anche per le voci già arrivate, la riga «Ritirata dal giocatore» nel rientro del Direttore con «Visto» (`ritirate` in `tavolo/rientro.json`, `GET/POST /api/rientro`) e, dall'A.177, l'ora di ricezione.
- **A.181 — Progressione Talenti/Maestrie/Specializzazioni.** *(RISOLTA)* Talenti Liberi ai livelli 3,5,…,19; Maestrie 2,6,10,14,18; Specializzazioni 1,4,8,12,16,20; decorrenza lunedì 26/10. App: già così (lotti 120–125).
- **A.182 — Ricarica Esperta.** *(RISOLTA)* Vale la A.135: 2 cartucce per AzP senza Maestria, fino a 4 con Ricarica Esperta (anche nell'operazione gratuita); «fino a tre» del documento da correggere; limiti di capacità; non per la sostituzione del caricatore amovibile. App: già così; corretti il testo di Ricarica Esperta nel catalogo («fino a quattro») e le note.
- **A.183 — Conversione dei PG.** *(RISOLTA)* Ordine dei livelli e prerequisiti al momento dell'acquisizione (Dimitri: Ritualista Minore al 3°, Maggiore come Maestria del 6°); Specializzazione iniziale dalla prima Classe, quella del 4° dalla Classe aumentata; la conversione sostituisce le vecchie scelte, copia e riepilogo conservati. App: già così (`tests/talenti-a183-a185.test.js`).
- **A.184 — Incantesimi e Tecniche legati ai Talenti.** *(RISOLTA)* Talento ripreso: scelte conservate entro le quote. Non ripreso: cessano capacità e quote che dipendevano solo da lui, le scelte restano nello storico senza effetti, le fonti indipendenti restano; un altro Talento concede solo ciò che dice la sua scheda, senza duplicare. **App: cambiata.** Nei Talenti nuovi le Tecniche e gli incantesimi oltre le quote che il personaggio ha sono «storico» (`scheda.storico`, `scelteInStorico` in `src/avanzamento.js`): leggibili in un riquadro della tab Poteri, senza effetti (niente AR dell'Aura, niente «Lancia!»), senza l'avviso «Tecniche conosciute N, ammesse M»; il passaggio dei PG le scrive nel rapporto come «in storico». Nel file restano scritte.
- **A.185 — Specializzazione del 1° livello.** *(RISOLTA)* Dopo la Classe iniziale, prima dei valori finali e della dotazione; un Taumaturgo ha una sola scelta iniziale fra le nove Specializzazioni di Potere (alternative, non assegnate); gli ampliamenti di Usufruitore di Magia e di Ritualista si aprono solo con il requisito posseduto. App: già così.

**Risposte del 23/10**, non registrate prima:

- **A.178 — 0.49 recepita:** *(RISOLTA)* già così dal 22/10 (costi 1/2/2/4 e 1/1/1/3 con Hachimaki, Aura +2, Meditazione Profonda distinta).
- **A.175 — Guanti da Combattimento Mistico:** *(RISOLTA)* già così (proprietà attiva con «Attiva», senza Incantesimo associato).
- **A.177 — Modifiche dal tablet dopo la partita:** *(RISOLTA)* già così quanto a approvazione, conflitti e coda che non perde richieste; aggiunta l'ora di ricezione accanto a quella della modifica.
- **A.174 — «Ricarica e medita»:** *(RISOLTA: applicata il 28/10, vedi in fondo)* Davide ammette il comando unico a due passaggi in sequenza, lo chiama «Ricarica e medita» e vuole PM spesi, carica ottenuta e PM recuperati; non si spendono PM ancora da recuperare. L'app ha «Medita» con la strada breve: da allineare nome e riepilogo.
- **A.176 — Incantesimi aggiunti a mano:** *(IN IMPLEMENTAZIONE, lotto a parte)* distinzione fra apprendimento effettivo (conta come conosciuto, anche per prerequisiti, consumabili, insegnamento) e semplice annotazione; nessun accesso alla magia concesso dall'aggiunta. L'app oggi tiene gli aggiunti a mano fuori dai conosciuti.

**A.188 — APERTA.** *(27/10/2026)* L'A.184 dice che «eventuali cambi delle scelte conservate richiedono l'approvazione del Direttore». Lunedì 26/10 al tavolo Davide ha detto invece che ogni giocatore cambia sempre i propri incantesimi, perché si fida (lotti 130 e 131). **Nel frattempo vale la regola del tavolo, più recente:** gli Incantesimi si cambiano sempre dal giocatore; le Tecniche conservate non hanno un'altra regola nell'app. Domanda: si conferma che la regola del tavolo vale anche per le scelte conservate dopo il passaggio ai Talenti nuovi, o per queste serve l'approvazione del Direttore?

## 28 ottobre 2026 — A.174 «Ricarica e medita» applicata

Risposta di Davide del 23/10 (sezione 7 del Doc «per-davide.md»). Manuali e risposte invariati dal controllo del 28/10 pomeriggio. Dettaglio in `docs/ricarica-medita-a174-2026-10-28.md`.

- **A.174 — RISOLTA.** Il comando unico «Ricarica e medita» rispetta l'ordine dei due passaggi: **prima** la ricarica del cristallo con i PM che il personaggio ha adesso (rapporto dei Talenti: 3:1, 2:1 con Ricarica Efficiente o Conversione Migliorata, 1:1 con entrambi, Bianco sempre 2:1; entro la capacità; 1 AzP, contatto, sintonizzazione, Addestramento Taumaturgo e Prova di Potere dal secondo gruppo, come la ricarica fatta da sola), **poi** la Meditazione con il suo esito (completata, o interrotta con le sole ore complete). Un'interruzione non annulla la ricarica. Chiedere più gruppi di quanti ne paghino i PM di adesso non si può: l'app si ferma a quelli possibili e lo dice. Riepilogo in una riga: «Spesi 9 PM → cristallo +3 cariche · Meditazione: recuperati 6 PM». «Medita» senza cristallo resta com'era. **Prima del 28/10** la strada breve convertiva dai PM attuali **più** quelli che la Meditazione avrebbe recuperato, cioè spendeva in anticipo PM non ancora recuperati: è ciò che la A.174 esclude.

## 28 ottobre 2026, sera — A.187 e A.188 applicate

Risposte di Davide del 28/10 (sezione 7 del Doc «per-davide.md»). Manuali e risposte invariati dal controllo del 28/10.
Dettaglio in `docs/diagnosi-a187-a188-2026-10-28.md`.

- **A.187 — RISOLTA** *(approvazione di Davide con precisazione vincolante, 28/10/2026)*. Si sale di livello solo con i PX: «Sali di
  livello» si abilita per il giocatore solo quando i PX **assegnati dal Direttore** raggiungono la soglia cumulativa del livello
  successivo (A.170) e l'Atto lo consente; un totale soltanto suggerito o non assegnato non abilita il passaggio (600 PX al 6° livello:
  non si va al 7°, ne servono 720). Il blocco vale anche sul server (richiesta da tablet, salvataggio, scrittura diretta). Il Direttore ha
  in «Modifica master» il passaggio anticipato: motivo obbligatorio, scritto nel registro del personaggio, i PX non cambiano, il
  giocatore non lo vede. Per i casi con un livello in più dei PX: segnalazione come prima, nulla toccato; per il Direttore «Annulla
  l'ultimo livello» (dopo aver mostrato le scelte che si perderebbero) o «Tieni come concessione» (con motivo). I PX si correggono solo se
  il totale era davvero sbagliato. App: `src/livello-px.js`, `server.mjs`, `src/ui/master.js`.
- **A.188 — RISOLTA** *(approvazione di Davide, 28/10/2026)*. Il giocatore cambia da sé anche gli incantesimi conservati, **ma quote,
  famiglie accessibili, livello massimo e requisiti restano applicabili**; le sostituzioni si registrano nello storico (data, ora,
  provenienza). Sostituisce il requisito di approvazione della A.184 per gli incantesimi; per le Tecniche Interiori conservate resta la
  procedura già approvata. **Riporta i blocchi dei lotti 130 e 131 a come erano il 25/10** (opzioni in grigio con il motivo, il Direttore
  forza con conferma e registrazione, il server rifiuta da un tablet un incantesimo fuori regola). Gli incantesimi aggiunti a mano e
  quelli degli artefatti restano fuori dalle quote; A.176 non è toccata. App: `src/incantesimi-regole.js`,
  `src/avanzamento.js`, `src/talenti-tablet.js`, `src/ui/tab.js`, `src/ui/sali.js`.

## 29 ottobre 2026 — Bestiario 0.46, parte 1 (lotto 4 della ricognizione del 28/10)

Fonte: Manuale dei Mostri 0.46 (Word, `docs/manuali-txt/mostri-word.md`), che per il Bestiario vale al posto del Google Doc 0.23
(registro NEC 1.6). Dettaglio in `docs/diff-bestiario-046-lotto4-2026-10-29.md`. Nessuna decisione approvata cambiata.

- **A.194 — RISOLTA** *(risposta nel Manuale dei Mostri 0.46 §7.12)*. Dragomedusa **giovane: GS Mito, 200 PX; adulto: GS Semidio,
  400 PX**, per un esemplare senza dotazione e quattro PG; valori secondari del giovane completi (Caratteristiche, Difese, Salvezze,
  Abilità); assorbimento anche dai banchi Blu (1/2 UEB) e Verdi (3/5 UEV), oltre al Rosso (15/25 UER) e alla batteria mistica (3/5 PM).
  Nel Bestiario come `dragomedusa-giovane` e `dragomedusa-adulto` (`tools/genera_mostri_dragomedusa.mjs`).
- **Iniziativa delle creature mai negativa** (Mostri 0.46 §4: «si tira 1d10 e si aggiunge il bonus positivo indicato; INI 0 indica il
  solo d10»). È un calcolo, non un dato: `src/iniziativa-creature.js` (minimo 0) vale all'ingresso in uno scontro, nella lettura del
  bestiario della campagna, in «Crea nemico» e «PG → nemico»; il formato dei nemici ha `iniziativa.min = 0`. Restano le penalità di
  Ferite e condizioni in combattimento.
- **Scala del GS fino a Entità Suprema** (Direttore §9.3.1): `data/formato_nemici.json` → `gs_scala` (Principiante 10, Inesperto 20,
  Esperto 30, Veterano 50, Eroe 70, Leggenda 100, Mito 200, Semidio 400, Divinità 800, Divinità Maggiore 1.600, Entità Suprema 3.200).
- **Altre regole comuni cambiate fra 0.23 e 0.46:** «Passo in Q Base salvo scala esplicita» (già così nell'app); **«nei coni la
  larghezza finale è metà della lunghezza, anche con mezzi Q»**: *non applicata*, perché la A.138 (decisione 142) lascia al master la
  scelta dell'ampiezza finale del cono sulla mappa; segnalata a Marcello. Il resto del capitolo 1–6 è lo stesso (solo grassetti).

## 29 ottobre 2026 — Bestiario 0.46, parte 2 (lotto 141: importatore e schede nuove)

Fonte: Manuale dei Mostri 0.46 (Word, `docs/manuali-txt/mostri-word.md`). Dettaglio, appendice del «non capito» e prove in
`docs/diff-bestiario-046-lotto141-2026-10-29.md`. Nessuna decisione approvata cambiata.

- **Importatore** `tools/importa-mostri.mjs`: legge il Word e produce le schede; senza `--scrivi` dice cosa cambierebbe; un dato assente resta assente;
  una scheda senza un campo obbligatorio non si scrive; il «non capito» è scheda per scheda. Rilanciabile a ogni versione nuova.
- **82 creature nuove** (50 draghi, 20 animali minori, 12 della fauna di Iris 7.13–7.19) e il **Lorath della 0.46** al posto di quello della 0.13 (profilo diverso). Il catalogo del cap. 8 torna
  a 285 creature, come dichiara il manuale. Esclusi i «Bozzoli di cristallo» (7.19.5): non sono una creatura.
- **PX provvisori da confermare** (`gs_px.provvisorio`, «(provvisori)» in mini-scheda): Lorath 50, Piovra gigante 70, Granchio modificato 20, Raptor di Fuoco giovane 20 e adulto 50,
  Turk 20, Vespe del Deserto 10 per gruppo, Iena mutata 30 e Capobranco 50, Murene della Roccia 20 / 20 / 30 / 70 (Madre).
- **A.198 e A.199 ancora aperte** (non decise): i dieci draghi antichi (16 × 10 Q Base) sono fuori dal campo Spazio, come il Dragomedusa; 38 schede hanno un danno con moltiplicatore (`6d10×5`, mostrato e non tirato).
- **Nuove domande:** A.201 (nome dei draghi metallici: «di ottone» o «d'ottone»), A.202 (movimento a terra della Murena cucciolo), A.203 (ingombro della Madre delle Murene: 2 × 2 o 6 × 2 Q),
  A.204 (ordine dei due numeri dell'ingombro dei draghi: «6 × 4 Q Base»). Provvisorio nell'app: il manuale così com'è.

## 29 ottobre 2026 — Lotto 143: importatore riletto su tutte le schede, modelli PNG generici

Dettaglio in `docs/diff-lotto143-2026-10-29.md`. Nessuna decisione approvata cambiata.

- **Importatore dei mostri** (`tools/importa-mostri.mjs`): ora legge per intero anche le schede già nel Bestiario (prima ne leggeva solo una parte e il test saltava i campi non letti).
  AC dalla pagina del blocco che precede la scheda; AR con varianti d'equipaggiamento (primo numero, o totale dopo «=»); Parata al posto delle Difese; movimento «Terra e …», «Terra 0», «Immobile».
  Differenze con i file: da 125 a 57 schede, tutte dichiarate (limiti dell'importatore, non errori dei file). `--verifica`: controllo incrociato di VA, danni e Abilità accanto al nome nel manuale.
- **Sei schede corrette** (solo `ac: 1` sugli attacchi): Piovra gigante di Iris, Pseudodrago, Draghi fatati giovane e maturo, Mezzodrago rosso veterano, Dracolich blu adulto.
- **Dieci modelli PNG generici Classe / Grado / EQ** (Mostri 0.46, Direttore §9.6) in «Crea nemico» (`data/png_generici.json`, `src/png-generici.js`): EQ si somma una volta su Iniziativa, VA e danno,
  Parata, AR e Salvezze; niente su Caratteristiche, PV, PM, Azioni, Movimento, Abilità. Dieci modelli su venticinque; gli altri quindici (Lavoratori, Studiosi, Taumaturghi) non sono nel manuale.
- **Test intermittente** (`calendario.test.js`, lotto 141): causa non trovata; `npm run test:ripeti` per catturarlo.
- **Nuove domande:** A.205 (Diplomazia o Oratoria), A.206 (Parata «—» del Lottatore di I Grado), A.207 (natura e AC delle armi di umani e umanoidi), A.208 (Iniziativa degli Elementali maggiori),
  A.209 (Parata o Schivata come Difese dei modelli PNG), A.210 (GS e PX dei modelli PNG). Provvisorio nell'app: quanto descritto nel diff.

## 29 ottobre 2026 — Lotto 144: A.176 (incantesimi aggiunti a mano: appresi o solo annotati), bestiario online alleggerito

- **A.176 — RISOLTA** (risposta di Davide del 23/10/2026, sezione 3 del Doc; applicata il 29/10, `docs/diff-lotto144-2026-10-29.md`). Un incantesimo aggiunto a mano è **appreso** (conta come conosciuto a ogni effetto:
  prerequisiti, creazione di Consumabili, insegnamento; restano necessari gli altri requisiti, conoscerlo da solo non basta) oppure **solo annotato** (pergamena, testo, Artefatto: non è appreso, non concede accesso
  alla magia, Abilità o PM, e non si lancia). Senza accesso alla magia anche l'appreso resta annotato e non lanciabile. Una **concessione speciale** del Direttore deve dire espressamente come si lancia, con quale
  Abilità, con quali PM e con quali limiti (testo libero, `concessione`, e rende lanciabile l'incantesimo). Resta com'era: gli aggiunti a mano non entrano nelle quote di Classe né nei liberi.
  - Dato: `scelte.incantesimiAMano[].tipo` (`appreso` | `annotato`; assente = «da classificare») e `concessione`; testi in `regole.json` → `incantesimi_a_mano` (`tipi`, `da_classificare`, `concessione_max`).
  - L'app chiede sempre quale dei due è (nessun valore di partenza). Le righe salvate prima restano **«da classificare»**: nessuno decide al posto del Direttore; si comportano come prima (si lanciano con le regole
    normali) ma non contano come conosciute per i nuovi controlli; il Direttore (modalità master) le classifica con un tocco dalla scheda dell'incantesimo.
  - Punti che chiedono «lo conosce?»: creazione di Consumabili (`versioniCreabili` e `pianoCreazione`: prima solo la prima contava gli aggiunti, ora entrambe contano gli appresi), «Lancia!» (pulsante e pannello),
    scelta degli incantesimi al passaggio di livello (nota «già appreso a mano»), conversione PG → nemico (gli appresi con accesso), ricerca nella scheda, stampa (foglio Poteri).
  - Provvisorio, in attesa di Davide: A.211 (chi può segnare «appreso»), A.212 (concessione solo scritta), A.213 («da classificare» e nuovi controlli).
- **Bestiario online**: schede compresse e testi comuni scritti una volta sola; da 2,0 MB a 0,5 MB (`tools/bestiario_pagina.mjs`). Nessuna regola in gioco.

## 30 ottobre 2026 — Lotto 146: celle, pacchi e trasformatori (A.189, A.191), NEC in cariche

Registro «Revisione NEC» 2.7 (Doc di Davide, 29/10), Equipaggiamento 0.22 e Armamenti 0.68 (`docs/diff-manuali-2026-10-30.md`, `docs/nec-lotto2-2026-10-30.md`). Nessuna risposta nuova nella sezione 7 del Doc «per-davide.md» (ultima: A.188, 28/10).

- **A.189 — RISOLTA** (registro NEC 1.6, rivista nel 2.7; applicata il 30/10). Il trasformatore dedicato ha un tampone: oggi **preleva una carica CEC (10 UE) dalla fonte, conserva 100 cariche NEC nel tampone e trasferisce solo quelle che servono**; il prelievo è consentito soltanto se nel tampone entra l'intera carica (tampone vuoto). Un caricatore generico, i PM personali e la sola vicinanza a una Matrice non bastano. Tre modelli: portatile monocromatico (3.000 cr, 1 carica all'ora), portatile multicromatico (6.000 cr), stazione industriale (20.000 cr, 1 carica ogni 10 minuti); peso, Integrità, Qualità, PS e REP dall'Equipaggiamento §5.4.7. La regola «niente travaso fra NEC» (A.67, decisione 76) resta per tutto il resto. App: tampone e «Ricarica» nell'Inventario (`src/trasformatori.js`).
- **A.191 — RISOLTA** (registro NEC, «Prezzi delle cariche personali»; applicata il 30/10). **10 cr per carica**: un IAS da vuoto (20 cariche) 200 cr, 20 ore con il trasformatore portatile, 3 ore e 20 con la stazione industriale. Sostituisce i 50 cr in un'ora della A.64 (superata).
- **A.190 (pacco del Gehemmapuker) — applicata dal manuale, da confermare.** Armamenti 0.68 §7.20.6: pacco dedicato Rosso da 50 cariche (2.100 cr, ricarica 500), «non un Modulo generico da dieci UE»; i lanciafiamme sono tutti Rossi. Peso e formato standard dei pacchi da 15 e 50 getti restano «da completare» nel manuale: «da definire» nei dati.
- **A.195 (Wächter) — prezzo e Reperibilità applicati.** Armamenti 0.68 §7.4.1: 12.000 cr, MR; conversione 6.000 cr. La Taglia («Medio o Grande») resta aperta.
- **A.193 resta aperta**: nessuna conversione delle riserve salvate in Lx, UE o ore; «riserva da convertire (A.193)».
- **Nuovi: A.214–A.217** (`docs/pacchetto-per-davide-2026-10-30-lotto146.md`). Provvisorio nell'app: quanto descritto nel diff.

## 30 ottobre 2026, pomeriggio — Risposte di Davide A.189–A.204 (registrate, non ancora tutte applicate)

Dal Doc «per-davide.md» del 30/10 10:53 (sezione 7, «Risposta approvata da Davide», 30/10/2026). Ricognizione e lotti: `docs/ricognizione-2026-10-30.md`. **Registrate soltanto**: nessun dato né codice è stato cambiato in questa sessione. Dove un manuale e queste risposte dicono lo stesso, il numero è quello del manuale più nuovo (Armamenti 0.70, Equipaggiamento 0.24, registro NEC 2.9).

- **A.189 — RISOLTA** (applicata il 30/10, lotto 146). Trasformatore personale: preleva una carica CEC (10 UE) dello stesso colore, tampone da 100 cariche NEC, prelievo solo se entra l'intera carica, resto conservato dopo lo scollegamento, colore invariato, multicromatico con tamponi per colore; velocità complessiva una carica NEC all'ora (personale) o una ogni dieci minuti (industriale), più apparecchi non la moltiplicano. Esclusi cavi semplici, PM personali, vicinanza a una Matrice. La regola «niente travaso» è superata solo per i trasferimenti con trasformatori e impianti compatibili.
- **A.190 — RISPOSTA** (da applicare, lotto 147). Il pacco Rosso sostituisce il Modulo Blu: cinque NEC Rossi da 10 in successione, contatore da 50 attacchi, una carica per attacco anche se manca, AC 1d3 non moltiplica; **750 g, 2.000 cr pieno, 500 cr di ricarica completa**, cambio 1 AzP a entrambe le mani senza Prova, 50 ore (personale) o 8 ore 20 (industriale). *L'app ha 2.100 cr e nessun peso.*
- **A.191 — RISPOSTA** (parte applicata il 30/10; resto lotto 147). IAS: due NEC Blu 10 in successione, contatore da 20, **300 g, ricambio pieno 800 cr** (l'app: 1.000 cr), primo pacco nel prezzo; 10 cr per carica, 200 cr da vuoto, 20 ore o 3 ore 20; cambio 1 AzP a dispositivo fermo.
- **A.192 — RISPOSTA** (da applicare, lotto 150). Scout: **750 km nominali** con un MEC Rosso da 10 cariche (75 km a carica; tratte brevi sommate, arrotondamento una sola volta alla chiusura del viaggio o della giornata); CEC Verde da 10 cariche per i servizi, **una carica per ogni giorno di supporto vitale** (più attivazioni nello stesso giorno = una; giorno senza uso = nessuna); aria **riserva distinta**: 24 ore effettive, anche non consecutive, otto occupanti, non ripristinata dalla ricarica; elettronica ordinaria di bordo senza consumi; ricarica completa 400 cr, due ore con postazioni indipendenti o tre in successione; numero e formato delle bombole da definire.
- **A.193 — RISPOSTA** (da applicare, lotti 147 e 150). Si conserva la **frazione** residua, senza equivalenza universale Lx ↔ UE (cella a metà → metà della capacità nuova; Scout al 50% → MEC Rosso 5/10). Si conserva il valore originale, si registra il risultato, **niente arrotondamento per eccesso, niente ripetizione alle aperture successive**, frazioni tenute internamente. Profilo non identificabile con certezza → «da convertire» fino alla verifica del Direttore. Elettronica ordinaria: contatore eliminato. (Rende superata la proposta A.216 di dividere le ore per 4/2/1 con arrotondamento per eccesso.)
- **A.195 — RISPOSTA** (da applicare, una riga nel lotto 147). Wächter: «Medio» e «Grande» sono la stessa categoria; l'app usa Medio (si può mostrare «Medio, detto anche Grande»); non sono due varianti acquistabili. AR +2, FOR 5, 8 PI, Rara, PS 14; **12.000 cr, Molto rara**, generatore e primo NEC Blu da tre cariche compresi; conversione di un Punisher compatibile 6.000 cr, montaggio e primo NEC compresi. Si inserisce nel catalogo acquistabile (già fatto il 30/10).
- **A.196 — RISPOSTA** (da applicare, lotto 151). **Sì, la Neverlost entra nella scheda dei veicoli e nella plancia**, col profilo aggiornato del Manuale dei Veicoli. Combattimento in Q Tattici, ingombro convenzionale 3 × 2; planimetria interna distinta dalla nave negli scontri. La scheda tiene Integrità di Corpo, Propulsione e Motore, scudo energetico, armi, munizioni, postazioni, equipaggio. Riserve: Rossa 10 BEC / 100 cariche, Blu 1 BEC / 10, Verde 3 MEC / 30; cristalli, PM e funzioni tecnomistiche separati; **le capacità massime non riempiono automaticamente le riserve effettive**; viaggio in Traiettoria in giorni, senza chilometri.
- **A.197 — RISPOSTA** (da applicare, lotto 148). **Blocco** della seconda assegnazione dello stesso premio di fine Atto allo stesso PG, nella stessa campagna e nello stesso Atto, anche tentando da una partita diversa; premio anche agli assenti, indipendente dalla partecipazione; il Direttore corregge con una **rettifica tracciata** e il motivo; un premio aggiuntivo si registra a parte. *Sostituisce l'avviso della A.170 (e rende un'eccezione il principio «avvisa, non blocca»).*
- **A.198 — RISPOSTA** (da applicare, lotto 149). Limite delle sagome a **20 quadretti per lato** (sostituisce il 12 della A.167). In Q Base la sagoma rispetta il profilo (Dragomedusa adulto 14 × 10), rettangolare e orientabile anche a 45°. In Q Tattici le pedine convenzionali del manuale (Dragomedusa giovane 1 × 1, adulto 2 × 1) con **scala della mappa esplicita**; non modificano le dimensioni vere nei passaggi stretti.
- **A.199 — RISPOSTA** (da applicare, lotto 148). L'app **calcola** anche i danni con moltiplicatore, formula, dadi e totale visibili (4d10 × 5 = somma dei quattro d10 × 5; Difese, riduzioni e Armatura dopo), per creature e armi navali; Dragomedusa giovane 8d10 × 5 Magici, adulto 12d10 × 5 Magici. *Cita un «Bestiario v0.64» che non esiste su Drive: A.218.*
- **A.200 — RISPOSTA** (da verificare, lotto 148). 0 come minimo del **bonus base** di Iniziativa anche per i PNG umani (tre Inquisitori compresi); il minimo non cancella Ferite, condizioni e altri effetti, e il modificatore complessivo può restare negativo; valide le sequenze speciali («dopo l'evocatore»).
- **A.201 — RISPOSTA** (da applicare, lotto 148). Nomi di tutti gli stadi: Drago d'ottone, di rame, di bronzo, d'argento, d'oro; le forme precedenti come alias di ricerca, senza duplicare le creature.
- **A.202 — RISPOSTA** (da applicare, lotto 149). Murena della Roccia cucciolo: 6 / 12 / 18 Q Base = Passo, Corsa e Scatto **solo in forma eterea** (attraversa la roccia); nessun movimento terrestre. In overdose è corporeo e non può muoversi volontariamente, attaccare, attraversare la roccia, Schivare; poi torna etereo. L'app distingue le condizioni.
- **A.203 — RISPOSTA** (da applicare, lotto 149). Madre delle Murene: due configurazioni scelte dal Direttore, **parzialmente emersa 2 × 2 Q Base** (nota dei 4 Q di estensione restando nella roccia) e **completamente emersa 6 × 2**; la testa dà l'origine di attacchi, soffio e capacità; il cambio conserva PV, PM, Ferite, Stati e Azioni spese.
- **A.204 — RISPOSTA** (da applicare, lotto 149). Dimensioni dei draghi = **lunghezza × larghezza**: giovane 6 × 4, adulto 10 × 6, antico 16 × 10 Q Base; con l'interfaccia «larghezza × lunghezza» si mostrano 4 × 6, 6 × 10, 10 × 16; orientamento secondo la direzione, a 45° compresi; corpo e pedina in Q Tattici dati distinti.
- **A.214 e A.216 — ritirate**: la prima è risolta dai manuali del 30/10 (pacchi e IAS fissati), la seconda dalla A.193. **A.217** ridotta al solo Modulo. **Nuove: A.218** (il «Bestiario v0.64») e **A.219** (che cosa chiude la «giornata»), nel pacchetto `docs/pacchetto-per-davide-2026-10-30-ricognizione.md`.
- **Da non dimenticare**: A.119 (malattie e cure) e i modelli PNG delle altre quindici Classi non sono nel Direttore 0.46.

## 30 ottobre 2026, sera — Lotto 147: A.206, A.197, A.199, A.200, A.201, A.205, A.207 applicate (`docs/diff-lotto147-2026-10-30.md`)

Manuale del Giocatore: ancora «Edizione consultabile 0.50», ma ritoccato il 30/10 alle 12:24 UTC (§3.5.5 e riepilogo dei Talenti del Lottatore). Le risposte sono quelle del 30/10 nel Doc (sezione 7).

- **A.206 — RISOLTA** (modifica di regola). La Parata a Mani Nude è compresa nell'Addestramento al Combattimento Senz'Armi del I Grado del Lottatore, qualunque Disciplina; il Talento a scelta diventa «Parata a Mani Nude Migliorata» (+2 VA alle Difese per parare a mani nude, sommabile alla Guardia, non alle Parate col bastone). Le scelte del vecchio Talento si riconducono al nuovo (nome precedente riconosciuto dall'app; `tools/migra-parata.mjs` per riscrivere il file, provato su copie: 0 PG reali toccati). Modelli PNG: Lottatore Parata a mani nude 12 / 17 / 20 / 22 / 25 / 27, Schivata 12 / 15 / 18 / 20 / 23 / 25, EQ una volta sola. **Sostituisce la A.206 proposta da noi** (Difese del Lottatore di I Grado = Schivata): ripiego tolto. Dove il manuale dei Mostri (Parata «—», 15 / 18 / …) e questa risposta differiscono, vale la risposta.
- **A.197 — RISOLTA.** Blocco della seconda assegnazione del premio di fine Atto allo stesso PG nello stesso Atto, anche da un'altra partita, nel server e nel pannello; rettifica tracciata con il motivo (`rettifichePremi`); premio in più nel «Bonus»; resta anche degli assenti. Eccezione dichiarata al principio «avvisa, non blocca».
- **A.199 — RISOLTA.** Danno con moltiplicatore calcolato e tirato con i dadi in vista (formula, dadi, somma, prodotto; Difese e Armatura dopo): 97 voci dei nemici prestabiliti, Soffio del Dragomedusa (8d10×5 giovane, 12d10×5 adulto). Il Successo Magistrale non abbassa un moltiplicatore già alto.
- **A.200 — RISOLTA.** Minimo 0 solo sul bonus base; le penalità (Ferita attuale, Stati con effetto sull'Iniziativa) si sommano dopo e il totale può essere negativo, per i nemici. I PG non cambiano.
- **A.201 — RISOLTA.** Drago d'ottone / di rame / di bronzo / d'argento / d'oro per tutti gli stadi; id invariati; forme vecchie come alias di ricerca.
- **A.205 — RISOLTA.** «Diplomazia» è Oratoria (Driade 13, Marinide 10), anche nell'importatore.
- **A.207 — RISOLTA.** Danni Naturali e AC 1 per colpo salvo indicazione del profilo; «Danno completo» senza bonus aggiunti (verificato su 341 nemici, le creature del Bestiario proposto, 120 profili PNG e la conversione PG → nemico: nessuna somma doppia); AC 1 non limita il numero di attacchi.
- **Nuove domande: A.220** (le Ferite abbassano l'Iniziativa anche dei PG?) e **A.221** (il Successo Magistrale su un danno ×5), nel pacchetto `docs/pacchetto-per-davide-2026-10-30-lotto147.md`.

## 30 ottobre 2026, notte — Lotto 148: A.198, A.202, A.203, A.204 applicate (`docs/diff-lotto148-2026-10-30.md`)

- **A.198 — RISOLTA.** Sagome fino a **20 quadretti per lato** (era 12); i draghi antichi (10 × 16) e il Dragomedusa adulto (10 × 14) nel campo Spazio; in Q Base la sagoma del profilo, rettangolare, a 45°; in **Q Tattici** le pedine convenzionali del manuale (campo `pedina_tattica`: Dragomedusa 1 × 1 il giovane, 2 × 1 l'adulto); la **scala della mappa è dichiarata** nella scena e si legge sempre sulla mappa. Regole dell'A.172 invariate e riprovate fino a 20 (rete di sicurezza: 210 basi × 8 orientamenti, nessun difetto).
- **A.202 — RISOLTA.** Murena cucciolo: 6 / 12 / 18 Q Base solo in forma eterea (attraversa la roccia); in overdose corporea fino alla fine del Round R+1: ferma, non attacca, non attraversa la roccia, non Schiva; poi torna eterea. L'app distingue le due forme.
- **A.203 — RISOLTA.** Madre delle Murene: parzialmente emersa 2 × 2 e completamente emersa 6 × 2, scelte dal Direttore; la testa dà l'origine di attacchi e soffio; il cambio conserva PV, PM, Ferite, Stati e Azioni già spese.
- **A.204 — RISOLTA.** Il corpo disteso è lunghezza × larghezza nel manuale e larghezza × lunghezza nel campo: giovane 4 × 6, adulto 6 × 10, antico 10 × 16 (cucciolo 1 × 2). **36 draghi avevano le misure al contrario** e sono stati corretti.
- **Nuove domande: A.222–A.225** (`docs/pacchetto-per-davide-2026-10-30-lotto148.md`); la A.220 e la A.221 del lotto 147 non sono ancora nel Doc.

## 31 ottobre 2026, mattina — Lotto 149: A.192 e A.193 applicate, i veicoli passano alle cariche (`docs/diff-lotto149-2026-10-31.md`)

- **Versioni lette**: Equipaggiamento 0.25, Veicoli 0.10, ASA Scout 0.6, registro NEC 2.10 (usciti il 30/10 alle 17:38). **Il modello dell'energia non è cambiato** rispetto alla 2.9; cambiano solo le bombole dello Scout (tre da 8 ore, ora definite), il prezzo standard (126.510 cr), il corredo e le riparazioni.
- **A.192 — RISOLTA.** Autovettura: 1 CEC Rossa da 10 cariche, 100 km a carica, 1.000 km. Scout: 1 MEC Rosso da 10 cariche (75 km a carica, 750 km nominali) e 1 CEC Verde da 10 cariche (una per giorno di supporto vitale; più accensioni nello stesso giorno una sola, un giorno senza uso nessuna); aria a parte, tre bombole da 8 ore, 24 ore effettive anche non consecutive, non ripristinata dalla ricarica dell'energia; tratte brevi sommate e arrotondamento per eccesso una volta sola alla chiusura. «Chiudi la giornata» a tocco del Direttore nella tab Veicoli (A.219 aperta).
- **A.193 — RISOLTA.** Le riserve salvate in Lx, UE o ore passano alle cariche con la frazione residua (metà → metà della capacità nuova), senza arrotondare per eccesso e senza ripetere la conversione; il valore di prima resta nel file; profilo non certo → «da convertire». Mezzi: `energia_precedente` del profilo e `energia_prima` nel mezzo; PG: `convertiRiservaNec`, `necConvertite`, `rif_prima`. Moduli (A.217) e ricambi di prima dei mezzi (A.227) restano «da convertire».
- **Nuove domande: A.226–A.228** (`docs/pacchetto-per-davide-2026-10-31-lotto149.md`): prezzo e dotazione dello Scout 0.6, ricambi di prima dei mezzi, frazioni della conversione. La A.219 resta aperta (il tocco c'è); la A.217 si riduce ai Moduli.
- **Neverlost**: nessun cambio nelle versioni nuove; non è nei dati, lotto successivo.

## 1 novembre 2026 — Lotto 150: la guardia sulle cartelle vere non dipende da come si lancia (`docs/diff-lotto150-2026-11-01.md`)

- Nessuna risposta di Davide e nessuna domanda nuova. Su richiesta di Marcello la guardia del lotto 145 passa dal comando di lancio al codice: `tools/guardia-automatica.mjs` riconosce da dentro una prova (test runner, `--test`, file di `tests/`, MUTANT_PROVA ereditata) e accende guardia e profilo temporaneo; nessuna variabile la spegne. Test `tests/guardia-automatica.test.js` con una sonda in tutti i modi di lancio e le cartelle vere identiche prima e dopo.
- Trovato: la causa del lotto 149 (un test che si credeva protetto), e che i test della copia non tracciata `distribuzione/mutant/tests` girano senza guardia con un `node --test` nudo dalla radice e riscrivono `%APPDATA%\Mutant\dati.json`. Da decidere: togliere o spostare quella copia.

## 1 novembre 2026 — Lotto 152: una sola installazione (`docs/diff-lotto152-2026-11-01.md`)

- Nessuna risposta di Davide e nessuna domanda nuova. La seconda installazione `distribuzione/mutant/` (49 MB, senza dati: solo i `LEGGIMI.txt` e i sette `PersonaggiBackup/` identici) è stata **spostata**, non cancellata, in `F:\REPOS\mutant-seconda-installazione-2026-11-01\`; il pacchetto `1_scarica_o_aggiorna_app.bat` ora si ferma anche con il profilo rovinato quando sta dentro un'installazione; `tests/una-installazione.test.js` fallisce se ne ricompare una; tolto il ripiego `ATTENZIONE` del lotto 150.
- `%APPDATA%\Mutant\dati.json` rimesso su `F:\REPOS\mutant` (zip del precedente accanto). Corretto un errore del lotto 150: le cartelle `mutant-*` in `%TEMP%` sono 49.251 (1,35 GB), non 47; la guardia automatica ora toglie il suo profilo temporaneo all'uscita.

## 1 novembre 2026, sera — Lotto 153: i completamenti dell'energia (`docs/diff-lotto153-2026-11-01.md`)

- **Versioni lette**: Giocatore 0.54, Magia 1.11 (01/11 10:39), Armamenti 0.74, Equipaggiamento 0.30 (31/10 22:19–22:20), registro NEC 2.11 (31/10 10:47), «Energia per l'app» 1.0 (31/10 10:48, nuovo), Guanti di Lucas 1.0 e CyberArma per Dimitri 1.0. Il modello dell'energia non cambia; «per-davide.md» invariato, nessuna risposta nuova.
- **A.190 — RISOLTA.** Pacco Rosso del Gehemmapuker: cinque NEC 10, 50 attacchi, 2.000 cr (era 2.100), 750 g, ricarica 500 cr; Purifier NEC 10 + NEC 5, 250 g.
- **A.191 — RISOLTA.** IAS, Silent e RF366 sul Pacco Blu 20 (due NEC Blu 10): 800 cr (era 1.000), 300 g.
- **A.195 — RISOLTA.** Wächter: Taglia «Medio, detto anche Grande», una sola voce.
- **Esoscheletri, servoarmature e robot** (Armamenti 0.74 §7.20.5, Equipaggiamento 0.30 §5.4.8): NEC Rosso 10 (Felis, Powersuit, Iron Mastiff 10 ore; Shoa Ace Custom, Demonhunter 5 ore) o CEC Rossa (XO-102, Vulkan, Attila 10 ore; APE 5 ore), una carica per impiego; Banshee commerciale (Pacco Rosso 20, una carica per Round di volo) e Jet-Chute (NEC Rosso 1, una carica per discesa). Le ore salvate prima si convertono con la frazione (A.193).
- **Non applicati**: Scout 0.6 (A.226); Neverlost; Giocatore 0.54 e Magia 1.11 (Talenti nel manuale con fusioni, Talenti di Classe, Indirizzi, CyberArma, Guanti di Lucas): lotto a parte. Nessuna domanda nuova.

## 1 novembre 2026, notte — Lotto 154: i Talenti del Giocatore 0.54 (ricognizione, `docs/diff-talenti-054-2026-11-01.md`)

- Nessuna edizione nuova e nessuna risposta di Davide. Giocatore 0.54 e Magia 1.11 confrontati con il documento del 7/10: Talenti Liberi, Maestrie e Talenti di Classe uguali; nuovi gli elenchi delle Specializzazioni per Classe (87 voci), Combattimento Senz'Armi, la tabella delle frequenze. Correzione al lotto 153: fusioni, Talenti di Classe e Indirizzi non erano novità.
- **Nuove domande, aperte: A.229–A.231** (`docs/pacchetto-per-davide-2026-11-01-talenti054.md`): A.229 Specializzazioni di Potere per Classe contro la A.185 («fra le nove»); A.230 Specializzazioni già scelte e tolte dall'elenco (Duncan, Dimitri); A.231 la CyberArma di Dimitri (originale di Park? inventario a lavorazione riuscita). Nulla applicato.

## 1 novembre 2026, sera — Lotto 155: le Specializzazioni del Giocatore 0.54 (`docs/diff-specializzazioni-054-2026-11-01.md`)

- Nessuna edizione nuova né risposta di Davide (Giocatore 0.54, Magia 1.11; «per-davide.md» del 30/10). Applicati gli elenchi del §8.10 (87 voci, 20 Classi allungate) e Combattimento Senz'Armi (§8.8.1: +1 VA e +1 danno agli attacchi senz'armi, niente Difese né Parata; distinta dalla Parata a Mani Nude della A.206); «Indirizzi di Classe» (§3.2) al posto delle «specializzazioni» della Classe dove si leggono.
- **A.229 aperta**: le 20 voci di Potere che il manuale toglie a Custode, Invocatore, Mistico e Tecnomante restano negli elenchi (vale la A.185), annotate in `specializzazioni.json` → `potere_in_attesa_a229`.
- **A.230 aperta**: Armi Inastate (Incursore) e Archi e Balestre (Invocatore) escono dagli elenchi (`per_classe_tolte`); chi le ha già le tiene con un avviso, un tablet non le sceglie di nuovo.
- **Nuove domande, aperte: A.232–A.233** (`docs/pacchetto-per-davide-2026-11-01-lotto155.md`): A.232 Guanti con Armi da Pugno e/o Combattimento Senz'Armi; A.233 «capitolo» = Atto dei PX? e «scena» dichiarata dalla plancia (per il lotto delle frequenze).

## 1 novembre 2026, sera — Lotto 156: i Guanti da Combattimento Mistico dalla scheda di Lucas 1.0 (`docs/diff-guanti-lucas-2026-11-01.md`)

- Scheda «Guanti mistici di Lucas» 1.0 (regole approvate il 31/10/2026; = Armamenti 0.74 §7.24, Magia 1.11 §26.6.2) applicata al catalogo: Rara, Grado III, SnT 3, riserva Rossa da 10 PM (Cariche, Esclusiva); **nessun +1 VA passivo** (né ai pugni né ai contatti degli Incantesimi); Pugno mistico 2 PM, 1 AzP, 5 RND: +1 VA, Magico, +1 danno; Getto di fuoco 5 PM (linea 2 × 1 Q, 1d6+4 Naturale Fuoco, automatico) e Doppio getto 10 PM (Prova di Potere −2, PM spesi anche se fallisce). A.175 rispettata: proprietà attive, non incantesimi.
- **Pronta, aspetta il file di Lucas**: nel file non c'è niente da riscrivere (PM salvati restano); verifica in sola lettura con `node tools/guanti-lucas.mjs`. Sulle copie (20/10 e 27/10): kit 8 → 9 su capacità 9.
- **A.232 aperta**: ai pugni vale solo Combattimento Senz'Armi; Armi da Pugno no; nessun cumulo nuovo.
- **Nuova domanda, aperta: A.234** (`docs/pacchetto-per-davide-2026-11-01-lotto156.md`): bonus di lancio (Specializzazioni di Potere, Potere Mistico) nella Prova di Potere del Doppio getto?

## 1 novembre 2026, sera — Lotto 157: la CyberArma degli Armamenti 0.74 e il progetto di Dimitri (`docs/diff-cyberarma-2026-11-01.md`)

- Armamenti 0.74 §§7.25–7.25.4 e scheda «CyberArma Opzioni per Dimitri» 1.0 (31/10/2026) applicati al catalogo: SnT secondo l'impiego (Custode 1, Tecnomante 2), altre Classi solo con la conversione a NeC (SnT 3, 1 carica per 10 Round), batteria interna Verde da 10 PM (SnT 2), sei forme di mani e portata, modulatore neurale SIN 1, prezzi indicativi delle modifiche, costruzione dei soli Custodi. Le risposte A.158 e A.166 sono superate dove la 0.74 dice altro; i punti dubbi vanno nella A.235.
- **Progetto di Dimitri a Paradise**: modello nel catalogo, stato nel file del PG (`progetti_master`), seguito dal Direttore nella tab Artefatti → Progetti (giorni, esiti del §24 anche falliti, chiusura riuscito/parziale/fallito); **l'arma entra nell'inventario solo con «Consegna l'arma» del Direttore**, con chi e quando; il giocatore sceglie la forma prima della lavorazione. **Pronta, aspetta il file di Dimitri e la A.231.**
- **Nuove domande, aperte: A.235–A.237** (`docs/pacchetto-per-davide-2026-11-01-lotto157.md`): A.235 A.158/A.166 superate dalla 0.74 (famiglie per forma, peso e Integrità per esemplare, costruzione)?; A.236 batteria interna Esclusiva?; A.237 capacità del NeC della conversione.

## 1 novembre 2026, sera — Lotto 158: la Neverlost (`docs/diff-neverlost-2026-11-01.md`)

- **A.196 — RISOLTA.** La Neverlost è un profilo del catalogo dei veicoli (Veicoli 0.10, «Neverlost scheda del veicolo»; scheda tecnica 1.6): stesse tre Integrità, colpi, riparazioni, andature (MOV 8 Q Tattici) e registro unico; riserve Rossa 100, Blu 10, Verde 30 cariche che **non si riempiono da sole** (partono «da registrare», salgono solo con la ricarica all'approdo); Rosso a tempo di volo e Verde ogni giorno nella «Chiudi la giornata»; Traiettoria a giorni (entrata e uscita 1 Blu, ogni giorno 1 Rossa e 1 Verde); scudo 200 ScE prima dell'AR; circuito Bianco 120 PM separato, con le funzioni delle postazioni; pedina 3 × 2 in Q Tattici, in Q Base non entra. Fra manuale e scheda: scheda per MAN tecnologica −1 e «Distacco da un aggancio esterno»; manuale per circuito Bianco e scudo contro Magico/Etereo.
- **Nuove domande, aperte: A.238–A.240** (`docs/pacchetto-per-davide-2026-11-01-lotto158.md`): A.238 la Neverlost in una scena in Q Base; A.239 munizioni piene o da registrare; A.240 prezzo e reperibilità.

## 2 novembre 2026 — Lotto 162: risposte di Davide del 30/10 e del 01/11 (`docs/diff-lotto162-2026-11-02.md`)

Manuali invariati (Giocatore 0.54, Magia 1.11, Armamenti 0.74, Equipaggiamento 0.30, E&L del 15/10). «per-davide.md» del 01/11 19:29 UTC: sezione 7 riletta per intero. Le risposte del 30/10 alle A.208–A.219 erano già nella copia del 30/10 sera ma non registrate; nuova la A.229 del 01/11.

- **A.229 — RISOLTA** *(Davide, 01/11/2026)*. Gli elenchi delle Specializzazioni per Classe sono quelli del Giocatore 0.54 §8.10 e della Magia 1.11 §1 (e del documento Talenti, Specializzazioni e Maestrie v1.1, non condiviso: A.242). **Sostituisce la A.185** nella parte che dava ai Taumaturghi tutte e nove le Specializzazioni di Potere; restano la scelta unica iniziale, la sequenza di creazione e le eccezioni dei requisiti posseduti (Usufruitore di Magia). Le 20 voci escono dagli elenchi di Custode, Invocatore, Mistico e Tecnomante (`per_classe_tolte`, `tools/lotti/lotto_a229_specializzazioni.mjs`). Chi le ha già: operative e segnalate finché il Direttore le tiene come eccezione (`eccezione` sulla scelta) o le sostituisce gratis; copia della scheda prima, registro del master; il tablet non decide. Nessuno dei sette PG di Davide è toccato.
- **A.211 — RISOLTA** *(30/10)*. «Appreso» per un incantesimo aggiunto a mano lo conferma solo il Direttore; il giocatore annota e chiede la conferma (`richiesta`), che fino ad allora non concede lanci né conoscenza. Il server rifiuta da un tablet un «appreso», un cambio di tipo, una concessione.
- **A.213 — RISOLTA** *(30/10)*. Confermata la gestione provvisoria dei «da classificare»: già così (lotto 144).
- **A.217 — RISOLTA** *(30/10)*. Profilo nuovo, poi frazione; Banco generico → CEC dello stesso colore; Modulo senza corrispondenza «da convertire»; una conversione sola, registrata: già così (lotto 149). Restano aperti i ricambi di prima dei mezzi (A.227).
- **A.218 — RISOLTA** *(30/10)*. Per il Soffio del Dragomedusa vale il Mostri 0.46 §7.12 (8d10 × 5, 12d10 × 5 Magici): già così (A.199).
- **A.219 — RISOLTA** *(30/10)*. «Chiudi viaggio/giornata» manuale del Direttore, anche senza Calendario; un arrotondamento, nessun doppio addebito, supporto vitale una volta per giornata: già così (lotto 149). La proposta di chiusura dal Calendario è facoltativa («può»): non fatta.
- **A.208 — RISPOSTA, in implementazione** *(30/10)*. Elementali maggiori: con l'evocatore agiscono subito dopo di lui; da soli 1d10 con bonus 0 (com'è oggi). Manca la modalità «dopo l'evocatore» nella plancia.
- **A.209 — RISPOSTA, in implementazione** *(30/10)*. Parata e Schivata separate nei modelli PNG (il trattino = Difesa non disponibile); il +2 di Parata a Mani Nude Migliorata solo per parare senz'armi. Serve un campo nuovo nel formato dei nemici; oggi l'app prende la Parata.
- **A.210 — RISPOSTA, in implementazione** *(30/10)*. Campo PX anche senza GS, «GS non assegnato», PX pronti (EQ compreso) nel calcolatore degli incontri.
- **A.212 — RISPOSTA, in implementazione** *(30/10)*. La concessione speciale ha parametri (Abilità e VA di lancio, costo e fonte dei PM, limiti) usati da «Lancia!», oppure «gestione manuale del Direttore» che spegne il lancio automatico. Oggi è un testo che rende lanciabile; da un tablet non si scrive più (A.211).
- **A.215 — RISPOSTA, in implementazione** *(30/10)*. Celle e caricatori si tolgono, si riempiono e si rimettono con il residuo; la cella si ricarica solo tolta. **Contraddice il lotto 146** (il trasformatore ricarica anche la cella nell'arma, dall'Equipaggiamento 0.22 §5.4): vale la A.215, ma finché l'app non sa togliere la cella resta com'era.
- **Nuove domande, aperte: A.241–A.242** (`docs/pacchetto-per-davide-2026-11-02-lotto162.md`): A.241 la regola della A.229 per le scelte già fatte vale anche per Armi Inastate e Archi e Balestre (A.230)?; A.242 il documento Talenti, Specializzazioni e Maestrie v1.1.

## 2 novembre 2026, sera — Lotto 163: A.215 applicata; risposte di Davide del 02/11 registrate (`docs/diff-lotto163-2026-11-02.md`)

«per-davide.md» del 02/11 15:22 UTC (il Doc nuovo incollato da Marcello, con le risposte del 02/11 in coda). Manuali: Giocatore 0.54 (02/11 15:21: §5.14, §1.6, §8.10), Armamenti 0.74 (02/11 15:08: solo §7.25), Magia 1.11, Equipaggiamento 0.30, E&L del 15/10; testi in `docs/manuali-txt/`.

- **A.215 — RISOLTA** *(Davide, 30/10/2026)*. La cella è una cosa che si sposta: si toglie con le cariche che ha (anche vuota, non si consuma), si rimette la stessa o un'altra; il trasformatore ricarica solo le celle tolte e rifiuta quella inserita con il motivo; pacchi dei lanciafiamme con la stessa logica (profili composti invariati); armi elettrificate da mischia nello stesso modello; costo del cambio dal manuale (§7.20.5: 1 AzP; §7.20.6: 1 AzP e due mani); «Riempi i caricatori» fuori dal combattimento dalle munizioni sciolte (esempio Axis). **Sostituisce il lotto 146** (il trasformatore ricaricava la cella nell'arma). Personaggi di Davide invariati (Dimitri 4/5, Michele 10/10, Oshi 5/5; nessuna scorta, nessuna cella consumata); Dimitri e Oshi non hanno più la ricarica gratuita della spada e della katana: serve una cella pronta o un trasformatore.
- **A.220 — RISPOSTA, da applicare** *(02/11)*. Le Ferite penalizzano l'Iniziativa di PG, PNG e creature con la penalità dello Stato raggiunto (non cumulata); il minimo 0 dei nemici vale prima delle penalità (Giocatore §5.14 aggiornato). Oggi i PG non hanno la penalità.
- **A.221 — RISPOSTA** *(02/11)*. Un ×5 resta ×5 con il Magistrale (×1→×2, ×2→×3, ×3 resta ×3, oltre ×3 invariato): già così. Precisazioni da verificare: il Magistrale vale solo per la prima istanza di danno negli attacchi multipli e non c'è Magistrale per un Soffio risolto solo con le Salvezze.
- **A.230 — RISPOSTA, da applicare** *(02/11)*. La procedura della A.229 vale anche per Armi Inastate (Incursore) e Archi e Balestre (Invocatore): avviso, «Tienila come eccezione», «Sostituiscila gratis». Oggi i due pulsanti ci sono solo per le voci di Potere.
- **A.231 — RISPOSTA, da applicare** *(02/11)*. Il pezzo di Dimitri è la CyberArma originale di Park (frammento Viola, Corruzione 1); la voce già nell'inventario va ricondotta a quell'esemplare; programma degli appunti v1.2 in tre giorni; «Consegna l'arma» aggiorna lo stesso esemplare senza crearne un secondo; il modulo SIN esce dalla spada donatrice; il Viola estratto è un oggetto a parte; nome «CyberArma Park» nello storico e «CyberArma Dimitri» dopo le modifiche confermate.
- **A.235 — RISPOSTA, da applicare** *(02/11)*. Famiglia e Specializzazione seguono la forma (A.166 confermata; la frusta non dà da sola Immobilizzare a distanza); peso e Integrità per esemplare (per quello di Park 0,5 kg, Non Comune, PS 12, 4 PI); solo i Custodi costruiscono originali (superata la A.158 per il Tecnomante), procedura base del Custode con Maestro d'Arma 17 ore, 1.250 cr, 3 PM (+ Artefatti, 4 ore e 100 cr se serve il progetto). Il §7.25 degli Armamenti è aggiornato.
- **Nuove domande, aperte: A.243–A.245** (`docs/pacchetto-per-davide-2026-11-02-lotto163.md`): A.243 costo di togliere soltanto una cella o di inserirla in un'arma vuota; A.244 tempo per riempire un caricatore fuori dal combattimento; A.245 una cella danneggiata (la voce a 0 PI) fra quelle tolte.

## 2 novembre 2026, sera — Lotto 164: le cinque risposte del 02/11 applicate (`docs/diff-lotto164-2026-11-02.md`)

«per-davide.md» del 02/11 16:16 UTC. Manuali ritoccati il 02/11 alle 16:12: Giocatore 0.54, Armamenti 0.74, Magia 1.11, Equipaggiamento 0.30 (Cariche Mistiche); E&L del 15/10. Testi in `docs/manuali-txt/`.

- **A.220 — RISOLTA** *(Davide, 02/11/2026)*. La penalità dello Stato di Ferita raggiunto vale anche per l'Iniziativa dei PG (`regole.json` → `ferite.si_applica_a`); controllato che non entri due volte (la plancia la prende dalla scheda; i nemici dalla A.200; «PG → nemico» senza Ferite).
- **A.221 — RISOLTA** *(02/11)*. Già così: progressione del Magistrale, prima istanza, nessun Magistrale per il danno tirato senza Prova. Solo un test.
- **A.230 — RISOLTA** *(02/11)*. Armi Inastate (Incursore) e Archi e Balestre (Invocatore) con la procedura della A.229: avviso, «Tienila come eccezione», «Sostituiscila gratis», copia e registro.
- **A.231 — RISOLTA** *(02/11)*. La CyberArma di Dimitri è l'originale di Park: «Riconduci a CyberArma Park» del Direttore; «Consegna l'arma» aggiorna la stessa voce («CyberArma Dimitri», storico), mai una seconda; modulo fuori dalla spada; Viola estratto a parte.
- **A.235 — RISOLTA** *(02/11)*. Famiglie per forma, una Specializzazione; la frusta non dà Immobilizzare a distanza (**corregge la A.166**); peso e Integrità per esemplare (Park); costruzione solo dei Custodi (**corregge la A.158**), procedura base del Custode 17 ore, 1.250 cr, 3 PM (+4 ore e 100 cr per il progetto).
- **A.232, A.234, A.236, A.237 e la revisione «Cariche Mistiche» — RISPOSTE, da applicare** *(02/11)*. Riserve dedicate in CM (ricarica CM × 2 × conversione); Guanti di Lucas 6 CM (Pugno 1, Getto 3, Doppio 6); batteria della CyberArma riserva Verde da 5 CM; NEC Rosso 10 per la conversione, una carica per attivazione; ai pugni Combattimento Senz'Armi o Armi da Pugno, un solo +1; Doppio getto con Potere −2 senza i bonus di lancio. Salvataggi: frazione come la A.193, una volta. Lotto a parte.
- **Nuova domanda, aperta: A.246** (`docs/pacchetto-per-davide-2026-11-02-lotto164.md`): la Corruzione 1 dell'esemplare di Park va con il frammento Viola estratto?

## 2 novembre 2026, notte — Lotto 165: il Direttore sposta i Punti Abilità già spesi (`docs/diff-lotto165-2026-11-02.md`)

Richiesta di Davide dal tavolo del 2/11 (riferita da Marcello). Manuali: Magia 1.11 (02/11 17:47) ed Equipaggiamento 0.30 (02/11 16:20) con il seguito delle Cariche Mistiche; «per-davide.md» del 02/11 17:44. Testi in `docs/manuali-txt/`, nessun dato applicato.

- **Spostamento dei Punti Abilità — APPLICATO.** «Sposta i punti» in Modifica master (tab Identità, Progressione): i punti si spostano dentro il loro livello, il totale non cambia da solo («N punti da ricollocare»), i limiti (§8.3, §2.13, livelli dopo) sono avvisi che il Direttore forza; punti portati in un altro livello con avviso e conferma; copia in `backup-master/`, riga nel registro, «Annulla». Il giocatore non lo fa: il server rifiuta da un tablet (403), restano «Assegna» e «Togli». Le correzioni a parte non si toccano.
- **Risposte arrivate nel Doc del 02/11 17:44 — RISPOSTE, da applicare in lotti a parte:** A.226 (Scout della campagna «FIAT LUX»: 126.510 cr, riparazioni Corpo 300 / Propulsione 100 / Motore 300 cr per PI, si conservano munizioni, scorte, danni e storico, una sola istanza), A.227 (ricambi dello Scout: Banco Rosso → MEC Rosso, Modulo Verde → CEC Verde, per frazione, una volta sola), A.228 (la frazione esatta resta nella riserva effettiva anche dei PG: 7,75 resta 7,75, ogni uso paga il costo pieno), A.233 (capitolo distinto dall'Atto; scena e capitolo li apre il Direttore dalla plancia; usi per sessione all'inizio della partita, per giorno e settimana dal calendario; nessun ripristino di PM o munizioni), A.239 (Neverlost: 600 proiettili per mitragliatore e sei missili di dotazione; per quella in campagna le quantità le conferma il Direttore), Anello con Rigenerazione 9 (riserva Verde da 5 CM, 5 CM per uso, ricarica 30/20/10 PM, consumo al completamento delle tre ore).
- **Nuove domande, aperte: A.247–A.248** (`docs/pacchetto-per-davide-2026-11-02-lotto165.md`): A.247 un punto che il Direttore forza oltre il limite del VA personale deve far salire il VA oltre il limite, o restare registrato senza effetto (oggi: registrato, il VA si ferma al limite)? A.248 dopo uno spostamento del Direttore, i punti di un livello successivo che non aumentano più il VA li riassegna il giocatore («Assegna», come nella A.107) o solo il Direttore (oggi: anche il giocatore)?

## 3 novembre 2026 — Caricatori parziali (`docs/diff-caricatori-parziali-2026-11-03.md`)

Richiesta di Marcello del 3/11, dal tavolo. Manuali, E&L e «per-davide.md» invariati.

- **Caricatori parziali — APPLICATO.** Lo stesso modello delle celle della A.215: un caricatore si toglie con i colpi che ha, se ne mette uno di scorta scelto (anche parziale), si riempie fuori dal combattimento anche in parte; ogni caricatore mostra «(attuali/massimi)». Costi: cambio 1 AzP (Armamenti 0.74 §7.20.2, A.135); armi caricate direttamente 2 cartucce per AzP, 4 con Ricarica Migliorata o Esperta, e l'operazione gratuita del Round (A.135, A.182); riempimento senza tempo (A.244 aperta). Il totale dei colpi non cambia in nessuna operazione (test). I file salvati prima non cambiano.
- **Nuove domande, aperte: A.249–A.250** (`docs/pacchetto-per-davide-2026-11-03-caricatori.md`): A.249 costo di togliere soltanto un caricatore o di metterlo in un'arma vuota (come la A.243 per le celle); A.250 un caricatore parziale di scorta conta come «pronto» per il cambio da 1 AzP e per l'operazione gratuita (oggi: sì).

## 4 novembre 2026 — Lotto 171: Cariche Mistiche e le risposte A.232, A.234, A.236, A.237 (`docs/diff-lotto171-2026-11-04.md`)

«per-davide.md» del 03/11 12:18 scaricato; manuali del 02/11 invariati (Giocatore 0.54, Magia 1.11, Armamenti 0.74, Equipaggiamento 0.30). Veicoli 0.10 e Mostri (Google Doc) ritoccati il 03/11, non letti; le risposte del 03/11 sono per un prompt dedicato.

- **Revisione «Cariche Mistiche» (02/11) — APPLICATA.** Le riserve dedicate ai soli effetti di armi e oggetti sono in CM, non in PM: Guanti di Lucas 6 CM Rosse (Pugno 1, Getto 3, Doppio 6), batteria della CyberArma 5 CM Verdi (1 CM per 10 Round), Bordone, Vindicator, Deliverer, Castigator, Demontooth e Scudo delle Guardie Sacre 5 CM Rosse; Batterie, Matrice, Schegge e Pietra della Vigilanza restano in PM. Ricarica: CM mancanti × 2 × rapporto. Salvataggi: frazione della A.193 una volta sola, valore di prima conservato.
- **A.232 — APPLICATA.** Ai pugni con i Guanti, Combattimento Senz'Armi oppure Armi da Pugno: un solo +1 VA e +1 danno.
- **A.234 — APPLICATA** (era già così nel calcolo; ora con il test). Doppio getto: Potere −2 senza i benefici del lancio; il costo è quello della revisione, 6 CM (la risposta diceva 10 PM: vale la revisione, che la supera).
- **A.236 — APPLICATA.** Riserva interna della CyberArma esclusiva (non paga Incantesimi né si converte in PM), alternativa dei PM personali, non compresa nel progetto dei tre giorni; in CM per la revisione (5 CM, 1 per attivazione, non 10 PM e 2 per attivazione).
- **A.237 — APPLICATA.** CyberArma convertita: NEC Rosso da 10 cariche, una carica per attivazione, residuo conservato.
- **Nuove domande, aperte: A.251–A.252** (`docs/pacchetto-per-davide-2026-11-04-lotto171.md`): A.251 quante CM paga il Custode con la CyberArma a batteria (oggi: 1 PM personale, nessun costo in CM); A.252 la ricarica di una riserva convertita a frazione ripristina anche la frazione (oggi: solo CM intere).

## 4 novembre 2026 — Lotto 172: la mappa dopo le risposte di Davide del 03/11 (`docs/diff-lotto172-2026-11-04.md`)

«per-davide.md» del 03/11 12:18 (già scaricato nel lotto 171). Manuali: Veicoli 0.10 del 03/11 11:37 (due note di prezzo: Scout «Fiat Lux», Neverlost esemplare unico), Google Doc dei Mostri 0.23 del 03/11 10:39 (il paragrafo della A.222), «Talenti, Specializzazioni e Maestrie v1.1» del 03/11 11:33 (uguale all'app: nulla da cambiare); gli altri invariati.

- **A.222 — RISOLTA** *(Davide, 03/11/2026)*. Nel manuale le dimensioni corporee si leggono lunghezza × larghezza, nei campi dell'app larghezza × lunghezza: Dragomedusa giovane 6 × 4 Q Base (9 × 6 m) → 4 × 6 nell'app (prima nessuna sagoma); adulto 14 × 10 → 10 × 14. Pedine in Q Tattici 1 × 1 e 2 × 1. Ingombro corporeo e portata dei filamenti distinti.
- **A.223 — RISOLTA** *(03/11)*. La testa è all'estremità del muso e segue spostamenti e rotazioni; il Direttore sposta a mano il segno su un quadretto della sagoma («Sposta la testa…», `token.testa` nel sistema del corpo), «Testa automatica» lo rimette; linea di tiro, distanza e «Template da qui» partono dalla testa confermata; il token non si muove e la creatura non guadagna movimento né portata (la testa resta sempre sulla sagoma).
- **A.224 — RISOLTA** *(03/11)*. Materiale Roccia per i muri a quadretti (`scena.roccia`) e per i muri disegnati (`materiale`); la attraversa solo chi ha la capacità nella forma attuale (Murena eterea); porte chiuse (anche su un muro di roccia), muri di altro materiale e token che bloccano la fermano; per gli altri è muro e ferma la vista. **Cambia la A.202 sulla mappa**: la forma eterea non passa più ogni muro, solo la roccia.
- **A.225 — RISOLTA** *(03/11)*. Ogni distanza conserva la sua unità e si converte nella scala della scena una volta sola (1 Q Tattico = 10 Q Base, `src/mappa/distanze.js`): movimento e volo dei pezzi, volo predefinito e Passo degli Stati, portata delle ZoC, distanza della linea di tiro verso «Attacca!», aree dei template con la misura dichiarata («Misura in», anche la larghezza della Linea). Una misura già nella scala si usa com'è; frazioni esatte; ingombri delle pedine non convertiti.
- **A.238 — RISOLTA** *(03/11)*. La Neverlost atterrata entra nelle scene in Q Base con le dimensioni vere 34 × 20 Q, girabile anche di 45°; limite dei veicoli da 12 a 34 per lato; lo scafo è un ostacolo secondo la sagoma vera; accessi a parte; combattimento aereo in Q Tattici. Rete geometrica rifatta fino a 34.
- **A.242 — RISOLTA** *(03/11)*. Il documento v1.1 è condiviso; confrontato con l'app: elenchi delle 25 Classi, Talenti Liberi, Maestrie, progressione e bonus uguali. Nessuna modifica.
- **Nuove domande, aperte: A.253–A.255** (`docs/pacchetto-per-davide-2026-11-04-lotto172.md`): A.253 la Neverlost atterrata in Q Base si muove o resta ferma (oggi l'andatura si converte, 80 Q Base, e il Direttore la lascia «Fermo»); A.254 la «posizione plausibile» della testa è qualunque quadretto della sagoma o solo la parte anteriore (oggi qualunque); A.255 la Murena eterea può finire il movimento dentro la roccia (oggi sì).


## 5 novembre 2026 — Lotto 173: le risposte di Davide sui veicoli (`docs/diff-lotto173-2026-11-05.md`)

«per-davide.md» del 03/11 12:18 scaricato di nuovo, identico alla copia; manuali invariati dal 03/11 (Giocatore 0.54, Magia 1.11, Armamenti 0.74, Equipaggiamento 0.30, Veicoli 0.10, Scout 0.6, Neverlost 1.6).

- **A.226 — RISOLTA** *(Davide, 02/11 e 03/11/2026)*. FIAT LUX è il nome dello Scout dei PG: un veicolo solo (nell'app non era sdoppiato: un record del gruppo, `veimuu14mqa0`; si chiamava ancora «ASA Scout MK4», il nome si scrive dalla tab Veicoli). Lo standard della scheda 0.6 è il catalogo: 126.510 cr, riparazioni Corpo 300, Propulsione 100, Motore 300 cr per PI, M606 400 + 400. L'esemplare conserva munizioni (i 400 colpi in più), danni, consumi e la dotazione ottenuta con la A.101; le voci in più si valutano a parte. Prezzo di catalogo e valore stimato distinti: il valore stimato è dell'esemplare, vuoto finché lo decide il Direttore.
- **A.227 — RISOLTA** *(02/11)*. Il Banco Rosso di ricambio diventa un MEC Rosso, il Modulo Verde una CEC Verde, con la frazione, una volta sola, i valori originali nello storico (`ricambi_prima`); senza frazione ricostruibile «da verificare dal Direttore». «Nessuna scorta aggiuntiva» vale per i mezzi nuovi.
- **A.228 — RISOLTA** *(02/11)*. La frazione resta nella riserva vera anche per i PG (7,75 resta 7,75; ai PG già convertiti per difetto lo 0,75 torna una volta); ogni uso costa pieno, il residuo resta per i calcoli e la ricarica. Vale per NEC, CM e mezzi; si legge «7 e 0,75», «4 e 0,2 / 6 CM». La A.252 (quanto costa ricaricare la frazione mancante) resta aperta.
- **A.239 — RISOLTA** *(02/11)*. Dotazione standard della Neverlost 600 + 600 proiettili e 6 missili, come riferimento; le quantità della nave della campagna le conferma il Direttore («da verificare» finché mancano, mai lo standard); gli aggiornamenti conservano quelle registrate.
- **A.240 — RISOLTA** *(03/11)*. La Neverlost è un esemplare unico, non un modello di listino: nessun prezzo di catalogo, prezzo e fascia da definire, nessuna seconda nave dal suo profilo.
- **A.118 — RISOLTA** *(03/11)*. Un veicolo del gruppo ha una scheda condivisa: nella stampa del gruppo compare una volta sola (nuova «Stampa del gruppo» dal Tavolo); nella stampa del singolo PG è facoltativo, preselezionato solo per il conducente; stampare non duplica il veicolo.
- **Anello con Rigenerazione 9 — configurazione APPLICATA** *(02/11)*. Riserva Verde da 5 CM, 5 CM per uso al completamento di 3 ore continue (interrotta: niente consumo, niente effetto), poi 5 giorni; ricarica 30/20/10 PM a 3:1/2:1/1:1; Grado III, SnT 3, Esclusiva; i 9 PM del rituale diretto invariati; voce del catalogo, non assegnata a nessuno.
- **Nuove domande, aperte: A.256–A.257** (`docs/pacchetto-per-davide-2026-11-05-lotto173.md`): A.256 prezzo dell'Anello (oggi nessuno); A.257 le dotazioni extra del FIAT LUX vanno nel suo valore stimato o restano un valore a parte (oggi descritte, senza somme).


## 5 novembre 2026 — Lotto 175: A.117, A.233 e le frequenze degli usi (`docs/diff-lotto175-2026-11-05.md`)

Manuali e «per-davide.md» invariati dal 03/11 (Giocatore 0.54 §3.2 per le frequenze). Con questo lotto nel Doc non resta niente di Davide da applicare.

- **A.117 — RISOLTA** *(Davide, 03/11/2026)*. Ai gradi Semplice e Medio l'Eretico corrotto resta il profilo umano senza Doni automatici, con l'eccezione «più fragile del grado»; nome e corruzione non danno poteri, danni Magici o altre capacità; i Doni li assegna il Direttore nel singolo profilo. **L'app non faceva così**: dava ai due gradi il modulo Corrotto «Posseduto» (la domanda li aveva descritti male); corretto (`data/bestiario.json`, generatore, §5.5.1, pagina online). Minore e Boss non cambiano (A.258).
- **A.233 — RISOLTA** *(02/11)*. Il capitolo è distinto dall'Atto dei PX; scena e capitolo li comincia il Direttore dalla plancia («Nuova scena…», «Nuovo capitolo…», con conferma che conta gli usi e «Annulla»); rinnovano solo gli usi pertinenti e non toccano PM, munizioni o altre risorse (cambiano due numeri sul server, non i file dei PG); usi per sessione con «Nuova sessione»; giorno e settimana dal Calendario. Frequenze del §3.2 applicate: `usi: { frequenza, quantita, per? }`, 58 voci dal testo del catalogo, Hacker per sistema, Pilotaggio Acrobatico per scena.
- **Nuove domande, aperte: A.258–A.259** (`docs/pacchetto-per-davide-2026-11-05-lotto175.md`): A.258 l'Eretico corrotto Minore (Toccato) e Boss (Consacrato) tengono il modulo? (oggi sì); A.259 Capolavoro «una volta per sessione» è del personaggio o di ciascun Capolavoro? (oggi al tavolo).


## 7 novembre 2026 — Lotto 178: le diciassette risposte del 06/11, A.252 applicata (`docs/diff-lotto178-2026-11-07.md`)

Manuali invariati dal 03/11 (Giocatore 0.54, Magia 1.11, Armamenti 0.74, Equipaggiamento 0.30, Veicoli 0.10, Scout 0.6,
Neverlost 1.6, Mostri Word 0.46, E&L del 15/10). «per-davide.md» del 06/11 08:32 UTC: **Davide ha risposto a tutte e
diciassette le domande aperte** (A.243–A.259), in coda alla sezione 7. Le prime 2.712 righe del Doc sono identiche alla
copia di prima: le risposte sono l'unica aggiunta. Questo lotto applica **soltanto la A.252**, che ribalta una decisione
appena presa; le altre sedici sono registrate qui e vanno applicate nei lotti successivi.

- **A.252 — RISOLTA** *(Davide, 06/11/2026)*. **CM e NEC si consumano solo in quantità intere.** Le frazioni prodotte
  dalla conversione delle regole di prima si arrotondano **una sola volta all'intero superiore** (4,2/6 → 5/6); il valore
  precedente resta soltanto nello storico. Ricaricare 1 CM costa 6 PM a 3:1, 4 a 2:1, 2 a 1:1 (l'app faceva già così:
  CM × 2 × rapporto). **Questa decisione supera la A.228 e le parti della A.193 che mantenevano le frazioni nelle riserve
  effettive**: quelle due restano valide per il resto (un uso costa sempre pieno; la conversione non si ripete e non
  arrotonda per eccesso al momento di convertire). Non riguarda i conteggi che non sono riserve di cariche: PM personali,
  proiettili e PI restano come sono.

Risposte ricevute il 06/11 e **da applicare** (una per lotto o raggruppate, nell'ordine che decide Marcello):

- **A.243 — RISPOSTA, da applicare**. Estrarre soltanto la cella costa 1 AzP; inserirne una pronta in un'arma vuota 1 AzP;
  la sostituzione diretta resta un'unica operazione da 1 AzP. La cella estratta conserva la carica residua (già così).
- **A.244 — RISPOSTA, da applicare**. Riempire i caricatori fuori dal combattimento costa 1 minuto ogni 50 colpi
  trasferiti, o frazione, sul totale dell'operazione; i caricatori vanno estratti e le munizioni realmente disponibili.
- **A.245 — RISPOSTA, da applicare**. Ogni cella ha 2 PI suoi; una cella danneggiata si separa dalla pila; a 0 PI è
  distrutta, non riparabile, si registra e si toglie dalle scorte utilizzabili.
- **A.246 — RISPOSTA, da applicare (l'app fa già così)**. La Corruzione segue il frammento Viola rimosso: la CyberArma
  perde Corruzione 1, il frammento la conserva, lo stato di prima resta nello storico.
- **A.247 — RISPOSTA, da applicare**. Un punto forzato dal Direttore oltre il limite **aumenta davvero il VA**
  (oggi il VA si ferma al limite); l'operazione si registra come eccezione esplicita.
- **A.248 — RISPOSTA, da applicare (l'app fa già così)**. I punti divenuti inefficaci dopo una forzatura del Direttore li
  riassegna anche il giocatore, nello stesso livello, con le regole normali; la riassegnazione si registra.
- **A.249 — RISPOSTA, da applicare**. Come la A.243 per i caricatori: estrarre 1 AzP, inserire in un'arma vuota 1 AzP,
  sostituzione diretta 1 AzP; il caricatore estratto conserva i colpi.
- **A.250 — RISPOSTA, da applicare (l'app fa già così)**. Un caricatore compatibile e accessibile con almeno un colpo è
  «pronto» anche se non pieno: stesso costo d'azione e beneficio di Ricarica Rapida o Esperta; i colpi residui si
  conservano.
- **A.251 — RISPOSTA, da applicare**. Cristallo e SIN lasciano la CyberArma a PM personali; una riserva interna di CM o la
  conversione a NEC **impediscono i PM personali e fanno perdere le proprietà da Custode**. Configurazione CM: 1 CM + 1 AzP
  ogni 10 colpi; NEC Rossa: 1 carica + 1 AzP ogni 10 colpi.
- **A.253 — RISPOSTA, da applicare**. A terra la Neverlost ha movimento 0 e non rulla; decollo verticale = manovra
  complessa (1 AzM + 1 AzP del pilota), senza prova salvo spazio ristretto, attacco o danni; nel Round del decollo sale
  senza spostamento orizzontale, poi **8/16/24 in scala tattica, senza convertirli in 80/160/240** sulla mappa terrestre;
  l'atterraggio è una manovra complessa e chiude il movimento.
- **A.254 — RISPOSTA, da applicare (in parte già così)**. La testa va in qualunque casella della sagoma, anche centrale,
  purché plausibile, mai fuori; si sposta quando la creatura si muove, ruota, cambia configurazione o posa, **non fra un
  attacco e l'altro** per cercare una linea migliore; cambia solo l'origine di attacchi, soffio, aura ed effetti centrati.
- **A.255 — RISPOSTA, da applicare**. La Murena eterea può fermarsi nella roccia: immersa non ha linea di vista o
  d'effetto, non attacca e non è bersagliabile; per attaccare emerge spendendo movimento e può rientrare con il residuo.
  Resa corporea nella roccia: spostata nella casella libera più vicina alla superficie, corporea e Prona, senza Attacchi
  di Opportunità.
- **A.256 — RISPOSTA, da applicare**. Prezzo di vendita degli Artefatti = costo di costruzione × 3 × coefficiente di
  rarità (Comune 1; Non comune 1,5; Raro 2; Molto raro 3; Leggendario 5; Unico o reliquia senza prezzo), arrotondato per
  eccesso ai 50 cr. **L'Anello con Rigenerazione 9: costruzione 1.500 cr, Molto raro → 13.500 cr.** Rarità e reperibilità
  restano separate.
- **A.257 — RISPOSTA, da applicare**. Il valore corrente del FIAT LUX comprende base, equipaggiamento, dotazione a bordo,
  munizioni e consumabili residui, ricambi e loro carica, mostrati separati: modello base, dotazione extra, totale
  dell'esemplare. Le dotazioni restano inventario del gruppo ma concorrono al totale finché sono a bordo.
- **A.258 — RISPOSTA provvisoria, da applicare (l'app fa già così)**. Gli Eretici dei dati di prima non sono creature
  canoniche: finché non saranno sostituiti, Minori con Toccato e Boss con Consacrato, Semplici e Medi senza doni. Non
  canonizza quei profili: vanno superati dalle creature del Manuale.
- **A.259 — RISPOSTA, da applicare**. Ogni Capolavoro ha il suo uso per sessione (non uno per personaggio): strumento
  principale di una prova pertinente e non offensiva, un solo Capolavoro per prova, un solo ritiro con il secondo
  risultato; se l'oggetto passa a un altro resta usato fino alla sessione dopo.

## 7 novembre 2026 — Lotto 179: A.247 e A.248 applicate (`docs/diff-lotto179-2026-11-07.md`)

Secondo lotto delle risposte del 06/11. I manuali non sono cambiati: solo le due risposte che riguardano «Sposta i punti»
del lotto 165.

- **A.247 — RISOLTA** *(Davide, 06/11/2026)*. **Un punto che il Direttore forza oltre il limite fa salire il VA davvero.**
  Il limite della categoria (§8.3) non cambia: l'eccezione vale per quell'Abilità di quel personaggio, e un punto non
  forzato continua a fermarsi al limite. **Supera il comportamento del lotto 165** (02/11), in cui il punto restava
  registrato e il VA si fermava al limite. La forzatura chiede una conferma che mostra per esteso la riga che resterà
  scritta («Forza l'eccezione», non un «Procedi comunque»), e lascia nel registro «Modifiche del master» una riga a sé:
  «Eccezione al limite (A.247): Difese nel 4° livello da VA 11 a VA 12, oltre il limite 11 (Professionali) — forzata dal
  Direttore (PC, 07/11 19:33)». Nella scheda e nel foglio 2 della stampa il VA d'eccezione ha accanto un **✦**; il
  «Calcolo» ha la riga «Eccezione del Direttore (A.247)». Regola in `src/competenze.js` (`limiteConEccezioni`,
  `oltreIlLimite`), eccezioni per Abilità in `stato.abil[nome].oltre` → `abilita[].oltreLimite`.
- **A.248 — RISOLTA** *(Davide, 06/11/2026)*. I punti divenuti inefficaci dopo una forzatura del Direttore **li riassegna
  il giocatore**, nello stesso livello in cui erano stati spesi e con i limiti di allora: l'app faceva già così dalla
  A.107 e non è cambiato nulla nelle regole. Mancava la registrazione, aggiunta ora: «Riassegnati 1 Punto Abilità del 4°
  livello: Atletica 1 (PC, 07/11 19:37)» nello storico del personaggio (`descriviRiassegnazione` in
  `src/sposta-punti.js`, scrittura in `src/ui/app.js` alla conferma di «Assegna»).

Nessuna domanda nuova: il primo numero libero resta **A.260**.

## 8 novembre 2026 — Lotto 180: celle e caricatori, A.243, A.244, A.245, A.249 e A.250 (`docs/diff-lotto180-2026-11-08.md`)

Terzo lotto delle risposte del 06/11. I manuali non sono cambiati. Buona parte del comportamento c'era già dai lotti 163
(A.215) e del 03/11 (caricatori parziali): qui si aggiunge solo ciò che mancava.

- **A.243 e A.249 — RISOLTE** *(Davide, 06/11/2026)*. Stesse tre regole per celle, pacchi e caricatori: **estrarre
  soltanto 1 AzP**, **inserirne uno pronto in un'arma vuota 1 AzP**, **sostituzione diretta un'unica operazione da 1 AzP
  complessivo** (non la somma dei primi due). Quello che esce conserva esattamente la carica o i colpi residui.
  Dati in `munizioni.json` → `ricarica.costi_operazioni`, motore `costoOperazione` in `src/ricarica.js`; i tre costi si
  leggono nella scheda. Superano il «il manuale non dà un costo separato: l'app non ne inventa uno» del lotto 163.
- **A.250 — RISOLTA** *(Davide, 06/11/2026)*. Un caricatore (o una cella) con **almeno un colpo** è pronto anche se non
  è pieno: stesso costo d'azione e stesso beneficio di Ricarica Rapida o Esperta, colpi residui conservati. L'app faceva
  già così dal 03/11 in via provvisoria; la novità è che **un caricatore vuoto non è pronto** e non entra più da solo
  (`caricatore_pronto.colpi_minimo`, `eProntoColpi`).
- **A.244 — RISOLTA** *(Davide, 06/11/2026)*. Fuori dal combattimento, **1 minuto ogni 50 colpi trasferiti, o frazione,
  sul totale dell'operazione** (120 colpi = 3 minuti, non 3 × 1): `minutiRiempimento`, detto prima di confermare. Due
  condizioni, controllate entrambe: i caricatori devono essere **estratti** (quello nell'arma non si riempie più) e le
  munizioni **davvero disponibili**; altrimenti l'app lo dice e non trasferisce (`motivoRiempimento`). Cambia l'esempio
  dell'Axis della A.215, dove si riempiva il caricatore inserito: ora si toglie, si riempie, si rimette.
- **A.245 — RISOLTA** *(Davide, 06/11/2026)*. **Ogni cella ha 2 PI suoi**, non quelli della voce dell'Inventario. Una
  cella danneggiata **si separa dalla pila** e si segue da sola; a **0 PI** è distrutta e inutilizzabile, resta scritta
  ma esce dalle scorte utilizzabili (non si propone, non si inserisce, non si ricarica) e l'evento va nello storico.
  «Normalmente non riparabile»: il Direttore può decidere altrimenti, l'app non lo propone. Nel file una cella intera
  resta il numero delle sue cariche e diventa `{ c, pi }` solo da danneggiata: nessuna migrazione.

Nessuna domanda nuova: il primo numero libero resta **A.260**.

## 08/11/2026 (lotto 181) — La CyberArma e i prezzi: A.251, A.256, A.257

Applicate le tre risposte del 06/11 che riguardano la CyberArma e i prezzi. Manuali invariati (Giocatore 0.54, Magia
1.11, Armamenti 0.74, Equipaggiamento 0.30); esito in `docs/diff-lotto181-2026-11-08.md`.

- **A.251 — RISOLTA** *(Davide, 06/11/2026)*. Due famiglie di modifiche. **Cristallo sostituito** e **modulo SIN
  inserito** lasciano l'arma alimentabile con i **PM personali** e le proprietà da Custode, e coesistono con quella
  alimentazione. **Riserva interna di CM** e **conversione a NeC** impediscono i PM personali e fanno perdere le
  proprietà da Custode; sono alternative e **non si cumulano**. Consumi: 1 CM + 1 AzP **ogni 10 colpi**; 1 carica NeC
  Rossa + 1 AzP ogni 10 colpi. Dati in `armi.json` → `cyberarma.alimentazione_modifiche`, motore in
  `src/cyberarma.js`; nel progetto (lotto 157) la scelta dell'alimentazione dice in chiaro che cosa si perde prima di
  confermare, le conversioni le autorizza solo il Direttore (il server le rifiuta da un tablet) e l'arma consegnata
  prende il profilo della conversione scelta. Chiude il TODO della A.251 sul Custode: con una conversione l'impiego
  del Custode non esiste più. **La misura in colpi supera il «per 10 Round» della A.236** (A.260 per la conferma).
- **A.256 — RISOLTA** *(Davide, 06/11/2026)*. **Prezzo di vendita = costo completo di costruzione × 3 × coefficiente
  di rarità**, arrotondato per eccesso ai 50 cr successivi; Comune 1, Non comune 1,5, Raro 2, Molto raro 3,
  Leggendario 5, «Unico o reliquia» senza prezzo di catalogo. Regole in `regole.json` → `prezzi_artefatti`, motore in
  `src/prezzi-artefatti.js`. **Rarità corrette nei dati**: l'**Anello con Rigenerazione 9** da «Rara» a **«Molto
  Rara»** (con il costo di costruzione 1.500 cr → **13.500 cr**) e la **CyberArma convertita a NeC** da «Non Comune» a
  **«Rara»** (SnT 3, §7.10); ricontrollate tutte le altre 55 voci con una potenza, nessun'altra era sbagliata.
  Segnati «Unico o reliquia» lo Scrigno del Primo Giuramento, il Tomo dei Guardiani e le tre voci della CyberArma. I
  prezzi dichiarati dai manuali restano e il calcolo si legge accanto (A.261); la Reperibilità sta sempre accanto al
  prezzo e comprare ciò che non è reperibile avvisa, non blocca.
- **A.257 — RISOLTA** *(Davide, 06/11/2026)*. Il valore corrente dell'esemplare si calcola e si mostra in **tre righe
  separate**: modello base, dotazione extra, totale. Per il FIAT LUX: **126.510 + 62.600 = 189.110 cr**. **Non è un
  numero scritto una volta: segue l'inventario** — le voci che si contano da munizioni, pezzi dei rinforzi e riserve
  cambiano dove stanno, le altre hanno − e + nella riga, e consumare, rimuovere o trasferire abbassa il totale. Un
  accumulatore di ricambio conta il suo stato (A.264). Dati in `veicoli.json` → `valore` e
  `dotazione_precedente.voci`, motore in `src/valore-veicolo.js`. **Supera la parte della A.226** in cui il valore
  stimato restava vuoto perché non era fissato come calcolarlo; il valore stimato del Direttore resta e prende il
  posto della riga del modello base.

- **Nuove domande, aperte: A.260–A.265** (`docs/pacchetto-per-davide-2026-11-08-lotto181.md`): A.260 il consumo delle
  conversioni in colpi o in Round (oggi colpi, A.251); A.261 la formula del prezzo contro i prezzi di catalogo già
  scritti nei manuali (oggi vincono i dichiarati); A.262 il coefficiente dell'«Epica» (oggi nessun prezzo calcolato);
  A.263 Grado e SnT dell'Anello, Molto raro ma Grado III e SnT 3 (oggi come la configurazione approvata, con
  l'eccezione dichiarata nei dati); A.264 di quanto cala il valore di un accumulatore di ricambio scarico (oggi le
  cariche mancanti alla tariffa di ricarica); A.265 la potenza della CyberArma originale, con SnT 1 e 2 (oggi
  «Comune», nessun prezzo: pezzo unico).

Il primo numero libero diventa **A.266**.

## 08/11/2026 (lotto 182) — La mappa: A.253, A.254, A.255

Applicate le tre risposte del 06/11 sulla mappa. Manuali invariati; esito in `docs/diff-lotto182-2026-11-08.md`.

- **A.253 — RISOLTA** *(Davide, 06/11/2026)*. **A terra la Neverlost non rulla: movimento 0.** Il **decollo
  verticale** è una manovra complessa, **1 AzM + 1 AzP del pilota**, normalmente senza prova, che serve con spazio
  ristretto, attacco in corso o danni; nel Round del decollo sale in **stazionamento** senza spostamento orizzontale
  e dal Round successivo è in volo da sola. **I movimenti della scala tattica (8/16/24) non si convertono** sulla
  mappa terrestre: l'app non mostra un numero di quadretti, dice che non si convertono e offre le due strade (scala
  tattica, o fuori dalla mappa). L'**atterraggio** è una manovra complessa e conclude il movimento. Dati in
  `veicoli.json` → `volo` e `profili[neverlost].volo_andature`, motore in `src/volo-veicolo.js`, voci «Decolla…» e
  «Atterra» nel menu del token. **Supera la parte della A.238** in cui l'andatura si convertiva (8 Q Tattici = 80 Q
  Base): era un difetto. Dimensioni 34 × 20, rotazione a 45°, scafo ostacolo e combattimento aereo in Q Tattici
  restano come nella A.238.
- **A.254 — RISOLTA** *(Davide, 06/11/2026)*. **Conferma la A.223**: la testa va in qualunque quadretto della sagoma
  corrente, anche centrale, e mai fuori (l'app lo rifiutava già). **Aggiunge** che la posizione cambia quando la
  creatura si muove, ruota, cambia configurazione o assume una posa nuova, **non fra un attacco e l'altro** per
  ottenere una linea più favorevole: ogni attacco lascia la sua riga marcata nel registro
  (`haAttaccatoNelRound` in `src/scontro.js`) e l'app lo segnala spostando la testa nello stesso Round — **avvisa,
  non blocca**, perché una posa nuova e una linea cercata non si distinguono e la plausibilità anatomica la giudica
  il Direttore. Il segnalino sposta soltanto l'origine di attacchi, soffio, aura ed effetti centrati sulla testa.
  Dati in `mappa.json` → `testa`.
- **A.255 — RISOLTA** *(Davide, 06/11/2026)*. La Murena eterea **può terminare il movimento dentro la roccia**.
  **Completamente immersa** (ogni quadretto della sagoma è roccia; con uno fuori vale tutto il normale): niente
  linea di vista o d'effetto verso l'esterno, non attacca, non è normalmente bersagliata, non percepisce oltre la
  parete. Per attaccare **emerge spendendo il normale movimento** e con il residuo rientra nello stesso Round (è il
  movimento di sempre, nessuna regola nuova). **Resa corporea nella roccia**: l'app **propone** le caselle libere
  più vicine alla superficie, Prona e senza attacchi di opportunità, e a parità di distanza sceglie il Direttore.
  Dati in `mappa.json` → `roccia`, motore in `src/mappa/roccia.js`, voce «Resa corporea: proponi l'uscita…».

- **Coda del lotto, la cache delle risposte dell'API.** La diagnosi del lotto 180 era sbagliata:
  `/api/personaggi/<file>` aveva già `Cache-Control: no-cache` e l'app lo chiede con `cache: 'no-store'`.
  Ricontrollate tutte le risposte del server: l'unica davvero sbagliata era **`/api/ritratti/<chiave>`**, con
  `public, max-age=86400` su un nome che è la chiave del PG e non il contenuto (un ritratto cambiato restava vecchio
  fino a un giorno, su ogni tablet): adesso `no-cache` con un **ETag** sul contenuto e un 304 quando non è cambiato.
  Le immagini della mappa restano `immutable` ed è giusto, perché il loro nome porta l'impronta del contenuto.

Nessuna domanda nuova: il primo numero libero resta **A.266**.

## 08/11/2026 (lotto 183) — Le ultime due: A.259 e A.258

Applicate le ultime due risposte del 06/11. **Con questo lotto non resta più niente di Davide da applicare.**
Manuali invariati; esito in `docs/diff-lotto183-2026-11-08.md`.

- **A.259 — RISOLTA** *(Davide, 06/11/2026)*. **Ogni singolo Capolavoro concede un proprio uso una volta per
  sessione**, non uno per personaggio. **Il contatore sta sulla voce dell'oggetto** (`voce.capolavoro.usato`), non
  nella sessione del personaggio: lo decide l'ultimo punto della risposta, perché un Capolavoro trasferito resta già
  usato fino alla sessione successiva. Nel catalogo il Talento lo dichiara con
  `usi: { frequenza: 'sessione', quantita: 1, per: 'capolavoro' }` — il «per» guarda l'oggetto, come Hacker guarda
  il sistema (lotto 175). Nella stessa prova **un solo Capolavoro** e **una sola ripetizione**, e **vale il secondo
  risultato anche se è peggiore**: in `esitoRipetizione` non esiste nessun confronto fra i due numeri. Quello che
  l'app non giudica (prova pertinente, strumento principale, prova non offensiva) è scritto accanto al pulsante.
  «Nuova sessione» li rinnova e dice quanti. Dati in `regole.json` → `capolavoro`, motore in `src/capolavori.js`,
  interfaccia nella finestrella del tiro. **Il Capolavoro esce dai «Da applicare al tavolo» della A.233**
  (`AL_TAVOLO` del lotto 175). Chiuso anche un difetto trovato nella prova: la finestrella leggeva l'inventario del
  disegno di prima, quindi un Capolavoro appena usato risultava ancora disponibile finché non si ricaricava.
- **A.258 — RISOLTA** *(chiarimento **provvisorio** di Davide, 06/11/2026)*. **Nessun profilo toccato**: verificato
  uno per uno che l'Eretico corrotto **Minore** abbia «Toccato», il **Boss** «Consacrato» e **Semplice** e **Medio**
  nessun Dono (A.117). Poiché il chiarimento è provvisorio, dove si vede una creatura che non viene da un manuale di
  Davide compare una sigla tenue, «provvisoria», con il rimando alla A.258: elenco del bestiario, pagina online,
  «Crea nemico», mini-scheda. Una creatura è provvisoria **quando non viene da un manuale**, riconosciuta dalla sua
  `fonte` e non da un elenco scritto a mano (`formato_nemici.json` → `provvisorie`, `src/provvisorie.js`): resta
  vero anche quando arrivano le creature nuove. **Niente si cancella e niente si disattiva.** Il conto: delle 341
  schede di nemici, **309 vengono dal Manuale dei Mostri 0.46** e **32 erano state inserite da Marcello** (30 umani
  «costruito come PG», fra cui gli Eretici, e 2 esempi del Tavolo), più il **Bestiario proposto** per intero (8
  basi, 22 creature pronte, i moduli). Gli Eretici come creature dell'Oscura Simmetria restano da completare.

Nessuna domanda nuova: il primo numero libero resta **A.266**. Restano aperte le sei del lotto 181 (A.260–A.265) e
la A.246, che è una decisione del Direttore al tavolo.

## 10/11/2026 — Lotto 189: i dati tornano a citare l'edizione corrente

Chiusa la distanza scoperta dal lotto 188 fra quello che i file di `data/` dichiaravano e i manuali correnti.
Tutti e 40 i file dichiarano adesso l'edizione corrente del loro manuale, e `tests/edizioni-dati-189.test.js`
fallisce se uno torna indietro senza dichiarare l'eccezione in `tools/manuali.json` → `edizioni_in_attesa`.

**Domanda nuova, aperta: A.266 — il Giocatore 0.54 conta ancora i NEC in UE.** La nota del §2.16.1 dice: «I NEC
usano riserve distinte UER, UEB e UEV. Per le armi si annotano cariche o colpi: **1 UE dello stesso colore
ripristina dieci cariche personali mediante trasformatore dedicato**, conservando il resto nel tampone». È il
modello in Unità Energetiche del lotto 1 del 27–28/10. L'Equipaggiamento 0.30 §5.4 e il registro Revisione NEC 2.11
contano invece le **cariche**, e il registro dichiara di sostituire «le precedenti equivalenze dei Moduli da 10 UE,
Banchi da 100 UE e contatori in punti»; il trasformatore dell'app segue quel modello dal lotto 146 (A.193): preleva
una carica CEC e riempie un **tampone da 100 cariche NEC**. Due manuali correnti dicono numeri diversi su una regola
che il giocatore legge alla creazione: l'app non sceglie da sola e il testo del §2.16.1 resta quello del manuale.
`TODO(Davide)` in `data/dotazioni.json` → `comune`.

Il primo numero libero diventa **A.267**. Restano aperte le sei del lotto 181 (A.260–A.265), la nuova A.266 e la
A.246, che è una decisione del Direttore al tavolo.

## 13/11/2026 — lotto 192, il profilo delle Abilità 4/7/9/4 nei dati

**A.266 è risposta dal Manuale del Giocatore 0.63** (Google Doc del 12/11/2026, 20:34), pubblicato dopo il
recepimento del lotto 191. Il §2.16.1 non conta più i NEC in UE in modo incompatibile: «Una carica CEC contiene
10 UE; mediante il trasformatore dedicato viene trasferita integralmente in un tampone da 100 cariche NEC da
0,1 UE ciascuna.» È esattamente il modello che l'app ha dal lotto 146 (1 carica CEC → tampone da 100 cariche).
La 0.63 cambia **solo** quel paragrafo e il numero di edizione: si recepisce con il lotto che applica la A.266
(lotto F, Equipaggiamento 0.41), dichiarata intanto in `tools/manuali.json` → `recepimento_in_attesa`.

**Domanda nuova, aperta: A.267 — nell'adeguamento del §8.3.1 un VA può scendere.** Il profilo 4/7/9/4 sposta
Abilità anche verso categorie più basse, e la base scende con loro (Professionale → Generica −1, Generica → Non
competente −2). Il §8.3.1 azzera e ridistribuisce i punti liberi, che però compensano **solo se l'Abilità non è
già al limite della sua categoria**: il VA può restare più basso di prima. Nessuno dei sette personaggi al tavolo
lo subisce (verificati uno per uno: zero discese), ma succede — il Predicatore d'esempio perderebbe Artefatti
9 → 8 e Intrattenere 6 → 4. Si accetta la discesa come conseguenza del profilo nuovo, oppure il Direttore la
compensa (e con che cosa)? Serve prima dell'adeguamento al tavolo. `TODO(Davide)` in `data/regole.json` →
`competenze`.

Il primo numero libero diventa **A.268**. Restano aperte le sei del lotto 181 (A.260–A.265), la nuova A.267 e la
A.246, che è una decisione del Direttore al tavolo.

## 13/11/2026 — lotto 193, il Morente e tre risposte già scritte nel Doc E&L

**A.159 applicata per intero** (§§5.14.2–5.14.3 del Giocatore 0.62 e registrazione completa approvata nel Doc
E&L). Il Morente c'era dal 16/10; questo lotto ha chiuso quattro distanze: il contatore **esaurito** e quello
**disattivato** da una stabilizzazione sono due stati distinti e non si confondono più; la **morte la registra il
Direttore** e si annulla (l'app non la dichiara da sé); chi soccorre vede **prima di spendere l'azione** se quello
che sta per fare stabilizza, con accanto le sette cose che non stabilizzano e il perché; l'**UMC Automatica**
interviene solo a fine attacco e non resuscita. Aggiornata la frase del §5.14 riscritta dal manuale nuovo («Ogni
nuova Ferita fa avanzare di uno stato **fino a Morente**»). *Scelta dichiarata:* la registrazione, al punto 9, dice
che a 0 con contatore attivo «il personaggio passa a Morto»; l'app si ferma un passo prima e mette il comando in
mano al Direttore, perché l'ultima parola è del master e un tocco sbagliato non può essere definitivo. È nel
pacchetto per il Doc, per esteso: se Davide preferisce, si cambia.

**Tre risposte trovate già scritte nel Doc E&L** (blocco «Adeguamento approvato delle Abilità e passaggio al
livello 8», 11/11/2026), che stavamo per chiedere a voce:

- **la destinazione dei sette PG è il livello 8**, con tre Gradi complessivi, e il monte è **7 × 3 = 21 punti
  liberi**, inclusi quelli dei livelli 1, 4 e 8. Non 14;
- **Oshi Nagata** è già stato ricreato come Assaltatore II e al livello 8 passa ad **Assaltatore III**:
  l'adeguamento non ripristina Gradi o benefici da Lestofante;
- **i due che ricevono l'avanzamento senza PX non si chiedono a Davide**: «i nomi non sono stati specificati e non
  devono essere dedotti o inventati. La funzione straordinaria è disponibile al Direttore». È una scelta del
  Direttore al tavolo, come la A.246.

Lo stesso blocco **conferma il lotto 192**: approva i venticinque profili 4/7/9/4, le sette correzioni singole e i
casi numerici del multiclasse (Pilotare e Tecnologia 13, Medicina 18), e aggiunge che con i profili nuovi Cultura è
P in entrambe le Classi dell'esempio e usa limite 20.

Nessuna domanda nuova: il primo numero libero resta **A.268**. Restano aperte le sei del lotto 181 (A.260–A.265),
la A.267 del lotto 192 e la A.246, che è una decisione del Direttore al tavolo.

## 13/11/2026 — lotto 194, la procedura dell'adeguamento delle Abilità

Costruita la procedura del §8.3.1 e del blocco «Adeguamento approvato delle Abilità e passaggio al livello 8»
(Doc E&L dell'11/11): nota di prima su ogni personaggio, contrassegno `regimeAbilita = 2` del lotto 192, punti
liberi azzerati e riassegnati dal giocatore sul tablet, annullamento per singolo personaggio. **Nessun file vero
toccato**: al tavolo la si lancia con i giocatori.

Due cose da sapere prima della serata, e nessuna delle due è una domanda nuova:

- **i sette sono al livello 6 (Lucas al 7)**, con 2 Gradi, non al 7 come dà per scontato il blocco approvato. Il
  monte è «7 punti per Grado» (§8.3.1): oggi fa **14**, al livello 8 farà **21**. La procedura lo calcola dai dati
  e lo dichiara personaggio per personaggio, invece di scrivere 21 nel codice; il §8.3.1 dice anche l'ordine —
  prima le salite, poi categorie e basi, poi la redistribuzione. Quando farli salire lo decide Davide;
- la **A.267** (un'Abilità che scende di categoria perde base e il VA scende) resta aperta ed è il punto in cui la
  procedura **si ferma e lo dice**, senza scrivere niente. Nessuno dei sette la subisce; il Predicatore d'esempio
  del repo sì, ed è il caso su cui il controllo è provato.

Il primo numero libero resta **A.268**. Restano aperte le sei del lotto 181 (A.260–A.265), la A.267 e la A.246,
che è una decisione del Direttore al tavolo.

## 14/11/2026 — lotto 195, i prezzi dal manuale, l'Anello e la CyberArma (A.261, A.263, A.265; A.266 chiusa)

Applicate le tre risposte che i manuali dell'11/11 avevano portato (ricognizione del lotto 190) e chiusa la A.266.

- **A.261 — la formula vince, e i prezzi si prendono scritti.** Magia 1.17 §24.3 e §27.2, Equipaggiamento 0.41
  §10.1: «prezzo indicativo di vendita = costo completo di creazione × 3 × coefficiente di potenza, arrotondato per
  eccesso al multiplo di 50 cr: Comune 1, Non Comune 1,5, Rara 2, Molto Rara 3, **Epica 4**, Leggendaria 5».
  Davide ha **già ricalcolato con essa tutto il catalogo del §10**: una Batteria Rossa da 5 PM passa da 1.000 a
  1.950 cr, una Batteria Matrice da 10 PM da 3.000 a 13.500, la pergamena di Cura Ferite 3 da 150 a 250. Nei dati
  sono entrate le **cifre scritte nelle tabelle**, lette dal testo del manuale; la formula serve a verificare che
  tornino. Le due voci in cui non torna restano come il manuale le scrive: Pietra della Vigilanza 4.000 cr (la
  formula darebbe 12.600) e Guanti da Combattimento Mistico 3.000 cr (13.800). Il «prezzo per PM» delle Batterie e
  il «vendita = creazione × 2» dei Consumabili non esistono più. **A.262 chiusa dalla stessa risposta**: l'Epica ha
  il suo coefficiente e i quattro Artefatti di Grado V hanno un prezzo.
- **A.263 — l'Anello con Rigenerazione 9 è di Grado IV, potenza Molto Rara e SnT 4** (Magia 1.17 §25.4; la 1.11
  diceva Grado III e SnT 3). I tre valori adesso si accordano con le tabelle del §10.1 e del §7.10, quindi
  l'eccezione che il lotto 181 aveva dovuto dichiarare (`snt_eccezione`) **è stata tolta**: non c'è più niente
  da eccettuare. Prezzo invariato (1.500 × 3 × 3 = 13.500 cr): il manuale non dà il costo di costruzione di questo
  anello, lo dà la A.256, e la A.261 dice che i prezzi non si ricalcolano. Che con il Grado IV i reagenti
  costerebbero 2.000 cr invece di 1.000 (§24.5), e quindi il prezzo 22.500, è scritto nel dato come **ipotesi**.
- **A.265 — la CyberArma ha potenza Rara, Grado III e SnT base 3**; la SnT effettiva è **2 per il Tecnomante, 1 per
  un Custode e 0 per il Custode che l'ha costruita e la usa come propria arma personale** (Armamenti 0.83 §7.25;
  Magia 1.17 §§24.1–24.2). Vale per l'originale e per le due conversioni: «Capacità della riserva e modulatore SIN
  non cambiano questa scala». Prima nei dati l'originale era «Comune» con SnT 2 e la catena non tornava. Il valore
  indicativo dell'originale è ora scritto nel manuale: **7.500 cr** (1.250 di costruzione × 3 × 2), e resta un
  pezzo unico che non si compra dal catalogo. Nel progetto di Paradise si legge **quale** delle quattro SnT si
  applica, con la scala intera accanto.
- **A.266 risolta.** Il Giocatore 0.63 §2.16.1: «Una carica CEC contiene 10 UE; mediante il trasformatore dedicato
  viene trasferita integralmente in un tampone da 100 cariche NEC da 0,1 UE ciascuna». È il modello che l'app ha
  dal lotto 146: la nota dei dati passa a quel testo e il `TODO(Davide)` di `dotazioni.json` è stato tolto.

Nessuna conseguenza per i sette: nel file di un personaggio non c'è nessun prezzo, e solo due di loro (Dimitri e
Lucas) hanno un oggetto il cui prezzo di catalogo cambia — la Batteria Matrice Rossa da 10 PM, 3.000 → 13.500 cr.
Il valore del FIAT LUX non cambia (126.510 + 62.600 = 189.110 cr): nessuna delle sue voci è un Artefatto.

**Domanda nuova, aperta: A.268 — da che livello parte l'adeguamento delle Abilità.** Vedi
`docs/pacchetto-per-davide-2026-11-14-lotto195.md`. Il primo numero libero diventa **A.269**. Delle sei del lotto 181 restano
aperte **A.260** (il consumo delle conversioni della CyberArma, colpi o Round) e **A.264** (di quanto cala il valore
di un accumulatore di ricambio scarico); A.261, A.262, A.263 e A.265 hanno risposta. Resta aperta la **A.267** e
resta la **A.246**, che è una decisione del Direttore al tavolo.

## 14/11/2026 — lotto 196, l'istantanea dello stato (nessuna domanda nuova)

Non una decisione di Davide: una regola nostra, scritta qui perché cambia come si leggono tutte le righe di prima.

**`personaggi/` è una copia locale, non «i file veri».** Il 14/11/2026 conteneva file del 4 ottobre (Dimitri), del
7 (Oshi), del 25 (Botha, Duncan, Michele, Pablo) e del 10 novembre (Lucas), con in mezzo due serate di gioco, i PX
del 26 ottobre e la migrazione dei Talenti. Anche la cartella «FILE PG» su Drive è ferma al 4 ottobre. Da adesso
ogni affermazione sui personaggi porta la data del file su cui si basa, e dove un lotto ha bisogno dello stato vero
per decidere si dice che serve la copia fresca (CLAUDE.md, «Regole permanenti di lavoro»).

**La A.268 del pacchetto del lotto 195 è stata riscritta** per questo: diceva «per sei di loro sono due livelli»
come se fosse un fatto, mentre era una lettura di ottobre. Adesso dichiara la data della nostra copia e chiede due
cose — a che livello sono davvero i sette, e se l'adeguamento si fa dopo le salite o ai livelli di adesso.

Il meccanismo: a fine sessione Mutant scrive uno zip (personaggi, veicoli, PX e `stato-mutant.txt`) in una cartella
che Davide sincronizza col cloud, e di lì arriva a noi; la cartella la sceglie lui dalle Impostazioni, le istantanee
sono venti, non diventano mai la cartella dei dati e non entrano in git. `docs/diff-lotto196-2026-11-14.md`.

Nessuna domanda nuova: il primo numero libero resta **A.269**.

## 14 novembre 2026, sera — Lotto 197: i venticinque PNG generici dal file di dati di Davide (`docs/diff-lotto197-2026-11-14.md`)

Recepiti **Mostri 0.67**, **Direttore 0.51** e la fonte di dati `SIMPLY_RPG_PNG_Abilita_v0.67.json`
(`docs/manuali-txt/png-abilita-0.67.json`). Le tre verifiche del lotto 190, rifatte sull'edizione nuova: lo sha256
del Word dichiarato dal JSON **coincide**, i nove numeri di controllo del Doc E&L tornano, e le **3.600 voci**
(25 modelli × 6 Gradi × 24 Abilità) sono coerenti senza eccezioni. Il profilo delle Abilità del JSON è il
**4/7/9/4** del lotto 192 su tutti e venticinque, con 127 punti base e i limiti che le formule del §8.7 danno da
sé.

**Nessun profilo è più in revisione.** Il 12 e il 13 novembre Davide ha approvato i diciotto che mancavano e li ha
consolidati: ogni modello ha sei Specializzazioni (livelli 1, 4, 8, 12, 16, 20), cinque Maestrie (2, 6, 10, 14, 18)
e nove Talenti Liberi (i dispari dal 3 al 19) — 150 + 125 + 225 voci. I modelli passano da dieci a venticinque:
641 celle cambiano nei dieci che c'erano già, fra il profilo 4/7/9/4 e il ricalcolo degli attacchi, dei danni e
dell'Iniziativa ai livelli raggiunti. **I nemici già salvati non cambiano**: il modello è uno stampo, usato una
volta alla creazione (`node tools/png-prima-dopo.mjs --nemici=<cartella>`, sola lettura, li elenca).

**La regola da non rompere** (Direttore §9.6.2): i valori pronti comprendono già i benefici fissi delle
acquisizioni raggiunte, **una volta sola**. L'app non risomma niente: aggiunge EQ una volta e lascia i benefici
condizionati al Direttore.

**Mostri senza Ferite (§9.9), chiusa a metà e detto quale metà.** Fatto: i due sistemi di salute sono dichiarati in
`data/formato_nemici.json` → `sistema_salute`, con la conversione già applicata (fattore 1,30, arrotondamento per
eccesso, esempi ricalcolati dal validatore), e ogni modello generico porta `PV_e_Ferite` — l'Agente di I Grado resta
a 16 PV, la verifica che il blocco E&L chiede. Nessuno strumento dell'app moltiplica i PV di una scheda. Manca: il
comportamento al tavolo (Ferita diretta −5 PV, cura +5, 0 PV fuori combattimento senza contatore, ritorno
all'attività), elencato in `sistema_salute.da_fare` e da fare insieme alla rigenerazione delle 341 creature sulla
0.67. Fino ad allora `esempi/nemici/` è dichiarato alla 0.47 come **corpus** in `edizioni_in_attesa`.

- **Nuove domande: A.269** («Spada» nelle tabelle di Classe contro «Arma da guerra» nella tabella degli armamenti
  astratti: applicato come alias dichiarato, con il motivo) e **A.270** (il Lottatore di I Grado torna senza
  Parata, mentre la A.206 del 30/10 aveva deciso che para a mani nude fin dal I Grado: ho seguito il blocco
  approvato del 12/11, più recente, ma una decisione che si rovescia va confermata). Il primo numero libero
  diventa **A.271**.

## 15 novembre 2026 — Lotto 199: la prima istantanea vera (`docs/diff-lotto199-2026-11-15.md`)

**L'istantanea è arrivata e il meccanismo del lotto 196 funziona.** `mutant-stato_2026-11-14_2004.zip`, scritta il
14/11 alle 20:04 dal PC di Davide, è in `F:/REPOS/mutant/istantanee/` (zip e copia aperta in sola lettura, fuori da
git, riconosciuta da sé dalla guardia perché contiene file con `"formato": "mutant-personaggio"`). **Da qui in
avanti ogni affermazione sui sette porta la data di questa istantanea, non quella dei file locali.**

**A.268 — RITIRATA** *(15/11/2026)*. Chiedeva a che livello fossero i sette, perché la copia locale di ottobre ne
dava sei al livello 6. L'istantanea dice che sono **tutti e sette al livello 7** (Botha 1010, Duncan 1002, Dimitri
906, Lucas 1022, Michele 1006, Oshi 1008, Pablo 1012 PX; `regimeTalenti: 2`, nessun `regimeAbilita`, `ferite: 0`):
il passaggio è 7 → 8, un livello solo, monte 21 punti, esattamente come il blocco approvato dell'11/11. La domanda
nasceva dalla nostra copia vecchia e non da un'ambiguità dei manuali. Resta scritta come ritirata, col motivo.

**La A.267 non è bloccante al tavolo.** Sui file veri, delle **33** Abilità che cambiano categoria passando al
profilo 4/7/9/4 **tutte e 33 salgono**: 46 VA in salita, **zero in discesa**, per tutti e sette. La procedura
dell'adeguamento parte per tutti. La domanda resta aperta perché il caso esiste (il Predicatore d'esempio lo
subisce) e il §8.3.1 non dice se compensare.

**Quello che la verifica ha chiuso, punto per punto:** monte 14 per tutti e sette al livello 7 (lo strumento dice da
sé «prima fallo salire all'8, poi 21 punti»); i Guanti di Lucas **indossati**, 6 CM su 6 col valore di prima
conservato (conversione del lotto 171 esatta); la Batteria Matrice a 13.500 cr quadra con la formula e ce l'hanno
**Dimitri e Lucas**, mentre i due prezzi che non quadrano (Guanti 3.000 contro 13.800, Pietra della Vigilanza 4.000
contro 12.600) sono **entrambi di Lucas** — il dettaglio che mancava alla A.261; nessun blocco `morente` in nessuno
dei 37 file, quindi il lotto 193 si applica senza cancello; PX e livelli coerenti, nessuno sfalsato, e **nessuno ha
ancora i PX per il livello 8** (soglia 1050: a Lucas ne mancano 28, a Dimitri 144), quindi la destinazione del
blocco approvato richiede una serata di PX o la concessione della A.187.

- **Domanda nuova, aperta: A.271 — che CyberArma ha Dimitri.** Nel file dell'11/11 ha
  `armi:cyberarma-batteria-verde` impugnata, con riserva di 5 CM: è la voce con la riserva interna, che la scheda
  delle opzioni elencava fra gli sviluppi successivi. Nessun frammento Viola, nessun modulo SIN, `progetti_master`
  vuoto. O è l'arma di Park registrata con la voce sbagliata (va ricondotta), o è un'altra arma e il progetto di
  Paradise non ha un esemplare su cui lavorare. Simulata la consegna: **non si ferma**, aggiorna quella voce senza
  crearne una seconda (A.231 rispettata), ma lascerebbe insieme la riserva interna di CM e l'alimentazione a PM
  personali, che la A.251 dichiara incompatibili, e scriverebbe nello storico il focalizzatore Viola di un'arma che
  non l'ha mai avuto. Niente toccato. Il primo numero libero diventa **A.272**.

**Due cose nei dati veri di Davide, segnalate e non toccate:** la **Neverlost è doppia** nel registro (due record a
quindici secondi uno dall'altro il 14/11, uno del gruppo completo e uno di Pablo vuoto) — `esemplare_unico` è
applicato solo in `profiliCreabili`, cioè nell'elenco dei profili creabili, e non nella scrittura del record; e il
**FIAT LUX sul suo PC è `veimvozx57q0`**, non `veimuu14mqa0` come nella nostra copia di ottobre (nessuno
sdoppiamento: `tools/fiat-lux.mjs` ne conta uno).

**Un difetto da sistemare prima della serata dell'adeguamento, fuori dall'ambito di questo lotto:**
`tools/adegua-abilita.mjs` non usa `src/cartella.js → fileAttuale` e sulla cartella vera pianifica **37
personaggi invece di 7**; `--annulla NOME` prenderebbe il primo file con quel nome (la versione del 26 ottobre) e
lascerebbe adeguato l'attuale, dicendo di aver annullato. Si vede solo su una cartella vera, perché la copia locale
ha un file per personaggio.

**L'istantanea, completata (parte D):** `CARTELLE` aggiunge `nemici`, `scontri` e `scene` (fuori apposta `mappe` e
`galleria`, che sono immagini: un'istantanea da 50 MB non arriva da sé); `stato-mutant.txt` **esce** dallo zip
perché diceva le stesse cose dell'indice e c'era solo se Davide apriva la voce C (si continua a leggerlo per gli
zip già fatti); l'indice passa alla **versione 2** e porta Classe, PX (da `scelte.puntiEsperienza`: li cercava in
`px` e tornavano sempre null), regimi, Ferite e `attuale` sul file attuale di ciascuno; `px/` era già prevista ed è
arrivata vuota, perché i PX stanno nei file dei personaggi. E la riga di inizio sessione conta i **personaggi** e
non i file: diceva «37 personaggi» invece di sette.

## 15 novembre 2026 — Lotto 200: un personaggio, non un file (`docs/diff-lotto200-2026-11-15.md`)

Nessuna risposta nuova di Davide: è la correzione del difetto trovato chiudendo il 199, prima della serata
dell'adeguamento.

**Il difetto.** `tools/adegua-abilita.mjs` non usava `src/cartella.js → fileAttuale`: sulla cartella vera (37 file
per sette personaggi) pianificava 37 righe, `--applica` scriveva anche nelle versioni vecchie e **`--annulla NOME`
prendeva il primo file con quel nome** — la versione del 26 ottobre — la riportava indietro e lasciava adeguato il
file attuale **dicendo di aver annullato**. Alla serata è l'unico attrezzo di sicurezza, e mentiva. Si vedeva solo
su una cartella vera, perché la copia locale ha un file per personaggio: è per questo che era passato.

**La classe del difetto, non il caso.** Censiti tutti gli strumenti che leggono `personaggi/*.json`. Scrivevano
senza scegliere l'attuale (difetti corretti): `adegua-abilita`, `migra-parata` (riscriveva tutte e cinque le
versioni), `riserve-intere` (metteva la riga A.252 nello storico anche nelle vecchie). Leggevano per file
(corretti, adesso contano per personaggio e dicono su quale file): `prezzi-prima-dopo` (stampava «37 personaggi»),
`caricatori-prima-dopo`, `riserve-da-convertire`, `fiat-lux`; `incantesimi-da-classificare` contava già per
personaggio ma con una regola sua, e ora usa `fileAttuale`. Lasciati con il motivo scritto, perché devono vedere
ogni file: la copia zip di sicurezza, `pulizia-personaggi`, `cerca-personaggi`, la guardia e gli strumenti che
copiano cartelle intere. Non applicabile: il validatore (valida `data/`), `png-prima-dopo` (legge `nemici/`), gli
strumenti su un file indicato a mano e i generatori degli esempi. La scelta sta ora in un posto solo,
**`tools/personaggi-cartella.mjs`**; prima era scritta due volte e mancava a tutti gli altri.

**La A.240 dove il record si scrive.** La Neverlost doppia dell'istantanea del 14/11 nasce dalla regola applicata
solo in `profiliCreabili`, cioè nell'elenco di quello che si può creare: una pagina aperta prima della prima
creazione passa. Adesso `erroreEsemplareUnico` (`src/veicoli.js`, funzione pura) e `PUT /api/veicoli/<id>` danno
**409** al secondo record di un profilo unico, dicendo quale c'è già; un record già scritto si continua a salvare,
altrimenti un doppione esistente non si potrebbe più correggere. Il record di troppo lo cancella Davide.

**Una cosa nuova vista sui dati veri.** Il file attuale di **Pablo** rimanda al veicolo `veimuu14mqa0` e quello di
**Lucas** a `veimv15h6e40`: nel registro di Davide non esistono (il FIAT LUX è `veimvozx57q0`, e il riferimento a
quello è sparito dai file di Pablo dal 2 novembre). Un riferimento che non punta a niente non è un doppione, ed è
peggio: il mezzo non si apre. `tools/fiat-lux.mjs` adesso lo dice; niente toccato, si rimette dalla tab Veicoli.

- **Domanda nuova, aperta: A.272 — da che livello si fa l'adeguamento delle Abilità.** Tutti e sette sono al
  livello 7 con PX fra 906 e 1022 e la soglia dell'ottavo è 1050: nessuno ce l'ha. Il monte di oggi è **14** punti
  (§8.3.1, 7 per Grado), quello del blocco approvato dell'11/11 è **21** al livello 8. Tre strade, e decide Davide:
  una serata di PX, la concessione della A.187, o l'adeguamento adesso al livello 7 con 14 punti. Nel frattempo la
  procedura calcola il monte dai dati e non scegli al posto suo. Il primo numero libero diventa **A.273**.

**I test che devono restare verdi sempre** (`tests/un-personaggio-non-un-file-200.test.js`,
`tests/strumenti-per-personaggio-200.test.js`, `tests/esemplare-unico-200.test.js`), tutti su una cartella di
collaudo **come quella di Davide** (`tests/cartella-come-davide.mjs`: sette personaggi, cinque versioni datate
ciascuno): nessuno strumento pianifica più voci dei personaggi che ci sono; `--annulla` non dichiara di aver
annullato un personaggio il cui file attuale è ancora adeguato; applica e annulla non toccano un byte delle
versioni vecchie e la cartella torna identica; il secondo record di un esemplare unico riceve 409. I primi due sono
stati provati **rossi** prima della correzione.

## 15 novembre 2026 — Lotto 201: un riferimento che non punta a niente (`docs/diff-lotto201-2026-11-15.md`)

Nessuna risposta nuova e **nessuna domanda nuova**: la diagnosi prova che è un veicolo solo, ricreato tre volte, e
non due mezzi diversi che Davide vuole tenere. Il primo numero libero resta **A.273**.

**Il caso.** Nell'istantanea del 14/11 il file attuale di **PABLO ZAION** rimanda al veicolo `veimuu14mqa0` e quello
di **LUCAS** a `veimv15h6e40`; nel registro di Davide c'è solo `veimvozx57q0`, il FIAT LUX. Per l'app quei mezzi non
esistono, quindi la scheda non li apre — e Pablo è il pilota.

**La diagnosi.** Gli uid dei veicoli sono `vei` + `Date.now()` in base 36, quindi **portano scritta la data di
nascita**: lo Scout è stato registrato il **4 ottobre 16:22** (`veimuu14mqa0`, quello di Pablo), il **9 ottobre
15:58** (`veimv15h6e40`, quello di Lucas) e il **26 ottobre 08:29** (`veimvozx57q0`, quello di adesso). Il record del
4 ottobre esiste ancora nella copia locale di Marcello (16/10, revisione 18) e confrontato con quello di Davide
(revisione 21) è **lo stesso mezzo**: stesso profilo, stessi PI 60/36/24, stesse munizioni 400 + 800, stessa energia,
il gruppo proprietario e Pablo alla guida. Nascevano record nuovi perché la guardia dei doppioni di `migraVeicoli`
vale **solo** per i veicoli marcati «del gruppo». Il 2/11 alle 22:30 il riferimento buono è stato tolto dalla scheda
di Pablo con «Togli dalla scheda» (azione legittima, il record resta nel registro) ed è riemerso quello morto di
ottobre; il 2/11 alle 19:56, a quaranta secondi di distanza, sono nati i **due Neverlost** — **correzione al lotto
199**, che li diceva creati il 14/11 a quindici secondi di distanza (avevo letto il campo `aggiornato`, non la
nascita). Perché i record del 4 e del 9 ottobre siano usciti dal registro **non si ricava dai file**: o cancellati a
mano per togliere i doppioni, o perduti nel cambio della cartella dei dati di fine ottobre.

**La classe del difetto.** Un identificativo non cambia mai: è il **record che può sparire**, e chi lo cita non viene
più riconciliato — `migraVeicoli` salta i riferimenti per costruzione (`if (eRiferimento(v)) return v`), e la tab
Veicoli offriva «Togli dalla scheda» solo per i record che esistono, quindi un riferimento rotto non si poteva né
riparare né buttare. Rassegna di tutti i riferimenti fra un file e un altro nel documento del lotto: possono restare
appesi i veicoli citati da una scheda (corretto qui) e i **token della mappa** che rimandano a un veicolo o a un
partecipante che non c'è (segnalato, lotto a parte); non possono la Galleria (l'indice si rifà sui file veri), i PX
(`nonMigrate`), le voci del catalogo (`rif_sostituiti`), e i profili dentro scontri e nemici viaggiano con lo scontro.

**Che cosa fa l'app adesso.** `src/riferimenti-rotti.js` (puro) e, nella tab Veicoli, **una riga** che dice il vero
con l'identificativo scritto e la conseguenza («il mezzo non si apre»), più — **solo in modalità master** — la tendina
dei veicoli che esistono, «Ricollega» (spento finché il Direttore non ha scelto) e «Togli dalla scheda».
**L'app non ricollega da sé nemmeno con un candidato solo:** un collegamento sbagliato è peggio di uno mancante. Il
candidato si riconosce dal **nome** (un riferimento appeso non porta il profilo), confrontato col nome scritto, col
modello e con quello deciso dai dati («FIAT LUX», A.226). `node tools/riferimenti-rotti.mjs` elenca in sola lettura,
`--scrivi` ricollega dove il candidato è uno solo, sul file attuale di ciascuno (lotto 200), con una riga nello
storico, e rilanciato non trova più niente; con due candidati lascia e lo dice. Nel controllo di inizio sessione,
accanto alla riga dell'istantanea, quanti sono e di chi, separando la copia locale dall'istantanea aperta.

**I due test che devono restare verdi sempre** (`tests/riferimenti-rotti-201.test.js`,
`tests/riferimenti-rotti-strumento-201.test.js`, provati col mutante): un riferimento rotto viene segnalato; l'app
non ricollega da sé senza una scelta del Direttore.

## 15 novembre 2026 — Lotto 202: la causa a monte, e lo stesso difetto sulla mappa (`docs/diff-lotto202-2026-11-15.md`)

Nessuna risposta nuova e **nessuna domanda nuova**: il primo numero libero resta **A.273**. Sono le due cose
segnalate e non fatte dal lotto 201.

**A. La guardia dei doppioni vale per tutti i mezzi.** In `migraVeicoli` era
`v.gruppo === true && registro.find(…)`: nasce con la A.91, quando il problema in vista era il mezzo **condiviso**,
e per un mezzo personale il caso sembrava non esistere. Lo Scout dei PG, nei file, non era marcato «del gruppo» —
era una copia locale normale in più schede — e ogni migrazione ne ha fatto un record nuovo: sono i tre del lotto
201 (4, 9 e 26 ottobre). Adesso si confrontano **profilo e proprietario** (il gruppo con il gruppo, un PG con sé
stesso: `stessoProprietario`), e la guardia sta **dove il record si scrive** — `erroreDoppioneVeicolo` in
`src/veicoli.js`, controllo in `PUT /api/veicoli/<id>` per un record nuovo, come la Neverlost del lotto 200 — oltre
che in `migraVeicoli`. **Niente si fonde e niente si cancella**: l'app elenca quello che c'è già con
l'identificativo e la data di nascita (`quandoNato`, dagli uid in base 36) e lascia decidere; un secondo esemplare
vero si dichiara con `mezzo.esemplare_distinto` e passa. **Nel registro di Davide, in sola lettura: nessun altro
doppione oltre ai due Neverlost già noti** (e quei due differiscono anche per proprietario, il caso che la guardia
di prima non vedeva da nessuno dei due lati).

**B. I token della mappa che rimandano al vuoto.** `tokenOrfani` li trovava già e la pagina li **toglieva da sé**:
per un partecipante uscito da uno scontro aperto è giusto ed è rimasto com'era (§6 del lotto della mappa). Due casi
però non sono «è uscito» ma «il record è sparito» — un veicolo non più nel registro, e uno scontro collegato che non
esiste — e lì cancellare in silenzio è la decisione sbagliata presa senza chiedere. **La distinzione che conta:**
una scena collegata a uno scontro che esiste, **anche chiuso o archiviato**, non ha token appesi, perché è il
ricordo di quel combattimento; col criterio ingenuo nelle sette scene della copia locale i token appesi sarebbero
**70 su 76**, un allarme che si impara a ignorare. Con il criterio giusto sono **11, in una scena sola**.
`src/ui/mappa/fonti.js` distingue «chiuso» da «non esiste» (`esisteComunque`) e chi legge dal disco guarda anche
`scontri/archivio/`. Sulla mappa **una riga** per token, con l'identificativo e la data di nascita del record («il
record era del 4 ottobre»); al Direttore la tendina di quello che esiste — con l'identificativo accanto al nome,
perché le due Neverlost erano indistinguibili —, «Ricollega» spento finché non ha scelto, e «Togli dalla mappa»
sempre disponibile. Il motore è quello del lotto 201 (`src/riferimenti-rotti.js`).

**C. Nelle scene di Davide non si conta, e il motivo è nostro:** l'istantanea del 14/11 è stata scritta dal suo PC
**prima** del lotto 199, quindi porta solo `personaggi/` e `veicoli/` (indice di versione 1). Dalla prossima lo
sapremo; lo strumento e la riga di inizio sessione lo dicono invece di tacere.

**I due test che devono restare verdi sempre** (`tests/doppioni-veicoli-202.test.js`,
`tests/token-appesi-202.test.js`), provati col mutante: un secondo record di un mezzo non del gruppo è rifiutato
dove si scrive; un token appeso non si ricollega senza una scelta del Direttore. Aggiornato
`tests/esemplare-unico-200.test.js`, perché due Scout del gruppo adesso **sono** un doppione: la regola è cambiata e
il test lo dice.

**Resta segnalato:** un token appeso si vede solo aprendo la scena (la plancia e il Tavolo non lo dicono), e
`esemplare_distinto` non si dichiara ancora dall'interfaccia.


## Lotto 203 — 15/11/2026 — il Bestiario passa al Manuale dei Mostri 0.69

**L'impronta non coincide, e non si è intrecciato niente.** Il JSON dei PNG (`png-abilita-0.67.json`) dichiara lo
sha256 del Word a cui appartiene, e quel Word è la **0.67**: su Drive oggi c'è la **0.69**. Le due fonti non sono
più la stessa edizione, quindi le creature — che vengono dal solo Word e si rigenerano — sono passate alla 0.69,
mentre i **venticinque modelli PNG restano alla 0.67**, dichiarata in `edizioni_in_attesa` col motivo. Intrecciare
numeri del JSON vecchio con prosa del manuale nuovo avrebbe prodotto profili incoerenti senza che nulla sembrasse
sbagliato.

**Da dove vengono i PV, e come si esclude il doppio +30%.** Il §4.2 della 0.69 dice che i PV stampati **comprendono
già** l'aumento del 30% (×1,30 per eccesso) e che **non si riapplica**; il §4.2.1 dà il caso: il Lorath ha 52 PV, e
non si fanno né ×1,30 né ×1,33 né ×1,50. Quindi il generatore **non moltiplica niente**: copia il valore stampato.
Tre reti: il caso del §4.2.1 scritto coi **tre numeri** (40 della 0.47, 52 del manuale, 68 del doppio) e altri
quattro casi di controllo; i quattro Elementali Maggiori, i cui PV si leggono dall'anteprima, provati come
`Math.ceil(prima × 1,3)` e **diversi** da `× 1,3 × 1,3`; e un controllo d'insieme che nessuna scheda superi il
rapporto 1,6 rispetto alla 0.47. `tests/creature-069-203.test.js`.

**Il confronto.** 310 schede portano i PV della 0.69 (307 dal lettore, i 4 Elementali dall'anteprima, 2 Dragomedusa
dal testo del §7.12), **1 creatura nuova** (Viverna della Sabbia, 73 PV), le altre invariate. **Si è aggiornato solo
il campo PV**: gli altri campi che risultavano diversi erano letture incomplete dell'impaginazione nuova, non
cambiamenti del manuale — scriverli avrebbe svuotato gli attacchi di 29 schede e alterato le Abilità di 18.

**Le 32 schede provvisorie restano provvisorie (A.258).** I 30 umani «costruito come PG» e i 2 esempi del Tavolo non
sono nella 0.69: nessuna di loro dichiara di venirne, e il segno «provvisoria» resta dove si vede.

**I nemici già salvati non cambiano** — provato, non ragionato: `tests/nemici-salvati-203.test.js` e, nel browser,
un «Lorath (salvato a ottobre)» riaperto con i suoi 40 PV, l'AR 4, l'Iniziativa +2 e la sua edizione dichiarata, e
il file sul disco non riscritto.

**I mostri senza Ferite (§4.2, §4.2.1).** Una creatura del Bestiario usa i soli PV: niente tracciato, niente
penalità da Ferite, nessuna Menomazione automatica; a 0 PV è **fuori combattimento e non ha contatore di Morente** —
il Morente del lotto 193 vale per i personaggi e per chi ha il tracciato. Una Ferita inflitta direttamente vale
−5 PV ignorando l'AR; uno stato di Ferita curato vale +5 PV; sopra 0 torna attiva al **turno successivo**, e la
conversione non resuscita. La mini-scheda lo scrive **sempre**, non solo a 0 PV: un'assenza non si legge.

**Domande nuove:** nessuna; il primo numero libero resta **A.273**. **Resta aperto:** i PNG generici alla 0.67
finché Davide non pubblica il JSON dell'edizione corrente, e le 151 pagine che il lettore non legge per intero
sull'impaginazione nuova.


## Lotto 204 — 16/11/2026 — il Bestiario arriva alla 0.69 campo per campo

**Perché il lettore perdeva le righe.** Censite tutte le etichette delle 458 tabelle, invece di indovinare: **una
causa domina**, la 0.46 chiamava «Protezioni e Difese» la riga che la 0.69 chiama **«Armatura e Difese»** (149
schede), e senza quella riga mancavano AR e Difese, due campi obbligatori — la scheda non si scriveva affatto. Le
altre cause, tutte di forma e non di contenuto: il tipo di danno separato da una virgola («Naturale, Perforazione»
per «Naturale Perforante»), che mandava **395 attacchi di 200 schede** fra le capacità; i modi di movimento scritti
in un'etichetta («Terra, scavo e volo»), risolti con una regola che separa i modi e non con un elenco di etichette;
«Passo 6 / Corsa 12 / Scatto 18 Q»; l'AR «interamente magica»; le due Difese col punto e virgola; «Contatto» come
portata; le due forme dei licantropi in una cella. **Non** erano celle su più righe, tabelle spezzate, intestazioni
ripetute o campi passati a prosa. **Le schede del manuale che restano fuori passano da 152 a 1**, quella che non è
una creatura; gli attacchi non letti da 395 a 99, tutti con un motivo vero (Salvezza invece di VA, due fasi in una
cella, danno senza Natura).

**Che cosa erano le «151 pagine»:** schede di creature, non capitoli di regole — Vampiro, Lich, Beholder, i
licantropi, i diavoli, gli Yuan-ti. Il lavoro era grande di numero e piccolo di causa.

**La regola, ora nel codice** (`src/provenienza-bestiario.js`): *una lettura incompleta non si scrive mai sopra un
valore buono*. Un campo o si legge per intero, e allora si scrive con l'edizione da cui viene, oppure si dichiara
non letto, e allora si tiene quello di prima — con scritto da dove viene. La provenienza sta **sul campo**, non
sulla scheda (`_bestiario.campi`), perché «mezzo e mezzo» sia un'informazione invece di una sorpresa. Il test è
stato provato in rosso con un mutante, e il caso che lo rende rosso non è una lettura **vuota** ma una lettura
**parziale**: due attacchi su cinque è plausibile, non è vuoto, ed è sbagliato.

**Al tavolo:** nella mini-scheda una riga tenue col ⚑ che nomina i campi non correnti e **si spegne da sé** quando
la scheda è tutta all'edizione corrente, come il segno delle provvisorie del lotto 183.

**Il conto** è dichiarato in `corpus.campi` e preteso dal validatore, che controlla anche che **ogni campo rimasto
indietro su 50 schede o più abbia il motivo scritto**: un elenco di numeri senza il perché non si può
ricontrollare. Le schede che restano miste lo sono per una sola ragione di fondo: la 0.69 ha spostato informazione
dalle schede alle pagine «regole comuni» di ogni blocco, e il lettore le aggancia solo ad alcuni blocchi.
Agganciarle a tutti è il lotto successivo.

**La Taglia non si è toccata** (A.167): l'importatore la deduce da «spazio ≥ 2 × 2» e i generatori per blocco non
lo hanno mai fatto; rigenerando, 86 schede si sarebbero trovate una Taglia che il manuale non scrive. Un valore
dedotto non si scrive sopra un'assenza voluta.

**Domande nuove: A.273** (le creature a due forme: configurazioni come la A.203?), **A.274** (attacchi col danno
scritto senza la Natura: «Naturale» per impostazione?), **A.275** (la Taglia si deduce dall'ingombro?). Il primo
numero libero diventa **A.276**. **Resta aperta** la richiesta del 203: il JSON dei PNG rigenerato dall'edizione
corrente.


## Lotto 205 — 16/11/2026 — il Bestiario si chiude sulla 0.69

**Le pagine «regole comuni» di ogni blocco si agganciano per posizione.** Il primo tentativo cercava i titoli che
finiscono per «regole comuni» o «regole operative»: ne trovava **20 su 57**, e i blocchi che il manuale apre con
un altro titolo («Non morti spiriti e signori», «Geni e guardiani elementali») finivano inghiottiti dal
precedente — «Fauna terrestre acquatica e volante» si sarebbe presa 161 schede, draghi e demoni compresi. La
struttura vera è posizionale: *una sequenza di pagine senza schede in mezzo apre un blocco, e le schede che la
seguono gli appartengono*. Sono **57 blocchi** e coprono **tutte le 436 schede del catalogo**. Due limiti
dichiarati: solo dal capitolo 8 (nel 7 la posizione direbbe il falso — «La Covata regole comuni» finirebbe addosso
a 37 schede che non ne fanno parte), e le pagine che **continuano una creatura già passata** non aprono il blocco
nuovo.

**Il Bestiario oggi: 493 schede — 255 complete, 206 miste, 32 provvisorie.** Il ⚑ si spegne su 43 schede in più
del lotto 204. Le miste restano per tre ragioni nostre e dichiarate: le capacità (158) perché alcune regole comuni
stanno in una **pagina finale** che segue le creature invece di precederle, e la regola di posizione guarda
indietro; le Abilità (68) perché scritte con una condizione che il formato non tiene; le note (55) perché portano
le nostre annotazioni, che il manuale non scrive in quella forma.

**Gli attacchi: 174 restano fuori dall'elenco, ma 127 non sono attacchi** — si risolvono con una Salvezza o una
Prova, o sono prese senza danno, e stanno fra le capacità dove si leggono. Dei 47 che resterebbero da tirare, **43
aspettano una risposta** (24 la A.274, 19 la **A.276** nuova: il danno a due fasi in una cella) e 4 sono casi
singoli in cui il manuale non dà il dato in una forma che il formato possa tenere.

**La regola del 204 non si è allentata: si è stretta due volte**, e tutte e due per un danno trovato. Il controllo
di non-regressione ha visto il Capoguerra orco passare da tre attacchi a due (ora un elenco più corto di prima è
una lettura parziale, sempre) e una creatura **nuova** perdere gli attacchi letti perché uno dei tre si risolve
con una Salvezza (la regola protegge un valore buono: dove non ce n'è nessuno non c'è niente da proteggere). La
prova sulla plancia ha trovato il Lich con le capacità del Polpo. E la condizione di un attacco ora **si porta
dietro**: il Calpestare del Triceratopo non diventa un attacco sempre disponibile perché la 0.69 scrive il «solo
contro una vittima già A Terra» nella prosa.

**Domande nuove: A.276** (un attacco con due danni in sequenza: due attacchi distinti, o uno con la seconda fase
come promemoria?) e **A.277** (la «pagina finale» di un blocco: resta dov'è o va prima delle creature?). Il primo
numero libero diventa **A.278**.


## Lotto 206 — 16/11/2026 — gli Armamenti 0.86, e le risposte di Davide del 15/11

**Cinque risposte nuove in coda alla sezione 7 del Doc «Per Davide», tutte del 15/11/2026.** Registrate qui tutte e
cinque; di queste il lotto 206 ha applicato la A.260, le altre quattro vanno in lotti a sé e sono dichiarate.

- **A.260 — Alimentazione della manifestazione della CyberArma (risposta del 15/11/2026). APPLICATA.**
  «La CyberArma convertita è un'arma ravvicinata e non effettua Raffiche. L'attivazione consuma 1 CM intero oppure
  1 carica intera di NeC rosso e alimenta la manifestazione per **10 Round consecutivi, indipendentemente da
  attacchi, colpi o Azioni**. Trascorsi i 10 Round serve una nuova carica. Non si usano frazioni; il precedente
  riferimento a «10 colpi» è superato. Gli altri costi restano invariati.»
  *Perché conta:* la A.236 (02/11) diceva 10 Round, la A.251 (06/11) diceva 10 colpi e l'app seguiva quella perché
  più recente, gli Armamenti 0.83 — pubblicati dopo entrambe — tornavano a dire 10 Round. Non è «un manuale contro
  una risposta» (il caso della A.270): è una **risposta che supera una risposta**, e si applica la più recente. Il
  «ogni 10 colpi» resta scritto una volta sola, nella nota che dice che è superato: una regola che cambia senza il
  suo perché, fra sei mesi, qualcuno la rimette come stava. Per Dimitri (Tecnomante, 5 CM) le due letture
  coincidono finché attacca una volta per Round; con due attacchi per Round la carica gli durerà il doppio.

- **A.267 — Adeguamento straordinario e possibile diminuzione del VA (risposta del 15/11/2026). Da applicare, lotto
  a sé.** «Si adeguano prima categorie e basi al nuovo profilo. Se questo riduce il VA personale di un'Abilità, la
  diminuzione è accettata e non genera compensazioni automatiche né conservazione del valore precedente. Il
  giocatore può impiegare normalmente i 21 punti liberi dell'adeguamento, rispettando i limiti. Qualunque eccezione
  del Direttore deve essere separata, esplicita e registrata.» *Sblocca la procedura del lotto 194*, che oggi si
  ferma quando un'Abilità scenderebbe di categoria (nessuno dei sette la subisce, il Predicatore d'esempio sì).

- **A.268 — Livello corrente dei sette PG (risposta del 15/11/2026).** Conferma l'istantanea: tutti e sette al
  livello 7, un solo avanzamento dal 7° all'8°, poi l'adeguamento con 21 punti complessivi. La domanda era stata
  **ritirata** dal lotto 199 perché nasceva dalla copia vecchia: Davide ha risposto comunque, e la risposta
  conferma quello che l'istantanea diceva.

- **A.269 — Terminologia dell'arma generica (risposta del 15/11/2026). Da applicare col lotto dei PNG.** «"Armi da
  Guerra" è il nome dell'Abilità; "Spada" è l'arma specifica; "Spade" è la Specializzazione. La voce astratta "Arma
  da guerra" deve essere rinominata "Spada", con profilo 1d8, una mano, ravvicinata. "Arma da guerra" non deve
  restare come arma separata né come alias.» Tocca `data/png_generici.json`, fermo alla **0.67** in attesa del JSON
  dei PNG dell'edizione corrente (lotto 203): si fa con quel lotto. L'alias dichiarato dal lotto 197 va tolto.

- **A.270 — Parata a mani nude del Lottatore (risposta del 15/11/2026). Già applicata dal lotto 197.** Il PG
  Lottatore conserva la A.206 e para a mani nude dal I Grado; il **PNG** Lottatore generico segue il Mostri 0.67 e
  0.69 (Schivare 13 al I Grado, parata dal II). «Parata a Mani Nude Migliorata» resta un Talento distinto. È
  esattamente ciò che il lotto 197 aveva applicato come ipotesi dichiarata: la risposta la conferma.

**Gli Armamenti sono alla 0.86 (15/11, 17:37), e le 218 voci d'arma del catalogo vengono da lì.** Il corpo della
0.86 è identico a quello della 0.83 recepita: l'unica aggiunta è il §7.27, le cinque armi lunari dei Mutanti, che
restano un lotto a sé. Dal confronto riga per riga **cinque valori cambiano**, tutti e cinque su campi che si
vedono in combattimento: Colt Hammershot capacità **6 → 4** (il manuale lo dice tre volte: «tamburo fisso da
quattro colpi»), Bolter 13 gittata **15 → 20**, Bolter 20 capacità **25 → 30**, Lanciagranate Deathlock Drum e
Lanciafiamme Purifier MOV **0 → −3**. **Nessuna famiglia si è spostata e nessuna Specializzazione cambia**: delle
41 che il manuale nomina nella prosa, zero differiscono dalle nostre, quindi nessuno cambia il +1 VA e il +1 danno.
Le altre dieci tabelle del catalogo degli Armamenti — protezioni, munizioni, accessori, dispositivi — restano alla
0.74, dichiarate col motivo.

**Niente cancello, e il perché.** Delle 14 armi dei sette (istantanea del 14/11) **una sola cambia, per una sola
persona**: la Colt Hammershot di Michele. Un cancello come il `regimeAbilita` del lotto 192 vorrebbe dire
lasciargli un revolver da 6 colpi che il manuale dice averne 4 — al tavolo più sbagliato del cambiamento. E niente
diventa invalido: Michele ha 3 colpi in canna, sotto il nuovo massimo. I file dei personaggi non sono stati
toccati.


## Lotto 207 — 16/11/2026 — le cinque risposte del 15/11 applicate, e la A.272 che era già risposta

**A.267 — Adeguamento straordinario e diminuzione del VA: APPLICATA.** Testo approvato (E&L e Doc, 15/11,
identici): «Si adeguano prima categorie e basi al nuovo profilo. Se il VA personale diminuisce, la diminuzione è
accettata: non si conserva automaticamente il valore precedente e non si assegna una compensazione automatica. Il
giocatore usa normalmente i 21 punti liberi, nei limiti previsti. Ogni eccezione del Direttore è separata,
esplicita e registrata.» Quindi: **la procedura di adeguamento non si rifiuta più** quando un'Abilità scende di
categoria (il lotto 194 si fermava, ed era giusto senza una risposta); il VA scende davvero; niente compensazione
e niente valore conservato; e l'eccezione **non la fa la procedura** — è il ✎ di «Modifica master» sul VA, che
chiede il motivo e scrive la sua riga, cioè «separata, esplicita e registrata». La discesa resta **detta** nel
piano, nella riga di registro del file (`scendonoA267`, coi due VA) e nel pannello del giocatore. Il solo caso del
repo è il **Custode d'esempio** (Artefatti P→G, Intrattenere G→N), che è il profilo del Custode approvato l'11/11;
sui sette veri la discesa non si presenta (zero VA in discesa).

**A.268 — Stato dei sette PG: risolta, niente da applicare.** La domanda era stata **ritirata dal lotto 199**
perché l'istantanea del 14/11 l'aveva chiusa; Davide ha risposto comunque e la risposta conferma: tutti e sette al
livello 7, un solo avanzamento 7→8, poi l'adeguamento con 21 punti complessivi.

**A.269 — «Armi da Guerra», «Spada», «Spade»: APPLICATA.** «La voce "Arma da guerra" va rinominata "Spada",
profilo 1d8, una mano, ravvicinata. Non resta come arma separata né come alias.» La riga della tabella degli
armamenti astratti dei PNG si chiama ora **Spada** (`RINOMINA_A269` in `tools/importa-png-generici.mjs`, la stessa
via con cui una risposta vale sul manuale) e l'`alias_armi` che il lotto 197 aveva dichiarato non nasce più: una
riga aggiunta, otto togliate in `data/png_generici.json`. Resta una **frase del manuale**, non un dato: la prosa
del §9.6 dice ancora «Assaltatore con arma da guerra e scudo», ed è testo di Davide, riletto dal Word a ogni
importazione.

**A.270 — Parata a mani nude del Lottatore: già applicata dal lotto 197.** La risposta conferma l'ipotesi
dichiarata: il PG conserva la A.206 e para dal I Grado, il PNG generico usa Schivare 13 al I Grado e para dal II.
Voce chiusa, niente da rifare.

**A.260 — CyberArma: già applicata dal lotto 206** (10 Round indipendentemente dagli attacchi, non 10 colpi).
Voce chiusa.

**A.272 — da che livello si fa l'adeguamento: RISOLTA, e la risposta era nei blocchi non numerati dell'E&L.** Il
blocco **«Adeguamento approvato delle Abilità e passaggio al livello 8 — 11 novembre 2026»** dice: «La destinazione
dei sette PG è il livello 8, con tre Gradi complessivi… A livello 8 il monte totale spettante è 7 × 3 = 21 punti
liberi… Per i due PG sotto la soglia di PX, il Direttore seleziona le due Schede e autorizza espressamente il solo
passaggio 7 → 8», e aggiunge che **«i nomi dei destinatari non sono stati specificati in questa decisione e non
devono essere dedotti o inventati»**; la A.268 del 15/11 lo ripete. Quindi la destinazione è il **livello 8 con 21
punti** e le strade sono **due** — i PX veri, o l'autorizzazione espressa del Direttore (la concessione della
A.187, che l'app ha già). **Adeguare adesso al livello 7 con 14 punti non è la strada approvata**, e lo strumento
lo dice invece di lasciarlo credere (`stradeDelLivello`, con i PX dal file e la soglia da `px_partita.json`).
Quello che resta non è una domanda ma una **decisione di Davide**: nessuno dei sette ha i 1.050 PX dell'ottavo
(mancano da 28 a Lucas a 144 a Dimitri), quindi o si gioca una serata di PX, o l'autorizzazione serve per tutti e
sette — e i nomi non si deducono.

**A.271 — che CyberArma ha Dimitri: RISOLTA dall'E&L (blocco «Raccordo Armamenti e Veicoli — 11 novembre 2026»),
applicata dal lotto 209 (17/11/2026).** La risposta non era una risposta numerata: stava in un blocco non numerato
dell'E&L, che la nostra copia, ferma al 15/10, non aveva. Dice: «l'attuale CyberArma di Dimitri ha focalizzatore Verde
e non ha ancora il SIN installato, né CM o NeC. Il recupero da Park e le modifiche successive riguardano lo stesso
esemplare: non duplicare oggetto, peso, riserve o benefici», e gli Armamenti 0.86 §7.25.4 lo confermano («È installato
soltanto il focalizzatore Verde… la riserva interna e la conversione a NeC restano interventi futuri»). Nel file di
Dimitri (11/11, istantanee del 14 e del 15/11) la voce era `armi:cyberarma-batteria-verde` con 5 CM: il modello
sbagliato. Applicato: lo strumento `tools/correggi-cyberarma-dimitri.mjs` (sola lettura di suo, `--scrivi` lo lancia
Davide) riporta la voce a `armi:cyberarma` e scrive il focalizzatore Verde; la consegna di un progetto si ferma se
lascerebbe insieme riserva interna e PM personali (A.251 supera la A.236); la voce `cyberarma-batteria-verde` non offre
più l'alternativa dei PM; il progetto dice prima quale configurazione applica. Voce chiusa.

**A.280 — dove sta il centro del settore di 120° della M606 dello Scout: APERTA (lotto 210).** Veicoli 0.19 §10 e l'E&L
dell'11/11 dicono che l'intera struttura (arma e schermo) ha un settore di rotazione orizzontale di 120°, limitato dagli ostacoli
reali; non dicono **centrato dove** (davanti? di lato? dove punta l'artigliere?). Per i cannoni della Neverlost il manuale dice
«frontale», per lo Scout no. *Nel frattempo*: l'app dice «settore di 120° · centro non indicato dal manuale (A.280)» nella tabella
delle armi di bordo e non controlla niente sulla mappa (il motore non sa niente di settori di tiro: serve un'arma di bordo che
spara da una pedina e un centro); lo giudica il Direttore.

**A.281 — le due correzioni +1 al VA di Armi da mischia di Dimitri (2/11): APERTA (lotto 210).** Nel file di Dimitri ci sono due
correzioni del master di +1 al «VA di Armi da mischia», del 2/11 alle 18:32 e alle 18:34, senza motivo. Con il bonus del
focalizzatore Verde ora calcolato (+1 VA d'attacco, +1 Parata, +1 danno), se erano il modo di darlo a mano, il VA è contato due
volte. *Nel frattempo*: non toccate; valgono per ogni arma da mischia (sono sull'Abilità); le annulla Davide da «Modifica master»,
riga per riga, se erano per il Verde.

**A.282 — che cosa fa diventare «Esausto neutro» un cristallo: APERTA (lotto 211).** La Magia 1.19 §6 distingue due stati che la 1.11
confondeva: un cristallo **scarico** (0 PM attuali, conserva colore, capacità e sintonizzazione) e l'**Esausto neutro** (ha perso per sempre
la capacità di trattenere energia, non si ricarica, è materia prima). Il §26.5 dice che i Cristalli Instabili «diventano Esausti quando
perdono definitivamente la capacità», che «l'uso ordinario non riduce tale capacità» e che «la frattura non causa da sola l'esaurimento»;
non dice **che cosa** la fa perdere. *La domanda:* che cosa rende Esausto un cristallo (o una Batteria, una Pietra, i Guanti)? Lo decidi tu
al tavolo, o c'è una regola? *Nel frattempo:* l'app chiama «scarico» un cristallo a 0 PM (prima «Trasparente») e **non rende mai Esausto
nessun contenitore da sé**; `chroma.colori.Trasparente` (chiave invariata, significato nuovo: `ricaricabile: false`) c'è per quando servirà.

**A.283 — Armatura Mistica a 0 PI dell'armatura: l'app deve calcolarlo? APERTA (lotto 211).** La scheda 22.2 (Magia 1.11 e seguenti, rimasta
indietro nei nostri dati fino a oggi) dice che l'incantesimo converte in Magica l'AR dell'armatura indossata e aggiunge il bonus una volta
sola all'AR complessiva, e che **«a 0 PI la protezione dipendente dall'equipaggiamento inutilizzabile non fornisce AR»**. L'app dà il bonus
per tutta la durata dell'incantesimo, a prescindere dall'armatura. Nessuno dei sette ha Armatura Mistica. *La domanda:* basta il
promemoria (il principio dell'app: propone, non obbliga) o vuoi che il bonus si azzeri da solo quando l'armatura è a 0 PI? *Nel frattempo:*
nessun calcolo; la regola si legge nella scheda dell'incantesimo («i»).

**A.284 — ASA o SIA nei nomi degli oggetti: APERTA (lotto 212).** Dal Veicoli 0.18 («Nel 504 PE la SIA è l'agenzia attiva dell'Alleanza,
succeduta all'ASA») i manuali scrivono **SIA**: la «Valigetta investigativa SIA» (Armamenti 0.86 §7.12; l'Equipaggiamento 0.42 ne porta anche il
peso da 3 a 3,5 kg) e «SIA Recon». Il nostro catalogo dice ancora **ASA** («Valigetta investigativa ASA», «Elmetto ASA Recon», «Divisa operativa
ASA», che compare nel Calcolo di Lucas come «Lancio: Divisa operativa ASA −1»). *La domanda:* rinominiamo in SIA tutti gli oggetti ASA del catalogo,
o gli oggetti storici restano ASA (come le «Dotazioni storiche ASA della Neverlost», Armamenti §7.26)? *Nel frattempo:* nessun nome cambia; gli
oggetti degli Armamenti (valigetta, elmetto, divisa) stanno nei file ancora alla 0.74, un lotto a parte. **Esteso dal lotto 213:** il Veicoli 0.19 chiama
«SIA Scout MK4» lo Scout del catalogo (il modello generico, 126.510 cr) e «Scout MK4 ASA» il FIAT LUX, l'esemplare storico dei PG; il profilo del
nostro catalogo si chiama ancora «ASA Scout MK4»: non lo rinominiamo finché non rispondi.

**A.285 — quale dei due record «Neverlost» è quello vero: APERTA (lotto 213).** Nel registro dei veicoli (istantanea del 15/11/2026, sola lettura) ci sono
**due record Neverlost**: `veimvzoj07y0` (del gruppo, revisione 7, conducente Pablo, con le riserve a 100/10/30, il circuito e le munizioni 600/600/—/6, l'ultima
modifica il 14/11) e `veimvzojvax1` (di proprietà di Pablo, revisione 1, del 2/11, con le riserve «da registrare»). Il Veicoli 0.19 §11 dice che la Neverlost
è **un esemplare, non un modello**; la A.240 vuole un solo record. *La domanda:* il vero è quello del gruppo (e quello di Pablo si toglie), o il contrario? *Nel
frattempo:* nessun record si tocca e nessuno si fonde; l'app li mostra tutti e due.

**A.286 — la concessione del livello 8 per i sette: la registra l'app, o ognuno la registri tu: APERTA (lotto 214).** Il Direttore 0.51 §9.8.3 dice che "Davide autorizza il passaggio dei sette personaggi dal livello 7 al livello 8" e che "per tutti il Direttore registra l'avanzamento straordinario senza assegnare i PX mancanti". L'app (A.187) non registra una concessione da sé e **non deduce i nomi**: oggi la registri tu, personaggio per personaggio, in «Modifica master» → «Concedi il passaggio al livello 8» (un tocco ciascuno, con il motivo). *La domanda:* il §9.8.3 vale come l'autorizzazione che serve e per i sette basta il tuo tocco, oppure vuoi che l'app proponga la concessione già pronta per i sette (ma sempre confermata da te, una alla volta)? *E una conferma:* dopo la concessione il Titolo per i PX della partita diventa quello del livello 8 (Esperto ×3), come dice il §9.8.2 («i moltiplicatori dei Titoli seguono il livello raggiunto»), e una partita già assegnata tiene il Titolo che aveva. *Nel frattempo:* l'app fa così — è la lettura letterale del manuale — e non registra nessuna concessione.

**A.287 — Dimitri: l'Intelligenza corretta riduce gli incantesimi liberi?: CAUSA TROVATA, SCELTA A DAVIDE (lotto 216).** *Causa:* non era un dato sbagliato nel file né una regola del Tecnomante. Dimitri ha due correzioni del Direttore del 26/10/2026 (**Intelligenza −2**, Saggezza +2). Gli incantesimi liberi vengono dal modificatore di Intelligenza, e due parti del codice la leggevano in modo diverso: la scheda applica le correzioni prima di contare (6 liberi, quote 16 al 7° livello, 20 all'8°: «18/20»); i controlli (creazione, «Sali di livello», «Da scegliere», storico) leggevano lo stato senza correzioni (8 liberi, 18 e 22). *Dal 216 il conto è uno solo e **conta l'Intelligenza corretta** (`caratteristicheEffettive` in `src/avanzamento.js`), come dice la regola della «Modifica master»: una Caratteristica corretta cambia tutto ciò che ne deriva.* Gli altri sei **non divergevano** (verificato sull'istantanea del 15/11: Lucas, l'altro con quote, non ha correzioni di Intelligenza; gli altri cinque non hanno magia): Dimitri è il solo posto dove il caso si presentava. *Conseguenze per Dimitri, da sapere:* (1) all'**8° livello sceglie 2 incantesimi, non 4** (18/20): lo fa da solo dal tablet, senza forzare niente; (2) al **7° livello**, con 6 liberi, due dei suoi 18 incantesimi superano le quote di oggi e la scheda li tratta come «storico» (senza effetti) finché non sale all'8° (dove tornano nelle quote); (3) i livelli già acquisiti risultano sopra le quote di 2 incantesimi, e la salita lo dice con una riga («perché il Direttore ha corretto l'Intelligenza… non è un tuo errore… puoi procedere») e una finestrella «Procedi comunque», senza bloccare. *La domanda a Davide:* la correzione **Intelligenza −2** del 26/10 voleva ridurre anche gli incantesimi liberi di Dimitri (come fa ora, 6), oppure era solo un aggiustamento dei punti Caratteristica che non doveva toccare la magia (8 liberi, 22 all'8°)? *Nel frattempo:* vale la lettura della regola (6). Se la risposta è «non doveva toccare la magia», si toglie la correzione di Intelligenza e si rifà con un altro strumento, o si decide un'eccezione registrata: l'app non sceglie da sola. *Terza lettura, nota:* `src/calc.js` calcola i liberi anche alla creazione (solo creazione, prima di ogni correzione): coincide con gli altri finché nessuno corregge l'Intelligenza di un personaggio in creazione.


## Lotto 217 — 17/11/2026 — il Doc per Davide rifatto, e le sette risposte del 17/11 (A.273–A.279)

Solo documenti. Il Doc su Drive (modificato il 17/11 alle 17:09:10 UTC) e il Doc «E&L» (17:09:16 UTC) sono stati riscaricati per intero, blocchi non numerati compresi: **nell'E&L c'è un blocco nuovo, «17 novembre 2026 — Risposte approvate A.273–A.279»**, e le stesse sette risposte sono in coda alla sezione 7 del Doc. Nient'altro è cambiato nell'E&L rispetto alla nostra copia del 15/11 (16 righe in più, tutte quel blocco): **non c'è altro che non sia passato dal Doc.**

**Le sette sono approvate come regole, nomenclature e criteri editoriali; nessuna è ancora applicata.** Lo dice Davide stesso («il loro inserimento nei manuali, nel catalogo, nei JSON e nel codice dell'app viene registrato e verificato separatamente»). Sono il lavoro del prossimo lotto (Bestiario e Armamenti).

- **A.273 — Creature con due forme.** Una creatura, una scheda, una pedina; il Direttore sceglie la forma iniziale; il cambio aggiorna ingombro, movimento, attacchi e valori specifici mantenendo identità, iniziativa, PV attuali, condizioni ed effetti; la pedina si ridimensiona rispetto allo stesso punto; le forme non sono creature distinte; stesso principio della Madre delle Murene (A.203). *Oggi:* licantropi e Ammantato hanno la forma di base e non hanno `forme` (le hanno la Murena cucciolo e la Madre delle Murene).
- **A.274 — Attacchi senza Natura.** Nessuna Natura predefinita universale. Naturali solo se la natura fisica è inequivocabile (morso, artigli, pugno, coda, corna, armi e proiettili comuni); soffi, raggi, esplosioni, poteri e attacchi elementali, mistici, consacrati o dell'Oscura Simmetria la dichiarano. L'app importa come Naturali solo i fisici inequivocabili; gli altri restano segnalati finché il manuale non è corretto. *Oggi:* 24 attacchi restano fra le capacità.
- **A.275 — Taglia e ingombro.** Dati distinti; la Taglia si dichiara nel profilo; se manca, «Taglia non specificata» e nessun modificatore; **non si deduce «Grande» da 2 × 2**; le 93 Taglie ricavate per deduzione si controllano e si tengono solo se confermate dal manuale; alle altre 86 nessuna Taglia. *Oggi:* 93 schede dei mostri con la Taglia; la dicitura «Taglia non specificata» non esiste ancora.
- **A.276 — Più componenti di danno.** Un tiro per colpire, tutte le componenti risolte separatamente, ciascuna con la propria Armatura, Natura, resistenza, immunità, effetto; se una è annullata le altre si risolvono; un bonus con Natura diversa è una componente separata; con «componente unica» o conversione espressa dell'intero danno, una sola mitigazione; la Katana Ryūjin resta 1d8+1+1d6 Naturale, Plasma, componente unica. *Oggi:* 19 attacchi con due danni restano fra le capacità.
- **A.277 — Regole comuni nel Bestiario.** Prima delle singole schede, per famiglia o blocco; una regola per un sottogruppo subito prima delle creature; le schede possono rimandare al paragrafo comune precedente ma non dipendere da una «pagina finale». È una correzione al manuale (di Davide). *Oggi:* 158 schede tengono le capacità dell'edizione precedente e lo dicono.
- **A.278 — Sei armi.** Si rinominano in luogo, conservando l'identificativo e aggiornando i valori alla 0.86: Enforcer → **Colt Enforcer**; Jemson 45 → **Colt Jemson 45**; Ironfist 15 → **Bolter 15 Ironfist**; Lanciagranate Ironfist 15 → **Lanciagranate Ironfist** (modulo integrato della Bolter 15 Ironfist). Grafia canonica «Jemson» (con la E): «Colt Jamson 45» nel manuale va corretto. **Bolter 09** e **Lanciagranate Bolter 20** sono superati: tolti dal catalogo acquistabile e **archiviati, non cancellati**; la Bolter 20 corrente non ha lanciagranate integrato. *Oggi:* le sei voci sono come prima; nessuno dei sette le ha (stato del 17/11).
- **A.279 — Profili assenti dall'app.** **Colt Trooper** e **Colt Frontier** entrano fra le armi leggere Capitol acquistabili; il **Modulo al plasma Banshee** entra fra i moduli Bauhaus, **non come arma autonoma** (si acquista e si installa solo su un Banshee compatibile, ha il suo profilo e la sua alimentazione, non si impugna come oggetto indipendente); prezzo e reperibilità dal manuale, disponibilità e valore reale in gioco al Direttore. *Oggi:* non sono nel catalogo.

**Il Doc rifatto** (`docs/per-davide-nuovo.md`) applica i pacchetti dei lotti 209–216 e queste sette risposte: le A.273–A.279 passano dalla sezione 2 alla sezione 3; la A.271 dalla sezione 3 alle Risolte; la A.272 dice da dove viene (blocco dell'11/11, risposta del 15/11 e Direttore 0.51 §9.8.3, non una risposta numerata); la A.284 è estesa allo Scout; A.281 e A.287 sono in sezione 1; la sezione 5 dice che tutti i manuali sono recepiti; la sezione 4 ha l'elenco delle regole che l'app non conta (142 voci e 2 gruppi); la sezione 8 contiene soltanto le quattro cose che Davide fa da solo. Aperte: **A.280–A.287** (otto). Il primo numero libero è **A.288**.

**Una correzione a quanto scritto nei pacchetti 202, 208, 214 e 215:** non è vero che il secondo record Neverlost «si cancella dalla tab Veicoli». Il server non ha un DELETE sul registro dei veicoli e la scheda ha solo «Togli dalla scheda» (che toglie il riferimento, non il record). Il record si toglie a mano dalla cartella `veicoli/` con l'app spenta. Corretto nel Doc (sezioni 2, 4 e 8). **E una seconda:** il pacchetto 213 diceva che lo Scout era «SIA» nel catalogo; il modello si chiama ancora «ASA Scout MK4» (A.284).

**Istantanea più recente su Drive, portata in `istantanee/`:** `mutant-stato_2026-11-17_0909.zip` (17/11 alle 09:09, 7 personaggi). Rispetto al 15/11: tutti e sette ancora al livello 7, stessi PX, il file di Pablo del 17/11 non ha più il riferimento rotto (resta solo Lucas), il registro dei veicoli ha gli stessi tre record, nelle due scene non ci sono pedine appese, Dimitri ha ancora la voce «CyberArma con Batteria Verde», l'Intelligenza −2 e le due correzioni +1 a Armi da mischia. I due conti degli incantesimi coincidono per tutti e sette.

## Lotto 218 — 18/11/2026 — applicate le sette risposte del 17/11 (A.273–A.279)

Nessuna era già applicata. **A.273** (creature a due forme): configurazioni con ingombro e movimento per licantropi e Ammantato; gli attacchi per forma restano aperti (**A.288**). **A.274**: Naturale solo per gli attacchi fisici inequivocabili. **A.275**: le 93 Taglie dedotte dall'ingombro sono tolte, «Taglia non specificata». **A.276**: più componenti di danno, un tiro per colpire (ipotesi nostra: il Successo Magistrale raddoppia la sola prima componente). **A.277**: correzione del manuale, niente da applicare. **A.278**: quattro armi rinominate in luogo (Colt Enforcer, Colt Jemson 45, Bolter 15 Ironfist, Lanciagranate Ironfist), Bolter 09 e Lanciagranate Bolter 20 archiviate. **A.279**: Colt Trooper, Colt Frontier e il Modulo al plasma Banshee. Nuova domanda **A.289**: «moduli Bauhaus» (A.279) o catalogo Capitol (il manuale). Il primo numero libero è **A.290**. Documento: `docs/diff-lotto218-2026-11-18.md`.

## Lotto 222 — 18/11/2026 — le risposte del 18/11 trovate nell'E&L (A.280–A.287 e due blocchi senza numero)

Solo documenti. Doc «per-davide» ed E&L scaricati da Drive il 18/11 (entrambi modificati alle 15:17 UTC: Doc 15:17:07, E&L 15:17:14); copie in `docs/per-davide.md` e `docs/risposte-master-2026-09-26.md`, registro aggiornato (data e impronta). Il Doc non aveva niente di nuovo in sezione 7 rispetto al testo del lotto 217 (solo formattazione); **l'E&L aveva dieci blocchi datati 18/11 che non erano mai passati dal Doc**, uno senza numero (la mappa). Registrate qui come decisioni di Davide; applicazione e stato nel documento del lotto (`docs/diff-lotto222-2026-11-18.md`) e nel Doc (sezione 3).

- **A.287 — Incantesimi liberi di Dimitri.** L'Intelligenza −2 vale anche per gli incantesimi liberi: quota 6, non 8. Al 7° i due oltre quota restano nello storico, senza effetti; all'8° rientrano: 18 conservati + 2 nuovi = 20. **Già applicata** (lotto 216; sullo stato del 17/11: 6 liberi, totale 16 al 7° con 18 noti, 20 all'8°).
- **A.281 — Punti liberi e correzioni di Dimitri.** Lunedì 23: prima l'avanzamento 7 → 8, poi l'adeguamento al profilo nuovo con gli aumenti fissi; si azzera solo la distribuzione dei punti liberi (spostamenti a mano compresi): 0 assegnati e 21 da distribuire (7 + 7 + 7), 21 in tutto. Per Dimitri i due +1 ad Armi da mischia e i −1 a Percezione e Scienza del 2/11 restano nello storico e non incidono più; il +1 del Verde una volta sola, solo con la CyberArma; Saggezza +2 e Intelligenza −2 restano (A.287). **Applicata in parte:** la procedura fa già l'ordine, il monte 21 e l'azzeramento; **non annulla** le quattro correzioni del registro (a mano: «Annulla» per riga, dopo `--applica`). Domanda di conferma sulle altre correzioni di Caratteristica del 2/11 (DES +2, FOR −1, CAR −1): **A.293**.
- **A.286 — Concessione del livello 8 e Titolo.** Per lunedì l'app propone una concessione precompilata (nome, 7 → 8, motivo) per ciascuno dei sette, confermata una per una dal Direttore, senza assegnare PX; la concessione non fa salire il PG (sale dal tablet). Il Titolo Esperto (×3) si applica alle partite non ancora assegnate solo dopo il passaggio effettivo; le partite assegnate tengono il Titolo. **Applicata in parte:** il Titolo e la non-salita sono già così (lotti 214–215); la finestrella nomina personaggio e livelli ma **il motivo non è precompilato**.
- **A.280 — FIAT LUX ASA, arco frontale.** M606 a 180° frontali (90° + 90°), al posto dei 120°, solo per il FIAT LUX dei PG; il SIA — SCOUT MK4 non cambia. **Non applicata** (i dati dicono 120°, centro non indicato; la mappa non controlla i settori).
- **A.282 — Cristallo scarico ed Esausto neutro.** «Scarico» automatico a 0 PM; «Esausto neutro» solo se il Direttore conferma un evento che ha distrutto la capacità (né l'uso ordinario né la sola frattura); non si ricarica, è materia prima. **Applicata in parte:** lo «scarico» c'è, l'app non rende mai Esausto da sola; manca il modo di registrarlo.
- **A.283 — Armatura Mistica a 0 PI.** Ricalcolo automatico dell'AR: non contano più né l'AR dell'armatura né il bonus dell'Armatura Mistica; le altre protezioni valgono (esempio 5 + 1 = 6). **Non applicata** (nessuno dei sette ha Armatura Mistica, stato del 17/11).
- **A.284 — ASA e SIA, e integrazione «Dotazione ASA dei sette PG».** Le sigle non sono intercambiabili; le voci ASA e SIA restano distinte (veicoli, armature, rinforzi, elmetti). Dotazione comune: Divisa di servizio ASA, Divisa Operativa ASA (in alternativa), Soprabito di ordinanza ASA, Elmetto Recon ASA. Corrispondenze da applicare e verificare: le due divise; il soprabito (profilo, non solo l'etichetta: AR +1, FOR +1, 6 PI propri, Comune, PS 10, senza Discreta) per i sei soprabiti riservati dei PG, Lucas ha già quello base; l'Elmetto Recon ASA è lo stesso oggetto già assegnato (non crearne un secondo, non azzerare l'Integrità); SIA invariati. **Non applicata**; l'Armamenti **0.87** (18/11, 12:48 UTC) lo scrive per intero e va recepito prima.
- **A.285 — Neverlost.** Da tenere quella del gruppo `veimvzoj07y0`; la scheda di Pablo `veimvzojvax1` è il doppione vuoto, non va fusa; la rimozione è un intervento tecnico separato. **Dal 18/11 si fa dall'app** (pulsante «Cancella dal registro…», lotto 218), da Davide dal suo PC.
- **Mappa — PG e PNG a bordo di veicoli e cavalcature** (blocco senza numero). Salire e scendere per PG e PNG; posti dalla scheda del mezzo (equipaggio e passeggeri se distinti); a posti esauriti nessuno sale; spostando la pedina si spostano da sole tutte e sole quelle a bordo; chi scende non segue più. Requisito per l'app, implementazione da verificare. **Applicata in parte:** per i **veicoli** c'è già (salire dal clic destro, «A bordo» → «Scendi…», posti del profilo, chi è a bordo si muove con il mezzo); mancano le cavalcature e i PNG che non sono partecipanti di uno scontro.

**Due cose trovate leggendo l'E&L, non risposte:** l'Armamenti **0.87** su Drive (18/11 12:48 UTC; cinque punti, tutti sulla dotazione ASA, nessun numero di combattimento) non è recepita; e il Doc su Drive ha la data «17 novembre» e non è cambiato di contenuto.

## Lotto 223 — 18/11/2026 — recepite le risposte del 18/11 e gli Armamenti 0.87

Stato di applicazione dei dieci blocchi dell'E&L del 18/11 (testo in `docs/risposte-master-2026-09-26.md`, righe 3407–3458):

- **A.287** — già applicata (lotto 216). **A.285** — niente da applicare nel codice: il pulsante «Cancella dal registro…» c'è dal 218; la scelta del record da conservare (`veimvzoj07y0`) è di Davide.
- **A.280 — applicata ora:** la M606 del FIAT LUX (`asa-scout-mk4`) ha `arco { gradi: 180, orientamento: 'frontale' }`, il 120° resta come `precedente`; il manuale Veicoli 0.19 §10 dice ancora 120° (vale la risposta). Il settore resta un dato che si legge, non un controllo.
- **A.286 — applicata ora:** «Concedi il passaggio al livello N» propone il motivo precompilato (nome, 7° → 8°, A.286, «i PX non cambiano»), da confermare una per una; non cambia PX, livello né Titolo.
- **A.284 + integrazione — applicata per metà:** nel catalogo le quattro voci portano i nomi del manuale 0.87 (Divisa di servizio ASA, Divisa Operativa ASA, Soprabito di ordinanza ASA, Elmetto Recon ASA; i vecchi nomi restano come alternativi); per i sei PG col «Soprabito ASA riservato» c'è `tools/dotazione-asa.mjs` (sola lettura finché non si dà `--scrivi`; verifica che nessun valore cambi). **Non toccate**: le funzioni dell'Elmetto Recon (A.294), le voci SIA nel catalogo e la sigla del «Soprabito ASA riservato» (A.295).
- **A.281 — non applicata:** annullare in automatico le quattro correzioni di Dimitri toccherebbe valori della serata; resta il modo a mano (sezione 3 del Doc), insieme alla A.293.
- **A.282, A.283 — non applicate:** «scarico» a 0 PM c'è già e nessun codice assegna «Esausto neutro»; manca il comando del Direttore che lo registra (A.282); il bonus di Armatura Mistica non è un oggetto del modello (A.283), a 0 PI l'armatura rotta è già esclusa dall'AR.
- **Mappa — PG e PNG a bordo:** per i veicoli esiste (salire e scendere, capienze conducente/passeggeri, le pedine a bordo si muovono col mezzo, `src/mappa/veicoli-mappa.js`); mancano le **cavalcature** (le schede del Mostri 0.69 non hanno i posti: **A.296**) e i **PNG fuori scontro** (i segnaposto non salgono). Non si tocca la plancia prima di lunedì.

**Domande nuove:** **A.294** (l'Elmetto Recon ASA conserva visione notturna, sensori, filtro e +1 Iniziativa?), **A.295** (voci SIA nel catalogo; il «Soprabito ASA riservato» del catalogo è nel manuale SIA), **A.296** (posti delle cavalcature e PNG fuori scontro a bordo). Primo numero libero: **A.297**.

**Armamenti 0.87 recepita** (registro `tools/manuali.json`, testo `docs/manuali-txt/armamenti-0.87.md`, la 0.86 in `archivio/`): cinque punti, tutti sulla dotazione ASA (§7.26) e due richiami; le armi rilette sulla 0.87 danno 0 differenze, quindi solo l'etichetta.

## Lotto 224 — 19/11/2026 — la prova generale della serata, rifatta sull'app di oggi

Nessuna risposta nuova di Davide (l'E&L è invariato dal 18/11). La serata del 23 è stata rifatta per intero su una copia dell'istantanea del 17/11 con i sette PG veri, dal PC del Direttore e da un tablet (`docs/diff-lotto224-2026-11-19.md`): **funziona dall'inizio alla fine e i PX non si muovono**. Due difetti trovati e corretti — la creazione data per «incompleta» dopo l'adeguamento (il pulsante «Sali al livello» sarebbe rimasto spento al livello dopo) e la ricerca nella scheda che non trovava più gli oggetti con il nome di prima (A.278, A.284).

- **A.281 — il modo a mano, coi numeri.** Le quattro correzioni del 2/11 di Dimitri sono nel registro «Modifiche del master» come `VA di Percezione −1`, `VA di Armi da mischia +1`, `VA di Scienza −1`, `VA di Armi da mischia +1` (2/11, 19:32–19:34): annullate dà **Percezione +1, Armi da mischia −2, Scienza +1**. Restano valide `Intelligenza −2` e `Saggezza +2` del 26/10. Procedura in `docs/procedura-serata-adeguamento.md`.
- **A.280 — errata del manuale.** Veicoli 0.19 §10 scrive ancora 120° per la M606 del FIAT LUX; vale la risposta (180° frontali) e l'app la applica. Nel pacchetto come errata, non come domanda.
- **A.294** (Elmetto Recon ASA) resta la sola domanda aperta che muove un numero: +1 Iniziativa, +1 Percezione, +2 Tempra contro i veleni inalati, a sei PG su sette.

**Domanda nuova: A.297** — il tiro dei PV e dei PM alla salita di livello si può ripetere finché non si conferma (serve a correggere un tiro inserito male, ma permette di tirare finché non piace il numero): l'app deve bloccarlo dopo il primo? Primo numero libero: **A.298**.

## 19/11/2026 — le cinque risposte (lotto 225, `docs/diff-lotto225-2026-11-19.md`)
- **A.293 — applicata.** Dopo l'8° livello Dimitri conserva DES +2, FOR −1, CAR −1 (2/11) oltre a SAG +2 e INT −2: attive, **una volta sola**, senza toccare i 21 punti; si annullano **solo** le quattro correzioni alle Abilità del 2/11 — e adesso le annulla `--applica`, non più una persona. Trovato e corretto che la procedura ignorava le correzioni di Caratteristica.
- **A.289 — rettifica alla A.279**: Modulo al plasma Banshee è Capitol, non in vendita da solo, si monta solo su un Banshee compatibile (già nei dati dal 218; test nuovo).
- **A.292 — applicata**: Cartuccia Stabilizzante 0,10 kg, carico = 0,10 × cartucce.
- **A.290 — applicata**: balestre d'osso 16, quadrelli normali 100, lunari 30 = disponibilità della campagna, non scorte dell'app; quadrelli lunari non in vendita né baratto, solo in dono dopo la fiducia; il valore non è un prezzo; nessuna sigla di Reperibilità nuova.
- **A.291 — applicata**: tre Pietre di Luna (5/10/15 PM), colore alla sintonizzazione, promemoria dei 7 giorni; scadenza solo su conferma del Direttore, l'app non la applica da sola. Domanda nuova **A.298** (ultimo contatto). La **A.294** resta aperta (l'integrazione alla A.284 non dice che funzioni abbia l'Elmetto Recon ASA). Primo numero libero: **A.299**.

## 19/11/2026, ore 08:03 UTC — la sesta risposta (lotto 226, `docs/diff-lotto226-2026-11-19.md`)
- **A.288 — registrata, non applicata.** Per i cinque licantropi il Manuale dei Mostri 0.69 distingue tre forme (umanoide, animale, ibrida) e l'app deve mostrare **solo gli attacchi della forma attiva** (tabella: lupo mannaro Colpo disarmato / Morso / Artigli, Morso, Colpo disarmato; orso Pugno / Artiglio, Morso / Artiglio, Morso, Pugno; cinghiale Pugno / Zanne / Zanne, Pugno; ratto Colpo disarmato / Morso / Morso, Colpo disarmato; tigre Colpo disarmato / Artiglio, Morso / Artiglio, Morso, Colpo disarmato). Lupo mannaro in forma animale: solo Morso, al massimo una volta per Round comprese le Opportunità. Ammantato: aperto 2 × 2 Q, raccolto 1 × 1 Q; la postura cambia l'ingombro e non gli attacchi; mentre avvolge una vittima morde solo quella e usa la Coda contro altri; ogni attacco 1 AzP. Nei dati la tigre ha già tre forme, lupo/cinghiale/ratto due e l'orso «orso e ibrido» in una: serve la forma ibrida per quattro creature, gli attacchi per forma e il limite del Morso. **Nel frattempo** tutti gli attacchi restano disponibili in ogni forma e sceglie il Direttore (`data/formato_nemici.json`). Lotto a sé.

## 19/11/2026 — la A.288 applicata (lotto 227, `docs/diff-lotto227-2026-11-19.md`)
- **A.288 — applicata.** `configurazioni[].attacchi` (a **n forme**: i licantropi hanno umanoide, ibrida e animale; la tigre già le aveva) e `limiti_attacco` (con la fonte): «Attacca!», la carta della plancia e la zona di controllo offrono **solo gli attacchi della forma attiva**; il lupo mannaro ha il limite «un Morso per Round, comprese le Opportunità» come **avviso** che non blocca (lo stesso per orso, tigre e ratto, la cui scheda ha la stessa frase, e per le Zanne del cinghiale). Le quattro forme ibride mancanti (lupo, orso, cinghiale, ratto) **le scrive il manuale** (riga «Movimento e spazio» del Mostri 0.69): nessun valore dedotto, e un test lo impedisce. **Ammantato:** la postura non cambia gli attacchi; «avvolge una vittima: il Morso solo su quella, la Coda sugli altri» è una **nota**, non un controllo. Nessun attacco già tirabile cambia; 14 combinazioni forma × attacco su 39 erano offerte dove non vanno, ora 0 su 25.
- **Trovato dalla prova e corretto:** la pedina che passa da una misura all'altra (1 × 1 ↔ 2 × 2) tornava un quadretto in diagonale più in là (arrotondamento a metà quadretto in `adattaToken`): ora torna dov'era.
- **Domande nuove: A.299** (l'AR cambia con la forma: 0 umanoide, 2 animale o ibrida; oggi un solo valore) e **A.300** (lo Sciacallo mannaro ha tre forme nel manuale ma non è fra i cinque licantropi della tabella).

## 19/11/2026, ore 22:50 UTC — le cinque risposte e il blocco sulle cavalcature (lotto 228, `docs/diff-lotto228-2026-11-20.md`)
- **A.297 — applicata (la prima, per la serata del 23).** Dopo la creazione, per ogni dado di PV o di PM dell'avanzamento vale **il primo risultato**: tirato nell'app o al tavolo e inserito a mano; **bloccato** per quell'avanzamento anche chiudendo e riaprendo la schermata prima della conferma (`scelte.tiriAvanzamento`, `src/tiri-avanzamento.js`); solo il **Direttore** corregge un errore materiale (dado 6 trascritto 3 → 6; dado 3 resta 3), con il motivo, e la correzione resta scritta (`corretto { da, motivo }`). Il server rifiuta da un tablet qualunque modifica di un tiro registrato (403). Prima: il tiro si poteva rifare finché non si confermava il livello. I dadi della creazione, al 1° livello, restano massimizzati.
- **A.294 — applicata, nessun numero cambia.** Le funzioni che il catalogo già dava all'Elmetto Recon ASA coincidono con la risposta (visione notturna; sensori +1 Percezione vista/udito; allerta tattica +1 Iniziativa; filtro respiratorio +2 PS Tempra contro veleni e agenti patogeni inalati, solo per quell'uso e con la maschera). Contano **solo da indossato**, **una volta sola** (due elmetti dello stesso beneficio non si sommano); nello zaino niente. Per i sette (istantanea del 17/11): sei lo portano indossato e hanno già il +1 Iniziativa, **Duncan lo ha nello zaino** e non ha nessun beneficio.
- **A.295 — applicata.** Cinque voci SIA nel catalogo, distinte dalle ASA (Divisa d'ordinanza SIA, Divisa operativa SIA, Soprabito SIA, Soprabito SIA riservato, SIA Recon); «Soprabito ASA riservato» = Soprabito SIA riservato (stesso identificativo, cambia l'etichetta; il vecchio nome resta per la ricerca). `tools/dotazione-asa.mjs` porta i sei soprabiti dei PG al Soprabito di ordinanza ASA conservando PI, stato e collegamento alla divisa, e si rifiuta se un valore cambierebbe; il Soprabito di ordinanza ASA non prende Discreta.
- **A.296 — applicata per la parte fuori dalla plancia.** Turk del Deserto Cangiante: 3 posti conducente compreso (`posti` nella scheda, validato; 1–2 occupanti Passo 6 / Corsa 12 / Scatto 18, 3 occupanti Passo 4 / Corsa 8 / niente Scatto, il quarto non sale); `src/occupanti.js`: salire e scendere, anche PNG fuori scontro senza Iniziativa; per le altre cavalcature la capienza è «da definire» (mai dalla taglia). **La plancia e la mappa non sono state toccate**: «Sali»/«Scendi» sulla pedina e il movimento con gli occupanti restano al lotto che le tocca.
- **A.298 — applicata.** `pietra.ultimoContatto` (facoltativo, mai presunto), 7 giorni del **calendario di gioco del personaggio** (l'unico calendario con date che esiste: non c'è un calendario condiviso della campagna), nuovo contatto = il conto riparte; con calendario attivo e data nota, dopo 7 giorni il Direttore vede «Verifica il vincolo»; l'avviso **non modifica la pietra** (la svuota solo la conferma del Direttore, A.291).
- **Blocco «Cavalcature e combattimento in sella»** (regola nel Giocatore §5.2.7, 0.65): registrato. L'app oggi ha solo i posti e il movimento del Turk; ordini, montare/smontare in 1 AzM, scossone con PS Riflessi e caduta restano al tavolo.
- **Domande nuove: A.301** (il calendario della campagna: oggi esiste solo quello facoltativo di ciascun personaggio; ne vuoi uno condiviso dal gruppo, così l'avviso delle Pietre vale per tutti?) e **A.302** (il Manuale dei Veicoli 0.21 dice ancora «limitata a 120°» per la M606 del FIAT LUX, mentre la A.280 dice arco 180° frontale). Primo numero libero: **A.303**.

### Lotto 229 — 20/11/2026 (nessuna risposta nuova: i tre manuali del 19/11)
- **Giocatore 0.65, Armamenti 0.89 e Veicoli 0.21 recepiti** (`docs/diff-lotto229-2026-11-20.md`); **Davide ha cambiato Magia 1.19, Armamenti 0.89 e Veicoli 0.21 il 20/11 alle 10:36–10:39 UTC senza cambiare numero** (Magia §28.6 Warden TC, Armamenti §7.28.3 artiglieria, Veicoli cap. 17 con dieci mezzi): testo di Armamenti e Magia riscaricato, Veicoli non più esportabile in Markdown (`recepimento_in_attesa`). La 0.20 dei Veicoli non è mai stata recepita e non si può recuperare.
- **L'errata dei 120° (A.302) resta aperta**: il manuale 0.21 dice ancora «settore di 120°», vale la A.280 (180° frontale); nuovo test `tests/ingest-e-risposte-229.test.js` con la tabella delle risposte approvate. **Il passaggio di livello è intatto** (testo identico sul cap. 8; sette personaggi dell'istantanea del 17/11 identici prima e dopo, `tools/pg-prima-dopo.mjs`).
- **Armi:** 216 voci invariate su 222, 0 differenze; entra il Mitragliatore Leggero Punisher (§7.28.1); le «218 armi» di Davide sono le voci del lotto 206 (216 id distinti: Pugnale e Ascia leggera hanno due profili).
- **A.299 e A.300 sono del lotto 227** (non ancora nel Doc); **domande nuove: A.303** (un numero nuovo a ogni pubblicazione) e **A.304** (quanti dei venti mezzi terrestri dell'Alleanza servono). Primo numero libero: **A.305**.

## 23/11/2026, ore 13:18 UTC — veleni e malattie, regole approvate per il playtest (lotto 239, `docs/diff-lotto239-2026-11-23.md`)
- **Blocco non numerato nell’E&L** «23 novembre 2026 — Veleni e malattie: regole approvate per il playtest al tavolo»: Giocatore §5.18 (avvelenamento in cinque gravità e malattie in sei, incluse le forme Terminali; il Direttore scandisce le fasi, ogni giocatore aggiorna la propria scheda), Equipaggiamento §6.6 (supporto, sospensivo, risolutivo) e il prontuario del Direttore (dieci veleni, dodici malattie, procedura a matita). **L’app non è stata modificata** (parole di Davide). Per Terminale sono approvati 8 PV per fase e i limiti specifici di sospensione; il −VA generale non è stato fissato.
- **Giocatore 0.66, Equipaggiamento 0.43 e Direttore 0.52 letti e non recepiti** (`recepimento_in_attesa` in `tools/manuali.json`): solo documenti. Il capitolo 8 del Giocatore (passaggio di livello, PX, adeguamento) è **identico** alla 0.65.
- **Dove l’app dice cose diverse** (nessun dato è stato toccato): Ammalato con sei intensità −1/−2/−4/−6/−8/−10 (A.119) contro le cinque gravità −1/−2/−3/−4/−5 del §5.18; Avvelenato con la PS che dimezza il danno periodico contro il danno per fase 2/1, 4/2, 6/3, 8/4, 10/5. **Domanda nuova: A.312.**
- **Nessuna risposta alle domande aperte** (A.299–A.310): cercate una per una nel blocco e nell’E&L.
- **A.311 ritirata** (errore nostro, lotto 237): il manuale dà l’arco del Punisher dello Scout T4, «rotazione orizzontale di 360° nei limiti degli ostacoli reali» (Veicoli 0.23 §10); nei dati l’arco manca ancora e lo scriviamo noi.

## 23/11/2026 — A.308: il focalizzatore Verde è installato sulla CyberArma di Dimitri (lotto 240, `docs/diff-lotto240-2026-11-23.md`)
- **Sì, il focalizzatore Verde è installato** (Armamenti §7.25.4: «È installato soltanto il focalizzatore Verde»). **Riferita da Marcello**: la risposta non è ancora nell’E&L né nel Doc «Per Davide» (controllati il 23/11).
- **Applicata**: dichiarazione nei dati per l’uid della voce di Dimitri (`armi.json` → `focalizzatori.dichiarati`), senza scrivere nel suo file. VA 9 → 10, danno 1d8+1 → 1d8+2, Parata 8 → 9, **solo con la CyberArma manifestata** (§7.25.5). Un solo esemplare: niente seconda arma, nome, Integrità e storico invariati.
- **Cambio di regola dell’app**: i bonus del cristallo (tutti i colori) stanno nel valore **effettivo** e contano solo da manifestata; prima entravano anche nel valore a riposo.

## 23/11/2026 — Nessun blocco nell'avanzamento di livello (lotto 241, `docs/diff-lotto241-2026-11-23.md`)
- **Regola di Marcello dopo la serata del 22/11**: «Togli tutti i blocchi quando si avanza di livello. Tutti. Li segnala ma non blocca.» Nell'avanzamento nessun controllo sulla distribuzione (punti, Abilità, Talenti, incantesimi, Tecniche, Caratteristiche) impedisce di concludere: avviso coi numeri e «Procedi comunque», anche dal tablet; il server non rifiuta più con 403 le scelte fuori regola del livello che si aggiunge. Restano le scritture sbagliate, il 403 del tablet senza «Scegli», il 409 dei due tablet, la A.297, la A.252, PX e Atto (A.187).
- **A.287 — il pezzo mancante applicato:** alla salita la quota degli incantesimi dei livelli passati non conta più; decide il livello nuovo. Dimitri all'8°: 20 su 20, nessun avviso.
- **A.281/A.293 — verificato:** le correzioni a mano alle Abilità non entrano nel conto dei punti liberi (test). Trovato un secondo conto doppio, sulle Caratteristiche corrette: un punto conta se conta con o senza la correzione (nessun valore di oggi cambia).
- **Domanda nuova: A.313** (le correzioni di Caratteristica e i punti Abilità dei livelli passati). Primo numero libero: **A.314**.

## 24/11/2026, ore 20:39 UTC — cinque risposte e due revisioni approvate (lotto 248, `docs/diff-lotto248-2026-11-25.md`)

Trovate nell'E&L riscaricato per intero (regola 10: data al secondo e impronta del testo; `modificato` e `impronta`
aggiornati insieme nel registro). **Registrate, non applicate**: toccano valori di combattimento e di movimento, e
l'ambito del lotto 248 era il gruppo D del registro dei blocchi. Il lotto che le applica le trova qui.

- **A.307 — CyberArma Viola.** Per il Tecnomante e per le CyberArmi convertite il danno base è **1d8 Magico, senza
  bonus fisso del cristallo Viola**; si applicano i modificatori del personaggio. ⚠ Da confrontare con il lotto 235,
  che aveva scritto il bonus fisso del §7.25.5 per tutti e cinque i colori: qui il Viola fa eccezione.
- **A.308 — Dimitri.** «Nel salvataggio del 23/11/2026 alle 23:31 Dimitri impugna già la CyberArma Verde. Nessun
  intervento sulla scheda: non rimontare il cristallo e non aggiungere una seconda volta i suoi bonus.» Conferma per
  iscritto quello che Marcello aveva riferito a voce e che il lotto 240 ha applicato (dichiarazione nei dati, nessuna
  scrittura nel file). Verificato nel lotto 248: il Verde non si conta due volte.
- **A.309 — Catalogo e configurazione.** «CyberArma» è la **famiglia**; le sole voci visibili sono **cinque**
  (Bianca, Rossa, Blu, Verde, Viola). La SIN è facoltativa e installabile su qualsiasi CyberArma; cambiare il solo
  cristallo o installare la sola SIN conserva i PM personali e le proprietà da Custode; la conversione a CM o NeC li
  toglie. ⚠ Nel catalogo le voci sono **otto** (le cinque dei colori più le tre dei lotti 157 e 164): il lotto che
  applica la A.309 decide quali restano visibili, e non le cancella senza dirlo.
- **A.310 — Elmetto Recon ASA.** Prezzo di riferimento **7.500 cr**, Qualità **Non comune**, PS Integrità **12**,
  Reperibilità **RA**. I quattro valori coincidono con quelli del SIA Recon, ma **ASA e SIA restano due voci
  distinte**; le funzioni della A.294 non cambiano e **gli esemplari negli inventari non si sostituiscono**.
- **A.312 — Veleni e malattie.** Dopo il playtest l'app seguirà il Giocatore 0.66 §5.18: per Avvelenato e Ammalato si
  scelgono **gravità** e si preme **«Insorgenza»**, senza scegliere il nome; le fasi le scandisce il Direttore, l'app
  calcola la perdita di PV e applica le penalità fisse. Le penalità specifiche le mette a mano il Direttore (o il
  giocatore su sua indicazione), **senza conteggiare due volte** ciò che l'app ha già applicato. Per la malattia
  Terminale: «8 PV persi per fase · Penalità generale al VA: non definita», e **nessun malus generale automatico**.

**Revisione approvata — Scudi: protezione, penalità e Assalto Armato** (recepita nel Giocatore **0.67** §§2.16.8,
2.16.27, 3.5.4 e 5.9 e negli Armamenti **0.91** §§7.4, 7.11.1 e 7.22.4):

- **Leggero o Piccolo**: +1 AR, nessuna penalità propria al VA o al MOV.
- **Medio o Grande**: +2 AR, nessuna penalità al VA, **−1 Q al MOV**.
- **Enorme**: +3 AR, **−1 VA** agli attacchi e alle Prove di Agilità, **−2 Q al MOV**. Il −1 VA **non** si applica
  alle Prove di Difese, Schivate e Parate comprese.
- Le penalità valgono mentre lo Scudo è impugnato e **si sommano a quelle dell'armatura**; la penalità MOV si sottrae
  **una sola volta** al budget della modalità scelta (Passo, Corsa o Scatto). Soddisfare il requisito di FOR **non**
  elimina le penalità di categoria; «Ingombrante» richiama quelle dell'Enorme senza applicarle due volte.
- **Assalto Armato**: riduce di **2 Q, fino a 0**, la penalità complessiva residua al MOV di armatura e scudo *dopo*
  le proprietà dei singoli oggetti; **non modifica il VA**.
- *Che cosa cambia ai sette* (istantanea del 21/11, sola lettura): **Michele** ha lo Scudo Punisher Wächter
  imbracciato (Medio, detto anche Grande, A.190–A.195) e perde **1 Q di MOV** — AR 6 e VA invariati; **Oshi** non
  cambia (lo Scudo piccolo resta +1 AR senza penalità, e nel suo file lo scudo risulta ceduto negli acquisti della
  dotazione: fra le protezioni non c'è). **Nessuno dei sette ha Assalto Armato.** Nel catalogo lo Scudo enorme ha
  oggi −1 Q di MOV e nessun −1 VA: sono i due valori che il lotto degli Scudi deve correggere.

**Revisione approvata — Salti ordinari a fasce di Atletica** (Giocatore **0.68** §5.2.8, Direttore **0.53** §9.10):
sei fasce sul VA personale di Atletica prima dei modificatori (1–5, 6–15, 16–25, 26–35, 36–45, 46–55), da fermo da
«Q adiacente e 50 cm» a «5 Q vuoti e 3 m», e con almeno 2 Q di rincorsa nello stesso Movimento **raddoppiano** Q
vuoti e altezza. «Saltare 1 Q» = scavalcare un Q vuoto e atterrare nel successivo. Un salto agevole è automatico; al
limite chiede Atletica, e un unico tiro risolve andatura e salto. Per l'app: **mostrare i quattro valori di salto
già ricavati dalla fascia** nelle regole di movimento.

## 25/11/2026 — il rapporto di collaudo di Davide (lotto 252, `docs/diff-lotto252-2026-11-26.md`)

`Mutant_Collaudo_per_Marcello_2026-11-25.pdf`, tre pagine, sulla versione dell'app del 24/11: due priorità, due
prove da sbloccare, quattro voci di catalogo e interfaccia, e i controlli chiusi di pagina 3.

- **Priorità 02 (Dimitri, Armi da mischia 6 invece di 8) — applicata.** La causa: l'adeguamento annullava le
  correzioni alle Abilità **del giorno dichiarato** dalla A.293 (il 2/11), e il −2 compensativo era del 23/11. Il
  criterio è diventato «ogni correzione di calcolo a un'Abilità attiva al momento dell'adeguamento»; per chi è già
  adeguato c'è `node tools/correzione-compensativa.mjs`. Il riepilogo del VA ometteva la correzione: adesso è una
  riga del conto, col motivo.
- **Priorità 01 (due Neverlost) — indagata, niente rimosso.** Nati il 2/11 a 40 secondi uno dall'altro; quello del
  gruppo (rev 7) ha Rosso 100, Blu 10, Verde 30 e scudo 200, quello personale (rev 1) le ha tutte «da registrare».
  `node tools/confronta-veicoli.mjs` li affianca campo per campo. La rimozione la fa il Direttore (lotto 218).
- **Prova 04 (copia scrivibile) — sbloccata.** Una cartella può dichiararsi copia di prova (`COPIA-DI-PROVA.json`),
  e dentro una cartella così si scrive; le cartelle vere non si sbloccano con un file.
  `node tools/copia-di-prova.mjs`, e la fascia in cima a ogni pagina lo dice anche sul PC del Direttore.
- **Prova 02 (fonte e cariche della CyberArma) — sbloccata.** La riga «Fonte» nella carta dell'arma impugnata e nel
  «?» dell'arma: PM personali, riserva interna di CM o NeC, col consumo della A.260 e le cariche di adesso.
- **I controlli chiusi di pagina 3 coincidono con i nostri dati**: copriruote del FIAT LUX 3/3/0/0 senza ricambi,
  Circuito Bianco 120 = 6 × 20 di capacità col saldo «da registrare», Assetto armonico condizionato alla
  sintonizzazione (Pablo non è sintonizzato), Umanità di Dimitri 19/20 per una sola perdita.

### Domanda nuova

- **A.314 — Le cariche della CyberArma: 10 CM e 5 cariche, o 5 CM e 10 cariche?** Nel rapporto: «la fonte
  installata (PM personali, **CM verde da 10** o **NeC rosso da 5**)». I nostri dati hanno i due numeri scambiati, e
  vengono da due risposte approvate: la Batteria Verde ha `capacita_cm` **5** (erano 10 PM, convertiti a 2:1 nella
  revisione delle Cariche Mistiche del 02/11, lotto 171) e `cyberarma-nec` ha `alimentazione.usi` **10** cariche di
  un NEC Rosso 10 (A.237, 02/11). Non è stato cambiato niente: la riga del rapporto è una parentesi in una domanda,
  non una decisione numerata. Con la A.260 (una carica intera alimenta 10 Round) al tavolo la differenza è fra 50 e
  100 Round a piena carica. **Primo numero libero: A.315.**

## 29/11/2026 — A.306, A.313 e A.314 applicate (lotto 262, `docs/diff-lotto262-2026-11-30.md`; mail in `docs/mail-davide-2026-11-29.md`)

- **A.314 (risposta):** l'esemplare di Dimitri usa 2 PM personali per 10 round; le conversioni sono una riserva da **10 CM** del colore del focalizzatore o un NeC rosso da **5 cariche**; ogni CM o carica intera alimenta la lama per 10 round consecutivi. **Applicata:** la capacità si legge dai dati (10 CM, 5 cariche) e `usoPerClasseDellaVoce` fa seguire a «Attiva» l'alimentazione installata; Dimitri non cambia. Supera la riga della sezione «Le cariche della CyberArma» del lotto 252 (i due numeri erano scambiati).
- **A.306 (risposta):** moduli del Warden TC 0,5 kg, Non Comune, PS Integrità 12, 4 PI, Reperibilità Molto Rara; Cofanetto del Silenzio corazzato Reperibilità Molto Rara. **Applicata** nel catalogo.
- **A.313 (risposta):** le correzioni di Caratteristica aggiornano il VA attuale; i punti dei livelli precedenti restano validi; per i nuovi vale il VA visibile quando si assegnano. **Applicata:** prime due già così; la terza corretta nell'avviso del livello che si assegna.
- **Domande nuove:** **A.315** — il catalogo NEC non ha un Rosso da 5 cariche (Rosso 1, 3, 10): la conversione a NeC legge 5 cariche ma il NEC collegato resta il Rosso 10 (A.237); si aggiunge un NEC Rosso 5? **A.316** — i prezzi delle modifiche di CyberArma (riserva da 5 CM 2.000 cr, da 10 CM 4.000 cr, `totali`) sono del manuale e non sono stati ricalcolati: con la conversione a 10 CM, quale vale? Primo numero libero: **A.317**.

## 30/11/2026 — Inventario: dodici categorie per utilizzo (lotto 268, `docs/diff-lotto268-2026-12-02.md`)

- **Decisione (E&L del 30/11/2026, «Inventario dell’app: categorie per utilizzo»):** dodici etichette nell'ordine Armi, Protezioni, Rinforzi, Munizioni, Sanitari, Sopravvivenza, Viveri e Vestiario, Lavoro, Comunicazioni e Sensori, Artefatti, Contenitori, Valori e Documenti; griglia 4 × 3 col numero di voci, le vuote attenuate; ricerca, crediti, peso e limite di carico sopra; Artefatti anche come vista aggiuntiva degli stessi oggetti (un esemplare solo). **Applicata nel lotto 268** (griglia e assegnazione, `regole.json` → `inventario`); i filtri interni nel lotto dopo.
- **Domande aperte:** **A.317** (accessori d'arma: Bipiede, Mirino Ottico, Torcia tattica), **A.318** (Accendino, Cintura attrezzata, Corredo personale per igiene, Sacco a pelo, Corredo da cucina da campo, Corredo di orientamento), **A.319** (impianti cibernetici, il Corno di drago di sabbia personalizzato, le divise ASA fra Protezioni e Vestiario). Primo numero libero: **A.320**.

## Domande aperte sui mezzi dei capitoli 16–18 (lotto 276, 04/12/2026)

- **A.328** — MAN −3 e −4 di sei mezzi, fuori dalla tabella del §1.4 dei Veicoli.
- **A.329** — costo dei ricambi per PI e tariffa d'officina dei mezzi nuovi.
- **A.330** — prezzo, peso, tempo e costo di ricarica delle bombole «dimensionate per l'impianto».
- **A.331** — con due o più accumulatori, che cos'è un ricambio e da quale si consuma.
- **A.332** (lotto 277) — il capitolo 18 non dà ingombro di trasporto, piazzola né passaggio libero del Pursuit T4.

## 17–18/12/2026 — le cinque prove di Davide e due richieste (lotto 286, `docs/diff-lotto286-2026-12-19.md`)

Fonte: il Doc «Test e nuove Features per Davide» (id `1NlQOEm4KM3IwhraMwZAwGIQlUr7xAi4YeWg_dZ1w6kk`), sezione «Risposte di Davide», ultimo salvataggio di Davide **17/12/2026 alle 23:25 UTC (18/12 alle 00:25 ora italiana)**. Le righe portano la data e non l'ora: l'ora è quella del salvataggio del documento. Testo suo, parola per parola.

- **Prova 1 (17/12)** — «Ho eliminato la Neverlost vuota di Pablo. Ora nella sua scheda FIAT LUX e Neverlost compaiono una volta ciascuno.»
- **Prova 2 (17/12)** — «Ho ricollegato lo Scout di Lucas a FIAT LUX. Il veicolo si apre con nome, PI e munizioni. Il controllo finale non ha trovato riferimenti rotti né token scollegati nelle 5 scene (41 token).»
- **Prova 3 (17/12)** — «Botha ha il Soprabito di ordinanza ASA con 6 PI al posto del «riservato». I valori della scheda e del Tavolo sono rimasti invariati.»
- **Prova 4 (17/12)** — «I dati visibili e gli ingombri corrispondono al manuale per Vigilant T4 (4 × 2 Q), Carrier T6 (5 × 2 Q), Carrier T8 (7 × 2 Q) e Pursuit T4 (4 × 2 Q). Su tutti e quattro funzionano il posizionamento sulla mappa, la salita e la discesa. Sul Pursuit T4 tornano anche quantità, pesi e costi delle 15 voci della dotazione di squadra (72,25 kg e 102.950 cr).»
- **Prova 5, T10 (17/12)** — «Sulla copia di prova, porta 3001, il contatore di Dimitri è passato da 18/20 a 20/20 dopo due scelte. Al clic su «Conferma il livello 8» Dimitri è passato direttamente all’8° livello. La finestra «Procedi comunque» non è comparsa. È l’unica differenza rispetto alla procedura descritta.» — **Esito: la differenza era nella procedura scritta, non nell'app.** La finestrella compare solo se la salita ha qualcosa da avvisare e non è già stato detto «Procedi comunque» all'apertura; con 20/20 e il resto in regola non c'è niente da avvisare (`tests/procedi-comunque-286.test.js`). La frase sbagliata («deve comparire la finestrella») era nel Doc «Test e nuove Features» e in `docs/procedura-serata-adeguamento.md` (corretta qui); nessun difetto dell'app.
- **Richiesta 18/12, armi di bordo** — «Nelle schede di Vigilant T4, Carrier T6 e Carrier T8 la tabella del Mitragliatore Leggero Punisher non mostra il modificatore al VA (+1) né la natura del danno (Naturale). Ti chiedo di aggiungere entrambi i dati alla tabella.» — **Applicata** (lotto 286): colonne «Natura» e «VA» nella tabella delle armi di bordo; il +1 c'era già nei dati, la natura è stata aggiunta dal manuale Veicoli 0.26 (§16.3, §16.5, §16.6).
- **Richiesta 18/12, novità in attesa** — «Ho completato le cinque prove. Ti chiedo di procedere con le novità della sezione 3, una alla volta, indicandomi per ciascuna cosa cambia a schermo e come provarla.» — **Registrata, non ancora applicata.** L'ordine è in `docs/novita-in-attesa.md`.
