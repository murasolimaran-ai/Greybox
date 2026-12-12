-- Publishing rules, enforced by the database. Drafts are never checked.
-- The numbers match src/blog/utils/rules.ts. No data is changed.

-- A letter or digit of any script; punctuation and symbols alone are no word.
create function private.word_count(p text) returns integer
language sql immutable set search_path = '' as $$
  select count(*)::integer
  from regexp_split_to_table(replace(coalesce(p, ''), chr(160), ' '), '\s+') w
  where w ~ '[A-Za-z0-9À-῿Ⰰ-퟿]'
$$;

-- The readable text of sanitized article HTML.
create function private.visible_text(p text) returns text
language sql immutable set search_path = '' as $$
  select replace(replace(replace(replace(replace(
    regexp_replace(
      regexp_replace(
        regexp_replace(coalesce(p, ''), '<svg.*?</svg>', ' ', 'gi'),
        '</?(a|abbr|b|cite|code|del|em|font|i|ins|kbd|mark|q|s|samp|small|span|strong|sub|sup|time|u)(\s[^>]*)?>',
        '', 'gi'),
      '<[^>]*>', ' ', 'g'),
    '&lt;', '<'), '&gt;', '>'), '&quot;', '"'), '&#39;', ''''), '&amp;', '&')
$$;

-- H2 headings with text, not counting one that repeats the title.
create function private.h2_count(p_html text, p_title text) returns integer
language sql immutable set search_path = '' as $$
  select count(*)::integer
  from regexp_matches(
    replace(regexp_replace(coalesce(p_html, ''), '<svg.*?</svg>', ' ', 'gi'), '</h2>', chr(1)),
    '<h2[^>]*>([^' || chr(1) || ']*)' || chr(1), 'g') m
  cross join lateral (
    select lower(trim(regexp_replace(private.visible_text(m[1]), '[\s]+', ' ', 'g'))) as name
  ) h
  where h.name <> ''
    and h.name <> lower(trim(regexp_replace(coalesce(p_title, ''), '\s+', ' ', 'g')))
$$;

-- Another article (not a translation of this one) that is live with this description.
create function private.description_taken(p_text text, p_group uuid) returns boolean
language sql stable set search_path = '' as $$
  select coalesce(trim(p_text), '') <> '' and exists (
    select 1 from public.post_translations t
    join public.post_revisions r on r.id = t.live_revision_id
    where t.status in ('published', 'scheduled')
      and t.translation_group_id is distinct from p_group
      and lower(coalesce(nullif(trim(r.meta_description), ''), trim(r.summary)))
        = lower(trim(p_text)))
$$;

-- For the editor, while typing.
create function public.admin_description_taken(p_text text, p_id uuid) returns boolean
language plpgsql stable set search_path = '' as $$
begin
  perform private.require_admin();
  return private.description_taken(p_text,
    (select translation_group_id from public.post_translations where id = p_id));
end $$;

-- Everything that stops the draft of this article from going live.
create function private.article_problems(p_id uuid) returns text[]
language plpgsql stable set search_path = '' as $$
declare
  t public.post_translations;
  r public.post_revisions;
  v text[] := '{}';
  v_seo text;
  v_meta text;
  v_focus text;
  v_count integer;
begin
  select * into t from public.post_translations where id = p_id;
  select * into r from public.post_revisions where id = t.draft_revision_id;

  if char_length(trim(r.title)) < 10 then
    v := v || 'the title needs at least 10 characters'::text;
  end if;
  if char_length(r.slug) not between 3 and 120 then
    v := v || 'the URL slug needs 3 to 120 characters'::text;
  end if;
  if not exists (select 1 from public.posts p
                 join public.categories c on c.id = p.category_id
                 where p.id = t.translation_group_id and c.active) then
    v := v || 'choose an active category'::text;
  end if;
  select count(*) into v_count from public.post_tags where post_id = t.translation_group_id;
  if v_count not between 3 and 8 then
    v := v || format('use 3 to 8 tags (now %s)', v_count);
  end if;
  if private.word_count(r.summary) < 25 then
    v := v || 'the short description needs at least 25 words'::text;
  end if;
  if not exists (select 1 from public.admin_profile where trim(name) <> '') then
    v := v || 'add your name on the Profile page'::text;
  end if;
  v_count := private.word_count(private.visible_text(r.content_html));
  if v_count < 400 then
    v := v || format('the content needs at least 400 words (now %s)', v_count);
  end if;
  v_count := private.h2_count(r.content_html, r.title);
  if v_count < 4 then
    v := v || format('add at least 4 H2 headings (now %s)', v_count);
  end if;

  v_seo := coalesce(nullif(trim(r.seo_title), ''), trim(r.title));
  if char_length(v_seo) < 30 then
    v := v || 'the SEO title needs at least 30 characters'::text;
  end if;
  v_meta := coalesce(nullif(trim(r.meta_description), ''), trim(r.summary));
  if private.word_count(v_meta) < 25 then
    v := v || 'the meta description needs at least 25 words'::text;
  elsif private.description_taken(v_meta, t.translation_group_id) then
    v := v || 'another article already uses this meta description'::text;
  end if;

  v_focus := lower(trim(r.focus_keyword));
  if v_focus = '' or v_focus ~ '[,;\n]' then
    v := v || 'enter exactly one focus keyword'::text;
  end if;
  select count(distinct k) into v_count
  from (select lower(trim(regexp_replace(x, '\s+', ' ', 'g'))) as k
        from regexp_split_to_table(r.secondary_keywords, '[,;\n]+') x) s
  where k <> '' and k <> v_focus;
  if v_count < 2 then
    v := v || 'add at least 2 secondary keywords'::text;
  end if;
  return v;
end $$;

revoke all on function private.word_count(text), private.visible_text(text),
  private.h2_count(text, text), private.description_taken(text, uuid),
  private.article_problems(uuid) from public;
grant execute on function private.word_count(text), private.visible_text(text),
  private.h2_count(text, text), private.description_taken(text, uuid),
  private.article_problems(uuid) to authenticated;
revoke all on function public.admin_description_taken(text, uuid) from public, anon;
grant execute on function public.admin_description_taken(text, uuid) to authenticated;

-- As in migration 12, plus the publishing rules.
create or replace function public.admin_publish(p_id uuid, p_action text, p_at timestamptz default null)
returns void language plpgsql set search_path = '' as $$
declare
  t public.post_translations;
  r public.post_revisions;
  v_old text;
  v_new text;
  v_changed boolean;
  v_problems text[];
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
    -- A refusal here also undoes the category and tag changes above.
    v_problems := private.article_problems(p_id);
    if cardinality(v_problems) > 0 then
      raise exception 'Not ready to publish: %', array_to_string(v_problems, '; ');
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

-- As in migration 3, plus the category rules.
create or replace function public.admin_save_category(p jsonb) returns uuid
language plpgsql set search_path = '' as $$
declare
  v_id uuid := coalesce(nullif(p ->> 'id', '')::uuid, gen_random_uuid());
  v_name text := trim(coalesce(p ->> 'name', ''));
  v_slug text := coalesce(p ->> 'slug', '');
  v_description text := trim(coalesce(p ->> 'description', ''));
  v_seo_title text := trim(coalesce(p ->> 'seoTitle', ''));
  v_seo_description text := trim(coalesce(p ->> 'seoDescription', ''));
begin
  perform private.require_admin();
  if nullif(p ->> 'parentId', '')::uuid = v_id then
    raise exception 'A category cannot be its own parent';
  end if;
  if char_length(v_name) not between 3 and 60 then
    raise exception 'The category name needs 3 to 60 characters';
  end if;
  if exists (select 1 from public.categories c where c.id <> v_id
             and lower(trim(c.name)) = lower(v_name)) then
    raise exception 'A category with this name already exists';
  end if;
  if v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or char_length(v_slug) not between 3 and 80 then
    raise exception 'The category slug needs 3 to 80 characters: a-z, 0-9 and single dashes';
  end if;
  if private.word_count(v_description) not between 20 and 40 then
    raise exception 'The category description needs 20 to 40 words';
  end if;
  if v_seo_title = '' then
    raise exception 'Add the category SEO title';
  end if;
  if private.word_count(v_seo_description) not between 25 and 35 then
    raise exception 'The category SEO description needs 25 to 35 words';
  end if;
  insert into public.categories as c (id, name, slug, short_code, description, parent_id,
    image_path, seo_title, seo_description, display_order, active)
  values (v_id, v_name, v_slug, coalesce(p ->> 'shortCode', ''),
    v_description, nullif(p ->> 'parentId', '')::uuid,
    nullif(p ->> 'imagePath', ''), v_seo_title,
    v_seo_description, coalesce((p ->> 'displayOrder')::integer, 0),
    coalesce((p ->> 'active')::boolean, true))
  on conflict (id) do update set
    name = excluded.name, slug = excluded.slug, short_code = excluded.short_code,
    description = excluded.description, parent_id = excluded.parent_id,
    image_path = excluded.image_path, seo_title = excluded.seo_title,
    seo_description = excluded.seo_description, display_order = excluded.display_order,
    active = excluded.active;
  return v_id;
end $$;
