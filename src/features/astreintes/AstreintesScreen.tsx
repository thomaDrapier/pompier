import { useState } from 'react'
import { Pencil } from 'lucide-react'
import { Link, useLocation, useSearchParams } from 'react-router'
import { EtatLecture, EtatVide } from '@/components/communs'
import { NavigationPeriode, Selecteur } from '@/components/navigation'
import { Page } from '@/components/Page'
import { BandeauAnomalies, Depliable, Horaires } from '@/components/restitutions'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import type { LigneNature } from '@/data/conversions'
import {
  cleMois,
  cleSemaine,
  decalerMois,
  decalerSemaine,
  estCleMois,
  estCleSemaine,
  periodeMois,
  periodeSemaine,
} from '@/engine'
import type { PartAstreinte, TotauxPeriode } from '@/engine'
import { useReferentiel } from '@/hooks/useReferentiel'
import { useRestitutionMois, useRestitutionSemaine } from '@/hooks/useRestitutions'
import { formaterDate, formaterDuree, formaterMois, formaterPlageJours } from '@/lib/formats'
import { texteDureesAstreinte } from '@/lib/textes'
import { cn } from '@/lib/utils'
import { ADRESSES } from '@/routes/adresses'
import type { EtatNavigation } from '@/routes/adresses'

type Vue = 'semaine' | 'mois'

const VUES = [
  { valeur: 'semaine', libelle: 'Semaine' },
  { valeur: 'mois', libelle: 'Mois' },
] as const

/** Ordre des trois durées, rappelé au-dessus des listes. */
const LEGENDE_DUREES = 'Déclarée · déduite · nette'

// Astreintes — /astreintes (spécifications des écrans, section 8) :
// durées déclarée, déduite et nette, vue Semaine (par défaut) ou Mois.
//
// La vue et la période sont dans l'adresse (?vue=semaine&periode=2026-W47,
// ?vue=mois&periode=2026-11) : elles sont conservées par le bouton retour ;
// une valeur invalide est ignorée (période en cours). Les durées viennent
// du module de regroupement (useRestitutionSemaine, useRestitutionMois) :
// part des heures dans chaque période (D-033), astreintes « ok » et « taux
// manquant » (D-035) ; celles en chevauchement sont exclues, avec le bandeau.
export function AstreintesScreen() {
  const [parametres, setParametres] = useSearchParams()
  // Semaine et mois en cours à Paris, lus une seule fois à l'ouverture.
  const [maintenant] = useState(() => new Date())

  const vue: Vue = parametres.get('vue') === 'mois' ? 'mois' : 'semaine'
  const demandee = parametres.get('periode')
  const cle =
    vue === 'mois'
      ? estCleMois(demandee)
        ? demandee
        : cleMois(maintenant)
      : estCleSemaine(demandee)
        ? demandee
        : cleSemaine(maintenant)

  function aller(nouvelleVue: Vue, periode: string) {
    setParametres({ vue: nouvelleVue, periode })
  }

  // Changer de vue garde la période : le mois qui contient le lundi de la
  // semaine, ou la semaine qui contient le 1er du mois.
  function changerVue(nouvelleVue: Vue) {
    if (nouvelleVue === vue) return
    aller(
      nouvelleVue,
      nouvelleVue === 'mois' ? cleMois(periodeSemaine(cle).debut) : cleSemaine(periodeMois(cle).debut),
    )
  }

  const decaler = vue === 'mois' ? decalerMois : decalerSemaine
  const titre =
    vue === 'mois'
      ? formaterMois(cle)
      : `Semaine ${Number(cle.slice(-2))}, ${formaterPlageJours(
          periodeSemaine(cle).debut,
          periodeSemaine(cle).fin,
        )}`

  return (
    <Page titre="Astreintes" fond="astreintes">
      <Selecteur libelle="Vue" options={VUES} valeur={vue} onChange={changerVue} />

      <NavigationPeriode
        libelle="Période"
        titre={titre}
        precedent={vue === 'mois' ? 'Mois précédent' : 'Semaine précédente'}
        suivant={vue === 'mois' ? 'Mois suivant' : 'Semaine suivante'}
        onPrecedent={() => aller(vue, decaler(cle, -1))}
        onSuivant={() => aller(vue, decaler(cle, 1))}
      />

      {vue === 'semaine' ? <VueSemaine cle={cle} /> : <VueMois cle={cle} />}
    </Page>
  )
}

