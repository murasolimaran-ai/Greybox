-- Phase 11: newsletter campaigns, batches, recipients and delivery events.
-- The recipient rows are the email queue.

create table public.newsletter_campaigns (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('AUTO_PUBLISH', 'MANUAL_NEWSLETTER')),
  name text not null check (char_length(name) between 1 and 200),
  group_id uuid references public.posts (id) on delete set null,
  translation_id uuid references public.post_translations (id) on delete set null,
  language text not null check (language in ('en', 'tl', 'both')),
  -- What was sent, per language, frozen when the campaign was created.
  articles jsonb not null,
  audience jsonb not null default '{}',
  intro text not null default '',
  ordering text not null default 'oldest' check (ordering in ('oldest', 'newest')),
  total_eligible integer not null default 0,
  first_batch_size integer not null check (first_batch_size between 1 and 1000),
  batch_size integer not null check (batch_size between 1 and 1000),
  interval_hours integer not null check (interval_hours between 1 and 720),
  status text not null default 'active'
    check (status in ('active', 'paused', 'completed', 'cancelled')),
  hold_reason text not null default '',
  client_key uuid unique,
  created_by uuid,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  completed_at timestamptz
);
create index newsletter_campaigns_group_idx on public.newsletter_campaigns (group_id);
create index newsletter_campaigns_created_idx on public.newsletter_campaigns (created_at desc);
-- One automatic campaign per article version, ever.
create unique index newsletter_campaigns_auto_idx on public.newsletter_campaigns (translation_id)
  where type = 'AUTO_PUBLISH';

create table public.newsletter_batches (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.newsletter_campaigns (id) on delete cascade,
  number integer not null,
  scheduled_at timestamptz not null,
  started_at timestamptz,
  completed_at timestamptz,
  status text not null default 'scheduled'
    check (status in ('scheduled', 'sending', 'completed', 'cancelled')),
  unique (campaign_id, number)
);
create index newsletter_batches_due_idx on public.newsletter_batches (scheduled_at)
  where status in ('scheduled', 'sending');

create table public.newsletter_recipients (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.newsletter_campaigns (id) on delete cascade,
  batch_id uuid not null references public.newsletter_batches (id) on delete cascade,
  subscriber_id uuid references public.newsletter_subscribers (id) on delete set null,
  language text not null check (language in ('en', 'tl')),
  email text not null,
  token uuid not null,
  position integer not null,
  status text not null default 'queued' check (status in ('queued', 'sending', 'sent',
    'delivered', 'soft_bounced', 'hard_bounced', 'failed', 'suppressed', 'unsubscribed',
    'cancelled', 'unknown')),
  attempts integer not null default 0,
  send_key uuid,
  first_attempt_at timestamptz,
  locked_at timestamptz,
  sent_at timestamptz,
  delivered_at timestamptz,
  failed_at timestamptz,
  provider_message_id text unique,
  error_code text not null default '',
  error_message text not null default '',
  last_event_at timestamptz,
  unique (campaign_id, subscriber_id, language)
);
create index newsletter_recipients_batch_idx
  on public.newsletter_recipients (batch_id, status, position);
create index newsletter_recipients_subscriber_idx on public.newsletter_recipients (subscriber_id);
create index newsletter_recipients_key_idx on public.newsletter_recipients (send_key);
create index newsletter_recipients_stuck_idx on public.newsletter_recipients (locked_at)
  where status = 'sending';

create table public.email_events (
  id bigint generated always as identity primary key,
  event_id text not null unique,
  provider_message_id text not null,
  type text not null,
  bounce_type text not null default '',
  message text not null default '',
  created_at timestamptz not null default now()
);
create index email_events_message_idx on public.email_events (provider_message_id);

-- Emails counted against the provider's daily and monthly limit (UTC days).
create table public.email_usage (
  day date primary key,
  sent integer not null default 0
);

