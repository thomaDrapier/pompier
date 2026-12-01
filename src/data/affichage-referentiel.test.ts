import { describe, expect, it } from 'vitest'
import type { LigneHistoriqueGrade, LigneTarifBase } from './conversions'
import { estAdministrateur } from './conversions'
import { avecStatut, gradeALaDate } from './affichage-referentiel'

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

describe('estAdministrateur', () => {
  it('exige le rôle admin ET un compte actif (règle de is_admin())', () => {
    expect(estAdministrateur({ role: 'admin', actif: true })).toBe(true)
    expect(estAdministrateur({ role: 'admin', actif: false })).toBe(false)
    expect(estAdministrateur({ role: 'user', actif: true })).toBe(false)
  })
})