function libelleNature(natures: readonly LigneNature[], natureId: string): string {
  return natures.find((nature) => nature.id === natureId)?.libelle ?? 'Nature inconnue'
}

/**
 * Totaux de la période : trois cartes Déclarée, Déduite et Nette (D-067), détail
 * par nature d'astreinte s'il y en a plusieurs, bandeau, période vide.
 *
 * Les lecteurs d'écran reçoivent les trois durées en une seule phrase
 * (« 14 h 00 · 1 h 30 · 12 h 30 »), plus rapide à écouter que trois cartes ; les
 * cartes, qui répètent ces chiffres, leur sont masquées.
 */
function TotauxAstreintes({ totaux }: { totaux: TotauxPeriode }) {
  const natures = useReferentiel().data?.natures ?? []
  const { dureeDeclareeMin, dureeDeduiteMin, dureeNetteMin, parNature } = totaux.astreintes
  return (
    <>
      <section aria-label="Totaux de la période" className="flex flex-col gap-3">
        <p className="sr-only">
          {LEGENDE_DUREES} : {texteDureesAstreinte(totaux.astreintes)}
        </p>
        <div aria-hidden="true" data-slot="cartes-durees" className="grid grid-cols-3 gap-2">
          <CarteDuree ton="blanc" libelle="Déclarée" minutes={dureeDeclareeMin} />
          <CarteDuree ton="peche" libelle="Déduite" minutes={dureeDeduiteMin} />
          <CarteDuree ton="violet" libelle="Nette" minutes={dureeNetteMin} />
        </div>
        {parNature.length > 1 && (
          <Card className="gap-2 text-sm">
            {parNature.map((detail) => (
              <div key={detail.natureId} className="flex flex-wrap justify-between gap-x-3">
                <span className="font-semibold">{libelleNature(natures, detail.natureId)}</span>
                <span className="chiffres ml-auto text-secondary-foreground">
                  {texteDureesAstreinte(detail)}
                </span>
              </div>
            ))}
          </Card>
        )}
      </section>
      {/* Seules les astreintes en chevauchement sont exclues des durées (D-035). */}
      <BandeauAnomalies
        anomalies={{ taux_manquant: 0, chevauchement_astreintes: totaux.anomalies.chevauchement_astreintes }}
      />
      {dureeDeclareeMin === 0 && <EtatVide>Aucune astreinte sur cette période.</EtatVide>}
    </>
  )
}

function CarteDuree({
  ton,
  libelle,
  minutes,
}: {
  ton: 'blanc' | 'peche' | 'violet'
  libelle: string
  minutes: number
}) {
  return (
    <Card ton={ton} taille="compacte">
      <span className="text-xs font-semibold">{libelle}</span>
      <span className="chiffres text-lg leading-tight font-extrabold">{formaterDuree(minutes)}</span>
    </Card>
  )
}

/** Rappel de l'ordre des durées, au-dessus de la liste. */
function LegendeDurees() {
  return (
    <p className="-mb-2 pr-1 text-right text-xs font-medium text-muted-foreground">{LEGENDE_DUREES}</p>
  )
}

