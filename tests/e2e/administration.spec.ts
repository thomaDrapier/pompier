// Parcours de l'administration (J2 · étape 2.2, J3 · étape 3.9) : menu et
// garde d'accès, Grades, Natures (mode de calcul, D-054), Casernes (D-057),
// Grille de taux avec validation renforcée (D-055), natures archivées dans la
// saisie ; sur ordinateur et smartphone.
//
// Tests indépendants et parallélisables : chaque test crée ses propres comptes
// et son propre référentiel FICTIF, dont les libellés et les codes portent un
// suffixe unique, avec un ordre élevé (900 et plus) pour ne jamais devenir le
// « premier grade » ou la « première nature » d'un autre test. Aucun élément
// du seed n'est modifié. Tout est supprimé à la fin du test.
//
// Les coefficients sont communs à tous (un code de tarif ne porte pas de
// suffixe) : le test qui en écrit utilise une année du XIXe siècle propre à
// son projet Playwright (anneeCoefficientsDeTest), sans effet sur aucune
// activité, et la nettoie.

import { randomUUID } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import type { CompteTest } from '../helpers/comptes.ts'
import {
  anneeCoefficientsDeTest,
  creerCompteAdmin,
  creerCompteAvecGrade,
  nettoyerReferentiel,
  requeteSql,
  seConnecter,
  supprimerCoefficientsDeTest,
  supprimerCompte,
  verifierSansDefilementHorizontal,
} from './aides.ts'

let comptes: CompteTest[] = []
let suffixe: string
// Année des coefficients de test écrits par le test en cours (null : aucun).
let anneeCoefficients: number | null

test.beforeEach(() => {
  comptes = []
  suffixe = randomUUID().slice(0, 8)
  anneeCoefficients = null
})

test.afterEach(async () => {
  // Les comptes d'abord (cascade : activités, historiques, profils), puis le référentiel.
  for (const compte of comptes) await supprimerCompte(compte)
  await nettoyerReferentiel(suffixe)
  if (anneeCoefficients !== null) await supprimerCoefficientsDeTest(anneeCoefficients)
})

async function nouvelAdmin(): Promise<CompteTest> {
  const compte = await creerCompteAdmin('e2e-admin')
  comptes.push(compte)
  return compte
}

async function nouvelUtilisateur(): Promise<CompteTest> {
  const compte = await creerCompteAvecGrade('e2e-admin-user')
  comptes.push(compte)
  return compte
}

/** Ouvre une adresse protégée et se connecte : retour à l'adresse demandée. */
async function ouvrir(page: Page, adresse: string, compte: CompteTest): Promise<void> {
  await page.goto(adresse)
  await seConnecter(page, compte.email, compte.motDePasse)
}

function menu(page: Page) {
  return page.getByRole('navigation', { name: 'Menu principal' })
}

function ligne(page: Page, liste: string, texte: string) {
  return page.getByRole('list', { name: liste }).getByRole('listitem').filter({ hasText: texte })
}

/** Boîte de validation renforcée (D-055) et son champ « JE VALIDE ». */
function validationRenforcee(page: Page) {
  const boite = page.getByRole('alertdialog')
  return {
    boite,
    champ: boite.getByLabel('Tapez JE VALIDE pour confirmer'),
    valider: boite.getByRole('button', { name: 'Valider' }),
  }
}

/** Saisit « JE VALIDE » et valide. */
async function confirmerJeValide(page: Page): Promise<void> {
  const { champ, valider } = validationRenforcee(page)
  await champ.fill('JE VALIDE')
  await valider.click()
}

async function insererGrade(libelle: string): Promise<string> {
  const r = await requeteSql<{ id: string }>(
    `insert into public.grades (libelle, ordre) values ($1, 950) returning id`,
    [libelle],
  )
  return r.rows[0].id
}

async function insererNature(libelle: string, code: string): Promise<string> {
  const r = await requeteSql<{ id: string }>(
    `insert into public.activity_types (code, libelle, est_astreinte, ordre)
     values ($1, $2, false, 950) returning id`,
    [code, libelle],
  )
  return r.rows[0].id
}

