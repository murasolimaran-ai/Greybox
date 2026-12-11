-- Phase 10: subscribers, consent, source tracking and preference links.
-- Preferences live on the subscriber row, so there is no separate preferences table.

alter table public.newsletter_subscribers
  add column name text not null default '',
  add column preference text not null default 'en' check (preference in ('en', 'tl', 'both')),
  add column both_mode text not null default 'preferred' check (both_mode in ('preferred', 'all')),
  add column status text not null default 'active'
    check (status in ('active', 'unsubscribed', 'suppressed')),
  add column suppressed_reason text not null default '',
  add column subscribed_at timestamptz not null default now(),
  add column consent_at timestamptz not null default now(),
  add column consent_source text not null default '',
  add column consent_version text not null default '',
  add column unsubscribed_at timestamptz,
  add column source_type text not null default 'home',
  add column source_translation_id uuid references public.post_translations (id) on delete set null,
  add column source_title text not null default '',
  add column source_url text not null default '',
  add column source_category_id uuid references public.categories (id) on delete set null,
  -- Private link used by the preference and unsubscribe pages.
  add column token uuid not null default gen_random_uuid(),
  add column last_email_status text not null default '';

update public.newsletter_subscribers set
  language = case when language in ('en', 'tl') then language else 'en' end;
update public.newsletter_subscribers set
  preference = language, subscribed_at = created_at, consent_at = created_at,
  consent_source = 'Blog Homepage', consent_version = 'before-consent-text',
  source_title = 'Blog Homepage', source_url = '/blog';

create unique index newsletter_subscribers_token_idx on public.newsletter_subscribers (token);
create index newsletter_subscribers_recent_idx
  on public.newsletter_subscribers (subscribed_at desc, id);
create index newsletter_subscribers_source_idx
  on public.newsletter_subscribers (source_translation_id);
create index newsletter_subscribers_category_idx
  on public.newsletter_subscribers (source_category_id);

create table public.subscriber_events (
  id bigint generated always as identity primary key,
  subscriber_id uuid not null references public.newsletter_subscribers (id) on delete cascade,
  type text not null
    check (type in ('subscribed', 'resubscribed', 'unsubscribed', 'preferences', 'suppressed')),
  language text not null default 'en',
  source_type text not null default '',
  source_translation_id uuid references public.post_translations (id) on delete set null,
  source_title text not null default '',
  source_url text not null default '',
  category_id uuid references public.categories (id) on delete set null,
  consent_version text not null default '',
  created_at timestamptz not null default now()
);
create index subscriber_events_subscriber_idx
  on public.subscriber_events (subscriber_id, created_at desc);
create index subscriber_events_time_idx on public.subscriber_events (type, created_at);
create index subscriber_events_source_idx on public.subscriber_events (source_translation_id);
create index subscriber_events_category_idx on public.subscriber_events (category_id);

insert into public.subscriber_events (subscriber_id, type, language, source_type, source_title,
  source_url, consent_version, created_at)
select id, 'subscribed', language, 'home', source_title, source_url, consent_version, created_at
from public.newsletter_subscribers;

alter table public.subscriber_events enable row level security;
revoke all on public.subscriber_events from anon, authenticated;
grant select, insert, update, delete on public.subscriber_events to service_role, authenticated;
create policy admin_all on public.subscriber_events for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create function private.add_subscriber_event(s public.newsletter_subscribers, p_type text)
returns void language sql set search_path = '' as $$
  insert into public.subscriber_events (subscriber_id, type, language, source_type,
    source_translation_id, source_title, source_url, category_id, consent_version)
  values (s.id, p_type, s.language, s.source_type, s.source_translation_id, s.source_title,
    s.source_url, s.source_category_id, s.consent_version);
$$;

-- Public subscription (server only). Returns new, already, resubscribed or suppressed.
create function public.subscribe_v2(p jsonb) returns text
language plpgsql set search_path = '' as $$
declare
  v_email text := lower(trim(p ->> 'email'));
  v_lang text := case when p ->> 'lang' = 'tl' then 'tl' else 'en' end;
  v_type text := coalesce(nullif(p ->> 'sourceType', ''), 'home');
  v_translation uuid;
  v_category uuid;
  v_title text := 'Blog Homepage';
  v_url text := '/blog';
  s public.newsletter_subscribers;
  v_result text := 'new';
