// Garde-fous du déploiement continu (D-048), vérifiés par tests/ci/workflow.test.ts.
//
// Le workflow de recette ne doit jamais :
//   - appliquer le seed (comptes et données fictifs) à une base distante ;
//   - remettre à zéro une base distante (« db reset » vers le projet lié) ;
//   - donner un secret ou une variable du dépôt au job « controles » ;
//   - contenir une valeur de clé, de jeton ou d'identifiant en clair : seuls les
//     NOMS des secrets et variables y figurent (${{ secrets.X }}, ${{ vars.X }}).
//
// Déclenchement (D-052) : declenchePush() simule le filtre de chemins de GitHub
// pour vérifier que la documentation seule ne déclenche pas la chaîne, et que
// le code, les migrations et le workflow la déclenchent.

// Secrets et variables du dépôt GitHub utilisés par la recette.
export const SECRETS = [
  'SUPABASE_ACCESS_TOKEN',
  'SUPABASE_DB_PASSWORD',
  'SUPABASE_PROJECT_REF',
  'CLOUDFLARE_API_TOKEN',
  'CLOUDFLARE_ACCOUNT_ID',
] as const
export const VARIABLES = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY'] as const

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

// Contenu du job « controles » : du début de « controles: » au job suivant.
function jobControles(workflow: string): string {
  const debut = workflow.search(/^ {2}controles:/m)
  if (debut < 0) return ''
  const suite = workflow.slice(debut + 1).search(/^ {2}[a-z0-9_-]+:/m)
  return suite < 0 ? workflow.slice(debut) : workflow.slice(debut, debut + 1 + suite)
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
  if (branches !== null && !branches.some((m) => motifVersRegExp(m).test(branche))) return false
  const ignores = (listePush(bloc, 'paths-ignore') ?? []).map(motifVersRegExp)
  const chemins = listePush(bloc, 'paths')?.map(motifVersRegExp) ?? null
  return fichiers.some(
    (f) => !ignores.some((m) => m.test(f)) && (chemins === null || chemins.some((m) => m.test(f))),
  )
}

// Renvoie la liste des problèmes trouvés (vide si le workflow est conforme).
export function verifierWorkflow(workflow: string): string[] {
  const problemes: string[] = []
  const lignes = sansCommentaires(workflow)

  for (const ligne of lignes) {
    if (ligne.includes('--include-seed')) {
      problemes.push(`seed appliqué à une base distante : « ${ligne.trim()} »`)
    }
    if (/\bdb\s+reset\b/.test(ligne) && /--(remote|linked|db-url|project-ref)\b/.test(ligne)) {
      problemes.push(`remise à zéro d'une base distante : « ${ligne.trim()} »`)
    }
    // Clé « NOM: valeur » d'un secret ou d'une variable : la valeur doit être une
    // référence à ce même nom dans les secrets ou les variables du dépôt.
    const affectation = /^\s*([A-Z][A-Z0-9_]*)\s*:\s*(.+?)\s*$/.exec(ligne)
    if (affectation) {
      const [, nom, valeur] = affectation
      if ((SECRETS as readonly string[]).includes(nom)) {
        if (!new RegExp(`^\\$\\{\\{\\s*secrets\\.${nom}\\s*\\}\\}$`).test(valeur)) {
          problemes.push(`${nom} doit valoir \${{ secrets.${nom} }}`)
        }
      }
      if ((VARIABLES as readonly string[]).includes(nom)) {
        if (!new RegExp(`^\\$\\{\\{\\s*vars\\.${nom}\\s*\\}\\}$`).test(valeur)) {
          problemes.push(`${nom} doit valoir \${{ vars.${nom} }}`)
        }
      }
    }
    for (const { motif, libelle } of VALEURS_INTERDITES) {
      if (motif.test(ligne)) problemes.push(`valeur en clair (${libelle}) : « ${ligne.trim()} »`)
    }
  }

  // « db reset » n'est permis que dans le job « controles » (Supabase local).
  const controles = jobControles(workflow)
  const resetsTotal = lignes.filter((l) => /\bdb\s+reset\b/.test(l)).length
  const resetsControles = sansCommentaires(controles).filter((l) => /\bdb\s+reset\b/.test(l)).length
  if (resetsTotal > resetsControles) {
    problemes.push('« db reset » hors du job « controles » (base distante)')
  }

  if (!controles) {
    problemes.push('job « controles » introuvable')
  } else {
    for (const ligne of sansCommentaires(controles)) {
      if (/\$\{\{\s*(secrets|vars)\./.test(ligne)) {
        problemes.push(`le job « controles » reçoit un secret ou une variable : « ${ligne.trim()} »`)
      }
    }
  }

  // D-052 : le lancement manuel reste possible.
  if (!/^ {2}workflow_dispatch:/m.test(workflow)) {
    problemes.push('lancement manuel (workflow_dispatch) absent')
  }

  // Le déploiement doit attendre la réussite des contrôles.
  if (!/^ {2}deploiement:[\s\S]*^ {4}needs:\s*\[?\s*controles\s*\]?\s*$/m.test(workflow)) {
    problemes.push('le job « deploiement » doit dépendre de « controles » (needs: controles)')
  }

  return problemes
}

// Fichiers de configuration (wrangler.jsonc, _headers) : aucune valeur en clair
// et pas d'identifiant de compte Cloudflare écrit dans le fichier.
export function verifierConfiguration(texte: string): string[] {
  const problemes: string[] = []
  for (const ligne of sansCommentaires(texte.replace(/^\s*\/\/.*$/gm, ''))) {
    if (/"account_id"\s*:/.test(ligne)) {
      problemes.push('account_id écrit dans la configuration (utiliser le secret CLOUDFLARE_ACCOUNT_ID)')
    }
    for (const { motif, libelle } of VALEURS_INTERDITES) {
      if (motif.test(ligne)) problemes.push(`valeur en clair (${libelle}) : « ${ligne.trim()} »`)
    }
  }
  return problemes
}
