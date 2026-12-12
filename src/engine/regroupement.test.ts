import { describe, expect, it } from 'vitest'
import { paris, tarifsTest } from './aides-test'
import { calculerActivites, calculerActivitesDetaillees, totaliser } from './index'
import type { ActiviteEntree, HistoriqueGrade, Nature } from './index'
import {
  joursDeLaSemaine,
  moisDeLAnnee,
  moisGlissants,
  periodeJour,
  periodeMois,
  periodeSemaine,
} from './periodes'
import {
  CATEGORIES,
  astreintesDeLaPeriode,
  categorieDe,
  dureeReelleIntervention,
  ecart,
  historiqueMensuel,
  regrouper,
  totaliserPeriode,
} from './regroupement'

// Référentiel de test. Tous les tarifs sont fictifs (aides-test.ts : astreinte 2,00 €/h, intervention de jour 12,00 €/h, code D 10,00 €/h).
const natures: Nature[] = [
  { id: 'astreinte', estAstreinte: true, estIntervention: false, codeTarif: null },
  // Une seule nature d'intervention (D-060).
  { id: 'intervention', estAstreinte: false, estIntervention: true, codeTarif: null },
  { id: 'manoeuvre', estAstreinte: false, estIntervention: false, codeTarif: 'D' },
  { id: 'reunion', estAstreinte: false, estIntervention: false, codeTarif: null }, // sans taux
]
const historique: HistoriqueGrade[] = [{ gradeId: 'sapeur', dateEffet: '2025-01-01' }]
const taux = tarifsTest

function activite(id: string, natureId: string, debut: string, fin: string): ActiviteEntree {
  return { id, natureId, debut: paris(debut), fin: paris(fin) }
}

function detailler(activites: ActiviteEntree[], grades: HistoriqueGrade[] = historique) {
  return calculerActivitesDetaillees(activites, natures, grades, taux)
}

describe('calculerActivitesDetaillees', () => {
  const activites = [
    activite('a1', 'astreinte', '2026-06-26 08:00', '2026-06-26 12:00'),
    activite('i1', 'intervention', '2026-06-26 09:00', '2026-06-26 09:45'),
  ]

  it('donne exactement les résultats de calculerActivites', () => {
    expect(detailler(activites).map(({ resultat }) => resultat)).toEqual(
      calculerActivites(activites, natures, historique, taux),
    )
  })

  it('expose les plages déclarée, déduites et nettes d’une astreinte', () => {
    const [astreinte, intervention] = detailler(activites)
    // L'intervention 09 h 00 → 09 h 45 est déduite avec sa plage payée, jusqu'à 10 h 00 (D-045).
    expect(astreinte.plages).toEqual({
      declaree: { debut: paris('2026-06-26 08:00').getTime(), fin: paris('2026-06-26 12:00').getTime() },
      deduites: [{ debut: paris('2026-06-26 09:00').getTime(), fin: paris('2026-06-26 10:00').getTime() }],
      nettes: [
        { debut: paris('2026-06-26 08:00').getTime(), fin: paris('2026-06-26 09:00').getTime() },
        { debut: paris('2026-06-26 10:00').getTime(), fin: paris('2026-06-26 12:00').getTime() },
      ],
    })
    // Hors astreinte : rien de déduit, la plage déclarée est nette.
    expect(intervention.plages.deduites).toEqual([])
    expect(intervention.plages.nettes).toEqual([intervention.plages.declaree])
  })
})

describe('categorieDe', () => {
  it('astreinte, intervention ou autre activité', () => {
    expect(natures.map(categorieDe)).toEqual([
      'astreinte',
      'intervention',
      'autre',
      'autre',
    ])
    expect(CATEGORIES).toEqual(['astreinte', 'intervention', 'autre'])
  })
})

