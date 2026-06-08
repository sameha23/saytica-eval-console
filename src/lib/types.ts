// Domain types shared by the backend (API routes) and the client screens.

export type RawModel = {
  id: string;
  name: string;
  provider: string;
  accuracy: number | null;
  latencyMs: number | null;
  costPer1k: number | null;
  evaluatedAt: string | null;
};

// A model after the backend has cleaned it up. Nulls are kept on purpose —
// "not measured" is real information and the UI shows it as such.
export type Model = {
  id: string;
  name: string;
  provider: string;
  accuracy: number | null;
  latencyMs: number | null;
  costPer1k: number | null;
  evaluatedAt: string | null; // normalised to ISO (YYYY-MM-DD) or null
  flags: string[]; // data-quality notes surfaced to the reader, e.g. "suspicious latency"
};

export const TASK_STATUSES = ["pending", "in_progress", "done"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export type RawTask = {
  id: string;
  title: string;
  projectId: string;
  projectName: string;
  clientId: string;
  assignedTo: string | null;
  status: string | null;
};

export type Task = {
  id: string;
  title: string;
  projectId: string;
  projectName: string;
  clientId: string;
  assignedTo: string | null;
  status: TaskStatus;
};
