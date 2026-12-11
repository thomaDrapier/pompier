// Règles de la grille de taux (spécifications des écrans v1.4, section 6.4 ;
// D-041, D-055) : onglet et sélection lus dans l'adresse, lecture des montants
// et des coefficients saisis, descriptions des codes de tarif et
// récapitulatif de la validation renforcée. Fonctions pures : l'horloge est
// passée en paramètre.

import type { CodeTarif } from '@/engine'
import { dateAConfirmer, enVigueurEtProchaine } from '@/data/affichage-referentiel'
import { estCodeTarif } from '@/data/conversions'
import { MESSAGES, messageRecalculActivites } from '@/features/admin/messages'
import {
  MESSAGE_CHAMP_OBLIGATOIRE,
  echec,
  lireDateEffet,
  ok,
  reunir,
} from '@/features/admin/regles-admin'
import type { Lecture, LectureFormulaire } from '@/features/admin/regles-admin'
import { formaterCoefficient, formaterJour, formaterTaux } from '@/lib/formats'
import type { VueGrille } from '@/routes/adresses'

// ---- Adresse (onglet, sélection) ------------------------------------------------

/** Onglet demandé dans l'adresse (?vue=) : « tarifs » par défaut, valeur inconnue ignorée. */
export function lireVue(valeur: string | null): VueGrille {
  return valeur === 'coefficients' ? 'coefficients' : 'tarifs'
}

/** Code de tarif demandé dans l'adresse (&code=), ou null s'il est inconnu. */
export function lireCodeDemande(valeur: string | null): CodeTarif | null {
  return valeur !== null && estCodeTarif(valeur) ? valeur : null
}

/** Description de chaque code de tarif (spécifications 6.4, D-040, D-041). */
export const DESCRIPTIONS_CODES: Record<CodeTarif, string> = {
  A: 'Interventions de jour (7 h – 22 h), jour ordinaire ; natures à taux fixe de code A',
  B: 'Interventions de nuit (22 h – 7 h)',
  C: 'Interventions de jour, dimanche et jours fériés',
  D: 'Natures à taux fixe de code D',
  ASTREINTE: 'Astreintes (durée nette)',
}

// ---- Lecture des valeurs saisies -------------------------------------------------

/** Spécifications 6.4 : tarif de base ou coefficient négatif. */
export const MESSAGE_VALEUR_NEGATIVE = 'La valeur doit être positive ou nulle.'

/** Formulations non spécifiées, reprises de l'ancienne grille de taux (D-058). */
export const MESSAGES_MONTANT = {
  invalide: 'Le montant doit être un nombre, par exemple 12,50.',
  decimales: 'Le montant a au plus 2 décimales.',
  tropEleve: 'Le montant est trop élevé.',
} as const

export const MESSAGES_COEFFICIENT = {
  invalide: 'Le coefficient doit être un nombre, par exemple 1,5.',
  decimales: 'Le coefficient a au plus 4 décimales.',
  tropEleve: 'Le coefficient est trop élevé.',
} as const

// montant_horaire est un numeric(10, 2) : 8 chiffres au plus avant la virgule.
const MONTANT_MAX_CENTIMES = 9_999_999_999
// coefficient est un numeric(8, 4) : jusqu'à 9 999,9999.
const COEFFICIENT_MAX_DIX_MILLIEMES = 99_999_999

/**
 * Nombre décimal positif ou nul, `decimales` chiffres après la virgule au
 * plus ; la virgule et le point sont acceptés (« 12,50 », « 12.5 »). Le calcul
 * passe par des entiers (centimes, dix-millièmes) : « 12,5 » donne exactement
 * 12.5, sans imprécision des nombres à virgule.
 */