describe('ventilation des durées d’astreinte (D-033)', () => {
  it('astreinte dimanche 18 h → lundi 8 h sans activité : 6 h + 8 h, « à cheval » sur deux semaines', () => {
    const activites = detailler([activite('a1', 'astreinte', '2026-11-15 18:00', '2026-11-16 08:00')])
    const [w46, w47] = regrouper(activites, natures, [
      periodeSemaine('2026-W46'),
      periodeSemaine('2026-W47'),
    ])

    expect(w46.astreintes).toMatchObject({ dureeDeclareeMin: 360, dureeDeduiteMin: 0, dureeNetteMin: 360 })
    expect(w47.astreintes).toMatchObject({ dureeDeclareeMin: 480, dureeDeduiteMin: 0, dureeNetteMin: 480 })
    expect(w46.aCheval).toEqual(['a1'])
    expect(w47.aCheval).toEqual(['a1'])
  })

  it('avec une intervention de 23 h à 1 h : nette 5 h + 7 h, déduite 1 h + 1 h', () => {
    const activites = detailler([
      activite('a1', 'astreinte', '2026-11-15 18:00', '2026-11-16 08:00'),
      activite('i1', 'intervention', '2026-11-15 23:00', '2026-11-16 01:00'),
    ])
    const [w46, w47] = regrouper(activites, natures, [
      periodeSemaine('2026-W46'),
      periodeSemaine('2026-W47'),
    ])

    expect(w46.astreintes).toMatchObject({ dureeDeclareeMin: 360, dureeDeduiteMin: 60, dureeNetteMin: 300 })
    expect(w47.astreintes).toMatchObject({ dureeDeclareeMin: 480, dureeDeduiteMin: 60, dureeNetteMin: 420 })
    // La somme des parts redonne les durées de l'activité.
    const resultat = activites[0].resultat
    expect(w46.astreintes.dureeNetteMin + w47.astreintes.dureeNetteMin).toBe(resultat.dureeNetteMin)
  })

  it('astreinte à cheval sur deux mois : chaque mois reçoit ses heures', () => {
    const activites = detailler([activite('a1', 'astreinte', '2026-10-31 18:00', '2026-11-01 08:00')])
    const [octobre, novembre] = regrouper(activites, natures, [
      periodeMois('2026-10'),
      periodeMois('2026-11'),
    ])

    expect(octobre.astreintes.dureeNetteMin).toBe(360)
    expect(novembre.astreintes.dureeNetteMin).toBe(480)
    expect(octobre.aCheval).toEqual(['a1'])
    expect(novembre.aCheval).toEqual(['a1'])
  })

  it('nuit du passage à l’heure d’hiver : 15 h réelles, réparties 6 h + 9 h entre les deux jours', () => {
    const activites = detailler([activite('a1', 'astreinte', '2026-10-24 18:00', '2026-10-25 08:00')])
    const [samedi, dimanche] = regrouper(activites, natures, [
      periodeJour('2026-10-24'),
      periodeJour('2026-10-25'),
    ])

    expect(activites[0].resultat.dureeNetteMin).toBe(15 * 60)
    expect(samedi.astreintes.dureeNetteMin).toBe(6 * 60)
    expect(dimanche.astreintes.dureeNetteMin).toBe(9 * 60)
  })

  it('une astreinte comprise dans la période n’est pas « à cheval »', () => {
    const activites = detailler([activite('a1', 'astreinte', '2026-11-17 08:00', '2026-11-17 12:00')])
    expect(totaliserPeriode(activites, natures, periodeSemaine('2026-W47')).aCheval).toEqual([])
  })

  it('les jours d’une semaine se partagent exactement les durées de la semaine', () => {
    const activites = detailler([
      activite('a1', 'astreinte', '2026-11-17 18:00', '2026-11-18 08:00'),
      activite('a2', 'astreinte', '2026-11-21 08:00', '2026-11-22 08:00'),
      activite('i1', 'intervention', '2026-11-21 14:00', '2026-11-21 15:30'),
    ])
    const semaine = totaliserPeriode(activites, natures, periodeSemaine('2026-W47'))
    const jours = regrouper(activites, natures, joursDeLaSemaine('2026-W47'))
    const somme = (cle: 'dureeDeclareeMin' | 'dureeDeduiteMin' | 'dureeNetteMin') =>
      jours.reduce((total, jour) => total + jour.astreintes[cle], 0)

    expect(somme('dureeDeclareeMin')).toBe(semaine.astreintes.dureeDeclareeMin)
    expect(somme('dureeDeduiteMin')).toBe(semaine.astreintes.dureeDeduiteMin)
    expect(somme('dureeNetteMin')).toBe(semaine.astreintes.dureeNetteMin)
  })
})

