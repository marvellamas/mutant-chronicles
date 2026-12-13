// Equipaggiamento nella scheda (docs/roadmap-equipaggiamento-e-scheda.md, §1): modello delle voci
// del personaggio, catalogo caricato da data/equipaggiamento/ e calcolo degli effetti. Funzioni
// pure. Solo gli oggetti attivi (impugnati, imbracciati, indossati, in uso) producono effetti; le
// incoerenze (due armature, mani impegnate…) sono avvisi, non blocchi: decide il master.
//
// Voce del personaggio: { uid, rif: "armi:spada-leggera" | null, personalizzato?: { nome, tipo,
//   abilita?, danno?, ar?, testo?, peso?, effetti? }, stato, quantita, montato_su?: uid, note,
//   dotazione_iniziale?: true, dotazione_id?: id dell'oggetto di dotazione (§2.16, src/dotazioni.js) }
//
// Effetti sui VA (docs/effetti-oggetti.md): «effetti» dell'oggetto del catalogo, dell'oggetto di
// dotazione (data/dotazioni.json → oggetti_dotazione) o del personalizzato:
//   [{ tipo?, abilita, valore, ambito: 'generale'|'situazionale'|'uso_specifico', uso?, condizione?, fonte?, beneficio?, proprieta? }]
// tipo: va (predefinito), attacco, danno, iniziativa, salvezza, caratteristica, contromisura, ar_contro, ar.
// Copie dello stesso «beneficio» non si sommano: vale il maggiore (Armamenti §7.21.1).
// Contano solo con l'oggetto in uso (indossato, impugnato…): gli oggetti senza stati propri che
// hanno effetti ricevono «In uso» / «Nello zaino».
// peso: kg per unità (Equipaggiamento §1.6, §1.10), per il carico (src/carico.js).

import { bonusDannoCaratteristica, caratteristicaDanno } from './calc.js';
import { tagliaScudo } from './ingombri.js';
import { dataValida } from './calendario.js';
import { riga, provenienza, rigaBonusCaratteristica as rigaBonus } from './provenienza.js';
import { calcolaAR, oggettiConPi, oggettiSenzaPi, oggettiIndistruttibili, oggettiIntegritaDaDefinire } from './protezione.js';
import { conManifestazione, manifestazioniDi, sceltaLibera, motivoFormaFissa } from './manifestazione.js';
import { testoProprieta, condizioneEffetto } from './segnaposto.js';
import { tipoRiserva, alimentazione as alimentazioneRiserva, fontePerPg } from './fonti.js';
import { rigaProvenienzaVoce } from './provenienza-catalogo.js';
import { bonusFocalizzatore, dannoCondizionaleCristallo, condizioneSulBersaglio, dichiarazioneDeiDati, rigaAlimentazione, alimentazioneDellaVoce, usoPerClasseDellaVoce } from './cyberarma.js';
import { infoPietra, COLORI_PIETRA } from './pietre-di-luna.js';

export const TIPI = ['arma_ravvicinata', 'arma_distanza', 'scudo', 'armatura', 'rinforzo', 'elmetto', 'accessorio', 'munizioni', 'sanitario', 'artefatto', 'impianto', 'altro'];

export const NOMI_TIPI = {
  arma_ravvicinata: 'Arma ravvicinata',
  arma_distanza: 'Arma a distanza',
  scudo: 'Scudo',
  armatura: 'Armatura',
  rinforzo: 'Rinforzo',
  elmetto: 'Elmetto',
  accessorio: 'Accessorio',
  munizioni: 'Munizioni',
  sanitario: 'Sanitario',
  artefatto: 'Artefatto',
  impianto: 'Impianto cibernetico',
  altro: 'Altro',
};

// Roadmap §1.3: stati possibili per tipo. I tipi senza stati hanno solo la quantità.
export const STATI = {
  arma_ravvicinata: ['impugnata', 'pronta', 'zaino'],
  arma_distanza: ['impugnata', 'pronta', 'zaino'],
  scudo: ['imbracciato', 'pronta', 'zaino'],
  armatura: ['indossata', 'zaino'],
  // Armamenti §7.11.2, §7.23 (sottocategoria delle armature, richiesta di Davide del 02/10): montato su
  // un'armatura compatibile («in uso»), indossato da solo se la voce lo consente (indossabile_da_solo,
  // regole.json → rinforzi), nello zaino
  rinforzo: ['in_uso', 'indossata', 'zaino'],
  // Armamenti §7.21.1: un solo elmetto indossato; indossarlo o toglierlo costa 1 AzP
  elmetto: ['indossata', 'zaino'],
  accessorio: ['in_uso', 'zaino'],
  munizioni: [],
  sanitario: [],
  // Magia sez. 6: il contenitore deve essere trasportato per alimentare un lancio
  artefatto: ['trasportato', 'zaino'],
  // Equipaggiamento §7.1: l'impianto installato è parte del corpo; posseduto e non installato, nello zaino
  // (installare e togliere: cambi di stato fatti a mano, docs/ricognizione-cibernetica.md H3)
  impianto: ['installato', 'zaino'],
  altro: [],
};

// docs/layout-sd.md, «Inventario»: il deposito comune vale per ogni tipo. L'oggetto resta del
// personaggio, ma fuori dal carico, senza effetti e non disponibile al tavolo (munizioni, applicazioni).
export const STATO_DEPOSITO = 'deposito';

export const NOMI_STATI = {
  deposito: 'Deposito comune',
  impugnata: 'Impugnata',
  pronta: 'Addosso (pronta)',
  zaino: 'Nello zaino',
  imbracciato: 'Imbracciato',
  indossata: 'Indossata',
  in_uso: 'In uso / montato',
  trasportato: 'Trasportato',
  installato: 'Installato',
};

const ATTIVI = new Set(['impugnata', 'imbracciato', 'indossata', 'in_uso', 'installato']);
// stati degli oggetti senza stati propri (altro, sanitario, munizioni) quando hanno effetti sui VA
const STATI_CON_EFFETTI = ['in_uso', 'zaino'];
export const AMBITI_EFFETTO = ['generale', 'situazionale', 'uso_specifico'];
export const NOMI_AMBITI = { generale: 'sempre', situazionale: 'condizione da attivare al tavolo', uso_specifico: 'solo per un uso' };

/** Stati ammessi per un oggetto: quelli del tipo, oppure In uso / Nello zaino se ha effetti. */
/** Le proprietà di una voce come la vista le mostra: il grado della voce al posto del marcatore (lotto 254). */
const proprietaDaMostrare = (d) => (d?.proprieta ?? []).map((p) => (typeof p.testo === 'string' ? { ...p, testo: testoProprieta(p) } : p));

export function statiPer(tipo, effetti = []) {
  const s = STATI[tipo] ?? [];
  return s.length || !effetti.length ? s : STATI_CON_EFFETTI;
}

/**
 * Scelte del controllo di stato dell'Inventario per una voce risolta: gli stati del tipo (null = «Con
 * sé» per i tipi senza stati) più il deposito comune.
 */
export function statiInventario(r) {
  return [...(r.stati.length ? r.stati : [null]), STATO_DEPOSITO];
}

/** true se la voce è nel deposito comune. */
export const inDeposito = (voce) => voce?.stato === STATO_DEPOSITO;

const NOMI_SALVEZZE = { tempra: 'Tempra', riflessi: 'Riflessi', volonta: 'Volontà', magia: 'Magia' };
const segnoEff = (n) => `${n > 0 ? '+' : '−'}${Math.abs(n)}`;
const ATTACCHI_TESTO = { tutti: 'alle Prove per colpire', ravvicinati: 'agli attacchi ravvicinati', distanza: 'agli attacchi a distanza' };

/** «+2 VA a Percezione (solo per tracce)», «+1 VA a Oratoria (con la condizione)», «Contromisura Concussivo 1». */
export function testoEffettoOggetto(e) {
  const tipo = e.tipo ?? 'va';
  if (tipo === 'attacco') return `${segnoEff(e.valore)} VA ${ATTACCHI_TESTO[e.attacchi] ?? ''}`.trim();
  if (tipo === 'danno') return `${segnoEff(e.valore)} danno ${ATTACCHI_TESTO[e.attacchi] ?? ''}`.trim();
  if (tipo === 'iniziativa') return `${segnoEff(e.valore)} Iniziativa`;
  if (tipo === 'movimento') return `${segnoEff(e.valore)} Q al Movimento`;
  if (tipo === 'salvezza') return `${segnoEff(e.valore)} alla PS ${e.salvezza ? NOMI_SALVEZZE[e.salvezza] ?? e.salvezza : 'già prevista'} (solo ${e.uso})`;
  if (tipo === 'caratteristica') return `${segnoEff(e.valore)} alla Prova di ${e.caratteristiche.join(' o ')} (solo ${e.uso})`;
  if (tipo === 'contromisura') return `Contromisura ${e.effetto} ${e.valore}`;
  if (tipo === 'ar_contro') return `${segnoEff(e.valore)} AR contro ${e.contro}`;
  if (tipo === 'riduzione_stato') return `riduce di ${e.valore} la penalità di ${e.stato[0].toUpperCase()}${e.stato.slice(1)}${e.ambito === 'situazionale' ? ' (con la condizione attiva)' : ''}`;
  if (tipo === 'movimento_armatura') return `riduce di ${e.valore} Q la penalità MOV di armatura e scudo`;
  if (tipo === 'ar') return `${segnoEff(e.valore)} AR${e.magica ? ` (di cui ${e.magica} magica)` : ''}${e.ambito === 'situazionale' ? ' (con la condizione attiva)' : ''}`;
  const v = `${e.valore > 0 ? '+' : '−'}${Math.abs(e.valore)} VA ${/^[aA]/.test(e.abilita) ? 'ad' : 'a'} ${e.abilita}`;
  if (e.ambito === 'uso_specifico') return `${v} (solo per ${e.uso})`;
  if (e.ambito === 'situazionale') return `${v} (con la condizione attiva)`;
  return v;
}

/**
 * Rapporto di Convertire Potere e della ricarica dei contenitori di Chroma (Magia sez. 6; Giocatore
 * §3.9.5; regole.json → chroma.conversione): ordinario 3:1, ridotto per ciascun Talento posseduto fra
 * quelli elencati (Ricarica Efficiente, Conversione Migliorata: 2:1, entrambi 1:1); il Bianco resta
 * 2:1 (rapporti_fissi). Serve l'Addestramento Taumaturgo. Con «Bonus dei Talenti» spento, il
 * rapporto ordinario.
 * Prelievo dal Bianco (Magia sez. 6; A.20, confermata l'08/10/2026): PM da un contenitore Bianco sintonizzato alla
 * riserva personale, al rapporto fisso del colore; basta l'accesso alla magia (Addestramento Taumaturgo, Gradi
 * taumaturgici o Talenti come Usufruitore di Magia), non basta essere coscienti (chroma.conversione.prelievo).
 * @returns {{ rapporto, talenti: string[], fissi: {colore: n}, disponibile: boolean, addestramento,
 *   prelievo: { colori: string[], rapporto: {colore: n}, disponibile: boolean } | null } | null}
 */
export function rapportoConversione(scheda, dati) {
  const cv = dati.regole.chroma?.conversione;
  if (!cv) return null;
  const nomeLibero = new Map((dati.talenti_liberi?.talenti ?? []).map((t) => [t.id, t.nome]));
  const posseduti = new Set([
    ...(scheda?.talentiLiberi ?? []).map((t) => nomeLibero.get(t.id) ?? t.nome),
    ...(scheda?.classi ?? []).flatMap((c) => (c.talenti ?? []).map((t) => t.nome)),
  ]);
  const talenti = scheda?.bonusTalenti === false ? [] : cv.talenti_riduzione.filter((n) => posseduti.has(n));
  const addestramento = typeof scheda?.addestramento === 'string' ? scheda.addestramento : scheda?.addestramento?.nome ?? null;
  return {
    rapporto: cv.rapporto_per_talenti[talenti.length], talenti, fissi: cv.rapporti_fissi ?? {},
    disponibile: addestramento === cv.addestramento_richiesto, addestramento: cv.addestramento_richiesto,
    prelievo: cv.prelievo ? {
      colori: cv.prelievo.colori,
      rapporto: Object.fromEntries(cv.prelievo.colori.map((c) => [c, cv.rapporti_fissi?.[c] ?? cv.rapporto_ordinario])),
      disponibile: cv.prelievo.richiede === 'accesso_magia' ? accessoMagia(scheda) : false,
    } : null,
  };
}

/**
 * Accesso alla magia della scheda calcolata (Magia sez. 1; src/avanzamento.js → quote degli incantesimi): Addestramento
 * Taumaturgo, Gradi taumaturgici o Talenti con accessoMagia. La scala della Prova di Potere c'è solo con l'accesso.
 */
export function accessoMagia(scheda) {
  return !!scheda?.incantesimi?.scalaPotere;
}

/** Effetti di un personaggio personalizzato, ripuliti (l'Abilità si controlla al calcolo). */
export function normalizzaEffetti(lista) {
  if (!Array.isArray(lista)) return [];
  return lista.filter(isOggetto).map((e) => {
    const x = {
      abilita: testo(e.abilita).trim(),
      valore: Number.isInteger(e.valore) ? e.valore : 0,
      ambito: AMBITI_EFFETTO.includes(e.ambito) ? e.ambito : 'generale',
    };
    if (x.ambito === 'uso_specifico') x.uso = testo(e.uso).trim().slice(0, 40) || 'uso indicato';
    // lotto 254 (rif. 07): la condizione si legge col grado della voce, non col marcatore «+X»
    if (testo(condizioneEffetto(e)).trim()) x.condizione = testo(condizioneEffetto(e)).trim().slice(0, 300);
    return x;
  }).filter((e) => e.abilita && e.valore);
}
const isOggetto = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const testo = (v) => (typeof v === 'string' ? v : '');
const normalizzaTesto = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// ---------------------------------------------------------------------------
// Catalogo

/**
 * Catalogo piatto degli oggetti di tutti i file elencati in data/equipaggiamento/index.json.
 * Ogni oggetto riceve `rif` ("<file>:<id>") e un riferimento alle tabelle del suo file.
 */
/**
 * L'edizione del manuale da cui viene il file del catalogo in cui sta questa voce.
 *
 * Lotto 206: il `rif` di una voce è `"<file>:<id>"`, e ogni file del catalogo dichiara il suo `versione_manuale`
 * (quarto principio). Così l'edizione corrente con cui confrontare la provenienza per campo si **legge dai dati**
 * e non si scrive in un modulo: un numero di edizione dentro il codice è un posto in più in cui restare indietro
 * in silenzio (nona regola, lotto 191).
 */
export function edizioneDelFile(rif, dati) {
  const id = String(rif ?? '').split(':')[0];
  if (!id) return null;
  return dati?.equipaggiamento?.file?.[id]?.versione_manuale ?? null;
}

/** Legenda delle modalità di fuoco (§7.7) raccolta dai file del catalogo. */
export function legendaModalita(dati) {
  const out = {};
  for (const f of Object.values(dati?.equipaggiamento?.file ?? {})) Object.assign(out, f.modalita ?? {});
  return out;
}

/** Regole di sintonizzazione (§7.10) dal file del catalogo che le definisce. */
export function regoleSintonizzazione(dati) {
  for (const f of Object.values(dati?.equipaggiamento?.file ?? {})) if (f.sintonizzazione) return f.sintonizzazione;
  return null;
}

/**
 * Dati di Artefatto di un oggetto del catalogo (§7.5, §7.10): il campo «artefatto» dell'oggetto
 * oppure la riga di «artefatti_catalogo» di un altro file (profili con riserva mistica).
 */
export function infoArtefatto(def, dati) {
  if (!def) return null;
  if (def.artefatto) return def.artefatto;
  for (const f of Object.values(dati?.equipaggiamento?.file ?? {})) {
    const a = (f.artefatti_catalogo ?? []).find((x) => x.rif === def.rif);
    if (a) return a;
  }
  return null;
}

/**
 * Dati di Artefatto di una voce risolta: dal catalogo (infoArtefatto) oppure dall'oggetto
 * personalizzato di tipo «artefatto» (§7.5: «qualunque forma e materiale»). Il costo di
 * sintonizzazione si ricava dalla potenza (§7.10); energia e capacita_pm ne fanno un contenitore.
 */
