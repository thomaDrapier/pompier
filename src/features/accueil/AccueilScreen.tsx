import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { Encadre, EtatLecture, EtatVide } from '@/components/communs'
import { Page } from '@/components/Page'
import {
  BandeauAnomalies,
  DetailRemuneration,
  NombreEtDureeInterventions,
} from '@/components/restitutions'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { dateParis, gradeALaDate } from '@/data/affichage-referentiel'
import type { LigneNature } from '@/data/conversions'
import { cleMois } from '@/engine'
import type { TotauxPeriode } from '@/engine'
import { useHistoriqueGrades } from '@/hooks/useHistoriqueGrades'
import { useReferentiel } from '@/hooks/useReferentiel'
import { useRestitutionMois } from '@/hooks/useRestitutions'
import { formaterDuree, formaterMois } from '@/lib/formats'
import { texteAstreintesAChevalMois } from '@/lib/textes'
import { ADRESSES, adresseAstreintes } from '@/routes/adresses'

// Accueil — /accueil (spécifications des écrans v1.6, section 7) : l'essentiel
// du mois en cours (heure de Paris), sans navigation entre les mois.
//
// Tous les chiffres viennent du module de regroupement (useRestitutionMois) :
// aucun calcul dans l'écran. Astreinte nette : part des heures du mois
// (D-033), astreintes « ok » et « taux manquant » (D-035). Interventions :
// toutes, anomalies signalées (D-034), avec leur durée réelle totale (D-059),
// sur une seule ligne (D-060). Rémunération : activités « ok » (D-011).
export function AccueilScreen() {
  // Mois et jour en cours à Paris, lus une seule fois à l'ouverture.
  const [maintenant] = useState(() => new Date())
  const mois = cleMois(maintenant)
  const restitution = useRestitutionMois(mois)
  const referentiel = useReferentiel()
  const historique = useHistoriqueGrades()

  const natures = referentiel.data?.natures ?? []
  const totaux = restitution.donnees?.mois ?? null
  const sansGrade =
    historique.data !== undefined && gradeALaDate(historique.data, dateParis(maintenant)) === null

  return (
    <Page titre="Accueil" surtitre={formaterMois(mois)} retourSaisie={ADRESSES.accueil}>
      <EtatLecture enChargement={restitution.enChargement} erreur={restitution.erreur !== null} />

      {totaux && <SyntheseMois totaux={totaux} natures={natures} />}

      {sansGrade && (
        <Encadre type="anomalie">
          Renseignez votre grade dans{' '}
          {/* Marge verticale : zone tactile de 44 px, sans écarter les lignes du texte. */}
          <Link to={ADRESSES.profil} className="py-3.5 font-bold underline underline-offset-2">
            votre profil
          </Link>{' '}
          pour calculer vos montants.
        </Encadre>
      )}

      {totaux && <PrecisionsMois totaux={totaux} />}

      <Button asChild variant="link" className="self-start px-1">
        <Link to={ADRESSES.activites}>
          Voir les activités du mois
          <ArrowRight aria-hidden="true" />
        </Link>
      </Button>
    </Page>
  )
}

/** Rémunération en grand, puis astreinte nette et interventions côte à côte (D-067). */
function SyntheseMois({
  totaux,
  natures,
}: {
  totaux: TotauxPeriode
  natures: readonly LigneNature[]
}) {
  return (
    <section aria-label="Synthèse du mois" className="flex flex-col gap-3">
      <DetailRemuneration totaux={totaux} natures={natures} ton="peche" />

      <div className="grid grid-cols-2 gap-3">
        {/* Toucher : écran Astreintes, vue Mois, mois en cours (spécifications 7). */}
        <Card asChild ton="lavande" className="gap-1.5">
          <Link to={adresseAstreintes('mois', totaux.periode.cle)}>
            <span className="text-sm font-bold">Astreinte nette</span>
            <span className="chiffres text-xl leading-tight font-extrabold text-foreground">
              {formaterDuree(totaux.astreintes.dureeNetteMin)}
            </span>
          </Link>
        </Card>

        {/* Nombre et durée réelle ensemble, sans détail (D-059, D-060). */}
        <Card role="group" aria-label="Interventions du mois" className="items-start gap-1.5">
          <span className="text-sm font-bold text-peche-texte">Interventions</span>
          <NombreEtDureeInterventions interventions={totaux.interventions} />
        </Card>
      </div>
    </section>
  )
}

/** Bandeaux sous la synthèse : anomalies, astreintes à cheval, mois vide. */
function PrecisionsMois({ totaux }: { totaux: TotauxPeriode }) {
  const aCheval = texteAstreintesAChevalMois(totaux.aCheval.length)
  const vide = totaux.activites.length === 0 && totaux.astreintes.dureeDeclareeMin === 0

  return (
    <>
      <BandeauAnomalies anomalies={totaux.anomalies} />
      {aCheval && <Encadre type="information">{aCheval}</Encadre>}
      {vide && <EtatVide>Aucune activité ce mois-ci.</EtatVide>}
    </>
  )
}
