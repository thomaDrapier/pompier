// Éléments communs aux écrans de restitution (Accueil, Activités, Astreintes,
// Rémunération) : détail dépliable, chiffre d'interventions avec anomalies,
// nombre et durée des interventions, bandeau et étiquette d'anomalie, carte
// d'une activité. Présentation : thème provisoire (D-067).

import { useId, useState, type ReactNode } from 'react'
import { ChevronDown, TriangleAlert } from 'lucide-react'
import { Link } from 'react-router'
import { Encadre } from '@/components/communs'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { CATEGORIES } from '@/engine'
import type { Categorie, InterventionsPeriode, StatutActivite, TotauxPeriode } from '@/engine'
import { formaterDuree, formaterMontant, formaterPlage } from '@/lib/formats'
import {
  LIBELLES_CATEGORIES,
  compter,
  texteActivitesNonComptees,
  texteDontAnomalies,
} from '@/lib/textes'
import { cn } from '@/lib/utils'
import { ADRESSES } from '@/routes/adresses'
import type { EtatNavigation } from '@/routes/adresses'

/**
 * Ligne dépliable (spécifications, règles communes) : un toucher affiche le
 * détail sous la ligne, un second le replie. Le bouton porte aria-expanded.
 * `principal` : libellé au-dessus d'un montant en grand (carte de rémunération).
 */
export function Depliable({
  libelle,
  valeur,
  children,
  principal = false,
  className,
}: {
  libelle: ReactNode
  valeur: ReactNode
  children: ReactNode
  principal?: boolean
  className?: string
}) {
  const [ouvert, setOuvert] = useState(false)
  const id = useId()
  return (
    <div className={cn('flex min-w-0 flex-col', className)}>
      <button
        type="button"
        aria-expanded={ouvert}
        aria-controls={id}
        className="relative flex min-h-11 w-full items-center gap-3 rounded-md pr-8 text-left"
        onClick={() => setOuvert((o) => !o)}
      >
        <span
          className={cn(
            'flex min-w-0 flex-1',
            principal
              ? 'flex-col gap-1'
              : 'flex-wrap items-center justify-between gap-x-3 gap-y-0.5 py-1',
          )}
        >
          <span className={cn('flex min-w-0 items-center gap-2', principal && 'font-bold')}>
            {libelle}
          </span>
          <span
            className={cn(
              'chiffres',
              principal ? 'montant-principal text-foreground' : 'ml-auto text-right',
            )}
          >
            {valeur}
          </span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            'absolute right-0 size-5 transition-transform',
            principal ? 'bottom-2 size-6' : 'top-1/2 -mt-2.5',
            ouvert && 'rotate-180',
          )}
        />
      </button>
      {ouvert && (
        <div id={id} className={cn('flex flex-col gap-2', principal ? 'pt-3' : 'pt-1 pb-2')}>
          {children}
        </div>
      )}
    </div>
  )
}

const PASTILLES: Record<Categorie, { fond: string; point: string; repere: string }> = {
  astreinte: {
    fond: 'bg-lavande',
    point: 'bg-violet-plein',
    repere: 'bg-graphique-astreinte',
  },
  intervention: {
    fond: 'bg-peche',
    point: 'bg-primary',
    repere: 'bg-graphique-intervention',
  },
  autre: { fond: 'bg-menthe', point: 'bg-menthe-texte', repere: 'bg-graphique-autre' },
}

/** Pastille de couleur d'une catégorie, devant une activité. Décorative : la nature est écrite à côté. */
export function PastilleCategorie({ categorie }: { categorie: Categorie }) {
  const { fond, point } = PASTILLES[categorie]
  return (
    <span
      aria-hidden="true"
      className={cn('flex size-10 shrink-0 items-center justify-center rounded-md', fond)}
    >
      <span className={cn('size-3 rounded-full', point)} />
    </span>
  )
}

/** Petit repère rond d'une catégorie, aux couleurs du graphique. */
function RepereCategorie({ categorie }: { categorie: Categorie }) {
  return (
    <span
      aria-hidden="true"
      className={cn('size-3 shrink-0 rounded-full', PASTILLES[categorie].repere)}
    />
  )
}

/** Mise en évidence d'une anomalie : ambre, avec une icône (D-067, point 3). */
const CLASSES_ANOMALIE = 'rounded-md bg-anomalie-fond px-2 py-0.5 text-anomalie'