export function infoArtefattoVoce(r, dati) {
  // A.291 (lotto 225): una Pietra di Luna intera è neutra finché non ha un colore, poi funziona come una Batteria di quel colore
  if (r.def?.pietra_di_luna) return infoPietra(r.def, r.voce, dati);
  if (r.def) return infoArtefatto(r.def, dati);
  const p = r.voce?.personalizzato;
  // Magia §27: Consumabile creato dal giocatore («Crea consumabile», src/consumabili-mistici.js)
  if (p?.tipo === 'artefatto' && p.consumabile) return consumabileCreato(p.consumabile, dati);
  if (!p || p.tipo !== 'artefatto' || !p.potenza) return null;
  const rs = regoleSintonizzazione(dati);
  if (!Number.isInteger(rs?.potenze?.[p.potenza])) return null;
  // Armamenti §7.10 (01/10 sera): «Un Artefatto con sole proprietà passive ha SnT 0, qualunque sia la sua potenza»
  if (p.solo_passive) return { tipologia: 'Accessori', potenza: p.potenza, sintonizzazione: rs.solo_passive?.snt ?? 0, sintonizzabile: false, proprieta_attive: false };
  const costo = rs.potenze[p.potenza];
  // Magia §24.2: un incantesimo infuso è una proprietà attiva; la riserva, se c'è, è integrata e alimenta solo l'Artefatto (A.18)
  const infuso = p.infuso && typeof p.infuso.incantesimo === 'string' && Number.isInteger(p.infuso.livello) ? { incantesimo: p.infuso.incantesimo, livello: p.infuso.livello } : null;
  if (infuso) {
    // Magia §26.2: tipo di riserva e alimentazione scelti nel progetto (predefiniti: Cariche, Esclusiva)
    const riserva = p.energia && Number.isInteger(p.capacita_pm) ? { energia: p.energia, capacita_pm: p.capacita_pm, integrato: true,
      ...(p.riserva ? { riserva: p.riserva } : {}), ...(p.alimentazione ? { alimentazione: p.alimentazione } : {}) } : undefined;
    return { tipologia: 'Accessori', potenza: p.potenza, sintonizzazione: costo, sintonizzabile: true, proprieta_attive: true, infuso, ...(riserva ? { contenitore: riserva } : {}) };
  }
  const contenitore = p.energia && Number.isInteger(p.capacita_pm) ? { energia: p.energia, capacita_pm: p.capacita_pm } : undefined;
  return { tipologia: contenitore ? 'Batterie e contenitori' : 'Accessori', potenza: p.potenza, sintonizzazione: costo, sintonizzabile: true, proprieta_attive: true, ...(contenitore ? { contenitore } : {}) };
}

// numero in testa a un testo («6», «9 PM»), come src/lancio.js
const numeroIn = (v) => { const n = parseInt(String(v ?? '').replace(/[^\d]/g, ''), 10); return Number.isFinite(n) ? n : null; };

/**
 * Attivazione di un Consumabile dal tempo di esecuzione dell'Incantesimo infuso (Magia §27.1: «Restano quelli
 * dell’Incantesimo infuso il tempo di esecuzione…»): «1 AP» → 1 AzP; minuti e ore; le procedure fuori dal combattimento
 * restano in parole. Rigenerazione (Rituale della sez. 25) ha le ore della sua tabella.
 */
export function attivazioneDaIncantesimo(inc, livello) {
  const pr = inc?.meccanica?.procedura_rituale?.versioni?.find((x) => x.livello === livello);
  if (pr?.ore) return { ore: pr.ore, testo: `${pr.ore} ore continuative` };
  const t = (/^Lancio:\s*([^;.]*)/.exec(inc?.lancio ?? '')?.[1] ?? '').trim();
  const fuori = /fuori dal combattimento/i.test(t) ? { fuori_combattimento: true } : {};
  let m = /^(\d+)\s*AP\b/.exec(t);
  if (m) return { azp: Number(m[1]), testo: `${m[1]} AzP` };
  m = /^(\d+)\s*minut/.exec(t);
  if (m) return { minuti: Number(m[1]), testo: `${m[1]} minut${m[1] === '1' ? 'o' : 'i'}`, ...fuori };
  m = /^(\d+)\s*or[ae]\b/.exec(t);
  if (m) return { ore: Number(m[1]), testo: `${m[1]} or${m[1] === '1' ? 'a' : 'e'}`, ...fuori };
  return { testo: t || 'secondo la scheda', ...fuori, fuori_combattimento: true };
}

/**
 * Dati di Artefatto di un Consumabile creato (Magia §27): Grado della versione (§24.2, tabella di artefatti.json →
 * consumabili.gradi), PM sigillati = costo base della versione, Chroma della macrofamiglia (regole.json → chroma.colori,
 * il colore che alimenta solo quella), attivazione dall'Incantesimo, effetto dalla scheda. null se mancano i dati.
 */
export function consumabileCreato(c, dati) {
  const R = dati?.equipaggiamento?.file?.artefatti?.consumabili;
  const inc = (dati?.incantesimi?.incantesimi ?? []).find((i) => i.nome === c?.incantesimo);
  const riga = (inc?.versioni ?? []).find((v) => numeroIn(v.Livello ?? v['Livello e PM']) === c?.livello);
  const g = (R?.gradi ?? []).find((x) => c?.livello >= x.livelli[0] && c?.livello <= x.livelli[1]);
  if (!R || !inc || !riga || !g) return null;
  const pr = inc.meccanica?.procedura_rituale?.versioni?.find((x) => x.livello === c.livello);
  const pm = pr?.pm ?? numeroIn(riga.PM ?? riga['Livello e PM']) ?? c.livello;
  const energia = Object.entries(dati.regole?.chroma?.colori ?? {}).find(([, x]) => x.macrofamiglie?.length === 1 && x.macrofamiglie[0] === inc.macrofamiglia)?.[0] ?? null;
  const versione = Object.entries(riga).filter(([k]) => !['Livello', 'PM', 'Livello e PM'].includes(k)).map(([k, v]) => `${k} ${v}`).join(' · ');
  return {
    tipologia: 'Consumabili', sintonizzazione: R.snt, sintonizzabile: false, proprieta_attive: true, creato: true,
    consumabile: {
      grado: g.grado, incantesimo: inc.nome, livello: c.livello, pm_sigillati: pm, energia,
      attivazione: attivazioneDaIncantesimo(inc, c.livello), scheda: inc.scheda,
      effetto: `${inc.descrizione}${versione ? ` Versione ${c.livello}: ${versione}.` : ''} Riferimento: scheda ${inc.scheda}.`,
      supporto: c.supporto ?? 'pergamena', ...(c.magistrale ? { magistrale: true } : {}),
    },
  };
}

/** Colori del Chroma (regole.json → chroma.colori), con il loro nome. */
export function coloriChroma(dati) {
  return dati?.regole?.chroma?.colori ?? {};
}

/**
 * Contenitori di Chroma della lista (Magia sez. 6; Armamenti §7.5, §7.5.1): uno per voce, con
 * energia, capacità, macrofamiglie alimentate, sintonizzazione e trasporto. I contenitori
 * «integrati» sono la riserva di un oggetto (Bordone Templare, Scudo delle Guardie Sacre…): hanno
 * lo stesso uid dell'oggetto e un solo costo di sintonizzazione, quello dell'oggetto.
 */
/**
 * Riserve dei NEC da segnare al tavolo (Equipaggiamento 0.22, §5.4; regole.json → nec): come i PM dei contenitori di
 * Chroma ma in cariche. Un solo contatore per riserva (§5.4.2):
 * - NEC, pacchi, CEC, MEC e BEC del catalogo (nec.json, capacita_cariche): le cariche × la quantità. La chiave è «uid#c»;
 *   `chiaviPrima` sono le chiavi di prima, quando la riserva si segnava in Lx («uid») o in UE («uid#ue»): se il file ha
 *   solo quelle, la riserva è «da convertire» (A.193) e la scheda non mostra un numero. Le celle e i pacchi delle armi
 *   sono colpi, cariche o getti delle munizioni, non una riserva a parte;
 * - apparecchi con un NEC compreso (campo «alimentazione»): cariche, usi o ore della scheda, una riserva per componente.
 *   Con `unita_precedente` (verricello, utensile, tuta e riparo: prima in ore) la chiave è «base#c» e quella di prima è
 *   «da convertire». L'elettronica ordinaria («ordinaria: true», §5.4.3) e le alimentazioni «esterne» (postazioni,
 *   laboratorio: conta la CEC che le alimenta, voce a sé) non hanno contatore.
 * `provenienza`: { totale, righe } come i valori calcolati (src/provenienza.js), per il tooltip.
 * @returns {{ chiave, chiaveLx?, chiaviPrima?, uid, nome, unita, massimo, passi: number[], nec: string|null, colore?, formato?, provenienza }[]}
 */
/**
 * Capacità di prima dell'oggetto (A.193), per convertire una riserva salvata in Lx, in UE o in ore: dalla scheda nuova
 * (`nec.precedente`) o dalla voce uscita dal catalogo (index.json → rif_sostituiti[rif_prima].precedente). Con `incerto`
 * (i Moduli, A.217 aperta) il profilo nuovo non è certo e la riserva resta «da convertire».
 */
function precedenteDi(v, d, dati) {
  const uscita = v.rif_prima ? dati?.equipaggiamento?.indice?.rif_sostituiti?.[v.rif_prima]?.precedente : null;
  return uscita ?? d.nec?.precedente ?? null;
}

export function riserveNec(voci, dati) {
  const R = dati?.regole?.nec;
  if (!R) return [];
  const cat = catalogo(dati);
  const passi = R.passi_tavolo ?? {};
  const par = (p) => (String(p).startsWith('§') ? `Equipaggiamento ${p}` : p);
  const out = [];
  for (const v of voci ?? []) {
    const r = risolvi(v, cat);
    if (r.fuoriCatalogo || !r.def) continue;
    const d = r.def;
    if (d.nec) {
      const q = Math.max(1, Number.isInteger(v.quantita) ? v.quantita : 1);
      // elettronica ordinaria: nessun contatore (§5.4.3)
      if (d.nec.uso === 'elettronica_ordinaria') continue;
      if (Number.isInteger(d.nec.capacita_cariche)) {
        // §5.4.4: NEC da 1/3/5/10 cariche, pacchi da 20 e 30, CEC, MEC e BEC da 10 cariche
        const massimo = d.nec.capacita_cariche * q;
        const sigla = R.colori?.[d.nec.colore]?.sigla ?? '';
        const prec = precedenteDi(v, d, dati);
        const precedenti = prec && !prec.incerto
          ? Object.fromEntries([[r.uid, prec.lx], [`${r.uid}#ue`, prec.ue]].filter(([, n]) => Number.isFinite(n) && n > 0).map(([k, n]) => [k, n * q])) : null;
        out.push({
          ...(precedenti && Object.keys(precedenti).length ? { precedenti } : {}),
          chiave: `${r.uid}#c`, chiaveLx: r.uid, chiaviPrima: [r.uid, `${r.uid}#ue`], uid: r.uid, nome: r.nome, unita: 'cariche', massimo, nec: d.rif,
          colore: d.nec.colore, formato: d.nec.formato, passi: passi.cariche ?? [1],
          provenienza: { totale: `${massimo} cariche`, righe: [{ fonte: q > 1 ? `${d.nome} ×${q}` : d.nome, valore: `${d.nec.capacita_cariche} cariche`, nota: `${sigla ? `${sigla}: ` : ''}${R.colori?.[d.nec.colore]?.impieghi ?? ''} (${par(d.paragrafo)})`.trim() }] },
        });
      }
      continue;
    }
    // un'alimentazione o più (postazioni medicochirurgiche: Rosso per le operazioni, Verdi per la degenza, §6.8)
    const alimentazioni = Array.isArray(d.alimentazione) ? d.alimentazione : d.alimentazione ? [d.alimentazione] : [];
    alimentazioni.forEach((a, j) => {
      // §5.4.3: «non richiedono conteggi energetici»; esterna: conta la CEC che la alimenta
      if (a.esterna || a.ordinaria) return;
      const fonte = `${a.moduli > 1 ? `${a.moduli} × ` : ''}${a.nec ? cat.perRif.get(a.nec)?.nome ?? a.nec : a.descrizione}`;
      const base = j ? `${r.uid}#a${j}` : r.uid;
      const nomeBase = alimentazioni.length > 1 ? `${r.nome} (${a.unita_usi ?? 'ore'})` : r.nome;
      const usi = a.usi !== undefined;
      const massimo = usi ? a.usi : a.autonomia_ore;
      const unita = usi ? a.unita_usi : 'ore';
      // prima in ore, ora in cariche: chiave nuova, la riserva salvata in ore resta «da convertire» (A.193)
      const convertita = !!a.unita_precedente;
      const riga = { fonte, valore: `${massimo} ${unita}`, nota: `contatore della scheda (${par(a.paragrafo)})` };
      (a.componenti ?? [null]).forEach((comp, i) => {
        const chiaveBase = comp ? `${base}#${i}` : base;
        out.push({
          chiave: convertita ? `${chiaveBase}#c` : chiaveBase, ...(convertita ? { chiaviPrima: [chiaveBase] } : {}),
          ...(convertita && Number.isFinite(a.precedente?.ore) && a.precedente.ore > 0 ? { precedenti: { [chiaveBase]: a.precedente.ore } } : {}), uid: r.uid, nome: comp ? `${nomeBase} (${comp})` : nomeBase, unita, massimo, nec: a.nec,
          passi: usi ? (convertita ? passi.cariche ?? [1] : passi.usi ?? [1]) : passi.ore ?? [1, 5],
          provenienza: { totale: `${massimo} ${unita}`, righe: [comp ? { ...riga, fonte: `${fonte}, ${comp}` } : riga] },
        });
      });
    });
  }
  return out;
}

/**
 * Il NEC di un oggetto che non si conta (Equipaggiamento 0.22, §5.4.3), come informazione per l'Inventario e la stampa:
 * «NEC Verde 1 compreso · elettronica ordinaria, senza conteggio (§5.4.3)». null se l'oggetto non ha un NEC da
 * descrivere, o se il NEC si conta.
 * @returns {{ testo: string, nec: string|null }|null}
 */
export function infoNecSenzaConteggio(voce, dati) {
  const R = dati?.regole?.nec;
  if (!R) return null;
  const cat = catalogo(dati);
  const r = risolvi(voce, cat);
  if (r.fuoriCatalogo || !r.def) return null;
  const d = r.def;
  if (d.nec?.uso === 'elettronica_ordinaria') return { testo: R.elettronica_ordinaria?.in_scheda ?? 'elettronica ordinaria, senza conteggio', nec: d.rif };
  const a = Array.isArray(d.alimentazione) ? null : d.alimentazione;
  if (a?.ordinaria) return { testo: `${a.nec ? cat.perRif.get(a.nec)?.nome ?? a.nec : 'NEC'} compreso · ${R.elettronica_ordinaria?.in_scheda?.replace(/^NEC compreso · /, '') ?? 'senza conteggio'}`, nec: a.nec };
  return null;
}

/**
 * Promemoria delle cure di un oggetto sanitario (campo «cura», Equipaggiamento 0.5 cap. 6; Giocatore
 * §5.16): una frase con i numeri, per tooltip, Inventario e stampa. Nessun tiro: i dadi si tirano al tavolo.
 * @returns {string|null}
 */
export function testoCura(c) {
  if (!c) return null;
  const parti = [];
  if (c.sanguinamento === 'sospende') parti.push(`sospende il Sanguinamento per ${c.round} Round`);
  if (c.sanguinamento === 'arresta') parti.push('arresta il Sanguinamento');
  if (c.pv) parti.push(`recupera ${c.pv} PV fino al massimo${c.senza_sanguinamento ? ', solo senza Sanguinamento attivo (anche durante una sospensione)' : ''}`);
  if (c.ferita_stati) parti.push(`riduce la Ferita di ${c.ferita_stati === 1 ? 'uno stato' : `${c.ferita_stati} stati`}${c.durate ? ` in ${c.durate.map((x) => `${x.minuti}′ da ${x.stato}`).join(', ')}` : ''}`);
  if (c.procedure) parti.push(c.procedure.map((p) => `${p.nome} (${p.tempo}): ${p.effetto.replace(/\.$/, '')}`).join('; '));
  if (c.degenza_giorni_per_stato) parti.push(`degenza: uno stato di Ferita ogni ${c.degenza_giorni_per_stato} giorni`);
  if (c.intervallo_ore) parti.push(`una dose ogni ${c.intervallo_ore} ore`);
  if (c.tentativo_settimanale === false) parti.push('non consuma il tentativo ogni sette giorni');
  if (c.tentativo_settimanale === true) parti.push('un tentativo ogni sette giorni, condiviso con Intervento Mirato e Terapia Intensiva');
  if (c.azp) parti.push(`${c.azp} AzP${c.prova === false ? ', senza Prova' : ''}`);
  else if (c.prova === false) parti.push('senza Prova');
  if (!parti.length) return null;
  const t = parti.join('; ');
  return `${t[0].toUpperCase()}${t.slice(1)} (${c.fonte.startsWith('§') ? `Equipaggiamento ${c.fonte}` : c.fonte}).`;
}

/** Prova medica di una postazione medicochirurgica (§6.8.1): «Medicina dell’operatore +3» o «IA con VA 12». */
export function testoProvaPostazione(p) {
  if (!p?.prova) return null;
  return p.prova.tipo === 'ia' ? `IA con VA ${p.prova.va} (oppure, a scelta, Medicina dell’operatore +3)` : `Medicina dell’operatore +${p.prova.bonus} strumenti`;
}

export function contenitori(voci, dati) {
  const cat = catalogo(dati);
  return contenitoriRisolti((voci ?? []).map((v) => risolvi(v, cat)), dati);
}

/** L'unità di una riserva: 'CM' (Cariche Mistiche, dedicate all'oggetto) o 'PM' (Batterie). Revisione del 02/11/2026. */
export const unitaRiserva = (c) => (Number.isInteger(c?.capacita_cm) ? 'CM' : 'PM');

