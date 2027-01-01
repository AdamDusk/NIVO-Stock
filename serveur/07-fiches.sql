-- IRBAH, suite de la base : les fiches (ce que coûte un plat, ce que rend une découpe), pour les retrouver sur chaque appareil.
-- À coller en une fois dans Supabase : SQL Editor, puis Run. À lancer après 06-taxes.sql.
-- N'efface rien et ne change aucune ligne existante. Lancé deux fois, il ne fait rien de plus.
-- Une fiche contient des prix : elle est réservée au patron, comme les recettes et les achats. Un employé n'en reçoit rien.
-- Sans lui : les fiches marchent, mais restent sur l'appareil où elles sont faites.
begin;

create table if not exists public.fiches(
  commerce uuid not null references public.commerces on delete cascade, id uuid not null,
  genre text not null check (genre in ('p','d')),                                   -- p : plat ou fabrication, d : découpe
  nom text not null check (char_length(nom) between 1 and 60),
  vente prive.montant, parts integer not null default 1 check (parts between 1 and 9999),
  poids numeric(9,3) check (poids > 0), paye prive.montant,
  lignes jsonb not null default '[]' check (jsonb_typeof(lignes) = 'array' and pg_column_size(lignes) < 20000),
  efface boolean not null default false, modifie_le timestamptz not null default now(), primary key (commerce, id));
create index if not exists fiches_commerce_modifie_le_idx on public.fiches(commerce, modifie_le);

alter table public.fiches enable row level security;
revoke all on public.fiches from public, anon, authenticated;
grant select, insert, update on public.fiches to authenticated;
drop policy if exists patron on public.fiches;
create policy patron on public.fiches for all to authenticated
  using (commerce in (select prive.mes_commerces_patron())) with check (commerce in (select prive.mes_commerces_patron()));
drop trigger if exists avant on public.fiches;
create trigger avant before insert or update on public.fiches for each row execute function prive.avant_modif();

-- les trois fonctions de 02-en-ligne.sql et 03-equipe.sql, avec les fiches en plus dans leurs listes. Rien d'autre n'y change, leurs droits non plus.
create or replace function public.nouveautes(c uuid, depuis timestamptz default null) returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare t text; r jsonb; o jsonb; d timestamptz := coalesce(depuis - interval '10 seconds', '-infinity'); -- dix secondes de marge : une ligne peut arriver pendant qu'on lit
begin
  select jsonb_build_object('quand', now(), 'commerce', to_jsonb(x) - 'cree_le' - 'modifie_le') into o from public.commerces x where x.id = c;
  if o is null then raise exception 'refusé' using errcode = '42501'; end if;
  foreach t in array array['fournisseurs','codes_barres','commandes','prix_achat','prix_produit','recettes','charges','depenses','achats','inventaires','tva','fiches'] loop
    execute format('select coalesce(jsonb_agg(to_jsonb(x) - ''commerce'' - ''modifie_le''), ''[]'') from public.%I x where x.commerce = $1 and x.modifie_le > $2', t) into r using c, d;
    o := o || jsonb_build_object(t, r);
  end loop;
  select coalesce(jsonb_agg(to_jsonb(x) - 'commerce' - 'modifie_le' || jsonb_build_object('achat', p.achat, 'vente', p.vente)), '[]') into r
    from public.produits x left join public.prix_produit p on p.commerce = x.commerce and p.cle = x.cle where x.commerce = c and x.modifie_le > d;
  o := o || jsonb_build_object('produits', r);
  select coalesce(jsonb_agg(to_jsonb(x) - 'commerce' - 'modifie_le' || jsonb_build_object('prix', (select p.prix from public.prix_achat p where p.commerce = x.commerce and p.lot = x.id))), '[]') into r
    from public.lots x where x.commerce = c and x.modifie_le > d and (depuis is not null or x.quantite > 0);
  return o || jsonb_build_object('lots', r, 'mouvements', public.mouvements_depuis(c, d, '00000000-0000-0000-0000-000000000000'));
end $$;

create or replace function public.vider_commerce(c uuid) returns integer language plpgsql security definer set search_path = '' as $$
declare t text; e integer;
begin
  if c not in (select prive.mes_commerces_patron()) then raise exception 'refusé' using errcode = '42501'; end if;
  update public.commerces set epoque = epoque + 1 where id = c returning epoque into e;
  foreach t in array array['mouvements','lots','commandes','achats','depenses','charges','produits','codes_barres','recettes','inventaires','tva','fiches','fournisseurs'] loop
    execute format('delete from public.%I where commerce = $1', t) using c;
  end loop;
  return e;
end $$;

create or replace function prive.commerce_vide(c uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select not exists(select 1 from public.mouvements where commerce = c) and not exists(select 1 from public.lots where commerce = c) and not exists(select 1 from public.produits where commerce = c)
    and not exists(select 1 from public.recettes where commerce = c) and not exists(select 1 from public.depenses where commerce = c) and not exists(select 1 from public.charges where commerce = c)
    and not exists(select 1 from public.achats where commerce = c) and not exists(select 1 from public.fournisseurs where commerce = c) and not exists(select 1 from public.commandes where commerce = c) and not exists(select 1 from public.codes_barres where commerce = c)
    and not exists(select 1 from public.fiches where commerce = c)
    and (select count(*) from public.membres where commerce = c) = 1 $$;

commit;
notify pgrst, 'reload schema';
