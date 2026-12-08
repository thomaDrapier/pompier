// @vitest-environment node
// Contrôle du workflow de recette lui-même (D-048), exécuté par « npm run test »
// et donc par le job « controles » avant tout déploiement.

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  declenchePush,
  motifVersRegExp,
  verifierConfiguration,
  verifierWorkflow,
} from './verifier-workflow.ts'

// Fins de ligne ramenées à LF (le dépôt peut être extrait en CRLF sous Windows).
const lire = (chemin: string) =>
  readFileSync(resolve(process.cwd(), chemin), 'utf8').replace(/\r\n/g, '\n')
const WORKFLOW = lire('.github/workflows/recette.yml')

describe('workflow de recette (.github/workflows/recette.yml)', () => {
  it('respecte les garde-fous', () => {
    expect(verifierWorkflow(WORKFLOW)).toEqual([])
  })

  it('applique les migrations au projet de recette sans le seed', () => {
    expect(WORKFLOW).toMatch(/supabase db push --remote/)
    expect(WORKFLOW).toMatch(/wrangler deploy/)
  })
})

// D-052 : la documentation seule ne relance ni les contrôles ni la publication.
describe('déclenchement du workflow de recette (D-052)', () => {
  const declenche = (...fichiers: string[]) => declenchePush(WORKFLOW, 'main', fichiers)

  it.each([
    ['docs/decisions.md'],
    ['docs/architecture-recette.html'],
    ['docs/archives/cahier_des_charges_v1.0.pdf'],
    ['CLAUDE.md'],
    ['README.md'],
    ['tests/e2e/NOTES.md'],
  ])('documentation seule (%s) : pas de déclenchement', (fichier) => {
    expect(declenche(fichier)).toBe(false)
  })

  it('plusieurs fichiers de documentation ensemble : pas de déclenchement', () => {
    expect(declenche('docs/decisions.md', 'docs/cahier_des_charges.md', 'docs/avancement.md', 'CLAUDE.md')).toBe(
      false,
    )
  })

  it.each([
    ['src/engine/index.ts'],
    ['tests/rls/referentiel.test.ts'],
    ['supabase/migrations/20261208120000_verrou_mode_calcul.sql'],
    ['supabase/config.toml'],
    ['.github/workflows/recette.yml'],
    ['package.json'],
    ['wrangler.jsonc'],
    ['public/_headers'],
    ['index.html'],
  ])('code, migration, configuration ou workflow (%s) : déclenchement', (fichier) => {
    expect(declenche(fichier)).toBe(true)
  })

  it('documentation et code ensemble : déclenchement', () => {
    expect(declenche('docs/decisions.md', 'CLAUDE.md', 'src/engine/index.ts')).toBe(true)
  })

  it('une autre branche ne déclenche rien', () => {
    expect(declenchePush(WORKFLOW, 'feat/j3-8-verrou-arrondi', ['src/engine/index.ts'])).toBe(false)
  })
})

describe('motifs de filtre (règles de GitHub)', () => {
  it('« ** » couvre les sous-dossiers, « * » s’arrête à « / »', () => {
    expect(motifVersRegExp('docs/**').test('docs/a/b.md')).toBe(true)
    expect(motifVersRegExp('**.md').test('a/b/c.md')).toBe(true)
    expect(motifVersRegExp('*.md').test('a/b.md')).toBe(false)
    expect(motifVersRegExp('*.md').test('README.md')).toBe(true)
    expect(motifVersRegExp('docs/**').test('docsx/a.md')).toBe(false)
  })
})

describe('configuration Cloudflare', () => {
  it('wrangler.jsonc : Worker sans script, application d’une seule page, aucune valeur en clair', () => {
    const texte = lire('wrangler.jsonc')
    expect(verifierConfiguration(texte)).toEqual([])
    expect(texte).toMatch(/"directory":\s*"\.\/dist"/)
    expect(texte).toMatch(/"not_found_handling":\s*"single-page-application"/)
    expect(texte).not.toMatch(/"main"\s*:/)
  })

  it('public/_headers : aucune valeur en clair', () => {
    expect(verifierConfiguration(lire('public/_headers'))).toEqual([])
  })
})

// Les garde-fous détectent bien chaque écart (sinon le premier test ne prouve rien).
describe('verifierWorkflow détecte', () => {
  const base = WORKFLOW

  it('--include-seed', () => {
    const modifie = base.replace('db push --remote', 'db push --remote --include-seed')
    expect(verifierWorkflow(modifie).join()).toMatch(/seed/)
  })

  it('un « db reset » distant', () => {
    const modifie = base.replace(
      'run: npm run build\n\n      - name: Publier',
      'run: npx supabase db reset --remote\n\n      - name: Publier',
    )
    expect(modifie).not.toBe(base)
    expect(verifierWorkflow(modifie).join()).toMatch(/remise à zéro|hors du job/)
  })

  it('un « db reset » dans le job de déploiement, même sans option', () => {
    const modifie = base.replace(
      'run: npm run build\n\n      - name: Publier',
      'run: npx supabase db reset\n\n      - name: Publier',
    )
    expect(modifie).not.toBe(base)
    expect(verifierWorkflow(modifie).join()).toMatch(/hors du job/)
  })

  it('une valeur de clé en clair', () => {
    const cle = 'eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiYW5vbiJ9xx.signature'
    const modifie = base.replace('${{ vars.VITE_SUPABASE_ANON_KEY }}', cle)
    const problemes = verifierWorkflow(modifie).join()
    expect(problemes).toMatch(/VITE_SUPABASE_ANON_KEY doit valoir/)
    expect(problemes).toMatch(/JWT/)
  })

  it('une adresse réelle de projet Supabase', () => {
    const modifie = base.replace('${{ vars.VITE_SUPABASE_URL }}', 'https://abcdefghijklmnopqrst.supabase.co')
    expect(verifierWorkflow(modifie).join()).toMatch(/adresse réelle/)
  })

  it('un secret donné au job « controles »', () => {
    const modifie = base.replace(
      'run: npx supabase db reset',
      'run: npx supabase db reset\n        env:\n          JETON: ${{ secrets.CLOUDFLARE_API_TOKEN }}',
    )
    expect(verifierWorkflow(modifie).join()).toMatch(/controles.*reçoit/)
  })

  it('un déploiement qui n’attend pas les contrôles', () => {
    const modifie = base.replace('    needs: controles\n', '')
    expect(modifie).not.toBe(base)
    expect(verifierWorkflow(modifie).join()).toMatch(/dépendre/)
  })

  it('un lancement manuel retiré', () => {
    const modifie = base.replace(/^ {2}workflow_dispatch:\n/m, '')
    expect(modifie).not.toBe(base)
    expect(verifierWorkflow(modifie).join()).toMatch(/workflow_dispatch/)
  })

  it('un filtre qui écarterait aussi le code (sinon le test de déclenchement ne prouve rien)', () => {
    const modifie = base.replace("      - '**.md'\n", "      - '**.md'\n      - 'src/**'\n")
    expect(modifie).not.toBe(base)
    expect(declenchePush(modifie, 'main', ['src/engine/index.ts'])).toBe(false)
  })

  it('un identifiant de compte Cloudflare dans wrangler.jsonc', () => {
    const texte = '{ "name": "spv-recette", "account_id": "0123456789abcdef0123456789abcdef" }'
    expect(verifierConfiguration(texte).join()).toMatch(/account_id/)
  })
})
