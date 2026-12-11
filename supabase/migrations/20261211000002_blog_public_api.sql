-- GreyBox blog: read functions for visitors and server-only reader actions.

create function private.asset_json(p_id uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', a.id, 'path', a.path, 'width', a.width, 'height', a.height, 'alt', a.alt,
    'caption', a.caption, 'credit', a.credit, 'focalX', a.focal_x, 'focalY', a.focal_y,
    'variants', a.variants)
  from public.post_assets a where a.id = p_id;
$$;

create view public.published_articles with (security_invoker = true) as
select
  t.id, t.translation_group_id, t.language, t.slug,
  t.first_published_at as published_at,
  coalesce(t.content_updated_at, t.first_published_at) as updated_at,
  t.like_count, t.view_count,
  r.id as revision_id, r.title, r.summary, r.reading_minutes, r.noindex,
  r.featured_asset_id, r.thumbnail_asset_id,
  p.content_type, p.category_id, c.name as category_name, c.slug as category_slug
from public.post_translations t
join public.post_revisions r on r.id = t.live_revision_id
join public.posts p on p.id = t.translation_group_id
left join public.categories c on c.id = p.category_id
where private.is_visible(t.status, t.publish_at, t.live_revision_id);

revoke all on public.published_articles from anon, authenticated;
grant select on public.published_articles to anon, authenticated;

create function private.card(a public.published_articles) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', a.id, 'language', a.language, 'slug', a.slug, 'title', a.title,
    'summary', a.summary, 'publishedAt', a.published_at, 'updatedAt', a.updated_at,
    'readingMinutes', a.reading_minutes, 'likes', a.like_count,
    'category', case when a.category_slug is null then null
      else jsonb_build_object('name', a.category_name, 'slug', a.category_slug) end,
    'author', (select name from public.admin_profile),
    'image', private.asset_json(coalesce(a.thumbnail_asset_id, a.featured_asset_id)));
$$;

-- Needs article_views, which visitors cannot read, so it only returns ids.
create function private.trending(p_lang text) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select v.translation_id
  from public.article_views v
  join public.post_translations t on t.id = v.translation_id
  where t.language = p_lang
    and private.is_visible(t.status, t.publish_at, t.live_revision_id)
    and v.viewed_on > current_date - 7
  group by v.translation_id
  order by count(*) desc
  limit 5;
$$;

create function public.blog_categories(p_lang text default null) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'name', c.name, 'slug', c.slug, 'description', c.description,
    'seoTitle', c.seo_title, 'seoDescription', c.seo_description,
    'count', (select count(*) from public.published_articles a
              where a.category_id = c.id and (p_lang is null or a.language = p_lang))
  ) order by c.display_order, c.name), '[]')
  from public.categories c where c.active;
$$;

create function public.blog_home(p_lang text) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  v_featured uuid;
  v_group uuid;
begin
  select nullif(value ->> 'featuredPostId', '')::uuid into v_group
  from public.site_settings where key = 'general';

  select a.id into v_featured from public.published_articles a
  where a.language = p_lang
  order by (a.translation_group_id = v_group) desc nulls last, a.published_at desc
  limit 1;

  return jsonb_build_object(
    'featured', (select private.card(a) from public.published_articles a where a.id = v_featured),
    'latest', (select coalesce(jsonb_agg(private.card(a) order by a.published_at desc), '[]')
      from (select * from public.published_articles x
            where x.language = p_lang and x.id is distinct from v_featured
            order by x.published_at desc limit 9) a),
    'popular', (select coalesce(jsonb_agg(private.card(a) order by a.like_count * 3 + a.view_count desc), '[]')
      from (select * from public.published_articles x
            where x.language = p_lang and x.like_count + x.view_count > 0
            order by x.like_count * 3 + x.view_count desc limit 5) a),
    'trending', (select coalesce(jsonb_agg(private.card(a)), '[]')
      from public.published_articles a where a.id in (select private.trending(p_lang))),
    'categories', public.blog_categories(p_lang),
    'author', (select jsonb_build_object('name', name, 'bio', bio, 'photoPath', photo_path)
      from public.admin_profile),
    'about', (select value ->> 'about' from public.site_settings where key = 'general'));
