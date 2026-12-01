// Fonctions pures pour l'affichage des historiques datés : historique de
// grades (spécifications des écrans v1.2, section 5) et, avec les écrans v1.4,
// tarifs de base et coefficients (D-041). Les fonctions propres à l'ancienne
// grille de taux ont été retirées avec elle.
//
// Aucune règle n'est réécrite ici : le choix de la ligne en vigueur, de la
// prochaine ligne et du statut vient du moteur de calcul (src/engine/taux.ts),
// le même qui choisit le grade, le tarif de base et les coefficients des
// activités. Ce fichier ne fait que passer des lignes de la base aux types du
// moteur, et retour.

import { ligneEnVigueur, statutLigne } from '@/engine'
import type { StatutLigne } from '@/engine'
import type { LigneHistoriqueGrade } from '@/data/conversions'

// Date du jour à Paris (dateParis) et date d'effet « passée »
// (estDateEffetPassee) : fonctions du moteur, réexportées pour les écrans.
export { dateParis, estDateEffetPassee } from '@/engine'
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
  /**
   * « à venir », « en vigueur » ou « passé ». Pour l'historique de grades,
   * l'écran affiche « Actuel » pour « en vigueur » (spécifications 5.1).
   */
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
