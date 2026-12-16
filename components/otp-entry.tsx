"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function OtpEntry() {
  const [code, setCode] = useState("");
  const [error, setError] = useState(false);
  const router = useRouter();

  return (
    <main className="entryBox entryForm">
      <h1>Enter your one-time passcode</h1>
      <p>Enter four-digit number sent to your registered phone number to continue.</p>
      <form onSubmit={(event) => {
        event.preventDefault();
        if (code !== "1357") {
          setError(true);
          return;
        }
        const name = sessionStorage.getItem("aster-pending-persona");
        if (!name) {
          router.replace("/log-on");
          return;
        }
        sessionStorage.setItem("aster-persona", name);
        sessionStorage.removeItem("aster-pending-persona");
        router.push("/dashboard");
      }}>
        <div className="entryField">
          <label htmlFor="otp-code">4-digit passcode</label>
          <div className="entryInput">
            <input id="otp-code" inputMode="numeric" autoComplete="one-time-code"
              pattern="[0-9]{4}" maxLength={4} required autoFocus value={code}
              onChange={(event) => { setCode(event.target.value.replace(/\D/g, "")); setError(false); }} />
          </div>
          {error && <p role="alert">Incorrect passcode. Please try again.</p>}
        </div>
        <div className="entryActions">
          <button className="red" disabled={code.length !== 4}>Continue</button>
        </div>
      </form>
    </main>
  );
}
