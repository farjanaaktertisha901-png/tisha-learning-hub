create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text,
  email text
);
create table public.progress (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  lesson text not null check (lesson in ('day1','day2','day3','day4','day5','day6','day7')),
  opened_at timestamptz not null default now(),
  completed_at timestamptz,
  primary key (user_id, lesson)
);
create table public.admins (user_id uuid primary key references auth.users(id) on delete cascade);

alter table public.profiles enable row level security;
alter table public.progress enable row level security;
alter table public.admins enable row level security;

create function public.is_admin() returns boolean
language sql security definer stable set search_path = ''
as $$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = ''
as $$ begin
  insert into public.profiles (id, name, email)
  values (new.id, left(new.raw_user_meta_data->>'name', 80), new.email);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

revoke all on public.profiles, public.progress, public.admins from anon, authenticated;
grant select on public.profiles to authenticated;
grant select, insert, update on public.progress to authenticated;

create policy "read own or admin" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy "read own or admin" on public.progress for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy "add own" on public.progress for insert to authenticated
  with check (user_id = auth.uid());
create policy "change own" on public.progress for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