async function insererActivite(userId: string, natureId: string): Promise<string> {
  const r = await requeteSql<{ id: string }>(
    `insert into public.activities (user_id, activity_type_id, debut, fin)
     values ($1, $2, '2026-06-10T08:00:00+02:00', '2026-06-10T10:00:00+02:00') returning id`,
    [userId, natureId],
  )
  return r.rows[0].id
}

test('a) un utilisateur non administrateur ne voit pas « Administration » et reçoit « Accès réservé »', async ({
  page,
}) => {
  const utilisateur = await nouvelUtilisateur()
  await ouvrir(page, '/activites', utilisateur)
  await expect(menu(page).getByRole('link', { name: 'Activités', exact: true })).toBeVisible()
  await expect(menu(page).getByRole('link', { name: 'Administration' })).toHaveCount(0)

  await page.goto('/admin/grades')
  await expect(page.getByText('Accès réservé à l’administrateur')).toBeVisible()
  // Rien du contenu de l'administration n'est affiché.
  await expect(page.getByRole('button', { name: 'Ajouter un grade' })).toHaveCount(0)

  await page.getByRole('link', { name: 'Retour aux activités' }).click()
  await expect(page).toHaveURL(/\/activites$/)
})

test('a) le compte administrateur fictif du seed voit « Administration »', async ({ page }) => {
  await page.goto('/activites')
  await seConnecter(page, 'admin@example.com', 'admin-spv-local')
  // Accès depuis le profil, et non plus depuis le menu (D-067).
  await menu(page).getByRole('link', { name: 'Profil' }).click()
  await page.getByRole('main').getByRole('link', { name: 'Administration' }).click()
  // /admin mène à l'onglet Grades.
  await expect(page).toHaveURL(/\/admin\/grades$/)
  await expect(page.getByRole('heading', { name: 'Administration' })).toBeVisible()
  // Les rubriques de l'administration tiennent dans la largeur de l'écran.
  await verifierSansDefilementHorizontal(page)
})

test('b) grades : ajouter, modifier, archiver, réactiver, supprimer ; doublon de libellé refusé', async ({
  page,
}) => {
  const admin = await nouvelAdmin()
  await ouvrir(page, '/admin', admin)
  await expect(page).toHaveURL(/\/admin\/grades$/)

  const libelle = `E2E Grade ${suffixe}`
  const libelleModifie = `E2E Autre ${suffixe}`

  // Ajouter.
  await page.getByRole('button', { name: 'Ajouter un grade' }).click()
  const ajout = page.getByRole('form', { name: 'Nouveau grade' })
  await ajout.getByLabel('Libellé').fill(`  ${libelle}  `)
  await ajout.getByLabel('Ordre').fill('951')
  await ajout.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page.getByText('Grade ajouté', { exact: true })).toBeVisible()
  await expect(ligne(page, 'Liste des grades', libelle)).toContainText('Ordre : 951')

  // Doublon : même libellé, casse différente.
  await page.getByRole('button', { name: 'Ajouter un grade' }).click()
  const doublon = page.getByRole('form', { name: 'Nouveau grade' })
  await doublon.getByLabel('Libellé').fill(libelle.toUpperCase())
  await doublon.getByLabel('Ordre').fill('952')
  await doublon.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(doublon.getByText('Un grade porte déjà ce libellé.')).toBeVisible()
  // La saisie est conservée.
  await expect(doublon.getByLabel('Libellé')).toHaveValue(libelle.toUpperCase())
  await doublon.getByRole('button', { name: 'Annuler' }).click()

  // Modifier.
  await ligne(page, 'Liste des grades', libelle).getByRole('button', { name: 'Modifier' }).click()
  const modification = page.getByRole('form', { name: 'Modifier le grade' })
  await expect(modification.getByLabel('Libellé')).toHaveValue(libelle)
  await modification.getByLabel('Libellé').fill(libelleModifie)
  await modification.getByLabel('Ordre').fill('953')
  await modification.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page.getByText('Grade modifié', { exact: true })).toBeVisible()
  const grade = ligne(page, 'Liste des grades', libelleModifie)
  await expect(grade).toContainText('Ordre : 953')

  // Archiver puis réactiver, sans confirmation.
  await grade.getByRole('button', { name: 'Archiver' }).click()
  await expect(grade).toContainText('Archivé')
  await expect(page.getByRole('alertdialog')).toHaveCount(0)
  await grade.getByRole('button', { name: 'Réactiver' }).click()
  await expect(grade.getByRole('button', { name: 'Archiver' })).toBeVisible()
  await expect(grade).not.toContainText('Archivé')

  // Supprimer, avec confirmation.
  await grade.getByRole('button', { name: 'Supprimer' }).click()
  const confirmation = page.getByRole('alertdialog')
  await expect(confirmation).toContainText('Supprimer ce grade ?')
  await confirmation.getByRole('button', { name: 'Supprimer' }).click()
  await expect(page.getByText('Grade supprimé', { exact: true })).toBeVisible()
  await expect(ligne(page, 'Liste des grades', libelleModifie)).toHaveCount(0)
})

