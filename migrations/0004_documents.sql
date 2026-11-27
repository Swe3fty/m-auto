-- Devis et factures créés depuis l'admin.
-- Numéro affiché : D-<annee>-<seq> (devis) ou F-<annee>-<seq> (facture), seq continu par type et par année.
-- Une facture n'est jamais modifiée ni supprimée (obligation légale) : seuls les devis le sont.
CREATE TABLE documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL CHECK (type IN ('devis', 'facture')),
  annee INTEGER NOT NULL,
  seq INTEGER NOT NULL,
  devis_id INTEGER REFERENCES documents (id),  -- pour une facture : le devis d'origine
  client_nom TEXT NOT NULL,
  client_adresse TEXT NOT NULL DEFAULT '',
  client_tel TEXT NOT NULL DEFAULT '',
  vehicule TEXT NOT NULL DEFAULT '',
  immatriculation TEXT NOT NULL DEFAULT '',
  km INTEGER,
  lignes TEXT NOT NULL DEFAULT '[]',  -- JSON [{ "d": désignation, "q": quantité, "pu": prix unitaire en centimes }]
  notes TEXT NOT NULL DEFAULT '',
  cree_le INTEGER NOT NULL,           -- horodatage Unix (secondes)
  UNIQUE (type, annee, seq)
);
CREATE INDEX documents_devis ON documents (devis_id);
