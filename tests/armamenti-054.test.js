// Armamenti 0.54: KEP 808 e Colt Hammershot (tools/lotti/lotto_armamenti_054.mjs).
import '../tools/guardia-subito.mjs'; // la guardia sulle cartelle vere, comunque si lanci il test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { catalogo } from '../src/equipaggiamento.js';
import { modoRicarica } from '../src/ricarica.js';
import { datiReali } from './helpers.js';

const { dati } = await datiReali();
const cat = catalogo(dati);
const r = (rif) => cat.perRif.get(rif);

test('KEP 808: pistola al plasma, Armi al Plasma, AC 1d3, +1 VA già nella scheda, cella specifica da 10', () => {
  const k = r('armi_distanza_corporative:kep-808');
  assert.equal(k.specializzazione, 'specializzazione-armi-al-plasma');
  assert.deepEqual([k.abilita, k.danno.una_mano, k.ac, k.modificatore_va, k.gittata_q, k.for_richiesta, k.costo], ['Armi leggere', '1d6+1', '1d3', 1, 20, 5, 12500]); // FOR 5 dalla 0.59 (06/10/2026)
  assert.ok(k.proprieta.some((p) => p.nome === 'Plasma'));
  assert.equal(modoRicarica(k, dati, cat).modo, 'cella');
  // Armamenti 0.68 §7.20.5: un NEC Rosso da 10 (150 g), 400 cr carico, ricarica 100 cr (10 cr per carica)
  assert.deepEqual(r('munizioni:cella-kep-808').cella, { capacita: 10, unita: 'colpi', ricarica_costo: 100 });
});

test('Colt Hammershot: revolver pesante, Pistole, tamburo fisso da 4 caricato direttamente (A.135: 2 cartucce per AzP)', () => {
  const c = r('armi_distanza_corporative:colt-hammershot');
  assert.equal(c.specializzazione, 'specializzazione-pistole');
  // **Lotto 206: il tamburo passa da 6 a 4 colpi.** Questo test congelava il 6 della 0.59; gli Armamenti 0.86 lo
  // dicono tre volte — la colonna CC della tabella (§7.8), «revolver pesante con tamburo fisso da quattro colpi» e
  // «un carichino Ricarica per Tamburo trasferisce fino a 4 colpi». È l'unico dei cinque cambiamenti del lotto che
  // tocca uno dei sette: la Colt è di Michele, che nell'istantanea del 14/11 ha 3 colpi in canna, sotto il nuovo
  // massimo, quindi nessun valore salvato diventa invalido.
  assert.deepEqual([c.famiglia, c.danno.una_mano, c.modificatore_va, c.munizioni.capacita, c.for_richiesta, c.inc, c.qualita, c.costo], ['Revolver', '1d6+3', 0, 4, 5, 5, 'Rara', 3500]); // FOR 5 dalla 0.59; VA 0 dalla 0.95 (lotto 280, E&L del 05/12/2026)
  assert.deepEqual([modoRicarica(c, dati, cat).modo, modoRicarica(c, dati, cat).famiglia, modoRicarica(c, dati, cat).carichino], ['inserimento', 'pistola', 'tamburo']); // §7.20.9; A.135
});
