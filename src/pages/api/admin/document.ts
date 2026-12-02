import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { getDocument, factureDuDevis, type Ligne } from '../../../lib/documents';

class Invalide extends Error {}

// Nombre saisi à la française ou non : « 85 », « 85,50 », « 85.5 ».
function nombre(brut: string, champ: string, max: number, decimales = 2) {
  const s = brut.trim().replace(/\s/g, '').replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(s)) throw new Invalide(`${champ} : nombre attendu (ex. 85 ou 85,50)`);
  const n = Number(s);
  const facteur = 10 ** decimales;
  if (n > max || Math.abs(n * facteur - Math.round(n * facteur)) > 1e-6) {
    throw new Invalide(`${champ} : ${decimales} chiffres après la virgule au maximum, ${max.toLocaleString('fr-FR')} au plus`);
  }
  return n;
}

// Insère un document avec le numéro suivant de son type pour l'année, en une seule requête (pas de doublon, pas de trou).
const COLONNES = 'client_nom, client_adresse, client_tel, vehicule, immatriculation, km, lignes, notes';
async function inserer(type: 'devis' | 'facture', champs: unknown[], devisId: number | null) {
  const maintenant = Math.floor(Date.now() / 1000);
  const annee = Number(new Date().toLocaleString('fr-FR', { timeZone: 'Europe/Paris', year: 'numeric' }));
  // Devis de plus de 3 ans jamais facturés : supprimés (durée annoncée dans la politique de confidentialité).
  // ponytail: ménage lancé à chaque nouveau document ; passer à un Cron Trigger si le gérant reste des mois sans en créer.
  await env.DB.prepare(
    `DELETE FROM documents WHERE type = 'devis' AND cree_le < ?
     AND id NOT IN (SELECT devis_id FROM documents WHERE devis_id IS NOT NULL)`,
  ).bind(maintenant - 3 * 365 * 24 * 3600).run();
  const res = await env.DB.prepare(
    `INSERT INTO documents (type, annee, seq, devis_id, cree_le, ${COLONNES})
     SELECT ?, ?, COALESCE(MAX(seq), 0) + 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
     FROM documents WHERE type = ? AND annee = ?`,
  ).bind(type, annee, devisId, maintenant, ...champs, type, annee).run();
  return res.meta.last_row_id;
}

export const POST: APIRoute = async ({ request, redirect }) => {
  const f = await request.formData();
  const txt = (k: string, max: number) => {
    const s = String(f.get(k) ?? '').trim();
    if (s.length > max) throw new Invalide(`${k} : ${max} caractères maximum`);
    return s;
  };

  try {
    const action = txt('_action', 20);
    const idTxt = txt('id', 12);
    const id = idTxt ? Number(idTxt) : null;
    if (id != null && !Number.isInteger(id)) throw new Invalide('document inconnu');
    const doc = id != null ? await getDocument(id) : null;
    if (id != null && !doc) throw new Invalide('document introuvable');

    // ---------- Transformer un devis en facture ----------
    if (action === 'facturer') {
      if (doc?.type !== 'devis') throw new Invalide('seul un devis peut devenir une facture');
      const existante = await factureDuDevis(doc.id);
      if (existante) return redirect(`/admin/document?id=${existante.id}`, 303);
      const champs = [doc.client_nom, doc.client_adresse, doc.client_tel, doc.vehicule, doc.immatriculation, doc.km, JSON.stringify(doc.lignes), doc.notes];
      const nouvelle = await inserer('facture', champs, doc.id);
      return redirect(`/admin/document?id=${nouvelle}&ok=facture`, 303);
    }

    // ---------- Supprimer un devis ----------
    if (action === 'supprimer') {
      if (doc?.type !== 'devis') throw new Invalide('une facture ne peut pas être supprimée');
      if (await factureDuDevis(doc.id)) throw new Invalide('ce devis a déjà été facturé, il est conservé');
      await env.DB.prepare('DELETE FROM documents WHERE id = ?').bind(doc.id).run();
      return redirect('/admin/documents?supprime=1', 303);
    }

    // ---------- Créer ou modifier un devis ----------
    if (doc && doc.type !== 'devis') throw new Invalide('une facture ne peut plus être modifiée');
    if (doc && (await factureDuDevis(doc.id))) throw new Invalide('ce devis a déjà été facturé, il ne peut plus être modifié');

    const clientNom = txt('client_nom', 120);
    if (!clientNom) throw new Invalide('nom du client : obligatoire');
    const kmTxt = txt('km', 12);

    const designations = f.getAll('l_designation').map(String);
    const quantites = f.getAll('l_quantite').map(String);
    const prix = f.getAll('l_prix').map(String);
    const lignes: Ligne[] = [];
    for (let i = 0; i < designations.length; i++) {
      const d = designations[i].trim();
      const pTxt = (prix[i] ?? '').trim();
      if (!d && !pTxt) continue; // ligne laissée vide
      if (!d) throw new Invalide(`ligne ${i + 1} : désignation manquante`);
      if (d.length > 200) throw new Invalide(`ligne ${i + 1} : 200 caractères maximum`);
      const q = nombre(quantites[i] || '1', `ligne ${i + 1}, quantité`, 1000);
      if (q <= 0) throw new Invalide(`ligne ${i + 1} : quantité supérieure à 0`);
      const pu = Math.round(nombre(pTxt || '0', `ligne ${i + 1}, prix`, 1_000_000) * 100);
      lignes.push({ d, q, pu });
    }
    if (!lignes.length) throw new Invalide('ajoutez au moins une ligne');
    if (lignes.length > 50) throw new Invalide('50 lignes maximum');

    const champs = [
      clientNom,
      txt('client_adresse', 300),
      txt('client_tel', 30),
      txt('vehicule', 120),
      txt('immatriculation', 20).toUpperCase(),
      kmTxt ? nombre(kmTxt, 'kilométrage', 2_000_000, 0) : null,
      JSON.stringify(lignes),
      txt('notes', 2000),
    ];

    if (doc) {
      await env.DB.prepare(
        `UPDATE documents SET ${COLONNES.split(', ').map((c) => `${c} = ?`).join(', ')} WHERE id = ? AND type = 'devis'`,
      ).bind(...champs, doc.id).run();
      return redirect(`/admin/document?id=${doc.id}&ok=1`, 303);
    }
    const nouveau = await inserer('devis', champs, null);
    return redirect(`/admin/document?id=${nouveau}&ok=1`, 303);
  } catch (e) {
    if (e instanceof Invalide) return new Response(`Impossible d’enregistrer — ${e.message}`, { status: 400, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    throw e;
  }
};
