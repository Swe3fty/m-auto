import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { getVehicule, cleR2, TAILLES, type Photo, type Taille } from '../../../lib/vehicules';

const TYPES: Record<string, string> = { 'image/webp': 'webp', 'image/jpeg': 'jpg' };
const POIDS_MAX: Record<Taille, number> = { s: 1_000_000, m: 3_000_000, l: 8_000_000 };

const erreur = (msg: string, status = 400) => new Response(msg, { status });

// Gestion des photos d'un véhicule. Chaque action est enregistrée tout de suite
// et renvoie la nouvelle liste ordonnée (la 1re = photo principale).
export const POST: APIRoute = async ({ request }) => {
  const f = await request.formData();
  const vid = Number(f.get('vehiculeId'));
  const v = Number.isInteger(vid) ? await getVehicule({ id: vid }) : null;
  if (!v) return erreur('Véhicule introuvable', 404);

  const action = String(f.get('action'));

  if (action === 'upload') {
    const fichiers = (['s', 'm', 'l'] as const).map((t) => [t, f.get(t)] as const);
    const types = new Set(fichiers.map(([, fi]) => (fi instanceof File ? fi.type : '')));
    const type = [...types][0];
    if (types.size !== 1 || !TYPES[type]) return erreur('Format de photo non accepté');
    for (const [t, fi] of fichiers) {
      if ((fi as File).size > POIDS_MAX[t]) return erreur(`Photo trop lourde (${t})`);
    }
    const w = Number(f.get('w'));
    const h = Number(f.get('h'));
    if (![w, h].every((n) => Number.isInteger(n) && n > 0 && n <= TAILLES.l)) return erreur('Dimensions invalides');

    const photo: Photo = { id: crypto.randomUUID().replaceAll('-', '').slice(0, 12), ext: TYPES[type], w, h };
    await Promise.all(
      fichiers.map(async ([t, fi]) =>
        env.PHOTOS.put(cleR2(vid, photo, t), await (fi as File).arrayBuffer()),
      ),
    );
    // Ajout atomique en fin de liste : deux envois simultanés ne s'écrasent pas.
    await env.DB.prepare(`UPDATE vehicules SET photos = json_insert(photos, '$[#]', json(?)) WHERE id = ?`)
      .bind(JSON.stringify(photo), vid)
      .run();
    return Response.json((await getVehicule({ id: vid }))!.photos);
  }

  const photos = v.photos;
  const i = photos.findIndex((p) => p.id === f.get('photoId'));
  if (i === -1) return erreur('Photo introuvable', 404);
  const [p] = photos.splice(i, 1);

  if (action === 'gauche') photos.splice(Math.max(0, i - 1), 0, p);
  else if (action === 'droite') photos.splice(Math.min(photos.length, i + 1), 0, p);
  else if (action === 'principale') photos.unshift(p);
  else if (action !== 'supprimer') return erreur('Action inconnue');

  await env.DB.prepare('UPDATE vehicules SET photos = ? WHERE id = ?').bind(JSON.stringify(photos), vid).run();
  // Fichiers effacés APRÈS la base : en cas d'échec, au pire un fichier orphelin, jamais une image cassée.
  if (action === 'supprimer') await Promise.all((['s', 'm', 'l'] as const).map((t) => env.PHOTOS.delete(cleR2(vid, p, t))));
  return Response.json(photos);
};
