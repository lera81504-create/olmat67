-- olmat67: ИИ-чат — rate limiting и подсказки
-- Выполнять ПОСЛЕ 20240101000000_init.sql. Идемпотентно.

-- Сколько подсказок уже показано ученику
alter table public.problem_progress
  add column if not exists hints_shown integer not null default 0;

-- Счётчики лимитов (доступ только через service_role)
create table if not exists public.rate_limits (
  key text primary key,
  window_start timestamptz not null,
  count integer not null default 0,
  tokens integer not null default 0
);

alter table public.rate_limits enable row level security;
revoke all on public.rate_limits from anon, authenticated;

-- Атомарное увеличение счётчика и проверка лимита
create or replace function public.hit_rate_limit(
  p_key text,
  p_period text,
  p_max_count integer,
  p_max_tokens integer,
  p_tokens integer
)
returns boolean
language plpgsql
security definer set search_path = public
as $$
declare
  v_start timestamptz;
  v_count integer;
  v_tokens integer;
begin
  if p_period = 'minute' then
    v_start := date_trunc('minute', now());
  else
    v_start := date_trunc('day', now());
  end if;

  insert into public.rate_limits (key, window_start, count, tokens)
  values (p_key, v_start, 1, p_tokens)
  on conflict (key) do update set
    count = case
      when rate_limits.window_start = v_start then rate_limits.count + 1
      else 1
    end,
    tokens = case
      when rate_limits.window_start = v_start then rate_limits.tokens + p_tokens
      else p_tokens
    end,
    window_start = v_start
  returning count, tokens into v_count, v_tokens;

  if p_period = 'minute' then
    return v_count <= p_max_count;
  end if;
  return v_tokens <= p_max_tokens;
end;
$$;

revoke all on function public.hit_rate_limit(text, text, integer, integer, integer) from public;
grant execute on function public.hit_rate_limit(text, text, integer, integer, integer) to service_role;