function contenitoriRisolti(oggetti, dati) {
  const colori = coloriChroma(dati);
  const rs = regoleSintonizzazione(dati);
  const out = [];
  for (const r of oggetti) {
    if (r.fuoriCatalogo) continue;
    const a = infoArtefattoVoce(r, dati);
    const c = a?.contenitore;
    if (!c) continue;
    const colore = colori[c.energia] ?? {};
    out.push({
      uid: r.uid, nome: r.nome, tipo: r.tipo, integrato: !!c.integrato,
      // Magia §26.2: Batteria (fonte anche per il personaggio) o Cariche (solo l'oggetto); proprietà Esclusive o Universali
      riserva: tipoRiserva(c, dati), alimentazione: alimentazioneRiserva(c, dati), fontePg: fontePerPg(c, dati),
      energia: c.energia, energiaNome: colore.energia ?? null, macrofamiglie: colore.macrofamiglie ?? [], regoleRimandate: !!colore.regole_rimandate,
      // revisione «Cariche Mistiche» (02/11/2026, lotto 171): le riserve dedicate agli effetti dell'oggetto sono in CM, le
      // Batterie in PM; `precedente` è la capacità in PM di prima, per convertire una volta sola i salvataggi (A.193)
      unita: unitaRiserva(c), capacita: Number.isInteger(c.capacita_cm) ? c.capacita_cm : c.capacita_pm,
      ...(Number.isInteger(c.capacita_cm) && Number.isInteger(c.precedente?.capacita_pm) ? { precedentePm: c.precedente.capacita_pm } : {}),
      potenza: a.potenza, costo: a.sintonizzazione,
      // A.59: il deposito non interrompe la Sintonizzazione (artefatti.json → sintonizzazione.deposito); una batteria
      // depositata non alimenta comunque, perché non è trasportata (sotto)
      sintonizzato: r.voce.sintonizzato === true && !(r.deposito && rs?.deposito?.interrompe !== false),
      // E&L 2 (A.19): PM di un contenitore trovato, impostati dal giocatore; null = acquistato, pieno
      pmIniziali: !c.integrato && Number.isInteger(r.voce.pm_iniziali) ? Math.min(r.voce.pm_iniziali, c.capacita_pm) : null,
      stato: r.voce.stato,
      // un contenitore a sé è trasportato nello stato omonimo; uno integrato segue l'oggetto
      trasportato: c.integrato ? ['impugnata', 'imbracciato', 'pronta', 'indossata', 'in_uso', 'trasportato'].includes(r.voce.stato) : r.voce.stato === 'trasportato',
      // Magia §26.5: Scheggia instabile, SnT 0, senza sintonizzazione; §26.4: Batteria Matrice, con la Matrice d'origine sulla voce
      scheggia: !!a.scheggia, matrice: c.matrice ? { origine: typeof r.voce.matrice === 'string' && r.voce.matrice.trim() ? r.voce.matrice.trim() : null } : null,
      personalizzato: r.personalizzato,
    });
  }
  return out;
}

/**
 * Oggetti con applicazioni da contare in modalità tavolo (kit di pronto soccorso, Spray, set
 * chirurgici, §7.19): uid → { nome, capacita (applicazioni × quantità), unita, ricarica }.
 */
export function consumabili(voci, dati) {
  const cat = catalogo(dati);
  const out = [];
  for (const r of (voci ?? []).map((v) => risolvi(v, cat))) {
    if (r.deposito) continue; // nel deposito comune non si usa al tavolo
    if (r.def?.applicazioni) {
      out.push({ uid: r.uid, nome: r.nome, capacita: r.def.applicazioni * (r.voce.quantita ?? 1), unita: r.def.nome_applicazioni ?? 'applicazioni', ricarica: r.def.ricarica ?? null, gruppo: 'sanitario', effettoBreve: r.def.effetto_breve ?? null });
    }
    // le riserve di PM degli Artefatti sono contenitori di Chroma: vedi contenitori()
  }
  return out;
}

/**
 * Capacità del caricatore di ogni arma della lista (uid → numero o null), per il contatore munizioni
 * della modalità tavolo, più le applicazioni dei consumabili sanitari. Le riserve di PM (Chroma
 * integrato, §7.5.1) non sono caricatori: non si ricaricano sostituendo la cella, ma solo
 * convertendo PM (Magia sez. 6). Stanno in contenitori().
 */
/** Una granata da lancio che è anche munizione dei lanciagranate (Armamenti §7.20.3: «esplosivo», «compatibile_con»). */
export const eGranata = (o) => o?.tipo === 'arma_distanza' && !!o?.esplosivo && Array.isArray(o?.compatibile_con);

/**
 * Munizione caricata in un lanciatore (§7.20.3: «Con lanciagranate si usano Abilità, VA, FOR, gittata, INC, CC e
 * modalità dell'arma; la granata stabilisce danno, AC, RS e proprietà»): sul profilo d'attacco `w` imposta
 * munizione (danno, AC, RS, proprietà), danno con i bonus fissi del profilo e AC. `mun`: { nome, danno, ac,
 * rs_q, proprieta } (una granata della lista o la munizione di riferimento del §7.8). Modifica `w`.
 */
export function applicaMunizione(w, mun) {
  if (!w?.dannoDaMunizione || !mun) return w;
  w.munizioneRiferimento = mun;
  const f = mun.danno ? aggiungiDanno(mun.danno, w.bonusDannoMunizione ?? 0) : null;
  w.danno = f ? { una_mano: f, due_mani: f } : null;
  w.ac = mun.ac ?? null;
  return w;
}

/**
 * Granate della carica di partenza di un lanciatore che tornano nell'Inventario (src/sessione.js →
 * granateDiPartenza): si aggiungono alla prima voce di quella munizione (non nel deposito), altrimenti a una voce
 * nuova con `uidNuovo`. Restituisce la lista nuova.
 */
export function restituisciGranate(voci, { rif, quantita }, uidNuovo, dati) {
  const lista = normalizzaEquipaggiamento(voci);
  const i = lista.findIndex((v) => v.rif === rif && v.stato !== STATO_DEPOSITO);
  if (i >= 0) return lista.map((v, j) => (j === i ? { ...v, quantita: (Number.isInteger(v.quantita) ? v.quantita : 1) + quantita } : v));
  const def = catalogo(dati).perRif.get(rif);
  return [...lista, { uid: uidNuovo, rif, stato: statoIniziale(def?.tipo, lista, dati), quantita, note: '' }];
}

/**
 * Granate da lancio della lista (§7.20.3): uid → quantità della voce. Non hanno caricatore: un lancio a mano
 * consuma una granata della voce (sessione → scorte), come una ricarica di un lanciagranate.
 */
export function granateDaLancio(voci, dati) {
  const cat = catalogo(dati);
  const out = {};
  for (const v of voci ?? []) {
    const r = risolvi(v, cat);
    if (eGranata(r.def) && !r.deposito) out[v.uid] = Number.isInteger(v.quantita) ? v.quantita : 1;
  }
  return out;
}

export function caricatori(voci, dati) {
  const cat = catalogo(dati);
  const out = {};
  for (const v of voci ?? []) {
    const r = risolvi(v, cat);
    // armi a distanza (caricatore) e armi ravvicinate con cariche a cella (§7.1.4)
    const integrato = !!infoArtefatto(r.def, dati)?.contenitore?.integrato;
    // le granate da lancio non hanno caricatore (§7.20.3: si lanciano dalla quantità della voce)
    if (!integrato && !eGranata(r.def) && (r.tipo === 'arma_distanza' || (r.tipo === 'arma_ravvicinata' && r.def?.munizioni?.capacita))) out[v.uid] = r.def?.munizioni?.capacita ?? null;
    // §7.8: i moduli integrati hanno un'alimentazione separata dall'arma principale
    for (const m of moduliDi(r.def, cat)) out[`${v.uid}:${m.id}`] = m.munizioni?.capacita ?? null;
  }
  // §7.19: applicazioni dei kit e dei dispositivi sanitari, con lo stesso contatore
  for (const c of consumabili(voci, dati)) out[c.uid] = c.capacita;
  return out;
}

/** Moduli integrati (§7.8) dell'arma del catalogo `def`: oggetti con `modulo_di` uguale al suo rif. */
export function moduliDi(def, cat) {
  if (!def?.rif) return [];
  return cat.oggetti.filter((o) => o.modulo_di === def.rif);
}

/** Dati della munizione di riferimento di un lanciatore (§7.8, «Munizioni di riferimento dei lanciatori»). */
export function munizioneDiRiferimento(nome, dati) {
  if (!nome) return null;
  for (const f of Object.values(dati?.equipaggiamento?.file ?? {})) {
    const m = (f.munizioni_riferimento ?? []).find((x) => x.nome === nome);
    if (m) return m;
  }
  return null;
}

export function catalogo(dati) {
  const eq = dati?.equipaggiamento;
  const oggetti = [];
  for (const { id: fileId } of eq?.indice?.file ?? []) {
    const f = eq.file?.[fileId];
    for (const o of f?.oggetti ?? []) oggetti.push({ ...o, rif: `${fileId}:${o.id}`, file: fileId });
  }
  // oggetti della dotazione iniziale senza scheda di catalogo (§2.16): servono per gli effetti
  return { oggetti, perRif: new Map(oggetti.map((o) => [o.rif, o])), dotazione: dati?.dotazioni?.oggetti_dotazione ?? {} };
}

/** Voci per la cascata Tipo → Catalogo → Famiglia → Profilo: ogni livello solo ciò che esiste. */
export function opzioniCascata(dati, { tipo = null, catalogo: cat = null, famiglia = null, cataloghiRif = null } = {}) {
  // §7.8: il modulo integrato è compreso nell'arma; A.278: un profilo archiviato non si offre più (resta nel catalogo per chi lo ha)
  // lotto 254 (rif. 05 del collaudo, A.309): `non_elencata` è la terza di queste condizioni e dice una cosa diversa
  // dalle altre due — la voce **esiste** e si risolve (una scheda già scritta la cita, e porta il profilo di una
  // conversione), ma non si offre: le CyberArma offerte sono i cinque colori, non otto.
  const tutti = catalogo(dati).oggetti.filter((o) => !o.modulo_di && !o.archiviata && !o.non_elencata);
  const unici = (lista) => [...new Set(lista)];
  // «Aggiungi» di una categoria dell'Inventario (S32): solo gli oggetti dei suoi capitoli (prefisso del riferimento)
  const delCapitolo = (o) => !Array.isArray(cataloghiRif) || cataloghiRif.includes(String(o.rif).split(':')[0]);
  const perTipo = tipo ? tutti.filter((o) => o.tipo === tipo && delCapitolo(o)) : [];
  const perCatalogo = cat ? perTipo.filter((o) => o.catalogo === cat) : [];
  const perFamiglia = famiglia ? perCatalogo.filter((o) => o.famiglia === famiglia) : [];
  return {
    tipi: TIPI.filter((t) => tutti.some((o) => o.tipo === t)),
    cataloghi: unici(perTipo.map((o) => o.catalogo)),
    famiglie: unici(perCatalogo.map((o) => o.famiglia)),
    profili: perFamiglia,
  };
}

/** Ricerca per nome (anche fra i nomi alternativi), senza accenti né maiuscole. */
export function cercaNelCatalogo(dati, testoCercato, massimo = 12) {
  const q = normalizzaTesto(testoCercato.trim());
  if (q.length < 2) return [];
  return catalogo(dati).oggetti
    .filter((o) => !o.modulo_di && !o.archiviata && !o.non_elencata)
    .filter((o) => [o.nome, ...(o.nomi_alternativi ?? [])].some((n) => normalizzaTesto(n).includes(q)))
    .slice(0, massimo);
}

// ---------------------------------------------------------------------------
// Voci del personaggio

/**
 * Stato iniziale di una voce appena aggiunta: pronta per armi e scudi, indossata per armature se
 * nessuna lo è; «in uso» per gli oggetti senza stati propri che hanno effetti.
 */
export function statoIniziale(tipo, voci = [], dati = null, effetti = []) {
  const stati = statiPer(tipo, effetti);
  if (!stati.length) return null;
  if (tipo === 'armatura') {
    const giaIndossata = dati && voci.some((v) => v.stato === 'indossata' && risolvi(v, catalogo(dati)).tipo === 'armatura');
    return giaIndossata ? 'zaino' : 'indossata';
  }
  if (tipo === 'accessorio' || tipo === 'rinforzo') return 'zaino';
  return stati.includes('pronta') ? 'pronta' : stati[0];
}

/** Nome dell'oggetto che raccoglie il vecchio campo di testo libero (formato 4 e precedenti). */
export const NOME_TESTO_PRECEDENTE = 'Equipaggiamento (testo precedente)';

/** «Difensiva +2» → «Difensiva»: il valore compare già accanto all'etichetta nella scomposizione. */
const nomeProprieta = (p) => String(p.nome).replace(/\s*[+−-]?\s*\d+$/, '');

/**
 * Porta il campo `equipaggiamento` delle scelte alla forma attuale. Il vecchio campo di testo
 * diventa un unico oggetto personalizzato di tipo «altro» con quel testo nelle note.
 * @returns {object[]}
 */
export function normalizzaEquipaggiamento(valore) {
  if (typeof valore === 'string') {
    const t = valore.trim();
    return t ? [{ uid: 'e1', rif: null, personalizzato: { nome: NOME_TESTO_PRECEDENTE, tipo: 'altro' }, stato: null, quantita: 1, note: t }] : [];
  }
  if (!Array.isArray(valore)) return [];
  const usati = new Set();
  return valore.filter(isOggetto).map((v, i) => {
    let uid = typeof v.uid === 'string' && v.uid && !usati.has(v.uid) ? v.uid : `e${i + 1}`;
    while (usati.has(uid)) uid = `${uid}x`;
    usati.add(uid);
    const out = {
      uid,
      rif: typeof v.rif === 'string' && v.rif ? v.rif : null,
      stato: typeof v.stato === 'string' ? v.stato : null,
      quantita: Number.isInteger(v.quantita) && v.quantita >= 1 ? v.quantita : 1,
      note: testo(v.note),
      // voce di catalogo uscita e sostituita (index.json → rif_sostituiti): serve a convertire la riserva salvata (A.193)
      ...(typeof v.rif_prima === 'string' && v.rif_prima ? { rif_prima: v.rif_prima } : {}),
    };
    if (!out.rif) {
      const p = isOggetto(v.personalizzato) ? v.personalizzato : {};
      out.personalizzato = {
        nome: testo(p.nome).trim() || 'Oggetto personalizzato',
        tipo: TIPI.includes(p.tipo) ? p.tipo : 'altro',
        ...(testo(p.abilita) ? { abilita: p.abilita } : {}),
        ...(testo(p.danno) ? { danno: p.danno } : {}),
        ...(Number.isInteger(p.ar) && p.ar >= 0 ? { ar: p.ar } : {}),
        ...(testo(p.testo) ? { testo: testoProprieta(p) } : {}),
        // Artefatto personalizzato (§7.5, §7.10): potenza → costo di sintonizzazione; contenitore di Chroma
        ...(testo(p.potenza) ? { potenza: p.potenza } : {}),
        ...(p.solo_passive === true ? { solo_passive: true } : {}), // §7.10: SnT 0
        // Magia §27: Consumabile creato (Incantesimo, versione, supporto)
        ...(isOggetto(p.consumabile) && testo(p.consumabile.incantesimo) && Number.isInteger(p.consumabile.livello)
          ? { consumabile: { incantesimo: p.consumabile.incantesimo, livello: p.consumabile.livello, ...(testo(p.consumabile.supporto) ? { supporto: p.consumabile.supporto } : {}), ...(p.consumabile.magistrale === true ? { magistrale: true } : {}) } } : {}),
        // Magia §24.2, §25.4: incantesimo infuso (proprietà attiva), pagato dalla riserva integrata
        ...(isOggetto(p.infuso) && testo(p.infuso.incantesimo) && Number.isInteger(p.infuso.livello) ? { infuso: { incantesimo: p.infuso.incantesimo, livello: p.infuso.livello } } : {}),
        ...(testo(p.energia) ? { energia: p.energia } : {}),
        // Magia §26.2: riserva integrata Batteria o Cariche, proprietà Esclusiva o Universale
        ...(['batteria', 'cariche'].includes(p.riserva) ? { riserva: p.riserva } : {}),
        ...(['esclusiva', 'universale'].includes(p.alimentazione) ? { alimentazione: p.alimentazione } : {}),
        ...(Number.isInteger(p.capacita_pm) && p.capacita_pm >= 1 ? { capacita_pm: p.capacita_pm } : {}),
        // §1.6: peso in kg per unità, per il carico
        ...(typeof p.peso === 'number' && Number.isFinite(p.peso) && p.peso >= 0 ? { peso: Math.round(p.peso * 100) / 100 } : {}),
      };
      const effetti = normalizzaEffetti(p.effetti);
      if (effetti.length) out.personalizzato.effetti = effetti;
    }
    if (typeof v.montato_su === 'string' && v.montato_su) out.montato_su = v.montato_su;
    // A.60 (E&L del 05/10/2026): mano registrata per un'arma impugnata o uno scudo imbracciato; senza, l'ordine
    if (['destra', 'sinistra'].includes(v.mano)) out.mano = v.mano;
    if (v.sintonizzato === true) out.sintonizzato = true; // §7.10: scelta del giocatore
    // A.291: il colore scelto alla sintonizzazione di una Pietra di Luna intera (Rosso, Blu, Verde, Bianco); senza, la pietra è neutra
    // A.298 (lotto 228): la data dell'ultimo contatto è facoltativa e non si presume mai (nessuna data per le pietre già in gioco)
    if (isOggetto(v.pietra) && COLORI_PIETRA.includes(v.pietra.colore)) out.pietra = { colore: v.pietra.colore, ...(dataValida(v.pietra.ultimoContatto) ? { ultimoContatto: v.pietra.ultimoContatto } : {}) };
    // A.166: forma manifestata della CyberArma (id dell'elenco del catalogo): resta nella voce
    if (typeof v.manifestazione === 'string' && v.manifestazione) out.manifestazione = v.manifestazione;
    // CyberArma (Armamenti 0.74 §§7.25.2–7.25.4): esemplare con il modulatore neurale; spada donatrice senza SIN;
    // consegna del Direttore da un progetto (chi e quando: src/progetti.js → consegnaArma)
    if (v.modulatore_neurale === true) out.modulatore_neurale = true;
    if (isOggetto(v.sin_rimosso) && testo(v.sin_rimosso.quando)) out.sin_rimosso = { quando: v.sin_rimosso.quando, ...(testo(v.sin_rimosso.progetto) ? { progetto: v.sin_rimosso.progetto } : {}) };
    if (isOggetto(v.esemplare)) {
      out.esemplare = Object.fromEntries(Object.entries(v.esemplare).filter(([, x]) => typeof x === 'string' && x.trim()).map(([k, x]) => [k, x.trim().slice(0, 300)]));
      // A.231: storico dell'esemplare (profilo originario, modifiche confermate dal Direttore: data, nome, esito, interventi)
      const storico = (Array.isArray(v.esemplare.storico) ? v.esemplare.storico : []).filter((r) => isOggetto(r) && testo(r.quando) && testo(r.cosa))
        .map((r) => Object.fromEntries(['quando', 'nome', 'esito', 'cosa', 'da', 'progetto', 'prima', 'dopo', 'motivo', 'paragrafo'].filter((k) => testo(r[k])).map((k) => [k, r[k].trim().slice(0, 300)])));
      if (storico.length) out.esemplare.storico = storico;
      // lotto 254 (rif. 05, A.309): **l’alimentazione scelta è un dato dell’esemplare**, e un oggetto. Il filtro qui
      // sopra tiene i soli campi di testo, quindi senza questa riga la conversione si perderebbe a ogni
      // normalizzazione — la stessa cosa che l’A.259 dice tre righe più sotto per il Capolavoro, e che la prova nel
      // browser ha visto: la finestrella confermava, il diario registrava, e riaprendo la scheda l’arma era di nuovo
      // a PM personali. La corruzione del frammento Viola (A.246) è un valore, non un testo: segue la stessa sorte.
      const al = isOggetto(v.esemplare.alimentazione) ? v.esemplare.alimentazione : null;
      if (al && typeof al.id === 'string' && al.id) {
        out.esemplare.alimentazione = { id: al.id, conversione: al.conversione === true, pm_personali: al.pm_personali === true, proprieta_custode: al.proprieta_custode === true };
      }
      if (typeof v.esemplare.corruzione === 'number' && Number.isFinite(v.esemplare.corruzione)) out.esemplare.corruzione = v.esemplare.corruzione;
    }
    if (isOggetto(v.consegna) && testo(v.consegna.quando) && testo(v.consegna.da)) out.consegna = { quando: v.consegna.quando, da: v.consegna.da, ...(testo(v.consegna.progetto) ? { progetto: v.consegna.progetto } : {}) };
    // A.61: armatura Capolavoro del Corazzaio, con la Contromisura scelta alla costruzione.
    // A.259 (06/11/2026): il Capolavoro dell'Artigiano è un oggetto con «capolavoro», e il suo uso per sessione sta
    // **qui, sulla voce**, non nella sessione del personaggio: un Capolavoro trasferito resta già usato
    // (src/capolavori.js). Senza questa riga il segno si perderebbe a ogni normalizzazione.
    if (isOggetto(v.capolavoro)) {
      const c = {};
      if (testo(v.capolavoro.contromisura)) c.contromisura = v.capolavoro.contromisura;
      if (isOggetto(v.capolavoro.usato)) c.usato = { ...(testo(v.capolavoro.usato.quando) ? { quando: v.capolavoro.usato.quando } : {}) };
      if (Object.keys(c).length || v.capolavoro.artigiano === true) out.capolavoro = { ...c, ...(v.capolavoro.artigiano === true ? { artigiano: true } : {}) };
    }
    if (Number.isInteger(v.pi_direttore) && v.pi_direttore >= 1) out.pi_direttore = v.pi_direttore; // A.47: PI fissati dal Direttore
    if (Number.isInteger(v.pm_iniziali) && v.pm_iniziali >= 0) out.pm_iniziali = v.pm_iniziali; // E&L 2 (A.19): contenitore trovato
    if (testo(v.matrice)) out.matrice = v.matrice.trim().slice(0, 80); // Magia §26.4: Matrice d'origine di una Batteria Matrice
    if (v.dotazione_iniziale === true) out.dotazione_iniziale = true; // §2.16: voce della dotazione iniziale (src/dotazioni.js)
    if (testo(v.dotazione_id)) out.dotazione_id = v.dotazione_id; // oggetto di dotazione (§2.16)
    // A.34: nome della dotazione quando differisce dalla scheda (ambiente scelto, calzature comprese)
    if (out.rif && testo(v.nome_dotazione)) out.nome_dotazione = v.nome_dotazione.trim().slice(0, 120);
    return out;
  });
}

