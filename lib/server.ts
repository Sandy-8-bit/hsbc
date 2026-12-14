import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
export async function database() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  const jar = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (items) => {
        for (const item of items) jar.set(item.name, item.value, item.options);
      },
    },
  });
}
export async function editor() {
  const db = await database();
  if (!db) return null;
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) return null;
  const { data } = await db
    .from("admin_profiles")
    .select("active")
    .eq("user_id", user.id)
    .eq("active", true)
    .maybeSingle();
  return data ? db : null;
}