test('c) la suppression d’un grade déjà utilisé est refusée', async ({ page }) => {
  const admin = await nouvelAdmin()
  const utilisateur = await nouvelUtilisateur()
  const libelle = `E2E Utilise ${suffixe}`
  const gradeId = await insererGrade(libelle)
  // Le grade n'est utilisé que par l'historique d'un autre utilisateur.
  await requeteSql(
    `insert into public.user_grade_history (user_id, grade_id, date_effet) values ($1, $2, '2026-08-01')`,
    [utilisateur.id, gradeId],
  )

  await ouvrir(page, '/admin/grades', admin)
  await ligne(page, 'Liste des grades', libelle).getByRole('button', { name: 'Supprimer' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Supprimer' }).click()

  await expect(page.getByText('Ce grade a déjà servi : archivez-le plutôt.')).toBeVisible()
  await expect(ligne(page, 'Liste des grades', libelle)).toHaveCount(1)
})

test('d) natures : code de tarif obligatoire, doublon de code refusé, mode de calcul grisé une fois la nature utilisée', async ({
  page,
}) => {
  const admin = await nouvelAdmin()
  const utilisateur = await nouvelUtilisateur()
  const libelle = `E2E Nature ${suffixe}`
  const code = `E2E-${suffixe}`
  const explication =
    'Cette nature a déjà été utilisée. Pour changer son mode de calcul, créez une nouvelle nature et archivez celle-ci.'

  await ouvrir(page, '/admin/natures', admin)

  // Ajout d'une nature à taux fixe : le code de tarif est obligatoire (D-054).
  await page.getByRole('button', { name: 'Ajouter une nature' }).click()
  const ajout = page.getByRole('form', { name: 'Nouvelle nature' })
  await ajout.getByLabel('Libellé').fill(libelle)
  await ajout.getByLabel('Code', { exact: true }).fill(code)
  await ajout.getByLabel('Ordre').fill('951')
  await ajout.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(ajout.getByText('Choisissez un code de tarif.')).toBeVisible()
  // Le champ n'est proposé qu'à une nature à taux fixe (A, B, C ou D).
  await expect(ajout.getByLabel('Code de tarif').locator('option')).toHaveText([
    'Choisir…',
    'A',
    'B',
    'C',
    'D',
  ])
  await ajout.getByLabel('Est une astreinte').check()
  await expect(ajout.getByLabel('Code de tarif')).toHaveCount(0)
  await ajout.getByLabel('Est une astreinte').uncheck()
  await ajout.getByLabel('Code de tarif').selectOption('D')
  await ajout.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page.getByText('Nature ajoutée', { exact: true })).toBeVisible()
  const nature = ligne(page, 'Liste des natures', libelle)
  await expect(nature).toContainText(`Code : ${code}`)
  // Le mode de calcul est affiché dans la liste (6.3).
  await expect(nature).toContainText('Taux fixe · D')

  // Doublon de code, casse différente.
  await page.getByRole('button', { name: 'Ajouter une nature' }).click()
  const doublon = page.getByRole('form', { name: 'Nouvelle nature' })
  await doublon.getByLabel('Libellé').fill(`E2E Autre ${suffixe}`)
  await doublon.getByLabel('Code', { exact: true }).fill(code.toLowerCase())
  await doublon.getByLabel('Ordre').fill('952')
  await doublon.getByLabel('Code de tarif').selectOption('A')
  await doublon.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(doublon.getByText('Une nature porte déjà ce code.')).toBeVisible()
  await doublon.getByRole('button', { name: 'Annuler' }).click()

  // Nature neuve : le mode de calcul est modifiable.
  await nature.getByRole('button', { name: 'Modifier' }).click()
  let modification = page.getByRole('form', { name: 'Modifier la nature' })
  await expect(modification.getByLabel('Est une astreinte')).toBeEnabled()
  await expect(modification.getByLabel('Code de tarif')).toBeEnabled()
  await expect(modification.getByLabel('Code de tarif')).toHaveValue('D')
  await expect(modification.getByText(explication)).toHaveCount(0)
  await modification.getByRole('button', { name: 'Annuler' }).click()

  // Une activité d'un AUTRE utilisateur utilise la nature : le mode de calcul
  // est grisé, avec une seule explication (D-022, D-050).
  const natureId = (
    await requeteSql<{ id: string }>(`select id from public.activity_types where code = $1`, [code])
  ).rows[0].id
  await insererActivite(utilisateur.id, natureId)

  await page.reload()
  await nature.getByRole('button', { name: 'Modifier' }).click()
  modification = page.getByRole('form', { name: 'Modifier la nature' })
  await expect(modification.getByLabel('Est une astreinte')).toBeDisabled()
  await expect(modification.getByLabel('Est une intervention')).toBeDisabled()
  await expect(modification.getByLabel('Code de tarif')).toBeDisabled()
  await expect(modification.getByLabel('Code de tarif')).toHaveValue('D')
  await expect(modification.getByText(explication)).toHaveCount(1)

  // Le libellé reste modifiable ; le code de tarif est conservé.
  await modification.getByLabel('Libellé').fill(`${libelle} bis`)
  await modification.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page.getByText('Nature modifiée', { exact: true })).toBeVisible()
  await expect(nature).toContainText('Taux fixe · D')

  // Nature à taux fixe sans code de tarif (antérieure à D-054) : signalée.
  await insererNature(`E2E Sans code ${suffixe}`, `E2E-SC-${suffixe}`)
  await page.reload()
  await expect(ligne(page, 'Liste des natures', `E2E Sans code ${suffixe}`)).toContainText(
    'Taux fixe · code de tarif manquant',
  )
})

