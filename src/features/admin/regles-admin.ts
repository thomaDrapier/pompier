// Contrôles des formulaires de l'administration (grades, natures, casernes),
// et lectures de champ communes aux autres formulaires (profil, grille de
// taux : src/features/admin/regles-grille.ts).
// Fonctions pures : elles lisent les champs tels que saisis (texte) et
// renvoient soit une saisie valide, prête à envoyer à la base, soit les
// erreurs de chaque champ. Les contrôles de la base (doublons, verrous du
// mode de calcul…) restent la référence : ceux-ci évitent seulement un
// aller-retour pour une erreur évidente. Exception : le code de tarif d'une
// nature à taux fixe n'est exigé que par l'interface (D-054).

import type { CodeTarifFixe } from '@/engine'
import { estCodeTarifFixe } from '@/data/conversions'
import type { SaisieCaserne, SaisieGrade, SaisieNature } from '@/data/requetes-referentiel'

export const MESSAGE_CHAMP_OBLIGATOIRE = 'Ce champ est obligatoire.'
export const MESSAGE_ORDRE_ENTIER = 'L’ordre doit être un nombre entier.'
export const MESSAGE_DATE_INVALIDE = 'La date d’effet n’est pas valide.'
/** D-054 : code de tarif obligatoire pour une nature à taux fixe (spécifications 6.3). */
export const MESSAGE_CODE_TARIF_OBLIGATOIRE = 'Choisissez un code de tarif.'

// Bornes d'une colonne « int » de PostgreSQL (ordre des grades et des natures).
const ORDRE_MIN = -2_147_483_648
const ORDRE_MAX = 2_147_483_647

/** Résultat de la lecture d'un champ : une valeur, ou un message d'erreur. */
export type Lecture<T> = { valeur: T; erreur: null } | { valeur: null; erreur: string }

export function ok<T>(valeur: T): Lecture<T> {
  return { valeur, erreur: null }
}

export function echec<T>(erreur: string): Lecture<T> {
  return { valeur: null, erreur }
}

/**
 * Texte obligatoire (libellé, code) : les espaces de début et de fin sont
 * retirés ; un texte vide ou fait d'espaces est refusé.
 */
export function lireTexte(texte: string): Lecture<string> {
  const nettoye = texte.trim()
  return nettoye === '' ? echec(MESSAGE_CHAMP_OBLIGATOIRE) : ok(nettoye)
}

/** Ordre d'affichage : nombre entier obligatoire (« 3 », « -1 » ; pas « 2,5 »). */
export function lireOrdre(texte: string): Lecture<number> {
  const nettoye = texte.trim()
  if (nettoye === '') return echec(MESSAGE_CHAMP_OBLIGATOIRE)
  if (!/^-?\d+$/.test(nettoye)) return echec(MESSAGE_ORDRE_ENTIER)
  const ordre = Number(nettoye)
  if (ordre < ORDRE_MIN || ordre > ORDRE_MAX) return echec(MESSAGE_ORDRE_ENTIER)
  return ok(ordre)
}

/** Date d'effet AAAA-MM-JJ (valeur d'un champ date natif), existante au calendrier. */
export function lireDateEffet(texte: string): Lecture<string> {
  const nettoye = texte.trim()
  if (nettoye === '') return echec(MESSAGE_CHAMP_OBLIGATOIRE)
  const morceaux = /^(\d{4})-(\d{2})-(\d{2})$/.exec(nettoye)
  if (morceaux === null) return echec(MESSAGE_DATE_INVALIDE)
  const [annee, mois, jour] = morceaux.slice(1).map(Number)
  const date = new Date(Date.UTC(annee, mois - 1, jour))
  // Une date inexistante (31/02) est reportée par le calendrier : refusée.
  if (date.toISOString().slice(0, 10) !== nettoye) return echec(MESSAGE_DATE_INVALIDE)
  return ok(nettoye)
}

/** Résultat de la lecture d'un formulaire : la saisie valide, ou les erreurs par champ. */
export interface LectureFormulaire<S, C extends string> {
  saisie: S | null
  erreurs: Partial<Record<C, string>>
}

/** Réunit les lectures des champs d'un formulaire. */
export function reunir<C extends string, S>(
  lectures: { [K in C]: Lecture<unknown> },
  construire: () => S,
): LectureFormulaire<S, C> {
  const erreurs: Partial<Record<C, string>> = {}
  for (const champ of Object.keys(lectures) as C[]) {
    const erreur = lectures[champ].erreur
    if (erreur !== null) erreurs[champ] = erreur
  }
  return { saisie: Object.keys(erreurs).length === 0 ? construire() : null, erreurs }
}

