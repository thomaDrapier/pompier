import { useState, type FormEvent } from 'react'
import { ChevronRight, KeyRound, LogOut, Settings } from 'lucide-react'
import { Link } from 'react-router'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  BoutonsFormulaire,
  ChampListe,
  ChampTexte,
  Confirmation,
  Encadre,
  EtatLecture,
  MessageErreur,
  MessageReussite,
  Section,
} from '@/components/communs'
import { Page } from '@/components/Page'
import { dateAConfirmer, dateParis, gradeALaDate } from '@/data/affichage-referentiel'
import type {
  LigneCaserne,
  LigneGrade,
  LigneHistoriqueGrade,
  LigneTarifBase,
} from '@/data/conversions'
import type { Profil, SaisieHistoriqueGrade, SaisieIdentite } from '@/data/requetes-referentiel'
import { useAuth } from '@/features/auth/useAuth'
import { envoyerLienReinitialisation } from '@/features/auth/reinitialisation'
import {
  MESSAGES_PROFIL,
  changementPrecedent,
  changementsProgrammes,
  dernierChangement,
  elementsProposes,
  libelleCaserne,
  libelleGrade,
  lireSaisieGradeProfil,
  lireSaisieIdentite,
  messageErreurHistorique,
  messageRecalcul,
  profilIncomplet,
  tauxIndemnisation,
} from '@/features/profil/regles-profil'
import type {
  ChampGradeProfil,
  ChampIdentite,
  ChampsGradeProfil,
  ChampsIdentite,
} from '@/features/profil/regles-profil'
import { useCasernes } from '@/hooks/useAdministrationReferentiel'
import { useDeconnexion } from '@/hooks/useDeconnexion'
import {
  useAjouterGradeHistorique,
  useCorrigerGradeHistorique,
} from '@/hooks/useEcritureHistoriqueGrades'
import { useModifierIdentite } from '@/hooks/useEcritureProfil'
import { useEnLigne } from '@/hooks/useEnLigne'
import { useHistoriqueGrades } from '@/hooks/useHistoriqueGrades'
import { useProfil } from '@/hooks/useProfil'
import { useReferentiel } from '@/hooks/useReferentiel'
import { formaterTaux } from '@/lib/formats'
import { MESSAGES_COMMUNS } from '@/lib/messages'
import { texteAPartirDu, texteDepuis } from '@/lib/textes'
import { VERSION_APPLICATION } from '@/lib/version'
import { ADRESSES } from '@/routes/adresses'

// Profil — /profil (spécifications des écrans v1.6, section 5 ; D-056,
// D-057). L'ancienne adresse /parametres y renvoie (src/App.tsx).
//
// - Identité : prénom, nom et caserne, modifiables ; e-mail en lecture seule.
// - Mon grade : un seul grade visible (grade actuel, changement programmé) ;
//   « Changer de grade » ajoute une ligne à l'historique, « Corriger » modifie
//   le dernier changement. L'historique reste en base pour le calcul, il n'est
//   plus affiché.
// - Taux d'indemnisation : tarif de base du grade actuel, aucun coefficient.
// - Administration : carte d'accès, pour l'administrateur seulement (D-067).
// - Compte : mot de passe, déconnexion, version de l'application.
//
// Le grade actuel et le tarif en vigueur viennent du moteur de calcul
// (src/data/affichage-referentiel.ts). Après une écriture de l'historique, le
// référentiel, l'historique et les activités sont relus (D-029) : les
// montants affichés ailleurs se recalculent.
export function ProfilScreen() {
  const profil = useProfil()
  const casernes = useCasernes()
  const referentiel = useReferentiel()
  const historique = useHistoriqueGrades()
  // Date du jour à Paris, lue une seule fois à l'ouverture de l'écran.
  const [aujourdhui] = useState(() => dateParis(new Date()))

  const lectures = [profil, casernes, referentiel, historique]

  return (
    <Page titre="Profil">
      <EtatLecture
        enChargement={lectures.some((lecture) => lecture.isPending)}
        erreur={lectures.some((lecture) => lecture.isError)}
      />

      {profil.data && casernes.data && (
        <Identite profil={profil.data} casernes={casernes.data} />
      )}

      {referentiel.data && historique.data && (
        <>
          <MonGrade
            grades={referentiel.data.grades}
            historique={historique.data}
            aujourdhui={aujourdhui}
          />
          <TauxIndemnisation
            historique={historique.data}
            tarifsBase={referentiel.data.tarifsBase}
            aujourdhui={aujourdhui}
          />
        </>
      )}

      {/* Masquer la carte n'est qu'un confort : la protection est assurée par
          la base (RLS). */}
      {profil.data?.estAdmin && <CarteAdministration />}

      <Compte />

      <p className="text-center text-xs text-muted-foreground">
        Version {VERSION_APPLICATION}
      </p>
    </Page>
  )
}

