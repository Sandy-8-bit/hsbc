import type { z } from "zod";
import type { draft as schema } from "./schema";

type Draft = z.infer<typeof schema>;

export function transactionDeletion(draft: Draft, reference: string) {
  const refunds = draft.content.refunds.filter((refund) => refund.link === reference || refund.label === reference);
  const removedTransactions = new Set([reference, ...refunds.filter((refund) => refund.link === reference).map((refund) => refund.label)]);
  const disputes = draft.content.disputes.filter((dispute) => removedTransactions.has(dispute.link));
  const affectedBatches = draft.batches.filter((batch) => batch.items.some((item) => removedTransactions.has(item)));
  const updated: Draft = {
    ...draft,
    transactions: draft.transactions.filter((transaction) => !removedTransactions.has(transaction.reference)),
    batches: draft.batches.map((batch) => ({ ...batch, items: batch.items.filter((item) => !removedTransactions.has(item)) })).filter((batch) => batch.items.length > 0),
    content: {
      ...draft.content,
      refunds: draft.content.refunds.filter((refund) => !refunds.includes(refund)),
      disputes: draft.content.disputes.filter((dispute) => !disputes.includes(dispute)),
    },
  };
  return { updated, refundTransactions: removedTransactions.size - 1, refundRecords: refunds.length, disputes: disputes.length, batches: affectedBatches.length };
}
