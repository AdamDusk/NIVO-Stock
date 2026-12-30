-- IRBAH, suite de la base : l'équipe.
-- À coller en une fois dans Supabase : SQL Editor, puis Run. À lancer après 02-en-ligne.sql, une seule fois.
-- N'efface rien. Un employé ajoute et traite ; il ne reçoit jamais un montant.
begin;

-- ---------- Codes d'invitation : jamais lisibles depuis l'appli, gardés sous forme d'empreinte ----------
create table prive.invitations(
  empreinte text primary key, commerce uuid not null references public.commerces on delete cascade,
  par uuid not null references auth.users on delete cascade, expire timestamptz not null default now() + interval '48 hours');
create index on prive.invitations(commerce);
create table prive.tentatives(personne uuid not null references auth.users on delete cascade, quand timestamptz not null default now());
create index on prive.tentatives(personne, quand);
alter table prive.invitations enable row level security;
alter table prive.tentatives enable row level security;
revoke all on prive.invitations, prive.tentatives from public, anon, authenticated;

create function prive.empreinte(code text) returns text language sql immutable set search_path = '' as
$$ select encode(sha256(convert_to(regexp_replace(upper(coalesce(code, '')), '[^A-Z0-9]', '', 'g'), 'UTF8')), 'hex') $$;

-- le patron demande un code : huit signes, 48 heures, une seule personne
create function public.creer_invitation(c uuid) returns text language plpgsql security definer set search_path = '' as $$
declare b bytea := uuid_send(gen_random_uuid()); a text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; k text := ''; i integer;
begin
  if c not in (select prive.mes_commerces_patron()) then raise exception 'refusé' using errcode = '42501'; end if;
  delete from prive.invitations where expire < now();
  if (select count(*) from prive.invitations where commerce = c) >= 10 then raise exception 'trop de codes en attente' using errcode = '23514'; end if;
  foreach i in array array[0,1,2,3,4,5,9,10] loop k := k || substr(a, 1 + get_byte(b, i) % 31, 1); end loop;
  insert into prive.invitations(empreinte, commerce, par) values (prive.empreinte(k), c, (select auth.uid()));
  return k;
end $$;

-- un commerce créé par erreur, où rien n'a jamais été noté
create function prive.commerce_vide(c uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select not exists(select 1 from public.mouvements where commerce = c) and not exists(select 1 from public.lots where commerce = c) and not exists(select 1 from public.produits where commerce = c)
    and not exists(select 1 from public.recettes where commerce = c) and not exists(select 1 from public.depenses where commerce = c) and not exists(select 1 from public.charges where commerce = c)
    and not exists(select 1 from public.achats where commerce = c) and not exists(select 1 from public.fournisseurs where commerce = c) and not exists(select 1 from public.commandes where commerce = c) and not exists(select 1 from public.codes_barres where commerce = c)
    and (select count(*) from public.membres where commerce = c) = 1 $$;

-- l'employé entre avec le code. Réponse : ok, code (faux ou trop vieux), trop (dix essais par heure), autre (ce compte a déjà un commerce), plein
create function public.rejoindre(code text, prenom text) returns text language plpgsql security definer set search_path = '' as $$
declare moi uuid := (select auth.uid()); v prive.invitations;
begin
  if moi is null then raise exception 'connexion obligatoire' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended(moi::text, 0));
  delete from prive.tentatives where quand < now() - interval '1 hour';
  if (select count(*) from prive.tentatives where personne = moi) >= 10 then return 'trop'; end if;
  insert into prive.tentatives(personne) values (moi);
  select * into v from prive.invitations where empreinte = prive.empreinte(code) and expire > now() for update;
  if not found then return 'code'; end if;
  if exists (select 1 from public.membres m where m.personne = moi and (m.commerce = v.commerce or m.role <> 'patron' or not prive.commerce_vide(m.commerce))) then return 'autre'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v.commerce::text, 0));
  if (select count(*) from public.membres where commerce = v.commerce) >= 20 then return 'plein'; end if;
  delete from public.commerces where id in (select m.commerce from public.membres m where m.personne = moi);
  insert into public.membres(commerce, personne, role, prenom) values (v.commerce, moi, 'employe', left(coalesce(nullif(btrim(rejoindre.prenom), ''), 'Employé'), 40));
  delete from prive.invitations where empreinte = v.empreinte;
  delete from prive.tentatives where personne = moi;
  return 'ok';
end $$;

-- le patron retire un employé : l'accès s'arrête tout de suite, ce qu'il a noté reste
create function public.retirer_employe(c uuid, p uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if c not in (select prive.mes_commerces_patron()) then raise exception 'refusé' using errcode = '42501'; end if;
  delete from public.membres where commerce = c and personne = p and role = 'employe';
end $$;

-- ---------- Le patron garde ses comptes justes : la base met elle-même les prix sur ce que note un employé ----------
create function prive.est_employe(c uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists(select 1 from public.membres where commerce = c and personne = (select auth.uid()) and role = 'employe') $$;

-- produit ajouté par un employé : dernier prix d'achat connu, s'il y en a un
create function prive.prix_du_lot() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if prive.est_employe(new.commerce) then
    insert into public.prix_achat(commerce, lot, prix)
      select new.commerce, new.id, x.achat from public.produits p join public.prix_produit x on x.commerce = p.commerce and x.cle = p.cle
      where p.commerce = new.commerce and lower(btrim(p.nom)) = lower(btrim(new.nom)) and x.achat is not null order by p.efface, p.cle limit 1
    on conflict do nothing;
  end if; return null;
end $$;
create trigger prix after insert on public.lots for each row execute function prive.prix_du_lot();

create function prive.valeur_du_mouvement() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if prive.est_employe(new.commerce) then
    insert into public.valeurs(commerce, mouvement, montant)
      select new.commerce, new.id, round(abs(new.quantite) * a.prix, 2) from public.prix_achat a where a.commerce = new.commerce and a.lot = new.lot and a.prix is not null
    on conflict do nothing;
  end if; return null;
end $$;
create trigger valeur after insert on public.mouvements for each row when (new.lot is not null and new.genre in ('ok','jet','add','rem','ver','inv')) execute function prive.valeur_du_mouvement();

-- ---------- Lire : qui a noté quoi, et l'équipe ----------
create or replace function public.mouvements_depuis(c uuid, depuis timestamptz, apres uuid) returns jsonb language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'lot', m.lot, 'jour', m.jour, 'genre', m.genre, 'nom', m.nom, 'quantite', m.quantite, 'raison', m.raison, 'fournisseur', m.fournisseur, 'recu_le', m.recu_le, 'auteur', m.auteur,
    'montant', (select v.montant from public.valeurs v where v.commerce = m.commerce and v.mouvement = m.id)) order by m.recu_le, m.id), '[]')
  from (select * from public.mouvements where commerce = c and (recu_le, id) > (depuis, apres) order by recu_le, id limit 1000) m $$;

create function public.equipe(c uuid) returns jsonb language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', personne, 'prenom', prenom, 'role', role, 'moi', personne = (select auth.uid())) order by depuis, personne), '[]') from public.membres where commerce = c $$;

revoke all on function public.creer_invitation(uuid), public.rejoindre(text, text), public.retirer_employe(uuid, uuid), public.equipe(uuid) from public, anon;
revoke all on all functions in schema prive from public, anon, authenticated;
grant execute on function prive.mes_commerces(), prive.mes_commerces_patron() to authenticated;
grant execute on function public.creer_invitation(uuid), public.rejoindre(text, text), public.retirer_employe(uuid, uuid), public.equipe(uuid) to authenticated;

commit;