// ---- 5.1 Identité -------------------------------------------------------------

function Identite({
  profil,
  casernes,
}: {
  profil: Profil
  casernes: readonly LigneCaserne[]
}) {
  const email = useAuth().session?.user.email ?? ''
  const [enModification, setEnModification] = useState(false)
  const [reussite, setReussite] = useState<string | null>(null)

  const caserne = casernes.find((element) => element.id === profil.caserneId) ?? null
  const valeur = (texte: string | null) => texte ?? MESSAGES_PROFIL.nonRenseigne

  return (
    <Section titre="Identité" carte>
      <MessageReussite message={reussite} />
      {profilIncomplet(profil) && (
        <Encadre type="anomalie">{MESSAGES_PROFIL.profilIncomplet}</Encadre>
      )}

      {enModification ? (
        <FormulaireIdentite
          profil={profil}
          casernes={casernes}
          onEnregistre={() => {
            setEnModification(false)
            setReussite(MESSAGES_PROFIL.profilEnregistre)
          }}
          onAnnuler={() => setEnModification(false)}
        />
      ) : (
        <>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            <dt className="text-muted-foreground">Prénom</dt>
            <dd className="min-w-0 font-semibold wrap-anywhere">{valeur(profil.prenom)}</dd>
            <dt className="text-muted-foreground">Nom</dt>
            <dd className="min-w-0 font-semibold wrap-anywhere">{valeur(profil.nom)}</dd>
            <dt className="text-muted-foreground">Caserne</dt>
            <dd className="flex min-w-0 flex-wrap items-center gap-2 font-semibold">
              {caserne ? caserne.libelle : MESSAGES_PROFIL.nonRenseigne}
              {caserne && !caserne.actif && <Badge variant="secondary">Archivée</Badge>}
            </dd>
            <dt className="text-muted-foreground">Adresse e-mail</dt>
            <dd className="min-w-0 font-semibold wrap-anywhere">{email}</dd>
          </dl>
          <Button
            variant="outline"
            className="self-start"
            onClick={() => {
              setReussite(null)
              setEnModification(true)
            }}
          >
            Modifier
          </Button>
        </>
      )}
    </Section>
  )
}

/**
 * Prénom, nom (obligatoires, 100 caractères au plus) et caserne (casernes
 * actives, plus la caserne déjà choisie si elle a été archivée). En cas de
 * refus, le message s'affiche et la saisie est conservée.
 */
function FormulaireIdentite({
  profil,
  casernes,
  onEnregistre,
  onAnnuler,
}: {
  profil: Profil
  casernes: readonly LigneCaserne[]
  onEnregistre: () => void
  onAnnuler: () => void
}) {
  const modifier = useModifierIdentite()
  const enLigne = useEnLigne()
  const [champs, setChamps] = useState<ChampsIdentite>({
    prenom: profil.prenom ?? '',
    nom: profil.nom ?? '',
    caserneId: profil.caserneId ?? '',
  })
  const [erreurs, setErreurs] = useState<Partial<Record<ChampIdentite, string>>>({})
  const [erreur, setErreur] = useState<string | null>(null)

  async function enregistrer(saisie: SaisieIdentite) {
    if (!enLigne) {
      setErreur(MESSAGES_COMMUNS.horsLigne)
      return
    }
    try {
      await modifier.mutateAsync(saisie)
      onEnregistre()
    } catch {
      setErreur(MESSAGES_COMMUNS.erreurServeur)
    }
  }

  function soumettre(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErreur(null)
    const lecture = lireSaisieIdentite(champs)
    setErreurs(lecture.erreurs)
    if (lecture.saisie !== null) void enregistrer(lecture.saisie)
  }

  return (
    <form onSubmit={soumettre} aria-label="Modifier mon profil" className="flex flex-col gap-4" noValidate>
      <ChampTexte
        libelle="Prénom"
        valeur={champs.prenom}
        onChange={(prenom) => setChamps((c) => ({ ...c, prenom }))}
        erreur={erreurs.prenom}
      />
      <ChampTexte
        libelle="Nom"
        valeur={champs.nom}
        onChange={(nom) => setChamps((c) => ({ ...c, nom }))}
        erreur={erreurs.nom}
      />
      <ChampListe
        libelle="Caserne"
        valeur={champs.caserneId}
        options={elementsProposes(casernes, profil.caserneId).map((caserne) => ({
          valeur: caserne.id,
          libelle: libelleCaserne(caserne),
        }))}
        onChange={(caserneId) => setChamps((c) => ({ ...c, caserneId }))}
        erreur={erreurs.caserneId}
      />
      <MessageErreur message={erreur} />
      <BoutonsFormulaire occupe={modifier.isPending} onAnnuler={onAnnuler} />
    </form>
  )
}

