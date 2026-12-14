"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  ChevronRight,
  CircleHelp,
  Copy,
  Download,
  Globe,
  Info,
  MapPin,
  Menu,
  MessageSquare,
  Phone,
  Search,
  X,
} from "lucide-react";
import DemoEntry from "./demo-entry";
import OtpEntry from "./otp-entry";
import { categories, menus, cards, help, documents } from "./landing-data";
import "./landing.css";

export default function Landing({ login = false, otp = false }: { login?: boolean; otp?: boolean }) {
  const [open, setOpen] = useState("");
  const [mobile, setMobile] = useState(false);
  const [alert, setAlert] = useState(true);
  const [topic, setTopic] = useState("");
  const nav = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  function close() {
    setOpen("");
    setMobile(false);
  }
  useEffect(() => {
    function outside(e: Event) {
      if (!nav.current?.contains(e.target as Node)) close();
    }
    function escape(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      if (open) {
        setOpen("");
        trigger.current?.focus();
      } else if (mobile) {
        close();
        toggle.current?.focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open, mobile]);
  function show(label: string) {
    close();
    setTopic(label);
    dialog.current?.showModal();
  }
  function item(label: string) {
    return (
      <button key={label} onClick={() => show(label)}>
        {label}
      </button>
    );
  }
  function arrow(label: string) {
    return (
      <button key={label} onClick={() => show(label)}>
        {label} <ChevronRight />
      </button>
    );
  }
  return (
    <div className={login ? "bank compact" : "bank"}>
      <div className="utility">
        <div className="bound">
          {(login
            ? ["Personal", "Business", "Corporate"]
            : [
                "Personal",
                "Business",
                "Asset Management",
                "Private Bank",
                "Securities & Capital Markets",
                "GIFT City",
              ]
          ).map(item)}
          <span />
          {login && item("🇮🇳　India")}
          {item("English")}
          {!login && (
            <button aria-label="Search" onClick={() => show("Search")}>
              <Search />
            </button>
          )}
          {arrow("Register")}
          <Link href="/log-on">Log On</Link>
        </div>
      </div>
      <nav
        ref={nav}
        aria-label="Main navigation"
        onMouseLeave={() => {
          if (!mobile && !nav.current?.querySelector(".mega :focus"))
            setOpen("");
        }}
      >
        <div className="bound">
          <Link className="wordmark" href="/">
            <Image src="/logo.png" width={220} height={74} alt="HSBC" />
          </Link>
          <button
            className="menuToggle"
            aria-label="Menu"
            ref={toggle}
            aria-expanded={mobile}
            onClick={() => {
              setOpen("");
              setMobile(!mobile);
            }}
          >
            {mobile ? <X /> : <Menu />}
          </button>
          <div className={mobile ? "categories expanded" : "categories"}>
            {categories.map(([name, subtitle]) => (
              <div key={name}>
                <button
                  aria-expanded={open === name}
                  onPointerEnter={(e) => {
                    if (e.pointerType === "mouse" && !mobile) {
                      trigger.current = e.currentTarget;
                      setOpen(name);
                    }
                  }}
                  onClick={(e) => {
                    trigger.current = e.currentTarget;
                    setOpen(open === name && (mobile || !e.detail) ? "" : name);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      trigger.current = e.currentTarget;
                      setOpen(name);
                      requestAnimationFrame(() =>
                        nav.current
                          ?.querySelector<HTMLButtonElement>(".mega button")
                          ?.focus(),
                      );
                    }
                  }}
                >
                  {name}
                  <span>{subtitle}</span>
                </button>
                {open === name && (
                  <div className="mega">
                    {menus[name].map((col, i) => (
                      <div key={i}>
                        {col.map(([heading, ...links]) => (
                          <div key={heading}>
                            <h3>{heading}</h3>
                            {links.map(item)}
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {mobile && (
              <div className="extra">
                {(login
                  ? ["Business", "Corporate"]
                  : [
                      "Business",
                      "Asset Management",
                      "Private Bank",
                      "Securities & Capital Markets",
                      "GIFT City",
                      "Search",
                    ]
                ).map(item)}
              </div>
            )}
          </div>
        </div>
      </nav>
      {login ? (
        otp ? <OtpEntry /> : <DemoEntry />
      ) : (
        <>
          <main className="bound">
            <div className="hero">
              <Image
                src="/cq5dam.web.1680.1000.jpeg"
                alt="A credit card in Apple Pay on a phone"
                width={1280}
                height={720}
                preload
              />
              <div>
                <h1>Your HSBC credit card is now on Apple Pay.</h1>
                <p>
                  Apple Pay is an easy, secure and private way to pay on your
                  Apple devices.
                </p>
                <button className="red" onClick={() => show("Apple Pay")}>
                  Know more
                </button>
              </div>
            </div>
            <div className="pair promos">
              {[
                [
                  "HSBC Premier Credit Card",
                  "Enjoy a range of exclusive Mastercard offers and 1:1 reward points at the Apple online store and selected airlines.",
                ],
                [
                  "HSBC NRI services",
                  "Open an NRI account in just 4 hours. T&C apply.",
                ],
              ].map(([title, body]) => (
                <article key={title}>
                  <h2>{title}</h2>
                  <p>{body}</p>
                  <button onClick={() => show(title)}>
                    Learn more <ChevronRight />
                  </button>
                </article>
              ))}
            </div>
            {alert && (
              <div className="message">
                <Info />
                <span>
                  Now there are even more convenient ways to log on to online
                  banking. Tap the &apos;<Link href="/log-on">Log On</Link>
                  &apos; button to know more.
                </span>
                <button aria-label="Dismiss" onClick={() => setAlert(false)}>
                  <X />
                </button>
              </div>
            )}
            <div className="shortcuts">
              {[
                "Premier Banking",
                "Credit cards",
                "Home Loans",
                "Investment",
                "NRI Services",
                "Salary accounts",
                "Personal Loans",
                "Insurance",
              ].map(arrow)}
            </div>
            <div className="three features">
              {cards.map(([name, body, file, alt]) => (
                <article key={name}>
                  <Image
                    src={"/cq5dam.web." + file + ".jpeg"}
                    width={500}
                    height={281}
                    alt={alt}
                  />
                  <div>
                    {arrow(name)}
                    <p>{body}</p>
                  </div>
                </article>
              ))}
            </div>
            <h2>Help and support</h2>
            <div className="three support">
              {help.map(([title, ...links]) => (
                <div key={title}>
                  <h3>{title}</h3>
                  {links.map(arrow)}
                </div>
              ))}
            </div>
            <h2 className="useful">Useful links</h2>
            <div className="pair docs">
              {documents.map(([title, ...links]) => (
                <div key={title}>
                  <h3>{title}</h3>
                  {links.map((label) => (
                    <button key={label} onClick={() => show(label)}>
                      {label.endsWith(")") ? <Download /> : <Copy />}
                      {label}
                    </button>
                  ))}
                </div>
              ))}
            </div>
            <div className="advice">
              <Globe aria-hidden="true" />
              <div>
                <h3>Think you&apos;ve been a victim of fraud?</h3>
                <p>
                  Report any online fraud straight away, and keep up to date
                  with the latest fraud help and advice:
                </p>
                <ul>
                  <li>Call 1930 for online financial fraud</li>
                  <li>Visit www.cybercrime.gov.in to report any cybercrime</li>
                  <li>
                    Follow CYBERDOST on social media for updates on cyber
                    hygiene
                  </li>
                </ul>
                Supported by the Ministry of Home Affairs and the Indian Cyber
                Crime Coordination Centre.
              </div>
              <strong>DICGC</strong>
              <div>
                <h3>We&apos;re registered with the DICGC</h3>
                <p>
                  The Hongkong and Shanghai Banking Corporation Limited, India
                  (HSBC India) is registered with the Deposit Insurance and
                  Credit Guarantee Corporation (DICGC).
                </p>
                <p>
                  Bank deposits up to INR500,000 per depositor are fully insured
                  by the DICGC under the Deposit Insurance Scheme. Please visit
                  the DICGC website for more information.
                </p>
                {arrow("DICGC website")}
              </div>
            </div>
            <button onClick={() => window.scrollTo(0, 0)}>
              Back to top <ArrowUp />
            </button>
            <div className="connect">
              <div>
                {arrow("Connect with us")}
                <p>
                  Here&apos;s an easy way to share your thoughts, stay informed
                  and join the conversation. Follow us:
                </p>
              </div>
              <div>
                {["Instagram", "Facebook", "X", "YouTube"].map((label, i) => (
                  <button
                    key={label}
                    aria-label={label}
                    onClick={() => show(label)}
                  >
                    {["◎", "f", "𝕏", "▶"][i]}
                  </button>
                ))}
              </div>
            </div>
          </main>
          <footer>
            <div className="bound">
              {[
                ["Contact HSBC", "Enquire online, call or send a message"],
                [
                  "Find a branch or ATM",
                  "Find your nearest HSBC branch or ATM",
                ],
                ["Frequently Asked Questions", "See the FAQs on our products"],
                [
                  "About HSBC",
                  "Careers, media, investor and corporate information",
                ],
              ].map(([title, body], i) => {
                const Icon = [Phone, MapPin, CircleHelp, Globe][i];
                return (
                  <button key={title} onClick={() => show(title)}>
                    <Icon />
                    <span>
                      <b>{title}</b>
                      {body} <ChevronRight />
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="legal">
              <div className="bound">
                <div>
                  {[
                    "Regulatory Disclosures",
                    "Hyperlink Policy",
                    "Privacy Statement",
                    "Site Terms",
                    "Sitemap",
                  ].map(item)}
                  <br />
                  <Link href="/admin/login">Scenario editor sign in</Link>
                </div>
                <p>
                  © The Hongkong and Shanghai Banking Corporation Limited, India
                  (HSBC India), Incorporated in Hong Kong SAR with limited
                  liability.
                  <br />
                  All rights reserved.
                  <br />
                  This website is designed for use in India. Cross-border
                  disclosure.
                </p>
              </div>
            </div>
          </footer>
        </>
      )}
      <button className="chat" onClick={() => show("Chat")}>
        Chat
        <MessageSquare />
      </button>
      <dialog aria-labelledby="topic" ref={dialog}>
        <h2 id="topic">{topic}</h2>
        <p>This service is currently unavailable.</p>
        <button className="red" onClick={() => dialog.current?.close()}>
          Close
        </button>
      </dialog>
    </div>
  );
}
