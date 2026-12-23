import services from './services.json';
import projects from './projects.json';
import articles from './articles.json';

export const blog = {
  path: '/blog/',
  title: 'Guías para tu empresa',
  description: 'Consejos de NITHOS para mejorar tu página web, decidir qué tareas automatizar y configurar alertas útiles para tu equipo.',
};

// Cada ruta se declara una vez en su catálogo. La portada, los enlaces
// relacionados, las páginas estáticas y el sitemap usan las mismas entradas.
const servicePages = services.map((item, index) => ({
  kind: 'service' as const,
  path: item.path,
  title: item.heading,
  description: item.summary,
  category: 'Servicios',
  parent: '/#servicios',
  action: item.action,
  target: '/?servicio=' + item.topic + '#contacto',
  example: '/#svc' + index,
  sections: item.details,
  related: [
    ...projects.filter(project => project.topic === item.topic),
    ...articles.filter(article => article.topic === item.topic),
  ],
}));

const projectPages = projects.map(item => ({
  kind: 'project' as const,
  path: item.path,
  title: item.title,
  description: item.summary,
  category: 'Proyectos',
  parent: '/#proyectos',
  action: item.action,
  target: '/?demo=' + item.dialog + '#proyectos',
  project: item,
  sections: item.details,
  related: [
    ...services.filter(service => service.topic === item.topic),
    ...articles.filter(article => article.dialog === item.dialog),
  ],
}));

const articlePages = articles.map(item => ({
  kind: 'article' as const,
  path: item.path,
  title: item.title,
  description: item.intro,
  category: 'Blog',
  parent: blog.path,
  action: item.action,
  target: item.dialog ? '/?demo=' + item.dialog + '#proyectos' : '/?servicio=' + item.topic + '#contacto',
  sections: [...item.sections, ...item.details],
  related: [
    ...services.filter(service => service.topic === item.topic),
    ...projects.filter(project => project.dialog === item.dialog),
  ],
}));

export const pages = [...servicePages, ...projectPages, ...articlePages];
export type Detail = (typeof pages)[number];
export const paths = ['/', blog.path, ...pages.map(page => page.path)];
