-- GreyBox blog: admin functions. All run with the caller's rights, so row level
-- security applies in addition to the explicit check.

create function private.require_admin() returns void
language plpgsql set search_path = '' as $$
begin
  if not private.is_admin() then
    raise exception 'Not authorised' using errcode = '42501';
  end if;
end $$;

create function public.admin_me() returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('name', p.name, 'userId', p.user_id, 'mobile', p.mobile,
    'bio', p.bio, 'photoPath', p.photo_path)
  from public.admin_profile p where private.is_admin();
$$;

create function public.admin_save_profile(p jsonb) returns void
language plpgsql set search_path = '' as $$
begin
  perform private.require_admin();
  update public.admin_profile set
    name = p ->> 'name', mobile = p ->> 'mobile',
    bio = coalesce(p ->> 'bio', ''), photo_path = nullif(p ->> 'photoPath', '')
  where id = (select auth.uid());
end $$;

create function public.admin_taxonomy() returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform private.require_admin();
  return jsonb_build_object(
    'categories', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', c.id, 'name', c.name, 'slug', c.slug, 'shortCode', c.short_code,
        'description', c.description, 'parentId', c.parent_id, 'imagePath', c.image_path,
        'seoTitle', c.seo_title, 'seoDescription', c.seo_description,
        'displayOrder', c.display_order, 'active', c.active,
        'count', (select count(*) from public.posts x where x.category_id = c.id))
        order by c.display_order, c.name), '[]') from public.categories c),
    'tags', (select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'name', g.name, 'slug', g.slug,
        'count', (select count(*) from public.post_tags x where x.tag_id = g.id))
        order by g.name), '[]') from public.tags g));
end $$;

create function public.admin_save_category(p jsonb) returns uuid
language plpgsql set search_path = '' as $$
declare v_id uuid := coalesce(nullif(p ->> 'id', '')::uuid, gen_random_uuid());
begin
  perform private.require_admin();
  if nullif(p ->> 'parentId', '')::uuid = v_id then
    raise exception 'A category cannot be its own parent';
  end if;
  insert into public.categories as c (id, name, slug, short_code, description, parent_id,
    image_path, seo_title, seo_description, display_order, active)
  values (v_id, p ->> 'name', p ->> 'slug', coalesce(p ->> 'shortCode', ''),
    coalesce(p ->> 'description', ''), nullif(p ->> 'parentId', '')::uuid,
    nullif(p ->> 'imagePath', ''), coalesce(p ->> 'seoTitle', ''),
    coalesce(p ->> 'seoDescription', ''), coalesce((p ->> 'displayOrder')::integer, 0),
    coalesce((p ->> 'active')::boolean, true))
  on conflict (id) do update set
    name = excluded.name, slug = excluded.slug, short_code = excluded.short_code,
    description = excluded.description, parent_id = excluded.parent_id,
    image_path = excluded.image_path, seo_title = excluded.seo_title,
    seo_description = excluded.seo_description, display_order = excluded.display_order,
    active = excluded.active;
  return v_id;
end $$;

-- Articles are never deleted with a category. p_reassign null means "leave uncategorised".
create function public.admin_delete_category(p_id uuid, p_reassign uuid default null) returns void
language plpgsql set search_path = '' as $$
begin
  perform private.require_admin();
  if p_reassign = p_id then
    raise exception 'Choose a different category';
  end if;
  update public.posts set category_id = p_reassign where category_id = p_id;
  delete from public.categories where id = p_id;
end $$;

create function public.admin_save_tag(p jsonb) returns uuid
language plpgsql set search_path = '' as $$
declare v_id uuid := coalesce(nullif(p ->> 'id', '')::uuid, gen_random_uuid());
begin
  perform private.require_admin();
  insert into public.tags (id, name, slug) values (v_id, p ->> 'name', p ->> 'slug')
  on conflict (id) do update set name = excluded.name, slug = excluded.slug;
  return v_id;
end $$;

create function public.admin_delete_tag(p_id uuid) returns void
language plpgsql set search_path = '' as $$
begin
  perform private.require_admin();
  delete from public.tags where id = p_id;
end $$;

create function public.admin_list_posts(p jsonb default '{}') returns jsonb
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

