// I passi del wizard (sequenza §2.0 del Manuale del Giocatore). Ogni passo si genera dai dati.
import { h, segno, dadi } from './dom.js';
import { validaScelte } from '../calc.js';
import { profiloCompetenze, listeCompetenza } from '../competenze.js';
import { eTaumaturgo, specTiroPuntiEroe, CAMPI_ANAGRAFICA } from '../character.js';
import { statoIncantesimi, motivoBloccoIncantesimo, regoleIncantesimi } from '../incantesimi.js';
import { info, elencoInfo, etichettaMacro, pallini } from './tooltip.js';
import { stemma } from './immagini.js';
import { classeMacrofamiglia } from '../palette.js';
import { componenteTiro } from './tiro.js';
import { campoRitratto } from './ritratto.js';
import { valoreTiro } from '../tiri.js';
import { renderEquipaggiamento } from './equipaggiamento.js';
import { renderDotazione } from './dotazione.js';
import { dotazioneApplicata } from '../dotazioni.js';
import { postiTalenti } from '../avanzamento.js';
import { rigaEffetto } from './talenti-scelta.js';
import { delNome } from '../lingua.js';
import { etichettaIndirizzo } from '../talenti-testi.js';

const trova = (lista, nome) => lista.find((x) => x.nome === nome);
const GRADI = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V', 6: 'VI' };
const somma = (obj) => Object.values(obj ?? {}).reduce((s, v) => s + v, 0);

/**
 * Contesto passato a ogni passo:
 * { dati, scelte, scheda, ante, ui, aggiorna(modifica, {ridisegna}), ridisegna() }
 */
export const PASSI = [
  {
    // Il manuale (§2.0) lo chiama «Concetto»; la chiave nelle scelte resta `concetto`.
    // L'anagrafica è facoltativa e descrittiva: non entra nel controllo di completezza.
    titolo: 'Background e anagrafica', rif: '§2.0',
    completo: ({ scelte }) => !!scelte.nome.trim() && !!scelte.concetto.trim(),
    render: passoBackground,
  },
  {
    titolo: 'Corporazione', rif: '§2.9, §2.11',
    completo: ({ scelte }) => !!scelte.corporazione,
    render: passoCorporazione,
  },
  {
    titolo: 'Caratteristiche', rif: '§2.1',
    requisito: ({ scelte }) => (scelte.corporazione ? null : 'Scegli prima la Corporazione.'),
    completo: ({ scheda }) => !scheda.errori.some((e) => e.campo.startsWith('puntiCaratteristica')),
    render: passoCaratteristiche,
  },
  {
    titolo: 'Addestramento', rif: '§2.2–2.8, §2.10–2.11',
    completo: ({ scelte }) => !!scelte.addestramento,
    render: passoAddestramento,
  },
  {
    titolo: 'Classe', rif: '§2.12, cap. 3',
    requisito: ({ scelte }) => (scelte.addestramento ? null : 'Scegli prima l’Addestramento.'),
    completo: ({ scheda }) => !scheda.errori.some((e) => e.campo === 'classe' || e.campo.startsWith('parametriTalenti')),
    render: passoClasse,
  },
  {
    // Talenti v1.0 (lotto 2, 25/10/2026): la Specializzazione del Grado iniziale, dall'elenco della Classe. La A.185 è
    // aperta (in quale fase del §2.0): nel frattempo si sceglie subito dopo la Classe.
    titolo: 'Specializzazione', rif: 'Talenti v1.0 (A.185)',
    visibile: ({ scelte }) => scelte.regimeTalenti === 2,
    requisito: ({ scelte }) => (scelte.classe ? null : 'Scegli prima la Classe.'),
    completo: ({ scelte, dati }) => postoIniziale(scelte, dati, { opzioni: false })?.valida === true,
    render: passoSpecializzazioneIniziale,
  },
  {
    titolo: 'Abilità', rif: '§2.13',
    requisito: ({ scelte }) => (!scelte.corporazione ? 'Scegli prima la Corporazione.'
      : !scelte.addestramento ? 'Scegli prima l’Addestramento.'
        : !scelte.classe ? 'Scegli prima la Classe.' : null),
    completo: ({ scheda }) => !!scheda.abilita && !scheda.errori.some((e) => e.campo.startsWith('puntiAbilitaLiberi')),
    render: passoAbilita,
  },
  {
    titolo: 'Incantesimi', rif: '§2.10, §3.8, Magia §1',
    visibile: ({ scelte, dati }) => eTaumaturgo(scelte, dati),
    requisito: ({ scelte }) => (!scelte.corporazione ? 'Scegli prima la Corporazione.'
      : !scelte.classe ? 'Scegli prima la Classe.' : null),
    completo: ({ ante }) => !!ante.incantesimi?.completo,
    render: passoIncantesimi,
  },
  {
    titolo: 'Punti Eroe', rif: '§2.15',
    completo: ({ scelte }) => Number.isInteger(valoreTiro(scelte.puntiEroe)),
    render: passoPuntiEroe,
  },
  {
    // app.js cerca il passo per titolo (PASSO_EQUIPAGGIAMENTO)
    titolo: 'Equipaggiamento', rif: '§2.16',
    completo: ({ scelte }) => dotazioneApplicata(scelte.equipaggiamento),
    render: passoEquipaggiamento,
  },
  {
    titolo: 'Scheda', rif: '§2.17',
    requisito: ({ scelte }) => (scelte.corporazione && scelte.addestramento && scelte.classe
      ? null : 'Servono almeno Corporazione, Addestramento e Classe.'),
    completo: ({ scheda }) => scheda.completa === true,
    // la scheda finale è la vista a tab (src/ui/tab.js, #/p/<id>): app.js ci reindirizza
    render: () => [],
  },
];

