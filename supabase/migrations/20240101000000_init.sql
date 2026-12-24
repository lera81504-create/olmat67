-- olmat67: initial schema
-- Apply in Supabase SQL Editor: Project → SQL Editor → New query → paste → Run

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  role text not null default 'student' check (role in ('student', 'admin')),
  grade integer check (grade between 1 and 11),
  created_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null
);

create table public.topics (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories (id) on delete cascade,
  slug text not null unique,
  title text not null
);

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics (id) on delete cascade,
  slug text not null unique,
  title text not null,
  theory text not null default ''
);

create table public.problems (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  condition text not null,
  reference_answer text not null,
  difficulty integer not null default 1 check (difficulty between 1 and 5),
  source text
);

create table public.hints (
  id uuid primary key default gen_random_uuid(),
  problem_id uuid not null references public.problems (id) on delete cascade,
  content text not null,
  position integer not null default 1
);

create table public.problem_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  problem_id uuid not null references public.problems (id) on delete cascade,
  solved boolean not null default false,
  attempts integer not null default 0,
  solved_at timestamptz,
  unique (user_id, problem_id)
);

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  problem_id uuid references public.problems (id) on delete set null,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

create table public.daily_activity (
  user_id uuid not null references public.profiles (id) on delete cascade,
  date date not null default current_date,
  solved_count integer not null default 0,
  primary key (user_id, date)
);

create index problems_lesson_idx on public.problems (lesson_id);
create index hints_problem_idx on public.hints (problem_id, position);
create index chat_messages_user_idx on public.chat_messages (user_id, created_at);

-- Публичное представление задачи БЕЗ reference_answer.
-- Клиент ходит только в этот view; таблица problems закрыта для anon/authenticated.
create view public.problems_public as
select id, lesson_id, condition, difficulty, source
from public.problems;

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

-- Каталог открыто читается всеми
create policy "public read categories" on public.categories
  for select to anon, authenticated using (true);
create policy "public read topics" on public.topics
  for select to anon, authenticated using (true);
create policy "public read lessons" on public.lessons
  for select to anon, authenticated using (true);

-- Профиль: пользователь видит и меняет только свой
create policy "profiles read own" on public.profiles
  for select to authenticated using (auth.uid() = id);
create policy "profiles update own" on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- Прогресс: только свои строки
create policy "progress own" on public.problem_progress
  for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Чат и активность: только свои данные на чтение;
-- вставку сообщений и активность делает сервер (service_role)
create policy "chat read own" on public.chat_messages
  for select to authenticated using (auth.uid() = user_id);
create policy "activity read own" on public.daily_activity
  for select to authenticated using (auth.uid() = user_id);

-- problems и hints не имеют политик вообще: RLS запрещает им весь доступ.
-- Чтение только через service_role на сервере Next.js.

-- Явно отзываем стандартные гранты Supabase, чтобы PostgREST
-- с anon key не мог прочитать закрытые таблицы
revoke all on public.problems from anon, authenticated;
revoke all on public.hints from anon, authenticated;
revoke all on public.chat_messages from anon, authenticated;
revoke all on public.problem_progress from anon;
revoke all on public.profiles from anon;
revoke all on public.daily_activity from anon;

-- Гранты для клиента (все проверки сверху продублированы RLS-политиками)
grant select on public.categories, public.topics, public.lessons to anon, authenticated;
grant select on public.problems_public to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.problem_progress to authenticated;
grant select on public.chat_messages to authenticated;
grant select on public.daily_activity to authenticated;
