-- Bulk delete in the media library. Adds one read-only function; changes nothing.

-- Says, before anything is deleted, which files admin_delete_asset would refuse
-- and why. The rule must stay the same as the one in admin_delete_asset.
-- Files that no longer exist are left out.
create function public.admin_delete_check(p_ids jsonb) returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
begin
  perform private.require_admin();
  return (
    with checked as (
      select a.id, a.filename, w.n,
        private.asset_usage(a) as usage,
        exists (
          select 1 from public.post_revisions r
          where a.id in (r.featured_asset_id, r.thumbnail_asset_id, r.og_asset_id)
             or strpos(r.content_html, a.path) > 0 or strpos(r.content_css, a.path) > 0) as in_revision
      from (
        select value::uuid as id, min(ordinality) as n
        from jsonb_array_elements_text(p_ids) with ordinality
        group by 1
      ) w
      join public.post_assets a on a.id = w.id
    )
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', c.id,
      'filename', c.filename,
      'blocked', c.usage <> '[]' or c.in_revision,
      'reason', case
        when c.usage <> '[]' then (
          -- "Article title (Featured image, Inline image); Author name (Author image)"
          select string_agg(p.place, '; ' order by p.place)
          from (
            select coalesce(nullif(max(u ->> 'title'), ''), 'Untitled') || ' (' ||
              string_agg(distinct case u ->> 'kind'
                when 'featured' then 'Featured image'
                when 'thumbnail' then 'Thumbnail'
                when 'og' then 'Open Graph image'
                when 'inline' then 'Inline image'
                when 'author' then 'Author image'
                when 'category' then 'Category image'
                else u ->> 'kind' end, ', ') || ')' as place
            from jsonb_array_elements(c.usage) u
            group by coalesce(u ->> 'id', (u ->> 'kind') || ':' || (u ->> 'title'))
          ) p)
        when c.in_revision then 'Used by an older version of an article'
        else '' end
    ) order by c.n), '[]')
    from checked c);
end $$;

revoke all on function public.admin_delete_check(jsonb) from public, anon;
grant execute on function public.admin_delete_check(jsonb) to authenticated;
