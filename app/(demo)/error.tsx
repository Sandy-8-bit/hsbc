"use client";
export default function ErrorView({ reset }: { reset: () => void }) {
  return (
    <main className="admin">
      <h1>Scenario unavailable</h1>
      <button onClick={reset}>Retry</button>
    </main>
  );
}
