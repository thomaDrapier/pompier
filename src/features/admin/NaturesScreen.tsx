import { useId, useState, type FormEvent } from 'react'
import { Plus } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { CODES_TARIF_FIXE } from '@/data/conversions'
import type { LigneNature } from '@/data/conversions'
import { ErreurAstreinteVerrouillee, ErreurModeCalculVerrouille } from '@/data/erreurs'
import type { SaisieNature } from '@/data/requetes-referentiel'
import {
  BoutonsFormulaire,
  ChampListe,
  ChampTexte,
  Confirmation,
  EtatLecture,
  EtatVide,
  MessageErreur,
  MessageReussite,
  Section,
} from '@/components/communs'
import { EtiquetteAnomalie } from '@/components/restitutions'
import { MESSAGES, messageErreur } from '@/features/admin/messages'
import { lireSaisieNature, texteModeCalcul } from '@/features/admin/regles-admin'
import type { ChampNature, ChampsNature } from '@/features/admin/regles-admin'
import {
  useChangerActifNature,
  useCreerNature,
  useModifierNature,
  useNatureUtilisee,
  useNatures,
  useSupprimerNature,
} from '@/hooks/useAdministrationReferentiel'
import { useEnLigne } from '@/hooks/useEnLigne'

/**
 * Mode de calcul : cases « Est une astreinte » (D-022), « Est une
 * intervention » et code de tarif (D-050) :
 * - libre : modifiables (création, ou nature qu'aucune activité n'utilise) ;
 * - verification : on demande à la base si la nature a servi, champs grisés
 *   et enregistrement suspendu (le code de tarif n'est exigé que d'une nature
 *   modifiable, D-054 : il faut savoir laquelle) ;
 * - verrouillee : la nature a servi, champs grisés avec l'explication.
 */
type EtatVerrou = 'libre' | 'verification' | 'verrouillee'

/** Refus de la base pour l'un des deux verrous (D-022, D-050). */
function estErreurVerrou(e: unknown): boolean {
  return e instanceof ErreurAstreinteVerrouillee || e instanceof ErreurModeCalculVerrouille
}

// Administration › Natures — /admin/natures (spécifications 6.3).
// Mêmes principes que les grades ; en plus, le mode de calcul (cases « Est
// une astreinte » et « Est une intervention », code de tarif) n'est
// modifiable que si aucune activité, de quelque utilisateur que ce soit,
// n'utilise la nature (nature_utilisee, D-022, D-050). La base applique les
// mêmes verrous. Le code de tarif d'une nature à taux fixe est obligatoire à
// l'enregistrement d'une nature modifiable : contrôle de l'interface seule
// (D-054).
export function NaturesScreen() {
  const natures = useNatures()
  const creer = useCreerNature()
  const changerActif = useChangerActifNature()
  const supprimer = useSupprimerNature()
  const enLigne = useEnLigne()

  const [ajout, setAjout] = useState(false)
  const [enModification, setEnModification] = useState<string | null>(null)
  const [reussite, setReussite] = useState<string | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [aSupprimer, setASupprimer] = useState<LigneNature | null>(null)

  function effacerMessages() {
    setReussite(null)
    setErreur(null)
  }

  async function ajouter(saisie: SaisieNature) {
    await creer.mutateAsync(saisie)
    setAjout(false)
    setReussite(MESSAGES.natureAjoutee)
  }

  async function basculerActif(nature: LigneNature) {
    effacerMessages()
    if (!enLigne) {
      setErreur(MESSAGES.horsLigne)
      return
    }
    try {
      await changerActif.mutateAsync({ id: nature.id, actif: !nature.actif })
    } catch (e) {
      setErreur(messageErreur(e))
    }
  }

  async function confirmerSuppression() {
    const nature = aSupprimer
    setASupprimer(null)
    if (nature === null) return
    if (!enLigne) {
      setErreur(MESSAGES.horsLigne)
      return
    }
    try {
      await supprimer.mutateAsync(nature.id)
      setReussite(MESSAGES.natureSupprimee)
    } catch (e) {
      setErreur(messageErreur(e, 'nature'))
    }
  }

  return (
    <Section titre="Natures">
      <MessageReussite message={reussite} />
      <MessageErreur message={erreur} />

      {ajout ? (
        <Card taille="grande">
          <FormulaireNature
            titre="Nouvelle nature"
            initial={{
              libelle: '',
              code: '',
              ordre: '',
              estAstreinte: false,
              estIntervention: false,
              codeTarif: '',
            }}
            etatVerrou="libre"
            onEnregistrer={ajouter}
            onAnnuler={() => setAjout(false)}
          />
        </Card>
      ) : (
        <Button
          className="self-start"
          onClick={() => {
            effacerMessages()
            setEnModification(null)
            setAjout(true)
          }}
        >
          <Plus aria-hidden="true" />
          Ajouter une nature
        </Button>
      )}

      <EtatLecture enChargement={natures.isPending} erreur={natures.isError} />

      {natures.data && natures.data.length === 0 && (
        <EtatVide>Aucune nature.</EtatVide>
      )}

      {natures.data && natures.data.length > 0 && (
        <ul aria-label="Liste des natures" className="flex flex-col gap-2.5">
          {natures.data.map((nature) => {
            const mode = texteModeCalcul(nature)
            return (
            <Card key={nature.id} asChild className="text-sm">
              <li>
                {enModification === nature.id ? (
                  <ModificationNature
                    nature={nature}
                    onTerminee={() => {
                      setEnModification(null)
                      setReussite(MESSAGES.natureModifiee)
                    }}
                    onAnnuler={() => setEnModification(null)}
                  />
                ) : (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 flex-col gap-1">
                      <span className="text-base font-bold wrap-anywhere">{nature.libelle}</span>
                      <span className="flex flex-wrap gap-1.5">
                        {/* Une nature à taux fixe sans code est une anomalie (D-054). */}
                        {mode.anomalie ? (
                          <EtiquetteAnomalie>{mode.texte}</EtiquetteAnomalie>
                        ) : (
                          <Badge variant="outline">{mode.texte}</Badge>
                        )}
                        {!nature.actif && <Badge variant="secondary">Archivée</Badge>}
                      </span>
                      <span className="text-muted-foreground wrap-anywhere">
                        Code : {nature.code} · Ordre : {nature.ordre}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          effacerMessages()
                          setAjout(false)
                          setEnModification(nature.id)
                        }}
                      >
                        Modifier
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={changerActif.isPending}
                        onClick={() => void basculerActif(nature)}
                      >
                        {nature.actif ? 'Archiver' : 'Réactiver'}
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => {
                          effacerMessages()
                          setASupprimer(nature)
                        }}
                      >
                        Supprimer
                      </Button>
                    </div>
                  </div>
                )}
              </li>
            </Card>
            )
          })}
        </ul>
      )}

      <Confirmation
        ouverte={aSupprimer !== null}
        titre={MESSAGES.confirmationSuppressionNature}
        paragraphes={aSupprimer ? [aSupprimer.libelle] : []}
        action="Supprimer"
        suppression
        onConfirmer={() => void confirmerSuppression()}
        onAnnuler={() => setASupprimer(null)}
      />
    </Section>
  )
}