describe('rattachement à la période de début (D-033)', () => {
  it('le montant d’une astreinte à cheval va entièrement à la période de début', () => {
    const activites = detailler([activite('a1', 'astreinte', '2026-11-15 18:00', '2026-11-16 08:00')])
    const [w46, w47] = regrouper(activites, natures, [
      periodeSemaine('2026-W46'),
      periodeSemaine('2026-W47'),
    ])

    // 14 h à 2,00 €/h (taux fictif).
    expect(w46.montants.totalCentimes).toBe(2800)
    expect(w47.montants.totalCentimes).toBe(0)
    expect(w46.activites).toEqual(['a1'])
    expect(w47.activites).toEqual([])
  })

  it('une activité qui n’est pas une astreinte est comptée entière dans la période de son début', () => {
    const activites = detailler([activite('g1', 'manoeuvre', '2026-11-15 23:00', '2026-11-16 01:00')])
    const [w46, w47] = regrouper(activites, natures, [
      periodeSemaine('2026-W46'),
      periodeSemaine('2026-W47'),
    ])

    expect(w46.montants.parCategorie.autre).toEqual({
      montantCentimes: 2000,
      nombre: 1,
      parNature: [{ natureId: 'manoeuvre', montantCentimes: 2000, nombre: 1 }],
    })
    expect(w47.montants.totalCentimes).toBe(0)
    expect(w47.activites).toEqual([])
  })
})

describe('totaux d’une période', () => {
  // Semaine 47 de 2026 : une astreinte, trois interventions, une manœuvre, une réunion sans code de tarif.
  const activites = detailler([
    activite('a1', 'astreinte', '2026-11-17 18:00', '2026-11-18 08:00'),
    activite('i1', 'intervention', '2026-11-17 23:00', '2026-11-18 00:30'),
    activite('i2', 'intervention', '2026-11-19 10:00', '2026-11-19 11:00'),
    activite('i3', 'intervention', '2026-11-20 10:00', '2026-11-20 12:00'),
    activite('g1', 'manoeuvre', '2026-11-21 08:00', '2026-11-21 10:00'),
    activite('r1', 'reunion', '2026-11-21 14:00', '2026-11-21 15:00'),
  ])
  const totaux = totaliserPeriode(activites, natures, periodeSemaine('2026-W47'))

  it('montants par catégorie puis par nature, activités « ok » seulement (D-011)', () => {
    // Astreinte : 14 h − 1 h 30 = 12 h 30 à 2,00 € = 25,00 € ; interventions :
    // 1 h 30 de nuit (tarif B, 24,00 €) + 1 h et 2 h de jour (tarif A, 12,00 €) ;
    // manœuvre (code D) : 2 h à 10,00 €.
    expect(totaux.montants).toEqual({
      totalCentimes: 2500 + 3600 + 1200 + 2400 + 2000,
      parCategorie: {
        astreinte: {
          montantCentimes: 2500,
          nombre: 1,
          parNature: [{ natureId: 'astreinte', montantCentimes: 2500, nombre: 1 }],
        },
        intervention: {
          montantCentimes: 7200,
          nombre: 3,
          parNature: [{ natureId: 'intervention', montantCentimes: 7200, nombre: 3 }],
        },
        autre: {
          montantCentimes: 2000,
          nombre: 1,
          parNature: [{ natureId: 'manoeuvre', montantCentimes: 2000, nombre: 1 }],
        },
      },
      parCodeTarif: [
        { code: 'A', minutesReelles: 180, minutesPayees: 180, montantCentimes: 3600 },
        { code: 'B', minutesReelles: 90, minutesPayees: 90, montantCentimes: 3600 },
        { code: 'D', minutesReelles: 120, minutesPayees: 120, montantCentimes: 2000 },
        { code: 'ASTREINTE', minutesReelles: 750, minutesPayees: 750, montantCentimes: 2500 },
      ],
    })
  })

  it('durées d’astreinte, avec le détail par nature', () => {
    expect(totaux.astreintes).toEqual({
      dureeDeclareeMin: 840,
      dureeDeduiteMin: 90,
      dureeNetteMin: 750,
      parNature: [{ natureId: 'astreinte', dureeDeclareeMin: 840, dureeDeduiteMin: 90, dureeNetteMin: 750 }],
    })
  })

  it('interventions (nombre et durée réelle), anomalies et activités de la période', () => {
    // Durées réelles : 1 h 30 + 1 h + 2 h = 4 h 30 (D-059).
    expect(totaux.interventions).toEqual({ nombre: 3, enAnomalie: 0, dureeMin: 270 })
    // La réunion n'a pas de taux : anomalie, montant exclu.
    expect(totaux.anomalies).toEqual({ taux_manquant: 1, chevauchement_astreintes: 0 })
    expect(totaux.activites).toEqual(['a1', 'i1', 'i2', 'i3', 'g1', 'r1'])
  })

  it('période vide : tout à zéro', () => {
    const vide = totaliserPeriode(activites, natures, periodeSemaine('2026-W40'))
    expect(vide.montants.totalCentimes).toBe(0)
    expect(vide.astreintes.dureeNetteMin).toBe(0)
    expect(vide.interventions).toEqual({ nombre: 0, enAnomalie: 0, dureeMin: 0 })
    expect(vide.activites).toEqual([])
  })
})

