"use client";
import { useState } from "react";
import type { z } from "zod";
import type { draft as schema } from "@/lib/schema";
import { groups, type Group, type Entry } from "@/lib/content";
type Draft = z.infer<typeof schema>;
export default function RecordsEditor({
  draft,
  edit,
  section,
}: {
  draft: Draft;
  edit: (d: Draft) => void;
  section: string;
}) {
  const [group, setGroup] = useState<Group>("notifications");
  const key = section === "merchant" ? "stores" : group;
  if (section === "settlements")
    return (
      <section>
        <h2>Settlement batches</h2>
        {draft.batches.map((b, i) => {
          function update(change: Partial<typeof b>) {
            edit({
              ...draft,
              batches: draft.batches.map((r, j) =>
                j === i ? { ...r, ...change } : r,
              ),
            });
          }
          return (
            <details key={i}>
              <summary>
                {b.reference} · {b.status}
              </summary>
              <div className="filters">
                <label>
                  Reference
                  <input
                    value={b.reference}
                    onChange={(e) => update({ reference: e.target.value })}
                  />
                </label>
                <label>
                  Scheduled timestamp
                  <input
                    value={b.date}
                    onChange={(e) => update({ date: e.target.value })}
                  />
                </label>
                <label>
                  Status
                  <select
                    value={b.status}
                    onChange={(e) =>
                      update({ status: e.target.value as typeof b.status })
                    }
                  >
                    {["Pending", "Completed", "Failed"].map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Payment references (comma separated)
                  <input
                    value={b.items.join(",")}
                    onChange={(e) =>
                      update({
                        items: e.target.value.split(",").map((x) => x.trim()),
                      })
                    }
                  />
                </label>
                <button
                  onClick={() =>
                    confirm("Remove this batch from the draft?") &&
                    edit({
                      ...draft,
                      batches: draft.batches.filter((_, j) => j !== i),
                    })
                  }
                >
                  Remove batch
                </button>
              </div>
            </details>
          );
        })}
        <button
          onClick={() =>
            edit({
              ...draft,
              batches: [
                ...draft.batches,
                {
                  reference:
                    "DEMO-BAT-" + crypto.randomUUID().slice(0, 8).toUpperCase(),
                  date: new Date().toISOString(),
                  status: "Pending",
                  items: [],
                },
              ],
            })
          }
        >
          Add batch
        </button>
      </section>
    );
  function update(rows: Entry[]) {
    edit({ ...draft, content: { ...draft.content, [key]: rows } });
  }
  const rows = draft.content[key];
  return (
    <section>
      <h2>{section === "merchant" ? "Stores" : "Scenario content"}</h2>
      {section !== "merchant" && (
        <label>
          Collection
          <select
            value={key}
            onChange={(e) => setGroup(e.target.value as Group)}
          >
            {groups.map((g) => (
              <option key={g} value={g}>
                {g.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </label>
      )}
      {rows.map((r, i) => (
        <details key={i}>
          <summary>
            {r.reference} · {r.label}
          </summary>
          <div className="filters">
            {(Object.keys(r) as (keyof Entry)[]).map((k) => (
              <label key={k}>
                {k === "amount" ? "Amount (paise)" : k}
                <input
                  value={r[k]}
                  onChange={(e) =>
                    update(
                      rows.map((row, j) =>
                        j === i
                          ? {
                              ...row,
                              [k]:
                                k === "amount"
                                  ? Number(e.target.value)
                                  : e.target.value,
                            }
                          : row,
                      ),
                    )
                  }
                />
              </label>
            ))}
            <button
              onClick={() =>
                confirm("Remove this record?") &&
                update(rows.filter((_, j) => j !== i))
              }
            >
              Remove record
            </button>
          </div>
        </details>
      ))}
      <button
        onClick={() =>
          update([
            ...rows,
            {
              reference:
                "DEMO-REC-" + crypto.randomUUID().slice(0, 8).toUpperCase(),
              date: new Date().toISOString(),
              label: "New record",
              detail: "Record details",
              status: "Active",
              amount: 0,
              link: "",
            },
          ])
        }
      >
        Add record
      </button>
    </section>
  );
}
