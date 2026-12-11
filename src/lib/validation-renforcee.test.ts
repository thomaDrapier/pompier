import { describe, expect, it } from 'vitest'
import { PHRASE_VALIDATION, estSaisieJeValide } from './validation-renforcee'

describe('estSaisieJeValide (validation renforcée, D-055)', () => {
  it('la phrase attendue est « JE VALIDE »', () => {
    expect(PHRASE_VALIDATION).toBe('JE VALIDE')
  })

  it('accepte la phrase exacte, sans distinction de casse', () => {
    expect(estSaisieJeValide('JE VALIDE')).toBe(true)
    expect(estSaisieJeValide('je valide')).toBe(true)
    expect(estSaisieJeValide('Je Valide')).toBe(true)
  })

  it('ignore les espaces de début et de fin', () => {
    expect(estSaisieJeValide('  JE VALIDE  ')).toBe(true)
  })

  it('refuse une saisie vide, incomplète ou différente', () => {
    expect(estSaisieJeValide('')).toBe(false)
    expect(estSaisieJeValide('JE VALID')).toBe(false)
    expect(estSaisieJeValide('JEVALIDE')).toBe(false)
    expect(estSaisieJeValide('JE  VALIDE')).toBe(false)
    expect(estSaisieJeValide('OUI')).toBe(false)
    expect(estSaisieJeValide('JE VALIDE.')).toBe(false)
  })
})
