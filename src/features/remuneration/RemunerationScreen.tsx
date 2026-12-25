import { useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Encadre, EtatLecture, EtatVide } from '@/components/communs'
import { NavigationPeriode, Selecteur } from '@/components/navigation'
import { Page } from '@/components/Page'
import {
  BandeauAnomalies,
  CarteActivite,
  DetailRemuneration,
  MentionIndicative,
} from '@/components/restitutions'
import { Card } from '@/components/ui/card'
import { versNature } from '@/data/conversions'
import type { LigneNature } from '@/data/conversions'
import { donneesGraphique } from '@/data/restitutions'
import type { RestitutionHistorique } from '@/data/restitutions'
import {
  CATEGORIES,
  categorieDe,
  cleMois,
  cleSemaine,
  decalerMois,
  decalerSemaine,
  estCleMois,
  estCleSemaine,
  periodeMois,
  periodeSemaine,
} from '@/engine'
import type { ActiviteDetaillee, TotauxPeriode } from '@/engine'
import { useReferentiel } from '@/hooks/useReferentiel'
import {
  useRestitutionHistorique,
  useRestitutionMois,
  useRestitutionSemaine,
} from '@/hooks/useRestitutions'
import type { ModeHistorique } from '@/hooks/useRestitutions'
import {
  formaterMois,
  formaterMoisCourt,
  formaterMontant,
  formaterPlageJours,
} from '@/lib/formats'
import {
  LIBELLES_CATEGORIES,
  texteAstreintesAChevalMontant,
  texteEcart,
  texteEcartCourt,
} from '@/lib/textes'
import { adresseRemuneration } from '@/routes/adresses'

type Vue = 'semaine' | 'mois' | 'historique'
type Mode = ModeHistorique['mode']

const VUES = [
  { valeur: 'semaine', libelle: 'Semaine' },
  { valeur: 'mois', libelle: 'Mois' },
  { valeur: 'historique', libelle: 'Historique' },
] as const

const MODES = [
  { valeur: 'glissant', libelle: '12 derniers mois' },
  { valeur: 'annee', libelle: 'Année civile' },
] as const

// Couleurs des catégories dans le graphique (thème, src/index.css). Les deux
// dernières ont moins de 3:1 de contraste avec le blanc, et se ressemblent pour
// certains daltoniens : la séparation blanche entre les segments, la légende et
// le tableau sous le graphique portent la même information.
const COULEURS = {
  astreinte: 'var(--graphique-astreinte)',
  intervention: 'var(--graphique-intervention)',
  autre: 'var(--graphique-autre)',
} as const

/** Période affichée, lue dans l'adresse ; une valeur invalide est remplacée par la période en cours. */
function lirePeriode(vue: Vue, mode: Mode, demandee: string | null, maintenant: Date): string {
  if (vue === 'semaine') return estCleSemaine(demandee) ? demandee : cleSemaine(maintenant)
  if (vue === 'historique' && mode === 'annee') {
    return demandee !== null && /^\d{4}$/.test(demandee) ? demandee : cleMois(maintenant).slice(0, 4)
  }
  return estCleMois(demandee) ? demandee : cleMois(maintenant)
}

