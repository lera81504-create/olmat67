import type { ChatHistoryMessage } from "@/lib/ai/types";

const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

export async function generateChatReply(args: {
  apiKey: string;
  systemInstruction: string;
  history: ChatHistoryMessage[];
  message: string;
}): Promise<string> {
  const model = process.env.GEMINI_MODEL ?? "gemini-2.0-flash";
  const response = await fetch(
    `${GEMINI_API_BASE}/${model}:generateContent?key=${args.apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: args.systemInstruction }] },
        contents: [
          ...args.history,
          { role: "user", parts: [{ text: args.message }] },
        ],
      }),
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw new Error(`Gemini API error: ${response.status}`);
  }

  const data = await response.json();
  const parts = data?.candidates?.[0]?.content?.parts ?? [];
  const text = parts
    .map((part: { text?: string }) => part.text ?? "")
    .join("");
  if (!text) {
    throw new Error("Empty response from Gemini");
  }
  return text;
}
