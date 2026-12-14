import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

const email = process.argv[2]?.trim();
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!email || !url || !key) {
  console.error("Provide an editor email, project URL and server-only Supabase secret key.");
  process.exit(1);
}
const password = readFileSync(0, "utf8").replace(/[\r\n]+$/, "");
if (!password) throw new Error("Supply the password on standard input.");
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const preflight = await db.from("admin_profiles").select("user_id").limit(0);
if (preflight.error) throw new Error("Install the editor schema and verify the server key before provisioning.");
const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
if (error) throw new Error("User creation failed: " + error.message);
const grant = await db.from("admin_profiles").insert({ user_id: data.user.id, active: true, role: "editor" }).select("active,role").single();
if (grant.error) throw new Error("Auth user created, but editor grant failed. Use the README provisioning SQL for user " + data.user.id);
console.log("Created an active scenario editor for " + email);
