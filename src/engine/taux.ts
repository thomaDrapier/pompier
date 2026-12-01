// Résolution du tarif de base et des coefficients applicables à une activité
// (cahier des charges 3.5, D-040, D-041).
//
// Aucun montant ni coefficient n'est écrit dans ce fichier : les tarifs de
// base, les coefficients et l'historique des grades sont toujours passés en
// paramètre et viennent du référentiel unique.

import { TZDate } from '@date-fns/tz'
import { format } from 'date-fns'
import type { CodeTarif, Coefficient, HistoriqueGrade, TarifBase, Tarifs } from './types'

const FUSEAU = 'Europe/Paris'

/**
 * Date calendaire d'un instant en Europe/Paris, au format AAAA-MM-JJ.
 *
 * C'est la date de référence pour choisir le grade, le tarif de base et les
 * coefficients. Elle ne dépend
 * ni du fuseau de l'appareil ni de l'UTC : le 01/01 à 00:30 à Paris est bien
 * le 1er janvier, alors qu'il est encore 23:30 le 31/12 en UTC.
 */
export function dateParis(instant: Date): string {
  return format(new TZDate(instant.getTime(), FUSEAU), 'yyyy-MM-dd')
}

/** Toute ligne datée : historique de grade, tarif de base, coefficient… */
export interface LigneDatee {
  /** Date d'effet au format AAAA-MM-JJ (date calendaire, Europe/Paris). */
  dateEffet: string
}

/**
 * Ligne en vigueur à une date : celle dont la date d'effet est la plus récente
 * parmi celles antérieures ou égales à la date. Renvoie null si aucune ligne
 * n'est en vigueur (toutes sont futures, ou la liste est vide).
 *
 * C'est la règle unique du moteur pour le grade (historique) comme pour les
 * tarifs de base et les coefficients (référentiel) : une nouvelle ligne
 * n'écrase jamais l'ancienne, elle s'applique à partir de sa date d'effet.
 *
 * Les dates AAAA-MM-JJ se comparent directement comme du texte.
 */
export function ligneEnVigueur<T extends LigneDatee>(lignes: readonly T[], date: string): T | null {
  let retenue: T | null = null
  for (const ligne of lignes) {
    if (ligne.dateEffet <= date && (retenue === null || ligne.dateEffet >= retenue.dateEffet)) {
      retenue = ligne
    }
  }
  return retenue
}

/**
 * Prochaine ligne : celle dont la date d'effet est la plus proche parmi celles
 * strictement postérieures à la date. Renvoie null s'il n'y en a aucune.
 */
export function prochaineLigne<T extends LigneDatee>(lignes: readonly T[], date: string): T | null {
  let retenue: T | null = null
  for (const ligne of lignes) {
    if (ligne.dateEffet > date && (retenue === null || ligne.dateEffet < retenue.dateEffet)) {
      retenue = ligne
    }
  }
  return retenue
}

/** Statut d'une ligne datée par rapport à une date (affichage des historiques). */
export type StatutLigne = 'a_venir' | 'en_vigueur' | 'passe'

/**
 * Statut d'une ligne parmi les lignes d'une même série (l'historique de grades
 * d'un utilisateur, les tarifs de base d'un grade ou les coefficients d'un
 * code) :
 * - « à venir » : date d'effet postérieure à la date ;
 * - « en vigueur » : la ligne retenue par ligneEnVigueur ;
 * - « passé » : une ligne antérieure, remplacée depuis.
 *
 * La date d'effet est unique dans une série (D-028 pour les grades, D-041
 * pour les tarifs de base et les coefficients) : elle identifie la ligne.
 */
export function statutLigne(
  lignes: readonly LigneDatee[],
  ligne: LigneDatee,
  date: string,
): StatutLigne {
  if (ligne.dateEffet > date) {
    return 'a_venir'
  }
  const enVigueur = ligneEnVigueur(lignes, date)
  return enVigueur !== null && enVigueur.dateEffet === ligne.dateEffet ? 'en_vigueur' : 'passe'
}

