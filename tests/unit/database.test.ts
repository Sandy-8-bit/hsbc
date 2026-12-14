import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import { test, expect } from "vitest";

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
