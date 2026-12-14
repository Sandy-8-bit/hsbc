"use client";

import { Info, Keyboard, X } from "lucide-react";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

const options = [
  {
    name: "Username",
    description: "Continue with a username and date of birth",
  },
  {
    name: "Customer number",
    description: "Enter your customer ID and date of birth",
  },
  {
    name: "PhoneBanking number",
    description: "Enter your PhoneBanking number and mobile number",
  },
  {
    name: "PAN number",
    description: "Continue with a PAN and email ID",
  },
];

export default function DemoEntry() {
  const [choice, choose] = useState<number | null>(null);
  const [enter, setEnter] = useState(false);
  const [notice, setNotice] = useState(true);
  const [value, setValue] = useState("");
  const [registered, showRegistration] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const router = useRouter();

  function changeScreen(next: boolean) {
    setValue("");
    showRegistration(false);
    setEnter(next);
    if (next) setNotice(true);
    requestAnimationFrame(() =>
      panel.current?.scrollIntoView({ block: next ? "start" : "nearest" }),
    );
  }

  const selected = choice ?? 0;
  const showBirthDate = selected < 2;
  const isPan = options[selected].name === "PAN number";
  return (
    <main ref={panel} className={enter ? "entryBox entryForm" : "entryBox"}>
      <h1>Log on to online banking</h1>
      {enter ? (
        <>
          {notice && (
            <div className="entryNotice">
              <Info aria-hidden="true" />
              <div>
                <strong>Important notice:</strong>
                <ul>
                  <li>
                    Beware of scams. Know your beneficiary before you make any
                    payment.
                  </li>
                  <li>
                    Never share confidential information such as online banking
                    credentials, one-time passcodes or security codes. Avoid
                    unexpected requests for this information and links in
                    suspicious messages.
                  </li>
                  <li>
                    {isPan
                      ? "Use an example PAN and email address to continue."
                      : "Enter your username to continue."}
                  </li>
                </ul>
              </div>
              <button
                aria-label="Dismiss notice"
                onClick={() => setNotice(false)}
              >
                <X />
              </button>
            </div>
          )}
          <form
            autoComplete="off"
            onSubmit={(e) => {
              e.preventDefault();
              if (!value.trim()) return;
              if (new FormData(e.currentTarget).has("remember-method")) {
                sessionStorage.setItem(
                  "aster-sign-in-method",
                  String(selected),
                );
              } else {
                sessionStorage.removeItem("aster-sign-in-method");
              }
              sessionStorage.setItem("aster-pending-persona", selected === 0 ? value.trim() : "Guest");
              e.currentTarget.reset();
              setValue("");
              router.push("/otp");
            }}
          >
            <div className="entryField">
              <label htmlFor="entry-alias">{isPan ? "PAN" : "Username"}</label>
              {selected !== 0 && !isPan && (
                <small>{options[selected].name} option</small>
              )}
              <div className="entryInput">
                <input
                  id="entry-alias"
                  autoFocus
                  required
                  maxLength={isPan ? 10 : undefined}
                  pattern={isPan ? "[A-Za-z0-9]{10}" : undefined}
                  title={isPan ? "Enter 10 letters or digits" : undefined}
                  placeholder={isPan ? "ABCDE1234F" : undefined}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                />
                <Keyboard aria-hidden="true" />
              </div>
            </div>
            {showBirthDate ? (
              <div className="entryField birthDate">
                <label htmlFor="entry-birth-date">Date of birth{selected === 0 ? "" : " (optional)"}</label>
                <div className="entryInput">
                  <input id="entry-birth-date" type="date" required={selected === 0} />
                </div>
              </div>
            ) : (
              <div className="entryField">
                <label htmlFor="entry-secondary">
                  {isPan ? "Email ID" : "Workspace label (optional)"}
                </label>
                <div className="entryInput">
                  {selected === 2 && <span className="entryRegion">India</span>}
                  <input
                    id="entry-secondary"
                    type={isPan ? "email" : "text"}
                    required={isPan}
                    placeholder={isPan ? "alex@example.com" : undefined}
                  />
                  <Keyboard aria-hidden="true" />
                </div>
              </div>
            )}
            <label className="rememberEntry">
              <input type="checkbox" name="remember-method" /> Remember the log
              on method
            </label>
            <div className="entryActions">
              <button className="red" disabled={!value}>
                Continue
              </button>
              <button type="button" onClick={() => changeScreen(false)}>
                Use another method
              </button>
            </div>
          </form>
          <button
            className="entryRegistration"
            onClick={() => showRegistration(!registered)}
            aria-expanded={registered}
          >
            Not registered for Online Banking? <span aria-hidden="true">›</span>
          </button>
          {registered && <p>Registration is currently unavailable.</p>}
        </>
      ) : (
        <>
          <p className="entryIntro">
            You now have multiple convenient ways to access your account. Choose
            an option from the list below to log on.
          </p>
          <fieldset
            className="entryOptions"
            onFocus={() => {
              if (choice !== null) return;
              const saved = sessionStorage.getItem("aster-sign-in-method");
              if (saved !== null && options[Number(saved)])
                choose(Number(saved));
            }}
          >
            <legend className="sr-only">Choose a sign-in option</legend>
            {options.map(({ name, description }, i) => (
              <label key={name}>
                <span>
                  {name}
                  <input
                    type="radio"
                    name="method"
                    checked={choice === i}
                    onChange={() => choose(i)}
                  />
                </span>
                {description}
              </label>
            ))}
            <button
              className="red"
              disabled={choice === null}
              onClick={() => changeScreen(true)}
            >
              Continue
            </button>
          </fieldset>
        </>
      )}
    </main>
  );
}
