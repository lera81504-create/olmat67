import { createAdminClient } from "@/lib/supabase/admin";

export const CHAT_MAX_MESSAGES_PER_MINUTE = 15;
export const CHAT_MAX_TOKENS_PER_DAY = 60000;

export async function hitRateLimit(params: {
  key: string;
  period: "minute" | "day";
  maxCount: number;
  maxTokens: number;
  tokens: number;
}): Promise<boolean> {
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("hit_rate_limit", {
    p_key: params.key,
    p_period: params.period,
    p_max_count: params.maxCount,
    p_max_tokens: params.maxTokens,
    p_tokens: params.tokens,
  });
  if (error) {
    throw new Error(error.message);
  }
  return data === true;
}