// ---- 5.2 Mon grade --------------------------------------------------------------

/** Écriture demandée dans l'historique de grades (D-056). */
type Action =
  | { type: 'changement'; saisie: SaisieHistoriqueGrade }
  | { type: 'correction'; ligne: LigneHistoriqueGrade; saisie: SaisieHistoriqueGrade }

/** Action en attente de la confirmation de D-021, avec la date citée. */
interface AConfirmer {
  action: Action
  date: string
}

/**
 * Date à citer dans la confirmation de D-021, ou null s'il n'en faut pas :
 * date d'effet passée (l'ancienne ou la nouvelle, pour une correction). Lit
 * l'horloge : à appeler au moment de l'action, jamais pendant l'affichage.
 */
function dateARecalculer(action: Action): string | null {
  const ancienne = action.type === 'correction' ? action.ligne.date_effet : null
  return dateAConfirmer(ancienne, action.saisie.dateEffet, new Date())
}

function MonGrade({
  grades,
  historique,
  aujourdhui,
}: {
  grades: readonly LigneGrade[]
  historique: readonly LigneHistoriqueGrade[]
  aujourdhui: string
}) {
  const ajouter = useAjouterGradeHistorique()
  const corriger = useCorrigerGradeHistorique()
  const enLigne = useEnLigne()

  const [formulaire, setFormulaire] = useState<'changement' | 'correction' | null>(null)
  const [reussite, setReussite] = useState<string | null>(null)
  // Erreur d'un enregistrement, renvoyée au formulaire resté ouvert.
  const [erreurFormulaire, setErreurFormulaire] = useState<string | null>(null)
  const [aConfirmer, setAConfirmer] = useState<AConfirmer | null>(null)

  const gradesParId = new Map(grades.map((grade) => [grade.id, grade]))
  const libelle = (gradeId: string) => gradesParId.get(gradeId)?.libelle ?? 'Grade inconnu'
  const actuel = gradeALaDate(historique, aujourdhui)
  const programmes = changementsProgrammes(historique, aujourdhui)
  const dernier = dernierChangement(historique)
  const precedent = changementPrecedent(historique)
  const occupe = ajouter.isPending || corriger.isPending

  function ouvrir(type: 'changement' | 'correction') {
    setReussite(null)
    setErreurFormulaire(null)
    setFormulaire(type)
  }

  function fermer() {
    setFormulaire(null)
    setErreurFormulaire(null)
  }

  /** D-021 : date d'effet passée : confirmation d'abord. */
  function demander(action: Action) {
    const date = dateARecalculer(action)
    if (date === null) void executer(action)
    else setAConfirmer({ action, date })
  }

  async function executer(action: Action) {
    setAConfirmer(null)
    setErreurFormulaire(null)
    if (!enLigne) {
      setErreurFormulaire(MESSAGES_COMMUNS.horsLigne)
      return
    }
    try {
      if (action.type === 'changement') {
        await ajouter.mutateAsync(action.saisie)
        setReussite(MESSAGES_PROFIL.gradeEnregistre)
      } else {
        await corriger.mutateAsync({ id: action.ligne.id, saisie: action.saisie })
        setReussite(MESSAGES_PROFIL.gradeCorrige)
      }
      setFormulaire(null)
    } catch (e) {
      // Doublon de date (D-028), réseau… : le formulaire garde sa saisie.
      setErreurFormulaire(messageErreurHistorique(e))
    }
  }

  // Sans aucun grade, « Changer de grade » s'appelle « Renseigner mon grade ».
  const titreChangement = dernier ? 'Changer de grade' : 'Renseigner mon grade'

  return (
    <Section titre="Mon grade" carte>
      <MessageReussite message={reussite} />

      {actuel ? (
        <p className="font-bold">{texteDepuis(libelle(actuel.grade_id), actuel.date_effet)}</p>
      ) : (
        <Encadre type="anomalie">{MESSAGES_PROFIL.aucunGrade}</Encadre>
      )}
      {programmes.map((ligne) => (
        <p key={ligne.id} className="text-sm text-secondary-foreground">
          {texteAPartirDu(libelle(ligne.grade_id), ligne.date_effet)}
        </p>
      ))}

      {formulaire === 'changement' && (
        <FormulaireGrade
          titre={titreChangement}
          grades={elementsProposes(grades, null)}
          initial={{ gradeId: '', dateEffet: aujourdhui }}
          apres={dernier?.date_effet ?? null}
          occupe={occupe}
          erreurExterne={erreurFormulaire}
          onValider={(saisie) => demander({ type: 'changement', saisie })}
          onAnnuler={fermer}
        />
      )}
      {formulaire === 'correction' && dernier && (
        <FormulaireGrade
          titre="Corriger mon grade"
          avertissement={MESSAGES_PROFIL.avertissementCorrection}
          grades={elementsProposes(grades, dernier.grade_id)}
          initial={{ gradeId: dernier.grade_id, dateEffet: dernier.date_effet }}
          apres={precedent?.date_effet ?? null}
          occupe={occupe}
          erreurExterne={erreurFormulaire}
          onValider={(saisie) => demander({ type: 'correction', ligne: dernier, saisie })}
          onAnnuler={fermer}
        />
      )}
      {formulaire === null && (
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => ouvrir('changement')}>{titreChangement}</Button>
          {/* Action secondaire, discrète (D-056). */}
          {dernier && (
            <Button variant="link" size="sm" onClick={() => ouvrir('correction')}>
              Corriger
            </Button>
          )}
        </div>
      )}

      <Confirmation
        ouverte={aConfirmer !== null}
        titre={aConfirmer?.action.type === 'correction' ? 'Corriger mon grade' : titreChangement}
        paragraphes={aConfirmer ? [messageRecalcul(aConfirmer.date)] : []}
        action="Confirmer"
        onConfirmer={() => {
          if (aConfirmer) void executer(aConfirmer.action)
        }}
        onAnnuler={() => setAConfirmer(null)}
      />
    </Section>
  )
}

