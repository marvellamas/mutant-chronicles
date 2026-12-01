// Tavolo del Master, pezzo 2 (docs/tavolo-direttore.md): scontro, Iniziativa, Round e turni. Funzioni
// pure sullo stato di uno scontro (un file in scontri/, server.mjs); ogni modifica restituisce un nuovo
// stato con una riga nel registro. Nessun calcolo delle schede: l'Iniziativa dei PG viene da
// calcolaScheda (src/tavolo.js → vistaPlancia), qui si somma il dado e si ordina.
//
// Regole (Giocatore 0.45):
// - §2.14: Iniziativa = Mod DES + Mod INT; «in combattimento si aggiunge 1d10» (regole.json → iniziativa).
// - §5.1, «Parità di Iniziativa»: «A parità di valore agisce prima chi possiede Destrezza più alta; se
//   anche questa è uguale, prevale Intelligenza più alta. Se la parità persiste, gli alleati scelgono il
//   proprio ordine relativo; fra avversari si tira 1d10 e agisce prima chi ottiene il risultato
//   maggiore. Le ulteriori parità si ritirano soltanto fra i contendenti ancora alla pari. Lo spareggio
//   stabilisce l’ordine e non modifica il Valore di Iniziativa.»
// - Stati (regole.json → stati.elenco[].durata): «1+1d3 Round» e simili; la durata si tira quando lo
//   Stato comincia e scala a fine Round; senza un numero di Round («fino a quando…») solo promemoria.
//
// Pezzo 3: i nemici. Un tipo del bestiario (nemici/<id>.json, formato di data/formato_nemici.json) entra
// nello scontro in una o più copie con etichette automatiche («Legionario 1», «Legionario 2»…). Ogni copia
// ha una fotografia del tipo, i propri PV attuali, Ferite, Menomazioni, PM e Stati (A.73, decisioni 7–8);
// l'Iniziativa è quella del tipo più il dado, con le stesse regole di parità (DES e INT dalle Caratteristiche
// del tipo; se una manca, spareggio con 1d10: A.73, decisione 6).
import { iniziativaCreatura, baseIniziativaNemico } from './iniziativa-creature.js';
import { specTiro, motivoFuoriIntervallo } from './tiri.js';
import { fineDurata } from './tecniche.js';
import { segnaUso, azzeraPerRound, vistaCapacita } from './capacita-nemico.js';
import { apriMorente, conCos, togliRound, statoMorente, gradoMorente } from './morente.js';
import { puoEntrareInMorente, feritaDiretta, curaFerita, tornaAttiva, senzaFerite, testoSemplice } from './senza-ferite.js';

/** Ultimo Round di una durata registrata (`al`); i file di prima hanno solo i Round rimasti. */
const fineDi = (d, round) => (Number.isInteger(d.al) ? d.al : round + (d.rimasti ?? 1) - 1);

export const FORMATO_SCONTRO = 'mutant-scontro';
export const VERSIONE_SCONTRO = 1;

/** Dado dell'Iniziativa in combattimento dai dati («1d10» → spec di src/tiri.js). */
export function dadoIniziativa(dati) {
  const m = /^(\d+)d(\d+)$/.exec(String(dati.regole.iniziativa?.dado_in_combattimento ?? ''));
  if (m) return specTiro({ dadi: Number(m[1]), facce: Number(m[2]) });
  // lotto 248: senza il dado nei dati la plancia non si disegnava più, cioè lo scontro non si apriva. Adesso il dado
  // manca e lo dice: l'Iniziativa si tira a mano e si scrive, e i pulsanti «Tira con l'app» non ci sono.
  return { ...specTiro({ dadi: 0, facce: 1 }), mancante: true, formula: 'a mano',
    motivo: 'Manca il dado dell’Iniziativa nei dati (regole.json → iniziativa.dado_in_combattimento): tiralo a mano e scrivi il numero.' };
}

/** Durata di uno Stato in Round dai dati («1+1d3 Round» → spec), oppure null («fino a quando…»). */
export function durataStato(stato) {
  const m = /^(\d+)\s*\+\s*(\d+)d(\d+)\s+Round/.exec(String(stato?.durata ?? ''));
  if (m) return specTiro({ dadi: Number(m[2]), facce: Number(m[3]), fisso: Number(m[1]) });
  const n = /^(\d+)\s+Round/.exec(String(stato?.durata ?? ''));
  return n ? specTiro({ dadi: 0, facce: 1, fisso: Number(n[1]) }) : null;
}

const ora = (adesso) => (adesso ?? new Date()).toISOString();
const conRiga = (s, testo, adesso) => ({ ...s, registro: [...s.registro, { ora: ora(adesso), round: s.round, testo }] });

/**
 * Nuovo scontro con i PG al tavolo. `pg`: [{ chiave, nome, iniziativa, des, int }] (iniziativa effettiva
 * da calcolaScheda, DES e INT per la parità).
 */
export function nuovoScontro({ id, nome, pg = [], adesso = new Date() }) {
  const s = {
    formato: FORMATO_SCONTRO, versione: VERSIONE_SCONTRO, id, nome: nome || `Scontro del ${adesso.toLocaleDateString('it-IT')}`,
    creato: ora(adesso), revisione: 0, stato: 'aperto', round: 1, turno: 0,
    partecipanti: pg.map((p) => ({ id: `pg:${p.chiave}`, tipo: 'pg', chiave: p.chiave, nome: p.nome, lato: 'alleato', base: p.iniziativa, des: p.des ?? null, int: p.int ?? null, d10: null, spareggio: null })),
    ordineAlleati: [], durate: [], registro: [],
  };
  return conRiga(s, `Scontro aperto con ${pg.length ? pg.map((p) => p.nome).join(', ') : 'nessun PG'}.`, adesso);
}

/**
 * **Giocatori che entrano a scontro iniziato** (lotto 265; la guida del 264 aveva trovato che un giocatore spuntato in «Chi è al tavolo»
 * dopo «Nuovo scontro al volo» non entrava: restava solo il partecipante a mano, senza scheda).
 * Quelli al tavolo che non sono già nello scontro (per chiave: un giocatore è un record solo, mai due) entrano come gli altri PG, con
 * l'Iniziativa della scheda come base, e restano «da tirare». Niente che già c'era si tocca: né l'Iniziativa tirata, né il turno, né il Round.
 * Nessun blocco: a metà Round entra lo stesso (chi chiama avvisa il Direttore con `momentoStrano`).
 * @param pg [{ chiave, nome, iniziativa, des, int }] come per nuovoScontro
 * @returns { scontro, aggiunti: [nome], gia: [nome] }
 */
export function aggiungiPgAlTavolo(s, pg = [], adesso) {
  const dentro = new Set(s.partecipanti.filter((p) => p.tipo === 'pg').map((p) => p.chiave));
  const nuovi = [];
  const gia = [];
  const visti = new Set();
  for (const p of pg) {
    if (visti.has(p.chiave)) continue; // la lista lo ripete: una volta sola
    visti.add(p.chiave);
    if (dentro.has(p.chiave)) { gia.push(p.nome); continue; }
    nuovi.push(p);
  }
  if (!nuovi.length) return { scontro: s, aggiunti: [], gia };
  const partecipanti = [...s.partecipanti, ...nuovi.map((p) => ({ id: `pg:${p.chiave}`, tipo: 'pg', chiave: p.chiave, nome: p.nome, lato: 'alleato', base: p.iniziativa, des: p.des ?? null, int: p.int ?? null, d10: null, spareggio: null }))];
  const scontro = conRiga({ ...s, partecipanti }, `Entra a scontro iniziato: ${nuovi.map((p) => p.nome).join(', ')} (Iniziativa della scheda, da tirare). L'ordine e il turno degli altri restano com'erano.`, adesso);
  return { scontro, aggiunti: nuovi.map((p) => p.nome), gia };
}

/** Il Round o il turno sono già avanti: l'ingresso di un giocatore o la riapertura sono «a metà» e il Direttore lo deve sapere (avviso, mai un blocco). */
export function momentoStrano(s) {
  return s.round > 1 || (s.turno ?? 0) > 0;
}

/** I giocatori al tavolo che non sono ancora nello scontro (per chiave). */
export function pgFuoriDalloScontro(s, pg = []) {
  const dentro = new Set(s.partecipanti.filter((p) => p.tipo === 'pg').map((p) => p.chiave));
  return pg.filter((p) => !dentro.has(p.chiave));
}

