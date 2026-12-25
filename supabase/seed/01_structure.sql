-- olmat67: seed — структура каталога
-- Порядок выполнения: сначала миграция схемы (20240101000000_init.sql),
-- затем 01_structure.sql, 02_theory.sql, 03_problems.sql
-- Скрипт идемпотентный (fixed UUID + on conflict do nothing)

insert into public.categories (id, slug, title) values
  ('10000000-0000-4000-8000-000000000001', 'combinatorics', 'Комбинаторика'),
  ('10000000-0000-4000-8000-000000000002', 'geometry', 'Геометрия'),
  ('10000000-0000-4000-8000-000000000003', 'number-theory', 'Теория чисел'),
  ('10000000-0000-4000-8000-000000000004', 'algebra', 'Алгебра'),
  ('10000000-0000-4000-8000-000000000005', 'logic', 'Логика и общие методы')
on conflict (id) do nothing;

insert into public.topics (id, category_id, slug, title) values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'combinatorics-theory', 'Теория: комбинаторика'),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'combinatorics-practice', 'Задачи: комбинаторика'),
  ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000002', 'geometry-theory', 'Теория: геометрия'),
  ('20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000004', 'geometry-practice', 'Задачи: геометрия'),
  ('20000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000003', 'number-theory-theory', 'Теория: теория чисел'),
  ('20000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000003', 'number-theory-practice', 'Задачи: теория чисел'),
  ('20000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000004', 'algebra-theory', 'Теория: алгебра'),
  ('20000000-0000-4000-8000-000000000008', '10000000-0000-4000-8000-000000000004', 'algebra-practice', 'Задачи: алгебра'),
  ('20000000-0000-4000-8000-000000000009', '10000000-0000-4000-8000-000000000005', 'logic-theory', 'Теория: логика и методы'),
  ('20000000-0000-4000-8000-000000000010', '10000000-0000-4000-8000-000000000005', 'logic-practice', 'Задачи: логика');

