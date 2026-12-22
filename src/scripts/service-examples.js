/**
 * Cada simulación conserva su estado privado al cambiar de servicio.
 * createServices solo necesita indicar qué panel de ServiceExamples.astro mostrar.
 */
import { find, findAll, setPressed, setVisible } from './dom.js';
import { calculateSales, shifts } from './sales.js';

/** Una sola opción pulsada en cada grupo de botones. */
function bindOptions(selector, initialIndex, onSelect) {
  const buttons = findAll(selector + ' button');
  function select(index) {
    buttons.forEach((button, position) => setPressed(button, position === index));
    onSelect(index, buttons[index]);
  }
  buttons.forEach((button, index) => {
    button.onclick = () => select(index);
  });
  select(initialIndex);
}

function setupCabinPicker() {
  const cabins = findAll('#website [data-cabin]');
  const visit = find('#visitCabin');
  const website = find('#website');
  let recommendedCabin;
  bindOptions('#party', 1, index => {
    const groupSize = index + 1;
    recommendedCabin = cabins.find(card => Number(card.dataset.guests) >= groupSize);
    const { cabin, guests, room } = recommendedCabin.dataset;
    find('#cabinName').textContent = 'Cabaña ' + cabin;
    find('#cabinSize').textContent = room + ' · ' + groupSize + ' de ' + guests + ' lugares';
    visit.querySelector('span').textContent = 'Ver ' + cabin + ' en Bruma';
  });
  visit.onclick = () => {
    // La selección pasa por cabins.js. El manejador delegado de dialogs.js abre
    // el modal al propagarse este clic, así que esperamos un cuadro para enfocar.
    recommendedCabin.click();
    requestAnimationFrame(() => {
      if (!website.open) return;
      recommendedCabin.focus({ preventScroll: true });
      recommendedCabin.scrollIntoView({ block: 'center', behavior: 'instant' });
    });
  };
}

function setupAgenda() {
  const slots = findAll('#appointments button');
  const cancel = find('#releaseSlot');
  const taken = new Map([['09:00', 'Luis']]);
  let current = null;

  function book(time) {
    // Solo se puede mover la cita de Ana. La reserva inicial de Luis es fija.
    taken.delete(current);
    current = time;
    if (time) taken.set(time, 'Ana');
    for (const slot of slots) {
      const guest = taken.get(slot.dataset.slot);
      slot.setAttribute('aria-disabled', String(Boolean(guest)));
      slot.classList.toggle('reserved', guest === 'Ana');
      slot.querySelector('span').textContent = guest ? 'Ocupado · ' + guest : 'Libre';
    }
    find('#appointmentStatus').textContent = time ? 'Cita de Ana registrada a las ' + time : 'Agenda de hoy';
    find('#availability').textContent = (slots.length - taken.size) + ' horarios libres.' +
      (time ? ' Elige otra hora para mover la cita.' : ' Luis ya reservó las 09:00.');
    cancel.disabled = !time;
  }

  for (const slot of slots) {
    slot.onclick = () => {
      // aria-disabled mantiene el horario legible por teclado pero exige esta comprobación.
      if (!taken.has(slot.dataset.slot)) book(slot.dataset.slot);
    };
  }
  cancel.onclick = () => {
    const previous = slots.find(slot => slot.dataset.slot === current);
    book(null);
    previous.focus({ preventScroll: true });
  };
  book(null);
}

function setupCashReport() {
  const money = new Intl.NumberFormat('es-MX', {
    style: 'currency', currency: 'MXN', maximumFractionDigits: 0,
  });
  const ledger = findAll('#ledger > div');
  const button = find('#cleanTickets');
  let tickets;
  let clean;

  function update() {
    const { rows, total, excludedAmount, uniqueCount } = calculateSales(tickets, clean);
    rows.forEach(({ id, amount, excluded }, index) => {
      const row = ledger[index];
      row.classList.toggle('excluded', excluded);
      row.querySelector('span').textContent = 'Ticket ' + id;
      row.querySelector('small').textContent = excluded ? 'Duplicado' : '';
      row.querySelector('b').textContent = money.format(amount);
    });
    find('#reportLabel').textContent = clean ? uniqueCount + ' ventas únicas' : rows.length + ' registros';
    find('#reportSum').textContent = money.format(total) + ' MXN';
    find('#reportNote').textContent = clean
      ? 'Evitaste sumar ' + money.format(excludedAmount) + ' dos veces.'
      : 'Total antes de revisar los tickets.';
    button.querySelector('span').textContent = clean ? 'Ver corte original' : 'Corregir el corte';
  }

  bindOptions('#shifts', 0, index => {
    tickets = shifts[index];
    clean = false;
    update();
  });
  button.onclick = () => {
    clean = !clean;
    update();
  };
}

