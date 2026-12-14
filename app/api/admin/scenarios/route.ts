import { revalidatePath } from "next/cache";
import { editor } from "@/lib/server";
import { draft } from "@/lib/schema";
import { z } from "zod";
export async function POST(req: Request) {
  const db = await editor();
  if (!db)
    return Response.json({ error: "Editor access required" }, { status: 403 });
  const parsed = z
    .object({
      id: z.union([z.uuid(), z.literal("")]),
      revision: z.number().int().nonnegative(),
      action: z.enum(["create", "save", "reset", "publish"]),
      draft,
    })
    .safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return Response.json(
      { error: parsed.error.issues.map((i) => i.message).join("; ") },
      { status: 422 },
    );
  const p = parsed.data;
  const { data, error } = await db.rpc("edit_scenario", {
    target: p.id || null,
    expected: p.revision,
    operation: p.action,
    payload: p.draft,
  });
  if (!error && p.action === "publish") revalidatePath("/", "layout");
  return error
    ? Response.json(
        { error: error.message },
        { status: error.message.includes("access denied") ? 403 : 409 },
      )
    : Response.json({ id: data });
}
