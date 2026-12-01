import { describe, expect, it } from 'vitest'
import {
  MESSAGE_CHAMP_OBLIGATOIRE,
  MESSAGE_DATE_INVALIDE,
  MESSAGE_ORDRE_ENTIER,
  lireDateEffet,
  lireOrdre,
  lireSaisieGrade,
  lireSaisieNature,
  lireTexte,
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
  it('renvoie la saisie nettoyée, indicateur d’astreinte compris', () => {
    expect(
      lireSaisieNature({
        libelle: ' Manœuvre ',
        code: ' man ',
        ordre: '3',
        estAstreinte: true,
        estIntervention: false,
      }),
    ).toEqual({
      saisie: { libelle: 'Manœuvre', code: 'man', ordre: 3, estAstreinte: true, estIntervention: false },
      erreurs: {},
    })
  })

  it('signale un code fait d’espaces', () => {
    const lecture = lireSaisieNature({
      libelle: 'Manœuvre',
      code: '  ',
      ordre: '3',
      estAstreinte: false,
      estIntervention: false,
    })
    expect(lecture.saisie).toBeNull()
    expect(lecture.erreurs).toEqual({ code: MESSAGE_CHAMP_OBLIGATOIRE })
  })
})
