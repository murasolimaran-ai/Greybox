-- One sitemap, a fuller RSS feed and redirects for renamed categories.
-- Additive: blog_sitemap keeps its old fields for the code already running.

-- A date only the sitemap uses. The "Updated" date readers see keeps its old rule
-- (changes to the article itself), while search engines also learn about SEO changes.
alter table public.post_translations add column meta_updated_at timestamptz;
grant select (meta_updated_at) on public.post_translations to anon;

create or replace function public.blog_sitemap() returns jsonb
language sql stable set search_path = '' as $$
  with live as (
    select a.language, a.slug, a.published_at, a.category_slug, r.canonical_url,
      greatest(a.updated_at, t.meta_updated_at) as updated_at
    from public.published_articles a
    join public.post_revisions r on r.id = a.revision_id
    join public.post_translations t on t.id = a.id
    where not a.noindex
  ), listed as (
    -- A category is worth listing only while it has an article search engines may show.
    select c.slug, max(l.updated_at) as updated_at
    from public.categories c
    join live l on l.category_slug = c.slug
    where c.active
    group by c.slug
  )
  select jsonb_build_object(
    'articles', (select coalesce(jsonb_agg(jsonb_build_object(
        'language', language, 'slug', slug, 'updatedAt', updated_at,
        'canonicalUrl', canonical_url) order by published_at desc), '[]') from live),
    'categories', (select coalesce(jsonb_agg(slug order by slug), '[]') from listed),
    'categoryDates', (select coalesce(jsonb_object_agg(slug, updated_at), '{}') from listed));
$$;

-- Newest published articles for the RSS feed. Public details only.
create function public.blog_feed(p_limit integer default 50) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(x) order by x."publishedAt" desc), '[]') from (
    select a.id, a.language, a.slug, a.title, a.summary,
      a.published_at as "publishedAt", a.updated_at as "updatedAt",
      a.category_name as category, r.canonical_url as "canonicalUrl",
      f.path as image, (select p.name from public.admin_profile p limit 1) as author
    from public.published_articles a
    join public.post_revisions r on r.id = a.revision_id
    left join public.post_assets f on f.id = a.featured_asset_id
    where not a.noindex
    order by a.published_at desc, a.id
    limit least(greatest(coalesce(p_limit, 50), 1), 100)
  ) x;
$$;
revoke all on function public.blog_feed(integer) from public;
grant execute on function public.blog_feed(integer) to anon, authenticated;

-- The sitemap date moves when what search engines read about a page changes.
create function private.touch_seo_change() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.live_revision_id is not null and new.live_revision_id is distinct from old.live_revision_id
     and exists (
       select 1 from public.post_revisions a, public.post_revisions b
       where a.id = old.live_revision_id and b.id = new.live_revision_id
         and (a.canonical_url, a.noindex, a.seo_title, a.meta_description)
           is distinct from (b.canonical_url, b.noindex, b.seo_title, b.meta_description)
     ) then
    new.meta_updated_at := now();
  end if;
  return new;
end $$;
create trigger post_translations_seo_change before update of live_revision_id
  on public.post_translations for each row execute function private.touch_seo_change();

-- A published article that moves to another category changed publicly too.
create function private.touch_category_change() returns trigger
language plpgsql set search_path = '' as $$
begin
  update public.post_translations set meta_updated_at = now()
  where translation_group_id = new.id and status = 'published';
  return new;
end $$;
create trigger posts_category_change after update of category_id on public.posts
  for each row when (old.category_id is distinct from new.category_id)
  execute function private.touch_category_change();

-- A renamed category keeps its old address working, like articles already do.
create function private.redirect_category() returns trigger
language plpgsql set search_path = '' as $$
declare v_new text := '/blog/category/' || new.slug;
begin
  delete from public.redirects where from_path = v_new;
  if tg_op = 'UPDATE' and old.slug <> new.slug then
    update public.redirects set to_path = v_new
    where to_path = '/blog/category/' || old.slug;
    insert into public.redirects (from_path, to_path)
    values ('/blog/category/' || old.slug, v_new)
    on conflict (from_path) do update set to_path = excluded.to_path;
  end if;
  return new;
end $$;
create trigger categories_redirect after insert or update of slug on public.categories
  for each row execute function private.redirect_category();
