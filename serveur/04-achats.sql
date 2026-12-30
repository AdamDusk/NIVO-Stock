-- IRBAH, suite de la base : quelques cases en plus pour les achats, les fournisseurs et les recettes.
-- À coller en une fois dans Supabase : SQL Editor, puis Run. À lancer après 03-equipe.sql.
-- N'efface rien et ne change aucune ligne existante. Lancé deux fois, il ne fait rien de plus. Les règles d'accès restent les mêmes.
begin;

alter table public.achats       add column if not exists categorie text not null default '' check (char_length(categorie) <= 20); -- viandes, boissons…
alter table public.achats       add column if not exists paiement  text not null default '' check (char_length(paiement) <= 20);  -- carte, espèces…
alter table public.fournisseurs add column if not exists mail      text not null default '' check (char_length(mail) <= 80);
alter table public.recettes     add column if not exists tickets   integer check (tickets between 1 and 99999);                    -- nombre de tickets du jour, pour le ticket moyen

commit;
notify pgrst, 'reload schema';