/**
 * A.60 (E&L del 05/10/2026): assegna gli oggetti in mano ai riquadri delle mani. Un oggetto a due mani occupa
 * «Due mani» (gli altri vanno oltre le due mani); altrimenti la mano registrata sulla voce (`mano`) vale per
 * prima, poi l'ordine dell'Inventario riempie le mani libere, destra prima della sinistra.
 * @param oggetti [{ mani: 1|2, … }] nell'ordine dell'Inventario
 * @param manoDi (o) → 'destra' | 'sinistra' | null
 * @returns {{ slot: { due, destra, sinistra }, oltre: [] }}
 */
export function assegnaMani(oggetti, manoDi = () => null) {
  const slot = { due: null, destra: null, sinistra: null };
  const oltre = [];
  const due = oggetti.find((o) => o.mani === 2);
  if (due) return { slot: { ...slot, due }, oltre: oggetti.filter((o) => o !== due) };
  const liberi = [];
  for (const o of oggetti) {
    const m = manoDi(o);
    if ((m === 'destra' || m === 'sinistra') && !slot[m]) slot[m] = o;
    else liberi.push(o);
  }
  for (const o of liberi) {
    if (!slot.destra) slot.destra = o;
    else if (!slot.sinistra) slot.sinistra = o;
    else oltre.push(o);
  }
  return { slot, oltre };
}

/**
 * A.47: separa un esemplare da un gruppo (quantità > 1) in una voce propria, per tracciarne i PI.
 * @returns {{ voci, uid: string|null }} la lista nuova e l'uid dell'esemplare separato
 */
export function separaEsemplare(voci, uid) {
  const lista = normalizzaEquipaggiamento(voci);
  const i = lista.findIndex((v) => v.uid === uid);
  if (i < 0 || lista[i].quantita < 2) return { voci: lista, uid: null };
  const usati = new Set(lista.map((v) => v.uid));
  let k = 2;
  while (usati.has(`${uid}-${k}`)) k++;
  const nuovo = { ...structuredClone(lista[i]), uid: `${uid}-${k}`, quantita: 1 };
  delete nuovo.montato_su;
  const out = [...lista];
  out[i] = { ...lista[i], quantita: lista[i].quantita - 1 };
  out.splice(i + 1, 0, nuovo);
  return { voci: out, uid: nuovo.uid };
}

/**
 * Collega una voce al catalogo. Un riferimento che non esiste più resta in lista come «non più in
 * catalogo», senza effetti.
 */
/**
 * Scheda di catalogo di un oggetto di dotazione: «rif», oppure, con una sotto-scelta che cambia la scheda
 * («rif_per_sotto», A.65: corredo agricolo, strumento musicale), quella del valore scelto, che sta fra
 * parentesi in fondo al nome della voce («Corredo agricolo (Standard) (Allevamento)»).
 */
export function schedaDiDotazione(o, nome) {
  if (!o) return null;
  if (o.rif) return o.rif;
  if (!o.rif_per_sotto) return null;
  const scelta = /\(([^()]+)\)\s*$/.exec(String(nome ?? ''))?.[1]?.trim();
  return (scelta && o.rif_per_sotto[scelta]) ?? null;
}

/**
 * A.34 (E&L del 05/10/2026): un oggetto di dotazione salvato come voce personalizzata collegata alla
 * scheda (rif null + dotazione_id) diventa la voce di catalogo della sua scheda: stessi uid, stato,
 * quantità e note (quindi stessi PI attuali in sessione.integrita); il nome della dotazione resta in
 * «nome_dotazione» se differisce. Senza scheda la voce resta com'è.
 */
export function migraVociDotazione(voci, cat) {
  return voci.map((v) => {
    if (v.rif || !v.dotazione_id || !v.personalizzato) return v;
    const rif = schedaDiDotazione(cat.dotazione?.[v.dotazione_id], v.personalizzato.nome);
    const def = rif ? cat.perRif.get(rif) : null;
    if (!def) return v;
    const { personalizzato, ...resto } = v;
    return { ...resto, rif, ...(personalizzato.nome && personalizzato.nome !== def.nome ? { nome_dotazione: personalizzato.nome } : {}) };
  });
}

export function risolvi(voce, cat) {
  // oggetto di dotazione con scheda di catalogo (Equipaggiamento 0.3, oggetti_dotazione[id].rif): peso,
  // prezzo, Qualità, PI ed effetti dalla scheda, anche per le voci salvate prima; il nome resta
  // quello della dotazione (porta l'ambiente scelto e le calzature comprese)
  const schedaDotazione = !voce.rif && voce.dotazione_id ? schedaDiDotazione(cat.dotazione?.[voce.dotazione_id], voce.personalizzato?.nome) : null;
  const def = voce.rif ? cat.perRif.get(voce.rif) ?? null : schedaDotazione ? cat.perRif.get(schedaDotazione) ?? null : null;
  const fuoriCatalogo = !!voce.rif && !def;
  const tipo = def?.tipo ?? voce.personalizzato?.tipo ?? 'altro';
  // A.231: un esemplare con un nome proprio («CyberArma Park», «CyberArma Dimitri») si chiama così
  const nomeEsemplare = def && typeof voce.esemplare?.nome === 'string' && voce.esemplare.nome.trim() ? voce.esemplare.nome.trim() : null;
  const nome = (schedaDotazione ? voce.personalizzato?.nome : null) ?? nomeEsemplare ?? (def ? voce.nome_dotazione : null) ?? def?.nome ?? voce.personalizzato?.nome ?? (fuoriCatalogo ? voce.rif : 'Oggetto');
  // lotto 254 (rif. 07): le condizioni degli effetti si leggono col grado della voce, non col marcatore «+X»
  const effetti = (fuoriCatalogo ? [] : def?.effetti ?? cat.dotazione?.[voce.dotazione_id]?.effetti ?? voce.personalizzato?.effetti ?? [])
    .map((e) => (typeof e?.condizione === 'string' ? { ...e, condizione: condizioneEffetto(e) } : e));
  // un rinforzo si indossa da solo solo se la sua voce lo consente (rinforzi.json → indossabile_da_solo)
  const stati0 = statiPer(tipo, effetti).filter((s) => !(tipo === 'rinforzo' && s === 'indossata' && !def?.indossabile_da_solo));
  // un Artefatto da indossare (Guanti da Combattimento Mistico, Armamenti §7.24): anche «Indossata»
  const stati = tipo === 'artefatto' && def?.indossabile ? ['indossata', ...stati0] : stati0;
  const attivo = !fuoriCatalogo && ATTIVI.has(voce.stato) && stati.includes(voce.stato);
  return { voce, uid: voce.uid, def, tipo, nome, fuoriCatalogo, attivo, personalizzato: !voce.rif && !def, effetti, stati, deposito: inDeposito(voce) };
}

// ---------------------------------------------------------------------------
// Calcolo

/** Aggiunge un bonus fisso a una formula di danno: "1d6+1" + 1 → "1d6+2"; "1d6+1d4+1" + 1 → "1d6+1d4+2"; "2" + 1 → "3". */
export function aggiungiDanno(formula, n) {
  if (!formula || !n) return formula ?? null;
  const s = String(formula).trim();
  let m = /^((?:\d+d\d+\+)*\d+d\d+)([+-]\d+)?$/.exec(s);
  if (m) {
    const b = Number(m[2] ?? 0) + n;
    return b ? `${m[1]}${b > 0 ? '+' : ''}${b}` : m[1];
  }
  m = /^\d+$/.exec(s);
  if (m) return String(Number(s) + n);
  return `${s} ${n > 0 ? '+' : ''}${n}`;
}

// "1/2" (Versatile) impegna almeno una mano; 0 = da polso, non impegna la mano (Howler, §7.14.6)
const maniDi = (def) => (def?.mani === 2 ? 2 : def?.mani === 0 ? 0 : 1);

/**
 * Un accessorio si può montare su quell'oggetto? «si_monta_su» del catalogo: tipo di oggetto
 * (arma_distanza, arma_ravvicinata, armatura) oppure «mirino» (un accessorio con dati di mirino,
 * §7.3.3). Gli accessori personalizzati si montano sulle armi.
 */
/** Un effetto «attacco» o «danno» vale per il tipo d'arma: tutti, ravvicinati, a distanza. */
/** Regola del Capolavoro dell'armatura (classi.json → Corazzaio → capolavoro_armatura; A.61). */
export function regolaCapolavoro(dati) {
  for (const c of dati?.classi?.classi ?? []) for (const t of [...(c.talenti_fissi ?? []), ...(c.talenti_a_scelta ?? [])]) if (t.capolavoro_armatura) return { talento: t.nome, ...t.capolavoro_armatura };
  return null;
}

/**
 * Effetto «contromisura» del Capolavoro su un'armatura risolta (voce.capolavoro.contromisura): la Contromisura
 * scelta vale 1 se l'armatura non l'ha, X + 1 se l'ha già con valore X (A.61). null se la scelta non è ammessa.
 */
export function effettoCapolavoro(o, dati) {
  const R = regolaCapolavoro(dati);
  const scelta = R?.contromisure.find((x) => x.nome === o.voce?.capolavoro?.contromisura);
  if (!scelta) return null;
  const base = (o.effetti ?? []).filter((x) => x.tipo === 'contromisura' && x.effetto === scelta.effetto).reduce((m, x) => Math.max(m, x.valore), 0);
  const chiave = scelta.effetto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  return { tipo: 'contromisura', effetto: scelta.effetto, valore: base + R.valore, ambito: 'generale', beneficio: `contromisura_${chiave}`, condizione: R.decisione, fonte: R.fonte, capolavoro: scelta.nome };
}

/** Incantesimi infusi di un Artefatto: uno (personalizzato, «infuso») o più (catalogo, «infusi»: Pietra della Vigilanza). */
export const infusiDi = (info) => info?.infusi ?? (info?.infuso ? [info.infuso] : []);

export function valePer(b, tipoArma) {
  // «senz_armi» e «contatto_incantesimi» (Guanti, Armamenti §7.24) non valgono per le armi impugnate
  return b.attacchi === 'tutti' || (b.attacchi === 'ravvicinati' && tipoArma === 'arma_ravvicinata') || (b.attacchi === 'distanza' && tipoArma === 'arma_distanza');
}

export function puoMontare(acc, su) {
  if (!su || su.uid === acc.uid) return false;
  const dove = acc.def?.si_monta_su ?? ['arma_ravvicinata', 'arma_distanza'];
  return dove.some((k) => (k === 'mirino' ? !!su.def?.mirino : su.tipo === k));
}

/**
 * Penalità di una categoria d'armatura con gli effetti delle proprietà native (§7.11.4, §7.17.1):
 * `effetto.penalita.annulla` porta a 0 le penalità indicate, `riduce` le avvicina a 0 del valore
 * indicato (Articolazione d'assalto: −2 → −1; Assetto mistico 2: −3 → −1).
 */
export function penalitaConEffetti(base, proprieta = []) {
  const out = { ...base };
  for (const p of proprieta) {
    const e = p.effetto?.penalita;
    if (!e) continue;
    for (const k of e.annulla ?? []) out[k] = 0;
    for (const [k, x] of Object.entries(e.riduce ?? {})) out[k] = Math.min(0, (out[k] ?? 0) + x);
  }
  return out;
}

/**
 * Il rinforzo si può montare su questa armatura? (§7.11.2, §7.23.9): categoria ammessa dal modello
 * («rinforzi_ammessi») e, per i rinforzi corporativi, armatura fra quelle compatibili del kit.
 * @param rinforzo, armatura voci risolte (risolvi)
 */
export function rinforzoCompatibile(rinforzo, armatura) {
  const d = armatura?.def;
  const k = rinforzo?.def?.rinforzo;
  if (!d || !k || armatura.tipo !== 'armatura') return false;
  return (d.rinforzi_ammessi ?? []).includes(k.kit) && (!rinforzo.def.compatibile_con || rinforzo.def.compatibile_con.includes(d.rif));
}

/**
 * Il kit di rinforzo che vale per l'armatura (§7.11.2): il primo compatibile. Avvisi per kit non
 * ammessi dal modello («rinforzi_ammessi», «compatibile_con» del kit) e per più kit insieme.
 */
function rinforzoValido(armatura, kits, avvisi) {
  const d = armatura.def;
  const validi = kits.filter((x) => {
    const ammesso = rinforzoCompatibile(x, armatura);
    if (!ammesso) avvisi.push(`${x.nome} non è ammesso su ${armatura.nome} (rinforzi ammessi: ${(d.rinforzi_ammessi ?? []).join(', ') || 'nessuno'}): nessun effetto (§7.11.2).`);
    return ammesso;
  });
  if (validi.length > 1) avvisi.push(`Su ${armatura.nome} ci sono più kit di rinforzo: vale soltanto ${validi[0].nome} (§7.11.2).`);
  return validi[0] ?? null;
}