end $$;

create function public.blog_list(
  p_lang text default null, p_q text default null, p_category text default null,
  p_page integer default 1, p_size integer default 9
) returns jsonb
language sql stable set search_path = '' as $$
  with matches as (
    select a.* from public.published_articles a
    where (p_lang is null or a.language = p_lang)
      and (p_category is null or a.category_slug = p_category)
      and (coalesce(p_q, '') = ''
        or strpos(lower(a.title || ' ' || a.summary), lower(left(p_q, 100))) > 0)
  ), page as (
    select * from matches order by published_at desc, id
    limit least(greatest(p_size, 1), 50)
    offset (greatest(p_page, 1) - 1) * least(greatest(p_size, 1), 50)
  )
  select jsonb_build_object(
    'total', (select count(*) from matches),
    'items', (select coalesce(jsonb_agg(private.card(a::public.published_articles) order by a.published_at desc, a.id), '[]')
      from (select * from page) a));
$$;

create function public.blog_article(p_lang text, p_slug text) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  a public.published_articles;
  r record;
begin
  select * into a from public.published_articles x where x.language = p_lang and x.slug = p_slug;
  if a.id is null then
    return null;
  end if;
  select content_html, content_css, toc, seo_title, meta_description, canonical_url,
    featured_asset_id, og_asset_id
  into r from public.post_revisions where id = a.revision_id;

  return private.card(a) || jsonb_build_object(
    'groupId', a.translation_group_id,
    'html', r.content_html, 'css', r.content_css, 'toc', r.toc,
    'seoTitle', r.seo_title, 'metaDescription', r.meta_description,
    'canonicalUrl', r.canonical_url, 'noindex', a.noindex,
    'featured', private.asset_json(r.featured_asset_id),
    'ogImage', private.asset_json(coalesce(r.og_asset_id, r.featured_asset_id)),
    'authorProfile', (select jsonb_build_object('name', name, 'bio', bio, 'photoPath', photo_path)
      from public.admin_profile),
    'tags', (select coalesce(jsonb_agg(jsonb_build_object('name', g.name, 'slug', g.slug) order by g.name), '[]')
      from public.post_tags pt join public.tags g on g.id = pt.tag_id
      where pt.post_id = a.translation_group_id),
    'translations', (select coalesce(jsonb_agg(jsonb_build_object('language', o.language, 'slug', o.slug)), '[]')
      from public.published_articles o
      where o.translation_group_id = a.translation_group_id and o.id <> a.id),
    'related', (select coalesce(jsonb_agg(private.card(x::public.published_articles)), '[]')
      from (select * from public.published_articles o
            where o.language = a.language and o.id <> a.id
            order by (o.category_id is not distinct from a.category_id) desc, o.published_at desc
            limit 3) x),
    'previous', (select jsonb_build_object('slug', o.slug, 'title', o.title)
      from public.published_articles o
      where o.language = a.language and (o.published_at, o.id) < (a.published_at, a.id)
      order by o.published_at desc, o.id desc limit 1),
    'next', (select jsonb_build_object('slug', o.slug, 'title', o.title)
      from public.published_articles o
      where o.language = a.language and (o.published_at, o.id) > (a.published_at, a.id)
      order by o.published_at, o.id limit 1));
end $$;

create function public.blog_redirect(p_path text) returns text
language sql stable set search_path = '' as $$
  select to_path from public.redirects where from_path = p_path;
$$;

create function public.blog_sitemap() returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'articles', (select coalesce(jsonb_agg(jsonb_build_object(
        'language', a.language, 'slug', a.slug, 'updatedAt', a.updated_at)
        order by a.published_at desc), '[]')
      from public.published_articles a where not a.noindex),
    'categories', (select coalesce(jsonb_agg(c.slug), '[]') from public.categories c
      where c.active and exists (select 1 from public.published_articles a where a.category_id = c.id)));
$$;

-- Server only (secret key). Visitors cannot call these.
create function public.admin_exists() returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from public.admin_profile);
$$;

