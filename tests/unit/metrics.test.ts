import { describe, it, expect } from "vitest";
import { metrics, transactions, settlements } from "../../lib/demo";
import { transaction } from "../../lib/schema";
describe("retail fixture", () => {
  it("shows historical payment methods as net banking", () => {
    expect(transaction.parse({ ...transactions[0], method: "UPI" }).method).toBe("Net banking");
    expect(transactions.every((row) => row.method !== "UPI")).toBe(true);
  });
  it("preserves the five example amounts in order", () =>
    expect(transactions.slice(0, 5).map((t) => t.amount)).toEqual([
      1575000, 125000, 2750000, 5200000, 890000,
    ]));
  it("includes completed net batches exactly once", () => {
    const d = metrics("2026-12-12", "2026-12-12");
    expect(d.activity.length).toBe(2);
    expect(d.balance).toBe(
      12500000 +
        settlements
          .filter((s) => s.status === "Completed")
          .reduce((n, s) => n + s.gross - s.fees - s.tax, 0),
    );
  });
  it("starts at the opening balance before any batches", () =>
    expect(metrics("2026-01-01", "2026-01-01").balance).toBe(12500000));
});
