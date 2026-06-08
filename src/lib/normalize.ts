import {
  Model,
  RawModel,
  RawTask,
  Task,
  TaskStatus,
  TASK_STATUSES,
} from "./types";

// The data is realistic, which means messy. Cleaning happens here, in one
// place, so every consumer sees consistent rows.

// Providers arrive with inconsistent casing ("OpenForma" vs "openforma").
// Pick one canonical spelling per provider: the variant carrying the most
// uppercase letters wins, so "OpenForma" beats "openforma" without us having
// to hard-code a list.
function canonicalProviders(raw: RawModel[]): Map<string, string> {
  const byKey = new Map<string, string>();
  for (const m of raw) {
    const display = (m.provider ?? "").trim();
    const key = display.toLowerCase();
    const upper = (s: string) => (s.match(/[A-Z]/g) ?? []).length;
    const current = byKey.get(key);
    if (current === undefined || upper(display) > upper(current)) {
      byKey.set(key, display);
    }
  }
  return byKey;
}

// Dates come either ISO (2026-05-02) or as DD/MM/YYYY (02/05/2026). Normalise
// to ISO so they sort and render consistently. Anything else -> null.
function normalizeDate(raw: string | null): string | null {
  if (!raw) return null;
  const s = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const dmy = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (dmy) {
    const [, dd, mm, yyyy] = dmy;
    return `${yyyy}-${mm}-${dd}`;
  }
  return null;
}

export function normalizeModels(raw: RawModel[]): Model[] {
  const providers = canonicalProviders(raw);
  return raw.map((m) => {
    const flags: string[] = [];
    // A latency of 9999ms reads like a placeholder/sentinel, not a real
    // measurement. Flag it rather than silently trusting it.
    if (m.latencyMs !== null && m.latencyMs >= 9999) {
      flags.push("latency looks like a placeholder");
    }
    return {
      id: m.id,
      name: m.name.trim(),
      provider: providers.get((m.provider ?? "").trim().toLowerCase()) ?? m.provider,
      accuracy: m.accuracy,
      latencyMs: m.latencyMs,
      costPer1k: m.costPer1k,
      evaluatedAt: normalizeDate(m.evaluatedAt),
      flags,
    };
  });
}

function normalizeStatus(raw: string | null): TaskStatus {
  const s = (raw ?? "").trim();
  if ((TASK_STATUSES as readonly string[]).includes(s)) return s as TaskStatus;
  // Blank / null / unknown statuses are treated as the start of the pipeline.
  return "pending";
}

export function normalizeTask(raw: RawTask): Task {
  return {
    id: raw.id,
    title: raw.title.trim(),
    projectId: raw.projectId,
    projectName: raw.projectName.trim(),
    clientId: raw.clientId,
    assignedTo: raw.assignedTo, // may be null -> unassigned
    status: normalizeStatus(raw.status),
  };
}

export function normalizeTasks(raw: RawTask[]): Task[] {
  return raw.map(normalizeTask);
}
