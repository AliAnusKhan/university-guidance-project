import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { cacheLife } from "next/cache";

export type PlatformStats = {
  students: number;
  experts: number;
  requests: number;
  completed: number;
  /** Present after migration 20261113000000_platform_stats_v2.sql */
  cancelled?: number;
  subjects: number;
};

/**
 * Public aggregate counts for the landing page (no cookies, no personal data).
 * Cached for ~1 minute. Returns null if the platform_stats() function is missing.
 */
export async function getPlatformStats(): Promise<PlatformStats | null> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });

  try {
    const supabase = createSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } }
    );
    const { data, error } = await supabase.rpc("platform_stats");
    if (error || !data) return null;
    return data as PlatformStats;
  } catch {
    return null;
  }
}
