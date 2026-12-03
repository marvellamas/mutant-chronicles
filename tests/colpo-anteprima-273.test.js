// Lotto 273, parte 5: in «Colpito» l'anteprima si aggiorna mentre si scrive (evento «input», senza uscire dal campo) e
// dice quello che la conferma salva.
import '../tools/guardia-subito.mjs'; // la guardia sulle cartelle vere, comunque si lanci il test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { installaDomFinto } from './dom-finto.js';
import { datiReali } from './helpers.js';

installaDomFinto();
const { dati } = await datiReali();
const { apriColpo } = await import('../src/ui/colpo.js');

const evento = (n, tipo, valore) => {
  n.value = valore;
  const e = { target: n, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {} };
  for (const f of n.ascolti?.[tipo] ?? []) f(e);
};

function apriFinestra() {
  const salvati = [];
  const bersaglio = { nome: 'Bersaglio di prova', pv: { attuali: 30, massimo: 30 }, ferite: null, ar: { totale: 1, magica: 0 } };
  apriColpo({ dati }, bersaglio, { applica: async (r, c) => { salvati.push({ r, c }); return true; } });
  const finestra = document.body.tutti().filter((n) => n.tagName === 'DIALOG').at(-1);
  const campo = (re) => finestra.tutti().find((n) => re.test(n.getAttribute?.('aria-label') ?? '') || re.test(n.getAttribute?.('placeholder') ?? ''));
  // il totale del colpo: il grassetto «PV prima → dopo» in fondo all’anteprima
  const anteprima = () => finestra.querySelector('.anteprima-colpo').tutti().find((n) => n.tagName === 'STRONG' && n.textContent.startsWith('PV ')).textContent;
  const conferma = async () => {
    const b = finestra.tutti().find((n) => n.tagName === 'BUTTON' && /^Applica/.test(n.textContent));
    for (const f of b.ascolti.click ?? []) f({ target: b, preventDefault() {}, stopPropagation() {} });
    await new Promise((ok) => setTimeout(ok, 20));
    return salvati.at(-1);
  };
  return { finestra, campo, anteprima, conferma };
}
const pvDi = (testo) => /PV 30 → (\d+)/.exec(testo)?.[1];

test('il danno scritto, senza uscire dal campo, si vede nell’anteprima ed è quello che la conferma salva', async () => {
  const { campo, anteprima, conferma, finestra } = apriFinestra();
  const danno = campo(/Danno dell’applicazione 1/);
  assert.equal(pvDi(anteprima()), '30');
  evento(danno, 'input', '3');
  assert.equal(pvDi(anteprima()), '28', '3 di danno meno 1 di AR');
  evento(danno, 'input', '5');
  assert.equal(pvDi(anteprima()), '26');
  assert.equal(campo(/Danno dell’applicazione 1/), danno, 'il campo in cui si scrive non si rifà');
  assert.ok(finestra.tutti().includes(danno));
  const { r, c } = await conferma();
  assert.deepEqual(c.danni, [5]);
  assert.equal(r.pv.dopo, 26, 'la conferma salva il numero che l’anteprima mostrava');
});

test('anche le proprietà del colpo aggiornano l’anteprima mentre si scrivono', async () => {
  const { campo, anteprima, conferma } = apriFinestra();
  evento(campo(/Danno dell’applicazione 1/), 'input', '4');
  const prima = anteprima();
  evento(campo(/Perforante 2/), 'input', 'Perforante 2');
  assert.notEqual(anteprima(), prima, 'Perforante toglie l’AR');
  assert.equal(pvDi(anteprima()), '26');
  const { r } = await conferma();
  assert.equal(r.pv.dopo, 26);
});