// Rémunération — /remuneration (spécifications des écrans, section 9) :
// vues Semaine, Mois (par défaut) et Historique (12 derniers mois ou année
// civile). Vue, période et mode sont dans l'adresse
// (?vue=mois&periode=2026-11, ?vue=historique&mode=annee&periode=2026) : le
// bouton retour les conserve ; une valeur invalide est ignorée.
//
// Montants des activités « ok » uniquement (D-011), rattachés à la période
// de début (D-033). Tous les chiffres viennent du module de regroupement
// (src/hooks/useRestitutions.ts) : aucun calcul dans l'écran.
export function RemunerationScreen() {
  const [parametres, setParametres] = useSearchParams()
  // Période en cours à Paris, lue une seule fois à l'ouverture.
  const [maintenant] = useState(() => new Date())

  const vueDemandee = parametres.get('vue')
  const vue: Vue = vueDemandee === 'semaine' || vueDemandee === 'historique' ? vueDemandee : 'mois'
  const mode: Mode = parametres.get('mode') === 'annee' ? 'annee' : 'glissant'
  const periode = lirePeriode(vue, mode, parametres.get('periode'), maintenant)

  function aller(nouvelleVue: Vue, nouvellePeriode: string, nouveauMode: Mode = mode) {
    setParametres(
      nouvelleVue === 'historique'
        ? { vue: nouvelleVue, mode: nouveauMode, periode: nouvellePeriode }
        : { vue: nouvelleVue, periode: nouvellePeriode },
    )
  }

  // Changer de vue garde la période autant que possible.
  function changerVue(nouvelleVue: Vue) {
    if (nouvelleVue === vue) return
    const mois =
      vue === 'semaine'
        ? cleMois(periodeSemaine(periode).debut)
        : vue === 'mois'
          ? periode
          : cleMois(maintenant)
    if (nouvelleVue === 'semaine') aller('semaine', cleSemaine(periodeMois(mois).debut))
    else if (nouvelleVue === 'mois') aller('mois', mois)
    else aller('historique', mois, 'glissant')
  }

  function changerMode(nouveauMode: Mode) {
    if (nouveauMode === mode) return
    aller('historique', nouveauMode === 'annee' ? periode.slice(0, 4) : cleMois(maintenant), nouveauMode)
  }

  function decaler(ecart: number) {
    if (vue === 'semaine') aller(vue, decalerSemaine(periode, ecart))
    else if (vue === 'mois') aller(vue, decalerMois(periode, ecart))
    else if (mode === 'annee') aller(vue, String(Number(periode) + ecart))
    else aller(vue, decalerMois(periode, 12 * ecart))
  }

  const libelles = {
    semaine: ['Semaine précédente', 'Semaine suivante'],
    mois: ['Mois précédent', 'Mois suivant'],
    historique: mode === 'annee' ? ['Année précédente', 'Année suivante'] : ['Précédent', 'Suivant'],
  }[vue]

  return (
    <Page titre="Rémunération" fond="remuneration">
      <Selecteur libelle="Vue" options={VUES} valeur={vue} onChange={changerVue} />

      {vue === 'historique' && (
        <Selecteur libelle="Mode" options={MODES} valeur={mode} onChange={changerMode} />
      )}

      <NavigationPeriode
        libelle="Période"
        titre={titrePeriode(vue, mode, periode)}
        precedent={libelles[0]}
        suivant={libelles[1]}
        onPrecedent={() => decaler(-1)}
        onSuivant={() => decaler(1)}
      />

      {vue === 'semaine' && <VueSemaine cle={periode} />}
      {vue === 'mois' && <VueMois cle={periode} />}
      {vue === 'historique' && (
        <VueHistorique
          choix={mode === 'annee' ? { mode, annee: Number(periode) } : { mode, fin: periode }}
        />
      )}
    </Page>
  )
}

function titrePeriode(vue: Vue, mode: Mode, periode: string): string {
  if (vue === 'semaine') {
    const semaine = periodeSemaine(periode)
    return `Semaine ${Number(periode.slice(-2))}, ${formaterPlageJours(semaine.debut, semaine.fin)}`
  }
  if (vue === 'mois') return formaterMois(periode)
  if (mode === 'annee') return periode
  return `${formaterMois(decalerMois(periode, -11))} – ${formaterMois(periode)}`
}

function useNatures(): readonly LigneNature[] {
  return useReferentiel().data?.natures ?? []
}

/** Total d'une période : détail dépliable, astreintes à cheval, mention indicative. */
function TotalPeriode({ totaux, children }: { totaux: TotauxPeriode; children?: React.ReactNode }) {
  const natures = useNatures()
  const aCheval = texteAstreintesAChevalMontant(totaux.aCheval.length)
  return (
    <>
      <section aria-label="Total de la période">
        <DetailRemuneration totaux={totaux} natures={natures} ton="menthe" libelle="Total">
          {children}
          <MentionIndicative />
        </DetailRemuneration>
      </section>
      <BandeauAnomalies anomalies={totaux.anomalies} />
      {aCheval && <Encadre type="information">{aCheval}</Encadre>}
    </>
  )
}