function IconeAnomalie() {
  return (
    <TriangleAlert aria-hidden="true" className="mr-1 inline-block size-4 shrink-0 align-[-0.15em]" />
  )
}

/**
 * Nombre d'interventions selon la règle « Anomalies » (D-034) : s'il inclut
 * des anomalies, il est mis en évidence (ambre et icône, D-067) et précisé
 * par « dont N en anomalie ».
 */
export function NombreAvecAnomalies({ nombre, enAnomalie }: { nombre: number; enAnomalie: number }) {
  if (enAnomalie === 0) return <span className="font-bold">{nombre}</span>
  return (
    <span className={cn('inline-block font-bold', CLASSES_ANOMALIE)}>
      <IconeAnomalie />
      {nombre} <span className="text-sm font-medium">({texteDontAnomalies(enAnomalie)})</span>
    </span>
  )
}

/**
 * Interventions d'une période sur une ligne : « 5 · 4 h 30 » (nombre, puis
 * durée réelle totale, D-059). Les deux chiffres comptent les interventions
 * en « taux manquant » : s'il y en a, l'ensemble est mis en évidence (ambre
 * et icône, D-067) et le nombre est précisé par « dont N en anomalie » (règle
 * « Anomalies », D-034) : « 3 (dont 1 en anomalie) · 2 h 50 ».
 */
export function NombreEtDureeInterventions({
  interventions,
}: {
  interventions: InterventionsPeriode
}) {
  const { nombre, enAnomalie, dureeMin } = interventions
  const duree = <span className="whitespace-nowrap">{formaterDuree(dureeMin)}</span>
  if (enAnomalie === 0) {
    return (
      <span className="text-xl leading-tight font-extrabold">
        {nombre} · {duree}
      </span>
    )
  }
  return (
    <span className={cn('text-lg leading-snug font-extrabold', CLASSES_ANOMALIE)}>
      <IconeAnomalie />
      {nombre} <span className="text-sm font-medium">({texteDontAnomalies(enAnomalie)})</span> ·{' '}
      {duree}
    </span>
  )
}

/** Bandeau « N activité(s) non comptée(s) : … », s'il y a au moins une anomalie. */
export function BandeauAnomalies({
  anomalies,
}: {
  anomalies: { taux_manquant: number; chevauchement_astreintes: number }
}) {
  const texte = texteActivitesNonComptees(anomalies)
  if (texte === null) return null
  return (
    <Encadre type="anomalie" role="alert">
      {texte}
    </Encadre>
  )
}

const LIBELLES_ANOMALIE = {
  taux_manquant: 'Taux manquant',
  chevauchement_astreintes: 'Chevauchement d’astreintes',
} as const

/** Étiquette d'une anomalie : ambre, avec une icône. */
export function EtiquetteAnomalie({ children }: { children: ReactNode }) {
  return (
    <Badge variant="anomalie">
      <TriangleAlert aria-hidden="true" />
      {children}
    </Badge>
  )
}

/**
 * Rémunération d'une période (activités « ok », D-011) sur une grande carte de
 * couleur, dépliable en catégories (Astreintes / Interventions / Autres
 * activités), puis chaque catégorie en natures, avec montant et nombre
 * d'activités. `children` : compléments sous le montant (écart, mention).
 */
export function DetailRemuneration({
  totaux,
  natures,
  ton,
  libelle = 'Rémunération',
  children,
}: {
  totaux: TotauxPeriode
  natures: readonly { id: string; libelle: string }[]
  /** Pêche sur l'Accueil, menthe sur l'écran Rémunération. */
  ton: 'peche' | 'menthe'
  libelle?: string
  children?: ReactNode
}) {
  const libelleNature = (id: string) =>
    natures.find((nature) => nature.id === id)?.libelle ?? 'Nature inconnue'
  return (
    <Card ton={ton} taille="grande">
      <Depliable
        principal
        libelle={libelle}
        valeur={formaterMontant(totaux.montants.totalCentimes)}
      >
        {CATEGORIES.map((categorie) => {
          const detail = totaux.montants.parCategorie[categorie]
          return (
            <Card key={categorie} taille="compacte" className="border-transparent px-3 py-1">
              <Depliable
                className="text-sm"
                libelle={
                  <>
                    <RepereCategorie categorie={categorie} />
                    <span className="font-semibold">{LIBELLES_CATEGORIES[categorie]}</span>
                  </>
                }
                valeur={<span className="font-bold">{formaterMontant(detail.montantCentimes)}</span>}
              >
                {detail.parNature.length === 0 && (
                  <p className="text-muted-foreground">Aucune activité.</p>
                )}
                {detail.parNature.map((nature) => (
                  <div
                    key={nature.natureId}
                    className="flex justify-between gap-3 border-t border-separateur pt-2 text-secondary-foreground"
                  >
                    <span className="min-w-0">
                      {libelleNature(nature.natureId)} · {compter(nature.nombre, 'activité')}
                    </span>
                    <span className="chiffres whitespace-nowrap">
                      {formaterMontant(nature.montantCentimes)}
                    </span>
                  </div>
                ))}
              </Depliable>
            </Card>
          )
        })}
      </Depliable>
      {children}
    </Card>
  )
}

