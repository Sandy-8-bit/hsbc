import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import { test, expect } from "vitest";
import { draft as draftSchema } from "../../lib/schema";
import { transactionDeletion } from "../../lib/transaction-delete";

test("the SQL migrations enforce version isolation, editor roles and revision checks", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      "create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key); create function auth.uid() returns uuid language sql as $$select nullif(current_setting('test.actor',true),'')::uuid$$;",
    );
    await db.exec(await readFile("supabase/install.sql", "utf8"));
    expect((await db.query("select id from transactions")).rows).toHaveLength(
      90,
    );
    expect(
      (await db.query("select id from settlement_items")).rows,
    ).toHaveLength(40);
    expect((await db.query("select id from refunds")).rows).toHaveLength(6);
    const {
      rows: [scenario],
    } = await db.query<{ id: string; draft: Record<string, unknown> }>(
      "select id,draft from scenarios",
    );
    const update = "select public.edit_scenario($1,$2,$3,$4)";
    await db.exec("set role anon");
    await expect(
      db.query(update, [scenario.id, 1, "save", scenario.draft]),
    ).rejects.toThrow();
    await db.exec(
      "reset role; insert into auth.users values('00000000-0000-4000-8000-000000000001');insert into admin_profiles(user_id,active) select id,true from auth.users;set test.actor='00000000-0000-4000-8000-000000000001';set role authenticated",
    );
    const changed = { ...scenario.draft, opening: 12345 };
    await expect(
      db.query(update, [
        scenario.id,
        1,
        "save",
        {
          ...changed,
          batches: [
            {
              reference: "DEMO-BAD",
              status: "Pending",
              date: "2026-12-12T08:00:00Z",
              items: ["DEMO-MISSING"],
            },
          ],
        },
      ]),
    ).rejects.toThrow(/settlement link/);
    await db.query(update, [scenario.id, 1, "save", changed]);
    await expect(
      db.query(update, [scenario.id, 1, "publish", changed]),
    ).rejects.toThrow(/Reload/);
    await db.query(update, [scenario.id, 2, "publish", changed]);
    await db.query(update, [scenario.id, 3, "reset", changed]);
    await db.exec("reset role");
    expect((await db.query<{opening:string}>("select draft->>'opening' as opening from scenarios")).rows[0].opening).toBe("12500000");
    await expect(db.exec("delete from audit_events")).rejects.toThrow(/immutable/);
    expect(
      (await db.query("select id from scenario_versions")).rows,
    ).toHaveLength(2);
    expect((await db.query("select id from audit_events")).rows).toHaveLength(
      3,
    );
  } finally {
    await db.close();
  }
}, 60000);

