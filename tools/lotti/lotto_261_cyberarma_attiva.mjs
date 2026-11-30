// Lotto 261 (30/11/2026) — le cinque CyberArma per colore si attivano e compaiono in Artefatti, come l'originale.
//
// Perché: il lotto 235 ha creato le cinque voci per colore (`cyberarma-bianca|rossa|blu|verde|viola`) copiando il profilo
// d'arma ma **non** le due cose che rendono la CyberArma una CyberArma al tavolo: il blocco `uso_per_classe` (costo e
// durata per Classe: è da lì che nasce «Attiva») e la riga di `artefatti_catalogo` (potenza, SnT per impiego: è da lì che
// l'arma compare in Artefatti). Dimitri, dal 26/11, ha `armi:cyberarma-verde`: nessun «Attiva», nessuna scheda in Artefatti.
// Una causa sola, nei dati. Le voci non elencate (`cyberarma`, `-batteria-verde`, `-nec`) li avevano già.
//
// Nessun numero nuovo: uso e riga sono **copie** dell'originale (Armamenti §7.25, A.265: Custode 1 PM · 15 Round,
// Tecnomante 2 PM · 10 Round, A.314 «L'esemplare attuale di Dimitri usa 2 PM personali per 10 round»). Un test tiene le
// copie uguali all'originale. Le conversioni (A.309, A.314) NON si toccano qui.
//
//   node tools/lotti/lotto_261_cyberarma_attiva.mjs            dice che cosa farebbe
//   node tools/lotti/lotto_261_cyberarma_attiva.mjs --scrivi   scrive armi.json e artefatti.json (idempotente)
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ARMI = fileURLToPath(new URL('../../data/equipaggiamento/armi.json', import.meta.url));
const ARTE = fileURLToPath(new URL('../../data/equipaggiamento/artefatti.json', import.meta.url));
export const COLORI = ['bianca', 'rossa', 'blu', 'verde', 'viola'].map((c) => `cyberarma-${c}`);
const NOTA = 'Lotto 261: stessa SnT per impiego dell’originale (A.265). Le cinque voci per colore (lotto 235) sono la CyberArma «com’è» con un cristallo: la riga è quella di `armi:cyberarma`, senza la sua domanda aperta.';

export function applicaArmi(j) {
  const orig = (j.oggetti ?? []).find((x) => x.id === 'cyberarma');
  if (!orig?.uso_per_classe) throw new Error('la voce cyberarma con uso_per_classe non c’è');
  let n = 0;
  for (const v of j.oggetti) {
    if (!COLORI.includes(v.id)) continue;
    const nuovo = JSON.parse(JSON.stringify(orig.uso_per_classe));
    if (JSON.stringify(v.uso_per_classe) !== JSON.stringify(nuovo)) { v.uso_per_classe = nuovo; n++; }
  }
  return n;
}

export function applicaArtefatti(a) {
  const orig = a.artefatti_catalogo.find((x) => x.rif === 'armi:cyberarma');
  if (!orig) throw new Error('la riga armi:cyberarma di artefatti_catalogo non c’è');
  let n = 0;
  for (const id of COLORI) {
    const rif = `armi:${id}`;
    const { 'TODO(Davide)': _t, _nota: _n, ...resto } = JSON.parse(JSON.stringify(orig));
    const riga = { ...resto, rif, _nota: NOTA };
    const i = a.artefatti_catalogo.findIndex((x) => x.rif === rif);
    if (i < 0) { a.artefatti_catalogo.push(riga); n++; }
    else if (JSON.stringify(a.artefatti_catalogo[i]) !== JSON.stringify(riga)) { a.artefatti_catalogo[i] = riga; n++; }
  }
  return n;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const armi = JSON.parse(readFileSync(ARMI, 'utf8'));
  const arte = JSON.parse(readFileSync(ARTE, 'utf8'));
  const a = applicaArmi(armi);
  const b = applicaArtefatti(arte);
  console.log(`uso_per_classe: ${a} voci da scrivere · artefatti_catalogo: ${b} righe da scrivere`);
  if (process.argv.includes('--scrivi')) {
    if (a) writeFileSync(ARMI, JSON.stringify(armi, null, 1) + '\n');
    if (b) writeFileSync(ARTE, JSON.stringify(arte, null, 2) + '\n');
    console.log('scritto');
  }
}
