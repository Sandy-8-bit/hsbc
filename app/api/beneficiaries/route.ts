import { database } from "@/lib/server";
import { beneficiarySchema } from "@/lib/beneficiary-schema";

export async function GET() {
  const db = await database();
  if (!db) return Response.json({ error: "Supabase is not configured." }, { status: 503 });
  const { data, error } = await db.from("demo_beneficiaries").select("id,name,nickname,bank_name,account_number,created_at,status").order("created_at", { ascending: false });
  if (error) return Response.json({ error: "Could not load beneficiaries from Supabase." }, { status: 503 });
  return Response.json({ data });
}

export async function POST(request: Request) {
  const input = beneficiarySchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: "Please check the beneficiary details." }, { status: 400 });
  const db = await database();
  if (!db) return Response.json({ error: "Supabase is not configured." }, { status: 503 });
  const { data, error } = await db.from("demo_beneficiaries").insert(input.data).select("id,name,nickname,bank_name,account_number,created_at,status").single();
  if (error) return Response.json({ error: "Could not save the beneficiary to Supabase." }, { status: 503 });
  return Response.json({ data }, { status: 201 });
}