/**
 * Vrai si une date d'effet est « passée » : antérieure ou égale à la date du
 * jour à Paris (spécifications des écrans, règles communes). Une telle date
 * modifie des montants déjà affichés (D-020, D-021) : l'interface demande
 * alors une confirmation.
 *
 * @param maintenant instant de référence (l'horloge est passée en paramètre
 *   pour que la fonction reste pure)
 */
export function estDateEffetPassee(dateEffet: string, maintenant: Date): boolean {
  return dateEffet <= dateParis(maintenant)
}

/**
 * Grade de l'utilisateur à une date : la ligne de l'historique en vigueur à
 * cette date (ligneEnVigueur). Renvoie null si aucun grade n'est en vigueur.
 */
export function gradeEnVigueur(
  historique: readonly HistoriqueGrade[],
  date: string,
): string | null {
  return ligneEnVigueur(historique, date)?.gradeId ?? null
}

/** Tarifs de base d'un grade, dans l'ordre reçu. */
export function tarifsDuGrade<T extends TarifBase>(tarifsBase: readonly T[], gradeId: string): T[] {
  return tarifsBase.filter((ligne) => ligne.gradeId === gradeId)
}

/** Coefficients d'un code de tarif, dans l'ordre reçu. */
export function coefficientsDuCode<T extends Coefficient>(coefficients: readonly T[], code: CodeTarif): T[] {
  return coefficients.filter((ligne) => ligne.code === code)
}

/**
 * Tarif de base (centimes par heure) d'un grade à une date : la ligne en
 * vigueur à cette date (ligneEnVigueur). Null si aucune ligne n'est en
 * vigueur. Un nouveau tarif n'écrase jamais l'ancien (D-019, D-041).
 */
export function tarifBaseEnVigueur(
  tarifsBase: readonly TarifBase[],
  gradeId: string,
  date: string,
): number | null {
  return ligneEnVigueur(tarifsDuGrade(tarifsBase, gradeId), date)?.centimesParHeure ?? null
}

/**
 * Coefficient (dix-millièmes) d'un code de tarif à une date : la ligne en
 * vigueur à cette date. Null si aucune ligne n'est en vigueur.
 */
export function coefficientEnVigueur(
  coefficients: readonly Coefficient[],
  code: CodeTarif,
  date: string,
): number | null {
  return ligneEnVigueur(coefficientsDuCode(coefficients, code), date)?.dixMilliemes ?? null
}

/** Tarif de base et coefficients résolus pour une activité. */
export interface TarifsResolus {
  /** Tarif de base du grade à la date ; null sans grade ou sans tarif de base. */
  centimesParHeure: number | null
  /** Coefficient de chaque code demandé ; null pour un code sans coefficient à la date. */
  coefficients: Map<CodeTarif, number | null>
}

/**
 * Résolution à la date de début de l'activité (3.5, D-040, D-021) :
 * 1. date de référence = date calendaire du début, en Europe/Paris ;
 * 2. grade de l'utilisateur à cette date ;
 * 3. tarif de base de ce grade en vigueur à cette date ;
 * 4. coefficient de chaque code nécessaire en vigueur à cette date.
 * C'est l'appelant qui en déduit le « taux manquant » (aucun grade, aucun
 * tarif de base, ou un coefficient manquant).
 *
 * @param codes codes de tarif nécessaires au calcul de l'activité
 */
export function resoudreTarifs(
  debut: Date,
  codes: readonly CodeTarif[],
  historique: readonly HistoriqueGrade[],
  tarifs: Tarifs,
): TarifsResolus {
  const date = dateParis(debut)
  const gradeId = gradeEnVigueur(historique, date)
  return {
    centimesParHeure: gradeId === null ? null : tarifBaseEnVigueur(tarifs.tarifsBase, gradeId, date),
    coefficients: new Map(
      codes.map((code) => [code, coefficientEnVigueur(tarifs.coefficients, code, date)]),
    ),
  }
}
