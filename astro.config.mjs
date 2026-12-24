import { defineConfig } from 'astro/config';

// El origen canónico es el dominio propio, no el subdominio que Netlify
// expone en URL/DEPLOY_URL. Usar esas variables hacía que sitemap, robots,
// canonical y Open Graph apuntaran a un dominio de Netlify. Solo se permite
// cambiarlo de forma explícita con NITHOS_SITE_URL, por ejemplo al migrar
// de dominio; las vistas previas siguen emitiendo noindex por CONTEXT.
const site = new URL(process.env.NITHOS_SITE_URL || 'https://nithos.com.mx');
if (site.protocol !== 'https:' || site.username || site.password) {
  throw new Error('NITHOS_SITE_URL debe ser el origen HTTPS público del sitio.');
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
