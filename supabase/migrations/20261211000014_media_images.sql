-- Images: WebP conversion, renaming and alt text. Adds to what exists; removes nothing.

-- What was uploaded, so the library can show how much smaller the WebP is.
alter table public.post_assets
  add column original_mime text,
  add column original_bytes bigint;

-- Uploads wait here (private) until the server has converted them.
update storage.buckets set allowed_mime_types = array[
  'application/zip', 'text/html', 'text/css',
  'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/tiff', 'image/avif', 'image/svg+xml']
where id = 'blog-assets';

create or replace function private.library_json(a public.post_assets) returns jsonb
language sql stable set search_path = '' as $$
  select private.asset_json(a.id) || jsonb_build_object(
    'mime', a.mime, 'sizeBytes', a.size_bytes, 'filename', a.filename,
    'originalMime', a.original_mime, 'originalBytes', a.original_bytes,
    'createdAt', a.created_at, 'usage', private.asset_usage(a));
$$;

create or replace function public.admin_save_asset(p jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare v_id uuid := nullif(p ->> 'id', '')::uuid;
begin
  perform private.require_admin();
  if v_id is null then
    insert into public.post_assets (post_id, path, mime, size_bytes, width, height, alt, variants,
      filename, content_hash, original_mime, original_bytes)
    values (nullif(p ->> 'postId', '')::uuid, p ->> 'path', p ->> 'mime',
      coalesce((p ->> 'sizeBytes')::bigint, 0), (p ->> 'width')::integer,
      (p ->> 'height')::integer, coalesce(p ->> 'alt', ''), coalesce(p -> 'variants', '[]'),
      coalesce(nullif(p ->> 'filename', ''), regexp_replace(p ->> 'path', '^.*/', '')),
      nullif(p ->> 'contentHash', ''), nullif(p ->> 'originalMime', ''),
      (p ->> 'originalBytes')::bigint)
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

create function public.admin_asset(p_id uuid) returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform private.require_admin();
  return (select private.library_json(a) from public.post_assets a where a.id = p_id);
end $$;

-- WebP quality, 60 to 95.
create function public.admin_image_settings() returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform private.require_admin();
  return jsonb_build_object('quality', coalesce(
    (select (value ->> 'quality')::integer from public.site_settings where key = 'images'), 85));
end $$;

create function public.admin_save_image_settings(p_quality integer) returns void
language plpgsql set search_path = '' as $$
begin
  perform private.require_admin();
  if p_quality is null or p_quality not between 60 and 95 then
    raise exception 'Choose a quality from 60 to 95';
  end if;
  insert into public.site_settings (key, value, is_public)
  values ('images', jsonb_build_object('quality', p_quality), false)
  on conflict (key) do update set value = excluded.value;
end $$;

-- Library alt text for the files an article uses, keyed by the path asked for.
create function public.admin_asset_alts(p_paths jsonb) returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform private.require_admin();
  return (
    select coalesce(jsonb_object_agg(w.path, a.alt), '{}')
    from jsonb_array_elements_text(p_paths) w (path)
    join public.post_assets a on private.asset_paths(a) ? w.path);
end $$;

-- Alt text typed in an article becomes the library's when the picture is used
-- only there. A shared picture only receives it, at publishing, if it has none.
create function public.admin_sync_alts(p_translation uuid, p_alts jsonb, p_final boolean)
returns void
language plpgsql set search_path = '' as $$
declare
  v_item record;
  a public.post_assets;
  v_elsewhere boolean;
begin
  perform private.require_admin();
  for v_item in select key as path, left(value, 300) as alt from jsonb_each_text(p_alts) loop
    continue when btrim(v_item.alt) = '';
    select * into a from public.post_assets x
    where private.asset_paths(x) ? v_item.path limit 1;
    continue when a.id is null or a.alt = v_item.alt;
    v_elsewhere := exists (
      select 1 from jsonb_array_elements(private.asset_usage(a)) u
      where u ->> 'id' is distinct from p_translation::text);
    if not v_elsewhere or (p_final and a.alt = '') then
      update public.post_assets set alt = v_item.alt where id = a.id;
    end if;
  end loop;
end $$;

-- The draft and live versions that show one file inside the article.
create function public.admin_asset_revisions(p_id uuid) returns jsonb
language plpgsql stable set search_path = '' as $$
declare a public.post_assets;
begin
  perform private.require_admin();
  select * into a from public.post_assets where id = p_id;
  if a.id is null then raise exception 'File not found'; end if;
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'revisionId', r.id, 'translationId', t.id, 'language', t.language, 'title', r.title,
      'status', t.status, 'live', r.id = t.live_revision_id, 'draft', r.id = t.draft_revision_id,
      'sourceHtml', r.source_html, 'contentHtml', r.content_html,
      'stamp', md5(r.source_html || r.content_html))
      order by t.id, r.version), '[]')
    from public.post_translations t
    join public.post_revisions r on r.translation_id = t.id
      and r.id in (t.draft_revision_id, t.live_revision_id)
    where exists (select 1 from jsonb_array_elements_text(private.asset_paths(a)) w (path)
                  where strpos(r.source_html, w.path) > 0 or strpos(r.content_html, w.path) > 0));
