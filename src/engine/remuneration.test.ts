import { describe, expect, it } from 'vitest'
import { centiemesDHeure, montantDesCentiemes } from './remuneration'

// Tarifs de base FICTIFS ; coefficients en dix-millièmes (1,5 = 15 000).

describe('centiemesDHeure (D-044, D-046, D-051)', () => {
  it('arrondit au centième d’heure le plus proche', () => {
    expect(centiemesDHeure(0)).toBe(0)
    expect(centiemesDHeure(9)).toBe(15)
    expect(centiemesDHeure(10)).toBe(17)
    expect(centiemesDHeure(13)).toBe(22)
    expect(centiemesDHeure(17)).toBe(28)
    expect(centiemesDHeure(19)).toBe(32)
    expect(centiemesDHeure(56)).toBe(93)
    expect(centiemesDHeure(60)).toBe(100)
    expect(centiemesDHeure(107)).toBe(178)
    // Taux fixe (D-051) : 2 h 10 = 2,17 h ; 25 min = 0,42 h.
    expect(centiemesDHeure(130)).toBe(217)
    expect(centiemesDHeure(25)).toBe(42)
  })

  it('aucune durée en minutes ne tombe pile au milieu de deux centièmes', () => {
    for (let minutes = 0; minutes <= 24 * 60; minutes += 1) {
      expect((minutes * 100) % 60).not.toBe(30)
    }
  })

  it('refuse une durée négative ou non entière', () => {
    expect(() => centiemesDHeure(-1)).toThrow('Durée invalide')
    expect(() => centiemesDHeure(1.5)).toThrow('Durée invalide')
  })
})

describe('montantDesCentiemes (D-044, D-046, D-051)', () => {
  it('centièmes × tarif de base × coefficient, arrondi au centime', () => {
    // 0,85 h × 8,77 € × 2 = 14,909 € → 14,91 €
    expect(montantDesCentiemes(85, 877, 20000)).toBe(1491)
    // 0,15 h × 8,77 € × 1 = 1,3155 € → 1,32 €
    expect(montantDesCentiemes(15, 877, 10000)).toBe(132)
    // 13,78 h × 8,77 € × 0,09 = 10,876… € → 10,88 €
    expect(montantDesCentiemes(1378, 877, 900)).toBe(1088)
  })

  it('demi-centime arrondi vers le haut : 1,00 h × 8,77 € × 1,5 = 13,155 € → 13,16 €', () => {
    expect(montantDesCentiemes(100, 877, 15000)).toBe(1316)
  })

  it('valeurs nulles : 0 €', () => {
    expect(montantDesCentiemes(0, 877, 900)).toBe(0)
    expect(montantDesCentiemes(300, 0, 900)).toBe(0)
  })

  it('refuse une durée, un tarif ou un coefficient non entier ou négatif', () => {
    expect(() => montantDesCentiemes(1.5, 877, 900)).toThrow('Durée invalide')
    expect(() => montantDesCentiemes(-1, 877, 900)).toThrow('Durée invalide')
    expect(() => montantDesCentiemes(100, 12.34, 900)).toThrow('Tarif de base invalide')
    expect(() => montantDesCentiemes(100, -1, 900)).toThrow('Tarif de base invalide')
    expect(() => montantDesCentiemes(100, 877, 0.5)).toThrow('Coefficient invalide')
  })

  it('reste exact pour des valeurs extrêmes (calcul en BigInt)', () => {
    // 100 000 h × 1 000,03 €/h × 9 999,9999 : le produit (≈ 10^20) dépasse 2^53.
    expect(montantDesCentiemes(10_000_000, 100_003, 99_999_999)).toBe(100_002_998_999_970)
  })
})
