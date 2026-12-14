"use client";

import { useEffect, useState } from "react";
import { MoreVertical, Plus, Search, Users, X } from "lucide-react";
import Link from "next/link";

type Beneficiary = { id: string; name: string; nickname: string; bank_name: string; account_number: string; created_at: string; status: "pending" | "done" };

export default function Beneficiaries() {
  const [people, setPeople] = useState<Beneficiary[]>([]);
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Beneficiary | null>(null);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [tab, setTab] = useState<"recent" | "all">("all");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/beneficiaries", { signal: controller.signal }).then(async (response) => {
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setPeople(result.data);
    }).catch((err) => { if (!controller.signal.aborted) setError(err.message || "Could not load beneficiaries."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);
  const matches = (tab === "recent" ? people.slice(0, 5) : people).filter((person) =>
    `${person.name} ${person.nickname} ${person.bank_name} ${person.account_number}`.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <section className="beneficiaries">
      <div className="beneficiaries-intro">
        <div><h2>Your beneficiaries</h2><p>View and manage the people you pay.</p></div>
        <Link className="beneficiary-add" href="/banking/transaction-and-manage/beneficiary-management/add"><Plus size={18} /> Add new beneficiary</Link>
      </div>
      <label className="beneficiary-search"><Search size={19} aria-hidden="true" /><span className="sr-only">Search beneficiaries</span><input type="search" placeholder="Search by name or bank" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
      {adding && <form key={editing?.id ?? "new"} className="beneficiary-form" onSubmit={async (event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const name = String(data.get("name")).trim();
        const nickname = String(data.get("nickname")).trim();
        setSaving(true);
        setError("");
        try {
          const response = await fetch(editing ? `/api/beneficiaries/${editing.id}` : "/api/beneficiaries", { method: editing ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, nickname, bank_name: data.get("bank"), account_number: data.get("account") }) });
          const result = await response.json();
          if (!response.ok) throw new Error(result.error);
          setPeople((current) => editing ? current.map((person) => person.id === editing.id ? result.data : person) : [result.data, ...current]);
          setQuery("");
          setAdding(false);
        } catch (err) { setError(err instanceof Error ? err.message : "Could not save beneficiary."); }
        finally { setSaving(false); }
      }}>
        <div className="beneficiary-form-title"><h3>{editing ? "Edit beneficiary" : "Add a beneficiary"}</h3><button type="button" aria-label="Close form" onClick={() => setAdding(false)}><X size={18} /></button></div>
        <label>Name<input name="name" defaultValue={editing?.name} maxLength={80} required /></label>
        <label>Nickname<input name="nickname" defaultValue={editing?.nickname} maxLength={50} required /></label>
        <label>Bank name<select name="bank" defaultValue={editing?.bank_name ?? "SBI"} required><option value="SBI">SBI</option><option value="ICICI">ICICI</option><option value="HDFC">HDFC</option><option value="Axis">Axis</option><option value="HSBC">HSBC</option><option value="Other Bank">Other Bank</option></select></label>
        <label>Account number<input name="account" defaultValue={editing?.account_number} inputMode="numeric" pattern="[0-9]{4,18}" title="Enter 4 to 18 digits" required /></label>
        <button className="beneficiary-add" type="submit" disabled={saving}>{saving ? "Saving…" : editing ? "Save changes" : "Add beneficiary"}</button>
      </form>}
      <div className="beneficiary-tabs" role="group" aria-label="Beneficiary list"><button type="button" aria-pressed={tab === "all"} onClick={() => setTab("all")}>All beneficiaries</button><button type="button" aria-pressed={tab === "recent"} onClick={() => setTab("recent")}>Recent</button></div>
      {error && <p role="alert" className="beneficiary-error">{error}</p>}
      <div className="beneficiary-list-heading"><h3>Beneficiaries</h3><span>{matches.length} {matches.length === 1 ? "person" : "people"}</span></div>
      {loading ? <p>Loading beneficiaries…</p> : (!error || people.length > 0) && (matches.length ? <ul className="beneficiary-list">{matches.map((person) => <li key={person.id}>
        <span className="beneficiary-avatar" aria-hidden="true">{person.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</span>
        <div><Link className="beneficiary-name-link" href={`/banking/transaction-and-manage/beneficiary-management/pay/${person.id}`}><strong>{person.name}</strong></Link><span>{person.nickname} · {person.bank_name}</span></div><span className="beneficiary-account">XXXX {person.account_number.slice(-4)}</span>
        {person.status === "pending" && <button className="beneficiary-pending" type="button" disabled={updatingStatus === person.id} title="Mark as done" aria-label={`Mark ${person.name} as done`} onClick={async () => {
          setUpdatingStatus(person.id);
          setError("");
          try {
            const response = await fetch(`/api/beneficiaries/${person.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: "done" }) });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error);
            setPeople((current) => current.map((item) => item.id === person.id ? result.data : item));
          } catch (err) { setError(err instanceof Error ? err.message : "Could not update status."); }
          finally { setUpdatingStatus(null); }
        }}>Pending</button>}
        <div className="beneficiary-menu">
          <button type="button" className="beneficiary-menu-toggle" aria-label={`Options for ${person.name}`} aria-expanded={openMenu === person.id} onClick={() => setOpenMenu(openMenu === person.id ? null : person.id)}><MoreVertical size={20} /></button>
          {openMenu === person.id && <div className="beneficiary-menu-options">
            <button type="button" onClick={() => { setEditing(person); setAdding(true); setOpenMenu(null); }}>Edit</button>
            <button type="button" onClick={async () => {
              setOpenMenu(null);
              if (!window.confirm(`Delete ${person.name} from the shared demo beneficiary list?`)) return;
              setError("");
              try {
                const response = await fetch(`/api/beneficiaries/${person.id}`, { method: "DELETE" });
                const result = await response.json();
                if (!response.ok) throw new Error(result.error);
                setPeople((current) => current.filter((item) => item.id !== person.id));
                if (editing?.id === person.id) { setAdding(false); setEditing(null); }
              } catch (err) { setError(err instanceof Error ? err.message : "Could not delete beneficiary."); }
            }}>Delete</button>
          </div>}
        </div>
      </li>)}</ul> : <div className="beneficiary-empty"><Users size={24} /><p>No beneficiaries found.</p></div>)}
      <p className="beneficiary-demo-note">Recent shows the latest additions.</p>
    </section>
  );
}