export const passoVisibile = (i, ctx) => !PASSI[i].visibile || PASSI[i].visibile(ctx);
export const requisitoPasso = (i, ctx) => PASSI[i].requisito?.(ctx) ?? null;

// ---------------------------------------------------------------------------
// componenti comuni

/** <details> che ricorda se era aperto fra un ridisegno e l'altro. */
export function dettagli(ctx, chiave, sommario, ...contenuto) {
  const d = h('details', { open: ctx.ui.aperti.has(chiave) }, h('summary', {}, sommario), ...contenuto);
  d.addEventListener('toggle', () => (d.open ? ctx.ui.aperti.add(chiave) : ctx.ui.aperti.delete(chiave)));
  return d;
}

export function bottoneScelta(selezionato, onclick, etichetta = 'Scegli') {
  return selezionato
    ? h('button', { type: 'button', class: 'btn scelto', spento: 'È già la tua scelta.', 'aria-pressed': 'true' }, 'Scelta ✓')
    : h('button', { type: 'button', class: 'btn primario', onclick }, etichetta);
}

export function bonusSalvezze(ctx, obj) {
  const v = ctx.dati.caratteristiche.salvezze.filter((s) => obj[s.id]).map((s) => `+${obj[s.id]} ${s.nome}`);
  return v.length ? v.join(', ') : 'nessuno';
}

export function carta(selezionata, ...figli) {
  return h('article', { class: `carta${selezionata ? ' selezionata' : ''}` }, ...figli);
}

/**
 * Perché una modifica proposta non è ammessa: il primo errore di validaScelte di tipo violazione
 * sui campi indicati, oppure null. Così la UI applica esattamente le regole del motore.
 */
function vietato(ctx, proposta, campi) {
  return validaScelte({ ...ctx.scelte, ...proposta }, ctx.dati)
    .find((x) => x.tipo === 'violazione' && campi.includes(x.campo)) ?? null;
}

export function contatore(rimasti, totale, etichetta) {
  const classe = rimasti === 0 ? 'ok' : rimasti < 0 ? 'errore' : 'attenzione';
  // lotto 267: oltre il totale il contatore non dice «−1 da spendere» (che non si capisce): dice quanti sono in più, e che si procede
  if (rimasti < 0) {
    return h('p', { class: `contatore ${classe}`, role: 'status' },
      h('strong', {}, `${totale - rimasti} su ${totale}`), ` ${etichetta}: ${-rimasti} in più. Puoi procedere comunque: alla conferma resta un avviso, e il Direttore lo trova nel diario.`);
  }
  return h('p', { class: `contatore ${classe}`, role: 'status' },
    h('strong', {}, String(rimasti)), ` ${etichetta} da spendere su ${totale}`);
}

/**
 * Lotto 246: il «+» e il «−» dicono che cosa non torna e lasciano fare. Prima si spegnevano, e con loro si spegneva
 * la distribuzione dei punti: è la famiglia di blocchi che la sera del 22/11 ha tenuto fermo il tavolo. Quello che il
 * giocatore distribuisce lo controlla la conferma del passo, che avvisa («Procedi comunque») e non ferma (lotto 241).
 * Un motivo che non è una regola ma un'impossibilità vera si passa come «fermo: true» (oggi nessuno lo fa).
 */
export function stepper(valore, { meno, piu, motivoMeno, motivoPiu, etichetta, fermo = false }) {
  const bottone = (segno, onclick, motivo, testo) => h('button', {
    type: 'button', class: `btn tondo${motivo ? ' con-avviso' : ''}`, onclick, spento: fermo && motivo,
    title: motivo ?? `${testo} un punto a ${etichetta}`, 'aria-label': `${testo} un punto a ${etichetta}${motivo ? `: ${motivo}` : ''}`,
  }, segno);
  return h('span', { class: 'stepper' },
    bottone('−', meno, motivoMeno, 'Togli'),
    h('output', { class: 'valore-stepper' }, String(valore)),
    bottone('+', piu, motivoPiu, 'Aggiungi'),
  );
}

// ---------------------------------------------------------------------------
// 0 Background

