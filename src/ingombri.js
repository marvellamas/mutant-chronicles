// Ingombri (lotto 281): i campi «ing», «taglia» e «aggancio» delle voci del catalogo, scritti da
// tools/importa-ingombri.mjs. L'app non li usa ancora e non li mostra.
// Gli scudi avevano già un campo «taglia», che è un'altra cosa (la categoria del §7.4: Piccolo, Medio,
// Enorme) e si legge nella scheda: quella resta com'era.

/** La categoria di taglia di uno scudo (§7.4), l'unica «taglia» che oggi si mostra; null per il resto. */
export const tagliaScudo = (o) => (o?.tipo === 'scudo' ? o.taglia ?? null : null);
