import { editor } from "@/lib/server";
export async function GET() {
  const db = await editor();
  if (!db)
    return Response.json({ error: "Editor access required" }, { status: 403 });
  const { data, error } = await db
    .from("audit_events")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);
  return error
    ? Response.json({ error: "Audit history unavailable" }, { status: 503 })
    : Response.json({ data });
}
