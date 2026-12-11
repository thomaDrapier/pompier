// Tests automatisés des règles de sécurité du profil et des casernes (D-057) :
// - un utilisateur ne modifie dans son profil que son prénom, son nom et sa
//   caserne, jamais son rôle ni son statut actif, ni le profil d'un autre ;
// - l'administrateur peut modifier tout profil ;
// - casernes : lecture pour tout utilisateur connecté, écriture pour
//   l'administrateur seul, aucun accès sans connexion (D-009) ;
// - une caserne rattachée à un profil ne peut pas être supprimée (D-018).
//
// Même principe que securite.test.ts : toutes les vérifications passent par
// l'API Supabase avec la clé PUBLIQUE et un compte connecté (ou aucun) ; le
// rôle postgres ne sert qu'à préparer, contrôler et nettoyer les données.
//
// Prérequis : Supabase local démarré (npx supabase start). Lancement :
// npm run test:rls

import { randomUUID } from 'node:crypto'
import type pg from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
  connexionBase,
  creerCompte,
  nouveauClient,
  supprimerComptes,
  type CompteTest,
} from '../helpers/comptes.ts'

// Codes d'erreur PostgreSQL renvoyés par l'API.
const REFUS_DROITS = '42501' // RLS, droits insuffisants ou trigger de protection
const VIOLATION_CHECK = '23514' // contrainte check (longueur du prénom, du nom)
const VIOLATION_UNICITE = '23505' // contrainte unique
const VIOLATION_CLE_ETRANGERE = '23503' // clé étrangère

let base: pg.Client
let a: CompteTest
let b: CompteTest
let admin: CompteTest

// Casernes FICTIVES, libellés « TEST » suffixés (sans accent : la comparaison
// sans casse de la base ne dépend ainsi d'aucun paramètre régional).
const suffixe = randomUUID().slice(0, 8)
const libelleActive = `TEST Caserne ${suffixe}`
const libelleArchivee = `TEST Caserne archivee ${suffixe}`
let caserneActive: string
let caserneArchivee: string
// Casernes créées par l'administrateur pendant les tests (à nettoyer).
const casernesCreees: string[] = []

beforeAll(async () => {
  base = await connexionBase()

  // Trois comptes fictifs, créés comme par un utilisateur (signUp).
  a = await creerCompte('rls-profil-a')
  b = await creerCompte('rls-profil-b')
  admin = await creerCompte('rls-profil-admin')
  await base.query(`update public.profiles set role = 'admin' where id = $1`, [admin.id])

  const active = await base.query<{ id: string }>(
    `insert into public.casernes (libelle, ordre) values ($1, 9999) returning id`,
    [libelleActive],
  )
  caserneActive = active.rows[0].id
  const archivee = await base.query<{ id: string }>(
    `insert into public.casernes (libelle, ordre, actif) values ($1, 9999, false) returning id`,
    [libelleArchivee],
  )
  caserneArchivee = archivee.rows[0].id

  // Identités fictives : A et B sont rattachés à la caserne active.
  await base.query(
    `update public.profiles set prenom = 'Prénom', nom = 'Nom', caserne_id = $2
     where id = any($1::uuid[])`,
    [[a.id, b.id], caserneActive],
  )
})

afterAll(async () => {
  if (!base) return
  // Les comptes d'abord (cascade : profils) : les profils référencent les
  // casernes, dont la suppression est sinon refusée.
  await supprimerComptes(base, [a?.id, b?.id, admin?.id].filter((id): id is string => !!id))
  await base.query(`delete from public.casernes where id = any($1::uuid[])`, [
    [caserneActive, caserneArchivee, ...casernesCreees].filter(Boolean),
  ])
  await base.end()
})

type ProfilEnBase = {
  prenom: string | null
  nom: string | null
  caserne_id: string | null
  role: string
  actif: boolean
}

