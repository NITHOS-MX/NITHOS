/**
 * Se inserta en <head> antes de la portada para evitar un destello al recargar.
 * No importa otros módulos. intro.js llama a finishReloadIntro al ceder el control.
 */
(() => {
  const root = document.documentElement;
  const navigationType = performance.getEntriesByType('navigation')[0]?.type;
  const key = 'nithos:lectura:v1';
  let saved = history.state?.nithosReading;
  try {
    saved = JSON.parse(sessionStorage.getItem(key)) ?? saved;
    sessionStorage.removeItem(key);
  } catch {
    /* El historial sigue disponible sin almacenamiento de sesión. */
  }
  if (saved?.url !== location.href) saved = null;
  const resume =
    navigationType === 'reload' || (navigationType === 'navigate' && saved && !document.referrer);
  const defaultIntro =
    navigationType === 'navigate' &&
    (!location.hash || location.hash === '#inicio') &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches;
  // La intro es un momento de marca para la primera visita, no un peaje en
  // cada regreso o recarga. El pie conserva “Repetir intro” para verla otra vez.
  const introKey = 'nithos:intro:v1';
  let introSeen = false;
  try {
    introSeen = localStorage.getItem(introKey) === 'vista';
  } catch {
    /* Sin almacenamiento local se conserva el comportamiento anterior. */
  }
  const showIntro = !introSeen && (resume || defaultIntro);
  let pending = resume
    ? (saved ?? { url: location.href, id: location.hash.slice(1) || 'inicio' })
    : null;
  const previousRestoration = history.scrollRestoration;

  function remember() {
    // Otra recarga durante la intro debe conservar el destino, no la portada provisional.
    let state = pending;
    if (!state) {
      const sections = [...document.querySelectorAll('main > section')];
      if (!sections.length) return;
      const marker = Math.min(innerHeight * 0.38, 320);
      const atEnd = scrollY >= root.scrollHeight - innerHeight - 6;
      const section = atEnd
        ? sections.at(-1)
        : (sections.findLast((element) => element.getBoundingClientRect().top <= marker) ?? sections[0]);
      state = { url: location.href, id: section.id, offset: -section.getBoundingClientRect().top };
    }
    try {
      sessionStorage.setItem(key, JSON.stringify(state));
    } catch {}
    try {
      history.replaceState({ ...history.state, nithosReading: state }, '');
    } catch {}
  }
  addEventListener('pagehide', remember);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) remember();
  });

  // Durante la bienvenida el documento sigue desplazándose de forma nativa.
  // Si el usuario toma el control, no volver a cero ni reanudar el viaje guardado.
  const input = new AbortController();
  function cancelResume(event) {
    if (
      event.type === 'keydown' &&
      !['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(event.key)
    )
      return;
    input.abort();
    pending = null;
    root.classList.remove('resuming', 'restorePending');
    history.scrollRestoration = previousRestoration;
  }
  window.finishReloadIntro = (instant = false) => {
    if (!pending || !root.classList.contains('resuming')) return;
    input.abort();
    const { id, offset } = pending;
    root.classList.remove('resuming', 'restorePending');
    const section = document.getElementById(id);
    if (instant) {
      // Sin intro no hay portada provisional que mostrar: se restaura directo
      // la posición guardada para que recargar se sienta como recargar.
      if (section && !(id === 'inicio' && !offset)) {
        const target = Math.max(
          0,
          Math.min(
            root.scrollHeight - innerHeight,
            scrollY + section.getBoundingClientRect().top + (Number.isFinite(offset) ? offset : 0),
          ),
        );
        scrollTo({ top: target, behavior: 'instant' });
      }
      pending = null;
      history.scrollRestoration = previousRestoration;
      return;
    }
    scrollTo({ top: 0, behavior: 'instant' });
    const controls = new AbortController();
    let frame, timer;
    function finish() {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      controls.abort();
      pending = null;
      history.scrollRestoration = previousRestoration;
    }
    if (!section || (id === 'inicio' && !offset)) return finish();

    // Un gesto o una navegación explícita tiene prioridad sobre el recorrido automático.
    for (const event of [
      'wheel',
      'touchstart',
      'pointerdown',
      'keydown',
      'click',
      'popstate',
      'hashchange',
    ])
      addEventListener(event, finish, { passive: true, signal: controls.signal });
    timer = setTimeout(() => {
      const target = Math.max(
        0,
        Math.min(
          root.scrollHeight - innerHeight,
          scrollY + section.getBoundingClientRect().top + (Number.isFinite(offset) ? offset : 0),
        ),
      );
      if (target < 1) return finish();
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        scrollTo({ top: target, behavior: 'instant' });
        return finish();
      }
      const duration = Math.min(1500, 680 + target * 0.17);
      const start = performance.now();
      function step(now) {
        // La curva cúbica de math.js se calcula aquí sin esperar al paquete del cliente.
        const progress = Math.max(0, Math.min(1, (now - start) / duration));
        const eased = progress * progress * (3 - 2 * progress);
        scrollTo({ top: target * eased, behavior: 'instant' });
        if (progress < 1) frame = requestAnimationFrame(step);
        else finish();
      }
      frame = requestAnimationFrame(step);
    }, 420); // Dejar leer Inicio antes de empezar a bajar.
  };
  if (resume) {
    history.scrollRestoration = 'manual';
    root.classList.add('resuming', 'restorePending');
    addEventListener('pageshow', () => root.classList.remove('restorePending'), { once: true });
    for (const event of ['wheel', 'touchmove', 'keydown'])
      addEventListener(event, cancelResume, { passive: true, capture: true, signal: input.signal });
  }
  if (showIntro) {
    try {
      localStorage.setItem(introKey, 'vista');
    } catch {}
    root.classList.add('arriving');
    window.openingTimeout = setTimeout(() => {
      root.classList.remove('arriving');
      window.finishReloadIntro();
    }, 4500);
  } else if (resume) {
    addEventListener('DOMContentLoaded', () => window.finishReloadIntro(true), { once: true });
  }
})();
