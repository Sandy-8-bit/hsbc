import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import { expect, test } from "vitest";

test("beneficiary migration seeds demo records and permits validated additions", async () => {
  const db = new PGlite();
  try {
    await db.exec("create role anon; create role authenticated; grant usage on schema public to anon, authenticated; create schema auth; create function auth.uid() returns uuid language sql as $$select nullif(current_setting('test.actor',true),'')::uuid$$; create table public.admin_profiles(user_id uuid primary key, active boolean not null); grant select on public.admin_profiles to authenticated;");
    await db.exec(await readFile("supabase/migrations/202612140001_demo_beneficiaries.sql", "utf8"));
    await db.exec(await readFile("supabase/migrations/202612140002_beneficiary_changes.sql", "utf8"));
    await db.exec(await readFile("supabase/migrations/202612140003_beneficiary_bank_types.sql", "utf8"));
    await db.exec(await readFile("supabase/migrations/202612140004_beneficiary_status.sql", "utf8"));
    await db.exec(await readFile("supabase/migrations/202612140005_demo_payments.sql", "utf8"));
    await db.exec(await readFile("supabase/migrations/202612140006_payment_admin.sql", "utf8"));
    await db.exec(await readFile("supabase/migrations/202612140007_payment_status.sql", "utf8"));
    await db.exec("set role anon");
    expect((await db.query("select id from public.demo_beneficiaries")).rows).toHaveLength(15);
    await db.query("insert into public.demo_beneficiaries(name,nickname,bank_name,account_number) values ($1,$2,$3,$4)", ["Demo User", "Demo", "SBI", "12345678"]);
    expect((await db.query("select status from public.demo_beneficiaries where name = $1", ["Demo User"])).rows).toEqual([{ status: "pending" }]);
    await db.query("insert into public.demo_payments(beneficiary_id,beneficiary_name,bank_name,account_last_four,amount_paise,method) select id,name,bank_name,'5678',10000,'IMPS' from public.demo_beneficiaries where name = 'Demo User'");
    expect((await db.query("select status, amount_paise from public.demo_payments")).rows).toEqual([{ status: "Pending", amount_paise: 10000 }]);
    await expect(db.exec("update public.demo_payments set amount_paise = 20000")).rejects.toThrow();
    await db.exec("reset role; insert into public.admin_profiles values ('00000000-0000-4000-8000-000000000001', true); set test.actor='00000000-0000-4000-8000-000000000001'; set role authenticated; update public.demo_payments set amount_paise = 20000, status = 'Successful', created_at = '2026-12-01T10:30:00Z';");
    expect((await db.query("select amount_paise from public.demo_payments")).rows).toEqual([{ amount_paise: 20000 }]);
    expect((await db.query("select status from public.demo_payments")).rows).toEqual([{ status: "Successful" }]);
    await db.exec("set role anon");
    await expect(db.query("insert into public.demo_payments(beneficiary_name,bank_name,account_last_four,amount_paise,method) values ('Demo','SBI','1234',50000001,'IMPS')")).rejects.toThrow();
    await db.query("update public.demo_beneficiaries set status = 'done' where name = $1", ["Demo User"]);
    expect((await db.query("select status from public.demo_beneficiaries where name = $1", ["Demo User"])).rows).toEqual([{ status: "done" }]);
    await db.query("update public.demo_beneficiaries set bank_name = 'HSBC' where name = 'Demo User'");
    expect((await db.query("select id from public.demo_beneficiaries")).rows).toHaveLength(16);
    await db.query("update public.demo_beneficiaries set nickname = $1 where name = $2", ["Updated", "Demo User"]);
    expect((await db.query("select nickname from public.demo_beneficiaries where name = $1", ["Demo User"])).rows).toEqual([{ nickname: "Updated" }]);
    await db.query("delete from public.demo_beneficiaries where name = $1", ["Demo User"]);
    expect((await db.query("select id from public.demo_beneficiaries")).rows).toHaveLength(15);
    await expect(db.query("insert into public.demo_beneficiaries(name,nickname,bank_name,account_number) values ($1,$2,$3,$4)", ["Demo User", "Demo", "Unknown", "12345678"])).rejects.toThrow();
  } finally { await db.close(); }
}, 30000);
