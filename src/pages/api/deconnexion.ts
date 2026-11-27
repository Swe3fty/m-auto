import type { APIRoute } from 'astro';
import { COOKIE, optionsCookie } from '../../lib/auth';

// POST (et pas un simple lien) : un autre site ne peut pas déconnecter l'admin à son insu.
export const POST: APIRoute = ({ cookies, redirect }) => {
  // Mêmes attributs qu'à la création : un cookie « __Host- » ne peut être effacé que par un Set-Cookie « Secure ».
  const { maxAge, ...attributs } = optionsCookie;
  cookies.delete(COOKIE, attributs);
  return redirect('/connexion?deco=1', 303);
};
