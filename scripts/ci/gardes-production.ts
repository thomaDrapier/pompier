// Gardes de la publication (D-065, D-066), exécutées par les workflows GitHub avec
// Node seul, avant « npm ci » (aucune dépendance) :
//   node scripts/ci/gardes-production.ts etiquette   production.yml, job « etiquette »
//   node scripts/ci/gardes-production.ts cible       production.yml, job « deploiement »
//   node scripts/ci/gardes-production.ts recette     recette.yml, job « deploiement »
//
// Une garde qui trouve un problème l'affiche et termine en erreur : GitHub arrête
// alors le job, avant toute écriture. Les messages nomment les secrets et variables,
// jamais leur valeur. Tests : tests/ci/production.test.ts.

import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

// Empreinte SHA-256 de la référence du projet Supabase de RECETTE. Elle permet de
// refuser la recette comme cible sans donner au workflow de production un seul
// secret ni une seule variable de la recette. Le workflow de recette vérifie à chaque
// publication qu'elle est à jour (garde « recette »).
export const EMPREINTE_RECETTE = '62ae526e5cea953aad036e9fcf6eb93a04897497380e3256efb0c00fb05a5f50'

// Valeurs sans lesquelles la production ne peut pas être publiée.
export const VALEURS_REQUISES = [
  'SUPABASE_ACCESS_TOKEN',
  'PROD_SUPABASE_PROJECT_REF',
  'PROD_SUPABASE_DB_PASSWORD',
  'PROD_VITE_SUPABASE_URL',
  'PROD_VITE_SUPABASE_ANON_KEY',
  'CLOUDFLARE_API_TOKEN',
  'CLOUDFLARE_ACCOUNT_ID',
] as const

// Formes admises d'une étiquette de version (D-065) : vX.Y.Z ou vX.Y.Z-beta.N.
const FORME_ETIQUETTE = /^v\d+\.\d+\.\d+(-beta\.\d+)?$/
// Référence d'un projet Supabase, et adresse de son API.
const FORME_REFERENCE = /^[a-z]{20}$/
const FORME_ADRESSE = /^https:\/\/([a-z]{20})\.supabase\.co$/

export function empreinte(reference: string): string {
  return createHash('sha256').update(reference).digest('hex')
}

/** Problèmes d'une étiquette de version (liste vide si elle peut être publiée). */
export function verifierEtiquette(
  etiquette: string,
  versionPaquet: string,
  commitDansMain: boolean,
): string[] {
  const problemes: string[] = []
  if (!FORME_ETIQUETTE.test(etiquette)) {
    problemes.push(`l'étiquette « ${etiquette} » n'a pas la forme vX.Y.Z ou vX.Y.Z-beta.N`)
  }
  if (etiquette !== `v${versionPaquet}`) {
    problemes.push(
      `l'étiquette « ${etiquette} » ne correspond pas à la version de package.json (v${versionPaquet} attendue)`,
    )
  }
  if (!commitDansMain) {
    problemes.push(`le commit de l'étiquette « ${etiquette} » n'est pas dans main`)
  }
  return problemes
}

/** Le commit extrait (HEAD) fait-il partie de origin/main ? */
export function commitDansMain(dossier: string): boolean {
  const { status, stderr } = spawnSync(
    'git',
    ['merge-base', '--is-ancestor', 'HEAD', 'refs/remotes/origin/main'],
    { cwd: dossier, encoding: 'utf8' },
  )
  // 0 : oui ; 1 : non ; toute autre valeur : la question n'a pas pu être posée.
  if (status === 0) return true
  if (status === 1) return false
  throw new Error(`Vérification impossible : ${stderr || 'git ne répond pas'}`)
}