begin
  if v_email is null or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(v_email) > 200 then
    raise exception 'Enter a valid email address';
  end if;

  -- The source is looked up here; titles and addresses are never taken from the browser.
  if v_type = 'article' then
    select a.id, a.title, '/blog/' || a.language || '/' || a.slug, a.category_id, a.language
      into v_translation, v_title, v_url, v_category, v_lang
    from public.published_articles a where a.id = nullif(p ->> 'translationId', '')::uuid;
    if v_translation is null then
      v_type := 'home'; v_title := 'Blog Homepage'; v_url := '/blog';
      v_lang := case when p ->> 'lang' = 'tl' then 'tl' else 'en' end;
    end if;
  elsif v_type = 'category' then
    select c.id, 'Category: ' || c.name, '/blog/category/' || c.slug
      into v_category, v_title, v_url
    from public.categories c where c.slug = p ->> 'categorySlug';
    if v_category is null then
      v_type := 'home'; v_title := 'Blog Homepage'; v_url := '/blog';
    end if;
  elsif v_type = 'language' then
    v_title := case v_lang when 'tl' then 'Tanglish articles' else 'English articles' end;
    v_url := '/blog/' || v_lang;
  else
    v_type := 'home';
  end if;

  insert into public.newsletter_subscribers (email, name, language, preference, source_type,
    source_translation_id, source_title, source_url, source_category_id, consent_source,
    consent_version)
  values (v_email, left(coalesce(trim(p ->> 'name'), ''), 80), v_lang, v_lang, v_type,
    v_translation, v_title, v_url, v_category, v_title, coalesce(p ->> 'consentVersion', ''))
  on conflict (email) do nothing
  returning * into s;

  if s.id is null then
    select * into s from public.newsletter_subscribers where email = v_email for update;
    if s.status = 'active' then return 'already'; end if;
    if s.status = 'suppressed' then return 'suppressed'; end if;
    update public.newsletter_subscribers set
      status = 'active', unsubscribed_at = null, language = v_lang, preference = v_lang,
      name = case when coalesce(trim(p ->> 'name'), '') = '' then name else left(trim(p ->> 'name'), 80) end,
      subscribed_at = now(), consent_at = now(), consent_source = v_title,
      consent_version = coalesce(p ->> 'consentVersion', ''), source_type = v_type,
      source_translation_id = v_translation, source_title = v_title, source_url = v_url,
      source_category_id = v_category
    where id = s.id returning * into s;
    v_result := 'resubscribed';
  end if;

  perform private.add_subscriber_event(s,
    case v_result when 'new' then 'subscribed' else 'resubscribed' end);
  return v_result;
end $$;

-- Kept so the currently deployed form keeps working.
create or replace function public.subscribe(p_email text, p_lang text) returns void
language sql set search_path = '' as $$
  select public.subscribe_v2(jsonb_build_object('email', p_email, 'lang', p_lang));
$$;

