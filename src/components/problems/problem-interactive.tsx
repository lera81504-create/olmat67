"use client";

import { useState } from "react";
import Link from "next/link";
import { MarkdownView } from "@/components/math/markdown";

type HintItem = { hint: string; shown: number; total: number };
type SubmitResult = {
  correct: boolean;
  solution?: string;
  attempts?: number;
};

export function ProblemInteractive({
  problemId,
  isAuthenticated,
}: {
  problemId: string;
  isAuthenticated: boolean;
}) {
  const [hints, setHints] = useState<HintItem[]>([]);
  const [hintError, setHintError] = useState<string | null>(null);
  const [hintLoading, setHintLoading] = useState(false);
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitLoading, setSubmitLoading] = useState(false);

  async function showHint() {
    setHintLoading(true);
    setHintError(null);
    try {
      const response = await fetch(`/api/problems/${problemId}/hint`, {
        method: "POST",
      });
      const data = await response.json();
      if (!response.ok) {
        setHintError(data.error ?? "Ошибка");
        return;
      }
      setHints((prev) => [...prev, data]);
    } catch {
      setHintError("Нет соединения с сервером");
    } finally {
      setHintLoading(false);
    }
  }

  async function submitAnswer() {
    setSubmitLoading(true);
    setSubmitError(null);
    setResult(null);
    try {
      const response = await fetch(`/api/problems/${problemId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answer }),
      });
      const data = await response.json();
      if (!response.ok) {
        setSubmitError(data.error ?? "Ошибка");
        return;
      }
      setResult(data);
    } catch {
      setSubmitError("Нет соединения с сервером");
    } finally {
      setSubmitLoading(false);
    }
  }

  if (!isAuthenticated) {
    return (
      <section className="rounded border border-slate-200 bg-white p-4">
        <p className="text-slate-600">
          Войдите в аккаунт, чтобы получить подсказку, проверить ответ или
          спросить ИИ-помощника.
        </p>
        <Link
          href="/login"
          className="mt-2 inline-block text-blue-600 underline"
        >
          Войти
        </Link>
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded border border-slate-200 bg-white p-4">
        <h2 className="text-lg font-bold">Подсказки</h2>
        <div className="mt-2 flex flex-col gap-2">
          {hints.map((item, index) => (
            <div key={index} className="rounded bg-amber-50 p-3">
              <p className="mb-1 text-xs font-semibold text-amber-700">
                Подсказка {item.shown} из {item.total}
              </p>
              <MarkdownView content={item.hint} />
            </div>
          ))}
        </div>
        {hintError && (
          <p className="mt-2 text-sm text-red-600">{hintError}</p>
        )}
        <button
          onClick={showHint}
          disabled={hintLoading}
          className="mt-3 rounded border border-slate-300 px-4 py-2 disabled:opacity-50"
        >
          {hintLoading
            ? "Загрузка…"
            : hints.length > 0
              ? "Следующая подсказка"
              : "Показать подсказку"}
        </button>
      </section>

      <section className="rounded border border-slate-200 bg-white p-4">
        <h2 className="text-lg font-bold">Проверка ответа</h2>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
            placeholder="Ваш ответ"
            className="flex-1 rounded border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-slate-500"
          />
          <button
            onClick={submitAnswer}
            disabled={submitLoading || !answer.trim()}
            className="rounded bg-slate-900 px-4 py-2 text-white disabled:opacity-50"
          >
            {submitLoading ? "Проверка…" : "Проверить"}
          </button>
        </div>
        {submitError && (
          <p className="mt-2 text-sm text-red-600">{submitError}</p>
        )}
        {result?.correct && (
          <div className="mt-3 rounded bg-green-50 p-3">
            <p className="font-semibold text-green-700">
              Верно! Задача решена.
            </p>
            {result.solution && (
              <div className="mt-2">
                <MarkdownView content={result.solution} />
              </div>
            )}
          </div>
        )}
        {result && !result.correct && (
          <p className="mt-2 text-sm text-amber-700">
            Ответ не совпал
            {result.attempts ? ` (попытка ${result.attempts})` : ""}. Попробуйте
            ещё раз или попросите подсказку.
          </p>
        )}
      </section>
    </div>
  );
}
