import { describe, expect, it } from 'vitest'
import type {
  LigneCaserne,
  LigneGrade,
  LigneHistoriqueGrade,
  LigneTarifBase,
} from '@/data/conversions'
import { ErreurDonnees, ErreurDoublon } from '@/data/erreurs'
import { MESSAGE_CHAMP_OBLIGATOIRE, MESSAGE_DATE_INVALIDE } from '@/features/admin/regles-admin'
import { MESSAGES_COMMUNS } from '@/lib/messages'
import {
  MESSAGES_PROFIL,
  changementPrecedent,
  changementsProgrammes,
  dernierChangement,
  elementsProposes,
  libelleCaserne,
  libelleGrade,
  lirePrenomOuNom,
  lireSaisieGradeProfil,
  lireSaisieIdentite,
  messageDatePosterieure,
  messageErreurHistorique,
  messageRecalcul,
  profilIncomplet,
  tauxIndemnisation,
} from './regles-profil'

function ligne(id: string, gradeId: string, dateEffet: string): LigneHistoriqueGrade {
  return { id, user_id: 'u1', grade_id: gradeId, date_effet: dateEffet }
}

// ---- Identité (5.1, D-057) -------------------------------------------------------

describe('lirePrenomOuNom', () => {
  it('retire les espaces de début et de fin', () => {
    expect(lirePrenomOuNom('  Camille  ')).toEqual({ valeur: 'Camille', erreur: null })
  })

  it('refuse un champ vide ou fait d’espaces', () => {
    expect(lirePrenomOuNom('').erreur).toBe(MESSAGE_CHAMP_OBLIGATOIRE)
    expect(lirePrenomOuNom('   ').erreur).toBe(MESSAGE_CHAMP_OBLIGATOIRE)
  })

  it('accepte 100 caractères, refuse 101 (comptés comme dans la base)', () => {
    expect(lirePrenomOuNom('a'.repeat(100)).valeur).toHaveLength(100)
    expect(lirePrenomOuNom('a'.repeat(101)).erreur).toBe(MESSAGES_PROFIL.texteTropLong)
    // Les espaces retirés ne comptent pas.
    expect(lirePrenomOuNom(` ${'é'.repeat(100)} `).erreur).toBeNull()
    // Un emoji compte pour un caractère, comme char_length() dans la base.
    expect(lirePrenomOuNom('😀'.repeat(100)).erreur).toBeNull()
  })
})

describe('lireSaisieIdentite', () => {
  it('renvoie prénom et nom nettoyés et la caserne', () => {
    expect(lireSaisieIdentite({ prenom: ' Camille ', nom: ' Exemple ', caserneId: 'c1' })).toEqual({
      saisie: { prenom: 'Camille', nom: 'Exemple', caserneId: 'c1' },
      erreurs: {},
    })
  })

  it('signale chaque champ vide', () => {
    expect(lireSaisieIdentite({ prenom: '', nom: ' ', caserneId: '' })).toEqual({
      saisie: null,
      erreurs: {
        prenom: MESSAGE_CHAMP_OBLIGATOIRE,
        nom: MESSAGE_CHAMP_OBLIGATOIRE,
        caserneId: MESSAGE_CHAMP_OBLIGATOIRE,
      },
    })
  })
})

describe('profilIncomplet (« Complétez votre profil. »)', () => {
  it('vrai tant que le prénom, le nom ou la caserne manque', () => {
    expect(profilIncomplet({ prenom: null, nom: null, caserneId: null })).toBe(true)
    expect(profilIncomplet({ prenom: 'Camille', nom: 'Exemple', caserneId: null })).toBe(true)
    expect(profilIncomplet({ prenom: 'Camille', nom: '  ', caserneId: 'c1' })).toBe(true)
    expect(profilIncomplet({ prenom: 'Camille', nom: 'Exemple', caserneId: 'c1' })).toBe(false)
  })
})

