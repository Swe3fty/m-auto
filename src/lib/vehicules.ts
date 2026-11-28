import { env } from 'cloudflare:workers';

export type Photo = { id: string; ext: string; w: number; h: number };

export type Vehicule = {
  id: number;
  slug: string;
  titre: string;
  prix: number;
  annee: number;
  mois_circulation: number | null; // 1 à 12 ; NULL pour les annonces créées avant la migration 0005
  km: number;
  km_garanti: number;               // 1 = kilométrage prouvé (carnet, factures, historique)
  carburant: string;
  boite: string;
  puissance_ch: number | null;
  cv_fiscaux: number | null;
  couleur: string | null;
  portes: number | null;
  places: number | null;
  proprietaires: number | null;
  carnet_entretien: number | null;
  date_ct: string | null;
  equipements: string;
  description: string;
  lien_leboncoin: string | null;
  vendu: number;
  photos: Photo[];
  cree_le: string;
};

const parse = (row: any): Vehicule => ({ ...row, photos: JSON.parse(row.photos) });

// Disponibles d'abord, puis les plus récents.
export async function listVehicules(opts: { limit?: number; dispoSeulement?: boolean } = {}) {
  const where = opts.dispoSeulement ? 'WHERE vendu = 0' : '';
  const { results } = await env.DB.prepare(
    `SELECT * FROM vehicules ${where} ORDER BY vendu ASC, id DESC LIMIT ?`,
  )
    .bind(opts.limit ?? 1000)
    .all();
  return results.map(parse);
}

// Nombre de véhicules en vente et prix le plus bas (accroche de l'accueil).
export async function statsStock() {
  const r = await env.DB.prepare('SELECT COUNT(*) AS n, MIN(prix) AS min FROM vehicules WHERE vendu = 0')
    .first<{ n: number; min: number | null }>();
  return { n: r?.n ?? 0, min: r?.min ?? null };
}

export async function getVehicule(by: { id?: number; slug?: string }) {
  const row = by.id != null
    ? await env.DB.prepare('SELECT * FROM vehicules WHERE id = ?').bind(by.id).first()
    : await env.DB.prepare('SELECT * FROM vehicules WHERE slug = ?').bind(by.slug ?? '').first();
  return row ? parse(row) : null;
}

export const CARBURANTS = ['Essence', 'Diesel', 'Hybride', 'Hybride rechargeable', 'Électrique', 'GPL', 'Éthanol (E85)'];
export const BOITES = ['Manuelle', 'Automatique'];

// Tailles générées dans le navigateur à l'envoi (côté le plus long, en px).
export const TAILLES = { s: 480, m: 1280, l: 2560 } as const;
export type Taille = keyof typeof TAILLES;

export const cleR2 = (vehiculeId: number, p: Photo, t: Taille) => `v/${vehiculeId}/${p.id}-${t}.${p.ext}`;
export const urlPhoto = (vehiculeId: number, p: Photo, t: Taille) => `/photos/${cleR2(vehiculeId, p, t)}`;

// Largeur d'une taille réduite, déduite des dimensions de la grande image (pour srcset).
export const largeur = (p: Photo, t: Taille) =>
  Math.round(p.w * Math.min(1, TAILLES[t] / Math.max(p.w, p.h)));

export const srcset = (vehiculeId: number, p: Photo) =>
  (['s', 'm', 'l'] as const).map((t) => `${urlPhoto(vehiculeId, p, t)} ${largeur(p, t)}w`).join(', ');

// Prix affiché aux particuliers : toujours TTC (arrêté du 28 juin 2000).
export const formatPrix = (n: number) => `${n.toLocaleString('fr-FR')} € TTC`;
export const formatKm = (n: number) => `${n.toLocaleString('fr-FR')} km`;

export const MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

// « 03/2019 » ; l'année seule tant que le mois n'a pas été saisi (anciennes annonces).
export const miseEnCirculation = (v: Pick<Vehicule, 'annee' | 'mois_circulation'>) =>
  v.mois_circulation ? `${String(v.mois_circulation).padStart(2, '0')}/${v.annee}` : String(v.annee);

// Kilométrage tel qu'affiché sur le site. Obligation : sans preuve, le chiffre du compteur
// doit être suivi de « non garanti ».
export function kmAffiche(v: Pick<Vehicule, 'km' | 'km_garanti'>) {
  return v.km_garanti ? formatKm(v.km) : `${formatKm(v.km)} non garanti`;
}
