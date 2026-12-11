-- Translations and their search settings. Adds to what exists; removes nothing.
-- Both functions keep their owner, grants and security settings.

-- As before, plus whether each other-language version asks not to be indexed,
-- which the article page needs for its hreflang links.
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
    'translations', (select coalesce(jsonb_agg(jsonb_build_object('language', o.language, 'slug', o.slug,
        'noindex', o.noindex)), '[]')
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

-- As before, plus isTranslation and groupMeta for the editor.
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
      -- Started in a group that another language began.
      'isTranslation', t.created_at <> po.created_at,
      -- What is stored on the article itself, without changes waiting for Update.
      'groupMeta', jsonb_build_object('contentType', po.content_type, 'categoryId', po.category_id,
        'tagIds', (select coalesce(jsonb_agg(tag_id), '[]') from public.post_tags
          where post_id = po.id)),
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

-- Category, type and tags belong to both languages. A draft that wants exactly
-- what the article already has keeps nothing waiting, so publishing a
-- translation cannot put older values back on the other language.
create function private.drop_unchanged_meta() returns trigger
language plpgsql set search_path = '' as $$
declare
  po public.posts;
begin
  select p.* into po from public.post_translations t
  join public.posts p on p.id = t.translation_group_id
  where t.id = new.translation_id;
  if coalesce(nullif(new.pending ->> 'contentType', ''), 'article') = po.content_type
    and nullif(new.pending ->> 'categoryId', '')::uuid is not distinct from po.category_id
    and array(select x from jsonb_array_elements_text(coalesce(new.pending -> 'tagIds', '[]')) x
              order by x)
      = array(select g.tag_id::text from public.post_tags g where g.post_id = po.id
              order by g.tag_id::text)
  then
    new.pending := null;
  end if;
  return new;
end $$;
revoke all on function private.drop_unchanged_meta() from public;

create trigger post_revisions_unchanged_meta
  before insert or update of pending on public.post_revisions
  for each row when (new.pending is not null)
  execute function private.drop_unchanged_meta();
