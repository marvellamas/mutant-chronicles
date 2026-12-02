// Le dodici categorie dell'Inventario (lotto 268; E&L del 30/11/2026, «Inventario dell'app: categorie per utilizzo»).
//
// Un posto solo: l'elenco, l'ordine, le etichette e chi va dove stanno in regole.json → inventario, e qui si leggono.
// La griglia della tab Inventario, i numeri sui pulsanti, la ricerca e la doppia appartenenza ad Artefatti passano tutti
// di qui — una regola scritta in due posti è la classe di guasti più costosa che abbiamo.
//
// Un oggetto entra in una categoria solo se il testo di Davide lo dice (per tipo, per catalogo, o oggetto per oggetto).
// Quello che non cade in nessuna non sparisce: sta in «Altro», la rete di sicurezza, e il Direttore lo legge nel diario.
import { infoArtefattoVoce } from './equipaggiamento.js';

/** Le dodici categorie, nell'ordine di Davide: [{ id, etichetta, colore, contenuto }]. */
export function categorieInventario(dati) {
  return dati?.regole?.inventario?.categorie ?? [];
}

const rifDi = (r) => r?.def?.rif ?? r?.voce?.rif ?? null;
const catalogoDi = (r) => { const x = rifDi(r); return x ? String(x).split(':')[0] : null; };

/** La categoria di una voce risolta secondo la tabella (per_rif prima, poi le regole in ordine), o null se nessuna la prende. */
export function categoriaPrincipale(r, dati) {
  const I = dati?.regole?.inventario;
  if (!I || !r) return null;
  const rif = rifDi(r);
  if (rif && I.per_rif?.[rif]) return I.per_rif[rif];
  const cat = catalogoDi(r);
  for (const g of I.regole ?? []) {
    if (g.tipi && !g.tipi.includes(r.tipo)) continue;
    if (g.cataloghi && !g.cataloghi.includes(cat)) continue;
    if (g.famiglie && !g.famiglie.includes(r.def?.famiglia)) continue;
    return g.categoria;
  }
  return null;
}

/**
 * Tutte le categorie di una voce, nell'ordine della griglia. Un oggetto che è anche un Artefatto (un'arma mistica: la
 * CyberArma, la Spada dei Tre Riflessi) sta nella sua categoria e in Artefatti; un Artefatto che è un'arma (i Guanti, con
 * il profilo dei pugni) sta in Artefatti e in Armi. È lo stesso esemplare: la griglia mette la stessa voce in due elenchi.
 * @returns string[] (vuoto: nessuna categoria, la voce va in «Altro»)
 */
export function categorieDi(r, dati) {
  const I = dati?.regole?.inventario;
  const p = categoriaPrincipale(r, dati);
  if (!p) return [];
  const tutte = new Set([p]);
  const D = I?.doppie ?? {};
  if (p !== 'artefatti' && D.arma_con_artefatto && infoArtefattoVoce(r, dati)) tutte.add(D.arma_con_artefatto);
  if (p === 'artefatti' && D.artefatto_arma && r?.def?.profilo_pugni) tutte.add(D.artefatto_arma);
  const ordine = categorieInventario(dati).map((c) => c.id);
  return [...tutte].sort((a, b) => ordine.indexOf(a) - ordine.indexOf(b));
}

/**
 * La griglia: per ogni categoria le sue voci (le righe dell'Inventario, non la somma delle quantità), più «Altro».
 * `voci` contiene le stesse voci risolte che riceve: nessuna copia, quindi un oggetto in due categorie è un esemplare solo.
 * @param risolte voci risolte (src/equipaggiamento.js → risolvi)
 * @returns { categorie: [{ id, etichetta, colore, contenuto, voci }], altro: voci[], totale, doppie }
 */
export function grigliaInventario(risolte, dati) {
  const lista = risolte ?? [];
  const di = new Map(lista.map((r) => [r, categorieDi(r, dati)]));
  const categorie = categorieInventario(dati).map((c) => ({ ...c, voci: lista.filter((r) => di.get(r).includes(c.id)) }));
  const altro = lista.filter((r) => !di.get(r).length);
  const doppie = lista.filter((r) => di.get(r).length > 1).length;
  return { categorie, altro, totale: lista.length, doppie };
}

/** Le etichette delle categorie di una voce («Armi · Artefatti»), o «Altro»: la riga che dice alla ricerca dove sta. */
export function doveSta(r, dati) {
  const nomi = new Map(categorieInventario(dati).map((c) => [c.id, c.etichetta]));
  const c = categorieDi(r, dati);
  return c.length ? c.map((x) => nomi.get(x) ?? x).join(' · ') : 'Altro';
}

/**
 * «Aggiungi» dentro una categoria: il Tipo e, per gli «altro», i cataloghi da proporre, letti dalle regole e da per_rif.
 * @returns { titolo, tipo, cataloghi: string[]|null } | null
 */
export function preselezioneCategoria(id, dati) {
  const I = dati?.regole?.inventario;
  const c = categorieInventario(dati).find((x) => x.id === id);
  if (!I || !c) return null;
  const regole = (I.regole ?? []).filter((g) => g.categoria === id && !g.famiglie);
  const conTipo = regole.find((g) => g.tipi);
  if (conTipo) return { titolo: c.etichetta, tipo: conTipo.tipi[0], cataloghi: conTipo.cataloghi ? [...conTipo.cataloghi] : null };
  const cataloghi = new Set([...regole.flatMap((g) => g.cataloghi ?? []),
    ...Object.entries(I.per_rif ?? {}).filter(([, v]) => v === id).map(([k]) => k.split(':')[0])]);
  return { titolo: c.etichetta, tipo: 'altro', cataloghi: cataloghi.size ? [...cataloghi] : null };
}
