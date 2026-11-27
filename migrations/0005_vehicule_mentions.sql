-- Mentions obligatoires des annonces de véhicules d'occasion (arrêté du 28 juin 2000) :
-- mois + année de 1re mise en circulation, kilométrage « garanti » ou « non garanti ».
ALTER TABLE vehicules ADD COLUMN mois_circulation INTEGER;               -- 1 à 12 ; NULL pour les annonces créées avant
ALTER TABLE vehicules ADD COLUMN km_garanti INTEGER NOT NULL DEFAULT 0;  -- 1 seulement si le kilométrage est prouvé
