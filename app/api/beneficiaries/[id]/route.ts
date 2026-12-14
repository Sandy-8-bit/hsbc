import { database } from "@/lib/server";
import { beneficiarySchema } from "@/lib/beneficiary-schema";
import { z } from "zod";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  const id = z.uuid().safeParse((await params).id);
  const input = z.union([beneficiarySchema, z.object({ status: z.literal("done") }).strict()]).safeParse(await request.json().catch(() => null));
  if (!id.success || !input.success) return Response.json({ error: "Please check the beneficiary details." }, { status: 400 });
  const db = await database();
  if (!db) return Response.json({ error: "Supabase is not configured." }, { status: 503 });
  const { data, error } = await db.from("demo_beneficiaries").update(input.data).eq("id", id.data).select("id,name,nickname,bank_name,account_number,created_at,status").maybeSingle();
  if (error) return Response.json({ error: "Could not update the beneficiary in Supabase." }, { status: 503 });
  if (!data) return Response.json({ error: "Beneficiary not found." }, { status: 404 });
  return Response.json({ data });
}

export async function DELETE(_request: Request, { params }: Context) {
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) return Response.json({ error: "Invalid beneficiary." }, { status: 400 });
  const db = await database();
  if (!db) return Response.json({ error: "Supabase is not configured." }, { status: 503 });
  const { data, error } = await db.from("demo_beneficiaries").delete().eq("id", id.data).select("id").maybeSingle();
  if (error) return Response.json({ error: "Could not delete the beneficiary from Supabase." }, { status: 503 });
  if (!data) return Response.json({ error: "Beneficiary not found." }, { status: 404 });
  return Response.json({ data });
}
