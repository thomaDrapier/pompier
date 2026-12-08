// Types du moteur de calcul (module pur : aucun import de React, de Supabase
// ni de src/types/database.ts). Le passage des lignes de la base à ces types
// est fait par src/data/conversions.ts.
//
// Unités (D-012, D-043) : durées en minutes entières, montants en centimes
// entiers, tarif de base en centimes par heure, coefficient en dix-millièmes
// entiers (1,5 = 15 000 ; 0,09 = 900). Aucun nombre à virgule pour l'argent.

/** Une activité saisie par l'utilisateur (cahier des charges 3.2). */
export interface ActiviteEntree {
  id: string
  /** Identifiant de la nature (référentiel `activity_types`). */
  natureId: string
  /** Instant de début. Tronqué à la minute par le moteur (D-012). */
  debut: Date
  /** Instant de fin, strictement postérieur au début. Tronqué à la minute. */
  fin: Date
}

/**
 * Code de tarif (D-041) : A, B, C et D (règlement intérieur, p. 40 à 42) et
 * ASTREINTE (taux d'astreinte). Chaque code a un coefficient à date d'effet
 * dans le référentiel (`tarif_coefficients`).
 */
export type CodeTarif = 'A' | 'B' | 'C' | 'D' | 'ASTREINTE'

/** Code de tarif d'une nature à taux fixe (`activity_types.code_tarif`, D-041). */
export type CodeTarifFixe = 'A' | 'B' | 'C' | 'D'

/**
 * Mode de calcul d'une nature (D-041) : « astreinte » (est une astreinte),
 * « intervention » (est une intervention), sinon « taux fixe ».
 */
export type ModeCalcul = 'astreinte' | 'intervention' | 'taux_fixe'

/** Une nature d'activité du référentiel (cahier des charges 3.3). */
export interface Nature {
  id: string
  /** C'est cet indicateur qui déclenche la règle de déduction (3.4). */
  estAstreinte: boolean
  /**
   * Nature d'intervention (D-032) : restitutions (comptage, catégorie
   * « Interventions ») et mode de calcul « intervention » (D-040, D-041).
   */
  estIntervention: boolean
  /**
   * Code de tarif d'une nature à taux fixe ; null pour une astreinte, une
   * intervention, ou une nature à taux fixe sans code (« taux manquant »).
   */
  codeTarif: CodeTarifFixe | null
}

/** Une ligne de l'historique des grades de l'utilisateur. */
export interface HistoriqueGrade {
  gradeId: string
  /** Date d'effet au format AAAA-MM-JJ (date calendaire, Europe/Paris). */
  dateEffet: string
}

/** Tarif de base horaire d'un grade, à date d'effet (`grade_base_rates`, D-041). */
export interface TarifBase {
  gradeId: string
  /** Tarif horaire en centimes entiers (12,34 €/h = 1234). */
  centimesParHeure: number
  /** Date d'effet au format AAAA-MM-JJ (date calendaire, Europe/Paris). */
  dateEffet: string
}

/** Coefficient d'un code de tarif, à date d'effet (`tarif_coefficients`, D-041). */
export interface Coefficient {
  code: CodeTarif
  /** Coefficient en dix-millièmes entiers (1 = 10 000 ; 0,75 = 7 500 ; 0,09 = 900). */
  dixMilliemes: number
  /** Date d'effet au format AAAA-MM-JJ (date calendaire, Europe/Paris). */
  dateEffet: string
}

/** Référentiel des tarifs, passé tel quel au moteur. */
export interface Tarifs {
  tarifsBase: readonly TarifBase[]
  coefficients: readonly Coefficient[]
}

/**
 * Détail d'une activité pour un code de tarif (D-040, D-044) : minutes
 * réelles, minutes payées et montant. Pour une intervention, les minutes
 * payées sont celles de la plage payée [début, fin payée] qui tombent dans
 * ce code ; pour une astreinte, la durée nette ; sinon, la durée réelle.
 */
export interface DetailTarif {
  code: CodeTarif
  minutesReelles: number
  minutesPayees: number
  /**
   * Durée payée en centièmes d'heure arrondis au plus proche, base du
   * montant (D-044, D-046, D-051) : minutes payées du code pour une
   * intervention ou une nature à taux fixe, durée nette
   * (centiemesAstreinte.nette) pour une astreinte ; null seulement pour une
   * astreinte dont la durée nette n'est pas connue.
   */
  centiemes: number | null
  /**
   * Montant de ce code, en centimes ; null pour une activité en anomalie
   * (D-011). La somme des montants des codes est égale au montant de
   * l'activité.
   */
  montantCentimes: number | null
}

/**
 * Durées d'une astreinte en centièmes d'heure (D-046) : déclarée, déduite
 * (somme des morceaux continus déduits, chacun arrondi) et nette
 * (max(0, déclarée − déduite)), base du montant de l'astreinte.
 */
export interface CentiemesAstreinte {
  declaree: number
  deduite: number
  nette: number
}