function passoBackground(ctx) {
  const { scelte } = ctx;
  return [
    h('p', { class: 'guida' }, 'Bastano poche righe per definire nome e identità, aspetto generale, passato, motivazioni, obiettivi e rapporto con la Corporazione. Il background non assegna bonus e non impone Addestramento o Classe.'),
    h('label', { class: 'campo' }, h('span', {}, 'Nome'),
      h('input', { type: 'text', value: scelte.nome, autocomplete: 'off', maxlength: 80,
        oninput: (e) => ctx.aggiorna({ nome: e.target.value }, { ridisegna: false }) })),
    h('label', { class: 'campo' }, h('span', {}, 'Background'),
      h('textarea', { rows: 6, value: scelte.concetto,
        oninput: (e) => ctx.aggiorna({ concetto: e.target.value }, { ridisegna: false }) })),
    campoRitratto(ctx),
    h('h3', {}, 'Anagrafica'),
    h('p', { class: 'nota' }, 'Tutti facoltativi. Corporazione, Classe e livello non si scrivono: li calcola l’app e compaiono accanto a questi dati nella scheda. Nella stampa un campo vuoto diventa una riga da compilare a penna.'),
    h('div', { class: 'griglia-anagrafica' },
      CAMPI_ANAGRAFICA.map(({ campo, etichetta, scelte: opzioni }) => h('label', { class: `campo${campo === 'segniDistintivi' ? ' largo' : ''}` }, h('span', {}, etichetta),
        opzioni
          ? h('select', { onchange: (e) => ctx.aggiorna({ [campo]: e.target.value }, { ridisegna: false }) },
            h('option', { value: '', selected: !scelte[campo] }, '—'),
            opzioni.map((o) => h('option', { value: o, selected: scelte[campo] === o }, o)))
          : h('input', { type: 'text', value: scelte[campo], maxlength: 120, autocomplete: 'off',
            oninput: (e) => ctx.aggiorna({ [campo]: e.target.value }, { ridisegna: false }) }))),
      h('label', { class: 'campo' }, h('span', {}, 'Punti esperienza'),
        h('input', { type: 'number', inputmode: 'numeric', step: 'any', value: scelte.puntiEsperienza ?? '',
          oninput: (e) => ctx.aggiorna({ puntiEsperienza: e.target.value === '' || !Number.isFinite(Number(e.target.value)) ? null : Number(e.target.value) }, { ridisegna: false }) }),
        h('small', { class: 'nota' }, 'Numero libero, senza regole: il manuale non prevede PX. Si aggiorna anche dalla scheda.'))),
  ];
}

// ---------------------------------------------------------------------------
// 1 Corporazione

export function tabellaValori(ctx, valori) {
  const sigle = ctx.dati.caratteristiche.caratteristiche.map((c) => c.sigla);
  return h('dl', { class: 'valori' }, sigle.map((s) => h('div', {}, h('dt', {}, info('caratteristica', s)), h('dd', {}, String(valori[s])))));
}

function passoCorporazione(ctx) {
  return [
    h('p', { class: 'guida' }, 'La Corporazione assegna i sei valori iniziali delle Caratteristiche, +1 a quattro Abilità e i bonus fissi alle Salvezze.'),
    h('div', { class: 'griglia-carte' }, ctx.dati.corporazioni.corporazioni.map((c) => {
      const sel = ctx.scelte.corporazione === c.nome;
      return carta(sel,
        h('header', {}, h('h3', { class: 'titolo-con-stemma' }, stemma(c.nome, '96', { classe: 'stemma-carta', alt: '', lato: 56 }), c.nome), bottoneScelta(sel, () => ctx.aggiorna({ corporazione: c.nome }))),
        tabellaValori(ctx, c.caratteristiche),
        h('p', {}, h('strong', {}, 'Abilità +1: '), elencoInfo('abilita', c.abilita_bonus)),
        h('p', {}, h('strong', {}, 'Salvezze: '), bonusSalvezze(ctx, c.salvezze)),
        dettagli(ctx, `corp:${c.nome}`, 'Descrizione',
          h('p', {}, c.descrizione),
          h('dl', { class: 'voci' },
            [['Filosofia', c.filosofia], ['Sistema politico', c.sistema_politico], ['Economia', c.economia], ['Cultura', c.cultura]]
              .filter(([, v]) => v).map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v))))),
      );
    })),
  ];
}

// ---------------------------------------------------------------------------
// 2 Punti Caratteristica