function lireDecimal(
  texte: string,
  decimales: number,
  maximumEnUnites: number,
  messages: { invalide: string; decimales: string; tropEleve: string },
): Lecture<number> {
  const nettoye = texte.trim().replace(',', '.')
  if (nettoye === '') return echec(MESSAGE_CHAMP_OBLIGATOIRE)
  if (/^-\s*\d/.test(nettoye)) return echec(MESSAGE_VALEUR_NEGATIVE)
  const morceaux = /^(\d+)(?:\.(\d*))?$/.exec(nettoye)
  if (morceaux === null) return echec(messages.invalide)
  const [, entiers, fraction = ''] = morceaux
  if (fraction.length > decimales) return echec(messages.decimales)
  const facteur = 10 ** decimales
  const unites = Number(entiers) * facteur + Number(fraction.padEnd(decimales, '0'))
  if (unites > maximumEnUnites) return echec(messages.tropEleve)
  return ok(unites / facteur)
}

/** Tarif de base en euros par heure : 2 décimales au plus, positif ou nul (D-027, D-041). */
export function lireMontantHoraire(texte: string): Lecture<number> {
  return lireDecimal(texte, 2, MONTANT_MAX_CENTIMES, MESSAGES_MONTANT)
}

/** Coefficient : 4 décimales au plus, positif ou nul (D-041). */
export function lireCoefficient(texte: string): Lecture<number> {
  return lireDecimal(texte, 4, COEFFICIENT_MAX_DIX_MILLIEMES, MESSAGES_COEFFICIENT)
}

// ---- Séries : tarifs de base d'un grade, coefficients d'un code -------------------

/** Les deux onglets gèrent la même chose : des lignes datées d'une valeur. */
export type TypeSerie = 'tarif' | 'coefficient'

/** Une ligne d'historique réduite à sa valeur (montant ou coefficient) et sa date d'effet. */
export interface LigneValeur {
  id: string
  valeur: number
  date_effet: string
}

/** Valeur affichée : « 12,00 €/h » pour un tarif, « 1,5 » pour un coefficient. */
export function formaterValeur(type: TypeSerie, valeur: number): string {
  return type === 'tarif' ? formaterTaux(valeur) : formaterCoefficient(valeur)
}

/** Valeur → texte du champ de saisie, pour une correction (« 12,50 », « 1,5 »). */
export function valeurVersChamp(type: TypeSerie, valeur: number): string {
  return type === 'tarif' ? valeur.toFixed(2).replace('.', ',') : formaterCoefficient(valeur)
}

export interface ChampsLigne {
  valeur: string
  dateEffet: string
}

export type ChampLigne = keyof ChampsLigne

/** Valeur et date d'effet saisies (nouvelle ligne ou correction). */
export interface SaisieLigne {
  valeur: number
  dateEffet: string
}

/** Valeur et date d'effet, obligatoires (le grade ou le code est fixé par l'écran). */
export function lireSaisieLigne(
  champs: ChampsLigne,
  type: TypeSerie,
): LectureFormulaire<SaisieLigne, ChampLigne> {
  const valeur = type === 'tarif' ? lireMontantHoraire(champs.valeur) : lireCoefficient(champs.valeur)
  const dateEffet = lireDateEffet(champs.dateEffet)
  return reunir({ valeur, dateEffet }, () => ({
    valeur: valeur.valeur as number,
    dateEffet: dateEffet.valeur as string,
  }))
}

// ---- Validation renforcée (D-055) -------------------------------------------------

/** Écriture demandée dans l'historique d'un grade ou d'un code (D-019). */
export type ActionLigne =
  | { type: 'nouvelle'; saisie: SaisieLigne }
  | { type: 'correction'; ligne: LigneValeur; saisie: SaisieLigne }
  | { type: 'suppression'; ligne: LigneValeur }

/** Contenu de la boîte de validation renforcée. */
export interface Recapitulatif {
  titre: string
  /** « Grade : Caporal », « Valeur : 11,00 €/h → 11,50 €/h », « Date d’effet : … ». */
  elements: { libelle: string; valeur: string }[]
  /** Recalcul des montants (D-020) et conséquence d'une suppression. */
  avertissements: string[]
}

