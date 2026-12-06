import { describe, expect, it } from 'vitest'
import { paris, tarifsTest } from './aides-test'
import { calculerActivites, totaliser } from './index'
import type { ActiviteEntree, HistoriqueGrade, Nature } from './index'

// Référentiel de test. Tous les tarifs sont fictifs (aides-test.ts : astreinte 2,00 €/h, intervention de jour 12,00 €/h).
const natures: Nature[] = [
  { id: 'astreinte', estAstreinte: true, estIntervention: false, codeTarif: null },
  { id: 'intervention', estAstreinte: false, estIntervention: true, codeTarif: null },
  { id: 'manoeuvre', estAstreinte: false, estIntervention: false, codeTarif: null }, // volontairement sans taux
]
const historiqueGrades: HistoriqueGrade[] = [{ gradeId: 'sapeur', dateEffet: '2025-01-01' }]
const taux = tarifsTest

function activite(id: string, natureId: string, debut: string, fin: string): ActiviteEntree {
  return { id, natureId, debut: paris(debut), fin: paris(fin) }
}

function calculer(activites: ActiviteEntree[]) {
  return calculerActivites(activites, natures, historiqueGrades, taux)
}

describe('calculerActivites', () => {
  it('exemple de référence du 26/06/2026 : 6,00 € (nette 3,00 h, D-045) + 12,00 € (première heure due) = 18,00 €', () => {
    const resultats = calculer([
      activite('a1', 'astreinte', '2026-06-26 08:00', '2026-06-26 12:00'),
      activite('i1', 'intervention', '2026-06-26 08:00', '2026-06-26 08:45'),
    ])

    expect(resultats).toEqual([
      {
        id: 'a1',
        natureId: 'astreinte',
        estAstreinte: true,
        // L'intervention est déduite avec sa plage payée 08 h 00 → 09 h 00 (D-045).
        dureeDeclareeMin: 240,
        dureeDeduiteMin: 60,
        dureeNetteMin: 180,
        centiemesAstreinte: { declaree: 400, deduite: 100, nette: 300 },
        finPayee: null,
        modeCalcul: 'astreinte',
        dureePayeeMin: 180,
        tarifBaseCentimesParHeure: 2000,
        detailTarifs: [
          { code: 'ASTREINTE', minutesReelles: 180, minutesPayees: 180, centiemes: 300, montantCentimes: 600 },
        ],
        montantCentimes: 600,
        statut: 'ok',
      },
      {
        id: 'i1',
        natureId: 'intervention',
        estAstreinte: false,
        dureeDeclareeMin: 45,
        dureeDeduiteMin: 0,
        dureeNetteMin: 45,
        centiemesAstreinte: null,
        // Durée réelle 45 min, première heure due : fin payée 09 h 00, 60 min au tarif A.
        finPayee: paris('2026-06-26 09:00').getTime(),
        modeCalcul: 'intervention',
        dureePayeeMin: 60,
        tarifBaseCentimesParHeure: 2000,
        detailTarifs: [{ code: 'A', minutesReelles: 45, minutesPayees: 60, centiemes: 100, montantCentimes: 1200 }],
        montantCentimes: 1200,
        statut: 'ok',
      },
    ])
    expect(totaliser(resultats, natures)).toEqual({
      montantCentimes: 1800,
      astreintes: { dureeDeclareeMin: 240, dureeDeduiteMin: 60, dureeNetteMin: 180 },
      parNature: [
        { natureId: 'astreinte', nombre: 1, dureeRetenueMin: 180, montantCentimes: 600 },
        { natureId: 'intervention', nombre: 1, dureeRetenueMin: 45, montantCentimes: 1200 },
      ],
      parCodeTarif: [
        { code: 'A', minutesReelles: 45, minutesPayees: 60, montantCentimes: 1200 },
        { code: 'ASTREINTE', minutesReelles: 180, minutesPayees: 180, montantCentimes: 600 },
      ],
      nbOk: 2,
      interventions: { nombre: 1, enAnomalie: 0 },
      anomalies: { taux_manquant: 0, chevauchement_astreintes: 0 },
    })
  })

  it("renvoie les résultats dans l'ordre des activités reçues", () => {
    const resultats = calculer([
      activite('i2', 'intervention', '2026-06-27 10:00', '2026-06-27 11:00'),
      activite('a1', 'astreinte', '2026-06-26 08:00', '2026-06-26 12:00'),
      activite('i1', 'intervention', '2026-06-26 09:00', '2026-06-26 09:30'),
    ])

    expect(resultats.map((resultat) => resultat.id)).toEqual(['i2', 'a1', 'i1'])
  })

  it('astreinte intégralement consommée : nette 0, montant 0, statut ok', () => {
    const resultats = calculer([
      activite('a1', 'astreinte', '2026-06-26 08:00', '2026-06-26 12:00'),
      activite('i1', 'intervention', '2026-06-26 07:00', '2026-06-26 13:00'),
    ])

    expect(resultats[0]).toMatchObject({
      dureeDeclareeMin: 240,
      dureeDeduiteMin: 240,
      dureeNetteMin: 0,
      montantCentimes: 0,
      statut: 'ok',
    })
  })

  it('une activité hors astreinte ne déduit rien et garde sa durée déclarée', () => {
    const resultats = calculer([
      activite('a1', 'astreinte', '2026-06-26 08:00', '2026-06-26 12:00'),
      activite('i1', 'intervention', '2026-06-26 14:00', '2026-06-26 15:30'),
    ])

    expect(resultats[0]).toMatchObject({ dureeDeduiteMin: 0, dureeNetteMin: 240, montantCentimes: 800 })
    expect(resultats[1]).toMatchObject({
      dureeDeclareeMin: 90,
      dureeDeduiteMin: 0,
      dureeNetteMin: 90,
      montantCentimes: 1800,
    })
  })

  it("changement d'heure : astreinte de 13 h puis de 11 h, payées sur leur durée réelle", () => {
    const resultats = calculer([
      activite('hiver', 'astreinte', '2026-10-24 20:00', '2026-10-25 08:00'),
      activite('ete', 'astreinte', '2027-03-27 20:00', '2027-03-28 08:00'),
    ])

    expect(resultats[0]).toMatchObject({ dureeDeclareeMin: 780, montantCentimes: 2600 })
    expect(resultats[1]).toMatchObject({ dureeDeclareeMin: 660, montantCentimes: 2200 })
  })

  describe('astreintes contiguës et chevauchement (D-010)', () => {
    it('deux astreintes contiguës : ok toutes les deux, sans déduction mutuelle', () => {
      const resultats = calculer([
        activite('a1', 'astreinte', '2026-06-26 08:00', '2026-06-26 12:00'),
        activite('a2', 'astreinte', '2026-06-26 12:00', '2026-06-26 18:00'),
      ])

      expect(resultats[0]).toMatchObject({
        dureeDeclareeMin: 240,
        dureeDeduiteMin: 0,
        dureeNetteMin: 240,
        montantCentimes: 800,
        statut: 'ok',
      })
      expect(resultats[1]).toMatchObject({
        dureeDeclareeMin: 360,
        dureeDeduiteMin: 0,
        dureeNetteMin: 360,
        montantCentimes: 1200,
        statut: 'ok',
      })
      expect(totaliser(resultats, natures).anomalies.chevauchement_astreintes).toBe(0)
    })

    it('deux astreintes qui se chevauchent : en anomalie et exclues des totaux, sans effet sur les autres activités', () => {
      const resultats = calculer([
        activite('a1', 'astreinte', '2026-06-26 08:00', '2026-06-26 12:00'),
        activite('a2', 'astreinte', '2026-06-26 10:00', '2026-06-26 14:00'),
        activite('i1', 'intervention', '2026-06-26 09:00', '2026-06-26 09:30'),
        activite('a3', 'astreinte', '2026-06-27 08:00', '2026-06-27 12:00'),
      ])

      // Les durées et le taux restent calculés, le montant ne l'est pas (D-011).
      expect(resultats[0]).toEqual({
        id: 'a1',
        natureId: 'astreinte',
        estAstreinte: true,
        // Intervention 09 h 00 → 09 h 30, déduite avec sa plage payée jusqu'à 10 h 00 (D-045).
        dureeDeclareeMin: 240,
        dureeDeduiteMin: 60,
        dureeNetteMin: 180,
        centiemesAstreinte: { declaree: 400, deduite: 100, nette: 300 },
        finPayee: null,
        modeCalcul: 'astreinte',
        dureePayeeMin: 180,
        tarifBaseCentimesParHeure: 2000,
        detailTarifs: [
          { code: 'ASTREINTE', minutesReelles: 180, minutesPayees: 180, centiemes: 300, montantCentimes: null },
        ],
        montantCentimes: null,
        statut: 'chevauchement_astreintes',
      })
      expect(resultats[1]).toMatchObject({
        dureeDeclareeMin: 240,
        dureeDeduiteMin: 0,
        dureeNetteMin: 240,
        tarifBaseCentimesParHeure: 2000,
        montantCentimes: null,
        statut: 'chevauchement_astreintes',
      })
      // Les autres activités ne sont pas affectées.
      expect(resultats[2]).toMatchObject({ dureeNetteMin: 30, montantCentimes: 1200, statut: 'ok' })
      expect(resultats[3]).toMatchObject({ dureeNetteMin: 240, montantCentimes: 800, statut: 'ok' })

      expect(totaliser(resultats, natures)).toEqual({
        montantCentimes: 2000,
        astreintes: { dureeDeclareeMin: 240, dureeDeduiteMin: 0, dureeNetteMin: 240 },
        parNature: [
          { natureId: 'intervention', nombre: 1, dureeRetenueMin: 30, montantCentimes: 1200 },
          { natureId: 'astreinte', nombre: 1, dureeRetenueMin: 240, montantCentimes: 800 },
        ],
        parCodeTarif: [
          { code: 'A', minutesReelles: 30, minutesPayees: 60, montantCentimes: 1200 },
          { code: 'ASTREINTE', minutesReelles: 240, minutesPayees: 240, montantCentimes: 800 },
        ],
        nbOk: 2,
        interventions: { nombre: 1, enAnomalie: 0 },
        anomalies: { taux_manquant: 0, chevauchement_astreintes: 2 },
      })
    })
  })

  describe('valeur nulle (D-027, D-041)', () => {
    const naturesAvecCode: Nature[] = natures.map((nature) =>
      nature.id === 'manoeuvre' ? { ...nature, codeTarif: 'D' } : nature,
    )

    it('un coefficient de 0 donne le statut ok, un montant nul et des durées comptées dans les totaux', () => {
      const tarifsAvecZero = {
        ...taux,
        coefficients: [
          ...taux.coefficients.filter((c) => c.code !== 'D'),
          { code: 'D' as const, dixMilliemes: 0, dateEffet: '2025-01-01' },
        ],
      }
      const resultats = calculerActivites(
        [
          activite('a1', 'astreinte', '2026-06-26 08:00', '2026-06-26 12:00'),
          activite('m1', 'manoeuvre', '2026-06-26 09:00', '2026-06-26 10:30'),
        ],
        naturesAvecCode,
        historiqueGrades,
        tarifsAvecZero,
      )

      expect(resultats[1]).toMatchObject({
        id: 'm1',
        statut: 'ok',
        tarifBaseCentimesParHeure: 2000,
        dureeNetteMin: 90,
        montantCentimes: 0,
      })
      // La manœuvre à coefficient nul est bien déduite de l'astreinte (4 h − 1 h 30).
      expect(resultats[0]).toMatchObject({ statut: 'ok', dureeNetteMin: 150, montantCentimes: 500 })

      const totaux = totaliser(resultats, naturesAvecCode)
      expect(totaux.nbOk).toBe(2)
      expect(totaux.anomalies).toEqual({ taux_manquant: 0, chevauchement_astreintes: 0 })
      expect(totaux.montantCentimes).toBe(500)
      expect(totaux.parNature).toContainEqual({
        natureId: 'manoeuvre',
        nombre: 1,
        dureeRetenueMin: 90,
        montantCentimes: 0,
      })
    })

    it('un tarif de base de 0,00 €/h donne le statut ok et des montants nuls', () => {
      const resultats = calculerActivites(
        [activite('a1', 'astreinte', '2026-06-26 08:00', '2026-06-26 12:00')],
        naturesAvecCode,
        historiqueGrades,
        { ...taux, tarifsBase: [{ gradeId: 'sapeur', centimesParHeure: 0, dateEffet: '2025-01-01' }] },
      )
      expect(resultats[0]).toMatchObject({ statut: 'ok', tarifBaseCentimesParHeure: 0, montantCentimes: 0 })
    })
  })

  describe('taux manquant (3.5, D-011)', () => {
    it('nature à taux fixe sans code de tarif : statut taux_manquant, durées calculées, exclue des totaux', () => {
      const resultats = calculer([
        activite('m1', 'manoeuvre', '2026-06-26 14:00', '2026-06-26 16:00'),
        activite('i1', 'intervention', '2026-06-26 18:00', '2026-06-26 19:00'),
      ])

      expect(resultats[0]).toEqual({
        id: 'm1',
        natureId: 'manoeuvre',
        estAstreinte: false,
        dureeDeclareeMin: 120,
        dureeDeduiteMin: 0,
        dureeNetteMin: 120,
        centiemesAstreinte: null,
        finPayee: null,
        modeCalcul: 'taux_fixe',
        dureePayeeMin: 120,
        tarifBaseCentimesParHeure: 2000,
        detailTarifs: [],
        montantCentimes: null,
        statut: 'taux_manquant',
      })
      expect(totaliser(resultats, natures)).toEqual({
        montantCentimes: 1200,
        astreintes: { dureeDeclareeMin: 0, dureeDeduiteMin: 0, dureeNetteMin: 0 },
        parNature: [{ natureId: 'intervention', nombre: 1, dureeRetenueMin: 60, montantCentimes: 1200 }],
        parCodeTarif: [{ code: 'A', minutesReelles: 60, minutesPayees: 60, montantCentimes: 1200 }],
        nbOk: 1,
        interventions: { nombre: 1, enAnomalie: 0 },
        anomalies: { taux_manquant: 1, chevauchement_astreintes: 0 },
      })
    })

    it("pas de grade à la date de l'activité : statut taux_manquant, durées calculées", () => {
      const resultats = calculer([
        activite('a1', 'astreinte', '2024-06-26 08:00', '2024-06-26 12:00'),
        activite('i1', 'intervention', '2024-06-26 08:00', '2024-06-26 08:45'),
      ])

      // L'intervention en « taux manquant » est déduite avec sa plage payée,
      // qui ne dépend pas du taux (D-045) : 08 h 00 → 09 h 00.
      expect(resultats[0]).toMatchObject({
        dureeDeclareeMin: 240,
        dureeDeduiteMin: 60,
        dureeNetteMin: 180,
        centiemesAstreinte: { declaree: 400, deduite: 100, nette: 300 },
        tarifBaseCentimesParHeure: null,
        montantCentimes: null,
        statut: 'taux_manquant',
      })
      expect(resultats[1]).toMatchObject({
        dureeNetteMin: 45,
        finPayee: paris('2024-06-26 09:00').getTime(),
        statut: 'taux_manquant',
      })
      expect(totaliser(resultats, natures)).toMatchObject({
        montantCentimes: 0,
        nbOk: 0,
        anomalies: { taux_manquant: 2, chevauchement_astreintes: 0 },
      })
    })

    it("une activité en taux manquant est quand même déduite de l'astreinte", () => {
      const resultats = calculer([
        activite('a1', 'astreinte', '2026-06-26 08:00', '2026-06-26 12:00'),
        activite('m1', 'manoeuvre', '2026-06-26 09:00', '2026-06-26 10:00'),
      ])

      expect(resultats[0]).toMatchObject({
        dureeDeduiteMin: 60,
        dureeNetteMin: 180,
        montantCentimes: 600,
        statut: 'ok',
      })
      expect(resultats[1]).toMatchObject({ statut: 'taux_manquant', montantCentimes: null })
    })

    it("une astreinte en chevauchement et sans taux a le statut chevauchement_astreintes", () => {
      // En 2024, aucun grade n'est en vigueur : les deux anomalies se cumulent.
      const resultats = calculer([
        activite('a1', 'astreinte', '2024-06-26 08:00', '2024-06-26 12:00'),
        activite('a2', 'astreinte', '2024-06-26 11:00', '2024-06-26 15:00'),
      ])

      expect(resultats[0]).toMatchObject({
        tarifBaseCentimesParHeure: null,
        montantCentimes: null,
        statut: 'chevauchement_astreintes',
      })
      expect(totaliser(resultats, natures).anomalies).toEqual({
        taux_manquant: 0,
        chevauchement_astreintes: 2,
      })
    })
  })

  describe('conventions techniques (D-012)', () => {
    it('tronque le début et la fin à la minute : déclarée = déduite + nette', () => {
      const resultats = calculerActivites(
        [
          {
            id: 'a1',
            natureId: 'astreinte',
            debut: new Date('2026-06-26T06:00:40.500Z'),
            fin: new Date('2026-06-26T10:00:59.999Z'),
          },
          {
            id: 'i1',
            natureId: 'intervention',
            debut: new Date('2026-06-26T06:00:10Z'),
            fin: new Date('2026-06-26T06:45:50Z'),
          },
        ],
        natures,
        historiqueGrades,
        taux,
      )

      // Intervention tronquée à 06:00 → 06:45 UTC, plage payée jusqu'à 07:00 UTC (D-045).
      expect(resultats[0]).toMatchObject({
        dureeDeclareeMin: 240,
        dureeDeduiteMin: 60,
        dureeNetteMin: 180,
      })
      expect(resultats[1]).toMatchObject({ dureeDeclareeMin: 45 })
    })

    it('refuse une fin antérieure ou égale au début', () => {
      expect(() =>
        calculer([activite('x', 'intervention', '2026-06-26 10:00', '2026-06-26 09:00')]),
      ).toThrow('Activité x : la fin doit être postérieure au début.')
      expect(() =>
        calculer([activite('y', 'intervention', '2026-06-26 10:00', '2026-06-26 10:00')]),
      ).toThrow('Activité y')
    })

    it('refuse une nature inconnue', () => {
      expect(() =>
        calculer([activite('x', 'inconnue', '2026-06-26 10:00', '2026-06-26 11:00')]),
      ).toThrow('Activité x : nature inconnue (inconnue).')
    })

    it('refuse une date invalide', () => {
      expect(() =>
        calculer([
          { id: 'x', natureId: 'intervention', debut: new Date('pas une date'), fin: new Date() },
        ]),
      ).toThrow('Activité x : date de début ou de fin invalide.')
    })

    it('ne modifie pas les données reçues', () => {
      const activites = [
        activite('a1', 'astreinte', '2026-06-26 08:00', '2026-06-26 12:00'),
        activite('i1', 'intervention', '2026-06-26 08:00', '2026-06-26 08:45'),
      ]
      const copie = structuredClone(activites)

      calculer(activites)

      expect(activites).toEqual(copie)
    })
  })
})

