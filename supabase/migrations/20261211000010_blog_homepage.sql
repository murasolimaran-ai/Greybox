-- Public redesign: homepage choices, category pins, rankings, company details and
-- visit counting. Additive: the code that is already live keeps working.

alter table public.categories add column icon text not null default '';
alter table public.admin_profile add column title text not null default '';
grant select (title) on public.admin_profile to anon;

-- One row per reader per article per day. Rows from before count as one view and one visit.
alter table public.article_views add column views integer not null default 1;
alter table public.article_views add column visits integer not null default 1;
alter table public.article_views add column last_seen timestamptz;

create table public.category_pins (
  category_id uuid not null references public.categories (id) on delete cascade,
  post_id uuid not null references public.posts (id) on delete cascade,
  position smallint not null check (position between 1 and 3),
  primary key (category_id, position),
  unique (category_id, post_id)
);
create index category_pins_post_idx on public.category_pins (post_id);

create table public.article_rankings (
  kind text not null check (kind in ('popular', 'trending')),
  language text not null,
  position integer not null,
  translation_id uuid not null references public.post_translations (id) on delete cascade,
  score numeric not null,
  primary key (kind, language, position)
);
create index article_rankings_translation_idx on public.article_rankings (translation_id);

create index likes_created_idx on public.likes (created_at);

create table private.ranking_state (
  id boolean primary key default true check (id),
  refreshed_at timestamptz not null
);
grant select, insert, update on private.ranking_state to service_role;

do $$
declare t text;
begin
  foreach t in array array['category_pins', 'article_rankings'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated, service_role', t);
    execute format('create policy admin_all on public.%I for all to authenticated '
      'using ((select private.is_admin())) with check ((select private.is_admin()))', t);
  end loop;
end $$;

-- A pin belongs to its category only.
create function private.drop_foreign_pins() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.category_pins
  where post_id = new.id and category_id is distinct from new.category_id;
  return null;
end $$;
create trigger posts_drop_pins after update of category_id on public.posts
  for each row execute function private.drop_foreign_pins();

-- Card images must be 16:9 when an article goes live.
create function private.check_card_images() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status in ('published', 'scheduled')
     and new.live_revision_id is distinct from old.live_revision_id
     and exists (
       select 1 from public.post_revisions r
       join public.post_assets a on a.id in (r.featured_asset_id, r.thumbnail_asset_id)
       where r.id = new.live_revision_id
         and (a.width is null or a.height is null
              or abs(a.width * 9 - a.height * 16) > a.height * 16 * 0.01)
     ) then
    raise exception 'The featured and thumbnail images must be 16:9. Crop them in the Media step';
  end if;
  return new;
end $$;
create trigger post_translations_card_images before update of live_revision_id
  on public.post_translations for each row execute function private.check_card_images();

---------------------------------------------------------------- counting views

-- A visit ends after 30 minutes without activity. A reload within 30 seconds is
-- not a new view.
create or replace function public.record_view(p_translation uuid, p_hash text) returns void
language plpgsql set search_path = '' as $$
declare
  v public.article_views;
  v_gap interval;
begin
  if not exists (select 1 from public.post_translations t where t.id = p_translation
                 and private.is_visible(t.status, t.publish_at, t.live_revision_id)) then
    return;
  end if;
  insert into public.article_views (translation_id, visitor_hash, last_seen)
  values (p_translation, p_hash, now()) on conflict do nothing;
  if not found then
    select * into v from public.article_views
    where translation_id = p_translation and visitor_hash = p_hash and viewed_on = current_date
    for update;
    v_gap := now() - coalesce(v.last_seen, v.viewed_at, now() - interval '1 hour');
    if v_gap < interval '30 seconds' then
      return;
    end if;
    update public.article_views set
      views = views + 1,
      visits = visits + case when v_gap > interval '30 minutes' then 1 else 0 end,
      last_seen = now()
    where translation_id = p_translation and visitor_hash = p_hash and viewed_on = current_date;
  end if;
  update public.post_translations set view_count = view_count + 1 where id = p_translation;
end $$;

-- Same as before, except a row can stand for several views.
create or replace function private.metric_rows(p_from date, p_to date, p_language text, p_category uuid)
returns table (metric text, at timestamp, translation_id uuid, visitor text)
language sql stable set search_path = '' as $$
  select 'views', coalesce(v.viewed_at at time zone 'Asia/Kolkata', v.viewed_on::timestamp),
    v.translation_id, v.visitor_hash
  from public.article_views v
  cross join lateral generate_series(1, v.views)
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

---------------------------------------------------------------- rankings

create function private.ranking_settings() returns jsonb
language sql stable set search_path = '' as $$
  select '{"views": 30, "visitors": 30, "visits": 20, "likes": 20, "windowHours": 168,
    "refreshMinutes": 15, "minViews": 1,
    "types": ["article", "tutorial", "research", "review", "project", "news"]}'::jsonb
    || coalesce((select value from public.site_settings where key = 'ranking'), '{}');
