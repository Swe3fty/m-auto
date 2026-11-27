import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { verifierIdentifiants, creerSession, COOKIE, optionsCookie } from '../../lib/auth';

const FENETRE = 15 * 60;       // 15 minutes
const MAX_PAR_IP = 5;          // essais ratés par adresse IP sur la fenêtre
const MAX_GLOBAL = 30;         // essais ratés tous IP confondus (attaque distribuée)

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const ip = request.headers.get('cf-connecting-ip') ?? 'local';
  const maintenant = Math.floor(Date.now() / 1000);
  const depuis = maintenant - FENETRE;

  const compte = await env.DB.prepare(
    'SELECT SUM(ip = ?) AS par_ip, COUNT(*) AS total FROM tentatives WHERE ts > ?',
  ).bind(ip, depuis).first<{ par_ip: number | null; total: number }>();
  // ponytail: un attaquant peut bloquer la connexion 15 min en ratant exprès (limite globale) ;
  // c'est le prix d'une protection contre la force brute distribuée.
  if ((compte?.par_ip ?? 0) >= MAX_PAR_IP || (compte?.total ?? 0) >= MAX_GLOBAL) {
    return redirect('/connexion?bloque=1', 303);
  }

  const f = await request.formData();
  const email = String(f.get('email') ?? '').slice(0, 200);
  const mdp = String(f.get('mdp') ?? '').slice(0, 200);

  if (!(await verifierIdentifiants(email, mdp))) {
    await env.DB.batch([
      env.DB.prepare('INSERT INTO tentatives (ip, ts) VALUES (?, ?)').bind(ip, maintenant),
      env.DB.prepare('DELETE FROM tentatives WHERE ts < ?').bind(maintenant - 86400), // ménage > 24 h
    ]);
    return redirect('/connexion?erreur=1', 303);
  }

  await env.DB.prepare('DELETE FROM tentatives WHERE ip = ?').bind(ip).run();
  cookies.set(COOKIE, await creerSession(), optionsCookie);
  return redirect('/admin', 303);
};
