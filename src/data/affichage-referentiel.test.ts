import { describe, expect, it } from 'vitest'
import type { LigneHistoriqueGrade, LigneTarifBase } from './conversions'
import { estAdministrateur } from './conversions'
import {
  avecStatut,
  dateAConfirmer,
  enVigueurEtProchaine,
  gradeALaDate,
} from './affichage-referentiel'

function grade(id: string, gradeId: string, dateEffet: string): LigneHistoriqueGrade {
  return { id, user_id: 'u1', grade_id: gradeId, date_effet: dateEffet }
}

describe('avecStatut', () => {
  it('trie les tarifs de base d’un grade du plus récent au plus ancien, avec leur statut', () => {
    // Montants fictifs.
    const tarifs: LigneTarifBase[] = [
      { id: 't1', grade_id: 'sapeur', montant_horaire: 12, date_effet: '2026-01-01' },
      { id: 't2', grade_id: 'sapeur', montant_horaire: 12.5, date_effet: '2027-07-01' },
      { id: 't3', grade_id: 'sapeur', montant_horaire: 11, date_effet: '2025-01-01' },
    ]

    expect(
      avecStatut(tarifs, '2026-11-17').map(({ ligne, statut }) => [ligne.id, statut]),
    ).toEqual([
      ['t2', 'a_venir'],
      ['t1', 'en_vigueur'],
      ['t3', 'passe'],
    ])
  })

  it('marque le grade actuel et le grade à venir de l’historique (5.1)', () => {
    const historique = [
      grade('h1', 'sapeur', '2025-01-01'),
      grade('h3', 'sergent', '2027-03-01'),
      grade('h2', 'caporal', '2026-07-01'),
    ]

    expect(
      avecStatut(historique, '2026-11-17').map(({ ligne, statut }) => [ligne.id, statut]),
    ).toEqual([
      ['h3', 'a_venir'],
      ['h2', 'en_vigueur'],
      ['h1', 'passe'],
    ])
  })

  it('ne modifie pas la liste reçue', () => {
    const historique = [grade('h1', 'sapeur', '2025-01-01'), grade('h2', 'caporal', '2026-07-01')]
    avecStatut(historique, '2026-11-17')

    expect(historique.map((l) => l.id)).toEqual(['h1', 'h2'])
  })
})

describe('gradeALaDate', () => {
  const historique = [grade('h1', 'sapeur', '2025-01-01'), grade('h2', 'caporal', '2026-07-01')]

  it('renvoie la ligne du grade en vigueur à la date', () => {
    expect(gradeALaDate(historique, '2026-06-30')?.id).toBe('h1')
    expect(gradeALaDate(historique, '2026-07-01')?.id).toBe('h2')
  })

  it('renvoie null sans grade renseigné à la date (activités en « taux manquant »)', () => {
    expect(gradeALaDate(historique, '2024-12-31')).toBeNull()
    expect(gradeALaDate([], '2026-11-17')).toBeNull()
  })
})

describe('enVigueurEtProchaine (listes de la grille de taux, 6.4)', () => {
  // Coefficients fictifs, volontairement dans le désordre.
  const lignes = [
    { id: 'c2', date_effet: '2026-01-01' },
    { id: 'c3', date_effet: '2027-07-01' },
    { id: 'c1', date_effet: '2025-01-01' },
    { id: 'c4', date_effet: '2028-01-01' },
  ]

  it('ligne en vigueur à la date, et la plus proche des lignes à venir', () => {
    const { enVigueur, prochaine } = enVigueurEtProchaine(lignes, '2026-11-17')
    expect(enVigueur?.id).toBe('c2')
    expect(prochaine?.id).toBe('c3')
  })

  it('une ligne prend effet le jour même de sa date d’effet', () => {
    expect(enVigueurEtProchaine(lignes, '2027-07-01').enVigueur?.id).toBe('c3')
  })

  it('aucune ligne en vigueur avant la première ; aucune à venir après la dernière', () => {
    expect(enVigueurEtProchaine(lignes, '2024-12-31')).toEqual({
      enVigueur: null,
      prochaine: lignes[2],
    })
    expect(enVigueurEtProchaine(lignes, '2028-06-01').prochaine).toBeNull()
    expect(enVigueurEtProchaine([], '2026-11-17')).toEqual({ enVigueur: null, prochaine: null })
  })
})

describe('dateAConfirmer (D-020, D-021)', () => {
  // 17/11/2026 à 10:00, heure de Paris.
  const maintenant = new Date('2026-11-17T09:00:00Z')

  it('nouvelle ligne à une date passée (la date du jour comprise) : confirmation sur cette date', () => {
    expect(dateAConfirmer(null, '2026-11-17', maintenant)).toBe('2026-11-17')
    expect(dateAConfirmer(null, '2025-01-01', maintenant)).toBe('2025-01-01')
  })

  it('nouvelle ligne à une date future : aucune confirmation', () => {
    expect(dateAConfirmer(null, '2026-11-18', maintenant)).toBeNull()
  })

  it('correction : confirmation si l’ancienne OU la nouvelle date est passée', () => {
    // Ancienne passée, nouvelle future : les montants changent dès l'ancienne.
    expect(dateAConfirmer('2026-01-01', '2027-01-01', maintenant)).toBe('2026-01-01')
    // Ancienne future, nouvelle passée.
    expect(dateAConfirmer('2027-01-01', '2026-03-01', maintenant)).toBe('2026-03-01')
  })

  it('correction entre deux dates passées : la plus ancienne est citée', () => {
    expect(dateAConfirmer('2025-06-01', '2025-02-01', maintenant)).toBe('2025-02-01')
    expect(dateAConfirmer('2025-02-01', '2025-06-01', maintenant)).toBe('2025-02-01')
  })

  it('correction entre deux dates futures : aucune confirmation', () => {
    expect(dateAConfirmer('2027-01-01', '2027-06-01', maintenant)).toBeNull()
  })

  it('suppression (nouvelle date absente) : confirmation si la date supprimée est passée', () => {
    expect(dateAConfirmer('2026-01-01', null, maintenant)).toBe('2026-01-01')
    expect(dateAConfirmer('2027-01-01', null, maintenant)).toBeNull()
  })

  it('se fonde sur la date de Paris : le 01/01 à 00:30 à Paris, le 01/01 est passé', () => {
    const minuitTrente = new Date('2026-12-31T23:30:00Z') // 01/01/2027 00:30 à Paris
    expect(dateAConfirmer(null, '2027-01-01', minuitTrente)).toBe('2027-01-01')
  })
})

describe('estAdministrateur', () => {
  it('exige le rôle admin ET un compte actif (règle de is_admin())', () => {
    expect(estAdministrateur({ role: 'admin', actif: true })).toBe(true)
    expect(estAdministrateur({ role: 'admin', actif: false })).toBe(false)
    expect(estAdministrateur({ role: 'user', actif: true })).toBe(false)
  })
})
