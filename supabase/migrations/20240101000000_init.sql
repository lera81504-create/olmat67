-- olmat67: initial schema
-- Скрипт идемпотентный: можно запускать повторно, даже если таблицы уже созданы.
-- Supabase → SQL Editor → New query → вставить → Run

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  role text not null default 'student' check (role in ('student', 'admin')),
  grade integer check (grade between 1 and 11),
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null
);

create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories (id) on delete cascade,
  slug text not null unique,
  title text not null
);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics (id) on delete cascade,
  slug text not null unique,
  title text not null,
  theory text not null default ''
);

create table if not exists public.problems (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  condition text not null,
  reference_answer text not null,
  difficulty integer not null default 1 check (difficulty between 1 and 5),
  source text
);

create table if not exists public.hints (
  id uuid primary key default gen_random_uuid(),
  problem_id uuid not null references public.problems (id) on delete cascade,
  content text not null,
  position integer not null default 1
);

create table if not exists public.problem_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  problem_id uuid not null references public.problems (id) on delete cascade,
  solved boolean not null default false,
  attempts integer not null default 0,
  solved_at timestamptz,
  unique (user_id, problem_id)
);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  problem_id uuid references public.problems (id) on delete set null,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.daily_activity (
  user_id uuid not null references public.profiles (id) on delete cascade,
  date date not null default current_date,
  solved_count integer not null default 0,
  primary key (user_id, date)
);

create index if not exists problems_lesson_idx on public.problems (lesson_id);
create index if not exists hints_problem_idx on public.hints (problem_id, position);
create index if not exists chat_messages_user_idx on public.chat_messages (user_id, created_at);

-- Публичное представление задачи БЕЗ reference_answer.
-- security_invoker = true: view работает с правами запрашивающего,
-- а не с правами владельца (закрывает предупреждение Security Definer View).
create or replace view public.problems_public as
select id, lesson_id, condition, difficulty, source
from public.problems;

alter view public.problems_public set (security_invoker = true);

-- Profile автоматически создаётся при регистрации
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end;
$$;

-- Функция нужна только для триггера, обычным ролям исполнять её запрещено
revoke all on function public.handle_new_user() from public;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Row Level Security включён на всех таблицах
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.topics enable row level security;
alter table public.lessons enable row level security;
alter table public.problems enable row level security;
alter table public.hints enable row level security;
alter table public.problem_progress enable row level security;
alter table public.chat_messages enable row level security;
alter table public.daily_activity enable row level security;

-- Политики. (select auth.uid()) — рекомендованный Supabase вариант,
-- проверка uid выполняется один раз на запрос, а не на каждую строку.

drop policy if exists "public read categories" on public.categories;
create policy "public read categories" on public.categories
  for select to anon, authenticated using (true);

drop policy if exists "public read topics" on public.topics;
create policy "public read topics" on public.topics
  for select to anon, authenticated using (true);

drop policy if exists "public read lessons" on public.lessons;
create policy "public read lessons" on public.lessons
  for select to anon, authenticated using (true);

-- Условия задач публичны, но только те колонки, которые перечислены в grant ниже.
-- reference_answer остаётся недоступным даже при прямом запросе к таблице.
drop policy if exists "public read problems" on public.problems;
create policy "public read problems" on public.problems
  for select to anon, authenticated using (true);

drop policy if exists "profiles read own" on public.profiles;
create policy "profiles read own" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

drop policy if exists "progress own" on public.problem_progress;
create policy "progress own" on public.problem_progress
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "chat read own" on public.chat_messages;
create policy "chat read own" on public.chat_messages
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "activity read own" on public.daily_activity;
create policy "activity read own" on public.daily_activity
  for select to authenticated using ((select auth.uid()) = user_id);

-- hints не имеет политик вообще: RLS запрещает доступ, чтение только через
-- service_role на сервере Next.js.

-- Явно отзываем стандартные гранты Supabase (default privileges),
-- чтобы PostgREST с anon key не мог читать закрытые таблицы
revoke all on public.problems from anon, authenticated;
revoke all on public.hints from anon, authenticated;
revoke all on public.chat_messages from anon, authenticated;
revoke all on public.problem_progress from anon;
revoke all on public.profiles from anon;
revoke all on public.daily_activity from anon;

-- Гранты для клиента (поверх них действуют RLS-политики выше)
grant select on public.categories, public.topics, public.lessons to anon, authenticated;
grant select on public.problems_public to anon, authenticated;

-- Доступ к таблице problems только к безопасным колонкам;
-- reference_answer не выдан нигде, кроме service_role
grant select (id, lesson_id, condition, difficulty, source)
  on public.problems to anon, authenticated;

-- Профиль: чтение своё; изменять можно только full_name и grade,
-- роль (student/admin) и email менять запрещено
grant select on public.profiles to authenticated;
grant update (full_name, grade) on public.profiles to authenticated;

-- Прогресс: можно отмечать попытки, но solved и solved_at заполняет только сервер
grant select on public.problem_progress to authenticated;
grant insert (user_id, problem_id, attempts) on public.problem_progress to authenticated;
grant update (attempts) on public.problem_progress to authenticated;
grant delete on public.problem_progress to authenticated;

grant select on public.chat_messages to authenticated;
grant select on public.daily_activity to authenticated;
