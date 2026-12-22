/**
 * Cabecera, menú móvil, anclas y progreso de lectura.
 * El reloj de la página llama a updateNavigation al procesar el scroll.
 * Un segundo listener de desplazamiento duplicaría las lecturas de geometría.
 */
import { icon, find, findAll, root } from './dom.js';
import { clamp } from './math.js';

export function createNavigation(context) {
  const { header, menuToggle, compactScreen, hero } = context;
  const sections = findAll('main > section');
  const links = findAll('#nav a');
  const progressBar = find('#reading');
  const serviceLayout = find('.serve');
  let activeSection = '';
  let menuOpen = false;

  function setMenu(open) {
    menuOpen = open;
    header.classList.toggle('open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    menuToggle.innerHTML = icon(open ? 'close' : 'menu');
    if (open) links[0].focus({ preventScroll: true });
  }

  menuToggle.onclick = () => setMenu(!menuOpen);
  document.addEventListener('keydown', event => {
    if (menuOpen && event.key === 'Escape') {
      setMenu(false);
      menuToggle.focus();
    }
  });
  document.addEventListener('pointerdown', event => {
    if (menuOpen && !header.contains(event.target)) setMenu(false);
  }, true);
  header.addEventListener('focusout', event => {
    if (menuOpen && event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false);
  });

  /** @param {string} id Destino sin #, sección o botón de servicio. */
  function navigate(id, updateHistory = true) {
    const destination = document.getElementById(id);
    if (!destination) return;
    const isService = context.selectLinkedService(id);
    if (menuOpen) setMenu(false);
    context.skipIntro();

    // El enlace general muestra la lista cerrada en móvil. Un enlace directo
    // a un servicio, en cambio, deja abierto el ejemplo solicitado.
    if (id === 'servicios' && compactScreen.matches && context.selectedService >= 0) {
      context.preferredService = -1;
      context.selectService(-1, false);
    }

    if (!isService) destination.setAttribute('tabindex', '-1');
    destination.focus({ preventScroll: true });
    if (updateHistory && location.hash !== '#' + id) {
      try {
        history.pushState(null, '', '#' + id);
      } catch {
        // Algunos entornos restringen el historial. Sigue siendo posible navegar.
      }
    }
    const target = isService && !compactScreen.matches ? serviceLayout : destination;
    target.scrollIntoView({ behavior: context.paused ? 'instant' : 'smooth', block: 'start' });
  }

  for (const link of findAll('a[href^="#"]')) {
    link.onclick = event => {
      // Dejar que el navegador gestione abrir el enlace en otra pestaña o ventana.
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      navigate(link.hash.slice(1));
    };
  }

  function updateNavigation() {
    // Coincide con la referencia de lectura de head.js. Contacto puede ser
    // demasiado corto para cruzar esa línea al llegar al final del documento.
    const marker = Math.min(innerHeight * 0.38, 320);
    const scrollRange = Math.max(1, root.scrollHeight - innerHeight);
    const atEnd = scrollY >= scrollRange - 6;
    let current = atEnd ? sections.at(-1) : hero;
    if (!atEnd) {
      for (const section of sections) {
        if (section.getBoundingClientRect().top > marker) break;
        current = section;
      }
    }

    if (current.id !== activeSection) {
      activeSection = current.id;
      for (const link of links) {
        if (link.hash === '#' + activeSection) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      }
      document.dispatchEvent(new CustomEvent('nithos:section', { detail: activeSection }));
    }
    header.classList.toggle('moved', scrollY > 28);
    progressBar.style.transform = 'scaleX(' + clamp(scrollY / scrollRange) + ')';
  }

  return {
    get menuOpen() { return menuOpen; },
    setMenu,
    navigate,
    updateNavigation,
  };
}
