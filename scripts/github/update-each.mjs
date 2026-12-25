import { RateLimitError } from "./client.mjs";

/**
 * Update apps one by one and yield { id, result } or { id, error } for each. One broken app does
 * not stop the others. A spent API quota does, and the rest are reported as skipped.
 */
export async function* updateEach(ids, update) {
  let isQuotaSpent = false;
  for (const id of ids) {
    if (isQuotaSpent) {
      yield { id, error: new Error("skipped, rate limit") };
      continue;
    }
    try {
      yield { id, result: await update(id) };
    } catch (error) {
      isQuotaSpent = error instanceof RateLimitError;
      yield { id, error };
    }
  }
}
