import { describe, expect, it } from 'vitest'
import { paris, plageParis } from './aides-test'
import {
  codeDeTranche,
  decouperIntervention,
  dureePayeeIntervention,
  minutesIntervention,
} from './tranches'

// Mardi 23/06/2026, samedi 27/06/2026, dimanche 28/06/2026 ; vendredi 01/05/2026 (férié).

describe('dureePayeeIntervention (règlement p. 40, art. 24)', () => {
  it('la première heure est due', () => {
    expect(dureePayeeIntervention(1)).toBe(60)
    expect(dureePayeeIntervention(35)).toBe(60)
    expect(dureePayeeIntervention(59)).toBe(60)
    expect(dureePayeeIntervention(60)).toBe(60)
  })

  it('au-delà, tout quart d’heure commencé est dû', () => {
    expect(dureePayeeIntervention(61)).toBe(75)
    expect(dureePayeeIntervention(65)).toBe(75)
    expect(dureePayeeIntervention(75)).toBe(75)
    expect(dureePayeeIntervention(76)).toBe(90)
    expect(dureePayeeIntervention(77)).toBe(90)
  })

  it('refuse une durée nulle, négative ou non entière', () => {
    expect(() => dureePayeeIntervention(0)).toThrow('Durée invalide')
    expect(() => dureePayeeIntervention(-5)).toThrow('Durée invalide')
    expect(() => dureePayeeIntervention(1.5)).toThrow('Durée invalide')
  })
})

describe('codeDeTranche (règlement p. 40, art. 23)', () => {
  it('jour ordinaire : A de 7 h à 22 h, B la nuit', () => {
    expect(codeDeTranche(paris('2026-06-23 07:00').getTime())).toBe('A')
    expect(codeDeTranche(paris('2026-06-23 21:59').getTime())).toBe('A')
    expect(codeDeTranche(paris('2026-06-23 22:00').getTime())).toBe('B')
    expect(codeDeTranche(paris('2026-06-23 06:59').getTime())).toBe('B')
  })

  it('dimanche et jour férié : C de jour, B la nuit (pas de cumul)', () => {
    expect(codeDeTranche(paris('2026-06-28 10:00').getTime())).toBe('C')
    expect(codeDeTranche(paris('2026-06-28 23:00').getTime())).toBe('B')
    expect(codeDeTranche(paris('2026-05-01 10:00').getTime())).toBe('C')
    expect(codeDeTranche(paris('2026-05-01 22:00').getTime())).toBe('B')
  })

  it('le jour s’apprécie en heure de Paris (01/05 à 07:30 Paris = 05:30 UTC)', () => {
    expect(codeDeTranche(paris('2026-05-01 07:30').getTime())).toBe('C')
    expect(codeDeTranche(paris('2026-04-30 21:30').getTime())).toBe('A')
  })
})

describe('decouperIntervention', () => {
  it('ne découpe pas une intervention entièrement de jour', () => {
    expect(decouperIntervention(plageParis('2026-06-23 14:00', '2026-06-23 15:05'))).toEqual([
      { ...plageParis('2026-06-23 14:00', '2026-06-23 15:05'), code: 'A' },
    ])
  })

  it('découpe à 22 h et à 7 h, tranches contiguës couvrant toute la plage', () => {
    expect(decouperIntervention(plageParis('2026-06-23 21:00', '2026-06-24 08:00'))).toEqual([
      { ...plageParis('2026-06-23 21:00', '2026-06-23 22:00'), code: 'A' },
      { ...plageParis('2026-06-23 22:00', '2026-06-24 07:00'), code: 'B' },
      { ...plageParis('2026-06-24 07:00', '2026-06-24 08:00'), code: 'A' },
    ])
  })

  it('une intervention qui commence ou finit pile à une limite n’a pas de tranche vide', () => {
    expect(decouperIntervention(plageParis('2026-06-23 22:00', '2026-06-24 07:00'))).toEqual([
      { ...plageParis('2026-06-23 22:00', '2026-06-24 07:00'), code: 'B' },
    ])
  })

  it('le jour de chaque tranche est apprécié séparément : samedi A puis dimanche C', () => {
    const tranches = decouperIntervention(plageParis('2026-06-27 21:00', '2026-06-28 08:00'))
    expect(tranches.map((t) => t.code)).toEqual(['A', 'B', 'C'])
  })
})

describe('minutesIntervention', () => {
  it('21 h 50 → 22 h 20 : 10 min A et 20 min B réelles, 30 min ajoutées au tarif A', () => {
    expect(minutesIntervention(plageParis('2026-06-23 21:50', '2026-06-23 22:20'))).toEqual([
      { code: 'A', minutesReelles: 10, minutesPayees: 40 },
      { code: 'B', minutesReelles: 20, minutesPayees: 20 },
    ])
  })

  it('le temps ajouté va au tarif de la tranche de début, même s’il est de nuit', () => {
    expect(minutesIntervention(plageParis('2026-06-24 06:40', '2026-06-24 07:20'))).toEqual([
      { code: 'A', minutesReelles: 20, minutesPayees: 20 },
      { code: 'B', minutesReelles: 20, minutesPayees: 40 },
    ])
  })

  it('regroupe les tranches d’un même code (A, B, A)', () => {
    expect(minutesIntervention(plageParis('2026-06-23 21:00', '2026-06-24 08:00'))).toEqual([
      { code: 'A', minutesReelles: 120, minutesPayees: 120 },
      { code: 'B', minutesReelles: 540, minutesPayees: 540 },
    ])
  })

  it("nuit du passage à l'heure d'hiver (25/10/2026) : 22 h → 7 h dure 10 h réelles", () => {
    expect(minutesIntervention(plageParis('2026-10-24 22:00', '2026-10-25 07:00'))).toEqual([
      { code: 'B', minutesReelles: 600, minutesPayees: 600 },
    ])
  })

  it("nuit du passage à l'heure d'été (28/03/2027) : 22 h → 7 h dure 8 h réelles", () => {
    expect(minutesIntervention(plageParis('2027-03-27 22:00', '2027-03-28 07:00'))).toEqual([
      { code: 'B', minutesReelles: 480, minutesPayees: 480 },
    ])
  })
})