/**
 * Statut d'une activité (D-011). Une activité n'a qu'un seul statut ;
 * « chevauchement d'astreintes » l'emporte sur « taux manquant ».
 */
export type StatutActivite = 'ok' | 'taux_manquant' | 'chevauchement_astreintes'

/** Résultat du calcul pour une activité. */
export interface ResultatActivite {
  id: string
  natureId: string
  estAstreinte: boolean
  modeCalcul: ModeCalcul
  /** Durée réelle entre le début et la fin, en minutes. */
  dureeDeclareeMin: number
  /**
   * Durée déduite de l'astreinte (3.4), en minutes exactes, la plage d'une
   * intervention étant sa plage payée (D-045). Toujours 0 hors astreinte.
   */
  dureeDeduiteMin: number
  /** Durée nette en minutes exactes : déclarée − déduite. */
  dureeNetteMin: number
  /**
   * Durées d'une astreinte en centièmes d'heure (D-046), base de son
   * montant ; null hors astreinte.
   */
  centiemesAstreinte: CentiemesAstreinte | null
  /**
   * Fin payée d'une intervention (D-044) : début + durée payée, en
   * millisecondes UTC ; null hors intervention.
   */
  finPayee: number | null
  /**
   * Durée payée (D-040) : pour une intervention, max(60 min, durée réelle
   * arrondie au quart d'heure supérieur) ; pour une astreinte, la durée
   * nette ; sinon, la durée réelle.
   */
  dureePayeeMin: number
  /** Tarif de base appliqué (centimes par heure), ou null s'il n'existe pas. */
  tarifBaseCentimesParHeure: number | null
  /**
   * Détail par code de tarif, dans l'ordre A, B, C, D, ASTREINTE ; vide pour
   * une nature à taux fixe sans code de tarif.
   */
  detailTarifs: DetailTarif[]
  /** Montant en centimes ; null pour toute activité en anomalie (D-011). */
  montantCentimes: number | null
  statut: StatutActivite
}

/** Durées d'astreinte, en minutes. */
export interface DureesAstreinte {
  dureeDeclareeMin: number
  dureeDeduiteMin: number
  dureeNetteMin: number
}

/** Détail des totaux pour une nature (activités « ok » uniquement). */
export interface TotalNature {
  natureId: string
  /** Nombre d'activités « ok » de cette nature. */
  nombre: number
  /** Durée retenue : nette pour une astreinte, déclarée sinon. */
  dureeRetenueMin: number
  montantCentimes: number
}

/** Totaux d'un code de tarif (activités « ok » uniquement). */
export interface TotalCodeTarif {
  code: CodeTarif
  minutesReelles: number
  minutesPayees: number
  montantCentimes: number
}

/** Nombre d'interventions (D-034) : toutes, quel que soit leur statut. */
export interface CompteInterventions {
  nombre: number
  /** Dont celles qui ne sont pas au statut « ok ». */
  enAnomalie: number
}

/**
 * Totaux d'un ensemble de résultats.
 * - Montants, nombre et détail par nature : activités « ok » seulement (D-011).
 * - Durées d'astreinte : astreintes « ok » et « taux manquant » (D-035) ;
 *   celles en « chevauchement d'astreintes » restent exclues.
 * - Interventions : toutes, anomalies comprises et dénombrées (D-034).
 */
export interface Totaux {
  /** Montant total en centimes. */
  montantCentimes: number
  /** Durées des astreintes, totalisées à part des autres natures (D-035). */
  astreintes: DureesAstreinte
  /** Détail par nature (activités « ok »), dans l'ordre de première apparition. */
  parNature: TotalNature[]
  /** Détail par code de tarif (activités « ok »), dans l'ordre A, B, C, D, ASTREINTE. */
  parCodeTarif: TotalCodeTarif[]
  /** Nombre d'activités au statut « ok ». */
  nbOk: number
  /** Nombre d'interventions, anomalies comprises (D-034). */
  interventions: CompteInterventions
  /** Nombre d'activités en anomalie, par statut (montants exclus des totaux). */
  anomalies: {
    taux_manquant: number
    chevauchement_astreintes: number
  }
}

/**
 * Plages d'une activité, bornes en millisecondes UTC tronquées à la minute
 * (D-012). Elles permettent de ventiler une astreinte sur plusieurs périodes
 * (D-033).
 */
export interface PlagesActivite {
  /** [début, fin) de l'activité. */
  declaree: { debut: number; fin: number }
  /** Parties déduites d'une astreinte (couvertes par d'autres activités) ; vide hors astreinte. */
  deduites: { debut: number; fin: number }[]
  /** Parties nettes d'une astreinte ; hors astreinte, la plage déclarée entière. */
  nettes: { debut: number; fin: number }[]
}

/** Résultat du calcul d'une activité, avec ses plages. */
export interface ActiviteDetaillee {
  resultat: ResultatActivite
  plages: PlagesActivite
}
