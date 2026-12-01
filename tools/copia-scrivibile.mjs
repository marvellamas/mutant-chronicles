// Lotto 265 — la copia di prova nasce scrivibile.
//
// Le istantanee in istantanee/ sono in sola lettura (è giusto: sono lo stato vero dei sette). `copyFileSync` porta con sé quel segno, e una copia di
// prova nata così rifiuta ogni scrittura su un personaggio: il lotto 264 l'ha scoperto quando «Colpito» su Dimitri non si applicava (rename: EPERM) e
// ha dovuto togliere la sola lettura a mano. Uno strumento nostro non può chiedere a Davide di toccare i file: qui si copia **e** si rende scrivibile, e
// `fileNonScrivibili` è il controllo che lo prova (lo usano lo strumento a fine copia e il test).
import { copyFileSync, chmodSync, statSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

/** Copia un file e lo lascia scrivibile (il segno di sola lettura della sorgente non si porta dietro). */
export function copiaScrivibile(sorgente, destinazione) {
  copyFileSync(sorgente, destinazione);
  chmodSync(destinazione, 0o666);
}

/** Tutti i file sotto una cartella, ricorsivi. */
function tutti(dir) {
  const out = [];
  for (const f of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, f.name);
    if (f.isDirectory()) out.push(...tutti(p));
    else out.push(p);
  }
  return out;
}

/** I file della cartella che non si possono scrivere (sola lettura): vuota se la copia è come deve essere. */
export function fileNonScrivibili(cartella) {
  if (!existsSync(cartella)) return [];
  return tutti(cartella).filter((p) => (statSync(p).mode & 0o200) === 0);
}

/** Rende scrivibili i file di una copia già fatta. Torna quanti ne ha riparati. */
export function riparaCopia(cartella) {
  const rotti = fileNonScrivibili(cartella);
  for (const p of rotti) chmodSync(p, 0o666);
  return rotti.length;
}
