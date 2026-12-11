import { describe, expect, it } from 'vitest'
import {
  ErreurAstreinteEtIntervention,
  ErreurAstreinteVerrouillee,
  ErreurChevauchementAstreintes,
  ErreurDejaServi,
  ErreurDonnees,
  ErreurDoublon,
  ErreurModeCalculVerrouille,
  ErreurCodeTarifInterdit,
  ErreurCodeTarifInvalide,
  ErreurValeurNegative,
  nomContrainte,
  traduireErreur,
  traduireErreurSuppression,
} from './erreurs'

describe('traduireErreur', () => {
  it('reconnaît le chevauchement d’astreintes au code ET au message réunis', () => {
    const erreur = traduireErreur({ code: '23P01', message: 'chevauchement_astreintes' })

    expect(erreur).toBeInstanceOf(ErreurChevauchementAstreintes)
    expect(erreur.message).toBe('Cette astreinte chevauche une autre astreinte.')
  })

  it('ne le reconnaît pas avec le bon code mais un autre message', () => {
    const erreur = traduireErreur({ code: '23P01', message: 'autre contrainte' })

    expect(erreur).not.toBeInstanceOf(ErreurChevauchementAstreintes)
    expect(erreur).toBeInstanceOf(ErreurDonnees)
  })

  it('ne le reconnaît pas avec le bon message mais un autre code', () => {
    const erreur = traduireErreur({ code: '42501', message: 'chevauchement_astreintes' })

    expect(erreur).not.toBeInstanceOf(ErreurChevauchementAstreintes)
    expect(erreur).toBeInstanceOf(ErreurDonnees)
  })

  it('conserve le message et le code des autres erreurs', () => {
    const erreur = traduireErreur({ code: '42501', message: 'accès refusé' })

    expect(erreur).toBeInstanceOf(ErreurDonnees)
    expect(erreur.message).toBe('accès refusé')
    expect((erreur as ErreurDonnees).code).toBe('42501')
    expect((traduireErreur({ message: 'réseau' }) as ErreurDonnees).code).toBeNull()
  })
})

// Messages réels de PostgreSQL (relevés sur Supabase local) : la
// reconnaissance se fait au code ET au nom de la contrainte qu'ils contiennent.
function unicite(contrainte: string) {
  return {
    code: '23505',
    message: `duplicate key value violates unique constraint "${contrainte}"`,
  }
}

describe('traduireErreur : doublons (D-023, D-024, D-026, D-028, D-041, D-057)', () => {
  it.each([
    ['grades_libelle_unique_ci', 'libelle_grade', 'Un grade porte déjà ce libellé.'],
    ['activity_types_libelle_unique_ci', 'libelle_nature', 'Une nature porte déjà ce libellé.'],
    ['activity_types_code_unique_ci', 'code_nature', 'Une nature porte déjà ce code.'],
    [
      'grade_base_rates_grade_date_unique',
      'tarif_base',
      'Un tarif de base existe déjà pour ce grade à cette date d’effet.',
    ],
    [
      'tarif_coefficients_code_date_unique',
      'coefficient',
      'Un coefficient existe déjà pour ce code à cette date d’effet.',
    ],
    ['user_grade_history_user_date_unique', 'date_effet_grade', 'Un grade est déjà enregistré à cette date.'],
    ['casernes_libelle_unique_ci', 'libelle_caserne', 'Une caserne porte déjà ce libellé.'],
  ])('reconnaît la contrainte %s comme le doublon « %s »', (contrainte, cas, message) => {
    const erreur = traduireErreur(unicite(contrainte))

    expect(erreur).toBeInstanceOf(ErreurDoublon)
    expect((erreur as ErreurDoublon).cas).toBe(cas)
    expect(erreur.message).toBe(message)
  })

  it('ne reconnaît pas une autre contrainte d’unicité', () => {
    expect(traduireErreur(unicite('profiles_pkey'))).toBeInstanceOf(ErreurDonnees)
  })

  it('ne reconnaît pas le nom d’une contrainte d’unicité avec un autre code', () => {
    const erreur = traduireErreur({
      code: '23514',
      message: 'violates constraint "grades_libelle_unique_ci"',
    })

    expect(erreur).not.toBeInstanceOf(ErreurDoublon)
    expect(erreur).toBeInstanceOf(ErreurDonnees)
  })
})

function check(table: string, contrainte: string) {
  return {
    code: '23514',
    message: `new row for relation "${table}" violates check constraint "${contrainte}"`,
  }
}

describe('traduireErreur : valeur négative et code de tarif (D-027, D-041)', () => {
  it.each([
    ['grade_base_rates', 'grade_base_rates_montant_positif_ou_nul'],
    ['tarif_coefficients', 'tarif_coefficients_coefficient_positif_ou_nul'],
  ])('reconnaît la valeur négative de %s au code ET au nom', (table, contrainte) => {
    const erreur = traduireErreur(check(table, contrainte))
    expect(erreur).toBeInstanceOf(ErreurValeurNegative)
    expect(erreur.message).toBe('La valeur doit être positive ou nulle.')
  })

  it.each([
    ['tarif_coefficients', 'tarif_coefficients_code_valide'],
    ['activity_types', 'activity_types_code_tarif_valide'],
  ])('reconnaît le code de tarif invalide de %s', (table, contrainte) => {
    const erreur = traduireErreur(check(table, contrainte))
    expect(erreur).toBeInstanceOf(ErreurCodeTarifInvalide)
    expect(erreur.message).toBe('Code de tarif invalide.')
  })

  it('reconnaît le code de tarif interdit pour une astreinte ou une intervention', () => {
    const erreur = traduireErreur(check('activity_types', 'activity_types_code_tarif_mode'))
    expect(erreur).toBeInstanceOf(ErreurCodeTarifInterdit)
    expect(erreur.message).toBe('Une astreinte ou une intervention n’a pas de code de tarif.')
  })

  it('ne les reconnaît pas avec un autre code', () => {
    expect(
      traduireErreur({ code: '23505', message: 'constraint "grade_base_rates_montant_positif_ou_nul"' }),
    ).toBeInstanceOf(ErreurDonnees)
  })

  it('ne reconnaît pas une autre contrainte check (fin > début)', () => {
    const erreur = traduireErreur({
      code: '23514',
      message: 'new row for relation "activities" violates check constraint "activities_check"',
    })

    expect(erreur).toBeInstanceOf(ErreurDonnees)
  })
})

