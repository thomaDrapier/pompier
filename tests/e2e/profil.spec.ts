// Parcours de l'écran Profil (J3 · étape 3.9 ; spécifications des écrans
// v1.4, section 5 ; D-056, D-057), sur ordinateur et smartphone : identité et
// caserne, grade actuel (changer de grade, corriger), taux d'indemnisation,
// compte ; ancienne adresse /parametres.
//
// Chaque test crée ses propres comptes fictifs ; aucun test ne lit ni ne
// modifie le profil ou l'historique d'un autre utilisateur. Les grades, tarifs
// et casernes utilisés sont ceux du seed (FICTIFS) : Sapeur (tarif de base de
// 10,00 €/h, puis 12,00 €/h depuis le 01/07/2026), Caporal (13,00 €/h depuis
// le 01/07/2026) ; Caserne Alpha et Caserne Bravo (actives), Caserne Charlie
// (archivée).

import { randomUUID } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { creerCompte, type CompteTest } from '../helpers/comptes.ts'
import {
  creerCompteAvecGrade,
  dateDuJourParis,
  jourFrancais,
  lienDeReinitialisation,
  nettoyerReferentiel,
  requeteSql,
  seConnecter,
  supprimerCompte,
  verifierSansDefilementHorizontal,
} from './aides.ts'

let comptes: CompteTest[] = []
let suffixe: string

test.beforeEach(() => {
  comptes = []
  suffixe = randomUUID().slice(0, 8)
})

test.afterEach(async () => {
  for (const compte of comptes) await supprimerCompte(compte)
  await nettoyerReferentiel(suffixe)
})

async function compteSansGrade(): Promise<CompteTest> {
  const compte = await creerCompte('e2e-profil')
  comptes.push(compte)
  return compte
}

/** Compte avec le grade « Sapeur » du seed depuis le 01/01/2025. */
async function compteSapeur(): Promise<CompteTest> {
  const compte = await creerCompteAvecGrade('e2e-profil')
  comptes.push(compte)
  return compte
}

async function ouvrirProfil(page: Page, compte: CompteTest): Promise<void> {
  await page.goto('/profil')
  await seConnecter(page, compte.email, compte.motDePasse)
  await expect(page.getByRole('heading', { name: 'Profil', exact: true })).toBeVisible()
}

function identite(page: Page) {
  return page.getByRole('region', { name: 'Identité' })
}

function monGrade(page: Page) {
  return page.getByRole('region', { name: 'Mon grade' })
}

function tauxIndemnisation(page: Page) {
  return page.getByRole('region', { name: 'Taux d’indemnisation' })
}

/** Nombre de lignes de l'historique de grades d'un compte (lu en base). */
async function lignesHistorique(compte: CompteTest): Promise<number> {
  const r = await requeteSql(`select 1 from public.user_grade_history where user_id = $1`, [
    compte.id,
  ])
  return r.rowCount ?? 0
}