$$;

-- Each measure is scaled to 0-1 inside its language, then weighted. Popular uses
-- all time. Trending uses only the window, and activity loses half its weight
-- every half window.
create function private.refresh_rankings() returns void
language plpgsql security definer set search_path = '' as $$
declare
  c jsonb := private.ranking_settings();
  v_window integer := (c ->> 'windowHours')::integer;
begin
  perform pg_advisory_xact_lock(hashtext('gb-rankings'));
  delete from public.article_rankings where true;

  insert into public.article_rankings (kind, language, position, translation_id, score)
  with eligible as (
    select a.id, a.language, a.published_at from public.published_articles a
    where (c -> 'types') ? a.content_type
  ), kinds as (
    select * from (values ('popular', null::numeric), ('trending', v_window::numeric)) k(kind, hours)
  ), seen as (
    select k.kind, v.translation_id, v.visitor_hash, v.views, v.visits,
      case when k.hours is null then 1.0 else
        power(0.5, greatest(extract(epoch from now()
          - coalesce(v.last_seen, v.viewed_at, v.viewed_on::timestamptz)) / 3600, 0) / (k.hours / 2))
      end as weight
    from kinds k
    join public.article_views v on k.hours is null
      or coalesce(v.last_seen, v.viewed_at, v.viewed_on::timestamptz) >= now() - make_interval(hours => k.hours::integer)
  ), per_visitor as (
    select kind, translation_id, visitor_hash, sum(views * weight) as views,
      sum(visits * weight) as visits, max(weight) as visitor, sum(views) as raw_views
    from seen group by 1, 2, 3
  ), viewed as (
    select kind, translation_id, sum(views) as views, sum(visitor) as visitors,
      sum(visits) as visits, sum(raw_views) as raw_views
    from per_visitor group by 1, 2
  ), liked as (
    select k.kind, l.translation_id, count(*) as raw_likes,
      sum(case when k.hours is null then 1.0 else
        power(0.5, greatest(extract(epoch from now() - l.created_at) / 3600, 0) / (k.hours / 2))
      end) as likes
    from kinds k
    join public.likes l on k.hours is null
      or l.created_at >= now() - make_interval(hours => k.hours::integer)
    group by 1, 2
  ), measured as (
    select k.kind, e.language, e.id, e.published_at,
      coalesce(v.views, 0) as views, coalesce(v.visitors, 0) as visitors,
      coalesce(v.visits, 0) as visits, coalesce(l.likes, 0) as likes
    from kinds k
    cross join eligible e
    left join viewed v on v.kind = k.kind and v.translation_id = e.id
    left join liked l on l.kind = k.kind and l.translation_id = e.id
    where coalesce(v.raw_views, 0) + coalesce(l.raw_likes, 0) >= greatest((c ->> 'minViews')::integer, 1)
  ), scored as (
    select kind, language, id, published_at,
      (c ->> 'views')::numeric * coalesce(views / nullif(max(views) over w, 0), 0)
      + (c ->> 'visitors')::numeric * coalesce(visitors / nullif(max(visitors) over w, 0), 0)
      + (c ->> 'visits')::numeric * coalesce(visits / nullif(max(visits) over w, 0), 0)
      + (c ->> 'likes')::numeric * coalesce(likes / nullif(max(likes) over w, 0), 0) as score
    from measured
    window w as (partition by kind, language)
  )
  select kind, language,
    row_number() over (partition by kind, language order by score desc, published_at desc, id),
    id, round(score, 3)
  from scored;

  insert into private.ranking_state (id, refreshed_at) values (true, now())
  on conflict (id) do update set refreshed_at = now();
