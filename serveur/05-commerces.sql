-- IRBAH, suite de la base : d'autres commerces que l'épicerie et le fast-food (boulangerie, boucherie, restaurant…).
-- À coller en une fois dans Supabase : SQL Editor, puis Run. À lancer après 04-achats.sql.
-- N'efface rien et ne change aucune ligne. Lancé deux fois, il ne fait rien de plus. Les règles d'accès restent les mêmes.
-- La liste des commerces est dans l'appli (metiers.js) : la base vérifie seulement que c'est un petit mot, pour ne plus avoir à revenir ici.
begin;

alter table public.commerces drop constraint if exists commerces_type_check;
alter table public.commerces add  constraint commerces_type_check check (type ~ '^[a-z]{2,10}$');

commit;
notify pgrst, 'reload schema';
