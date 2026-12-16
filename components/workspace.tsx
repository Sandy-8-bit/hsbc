"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Home, ArrowLeftRight, Bell, Menu, LogOut, List, ChevronRight, UserCircle, Wallet, Clock3, CalendarDays, TrendingUp, Landmark, PiggyBank, ShieldCheck, CreditCard, Settings,
} from "lucide-react";
import {
  day,
  metrics,
  money,
  slug,
  transactions as fixture,
} from "@/lib/demo";
import {
  batchPlan,
  content as baseline,
  calculateBatches,
  type BatchPlan,
} from "@/lib/content";
import { usePreference } from "./use-preference";
import { RevenueChart } from "./revenue-chart";
import Beneficiaries from "./beneficiaries";
import AddBeneficiary from "./add-beneficiary";
import SendPayment from "./send-payment";
import { bankingGroups, bankingSlug, transactionGroup } from "@/lib/banking-navigation";
import { displayTransactionReference, transactionName } from "@/lib/transaction-name";
const navigation = [
  { name: "Dashboard", label: "Banking", icon: Home },
];
const groupIcons = [TrendingUp, Landmark, PiggyBank, ShieldCheck, CreditCard, Settings];
const subscribe = () => () => {};
function UnavailablePage() {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 5000);
    return () => clearTimeout(timer);
  }, []);
  return (
    <section className="placeholder-page">
      {loading ? (
        <div role="status"><div className="workspace-loading-track" aria-hidden="true" /><p>Loading page…</p></div>
      ) : (
        <div role="alert">
          <h2>Unable to load this page</h2>
          <p>Something went wrong. Please return to the dashboard and try again later.</p>
          <Link className="placeholder-dashboard-link" href="/dashboard">Go to dashboard</Link>
        </div>
      )}
    </section>
  );
}
const displayStore = (value: string) => value.replace(/^Indigo Market\s*·\s*/i, "").replace(/^Indigo Market$/i, "");
const outgoingPayments = [
  { beneficiary: "Supply studio", date: "14 Dec 2026", amount: 320000, approval: "Mira prepared · Rowan approved", pending: false },
  { beneficiary: "Courier collective", date: "16 Dec 2026", amount: 65000, approval: "Mira prepared · Review pending", pending: true },
];
function Table({
  heads,
  rows,
}: {
  heads: string[];
  rows: React.ReactNode[][];
}) {
  return (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            {heads.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j}>{typeof c === "string" ? displayStore(c).replaceAll("DEMO-", "") : c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <p>No matching records.</p>}
    </div>
  );
}
export default function Workspace({
  name,
  beneficiaryId,
  published,
  preview = false,
}: {
  name: string;
  beneficiaryId?: string;
  preview?: boolean;
  published: {
    version: number;
    draft: {
      transactions: typeof fixture;
      opening: number;
      cardAmounts?: { available: number; pending: number; scheduled: number };
      name: string;
      content?: typeof baseline;
      batches?: BatchPlan;
    };
  } | null;
}) {
  const transactions = published?.draft.transactions ?? fixture;
  const payments = transactions.filter(
    (t) => t.type === "Payment" && t.status === "Successful",
  );
  const content = published?.draft.content ?? baseline;
  const settlements = calculateBatches(
    transactions,
    published?.draft.batches ?? batchPlan,
  );
  const persona = useSyncExternalStore(
    subscribe,
    () => sessionStorage.getItem("aster-persona") || "Guest",
    () => "Guest",
  );
  const [open, menu] = useState(false),
    [transactionsOpen, setTransactionsOpen] = useState(name === "Transactions" || name === "Send Payment" || name === "Add Beneficiary Account" || transactionGroup.pages.includes(name)),
    [start, from] = useState("2026-11-13"),
    [end, to] = useState(() => new Date().toISOString().slice(0, 10) > "2026-12-12" ? new Date().toISOString().slice(0, 10) : "2026-12-12"),
    [search, find] = useState(""),
    [status, filter] = useState(""),
    [type, setType] = useState(""),
    [method, setMethod] = useState(""),
    [min, setMin] = useState(""),
    [max, setMax] = useState(""),
    [sort, order] = useState("Newest"),
    [page, turn] = useState(0),
    [detail, show] = useState<(typeof transactions)[number] | null>(null);
  const [zone, setZone] = usePreference("timezone", "Asia/Kolkata");
  const [density, setDensity] = usePreference("density", "Comfortable");
  const [alerts, setAlerts] = usePreference("alerts", "Show");
  const [readText, saveRead] = usePreference(
    "read-" +
      (published?.draft.name ?? "fixture") +
      "-" +
      (published?.version ?? 1),
    "",
  );
  const read = readText.split(",");
  const demoPayments = useQuery({
    queryKey: ["demo-payments"],
    refetchInterval: 15000,
    enabled: name === "Dashboard" || name === "Transactions",
    queryFn: async () => {
      const response = await fetch("/api/payments", { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load pending payments.");
      return (await response.json()).data as { id: string; beneficiary_name: string; amount_paise: number; method: string; status: string; created_at: string; name?: string }[];
    },
  });
  const data = metrics(
      start,
      end,
      transactions,
      published?.draft.opening,
      settlements,
    ),
    dashboard = name === "Dashboard",
    report = name === "Reports",
    ledger = name === "Transactions";
  const submittedPayments = (demoPayments.data ?? []).map((payment) => ({
    reference: `PAY-${payment.id}`, date: payment.created_at, type: "Payment", method: payment.method,
    store: payment.beneficiary_name, amount: Number(payment.amount_paise), status: payment.status, name: payment.name,
  }));
  const filtered = [...data.activity, ...submittedPayments.filter((payment) => day(payment.date) >= start && day(payment.date) <= end)]
    .filter(
      (t) =>
        [transactionName(t), displayTransactionReference(t.reference), ...Object.values(t)].join(" ")
          .toLowerCase()
          .includes(search.trim().toLowerCase()) &&
        (!status || t.status === status) &&
        (!method || t.method === method) &&
        (!type || t.type === type) &&
        (!min || t.amount >= Number(min) * 100) &&
        (!max || t.amount <= Number(max) * 100),
    )
    .sort((a, b) =>
      sort === "Amount descending"
        ? b.amount - a.amount
        : sort === "Oldest"
          ? a.date.localeCompare(b.date)
          : b.date.localeCompare(a.date),
    );
  const current = Math.min(
    page,
    Math.max(0, Math.ceil(filtered.length / 10) - 1),
  );
  function exportRows() {
    const body = [
      [
        "Reference",
        "Timestamp",
        "Type",
        "Method",
        "Amount (cents)",
        "Status",
        "Description",
      ],
      ...filtered.map((t) => [
        displayTransactionReference(t.reference),
        t.date,
        t.type,
        t.method,
        t.amount,
        t.status,
        transactionName(t),
      ]),
    ]
      .map((r) => r.join(","))
      .join("\r\n");
    const url = URL.createObjectURL(new Blob([body], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = slug(name) + ".csv";
    a.click();
    URL.revokeObjectURL(url);
  }
  const select = (
    label: string,
    value: string,
    change: (v: string) => void,
    options: string[],
  ) => (
    <label>
      {label}
      <select value={value} onChange={(e) => change(e.target.value)}>
        {options.map((v) => (
          <option key={v} value={v}>
            {v || "All"}
          </option>
        ))}
      </select>
    </label>
  );
  const amountBy = (key: "method" | "store" | "date") =>
    Object.entries(
      data.activity
        .filter((t) => t.type === "Payment" && t.status === "Successful")
        .reduce<Record<string, number>>((s, t) => {
          const k = key === "date" ? day(t.date) : t[key];
          s[k] = (s[k] || 0) + t.amount;
          return s;
        }, {}),
    ).sort();
  const catalog: Record<string, [string[], React.ReactNode[][]]> = {
    Accounts: [
      ["Account alias", "Reference", "Balance", "Holds"],
      content.demo_accounts.map((a) => [
        a.label,
        a.reference,
        money(data.balance),
        money(a.amount),
      ]),
    ],
    "Merchant services": [
      ["Terminal", "Store", "Status"],
      content.terminals.map((t) => [
        t.reference,
        content.stores.find((s) => s.reference === t.link)?.label,
        t.status,
      ]),
    ],
    Payments: [
      ["Reference", "Beneficiary example", "Amount", "Approval"],
      payments
        .slice(0, 8)
        .map((t) => [
          t.reference,
          t.store,
          money(t.amount),
          "Incoming · recorded",
        ]),
    ],
    Settlements: [
      [
        "Batch",
        "Scheduled",
        "Gross",
        "Fees",
        "Tax",
        "Net",
        "Status",
        "Linked payments",
      ],
      settlements.map((s) => [
        s.reference,
        day(s.date),
        money(s.gross),
        money(s.fees),
        money(s.tax),
        money(s.net),
        s.status,
        s.items.join(", "),
      ]),
    ],
    Refunds: [
      ["Refund", "Related payment", "Amount", "Extent", "Status"],
      content.refunds.map((r) => {
        const t = transactions.find((t) => t.reference === r.label);
        return [
          r.reference,
          r.link,
          money(t?.amount ?? 0),
          t?.amount === payments.find((p) => p.reference === r.link)?.amount
            ? "Full"
            : "Partial",
          t?.status,
        ];
      }),
    ],
    Disputes: [
      ["Case", "Payment", "Reason", "Timeline"],
      content.disputes.map((d) => [d.reference, d.link, d.label, d.detail]),
    ],
    Cards: [
      ["Alias", "Identifier", "Limit", "Status"],
      content.demo_cards.map((c) => [
        c.label,
        "CARD-??" + c.reference.slice(-2),
        money(c.amount),
        c.status,
      ]),
    ],
    "Account management": [
      ["Team member", "Role"],
      content.demo_team.map((m) => [m.label, m.detail]),
    ],
    Notifications: [
      ["Alert", "Details", "State"],
      content.notifications.map((n) => [
        n.label,
        n.detail,
        <button
          key={n.reference}
          onClick={() =>
            saveRead(
              (read.includes(n.reference)
                ? read.filter((id) => id !== n.reference)
                : [...read, n.reference]
              ).join(","),
            )
          }
        >
          {read.includes(n.reference) ? "Read" : "Mark read"}
        </button>,
      ]),
    ],
    Support: [
      ["Case", "Subject", "Status"],
      content.support_cases.map((s) => [s.reference, s.label, s.status]),
    ],
  };
  return (
    <div className={"shell " + density.toLowerCase()}>
      <aside className={open ? "opened" : ""}>
        <div className="sidebar-brand"><span className="logo-wrap"><Image src="/logo.png" width={148} height={49} alt="HSBC" /></span><Menu size={24}/></div>
        <nav>
          {navigation.map(({name: r, label, icon: Icon}) => {
            return (
              <Link
                key={r}
                className={r === name ? "active" : ""}
                href={"/" + slug(r)}
              >
                <Icon size={22} />
                <span>{label ?? r}</span>{["Transactions", "Merchant services", "Reports", "Account management"].includes(r) && <ChevronRight className="nav-chevron" size={16}/> }
              </Link>
            );
          })}
          <div className="transaction-nav">
            <div className="transaction-nav-heading">
              <Link href="/transactions" className={name === "Transactions" ? "active" : ""} onClick={() => setTransactionsOpen(true)}>
                <ArrowLeftRight size={22} /><span>Transaction and Manage</span>
              </Link>
              <button type="button" aria-label="Toggle transaction options" aria-expanded={transactionsOpen} onClick={() => setTransactionsOpen(!transactionsOpen)}>
                <ChevronRight size={16} className={transactionsOpen ? "expanded" : ""} />
              </button>
            </div>
            {transactionsOpen && <div className="sidebar-submenu">
              {transactionGroup.pages.map((page) => (
                <Link key={page} className={page === name ? "active" : ""} href={`/banking/${bankingSlug(transactionGroup.name)}/${bankingSlug(page)}`} onClick={() => menu(false)}>{page}</Link>
              ))}
            </div>}
          </div>
          {bankingGroups.map((group, index) => {
            const Icon = groupIcons[index];
            return (
              <details className="sidebar-group" key={group.name} open={group.pages.includes(name) || undefined}>
                <summary><Icon size={22} /><span>{group.name}</span><ChevronRight className="nav-chevron" size={16} /></summary>
                <div className="sidebar-submenu">
                  {group.pages.map((page) => (
                    <Link key={page} className={page === name ? "active" : ""} href={`/banking/${bankingSlug(group.name)}/${bankingSlug(page)}`} onClick={() => menu(false)}>{page}</Link>
                  ))}
                </div>
              </details>
            );
          })}
        </nav>
        <Link className="sidebar-logout" href="/" onClick={() => sessionStorage.removeItem("aster-persona")}><LogOut size={21}/> Logout</Link>
      </aside>
      <div className="main">
        <header>
          <button
            className="mobile"
            aria-label="Toggle navigation"
            onClick={() => menu(!open)}
          >
            <Menu />
          </button>
          <span />
          <div className="actions">
            <Link aria-label="Notifications" href="/notifications">
              <Bell size={18} />
            </Link>
            <UserCircle size={36} fill="#e5e7eb" stroke="#667085"/><span>{persona}</span>
            <Link
              href="/"
              className="header-logout"
              aria-label="Log out"
              onClick={() => sessionStorage.removeItem("aster-persona")}
            >
              <LogOut size={17} />
              <span>Logout</span>
            </Link>
          </div>
        </header>
        <main className="content">
          {/* <small>
            {preview
              ? "DRAFT PREVIEW"
              : published
                ? "PUBLISHED SCENARIO"
                : "MERCHANT SCENARIO"}{" "}
            &nbsp; / &nbsp; V{published?.version ?? 1}
          </small> */}
          <div className="page-heading">
          <h1>{dashboard ? "Account overview" : name}</h1>
          {(dashboard || ledger || report) && (
            <div className="filters">
              <label>
                From
                <input
                  type="date"
                  value={start}
                  max={end}
                  onChange={(e) => from(e.target.value)}
                />
              </label>
              <label>
                Through
                <input
                  type="date"
                  min={start}
                  value={end}
                  onChange={(e) => to(e.target.value)}
                />
              </label>
              {!dashboard && (
                <button className="export-csv" onClick={exportRows}>Export CSV</button>
              )}
            </div>
          )}
          </div>
          {name === "Beneficiary Management" && <Beneficiaries />}
          {name === "Add Beneficiary Account" && <AddBeneficiary />}
          {name === "Send Payment" && beneficiaryId && <SendPayment beneficiaryId={beneficiaryId} />}
          {(dashboard || ledger) && demoPayments.isError && <p role="alert">Could not load pending payments.</p>}
          {name !== "Beneficiary Management" && [...bankingGroups, transactionGroup].some((group) => group.pages.includes(name)) && (
            <UnavailablePage key={name} />
          )}
          {dashboard && (
            <>
              <div className="kpis amount-kpis">
                {[
                  { label: "Available balance", amount: published?.draft.cardAmounts?.available ?? data.balance, detail: "As of the selected end date", icon: Wallet },
                  {
                    label: "Pending payment",
                    amount: (published?.draft.cardAmounts?.pending ?? outgoingPayments.filter((payment) => payment.pending).reduce((total, payment) => total + payment.amount, 0)) + submittedPayments.filter((payment) => payment.status === "Pending").reduce((total, payment) => total + payment.amount, 0),
                    detail: "Awaiting approval",
                    icon: Clock3,
                  },
                  {
                    label: "Scheduled payment",
                    amount: published?.draft.cardAmounts?.scheduled ?? outgoingPayments.reduce((total, payment) => total + payment.amount, 0),
                    detail: "Scheduled outgoing payments",
                    icon: CalendarDays,
                  },
                ].map(({ label, amount, detail, icon: Icon }, index) => (
                  <section key={label} className={index === 0 ? "balance-card" : undefined}>
                    <div className="kpi-card-header">
                      <h2>{label}</h2>
                      <span className="kpi-icon"><Icon size={20} aria-hidden="true" /></span>
                    </div>
                    <p className="kpi-amount">{money(amount)}</p>
                    <p className="kpi-detail">{detail}</p>
                  </section>
                ))}
              </div>
            </>
          )}
          {(dashboard || ledger) && (
            <section className={dashboard ? "recent" : "transaction-ledger"}>
              <div className="row table-title">
                <h2>{dashboard && <List size={22}/>}
                  {dashboard ? "Recent transactions" : "Transaction activity"}
                </h2>
                {dashboard && <Link href="/transactions">View all →</Link>}
              </div>
              {ledger && (
                <div className="filters">
                  <label>
                    Search
                    <input
                      placeholder="Description, reference or store"
                      value={search}
                      onChange={(e) => {
                        find(e.target.value);
                        turn(0);
                      }}
                    />
                  </label>
                  <details className="ledger-filter-options">
                    <summary>More filters</summary>
                    <div className="filters">
                      {select("Status", status, filter, [
                        "", "Successful", "Processed", "Pending", "Failed",
                      ])}
                      {select("Type", type, setType, [
                        "", "Refund", "Payment", "Settlement",
                      ])}
                      {select("Method", method, setMethod, [
                        "", "Card", "Net banking", "IMPS", "NEFT", "RTGS",
                      ])}
                      {select("Order", sort, order, [
                        "Newest", "Oldest", "Amount descending",
                      ])}
                      {([
                        ["Minimum USD", min, setMin],
                        ["Maximum USD", max, setMax],
                      ] as const).map(([label, value, set]) => (
                        <label key={label}>
                          {label}
                          <input
                            type="number"
                            min="0"
                            value={value}
                            onChange={(e) => set(e.target.value)}
                          />
                        </label>
                      ))}
                    </div>
                  </details>
                </div>
              )}
              {ledger && (
                <p className="ledger-result" role="status">
                  {filtered.length} {filtered.length === 1 ? "transaction" : "transactions"}
                </p>
              )}
              <Table
                heads={ledger
                  ? ["Transaction", "Date & time", "Payment method", "Amount", "Status"]
                  : ["Date & time", "Transaction reference", "Payment method", "Amount", "Status"]}
                rows={(dashboard
                  ? filtered.slice(0, 5)
                  : filtered.slice(current * 10, current * 10 + 10)
                ).map((t) => {
                  const timestamp = new Date(t.date).toLocaleString("en-IN", {
                    timeZone: zone,
                    dateStyle: "medium",
                    timeStyle: "short",
                  });
                  const reference = displayTransactionReference(t.reference);
                  const transaction = (
                    <button
                      className={ledger ? "ledger-transaction" : "text"}
                      onClick={() => show(t)}
                    >
                      {ledger ? (
                        <>
                          <strong>{transactionName(t)}</strong>
                          <span><span className="table-reference" title={reference}>{reference}</span></span>
                        </>
                      ) : <span className="table-reference" title={reference}>{reference}</span>}
                    </button>
                  );
                  const rowStatus = <span className={`pill ${t.status}`}>{t.status}</span>;
                  return ledger
                    ? [transaction, timestamp, t.method, money(t.amount), rowStatus]
                    : [timestamp, transaction, t.method === "Card" ? "RTGS" : t.method, money(t.amount), rowStatus];
                })}
              />
              {ledger && filtered.length > 10 && (
                <div className="row ledger-pagination">
                  <button disabled={!current} onClick={() => turn(current - 1)}>
                    Previous
                  </button>
                  Page {current + 1} of {Math.ceil(filtered.length / 10)}
                  <button
                    disabled={(current + 1) * 10 >= filtered.length}
                    onClick={() => turn(current + 1)}
                  >
                    Next
                  </button>
                </div>
              )}
            </section>
          )}
          {(dashboard || report) && (
            <div className="charts">
              {(
                ["date", "method", ...(report ? ["store"] : [])] as (
                  "date" | "method" | "store"
                )[]
              ).map((k) => {
                const values = amountBy(k);
                return (
                  <section key={k}>
                    <h2>
                      {
                        {
                          date: "Revenue trend",
                          method: "Payment methods",
                          store: "Store breakdown",
                        }[k]
                      }
                    </h2>
                    {k === "date" ? (
                      <RevenueChart values={values} />
                    ) : (
                      values.map(([d, v]) => (
                        <p className="row" key={d}>
                          {k === "store" ? displayStore(d) : d}
                          <b>{money(v)}</b>
                        </p>
                      ))
                    )}
                  </section>
                );
              })}
            </div>
          )}
          {name === "Accounts" && (
            <section>
              <h2>Operating account history</h2>
              <Table
                heads={["Completed batch", "Date", "Net credit"]}
                rows={settlements
                  .filter((s) => s.status === "Completed")
                  .map((s) => [s.reference, day(s.date), money(s.net)])}
              />
            </section>
          )}
          {name === "Merchant services" && (
            <section>
              <h2>Payment acceptance</h2>
              <Table
                heads={["Method", "Setting"]}
                rows={["Card", "Net banking"].map((m) => [
                  m,
                  "Enabled in scenario",
                ])}
              />
              <p>QR payments unavailable</p>
              <p>Payment links unavailable</p>
            </section>
          )}
          {name === "Payments" && (
            <section>
              <h2>Scheduled outgoing payments</h2>
              <Table
                heads={[
                  "Beneficiary",
                  "Date",
                  "Amount",
                  "Approval history",
                ]}
                rows={outgoingPayments.map((payment) => [
                  payment.beneficiary, payment.date, money(payment.amount), payment.approval,
                ])}
              />
            </section>
          )}
          {name === "Cards" && (
            <section>
              <h2>Card activity</h2>
              <Table
                heads={["Reference", "Date", "Merchant", "Amount"]}
                rows={payments
                  .filter((t) => t.method === "Card")
                  .slice(0, 4)
                  .map((t) => [
                    t.reference,
                    day(t.date),
                    t.store,
                    money(t.amount),
                  ])}
              />
            </section>
          )}
          {report && (
            <section>
              <h2>Settlement and refund summary</h2>
              <Table
                heads={["Activity", "Count", "Total"]}
                rows={[
                  [
                    "Settlement batches",
                    settlements.filter(
                      (s) => day(s.date) >= start && day(s.date) <= end,
                    ).length,
                    money(
                      settlements
                        .filter(
                          (s) => day(s.date) >= start && day(s.date) <= end,
                        )
                        .reduce((n, s) => n + s.net, 0),
                    ),
                  ],
                  [
                    "Refund activity",
                    data.refunds,
                    money(
                      data.activity
                        .filter((t) => t.type === "Refund")
                        .reduce((n, t) => n + t.amount, 0),
                    ),
                  ],
                ]}
              />
            </section>
          )}
          {name === "Account management" && (
            <section>
              <h2>Business profile</h2>
              <p>
                MER-001 · Retail
              </p>
              <p>
                A maker prepares each request. A separate checker reviews
                it before approval.
              </p>
            </section>
          )}
          {catalog[name] && (
            <section>
              <Table heads={catalog[name][0]} rows={catalog[name][1]} />
            </section>
          )}
          {name === "Settings" && (
            <section>
              {select("Row spacing", density, setDensity, [
                "Comfortable",
                "Compact",
              ])}
              {select("Notification preview", alerts, setAlerts, [
                "Show",
                "Hide",
              ])}
              {alerts === "Show" && <p>{content.notifications[0]?.detail}</p>}
              {select("Display timezone", zone, setZone, [
                "Asia/Kolkata",
                "UTC",
              ])}
              <p>
                {new Date("2026-12-12T08:30Z").toLocaleString("en-IN", {
                  timeZone: zone,
                })}
              </p>
            </section>
          )}
          {name === "Support" && (
            <details>
              <summary>Where does the activity come from?</summary>All records
              appear in your merchant workspace.
            </details>
          )}
          {detail && (
            <dialog open aria-label="Transaction details" className="transaction-drawer" onKeyDown={(event) => { if (event.key === "Escape") show(null); }}>
              <div className="drawer-header">
                <div><small>TRANSACTION</small><h2>Transaction details</h2></div>
                <button autoFocus className="drawer-close" aria-label="Close transaction details" onClick={() => show(null)}>×</button>
              </div>
              <div className="drawer-body">
                <div className="drawer-amount"><span>Transaction amount</span><strong>{money(detail.amount)}</strong><span className={`pill ${detail.status}`}>{detail.status}</span></div>
                <h3>Transaction information</h3>
                <dl>
                  <div><dt>Description</dt><dd>{transactionName(detail)}</dd></div>
                  <div><dt>Reference</dt><dd>{displayTransactionReference(detail.reference)}</dd></div>
                  <div><dt>Date &amp; time</dt><dd>{new Date(detail.date).toLocaleString("en-IN", {timeZone: zone, dateStyle: "medium", timeStyle: "short"})}</dd></div>
                  <div><dt>Transaction type</dt><dd>{detail.type}</dd></div>
                  <div><dt>Payment method</dt><dd>{detail.method}</dd></div>
                  <div><dt>Store</dt><dd>{displayStore(detail.store)}</dd></div>
                  <div><dt>Status</dt><dd>{detail.status}</dd></div>
                </dl>
              </div>
              <div className="drawer-footer"><button onClick={() => show(null)}>Close</button></div>
            </dialog>
          )}
        </main>
      </div>
    </div>
  );
}