end $$;

create function private.refresh_rankings_if_due() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce((select refreshed_at from private.ranking_state), 'epoch')
     <= now() - make_interval(mins => (private.ranking_settings() ->> 'refreshMinutes')::integer)
     + interval '30 seconds' then
    perform private.refresh_rankings();
  end if;
end $$;

---------------------------------------------------------------- public reading

-- These three show only ids and order, never the admin settings themselves.
create function private.home_config() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'featured', case when h ? 'featured' then h ->> 'featured' else g ->> 'featuredPostId' end,
    'supporting', coalesce(h -> 'supporting', '[]'),
    'pinned', coalesce(h -> 'pinned', '[]'),
    'topCategories', coalesce(h -> 'topCategories', '[]'))
  from (select
    coalesce((select value from public.site_settings where key = 'homepage'), '{}') as h,
    coalesce((select value from public.site_settings where key = 'general'), '{}') as g) s;
$$;

create function private.category_pin_ids(p_category uuid) returns table (post_id uuid, "position" smallint)
language sql stable security definer set search_path = '' as $$
  select p.post_id, p.position from public.category_pins p where p.category_id = p_category;
$$;

create function private.ranked(p_kind text) returns table (translation_id uuid, "position" integer)
language sql stable security definer set search_path = '' as $$
  select r.translation_id, r.position from public.article_rankings r where r.kind = p_kind;
$$;

-- Cards for the chosen articles, in the chosen order, in one language.
create function private.cards_for(p_ids jsonb, p_lang text) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(private.card(a) order by x.n), '[]')
  from jsonb_array_elements_text(p_ids) with ordinality x(id, n)
  join public.published_articles a
    on a.translation_group_id = nullif(x.id, '')::uuid and a.language = p_lang;
$$;

create function private.top_categories(p_lang text) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('name', c.name, 'slug', c.slug, 'icon', c.icon,
    'count', (select count(*) from public.published_articles a
              where a.category_id = c.id and a.language = p_lang)) order by x.n), '[]')
  from jsonb_array_elements_text(private.home_config() -> 'topCategories') with ordinality x(id, n)
  join public.categories c on c.id = x.id::uuid and c.active;
$$;

create or replace function public.blog_categories(p_lang text default null) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'name', c.name, 'slug', c.slug, 'description', c.description, 'icon', c.icon,
    'imagePath', c.image_path, 'seoTitle', c.seo_title, 'seoDescription', c.seo_description,
    'count', (select count(*) from public.published_articles a
              where a.category_id = c.id and (p_lang is null or a.language = p_lang))
  ) order by c.display_order, c.name), '[]')
  from public.categories c where c.active;
$$;

-- What the header and footer of every blog page need.
create function public.blog_site(p_lang text) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'brand', coalesce((select value from public.site_settings where key = 'brand'), '{}'),
    'about', (select value ->> 'about' from public.site_settings where key = 'general'),
    'author', (select jsonb_build_object('name', name, 'title', title, 'bio', bio, 'photoPath', photo_path)
      from public.admin_profile),
    -- One per article, however many languages it has.
    'articleCount', (select count(distinct translation_group_id) from public.published_articles),
    'topCategories', private.top_categories(p_lang),
    'categories', public.blog_categories(p_lang));
$$;

create or replace function public.blog_home(p_lang text) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  c jsonb := private.home_config();
  v_featured uuid;
  v_supporting jsonb;
