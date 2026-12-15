export function transactionName(transaction: { reference: string; type: string; method: string; store: string; name?: string }) {
  if (transaction.name) return transaction.name;
  if (transaction.reference.startsWith("PAY-")) return `Payment to ${transaction.store}`;
  if (transaction.type === "Settlement") return "Merchant settlement";
  if (transaction.type === "Refund") return `${transaction.method} purchase refund`;
  return `${transaction.method} purchase`;
}

export function displayTransactionReference(reference: string) {
  if (reference.startsWith("DEMO-PAY-")) return reference.slice(5);
  if (!reference.startsWith("DEMO-TXN-")) return reference.replace(/^DEMO-/, "");
  const hex = [0, 1, 2, 3].map((seed) => {
    let hash = (0x811c9dc5 ^ seed) >>> 0;
    for (const character of reference) hash = Math.imul(hash ^ character.charCodeAt(0), 0x01000193) >>> 0;
    return hash.toString(16).padStart(8, "0");
  }).join("");
  return `PAY-${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
