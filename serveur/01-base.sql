-- IRBAH, base de données. À coller en une fois dans Supabase : SQL Editor, puis Run.
-- Règle n°1 : un commerce ne voit jamais les données d'un autre.
-- Règle n°2 : un employé ne reçoit jamais un montant. Les montants sont dans des tables à part, réservées au patron.
-- Tout est refusé par défaut : une table n'est lisible que si une règle ci-dessous le dit.
begin;

create schema prive;                       -- jamais visible depuis l'appli
revoke all on schema prive from public;
grant usage on schema prive to authenticated;

-- ---------- Comptes ----------
create table public.commerces(
  id uuid primary key default gen_random_uuid(),
  nom text not null check (char_length(btrim(nom)) between 1 and 40),
  type text not null check (type in ('epi','ff')),
  besoin text not null default 'tout' check (besoin in ('jeter','dates','stock','tout')),
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now());

create table public.membres(
  commerce uuid not null references public.commerces on delete cascade,
  personne uuid not null references auth.users on delete cascade,
  role text not null check (role in ('patron','employe')),
  prenom text not null default '' check (char_length(prenom) <= 40),
  depuis timestamptz not null default now(),
  primary key (commerce, personne));
create index on public.membres(personne);

-- qui suis-je, et où ? Ces deux fonctions sont la seule source des règles d'accès.
create function prive.mes_commerces() returns setof uuid language sql stable security definer set search_path = '' as
$$ select commerce from public.membres where personne = (select auth.uid()) $$;
create function prive.mes_commerces_patron() returns setof uuid language sql stable security definer set search_path = '' as
$$ select commerce from public.membres where personne = (select auth.uid()) and role = 'patron' $$;

-- ---------- Données de travail : patron et employés ----------
create table public.fournisseurs(
  commerce uuid not null references public.commerces on delete cascade, id uuid not null,
  nom text not null check (char_length(nom) between 1 and 40), tel text not null default '' check (char_length(tel) <= 20), jour text not null default '' check (char_length(jour) <= 40),
  efface boolean not null default false, modifie_le timestamptz not null default now(), primary key (commerce, id));

create table public.produits(
  commerce uuid not null references public.commerces on delete cascade, cle text not null check (char_length(cle) between 1 and 80),
  nom text not null check (char_length(nom) between 1 and 80), mention text not null check (mention in ('DLC','DDM')),
  rayon text not null default '' check (char_length(rayon) <= 30), mini integer check (mini between 0 and 99999), a_racheter boolean not null default false,
  fournisseur uuid, efface boolean not null default false, modifie_le timestamptz not null default now(), primary key (commerce, cle),
  foreign key (commerce, fournisseur) references public.fournisseurs);

create table public.codes_barres(
  commerce uuid not null references public.commerces on delete cascade, code text not null check (code ~ '^[0-9]{4,16}$'),
  nom text not null check (char_length(nom) between 1 and 80), efface boolean not null default false, modifie_le timestamptz not null default now(), primary key (commerce, code));

create table public.lots(
  commerce uuid not null references public.commerces on delete cascade, id uuid not null,
  nom text not null check (char_length(nom) between 1 and 80), mention text not null check (mention in ('DLC','DDM')), date_limite date not null,
  quantite integer not null default 0,     -- calculée par les mouvements, jamais écrite par l'appli
  remise boolean not null default false, verifie boolean not null default false,
  efface boolean not null default false, modifie_le timestamptz not null default now(), primary key (commerce, id));

-- chaque entrée ou sortie est une ligne : deux ventes notées en même temps sur deux appareils comptent toutes les deux
create table public.mouvements(
  commerce uuid not null references public.commerces on delete cascade, id uuid not null, lot uuid,
  jour date not null, genre text not null check (genre in ('ok','jet','add','rem','ver','sup','cor','inv')),
  nom text not null check (char_length(nom) between 1 and 80), quantite integer not null check (quantite between -99999 and 99999),
  effet integer not null default 0 check (effet between -99999 and 99999),   -- ce que ça change au stock
  raison text check (char_length(raison) <= 20), auteur uuid default auth.uid() references auth.users on delete set null, recu_le timestamptz not null default now(),
  primary key (commerce, id), foreign key (commerce, lot) references public.lots,
  check (case genre when 'ok' then effet <= 0 when 'jet' then effet <= 0 when 'sup' then effet <= 0 when 'add' then effet >= 0 when 'rem' then effet = 0 when 'ver' then effet = 0 else true end));
create index on public.mouvements(commerce, recu_le);
create index on public.mouvements(commerce, lot);

create table public.commandes(
  commerce uuid not null references public.commerces on delete cascade, id uuid not null, jour date not null, fournisseur uuid,
  lignes jsonb not null check (jsonb_typeof(lignes) = 'array' and pg_column_size(lignes) < 60000), recue date,
  efface boolean not null default false, modifie_le timestamptz not null default now(), primary key (commerce, id),
  foreign key (commerce, fournisseur) references public.fournisseurs);

