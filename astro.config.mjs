import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

export default defineConfig({
  output: 'server',
  // Pas d'optimisation astro:assets : les photos sont redimensionnées dans le navigateur à l'envoi.
  adapter: cloudflare({ imageService: 'passthrough' }),
  // Pas de sessions Astro : l'admin utilise son propre cookie signé (src/lib/auth.ts).
  session: false,
  devToolbar: { enabled: false },
  // Fichiers temporaires d'éditeurs (« index.astro.tmp.1234.abcd ») : les surveiller fait planter
  // le serveur de dev quand ils disparaissent avant d'être lus.
  vite: { server: { watch: { ignored: ['**/*.tmp.*'] } } },
});
