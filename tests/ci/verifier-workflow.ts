// Garde-fous du déploiement continu (D-048, D-065), vérifiés par
// tests/ci/workflow.test.ts (recette, contrôles communs) et
// tests/ci/production.test.ts (production).
//
// Un workflow de publication (recette.yml, production.yml) ne doit jamais :
//   - appliquer le seed (comptes et données fictifs) à une base distante ;
//   - remettre à zéro une base distante (« db reset ») ;
//   - publier sans attendre la réussite des contrôles communs (controles.yml) ;
//   - leur transmettre un secret ou une variable du dépôt ;
//   - contenir une valeur de clé, de jeton ou d'identifiant en clair : seuls les
//     NOMS des secrets et variables y figurent (${{ secrets.X }}, ${{ vars.X }}) ;
//   - lire un secret ou une variable d'un autre environnement : chaque workflow a sa
//     liste de références autorisées (RECETTE, PRODUCTION).
//
// Déclenchement : declenchePush() et declencheEtiquette() simulent les règles de
// GitHub. La documentation seule ne déclenche pas la recette (D-052) ; la production
// ne se déclenche que par une étiquette « v* » (D-065).

// Variables d'environnement transmises aux étapes, et référence attendue pour chacune.
export type Attendus = Readonly<Record<string, string>>

export const RECETTE: Attendus = {
  SUPABASE_ACCESS_TOKEN: 'secrets.SUPABASE_ACCESS_TOKEN',
  SUPABASE_DB_PASSWORD: 'secrets.SUPABASE_DB_PASSWORD',
  SUPABASE_PROJECT_REF: 'secrets.SUPABASE_PROJECT_REF',
  CLOUDFLARE_API_TOKEN: 'secrets.CLOUDFLARE_API_TOKEN',
  CLOUDFLARE_ACCOUNT_ID: 'secrets.CLOUDFLARE_ACCOUNT_ID',
  VITE_SUPABASE_URL: 'vars.VITE_SUPABASE_URL',
  VITE_SUPABASE_ANON_KEY: 'vars.VITE_SUPABASE_ANON_KEY',
}

export const PRODUCTION: Attendus = {
  SUPABASE_ACCESS_TOKEN: 'secrets.SUPABASE_ACCESS_TOKEN',
  PROD_SUPABASE_PROJECT_REF: 'secrets.PROD_SUPABASE_PROJECT_REF',
  PROD_SUPABASE_DB_PASSWORD: 'secrets.PROD_SUPABASE_DB_PASSWORD',
  CLOUDFLARE_API_TOKEN: 'secrets.CLOUDFLARE_API_TOKEN',
  CLOUDFLARE_ACCOUNT_ID: 'secrets.CLOUDFLARE_ACCOUNT_ID',
  PROD_VITE_SUPABASE_URL: 'vars.PROD_VITE_SUPABASE_URL',
  PROD_VITE_SUPABASE_ANON_KEY: 'vars.PROD_VITE_SUPABASE_ANON_KEY',
  // Noms attendus par l'application au build, avec les valeurs de la production.
  VITE_SUPABASE_URL: 'vars.PROD_VITE_SUPABASE_URL',
  VITE_SUPABASE_ANON_KEY: 'vars.PROD_VITE_SUPABASE_ANON_KEY',
}

// Noms propres à la recette, interdits partout dans le workflow de production, même
// comme simple nom de variable d'une étape. (VITE_SUPABASE_URL et
// VITE_SUPABASE_ANON_KEY sont aussi les noms lus par l'application : seule leur
// lecture dans les variables du dépôt est interdite, par la liste PRODUCTION.)
const NOMS_RECETTE = ['SUPABASE_DB_PASSWORD', 'SUPABASE_PROJECT_REF']

const CONTROLES_COMMUNS = './.github/workflows/controles.yml'