do $$
declare t text;
begin
  foreach t in array array['newsletter_campaigns', 'newsletter_batches', 'newsletter_recipients',
    'email_events', 'email_usage'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to service_role, authenticated', t);
    execute format('create policy admin_all on public.%I for all to authenticated '
      'using ((select private.is_admin())) with check ((select private.is_admin()))', t);
  end loop;
end $$;

create trigger newsletter_campaigns_audit
  after insert or delete or update of status on public.newsletter_campaigns
  for each row execute function private.audit();

-- Deleting a subscriber also removes their address from campaign history.
create function private.forget_subscriber() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.newsletter_recipients set email = 'deleted subscriber'
  where subscriber_id = old.id;
  return old;
end $$;
revoke all on function private.forget_subscriber() from public;
create trigger newsletter_subscribers_forget before delete on public.newsletter_subscribers
  for each row execute function private.forget_subscriber();

create function private.newsletter_settings() returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('autoPublish', false, 'firstBatch', 99, 'batchSize', 100,
      'intervalHours', 24, 'dailyLimit', 100, 'monthlyLimit', 3000)
    || coalesce((select value from public.site_settings where key = 'newsletter'), '{}');
$$;

-- Who receives which language version. Only active subscribers.
create function private.audience(p_group uuid, p_languages text[], p_audience jsonb)
returns table (subscriber_id uuid, language text, email text, token uuid, subscribed_at timestamptz)
language sql stable set search_path = '' as $$
  with published as (
    select a.language from public.published_articles a where a.translation_group_id = p_group
  )
  select s.id, v.language, s.email, s.token, s.subscribed_at
  from public.newsletter_subscribers s
  cross join unnest(p_languages) v (language)
  where s.status = 'active'
    and s.email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
    and case coalesce(p_audience ->> 'mode', 'all')
      when 'en' then s.preference = 'en'
      when 'tl' then s.preference = 'tl'
      when 'both' then s.preference = 'both'
      when 'categories' then s.source_category_id::text in
        (select jsonb_array_elements_text(coalesce(p_audience -> 'categoryIds', '[]')))
      when 'custom' then s.id::text in
        (select jsonb_array_elements_text(coalesce(p_audience -> 'subscriberIds', '[]')))
      else true
    end
    and case
      when s.preference <> 'both' then s.preference = v.language
      when s.both_mode = 'all' then true
      -- One email only: the preferred language, unless the article has no such version.
      else v.language = s.language
        or not exists (select 1 from published p where p.language = s.language)
    end
    -- Automatic notices: a one-email reader is not told twice about one article.
    and not (coalesce((p_audience ->> 'auto')::boolean, false)
      and s.preference = 'both' and s.both_mode = 'preferred'
      and exists (select 1 from public.newsletter_recipients r
        join public.newsletter_campaigns c on c.id = r.campaign_id
        where r.subscriber_id = s.id and c.group_id = p_group and c.type = 'AUTO_PUBLISH'
          and r.language <> v.language));
$$;

create function private.article_snapshot(p_translation uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('translationId', a.id, 'language', a.language, 'title', a.title,
    'summary', a.summary, 'slug', a.slug, 'category', coalesce(a.category_name, ''),
    'author', coalesce((select name from public.admin_profile), 'GreyBox'),
    'publishedAt', a.published_at,
    'image', private.asset_json(coalesce(a.featured_asset_id, a.thumbnail_asset_id)) ->> 'path')
  from public.published_articles a where a.id = p_translation;
$$;

-- Shared by the manual wizard and automatic publishing.
create function private.create_campaign(p jsonb) returns uuid
language plpgsql set search_path = '' as $$
declare
  v_ids uuid[] := array(select value::uuid from jsonb_array_elements_text(p -> 'translationIds'));
  v_settings jsonb := private.newsletter_settings();
  v_first integer := coalesce((p ->> 'firstBatch')::integer, (v_settings ->> 'firstBatch')::integer);
  v_size integer := coalesce((p ->> 'batchSize')::integer, (v_settings ->> 'batchSize')::integer);
  v_hours integer := coalesce((p ->> 'intervalHours')::integer, (v_settings ->> 'intervalHours')::integer);
  v_order text := case when p ->> 'ordering' = 'newest' then 'newest' else 'oldest' end;
  v_articles jsonb;
  v_languages text[];
  v_group uuid;
  v_groups integer;
  v_id uuid;
  v_total integer;
begin
  select jsonb_object_agg(a.language, private.article_snapshot(a.id)), array_agg(a.language),
    (array_agg(a.translation_group_id))[1], count(distinct a.translation_group_id)
  into v_articles, v_languages, v_group, v_groups
  from public.published_articles a where a.id = any (v_ids);
  if v_articles is null or cardinality(v_languages) <> cardinality(v_ids) then
    raise exception 'Only published articles can be sent';
  end if;
  if v_groups <> 1 then raise exception 'Choose versions of one article'; end if;

  insert into public.newsletter_campaigns (type, name, group_id, translation_id, language, articles,
    audience, intro, ordering, first_batch_size, batch_size, interval_hours, client_key, created_by)
  values (
    coalesce(p ->> 'type', 'MANUAL_NEWSLETTER'),
    left(coalesce(nullif(trim(p ->> 'name'), ''),
      v_articles -> v_languages[1] ->> 'title'), 200),
    v_group, case when cardinality(v_ids) = 1 then v_ids[1] end,
    case when cardinality(v_ids) > 1 then 'both' else v_languages[1] end,
    v_articles, coalesce(p -> 'audience', '{}'), left(coalesce(p ->> 'intro', ''), 1000), v_order,
    v_first, v_size, v_hours, nullif(p ->> 'clientKey', '')::uuid, (select auth.uid()))
  returning id into v_id;

  -- Stable order, then cut into the first batch and the following ones.
  with ordered as (
    select x.*, row_number() over (order by
      case when v_order = 'oldest' then x.subscribed_at end,
      case when v_order = 'newest' then x.subscribed_at end desc,
      x.subscriber_id, x.language) as n
    from private.audience(v_group, v_languages, coalesce(p -> 'audience', '{}')) x
  ), numbered as (
    select o.*, case when o.n <= v_first then 1
      else 2 + ((o.n - v_first - 1) / v_size)::integer end as batch
    from ordered o
  ), batches as (
    insert into public.newsletter_batches (campaign_id, number, scheduled_at)
    select v_id, b.batch, now() + make_interval(hours => (b.batch - 1) * v_hours)
    from (select distinct batch from numbered) b
    returning id, number
  )
  insert into public.newsletter_recipients (campaign_id, batch_id, subscriber_id, language, email,
    token, position)
  select v_id, b.id, n.subscriber_id, n.language, n.email, n.token, n.n
  from numbered n join batches b on b.number = n.batch;
  get diagnostics v_total = row_count;

  update public.newsletter_campaigns set total_eligible = v_total,
    status = case when v_total = 0 then 'completed' else status end,
    completed_at = case when v_total = 0 then now() end
  where id = v_id;
  return v_id;
end $$;

-- Automatic notification: marked on first publication only. -----------------
alter table public.post_translations add column notify_pending boolean not null default false;

create function private.mark_notify() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.first_published_at is null then
    new.notify_pending := false;
  elsif old.first_published_at is null and new.status in ('published', 'scheduled') then
    new.notify_pending := coalesce((private.newsletter_settings() ->> 'autoPublish')::boolean, false);
  end if;
  return new;
end $$;
revoke all on function private.mark_notify() from public;
create trigger post_translations_notify before update on public.post_translations
  for each row execute function private.mark_notify();

create function private.create_auto_campaigns() returns void
language plpgsql set search_path = '' as $$
declare t record;
begin
  for t in
    select id from public.post_translations
    where notify_pending and private.is_visible(status, publish_at, live_revision_id)
    for update skip locked
  loop
    if coalesce((private.newsletter_settings() ->> 'autoPublish')::boolean, false)
      and not exists (select 1 from public.newsletter_campaigns
                      where translation_id = t.id and type = 'AUTO_PUBLISH') then
      perform private.create_campaign(jsonb_build_object(
        'type', 'AUTO_PUBLISH', 'translationIds', jsonb_build_array(t.id),
        'audience', jsonb_build_object('mode', 'all', 'auto', true)));
    end if;
    update public.post_translations set notify_pending = false where id = t.id;
  end loop;
end $$;

-- Sending quota --------------------------------------------------------------
create function private.quota_left() returns integer
language sql stable set search_path = '' as $$
  select greatest(least(
    (private.newsletter_settings() ->> 'dailyLimit')::integer
      - coalesce((select sent from public.email_usage
                  where day = (now() at time zone 'utc')::date), 0),
    (private.newsletter_settings() ->> 'monthlyLimit')::integer
      - coalesce((select sum(sent)::integer from public.email_usage
                  where day >= date_trunc('month', now() at time zone 'utc')::date), 0)
  ), 0);
$$;

create function private.count_email(p_n integer) returns void
language sql set search_path = '' as $$
  insert into public.email_usage as u (day, sent)
  values ((now() at time zone 'utc')::date, greatest(p_n, 0))
  on conflict (day) do update set sent = greatest(u.sent + p_n, 0);
$$;

create function public.nl_reserve(p_n integer) returns boolean
language plpgsql set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('gb-newsletter'));
  if private.quota_left() < p_n then return false; end if;
  perform private.count_email(p_n);
  return true;
end $$;

-- Worker ---------------------------------------------------------------------

create function private.finish(p_campaign uuid) returns void
language sql set search_path = '' as $$
  update public.newsletter_batches b set status = 'completed', completed_at = now()
  where b.campaign_id = p_campaign and b.status in ('scheduled', 'sending')
    and not exists (select 1 from public.newsletter_recipients r
                    where r.batch_id = b.id and r.status in ('queued', 'sending'));
  update public.newsletter_campaigns c set status = 'completed', completed_at = now(), hold_reason = ''
  where c.id = p_campaign and c.status in ('active', 'paused')
    and not exists (select 1 from public.newsletter_batches b
                    where b.campaign_id = c.id and b.status in ('scheduled', 'sending'));
$$;

-- Hands out the next group of at most 100 emails, or null when nothing is due.
-- A group keeps its key until the provider has answered, so a retry cannot send twice.
create function public.nl_claim() returns jsonb
language plpgsql set search_path = '' as $$
declare
  c public.newsletter_campaigns;
  b public.newsletter_batches;
  v_key uuid;
  v_ids uuid[];
  v_left integer;
  v_tries integer := 0;
begin
  perform pg_advisory_xact_lock(hashtext('gb-newsletter'));
  perform private.create_auto_campaigns();

  -- Interrupted sends: retry inside the provider's 24 hour memory, otherwise flag.
  update public.newsletter_recipients set
    status = case when first_attempt_at > now() - interval '23 hours' then 'queued' else 'unknown' end,
    error_message = case when first_attempt_at > now() - interval '23 hours' then error_message
      else 'The result of this send is unknown. It is not retried automatically.' end,
    locked_at = null
  where status = 'sending' and locked_at < now() - interval '5 minutes';

  loop
    v_tries := v_tries + 1;
    exit when v_tries > 50;

    select x.* into b from public.newsletter_batches x
    join public.newsletter_campaigns y on y.id = x.campaign_id and y.status = 'active'
    where x.status in ('scheduled', 'sending') and x.scheduled_at <= now()
      -- Batches of one campaign go in order.
      and not exists (select 1 from public.newsletter_batches p
        where p.campaign_id = x.campaign_id and p.number < x.number
          and p.status in ('scheduled', 'sending'))
      and not exists (select 1 from public.newsletter_recipients r
        where r.batch_id = x.id and r.status = 'sending')
    order by x.scheduled_at, y.created_at limit 1;
    if b.id is null then return null; end if;
    select * into c from public.newsletter_campaigns where id = b.campaign_id for update;

    -- Consent is checked again at the moment of sending.
    update public.newsletter_recipients r set
      status = case when s.status = 'suppressed' then 'suppressed' else 'unsubscribed' end,
      send_key = null
    from public.newsletter_recipients q
    left join public.newsletter_subscribers s on s.id = q.subscriber_id
    where r.id = q.id and q.batch_id = b.id and q.status = 'queued'
      and (s.id is null or s.status <> 'active');

    select send_key into v_key from public.newsletter_recipients
    where batch_id = b.id and status = 'queued' and send_key is not null
    order by position limit 1;

    if v_key is not null then
      v_ids := array(select id from public.newsletter_recipients
                     where send_key = v_key and status = 'queued' order by position);
      exit;
    end if;

    v_ids := array(select id from public.newsletter_recipients
                   where batch_id = b.id and status = 'queued' order by position limit 100);
    if cardinality(v_ids) = 0 then
      perform private.finish(c.id);
      b := null;
      continue;
    end if;

    v_left := private.quota_left();
    if v_left = 0 then
      update public.newsletter_campaigns
      set hold_reason = 'Waiting: the email sending limit is used up. It continues after 05:30 IST.'
      where status = 'active' and id = c.id;
      return null;
    end if;
    v_ids := v_ids[1:v_left];
    v_key := gen_random_uuid();
    perform private.count_email(cardinality(v_ids));
    exit;
  end loop;
  if v_key is null or b.id is null then return null; end if;

  update public.newsletter_recipients set status = 'sending', send_key = v_key, locked_at = now(),
    first_attempt_at = coalesce(first_attempt_at, now()), attempts = attempts + 1
  where id = any (v_ids);

  -- Following batches are measured from when this one actually started.
  if b.started_at is null then
    update public.newsletter_batches set started_at = now(), status = 'sending' where id = b.id;
    update public.newsletter_batches set
      scheduled_at = now() + make_interval(hours => (number - b.number) * c.interval_hours)
    where campaign_id = c.id and number > b.number and status = 'scheduled';
  end if;
  update public.newsletter_campaigns
  set started_at = coalesce(started_at, now()), hold_reason = ''
  where id = c.id;

  return jsonb_build_object(
    'sendKey', v_key, 'campaignId', c.id, 'intro', c.intro, 'articles', c.articles,
    'recipients', (select jsonb_agg(jsonb_build_object('id', r.id, 'email', r.email,
        'token', r.token, 'language', r.language) order by r.position)
      from public.newsletter_recipients r where r.id = any (v_ids)));
end $$;

create function private.apply_event(p_message text, p_type text, p_bounce text, p_detail text)
returns void language plpgsql set search_path = '' as $$
declare
  r public.newsletter_recipients;
  s public.newsletter_subscribers;
  v_status text;
  v_reason text;
begin
  select * into r from public.newsletter_recipients
  where provider_message_id = p_message for update;
  if r.id is null then return; end if;

  v_status := case p_type
    when 'email.delivered' then 'delivered'
    when 'email.delivery_delayed' then 'soft_bounced'
    when 'email.bounced' then
      case when lower(p_bounce) in ('transient', 'temporary', 'soft') then 'soft_bounced'
      else 'hard_bounced' end
    when 'email.complained' then 'suppressed'
    when 'email.suppressed' then 'suppressed'
    when 'email.failed' then 'failed'
  end;
  if v_status is null then return; end if;
  -- Late or out-of-order events never undo a final result.
  if r.status in ('hard_bounced', 'suppressed') then return; end if;
  if r.status = 'delivered' and p_type <> 'email.complained' then return; end if;

  update public.newsletter_recipients set
    status = v_status, last_event_at = now(),
    delivered_at = case when v_status = 'delivered' then now() else delivered_at end,
    failed_at = case when v_status in ('hard_bounced', 'failed', 'suppressed') then now()
      else failed_at end,
    error_code = case when v_status = 'delivered' then '' else p_type end,
    error_message = case when v_status = 'delivered' then '' else left(p_detail, 500) end
  where id = r.id;
  update public.newsletter_subscribers set last_email_status = v_status where id = r.subscriber_id;

  v_reason := case
    when p_type = 'email.complained' then 'Spam complaint'
    when v_status = 'hard_bounced' then 'Hard bounce'
    when p_type = 'email.suppressed' then 'Suppressed by the email provider'
  end;
  if v_reason is not null then
    update public.newsletter_subscribers set status = 'suppressed', suppressed_reason = v_reason
    where id = r.subscriber_id and status <> 'suppressed' returning * into s;
    if s.id is not null then perform private.add_subscriber_event(s, 'suppressed'); end if;
  end if;
end $$;

-- The provider accepted these. Accepted is "sent", not "delivered".
create function public.nl_sent(p_results jsonb) returns void
language plpgsql set search_path = '' as $$
declare
  x record;
  e record;
  v_campaign uuid;
begin
  for x in select * from jsonb_to_recordset(p_results) as t (id uuid, "messageId" text) loop
    update public.newsletter_recipients set status = 'sent', sent_at = now(),
      provider_message_id = x."messageId", locked_at = null, error_code = '', error_message = ''
    where id = x.id and status in ('sending', 'queued', 'unknown')
    returning campaign_id into v_campaign;
    update public.newsletter_subscribers s set last_email_status = 'sent'
    from public.newsletter_recipients r where r.id = x.id and s.id = r.subscriber_id;
    -- A webhook can arrive before this answer is stored.
    for e in select * from public.email_events where provider_message_id = x."messageId" order by id loop
      perform private.apply_event(e.provider_message_id, e.type, e.bounce_type, e.message);
    end loop;
  end loop;
  if v_campaign is not null then perform private.finish(v_campaign); end if;
end $$;

-- p_kind: retry (temporary, same key), hold (nothing was accepted, pause the campaign),
-- quota (try again tomorrow), unknown (may already be sent, so never retried).
create function public.nl_failed(p_key uuid, p_kind text, p_code text, p_message text) returns void
language plpgsql set search_path = '' as $$
declare
  v_campaign uuid;
  v_count integer;
begin
  select campaign_id, count(*) into v_campaign, v_count
  from public.newsletter_recipients where send_key = p_key and status = 'sending'
  group by campaign_id;
  if v_campaign is null then return; end if;

  if p_kind = 'unknown' then
    update public.newsletter_recipients set status = 'unknown', locked_at = null,
      error_code = left(p_code, 100), error_message = left(p_message, 500)
    where send_key = p_key and status = 'sending';
  elsif p_kind = 'retry' then
    update public.newsletter_recipients set
      status = case when attempts >= 5 then 'failed' else 'queued' end,
      failed_at = case when attempts >= 5 then now() end,
      locked_at = null, error_code = left(p_code, 100), error_message = left(p_message, 500)
    where send_key = p_key and status = 'sending';
  else
    update public.newsletter_recipients set status = 'queued', send_key = null, locked_at = null,
      first_attempt_at = null, error_code = left(p_code, 100), error_message = left(p_message, 500)
    where send_key = p_key and status = 'sending';
    perform private.count_email(-v_count);
    update public.newsletter_campaigns set
      status = case when p_kind = 'hold' then 'paused' else status end,
      hold_reason = left(p_message, 300)
    where id = v_campaign;
    if p_kind = 'quota' then
      -- Fill today's counter so the worker waits for the next day.
      perform private.count_email(private.quota_left());
    end if;
  end if;
  -- Nothing is left waiting in a campaign that was cancelled meanwhile.
  update public.newsletter_recipients r set status = 'cancelled', send_key = null
  from public.newsletter_campaigns c
  where c.id = r.campaign_id and c.id = v_campaign and c.status = 'cancelled' and r.status = 'queued';
  perform private.finish(v_campaign);
end $$;

create function public.nl_event(p_event_id text, p_type text, p_message_id text, p_bounce text,
  p_detail text) returns void
language plpgsql set search_path = '' as $$
declare v_rows integer;
begin
  insert into public.email_events (event_id, provider_message_id, type, bounce_type, message)
  values (p_event_id, p_message_id, p_type, coalesce(p_bounce, ''), left(coalesce(p_detail, ''), 500))
  on conflict (event_id) do nothing;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then return; end if;
  perform private.apply_event(p_message_id, p_type, coalesce(p_bounce, ''), coalesce(p_detail, ''));
end $$;

-- Admin ----------------------------------------------------------------------

create function public.admin_newsletter_settings() returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform private.require_admin();
  return private.newsletter_settings()
    || jsonb_build_object('quotaLeft', private.quota_left());
end $$;

create function public.admin_save_newsletter_settings(p jsonb) returns void
language plpgsql set search_path = '' as $$
declare v jsonb;
begin
  perform private.require_admin();
  v := jsonb_build_object(
    'autoPublish', coalesce((p ->> 'autoPublish')::boolean, false),
    'firstBatch', least(greatest((p ->> 'firstBatch')::integer, 1), 1000),
    'batchSize', least(greatest((p ->> 'batchSize')::integer, 1), 1000),
    'intervalHours', least(greatest((p ->> 'intervalHours')::integer, 1), 720),
    'dailyLimit', greatest((p ->> 'dailyLimit')::integer, 1),
    'monthlyLimit', greatest((p ->> 'monthlyLimit')::integer, 1));
  insert into public.site_settings (key, value, is_public) values ('newsletter', v, false)
  on conflict (key) do update set value = excluded.value, is_public = false;
end $$;

create function public.admin_snapshot(p_translation uuid) returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform private.require_admin();
  return private.article_snapshot(p_translation);
end $$;

-- Published articles that can be sent, grouped with their language versions.
create function public.admin_sendable(p_q text default '') returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform private.require_admin();
  return (
    select coalesce(jsonb_agg(to_jsonb(g) order by g."publishedAt" desc), '[]') from (
      select a.translation_group_id as "groupId", max(a.published_at) as "publishedAt",
        jsonb_agg(private.article_snapshot(a.id) order by a.language) as versions,
        (select coalesce(jsonb_agg(jsonb_build_object('name', c.name, 'type', c.type,
            'createdAt', c.created_at) order by c.created_at desc), '[]')
          from public.newsletter_campaigns c
          where c.group_id = a.translation_group_id and c.status <> 'cancelled') as campaigns
      from public.published_articles a
      group by a.translation_group_id
      having coalesce(p_q, '') = '' or bool_or(strpos(lower(a.title), lower(p_q)) > 0)
      order by max(a.published_at) desc limit 30
    ) g);
end $$;

create function public.admin_audience_count(p jsonb) returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform private.require_admin();
  return (
    with versions as (
      select a.language, a.translation_group_id as g from public.published_articles a
      where a.id::text in (select jsonb_array_elements_text(p -> 'translationIds'))
    ), people as (
      select x.* from private.audience((select g from versions limit 1),
        array(select language from versions), coalesce(p -> 'audience', '{}')) x
    )
    select jsonb_build_object('emails', count(*), 'subscribers', count(distinct subscriber_id),
      'quotaLeft', private.quota_left())
    from people);
end $$;

create function public.admin_create_campaign(p jsonb) returns uuid
language plpgsql set search_path = '' as $$
declare v_id uuid;
begin
  perform private.require_admin();
  -- A double click or a repeated request returns the same campaign.
  select id into v_id from public.newsletter_campaigns
  where client_key = nullif(p ->> 'clientKey', '')::uuid;
  if v_id is not null then return v_id; end if;

  if not coalesce((p ->> 'confirmDuplicate')::boolean, false) and exists (
    select 1 from public.newsletter_campaigns c
    join public.published_articles a on a.translation_group_id = c.group_id
    where c.status <> 'cancelled'
      and a.id::text in (select jsonb_array_elements_text(p -> 'translationIds'))
      and (c.language = 'both' or c.language = a.language)
  ) then
    raise exception 'This article already has a newsletter. Confirm that you want to send it again.';
  end if;

  v_id := private.create_campaign(p || jsonb_build_object('type', 'MANUAL_NEWSLETTER'));
  if exists (select 1 from public.newsletter_campaigns where id = v_id and total_eligible = 0) then
    raise exception 'No active subscriber matches this audience';
  end if;
  return v_id;
end $$;

create function private.campaign_json(c public.newsletter_campaigns) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
      'id', c.id, 'name', c.name, 'type', c.type, 'language', c.language, 'status', c.status,
      'holdReason', c.hold_reason, 'audience', c.audience, 'eligible', c.total_eligible,
      'createdAt', c.created_at, 'startedAt', c.started_at, 'completedAt', c.completed_at,
      'firstBatchSize', c.first_batch_size, 'batchSize', c.batch_size,
      'intervalHours', c.interval_hours,
      'article', (select value ->> 'title' from jsonb_each(c.articles) order by key limit 1),
      'batches', (select count(*) from public.newsletter_batches b where b.campaign_id = c.id),
      'currentBatch', (select max(number) from public.newsletter_batches b
        where b.campaign_id = c.id and b.started_at is not null),
      'nextAt', case when c.status = 'active' then
        (select min(scheduled_at) from public.newsletter_batches b
         where b.campaign_id = c.id and b.status = 'scheduled') end)
    || (select jsonb_build_object(
          'queued', count(*) filter (where status in ('queued', 'sending')),
          'sent', count(*) filter (where sent_at is not null),
          'delivered', count(*) filter (where status = 'delivered'),
          'failed', count(*) filter (where status in ('failed', 'unknown')),
          'bounced', count(*) filter (where status in ('soft_bounced', 'hard_bounced')),
          'suppressed', count(*) filter (where status in ('suppressed', 'unsubscribed')))
        from public.newsletter_recipients r where r.campaign_id = c.id);
