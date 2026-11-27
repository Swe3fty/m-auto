-- Demandes de réservation envoyées depuis le bouton « Réserver » de la barre de navigation.
CREATE TABLE demandes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  prestation TEXT NOT NULL,              -- titre d'une prestation de src/site.ts
  lieu TEXT NOT NULL,                    -- 'atelier' | 'domicile'
  vehicule TEXT NOT NULL,
  date_souhaitee TEXT NOT NULL DEFAULT '', -- AAAA-MM-JJ ou vide
  moment TEXT NOT NULL,                  -- 'matin' | 'apres-midi' | 'indifferent'
  precisions TEXT NOT NULL DEFAULT '',
  nom TEXT NOT NULL,
  telephone TEXT NOT NULL,
  ip TEXT NOT NULL,                      -- uniquement pour limiter les envois en rafale
  traitee INTEGER NOT NULL DEFAULT 0,
  cree_le INTEGER NOT NULL               -- horodatage Unix (secondes)
);
CREATE INDEX demandes_ip_cree ON demandes (ip, cree_le);
CREATE INDEX demandes_cree ON demandes (cree_le);
