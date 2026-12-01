// Scénarios du règlement intérieur (D-040), de bout en bout par
// calculerActivites, avec les coefficients du règlement (A = 1, B = 2,
// C = 1,5, D = 0,75, ASTREINTE = 0,09) et un tarif de base FICTIF de
// 10,00 €/h : A = 10,00 €/h, B = 20,00 €/h, C = 15,00 €/h.
//
// Jours utilisés : mardi 23/06/2026, vendredi 26/06/2026, samedi 27/06/2026,
// dimanche 28/06/2026, lundi 29/06/2026.

import { describe, expect, it } from 'vitest'
import { paris, tarifsReglement } from './aides-test'
import { calculerActivites, totaliser } from './index'
import type { ActiviteEntree, HistoriqueGrade, Nature, Tarifs } from './index'

const natures: Nature[] = [
  { id: 'astreinte', estAstreinte: true, estIntervention: false, codeTarif: null },
  { id: 'intervention', estAstreinte: false, estIntervention: true, codeTarif: null },
  { id: 'manoeuvre', estAstreinte: false, estIntervention: false, codeTarif: 'D' },
  { id: 'reunion', estAstreinte: false, estIntervention: false, codeTarif: null },
]
const historique: HistoriqueGrade[] = [{ gradeId: 'sapeur', dateEffet: '2025-01-01' }]

let compteur = 0
function activite(natureId: string, debut: string, fin: string): ActiviteEntree {
  compteur += 1
  return { id: `x${compteur}`, natureId, debut: paris(debut), fin: paris(fin) }
}

function calculer(activites: ActiviteEntree[], tarifs: Tarifs = tarifsReglement) {
  return calculerActivites(activites, natures, historique, tarifs)
}

/** Intervention seule : code, minutes réelles, minutes payées et montant de chaque code, et montant total. */
function intervention(debut: string, fin: string, tarifs: Tarifs = tarifsReglement) {
  const [resultat] = calculer([activite('intervention', debut, fin)], tarifs)
  return {
    detail: resultat.detailTarifs.map(({ code, minutesReelles, minutesPayees }) => [
      code,
      minutesReelles,
      minutesPayees,
    ]),
    montant: resultat.montantCentimes,
    statut: resultat.statut,
  }
}

describe('interventions : tarifs A, B, C (art. 23)', () => {
  it('21 h → 23 h en semaine : 60 min A + 60 min B = 30,00 €', () => {
    expect(intervention('2026-06-23 21:00', '2026-06-23 23:00')).toEqual({
      detail: [
        ['A', 60, 60],
        ['B', 60, 60],
      ],
      montant: 3000,
      statut: 'ok',
    })
  })

  it('dimanche 10 h → 11 h : tarif C = 15,00 €', () => {
    expect(intervention('2026-06-28 10:00', '2026-06-28 11:00')).toMatchObject({
      detail: [['C', 60, 60]],
      montant: 1500,
    })
  })

  it('dimanche 21 h 30 → 22 h 30 : 30 min C + 30 min B = 17,50 €', () => {
    expect(intervention('2026-06-28 21:30', '2026-06-28 22:30')).toMatchObject({
      detail: [
        ['B', 30, 30],
        ['C', 30, 30],
      ],
      montant: 1750,
    })
  })

  it('samedi 23 h → dimanche 1 h : tout en tarif B = 40,00 €', () => {
    expect(intervention('2026-06-27 23:00', '2026-06-28 01:00')).toMatchObject({
      detail: [['B', 120, 120]],
      montant: 4000,
    })
  })

  it.each([
    ['1er mai 2026 (vendredi)', '2026-05-01'],
    ['1er mai 2027 (samedi)', '2027-05-01'],
    ['lundi de Pâques 2026', '2026-04-06'],
    ['lundi de Pâques 2027', '2027-03-29'],
    ['lundi de Pentecôte 2026', '2026-05-25'],
    ['lundi de Pentecôte 2027', '2027-05-17'],
  ])('%s : tarif C de jour', (_libelle, jour) => {
    expect(intervention(`${jour} 10:00`, `${jour} 11:00`)).toMatchObject({
      detail: [['C', 60, 60]],
      montant: 1500,
    })
  })

  it('jour férié de nuit : tarif B (pas de cumul)', () => {
    expect(intervention('2026-05-01 22:00', '2026-05-01 23:00')).toMatchObject({
      detail: [['B', 60, 60]],
      montant: 2000,
    })
  })
})

