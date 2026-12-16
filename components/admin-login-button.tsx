"use client";

import { useFormStatus } from "react-dom";

export default function AdminLoginButton() {
  const { pending } = useFormStatus();
  return <button className="primary" type="submit" disabled={pending}>{pending ? "Signing in..." : "Sign in"}</button>;
}
