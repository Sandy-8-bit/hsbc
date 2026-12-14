import { editor } from "@/lib/server";
import { z } from "zod";

const schema = z.object({ ids: z.array(z.uuid()).min(1).max(1000), date: z.iso.datetime() });
export async function PATCH(request: Request) {
  const db = await editor();
  if (!db) return Response.json({ error: "Editor access required." }, { status: 403 });
  const input = schema.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: "Select payments and enter a valid date and time." }, { status: 400 });
  const { data, error } = await db.from("demo_payments").update({ created_at: input.data.date }).in("id", input.data.ids).select("*");
  if (error) return Response.json({ error: "Could not update payment dates." }, { status: 503 });
  return Response.json({ data });
}