describe('traduireErreur : verrou de « est une astreinte » (D-022)', () => {
  it('reconnaît le verrou au code ET au message réunis', () => {
    const erreur = traduireErreur({ code: 'SPV01', message: 'est_astreinte_verrouille' })

    expect(erreur).toBeInstanceOf(ErreurAstreinteVerrouillee)
    expect(erreur.message).toContain('Cette nature a déjà été utilisée.')
  })

  it('ne le reconnaît pas avec un seul des deux', () => {
    expect(traduireErreur({ code: 'SPV01', message: 'autre' })).toBeInstanceOf(ErreurDonnees)
    expect(traduireErreur({ code: 'P0001', message: 'est_astreinte_verrouille' })).toBeInstanceOf(
      ErreurDonnees,
    )
  })
})

describe('traduireErreur : verrou du mode de calcul (D-050)', () => {
  it('reconnaît le verrou au code ET au message réunis', () => {
    const erreur = traduireErreur({ code: 'SPV02', message: 'mode_calcul_verrouille' })

    expect(erreur).toBeInstanceOf(ErreurModeCalculVerrouille)
    expect(erreur.message).toContain('Cette nature a déjà été utilisée.')
  })

  it('ne le reconnaît pas avec un seul des deux, ni avec le code de D-022', () => {
    expect(traduireErreur({ code: 'SPV02', message: 'autre' })).toBeInstanceOf(ErreurDonnees)
    expect(traduireErreur({ code: 'P0001', message: 'mode_calcul_verrouille' })).toBeInstanceOf(
      ErreurDonnees,
    )
    expect(traduireErreur({ code: 'SPV01', message: 'mode_calcul_verrouille' })).toBeInstanceOf(
      ErreurDonnees,
    )
  })

  it('les deux verrous portent la même explication (spécifications 6.3)', () => {
    const explication =
      'Cette nature a déjà été utilisée. Pour changer son mode de calcul, créez une nouvelle nature et archivez celle-ci.'
    expect(new ErreurAstreinteVerrouillee().message).toBe(explication)
    expect(new ErreurModeCalculVerrouille().message).toBe(explication)
  })
})

describe('traduireErreurSuppression : élément déjà utilisé (D-018, D-057)', () => {
  function cleEtrangere(contrainte: string, table: string) {
    return {
      code: '23503',
      message: `update or delete on table "${table}" violates foreign key constraint "${contrainte}" on table "x"`,
    }
  }

  it.each([
    ['grade_base_rates_grade_id_fkey', 'grades'],
    ['user_grade_history_grade_id_fkey', 'grades'],
    ['activities_activity_type_id_fkey', 'activity_types'],
    ['profiles_caserne_id_fkey', 'casernes'],
  ])('reconnaît la clé étrangère %s', (contrainte, table) => {
    expect(traduireErreurSuppression(cleEtrangere(contrainte, table))).toBeInstanceOf(ErreurDejaServi)
  })

  it('ne reconnaît pas une autre clé étrangère', () => {
    expect(
      traduireErreurSuppression(cleEtrangere('activities_user_id_fkey', 'profiles')),
    ).toBeInstanceOf(ErreurDonnees)
  })

  it('traduireErreur seule ne transforme pas une violation de clé étrangère en « déjà servi »', () => {
    // À l'insertion, la même clé étrangère signale une référence inexistante.
    expect(
      traduireErreur(cleEtrangere('grade_base_rates_grade_id_fkey', 'grade_base_rates')),
    ).toBeInstanceOf(ErreurDonnees)
  })

  it('traduit les autres erreurs comme traduireErreur', () => {
    expect(traduireErreurSuppression({ code: '42501', message: 'refus' })).toBeInstanceOf(
      ErreurDonnees,
    )
    expect(traduireErreurSuppression(unicite('grades_libelle_unique_ci'))).toBeInstanceOf(
      ErreurDoublon,
    )
  })
})

describe('nomContrainte', () => {
  it('lit le nom de la contrainte dans le message, ou renvoie null', () => {
    expect(nomContrainte(unicite('grades_libelle_unique_ci'))).toBe('grades_libelle_unique_ci')
    expect(nomContrainte({ message: 'réseau indisponible' })).toBeNull()
  })
})

describe('traduireErreur : astreinte et intervention à la fois (D-032)', () => {
  it('reconnaît la contrainte check au code ET au nom, avec le message de la spécification', () => {
    const erreur = traduireErreur({
      code: '23514',
      message:
        'new row for relation "activity_types" violates check constraint "activity_types_astreinte_ou_intervention"',
    })

    expect(erreur).toBeInstanceOf(ErreurAstreinteEtIntervention)
    expect(erreur.message).toBe(
      'Une nature ne peut pas être à la fois une astreinte et une intervention.',
    )
  })

  it('ne la reconnaît pas avec un autre code', () => {
    expect(
      traduireErreur({ code: '23505', message: 'constraint "activity_types_astreinte_ou_intervention"' }),
    ).toBeInstanceOf(ErreurDonnees)
  })
})
