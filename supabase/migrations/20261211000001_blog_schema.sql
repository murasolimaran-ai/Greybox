-- GreyBox blog: tables, indexes, grants and row level security.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;

create table public.admin_profile (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  user_id text not null unique check (user_id ~ '^[a-z0-9._-]{4,30}$'),
  mobile text not null check (mobile ~ '^\+?[0-9]{8,15}$'),
  bio text not null default '',
  photo_path text,
  created_at timestamptz not null default now()
);
-- Only one admin row can ever exist.
create unique index admin_profile_single on public.admin_profile ((true));

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  short_code text not null default '',
  description text not null default '',
  parent_id uuid references public.categories (id) on delete set null,
  image_path text,
  seo_title text not null default '',
  seo_description text not null default '',
  display_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index categories_parent_idx on public.categories (parent_id);

create table public.tags (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  created_at timestamptz not null default now()
);

-- One row per article; its id is the translation group id.
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  content_type text not null default 'article'
    check (content_type in ('article', 'tutorial', 'research', 'review', 'project', 'news')),
  category_id uuid references public.categories (id) on delete restrict,
  created_at timestamptz not null default now()
);
create index posts_category_idx on public.posts (category_id);

create table public.post_tags (
  post_id uuid not null references public.posts (id) on delete cascade,
  tag_id uuid not null references public.tags (id) on delete cascade,
  primary key (post_id, tag_id)
);
create index post_tags_tag_idx on public.post_tags (tag_id);

create table public.post_assets (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references public.posts (id) on delete set null,
  path text not null unique,
  mime text not null,
  size_bytes bigint not null default 0,
  width integer,
  height integer,
  alt text not null default '',
  caption text not null default '',
  credit text not null default '',
  focal_x numeric(4, 3) not null default 0.5 check (focal_x between 0 and 1),
  focal_y numeric(4, 3) not null default 0.5 check (focal_y between 0 and 1),
  variants jsonb not null default '[]',
  created_at timestamptz not null default now()
);
create index post_assets_post_idx on public.post_assets (post_id);

create table public.post_translations (
  id uuid primary key default gen_random_uuid(),
  translation_group_id uuid not null references public.posts (id) on delete cascade,
  language text not null check (language in ('en', 'tl')),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  status text not null default 'draft'
    check (status in ('draft', 'scheduled', 'published', 'unpublished', 'archived')),
  publish_at timestamptz,
  first_published_at timestamptz,
  content_updated_at timestamptz,
  draft_revision_id uuid,
  live_revision_id uuid,
  like_count integer not null default 0,
  view_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (language, slug),
  unique (translation_group_id, language)
);
create index post_translations_listing_idx
  on public.post_translations (language, first_published_at desc)
  where status in ('published', 'scheduled');
create index post_translations_draft_idx on public.post_translations (draft_revision_id);
create index post_translations_live_idx on public.post_translations (live_revision_id);

-- Article content. The draft and the live pointer can differ.
create table public.post_revisions (
  id uuid primary key default gen_random_uuid(),
  translation_id uuid not null references public.post_translations (id) on delete cascade,
  version integer not null default 1,
  slug text not null,
  title text not null default '',
  summary text not null default '',
  content_html text not null default '',
  content_css text not null default '',
  source_html text not null default '',
  source_css text not null default '',
  toc jsonb not null default '[]',
  reading_minutes integer not null default 1,
  featured_asset_id uuid references public.post_assets (id) on delete set null,
  thumbnail_asset_id uuid references public.post_assets (id) on delete set null,
  og_asset_id uuid references public.post_assets (id) on delete set null,
  focus_keyword text not null default '',
  secondary_keywords text not null default '',
  seo_title text not null default '',
  meta_description text not null default '',
  canonical_url text not null default '',
  noindex boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index post_revisions_translation_idx on public.post_revisions (translation_id);
create index post_revisions_featured_idx on public.post_revisions (featured_asset_id);
create index post_revisions_thumbnail_idx on public.post_revisions (thumbnail_asset_id);
create index post_revisions_og_idx on public.post_revisions (og_asset_id);

alter table public.post_translations
  add foreign key (draft_revision_id) references public.post_revisions (id) on delete set null,
  add foreign key (live_revision_id) references public.post_revisions (id) on delete set null;

create table public.likes (
  translation_id uuid not null references public.post_translations (id) on delete cascade,
  visitor_hash text not null,
  created_at timestamptz not null default now(),
  primary key (translation_id, visitor_hash)
);

-- At most one counted view per reader per article per day.
create table public.article_views (
  translation_id uuid not null references public.post_translations (id) on delete cascade,
  visitor_hash text not null,
  viewed_on date not null default current_date,
  primary key (translation_id, visitor_hash, viewed_on)
);
create index article_views_day_idx on public.article_views (viewed_on);

create table public.redirects (
  from_path text primary key,
  to_path text not null,
  created_at timestamptz not null default now()
);

create table public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  language text not null default 'en',
  created_at timestamptz not null default now()
);

create table public.site_settings (
  key text primary key,
  value jsonb not null default '{}',
  is_public boolean not null default false
);