create function public.admin_get_post(p_id uuid) returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform private.require_admin();
  return (
    select jsonb_build_object(
      'id', t.id, 'groupId', t.translation_group_id, 'language', t.language, 'status', t.status,
      'publishedSlug', case when t.live_revision_id is not null then t.slug end,
      'publishAt', t.publish_at, 'publishedAt', t.first_published_at,
      'hasChanges', t.live_revision_id is not null and t.draft_revision_id <> t.live_revision_id,
      'contentType', po.content_type, 'categoryId', po.category_id,
      'tagIds', (select coalesce(jsonb_agg(tag_id), '[]') from public.post_tags where post_id = po.id),
      'slug', r.slug, 'title', r.title, 'summary', r.summary,
      'sourceHtml', r.source_html, 'sourceCss', r.source_css,
      'featuredAssetId', r.featured_asset_id, 'thumbnailAssetId', r.thumbnail_asset_id,
      'ogAssetId', r.og_asset_id,
      'featured', private.asset_json(r.featured_asset_id),
      'thumbnail', private.asset_json(r.thumbnail_asset_id),
      'og', private.asset_json(r.og_asset_id),
      'focusKeyword', r.focus_keyword, 'secondaryKeywords', r.secondary_keywords,
      'seoTitle', r.seo_title, 'metaDescription', r.meta_description,
      'canonicalUrl', r.canonical_url, 'noindex', r.noindex,
      'translations', (select coalesce(jsonb_agg(jsonb_build_object(
          'id', o.id, 'language', o.language, 'slug', o.slug, 'status', o.status)), '[]')
        from public.post_translations o
        where o.translation_group_id = t.translation_group_id and o.id <> t.id),
      'revisions', (select coalesce(jsonb_agg(jsonb_build_object(
          'id', v.id, 'version', v.version, 'title', v.title, 'updatedAt', v.updated_at,
          'live', v.id = t.live_revision_id, 'draft', v.id = t.draft_revision_id)
          order by v.version desc), '[]')
        from public.post_revisions v where v.translation_id = t.id))
    from public.post_translations t
    join public.posts po on po.id = t.translation_group_id
    join public.post_revisions r on r.id = t.draft_revision_id
    where t.id = p_id);
end $$;

create function public.admin_slug_available(p_lang text, p_slug text, p_exclude uuid default null)
returns boolean language plpgsql stable set search_path = '' as $$
begin
  perform private.require_admin();
  return not exists (
    select 1 from public.post_translations t
    left join public.post_revisions r on r.id = t.draft_revision_id
    where t.language = p_lang and t.id is distinct from p_exclude
      and (t.slug = p_slug or r.slug = p_slug));
end $$;

-- Saves the draft. Never changes what visitors see on a published article,
-- apart from category, tags and content type which belong to the whole group.
create function public.admin_save_post(p jsonb) returns uuid
language plpgsql set search_path = '' as $$
declare
  v_id uuid := nullif(p ->> 'id', '')::uuid;
  v_group uuid := nullif(p ->> 'groupId', '')::uuid;
  v_lang text := p ->> 'language';
  v_slug text := p ->> 'slug';
  t public.post_translations;
  v_rev uuid;
  v_version integer;
begin
  perform private.require_admin();

  if v_id is not null then
    select * into t from public.post_translations where id = v_id for update;
    if t.id is null then
      raise exception 'Article not found';
    end if;
    v_group := t.translation_group_id;
    v_lang := t.language;
  end if;

  if not public.admin_slug_available(v_lang, v_slug, v_id) then
    raise exception 'This URL slug is already used by another % article', v_lang;
  end if;

  if v_group is null then
    insert into public.posts default values returning id into v_group;
  end if;
  update public.posts set
    content_type = coalesce(nullif(p ->> 'contentType', ''), 'article'),
    category_id = nullif(p ->> 'categoryId', '')::uuid
  where id = v_group;

  delete from public.post_tags where post_id = v_group;
  insert into public.post_tags (post_id, tag_id)
  select v_group, value::uuid from jsonb_array_elements_text(coalesce(p -> 'tagIds', '[]'));

  if v_id is null then
    if exists (select 1 from public.post_translations
               where translation_group_id = v_group and language = v_lang) then
      raise exception 'This article already has a % version', v_lang;
    end if;
    insert into public.post_translations (translation_group_id, language, slug)
    values (v_group, v_lang, v_slug) returning * into t;
    v_id := t.id;
  end if;

  v_rev := t.draft_revision_id;
  if v_rev is null or v_rev = t.live_revision_id then
    select coalesce(max(version), 0) + 1 into v_version
    from public.post_revisions where translation_id = v_id;
    insert into public.post_revisions (translation_id, version, slug)
    values (v_id, v_version, v_slug) returning id into v_rev;
  end if;

  update public.post_revisions set
    slug = v_slug,
    title = coalesce(p ->> 'title', ''),
    summary = coalesce(p ->> 'summary', ''),
    content_html = coalesce(p ->> 'contentHtml', ''),
    content_css = coalesce(p ->> 'contentCss', ''),
    source_html = coalesce(p ->> 'sourceHtml', ''),
    source_css = coalesce(p ->> 'sourceCss', ''),
    toc = coalesce(p -> 'toc', '[]'),
    reading_minutes = greatest(coalesce((p ->> 'readingMinutes')::integer, 1), 1),
    featured_asset_id = nullif(p ->> 'featuredAssetId', '')::uuid,
    thumbnail_asset_id = nullif(p ->> 'thumbnailAssetId', '')::uuid,
    og_asset_id = nullif(p ->> 'ogAssetId', '')::uuid,
    focus_keyword = coalesce(p ->> 'focusKeyword', ''),
    secondary_keywords = coalesce(p ->> 'secondaryKeywords', ''),
    seo_title = coalesce(p ->> 'seoTitle', ''),
    meta_description = coalesce(p ->> 'metaDescription', ''),
    canonical_url = coalesce(p ->> 'canonicalUrl', ''),
    noindex = coalesce((p ->> 'noindex')::boolean, false),
    updated_at = now()
  where id = v_rev;

  update public.post_translations set
    draft_revision_id = v_rev,
    slug = case when live_revision_id is null then v_slug else slug end,
    updated_at = clock_timestamp()
  where id = v_id;

  return v_id;
