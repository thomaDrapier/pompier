// Lectures et écritures du référentiel (grades, natures, tarifs de base,
// coefficients, casernes), de l'historique de grades de l'utilisateur
// connecté et de son profil (identité et caserne, D-057).
// Aucune dépendance à React : ces fonctions sont appelées par les hooks.
//
// Les écritures du référentiel sont réservées à l'administrateur : la Row
// Level Security les refuse pour tout autre utilisateur, quel que soit
// l'écran. Les contraintes (doublons, valeur négative, code de tarif, verrous
// du mode de calcul, suppression d'un élément déjà utilisé) sont contrôlées
// par la base et traduites en erreurs typées (src/data/erreurs.ts).

import type { CodeTarif, CodeTarifFixe } from '@/engine'
import type {
  LigneCaserne,
  LigneCoefficient,
  LigneGrade,
  LigneHistoriqueGrade,
  LigneNature,
  LigneTarifBase,
} from '@/data/conversions'
import { estAdministrateur } from '@/data/conversions'
import { traduireErreur, traduireErreurSuppression } from '@/data/erreurs'
import { supabase } from '@/lib/supabase'

// ---------------------------------------------------------------------------
// Grades
// ---------------------------------------------------------------------------

/** Champs saisis pour un grade (libellé unique sans distinction de casse, D-024). */
export interface SaisieGrade {
  libelle: string
  ordre: number
}

/** Tous les grades : actifs d'abord, puis archivés, chacun par ordre hiérarchique. */
export async function lireGrades(): Promise<LigneGrade[]> {
  const { data, error } = await supabase
    .from('grades')
    .select('*')
    .order('actif', { ascending: false })
    .order('ordre')
    .order('libelle')
  if (error) throw traduireErreur(error)
  return data
}

/** Crée un grade, actif dès sa création. */
export async function creerGrade(saisie: SaisieGrade): Promise<LigneGrade> {
  const { data, error } = await supabase
    .from('grades')
    .insert({ libelle: saisie.libelle, ordre: saisie.ordre })
    .select('*')
    .single()
  if (error) throw traduireErreur(error)
  return data
}

/** Modifie le libellé et l'ordre d'un grade (à tout moment). */
export async function modifierGrade(id: string, saisie: SaisieGrade): Promise<LigneGrade> {
  const { data, error } = await supabase
    .from('grades')
    .update({ libelle: saisie.libelle, ordre: saisie.ordre })
    .eq('id', id)
    .select('*')
    .single()
  if (error) throw traduireErreur(error)
  return data
}

/** Archive (actif = false) ou réactive (actif = true) un grade, sans effet sur le calcul (D-018). */
export async function changerActifGrade(id: string, actif: boolean): Promise<LigneGrade> {
  const { data, error } = await supabase
    .from('grades')
    .update({ actif })
    .eq('id', id)
    .select('*')
    .single()
  if (error) throw traduireErreur(error)
  return data
}

/** Supprime un grade ; ErreurDejaServi s'il a déjà servi (tarif de base ou historique de grade, D-018). */
export async function supprimerGrade(id: string): Promise<void> {
  const { error } = await supabase.from('grades').delete().eq('id', id)
  if (error) throw traduireErreurSuppression(error)
}

// ---------------------------------------------------------------------------
// Natures d'activité
// ---------------------------------------------------------------------------

/** Champs saisis pour une nature (libellé et code uniques sans distinction de casse). */
export interface SaisieNature {
  libelle: string
  code: string
  ordre: number
  estAstreinte: boolean
  /**
   * Nature d'intervention (D-032), modifiable à tout moment. Absent : la
   * valeur enregistrée est conservée (case ajoutée à l'écran à l'étape 3.4).
   */
  estIntervention?: boolean
  /**
   * Code de tarif d'une nature à taux fixe (D-041, obligatoire à
   * l'enregistrement d'une nature modifiable, D-054 : contrôle de l'écran).
   * Absent : la valeur enregistrée est conservée (nature verrouillée, D-050),
   * sauf pour une astreinte ou une intervention, qui n'ont pas de code (il est
   * alors effacé, voir champCodeTarif).
   */
  codeTarif?: CodeTarifFixe | null
}

/**
 * Valeur de `code_tarif` à écrire pour une saisie de nature (D-041) :
 * - une astreinte ou une intervention n'a pas de code de tarif : null ;
 * - sinon, le code saisi s'il est fourni ; absent, rien n'est écrit (la valeur
 *   enregistrée est conservée : cas d'une nature verrouillée, D-050, D-054).
 */
