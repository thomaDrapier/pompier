// Aides communes aux tests de parcours.

import { expect, type Page } from '@playwright/test'
import type pg from 'pg'
import { estJourFerie } from '../../src/engine/feries.ts'
import { connexionBase, creerCompte, supprimerComptes, type CompteTest } from '../helpers/comptes.ts'

/**
 * Exécute une requête SQL avec le rôle postgres, pour préparer ou nettoyer
 * les données d'un test (D-008). Ne sert jamais à vérifier les droits.
 */
export async function requeteSql<T extends pg.QueryResultRow = pg.QueryResultRow>(
  sql: string,
  parametres: unknown[] = [],
): Promise<pg.QueryResult<T>> {
  const base = await connexionBase()
  try {
    return await base.query<T>(sql, parametres)
  } finally {
    await base.end()
  }
}

/** Crée un compte fictif propre à un test et le promeut administrateur (rôle postgres, D-008). */
export async function creerCompteAdmin(prefixe: string): Promise<CompteTest> {
  const compte = await creerCompte(prefixe)
  await requeteSql(`update public.profiles set role = 'admin' where id = $1`, [compte.id])
  return compte
}

/**
 * Supprime le référentiel fictif d'un test : tarifs de base, natures, grades
 * et casernes dont le libellé ou le code contient le suffixe unique du test.
 * À appeler APRÈS la suppression des comptes (leurs activités, historiques et
 * profils utilisent ces lignes).
 */
export async function nettoyerReferentiel(suffixe: string): Promise<void> {
  const motif = `%${suffixe}%`
  await requeteSql(
    `delete from public.grade_base_rates r
     using public.grades g
     where r.grade_id = g.id and g.libelle ilike $1`,
    [motif],
  )
  await requeteSql(
    `delete from public.activity_types where libelle ilike $1 or code ilike $1`,
    [motif],
  )
  await requeteSql(`delete from public.grades where libelle ilike $1`, [motif])
  await requeteSql(`delete from public.casernes where libelle ilike $1`, [motif])
}

/**
 * Coefficients de test (communs à tous, sans suffixe possible) : chaque projet
 * Playwright écrit dans sa propre année du XIXe siècle, qu'aucune activité
 * n'atteint et qu'aucun autre test n'utilise (les tests RLS écrivent en
 * 1901). Deux projets lancés en parallèle ne se gênent donc pas.
 */
export function anneeCoefficientsDeTest(projet: string): number {
  return projet === 'mobile' ? 1851 : 1850
}

/** Supprime les coefficients de test d'une année (garde-fou : avant 1870 seulement). */
export async function supprimerCoefficientsDeTest(annee: number): Promise<void> {
  if (annee >= 1870) throw new Error(`Année de coefficients de test refusée : ${annee}.`)
  await requeteSql(
    `delete from public.tarif_coefficients where extract(year from date_effet) = $1`,
    [annee],
  )
}

// Boîte mail de test de Supabase local (reçoit les e-mails de réinitialisation).
const URL_MAILPIT = process.env.MAILPIT_URL ?? 'http://127.0.0.1:54324'

/**
 * Une lecture de Mailpit : le lien de réinitialisation le plus récent envoyé à
 * cette adresse, ou undefined s'il n'est pas (encore) lisible.
 *
 * Toute erreur (réponse non 2xx ou non JSON, connexion interrompue, message pas
 * encore enregistré) est traitée comme « pas encore » : expect.poll ne relance
 * PAS une fonction qui lève une erreur, il échoue aussitôt : cause la plus
 * probable de l'échec occasionnel de « réinitialisation complète » sous charge.
 */