/**
 * Modification d'une nature : demande d'abord à la base si la nature a servi,
 * pour griser le mode de calcul (D-022, D-050). La réponse est relue à chaque
 * ouverture du formulaire ; pendant la lecture, les champs sont grisés.
 */
function ModificationNature({
  nature,
  onTerminee,
  onAnnuler,
}: {
  nature: LigneNature
  onTerminee: () => void
  onAnnuler: () => void
}) {
  const modifier = useModifierNature()
  const utilisee = useNatureUtilisee(nature.id)

  const etatVerrou: EtatVerrou =
    utilisee.data === true ? 'verrouillee' : utilisee.data === false && !utilisee.isFetching ? 'libre' : 'verification'

  async function enregistrer(saisie: SaisieNature) {
    try {
      await modifier.mutateAsync({ id: nature.id, saisie })
    } catch (e) {
      // La nature a servi entre l'ouverture du formulaire et l'enregistrement :
      // les champs se grisent (relecture) et l'explication s'affiche.
      if (estErreurVerrou(e)) void utilisee.refetch()
      throw e
    }
    onTerminee()
  }

  return (
    <FormulaireNature
      titre="Modifier la nature"
      initial={{
        libelle: nature.libelle,
        code: nature.code,
        ordre: String(nature.ordre),
        estAstreinte: nature.est_astreinte,
        estIntervention: nature.est_intervention,
        codeTarif: nature.code_tarif ?? '',
      }}
      etatVerrou={etatVerrou}
      onEnregistrer={enregistrer}
      onAnnuler={onAnnuler}
    />
  )
}

