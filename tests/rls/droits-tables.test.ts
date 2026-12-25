// Droits sur les tables (D-062, D-063) : contrôle direct dans le catalogue de
// PostgreSQL, sur TOUTES les tables du schéma public, y compris celles que de
// futures migrations ajouteront. Une migration qui crée une table sans accorder
// ses droits, sans activer la RLS ou en laissant des droits à anon fait échouer
// ces tests.
//
// Deux contrôles se complètent dans PostgreSQL : les DROITS disent si un rôle
// peut toucher à la table, la RLS dit quelles lignes il voit ou modifie. Ce
// fichier vérifie les droits et la présence de la RLS ; l'effet des policies est
// vérifié par les autres fichiers de tests/rls/, à travers l'API.
//
// La connexion postgres ne sert ici qu'à LIRE le catalogue : has_table_privilege
// donne le droit réel du rôle indiqué, droits hérités de PUBLIC compris.
//
// Prérequis : Supabase local démarré (npx supabase start). Lancement :
// npm run test:rls

import type pg from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { connexionBase } from '../helpers/comptes.ts'

// Droits accordés à un utilisateur connecté ; la RLS filtre ensuite les lignes.
const DROITS_APPLICATION = ['SELECT', 'INSERT', 'UPDATE', 'DELETE']
// Droits que la RLS ne contrôle pas et dont l'application n'a pas besoin.
// TRUNCATE vide une table entière (D-062) ; les trois autres faisaient partie des
// anciens droits par défaut de Supabase (D-063).
const DROITS_INTERDITS = ['TRUNCATE', 'REFERENCES', 'TRIGGER', 'MAINTAIN']
const TOUS_LES_DROITS = [...DROITS_APPLICATION, ...DROITS_INTERDITS]
// Droits qui peuvent aussi être accordés colonne par colonne.
const DROITS_DE_COLONNE = ['SELECT', 'INSERT', 'UPDATE', 'REFERENCES']

// Tables existantes à la date de D-062 : garantit que la lecture du catalogue
// n'est pas vide. Les futures tables n'ont pas à être ajoutées ici.
const TABLES_CONNUES = [
  'activities',
  'activity_types',
  'casernes',
  'grade_base_rates',
  'grades',
  'profiles',
  'tarif_coefficients',
  'user_grade_history',
]

type TablePublique = { oid: number; nom: string; rls: boolean }

let base: pg.Client
let tables: TablePublique[]

beforeAll(async () => {
  base = await connexionBase()
  // Tables ordinaires (r) et partitionnées (p).
  const { rows } = await base.query<TablePublique>(
    `select c.oid, c.relname as nom, c.relrowsecurity as rls
       from pg_class c
      where c.relnamespace = 'public'::regnamespace
        and c.relkind in ('r', 'p')
      order by c.relname`,
  )
  tables = rows
})

afterAll(async () => {
  await base?.end()
})

/** Droits détenus par un rôle, sous la forme « table : DROIT ». */
async function droitsDetenus(role: string, droits: string[]): Promise<string[]> {
  const { rows } = await base.query<{ droit: string }>(
    `select t.nom || ' : ' || d.droit as droit
       from unnest($2::oid[], $3::text[]) as t(oid, nom)
      cross join unnest($4::text[]) as d(droit)
      where has_table_privilege($1, t.oid, d.droit)
      order by 1`,
    [role, tables.map((t) => t.oid), tables.map((t) => t.nom), droits],
  )
  return rows.map((r) => r.droit)
}

/** Toutes les combinaisons « table : DROIT » attendues. */
function combinaisons(droits: string[]): string[] {
  return tables.flatMap((t) => droits.map((droit) => `${t.nom} : ${droit}`)).sort()
}

describe('droits sur toutes les tables du schéma public (D-062)', () => {
  it('lit les tables dans le catalogue', () => {
    expect(tables.map((t) => t.nom)).toEqual(expect.arrayContaining(TABLES_CONNUES))
  })

  it('authenticated peut lire, ajouter, modifier et supprimer', async () => {
    const detenus = await droitsDetenus('authenticated', DROITS_APPLICATION)
    const manquants = combinaisons(DROITS_APPLICATION).filter((d) => !detenus.includes(d))
    expect(manquants).toEqual([])
  })

  it('authenticated ne peut pas vider une table (TRUNCATE)', async () => {
    expect(await droitsDetenus('authenticated', ['TRUNCATE'])).toEqual([])
  })

  it('authenticated n’a aucun autre droit que ces quatre-là (D-063)', async () => {
    expect(await droitsDetenus('authenticated', DROITS_INTERDITS)).toEqual([])
  })

  it('anon n’a aucun droit, ni sur une table ni sur une colonne (D-009)', async () => {
    expect(await droitsDetenus('anon', TOUS_LES_DROITS)).toEqual([])

    const { rows } = await base.query<{ droit: string }>(
      `select t.nom || ' : ' || d.droit as droit
         from unnest($1::oid[], $2::text[]) as t(oid, nom)
        cross join unnest($3::text[]) as d(droit)
        where has_any_column_privilege('anon', t.oid, d.droit)
        order by 1`,
      [tables.map((t) => t.oid), tables.map((t) => t.nom), DROITS_DE_COLONNE],
    )
    expect(rows.map((r) => r.droit)).toEqual([])
  })

  it('la RLS est active', () => {
    expect(tables.filter((t) => !t.rls).map((t) => t.nom)).toEqual([])
  })
})
