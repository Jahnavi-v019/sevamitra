import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { CategoryRow, Database } from "@/types/database";
import { hasSupabasePublicEnv } from "./env";

export type CategoryOption = Pick<
  CategoryRow,
  "id" | "slug" | "name_en" | "name_kn"
>;

/**
 * Loads active public service categories without needing user cookies.
 */
export async function getActiveCategories(): Promise<CategoryOption[]> {
  if (!hasSupabasePublicEnv()) {
    return [];
  }

  const supabase = createSupabaseClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );

  const { data, error } = await supabase
    .from("categories")
    .select("id, slug, name_en, name_kn")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (error || !data) {
    return [];
  }

  return data;
}
