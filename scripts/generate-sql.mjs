import fs from "node:fs";
import { buildSync } from "esbuild";
const load = async (file) =>
  import(
    "data:text/javascript;base64," +
      Buffer.from(
        buildSync({
          entryPoints: [file],
          bundle: true,
          format: "esm",
          write: false,
        }).outputFiles[0].text,
      ).toString("base64")
  );
const { content, batchPlan } = await load("lib/content.ts"),
  { transactions } = await load("lib/demo.ts");
const payload = JSON.stringify({
  name: "Indigo Market",
  opening: 12500000,
  transactions,
  batches: batchPlan,
  content,
}).replaceAll("'", "''");
fs.writeFileSync(
  "supabase/seed.sql",
  "with seeded as (insert into public.scenarios(name,draft) values ('Indigo Market','" +
    payload +
    "'::jsonb) returning id,draft) insert into public.scenario_versions(scenario_id,version_number,payload) select id,1,draft from seeded;\n",
);
const migrations = fs
  .readdirSync("supabase/migrations")
  .sort()
  .map((f) => "supabase/migrations/" + f);
fs.writeFileSync(
  "supabase/install.sql",
  "-- Run once in a fresh Supabase project SQL Editor.\nbegin;\n" +
    [...migrations, "supabase/seed.sql"]
      .map((p) => fs.readFileSync(p, "utf8"))
      .join("\n") +
    "\nnotify pgrst, 'reload schema';\ncommit;\n",
);
