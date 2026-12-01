// Lotto 265 — «Riapri lo scontro»: l'unico posto che fa il lavoro. Si raggiunge da due punti (l'elenco «Scontri chiusi» del Tavolo e la riga
// della scena che dice «Scontro terminato»), ma passa sempre da qui.
//
// Il server rimette lo stato com'era alla chiusura (src/scontro.js → riapri). Se c'è già un altro scontro aperto non si sovrascrive niente e non si
// perde niente: si chiede quale tenere, e **tutte e due le scelte salvano i dati** — lo scontro che non resta aperto sta nell'archivio e si riapre
// allo stesso modo. Il Direttore trova la riga nel diario (regola ferrea: chi gioca è libero, lui è informato).
import { chiedi } from './finestrella.js';
import { avviso, avvisoErrore } from './avvisi.js';
import { mandaAvviso } from '../avvisi-invio.js';
import { erroreRisposta } from './errore-risposta.js';
import { diTurno } from '../scontro.js';

/**
 * @param o { id, nome, da: «dall'elenco degli scontri chiusi» | «dalla scena …», dopo?(scontro) }
 * @returns Promise<boolean> vero se lo scontro è stato riaperto
 */
/** Due scontri possono chiamarsi uguale (il nome è la data): si distinguono con l’ora in cui sono nati. */
function etichetta(a, altroNome) {
  if (a.nome !== altroNome) return a.nome;
  const ora = a.creato ? new Date(a.creato).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) : null;
  return ora ? `${a.nome}, aperto alle ${ora}` : `${a.nome} (quello aperto ora)`;
}

export async function riapriScontro({ id, nome, da = 'dall’elenco degli scontri chiusi', dopo = null }) {
  const chiama = (corpo) => fetch(`api/scontri/${encodeURIComponent(id)}/riapri`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo ?? {}) }).catch(() => null);
  let r = await chiama();
  if (!r) { avvisoErrore(`«${nome}» non è stato riaperto: il server non risponde.`); return false; }
  if (r.status === 409) {
    const j = await r.json().catch(() => ({}));
    if (j.aperti?.length === 1) {
      const a = j.aperti[0];
      const scelta = await chiedi({
        titolo: 'C’è già uno scontro aperto',
        testo: `«${etichetta(a, nome)}» (Round ${a.round}) è aperto. Il Tavolo tiene un solo scontro aperto per volta, quindi riaprire «${nome}» vuol dire chiudere quello. Nessuna delle due strade perde dati: lo scontro che non resta aperto va nell’archivio e si riapre allo stesso modo.`,
        si: `Chiudi «${etichetta(a, nome)}» e riapri «${nome} (chiuso)»`, no: `Lascia aperto «${etichetta(a, nome)}»`,
      });
      if (!scelta) { avviso(`Lasciato aperto «${a.nome}». «${nome}» resta nell’archivio degli scontri chiusi.`); return false; }
      r = await chiama({ sostituisci: a.id });
      if (!r) { avvisoErrore(`«${nome}» non è stato riaperto: il server non risponde.`); return false; }
    } else {
      avvisoErrore(j.errore ?? `«${nome}» non è stato riaperto (${r.status}).`);
      return false;
    }
  }
  if (!r.ok) {
    const e = await erroreRisposta(r, `«${nome}» non è stato riaperto`);
    avvisoErrore(`${e.message}. Lo scontro è ancora nell’archivio, com’era: non si è perso niente.`);
    return false;
  }
  const { scontro, chiusoOra } = await r.json();
  const di = diTurno(scontro);
  avviso(`«${scontro.nome}» riaperto: Round ${scontro.round}${di ? `, di turno ${di.nome}` : ''}.${chiusoOra ? ` «${chiusoOra.nome}» è stato chiuso e sta nell’archivio.` : ''}`, { tipo: 'ok' });
  mandaAvviso({
    chi: scontro.nome, cosa: 'scontro riaperto',
    numeri: `Round ${scontro.round}${di ? `, di turno ${di.nome}` : ''}${chiusoOra ? ` · chiuso «${chiusoOra.nome}» (Round ${chiusoOra.round}) per fare posto` : ''}`,
    motivo: `riaperto ${da}; stato com’era alla chiusura (i bonus «solo per lo scontro» tolti alla chiusura non tornano)`, dove: 'registro dello scontro', gravita: 'media',
  });
  if (typeof dopo === 'function') await dopo(scontro);
  return true;
}

/** L'elenco degli scontri chiusi per il Tavolo (solo il PC del master lo legge; per gli altri è vuoto). */
export async function leggiScontriChiusi() {
  try {
    const r = await fetch('api/scontri/archivio', { cache: 'no-store' });
    return r.ok ? await r.json() : [];
  } catch { return []; }
}
