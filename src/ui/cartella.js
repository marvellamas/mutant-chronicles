// Collegamento con il server della cartella dei personaggi (server.mjs, branch tavolo-direttore). Se il
// server non c'è (npx serve, GitHub Pages) ogni funzione risponde «niente server» e l'app resta com'era:
// localStorage più export e import.
import { intestazioneDispositivo } from './dispositivo.js';
import { mandaAvviso } from '../avvisi-invio.js';

let disponibile = null; // null: non ancora chiesto
// «Modifica master» (12/10): la pagina è aperta sul PC dove gira il server? Lo dice il server in /api/ping («master»)
let master = false;
// che cosa ha risposto /api/ping nel campo «master»: undefined = server acceso prima del 13/10, che non lo dice
let pingMaster;
/** Contesto master: questa pagina è sul PC del server (mai un tablet in rete). Vale dopo serverCartella(). */
export const contestoMasterQui = () => disponibile === true && master;
/** Che cosa ha risposto il ping sul contesto master: true, false o undefined (server vecchio). Per la riga di stato. */
export const pingMasterQui = () => pingMaster;

/**
 * C'è il server della cartella? Prima una HEAD su versione.json, che c'è con qualunque server statico: solo
 * server.mjs risponde con l'intestazione X-Mutant-Server (così senza server nessuna richiesta fallisce e la
 * console resta pulita); poi /api/ping. Un secondo di attesa al massimo per ciascuna.
 */
/** L'Atto corrente della campagna, come lo dice il server nel ping (A.187); null senza server. */
let attoServer = null;
export const attoCampagna = () => attoServer;

export async function serverCartella() {
  if (disponibile !== null) return disponibile;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 1000);
    const h = await fetch('versione.json', { method: 'HEAD', signal: ctrl.signal, cache: 'no-store' });
    if (h.headers.get('X-Mutant-Server') !== '1') { clearTimeout(t); disponibile = false; return disponibile; }
    const r = await fetch('api/ping', { signal: ctrl.signal, cache: 'no-store' });
    clearTimeout(t);
    const j = r.ok ? await r.json() : null;
    disponibile = j?.ok === true && j.app === 'mutant';
    pingMaster = disponibile ? j.master : undefined;
    attoServer = disponibile && typeof j.atto === 'string' ? j.atto : null;
    master = disponibile && j.master === true;
  } catch {
    disponibile = false;
  }
  return disponibile;
}

/** Elenco dei file della cartella, o null se non si legge. */
export async function elencoCartella() {
  if (!(await serverCartella())) return null;
  try {
    const r = await fetch('api/personaggi', { cache: 'no-store' });
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  }
}

/** Testo di un file della cartella. */
export async function leggiCartella(file) {
  const r = await fetch(`api/personaggi/${encodeURIComponent(file)}`, { cache: 'no-store' });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).errore ?? `errore ${r.status}`);
  return r.text();
}

/** «Aggiungi PG al tavolo»: scrive il file solo se non c'è già. { scritto: true } oppure { esiste: true }. */
export async function creaInCartella(file, testo) {
  const r = await fetch(`api/personaggi/${encodeURIComponent(file)}`, { method: 'PUT', body: testo, headers: { 'Content-Type': 'application/json', 'X-Mutant-Nuovo': '1', ...intestazioneDispositivo() } });
  const j = await r.json().catch(() => ({}));
  if (r.status === 409 && j.esiste) return { esiste: true };
  if (!r.ok) throw (r.status >= 500 ? erroreScrittura(file, j, r.status) : new Error(j.errore ?? `errore ${r.status}`));
  return { scritto: true, ...j };
}

/** Testo di un file con la sua revisione (data di modifica sul server): { testo, mtime }. */
export async function leggiCartellaConRevisione(file) {
  const r = await fetch(`api/personaggi/${encodeURIComponent(file)}`, { cache: 'no-store' });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).errore ?? `errore ${r.status}`);
  return { testo: await r.text(), mtime: r.headers.get('X-Mutant-Mtime') };
}

/**
 * Scrive un file nella cartella: { file, mtime }. Con `mtime` (la revisione letta) il server rifiuta la
 * scrittura se il file è cambiato nel frattempo: errore con `conflitto: true`. Se il file contiene un altro
 * personaggio il server rifiuta: errore con `altroPersonaggio: true`.
 */