function setupShop() {
  const initialStock = 12;
  const initialQuantity = 2;
  const less = find('#removeUnit');
  const more = find('#addUnit');
  const sell = find('#sell');
  const restart = find('#resetShop');
  let quantity;
  let sold;
  let orders;

  function update() {
    // Descontar existencias y sumar envíos a partir de la misma venta impide
    // que los dos contadores se desincronicen.
    const left = initialStock - sold;
    quantity = Math.min(quantity, left);
    less.disabled = quantity <= 1;
    more.disabled = quantity >= left;
    sell.disabled = !left;
    find('#units').textContent = quantity;
    sell.textContent = left ? 'Vender ' + quantity + (quantity === 1 ? ' termo' : ' termos') : 'Sin existencias';
    find('#shopState').textContent = orders ? 'Pedido #' + (100 + orders) : 'Sin pedidos';
    find('#stockState').textContent = left + (left === 1 ? ' disponible' : ' disponibles');
    find('#dispatchState').textContent = sold ? sold + ' por empacar' : 'Sin pendientes';
    restart.disabled = !sold && quantity === initialQuantity;
  }

  function reset() {
    quantity = initialQuantity;
    sold = 0;
    orders = 0;
    update();
  }

  less.onclick = () => {
    quantity--;
    update();
  };
  more.onclick = () => {
    quantity++;
    update();
  };
  sell.onclick = () => {
    sold += quantity;
    orders++;
    update();
    if (sell.disabled) restart.focus({ preventScroll: true });
  };
  restart.onclick = () => {
    reset();
    sell.focus({ preventScroll: true });
  };
  reset();
}

function setupConsultation(context) {
  const task = find('#workTask');
  // Cada recomendación sigue el orden de las opciones de #workTask.
  const advice = [
    'Publica las tres respuestas más frecuentes junto a un botón para pedir una cotización.',
    'Prueba una agenda compartida con horarios libres y confirmación de cada cita.',
    'Usa el folio del ticket para generar un corte diario sin sumar ventas repetidas.',
    'Conecta las ventas con tu inventario para descontar cada artículo al cobrarlo.',
  ];
  let minutes;

  function update() {
    const hours = minutes * 20 / 60;
    find('#monthlyTime').textContent = hours + ' horas en 20 días de trabajo';
    find('#nextAction').textContent = advice[task.selectedIndex];
  }

  bindOptions('#minutesSpent', 1, (_index, button) => {
    minutes = Number(button.dataset.minutes);
    update();
  });
  task.onchange = update;
  find('#prepareAdvice').onclick = () => {
    const text = 'Dedico unos ' + minutes + ' minutos al día a ' + task.value.toLowerCase() +
      '. Quiero revisar con ustedes cómo simplificar esta tarea y qué herramientas podría aprovechar.';
    context.startInquiry('help', text);
  };
}

export function createServiceExamples(context) {
  setupCabinPicker();
  setupAgenda();
  setupCashReport();
  setupShop();
  setupConsultation(context);

  const panels = findAll('#mini > [data-example]');
  find('#mini').addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.dataset.open || button.disabled) return;
    context.playNote(2);
    if (context.paused) return;
    const result = button.closest('[data-example]')?.querySelector('[role="status"]');
    result?.animate(
      [{ opacity: 0.72, translate: '0 3px' }, { opacity: 1, translate: '0 0' }],
      { duration: 280, easing: 'ease-out' },
    );
  });

  return topic => {
    panels.forEach(panel => setVisible(panel, panel.dataset.example === topic));
  };
}