/** Partecipante scritto a mano (i nemici arrivano con il pezzo 3): provvisorio. */
export function aggiungiPartecipante(s, { nome, base, lato = 'avversario', des = null, int = null, attacco = null }, adesso) {
  if (!String(nome ?? '').trim() || !Number.isInteger(base)) throw new Error('servono un nome e un’Iniziativa intera');
  const id = `man:${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
  // pezzo 5: un attacco scritto a mano (stessi campi di un attacco del formato dei nemici), facoltativo
  const att = attaccoManuale(attacco);
  const p = { id, tipo: 'manuale', provvisorio: true, nome: String(nome).trim(), lato: lato === 'alleato' ? 'alleato' : 'avversario', base, des: Number.isInteger(des) ? des : null, int: Number.isInteger(int) ? int : null, d10: null, spareggio: null, ...(att ? { attacco: att } : {}) };
  return conRiga({ ...s, partecipanti: [...s.partecipanti, p] }, `Aggiunto ${p.nome} (provvisorio, ${p.lato}, Iniziativa ${base}${att ? `; ${att.nome} VA ${att.va}, ${att.danno} ${att.natura}` : ''}).`, adesso);
}

/**
 * Aggiunge `quante` copie di un tipo di nemico (file del bestiario, già validato), con etichette
 * numerate dopo tutte quelle già usate per quel tipo nello scontro (anche se tolte: nel registro
 * un'etichetta indica sempre lo stesso nemico), PV pieni e gli Stati con cui il tipo entra in scena.
 */
export function aggiungiNemici(s, nemico, quante = 1, { lato = 'avversario' } = {}, adesso) {
  if (!nemico?.id || !nemico?.nome) throw new Error('tipo di nemico non valido');
  if (!Number.isInteger(quante) || quante < 1 || quante > 30) throw new Error('quante copie: da 1 a 30');
  const gia = s.partecipanti.filter((p) => p.tipo === 'nemico' && p.nemico === nemico.id).map((p) => p.numero);
  const primo = Math.max(0, ...gia, s.numerazione?.[nemico.id] ?? 0) + 1;
  const scheda = structuredClone(nemico);
  // Mostri 0.46 §4: l'Iniziativa delle creature non è mai negativa (anche per i file salvati prima)
  const ini = iniziativaCreatura(nemico.iniziativa);
  scheda.iniziativa = ini;
  const nuovi = Array.from({ length: quante }, (_, i) => {
    const numero = primo + i;
    return {
      id: `nem:${nemico.id}:${numero}`, tipo: 'nemico', nemico: nemico.id, numero, nome: `${nemico.nome} ${numero}`,
      lato: lato === 'alleato' ? 'alleato' : 'avversario', base: ini,
      des: nemico.caratteristiche?.DES ?? null, int: nemico.caratteristiche?.INT ?? null, d10: null, spareggio: null,
      // A.73, decisione 7: PV attuali e massimi, Stato di Ferita e Menomazioni come i PG; PM per «Lancia!» (decisione 8)
      pv: { attuali: nemico.pv, massimo: nemico.pv }, ferite: 0, menomazioni: [], stati: [...(nemico.stati ?? [])], scheda,
      ...(Number.isInteger(nemico.pm) ? { pm: { attuali: nemico.pm, massimo: nemico.pm } } : {}),
    };
  });
  const etichette = nuovi.length > 1 ? `${nuovi[0].nome} … ${nuovi.at(-1).nome}` : nuovi[0].nome;
  return conRiga({ ...s, partecipanti: [...s.partecipanti, ...nuovi], numerazione: { ...s.numerazione, [nemico.id]: primo + quante - 1 } },
    `Entra${quante > 1 ? 'no' : ''} ${etichette} (${nemico.nome}, ${quante > 1 ? `${quante} copie, ` : ''}${nuovi[0].lato}, Iniziativa ${ini}, PV ${nemico.pv}).`, adesso);
}

/**
 * PV attuali di un nemico, con la carta ridotta della plancia (richiesta di Marcello dopo la prima prova): quando
 * arriva a 0 PV la carta si riduce a una riga e va in fondo; riaperta resta aperta finché è a 0; sopra 0 torna
 * al suo posto, aperta. L'ordine dei turni non cambia (lo decide il master).
 */
function conPv(p, attuali) {
  const ridotta = attuali === 0 ? (p.pv.attuali > 0 ? true : !!p.ridotta) : false;
  const { ridotta: _, ...resto } = p;
  return { ...resto, pv: { ...p.pv, attuali }, ...(ridotta ? { ridotta: true } : {}) };
}

/** Carta di un nemico a 0 PV ridotta a una riga o riaperta (si salva con lo scontro, senza riga di registro). */
export function riduciNemico(s, id, ridotta) {
  const p = s.partecipanti.find((x) => x.id === id);
  if (p?.tipo !== 'nemico' || p.pv.attuali > 0 || !!p.ridotta === !!ridotta) return s;
  return { ...s, partecipanti: s.partecipanti.map((x) => { if (x.id !== id) return x; const { ridotta: _, ...resto } = x; return ridotta ? { ...resto, ridotta: true } : resto; }) };
}

/**
 * PV di un nemico: −/+ a mano (il danno applicato è il pezzo 4). Fra 0 e il massimo. Più clic di fila
 * sullo stesso nemico nello stesso Round fanno una sola riga di registro («PV 22 → 17»).
 */
export function variaPvNemico(s, id, delta, adesso) {
  const p = s.partecipanti.find((x) => x.id === id);
  if (p?.tipo !== 'nemico') throw new Error('partecipante non trovato fra i nemici');
  const attuali = Math.max(0, Math.min(p.pv.massimo, p.pv.attuali + delta));
  if (attuali === p.pv.attuali) return s;
  const t = { ...s, partecipanti: s.partecipanti.map((x) => (x.id === id ? conPv(x, attuali) : x)) };
  const ultima = s.registro.at(-1);
  const daPrima = ultima?.pv?.id === id && ultima.round === s.round ? ultima.pv.da : p.pv.attuali;
  const diff = attuali - daPrima;
  const riga = { ora: ora(adesso), round: s.round, pv: { id, da: daPrima },
    testo: `${p.nome}: PV ${daPrima} → ${attuali} (${diff > 0 ? '+' : '−'}${Math.abs(diff)})${attuali === 0 ? ', a 0 PV' : ''}.` };
  if (diff === 0) return { ...t, registro: ultima?.pv?.id === id && ultima.round === s.round ? s.registro.slice(0, -1) : s.registro };
  return { ...t, registro: ultima?.pv?.id === id && ultima.round === s.round ? [...s.registro.slice(0, -1), riga] : [...s.registro, riga] };
}

/**
 * Lotto 203 (Mostri 0.69 §4.2.1): una **Ferita inflitta direttamente** a una creatura senza tracciato vale −5 PV
 * e **ignora l'AR**, e uno **stato di Ferita curato** vale +5 PV. Non sono un danno e una cura qualsiasi: hanno un
 * motivo, e il registro lo scrive — al tavolo un «−5» senza il perché diventa una cosa da ricordare a mente.
 * Il conto lo fa src/senza-ferite.js; qui si registra.
 */
export function feritaDirettaNemico(s, id, quante, dati, adesso) {
  const p = s.partecipanti.find((x) => x.id === id);
  if (p?.tipo !== 'nemico') throw new Error('partecipante non trovato fra i nemici');
  const profilo = p.scheda ?? p;
  if (!senzaFerite(profilo, dati)) throw new Error(`${p.nome} ha il tracciato delle Ferite: la Ferita si registra con «Colpito».`);
  const r = feritaDiretta(profilo, dati, p.pv.attuali, quante);
  if (!r || r.pv === p.pv.attuali) return s;
  const t = { ...s, partecipanti: s.partecipanti.map((x) => (x.id === id ? conPv(x, r.pv) : x)) };
  const riga = { ora: ora(adesso), round: s.round,
    testo: testoSemplice(`${p.nome}: ${r.testo} PV ${p.pv.attuali} → ${r.pv}${r.pv === 0 ? ', a 0 PV e fuori combattimento (nessun contatore di Morente)' : ''}.`) };
  return { ...t, registro: [...s.registro, riga] };
}

/** §4.2.1 — uno stato di Ferita curato o ridotto: +5 PV fino al massimo, e il ritorno all'attività del §4.2. */
export function curaFeritaNemico(s, id, quante, dati, adesso) {
  const p = s.partecipanti.find((x) => x.id === id);
  if (p?.tipo !== 'nemico') throw new Error('partecipante non trovato fra i nemici');
  const profilo = p.scheda ?? p;
  if (!senzaFerite(profilo, dati)) throw new Error(`${p.nome} ha il tracciato delle Ferite: la cura si registra come per un PG.`);
  const r = curaFerita(profilo, dati, p.pv.attuali, p.pv.massimo, quante);
  if (!r || r.pv === p.pv.attuali) return s;
  const ritorno = tornaAttiva(profilo, dati, p.pv.attuali, r.pv);
  const t = { ...s, partecipanti: s.partecipanti.map((x) => (x.id === id ? conPv(x, r.pv) : x)) };
  const riga = { ora: ora(adesso), round: s.round,
    testo: testoSemplice(`${p.nome}: ${r.testo} PV ${p.pv.attuali} → ${r.pv}${ritorno?.alProssimoTurno ? `. ${ritorno.testo}` : ''}`) };
  return { ...t, registro: [...s.registro, riga] };
}

/** PM di un nemico: −/+ a mano, fra 0 e il massimo (A.73, decisione 8). Una riga di registro. */
export function variaPmNemico(s, id, delta, adesso) {
  const p = s.partecipanti.find((x) => x.id === id);
  if (p?.tipo !== 'nemico' || !p.pm) throw new Error('nemico senza PM');
  const attuali = Math.max(0, Math.min(p.pm.massimo, p.pm.attuali + delta));
  if (attuali === p.pm.attuali) return s;
  const t = { ...s, partecipanti: s.partecipanti.map((x) => (x.id === id ? { ...x, pm: { ...x.pm, attuali } } : x)) };
  return { ...t, registro: [...t.registro, { ora: ora(adesso), round: t.round, pm: { id }, testo: `${p.nome}: PM ${p.pm.attuali} → ${attuali}.` }] };
}

/** Seguito di A.84: il Direttore conferma il regime di lancio di un incantesimo del nemico (proposta della carta). */
export function confermaRegimeNemico(s, id, indice, regime, adesso) {
  const p = s.partecipanti.find((x) => x.id === id);
  const voce = p?.scheda?.incantesimi?.[indice];
  if (p?.tipo !== 'nemico' || !voce) throw new Error('incantesimo del nemico non trovato');
  const incantesimi = p.scheda.incantesimi.map((x, k) => (k === indice ? { ...x, regime } : x));
  const t = { ...s, partecipanti: s.partecipanti.map((x) => (x.id === id ? { ...x, scheda: { ...x.scheda, incantesimi } } : x)) };
  return conRiga(t, `${p.nome}: regime di lancio di ${voce.nome} confermato (${regime}).`, adesso);
}

/**
 * «Lancia!» di un nemico (A.73, decisione 8; src/nemico-lancio.js): i PM si scalano dalla sua riserva nello
 * scontro, con una riga di registro. Errore se i PM non bastano.
 * @param l { id, incantesimo, livello, pm, testo? }
 */
export function registraLancioNemico(s, l, adesso, dati = null) {
  const p = s.partecipanti.find((x) => x.id === l.id);
  if (p?.tipo !== 'nemico' || !p.pm) throw new Error('nemico senza PM');
  if (!Number.isInteger(l.pm) || l.pm < 0) throw new Error('costo in PM non valido');
  // lotto 246: i PM che non bastano non fermano più il lancio di una creatura. Il master può avere il suo motivo (una
  // capacità, un artefatto, una concessione) e l'azione del nemico non può restare a metà in mezzo a un Round: la
  // riserva scende a 0 e non sotto, come per i PG («Lancia comunque», src/sessione.js → spendiPmLancio).
  const attuali = Math.max(0, p.pm.attuali - l.pm);
  let t = { ...s, partecipanti: s.partecipanti.map((x) => (x.id === l.id ? { ...x, pm: { ...x.pm, attuali } } : x)) };
  // durata dell'incantesimo (src/durate-incantesimi.js): fra gli effetti dello scontro, dal Round del lancio alla fine
  // del Round R + N (regole.json → durate_round); a tempo o fino a una condizione: promemoria senza Round
  const d = l.durata?.durata;
  let durata = '';
  if (d && ['round', 'tempo', 'condizione'].includes(d.tipo)) {
    const al = d.tipo === 'round' ? fineDurata(s.round, d.round, dati) : null;
    const bersagli = (l.durata.bersagli ?? []).map((b) => ({ ...(b.id ? { id: b.id } : {}), nome: b.nome }));
    const uid = `eff:${l.id}:${s.registro.length}`;
    t = { ...t, effetti: [...(s.effetti ?? []), { uid, nome: l.incantesimo, livello: l.livello, da: l.id, daNome: p.nome, dal: s.round, al, testo: d.testo, concentrazione: !!d.concentrazione, bersagli }] };
    durata = `; dura ${d.tipo === 'round' ? `fino alla fine del Round ${al}` : d.testo}${bersagli.length ? `, su ${bersagli.map((b) => b.nome).join(', ')}` : ''}`;
  }
  return conRiga(t, `${p.nome} lancia ${l.incantesimo} (livello ${l.livello}): PM ${p.pm.attuali} → ${attuali}${l.testo ? `; ${l.testo}` : ''}${durata}${attuali === 0 ? '; a 0 PM: sviene finché non recupera almeno 1 PM (Magia sez. 6)' : ''}.`, adesso);
}

/**
 * Stato di un nemico acceso o spento (regole.json → stati.elenco). Le immunità del tipo lo impediscono;
 * spegnendolo si toglie anche la sua durata.
 */
/**
 * A.115: segna un uso di una capacità con limite d'uso dichiarato dal profilo (+1), oppure lo annulla (−1).
 * Non blocca mai: oltre il limite il contatore continua e la carta avvisa, poi decide il master.
 */
export function usaCapacitaNemico(s, id, nome, delta = 1, adesso) {
  const p = s.partecipanti.find((x) => x.id === id);
  if (p?.tipo !== 'nemico') throw new Error('partecipante non trovato fra i nemici');
  const usi = segnaUso(p.usiCapacita, nome, delta);
  if (usi === (p.usiCapacita ?? {})) return s;
  const c = (p.scheda?.capacita ?? []).find((x) => x.nome === nome);
  const v = vistaCapacita(c, usi[nome] ?? 0);
  const t = { ...s, partecipanti: s.partecipanti.map((x) => (x.id === id ? (Object.keys(usi).length ? { ...x, usiCapacita: usi } : (({ usiCapacita: _u, ...resto }) => resto)(x)) : x)) };
  const quanti = v.usi ? `${v.rimasti} su ${v.usi.quanti} rimasti` : `${usi[nome] ?? 0} usi`;
  return conRiga(t, delta > 0 ? `${p.nome}: usa ${nome} (${quanti}).` : `${p.nome}: annullato un uso di ${nome} (${quanti}).`, adesso);
}

/** A.115: i contatori «per Round» si azzerano quando passa il Round. */
export function azzeraUsiPerRound(partecipanti) {
  return partecipanti.map((p) => {
    if (p.tipo !== 'nemico' || !p.usiCapacita) return p;
    const usi = azzeraPerRound(p.scheda, p.usiCapacita);
    if (usi === p.usiCapacita) return p;
    return Object.keys(usi).length ? { ...p, usiCapacita: usi } : (({ usiCapacita: _u, ...resto }) => resto)(p);
  });
}

export function cambiaStatoNemico(s, id, stato, attivo, adesso) {
  const p = s.partecipanti.find((x) => x.id === id);
  if (p?.tipo !== 'nemico') throw new Error('partecipante non trovato fra i nemici');
  // lotto 246: l'immunità della scheda era un errore e lo Stato non si accendeva. È una regola, non un'impossibilità:
  // il master può avere il suo motivo (una capacità, un'eccezione del manuale) e l'immunità resta scritta nella scheda.
  const immune = attivo && (p.scheda?.immunita ?? []).includes(stato.id);
  if (attivo === p.stati.includes(stato.id)) return s;
  const stati = attivo ? [...p.stati, stato.id] : p.stati.filter((x) => x !== stato.id);
  // spegnendolo si toglie anche la sua intensità (A.119)
  const intensita = attivo ? p.intensita : Object.fromEntries(Object.entries(p.intensita ?? {}).filter(([k]) => k !== stato.id));
  const t = {
    ...s,
    partecipanti: s.partecipanti.map((x) => (x.id === id ? { ...x, stati, ...(intensita && Object.keys(intensita).length ? { intensita } : {}), ...(!attivo && x.intensita && !Object.keys(intensita).length ? { intensita: undefined } : {}) } : x)),
    durate: attivo ? s.durate : s.durate.filter((d) => !(d.partecipante === id && d.stato === stato.id)),
  };
  return conRiga(t, `${p.nome}: ${stato.nome} ${attivo ? 'attivo' : 'tolto'}.${immune ? ` (la scheda lo dà immune a ${stato.nome}: deciso dal master)` : ''}`, adesso);
}

/**
 * A.119: intensità di uno Stato del nemico (Ammalato 1–6); sostituisce quella di prima, non la somma. Lo Stato deve
 * essere attivo; il registro dice la penalità nuova.
 */
export function cambiaIntensitaNemico(s, id, stato, livello, adesso) {
  const p = s.partecipanti.find((x) => x.id === id);
  if (p?.tipo !== 'nemico') throw new Error('partecipante non trovato fra i nemici');
  const valori = stato?.intensita?.valori ?? [];
  if (!p.stati.includes(stato.id)) throw new Error(`${p.nome} non è ${stato.nome}`);
  if (!Number.isInteger(livello) || livello < 1 || livello > valori.length) throw new Error(`intensità da 1 a ${valori.length}`);
  if ((p.intensita?.[stato.id] ?? 1) === livello) return s;
  const t = { ...s, partecipanti: s.partecipanti.map((x) => (x.id === id ? { ...x, intensita: { ...(x.intensita ?? {}), [stato.id]: livello } } : x)) };
  const v = valori[livello - 1];
  return conRiga(t, `${p.nome}: ${stato.intensita.etichetta.replace('{n}', String(livello)).replace('{v}', `−${-v}`)}.`, adesso);
}

/** Toglie un partecipante scritto a mano o un nemico (i PG escono togliendoli dal tavolo). */
export function togliPartecipante(s, id, adesso) {
  const p = s.partecipanti.find((x) => x.id === id);
  if (!p) return s;
  const prima = ordineIniziativa(s).ordinati.findIndex((x) => x.id === id);
  const t = { ...s, partecipanti: s.partecipanti.filter((x) => x.id !== id), ordineAlleati: s.ordineAlleati.filter((x) => x !== id), durate: s.durate.filter((d) => d.partecipante !== id) };
  // chi era di turno resta di turno
  if (prima >= 0 && prima < s.turno) t.turno = Math.max(0, s.turno - 1);
  return conRiga(t, `Tolto ${p.nome}.`, adesso);
}

/**
 * A.200: nel momento in cui un nemico tira l'Iniziativa, la sua base è il valore di scheda (mai sotto 0) più le penalità che
 * ha in quel momento (Ferite, Stati): il totale può essere negativo. I PG hanno già la loro Iniziativa effettiva.
 * `ids`: chi sta tirando (null = tutti).
 */
function conBasiAggiornate(s, ids, dati) {
  return { ...s, partecipanti: s.partecipanti.map((p) => {
    if (p.tipo !== 'nemico' || (ids && !ids.includes(p.id))) return p;
    const b = baseIniziativaNemico(p, dati);
    return { ...p, base: b.base, ...(b.modifica.totale ? { modIni: b.modifica.totale } : {}), ...(!b.modifica.totale && p.modIni !== undefined ? { modIni: undefined } : {}) };
  }) };
}

/**
 * Registra il tiro d'Iniziativa (o lo spareggio) di un partecipante: { valore, origine: 'app'|'manuale' }.
 * @param campo 'd10' oppure 'spareggio'
 */
export function registraTiro(s, id, campo, tiro, dati, adesso) {
  const spec = dadoIniziativa(dati);
  const motivo = motivoFuoriIntervallo(tiro?.valore, spec);
  if (motivo) throw new Error(motivo);
  if (!s.partecipanti.some((x) => x.id === id)) throw new Error('partecipante non trovato');
  if (campo === 'd10') s = conBasiAggiornate(s, [id], dati);
  const p = s.partecipanti.find((x) => x.id === id);
  let t = { ...s, partecipanti: s.partecipanti.map((x) => (x.id === id ? { ...x, [campo]: { valore: tiro.valore, origine: tiro.origine } } : x)) };
  // lotto 265: chi tira dopo (un giocatore entrato a scontro iniziato, un nemico aggiunto) può cadere prima di chi è di turno: il turno è un
  // indice nell'ordine, quindi si rimette sulla stessa persona di prima (come già fa registraIniziative)
  // (non vale mentre gli altri stanno ancora tirando: nella fase iniziale chi tira più alto va in cima, com'è sempre stato)
  const chi = diTurno(s);
  const altriDaTirare = ordineIniziativa(s).daTirare.some((x) => x.id !== id);
  if (chi && !altriDaTirare && momentoStrano(s)) t = { ...t, turno: turnoDello(t, chi.id, s.turno) };
  const testo = campo === 'd10'
    ? `Iniziativa di ${p.nome}: ${p.base}${conPenalita(p)} + ${spec.formula} ${tiro.valore} (${tiro.origine === 'app' ? 'tirato dall’app' : 'dal vivo'}) = ${p.base + tiro.valore}.`
    : `Spareggio di ${p.nome}: ${spec.formula} ${tiro.valore} (${tiro.origine === 'app' ? 'tirato dall’app' : 'dal vivo'}).`;
  return conRiga(t, testo, adesso);
}

const totale = (p) => (p.d10 ? p.base + p.d10.valore : null);
// A.73, decisione 6: DES, poi INT; se manca una Caratteristica necessaria al confronto, si va allo spareggio
// (il confronto si ferma lì: un valore mancante non vale 0 e non si salta alla Caratteristica successiva)
function confrontoCar(a, b, car) {
  for (const k of car) {
    if ((a[k] ?? null) === null || (b[k] ?? null) === null) return 0;
    if (a[k] !== b[k]) return b[k] - a[k];
  }
  return 0;
}
const parimerito = (a, b, car) => totale(a) === totale(b) && confrontoCar(a, b, car) === 0;

/**
 * Ordine d'Iniziativa (§5.1). Chi non ha ancora tirato resta in fondo, «da tirare».
 * @returns {{ ordinati: object[], daTirare: object[], spareggi: string[][], scelteAlleati: string[][] }}
 *   `spareggi`: gruppi alla pari che comprendono un avversario e senza spareggio completo;
 *   `scelteAlleati`: gruppi di soli alleati alla pari (ordine scelto da loro: s.ordineAlleati)
 */
export function ordineIniziativa(s) {
  const car = ['des', 'int'];
  const conTiro = s.partecipanti.filter((p) => p.d10);
  const pos = (id) => { const i = s.ordineAlleati.indexOf(id); return i < 0 ? Number.MAX_SAFE_INTEGER : i; };
  const confronta = (a, b) => {
    if (totale(a) !== totale(b)) return totale(b) - totale(a);
    // Destrezza, poi Intelligenza; con una mancante, direttamente allo spareggio (A.73)
    const c = confrontoCar(a, b, car);
    if (c) return c;
    // alleati fra loro: l'ordine che scelgono; altrimenti lo spareggio con il dado
    if (a.lato === 'alleato' && b.lato === 'alleato') return pos(a.id) - pos(b.id) || a.id.localeCompare(b.id);
    if (a.spareggio && b.spareggio && a.spareggio.valore !== b.spareggio.valore) return b.spareggio.valore - a.spareggio.valore;
    return a.id.localeCompare(b.id);
  };
  const ordinati = [...conTiro].sort(confronta);
  // gruppi ancora alla pari dopo DES e INT
  const gruppi = [];
  for (const p of ordinati) {
    const g = gruppi.find((x) => parimerito(x[0], p, car));
    if (g) g.push(p); else gruppi.push([p]);
  }
  const pari = gruppi.filter((g) => g.length > 1);
  const spareggi = pari.filter((g) => g.some((p) => p.lato === 'avversario'))
    .filter((g) => { const v = g.map((p) => p.spareggio?.valore ?? null); return v.includes(null) || new Set(v).size < v.length; })
    .map((g) => g.map((p) => p.id));
  const scelteAlleati = pari.filter((g) => g.every((p) => p.lato === 'alleato')).map((g) => g.map((p) => p.id));
  return { ordinati, daTirare: s.partecipanti.filter((p) => !p.d10), spareggi, scelteAlleati };
}

/** Sposta un alleato prima (-1) o dopo (+1) nel proprio gruppo alla pari (§5.1: «gli alleati scelgono»). */
export function spostaAlleato(s, id, verso, adesso) {
  const { scelteAlleati } = ordineIniziativa(s);
  const g = scelteAlleati.find((x) => x.includes(id));
  if (!g) return s;
  const ord = ordineIniziativa(s).ordinati.filter((p) => g.includes(p.id)).map((p) => p.id);
  const i = ord.indexOf(id);
  const j = i + verso;
  if (j < 0 || j >= ord.length) return s;
  [ord[i], ord[j]] = [ord[j], ord[i]];
  const resto = s.ordineAlleati.filter((x) => !g.includes(x));
  const p = s.partecipanti.find((x) => x.id === id);
  return conRiga({ ...s, ordineAlleati: [...resto, ...ord] }, `Ordine fra alleati alla pari: ${p.nome} ${verso < 0 ? 'prima' : 'dopo'}.`, adesso);
}

/**
 * Spareggi ancora da fare (§5.1, A.123) tirati con `tiraSpareggio` (() → { valore, origine }): fra gli avversari alla
 * pari dopo DES e INT si tira 1d10; «le ulteriori parità si ritirano soltanto fra i contendenti ancora alla pari».
 * Con `solo` soltanto i gruppi che contengono quel partecipante. Restituisce lo scontro e i testi per il registro.
 */
function conSpareggi(s, tiraSpareggio, solo = null) {
  let t = s;
  const testi = [];
  for (let giro = 0; giro < 20; giro++) {
    const gruppi = ordineIniziativa(t).spareggi.filter((g) => !solo || g.includes(solo));
    if (!gruppi.length) break;
    for (const g of gruppi) {
      const membri = g.map((id) => t.partecipanti.find((p) => p.id === id));
      const conta = new Map();
      for (const m of membri) if (m.spareggio) conta.set(m.spareggio.valore, (conta.get(m.spareggio.valore) ?? 0) + 1);
      const daTirare = membri.filter((m) => !m.spareggio || conta.get(m.spareggio.valore) > 1).map((m) => m.id);
      const tiri = new Map(daTirare.map((id) => [id, tiraSpareggio()]));
      t = { ...t, partecipanti: t.partecipanti.map((p) => (tiri.has(p.id) ? { ...p, spareggio: { valore: tiri.get(p.id).valore, origine: tiri.get(p.id).origine } } : p)) };
      testi.push(`spareggio ${daTirare.map((id) => `${t.partecipanti.find((p) => p.id === id).nome} ${tiri.get(id).valore}`).join(', ')}`);
    }
  }
  return { scontro: t, testi };
}

/** Voce di «Indietro» per una «Reimposta Iniziativa»: tiri, spareggi e ordine fra alleati di prima, e chi era di turno. */
function voceIniziativa(s, t, adesso) {
  const d = diTurno(s);
  return {
    tipo: 'iniziativa', quando: ora(adesso), prima: { round: s.round, turno: s.turno, diTurno: d?.id ?? null, nome: d?.nome ?? null }, dopo: { round: t.round, turno: t.turno },
    tiri: s.partecipanti.map((p) => ({ id: p.id, d10: p.d10 ?? null, spareggio: p.spareggio ?? null, base: p.base, modIni: p.modIni })), ordineAlleati: s.ordineAlleati,
    righeInizio: s.registro.length, righe: t.registro.length, durateFinite: [], effettiFiniti: [], statiTolti: [], perdite: [],
  };
}

/** Lo scontro con i tiri d'Iniziativa di una voce «iniziativa» (chi è entrato dopo tiene i suoi). */
function conIniziativaDi(s, v) {
  const tiri = new Map(v.tiri.map((x) => [x.id, x]));
  return { ...s, ordineAlleati: v.ordineAlleati, partecipanti: s.partecipanti.map((p) => (tiri.has(p.id) ? { ...p, d10: tiri.get(p.id).d10, spareggio: tiri.get(p.id).spareggio, ...(Number.isFinite(tiri.get(p.id).base) ? { base: tiri.get(p.id).base, modIni: tiri.get(p.id).modIni } : {}) } : p)) };
}

/** Turno dello stesso partecipante nell'ordine nuovo (chi era di turno resta di turno). */
function turnoDello(t, id, ripiego) {
  const { ordinati } = ordineIniziativa(t);
  const i = id ? ordinati.findIndex((p) => p.id === id) : -1;
  return i >= 0 ? i : Math.min(ripiego, Math.max(0, ordinati.length - 1));
}

// A.200: se la base porta una penalità (Ferite, Stati) lo dice; il totale può essere negativo
const conPenalita = (p) => (p.modIni ? ` (${p.modIni > 0 ? '+' : '−'}${Math.abs(p.modIni)} per Ferite e Stati)` : '');
const testoTiro = (p, spec) => (p.d10.origine === 'mano'
  ? `${p.nome} ${p.base + p.d10.valore} (a mano)`
  : `${p.nome} ${p.base}${conPenalita(p)} + ${spec.formula} ${p.d10.valore}${p.d10.origine === 'app' ? '' : ' (dal vivo)'} = ${p.base + p.d10.valore}`);

/**
 * «Reimposta Iniziativa» per tutti (ritocchi del 07/10; Giocatore §2.14, §5.1, A.123): ogni partecipante ritira il
 * dado (Iniziativa della scheda + 1d10), gli spareggi di prima si cancellano e quelli nuovi fra avversari si tirano;
 * l'ordine scelto fra alleati alla pari resta. Chi era di turno resta di turno, al suo posto nell'ordine nuovo (il
 * Round non cambia). Una riga nel registro; con `indietroMax` una voce in `s.indietro`, che «Indietro» annulla.
 * @param tira () → { valore, origine } per ogni dado (Iniziativa e spareggi), di solito l'app (src/tiri.js → tira)
 */
export function reimpostaIniziativa(s0, tira, dati, adesso, { indietroMax = 0 } = {}) {
  const spec = dadoIniziativa(dati);
  const s = conBasiAggiornate(s0, null, dati);
  const chi = diTurno(s);
  let t = { ...s, partecipanti: s.partecipanti.map((p) => { const x = tira(); return { ...p, d10: { valore: x.valore, origine: x.origine }, spareggio: null }; }) };
  for (const p of t.partecipanti) { const m = motivoFuoriIntervallo(p.d10.valore, spec); if (m) throw new Error(m); }
  const sp = conSpareggi(t, tira);
  t = sp.scontro;
  t = { ...t, turno: turnoDello(t, chi?.id, s.turno) };
  const ordine = ordineIniziativa(t).ordinati;
  const testo = `Iniziativa reimpostata per tutti (${spec.formula}): ${ordine.map((p) => testoTiro(p, spec)).join('; ')}.${sp.testi.length ? ` Parità fra avversari: ${sp.testi.join('; ')}.` : ''}${chi ? ` Di turno resta ${chi.nome}.` : ''}`;
  t = conRiga(t, testo, adesso);
  return indietroMax > 0 ? { ...t, indietro: [...(s.indietro ?? []), voceIniziativa(s0, t, adesso)].slice(-indietroMax) } : t;
}

/**
 * «Reimposta Iniziativa» di un solo partecipante (ritocchi del 07/10): ritira il dado ({ valore, origine: 'app'|'vivo' },
 * controllato sull'intervallo) oppure il valore totale scritto a mano ({ totale }: un ritocco del master, senza limiti
 * di dado). Il suo spareggio si cancella; se finisce alla pari con un avversario lo spareggio si tira con
 * `tiraSpareggio` (senza, resta da tirare nella colonna «Parità»). Chi era di turno resta di turno. Una riga nel
 * registro; con `indietroMax` la voce per «Indietro».
 */
export function reimpostaIniziativaDi(s0, id, tiro, dati, adesso, { indietroMax = 0, tiraSpareggio = null } = {}) {
  const spec = dadoIniziativa(dati);
  if (!s0.partecipanti.some((x) => x.id === id)) throw new Error('partecipante non trovato');
  const p0 = s0.partecipanti.find((x) => x.id === id);
  const s = conBasiAggiornate(s0, [id], dati);
  const p = s.partecipanti.find((x) => x.id === id);
  let d10;
  if (tiro && 'totale' in tiro) {
    if (!Number.isInteger(tiro.totale)) throw new Error('il valore d’Iniziativa scritto a mano dev’essere un numero intero');
    d10 = { valore: tiro.totale - p.base, origine: 'mano' };
  } else {
    const m = motivoFuoriIntervallo(tiro?.valore, spec);
    if (m) throw new Error(m);
    d10 = { valore: tiro.valore, origine: tiro.origine };
  }
  const chi = diTurno(s);
  let t = { ...s, partecipanti: s.partecipanti.map((x) => (x.id === id ? { ...x, d10, spareggio: null } : x)) };
  const sp = tiraSpareggio ? conSpareggi(t, tiraSpareggio, id) : { scontro: t, testi: [] };
  t = sp.scontro;
  t = { ...t, turno: turnoDello(t, chi?.id, s.turno) };
  const nuovo = t.partecipanti.find((x) => x.id === id);
  const prima = p0.d10 ? p0.base + p0.d10.valore : null;
  const testo = `Iniziativa di ${p.nome} reimpostata: ${testoTiro(nuovo, spec)}${prima !== null ? ` (prima ${prima})` : ''}.${sp.testi.length ? ` Parità con un avversario: ${sp.testi.join('; ')}.` : ''}${chi ? ` Di turno resta ${chi.nome}.` : ''}`;
  t = conRiga(t, testo, adesso);
  return indietroMax > 0 ? { ...t, indietro: [...(s.indietro ?? []), voceIniziativa(s0, t, adesso)].slice(-indietroMax) } : t;
}

/**
 * Iniziativa chiesta all'avvio dello scontro o all'ingresso di un partecipante (difetto del test di Marcello del
 * 07/10: niente più tiri automatici). `voci`: [{ id, tiro: { valore, origine: 'app'|'manuale' } }] per il d10 (tirato
 * dall'app o dal vivo, controllato sull'intervallo del dado) oppure [{ id, totale }] per il valore scritto a mano (il
 * d10 si registra come totale − Iniziativa, origine «mano»). Chi non ha una voce resta «da tirare», fuori dall'ordine.
 * Parità come §5.1 (A.123): l'ordine la risolve con DES e INT; fra avversari ancora pari resta lo spareggio da tirare.
 * Chi era di turno resta di turno. Una riga nel registro.
 */
export function registraIniziative(s0, voci, dati, adesso) {
  const spec = dadoIniziativa(dati);
  if (!voci.length) return s0;
  const s = conBasiAggiornate(s0, voci.map((v) => v.id), dati);
  const nuovi = new Map();
  for (const v of voci) {
    const p = s.partecipanti.find((x) => x.id === v.id);
    if (!p) throw new Error('partecipante non trovato');
    if (v.totale !== undefined) {
      if (!Number.isInteger(v.totale)) throw new Error(`${p.nome}: il totale scritto a mano dev’essere un numero intero`);
      nuovi.set(p.id, { valore: v.totale - p.base, origine: 'mano' });
    } else {
      const m = motivoFuoriIntervallo(v.tiro?.valore, spec);
      if (m) throw new Error(`${p.nome}: ${m}`);
      nuovi.set(p.id, { valore: v.tiro.valore, origine: v.tiro.origine === 'app' ? 'app' : 'manuale' });
    }
  }
  if (!nuovi.size) return s;
  const chi = diTurno(s);
  let t = { ...s, partecipanti: s.partecipanti.map((p) => (nuovi.has(p.id) ? { ...p, d10: nuovi.get(p.id), spareggio: null } : p)) };
  t = { ...t, turno: chi ? turnoDello(t, chi.id, s.turno) : 0 };
  const scritti = ordineIniziativa(t).ordinati.filter((p) => nuovi.has(p.id));
  const restano = ordineIniziativa(t).daTirare;
  return conRiga(t, `Iniziativa: ${scritti.map((p) => testoTiro(p, spec)).join('; ')}.${restano.length ? ` Ancora da tirare: ${restano.map((p) => p.nome).join(', ')}.` : ''}`, adesso);
}

/** Partecipanti dello scontro salvato senza Iniziativa che prima non c'erano (o tutti, per uno
 * scontro nuovo): a loro la plancia chiede l'Iniziativa (difetto del test del 07/10). Gli scontri già iniziati non cambiano. */
export function senzaIniziativaNuovi(prima, dopo) {
  if (!dopo || dopo.stato !== 'aperto') return [];
  const gia = new Set(prima && prima.id === dopo.id ? prima.partecipanti.map((p) => p.id) : []);
  return dopo.partecipanti.filter((p) => !p.d10 && !gia.has(p.id)).map((p) => p.id);
}

/** Chi agisce ora (o null se nessuno ha tirato). */
export function diTurno(s) {
  const { ordinati } = ordineIniziativa(s);
  return ordinati.length ? ordinati[Math.min(s.turno, ordinati.length - 1)] : null;
}

/**
 * Durata di uno Stato di un partecipante, in Round (tirata o scritta): scala a fine Round.
 * @param stato voce di regole.json → stati.elenco
 */
export function registraDurata(s, partecipante, stato, tiro, adesso, dati = null) {
  const spec = durataStato(stato);
  // lotto 248: se i dati di quello Stato non danno una formula in Round, l'app non sa quanti Round scrivere — ma il
  // numero lo può scrivere il Direttore, e allora il contatore si mette lo stesso, dichiarando da dove viene.
  const avvisi = [];
  if (!spec) {
    if (!Number.isInteger(tiro?.valore)) throw new Error(`${stato.nome}: durata non in Round (${stato.durata}): scrivi tu quanti Round`);
    avvisi.push(`i dati danno «${stato.durata}», non Round: ${tiro.valore} scritti a mano`);
  }
  const motivo = spec ? motivoFuoriIntervallo(tiro?.valore, spec) : null;
  if (motivo) avvisi.push(motivo);
  const p = s.partecipanti.find((x) => x.id === partecipante);
  // Giocatore §5.18: il Round di applicazione non conta, lo Stato finisce alla fine del Round R + N (regole.json → durate_round)
  const al = fineDurata(s.round, tiro.valore, dati);
  const durate = [...s.durate.filter((d) => !(d.partecipante === partecipante && d.stato === stato.id)), { partecipante, stato: stato.id, nome: stato.nome, al, rimasti: al - s.round + 1, ...(avvisi.length ? { avvisi } : {}) }];
  return conRiga({ ...s, durate }, `${stato.nome} di ${p?.nome ?? partecipante}: ${tiro.valore} Round (${spec ? spec.formula : 'durata non in Round nei dati'}, ${tiro.origine === 'app' ? 'tirato dall’app' : 'dal vivo'}), fino alla fine del Round ${al}${avvisi.length ? ` — ${avvisi.join('; ')}` : ''}.`, adesso);
}

/**
 * «Avanti»: il turno passa al successivo; dopo l'ultimo comincia un nuovo Round e finiscono le durate degli Stati
 * il cui ultimo Round (`al`) è passato. Lo Stato di un nemico si toglie qui; quello di un PG lo toglie la plancia dal
 * suo file (src/ui/tavolo.js), che segue lo scontro (src/round-scontro.js).
 * Con `indietroMax` (data/mappa.json → iniziativa.indietro_max) registra in `s.indietro` quello che serve a «Indietro»
 * (ritocchi del 07/10): turno e Round di prima, durate ed effetti finiti, Stati tolti ai nemici, righe del registro.
 */
export function avanti(s, adesso, { indietroMax = 0 } = {}) {
  if (s.stato !== 'aperto') return s;
  const { ordinati } = ordineIniziativa(s);
  // lotto 246: senza nessuna Iniziativa tirata «Avanti» non faceva niente e il pulsante era spento: il Direttore non
  // poteva nemmeno far scorrere i Round (durate degli Stati, incantesimi in corso, usi per Round). Adesso avanza il
  // Round, che è quello che serve al tavolo quando si combatte senza ordine di Iniziativa.
  const diT = ordinati.length ? ordinati[Math.min(s.turno, ordinati.length - 1)] ?? null : null;
  // 12/10 (punto 3): anche il nome, per dire che cos'è successo quando quel partecipante non c'è più (tolto dallo scontro)
  const prima = { round: s.round, turno: s.turno, diTurno: diT?.id ?? null, nome: diT?.nome ?? null };
  const conVoce = (t, extra = {}) => (indietroMax > 0
    ? { ...t, indietro: [...(s.indietro ?? []), { quando: ora(adesso), prima, dopo: { round: t.round, turno: t.turno }, righeInizio: s.registro.length, righe: t.registro.length, durateFinite: [], effettiFiniti: [], statiTolti: [], perdite: [], ...extra }].slice(-indietroMax) }
    : t);
  if (s.turno + 1 < ordinati.length) {
    const t = { ...s, turno: s.turno + 1 };
    return conVoce(conRiga(t, `Tocca a ${ordinati[t.turno].nome}.`, adesso));
  }
  // A.115: i contatori delle capacità «per Round» ripartono con il Round nuovo
  let t = { ...s, round: s.round + 1, turno: 0, partecipanti: azzeraUsiPerRound(s.partecipanti) };
  const conFine = s.durate.map((d) => { const al = fineDi(d, s.round); return { ...d, al, rimasti: al - t.round + 1 }; });
  const finite = conFine.filter((d) => d.al < t.round);
  t.durate = conFine.filter((d) => d.al >= t.round);
  // lotto 246: senza nessuna Iniziativa tirata il Round avanza lo stesso, e la riga non nomina nessuno
  t = conRiga(t, ordinati.length ? `Round ${t.round}. Tocca a ${ordinati[0].nome}.` : `Round ${t.round}. Nessuna Iniziativa tirata.`, adesso);
  // incantesimi lanciati dai nemici: finiscono alla fine del Round R + N
  const effettiFiniti = (s.effetti ?? []).filter((e) => e.al !== null && e.al !== undefined && e.al < t.round);
  if (effettiFiniti.length) {
    t = { ...t, effetti: s.effetti.filter((e) => !effettiFiniti.includes(e)) };
    for (const e of effettiFiniti) t = conRiga(t, `${e.nome} di ${e.daNome} è finito.`, adesso);
  }
  // A.202: la forma limitata (l'overdose della Murena della Roccia cucciolo) finisce alla fine del suo ultimo Round
  const formeFinite_ = formeFinite(s, t.round);
  for (const f of formeFinite_) {
    t = { ...t, partecipanti: t.partecipanti.map((x) => { if (x.id !== f.id) return x; const { forma: _f, ...resto } = x; return resto; }) };
    t = conRiga(t, `${f.nome}: finita la forma limitata, torna ${f.torna ?? 'alla forma di partenza'}.`, adesso);
  }
  const statiTolti = [];
  for (const d of finite) {
    const p = s.partecipanti.find((x) => x.id === d.partecipante);
    if (p?.tipo === 'nemico') {
      // lo Stato di un nemico sta nello scontro: finisce da sé
      if (p.stati.includes(d.stato)) statiTolti.push({ partecipante: p.id, stato: d.stato });
      t = { ...t, partecipanti: t.partecipanti.map((x) => (x.id === p.id ? { ...x, stati: x.stati.filter((y) => y !== d.stato) } : x)) };
      t = conRiga(t, `${d.nome} di ${p.nome} è finito.`, adesso);
    } else t = conRiga(t, `${d.nome} di ${p?.nome ?? d.partecipante} è finito.`, adesso);
  }
  return conVoce(t, { durateFinite: finite, effettiFiniti, statiTolti, formeFinite: formeFinite_ });
}

/**
 * Quello che farebbe «Indietro» (ritocchi del 07/10), senza cambiare nulla: null se non c'è un «Avanti» da annullare.
 * `altre`: righe del registro scritte dopo quell'«Avanti» che non sono sue (PV, «Colpito», Stati…): restano.
 * `perditePg`: perdite periodiche dei PG applicate a quel turno, i cui PV stanno nei file (li rimette la plancia).
 */
export function anteprimaIndietro(s) {
  const v = (s?.indietro ?? []).at(-1);
  if (!v || s.stato !== 'aperto') return null;
  // una «Reimposta Iniziativa»: chi era di turno, nell'ordine di prima
  const { ordinati } = ordineIniziativa(v.tipo === 'iniziativa' ? conIniziativaDi(s, v) : s);
  const suo = ordinati.find((p) => p.id === v.prima.diTurno) ?? null;
  const chi = suo ?? ordinati[Math.min(v.prima.turno, ordinati.length - 1)] ?? null;
  // 12/10 (punto 3): chi era di turno è stato tolto dallo scontro (un nemico eliminato): il suo turno non torna
  const mancante = v.prima.diTurno && !suo ? v.prima.nome ?? 'quel partecipante' : null;
  return {
    voce: v, iniziativa: v.tipo === 'iniziativa', round: v.prima.round, cambiaRound: v.prima.round !== s.round, diTurno: chi, mancante,
    altre: Math.max(0, s.registro.length - v.righe),
    perditePg: v.perdite.filter((x) => x.tipo === 'pg'),
    passi: s.indietro.length,
  };
}

const conRigheProprie = (pila, v) => (pila.length && Number.isInteger(v.righeInizio)
  ? [...pila.slice(0, -1), { ...pila.at(-1), righe: pila.at(-1).righe + (v.righe - v.righeInizio) + 1 }]
  : pila);

/**
 * «Indietro» (ritocchi del 07/10): annulla l'ultimo «Avanti». Tornano turno e Round, le durate finite (con i Round
 * che restano di nuovo contati dal Round di prima), gli effetti degli incantesimi finiti, gli Stati tolti ai nemici e
 * le perdite periodiche applicate a quel turno (PV dei nemici, se non sono cambiati nel frattempo; Round dell'ultima
 * applicazione). Le altre modifiche fatte dopo (PV, «Colpito», Stati, movimenti) restano. Una riga nel registro.
 */
export function indietro(s, adesso) {
  let t = unPassoIndietro(s, adesso);
  // 12/10 (punto 3, sessione di gioco): un «Indietro» deve tornare a un turno vero. Se chi era di turno non c'è più
  // (un nemico eliminato, tolto dallo scontro) il turno non cambierebbe e sembrerebbe che il pulsante non faccia
  // niente: si continua a scendere nella pila finché il turno (o il Round) cambia davvero, o finché la pila finisce.
  const prima = istantanea(s);
  for (let i = 0; i < 50 && t !== s && istantanea(t) === prima && (t.indietro ?? []).length; i++) {
    const dopo = unPassoIndietro(t, adesso);
    if (dopo === t) break;
    t = dopo;
  }
  return t;
}

/** Quello che il master vede dell'Iniziativa: Round, chi è di turno e l'ordine. Due stati uguali qui sono lo stesso turno. */
function istantanea(s) {
  const { ordinati } = ordineIniziativa(s);
  return `${s.round}|${ordinati[Math.min(s.turno, ordinati.length - 1)]?.id ?? ''}|${ordinati.map((p) => p.id).join(',')}`;
}

/** Un solo passo di «Indietro»: annulla l'ultimo «Avanti» (o «Reimposta Iniziativa») della pila. */
function unPassoIndietro(s, adesso) {
  const a = anteprimaIndietro(s);
  if (!a) return s;
  const v = a.voce;
  if (v.tipo === 'iniziativa') {
    // «Reimposta Iniziativa» annullata: tornano tiri, spareggi e ordine fra alleati di prima; di turno chi lo era
    let t = conIniziativaDi(s, v);
    t = { ...t, turno: turnoDello(t, v.prima.diTurno, v.prima.turno), indietro: conRigheProprie(s.indietro.slice(0, -1), v) };
    const parti = [`Indietro: torna l’Iniziativa di prima della «Reimposta»; di turno ${a.diTurno?.nome ?? '—'}.${a.mancante ? ` ${a.mancante} non è più nello scontro.` : ''}`];
    if (a.altre) parti.push(`Restano le modifiche fatte dopo (${a.altre} righe del registro).`);
    return conRiga(t, parti.join(' '), adesso);
  }
  const { ordinati } = ordineIniziativa(s);
  const turno = a.diTurno ? ordinati.indexOf(a.diTurno) : 0;
  const round = v.prima.round;
  const chiave = (d) => `${d.partecipante}|${d.stato}`;
  const presenti = new Set(s.durate.map(chiave));
  const durate = [...s.durate, ...v.durateFinite.filter((d) => !presenti.has(chiave(d)))].map((d) => ({ ...d, rimasti: d.al - round + 1 }));
  const uid = new Set((s.effetti ?? []).map((e) => e.uid));
  const effetti = [...(s.effetti ?? []), ...v.effettiFiniti.filter((e) => !uid.has(e.uid))];
  const nonRimessi = [];
  let partecipanti = s.partecipanti.map((p) => {
    const da = v.statiTolti.filter((x) => x.partecipante === p.id && !p.stati.includes(x.stato)).map((x) => x.stato);
    return da.length ? { ...p, stati: [...p.stati, ...da] } : p;
  });
  // A.202: le forme limitate finite con quell'«Avanti» tornano com'erano (se la creatura non ne ha cambiata un'altra nel frattempo)
  for (const f of v.formeFinite ?? []) partecipanti = partecipanti.map((p) => (p.id === f.id && !p.forma ? { ...p, forma: f.forma } : p));
  let periodici = s.periodici;
  for (const pe of v.perdite) {
    if (periodici) periodici = periodici.map((x) => (x.id === pe.id ? { ...x, ultimo: pe.ultimoPrima } : x));
    if (pe.tipo !== 'nemico') continue;
    const n = partecipanti.find((x) => x.id === pe.bersaglio);
    if (n && n.pv.attuali === pe.pvDopo) partecipanti = partecipanti.map((x) => (x === n ? { ...x, pv: { ...x.pv, attuali: pe.pvPrima } } : x));
    else if (n) nonRimessi.push(`${pe.nome} (PV cambiati dopo)`);
  }
  const t = {
    // le righe di questo «Avanti» e quella di «Indietro» non sono «altre modifiche» per l'«Avanti» precedente
    ...s, round, turno: Math.max(0, turno), durate, partecipanti, indietro: conRigheProprie(s.indietro.slice(0, -1), v),
    ...(s.effetti ? { effetti } : v.effettiFiniti.length ? { effetti } : {}),
    ...(periodici ? { periodici } : {}),
  };
  const parti = [a.mancante
    ? `Indietro: il turno di prima era di ${a.mancante}, che non è più nello scontro${a.cambiaRound ? `, Round ${round}` : ''}; di turno ${a.diTurno?.nome ?? '—'}.`
    : `Indietro: torna il turno di ${a.diTurno?.nome ?? '—'}${a.cambiaRound ? `, Round ${round}` : ''}.`];
  if (v.durateFinite.length || v.effettiFiniti.length) parti.push(`Tornano in corso: ${[...v.durateFinite.map((d) => d.nome), ...v.effettiFiniti.map((e) => e.nome)].join(', ')}.`);
  if (v.perdite.length) parti.push(`Perdite periodiche annullate: ${v.perdite.map((p) => p.nome).join(', ')}.`);
  if (nonRimessi.length) parti.push(`PV non rimessi: ${nonRimessi.join(', ')}.`);
  if (a.altre) parti.push(`Restano le modifiche fatte dopo l’«Avanti» (${a.altre} righe del registro).`);
  return conRiga(t, parti.join(' '), adesso);
}

/** Musica di fondo dello scontro (07/10): il file di musica/ o null; una riga nel registro. */
export function cambiaMusica(s, file, adesso) {
  const m = file || null;
  if ((s.musica ?? null) === m) return s;
  return conRiga({ ...s, musica: m }, m ? `Musica di fondo: ${m}.` : 'Musica di fondo tolta.', adesso);
}

/** Fine scontro: lo stato diventa «chiuso» (il server lo sposta in scontri/archivio/, senza cancellarlo). */
/**
 * **Riapre uno scontro chiuso** (lotto 265; la guida del 264: «Fine scontro» si preme in fretta e non si riapriva).
 * Si rimette lo stato com'era alla chiusura — Round, turno, Iniziativa, durate, colpi, registro, partecipanti con i loro PV e Stati — e nient'altro:
 * non si ricalcola niente. Cambiano soltanto lo stato («aperto»), il segno `chiuso` che si toglie e una riga nel registro che dice che è stato
 * riaperto. `riaperto: { quando, round }` ricorda l'ultima riapertura. Uno scontro non chiuso torna com'è.
 */
export function riapri(s, adesso) {
  if (!s || s.stato !== 'chiuso') return s;
  const { chiuso, ...resto } = s;
  return conRiga({ ...resto, stato: 'aperto', riaperto: { quando: ora(adesso), round: s.round, chiusoAl: chiuso ?? null } }, `Scontro riaperto (era chiuso al Round ${s.round}). Stato com'era alla chiusura.`, adesso);
}

