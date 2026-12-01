import { describe, expect, it } from 'vitest'
import {
  coefficientEnDixMilliemes,
  montantEnCentimes,
  versActivite,
  versCoefficient,
  versHistoriqueGrade,
  versNature,
  versTarifBase,
  versTarifs,
} from './conversions'

// Tous les tarifs de base de ce fichier sont fictifs.

describe('montantEnCentimes', () => {
  it('convertit des euros en centimes entiers', () => {
    expect(montantEnCentimes(2)).toBe(200)
    expect(montantEnCentimes(12.5)).toBe(1250)
    expect(montantEnCentimes(0)).toBe(0)
    expect(montantEnCentimes(12.34)).toBe(1234)
  })

  it('1,15 € → 115 centimes malgré l’imprécision des nombres à virgule', () => {
    // En JavaScript, 1.15 * 100 vaut 114.99999999999999 : sans tolérance, ce
    // montant serait refusé comme ayant plus de 2 décimales.
    expect(1.15 * 100).not.toBe(115)
    expect(montantEnCentimes(1.15)).toBe(115)
    expect(montantEnCentimes(0.1 + 0.2)).toBe(30)
  })

  it('refuse un montant à plus de 2 décimales, négatif ou non numérique', () => {
    expect(() => montantEnCentimes(12.345)).toThrow('plus de 2 décimales')
    expect(() => montantEnCentimes(-1)).toThrow('Montant horaire invalide')
    expect(() => montantEnCentimes(Number.NaN)).toThrow('Montant horaire invalide')
    expect(() => montantEnCentimes(Number.POSITIVE_INFINITY)).toThrow('Montant horaire invalide')
  })
})

describe('coefficientEnDixMilliemes (D-043)', () => {
  it('convertit les coefficients du règlement en dix-millièmes entiers', () => {
    expect(coefficientEnDixMilliemes(1)).toBe(10000)
    expect(coefficientEnDixMilliemes(2)).toBe(20000)
    expect(coefficientEnDixMilliemes(1.5)).toBe(15000)
    expect(coefficientEnDixMilliemes(0.75)).toBe(7500)
    expect(coefficientEnDixMilliemes(0.09)).toBe(900)
    expect(coefficientEnDixMilliemes(0)).toBe(0)
  })

  it('tolère l’imprécision des nombres à virgule (0,0009 × 10 000 = 8,999…)', () => {
    expect(coefficientEnDixMilliemes(0.0009)).toBe(9)
    expect(coefficientEnDixMilliemes(1.1234)).toBe(11234)
  })

  it('refuse un coefficient à plus de 4 décimales, négatif ou non numérique', () => {
    expect(() => coefficientEnDixMilliemes(0.12345)).toThrow('plus de 4 décimales')
    expect(() => coefficientEnDixMilliemes(-0.5)).toThrow('Coefficient invalide')
    expect(() => coefficientEnDixMilliemes(Number.NaN)).toThrow('Coefficient invalide')
  })
})

describe('versNature', () => {
  const base = { code: 'X', libelle: 'X', actif: true, ordre: 1 }

  it('garde l’identifiant, les indicateurs et le code de tarif (D-041)', () => {
    expect(
      versNature({ ...base, id: 'n1', est_astreinte: true, est_intervention: false, code_tarif: null }),
    ).toEqual({ id: 'n1', estAstreinte: true, estIntervention: false, codeTarif: null })
    expect(
      versNature({ ...base, id: 'n2', est_astreinte: false, est_intervention: false, code_tarif: 'D' }),
    ).toEqual({ id: 'n2', estAstreinte: false, estIntervention: false, codeTarif: 'D' })
  })

  it('refuse un code de tarif inconnu (la base l’interdit déjà)', () => {
    expect(() =>
      versNature({ ...base, id: 'n3', est_astreinte: false, est_intervention: false, code_tarif: 'ASTREINTE' }),
    ).toThrow('code de tarif invalide')
  })
})

describe('versActivite', () => {
  it('convertit les instants en Date, quel que soit le décalage écrit dans le texte', () => {
    const activite = versActivite({
      id: 'a1',
      user_id: 'u1',
      activity_type_id: 'n1',
      debut: '2026-06-26T08:00:00+02:00',
      fin: '2026-06-26T10:00:00+00:00',
      note: null,
      cree_le: '2026-06-26T12:00:00+00:00',
      modifie_le: '2026-06-26T12:00:00+00:00',
    })

    expect(activite).toEqual({
      id: 'a1',
      natureId: 'n1',
      debut: new Date('2026-06-26T06:00:00Z'),
      fin: new Date('2026-06-26T10:00:00Z'),
    })
  })
})

describe('versHistoriqueGrade', () => {
  it('conserve la date d’effet au format AAAA-MM-JJ', () => {
    expect(
      versHistoriqueGrade({ id: 'h1', user_id: 'u1', grade_id: 'g1', date_effet: '2026-07-01' }),
    ).toEqual({ gradeId: 'g1', dateEffet: '2026-07-01' })
  })
})

describe('versTarifBase, versCoefficient et versTarifs', () => {
  it('convertit le tarif de base en centimes et conserve la date d’effet', () => {
    expect(
      versTarifBase({ id: 't1', grade_id: 'g1', montant_horaire: 12.34, date_effet: '2026-01-01' }),
    ).toEqual({ gradeId: 'g1', centimesParHeure: 1234, dateEffet: '2026-01-01' })
  })

  it('convertit le coefficient en dix-millièmes et vérifie le code', () => {
    expect(
      versCoefficient({ id: 'c1', code: 'ASTREINTE', coefficient: 0.09, date_effet: '2026-01-01' }),
    ).toEqual({ code: 'ASTREINTE', dixMilliemes: 900, dateEffet: '2026-01-01' })
    expect(() =>
      versCoefficient({ id: 'c2', code: 'E', coefficient: 1, date_effet: '2026-01-01' }),
    ).toThrow('code de tarif invalide')
  })

  it('réunit les deux listes pour le moteur', () => {
    expect(
      versTarifs(
        [{ id: 't1', grade_id: 'g1', montant_horaire: 10, date_effet: '2025-01-01' }],
        [{ id: 'c1', code: 'B', coefficient: 2, date_effet: '2025-01-01' }],
      ),
    ).toEqual({
      tarifsBase: [{ gradeId: 'g1', centimesParHeure: 1000, dateEffet: '2025-01-01' }],
      coefficients: [{ code: 'B', dixMilliemes: 20000, dateEffet: '2025-01-01' }],
    })
  })
})
