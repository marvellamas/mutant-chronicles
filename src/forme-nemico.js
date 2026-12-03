// Le forme di un nemico nello scontro (A.203, A.273, A.288) e la sua Armatura (A.299–A.300, mail di Davide del 29/11/2026).
//
// «Armatura naturale e attacchi seguono la forma scelta.» L'AR di un nemico si legge **solo da qui**: `arAttuale`. È l'unico punto che
// guarda l'AR per forma; chi mostra o applica l'AR di un nemico passa da questa funzione (tests/ar-forme-275.test.js).

/**
 * A.203 — la configurazione di ingombro attuale di un nemico (la Madre delle Murene parzialmente o completamente emersa): quella
 * scelta, altrimenti quella il cui spazio è lo Spazio del profilo (la configurazione di partenza). null se il profilo non ne ha.
 */
export function configurazioneAttuale(p) {
  const lista = p?.scheda?.configurazioni ?? [];
  if (!lista.length) return null;
  return lista.find((x) => x.id === p.configurazione) ?? lista.find((x) => x.spazio === p.scheda?.spazio) ?? lista.at(-1);
}

/**
 * L'AR { totale, magica } di un nemico adesso: quella della forma attuale se la forma ne dichiara una, altrimenti quella della scheda
 * (le creature senza forme, e le schede salvate prima del lotto 275: nessun errore, vale l'AR unica). Per un tipo del bestiario, non
 * ancora in uno scontro, si passa { scheda: nemico }: vale la forma di partenza.
 */
export function arAttuale(p) {
  return configurazioneAttuale(p)?.ar ?? p?.scheda?.ar ?? null;
}

/**
 * Per chi descrive un tipo di nemico (pagina del bestiario): le AR delle forme raggruppate, nell'ordine delle forme —
 * [{ ar, forme: ['Umanoide'] }, { ar, forme: ['Ibrida', 'Lupo'] }]. null se nessuna forma dichiara un'AR.
 */
export function arPerForma(scheda) {
  const conf = scheda?.configurazioni ?? [];
  if (!conf.some((c) => c.ar)) return null;
  const gruppi = [];
  for (const c of conf) {
    const ar = arAttuale({ scheda, configurazione: c.id });
    const g = gruppi.find((x) => x.ar.totale === ar.totale && x.ar.magica === ar.magica);
    if (g) g.forme.push(c.nome); else gruppi.push({ ar, forme: [c.nome] });
  }
  return gruppi;
}
