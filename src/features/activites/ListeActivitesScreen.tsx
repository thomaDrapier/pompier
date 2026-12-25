import { useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useLocation, useSearchParams } from 'react-router'
import { EtatVide, MessageErreur, MessageReussite } from '@/components/communs'
import { NavigationPeriode } from '@/components/navigation'
import { Page } from '@/components/Page'
import { BandeauAnomalies, CarteActivite, NombreAvecAnomalies } from '@/components/restitutions'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'
import type { CalculPeriode } from '@/data/calcul'
import { versNature } from '@/data/conversions'
import type { LigneNature } from '@/data/conversions'
import { CATEGORIES, categorieDe } from '@/engine'
import type { TotauxPeriode } from '@/engine'
import { useCalculPeriode } from '@/hooks/useCalculPeriode'
import { useReferentiel } from '@/hooks/useReferentiel'
import { useRestitutionMois } from '@/hooks/useRestitutions'
import { formaterDuree, formaterMois, formaterMontant } from '@/lib/formats'
import { bornesDuMois, estMoisValide, moisDe, moisPrecedent, moisSuivant } from '@/lib/temps'
import { adresseListe, lireEtatNavigation } from '@/routes/adresses'

// Liste des activités d'un mois (spécifications des écrans, section 2).
// Le mois et le filtre sont dans l'adresse (?mois=2026-06&nature=…) : ils sont
// conservés par le bouton « retour » et au retour d'un autre écran.
// Toutes les durées nettes et tous les montants viennent du moteur de calcul :
// rien n'est recalculé ici. Les lignes viennent de useCalculPeriode ; les
// totaux du mois, de useRestitutionMois, comme l'accueil : un même mois donne
// donc les mêmes chiffres partout (astreinte nette ventilée, D-033 ; D-034 ;
// D-035).
export function ListeActivitesScreen() {
  const location = useLocation()
  const [parametres, setParametres] = useSearchParams()
  const referentiel = useReferentiel()
  const queryClient = useQueryClient()

  // Mois en cours, lu une seule fois à l'ouverture de l'écran.
  const [moisEnCours] = useState(() => moisDe(new Date()))

  // Paramètres d'adresse invalides : ignorés (mois en cours, filtre « Toutes »).
  const moisDemande = parametres.get('mois')
  const mois = estMoisValide(moisDemande) ? moisDemande : moisEnCours
  const natures = useMemo(() => referentiel.data?.natures ?? [], [referentiel.data])
  // Filtre : une nature, ou rien (« Toutes ») si la valeur est inconnue. Le
  // filtre de regroupement « Interventions » n'existe plus (D-060) : une
  // ancienne adresse ?nature=interventions est une valeur inconnue.
  const natureDemandee = parametres.get('nature')
  const filtre = natures.some((nature) => nature.id === natureDemandee) ? natureDemandee : null

  const periode = useMemo(() => bornesDuMois(mois), [mois])
  const { calcul, enChargement, erreur } = useCalculPeriode(periode)
  const restitution = useRestitutionMois(mois)

  const adresseCourante = adresseListe(mois, filtre)
  const { message } = lireEtatNavigation(location.state)

  function allerAuMois(nouveauMois: string) {
    setParametres(filtre ? { mois: nouveauMois, nature: filtre } : { mois: nouveauMois })
  }

  function filtrer(natureId: string) {
    setParametres(natureId === '' ? { mois } : { mois, nature: natureId })
  }

  return (
    <Page titre="Activités" retourSaisie={adresseCourante}>
      <MessageReussite message={message} />

      <NavigationPeriode
        libelle="Mois"
        titre={formaterMois(mois)}
        precedent="Mois précédent"
        suivant="Mois suivant"
        onPrecedent={() => allerAuMois(moisPrecedent(mois))}
        onSuivant={() => allerAuMois(moisSuivant(mois))}
      />

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="filtre-nature">Nature</Label>
        <NativeSelect
          id="filtre-nature"
          className="bg-card"
          value={filtre ?? ''}
          onChange={(e) => filtrer(e.target.value)}
        >
          <option value="">Toutes</option>
          {/* Toutes les natures, archivées comprises, pour retrouver les
              activités anciennes (D-018). */}
          {natures.map((nature) => (
            <option key={nature.id} value={nature.id}>
              {nature.actif ? nature.libelle : `${nature.libelle} (Archivée)`}
            </option>
          ))}
        </NativeSelect>
      </div>

      {(enChargement || restitution.enChargement) && !erreur && !restitution.erreur && (
        <p role="status" className="text-muted-foreground">
          Chargement…
        </p>
      )}

      {(erreur || restitution.erreur) && (
        <div className="flex flex-col gap-3">
          <MessageErreur message="Les activités n’ont pas pu être chargées. Vérifiez votre connexion." />
          <Button
            variant="outline"
            className="self-start"
            onClick={() => queryClient.refetchQueries()}
          >
            Réessayer
          </Button>
        </div>
      )}

      {calcul && restitution.donnees && (
        <>
          <TotauxMois totaux={restitution.donnees.mois} natures={natures} />
          <BandeauAnomalies anomalies={restitution.donnees.mois.anomalies} />
          <Lignes
            calcul={calcul}
            natures={natures}
            filtre={filtre}
            adresseCourante={adresseCourante}
          />
        </>
      )}
    </Page>
  )
}

