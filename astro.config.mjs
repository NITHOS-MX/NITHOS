import { defineConfig } from 'astro/config';

export default defineConfig({
  vite: {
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
