// Mappa di battaglia, lotto 2 (docs/battlemap/piano.md): elenco delle scene nella plancia del Tavolo del Master, con
// «Nuova scena di battaglia», «Apri», «Rinomina», «Duplica» e «Archivia». Non si cancella mai: «Archivia» sposta il file in
// scene/archivio/ sul server. Ogni scrittura porta la revisione: se la scena è cambiata altrove, si avvisa e si rilegge.
import { semplicePredefinita } from '../../mappa/semplice.js';
import { h } from '../dom.js';
import { avviso, avvisoErrore } from '../avvisi.js';
import { nuovaScena, idScena, duplicaScena, nomeLibero, nomeGiaUsato, avvisoNomeDoppio } from '../../mappa/scena.js';
import { elencoScene, leggiScena, salvaScena } from './api.js';
import { chiediTesto, chiedi } from '../finestrella.js';
import { sceneConStato, ETICHETTE_SCENA } from '../../mappa/stato-scene.js';

const ID_PANNELLO = 'plancia-scene-mappa';

/** Il nome del pulsante, in un posto solo (lotto 274): «Nuova scena…» di Campagna è un'altra cosa (gli usi per scena). */
export const NOME_NUOVA_SCENA = 'Nuova scena di battaglia';

/**
 * Stato del pannello dentro lo stato della plancia: { aperto, elenco: [...] | null, errore, occupato }.
 * `ridisegna` ridisegna la plancia; `apri(id)` va alla pagina della scena.
 */
export function statoScene({ aperto = false } = {}) {
  return { aperto, elenco: null, scontri: [], errore: null, occupato: false };
}

async function ricarica(st, ridisegna) {
  try {
    // 09/10: anche gli scontri, per lo stato accanto a ogni scena (In corso, Scontro terminato, Bozza)
    const [scene, scontri] = await Promise.all([elencoScene(), fetch('api/scontri', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : [])).catch(() => [])]);
    st.elenco = scene;
    st.scontri = Array.isArray(scontri) ? scontri : [];
    st.errore = null;
  } catch (e) {
    st.errore = `Scene non lette: ${e.message}`;
  }
  ridisegna();
}

/** Voce «Mappa» della testata della plancia: apre l'elenco delle scene e ci porta lo sguardo. */
export function apriElencoScene(st, ridisegna) {
  st.aperto = true;
  ridisegna();
  document.getElementById(ID_PANNELLO)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  return ricarica(st, ridisegna);
}

/** Un'operazione alla volta, con l'esito negli avvisi e l'elenco riletto alla fine. */
async function operazione(st, ridisegna, fn) {
  if (st.occupato) return;
  st.occupato = true;
  ridisegna();
  try {
    await fn();
  } catch (e) {
    avvisoErrore(e.message);
  } finally {
    st.occupato = false;
    await ricarica(st, ridisegna);
  }
}

/** Salva; se la scena è stata cambiata altrove avvisa e non riprova (l'elenco si rilegge comunque). */
async function salvaOAvvisa(s, cosa) {
  const esito = await salvaScena(s);
  if (esito.conflitto) {
    avvisoErrore(`${cosa}: la scena «${esito.attuale?.nome ?? s.nome}» è stata cambiata in un’altra finestra. Riprova sull’elenco aggiornato.`);
    return null;
  }
  return esito.scena;
}

/** Nome con una finestrella dentro la pagina (non prompt del browser: tablet e prove). */
const chiediNome = async (titolo, attuale, conferma = 'OK') => (await chiediTesto({ titolo, etichetta: 'Nome', valore: attuale, conferma }))?.slice(0, 120) ?? null;

/** I nomi delle scene che ci sono adesso (riletti dal server; se non risponde, quelli già in elenco). */
const nomiScene = async (st, tranne = null) => (await elencoScene().catch(() => st.elenco ?? [])).filter((v) => v.id !== tranne).map((v) => v.nome);
const avvisaDoppione = (nome, nomi) => { if (nomeGiaUsato(nome, nomi)) avviso(avvisoNomeDoppio(nome), { durata: 8000 }); };

/**
 * @param scontroAperto id dello scontro aperto (dalla plancia, sempre aggiornato) per l'etichetta «In corso»
 */
