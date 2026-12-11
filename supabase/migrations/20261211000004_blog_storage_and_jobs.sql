-- Storage buckets and the scheduled publishing job.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('blog-media', 'blog-media', true, 10485760, array[
    'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif', 'image/svg+xml',
    'font/woff', 'font/woff2', 'font/ttf', 'font/otf', 'video/mp4', 'video/webm',
    'audio/mpeg', 'application/pdf']),
  -- Private: original uploaded HTML and ZIP packages.
  ('blog-assets', 'blog-assets', false, 52428800, array[
    'application/zip', 'text/html', 'text/css'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "blog admin files" on storage.objects for all to authenticated
  using (bucket_id in ('blog-media', 'blog-assets') and (select private.is_admin()))
  with check (bucket_id in ('blog-media', 'blog-assets') and (select private.is_admin()));

-- Scheduled articles become visible at their publish time by themselves; this
-- job only moves their status label to "published".
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('gb-publish-scheduled', '* * * * *', $job$
      update public.post_translations
      set status = 'published', publish_at = null, updated_at = now()
      where status = 'scheduled' and publish_at <= now()
    $job$);
  end if;
end $$;
