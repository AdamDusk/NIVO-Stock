-- IRBAH, suite de la base : les taux de taxe des autres pays (5 % au Royaume-Uni, 8,875 % à New York…).
-- À coller en une fois dans Supabase : SQL Editor, puis Run. À lancer après 05-commerces.sql.
-- N'efface rien et ne change aucune ligne. Lancé deux fois, il ne fait rien de plus. Les règles d'accès restent les mêmes.
-- Sans lui : un taux étranger marche sur l'appareil, mais ne passe pas d'un appareil à l'autre.
begin;

alter table public.tva drop constraint if exists tva_vente_check, drop constraint if exists tva_achat_check;
alter table public.tva alter column vente type numeric(5,3), alter column achat type numeric(5,3);
alter table public.tva add constraint tva_vente_check check (vente between 0 and 30), add constraint tva_achat_check check (achat between 0 and 30);

commit;
notify pgrst, 'reload schema';