function passoCaratteristiche(ctx) {
  const { dati, scelte, ante } = ctx;
  const corp = trova(dati.corporazioni.corporazioni, scelte.corporazione);
  const cr = dati.regole.creazione;
  const pc = scelte.puntiCaratteristica;
  const imposta = (s, v) => ctx.aggiorna({ puntiCaratteristica: { ...pc, [s]: v } });
  const campi = (s) => ['puntiCaratteristica', `puntiCaratteristica.${s}`];

  const righe = dati.caratteristiche.caratteristiche.map(({ sigla, nome }) => {
    const punti = pc[sigla] ?? 0;
    const a = ante.caratteristiche[sigla];
    const blocco = vietato(ctx, { puntiCaratteristica: { ...pc, [sigla]: punti + 1 } }, campi(sigla));
    const motivoPiu = blocco?.campo === 'puntiCaratteristica' ? 'Nessun Punto Caratteristica rimasto da spendere.' : blocco?.problema ?? null;
    const motivoMeno = punti === 0 ? `Non si scende sotto il valore iniziale di ${corp.nome} (§2.1).` : null;
    // Il motivo "punti esauriti" vale per tutte le righe: lo spiega il contatore, non la riga.
    const inRiga = blocco && blocco.campo !== 'puntiCaratteristica' ? motivoPiu : null;
    return h('tr', {},
      h('th', { scope: 'row' }, info('caratteristica', sigla, nome), h('span', { class: 'sigla' }, ` ${sigla}`),
        h('small', { class: 'formula' }, `Iniziale ${corp.caratteristiche[sigla]} · Mod Salv. ${segno(a.modSalvezza)}`),
        inRiga ? h('small', { class: 'motivo' }, inRiga) : null),
      h('td', { class: 'dettaglio' }, String(corp.caratteristiche[sigla])),
      h('td', {}, stepper(punti, {
        etichetta: nome, motivoMeno, motivoPiu,
        meno: () => imposta(sigla, punti - 1), piu: () => imposta(sigla, punti + 1),
      })),
      h('td', { class: 'forte' }, String(a.valore)),
      h('td', {}, segno(a.mod)),
      h('td', { class: 'dettaglio' }, segno(a.modSalvezza)));
  });

  const rimasti = ante.puntiCaratteristicaRimasti;
  return [
    h('p', { class: 'guida' }, `Distribuisci ${cr.punti_caratteristica} punti: ogni punto aumenta una Caratteristica di 1, fino a ${cr.massimo_caratteristica} alla creazione. I valori iniziali non si riducono; si può lasciare una Caratteristica a 4.`),
    contatore(rimasti, cr.punti_caratteristica, 'Punti Caratteristica'),
    rimasti === 0 ? h('p', { class: 'nota' }, 'Punti esauriti: per spostarne uno, toglilo prima da un’altra Caratteristica.') : null,
    h('div', { class: 'tabella-scorre' }, h('table', { class: 'tabella' },
      h('thead', {}, h('tr', {}, h('th', {}, 'Caratteristica'), h('th', { class: 'dettaglio' }, 'Iniziale'), h('th', {}, 'Punti'),
        h('th', {}, 'Valore'), h('th', { title: 'Modificatore ordinario (valore − 5)' }, 'Mod'),
        h('th', { class: 'dettaglio', title: 'Modificatore per le Salvezze (§1.2.3)' }, 'Mod Salv.'))),
      h('tbody', {}, righe))),
  ];
}

// ---------------------------------------------------------------------------
// 3 Addestramento

function passoAddestramento(ctx) {
  return [
    // §2.2 e §2.3 del Giocatore del 29/09: le basi delle Abilità vengono dalla prima Classe
    h('p', { class: 'guida' }, 'L’Addestramento concede un vantaggio e i bonus alle Salvezze, e decide fra quali Classi scegliere la prima. I valori base delle 24 Abilità vengono dalla prima Classe (passo successivo).'),
    ctx.scelte.classe ? h('p', { class: 'nota' }, `Cambiare Addestramento azzera la Classe scelta (${ctx.scelte.classe}).`) : null,
    h('div', { class: 'griglia-carte' }, ctx.dati.addestramenti.addestramenti.map((a) => {
      const sel = ctx.scelte.addestramento === a.nome;
      return carta(sel,
        h('header', {}, h('h3', {}, a.nome), bottoneScelta(sel, () => ctx.aggiorna({ addestramento: a.nome }))),
        h('p', { class: 'identita' }, a.identita),
        h('p', {}, h('strong', {}, `Vantaggio — ${a.vantaggio.nome}. `), a.vantaggio.testo),
        h('p', {}, h('strong', {}, 'Salvezze: '), bonusSalvezze(ctx, a.salvezze)),
      );
    })),
  ];
}

// ---------------------------------------------------------------------------
// 4 Classe

/**
 * Parametro di un Talento di Classe (Disciplina del Lottatore, §3.5.5): pulsanti con le opzioni.
 * La scelta è permanente: si fa quando il Talento si acquisisce e poi non si cambia.
 */
export function sceltaParametroTalento(talento, attuale, scegli) {
  const Q = talento?.parametro;
  if (!Q || typeof Q !== 'object') return null;
  return h('div', { class: 'scelta-parametro', role: 'group', 'aria-label': `${Q.nome} di ${talento.nome}` },
    h('p', {}, h('strong', {}, `${Q.nome} (${talento.nome}): `), attuale ? null : h('span', { class: 'nota errore' }, 'da scegliere, permanente')),
    h('div', { class: 'scelta-pulsanti' }, Q.opzioni.map((o) => h('button', {
      type: 'button', class: `btn scelta-btn${attuale === o.id ? ' scelta' : ''}`, 'aria-pressed': String(attuale === o.id), onclick: () => scegli(o.id),
    }, o.nome))));
}

