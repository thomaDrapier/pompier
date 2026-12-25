import { CircleUserRound, Clock, Euro, House, List } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { cn } from '@/lib/utils'
import { ADRESSES } from '@/routes/adresses'

interface EntreeMenu {
  adresse: string
  libelle: string
  /** Nom complet, lu par les lecteurs d'écran, quand le libellé affiché est abrégé. */
  nomComplet?: string
  icone: LucideIcon
  /** Autres adresses pour lesquelles l'entrée reste active. */
  autresAdresses?: readonly string[]
  /** Couleurs de l'entrée active : pastille de l'icône et libellé. */
  pastille: string
  texte: string
}

const BRIQUE = { pastille: 'bg-peche text-peche-texte', texte: 'text-primary' }

const ENTREES: readonly EntreeMenu[] = [
  { adresse: ADRESSES.accueil, libelle: 'Accueil', icone: House, ...BRIQUE },
  { adresse: ADRESSES.activites, libelle: 'Activités', icone: List, ...BRIQUE },
  {
    adresse: ADRESSES.astreintes,
    libelle: 'Astreintes',
    icone: Clock,
    pastille: 'bg-lavande text-lavande-texte',
    texte: 'text-lavande-texte',
  },
  {
    adresse: ADRESSES.remuneration,
    libelle: 'Rémunér.',
    nomComplet: 'Rémunération',
    icone: Euro,
    pastille: 'bg-menthe text-menthe-texte',
    texte: 'text-menthe-texte',
  },
  {
    adresse: ADRESSES.profil,
    libelle: 'Profil',
    icone: CircleUserRound,
    // L'administration s'ouvre depuis le profil (D-067).
    autresAdresses: [ADRESSES.admin],
    ...BRIQUE,
  },
]

/** /activites est active pour /activites et /activites/…, jamais pour /activites-autre. */
function dansLaRubrique(pathname: string, adresse: string): boolean {
  return pathname === adresse || pathname.startsWith(`${adresse}/`)
}

// Menu des écrans connectés (spécifications des écrans, section 1 ; D-067) :
// cinq entrées fixées en bas de l'écran, à portée du pouce, sur téléphone
// comme sur ordinateur. La déconnexion et l'accès à l'administration sont
// dans le profil.
//
// La hauteur (--hauteur-menu, index.css) comprend la zone de sécurité du
// téléphone ; les écrans réservent la même hauteur en bas (Page). Quand le
// clavier s'ouvre, le menu reste derrière lui (« interactive-widget » dans
// index.html) : il ne recouvre jamais le champ en cours de saisie.
export function MenuPrincipal() {
  const { pathname } = useLocation()

  return (
    <nav
      aria-label="Menu principal"
      className="fixed inset-x-0 bottom-0 z-40 h-(--hauteur-menu) rounded-t-3xl bg-card pb-[env(safe-area-inset-bottom)] shadow-menu"
    >
      <ul className="mx-auto grid h-full max-w-[560px] grid-cols-5 px-1">
        {ENTREES.map((entree) => {
          const active = [entree.adresse, ...(entree.autresAdresses ?? [])].some((adresse) =>
            dansLaRubrique(pathname, adresse),
          )
          const Icone = entree.icone
          return (
            <li key={entree.adresse} className="min-w-0">
              <Link
                to={entree.adresse}
                aria-label={entree.nomComplet}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-full flex-col items-center justify-center gap-1 rounded-lg text-[11px] leading-tight text-muted-foreground',
                  active ? cn('font-extrabold', entree.texte) : 'font-medium',
                )}
              >
                <span
                  className={cn(
                    'flex h-8 w-13 items-center justify-center rounded-full',
                    active && entree.pastille,
                  )}
                >
                  <Icone aria-hidden="true" className="size-5.5" />
                </span>
                {entree.libelle}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