$$;

create function public.admin_campaigns(p_page integer default 1) returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform private.require_admin();
  return jsonb_build_object(
    'total', (select count(*) from public.newsletter_campaigns),
    'quotaLeft', private.quota_left(),
    'items', (select coalesce(jsonb_agg(private.campaign_json(x::public.newsletter_campaigns)
        order by x.created_at desc), '[]')
      from (select * from public.newsletter_campaigns order by created_at desc
            limit 20 offset (greatest(p_page, 1) - 1) * 20) x));
end $$;

create function public.admin_campaign(p_id uuid, p_batch integer default null,
  p_status text default '', p_page integer default 1) returns jsonb
language plpgsql stable set search_path = '' as $$
declare c public.newsletter_campaigns;
begin
  perform private.require_admin();
  select * into c from public.newsletter_campaigns where id = p_id;
  if c.id is null then return null; end if;
  return private.campaign_json(c) || jsonb_build_object(
    'intro', c.intro, 'articles', c.articles,
    'batchList', (select coalesce(jsonb_agg(to_jsonb(x) order by x.number), '[]') from (
      select b.number, b.status, b.scheduled_at as "scheduledAt", b.started_at as "startedAt",
        b.completed_at as "completedAt", count(r.id) as recipients,
        count(*) filter (where r.sent_at is not null) as sent,
        count(*) filter (where r.status = 'delivered') as delivered,
        count(*) filter (where r.status in ('failed', 'unknown', 'hard_bounced')) as failed
      from public.newsletter_batches b
      left join public.newsletter_recipients r on r.batch_id = b.id
      where b.campaign_id = c.id group by b.id) x),
    'recipients', (
      with matches as (
        select r.id, r.email, r.language, r.status, b.number as batch, r.sent_at as "sentAt",
          r.delivered_at as "deliveredAt", r.error_message as error, r.position,
          r.provider_message_id as "messageId"
        from public.newsletter_recipients r
        join public.newsletter_batches b on b.id = r.batch_id
        where r.campaign_id = c.id
          and (p_batch is null or b.number = p_batch)
          and (coalesce(p_status, '') = ''
            or (p_status = 'problems'
              and r.status in ('failed', 'unknown', 'soft_bounced', 'hard_bounced'))
            or r.status = p_status)
      )
      select jsonb_build_object('total', (select count(*) from matches),
        'items', (select coalesce(jsonb_agg(to_jsonb(m) order by m.position), '[]')
          from (select * from matches order by position
                limit 50 offset (greatest(p_page, 1) - 1) * 50) m))));