// Lit un profil directement en base (rôle postgres), pour vérifier qu'une
// tentative refusée n'a rien modifié.
async function profilEnBase(id: string): Promise<ProfilEnBase> {
  const r = await base.query<ProfilEnBase>(
    `select prenom, nom, caserne_id, role, actif from public.profiles where id = $1`,
    [id],
  )
  return r.rows[0]
}

async function caserneEnBase(id: string): Promise<{ libelle: string; actif: boolean } | undefined> {
  const r = await base.query<{ libelle: string; actif: boolean }>(
    `select libelle, actif from public.casernes where id = $1`,
    [id],
  )
  return r.rows[0]
}

describe('a. Identité du profil (D-057)', () => {
  it('A modifie son prénom, son nom et sa caserne', async () => {
    const { data, error } = await a.client
      .from('profiles')
      .update({ prenom: 'Prénom A', nom: 'Nom A', caserne_id: caserneArchivee })
      .eq('id', a.id)
      .select('prenom, nom, caserne_id')
    expect(error).toBeNull()
    expect(data).toEqual([{ prenom: 'Prénom A', nom: 'Nom A', caserne_id: caserneArchivee }])

    // Retour à la caserne active (utilisée par les tests suivants).
    const retour = await a.client
      .from('profiles')
      .update({ caserne_id: caserneActive })
      .eq('id', a.id)
      .select('id')
    expect(retour.data).toHaveLength(1)
  })

  it('A ne peut modifier ni son rôle ni son statut actif, même avec son prénom ou son nom', async () => {
    const avant = await profilEnBase(a.id)

    const role = await a.client
      .from('profiles')
      .update({ prenom: 'Autre prénom', role: 'admin' })
      .eq('id', a.id)
    const actif = await a.client.from('profiles').update({ nom: 'Autre nom', actif: false }).eq('id', a.id)

    expect(role.error?.code).toBe(REFUS_DROITS)
    expect(actif.error?.code).toBe(REFUS_DROITS)
    // Toute la modification est refusée : le prénom et le nom non plus n'ont pas changé.
    expect(await profilEnBase(a.id)).toEqual(avant)
    expect(avant).toMatchObject({ role: 'user', actif: true })
  })

  it('A ne peut pas modifier le profil de B', async () => {
    const avant = await profilEnBase(b.id)

    const { data, error } = await a.client
      .from('profiles')
      .update({ prenom: 'Modifié par A' })
      .eq('id', b.id)
      .select('id')

    // RLS : la ligne de B est invisible pour A, aucune ligne n'est modifiée.
    expect(error).toBeNull()
    expect(data).toEqual([])
    expect(await profilEnBase(b.id)).toEqual(avant)
  })

  it('prénom et nom : 100 caractères au plus', async () => {
    const cent = await a.client
      .from('profiles')
      .update({ prenom: 'p'.repeat(100), nom: 'n'.repeat(100) })
      .eq('id', a.id)
      .select('id')
    expect(cent.error).toBeNull()

    const prenom = await a.client.from('profiles').update({ prenom: 'p'.repeat(101) }).eq('id', a.id)
    const nom = await a.client.from('profiles').update({ nom: 'n'.repeat(101) }).eq('id', a.id)
    expect(prenom.error?.code).toBe(VIOLATION_CHECK)
    expect(nom.error?.code).toBe(VIOLATION_CHECK)
  })

  it('une caserne inexistante est refusée', async () => {
    const { error } = await a.client
      .from('profiles')
      .update({ caserne_id: randomUUID() })
      .eq('id', a.id)
    expect(error?.code).toBe(VIOLATION_CLE_ETRANGERE)
    expect((await profilEnBase(a.id)).caserne_id).toBe(caserneActive)
  })

  it('l’administrateur modifie l’identité d’un autre profil', async () => {
    const { data, error } = await admin.client
      .from('profiles')
      .update({ prenom: 'Prénom B', nom: 'Nom B' })
      .eq('id', b.id)
      .select('prenom, nom')
    expect(error).toBeNull()
    expect(data).toEqual([{ prenom: 'Prénom B', nom: 'Nom B' }])
  })
})