/**
 * Formulaire « Changer de grade » ou « Corriger » : grade (grades actifs ; en
 * correction, le grade archivé déjà choisi peut être conservé) et date
 * d'effet, obligatoires ; la date doit être postérieure à `apres`. La
 * confirmation éventuelle et l'enregistrement sont faits par « Mon grade » ;
 * la saisie reste affichée tant que l'enregistrement n'a pas réussi.
 */
function FormulaireGrade({
  titre,
  avertissement,
  grades,
  initial,
  apres,
  occupe,
  erreurExterne,
  onValider,
  onAnnuler,
}: {
  titre: string
  /** Texte affiché en tête du formulaire (« Corriger », D-056). */
  avertissement?: string
  grades: readonly LigneGrade[]
  initial: ChampsGradeProfil
  apres: string | null
  occupe: boolean
  erreurExterne: string | null
  onValider: (saisie: SaisieHistoriqueGrade) => void
  onAnnuler: () => void
}) {
  const [champs, setChamps] = useState(initial)
  const [erreurs, setErreurs] = useState<Partial<Record<ChampGradeProfil, string>>>({})

  function soumettre(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const lecture = lireSaisieGradeProfil(champs, apres)
    setErreurs(lecture.erreurs)
    if (lecture.saisie !== null) onValider(lecture.saisie)
  }

  return (
    <form onSubmit={soumettre} aria-label={titre} className="flex flex-col gap-4" noValidate>
      <h3 className="font-bold">{titre}</h3>
      {avertissement && <Encadre type="anomalie">{avertissement}</Encadre>}
      <ChampListe
        libelle="Grade"
        valeur={champs.gradeId}
        options={grades.map((grade) => ({ valeur: grade.id, libelle: libelleGrade(grade) }))}
        onChange={(gradeId) => setChamps((c) => ({ ...c, gradeId }))}
        erreur={erreurs.gradeId}
      />
      <ChampTexte
        libelle="Date d’effet"
        type="date"
        valeur={champs.dateEffet}
        onChange={(dateEffet) => setChamps((c) => ({ ...c, dateEffet }))}
        erreur={erreurs.dateEffet}
      />
      <MessageErreur message={erreurExterne} />
      <BoutonsFormulaire occupe={occupe} onAnnuler={onAnnuler} />
    </form>
  )
}