test("editors can publish transaction dates and mark submitted payments successful", async () => {
  const db = new PGlite();
  try {
    await db.exec("create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key); create function auth.uid() returns uuid language sql as $$select nullif(current_setting('test.actor',true),'')::uuid$$;");
    await db.exec(await readFile("supabase/install.sql", "utf8"));
    await db.exec(await readFile("supabase/migrations/202612150008_transaction_neft.sql", "utf8"));
    for (const migration of ["202612140001_demo_beneficiaries.sql", "202612140005_demo_payments.sql", "202612140006_payment_admin.sql", "202612140007_payment_status.sql"]) {
      await db.exec(await readFile(`supabase/migrations/${migration}`, "utf8"));
    }
    await db.exec(await readFile("supabase/migrations/202612150009_payment_statuses.sql", "utf8"));
    await db.exec(await readFile("supabase/migrations/202612150010_payment_activity_edit.sql", "utf8"));
    await db.exec("insert into auth.users values('00000000-0000-4000-8000-000000000001'); insert into admin_profiles(user_id,active) select id,true from auth.users; set test.actor='00000000-0000-4000-8000-000000000001'; set role authenticated");
    const { rows: [scenario] } = await db.query<{ id: string; draft: { transactions: { reference: string; date: string }[] } }>("select id,draft from scenarios");
    const updated = { ...scenario.draft, transactions: scenario.draft.transactions.map((row) => ["DEMO-TXN-009", "DEMO-TXN-010"].includes(row.reference) ? { ...row, method: "NEFT", date: "2026-11-30T10:00:00.000Z" } : row) };
    await db.query("select public.edit_scenario($1,$2,$3,$4)", [scenario.id, 1, "publish", updated]);
    const { rows: [publication] } = await db.query<{ payload: { transactions: { reference: string; date: string }[] } }>("select public.published_preview()->'draft' as payload");
    expect(publication.payload.transactions.filter((row) => ["DEMO-TXN-009", "DEMO-TXN-010"].includes(row.reference)).map((row) => row.date)).toEqual(["2026-11-30T10:00:00.000Z", "2026-11-30T10:00:00.000Z"]);
    const removal = transactionDeletion(draftSchema.parse(updated), "DEMO-TXN-003");
    expect(removal.refundTransactions).toBe(1);
    expect(removal.disputes).toBe(1);
    expect(draftSchema.safeParse(removal.updated).success).toBe(true);
    await db.query("select public.edit_scenario($1,$2,$3,$4)", [scenario.id, 2, "publish", removal.updated]);
    const { rows: [afterDelete] } = await db.query<{ payload: { transactions: { reference: string }[] } }>("select public.published_preview()->'draft' as payload");
    expect(afterDelete.payload.transactions.some((row) => ["DEMO-TXN-003", "DEMO-TXN-002"].includes(row.reference))).toBe(false);
    const statusChange = draftSchema.parse(updated);
    statusChange.transactions.find((row) => row.reference === "DEMO-TXN-003")!.status = "Pending";
    statusChange.transactions.find((row) => row.reference === "DEMO-TXN-003")!.name = "Custom transaction name";
    const unlinked = transactionDeletion(statusChange, "DEMO-TXN-003");
    const pending = { ...unlinked.updated, transactions: statusChange.transactions.filter((row) => row.reference === "DEMO-TXN-003" || unlinked.updated.transactions.some((remaining) => remaining.reference === row.reference)) };
    expect(draftSchema.safeParse(pending).success).toBe(true);
    await db.query("select public.edit_scenario($1,$2,$3,$4)", [scenario.id, 3, "publish", pending]);
    const { rows: [afterStatus] } = await db.query<{ payload: { transactions: { reference: string; status: string; name?: string }[] } }>("select public.published_preview()->'draft' as payload");
    expect(afterStatus.payload.transactions.find((row) => row.reference === "DEMO-TXN-003")?.status).toBe("Pending");
    expect(afterStatus.payload.transactions.find((row) => row.reference === "DEMO-TXN-003")?.name).toBe("Custom transaction name");
    await db.exec("reset role");
    const { rows: [neft] } = await db.query<{ method: string }>("select method from transactions where demo_reference = 'DEMO-TXN-009' order by occurred_at limit 1");
    expect(neft.method).toBe("NEFT");
    await db.exec("set role authenticated");
    await db.exec("insert into demo_payments(beneficiary_name,bank_name,account_last_four,amount_paise,method) values('Demo recipient','SBI','1234',10000,'NEFT')");
    const { rows } = await db.query<{ status: string }>("update demo_payments set status='Successful' returning status");
    expect(rows).toEqual([{ status: "Successful" }]);
    for (const status of ["Pending", "Processed", "Failed"]) {
      await db.query("update demo_payments set status='Successful'");
      const reverted = await db.query<{ status: string }>("update demo_payments set status=$1 returning status", [status]);
      expect(reverted.rows).toEqual([{ status }]);
    }
    await db.query("update demo_payments set name=$1, created_at=$2", ["Custom payment", "2026-12-05T10:30:00Z"]);
    expect((await db.query("select name from demo_payments")).rows).toEqual([{ name: "Custom payment" }]);
    await db.exec("delete from demo_payments");
    expect((await db.query("select id from demo_payments")).rows).toHaveLength(0);
  } finally { await db.close(); }
}, 60000);