async function lireLienDeReinitialisation(email: string): Promise<string | undefined> {
  try {
    const recherche = await fetch(
      `${URL_MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`,
    )
    if (!recherche.ok) return undefined
    const { messages } = (await recherche.json()) as {
      messages?: { ID: string; To?: { Address: string }[] }[]
    }
    // Seuls les messages adressés exactement à ce compte (adresse unique par test).
    const pourCeCompte = (messages ?? []).filter((m) =>
      (m.To ?? []).some((d) => d.Address.toLowerCase() === email.toLowerCase()),
    )
    if (pourCeCompte.length === 0) return undefined
    // Mailpit renvoie les messages du plus récent au plus ancien.
    const detail = await fetch(`${URL_MAILPIT}/api/v1/message/${pourCeCompte[0].ID}`)
    if (!detail.ok) return undefined
    const { Text } = (await detail.json()) as { Text?: string }
    const lien = /https?:\/\/\S*\/auth\/v1\/verify\?\S+/.exec(Text ?? '')?.[0]
    return lien?.replace(/[)>\].,]+$/, '')
  } catch {
    return undefined
  }
}

/** Lit dans Mailpit le lien de réinitialisation envoyé à une adresse (attente de 20 s au plus). */
export async function lienDeReinitialisation(email: string): Promise<string> {
  let lien: string | undefined
  await expect
    .poll(
      async () => {
        lien = await lireLienDeReinitialisation(email)
        return lien !== undefined && lien.includes('type=recovery')
      },
      { message: 'e-mail de réinitialisation attendu dans Mailpit', timeout: 20_000 },
    )
    .toBe(true)
  return lien as string
}

/** Date du jour à Paris, au format AAAA-MM-JJ (valeur d'un champ date). */
export function dateDuJourParis(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date())
}

/** « 2026-11-17 » → « 17/11/2026 » */
export function jourFrancais(date: string): string {
  const [annee, mois, jour] = date.split('-')
  return `${jour}/${mois}/${annee}`
}

/** Remplit l'écran de connexion et valide. */
export async function seConnecter(page: Page, email: string, motDePasse: string): Promise<void> {
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Mot de passe').fill(motDePasse)
  await page.getByRole('button', { name: 'Se connecter' }).click()
}

/** Déconnexion depuis l'écran Profil, seul endroit où elle se trouve (D-067). */
export async function seDeconnecter(page: Page): Promise<void> {
  await page
    .getByRole('navigation', { name: 'Menu principal' })
    .getByRole('link', { name: 'Profil' })
    .click()
  await page.getByRole('button', { name: 'Se déconnecter' }).click()
  await expect(page.getByRole('heading', { name: 'Connexion' })).toBeVisible()
}

/**
 * Crée un compte fictif propre à un test et lui attribue le grade « Sapeur »
 * du seed depuis le 01/01/2025 : ses activités ont ainsi un tarif de base
 * (fictif : 10,00 €/h, puis 12,00 €/h depuis le 01/07/2026).
 * Prérequis : le seed est présent (npx supabase db reset).
 */
export async function creerCompteAvecGrade(prefixe: string): Promise<CompteTest> {
  const compte = await creerCompte(prefixe)
  const base = await connexionBase()
  try {
    const resultat = await base.query(
      `insert into public.user_grade_history (user_id, grade_id, date_effet)
       select $1, g.id, date '2025-01-01' from public.grades g where g.libelle = 'Sapeur'`,
      [compte.id],
    )
    if (resultat.rowCount !== 1) {
      throw new Error('Grade « Sapeur » introuvable : lancer « npx supabase db reset » (seed).')
    }
  } finally {
    await base.end()
  }
  return compte
}

export async function supprimerCompte(compte: CompteTest | undefined): Promise<void> {
  if (!compte) return
  const base = await connexionBase()
  try {
    await supprimerComptes(base, [compte.id])
  } finally {
    await base.end()
  }
}

export interface SaisieTest {
  nature: string
  dateDebut: string
  heureDebut: string
  /** Laisser vide pour garder la date de fin proposée par le formulaire. */
  dateFin?: string
  heureFin: string
}

