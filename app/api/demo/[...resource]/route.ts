import { publishedPreview } from "@/lib/published";
import { metrics, transactions, disclosure } from "@/lib/demo";
import { content, batchPlan, calculateBatches } from "@/lib/content";
import { z } from "zod";
export async function GET(
  req: Request,
  { params }: { params: Promise<{ resource: string[] }> },
) {
  const [name, id] = (await params).resource;
  const q = z
    .object({
      start: z.iso.date().default("2026-11-13"),
      end: z.iso.date().default("2026-12-12"),
      page: z.coerce.number().int().min(1).default(1),
    })
    .safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (
    !q.success ||
    q.data.start > q.data.end ||
    Date.parse(q.data.end) - Date.parse(q.data.start) > 366 * 86400000
  )
    return Response.json({ error: "Invalid range or page" }, { status: 400 });
  try {
    const published = await publishedPreview(),
      records = published?.draft.transactions ?? transactions,
      catalog = published?.draft.content ?? content,
      batches = calculateBatches(
        records,
        published?.draft.batches ?? batchPlan,
      );
    const totals = metrics(
      q.data.start,
      q.data.end,
      records,
      published?.draft.opening,
      batches,
    );
    const resources: Record<string, unknown> = {
      dashboard: totals,
      reports: totals,
      transactions: id
        ? records.find((t) => t.reference === id)
        : totals.activity.slice((q.data.page - 1) * 25, q.data.page * 25),
      accounts: catalog.demo_accounts.map((a) => ({
        ...a,
        balance: totals.balance,
      })),
      settlements: batches,
      refunds: totals.activity.filter((t) => t.type === "Refund"),
      notifications: catalog.notifications,
    };
    return resources[name]
      ? Response.json({
          disclosure,
          version: published?.version ?? 1,
          data: resources[name],
        })
      : Response.json({ error: "Record not found" }, { status: 404 });
  } catch {
    return Response.json(
      { error: "Published scenario unavailable" },
      { status: 503 },
    );
  }
}