/** Famiglia di munizioni delle armi (§7.20.9), raccolta dai file del catalogo: rif → famiglia. */
export function tabellaMunizioniArmi(dati) {
  const out = new Map();
  for (const f of Object.values(dati?.equipaggiamento?.file ?? {})) for (const x of f.munizioni_armi ?? []) out.set(x.rif, x.famiglia);
  return out;
}

export const NOMI_FAMIGLIE_MUNIZIONI = {
  pistola: 'proiettili da pistola', fucile: 'proiettili da fucile', pesanti: 'proiettili pesanti', pallini: 'cartucce a pallini', frecce: 'frecce',
  dardi_balestra_piccola: 'dardi da balestra piccola', dardi_balestra_grande: 'dardi da balestra grande', nimrod: 'cartucce Nimrod', combustibile: 'combustibile',
};

/** Tabella SIN delle armi (§7.15.1), raccolta dai file del catalogo: rif → { valore, prova }. */
export function tabellaSin(dati) {
  const out = new Map();
  for (const f of Object.values(dati?.equipaggiamento?.file ?? {})) for (const x of f.sin_armi ?? []) out.set(x.rif, x);
  return out;
}

/**
 * Effetti dell'equipaggiamento attivo sulla scheda.
 * @param {object} base { caratteristiche, abilita (dalla scheda, con `totale`), specializzazioni: [{id}] }
 * @param {object[]} voci voci normalizzate del personaggio
 * @returns {{ oggetti, armi, protezioni, zaino, equipAbilita, movimentoQ, lancioPotere, avvisi }}
 */
