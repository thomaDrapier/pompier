-- =============================================================================
-- DONNÉES DE TEST LOCALES — ENTIÈREMENT FICTIVES
--
-- * TOUS LES TARIFS DE BASE SONT INVENTÉS (valeurs rondes). Ils ne
--   correspondent à aucun barème réel et ne doivent jamais être repris.
--   Les coefficients sont ceux du règlement intérieur (D-041).
-- * Les comptes de test sont fictifs (adresses en @example.com, domaine
--   réservé ; prénoms, noms et casernes inventés).
-- * Ce fichier n'est joué que par « npx supabase db reset », sur la base
--   LOCALE. Il ne doit JAMAIS être appliqué en production.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. Natures d'activité (liste initiale proposée, cahier des charges 3.3)
--    Seule « astreinte » déclenche la règle de déduction. Une nature par type
--    d'intervention (D-032), cochée « est une intervention ». Les autres
--    natures sont à taux fixe, avec le code de tarif D (règlement p. 41 et 42,
--    D-041). Aucune garde (D-042). La dernière nature n'a volontairement
--    AUCUN code de tarif : ses activités sont en « taux manquant » (jeu de
--    démonstration, D-040).
-- -----------------------------------------------------------------------------
insert into public.activity_types (code, libelle, est_astreinte, est_intervention, code_tarif, ordre) values
  ('AST',  'Astreinte',                 true,  false, null, 1),
  ('VSAV', 'Intervention VSAV',         false, true,  null, 2),
  ('FPT',  'Intervention FPT',          false, true,  null, 3),
  ('VRID', 'Intervention VRID',         false, true,  null, 4),
  ('MAN',  'Manœuvre',                  false, false, 'D',  5),
  ('FOR',  'Formation',                 false, false, 'D',  6),
  ('ADM',  'Administratif',             false, false, 'D',  7),
  ('DEMO', 'Réunion (démo, sans taux)', false, false, null, 8);


-- -----------------------------------------------------------------------------
-- 2. Grades et casernes
--    Casernes FICTIVES (D-057) : la dernière est archivée, pour tester son
--    affichage dans le profil et son absence de la liste proposée.
-- -----------------------------------------------------------------------------
insert into public.grades (libelle, ordre) values
  ('Sapeur',  1),
  ('Caporal', 2),
  ('Sergent', 3);

insert into public.casernes (libelle, ordre, actif) values
  ('Caserne Alpha',   1, true),
  ('Caserne Bravo',   2, true),
  ('Caserne Charlie', 3, false);


-- -----------------------------------------------------------------------------
-- 3. Tarifs de base FICTIFS (euros par heure) et coefficients (D-041)
--    Tarifs de base au 01/01/2025, puis nouveaux tarifs au 01/07/2026 pour
--    tester l'historique. Coefficients du règlement intérieur au 01/01/2025 :
--    A = 1, B = 2, C = 1,5, D = 0,75, ASTREINTE = 0,09.
-- -----------------------------------------------------------------------------
insert into public.grade_base_rates (grade_id, montant_horaire, date_effet)
select g.id, v.montant_horaire, v.date_effet
from (values
  -- grade,    tarif de base fictif, date d'effet
  ('Sapeur',  10.00, date '2025-01-01'),
  ('Caporal', 11.00, date '2025-01-01'),
  ('Sergent', 12.00, date '2025-01-01'),
  ('Sapeur',  12.00, date '2026-07-01'),
  ('Caporal', 13.00, date '2026-07-01'),
  ('Sergent', 14.00, date '2026-07-01')
) as v (grade, montant_horaire, date_effet)
join public.grades g on g.libelle = v.grade;

insert into public.tarif_coefficients (code, coefficient, date_effet) values
  ('A',         1.0000, date '2025-01-01'),
  ('B',         2.0000, date '2025-01-01'),
  ('C',         1.5000, date '2025-01-01'),
  ('D',         0.7500, date '2025-01-01'),
  ('ASTREINTE', 0.0900, date '2025-01-01');


-- -----------------------------------------------------------------------------
-- 4. Compte de test fictif
--    E-mail : demo@example.com — mot de passe : demo-spv-local
--    (identifiants publics, sans valeur : base locale uniquement).
--    Le profil (rôle « user ») est créé par le trigger on_auth_user_created.
-- -----------------------------------------------------------------------------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new
) values (
  '00000000-0000-0000-0000-000000000000',
  '11111111-1111-4111-8111-111111111111',
  'authenticated', 'authenticated',
  'demo@example.com',
  extensions.crypt('demo-spv-local', extensions.gen_salt('bf')),
  now(),
  '{"provider": "email", "providers": ["email"]}',
  '{}',
  now(), now(),
  '', '', '', ''
);

