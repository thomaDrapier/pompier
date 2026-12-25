import { Link, Outlet, useLocation } from 'react-router'
import { Button } from '@/components/ui/button'
import { EtatLecture, MessageErreur } from '@/components/communs'
import { SelecteurLiens } from '@/components/navigation'
import { Page } from '@/components/Page'
import { MESSAGES } from '@/features/admin/messages'
import { useProfil } from '@/hooks/useProfil'
import { ADRESSES } from '@/routes/adresses'

const ONGLETS = [
  { adresse: ADRESSES.adminGrades, libelle: 'Grades' },
  { adresse: ADRESSES.adminNatures, libelle: 'Natures' },
  { adresse: ADRESSES.adminCasernes, libelle: 'Casernes' },
  { adresse: ADRESSES.adminTaux, libelle: 'Grille de taux' },
] as const

// Enveloppe des écrans d'administration (spécifications 6.1) : garde d'accès
// et onglets Grades, Natures, Casernes, Grille de taux (un onglet = une
// adresse, donc le bouton « retour » fonctionne entre eux). On y accède depuis
// le profil (D-067) ; l'entrée « Profil » du menu y reste active.
//
// Garde : tant que le profil n'est pas lu, simple chargement (le message de
// refus ne « clignote » jamais pour un administrateur). Un utilisateur qui
// n'est pas administrateur voit « Accès réservé à l'administrateur ».
// Cette garde n'est qu'un confort : la protection est assurée par la base
// (RLS), qui refuse toute écriture du référentiel à un non-administrateur.
export function AdministrationLayout() {
  const profil = useProfil()
  const { pathname } = useLocation()

  if (profil.isPending || profil.isError) {
    return (
      <Page titre="Administration" large>
        <EtatLecture enChargement={profil.isPending} erreur={profil.isError} />
      </Page>
    )
  }

  if (!profil.data.estAdmin) {
    return (
      <Page titre="Administration">
        <MessageErreur message={MESSAGES.accesReserve} />
        <Button asChild variant="outline" className="self-start">
          <Link to={ADRESSES.activites}>Retour aux activités</Link>
        </Button>
      </Page>
    )
  }

  return (
    <Page titre="Administration" large>
      <SelecteurLiens
        libelle="Rubriques de l’administration"
        liens={ONGLETS.map((onglet) => ({ ...onglet, actif: pathname === onglet.adresse }))}
      />
      <Outlet />
    </Page>
  )
}