export function chiudi(s, adesso) {
  if (s.stato !== 'aperto') return s;
  return conRiga({ ...s, stato: 'chiuso', chiuso: ora(adesso) }, `Scontro chiuso al Round ${s.round}.`, adesso);
}

/**
 * Lo scontro come lo può leggere un dispositivo che non è il PC del master (12/10/2026, sessione di gioco di Marcello
 * e Davide, punto 2): dal tablet, scegliendo un nemico come bersaglio in «Attacca!», il giocatore vedeva la scheda del
 * nemico (PV, Difese, AR, Stati), perché il server mandava lo scontro intero. Dei nemici restano soltanto id, nome,
 * tipo e lato — il nome è quello che si vede già sulla mappa (src/mappa/vista.js) — e niente altro: nessuna scheda,
 * PV, Ferite, Menomazioni, PM, Stati, attacchi, valori d'Iniziativa, registro, colpi o storico di «Indietro».
 *
 * È un elenco di campi ammessi, non di campi da togliere: un campo nuovo dello scontro non finisce ai tablet per
 * sbaglio. Il turno arriva già calcolato (`turnoDi`: id e nome), così i valori d'Iniziativa non escono dal PC del
 * master; `filtrato: true` lo dice alla scheda, che non mostra i numeri dei nemici e non riscrive lo scontro.
 */