function talento(ctx, chiave, titolo, testo) {
  return dettagli(ctx, chiave, titolo, testo.split('\n').map((p) => h('p', {}, p)));
}

// §2.3 e §8.3: le quattro categorie di competenza di una Classe, con base iniziale e limite al I Grado
// (numeri da regole.json → competenze).
export function competenzeClasse(ctx, classe, { primaClasse = true } = {}) {
  // lotto 192: base, limite e liste sono quelli del profilo del personaggio (4/7/9/4 solo se l'ha dichiarato)
  const profilo = profiloCompetenze(ctx.dati.regole, ctx.scelte);
  const C = profilo.categorie;
  const limite1 = (L) => L.fisso + L.per_grado_totale + L.per_grado_categoria;
  return h('dl', { class: 'voci competenze' }, Object.entries(C).map(([cat, c]) => h('div', {},
    primaClasse
      ? h('dt', { title: `base ${c.base}, limite del VA personale ${limite1(c.limite)} al I Grado (§8.3)` },
        `${c.nome} `, h('small', {}, `base ${c.base} · limite ${limite1(c.limite)}`))
      : h('dt', {}, c.nome),
    h('dd', {}, elencoInfo('abilita', listeCompetenza(classe, profilo)[cat] ?? [])))));
}

/** Il posto della Specializzazione del 1° livello, dal conto unico (postiTalenti). */
function postoIniziale(scelte, dati, opz = {}) {
  if (!scelte.classe) return null;
  try { return postiTalenti({ creazione: scelte, livelli: [] }, dati, opz).posti.find((x) => x.livello === 1 && x.categoria === 'specializzazione') ?? null; } catch { return null; }
}

function passoSpecializzazioneIniziale(ctx) {
  const { dati, scelte } = ctx;
  const scelta = scelte.specializzazioneIniziale;
  // le opzioni si calcolano sul posto vuoto: con una scelta fatta, si mostrano lo stesso tutte quelle dell'elenco
  const posto = postoIniziale({ ...scelte, specializzazioneIniziale: null }, dati);
  const corrente = postoIniziale(scelte, dati, { opzioni: false });
  const def = (id) => dati.specializzazioni.specializzazioni.find((s) => s.id === id);
  const ammesse = (posto?.opzioni ?? []).filter((o) => o.ammesso);
  return [
    h('p', { class: 'guida' }, `Una Specializzazione dall’elenco ${delNome(scelte.classe)}, la tua Classe iniziale (Talenti v1.0: le sei Specializzazioni accompagnano i Gradi di Classe, compreso il primo). Dà +2 VA nelle prove pertinenti, +1 VA e +1 danno con una categoria di armi, oppure +1 VA e −1 PM con una sottofamiglia di Potere.`),
    h('p', { class: 'nota' }, 'In attesa della risposta di Davide (A.185) si sceglie qui, subito dopo la Classe.'),
    scelta ? h('p', { class: corrente?.valida ? 'contatore ok' : 'contatore errore' }, `Scelta: Specializzazione in ${def(scelta.id)?.nome ?? scelta.id}${scelta.annotazione ? ` — ${scelta.annotazione}` : ''}${corrente?.valida ? '' : ` (${corrente?.problemi?.[0]?.problema ?? 'non ammessa'})`}`)
      : h('p', { class: 'contatore attenzione' }, 'Nessuna Specializzazione scelta'),
    scelta && def(scelta.id)?.annotazione ? h('label', { class: 'campo-inline' }, `Indica ${def(scelta.id).annotazione}: `,
      h('input', { type: 'text', value: scelta.annotazione ?? '', maxlength: 60, onchange: (e) => ctx.aggiorna({ specializzazioneIniziale: { id: scelta.id, ...(e.target.value.trim() ? { annotazione: e.target.value.trim() } : {}) } }) })) : null,
    h('ul', { class: 'elenco-talenti' }, ammesse.map((o) => {
      const sel = scelta?.id === o.id;
      return h('li', { class: `voce-talento${sel ? ' selezionata' : ''}` },
        h('div', {}, h('strong', {}, o.nome), h('small', { class: 'nota' }, ` ${rigaEffetto(o.id, dati)}`)),
        bottoneScelta(sel, () => ctx.aggiorna({ specializzazioneIniziale: { id: o.id } })));
    })),
  ];
}