describe('anomalies : D-011, D-034, D-035', () => {
  // En 2024, aucun grade n'est en vigueur : tout est en « taux manquant ».
  const sansGrade = detailler([
    activite('a1', 'astreinte', '2024-11-12 18:00', '2024-11-13 08:00'),
    activite('i1', 'intervention', '2024-11-12 23:00', '2024-11-13 00:00'),
  ])
  const semaine = totaliserPeriode(sansGrade, natures, periodeSemaine('2024-W46'))

  it('D-035 : une astreinte en « taux manquant » compte dans les durées', () => {
    expect(semaine.astreintes).toMatchObject({ dureeDeclareeMin: 840, dureeDeduiteMin: 60, dureeNetteMin: 780 })
  })

  it('D-034, D-059 : une intervention en « taux manquant » compte dans le nombre et la durée', () => {
    expect(semaine.interventions).toEqual({ nombre: 1, enAnomalie: 1, dureeMin: 60 })
  })

  it('D-011 : leurs montants restent exclus', () => {
    expect(semaine.montants.totalCentimes).toBe(0)
    expect(semaine.anomalies).toEqual({ taux_manquant: 2, chevauchement_astreintes: 0 })
  })

  it('une astreinte en « chevauchement d’astreintes » est exclue des durées et des montants', () => {
    const chevauchement = detailler([
      activite('a1', 'astreinte', '2026-11-17 08:00', '2026-11-17 12:00'),
      activite('a2', 'astreinte', '2026-11-17 10:00', '2026-11-17 14:00'),
      activite('a3', 'astreinte', '2026-11-18 08:00', '2026-11-18 10:00'),
    ])
    const totaux = totaliserPeriode(chevauchement, natures, periodeSemaine('2026-W47'))

    expect(totaux.astreintes.dureeNetteMin).toBe(120)
    expect(totaux.montants.totalCentimes).toBe(400)
    expect(totaux.anomalies).toEqual({ taux_manquant: 0, chevauchement_astreintes: 2 })
    expect(totaux.aCheval).toEqual([])
  })
})

describe('totaliser (liste des activités) aligné sur D-034 et D-035', () => {
  it('compte les durées des astreintes en « taux manquant » et les interventions en anomalie', () => {
    const resultats = calculerActivites(
      [
        activite('a1', 'astreinte', '2024-11-12 18:00', '2024-11-13 08:00'),
        activite('i1', 'intervention', '2024-11-12 23:00', '2024-11-13 00:00'),
      ],
      natures,
      historique,
      taux,
    )
    expect(totaliser(resultats, natures)).toMatchObject({
      montantCentimes: 0,
      astreintes: { dureeDeclareeMin: 840, dureeDeduiteMin: 60, dureeNetteMin: 780 },
      nbOk: 0,
      interventions: { nombre: 1, enAnomalie: 1 },
      anomalies: { taux_manquant: 2, chevauchement_astreintes: 0 },
    })
  })
})