export function pannelloScene(ctx, st, { ridisegna, apri, scontroAperto = undefined, riapri = null, riapribili = null }) {
  const azioni = {
    nuova: async () => {
      const nomi = await nomiScene(st);
      const nome = await chiediNome(`${NOME_NUOVA_SCENA} (per esempio «Cripta di Mishima»)`, nomeLibero('Nuova scena', nomi), 'Crea');
      if (!nome) return;
      avvisaDoppione(nome, nomi);
      operazione(st, ridisegna, async () => {
        const s = await salvaOAvvisa(nuovaScena({ id: idScena(nome), nome, dati: ctx.dati, semplice: semplicePredefinita(ctx.dati), nebbiaConPg: ctx.dati.mappa.visuale.automatica_predefinita }), NOME_NUOVA_SCENA);
        if (s) { avviso(`Scena creata: ${s.nome}.`); apri(s.id); }
      });
    },
    rinomina: async (v) => {
      const nome = await chiediNome('Rinomina la scena', v.nome, 'Rinomina');
      if (!nome || nome === v.nome) return;
      avvisaDoppione(nome, await nomiScene(st, v.id));
      operazione(st, ridisegna, async () => {
        const s = await salvaOAvvisa({ ...(await leggiScena(v.id)), nome }, 'Rinomina');
        if (s) avviso(`Scena rinominata: ${s.nome}.`);
      });
    },
    duplica: async (v) => {
      const nomi = await nomiScene(st);
      const nome = await chiediNome('Nome della copia', nomeLibero(`${v.nome} (copia)`, nomi), 'Duplica');
      if (!nome) return;
      avvisaDoppione(nome, nomi);
      operazione(st, ridisegna, async () => {
        const s = await salvaOAvvisa(duplicaScena(await leggiScena(v.id), { id: idScena(nome), nome }), 'Duplica');
        if (s) avviso(`Scena duplicata: ${s.nome}.`);
      });
    },
    archivia: async (v) => {
      if (!(await chiedi({ titolo: `Archiviare «${v.nome}»?`, testo: 'Esce dall’elenco ma non si cancella: il file passa in scene/archivio/ sul PC del master.', si: 'Archivia' }))) return;
      operazione(st, ridisegna, async () => {
        const s = await salvaOAvvisa({ ...(await leggiScena(v.id)), archiviata: true }, 'Archivia');
        if (s) avviso(`Scena archiviata: ${s.nome} (scene/archivio/).`);
      });
    },
  };
  // 09/10: prima le scene dello scontro in corso, con l'etichetta dello stato
  const elenco = sceneConStato(st.elenco ?? [], st.scontri, scontroAperto);
  // 08/10: aperto di partenza (pagina del Tavolo): l'elenco si legge alla prima apertura, una volta
  if (st.aperto && st.elenco === null && !st.lettaAllApertura) { st.lettaAllApertura = true; ricarica(st, ridisegna); }
  return h('details', {
    class: 'riquadro scene-mappa', id: ID_PANNELLO, open: st.aperto,
    ontoggle: (e) => {
      st.aperto = e.target.open;
      if (st.aperto && st.elenco === null) ricarica(st, ridisegna);
    },
  },
  h('summary', {}, h('strong', {}, 'Mappe di battaglia'), st.elenco ? ` (${elenco.length} scen${elenco.length === 1 ? 'a' : 'e'})` : ''),
  h('p', { class: 'nota' }, 'Scene della mappa, in scene/ sul server: immagine, griglia e, nei prossimi lotti, nebbia, muri e token. Le immagini stanno in mappe/.'),
  h('div', { class: 'riga-azioni' },
    h('button', { type: 'button', class: 'btn', spento: st.occupato && 'Un attimo: sto aspettando il server.', onclick: azioni.nuova }, NOME_NUOVA_SCENA)),
  st.errore ? h('p', { class: 'riquadro attenzione', role: 'status' }, st.errore) : null,
  st.elenco === null ? h('p', { class: 'vuoto' }, 'Lettura delle scene…')
    : elenco.length ? h('ul', { class: 'scene-elenco' }, elenco.map((v) => h('li', {},
      h('button', { type: 'button', class: 'nome-scena', title: 'Apre la mappa di questa scena', onclick: () => apri(v.id) }, v.nome),
      v.statoScontro === 'terminato' && riapri && riapribili?.has(v.collegamento?.scontro) ? h('button', { type: 'button', class: 'btn btn-piccolo', title: 'Rimette lo scontro collegato com’era alla chiusura', onclick: () => riapri(v) }, 'Riapri lo scontro') : null,
      v.statoScontro ? h('span', { class: `etichetta-scena ${v.statoScontro}`, title: ETICHETTE_SCENA[v.statoScontro].titolo }, ETICHETTE_SCENA[v.statoScontro].testo) : null,
      h('small', { class: 'nota' }, ` ${v.colonne} × ${v.righe} Q · ${v.mappa ? 'con immagine' : 'senza immagine'} · rev. ${v.revisione}`),
      h('span', { class: 'scene-azioni' },
        h('button', { type: 'button', class: 'btn btn-piccolo primario', spento: st.occupato && 'Un attimo: sto aspettando il server.', onclick: () => apri(v.id) }, 'Apri'),
        h('button', { type: 'button', class: 'btn btn-piccolo', spento: st.occupato && 'Un attimo: sto aspettando il server.', onclick: () => azioni.rinomina(v) }, 'Rinomina'),
        h('button', { type: 'button', class: 'btn btn-piccolo', spento: st.occupato && 'Un attimo: sto aspettando il server.', onclick: () => azioni.duplica(v) }, 'Duplica'),
        h('button', { type: 'button', class: 'btn btn-piccolo', spento: st.occupato && 'Un attimo: sto aspettando il server.', title: 'Toglie la scena dall’elenco senza cancellarla (scene/archivio/)', onclick: () => azioni.archivia(v) }, 'Archivia')))))
      : h('p', { class: 'vuoto' }, `Nessuna scena: «${NOME_NUOVA_SCENA}» ne crea una.`));
}
