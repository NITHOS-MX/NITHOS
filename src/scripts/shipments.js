/**
 * Pedidos ficticios de la demo. Usamos minutos desde medianoche para poder
 * sumar tráfico o restar un desvío sin depender de fechas ni zonas horarias.
 * El índice de cada pedido coincide con el de su recorrido en routes.js.
 */
export const orders = [
  ['104', 'Monterrey', 'Apodaca', 660],
  ['105', 'Escobedo', 'García', 600],
  ['106', 'Apodaca', 'Pesquería', 600],
  ['107', 'Monterrey', 'Santa Catarina', 615],
  ['108', 'García', 'Monterrey', 610],
  ['109', 'Apodaca', 'San Nicolás', 690],
];

// Los horarios llegan en otro orden. Unir por posición asignaría entregas equivocadas.
export const schedules = [
  ['107', 625, false],
  ['108', 605, true],
  ['109', 690, false],
  ['105', 630, false],
  ['104', 653, false],
  ['106', 582, true],
];

export function joinSchedules(orderRows, scheduleRows) {
  const byId = new Map(scheduleRows.map(row => [row[0], row]));
  const orderIds = new Set(orderRows.map(([id]) => id));
  if (byId.size !== scheduleRows.length || orderIds.size !== orderRows.length) {
    throw new Error('Folio duplicado en las fuentes de la demo');
  }
  return orderRows.map(([id, from, to, due]) => {
    const schedule = byId.get(id);
    if (!schedule) throw new Error('Falta el horario de MTY-' + id);
    const [, eta, done] = schedule;
    return [id, from, to, due, eta, done];
  });
}

export const initialOrders = joinSchedules(orders, schedules);

/** Cada reinicio crea pedidos mutables a partir de los datos originales. */
export function createShipment([id, from, to, due, eta, done]) {
  return {
    id, from, to, due, eta,
    base: eta,
    late: Math.max(0, eta - due),
    done,
    traffic: false,
    alternate: false,
  };
}

const earliestArrival = 10 * 60 + 15;

/** Recalcular desde la estimación base hace reversibles las dos opciones. */
export function toggleRoute(shipment, change) {
  if (!['traffic', 'alternate'].includes(change)) throw new RangeError('Cambio de ruta desconocido');
  if (shipment.done) return shipment;
  shipment[change] = !shipment[change];
  const trafficDelay = shipment.traffic ? 15 : 0;
  const detourSaving = shipment.alternate ? 10 : 0;
  shipment.eta = Math.max(earliestArrival, shipment.base + trafficDelay - detourSaving);
  shipment.late = Math.max(0, shipment.eta - shipment.due);
  return shipment;
}

// “Supera” es estricto. Con límite de 15, el primer aviso es en el minuto 16.
export function exceedsLimit(shipment, threshold) {
  return !shipment.done && shipment.late > threshold;
}

/** Mapa, tabla y contador deben coincidir incluso en modo manual. */
export function hasActiveAlert(shipment, threshold, manualMode, reviewed) {
  return exceedsLimit(shipment, threshold) && (!manualMode || reviewed.has(shipment.id));
}

export function delayLabel(shipment) {
  if (shipment.done) return 'Entregado';
  return shipment.late ? '+' + shipment.late + ' min' : 'En tiempo';
}

// Los consumidores nuevos importan la lógica de ventas directamente desde sales.js.
export { summarizeSales } from './sales.js';
