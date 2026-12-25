import { z } from "zod";

export const chatSchema = z.object({
  problemId: z.string().uuid().optional(),
  message: z.string().trim().min(1, "Пустое сообщение").max(4000),
});

export const submitSchema = z.object({
  answer: z.string().trim().min(1).max(2000),
});

export const uuidSchema = z.string().uuid();