const TITRES: Record<TypeSerie, Record<ActionLigne['type'], string>> = {
  tarif: {
    nouvelle: 'Nouveau tarif de base',
    correction: 'Corriger le tarif de base',
    suppression: 'Supprimer le tarif de base',
  },
  coefficient: {
    nouvelle: 'Nouveau coefficient',
    correction: 'Corriger le coefficient',
    suppression: 'Supprimer le coefficient',
  },
}

/** « 11,00 €/h → 11,50 €/h » ; valeur inchangée : une seule fois. */
function avantApres(avant: string, apres: string): string {
  return avant === apres ? apres : `${avant} → ${apres}`
}

/**
 * Récapitulatif d'une écriture de tarif de base ou de coefficient (D-055) :
 * - élément : le grade ou le code ;
 * - valeur : ancienne → nouvelle (nouvelle ligne : la valeur en vigueur à la
 *   date d'effet saisie, ou « Aucun tarif » / « Aucun coefficient ») ; pour
 *   une suppression, la valeur supprimée ;
 * - date d'effet (ancienne → nouvelle pour une correction qui la change) ;
 * - si une date d'effet (ancienne ou nouvelle) est passée : recalcul des
 *   montants à partir de la plus ancienne (D-020) ;
 * - pour une suppression : les activités reprennent la valeur précédente, ou
 *   passent en « taux manquant ».
 * Les messages sont génériques : l'application ne dénombre pas les activités
 * concernées (RLS, D-019).
 */
export function recapitulatif(
  action: ActionLigne,
  contexte: {
    type: TypeSerie
    /** Libellé du grade, ou code de tarif. */
    element: string
    /** Toutes les lignes de la série (pour l'ancienne valeur d'une nouvelle ligne). */
    lignes: readonly LigneValeur[]
    maintenant: Date
  },
): Recapitulatif {
  const { type, element, lignes, maintenant } = contexte
  const formater = (valeur: number) => formaterValeur(type, valeur)
  const elements = [{ libelle: type === 'tarif' ? 'Grade' : 'Code', valeur: element }]
  const avertissements: string[] = []

  let ancienneDate: string | null
  let nouvelleDate: string | null
  if (action.type === 'nouvelle') {
    const enVigueur = enVigueurEtProchaine(lignes, action.saisie.dateEffet).enVigueur
    const aucune = type === 'tarif' ? MESSAGES.aucunTarif : MESSAGES.aucunCoefficient
    elements.push(
      {
        libelle: 'Valeur',
        valeur: `${enVigueur ? formater(enVigueur.valeur) : aucune} → ${formater(action.saisie.valeur)}`,
      },
      { libelle: 'Date d’effet', valeur: formaterJour(action.saisie.dateEffet) },
    )
    ancienneDate = null
    nouvelleDate = action.saisie.dateEffet
  } else if (action.type === 'correction') {
    elements.push(
      {
        libelle: 'Valeur',
        valeur: avantApres(formater(action.ligne.valeur), formater(action.saisie.valeur)),
      },
      {
        libelle: 'Date d’effet',
        valeur: avantApres(
          formaterJour(action.ligne.date_effet),
          formaterJour(action.saisie.dateEffet),
        ),
      },
    )
    ancienneDate = action.ligne.date_effet
    nouvelleDate = action.saisie.dateEffet
  } else {
    elements.push(
      { libelle: 'Valeur supprimée', valeur: formater(action.ligne.valeur) },
      { libelle: 'Date d’effet', valeur: formaterJour(action.ligne.date_effet) },
    )
    ancienneDate = action.ligne.date_effet
    nouvelleDate = null
  }

  const date = dateAConfirmer(ancienneDate, nouvelleDate, maintenant)
  if (date !== null) avertissements.push(messageRecalculActivites(date))
  if (action.type === 'suppression') avertissements.push(MESSAGES.detailSuppressionLigne)

  return { titre: TITRES[type][action.type], elements, avertissements }
}
