"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { transactions, metrics } from "@/lib/demo";
import { draft as schema } from "@/lib/schema";
import { calculateBatches } from "@/lib/content";
import AdminPayments from "./admin-payments";
import type { z } from "zod";

type Draft = z.infer<typeof schema>;
type Scenario = { id: string; name: string; revision: number; draft: unknown };
const original = { name: "Indigo Market", opening: 12500000, transactions };
const fields = [
  "reference",
  "date",
  "store",
  "type",
  "method",
  "amount",
  "status",
] as const;
const options = {
  type: ["Payment", "Refund", "Settlement"],
  method: ["Card", "Net banking"],
  status: ["Successful", "Processed", "Pending", "Failed"],
};

function rememberScenario(id: string) {
  document.cookie = "aster-scenario="+encodeURIComponent(id)+"; Path=/admin; SameSite=Lax";
}

export default function Editor({
  scenarios,
  section,
}: {
  scenarios: Scenario[];
  section: string;
}) {
  const router = useRouter();
  const [selected, select] = useState(scenarios[0]);
  const [draft, edit] = useState<Draft>(() =>
    schema.parse(selected?.draft ?? original),
  );
  const [index, pick] = useState(0);
  const [query, search] = useState("");
  const [message, notify] = useState("");
  const [busy, setBusy] = useState(false);
  const [bulkSelected, setBulkSelected] = useState<string[]>([]);
  const [bulkDate, setBulkDate] = useState("");
  const visibleTransactions = draft.transactions.filter((item) => Object.values(item).join(" ").toLowerCase().includes(query.toLowerCase()));
  const row = draft.transactions[index];
  const cardAmounts = draft.cardAmounts ?? {
    available: metrics("2026-11-13", "2026-12-12", draft.transactions, draft.opening, calculateBatches(draft.transactions, draft.batches)).balance,
    pending: 65000,
    scheduled: 385000,
  };
  function changeRow(field: (typeof fields)[number], value: string) {
    edit({
      ...draft,
      transactions: draft.transactions.map((item, i) =>
        i === index
          ? { ...item, [field]: field === "amount" ? Number(value) : value }
          : item,
      ),
    });
  }
  async function submit(action: string) {
    if (
      action === "reset" &&
      !confirm("Replace this draft with the original retail scenario?")
    )
      return;
    const result = schema.safeParse(action === "reset" ? original : draft);
    if (!result.success) {
      notify(
        result.error.issues
          .map((i) => i.path.join(".") + " " + i.message)
          .join("; "),
      );
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/admin/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          id: selected?.id ?? "",
          revision: selected?.revision ?? 0,
          draft: result.data,
        }),
      });
      const body = await response.json();
      if (!response.ok) throw Error(body.error);
      rememberScenario(body.id);
      select({
        id: body.id,
        name: result.data.name,
        draft: result.data,
        revision: action === "create" ? 1 : selected.revision + 1,
      });
      edit(result.data);
      notify("Changes published to the dashboard.");
      router.refresh();
    } catch (e) {
      notify(e instanceof Error ? e.message : "Request failed");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {scenarios.length > 1 && <label>
        Published dataset
        <select
          value={selected?.id ?? ""}
          onChange={(e) => {
            const item = scenarios.find((s) => s.id === e.target.value);
            if (item) {
              rememberScenario(item.id);
              select(item);
              edit(schema.parse(item.draft));
              pick(0);
              setBulkSelected([]);
            }
          }}
        >
          {scenarios.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} · revision {s.revision}
            </option>
          ))}
        </select>
      </label>}
      {section === "overview" && <section className="admin-editor-panel">
        <h2>Dashboard card amounts</h2>
        <p>Enter amounts in rupees. New pending payments are added to the pending payment amount.</p>
        <div className="admin-card-fields">
          {([ ["available", "Available balance"], ["pending", "Pending payment"], ["scheduled", "Scheduled payment"] ] as const).map(([key, label]) => <label key={key}>{label} (₹)
            <input type="number" min="0" step="0.01" value={cardAmounts[key] / 100} onChange={(event) => edit({ ...draft, cardAmounts: { ...cardAmounts, [key]: Math.round(Number(event.target.value) * 100) } })} />
          </label>)}
        </div>
      </section>}
      {section === "transactions" && (
        <>
          <h2>Transaction data</h2>
          <label>
            Filter records
            <input value={query} onChange={(e) => search(e.target.value)} />
          </label>
          <div className="admin-bulk">
            <h3>Change transaction dates in bulk</h3>
            <p>Select transactions, choose a date and time in UTC, then save and publish.</p>
            <button type="button" onClick={() => {
              const visible = visibleTransactions.map((item) => item.reference);
              const allSelected = visible.every((reference) => bulkSelected.includes(reference));
              setBulkSelected(allSelected ? bulkSelected.filter((reference) => !visible.includes(reference)) : Array.from(new Set([...bulkSelected, ...visible])));
            }}>Select or clear filtered transactions</button>
            <div className="admin-bulk-list">{visibleTransactions.map((item) => <label key={item.reference}><input type="checkbox" checked={bulkSelected.includes(item.reference)} onChange={(event) => setBulkSelected(event.target.checked ? [...bulkSelected, item.reference] : bulkSelected.filter((reference) => reference !== item.reference))} /><span>{item.reference.replace(/^DEMO-/, "")} · {item.type} · {item.status} · {item.date.slice(0, 16).replace("T", " ")} UTC</span></label>)}</div>
            <div className="admin-bulk-actions"><label>New date and time (UTC)<input type="datetime-local" value={bulkDate} onChange={(event) => setBulkDate(event.target.value)} /></label><button type="button" disabled={!bulkSelected.length || !bulkDate} onClick={() => {
              const date = new Date(`${bulkDate}Z`);
              if (Number.isNaN(date.getTime())) { notify("Enter a valid date and time."); return; }
              edit({ ...draft, transactions: draft.transactions.map((item) => bulkSelected.includes(item.reference) ? { ...item, date: date.toISOString() } : item) });
              notify(`${bulkSelected.length} transaction dates updated. Select Save and publish to apply.`);
              setBulkSelected([]);
            }}>Update {bulkSelected.length} selected</button></div>
          </div>
          <select
            aria-label="Choose transaction"
            value={index}
            onChange={(e) => pick(Number(e.target.value))}
          >
            {draft.transactions.map(
              (item, i) =>
                Object.values(item)
                  .join(" ")
                  .toLowerCase()
                  .includes(query.toLowerCase()) && (
                  <option key={i} value={i}>
                    {item.reference} · {item.status}
                  </option>
                ),
            )}
          </select>
          {row && (
            <div className="filters">
              {fields.map((f) => (
                <label key={f}>
                  {f === "amount"
                    ? "Amount (₹)"
                    : f === "date"
                      ? "Timestamp (UTC ISO)"
                      : f}
                  {f in options ? (
                    <select
                      value={row[f]}
                      onChange={(e) => changeRow(f, e.target.value)}
                    >
                      {options[f as keyof typeof options].map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      value={f === "amount" ? row.amount / 100 : row[f]}
                      type={f === "amount" ? "number" : "text"}
                      min={f === "amount" ? "0.01" : undefined}
                      step={f === "amount" ? "0.01" : undefined}
                      onChange={(e) => changeRow(f, f === "amount" ? String(Math.round(Number(e.target.value) * 100)) : e.target.value)}
                    />
                  )}
                </label>
              ))}
            </div>
          )}
          <div className="filters">
            <button
              onClick={() => {
                pick(draft.transactions.length);
                edit({
                  ...draft,
                  transactions: [
                    ...draft.transactions,
                    {
                      ...schema.parse(original).transactions[0],
                      reference:
                        "DEMO-TXN-" +
                        crypto.randomUUID().slice(0, 8).toUpperCase(),
                    },
                  ],
                });
                search("");
              }}
            >
              Add transaction
            </button>
            <button
              disabled={!row}
              onClick={() => {
                if (confirm("Delete this draft transaction?")) {
                  edit({
                    ...draft,
                    transactions: draft.transactions.filter(
                      (_, i) => i !== index,
                    ),
                  });
                  pick(0);
                }
              }}
            >
              Delete transaction
            </button>
          </div>
        </>
      )}
      <div className="filters">
        <button className="primary" disabled={busy || !selected} onClick={() => submit("publish")}>{busy ? "Saving…" : "Save and publish"}</button>
      </div>
      <p role="status">{message}</p>
      {section === "transactions" && <AdminPayments />}
    </>
  );
}
