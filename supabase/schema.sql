-- Waitlist storage. Run once in the SQL editor of a Supabase project in an EU region.
-- Not yet run against a real database. Try it in a separate test project first.

create table public.waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and length(email) <= 254),
  consent_text text not null,
  consent_at timestamptz not null default now(),
  salary text check (salary in ('yes', 'maybe', 'second')),
  features text[] not null default '{}',
  premium smallint check (premium in (0, 3, 5, 9)),
  -- For the confirmation mail (double opt-in), which is not built yet.
  confirm_token uuid not null default gen_random_uuid(),
  confirmed_at timestamptz
);

-- Nobody reads or writes the table from the website. Only the owner sees it, in the dashboard.
alter table public.waitlist enable row level security;
revoke all on public.waitlist from anon, authenticated;

create function public.join_waitlist(p_email text, p_consent boolean, p_salary text, p_features text[], p_premium int)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  address text := lower(trim(p_email));
  picks text[] := coalesce(p_features, '{}');
begin
  if p_consent is not true then
    raise exception 'consent required';
  end if;
  if address is null or address !~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' then
    raise exception 'invalid address';
  end if;
  if cardinality(picks) > 3 or not picks <@ array['cashback', 'ai', 'pockets', 'contracts', 'invest', 'cards'] then
    raise exception 'invalid answers';
  end if;
  -- A known address is ignored without a hint, so nobody can test who is on the list.
  insert into public.waitlist (email, consent_text, salary, features, premium)
  values (
    address,
    'Ich bin einverstanden, per E-Mail über Mivo informiert zu werden. Abmeldung jederzeit möglich.',
    p_salary, picks, p_premium
  )
  on conflict (email) do nothing;
end;
$$;

revoke all on function public.join_waitlist(text, boolean, text, text[], int) from public;
grant execute on function public.join_waitlist(text, boolean, text, text[], int) to anon;
