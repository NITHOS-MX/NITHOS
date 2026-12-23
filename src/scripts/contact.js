/**
 * Conecta Contacto.astro con los servicios, el diálogo de revisión y Netlify.
 * El borrador vive en los controles del formulario durante esta visita.
 * Solo el evento submit puede iniciar una petición.
 */
import { find } from './dom.js';
import { buildDraft, validationMessage } from './inquiry.js';

const requestTimeoutMs = 20_000;

/** El permiso de portapapeles puede faltar incluso si el navegador expone la API. */
async function copyDraft(draft) {
  try {
    await navigator.clipboard.writeText(draft.value);
    return true;
  } catch {
    // Conservar el texto seleccionado permite copiarlo a mano si el navegador
    // tampoco admite la ruta de compatibilidad.
    draft.focus();
    draft.select();
    try {
      return document.execCommand('copy');
    } catch {
      return false;
    }
  }
}

/** Envía un cuerpo codificado como el de un formulario HTML convencional. */
async function sendInquiry(data) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), requestTimeoutMs);
  try {
    const response = await fetch('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(data).toString(),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error('Solicitud rechazada');
  } finally {
    clearTimeout(timeout);
  }
}

export function createContact(context) {
  const form = find('#message');
  const topic = find('#theme');
  // Solo se admite un servicio del catálogo. Una elección restaurada por
  // el navegador y el mensaje del visitante siempre tienen prioridad.
  if (!topic.value && location.hash === '#contacto') {
    const requested = new URLSearchParams(location.search).get('servicio');
    const option = [...topic.options].find(item => item.dataset.example && item.value === requested);
    if (option) topic.value = option.value;
  }
  const idea = find('#idea');
  const fieldNote = find('#fieldNote');
  const email = find('#email');
  const visitor = find('#who');
  const phone = find('#phone');
  const company = find('#company');
  const budget = find('#budget');
  const fields = [visitor, email, phone, topic, budget, idea];
  const status = find('#sendStatus');
  const reset = find('#resetForm');
  const submitLabel = form.querySelector('[type="submit"] span');
  const defaultLabel = submitLabel.textContent;
  const group = find('#requestFields');
  const accept = find('#accept');
  const draft = find('#draft');
  const copyStatus = find('#copyStatus');
  let sending = false;
  let generatedDraft = null;

  function showError(field, message = '') {
    // El id del aviso corresponde al aria-describedby del campo en el HTML.
    const hint = find('#' + field.id + 'Error');
    hint.textContent = message;
    hint.hidden = !message;
    if (message) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
  }

  function checkField(field) {
    const message = validationMessage(field);
    showError(field, message);
    return !message;
  }

  function notify(message = '', state = '') {
    status.dataset.state = state;
    status.textContent = message;
    if (message) status.focus();
  }

  function exampleText() {
    // La simulación aporta un límite dinámico. Para los demás servicios Astro
    // ya dejó el ejemplo del catálogo en la opción correspondiente.
    if (topic.value === 'alert') {
      return 'Quiero recibir un aviso cuando un pedido lleve más de ' + context.threshold + ' minutos de retraso.';
    }
    return topic.selectedOptions[0]?.dataset.example ??
      'Tengo un negocio en Nuevo León y quiero explorar qué parte del trabajo podríamos simplificar.';
  }

  function canReplaceDraft() {
    return !idea.value.trim() || idea.value === generatedDraft;
  }

  function fillExample(text) {
    if (!topic.value) topic.value = 'other';
    generatedDraft = text || exampleText();
    idea.value = generatedDraft;
    showError(topic);
    showError(idea);
    fieldNote.textContent = 'Puedes adaptar este ejemplo a tu proyecto.';
    notify();
  }

  /** Punto de entrada compartido por servicios, artículos y demos. */
  function startInquiry(service, text) {
    if (!sending) {
      topic.value = service;
      showError(topic);
      notify();
      if (canReplaceDraft()) fillExample(text);
      else fieldNote.textContent = 'Conservamos tu texto. «Usar ejemplo» te permite sustituirlo.';
    }
    context.navigate('contacto');
  }

  topic.onchange = () => {
    if (idea.value === generatedDraft) fillExample();
    else fieldNote.textContent = idea.value ? 'Conservamos lo que escribiste.' : '';
  };

  function confirmAction({ title, message, label, action, trigger }) {
    find('#question').textContent = title;
    find('#confirmMsg').textContent = message;
    accept.textContent = label;
    // Al reutilizar el diálogo, cada acción sustituye a la anterior aunque se
    // haya cerrado con Escape. Acumular listeners podría borrar un borrador.
    accept.onclick = () => {
      context.closeDialog();
      action();
    };
    context.openDialog('confirm', trigger);
  }

  find('#suggest').onclick = event => {
    if (canReplaceDraft()) return fillExample();
    confirmAction({
      title: '¿Sustituir tu texto?',
      message: 'El ejemplo reemplazará lo que escribiste en el campo del proyecto.',
      label: 'Sustituir',
      action: fillExample,
      trigger: event.currentTarget,
    });
  };

  function clearForm() {
    form.reset();
    generatedDraft = null;
    fieldNote.textContent = '';
    fields.forEach(field => showError(field));
    draft.value = '';
    notify();
  }

  reset.onclick = () => {
    if (![...fields, company].some(field => field.value)) return;
    confirmAction({
      title: '¿Limpiar el formulario?',
      message: 'Se borrarán los datos que escribiste.',
      label: 'Limpiar',
      trigger: reset,
      action() {
        clearForm();
        visitor.focus();
      },
    });
  };

  // Sin JS se mantiene la validación nativa. Con JS mostramos los mensajes
  // junto a cada campo y el envío mueve el foco al primer error.
  form.noValidate = true;
  for (const field of fields) {
    field.addEventListener('blur', event => {
      if (!event.relatedTarget?.closest('button') && field.value) checkField(field);
    });
    field.addEventListener('input', () => {
      if (field.hasAttribute('aria-invalid')) checkField(field);
      if (field === idea) fieldNote.textContent = '';
    });
  }
  form.addEventListener('input', () => notify());

  find('#reviewMessage').onclick = event => {
    if (!checkField(idea)) return idea.focus();
    draft.value = buildDraft({
      name: visitor.value,
      company: company.value,
      email: email.value,
      phone: phone.value,
      service: topic.value && topic.selectedOptions[0].textContent,
      budget: budget.value,
      idea: idea.value,
    });
    context.counters['Borradores revisados']++;
    copyStatus.textContent = '';
    context.openDialog('preview', event.currentTarget);
  };

  find('#copy').onclick = async () => {
    const copied = await copyDraft(draft);
    copyStatus.textContent = copied
      ? 'Texto copiado.'
      : 'Seleccionamos el texto. Usa la opción Copiar de tu dispositivo.';
  };

  function setSending(busy) {
    sending = busy;
    group.disabled = busy;
    reset.disabled = busy;
    if (busy) form.setAttribute('aria-busy', 'true');
    else form.removeAttribute('aria-busy');
    submitLabel.textContent = busy ? 'Enviando…' : defaultLabel;
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending) return;
    const invalid = fields.filter(field => !checkField(field));
    if (invalid.length) return invalid[0].focus();

    // Netlify inserta form-name en el HTML procesado. Un servidor estático
    // local podría contestar 200 sin guardar nada. No enviar en ese caso.
    // Capturar primero los datos, pues FormData omite los controles deshabilitados.
    const data = new FormData(form);
    if (data.get('form-name') !== form.name) {
      notify('El envío aún no está habilitado en este sitio. Puedes revisar y copiar tu mensaje.', 'info');
      return;
    }
    data.set('servicio', topic.selectedOptions[0].textContent);
    for (const [key, value] of data) data.set(key, value.trim());

    setSending(true);
    notify();
    try {
      await sendInquiry(data);
      clearForm();
      notify('Gracias por contarnos tu proyecto. Tu solicitud se envió correctamente.', 'success');
    } catch {
      notify('No pudimos confirmar el envío. Conservamos tus datos en el formulario para que puedas intentarlo de nuevo.', 'error');
    } finally {
      setSending(false);
    }
  });

  return { startInquiry };
}
