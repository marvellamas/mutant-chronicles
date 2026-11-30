// Lotto 262 (30/11/2026) — A.314 e A.306 dalla mail di Davide del 29/11 (docs/mail-davide-2026-11-29.md). Idempotente.
//  A.314: la riserva di conversione della CyberArma è 10 CM (voce portatrice `armi:cyberarma-batteria-verde`, blocco di
//         artefatti.json) e la conversione a NeC 5 cariche (`cyberarma-nec`, alimentazione.usi): i dati avevano i due numeri
//         scambiati (5 CM, 10 cariche). NON si toccano: l'oggetto NEC Rosso 10 del catalogo (A.237), la riserva di 5 CM della
//         Batteria Verde del §7.25.4 di Dimitri, i prezzi delle modifiche (il manuale elenca riserva da 5 e da 10 CM) e il
//         `precedente` (10 PM del lotto 171, storia).
//  A.306: Warden TC — moduli 0,5 kg, Qualità Non comune, PS 12, 4 PI, Reperibilità MR; cofanetto Reperibilità MR.
// Uso: node tools/lotti/lotto_262_a314_a306.mjs [--scrivi]
import { readFileSync, writeFileSync } from 'node:fs';
const A = 'data/equipaggiamento/armi.json', R = 'data/equipaggiamento/artefatti.json';
const armi = JSON.parse(readFileSync(A, 'utf8')), art = JSON.parse(readFileSync(R, 'utf8'));
const prima = [], note = (s) => prima.push(s);

const riga = art.artefatti_catalogo.find((x) => x.rif === 'armi:cyberarma-batteria-verde');
if (riga.contenitore.capacita_cm !== 10) { note(`riserva CM: ${riga.contenitore.capacita_cm} → 10`); riga.contenitore.capacita_cm = 10; }
const nec = armi.oggetti.find((o) => o.id === 'cyberarma-nec');
if (nec.alimentazione.usi !== 5) {
  note(`NeC: ${nec.alimentazione.usi} → 5 cariche`);
  nec.alimentazione.usi = 5;
  nec.alimentazione.descrizione = 'NeC Rosso da 5 cariche (A.314, 29/11/2026): una carica intera per attivazione (1 AzP, 10 Round consecutivi), non per attacco; autonomia totale 50 Round. La carica residua resta al NeC. Sostituzione e ricarica secondo le regole dei NEC e la A.215. Non converte cariche tecnologiche in PM o in energia mistica. Il catalogo NEC ha oggi il Rosso da 1, 3 e 10 cariche e nessun Rosso da 5: il riferimento resta al NEC Rosso 10 (A.237) e la scelta fra i due è di Davide.';
  nec.alimentazione.paragrafo = 'A.314 (Davide, 29/11/2026); A.237 (02/11/2026); Armamenti 0.74 §7.25';
}
const nb = armi.oggetti.find((o) => o.id === 'cyberarma-batteria-verde');
const FRASE = ' A.314 (Davide, 29/11/2026): la riserva di conversione dell’esemplare è di 10 CM del colore del focalizzatore (dieci attivazioni, 100 Round); la capacità ordinaria di 5 CM qui sopra è la citazione del manuale e il prezzo indicativo resta quello scritto per 5 e 10 CM.';
if (!nb._nota_batteria.includes('A.314')) { nb._nota_batteria += FRASE; note('nota batteria: aggiunta la frase A.314'); }

if (!nec._nota_nec.includes('A.314')) { nec._nota_nec += ' A.314 (Davide, 29/11/2026): la conversione a NeC è un NeC Rosso da 5 cariche, una carica intera per 10 Round consecutivi (50 Round in tutto); la frase sul NeC Rosso 10 qui sopra è la citazione del manuale e l’oggetto NEC Rosso 10 del catalogo (A.237) non cambia.'; note('nota NeC: aggiunta la frase A.314'); }

const o = (id) => art.oggetti.find((x) => x.id === id);
for (const id of ['modulo-individuare-6-warden-tc', 'modulo-esorcizzare-corruzione-12-warden-tc']) {
  const v = o(id);
  if (v.peso === 0.5 && v.reperibilita === 'MR') continue;
  note(`${id}: peso ${v.peso} → 0.5; qualità ${v.qualita} → Non comune; PS ${v.ps_int} → 12; PI ${v.pi} → 4; reperibilità ${v.reperibilita} → MR`);
  Object.assign(v, { peso: 0.5, qualita: 'Non comune', ps_int: 12, pi: 4, reperibilita: 'MR' });
  delete v.da_definire;
  v._nota_a306 = 'A.306 (Davide, 29/11/2026): 0,5 kg, Qualità Non comune, PS Integrità 12, 4 PI, Reperibilità Molto Rara; valori che il Magia 1.20 §28.6 lasciava da definire.';
}
const cof = o('cofanetto-del-silenzio-corazzato-warden-tc');
if (cof.reperibilita !== 'MR') { note(`cofanetto: reperibilità ${cof.reperibilita ?? '—'} → MR`); cof.reperibilita = 'MR'; delete cof.da_definire; cof._nota_a306 = 'A.306 (Davide, 29/11/2026): Reperibilità Molto Rara.'; }

console.log(prima.length ? prima.join('\n') : 'già applicato: niente da fare');
if (prima.length && process.argv.includes('--scrivi')) {
  writeFileSync(A, JSON.stringify(armi, null, 1) + '\n'); writeFileSync(R, JSON.stringify(art, null, 2) + '\n'); console.log('scritto');
}
