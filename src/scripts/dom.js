/** Atajos compartidos por los controladores. Los selectores se resuelven al inicializarlos. */
export const root = document.documentElement;
export const find = selector => document.querySelector(selector);
export const findAll = selector => Array.from(document.querySelectorAll(selector));

// Los nombres proceden de Symbols.astro y son constantes internas del sitio.
export const icon = name => '<svg aria-hidden="true"><use href="#i-' + name + '"></use></svg>';

export function setVisible(element, visible) {
  element.hidden = !visible;
}

export function setPressed(button, pressed) {
  button.setAttribute('aria-pressed', String(pressed));
}
