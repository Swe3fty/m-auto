// ⚠️ COORDONNÉES FICTIVES — à remplacer par les vraies informations de M&Auto avant la mise en ligne.
export const site = {
  nom: 'M&Auto',
  accroche: 'Véhicules d’occasion et services auto dans le Finistère', // FICTIF (déduit de « mauto_29 »)
  telephone: '06 00 00 00 00', // FICTIF — affiché uniquement dans les mentions légales (obligation légale)
  instagram: 'mauto_29',
  tiktok: 'mauto348',
  adresse: '29830 Plouguin', // rue à compléter
  zone: 'Déplacement possible jusqu’à 10 km autour de l’atelier', // même valeur que `zone.rayonKm`
  horaires: 'Le samedi et le dimanche, 9 h – 19 h', // heures FICTIVES
  // Mentions légales (micro-entreprise)
  responsable: 'Prénom Nom', // FICTIF
  siret: '000 000 000 00000', // FICTIF
  email: 'contact@exemple.fr', // FICTIF
  tva: 'TVA non applicable, art. 293 B du CGI', // FICTIF — à confirmer (franchise en base) ; sinon numéro de TVA intracommunautaire
  // Médiateur de la consommation : obligatoire dès qu'on vend à des particuliers (C. conso. L612-1).
  // Celui de Mobilians n'est ouvert qu'aux adhérents ; sinon souscrire auprès d'un médiateur référencé par la CECMC.
  mediateur: {
    nom: 'Nom du médiateur', // FICTIF
    adresse: 'Adresse du médiateur', // FICTIF
    site: 'https://www.exemple-mediateur.fr', // FICTIF
  },
};

// Photos FICTIVES (Wikimedia Commons, 1200x900) : remplacer les fichiers de public/prestations/ par les vraies, même nom,
// puis retirer les crédits correspondants dans mentions-legales.astro.
export const prestations = [
  {
    id: 'nettoyage',
    titre: 'Nettoyage intérieur & extérieur',
    texte: 'Aspiration, shampoing des sièges et tapis, plastiques et vitres.',
    prixDefaut: 49 as number | null, // FICTIF — modifiable dans l'admin (page Tarifs)
    icone: 'goutte' as const,
    photo: '/prestations/nettoyage.webp',
  },
  {
    id: 'mecanique',
    titre: 'Entretien & réparations mécaniques',
    texte: 'Vidange, freins, distribution, diagnostic : entretien courant et réparations.',
    prixDefaut: 39, // FICTIF
    icone: 'engrenage' as const,
    photo: '/prestations/mecanique.webp',
  },
  {
    id: 'carplay',
    titre: 'Installation CarPlay',
    texte: 'Pose et customisation d’écrans CarPlay / Android Auto sur votre véhicule.',
    prixDefaut: 99, // FICTIF
    icone: 'ecran' as const,
    photo: '/prestations/carplay.webp',
  },
  {
    id: 'ciel-etoile',
    titre: 'Ciel étoilé',
    texte: 'Pose de fibres optiques dans le ciel de toit : un ciel étoilé lumineux dans votre habitacle.',
    prixDefaut: null, // FICTIF — sur devis selon le véhicule
    icone: 'etoile' as const,
    photo: '/prestations/ciel-etoile.webp',
  },
];

// Texte du prix affiché sur le site (aussi utilisé pour l'aperçu en direct dans l'admin).
export const libellePrix = (euros: number | null) =>
  euros == null ? 'Sur devis' : `À partir de ${euros.toLocaleString('fr-FR')} €`;

// Déplacement à domicile : prix par km, aller simple depuis l'atelier, en CENTIMES (entiers : pas d'arrondi flottant).
// Enregistré dans la table `tarifs` sous l'id 'deplacement' ; modifiable dans l'admin (page Tarifs).
export const deplacement = { id: 'deplacement', centimesParKmDefaut: 50 }; // FICTIF

// 50 → « 0,50 € », 500 → « 5 € » (pas de « ,00 » sur un prix rond).
export const formatCentimes = (c: number) =>
  `${(c / 100).toLocaleString('fr-FR', { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 })} €`;

// Texte du tarif de déplacement affiché sur le site (et en aperçu dans l'admin).
// 0 → « offert », 50 → « 0,50 € / km ».
export const libelleDeplacement = (centimesParKm: number) =>
  centimesParKm > 0 ? `${formatCentimes(centimesParKm)} / km` : 'offert';

// Comparateur avant/après de l'accueil : chemins de 2 photos dans public/ (même cadrage, en hauteur, format 9:16).
// null = emplacements « photo à venir ». Originaux dans assets/.
export const avantApres = {
  avant: '/accueil/nettoyage-avant.webp',
  apres: '/accueil/nettoyage-apres.webp',
  legende: 'Nettoyage intérieur : tapis de sol, plastiques et vide-poches.',
} as { avant: string; apres: string; legende: string } | null;

// Carte OpenStreetMap « zone d'intervention » de l'accueil : point de l'atelier + cercle du rayon de déplacement.
// Position = bourg de Plouguin ; à affiner avec l'adresse exacte (clic droit sur openstreetmap.org → « Afficher l'adresse »).
export const zone = {
  lat: 48.525,
  lon: -4.602,
  rayonKm: 10, // même valeur que `site.zone`
};

export const liens = {
  instagramDM: `https://ig.me/m/${site.instagram}`,
  instagram: `https://www.instagram.com/${site.instagram}/`,
  tiktok: `https://www.tiktok.com/@${site.tiktok}`,
};