describe('ecart avec la période précédente', () => {
  it('« +42,50 € (+8 %) »', () => {
    expect(ecart(57500, 53250)).toEqual({ centimes: 4250, pourcentage: 8 })
  })

  it('arrondi à l’unité, le demi vers le haut', () => {
    expect(ecart(10050, 10000).pourcentage).toBe(1) // +0,5 %
    expect(ecart(10049, 10000).pourcentage).toBe(0) // +0,49 %
    expect(ecart(9950, 10000).pourcentage).toBe(0) // −0,5 % → 0
    expect(ecart(9949, 10000).pourcentage).toBe(-1) // −0,51 %
    expect(ecart(0, 10000)).toEqual({ centimes: -10000, pourcentage: -100 })
  })

  it('pourcentage absent si la période précédente vaut 0 €', () => {
    expect(ecart(1500, 0)).toEqual({ centimes: 1500, pourcentage: null })
    expect(ecart(0, 0)).toEqual({ centimes: 0, pourcentage: null })
  })
})

describe('historiqueMensuel', () => {
  const activites = detailler([
    activite('g1', 'manoeuvre', '2026-01-10 08:00', '2026-01-10 10:00'),
    activite('g2', 'manoeuvre', '2026-11-10 08:00', '2026-11-10 09:00'),
    activite('g3', 'manoeuvre', '2025-12-31 23:00', '2026-01-01 01:00'),
  ])

  it('12 mois glissants : un total par mois, du plus ancien au plus récent', () => {
    const historique12 = historiqueMensuel(activites, natures, moisGlissants('2026-11'), '2026-11')
    expect(historique12).toHaveLength(12)
    expect(historique12.map((mois) => mois?.montants.totalCentimes)).toEqual([
      2000, 2000, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1000,
    ])
    expect(historique12[0]?.periode.cle).toBe('2025-12')
  })

  it('année civile : les mois futurs sont à vide', () => {
    const annee = historiqueMensuel(activites, natures, moisDeLAnnee(2026), '2026-11')
    expect(annee.map((mois) => mois?.montants.totalCentimes ?? null)).toEqual([
      2000, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1000, null,
    ])
  })
})

describe('astreintesDeLaPeriode (détail d’un jour)', () => {
  it('donne la part de chaque astreinte dans le jour, marquée « à cheval »', () => {
    const activites = detailler([
      activite('a1', 'astreinte', '2026-11-15 18:00', '2026-11-16 08:00'),
      activite('i1', 'intervention', '2026-11-15 23:00', '2026-11-16 01:00'),
      activite('a2', 'astreinte', '2026-11-16 09:00', '2026-11-16 12:00'),
    ])
    const [dimanche, lundi] = [periodeJour('2026-11-15'), periodeJour('2026-11-16')]

    expect(astreintesDeLaPeriode(activites, natures, dimanche)).toEqual([
      {
        id: 'a1',
        natureId: 'astreinte',
        debut: paris('2026-11-15 18:00').getTime(),
        fin: paris('2026-11-16 08:00').getTime(),
        dureeDeclareeMin: 360,
        dureeDeduiteMin: 60,
        dureeNetteMin: 300,
        aCheval: true,
      },
    ])
    expect(
      astreintesDeLaPeriode(activites, natures, lundi).map((part) => [
        part.id,
        part.dureeNetteMin,
        part.dureeDeduiteMin,
        part.aCheval,
      ]),
    ).toEqual([
      ['a1', 420, 60, true],
      ['a2', 180, 0, false],
    ])
  })

  it('la somme des parts est égale aux durées de la période ; le chevauchement est exclu', () => {
    const activites = detailler([
      activite('a1', 'astreinte', '2026-11-17 08:00', '2026-11-17 12:00'),
      activite('a2', 'astreinte', '2026-11-17 10:00', '2026-11-17 14:00'),
      activite('a3', 'astreinte', '2026-11-17 18:00', '2026-11-18 08:00'),
    ])
    const jour = periodeJour('2026-11-17')
    const parts = astreintesDeLaPeriode(activites, natures, jour)

    expect(parts.map((part) => part.id)).toEqual(['a3'])
    expect(parts.reduce((total, part) => total + part.dureeNetteMin, 0)).toBe(
      totaliserPeriode(activites, natures, jour).astreintes.dureeNetteMin,
    )
  })
})

