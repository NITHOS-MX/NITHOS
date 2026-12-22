/**
 * Controlador de la demo de alertas. shipments.js resuelve las reglas y
 * alert-map.js dibuja el mapa. Filtros, tabla y botones leen el mismo estado.
 */
import { find, findAll, setVisible, setPressed } from './dom.js';
import { initialOrders, createShipment, hasActiveAlert, delayLabel, toggleRoute } from './shipments.js';
import { createAlertMap } from './alert-map.js';

function initialState() {
  return {
    shipments: initialOrders.map(createShipment),
    threshold: 15,
    selectedOrder: 3, // MTY-107 permite probar tanto tráfico como cambio de ruta.
    reviewed: new Set(),
    manualMode: false,
    hoveredOrder: -1,
  };
}

function formatTime(minutes) {
  return Math.floor(minutes / 60) + ':' + String(minutes % 60).padStart(2, '0');
}

function orderLabel(order) {
  return 'MTY-' + order.id + ' · ' + order.to;
}

function needsReview(order, state) {
  return state.manualMode && !order.done && !state.reviewed.has(order.id);
}

function statusLabel(order, state, alert) {
  if (alert) return 'Aviso · +' + order.late + ' min';
  if (needsReview(order, state)) return 'Por revisar';
  return delayLabel(order);
}

/** Redacta el resultado para la región viva del diálogo y sus lectores de pantalla. */
function describeOrder(order, state, alert, otherAlerts) {
  const { to, late } = order;
  const limit = state.threshold + ' min.';
  let message;
  if (order.done) {
    message = 'El pedido de ' + to + ' ya se entregó.';
  } else if (needsReview(order, state)) {
    message = 'Modo manual. Revisa el pedido de ' + to + ' para comprobar si necesita un aviso.';
  } else if (alert) {
    message = 'Aviso en ' + to + '. El retraso de ' + late + ' min supera el límite de ' + limit;
  } else if (late) {
    message = to + ' lleva ' + late + ' min de retraso. No supera el límite de ' + limit;
  } else {
    message = to + ' va a tiempo. No se necesita un aviso.';
  }
  if (state.manualMode && !order.done && state.reviewed.has(order.id)) message += ' Pedido revisado.';
  if (otherAlerts.length === 1) {
    message += (alert ? ' También hay un aviso en ' : ' El aviso es de ') + otherAlerts[0] + '.';
  } else if (otherAlerts.length > 1) {
    message += ' Otros avisos en ' + otherAlerts.join(', ') + '.';
  }
  return message;
}

