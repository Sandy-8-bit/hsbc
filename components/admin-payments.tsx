"use client";
import { useEffect, useState } from "react";

type Payment = { id: string; beneficiary_name: string; amount_paise: number; method: string; remarks: string; status: string; created_at: string };

export default function AdminPayments() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [selected, setSelected] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [checked, setChecked] = useState<string[]>([]);
  const [bulkDate, setBulkDate] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/payments", { signal: controller.signal }).then(async (response) => {
      if (!response.ok) throw new Error("Could not load submitted payments.");
      const result = await response.json();
      setPayments(result.data);
      setSelected(result.data[0]?.id ?? "");
    }).catch((error) => { if (!controller.signal.aborted) setMessage(error.message); });
    return () => controller.abort();
  }, []);
  const payment = payments.find((p) => p.id === selected);
  return <section className="admin-editor-panel">
    <h2>Submitted payments</h2><p>Edit payment details or mark a pending payment as successful. Changes appear immediately.</p>
    {payment ? <>
      <label>Choose payment<select value={selected} onChange={(event) => setSelected(event.target.value)}>{payments.map((p) => <option value={p.id} key={p.id}>{p.beneficiary_name} · ₹{(p.amount_paise / 100).toFixed(2)} · {p.status}</option>)}</select></label>
      <form key={payment.id} className="admin-payment-form" onSubmit={async (event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        setBusy(true); setMessage("");
        try {
          const response = await fetch(`/api/admin/payments/${payment.id}`, { method:"PATCH", headers:{"Content-Type":"application/json"}, body:JSON.stringify({ amount_paise:Math.round(Number(form.get("amount")) * 100), method:form.get("method"), remarks:form.get("remarks"), status:form.get("status") }) });
          const result = await response.json();
          if (!response.ok) throw new Error(result.error);
          setPayments((current) => current.map((p) => p.id === payment.id ? result.data : p));
          setMessage("Payment updated.");
        } catch (error) { setMessage(error instanceof Error ? error.message : "Could not update payment."); }
        finally { setBusy(false); }
      }}>
        <label>Amount (₹)<input name="amount" type="number" min="0.01" step="0.01" defaultValue={payment.amount_paise / 100} required /></label>
        <label>Method<select name="method" defaultValue={payment.method}><option>IMPS</option><option>NEFT</option><option>RTGS</option></select></label>
        <label>Status<select name="status" defaultValue={payment.status}><option>Pending</option><option>Successful</option></select></label>
        <label>Remarks<input name="remarks" maxLength={200} defaultValue={payment.remarks} /></label>
        <button className="primary" type="submit" disabled={busy}>{busy ? "Saving…" : "Save payment"}</button>
      </form>
      <div className="admin-bulk">
        <h3>Change payment dates in bulk</h3><p>Select payments and enter a date and time in UTC.</p>
        <button type="button" onClick={() => setChecked(checked.length === payments.length ? [] : payments.map((p) => p.id))}>{checked.length === payments.length ? "Clear selection" : "Select all"}</button>
        <div className="admin-bulk-list">{payments.map((p) => <label key={p.id}><input type="checkbox" checked={checked.includes(p.id)} onChange={(event) => setChecked(event.target.checked ? [...checked, p.id] : checked.filter((id) => id !== p.id))} /><span>{p.beneficiary_name} · ₹{(p.amount_paise / 100).toFixed(2)} · {p.status} · {new Date(p.created_at).toISOString().slice(0, 16).replace("T", " ")} UTC</span></label>)}</div>
        <div className="admin-bulk-actions"><label>New date and time (UTC)<input type="datetime-local" value={bulkDate} onChange={(event) => setBulkDate(event.target.value)} /></label>
          <button type="button" disabled={!checked.length || !bulkDate || busy} onClick={async () => {
            setBusy(true); setMessage("");
            try {
              const date = new Date(`${bulkDate}Z`).toISOString();
              const response = await fetch("/api/admin/payments/bulk", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids: checked, date }) });
              const result = await response.json();
              if (!response.ok) throw new Error(result.error);
              setPayments((current) => current.map((p) => result.data.find((updated: Payment) => updated.id === p.id) ?? p));
              setChecked([]); setMessage(`${result.data.length} payment dates updated.`);
            } catch (error) { setMessage(error instanceof Error ? error.message : "Could not update dates."); }
            finally { setBusy(false); }
          }}>Update {checked.length} selected</button></div>
      </div>
    </> : !message && <p>No submitted payments yet.</p>}
    <p role="status">{message}</p>
  </section>;
}