function libelleNature(natures: readonly LigneNature[], natureId: string): string {
  return natures.find((nature) => nature.id === natureId)?.libelle ?? 'Nature inconnue'
}

// Totaux du mois entier (spécifications 2, règles « Totaux » et « Ventilation ») :
// ils ne suivent pas le filtre par nature. Montant et nombre d'activités par
// nature : activités « ok » (D-011) ; astreinte nette : part des heures du
// mois, « ok » et « taux manquant » (D-033, D-035) ; interventions : toutes,
// anomalies signalées (D-034).
function TotauxMois({
  totaux,
  natures,
}: {
  totaux: TotauxPeriode
  natures: readonly LigneNature[]
}) {
  // Nombre d'activités « ok » par nature, dans l'ordre du référentiel.
  const parNature = CATEGORIES.flatMap((categorie) => totaux.montants.parCategorie[categorie].parNature)
    .toSorted(
      (a, b) =>
        natures.findIndex((nature) => nature.id === a.natureId) -
        natures.findIndex((nature) => nature.id === b.natureId),
    )
  return (
    <Card asChild taille="grande">
      <section aria-label="Totaux du mois">
        <dl className="chiffres grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 text-sm">
          <dt className="font-semibold">Montant total</dt>
          <dd className="text-right text-2xl font-extrabold">
            {formaterMontant(totaux.montants.totalCentimes)}
          </dd>
          <dt className="text-secondary-foreground">Astreinte nette</dt>
          <dd className="text-right text-base font-bold">
            {formaterDuree(totaux.astreintes.dureeNetteMin)}
          </dd>
          <dt className="text-secondary-foreground">Interventions</dt>
          <dd className="text-right text-base">
            <NombreAvecAnomalies
              nombre={totaux.interventions.nombre}
              enAnomalie={totaux.interventions.enAnomalie}
            />
          </dd>
          {parNature.length > 0 && (
            <div aria-hidden="true" className="col-span-2 my-1 border-t border-separateur" />
          )}
          {parNature.map((detail) => (
            <div key={detail.natureId} className="contents">
              <dt className="text-muted-foreground">{libelleNature(natures, detail.natureId)}</dt>
              <dd className="text-right font-medium">{detail.nombre}</dd>
            </div>
          ))}
        </dl>
      </section>
    </Card>
  )
}

function Lignes({
  calcul,
  natures,
  filtre,
  adresseCourante,
}: {
  calcul: CalculPeriode
  natures: readonly LigneNature[]
  filtre: string | null
  adresseCourante: string
}) {
  if (calcul.activites.length === 0) {
    return <EtatVide>Aucune activité ce mois-ci</EtatVide>
  }

  // Catégorie de chaque nature : couleur de la pastille, étiquette « Intervention ».
  const categories = new Map(natures.map((nature) => [nature.id, categorieDe(versNature(nature))]))
  // La plus récente en premier ; le filtre ne s'applique qu'aux lignes.
  const lignes = calcul.activites
    .map((activite, index) => ({ activite, resultat: calcul.resultats[index] }))
    .filter(({ activite }) => filtre === null || activite.activity_type_id === filtre)
    .toReversed()

  if (lignes.length === 0) {
    return <EtatVide>Aucune activité de cette nature ce mois-ci</EtatVide>
  }

  return (
    <ul className="flex flex-col gap-2.5" aria-label="Activités du mois">
      {lignes.map(({ activite, resultat }) => {
        const categorie = categories.get(activite.activity_type_id) ?? 'autre'
        return (
          <li key={activite.id}>
            <CarteActivite
              id={activite.id}
              retour={adresseCourante}
              categorie={categorie}
              nature={libelleNature(natures, activite.activity_type_id)}
              debut={new Date(activite.debut)}
              fin={new Date(activite.fin)}
              duree={formaterDuree(resultat.dureeNetteMin)}
              montantCentimes={resultat.montantCentimes}
              statut={resultat.statut}
              detail={
                resultat.estAstreinte
                  ? `déclarée ${formaterDuree(resultat.dureeDeclareeMin)} · déduite ${formaterDuree(resultat.dureeDeduiteMin)} · nette ${formaterDuree(resultat.dureeNetteMin)}`
                  : undefined
              }
              estIntervention={categorie === 'intervention'}
            />
          </li>
        )
      })}
    </ul>
  )
}
