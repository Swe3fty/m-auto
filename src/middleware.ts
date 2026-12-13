import { defineMiddleware } from 'astro:middleware';
import { sessionValide, COOKIE } from './lib/auth';

// Un seul point de contrôle pour toute l'admin : pages /admin et API /api/admin.
// On teste la route reconnue par Astro (routePattern), pas l'URL brute :
// des variantes comme « /%61dmin » ou « //admin » ne peuvent pas passer à côté.
export const onRequest = defineMiddleware(async ({ routePattern, cookies, redirect }, next) => {
  const api = routePattern.startsWith('/api/admin/');
  const page = routePattern === '/admin' || routePattern.startsWith('/admin/');
  const prive = api || page || routePattern === '/connexion';

  if ((api || page) && !(await sessionValide(cookies.get(COOKIE)?.value))) {
    return page ? redirect('/connexion', 302) : new Response('Accès refusé', { status: 401 });
  }

  const res = await next();
  // Toutes les pages (aucune n'est prérendue, toutes passent ici) :
  res.headers.set('X-Content-Type-Options', 'nosniff'); // le navigateur respecte le type annoncé (photos envoyées)
  res.headers.set('X-Frame-Options', 'DENY');           // pas d'affichage dans une iframe d'un autre site (clickjacking)
  // Astro envoie « text/html » sans charset : les aperçus de lien (Beacons…) lisent alors le texte en Latin-1
  // (« VÃ©hicules »). Le <meta charset> ne suffit qu'aux navigateurs.
  if (res.headers.get('Content-Type') === 'text/html') res.headers.set('Content-Type', 'text/html; charset=utf-8');
  if (prive) {
    res.headers.set('Cache-Control', 'no-store');     // pas de copie en cache (bouton « retour » après déconnexion)
    res.headers.set('Referrer-Policy', 'same-origin');
  }
  return res;
});
