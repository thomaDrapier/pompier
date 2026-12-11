import { describe, expect, it } from 'vitest'
import {
  MESSAGE_CHAMP_OBLIGATOIRE,
  MESSAGE_DATE_INVALIDE,
} from '@/features/admin/regles-admin'
import {
  DESCRIPTIONS_CODES,
  MESSAGES_COEFFICIENT,
  MESSAGES_MONTANT,
  MESSAGE_VALEUR_NEGATIVE,
  formaterValeur,
  lireCodeDemande,
  lireCoefficient,
  lireMontantHoraire,
  lireSaisieLigne,
  lireVue,
  recapitulatif,
  valeurVersChamp,
} from './regles-grille'
import type { LigneValeur } from './regles-grille'

// Tous les montants et coefficients de ce fichier sont fictifs.

describe('lireVue et lireCodeDemande (adresse de la grille, 6.4)', () => {
  it('onglet « tarifs » par défaut ; valeur inconnue ignorée', () => {
    expect(lireVue(null)).toBe('tarifs')
    expect(lireVue('tarifs')).toBe('tarifs')
    expect(lireVue('coefficients')).toBe('coefficients')
    expect(lireVue('autre')).toBe('tarifs')
  })

  it('code de tarif demandé : un des cinq codes, sinon ignoré', () => {
    expect(lireCodeDemande('A')).toBe('A')
    expect(lireCodeDemande('ASTREINTE')).toBe('ASTREINTE')
    expect(lireCodeDemande('E')).toBeNull()
    expect(lireCodeDemande('a')).toBeNull()
    expect(lireCodeDemande(null)).toBeNull()
  })
})

describe('DESCRIPTIONS_CODES (texte de la spécification 6.4)', () => {
  it('une description par code', () => {
    expect(DESCRIPTIONS_CODES).toEqual({
      A: 'Interventions de jour (7 h – 22 h), jour ordinaire ; natures à taux fixe de code A',
      B: 'Interventions de nuit (22 h – 7 h)',
      C: 'Interventions de jour, dimanche et jours fériés',
      D: 'Natures à taux fixe de code D',
      ASTREINTE: 'Astreintes (durée nette)',
    })
  })
})

describe('lireMontantHoraire (tarif de base, 2 décimales)', () => {
  it('accepte la virgule ou le point, et les espaces autour', () => {
    expect(lireMontantHoraire('12,50')).toEqual({ valeur: 12.5, erreur: null })
    expect(lireMontantHoraire('12.5').valeur).toBe(12.5)
    expect(lireMontantHoraire(' 12 ').valeur).toBe(12)
    expect(lireMontantHoraire('0').valeur).toBe(0)
  })

  it('calcule sans imprécision des nombres à virgule', () => {
    expect(lireMontantHoraire('0,1').valeur).toBe(0.1)
    expect(lireMontantHoraire('1,15').valeur).toBe(1.15)
    expect(lireMontantHoraire('99999999,99').valeur).toBe(99999999.99)
  })

  it('refuse un champ vide, un texte, plus de 2 décimales, un montant trop élevé', () => {
    expect(lireMontantHoraire('  ').erreur).toBe(MESSAGE_CHAMP_OBLIGATOIRE)
    expect(lireMontantHoraire('douze').erreur).toBe(MESSAGES_MONTANT.invalide)
    expect(lireMontantHoraire('1e3').erreur).toBe(MESSAGES_MONTANT.invalide)
    expect(lireMontantHoraire('1 000').erreur).toBe(MESSAGES_MONTANT.invalide)
    expect(lireMontantHoraire('12,505').erreur).toBe(MESSAGES_MONTANT.decimales)
    expect(lireMontantHoraire('100000000').erreur).toBe(MESSAGES_MONTANT.tropEleve)
  })

  it('refuse une valeur négative avec le message de la spécification', () => {
    expect(lireMontantHoraire('-1').erreur).toBe(MESSAGE_VALEUR_NEGATIVE)
    expect(lireMontantHoraire('-12,50').erreur).toBe('La valeur doit être positive ou nulle.')
  })
})

