// La cabecera y el pie comparten destinos. El orden de lectura y el indicador
// de sección activa se obtienen del DOM real, en navigation.js.
export const navigation = [
  { id: 'inicio', label: 'Inicio' },
  { id: 'servicios', label: 'Servicios' },
  { id: 'proyectos', label: 'Proyectos' },
  { id: 'nosotros', label: 'Nosotros' },
  { id: 'blog', label: 'Blog' },
  { id: 'contacto', label: 'Contacto' },
] as const;