end $$;

create function public.admin_campaign_action(p_id uuid, p_action text) returns void
language plpgsql set search_path = '' as $$
declare
  c public.newsletter_campaigns;
  v_first integer;
  v_start timestamptz;
  v_batch uuid;
begin
  perform private.require_admin();
  perform pg_advisory_xact_lock(hashtext('gb-newsletter'));
  select * into c from public.newsletter_campaigns where id = p_id for update;
  if c.id is null then raise exception 'Campaign not found'; end if;

  if p_action = 'pause' and c.status = 'active' then
    update public.newsletter_campaigns set status = 'paused' where id = c.id;

  elsif p_action = 'resume' and c.status = 'paused' then
    update public.newsletter_campaigns set status = 'active', hold_reason = '' where id = c.id;
    -- Overdue batches do not all fire at once.
    select number, greatest(scheduled_at, now()) into v_first, v_start
    from public.newsletter_batches where campaign_id = c.id and status = 'scheduled'
    order by number limit 1;
    update public.newsletter_batches set
      scheduled_at = v_start + make_interval(hours => (number - v_first) * c.interval_hours)
    where campaign_id = c.id and status = 'scheduled';

  elsif p_action = 'cancel' and c.status in ('active', 'paused') then
    update public.newsletter_recipients set status = 'cancelled', send_key = null
    where campaign_id = c.id and status = 'queued';
    update public.newsletter_batches b set status = 'cancelled'
    where b.campaign_id = c.id and b.status in ('scheduled', 'sending');
    update public.newsletter_campaigns set status = 'cancelled', hold_reason = '',
      completed_at = now() where id = c.id;

  elsif p_action = 'retry' and c.status in ('active', 'paused', 'completed') then
    if not exists (select 1 from public.newsletter_recipients r
                   join public.newsletter_subscribers s on s.id = r.subscriber_id
                   where r.campaign_id = c.id and r.status = 'failed' and s.status = 'active') then
      raise exception 'There are no failed emails that can be retried';
    end if;
    insert into public.newsletter_batches (campaign_id, number, scheduled_at)
    select c.id, max(number) + 1, now() from public.newsletter_batches where campaign_id = c.id
    returning id into v_batch;
    -- Only failed sends. Delivered, bounced and unconfirmed ones are never resent.
    update public.newsletter_recipients r set status = 'queued', batch_id = v_batch,
      send_key = null, attempts = 0, first_attempt_at = null, provider_message_id = null,
      sent_at = null, failed_at = null, error_code = '', error_message = ''
    from public.newsletter_subscribers s
    where s.id = r.subscriber_id and s.status = 'active'
      and r.campaign_id = c.id and r.status = 'failed';
    update public.newsletter_campaigns set status = 'active', completed_at = null,
      hold_reason = '' where id = c.id;
  else
    raise exception 'This is not possible while the campaign is %', c.status;
  end if;
  perform private.finish(c.id);
