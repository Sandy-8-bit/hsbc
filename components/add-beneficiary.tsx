"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Info } from "lucide-react";

const listPath = "/banking/transaction-and-manage/beneficiary-management";

export default function AddBeneficiary() {
  const router = useRouter();
  const [bank, setBank] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  return <section className="add-beneficiary-page">
    <Link className="beneficiary-back" href={listPath}>← Back to beneficiaries</Link>
    <form onSubmit={async (event) => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      if (data.get("account") !== data.get("confirmAccount")) {
        setError("The account numbers do not match.");
        return;
      }
      setSaving(true);
      setError("");
      try {
        const response = await fetch("/api/beneficiaries", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, nickname: data.get("nickname"), bank_name: bank, account_number: data.get("account") }),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error);
        router.push(listPath);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not add beneficiary.");
        setSaving(false);
      }
    }}>
      <fieldset className="beneficiary-bank-choice"><legend>Select Bank</legend>
        <label><input type="radio" name="bank" value="HSBC" required checked={bank === "HSBC"} onChange={(event) => setBank(event.target.value)} /> HSBC Bank</label>
        <label><input type="radio" name="bank" value="Other Bank" checked={bank === "Other Bank"} onChange={(event) => setBank(event.target.value)} /> Other Bank</label>
      </fieldset>
      {bank && <div className="beneficiary-account-fields">
        <label>Enter Account Number<input name="account" inputMode="numeric" pattern="[0-9]{4,18}" title="Enter 4 to 18 digits" required /></label>
        <label>Re-enter Account Number<input name="confirmAccount" inputMode="numeric" pattern="[0-9]{4,18}" title="Enter 4 to 18 digits" required /></label>
        <label>Name <span className="beneficiary-character-count">{name.length} / 80 characters</span><input name="name" maxLength={80} value={name} onChange={(event) => setName(event.target.value)} required /></label>
        <label>Nick Name<input name="nickname" maxLength={50} required /></label>
        <div className="beneficiary-info"><Info size={20} aria-hidden="true" /><p>Money will be credited based solely on the payee account number and the payee name will not be used.</p></div>
        {error && <p className="beneficiary-error" role="alert">{error}</p>}
        <button className="beneficiary-add beneficiary-proceed" disabled={saving} type="submit">{saving ? "SAVING…" : "PROCEED"}</button>
      </div>}
    </form>
  </section>;
}