describe('b. Casernes : lecture pour les connectés, écriture pour l’administrateur', () => {
  it('A lit les casernes, archivées comprises', async () => {
    const { data, error } = await a.client
      .from('casernes')
      .select('id')
      .in('id', [caserneActive, caserneArchivee])
    expect(error).toBeNull()
    expect(data).toHaveLength(2)
  })

  it('A ne peut ni ajouter, ni modifier, ni supprimer une caserne', async () => {
    const ajout = await a.client.from('casernes').insert({ libelle: `TEST A ${suffixe}`, ordre: 1 })
    const modification = await a.client
      .from('casernes')
      .update({ libelle: `TEST modifiée par A ${suffixe}` })
      .eq('id', caserneActive)
      .select('id')
    const suppression = await a.client
      .from('casernes')
      .delete()
      .eq('id', caserneArchivee)
      .select('id')

    expect(ajout.error?.code).toBe(REFUS_DROITS)
    expect(modification.data).toEqual([])
    expect(suppression.data).toEqual([])
    expect((await caserneEnBase(caserneActive))?.libelle).toBe(libelleActive)
    expect(await caserneEnBase(caserneArchivee)).toBeDefined()
  })

  it('l’administrateur ajoute, renomme, archive puis supprime une caserne jamais utilisée', async () => {
    const ajout = await admin.client
      .from('casernes')
      .insert({ libelle: `TEST admin ${suffixe}`, ordre: 9998 })
      .select('id, actif')
      .single()
    expect(ajout.error).toBeNull()
    // Une nouvelle caserne est active.
    expect(ajout.data?.actif).toBe(true)
    const id = ajout.data!.id
    casernesCreees.push(id)

    const renommage = await admin.client
      .from('casernes')
      .update({ libelle: `TEST admin renommée ${suffixe}` })
      .eq('id', id)
      .select('id')
    const archivage = await admin.client
      .from('casernes')
      .update({ actif: false })
      .eq('id', id)
      .select('id')
    expect(renommage.data).toHaveLength(1)
    expect(archivage.data).toHaveLength(1)
    expect(await caserneEnBase(id)).toEqual({
      libelle: `TEST admin renommée ${suffixe}`,
      actif: false,
    })

    const suppression = await admin.client.from('casernes').delete().eq('id', id).select('id')
    expect(suppression.data).toHaveLength(1)
    expect(await caserneEnBase(id)).toBeUndefined()
  })

  it('un libellé déjà pris est refusé, sans distinction de casse, caserne archivée comprise', async () => {
    const active = await admin.client
      .from('casernes')
      .insert({ libelle: libelleActive.toLowerCase(), ordre: 1 })
    const archivee = await admin.client
      .from('casernes')
      .insert({ libelle: libelleArchivee.toUpperCase(), ordre: 1 })

    expect(active.error?.code).toBe(VIOLATION_UNICITE)
    // Le nom de la contrainte permet à l'application d'afficher le bon message.
    expect(active.error?.message).toContain('casernes_libelle_unique_ci')
    expect(archivee.error?.code).toBe(VIOLATION_UNICITE)
  })

  it('une caserne rattachée à un profil ne peut pas être supprimée, même par l’administrateur', async () => {
    const { error } = await admin.client.from('casernes').delete().eq('id', caserneActive)

    expect(error?.code).toBe(VIOLATION_CLE_ETRANGERE)
    expect(error?.message).toContain('profiles_caserne_id_fkey')
    expect(await caserneEnBase(caserneActive)).toBeDefined()
  })
})

describe('c. Visiteur non connecté (D-009)', () => {
  // La lecture refusée est vérifiée avec les autres tables dans securite.test.ts (g).
  it('ne peut pas ajouter de caserne', async () => {
    const anonyme = nouveauClient()
    const { error } = await anonyme.from('casernes').insert({ libelle: `TEST anonyme ${suffixe}`, ordre: 1 })
    expect(error?.code).toBe(REFUS_DROITS)
  })
})