describe('durée réelle des interventions d’une période (D-059)', () => {
  // Novembre 2026.
  const novembre = periodeMois('2026-11')

  it('additionne les durées réelles, jamais les durées payées : 45 min restent 0 h 45', () => {
    const activites = detailler([
      activite('i1', 'intervention', '2026-11-10 10:00', '2026-11-10 10:45'),
      activite('i2', 'intervention', '2026-11-12 14:00', '2026-11-12 15:05'),
    ])
    const [courte] = activites
    // La première heure est due : 1 h payée (D-040), mais 45 min réelles.
    expect(courte.resultat.dureePayeeMin).toBe(60)
    expect(dureeReelleIntervention(courte.resultat)).toBe(45)
    expect(totaliserPeriode(activites, natures, novembre).interventions).toEqual({
      nombre: 2,
      enAnomalie: 0,
      dureeMin: 110,
    })
  })

  it('compte une intervention en « taux manquant » (sans grade à la date)', () => {
    const activites = detailler(
      [
        activite('i1', 'intervention', '2026-11-10 10:00', '2026-11-10 10:45'),
        activite('i2', 'intervention', '2026-11-12 14:00', '2026-11-12 15:05'),
      ],
      [{ gradeId: 'sapeur', dateEffet: '2026-11-11' }],
    )
    expect(activites.map(({ resultat }) => resultat.statut)).toEqual(['taux_manquant', 'ok'])
    expect(totaliserPeriode(activites, natures, novembre).interventions).toEqual({
      nombre: 2,
      enAnomalie: 1,
      dureeMin: 110,
    })
  })

  it('un chevauchement d’astreintes est sans objet pour les interventions', () => {
    const activites = detailler([
      activite('a1', 'astreinte', '2026-11-17 08:00', '2026-11-17 12:00'),
      activite('a2', 'astreinte', '2026-11-17 10:00', '2026-11-17 14:00'),
      activite('i1', 'intervention', '2026-11-17 10:30', '2026-11-17 11:15'),
    ])
    const [, , intervention] = activites.toSorted(
      (a, b) => a.plages.declaree.debut - b.plages.declaree.debut,
    )
    expect(intervention.resultat.statut).toBe('ok')
    const totaux = totaliserPeriode(activites, natures, novembre)
    expect(totaux.anomalies.chevauchement_astreintes).toBe(2)
    expect(totaux.interventions).toEqual({ nombre: 1, enAnomalie: 0, dureeMin: 45 })
  })

  it('une intervention à cheval sur deux mois est rattachée en entier au mois de début', () => {
    // 30/11 23 h 30 → 01/12 00 h 40 : 1 h 10, toute en novembre (D-033).
    const activites = detailler([
      activite('i1', 'intervention', '2026-11-30 23:30', '2026-12-01 00:40'),
    ])
    expect(totaliserPeriode(activites, natures, novembre).interventions).toEqual({
      nombre: 1,
      enAnomalie: 0,
      dureeMin: 70,
    })
    expect(totaliserPeriode(activites, natures, periodeMois('2026-12')).interventions).toEqual({
      nombre: 0,
      enAnomalie: 0,
      dureeMin: 0,
    })
  })

  it('mois vide : 0 intervention, 0 min', () => {
    expect(totaliserPeriode([], natures, novembre).interventions).toEqual({
      nombre: 0,
      enAnomalie: 0,
      dureeMin: 0,
    })
  })

  it('ignore les astreintes et les autres activités', () => {
    const activites = detailler([
      activite('a1', 'astreinte', '2026-11-10 08:00', '2026-11-10 12:00'),
      activite('g1', 'manoeuvre', '2026-11-11 08:00', '2026-11-11 10:00'),
      activite('r1', 'reunion', '2026-11-11 14:00', '2026-11-11 15:00'),
    ])
    expect(totaliserPeriode(activites, natures, novembre).interventions).toEqual({
      nombre: 0,
      enAnomalie: 0,
      dureeMin: 0,
    })
  })
})