export function calcolaEquipaggiamento(base, voci, dati) {
  const cat = catalogo(dati);
  const oggetti = (voci ?? []).map((v) => risolvi(v, cat));
  const FOR = base.caratteristiche.FOR.valore;
  const fileArmature = dati.equipaggiamento?.file?.armature ?? {};
  const agilitaAbilita = fileArmature.abilita_agilita ?? [];
  const difeseAbilita = fileArmature.abilita_difese ?? null;
  const avvisi = [];
  // accessori in uso montati su un altro oggetto (§7.3 sulle armi, §7.11.2 sulle armature)
  // i rinforzi montati («in uso») seguono le stesse regole di montaggio degli accessori (§7.11.2)
  const accessoriMontati = oggetti.filter((x) => x.attivo && (x.tipo === 'accessorio' || (x.tipo === 'rinforzo' && x.voce.stato === 'in_uso')) && x.voce.montato_su);
  const montatiSu = (uid) => accessoriMontati.filter((x) => x.voce.montato_su === uid);

  // Protezioni (armature indossate, scudi imbracciati) — §7.11.1
  const protezioni = [];
  const equipAbilita = {};
  // per la scomposizione dei valori effettivi: ogni contributo con etichetta e oggetto di origine
  const componentiEquip = {};
  // `da`: { uid, effetto: true } per i contributi degli effetti degli oggetti, che al tavolo cadono
  // se l'oggetto è Rotto (0 PI, Armamenti §7.2.1); le penalità delle armature non lo hanno
  const aggiungi = (nome, v, etichetta, da = null) => {
    if (!nome || !v) return;
    equipAbilita[nome] = (equipAbilita[nome] ?? 0) + v;
    (componentiEquip[nome] ??= []).push({ etichetta, valore: v, fonte: 'equipaggiamento', ...(da ?? {}) });
  };
  // armature indossate che non cambiano il VA di un'Abilità d'Agilità o delle Difese: riga «+0» nella
  // provenienza (src/provenienza.js), così si vede che l'app le ha considerate; non entrano nei calcoli
  const zeriEquip = {};
  let attacchiRavv = 0;
  let attacchiDist = 0;
  let movimentoQ = 0;
  let movimentoQProtezioni = 0; // parte di armatura e scudo (Assalto Armato)
  // quanta parte viene dagli Scudi impugnati: serve all’etichetta della provenienza, non al conto (lotto 255)
  let movimentoQScudo = 0;
  let lancioPotere = 0;
  let forMancanteArmature = 0;
  const rinforziValidi = new Set();
  // §7.11.1: penalità di categoria e FOR mancante di un'armatura indossata (anche il profilo autonomo di un
  // rinforzo indossato da solo, A.80)
  const penalitaArmatura = (nome, penalita, forMancante) => {
    for (const a of agilitaAbilita) {
      aggiungi(a, penalita.agilita ?? 0, `Agilità (${nome})`);
      aggiungi(a, -forMancante, `FOR insufficiente (${nome})`);
    }
    for (const a of new Set([...agilitaAbilita, difeseAbilita].filter(Boolean))) {
      const tocca = (a !== difeseAbilita || agilitaAbilita.includes(a) ? penalita.agilita ?? 0 : 0) || forMancante || penalita.abilita?.[a];
      if (!tocca) (zeriEquip[a] ??= []).push({ etichetta: nome, valore: 0, nota: 'armatura: nessuna penalità (§7.11.1)' });
    }
    // penalità proprie del modello su singole Abilità (APE: Furtività −2, §7.13.6)
    for (const [a, v] of Object.entries(penalita.abilita ?? {})) aggiungi(a, v, nome);
    aggiungi(difeseAbilita, -forMancante, `FOR insufficiente (${nome})`);
    attacchiRavv += (penalita.attacchi_ravvicinati ?? 0) - forMancante;
    attacchiDist += (penalita.attacchi_distanza ?? 0) - forMancante;
    movimentoQ += penalita.movimento_q ?? 0;
    movimentoQProtezioni += penalita.movimento_q ?? 0;
    lancioPotere += penalita.lancio_potere ?? 0;
    forMancanteArmature += forMancante;
  };
  /**
   * Le penalità di **categoria** dello Scudo impugnato (revisione approvata il 24/11/2026; Armamenti 0.92 §7.4,
   * Giocatore 0.69 §5.9). Differiscono da quelle dell'armatura in un punto che vale la funzione a parte: **il −1 VA
   * della categoria Enorme non si applica alle Prove di Difese, Schivate e Parate comprese.** Per questo i dati non
   * hanno una chiave «difese» (il validatore non la ammette) e qui le Difese non si toccano. Il requisito FOR dello
   * Scudo segue il §7.1.6 (Parate e attacchi effettuati con lo Scudo) e non penalizza Agilità, Difese o gli altri
   * attacchi, quindi `forMancante` non entra. Soddisfare il requisito di FOR non elimina le penalità della categoria.
   */
  const penalitaScudo = (nome, penalita) => {
    const va = penalita.agilita ?? 0;
    for (const a of agilitaAbilita) aggiungi(a, va, `Scudo (${nome})`);
    attacchiRavv += penalita.attacchi_ravvicinati ?? 0;
    attacchiDist += penalita.attacchi_distanza ?? 0;
    // la riga «nessuna penalità» per le Difese: si vede che è stata guardata e non dimenticata
    if (difeseAbilita && va) (zeriEquip[difeseAbilita] ??= []).push({ etichetta: nome, valore: 0, nota: 'Scudo: il −1 VA della categoria non si applica alle Prove di Difese (§7.4)' });
  };
  for (const o of oggetti.filter((x) => x.attivo && (x.tipo === 'armatura' || x.tipo === 'scudo' || x.tipo === 'elmetto'))) {
    const d = o.def;
    let penalita = d ? { ...(fileArmature.categorie?.[d.categoria] ?? {}), ...(d.penalita ?? {}) } : {};
    let ar = d?.ar ?? (Number.isInteger(o.voce.personalizzato?.ar) ? { totale: o.voce.personalizzato.ar, magica: 0 } : null);
    let forRichiesta = d?.for_richiesta ?? null;
    let categoria = d?.categoria ?? null;
    // §7.11.2: un solo kit di rinforzo compatibile; aumenta AR e FOR richiesta. Una Leggera portata
    // fisicamente ad AR 3 o più usa le penalità della Media; le proprietà native restano applicabili
    const kit = o.tipo === 'armatura' && d ? rinforzoValido(o, montatiSu(o.uid).filter((x) => x.def?.rinforzo && puoMontare(x, o)), avvisi) : null;
    if (kit) {
      const k = kit.def.rinforzo;
      ar = { totale: (ar?.totale ?? 0) + k.ar, magica: ar?.magica ?? 0 };
      forRichiesta = (forRichiesta ?? 0) + k.for;
      // §7.23.10 (Armamenti 0.55): un Abbinamento ottimizzato conserva la categoria originaria
      const ottimizzato = (kit.def.abbinamento_ottimizzato ?? []).includes(d.rif);
      if (d.categoria === 'Leggera' && !ottimizzato && ar.totale - ar.magica >= 3 && fileArmature.categorie?.Media) {
        categoria = 'Media';
        penalita = { ...penalitaConEffetti(fileArmature.categorie.Media, d.proprieta), ...(d.penalita?.abilita ? { abilita: d.penalita.abilita } : {}) };
      }
      // §7.23.7: le proprietà del rinforzo che riducono le penalità dell'armatura (Articolazione
      // d'assalto: −1 → 0, mai oltre 0); §7.23.9: la stessa proprietà già nativa non si somma
      const native = new Set((d.proprieta ?? []).map((x) => x.nome));
      penalita = penalitaConEffetti(penalita, (kit.def.proprieta ?? []).filter((x) => !native.has(x.nome)));
      rinforziValidi.add(kit.uid);
    }
    const forMancante = forRichiesta ? Math.max(0, forRichiesta - FOR) : 0;
    protezioni.push({
      uid: o.uid, nome: o.nome, tipo: o.tipo, categoria, taglia: tagliaScudo(d),
      categoriaBase: d?.categoria ?? null, rinforzo: kit ? { nome: kit.nome, kit: kit.def.rinforzo.kit, uid: kit.uid } : null,
      arKit: kit ? kit.def.rinforzo.ar : 0,
      // A.48: protezione classificata Artefatto Mistico o TecnoMistico (Corazza Potenziata)
      artefatto: !!d && infoArtefatto(d, dati)?.tipologia === 'Protezioni',
      // A.61: Capolavoro del Corazzaio (Contromisura +1, non AR): per la riga di provenienza dell'AR
      capolavoro: o.tipo === 'armatura' && o.voce.capolavoro ? effettoCapolavoro(o, dati) : null,
      ar, penalita, forRichiesta, forMancante, personalizzato: o.personalizzato,
      mov: d?.mov ?? 0, parata: null, proprieta: proprietaDaMostrare(d),
      // §7.14.2, §7.16.3: armature servoassistite a sistema spento (FOR e penalità proprie), mostrate
      // come promemoria; il calcolo usa il profilo acceso
      alternative: o.tipo === 'armatura' ? (d?.profili_alternativi ?? []).map((a) => ({
        condizione: a.condizione, ar: a.ar ?? null, parata: null, forRichiesta: a.for_richiesta ?? null, penalita: a.penalita ?? null,
      })) : [],
      rinforziAmmessi: d?.rinforzi_ammessi ?? null, supporti: d?.supporti ?? null,
      // Armamenti §7.21.4: modifiche montate sull'elmetto (o sull'elmetto standard dell'armatura)
      modifiche: montatiSu(o.uid).filter((x) => x.def?.modifica_elmetto && puoMontare(x, o)).map((x) => x.nome),
    });
    // §7.21.1: l'elmetto non fornisce AR e non ha requisiti FOR né penalità
    if (o.tipo === 'elmetto') continue;
    if (o.tipo === 'scudo') {
      // §7.4 (revisione del 24/11/2026): la penalità al MOV della categoria — Piccolo o leggero nessuna, Medio o
      // grande −1 Q, Enorme −2 Q — si sottrae **una sola volta** al budget della modalità scelta (Passo, Corsa o
      // Scatto): la sottrazione sta in src/condizioni.js, una volta per modalità, e non si somma qui tre volte.
      movimentoQ += d?.mov ?? 0;
      movimentoQProtezioni += d?.mov ?? 0;
      movimentoQScudo += d?.mov ?? 0;
      penalitaScudo(o.nome, penalita);
      continue;
    }
    // §7.11.1: armature — penalità di categoria e FOR mancante su Agilità, Difese e attacchi
    penalitaArmatura(o.nome, penalita, forMancante);
  }
  // Effetti degli oggetti in uso (docs/effetti-oggetti.md). I generali entrano nel VA con
  // l'equipaggiamento, come le penalità delle armature; situazionali e d'uso specifico si raccolgono
  // qui e si applicano nella modalità tavolo (src/condizioni.js), il totale da regole non cambia.
  const effettiOggetti = [];
  const nomiAbilita = new Set(base.abilita.map((a) => a.nome));
  const perUidOgg = new Map(oggetti.map((o) => [o.uid, o]));
  // una modifica d'elmetto conta solo montata su un elmetto (o un'armatura, per il suo elmetto
  // standard) indossato (Armamenti §7.21.1, §7.21.4)
  // un rinforzo conta solo come kit valido di un'armatura indossata (Armamenti §7.23.4, §7.23.9)
  // rinforzi indossati da soli (indossabile_da_solo; regole.json → rinforzi.da_solo, per-davide A.80)
  const regoleDaSolo = dati.regole?.rinforzi?.da_solo ?? {};
  const armaturaIndossata = oggetti.some((x) => x.attivo && x.tipo === 'armatura');
  // A.80 (E&L del 03/10/2026): senza armatura indossata vale il profilo autonomo (AR, categoria e FOR
  // richiesta di regole.json → rinforzi.da_solo.profilo_autonomo), con le penalità della categoria; più capi
  // sovrapposti non si sommano («uno_solo»: conta il primo)
  const profiloDaSolo = regoleDaSolo.ar === 'profilo_autonomo' ? regoleDaSolo.profilo_autonomo ?? null : null;
  const rinforziDaSoli = oggetti.filter((x) => x.attivo && x.tipo === 'rinforzo' && x.voce.stato === 'indossata' && x.def?.rinforzo)
    .map((x, i) => {
      const conta = !armaturaIndossata && !(regoleDaSolo.uno_solo && i > 0);
      const forMancante = profiloDaSolo && conta ? Math.max(0, profiloDaSolo.for_richiesta - FOR) : 0;
      return { uid: x.uid, nome: x.nome, ar: profiloDaSolo ? profiloDaSolo.ar : x.def.rinforzo.ar, kit: x.def.rinforzo.kit, conArmatura: armaturaIndossata,
        ...(profiloDaSolo ? { categoria: profiloDaSolo.categoria, forRichiesta: profiloDaSolo.for_richiesta, forMancante, sovrapposto: !armaturaIndossata && !conta } : {}) };
    });
  for (const x of rinforziDaSoli.filter((y) => profiloDaSolo && !y.conArmatura && !y.sovrapposto)) {
    penalitaArmatura(x.nome, fileArmature.categorie?.[x.categoria] ?? {}, x.forMancante);
  }
  const daSoloOperativo = (o) => o.voce.stato === 'indossata' && regoleDaSolo.proprieta === true
    && !(armaturaIndossata && regoleDaSolo.con_armatura_indossata !== 'vale');
  const modificaOperativa = (o) => {
    if (o.def?.rinforzo) return rinforziValidi.has(o.uid) || daSoloOperativo(o);
    if (!o.def?.modifica_elmetto) return true;
    const su = perUidOgg.get(o.voce.montato_su);
    return !!su && su.attivo && puoMontare(o, su);
  };
  // Equipaggiamento §7.10: un chip conta solo con un Processore installato («richiede_innesto»)
  const innesti = new Set(oggetti.filter((x) => x.attivo && x.def?.innesto).map((x) => x.def.innesto));
  const conInnesto = (o) => !o.def?.richiede_innesto || innesti.has(o.def.richiede_innesto);
  const candidati = [];
  for (const o of oggetti.filter((x) => x.attivo && x.effetti.length && modificaOperativa(x) && conInnesto(x))) {
    // un effetto può richiedere un innesto (SIN con l'Interfaccia neurale, Equipaggiamento §7.3: «Un oggetto privo di SIN non riceve il bonus»)
    for (const e of o.effetti) if (!e.richiede_innesto || innesti.has(e.richiede_innesto)) candidati.push({ o, e });
  }
  // A.61 (E&L del 02/10): armatura Capolavoro del Corazzaio, +1 alla Contromisura scelta (assente: 1; X: X + 1),
  // come copia dello stesso beneficio, quindi vale la maggiore; non tocca l'AR
  for (const o of oggetti.filter((x) => x.attivo && x.tipo === 'armatura' && x.voce.capolavoro)) {
    const cap = effettoCapolavoro(o, dati);
    if (cap) candidati.push({ o: { ...o, nome: `${o.nome} (Capolavoro)` }, e: cap });
  }
  // §7.21.1: «copie dello stesso beneficio non si sommano»: vale il maggiore
  const migliore = new Map();
  for (const c of candidati) {
    const k = c.e.beneficio;
    if (k && (!migliore.has(k) || c.e.valore > migliore.get(k).e.valore)) migliore.set(k, c);
  }
  const bonusAttacco = [];
  const dannoEquip = [];
  const iniziativaEquip = [];
  const movimentoEquip = [];
  for (const { o, e } of candidati) {
    if (e.beneficio && migliore.get(e.beneficio) !== candidati.find((c) => c.o === o && c.e === e)) continue;
    const tipo = e.tipo ?? 'va';
    if (tipo === 'va') {
      if (!nomiAbilita.has(e.abilita)) { avvisi.push(`${o.nome}: «${e.abilita}» non è un’Abilità, effetto ignorato.`); continue; }
      if (e.ambito === 'generale') aggiungi(e.abilita, e.valore, o.nome, { uid: o.uid, effetto: true });
    // attacco e danno situazionali (Braccio potenziato, Equipaggiamento §7.5): solo con la casella di «Attacca!»
    // (src/attacco.js → effettiSituazionaliAttacco), restano in effettiOggetti
    } else if (tipo === 'attacco' && e.ambito === 'generale') bonusAttacco.push({ nome: o.nome, valore: e.valore, attacchi: e.attacchi });
    else if (tipo === 'danno' && e.ambito === 'generale') dannoEquip.push({ nome: o.nome, valore: e.valore, attacchi: e.attacchi });
    else if (tipo === 'iniziativa') iniziativaEquip.push({ etichetta: o.nome, valore: e.valore });
    // Equipaggiamento §7.5: Q in più al Movimento (gambe potenziate)
    else if (tipo === 'movimento') movimentoEquip.push({ etichetta: o.nome, valore: e.valore });
    // tipo e famiglia dell'oggetto: servono al cumulo dei benefici tecnologici (A.114, Equipaggiamento §7.1)
    effettiOggetti.push({ uid: o.uid, oggetto: o.nome, tipoOggetto: o.tipo, famiglia: o.def?.famiglia ?? null, ...e });
  }
  // effetti e promemoria per protezione (SD, sezione Protezioni): le proprietà senza effetto e non
  // già gestite dalle penalità del modello restano promemoria (docs/proprieta-armature.md)
  const gestite = new Set(fileArmature.proprieta_gestite ?? []);
  for (const p of protezioni) {
    // con l'armatura anche il suo rinforzo valido (§7.23): effetti e proprietà testuali (Discreta)
    const kitDef = p.rinforzo ? perUidOgg.get(p.rinforzo.uid)?.def : null;
    const miei = effettiOggetti.filter((e) => e.uid === p.uid || (p.rinforzo && e.uid === p.rinforzo.uid));
    const tradotte = new Set(miei.map((e) => e.proprieta).filter(Boolean));
    p.effetti = miei;
    p.promemoria = [...p.proprieta, ...(kitDef?.proprieta ?? [])]
      .filter((x) => !tradotte.has(x.nome) && !gestite.has(nomeProprieta(x).replace(/\s+\d+$/, ''))).map((x) => x.nome);
  }
  // §7.11.1: la penalità dell'armatura al lancio con Potere vale solo per lanciare Incantesimi
  for (const p of protezioni.filter((x) => x.tipo === 'armatura' && x.penalita?.lancio_potere)) {
    effettiOggetti.push({
      uid: p.uid, oggetto: p.nome, abilita: 'Potere', valore: p.penalita.lancio_potere, ambito: 'uso_specifico', uso: 'lancio',
      condizione: 'Penalità dell’armatura alle Prove di Potere per lanciare Incantesimi.', fonte: 'Armamenti §7.11.1', permanente: true,
    });
  }

  // Giocatore §5.21: la fascia di Umanità penalizza soltanto le PS di Magia contro la Corruzione
  const umn = base.umanita;
  if (umn?.modificatori?.ps_magia_corruzione) {
    effettiOggetti.push({
      uid: null, oggetto: `Umanità ${umn.valore} (${umn.condizione})`, tipo: 'salvezza', salvezza: 'magia', valore: umn.modificatori.ps_magia_corruzione,
      ambito: 'uso_specifico', uso: 'contro la Corruzione', condizione: 'La penalità alla Salvezza si applica esclusivamente alle PS di Magia contro la Corruzione.',
      fonte: 'Giocatore §5.21', permanente: true, umanita: true,
    });
  }

  // §7.21.1: «Ogni personaggio può indossare un solo elmetto» (regole.json → elmetti)
  const elmettiIndossati = oggetti.filter((x) => x.attivo && x.tipo === 'elmetto');
  const maxElmetti = dati.regole?.elmetti?.massimo_indossati ?? 1;
  if (elmettiIndossati.length > maxElmetti) avvisi.push(`Più di un elmetto indossato (${elmettiIndossati.map((x) => x.nome).join(', ')}): se ne indossa uno solo (Armamenti §7.21.1).`);
  const armatureIndossate = oggetti.filter((x) => x.attivo && x.tipo === 'armatura');
  if (armatureIndossate.length > 1) {
    avvisi.push(`Due o più armature indossate (${armatureIndossate.map((x) => x.nome).join(', ')}): non si sovrappongono due armature complete (Armamenti §7.11.2). Le penalità sono sommate.`);
  }

  const abilitaPer = (nome) => base.abilita.find((a) => a.nome === nome);
  const vaEquip = (nome) => { const a = abilitaPer(nome); return a ? a.totale + (equipAbilita[nome] ?? 0) : null; };
  const specPosseduti = new Set((base.specializzazioni ?? []).map((s) => s.id));
  const difeseVa = difeseAbilita ? vaEquip(difeseAbilita) : null;

  // Parate con lo Scudo (§7.4.11): Difese + modificatori propri dello Scudo − FOR insufficiente (§7.1.6)
  const scudiAttivi = protezioni.filter((p) => p.tipo === 'scudo');
  for (const p of scudiAttivi) {
    const d = cat.perRif.get(oggetti.find((o) => o.uid === p.uid)?.voce.rif ?? '');
    if (!d?.parata || difeseVa === null) continue;
    const calcola = (par) => ({ ravvicinata: difeseVa + par.ravvicinata - p.forMancante, distanza: difeseVa + par.distanza - p.forMancante });
    p.parata = { ...calcola(d.parata), modificatori: d.parata, difese: difeseVa };
    p.alternative = (d.profili_alternativi ?? []).map((a) => ({ condizione: a.condizione, parata: a.parata ? calcola(a.parata) : null, ar: a.ar ?? null }));
  }
  if (scudiAttivi.length > 1) {
    avvisi.push(`Due o più scudi imbracciati (${scudiAttivi.map((x) => x.nome).join(', ')}): non sommano la protezione, vale soltanto il contributo maggiore (Armamenti §7.4).`);
  }
  // Parata a distanza con un'arma: Giocatore §5.9 (dai dati, regole.json → difese)
  const parataDistanzaArma = dati.regole?.difese?.parata_distanza_arma ?? null;

  // §7.15.1: con un Innesto di Interfaccia Neurale in uso, le armi con SIN ricevono +SIN al VA per colpire
  const interfaccia = oggetti.find((x) => x.attivo && x.def?.innesto === 'interfaccia_neurale') ?? null;
  const sin = interfaccia ? tabellaSin(dati) : new Map();
  const sinArma = (o, d) => {
    if (!interfaccia || o.voce?.sin_rimosso) return null;
    if (o.voce?.modulatore_neurale && d?.modulatore_neurale && (base.classi ?? []).includes(d.modulatore_neurale.classe)) return { valore: d.modulatore_neurale.sin, fonte: `modulatore neurale, ${interfaccia.nome}` };
    return sin.has(d?.rif) ? { valore: sin.get(d.rif).valore, fonte: interfaccia.nome } : null;
  };

  // §7.3: accessori in uso montati su un'arma, oppure su un mirino montato su un'arma (moduli di
  // visione, §7.3.3). Per ogni gruppo esclusivo (mirino, riduzione del rumore, supporto, modulo di
  // visione) vale un solo accessorio per arma: il primo della lista.
  const accessoriArma = (w) => {
    const diretti = montatiSu(w.uid).filter((x) => puoMontare(x, w));
    const suMirini = diretti.filter((x) => x.def?.mirino).flatMap((m) => montatiSu(m.uid).filter((x) => puoMontare(x, m)));
    const gruppi = new Map();
    const out = [];
    for (const x of [...diretti, ...suMirini]) {
      const g = x.def?.gruppo_esclusivo;
      if (g && gruppi.has(g)) {
        avvisi.push(`Su ${w.nome} c’è già ${gruppi.get(g).nome}: ${x.nome} non ha effetto (un solo accessorio di questo tipo per arma, §7.3).`);
        continue;
      }
      if (g) gruppi.set(g, x);
      out.push(x);
    }
    return out;
  };

  // §7.20: scorte di munizioni della lista compatibili con un'arma: stessa famiglia (§7.20.9) oppure
  // compatibilità espressa (razzi, celle, serbatoi, dardi)
  const famigliaMunizioni = tabellaMunizioniArmi(dati);
  const munizioniInLista = oggetti.filter((x) => x.tipo === 'munizioni' && x.def && !x.deposito);
  // §7.20.3: granate della lista (munizioni o armi da lancio) che un lanciatore può caricare
  const granateInLista = oggetti.filter((x) => x.def?.esplosivo && x.def?.compatibile_con && !x.deposito);
  const granateDi = (rif) => granateInLista.filter((x) => x.def.compatibile_con.includes(rif))
    .map((x) => ({ uid: x.uid, nome: x.nome, rif: x.def.rif, esplosivo: { nome: x.def.nome, ...x.def.esplosivo } }));
  const scorteDi = (rif) => {
    const fam = famigliaMunizioni.get(rif) ?? null;
    return {
      famiglia: fam,
      scorte: munizioniInLista.filter((x) => (fam && x.def.munizione?.famiglia === fam) || x.def.compatibile_con?.includes(rif))
        .map((x) => ({ uid: x.uid, nome: x.nome, quantita: x.voce.quantita })),
    };
  };

  // §5.13: bonus di Caratteristica al danno per un'Abilità d'attacco; null se non si applica
  const regoleCar = dati.regole?.danno_caratteristica ?? null;
  const bonusCaratteristicaArma = (nomeAbilita, proprieta) => {
    const sigla = regoleCar ? caratteristicaDanno(nomeAbilita, dati) : null;
    if (!sigla || !base.caratteristiche[sigla]) return null;
    const escluse = proprieta.map((p) => String(p.nome ?? p)).filter((n) => (regoleCar.proprieta_escluse ?? []).includes(n));
    const valore = base.caratteristiche[sigla].valore;
    return { sigla, valore, bonus: escluse.length ? 0 : bonusDannoCaratteristica(valore, base.livello ?? 1, dati.regole), esclusoDa: escluse[0] ?? null };
  };

  // §5.13: riga del bonus di Caratteristica al danno, con il tetto del livello quando scatta
  const rigaBonusCaratteristica = (bc) => rigaBonus(bc, bonusDannoCaratteristica(bc.valore, Number.MAX_SAFE_INTEGER, dati.regole), base.livello);

  // Armi impugnate: VA per colpire, danno, Parata
  const armi = [];
  const profiloArma = (o, dBase, extra = {}) => {
    // A.166 (16/10/2026): la CyberArma usa sempre Armi da mischia; famiglia, Specializzazione e Manovre
    // vengono dalla manifestazione attiva (src/manifestazione.js)
    const d = conManifestazione(dBase, o.voce, base.classi ?? []);
    const nomeAbilita = d?.abilita ?? o.voce.personalizzato?.abilita ?? null;
    const a = nomeAbilita ? abilitaPer(nomeAbilita) : null;
    const spec = d?.specializzazione && specPosseduti.has(d.specializzazione)
      ? dati.specializzazioni.specializzazioni.find((s) => s.id === d.specializzazione) : null;
    // §7.1.6: penalità pari alla differenza fra FOR richiesta e Forza posseduta (valori, non modificatori)
    const forPen = d?.for_richiesta ? Math.max(0, d.for_richiesta - FOR) : 0;
    const armatura = o.tipo === 'arma_ravvicinata' ? attacchiRavv : attacchiDist;
    const acc = accessoriArma(o);
    // lotto 210 (A.271): il focalizzatore della CyberArma (+1 VA d'attacco, +1 Parata e +1 danno per il Verde, +3 danno per il
    // Bianco…): un bonus per colore, dai dati, calcolato e non scritto nella voce. Il Custode usa la tabella per Grado.
    // **Lotto 240 (A.308): qui il bonus NON si somma.** Vale «con l'arma manifestata» (§7.25.5) e lo stato di manifestazione sta
    // nella sessione, che questo calcolo non vede: l'oggetto `focalizzatore` porta i tre numeri e `src/condizioni.js` li aggiunge,
    // una volta, solo se l'arma è attivata. A riposo VA, Parata e danno sono quelli dell'arma spenta.
    const foc = bonusFocalizzatore(o.voce, base.classi ?? [], dati);
    if (foc?.sconosciuto) avvisi.push(`${o.nome}: il focalizzatore «${foc.sconosciuto}» non è fra quelli del manuale (Bianco, Rosso, Blu, Verde, Viola): nessun bonus.`);
    const nomeFoc = foc && !foc.sconosciuto ? `Focalizzatore ${foc.colore} (CyberArma, §7.25)` : null;
    const componenti = a ? [
      { nome: `VA ${a.nome}`, valore: a.totale, fonte: 'regole' },
      spec ? { nome: `Specializzazione in ${spec.nome}`, valore: spec.effetto.va ?? 0, fonte: 'regole' } : null,
      // §7.1.3: Precisa X concede +X VA alle Prove per colpire con l'arma
      ...(d?.proprieta ?? []).filter((p) => p.effetto?.va).map((p) => ({ nome: `${nomeProprieta(p)} (${o.nome})`, valore: p.effetto.va })),
      d?.modificatore_va ? { nome: 'Modificatore VA dell’arma', valore: d.modificatore_va } : null,
      // §7.15.1: un solo SIN per Prova. La spada donatrice del modulo (CyberArma, Armamenti 0.74 §7.25.4) perde il suo
      // SIN (`sin_rimosso` sulla voce, lo scrive la consegna del Direttore); il modulatore neurale della CyberArma dà SIN 1
      // al solo Tecnomante con l'interfaccia collegata (§7.25.2, `modulatore_neurale` sulla voce dell'esemplare)
      sinArma(o, d) ? { nome: `SIN ${sinArma(o, d).valore} (${sinArma(o, d).fonte}, §7.15.1)`, valore: sinArma(o, d).valore } : null,
      forPen ? { nome: `FOR ${FOR} su ${d.for_richiesta} richiesta (§7.1.6)`, valore: -forPen } : null,
      armatura ? { nome: 'Armatura (§7.11.1)', valore: armatura } : null,
      // §7.3.1: Smorzatore e Silenziatore peggiorano il VA per colpire
      ...acc.filter((x) => x.def?.effetto_arma?.va).map((x) => ({ nome: `${x.nome} (§7.3.1)`, valore: x.def.effetto_arma.va })),
      // effetti «attacco» dell'equipaggiamento (Assistenza offensiva dell'elmetto, §7.21.2)
      ...bonusAttacco.filter((b) => valePer(b, o.tipo)).map((b) => ({ nome: b.nome, valore: b.valore })),
    ].filter(Boolean) : [];
    const va = a ? componenti.reduce((s, c) => s + c.valore, 0) : null;
    // §8.8.1: +1 danno della Specializzazione, salvo le armi che lo escludono (SA30, Danno calibrato: risposta A.12)
    const bonusDanno = spec && d.specializzazione_danno !== false ? spec.effetto.danno ?? 0 : 0;
    // accessori dell'arma e effetti «danno» dell'equipaggiamento (Colpo assistito, §7.14.2): bonus ordinari (§5.13)
    const dannoAccessori = acc.reduce((s, x) => s + (x.def?.effetto_arma?.danno ?? 0), 0) + dannoEquip.filter((b) => valePer(b, o.tipo)).reduce((s, b) => s + b.valore, 0);
    const dannoBase = d?.danno ?? (o.voce.personalizzato?.danno ? { una_mano: o.voce.personalizzato.danno, due_mani: null } : null);
    // §5.13: bonus di Caratteristica al danno (Caratteristica dell'Abilità dell'arma, Armi pesanti INT),
    // salvo le esclusioni espresse delle schede (Danno calibrato)
    // munizioni esplosive (granate e razzi, Armamenti §7.20.3–7.20.4): regole.json → danno_caratteristica.esplosivi,
    // A.86 (E&L del 03/10/2026): danno della tabella senza bonus di Caratteristica
    const esplosiva = !!(d?.danno_da_munizione || d?.esplosivo) && regoleCar?.esplosivi?.senza_bonus === true;
    const bonusCar0 = bonusCaratteristicaArma(nomeAbilita, d?.proprieta ?? []);
    const bonusCaratteristica = bonusCar0 && esplosiva ? { ...bonusCar0, bonus: 0, esclusoDa: 'Munizione esplosiva (danno della tabella, A.86)' } : bonusCar0;
    const dannoCar = bonusCaratteristica?.bonus ?? 0;
    const proprietaParata = (d?.proprieta ?? []).filter((p) => p.effetto?.parata_va);
    const parataVa = proprietaParata.reduce((s, p) => s + p.effetto.parata_va, 0);
    const difese = difeseVa;
    // Parata con l'arma: Difese + proprietà difensive − penalità FOR dell'arma (§7.1.3, §7.1.6);
    // a distanza si aggiunge la penalità del Giocatore §5.9 (−8 VA con un'arma)
    const parata = o.tipo === 'arma_ravvicinata' && difese !== null && d ? {
      va: difese + parataVa - forPen,
      distanza: parataDistanzaArma === null ? null : difese + parataVa - forPen + parataDistanzaArma,
      // proprietà difensive dell'arma: la provenienza delle Difese le mostra (valgono solo nella Parata)
      proprieta: proprietaParata.map((p) => ({ nome: `${nomeProprieta(p)} (${o.nome})`, valore: p.effetto.parata_va })),
      componenti: [
        { nome: `VA ${difeseAbilita}`, valore: abilitaPer(difeseAbilita).totale, fonte: 'regole' },
        ...(componentiEquip[difeseAbilita] ?? []).map((c) => ({ nome: c.etichetta, valore: c.valore })),
        ...proprietaParata.map((p) => ({ nome: `${nomeProprieta(p)} (${o.nome})`, valore: p.effetto.parata_va })),
        forPen ? { nome: `FOR insufficiente (${o.nome})`, valore: -forPen } : null,
      ].filter(Boolean),
    } : null;
    // §7.7: «FOR × 3» nella colonna Max Q: la gittata dipende dalla Forza del personaggio
    const gittataQ = d?.gittata_q ?? (d?.gittata_per_for ? FOR * d.gittata_per_for : null);
    // provenienza del danno (src/provenienza.js): dado dell'arma e bonus fissi, uno per riga
    const righeDanno = dannoBase ? [
      riga('Danno dell’arma', dannoBase.una_mano ?? dannoBase.due_mani ?? '—', dannoBase.una_mano && dannoBase.due_mani ? `a due mani ${dannoBase.due_mani}` : null),
      ...(bonusCaratteristica ? [rigaBonusCaratteristica(bonusCaratteristica)] : []),
      ...(spec ? [riga(`Specializzazione in ${spec.nome}`, bonusDanno, d.specializzazione_danno === false ? 'esclusa dalla scheda dell’arma (A.12)' : '§8.8.1')] : []),
      ...acc.filter((x) => x.def?.effetto_arma?.danno !== undefined).map((x) => riga(x.nome, x.def.effetto_arma.danno, 'accessorio (§7.3)')),
      ...dannoEquip.filter((b) => valePer(b, o.tipo)).map((b) => riga(b.nome, b.valore, 'effetto dell’oggetto')),
    ] : null;
    armi.push({
      uid: o.uid, rif: d?.rif ?? null, nome: o.nome, tipo: o.tipo, abilita: nomeAbilita, va, componenti,
      // lotto 206: la riga che dice se non tutti i valori di questa voce vengono dall'edizione corrente del
      // manuale, e **null** quando è tutta corrente — il segno si spegne da sé (come il ⚑ del Bestiario, 204)
      rigaEdizione: rigaProvenienzaVoce(d, edizioneDelFile(d?.rif, dati)),
      // lotto 252: che cosa alimenta una CyberArma (PM personali, CM, NeC) e quanto dura una carica. Qui siamo nel
      // calcolo a riposo, che non vede la sessione (principio 3): le cariche di adesso le aggiunge la scheda.
      rigaFonte: rigaAlimentazione(o.voce, dati),
      righeDanno,
      danno: dannoBase ? { una_mano: aggiungiDanno(dannoBase.una_mano, bonusDanno + dannoAccessori + dannoCar), due_mani: aggiungiDanno(dannoBase.due_mani, bonusDanno + dannoAccessori + dannoCar) } : null,
      dannoAccessori, bonusCaratteristica,
      // lotto 210: il focalizzatore, perché la scheda e «Attacca!» possano dirlo e i test provarlo
      // lotto 235 (A.246): la Corruzione e del singolo frammento Viola, quindi del record e non del profilo
      corruzioneFrammento: o.voce.esemplare?.corruzione ?? null,
      focalizzatore: foc && !foc.sconosciuto ? { colore: foc.colore, va: foc.va, parata: foc.parata, danno: foc.danno, custode: foc.custode, nomeRiga: nomeFoc, paragrafo: foc.paragrafo ?? null,
        dichiarato: !o.voce.esemplare?.focalizzatore && !!dichiarazioneDeiDati(o.voce, dati), senzaNumero: foc.senzaNumero, condizionale: foc.condizionale, proprietaDanno: foc.proprietaDanno,
        // lotto 235: il ×2 del Bianco contro l'Oscura Simmetria, scritto nella forma della A.199 sul danno **completo**
        // — «(1d8+4)×2», cioè (danno+3)×2 e mai danno×2+3 — e la condizione del Plasma o dell'Elettricità, che l'app
        // scrive e non applica (§5.24: la PS Tempra, il −2 VA, il blocco delle Azioni e i Round sono del Direttore).
        dannoCondizionale: dannoCondizionaleCristallo(aggiungiDanno(dannoBase?.una_mano ?? dannoBase?.due_mani, bonusDanno + dannoAccessori + dannoCar + (foc?.danno ?? 0)), foc.condizionale),
        effettoSulBersaglio: condizioneSulBersaglio(foc.effettoSulBersaglio),
        corruzioneDalFrammento: foc.corruzioneDalFrammento ?? null, eccezionale: foc.eccezionale === true,
      } : null,
      ...(d?.rif ? (({ famiglia, scorte }) => ({ famigliaMunizioni: famiglia, scorte }))(scorteDi(d.rif)) : { famigliaMunizioni: null, scorte: [] }),
      accessori: acc.map((x) => ({ uid: x.uid, nome: x.nome, rif: x.def?.rif ?? null })),
      // §7.3: il mirino riduce la sola penalità di distanza, entro il proprio limite
      mirino: (() => { const m = acc.find((x) => x.def?.mirino); return m ? { nome: m.nome, ...m.def.mirino } : null; })(),
      // §7.3.2: supporti di tiro, bonus solo in appoggio
      condizionali: va === null ? [] : acc.filter((x) => x.def?.bonus_condizionato).map((x) => ({ nome: x.nome, va: x.def.bonus_condizionato.va, vaTotale: va + x.def.bonus_condizionato.va, condizione: x.def.bonus_condizionato.condizione })),
      dannoDaMunizione: !!d?.danno_da_munizione,
      munizioneRiferimento: d?.danno_da_munizione ? munizioneDiRiferimento(d.munizioni?.riferimento, dati) : null,
      // §7.20.3: granate compatibili nella lista; quella caricata (sessione) cambia danno, AC, RS e proprietà
      // (src/condizioni.js → applicaGranata). Bonus fissi al danno della munizione, come nella SD.
      ...(d?.danno_da_munizione && d.rif ? { granate: granateDi(d.rif), bonusDannoMunizione: bonusDanno + dannoCar } : {}),
      // granata da lancio: la quantità della voce sono le granate da lanciare
      ...(eGranata(d) ? { granata: { quantita: Number.isInteger(o.voce.quantita) ? o.voce.quantita : 1 } } : {}),
      bonusDanno, mani: d?.mani ?? null, portataQ: d?.portata_q ?? null, gittataQ,
      gittataFormula: d?.gittata_per_for ? `FOR ${FOR} × ${d.gittata_per_for}` : null,
      ac: d?.ac ?? null, inc: d?.inc ?? null, mov: d?.mov ?? 0, modalita: d?.modalita ?? [],
      munizioni: d?.munizioni ?? null,
      attivazione: d?.attivazione ?? null, manovre: d?.manovre ?? [], naturaDanno: d?.natura_danno ?? null,
      // A.158: costo, durata e malus dell'attivazione per Classe (CyberArma, src/attivazione-arma.js)
      usoPerClasse: usoPerClasseDellaVoce(o.voce, d, dati),
      // lotto 219: i poteri cromatici di un'arma-Artefatto (Spada dei Tre Riflessi, src/poteri-arma.js)
      poteriArma: d?.poteri_arma ?? null,
      proprieta: proprietaDaMostrare(d), parata, personalizzato: o.personalizzato,
      // §7.5.1: riserva di Chroma integrata (Bordone Templare…), mostrata accanto all'arma
      contenitore: extra.moduloDi ? null : (infoArtefatto(d, dati)?.contenitore ?? null),
      specializzazione: spec ? `Specializzazione in ${spec.nome}` : null,
      // A.166: la forma manifestata (null per le armi che non ne hanno), con le sue Manovre
      manifestazione: d?.manifestazione ?? null,
      manifestazioni: manifestazioniDi(dBase),
      // lotto 254: la scelta libera cade con le proprietà da Custode (A.309); il motivo si legge accanto
      manifestazioneLibera: sceltaLibera(dBase, base.classi ?? [], { proprietaCustode: alimentazioneDellaVoce(o.voce, dati).proprietaCustode }),
      ...(motivoFormaFissa(dBase, base.classi ?? [], { proprietaCustode: alimentazioneDellaVoce(o.voce, dati).proprietaCustode }) ? { manifestazioneMotivo: motivoFormaFissa(dBase, base.classi ?? [], { proprietaCustode: alimentazioneDellaVoce(o.voce, dati).proprietaCustode }) } : {}),
      ...extra,
    });
    if (!a && o.personalizzato) avvisi.push(`${o.nome}: arma personalizzata senza Abilità, VA non calcolato.`);
  };
  for (const o of oggetti.filter((x) => x.attivo && (x.tipo === 'arma_ravvicinata' || x.tipo === 'arma_distanza'))) {
    profiloArma(o, o.def);
    // A.279: un modulo che si impiega solo montato su un oggetto compatibile (il Modulo al plasma Banshee) non è un'arma
    // autonoma: se l'inventario non ha l'oggetto su cui si monta, la scheda lo dice (avvisa, non blocca)
    const ospiti = o.def?.montabile_su ?? [];
    if (ospiti.length && !oggetti.some((x) => x.attivo !== false && ospiti.includes(x.def?.rif))) {
      const nomi = ospiti.map((r) => catalogo(dati).perRif.get(r)?.nome ?? r).join(' o ');
      avvisi.push(`${o.nome}: si impiega solo montato su un Banshee compatibile (${nomi}), e nell'inventario non c'è (A.279).`);
    }
    applicaMunizione(armi.at(-1), armi.at(-1).munizioneRiferimento);
    // §7.7: le penalità MOV delle armi impugnate si sottraggono una sola volta al budget di movimento
    if (o.def?.mov) movimentoQ += o.def.mov;
    // §7.8: un modulo integrato usa la propria Abilità, gittata, INC, capacità e modalità; si sceglie
    // il profilo prima di ogni attacco. PI, Qualità e MOV sono quelli dell'arma principale.
    for (const m of moduliDi(o.def, cat)) {
      profiloArma({ ...o, uid: `${o.uid}:${m.id}`, nome: m.nome, tipo: m.tipo, personalizzato: false }, m, { moduloDi: o.nome, mov: 0 });
      applicaMunizione(armi.at(-1), armi.at(-1).munizioneRiferimento);
    }
  }

  // Armi che proteggono anche come Scudo (Rainy Dayer aperta, §7.14.6): AR passiva e Parata come
  // uno Scudo, con i modificatori propri e la FOR insufficiente dell'arma (§7.1.6)
  for (const o of oggetti.filter((x) => x.attivo && x.def?.scudo_integrato)) {
    const s = o.def.scudo_integrato;
    const forMancante = o.def.for_richiesta ? Math.max(0, o.def.for_richiesta - FOR) : 0;
    const calcola = (par) => ({ ravvicinata: difeseVa + par.ravvicinata - forMancante, distanza: difeseVa + par.distanza - forMancante });
    protezioni.push({
      uid: `${o.uid}:scudo`, nome: `${o.nome} (${s.condizione})`, tipo: 'scudo', categoria: null, taglia: null,
      ar: s.ar, penalita: {}, forRichiesta: o.def.for_richiesta ?? null, forMancante, personalizzato: false, mov: 0,
      parata: difeseVa === null ? null : { ...calcola(s.parata), modificatori: s.parata, difese: difeseVa },
      alternative: [], proprieta: [], rinforziAmmessi: null, supporti: null, daArma: true,
    });
  }

  // Attacchi con lo Scudo imbracciato (Scudo Punisher §7.4.1, lama delle Guardie Sacre §7.4.10)
  for (const p of scudiAttivi) {
    const d = cat.perRif.get(oggetti.find((o) => o.uid === p.uid)?.voce.rif ?? '');
    const att = d?.attacco;
    if (!att) continue;
    const a = abilitaPer(att.abilita);
    const componenti = a ? [
      { nome: `VA ${a.nome}`, valore: a.totale, fonte: 'regole' },
      p.forMancante ? { nome: `FOR ${FOR} su ${d.for_richiesta} richiesta (§7.1.6)`, valore: -p.forMancante } : null,
      attacchiRavv ? { nome: 'Armatura (§7.11.1)', valore: attacchiRavv } : null,
    ].filter(Boolean) : [];
    // risposta A.10: stato al tavolo che cambia il danno (lama estratta); a riposo vale il profilo base
    const stato = att.stato ? { chiave: `${p.uid}:${att.stato.id}`, nome: att.stato.nome, nomeOpposto: att.stato.nome_opposto, danno: att.stato.danno, costo: att.stato.costo } : null;
    armi.push({
      uid: `${p.uid}:attacco`, nome: `${d.nome} (attacco${att.condizione ? `, ${att.condizione}` : stato ? `, ${stato.nomeOpposto}` : ''})`, tipo: 'arma_ravvicinata',
      abilita: att.abilita, va: a ? componenti.reduce((x, c) => x + c.valore, 0) : null, componenti,
      ...(() => {
        const bc = bonusCaratteristicaArma(att.abilita, []);
        return {
          danno: { una_mano: aggiungiDanno(att.danno, bc?.bonus ?? 0), due_mani: null }, bonusCaratteristica: bc,
          righeDanno: [riga('Danno dello Scudo', att.danno), ...(bc ? [rigaBonusCaratteristica(bc)] : [])],
        };
      })(),
      dannoDaMunizione: false, bonusDanno: 0, mani: att.mani,
      portataQ: att.portata_q, gittataQ: null, gittataFormula: null, ac: null, inc: null, mov: 0, modalita: [], munizioni: null,
      proprieta: att.note ? [{ nome: 'Manovre e requisiti', testo: att.note }] : [], parata: null, personalizzato: false,
      // manovre: [] — la scheda dell'arma nella SD le legge; quelle dello scudo stanno nelle note
      manovre: [], attivazione: null, naturaDanno: null, specializzazione: null, daScudo: true, statoAlternativo: stato,
    });
  }

  // Mani impegnate: arma a due mani con scudo, più di due mani
  const scudi = oggetti.filter((x) => x.attivo && x.tipo === 'scudo');
  const impugnate = oggetti.filter((x) => x.attivo && (x.tipo === 'arma_ravvicinata' || x.tipo === 'arma_distanza'));
  for (const w of impugnate.filter((x) => x.def?.mani === 2)) {
    if (scudi.length) avvisi.push(`${w.nome} è un’arma a due mani, ma c’è uno scudo imbracciato (${scudi.map((x) => x.nome).join(', ')}).`);
  }
  const mani = impugnate.reduce((s, x) => s + maniDi(x.def), 0) + scudi.length;
  if (mani > 2) avvisi.push(`Mani impegnate: ${mani} (armi impugnate e scudi imbracciati) su 2.`);

  // Accessori montati: dove non si possono montare, o montati su un oggetto non attivo
  const perUid = new Map(oggetti.map((o) => [o.uid, o]));
  const operativo = (su) => (su.def?.mirino ? su.attivo && operativo(perUid.get(su.voce.montato_su) ?? {}) && puoMontare(su, perUid.get(su.voce.montato_su)) : !!su.attivo);
  const NON_ATTIVO = { armatura: 'indossata', elmetto: 'indossato', accessorio: 'montato su un’arma impugnata' };
  for (const x of rinforziDaSoli.filter((r) => r.conArmatura && regoleDaSolo.con_armatura_indossata !== 'vale')) {
    avvisi.push(`${x.nome} è indossato da solo, ma c’è un’armatura indossata: per contare va montato su di lei («Montata su:»), un solo rinforzo compatibile (§7.11.2).`);
  }
  for (const x of accessoriMontati) {
    const su = perUid.get(x.voce.montato_su);
    if (!su) avvisi.push(`${x.nome} è montato su un oggetto che non è più nella lista.`);
    else if (!puoMontare(x, su)) avvisi.push(`${x.nome} non si monta su ${su.nome}: nessun effetto.`);
    else if (!operativo(su)) avvisi.push(`${x.nome} è montato su ${su.nome}, che non è ${NON_ATTIVO[su.tipo] ?? 'impugnata'}: nessun effetto.`);
  }

  // risposta A.21: fonti di Corruzione passiva nella lista (Chroma Viola), ovunque siano
  for (const o of oggetti.filter((x) => !x.fuoriCatalogo && x.def?.corruzione_passiva)) {
    const cp = dati.regole?.corruzione?.[o.def.corruzione_passiva];
    if (cp) avvisi.push(`${o.nome}: ${cp.avviso}`);
  }

  // §7.10: la somma dei costi degli Artefatti sintonizzati non supera la capacità del personaggio
  const rs = regoleSintonizzazione(dati);
  // Magia §27.1: i Consumabili (SnT 0, niente sintonizzazione) non entrano nel budget: hanno la loro sezione (src/consumabili-mistici.js)
  const artefatti = oggetti.filter((o) => !o.fuoriCatalogo).map((o) => ({ o, a: infoArtefattoVoce(o, dati) })).filter((x) => x.a && !x.a.consumabile);
  let sintonizzazione = null;
  if (rs && artefatti.length) {
    const gradi = Math.min(Math.max(base.gradiComplessivi ?? 1, 1), rs.capacita_per_gradi.length);
    const talento = (base.talenti ?? []).includes(rs.talento.nome);
    const daGradi = rs.capacita_per_gradi[gradi - 1] + (talento ? rs.talento.bonus : 0);
    // Giocatore §5.21: la fascia di Umanità riduce la Capacità complessiva, Talenti compresi, fino a 0
    const umn = base.umanita ?? null;
    const modUmn = umn?.modificatori?.sintonizzazione ?? 0;
    const capacita = modUmn ? Math.max(umn.sintonizzazioneMinimo ?? 0, daGradi + modUmn) : daGradi;
    const righe = [
      riga(`${gradi} Grad${gradi === 1 ? 'o' : 'i'} complessiv${gradi === 1 ? 'o' : 'i'}`, rs.capacita_per_gradi[gradi - 1], 'Armamenti §7.10, Magia §26.1'),
      ...(talento ? [riga(rs.talento.nome, rs.talento.bonus, 'Talento')] : []),
      ...(modUmn ? [riga(`Umanità ${umn.valore} (${umn.condizione})`, capacita - daGradi, capacita - daGradi !== modUmn ? `${modUmn}, fino a un minimo di ${umn.sintonizzazioneMinimo ?? 0} (Giocatore §5.21)` : 'Giocatore §5.21')] : []),
    ];
    // §7.10; A.59: un Artefatto nel deposito comune resta sintonizzato e occupa la capacità, finché non si interrompe
    // §7.10: un Artefatto con sole proprietà passive (SnT 0) non si sintonizza
    // CyberArma (Armamenti 0.74 §7.25): la SnT dipende dall'impiego (Custode 1, Tecnomante 2), dalla Classe del personaggio
    const sntDi = (a) => { const p = a.sintonizzazione_per_classe; const c = p ? (base.classi ?? []).find((x) => Number.isInteger(p[x])) : null; return c ? p[c] : a.sintonizzazione; };
    const elenco = artefatti.map(({ o, a }) => ({ uid: o.uid, nome: o.nome, costo: sntDi(a), potenza: a.potenza, tipologia: a.tipologia, sintonizzabile: a.sintonizzabile !== false, sintonizzato: a.sintonizzabile !== false && o.voce.sintonizzato === true && !(o.deposito && rs.deposito?.interrompe !== false), deposito: o.deposito }));
    const usata = elenco.filter((x) => x.sintonizzato).reduce((s, x) => s + x.costo, 0);
    sintonizzazione = { capacita, usata, gradi, talento: talento ? rs.talento.nome : null, artefatti: elenco, umanita: capacita - daGradi, provenienza: provenienza(righe, capacita) };
    if (usata > capacita) avvisi.push(`Sintonizzazioni oltre la capacità: ${usata} su ${capacita}. Il personaggio sceglie quali interrompere (§7.10).`);
  }

  // Equipaggiamento §10.10, Magia §28.1 (Hachimaki della Disciplina Interiore): sconto sul costo in PM delle Tecniche Interiori
  // personali, solo con l'oggetto in uso (indossato) e sintonizzato; più fonti non si sommano, vale la più favorevole
  const scontoTecniche = (() => {
    const fonti = oggetti.filter((o) => o.attivo && o.def?.sconto_tecniche).map((o) => {
      const s = o.def.sconto_tecniche;
      const sint = sintonizzazione?.artefatti.find((e) => e.uid === o.uid)?.sintonizzato === true;
      return { uid: o.uid, nome: o.nome, pm: s.pm, minimo: s.minimo ?? 1, fonte: s.fonte ?? null, attivo: s.richiede_sintonizzazione === false || sint };
    });
    const valide = fonti.filter((f) => f.attivo).sort((a, b) => b.pm - a.pm);
    return valide.length ? { ...valide[0], inattivi: fonti.filter((f) => !f.attivo).map((f) => f.nome), doppioni: valide.slice(1).map((f) => f.nome) }
      : fonti.length ? { pm: 0, inattivi: fonti.map((f) => f.nome), doppioni: [], uid: null, nome: null } : null;
  })();

  // Equipaggiamento §7.10: chip senza Processore installato; un solo chip alla volta nell'alloggiamento
  const chip = oggetti.filter((x) => x.attivo && x.def?.richiede_innesto);
  for (const x of chip.filter((o) => !conInnesto(o))) avvisi.push(`${x.nome}: nessun effetto senza un Processore neurale di Abilità installato (Equipaggiamento §7.10).`);
  const chipInseriti = chip.filter(conInnesto);
  if (chipInseriti.length > (dati.regole?.impianti?.chip?.attivi_massimo ?? 1)) avvisi.push(`Chip in uso: ${chipInseriti.map((x) => x.nome).join(', ')}. Il Processore ne attiva uno alla volta (Equipaggiamento §7.10).`);

  // §7.19.3: «È consentita una sola UMC operativa per utilizzatore»
  const unici = new Map();
  for (const x of oggetti.filter((o) => o.attivo && o.def?.uno_per_personaggio)) {
    const k = x.def.uno_per_personaggio;
    if (unici.has(k)) avvisi.push(`${x.nome}: ne vale una sola per personaggio, già in uso ${unici.get(k).nome}.`);
    else unici.set(k, x);
  }

  for (const x of oggetti.filter((o) => o.fuoriCatalogo)) avvisi.push(`«${x.voce.rif}» non è più nel catalogo: resta in lista senza effetti.`);

  // AR a riposo (docs/ricognizione-ar-pi.md): al tavolo la ricalcola applicaCondizioni (src/condizioni.js)
  const ar = calcolaAR({ protezioni, effettiOggetti, rinforziDaSoli, correzioniMaster: base.correzioniMaster ?? [] }, dati, { talenti: base.talenti ?? [] });

  return {
    oggetti,
    armi,
    protezioni,
    // rinforzi indossati senza armatura su cui montarli (regole.json → rinforzi.da_solo)
    rinforziDaSoli,
    ar,
    // «Modifica master»: le correzioni dell'AR servono anche al ricalcolo al tavolo (src/condizioni.js)
    ...(base.correzioniMaster?.length ? { correzioniMaster: base.correzioniMaster } : {}),
    // oggetti con Punti Integrità da tracciare (Armamenti §7.2.1)
    integrita: dati.regole?.integrita ? oggettiConPi(oggetti, dati) : [],
    // A.47: oggetti senza PI a catalogo, per il campo «PI (definito dal Direttore)»
    senzaPi: dati.regole?.integrita ? oggettiSenzaPi(oggetti, dati) : [],
    // A.162 (16/10/2026): oggetti con la proprietà Indistruttibile e oggetti con l'Integrità da definire
    indistruttibili: dati.regole?.integrita ? oggettiIndistruttibili(oggetti, dati) : [],
    integritaDaDefinire: dati.regole?.integrita ? oggettiIntegritaDaDefinire(oggetti, dati) : [],
    zaino: oggetti.filter((o) => !o.attivo),
    equipAbilita,
    componentiEquip,
    zeriEquip,
    effettiOggetti,
    bonusAttacco,
    bonusDanno: dannoEquip,
    // attivazioni di Artefatti con durata (Guanti da Combattimento Mistico, Armamenti §7.24): l'effetto vale con
    // la condizione «attivazione:<uid>» accesa al tavolo (src/condizioni.js), l'oggetto in uso e non nel deposito
    // oggetti indossati che danno il profilo dei pugni (Guanti da Combattimento Mistico, Armamenti §7.24): li riconosce
    // «Attacca!» (src/attacco.js → pugniPotenziati). Dal 01/11 (scheda di Lucas 1.0) i Guanti non hanno più un bonus
    // passivo: indossati danno solo il profilo, il +1 VA viene dal Pugno mistico acceso
    pugni: oggetti.filter((o) => o.attivo && !o.deposito && o.def?.profilo_pugni).map((o) => ({ uid: o.uid, nome: o.nome, famiglia: o.def.profilo_pugni.famiglia ?? null })),
    attivazioniArtefatti: oggetti.filter((o) => o.def?.attivazione_artefatto && !o.deposito)
      // `nome` resta quello dell'oggetto; `proprieta` è il nome della proprietà (Pugno mistico)
      .map((o) => ({ ...o.def.attivazione_artefatto, uid: o.uid, nome: o.nome, proprieta: o.def.attivazione_artefatto.nome ?? null, chiave: `attivazione:${o.uid}`, attivo: o.attivo, sintonizzato: o.voce.sintonizzato === true })),
    iniziativa: iniziativaEquip,
    movimentoEquip,
    contenitori: contenitoriRisolti(oggetti, dati),
    abilitaDifese: difeseAbilita,
    movimentoQ,
    movimentoQProtezioni,
    movimentoQScudo,
    lancioPotere,
    forMancanteArmature,
    sintonizzazione,
    scontoTecniche,
    avvisi,
  };
}

