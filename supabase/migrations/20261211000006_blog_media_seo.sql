-- Phase 9: media library, redirect manager, sitemap rules and post list.
-- Additive: existing functions keep their names and arguments.

-- Views get a time of day for hourly charts. Older rows keep it empty.
alter table public.article_views add column viewed_at timestamptz;
alter table public.article_views alter column viewed_at set default now();

alter table public.post_assets add column filename text not null default '';
alter table public.post_assets add column content_hash text;
create index post_assets_hash_idx on public.post_assets (content_hash);
update public.post_assets set filename = regexp_replace(path, '^.*/', '');

-- Everywhere a file is used. Inline matches the upload folder, so resized copies count.
create function private.asset_usage(a public.post_assets) returns jsonb
language sql stable set search_path = '' as $$
  with paths as (
    select a.path as p
    union all select v ->> 'path' from jsonb_array_elements(a.variants) v
  ), uses as (
    select k.kind, r.translation_id::text as id, r.title
    from public.post_revisions r
    join public.post_translations t on r.id in (t.draft_revision_id, t.live_revision_id)
      and r.translation_id = t.id
    cross join lateral (values
      ('featured', r.featured_asset_id = a.id),
      ('thumbnail', r.thumbnail_asset_id = a.id),
      ('og', r.og_asset_id = a.id),
      ('inline', exists (select 1 from paths
        where strpos(r.content_html, paths.p) > 0 or strpos(r.content_css, paths.p) > 0))
    ) k (kind, used)
    where k.used
    union
    select 'author', null, p.name from public.admin_profile p
    where p.photo_path in (select paths.p from paths)
    union
    select 'category', null, c.name from public.categories c
    where c.image_path in (select paths.p from paths)
  )
  select coalesce(jsonb_agg(jsonb_build_object('kind', kind, 'id', id, 'title', title)), '[]')
  from uses;
$$;

create function private.library_json(a public.post_assets) returns jsonb
language sql stable set search_path = '' as $$
  select private.asset_json(a.id) || jsonb_build_object(
    'mime', a.mime, 'sizeBytes', a.size_bytes, 'filename', a.filename,
    'createdAt', a.created_at, 'usage', private.asset_usage(a));
$$;

create function public.admin_media(p jsonb default '{}') returns jsonb
language plpgsql stable set search_path = '' as $$
declare v_page integer := greatest(coalesce((p ->> 'page')::integer, 1), 1);
begin
  perform private.require_admin();
  return (
    with matches as (
      select a as asset, a.created_at, a.id from public.post_assets a
      where (coalesce(p ->> 'q', '') = ''
          or strpos(lower(a.filename || ' ' || a.alt), lower(p ->> 'q')) > 0)
        and (coalesce(p ->> 'type', '') = ''
          or (p ->> 'type' = 'image') = (a.mime like 'image/%'))
        and (coalesce(p ->> 'role', '') = ''
          or (p ->> 'role' = 'unused' and private.asset_usage(a) = '[]')
          or private.asset_usage(a) @> jsonb_build_array(jsonb_build_object('kind', p ->> 'role')))
    )
    select jsonb_build_object(
      'total', (select count(*) from matches),
      'items', (select coalesce(jsonb_agg(private.library_json(m.asset)
          order by m.created_at desc, m.id), '[]')
        from (select * from matches order by created_at desc, id
              limit 24 offset (v_page - 1) * 24) m)));
end $$;

-- The same file uploaded again returns the stored copy.
create function public.admin_find_asset(p_hash text) returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform private.require_admin();
  return (select private.asset_json(a.id) from public.post_assets a
          where a.content_hash = p_hash order by a.created_at limit 1);
end $$;

