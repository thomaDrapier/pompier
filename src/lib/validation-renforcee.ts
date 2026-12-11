// Validation renforcée des écritures de tarifs de base et de coefficients
// (D-055, spécifications des écrans 6.4) : le bouton « Valider » n'est actif
// qu'après la saisie de « JE VALIDE ». Fonction pure.

/** Phrase à saisir pour confirmer une écriture de tarif de base ou de coefficient. */
export const PHRASE_VALIDATION = 'JE VALIDE'

/**
 * Vrai si la saisie correspond à « JE VALIDE », sans distinction de casse ;
 * les espaces de début et de fin sont ignorés, pas ceux du milieu.
 */
export function estSaisieJeValide(saisie: string): boolean {
  return saisie.trim().toUpperCase() === PHRASE_VALIDATION
}
