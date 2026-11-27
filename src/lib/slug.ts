/**
 * Construit le slug de l'adresse courte d'un véhicule : <site>/v/<slug>
 *
 * Ce slug est collé dans l'annonce Leboncoin (et dans le QR code) : il est figé à la création
 * et ne change plus jamais, même si le titre est modifié ensuite.
 *
 * Contraintes (vérifiées par l'API, voir SLUG_VALIDE) :
 *  - uniquement a-z, 0-9 et des tirets simples entre les mots ;
 *  - pas d'accents, pas d'espaces, pas de tiret au début ni à la fin.
 * Les doublons sont gérés par l'appelant (ajout de -2, -3…).
 *
 * Exemple d'entrée : ("Renault Clio 4 1.5 dCi 90", 2017)
 */
export function creerSlug(titre: string, annee: number): string {
  // TODO(human)
}

export const SLUG_VALIDE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
