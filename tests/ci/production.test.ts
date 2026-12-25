// @vitest-environment node
// Contrôle de la publication en production (D-065, D-066), exécuté par
// « npm run test » et donc par le job « controles » avant tout déploiement :
//   - le workflow production.yml et la configuration wrangler.production.jsonc ;
//   - les gardes exécutées par ce workflow (scripts/ci/gardes-production.ts).
// Aucune valeur réelle ici : références, adresses et clés sont fictives.

import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
  EMPREINTE_RECETTE,
  VALEURS_REQUISES,
  commitDansMain,
  empreinte,
  verifierCible,
  verifierEmpreinteRecette,
  verifierEtiquette,
} from '../../scripts/ci/gardes-production.ts'
import {
  PRODUCTION,
  declencheEtiquette,
  declenchePush,
  lireJsonc,
  verifierConfiguration,
  verifierProduction,
} from './verifier-workflow.ts'

const lire = (chemin: string) =>
  readFileSync(resolve(process.cwd(), chemin), 'utf8').replace(/\r\n/g, '\n')
const WORKFLOW = lire('.github/workflows/production.yml')

describe('workflow de production (.github/workflows/production.yml)', () => {
  it('respecte les garde-fous', () => {
    expect(verifierProduction(WORKFLOW)).toEqual([])
  })

  it('applique les migrations, compile puis publie, dans cet ordre', () => {
    const etapes = ['supabase link', 'supabase db push --remote', 'run: npm run build', 'wrangler deploy']
    const positions = etapes.map((etape) => WORKFLOW.indexOf(etape))
    expect(positions.every((p) => p > 0)).toBe(true)
    expect(positions).toEqual([...positions].sort((a, b) => a - b))
  })

  it('vérifie toutes les valeurs requises, et n’en utilise aucune autre', () => {
    // Les deux autres noms (VITE_…) reprennent des valeurs déjà vérifiées.
    const verifiees = Object.keys(PRODUCTION).filter((nom) => !nom.startsWith('VITE_'))
    expect([...VALEURS_REQUISES].sort()).toEqual(verifiees.sort())
    const garde = WORKFLOW.slice(WORKFLOW.indexOf('- name: Vérifier la cible'), WORKFLOW.indexOf('gardes-production.ts cible'))
    for (const nom of VALEURS_REQUISES) expect(garde).toContain(`${nom}: \${{ ${PRODUCTION[nom]} }}`)
  })
})

describe('déclenchement de la production (D-065)', () => {
  it.each([['v1.0.0'], ['v1.0.0-beta.1'], ['v2.10.3']])('étiquette %s : déclenchement', (etiquette) => {
    expect(declencheEtiquette(WORKFLOW, etiquette)).toBe(true)
  })

  it.each([['1.0.0'], ['recette-1'], ['essai/v1.0.0']])('étiquette %s : pas de déclenchement', (etiquette) => {
    expect(declencheEtiquette(WORKFLOW, etiquette)).toBe(false)
  })

  it('une fusion dans main ne déclenche rien, quel que soit le fichier', () => {
    for (const fichier of ['src/engine/index.ts', 'supabase/migrations/x.sql', 'package.json', 'README.md']) {
      expect(declenchePush(WORKFLOW, 'main', [fichier])).toBe(false)
    }
  })

  it('une branche nommée comme une version ne déclenche rien', () => {
    expect(declenchePush(WORKFLOW, 'v1.0.0', ['package.json'])).toBe(false)
  })
})