export function scontroPerGiocatori(s) {
  if (!s || typeof s !== 'object' || s.formato !== FORMATO_SCONTRO) return s;
  const t = diTurno(s);
  const suoi = (id) => typeof id === 'string' && id.startsWith('pg:');
  const partecipante = (p) => (p?.tipo === 'pg' ? p : { id: p?.id ?? null, tipo: p?.tipo ?? null, nome: p?.nome ?? null, lato: p?.lato ?? null });
  return {
    formato: s.formato, versione: s.versione, id: s.id, nome: s.nome, creato: s.creato ?? null,
    revisione: s.revisione, stato: s.stato, round: s.round, turno: s.turno,
    partecipanti: (s.partecipanti ?? []).map(partecipante),
    ordineAlleati: [...(s.ordineAlleati ?? [])],
    // durate, perdite periodiche ed effetti: solo quelli che riguardano un PG (gli Stati dei nemici sono roba del master)
    durate: (s.durate ?? []).filter((d) => suoi(d?.partecipante)),
    periodici: (s.periodici ?? []).filter((x) => suoi(x?.bersaglio)),
    effetti: (s.effetti ?? []).filter((e) => (e?.bersagli ?? []).some((b) => suoi(b?.id)))
      .map((e) => ({ uid: e.uid, nome: e.nome, livello: e.livello ?? null, daNome: e.daNome ?? null, dal: e.dal ?? null, al: e.al ?? null,
        testo: e.testo ?? null, concentrazione: !!e.concentrazione, bersagli: (e.bersagli ?? []).filter((b) => suoi(b?.id)) })),
    // il registro racconta i colpi e i PM dei nemici: non esce dal PC del master (le righe si scrivono, non si leggono)
    registro: [],
    turnoDi: t ? { id: t.id, nome: t.nome } : null,
    filtrato: true,
  };
}

