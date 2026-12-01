// Tavolo del Master, pezzi 2 e 3 (docs/tavolo-direttore.md): riquadro dello scontro nella plancia. Ordine
// d'Iniziativa con il dado dal vivo o dell'app, turni e Round, nemici dal bestiario (copie numerate),
// partecipanti scritti a mano (provvisori), durate degli Stati, registro. Le regole stanno in src/scontro.js; qui la
// presentazione e il salvataggio sul server con la revisione (server.mjs → /api/scontri).
import { h } from './dom.js';
import { chiedi, apri } from './finestrella.js';
import { avvisoErrore } from './avvisi.js';
import { infoValore } from './tooltip.js';
import { tira, tiroManuale } from '../tiri.js';
import {
  nuovoScontro, aggiungiPartecipante, attaccoManuale, togliPartecipante, registraTiro, ordineIniziativa, spostaAlleato,
  diTurno, registraDurata, avanti, chiudi, dadoIniziativa, durataStato, aggiungiNemici,
  aggiungiPgAlTavolo, momentoStrano, pgFuoriDalloScontro,
} from '../scontro.js';
import { mandaAvviso } from '../avvisi-invio.js';
import { stessaChiave } from '../veicoli-registro.js';
import { apriAggiungiNemico } from './aggiungi-nemico.js';
import { baseIniziativaNemico } from '../iniziativa-creature.js';
import { erroreRisposta } from './errore-risposta.js';

// lotto 249: un valore che non c'è si legge «—», non «undefined» e non «NaN» (un partecipante scritto fuori
// dall'app può non avere la base dell'Iniziativa: lo dice, invece di mostrare una parola inglese)
const numero = (n) => (!Number.isFinite(Number(n)) ? '—' : (Number(n) < 0 ? `−${-Number(n)}` : String(Number(n))));
const senzaBase = (p) => !Number.isFinite(Number(p?.base));
/** M4 (11/10): livello medio dei PG al tavolo, per le tabelle di «Crea nemico…» (8 senza nessuno al tavolo). */
const livelloPg = (st) => {
  const l = (st.pgAlTavolo ?? []).map((v) => v.livello).filter((x) => typeof x === 'number');
  return l.length ? Math.round(l.reduce((a, b) => a + b, 0) / l.length) : 8;
};
/** Tiro dal vivo: il valore scritto, controllato sull'intervallo del dado (src/tiri.js). */
const dalVivo = (valore, spec) => { const r = tiroManuale(valore, spec); if (r.errore) throw new Error(r.errore); return r.tiro; };

/** Scontro aperto più recente sul server, o null. */
export async function leggiScontroAperto() {
  const r = await fetch('api/scontri', { cache: 'no-store' });
  if (!r.ok) throw await erroreRisposta(r, 'scontri');
  const aperto = (await r.json()).find((s) => s.stato === 'aperto');
  if (!aperto) return null;
  return { id: aperto.id, revisione: aperto.revisione };
}

export async function leggiScontro(id) {
  const r = await fetch(`api/scontri/${encodeURIComponent(id)}`, { cache: 'no-store' });
  if (!r.ok) throw await erroreRisposta(r, 'scontro');
  return r.json();
}

/**
 * Movimento del Round di un partecipante, dalla scena collegata allo scontro (A.136; server.mjs → /api/movimento-round):
 * { fascia, daPasso, q, round } oppure null (server spento, nessuna scena, nessun token).
 */
export async function leggiMovimentoRound(scontro, partecipante) {
  try {
    const r = await fetch(`api/movimento-round?${new URLSearchParams({ scontro, partecipante })}`, { cache: 'no-store' });
    if (!r.ok) return null;
    const j = await r.json();
    return j?.fascia ? j : null;
  } catch {
    return null;
  }
}

/** Salva: { scontro } se riesce, { conflitto: scontro attuale } se un'altra finestra l'ha cambiato. */
export async function salvaScontro(s) {
  const r = await fetch(`api/scontri/${encodeURIComponent(s.id)}`, { method: 'PUT', body: JSON.stringify(s), headers: { 'Content-Type': 'application/json' } });
  const j = await r.json().catch(() => ({}));
  if (r.status === 409) return { conflitto: j.attuale ?? null };
  if (!r.ok) throw new Error(j.errore ?? `errore ${r.status}`);
  return { scontro: j };
}

/**
 * Una riga nel registro dello scontro (12/10, punto 2: server.mjs → POST /api/scontri/<id>/riga). La aggiunge il
 * server, senza riscrivere il file: così la scheda registra i tiri di dado e gli attacchi anche da un tablet, a cui
 * lo scontro arriva senza i dati dei nemici. { ok, revisione, round } oppure errore.
 */
