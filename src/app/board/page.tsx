"use client";

import { useEffect, useMemo, useState } from "react";
import type { Task, TaskStatus } from "@/lib/types";
import { TASK_STATUSES } from "@/lib/types";
import StatusBadge, { STATUS_LABEL } from "@/components/StatusBadge";

type Role = "annotator" | "client";

const NEXT_LABEL: Record<TaskStatus, string | null> = {
  pending: "Start",
  in_progress: "Mark done",
  done: null,
};

export default function BoardPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [role, setRole] = useState<Role>("annotator");
  const [annotator, setAnnotator] = useState<string>("");
  const [client, setClient] = useState<string>("");
  const [savingId, setSavingId] = useState<string | null>(null);

  // Load the whole board once, then slice it locally per role/selection.
  useEffect(() => {
    fetch("/api/tasks")
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((d: { tasks: Task[] }) => {
        setTasks(d.tasks);
        const firstAnnotator = d.tasks.find((t) => t.assignedTo)?.assignedTo;
        if (firstAnnotator) setAnnotator(firstAnnotator);
        const firstClient = d.tasks[0]?.clientId;
        if (firstClient) setClient(firstClient);
      })
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false));
  }, []);

  const annotators = useMemo(
    () =>
      Array.from(
        new Set(tasks.map((t) => t.assignedTo).filter((a): a is string => !!a)),
      ),
    [tasks],
  );
  const clients = useMemo(
    () => Array.from(new Set(tasks.map((t) => t.clientId))),
    [tasks],
  );

  async function advance(task: Task) {
    setSavingId(task.id);
    try {
      const res = await fetch(`/api/tasks/${task.id}`, { method: "PATCH" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const { task: updated } = (await res.json()) as { task: Task };
      // Trust the backend's returned row as the source of truth.
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } catch (e) {
      setError(`Could not save: ${e}`);
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">Task Board</h1>
          <p className="mt-1 text-sm text-slate-600">
            The same annotation work, seen two ways.
          </p>
        </div>
        {/* Role toggle */}
        <div className="inline-flex rounded-lg border border-slate-300 bg-white p-1 text-sm">
          {(["annotator", "client"] as Role[]).map((r) => (
            <button
              key={r}
              onClick={() => setRole(r)}
              className={`rounded-md px-3 py-1.5 font-medium capitalize transition-colors ${
                role === r
                  ? "bg-ink text-white"
                  : "text-slate-600 hover:text-ink"
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p className="mt-6 rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</p>
      )}

      {loading ? (
        <p className="mt-8 text-slate-400">Loading…</p>
      ) : role === "annotator" ? (
        <AnnotatorView
          tasks={tasks}
          annotators={annotators}
          selected={annotator}
          onSelect={setAnnotator}
          onAdvance={advance}
          savingId={savingId}
        />
      ) : (
        <ClientView
          tasks={tasks}
          clients={clients}
          selected={client}
          onSelect={setClient}
        />
      )}
    </div>
  );
}

function Selector({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
}) {
  return (
    <label className="flex items-center gap-2 text-sm text-slate-600">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-accent"
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );
}

function AnnotatorView({
  tasks,
  annotators,
  selected,
  onSelect,
  onAdvance,
  savingId,
}: {
  tasks: Task[];
  annotators: string[];
  selected: string;
  onSelect: (v: string) => void;
  onAdvance: (t: Task) => void;
  savingId: string | null;
}) {
  const mine = tasks.filter((t) => t.assignedTo === selected);

  return (
    <section className="mt-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          My tasks
        </h2>
        <Selector
          label="Annotator"
          value={selected}
          options={annotators}
          onChange={onSelect}
        />
      </div>

      {mine.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-slate-400">
          No tasks assigned to {selected}.
        </p>
      ) : (
        <ul className="space-y-2">
          {mine.map((t) => {
            const nextLabel = NEXT_LABEL[t.status];
            const saving = savingId === t.id;
            return (
              <li
                key={t.id}
                className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-ink">{t.title}</p>
                  <p className="text-xs text-slate-400">{t.projectName}</p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={t.status} />
                  {nextLabel ? (
                    <button
                      onClick={() => onAdvance(t)}
                      disabled={saving}
                      className="rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                    >
                      {saving ? "Saving…" : nextLabel}
                    </button>
                  ) : (
                    <span className="px-3 py-1.5 text-sm text-slate-300">✓</span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function ClientView({
  tasks,
  clients,
  selected,
  onSelect,
}: {
  tasks: Task[];
  clients: string[];
  selected: string;
  onSelect: (v: string) => void;
}) {
  const theirs = tasks.filter((t) => t.clientId === selected);

  // Group into projects, counting tasks per status.
  const projects = useMemo(() => {
    const map = new Map<
      string,
      { name: string; total: number; counts: Record<TaskStatus, number> }
    >();
    for (const t of theirs) {
      let p = map.get(t.projectId);
      if (!p) {
        p = {
          name: t.projectName,
          total: 0,
          counts: { pending: 0, in_progress: 0, done: 0 },
        };
        map.set(t.projectId, p);
      }
      p.total += 1;
      p.counts[t.status] += 1;
    }
    return Array.from(map.values());
  }, [theirs]);

  return (
    <section className="mt-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Project progress · read-only
        </h2>
        <Selector
          label="Client"
          value={selected}
          options={clients}
          onChange={onSelect}
        />
      </div>

      {projects.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-slate-400">
          No projects for {selected}.
        </p>
      ) : (
        <div className="space-y-4">
          {projects.map((p) => {
            const pct = p.total ? Math.round((p.counts.done / p.total) * 100) : 0;
            return (
              <div
                key={p.name}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-ink">{p.name}</h3>
                  <span className="text-sm text-slate-500">
                    {p.counts.done}/{p.total} done · {pct}%
                  </span>
                </div>
                <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-accent transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="mt-4 flex gap-6">
                  {TASK_STATUSES.map((s) => (
                    <div key={s} className="text-sm">
                      <span className="text-lg font-semibold text-ink tabular-nums">
                        {p.counts[s]}
                      </span>{" "}
                      <span className="text-slate-500">{STATUS_LABEL[s]}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
