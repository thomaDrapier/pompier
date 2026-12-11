// Règles de l'écran Profil (spécifications des écrans v1.4, section 5) :
// textes, contrôle des formulaires (identité, changement et correction de
// grade), dernier changement de grade et taux d'indemnisation. Fonctions
// pures : l'horloge et les données sont passées en paramètre.

import { enVigueurEtProchaine, gradeALaDate } from '@/data/affichage-referentiel'
import type {
  LigneCaserne,
  LigneGrade,
  LigneHistoriqueGrade,
  LigneTarifBase,
} from '@/data/conversions'
import { ErreurDoublon } from '@/data/erreurs'
import type { SaisieHistoriqueGrade, SaisieIdentite } from '@/data/requetes-referentiel'
import {
  MESSAGE_CHAMP_OBLIGATOIRE,
  echec,
  lireDateEffet,
  lireTexte,
  ok,
  reunir,
} from '@/features/admin/regles-admin'
import type { Lecture, LectureFormulaire } from '@/features/admin/regles-admin'
import { formaterJour } from '@/lib/formats'
import { MESSAGES_COMMUNS } from '@/lib/messages'

export const MESSAGES_PROFIL = {
  profilEnregistre: 'Profil enregistré',
  profilIncomplet: 'Complétez votre profil.',
  nonRenseigne: 'Non renseigné',
  /** Longueur maximale du prénom et du nom (formulation non spécifiée, D-058). */
  texteTropLong: 'Ce champ ne doit pas dépasser 100 caractères.',
  aucunGrade: 'Aucun grade renseigné : vos montants ne peuvent pas être calculés.',
  gradeEnregistre: 'Grade enregistré',
  gradeCorrige: 'Grade corrigé',
  /** D-056 : avertissement affiché à l'ouverture de « Corriger ». */
  avertissementCorrection:
    'N’utilisez cette option que si vous vous êtes trompé en saisissant votre grade. Pour une promotion, utilisez « Changer de grade ».',
  nonDisponible: 'Non disponible',
  lienEnvoye: 'Un lien de réinitialisation vous a été envoyé par e-mail.',
  lienHorsLigne: 'Pas de connexion réseau : le lien ne peut pas être envoyé.',
  lienEchec: 'L’envoi du lien a échoué. Vérifiez votre connexion et réessayez.',
} as const

// ---- Identité (5.1, D-057) ----------------------------------------------------

/** Longueur maximale du prénom et du nom, comme la contrainte de la base. */
export const LONGUEUR_MAX_IDENTITE = 100

/**
 * Prénom ou nom : obligatoire, espaces de début et de fin retirés,
 * 100 caractères au plus. Les caractères sont comptés comme dans la base
 * (char_length) : un caractère accentué ou un emoji compte pour un.
 */
export function lirePrenomOuNom(texte: string): Lecture<string> {
  const lecture = lireTexte(texte)
  if (lecture.erreur !== null) return lecture
  if (Array.from(lecture.valeur).length > LONGUEUR_MAX_IDENTITE) {
    return echec(MESSAGES_PROFIL.texteTropLong)
  }
  return lecture
}

export interface ChampsIdentite {
  prenom: string
  nom: string
  /** Identifiant de la caserne choisie ; '' : aucune. */
  caserneId: string
}

export type ChampIdentite = keyof ChampsIdentite

/** Prénom, nom et caserne, tous obligatoires à l'enregistrement (D-057). */
export function lireSaisieIdentite(
  champs: ChampsIdentite,
): LectureFormulaire<SaisieIdentite, ChampIdentite> {
  const prenom = lirePrenomOuNom(champs.prenom)
  const nom = lirePrenomOuNom(champs.nom)
  const caserneId: Lecture<string> =
    champs.caserneId === '' ? echec(MESSAGE_CHAMP_OBLIGATOIRE) : ok(champs.caserneId)
  return reunir({ prenom, nom, caserneId }, () => ({
    prenom: prenom.valeur as string,
    nom: nom.valeur as string,
    caserneId: caserneId.valeur as string,
  }))
}

/** Vrai tant que le prénom, le nom ou la caserne manque (« Complétez votre profil. »). */
export function profilIncomplet(identite: {
  prenom: string | null
  nom: string | null
  caserneId: string | null
}): boolean {
  const vide = (texte: string | null) => texte === null || texte.trim() === ''
  return vide(identite.prenom) || vide(identite.nom) || identite.caserneId === null
}

/**
 * Éléments proposés dans une liste du profil (casernes, grades) : les actifs,
 * plus l'élément déjà choisi s'il a été archivé (il peut être conservé,
 * D-018). L'ordre de la liste reçue est gardé.
 */
export function elementsProposes<T extends { id: string; actif: boolean }>(
  elements: readonly T[],
  idConserve: string | null,
): T[] {
  return elements.filter((element) => element.actif || element.id === idConserve)
}

