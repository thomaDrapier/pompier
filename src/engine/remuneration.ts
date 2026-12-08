// Calcul des montants (cahier des charges 3.5, D-040, D-044, D-046, D-051).
//
// Une seule façon d'arrondir, pour tous les modes de calcul (interventions,
// astreintes et natures à taux fixe) : la durée est d'abord convertie en
// centièmes d'heure arrondis au plus proche (centiemesDHeure), puis le
// montant de chaque code (centièmes × tarif de base × coefficient) est
// arrondi au centime le plus proche, demi vers le haut (montantDesCentiemes).
// Le montant d'une intervention est la somme des montants de ses codes ; une
// astreinte ou une nature à taux fixe n'a qu'un code.
//
// Unités et arithmétique (D-043) :
// - minutes entières, tarif de base en centimes entiers par heure,
//   coefficient en dix-millièmes entiers (1,5 = 15 000) ;
// - montant en centimes = centièmes × centimesParHeure × dixMilliemes /
//   1 000 000 : produit entier, une seule division, aucun nombre à virgule ;
// - le produit peut dépasser 2^53 (limite des entiers exacts en JavaScript)
//   pour des valeurs extrêmes : il est calculé en BigInt.

/** Dénominateur des montants en centièmes d'heure : 100 centièmes × 10 000 dix-millièmes. */
const DENOMINATEUR_CENTIEMES = 1_000_000n
const DEMI_DENOMINATEUR_CENTIEMES = 500_000n

/**
 * Durée en centièmes d'heure arrondis au plus proche (D-044, D-046, D-051) :
 * ⌊(minutes × 100 + 30) / 60⌋. Exemples : 9 min → 15 (0,15 h) ;
 * 13 min → 22 ; 17 min → 28 ; 56 min → 93.
 *
 * Le cas « pile au milieu » n'existe pas : minutes × 100 est un multiple de
 * 20, et son reste dans la division par 60 vaut 0, 20 ou 40, jamais 30.
 */
export function centiemesDHeure(minutes: number): number {
  verifierEntierPositif(minutes, 'Durée')
  return Math.floor((minutes * 100 + 30) / 60)
}

/**
 * Montant d'une durée en centièmes d'heure, en centimes (D-044, D-046, D-051) :
 * centièmes × tarif de base × coefficient, arrondi au centime le plus
 * proche, demi vers le haut : ⌊(c × centimesParHeure × dixMilliemes +
 * 500 000) / 1 000 000⌋. Le produit est calculé en BigInt (il peut dépasser
 * 2^53 pour des valeurs extrêmes).
 *
 * Exemple : 0,85 h × 8,77 € × 2 = 14,909 € → 14,91 € (85 × 877 × 20 000).
 */
export function montantDesCentiemes(
  centiemes: number,
  centimesParHeure: number,
  dixMilliemes: number,
): number {
  verifierEntierPositif(centiemes, 'Durée')
  verifierEntierPositif(centimesParHeure, 'Tarif de base')
  verifierEntierPositif(dixMilliemes, 'Coefficient')
  const numerateur = BigInt(centiemes) * BigInt(centimesParHeure) * BigInt(dixMilliemes)
  return Number((numerateur + DEMI_DENOMINATEUR_CENTIEMES) / DENOMINATEUR_CENTIEMES)
}

function verifierEntierPositif(valeur: number, libelle: string): void {
  if (!Number.isSafeInteger(valeur) || valeur < 0) {
    throw new Error(`${libelle} invalide : ${valeur} (entier positif ou nul attendu).`)
  }
}
