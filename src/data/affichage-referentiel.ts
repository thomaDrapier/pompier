// Fonctions pures pour l'affichage des historiques datés : historique de
// grades (écran Profil, spécifications des écrans v1.4, section 5), tarifs de
// base et coefficients (Grille de taux, section 6.4, D-041).
//
// Aucune règle n'est réécrite ici : le choix de la ligne en vigueur, de la
// prochaine ligne et du statut vient du moteur de calcul (src/engine/taux.ts),
// le même qui choisit le grade, le tarif de base et les coefficients des
// activités. Ce fichier ne fait que passer des lignes de la base aux types du
// moteur, et retour.

import { dateParis, estDateEffetPassee, ligneEnVigueur, prochaineLigne, statutLigne } from '@/engine'
import type { StatutLigne } from '@/engine'
import type { LigneHistoriqueGrade } from '@/data/conversions'

// Date du jour à Paris (dateParis) et date d'effet « passée »
// (estDateEffetPassee) : fonctions du moteur, réexportées pour les écrans.
export { dateParis, estDateEffetPassee }
export type { StatutLigne } from '@/engine'

/** Une ligne de la base, accompagnée de sa date d'effet au format du moteur. */
interface Datee<T> {
  dateEffet: string
  ligne: T
}

function dater<T extends { date_effet: string }>(lignes: readonly T[]): Datee<T>[] {
  return lignes.map((ligne) => ({ dateEffet: ligne.date_effet, ligne }))
}

/** Une ligne d'historique (grade de l'utilisateur, tarif de base, coefficient) et son statut. */
export interface LigneAvecStatut<T> {
  ligne: T
  /** « à venir », « en vigueur » ou « passé ». */
  statut: StatutLigne
}

/**
 * Lignes d'une même série (historique de grades d'un utilisateur, tarifs de
 * base d'un grade, coefficients d'un code), de la plus récente à la plus
 * ancienne, avec leur statut à la date donnée.
 */
export function avecStatut<T extends { date_effet: string }>(
  lignes: readonly T[],
  date: string,
): LigneAvecStatut<T>[] {
  const datees = dater(lignes)
  return datees
    .toSorted((a, b) => (a.dateEffet < b.dateEffet ? 1 : a.dateEffet > b.dateEffet ? -1 : 0))
    .map((datee) => ({ ligne: datee.ligne, statut: statutLigne(datees, datee, date) }))
}

/**
 * Ligne en vigueur à une date et prochaine ligne (date d'effet postérieure la
 * plus proche) d'une même série : tarifs de base d'un grade, coefficients d'un
 * code. Null quand il n'y en a pas (« Aucun tarif », pas de prochain tarif).
 */
export function enVigueurEtProchaine<T extends { date_effet: string }>(
  lignes: readonly T[],
  date: string,
): { enVigueur: T | null; prochaine: T | null } {
  const datees = dater(lignes)
  return {
    enVigueur: ligneEnVigueur(datees, date)?.ligne ?? null,
    prochaine: prochaineLigne(datees, date)?.ligne ?? null,
  }
}

/**
 * Ligne de l'historique de grades en vigueur à une date : le grade actuel si
 * la date est celle du jour. Null si aucun grade n'est renseigné à cette date
 * (les activités sont alors en « taux manquant »).
 */
export function gradeALaDate(
  historique: readonly LigneHistoriqueGrade[],
  date: string,
): LigneHistoriqueGrade | null {
  return ligneEnVigueur(dater(historique), date)?.ligne ?? null
}

/**
 * Date à citer dans la confirmation d'une date d'effet passée (D-020, D-021),
 * ou null s'il n'en faut pas.
 *
 * - Nouvelle ligne (`ancienne` null) : confirmation si la date d'effet est
 *   passée (la date du jour comprise).
 * - Correction : confirmation si l'ancienne OU la nouvelle date d'effet est
 *   passée. La date citée est la plus ancienne des dates passées : c'est à
 *   partir d'elle que les montants changent. (Une date future ne modifie aucun
 *   montant déjà affiché.)
 * - Suppression (`nouvelle` null) : confirmation si la date de la ligne
 *   supprimée est passée.
 *
 * @param maintenant instant de référence (l'horloge est passée en paramètre)
 */
export function dateAConfirmer(
  ancienne: string | null,
  nouvelle: string | null,
  maintenant: Date,
): string | null {
  const passees = [ancienne, nouvelle].filter(
    (date): date is string => date !== null && estDateEffetPassee(date, maintenant),
  )
  if (passees.length === 0) return null
  return passees.reduce((plusAncienne, date) => (date < plusAncienne ? date : plusAncienne))
}
