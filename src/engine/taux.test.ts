import { describe, expect, it } from 'vitest'
import { paris } from './aides-test'
import {
  dateParis,
  estDateEffetPassee,
  gradeEnVigueur,
  ligneEnVigueur,
  prochaineLigne,
  resoudreTarifs,
  statutLigne,
  tarifBaseEnVigueur,
  tarifsDuGrade,
  coefficientEnVigueur,
  coefficientsDuCode,
} from './taux'
import type { Coefficient, HistoriqueGrade, TarifBase, Tarifs } from './types'

// Tous les tarifs de base de ce fichier sont fictifs.

describe('dateParis', () => {
  it("donne la date calendaire de Paris, en été comme en hiver", () => {
    expect(dateParis(paris('2026-06-26 08:00'))).toBe('2026-06-26')
    expect(dateParis(paris('2026-01-15 12:00'))).toBe('2026-01-15')
  })

  it('le 31/12 à 23:30 à Paris (22:30 UTC) reste le 31/12', () => {
    const instant = paris('2026-12-31 23:30')

    expect(instant.toISOString()).toBe('2026-12-31T22:30:00.000Z')
    expect(dateParis(instant)).toBe('2026-12-31')
  })

  it('le 01/01 à 00:30 à Paris est le 01/01, alors que la date UTC est encore le 31/12', () => {
    const instant = paris('2027-01-01 00:30')

    expect(instant.toISOString()).toBe('2026-12-31T23:30:00.000Z')
    expect(dateParis(instant)).toBe('2027-01-01')
  })

  it("en été, 01:30 à Paris est la veille en UTC mais bien le jour même à Paris", () => {
    const instant = paris('2026-07-01 01:30')

    expect(instant.toISOString()).toBe('2026-06-30T23:30:00.000Z')
    expect(dateParis(instant)).toBe('2026-07-01')
  })
})

describe('gradeEnVigueur', () => {
  const historique: HistoriqueGrade[] = [
    { gradeId: 'caporal', dateEffet: '2026-07-01' },
    { gradeId: 'sapeur', dateEffet: '2025-01-01' },
  ]

  it("renvoie null avant la première date d'effet", () => {
    expect(gradeEnVigueur(historique, '2024-12-31')).toBeNull()
  })

  it("renvoie le grade dont la date d'effet est la plus récente avant la date", () => {
    expect(gradeEnVigueur(historique, '2025-01-01')).toBe('sapeur')
    expect(gradeEnVigueur(historique, '2026-06-30')).toBe('sapeur')
  })

  it("applique le nouveau grade dès le jour de sa date d'effet", () => {
    expect(gradeEnVigueur(historique, '2026-07-01')).toBe('caporal')
    expect(gradeEnVigueur(historique, '2030-01-01')).toBe('caporal')
  })

  it('renvoie null pour un historique vide', () => {
    expect(gradeEnVigueur([], '2026-06-26')).toBeNull()
  })
})