export async function rigaScontro(id, testo) {
  const r = await fetch(`api/scontri/${encodeURIComponent(id)}/riga`, { method: 'POST', body: JSON.stringify({ testo }), headers: { 'Content-Type': 'application/json' } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.errore ?? `errore ${r.status}`);
  return j;
}

export const idNuovo = (d = new Date()) => {
  const p = (n) => String(n).padStart(2, '0');
  return `scontro-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
};

/**
 * Riquadro dello scontro.
 * @param ctx { dati }
 * @param st stato della plancia: { scontro, viste (file → vista), pgAlTavolo: [vista], avvisoScontro, registroAperto, bozza,
 *   bestiario: voci di src/nemici.js → vociBestiario, bozzaNemici }
 * @param modifica (fn: scontro → scontro) salva il nuovo stato con la revisione
 * @param crea (scontro) salva uno scontro nuovo
 * @param parte 'tutto' (plancia a pagina intera), 'iniziativa' (Round, «Avanti», ordine, da tirare) o 'gestione'
 *   (aggiungi nemici e partecipanti, durate degli Stati, registro): i gruppi della barra della mappa (ritocchi del 06/10)
 * @param tablet (fase 2, lotto 7) { collegati: [chiavi dei PG con il tablet collegato], chiama(p) }: accanto a ogni PG
 *   l'indicatore del tablet e, se è collegato, il campanellino
 */
export function pannelloScontro(ctx, st, { modifica, crea, prepara = null, riapri = null, ridisegna, annullaColpo = null, attacca = null, indietro: indietroUi = null, reimposta = null, centra = null, chiediIniziativa: chiediUi = null, tablet = null }, parte = 'tutto') {
  const s = st.scontro;
  const dado = dadoIniziativa(ctx.dati);
  if (!s) {
    if (parte === 'gestione') return null;
    return h('section', { class: 'riquadro scontro-pannello' },
      h('h2', {}, 'Scontro'),
      h('p', { class: 'nota' }, `Nessuno scontro aperto. «Nuovo scontro al volo» parte subito con i PG al tavolo (i nemici si aggiungono dopo); «Prepara scontro» apre le bozze con i nemici già scelti. L’Iniziativa di ciascuno è quella della scheda più ${dado.formula}, tirato dal vivo o dall’app (Giocatore §2.14, §5.1).`),
      h('div', { class: 'riga-azioni' },
        h('button', {
          // lotto 246: uno scontro si apre anche senza PG al tavolo (una trappola, un pericolo d'ambiente, solo nemici)
          type: 'button', class: `btn primario${st.pgAlTavolo.length ? '' : ' con-avviso'}`, title: st.pgAlTavolo.length ? 'Apre subito uno scontro con i PG al tavolo; i nemici si aggiungono dopo' : 'Nessun PG al tavolo: lo scontro si apre lo stesso e i partecipanti si aggiungono dopo',
          onclick: () => crea(nuovoScontro({ id: idNuovo(), pg: st.pgAlTavolo.map(pgDaVista) })),
        }, 'Nuovo scontro al volo'),
        // 09/10 (Marcello): accanto, la preparazione (bozze con i nemici, «Inizia»)
        prepara ? h('button', { type: 'button', class: 'btn', title: 'Bozze di scontro: nemici, quanti, note, difficoltà; «Inizia» le apre e chiede l’Iniziativa', onclick: prepara }, 'Prepara scontro') : null),
      // lotto 265: uno scontro chiuso per sbaglio si riapre com'era (stesso comando della riga «Scontro terminato» di una scena)
      riapri && st.scontriChiusi?.length ? h('details', { class: 'scontri-chiusi' },
        h('summary', {}, `Scontri chiusi (${st.scontriChiusi.length})`),
        h('ul', {}, st.scontriChiusi.slice(0, 8).map((c) => h('li', {}, h('strong', {}, c.nome), h('small', { class: 'nota' }, ` · chiuso al Round ${c.round}${c.chiuso ? ` · ${new Date(c.chiuso).toLocaleString('it-IT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}` : ''} `), h('button', { type: 'button', class: 'btn btn-piccolo', title: 'Rimette lo scontro com’era alla chiusura: Round, turno, Iniziativa, registro, PV', onclick: () => riapri(c) }, 'Riapri lo scontro'))))) : null);
  }
  const { ordinati, daTirare, spareggi, scelteAlleati } = ordineIniziativa(s);
  const diT = diTurno(s);
  const vistaDi = (p) => (p.tipo === 'pg' ? st.pgAlTavolo.find((v) => v.chiaveCartella === p.chiave) ?? null : null);
  const tiroDalVivo = (p, campo) => {
    const input = h('input', { type: 'number', min: dado.minimo, max: dado.massimo, step: 1, inputmode: 'numeric', class: 'input-d10', 'aria-label': `${campo === 'd10' ? 'Tiro d’Iniziativa' : 'Spareggio'} di ${p.nome}, dal vivo` });
    return h('span', { class: 'tiro-scontro' },
      input,
      h('button', { type: 'button', class: 'btn btn-piccolo', onclick: () => {
        const v = Number(input.value);
        modifica((x) => registraTiro(x, p.id, campo, dalVivo(v, dado), ctx.dati));
      } }, 'Inserisci'),
      dado.mancante ? h('small', { class: 'nota' }, dado.motivo) : h('button', { type: 'button', class: 'btn btn-piccolo', onclick: () => modifica((x) => registraTiro(x, p.id, campo, tira(dado).tiro, ctx.dati)) }, `Tira ${dado.formula}`));
  };
  const baseConProvenienza = (p) => {
    // A.200: un nemico tira con la base di scheda (mai sotto 0) più le penalità che ha adesso (Ferite, Stati): può essere negativa
    if (p.tipo === 'nemico') {
      const b = baseIniziativaNemico(p, ctx.dati);
      return infoValore(h('span', {}, numero(b.base)), { titolo: `Iniziativa di ${p.nome}: ${numero(b.base)}`, sottotitolo: 'Valore della scheda (minimo 0) più le penalità attuali (A.200)',
        provenienza: { righe: [{ fonte: 'Valore della scheda (minimo 0)', valore: b.minimo }, ...b.modifica.voci.map((x) => ({ fonte: x.etichetta, valore: x.valore }))], totale: b.base } });
    }
    const v = vistaDi(p);
    return v?.iniziativa?.provenienza
      ? infoValore(h('span', {}, numero(p.base)), { titolo: `Iniziativa di ${p.nome}: ${numero(p.base)}`, sottotitolo: 'Valore della scheda al momento dello scontro (§2.14)', provenienza: v.iniziativa.provenienza })
      : h('span', {}, numero(p.base));
  };
  const origine = (t) => (t.origine === 'app' ? 'app' : 'dal vivo');
  // fase 2, lotto 7: 📱 pieno se il tablet del PG è collegato (scheda o mappa aperta), sbiadito se no; «🔔 Chiedi di muovere»
  const statoTablet = (p) => {
    const c = (tablet.collegati ?? []).some((k) => stessaChiave(k, p.chiave));
    return h('span', { class: 'tablet-pg' },
      h('span', { class: `tablet-indicatore ${c ? 'collegato' : 'scollegato'}`, title: c ? `Tablet di ${p.nome} collegato` : `Tablet di ${p.nome} non collegato (pagina chiusa o in secondo piano)`, role: 'img', 'aria-label': c ? 'tablet collegato' : 'tablet non collegato' }, '📱'),
      c ? h('button', { type: 'button', class: 'btn btn-piccolo btn-campanello', title: `Chiedi a ${p.nome} di muovere: sul suo tablet (scheda o mappa) l’avviso grande con suono, vibrazione e «Muovi il PG sulla mappa»`, onclick: () => tablet.chiama(p) }, '🔔 Chiedi di muovere') : null);
  };
  const riga = (p, i) => {
    const inSpareggio = spareggi.some((g) => g.includes(p.id));
    const gruppoAlleati = scelteAlleati.find((g) => g.includes(p.id));
    // un nemico a 0 PV resta nella tabella, in grigio, al suo posto: saltarlo o no lo decide il master
    return h('tr', { class: `${diT?.id === p.id ? 'di-turno' : ''}${p.provvisorio ? ' provvisorio' : ''}${p.tipo === 'nemico' && p.pv.attuali === 0 ? ' a-zero' : ''}`.trim(), 'aria-current': diT?.id === p.id ? 'true' : null },
      h('td', { class: 'pos-scontro' }, diT?.id === p.id ? '▶' : String(i + 1)),
      h('th', { scope: 'row', class: p.tipo === 'nemico' ? `lato-${p.lato}` : null },
        // ritocchi del 07/10: dal nome si reimposta l'Iniziativa di quel partecipante (ritiro o valore a mano)
        // nella mappa il doppio clic sul nome centra la mappa sul token (il clic singolo aspetta un attimo il secondo)
        reimposta ? h('button', {
          type: 'button', class: 'btn-nome-scontro', title: `Reimposta l’Iniziativa di ${p.nome}: ritira o scrivi il valore a mano${centra ? ' (doppio clic: centra la mappa sul token)' : ''}`,
          onclick: () => { if (!centra) { reimposta(p.id); return; } clearTimeout(st.attesaNome); st.attesaNome = setTimeout(() => reimposta(p.id), 300); },
          ondblclick: centra ? () => { clearTimeout(st.attesaNome); centra(p); } : null,
        }, p.nome) : p.nome,
        // ritocchi del 07/10: ⌖ centra la mappa sul token e lo sceglie
        centra ? h('button', { type: 'button', class: 'btn btn-piccolo btn-centra', title: `Centra la mappa su ${p.nome} e sceglie il suo token`, 'aria-label': `Centra su ${p.nome}`, onclick: () => centra(p) }, '⌖') : null,
        p.provvisorio ? h('span', { class: 'etichetta' }, 'provvisorio') : null,
        p.tipo === 'pg' && tablet ? statoTablet(p) : null,
        p.lato === 'avversario' || p.tipo === 'nemico' ? h('small', { class: 'nota nome-lato' }, ` ${p.lato}`) : null,
        p.tipo === 'nemico' ? h('small', { class: 'nota' }, ` · PV ${p.pv.attuali}/${p.pv.massimo}`) : null),
      h('td', {}, baseConProvenienza(p), ` + ${p.d10.valore}`, h('small', { class: 'nota' }, ` (${origine(p.d10)})`),
        // lotto 249: senza la base non si inventa un totale, e si dice che cosa manca
        senzaBase(p) ? h('small', { class: 'nota motivo' }, ' Iniziativa della scheda non registrata: scrivila con «Iniziativa…».') : null),
      h('td', { class: 'totale-scontro' }, h('strong', {}, senzaBase(p) ? '—' : numero(p.base + p.d10.valore))),
      h('td', { class: 'parita-scontro' },
        inSpareggio ? [h('small', { class: 'motivo' }, p.spareggio ? `spareggio ${p.spareggio.valore}: alla pari, ritira ` : 'Parità con un avversario: spareggio '), tiroDalVivo(p, 'spareggio')]
          : p.spareggio ? h('small', { class: 'nota' }, `spareggio ${p.spareggio.valore}`) : null,
        gruppoAlleati ? h('span', { class: 'sposta-alleato', title: 'Parità fra alleati: scelgono loro l’ordine (§5.1)' },
          h('button', { type: 'button', class: 'btn btn-piccolo', 'aria-label': `${p.nome} prima`, onclick: () => modifica((x) => spostaAlleato(x, p.id, -1)) }, '↑'),
          h('button', { type: 'button', class: 'btn btn-piccolo', 'aria-label': `${p.nome} dopo`, onclick: () => modifica((x) => spostaAlleato(x, p.id, 1)) }, '↓')) : null),
      h('td', { class: 'azioni-scontro' },
        // pezzo 5: un partecipante a mano con un attacco scritto può attaccare (i nemici dalla loro carta)
        attacca && p.tipo === 'manuale' && p.attacco ? h('button', { type: 'button', class: 'btn btn-piccolo btn-attacca', title: `${p.attacco.nome}: VA ${p.attacco.va}, ${p.attacco.danno} ${p.attacco.natura}`, onclick: () => attacca(p) }, 'Attacca') : null,
        p.tipo === 'manuale' || p.tipo === 'nemico' ? h('button', { type: 'button', class: 'btn btn-piccolo', onclick: () => modifica((x) => togliPartecipante(x, p.id)) }, 'Togli') : null));
  };

  // durate degli Stati di PG e nemici (dati: «1+1d3 Round»), registrate nello scontro e scalate a fine Round
  const idStati = (p) => (p.tipo === 'pg' ? (vistaDi(p)?.stati ?? []).map((x) => x.id) : p.tipo === 'nemico' ? p.stati : []);
  const statiPg = s.partecipanti.flatMap((p) => idStati(p).map((id) => ({ p, stato: ctx.dati.regole.stati.elenco.find((y) => y.id === id) })))
    .filter((x) => x.stato);
  const durata = ({ p, stato }) => {
    const spec = durataStato(stato);
    const reg = s.durate.find((d) => d.partecipante === p.id && d.stato === stato.id);
    if (!spec) return h('li', {}, `${p.nome}: ${stato.nome} — ${stato.durata} (promemoria).`);
    if (reg) return h('li', {}, `${p.nome}: ${stato.nome} — `, h('strong', {}, `${reg.rimasti} Round`), ' rimasti');
    const input = h('input', { type: 'number', min: spec.minimo, max: spec.massimo, step: 1, class: 'input-d10', 'aria-label': `Durata di ${stato.nome} di ${p.nome}` });
    return h('li', {}, `${p.nome}: ${stato.nome} — ${stato.durata}: `, input,
      h('button', { type: 'button', class: 'btn btn-piccolo', onclick: () => modifica((x) => registraDurata(x, p.id, stato, dalVivo(Number(input.value), spec), undefined, ctx.dati)) }, 'Inserisci'),
      h('button', { type: 'button', class: 'btn btn-piccolo', onclick: () => modifica((x) => registraDurata(x, p.id, stato, tira(spec).tiro, undefined, ctx.dati)) }, `Tira ${spec.formula}`));
  };

  const b = (st.bozza ??= { nome: '', base: '', lato: 'avversario', des: '', int: '', aNome: '', aTipo: 'ravvicinato', aVa: '', aDanno: '', aNatura: 'Naturale' });
  // M4 (11/10): un solo pulsante «Aggiungi nemico», lo stesso della bozza e della mappa: elenco con ricerca, dentro i
  // nemici prestabiliti di nemici/ e le creature del Bestiario proposto (src/ui/aggiungi-nemico.js)
  const aggiungiNemiciRiga = h('div', { class: 'aggiungi-nemici' },
    h('h3', {}, 'Nemici'),
    h('div', { class: 'riga-aggiungi' },
      h('button', {
        type: 'button', class: 'btn primario', title: 'Elenco con ricerca: i nemici già pronti del bestiario (nemici/) e le creature del Bestiario proposto; «Quanti» e «Lato»; la finestra resta aperta per il prossimo',
        onclick: () => apriAggiungiNemico(ctx, {
          voci: st.bestiario ?? [], livello: livelloPg(st), dove: `nello scontro «${s.nome}»`,
          destinazione: { aggiungi: (n, { quanti, lato }) => modifica((x) => aggiungiNemici(x, n, quanti, { lato })) },
          ricarica: () => ridisegna?.(),
        }),
      }, '+ Aggiungi nemico'),
      h('span', { class: 'nota' }, ' dal bestiario della campagna o dal Bestiario proposto; «Crea nemico…» è lì dentro.')));
  const campo = (k, attr) => h('input', { ...attr, value: b[k], dataset: { chiave: `manuale-${k}` }, oninput: (e) => { b[k] = e.target.value; } });
  const intero = (v) => (v === '' ? null : Number(v));

  const testa = [
    h('header', { class: 'scontro-testa' },
      h('h2', {}, `${s.nome} · Round ${s.round}`),
      h('div', { class: 'riga-azioni' },
        // «Indietro» (07/10): annulla l'ultimo «Avanti» (anche Maiusc+clic su «Avanti»)
        indietroUi ? h('button', { type: 'button', class: 'btn', spento: !s.indietro?.length && 'Nessun «Avanti» da annullare.', title: s.indietro?.length ? `Annulla l’ultimo «Avanti» (o «Reimposta Iniziativa»): torna il turno di prima, con Round, durate e Stati (${s.indietro.length} passi possibili; anche Maiusc+clic su «Avanti»)` : null, onclick: () => indietroUi() }, '◀ Indietro') : null,
        // ritocchi del 07/10: ritira l'Iniziativa di tutti (con conferma) o di uno solo
        reimposta ? h('button', { type: 'button', class: 'btn', spento: !ordinati.length && 'Nessuno ha ancora l’Iniziativa: non c’è niente da reimpostare.', title: 'Ritira l’Iniziativa di tutti (Iniziativa + 1d10, parità come §5.1) o di uno solo; chi è di turno resta di turno; «Indietro» la annulla', onclick: () => reimposta() }, 'Reimposta Iniziativa') : null,
        // lotto 246: senza Iniziative tirate «Avanti» fa avanzare il Round (il Direttore non resta senza comandi)
        h('button', { type: 'button', class: 'btn primario', title: ordinati.length ? 'Il turno passa al prossimo (Maiusc+clic: «Indietro»)' : 'Nessuna Iniziativa tirata: «Avanti» fa avanzare il Round', onclick: (e) => (e.shiftKey && indietroUi ? indietroUi() : modifica((x) => avanti(x, undefined, { indietroMax: ctx.dati.mappa.iniziativa.indietro_max }))) }, 'Avanti'),
        // pezzo 4: annulla l'ultimo colpo applicato (PV, Ferite e Stati di prima)
        annullaColpo && s.colpi?.length ? h('button', { type: 'button', class: 'btn', title: `Ultimo: ${s.colpi.at(-1).testo}`, onclick: async () => { if (await chiedi({ titolo: `Annullare l’ultimo colpo a ${s.colpi.at(-1).nome}?`, testo: s.colpi.at(-1).testo, si: 'Annulla il colpo', no: 'Lascia' })) annullaColpo(); } }, 'Annulla ultimo colpo') : null,
        h('button', { type: 'button', class: 'btn pericolo', onclick: async () => { if (await chiedi({ titolo: 'Chiudere lo scontro?', testo: 'Il file passa in scontri/archivio/.', si: 'Fine scontro', pericolo: true })) modifica((x) => chiudi(x)); } }, 'Fine scontro'))),
    st.avvisoScontro ? h('p', { class: 'riquadro attenzione', role: 'status' }, st.avvisoScontro) : null,
    diT ? h('p', { class: 'di-turno-testo' }, 'Di turno: ', h('strong', {}, diT.nome)) : null,
    ordinati.length ? h('div', { class: 'tabella-scorre' }, h('table', { class: 'tabella compatta ordine-iniziativa' },
      h('thead', {}, h('tr', {}, h('th', {}, ''), h('th', {}, 'Partecipante'), h('th', {}, `Iniziativa + ${dado.formula}`), h('th', {}, 'Totale'), h('th', {}, 'Parità'), h('th', {}, ''))),
      h('tbody', {}, ordinati.map(riga)))) : null,
    daTirare.length ? h('div', { class: 'da-tirare' },
      h('h3', {}, `Da tirare (${dado.formula})`),
      h('p', { class: 'nota' }, 'Senza Iniziativa non entrano nell’ordine finché non hanno un valore.'),
      // difetto del test del 07/10: la finestra «Iniziativa» (dal vivo, totale a mano o app)
      chiediUi ? h('button', { type: 'button', class: 'btn btn-piccolo primario', onclick: () => chiediUi() }, 'Iniziativa…') : null,
      dado.mancante ? h('p', { class: 'nota' }, dado.motivo) : h('button', { type: 'button', class: 'btn btn-piccolo', onclick: () => modifica((x) => daTirare.reduce((acc, p) => registraTiro(acc, p.id, 'd10', tira(dado).tiro, ctx.dati), x)) }, 'Tira per tutti con l’app'),
      h('ul', {}, daTirare.map((p) => h('li', {}, h('strong', {}, p.nome), p.provvisorio ? h('span', { class: 'etichetta' }, 'provvisorio') : null, ' · Iniziativa ', baseConProvenienza(p), ' + ', tiroDalVivo(p, 'd10'))))) : null,
  ];
  // lotto 265: i giocatori spuntati in «Chi è al tavolo» dopo l'inizio entrano con i valori della loro scheda (nessun blocco: a metà Round
  // entrano lo stesso e il Direttore lo legge nel diario)
  const pgTavolo = st.pgAlTavolo.map(pgDaVista);
  const mancano = pgFuoriDalloScontro(s, pgTavolo);
  const aggiungiPgRiga = h('div', { class: 'riga-azioni riga-pg-in-ritardo' },
    h('button', {
      type: 'button', class: 'btn',
      spento: !mancano.length && (pgTavolo.length ? 'Tutti i giocatori spuntati in «Chi è al tavolo» sono già nello scontro.' : 'Nessun giocatore spuntato in «Chi è al tavolo»: spuntalo prima.'),
      title: mancano.length ? `Fa entrare nello scontro: ${mancano.map((p) => p.nome).join(', ')}. Hanno l'Iniziativa della scheda e restano «da tirare»; l'ordine e il turno degli altri non cambiano` : undefined,
      onclick: async () => {
        const a = pgFuoriDalloScontro(s, pgTavolo);
        if (!a.length) return;
        const strano = momentoStrano(s);
        const di = diTurno(s);
        const ok = await modifica((x) => aggiungiPgAlTavolo(x, a).scontro);
        if (ok && strano) {
          mandaAvviso({ chi: a.map((p) => p.nome).join(', '), cosa: `entrato${a.length > 1 ? 'i' : ''} nello scontro a metà (Round ${s.round}${di ? `, di turno ${di.nome}` : ''})`, numeri: 'ordine e turno degli altri invariati', motivo: 'aggiunti dal Direttore con «Aggiungi i giocatori spuntati allo scontro»', dove: 'registro dello scontro', gravita: 'media' });
        }
      },
    }, 'Aggiungi i giocatori spuntati allo scontro'));
  const gestione = [
    aggiungiNemiciRiga,
    aggiungiPgRiga,
    // aperto o chiuso resta com'era dopo il ridisegno periodico
    h('details', { class: 'aggiungi-partecipante', open: !!st.manualeAperto, ontoggle: (e) => { st.manualeAperto = e.target.open; } }, h('summary', {}, 'Aggiungi partecipante a mano (provvisorio, senza scheda)'),
      h('div', { class: 'riga-aggiungi' },
        h('label', {}, 'Nome ', campo('nome', { type: 'text', maxlength: 60 })),
        h('label', {}, 'Iniziativa ', campo('base', { type: 'number', step: 1, class: 'input-d10' })),
        h('label', {}, 'Lato ', h('select', { dataset: { chiave: 'manuale-lato' }, onchange: (e) => { b.lato = e.target.value; } },
          h('option', { value: 'avversario', selected: b.lato === 'avversario' }, 'avversario'), h('option', { value: 'alleato', selected: b.lato === 'alleato' }, 'alleato'))),
        h('label', { title: 'Per la parità (§5.1): facoltativo' }, 'DES ', campo('des', { type: 'number', step: 1, class: 'input-d10' })),
        h('label', { title: 'Per la parità (§5.1): facoltativo' }, 'INT ', campo('int', { type: 'number', step: 1, class: 'input-d10' }))),
      // pezzo 5: attacco facoltativo (senza, il pulsante «Attacca» non c'è)
      h('div', { class: 'riga-aggiungi' },
        h('label', { title: 'Facoltativo: con un attacco il partecipante può usare «Attacca»' }, 'Attacco ', campo('aNome', { type: 'text', maxlength: 60, placeholder: 'es. Pistola' })),
        h('label', {}, 'Tipo ', h('select', { dataset: { chiave: 'manuale-tipo' }, onchange: (e) => { b.aTipo = e.target.value; } },
          h('option', { value: 'ravvicinato', selected: b.aTipo === 'ravvicinato' }, 'ravvicinato'), h('option', { value: 'distanza', selected: b.aTipo === 'distanza' }, 'a distanza'))),
        h('label', {}, 'VA ', campo('aVa', { type: 'number', step: 1, class: 'input-d10' })),
        h('label', {}, 'Danno ', campo('aDanno', { type: 'text', maxlength: 20, class: 'input-formula', placeholder: '1d8+2' })),
        h('label', {}, 'Natura ', h('select', { dataset: { chiave: 'manuale-natura' }, onchange: (e) => { b.aNatura = e.target.value; } },
          ['Naturale', 'Magico', 'Etereo'].map((n) => h('option', { value: n, selected: b.aNatura === n }, n)))),
        h('button', { type: 'button', class: 'btn', onclick: () => {
          const attacco = (b.aNome ?? '').trim() ? { nome: b.aNome, tipo: b.aTipo, va: intero(b.aVa), danno: b.aDanno, natura: b.aNatura } : null;
          if (attacco && !attaccoManuale(attacco)) { avvisoErrore('Attacco incompleto: servono nome, VA intero e danno come «1d8+2» (oppure lascia vuoto il nome dell’attacco).'); return; }
          const dati = { nome: b.nome, base: intero(b.base), lato: b.lato, des: intero(b.des), int: intero(b.int), attacco };
          modifica((x) => aggiungiPartecipante(x, dati)).then((ok) => { if (ok) { st.bozza = null; ridisegna(); } });
        } }, 'Aggiungi'))),
    statiPg.length ? h('div', { class: 'durate-stati' }, h('h3', {}, 'Durate degli Stati'), h('ul', {}, statiPg.map(durata))) : null,
    h('details', { class: 'registro-scontro', open: st.registroAperto, ontoggle: (e) => { st.registroAperto = e.target.open; } },
      h('summary', {}, `Registro (${s.registro.length})`),
      h('ol', { reversed: true }, [...s.registro].reverse().map((r) => h('li', {}, h('small', { class: 'nota' }, `${new Date(r.ora).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', second: '2-digit' })} · Round ${r.round} · `), r.testo)))),
  ];
  if (parte === 'iniziativa') return h('section', { class: 'riquadro scontro-pannello' }, testa);
  if (parte === 'gestione') return h('section', { class: 'riquadro scontro-pannello scontro-gestione' }, h('h3', {}, `${s.nome} · gestione`), gestione);
  return h('section', { class: 'riquadro scontro-pannello' }, testa, gestione);
}

/**
 * Finestrella «Reimposta Iniziativa» (ritocchi del 07/10): «Ritira per tutti» oppure un nome dell'ordine, e per quel
 * nome «Ritira con l'app», il dado dal vivo o il valore totale scritto a mano.
 * @param soloId apre direttamente sul partecipante (clic sul nome nella tabella)
 * @returns Promise di { tutti: true } | { id, tiro } | null
 */
export function scegliReimposta(s, dado, soloId = null) {
  const { ordinati } = ordineIniziativa(s);
  return apri('reimposta-iniziativa', 'Reimposta Iniziativa', (fine) => {
    const corpo = h('div', {});
    const elenco = () => svuotaIn(corpo,
      h('p', { class: 'nota' }, `Per tutti: ogni partecipante ritira ${dado.formula} con l’app (Iniziativa della scheda + ${dado.formula}, parità come §5.1). Chi è di turno resta di turno; «Indietro» la annulla.`),
      h('div', { class: 'riga-azioni' }, h('button', { type: 'button', class: 'btn primario', onclick: () => fine({ tutti: true }) }, 'Ritira per tutti…')),
      h('p', { class: 'nota' }, 'Per uno solo:'),
      h('ul', { class: 'reimposta-elenco' }, ordinati.map((p) => h('li', {}, h('button', { type: 'button', class: 'btn btn-piccolo', onclick: () => uno(p) }, `${p.nome} · ${numero(p.base + p.d10.valore)}`)))),
      h('div', { class: 'riga-azioni finestrella-azioni' }, h('button', { type: 'button', class: 'btn', onclick: () => fine(null) }, 'Annulla')));
    const uno = (p) => {
      const vivo = h('input', { type: 'number', min: dado.minimo, max: dado.massimo, step: 1, inputmode: 'numeric', class: 'input-d10', 'aria-label': `${dado.formula} dal vivo di ${p.nome}` });
      const mano = h('input', { type: 'number', step: 1, inputmode: 'numeric', class: 'input-d10', value: p.base + p.d10.valore, 'aria-label': `Iniziativa totale di ${p.nome}, a mano` });
      const errore = h('p', { class: 'motivo', role: 'alert' });
      const conferma = (tiro) => { if (tiro) fine({ id: p.id, tiro }); };
      svuotaIn(corpo,
        h('p', {}, h('strong', {}, p.nome), ` · ora ${numero(p.base + p.d10.valore)} (${numero(p.base)} + ${p.d10.valore}${p.d10.origine === 'mano' ? ', a mano' : ''})`),
        dado.mancante ? h('p', { class: 'nota' }, dado.motivo) : h('div', { class: 'riga-azioni' }, h('button', { type: 'button', class: 'btn primario', onclick: () => conferma({ ...tira(dado).tiro, origine: 'app' }) }, `Ritira ${dado.formula} con l’app`)),
        h('label', { class: 'finestrella-campo' }, h('span', {}, `${dado.formula} dal vivo`), h('span', { class: 'riga-azioni' }, vivo, h('button', { type: 'button', class: 'btn', onclick: () => {
          const r = tiroManuale(Number(vivo.value), dado);
          if (r.errore) { errore.textContent = r.errore; return; }
          conferma(r.tiro);
        } }, 'Inserisci'))),
        h('label', { class: 'finestrella-campo' }, h('span', {}, 'Valore totale a mano (ritocco del master)'), h('span', { class: 'riga-azioni' }, mano, h('button', { type: 'button', class: 'btn', onclick: () => {
          const v = Number(mano.value);
          if (!Number.isInteger(v)) { errore.textContent = 'Scrivi un numero intero.'; return; }
          conferma({ totale: v });
        } }, 'Imposta'))),
        errore,
        h('div', { class: 'riga-azioni finestrella-azioni' },
          soloId ? null : h('button', { type: 'button', class: 'btn', onclick: elenco }, '← Elenco'),
          h('button', { type: 'button', class: 'btn', onclick: () => fine(null) }, 'Annulla')));
    };
    const scelto = soloId ? ordinati.find((p) => p.id === soloId) : null;
    if (scelto) uno(scelto); else elenco();
    return corpo;
  });
}
const svuotaIn = (el, ...figli) => { el.replaceChildren(...figli.flat().filter(Boolean)); };

/**
 * Finestra «Iniziativa» all'avvio dello scontro o all'ingresso di un partecipante (difetto del test di Marcello del
 * 07/10: l'Iniziativa non si tira più da sola). Per ognuno dei partecipanti `ids` (tutti quelli senza Iniziativa, se
 * null): il d10 tirato dal vivo (controllato sull'intervallo, il totale lo calcola l'app), il totale scritto a mano, o
 * «Tira con l'app»; in cima «Tira con l'app per tutti i nemici» e «Tira con l'app per tutti». Chi resta vuoto resta
 * «da tirare», fuori dall'ordine.
 * @returns Promise di [{ id, tiro } | { id, totale }] (anche vuoto) oppure null se chiusa con «Più tardi»
 */
export function chiediIniziativa(s, dado, ids = null) {
  const lista = s.partecipanti.filter((p) => (ids ? ids.includes(p.id) : !p.d10));
  if (!lista.length) return Promise.resolve([]);
  return apri('chiedi-iniziativa', 'Iniziativa', (fine) => {
    // per ognuno: { d10: { valore, origine } | null, totale: intero | null, errore }
    const st = new Map(lista.map((p) => [p.id, { d10: null, totale: null, errore: null }]));
    const righe = h('div', { class: 'iniziativa-righe' });
    const errore = h('p', { class: 'motivo', role: 'alert' });
    const appA = (filtro) => { if (dado.mancante) return; for (const p of lista.filter(filtro)) { const x = st.get(p.id); Object.assign(x, { d10: tira(dado).tiro, totale: null, errore: null }); x.aggiorna(); } };
    const riga = (p) => {
      const x = st.get(p.id);
      const esito = h('span', { class: 'iniziativa-totale' });
      const motivo = h('small', { class: 'motivo' });
      const el = h('div', { class: 'iniziativa-riga' });
      // aggiorna solo questa riga (ricostruirla farebbe perdere il focus passando al campo dopo con Tab)
      const aggiorna = () => {
        const totale = x.totale ?? (x.d10 ? p.base + x.d10.valore : null);
        vivo.value = x.d10 ? x.d10.valore : (x.errore && document.activeElement === vivo ? vivo.value : '');
        if (x.totale !== null) mano.value = x.totale; else if (document.activeElement !== mano) mano.value = '';
        esito.textContent = totale === null ? '—' : `= ${numero(totale)}${x.totale !== null ? ' (a mano)' : x.d10.origine === 'app' ? ' (app)' : ' (dal vivo)'}`;
        motivo.textContent = x.errore ? ` ${x.errore}` : '';
        el.classList.toggle('vuota', totale === null);
      };
      const vivo = h('input', { type: 'number', min: dado.minimo, max: dado.massimo, step: 1, inputmode: 'numeric', class: 'input-d10', 'aria-label': `${dado.formula} di ${p.nome}, dal vivo`,
        onchange: (e) => {
          if (e.target.value === '') { x.d10 = null; x.errore = null; aggiorna(); return; }
          const r = tiroManuale(Number(e.target.value), dado);
          x.errore = r.errore ?? null;
          x.d10 = r.errore ? null : r.tiro;
          if (!r.errore) x.totale = null;
          aggiorna();
        } });
      const mano = h('input', { type: 'number', step: 1, inputmode: 'numeric', class: 'input-d10', 'aria-label': `Iniziativa totale di ${p.nome}, a mano`,
        onchange: (e) => {
          const v = e.target.value === '' ? null : Number(e.target.value);
          x.errore = v !== null && !Number.isInteger(v) ? 'il totale dev’essere un numero intero' : null;
          x.totale = x.errore ? null : v;
          if (x.totale !== null) x.d10 = null;
          aggiorna();
        } });
      x.aggiorna = aggiorna;
      el.append(
        h('span', { class: 'iniziativa-nome' }, h('strong', {}, p.nome), h('small', { class: 'nota' }, ` ${p.tipo === 'pg' ? 'PG' : p.lato} · Iniziativa ${numero(p.base)}`)),
        h('label', {}, `${dado.formula} `, vivo),
        dado.mancante ? null : h('button', { type: 'button', class: 'btn btn-piccolo', onclick: () => { Object.assign(x, { d10: tira(dado).tiro, totale: null, errore: null }); aggiorna(); } }, 'Tira con l’app'),
        h('label', {}, ' o totale ', mano),
        esito, motivo);
      aggiorna();
      return el;
    };
    const disegna = () => { righe.replaceChildren(...lista.map(riga)); errore.textContent = ''; };
    const conferma = () => {
      if ([...st.values()].some((x) => x.errore)) { errore.textContent = 'Correggi i valori segnati.'; return; }
      fine(lista.flatMap((p) => { const x = st.get(p.id); return x.totale !== null ? [{ id: p.id, totale: x.totale }] : x.d10 ? [{ id: p.id, tiro: x.d10 }] : []; }));
    };
    disegna();
    return [
      dado.mancante ? h('p', { class: 'nota', role: 'status' }, dado.motivo) : null,
      h('p', { class: 'nota' }, `Iniziativa della scheda + ${dado.formula} (Giocatore §2.14). Scrivi il dado tirato dal vivo, oppure il totale a mano, oppure tira con l’app. Chi resta vuoto non entra nell’ordine finché non ha un valore. Parità come §5.1: DES, poi INT, poi scelta fra alleati o spareggio fra avversari.`),
      h('div', { class: 'riga-azioni' },
        dado.mancante || !lista.some((p) => p.tipo !== 'pg') ? null : h('button', { type: 'button', class: 'btn', onclick: () => appA((p) => p.tipo !== 'pg') }, 'Tira con l’app per tutti i nemici'),
        dado.mancante ? null : h('button', { type: 'button', class: 'btn', onclick: () => appA(() => true) }, 'Tira con l’app per tutti')),
      righe,
      errore,
      h('div', { class: 'riga-azioni finestrella-azioni' },
        h('button', { type: 'button', class: 'btn', onclick: () => fine(null) }, 'Più tardi'),
        h('button', { type: 'button', class: 'btn primario', onclick: conferma }, 'Registra')),
    ];
  });
}

/** PG per un nuovo scontro, dalla vista della plancia (Iniziativa effettiva, Caratteristiche per la parità). */
export function pgDaVista(v) {
  const [des, int] = Object.values(v.caratteristichePerParita ?? {});
  return { chiave: v.chiaveCartella, nome: v.nome, iniziativa: v.iniziativa?.valore ?? 0, des: des ?? null, int: int ?? null };
}
