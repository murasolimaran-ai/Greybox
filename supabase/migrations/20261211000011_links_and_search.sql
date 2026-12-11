-- On/off switches for the social links, and search suggestions.
-- Additive: the code that is already live keeps working.

-- Everything the admin typed is kept in "brand_admin", which visitors cannot read.
-- "brand", which they can, holds only the links that are switched on.

create or replace function public.admin_brand() returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform private.require_admin();
  return coalesce(
    (select value from public.site_settings where key = 'brand_admin'),
    (select value from public.site_settings where key = 'brand'),
    '{}');
end $$;

create or replace function public.admin_save_brand(p jsonb) returns void
language plpgsql set search_path = '' as $$
declare
  k text;
  v_on boolean;
  v_all jsonb;
  v_public jsonb;
  v_enabled jsonb := '{}';
begin
  perform private.require_admin();
  v_all := jsonb_build_object(
    'companyName', left(trim(coalesce(p ->> 'companyName', '')), 80),
    'companyDescription', left(trim(coalesce(p ->> 'companyDescription', '')), 500),
    'logoPath', left(coalesce(p ->> 'logoPath', ''), 300));
  foreach k in array array['websiteUrl', 'facebook', 'instagram', 'reddit', 'x', 'linkedin', 'profile'] loop
    if coalesce(trim(p ->> k), '') <> '' and trim(p ->> k) !~ '^https://[^\s"<>]+$' then
      raise exception 'Links must start with https:// (%)', k;
    end if;
    v_all := v_all || jsonb_build_object(k, left(coalesce(trim(p ->> k), ''), 300));
  end loop;

  v_public := v_all;
  foreach k in array array['facebook', 'instagram', 'reddit', 'x', 'linkedin', 'profile'] loop
    -- Without a choice a link is on.
    v_on := coalesce((p -> 'enabled' ->> k)::boolean, true);
    v_enabled := v_enabled || jsonb_build_object(k, v_on);
    if not v_on then
      v_public := v_public || jsonb_build_object(k, '');
    end if;
  end loop;
  -- The GreyBox icon shows even without a link, so it needs its own flag.
  v_public := v_public || jsonb_build_object('showProfile', (v_enabled ->> 'profile')::boolean);

  insert into public.site_settings (key, value, is_public)
  values ('brand_admin', v_all || jsonb_build_object('enabled', v_enabled), false)
  on conflict (key) do update set value = excluded.value, is_public = false;
  insert into public.site_settings (key, value, is_public) values ('brand', v_public, true)
  on conflict (key) do update set value = excluded.value, is_public = true;
end $$;

---------------------------------------------------------------- search

-- One rule for the results page and the suggestions. p_q is already lower case.
create function private.matches(a public.published_articles, p_q text) returns boolean
language sql stable set search_path = '' as $$
  select strpos(lower(a.title || ' ' || a.summary || ' ' || coalesce(a.category_name, '')), p_q) > 0
    or exists (
      select 1 from public.post_tags pt join public.tags g on g.id = pt.tag_id
      where pt.post_id = a.translation_group_id and strpos(lower(g.name), p_q) > 0)
    or exists (
      select 1 from public.post_revisions r
      where r.id = a.revision_id
        and strpos(lower(regexp_replace(r.content_html, '<[^>]*>', ' ', 'g')), p_q) > 0);
$$;
revoke all on function private.matches(public.published_articles, text) from public;
grant execute on function private.matches(public.published_articles, text) to anon, authenticated;

create or replace function public.blog_list(
  p_lang text default null, p_q text default null, p_category text default null,
  p_page integer default 1, p_size integer default 9
) returns jsonb
language sql stable set search_path = '' as $$
  with matches as (
    select a.id, a.published_at from public.published_articles a
    where (p_lang is null or a.language = p_lang)
      and (p_category is null or a.category_slug = p_category)
      and (coalesce(p_q, '') = '' or private.matches(a, lower(left(p_q, 100))))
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

-- What the search box offers while the reader types: tags in use and the closest
-- articles, title matches first.
create function public.blog_suggest(p_lang text, p_q text) returns jsonb
language sql stable set search_path = '' as $$
  with q as (select lower(left(trim(p_q), 100)) as text)
  select jsonb_build_object(
    'tags', (select coalesce(jsonb_agg(x.name order by x.name), '[]') from (
      select distinct g.name from q, public.tags g
      join public.post_tags pt on pt.tag_id = g.id
      join public.published_articles a on a.translation_group_id = pt.post_id and a.language = p_lang
      where char_length(q.text) > 1 and strpos(lower(g.name), q.text) > 0
      order by g.name limit 5) x),
    'articles', (select coalesce(jsonb_agg(private.card(a) order by x.rank, a.published_at desc), '[]')
      from (
        select a.id, a.published_at, case
            when strpos(lower(a.title), q.text) = 1 then 0
            when strpos(lower(a.title), ' ' || q.text) > 0 then 1
            when strpos(lower(a.title), q.text) > 0 then 2
            else 3 end as rank
        from q, public.published_articles a
        where a.language = p_lang and char_length(q.text) > 1 and private.matches(a, q.text)
        order by rank, a.published_at desc limit 6) x
      join public.published_articles a on a.id = x.id));
$$;
revoke all on function public.blog_suggest(text, text) from public;
grant execute on function public.blog_suggest(text, text) to anon, authenticated;