test('a) compléter son profil : champs obligatoires, casernes actives, profil enregistré', async ({
  page,
}) => {
  const compte = await compteSansGrade()
  await ouvrirProfil(page, compte)

  const section = identite(page)
  await expect(section.getByText('Complétez votre profil.')).toBeVisible()
  await expect(section).toContainText('Non renseigné')
  // Adresse e-mail en lecture seule.
  await expect(section).toContainText(compte.email)

  await section.getByRole('button', { name: 'Modifier' }).click()
  const formulaire = page.getByRole('form', { name: 'Modifier mon profil' })
  await expect(formulaire.getByRole('textbox')).toHaveCount(2)

  // Champs vides : chacun est signalé.
  await formulaire.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(formulaire.getByText('Ce champ est obligatoire.')).toHaveCount(3)

  // Seules les casernes actives sont proposées.
  const caserne = formulaire.getByLabel('Caserne')
  await expect(caserne.locator('option', { hasText: 'Caserne Alpha' })).toHaveCount(1)
  await expect(caserne.locator('option', { hasText: 'Caserne Bravo' })).toHaveCount(1)
  await expect(caserne.locator('option', { hasText: 'Caserne Charlie' })).toHaveCount(0)

  // 100 caractères au plus.
  await formulaire.getByLabel('Prénom', { exact: true }).fill('x'.repeat(101))
  await formulaire.getByLabel('Nom', { exact: true }).fill('  Exemple  ')
  await caserne.selectOption({ label: 'Caserne Bravo' })
  await formulaire.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(
    formulaire.getByText('Ce champ ne doit pas dépasser 100 caractères.'),
  ).toBeVisible()

  await formulaire.getByLabel('Prénom', { exact: true }).fill('  Camille  ')
  await formulaire.getByRole('button', { name: 'Enregistrer' }).click()

  await expect(page.getByText('Profil enregistré', { exact: true })).toBeVisible()
  await expect(section.getByText('Complétez votre profil.')).toHaveCount(0)
  await expect(section).toContainText('Camille')
  await expect(section).toContainText('Exemple')
  await expect(section).toContainText('Caserne Bravo')
  // Espaces de début et de fin retirés.
  const enBase = await requeteSql<{ prenom: string; nom: string }>(
    `select prenom, nom from public.profiles where id = $1`,
    [compte.id],
  )
  expect(enBase.rows[0]).toEqual({ prenom: 'Camille', nom: 'Exemple' })
})

test('b) une caserne archivée déjà choisie reste affichée, signalée, et peut être conservée', async ({
  page,
}) => {
  const compte = await compteSansGrade()
  await requeteSql(
    `update public.profiles
     set prenom = 'Camille', nom = 'Exemple',
         caserne_id = (select id from public.casernes where libelle = 'Caserne Charlie')
     where id = $1`,
    [compte.id],
  )
  await ouvrirProfil(page, compte)

  const section = identite(page)
  await expect(section).toContainText('Caserne Charlie')
  await expect(section).toContainText('Archivée')
  await expect(section.getByText('Complétez votre profil.')).toHaveCount(0)

  await section.getByRole('button', { name: 'Modifier' }).click()
  const formulaire = page.getByRole('form', { name: 'Modifier mon profil' })
  await expect(formulaire.getByLabel('Caserne').locator('option:checked')).toHaveText(
    'Caserne Charlie (Archivée)',
  )
  await formulaire.getByLabel('Nom', { exact: true }).fill('Exemple bis')
  await formulaire.getByRole('button', { name: 'Enregistrer' }).click()

  await expect(page.getByText('Profil enregistré', { exact: true })).toBeVisible()
  await expect(section).toContainText('Exemple bis')
  await expect(section).toContainText('Caserne Charlie')
})

