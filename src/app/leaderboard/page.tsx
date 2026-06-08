"use client";

import { useEffect, useMemo, useState } from "react";
import type { Model } from "@/lib/types";

type SortKey = "name" | "provider" | "accuracy" | "latencyMs" | "costPer1k" | "evaluatedAt";
type Dir = "asc" | "desc";

const COLUMNS: { key: SortKey; label: string; numeric: boolean; goodIsHigh?: boolean }[] = [
  { key: "name", label: "Model", numeric: false },
  { key: "provider", label: "Provider", numeric: false },
  { key: "accuracy", label: "Accuracy", numeric: true, goodIsHigh: true },
  { key: "latencyMs", label: "Latency", numeric: true, goodIsHigh: false },
  { key: "costPer1k", label: "Cost / 1k", numeric: true, goodIsHigh: false },
  { key: "evaluatedAt", label: "Evaluated", numeric: false },
];

// Missing values always sort to the bottom, regardless of direction — a model
// with no measured accuracy should never outrank one that has a real number.
function compare(a: Model, b: Model, key: SortKey, dir: Dir): number {
  const av = a[key];
  const bv = b[key];
  const aNull = av === null || av === "";
  const bNull = bv === null || bv === "";
  if (aNull && bNull) return 0;
  if (aNull) return 1;
  if (bNull) return -1;

  let c: number;
  if (typeof av === "number" && typeof bv === "number") c = av - bv;
  else c = String(av).localeCompare(String(bv));
  return dir === "asc" ? c : -c;
}

function fmtAccuracy(v: number | null) {
  return v === null ? "—" : `${(v * 100).toFixed(1)}%`;
}
function fmtLatency(v: number | null) {
  return v === null ? "—" : `${v} ms`;
}
function fmtCost(v: number | null) {
  if (v === null) return "—";
  if (v === 0) return "Free";
  return `$${v.toFixed(2)}`;
}

export default function LeaderboardPage() {
  const [models, setModels] = useState<Model[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("accuracy");
  const [dir, setDir] = useState<Dir>("desc");

  useEffect(() => {
    fetch("/api/models")
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((d) => setModels(d.models))
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false));
  }, []);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? models.filter(
          (m) =>
            m.name.toLowerCase().includes(q) ||
            m.provider.toLowerCase().includes(q),
        )
      : models;
    return [...filtered].sort((a, b) => compare(a, b, sortKey, dir));
  }, [models, query, sortKey, dir]);

  function toggleSort(key: SortKey) {
    if (key === sortKey) {
      setDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      // Sensible default direction: best-first for metrics, A→Z for text.
      const col = COLUMNS.find((c) => c.key === key)!;
      setDir(col.numeric ? (col.goodIsHigh ? "desc" : "asc") : "asc");
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">Model Leaderboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            {loading ? "Loading…" : `${rows.length} of ${models.length} models`}
            {" · served from the backend"}
          </p>
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search model or provider…"
          className="w-64 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
        />
      </div>

      {error && (
        <p className="mt-6 rounded-lg bg-red-50 p-4 text-sm text-red-700">
          Could not load models: {error}
        </p>
      )}

      <div className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              {COLUMNS.map((c) => {
                const active = c.key === sortKey;
                return (
                  <th key={c.key} className={c.numeric ? "text-right" : ""}>
                    <button
                      onClick={() => toggleSort(c.key)}
                      className={`flex w-full items-center gap-1 px-4 py-3 font-semibold hover:text-ink ${
                        c.numeric ? "justify-end" : ""
                      } ${active ? "text-ink" : ""}`}
                    >
                      {c.label}
                      <span className="text-[10px]">
                        {active ? (dir === "asc" ? "▲" : "▼") : "↕"}
                      </span>
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((m, i) => (
              <tr
                key={m.id}
                className={`border-b border-slate-100 last:border-0 ${
                  i % 2 ? "bg-slate-50/40" : ""
                }`}
              >
                <td className="px-4 py-3 font-medium text-ink">
                  {m.name}
                  {m.flags.map((f) => (
                    <span
                      key={f}
                      title={f}
                      className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-700"
                    >
                      ⚠ check data
                    </span>
                  ))}
                </td>
                <td className="px-4 py-3 text-slate-600">{m.provider}</td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {fmtAccuracy(m.accuracy)}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {fmtLatency(m.latencyMs)}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {fmtCost(m.costPer1k)}
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-slate-500">
                  {m.evaluatedAt ?? "—"}
                </td>
              </tr>
            ))}
            {!loading && rows.length === 0 && (
              <tr>
                <td colSpan={COLUMNS.length} className="px-4 py-10 text-center text-slate-400">
                  No models match “{query}”.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-slate-400">
        “—” means the metric was not measured. Rows flagged ⚠ have a value that
        looks like a placeholder rather than a real reading.
      </p>
    </div>
  );
}
