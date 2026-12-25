"use client";

import { useEffect, useState } from "react";

type ChatMessage = { role: "user" | "assistant"; content: string };

export function ChatWidget({
  problemId,
  isAuthenticated,
}: {
  problemId: string;
  isAuthenticated: boolean;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) return;
    fetch(`/api/chat?problemId=${problemId}`)
      .then((response) => response.json())
      .then((data) => {
        if (Array.isArray(data.messages)) setMessages(data.messages);
      })
      .catch(() => {});
  }, [isAuthenticated, problemId]);

  async function send() {
    const text = input.trim();
    if (!text || loading) return;
    setLoading(true);
    setError(null);
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: text }]);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ problemId, message: text }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Ошибка");
        return;
      }
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.message },
      ]);
    } catch {
      setError("Нет соединения с сервером");
    } finally {
      setLoading(false);
    }
  }

  if (!isAuthenticated) return null;

  return (
    <section className="rounded border border-slate-200 bg-white p-4">
      <h2 className="text-lg font-bold">ИИ-помощник</h2>
      <p className="text-sm text-slate-500">
        Сократический наставник: подсказки по шагам, без готовых ответов.
      </p>
      <div className="mt-3 flex max-h-96 flex-col gap-2 overflow-y-auto">
        {messages.length === 0 && (
          <p className="text-sm text-slate-400">
            Напишите первый вопрос, например: «С чего начать?»
          </p>
        )}
        {messages.map((message, index) => (
          <div
            key={index}
            className={
              message.role === "user"
                ? "max-w-[85%] self-end rounded bg-slate-900 px-3 py-2 text-white"
                : "max-w-[85%] self-start rounded bg-slate-100 px-3 py-2"
            }
          >
            <p className="whitespace-pre-wrap text-sm">{message.content}</p>
          </div>
        ))}
        {loading && <p className="text-sm text-slate-400">Думаю…</p>}
      </div>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      <div className="mt-3 flex gap-2">
        <textarea
          value={input}
          onChange={(event) => setInput(event.target.value)}
          rows={2}
          placeholder="Ваш вопрос…"
          className="flex-1 rounded border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-slate-500"
        />
        <button
          onClick={send}
          disabled={loading || !input.trim()}
          className="self-end rounded bg-slate-900 px-4 py-2 text-white disabled:opacity-50"
        >
          Отправить
        </button>
      </div>
    </section>
  );
}