/**
 * **Una scrittura sul personaggio che non riesce lo dice, in parole da tavolo** (lotto 265; la guida del 264 aveva trovato «Colpito» che, con il file
 * in sola lettura, mostrava il testo tecnico del sistema — «EPERM: operation not permitted, rename 'C:\\…\\Dimitri….json.tmp-20972-19' -> …» — e
 * nessuno lo diceva al Direttore). Tutte le scritture di un personaggio passano da `scriviCartella` (o `creaInCartella`): qui sta l'unica
 * traduzione, quindi «Colpito», l'annullo del colpo, le perdite periodiche, i bonus del master e il salvataggio della scheda ne hanno la stessa forma.
 * L'errore porta `scrittura: true` e il testo grezzo in `tecnico`; il Direttore trova una voce nel diario (una volta al minuto per file e causa).
 */
export function nomeDelFile(file) {
  return String(file ?? '').replace(/\.json$/i, '').replace(/_liv\d+.*$/i, '').replace(/[-_]+/g, ' ').trim() || 'questo personaggio';
}
export function spiegaScrittura(file, grezzo, stato = null) {
  const nome = nomeDelFile(file);
  const g = String(grezzo ?? '');
  let causa;
  if (/EPERM|EACCES|EROFS|read-only|sola lettura/i.test(g)) causa = 'il file è in sola lettura o non si può modificare';
  else if (/EBUSY|resource busy|locked/i.test(g)) causa = 'il file è aperto in un altro programma';
  else if (/ENOSPC|no space/i.test(g)) causa = 'il disco è pieno';
  else causa = stato ? `il server ha risposto con un errore (${stato})` : 'il server non ha potuto scrivere';
  return { nome, causa, testo: `Il file di ${nome} non si riesce a salvare: ${causa}. Togli il blocco al file (o chiudi chi lo tiene aperto) e riprova: finché non si salva, niente è cambiato.` };
}
const giaDetti = new Map();
function dilloAlDirettore(nome, causa, file) {
  const k = `${file}|${causa}`;
  const adesso = Date.now();
  if (adesso - (giaDetti.get(k) ?? 0) < 60000) return;
  giaDetti.set(k, adesso);
  mandaAvviso({ chi: nome, cosa: 'file non salvato', motivo: causa, numeri: 'la modifica non è stata scritta', dove: 'file del personaggio nella cartella', gravita: 'grossa' });
}
function erroreScrittura(file, j, stato, extra = {}) {
  const s = spiegaScrittura(file, j?.errore, stato);
  dilloAlDirettore(s.nome, s.causa, file);
  return Object.assign(new Error(s.testo), { scrittura: true, tecnico: j?.errore ?? `errore ${stato}`, ...extra });
}

export async function scriviCartella(file, testo, { mtime } = {}) {
  // «il tablet è una vista» (21/10/2026): l'identificativo del dispositivo, così il server sa chi scrive e
  // può rifiutare chi prova a scrivere un personaggio che non è il proprio. Sul PC del Direttore non ha
  // effetto (server.mjs → req.mutantMaster resta sempre autorizzato, qualunque intestazione porti).
  const headers = { 'Content-Type': 'application/json', ...(mtime ? { 'X-Mutant-Mtime': String(mtime) } : {}), ...intestazioneDispositivo() };
  const r = await fetch(`api/personaggi/${encodeURIComponent(file)}`, { method: 'PUT', body: testo, headers });
  const j = await r.json().catch(() => ({}));
  // `altroPersonaggio`: il file contiene un altro PG (bug del 04/10/2026): non è un conflitto di revisione, il
  // riquadro «Il master ha aggiornato» non si apre; il messaggio del server dice che cosa fare
  // `nonAutorizzato` (21/10/2026): questo dispositivo non può scrivere questo personaggio (non l'ha scelto, o ne
  // ha scelto un altro). Nemmeno questo è un conflitto di revisione: non si ritenta da soli, il messaggio resta
  // finché il giocatore non sceglie il personaggio giusto (o il Direttore corregge l'abbinamento).
  if (!r.ok) {
    const speciale = r.status === 409 || j.altroPersonaggio || j.nonAutorizzato || r.status === 403;
    if (!speciale && r.status >= 500) throw erroreScrittura(file, j, r.status);
  }
  if (!r.ok) throw Object.assign(new Error(j.errore ?? `errore ${r.status}`), { conflitto: r.status === 409 && !j.altroPersonaggio, altroPersonaggio: !!j.altroPersonaggio, nonAutorizzato: !!j.nonAutorizzato });
  return j;
}

