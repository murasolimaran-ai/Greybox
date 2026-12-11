-- Phase 9: analytics by date range, language and category. India time.

-- Every countable event as one row, already filtered.
create function private.metric_rows(p_from date, p_to date, p_language text, p_category uuid)
returns table (metric text, at timestamp, translation_id uuid, visitor text)
language sql stable set search_path = '' as $$
  select 'views', coalesce(v.viewed_at at time zone 'Asia/Kolkata', v.viewed_on::timestamp),
    v.translation_id, v.visitor_hash
  from public.article_views v
  join public.post_translations t on t.id = v.translation_id
  join public.posts po on po.id = t.translation_group_id
  where (p_language is null or t.language = p_language)
    and (p_category is null or po.category_id = p_category)
    and coalesce(v.viewed_at at time zone 'Asia/Kolkata', v.viewed_on::timestamp) >= p_from
    and coalesce(v.viewed_at at time zone 'Asia/Kolkata', v.viewed_on::timestamp) < p_to + 1
  union all
  select 'likes', l.created_at at time zone 'Asia/Kolkata', l.translation_id, l.visitor_hash
  from public.likes l
  join public.post_translations t on t.id = l.translation_id
  join public.posts po on po.id = t.translation_group_id
  where (p_language is null or t.language = p_language)
    and (p_category is null or po.category_id = p_category)
    and l.created_at >= p_from::timestamp at time zone 'Asia/Kolkata'
    and l.created_at < (p_to + 1)::timestamp at time zone 'Asia/Kolkata'
  union all
  select 'subscribers', e.created_at at time zone 'Asia/Kolkata', e.source_translation_id, null
  from public.subscriber_events e
  where e.type in ('subscribed', 'resubscribed')
    and (p_language is null or e.language = p_language)
    and (p_category is null or e.category_id = p_category)
    and e.created_at >= p_from::timestamp at time zone 'Asia/Kolkata'
    and e.created_at < (p_to + 1)::timestamp at time zone 'Asia/Kolkata';
$$;

create function public.admin_analytics(p jsonb) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  v_from date := (p ->> 'from')::date;
  v_to date := (p ->> 'to')::date;
  v_grain text := p ->> 'grain';
  v_language text := nullif(p ->> 'language', '');
  v_category uuid := nullif(p ->> 'category', '')::uuid;
  v_step interval;
begin
  perform private.require_admin();
  if v_from is null or v_to is null or v_from > v_to or v_to - v_from > 1200 then
    raise exception 'Choose a date range of up to three years';
  end if;
  if v_grain not in ('hour', 'day', 'week', 'month') or (v_grain = 'hour' and v_to - v_from > 2) then
    raise exception 'Unknown grouping';
  end if;
  v_step := ('1 ' || v_grain)::interval;

  return (
    with rows as materialized (
      select * from private.metric_rows(v_from, v_to, v_language, v_category)
    ), buckets as (
      select generate_series(date_trunc(v_grain, v_from::timestamp),
        v_to::timestamp + interval '23 hours', v_step) as b
    ), counted as (
      select date_trunc(v_grain, at) as b,
        count(*) filter (where metric = 'views') as views,
        count(distinct visitor) filter (where metric = 'views') as visitors,
        count(*) filter (where metric = 'likes') as likes,
        count(*) filter (where metric = 'subscribers') as subscribers
      from rows group by 1
    )
    select jsonb_build_object(
      'totals', (select jsonb_build_object(
          'views', count(*) filter (where metric = 'views'),
          'visitors', count(distinct visitor) filter (where metric = 'views'),
          'likes', count(*) filter (where metric = 'likes'),
          'subscribers', count(*) filter (where metric = 'subscribers')) from rows),
      'series', (select jsonb_agg(jsonb_build_object(
          'at', to_char(buckets.b, 'YYYY-MM-DD"T"HH24:MI:SS'),
          'views', coalesce(c.views, 0), 'visitors', coalesce(c.visitors, 0),
          'likes', coalesce(c.likes, 0), 'subscribers', coalesce(c.subscribers, 0))
          order by buckets.b)
        from buckets left join counted c on c.b = buckets.b),
      -- Views recorded before times were stored show at midnight.
      'untimed', (select count(*) from public.article_views
        where viewed_at is null and viewed_on between v_from and v_to)));
end $$;

create function public.admin_report(p jsonb) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  v_from date := (p ->> 'from')::date;
  v_to date := (p ->> 'to')::date;
  v_language text := nullif(p ->> 'language', '');
  v_category uuid := nullif(p ->> 'category', '')::uuid;
  v_start timestamptz;
  v_end timestamptz;
