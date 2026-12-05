// Un mezzo del catalogo scrive solo ciò che è suo; ciò che è di un altro posto si prende da lì (lotto 276, 04/12/2026).
//
// Prima dei ventidue mezzi dei capitoli 16–18 (A.304) le stesse regole stavano scritte in più posti: i numeri di
// un'arma di bordo ricopiati dal catalogo delle armi, peso, prezzo e ricarica di un accumulatore ricopiati in ogni
// profilo, l'autonomia e le ore per bombola scritte accanto ai numeri da cui si calcolano, i passeggeri accanto ai
// posti. Un profilo nuovo scrive:
//   - armi[]: `rif` (catalogo delle armi) e com'è montata (operatore, postazione, arco, munizioni);
//   - alimentazione e supporto_vitale.verde: `formato` (veicoli.json → formati_energia), `quantita` e il consumo;
//   - supporto_vitale.aria: bombole e ore_massime;
//   - equipaggio: posti e conducente.
// Il resto si calcola qui, **una volta sola**, al caricamento dei dati (src/rules.js), prima del validatore.
// Se un profilo scrive anche ciò che si calcola, il campo resta in `_doppioni` e il validatore lo segnala.
// I profili di prima del lotto 276 continuano a scrivere i loro numeri (tests/veicoli-gruppo1-276.test.js
// controlla che non si contraddicano). Funzioni pure.

const isOggetto = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** I campi di un'arma di bordo che vengono dal catalogo delle armi, con il nome che hanno nel veicolo. */
export const ARMA_DAL_CATALOGO = {
  nome: (d) => d.nome,
  abilita: (d) => d.abilita,
  danno: (d) => d.danno?.due_mani ?? d.danno?.una_mano,
  ac: (d) => d.ac,
  va_arma: (d) => d.modificatore_va,
  forza: (d) => d.for_richiesta,
  gittata_q: (d) => d.gittata_q,
  capacita: (d) => d.munizioni?.capacita,
  inc: (d) => d.inc,
  mani: (d) => d.mani,
  modalita: (d, dati) => (d.modalita ?? []).map((m) => dati.regole?.modalita_di_fuoco?.[m]?.nome ?? m),
  pi: (d) => d.pi,
  qualita_arma: (d) => d.qualita,
  ps_integrita_arma: (d) => d.ps_int,
  prezzo_cr: (d) => d.costo,
};

/** La voce del catalogo dell'equipaggiamento di un `rif` «file:id», o null. */
export function voceCatalogo(rif, dati) {
  const [file, id] = String(rif ?? '').split(':');
  return (dati.equipaggiamento?.file?.[file]?.oggetti ?? []).find((o) => o.id === id) ?? null;
}

/** I numeri di un formato di accumulatore: cariche, peso, prezzo, tariffa e tempi per carica. null se non c'è. */
export function formatoEnergia(id, dati) {
  const f = dati.veicoli?.formati_energia?.[id];
  if (!isOggetto(f)) return null;
  const voce = voceCatalogo(`nec:${f.oggetto}`, dati);
  return {
    ...f,
    peso_kg: voce?.peso ?? null,
    prezzo_cr: voce?.costo ?? null,
    ricarica_cr_per_carica: dati.regole?.nec?.tariffe_cr_per_carica?.[f.tipo] ?? null,
  };
}

/** Scrive in `o` i campi calcolati; quelli già scritti a mano finiscono in `doppioni` e restano com'erano. */
function riempi(o, campi, dove, doppioni) {
  for (const [k, v] of Object.entries(campi)) {
    if (v === null || v === undefined) continue;
    if (o[k] !== undefined) doppioni.push(`${dove}.${k}`);
    else o[k] = v;
  }
}

