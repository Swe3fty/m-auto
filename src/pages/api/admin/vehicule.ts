import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { CARBURANTS, BOITES } from '../../../lib/vehicules';
import { creerSlug, SLUG_VALIDE } from '../../../lib/slug';

class Invalide extends Error {}

// Création, modification et suppression d'un véhicule (formulaire HTML classique).
// L'accès est déjà contrôlé par le middleware ; ici on valide chaque champ reçu.
export const POST: APIRoute = async ({ request, redirect }) => {
  const f = await request.formData();
  const txt = (k: string, max = 200) => {
    const s = String(f.get(k) ?? '').trim();
    if (s.length > max) throw new Invalide(`${k} : ${max} caractères maximum`);
    return s;
  };
  const entier = (k: string, min: number, max: number, requis = false) => {
    const s = txt(k, 20);
    if (s === '') {
      if (requis) throw new Invalide(`${k} : obligatoire`);
      return null;
    }
    const n = Number(s);
    if (!Number.isInteger(n) || n < min || n > max) throw new Invalide(`${k} : nombre entre ${min} et ${max}`);
    return n;
  };
  const choix = (k: string, valeurs: string[]) => {
    const s = txt(k);
    if (!valeurs.includes(s)) throw new Invalide(`${k} : valeur inconnue`);
    return s;
  };

  try {
    const id = entier('id', 1, Number.MAX_SAFE_INTEGER);

    if (txt('_action') === 'supprimer') {
      if (id == null) throw new Invalide('id manquant');
      await supprimerPhotos(id);
      await env.DB.prepare('DELETE FROM vehicules WHERE id = ?').bind(id).run();
      return redirect('/admin?supprime=1', 303);
    }

    const titre = txt('titre', 120);
    if (!titre) throw new Invalide('titre : obligatoire');

    const lien = txt('lien_leboncoin', 500);
    if (lien) {
      // Seuls les liens https vers leboncoin.fr sont acceptés (pas de « javascript: » ni de site tiers).
      let u: URL;
      try { u = new URL(lien); } catch { throw new Invalide('lien Leboncoin : adresse invalide'); }
      if (u.protocol !== 'https:' || !(u.hostname === 'leboncoin.fr' || u.hostname.endsWith('.leboncoin.fr'))) {
        throw new Invalide('lien Leboncoin : doit commencer par https://www.leboncoin.fr/');
      }
    }

    const dateCt = txt('date_ct', 10);
    if (dateCt && !/^\d{4}-\d{2}-\d{2}$/.test(dateCt)) throw new Invalide('date du CT : format AAAA-MM-JJ');

    const carnet = txt('carnet_entretien', 1);
    if (!['', '0', '1'].includes(carnet)) throw new Invalide('carnet : valeur inconnue');

    const champs = {
      titre,
      prix: entier('prix', 0, 10_000_000, true),
      annee: entier('annee', 1900, 2100, true),
      mois_circulation: entier('mois_circulation', 1, 12, true),
      km: entier('km', 0, 2_000_000, true),
      km_garanti: f.get('km_garanti') === 'on' ? 1 : 0,
      carburant: choix('carburant', CARBURANTS),
      boite: choix('boite', BOITES),
      puissance_ch: entier('puissance_ch', 1, 2000),
      cv_fiscaux: entier('cv_fiscaux', 1, 200),
      couleur: txt('couleur', 40) || null,
      portes: entier('portes', 1, 9),
      places: entier('places', 1, 9),
      proprietaires: entier('proprietaires', 0, 50),
      carnet_entretien: carnet === '' ? null : Number(carnet),
      date_ct: dateCt || null,
      equipements: txt('equipements', 5000),
      description: txt('description', 10000),
      lien_leboncoin: lien || null,
      vendu: f.get('vendu') === 'on' ? 1 : 0,
    };
    const cols = Object.keys(champs);
    const vals = Object.values(champs);

    if (id != null) {
      // Le slug n'est jamais modifié : il est déjà dans l'annonce Leboncoin.
      await env.DB.prepare(`UPDATE vehicules SET ${cols.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`)
        .bind(...vals, id)
        .run();
      return redirect(`/admin/vehicule?id=${id}&ok=1`, 303);
    }

    const base = creerSlug(titre, champs.annee!);
    if (typeof base !== 'string' || !SLUG_VALIDE.test(base)) throw new Invalide(`slug généré invalide : « ${base} »`);
    let slug = base;
    for (let n = 2; await env.DB.prepare('SELECT 1 FROM vehicules WHERE slug = ?').bind(slug).first(); n++) {
      slug = `${base}-${n}`;
    }
    const res = await env.DB.prepare(
      `INSERT INTO vehicules (slug, ${cols.join(', ')}) VALUES (?, ${cols.map(() => '?').join(', ')})`,
    )
      .bind(slug, ...vals)
      .run();
    return redirect(`/admin/vehicule?id=${res.meta.last_row_id}&ok=1`, 303);
  } catch (e) {
    if (e instanceof Invalide) return new Response(`Formulaire invalide — ${e.message}`, { status: 400 });
    throw e;
  }
};

async function supprimerPhotos(id: number) {
  let cursor: string | undefined;
  do {
    const liste = await env.PHOTOS.list({ prefix: `v/${id}/`, cursor });
    await Promise.all(liste.keys.map((k) => env.PHOTOS.delete(k.name)));
    cursor = liste.list_complete ? undefined : liste.cursor;
  } while (cursor);
}