/** Remplit le formulaire d'activité (sans l'enregistrer). */
export async function remplirActivite(page: Page, saisie: SaisieTest): Promise<void> {
  await page.getByLabel('Nature').selectOption({ label: saisie.nature })
  await page.getByLabel('Date de début').fill(saisie.dateDebut)
  await page.getByLabel('Heure de début').fill(saisie.heureDebut)
  await page.getByLabel('Heure de fin').fill(saisie.heureFin)
  if (saisie.dateFin) await page.getByLabel('Date de fin').fill(saisie.dateFin)
}

/** Depuis la liste : ouvre le formulaire, saisit une activité et l'enregistre. */
export async function saisirActivite(page: Page, saisie: SaisieTest): Promise<void> {
  await page.getByRole('link', { name: 'Nouvelle activité' }).click()
  await expect(page.getByRole('heading', { name: 'Nouvelle activité' })).toBeVisible()
  await remplirActivite(page, saisie)
  await page.getByRole('button', { name: 'Enregistrer' }).click()
}

/** Les lignes de la liste des activités du mois affiché. */
export function lignesActivites(page: Page) {
  return page.getByRole('list', { name: 'Activités du mois' }).getByRole('link')
}

/** Jour `jour` du mois en cours (Paris), « AAAA-MM-JJ ». */
export function jourDuMois(jour: number): string {
  return `${dateDuJourParis().slice(0, 7)}-${String(jour).padStart(2, '0')}`
}

/**
 * Premier jour « ordinaire » du mois en cours (ni dimanche ni jour férié) à
 * partir du jour `jour`, « AAAA-MM-JJ » : une intervention de jour y est au
 * tarif A (D-040). Les tests restent ainsi justes quel que soit le mois.
 */
export function jourOrdinaireDuMois(jour: number): string {
  for (let j = jour; j <= 28; j += 1) {
    const date = jourDuMois(j)
    const estDimanche = new Date(`${date}T12:00:00Z`).getUTCDay() === 0
    if (!estDimanche && !estJourFerie(date)) return date
  }
  throw new Error(`Aucun jour ordinaire entre le ${jour} et le 28 du mois.`)
}

/** Jour du mois (1 à 31) d'une date « AAAA-MM-JJ ». */
export function numeroDuJour(date: string): number {
  return Number(date.slice(8, 10))
}

/** Dernier jour du mois précédent (Paris), « AAAA-MM-JJ ». */
export function veilleDuMois(): string {
  const [annee, mois] = dateDuJourParis().split('-').map(Number)
  return new Date(Date.UTC(annee, mois - 1, 0)).toISOString().slice(0, 10)
}

/** Lendemain d'une date « AAAA-MM-JJ ». */
export function lendemain(date: string): string {
  const [annee, mois, jour] = date.split('-').map(Number)
  return new Date(Date.UTC(annee, mois - 1, jour + 1)).toISOString().slice(0, 10)
}

/**
 * Crée une activité d'un compte, aux heures de Paris données ; la nature est
 * désignée par son code (rôle postgres, préparation des données, D-008).
 */
export async function insererActivite(
  compte: CompteTest,
  code: string,
  jourDebut: string,
  heureDebut: string,
  jourFin: string,
  heureFin: string,
): Promise<string> {
  const r = await requeteSql<{ id: string }>(
    `insert into public.activities (user_id, activity_type_id, debut, fin)
     select $1, t.id,
            ($3::date + $4::time) at time zone 'Europe/Paris',
            ($5::date + $6::time) at time zone 'Europe/Paris'
     from public.activity_types t where t.code = $2
     returning id`,
    [compte.id, code, jourDebut, heureDebut, jourFin, heureFin],
  )
  if (r.rowCount !== 1) throw new Error(`Nature « ${code} » introuvable.`)
  return r.rows[0].id
}

/** L'écran tient dans la largeur de l'appareil : aucun défilement horizontal (smartphone). */
export async function verifierSansDefilementHorizontal(page: Page): Promise<void> {
  const deborde = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  )
  expect(deborde, 'la page ne doit pas défiler horizontalement').toBe(false)
}
