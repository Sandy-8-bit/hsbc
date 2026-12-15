import { content, groups, batchPlan } from "./content";
import { z } from "zod";
export const transaction = z.object({
  reference: z.string().regex(/^DEMO-[A-Z0-9-]+$/),
  name: z.string().trim().max(120).optional(),
  date: z.iso.datetime(),
  store: z.string().trim().min(1).max(80),
  type: z.enum(["Payment", "Refund", "Settlement"]),
  method: z.preprocess((value) => value === "UPI" ? "Net banking" : value, z.enum(["Card", "Net banking", "NEFT", "RTGS"])),
  amount: z.number().int().positive().max(10000000000),
  status: z.enum(["Successful", "Processed", "Pending", "Failed"]),
});
const reference = z.string().regex(/^DEMO-[A-Z0-9-]+$/);
const text = z.string().trim().min(1).max(160);
const entry = z.object({
  reference,
  label: text,
  detail: text,
  status: text,
  amount: z.number().int().nonnegative().max(10000000000),
  link: z.string().max(120),
  date: z.iso.datetime(),
});
const catalog = z.object(
  Object.fromEntries(
    groups.map((k) => [k, z.array(entry).max(1000)]),
  ) as Record<(typeof groups)[number], z.ZodArray<typeof entry>>,
);
const batch = z.object({
  reference,
  date: z.iso.datetime(),
  status: z.enum(["Completed", "Failed", "Pending"]),
  items: z.array(reference).min(1),
});
export const draft = z
  .object({
    name: z.string().trim().min(1).max(80),
    content: catalog.default(content),
    batches: z
      .array(batch)
      .max(1000)
      .default(() =>
        batchPlan.map((b) => ({
          ...b,
          status: b.status as "Completed" | "Pending" | "Failed",
        })),
      ),
    opening: z.number().int().nonnegative().max(10000000000),
    cardAmounts: z.object({
      available: z.number().int().nonnegative().max(10000000000),
      pending: z.number().int().nonnegative().max(10000000000),
      scheduled: z.number().int().nonnegative().max(10000000000),
    }).optional(),
    transactions: z
      .array(transaction)
      .max(5000)
      .refine(
        (rows) => new Set(rows.map((t) => t.reference)).size === rows.length,
        "Duplicate references",
      ),
  })
  .superRefine((d, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: "custom", message });
    const records = new Map(d.transactions.map((t) => [t.reference, t]));
    const payments = new Set(
      d.transactions
        .filter((t) => t.type === "Payment" && t.status === "Successful")
        .map((t) => t.reference),
    );
    const allocated = new Set<string>();
    for (const b of d.batches)
      for (const id of b.items) {
        if (!payments.has(id) || allocated.has(id))
          fail("Each batch item must be a distinct successful payment: " + id);
        allocated.add(id);
      }
    for (const group of [...groups.map((k) => d.content[k]), d.batches])
      if (new Set(group.map((r) => r.reference)).size !== group.length)
        fail("Duplicate record reference");
    const storeNames = new Set(d.content.stores.map((s) => s.label));
    for (const t of d.transactions)
      if (!storeNames.has(t.store)) fail("Unknown store for " + t.reference);
    for (const t of d.content.terminals)
      if (!d.content.stores.some((s) => s.reference === t.link))
        fail("Unknown terminal store");
    if (/\bHSBC\b/i.test(d.name)) fail("Use a fictional merchant name");
    const linkedRefunds = new Set(d.content.refunds.map(r => r.label));
    if (linkedRefunds.size !== d.content.refunds.length || d.transactions.some(t => t.type === "Refund" && !linkedRefunds.has(t.reference))) fail("Link each refund transaction exactly once");
    const refunded = new Map<string, number>();
    for (const r of d.content.refunds) {
      const t = records.get(r.label),
        p = records.get(r.link);
      if (
        !t ||
        t.type !== "Refund" ||
        !p ||
        !payments.has(r.link) ||
        p.date > t.date
      ) {
        fail("Invalid refund link: " + r.reference);
        continue;
      }
      const total = (refunded.get(r.link) ?? 0) + t.amount;
      refunded.set(r.link, total);
      if (total > p.amount) fail("Refund exceeds payment: " + r.reference);
    }
    for (const dcase of d.content.disputes)
      if (!payments.has(dcase.link)) fail("Invalid dispute payment");
  });