// ---------------------------------------------------------------------------
// Indossare e togliere le protezioni (A.110, E&L del 05/10/2026, decisione 120; regole.json → protezioni_rapide.tempi)

const minuti = (n) => `${n} ${n === 1 ? 'minuto' : 'minuti'}`;
const quanto = (n, unita) => (unita === 'AzP' ? `${n} AzP` : minuti(n));

/**
 * Tempi per indossare e togliere una protezione (voce risolta: { tipo, def, voce }). Scudo, elmetto, soprabiti, mantelli,
 * Tabardo consacrato e Sottogiacca IES in AzP; armature per categoria e rinforzi strutturali per kit in minuti; per
 * esoscheletri e servoassistite la procedura della scheda. null se la voce non è una protezione con tempi.
 * @returns {{ gruppo, unita: 'AzP'|'min'|null, indossare, togliere, verbi: [string, string], condizione, scheda: boolean,
 *   copertaDaArmatura: boolean, testo } | null}
 */
export function tempiProtezione(r, dati) {
  const T = dati.regole.protezioni_rapide?.tempi;
  if (!T || !r) return null;
  const rif = r.voce?.rif ?? r.rif ?? null;
  const fai = (gruppo, unita, indossare, togliere, condizione, extra = {}) => {
    const verbi = gruppo === 'rinforzo_strutturale' ? ['montare', 'smontare'] : gruppo === 'scudo' ? ['impugnare', 'riporre'] : ['indossare', 'togliere'];
    const testo = indossare === togliere ? `${quanto(indossare, unita)} per ${verbi[0]} o ${verbi[1]}` : `${verbi[0]} ${quanto(indossare, unita)}, ${verbi[1]} ${quanto(togliere, unita)}`;
    return { gruppo, unita, indossare, togliere, verbi, condizione: condizione ?? null, scheda: false, copertaDaArmatura: false, testo, ...extra };
  };
  const azp = (gruppo, x, extra) => fai(gruppo, 'AzP', x.indossare_azp, x.togliere_azp, x.condizione, extra);
  if (r.tipo === 'scudo' && T.scudo) return azp('scudo', T.scudo);
  if (r.tipo === 'elmetto' && T.elmetto) return azp('elmetto', T.elmetto);
  if (r.tipo === 'armatura') {
    const ps = T.procedura_scheda;
    if (ps && ((ps.famiglie ?? []).includes(r.def?.famiglia) || (ps.categorie ?? []).includes(r.def?.categoria))) {
      return { gruppo: 'armatura', unita: null, indossare: null, togliere: null, verbi: ['indossare', 'togliere'], condizione: null, scheda: true, copertaDaArmatura: false, testo: ps.testo };
    }
    const x = T.armatura?.[r.def?.categoria];
    return x ? fai('armatura', 'min', x.indossare_min, x.togliere_min, T.armatura.condizione) : null;
  }
  if (r.tipo === 'rinforzo') {
    if (T.sottogiacca_ies && (T.sottogiacca_ies.rif ?? []).includes(rif)) return azp('sottogiacca_ies', T.sottogiacca_ies, { copertaDaArmatura: !!T.sottogiacca_ies.coperta_da_armatura });
    if (r.def?.indossabile_da_solo && T.soprabiti_mantelli_tabardo) return azp('soprabiti_mantelli_tabardo', T.soprabiti_mantelli_tabardo);
    const x = T.rinforzo_strutturale?.[String(r.def?.rinforzo?.kit ?? '').toLowerCase()];
    return x ? fai('rinforzo_strutturale', 'min', x.montare_min, x.smontare_min, T.rinforzo_strutturale.condizione) : null;
  }
  return null;
}