/** «Modifica master»: salva una copia del file del PG prima di cambiarne le scelte (solo dal PC del master) → nome della copia. */
export async function salvaBackupMaster(nome, testo) {
  const r = await fetch('api/backup-master', { method: 'POST', body: JSON.stringify({ nome, testo }), headers: { 'Content-Type': 'application/json' } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.errore ?? `errore ${r.status}`);
  return j.file;
}

/** «Modifica master»: il testo di una copia salvata, per «Annulla» di una modifica di scelta. */
export async function leggiBackupMaster(file) {
  const r = await fetch(`api/backup-master/${encodeURIComponent(file)}`, { cache: 'no-store' });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).errore ?? `errore ${r.status}`);
  return r.text();
}

/**
 * Il rientro (src/giornale.js, src/rientro.js): manda il giornale delle operazioni fatte offline. Il server
 * **non applica niente**: le mette in attesa del Direttore e risponde { inAttesa: [id,…], decise: { id:
 * 'approvata' | 'scartata' } }, cioè che cosa ha già deciso fra quelle presentate. Idempotente: ripresentare
 * lo stesso giornale (lo si rimanda a ogni giro, finché non si sa com'è andata) non duplica niente.
 */
export async function inviaGiornale(file, operazioni, ritira = []) {
  const r = await fetch(`api/personaggi/${encodeURIComponent(file)}/giornale`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...intestazioneDispositivo() }, body: JSON.stringify({ operazioni, ...(ritira.length ? { ritira } : {}) }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.errore ?? `errore ${r.status}`);
  return j;
}

/** Le modifiche offline in attesa, per la schermata di rientro (solo dal PC del Direttore; null se non si legge). */
export async function leggiRientro() {
  if (!(await serverCartella())) return null;
  try {
    const r = await fetch('api/rientro', { cache: 'no-store' });
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  }
}

/** La risposta del Direttore: { <idOperazione>: 'approva' | 'scarta' }. Quello che non c'è resta in attesa. */
export async function decidiRientro(pgId, decisioni) {
  const r = await fetch('api/rientro', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pgId, decisioni }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.errore ?? `errore ${r.status}`);
  return j;
}

/** Lotto 175 (A.233): scena e capitolo della campagna dal server, { scena, capitolo, ultimo? }; null senza server. */
export async function leggiMomento() {
  if (!(await serverCartella())) return null;
  try {
    const r = await fetch('api/momento', { cache: 'no-store' });
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  }
}

/**
 * Lotto 215: il tablet dice al server quanti punti dell'adeguamento ha messo (solo in memoria sul server, per la plancia: non scrive
 * nessun file). Silenzioso: se non c'è il server o la richiesta fallisce non succede niente, e i punti restano dove sono.
 */
export async function comunicaAvanzamento(av) {
  try {
    if (!(await serverCartella())) return;
    await fetch('api/adeguamento/avanzamento', { method: 'POST', body: JSON.stringify(av), headers: { 'Content-Type': 'application/json' } });
  } catch { /* è solo informazione per il Direttore */ }
}
export async function togliAvanzamento(chiave) {
  try {
    if (!(await serverCartella())) return;
    await fetch(`api/adeguamento/avanzamento?chiave=${encodeURIComponent(chiave)}`, { method: 'DELETE' });
  } catch { /* come sopra */ }
}
/** { chiave: { riga, assegnati, monte, quando } } come lo ha il server; {} senza server. */
export async function leggiAvanzamenti() {
  try {
    if (!(await serverCartella())) return {};
    const r = await fetch('api/adeguamento/avanzamento', { cache: 'no-store' });
    return r.ok ? (await r.json()).avanzamenti ?? {} : {};
  } catch { return {}; }
}

/** «Nuova scena», «Nuovo capitolo» o «Annulla» del Direttore (403 dai tablet). Restituisce il momento nuovo. */
export async function comandoMomento(azione) {
  const r = await fetch('api/momento', { method: 'POST', body: JSON.stringify({ azione }), headers: { 'Content-Type': 'application/json' } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.errore ?? `errore ${r.status}`);
  return j;
}