describe('lireCoefficient (4 décimales)', () => {
  it('accepte jusqu’à 4 décimales', () => {
    expect(lireCoefficient('1,5')).toEqual({ valeur: 1.5, erreur: null })
    expect(lireCoefficient('0,0925').valeur).toBe(0.0925)
    expect(lireCoefficient('2').valeur).toBe(2)
    expect(lireCoefficient('9999,9999').valeur).toBe(9999.9999)
  })

  it('refuse un champ vide, un texte, plus de 4 décimales, un coefficient trop élevé', () => {
    expect(lireCoefficient('').erreur).toBe(MESSAGE_CHAMP_OBLIGATOIRE)
    expect(lireCoefficient('un et demi').erreur).toBe(MESSAGES_COEFFICIENT.invalide)
    expect(lireCoefficient('1,23456').erreur).toBe(MESSAGES_COEFFICIENT.decimales)
    expect(lireCoefficient('10000').erreur).toBe(MESSAGES_COEFFICIENT.tropEleve)
    expect(lireCoefficient('-0,5').erreur).toBe(MESSAGE_VALEUR_NEGATIVE)
  })
})

describe('formaterValeur et valeurVersChamp', () => {
  it('tarif : « 12,00 €/h » à l’affichage, « 12,50 » dans le champ', () => {
    expect(formaterValeur('tarif', 12)).toBe('12,00 €/h')
    expect(valeurVersChamp('tarif', 12.5)).toBe('12,50')
  })

  it('coefficient : sans zéros inutiles à l’affichage comme dans le champ', () => {
    expect(formaterValeur('coefficient', 1.5)).toBe('1,5')
    expect(valeurVersChamp('coefficient', 0.09)).toBe('0,09')
    expect(valeurVersChamp('coefficient', 2)).toBe('2')
  })

  it('la valeur remise dans le champ se relit à l’identique', () => {
    expect(lireMontantHoraire(valeurVersChamp('tarif', 11.05)).valeur).toBe(11.05)
    expect(lireCoefficient(valeurVersChamp('coefficient', 1.2345)).valeur).toBe(1.2345)
  })
})

describe('lireSaisieLigne', () => {
  it('renvoie la valeur et la date d’effet', () => {
    expect(lireSaisieLigne({ valeur: '11,50', dateEffet: '2027-01-01' }, 'tarif')).toEqual({
      saisie: { valeur: 11.5, dateEffet: '2027-01-01' },
      erreurs: {},
    })
    expect(lireSaisieLigne({ valeur: '1,5', dateEffet: '2027-01-01' }, 'coefficient').saisie).toEqual(
      { valeur: 1.5, dateEffet: '2027-01-01' },
    )
  })

  it('signale chaque champ en erreur, selon le type de valeur', () => {
    expect(lireSaisieLigne({ valeur: '', dateEffet: '2027-02-30' }, 'tarif')).toEqual({
      saisie: null,
      erreurs: { valeur: MESSAGE_CHAMP_OBLIGATOIRE, dateEffet: MESSAGE_DATE_INVALIDE },
    })
    // 3 décimales : acceptées pour un coefficient, refusées pour un tarif.
    expect(lireSaisieLigne({ valeur: '1,125', dateEffet: '2027-01-01' }, 'coefficient').erreurs).toEqual(
      {},
    )
    expect(lireSaisieLigne({ valeur: '1,125', dateEffet: '2027-01-01' }, 'tarif').erreurs).toEqual({
      valeur: MESSAGES_MONTANT.decimales,
    })
  })
})

