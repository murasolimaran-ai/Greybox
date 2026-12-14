-- Enquiries from the contact form on the portfolio website.
-- Only adds new things; no existing table, function or row is changed.
-- Everything runs as one step: if any line fails, nothing is kept.

begin;
set local lock_timeout = '5s';

create table public.project_enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  phone text not null default '' check (phone = '' or phone ~ '^\+?[0-9]{8,15}$'),
  email text not null default '' check (char_length(email) <= 200),
  message text not null check (char_length(message) between 1 and 3000),
  source text not null default '' check (char_length(source) <= 200),
  status text not null default 'new' check (status in ('new', 'contacted', 'closed')),
  created_at timestamptz not null default now(),
  -- There must be a way to reply.
  constraint project_enquiries_contact check (phone <> '' or email <> '')
);

create index project_enquiries_created on public.project_enquiries (created_at desc);
create index project_enquiries_new on public.project_enquiries (created_at) where status = 'new';

-- Visitors can't read or write this table. Only the server adds, only the admin reads.
alter table public.project_enquiries enable row level security;
revoke all on public.project_enquiries from anon, authenticated;
grant select, update, delete on public.project_enquiries to authenticated;
grant select, insert, update, delete on public.project_enquiries to service_role;
create policy admin_all on public.project_enquiries for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- Saves one enquiry and returns its id. The same message from the same contact within ten minutes
-- (a double click, or a second try after a slow answer) returns the first id and adds nothing.
create function public.submit_enquiry(p jsonb) returns uuid
language plpgsql set search_path = '' as $$
declare
  v_phone text := coalesce(p ->> 'phone', '');
  v_email text := coalesce(p ->> 'email', '');
  v_message text := p ->> 'message';
  v_id uuid;
begin
  -- Two copies arriving together wait for each other here.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(concat_ws('|', 'enquiry', v_phone, v_email, v_message), 0));
  select e.id into v_id from public.project_enquiries e
  where e.phone = v_phone and e.email = v_email and e.message = v_message
    and e.created_at > now() - interval '10 minutes'
  order by e.created_at limit 1;
  if v_id is null then
    insert into public.project_enquiries (name, phone, email, message, source)
    values (p ->> 'name', v_phone, v_email, v_message, coalesce(p ->> 'source', ''))
    returning id into v_id;
  end if;
  return v_id;
end $$;

create function public.admin_enquiries(p jsonb default '{}') returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  v_page integer := greatest(coalesce((p ->> 'page')::integer, 1), 1);
  v_q text := lower(btrim(coalesce(p ->> 'q', '')));
  v_status text := coalesce(p ->> 'status', '');
begin
  perform private.require_admin();
  return (
    with matches as (
      select e.* from public.project_enquiries e
      where (v_status = '' or e.status = v_status)
        and (v_q = ''
          or strpos(lower(concat_ws(' ', e.name, e.phone, e.email, e.message)), v_q) > 0)
    )
    select jsonb_build_object(
      'total', (select count(*) from matches),
      'newCount', (select count(*) from public.project_enquiries where status = 'new'),
      'items', (select coalesce(jsonb_agg(jsonb_build_object(
          'id', x.id, 'name', x.name, 'phone', x.phone, 'email', x.email,
          'message', x.message, 'source', x.source, 'status', x.status,
          'createdAt', x.created_at) order by x.created_at desc, x.id), '[]')
        from (select * from matches m order by m.created_at desc, m.id
              limit 25 offset (v_page - 1) * 25) x)));
end $$;

create function public.admin_enquiry_action(p_id uuid, p_action text) returns void
language plpgsql set search_path = '' as $$
begin
  perform private.require_admin();
  if p_action = 'delete' then
    delete from public.project_enquiries where id = p_id;
  elsif p_action in ('new', 'contacted', 'closed') then
    update public.project_enquiries set status = p_action where id = p_id;
  else
    raise exception 'Unknown action';
  end if;
end $$;

revoke all on function public.submit_enquiry(jsonb) from public, anon, authenticated;
grant execute on function public.submit_enquiry(jsonb) to service_role;
revoke all on function public.admin_enquiries(jsonb), public.admin_enquiry_action(uuid, text)
  from public, anon;
grant execute on function public.admin_enquiries(jsonb), public.admin_enquiry_action(uuid, text)
  to authenticated;

commit;

-- Lets the website see the new functions straight away.
notify pgrst, 'reload schema';