// Formes connues de valeurs sensibles écrites en clair.
const VALEURS_INTERDITES: { motif: RegExp; libelle: string }[] = [
  { motif: /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/, libelle: 'jeton JWT (clé anon ou service_role)' },
  { motif: /sb_(publishable|secret)_[A-Za-z0-9_-]{8,}/, libelle: 'clé Supabase (publishable ou secret)' },
  { motif: /sbp_[A-Za-z0-9]{20,}/, libelle: "jeton d'accès Supabase" },
  { motif: /https?:\/\/[a-z0-9]{20}\.supabase\.(co|in)/, libelle: "adresse réelle d'un projet Supabase" },
  { motif: /postgres(ql)?:\/\/[^\s'"]*:[^\s'"@$]+@(?!127\.0\.0\.1|localhost)/, libelle: 'chaîne de connexion avec mot de passe' },
  { motif: /\b[a-f0-9]{32}\b/, libelle: 'identifiant de compte Cloudflare' },
  { motif: /\b[A-Za-z0-9_-]{40}\b/, libelle: 'jeton Cloudflare' },
]

// Contenu d'un job : du début de « <nom>: » au job suivant (vide s'il est absent).
function job(workflow: string, nom: string): string {
  const jobs = workflow.search(/^jobs:/m)
  if (jobs < 0) return ''
  const texte = workflow.slice(jobs)
  const debut = texte.search(new RegExp(`^ {2}${nom}:`, 'm'))
  if (debut < 0) return ''
  const suite = texte.slice(debut + 1).search(/^ {2}[a-z0-9_-]+:/m)
  return suite < 0 ? texte.slice(debut) : texte.slice(debut, debut + 1 + suite)
}

// Lignes de commande et de configuration, sans les commentaires.
function sansCommentaires(texte: string): string[] {
  return texte.split(/\r?\n/).map((ligne) => ligne.replace(/(^|\s)#.*$/, '')).filter((l) => l.trim())
}

// Bloc « push: » de la section « on: » (lignes plus indentées que « push: »).
function blocPush(workflow: string): string[] | null {
  const lignes = workflow.split(/\r?\n/)
  const on = lignes.findIndex((l) => /^on:\s*$/.test(l))
  if (on < 0) return null
  const push = lignes.findIndex((l, i) => i > on && /^ {2}push:\s*$/.test(l))
  if (push < 0) return null
  const bloc: string[] = []
  for (const ligne of lignes.slice(push + 1)) {
    if (ligne.trim() === '' || /^\s*#/.test(ligne)) continue
    if (!/^ {4}/.test(ligne)) break
    bloc.push(ligne)
  }
  return bloc
}

// Événements de la section « on: » (push, workflow_dispatch, workflow_call…).
function evenements(workflow: string): string[] {
  const lignes = workflow.split(/\r?\n/)
  const on = lignes.findIndex((l) => /^on:/.test(l))
  if (on < 0) return []
  // Forme courte (« on: push », « on: [push] ») : rendue telle quelle.
  const court = /^on:\s*([^#\s].*)$/.exec(lignes[on])
  if (court) return [court[1].trim()]
  const cles: string[] = []
  for (const ligne of lignes.slice(on + 1)) {
    if (/^\S/.test(ligne) && !ligne.startsWith('#')) break
    const cle = /^ {2}([a-z_]+):/.exec(ligne)
    if (cle) cles.push(cle[1])
  }
  return cles
}

// Valeurs d'une liste YAML simple du bloc « push: », en ligne ([a, b]) ou en
// tirets ; null si la clé est absente.
function listePush(bloc: string[], cle: string): string[] | null {
  const debut = bloc.findIndex((l) => new RegExp(`^ {4}${cle}:`).test(l))
  if (debut < 0) return null
  const sansGuillemets = (v: string) => v.trim().replace(/^['"]|['"]$/g, '')
  const enLigne = /^ {4}[a-z-]+:\s*\[(.*)\]\s*$/.exec(bloc[debut])
  if (enLigne) return enLigne[1].split(',').map(sansGuillemets).filter(Boolean)
  const valeurs: string[] = []
  for (const ligne of bloc.slice(debut + 1)) {
    const element = /^ {6}-\s*(.+?)\s*$/.exec(ligne)
    if (!element) break
    valeurs.push(sansGuillemets(element[1]))
  }
  return valeurs
}

// Motif de filtre GitHub en expression régulière : « ** » couvre tout, « * »
// tout sauf « / », « ? » un caractère (hors « / »).
export function motifVersRegExp(motif: string): RegExp {
  let source = ''
  for (let i = 0; i < motif.length; i++) {
    const c = motif[i]
    if (c === '*' && motif[i + 1] === '*') {
      source += '.*'
      i++
    } else if (c === '*') source += '[^/]*'
    else if (c === '?') source += '[^/]'
    else source += c.replace(/[.+^${}()|[\]\\]/g, '\\$&')
  }
  return new RegExp(`^${source}$`)
}

/**
 * Une mise à jour de la branche, modifiant ces fichiers, déclenche-t-elle le
 * workflow ? Règles de GitHub : branche dans « branches » ; avec
 * « paths-ignore », au moins un fichier hors des motifs ; avec « paths », au
 * moins un fichier dans les motifs.
 */
export function declenchePush(workflow: string, branche: string, fichiers: string[]): boolean {
  const bloc = blocPush(workflow)
  if (bloc === null) return false
  const branches = listePush(bloc, 'branches')
  // Avec un filtre d'étiquettes et aucun filtre de branches, GitHub ignore les branches.
  if (branches === null && listePush(bloc, 'tags') !== null) return false
  if (branches !== null && !branches.some((m) => motifVersRegExp(m).test(branche))) return false
  const ignores = (listePush(bloc, 'paths-ignore') ?? []).map(motifVersRegExp)
  const chemins = listePush(bloc, 'paths')?.map(motifVersRegExp) ?? null
  return fichiers.some(
    (f) => !ignores.some((m) => m.test(f)) && (chemins === null || chemins.some((m) => m.test(f))),
  )
}

/** Une étiquette poussée déclenche-t-elle le workflow ? (règles de GitHub) */
export function declencheEtiquette(workflow: string, etiquette: string): boolean {
  const bloc = blocPush(workflow)
  if (bloc === null) return false
  const etiquettes = listePush(bloc, 'tags')
  // Avec un filtre de branches et aucun filtre d'étiquettes, GitHub les ignore.
  if (etiquettes === null) return listePush(bloc, 'branches') === null
  return etiquettes.some((m) => motifVersRegExp(m).test(etiquette))
}

// Valeurs écrites en clair.
function valeursEnClair(lignes: string[]): string[] {
  return lignes.flatMap((ligne) =>
    VALEURS_INTERDITES.filter(({ motif }) => motif.test(ligne)).map(
      ({ libelle }) => `valeur en clair (${libelle}) : « ${ligne.trim()} »`,
    ),
  )
}

// Garde-fous communs à la recette et à la production.
function verifierPublication(workflow: string, attendus: Attendus): string[] {
  const problemes: string[] = []
  const lignes = sansCommentaires(workflow)
  const autorisees = new Set(Object.values(attendus))

  for (const ligne of lignes) {
    if (ligne.includes('--include-seed')) {
      problemes.push(`seed appliqué à une base distante : « ${ligne.trim()} »`)
    }
    // « db reset » n'existe que dans les contrôles communs (Supabase local).
    if (/\bdb\s+reset\b/.test(ligne)) {
      problemes.push(`remise à zéro d'une base distante : « ${ligne.trim()} »`)
    }
    // Clé « NOM: valeur » d'une étape : la valeur doit être la référence attendue.
    const affectation = /^\s*([A-Z][A-Z0-9_]*)\s*:\s*(.+?)\s*$/.exec(ligne)
    if (affectation && Object.hasOwn(attendus, affectation[1])) {
      const [, nom, valeur] = affectation
      if (/^\$\{\{\s*(\S+)\s*\}\}$/.exec(valeur)?.[1] !== attendus[nom]) {
        problemes.push(`${nom} doit valoir \${{ ${attendus[nom]} }}`)
      }
    }
    // Toute lecture d'un secret ou d'une variable doit figurer dans la liste.
    for (const [reference] of ligne.matchAll(/\b(?:secrets|vars)\.[A-Za-z0-9_]+/g)) {
      if (!autorisees.has(reference)) problemes.push(`référence non autorisée : ${reference}`)
    }
    // Formes qui contourneraient la liste : « secrets: inherit », toJSON(secrets)…
    if (/\b(?:secrets|vars)\b(?!\.[A-Za-z])/.test(ligne)) {
      problemes.push(`secrets ou variables transmis en bloc : « ${ligne.trim()} »`)
    }
  }
  problemes.push(...valeursEnClair(lignes))

  // Contrôles : le fichier commun, sans rien lui transmettre.
  const controles = sansCommentaires(job(workflow, 'controles'))
  if (controles.length === 0) {
    problemes.push('job « controles » introuvable')
  } else {
    if (!controles.some((l) => l.trim() === `uses: ${CONTROLES_COMMUNS}`)) {
      problemes.push(`le job « controles » doit appeler ${CONTROLES_COMMUNS}`)
    }
    if (controles.some((l) => /\b(secrets|vars|with)\b/.test(l))) {
      problemes.push('le job « controles » reçoit un secret, une variable ou un paramètre')
    }
  }

  // Le déploiement doit attendre la réussite des contrôles, sans condition qui
  // permettrait de passer outre (« if: always() », « continue-on-error »).
  const deploiement = job(workflow, 'deploiement')
  if (!/^ {4}needs:\s*\[?\s*controles\s*\]?\s*$/m.test(deploiement)) {
    problemes.push('le job « deploiement » doit dépendre de « controles » (needs: controles)')
  }
  if (lignes.some((l) => /^ {4}if:/.test(l) || /^\s*(- )?continue-on-error:/.test(l))) {
    problemes.push('condition qui permettrait de publier malgré un échec (if, continue-on-error)')
  }

  // Une base ou une interface distante n'est modifiée que par « deploiement ».
  const ecrit = (l: string) => /\bsupabase\s+(link|db\s+push)\b|\bwrangler\s+deploy\b/.test(l)
  if (lignes.filter(ecrit).length > sansCommentaires(deploiement).filter(ecrit).length) {
    problemes.push('écriture distante hors du job « deploiement »')
  }
  return problemes
}

// Problèmes du workflow de recette (liste vide s'il est conforme).
export function verifierWorkflow(workflow: string): string[] {
  const problemes = verifierPublication(workflow, RECETTE)
  // D-052 : le lancement manuel reste possible.
  if (!evenements(workflow).includes('workflow_dispatch')) {
    problemes.push('lancement manuel (workflow_dispatch) absent')
  }
  // D-065 : la recette ne se publie pas par étiquette.
  if (declencheEtiquette(workflow, 'v1.0.0')) {
    problemes.push('la recette ne doit pas se déclencher sur une étiquette')
  }
  return problemes
}

// Problèmes du workflow de production (liste vide s'il est conforme, D-065).
export function verifierProduction(workflow: string): string[] {
  const problemes = verifierPublication(workflow, PRODUCTION)
  const lignes = sansCommentaires(workflow)

  // Une étiquette « v* » poussée, et rien d'autre.
  const evts = evenements(workflow)
  if (evts.length !== 1 || evts[0] !== 'push') {
    problemes.push(`seul l'événement « push » est permis (trouvé : ${evts.join(', ') || 'aucun'})`)
  }
  const bloc = blocPush(workflow) ?? []
  const filtres = bloc.flatMap((l) => /^ {4}([a-z-]+):/.exec(l)?.[1] ?? [])
  const etiquettes = listePush(bloc, 'tags') ?? []
  if (filtres.join() !== 'tags' || etiquettes.join() !== 'v*') {
    problemes.push('le déclenchement doit être limité aux étiquettes « v* »')
  }

  // Une publication en cours n'est jamais annulée.
  if (!lignes.some((l) => /^ {2}cancel-in-progress:\s*false\s*$/.test(l))) {
    problemes.push('une publication en cours pourrait être annulée (cancel-in-progress: false attendu)')
  }

  // L'étiquette est vérifiée avant les contrôles, avec tout l'historique de main.
  const etiquette = job(workflow, 'etiquette')
  if (
    !/run: node scripts\/ci\/gardes-production\.ts etiquette$/m.test(etiquette) ||
    !/^ {10}fetch-depth: 0$/m.test(etiquette)
  ) {
    problemes.push("le job « etiquette » doit vérifier l'étiquette avec tout l'historique")
  }
  if (!/^ {4}needs:\s*etiquette\s*$/m.test(job(workflow, 'controles'))) {
    problemes.push('le job « controles » doit dépendre de « etiquette »')
  }

  // La cible est vérifiée avant toute écriture.
  const etapes = sansCommentaires(job(workflow, 'deploiement'))
  const garde = etapes.findIndex((l) => /run: node scripts\/ci\/gardes-production\.ts cible$/.test(l))
  const ecriture = etapes.findIndex((l) => /\bsupabase\s+(link|db)\b|\bwrangler\b/.test(l))
  if (garde < 0 || (ecriture >= 0 && ecriture < garde)) {
    problemes.push('la cible doit être vérifiée avant toute écriture')
  }

  // Configuration Cloudflare de la production, jamais celle de la recette.
  for (const ligne of lignes.filter((l) => /\bwrangler\s+deploy\b/.test(l))) {
    if (!/--config wrangler\.production\.jsonc\b/.test(ligne)) {
      problemes.push('« wrangler deploy » doit utiliser wrangler.production.jsonc')
    }
  }

  for (const nom of NOMS_RECETTE) {
    if (lignes.some((l) => new RegExp(`(?<![A-Z0-9_])${nom}\\b`).test(l))) {
      problemes.push(`nom propre à la recette : ${nom}`)
    }
  }
  return problemes
}

// Commandes de D-025, toutes exécutées par les contrôles communs.
const COMMANDES_CONTROLES = [
  'npm run lint',
  'npm run build',
  'npm run test',
  'npx supabase db reset',
  'npm run test:rls',
  'npm run test:e2e',
]

// Problèmes des contrôles communs (controles.yml).
export function verifierControles(workflow: string): string[] {
  const problemes: string[] = []
  const lignes = sansCommentaires(workflow)
  const evts = evenements(workflow)
  if (evts.join() !== 'workflow_call') {
    problemes.push('les contrôles ne se lancent que depuis un autre workflow (workflow_call)')
  }
  for (const ligne of lignes) {
    if (/\b(secrets|vars)\b/.test(ligne)) {
      problemes.push(`les contrôles reçoivent un secret ou une variable : « ${ligne.trim()} »`)
    }
    if (/--(remote|linked|db-url|project-ref)\b|\bsupabase\s+(link|db\s+push)\b|\bwrangler\b/.test(ligne)) {
      problemes.push(`les contrôles visent un service distant : « ${ligne.trim()} »`)
    }
    if (/^\s*(- )?continue-on-error:/.test(ligne)) {
      problemes.push('un échec serait ignoré (continue-on-error)')
    }
  }
  for (const commande of COMMANDES_CONTROLES) {
    if (!lignes.some((l) => l.trim() === `run: ${commande}`)) {
      problemes.push(`contrôle manquant : « ${commande} »`)
    }
  }
  problemes.push(...valeursEnClair(lignes))
  return problemes
}

// Fichiers de configuration (wrangler.jsonc, _headers) : aucune valeur en clair
// et pas d'identifiant de compte Cloudflare écrit dans le fichier.
export function verifierConfiguration(texte: string): string[] {
  const lignes = sansCommentaires(texte.replace(/^\s*\/\/.*$/gm, ''))
  const problemes = valeursEnClair(lignes)
  if (lignes.some((l) => /"account_id"\s*:/.test(l))) {
    problemes.push('account_id écrit dans la configuration (utiliser le secret CLOUDFLARE_ACCOUNT_ID)')
  }
  return problemes
}

/** Contenu d'un fichier JSONC dont les commentaires occupent des lignes entières. */
export function lireJsonc(texte: string): Record<string, unknown> {
  return JSON.parse(texte.replace(/^\s*\/\/.*$/gm, '')) as Record<string, unknown>
}