insert into auth.identities (
  id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at
) values (
  gen_random_uuid(),
  '11111111-1111-4111-8111-111111111111',
  '11111111-1111-4111-8111-111111111111',
  'email',
  '{"sub": "11111111-1111-4111-8111-111111111111", "email": "demo@example.com", "email_verified": true}',
  now(), now(), now()
);

-- Identité FICTIVE (D-057).
update public.profiles
set prenom = 'Camille', nom = 'Exemple',
    caserne_id = (select id from public.casernes where libelle = 'Caserne Alpha')
where id = '11111111-1111-4111-8111-111111111111';

-- L'historique de grade et les activités du compte de test sont créés par le
-- jeu de démonstration (section 6), à des dates relatives au reset.


-- -----------------------------------------------------------------------------
-- 5. Compte administrateur fictif (écrans d'administration, J2)
--    E-mail : admin@example.com — mot de passe : admin-spv-local
--    (identifiants publics, sans valeur : base locale uniquement).
--    Le profil est créé par le trigger on_auth_user_created avec le rôle
--    « user », puis promu ici. Le seed est joué par le rôle postgres : le
--    trigger de protection du rôle l'autorise (D-008), comme pour la promotion
--    du premier administrateur dans le Studio.
--    Pas d'historique de grade : ce compte sert à administrer le référentiel.
-- -----------------------------------------------------------------------------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new
) values (
  '00000000-0000-0000-0000-000000000000',
  '22222222-2222-4222-8222-222222222222',
  'authenticated', 'authenticated',
  'admin@example.com',
  extensions.crypt('admin-spv-local', extensions.gen_salt('bf')),
  now(),
  '{"provider": "email", "providers": ["email"]}',
  '{}',
  now(), now(),
  '', '', '', ''
);

insert into auth.identities (
  id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at
) values (
  gen_random_uuid(),
  '22222222-2222-4222-8222-222222222222',
  '22222222-2222-4222-8222-222222222222',
  'email',
  '{"sub": "22222222-2222-4222-8222-222222222222", "email": "admin@example.com", "email_verified": true}',
  now(), now(), now()
);

update public.profiles
set prenom = 'Dominique', nom = 'Exemple',
    caserne_id = (select id from public.casernes where libelle = 'Caserne Bravo'),
    role = 'admin', actif = true
where id = '22222222-2222-4222-8222-222222222222';


-- -----------------------------------------------------------------------------
-- 6. Jeu de démonstration pour demo@example.com (J3, données FICTIVES)
--
--    Toutes les dates sont calculées à partir du jour du « db reset », en
--    heure de Paris : le seed se rejoue sans erreur à toute date. Période
--    couverte : les 3 mois précédents et le mois en cours, jusqu'à
--    maintenant (aucune activité future).
--
--    - Grade : aucun grade pendant les 7 premiers jours de la période (toutes
--      les activités de ces jours sont en « taux manquant », astreintes et
--      interventions comprises : D-034, D-035), puis Sapeur, puis promotion
--      Caporal au 15 du mois précédent (D-028 : dates distinctes).
--    - Chaque semaine : astreintes de nuit (mardi, jeudi 18 h → 8 h), de
--      week-end (samedi 8 h → dimanche 8 h, donc la nuit d'un changement
--      d'heure s'il y en a un dans la période) et du dimanche 18 h au lundi
--      8 h (à cheval sur deux semaines) ; interventions VSAV (les plus
--      nombreuses), FPT et VRID, pendant et hors astreinte, de jour, de nuit
--      (tarif B) et le dimanche (tarif C), dont plusieurs de moins d'une
--      heure (première heure due, D-040) ; formation, manœuvre,
--      administratif ; une réunion sans code de tarif toutes les trois
--      semaines. Aucune garde (D-042).
--    - Une intervention de moins d'une heure (10 h → 10 h 45) chaque jour
--      férié fixe de la période (tarif C, D-040).
--    - Une astreinte à cheval sur deux mois : la nuit du dernier jour du
--      mois M-2 au 1er du mois M-1.
--    - Jamais deux astreintes qui se chevauchent : chaque astreinte n'est
--      créée que si elle ne chevauche aucune astreinte déjà créée (le trigger
--      de D-010 refuserait sinon le seed).
-- -----------------------------------------------------------------------------
do $$
declare
  demo constant uuid := '11111111-1111-4111-8111-111111111111';
  -- Jour du reset à Paris et début de la période (1er du mois M-3).
  aujourdhui constant date := (now() at time zone 'Europe/Paris')::date;
  mois_courant constant date := date_trunc('month', aujourdhui)::date;
  debut_periode constant date := (mois_courant - interval '3 months')::date;
  debut_periode_ts constant timestamptz := debut_periode::timestamp at time zone 'Europe/Paris';
  lundi date;
  n int := 0;
  -- Nuit à cheval sur deux mois : dernier jour du mois M-2.
  veille_m1 constant date := (mois_courant - interval '1 month')::date - 1;
