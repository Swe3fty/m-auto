-- Prix des prestations modifiés depuis l'admin (sinon : prix par défaut de src/site.ts).
CREATE TABLE tarifs (
  id TEXT PRIMARY KEY,   -- identifiant de la prestation (ex. 'nettoyage')
  prix INTEGER           -- « à partir de » en euros ; NULL = « Sur devis »
);