/** Mention commune sous chaque total de rémunération (spécifications 9). */
export function MentionIndicative() {
  return <p className="text-xs">Montants indicatifs, calculés à partir du référentiel.</p>
}

/**
 * Date et horaires d'une activité (formaterPlage), coupés au bon endroit sur
 * un écran étroit : après la date si l'activité tient sur un jour, sinon entre
 * le début et la fin. Le texte est inchangé.
 */
export function Horaires({ debut, fin }: { debut: Date; fin: Date }) {
  const texte = formaterPlage(debut, fin)
  const [avant, apres] = texte.split(' – ')
  // « 08:00 – 12:00 » (même jour) ou « … 20:00 – dim. 25/10/2026 08:00 ».
  const memeJour = /^\d{2}:\d{2}$/.test(apres)
  const parties = memeJour
    ? [avant.slice(0, -6), `${avant.slice(-5)} – ${apres}`]
    : [`${avant} –`, apres]
  return (
    <span className="chiffres">
      <span className="inline-block">{parties[0]}</span>{' '}
      <span className="inline-block">{parties[1]}</span>
    </span>
  )
}

/**
 * Carte d'une activité (listes des écrans Activités et Rémunération) : pastille
 * de la catégorie, nature et horaires à gauche, durée et montant à droite,
 * puis les précisions. Toucher : ouvre la modification (/activites/:id).
 */
export function CarteActivite({
  id,
  retour,
  categorie,
  nature,
  debut,
  fin,
  duree,
  montantCentimes,
  statut,
  detail,
  estIntervention = false,
}: {
  id: string
  /** Adresse où revenir après la modification. */
  retour: string
  categorie: Categorie
  nature: string
  debut: Date
  fin: Date
  /** Durée retenue, si l'écran l'affiche. */
  duree?: string
  /** Null : activité en anomalie, « — ». */
  montantCentimes: number | null
  statut: StatutActivite
  /** Ligne de précision (« déclarée · déduite · nette », « à cheval »). */
  detail?: string
  /** Affiche l'étiquette « Intervention ». */
  estIntervention?: boolean
}) {
  return (
    <Card asChild className="gap-2 p-3.5 transition-colors hover:border-input hover:bg-champ">
      <Link to={ADRESSES.activite(id)} state={{ retour } satisfies EtatNavigation}>
        <span className="flex items-center gap-3">
          <PastilleCategorie categorie={categorie} />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="font-bold">{nature}</span>
            <span className="text-[13px] leading-snug text-muted-foreground">
              <Horaires debut={debut} fin={fin} />
            </span>
          </span>
          <span className="chiffres flex shrink-0 flex-col items-end">
            {duree !== undefined && <span className="font-bold">{duree}</span>}
            <span
              className={
                duree === undefined ? 'font-bold' : 'text-sm font-medium text-secondary-foreground'
              }
            >
              {montantCentimes === null ? '—' : formaterMontant(montantCentimes)}
            </span>
          </span>
        </span>
        {detail && (
          <span className="chiffres text-[13px] leading-snug text-secondary-foreground">{detail}</span>
        )}
        {(estIntervention || statut !== 'ok') && (
          <span className="flex flex-wrap gap-1.5">
            {estIntervention && <Badge variant="peche">Intervention</Badge>}
            {statut !== 'ok' && <EtiquetteAnomalie>{LIBELLES_ANOMALIE[statut]}</EtiquetteAnomalie>}
          </span>
        )}
      </Link>
    </Card>
  )
}
