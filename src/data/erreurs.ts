// Erreurs de la couche de données, typées pour que les écrans puissent les
// reconnaître et afficher le bon message.
//
// Une erreur de la base est reconnue à son code SQLSTATE ET au nom de la
// contrainte (ou au message fixe d'un trigger), jamais au seul texte : le
// texte d'une erreur PostgreSQL peut changer, pas le nom d'une contrainte
// (noms explicites, migration …_referentiel_j2.sql).

/** Codes SQLSTATE utilisés par la base. */
export const SQLSTATE = {
  /** Violation d'unicité (contrainte ou index unique). */
  unicite: '23505',
  /** Violation de clé étrangère. */
  cleEtrangere: '23503',
  /** Violation d'une contrainte check. */
  check: '23514',
  /** Violation d'exclusion : chevauchement d'astreintes (D-010). */
  exclusion: '23P01',
  /** Code propre à l'application : verrou de « est une astreinte » (D-022). */
  astreinteVerrouillee: 'SPV01',
  /** Code propre à l'application : verrou de « est une intervention » et du code de tarif (D-050). */
  modeCalculVerrouille: 'SPV02',
} as const

/** Code et message de l'erreur levée par le trigger de la base (D-010). */
export const CODE_CHEVAUCHEMENT_ASTREINTES = SQLSTATE.exclusion
export const MESSAGE_CHEVAUCHEMENT_ASTREINTES = 'chevauchement_astreintes'

/** Code et message de l'erreur levée par le verrou de « est une astreinte » (D-022). */
export const CODE_ASTREINTE_VERROUILLEE = SQLSTATE.astreinteVerrouillee
export const MESSAGE_ASTREINTE_VERROUILLEE = 'est_astreinte_verrouille'

/** Code et message de l'erreur levée par le verrou du mode de calcul (D-050). */
export const CODE_MODE_CALCUL_VERROUILLE = SQLSTATE.modeCalculVerrouille
export const MESSAGE_MODE_CALCUL_VERROUILLE = 'mode_calcul_verrouille'

/** Cas de doublon refusés par la base, avec le nom de la contrainte correspondante. */
export const CONTRAINTES_UNICITE = {
  /** D-024 */
  libelle_grade: 'grades_libelle_unique_ci',
  /** D-026 */
  libelle_nature: 'activity_types_libelle_unique_ci',
  /** D-023 */
  code_nature: 'activity_types_code_unique_ci',
  /** Un seul tarif de base par (grade, date d'effet) (D-041). */
  tarif_base: 'grade_base_rates_grade_date_unique',
  /** Un seul coefficient par (code, date d'effet) (D-041). */
  coefficient: 'tarif_coefficients_code_date_unique',
  /** D-028 */
  date_effet_grade: 'user_grade_history_user_date_unique',
  /** D-057 */
  libelle_caserne: 'casernes_libelle_unique_ci',
} as const

export type CasDoublon = keyof typeof CONTRAINTES_UNICITE

/** Contraintes check : tarif de base et coefficient positifs ou nuls (D-027, D-041). */
export const CONTRAINTES_VALEUR_POSITIVE = [
  'grade_base_rates_montant_positif_ou_nul',
  'tarif_coefficients_coefficient_positif_ou_nul',
] as const

/** Contraintes check : code de tarif parmi les codes permis (D-041). */
export const CONTRAINTES_CODE_TARIF_VALIDE = [
  'tarif_coefficients_code_valide',
  'activity_types_code_tarif_valide',
] as const

/** Contrainte check : une astreinte ou une intervention n'a pas de code de tarif (D-041). */
export const CONTRAINTE_CODE_TARIF_MODE = 'activity_types_code_tarif_mode'

/** Contrainte check : une nature n'est pas à la fois astreinte et intervention (D-032). */
export const CONTRAINTE_ASTREINTE_OU_INTERVENTION = 'activity_types_astreinte_ou_intervention'

/**
 * Clés étrangères qui empêchent de supprimer un grade, une nature ou une
 * caserne déjà utilisé (D-018, D-057) : par un tarif de base, un historique
 * de grade, une activité ou un profil.
 */
export const CLES_ETRANGERES_REFERENTIEL = [
  'grade_base_rates_grade_id_fkey',
  'user_grade_history_grade_id_fkey',
  'activities_activity_type_id_fkey',
  'profiles_caserne_id_fkey',
] as const