end $$;

create function public.admin_subscriber(p_id uuid) returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform private.require_admin();
  return (
    select jsonb_build_object(
      'id', s.id, 'name', s.name, 'email', s.email, 'preference', s.preference,
      'language', s.language, 'bothMode', s.both_mode, 'status', s.status,
      'suppressedReason', s.suppressed_reason, 'subscribedAt', s.subscribed_at,
      'createdAt', s.created_at, 'consentAt', s.consent_at, 'consentSource', s.consent_source,
      'consentVersion', s.consent_version, 'unsubscribedAt', s.unsubscribed_at,
      'sourceTitle', s.source_title, 'sourceUrl', s.source_url,
      'lastEmailStatus', s.last_email_status,
      'events', (select coalesce(jsonb_agg(jsonb_build_object('type', e.type,
          'sourceTitle', e.source_title, 'createdAt', e.created_at)
          order by e.created_at desc, e.id desc), '[]')
        from public.subscriber_events e where e.subscriber_id = s.id),
      'totals', (select jsonb_build_object('campaigns', count(distinct campaign_id),
          'sent', count(*) filter (where sent_at is not null),
          'delivered', count(*) filter (where status = 'delivered'),
          'failed', count(*) filter (where status in ('failed', 'unknown', 'hard_bounced')))
        from public.newsletter_recipients r where r.subscriber_id = s.id),
      'campaigns', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from (
        select c.id, c.name, r.language, r.status, r.sent_at as "sentAt"
        from public.newsletter_recipients r
        join public.newsletter_campaigns c on c.id = r.campaign_id
        where r.subscriber_id = s.id order by c.created_at desc limit 50) x))
    from public.newsletter_subscribers s where s.id = p_id);
