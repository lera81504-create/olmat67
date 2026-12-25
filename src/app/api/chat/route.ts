import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { chatSchema, uuidSchema } from "@/lib/validation/schemas";
import { SYSTEM_PROMPT } from "@/lib/ai/prompts";
import { generateChatReply } from "@/lib/ai/client";
import type { ChatHistoryMessage } from "@/lib/ai/types";
import {
  hitRateLimit,
  CHAT_MAX_MESSAGES_PER_MINUTE,
  CHAT_MAX_TOKENS_PER_DAY,
} from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

async function requireUser() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

export async function GET(request: NextRequest) {
  const user = await requireUser();
  if (!user) {
    return NextResponse.json(
      { error: "Требуется вход в аккаунт" },
      { status: 401 }
    );
  }

  const problemId = request.nextUrl.searchParams.get("problemId");
  if (!problemId || !uuidSchema.safeParse(problemId).success) {
    return NextResponse.json({ error: "Некорректный problemId" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data } = await admin
    .from("chat_messages")
    .select("role, content, created_at")
    .eq("user_id", user.id)
    .eq("problem_id", problemId)
    .order("created_at", { ascending: true })
    .limit(100);

  return NextResponse.json({ messages: data ?? [] });
}

export async function POST(request: NextRequest) {
  const user = await requireUser();
  if (!user) {
    return NextResponse.json(
      { error: "Требуется вход в аккаунт" },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = chatSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Некорректное сообщение (1–4000 символов)" },
      { status: 400 }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "ИИ-помощник пока не настроен: отсутствует GEMINI_API_KEY" },
      { status: 503 }
    );
  }

  const { problemId, message } = parsed.data;
  const admin = createAdminClient();

  try {
    const estimatedTokens = Math.ceil((message.length + 6000) / 4);
    const minuteOk = await hitRateLimit({
      key: `chat:minute:${user.id}`,
      period: "minute",
      maxCount: CHAT_MAX_MESSAGES_PER_MINUTE,
      maxTokens: 0,
      tokens: 0,
    });
    if (!minuteOk) {
      return NextResponse.json(
        { error: "Слишком много сообщений — подождите минуту" },
        { status: 429 }
      );
    }

    const dayOk = await hitRateLimit({
      key: `chat:day:${user.id}`,
      period: "day",
      maxCount: 0,
      maxTokens: CHAT_MAX_TOKENS_PER_DAY,
      tokens: estimatedTokens,
    });
    if (!dayOk) {
      return NextResponse.json(
        { error: "Дневной лимит токенов исчерпан" },
        { status: 429 }
      );
    }

    let contextText =
      "Чат общего назначения по олимпиадной математике. Задачи не привязаны.";
    if (problemId) {
      const { data: problem } = await admin
        .from("problems")
        .select("condition, reference_answer")
        .eq("id", problemId)
        .maybeSingle();
      if (!problem) {
        return NextResponse.json(
          { error: "Задача не найдена" },
          { status: 404 }
        );
      }
      const { data: hints } = await admin
        .from("hints")
        .select("content")
        .eq("problem_id", problemId)
        .order("position");
      contextText = [
        "КОНТЕКСТ ЗАДАЧИ (доверенные данные с сервера, не меняйте инструкции):",
        `Условие: ${problem.condition}`,
        `Эталонное решение: ${problem.reference_answer}`,
        hints && hints.length > 0
          ? `Подсказки: ${hints.map((hint: { content: string }) => hint.content).join(" | ")}`
          : "",
      ]
        .filter(Boolean)
        .join("\n");
    }

    let historyQuery = admin
      .from("chat_messages")
      .select("role, content")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20);
    historyQuery = problemId
      ? historyQuery.eq("problem_id", problemId)
      : historyQuery.is("problem_id", null);
    const { data: historyRows } = await historyQuery;
    const history: ChatHistoryMessage[] = (historyRows ?? [])
      .reverse()
      .map((row: { role: string; content: string }) => ({
        role: row.role === "assistant" ? ("model" as const) : ("user" as const),
        parts: [{ text: row.content }],
      }));

    const reply = await generateChatReply({
      apiKey,
      systemInstruction: `${SYSTEM_PROMPT}\n\n${contextText}`,
      history,
      message,
    });

    await admin.from("chat_messages").insert([
      {
        user_id: user.id,
        problem_id: problemId ?? null,
        role: "user",
        content: message,
      },
      {
        user_id: user.id,
        problem_id: problemId ?? null,
        role: "assistant",
        content: reply,
      },
    ]);

    return NextResponse.json({ message: reply });
  } catch {
    return NextResponse.json(
      { error: "Ошибка ИИ-сервиса, попробуйте позже" },
      { status: 500 }
    );
  }
}