// ---- Grades -----------------------------------------------------------------

export interface ChampsGrade {
  libelle: string
  ordre: string
}

export type ChampGrade = keyof ChampsGrade

export function lireSaisieGrade(champs: ChampsGrade): LectureFormulaire<SaisieGrade, ChampGrade> {
  const libelle = lireTexte(champs.libelle)
  const ordre = lireOrdre(champs.ordre)
  return reunir({ libelle, ordre }, () => ({
    libelle: libelle.valeur as string,
    ordre: ordre.valeur as number,
  }))
}

// ---- Natures ----------------------------------------------------------------

export interface ChampsNature {
  libelle: string
  code: string
  ordre: string
  /** Exclusif de estIntervention (D-032). */
  estAstreinte: boolean
  estIntervention: boolean
  /** Code de tarif choisi (A, B, C ou D) ; '' : aucun (D-041, D-054). */
  codeTarif: string
}

export type ChampNature = 'libelle' | 'code' | 'ordre' | 'codeTarif'

/**
 * Lit le formulaire d'une nature.
 *
 * Mode de calcul modifiable (création, ou nature qu'aucune activité n'utilise,
 * D-050) : une nature à taux fixe (aucune des deux cases cochée) exige un code
 * de tarif (D-054) ; une astreinte ou une intervention est enregistrée sans
 * code (D-041).
 *
 * Mode de calcul verrouillé (nature utilisée) : le code de tarif n'est ni
 * exigé ni envoyé, la base conserve la valeur enregistrée ; une nature à taux
 * fixe sans code reste en « taux manquant » et son libellé, son code et son
 * ordre restent modifiables (D-054).
 */
export function lireSaisieNature(
  champs: ChampsNature,
  modeCalculModifiable: boolean,
): LectureFormulaire<SaisieNature, ChampNature> {
  const libelle = lireTexte(champs.libelle)
  const code = lireTexte(champs.code)
  const ordre = lireOrdre(champs.ordre)
  const tauxFixe = !champs.estAstreinte && !champs.estIntervention
  // undefined : rien n'est envoyé ; null : effacé (astreinte, intervention).
  let codeTarif: Lecture<CodeTarifFixe | null | undefined>
  if (!modeCalculModifiable) codeTarif = ok(undefined)
  else if (!tauxFixe) codeTarif = ok(null)
  else if (estCodeTarifFixe(champs.codeTarif)) codeTarif = ok(champs.codeTarif)
  else codeTarif = echec(MESSAGE_CODE_TARIF_OBLIGATOIRE)
  return reunir({ libelle, code, ordre, codeTarif }, () => ({
    libelle: libelle.valeur as string,
    code: code.valeur as string,
    ordre: ordre.valeur as number,
    estAstreinte: champs.estAstreinte,
    estIntervention: champs.estIntervention,
    ...(codeTarif.valeur === undefined ? {} : { codeTarif: codeTarif.valeur }),
  }))
}

/**
 * Mode de calcul d'une nature, pour la liste (spécifications 6.3) :
 * « Astreinte », « Intervention » ou « Taux fixe · <code> ». Une nature à taux
 * fixe sans code de tarif (antérieure à D-054) est une anomalie : ses
 * activités sont en « taux manquant ».
 */
export function texteModeCalcul(nature: {
  est_astreinte: boolean
  est_intervention: boolean
  code_tarif: string | null
}): { texte: string; anomalie: boolean } {
  if (nature.est_astreinte) return { texte: 'Astreinte', anomalie: false }
  if (nature.est_intervention) return { texte: 'Intervention', anomalie: false }
  if (nature.code_tarif === null) {
    return { texte: 'Taux fixe · code de tarif manquant', anomalie: true }
  }
  return { texte: `Taux fixe · ${nature.code_tarif}`, anomalie: false }
}

// ---- Casernes (D-057) : mêmes champs et mêmes règles que les grades -----------

export type ChampsCaserne = ChampsGrade
export type ChampCaserne = ChampGrade

export function lireSaisieCaserne(
  champs: ChampsCaserne,
): LectureFormulaire<SaisieCaserne, ChampCaserne> {
  return lireSaisieGrade(champs)
}