/** Messages des doublons (spécifications des écrans v1.2 et v1.4). */
const MESSAGES_DOUBLON: Record<CasDoublon, string> = {
  libelle_grade: 'Un grade porte déjà ce libellé.',
  libelle_nature: 'Une nature porte déjà ce libellé.',
  code_nature: 'Une nature porte déjà ce code.',
  tarif_base: 'Un tarif de base existe déjà pour ce grade à cette date d’effet.',
  coefficient: 'Un coefficient existe déjà pour ce code à cette date d’effet.',
  date_effet_grade: 'Un grade est déjà enregistré à cette date.',
  libelle_caserne: 'Une caserne porte déjà ce libellé.',
}

/**
 * Explication unique des verrous de « est une astreinte » (D-022), de « est
 * une intervention » et du code de tarif (D-050) : spécifications des écrans
 * v1.4, section 6.3.
 */
const EXPLICATION_NATURE_UTILISEE =
  'Cette nature a déjà été utilisée. Pour changer son mode de calcul, créez une nouvelle nature et archivez celle-ci.'

/**
 * Erreur métier : l'astreinte saisie ou modifiée chevauche une autre astreinte
 * de l'utilisateur (D-010). La base a refusé l'enregistrement.
 */
export class ErreurChevauchementAstreintes extends Error {
  constructor() {
    super('Cette astreinte chevauche une autre astreinte.')
    this.name = 'ErreurChevauchementAstreintes'
  }
}

/** Erreur métier : la base a refusé un doublon (D-023, D-024, D-026, D-028, D-041). */
export class ErreurDoublon extends Error {
  /** Ce qui est en double ; le message correspondant est dans `message`. */
  readonly cas: CasDoublon

  constructor(cas: CasDoublon) {
    super(MESSAGES_DOUBLON[cas])
    this.name = 'ErreurDoublon'
    this.cas = cas
  }
}

/**
 * Erreur métier : suppression refusée, car le grade, la nature ou la caserne
 * a déjà servi (tarif de base, historique de grade, activité ou profil,
 * D-018, D-057). Il faut l'archiver. Le message précis (« Ce grade a déjà
 * servi… ») est choisi par l'écran.
 */
export class ErreurDejaServi extends Error {
  constructor() {
    super('Cet élément a déjà servi : archivez-le plutôt.')
    this.name = 'ErreurDejaServi'
  }
}

/**
 * Erreur métier : l'indicateur « est une astreinte » ne peut plus changer,
 * car une activité utilise la nature (D-022).
 */
export class ErreurAstreinteVerrouillee extends Error {
  constructor() {
    super(EXPLICATION_NATURE_UTILISEE)
    this.name = 'ErreurAstreinteVerrouillee'
  }
}

/**
 * Erreur métier : « est une intervention » et le code de tarif ne peuvent
 * plus changer, car une activité utilise la nature (D-050).
 */
export class ErreurModeCalculVerrouille extends Error {
  constructor() {
    super(EXPLICATION_NATURE_UTILISEE)
    this.name = 'ErreurModeCalculVerrouille'
  }
}

/** Erreur métier : un tarif de base ou un coefficient négatif a été refusé (D-027, D-041). */
export class ErreurValeurNegative extends Error {
  constructor() {
    super('La valeur doit être positive ou nulle.')
    this.name = 'ErreurValeurNegative'
  }
}

/** Erreur métier : code de tarif inconnu (A, B, C, D, ou ASTREINTE pour un coefficient, D-041). */
export class ErreurCodeTarifInvalide extends Error {
  constructor() {
    super('Code de tarif invalide.')
    this.name = 'ErreurCodeTarifInvalide'
  }
}

/** Erreur métier : une astreinte ou une intervention ne peut pas avoir de code de tarif (D-041). */
export class ErreurCodeTarifInterdit extends Error {
  constructor() {
    super('Une astreinte ou une intervention n’a pas de code de tarif.')
    this.name = 'ErreurCodeTarifInterdit'
  }
}

/**
 * Erreur métier : une nature ne peut pas être à la fois une astreinte et une
 * intervention (D-032). Message de la spécification des écrans, § 6.3.
 */