describe('tarifBaseEnVigueur et coefficientEnVigueur (D-041)', () => {
  const tarifsBase: TarifBase[] = [
    { gradeId: 'sapeur', centimesParHeure: 1100, dateEffet: '2027-01-01' },
    { gradeId: 'sapeur', centimesParHeure: 1000, dateEffet: '2026-01-01' },
    { gradeId: 'caporal', centimesParHeure: 1200, dateEffet: '2026-01-01' },
  ]
  const coefficients: Coefficient[] = [
    { code: 'B', dixMilliemes: 20000, dateEffet: '2026-01-01' },
    { code: 'B', dixMilliemes: 22000, dateEffet: '2027-01-01' },
    { code: 'ASTREINTE', dixMilliemes: 900, dateEffet: '2026-01-01' },
  ]

  it('choisit la ligne du bon grade ou du bon code', () => {
    expect(tarifBaseEnVigueur(tarifsBase, 'caporal', '2026-06-26')).toBe(1200)
    expect(coefficientEnVigueur(coefficients, 'ASTREINTE', '2026-06-26')).toBe(900)
  })

  it("garde l'ancienne ligne jusqu'à la veille de la nouvelle date d'effet", () => {
    expect(tarifBaseEnVigueur(tarifsBase, 'sapeur', '2026-12-31')).toBe(1000)
    expect(coefficientEnVigueur(coefficients, 'B', '2026-12-31')).toBe(20000)
  })

  it("applique la nouvelle ligne dès le jour de sa date d'effet", () => {
    expect(tarifBaseEnVigueur(tarifsBase, 'sapeur', '2027-01-01')).toBe(1100)
    expect(coefficientEnVigueur(coefficients, 'B', '2027-01-01')).toBe(22000)
  })

  it("renvoie null sans ligne, ou avant la première date d'effet", () => {
    expect(tarifBaseEnVigueur(tarifsBase, 'sergent', '2026-06-26')).toBeNull()
    expect(tarifBaseEnVigueur(tarifsBase, 'sapeur', '2025-12-31')).toBeNull()
    expect(coefficientEnVigueur(coefficients, 'A', '2026-06-26')).toBeNull()
  })

  it('tarifsDuGrade et coefficientsDuCode ne gardent que leurs lignes, objets reçus compris', () => {
    expect(tarifsDuGrade(tarifsBase, 'sapeur')).toEqual([tarifsBase[0], tarifsBase[1]])
    expect(coefficientsDuCode(coefficients, 'B')).toEqual([coefficients[0], coefficients[1]])
  })
})

describe('resoudreTarifs (cahier des charges 3.5, D-040)', () => {
  const historique: HistoriqueGrade[] = [{ gradeId: 'sapeur', dateEffet: '2025-01-01' }]
  const tarifs: Tarifs = {
    tarifsBase: [
      { gradeId: 'sapeur', centimesParHeure: 1000, dateEffet: '2026-01-01' },
      { gradeId: 'sapeur', centimesParHeure: 1100, dateEffet: '2027-01-01' },
      { gradeId: 'caporal', centimesParHeure: 1200, dateEffet: '2025-01-01' },
    ],
    coefficients: [
      { code: 'A', dixMilliemes: 10000, dateEffet: '2026-01-01' },
      { code: 'A', dixMilliemes: 11000, dateEffet: '2027-01-01' },
    ],
  }

  function resoudre(debut: string, grades: HistoriqueGrade[] = historique) {
    const resolus = resoudreTarifs(paris(debut), ['A', 'B'], grades, tarifs)
    return {
      base: resolus.centimesParHeure,
      a: resolus.coefficients.get('A'),
      b: resolus.coefficients.get('B'),
    }
  }

  it("une activité antérieure à la nouvelle date d'effet garde les anciennes lignes", () => {
    expect(resoudre('2026-12-15 10:00')).toEqual({ base: 1000, a: 10000, b: null })
  })

  it("une activité qui commence le jour de la date d'effet prend les nouvelles lignes", () => {
    expect(resoudre('2027-01-01 10:00')).toEqual({ base: 1100, a: 11000, b: null })
  })

  it('frontière de fuseau : début le 31/12 à 23:30 (Paris) → anciennes lignes', () => {
    expect(resoudre('2026-12-31 23:30')).toEqual({ base: 1000, a: 10000, b: null })
  })

  it('frontière de fuseau, cas miroir : début le 01/01 à 00:30 (Paris, 31/12 à 23:30 UTC) → nouvelles lignes', () => {
    expect(resoudre('2027-01-01 00:30')).toEqual({ base: 1100, a: 11000, b: null })
  })

  it('changement de grade au 01/01/2027 : tarif de base du grade en vigueur à la date de début', () => {
    const avecPromotion: HistoriqueGrade[] = [
      { gradeId: 'sapeur', dateEffet: '2025-01-01' },
      { gradeId: 'caporal', dateEffet: '2027-01-01' },
    ]
    expect(resoudre('2026-12-31 23:30', avecPromotion).base).toBe(1000)
    expect(resoudre('2027-01-01 00:30', avecPromotion).base).toBe(1200)
  })

  it("tarif de base null sans grade en vigueur, ou sans tarif pour le grade à la date", () => {
    expect(resoudre('2024-06-26 08:00').base).toBeNull()
    expect(resoudre('2026-06-26 08:00', []).base).toBeNull()
    expect(resoudre('2025-06-26 08:00').base).toBeNull()
  })
})