end $$;

do $$
declare f regprocedure;
begin
  for f in
    select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'private' and p.proname in ('newsletter_settings', 'audience',
      'article_snapshot', 'create_campaign', 'create_auto_campaigns', 'quota_left', 'count_email',
      'finish', 'apply_event', 'campaign_json')
  loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated, service_role', f);
  end loop;
  for f in
    select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname like 'nl\_%'
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
  for f in
    select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in ('admin_newsletter_settings',
      'admin_save_newsletter_settings', 'admin_sendable', 'admin_audience_count',
      'admin_create_campaign', 'admin_campaigns', 'admin_campaign', 'admin_campaign_action',
      'admin_subscriber', 'admin_snapshot')
  loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;

-- Every minute, call the site's worker while there is something to send. It does
-- nothing until the two Vault secrets exist (see docs/NEWSLETTER_SETUP.md).
do $$
begin
  if (select count(*) from pg_available_extensions where name in ('pg_cron', 'pg_net')) = 2 then
    create extension if not exists pg_net;
    perform cron.schedule('gb-newsletter', '* * * * *', $job$
      select net.http_post(
        url := u.decrypted_secret,
        headers := jsonb_build_object('content-type', 'application/json',
          'x-cron-secret', s.decrypted_secret),
        body := '{}'::jsonb,
        timeout_milliseconds := 60000)
      from vault.decrypted_secrets u, vault.decrypted_secrets s
      where u.name = 'newsletter_url' and s.name = 'newsletter_secret'
        and (exists (select 1 from public.newsletter_batches b
                     join public.newsletter_campaigns c on c.id = b.campaign_id
                     where c.status = 'active' and b.status in ('scheduled', 'sending')
                       and b.scheduled_at <= now())
          or exists (select 1 from public.post_translations t where t.notify_pending
                     and (t.publish_at is null or t.publish_at <= now())))
    $job$);
  end if;
end $$;