create or replace function public.admin_save_asset(p jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare v_id uuid := nullif(p ->> 'id', '')::uuid;
begin
  perform private.require_admin();
  if v_id is null then
    insert into public.post_assets (post_id, path, mime, size_bytes, width, height, alt, variants,
      filename, content_hash)
    values (nullif(p ->> 'postId', '')::uuid, p ->> 'path', p ->> 'mime',
      coalesce((p ->> 'sizeBytes')::bigint, 0), (p ->> 'width')::integer,
      (p ->> 'height')::integer, coalesce(p ->> 'alt', ''), coalesce(p -> 'variants', '[]'),
      coalesce(nullif(p ->> 'filename', ''), regexp_replace(p ->> 'path', '^.*/', '')),
      nullif(p ->> 'contentHash', ''))
    on conflict (path) do update set mime = excluded.mime, size_bytes = excluded.size_bytes,
      width = excluded.width, height = excluded.height, variants = excluded.variants
    returning id into v_id;
  else
    update public.post_assets set
      alt = coalesce(p ->> 'alt', ''), caption = coalesce(p ->> 'caption', ''),
      credit = coalesce(p ->> 'credit', ''),
      focal_x = coalesce((p ->> 'focalX')::numeric, 0.5),
      focal_y = coalesce((p ->> 'focalY')::numeric, 0.5)
    where id = v_id;
  end if;
  return private.asset_json(v_id);
end $$;

create function private.asset_paths(a public.post_assets) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_array(a.path)
    || coalesce((select jsonb_agg(v ->> 'path') from jsonb_array_elements(a.variants) v), '[]');
$$;

-- Returns the storage paths to remove. Refuses while anything uses the file,
-- including older article versions.
create or replace function public.admin_delete_asset(p_id uuid) returns jsonb
language plpgsql set search_path = '' as $$
declare a public.post_assets;
begin
  perform private.require_admin();
  select * into a from public.post_assets where id = p_id;
  if a.id is null then return '[]'; end if;
  if private.asset_usage(a) <> '[]' or exists (
    select 1 from public.post_revisions r
    where p_id in (r.featured_asset_id, r.thumbnail_asset_id, r.og_asset_id)
       or strpos(r.content_html, a.path) > 0 or strpos(r.content_css, a.path) > 0) then
    raise exception 'This file is still in use';
  end if;
  delete from public.post_assets where id = p_id;
  return private.asset_paths(a);
end $$;

-- Points every use of one file at another, then removes the old record.
create function public.admin_replace_asset(p_old uuid, p_new uuid) returns jsonb
language plpgsql set search_path = '' as $$
declare
  a public.post_assets;
  b public.post_assets;
  v_path text;
begin
  perform private.require_admin();
  select * into a from public.post_assets where id = p_old;
  select * into b from public.post_assets where id = p_new;
  if a.id is null or b.id is null then raise exception 'File not found'; end if;
  if a.id = b.id then raise exception 'Choose a different file'; end if;

  update public.post_revisions set
    featured_asset_id = case when featured_asset_id = a.id then b.id else featured_asset_id end,
    thumbnail_asset_id = case when thumbnail_asset_id = a.id then b.id else thumbnail_asset_id end,
    og_asset_id = case when og_asset_id = a.id then b.id else og_asset_id end
  where a.id in (featured_asset_id, thumbnail_asset_id, og_asset_id);

  for v_path in select jsonb_array_elements_text(private.asset_paths(a)) loop
    update public.post_revisions set
      content_html = replace(content_html, v_path, b.path),
      content_css = replace(content_css, v_path, b.path),
      source_html = replace(source_html, v_path, b.path),
      source_css = replace(source_css, v_path, b.path)
    where strpos(content_html || content_css || source_html || source_css, v_path) > 0;
    update public.admin_profile set photo_path = b.path where photo_path = v_path;
    update public.categories set image_path = b.path where image_path = v_path;
  end loop;

  update public.post_assets set
    alt = case when alt = '' then a.alt else alt end,
    caption = case when caption = '' then a.caption else caption end,
    credit = case when credit = '' then a.credit else credit end
  where id = b.id;
  delete from public.post_assets where id = a.id;
  return private.asset_paths(a);
end $$;

-- Redirect manager -----------------------------------------------------------

create function private.redirect_issues(p_from text, p_to text) returns text[]
language plpgsql stable set search_path = '' as $$
declare
  v_seen text[] := array[p_from];
  v_at text := p_to;
  v_next text;
  v_hops integer := 0;
  v_issues text[] := '{}';
begin
  loop
    if v_at = any (v_seen) then return array['loop']; end if;
    select to_path into v_next from public.redirects where from_path = v_at;
    exit when v_next is null;
    v_seen := v_seen || v_at;
    v_at := v_next;
    v_hops := v_hops + 1;
    exit when v_hops > 20;
  end loop;
  if v_hops > 0 then v_issues := v_issues || 'chain'::text; end if;

  if not (
    v_at in ('/blog', '/blog/en', '/blog/tl', '/blog/about')
    or exists (select 1 from public.published_articles a
               where '/blog/' || a.language || '/' || a.slug = v_at)
    or exists (select 1 from public.categories c
               where c.active and '/blog/category/' || c.slug = v_at)
  ) then
    v_issues := v_issues || 'broken'::text;
  end if;

  if exists (select 1 from public.published_articles a
             where '/blog/' || a.language || '/' || a.slug = p_from) then
    v_issues := v_issues || 'unused'::text;
  end if;
  return v_issues;
end $$;

create function public.admin_save_redirect(p_from text, p_to text) returns void
language plpgsql set search_path = '' as $$
begin
  perform private.require_admin();
  if p_from !~ '^/blog(/(en|tl))?/[a-z0-9]+(-[a-z0-9]+)*$' or p_from in ('/blog/en', '/blog/tl') then
    raise exception 'The old address must be a blog article address such as /blog/en/old-title';
  end if;
  if p_to !~ '^/blog(/[a-z0-9-]+)*$' then
    raise exception 'The new address must start with /blog';
  end if;
  if exists (select 1 from public.published_articles a
             where '/blog/' || a.language || '/' || a.slug = p_from) then
    raise exception 'That address is a published article, so it cannot redirect';
  end if;
  insert into public.redirects (from_path, to_path) values (p_from, p_to)
  on conflict (from_path) do update set to_path = excluded.to_path;
  if 'loop' = any (private.redirect_issues(p_from, p_to)) then
    raise exception 'That would create a redirect loop';
  end if;
end $$;

create or replace function public.admin_seo() returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform private.require_admin();
  return jsonb_build_object(
    'articles', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', t.id, 'title', r.title, 'language', t.language, 'slug', t.slug,
        'status', t.status, 'noindex', r.noindex, 'warnings', to_jsonb(private.seo_warnings(r)))
        order by cardinality(private.seo_warnings(r)) desc, t.updated_at desc), '[]')
      from public.post_translations t
      join public.post_revisions r on r.id = t.draft_revision_id
      where t.status <> 'archived'),
    'redirects', (select coalesce(jsonb_agg(jsonb_build_object('from', from_path, 'to', to_path,
        'issues', to_jsonb(private.redirect_issues(from_path, to_path)))
        order by created_at desc), '[]') from public.redirects));
