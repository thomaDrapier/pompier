// Messages de l'administration (spécifications des écrans v1.4, section 6),
// et traduction des erreurs typées de la couche de données en message
// affiché. Fonctions pures.

import {
  ErreurAstreinteEtIntervention,
  ErreurAstreinteVerrouillee,
  ErreurDejaServi,
  ErreurModeCalculVerrouille,
  ErreurDoublon,
  ErreurCodeTarifInterdit,
  ErreurCodeTarifInvalide,
  ErreurValeurNegative,
} from '@/data/erreurs'
import { formaterJour } from '@/lib/formats'
import { MESSAGES_COMMUNS } from '@/lib/messages'

export const MESSAGES = {
  gradeAjoute: 'Grade ajouté',
  gradeModifie: 'Grade modifié',
  gradeSupprime: 'Grade supprimé',
  gradeDejaServi: 'Ce grade a déjà servi : archivez-le plutôt.',
  natureAjoutee: 'Nature ajoutée',
  natureModifiee: 'Nature modifiée',
  natureSupprimee: 'Nature supprimée',
  natureDejaServi: 'Cette nature a déjà servi : archivez-la plutôt.',
  caserneAjoutee: 'Caserne ajoutée',
  caserneModifiee: 'Caserne modifiée',
  caserneSupprimee: 'Caserne supprimée',
  caserneDejaServi: 'Cette caserne a déjà servi : archivez-la plutôt.',
  /**
   * D-022, D-050 : explication unique des cases « Est une astreinte », « Est
   * une intervention » et du code de tarif grisés, une fois la nature utilisée
   * (spécifications 6.3).
   */
  modeCalculVerrouille:
    'Cette nature a déjà été utilisée. Pour changer son mode de calcul, créez une nouvelle nature et archivez celle-ci.',
  /** D-032 : explication de l'exclusion des deux cases, et message du refus de la base. */
  astreinteEtIntervention: 'Une nature ne peut pas être à la fois une astreinte et une intervention.',
  tarifAjoute: 'Tarif ajouté',
  tarifCorrige: 'Tarif corrigé',
  tarifSupprime: 'Tarif supprimé',
  coefficientAjoute: 'Coefficient ajouté',
  coefficientCorrige: 'Coefficient corrigé',
  coefficientSupprime: 'Coefficient supprimé',
  aucunTarif: 'Aucun tarif',
  aucunCoefficient: 'Aucun coefficient',
  confirmationSuppressionGrade: 'Supprimer ce grade ?',
  confirmationSuppressionNature: 'Supprimer cette nature ?',
  confirmationSuppressionCaserne: 'Supprimer cette caserne ?',
  /** D-055 : récapitulatif d'une suppression de tarif de base ou de coefficient. */
  detailSuppressionLigne:
    'Les activités concernées reprendront la valeur précédente, ou passeront en « taux manquant ».',
  accesReserve: 'Accès réservé à l’administrateur',
  horsLigne: MESSAGES_COMMUNS.horsLigne,
  erreurServeur: MESSAGES_COMMUNS.erreurServeur,
} as const

/**
 * D-020 : recalcul des montants quand la date d'effet (ancienne ou nouvelle)
 * d'un tarif de base ou d'un coefficient est passée. Message générique :
 * l'application ne dénombre pas les activités concernées (RLS, D-019).
 */
export function messageRecalculActivites(dateEffet: string): string {
  return `Les montants des activités à partir du ${formaterJour(dateEffet)} seront recalculés.`
}

/** Ce qui est supprimé : le message « déjà servi » en dépend. */
export type ObjetSuppression = 'grade' | 'nature' | 'caserne'

const MESSAGES_DEJA_SERVI: Record<ObjetSuppression, string> = {
  grade: MESSAGES.gradeDejaServi,
  nature: MESSAGES.natureDejaServi,
  caserne: MESSAGES.caserneDejaServi,
}

/**
 * Message à afficher pour une erreur d'écriture. Les erreurs métier gardent
 * le message des spécifications ; toute autre erreur (réseau, serveur) donne
 * un message générique, et la saisie est conservée par l'écran.
 */
export function messageErreur(erreur: unknown, objet: ObjetSuppression = 'grade'): string {
  if (erreur instanceof ErreurDejaServi) return MESSAGES_DEJA_SERVI[objet]
  if (erreur instanceof ErreurAstreinteVerrouillee || erreur instanceof ErreurModeCalculVerrouille) {
    return MESSAGES.modeCalculVerrouille
  }
  if (erreur instanceof ErreurAstreinteEtIntervention) return MESSAGES.astreinteEtIntervention
  if (
    erreur instanceof ErreurDoublon ||
    erreur instanceof ErreurValeurNegative ||
    erreur instanceof ErreurCodeTarifInvalide ||
    erreur instanceof ErreurCodeTarifInterdit
  ) {
    return erreur.message
  }
  return MESSAGES.erreurServeur
}
