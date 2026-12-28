begin;
create schema if not exists mirror_private;
revoke all on schema mirror_private from public, anon, authenticated;

create table if not exists mirror_private.scans (
  room text not null check (room ~ '^[A-Za-z0-9_-]{1,80}$'),
  fingerprint text not null check (fingerprint ~ '^[0-9a-f]{64}$'),
  geographic_focus text not null check (geographic_focus in
    ('North America','Latin America & Caribbean','Europe','Africa','Asia','Oceania','Multiple regions','Unknown')),
  gender_representation text not null check (gender_representation in
    ('Women','Men','Nonbinary','Mixed','Unknown')),
  primary key(room, fingerprint)
);
alter table mirror_private.scans enable row level security;
revoke all on mirror_private.scans from public, anon, authenticated;

create or replace function public.mirror_save(room text, fingerprint text, geographic_focus text, gender_representation text)
returns boolean language sql security definer set search_path = '' as $$
  insert into mirror_private.scans values ($1,$2,$3,$4)
  on conflict (room, fingerprint) do update
    set geographic_focus = excluded.geographic_focus,
        gender_representation = excluded.gender_representation;
  select true;
$$;

create or replace function public.mirror_counts(room text)
returns table(geographic_focus text, gender_representation text, n bigint)
language sql stable security definer set search_path = '' as $$
  select s.geographic_focus, s.gender_representation, count(*)
  from mirror_private.scans s where s.room = $1
  group by 1,2;
$$;

revoke execute on function public.mirror_save(text,text,text,text), public.mirror_counts(text) from public;
grant execute on function public.mirror_save(text,text,text,text), public.mirror_counts(text) to anon;
commit;