// Les garde-fous détectent bien chaque écart (sinon le premier test ne prouve rien).
describe('verifierProduction détecte', () => {
  it.each<[string, string, string, RegExp]>([
    ['un lancement manuel', "      - 'v*'\n", "      - 'v*'\n  workflow_dispatch:\n", /seul l'événement/],
    ['un déclenchement par main', '    tags:\n', '    branches: [main]\n    tags:\n', /limité aux étiquettes/],
    ['un motif d’étiquette trop large', "      - 'v*'\n", "      - '*'\n", /limité aux étiquettes/],
    ['une publication annulable', 'cancel-in-progress: false', 'cancel-in-progress: true', /annulée/],
    ['une étiquette non vérifiée', 'gardes-production.ts etiquette', 'autre.ts', /étiquette/],
    ['un historique incomplet', '          fetch-depth: 0\n', '          fetch-depth: 1\n', /historique/],
    ['des contrôles qui n’attendent pas l’étiquette', '    needs: etiquette\n', '', /dépendre de « etiquette »/],
    ['un déploiement qui n’attend pas les contrôles', '    needs: controles\n', '', /dépendre de « controles »/],
    ['un déploiement malgré un échec', '    needs: controles\n', '    needs: controles\n    if: always()\n', /malgré un échec/],
    ['des secrets transmis aux contrôles', 'controles.yml\n\n', 'controles.yml\n    secrets: inherit\n\n', /reçoit un secret/],
    ['une cible non vérifiée', 'gardes-production.ts cible', 'autre.ts', /avant toute écriture/],
    ['le seed', 'db push --remote', 'db push --remote --include-seed', /seed/],
    ['un « db reset » distant', 'run: npm run build', 'run: npx supabase db reset --remote', /remise à zéro/],
    ['le secret de la recette', 'secrets.PROD_SUPABASE_DB_PASSWORD', 'secrets.SUPABASE_DB_PASSWORD', /non autorisée : secrets\.SUPABASE_DB_PASSWORD/],
    ['la variable de la recette', 'vars.PROD_VITE_SUPABASE_URL', 'vars.VITE_SUPABASE_URL', /non autorisée : vars\.VITE_SUPABASE_URL/],
    ['un nom propre à la recette', '--project-ref "$PROD_SUPABASE_PROJECT_REF"', '--project-ref "$SUPABASE_PROJECT_REF"', /nom propre à la recette/],
    ['la configuration Cloudflare de la recette', ' --config wrangler.production.jsonc', '', /wrangler\.production\.jsonc/],
    ['une adresse en clair', '${{ vars.PROD_VITE_SUPABASE_URL }}', 'https://abcdefghijklmnopqrst.supabase.co', /adresse réelle/],
  ])('%s', (_cas, avant, apres, attendu) => {
    const modifie = WORKFLOW.replaceAll(avant, apres)
    expect(modifie).not.toBe(WORKFLOW)
    expect(verifierProduction(modifie).join()).toMatch(attendu)
  })

  it('une écriture placée avant la vérification de la cible', () => {
    const modifie = WORKFLOW.replace(
      '      - name: Vérifier la cible\n',
      '      - name: Trop tôt\n        run: npx supabase link --project-ref x\n\n      - name: Vérifier la cible\n',
    )
    expect(modifie).not.toBe(WORKFLOW)
    expect(verifierProduction(modifie).join()).toMatch(/avant toute écriture/)
  })
})

describe('configuration Cloudflare de la production (wrangler.production.jsonc)', () => {
  const texte = lire('wrangler.production.jsonc')

  it('aucune valeur en clair', () => {
    expect(verifierConfiguration(texte)).toEqual([])
  })

  it('identique à la recette, sauf le nom et les adresses publiques', () => {
    const recette = lireJsonc(lire('wrangler.jsonc'))
    expect(recette.name).toBe('spv-recette')
    expect(lireJsonc(texte)).toEqual({
      ...recette,
      name: 'spv-production',
      workers_dev: true,
      preview_urls: false,
    })
  })
})

describe('garde « etiquette »', () => {
  it.each([['1.0.0-beta.1'], ['1.0.0'], ['2.13.4']])('accepte l’étiquette de la version %s', (version) => {
    expect(verifierEtiquette(`v${version}`, version, true)).toEqual([])
  })

  it('la version actuelle de package.json peut être publiée', () => {
    const { version } = JSON.parse(lire('package.json')) as { version: string }
    expect(verifierEtiquette(`v${version}`, version, true)).toEqual([])
    // package-lock.json porte la même version.
    expect((JSON.parse(lire('package-lock.json')) as { version: string }).version).toBe(version)
  })

  it('refuse une étiquette différente de la version', () => {
    expect(verifierEtiquette('v1.0.1', '1.0.0', true).join()).toMatch(/ne correspond pas/)
    expect(verifierEtiquette('v1.0.0', '1.0.0-beta.1', true).join()).toMatch(/ne correspond pas/)
  })

  it('refuse un commit absent de main', () => {
    expect(verifierEtiquette('v1.0.0', '1.0.0', false).join()).toMatch(/n'est pas dans main/)
  })

  it.each([['v1.0'], ['v1.0.0-rc.1'], ['version-1'], ['']])('refuse la forme « %s »', (etiquette) => {
    expect(verifierEtiquette(etiquette, etiquette.slice(1), true).join()).toMatch(/n'a pas la forme/)
  })
})

describe('commitDansMain (dépôt Git temporaire)', () => {
  let depot: string
  const git = (...args: string[]) => {
    const { status, stderr } = spawnSync(
      'git',
      ['-c', 'user.name=Test', '-c', 'user.email=test@example.test', '-c', 'commit.gpgsign=false', ...args],
      { cwd: depot, encoding: 'utf8' },
    )
    if (status !== 0) throw new Error(`git ${args.join(' ')} : ${stderr}`)
  }

  beforeAll(() => {
    depot = mkdtempSync(join(tmpdir(), 'garde-etiquette-'))
    git('init', '-q', '-b', 'main')
    git('commit', '-q', '--allow-empty', '-m', 'premier')
    git('commit', '-q', '--allow-empty', '-m', 'second')
    git('update-ref', 'refs/remotes/origin/main', 'HEAD')
  })
  afterAll(() => rmSync(depot, { recursive: true, force: true }))

  it('vrai pour le dernier commit de main et pour un plus ancien', () => {
    git('checkout', '-q', '--detach', 'main')
    expect(commitDansMain(depot)).toBe(true)
    git('checkout', '-q', '--detach', 'main~1')
    expect(commitDansMain(depot)).toBe(true)
  })

  it('faux pour un commit resté sur une autre branche', () => {
    git('checkout', '-q', '-B', 'autre', 'main')
    git('commit', '-q', '--allow-empty', '-m', 'non fusionné')
    expect(commitDansMain(depot)).toBe(false)
  })

  it('s’arrête en erreur si main est introuvable, au lieu de conclure', () => {
    git('update-ref', '-d', 'refs/remotes/origin/main')
    expect(() => commitDansMain(depot)).toThrow(/Vérification impossible/)
  })
})

describe('garde « cible »', () => {
  const REF_PRODUCTION = 'productionfictiveabc'
  const REF_RECETTE = 'recettefictiveabcdef'
  const adresse = (reference: string) => `https://${reference}.supabase.co`
  const valeurs: Record<string, string> = {
    SUPABASE_ACCESS_TOKEN: 'jeton-fictif',
    PROD_SUPABASE_PROJECT_REF: REF_PRODUCTION,
    PROD_SUPABASE_DB_PASSWORD: 'mot-de-passe-fictif',
    PROD_VITE_SUPABASE_URL: adresse(REF_PRODUCTION),
    PROD_VITE_SUPABASE_ANON_KEY: 'sb_publishable_x',
    CLOUDFLARE_API_TOKEN: 'jeton-fictif',
    CLOUDFLARE_ACCOUNT_ID: 'compte-fictif',
  }
  const verifier = (modifs: Record<string, string | undefined>) =>
    verifierCible({ ...valeurs, ...modifs }, empreinte(REF_RECETTE)).join('\n')

  it('accepte une cible de production cohérente', () => {
    expect(verifier({})).toBe('')
  })

  it.each([...VALEURS_REQUISES])('refuse %s vide ou absent', (nom) => {
    expect(verifier({ [nom]: '' })).toBe(`${nom} est vide ou absent`)
    expect(verifier({ [nom]: ' \n' })).toBe(`${nom} est vide ou absent`)
    expect(verifier({ [nom]: undefined })).toBe(`${nom} est vide ou absent`)
  })

  it('refuse la référence de la recette', () => {
    expect(verifier({ PROD_SUPABASE_PROJECT_REF: REF_RECETTE })).toMatch(/référence du projet de RECETTE/)
  })

  it('refuse l’adresse de la recette', () => {
    expect(verifier({ PROD_VITE_SUPABASE_URL: adresse(REF_RECETTE) })).toMatch(/adresse du projet de RECETTE/)
  })

  it('refuse la recette même quand référence et adresse se correspondent', () => {
    const problemes = verifier({
      PROD_SUPABASE_PROJECT_REF: REF_RECETTE,
      PROD_VITE_SUPABASE_URL: adresse(REF_RECETTE),
    })
    expect(problemes).toMatch(/référence du projet de RECETTE/)
    expect(problemes).toMatch(/adresse du projet de RECETTE/)
  })

  it('refuse une adresse qui ne correspond pas à la référence', () => {
    expect(verifier({ PROD_VITE_SUPABASE_URL: adresse('autreprojetfictifabc') })).toMatch(/ne correspond pas/)
  })

  it('refuse une référence ou une adresse mal formée (espace, retour à la ligne)', () => {
    expect(verifier({ PROD_SUPABASE_PROJECT_REF: `${REF_PRODUCTION}\n` })).toMatch(/référence de projet/)
    expect(verifier({ PROD_VITE_SUPABASE_URL: `${adresse(REF_PRODUCTION)}/rest` })).toMatch(/n’a pas la forme/)
  })

  it('refuse une clé secrète à la place de la clé publique', () => {
    const jwt = (role: string) =>
      `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ role })).toString('base64url')}.signature`
    expect(verifier({ PROD_VITE_SUPABASE_ANON_KEY: 'sb_secret_x' })).toMatch(/clé SECRÈTE/)
    expect(verifier({ PROD_VITE_SUPABASE_ANON_KEY: jwt('service_role') })).toMatch(/clé SECRÈTE/)
    expect(verifier({ PROD_VITE_SUPABASE_ANON_KEY: jwt('anon') })).toBe('')
  })

  it('n’affiche jamais une valeur', () => {
    const problemes = verifier({ PROD_SUPABASE_PROJECT_REF: 'valeur-a-ne-pas-afficher' })
    expect(problemes).not.toBe('')
    expect(problemes).not.toContain('valeur-a-ne-pas-afficher')
  })
})

describe('garde « recette » (empreinte à jour)', () => {
  it('est une empreinte SHA-256, pas une valeur en clair', () => {
    expect(EMPREINTE_RECETTE).toMatch(/^[a-f0-9]{64}$/)
    expect(verifierConfiguration(lire('scripts/ci/gardes-production.ts'))).toEqual([])
  })

  it('accepte le projet connu, signale un projet recréé ou une valeur vide', () => {
    const connue = empreinte('recettefictiveabcdef')
    expect(verifierEmpreinteRecette('recettefictiveabcdef', connue)).toEqual([])
    expect(verifierEmpreinteRecette('nouvellerecettefictiv', connue).join()).toMatch(/a changé/)
    expect(verifierEmpreinteRecette('', connue).join()).toMatch(/vide/)
  })
})
