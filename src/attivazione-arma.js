// Armi che si attivano per un tot di Round (CyberArma, Armamenti §7.25; A.158 del 13/10/2026). Funzioni pure.
//
// Il costo e la durata dipendono dalla Classe di chi la impugna e stanno nei dati, in `uso_per_classe` della
// voce di catalogo: Custode 1 PM per 15 Round e +1 al danno, Tecnomante 2 PM per 10 Round, le altre Classi
// soltanto con la batteria e a −2 al VA. L'app non obbliga a nulla: propone il costo giusto, segna i Round
// che restano e lascia che il tavolo decida (CLAUDE.md).
//
// Come per Morente (src/morente.js) l'attivazione si salva come riferimento temporale:
//   sessione.attivazioniArmi = { <uid>: { dal: Round, round: durata } }
// I Round che restano si ricavano dal Round corrente, così la vista al Round dello scontro resta idempotente.

const isOggetto = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const roundDi = (s) => (Number.isInteger(s?.round) && s.round >= 1 ? s.round : 1);

/**
 * La riga di `uso_per_classe` che vale per questo personaggio: la prima Classe che compare nei dati,
 * altrimenti la riga predefinita («altre»). null se la voce non ha il blocco.
 * @param def voce di catalogo
 * @param classi nomi delle Classi del personaggio
 */
export function usoPerClasse(def, classi = []) {
  const U = def?.uso_per_classe;
  if (!isOggetto(U) || !Array.isArray(U.classi)) return null;
  const miei = new Set((classi ?? []).filter(Boolean));
  const propria = U.classi.find((x) => miei.has(x.classe));
  return propria ?? U.classi.find((x) => x.classe === (U.predefinito ?? 'altre')) ?? null;
}

/** Nomi delle Classi di una scheda calcolata (scheda.classi: [{ nome, grado }]). */
export const classiDi = (scheda) => (scheda?.classi ?? []).map((c) => c.nome ?? c).filter(Boolean);

/** Le armi del personaggio che si attivano (quelle con `uso_per_classe` nella voce di catalogo). */
export function armiAttivabili(scheda) {
  return (scheda?.equipaggiamento?.armi ?? []).filter((a) => a.def?.uso_per_classe);
}

/**
 * Stato dell'attivazione di un'arma: { attiva, rimasti, dal, round } oppure null.
 * Scaduta (rimasti 0) vale come non attiva.
 */
export function statoAttivazioneArma(sessione, uid) {
  const x = isOggetto(sessione?.attivazioniArmi) ? sessione.attivazioniArmi[uid] : null;
  if (!isOggetto(x) || !Number.isInteger(x.round) || x.round < 1) return null;
  const dal = Number.isInteger(x.dal) && x.dal >= 1 ? x.dal : 1;
  // la durata va dal Round dell'attivazione alla fine del Round dal + round − 1 (durate_round, §8.9.1)
  const rimasti = Math.max(0, dal + x.round - roundDi(sessione));
  return { attiva: rimasti > 0, rimasti, dal, round: x.round };
}

/** Normalizza la mappa delle attivazioni: solo uid noti e durate intere; le scadute spariscono. */
export function allineaAttivazioniArmi(valore, uidNoti, round) {
  if (!isOggetto(valore)) return {};
  const r = Number.isInteger(round) && round >= 1 ? round : 1;
  const out = {};
  for (const [uid, x] of Object.entries(valore)) {
    if (uidNoti && !uidNoti.includes(uid)) continue;
    if (!isOggetto(x) || !Number.isInteger(x.round) || x.round < 1) continue;
    const dal = Number.isInteger(x.dal) && x.dal >= 1 ? x.dal : 1;
    if (dal + x.round - r <= 0) continue; // finita
    // lotto 219: il colore attivo di un'arma a poteri (Spada dei Tre Riflessi) non si perde nell'allineamento
    out[uid] = { dal, round: x.round, ...(typeof x.opzione === 'string' && x.opzione ? { opzione: x.opzione } : {}) };
  }
  return out;
}

/** Attivazione (o rinnovo): la durata riparte dal Round corrente. */
export function attivaArma(sessione, uid, round) {
  const r = Number.isInteger(round) && round >= 1 ? round : 1;
  return { ...(isOggetto(sessione?.attivazioniArmi) ? sessione.attivazioniArmi : {}), [uid]: { dal: roundDi(sessione), round: r } };
}

/** «Termina»: l'arma non è più attiva. */
export function terminaArma(sessione, uid) {
  const { [uid]: _via, ...resto } = isOggetto(sessione?.attivazioniArmi) ? sessione.attivazioniArmi : {};
  return resto;
}