describe('elementsProposes, libelleCaserne et libelleGrade (D-018, D-057)', () => {
  const casernes: LigneCaserne[] = [
    { id: 'alpha', libelle: 'Caserne Alpha', ordre: 1, actif: true },
    { id: 'charlie', libelle: 'Caserne Charlie', ordre: 2, actif: false },
    { id: 'bravo', libelle: 'Caserne Bravo', ordre: 3, actif: true },
  ]
  const grades: LigneGrade[] = [
    { id: 'sapeur', libelle: 'Sapeur', ordre: 1, actif: true },
    { id: 'ancien', libelle: 'Ancien grade', ordre: 2, actif: false },
  ]

  it('éléments actifs seulement, dans l’ordre reçu', () => {
    expect(elementsProposes(casernes, null).map((c) => c.id)).toEqual(['alpha', 'bravo'])
  })

  it('l’élément archivé déjà choisi reste proposé (il peut être conservé)', () => {
    expect(elementsProposes(casernes, 'charlie').map((c) => c.id)).toEqual([
      'alpha',
      'charlie',
      'bravo',
    ])
    expect(elementsProposes(grades, 'ancien').map((g) => g.id)).toEqual(['sapeur', 'ancien'])
  })

  it('un élément archivé est signalé dans la liste', () => {
    expect(libelleCaserne(casernes[0])).toBe('Caserne Alpha')
    expect(libelleCaserne(casernes[1])).toBe('Caserne Charlie (Archivée)')
    expect(libelleGrade(grades[1])).toBe('Ancien grade (Archivé)')
  })
})

// ---- Mon grade (5.2, D-056) ------------------------------------------------------

describe('dernierChangement, changementPrecedent, changementsProgrammes', () => {
  // Lignes volontairement dans le désordre.
  const historique = [
    ligne('h2', 'caporal', '2025-03-01'),
    ligne('h3', 'sergent', '2027-01-01'),
    ligne('h1', 'sapeur', '2024-01-01'),
  ]

  it('dernier changement : la date d’effet la plus récente, même programmée', () => {
    expect(dernierChangement(historique)?.id).toBe('h3')
    expect(dernierChangement([ligne('h1', 'sapeur', '2024-01-01')])?.id).toBe('h1')
  })

  it('changement précédent : celui qui précède le dernier', () => {
    expect(changementPrecedent(historique)?.id).toBe('h2')
    expect(changementPrecedent([ligne('h1', 'sapeur', '2024-01-01')])).toBeNull()
  })

  it('historique vide : ni dernier ni précédent', () => {
    expect(dernierChangement([])).toBeNull()
    expect(changementPrecedent([])).toBeNull()
  })

  it('changements programmés : dates postérieures au jour, de la plus proche à la plus lointaine', () => {
    expect(changementsProgrammes(historique, '2026-12-11').map((l) => l.id)).toEqual(['h3'])
    expect(changementsProgrammes(historique, '2027-01-01')).toEqual([])
    expect(changementsProgrammes(historique, '2025-01-01').map((l) => l.id)).toEqual(['h2', 'h3'])
  })
})