test('e) grille de taux, tarifs de base : nouvelle ligne avec « JE VALIDE », correction, suppression', async ({
  page,
}) => {
  const admin = await nouvelAdmin()
  const libelle = `E2E Grade ${suffixe}`
  const gradeId = await insererGrade(libelle)
  // Onglet inconnu dans l'adresse : ignoré, « Tarifs de base » par défaut.
  await ouvrir(page, '/admin/taux?vue=inconnue', admin)

  const rubriques = page.getByRole('navigation', { name: 'Rubriques de l’administration' })
  await expect(rubriques.getByRole('link', { name: 'Grille de taux' })).toHaveAttribute(
    'aria-current',
    'page',
  )
  const vues = page.getByRole('navigation', { name: 'Onglets de la grille de taux' })
  await expect(vues.getByRole('link', { name: 'Tarifs de base' })).toHaveAttribute(
    'aria-current',
    'page',
  )
  const grades = page.getByRole('list', { name: 'Tarifs de base par grade' }).getByRole('link')
  // Grade du seed : tarif en vigueur et sa date d'effet (valeurs fictives).
  await expect(grades.filter({ hasText: 'Sapeur' })).toContainText('12,00 €/h depuis le 01/07/2026')
  const grade = grades.filter({ hasText: libelle })
  await expect(grade).toContainText('Aucun tarif')
  await verifierSansDefilementHorizontal(page)

  // Toucher le grade ouvre son historique ; l'adresse le conserve.
  await grade.click()
  await expect(page).toHaveURL(new RegExp(`/admin/taux\\?vue=tarifs&grade=${gradeId}$`))
  await expect(page.getByRole('heading', { name: libelle })).toBeVisible()
  await expect(page.getByText('Aucun tarif', { exact: true })).toBeVisible()

  // Nouvelle ligne, à une date passée.
  await page.getByRole('button', { name: 'Nouvelle ligne' }).click()
  const ajout = page.getByRole('form', { name: 'Nouvelle ligne' })
  await expect(ajout).toContainText(`Grade : ${libelle}`)
  await ajout.getByLabel('Montant (€/h)').fill('11,5')
  await ajout.getByLabel('Date d’effet').fill('2026-01-01')
  await ajout.getByRole('button', { name: 'Enregistrer' }).click()

  // Validation renforcée : récapitulatif, « Valider » inactif avant « JE VALIDE ».
  const { boite, champ, valider } = validationRenforcee(page)
  await expect(boite).toContainText('Nouveau tarif de base')
  await expect(boite).toContainText(libelle)
  await expect(boite).toContainText('Aucun tarif → 11,50 €/h')
  await expect(boite).toContainText('01/01/2026')
  await expect(boite).toContainText(
    'Les montants des activités à partir du 01/01/2026 seront recalculés.',
  )
  await expect(valider).toBeDisabled()
  await champ.fill('JE VALID')
  await expect(valider).toBeDisabled()
  // Sans distinction de casse.
  await champ.fill('je valide')
  await expect(valider).toBeEnabled()
  await verifierSansDefilementHorizontal(page)
  await valider.click()

  await expect(page.getByText('Tarif ajouté', { exact: true })).toBeVisible()
  const historique = page.getByRole('list', { name: 'Historique' }).getByRole('listitem')
  await expect(historique).toHaveCount(1)
  await expect(historique.first()).toContainText('11,50 €/h')
  await expect(historique.first()).toContainText('En vigueur')
  await expect(historique.first()).toContainText('Date d’effet : 01/01/2026')

  // Correction : « Annuler » dans la validation n'enregistre rien.
  await historique.first().getByRole('button', { name: 'Corriger' }).click()
  const correction = page.getByRole('form', { name: 'Corriger la ligne' })
  await expect(correction.getByLabel('Montant (€/h)')).toHaveValue('11,50')
  await correction.getByLabel('Montant (€/h)').fill('11,75')
  await correction.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(boite).toContainText('Corriger le tarif de base')
  await expect(boite).toContainText('11,50 €/h → 11,75 €/h')
  await champ.fill('JE VALIDE')
  await boite.getByRole('button', { name: 'Annuler' }).click()
  await expect(boite).toHaveCount(0)
  const montant = async () =>
    (
      await requeteSql<{ montant_horaire: string }>(
        `select montant_horaire from public.grade_base_rates where grade_id = $1`,
        [gradeId],
      )
    ).rows.map((r) => r.montant_horaire)
  expect(await montant()).toEqual(['11.50'])

  // La saisie est conservée ; à la réouverture, le champ « JE VALIDE » est vide.
  await correction.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(champ).toHaveValue('')
  await expect(valider).toBeDisabled()
  await confirmerJeValide(page)
  await expect(page.getByText('Tarif corrigé', { exact: true })).toBeVisible()
  await expect(historique.first()).toContainText('11,75 €/h')
  await expect.poll(montant).toEqual(['11.75'])

  // Suppression.
  await historique.first().getByRole('button', { name: 'Supprimer' }).click()
  await expect(boite).toContainText('Supprimer le tarif de base')
  await expect(boite).toContainText('11,75 €/h')
  await expect(boite).toContainText(
    'Les activités concernées reprendront la valeur précédente, ou passeront en « taux manquant ».',
  )
  await confirmerJeValide(page)
  await expect(page.getByText('Tarif supprimé', { exact: true })).toBeVisible()
  await expect(historique).toHaveCount(0)
  await expect.poll(montant).toEqual([])

  // Retour à la liste.
  await page.getByRole('link', { name: 'Retour à la liste' }).click()
  await expect(page).toHaveURL(/\/admin\/taux\?vue=tarifs$/)
  await expect(grade).toContainText('Aucun tarif')
})

