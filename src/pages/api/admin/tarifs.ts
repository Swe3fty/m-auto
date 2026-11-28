import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { prestations, deplacement } from '../../../site';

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

  // Déplacement : euros par km saisis (« 0,50 » ou « 0.50 »), stockés en centimes.
  const brutKm = String(f.get('prix_km') ?? '').trim().replace(',', '.');
  const km = Number(brutKm);
  if (brutKm === '' || !Number.isFinite(km) || km < 0 || km > 10) {
    return new Response('Prix du déplacement invalide : un montant entre 0 et 10 € par km (0 = offert).', { status: 400 });
  }
  valeurs.push([deplacement.id, Math.round(km * 100)]);

  await env.DB.batch(valeurs.map(([id, prix]) =>
    env.DB.prepare('INSERT INTO tarifs (id, prix) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET prix = excluded.prix').bind(id, prix),
  ));
  return redirect('/admin/tarifs?ok=1', 303);
};
