import { expect, test } from "vitest";
import { draft as schema } from "../../lib/schema";
import { transactions } from "../../lib/demo";
import { transactionDeletion } from "../../lib/transaction-delete";

const fixture = () => schema.parse({ name: "Indigo Market", opening: 12500000, transactions });

test("deleting a linked payment removes dependent refunds and disputes, but keeps other batch items", () => {
  const original = fixture();
  const result = transactionDeletion(original, "DEMO-TXN-003");
  expect(result.refundTransactions).toBe(1);
  expect(result.refundRecords).toBe(1);
  expect(result.disputes).toBe(1);
  expect(result.updated.transactions.some((row) => ["DEMO-TXN-003", "DEMO-TXN-002"].includes(row.reference))).toBe(false);
  expect(result.updated.batches.find((batch) => batch.reference === "DEMO-BAT-001")?.items).toContain("DEMO-TXN-001");
  expect(schema.safeParse(result.updated).success).toBe(true);
  expect(original.transactions).toHaveLength(90);
});

test("deleting a refund keeps its payment and removes the refund record", () => {
  const result = transactionDeletion(fixture(), "DEMO-TXN-002");
  expect(result.updated.transactions.some((row) => row.reference === "DEMO-TXN-003")).toBe(true);
  expect(result.updated.content.refunds.some((row) => row.label === "DEMO-TXN-002")).toBe(false);
  expect(schema.safeParse(result.updated).success).toBe(true);
});

test("deleting the only payment in a batch removes the empty batch", () => {
  const original = fixture();
  original.batches = [{ ...original.batches[0], items: ["DEMO-TXN-001"] }];
  const result = transactionDeletion(original, "DEMO-TXN-001");
  expect(result.updated.batches).toHaveLength(0);
  expect(schema.safeParse(result.updated).success).toBe(true);
});