describe('totaliser', () => {
  it('renvoie des totaux à zéro pour une liste vide', () => {
    expect(totaliser([], natures)).toEqual({
      montantCentimes: 0,
      astreintes: { dureeDeclareeMin: 0, dureeDeduiteMin: 0, dureeNetteMin: 0 },
      parNature: [],
      parCodeTarif: [],
      nbOk: 0,
      interventions: { nombre: 0, enAnomalie: 0 },
      anomalies: { taux_manquant: 0, chevauchement_astreintes: 0 },
    })
  })

  it('regroupe par nature et totalise les astreintes à part', () => {
    const resultats = calculer([
      activite('a1', 'astreinte', '2026-06-26 08:00', '2026-06-26 12:00'),
      activite('i1', 'intervention', '2026-06-26 08:00', '2026-06-26 08:45'),
      activite('a2', 'astreinte', '2026-06-27 20:00', '2026-06-28 08:00'),
      activite('i2', 'intervention', '2026-06-27 22:00', '2026-06-27 23:30'),
      activite('i3', 'intervention', '2026-06-29 10:00', '2026-06-29 10:07'),
    ])

    expect(totaliser(resultats, natures)).toEqual({
      // 600 (3 h nettes, plage payée de i1 déduite, D-045) + 1200 (45 min, 1 h due)
      // + 2100 (630 min à 2,00 €/h) + 3600 (1 h 30 de nuit, tarif B à 24,00 €/h)
      // + 1200 (7 min, 1 h due)
      montantCentimes: 8700,
      astreintes: { dureeDeclareeMin: 960, dureeDeduiteMin: 150, dureeNetteMin: 810 },
      parNature: [
        { natureId: 'astreinte', nombre: 2, dureeRetenueMin: 810, montantCentimes: 2700 },
        { natureId: 'intervention', nombre: 3, dureeRetenueMin: 142, montantCentimes: 6000 },
      ],
      parCodeTarif: [
        { code: 'A', minutesReelles: 52, minutesPayees: 120, montantCentimes: 2400 },
        { code: 'B', minutesReelles: 90, minutesPayees: 90, montantCentimes: 3600 },
        { code: 'ASTREINTE', minutesReelles: 810, minutesPayees: 810, montantCentimes: 2700 },
      ],
      nbOk: 5,
      interventions: { nombre: 3, enAnomalie: 0 },
      anomalies: { taux_manquant: 0, chevauchement_astreintes: 0 },
    })
  })
})