test('c) changer de grade à une date passée : contrôle de date, confirmation, nouveau taux', async ({
  page,
}) => {
  const compte = await compteSapeur()
  await ouvrirProfil(page, compte)

  const grade = monGrade(page)
  await expect(grade).toContainText('Sapeur depuis le 01/01/2025')
  await expect(tauxIndemnisation(page)).toHaveText('Taux d’indemnisation : 12,00 €/h')

  await grade.getByRole('button', { name: 'Changer de grade' }).click()
  const formulaire = page.getByRole('form', { name: 'Changer de grade' })
  // Date du jour proposée.
  await expect(formulaire.getByLabel('Date d’effet')).toHaveValue(dateDuJourParis())
  await formulaire.getByLabel('Grade').selectOption({ label: 'Caporal' })

  // La date doit être postérieure à celle du dernier changement.
  await formulaire.getByLabel('Date d’effet').fill('2025-01-01')
  await formulaire.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(formulaire.getByText('La date doit être postérieure au 01/01/2025.')).toBeVisible()

  // Date passée : confirmation (D-021).
  await formulaire.getByLabel('Date d’effet').fill('2026-03-01')
  await formulaire.getByRole('button', { name: 'Enregistrer' }).click()
  const confirmation = page.getByRole('alertdialog')
  await expect(confirmation).toContainText(
    'Les montants de vos activités à partir du 01/03/2026 seront recalculés.',
  )
  await confirmation.getByRole('button', { name: 'Confirmer' }).click()

  await expect(page.getByText('Grade enregistré', { exact: true })).toBeVisible()
  await expect(grade).toContainText('Caporal depuis le 01/03/2026')
  // Un seul grade affiché : l'historique n'est pas montré, mais conservé en base.
  await expect(grade).not.toContainText('Sapeur')
  expect(await lignesHistorique(compte)).toBe(2)

  // Nouveau taux : tarif de base du Caporal en vigueur aujourd'hui.
  await expect(tauxIndemnisation(page)).toHaveText('Taux d’indemnisation : 13,00 €/h')
  // Aucun coefficient ni taux par type d'activité (D-057).
  await expect(page.getByRole('main')).not.toContainText(/coefficient/i)
  await verifierSansDefilementHorizontal(page)
})

test('d) un changement de grade à une date future est programmé, sans confirmation', async ({
  page,
}) => {
  const compte = await compteSapeur()
  await ouvrirProfil(page, compte)
  const futur = `${Number(dateDuJourParis().slice(0, 4)) + 1}-01-01`

  const grade = monGrade(page)
  await grade.getByRole('button', { name: 'Changer de grade' }).click()
  const formulaire = page.getByRole('form', { name: 'Changer de grade' })
  await formulaire.getByLabel('Grade').selectOption({ label: 'Caporal' })
  await formulaire.getByLabel('Date d’effet').fill(futur)
  await formulaire.getByRole('button', { name: 'Enregistrer' }).click()

  await expect(page.getByText('Grade enregistré', { exact: true })).toBeVisible()
  await expect(page.getByRole('alertdialog')).toHaveCount(0)
  await expect(grade).toContainText('Sapeur depuis le 01/01/2025')
  await expect(grade).toContainText(`Caporal à partir du ${jourFrancais(futur)}`)
  // Le taux reste celui du grade actuel.
  await expect(tauxIndemnisation(page)).toHaveText('Taux d’indemnisation : 12,00 €/h')
})

test('e) corriger le dernier changement : avertissement, confirmation, grade corrigé', async ({
  page,
}) => {
  const compte = await compteSapeur()
  await ouvrirProfil(page, compte)

  const grade = monGrade(page)
  await grade.getByRole('button', { name: 'Corriger' }).click()
  const formulaire = page.getByRole('form', { name: 'Corriger mon grade' })
  await expect(formulaire).toContainText(
    'N’utilisez cette option que si vous vous êtes trompé en saisissant votre grade. Pour une promotion, utilisez « Changer de grade ».',
  )
  // Grade et date d'effet du dernier changement, modifiables.
  await expect(formulaire.getByLabel('Grade').locator('option:checked')).toHaveText('Sapeur')
  await expect(formulaire.getByLabel('Date d’effet')).toHaveValue('2025-01-01')
  await formulaire.getByLabel('Grade').selectOption({ label: 'Caporal' })
  await formulaire.getByLabel('Date d’effet').fill('2025-02-01')
  await formulaire.getByRole('button', { name: 'Enregistrer' }).click()

  // Deux dates passées : la plus ancienne est citée (D-021).
  const confirmation = page.getByRole('alertdialog')
  await expect(confirmation).toContainText(
    'Les montants de vos activités à partir du 01/01/2025 seront recalculés.',
  )
  await confirmation.getByRole('button', { name: 'Confirmer' }).click()

  await expect(page.getByText('Grade corrigé', { exact: true })).toBeVisible()
  await expect(grade).toContainText('Caporal depuis le 01/02/2025')
  await expect(tauxIndemnisation(page)).toHaveText('Taux d’indemnisation : 13,00 €/h')
  // La ligne est corrigée : aucune n'est ajoutée.
  expect(await lignesHistorique(compte)).toBe(1)
})