insert into public.lessons (id, topic_id, slug, title, theory) values
  ('30000000-0000-4000-8000-000000000030', '20000000-0000-4000-8000-000000000002', 'combinatorics-tasks', 'Задачи по комбинаторике', $$Задачи пересказаны своими словами по опубликованным материалам олимпиад; ссылки — ниже. Перед публикацией сверьте условия с оригиналами и проверьте правила использования материалов у организаторов.

**Источники:**
- И1: https://vos.olimpiada.ru/upload/files/Arhive_tasks/2024-25/prigl/math/sol-math-7-prigl-msk-24-25.pdf
- И2: https://vos.olimpiada.ru/upload/files/Arhive_tasks/2024-25/prigl/math/sol-math-9-prigl-msk-24-25.pdf
- И3: https://olympiads.mccme.ru/vmo/2025/i-9.pdf
- И4: https://tasks.olimpiada.ru/upload/files/tasks/115/2024/115-taskssol-math-11-otbor-24-25.pdf
- И5: https://vos.olimpiada.ru/upload/files/Arhive_tasks/2023-24/final/math/sol-math-9-day2-final-23-24.pdf
- И6: https://turgor.ru/problems/46/os-46-baz-sol.pdf
- И7: https://olymp.hse.ru/mirror/pubs/share/790449067.pdf$$),
  ('30000000-0000-4000-8000-000000000031', '20000000-0000-4000-8000-000000000004', 'geometry-tasks', 'Задачи по геометрии', $$Задачи пересказаны своими словами по опубликованным материалам олимпиад; ссылки — ниже. Перед публикацией сверьте условия с оригиналами и проверьте правила использования материалов у организаторов.

**Источники:**
- И1: https://vos.olimpiada.ru/upload/files/Arhive_tasks/2024-25/prigl/math/sol-math-7-prigl-msk-24-25.pdf
- И2: https://vos.olimpiada.ru/upload/files/Arhive_tasks/2024-25/prigl/math/sol-math-9-prigl-msk-24-25.pdf
- И3: https://olympiads.mccme.ru/vmo/2025/i-9.pdf
- И4: https://tasks.olimpiada.ru/upload/files/tasks/115/2024/115-taskssol-math-11-otbor-24-25.pdf
- И5: https://vos.olimpiada.ru/upload/files/Arhive_tasks/2023-24/final/math/sol-math-9-day2-final-23-24.pdf
- И6: https://turgor.ru/problems/46/os-46-baz-sol.pdf
- И7: https://olymp.hse.ru/mirror/pubs/share/790449067.pdf$$),
  ('30000000-0000-4000-8000-000000000032', '20000000-0000-4000-8000-000000000006', 'number-theory-tasks', 'Задачи по теории чисел', $$Задачи пересказаны своими словами по опубликованным материалам олимпиад; ссылки — ниже. Перед публикацией сверьте условия с оригиналами и проверьте правила использования материалов у организаторов.

**Источники:**
- И1: https://vos.olimpiada.ru/upload/files/Arhive_tasks/2024-25/prigl/math/sol-math-7-prigl-msk-24-25.pdf
- И2: https://vos.olimpiada.ru/upload/files/Arhive_tasks/2024-25/prigl/math/sol-math-9-prigl-msk-24-25.pdf
- И3: https://olympiads.mccme.ru/vmo/2025/i-9.pdf
- И4: https://tasks.olimpiada.ru/upload/files/tasks/115/2024/115-taskssol-math-11-otbor-24-25.pdf
- И5: https://vos.olimpiada.ru/upload/files/Arhive_tasks/2023-24/final/math/sol-math-9-day2-final-23-24.pdf
- И6: https://turgor.ru/problems/46/os-46-baz-sol.pdf
- И7: https://olymp.hse.ru/mirror/pubs/share/790449067.pdf$$),
  ('30000000-0000-4000-8000-000000000033', '20000000-0000-4000-8000-000000000008', 'algebra-tasks', 'Задачи по алгебре', $$Задачи пересказаны своими словами по опубликованным материалам олимпиад; ссылки — ниже. Перед публикацией сверьте условия с оригиналами и проверьте правила использования материалов у организаторов.

**Источники:**
- И1: https://vos.olimpiada.ru/upload/files/Arhive_tasks/2024-25/prigl/math/sol-math-7-prigl-msk-24-25.pdf
- И2: https://vos.olimpiada.ru/upload/files/Arhive_tasks/2024-25/prigl/math/sol-math-9-prigl-msk-24-25.pdf
- И3: https://olympiads.mccme.ru/vmo/2025/i-9.pdf
- И4: https://tasks.olimpiada.ru/upload/files/tasks/115/2024/115-taskssol-math-11-otbor-24-25.pdf
- И5: https://vos.olimpiada.ru/upload/files/Arhive_tasks/2023-24/final/math/sol-math-9-day2-final-23-24.pdf
- И6: https://turgor.ru/problems/46/os-46-baz-sol.pdf
- И7: https://olymp.hse.ru/mirror/pubs/share/790449067.pdf$$),
  ('30000000-0000-4000-8000-000000000034', '20000000-0000-4000-8000-000000000010', 'logic-tasks', 'Задачи по логике', $$Задачи пересказаны своими словами по опубликованным материалам олимпиад; ссылки — ниже. Перед публикацией сверьте условия с оригиналами и проверьте правила использования материалов у организаторов.

**Источники:**
- И1: https://vos.olimpiada.ru/upload/files/Arhive_tasks/2024-25/prigl/math/sol-math-7-prigl-msk-24-25.pdf
- И2: https://vos.olimpiada.ru/upload/files/Arhive_tasks/2024-25/prigl/math/sol-math-9-prigl-msk-24-25.pdf
- И3: https://olympiads.mccme.ru/vmo/2025/i-9.pdf
- И4: https://tasks.olimpiada.ru/upload/files/tasks/115/2024/115-taskssol-math-11-otbor-24-25.pdf
- И5: https://vos.olimpiada.ru/upload/files/Arhive_tasks/2023-24/final/math/sol-math-9-day2-final-23-24.pdf
- И6: https://turgor.ru/problems/46/os-46-baz-sol.pdf
- И7: https://olymp.hse.ru/mirror/pubs/share/790449067.pdf$$)
on conflict (id) do nothing;