describe('interventions : durée payée (art. 24)', () => {
  it('14 h 00 → 14 h 35 : 60 min payées au tarif A = 10,00 €', () => {
    expect(intervention('2026-06-23 14:00', '2026-06-23 14:35')).toMatchObject({
      detail: [['A', 35, 60]],
      montant: 1000,
    })
  })

  it('14 h 00 → 15 h 05 : 75 min payées au tarif A = 12,50 €', () => {
    expect(intervention('2026-06-23 14:00', '2026-06-23 15:05')).toMatchObject({
      detail: [['A', 65, 75]],
      montant: 1250,
    })
  })

  it('21 h 50 → 22 h 20 : 10 min A et 20 min B réelles, plus 30 min ajoutées au tarif A', () => {
    const [resultat] = calculer([activite('intervention', '2026-06-23 21:50', '2026-06-23 22:20')])
    expect(resultat).toMatchObject({
      dureeDeclareeMin: 30,
      dureePayeeMin: 60,
      // 40 min × 10,00 €/h + 20 min × 20,00 €/h = 6,666… + 6,666… = 13,333… → 13,33 €
      montantCentimes: 1333,
      detailTarifs: [
        { code: 'A', minutesReelles: 10, minutesPayees: 40, montantCentimes: 667 },
        { code: 'B', minutesReelles: 20, minutesPayees: 20, montantCentimes: 666 },
      ],
    })
  })
})

describe("interventions : changement d'heure", () => {
  it("nuit du passage à l'heure d'hiver (heure en plus) : samedi 23 h → dimanche 8 h = 9 h B + 1 h C", () => {
    const [resultat] = calculer([activite('intervention', '2026-10-24 23:00', '2026-10-25 08:00')])
    expect(resultat).toMatchObject({
      dureeDeclareeMin: 600,
      dureePayeeMin: 600,
      // 540 min × 20,00 €/h + 60 min × 15,00 €/h = 180,00 + 15,00
      montantCentimes: 19500,
      detailTarifs: [
        { code: 'B', minutesReelles: 540, minutesPayees: 540 },
        { code: 'C', minutesReelles: 60, minutesPayees: 60 },
      ],
    })
  })

  it("nuit du passage à l'heure d'été (heure en moins) : samedi 22 h → dimanche 7 h = 8 h B", () => {
    const [resultat] = calculer([activite('intervention', '2027-03-27 22:00', '2027-03-28 07:00')])
    expect(resultat).toMatchObject({
      dureeDeclareeMin: 480,
      dureePayeeMin: 480,
      montantCentimes: 16000,
      detailTarifs: [{ code: 'B', minutesReelles: 480, minutesPayees: 480 }],
    })
  })
})

describe('astreinte et intervention (art. 25, section 3.4)', () => {
  it('astreinte payée sur sa durée nette réelle ; intervention payée selon ses propres règles', () => {
    const [astreinte, interventionPendant] = calculer([
      activite('astreinte', '2026-06-23 18:00', '2026-06-24 08:00'),
      activite('intervention', '2026-06-23 23:00', '2026-06-23 23:40'),
    ])
    expect(astreinte).toMatchObject({
      modeCalcul: 'astreinte',
      dureeDeclareeMin: 840,
      // Déduction sur la durée réelle (40 min), pas sur la durée payée (60 min).
      dureeDeduiteMin: 40,
      dureeNetteMin: 800,
      dureePayeeMin: 800,
      // 800 min × 10,00 €/h × 0,09 = 12,00 €, sans majoration de nuit.
      montantCentimes: 1200,
      detailTarifs: [{ code: 'ASTREINTE', minutesReelles: 800, minutesPayees: 800, montantCentimes: 1200 }],
    })
    expect(interventionPendant).toMatchObject({
      modeCalcul: 'intervention',
      dureeDeclareeMin: 40,
      dureePayeeMin: 60,
      montantCentimes: 2000,
      detailTarifs: [{ code: 'B', minutesReelles: 40, minutesPayees: 60, montantCentimes: 2000 }],
    })
  })

  it('exemple chiffré du cahier des charges (3.5)', () => {
    const resultats = calculer([
      activite('astreinte', '2026-06-26 08:00', '2026-06-26 12:00'),
      activite('intervention', '2026-06-26 08:00', '2026-06-26 08:45'),
      activite('intervention', '2026-06-26 14:05', '2026-06-26 15:22'),
      activite('intervention', '2026-06-28 21:50', '2026-06-28 22:20'),
      activite('manoeuvre', '2026-06-29 09:00', '2026-06-29 11:00'),
    ])
    expect(resultats.map((r) => r.montantCentimes)).toEqual([293, 1000, 1500, 1667, 1500])
    expect(resultats[0].dureeNetteMin).toBe(195)
    expect(totaliser(resultats, natures).parCodeTarif).toEqual([
      { code: 'A', minutesReelles: 122, minutesPayees: 150, montantCentimes: 2500 },
      { code: 'B', minutesReelles: 20, minutesPayees: 20, montantCentimes: 667 },
      { code: 'C', minutesReelles: 10, minutesPayees: 40, montantCentimes: 1000 },
      { code: 'D', minutesReelles: 120, minutesPayees: 120, montantCentimes: 1500 },
      { code: 'ASTREINTE', minutesReelles: 195, minutesPayees: 195, montantCentimes: 293 },
    ])
  })
})