function FormulaireNature({
  titre,
  initial,
  etatVerrou,
  onEnregistrer,
  onAnnuler,
}: {
  titre: string
  initial: ChampsNature
  etatVerrou: EtatVerrou
  onEnregistrer: (saisie: SaisieNature) => Promise<void>
  onAnnuler: () => void
}) {
  const enLigne = useEnLigne()
  const idCase = useId()
  const idExplication = useId()
  const [champs, setChamps] = useState(initial)
  const [erreurs, setErreurs] = useState<Partial<Record<ChampNature, string>>>({})
  const [erreur, setErreur] = useState<string | null>(null)
  const [occupe, setOccupe] = useState(false)

  // Champs grisés : la valeur d'origine est conservée, quoi qu'on ait choisi.
  const casesLibres = etatVerrou === 'libre'
  const estAstreinte = casesLibres ? champs.estAstreinte : initial.estAstreinte
  const estIntervention = casesLibres ? champs.estIntervention : initial.estIntervention
  const codeTarif = casesLibres ? champs.codeTarif : initial.codeTarif
  // D-041, D-054 : le code de tarif n'est proposé qu'à une nature à taux fixe.
  const tauxFixe = !estAstreinte && !estIntervention
  // D-032 : les deux cases s'excluent ; cocher l'une grise l'autre. Sans
  // objet quand le verrou grise déjà les deux.
  const astreinteExclue = casesLibres && estIntervention && !estAstreinte
  const interventionExclue = casesLibres && estAstreinte
  const idCaseIntervention = useId()
  const idExclusion = useId()

  async function soumettre(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErreur(null)
    const lecture = lireSaisieNature(
      { ...champs, estAstreinte, estIntervention, codeTarif },
      casesLibres,
    )
    setErreurs(lecture.erreurs)
    if (lecture.saisie === null) return
    if (!enLigne) {
      setErreur(MESSAGES.horsLigne)
      return
    }
    setOccupe(true)
    try {
      await onEnregistrer(lecture.saisie)
    } catch (e) {
      // L'explication du verrou est déjà affichée sous les champs une fois
      // ceux-ci grisés : elle n'est pas répétée en bas du formulaire.
      setErreur(estErreurVerrou(e) ? null : messageErreur(e))
      setOccupe(false)
    }
  }

  return (
    <form onSubmit={soumettre} aria-label={titre} className="flex flex-col gap-4" noValidate>
      <h3 className="font-bold">{titre}</h3>
      <ChampTexte
        libelle="Libellé"
        valeur={champs.libelle}
        onChange={(libelle) => setChamps((c) => ({ ...c, libelle }))}
        erreur={erreurs.libelle}
      />
      <ChampTexte
        libelle="Code"
        valeur={champs.code}
        onChange={(code) => setChamps((c) => ({ ...c, code }))}
        erreur={erreurs.code}
      />
      <ChampTexte
        libelle="Ordre"
        inputMode="numeric"
        valeur={champs.ordre}
        onChange={(ordre) => setChamps((c) => ({ ...c, ordre }))}
        erreur={erreurs.ordre}
      />
      <div className="flex flex-col gap-1">
        <div className="flex min-h-11 items-center gap-3">
          <input
            id={idCase}
            type="checkbox"
            className="size-6 shrink-0 accent-primary"
            checked={estAstreinte}
            disabled={!casesLibres || astreinteExclue}
            aria-describedby={
              etatVerrou === 'verrouillee'
                ? idExplication
                : astreinteExclue
                  ? idExclusion
                  : undefined
            }
            // Cocher ou décocher une case vide le code de tarif : le champ
            // réapparaît vide quand la nature redevient à taux fixe (6.3).
            onChange={(e) =>
              setChamps((c) => ({ ...c, estAstreinte: e.target.checked, codeTarif: '' }))
            }
          />
          <label htmlFor={idCase} className="flex-1 py-3 text-sm leading-5 font-semibold">
            Est une astreinte
          </label>
        </div>
      </div>
      {/* « Est une intervention » : verrouillée comme « Est une astreinte »
          dès qu'une activité utilise la nature (D-050). */}
      <div className="flex flex-col gap-1">
        <div className="flex min-h-11 items-center gap-3">
          <input
            id={idCaseIntervention}
            type="checkbox"
            className="size-6 shrink-0 accent-primary"
            checked={estIntervention}
            disabled={!casesLibres || interventionExclue}
            aria-describedby={
              etatVerrou === 'verrouillee'
                ? idExplication
                : interventionExclue
                  ? idExclusion
                  : undefined
            }
            onChange={(e) =>
              setChamps((c) => ({ ...c, estIntervention: e.target.checked, codeTarif: '' }))
            }
          />
          <label htmlFor={idCaseIntervention} className="flex-1 py-3 text-sm leading-5 font-semibold">
            Est une intervention
          </label>
        </div>
        {(astreinteExclue || interventionExclue) && (
          <p id={idExclusion} className="text-sm text-muted-foreground">
            {MESSAGES.astreinteEtIntervention}
          </p>
        )}
      </div>
      {tauxFixe && (
        <ChampListe
          libelle="Code de tarif"
          valeur={codeTarif}
          options={CODES_TARIF_FIXE.map((code) => ({ valeur: code, libelle: code }))}
          // Nature utilisée sans code (D-054) : champ vide et verrouillé.
          invite={casesLibres ? 'Choisir…' : 'Aucun'}
          desactive={!casesLibres}
          idDescription={etatVerrou === 'verrouillee' ? idExplication : undefined}
          onChange={(code) => setChamps((c) => ({ ...c, codeTarif: code }))}
          erreur={erreurs.codeTarif}
        />
      )}
      {etatVerrou === 'verrouillee' && (
        <p id={idExplication} className="text-sm text-muted-foreground">
          {MESSAGES.modeCalculVerrouille}
        </p>
      )}
      <MessageErreur message={erreur} />
      <BoutonsFormulaire
        occupe={occupe}
        desactive={etatVerrou === 'verification'}
        onAnnuler={onAnnuler}
      />
    </form>
  )
}
