import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { cles } from '@/data/cles'
import {
  changerActifCaserne,
  changerActifGrade,
  changerActifNature,
  corrigerCoefficient,
  corrigerTarifBase,
  creerCaserne,
  creerCoefficient,
  creerGrade,
  creerNature,
  creerTarifBase,
  lireCasernes,
  lireCoefficients,
  lireGrades,
  lireNatures,
  lireTarifsBase,
  modifierCaserne,
  modifierGrade,
  modifierNature,
  natureUtilisee,
  supprimerCaserne,
  supprimerCoefficient,
  supprimerGrade,
  supprimerNature,
  supprimerTarifBase,
} from '@/data/requetes-referentiel'
import type {
  CorrectionCoefficient,
  CorrectionTarifBase,
  SaisieCaserne,
  SaisieCoefficient,
  SaisieGrade,
  SaisieNature,
  SaisieTarifBase,
} from '@/data/requetes-referentiel'
import { invaliderReferentielEtCalculs } from '@/hooks/invalidation'

// Lectures et écritures de l'administration du référentiel : grades, natures,
// casernes, tarifs de base et coefficients (spécifications des écrans v1.4,
// section 6).
//
// Les écritures sont réservées à l'administrateur (RLS). En cas de refus par
// la base, `error` est une erreur typée de src/data/erreurs.ts :
// ErreurDoublon, ErreurDejaServi, ErreurAstreinteVerrouillee,
// ErreurModeCalculVerrouille, ErreurValeurNegative, ErreurCodeTarifInvalide
// ou ErreurCodeTarifInterdit, sinon ErreurDonnees.
//
// Après chaque écriture réussie, les lectures du référentiel ET celles des
// calculs de période sont invalidées : les montants affichés peuvent changer.
// Exception : les casernes, sans effet sur les calculs, ne relisent que leur
// liste.

/** Fabrique une mutation qui invalide le référentiel et les calculs après succès. */
function useEcritureReferentiel<TEntree, TSortie>(ecrire: (entree: TEntree) => Promise<TSortie>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ecrire,
    onSuccess: () => invaliderReferentielEtCalculs(queryClient),
  })
}

// ---- Grades -----------------------------------------------------------------

/** Tous les grades, actifs puis archivés, par ordre hiérarchique. */
export function useGrades() {
  return useQuery({ queryKey: cles.grades, queryFn: lireGrades })
}

export function useCreerGrade() {
  return useEcritureReferentiel((saisie: SaisieGrade) => creerGrade(saisie))
}

export function useModifierGrade() {
  return useEcritureReferentiel(({ id, saisie }: { id: string; saisie: SaisieGrade }) =>
    modifierGrade(id, saisie),
  )
}

/** Archiver (actif = false) ou réactiver (actif = true) un grade. */
export function useChangerActifGrade() {
  return useEcritureReferentiel(({ id, actif }: { id: string; actif: boolean }) =>
    changerActifGrade(id, actif),
  )
}

export function useSupprimerGrade() {
  return useEcritureReferentiel((id: string) => supprimerGrade(id))
}

// ---- Natures ----------------------------------------------------------------

/** Toutes les natures, actives puis archivées, par ordre d'affichage. */
export function useNatures() {
  return useQuery({ queryKey: cles.natures, queryFn: lireNatures })
}

/**
 * La nature a-t-elle déjà servi ? (D-022) Sert à griser la case « Est une
 * astreinte ». Lecture réservée à l'administrateur.
 */
export function useNatureUtilisee(natureId: string | undefined) {
  return useQuery({
    queryKey: cles.natureUtilisee(natureId),
    queryFn: () => natureUtilisee(natureId as string),
    enabled: natureId !== undefined,
  })
}

export function useCreerNature() {
  return useEcritureReferentiel((saisie: SaisieNature) => creerNature(saisie))
}

export function useModifierNature() {
  return useEcritureReferentiel(({ id, saisie }: { id: string; saisie: SaisieNature }) =>
    modifierNature(id, saisie),
  )
}

/** Archiver (actif = false) ou réactiver (actif = true) une nature. */
export function useChangerActifNature() {
  return useEcritureReferentiel(({ id, actif }: { id: string; actif: boolean }) =>
    changerActifNature(id, actif),
  )
}

export function useSupprimerNature() {
  return useEcritureReferentiel((id: string) => supprimerNature(id))
}

// ---- Tarifs de base (D-041) ---------------------------------------------------

/** Tarifs de base de tous les grades, par date d'effet croissante. */
export function useTarifsBase() {
  return useQuery({ queryKey: cles.tarifsBase, queryFn: lireTarifsBase })
}

/** « Nouvelle ligne » de tarif de base (D-019, D-041). */
export function useCreerTarifBase() {
  return useEcritureReferentiel((saisie: SaisieTarifBase) => creerTarifBase(saisie))
}

/** Correction d'une erreur de saisie (D-019). */
export function useCorrigerTarifBase() {
  return useEcritureReferentiel(
    ({ id, correction }: { id: string; correction: CorrectionTarifBase }) =>
      corrigerTarifBase(id, correction),
  )
}

export function useSupprimerTarifBase() {
  return useEcritureReferentiel((id: string) => supprimerTarifBase(id))
}

// ---- Coefficients (D-041) -----------------------------------------------------

/** Coefficients de tous les codes de tarif, par date d'effet croissante. */
export function useCoefficients() {
  return useQuery({ queryKey: cles.coefficients, queryFn: lireCoefficients })
}

/** « Nouvelle ligne » de coefficient (D-019, D-041). */
export function useCreerCoefficient() {
  return useEcritureReferentiel((saisie: SaisieCoefficient) => creerCoefficient(saisie))
}

/** Correction d'une erreur de saisie (D-019). */
export function useCorrigerCoefficient() {
  return useEcritureReferentiel(
    ({ id, correction }: { id: string; correction: CorrectionCoefficient }) =>
      corrigerCoefficient(id, correction),
  )
}

export function useSupprimerCoefficient() {
  return useEcritureReferentiel((id: string) => supprimerCoefficient(id))
}

// ---- Casernes (D-057) -----------------------------------------------------------

/**
 * Toutes les casernes, actives puis archivées, par ordre. Lues aussi par
 * l'écran Profil (lecture permise à tout utilisateur connecté).
 */
export function useCasernes() {
  return useQuery({ queryKey: cles.casernes, queryFn: lireCasernes })
}

/** Fabrique une mutation de caserne : seule la liste des casernes est relue. */
function useEcritureCasernes<TEntree, TSortie>(ecrire: (entree: TEntree) => Promise<TSortie>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ecrire,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: cles.casernes }),
  })
}

export function useCreerCaserne() {
  return useEcritureCasernes((saisie: SaisieCaserne) => creerCaserne(saisie))
}

export function useModifierCaserne() {
  return useEcritureCasernes(({ id, saisie }: { id: string; saisie: SaisieCaserne }) =>
    modifierCaserne(id, saisie),
  )
}

/** Archiver (actif = false) ou réactiver (actif = true) une caserne. */
export function useChangerActifCaserne() {
  return useEcritureCasernes(({ id, actif }: { id: string; actif: boolean }) =>
    changerActifCaserne(id, actif),
  )
}

export function useSupprimerCaserne() {
  return useEcritureCasernes((id: string) => supprimerCaserne(id))
}
