import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { uuidSchema } from "@/lib/validation/schemas";

export const dynamic = "force-dynamic";

export async function POST(
  _request: NextRequest,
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

  const admin = createAdminClient();
  const { data: problem } = await admin
    .from("problems")
    .select("id")
    .eq("id", params.id)
    .maybeSingle();
  if (!problem) {
    return NextResponse.json({ error: "Задача не найдена" }, { status: 404 });
  }

  const { data: hints } = await admin
    .from("hints")
    .select("id, content, position")
    .eq("problem_id", params.id)
    .order("position");
  const hintList = hints ?? [];
  if (hintList.length === 0) {
    return NextResponse.json(
      { error: "Для этой задачи подсказок нет" },
      { status: 404 }
    );
  }

  const { data: progress } = await admin
    .from("problem_progress")
    .select("id, attempts, hints_shown")
    .eq("user_id", user.id)
    .eq("problem_id", params.id)
    .maybeSingle();

  const hintsShown: number = progress?.hints_shown ?? 0;
  if (hintsShown >= hintList.length) {
    return NextResponse.json(
      { error: "Это все подсказки для задачи" },
      { status: 409 }
    );
  }

  const hint = hintList[hintsShown];
  const { error: upsertError } = await admin.from("problem_progress").upsert(
    {
      user_id: user.id,
      problem_id: params.id,
      hints_shown: hintsShown + 1,
      attempts: progress?.attempts ?? 0,
    },
    { onConflict: "user_id,problem_id" }
  );
  if (upsertError) {
    return NextResponse.json(
      { error: "Не удалось сохранить прогресс" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    hint: hint.content,
    shown: hintsShown + 1,
    total: hintList.length,
  });
}
