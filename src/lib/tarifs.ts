import { env } from 'cloudflare:workers';
import { prestations, libellePrix, deplacement } from '../site';

/** Prix du déplacement à domicile, en centimes par km (admin, sinon valeur par défaut de site.ts). */
export async function centimesParKm() {
  const r = await env.DB.prepare('SELECT prix FROM tarifs WHERE id = ?').bind(deplacement.id).first<{ prix: number | null }>();
  return r?.prix ?? deplacement.centimesParKmDefaut;
}

/**
 * Prestations avec leur prix actuel : celui enregistré depuis l'admin (table `tarifs`),
 * sinon le prix par défaut de site.ts. `euros` = nombre (null = sur devis), `prix` = texte affiché.
 */
export async function prestationsAvecPrix() {
  const { results } = await env.DB.prepare('SELECT id, prix FROM tarifs').all<{ id: string; prix: number | null }>();
  const enBase = new Map(results.map((r) => [r.id, r.prix]));
  return prestations.map((p) => {
    const euros = enBase.has(p.id) ? (enBase.get(p.id) ?? null) : p.prixDefaut;
    return { ...p, euros, prix: libellePrix(euros) };
  });
}

export type Prestation = Awaited<ReturnType<typeof prestationsAvecPrix>>[number];
