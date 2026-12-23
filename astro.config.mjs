import { defineConfig } from 'astro/config';

// URL corresponde al dominio principal de Netlify, incluso en una vista previa.
// Nunca usamos DEPLOY_URL para los enlaces públicos del sitio.
const site = new URL(process.env.URL || 'https://nithos.netlify.app');
if (site.protocol !== 'https:' || site.username || site.password) {
  throw new Error('URL debe ser el origen HTTPS público del sitio.');
}

export default defineConfig({
  site: site.origin,
  vite: {
    // Exponer solo la decisión de indexación, sin inyectar el entorno de compilación.
    define: {
      'import.meta.env.NITHOS_INDEXABLE': JSON.stringify(!process.env.CONTEXT || process.env.CONTEXT === 'production'),
    },
    plugins: [{
      name: 'nithos:static-sync',
      enforce: 'post',
      config(config, { mode }) {
        // Astro crea un servidor temporal para sincronizar tipos durante la
        // compilación. No sirve la barra de desarrollo, así que no necesita
        // precompilar sus dependencias ni buscar archivos fuera del proyecto.
        if (mode === 'production' && config.server?.middlewareMode && config.optimizeDeps?.noDiscovery) {
          config.optimizeDeps.include = [];
        }
      },
    }],
  },
});
