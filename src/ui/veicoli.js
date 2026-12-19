// Tab Veicoli della scheda digitale (lotto 3 dei Veicoli, docs/ricognizione-2026-10-03.md; Manuale dei Veicoli
// 0.2). I veicoli stanno nelle scelte del personaggio (decisione provvisoria in attesa di A.91, data/veicoli.json →
// personaggio); regole e calcoli in src/veicoli.js, qui solo l'interfaccia: aggiungi dal catalogo o scritto a
// mano, profilo, Pilotare del conducente con la provenienza, andature, tre strutture con PI, soglie e stato,
// rinforzi, NEC, «Colpito», «Ripara», PI a mano, «Rimuovi». Più il promemoria del conducente per Combattimento.
import { conAvviso } from './procedi.js';
import { dettagliRicordati } from './apribili.js';
import { partiRiserva } from '../cariche-mistiche.js';
import { cambiaDotazioneExtra } from '../valore-veicolo.js';
import { recuperaScudo, statoScudo } from '../scudo-veicolo.js';
import { quadroTrasporto, datiDaMostrare } from '../trasporto-veicolo.js';
import { h, segno } from './dom.js';
import { totaliDotazione } from '../veicoli-risolvi.js';
import { rigaProvenienzaProfilo, edizioneCorrenteVeicoli, motivoIndietroProfilo } from '../provenienza-veicoli.js';
import { infoValore } from './tooltip.js';
import { rigaScelte } from './pannello-passi.js';
import {
  nuovoVeicolo, vistaVeicoloPersonaggio, pilotareDelPersonaggio, colpisciVeicolo, applicaRiparazione, conPi,
  montaRicambio, profiliCreabili, registraMunizioniVeicolo, struttureVeicolo, profiloDi, registraViaggio, registraSupportoVitale, chiudiGiornata, ricaricaEnergia, ricaricaBombole, testoPosti, installaRicambioEnergia, aggiungiRicambioEnergia, testoCariche, munizioniArmaVeicolo,
  sollecitazioneFallita, eseguiCambioAndatura, movimentoMassimo, profiloVeicolo as profiloDelCatalogo, testoArco, conNomiDelleFasce, nomeAndatura } from '../veicoli.js';
import { migraVeicoli, nuovoRecord, riferimento, vede, eRiferimento, statoMovimento, muoviVeicolo, cambiaConducente, movimentoResiduo, stessaChiave, scegliAndatura, conCopie, mezzoDallaCopia } from '../veicoli-registro.js';
import { elencoVeicoli, scriviVeicolo, aggiornaVeicolo, citazioniDelVeicolo, cancellaVeicolo, copieCancellate, ripristinaCopia } from './veicoli-registro.js';
import { chiedi } from './finestrella.js';
import { veicoliRotti, statoRiferimentoRotto, ricollegaVeicolo, togliRiferimentoRotto } from '../riferimenti-rotti.js';
import {
  vistaNeverlost, registraValori, registraVolo, registraStazionario, impostaApprodo, entraTraiettoria, esciTraiettoria, traversata,
  sparaCannone, attivaScudo, oraScudo, spegniScudo, usaFunzione, variaCircuito, colpoAlloScudo,
} from '../neverlost.js';

/**
 * La riga di un riferimento rotto (lotto 201): dice il vero, con l'identificativo scritto, e **al Direttore** dà il
 * modo di rimetterlo scegliendo fra i veicoli che esistono. L'app non sceglie da sé nemmeno quando il candidato è
 * uno solo: la tendina parte vuota e «Ricollega» resta spento finché il Direttore non ha scelto, perché un
 * collegamento sbagliato è peggio di uno mancante.
 */
function rigaRiferimentoRotto(ctx, rotto, record) {
  const s = statoRiferimentoRotto(rotto, record, ctx.dati, { master: Boolean(ctx.master) });
  const scelta = statoUi(ctx).ricollega ?? (statoUi(ctx).ricollega = {});
  const applica = (esito) => {
    if (esito.errore) { statoUi(ctx).erroreRicollega = esito.errore; ctx.azioni.ridisegna(); return; }
    delete scelta[rotto.rif];
    delete statoUi(ctx).erroreRicollega;
    ctx.azioni.veicoli(esito.veicoli, esito.riga);
  };
  return h('p', { class: 'riquadro attenzione' },
    s.testo,
    ctx.master ? h('span', {}, ' ',
      s.candidati.length ? h('select', {
        'aria-label': `Ricollega ${rotto.nome}`,
        onchange: (e) => { scelta[rotto.rif] = e.target.value; ctx.azioni.ridisegna(); },
      }, h('option', { value: '', selected: !scelta[rotto.rif] }, 'scegli il veicolo…'),
      s.candidati.map((r) => h('option', { value: r.id, selected: scelta[rotto.rif] === r.id }, `${r.mezzo?.nome ?? r.id} (${r.id})`))) : null,
      s.candidati.length ? h('button', {
        type: 'button', class: 'btn', spento: !scelta[rotto.rif] ? 'Scegli prima, dalla tendina, il veicolo a cui ricollegarlo.' : null,
        onclick: () => applica(ricollegaVeicolo(ctx.scelte.veicoli ?? [], rotto.rif, scelta[rotto.rif], record, { master: true })),
      }, 'Ricollega') : null,
      h('button', {
        type: 'button', class: 'btn',
        title: 'Toglie il riferimento rotto da questa scheda, senza ricollegarlo',
        onclick: () => applica(togliRiferimentoRotto(ctx.scelte.veicoli ?? [], rotto.rif, { master: true })),
      }, 'Togli dalla scheda')) : null,
    statoUi(ctx).erroreRicollega ? h('span', { class: 'errore' }, ` ${statoUi(ctx).erroreRicollega}`) : null);
}

/**
 * Lotto 218: «Cancella dal registro…», solo in modalità master (e il server la ammette solo dal PC del Direttore).
 * La conferma nomina il mezzo e il suo identificativo, dice con i nomi chi lo cita, e dice che una copia resta e si rimette.
 */
function pulsanteCancella(ctx, rec) {
  const R = statoRegistro(ctx);
  return h('button', {
    type: 'button', class: 'btn', 'data-cancella-veicolo': rec.id,
    title: 'Toglie il record dal registro; una copia con tutto il suo contenuto resta in veicoli/cancellati/ e si rimette da qui',
    onclick: async () => {
      try {
        const c = await citazioniDelVeicolo(rec.id);
        const si = await chiedi({ titolo: `Cancellare «${c.nome}» (${rec.id})?`, testo: c.frase, si: `Cancella «${c.nome}» (${rec.id})`, no: 'Non cancellare', pericolo: true });
        if (!si) return;
        const esito = await cancellaVeicolo(rec.id, c.revisione);
        R.record = R.record.filter((x) => x.id !== rec.id);
        R.copie = null;
        R.errore = null;
        R.stato = 'da-leggere';
        ctx.azioni.ridisegna();
        statoUi(ctx).avvisoCancellato = `«${esito.nome}» (${esito.cancellato}) cancellato dal registro. La copia è in veicoli/cancellati/: si rimette dall'elenco qui sotto.`;
        ctx.azioni.ridisegna();
      } catch (e) { R.errore = e.message; ctx.azioni.ridisegna(); }
    },
  }, 'Cancella dal registro…');
}

/** L'elenco dei record cancellati, con «Rimetti nel registro» (solo in modalità master). */
function elencoCancellati(ctx) {
  const R = statoRegistro(ctx);
  if (R.copie === undefined || R.copie === null) {
    R.copie = [];
    void copieCancellate().then((c) => { R.copie = c; ctx.azioni.ridisegna(); }).catch(() => { R.copie = []; });
  }
  if (!R.copie.length && !statoUi(ctx).avvisoCancellato) return null;
  return h('section', { class: 'riquadro veicoli-cancellati' },
    h('h3', {}, 'Veicoli cancellati dal registro'),
    statoUi(ctx).avvisoCancellato ? h('p', { class: 'riquadro attenzione', role: 'status' }, statoUi(ctx).avvisoCancellato) : null,
    h('ul', {}, R.copie.map((c) => h('li', {}, c.testo, ' ', h('button', {
      type: 'button', class: 'btn btn-piccolo', 'data-rimetti-veicolo': c.id,
      onclick: async () => {
        try {
          const rec = await ripristinaCopia(c.file);
          statoUi(ctx).avvisoCancellato = `«${rec.mezzo?.nome ?? rec.id}» (${rec.id}) è di nuovo nel registro.`;
          R.copie = null; R.stato = 'da-leggere';
        } catch (e) { R.errore = e.message; }
        ctx.azioni.ridisegna();
      },
    }, 'Rimetti nel registro')))));
}

const num = (x, d) => (Number.isFinite(Number.parseFloat(String(x).replace(',', '.'))) ? Number.parseFloat(String(x).replace(',', '.')) : d);
const numero = (n) => (Number.isInteger(n) ? n.toLocaleString('it-IT') : '—');
const daDefinire = () => h('em', { class: 'da-definire' }, 'da definire');
/** VA anche negativo, col segno meno tipografico. */
const va = (n) => (n < 0 ? `−${-n}` : String(n));
const intero = (v, d = 0) => { const n = Number.parseInt(v, 10); return Number.isFinite(n) ? n : d; };
/** Abilità della tab Abilità (VA effettivi con la provenienza), per Pilotare del conducente. */
const abilitaDellaTab = (ctx) => {
  const tab = (ctx.tab.tab.find((t) => t.id === 'abilita')?.dati?.categorie ?? []).flatMap((c) => c.abilita ?? []);
  return tab.length ? tab : ctx.tab.scheda?.abilita ?? [];
};
/** Stato dei pannelli della tab (aggiungi, colpo, riparazione), in ctx.ui: non si salva. */
const statoUi = (ctx) => (ctx.ui.veicoli ??= { aggiungi: null, colpo: {}, ripara: {} });

/** Salva la lista dei veicoli nelle scelte, con un messaggio facoltativo in testa alla scheda. */
function salva(ctx, veicoli, messaggio = null) {
  ctx.azioni.veicoli(veicoli, messaggio);
}
const sostituisci = (ctx, mezzo) => (ctx.scelte.veicoli ?? []).map((v) => (v.uid === mezzo.uid ? mezzo : v));

export function tabVeicoli(ctx) {
  // A.91 (E&L del 05/10/2026): con il server il veicolo è un record unico del registro (veicoli/), condiviso con il
  // Tavolo del Master; senza server resta nel file del PG come copia locale
  if (ctx.server) return tabVeicoliRegistro(ctx);
  const veicoli = (ctx.scelte.veicoli ?? []).filter((v) => !eRiferimento(v));
  const P = ctx.dati.veicoli.personaggio ?? {};
  const pilotare = pilotareDelPersonaggio(abilitaDellaTab(ctx), ctx.dati, { scheda: ctx.tab.scheda });
  const riferimenti = (ctx.scelte.veicoli ?? []).filter(eRiferimento);
  return [
    h('p', { class: 'riquadro attenzione' }, 'Senza il server di Mutant (Mutant.bat, voce 1) il veicolo è una copia locale in questa scheda: la scheda unica condivisa con le altre schede e con il Tavolo del Master richiede il server (A.91).'),
    // A.113: i veicoli del registro restano consultabili, in sola lettura, nell'ultima copia ricevuta
    riferimenti.length ? h('p', { class: 'nota' }, `Nel registro dei veicoli del Tavolo: ${riferimenti.map((x) => x.nome).join(', ')}. Qui sotto l'ultima copia, in sola lettura (A.113); per cambiarli serve il server.`) : null,
    riferimenti.map((x) => schedaSolaLettura(ctx, x, pilotare)),
    h('div', { class: 'riga-azioni' }, h('button', { type: 'button', class: 'btn primario', onclick: () => { statoUi(ctx).aggiungi = statoUi(ctx).aggiungi ? null : { origine: ctx.dati.veicoli.profili[0]?.id ?? 'mano', nome: '', scheda: {} }; ctx.azioni.ridisegna(); } }, 'Aggiungi veicolo')),
    statoUi(ctx).aggiungi ? pannelloAggiungi(ctx) : null,
    veicoli.length ? veicoli.map((v) => schedaVeicolo(ctx, v, pilotare))
      : h('section', { class: 'riquadro nessun-potere' }, h('h2', {}, 'Nessun veicolo'),
        P.nessun_veicolo ? h('p', { class: 'nota' }, P.nessun_veicolo) : null),
  ];
}

// --- registro unico (A.91) ---------------------------------------------------------------------------

/** Stato del registro nella tab (ctx.ui, non si salva): record letti, avvisi della migrazione. */
const statoRegistro = (ctx) => (statoUi(ctx).registro ??= { stato: 'da-leggere', record: [], avvisi: [], letto: 0 });

/** Legge il registro e migra i veicoli salvati nel file del PG (una volta): nel file resta il riferimento. */
async function leggiRegistro(ctx) {
  const R = statoRegistro(ctx);
  R.stato = 'in-lettura';
  try {
    let lista = await elencoVeicoli();
    const m = migraVeicoli(ctx.scelte.veicoli ?? [], ctx.chi, lista);
    for (const rec of m.nuovi) {
      const r = await scriviVeicolo(rec);
      lista = [...lista.filter((x) => x.id !== rec.id), r.record ?? r.attuale];
    }
    R.record = lista;
    R.avvisi = m.avvisi;
    // A.113: l'ultima copia dei veicoli del registro resta nel file del PG, da consultare senza server
    const conLeCopie = conCopie(m.veicoli ?? ctx.scelte.veicoli ?? [], lista);
    R.stato = 'pronto';
    R.letto = Date.now();
    R.errore = null;
    if (m.nuovi.length) ctx.azioni.veicoli(conLeCopie, `Veicoli nel registro unico del Tavolo: ${m.nuovi.map((x) => x.mezzo.nome).join(', ')} (A.91). Nella scheda resta il riferimento.`);
    else if (conLeCopie !== (ctx.scelte.veicoli ?? [])) ctx.azioni.veicoli(conLeCopie, null);
    else ctx.azioni.ridisegna();
  } catch (e) {
    R.stato = 'errore';
    R.errore = e.message;
    ctx.azioni.ridisegna();
  }
}

