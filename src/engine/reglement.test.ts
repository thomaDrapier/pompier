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

  it('21 h 50 → 22 h 20 : fin payée 22 h 50, les 30 min ajoutées tombent au tarif B (D-044)', () => {
    const [resultat] = calculer([activite('intervention', '2026-06-23 21:50', '2026-06-23 22:20')])
    expect(resultat).toMatchObject({
      dureeDeclareeMin: 30,
      dureePayeeMin: 60,
      finPayee: paris('2026-06-23 22:50').getTime(),
      // A : 10 min → 0,17 h × 10,00 € = 1,70 € ; B : 50 min → 0,83 h × 20,00 € = 16,60 €.
      montantCentimes: 1830,
      detailTarifs: [
        { code: 'A', minutesReelles: 10, minutesPayees: 10, centiemes: 17, montantCentimes: 170 },
        { code: 'B', minutesReelles: 20, minutesPayees: 50, centiemes: 83, montantCentimes: 1660 },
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
  it('astreinte payée sur sa durée nette, intervention déduite avec sa plage payée (D-045)', () => {
    const [astreinte, interventionPendant] = calculer([
      activite('astreinte', '2026-06-23 18:00', '2026-06-24 08:00'),
      activite('intervention', '2026-06-23 23:00', '2026-06-23 23:40'),
    ])
    expect(astreinte).toMatchObject({
      modeCalcul: 'astreinte',
      dureeDeclareeMin: 840,
      // Déduction de la plage payée 23 h → 0 h (60 min), pas de la durée réelle (40 min).
      dureeDeduiteMin: 60,
      dureeNetteMin: 780,
      dureePayeeMin: 780,
      centiemesAstreinte: { declaree: 1400, deduite: 100, nette: 1300 },
      // 13,00 h × 10,00 €/h × 0,09 = 11,70 €, sans majoration de nuit.
      montantCentimes: 1170,
      detailTarifs: [
        { code: 'ASTREINTE', minutesReelles: 780, minutesPayees: 780, centiemes: 1300, montantCentimes: 1170 },
      ],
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
    // Cahier des charges v1.24 : 2,70 € ; 10,00 € ; 15,00 € ; 2,55 € + 16,60 € = 19,15 € ; 15,00 €.
    expect(resultats.map((r) => r.montantCentimes)).toEqual([270, 1000, 1500, 1915, 1500])
    // Astreinte nette 3,00 h : l'intervention de 08 h 00 est déduite jusqu'à 09 h 00 (D-045).
    expect(resultats[0].dureeNetteMin).toBe(180)
    expect(resultats[0].centiemesAstreinte).toEqual({ declaree: 400, deduite: 100, nette: 300 })
    expect(totaliser(resultats, natures).parCodeTarif).toEqual([
      { code: 'A', minutesReelles: 122, minutesPayees: 150, montantCentimes: 2500 },
      { code: 'B', minutesReelles: 20, minutesPayees: 50, montantCentimes: 1660 },
      { code: 'C', minutesReelles: 10, minutesPayees: 10, montantCentimes: 255 },
      { code: 'D', minutesReelles: 120, minutesPayees: 120, montantCentimes: 1500 },
      { code: 'ASTREINTE', minutesReelles: 180, minutesPayees: 180, montantCentimes: 270 },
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
      detailTarifs: [{ code: 'D', minutesReelles: 120, minutesPayees: 120, centiemes: 200, montantCentimes: 1500 }],
    })
    expect(dimanche.montantCentimes).toBe(1500)
  })

  // D-051 : durée réelle convertie en centièmes d'heure arrondis au plus
  // proche, puis montant arrondi au centime (demi vers le haut).
  it('taux fixe en centièmes (D-051) : 2 h 10 = 2,17 h × 10,00 € × 0,75 = 16,275 € → 16,28 €', () => {
    const [resultat] = calculer([activite('manoeuvre', '2026-06-29 09:00', '2026-06-29 11:10')])
    expect(resultat).toMatchObject({
      modeCalcul: 'taux_fixe',
      dureePayeeMin: 130,
      montantCentimes: 1628,
      detailTarifs: [{ code: 'D', minutesReelles: 130, minutesPayees: 130, centiemes: 217, montantCentimes: 1628 }],
    })
    // En minutes exactes avec arrondi unique, l'ancien calcul donnait 16,25 €.
    expect(resultat.montantCentimes).not.toBe(1625)
  })

  it('taux fixe en centièmes (D-051) : 25 min = 0,42 h × 10,00 € × 0,75 = 3,15 €', () => {
    const [resultat] = calculer([activite('manoeuvre', '2026-06-29 18:00', '2026-06-29 18:25')])
    expect(resultat.detailTarifs).toEqual([
      { code: 'D', minutesReelles: 25, minutesPayees: 25, centiemes: 42, montantCentimes: 315 },
    ])
    expect(resultat.montantCentimes).toBe(315)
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

// ---------------------------------------------------------------------------
// Conformité à l'état des indemnités du SDIS (D-044, D-045, D-046, étape 3.7).
// Cas anonymisés, reproduits au centime. Données de test : tarif de base
// FICTIF de 8,77 €/h ; coefficients du règlement (A = 1, B = 2, C = 1,5,
// D = 0,75, ASTREINTE = 0,09). Octobre 2026 : vendredis 02, 09, 16 et 23 ;
// dimanches 04, 11 et 25 (la nuit du 24 au 25, changement d'heure, est
// évitée : l'astreinte du 25 commence à 15 h).

const tarifsSdis: Tarifs = {
  ...tarifsReglement,
  tarifsBase: [{ gradeId: 'sapeur', centimesParHeure: 877, dateEffet: '2025-01-01' }],
}

/** Intervention seule aux tarifs SDIS : [code, minutes réelles, minutes payées, centièmes, montant] par code. */
function interventionSdis(debut: string, fin: string) {
  const [resultat] = calculer([activite('intervention', debut, fin)], tarifsSdis)
  return {
    detail: resultat.detailTarifs.map(({ code, minutesReelles, minutesPayees, centiemes, montantCentimes }) => [
      code,
      minutesReelles,
      minutesPayees,
      centiemes,
      montantCentimes,
    ]),
    finPayee: resultat.finPayee,
    montant: resultat.montantCentimes,
  }
}

/** Centièmes et montant d'une astreinte aux tarifs SDIS (première activité de la liste). */
function astreinteSdis(resultat: ReturnType<typeof calculer>[number]) {
  return { centiemes: resultat.centiemesAstreinte, montant: resultat.montantCentimes, statut: resultat.statut }
}

describe('état des indemnités du SDIS : interventions (D-044)', () => {
  it('vendredi 21:51 → 22:51 : A 0,15 h = 1,32 € ; B 0,85 h = 14,91 € ; total 16,23 €', () => {
    expect(interventionSdis('2026-10-16 21:51', '2026-10-16 22:51')).toEqual({
      detail: [
        ['A', 9, 9, 15, 132],
        ['B', 51, 51, 85, 1491],
      ],
      finPayee: paris('2026-10-16 22:51').getTime(),
      montant: 1623,
    })
  })

  it('vendredi 21:51 → 22:20 réel : fin payée 22:51, le temps ajouté est au tarif B → 16,23 €', () => {
    expect(interventionSdis('2026-10-16 21:51', '2026-10-16 22:20')).toEqual({
      detail: [
        ['A', 9, 9, 15, 132],
        ['B', 20, 51, 85, 1491],
      ],
      finPayee: paris('2026-10-16 22:51').getTime(),
      montant: 1623,
    })
  })

  it('jeudi 21:04 → 22:19 : A 0,93 h = 8,16 € ; B 0,32 h = 5,61 € ; total 13,77 €', () => {
    expect(interventionSdis('2026-10-22 21:04', '2026-10-22 22:19')).toMatchObject({
      detail: [
        ['A', 56, 56, 93, 816],
        ['B', 19, 19, 32, 561],
      ],
      montant: 1377,
    })
  })

  it('dimanche 06:33 → 08:18 : B 0,45 h = 7,89 € ; C 1,30 h = 17,10 € ; total 24,99 €', () => {
    expect(interventionSdis('2026-10-04 06:33', '2026-10-04 08:18')).toMatchObject({
      detail: [
        ['B', 27, 27, 45, 789],
        ['C', 78, 78, 130, 1710],
      ],
      montant: 2499,
    })
  })

  it('dimanche 18:35 → 19:35 : C 1,00 h = 13,155 € → 13,16 € (demi vers le haut)', () => {
    expect(interventionSdis('2026-10-11 18:35', '2026-10-11 19:35')).toMatchObject({
      detail: [['C', 60, 60, 100, 1316]],
      montant: 1316,
    })
  })

  it('vendredi 04:36 → 06:06 : B 1,50 h = 26,31 €', () => {
    expect(interventionSdis('2026-10-09 04:36', '2026-10-09 06:06')).toMatchObject({
      detail: [['B', 90, 90, 150, 2631]],
      montant: 2631,
    })
  })

  it('samedi 10:56 → 12:26 : A 1,50 h = 13,16 €', () => {
    expect(interventionSdis('2026-10-03 10:56', '2026-10-03 12:26')).toMatchObject({
      detail: [['A', 90, 90, 150, 1316]],
      montant: 1316,
    })
  })

  it('intervention de 47 min seule : payée 1,00 h', () => {
    expect(interventionSdis('2026-10-05 10:00', '2026-10-05 10:47')).toEqual({
      detail: [['A', 47, 60, 100, 877]],
      finPayee: paris('2026-10-05 11:00').getTime(),
      montant: 877,
    })
  })
})

describe('état des indemnités du SDIS : astreintes (D-045, D-046)', () => {
  it('vendredi 18:30 → samedi 06:30, trois interventions : déduite 4,25 h ; nette 7,75 h', () => {
    const [astreinte] = calculer(
      [
        activite('astreinte', '2026-10-02 18:30', '2026-10-03 06:30'),
        activite('intervention', '2026-10-02 18:59', '2026-10-02 19:59'),
        activite('intervention', '2026-10-02 23:03', '2026-10-03 00:33'),
        activite('intervention', '2026-10-03 01:32', '2026-10-03 03:17'),
      ],
      tarifsSdis,
    )
    // 7,75 h × 8,77 € × 0,09 = 6,117… € → 6,12 € (règle de D-046). La
    // consigne de l'étape 3.7 indiquait 6,11 € ; le porteur a retenu 6,12 €
    // le 06/12/2026, conformément à D-046.
    expect(astreinteSdis(astreinte)).toEqual({
      centiemes: { declaree: 1200, deduite: 425, nette: 775 },
      montant: 612,
      statut: 'ok',
    })
  })

  it('jeudi 18:30 → vendredi 05:30 : déduite 2,00 + 0,90 (partie commune) = 2,90 h ; nette 8,10 h = 6,39 €', () => {
    const [astreinte] = calculer(
      [
        activite('astreinte', '2026-10-08 18:30', '2026-10-09 05:30'),
        activite('intervention', '2026-10-08 18:48', '2026-10-08 20:48'),
        activite('intervention', '2026-10-09 04:36', '2026-10-09 06:06'),
      ],
      tarifsSdis,
    )
    expect(astreinteSdis(astreinte)).toEqual({
      centiemes: { declaree: 1100, deduite: 290, nette: 810 },
      montant: 639,
      statut: 'ok',
    })
  })

  it('intervention à cheval sur deux astreintes séparées par un intervalle : 0,22 h et 0,28 h', () => {
    const [premiere, seconde] = calculer(
      [
        activite('astreinte', '2026-10-25 15:00', '2026-10-26 06:00'),
        activite('astreinte', '2026-10-26 06:30', '2026-10-26 12:30'),
        activite('intervention', '2026-10-26 04:15', '2026-10-26 05:15'),
        activite('intervention', '2026-10-26 05:47', '2026-10-26 06:47'),
        activite('intervention', '2026-10-26 09:24', '2026-10-26 11:09'),
      ],
      tarifsSdis,
    )
    // 13,78 h × 8,77 € × 0,09 = 10,876… € → 10,88 €.
    expect(astreinteSdis(premiere)).toEqual({
      centiemes: { declaree: 1500, deduite: 122, nette: 1378 },
      montant: 1088,
      statut: 'ok',
    })
    // 3,97 h × 8,77 € × 0,09 = 3,133… € → 3,13 €.
    expect(astreinteSdis(seconde)).toEqual({
      centiemes: { declaree: 600, deduite: 203, nette: 397 },
      montant: 313,
      statut: 'ok',
    })
  })

  it('samedi 06:30 → 18:30, entretien (taux fixe, D) et intervention : nette 9,00 h = 7,10 € ; entretien 13,16 €', () => {
    const [astreinte, entretien] = calculer(
      [
        activite('astreinte', '2026-10-17 06:30', '2026-10-17 18:30'),
        activite('manoeuvre', '2026-10-17 09:00', '2026-10-17 11:00'),
        activite('intervention', '2026-10-17 14:58', '2026-10-17 15:58'),
      ],
      tarifsSdis,
    )
    expect(astreinteSdis(astreinte)).toEqual({
      centiemes: { declaree: 1200, deduite: 300, nette: 900 },
      montant: 710,
      statut: 'ok',
    })
    // Taux fixe (D-051) : 2,00 h × 8,77 € × 0,75 = 13,155 € → 13,16 €.
    expect(entretien).toMatchObject({ montantCentimes: 1316, centiemesAstreinte: null })
    expect(entretien.detailTarifs).toEqual([
      { code: 'D', minutesReelles: 120, minutesPayees: 120, centiemes: 200, montantCentimes: 1316 },
    ])
  })

  it('taux fixe aux tarifs du SDIS (D-051) : 25 min = 0,42 h × 8,77 € × 0,75 = 2,762… € → 2,76 €', () => {
    const [resultat] = calculer([activite('manoeuvre', '2026-10-19 18:00', '2026-10-19 18:25')], tarifsSdis)
    expect(resultat.detailTarifs).toEqual([
      { code: 'D', minutesReelles: 25, minutesPayees: 25, centiemes: 42, montantCentimes: 276 },
    ])
  })

  it('plages payées qui se chevauchent (21:04–22:04 et 21:51–22:51) : union 21:04–22:51 = 1,78 h, sans double déduction', () => {
    const [astreinte] = calculer(
      [
        activite('astreinte', '2026-10-16 18:30', '2026-10-17 06:30'),
        activite('intervention', '2026-10-16 21:04', '2026-10-16 21:51'),
        activite('intervention', '2026-10-16 21:51', '2026-10-16 22:51'),
      ],
      tarifsSdis,
    )
    expect(astreinteSdis(astreinte)).toEqual({
      centiemes: { declaree: 1200, deduite: 178, nette: 1022 },
      montant: 807,
      statut: 'ok',
    })
  })

  it('astreinte entièrement couverte par une plage payée : nette 0,00 h ; 0,00 €', () => {
    const [astreinte] = calculer(
      [
        activite('astreinte', '2026-10-05 10:00', '2026-10-05 10:45'),
        activite('intervention', '2026-10-05 09:50', '2026-10-05 10:20'),
      ],
      tarifsSdis,
    )
    expect(astreinte).toMatchObject({
      dureeDeduiteMin: 45,
      dureeNetteMin: 0,
      centiemesAstreinte: { declaree: 75, deduite: 75, nette: 0 },
      montantCentimes: 0,
      statut: 'ok',
    })
  })

  it('exemple de référence : astreinte 08:00–12:00, intervention 08:00–08:45 → nette 3,00 h', () => {
    const [astreinte] = calculer([
      activite('astreinte', '2026-06-26 08:00', '2026-06-26 12:00'),
      activite('intervention', '2026-06-26 08:00', '2026-06-26 08:45'),
    ])
    expect(astreinte).toMatchObject({
      dureeDeduiteMin: 60,
      dureeNetteMin: 180,
      centiemesAstreinte: { declaree: 400, deduite: 100, nette: 300 },
    })
  })

  it('intervention en « taux manquant » pendant une astreinte : déduite avec sa plage payée', () => {
    const sansB: Tarifs = {
      ...tarifsSdis,
      coefficients: tarifsSdis.coefficients.filter((c) => c.code !== 'B'),
    }
    const [astreinte, interventionNuit] = calculer(
      [
        activite('astreinte', '2026-10-02 18:30', '2026-10-03 06:30'),
        activite('intervention', '2026-10-02 23:03', '2026-10-02 23:20'),
      ],
      sansB,
    )
    expect(interventionNuit).toMatchObject({
      statut: 'taux_manquant',
      montantCentimes: null,
      finPayee: paris('2026-10-03 00:03').getTime(),
    })
    // Plage payée 23:03 → 00:03 déduite : 1,00 h. 11,00 h × 8,77 € × 0,09 = 8,68 €.
    expect(astreinteSdis(astreinte)).toEqual({
      centiemes: { declaree: 1200, deduite: 100, nette: 1100 },
      montant: 868,
      statut: 'ok',
    })
  })
})

describe('déduction par la plage payée : cas limites de 3.4 (D-045, D-046)', () => {
  it("plage payée qui dépasse la fin de l'astreinte : seule la partie commune est déduite", () => {
    const [astreinte] = calculer([
      activite('astreinte', '2026-06-23 06:30', '2026-06-23 12:30'),
      activite('intervention', '2026-06-23 12:00', '2026-06-23 12:20'),
    ])
    // Plage payée 12:00 → 13:00 ; partie commune 12:00 → 12:30.
    expect(astreinte).toMatchObject({
      dureeDeduiteMin: 30,
      centiemesAstreinte: { declaree: 600, deduite: 50, nette: 550 },
    })
  })

  it("plage réelle finie avant l'astreinte, plage payée qui y entre : la partie commune est déduite", () => {
    const [astreinte] = calculer([
      activite('astreinte', '2026-06-23 07:45', '2026-06-23 11:30'),
      activite('intervention', '2026-06-23 07:00', '2026-06-23 07:30'),
    ])
    // Plage payée 07:00 → 08:00 ; partie commune 07:45 → 08:00 = 15 min = 0,25 h.
    expect(astreinte).toMatchObject({
      dureeDeduiteMin: 15,
      centiemesAstreinte: { declaree: 375, deduite: 25, nette: 350 },
    })
  })
})