test('f) sans grade : message, « Non disponible », puis « Renseigner mon grade » à la date du jour', async ({
  page,
}) => {
  const compte = await compteSansGrade()
  await ouvrirProfil(page, compte)

  const grade = monGrade(page)
  await expect(grade).toContainText(
    'Aucun grade renseigné : vos montants ne peuvent pas être calculés.',
  )
  await expect(grade.getByRole('button', { name: 'Corriger' })).toHaveCount(0)
  await expect(tauxIndemnisation(page)).toHaveText('Taux d’indemnisation : Non disponible')

  await grade.getByRole('button', { name: 'Renseigner mon grade' }).click()
  const formulaire = page.getByRole('form', { name: 'Renseigner mon grade' })
  const aujourdhui = dateDuJourParis()
  await expect(formulaire.getByLabel('Date d’effet')).toHaveValue(aujourdhui)
  await formulaire.getByLabel('Grade').selectOption({ label: 'Sapeur' })
  await formulaire.getByRole('button', { name: 'Enregistrer' }).click()

  // La date du jour est « passée » : confirmation (D-021).
  const confirmation = page.getByRole('alertdialog')
  await expect(confirmation).toContainText(
    `Les montants de vos activités à partir du ${jourFrancais(aujourdhui)} seront recalculés.`,
  )
  await confirmation.getByRole('button', { name: 'Confirmer' }).click()

  await expect(page.getByText('Grade enregistré', { exact: true })).toBeVisible()
  await expect(grade).toContainText(`Sapeur depuis le ${jourFrancais(aujourdhui)}`)
  await expect(tauxIndemnisation(page)).toHaveText('Taux d’indemnisation : 12,00 €/h')
})