end $$;

create function public.admin_publish(p_id uuid, p_action text, p_at timestamptz default null)
returns void language plpgsql set search_path = '' as $$
declare
  t public.post_translations;
  r public.post_revisions;
  v_old text;
  v_new text;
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
    update public.post_translations set
      status = 'published', slug = r.slug, live_revision_id = r.id, publish_at = null,
      first_published_at = case
        when first_published_at is null or first_published_at > now() then now()
        else first_published_at end,
      content_updated_at = now(), updated_at = clock_timestamp()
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

create function public.admin_delete_post(p_id uuid) returns void
language plpgsql set search_path = '' as $$
declare v_group uuid;
begin
  perform private.require_admin();
  delete from public.post_translations where id = p_id
  returning translation_group_id into v_group;
  delete from public.posts po where po.id = v_group
    and not exists (select 1 from public.post_translations where translation_group_id = po.id);
end $$;

create function public.admin_duplicate_post(p_id uuid) returns uuid
language plpgsql set search_path = '' as $$
declare
  t public.post_translations;
  r public.post_revisions;
  v_group uuid;
  v_id uuid;
  v_rev uuid;
  v_slug text;
  v_try integer := 1;
begin
  perform private.require_admin();
  select * into t from public.post_translations where id = p_id;
  select * into r from public.post_revisions where id = t.draft_revision_id;
  if r.id is null then raise exception 'Article not found'; end if;

  v_slug := left(r.slug, 100) || '-copy';
  while not public.admin_slug_available(t.language, v_slug) loop
    v_try := v_try + 1;
    v_slug := left(r.slug, 100) || '-copy-' || v_try;
  end loop;

  insert into public.posts (content_type, category_id)
  select content_type, category_id from public.posts where id = t.translation_group_id
  returning id into v_group;
  insert into public.post_tags (post_id, tag_id)
  select v_group, tag_id from public.post_tags where post_id = t.translation_group_id;
  insert into public.post_translations (translation_group_id, language, slug)
  values (v_group, t.language, v_slug) returning id into v_id;

  r.id := gen_random_uuid();
  r.translation_id := v_id;
  r.version := 1;
  r.slug := v_slug;
  r.title := r.title || ' (copy)';
  r.created_at := now();
  r.updated_at := now();
  insert into public.post_revisions select r.*;
  update public.post_translations set draft_revision_id = r.id where id = v_id;
  return v_id;
end $$;

-- Joins an existing article into another article's translation group.
create function public.admin_link_translation(p_id uuid, p_target uuid) returns void
language plpgsql set search_path = '' as $$
declare
  t public.post_translations;
  o public.post_translations;
begin
  perform private.require_admin();
  select * into t from public.post_translations where id = p_id for update;
  select * into o from public.post_translations where id = p_target for update;
  if t.id is null or o.id is null then raise exception 'Article not found'; end if;
  if t.translation_group_id = o.translation_group_id then return; end if;
  if exists (select 1 from public.post_translations
             where translation_group_id = o.translation_group_id and language = t.language) then
    raise exception 'That article already has a % version', t.language;
  end if;
  update public.post_translations
  set translation_group_id = o.translation_group_id, updated_at = clock_timestamp()
  where id = p_id;
  delete from public.posts po where po.id = t.translation_group_id
    and not exists (select 1 from public.post_translations where translation_group_id = po.id);
end $$;

