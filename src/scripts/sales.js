/** Corte ficticio en pesos enteros. Cada turno contiene pares [folio, importe]. */
export const shifts = [
  [['A01', 180], ['A02', 350], ['A03', 220], ['A02', 350]],
  [['B01', 420], ['B02', 160], ['B01', 420], ['B03', 310]],
];

/**
 * El primer ticket de cada folio es el válido. Conservamos las filas repetidas
 * para que la interfaz pueda marcarlas y revertir el corte sin perder datos.
 * @param {Array<[string, number]>} tickets
 * @param {boolean} clean Si es falso, el total incluye todos los registros.
 */
export function calculateSales(tickets, clean) {
  const seen = new Set();
  let total = 0;
  let excludedAmount = 0;
  const rows = tickets.map(([id, amount]) => {
    const excluded = clean && seen.has(id);
    seen.add(id);
    if (excluded) excludedAmount += amount;
    else total += amount;
    return { id, amount, excluded };
  });
  return { rows, total, excludedAmount, uniqueCount: seen.size };
}

/** Conserva el contrato de la utilidad original, que solo recibía folios. */
export function summarizeSales(ids) {
  const { rows, uniqueCount } = calculateSales(ids.map(id => [id, 0]), true);
  return {
    total: rows.length,
    unicas: uniqueCount,
    repetidos: rows.filter(row => row.excluded).map(row => row.id),
  };
}