export function createAlerts(context) {
  const state = initialState();
  const mapCanvas = find('#geo');
  const demoDialog = find('#demo');
  const statusFilter = find('#filter');
  const zoneFilter = find('#zone');
  const thresholdInput = find('#threshold');
  const shipmentSelect = find('#shipment');
  const orderList = find('.listDemo');
  const stops = find('#stops');
  const manual = find('#manual');
  const automatic = find('#automatic');
  const review = find('#review');
  const outcome = find('#simOutcome');
  const presets = findAll('[data-limit]');
  const routeButtons = [find('#traffic'), find('#alternate')];

  function hasAlert(order) {
    return hasActiveAlert(order, state.threshold, state.manualMode, state.reviewed);
  }

  function selectOrder(index) {
    state.selectedOrder = index;
    renderOrder();
  }

  function createControls(order, index) {
    shipmentSelect.add(new Option(orderLabel(order), String(index)));
    zoneFilter.add(new Option(order.to, order.to));
    const point = document.createElement('button');
    point.className = 'point';
    point.onpointerenter = point.onfocus = () => {
      state.hoveredOrder = index;
      if (context.paused) context.invalidate();
    };
    point.onpointerleave = point.onblur = () => {
      state.hoveredOrder = -1;
      if (context.paused) context.invalidate();
    };
    point.onclick = () => selectOrder(index);
    stops.append(point);

    // Los folios y destinos son fijos. Reutilizar los nodos mantiene el foco
    // y evita procesar HTML cada vez que el usuario mueve el control de minutos.
    const row = document.createElement('button');
    const code = document.createElement('span');
    const destination = document.createElement('span');
    const status = document.createElement('b');
    code.textContent = 'MTY-' + order.id;
    destination.textContent = order.to;
    row.append(code, destination, status);
    row.onclick = () => {
      selectOrder(index);
      shipmentSelect.focus({ preventScroll: true });
      find('.labInfo').scrollIntoView({
        block: 'nearest',
        behavior: context.paused ? 'instant' : 'smooth',
      });
    };
    orderList.append(row);
    return { point, row, status };
  }

  const controls = state.shipments.map(createControls);
  const map = createAlertMap(context, mapCanvas, find('#assembly'), controls, state);

  function matchesFilters(order) {
    if (zoneFilter.value && order.to !== zoneFilter.value) return false;
    switch (statusFilter.value) {
      case 'alert': return hasAlert(order);
      case 'moving': return !order.done;
      case 'done': return order.done;
      default: return true;
    }
  }

  function renderFilters() {
    let count = 0;
    state.shipments.forEach((order, index) => {
      const { row, point, status } = controls[index];
      const visible = matchesFilters(order);
      const selected = state.selectedOrder === index;
      setVisible(row, visible);
      setPressed(row, selected);
      setPressed(point, selected);
      if (visible) count++;

      const alert = hasAlert(order);
      const label = statusLabel(order, state, alert);
      point.setAttribute('aria-label', orderLabel(order) + ' · ' + label);
      status.classList.toggle('late', alert);
      status.textContent = label;
    });

    // Filtrar la tabla no cambia el pedido seleccionado en el mapa.
    const summary = find('#filteredInfo');
    if (!count) {
      summary.textContent = 'Sin coincidencias. Puedes quitar los filtros.';
      return;
    }
    const selectedVisible = matchesFilters(state.shipments[state.selectedOrder]);
    summary.textContent = count + ' de ' + state.shipments.length + ' pedidos' +
      (selectedVisible ? '' : '. Tu selección está fuera del filtro.');
  }

  function renderOrder() {
    const { selectedOrder, shipments, threshold, manualMode } = state;
    const order = shipments[selectedOrder];
    const alert = hasAlert(order);
    shipmentSelect.value = String(selectedOrder);
    find('#minutes').value = threshold + ' min';
    thresholdInput.value = threshold;
    thresholdInput.setAttribute('aria-valuetext', threshold + ' minutos');
    for (const preset of presets) setPressed(preset, Number(preset.dataset.limit) === threshold);
    setPressed(automatic, !manualMode);
    setPressed(manual, manualMode);

    const alerts = shipments.filter(hasAlert);
    const otherAlerts = alerts.filter(item => item !== order).map(item => item.to);
    find('#noticeCount').textContent = alerts.length + (alerts.length === 1 ? ' aviso' : ' avisos');
    find('#due').textContent = formatTime(order.due);
    find('#eta').textContent = formatTime(order.eta);
    find('#late').textContent = order.late + ' min';
    outcome.textContent = describeOrder(order, state, alert, otherAlerts);
    outcome.classList.toggle('alert', alert);

    for (const button of routeButtons) {
      button.disabled = order.done;
      setPressed(button, order[button.id]);
    }
    setVisible(review, needsReview(order, state));
    renderFilters();
    context.invalidate();
  }

  function setThreshold(minutes) {
    const order = state.shipments[state.selectedOrder];
    const hadAlert = hasAlert(order);
    state.threshold = minutes;
    // El nuevo límite invalida los resultados de la revisión manual anterior.
    if (state.manualMode) state.reviewed.clear();
    renderOrder();
    if (hasAlert(order) !== hadAlert) context.playNote(hadAlert ? 0 : 3);
  }

  for (const preset of presets) {
    preset.onclick = () => setThreshold(Number(preset.dataset.limit));
  }
  thresholdInput.oninput = () => setThreshold(Number(thresholdInput.value));
  shipmentSelect.onchange = () => selectOrder(Number(shipmentSelect.value));

  for (const button of routeButtons) {
    button.onclick = () => {
      const order = state.shipments[state.selectedOrder];
      toggleRoute(order, button.id);
      state.reviewed.delete(order.id);
      renderOrder();
    };
  }
  manual.onclick = () => {
    if (state.manualMode) return;
    state.manualMode = true;
    state.reviewed.clear();
    renderOrder();
  };
  automatic.onclick = () => {
    state.manualMode = false;
    renderOrder();
  };
  review.onclick = () => {
    state.reviewed.add(state.shipments[state.selectedOrder].id);
    renderOrder();
    shipmentSelect.focus({ preventScroll: true });
  };

  function clearFilters() {
    statusFilter.value = 'all';
    zoneFilter.value = '';
  }

  statusFilter.onchange = zoneFilter.onchange = renderFilters;
  find('#unfilter').onclick = () => {
    clearFilters();
    renderFilters();
  };
  find('#resetDemo').onclick = () => {
    // Preservar la referencia que comparte el mapa sin reinstalar eventos.
    Object.assign(state, initialState());
    clearFilters();
    find('#tableDemo').open = false;
    renderOrder();
  };

  function openDemo() {
    state.hoveredOrder = -1;
    map.beginReveal();
    renderOrder();
  }

  return {
    mapCanvas,
    demoDialog,
    get threshold() { return state.threshold; },
    openDemo,
    drawMap: map.drawMap,
  };
}