begin
  perform private.require_admin();
  if v_from is null or v_to is null or v_from > v_to or v_to - v_from > 1200 then
    raise exception 'Choose a date range of up to three years';
  end if;
  v_start := v_from::timestamp at time zone 'Asia/Kolkata';
  v_end := (v_to + 1)::timestamp at time zone 'Asia/Kolkata';

  return (
    with rows as materialized (
      select * from private.metric_rows(v_from, v_to, v_language, v_category)
    ), articles as (
      select t.id, t.language, r.title, coalesce(c.name, 'Uncategorised') as category,
        t.first_published_at,
        private.is_visible(t.status, t.publish_at, t.live_revision_id) as live
      from public.post_translations t
      join public.post_revisions r on r.id = coalesce(t.live_revision_id, t.draft_revision_id)
      join public.posts po on po.id = t.translation_group_id
      left join public.categories c on c.id = po.category_id
      where (v_language is null or t.language = v_language)
        and (v_category is null or po.category_id = v_category)
    ), per_article as (
      select a.id, a.title, a.language,
        count(*) filter (where r.metric = 'views') as views,
        count(*) filter (where r.metric = 'likes') as likes,
        count(*) filter (where r.metric = 'subscribers') as subscribers
      from articles a join rows r on r.translation_id = a.id
      group by a.id, a.title, a.language
    )
    select jsonb_build_object(
      'languages', (select coalesce(jsonb_agg(to_jsonb(x)
          order by array_position(array['en', 'tl', 'both'], x.language)), '[]') from (
        select l.language,
          (select count(*) from articles a where a.language = l.language and a.live) as articles,
          (select count(*) from rows r join articles a on a.id = r.translation_id
            where r.metric = 'views' and a.language = l.language) as views,
          (select count(*) from rows r join articles a on a.id = r.translation_id
            where r.metric = 'likes' and a.language = l.language) as likes,
          (select count(*) from public.newsletter_subscribers s
            where s.status = 'active' and s.preference = l.language
              and (v_category is null or s.source_category_id = v_category)
              and s.subscribed_at >= v_start and s.subscribed_at < v_end) as subscribers
        from (values ('en'), ('tl'), ('both')) l (language)
        where v_language is null or l.language = v_language) x),
      'categories', (select coalesce(jsonb_agg(to_jsonb(x) order by x.articles desc, x.name), '[]')
        from (select category as name, count(*) as articles from articles where live group by 1) x),
      'topViewed', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from (
        select * from per_article where views > 0 order by views desc, title limit 10) x),
      'topLiked', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from (
        select * from per_article where likes > 0 order by likes desc, title limit 10) x),
      'acquisition', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from (
        select * from per_article where subscribers > 0 order by subscribers desc, title limit 10) x),
      'publishing', (select coalesce(jsonb_agg(to_jsonb(x) order by x.month), '[]') from (
        select to_char(first_published_at at time zone 'Asia/Kolkata', 'YYYY-MM') as month,
          count(*) filter (where language = 'en') as en,
          count(*) filter (where language = 'tl') as tl
        from articles
        where live and first_published_at >= v_start and first_published_at < v_end
        group by 1) x),
      'sources', (select coalesce(jsonb_agg(to_jsonb(x) order by x.subscribers desc), '[]') from (
        select e.source_type as source, count(*) as subscribers
        from public.subscriber_events e
        where e.type in ('subscribed', 'resubscribed') and e.created_at >= v_start
          and e.created_at < v_end
          and (v_language is null or e.language = v_language)
          and (v_category is null or e.category_id = v_category)
        group by 1) x),
      'subscribers', private.subscriber_overview(),
      'campaigns', (select coalesce(jsonb_agg(private.campaign_json(x::public.newsletter_campaigns)
          order by x.created_at desc), '[]')
        from (select * from public.newsletter_campaigns c
              where c.created_at >= v_start and c.created_at < v_end
                and (v_language is null or c.language in (v_language, 'both'))
                and (v_category is null or exists (select 1 from public.posts po
                  where po.id = c.group_id and po.category_id = v_category))
              order by c.created_at desc limit 20) x)));
end $$;

revoke all on function private.metric_rows(date, date, text, uuid) from public;
grant execute on function private.metric_rows(date, date, text, uuid) to authenticated;
revoke all on function public.admin_analytics(jsonb), public.admin_report(jsonb) from public, anon;
grant execute on function public.admin_analytics(jsonb), public.admin_report(jsonb) to authenticated;