/** Controllo minimo di un file di scontro (server e plancia). */
export function validaScontro(s) {
  if (s?.formato !== FORMATO_SCONTRO) return 'non è uno scontro di Mutant';
  if (!/^[a-z0-9-]{1,60}$/.test(String(s.id ?? ''))) return 'id non valido';
  if (!Number.isInteger(s.revisione) || s.revisione < 0) return 'revisione non valida';
  if (!['aperto', 'chiuso'].includes(s.stato)) return 'stato non valido';
  if (!Array.isArray(s.partecipanti) || !Array.isArray(s.registro) || !Array.isArray(s.durate) || !Array.isArray(s.ordineAlleati)) return 'struttura incompleta';
  if (!Number.isInteger(s.round) || s.round < 1 || !Number.isInteger(s.turno) || s.turno < 0) return 'Round o turno non validi';
  // «Indietro» (07/10): storico degli «Avanti», facoltativo
  // musica di fondo (07/10): il nome di un file della cartella musica/, facoltativo
  if (s.musica !== undefined && s.musica !== null && !(typeof s.musica === 'string' && /^[^/\\]{1,200}$/.test(s.musica))) return 'musica di fondo non valida';
  if (s.indietro !== undefined && !(Array.isArray(s.indietro) && s.indietro.every((v) => v && v.prima && Number.isInteger(v.prima.round) && Number.isInteger(v.righe) && Array.isArray(v.durateFinite) && Array.isArray(v.statiTolti) && Array.isArray(v.perdite)))) return 'storico di «Indietro» non valido';
  const nemicoRotto = s.partecipanti.find((p) => p?.tipo === 'nemico'
    && !(Number.isInteger(p.pv?.attuali) && Number.isInteger(p.pv?.massimo) && Array.isArray(p.stati) && p.scheda && typeof p.scheda === 'object'));
  if (nemicoRotto) return `nemico ${nemicoRotto.nome ?? nemicoRotto.id}: PV, Stati o scheda mancanti`;
  // perdite periodiche degli Stati (§5.15, §5.18; src/periodici.js): presenti solo dal 04/10/2026
  if (s.periodici !== undefined) {
    if (!Array.isArray(s.periodici)) return 'periodici non valido';
    const rotta = s.periodici.find((p) => !(p && typeof p.bersaglio === 'string' && typeof p.stato === 'string'
      && (Number.isInteger(p.valore) || typeof p.formula === 'string')
      && Number.isInteger(p.dal) && Number.isInteger(p.ultimo)));
    if (rotta) return `perdita periodica di ${rotta?.nome ?? rotta?.bersaglio ?? '?'}: bersaglio, Stato, valore o Round mancanti`;
  }
  return null;
}