-- ---------- Montants : patron seulement ----------
create domain prive.montant as numeric(12,2) check (value between 0 and 9999999999);

create table public.prix_achat(
  commerce uuid not null, lot uuid not null, prix prive.montant not null, modifie_le timestamptz not null default now(),
  primary key (commerce, lot), foreign key (commerce, lot) references public.lots on delete cascade);
create table public.prix_produit(
  commerce uuid not null, cle text not null, achat prive.montant, vente prive.montant, modifie_le timestamptz not null default now(),
  primary key (commerce, cle), foreign key (commerce, cle) references public.produits on delete cascade);
create table public.valeurs(
  commerce uuid not null, mouvement uuid not null, montant prive.montant not null,
  primary key (commerce, mouvement), foreign key (commerce, mouvement) references public.mouvements on delete cascade);
create table public.recettes(
  commerce uuid not null references public.commerces on delete cascade, jour date not null, montant prive.montant not null,
  efface boolean not null default false, modifie_le timestamptz not null default now(), primary key (commerce, jour));
create table public.charges(               -- les dépenses qui reviennent chaque mois
  commerce uuid not null references public.commerces on delete cascade, id uuid not null, montant prive.montant not null, categorie text not null check (char_length(categorie) <= 20),
  note text not null default '' check (char_length(note) <= 60), jour_du_mois integer not null check (jour_du_mois between 1 and 31), dernier_mois text not null check (dernier_mois ~ '^20[0-9]{2}-(0[1-9]|1[0-2])$'),
  efface boolean not null default false, modifie_le timestamptz not null default now(), primary key (commerce, id));
create table public.depenses(
  commerce uuid not null references public.commerces on delete cascade, id uuid not null, jour date not null, montant prive.montant not null, categorie text not null check (char_length(categorie) <= 20),
  note text not null default '' check (char_length(note) <= 60), charge uuid,
  efface boolean not null default false, modifie_le timestamptz not null default now(), primary key (commerce, id),
  foreign key (commerce, charge) references public.charges);
create table public.achats(
  commerce uuid not null references public.commerces on delete cascade, id uuid not null, jour date not null, montant prive.montant not null, fournisseur uuid, numero text not null default '' check (char_length(numero) <= 30),
  paye_le date, echeance date, efface boolean not null default false, modifie_le timestamptz not null default now(), primary key (commerce, id),
  foreign key (commerce, fournisseur) references public.fournisseurs);
create table public.inventaires(
  commerce uuid not null references public.commerces on delete cascade, id uuid not null, jour date not null, valeur prive.montant not null, quantite integer not null, ecart integer not null, sans_prix integer not null default 0,
  efface boolean not null default false, modifie_le timestamptz not null default now(), primary key (commerce, id));
create table public.tva(
  commerce uuid primary key references public.commerces on delete cascade, vente numeric(4,2) not null check (vente in (0,2.1,5.5,10,20)), achat numeric(4,2) not null check (achat in (0,2.1,5.5,10,20)), modifie_le timestamptz not null default now());

-- ---------- Garde-fous automatiques ----------
create function prive.avant_modif() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and to_jsonb(new)->>'commerce' is distinct from to_jsonb(old)->>'commerce' then raise exception 'une donnée ne change pas de commerce' using errcode = '42501'; end if;
  new.modifie_le := now(); return new;
end $$;

create function prive.verifie_mouvement() returns trigger language plpgsql security definer set search_path = '' as $$
declare l public.lots;
begin
  new.recu_le := now(); new.auteur := (select auth.uid());
  if new.jour > current_date + 1 then raise exception 'date dans le futur' using errcode = '23514'; end if;
  if new.lot is null then
    if new.effet <> 0 then raise exception 'mouvement sans lot' using errcode = '23514'; end if;
    return new; end if;
  -- la fonction passe au-dessus des règles d'accès : on revérifie donc ici que la personne est bien du commerce
  if new.commerce not in (select prive.mes_commerces()) then raise exception 'refusé' using errcode = '42501'; end if;
  select * into l from public.lots where commerce = new.commerce and id = new.lot for update;
  if not found then raise exception 'lot inconnu' using errcode = '23503'; end if;
  -- DLC dépassée : ni vente, ni utilisation, ni remise. Seulement « Jeté ».
  if l.mention = 'DLC' and l.date_limite < new.jour and new.genre in ('ok','rem') then raise exception 'DLC dépassée : seulement jeté' using errcode = '23514'; end if;
  return new;
end $$;
create trigger verifie before insert on public.mouvements for each row execute function prive.verifie_mouvement();

