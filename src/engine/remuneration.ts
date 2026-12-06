// Calcul des montants (cahier des charges 3.5, D-040, D-043, D-044, D-046).
//
// Deux façons d'arrondir, selon le mode de calcul :
// - interventions et astreintes (D-044, D-046) : la durée est d'abord
//   convertie en centièmes d'heure arrondis au plus proche
//   (centiemesDHeure), puis le montant de chaque code (centièmes × tarif de
//   base × coefficient) est arrondi au centime le plus proche, demi vers le
//   haut (montantDesCentiemes). Le montant d'une intervention est la somme
//   des montants de ses codes ;
// - natures à taux fixe : somme exacte, sur ses codes de tarif, de minutes
//   payées × tarif de base × coefficient, arrondie UNE SEULE FOIS au centime
//   le plus proche, demi vers le haut (calculerMontant, D-040, D-043).
//
// Unités et arithmétique (D-043) :
// - minutes entières, tarif de base en centimes entiers par heure,
//   coefficient en dix-millièmes entiers (1,5 = 15 000) ;
// - un terme vaut minutes × centimesParHeure × dixMilliemes / (60 × 10 000)
//   centimes : on additionne les numérateurs entiers, puis on divise une
//   seule fois. Aucun nombre à virgule, donc aucune erreur d'arrondi cachée ;
// - les numérateurs peuvent dépasser 2^53 (limite des entiers exacts en
//   JavaScript) pour des valeurs extrêmes : ils sont calculés en BigInt.

import type { CodeTarif } from './types'

/** Dénominateur commun : 60 minutes par heure × 10 000 dix-millièmes. */
const DENOMINATEUR = 600_000n
const DEMI_DENOMINATEUR = 300_000n

/** Dénominateur des montants en centièmes d'heure : 100 centièmes × 10 000 dix-millièmes. */
const DENOMINATEUR_CENTIEMES = 1_000_000n
const DEMI_DENOMINATEUR_CENTIEMES = 500_000n

/**
 * Durée en centièmes d'heure arrondis au plus proche (D-044, D-046) :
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
 * Montant d'une durée en centièmes d'heure, en centimes (D-044, D-046) :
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

/** Un terme du montant : minutes payées d'un code, au coefficient de ce code. */
export interface TermeMontant {
  code: CodeTarif
  minutesPayees: number
  /** Coefficient du code, en dix-millièmes entiers. */
  dixMilliemes: number
}

/** Montant d'une activité et sa répartition par code de tarif. */
export interface Montant {
  /** Montant de l'activité, en centimes, arrondi une seule fois. */
  totalCentimes: number
  /** Part de chaque terme, dans l'ordre reçu ; leur somme vaut totalCentimes. */
  parts: { code: CodeTarif; montantCentimes: number }[]
}

function verifierEntierPositif(valeur: number, libelle: string): void {
  if (!Number.isSafeInteger(valeur) || valeur < 0) {
    throw new Error(`${libelle} invalide : ${valeur} (entier positif ou nul attendu).`)
  }
}

/**
 * Calcule le montant d'une activité à partir de ses termes (un par code de
 * tarif) et du tarif de base de l'utilisateur, avec un arrondi unique.
 * Utilisé pour les natures à taux fixe (un seul code) ; les interventions et
 * les astreintes utilisent centiemesDHeure et montantDesCentiemes (D-044,
 * D-046).
 *
 * Répartition entre les codes (D-043, à valider) : chaque part reçoit
 * d'abord son montant exact tronqué au centime ; les centimes qui manquent
 * pour atteindre le total arrondi vont aux parts dont la fraction de
 * centime est la plus grande (méthode du plus fort reste ; à égalité, dans
 * l'ordre des termes). La somme des parts est ainsi toujours égale au
 * montant de l'activité.
 *
 * Exemple (tarif de base 10,00 €/h) : 40 min au coefficient 1,5 et 20 min au
 * coefficient 2 → 1000 + 666,67 = 1666,67 centimes → 16,67 € ; parts
 * 10,00 € et 6,67 €.
 */
export function calculerMontant(
  termes: readonly TermeMontant[],
  centimesParHeure: number,
): Montant {
  verifierEntierPositif(centimesParHeure, 'Tarif de base')
  const numerateurs = termes.map((terme) => {
    verifierEntierPositif(terme.minutesPayees, 'Durée')
    verifierEntierPositif(terme.dixMilliemes, 'Coefficient')
    return BigInt(terme.minutesPayees) * BigInt(centimesParHeure) * BigInt(terme.dixMilliemes)
  })

  // Somme exacte, puis arrondi unique au centime, demi vers le haut :
  // ⌊(N + D/2) / D⌋ pour N ≥ 0.
  const somme = numerateurs.reduce((total, numerateur) => total + numerateur, 0n)
  const total = (somme + DEMI_DENOMINATEUR) / DENOMINATEUR

  // Répartition au plus fort reste.
  const parts = numerateurs.map((numerateur) => numerateur / DENOMINATEUR)
  let manquants = total - parts.reduce((s, part) => s + part, 0n)
  const ordre = numerateurs
    .map((numerateur, index) => ({ index, reste: numerateur % DENOMINATEUR }))
    .toSorted((a, b) => (a.reste === b.reste ? a.index - b.index : a.reste > b.reste ? -1 : 1))
  for (const { index } of ordre) {
    if (manquants <= 0n) break
    parts[index] += 1n
    manquants -= 1n
  }

  return {
    totalCentimes: Number(total),
    parts: termes.map((terme, index) => ({ code: terme.code, montantCentimes: Number(parts[index]) })),
  }
}
