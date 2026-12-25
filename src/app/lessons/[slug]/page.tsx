import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { MarkdownView } from "@/components/math/markdown";

export const dynamic = "force-dynamic";

type LessonRow = {
  id: string;
  slug: string;
  title: string;
  theory: string;
  topic_id: string;
};
type ProblemRow = {
  id: string;
  condition: string;
  difficulty: number;
  source: string | null;
};

const DIFFICULTY_LABEL: Record<number, string> = {
  2: "Базовый",
  4: "Продвинутый",
  5: "Эксперт",
};

export default async function LessonPage({
  params,
}: {
  params: { slug: string };
}) {
  const supabase = createClient();
  const { data: lessonData } = await supabase
    .from("lessons")
    .select("id, slug, title, theory, topic_id")
    .eq("slug", params.slug)
    .maybeSingle();

  const lesson = lessonData as LessonRow | null;
  if (!lesson) notFound();

  const [topicRes, problemsRes] = await Promise.all([
    supabase
      .from("topics")
      .select("title")
      .eq("id", lesson.topic_id)
      .maybeSingle(),
    supabase
      .from("problems_public")
      .select("id, condition, difficulty, source")
      .eq("lesson_id", lesson.id)
      .order("difficulty"),
  ]);

  const topic = topicRes.data as { title: string } | null;
  const problems = (problemsRes.data ?? []) as ProblemRow[];

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-6 py-10">
      <div>
        {topic && <p className="text-sm text-slate-500">{topic.title}</p>}
        <h1 className="text-3xl font-bold">{lesson.title}</h1>
      </div>

      {lesson.theory && <MarkdownView content={lesson.theory} />}

      {problems.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-2xl font-bold">Задачи</h2>
          {problems.map((problem) => (
            <article
              key={problem.id}
              className="rounded border border-slate-200 bg-white p-4"
            >
              <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
                <span className="rounded bg-slate-100 px-2 py-0.5">
                  {DIFFICULTY_LABEL[problem.difficulty] ??
                    `Уровень ${problem.difficulty}`}
                </span>
                {problem.source && (
                  <span className="text-slate-500">{problem.source}</span>
                )}
              </div>
              <MarkdownView content={problem.condition} />
              <Link
                href={`/problems/${problem.id}`}
                className="mt-3 inline-block text-sm text-blue-600 underline"
              >
                Открыть задачу →
              </Link>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