test('f) grille de taux, coefficients : codes et descriptions, correction et suppression avec « JE VALIDE »', async ({
  page,
}) => {
  const admin = await nouvelAdmin()
  const annee = anneeCoefficientsDeTest(test.info().project.name)
  anneeCoefficients = annee
  // Reste éventuel d'une exécution interrompue, puis coefficient FICTIF du code D.
  await supprimerCoefficientsDeTest(annee)
  const coefficientId = (
    await requeteSql<{ id: string }>(
      `insert into public.tarif_coefficients (code, coefficient, date_effet)
       values ('D', 0.5, $1) returning id`,
      [`${annee}-01-01`],
    )
  ).rows[0].id
  const coefficient = async () =>
    (
      await requeteSql<{ coefficient: string }>(
        `select coefficient from public.tarif_coefficients where id = $1`,
        [coefficientId],
      )
    ).rows.map((r) => r.coefficient)

  await ouvrir(page, '/admin/taux?vue=coefficients', admin)
  const vues = page.getByRole('navigation', { name: 'Onglets de la grille de taux' })
  await expect(vues.getByRole('link', { name: 'Coefficients' })).toHaveAttribute(
    'aria-current',
    'page',
  )

  // Une ligne par code, dans l'ordre, avec sa description (6.4) ;
  // coefficients du seed (fictifs) sans zéros inutiles.
  const codes = page.getByRole('list', { name: 'Coefficients par code de tarif' }).getByRole('link')
  await expect(codes).toHaveCount(5)
  await expect(codes.nth(0)).toContainText(
    'Interventions de jour (7 h – 22 h), jour ordinaire ; natures à taux fixe de code A',
  )
  await expect(codes.nth(1)).toContainText('Interventions de nuit (22 h – 7 h)')
  await expect(codes.nth(2)).toContainText('Interventions de jour, dimanche et jours fériés')
  await expect(codes.nth(3)).toContainText('Natures à taux fixe de code D')
  await expect(codes.nth(3)).toContainText('0,75 depuis le 01/01/2025')
  await expect(codes.nth(4)).toContainText('Astreintes (durée nette)')
  await expect(codes.nth(4)).toContainText('0,09 depuis le 01/01/2025')
  await verifierSansDefilementHorizontal(page)

  // Historique du code D.
  await codes.nth(3).click()
  await expect(page).toHaveURL(/\/admin\/taux\?vue=coefficients&code=D$/)
  const ligneTest = page
    .getByRole('list', { name: 'Historique' })
    .getByRole('listitem')
    .filter({ hasText: `Date d’effet : 01/01/${annee}` })
  await expect(ligneTest).toContainText('0,5')
  await expect(ligneTest).toContainText('Passé')

  // Correction : 0,5 → 0,525.
  await ligneTest.getByRole('button', { name: 'Corriger' }).click()
  const correction = page.getByRole('form', { name: 'Corriger la ligne' })
  await expect(correction).toContainText('Code : D')
  await expect(correction.getByLabel('Coefficient')).toHaveValue('0,5')
  await correction.getByLabel('Coefficient').fill('0,525')
  await correction.getByRole('button', { name: 'Enregistrer' }).click()
  const { boite, valider } = validationRenforcee(page)
  await expect(boite).toContainText('Corriger le coefficient')
  await expect(boite).toContainText('0,5 → 0,525')
  await expect(boite).toContainText(
    `Les montants des activités à partir du 01/01/${annee} seront recalculés.`,
  )
  await expect(valider).toBeDisabled()
  await confirmerJeValide(page)
  await expect(page.getByText('Coefficient corrigé', { exact: true })).toBeVisible()
  await expect(ligneTest).toContainText('0,525')
  await expect.poll(coefficient).toEqual(['0.5250'])

  // Suppression.
  await ligneTest.getByRole('button', { name: 'Supprimer' }).click()
  await expect(boite).toContainText('Supprimer le coefficient')
  await expect(boite).toContainText('0,525')
  await confirmerJeValide(page)
  await expect(page.getByText('Coefficient supprimé', { exact: true })).toBeVisible()
  await expect(ligneTest).toHaveCount(0)
  await expect.poll(coefficient).toEqual([])
})

