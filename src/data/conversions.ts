// Passage des lignes de la base (types générés dans src/types/database.ts)
// aux types du moteur de calcul (src/engine/). Fonctions pures : ni React,
// ni appel à Supabase.

import { CODES_TARIF } from '@/engine'
import type {
  ActiviteEntree,
  CodeTarif,
  CodeTarifFixe,
  Coefficient,
  HistoriqueGrade,
  Nature,
  TarifBase,
  Tarifs,
} from '@/engine'
import type { Database } from '@/types/database'

type Tables = Database['public']['Tables']
export type LigneActivite = Tables['activities']['Row']
export type LigneNature = Tables['activity_types']['Row']
export type LigneGrade = Tables['grades']['Row']
export type LigneTarifBase = Tables['grade_base_rates']['Row']
export type LigneCoefficient = Tables['tarif_coefficients']['Row']
export type LigneHistoriqueGrade = Tables['user_grade_history']['Row']
export type LigneCaserne = Tables['casernes']['Row']

// Écart toléré entre « valeur × 10^n » et l'entier le plus proche. Les nombres
// à virgule ne sont pas exacts en JavaScript (12,34 × 100 donne 1233,9999…) :
// en dessous de cette tolérance, l'écart est une imprécision de calcul et non
// une vraie décimale de plus.
const TOLERANCE = 1e-6

/**
 * Convertit un nombre décimal positif ou nul en entier, en unités de
 * 1 / facteur (facteur 100 : centimes ; 10 000 : dix-millièmes). Une valeur
 * négative, non numérique ou trop précise lève une erreur.
 */
function versEntier(valeur: number, facteur: number, libelle: string, decimales: number): number {
  if (!Number.isFinite(valeur) || valeur < 0) {
    throw new Error(`${libelle} invalide : ${valeur}.`)
  }
  const entier = Math.round(valeur * facteur)
  if (Math.abs(valeur * facteur - entier) > TOLERANCE) {
    throw new Error(`${libelle} à plus de ${decimales} décimales : ${valeur}.`)
  }
  return entier
}

/**
 * Convertit un montant horaire en euros (2 décimales au plus, colonne
 * `montant_horaire`) en centimes entiers, unité du moteur (D-012).
 */
export function montantEnCentimes(montantHoraire: number): number {
  return versEntier(montantHoraire, 100, 'Montant horaire', 2)
}

/**
 * Convertit un coefficient (4 décimales au plus, colonne `coefficient`) en
 * dix-millièmes entiers, unité du moteur (D-043) : 1,5 → 15 000 ; 0,09 → 900.
 */
export function coefficientEnDixMilliemes(coefficient: number): number {
  return versEntier(coefficient, 10_000, 'Coefficient', 4)
}

/** Codes de tarif d'une nature à taux fixe, dans l'ordre des listes (D-041). */
export const CODES_TARIF_FIXE: readonly CodeTarifFixe[] = ['A', 'B', 'C', 'D']

/** Vrai si le texte est un code de tarif (A, B, C, D, ASTREINTE). */
export function estCodeTarif(code: string): code is CodeTarif {
  return (CODES_TARIF as readonly string[]).includes(code)
}

/** Vrai si le texte est un code de tarif de nature à taux fixe (A, B, C, D). */
export function estCodeTarifFixe(code: string): code is CodeTarifFixe {
  return (CODES_TARIF_FIXE as readonly string[]).includes(code)
}

/**
 * Nature d'activité : l'indicateur d'astreinte sert à la déduction ; les
 * indicateurs et le code de tarif donnent le mode de calcul (D-041). Un code
 * inconnu (la base l'interdit déjà) lève une erreur.
 */
export function versNature(ligne: LigneNature): Nature {
  const code = ligne.code_tarif
  if (code !== null && !estCodeTarifFixe(code)) {
    throw new Error(`Nature ${ligne.id} : code de tarif invalide (${code}).`)
  }
  return {
    id: ligne.id,
    estAstreinte: ligne.est_astreinte,
    estIntervention: ligne.est_intervention,
    codeTarif: code,
  }
}

/** Activité : les instants (timestamptz, texte ISO avec fuseau) deviennent des `Date`. */
export function versActivite(ligne: LigneActivite): ActiviteEntree {
  return {
    id: ligne.id,
    natureId: ligne.activity_type_id,
    debut: new Date(ligne.debut),
    fin: new Date(ligne.fin),
  }
}

/** Historique de grade : la date d'effet reste au format AAAA-MM-JJ. */
export function versHistoriqueGrade(ligne: LigneHistoriqueGrade): HistoriqueGrade {
  return { gradeId: ligne.grade_id, dateEffet: ligne.date_effet }
}

/** Tarif de base : euros → centimes entiers, date d'effet inchangée. */
export function versTarifBase(ligne: LigneTarifBase): TarifBase {
  return {
    gradeId: ligne.grade_id,
    centimesParHeure: montantEnCentimes(ligne.montant_horaire),
    dateEffet: ligne.date_effet,
  }
}

/** Coefficient : décimal → dix-millièmes entiers ; un code inconnu lève une erreur. */
export function versCoefficient(ligne: LigneCoefficient): Coefficient {
  if (!estCodeTarif(ligne.code)) {
    throw new Error(`Coefficient ${ligne.id} : code de tarif invalide (${ligne.code}).`)
  }
  return {
    code: ligne.code,
    dixMilliemes: coefficientEnDixMilliemes(ligne.coefficient),
    dateEffet: ligne.date_effet,
  }
}

/** Tarifs du référentiel, sous la forme attendue par le moteur. */
export function versTarifs(
  tarifsBase: readonly LigneTarifBase[],
  coefficients: readonly LigneCoefficient[],
): Tarifs {
  return {
    tarifsBase: tarifsBase.map(versTarifBase),
    coefficients: coefficients.map(versCoefficient),
  }
}

/**
 * Administrateur : rôle `admin` ET compte actif, même règle que la fonction
 * is_admin() de la base. Ne sert qu'à adapter l'interface (menu
 * « Administration ») : la protection est assurée par la RLS.
 */
export function estAdministrateur(profil: { role: string; actif: boolean }): boolean {
  return profil.role === 'admin' && profil.actif
}