export function champCodeTarif(saisie: SaisieNature): { code_tarif?: CodeTarifFixe | null } {
  if (saisie.estAstreinte || saisie.estIntervention === true) return { code_tarif: null }
  return saisie.codeTarif === undefined ? {} : { code_tarif: saisie.codeTarif }
}

/** Toutes les natures : actives d'abord, puis archivées, chacune par ordre d'affichage. */
export async function lireNatures(): Promise<LigneNature[]> {
  const { data, error } = await supabase
    .from('activity_types')
    .select('*')
    .order('actif', { ascending: false })
    .order('ordre')
    .order('libelle')
  if (error) throw traduireErreur(error)
  return data
}

/** Crée une nature, active dès sa création. */
export async function creerNature(saisie: SaisieNature): Promise<LigneNature> {
  const { data, error } = await supabase
    .from('activity_types')
    .insert({
      libelle: saisie.libelle,
      code: saisie.code,
      ordre: saisie.ordre,
      est_astreinte: saisie.estAstreinte,
      ...(saisie.estIntervention === undefined ? {} : { est_intervention: saisie.estIntervention }),
      ...champCodeTarif(saisie),
    })
    .select('*')
    .single()
  if (error) throw traduireErreur(error)
  return data
}

/**
 * Modifie une nature. Libellé, code et ordre sont modifiables à tout moment
 * (D-023) ; sur une nature déjà utilisée, un changement de « est une
 * astreinte » est refusé par la base (ErreurAstreinteVerrouillee, D-022),
 * de même qu'un changement de « est une intervention » ou du code de tarif
 * (ErreurModeCalculVerrouille, D-050). Renvoyer les mêmes valeurs est
 * toujours accepté.
 */
export async function modifierNature(id: string, saisie: SaisieNature): Promise<LigneNature> {
  const { data, error } = await supabase
    .from('activity_types')
    .update({
      libelle: saisie.libelle,
      code: saisie.code,
      ordre: saisie.ordre,
      est_astreinte: saisie.estAstreinte,
      ...(saisie.estIntervention === undefined ? {} : { est_intervention: saisie.estIntervention }),
      ...champCodeTarif(saisie),
    })
    .eq('id', id)
    .select('*')
    .single()
  if (error) throw traduireErreur(error)
  return data
}

/** Archive ou réactive une nature, sans effet sur le calcul (D-018). */
export async function changerActifNature(id: string, actif: boolean): Promise<LigneNature> {
  const { data, error } = await supabase
    .from('activity_types')
    .update({ actif })
    .eq('id', id)
    .select('*')
    .single()
  if (error) throw traduireErreur(error)
  return data
}

/** Supprime une nature ; ErreurDejaServi si elle a déjà servi (activité, D-018). */
export async function supprimerNature(id: string): Promise<void> {
  const { error } = await supabase.from('activity_types').delete().eq('id', id)
  if (error) throw traduireErreurSuppression(error)
}

/**
 * Vrai si au moins une activité, de n'importe quel utilisateur, utilise la
 * nature (D-022). Réservé à l'administrateur : la base refuse tout autre
 * appelant. Ne renvoie qu'un booléen, jamais une donnée d'activité.
 */
export async function natureUtilisee(id: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('nature_utilisee', { p_activity_type_id: id })
  if (error) throw traduireErreur(error)
  return data
}

// ---------------------------------------------------------------------------
// Tarifs de base par grade (D-041)
// Une nouvelle ligne est l'action normale ; correction et suppression servent
// aux erreurs de saisie (D-019, D-020).
// ---------------------------------------------------------------------------

/** Champs saisis pour un nouveau tarif de base. */
export interface SaisieTarifBase {
  gradeId: string
  /** Euros par heure, 2 décimales au plus, positif ou nul (D-027, D-041). */
  montantHoraire: number
  /** AAAA-MM-JJ ; une seule ligne par grade et par date d'effet. */
  dateEffet: string
}

/** Correction d'une ligne de tarif de base (erreur de saisie, D-019). */
export interface CorrectionTarifBase {
  montantHoraire: number
  dateEffet: string
}

/** Tarifs de base de tous les grades, par date d'effet croissante. */
export async function lireTarifsBase(): Promise<LigneTarifBase[]> {
  const { data, error } = await supabase.from('grade_base_rates').select('*').order('date_effet')
  if (error) throw traduireErreur(error)
  return data
}

/** Ajoute un tarif de base ; ErreurDoublon ou ErreurValeurNegative en cas de refus. */
export async function creerTarifBase(saisie: SaisieTarifBase): Promise<LigneTarifBase> {
  const { data, error } = await supabase
    .from('grade_base_rates')
    .insert({
      grade_id: saisie.gradeId,
      montant_horaire: saisie.montantHoraire,
      date_effet: saisie.dateEffet,
    })
    .select('*')
    .single()
  if (error) throw traduireErreur(error)
  return data
}