begin
  select a.id into v_featured from public.published_articles a
  where a.language = p_lang
  order by (a.translation_group_id = nullif(c ->> 'featured', '')::uuid) desc nulls last,
    a.published_at desc
  limit 1;

  -- Chosen supporting articles, then the newest ones until there are three.
  with chosen as (
    select a.id, x.n from jsonb_array_elements_text(c -> 'supporting') with ordinality x(gid, n)
    join public.published_articles a on a.translation_group_id = x.gid::uuid and a.language = p_lang
    where a.id is distinct from v_featured
  ), filled as (
    select id, n from chosen
    union all
    select a.id, 100 + row_number() over (order by a.published_at desc, a.id)
    from public.published_articles a
    where a.language = p_lang and a.id is distinct from v_featured
      and a.id not in (select id from chosen)
  )
  select coalesce(jsonb_agg(private.card(a) order by f.n), '[]') into v_supporting
  from (select * from filled order by n limit 3) f
  join public.published_articles a on a.id = f.id;

  return jsonb_build_object(
    'featured', (select private.card(a) from public.published_articles a where a.id = v_featured),
    'supporting', v_supporting,
    'latest', (select coalesce(jsonb_agg(private.card(a) order by a.published_at desc), '[]')
      from (select * from public.published_articles x
            where x.language = p_lang and x.id is distinct from v_featured
            order by x.published_at desc limit 9) a),
    'newest', (select coalesce(jsonb_agg(private.card(a) order by a.published_at desc, a.id), '[]')
      from (select * from public.published_articles x where x.language = p_lang
            order by x.published_at desc, x.id limit 6) a),
    'pinned', private.cards_for(c -> 'pinned', p_lang),
    'popular', (select coalesce(jsonb_agg(private.card(a) order by x.position), '[]')
      from (select y.*, r.position from private.ranked('popular') r
            join public.published_articles y on y.id = r.translation_id and y.language = p_lang
            order by r.position limit 6) x
      join public.published_articles a on a.id = x.id),
    'trending', (select coalesce(jsonb_agg(private.card(a) order by x.position), '[]')
      from (select y.id, r.position from private.ranked('trending') r
            join public.published_articles y on y.id = r.translation_id and y.language = p_lang
            order by r.position limit 6) x
      join public.published_articles a on a.id = x.id),
    'categories', public.blog_categories(p_lang),
    'author', (select jsonb_build_object('name', name, 'title', title, 'bio', bio, 'photoPath', photo_path)
      from public.admin_profile),
    'about', (select value ->> 'about' from public.site_settings where key = 'general'));
end $$;

-- One category. "all" shows three pinned (or newest) articles, then the rest.
create function public.blog_category(
  p_lang text, p_slug text, p_sort text default 'all', p_page integer default 1,
  p_size integer default 8
) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  v public.categories;
  v_pinned uuid[] := '{}';
  v_size integer := least(greatest(p_size, 1), 50);
begin
  select * into v from public.categories where slug = p_slug and active;
  if v.id is null then
    return null;
  end if;
  if p_sort = 'all' then
    select coalesce(array_agg(a.id order by p.position), '{}') into v_pinned
    from private.category_pin_ids(v.id) p
    join public.published_articles a
      on a.translation_group_id = p.post_id and a.language = p_lang and a.category_id = v.id;
    if cardinality(v_pinned) = 0 then
      select coalesce(array_agg(x.id order by x.published_at desc, x.id), '{}') into v_pinned
      from (select a.id, a.published_at from public.published_articles a
            where a.language = p_lang and a.category_id = v.id
            order by a.published_at desc, a.id limit 3) x;
    end if;
  end if;

  return (
    with ordered as (
      select a.id, row_number() over (order by
        case when p_sort = 'popular' then r.position end nulls last,
        a.published_at desc, a.id) as n
      from public.published_articles a
      left join private.ranked('popular') r on r.translation_id = a.id
      where a.language = p_lang and a.category_id = v.id and not (a.id = any (v_pinned))
    )
    select jsonb_build_object(
      'category', jsonb_build_object('name', v.name, 'slug', v.slug, 'description', v.description,
        'icon', v.icon, 'imagePath', v.image_path, 'seoTitle', v.seo_title,
        'seoDescription', v.seo_description,
        'count', (select count(*) from public.published_articles a
                  where a.category_id = v.id and a.language = p_lang)),
      'pinned', (select coalesce(jsonb_agg(private.card(a) order by x.n), '[]')
        from unnest(v_pinned) with ordinality x(id, n)
        join public.published_articles a on a.id = x.id),
      'total', (select count(*) from ordered),
      'items', (select coalesce(jsonb_agg(private.card(a) order by o.n), '[]')
        from (select * from ordered order by n limit v_size
              offset (greatest(p_page, 1) - 1) * v_size) o
        join public.published_articles a on a.id = o.id)));
end $$;