create function public.admin_restore_revision(p_id uuid, p_revision uuid) returns void
language plpgsql set search_path = '' as $$
declare
  r public.post_revisions;
begin
  perform private.require_admin();
  select * into r from public.post_revisions where id = p_revision and translation_id = p_id;
  if r.id is null then raise exception 'Version not found'; end if;
  r.id := gen_random_uuid();
  select max(version) + 1 into r.version from public.post_revisions where translation_id = p_id;
  r.created_at := now();
  r.updated_at := now();
  insert into public.post_revisions select r.*;
  update public.post_translations
  set draft_revision_id = r.id, updated_at = clock_timestamp()
  where id = p_id;
end $$;

create function public.admin_assets(p_q text default '', p_page integer default 1) returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform private.require_admin();
  return (
    with matches as (
      select * from public.post_assets a
      where coalesce(p_q, '') = '' or strpos(lower(a.path || ' ' || a.alt), lower(p_q)) > 0
    )
    select jsonb_build_object(
      'total', (select count(*) from matches),
      'items', (select coalesce(jsonb_agg(private.asset_json(m.id)
          || jsonb_build_object('mime', m.mime, 'sizeBytes', m.size_bytes)
          order by m.created_at desc), '[]')
        from (select * from matches order by created_at desc
              limit 24 offset (greatest(p_page, 1) - 1) * 24) m)));
end $$;

create function public.admin_save_asset(p jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare v_id uuid := nullif(p ->> 'id', '')::uuid;
begin
  perform private.require_admin();
  if v_id is null then
    insert into public.post_assets (post_id, path, mime, size_bytes, width, height, alt, variants)
    values (nullif(p ->> 'postId', '')::uuid, p ->> 'path', p ->> 'mime',
      coalesce((p ->> 'sizeBytes')::bigint, 0), (p ->> 'width')::integer,
      (p ->> 'height')::integer, coalesce(p ->> 'alt', ''), coalesce(p -> 'variants', '[]'))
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

-- Returns the storage paths to remove. Refuses while an article uses the file.
create function public.admin_delete_asset(p_id uuid) returns jsonb
language plpgsql set search_path = '' as $$
declare a public.post_assets;
begin
  perform private.require_admin();
  select * into a from public.post_assets where id = p_id;
  if a.id is null then return '[]'; end if;
  if exists (select 1 from public.post_revisions r
             where p_id in (r.featured_asset_id, r.thumbnail_asset_id, r.og_asset_id)
                or strpos(r.content_html, a.path) > 0 or strpos(r.content_css, a.path) > 0) then
    raise exception 'An article still uses this file';
  end if;
  delete from public.post_assets where id = p_id;
  return jsonb_build_array(a.path)
    || coalesce((select jsonb_agg(v ->> 'path') from jsonb_array_elements(a.variants) v), '[]');
end $$;

create function private.seo_warnings(r public.post_revisions) returns text[]
language sql stable set search_path = '' as $$
  select array_remove(array[
    case when r.meta_description = '' then 'No meta description' end,
    case when char_length(r.meta_description) > 160 then 'Meta description over 160 characters' end,
    case when char_length(coalesce(nullif(r.seo_title, ''), r.title)) > 60 then 'Title over 60 characters' end,
    case when r.featured_asset_id is null then 'No featured image' end,
    case when exists (select 1 from public.post_assets a
                      where a.id = r.featured_asset_id and a.alt = '') then 'Featured image has no alt text' end,
    case when r.content_html ~ '<img(?![^>]*\salt="[^"]+")' then 'An article image has no alt text' end
  ], null);
$$;

create function public.admin_seo() returns jsonb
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
    'redirects', (select coalesce(jsonb_agg(jsonb_build_object('from', from_path, 'to', to_path)
      order by created_at desc), '[]') from public.redirects));
end $$;

create function public.admin_delete_redirect(p_from text) returns void
language plpgsql set search_path = '' as $$
begin
  perform private.require_admin();
  delete from public.redirects where from_path = p_from;
end $$;

