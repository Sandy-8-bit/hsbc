import { database } from "@/lib/server";
import { z } from "zod";

const schema = z.object({
  beneficiary_id: z.uuid(), amount_paise: z.number().int().positive().max(100000000000),
  method: z.enum(["IMPS", "NEFT", "RTGS"]), remarks: z.string().trim().max(200),
}).refine((value) => value.method !== "IMPS" || value.amount_paise <= 50000000);

export async function GET() {
  const db = await database();
  if (!db) return Response.json({ error: "Supabase is not configured." }, { status: 503 });
  const { data, error } = await db.from("demo_payments").select("*").order("created_at", { ascending: false });
  if (error) return Response.json({ error: "Could not load payments." }, { status: 503 });
  return Response.json({ data });
}

export async function POST(request: Request) {
  const input = schema.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: "Check the amount and payment details. IMPS is limited to $500,000." }, { status: 400 });
  const db = await database();
  if (!db) return Response.json({ error: "Supabase is not configured." }, { status: 503 });
  const { data: beneficiary, error: lookupError } = await db.from("demo_beneficiaries").select("name,bank_name,account_number").eq("id", input.data.beneficiary_id).maybeSingle();
  if (lookupError) return Response.json({ error: "Could not load beneficiary." }, { status: 503 });
  if (!beneficiary) return Response.json({ error: "Beneficiary not found." }, { status: 404 });
  const { data, error } = await db.from("demo_payments").insert({ ...input.data, beneficiary_name: beneficiary.name, bank_name: beneficiary.bank_name, account_last_four: beneficiary.account_number.slice(-4) }).select().single();
  if (error) return Response.json({ error: "Could not save the payment." }, { status: 503 });
  return Response.json({ data }, { status: 201 });
}