/** Corrige le montant et la date d'effet d'une ligne de tarif de base (D-019). */
export async function corrigerTarifBase(
  id: string,
  correction: CorrectionTarifBase,
): Promise<LigneTarifBase> {
  const { data, error } = await supabase
    .from('grade_base_rates')
    .update({ montant_horaire: correction.montantHoraire, date_effet: correction.dateEffet })
    .eq('id', id)
    .select('*')
    .single()
  if (error) throw traduireErreur(error)
  return data
}

/** Supprime une ligne de tarif de base (D-019) : ligne précédente, ou « taux manquant ». */
export async function supprimerTarifBase(id: string): Promise<void> {
  const { error } = await supabase.from('grade_base_rates').delete().eq('id', id)
  if (error) throw traduireErreur(error)
}

// ---------------------------------------------------------------------------
// Coefficients par code de tarif (D-041)
// ---------------------------------------------------------------------------

/** Champs saisis pour un nouveau coefficient. */
export interface SaisieCoefficient {
  code: CodeTarif
  /** 4 décimales au plus, positif ou nul (D-041). */
  coefficient: number
  /** AAAA-MM-JJ ; une seule ligne par code et par date d'effet. */
  dateEffet: string
}

/** Correction d'une ligne de coefficient (erreur de saisie, D-019). */
export interface CorrectionCoefficient {
  coefficient: number
  dateEffet: string
}

/** Coefficients de tous les codes, par date d'effet croissante. */
export async function lireCoefficients(): Promise<LigneCoefficient[]> {
  const { data, error } = await supabase.from('tarif_coefficients').select('*').order('date_effet')
  if (error) throw traduireErreur(error)
  return data
}

/** Ajoute un coefficient ; ErreurDoublon, ErreurValeurNegative ou ErreurCodeTarifInvalide en cas de refus. */
export async function creerCoefficient(saisie: SaisieCoefficient): Promise<LigneCoefficient> {
  const { data, error } = await supabase
    .from('tarif_coefficients')
    .insert({ code: saisie.code, coefficient: saisie.coefficient, date_effet: saisie.dateEffet })
    .select('*')
    .single()
  if (error) throw traduireErreur(error)
  return data
}

/** Corrige le coefficient et la date d'effet d'une ligne (D-019). */
export async function corrigerCoefficient(
  id: string,
  correction: CorrectionCoefficient,
): Promise<LigneCoefficient> {
  const { data, error } = await supabase
    .from('tarif_coefficients')
    .update({ coefficient: correction.coefficient, date_effet: correction.dateEffet })
    .eq('id', id)
    .select('*')
    .single()
  if (error) throw traduireErreur(error)
  return data
}

/** Supprime une ligne de coefficient (D-019) : ligne précédente, ou « taux manquant ». */
export async function supprimerCoefficient(id: string): Promise<void> {
  const { error } = await supabase.from('tarif_coefficients').delete().eq('id', id)
  if (error) throw traduireErreur(error)
}

// ---------------------------------------------------------------------------
// Casernes (D-057)
// Sur le modèle des grades : libellé unique sans distinction de casse, ordre,
// archivage ; suppression refusée par la base si un profil utilise la caserne.
// ---------------------------------------------------------------------------

/** Champs saisis pour une caserne (libellé unique sans distinction de casse). */
export interface SaisieCaserne {
  libelle: string
  ordre: number
}

/** Toutes les casernes : actives d'abord, puis archivées, chacune par ordre. */
export async function lireCasernes(): Promise<LigneCaserne[]> {
  const { data, error } = await supabase
    .from('casernes')
    .select('*')
    .order('actif', { ascending: false })
    .order('ordre')
    .order('libelle')
  if (error) throw traduireErreur(error)
  return data
}

/** Crée une caserne, active dès sa création. */
export async function creerCaserne(saisie: SaisieCaserne): Promise<LigneCaserne> {
  const { data, error } = await supabase
    .from('casernes')
    .insert({ libelle: saisie.libelle, ordre: saisie.ordre })
    .select('*')
    .single()
  if (error) throw traduireErreur(error)
  return data
}

/** Modifie le libellé et l'ordre d'une caserne (à tout moment). */
export async function modifierCaserne(id: string, saisie: SaisieCaserne): Promise<LigneCaserne> {
  const { data, error } = await supabase
    .from('casernes')
    .update({ libelle: saisie.libelle, ordre: saisie.ordre })
    .eq('id', id)
    .select('*')
    .single()
  if (error) throw traduireErreur(error)
  return data
}

