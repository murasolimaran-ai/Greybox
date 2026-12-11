-- Automatic draft saving and bulk tag entry. Adds to what exists; removes nothing.

-- draft_version tells an editor that its copy is out of date. draft_session and
-- draft_seq let a late, older save from the same editor be ignored.
alter table public.post_translations
  add column draft_version integer not null default 1,
  add column draft_session uuid,
  add column draft_seq integer not null default 0;

-- Category, content type and tags belong to the whole article. While a version
-- is published, changes wait here until Publish/Update. Not readable by visitors.
alter table public.post_revisions add column pending jsonb;

create index audit_logs_entity_idx on public.audit_logs (entity_id, created_at desc);

-- Same audit trail, but one entry per editing session instead of one per auto-save.
create or replace function private.audit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_old jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  v_new jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  v_row jsonb := coalesce(v_new, v_old);
begin
  if tg_table_name = 'post_translations' and tg_op = 'UPDATE'
     and v_old ->> 'status' = v_new ->> 'status' then
    -- Like and view counter updates are not editorial changes.
    if v_old ->> 'updated_at' = v_new ->> 'updated_at' then
      return null;
    end if;
    if v_old ->> 'live_revision_id' is not distinct from v_new ->> 'live_revision_id'
       and exists (select 1 from public.audit_logs l
                   where l.entity_id = v_new ->> 'id' and l.entity = 'post_translations'
                     and l.created_at > now() - interval '10 minutes') then
      return null;
    end if;
  end if;
  insert into public.audit_logs (actor, action, entity, entity_id, detail)
  values (
    (select auth.uid()), lower(tg_op), tg_table_name,
    coalesce(v_row ->> 'id', v_row ->> 'key'),
    coalesce(
      case when tg_table_name = 'post_translations'
        then concat(v_row ->> 'language', '/', v_row ->> 'slug', ' (', v_row ->> 'status', ')') end,
      v_row ->> 'name', v_row ->> 'path', ''
    )
  );
  return null;
end $$;

-- Writes content type, category and tags onto an article. A category or tag that
-- was deleted in the meantime is left out.
create function private.apply_meta(p_group uuid, p jsonb) returns void
language plpgsql set search_path = '' as $$
begin
  update public.posts set
    content_type = coalesce(nullif(p ->> 'contentType', ''), 'article'),
    category_id = (select c.id from public.categories c
                   where c.id = nullif(p ->> 'categoryId', '')::uuid)
  where id = p_group;
  delete from public.post_tags x where x.post_id = p_group
    and x.tag_id::text not in (select jsonb_array_elements_text(coalesce(p -> 'tagIds', '[]')));
  insert into public.post_tags (post_id, tag_id)
  select p_group, g.id from public.tags g
  where g.id::text in (select jsonb_array_elements_text(coalesce(p -> 'tagIds', '[]')))
  on conflict do nothing;
end $$;
revoke all on function private.apply_meta(uuid, jsonb) from public;
grant execute on function private.apply_meta(uuid, jsonb) to authenticated;

