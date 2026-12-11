import { describe, expect, it } from 'vitest'
import {
  formaterCoefficient,
  formaterDate,
  formaterDuree,
  formaterHeure,
  formaterJour,
  formaterMois,
  formaterMoisCourt,
  formaterMontant,
  formaterMontantSigne,
  formaterNomMois,
  formaterPlage,
  formaterPlageJours,
  formaterTaux,
} from './formats'

describe('formaterTaux et formaterJour (taux et dates d’effet)', () => {
  it('écrit un taux « 12,00 €/h » (taux fictifs)', () => {
    expect(formaterTaux(12)).toBe('12,00 €/h')
    expect(formaterTaux(12.5)).toBe('12,50 €/h')
    expect(formaterTaux(0)).toBe('0,00 €/h')
    expect(formaterTaux(1.15)).toBe('1,15 €/h')
  })

  it('écrit une date d’effet « JJ/MM/AAAA », sans conversion de fuseau', () => {
    expect(formaterJour('2026-01-01')).toBe('01/01/2026')
    expect(formaterJour('2027-07-31')).toBe('31/07/2027')
  })
})

describe('formaterCoefficient (grille de taux, 6.4)', () => {
  it('écrit au plus 4 décimales, sans zéros inutiles (coefficients fictifs)', () => {
    expect(formaterCoefficient(1.5)).toBe('1,5')
    expect(formaterCoefficient(0.09)).toBe('0,09')
    expect(formaterCoefficient(2)).toBe('2')
    expect(formaterCoefficient(0)).toBe('0')
    expect(formaterCoefficient(1.2345)).toBe('1,2345')
    expect(formaterCoefficient(1.05)).toBe('1,05')
  })

  it('ne laisse pas paraître l’imprécision des nombres à virgule', () => {
    expect(formaterCoefficient(0.1 + 0.2)).toBe('0,3')
    expect(formaterCoefficient(1.1 * 3)).toBe('3,3')
  })
})

describe('formaterDate et formaterHeure', () => {
  it('donnent la date abrégée en français et l’heure sur 24 h, à Paris', () => {
    const instant = new Date('2026-06-26T06:00:00Z') // 08:00 à Paris

    expect(formaterDate(instant)).toBe('ven. 26/06/2026')
    expect(formaterHeure(instant)).toBe('08:00')
    expect(formaterHeure(new Date('2026-06-26T18:05:00Z'))).toBe('20:05')
  })

  it('utilisent la date de Paris, pas celle de l’UTC', () => {
    // 31/12 à 23:30 UTC = vendredi 01/01/2027 à 00:30 à Paris.
    const instant = new Date('2026-12-31T23:30:00Z')

    expect(formaterDate(instant)).toBe('ven. 01/01/2027')
    expect(formaterHeure(instant)).toBe('00:30')
  })
})

describe('formaterPlage', () => {
  it('n’affiche la date qu’une fois quand début et fin sont le même jour', () => {
    expect(formaterPlage(new Date('2026-06-26T06:00:00Z'), new Date('2026-06-26T10:00:00Z'))).toBe(
      'ven. 26/06/2026 08:00 – 12:00',
    )
  })

  it('affiche la date de fin quand elle diffère de la date de début', () => {
    expect(formaterPlage(new Date('2026-10-24T18:00:00Z'), new Date('2026-10-25T07:00:00Z'))).toBe(
      'sam. 24/10/2026 20:00 – dim. 25/10/2026 08:00',
    )
  })
})

describe('formaterDuree', () => {
  it('écrit les heures et les minutes sur deux chiffres', () => {
    expect(formaterDuree(195)).toBe('3 h 15')
    expect(formaterDuree(45)).toBe('0 h 45')
    expect(formaterDuree(780)).toBe('13 h 00')
    expect(formaterDuree(0)).toBe('0 h 00')
    expect(formaterDuree(4325)).toBe('72 h 05')
  })
})

describe('formaterMontant', () => {
  it('écrit les centimes avec une virgule et le symbole euro', () => {
    expect(formaterMontant(1550)).toBe('15,50 €')
    expect(formaterMontant(650)).toBe('6,50 €')
    expect(formaterMontant(5)).toBe('0,05 €')
    expect(formaterMontant(0)).toBe('0,00 €')
  })

  it('sépare les milliers par une espace', () => {
    expect(formaterMontant(123405)).toBe('1 234,05 €')
    expect(formaterMontant(100000000)).toBe('1 000 000,00 €')
  })
})

describe('formaterMois', () => {
  it('écrit le mois en toutes lettres', () => {
    expect(formaterMois('2026-06')).toBe('juin 2026')
    expect(formaterMois('2026-12')).toBe('décembre 2026')
    expect(formaterMois('2027-01')).toBe('janvier 2027')
  })
})

describe('formaterPlageJours', () => {
  it('« du … au … » : le dernier jour précède la fin, heure de Paris', () => {
    const debut = new Date('2026-11-15T23:00:00Z').getTime() // lundi 16/11 0 h à Paris
    const fin = new Date('2026-11-22T23:00:00Z').getTime() // lundi 23/11 0 h à Paris
    expect(formaterPlageJours(debut, fin)).toBe('du 16/11/2026 au 22/11/2026')
  })
})

describe('formaterMontantSigne, formaterNomMois, formaterMoisCourt', () => {
  it('montant signé', () => {
    expect(formaterMontantSigne(4250)).toBe('+42,50 €')
    expect(formaterMontantSigne(-1200)).toBe('-12,00 €')
    expect(formaterMontantSigne(0)).toBe('0,00 €')
  })

  it('nom et libellé court d’un mois', () => {
    expect(formaterNomMois('2026-10')).toBe('octobre')
    expect(formaterMoisCourt('2026-11')).toBe('nov. 26')
    expect(formaterMoisCourt('2027-05')).toBe('mai 27')
  })
})