/**
 * Riga da mostrare nella scheda e in «Attacca!»: costo, durata e Round che restano, con il motivo quando
 * la configurazione non è utilizzabile da questa Classe. null se l'arma non si attiva.
 */
export function testoAttivazione(def, scheda, sessione, uid) {
  const uso = usoPerClasse(def, classiDi(scheda));
  if (!uso) return null;
  const stato = statoAttivazioneArma(sessione, uid);
  // conversione a NeC (Armamenti 0.74 §7.25): 1 carica di un NeC Rosso, che si scala nella riga del NeC
  // revisione «Cariche Mistiche» (lotto 171): con la batteria interna 1 CM (A.236), con i PM personali in alternativa
  const costo = uso.nec ? `${uso.nec} carica NEC` : uso.cm ? `${uso.cm} CM` : uso.cariche ? `${uso.cariche} caric${uso.cariche === 1 ? 'a' : 'he'}` : uso.pm ? `${uso.pm} PM` : null;
  return {
    classe: uso.classe,
    ammessa: uso.ammesso !== false && !!uso.round,
    costo,
    pm: uso.pm ?? null,
    cariche: uso.cariche ?? null,
    cm: uso.cm ?? null,
    // l'alternativa dei PM personali, quando il costo principale è una riserva dell'arma (A.236: «Rimane disponibile
    // l'alternativa dei PM personali prevista dal profilo»)
    alternativaPm: uso.cm && uso.pm ? uso.pm : null,
    nec: uso.nec ?? null,
    round: uso.round ?? null,
    // **A.260 (Davide, 15/11/2026): il consumo si conta in Round, non in colpi.** La A.251 del 06/11 lo dava
    // «ogni 10 colpi» e l'app contava i colpi; gli Armamenti 0.83, pubblicati dopo, dicevano 10 Round
    // «indipendentemente dal numero di attacchi», e la A.260 ha confermato il manuale: una carica alimenta la
    // manifestazione per 10 Round consecutivi, qualunque cosa il personaggio faccia. Nessun `ogniColpi` esce più
    // da qui: un campo che non esiste si rompe, un campo che resta a null si legge come «nessun limite».
    indipendenteDagliAttacchi: true,
    va: uso.va ?? 0,
    dannoExtra: uso.danno_extra ?? 0,
    testo: uso.testo ?? null,
    attiva: !!stato?.attiva,
    rimasti: stato?.rimasti ?? 0,
    // «1 PM · 15 Round» oppure «attiva · 7 Round»
    sintesi: stato?.attiva ? `attiva · ${stato.rimasti} Round`
      : costo && uso.round ? `${costo} · ${uso.round} Round` : null,
  };
}

/**
 * Lotto 261: che cosa dà la lama finché è manifestata, in parole: i tre bonus del cristallo (§7.25.5, A.308), una volta
 * ciascuno. Vuoto se l'arma non ne ha (Classe che non li riceve, colore senza numero).
 */
export function bonusDellaLama(arma) {
  const f = arma?.focalizzatore;
  if (!f || f.custode) return [];
  const segno = (n) => (n > 0 ? `+${n}` : `${n}`);
  return [
    f.va ? `${segno(f.va)} VA d'attacco` : null,
    f.parata ? `${segno(f.parata)} VA di parata` : null,
    f.danno ? `${segno(f.danno)} al danno` : null,
  ].filter(Boolean);
}

/** «Termina»: la frase che dice che cosa si è tolto. I PM spesi non tornano mai (A.158). */
export function fraseTermina(arma) {
  const b = bonusDellaLama(arma);
  return `${arma?.nome ?? 'L’arma'}: lama terminata${b.length ? `, tolti ${b.join(', ')}` : ''}. I PM e le cariche spesi non tornano.`;
}

/**
 * Le armi la cui durata è finita passando dal Round `da` al Round `a` (`sessione.attivazioniArmi` com'era a `da`).
 * Restituisce gli uid, ordinati. Non modifica niente: l'attivazione scaduta sparisce da sé nell'allineamento.
 */
export function armiScadute(sessione, da, a) {
  const mappa = isOggetto(sessione?.attivazioniArmi) ? sessione.attivazioniArmi : {};
  const out = [];
  for (const [uid, x] of Object.entries(mappa)) {
    if (!isOggetto(x) || !Number.isInteger(x.round) || x.round < 1) continue;
    const dal = Number.isInteger(x.dal) && x.dal >= 1 ? x.dal : 1;
    const prima = dal + x.round - da > 0;
    const dopo = dal + x.round - a > 0;
    if (prima && !dopo) out.push(uid);
  }
  return out.sort();
}