/**
 * Colpo applicato dalla plancia (pezzo 4, src/danno.js → applicaColpo): riga di registro e pila dei colpi per
 * «Annulla ultimo colpo». Per un nemico i valori stanno nello scontro e si aggiornano qui; per un PG nel suo
 * file (la plancia lo riscrive), qui resta la traccia con i valori di prima per annullare.
 * @param colpo { bersaglio: id del partecipante o «pg:<chiave>», nome, tipo: 'pg'|'nemico', file?, testo,
 *   prima: { pv, ferite, menomazioni?, stati }, dopo: { pv, ferite, menomazioni?, stati } }
 */
export function registraColpo(s, colpo, adesso) {
  let t = { ...s, colpi: [...(s.colpi ?? []), { ...colpo, ora: ora(adesso), round: s.round }].slice(-30) };
  if (colpo.tipo === 'nemico') {
    t = { ...t, partecipanti: t.partecipanti.map((p) => (p.id === colpo.bersaglio ? statoNemico(p, colpo.dopo) : p)) };
  }
  return conRiga(t, colpo.testo, adesso);
}

/** Valori di un nemico dopo (o prima di) un colpo: PV, Ferite, Menomazioni e Stati (A.73, decisione 7). */
function statoNemico(p, v) {
  return {
    ...conPv(p, v.pv), stati: v.stati ?? p.stati,
    ...(Number.isInteger(v.ferite) ? { ferite: v.ferite } : {}),
    ...(Array.isArray(v.menomazioni) ? { menomazioni: v.menomazioni } : {}),
    // A.164: il contatore di Morente del nemico segue il colpo (annullando, torna com'era)
    ...('morente' in v ? { morente: v.morente ?? undefined } : {}),
  };
}

/**
 * A.164 (16/10/2026): il nemico oltre Grave entra in Morente, come un PG. Il contatore parte dalla COS
 * intera del profilo, fissata all'ingresso, con il Round e la posizione d'Iniziativa di allora; senza COS
 * si apre lo stesso e l'app chiede il dato. Le Ferite eccedenti del colpo d'ingresso non lo abbreviano;
 * ogni nuova Ferita successiva toglie un Round.
 * @returns il blocco morente del partecipante dopo il colpo, o undefined se non è Morente
 */
export function morenteDopoColpo(s, p, feritePrima, feriteDopo, dati) {
  // lotto 203: una creatura senza Ferite non entra in Morente e non ha contatore (Mostri 0.69 §4.2). Il confine si
  // chiede a src/senza-ferite.js, in un posto solo: se si aprisse un contatore, al tavolo qualcuno le conterebbe
  // i Round di sopravvivenza e aspetterebbe una stabilizzazione che non esiste.
  if (!puoEntrareInMorente(p?.scheda ?? p, dati)) return undefined;
  const grado = gradoMorente(dati);
  if (feriteDopo < grado) return undefined;
  const cos = p.scheda?.caratteristiche?.COS;
  const nuovo = () => apriMorente({ round: s.round, turno: s.turno, cos: Number.isInteger(cos) ? cos : null });
  // ingresso: contatore pieno, Ferite in eccesso ignorate (A.159 punto 3, confermato dalla A.164)
  if (feritePrima < grado) return nuovo();
  const nuove = Math.max(0, feriteDopo - Math.max(feritePrima, grado));
  const base = p.morente ?? nuovo();
  return nuove ? togliRound(base, nuove, dati) : base;
}