end $$;

-- Editors that are open on these drafts must load the new text.
create function private.drafts_changed(p_revisions uuid[]) returns void
language sql set search_path = '' as $$
  update public.post_translations
  set draft_version = draft_version + 1, draft_session = null, updated_at = clock_timestamp()
  where draft_revision_id = any (p_revisions);
$$;

-- Saves alt and size changes. Refuses if a version changed after it was read.
-- Only a change to the writer's own HTML makes an open editor out of date; the
-- visitor copy is rebuilt from it at the next save anyway.
create function public.admin_apply_revision_html(p jsonb) returns void
language plpgsql set search_path = '' as $$
declare
  v_item jsonb;
  v_ids uuid[] := '{}';
  v_typed boolean;
begin
  perform private.require_admin();
  for v_item in select value from jsonb_array_elements(p) loop
    select source_html is distinct from v_item ->> 'sourceHtml' into v_typed
    from public.post_revisions where id = (v_item ->> 'revisionId')::uuid;
    update public.post_revisions set
      source_html = v_item ->> 'sourceHtml',
      content_html = v_item ->> 'contentHtml',
      updated_at = now()
    where id = (v_item ->> 'revisionId')::uuid
      and md5(source_html || content_html) = v_item ->> 'stamp';
    if not found then
      raise exception 'An article changed while saving. Please try again';
    end if;
    if v_typed then v_ids := v_ids || (v_item ->> 'revisionId')::uuid; end if;
  end loop;
  perform private.drafts_changed(v_ids);
end $$;

-- The server has already copied the files to their new names. This points every
-- use at them in one step and returns the old files to delete.
create function public.admin_rename_asset(
  p_id uuid, p_filename text, p_path text, p_variants jsonb
) returns jsonb
language plpgsql set search_path = '' as $$
declare
  a public.post_assets;
  v_folder text;
  v_map jsonb;
  v_pair record;
  v_ids uuid[];
