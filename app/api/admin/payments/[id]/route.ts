import { editor } from "@/lib/server";
import { z } from "zod";

const schema = z.object({ amount_paise: z.number().int().positive().max(100000000000), method: z.enum(["IMPS", "NEFT", "RTGS"]), remarks: z.string().trim().max(200), status: z.enum(["Pending", "Processed", "Successful", "Failed"]), name: z.string().trim().max(120).optional(), created_at: z.iso.datetime().optional() }).refine((p) => p.method !== "IMPS" || p.amount_paise <= 50000000);

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const db = await editor();
  if (!db) return Response.json({ error: "Editor access required." }, { status: 403 });
  const id = z.uuid().safeParse((await params).id);
  const input = schema.safeParse(await request.json().catch(() => null));
  if (!id.success || !input.success) return Response.json({ error: "Check the payment details and IMPS limit." }, { status: 400 });
  const { data, error } = await db.from("demo_payments").update(input.data).eq("id", id.data).select("*").maybeSingle();
  if (error) return Response.json({ error: "Could not update payment." }, { status: 503 });
  if (!data) return Response.json({ error: "Payment not found." }, { status: 404 });
  return Response.json({ data });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const db = await editor();
  if (!db) return Response.json({ error: "Editor access required." }, { status: 403 });
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) return Response.json({ error: "Invalid payment." }, { status: 400 });
  const { data, error } = await db.from("demo_payments").delete().eq("id", id.data).select("id").maybeSingle();
  if (error) return Response.json({ error: "Could not delete payment." }, { status: 503 });
  if (!data) return Response.json({ error: "Payment not found." }, { status: 404 });
  return Response.json({ data });
}