// Clé secrète de Supabase : nouvelle forme (sb_secret_…) ou ancien jeton JWT dont le
// rôle n'est pas « anon ». Publiée dans l'interface, elle ouvrirait toute la base.
function estCleSecrete(cle: string): boolean {
  if (cle.startsWith('sb_secret_')) return true
  const charge = /^eyJ[\w-]*\.([\w-]+)\./.exec(cle)?.[1]
  if (!charge) return false
  try {
    const { role } = JSON.parse(Buffer.from(charge, 'base64url').toString('utf8')) as { role?: string }
    return role !== 'anon'
  } catch {
    return true
  }
}

/** Problèmes de la cible de production (liste vide si l'on peut écrire). */
export function verifierCible(
  valeurs: Record<string, string | undefined>,
  empreinteRecette: string = EMPREINTE_RECETTE,
): string[] {
  const vides = VALEURS_REQUISES.filter((nom) => !valeurs[nom]?.trim())
  if (vides.length > 0) return vides.map((nom) => `${nom} est vide ou absent`)

  const problemes: string[] = []
  const reference = valeurs.PROD_SUPABASE_PROJECT_REF ?? ''
  const adresse = valeurs.PROD_VITE_SUPABASE_URL ?? ''
  const referenceAdresse = FORME_ADRESSE.exec(adresse)?.[1]

  if (!FORME_REFERENCE.test(reference)) {
    problemes.push('PROD_SUPABASE_PROJECT_REF n’est pas une référence de projet (20 lettres minuscules)')
  }
  if (empreinte(reference) === empreinteRecette) {
    problemes.push('PROD_SUPABASE_PROJECT_REF est la référence du projet de RECETTE')
  }
  if (referenceAdresse === undefined) {
    problemes.push('PROD_VITE_SUPABASE_URL n’a pas la forme https://<référence>.supabase.co')
  } else if (empreinte(referenceAdresse) === empreinteRecette) {
    problemes.push('PROD_VITE_SUPABASE_URL est l’adresse du projet de RECETTE')
  }
  if (referenceAdresse !== undefined && referenceAdresse !== reference) {
    problemes.push('PROD_VITE_SUPABASE_URL ne correspond pas à PROD_SUPABASE_PROJECT_REF')
  }
  if (estCleSecrete(valeurs.PROD_VITE_SUPABASE_ANON_KEY ?? '')) {
    problemes.push('PROD_VITE_SUPABASE_ANON_KEY est une clé SECRÈTE : utiliser la clé publique (publishable)')
  }
  return problemes
}

/** Problèmes de l'empreinte de la recette (liste vide si elle est à jour). */
export function verifierEmpreinteRecette(
  reference: string | undefined,
  empreinteRecette: string = EMPREINTE_RECETTE,
): string[] {
  if (!reference?.trim()) return ['SUPABASE_PROJECT_REF est vide ou absent']
  if (empreinte(reference) === empreinteRecette) return []
  return [
    'le projet de recette a changé : mettre à jour EMPREINTE_RECETTE dans scripts/ci/gardes-production.ts ' +
      '(README, « Environnement de production »)',
  ]
}

function executer(garde: string | undefined): string[] {
  switch (garde) {
    case 'etiquette': {
      if (process.env.GITHUB_REF_TYPE !== 'tag') return ['ce workflow ne se lance que par une étiquette']
      const { version } = JSON.parse(readFileSync(resolve('package.json'), 'utf8')) as { version: string }
      return verifierEtiquette(process.env.GITHUB_REF_NAME ?? '', version, commitDansMain(process.cwd()))
    }
    case 'cible':
      return verifierCible(process.env)
    case 'recette':
      return verifierEmpreinteRecette(process.env.SUPABASE_PROJECT_REF)
    default:
      return [`garde inconnue : « ${garde ?? ''} » (etiquette, cible ou recette)`]
  }
}

// Exécution directe par Node ; rien ne se passe quand un test importe ce fichier.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const garde = process.argv[2]
  const problemes = executer(garde)
  // « ::error:: » : GitHub affiche le message en tête de l'exécution.
  for (const probleme of problemes) console.log(`::error::${probleme}`)
  if (problemes.length > 0) process.exitCode = 1
  else console.log(`Garde « ${garde} » : conforme.`)
}
