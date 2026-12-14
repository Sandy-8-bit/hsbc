import { createClient } from "@supabase/supabase-js";
import { draft } from "./schema";
import { z } from "zod";
export async function publishedPreview() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url && !key) return null;
  if (!url || !key) throw Error("Incomplete Supabase configuration");
  const { data, error } = await createClient(url, key, {
    global: {
      fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }),
    },
  }).rpc("published_preview");
  if (error?.code === "PGRST202") return null;
  if (error) throw Error("Published scenario unavailable");
  return data
    ? z.object({ version: z.number().int(), draft }).parse(data)
    : null;
}
