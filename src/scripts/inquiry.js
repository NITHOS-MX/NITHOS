/**
 * Reglas del formulario sin DOM, red ni almacenamiento.
 * El navegador aporta las restricciones HTML y el sitio añade los formatos
 * de correo, teléfono y moneda que mostramos en los ejemplos.
 */
const requiredMessages = {
  who: 'Escribe tu nombre.',
  email: 'Escribe tu correo para que podamos responderte.',
  theme: 'Elige un servicio o la opción «Otro proyecto».',
  idea: 'Describe tu proyecto o elige «Usar ejemplo».',
};

const emailPattern = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const phonePattern = /^\+?[\d ().-]+$/;
// Admite 25000 o 25,000. Los decimales, si existen, van después del punto.
const budgetPattern = /^\$?\s*(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/;

/**
 * @param {{id: string, value: string, required?: boolean, validity?: {typeMismatch: boolean}}} field
 * @returns {string} Mensaje junto al campo, o una cadena vacía si es válido.
 */
export function validationMessage(field) {
  const { id, required, validity } = field;
  const value = field.value.trim();
  if (!value) return required ? requiredMessages[id] ?? 'Completa este campo.' : '';

  if (id === 'email' && (validity?.typeMismatch || !emailPattern.test(value))) {
    return 'Usa un correo como nombre@empresa.com.';
  }
  if (id === 'phone') {
    const digits = value.replace(/\D/g, '');
    if (!phonePattern.test(value) || digits.length < 7 || digits.length > 15) {
      return 'Incluye de 7 a 15 dígitos o deja este campo vacío.';
    }
  }
  if (id === 'budget' && !budgetPattern.test(value)) {
    return 'Escribe un monto en pesos, por ejemplo 25000, o deja el campo vacío.';
  }
  return '';
}

/** La vista previa admite una idea sin datos de contacto. El envío exige todos los obligatorios. */
export function buildDraft({ name = '', company = '', email = '', phone = '', service = '', budget = '', idea }) {
  const details = [
    ['Empresa', company],
    ['Correo', email],
    ['WhatsApp', phone],
    ['Servicio', service],
    ['Presupuesto en MXN', budget],
  ];
  const greeting = name.trim() ? 'Hola, NITHOS. Soy ' + name.trim() + '.' : 'Hola, NITHOS.';
  const lines = details
    .filter(([, value]) => value.trim())
    .map(([label, value]) => label + ' · ' + value.trim());
  return [greeting, '', idea.trim(), '', ...lines].join('\n').trim();
}
