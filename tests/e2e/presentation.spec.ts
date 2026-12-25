// Présentation commune à tous les écrans (D-067), sur ordinateur et smartphone :
// menu du bas, déconnexion et administration depuis le profil, cartes des
// astreintes, et aucun débordement à 360 px de large (petit téléphone).
//
// Données FICTIVES, propres à chaque test. Le test à 360 px utilise un grade au
// tarif volontairement démesuré (9 876,54 €/h) pour obtenir de longs montants.

import { randomUUID } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { creerCompte, type CompteTest } from '../helpers/comptes.ts'
import {
  creerCompteAdmin,
  creerCompteAvecGrade,
  insererActivite,
  jourDuMois,
  nettoyerReferentiel,
  requeteSql,
  seConnecter,
  seDeconnecter,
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

function menu(page: Page) {
  return page.getByRole('navigation', { name: 'Menu principal' })
}

async function ouvrir(page: Page, adresse: string, compte: CompteTest): Promise<void> {
  await page.goto(adresse)
  await seConnecter(page, compte.email, compte.motDePasse)
  await expect(menu(page)).toBeVisible()
}

test('a) menu : cinq entrées en bas de l’écran, une seule active sur chaque écran', async ({
  page,
}) => {
  const admin = await creerCompteAdmin('e2e-presentation-menu')
  comptes.push(admin)
  await ouvrir(page, '/accueil', admin)

  const entrees = menu(page).getByRole('link')
  const noms = ['Accueil', 'Activités', 'Astreintes', 'Rémunération', 'Profil']
  await expect(entrees).toHaveCount(noms.length)
  for (const [index, nom] of noms.entries()) {
    await expect(entrees.nth(index)).toHaveAccessibleName(nom)
  }

  // Le menu touche le bas de la fenêtre.
  const cadre = await menu(page).boundingBox()
  const hauteur = await page.evaluate(() => window.innerHeight)
  expect(cadre).not.toBeNull()
  expect(Math.round(cadre!.y + cadre!.height)).toBe(hauteur)

  // Chaque entrée mène à son écran et devient la seule active.
  const active = menu(page).locator('[aria-current="page"]')
  for (const nom of noms) {
    await menu(page).getByRole('link', { name: nom }).click()
    await expect(page.getByRole('heading', { level: 1, name: nom, exact: true })).toBeVisible()
    await expect(active).toHaveCount(1)
    await expect(active).toHaveAccessibleName(nom)
  }

  // La saisie appartient aux activités ; l'administration, au profil.
  for (const [adresse, nom] of [
    ['/activites/nouvelle', 'Activités'],
    ['/admin/grades', 'Profil'],
    ['/admin/taux?vue=coefficients', 'Profil'],
  ]) {
    await page.goto(adresse)
    await expect(active).toHaveCount(1)
    await expect(active).toHaveAccessibleName(nom)
  }
})

test('b) la carte « Administration » du profil est réservée à l’administrateur', async ({
  page,
}) => {
  const utilisateur = await creerCompte('e2e-presentation-simple')
  const admin = await creerCompteAdmin('e2e-presentation-admin')
  comptes.push(utilisateur, admin)
  const carte = page.getByRole('main').getByRole('link', { name: 'Administration' })

  await ouvrir(page, '/profil', utilisateur)
  // L'identité vient du profil, comme le rôle : une fois affichée, le rôle est lu.
  await expect(page.getByRole('region', { name: 'Identité' }).getByText('Prénom')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Se déconnecter' })).toBeVisible()
  await expect(carte).toHaveCount(0)
  await seDeconnecter(page)

  await page.goto('/profil')
  await seConnecter(page, admin.email, admin.motDePasse)
  await carte.click()
  await expect(page).toHaveURL(/\/admin\/grades$/)
  await expect(page.getByRole('heading', { name: 'Administration' })).toBeVisible()
})

test('c) déconnexion : depuis le profil seulement ; la connexion suivante mène à l’accueil', async ({
  page,
}) => {
  const compte = await creerCompte('e2e-presentation-sortie')
  comptes.push(compte)
  await ouvrir(page, '/activites', compte)

  const deconnexion = page.getByRole('button', { name: 'Se déconnecter' })
  for (const nom of ['Accueil', 'Activités', 'Astreintes', 'Rémunération']) {
    await menu(page).getByRole('link', { name: nom }).click()
    await expect(page.getByRole('heading', { level: 1, name: nom, exact: true })).toBeVisible()
    await expect(deconnexion).toHaveCount(0)
  }

  await seDeconnecter(page)
  await expect(page).toHaveURL(/\/connexion$/)
  await expect(menu(page)).toHaveCount(0)

  // Une déconnexion volontaire n'est pas une « adresse demandée ».
  await seConnecter(page, compte.email, compte.motDePasse)
  await expect(page).toHaveURL(/\/accueil$/)
  await expect(page.getByRole('heading', { name: 'Accueil', exact: true })).toBeVisible()
})

test('d) astreintes : les trois cartes Déclarée, Déduite et Nette', async ({ page }) => {
  const compte = await creerCompteAvecGrade('e2e-presentation-cartes')
  comptes.push(compte)
  await insererActivite(compte, 'AST', jourDuMois(10), '18:00', jourDuMois(11), '08:00')
  await insererActivite(compte, 'INTER', jourDuMois(10), '23:00', jourDuMois(11), '00:30')

  await ouvrir(page, '/astreintes?vue=mois', compte)
  // Cartes masquées aux lecteurs d'écran, qui lisent les trois durées en une phrase.
  await expect(page.locator('[data-slot="cartes-durees"]')).toHaveText(
    'Déclarée14 h 00Déduite1 h 30Nette12 h 30',
  )
})

/** Le dernier élément de l'écran, une fois la page défilée jusqu'en bas, est au-dessus du menu. */
async function verifierRienSousLeMenu(page: Page): Promise<void> {
  const { bas, hautMenu } = await page.evaluate(() => {
    window.scrollTo(0, document.documentElement.scrollHeight)
    const fixe = (element: Element | null): boolean =>
      element !== null &&
      element !== document.body &&
      (getComputedStyle(element).position === 'fixed' || fixe(element.parentElement))
    // Contenu qui défile : liens, boutons, champs et textes de l'écran.
    const elements = [...document.querySelectorAll('main :is(a, button, input, select, p, dd, li)')]
    return {
      bas: Math.max(
        ...elements.filter((e) => !fixe(e)).map((e) => e.getBoundingClientRect().bottom),
      ),
      hautMenu: document.querySelector('nav[aria-label="Menu principal"]')!.getBoundingClientRect()
        .top,
    }
  })
  expect(bas, 'le contenu ne doit pas être caché par le menu').toBeLessThanOrEqual(hautMenu)
}

test('e) 360 px de large : aucun défilement horizontal, rien sous le menu, sur chaque écran', async ({
  page,
}) => {
  test.slow() // Une vingtaine d'écrans dans un seul test.
  await page.setViewportSize({ width: 360, height: 640 })

  // Écrans sans connexion.
  for (const [adresse, titre] of [
    ['/connexion', 'Connexion'],
    ['/mot-de-passe-oublie', 'Mot de passe oublié'],
  ]) {
    await page.goto(adresse)
    await expect(page.getByRole('heading', { name: titre })).toBeVisible()
    await verifierSansDefilementHorizontal(page)
  }

  // Libellé sans rapport avec les grades du seed : d'autres tests, lancés en
  // parallèle, les cherchent par leur nom dans des listes communes.
  // Administrateur au tarif démesuré : longs montants. Une nature à taux fixe
  // sans code de tarif, au long libellé : anomalie « Taux manquant ».
  const admin = await creerCompteAdmin('e2e-presentation-360')
  comptes.push(admin)
  const grade = (
    await requeteSql<{ id: string }>(
      `insert into public.grades (libelle, ordre) values ($1, 900) returning id`,
      [`Grade au très long libellé ${suffixe}`],
    )
  ).rows[0].id
  await requeteSql(
    `insert into public.grade_base_rates (grade_id, montant_horaire, date_effet)
     values ($1, 9876.54, '2025-01-01')`,
    [grade],
  )
  await requeteSql(
    `insert into public.user_grade_history (user_id, grade_id, date_effet)
     values ($1, $2, '2025-01-01')`,
    [admin.id, grade],
  )
  const code = `LONGUE_${suffixe}`
  await requeteSql(
    `insert into public.activity_types (code, libelle, est_astreinte, est_intervention, ordre)
     values ($1, $2, false, false, 900)`,
    [code, `Représentation officielle au congrès départemental ${suffixe}`],
  )
  await insererActivite(admin, 'AST', jourDuMois(10), '18:00', jourDuMois(12), '08:00')
  await insererActivite(admin, 'INTER', jourDuMois(10), '23:00', jourDuMois(11), '05:30')
  await insererActivite(admin, 'MAN', jourDuMois(14), '08:00', jourDuMois(14), '18:00')
  await insererActivite(admin, code, jourDuMois(15), '08:00', jourDuMois(15), '18:00')
  const activite = (
    await requeteSql<{ id: string }>(
      `select id from public.activities where user_id = $1 order by debut limit 1`,
      [admin.id],
    )
  ).rows[0].id

  await ouvrir(page, '/accueil', admin)
  // Les longs montants sont bien là (total à six chiffres).
  await expect(
    page.getByRole('region', { name: 'Synthèse du mois' }).getByRole('button', {
      name: /^Rémunération \d{3}\s\d{3},\d{2}\s€$/,
    }),
  ).toBeVisible()

  const jour = jourDuMois(12)
  const mois = jour.slice(0, 7)
  const annee = jour.slice(0, 4)
  // Pour chaque écran : un texte qui prouve que ses données sont affichées.
  const ecrans: [string, RegExp][] = [
    ['/accueil', /non comptée : taux manquant/],
    ['/activites', /Représentation officielle/],
    ['/activites?mois=2020-01', /Aucune activité ce mois-ci/],
    ['/activites/nouvelle', /Ajouter une note/],
    [`/activites/${activite}`, /Durée : 38 h 00/],
    ['/astreintes?vue=semaine', /Déclarée · déduite · nette/],
    [`/astreintes?vue=mois&periode=${mois}`, /31 h 30/],
    ['/remuneration?vue=semaine', /Montants indicatifs/],
    [`/remuneration?vue=mois&periode=${mois}`, /non comptée : taux manquant/],
    ['/remuneration?vue=historique', /12 derniers mois/],
    [`/remuneration?vue=historique&mode=annee&periode=${annee}`, /Total de l’année/],
    ['/profil', /9\s876,54 €\/h/],
    ['/admin/grades', /Grade au très long libellé/],
    ['/admin/casernes', /Caserne Alpha/],
    ['/admin/natures', /Représentation officielle/],
    ['/admin/taux?vue=tarifs', /Grade au très long libellé/],
    [`/admin/taux?vue=tarifs&grade=${grade}`, /Date d’effet/],
    ['/admin/taux?vue=coefficients', /depuis le/],
    ['/admin/taux?vue=coefficients&code=ASTREINTE', /Date d’effet/],
  ]
  for (const [adresse, texte] of ecrans) {
    await test.step(adresse, async () => {
      await page.goto(adresse)
      // Visible seulement : une liste déroulante fermée contient aussi ces libellés.
      await expect(
        page.getByRole('main').getByText(texte).filter({ visible: true }).first(),
      ).toBeVisible()
      await verifierSansDefilementHorizontal(page)
      await verifierRienSousLeMenu(page)
    })
  }

  // Nouveau mot de passe : écran réservé au lien de réinitialisation, dont
  // l'application retient l'usage dans le navigateur (D-016).
  await page.evaluate(
    (id) => window.localStorage.setItem('spv.recuperation-mot-de-passe', id),
    admin.id,
  )
  await page.goto('/accueil')
  await expect(page.getByRole('heading', { name: 'Nouveau mot de passe' })).toBeVisible()
  await verifierSansDefilementHorizontal(page)
})
