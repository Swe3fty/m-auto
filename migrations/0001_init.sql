CREATE TABLE vehicules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,            -- figé à la création : il est collé dans les annonces Leboncoin
  titre TEXT NOT NULL,                  -- ex. "Renault Clio 4 1.5 dCi 90"
  prix INTEGER NOT NULL,
  annee INTEGER NOT NULL,
  km INTEGER NOT NULL,
  carburant TEXT NOT NULL,
  boite TEXT NOT NULL,
  puissance_ch INTEGER,
  cv_fiscaux INTEGER,
  couleur TEXT,
  portes INTEGER,
  places INTEGER,
  proprietaires INTEGER,
  carnet_entretien INTEGER,             -- 1 oui, 0 non, NULL non renseigné
  date_ct TEXT,                         -- AAAA-MM-JJ
  equipements TEXT NOT NULL DEFAULT '', -- un équipement par ligne
  description TEXT NOT NULL DEFAULT '',
  lien_leboncoin TEXT,
  vendu INTEGER NOT NULL DEFAULT 0,
  photos TEXT NOT NULL DEFAULT '[]',    -- JSON [{ "id", "ext", "w", "h" }], la 1re est la photo principale
  cree_le TEXT NOT NULL DEFAULT (datetime('now'))
);
