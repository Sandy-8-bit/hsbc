export const disclosure = "DEMO — SIMULATED DATA — NOT A BANK ACCOUNT";
export const routes = [
  "Dashboard",
  "Transactions",
  "Accounts",
  "Merchant services",
  "Payments",
  "Settlements",
  "Refunds",
  "Disputes",
  "Cards",
  "Reports",
  "Account management",
  "Notifications",
  "Settings",
  "Support",
];
export const slug = (name: string) => name.toLowerCase().replaceAll(" ", "-");
export const money = (paise: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(
    paise / 100,
  );
export const ref = (kind: string, i: number) =>
  "DEMO-" + kind + "-" + String(i + 1).padStart(3, "0");
export const stores = [
  "Indigo Market · Central",
  "Indigo Market · Riverside",
  "Indigo Market · Arcade",
];
const amounts = [15750, 1250, 27500, 52000, 8900];
const times = [
  "2026-12-12T08:30Z",
  "2026-12-12T07:50Z",
  "2026-12-11T12:15Z",
  "2026-12-11T10:40Z",
  "2026-12-10T06:48Z",
];
export const transactions = Array.from({ length: 90 }, (_, i) => {
  const type =
    i === 1 || [16, 30, 45, 62, 80].includes(i)
      ? "Refund"
      : i === 3
        ? "Settlement"
        : "Payment";
  return {
    reference: ref("TXN", i),
    date: new Date(
      times[i] ??
        Date.UTC(2026, 11, 10 - Math.floor((i - 5) / 3.11), 5, i % 60),
    ).toISOString(),
    type,
    method: ["Net banking", "Card", "Net banking"][i % 3],
    store: stores[i % 3],
    amount: (amounts[i] ?? 720 + ((i * 991) % 22000)) * 100,
    status:
      type === "Refund"
        ? "Processed"
        : type === "Settlement"
          ? "Pending"
          : i % 17 === 7
            ? "Failed"
            : "Successful",
  };
}).sort((a, b) => b.date.localeCompare(a.date));
export const payments = transactions.filter((t) => t.status === "Successful");
export const makeSettlements = (payments: typeof transactions) =>
  Array.from({ length: 8 }, (_, i) => {
    const items = payments.slice(i * 5, i * 5 + 5),
      gross = items.reduce((s, t) => s + t.amount, 0),
      fees = Math.round(gross / 100),
      tax = Math.round(fees * 0.18);
    return {
      reference: ref("BAT", i),
      date: items[0]?.date ?? "2026-12-12T08:30:00.000Z",
      status: i < 2 ? "Pending" : i === 7 ? "Failed" : "Completed",
      gross,
      fees,
      tax,
      net: gross - fees - tax,
      items: items.map((t) => t.reference),
    };
  });
export const settlements = makeSettlements(payments);
export const day = (date: string) =>
  new Date(Date.parse(date) + 19800000).toISOString().slice(0, 10);
export function metrics(
  start: string,
  end: string,
  records = transactions,
  opening = 12500000,
  batchRecords = settlements,
) {
  const activity = records.filter(
      (t) => day(t.date) >= start && day(t.date) <= end,
    ),
    batches = batchRecords.filter((s) => day(s.date) <= end);
  const sum = (status: string) =>
    batches.filter((b) => b.status === status).reduce((s, b) => s + b.net, 0);
  return {
    activity,
    balance: opening + sum("Completed"),
    pending: sum("Pending"),
    pendingCount: batches.filter((b) => b.status === "Pending").length,
    successful: activity.filter(
      (t) => t.type === "Payment" && t.status === "Successful",
    ).length,
    refunds: activity.filter((t) => t.type === "Refund").length,
  };
}
