import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { prestations } from '../../../site';

// Enregistre les prix « à partir de » des prestations. Case vide = « Sur devis ».
// Seules les prestations connues sont lues : un champ inventé dans la requête est ignoré.
export const POST: APIRoute = async ({ request, redirect }) => {
  const f = await request.formData();
  const valeurs: [string, number | null][] = [];

  for (const p of prestations) {
    const brut = String(f.get(`prix_${p.id}`) ?? '').trim();
    if (brut === '') { valeurs.push([p.id, null]); continue; }
    const euros = Number(brut);
    if (!Number.isInteger(euros) || euros < 0 || euros > 100_000) {
      return new Response(`Prix invalide pour « ${p.titre} » : un nombre entier entre 0 et 100 000 €.`, { status: 400 });
    }
    valeurs.push([p.id, euros]);
  }

  await env.DB.batch(valeurs.map(([id, prix]) =>
    env.DB.prepare('INSERT INTO tarifs (id, prix) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET prix = excluded.prix').bind(id, prix),
  ));
  return redirect('/admin/tarifs?ok=1', 303);
};
