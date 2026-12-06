import { describe, expect, it } from 'vitest'
import { paris, plageParis } from './aides-test'
import {
  codeDeTranche,
  decouperIntervention,
  dureePayeeIntervention,
  minutesIntervention,
  plagePayeeIntervention,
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

describe('plagePayeeIntervention (D-044)', () => {
  it('fin payée = début + durée payée', () => {
    expect(plagePayeeIntervention(plageParis('2026-06-23 08:00', '2026-06-23 08:45'))).toEqual(
      plageParis('2026-06-23 08:00', '2026-06-23 09:00'),
    )
    expect(plagePayeeIntervention(plageParis('2026-06-23 14:05', '2026-06-23 15:22'))).toEqual(
      plageParis('2026-06-23 14:05', '2026-06-23 15:35'),
    )
  })

  it("nuit du passage à l'heure d'hiver (25/10/2026) : 02:30 → 02:40 heure d'été, payée jusqu'à 02:30 heure d'hiver", () => {
    // 02:30 heure d'été (00:30 UTC) + 60 min réelles = 01:30 UTC = 02:30 heure d'hiver.
    const debut = Date.UTC(2026, 9, 25, 0, 30)
    const plage = { debut, fin: debut + 10 * 60_000 }
    expect(plagePayeeIntervention(plage)).toEqual({ debut, fin: Date.UTC(2026, 9, 25, 1, 30) })
  })
})

describe('minutesIntervention', () => {
  it('21 h 50 → 22 h 20 : plage payée 21 h 50 → 22 h 50, le temps ajouté tombe au tarif B (D-044)', () => {
    expect(minutesIntervention(plageParis('2026-06-23 21:50', '2026-06-23 22:20'))).toEqual([
      { code: 'A', minutesReelles: 10, minutesPayees: 10 },
      { code: 'B', minutesReelles: 20, minutesPayees: 50 },
    ])
  })

  it('06 h 40 → 07 h 20 : le temps ajouté tombe après 7 h, au tarif A (D-044)', () => {
    expect(minutesIntervention(plageParis('2026-06-24 06:40', '2026-06-24 07:20'))).toEqual([
      { code: 'A', minutesReelles: 20, minutesPayees: 40 },
      { code: 'B', minutesReelles: 20, minutesPayees: 20 },
    ])
  })

  it('21 h 40 → 21 h 55 : un code présent seulement dans la plage payée a 0 minute réelle', () => {
    expect(minutesIntervention(plageParis('2026-06-23 21:40', '2026-06-23 21:55'))).toEqual([
      { code: 'A', minutesReelles: 15, minutesPayees: 20 },
      { code: 'B', minutesReelles: 0, minutesPayees: 40 },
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