function riempiAccumulatore(a, dati, dove, doppioni) {
  const f = formatoEnergia(a.formato, dati);
  if (!f) return;
  const n = a.quantita ?? 1;
  const nome = `${n} ${n > 1 ? f.plurale : f.nome}`;
  riempi(a, {
    tipo: f.tipo,
    colore: f.colore,
    cariche: n * f.cariche,
    peso_kg: f.peso_kg === null ? null : n * f.peso_kg,
    prezzo_cr: f.prezzo_cr === null ? null : n * f.prezzo_cr,
    ricarica_cr_per_carica: f.ricarica_cr_per_carica,
    ricarica_minuti_per_carica: f.ricarica_minuti_per_carica,
    sostituzione_minuti: f.sostituzione_minuti,
    ricambi_iniziali: [],
  }, dove, doppioni);
  return nome;
}

/** Il costo di ogni voce di una dotazione di squadra: quantità × prezzo di catalogo (lotto 277, §18.2). */
function riempiDotazioni(dati) {
  for (const [id, d] of Object.entries(dati?.veicoli?.dotazioni_squadra ?? {})) {
    if (id.startsWith('_') || !isOggetto(d) || d._risolto) continue;
    const doppioni = [];
    for (const [i, x] of (d.voci ?? []).entries()) {
      const c = voceCatalogo(x.rif, dati)?.costo;
      if (typeof c === 'number') riempi(x, { costo_cr: x.quantita * c }, `voci[${i}]`, doppioni);
    }
    d._risolto = true;
    if (doppioni.length) d._doppioni = doppioni;
  }
}

/** I totali di una dotazione di squadra: si calcolano, non si scrivono. null dove una riga non ha il numero. */
export function totaliDotazione(d) {
  const somma = (k) => ((d?.voci ?? []).every((x) => typeof x[k] === 'number') ? Math.round(d.voci.reduce((a, x) => a + x[k], 0) * 100) / 100 : null);
  return { costo_cr: somma('costo_cr'), peso_kg: somma('peso_kg') };
}

/** Completa i profili che usano rif e formati. Si può chiamare più volte: la seconda non fa niente. */
export function risolviVeicoli(dati) {
  riempiDotazioni(dati);
  for (const p of dati?.veicoli?.profili ?? []) {
    if (!isOggetto(p) || p._risolto) continue;
    const usa = p.alimentazione?.formato || p.supporto_vitale?.verde?.formato || (p.armi ?? []).some((a) => a?.dal_catalogo);
    if (!usa) continue;
    const doppioni = [];
    for (const [i, a] of (p.armi ?? []).entries()) {
      if (!a?.dal_catalogo) continue;
      const d = voceCatalogo(a.rif, dati);
      if (d) riempi(a, Object.fromEntries(Object.entries(ARMA_DAL_CATALOGO).map(([k, f]) => [k, f(d, dati)])), `armi[${i}]`, doppioni);
    }
    const al = p.alimentazione;
    if (al?.formato) {
      const nome = riempiAccumulatore(al, dati, 'alimentazione', doppioni);
      if (nome) riempi(al, { nec: nome, autonomia_km: al.cariche * al.km_per_carica }, 'alimentazione', doppioni);
    }
    const verde = p.supporto_vitale?.verde;
    if (verde?.formato) {
      const nome = riempiAccumulatore(verde, dati, 'supporto_vitale.verde', doppioni);
      if (nome) riempi(verde, { nome }, 'supporto_vitale.verde', doppioni);
    }
    const eq = p.equipaggio;
    if (isOggetto(eq)) riempi(eq, { passeggeri: eq.posti - (eq.conducente ?? 1) }, 'equipaggio', doppioni);
    const aria = p.supporto_vitale?.aria;
    if (isOggetto(aria)) riempi(aria, { ore_per_bombola: aria.ore_massime / aria.bombole, occupanti: eq?.posti }, 'supporto_vitale.aria', doppioni);
    p._risolto = true;
    if (doppioni.length) p._doppioni = doppioni;
  }
  return dati;
}