describe('lireSaisieGradeProfil (D-056)', () => {
  it('renvoie le grade et la date d’effet', () => {
    expect(lireSaisieGradeProfil({ gradeId: 'sergent', dateEffet: '2027-01-01' }, null)).toEqual({
      saisie: { gradeId: 'sergent', dateEffet: '2027-01-01' },
      erreurs: {},
    })
  })

  it('exige le grade et une date existante', () => {
    expect(lireSaisieGradeProfil({ gradeId: '', dateEffet: '2026-02-30' }, null)).toEqual({
      saisie: null,
      erreurs: { gradeId: MESSAGE_CHAMP_OBLIGATOIRE, dateEffet: MESSAGE_DATE_INVALIDE },
    })
    expect(lireSaisieGradeProfil({ gradeId: 'sapeur', dateEffet: '' }, null).erreurs).toEqual({
      dateEffet: MESSAGE_CHAMP_OBLIGATOIRE,
    })
  })

  it('date égale ou antérieure à la borne refusée ; postérieure acceptée', () => {
    const message = 'La date doit être postérieure au 01/03/2025.'
    expect(messageDatePosterieure('2025-03-01')).toBe(message)
    expect(
      lireSaisieGradeProfil({ gradeId: 'sergent', dateEffet: '2025-03-01' }, '2025-03-01').erreurs,
    ).toEqual({ dateEffet: message })
    expect(
      lireSaisieGradeProfil({ gradeId: 'sergent', dateEffet: '2025-02-28' }, '2025-03-01').erreurs,
    ).toEqual({ dateEffet: message })
    expect(
      lireSaisieGradeProfil({ gradeId: 'sergent', dateEffet: '2025-03-02' }, '2025-03-01').saisie,
    ).toEqual({ gradeId: 'sergent', dateEffet: '2025-03-02' })
  })

  it('sans borne (premier grade, ou correction du seul changement) : toute date convient', () => {
    expect(lireSaisieGradeProfil({ gradeId: 'sapeur', dateEffet: '1990-01-01' }, null).erreurs).toEqual(
      {},
    )
  })
})

describe('messageRecalcul (D-021)', () => {
  it('cite la date au format JJ/MM/AAAA (texte de la spécification 5.2)', () => {
    expect(messageRecalcul('2026-11-17')).toBe(
      'Les montants de vos activités à partir du 17/11/2026 seront recalculés.',
    )
  })
})

describe('messageErreurHistorique', () => {
  it('doublon de date d’effet : message de la spécification (D-028)', () => {
    expect(messageErreurHistorique(new ErreurDoublon('date_effet_grade'))).toBe(
      'Un grade est déjà enregistré à cette date.',
    )
  })

  it('autre erreur : message générique', () => {
    expect(messageErreurHistorique(new ErreurDonnees('Failed to fetch'))).toBe(
      MESSAGES_COMMUNS.erreurServeur,
    )
  })
})

// ---- Taux d'indemnisation (5.3, D-057) ---------------------------------------------

describe('tauxIndemnisation', () => {
  // Montants fictifs.
  const tarifs: LigneTarifBase[] = [
    { id: 't1', grade_id: 'sapeur', montant_horaire: 10, date_effet: '2025-01-01' },
    { id: 't2', grade_id: 'caporal', montant_horaire: 11, date_effet: '2025-01-01' },
    { id: 't3', grade_id: 'caporal', montant_horaire: 13, date_effet: '2026-07-01' },
    { id: 't4', grade_id: 'caporal', montant_horaire: 14, date_effet: '2027-01-01' },
  ]

  it('tarif de base du grade actuel, en vigueur à la date du jour', () => {
    const historique = [ligne('h1', 'sapeur', '2024-01-01'), ligne('h2', 'caporal', '2025-03-01')]
    expect(tauxIndemnisation(historique, tarifs, '2026-12-11')?.id).toBe('t3')
    expect(tauxIndemnisation(historique, tarifs, '2026-06-30')?.id).toBe('t2')
  })

  it('un changement de grade programmé ne compte pas encore', () => {
    const historique = [ligne('h1', 'sapeur', '2024-01-01'), ligne('h2', 'caporal', '2027-01-01')]
    expect(tauxIndemnisation(historique, tarifs, '2026-12-11')?.id).toBe('t1')
  })

  it('sans grade actuel ou sans tarif à la date : null (« Non disponible »)', () => {
    expect(tauxIndemnisation([], tarifs, '2026-12-11')).toBeNull()
    expect(tauxIndemnisation([ligne('h1', 'caporal', '2027-01-01')], tarifs, '2026-12-11')).toBeNull()
    expect(tauxIndemnisation([ligne('h1', 'sergent', '2024-01-01')], tarifs, '2026-12-11')).toBeNull()
    expect(tauxIndemnisation([ligne('h1', 'sapeur', '2024-01-01')], tarifs, '2024-12-31')).toBeNull()
  })
})