/** Libellé d'une caserne dans une liste ; une caserne archivée est signalée. */
export function libelleCaserne(caserne: LigneCaserne): string {
  return caserne.actif ? caserne.libelle : `${caserne.libelle} (Archivée)`
}

/** Libellé d'un grade dans une liste ; un grade archivé est signalé. */
export function libelleGrade(grade: LigneGrade): string {
  return grade.actif ? grade.libelle : `${grade.libelle} (Archivé)`
}

// ---- Mon grade (5.2, D-056) ---------------------------------------------------

/** Lignes de l'historique par date d'effet croissante (une seule par date, D-028). */
function parDateCroissante(historique: readonly LigneHistoriqueGrade[]): LigneHistoriqueGrade[] {
  return historique.toSorted((a, b) =>
    a.date_effet < b.date_effet ? -1 : a.date_effet > b.date_effet ? 1 : 0,
  )
}

/**
 * Dernier changement de grade : la ligne de date d'effet la plus récente, en
 * cours ou programmée. C'est la seule que « Corriger » modifie (D-056). Null
 * si aucun grade n'est renseigné.
 */
export function dernierChangement(
  historique: readonly LigneHistoriqueGrade[],
): LigneHistoriqueGrade | null {
  return parDateCroissante(historique).at(-1) ?? null
}

/**
 * Changement qui précède le dernier : la date d'une correction doit lui être
 * postérieure (D-056). Null si le dernier changement est le seul.
 */
export function changementPrecedent(
  historique: readonly LigneHistoriqueGrade[],
): LigneHistoriqueGrade | null {
  return parDateCroissante(historique).at(-2) ?? null
}

/**
 * Changements programmés : lignes de date d'effet postérieure à la date du
 * jour, de la plus proche à la plus lointaine (en pratique, une au plus).
 */
export function changementsProgrammes(
  historique: readonly LigneHistoriqueGrade[],
  aujourdhui: string,
): LigneHistoriqueGrade[] {
  return parDateCroissante(historique).filter((ligne) => ligne.date_effet > aujourdhui)
}

/** « La date doit être postérieure au JJ/MM/AAAA. » (spécifications 5.2) */
export function messageDatePosterieure(date: string): string {
  return `La date doit être postérieure au ${formaterJour(date)}.`
}

export interface ChampsGradeProfil {
  gradeId: string
  dateEffet: string
}

export type ChampGradeProfil = keyof ChampsGradeProfil

/**
 * Formulaire « Changer de grade » ou « Corriger » : grade et date d'effet
 * obligatoires, date existante au calendrier et strictement postérieure à
 * `apres` (date du dernier changement pour un changement, du changement
 * précédent pour une correction ; null : aucune borne).
 */
export function lireSaisieGradeProfil(
  champs: ChampsGradeProfil,
  apres: string | null,
): LectureFormulaire<SaisieHistoriqueGrade, ChampGradeProfil> {
  const gradeId: Lecture<string> =
    champs.gradeId === '' ? echec(MESSAGE_CHAMP_OBLIGATOIRE) : ok(champs.gradeId)
  let dateEffet = lireDateEffet(champs.dateEffet)
  if (dateEffet.valeur !== null && apres !== null && dateEffet.valeur <= apres) {
    dateEffet = echec(messageDatePosterieure(apres))
  }
  return reunir({ gradeId, dateEffet }, () => ({
    gradeId: gradeId.valeur as string,
    dateEffet: dateEffet.valeur as string,
  }))
}

/** D-021 : confirmation d'une date d'effet passée dans l'historique de grades. */
export function messageRecalcul(date: string): string {
  return `Les montants de vos activités à partir du ${formaterJour(date)} seront recalculés.`
}

/**
 * Message d'une erreur d'écriture de l'historique : doublon de date d'effet
 * (D-028, message de la spécification), sinon message générique ; la saisie
 * est conservée par l'écran.
 */
export function messageErreurHistorique(erreur: unknown): string {
  if (erreur instanceof ErreurDoublon) return erreur.message
  return MESSAGES_COMMUNS.erreurServeur
}

// ---- Taux d'indemnisation (5.3, D-057) ----------------------------------------

/**
 * Taux d'indemnisation : tarif de base horaire du grade actuel, en vigueur à
 * la date du jour (D-041). Null sans grade actuel ou sans tarif à cette date
 * (« Non disponible »). Aucun coefficient n'intervient : l'agent ne voit
 * aucun taux par type d'activité (D-057).
 */
export function tauxIndemnisation(
  historique: readonly LigneHistoriqueGrade[],
  tarifsBase: readonly LigneTarifBase[],
  aujourdhui: string,
): LigneTarifBase | null {
  const grade = gradeALaDate(historique, aujourdhui)
  if (grade === null) return null
  const tarifsDuGrade = tarifsBase.filter((tarif) => tarif.grade_id === grade.grade_id)
  return enVigueurEtProchaine(tarifsDuGrade, aujourdhui).enVigueur
}