describe('autres natures (taux fixe) et taux manquant', () => {
  it('taux fixe avec le code D : 2 h × 10,00 € × 0,75 = 15,00 €, sans majoration le dimanche', () => {
    const [semaine, dimanche] = calculer([
      activite('manoeuvre', '2026-06-29 09:00', '2026-06-29 11:00'),
      activite('manoeuvre', '2026-06-28 21:00', '2026-06-28 23:00'),
    ])
    expect(semaine).toMatchObject({
      modeCalcul: 'taux_fixe',
      dureePayeeMin: 120,
      montantCentimes: 1500,
      detailTarifs: [{ code: 'D', minutesReelles: 120, minutesPayees: 120, montantCentimes: 1500 }],
    })
    expect(dimanche.montantCentimes).toBe(1500)
  })

  it('nature à taux fixe sans code de tarif : « taux manquant », aucun détail', () => {
    const [resultat] = calculer([activite('reunion', '2026-06-29 18:00', '2026-06-29 19:00')])
    expect(resultat).toMatchObject({
      modeCalcul: 'taux_fixe',
      statut: 'taux_manquant',
      tarifBaseCentimesParHeure: 1000,
      detailTarifs: [],
      montantCentimes: null,
    })
  })

  it('coefficient manquant pour un code nécessaire : « taux manquant », minutes conservées', () => {
    const sansC: Tarifs = {
      ...tarifsReglement,
      coefficients: tarifsReglement.coefficients.filter((c) => c.code !== 'C'),
    }
    expect(intervention('2026-06-28 10:00', '2026-06-28 11:00', sansC)).toEqual({
      detail: [['C', 60, 60]],
      montant: null,
      statut: 'taux_manquant',
    })
    // Un jour ordinaire n'a pas besoin du code C.
    expect(intervention('2026-06-23 10:00', '2026-06-23 11:00', sansC).statut).toBe('ok')
  })

  it('aucun tarif de base pour le grade : « taux manquant »', () => {
    const sansBase: Tarifs = { ...tarifsReglement, tarifsBase: [] }
    const [resultat] = calculer([activite('manoeuvre', '2026-06-29 09:00', '2026-06-29 11:00')], sansBase)
    expect(resultat).toMatchObject({ statut: 'taux_manquant', tarifBaseCentimesParHeure: null })
  })
})

describe('dates d’effet (D-021, D-040)', () => {
  const tarifs: Tarifs = {
    tarifsBase: [
      { gradeId: 'sapeur', centimesParHeure: 1000, dateEffet: '2025-01-01' },
      { gradeId: 'sapeur', centimesParHeure: 1100, dateEffet: '2026-07-01' },
    ],
    coefficients: [
      ...tarifsReglement.coefficients,
      { code: 'A', dixMilliemes: 12000, dateEffet: '2026-07-01' },
    ],
  }

  it('tarif de base et coefficient en vigueur à la date de début', () => {
    expect(intervention('2026-06-30 10:00', '2026-06-30 11:00', tarifs).montant).toBe(1000)
    // 11,00 € × 1,2 = 13,20 €
    expect(intervention('2026-07-01 10:00', '2026-07-01 11:00', tarifs).montant).toBe(1320)
  })

  it('une intervention qui commence la veille garde les tarifs de la veille', () => {
    // Mardi 30/06 21 h 30 → mercredi 01/07 00 h 30 : 30 min A + 150 min B, tarifs du 30/06.
    expect(intervention('2026-06-30 21:30', '2026-07-01 00:30', tarifs)).toMatchObject({
      detail: [
        ['A', 30, 30],
        ['B', 150, 150],
      ],
      montant: 500 + 5000,
    })
  })
})