describe('ligneEnVigueur et prochaineLigne', () => {
  // Ordre volontairement mélangé : le résultat ne dépend pas de l'ordre reçu.
  const lignes = [
    { id: 'b', dateEffet: '2026-07-01' },
    { id: 'c', dateEffet: '2027-07-01' },
    { id: 'a', dateEffet: '2026-01-01' },
    { id: 'd', dateEffet: '2028-01-01' },
  ]

  it('renvoie la ligne en vigueur, objet reçu compris (pour afficher sa date d’effet)', () => {
    expect(ligneEnVigueur(lignes, '2026-06-30')).toBe(lignes[2])
    expect(ligneEnVigueur(lignes, '2026-07-01')?.id).toBe('b')
    expect(ligneEnVigueur(lignes, '2027-12-31')?.id).toBe('c')
  })

  it('renvoie null avant la première date d’effet, ou pour une liste vide', () => {
    expect(ligneEnVigueur(lignes, '2025-12-31')).toBeNull()
    expect(ligneEnVigueur([], '2026-06-30')).toBeNull()
  })

  it('renvoie la prochaine ligne strictement future, la plus proche', () => {
    expect(prochaineLigne(lignes, '2026-06-30')?.id).toBe('b')
    expect(prochaineLigne(lignes, '2026-07-01')?.id).toBe('c')
    expect(prochaineLigne(lignes, '2025-01-01')?.id).toBe('a')
  })

  it('renvoie null quand aucune ligne n’est future', () => {
    expect(prochaineLigne(lignes, '2028-01-01')).toBeNull()
    expect(prochaineLigne([], '2026-06-30')).toBeNull()
  })
})

describe('statutLigne', () => {
  const lignes = [{ dateEffet: '2025-01-01' }, { dateEffet: '2026-07-01' }, { dateEffet: '2027-01-01' }]
  const aujourdhui = '2026-11-17'

  it('marque « en vigueur » la seule ligne retenue à la date', () => {
    expect(statutLigne(lignes, lignes[1], aujourdhui)).toBe('en_vigueur')
  })

  it('marque « passé » une ligne antérieure remplacée depuis', () => {
    expect(statutLigne(lignes, lignes[0], aujourdhui)).toBe('passe')
  })

  it('marque « à venir » une ligne future', () => {
    expect(statutLigne(lignes, lignes[2], aujourdhui)).toBe('a_venir')
  })

  it('une ligne datée du jour même est « en vigueur »', () => {
    expect(statutLigne(lignes, lignes[1], '2026-07-01')).toBe('en_vigueur')
    expect(statutLigne(lignes, lignes[0], '2026-07-01')).toBe('passe')
  })

  it('sans ligne en vigueur, toutes les lignes sont « à venir »', () => {
    expect(lignes.map((ligne) => statutLigne(lignes, ligne, '2024-12-31'))).toEqual([
      'a_venir',
      'a_venir',
      'a_venir',
    ])
  })
})

describe('estDateEffetPassee', () => {
  it('la date du jour à Paris est passée ; le lendemain est futur', () => {
    const maintenant = paris('2026-11-17 10:00')

    expect(estDateEffetPassee('2026-11-16', maintenant)).toBe(true)
    expect(estDateEffetPassee('2026-11-17', maintenant)).toBe(true)
    expect(estDateEffetPassee('2026-11-18', maintenant)).toBe(false)
  })

  it('se fonde sur la date de Paris, pas sur la date UTC', () => {
    // 01/01/2027 à 00:30 à Paris = 31/12/2026 à 23:30 UTC.
    const maintenant = paris('2027-01-01 00:30')

    expect(estDateEffetPassee('2027-01-01', maintenant)).toBe(true)
  })
})