test('g) une activité en « taux manquant » prend un montant après la saisie d’un grade passé', async ({
  page,
}) => {
  const compte = await compteSansGrade()
  // Intervention VSAV de 2 h le 10/06/2026, saisie avant tout grade.
  await requeteSql(
    `insert into public.activities (user_id, activity_type_id, debut, fin)
     select $1, t.id, '2026-06-10T08:00:00+02:00', '2026-06-10T10:00:00+02:00'
     from public.activity_types t where t.code = 'VSAV'`,
    [compte.id],
  )

  await page.goto('/activites?mois=2026-06')
  await seConnecter(page, compte.email, compte.motDePasse)
  const ligne = page.getByRole('list', { name: 'Activités du mois' }).getByRole('link')
  await expect(ligne).toContainText('Taux manquant')

  // Grade Sapeur au 01/01/2026, depuis le menu « Profil ».
  await page
    .getByRole('navigation', { name: 'Menu principal' })
    .getByRole('link', { name: 'Profil' })
    .click()
  await monGrade(page).getByRole('button', { name: 'Renseigner mon grade' }).click()
  const formulaire = page.getByRole('form', { name: 'Renseigner mon grade' })
  await formulaire.getByLabel('Grade').selectOption({ label: 'Sapeur' })
  await formulaire.getByLabel('Date d’effet').fill('2026-01-01')
  await formulaire.getByRole('button', { name: 'Enregistrer' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Confirmer' }).click()
  await expect(page.getByText('Grade enregistré', { exact: true })).toBeVisible()

  // Retour à la liste : le montant est recalculé sans recharger la page.
  await page.goBack()
  await expect(page).toHaveURL(/\/activites\?mois=2026-06$/)
  // Mercredi 10/06/2026, 2 h de jour au tarif A : 2 × 10,00 €.
  await expect(ligne).toContainText('20,00 €')
  await expect(ligne).not.toContainText('Taux manquant')
})

test('h) un grade archivé par l’administrateur du seed n’est plus proposé', async ({
  page,
  browser,
}) => {
  const libelle = `E2E Archive ${suffixe}`
  await requeteSql(`insert into public.grades (libelle, ordre) values ($1, 960)`, [libelle])
  const compte = await compteSansGrade()
  await ouvrirProfil(page, compte)

  // Avant l'archivage, le grade est proposé.
  await monGrade(page).getByRole('button', { name: 'Renseigner mon grade' }).click()
  const choix = page.getByRole('form', { name: 'Renseigner mon grade' }).getByLabel('Grade')
  await expect(choix.locator('option', { hasText: libelle })).toHaveCount(1)

  // L'administrateur du seed l'archive, dans son propre navigateur.
  const baseURL = test.info().project.use.baseURL
  const contexteAdmin = await browser.newContext({ baseURL, locale: 'fr-FR', timezoneId: 'Europe/Paris' })
  try {
    const admin = await contexteAdmin.newPage()
    await admin.goto('/admin/grades')
    await seConnecter(admin, 'admin@example.com', 'admin-spv-local')
    const ligne = admin
      .getByRole('list', { name: 'Liste des grades' })
      .getByRole('listitem')
      .filter({ hasText: libelle })
    await ligne.getByRole('button', { name: 'Archiver' }).click()
    await expect(ligne).toContainText('Archivé')
  } finally {
    await contexteAdmin.close()
  }

  // Après rechargement, le grade archivé n'est plus proposé.
  await page.reload()
  await monGrade(page).getByRole('button', { name: 'Renseigner mon grade' }).click()
  await expect(choix.locator('option', { hasText: 'Sapeur' })).toHaveCount(1)
  await expect(choix.locator('option', { hasText: libelle })).toHaveCount(0)
})

test('i) « Changer le mot de passe » envoie le lien de réinitialisation par e-mail', async ({
  page,
}) => {
  const compte = await compteSansGrade()
  await ouvrirProfil(page, compte)

  const sectionCompte = page.getByRole('region', { name: 'Compte' })
  await sectionCompte.getByRole('button', { name: 'Changer le mot de passe' }).click()
  await expect(
    page.getByText('Un lien de réinitialisation vous a été envoyé par e-mail.'),
  ).toBeVisible()

  const lien = await lienDeReinitialisation(compte.email)
  expect(lien).toMatch(/\/auth\/v1\/verify\?/)
})

test('j) menu « Profil » ; /parametres renvoie vers /profil ; version ; déconnexion', async ({
  page,
}) => {
  const compte = await compteSansGrade()
  await page.goto('/activites')
  await seConnecter(page, compte.email, compte.motDePasse)

  const menu = page.getByRole('navigation', { name: 'Menu principal' })
  await menu.getByRole('link', { name: 'Profil' }).click()
  await expect(page).toHaveURL(/\/profil$/)
  await expect(page.getByRole('heading', { name: 'Profil', exact: true })).toBeVisible()
  await expect(menu.getByRole('link', { name: 'Administration' })).toHaveCount(0)
  // Version de l'application, en bas de l'écran.
  await expect(page.getByText(/^Version \d+\.\d+\.\d+/)).toBeVisible()

  // L'ancienne adresse renvoie vers le profil.
  await page.goto('/parametres')
  await expect(page).toHaveURL(/\/profil$/)
  await expect(page.getByRole('heading', { name: 'Profil', exact: true })).toBeVisible()
  await verifierSansDefilementHorizontal(page)

  // « Exporter mes données » arrivera au J4 : rien n'est affiché.
  await expect(page.getByText('Exporter mes données')).toHaveCount(0)

  await page.getByRole('region', { name: 'Compte' }).getByRole('button', { name: 'Se déconnecter' }).click()
  await expect(page.getByRole('heading', { name: 'Connexion' })).toBeVisible()
})