function passoClasse(ctx) {
  const { dati, scelte } = ctx;
  // lotto 192: il profilo del personaggio che si sta creando (nuovo di norma; quello di prima se il file lo dice)
  const profiloScelta = profiloCompetenze(dati.regole, scelte);
  const classi = dati.classi.classi.filter((c) => c.addestramento === scelte.addestramento);
  const scelta = trova(classi, scelte.classe);
  const cos = ctx.ante.caratteristiche?.COS.valore;
  return [
    h('p', { class: 'guida' }, `Le Classi dell’Addestramento ${scelte.addestramento}. La prima Classe fissa i valori base delle 24 Abilità con le sue categorie di competenza (Specializzate, Professionali, Generiche, Non competenti) e, al I Grado, il limite del VA personale di ciascuna; concede +1 alle cinque Abilità di Classe, il Talento fisso del I Grado e i contributi a PV e PM. Al 1° livello i dadi di PV e PM sono massimizzati.`),
    h('div', { class: 'griglia-carte' }, classi.map((c) => {
      const sel = scelte.classe === c.nome;
      const pv1 = c.pv_per_grado.fisso + c.pv_per_grado.dado;
      return carta(sel,
        h('header', {}, h('h3', {}, c.nome), bottoneScelta(sel, () => ctx.aggiorna({ classe: c.nome, parametriTalenti: {}, ...(scelte.regimeTalenti === 2 ? { specializzazioneIniziale: null } : {}) }))),
        // Giocatore 0.54 §3.2: gli Indirizzi di Classe (indicativi), non le Specializzazioni del §8.8
        h('p', { class: 'identita' }, `Indirizzi: ${c.specializzazioni.join(' / ')}`),
        h('p', {}, h('strong', {}, 'Abilità di Classe: '), elencoInfo('abilita', c.abilita)),
        // §2.3: le categorie che distinguono le Classi si vedono senza aprire il riquadro (04/10/2026: Davide non
        // vedeva il profilo nuovo dell'Incursore, che stava solo nel riquadro chiuso)
        ['S', 'P'].map((cat) => h('p', { class: 'competenze-in-vista' },
          h('strong', {}, `${profiloScelta.categorie[cat]?.nome ?? cat}: `), elencoInfo('abilita', listeCompetenza(c, profiloScelta)[cat] ?? []))),
        dettagli(ctx, `comp:${c.nome}`, 'Competenze: basi e limiti delle 24 Abilità', competenzeClasse(ctx, c)),
        h('dl', { class: 'voci in-linea' },
          h('div', {}, h('dt', {}, 'PV/Grado'), h('dd', {}, dadi(c.pv_per_grado),
            h('small', {}, ` (1° livello: ${cos ? `${cos} COS + ${pv1} = ${cos + pv1}` : `+${pv1}`})`))),
          h('div', {}, h('dt', {}, 'PM/Grado'), h('dd', {}, dadi(c.pm_per_grado)))),
        c.incantesimi ? h('p', {}, h('strong', {}, 'Incantesimi al I Grado: '),
          Object.entries(c.incantesimi.primo_grado).filter(([, n]) => n).map(([m, n]) => `${n} ${m}`).join(' + ')) : null,
        h('h4', {}, 'Talenti fissi'),
        sel ? c.talenti_fissi.filter((t) => t.grado === 1).map((t) => sceltaParametroTalento(t, scelte.parametriTalenti?.[t.nome] ?? null, (id) => ctx.aggiorna({ parametriTalenti: { ...(scelte.parametriTalenti ?? {}), [t.nome]: id } }))) : null,
        c.talenti_fissi.map((t) => talento(ctx, `tal:${c.nome}:${t.nome}`, `${GRADI[t.grado]} Grado — ${t.nome}`, t.testo)),
        h('h4', {}, 'Talenti a scelta (Gradi II, IV, VI): due per Indirizzo e uno Comune'),
        c.talenti_a_scelta.map((t) => talento(ctx, `tal:${c.nome}:${t.nome}`,
          `${etichettaIndirizzo(t.specializzazione) ?? 'Indirizzo da definire'} — ${t.nome}`, t.testo)),
        c.note?.length ? dettagli(ctx, `note:${c.nome}`, 'Note della Classe', c.note.map((n) => h('p', {}, n))) : null,
      );
    })),
  ];
}

// ---------------------------------------------------------------------------
// Punti Abilità Liberi (§2.13)

