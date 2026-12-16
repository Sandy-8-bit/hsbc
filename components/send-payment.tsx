"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Info, Landmark, ShieldCheck } from "lucide-react";

type Beneficiary = { id: string; name: string; nickname: string; bank_name: string; account_number: string };
const listPath = "/banking/transaction-and-manage/beneficiary-management";

export default function SendPayment({ beneficiaryId }: { beneficiaryId: string }) {
  const [person, setPerson] = useState<Beneficiary | null>(null);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("IMPS");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/beneficiaries", { signal: controller.signal }).then(async (response) => {
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      const found = result.data.find((item: Beneficiary) => item.id === beneficiaryId);
      if (!found) throw new Error("Beneficiary not found.");
      setPerson(found);
    }).catch((err) => { if (!controller.signal.aborted) setError(err.message || "Could not load beneficiary."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [beneficiaryId]);

  return <section className="add-beneficiary-page payment-page">
    <Link className="beneficiary-back payment-back" href={listPath}><ArrowLeft size={16} /> Back to beneficiaries</Link>
    {loading ? <p>Loading beneficiary…</p> : person && <>
      <div className="payment-intro"><span className="payment-eyebrow">TRANSFER DETAILS</span><h2>Make a payment</h2><p>Enter the amount and choose how you’d like to send it.</p></div>
      <div className="payment-recipient">
        <span className="payment-recipient-icon"><Landmark size={22} aria-hidden="true" /></span>
        <div className="payment-recipient-details"><h3>PAYING TO</h3><strong>{person.name}</strong><p>{person.nickname} · {person.bank_name}</p></div>
        <div className="payment-recipient-account"><span>ACCOUNT NUMBER</span><strong>•••• {person.account_number.slice(-4)}</strong></div>
      </div>
      <div className="beneficiary-info payment-info"><Info size={20} aria-hidden="true" /><p><strong>Need it there quickly?</strong> Instant IMPS transfers are available up to $500,000.</p></div>
      <form className="beneficiary-account-fields payment-form" onSubmit={async (event) => {
        event.preventDefault();
        const paise = Math.round(Number(amount) * 100);
        if (!Number.isSafeInteger(paise) || paise <= 0 || (method === "IMPS" && paise > 50000000)) {
          setError("Enter a valid amount. IMPS is limited to $500,000."); return;
        }
        const form = new FormData(event.currentTarget);
        setSaving(true); setError("");
        try {
          const response = await fetch("/api/payments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ beneficiary_id: beneficiaryId, amount_paise: paise, method, remarks: String(form.get("remarks") ?? "") }) });
          const result = await response.json();
          if (!response.ok) throw new Error(result.error);
          router.push("/transactions");
        } catch (err) { setError(err instanceof Error ? err.message : "Could not save payment."); setSaving(false); }
      }}>
        <label className="payment-field">Amount <span className="payment-amount-input"><span aria-hidden="true">$</span><input aria-label="Amount in dollars" type="number" min="0.01" step="0.01" placeholder="0.00" value={amount} onChange={(event) => setAmount(event.target.value)} required /></span></label>
        <fieldset className="payment-methods"><legend>Payment method</legend><div className="payment-method-grid">{[{ name: "IMPS", description: "Instant · up to $500,000" }, { name: "NEFT", description: "Electronic transfer" }, { name: "RTGS", description: "Real-time transfer" }].map((option) => <label className={method === option.name ? "payment-method selected" : "payment-method"} key={option.name}><input type="radio" name="method" value={option.name} checked={method === option.name} onChange={() => setMethod(option.name)} /><span><strong>{option.name}</strong><small>{option.description}</small></span></label>)}</div></fieldset>
        <label className="payment-field">Remarks <span className="payment-optional">Optional</span><input name="remarks" placeholder="Add a note for this payment" maxLength={200} /></label>
        <p className="payment-demo-note"><ShieldCheck size={17} aria-hidden="true" /> This creates a pending demo payment; no money is transferred.</p>
        {error && <p role="alert" className="beneficiary-error">{error}</p>}
        <button className="beneficiary-add beneficiary-proceed payment-submit" disabled={saving} type="submit">{saving ? "Saving…" : "Continue"}<ArrowRight size={18} aria-hidden="true" /></button>
      </form>
    </>}
    {!person && error && <p role="alert" className="beneficiary-error">{error}</p>}
  </section>;
}
