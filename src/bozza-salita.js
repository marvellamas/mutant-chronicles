// La bozza di «Sali di livello» sopravvive a un ricaricamento (lotto 267, T10 di Davide del 1/12).
//
// Perché. Le scelte della salita stavano solo in memoria (`stato.sali`). Sul PC il passo «Incantesimi» → «Punti Abilità» →
// «Indietro» le ritrovava; sull'iPhone di Davide tornavano «18/20» senza spunte. Non era il pulsante: era la pagina ricaricata.
// Safari su iPhone ricarica una scheda che è stata in secondo piano (per scrivere un appunto, per una notifica), e la bozza in memoria
// sparisce; il Grado di Classe tornava da solo perché i dadi sono già nel file (A.297), così il passo Incantesimi ricompariva vuoto.
// Qui la bozza si salva per personaggio e per livello, nel browser dove la si sta facendo (come la bozza dell'adeguamento, lotto 212),
// e si toglie con la conferma o con «Esci senza salvare». Funzioni pure sullo storage passato.

export const chiaveBozzaSalita = (id) => `mutant-bozza-salita:${id}`;

/**
 * La bozza salvata per quel personaggio e per quel livello, o null. Una bozza di un altro livello (il personaggio nel frattempo è
 * salito altrove) non vale: si riparte.
 */
export function leggiBozzaSalita(storage, id, livello) {
  if (!storage || !id) return null;
  try {
    const s = JSON.parse(storage.getItem(chiaveBozzaSalita(id)) ?? 'null');
    if (!s || s.livello !== livello || !s.voce || typeof s.voce !== 'object' || Array.isArray(s.voce)) return null;
    return { voce: s.voce, passo: Number.isInteger(s.passo) ? s.passo : 0, procedi: !!s.procedi, ...(typeof s.iniziale === 'string' ? { iniziale: s.iniziale } : {}) };
  } catch { return null; /* storage assente o guasto: si riparte, come prima */ }
}

/** Salva la bozza della salita (null la toglie). La correzione di un livello passato non si salva: è un'altra procedura. */
export function salvaBozzaSalita(storage, id, livello, bozza) {
  if (!storage || !id) return;
  try {
    if (!bozza || bozza.correzione) { storage.removeItem(chiaveBozzaSalita(id)); return; }
    storage.setItem(chiaveBozzaSalita(id), JSON.stringify({ livello, voce: bozza.voce ?? {}, passo: bozza.passo ?? 0, procedi: !!bozza.procedi, ...(bozza.iniziale ? { iniziale: bozza.iniziale } : {}) }));
  } catch { /* come sopra */ }
}
