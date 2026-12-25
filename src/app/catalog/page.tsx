import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type Category = { id: string; slug: string; title: string };
type Topic = { id: string; category_id: string; slug: string; title: string };
type Lesson = { id: string; topic_id: string; slug: string; title: string };

export default async function CatalogPage() {
  const supabase = createClient();
  const [categoriesRes, topicsRes, lessonsRes] = await Promise.all([
    supabase.from("categories").select("id, slug, title").order("title"),
    supabase.from("topics").select("id, category_id, slug, title").order("title"),
    supabase.from("lessons").select("id, topic_id, slug, title").order("title"),
  ]);

  const categories = (categoriesRes.data ?? []) as Category[];
  const topics = (topicsRes.data ?? []) as Topic[];
  const lessons = (lessonsRes.data ?? []) as Lesson[];

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-6 py-10">
      <h1 className="text-3xl font-bold">Каталог</h1>
      <p className="text-sm text-slate-500">
        Обозначения: a ⫶ b — «a делится на b»; a ≡ b (mod m) — «a − b делится
        на m».
      </p>

      {categories.map((category) => {
        const categoryTopics = topics.filter(
          (topic) => topic.category_id === category.id
        );
        return (
          <section
            key={category.id}
            className="rounded border border-slate-200 bg-white p-4"
          >
            <h2 className="text-xl font-bold">{category.title}</h2>
            <div className="mt-3 flex flex-col gap-3">
              {categoryTopics.map((topic) => {
                const topicLessons = lessons.filter(
                  (lesson) => lesson.topic_id === topic.id
                );
                return (
                  <div key={topic.id}>
                    <h3 className="font-semibold text-slate-700">
                      {topic.title}
                    </h3>
                    <ul className="mt-1 flex flex-col gap-1">
                      {topicLessons.map((lesson) => (
                        <li key={lesson.id}>
                          <Link
                            href={`/lessons/${lesson.slug}`}
                            className="text-blue-600 underline"
                          >
                            {lesson.title}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}

      <section className="rounded border border-slate-200 bg-white p-4">
        <h2 className="text-xl font-bold">Литература для углубления</h2>
        <ul className="mt-2 list-disc pl-5 text-slate-600">
          <li>
            Генкин С. А., Итенберг И. В., Фомин Д. В. «Ленинградские
            математические кружки».
          </li>
          <li>Прасолов В. В. «Задачи по планиметрии» (МЦНМО).</li>
          <li>Алфутова Н. Б., Устинов А. В. «Алгебра и теория чисел» (МЦНМО).</li>
          <li>Виленкин Н. Я. и др. «Комбинаторика».</li>
          <li>
            Заславский А. А., Скопенков А. Б., Скопенков М. Б. (ред.)
            «Элементы математики в задачах» (МЦНМО, 2018).
          </li>
        </ul>
      </section>
    </main>
  );
}
