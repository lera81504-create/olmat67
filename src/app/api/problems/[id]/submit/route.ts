import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { submitSchema, uuidSchema } from "@/lib/validation/schemas";

export const dynamic = "force-dynamic";

function normalize(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[.\s]+$/, "");
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json(
      { error: "Требуется вход в аккаунт" },
      { status: 401 }
    );
  }

  if (!uuidSchema.safeParse(params.id).success) {
    return NextResponse.json({ error: "Некорректный id" }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const parsed = submitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Некорректный ответ" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: problem } = await admin
    .from("problems")
    .select("id, reference_answer")
    .eq("id", params.id)
    .maybeSingle();
  if (!problem) {
    return NextResponse.json({ error: "Задача не найдена" }, { status: 404 });
  }

  const { data: progress } = await admin
    .from("problem_progress")
    .select("id, attempts, solved, solved_at, hints_shown")
    .eq("user_id", user.id)
    .eq("problem_id", params.id)
    .maybeSingle();

  const attempts: number = (progress?.attempts ?? 0) + 1;
  const answerMatch = String(problem.reference_answer).match(
    /\*\*Ответ\.\*\*\s*(.+)/
  );
  const answerText = answerMatch
    ? answerMatch[1]
    : String(problem.reference_answer);
  const variants = answerText.split(/\s+или\s+/).map(normalize);
  const correct = variants.includes(normalize(parsed.data.answer));

  const baseRow = {
    user_id: user.id,
    problem_id: params.id,
    attempts,
    hints_shown: progress?.hints_shown ?? 0,
  };

  if (correct) {
    const solvedAt = new Date().toISOString();
    await admin.from("problem_progress").upsert(
      { ...baseRow, solved: true, solved_at: solvedAt },
      { onConflict: "user_id,problem_id" }
    );

    const today = new Date().toISOString().slice(0, 10);
    const { data: activity } = await admin
      .from("daily_activity")
      .select("solved_count")
      .eq("user_id", user.id)
      .eq("date", today)
      .maybeSingle();
    const alreadySolved: boolean = progress?.solved === true;
    await admin.from("daily_activity").upsert(
      {
        user_id: user.id,
        date: today,
        solved_count:
          (activity?.solved_count ?? 0) + (alreadySolved ? 0 : 1),
      },
      { onConflict: "user_id,date" }
    );

    return NextResponse.json({
      correct: true,
      solution: problem.reference_answer,
    });
  }

  await admin.from("problem_progress").upsert(
    {
      ...baseRow,
      solved: progress?.solved ?? false,
      solved_at: progress?.solved_at ?? null,
    },
    { onConflict: "user_id,problem_id" }
  );

  return NextResponse.json({ correct: false, attempts });
}