begin
  -- Historique de grade (dates relatives).
  insert into public.user_grade_history (user_id, grade_id, date_effet)
  select demo, g.id, v.date_effet
  from (values
    ('Sapeur',  debut_periode + 7),
    ('Caporal', (mois_courant - interval '1 month')::date + 14)
  ) as v (grade, date_effet)
  join public.grades g on g.libelle = v.grade;

  -- Astreinte à cheval sur deux mois, avec une intervention VSAV pendant.
  insert into public.activities (user_id, activity_type_id, debut, fin, note)
  select demo, t.id,
         (v.jour + v.debut) at time zone 'Europe/Paris',
         (v.jour + v.fin_jour + v.fin) at time zone 'Europe/Paris',
         'Démo : à cheval sur deux mois'
  from (values
    ('AST',  veille_m1, time '18:00', 1, time '08:00'),
    ('VSAV', veille_m1, time '22:00', 0, time '23:30')
  ) as v (code, jour, debut, fin_jour, fin)
  join public.activity_types t on t.code = v.code;

  -- Motif hebdomadaire, du lundi de la première semaine à celui de la semaine en cours.
  for lundi in
    select generate_series(date_trunc('week', debut_periode), aujourdhui, interval '1 week')::date
  loop
    n := n + 1;
    insert into public.activities (user_id, activity_type_id, debut, fin)
    select demo, t.id, v.debut_ts, v.fin_ts
    from (
      select code,
             (lundi + jour_debut + heure_debut) at time zone 'Europe/Paris' as debut_ts,
             (lundi + jour_fin + heure_fin) at time zone 'Europe/Paris' as fin_ts
      from (values
        -- code, jour et heure de début, jour et heure de fin (0 = lundi)
        ('AST',  1, time '18:00', 2, time '08:00'),  -- mardi soir → mercredi matin
        ('VSAV', 1, time '23:00', 2, time '00:30'),  -- pendant l'astreinte
        ('VSAV', 2, time '12:00', 2, time '13:00'),  -- hors astreinte
        ('VSAV', 3, time '14:00', 3, time '14:35'),  -- moins d'une heure : 1 h payée
        ('AST',  3, time '18:00', 4, time '08:00'),  -- jeudi soir → vendredi matin
        (case n % 4 when 1 then 'FPT' when 3 then 'VRID' else 'VSAV' end,
                 4, time '02:00', 4, time '03:15'),  -- pendant l'astreinte
        ('AST',  5, time '08:00', 6, time '08:00'),  -- week-end
        ('VSAV', 5, time '14:00', 5, time '15:30'),  -- pendant l'astreinte
        ('AST',  6, time '18:00', 7, time '08:00'),  -- dimanche soir → lundi : à cheval sur deux semaines
        ('VSAV', 6, time '10:00', 6, time '10:40'),  -- dimanche de jour : tarif C, moins d'une heure
        ('FPT',  6, time '21:30', 6, time '22:30'),  -- dimanche 21 h 30 → 22 h 30 : C puis B
        ('FOR',  0, time '09:00', 0, time '17:00'),
        ('MAN',  3, time '19:00', 3, time '21:00'),  -- pendant l'astreinte du jeudi
        ('ADM',  4, time '10:00', 4, time '12:00'),
        (case when n % 3 = 0 then 'DEMO' end,
                 2, time '18:00', 2, time '19:00')   -- réunion sans taux
      ) as motif (code, jour_debut, heure_debut, jour_fin, heure_fin)
      where code is not null
    ) as v
    join public.activity_types t on t.code = v.code
    where v.debut_ts >= debut_periode_ts
      and v.fin_ts <= now()
      -- Une astreinte n'est créée que si elle ne chevauche aucune astreinte existante.
      and (
        not t.est_astreinte
        or not exists (
          select 1
          from public.activities a
          join public.activity_types ta on ta.id = a.activity_type_id
          where a.user_id = demo
            and ta.est_astreinte
            and a.debut < v.fin_ts
            and a.fin > v.debut_ts
        )
      );
  end loop;

  -- Jours fériés fixes de la période (D-040) : une intervention de 45 min.
  insert into public.activities (user_id, activity_type_id, debut, fin, note)
  select demo, t.id,
         (jour + time '10:00') at time zone 'Europe/Paris',
         (jour + time '10:45') at time zone 'Europe/Paris',
         'Démo : jour férié'
  from generate_series(debut_periode, aujourdhui, interval '1 day') as g (jour_ts)
  cross join lateral (select g.jour_ts::date as jour) as j
  join public.activity_types t on t.code = 'VSAV'
  where to_char(j.jour, 'MM-DD') in ('01-01', '05-01', '05-08', '07-14', '08-15', '11-01', '11-11', '12-25')
    and (j.jour + time '10:45') at time zone 'Europe/Paris' <= now();
end;
$$;
