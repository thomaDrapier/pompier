import { describe, expect, it } from 'vitest'
import { dimancheDePaques, estJourFerie, joursFeries } from './feries'

describe('dimancheDePaques', () => {
  it('donne les dimanches de Pâques connus', () => {
    expect(dimancheDePaques(2024)).toBe('2024-03-31')
    expect(dimancheDePaques(2025)).toBe('2025-04-20')
    expect(dimancheDePaques(2026)).toBe('2026-04-05')
    expect(dimancheDePaques(2027)).toBe('2027-03-28')
    expect(dimancheDePaques(2028)).toBe('2028-04-16')
    // Dates extrêmes possibles : 22 mars (1818, 2285) et 25 avril (1943, 2038).
    expect(dimancheDePaques(2285)).toBe('2285-03-22')
    expect(dimancheDePaques(2038)).toBe('2038-04-25')
  })

  it('refuse une année hors du calendrier grégorien', () => {
    expect(() => dimancheDePaques(1500)).toThrow('Année invalide')
    expect(() => dimancheDePaques(2026.5)).toThrow('Année invalide')
  })
})

describe('joursFeries (D-040)', () => {
  it('2026 : les 11 jours fériés légaux, par ordre chronologique', () => {
    expect(joursFeries(2026)).toEqual([
      '2026-01-01',
      '2026-04-06', // lundi de Pâques
      '2026-05-01',
      '2026-05-08',
      '2026-05-14', // Ascension
      '2026-05-25', // lundi de Pentecôte
      '2026-07-14',
      '2026-08-15',
      '2026-11-01',
      '2026-11-11',
      '2026-12-25',
    ])
  })

  it('2027 : dates mobiles recalculées', () => {
    const feries = joursFeries(2027)
    expect(feries).toHaveLength(11)
    expect(feries).toContain('2027-03-29') // lundi de Pâques
    expect(feries).toContain('2027-05-06') // Ascension
    expect(feries).toContain('2027-05-17') // lundi de Pentecôte
  })

  it('2025 et 2028 : dates mobiles', () => {
    expect(joursFeries(2025)).toEqual(expect.arrayContaining(['2025-04-21', '2025-05-29', '2025-06-09']))
    expect(joursFeries(2028)).toEqual(expect.arrayContaining(['2028-04-17', '2028-05-25', '2028-06-05']))
  })

  it('Ascension qui tombe un 1er mai (2008) : 10 dates distinctes seulement', () => {
    expect(new Set(joursFeries(2008)).size).toBe(10)
  })
})

describe('estJourFerie', () => {
  it('reconnaît les jours fériés fixes et mobiles, et seulement eux', () => {
    expect(estJourFerie('2026-05-01')).toBe(true)
    expect(estJourFerie('2026-04-06')).toBe(true)
    expect(estJourFerie('2027-05-17')).toBe(true)
    expect(estJourFerie('2026-04-05')).toBe(false) // dimanche de Pâques : dimanche, pas férié en plus
    expect(estJourFerie('2026-05-02')).toBe(false)
    expect(estJourFerie('2026-12-26')).toBe(false)
  })
})