/** A.164: «Stabilizza» un nemico — torna a Grave e il contatore si spegne. */
export function stabilizzaNemico(s, id, dati, adesso) {
  const p = s.partecipanti.find((x) => x.id === id);
  if (p?.tipo !== 'nemico') throw new Error('partecipante non trovato fra i nemici');
  if (!p.morente || p.morente.attivo === false) return s;
  const grave = Math.max(0, gradoMorente(dati) - 1);
  const nome = dati.regole.ferite.stati[grave - 1]?.nome ?? 'Grave';
  // lotto 193: il contatore si **disattiva**, non sparisce — anche per un nemico. Un contatore disattivato a 0
  // non è un contatore esaurito, e la plancia del Direttore deve poterlo distinguere (§5.14.2).
  const mo = { ...p.morente, attivo: false, quando: adesso ?? new Date().toISOString() };
  const t = { ...s, partecipanti: s.partecipanti.map((x) => (x.id === id ? { ...x, ferite: grave, morente: mo } : x)) };
  return conRiga(t, `${p.nome}: stabilizzato, torna a ${nome} e il contatore si disattiva (§5.14.2).`, adesso);
}

/** A.164: toglie (o rimette) Round al contatore di un nemico Morente: nuove Ferite fuori turno, correzioni. */
export function scalaMorenteNemico(s, id, n, dati, adesso) {
  const p = s.partecipanti.find((x) => x.id === id);
  if (p?.tipo !== 'nemico' || !p.morente) throw new Error('questo nemico non è Morente');
  const morente = togliRound(p.morente, n, dati);
  const t = { ...s, partecipanti: s.partecipanti.map((x) => (x.id === id ? { ...x, morente } : x)) };
  const v = statoMorente({ morente, round: s.round }, dati, { turno: s.turno });
  const quanti = v?.cosMancante ? 'COS da inserire' : `${v?.round} Round rimasti`;
  return conRiga(t, `${p.nome}: ${n > 0 ? `−${n}` : `+${-n}`} al contatore di Morente (${quanti}).`, adesso);
}

/** A.164: la COS inserita dal Direttore a scontro in corso; i Round già trascorsi restano contati. */
export function cosNemico(s, id, cos, dati, adesso) {
  const p = s.partecipanti.find((x) => x.id === id);
  if (p?.tipo !== 'nemico') throw new Error('partecipante non trovato fra i nemici');
  if (!Number.isInteger(cos) || cos <= 0) throw new Error('COS: un numero intero maggiore di zero');
  const scheda = { ...(p.scheda ?? {}), caratteristiche: { ...(p.scheda?.caratteristiche ?? {}), COS: cos } };
  const morente = p.morente ? conCos(p.morente, cos) : null;
  const t = { ...s, partecipanti: s.partecipanti.map((x) => (x.id === id ? { ...x, scheda, ...(morente ? { morente } : {}) } : x)) };
  const v = morente ? statoMorente({ morente, round: s.round }, dati, { turno: s.turno }) : null;
  const coda = v ? ` Morente: ${v.round} Round, ${v.trascorsi} già trascorsi dall’ingresso.` : '';
  return conRiga(t, `${p.nome}: COS ${cos} inserita dal Direttore.${coda}`, adesso);
}

/** Toglie l'ultimo colpo: per un nemico rimette PV, Ferite, Menomazioni e Stati di prima; restituisce anche il colpo, per il file del PG. */
export function annullaUltimoColpo(s, adesso) {
  const colpo = (s.colpi ?? []).at(-1);
  if (!colpo) throw new Error('nessun colpo da annullare');
  let t = { ...s, colpi: s.colpi.slice(0, -1) };
  if (colpo.tipo === 'nemico') {
    t = { ...t, partecipanti: t.partecipanti.map((p) => (p.id === colpo.bersaglio ? statoNemico(p, colpo.prima) : p)) };
  }
  return { scontro: conRiga(t, `Annullato l’ultimo colpo a ${colpo.nome}: PV ${colpo.dopo.pv} → ${colpo.prima.pv}${colpo.prima.ferite !== undefined && colpo.prima.ferite !== colpo.dopo.ferite ? `, Ferite ${colpo.dopo.ferite} → ${colpo.prima.ferite}` : ''}.`, adesso), colpo };
}

/**
 * Attacco scritto a mano per un partecipante provvisorio (pezzo 5): nome, ravvicinato o a distanza, VA, danno
 * («1d6+2»), natura; portata o gittata predefinite (1 Q, 10 Q). null se mancano i dati essenziali.
 */
export function attaccoManuale(a) {
  if (!a || !String(a.nome ?? '').trim() || !Number.isInteger(a.va) || !/^\d+d\d+([+-]\d+)?$/.test(String(a.danno ?? '').replace(/\s+/g, ''))) return null;
  const distanza = a.tipo === 'distanza';
  return {
    nome: String(a.nome).trim(), tipo: distanza ? 'distanza' : 'ravvicinato', va: a.va, danno: String(a.danno).replace(/\s+/g, ''),
    natura: ['Naturale', 'Magico', 'Etereo'].includes(a.natura) ? a.natura : 'Naturale',
    ...(distanza ? { gittata_q: Number.isInteger(a.gittata_q) ? a.gittata_q : 10, modalita: ['S'] } : { portata_q: Number.isInteger(a.portata_q) ? a.portata_q : 1 }),
  };
}

/**
 * Attacco di un partecipante (pezzo 5, «Attacca!» dei nemici): una riga di registro con chi attacca, chi,
 * con che cosa, il VA, i tiri e l'esito. Va prima della riga del colpo (pezzo 4) se colpisce.
 * @param a { attaccante, bersaglio, arma, va, tiri: [{ valore, origine, esito }], esito }
 */
export function registraAttacco(s, a, adesso) {
  const t = conRiga(s, testoAttacco(a), adesso);
  // A.254 (06/11/2026): la riga porta chi ha attaccato e in che Round, per sapere se la testa di una creatura si può
  // ancora spostare (non fra un attacco e l'altro per cercare una linea più favorevole)
  if (a?.attaccante) t.registro[t.registro.length - 1].attacco = { da: a.attaccante, ...(a.arma ? { arma: a.arma } : {}) };
  return t;
}

/**
 * Lotto 259 (gruppo E del registro dei blocchi): un attacco che il profilo non descrive (nessun attacco nei dati, o nessun bersaglio
 * nell'elenco) non si inventa: si scrive una riga «attacco descritto al tavolo» e il turno prosegue; VA e danno li decide il Direttore.
 * @param a { attaccante, bersaglio?, perche }
 */
export function registraAttaccoDescritto(s, a, adesso) {
  const t = conRiga(s, `${a.attaccante} attacca${a.bersaglio ? ` ${a.bersaglio}` : ''}: attacco descritto al tavolo (${a.perche}); VA e danno li decide il Direttore.`, adesso);
  t.registro[t.registro.length - 1].attacco = { da: a.attaccante };
  return t;
}

/**
 * A.254: il partecipante `nome` ha già attaccato in questo Round? Si legge dal registro, dove ogni attacco lascia la
 * sua riga (registraAttacco). Serve a dire al Direttore che la testa non si sposta fra un attacco e l'altro.
 */
export const haAttaccatoNelRound = (s, nome, round = null) => (s?.registro ?? [])
  .some((r) => r.round === (Number.isInteger(round) ? round : s?.round) && r.attacco?.da === nome);

/** Testo della riga dell'attacco (anche in testa alla riga del colpo, quando un PG colpisce un nemico dalla scheda). */
export function testoAttacco(a) {
  const ESITI = { magistrale: 'Successo Magistrale, colpito', successo: 'colpito', fallimento: 'mancato', maldestro: 'Fallimento Maldestro', automatico: 'colpito (successo automatico, §1.7)', impossibile: 'impossibile' };
  // con più tiri (raffiche, Manovre con più attacchi) l'esito di ciascuno; i tiri non necessari (successo automatico) non si scrivono
  const fatti = (a.tiri ?? []).filter((t) => Number.isInteger(t.valore));
  const tiri = fatti.map((t) => `${t.valore}${t.origine === 'app' ? ' (app)' : ' (dal vivo)'}${fatti.length > 1 ? ` ${ESITI[t.esito] ?? t.esito}` : ''}`).join(', ');
  return `${a.attaccante} attacca ${a.bersaglio} con ${a.arma}: VA ${a.va}${tiri ? `, tiro ${tiri}` : ''} → ${ESITI[a.esito] ?? a.esito}.`;
}

/**
 * Attacco di Opportunità segnalato dalla mappa (07/10/2026, Giocatore §5.3): una riga nel registro, con chi può
 * attaccare e chi; nessun tiro. La riga porta { opportunita: { da, contro, movimento? } } per sapere se l'avversario
 * l'ha già avuto in questo Round (una sola volta per Round) e per ritirarla se il movimento si annulla.
 * Se nello scontro letto ora l'avversario l'ha già avuto (un'altra finestra, una scrittura in coda), nessuna riga.
 */
export function rigaOpportunita(s, { da, nomeDa, contro, nomeContro, movimento = null }, adesso) {
  if (opportunitaNelRound(s, da)) return s;
  const t = conRiga(s, `Mappa: ${nomeContro} è uscito dalla ZoC di ${nomeDa}: Attacco di Opportunità di ${nomeDa} nei suoi confronti.`, adesso);
  t.registro[t.registro.length - 1].opportunita = { da, contro, ...(movimento ? { movimento } : {}) };
  return t;
}

/** L'avversario `da` ha già avuto un Attacco di Opportunità segnalato in questo Round? */
export const opportunitaNelRound = (s, da) => (s?.registro ?? []).some((r) => r.round === s.round && r.opportunita?.da === da);

/**
 * Movimento fatto dall'Aiuto-master (A.122, 08/10): una riga nel registro, «mosso da Aiuto-master (tablet di …)», con il
 * movimento della mappa (Ctrl+Z del master la toglie insieme al movimento).
 */
export function rigaAiutoMaster(s, { nome, aiuto, costo, modo, movimento = null }, adesso) {
  const t = conRiga(s, `Mappa: ${nome} mosso da Aiuto-master (tablet di ${aiuto})${Number.isFinite(costo) ? `: ${String(costo).replace('.', ',')} Q${modo ? ` (${modo})` : ''}` : ''}.`, adesso);
  t.registro[t.registro.length - 1].aiutoMaster = { aiuto, ...(movimento ? { movimento } : {}) };
  return t;
}

/**
 * Lotto 247: un movimento fatto da un tablet contro una regola (fuori turno, oltre il movimento del Round, fuori
 * dall'area) lascia una riga nel registro dello scontro, che è il posto dove il Direttore guarda. L'app avvisa e non
 * ferma; ma quello che è stato fatto si deve vedere, con il motivo scritto per esteso.
 */
export function rigaMovimentoAvvisato(s, { nome, avvisi, costo, modo, movimento = null }, adesso) {
  const motivi = (Array.isArray(avvisi) ? avvisi : [avvisi]).filter(Boolean).join('; ');
  if (!motivi) return s;
  const quanto = Number.isFinite(costo) ? `: ${String(costo).replace('.', ',')} Q${modo ? ` (${modo})` : ''}` : '';
  const t = conRiga(s, `Mappa: ${nome} si è mosso dal tablet con un avviso${quanto} — ${motivi}`, adesso);
  t.registro[t.registro.length - 1].avvisoMovimento = { ...(movimento ? { movimento } : {}), motivi };
  return t;
}