-- Creates or updates one draft. The editor chooses the id, so repeating a save
-- can never make a second article. Half-finished values are accepted here;
-- admin_publish checks them.
create function public.admin_autosave_post(p jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_id uuid := (p ->> 'id')::uuid;
  v_base integer := coalesce((p ->> 'version')::integer, 0);
  v_session uuid := (p ->> 'session')::uuid;
  v_seq integer := coalesce((p ->> 'seq')::integer, 0);
  v_slug text := left(coalesce(p ->> 'slug', ''), 120);
  v_lang text := p ->> 'language';
  v_target uuid := nullif(p ->> 'groupId', '')::uuid;
  t public.post_translations;
  v_group uuid;
  v_old_group uuid;
  v_public_slug text;
  v_rev uuid;
  v_version integer;
  v_held boolean;
  v_meta jsonb := jsonb_build_object(
    'contentType', p ->> 'contentType', 'categoryId', p ->> 'categoryId',
    'tagIds', coalesce(p -> 'tagIds', '[]'));
begin
  perform private.require_admin();
  if v_id is null or v_session is null then
    raise exception 'The draft could not be saved. Reload the page';
  end if;
  -- Two requests for the same new draft wait for each other.
  perform pg_advisory_xact_lock(hashtextextended(v_id::text, 0));
  select * into t from public.post_translations where id = v_id for update;

  if t.id is null then
    if v_base > 0 then
      raise exception 'This draft was deleted';
    end if;
  elsif t.draft_session = v_session then
    if v_seq <= t.draft_seq then
      return jsonb_build_object('id', t.id, 'groupId', t.translation_group_id,
        'version', t.draft_version, 'savedAt', t.updated_at);
    end if;
  elsif t.draft_version <> v_base then
    raise exception 'This draft was changed in another tab or device';
  end if;

  -- Language and translation link may change only until the first publish.
  v_old_group := t.translation_group_id;
  if t.live_revision_id is not null then
    v_lang := t.language;
    v_group := t.translation_group_id;
  else
    v_group := coalesce(v_target, v_old_group);
    -- "Original" chosen by hand: leave a group that other versions share.
    if v_target is null and coalesce((p ->> 'detach')::boolean, false) and exists (
      select 1 from public.post_translations o
      where o.translation_group_id = v_old_group and o.id <> v_id
    ) then
      v_group := null;
    end if;
    if v_group is null then
      insert into public.posts default values returning id into v_group;
    end if;
    if exists (select 1 from public.post_translations o
               where o.translation_group_id = v_group and o.language = v_lang and o.id <> v_id) then
      raise exception 'This article already has a % version', v_lang;
    end if;
  end if;

  -- The public address column must always be valid and unique. What was typed
  -- is kept on the revision.
  if v_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and public.admin_slug_available(v_lang, v_slug, v_id) then
    v_public_slug := v_slug;
  elsif t.id is not null and t.language = v_lang then
    v_public_slug := t.slug;
  else
    v_public_slug := 'draft-' || replace(v_id::text, '-', '');
  end if;

  if t.id is null then
    insert into public.post_translations (id, translation_group_id, language, slug, draft_version)
    values (v_id, v_group, v_lang, v_public_slug, 0) returning * into t;
  elsif t.live_revision_id is null then
    update public.post_translations set
      translation_group_id = v_group, language = v_lang, slug = v_public_slug
    where id = v_id;
    if v_old_group <> v_group and not exists (
      select 1 from public.post_translations where translation_group_id = v_old_group
    ) then
      update public.post_assets set post_id = v_group where post_id = v_old_group;
      delete from public.posts where id = v_old_group;
    end if;
  end if;

  v_held := exists (select 1 from public.post_translations o
                    where o.translation_group_id = v_group
                      and o.status in ('published', 'scheduled'));
  if not v_held then
    perform private.apply_meta(v_group, v_meta);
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
    featured_asset_id = (select a.id from public.post_assets a
                         where a.id = nullif(p ->> 'featuredAssetId', '')::uuid),
    thumbnail_asset_id = (select a.id from public.post_assets a
                          where a.id = nullif(p ->> 'thumbnailAssetId', '')::uuid),
    og_asset_id = (select a.id from public.post_assets a
                   where a.id = nullif(p ->> 'ogAssetId', '')::uuid),
    focus_keyword = coalesce(p ->> 'focusKeyword', ''),
    secondary_keywords = coalesce(p ->> 'secondaryKeywords', ''),
    seo_title = coalesce(p ->> 'seoTitle', ''),
    meta_description = coalesce(p ->> 'metaDescription', ''),
    canonical_url = coalesce(p ->> 'canonicalUrl', ''),
    noindex = coalesce((p ->> 'noindex')::boolean, false),
    pending = case when v_held then v_meta end,
    updated_at = now()
  where id = v_rev;

  update public.post_translations set
    draft_revision_id = v_rev,
    draft_version = draft_version + 1,
    draft_session = v_session,
    draft_seq = v_seq,
    updated_at = clock_timestamp()
  where id = v_id
  returning * into t;

  return jsonb_build_object('id', t.id, 'groupId', t.translation_group_id,
    'version', t.draft_version, 'savedAt', t.updated_at);
end $$;

-- Finds or creates tags for a pasted list: [{ "name": "...", "slug": "..." }].
-- Matching ignores case and extra spaces, so repeating it creates nothing.
create function public.admin_ensure_tags(p_tags jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_item jsonb;
  v_name text;
  v_slug text;
  g public.tags;
  v_new boolean;
  v_out jsonb := '[]';
begin
  perform private.require_admin();
  if jsonb_array_length(p_tags) > 50 then
    raise exception 'Add at most 50 tags at a time';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('admin_ensure_tags', 0));
  for v_item in select value from jsonb_array_elements(p_tags) loop
    v_name := left(btrim(regexp_replace(coalesce(v_item ->> 'name', ''), '\s+', ' ', 'g')), 60);
    continue when v_name = '';
    v_slug := coalesce(nullif(v_item ->> 'slug', ''),
      'tag-' || left(md5(lower(v_name)), 10));
    v_new := false;
    select * into g from public.tags x
    where lower(btrim(regexp_replace(x.name, '\s+', ' ', 'g'))) = lower(v_name)
    order by x.created_at, x.id limit 1;
    if not found then
      select * into g from public.tags x where x.slug = v_slug;
    end if;
    if not found then
      insert into public.tags (name, slug) values (v_name, v_slug) returning * into g;
      v_new := true;
    end if;
    v_out := v_out || jsonb_build_object('id', g.id, 'name', g.name, 'slug', g.slug,
      'created', v_new);
  end loop;
  return v_out;
end $$;

-- As before, plus the draft version and any category/tags still waiting.
create or replace function public.admin_get_post(p_id uuid) returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform private.require_admin();
  return (
    select jsonb_build_object(
      'id', t.id, 'groupId', t.translation_group_id, 'language', t.language, 'status', t.status,
      'version', t.draft_version,
      'publishedSlug', case when t.live_revision_id is not null then t.slug end,
      'publishAt', t.publish_at, 'publishedAt', t.first_published_at,
      'hasChanges', t.live_revision_id is not null and t.draft_revision_id <> t.live_revision_id,
      'contentType', coalesce(nullif(r.pending ->> 'contentType', ''), po.content_type),
      'categoryId', case when r.pending is null then po.category_id::text
                         else nullif(r.pending ->> 'categoryId', '') end,
      'tagIds', case when r.pending is null then
          (select coalesce(jsonb_agg(tag_id), '[]') from public.post_tags where post_id = po.id)
        else r.pending -> 'tagIds' end,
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

-- As before, plus: waiting category/tags go live, and an unfinished slug or
-- canonical URL is refused with a clear message.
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
    if r.slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then
      raise exception 'Add a URL slug before publishing';
    end if;
    if exists (select 1 from public.post_translations o
               where o.language = t.language and o.slug = r.slug and o.id <> t.id) then
      raise exception 'This URL slug is already used by another % article', t.language;
    end if;
    if r.canonical_url <> '' and r.canonical_url !~ '^https://[^[:space:]]+\.[^[:space:]]+$' then
      raise exception 'The canonical URL must start with https://';
    end if;
    if r.pending is not null then
      perform private.apply_meta(t.translation_group_id, r.pending);
      update public.post_revisions set pending = null where id = r.id;
    end if;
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

-- Restoring a version or linking a translation changes the draft from outside the
-- editor, so older open copies must be told.
create or replace function public.admin_restore_revision(p_id uuid, p_revision uuid) returns void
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
  set draft_revision_id = r.id, draft_version = draft_version + 1, draft_session = null,
    updated_at = clock_timestamp()
  where id = p_id;
end $$;

create or replace function public.admin_link_translation(p_id uuid, p_target uuid) returns void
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
  set translation_group_id = o.translation_group_id, draft_version = draft_version + 1,
    draft_session = null, updated_at = clock_timestamp()
  where id = p_id;
  delete from public.posts po where po.id = t.translation_group_id
    and not exists (select 1 from public.post_translations where translation_group_id = po.id);
end $$;

revoke all on function public.admin_autosave_post(jsonb), public.admin_ensure_tags(jsonb)
  from public, anon;
grant execute on function public.admin_autosave_post(jsonb), public.admin_ensure_tags(jsonb)
  to authenticated;