function passoAbilita(ctx) {
  const { dati, scelte, scheda } = ctx;
  if (!scheda.abilita) return [h('p', { class: 'nota errore' }, 'Correggi prima le scelte precedenti.')];
  const cr = dati.regole.creazione;
  const pa = scelte.puntiAbilitaLiberi;
  const imposta = (n, v) => ctx.aggiorna({ puntiAbilitaLiberi: { ...pa, [n]: v } });
  const rimasti = cr.punti_abilita_liberi - somma(pa);

  const C = profiloCompetenze(dati.regole, scelte).categorie;
  const righe = (cat) => scheda.abilita.filter((a) => a.categoria === cat).map((a) => {
    // i punti salvati, anche quelli che non aumentano il VA (a.liberi conta solo quelli utili)
    const presi = pa[a.nome] ?? 0;
    const blocco = vietato(ctx, { puntiAbilitaLiberi: { ...pa, [a.nome]: presi + 1 } }, ['puntiAbilitaLiberi', `puntiAbilitaLiberi.${a.nome}`]);
    const motivoPiu = blocco?.campo === 'puntiAbilitaLiberi' ? 'Nessun Punto Abilità Libero rimasto da spendere.' : blocco?.problema ?? null;
    // §2.13 del 29/09: punti che non aumentano il VA personale (limite della categoria al I Grado)
    const inattivi = a.inattivi ? `${a.inattivi === 1 ? '1 punto non aumenta' : `${a.inattivi} punti non aumentano`} il VA: limite ${a.limite}. Toglili e assegnali altrove.` : null;
    const inRiga = inattivi ?? (blocco && blocco.campo !== 'puntiAbilitaLiberi' ? motivoPiu : null);
    const comp = a.competenza ? C[a.competenza] : null;
    return h('tr', { class: [a.daClasse ? 'di-classe' : null, a.inattivi ? 'errore' : null].filter(Boolean).join(' ') || null },
      h('th', { scope: 'row' }, info('abilita', a.nome), h('span', { class: 'sigla' }, ` ${a.caratteristica}`),
        comp ? h('span', { class: 'etichetta', title: `${comp.nome}: base ${comp.base} (§2.3)` }, a.competenza) : null,
        a.daClasse ? h('span', { class: 'etichetta' }, 'Classe') : null,
        // su telefono le colonne diventano una riga di testo
        h('small', { class: 'formula' }, `${segno(a.mod)} Mod + ${a.base} Base + ${a.corporazione} Corp + ${a.avanzamento} Avanz, limite ${a.limite}`),
        inRiga ? h('small', { class: 'motivo' }, inRiga) : null),
      h('td', { class: 'dettaglio' }, segno(a.mod)),
      h('td', { class: 'dettaglio' }, String(a.base)),
      h('td', { class: 'dettaglio' }, String(a.corporazione)),
      h('td', { class: 'dettaglio', title: `Classe ${a.daClasse} + liberi ${a.liberi}` }, String(a.avanzamento)),
      h('td', { class: 'forte' }, String(a.totale)),
      h('td', { class: 'dettaglio', title: a.limiteCategoria ? `${C[a.limiteCategoria]?.nome ?? a.limiteCategoria} al I Grado (§8.3)` : null }, String(a.limite ?? '—')),
      h('td', {}, stepper(presi, {
        etichetta: a.nome, motivoPiu,
        motivoMeno: presi === 0 ? 'Nessun punto libero da togliere.' : null,
        meno: () => imposta(a.nome, presi - 1), piu: () => imposta(a.nome, presi + 1),
      })));
  });

  return [
    h('p', { class: 'guida' }, `Distribuisci ${cr.punti_abilita_liberi} Punti Abilità Liberi. Ogni punto aggiunge +1 all’Avanzamento e deve aumentare il VA personale: il VA non supera il limite della categoria di competenza al I Grado (colonna «Lim», §2.13), e l’Abilità deve avere VA almeno ${cr.va_minimo_per_punti_liberi} prima dei punti liberi.`),
    contatore(rimasti, cr.punti_abilita_liberi, 'Punti Abilità Liberi'),
    rimasti === 0 ? h('p', { class: 'nota' }, 'Punti esauriti: per spostarne uno, toglilo prima da un’altra Abilità.') : null,
    h('div', { class: 'tabella-scorre' }, h('table', { class: 'tabella abilita' },
      h('thead', {}, h('tr', {}, h('th', {}, 'Abilità'),
        h('th', { class: 'dettaglio', title: 'Modificatore della Caratteristica' }, 'Mod'), h('th', { class: 'dettaglio', title: 'Base della categoria di competenza nella prima Classe (§2.3)' }, 'Base'),
        h('th', { class: 'dettaglio', title: 'Bonus di Corporazione' }, 'Corp'), h('th', { class: 'dettaglio', title: 'Avanzamento: Classe + punti liberi' }, 'Avanz'),
        h('th', {}, 'VA'), h('th', { class: 'dettaglio', title: 'Limite del VA personale al I Grado (§8.3)' }, 'Lim'), h('th', {}, 'Liberi'))),
      dati.abilita.categorie.map((cat) => h('tbody', {},
        h('tr', { class: 'categoria' }, h('th', { colspan: 8 }, cat)), righe(cat))))),
    h('p', { class: 'nota' }, `VA = Mod + Base + Corp + Avanz, al massimo il limite. Base e limite al I Grado per categoria: ${Object.entries(C).map(([k, c]) => `${k} ${c.nome} ${c.base} / ${c.limite.fisso + c.limite.per_grado_totale + c.limite.per_grado_categoria}`).join(', ')}. Avanzamento = +1 di Classe + punti liberi.`),
  ];
}

// ---------------------------------------------------------------------------
// 6 Incantesimi