describe('recapitulatif (validation renforcée, D-055)', () => {
  // 11/12/2026 à 10:00, heure de Paris.
  const maintenant = new Date('2026-12-11T09:00:00Z')
  const tarifs: LigneValeur[] = [
    { id: 't1', valeur: 11, date_effet: '2026-01-01' },
    { id: 't2', valeur: 12, date_effet: '2027-07-01' },
  ]
  const contexteTarif = { type: 'tarif' as const, element: 'Caporal', lignes: tarifs, maintenant }
  const recalcul = (date: string) =>
    `Les montants des activités à partir du ${date} seront recalculés.`
  const detailSuppression =
    'Les activités concernées reprendront la valeur précédente, ou passeront en « taux manquant ».'

  it('nouvelle ligne à une date future : ancienne valeur = valeur en vigueur à cette date', () => {
    expect(
      recapitulatif(
        { type: 'nouvelle', saisie: { valeur: 11.5, dateEffet: '2027-01-01' } },
        contexteTarif,
      ),
    ).toEqual({
      titre: 'Nouveau tarif de base',
      elements: [
        { libelle: 'Grade', valeur: 'Caporal' },
        { libelle: 'Valeur', valeur: '11,00 €/h → 11,50 €/h' },
        { libelle: 'Date d’effet', valeur: '01/01/2027' },
      ],
      avertissements: [],
    })
    // Après la ligne de juillet 2027, c'est elle qui est remplacée.
    expect(
      recapitulatif(
        { type: 'nouvelle', saisie: { valeur: 13, dateEffet: '2028-01-01' } },
        contexteTarif,
      ).elements[1],
    ).toEqual({ libelle: 'Valeur', valeur: '12,00 €/h → 13,00 €/h' })
  })

  it('nouvelle ligne avant toute autre : « Aucun tarif » ou « Aucun coefficient »', () => {
    expect(
      recapitulatif(
        { type: 'nouvelle', saisie: { valeur: 10, dateEffet: '2030-01-01' } },
        { ...contexteTarif, lignes: [] },
      ).elements[1].valeur,
    ).toBe('Aucun tarif → 10,00 €/h')
    expect(
      recapitulatif(
        { type: 'nouvelle', saisie: { valeur: 1.5, dateEffet: '2030-01-01' } },
        { type: 'coefficient', element: 'A', lignes: [], maintenant },
      ),
    ).toEqual({
      titre: 'Nouveau coefficient',
      elements: [
        { libelle: 'Code', valeur: 'A' },
        { libelle: 'Valeur', valeur: 'Aucun coefficient → 1,5' },
        { libelle: 'Date d’effet', valeur: '01/01/2030' },
      ],
      avertissements: [],
    })
  })

  it('nouvelle ligne à une date passée (le jour même compris) : recalcul annoncé (D-020)', () => {
    expect(
      recapitulatif(
        { type: 'nouvelle', saisie: { valeur: 11.5, dateEffet: '2026-12-11' } },
        contexteTarif,
      ).avertissements,
    ).toEqual([recalcul('11/12/2026')])
  })

  it('correction : ancienne → nouvelle valeur et date ; recalcul depuis la plus ancienne date passée', () => {
    expect(
      recapitulatif(
        {
          type: 'correction',
          ligne: tarifs[0],
          saisie: { valeur: 11.2, dateEffet: '2026-03-01' },
        },
        contexteTarif,
      ),
    ).toEqual({
      titre: 'Corriger le tarif de base',
      elements: [
        { libelle: 'Grade', valeur: 'Caporal' },
        { libelle: 'Valeur', valeur: '11,00 €/h → 11,20 €/h' },
        { libelle: 'Date d’effet', valeur: '01/01/2026 → 01/03/2026' },
      ],
      avertissements: [recalcul('01/01/2026')],
    })
  })

  it('correction sans changement de date ni de valeur : chacune affichée une fois', () => {
    const recap = recapitulatif(
      { type: 'correction', ligne: tarifs[1], saisie: { valeur: 12.5, dateEffet: '2027-07-01' } },
      contexteTarif,
    )
    expect(recap.elements[1].valeur).toBe('12,00 €/h → 12,50 €/h')
    expect(recap.elements[2].valeur).toBe('01/07/2027')
    // Deux dates futures : aucun montant affiché ne change.
    expect(recap.avertissements).toEqual([])
  })

  it('suppression d’une ligne passée : recalcul, puis valeur précédente ou « taux manquant »', () => {
    expect(
      recapitulatif({ type: 'suppression', ligne: tarifs[0] }, contexteTarif),
    ).toEqual({
      titre: 'Supprimer le tarif de base',
      elements: [
        { libelle: 'Grade', valeur: 'Caporal' },
        { libelle: 'Valeur supprimée', valeur: '11,00 €/h' },
        { libelle: 'Date d’effet', valeur: '01/01/2026' },
      ],
      avertissements: [recalcul('01/01/2026'), detailSuppression],
    })
  })

  it('suppression d’une ligne à venir : pas de recalcul annoncé', () => {
    const recap = recapitulatif(
      { type: 'suppression', ligne: { id: 'c1', valeur: 1.5, date_effet: '2027-07-01' } },
      { type: 'coefficient', element: 'ASTREINTE', lignes: [], maintenant },
    )
    expect(recap.titre).toBe('Supprimer le coefficient')
    expect(recap.elements[1]).toEqual({ libelle: 'Valeur supprimée', valeur: '1,5' })
    expect(recap.avertissements).toEqual([detailSuppression])
  })
})
