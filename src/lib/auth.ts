import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

/**
 * Returns the signed-in user's profile, or redirects to /login.
 * Deduplicated per request with React cache().
 */
export const requireProfile = cache(async (): Promise<Profile> => {
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, email, role")
    .eq("id", userId)
    .single();

  if (!profile) {
    // Auth user exists but the profiles row is missing (schema not applied yet?).
    redirect("/auth/no-profile");
  }

  return profile as Profile;
});
