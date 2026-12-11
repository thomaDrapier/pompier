import { describe, expect, it } from 'vitest'
import {
  ErreurAstreinteEtIntervention,
  ErreurAstreinteVerrouillee,
  ErreurDejaServi,
  ErreurDonnees,
  ErreurDoublon,
  ErreurModeCalculVerrouille,
  ErreurCodeTarifInterdit,
  ErreurCodeTarifInvalide,
  ErreurValeurNegative,
} from '@/data/erreurs'
import { MESSAGES, messageErreur, messageRecalculActivites } from './messages'

describe('messageErreur', () => {
  it('« déjà servi » : message propre au grade, à la nature ou à la caserne (6.2, 6.3, 6.5)', () => {
    expect(messageErreur(new ErreurDejaServi(), 'grade')).toBe(
      'Ce grade a déjà servi : archivez-le plutôt.',
    )
    expect(messageErreur(new ErreurDejaServi(), 'nature')).toBe(
      'Cette nature a déjà servi : archivez-la plutôt.',
    )
    expect(messageErreur(new ErreurDejaServi(), 'caserne')).toBe(
      'Cette caserne a déjà servi : archivez-la plutôt.',
    )
  })

  it('doublons : messages des spécifications', () => {
    expect(messageErreur(new ErreurDoublon('libelle_grade'))).toBe('Un grade porte déjà ce libellé.')
    expect(messageErreur(new ErreurDoublon('code_nature'))).toBe('Une nature porte déjà ce code.')
    expect(messageErreur(new ErreurDoublon('libelle_caserne'))).toBe(
      'Une caserne porte déjà ce libellé.',
    )
    expect(messageErreur(new ErreurDoublon('tarif_base'))).toBe(
      'Un tarif de base existe déjà pour ce grade à cette date d’effet.',
    )
    expect(messageErreur(new ErreurDoublon('coefficient'))).toBe(
      'Un coefficient existe déjà pour ce code à cette date d’effet.',
    )
  })

  it('verrous de D-022 et D-050 : une seule explication (6.3)', () => {
    const explication =
      'Cette nature a déjà été utilisée. Pour changer son mode de calcul, créez une nouvelle nature et archivez celle-ci.'
    expect(MESSAGES.modeCalculVerrouille).toBe(explication)
    expect(messageErreur(new ErreurAstreinteVerrouillee())).toBe(explication)
    expect(messageErreur(new ErreurModeCalculVerrouille())).toBe(explication)
  })

  it('valeur négative et code de tarif refusés par la base (D-041)', () => {
    expect(messageErreur(new ErreurValeurNegative())).toBe('La valeur doit être positive ou nulle.')
    expect(messageErreur(new ErreurCodeTarifInvalide())).toBe('Code de tarif invalide.')
    expect(messageErreur(new ErreurCodeTarifInterdit())).toBe(
      'Une astreinte ou une intervention n’a pas de code de tarif.',
    )
  })

  it('astreinte et intervention à la fois : message de la spécification 6.3 (D-032)', () => {
    expect(messageErreur(new ErreurAstreinteEtIntervention())).toBe(
      'Une nature ne peut pas être à la fois une astreinte et une intervention.',
    )
  })

  it('toute autre erreur : message générique (réseau ou serveur)', () => {
    expect(messageErreur(new ErreurDonnees('Failed to fetch'))).toBe(MESSAGES.erreurServeur)
    expect(messageErreur(new Error('?'))).toBe(MESSAGES.erreurServeur)
  })
})

describe('messageRecalculActivites (D-020, spécifications 6.4)', () => {
  it('cite la date au format JJ/MM/AAAA', () => {
    expect(messageRecalculActivites('2026-01-01')).toBe(
      'Les montants des activités à partir du 01/01/2026 seront recalculés.',
    )
  })
})
