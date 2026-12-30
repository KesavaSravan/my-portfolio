-- 1. Create the portfolio_content table (single JSONB document for atomic updates)
create table if not exists public.portfolio_content (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- 2. Grant table privileges & enable Row Level Security
grant usage on schema public to anon, authenticated;
grant select on table public.portfolio_content to anon, authenticated;
grant insert, update on table public.portfolio_content to authenticated;

alter table public.portfolio_content enable row level security;

-- 3. Public read access (portfolio visitors can view)
drop policy if exists "Public read portfolio_content" on public.portfolio_content;
create policy "Public read portfolio_content"
  on public.portfolio_content
  for select
  to anon, authenticated
  using (true);

-- 4. Admin-only write access (replace email if you use a different login email)
drop policy if exists "Admin insert portfolio_content" on public.portfolio_content;
create policy "Admin insert portfolio_content"
  on public.portfolio_content
  for insert
  to authenticated
  with check (lower(coalesce(auth.jwt() ->> 'email', '')) = 'kesavasravan4679@gmail.com');

drop policy if exists "Admin update portfolio_content" on public.portfolio_content;
create policy "Admin update portfolio_content"
  on public.portfolio_content
  for update
  to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'kesavasravan4679@gmail.com')
  with check (lower(coalesce(auth.jwt() ->> 'email', '')) = 'kesavasravan4679@gmail.com');

-- 5. Create public storage bucket for resume PDF & profile images
insert into storage.buckets (id, name, public)
values ('portfolio-assets', 'portfolio-assets', true)
on conflict (id) do nothing;

-- 6. Storage RLS: Public read, Admin-only upload/update/delete
drop policy if exists "Public read portfolio-assets" on storage.objects;
create policy "Public read portfolio-assets"
  on storage.objects
  for select
  to public
  using (bucket_id = 'portfolio-assets');

drop policy if exists "Admin upload portfolio-assets" on storage.objects;
create policy "Admin upload portfolio-assets"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'portfolio-assets'
    and lower(coalesce(auth.jwt() ->> 'email', '')) = 'kesavasravan4679@gmail.com'
  );

drop policy if exists "Admin update portfolio-assets" on storage.objects;
create policy "Admin update portfolio-assets"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'portfolio-assets'
    and lower(coalesce(auth.jwt() ->> 'email', '')) = 'kesavasravan4679@gmail.com'
  );

drop policy if exists "Admin delete portfolio-assets" on storage.objects;
create policy "Admin delete portfolio-assets"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'portfolio-assets'
    and lower(coalesce(auth.jwt() ->> 'email', '')) = 'kesavasravan4679@gmail.com'
  );
