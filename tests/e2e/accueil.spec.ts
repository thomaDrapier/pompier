// Parcours de l'Accueil et de la liste des activités (J3 · étape 3.2), sur
// ordinateur et smartphone.
//
// Chaque test crée son propre compte fictif (grade « Sapeur » du seed depuis le
// 01/01/2025) et ses activités, dans le mois en cours (heure de Paris), par SQL.
// Tarif de base FICTIF du seed pour un Sapeur depuis le 01/07/2026 : 12,00 €/h ;
// coefficients du règlement (D-041) : tarif A 12,00 €/h, B 24,00 €/h,
// D 9,00 €/h, astreinte 1,08 €/h. Les interventions de jour sont placées un
// jour ordinaire (tarif A), quel que soit le mois en cours.

import { randomUUID } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { creerCompte, type CompteTest } from '../helpers/comptes.ts'
import {
  creerCompteAvecGrade,
  insererActivite as activite,
  jourDuMois,
  jourOrdinaireDuMois,
  lendemain,
  numeroDuJour,
  nettoyerReferentiel,
  requeteSql,
  seConnecter,
  supprimerCompte,
  veilleDuMois,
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

async function compteSapeur(): Promise<CompteTest> {
  const compte = await creerCompteAvecGrade('e2e-accueil')
  comptes.push(compte)
  return compte
}

/** Deux jours ordinaires distincts du mois en cours, à partir du 12. */
function joursOrdinaires(): [string, string] {
  const premier = jourOrdinaireDuMois(12)
  return [premier, jourOrdinaireDuMois(numeroDuJour(premier) + 1)]
}

/**
 * Mois de référence : astreinte du 10 au 11 (14 h) avec une intervention VSAV
 * de nuit de 1 h 30 pendant (tarif B), une VSAV de 1 h et une FPT de 2 h de
 * jour (tarif A), une manœuvre de 2 h (code D).
 * Astreinte nette 12 h 30 → 13,50 € ; interventions 36,00 + 12,00 + 24,00 =
 * 72,00 € ; manœuvre 18,00 € ; total 103,50 €.
 */
async function moisDeReference(compte: CompteTest): Promise<void> {
  const [jour1, jour2] = joursOrdinaires()
  await activite(compte, 'AST', jourDuMois(10), '18:00', jourDuMois(11), '08:00')
  await activite(compte, 'VSAV', jourDuMois(10), '23:00', jourDuMois(11), '00:30')
  await activite(compte, 'VSAV', jour1, '10:00', jour1, '11:00')
  await activite(compte, 'FPT', jour2, '10:00', jour2, '12:00')
  await activite(compte, 'MAN', jourDuMois(14), '08:00', jourDuMois(14), '10:00')
}

function synthese(page: Page) {
  return page.getByRole('region', { name: 'Synthèse du mois' })
}

test('a) arrivée sur l’accueil ; racine et adresse inconnue y renvoient ; adresse demandée conservée', async ({
  page,
}) => {
  const compte = await compteSapeur()
  await page.goto('/')
  await seConnecter(page, compte.email, compte.motDePasse)
  await expect(page).toHaveURL(/\/accueil$/)
  await expect(page.getByRole('heading', { name: 'Accueil', exact: true })).toBeVisible()

  await page.goto('/')
  await expect(page).toHaveURL(/\/accueil$/)
  await page.goto('/adresse-inconnue')
  await expect(page).toHaveURL(/\/accueil$/)

  // Déconnecté, une adresse demandée reste prioritaire après la connexion.
  await page.getByRole('button', { name: 'Se déconnecter' }).click()
  await page.goto('/parametres')
  await seConnecter(page, compte.email, compte.motDePasse)
  await expect(page).toHaveURL(/\/parametres$/)

  // Le menu commence par « Accueil ».
  const menu = page.getByRole('navigation', { name: 'Menu principal' }).getByRole('link')
  await expect(menu.first()).toHaveText('Accueil')
  await verifierSansDefilementHorizontal(page)
})

test('b) accueil : astreinte nette, interventions et rémunération, détails dépliables', async ({
  page,
}) => {
  const compte = await compteSapeur()
  await moisDeReference(compte)
  await page.goto('/accueil')
  await seConnecter(page, compte.email, compte.motDePasse)

  const bloc = synthese(page)
  await expect(bloc).toContainText('Astreinte nette12 h 30')

  // Interventions : 3, dépliable par nature.
  const interventions = bloc.getByRole('button', { name: /^Interventions 3$/ })
  await expect(interventions).toHaveAttribute('aria-expanded', 'false')
  await interventions.click()
  await expect(interventions).toHaveAttribute('aria-expanded', 'true')
  await expect(bloc).toContainText('Intervention VSAV2')
  await expect(bloc).toContainText('Intervention FPT1')

  // Rémunération : 103,50 €, dépliable par catégorie puis par nature.
  const remuneration = bloc.getByRole('button', { name: /^Rémunération 103,50 €$/ })
  await remuneration.click()
  await expect(bloc.getByRole('button', { name: /^Astreintes 13,50 €$/ })).toBeVisible()
  await expect(bloc.getByRole('button', { name: /^Autres activités 18,00 €$/ })).toBeVisible()
  const categorieInterventions = bloc.getByRole('button', { name: /^Interventions 72,00 €$/ })
  await categorieInterventions.click()
  await expect(bloc).toContainText('Intervention VSAV · 2 activités48,00 €')
  await expect(bloc).toContainText('Intervention FPT · 1 activité24,00 €')

  // Un second toucher replie le détail.
  await categorieInterventions.click()
  await expect(bloc).not.toContainText('Intervention FPT · 1 activité')

  await expect(page.getByText('Aucune activité ce mois-ci.')).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Nouvelle activité' })).toBeVisible()
})

test('c) une intervention en « taux manquant » est comptée et signalée, son montant exclu', async ({
  page,
}) => {
  const compte = await compteSapeur()
  // Une intervention n'est en « taux manquant » que sans tarif de base (ou
  // sans coefficient) : à partir du second jour, le compte passe à un grade
  // FICTIF sans tarif de base (D-040).
  const [jour1, jour2] = joursOrdinaires()
  await requeteSql(
    `with g as (insert into public.grades (libelle, ordre) values ($2, 950) returning id)
     insert into public.user_grade_history (user_id, grade_id, date_effet)
     select $1, g.id, $3::date from g`,
    [compte.id, `E2E Sans tarif ${suffixe}`, jour2],
  )
  await activite(compte, 'VSAV', jour1, '10:00', jour1, '11:00')
  await activite(compte, 'VSAV', jour2, '10:00', jour2, '11:00')

  await page.goto('/accueil')
  await seConnecter(page, compte.email, compte.motDePasse)

  const bloc = synthese(page)
  const interventions = bloc.getByRole('button', { name: /^Interventions 2 \(dont 1 en anomalie\)$/ })
  await expect(interventions).toBeVisible()
  // Le chiffre est mis en évidence comme une anomalie.
  await expect(interventions.locator('.text-destructive').first()).toBeVisible()
  await expect(page.getByRole('alert')).toHaveText('1 activité non comptée : taux manquant (1)')
  // Seule la première intervention est rémunérée : 1 h au tarif A.
  await expect(bloc.getByRole('button', { name: /^Rémunération 12,00 €$/ })).toBeVisible()
})

test('d) astreinte à cheval sur deux mois : part du mois seulement, mention affichée', async ({
  page,
}) => {
  const compte = await compteSapeur()
  const veille = veilleDuMois()
  await activite(compte, 'AST', veille, '18:00', lendemain(veille), '08:00')

  await page.goto('/accueil')
  await seConnecter(page, compte.email, compte.motDePasse)

  // 8 h dans le mois en cours (6 h dans le mois précédent).
  await expect(synthese(page)).toContainText('Astreinte nette8 h 00')
  await expect(
    page.getByText(
      '1 astreinte à cheval sur deux mois : heures réparties, montant compté sur le mois de début.',
    ),
  ).toBeVisible()
  // Le montant est compté sur le mois précédent.
  await expect(synthese(page).getByRole('button', { name: /^Rémunération 0,00 €$/ })).toBeVisible()
})

test('e) compte sans grade : message et lien vers Paramètres', async ({ page }) => {
  const compte = await creerCompte('e2e-accueil-sans-grade')
  comptes.push(compte)
  await page.goto('/accueil')
  await seConnecter(page, compte.email, compte.motDePasse)

  await expect(
    page.getByText('Renseignez votre grade dans Paramètres pour calculer vos montants.'),
  ).toBeVisible()
  // Mois vide : chiffres à zéro et message.
  await expect(page.getByText('Aucune activité ce mois-ci.')).toBeVisible()
  await page.getByRole('main').getByRole('link', { name: 'Paramètres' }).click()
  await expect(page).toHaveURL(/\/parametres$/)
})

test('f) liste : filtre « Interventions », étiquette, totaux identiques à l’accueil', async ({
  page,
}) => {
  const compte = await compteSapeur()
  await moisDeReference(compte)
  await page.goto('/accueil')
  await seConnecter(page, compte.email, compte.motDePasse)
  await expect(synthese(page)).toContainText('Astreinte nette12 h 30')

  await page.getByRole('link', { name: 'Voir les activités du mois' }).click()
  await expect(page).toHaveURL(/\/activites$/)

  const totaux = page.getByRole('region', { name: 'Totaux du mois' })
  await expect(totaux).toContainText('Montant total103,50 €')
  await expect(totaux).toContainText('Astreinte nette12 h 30')
  await expect(totaux).toContainText('Interventions3')

  const lignes = page.getByRole('list', { name: 'Activités du mois' }).getByRole('link')
  await expect(lignes).toHaveCount(5)
  await page.getByLabel('Nature').selectOption({ label: 'Interventions' })
  await expect(page).toHaveURL(/nature=interventions/)
  await expect(lignes).toHaveCount(3)
  for (const ligne of await lignes.all()) {
    await expect(ligne.getByText('Intervention', { exact: true })).toBeVisible()
  }
  // Les totaux portent toujours sur le mois entier.
  await expect(totaux).toContainText('Montant total103,50 €')

  // Le filtre est conservé par le bouton retour.
  await lignes.first().click()
  await page.goBack()
  await expect(page).toHaveURL(/nature=interventions/)
  await expect(lignes).toHaveCount(3)
})