function tabVeicoliRegistro(ctx) {
  const R = statoRegistro(ctx);
  if (R.stato === 'da-leggere' || (R.stato === 'pronto' && Date.now() - R.letto > 15000)) { R.stato = 'in-lettura'; void leggiRegistro(ctx); }
  const P = ctx.dati.veicoli.personaggio ?? {};
  const pilotare = pilotareDelPersonaggio(abilitaDellaTab(ctx), ctx.dati, { scheda: ctx.tab.scheda });
  const rif = new Set((ctx.scelte.veicoli ?? []).filter(eRiferimento).map((x) => x.rif));
  const visibili = R.record.filter((x) => rif.has(x.id) || vede(x, ctx.chi));
  const locali = (ctx.scelte.veicoli ?? []).filter((v) => !eRiferimento(v));
  // lotto 201: i riferimenti che non puntano a niente. Prima qui c'era il solo identificativo («Il veicolo
  // veimuu14mqa0 non è nel registro di questo server»): vero, ma non diceva di che mezzo si trattava, che il mezzo
  // non si apre, né come rimetterlo — e il riferimento rotto non compariva fra le schede, quindi non aveva nemmeno
  // il «Togli dalla scheda». Una riga, non un riquadro nuovo (la regola dello spazio di CLAUDE.md).
  const rotti = R.stato === 'pronto' ? veicoliRotti(ctx.scelte.veicoli ?? [], R.record) : [];
  const scrivi = async (prima, dopo, messaggio) => {
    try {
      const { record, conflitti } = await aggiornaVeicolo(prima, dopo);
      R.record = R.record.map((x) => (x.id === record.id ? record : x));
      const avviso = conflitti.length ? `${record.mezzo.nome}: ${conflitti.join(', ')} cambiati anche altrove nel frattempo, resta il valore del registro.` : null;
      // A.113: nel file del PG resta la copia aggiornata, per consultarla senza server
      ctx.azioni.veicoli(conCopie(ctx.scelte.veicoli ?? [], R.record), avviso ?? messaggio ?? null);
    } catch (e) { R.errore = e.message; ctx.azioni.ridisegna(); }
  };
  const scheda = (rec) => {
    const mio = stessaChiave(rec.conducente?.chiave, ctx.chi?.chiave);
    const vista = { ...rec.mezzo, gruppo: rec.proprietario?.tipo === 'gruppo', conducente: mio };
    const togli = ({ gruppo: _g, conducente: _c, ...m }) => m;
    return schedaVeicolo(ctx, vista, pilotare, {
      aggiorna: (nuovo, messaggio = null) => scrivi(rec, { ...rec, mezzo: togli(nuovo) }, messaggio),
      gruppo: (si) => scrivi(rec, { ...rec, proprietario: si ? { tipo: 'gruppo' } : { tipo: 'pg', ...(ctx.chi?.pg ? { pg: ctx.chi.pg } : {}), chiave: ctx.chi?.chiave, nome: ctx.chi?.nome } }, si ? 'Veicolo del gruppo.' : 'Veicolo di questo personaggio.'),
      guida: (si) => scrivi(rec, { ...rec, conducente: si ? { ...(ctx.chi?.pg ? { pg: ctx.chi.pg } : {}), chiave: ctx.chi?.chiave, nome: ctx.chi?.nome } : (mio ? null : rec.conducente) }, si ? 'Alla guida.' : null),
      rimuovi: rif.has(rec.id) ? h('button', { type: 'button', class: 'btn', title: 'Toglie il riferimento da questa scheda; il record resta nel registro (veicoli/)', onclick: () => ctx.azioni.veicoli((ctx.scelte.veicoli ?? []).filter((x) => x.rif !== rec.id), `${rec.mezzo.nome}: riferimento tolto dalla scheda.`) }, 'Togli dalla scheda') : null,
      righe: h('p', { class: 'nota' }, ctx.master ? [pulsanteCancella(ctx, rec), ' '] : null, `Registro unico (veicoli/${rec.id}.json, revisione ${rec.revisione}) · proprietario: ${rec.proprietario?.tipo === 'gruppo' ? 'il gruppo' : rec.proprietario?.nome ?? '—'} · conducente: ${rec.conducente?.nome ?? 'nessuno'}${rec.mitragliere ? ` · mitragliere: ${rec.mitragliere.nome}` : ''}`),
    });
  };
  return [
    h('p', { class: 'nota' }, 'Scheda unica dei veicoli (A.91): le modifiche vanno al registro del Tavolo e le vedono le altre schede e il master. Qui compaiono i veicoli di questo personaggio, quelli del gruppo e quello che guida.'),
    h('div', { class: 'riga-azioni' },
      h('button', { type: 'button', class: 'btn primario', onclick: () => { statoUi(ctx).aggiungi = statoUi(ctx).aggiungi ? null : { origine: ctx.dati.veicoli.profili[0]?.id ?? 'mano', nome: '', scheda: {} }; ctx.azioni.ridisegna(); } }, 'Aggiungi veicolo'),
      h('button', { type: 'button', class: 'btn', onclick: () => { R.stato = 'da-leggere'; ctx.azioni.ridisegna(); } }, 'Ricarica dal registro')),
    R.stato === 'errore' ? h('p', { class: 'riquadro errore' }, `Registro dei veicoli non leggibile: ${R.errore}`) : R.errore ? h('p', { class: 'riquadro attenzione' }, R.errore) : null,
    R.avvisi.map((x) => h('p', { class: 'riquadro attenzione' }, x)),
    rotti.map((rotto) => rigaRiferimentoRotto(ctx, rotto, R.record)),
    ctx.master ? elencoCancellati(ctx) : null,
    statoUi(ctx).aggiungi ? pannelloAggiungi(ctx, async (mezzo) => {
      const r = await scriviVeicolo(nuovoRecord(mezzo, ctx.chi, { gruppo: false, guida: false }));
      if (r.record) { R.record = [...R.record, r.record]; ctx.azioni.veicoli([...(ctx.scelte.veicoli ?? []), riferimento(r.record)], `Aggiunto il veicolo «${mezzo.nome}» al registro.`); }
    }) : null,
    R.stato === 'in-lettura' && !R.record.length ? h('p', { class: 'nota' }, 'Lettura del registro dei veicoli…') : null,
    visibili.map(scheda),
    // un veicolo rimasto nel file (doppione del gruppo): copia locale, con l'avviso
    locali.map((v) => schedaVeicolo(ctx, v, pilotare)),
    !visibili.length && !locali.length && R.stato === 'pronto' ? h('section', { class: 'riquadro nessun-potere' }, h('h2', {}, 'Nessun veicolo'), P.nessun_veicolo ? h('p', { class: 'nota' }, P.nessun_veicolo) : null) : null,
  ];
}

// --- aggiungi --------------------------------------------------------------------------------------

function pannelloAggiungi(ctx, inRegistro = null) {
  const a = statoUi(ctx).aggiungi;
  // A.240: la Neverlost è un esemplare unico: non si crea una seconda nave dal suo profilo
  const esistenti = [...(inRegistro ? statoRegistro(ctx).record.map((r) => r.mezzo) : []), ...(ctx.scelte.veicoli ?? [])];
  const profili = profiliCreabili(ctx.dati, esistenti);
  if (a.origine !== 'mano' && !profili.some((p) => p.id === a.origine)) a.origine = profili[0]?.id ?? 'mano';
  const campo = (etichetta, chiave, { tipo = 'number', min = 0 } = {}) => h('label', { class: 'campo-veicolo' }, `${etichetta} `,
    h('input', { type: tipo, ...(tipo === 'number' ? { min, step: 1, inputmode: 'numeric', class: 'input-d10' } : {}), value: chiave.split('.').reduce((o, k) => o?.[k], a.scheda) ?? '',
      onchange: (e) => {
        const parti = chiave.split('.');
        let o = a.scheda;
        for (const k of parti.slice(0, -1)) o = (o[k] ??= {});
        o[parti.at(-1)] = tipo === 'number' ? intero(e.target.value, 0) : e.target.value;
      } }));
  const conferma = () => {
    const mezzo = a.origine === 'mano' ? nuovoVeicolo({ ...a.scheda, nome: a.nome || a.scheda.nome }, ctx.dati, { nome: a.nome }) : nuovoVeicolo(a.origine, ctx.dati, { nome: a.nome });
    if (!mezzo) return;
    statoUi(ctx).aggiungi = null;
    if (inRegistro) { void inRegistro(mezzo); return; }
    salva(ctx, [...(ctx.scelte.veicoli ?? []), mezzo], `Aggiunto il veicolo «${mezzo.nome}».`);
  };
  return h('section', { class: 'riquadro pannello-veicolo' },
    h('h2', {}, 'Aggiungi veicolo'),
    rigaScelte('Dal catalogo', [...profili.map((p) => ({ valore: p.id, etichetta: p.esemplare_unico ? `${p.nome} (esemplare unico)` : p.nome, riga: `MOV ${p.mov_q} ${p.mov_unita ?? 'Q'} · AR ${p.ar.totale} · ${p.equipaggio.posti} posti` })), { valore: 'mano', etichetta: 'Scritto a mano', riga: 'profilo libero' }],
      a.origine, (v) => { a.origine = v; ctx.azioni.ridisegna(); }),
    h('label', { class: 'campo-veicolo' }, 'Nome (facoltativo) ', h('input', { type: 'text', value: a.nome, placeholder: a.origine === 'mano' ? 'Veicolo' : profili.find((p) => p.id === a.origine)?.nome, onchange: (e) => { a.nome = e.target.value; } })),
    a.origine === 'mano' ? h('div', { class: 'campi-veicolo' },
      campo('MOV (Q)', 'mov_q'), campo('MAN (da −2 a +2)', 'man', { min: -2 }), campo('AR', 'ar.totale'), campo('di cui magica', 'ar.magica'),
      campo('Corazzato', 'corazzato'), campo('PI Corpo', 'pi.corpo', { min: 1 }), campo('PI Propulsione', 'pi.propulsione', { min: 1 }), campo('PI Motore', 'pi.motore', { min: 1 }),
      campo('Posti', 'equipaggio.posti', { min: 1 }), campo('Qualità', 'qualita', { tipo: 'text' })) : null,
    h('p', { class: 'riga-azioni' }, h('button', { type: 'button', class: 'btn primario', onclick: conferma }, 'Aggiungi'),
      h('button', { type: 'button', class: 'btn', onclick: () => { statoUi(ctx).aggiungi = null; ctx.azioni.ridisegna(); } }, 'Annulla')));
}

/**
 * A.113: l'ultima copia di un veicolo del registro, senza server. Si consulta e basta: profilo, Pilotare, PI delle
 * strutture, armi; niente «Colpito», «Ripara», andature o PI da cambiare. Per modificarlo serve il collegamento.
 */