end $$;

-- The canonical address is returned so the sitemap can leave out pages that
-- point somewhere else.
create or replace function public.blog_sitemap() returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'articles', (select coalesce(jsonb_agg(jsonb_build_object(
        'language', a.language, 'slug', a.slug, 'updatedAt', a.updated_at,
        'canonicalUrl', r.canonical_url)
        order by a.published_at desc), '[]')
      from public.published_articles a
      join public.post_revisions r on r.id = a.revision_id
      where not a.noindex),
    'categories', (select coalesce(jsonb_agg(c.slug), '[]') from public.categories c
      where c.active and exists (select 1 from public.published_articles a where a.category_id = c.id)));
$$;

-- Same as before, except "last modified" moves only when readers see a change.
create or replace function public.admin_publish(p_id uuid, p_action text, p_at timestamptz default null)
returns void language plpgsql set search_path = '' as $$
declare
  t public.post_translations;
  r public.post_revisions;
  v_old text;
  v_new text;
  v_changed boolean;
begin
  perform private.require_admin();
  select * into t from public.post_translations where id = p_id for update;
  if t.id is null then
    raise exception 'Article not found';
  end if;

  if p_action in ('publish', 'schedule') then
    select * into r from public.post_revisions where id = t.draft_revision_id;
    if trim(r.title) = '' then raise exception 'Add a title before publishing'; end if;
    if trim(r.content_html) = '' then raise exception 'Add content before publishing'; end if;
    if not exists (select 1 from public.posts
                   where id = t.translation_group_id and category_id is not null) then
      raise exception 'Choose a category before publishing';
    end if;
  end if;

  if p_action = 'publish' then
    -- Keep old links working when a published slug changes.
    if t.live_revision_id is not null and t.slug <> r.slug then
      v_old := '/blog/' || t.language || '/' || t.slug;
      v_new := '/blog/' || t.language || '/' || r.slug;
      delete from public.redirects where from_path = v_new;
      update public.redirects set to_path = v_new where to_path = v_old;
      insert into public.redirects (from_path, to_path) values (v_old, v_new)
      on conflict (from_path) do update set to_path = excluded.to_path;
    end if;
    delete from public.redirects where from_path = '/blog/' || t.language || '/' || r.slug;
    v_changed := t.live_revision_id is null or t.content_updated_at is null or t.slug <> r.slug
      or exists (
        select 1 from public.post_revisions o where o.id = t.live_revision_id
          and (o.title, o.summary, o.content_html, o.content_css, o.featured_asset_id)
            is distinct from (r.title, r.summary, r.content_html, r.content_css, r.featured_asset_id));
    update public.post_translations set
      status = 'published', slug = r.slug, live_revision_id = r.id, publish_at = null,
      first_published_at = case
        when first_published_at is null or first_published_at > now() then now()
        else first_published_at end,
      content_updated_at = case when v_changed then now() else content_updated_at end,
      updated_at = clock_timestamp()
    where id = p_id;

  elsif p_action = 'schedule' then
    if p_at is null or p_at <= now() then
      raise exception 'Choose a future date and time';
    end if;
    if t.status = 'published' then
      raise exception 'This article is already published. Use Update instead';
    end if;
    update public.post_translations set
      status = 'scheduled', slug = r.slug, live_revision_id = r.id, publish_at = p_at,
      first_published_at = p_at, content_updated_at = p_at, updated_at = clock_timestamp()
    where id = p_id;

  elsif p_action in ('unpublish', 'archive', 'restore') then
    update public.post_translations set
      status = case p_action when 'unpublish' then 'unpublished'
                             when 'archive' then 'archived' else 'draft' end,
      publish_at = null,
      first_published_at = case when first_published_at > now() then null else first_published_at end,
      updated_at = clock_timestamp()
    where id = p_id;
  else
    raise exception 'Unknown action';
  end if;