-- Search now also looks at the category name and the article text.
create or replace function public.blog_list(
  p_lang text default null, p_q text default null, p_category text default null,
  p_page integer default 1, p_size integer default 9
) returns jsonb
language sql stable set search_path = '' as $$
  with matches as (
    select a.* from public.published_articles a
    join public.post_revisions r on r.id = a.revision_id
    where (p_lang is null or a.language = p_lang)
      and (p_category is null or a.category_slug = p_category)
      and (coalesce(p_q, '') = ''
        or strpos(lower(a.title || ' ' || a.summary || ' ' || coalesce(a.category_name, '') || ' '
          || regexp_replace(r.content_html, '<[^>]*>', ' ', 'g')), lower(left(p_q, 100))) > 0)
  ), page as (
    select * from matches order by published_at desc, id
    limit least(greatest(p_size, 1), 50)
    offset (greatest(p_page, 1) - 1) * least(greatest(p_size, 1), 50)
  )
  select jsonb_build_object(
    'total', (select count(*) from matches),
    'items', (select coalesce(jsonb_agg(private.card(a) order by a.published_at desc, a.id), '[]')
      from public.published_articles a where a.id in (select id from page)));
$$;

-- Words worth comparing between two titles.
create function private.title_words(p text) returns text[]
language sql immutable set search_path = '' as $$
  select coalesce(array_agg(distinct w), '{}')
  from regexp_split_to_table(lower(p), '[^a-z0-9]+') w where char_length(w) > 3;
$$;

create or replace function public.blog_article(p_lang text, p_slug text) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  a public.published_articles;
  r record;
  v_words text[];
begin
  select * into a from public.published_articles x where x.language = p_lang and x.slug = p_slug;
  if a.id is null then
    return null;
  end if;
  select content_html, content_css, toc, seo_title, meta_description, canonical_url,
    featured_asset_id, og_asset_id
  into r from public.post_revisions where id = a.revision_id;
  v_words := private.title_words(a.title);

  return private.card(a) || jsonb_build_object(
    'groupId', a.translation_group_id,
    'html', r.content_html, 'css', r.content_css, 'toc', r.toc,
    'seoTitle', r.seo_title, 'metaDescription', r.meta_description,
    'canonicalUrl', r.canonical_url, 'noindex', a.noindex,
    'featured', private.asset_json(r.featured_asset_id),
    'ogImage', private.asset_json(coalesce(r.og_asset_id, r.featured_asset_id)),
    'authorProfile', (select jsonb_build_object('name', name, 'title', title, 'bio', bio, 'photoPath', photo_path)
      from public.admin_profile),
    'tags', (select coalesce(jsonb_agg(jsonb_build_object('name', g.name, 'slug', g.slug) order by g.name), '[]')
      from public.post_tags pt join public.tags g on g.id = pt.tag_id
      where pt.post_id = a.translation_group_id),
    'translations', (select coalesce(jsonb_agg(jsonb_build_object('language', o.language, 'slug', o.slug)), '[]')
      from public.published_articles o
      where o.translation_group_id = a.translation_group_id and o.id <> a.id),
    -- Same category counts 3, each shared tag 2, each shared title word 1.
    'related', (select coalesce(jsonb_agg(private.card(y) order by x.score desc, y.published_at desc), '[]')
      from (
        select o.id, o.published_at,
          case when o.category_id = a.category_id then 3 else 0 end
          + 2 * (select count(*) from public.post_tags p1
                 join public.post_tags p2 on p2.tag_id = p1.tag_id
                 where p1.post_id = a.translation_group_id and p2.post_id = o.translation_group_id)
          + (select count(*) from unnest(private.title_words(o.title)) w where w = any (v_words)) as score
        from public.published_articles o
        where o.language = a.language and o.id <> a.id
        order by score desc, published_at desc limit 3) x
      join public.published_articles y on y.id = x.id),
    'previous', (select jsonb_build_object('slug', o.slug, 'title', o.title)
      from public.published_articles o
      where o.language = a.language and (o.published_at, o.id) < (a.published_at, a.id)
      order by o.published_at desc, o.id desc limit 1),
    'next', (select jsonb_build_object('slug', o.slug, 'title', o.title)
      from public.published_articles o
      where o.language = a.language and (o.published_at, o.id) > (a.published_at, a.id)
      order by o.published_at, o.id limit 1));
