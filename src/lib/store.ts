import fs from "node:fs";
import path from "node:path";
import { Model, RawModel, RawTask, Task, TaskStatus, TASK_STATUSES } from "./types";
import { normalizeModels, normalizeTasks } from "./normalize";

// A tiny in-memory backend, seeded from the JSON files in /data.
//
// Why in-memory: the brief asks for a backend that serves the data and saves
// an annotator's status change — not a particular database. Keeping the store
// behind this module means the read/write surface (getModels / getTasks /
// advanceTaskStatus) is the only thing the API routes touch, so swapping in
// Mongo or Postgres later is a one-file change. Status edits live for the
// lifetime of the server process.

const DATA_DIR = path.join(process.cwd(), "data");

function readJSON<T>(file: string): T {
  const raw = fs.readFileSync(path.join(DATA_DIR, file), "utf-8");
  return JSON.parse(raw) as T;
}

// Use a global so the singleton survives hot-reloads in dev (Next reloads
// modules but keeps the global object).
declare global {
  // eslint-disable-next-line no-var
  var __saytica_store: { models: Model[]; tasks: Task[] } | undefined;
}

function load() {
  const models = normalizeModels(readJSON<RawModel[]>("models.json"));
  const tasks = normalizeTasks(readJSON<RawTask[]>("tasks.json"));
  return { models, tasks };
}

function store() {
  if (!global.__saytica_store) {
    global.__saytica_store = load();
  }
  return global.__saytica_store;
}

export function getModels(): Model[] {
  return store().models;
}

export function getTasks(): Task[] {
  return store().tasks;
}

// The single legal transition the annotator can make: move one step forward.
const NEXT: Record<TaskStatus, TaskStatus | null> = {
  pending: "in_progress",
  in_progress: "done",
  done: null,
};

export type AdvanceResult =
  | { ok: true; task: Task }
  | { ok: false; reason: "not_found" | "already_done" | "bad_status" };

// Move a task forward. If `to` is given it is validated against the allowed
// next step; otherwise the task simply advances by one.
export function advanceTaskStatus(id: string, to?: string): AdvanceResult {
  const task = store().tasks.find((t) => t.id === id);
  if (!task) return { ok: false, reason: "not_found" };

  const next = NEXT[task.status];
  if (next === null) return { ok: false, reason: "already_done" };

  if (to !== undefined) {
    if (!(TASK_STATUSES as readonly string[]).includes(to)) {
      return { ok: false, reason: "bad_status" };
    }
    if (to !== next) return { ok: false, reason: "bad_status" };
  }

  task.status = next;
  return { ok: true, task };
}
