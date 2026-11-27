import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';

// Sert les photos stockées dans Workers KV. Chaque clé contient un identifiant aléatoire jamais réutilisé,
// donc le navigateur peut garder la photo en cache indéfiniment.
export const GET: APIRoute = async ({ params }) => {
  const key = params.key ?? '';
  if (!/^v\/\d+\/[a-f0-9]+-[sml]\.(webp|jpg)$/.test(key)) return new Response(null, { status: 404 });

  const photo = await env.PHOTOS.get(key, 'stream');
  if (!photo) return new Response(null, { status: 404 });

  return new Response(photo, {
    headers: {
      'Content-Type': key.endsWith('.webp') ? 'image/webp' : 'image/jpeg', // extension vérifiée ci-dessus
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
};