end $$;

-- Post list with a thumbnail.
create or replace function public.admin_list_posts(p jsonb default '{}') returns jsonb
language plpgsql stable set search_path = '' as $$
declare v_page integer := greatest(coalesce((p ->> 'page')::integer, 1), 1);
begin
  perform private.require_admin();
  return (
    with matches as (
      select t.id, t.translation_group_id as "groupId", t.language, t.slug, t.status,
        t.publish_at as "publishAt", t.first_published_at as "publishedAt",
        t.updated_at as "updatedAt", t.view_count as views, t.like_count as likes,
        r.title, po.content_type as "contentType", c.name as category,
        (select name from public.admin_profile) as author,
        private.asset_json(coalesce(r.thumbnail_asset_id, r.featured_asset_id)) as thumbnail,
        private.is_visible(t.status, t.publish_at, t.live_revision_id) as visible,
        (t.live_revision_id is not null and t.draft_revision_id <> t.live_revision_id) as "hasChanges"
      from public.post_translations t
      join public.posts po on po.id = t.translation_group_id
      join public.post_revisions r on r.id = t.draft_revision_id
      left join public.categories c on c.id = po.category_id
      where (coalesce(p ->> 'status', '') = '' or t.status = p ->> 'status')
        and (coalesce(p ->> 'language', '') = '' or t.language = p ->> 'language')
        and (coalesce(p ->> 'category', '') = '' or po.category_id = (p ->> 'category')::uuid)
        and (coalesce(p ->> 'contentType', '') = '' or po.content_type = p ->> 'contentType')
        and (coalesce(p ->> 'from', '') = '' or t.updated_at >= (p ->> 'from')::date)
        and (coalesce(p ->> 'to', '') = '' or t.updated_at < (p ->> 'to')::date + 1)
        and (coalesce(p ->> 'q', '') = '' or strpos(lower(r.title || ' ' || t.slug), lower(p ->> 'q')) > 0)
    )
    select jsonb_build_object(
      'total', (select count(*) from matches),
      'items', (select coalesce(jsonb_agg(to_jsonb(m) order by m."updatedAt" desc), '[]')
        from (select * from matches order by "updatedAt" desc limit 20 offset (v_page - 1) * 20) m)));
end $$;

-- Permissions.
grant execute on function private.asset_json(uuid) to service_role;
grant select on public.published_articles to service_role;
revoke all on function private.asset_usage(public.post_assets), private.library_json(public.post_assets),
  private.asset_paths(public.post_assets), private.redirect_issues(text, text) from public;
grant execute on function private.asset_usage(public.post_assets), private.library_json(public.post_assets),
  private.asset_paths(public.post_assets), private.redirect_issues(text, text) to authenticated;
revoke all on function public.admin_media(jsonb), public.admin_find_asset(text),
  public.admin_replace_asset(uuid, uuid), public.admin_save_redirect(text, text) from public, anon;
grant execute on function public.admin_media(jsonb), public.admin_find_asset(text),
  public.admin_replace_asset(uuid, uuid), public.admin_save_redirect(text, text) to authenticated;