begin
  perform private.require_admin();
  select * into a from public.post_assets where id = p_id for update;
  if a.id is null then raise exception 'File not found'; end if;
  v_folder := regexp_replace(a.path, '[^/]*$', '');
  if p_path !~ '^[A-Za-z0-9._/-]+$' or regexp_replace(p_path, '[^/]*$', '') <> v_folder
     or jsonb_array_length(p_variants) <> jsonb_array_length(a.variants)
     or exists (select 1 from jsonb_array_elements(p_variants) v
                where regexp_replace(v ->> 'path', '[^/]*$', '') <> v_folder) then
    raise exception 'That file name is not allowed';
  end if;

  select jsonb_object_agg(old_path, new_path) into v_map from (
    select a.path as old_path, p_path as new_path
    union all
    select o.v ->> 'path', n.v ->> 'path'
    from jsonb_array_elements(a.variants) with ordinality o (v, i)
    join jsonb_array_elements(p_variants) with ordinality n (v, i) using (i)
  ) m where old_path <> new_path;
  if v_map is null then return '[]'; end if;

  select coalesce(array_agg(distinct r.id), '{}') into v_ids
  from public.post_revisions r, jsonb_object_keys(v_map) k
  where strpos(r.content_html || r.content_css || r.source_html || r.source_css, k) > 0;

  -- Every stored version, so restoring an old one still finds the picture.
  for v_pair in select key as old_path, value as new_path from jsonb_each_text(v_map) loop
    update public.post_revisions set
      content_html = replace(content_html, v_pair.old_path, v_pair.new_path),
      content_css = replace(content_css, v_pair.old_path, v_pair.new_path),
      source_html = replace(source_html, v_pair.old_path, v_pair.new_path),
      source_css = replace(source_css, v_pair.old_path, v_pair.new_path)
    where strpos(content_html || content_css || source_html || source_css, v_pair.old_path) > 0;
    update public.admin_profile set photo_path = v_pair.new_path
      where photo_path = v_pair.old_path;
    update public.categories set image_path = v_pair.new_path where image_path = v_pair.old_path;
    update public.newsletter_campaigns
      set articles = replace(articles::text, v_pair.old_path, v_pair.new_path)::jsonb
      where strpos(articles::text, v_pair.old_path) > 0;
  end loop;

  update public.post_assets set path = p_path, filename = left(p_filename, 120),
    variants = p_variants where id = p_id;
  perform private.drafts_changed(v_ids);
  return (select jsonb_agg(k) from jsonb_object_keys(v_map) k);
end $$;

-- As before, and now tells open editors that their draft changed.
create or replace function public.admin_replace_asset(p_old uuid, p_new uuid) returns jsonb
language plpgsql set search_path = '' as $$
declare
  a public.post_assets;
  b public.post_assets;
  v_path text;
  v_ids uuid[];
begin
  perform private.require_admin();
  select * into a from public.post_assets where id = p_old;
  select * into b from public.post_assets where id = p_new;
  if a.id is null or b.id is null then raise exception 'File not found'; end if;
  if a.id = b.id then raise exception 'Choose a different file'; end if;

  select coalesce(array_agg(distinct r.id), '{}') into v_ids
  from public.post_revisions r
  where a.id in (r.featured_asset_id, r.thumbnail_asset_id, r.og_asset_id)
    or exists (select 1 from jsonb_array_elements_text(private.asset_paths(a)) w (path)
               where strpos(r.content_html || r.content_css || r.source_html || r.source_css,
                            w.path) > 0);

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
  perform private.drafts_changed(v_ids);
  return private.asset_paths(a);
end $$;

revoke all on function public.admin_asset(uuid), public.admin_image_settings(),
  public.admin_save_image_settings(integer), public.admin_asset_alts(jsonb),
  public.admin_sync_alts(uuid, jsonb, boolean), public.admin_asset_revisions(uuid),
  public.admin_apply_revision_html(jsonb),
  public.admin_rename_asset(uuid, text, text, jsonb), private.drafts_changed(uuid[])
  from public, anon;
grant execute on function public.admin_asset(uuid), public.admin_image_settings(),
  public.admin_save_image_settings(integer), public.admin_asset_alts(jsonb),
  public.admin_sync_alts(uuid, jsonb, boolean), public.admin_asset_revisions(uuid),
  public.admin_apply_revision_html(jsonb),
  public.admin_rename_asset(uuid, text, text, jsonb), private.drafts_changed(uuid[])
  to authenticated;