/** Archive (actif = false) ou réactive (actif = true) une caserne. */
export async function changerActifCaserne(id: string, actif: boolean): Promise<LigneCaserne> {
  const { data, error } = await supabase
    .from('casernes')
    .update({ actif })
    .eq('id', id)
    .select('*')
    .single()
  if (error) throw traduireErreur(error)
  return data
}

/** Supprime une caserne ; ErreurDejaServi si un profil l'utilise (D-018, D-057). */
export async function supprimerCaserne(id: string): Promise<void> {
  const { error } = await supabase.from('casernes').delete().eq('id', id)
  if (error) throw traduireErreurSuppression(error)
}

// ---------------------------------------------------------------------------
// Historique de grades de l'utilisateur connecté (D-017, D-056)
// La lecture est dans src/data/requetes.ts (lireHistoriqueGrades). L'écran
// Profil ajoute un changement de grade ou corrige le dernier ; l'historique
// n'est plus affiché ni supprimé ligne à ligne (D-056).
// ---------------------------------------------------------------------------

/** Champs saisis pour une ligne de l'historique de grades. */
export interface SaisieHistoriqueGrade {
  gradeId: string
  /** AAAA-MM-JJ ; une seule ligne par date d'effet (D-028). */
  dateEffet: string
}

/** Ajoute une ligne à l'historique de l'utilisateur ; ErreurDoublon si la date d'effet est prise. */
export async function ajouterGradeHistorique(
  userId: string,
  saisie: SaisieHistoriqueGrade,
): Promise<LigneHistoriqueGrade> {
  const { data, error } = await supabase
    .from('user_grade_history')
    .insert({ user_id: userId, grade_id: saisie.gradeId, date_effet: saisie.dateEffet })
    .select('*')
    .single()
  if (error) throw traduireErreur(error)
  return data
}

/** Corrige le grade et la date d'effet d'une ligne de l'historique (« Corriger », D-056). */
export async function corrigerGradeHistorique(
  id: string,
  saisie: SaisieHistoriqueGrade,
): Promise<LigneHistoriqueGrade> {
  const { data, error } = await supabase
    .from('user_grade_history')
    .update({ grade_id: saisie.gradeId, date_effet: saisie.dateEffet })
    .eq('id', id)
    .select('*')
    .single()
  if (error) throw traduireErreur(error)
  return data
}

// ---------------------------------------------------------------------------
// Profil de l'utilisateur connecté (D-057)
// ---------------------------------------------------------------------------

export interface Profil {
  role: string
  actif: boolean
  /**
   * Administrateur : rôle `admin` ET compte actif, même règle que la fonction
   * is_admin() de la base (spécifications des écrans, règles communes).
   * Sert seulement à adapter l'interface : la protection est assurée par la RLS.
   */
  estAdmin: boolean
  /** Identité, facultative en base, exigée par l'écran Profil à l'enregistrement. */
  prenom: string | null
  nom: string | null
  caserneId: string | null
}

/** Colonnes du profil lues par l'application. */
const COLONNES_PROFIL = 'role, actif, prenom, nom, caserne_id'

function versProfil(ligne: {
  role: string
  actif: boolean
  prenom: string | null
  nom: string | null
  caserne_id: string | null
}): Profil {
  return {
    role: ligne.role,
    actif: ligne.actif,
    estAdmin: estAdministrateur(ligne),
    prenom: ligne.prenom,
    nom: ligne.nom,
    caserneId: ligne.caserne_id,
  }
}

/** Profil de l'utilisateur connecté (chacun ne lit que son profil). */
export async function lireProfil(userId: string): Promise<Profil> {
  const { data, error } = await supabase
    .from('profiles')
    .select(COLONNES_PROFIL)
    .eq('id', userId)
    .single()
  if (error) throw traduireErreur(error)
  return versProfil(data)
}

/** Identité saisie dans le profil : prénom et nom nettoyés, caserne choisie. */
export interface SaisieIdentite {
  prenom: string
  nom: string
  caserneId: string
}

/**
 * Enregistre le prénom, le nom et la caserne de l'utilisateur connecté.
 * Seules ces trois colonnes sont envoyées : la base refuse toute autre
 * modification du profil par un utilisateur non administrateur (rôle, statut
 * actif, D-057), et la RLS limite chacun à son propre profil.
 */
export async function modifierIdentite(userId: string, saisie: SaisieIdentite): Promise<Profil> {
  const { data, error } = await supabase
    .from('profiles')
    .update({ prenom: saisie.prenom, nom: saisie.nom, caserne_id: saisie.caserneId })
    .eq('id', userId)
    .select(COLONNES_PROFIL)
    .single()
  if (error) throw traduireErreur(error)
  return versProfil(data)
}
