import { describe, expect, it } from 'vitest'
import { calculerMontant, centiemesDHeure, montantDesCentiemes } from './remuneration'

// Tarifs de base FICTIFS ; coefficients en dix-millièmes (1,5 = 15 000).

describe('centiemesDHeure (D-044, D-046)', () => {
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

describe('montantDesCentiemes (D-044, D-046)', () => {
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

  it('reste exact pour des valeurs extrêmes (calcul en BigInt)', () => {
    // 100 000 h × 1 000,03 €/h × 9 999,9999 : le produit (≈ 10^20) dépasse 2^53.
    expect(montantDesCentiemes(10_000_000, 100_003, 99_999_999)).toBe(100_002_998_999_970)
  })
})

describe('calculerMontant (cahier des charges 3.5, D-040, D-043)', () => {
  it('demi-centime arrondi vers le haut : 195 min × 10,00 € × 0,09 = 2,925 € → 2,93 €', () => {
    expect(calculerMontant([{ code: 'ASTREINTE', minutesPayees: 195, dixMilliemes: 900 }], 1000)).toEqual({
      totalCentimes: 293,
      parts: [{ code: 'ASTREINTE', montantCentimes: 293 }],
    })
  })

  it('arrondi unique sur plusieurs tranches : 10,00 € + 6,666… € = 16,67 € (et non 10,00 + 6,67 arrondis séparément)', () => {
    const montant = calculerMontant(
      [
        { code: 'B', minutesPayees: 20, dixMilliemes: 20000 },
        { code: 'C', minutesPayees: 40, dixMilliemes: 15000 },
      ],
      1000,
    )
    expect(montant.totalCentimes).toBe(1667)
    expect(montant.parts).toEqual([
      { code: 'B', montantCentimes: 667 },
      { code: 'C', montantCentimes: 1000 },
    ])
  })

  it('arrondir une seule fois peut différer de la somme des arrondis : 0,5 + 0,5 centime → 1 centime', () => {
    // 1 min × 0,30 €/h × 1 = 0,5 centime pour chaque code ; total exact 1 centime.
    const montant = calculerMontant(
      [
        { code: 'A', minutesPayees: 1, dixMilliemes: 10000 },
        { code: 'B', minutesPayees: 1, dixMilliemes: 10000 },
      ],
      30,
    )
    expect(montant.totalCentimes).toBe(1)
    // Plus fort reste, à égalité dans l'ordre des termes : la somme des parts vaut le total.
    expect(montant.parts).toEqual([
      { code: 'A', montantCentimes: 1 },
      { code: 'B', montantCentimes: 0 },
    ])
  })

  it('arrondit le demi-centime vers le haut et en dessous vers le bas', () => {
    const un = (centimesParHeure: number) =>
      calculerMontant([{ code: 'A', minutesPayees: 1, dixMilliemes: 10000 }], centimesParHeure).totalCentimes
    expect(un(30)).toBe(1) // 0,5 centime → 1
    expect(un(90)).toBe(2) // 1,5 centime → 2
    expect(un(29)).toBe(0) // 0,483 centime → 0
    expect(un(89)).toBe(1) // 1,483 centime → 1
  })

  it('reste exact au-delà des entiers sûrs de JavaScript (calcul en BigInt)', () => {
    // 10 jours × 1 000,01 €/h × 9 999,9999 : le numérateur (1,44 × 10^17) dépasse 2^53.
    const montant = calculerMontant(
      [{ code: 'A', minutesPayees: 14_400, dixMilliemes: 99_999_999 }],
      100_001,
    )
    // Valeur exacte : 14 400 × 100 001 × 99 999 999 / 600 000 = 240 002 397 599,976 centimes.
    expect(montant.totalCentimes).toBe(240_002_397_600)
  })

  it('vaut 0 pour une durée, un tarif ou un coefficient nul', () => {
    expect(calculerMontant([{ code: 'ASTREINTE', minutesPayees: 0, dixMilliemes: 900 }], 1000).totalCentimes).toBe(0)
    expect(calculerMontant([{ code: 'A', minutesPayees: 60, dixMilliemes: 10000 }], 0).totalCentimes).toBe(0)
    expect(calculerMontant([{ code: 'A', minutesPayees: 60, dixMilliemes: 0 }], 1000).totalCentimes).toBe(0)
  })

  it('refuse une durée, un tarif ou un coefficient non entier ou négatif', () => {
    expect(() => calculerMontant([{ code: 'A', minutesPayees: 1.5, dixMilliemes: 1 }], 1)).toThrow('Durée invalide')
    expect(() => calculerMontant([{ code: 'A', minutesPayees: -1, dixMilliemes: 1 }], 1)).toThrow('Durée invalide')
    expect(() => calculerMontant([{ code: 'A', minutesPayees: 1, dixMilliemes: 0.5 }], 1)).toThrow('Coefficient invalide')
    expect(() => calculerMontant([{ code: 'A', minutesPayees: 1, dixMilliemes: 1 }], 12.34)).toThrow('Tarif de base invalide')
    expect(() => calculerMontant([{ code: 'A', minutesPayees: 1, dixMilliemes: 1 }], -1)).toThrow('Tarif de base invalide')
  })
})