create function public.register_admin(p_id uuid, p_name text, p_user_id text, p_mobile text)
returns void language sql set search_path = '' as $$
  insert into public.admin_profile (id, name, user_id, mobile)
  values (p_id, p_name, p_user_id, p_mobile);
$$;

create function public.hit_rate_limit(p_key text, p_max integer, p_window_seconds integer)
returns boolean language plpgsql set search_path = '' as $$
declare
  v_window timestamptz := to_timestamp(
    floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_hits integer;
begin
  delete from private.rate_limits where window_start < now() - interval '1 day';
  insert into private.rate_limits as l (key, window_start) values (p_key, v_window)
  on conflict (key, window_start) do update set hits = l.hits + 1
  returning hits into v_hits;
  return v_hits <= p_max;
end $$;

create function public.record_view(p_translation uuid, p_hash text) returns void
language plpgsql set search_path = '' as $$
declare v_rows integer;
begin
  if not exists (select 1 from public.post_translations t where t.id = p_translation
                 and private.is_visible(t.status, t.publish_at, t.live_revision_id)) then
    return;
  end if;
  insert into public.article_views (translation_id, visitor_hash)
  values (p_translation, p_hash) on conflict do nothing;
  get diagnostics v_rows = row_count;
  if v_rows > 0 then
    update public.post_translations set view_count = view_count + 1 where id = p_translation;
  end if;
end $$;

-- p_like null only reads the current state.
create function public.like_article(p_translation uuid, p_hash text, p_like boolean default null)
returns jsonb language plpgsql set search_path = '' as $$
declare v_rows integer := 0;
begin
  if not exists (select 1 from public.post_translations t where t.id = p_translation
                 and private.is_visible(t.status, t.publish_at, t.live_revision_id)) then
    return null;
  end if;
  if p_like then
    insert into public.likes (translation_id, visitor_hash)
    values (p_translation, p_hash) on conflict do nothing;
    get diagnostics v_rows = row_count;
    update public.post_translations set like_count = like_count + v_rows where id = p_translation;
  elsif p_like = false then
    delete from public.likes where translation_id = p_translation and visitor_hash = p_hash;
    get diagnostics v_rows = row_count;
    update public.post_translations set like_count = like_count - v_rows where id = p_translation;
  end if;
  return jsonb_build_object(
    'count', (select like_count from public.post_translations where id = p_translation),
    'liked', exists (select 1 from public.likes
                     where translation_id = p_translation and visitor_hash = p_hash));
end $$;

create function public.subscribe(p_email text, p_lang text) returns void
language sql set search_path = '' as $$
  insert into public.newsletter_subscribers (email, language)
  values (lower(p_email), p_lang) on conflict (email) do nothing;
$$;

create function public.log_event(p_actor uuid, p_action text, p_detail text) returns void
language sql set search_path = '' as $$
  insert into public.audit_logs (actor, action, entity, detail)
  values (p_actor, p_action, 'auth', left(p_detail, 200));
$$;

revoke all on function
  private.asset_json(uuid), private.card(public.published_articles), private.trending(text)
  from public;
grant execute on function private.asset_json(uuid), private.card(public.published_articles),
  private.trending(text) to anon, authenticated;

revoke all on function
  public.blog_categories(text), public.blog_home(text),
  public.blog_list(text, text, text, integer, integer), public.blog_article(text, text),
  public.blog_redirect(text), public.blog_sitemap()
  from public;
grant execute on function
  public.blog_categories(text), public.blog_home(text),
  public.blog_list(text, text, text, integer, integer), public.blog_article(text, text),
  public.blog_redirect(text), public.blog_sitemap()
  to anon, authenticated;

revoke all on function
  public.admin_exists(), public.register_admin(uuid, text, text, text),
  public.hit_rate_limit(text, integer, integer), public.record_view(uuid, text),
  public.like_article(uuid, text, boolean), public.subscribe(text, text),
  public.log_event(uuid, text, text)
  from public, anon, authenticated;
grant execute on function
  public.admin_exists(), public.register_admin(uuid, text, text, text),
  public.hit_rate_limit(text, integer, integer), public.record_view(uuid, text),
  public.like_article(uuid, text, boolean), public.subscribe(text, text),
  public.log_event(uuid, text, text)
  to service_role;