create function public.admin_dashboard() returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform private.require_admin();
  return jsonb_build_object(
    'posts', (select count(*) from public.post_translations),
    'published', (select count(*) from public.post_translations
      where private.is_visible(status, publish_at, live_revision_id)),
    'drafts', (select count(*) from public.post_translations where status = 'draft'),
    'scheduled', (select count(*) from public.post_translations
      where status = 'scheduled' and publish_at > now()),
    'views', (select count(*) from public.article_views),
    'visitors', (select count(distinct visitor_hash) from public.article_views),
    'likes', (select count(*) from public.likes),
    'subscribers', (select count(*) from public.newsletter_subscribers),
    'popular', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from (
      select t.id, r.title, t.language, t.view_count as views, t.like_count as likes
      from public.post_translations t join public.post_revisions r on r.id = t.draft_revision_id
      where t.view_count + t.like_count > 0
      order by t.view_count + t.like_count * 3 desc limit 5) x),
    'languages', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from (
      select language, count(*) as posts, sum(view_count) as views, sum(like_count) as likes
      from public.post_translations group by language order by language) x),
    'categories', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from (
      select coalesce(c.name, 'Uncategorised') as name, count(*) as posts,
        sum(t.view_count) as views, sum(t.like_count) as likes
      from public.post_translations t
      join public.posts po on po.id = t.translation_group_id
      left join public.categories c on c.id = po.category_id
      group by 1 order by 3 desc, 1) x),
    'seoWarnings', (select count(*) from public.post_translations t
      join public.post_revisions r on r.id = t.draft_revision_id
      where t.status <> 'archived' and cardinality(private.seo_warnings(r)) > 0),
    'missingAssets', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from (
      select t.id, r.title from public.post_translations t
      join public.post_revisions r on r.id = t.draft_revision_id
      where strpos(r.content_html, 'data-missing=') > 0 limit 10) x),
    'upcoming', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from (
      select t.id, r.title, t.language, t.publish_at as "publishAt"
      from public.post_translations t join public.post_revisions r on r.id = t.live_revision_id
      where t.status = 'scheduled' and t.publish_at > now() order by t.publish_at limit 5) x),
    'activity', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from (
      select action, entity, detail, created_at as "createdAt"
      from public.audit_logs order by created_at desc, id desc limit 8) x));
end $$;

create function public.admin_calendar(p_month date) returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform private.require_admin();
  return (
    select coalesce(jsonb_agg(to_jsonb(x) order by x.at), '[]') from (
      select t.id, r.title, t.language, t.status, coalesce(t.publish_at, t.first_published_at) as at
      from public.post_translations t
      join public.post_revisions r on r.id = coalesce(t.live_revision_id, t.draft_revision_id)
      where t.status in ('scheduled', 'published')
        and coalesce(t.publish_at, t.first_published_at) >= date_trunc('month', p_month)
        and coalesce(t.publish_at, t.first_published_at) < date_trunc('month', p_month) + interval '1 month'
    ) x);
end $$;

create function public.admin_languages() returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform private.require_admin();
  return (
    select coalesce(jsonb_agg(to_jsonb(x) order by x."createdAt" desc), '[]') from (
      select po.id as "groupId", po.created_at as "createdAt",
        (select jsonb_object_agg(t.language, jsonb_build_object(
            'id', t.id, 'title', r.title, 'status', t.status))
          from public.post_translations t
          join public.post_revisions r on r.id = t.draft_revision_id
          where t.translation_group_id = po.id) as versions
      from public.posts po
    ) x where x.versions is not null);
end $$;

create function public.admin_audit(p_page integer default 1) returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform private.require_admin();
  return jsonb_build_object(
    'total', (select count(*) from public.audit_logs),
    'items', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from (
      select id, action, entity, detail, created_at as "createdAt" from public.audit_logs
      order by created_at desc, id desc limit 50 offset (greatest(p_page, 1) - 1) * 50) x));
end $$;

create function public.admin_get_settings() returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform private.require_admin();
  return jsonb_build_object(
    'general', coalesce((select value from public.site_settings where key = 'general'), '{}'),
    'ads', (select jsonb_build_object('enabled', enabled, 'config', config) from public.ad_settings),
    'featuredOptions', (select coalesce(jsonb_agg(jsonb_build_object('groupId', translation_group_id, 'title', title)
      order by published_at desc), '[]') from public.published_articles where language = 'en'));
end $$;

create function public.admin_save_settings(p jsonb) returns void
language plpgsql set search_path = '' as $$
begin
  perform private.require_admin();
  if p ? 'general' then
    insert into public.site_settings (key, value, is_public) values ('general', p -> 'general', true)
    on conflict (key) do update set value = excluded.value, is_public = true;
  end if;
  -- Ads stay disabled: only the future configuration is stored.
  if p ? 'adConfig' then
    insert into public.ad_settings (id, enabled, config) values (true, false, p -> 'adConfig')
    on conflict (id) do update set config = excluded.config, enabled = false;
  end if;
end $$;

do $$
declare f regprocedure;
begin
  for f in
    select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname like 'admin\_%' and p.proname <> 'admin_exists'
      or n.nspname = 'private' and p.proname in ('require_admin', 'seo_warnings')
  loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