export class ErreurAstreinteEtIntervention extends Error {
  constructor() {
    super('Une nature ne peut pas être à la fois une astreinte et une intervention.')
    this.name = 'ErreurAstreinteEtIntervention'
  }
}

/** Toute autre erreur d'accès aux données (réseau, droits, contrainte…). */
export class ErreurDonnees extends Error {
  /** Code renvoyé par la base ou l'API, s'il existe. */
  readonly code: string | null

  constructor(message: string, code: string | null = null) {
    super(message)
    this.name = 'ErreurDonnees'
    this.code = code
  }
}

/** Erreur telle que renvoyée par Supabase (PostgREST). */
export interface ErreurSupabase {
  code?: string
  message: string
}

/**
 * Nom de la contrainte en cause, lu dans le message de PostgreSQL
 * (… violates unique constraint "nom" …). Null s'il n'y figure pas.
 */
export function nomContrainte(erreur: ErreurSupabase): string | null {
  return /constraint "([^"]+)"/.exec(erreur.message)?.[1] ?? null
}

/** Cas de doublon correspondant à une contrainte d'unicité, ou null. */
function casDoublon(contrainte: string | null): CasDoublon | null {
  for (const [cas, nom] of Object.entries(CONTRAINTES_UNICITE)) {
    if (nom === contrainte) return cas as CasDoublon
  }
  return null
}

/**
 * Traduit une erreur renvoyée par Supabase en erreur de l'application.
 * Le chevauchement d'astreintes et les verrous de « est une astreinte »
 * (D-022) et du mode de calcul (D-050) sont reconnus au code ET au message
 * réunis : le code seul pourrait venir d'une
 * autre contrainte. Les doublons, les valeurs négatives, les codes de tarif
 * (D-041) et l'exclusion astreinte / intervention (D-032) sont reconnus au
 * code ET au nom de la contrainte.
 */
export function traduireErreur(erreur: ErreurSupabase): Error {
  const contrainte = nomContrainte(erreur)

  if (
    erreur.code === CODE_CHEVAUCHEMENT_ASTREINTES &&
    erreur.message === MESSAGE_CHEVAUCHEMENT_ASTREINTES
  ) {
    return new ErreurChevauchementAstreintes()
  }
  if (
    erreur.code === CODE_ASTREINTE_VERROUILLEE &&
    erreur.message === MESSAGE_ASTREINTE_VERROUILLEE
  ) {
    return new ErreurAstreinteVerrouillee()
  }
  if (
    erreur.code === CODE_MODE_CALCUL_VERROUILLE &&
    erreur.message === MESSAGE_MODE_CALCUL_VERROUILLE
  ) {
    return new ErreurModeCalculVerrouille()
  }
  if (erreur.code === SQLSTATE.unicite) {
    const cas = casDoublon(contrainte)
    if (cas !== null) return new ErreurDoublon(cas)
  }
  if (erreur.code === SQLSTATE.check && contrainte !== null) {
    if ((CONTRAINTES_VALEUR_POSITIVE as readonly string[]).includes(contrainte)) {
      return new ErreurValeurNegative()
    }
    if ((CONTRAINTES_CODE_TARIF_VALIDE as readonly string[]).includes(contrainte)) {
      return new ErreurCodeTarifInvalide()
    }
    if (contrainte === CONTRAINTE_CODE_TARIF_MODE) return new ErreurCodeTarifInterdit()
  }
  if (erreur.code === SQLSTATE.check && contrainte === CONTRAINTE_ASTREINTE_OU_INTERVENTION) {
    return new ErreurAstreinteEtIntervention()
  }
  return new ErreurDonnees(erreur.message, erreur.code ?? null)
}

/**
 * Traduit l'erreur d'une SUPPRESSION de grade, de nature ou de caserne : une
 * violation de clé étrangère signifie que l'élément a déjà servi (D-018,
 * D-057). À la création ou
 * à la modification, la même violation aurait un autre sens (référence à un
 * élément inexistant) : d'où cette fonction distincte de traduireErreur.
 */
export function traduireErreurSuppression(erreur: ErreurSupabase): Error {
  const contrainte = nomContrainte(erreur)
  if (
    erreur.code === SQLSTATE.cleEtrangere &&
    (CLES_ETRANGERES_REFERENTIEL as readonly string[]).includes(contrainte ?? '')
  ) {
    return new ErreurDejaServi()
  }
  return traduireErreur(erreur)
}