/** «Annulla ultimo movimento» o Ctrl+Z sulla mappa: via le righe degli Attacchi di Opportunità (e dell'Aiuto-master) di quel movimento. */
export function senzaOpportunitaDelMovimento(s, movimento) {
  const registro = (s.registro ?? []).filter((r) => r.opportunita?.movimento !== movimento && r.aiutoMaster?.movimento !== movimento && r.avvisoMovimento?.movimento !== movimento);
  return registro.length === (s.registro ?? []).length ? s : { ...s, registro };
}

/**
 * Movimento «Libero» della mappa di battaglia (primo test di Marcello, 06/10/2026): il master sposta un token dove vuole,
 * fuori dall'area e dal conteggio del movimento; nel registro resta una riga.
 */
/** Template tolti dalla mappa in un colpo (ritocchi del 07/10): una riga nel registro. */
export function rigaTemplateTolti(s, { quanti, temporanei = true }, adesso) {
  return conRiga(s, `Mappa: tolti ${quanti} template${temporanei ? (quanti === 1 ? ' temporaneo' : ' temporanei') : ''}.`, adesso);
}

/** Porta aperta o chiusa da un token sulla mappa (A.125: 1 AzP, senza Prova): una riga nel registro. */
export function rigaPorta(s, { nome, azione, azp = 1 }, adesso) {
  return conRiga(s, `Mappa: ${nome} ${azione === 'apri' ? 'apre' : 'chiude'} una porta (${azp} AzP).`, adesso);
}

/** Spostamento di gruppo sulla mappa (07/10, src/mappa/gruppo.js): una riga sola per tutto il gruppo. */
export function rigaGruppo(s, { quanti, aggiustati = 0 }, adesso) {
  return conRiga(s, `Mappa: spostati ${quanti} token insieme${aggiustati ? ` (${aggiustati} al quadretto libero più vicino)` : ''}; libero, non conta nel movimento.`, adesso);
}

export function rigaMovimentoLibero(s, nome, da, a, adesso) {
  return conRiga(s, `Mappa: ${nome} spostato liberamente da (${da.join(', ')}) a (${a.join(', ')}); non conta nel movimento.`, adesso);
}

/**
 * Righe del registro aggiunte (o riscritte: i clic ripetuti su − e + dei PV) fra due stati dello stesso scontro;
 * per uno scontro nuovo, tutte. Le usa la plancia per le conferme delle azioni (src/ui/avvisi.js).
 * @returns {{ testo, chiave: 'pv:<id>' | 'pm:<id>' | null }[]} (chiave: righe dei clic su − e +, un avviso per nemico)
 */
export function righeNuove(prima, dopo) {
  if (!dopo?.registro) return [];
  const vecchie = prima?.id === dopo.id ? prima.registro ?? [] : [];
  let k = 0;
  while (k < vecchie.length && k < dopo.registro.length && vecchie[k].ora === dopo.registro[k].ora && vecchie[k].testo === dopo.registro[k].testo) k++;
  return dopo.registro.slice(k).map((r) => ({ testo: r.testo, chiave: r.pv ? `pv:${r.pv.id}` : r.pm ? `pm:${r.pm.id}` : null }));
}

export function registraRiga(s, testo, adesso) {
  if (!String(testo ?? '').trim()) throw new Error('riga di registro vuota');
  return conRiga(s, String(testo).trim(), adesso);
}

/**
 * Immagine del token di un tipo di nemico (A.131, decisione di Marcello del 06/10/2026: non è una regola) su tutte le
 * sue copie nello scontro: { file, ridotta } in mappe/, oppure null per tornare alle iniziali. Nessuna riga di registro.
 */
export function conImmagineNemico(s, tipo, immagine) {
  const partecipanti = s.partecipanti.map((p) => {
    if (p.tipo !== 'nemico' || p.nemico !== tipo) return p;
    const { immagine: _, ...scheda } = p.scheda ?? {};
    return { ...p, scheda: immagine ? { ...scheda, immagine } : scheda };
  });
  return { ...s, partecipanti };
}

// ---------------------------------------------------------------------------------------------------------------------
// A.203 e A.202 (risposte di Davide del 30/10/2026)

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
 * A.203 — il Direttore cambia la configurazione di una creatura. **Cambia solo la misura**: PV, PM, Ferite, Menomazioni, Stati,
 * durate, usi delle capacità, Azioni già spese e posto nell'Iniziativa restano esattamente quelli di prima — «rimane la stessa
 * creatura». Il token sulla mappa segue (src/mappa/partecipanti.js → adattaToken). Una riga nel registro.
 */
export function cambiaConfigurazione(s, id, idConfig, adesso) {
  const p = s.partecipanti.find((x) => x.id === id);
  if (p?.tipo !== 'nemico') throw new Error('partecipante non trovato fra i nemici');
  const c = (p.scheda?.configurazioni ?? []).find((x) => x.id === idConfig);
  if (!c) throw new Error(`${p.nome}: configurazione «${idConfig}» non prevista dal profilo`);
  if (configurazioneAttuale(p)?.id === c.id && (p.configurazione ?? c.id) === c.id) return s;
  const t = { ...s, partecipanti: s.partecipanti.map((x) => (x.id === id ? { ...x, configurazione: c.id } : x)) };
  const att = attacchiAttuali({ ...p, configurazione: c.id }).map((a) => a.nome);
  const conAtt = Array.isArray(c.attacchi) ? ` Attacchi di questa forma: ${att.join(', ') || 'nessuno'}.` : '';
  // la frase di prima (A.203) resta identica dove la forma non dichiara attacchi; con gli attacchi (A.288) dice anche che gli effetti restano
  return conRiga(t, `${p.nome}: ${c.nome} (${c.spazio}).${conAtt} ${conAtt ? 'PV, PM, effetti, Ferite, Stati e Azioni già spese restano.' : 'PV, PM, Ferite, Stati e Azioni già spese restano.'}`, adesso);
}

/**
 * A.288 (risposta di Davide del 19/11/2026) — gli attacchi della forma attuale. Una creatura a più forme (i licantropi: umanoide,
 * animale, ibrida; n forme, non due: la tigre mannara ne ha tre) è una creatura sola con una scheda sola; ogni configurazione che
 * dichiara `attacchi` (i nomi, come nella scheda) offre **solo** quegli attacchi, come dice la colonna «Portata e costo» del
 * manuale. Una configurazione senza `attacchi` (l'Ammantato aperto o raccolto: la postura cambia l'ingombro, non l'elenco; la
 * Madre delle Murene) li offre tutti, com'è sempre stato. L'app non sceglie la forma: la sceglie il Direttore.
 */
export function attacchiAttuali(p) {
  const tutti = p?.scheda?.attacchi ?? [];
  const conf = configurazioneAttuale(p);
  if (!Array.isArray(conf?.attacchi)) return tutti;
  return tutti.filter((a) => conf.attacchi.includes(a.nome));
}

/** Gli attacchi della scheda che la forma attuale non offre (per dirlo al Direttore, senza nasconderli in silenzio). */
export function attacchiNonInForma(p) {
  const offerti = new Set(attacchiAttuali(p).map((a) => a.nome));
  return (p?.scheda?.attacchi ?? []).filter((a) => !offerti.has(a.nome));
}

/**
 * A.288 — «massimo un Morso per Round, comprese le Opportunità» (lupo mannaro; per gli altri licantropi lo scrive la loro scheda
 * del Manuale dei Mostri 0.69): quante volte `nomeAttacco` è già stato usato da `p` in questo Round. Si leggono gli attacchi
 * registrati con quel nome e, solo se la forma attuale non ha altro attacco (il lupo in forma animale ha il solo Morso), gli
 * Attacchi di Opportunità segnalati dalla mappa: una riga di Opportunità non dice con quale attacco è stata fatta.
 */
export function usiAttaccoNelRound(s, p, nomeAttacco) {
  const reg = s?.registro ?? [];
  const diQuestoRound = reg.filter((r) => r.round === s?.round);
  let n = diQuestoRound.filter((r) => r.attacco?.da === p.nome && r.attacco?.arma === nomeAttacco).length;
  const sole = attacchiAttuali(p);
  if (sole.length === 1 && sole[0].nome === nomeAttacco) n += diQuestoRound.filter((r) => r.opportunita?.da === p.id).length;
  return n;
}

/**
 * A.288 — l'avviso (mai un blocco: l'ultima parola è del Direttore) se `attacco` ha un limite per Round (`limiti_attacco` della
 * scheda) e il limite è già raggiunto. null se non c'è un limite o non è raggiunto.
 */
export function avvisoLimiteAttacco(s, p, attacco) {
  const nome = typeof attacco === 'string' ? attacco : attacco?.nome;
  const lim = (p?.scheda?.limiti_attacco ?? []).find((l) => l.attacco === nome);
  if (!lim) return null;
  const usi = usiAttaccoNelRound(s, p, nome);
  if (usi < lim.per_round) return null;
  return `${nome}: massimo ${lim.per_round} per Round${lim.comprese_opportunita ? ', comprese le Opportunità' : ''}; in questo Round ${p.nome} l’ha già usato (${usi}). Decidi tu se vale ancora (A.288).`;
}

/**
 * A.202 — la forma attuale di una creatura (la Murena della Roccia cucciolo è eterea, in overdose corporea): la prima del
 * profilo se non ne ha una scelta. null se il profilo non ha forme.
 */
export function formaAttuale(p) {
  const forme = p?.scheda?.forme ?? [];
  if (!forme.length) return null;
  return forme.find((x) => x.id === p.forma?.id) ?? forme[0];
}

/**
 * A.202 — il Direttore cambia la forma. La forma di partenza (la prima) si ripristina e basta; un'altra può avere un limite:
 * `fino` è l'ultimo Round in cui vale (per l'overdose: il Round successivo a quello dell'assorbimento, R+1); passato quel Round
 * la creatura torna alla forma di partenza da sola («Avanti»; «Indietro» la rimette com'era).
 */
export function cambiaForma(s, id, idForma, { fino = null } = {}, adesso) {
  const p = s.partecipanti.find((x) => x.id === id);
  if (p?.tipo !== 'nemico') throw new Error('partecipante non trovato fra i nemici');
  const forme = p.scheda?.forme ?? [];
  const f = forme.find((x) => x.id === idForma);
  if (!f) throw new Error(`${p.nome}: forma «${idForma}» non prevista dal profilo`);
  if (fino !== null && !(Number.isInteger(fino) && fino >= s.round)) throw new Error('l’ultimo Round della forma dev’essere questo Round o uno dei prossimi');
  const prima = formaAttuale(p);
  const iniziale = f.id === forme[0].id;
  if (prima?.id === f.id && (iniziale || (p.forma?.fino ?? null) === fino)) return s;
  const { forma: _f, ...resto } = p;
  const nuovo = iniziale ? resto : { ...resto, forma: { id: f.id, ...(fino !== null ? { fino } : {}) } };
  const t = { ...s, partecipanti: s.partecipanti.map((x) => (x.id === id ? nuovo : x)) };
  const limite = !iniziale && fino !== null ? ` fino alla fine del Round ${fino}` : '';
  return conRiga(t, `${p.nome}: ${f.nome}${limite}.${f.muove ? '' : ' Non si muove volontariamente.'}${f.attacca ? '' : ' Non attacca.'}${f.schiva ? '' : ' Non Schiva.'}${f.attraversa_roccia ? '' : ' Non attraversa la roccia.'}`, adesso);
}

/** Le creature la cui forma limitata è finita all'inizio del Round `round`: [{ id, nome, forma }] (per «Avanti» e «Indietro»). */
export function formeFinite(s, round) {
  return s.partecipanti.filter((p) => p.tipo === 'nemico' && Number.isInteger(p.forma?.fino) && p.forma.fino < round).map((p) => ({ id: p.id, nome: p.nome, forma: { ...p.forma }, torna: p.scheda?.forme?.[0]?.nome ?? null }));
}