end $$;

---------------------------------------------------------------- admin

create or replace function public.admin_me() returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('name', p.name, 'userId', p.user_id, 'mobile', p.mobile,
    'bio', p.bio, 'photoPath', p.photo_path, 'title', p.title)
  from public.admin_profile p where private.is_admin();
$$;

create or replace function public.admin_save_profile(p jsonb) returns void
language plpgsql set search_path = '' as $$
begin
  perform private.require_admin();
  update public.admin_profile set
    name = p ->> 'name', mobile = p ->> 'mobile',
    bio = coalesce(p ->> 'bio', ''), photo_path = nullif(p ->> 'photoPath', ''),
    title = left(coalesce(p ->> 'title', title), 100)
  where id = (select auth.uid());
end $$;

create function public.admin_category_icons() returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform private.require_admin();
  return (select coalesce(jsonb_object_agg(id, icon), '{}') from public.categories);
end $$;

create function public.admin_set_category_icon(p_id uuid, p_icon text) returns void
language plpgsql set search_path = '' as $$
begin
  perform private.require_admin();
  update public.categories set icon = left(coalesce(p_icon, ''), 40) where id = p_id;
end $$;

-- Every published article once, English title first.
create function private.pickable() returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('groupId', x.translation_group_id, 'title', x.title,
    'publishedAt', x.published_at, 'categoryId', x.category_id, 'category', x.category_name,
    'languages', x.languages,
    'image', private.asset_json(coalesce(x.thumbnail_asset_id, x.featured_asset_id)))
    order by x.published_at desc), '[]')
  from (
    select distinct on (a.translation_group_id) a.*,
      (select jsonb_agg(o.language order by o.language) from public.published_articles o
       where o.translation_group_id = a.translation_group_id) as languages
    from public.published_articles a
    order by a.translation_group_id, (a.language = 'en') desc
  ) x;
$$;

create function private.is_published(p_group uuid) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from public.published_articles a where a.translation_group_id = p_group);
$$;

-- A list of ids: no repeats and no more than the limit.
create function private.id_list(p jsonb, p_max integer, p_what text) returns uuid[]
language plpgsql immutable set search_path = '' as $$
declare v uuid[];
begin
  select coalesce(array_agg(x.id::uuid order by x.n), '{}') into v
  from jsonb_array_elements_text(coalesce(p, '[]')) with ordinality x(id, n);
  if cardinality(v) > p_max then
    raise exception 'Choose at most % %', p_max, p_what;
  end if;
  if (select count(distinct i) from unnest(v) i) <> cardinality(v) then
    raise exception 'The same item is chosen twice in %', p_what;
  end if;
  return v;
end $$;

create function public.admin_homepage() returns jsonb
language plpgsql stable set search_path = '' as $$
declare c jsonb;
begin
  perform private.require_admin();
  c := private.home_config();
  return jsonb_build_object(
    -- Choices that are no longer published are left out.
    'featured', case when private.is_published(nullif(c ->> 'featured', '')::uuid)
      then c ->> 'featured' else '' end,
    'supporting', (select coalesce(jsonb_agg(x.id order by x.n), '[]')
      from jsonb_array_elements_text(c -> 'supporting') with ordinality x(id, n)
      where private.is_published(x.id::uuid)),
    'pinned', (select coalesce(jsonb_agg(x.id order by x.n), '[]')
      from jsonb_array_elements_text(c -> 'pinned') with ordinality x(id, n)
      where private.is_published(x.id::uuid)),
    'topCategories', (select coalesce(jsonb_agg(x.id order by x.n), '[]')
      from jsonb_array_elements_text(c -> 'topCategories') with ordinality x(id, n)
      where exists (select 1 from public.categories k where k.id = x.id::uuid and k.active)),
    'articles', private.pickable(),
    'categories', (select coalesce(jsonb_agg(jsonb_build_object('id', k.id, 'name', k.name,
        'icon', k.icon, 'count', (select count(distinct a.translation_group_id)
          from public.published_articles a where a.category_id = k.id))
        order by k.display_order, k.name), '[]')
      from public.categories k where k.active));
