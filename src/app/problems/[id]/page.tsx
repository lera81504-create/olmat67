import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { MarkdownView } from "@/components/math/markdown";
import { ProblemInteractive } from "@/components/problems/problem-interactive";
import { ChatWidget } from "@/components/chat/chat-widget";

export const dynamic = "force-dynamic";

type ProblemRow = {
  id: string;
  lesson_id: string;
  condition: string;
  difficulty: number;
  source: string | null;
};

export default async function ProblemPage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = createClient();
  const { data: problemData } = await supabase
    .from("problems_public")
    .select("id, lesson_id, condition, difficulty, source")
    .eq("id", params.id)
    .maybeSingle();

  const problem = problemData as ProblemRow | null;
  if (!problem) notFound();

  const [lessonRes, authRes] = await Promise.all([
    supabase
      .from("lessons")
      .select("title, slug")
      .eq("id", problem.lesson_id)
      .maybeSingle(),
    supabase.auth.getUser(),
  ]);

  const lesson = lessonRes.data as { title: string; slug: string } | null;
  const user = authRes.data.user;

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-6 py-10">
      <div>
        {lesson && (
          <Link
            href={`/lessons/${lesson.slug}`}
            className="text-sm text-blue-600 underline"
          >
            {lesson.title}
          </Link>
        )}
        <h1 className="text-2xl font-bold">Задача</h1>
      </div>

      <article className="rounded border border-slate-200 bg-white p-4">
        {problem.source && (
          <p className="mb-2 text-sm text-slate-500">{problem.source}</p>
        )}
        <MarkdownView content={problem.condition} />
      </article>

      <ProblemInteractive
        problemId={problem.id}
        isAuthenticated={!!user}
      />
      <ChatWidget problemId={problem.id} isAuthenticated={!!user} />
    </main>
  );
}