// ---- 5.3 Taux d'indemnisation -----------------------------------------------------

/**
 * Tarif de base horaire du grade actuel, en vigueur à la date du jour ;
 * « Non disponible » sans grade ou sans tarif. Aucun coefficient ni taux par
 * type d'activité n'est affiché (D-057).
 */
function TauxIndemnisation({
  historique,
  tarifsBase,
  aujourdhui,
}: {
  historique: readonly LigneHistoriqueGrade[]
  tarifsBase: readonly LigneTarifBase[]
  aujourdhui: string
}) {
  const tarif = tauxIndemnisation(historique, tarifsBase, aujourdhui)
  return (
    <Card asChild ton="menthe" taille="grande">
      <section aria-label="Taux d’indemnisation">
        <p className="flex flex-wrap items-baseline justify-between gap-x-3 font-semibold">
          <span>Taux d’indemnisation : </span>
          <span className="chiffres text-xl font-extrabold text-foreground">
            {tarif ? formaterTaux(tarif.montant_horaire) : MESSAGES_PROFIL.nonDisponible}
          </span>
        </p>
      </section>
    </Card>
  )
}

// ---- Administration ---------------------------------------------------------------

/** Accès à l'administration, pour l'administrateur seulement (D-067). */
function CarteAdministration() {
  return (
    <Card
      asChild
      taille="grande"
      className="flex-row items-center transition-colors hover:border-input hover:bg-champ"
    >
      <Link to={ADRESSES.admin}>
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-md bg-peche text-peche-texte"
        >
          <Settings className="size-5" />
        </span>
        <span className="titre-section flex-1">Administration</span>
        <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
      </Link>
    </Card>
  )
}

// ---- 5.4 Compte -------------------------------------------------------------------

/**
 * Changement du mot de passe par lien (mécanisme existant) et déconnexion.
 * « Exporter mes données » arrivera au J4 : rien n'est affiché d'ici là.
 */
function Compte() {
  const email = useAuth().session?.user.email ?? ''
  const enLigne = useEnLigne()
  const { seDeconnecter, envoi: deconnexion } = useDeconnexion()
  const [envoi, setEnvoi] = useState(false)
  const [reussite, setReussite] = useState<string | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)

  async function changerMotDePasse() {
    setReussite(null)
    setErreur(null)
    if (!enLigne) {
      setErreur(MESSAGES_PROFIL.lienHorsLigne)
      return
    }
    setEnvoi(true)
    const { erreur: echec } = await envoyerLienReinitialisation(email)
    setEnvoi(false)
    if (echec) setErreur(MESSAGES_PROFIL.lienEchec)
    else setReussite(MESSAGES_PROFIL.lienEnvoye)
  }

  return (
    <Section titre="Compte" carte>
      <MessageReussite message={reussite} />
      <MessageErreur message={erreur} />
      <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
        <Button
          variant="outline"
          disabled={envoi || email === ''}
          onClick={() => void changerMotDePasse()}
        >
          <KeyRound aria-hidden="true" />
          {envoi ? 'Envoi…' : 'Changer le mot de passe'}
        </Button>
        <Button variant="outline" disabled={deconnexion} onClick={() => void seDeconnecter()}>
          <LogOut aria-hidden="true" />
          Se déconnecter
        </Button>
      </div>
    </Section>
  )
}