end $$;

-- Saves only the parts that are sent.
create function public.admin_save_homepage(p jsonb) returns void
language plpgsql set search_path = '' as $$
declare
  v jsonb := coalesce((select value from public.site_settings where key = 'homepage'), '{}');
  v_ids uuid[];
  v_featured uuid;
begin
  perform private.require_admin();
  if p ? 'featured' then
    v_featured := nullif(p ->> 'featured', '')::uuid;
    if v_featured is not null and not private.is_published(v_featured) then
      raise exception 'The featured article must be published';
    end if;
    v := v || jsonb_build_object('featured', coalesce(v_featured::text, ''));
  end if;
  if p ? 'supporting' then
    v_ids := private.id_list(p -> 'supporting', 3, 'supporting articles');
    if exists (select 1 from unnest(v_ids) i where not private.is_published(i)) then
      raise exception 'Supporting articles must be published';
    end if;
    v := v || jsonb_build_object('supporting', to_jsonb(v_ids));
  end if;
  if nullif(v ->> 'featured', '') is not null and (v -> 'supporting') ? (v ->> 'featured') then
    raise exception 'The featured article cannot also be a supporting article';
  end if;
  if p ? 'pinned' then
    v_ids := private.id_list(p -> 'pinned', 3, 'pinned articles');
    if exists (select 1 from unnest(v_ids) i where not private.is_published(i)) then
      raise exception 'Pinned articles must be published';
    end if;
    v := v || jsonb_build_object('pinned', to_jsonb(v_ids));
  end if;
  if p ? 'topCategories' then
    v_ids := private.id_list(p -> 'topCategories', 5, 'top categories');
    if exists (select 1 from unnest(v_ids) i
               where not exists (select 1 from public.categories k where k.id = i and k.active)) then
      raise exception 'Choose active categories only';
    end if;
    v := v || jsonb_build_object('topCategories', to_jsonb(v_ids));
  end if;
  insert into public.site_settings (key, value, is_public) values ('homepage', v, false)
  on conflict (key) do update set value = excluded.value, is_public = false;
end $$;

create function public.admin_category_pins(p_category uuid) returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform private.require_admin();
  return jsonb_build_object(
    'pins', (select coalesce(jsonb_agg(p.post_id order by p.position), '[]')
      from public.category_pins p
      where p.category_id = p_category and private.is_published(p.post_id)),
    'articles', (select coalesce(jsonb_agg(x), '[]') from jsonb_array_elements(private.pickable()) x
      where x ->> 'categoryId' = p_category::text));
end $$;

create function public.admin_save_category_pins(p jsonb) returns void
language plpgsql set search_path = '' as $$
declare
  v_category uuid := (p ->> 'categoryId')::uuid;
  v_ids uuid[] := private.id_list(p -> 'posts', 3, 'pinned articles');
begin
  perform private.require_admin();
  if exists (
    select 1 from unnest(v_ids) i where not exists (
      select 1 from public.published_articles a
      where a.translation_group_id = i and a.category_id = v_category)
  ) then
    raise exception 'Pinned articles must be published and belong to this category';
  end if;
  delete from public.category_pins where category_id = v_category;
  insert into public.category_pins (category_id, post_id, position)
  select v_category, x.id, x.n from unnest(v_ids) with ordinality x(id, n);
end $$;

create function private.run_rankings() returns void
language sql security definer set search_path = '' as $$
  select private.refresh_rankings() where private.is_admin();
$$;

create function public.admin_ranking() returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform private.require_admin();
  return jsonb_build_object(
    'settings', private.ranking_settings(),
    'results', (select coalesce(jsonb_agg(jsonb_build_object('kind', r.kind, 'language', r.language,
        'position', r.position, 'score', r.score, 'title', a.title) order by r.kind, r.language, r.position), '[]')
      from public.article_rankings r join public.published_articles a on a.id = r.translation_id
      where r.position <= 6));
end $$;

create function public.admin_save_ranking(p jsonb) returns void
language plpgsql set search_path = '' as $$
declare
  k text;
  v_total numeric := 0;
