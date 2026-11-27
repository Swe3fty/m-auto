import { env } from 'cloudflare:workers';

export type Ligne = { d: string; q: number; pu: number }; // pu = prix unitaire en centimes
export type TypeDoc = 'devis' | 'facture';
export type Document = {
  id: number;
  type: TypeDoc;
  annee: number;
  seq: number;
  devis_id: number | null;
  client_nom: string;
  client_adresse: string;
  client_tel: string;
  vehicule: string;
  immatriculation: string;
  km: number | null;
  lignes: Ligne[];
  notes: string;
  cree_le: number;
};

export const VALIDITE_DEVIS_JOURS = 30;

const parse = (row: any): Document => ({ ...row, lignes: JSON.parse(row.lignes) });

export const numero = (d: Pick<Document, 'type' | 'annee' | 'seq'>) =>
  `${d.type === 'devis' ? 'D' : 'F'}-${d.annee}-${String(d.seq).padStart(3, '0')}`;

// Total d'une ligne arrondi au centime, puis somme : le total affiché est toujours la somme des lignes affichées.
export const totalLigne = (l: Ligne) => Math.round(l.q * l.pu);
export const total = (lignes: Ligne[]) => lignes.reduce((s, l) => s + totalLigne(l), 0);

export const euros = (centimes: number) =>
  (centimes / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });

export const dateFr = (unix: number, joursEnPlus = 0) =>
  new Date((unix + joursEnPlus * 86400) * 1000).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris' });

export async function getDocument(id: number) {
  const row = await env.DB.prepare('SELECT * FROM documents WHERE id = ?').bind(id).first();
  return row ? parse(row) : null;
}

export async function listDocuments() {
  const { results } = await env.DB.prepare('SELECT * FROM documents ORDER BY cree_le DESC, id DESC LIMIT 500').all();
  return results.map(parse);
}

// Facture déjà émise à partir de ce devis (une seule possible).
export async function factureDuDevis(devisId: number) {
  const row = await env.DB.prepare("SELECT * FROM documents WHERE type = 'facture' AND devis_id = ?").bind(devisId).first();
  return row ? parse(row) : null;
}