create function public.subscriber_by_token(p_token uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('email', s.email, 'status', s.status, 'preference', s.preference,
    'language', s.language, 'bothMode', s.both_mode)
  from public.newsletter_subscribers s where s.token = p_token;
$$;

create function public.subscriber_update(p_token uuid, p_preference text, p_language text,
  p_both_mode text) returns boolean
language plpgsql set search_path = '' as $$
declare s public.newsletter_subscribers;
begin
  update public.newsletter_subscribers set
    preference = p_preference,
    language = case when p_preference = 'both' then p_language else p_preference end,
    both_mode = p_both_mode
  where token = p_token and status = 'active' returning * into s;
  if s.id is null then return false; end if;
  perform private.add_subscriber_event(s, 'preferences');
  return true;
end $$;

create function public.subscriber_unsubscribe(p_token uuid) returns boolean
language plpgsql set search_path = '' as $$
declare s public.newsletter_subscribers;
begin
  select * into s from public.newsletter_subscribers where token = p_token for update;
  if s.id is null then return false; end if;
  if s.status = 'active' then
    update public.newsletter_subscribers set status = 'unsubscribed', unsubscribed_at = now()
    where id = s.id returning * into s;
    perform private.add_subscriber_event(s, 'unsubscribed');
  end if;
  return true;
end $$;

-- Admin ----------------------------------------------------------------------

-- All "today / this week / this month" boundaries are India time.
create function private.local_start(p_unit text) returns timestamptz
language sql stable set search_path = '' as $$
  select date_trunc(p_unit, now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata';
$$;

create function private.subscriber_overview() returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'total', count(*),
    'active', count(*) filter (where status = 'active'),
    'unsubscribed', count(*) filter (where status = 'unsubscribed'),
    'suppressed', count(*) filter (where status = 'suppressed'),
    'today', count(*) filter (where subscribed_at >= private.local_start('day')),
    'week', count(*) filter (where subscribed_at >= private.local_start('week')),
    'month', count(*) filter (where subscribed_at >= private.local_start('month')),
    'en', count(*) filter (where status = 'active' and preference = 'en'),
    'tl', count(*) filter (where status = 'active' and preference = 'tl'),
    'both', count(*) filter (where status = 'active' and preference = 'both'))
  from public.newsletter_subscribers;
$$;

create function public.admin_subscribers(p jsonb default '{}') returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  v_page integer := greatest(coalesce((p ->> 'page')::integer, 1), 1);
  v_size integer := least(greatest(coalesce((p ->> 'size')::integer, 25), 1), 100);
  v_sort text := coalesce(p ->> 'sort', 'newest');
begin
  perform private.require_admin();
  return (
    with matches as (
      select s.id, s.name, s.email, s.preference, s.language, s.status,
        s.subscribed_at as "subscribedAt", s.source_title as "sourceTitle",
        s.source_url as "sourceUrl", s.last_email_status as "lastEmailStatus",
        s.subscribed_at >= private.local_start('day') as "isNew"
      from public.newsletter_subscribers s
      where (coalesce(p ->> 'q', '') = ''
          or strpos(lower(s.name || ' ' || s.email), lower(p ->> 'q')) > 0)
        and (coalesce(p ->> 'status', '') = '' or s.status = p ->> 'status')
        and (coalesce(p ->> 'language', '') = '' or s.preference = p ->> 'language')
        and (coalesce(p ->> 'from', '') = ''
          or s.subscribed_at >= (p ->> 'from')::date::timestamp at time zone 'Asia/Kolkata')
        and (coalesce(p ->> 'to', '') = ''
          or s.subscribed_at < ((p ->> 'to')::date + 1)::timestamp at time zone 'Asia/Kolkata')
    ), sorted as (
      select m.*, row_number() over (order by
        case when v_sort = 'email' then m.email end,
        case when v_sort = 'name' then lower(m.name) end,
        case when v_sort = 'oldest' then m."subscribedAt" end,
        m."subscribedAt" desc, m.id) as n
      from matches m
    )
    select jsonb_build_object(
      'overview', private.subscriber_overview(),
      'total', (select count(*) from matches),
      'items', (select coalesce(jsonb_agg(to_jsonb(x) - 'n' order by x.n), '[]')
        from (select * from sorted order by n limit v_size offset (v_page - 1) * v_size) x)));
end $$;

create function public.admin_subscriber_action(p_id uuid, p_action text) returns void
language plpgsql set search_path = '' as $$
declare s public.newsletter_subscribers;
begin
  perform private.require_admin();
  if p_action = 'delete' then
    delete from public.newsletter_subscribers where id = p_id;
  elsif p_action = 'unsubscribe' then
    update public.newsletter_subscribers set status = 'unsubscribed', unsubscribed_at = now()
    where id = p_id and status = 'active' returning * into s;
    if s.id is not null then perform private.add_subscriber_event(s, 'unsubscribed'); end if;
  else
    raise exception 'Unknown action';
  end if;
  -- The admin can never re-subscribe someone: only the reader can give consent.
end $$;

revoke all on function private.add_subscriber_event(public.newsletter_subscribers, text),
  private.local_start(text), private.subscriber_overview() from public;
grant execute on function private.add_subscriber_event(public.newsletter_subscribers, text),
  private.local_start(text), private.subscriber_overview() to authenticated, service_role;

revoke all on function public.subscribe_v2(jsonb), public.subscriber_by_token(uuid),
  public.subscriber_update(uuid, text, text, text), public.subscriber_unsubscribe(uuid)
  from public, anon, authenticated;
grant execute on function public.subscribe_v2(jsonb), public.subscriber_by_token(uuid),
  public.subscriber_update(uuid, text, text, text), public.subscriber_unsubscribe(uuid)
  to service_role;
revoke all on function public.admin_subscribers(jsonb), public.admin_subscriber_action(uuid, text)
  from public, anon;
grant execute on function public.admin_subscribers(jsonb), public.admin_subscriber_action(uuid, text)
  to authenticated;
