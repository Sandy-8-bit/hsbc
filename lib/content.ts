import { ref, stores, transactions, settlements } from "./demo";
export const groups = [
  "terminals",
  "notifications",
  "support_cases",
  "demo_team",
  "demo_cards",
  "demo_accounts",
  "disputes",
  "refunds",
  "stores",
] as const;
export type Group = (typeof groups)[number];
export type Entry = {
  reference: string;
  label: string;
  detail: string;
  status: string;
  amount: number;
  link: string;
  date: string;
};
const entry = (
  kind: string,
  i: number,
  label: string,
  detail: string,
  status: string,
  amount = 0,
  link = "",
  date = "2026-12-12T08:30:00.000Z",
): Entry => ({
  reference: ref(kind, i),
  label,
  detail,
  status,
  amount,
  link,
  date,
});
const payments = transactions.filter((t) => t.status === "Successful");
const used = new Set<string>();
export const content: Record<Group, Entry[]> = {
  stores: stores.map((s, i) =>
    entry("STORE", i, s, s.split(" · ")[1], "Active"),
  ),
  terminals: Array.from({ length: 5 }, (_, i) =>
    entry(
      "POS",
      i,
      "Counter " + (i + 1),
      "Store terminal",
      "Active",
      0,
      ref("STORE", i % 3),
    ),
  ),
  notifications: settlements.map((b, i) =>
    entry(
      "ALERT",
      i,
      "Settlement update",
      b.reference + " · " + b.status,
      "Information",
    ),
  ),
  support_cases: [
    "Settlement timing",
    "Receipt query",
    "Terminal setup",
    "Report access",
  ].map((s, i) =>
    entry("HELP", i, s, "Sample service desk case", i % 2 ? "Closed" : "Open"),
  ),
  demo_team: ["Mira", "Rowan"].map((s, i) =>
    entry("TEAM", i, s, i ? "Checker" : "Maker", "Active"),
  ),
  demo_cards: [
    entry("CARD", 0, "Store purchases", "Retail purchasing", "Active", 5000000),
  ],
  demo_accounts: [
    entry("ACC", 0, "Merchant operating", "Operating balance", "Active"),
  ],
  disputes: ["Duplicate charge", "Item returned", "Delivery query"].map(
    (s, i) =>
      entry(
        "CASE",
        i,
        s,
        "Opened · Under review",
        "Under review",
        0,
        payments[i].reference,
      ),
  ),
  refunds: transactions
    .filter((t) => t.type === "Refund")
    .map((t, i) => {
      const payment = payments.find(
        (p) =>
          !used.has(p.reference) && p.date < t.date && p.amount >= t.amount,
      );
      if (!payment) throw Error("Invalid seed refund");
      used.add(payment.reference);
      return entry(
        "REF",
        i,
        t.reference,
        "Payment refund",
        t.status,
        t.amount,
        payment.reference,
        t.date,
      );
    }),
};
export const batchPlan = settlements.map(
  ({ reference, date, status, items }) => ({ reference, date, status, items }),
);
export type BatchPlan = typeof batchPlan;
export function calculateBatches(
  records: typeof transactions,
  plan: BatchPlan,
) {
  const amounts = new Map(records.map((t) => [t.reference, t.amount]));
  return plan.map((batch) => {
    const gross = batch.items.reduce(
        (sum, id) => sum + (amounts.get(id) ?? 0),
        0,
      ),
      fees = Math.round(gross / 100),
      tax = Math.round(fees * 0.18);
    return { ...batch, gross, fees, tax, net: gross - fees - tax };
  });
}
