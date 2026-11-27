import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';

// Marquer une demande comme traitée / à traiter, ou la supprimer. Accès contrôlé par le middleware.
export const POST: APIRoute = async ({ request, redirect }) => {
  const f = await request.formData();
  const id = Number(f.get('id'));
  if (!Number.isInteger(id) || id < 1) return new Response('id invalide', { status: 400 });

  const action = String(f.get('_action'));
  const requete =
    action === 'traiter' ? 'UPDATE demandes SET traitee = 1 WHERE id = ?' :
    action === 'rouvrir' ? 'UPDATE demandes SET traitee = 0 WHERE id = ?' :
    action === 'supprimer' ? 'DELETE FROM demandes WHERE id = ?' :
    null;
  if (!requete) return new Response('action inconnue', { status: 400 });

  await env.DB.prepare(requete).bind(id).run();
  return redirect('/admin/demandes', 303);
};
