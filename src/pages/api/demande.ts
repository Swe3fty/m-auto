import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { prestations } from '../../site';

// Réception d'une demande de réservation (formulaire public de la fenêtre « Réserver »).
// Pas de compte, pas de cookie : protection anti-spam par champ piège + limite d'envois.

const HEURE = 3600;
const MAX_PAR_IP = 3;      // demandes par adresse IP et par heure
const MAX_GLOBAL = 40;     // demandes par jour, tous IP confondus (inondation par un robot)
const LIEUX = ['atelier', 'domicile'];
const MOMENTS = ['matin', 'apres-midi']; // « indifferent » n'est plus proposé (reste lisible dans l'admin pour les anciennes demandes)

const reponse = (status: number, erreur?: string) =>
  new Response(JSON.stringify(erreur ? { erreur } : { ok: true }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

export const POST: APIRoute = async ({ request }) => {
  const f = await request.formData();
  const txt = (k: string, max: number) => String(f.get(k) ?? '').trim().slice(0, max);

  // Champ piège invisible pour un humain : rempli = robot. On fait semblant d'accepter.
  if (txt('site_web', 200)) return reponse(200);

  const champs = {
    prestation: txt('prestation', 120),
    lieu: txt('lieu', 20),
    vehicule: txt('vehicule', 120),
    date_souhaitee: txt('date_souhaitee', 10),
    moment: txt('moment', 20),
    precisions: txt('precisions', 1000),
    nom: txt('nom', 80),
    telephone: txt('telephone', 25),
  };

  if (!prestations.some((p) => p.titre === champs.prestation)) return reponse(400, 'Prestation inconnue.');
  if (!LIEUX.includes(champs.lieu)) return reponse(400, 'Lieu inconnu.');
  if (!MOMENTS.includes(champs.moment)) return reponse(400, 'Choisissez le matin ou l’après-midi.');
  if (!champs.vehicule) return reponse(400, 'Indiquez votre véhicule.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(champs.date_souhaitee)) return reponse(400, 'Choisissez une date.');
  if (!champs.nom) return reponse(400, 'Indiquez votre nom.');
  const chiffres = champs.telephone.replace(/\D/g, '');
  if (!/^\+?[\d\s.()-]+$/.test(champs.telephone) || chiffres.length < 9 || chiffres.length > 15) {
    return reponse(400, 'Numéro de téléphone invalide.');
  }

  const ip = request.headers.get('cf-connecting-ip') ?? 'local';
  const maintenant = Math.floor(Date.now() / 1000);
  const compte = await env.DB.prepare(
    'SELECT SUM(ip = ? AND cree_le > ?) AS par_ip, COUNT(*) AS total FROM demandes WHERE cree_le > ?',
  ).bind(ip, maintenant - HEURE, maintenant - 24 * HEURE).first<{ par_ip: number | null; total: number }>();
  // ponytail: limite globale = un robot peut bloquer les vraies demandes 24 h ; ajouter Cloudflare Turnstile si ça arrive.
  if ((compte?.par_ip ?? 0) >= MAX_PAR_IP || (compte?.total ?? 0) >= MAX_GLOBAL) {
    return reponse(429, 'Trop de demandes envoyées. Écrivez-nous plutôt sur Instagram.');
  }

  const cols = Object.keys(champs);
  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO demandes (${cols.join(', ')}, ip, cree_le) VALUES (${cols.map(() => '?').join(', ')}, ?, ?)`,
    ).bind(...Object.values(champs), ip, maintenant),
    // L'IP ne sert qu'à la limite d'envois : effacée après 24 h (données personnelles réduites au minimum).
    env.DB.prepare("UPDATE demandes SET ip = '' WHERE ip != '' AND cree_le < ?").bind(maintenant - 24 * HEURE),
    // Durée de conservation annoncée dans les mentions légales : 12 mois maximum.
    env.DB.prepare('DELETE FROM demandes WHERE cree_le < ?').bind(maintenant - 365 * 24 * HEURE),
  ]);

  return reponse(200);
};