function schedaSolaLettura(ctx, riferimentoVeicolo, pilotare) {
  const mezzo = mezzoDallaCopia(riferimentoVeicolo);
  const P = ctx.dati.veicoli.personaggio?.permessi ?? {};
  if (!mezzo) {
    return h('section', { class: 'sezione-tab scheda-veicolo sola-lettura' }, h('h2', {}, riferimentoVeicolo.nome ?? 'Veicolo'),
      h('p', { class: 'riquadro attenzione' }, 'Di questo veicolo non c’è ancora una copia locale: si vede con il server acceso (A.113).'));
  }
  const v = vistaVeicoloPersonaggio(mezzo, ctx.dati, { pilotare });
  if (!v) return h('section', { class: 'sezione-tab scheda-veicolo sola-lettura' }, h('h2', {}, mezzo.nome ?? 'Veicolo'), h('p', { class: 'riquadro attenzione' }, 'Profilo non più nel catalogo dei veicoli.'));
  const c = mezzo._copia ?? {};
  const quando = c.aggiornato ? new Date(c.aggiornato).toLocaleString('it-IT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : null;
  return h('section', { class: 'sezione-tab scheda-veicolo sola-lettura' },
    h('header', { class: 'testa-veicolo' }, h('h2', {}, v.nome),
      // lotto 185 (A.226): anche nella vista in sola lettura il modello si legge accanto al nome dell'esemplare
      h('span', { class: 'sigla', title: v.nomi?.nota ?? null }, v.manuale ? 'scritto a mano' : `${v.nomi?.modello ? `Modello: ${v.nomi.modello}` : v.profilo.nome} · ${v.profilo.paragrafo}`),
      h('span', { class: 'etichetta etichetta-sola-lettura' }, 'sola lettura')),
    h('p', { class: 'riquadro attenzione' }, P.avviso_sola_lettura ?? 'Veicolo condiviso in sola lettura (A.113).'),
    h('p', { class: 'nota' }, `Ultima copia${quando ? ` del ${quando}` : ''} (revisione ${c.revisione ?? 0}) · proprietario: ${c.proprietario?.tipo === 'gruppo' ? 'il gruppo' : c.proprietario?.nome ?? '—'} · conducente: ${c.conducente?.nome ?? 'nessuno'}`),
    h('div', { class: 'veicolo-colonne' },
      h('div', {}, profiloVeicolo(v, ctx.dati), pilotareVeicolo(v, ctx.dati)),
      h('div', {}, h('div', { class: 'strutture-veicolo' }, v.strutture.map((x) => h('p', { class: `struttura-veicolo stato-${x.stato}` },
        h('strong', {}, x.nome), ` ${x.pi}/${x.massimi} PI · `, h('span', { class: `etichetta stato-struttura stato-${x.stato}` }, x.statoNome ?? '—')))))),
    armiEProprieta(v));
}

/**
 * A.145: tabella delle azioni sui veicoli, da consultare. Nessun conteggio automatico: i costi li applica il tavolo.
 * Si apre chiusa; con una categoria mostra le righe generali e quelle della categoria.
 */
export function tabellaAzioniVeicoli(dati, { categoria = null, aperta = false } = {}) {
  const T = dati.veicoli?.azioni?.tabella;
  if (!T) return null;
  const righe = T.righe.filter((r) => !categoria || r.categoria === 'Generale' || r.categoria === categoria);
  const perCategoria = T.categorie.filter((c) => righe.some((r) => r.categoria === c));
  return h('details', { class: 'tabella-azioni-veicoli', open: aperta },
    h('summary', {}, `${T.titolo} (A.145)`),
    h('p', { class: 'nota' }, T.nota),
    h('ul', { class: 'nota premesse-azioni' }, T.premesse.map((x) => h('li', {}, x))),
    perCategoria.map((cat) => h('div', { class: 'gruppo-azioni' },
      h('h4', {}, cat),
      h('table', { class: 'tabella-azioni' },
        h('tbody', {}, righe.filter((r) => r.categoria === cat).map((r) => h('tr', {},
          h('th', { scope: 'row' }, r.operazione), h('td', {}, r.costo))))))));
}

/** A.147: le manovre di rotazione, come promemoria nella scheda del veicolo. Nessun costo in Q, nessun calcolo. */
function manovreRotazione(dati) {
  const M = dati.veicoli?.manovre_rotazione;
  if (!M) return null;
  return dettagliRicordati('manovre-rotazione', { class: 'manovre-rotazione' },
    h('summary', {}, 'Curve, sterzate e inversioni (A.147)'),
    h('table', { class: 'tabella-azioni' }, h('tbody', {}, M.manovre.map((x) => h('tr', {},
      h('th', { scope: 'row' }, x.nome),
      h('td', {}, x.costo, x.prova ? h('strong', {}, ` · ${x.prova}`) : null, h('small', { class: 'nota' }, ` ${x.nota}`)))))),
    h('ul', { class: 'nota' }, (M.frasi_risposta ?? []).map((x) => h('li', {}, x))));
}

// --- scheda di un veicolo ---------------------------------------------------------------------------

function schedaVeicolo(ctx, mezzo, pilotare, registro = null) {
  const d = ctx.dati;
  const v = vistaVeicoloPersonaggio(mezzo, d, { pilotare });
  if (!v) {
    return h('section', { class: 'sezione-tab scheda-veicolo' }, h('h2', {}, mezzo.nome ?? 'Veicolo'),
      h('p', { class: 'riquadro attenzione' }, `Il profilo «${mezzo.profilo}» non è più nel catalogo dei veicoli: il mezzo resta nel file, senza scheda.`),
      pulsanteRimuovi(ctx, mezzo));
  }
  const p = v.profilo;
  // con il registro (A.91) le modifiche vanno al record unico; gruppo e conducente sono del record
  const aggiorna = registro ? registro.aggiorna : (nuovo, messaggio = null) => salva(ctx, sostituisci(ctx, nuovo), messaggio);
  return h('section', { class: `sezione-tab scheda-veicolo${v.vista.fuoriUso ? ' fuori-uso' : ''}`, dataset: { uid: mezzo.uid } },
    h('header', { class: 'testa-veicolo' },
      // lotto 185 (A.226): il nome dell'esemplare in evidenza; svuotando il campo si torna al nome deciso o al
      // modello, invece di scrivere il modello come se fosse il nome dell'esemplare.
      h('h2', {}, h('input', { type: 'text', class: 'nome-veicolo', value: v.nome, 'aria-label': 'Nome dell’esemplare', onchange: (e) => aggiorna({ ...mezzo, nome: e.target.value.trim() }) })),
      h('span', { class: 'sigla', title: v.nomi?.nota ?? null }, v.manuale ? 'scritto a mano' : `${v.nomi?.modello ? `Modello: ${v.nomi.modello}` : p.nome} · ${p.paragrafo}${v.nomi?.decisione ? ` · ${v.nomi.decisione}` : ''}`),
      h('label', { class: 'casella-veicolo' }, h('input', { type: 'checkbox', checked: v.gruppo, onchange: (e) => (registro ? registro.gruppo(e.target.checked) : aggiorna({ ...mezzo, gruppo: e.target.checked })) }), ' Veicolo del gruppo'),
      h('label', { class: 'casella-veicolo' }, h('input', { type: 'checkbox', checked: mezzo.conducente === true, onchange: (e) => (registro ? registro.guida(e.target.checked) : aggiorna({ ...mezzo, conducente: e.target.checked })) }), ' Lo guido io'),
      registro ? registro.rimuovi : pulsanteRimuovi(ctx, mezzo)),
    registro?.righe ?? null,
    // lotto 213: il segno compare solo se un campo del profilo non è del Manuale dei Veicoli corrente, e si spegne da sé
    (() => { const riga = rigaProvenienzaProfilo(p, edizioneCorrenteVeicoli(ctx.dati.veicoli), motivoIndietroProfilo(ctx.dati.veicoli, p)); return riga ? h('p', { class: 'nota edizione-indietro', role: 'note' }, '⚑ ', riga) : null; })(),
    v.vista.fuoriUso ? h('p', { class: 'riquadro errore' }, 'Fuori uso: Corpo principale o Motore a 0 PI. Il mezzo non funziona, non esplode e il movimento residuo prosegue (§5.5).') : null,
    v.gruppo && !registro ? h('p', { class: 'nota' }, 'Veicolo del gruppo: senza il server le modifiche restano in questa scheda (A.91).') : null,
    h('div', { class: 'veicolo-colonne' },
      h('div', {}, profiloVeicolo(v, d, { ctx, mezzo, aggiorna }), pilotareVeicolo(v, d), andatureVeicolo(ctx, mezzo, v, aggiorna), dotazioneVeicolo(v), dotazioneSquadraUi(v, d), valoreEsemplareUi(v, d, { ctx, mezzo, aggiorna }), trasportoUi(v, d)),
      h('div', {}, struttureVeicoloUi(ctx, mezzo, v, aggiorna), rinforziVeicolo(mezzo, v, aggiorna, ctx), necVeicolo(ctx, mezzo, v, aggiorna), munizioniVeicolo(ctx, mezzo, v, aggiorna))),
    v.risorse?.neverlost ? neverlostUi(ctx, mezzo, v, aggiorna) : null,
    armiEProprieta(v),
    h('div', { class: 'riga-azioni azioni-veicolo' },
      h('button', { type: 'button', class: 'btn', onclick: () => { const u = statoUi(ctx); u.colpo[mezzo.uid] = u.colpo[mezzo.uid] ? null : { modo: 'd20', d20: 10, struttura: 'corpo', danni: '', natura: 'Naturale', magistrale: false, piAggiuntivi: 0, ps: 'fallita', esposti: true }; ctx.azioni.ridisegna(); } }, 'Colpito'),
      h('button', { type: 'button', class: 'btn', onclick: () => { const u = statoUi(ctx); u.ripara[mezzo.uid] = u.ripara[mezzo.uid] ? null : { struttura: v.strutture.find((s) => s.pi < s.massimi)?.struttura ?? 'corpo', esito: 'successo', capacita: [], improvvisati: false, kit: false }; ctx.azioni.ridisegna(); } }, 'Ripara')),
    statoUi(ctx).colpo[mezzo.uid] ? pannelloColpo(ctx, mezzo, v, aggiorna) : null,
    statoUi(ctx).ripara[mezzo.uid] ? pannelloRipara(ctx, mezzo, v, aggiorna) : null,
    // A.145 e A.147: promemoria da consultare, senza conteggi automatici
    manovreRotazione(ctx.dati),
    tabellaAzioniVeicoli(ctx.dati, { categoria: v.profilo?.categoria_azioni ?? null }),
    h('label', { class: 'note-veicolo' }, 'Avarie e note ', h('textarea', { rows: 2, value: mezzo.avarie ?? '', onchange: (e) => aggiorna({ ...mezzo, avarie: e.target.value }) })));
}

function pulsanteRimuovi(ctx, mezzo) {
  return h('button', { type: 'button', class: 'btn pericolo', onclick: () => {
    if (!window.confirm(`Rimuovere il veicolo «${mezzo.nome}» da questa scheda?`)) return;
    salva(ctx, (ctx.scelte.veicoli ?? []).filter((x) => x.uid !== mezzo.uid), `Rimosso il veicolo «${mezzo.nome}».`);
  } }, 'Rimuovi');
}

/** A.226: valore stimato dell'esemplare. Lo imposta solo il Direttore (modalità master); senza, «da stimare». */
function valoreStimato(v, { ctx, mezzo, aggiorna }) {
  const x = v.valore.stimato;
  const testo = Number.isInteger(x) ? `${numero(x)} cr` : h('em', { class: 'da-definire' }, 'da stimare (Direttore)');
  if (!ctx?.master || !mezzo || !aggiorna) return testo;
  return h('span', {}, testo, ' ', h('input', {
    type: 'number', min: 0, step: 100, class: 'input-valore-stimato', value: Number.isInteger(x) ? x : '', placeholder: 'cr', 'aria-label': `Valore stimato di ${v.nome} (Direttore)`,
    onchange: (e) => {
      const t = String(e.target.value).trim();
      const n = Number.parseInt(t, 10);
      const { valore_stimato_cr: _via, ...resto } = mezzo;
      aggiorna(t === '' ? resto : Number.isInteger(n) && n >= 0 ? { ...mezzo, valore_stimato_cr: n } : mezzo, t === '' ? `${v.nome}: valore stimato tolto.` : `${v.nome}: valore stimato ${numero(n)} cr.`);
    },
  }));
}

/** La dotazione: quella dell'esemplare, se l'ha ottenuta prima (A.226), altrimenti quella standard del profilo. */
function dotazioneVeicolo(v) {
  if (!v.dotazione?.testo) return null;
  return dettagliRicordati('dotazione-veicolo', { class: 'dotazione-veicolo' },
    h('summary', {}, v.dotazione.esemplare ? 'Dotazione di questo esemplare' : 'Dotazione standard'),
    h('p', { class: 'nota' }, v.dotazione.testo),
    v.dotazione.nota ? h('p', { class: 'nota' }, v.dotazione.nota) : null);
}

/** La dotazione di squadra del mezzo (§18.2, lotto 277): si legge, con i totali calcolati; non sposta oggetti. */
function dotazioneSquadraUi(v, d) {
  const q = d.veicoli?.dotazioni_squadra?.[v.profilo.dotazione_squadra];
  if (!q) return null;
  const n = (x) => (typeof x === 'number' ? x.toLocaleString('it-IT') : '—');
  const tot = totaliDotazione(q);
  return dettagliRicordati('dotazione-squadra', { class: 'dotazione-squadra' },
    h('summary', {}, `Dotazione di squadra (${q.paragrafo}): ${q.voci.length} voci`),
    h('div', { class: 'tabella-scorre' }, h('table', { class: 'tabella compatta' },
      h('thead', {}, h('tr', {}, ['Q.tà', 'Equipaggiamento', 'cr', 'kg'].map((x) => h('th', {}, x)))),
      h('tbody', {}, q.voci.map((x) => h('tr', {}, h('td', {}, n(x.quantita)), h('td', {}, x.nome), h('td', {}, n(x.costo_cr)), h('td', {}, n(x.peso_kg))))),
      h('tfoot', {}, h('tr', {}, h('td', {}), h('th', {}, 'Totale dotazione'), h('td', {}, n(tot.costo_cr)), h('td', {}, n(tot.peso_kg)))))),
    q.note.map((x) => h('p', { class: 'nota' }, x)));
}

/**
 * A.257 (Davide, 06/11/2026): il valore corrente dell'esemplare in tre righe — modello base, dotazione extra,
 * totale — non un numero solo. Non è un numero scritto una volta: le voci che si contano da munizioni, pezzi dei
 * rinforzi e riserve seguono quelle (e si cambiano lì); le altre hanno − e + perché il valore cambia quando
 * vengono consumate, rimosse o trasferite. Restano inventario del gruppo: concorrono finché sono a bordo.
 */
function valoreEsemplareUi(v, d, { ctx = null, mezzo = null, aggiorna = null } = {}) {
  const e = v.valore?.esemplare;
  if (!e) return null;
  const profilo = v.profilo;
  const cr = (n) => (Number.isInteger(n) ? `${numero(n)} cr` : h('em', { class: 'da-definire' }, 'da stimare'));
  const meno = (r, n) => {
    if (!mezzo || !aggiorna) return null;
    const x = cambiaDotazioneExtra(mezzo, profilo, r.id, r.quantita + n);
    if (x.errore) return h('span', { class: 'nota', title: x.errore }, '');
    return h('button', {
      type: 'button', class: 'btn btn-piccolo', spento: r.quantita + n < 0 && `${r.nome} è già a 0.`, 'aria-label': `${n < 0 ? 'Togli' : 'Aggiungi'} ${r.nome}`,
      title: n < 0 ? `Consumata, rimossa o trasferita: esce dal valore (A.257)` : 'Rimessa a bordo o assegnata: rientra nel valore (A.257)',
      onclick: () => aggiorna(x.mezzo, `${v.nome}: ${r.nome} ${r.quantita} → ${x.quantita}; il valore dell’esemplare cambia (A.257).`),
    }, n < 0 ? '−' : '+');
  };
  const righe = e.extra.righe.map((r) => h('li', { class: 'voce-valore' },
    h('span', {}, h('strong', {}, r.nome), h('span', { class: 'sigla' }, ` ×${r.quantita}`),
      h('span', { class: 'nota' }, ` · ${numero(r.crUnitario)} cr l’uno`),
      r.cariche ? h('span', { class: 'nota' }, ` · cariche ${r.cariche.join(', ')} su ${r.capacita}${r.calo ? `, −${numero(r.calo)} cr per ${r.mancanti} cariche mancanti` : ''}`) : null),
    h('span', { class: 'valore-voce' }, ' · ', h('strong', {}, cr(r.cr)), ' ',
      r.da === 'dotazione' ? h('span', { class: 'riga-azioni' }, meno(r, -1), meno(r, +1))
        : h('span', { class: 'nota' }, r.da === 'munizioni' ? 'dalle munizioni' : r.da === 'rinforzo' ? 'dai pezzi del rinforzo' : 'dalle riserve del mezzo')),
    r.nota ? h('p', { class: 'nota' }, r.nota) : null));
  return h('details', { class: 'valore-esemplare', open: true },
    h('summary', {}, 'Valore di questo esemplare'),
    h('dl', { class: 'righe-valore' },
      h('div', { class: 'voce-profilo' }, h('dt', {}, e.base.nome), h('dd', { title: e.base.da ?? '' }, cr(e.base.cr), e.base.da ? h('span', { class: 'nota' }, ` · ${e.base.da}`) : null)),
      h('div', { class: 'voce-profilo' }, h('dt', {}, e.extra.nome), h('dd', {}, cr(e.extra.cr))),
      h('div', { class: 'voce-profilo totale-valore' }, h('dt', {}, e.totale.nome), h('dd', {}, cr(e.totale.cr)))),
    e.base.nota ? h('p', { class: 'nota motivo' }, e.base.nota) : null,
    // lotto 237: la valutazione del Direttore, come la chiede il manuale: una frase, senza percentuali né cifre
    e.valutazione ? h('p', { class: 'nota valutazione-direttore' }, h('strong', {}, 'Valutazione: '), e.valutazione.testo) : null,
    righe.length ? h('ul', { class: 'elenco-valore' }, righe) : null,
    h('p', { class: 'nota' }, d.valore?._nota ?? ''));
}

function profiloVeicolo(v, d, { ctx = null, mezzo = null, aggiorna = null } = {}) {
  const p = v.profilo;
  const voce = (etichetta, valore) => h('div', { class: 'voce-profilo' }, h('dt', {}, etichetta), h('dd', {}, valore));
  return h('dl', { class: 'profilo-veicolo' },
    voce('MOV', `${numero(p.mov_q)} ${p.mov_unita ?? 'Q'}`),
    voce('MAN', `${segno(p.man ?? 0)}${v.fascia ? ` (${v.fascia.nome})` : ''}`),
    voce('Corazzato', String(p.corazzato ?? 0)),
    voce('AR', `${p.ar?.totale ?? 0}${p.ar?.magica ? ` (${p.ar.magica} magica)` : ''}`),
    voce('PS Integrità', p.ps_integrita !== null && p.ps_integrita !== undefined ? `${p.ps_integrita} (${p.qualita ?? '—'})` : daDefinire()),
    voce('Posti', testoPosti(p)),
    p.equipaggio?.composizione ? voce('Equipaggio', p.equipaggio.composizione) : null,
    // A.240: un esemplare unico (la Neverlost) non è un modello di listino: niente prezzo di catalogo
    v.valore?.esemplareUnico ? voce('Prezzo', h('em', { class: 'da-definire', title: v.valore.nota ?? '' }, 'esemplare unico, non a listino: valore da definire (A.240)'))
      : voce('Prezzo di catalogo', v.daDefinire.prezzo ? [Number.isInteger(p.prezzo_cr) ? `${numero(p.prezzo_cr)} cr, parziale · ` : null, daDefinire()] : h('span', { title: v.valore?.nota ?? '' }, `${numero(p.prezzo_cr)} cr`)),
    // A.226: il valore stimato è dell'esemplare e lo decide il Direttore; vuoto finché non c'è, mai dedotto
    v.valore && !v.valore.esemplareUnico ? voce('Valore stimato', valoreStimato(v, { ctx, mezzo, aggiorna })) : null,
    voce('Reperibilità', v.daDefinire.reperibilita ? daDefinire() : p.reperibilita),
    p.carico_kg ? voce('Carico', `${numero(p.carico_kg)} kg`) : null,
    p.man_testo ? h('p', { class: 'nota' }, p.man_testo) : null,
    // lotto 254 (rif. 09): la fascia ha un nome solo anche nei testi che citano il manuale (conNomiDelleFasce)
    p.mov_testo ? h('p', { class: 'nota' }, conNomiDelleFasce(p.mov_testo, d)) : null,
    v.todo ? h('p', { class: 'nota todo-veicolo' }, `Da chiarire con Davide: ${v.todo}`) : null);
}

function pilotareVeicolo(v, d) {
  if (!v.pilotarePersonale) return h('p', { class: 'nota' }, 'Il personaggio non ha l’Abilità Pilotare.');
  if (!v.conducente) {
    return h('p', { class: 'riga-pilotare' }, `Pilotare (personale): VA ${v.pilotarePersonale.va}. Spunta «Lo guido io» per il VA da conducente con MAN, andatura e danni.`);
  }
  const pr = v.pilotare;
  return h('p', { class: 'riga-pilotare' }, h('strong', {}, 'Pilotare da conducente: VA '),
    infoValore(h('strong', {}, va(pr.valore)), {
      titolo: `Pilotare (${v.nome}): ${va(pr.valore)}`,
      sottotitolo: 'VA personale + MAN + andatura + danni (solo la penalità peggiore, §4.4)',
      provenienza: pr.provenienza,
      sezioni: [{ testo: d.veicoli.pilotare.frasi?.[1] ?? '' }],
    }, { classe: 'pillola-va' }),
    h('small', { class: 'nota' }, ` · la guida ordinaria non richiede Prova (§1.2)`));
}

function andatureVeicolo(ctx, mezzo, v, aggiorna) {
  const A = v.andature;
  const attuale = v.vista.andatura;
  const scelta = v.andaturaScelta;
  // A.104: la scelta è l'andatura che si vuole adottare; l'attuale cambia solo quando il cambio è eseguito
  return h('div', { class: 'andature-veicolo' },
    rigaScelte('Andatura scelta (1 AzM cambia una fascia, §2.1)', A.map((a) => ({ valore: a.id, etichetta: a.nome, riga: `${numero(a.q)} ${v.profilo?.mov_unita ?? 'Q'}` })), scelta?.id ?? attuale.id,
      (x) => aggiorna({ ...mezzo, andatura_scelta: x === mezzo.andatura ? null : x })),
    h('p', { class: 'riga-andatura' }, h('strong', {}, `Attuale: ${attuale.nome}`), scelta ? ` · scelta: ${scelta.nome} ` : ' ',
      scelta ? h('button', { type: 'button', class: 'btn btn-piccolo', title: 'Una fascia verso quella scelta (1 AzM); il salto di due fasce richiede l’accelerazione forzata', onclick: () => { const n = eseguiCambioAndatura(mezzo, ctx.dati); aggiorna(n, `${v.nome}: andatura ${A.find((a) => a.id === n.andatura)?.nome}.`); } }, 'Esegui il cambio (1 AzM)') : null,
      scelta ? h('button', { type: 'button', class: 'btn btn-piccolo', title: 'Fuori dal Round: l’andatura scelta diventa subito quella attuale', onclick: () => aggiorna({ ...mezzo, andatura: scelta.id, andatura_scelta: null }) }, 'Fuori dal Round: subito') : null),
    h('p', { class: 'nota' }, 'Per collisioni e attacchi conta l’andatura attuale, anche prima che il mezzo agisca nel Round; un mezzo fermo conta 0 Q (A.104).'),
    h('div', { class: 'tabella-scorre' }, h('table', { class: 'tabella compatta tabella-andature' },
      h('thead', {}, h('tr', {}, ['Andatura', 'Q nel Round', 'Pilotare', 'Attacchi da bordo', 'Attacchi contro il mezzo'].map((c) => h('th', {}, c)))),
      h('tbody', {}, A.map((a) => h('tr', { class: a.attuale ? 'attuale' : null },
        h('th', { scope: 'row' }, a.nome), h('td', {}, numero(a.q)), h('td', {}, a.pilotare ? segno(a.pilotare) : '0'),
        h('td', {}, a.attacco_da_bordo ? segno(a.attacco_da_bordo) : '0'), h('td', {}, a.attacco_contro ? segno(a.attacco_contro) : '0')))))));
}

/** Quadratini dei PI di una struttura: bianchi i PI attuali, pieni quelli persi (come l’Umanità). */
function quadratiniPi(attuali, massimi) {
  return h('div', { class: 'quadratini-pi', role: 'img', 'aria-label': `${attuali} PI su ${massimi}` },
    Array.from({ length: massimi }, (_, i) => h('span', { class: `casella${i < attuali ? '' : ' persa'}` })));
}

function struttureVeicoloUi(ctx, mezzo, v, aggiorna) {
  return h('div', { class: 'strutture-veicolo' }, v.strutture.map((s) => {
    const cambia = (n) => aggiorna(conPi(mezzo, s.struttura, Math.max(0, Math.min(s.massimi, n))));
    const pen = s.fuoriUso ? 'fuori uso' : s.ripristinata ? `ripristinata: Pilotare ${segno(s.penalita)}` : s.penalita ? `Pilotare ${segno(s.penalita)}` : s.parziale ? `Pilotare ${segno(s.parziale)}` : 'nessuna penalità';
    return h('div', { class: `struttura-veicolo stato-${s.stato}` },
      h('h3', {}, s.nome, ' ', h('span', { class: `etichetta stato-struttura stato-${s.stato}` }, s.statoNome ?? '—'), h('small', { class: 'nota' }, ` · ${pen}`)),
      h('p', { class: 'riga-pi' },
        h('button', { type: 'button', class: 'btn tondo', 'aria-label': `Togli un PI a ${s.nome}`, spento: s.pi <= 0 && `${s.nome} è già a 0 PI.`, onclick: () => cambia(s.pi - 1) }, '−'),
        h('input', { type: 'number', class: 'input-d10', min: 0, max: s.massimi, value: s.pi, 'aria-label': `PI attuali di ${s.nome}`, onchange: (e) => cambia(intero(e.target.value, s.pi)) }),
        h('span', {}, ` / ${s.massimi} PI `),
        h('button', { type: 'button', class: 'btn tondo', 'aria-label': `Aggiungi un PI a ${s.nome}`, spento: s.pi >= s.massimi && `${s.nome} è già ai PI massimi (${s.massimi}).`, onclick: () => cambia(s.pi + 1) }, '+')),
      quadratiniPi(s.pi, s.massimi),
      h('p', { class: 'soglie-veicolo nota' }, s.soglie.map((x, i) => [i ? ' · ' : null,
        h('span', { class: x.stato === s.stato ? 'attuale' : null }, `${x.nome} ${x.da === x.a ? x.da : `${x.da}–${x.a}`}`, x.penalita === null ? ' (fuori uso)' : x.penalita ? ` (${segno(x.penalita)})` : '')])));
  }));
}

function rinforziVeicolo(mezzo, v, aggiorna, ctx) {
  if (!v.rinforzi.length) return null;
  return h('div', { class: 'rinforzi-veicolo' }, v.rinforzi.map((r) => {
    const nuovo = montaRicambio(mezzo, r.id);
    return h('div', {},
      h('h3', {}, r.nome, h('small', { class: 'nota' }, ` · ${r.struttura}, PS Integrità ${r.ps ?? '—'}`)),
      h('p', {}, 'Montati: ', r.montati.map((n, i) => h('span', { class: `pezzo-rinforzo${n === 0 ? ' esaurito' : ''}` }, `${i ? ' · ' : ''}${n}/${r.piPerPezzo}`)),
        ` · ricambi: ${r.ricambi.length ? r.ricambi.map((n) => `${n}/${r.piPerPezzo}`).join(', ') : 'nessuno'} `,
        h('button', { type: 'button', class: 'btn btn-piccolo', spento: !nuovo && 'Serve un pezzo esaurito e un ricambio.', title: 'Sostituisce il primo pezzo esaurito con un ricambio (30 minuti e una Prova di Tecnologia, dalla scheda)', onclick: () => aggiorna(nuovo, `${r.nome}: montato un ricambio.`) }, 'Monta un ricambio'), ' ',
        // A.101: Terre del Fuoco, oltre 30 Q effettivi nel Round una PS Integrità 12; fallita: −1 PI
        r.sollecitazioni ? h('button', { type: 'button', class: 'btn btn-piccolo', title: `${r.sollecitazioni.ambiente}: oltre ${r.sollecitazioni.oltre_q} Q effettivi nel Round, una PS Integrità ${r.sollecitazioni.ps_integrita} a fine movimento. Fallita: −1 PI al copriruota attivo, o alla Propulsione; ignora AR e Corazzato.`, onclick: () => { const x = sollecitazioneFallita(mezzo, ctx.dati); aggiorna(x.mezzo, x.avviso); } }, 'Sollecitazione: PS fallita') : null),
      h('p', { class: 'nota' }, r.frasi[1] ?? ''));
  }));
}

function necVeicolo(ctx, mezzo, v, aggiorna) {
  const n = v.nec;
  const r = v.risorse;
  if (!n && !r?.verde && !r?.aria) return null;
  const u = statoUi(ctx);
  const c = (u.consumi ??= {})[mezzo.uid] ??= { km: '', supporto: '' };
  const numeroDa = (x) => Math.max(0, Number.parseFloat(String(x).replace(',', '.')) || 0);
  const dopo = (esito) => aggiorna(esito.mezzo, [...esito.righe, ...(esito.avvisi ?? [])].join('; ') || null);
  const registraKm = () => { const km = numeroDa(c.km); c.km = ''; if (km) dopo(registraViaggio(mezzo, km, ctx.dati)); };
  const registraOre = () => { const ore = numeroDa(c.supporto); c.supporto = ''; if (ore) dopo(registraSupportoVitale(mezzo, ore, ctx.dati)); };
  // cariche attuali: si correggono a mano (intere); il residuo di una conversione (A.193, A.228) resta visibile accanto
  const cariche = (colore, valore, massimo, etichetta) => h('label', { class: 'campo-veicolo' }, `${etichetta} `,
    h('input', { type: 'number', class: 'input-d10', min: 0, max: massimo, step: 1, value: Math.floor(valore), 'aria-label': `Cariche residue, ${etichetta}`,
      onchange: (e) => aggiorna({ ...mezzo, energia: { ...r.energia, [colore]: Math.max(0, Math.min(massimo, intero(e.target.value, Math.floor(valore)))) } }) }),
    // A.252 (06/11/2026): le cariche sono intere, non c'è più un residuo da mostrare accanto alla riserva
    ` / ${massimo} cariche`);
  const daConv = (testo) => h('em', { class: 'da-definire' }, testo);
  const ricambi = (colore, ric, daConvertire) => h('p', { class: 'nota' },
    `Ricambi: ${ric.length ? ric.map((x) => testoCariche(x)).join(', ') : 'nessuno'} `,
    // A.227: il ricambio di prima si converte per frazione; se la frazione non si ricostruisce lo verifica il Direttore
    daConvertire?.length ? daConv(`· ricambio di prima da verificare dal Direttore (A.227): ${daConvertire.map((x) => `${numero(x)} Lx`).join(', ')} `) : null,
    h('button', { type: 'button', class: 'btn btn-piccolo', spento: !ric.length && 'Non c’è nessun ricambio da installare.', title: 'Installa il ricambio al posto dell’accumulatore installato; quello tolto resta fra i ricambi con le sue cariche (niente travaso)',
      onclick: () => { const x = installaRicambioEnergia(mezzo, colore, ctx.dati); if (x) aggiorna(x, `${v.nome}: installato il ricambio ${colore === 'rosso' ? 'Rosso' : 'Verde'}.`); } }, 'Installa il ricambio'), ' ',
    h('button', { type: 'button', class: 'btn btn-piccolo', title: 'Aggiunge un accumulatore di ricambio pieno (le scorte aggiuntive sono facoltative e occupano carico)',
      onclick: () => { const x = aggiungiRicambioEnergia(mezzo, colore, ctx.dati); if (x) aggiorna(x, `${v.nome}: aggiunto un ricambio ${colore === 'rosso' ? 'Rosso' : 'Verde'} pieno.`); } }, 'Aggiungi un ricambio pieno'));
  const ricarica = ricaricaEnergia(mezzo, ctx.dati);
  const bombole = ricaricaBombole(mezzo, ctx.dati);
  return h('div', { class: 'nec-veicolo' },
    h('h3', {}, 'Energia e supporto vitale'),
    r?.rosso ? [
      h('p', {}, h('strong', {}, `${r.rosso.nome}: `), r.rosso.daConvertire ? daConv('riserva da convertire (A.193): in attesa della verifica del Direttore')
        : [cariche('rosso', r.rosso.cariche, r.rosso.massimo, 'Cariche Rosse'), ` · ${r.rosso.kmPerCarica} km a carica · ${numero(r.rosso.autonomiaKm)} km di autonomia (${numero(r.rosso.autonomiaNominaleKm)} nominali)`]),
      ricambi('rosso', r.rosso.ricambi, r.rosso.ricambiDaConvertire),
      h('p', { class: 'nota' }, `Km della giornata: ${r.rosso.kmGiornata}`, r.rosso.daAddebitare ? ` → ${testoCariche(r.rosso.daAddebitare)} Ross${r.rosso.daAddebitare === 1 ? 'a' : 'e'} alla chiusura, arrotondate una volta sola` : ' · nessuna carica da addebitare'),
    ] : n ? h('p', {}, `${n.nec}: `, daDefinire()) : null,
    r?.verde ? [
      h('p', {}, h('strong', {}, `${r.verde.nome}: `), r.verde.daConvertire ? daConv('riserva da convertire (A.193): in attesa della verifica del Direttore')
        : [cariche('verde', r.verde.cariche, r.verde.massimo, 'Cariche Verdi'), ` · ${r.verde.perGiorno} ${r.verde.perGiorno === 1 ? 'carica' : 'cariche'} per giorno di supporto vitale · oggi: ${r.verde.supportoOggi ? 'supporto usato' : 'non usato'}`]),
      ricambi('verde', r.verde.ricambi, r.verde.ricambiDaConvertire),
    ] : null,
    r?.aria ? h('p', {}, h('strong', {}, 'Aria: '),
      h('label', { class: 'campo-veicolo' }, h('input', { type: 'number', class: 'input-d10', min: 0, max: r.aria.massimo, step: 1, value: r.aria.ore, 'aria-label': 'Ore d’aria residue',
        onchange: (e) => aggiorna({ ...mezzo, energia: { ...r.energia, aria: Math.max(0, Math.min(r.aria.massimo, num(e.target.value, r.aria.ore))) } }) })),
      ` / ${r.aria.massimo} ore effettive · ${r.aria.bombole} bombole da ${r.aria.oreBombola} h per ${r.aria.occupanti} occupanti · riserva distinta: la ricarica dell’energia non la ripristina`) : null,
    r?.rosso || r?.verde ? h('div', { class: 'consumi-veicolo' },
      r?.rosso ? h('label', { class: 'campo-veicolo' }, 'Tratta (km) ', h('input', { type: 'text', inputmode: 'decimal', class: 'input-d10', value: c.km, onchange: (e) => { c.km = e.target.value; } })) : null,
      r?.rosso ? h('button', { type: 'button', class: 'btn btn-piccolo', title: 'Somma i chilometri della giornata: le cariche si sottraggono una volta sola, con “Chiudi la giornata”', onclick: registraKm }, 'Aggiungi la tratta') : null,
      r?.aria || r?.verde ? h('label', { class: 'campo-veicolo' }, 'Supporto vitale (ore) ', h('input', { type: 'text', inputmode: 'decimal', class: 'input-d10', value: c.supporto, onchange: (e) => { c.supporto = e.target.value; } })) : null,
      r?.aria || r?.verde ? h('button', { type: 'button', class: 'btn btn-piccolo', title: 'Toglie le ore effettive dall’aria; la carica Verde del giorno è una sola, quante che siano le accensioni', onclick: registraOre }, 'Usa il supporto') : null,
      h('button', { type: 'button', class: 'btn btn-piccolo btn-primario', title: 'Sottrae le cariche Rosse dei chilometri sommati (arrotondando una volta sola) e, se il supporto vitale è stato usato, una carica Verde. Per ora la chiude il Direttore con un tocco (A.219)', onclick: () => dopo(chiudiGiornata(mezzo, ctx.dati)) }, 'Chiudi la giornata'),
      h('button', { type: 'button', class: 'btn btn-piccolo', spento: !ricarica && 'Gli accumulatori sono già carichi.', title: ricarica ? ricarica.righe.join(' · ') : null, onclick: () => ricarica && aggiorna(ricarica.mezzo, ricarica.righe.join('; ')) }, 'Ricarica completa'),
      r?.aria ? h('button', { type: 'button', class: 'btn btn-piccolo', spento: !bombole && 'Le bombole sono già piene.', title: bombole ? bombole.righe.join(' · ') : null, onclick: () => bombole && aggiorna(bombole.mezzo, bombole.righe.join('; ')) }, 'Ricarica le bombole') : null) : null,
    r?.aria?.testo ? h('p', { class: 'nota' }, r.aria.testo) : null);
}

/** A.239: «da verificare dal Direttore», con lo standard di riferimento; in modalità master i campi per confermarle. */
function munizioniDaVerificare(ctx, mezzo, a, i, aggiorna) {
  const std = a.munizioni_iniziali;
  const campi = { caricate: '', riserva: '0' };
  const conferma = () => {
    const c = Number.parseInt(campi.caricate, 10);
    const r = Number.parseInt(campi.riserva || '0', 10);
    const x = registraMunizioniVeicolo(mezzo, i, { caricate: c, riserva: r }, ctx.dati);
    if (x) aggiorna(x, `${a.nome}: munizioni confermate dal Direttore, ${x.munizioni[i].caricate} caricate e riserva ${x.munizioni[i].riserva} (A.239).`);
  };
  return h('p', { class: 'munizioni-da-verificare' }, h('strong', {}, `${a.nome}: `),
    h('em', { class: 'da-definire' }, 'munizioni da verificare dal Direttore'),
    std ? h('small', { class: 'nota' }, ` · dotazione standard ${std.caricate}${std.riserva ? ` + ${std.riserva}` : ''} (A.239)`) : null,
    ctx.master ? h('span', {}, ' ',
      h('label', {}, 'caricate ', h('input', { type: 'number', min: 0, max: a.capacita, class: 'input-d10', 'aria-label': `Munizioni caricate, ${a.nome}`, oninput: (e) => { campi.caricate = e.target.value; } })), ' ',
      h('label', {}, 'riserva ', h('input', { type: 'number', min: 0, class: 'input-d10', value: '0', 'aria-label': `Munizioni di riserva, ${a.nome}`, oninput: (e) => { campi.riserva = e.target.value; } })), ' ',
      h('button', { type: 'button', class: 'btn btn-piccolo', onclick: conferma }, 'Conferma')) : null);
}

function munizioniVeicolo(ctx, mezzo, v, aggiorna) {
  const m = v.risorse?.munizioni;
  if (!m) return null;
  return h('div', { class: 'munizioni-veicolo' }, (v.profilo.armi ?? []).map((a, i) => {
    const x = m[i];
    if (!x) return null;
    // A.239: munizioni che il file non ha: le conferma il Direttore, l'app non ci mette lo standard
    if (x.da_verificare) return munizioniDaVerificare(ctx, mezzo, a, i, aggiorna);
    const spara = (n) => aggiorna(munizioniArmaVeicolo(mezzo, i, { sparati: n }, ctx.dati));
    return h('p', {}, h('strong', {}, `${a.nome}: `), `${x.caricate} / ${a.capacita} caricate · riserva ${x.riserva} `,
      h('label', {}, 'colpi sparati ', h('input', { type: 'number', min: 1, class: 'input-d10', value: '', onchange: (e) => spara(intero(e.target.value, 0)) })), ' ',
      // lotto 246: era spento e muto. Resta spento solo quando non cambierebbe niente, e adesso dice perché
      h('button', { type: 'button', class: 'btn btn-piccolo', spento: x.caricate >= a.capacita ? `${a.nome} è già carica.` : !x.riserva ? 'Riserva a 0: i colpi si scrivono nel campo «riserva» (li conferma il Direttore).' : null,
        title: `Ricarica ${a.nome} dalla riserva`,
        onclick: () => aggiorna(munizioniArmaVeicolo(mezzo, i, { ricarica: true }, ctx.dati), `${a.nome}: ricaricata dalla riserva.`) }, 'Ricarica'),
      Number.isInteger(a.cr_per_colpo) ? h('small', { class: 'nota' }, ` · ${a.cr_per_colpo} cr a colpo`) : null);
  }));
}

export function armiEProprieta(v) {
  const p = v.profilo;
  if (!(p.armi ?? []).length && !(p.proprieta ?? []).length && !(p.sistemi ?? []).length) return null;
  return h('div', { class: 'armi-proprieta-veicolo' },
    (p.armi ?? []).length ? h('div', { class: 'tabella-scorre' }, h('table', { class: 'tabella compatta' },
      h('thead', {}, h('tr', {}, ['Arma di bordo', 'Abilità', 'Danno', 'Natura', 'VA', 'Gittata', 'Modalità', 'Operatore', 'Arco di tiro'].map((c) => h('th', {}, c)))),
      h('tbody', {}, p.armi.map((a) => h('tr', {}, h('th', { scope: 'row' }, a.nome), h('td', {}, a.abilita), h('td', {}, a.danno), h('td', { class: 'natura-arma' }, a.natura ?? '—'), h('td', { class: 'va-arma' }, segno(a.va_arma)), h('td', {}, a.gittata_testo ?? `${numero(a.gittata_q)} Q`),
        h('td', {}, (a.modalita ?? []).join(', ')), h('td', {}, a.operatore ?? '—'), h('td', { class: 'arco-di-tiro', title: a.schermo?.testo ?? null }, testoArco(a) ?? '—')))))) : null,
    [...(p.proprieta ?? []), ...(p.sistemi ?? [])].length ? h('ul', { class: 'proprieta-veicolo' }, [...(p.proprieta ?? []), ...(p.sistemi ?? [])].map((x) => h('li', {}, h('strong', {}, `${x.nome}: `), x.testo))) : null);
}

// --- Colpito e Ripara -------------------------------------------------------------------------------

function pannelloColpo(ctx, mezzo, v, aggiorna) {
  const d = ctx.dati;
  const c = statoUi(ctx).colpo[mezzo.uid];
  const ridisegna = () => ctx.azioni.ridisegna();
  const danni = String(c.danni).split(/[\s,;+]+/).map((x) => intero(x, NaN)).filter(Number.isFinite);
  const colpo = { danni, natura: c.natura, magistrale: c.magistrale, piAggiuntivi: intero(c.piAggiuntivi, 0), ps: c.ps === 'riuscita' };
  const scelta = c.modo === 'd20' ? { d20: Math.min(20, Math.max(1, intero(c.d20, 1))) } : { struttura: c.struttura };
  // Neverlost (A.196): ogni applicazione passa prima dallo scudo acceso; un colpo assorbito del tutto non dà i PI del Magistrale
  let mezzoS = mezzo;
  const righeScudo = [];
  let colpoS = colpo;
  if (v.profilo.scudo && danni.length) {
    const residui = danni.map((x) => { const s = scudoNelColpo(mezzoS, v.profilo, x, c.natura); mezzoS = s.mezzo; if (s.riga) righeScudo.push(s.riga); return s.residuo; });
    const tutto = residui.every((x) => x === 0);
    colpoS = { ...colpo, danni: residui.filter((x) => x > 0), magistrale: tutto ? false : colpo.magistrale, piAggiuntivi: tutto ? 0 : colpo.piAggiuntivi };
  }
  const rStruttura = colpoS.danni.length || colpoS.magistrale || colpoS.piAggiuntivi ? colpisciVeicolo(mezzoS, scelta, colpoS, d, { occupantiEsposti: c.esposti }) : null;
  const r = rStruttura ? { ...rStruttura, avviso: [...righeScudo, rStruttura.avviso].join('; ') } : righeScudo.length ? { mezzo: mezzoS, soloScudo: true, avviso: righeScudo.join('; ') } : null;
  const L = d.veicoli.localizzazione;
  const nomeStr = (id) => d.veicoli.strutture.elenco.find((s) => s.id === id)?.nome ?? (id === 'occupanti' ? 'Occupanti' : id);
  return h('section', { class: 'riquadro pannello-veicolo pannello-colpo' },
    h('h3', {}, `Colpito: ${v.nome}`),
    rigaScelte('Localizzazione (§4.2)', [{ valore: 'd20', etichetta: '1d20', riga: 'tirato al tavolo' }, { valore: 'scelta', etichetta: 'Selezione accurata', riga: 'dichiarata prima della Prova' }], c.modo, (x) => { c.modo = x; ridisegna(); }),
    c.modo === 'd20'
      ? h('p', {}, h('label', {}, 'd20 ', h('input', { type: 'number', min: 1, max: 20, class: 'input-d10', value: c.d20, onchange: (e) => { c.d20 = intero(e.target.value, 1); ridisegna(); } })),
        h('small', { class: 'nota' }, ` ${L.righe.map((x) => `${x.da === x.a ? x.da : `${x.da}–${x.a}`} ${nomeStr(x.bersaglio)}`).join(' · ')}`),
        h('label', { class: 'casella-veicolo' }, h('input', { type: 'checkbox', checked: c.esposti, onchange: (e) => { c.esposti = e.target.checked; ridisegna(); } }), ' occupanti esposti'))
      : rigaScelte('Struttura', L.righe.filter((x) => x.bersaglio !== 'occupanti').map((x) => ({ valore: x.bersaglio, etichetta: nomeStr(x.bersaglio), riga: `${segno(x.accurata_va)} VA all’attacco` })), c.struttura, (x) => { c.struttura = x; ridisegna(); }),
    h('p', {}, h('label', {}, 'Danno di ogni applicazione ', h('input', { type: 'text', value: c.danni, placeholder: 'es. 9 o 7, 6', onchange: (e) => { c.danni = e.target.value; ridisegna(); } })),
      h('small', { class: 'nota' }, ' già con i moltiplicatori, prima dell’AR')),
    rigaScelte('Natura del danno', Object.keys(d.veicoli.danno.ar_per_natura).map((n) => ({ valore: n, etichetta: n })), c.natura, (x) => { c.natura = x; ridisegna(); }),
    h('p', {}, h('label', { class: 'casella-veicolo' }, h('input', { type: 'checkbox', checked: c.magistrale, onchange: (e) => { c.magistrale = e.target.checked; ridisegna(); } }), ' Successo Magistrale (+1 PI)'),
      h('label', {}, ' PI aggiuntivi delle proprietà ', h('input', { type: 'number', min: 0, class: 'input-d10', value: c.piAggiuntivi, onchange: (e) => { c.piAggiuntivi = intero(e.target.value, 0); ridisegna(); } }))),
    rigaScelte(`PS Integrità ${v.profilo.ps_integrita ?? '—'} della struttura (una per colpo, tirata al tavolo)`, [{ valore: 'fallita', etichetta: 'Fallita' }, { valore: 'riuscita', etichetta: 'Riuscita', riga: 'dimezza, minimo 1' }], c.ps, (x) => { c.ps = x; ridisegna(); }),
    r ? dettaglioColpo(r, d) : h('p', { class: 'nota' }, 'Scrivi il danno per vedere il calcolo.'),
    h('p', { class: 'riga-azioni' },
      h('button', { type: 'button', class: 'btn primario', spento: !r && 'Scrivi il danno (o segna il Magistrale, o i PI delle proprietà): con zero danno l’applicazione non cambierebbe nulla.', title: 'Applica il colpo al mezzo', onclick: () => { statoUi(ctx).colpo[mezzo.uid] = null; aggiorna(r.mezzo, r.avviso); } }, 'Applica'),
      h('button', { type: 'button', class: 'btn', onclick: () => { statoUi(ctx).colpo[mezzo.uid] = null; ridisegna(); } }, 'Chiudi')));
}

function dettaglioColpo(r, d) {
  if (r.occupanti) return h('p', { class: 'riquadro attenzione' }, r.avviso);
  if (r.soloScudo) return h('p', { class: 'riquadro' }, r.avviso);
  return h('div', { class: 'dettaglio-colpo' },
    h('p', {}, h('strong', {}, `${d.veicoli.strutture.elenco.find((s) => s.id === r.localizzazione.bersaglio)?.nome}${r.localizzazione.dirottato ? ' (occupanti non esposti: il Motore, §4.2)' : ''}`)),
    h('ul', {}, [...r.esito.provenienza.righe.map((x) => h('li', {}, `${x.fonte}: ${String(x.fonte).startsWith('Applicazione') ? x.valore : segno(x.valore)} PI${x.nota ? ` · ${x.nota}` : ''}`)),
      r.rinforzi ? h('li', {}, `${r.rinforzi.nome}: ${r.rinforzi.assorbiti} PI assorbiti, ${r.rinforzi.allaStruttura} alla struttura`) : null]),
    h('p', { class: 'riquadro attenzione' }, r.avviso));
}

function pannelloRipara(ctx, mezzo, v, aggiorna) {
  const d = ctx.dati;
  const R = d.veicoli.riparazione;
  const p = statoUi(ctx).ripara[mezzo.uid];
  const ridisegna = () => ctx.azioni.ridisegna();
  const { mezzo: nuovo, riparazione: r } = applicaRiparazione(mezzo, p.struttura, p.esito, d, { capacita: p.capacita, strumentiImprovvisati: p.improvvisati, kit: p.kit });
  const capacitaNomi = R.capacita.map((c) => (typeof c === 'string' ? c : c.nome));
  return h('section', { class: 'riquadro pannello-veicolo pannello-ripara' },
    h('h3', {}, `Ripara: ${v.nome}`),
    h('p', { class: 'nota' }, `Riparazione ordinaria: ${R.minuti} minuti per struttura, Prova di Tecnologia al termine (§7.1).`),
    rigaScelte('Struttura', v.strutture.map((s) => ({ valore: s.struttura, etichetta: s.nome, riga: `${s.pi}/${s.massimi} PI` })), p.struttura, (x) => { p.struttura = x; ridisegna(); }),
    rigaScelte('Esito della Prova di Tecnologia', R.esiti.map((e) => ({ valore: e.id, etichetta: e.nome, riga: `${segno(e.pi)} PI` })), p.esito, (x) => { p.esito = x; ridisegna(); }),
    h('fieldset', { class: 'capacita-riparazione' }, h('legend', {}, 'Capacità professionali (§7.2)'),
      capacitaNomi.map((n) => h('label', { class: 'casella-veicolo' }, h('input', { type: 'checkbox', checked: p.capacita.includes(n), onchange: (e) => { p.capacita = e.target.checked ? [...p.capacita, n] : p.capacita.filter((x) => x !== n); ridisegna(); } }), ` ${n}`)),
      h('label', { class: 'casella-veicolo' }, h('input', { type: 'checkbox', checked: p.improvvisati, onchange: (e) => { p.improvvisati = e.target.checked; ridisegna(); } }), ' Strumenti improvvisati'),
      v.profilo.kit_riparazione ? h('label', { class: 'casella-veicolo', title: v.profilo.kit_riparazione.testo }, h('input', { type: 'checkbox', checked: p.kit, onchange: (e) => { p.kit = e.target.checked; ridisegna(); } }), ` ${v.profilo.kit_riparazione.nome} (+${v.profilo.kit_riparazione.tecnologia})`) : null),
    h('ul', { class: 'dettaglio-ripara' },
      h('li', {}, `PI: ${r.pi.prima} → ${r.pi.dopo} su ${r.pi.massimi} (${r.stato.statoNome})`),
      h('li', {}, `Tempo: ${r.minuti} minuti${r.va ? ` · Tecnologia ${segno(r.va)}` : ''}`),
      h('li', {}, 'Ricambi: ', r.recuperati ? (r.costoDaDefinire ? daDefinire() : `${numero(r.costoRicambi)} cr`) : 'nessuno'),
      ...r.note.map((x) => h('li', { class: 'nota' }, x))),
    h('p', { class: 'riga-azioni' },
      h('button', { type: 'button', class: 'btn primario', onclick: () => { statoUi(ctx).ripara[mezzo.uid] = null; aggiorna(nuovo, `${v.nome}, ${r.stato.nome}: ${r.esito}, PI ${r.pi.prima} → ${r.pi.dopo} (${r.stato.statoNome}).`); } }, 'Applica'),
      h('button', { type: 'button', class: 'btn', onclick: () => { statoUi(ctx).ripara[mezzo.uid] = null; ridisegna(); } }, 'Chiudi')));
}

// --- promemoria del conducente (tab Combattimento) --------------------------------------------------

/**
 * Se il personaggio guida un veicolo: andatura, Pilotare da conducente e penalità agli attacchi (§2.1, §3.1),
 * come promemoria. I VA a riposo della scheda non cambiano.
 */
export function promemoriaConducente(ctx) {
  // con il server anche i veicoli del registro (A.91) che questo PG guida, se la tab li ha già letti
  const dalRegistro = ctx.server ? (ctx.ui.veicoli?.registro?.record ?? []).filter((r) => stessaChiave(r.conducente?.chiave, ctx.chi?.chiave)).map((r) => ({ ...r.mezzo, conducente: true })) : [];
  const guidati = [...(ctx.scelte.veicoli ?? []), ...dalRegistro].filter((x) => x.conducente === true && profiloDi(x, ctx.dati));
  if (!guidati.length) return null;
  const pilotare = pilotareDelPersonaggio(abilitaDellaTab(ctx), ctx.dati, { scheda: ctx.tab.scheda });
  return h('div', { class: 'riquadro nota promemoria-conducente' }, guidati.map((m) => {
    const v = vistaVeicoloPersonaggio(m, ctx.dati, { pilotare });
    const a = v.vista.andatura;
    return h('p', {}, h('strong', {}, `Alla guida di ${v.nome}: `),
      `andatura ${a.nome}${v.pilotare ? `, Pilotare ${va(v.pilotare.valore)}` : ''}`,
      a.attacco_da_bordo ? `; attacchi da bordo ${segno(a.attacco_da_bordo)}, attacchi contro il mezzo ${segno(a.attacco_contro)} (§3.1)` : '; nessuna penalità di velocità agli attacchi',
      v.vista.penalitaStrutturale ? `; danni del mezzo: Pilotare ${segno(v.vista.penalitaStrutturale)}` : '',
      v.vista.fuoriUso ? '; FUORI USO' : '',
      '. I VA della scheda non cambiano: le penalità si applicano al tavolo.');
  }));
}

export { struttureVeicolo };

// --- carta del veicolo nella plancia del master (A.105) -------------------------------------------------------------

/**
 * Carta di un veicolo del registro nel Tavolo del Master: PI e condizione delle tre strutture, AR, Corazzato, andatura,
 * energia e autonomie, conducente e mitragliere, movimento del Round. Il mezzo non ha Iniziativa né Azioni: si muove
 * all'Iniziativa del conducente, una volta per Round (il cambio di conducente non ne concede un secondo).
 * @param ctx { dati, ui, azioni: { ridisegna } }
 * @param o { scontro, diTurno, persone: [{ pg?, chiave, nome }], incapace(chiave) → bool, scrivi(nuovoRecord, messaggio) }
 */
/**
 * Riga rapida delle andature (ritocchi del 08/10; Veicoli §2.1): Fermo, Controllata, Veloce, Massima, con i Q del
 * Round; quella attuale evidenziata, quella scelta per dopo (A.104) segnata. Nella carta della plancia e nella mappa.
 */
export function rigaAndature(dati, mezzo, scegli, { classe = '' } = {}) {
  const p = profiloDelCatalogo(mezzo?.profilo, dati) ?? mezzo?.scheda ?? null;
  return h('div', { class: `riga-andature ${classe}`.trim(), role: 'group', 'aria-label': 'Andatura' },
    dati.veicoli.andature.elenco.map((a) => {
      const q = p ? movimentoMassimo(p, a.id, dati).q : null;
      const attuale = mezzo?.andatura === a.id, dopo = mezzo?.andatura_scelta === a.id;
      return h('button', { type: 'button', class: `btn btn-piccolo${attuale ? ' scelto' : ''}`, 'aria-pressed': String(attuale),
        title: `${a.nome}${q !== null ? `: ${q} ${p?.mov_unita ?? 'Q'} per Round` : ''}${a.pilotare ? `, Pilotare ${a.pilotare}` : ''}${dopo ? ' (scelta per i prossimi Round)' : ''}`,
        onclick: () => scegli(a.id) }, a.nome, q !== null ? h('small', {}, ` ${q} ${p?.mov_unita === 'Q Tattici' ? 'QT' : 'Q'}`) : null, dopo ? h('small', {}, ' ⟶') : null);
    }));
}

export function cartaVeicoloPlancia(ctx, rec, o) {
  const d = ctx.dati;
  const mezzo = { ...rec.mezzo, conducente: false, gruppo: rec.proprietario?.tipo === 'gruppo' };
  const v = vistaVeicoloPersonaggio(mezzo, d);
  if (!v) return h('article', { class: 'carta-plancia' }, h('h2', {}, rec.mezzo?.nome ?? rec.id), h('p', { class: 'riquadro attenzione' }, 'Profilo non più nel catalogo dei veicoli.'));
  // ritocchi del 08/10: con l'andatura Fermo «Muovi» è spento, con il motivo
  const st = statoMovimento(rec, o.scontro, o.diTurno, { dati: d });
  const persona = (k) => o.persone.find((x) => stessaChiave(x.chiave, k)) ?? null;
  const scelta = (etichetta, attuale, cambia) => h('label', { class: 'campo-veicolo' }, `${etichetta} `,
    h('select', { onchange: (e) => cambia(persona(e.target.value)) },
      h('option', { value: '', selected: !attuale }, 'nessuno'),
      [...o.persone, ...(attuale && !persona(attuale.chiave) ? [attuale] : [])].map((x) => h('option', { value: x.chiave, selected: stessaChiave(attuale?.chiave, x.chiave) }, x.nome))));
  const incapace = rec.conducente && o.incapace(rec.conducente.chiave);
  const residuo = incapace ? movimentoResiduo(rec, d) : null;
  const scrivi = (nuovoMezzo, messaggio) => o.scrivi({ ...rec, mezzo: (({ conducente: _c, gruppo: _g, ...m }) => m)(nuovoMezzo) }, messaggio);
  return h('article', { class: `carta-plancia carta-veicolo${v.vista.fuoriUso ? ' fuori-uso' : ''}${st.conducente && o.diTurno?.id === st.conducente.id ? ' di-turno' : ''}`, 'aria-label': v.nome },
    h('header', { class: 'carta-plancia-testa' }, h('div', {},
      h('h2', {}, v.nome),
      h('p', { class: 'nota' }, `${v.profilo.nome} · ${rec.proprietario?.tipo === 'gruppo' ? 'del gruppo' : `di ${rec.proprietario?.nome ?? '—'}`} · revisione ${rec.revisione}`))),
    v.vista.fuoriUso ? h('p', { class: 'riquadro errore' }, 'Fuori uso (§5.5): il movimento residuo prosegue.') : null,
    h('ul', { class: 'plancia-strutture-veicolo' }, v.strutture.map((s) => h('li', {}, h('strong', {}, `${s.nome}: ${s.pi} / ${s.massimi} PI`), ' ', h('span', { class: `etichetta stato-struttura stato-${s.stato}` }, s.statoNome ?? '—')))),
    h('p', { class: 'plancia-valori' }, `AR ${v.profilo.ar?.totale ?? '—'}${v.profilo.ar?.magica ? ` (magica ${v.profilo.ar.magica})` : ''} · Corazzato ${v.profilo.corazzato || 0} · andatura ${v.vista.andatura.nome}`),
    v.risorse?.rosso ? h('p', { class: 'nota' }, v.risorse.rosso.daConvertire ? `${v.risorse.rosso.nome}: da convertire (A.193)` : `${v.risorse.rosso.nome}: ${testoCariche(v.risorse.rosso.cariche)} su ${v.risorse.rosso.massimo} · ${numero(v.risorse.rosso.autonomiaKm)} km${v.risorse.rosso.kmGiornata ? ` · giornata: ${v.risorse.rosso.kmGiornata} km` : ''}`) : null,
    v.risorse?.verde ? h('p', { class: 'nota' }, v.risorse.verde.daConvertire ? `${v.risorse.verde.nome}: da convertire (A.193)` : `${v.risorse.verde.nome}: ${testoCariche(v.risorse.verde.cariche)} su ${v.risorse.verde.massimo}${v.risorse.verde.supportoOggi ? ' · supporto usato oggi' : ''}`) : null,
    v.risorse?.aria ? h('p', { class: 'nota' }, `Aria: ${v.risorse.aria.ore} / ${v.risorse.aria.massimo} ore`) : null,
    h('p', {},
      scelta('Conducente', rec.conducente, (p) => o.scrivi(cambiaConducente(rec, p), p ? `${v.nome}: alla guida ${p.nome}${st.mosso ? ' (il mezzo si è già mosso in questo Round)' : ''}.` : `${v.nome}: nessun conducente.`)), ' ',
      scelta('Mitragliere', rec.mitragliere, (p) => o.scrivi({ ...rec, mitragliere: p ? { ...(p.pg ? { pg: p.pg } : {}), chiave: p.chiave, nome: p.nome } : null }, null))),
    // ritocchi del 08/10: andatura scelta dalla carta, una fascia per Round nello scontro (Veicoli §2.1, A.104)
    rigaAndature(d, rec.mezzo, (id) => { const r = scegliAndatura(rec, id, o.scontro, d); o.scrivi(r.rec, r.testo); }),
    o.scontro ? h('p', { class: 'movimento-veicolo' },
      h('strong', {}, st.mosso ? `Movimento già eseguito nel Round ${o.scontro.round}` : 'Movimento del Round non ancora eseguito'), ' ',
      // N2: fuori turno, già mosso o andatura Fermo avvisano; il master può muovere lo stesso
      h('button', { type: 'button', class: `btn btn-piccolo${st.puo ? '' : ' con-avviso'}`, title: st.motivo ?? 'Il mezzo si muove adesso, all’Iniziativa del conducente', onclick: () => conAvviso(null, { azione: `muovere ${v.nome}`, motivo: st.puo ? null : st.motivo, chi: v.nome, dove: 'registro dello scontro', fai: (forza) => o.scrivi(muoviVeicolo(rec, o.scontro, o.diTurno, forza ? { forza: true } : {}), forza ? `${v.nome} mosso dal master (procedi comunque: ${st.motivo}).` : `${v.nome} si muove all’Iniziativa di ${rec.conducente?.nome ?? 'nessun conducente'}.`) }) }, 'Muovi'),
      st.motivo && !st.mosso ? h('small', { class: 'nota' }, ` ${st.motivo}`) : null) : h('p', { class: 'nota' }, 'Nessuno scontro aperto: il mezzo si muove all’Iniziativa del conducente quando c’è uno scontro.'),
    residuo ? h('p', { class: 'riquadro attenzione' }, `${rec.conducente.nome} non può guidare: il movimento residuo prosegue all’Iniziativa precedente finché un nuovo conducente interviene o il mezzo si arresta (§5.6); a terra l’andatura scende a ${residuo.andatura.nome}.${residuo.conseguenza ? ` ${residuo.conseguenza}` : ''}`) : null,
    h('p', { class: 'riga-azioni' }, h('button', { type: 'button', class: 'btn', onclick: () => { const u = statoUi(ctx); u.colpo[mezzo.uid] = u.colpo[mezzo.uid] ? null : { modo: 'd20', d20: 10, struttura: 'corpo', danni: '', natura: 'Naturale', magistrale: false, piAggiuntivi: 0, ps: 'fallita', esposti: true }; ctx.azioni.ridisegna(); } }, 'Colpito')),
    statoUi(ctx).colpo[mezzo.uid] ? pannelloColpo(ctx, mezzo, v, scrivi) : null,
    // A.145 e A.147: le stesse tabelle della scheda, da consultare anche dalla plancia; nessun conteggio
    manovreRotazione(d),
    tabellaAzioniVeicoli(d, { categoria: v.profilo?.categoria_azioni ?? null }));
}

// --- La Neverlost (A.196): riserve, Traiettoria, scudo, circuito Bianco, postazioni ------------------------------

/**
 * Sezione della Neverlost nella tab Veicoli (src/neverlost.js). In testa, in evidenza, la regola che al tavolo si
 * sbaglia: **le riserve non si riempiono da sole**. Poi riserve Rossa, Blu e Verde (valori registrati dal Direttore),
 * volo e giornata, Traiettoria in giorni, cannone, scudo energetico e, a parte, il circuito Bianco con le funzioni
 * tecnomistiche: PM che non si sommano alle cariche e non si ricaricano con loro.
 */
function neverlostUi(ctx, mezzo, v, aggiorna) {
  const p = v.profilo;
  const n = vistaNeverlost(mezzo, p);
  const u = statoUi(ctx);
  const c = ((u.neverlost ??= {})[mezzo.uid] ??= { minuti: '', andatura: 'controllata', ore: '', giorni: '', funzione: p.circuito_bianco.funzioni.find((x) => !x.passiva)?.id ?? '' });
  const dopo = (esito) => aggiorna(esito.mezzo, [...esito.righe, ...(esito.avvisi ?? [])].join('; ') || null);
  const nome = (k) => ({ rosso: 'Rossa', blu: 'Blu', verde: 'Verde' })[k];
  const campoValore = (etichetta, valore, massimo, chiave, unita) => h('label', { class: 'campo-veicolo' }, `${etichetta} `,
    h('input', { type: 'number', class: 'input-d10', min: 0, max: massimo, step: 1, value: valore ?? '', placeholder: 'da registrare', 'aria-label': etichetta,
      onchange: (e) => { const x = e.target.value === '' ? null : Math.max(0, Math.min(massimo, intero(e.target.value, 0))); aggiorna(registraValori(mezzo, p, { [chiave]: x }), `${v.nome}: ${etichetta} registrata a ${x ?? 'da registrare'}.`); } }),
    ` / ${massimo} ${unita}`, valore === null ? h('em', { class: 'da-definire' }, ' · da registrare') : null);
  const ricarica = ricaricaEnergia(mezzo, ctx.dati);
  const funzioni = p.circuito_bianco.funzioni;
  const fScelta = funzioni.find((x) => x.id === c.funzione) ?? null;
  return h('section', { class: 'neverlost-veicolo' },
    h('h3', {}, 'Riserve della Neverlost'),
    h('p', { class: 'riquadro attenzione regola-riserve' }, h('strong', {}, 'Le riserve non si riempiono da sole. '),
      'Il massimo non è la riserva: le cariche attuali le registra il Direttore e cambiano solo con i consumi o con una ricarica a un approdo che serve la nave (A.196).'),
    h('div', { class: 'riserve-neverlost' }, n.riserve.map((r) => h('p', {}, h('strong', {}, `${r.nome}: `), campoValore(`Riserva ${nome(r.colore)}`, r.cariche, r.massimo, r.colore, 'cariche'),
      h('small', { class: 'nota' }, ` · ${conNomiDelleFasce(r.testo, ctx.dati)}`)))),
    h('h4', {}, 'Volo e giornata'),
    h('div', { class: 'consumi-veicolo' },
      h('label', { class: 'campo-veicolo' }, 'Volo (minuti) ', h('input', { type: 'text', inputmode: 'decimal', class: 'input-d10', value: c.minuti, onchange: (e) => { c.minuti = e.target.value; } })),
      h('select', { 'aria-label': 'Andatura del volo', onchange: (e) => { c.andatura = e.target.value; } },
        // lotto 254 (rif. 09): il nome della fascia viene dai dati, non dal codice. Qui era scritto «Rapida (30
        // min)» accanto a una fascia che l'app chiama «Veloce»: la stessa cosa con due nomi, nella stessa pagina.
        ['controllata', 'veloce', 'massima'].map((a) => h('option', { value: a, selected: c.andatura === a },
          `${nomeAndatura(a, ctx.dati)} (${{ controllata: '60 min a carica', veloce: '30 min', massima: '12 min' }[a]})`))),
      h('button', { type: 'button', class: 'btn btn-piccolo', onclick: () => { const m = num(c.minuti, 0); c.minuti = ''; if (m > 0) dopo(registraVolo(mezzo, p, m, c.andatura)); } }, 'Aggiungi il volo'),
      h('label', { class: 'campo-veicolo' }, 'Stazionario (ore) ', h('input', { type: 'text', inputmode: 'decimal', class: 'input-d10', value: c.ore, onchange: (e) => { c.ore = e.target.value; } })),
      h('button', { type: 'button', class: 'btn btn-piccolo', onclick: () => { const o = num(c.ore, 0); c.ore = ''; if (o > 0) dopo(registraStazionario(mezzo, p, o)); } }, 'Aggiungi lo stazionario'),
      h('label', { class: 'casella-veicolo' }, h('input', { type: 'checkbox', checked: n.approdo, onchange: (e) => aggiorna(impostaApprodo(mezzo, p, e.target.checked)) }), ' Approdo alimentato (niente Verde)'),
      h('button', { type: 'button', class: 'btn btn-piccolo btn-primario', title: n.traiettoria.dentro ? 'Un giorno di Traiettoria: 1 carica Rossa e 1 Verde' : 'Le cariche Rosse del volo (arrotondate una volta sola) e 1 Verde per il giorno, anche in sosta', onclick: () => dopo(chiudiGiornata(mezzo, ctx.dati)) }, n.traiettoria.dentro ? 'Chiudi il giorno di Traiettoria' : 'Chiudi la giornata')),
    h('p', { class: 'nota' }, n.traiettoria.dentro ? `In Traiettoria da ${n.traiettoria.giorni} giorni.` : `Volo della giornata: ${n.daAddebitare ? `${n.daAddebitare} carica/e Rossa/e alla chiusura` : 'nessuna carica da addebitare'}.`),
    h('h4', {}, 'Traiettoria'),
    h('p', { class: 'nota' }, p.energia_neverlost.traiettoria.testo),
    h('div', { class: 'consumi-veicolo' },
      n.traiettoria.dentro
        ? h('button', { type: 'button', class: 'btn btn-piccolo', onclick: () => dopo(esciTraiettoria(mezzo, p)) }, 'Esci dalla Traiettoria (−1 Blu)')
        : [h('button', { type: 'button', class: 'btn btn-piccolo', onclick: () => dopo(entraTraiettoria(mezzo, p)) }, 'Entra in Traiettoria (−1 Blu)'),
          h('label', { class: 'campo-veicolo' }, ' oppure una traversata di ', h('input', { type: 'number', min: 1, class: 'input-d10', value: c.giorni, onchange: (e) => { c.giorni = e.target.value; } }), ' giorni '),
          h('button', { type: 'button', class: 'btn btn-piccolo', title: 'Ingresso, i giorni chiusi uno per uno e uscita: 2 Blu, e per ogni giorno 1 Rossa e 1 Verde', onclick: () => { const g = intero(c.giorni, 0); c.giorni = ''; if (g > 0) dopo(traversata(mezzo, p, g)); } }, 'Registra la traversata')]),
    n.traiettoria.traversate.length ? h('p', { class: 'nota' }, `Traversate: ${n.traiettoria.traversate.map((x) => `${x.giorni} giorni`).join(', ')}.`) : null,
    h('h4', {}, 'Cannone e scudo energetico'),
    h('div', { class: 'consumi-veicolo' },
      h('button', { type: 'button', class: 'btn btn-piccolo', title: 'Il cannone consuma la carica anche se manca il bersaglio', onclick: () => dopo(sparaCannone(mezzo, p)) }, 'Spara il cannone (−1 Rossa)')),
    h('p', {}, campoValore('Scudo', n.scudo.sce, n.scudo.massimo, 'sce', 'ScE'),
      ` · ${n.scudo.attivo ? `acceso (${n.scudo.ore_pagate} ora/e pagate${n.scudo.ampliato ? ', ampliato: assorbe anche Magico ed Etereo' : ''})` : 'spento'}`),
    h('div', { class: 'consumi-veicolo' },
      n.scudo.attivo
        ? [h('button', { type: 'button', class: 'btn btn-piccolo', onclick: () => dopo(oraScudo(mezzo, p)) }, 'Un’altra ora (−1 Blu)'),
          // lotto 238: il recupero passa da `recuperaScudo`, che lo fa SOLO dentro uno scontro aperto. Un Round
          // fuori da un combattimento non esiste, e senza la guardia un tocco distratto fra due scontri rimetteva
          // ScE che il manuale non da. Senza scontro il pulsante resta, spento, col motivo scritto accanto.
          ...(() => {
            const sc = statoScudo(mezzo, p, ctx.roundScontro);
            return [
              h('button', {
                type: 'button', class: `btn btn-piccolo${sc && !sc.puo ? ' con-avviso' : ''}`, spento: sc && !sc.puo ? (sc.motivo || 'Adesso non si può: serve uno scontro aperto.') : null,
                title: sc?.testo ?? 'Round senza colpi',
                onclick: () => dopo(recuperaScudo(mezzo, p, ctx.roundScontro)),
              }, 'Round senza colpi'),
              sc && !sc.puo ? h('small', { class: 'nota' }, ` ${sc.motivo}`) : null,
            ];
          })(),
          h('button', { type: 'button', class: 'btn btn-piccolo', title: 'Spegnere non ripristina gli ScE; riaccendere costa un’altra carica Blu', onclick: () => aggiorna(spegniScudo(mezzo, p), `${v.nome}: scudo spento.`) }, 'Spegni')]
        : h('button', { type: 'button', class: 'btn btn-piccolo', onclick: () => dopo(attivaScudo(mezzo, p)) }, 'Attiva lo scudo (−1 Blu, 1 ora)')),
    h('p', { class: 'nota' }, p.scudo.testo, ' ', p.scudo.nota_magico),
    // circuito Bianco: a parte, con i suoi PM; nessun pulsante qui tocca le cariche
    h('div', { class: 'circuito-bianco riquadro' },
      h('h4', {}, 'Circuito Bianco (funzioni tecnomistiche)'),
      h('p', { class: 'nota' }, h('strong', {}, 'Separato dalle riserve: '), 'i PM del circuito non si sommano alle cariche, non si ricaricano con loro e non si convertono. ', p.circuito_bianco.testo),
      h('p', {}, campoValore('PM del circuito', n.circuito.pm, n.circuito.massimo, 'pm', 'PM'), ' ',
        h('button', { type: 'button', class: `btn btn-piccolo${n.circuito.pm === null ? ' con-avviso' : ''}`, title: n.circuito.pm === null ? 'I PM del circuito non sono registrati: parto da 0 e lo scrivo. Se il valore è un altro, scrivilo nel campo accanto' : 'Ricarica mistica con una fonte compatibile col Chroma Bianco (PM personali 2:1)', onclick: () => conAvviso(null, { azione: 'aggiungere un PM al circuito Bianco', chi: v.nome, dove: 'record del mezzo', motivo: n.circuito.pm === null ? 'i PM del circuito non sono registrati: parto da 0' : null, fai: () => aggiorna(variaCircuito(mezzo, p, 1, { da0: true }), n.circuito.pm === null ? `${v.nome}: PM del circuito non registrati, parto da 0 → 1.` : null) }) }, '+1 PM'), ' ',
        h('button', { type: 'button', class: `btn btn-piccolo${n.circuito.pm === null ? ' con-avviso' : ''}`, title: n.circuito.pm === null ? 'I PM del circuito non sono registrati: parto da 0, e 0 resta 0' : null, onclick: () => conAvviso(null, { azione: 'togliere un PM al circuito Bianco', chi: v.nome, dove: 'record del mezzo', motivo: n.circuito.pm === null ? 'i PM del circuito non sono registrati: parto da 0' : null, fai: () => aggiorna(variaCircuito(mezzo, p, -1, { da0: true }), n.circuito.pm === null ? `${v.nome}: PM del circuito non registrati, parto da 0.` : null) }) }, '−1 PM')),
      h('div', { class: 'consumi-veicolo' },
        h('select', { 'aria-label': 'Funzione tecnomistica', onchange: (e) => { c.funzione = e.target.value; ctx.azioni.ridisegna(); } },
          funzioni.map((x) => h('option', { value: x.id, selected: c.funzione === x.id }, `${x.nome} · ${({ pilotaggio: 'Pilotaggio', armamenti: 'Armamenti', difese_sensori: 'Difese e Sensori' })[x.postazione]}${x.passiva ? ' (passiva)' : ` · ${x.pm} PM`}`))),
        fScelta && !fScelta.passiva ? h('button', { type: 'button', class: 'btn btn-piccolo',
          onclick: () => { const r = usaFunzione(mezzo, p, fScelta.id); if (r.mezzo !== mezzo || r.righe.length) dopo(r); else conAvviso(ctx.azioni.storico, { azione: `usare ${fScelta.nome}`, motivo: r.avvisi.join(' '), fai: () => dopo(usaFunzione(mezzo, p, fScelta.id, { forza: true })) }); } }, `Usa (−${fScelta.pm} PM)`) : null),
      fScelta ? h('p', { class: 'nota' }, `${fScelta.nome}: ${fScelta.testo}${fScelta.azione ? ` · ${fScelta.azione}, ${fScelta.durata}` : ''}`) : null,
      h('ul', { class: 'proprieta-veicolo' }, p.circuito_bianco.passive_generali.map((x) => h('li', {}, h('strong', {}, `${x.nome}: `), x.testo))),
      h('p', { class: 'nota' }, p.circuito_bianco.sintonizzazione)),
    h('h4', {}, 'Postazioni ed equipaggio'),
    h('ul', { class: 'proprieta-veicolo' }, p.postazioni.map((x) => h('li', {}, h('strong', {}, `${x.nome}: `), x.testo))),
    h('p', { class: 'nota' }, p.equipaggio.testo, ' ', p.sostentamento.testo),
    h('h4', {}, 'Manovre speciali e armi'),
    h('ul', { class: 'proprieta-veicolo' }, p.manovre_speciali.map((x) => h('li', {}, h('strong', {}, `${x.nome}`), ` (${x.costo}): ${x.successo}`))),
    h('p', { class: 'nota' }, p.manovre_testo, ' ', p.regole_armi.join(' ')),
    h('h4', {}, 'Misure'),
    h('p', { class: 'nota' }, `Corpo: ${p.dimensioni.lunghezza_m} × ${p.dimensioni.larghezza_m} m (${p.dimensioni.nota}) · Pedina di combattimento: ${p.pedina_tattica} Q Tattici · ${p.planimetria}`),
    h('div', { class: 'consumi-veicolo' },
      h('button', { type: 'button', class: 'btn btn-piccolo', spento: !ricarica && 'Niente da ricaricare (o riserve da registrare).', title: ricarica ? ricarica.righe.join(' · ') : null, onclick: () => ricarica && aggiorna(ricarica.mezzo, ricarica.righe.join('; ')) }, 'Ricarica all’approdo')));
}

/** Per «Colpito» della Neverlost: il danno passa prima dallo scudo; torna { mezzo, residuo, riga } o null se non c'è scudo. */
export function scudoNelColpo(mezzo, profilo, danni, natura) {
  return profilo?.scudo ? colpoAlloScudo(mezzo, profilo, danni, natura) : null;
}

/**
 * Lotto 238 — il trasporto a bordo di una nave: le misure come la scheda le scrive, e la risposta a «ci sta?».
 *
 * Quando non ci sta **dice quale misura sfora**, perché «non ci sta» da solo fa riaprire il manuale. E avvisa,
 * non blocca: qui non c'è nessun pulsante da spegnere, c'è una frase — la parola finale è del Direttore.
 * Dove il manuale non dà una misura, si legge «non dato» e si dice che non si ricava (A.296).
 */
function trasportoUi(v, d) {
  const q = quadroTrasporto(v.profilo, d);
  if (!q) return null;
  const n = (x) => String(x).replace('.', ',');
  const m = (x) => (x === null || x === undefined ? h('em', { class: 'da-definire' }, 'non dato') : `${n(x)} m`);
  const kg = (x) => (x === null ? h('em', { class: 'da-definire' }, 'non data') : `${x.toLocaleString('it-IT')} kg`);
  const a = q.altezza;
  return h('details', { class: 'trasporto-veicolo' },
    h('summary', {}, 'Trasporto a bordo di una nave'),
    h('dl', { class: 'righe-valore' },
      h('div', { class: 'voce-profilo' }, h('dt', {}, 'Ingombro di trasporto'),
        h('dd', {}, m(q.ingombro.lunghezza_m), ' × ', m(q.ingombro.larghezza_m), ' × ', m(q.ingombro.altezza_m))),
      a && (a.scafo !== null || a.massima !== null) ? h('div', { class: 'voce-profilo' }, h('dt', {}, 'Altezza'),
        h('dd', {},
          a.scafo !== null ? `${n(a.scafo)} m allo scafo` : null,
          a.scafo !== null && a.massima !== null ? ' · ' : null,
          a.massima !== null ? `${n(a.massima)} m alla postazione più alta` : null,
          h('br'),
          h('small', { class: 'sigla' }, a.dichiarata
            ? `Per il trasporto conta ${n(a.m)} m: ${a.da}.`
            : 'Il manuale dà due altezze e non dice quale conta per il trasporto: lo giudica il Direttore.'))) : null,
      q.piazzola ? h('div', { class: 'voce-profilo' }, h('dt', {}, 'Piazzola di parcheggio'),
        h('dd', {}, m(q.piazzola.lunghezza_m), ' × ', m(q.piazzola.larghezza_m),
          q.piazzola.nota ? h('small', { class: 'nota' }, ` · ${q.piazzola.nota}`) : null)) : null,
      h('div', { class: 'voce-profilo' }, h('dt', {}, 'Massa a pieno carico'),
        h('dd', {}, kg(q.massa.kg),
          q.massa.kg === null ? h('small', { class: 'nota' }, ` · manca ${q.massa.mancanti.join(' e ')}: non si ricava da posti, taglia o ingombro sulla mappa`) : null))),
    // lotto 238, punto C: i quattro che si LEGGONO e non calcolano niente. Quali siano lo dicono i dati
    // (trasporto.da_mostrare): quando i mezzi dei capitoli 16, 17 e 18 entreranno, compariranno da sé.
    ...datiDaMostrare(v.profilo, d).map((x) => h('p', { class: 'nota dato-mostrato' },
      h('strong', {}, `${x.nome}: `), `${x.valore}${x.unita && !String(x.valore).includes(x.unita) ? ` ${x.unita}` : ''}`)),
    ...q.navi.map((x) => h('p', { class: `nota esito-trasporto esito-${x.esito.esito.replace(/ /g, '-')}` },
      h('strong', {}, `${x.nome}: `), x.esito.frase)));
}
