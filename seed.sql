-- Données de DÉMO (fictives), pour le développement local uniquement.
-- npx wrangler d1 execute m-auto --local --file=seed.sql
INSERT INTO vehicules (slug, titre, prix, annee, km, carburant, boite, puissance_ch, cv_fiscaux, couleur, portes, places, proprietaires, carnet_entretien, date_ct, equipements, description, lien_leboncoin, vendu)
VALUES
('clio-4-2017', 'Renault Clio 4 1.5 dCi 90', 8900, 2017, 98500, 'Diesel', 'Manuelle', 90, 4, 'Gris platine', 5, 5, 2, 1, '2026-09-12',
 'Climatisation
GPS
Régulateur de vitesse
Bluetooth
Radar de recul',
 'Véhicule de démonstration (fictif). Entretien suivi, distribution faite à 90 000 km. Pneus avant neufs.',
 'https://www.leboncoin.fr/', 0),
('golf-7-2015', 'Volkswagen Golf 7 1.6 TDI 110', 11500, 2015, 132000, 'Diesel', 'Manuelle', 110, 6, 'Noir', 5, 5, 1, 1, '2026-06-03',
 'CarPlay
Climatisation automatique
Jantes alliage 16"',
 'Véhicule de démonstration (fictif).',
 NULL, 1);
