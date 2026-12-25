export type ChatHistoryMessage = {
  role: "user" | "model";
  parts: { text: string }[];
};
