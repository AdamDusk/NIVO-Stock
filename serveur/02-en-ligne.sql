-- IRBAH, suite de la base : tout garder en ligne et le retrouver sur chaque appareil.
-- À coller en une fois dans Supabase : SQL Editor, puis Run. À lancer après 01-base.sql, une seule fois.
-- N'efface rien. Les règles d'accès de 01-base.sql restent les mêmes.
begin;

-- ---------- Petits ajouts ----------
alter table public.commerces add column epoque integer not null default 1;      -- change quand le patron remplace toutes ses données
alter table public.produits alter column mention drop not null;                 -- un produit « à racheter » peut ne pas encore avoir de mention
alter table public.produits add column epuise boolean not null default false;
alter table public.prix_achat alter column prix drop not null;                  -- un prix peut être enlevé
alter table public.inventaires alter column ecart type numeric(12,2);            -- l'écart est en euros, avec des centimes
alter table public.mouvements add column fournisseur uuid;
alter table public.mouvements add foreign key (commerce, fournisseur) references public.fournisseurs;
grant insert (fournisseur) on public.mouvements to authenticated;
alter table public.depenses add column photo boolean not null default false;
alter table public.achats add column photo boolean not null default false;

-- ---------- Lire : tout ce qui a changé depuis la dernière fois ----------
-- Ces fonctions n'ont aucun droit en plus : chaque ligne passe par les règles d'accès de la personne connectée.
create function public.mouvements_depuis(c uuid, depuis timestamptz, apres uuid) returns jsonb language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'lot', m.lot, 'jour', m.jour, 'genre', m.genre, 'nom', m.nom, 'quantite', m.quantite, 'raison', m.raison, 'fournisseur', m.fournisseur, 'recu_le', m.recu_le,
    'montant', (select v.montant from public.valeurs v where v.commerce = m.commerce and v.mouvement = m.id)) order by m.recu_le, m.id), '[]')
  from (select * from public.mouvements where commerce = c and (recu_le, id) > (depuis, apres) order by recu_le, id limit 1000) m $$;

create function public.nouveautes(c uuid, depuis timestamptz default null) returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare t text; r jsonb; o jsonb; d timestamptz := coalesce(depuis - interval '10 seconds', '-infinity'); -- dix secondes de marge : une ligne peut arriver pendant qu'on lit
begin
  select jsonb_build_object('quand', now(), 'commerce', to_jsonb(x) - 'cree_le' - 'modifie_le') into o from public.commerces x where x.id = c;
  if o is null then raise exception 'refusé' using errcode = '42501'; end if;
  foreach t in array array['fournisseurs','codes_barres','commandes','prix_achat','prix_produit','recettes','charges','depenses','achats','inventaires','tva'] loop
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

-- ---------- Écrire des mouvements : le mouvement et son montant ensemble, ou rien ----------
-- La même liste envoyée deux fois (coupure de réseau) ne compte qu'une fois.
create function public.noter(c uuid, lignes jsonb) returns void language plpgsql security invoker set search_path = '' as $$
begin
  insert into public.mouvements(commerce, id, lot, jour, genre, nom, quantite, effet, raison, fournisseur)
    select c, x.id, x.lot, x.jour, x.genre, x.nom, x.quantite, x.effet, x.raison, x.fournisseur
    from jsonb_array_elements(lignes) with ordinality as a(v, rang), jsonb_to_record(a.v) as x(id uuid, lot uuid, jour date, genre text, nom text, quantite integer, effet integer, raison text, fournisseur uuid) order by a.rang
    on conflict do nothing;
  insert into public.valeurs(commerce, mouvement, montant)
    select c, x.id, x.montant from jsonb_to_recordset(lignes) as x(id uuid, montant numeric) where x.montant is not null
    on conflict do nothing;
end $$;

-- ---------- Remplacer toutes ses données (sauvegarde reprise, ou « tout effacer ») : patron seulement ----------
create function public.vider_commerce(c uuid) returns integer language plpgsql security definer set search_path = '' as $$
declare t text; e integer;
begin
  if c not in (select prive.mes_commerces_patron()) then raise exception 'refusé' using errcode = '42501'; end if;
  update public.commerces set epoque = epoque + 1 where id = c returning epoque into e;
  foreach t in array array['mouvements','lots','commandes','achats','depenses','charges','produits','codes_barres','recettes','inventaires','tva','fournisseurs'] loop
    execute format('delete from public.%I where commerce = $1', t) using c;
  end loop;
  return e;
end $$;

revoke all on function public.mouvements_depuis(uuid, timestamptz, uuid), public.nouveautes(uuid, timestamptz), public.noter(uuid, jsonb), public.vider_commerce(uuid) from public, anon;
grant execute on function public.mouvements_depuis(uuid, timestamptz, uuid), public.nouveautes(uuid, timestamptz), public.noter(uuid, jsonb), public.vider_commerce(uuid) to authenticated;

-- ---------- Photos des tickets et factures : rangées par commerce, patron seulement (il y a des montants dessus) ----------
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types) values ('photos', 'photos', false, 3000000, array['image/jpeg']);
create policy "nivo photos patron" on storage.objects for all to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] in (select x::text from prive.mes_commerces_patron() x))
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] in (select x::text from prive.mes_commerces_patron() x));

commit;