begin
  perform private.require_admin();
  foreach k in array array['views', 'visitors', 'visits', 'likes'] loop
    if coalesce((p ->> k)::numeric, -1) not between 0 and 100 then
      raise exception 'Each weight must be between 0 and 100';
    end if;
    v_total := v_total + (p ->> k)::numeric;
  end loop;
  if v_total = 0 then raise exception 'At least one weight must be above zero'; end if;
  if (p ->> 'windowHours') not in ('24', '168', '720') then
    raise exception 'Choose 24 hours, 7 days or 30 days';
  end if;
  if coalesce((p ->> 'refreshMinutes')::integer, 0) not between 5 and 1440 then
    raise exception 'Refresh every 5 to 1440 minutes';
  end if;
  if coalesce((p ->> 'minViews')::integer, 0) not between 1 and 10000 then
    raise exception 'The minimum must be between 1 and 10000';
  end if;
  if jsonb_array_length(coalesce(p -> 'types', '[]')) = 0 then
    raise exception 'Choose at least one article type';
  end if;
  insert into public.site_settings (key, value, is_public) values ('ranking', p, false)
  on conflict (key) do update set value = excluded.value, is_public = false;
  perform private.run_rankings();
end $$;

create function public.admin_refresh_rankings() returns void
language plpgsql set search_path = '' as $$
begin
  perform private.require_admin();
  perform private.run_rankings();
end $$;

create function public.admin_brand() returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform private.require_admin();
  return coalesce((select value from public.site_settings where key = 'brand'), '{}');
end $$;

create function public.admin_save_brand(p jsonb) returns void
language plpgsql set search_path = '' as $$
declare
  k text;
  v jsonb;
begin
  perform private.require_admin();
  v := jsonb_build_object(
    'companyName', left(trim(coalesce(p ->> 'companyName', '')), 80),
    'companyDescription', left(trim(coalesce(p ->> 'companyDescription', '')), 500),
    'logoPath', left(coalesce(p ->> 'logoPath', ''), 300));
  foreach k in array array['websiteUrl', 'facebook', 'instagram', 'reddit', 'x', 'linkedin', 'profile'] loop
    if coalesce(trim(p ->> k), '') <> '' and trim(p ->> k) !~ '^https://[^\s"<>]+$' then
      raise exception 'Links must start with https:// (%)', k;
    end if;
    v := v || jsonb_build_object(k, left(coalesce(trim(p ->> k), ''), 300));
  end loop;
  insert into public.site_settings (key, value, is_public) values ('brand', v, true)
  on conflict (key) do update set value = excluded.value, is_public = true;
end $$;

---------------------------------------------------------------- permissions

revoke all on function
  private.drop_foreign_pins(), private.check_card_images(), private.ranking_settings(),
  private.refresh_rankings(), private.refresh_rankings_if_due(), private.home_config(),
  private.category_pin_ids(uuid), private.ranked(text), private.cards_for(jsonb, text),
  private.top_categories(text), private.title_words(text), private.pickable(),
  private.is_published(uuid), private.id_list(jsonb, integer, text), private.run_rankings()
  from public;
grant execute on function
  private.home_config(), private.category_pin_ids(uuid), private.ranked(text),
  private.cards_for(jsonb, text), private.top_categories(text), private.title_words(text)
  to anon, authenticated;
grant execute on function
  private.ranking_settings(), private.pickable(), private.is_published(uuid),
  private.id_list(jsonb, integer, text), private.run_rankings()
  to authenticated;

revoke all on function public.blog_site(text), public.blog_category(text, text, text, integer, integer)
  from public;
grant execute on function public.blog_site(text), public.blog_category(text, text, text, integer, integer)
  to anon, authenticated;

do $$
declare f regprocedure;
begin
  for f in
    select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in ('admin_category_icons', 'admin_set_category_icon',
      'admin_homepage', 'admin_save_homepage', 'admin_category_pins', 'admin_save_category_pins',
      'admin_ranking', 'admin_save_ranking', 'admin_refresh_rankings', 'admin_brand', 'admin_save_brand')
  loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;

select private.refresh_rankings();

do $$
begin
  create extension if not exists pg_cron;
  perform cron.schedule('gb-rankings', '*/5 * * * *', 'select private.refresh_rankings_if_due()');
exception when others then
  raise notice 'Ranking schedule not created: %', sqlerrm;
end $$;