/** Vue Semaine : une ligne par jour, du lundi au dimanche, dépliable en astreintes. */
function VueSemaine({ cle }: { cle: string }) {
  const restitution = useRestitutionSemaine(cle)
  const location = useLocation()
  const natures = useReferentiel().data?.natures ?? []
  const retour = `${location.pathname}${location.search}`

  if (!restitution.donnees) {
    return <EtatLecture enChargement={restitution.enChargement} erreur={restitution.erreur !== null} />
  }
  const { semaine, jours, astreintesParJour } = restitution.donnees

  return (
    <>
      <TotauxAstreintes totaux={semaine} />
      <LegendeDurees />
      <ul aria-label="Jours de la semaine" className="flex flex-col gap-2">
        {jours.map((jour, index) => (
          <Card key={jour.periode.cle} asChild className="px-3.5 py-1.5">
            <li>
              <Depliable
                libelle={
                  <span className="font-bold first-letter:uppercase">
                    {formaterDate(new Date(jour.periode.debut))}
                  </span>
                }
                valeur={<Durees astreintes={jour.astreintes} />}
              >
                {astreintesParJour[index].length === 0 && (
                  <p className="text-sm text-muted-foreground">Aucune astreinte ce jour.</p>
                )}
                {astreintesParJour[index].map((part) => (
                  <AstreinteDuJour
                    key={part.id}
                    part={part}
                    nature={libelleNature(natures, part.natureId)}
                    retour={retour}
                  />
                ))}
              </Depliable>
            </li>
          </Card>
        ))}
      </ul>
    </>
  )
}

/** Les trois durées d'une ligne, plus discrètes quand il n'y a pas d'astreinte. */
function Durees({ astreintes }: { astreintes: TotauxPeriode['astreintes'] }) {
  return (
    <span
      className={cn(
        'chiffres text-sm whitespace-nowrap',
        astreintes.dureeDeclareeMin > 0 ? 'font-semibold' : 'text-muted-foreground',
      )}
    >
      {texteDureesAstreinte(astreintes)}
    </span>
  )
}

/** Une astreinte dans le détail d'un jour : horaires, durées de la part du jour, « à cheval ». */
function AstreinteDuJour({
  part,
  nature,
  retour,
}: {
  part: PartAstreinte
  nature: string
  retour: string
}) {
  return (
    <div className="flex flex-col gap-1 border-t border-separateur pt-2.5 text-sm">
      <span className="flex flex-wrap items-center gap-2">
        <span className="font-semibold">{nature}</span>
        {part.aCheval && <Badge variant="lavande">à cheval</Badge>}
      </span>
      <Horaires debut={new Date(part.debut)} fin={new Date(part.fin)} />
      <span className="chiffres text-secondary-foreground">
        Part du jour : {texteDureesAstreinte(part)}
      </span>
      <Button asChild variant="link" size="sm" className="self-start px-0">
        <Link to={ADRESSES.activite(part.id)} state={{ retour } satisfies EtatNavigation}>
          <Pencil aria-hidden="true" className="size-4" />
          Modifier l’astreinte
        </Link>
      </Button>
    </div>
  )
}

/** Vue Mois : une ligne par semaine ISO, limitée au mois. */
function VueMois({ cle }: { cle: string }) {
  const restitution = useRestitutionMois(cle)

  if (!restitution.donnees) {
    return <EtatLecture enChargement={restitution.enChargement} erreur={restitution.erreur !== null} />
  }
  const { mois, semaines } = restitution.donnees

  return (
    <>
      <TotauxAstreintes totaux={mois} />
      <LegendeDurees />
      <ul aria-label="Semaines du mois" className="flex flex-col gap-2">
        {semaines.map((semaine) => (
          <Card key={semaine.periode.cle} asChild className="gap-0.5 px-3.5 py-3">
            <li>
              <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="font-bold">Semaine {Number(semaine.periode.cle.slice(-2))}</span>
                <span className="ml-auto">
                  <Durees astreintes={semaine.astreintes} />
                </span>
              </span>
              <span className="chiffres text-[13px] text-muted-foreground">
                {formaterPlageJours(semaine.periode.debut, semaine.periode.fin)}
              </span>
            </li>
          </Card>
        ))}
      </ul>
    </>
  )
}