-- le stock ne bouge qu'une fois la ligne vraiment enregistrée : la même vente renvoyée après une coupure ne compte pas deux fois
create function prive.applique_mouvement() returns trigger language plpgsql security definer set search_path = '' as $$
begin update public.lots set quantite = quantite + new.effet where commerce = new.commerce and id = new.lot; return null; end $$;
create trigger applique after insert on public.mouvements for each row when (new.effet <> 0) execute function prive.applique_mouvement();

-- ---------- Règles d'accès ----------
do $$
declare t text;
  equipe text[] := array['fournisseurs','produits','codes_barres','lots','commandes'];
  patron text[] := array['prix_achat','prix_produit','recettes','charges','depenses','achats','inventaires','tva'];
begin
  foreach t in array array['commerces','membres','mouvements','valeurs'] || equipe || patron loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated, public', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop;
  foreach t in array equipe || patron loop
    execute format('create trigger avant before insert or update on public.%I for each row execute function prive.avant_modif()', t);
    execute format('create index on public.%I(commerce, modifie_le)', t);
  end loop;
  foreach t in array equipe loop
    execute format('create policy equipe on public.%I for all to authenticated using (commerce in (select prive.mes_commerces())) with check (commerce in (select prive.mes_commerces()))', t);
  end loop;
  foreach t in array patron loop
    execute format('create policy patron on public.%I for all to authenticated using (commerce in (select prive.mes_commerces_patron())) with check (commerce in (select prive.mes_commerces_patron()))', t);
  end loop;
  -- on n'efface rien pour de bon depuis l'appli : on marque « efface », pour que les autres appareils le sachent
  foreach t in array array['fournisseurs','produits','codes_barres','commandes'] || patron loop
    execute format('grant insert, update on public.%I to authenticated', t);
  end loop;
end $$;

-- la quantité d'un lot n'est pas modifiable à la main
grant insert (commerce, id, nom, mention, date_limite, remise, verifie, efface), update (commerce, id, nom, mention, date_limite, remise, verifie, efface) on public.lots to authenticated;

create policy voir on public.mouvements for select to authenticated using (commerce in (select prive.mes_commerces()));
create policy noter on public.mouvements for insert to authenticated with check (commerce in (select prive.mes_commerces()));
grant insert (commerce, id, lot, jour, genre, nom, quantite, effet, raison) on public.mouvements to authenticated;
create policy patron on public.valeurs for all to authenticated using (commerce in (select prive.mes_commerces_patron())) with check (commerce in (select prive.mes_commerces_patron()));
grant insert on public.valeurs to authenticated;

create policy voir on public.commerces for select to authenticated using (id in (select prive.mes_commerces()));
create policy regler on public.commerces for update to authenticated using (id in (select prive.mes_commerces_patron())) with check (id in (select prive.mes_commerces_patron()));
grant update (nom, type, besoin) on public.commerces to authenticated;
create trigger avant before update on public.commerces for each row execute function prive.avant_modif();
create policy voir on public.membres for select to authenticated using (commerce in (select prive.mes_commerces()));

-- ---------- Ce que l'appli peut demander ----------
-- créer son commerce : la personne connectée en devient le patron. Aucun autre moyen de devenir patron.
create function public.creer_commerce(nom text, type text, besoin text default 'tout', prenom text default '') returns uuid language plpgsql security definer set search_path = '' as $$
declare moi uuid := (select auth.uid()); c uuid;
begin
  if moi is null then raise exception 'connexion obligatoire' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended(moi::text, 0));
  if (select count(*) from public.membres m where m.personne = moi and m.role = 'patron') >= 5 then raise exception 'cinq commerces au plus' using errcode = '23514'; end if;
  insert into public.commerces(nom, type, besoin) values (btrim(creer_commerce.nom), creer_commerce.type, creer_commerce.besoin) returning id into c;
  insert into public.membres(commerce, personne, role, prenom) values (c, moi, 'patron', btrim(creer_commerce.prenom));
  return c;
end $$;

-- effacer son compte : les commerces dont on est le seul patron partent avec, et toutes leurs données
create function public.effacer_mon_compte() returns void language plpgsql security definer set search_path = '' as $$
declare moi uuid := (select auth.uid());
begin
  if moi is null then raise exception 'connexion obligatoire' using errcode = '42501'; end if;
  delete from public.commerces c where exists (select 1 from public.membres m where m.commerce = c.id and m.personne = moi and m.role = 'patron')
    and not exists (select 1 from public.membres m where m.commerce = c.id and m.personne <> moi and m.role = 'patron');
  delete from auth.users where id = moi;
end $$;

revoke all on all functions in schema prive, public from public, anon, authenticated;
grant execute on function prive.mes_commerces(), prive.mes_commerces_patron() to authenticated;
grant execute on function public.creer_commerce(text, text, text, text), public.effacer_mon_compte() to authenticated;
grant usage on type prive.montant to authenticated;

commit;
