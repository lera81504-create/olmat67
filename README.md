# olmat67

Веб-платформа подготовки к олимпиадам по математике (1–11 классы) с ИИ-репетитором.

## Стек

- **Frontend:** Next.js 14 (App Router), TypeScript, Tailwind CSS, KaTeX (формулы)
- **Backend:** Next.js API Routes / Server Actions
- **БД и авторизация:** Supabase (PostgreSQL + Supabase Auth + Row Level Security)
- **ИИ:** Google Gemini API — только серверные запросы
- **Валидация:** Zod

## Модель безопасности

- Серверные ключи (`SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`) никогда не
  попадают в клиентский бандл — только без префикса `NEXT_PUBLIC_` и только в
  серверном коде. `.env*` игнорируется git.
- `reference_answer` и `hints` недоступны с клиента: у `hints` включён RLS без
  политик и отозваны гранты, а у `problems` доступ только к безопасным колонкам
  (column-level grants) — `reference_answer` не выдан никому, кроме
  `service_role`. Клиент читает view `problems_public` (без поля с ответом).
  Чтение закрытых данных идёт через service_role в Next.js API Routes.
- Ученик не может повысить свои права: в профиле изменяются только `full_name`
  и `grade` (роль и email заблокированы), в прогрессе — только `attempts`
  (`solved` заполняет сервер).
- RLS-политики: профиль, прогресс, чат и активность — только собственные данные
  пользователя (`auth.uid()`).
- Strict CSP и другие security-заголовки задаются в `src/lib/security/headers.ts`
  и применяются middleware на все ответы.
- Все входные данные валидируются через Zod.
- Rate limiting ИИ-чата: 15 сообщений в минуту и 60 000 токенов в день на
  пользователя. Счётчики в таблице `rate_limits` (доступ только service_role),
  атомарная проверка — SQL-функция `hit_rate_limit`.
- Серверные API: `POST /api/problems/[id]/hint` (подсказки по одной),
  `POST /api/problems/[id]/submit` (проверка ответа; полное решение возвращается
  только при верном ответе), `GET/POST /api/chat` (ИИ-чат на Gemini).
  Все требуют авторизации; закрытые данные читаются через service_role.

## Запуск локально

1. Создайте проект на [supabase.com](https://supabase.com).
2. Примените миграции по порядку (SQL Editor → New query → вставить → Run):
   `supabase/migrations/20240101000000_init.sql`, затем
   `supabase/migrations/20240103000000_chat.sql` (rate limiting для ИИ-чата).
   Затем наполните базу материалами — выполните по порядку (каждый файл:
   SQL Editor → New query → вставить → Run):
   `supabase/seed/01_structure.sql`, `supabase/seed/02_theory.sql`,
   `supabase/seed/03_problems.sql`. Все сид-скрипты идемпотентны.
3. Скопируйте `.env.example` в `.env.local` и заполните значения:
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` —
     Supabase → Project Settings → API
   - `SUPABASE_SERVICE_ROLE_KEY` — там же (section «API keys», service_role)
   - `GEMINI_API_KEY` — [aistudio.google.com](https://aistudio.google.com/apikey)
4. Для локального теста регистрации отключите подтверждение email:
   Supabase → Authentication → Providers → Email → выключите «Confirm email».
5. Запуск:

```bash
npm install
npm run dev
```

Откройте http://localhost:3000.

## Проверки

```bash
npm run typecheck
npm run build
```

## Этапы разработки

1. ✅ Инициализация проекта, схема БД с RLS, auth (вход/регистрация, личный кабинет)
2. ✅ Сид-данные из материалов (теория, 25 задач с подсказками) + каталог,
   страницы уроков с Markdown/KaTeX и списком задач (ответы скрыты)
3. ✅ Карточка задачи `/problems/[id]`: подсказки по одной, проверка ответа,
   ИИ-чат на Gemini с сократическим промптом и Rate Limiting (Supabase)
4. Личный кабинет: прогресс, уровни, streak
