begin;
create table public.ca_profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text not null check(length(full_name)<=120),
 city_id text not null check(city_id ~ '^([0-9]{7})?$'),
 saved jsonb not null check(jsonb_typeof(saved)='object' and octet_length(saved::text)<=48000)
);
alter table public.ca_profiles enable row level security;
alter table public.ca_profiles force row level security;
revoke all on public.ca_profiles from anon,authenticated,public;
grant select,insert,update on public.ca_profiles to authenticated;
create policy own_profile on public.ca_profiles for all to authenticated
 using(id=(select auth.uid())) with check(id=(select auth.uid()));
create function public.ca_delete_self() returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or auth.jwt()->>'session_id' is null or not exists (
 select 1 from jsonb_array_elements(auth.jwt()->'amr') a where a->>'method' in ('password','otp','recovery','oauth')
 and (a->>'timestamp')::bigint between extract(epoch from now())-600 and extract(epoch from now())
 ) then raise exception 'Login recente necessário'; end if;
 delete from auth.users where id=auth.uid();
end;
$$;
revoke all on function public.ca_delete_self() from public,anon;
grant execute on function public.ca_delete_self() to authenticated;
commit;