/** Vue Semaine : total, détail, activités qui commencent dans la semaine. */
function VueSemaine({ cle }: { cle: string }) {
  const restitution = useRestitutionSemaine(cle)
  const natures = useNatures()
  const location = useLocation()
  const retour = `${location.pathname}${location.search}`

  if (!restitution.donnees) {
    return <EtatLecture enChargement={restitution.enChargement} erreur={restitution.erreur !== null} />
  }
  const { semaine, activites } = restitution.donnees
  const naturesParId = new Map(natures.map((nature) => [nature.id, nature]))
  const finSemaine = semaine.periode.fin

  return (
    <>
      <TotalPeriode totaux={semaine} />
      {activites.length === 0 ? (
        <EtatVide>Aucune activité cette semaine.</EtatVide>
      ) : (
        <ul aria-label="Activités de la semaine" className="flex flex-col gap-2.5">
          {activites.map((activite) => (
            <li key={activite.resultat.id}>
              <LigneActivite
                activite={activite}
                nature={naturesParId.get(activite.resultat.natureId)}
                aCheval={activite.resultat.estAstreinte && activite.plages.declaree.fin > finSemaine}
                retour={retour}
              />
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

function LigneActivite({
  activite,
  nature,
  aCheval,
  retour,
}: {
  activite: ActiviteDetaillee
  nature: LigneNature | undefined
  aCheval: boolean
  retour: string
}) {
  const { resultat, plages } = activite
  return (
    <CarteActivite
      id={resultat.id}
      retour={retour}
      categorie={nature ? categorieDe(versNature(nature)) : 'autre'}
      nature={nature?.libelle ?? ''}
      debut={new Date(plages.declaree.debut)}
      fin={new Date(plages.declaree.fin)}
      montantCentimes={resultat.montantCentimes}
      statut={resultat.statut}
      detail={aCheval ? 'à cheval : montant compté sur la période de début' : undefined}
    />
  )
}

/** Vue Mois : total, écart avec le mois précédent, détail, une ligne par semaine ISO. */
function VueMois({ cle }: { cle: string }) {
  const restitution = useRestitutionMois(cle)
  if (!restitution.donnees) {
    return <EtatLecture enChargement={restitution.enChargement} erreur={restitution.erreur !== null} />
  }
  const { mois, ecart, semaines } = restitution.donnees

  return (
    <>
      <TotalPeriode totaux={mois}>
        <p className="chiffres text-sm font-semibold">{texteEcart(ecart, decalerMois(cle, -1))}</p>
      </TotalPeriode>
      <ul aria-label="Semaines du mois" className="flex flex-col gap-2">
        {semaines.map((semaine) => (
          <Card
            key={semaine.periode.cle}
            asChild
            className="flex-row items-center justify-between gap-3 px-3.5 py-3"
          >
            <li>
              <span className="flex min-w-0 flex-col">
                <span className="font-bold">Semaine {Number(semaine.periode.cle.slice(-2))}</span>
                <span className="chiffres text-[13px] text-muted-foreground">
                  {formaterPlageJours(semaine.periode.debut, semaine.periode.fin)}
                </span>
              </span>
              <span className="chiffres font-bold whitespace-nowrap">
                {formaterMontant(semaine.montants.totalCentimes)}
              </span>
            </li>
          </Card>
        ))}
      </ul>
    </>
  )
}

/** Vue Historique : graphique en barres et tableau mois / total / écart. */
function VueHistorique({ choix }: { choix: ModeHistorique }) {
  const restitution = useRestitutionHistorique(choix)
  if (!restitution.donnees) {
    return <EtatLecture enChargement={restitution.enChargement} erreur={restitution.erreur !== null} />
  }
  const historique = restitution.donnees

  return (
    <>
      {choix.mode === 'annee' && (
        <Card asChild ton="menthe" taille="grande" className="gap-1">
          <section aria-label="Total de l’année">
            <span className="font-bold">Total de l’année</span>
            <span className="chiffres montant-principal text-foreground">
              {formaterMontant(historique.totalCentimes)}
            </span>
            <MentionIndicative />
          </section>
        </Card>
      )}
      <BandeauAnomalies anomalies={historique.anomalies} />
      <Graphique historique={historique} />
      <TableauHistorique historique={historique} />
    </>
  )
}

function Graphique({ historique }: { historique: RestitutionHistorique }) {
  const donnees = donneesGraphique(historique, formaterMoisCourt)
  const graduations = { fontSize: 12, fill: 'var(--muted-foreground)' }
  return (
    <Card className="px-2 pb-3">
      <figure aria-label="Rémunération par mois" className="chiffres h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={donnees} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} maxBarSize={24}>
            <CartesianGrid vertical={false} stroke="var(--separateur)" />
            <XAxis
              dataKey="libelle"
              tick={graduations}
              tickLine={false}
              axisLine={{ stroke: 'var(--input)' }}
              interval={0}
              angle={-45}
              textAnchor="end"
              height={52}
            />
            {/* Largeur selon les nombres affichés : un montant élevé n'est jamais coupé. */}
            <YAxis tick={graduations} tickLine={false} axisLine={false} width="auto" />
            <Tooltip
              formatter={(valeur) => formaterMontant(Math.round(Number(valeur) * 100))}
              cursor={{ fill: 'var(--separateur)' }}
              contentStyle={{
                borderRadius: 'var(--radius-lg)',
                borderColor: 'var(--input)',
                backgroundColor: 'var(--card)',
                fontSize: 14,
              }}
              // Le texte garde la couleur du texte : les teintes du graphique
              // seraient illisibles sur fond blanc.
              itemStyle={{ color: 'var(--foreground)' }}
              labelStyle={{ color: 'var(--muted-foreground)', fontWeight: 600 }}
            />
            <Legend
              // Même ordre que les segments et que le détail des montants.
              itemSorter={null}
              iconType="circle"
              iconSize={10}
              formatter={(libelle) => (
                <span className="text-[13px] font-medium text-secondary-foreground">{libelle}</span>
              )}
            />
            {CATEGORIES.map((categorie) => (
              <Bar
                key={categorie}
                dataKey={categorie}
                name={LIBELLES_CATEGORIES[categorie]}
                stackId="mois"
                fill={COULEURS[categorie]}
                // Coins arrondis et liseré blanc : sépare les segments empilés.
                radius={5}
                stroke="var(--card)"
                strokeWidth={2}
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </figure>
    </Card>
  )
}

function TableauHistorique({ historique }: { historique: RestitutionHistorique }) {
  return (
    <Card className="px-3.5 py-2">
      <table className="chiffres w-full text-sm">
        <caption className="sr-only">Rémunération par mois</caption>
        <thead>
          <tr className="border-b border-separateur text-xs text-muted-foreground">
            <th scope="col" className="py-2 text-left font-semibold">Mois</th>
            <th scope="col" className="py-2 text-right font-semibold">Total</th>
            <th scope="col" className="py-2 pl-3 text-right font-semibold">Écart</th>
          </tr>
        </thead>
        <tbody>
          {historique.mois.map(({ cle, totaux, ecart }) => (
            <tr key={cle} className="border-b border-separateur last:border-b-0">
              <th scope="row" className="text-left font-semibold">
                {/* Toucher un mois : vue Mois correspondante (spécifications 9.3). */}
                <Link
                  to={adresseRemuneration('mois', cle)}
                  className="flex min-h-11 items-center text-lien underline decoration-input underline-offset-4 hover:decoration-current"
                >
                  <span className="first-letter:uppercase">{formaterMois(cle)}</span>
                </Link>
              </th>
              <td className="text-right font-bold whitespace-nowrap">
                {totaux === null ? '' : formaterMontant(totaux.montants.totalCentimes)}
              </td>
              <td className="py-1 pl-3 text-right text-secondary-foreground">
                {ecart === null ? '' : <Ecart texte={texteEcartCourt(ecart)} />}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  )
}

/** « +42,50 € (+8 %) » : sur un écran étroit, le pourcentage passe à la ligne entier. */
function Ecart({ texte }: { texte: string }) {
  const [montant, pourcentage] = texte.split(' (')
  return (
    <>
      <span className="inline-block whitespace-nowrap">{montant}</span>{' '}
      <span className="inline-block whitespace-nowrap">({pourcentage}</span>
    </>
  )
}