test('g) casernes : ajouter, doublon refusé, archiver, suppression refusée si rattachée à un profil', async ({
  page,
}) => {
  const admin = await nouvelAdmin()
  const utilisateur = await nouvelUtilisateur()
  const libelle = `E2E Caserne ${suffixe}`
  const libelleLibre = `E2E Libre ${suffixe}`

  await ouvrir(page, '/admin/casernes', admin)
  const rubriques = page.getByRole('navigation', { name: 'Rubriques de l’administration' })
  await expect(rubriques.getByRole('link', { name: 'Casernes' })).toHaveAttribute(
    'aria-current',
    'page',
  )

  // Ajouter deux casernes.
  for (const [texte, ordre] of [
    [libelle, '951'],
    [libelleLibre, '952'],
  ]) {
    await page.getByRole('button', { name: 'Ajouter une caserne' }).click()
    const ajout = page.getByRole('form', { name: 'Nouvelle caserne' })
    await ajout.getByLabel('Libellé').fill(texte)
    await ajout.getByLabel('Ordre').fill(ordre)
    await ajout.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(ligne(page, 'Liste des casernes', texte)).toContainText(`Ordre : ${ordre}`)
  }
  await expect(page.getByText('Caserne ajoutée', { exact: true })).toBeVisible()

  // Doublon : même libellé, casse différente.
  await page.getByRole('button', { name: 'Ajouter une caserne' }).click()
  const doublon = page.getByRole('form', { name: 'Nouvelle caserne' })
  await doublon.getByLabel('Libellé').fill(libelle.toUpperCase())
  await doublon.getByLabel('Ordre').fill('953')
  await doublon.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(doublon.getByText('Une caserne porte déjà ce libellé.')).toBeVisible()
  await doublon.getByRole('button', { name: 'Annuler' }).click()

  // Archiver, sans confirmation.
  const caserne = ligne(page, 'Liste des casernes', libelle)
  await caserne.getByRole('button', { name: 'Archiver' }).click()
  await expect(caserne).toContainText('Archivée')
  await expect(page.getByRole('alertdialog')).toHaveCount(0)

  // Rattachée au profil d'un utilisateur : la suppression est refusée.
  await requeteSql(
    `update public.profiles set caserne_id = (select id from public.casernes where libelle = $2)
     where id = $1`,
    [utilisateur.id, libelle],
  )
  await caserne.getByRole('button', { name: 'Supprimer' }).click()
  const confirmation = page.getByRole('alertdialog')
  await expect(confirmation).toContainText('Supprimer cette caserne ?')
  await confirmation.getByRole('button', { name: 'Supprimer' }).click()
  await expect(page.getByText('Cette caserne a déjà servi : archivez-la plutôt.')).toBeVisible()
  await expect(caserne).toHaveCount(1)

  // Jamais utilisée : la suppression aboutit.
  await ligne(page, 'Liste des casernes', libelleLibre).getByRole('button', { name: 'Supprimer' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Supprimer' }).click()
  await expect(page.getByText('Caserne supprimée', { exact: true })).toBeVisible()
  await expect(ligne(page, 'Liste des casernes', libelleLibre)).toHaveCount(0)
  await verifierSansDefilementHorizontal(page)
})

test('h) une nature archivée est absente de la création, conservée en modification', async ({
  page,
}) => {
  const utilisateur = await nouvelUtilisateur()
  const libelle = `E2E Archivee ${suffixe}`
  const natureId = await insererNature(libelle, `E2E-A-${suffixe}`)
  const activiteId = await insererActivite(utilisateur.id, natureId)
  await requeteSql(`update public.activity_types set actif = false where id = $1`, [natureId])

  await ouvrir(page, '/activites/nouvelle', utilisateur)
  await expect(page.getByRole('heading', { name: 'Nouvelle activité' })).toBeVisible()
  const nature = page.getByLabel('Nature')
  await expect(nature.locator('option', { hasText: /^Intervention$/ })).toHaveCount(1)
  await expect(nature.locator('option', { hasText: libelle })).toHaveCount(0)

  await page.goto(`/activites/${activiteId}`)
  await expect(page.getByRole('heading', { name: 'Modifier l’activité' })).toBeVisible()
  await expect(nature).toHaveValue(natureId)
  await expect(nature.locator('option:checked')).toHaveText(`${libelle} (Archivée)`)

  // L'activité s'enregistre en gardant sa nature archivée.
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page.getByText('Activité enregistrée')).toBeVisible()
  const relue = await requeteSql<{ activity_type_id: string }>(
    `select activity_type_id from public.activities where id = $1`,
    [activiteId],
  )
  expect(relue.rows[0].activity_type_id).toBe(natureId)
})