-- Future advertising configuration. Nothing in the site loads ads.
create table public.ad_settings (
  id boolean primary key default true check (id),
  enabled boolean not null default false,
  config jsonb not null default '{}'
);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor uuid,
  action text not null,
  entity text not null,
  entity_id text,
  detail text not null default '',
  created_at timestamptz not null default now()
);
create index audit_logs_created_idx on public.audit_logs (created_at desc);

create table private.rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits integer not null default 1,
  primary key (key, window_start)
);

-- Admin check: the one admin, with a session that still exists, and a second
-- factor when one is enrolled.
create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select
    exists (select 1 from public.admin_profile p where p.id = (select auth.uid()))
    and exists (
      select 1 from auth.sessions s
      where s.id = nullif((select auth.jwt()) ->> 'session_id', '')::uuid
    )
    and (
      coalesce((select auth.jwt()) ->> 'aal', '') = 'aal2'
      or not exists (
        select 1 from auth.mfa_factors f
        where f.user_id = (select auth.uid()) and f.status = 'verified'
      )
    );
$$;

create function private.is_visible(p_status text, p_publish_at timestamptz, p_live uuid)
returns boolean language sql stable set search_path = '' as $$
  select p_live is not null
    and (p_status = 'published' or (p_status = 'scheduled' and p_publish_at <= now()));
$$;

revoke all on function private.is_admin() from public;
revoke all on function private.is_visible(text, timestamptz, uuid) from public;
grant execute on function private.is_admin() to authenticated;
grant execute on function private.is_visible(text, timestamptz, uuid) to anon, authenticated, service_role;

do $$
declare t text;
begin
  foreach t in array array[
    'admin_profile', 'categories', 'tags', 'posts', 'post_tags', 'post_assets',
    'post_translations', 'post_revisions', 'likes', 'article_views', 'redirects',
    'newsletter_subscribers', 'site_settings', 'ad_settings', 'audit_logs'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to service_role', t);
    if t <> 'audit_logs' then
      execute format('grant select, insert, update, delete on public.%I to authenticated', t);
      execute format(
        'create policy admin_all on public.%I for all to authenticated '
        'using ((select private.is_admin())) with check ((select private.is_admin()))', t);
    end if;
  end loop;
end $$;

-- The audit log is read only, even for the admin.
grant select on public.audit_logs to authenticated;
create policy admin_read on public.audit_logs for select to authenticated
  using ((select private.is_admin()));

grant select, insert, update, delete on private.rate_limits to service_role;

-- Public (signed out) read access: published content only.
grant select (name, bio, photo_path) on public.admin_profile to anon;
create policy public_read on public.admin_profile for select to anon using (true);

grant select on public.categories to anon;
create policy public_read on public.categories for select to anon using (active);

grant select on public.tags to anon;
create policy public_read on public.tags for select to anon using (true);

grant select (id, translation_group_id, language, slug, status, publish_at, first_published_at,
  content_updated_at, live_revision_id, like_count, view_count) on public.post_translations to anon;
create policy public_read on public.post_translations for select to anon
  using (private.is_visible(status, publish_at, live_revision_id));

grant select on public.posts to anon;
create policy public_read on public.posts for select to anon using (
  exists (select 1 from public.post_translations t where t.translation_group_id = posts.id)
);

grant select on public.post_tags to anon;
create policy public_read on public.post_tags for select to anon using (
  exists (select 1 from public.post_translations t where t.translation_group_id = post_tags.post_id)
);

grant select (id, translation_id, slug, title, summary, content_html, content_css, toc,
  reading_minutes, featured_asset_id, thumbnail_asset_id, og_asset_id, seo_title,
  meta_description, canonical_url, noindex) on public.post_revisions to anon;
create policy public_read on public.post_revisions for select to anon using (
  exists (select 1 from public.post_translations t where t.live_revision_id = post_revisions.id)
);

grant select (id, path, mime, width, height, alt, caption, credit, focal_x, focal_y, variants)
  on public.post_assets to anon;
create policy public_read on public.post_assets for select to anon using (
  exists (
    select 1 from public.post_revisions r
    join public.post_translations t on t.live_revision_id = r.id
    where post_assets.id in (r.featured_asset_id, r.thumbnail_asset_id, r.og_asset_id)
  )
);

grant select on public.redirects to anon;
create policy public_read on public.redirects for select to anon using (true);

grant select on public.site_settings to anon;
create policy public_read on public.site_settings for select to anon using (is_public);

-- Audit trail for content changes.
create function private.audit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_old jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  v_new jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  v_row jsonb := coalesce(v_new, v_old);
begin
  -- Like and view counter updates are not editorial changes.
  if tg_table_name = 'post_translations' and tg_op = 'UPDATE'
     and v_old ->> 'updated_at' = v_new ->> 'updated_at'
     and v_old ->> 'status' = v_new ->> 'status' then
    return null;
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
revoke all on function private.audit() from public;

do $$
declare t text;
begin
  foreach t in array array['admin_profile', 'categories', 'tags', 'post_assets',
    'post_translations', 'site_settings', 'ad_settings'] loop
    execute format('create trigger %I after insert or update or delete on public.%I '
      'for each row execute function private.audit()', t || '_audit', t);
  end loop;
end $$;