/**
 * «Indossa» o «Togli» una protezione (A.110). Nel Round (personaggio in uno scontro aperto) si cambiano solo le
 * protezioni in AzP, che spendono l'Azione; armature, rinforzi strutturali e procedure delle schede richiedono minuti.
 * La Sottogiacca IES si cambia solo senza un'armatura indossata sopra; i rinforzi strutturali sull'armatura tolta.
 * @param verso 'indossa' | 'togli'
 * @param opzioni { inRound, armaturaIndossata }
 * @returns {{ ammesso: boolean, motivo: string|null, azp: number, testo: string|null }}
 */
export function cambioProtezione(r, verso, { inRound = false, armaturaIndossata = false } = {}, dati) {
  const t = tempiProtezione(r, dati);
  const no = (motivo) => ({ ammesso: false, motivo, azp: 0, testo: null });
  if (!t) return { ammesso: true, motivo: null, azp: 0, testo: null };
  if (t.copertaDaArmatura && armaturaIndossata) return no('prima si toglie l’armatura che copre la sottogiacca (A.110)');
  if (t.gruppo === 'rinforzo_strutturale' && armaturaIndossata) return no('i rinforzi strutturali si montano e smontano sull’armatura tolta, con gli strumenti (A.110)');
  const verbo = verso === 'indossa' ? t.verbi[0] : t.verbi[1];
  if (t.scheda) return inRound ? no(`${t.testo} (A.110)`) : { ammesso: true, motivo: null, azp: 0, testo: `Per ${verbo} segui la procedura della scheda.` };
  const n = verso === 'indossa' ? t.indossare : t.togliere;
  if (t.unita === 'AzP') return { ammesso: true, motivo: null, azp: inRound ? n : 0, testo: inRound ? `${n} AzP del tuo turno per ${verbo} (A.110).` : null };
  if (inRound) return no(`per ${verbo} ${n === 1 ? 'serve' : 'servono'} ${minuti(n)}: non si fa durante il Round (A.110)`);
  return { ammesso: true, motivo: null, azp: 0, testo: `${verbo[0].toUpperCase()}${verbo.slice(1)} richiede ${minuti(n)}${t.condizione ? ` (${t.condizione})` : ''}; i benefici valgono a protezione interamente indossata.` };
}

/**
 * Lotto 225 (A.290, Davide 19/11/2026): la condizione con cui un oggetto «non in vendita» si ottiene. Per i quadrelli lunari dei
 * Mutanti: «non sono in vendita e non sono ceduti per alcun baratto. I PG possono riceverli soltanto in dono, dopo essersi guadagnati
 * la fiducia dei Mutanti. Nell'app la voce deve indicare questa condizione: il valore monetario non è un prezzo di acquisto.»
 * Una voce `non_in_vendita` non si compra mai col prezzo, e se ha un `costo` quello è un **valore**, non un prezzo.
 * @returns { testo, valoreNonPrezzo, disponibilita } oppure null se l'oggetto è in vendita
 */
export function condizioneCessione(def) {
  if (!def) return null;
  const c = def.cessione;
  if (def.non_in_vendita !== true && !(c && c.modo === 'solo_dono')) return null;
  const testo = c?.testo ?? 'Non è in vendita: lo cede il Direttore («Aggiungi», oppure «gratis (dato dal DdG)» in modalità master).';
  return {
    testo,
    // lotto 236: il motivo da scrivere sul pulsante «Compra». Il «Non in vendita.» davanti si mette solo se il testo
    // non lo dice già: dal lotto 225 si leggeva «Non in vendita. Non è in vendita: lo cede il Direttore…», e col 235
    // su otto voci in più. Per la balestra lunare, il cui testo comincia «I Mutanti le costruiscono… non per
    // venderle», il davanti serve e resta.
    motivoCompra: /^non\s+(è|sono)?\s*in vendita/i.test(testo) ? testo : `Non in vendita. ${testo}`,
    valoreNonPrezzo: def.non_in_vendita === true && Number.isFinite(def.costo),
    disponibilita: Number.isInteger(c?.disponibilita_campagna) ? c.disponibilita_campagna : null,
    modo: c?.modo ?? null,
  };
}

/**
 * Lotto 254 (rif. 03 del collaudo di Davide del 25/11/2026): la cifra di un oggetto che non è in vendita si legge
 * **una volta sola e in una forma sola**, «Valore indicativo: 7.500 cr».
 *
 * *Il motivo, che va scritto perché la regola non si perda:* nella carta della CyberArma si leggevano insieme
 * «Costo 7500» (la riga della scheda, `descrizioni.js`) e «valore 7.500 cr (non è un prezzo)» (la riga dei dati
 * dell'Inventario) — **due frasi vere che insieme si contraddicono**, e il Direttore deve indovinare quale vale.
 * La cifra resta quella del manuale (A.261, A.265): cambia come si legge, non quanto vale.
 *
 * Chi scrive la cifra di un oggetto passa da qui.
 * @returns { etichetta, valore, indicativo, titolo } oppure null se l'oggetto non ha un costo
 */
export function etichettaValore(def, { numero = (n) => n.toLocaleString('it-IT', { useGrouping: true }) } = {}) {
  if (!def || !Number.isFinite(def.costo)) return null;
  const c = condizioneCessione(def);
  if (!c) return { etichetta: 'Costo', valore: numero(def.costo), indicativo: false, titolo: null };
  return {
    etichetta: 'Valore indicativo',
    valore: `${numero(def.costo)} cr`,
    indicativo: true,
    titolo: `Non è un prezzo d'acquisto: ${c.testo}`,
  };
}