function passoIncantesimi(ctx) {
  const { dati, scelte } = ctx;
  const st = statoIncantesimi(scelte, dati);
  if (!st) return [h('p', { class: 'nota errore' }, 'Correggi prima le scelte precedenti.')];
  const catalogo = dati.incantesimi.incantesimi;
  const cambia = (nome, aggiungi) => ctx.aggiorna({
    incantesimi: aggiungi ? [...scelte.incantesimi, nome] : scelte.incantesimi.filter((n) => n !== nome),
  });

  return [
    h('p', { class: 'guida' }, `L’Addestramento Taumaturgo concede ${dati.regole.taumaturgo.incantesimi_liberi.formula} incantesimi liberi; la Classe aggiunge le sue quote per macrofamiglia. Con 1 Grado taumaturgico il livello massimo è ${st.livelloMassimo}.`),
    dettagli(ctx, 'regole-incantesimi', 'Regole della scelta (confermate dal master)', h('ul', {}, regoleIncantesimi(dati).map((t) => h('li', {}, t)))),
    h('div', { class: 'contatori' },
      h('p', { class: `contatore ${st.completo ? 'ok' : st.eccesso ? 'errore' : 'attenzione'}` },
        h('strong', {}, `${st.scelti} / ${st.totale}`), ' incantesimi scelti'),
      Object.entries(st.perMacro).map(([m, x]) => h('p', { class: 'contatore piccolo' },
        h('strong', {}, m), `: ${x.scelti} scelti, quota di Classe ${x.quota}`)),
      h('p', { class: 'contatore piccolo' }, h('strong', {}, 'Liberi'), `: ${st.liberiUsati} usati su ${st.liberi}`)),
    // 27/10 (lotto 129, parte C): quote e livello massimo restano un avviso, mai un blocco — il Direttore si
    // fida dei giocatori. Niente più incantesimi nascosti dalla lista: il motivo si legge e si sceglie lo stesso.
    dati.incantesimi.macrofamiglie.map((m) => h('section', { class: 'famiglia' },
      h('h3', {}, `${m.nome}`),
      m.specializzazioni.map((sp) => {
        const lista = catalogo.filter((i) => i.macrofamiglia === m.nome && i.specializzazione === sp);
        return h('fieldset', { class: 'specializzazione' },
          h('legend', {}, sp),
          lista.map((i) => {
            const preso = scelte.incantesimi.includes(i.nome);
            const motivo = motivoBloccoIncantesimo(i, st, scelte);
            return h('label', { class: `incantesimo ${classeMacrofamiglia(m.nome)}${motivo ? ' avviso' : ''}` },
              h('input', { type: 'checkbox', checked: preso, onchange: (e) => cambia(i.nome, e.target.checked) }),
              h('span', {}, h('strong', {}, info('incantesimo', i.nome)), ' ', pallini(i.livello_base), ' ', etichettaMacro(m.nome), h('small', {}, ` liv. base ${i.livello_base} · scheda ${i.scheda}, p. ${i.pagina}`),
                motivo ? h('small', { class: 'motivo' }, motivo) : null));
          }));
      }))),
    h('p', { class: 'nota' }, 'Il testo delle schede non è ancora nei dati: consulta il Manuale della Magia alla scheda indicata.'),
  ];
}

// ---------------------------------------------------------------------------
// 7 Punti Eroe

function passoPuntiEroe(ctx) {
  const pe = ctx.dati.regole.punti_eroe;
  return [
    h('p', { class: 'guida' }, `I Punti Eroe iniziali si determinano con ${pe.formula}. Il massimo posseduto resta sempre ${pe.riserva_massima}. Spesa, recupero e Distintivi seguono il §1.8.`),
    componenteTiro({ id: 'tiro-pe', spec: specTiroPuntiEroe(ctx.dati), tiro: ctx.scelte.puntiEroe, memoria: ctx.ui,
      imposta: (tiro) => ctx.aggiorna({ puntiEroe: tiro }) }),
  ];
}

// ---------------------------------------------------------------------------
// 8 Equipaggiamento

function passoEquipaggiamento(ctx) {
  return [
    h('h2', { class: 'titolo-sezione-passo' }, 'Equipaggiamento iniziale'),
    ...renderDotazione(ctx),
    h('h2', { class: 'titolo-sezione-passo' }, 'Altro equipaggiamento'),
    h('p', { class: 'nota' }, 'L’inventario completo, dotazione iniziale compresa (segnata «dotazione»). Il catalogo contiene gli oggetti del Manuale degli Armamenti (armi, armature, scudi, accessori, munizioni, corredi, equipaggiamento sanitario, artefatti); ciò che manca si aggiunge come oggetto personalizzato. Nella scheda cambiano i valori solo gli oggetti impugnati, imbracciati, indossati o in uso.'),
    renderEquipaggiamento({
      dati: ctx.dati, voci: ctx.scelte.equipaggiamento, ui: ctx.ui,
      aggiorna: (voci) => ctx.aggiorna({ equipaggiamento: voci }),
      ridisegna: ctx.ridisegna,
    }),
  ];
}
