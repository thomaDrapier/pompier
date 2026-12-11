import { describe, expect, it } from 'vitest'
import {
  MESSAGE_CHAMP_OBLIGATOIRE,
  MESSAGE_CODE_TARIF_OBLIGATOIRE,
  MESSAGE_DATE_INVALIDE,
  MESSAGE_ORDRE_ENTIER,
  lireDateEffet,
  lireOrdre,
  lireSaisieCaserne,
  lireSaisieGrade,
  lireSaisieNature,
  lireTexte,
  texteModeCalcul,
} from './regles-admin'

describe('lireTexte (libellé, code)', () => {
  it('retire les espaces de début et de fin', () => {
    expect(lireTexte('  Sapeur  ')).toEqual({ valeur: 'Sapeur', erreur: null })
  })

  it('refuse un texte vide ou fait d’espaces', () => {
    expect(lireTexte('')).toEqual({ valeur: null, erreur: MESSAGE_CHAMP_OBLIGATOIRE })
    expect(lireTexte('   ')).toEqual({ valeur: null, erreur: MESSAGE_CHAMP_OBLIGATOIRE })
  })
})

describe('lireOrdre', () => {
  it('accepte un nombre entier, espaces retirés', () => {
    expect(lireOrdre('3').valeur).toBe(3)
    expect(lireOrdre(' 12 ').valeur).toBe(12)
    expect(lireOrdre('0').valeur).toBe(0)
    expect(lireOrdre('-1').valeur).toBe(-1)
  })

  it('refuse un ordre non entier', () => {
    expect(lireOrdre('2,5').erreur).toBe(MESSAGE_ORDRE_ENTIER)
    expect(lireOrdre('2.5').erreur).toBe(MESSAGE_ORDRE_ENTIER)
    expect(lireOrdre('deux').erreur).toBe(MESSAGE_ORDRE_ENTIER)
    expect(lireOrdre('1e3').erreur).toBe(MESSAGE_ORDRE_ENTIER)
  })

  it('refuse un ordre hors des bornes d’un entier de la base', () => {
    expect(lireOrdre('2147483647').valeur).toBe(2147483647)
    expect(lireOrdre('2147483648').erreur).toBe(MESSAGE_ORDRE_ENTIER)
  })

  it('refuse un ordre vide', () => {
    expect(lireOrdre('  ').erreur).toBe(MESSAGE_CHAMP_OBLIGATOIRE)
  })
})

describe('lireDateEffet', () => {
  it('accepte une date du calendrier au format du champ date', () => {
    expect(lireDateEffet('2026-02-28')).toEqual({ valeur: '2026-02-28', erreur: null })
    expect(lireDateEffet('2028-02-29').valeur).toBe('2028-02-29')
  })

  it('refuse une date inexistante ou mal formée', () => {
    expect(lireDateEffet('2026-02-30').erreur).toBe(MESSAGE_DATE_INVALIDE)
    expect(lireDateEffet('2027-02-29').erreur).toBe(MESSAGE_DATE_INVALIDE)
    expect(lireDateEffet('01/01/2026').erreur).toBe(MESSAGE_DATE_INVALIDE)
  })

  it('refuse une date vide', () => {
    expect(lireDateEffet('').erreur).toBe(MESSAGE_CHAMP_OBLIGATOIRE)
  })
})

describe('lireSaisieGrade', () => {
  it('renvoie la saisie nettoyée quand tout est valide', () => {
    expect(lireSaisieGrade({ libelle: ' Adjudant ', ordre: '4' })).toEqual({
      saisie: { libelle: 'Adjudant', ordre: 4 },
      erreurs: {},
    })
  })

  it('renvoie l’erreur de chaque champ, et aucune saisie', () => {
    expect(lireSaisieGrade({ libelle: '   ', ordre: '1,5' })).toEqual({
      saisie: null,
      erreurs: { libelle: MESSAGE_CHAMP_OBLIGATOIRE, ordre: MESSAGE_ORDRE_ENTIER },
    })
  })
})

