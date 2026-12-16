import Link from "next/link";
import { database } from "@/lib/server";
import { redirect } from "next/navigation";
import AdminLoginButton from "@/components/admin-login-button";
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  async function login(form: FormData) {
    "use server";
    const db = await database();
    if (!db) redirect("/admin/login?error=setup");
    const { error } = await db.auth.signInWithPassword({
      email: String(form.get("email")),
      password: String(form.get("password")),
    });
    redirect(error ? "/admin/login?error=login" : "/admin");
  }
  const error = (await searchParams).error;
  return (
    <main className="admin">
      <small>ASTER · SCENARIO ADMINISTRATION</small>
      <h1>Editor sign in</h1>
      {error && (
        <p role="alert">
          {error === "setup"
            ? "Configure Supabase to enable editor access."
            : "Editor access denied."}
        </p>
      )}
      <form action={login}>
        <label>
          Editor email
          <input type="email" required name="email" />
        </label>
        <label>
          Editor password
          <input type="password" required name="password" />
        </label>
        <AdminLoginButton />
      </form>
      <Link href="/">Return to workspace</Link>
    </main>
  );
}
