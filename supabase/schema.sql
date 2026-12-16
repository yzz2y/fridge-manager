-- 냉장고 매니저 DB 스키마
-- Supabase 대시보드 → SQL Editor → New query 에 전체를 붙여넣고 Run

-- 재고: 사용자별 · 칸별 재료
create table if not exists public.items (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name       text not null,
  qty        text not null default '보통',
  zone       text not null,
  source     text not null default 'ai',      -- ai | user
  created_at timestamptz not null default now()
);
create index if not exists items_user_idx on public.items(user_id);

-- 사용자가 추가한 냉장고 칸 (기본 칸: 냉장실 · 문칸 · 냉동실은 앱에 내장)
create table if not exists public.zones (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name       text not null,
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

-- 행 단위 보안: 로그인한 본인의 데이터만 읽고 쓸 수 있음
alter table public.items enable row level security;
alter table public.zones enable row level security;

drop policy if exists "items_own" on public.items;
create policy "items_own" on public.items
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "zones_own" on public.zones;
create policy "zones_own" on public.zones
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