describe('lireSaisieNature', () => {
  const nature = {
    libelle: ' Manœuvre ',
    code: ' man ',
    ordre: '3',
    estAstreinte: false,
    estIntervention: false,
    codeTarif: 'D',
  }

  it('renvoie la saisie nettoyée, code de tarif compris (taux fixe)', () => {
    expect(lireSaisieNature(nature, true)).toEqual({
      saisie: {
        libelle: 'Manœuvre',
        code: 'man',
        ordre: 3,
        estAstreinte: false,
        estIntervention: false,
        codeTarif: 'D',
      },
      erreurs: {},
    })
  })

  it('signale un code fait d’espaces', () => {
    const lecture = lireSaisieNature({ ...nature, code: '  ' }, true)
    expect(lecture.saisie).toBeNull()
    expect(lecture.erreurs).toEqual({ code: MESSAGE_CHAMP_OBLIGATOIRE })
  })

  it('D-054 : une nature à taux fixe modifiable exige un code de tarif', () => {
    const lecture = lireSaisieNature({ ...nature, codeTarif: '' }, true)
    expect(lecture.saisie).toBeNull()
    expect(lecture.erreurs).toEqual({ codeTarif: MESSAGE_CODE_TARIF_OBLIGATOIRE })
    expect(MESSAGE_CODE_TARIF_OBLIGATOIRE).toBe('Choisissez un code de tarif.')
  })

  it('D-054 : un code de tarif inconnu est refusé comme un code absent', () => {
    expect(lireSaisieNature({ ...nature, codeTarif: 'ASTREINTE' }, true).erreurs).toEqual({
      codeTarif: MESSAGE_CODE_TARIF_OBLIGATOIRE,
    })
    expect(lireSaisieNature({ ...nature, codeTarif: 'E' }, true).saisie).toBeNull()
  })

  it('D-041 : une astreinte ou une intervention est enregistrée sans code de tarif (null)', () => {
    const astreinte = lireSaisieNature({ ...nature, estAstreinte: true, codeTarif: '' }, true)
    expect(astreinte.erreurs).toEqual({})
    expect(astreinte.saisie?.codeTarif).toBeNull()

    // Un code resté dans le champ est effacé : le champ est masqué.
    const intervention = lireSaisieNature({ ...nature, estIntervention: true, codeTarif: 'A' }, true)
    expect(intervention.saisie?.codeTarif).toBeNull()
  })

  it('D-050, D-054 : mode de calcul verrouillé, le code de tarif n’est ni exigé ni envoyé', () => {
    const lecture = lireSaisieNature({ ...nature, codeTarif: '' }, false)
    expect(lecture.erreurs).toEqual({})
    expect(lecture.saisie).not.toBeNull()
    expect(lecture.saisie).not.toHaveProperty('codeTarif')
  })
})

describe('texteModeCalcul (spécifications 6.3)', () => {
  const base = { est_astreinte: false, est_intervention: false, code_tarif: null }

  it('astreinte, intervention, taux fixe avec son code', () => {
    expect(texteModeCalcul({ ...base, est_astreinte: true })).toEqual({
      texte: 'Astreinte',
      anomalie: false,
    })
    expect(texteModeCalcul({ ...base, est_intervention: true })).toEqual({
      texte: 'Intervention',
      anomalie: false,
    })
    expect(texteModeCalcul({ ...base, code_tarif: 'D' })).toEqual({
      texte: 'Taux fixe · D',
      anomalie: false,
    })
  })

  it('taux fixe sans code de tarif : anomalie signalée (D-054)', () => {
    expect(texteModeCalcul(base)).toEqual({
      texte: 'Taux fixe · code de tarif manquant',
      anomalie: true,
    })
  })
})

describe('lireSaisieCaserne (D-057)', () => {
  it('mêmes règles que les grades : libellé nettoyé, ordre entier', () => {
    expect(lireSaisieCaserne({ libelle: ' Caserne Alpha ', ordre: '2' })).toEqual({
      saisie: { libelle: 'Caserne Alpha', ordre: 2 },
      erreurs: {},
    })
    expect(lireSaisieCaserne({ libelle: '', ordre: 'x' }).erreurs).toEqual({
      libelle: MESSAGE_CHAMP_OBLIGATOIRE,
      ordre: MESSAGE_ORDRE_ENTIER,
    })
  })
})
