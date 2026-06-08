import type { TaskStatus } from "@/lib/types";

const STYLES: Record<TaskStatus, { label: string; cls: string }> = {
  pending: { label: "Pending", cls: "bg-slate-100 text-slate-600" },
  in_progress: { label: "In progress", cls: "bg-blue-100 text-blue-700" },
  done: { label: "Done", cls: "bg-emerald-100 text-emerald-700" },
};

export default function StatusBadge({ status }: { status: TaskStatus }) {
  const s = STYLES[status];
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${s.cls}`}>
      {s.label}
    </span>
  );
}

export const STATUS_LABEL: Record<TaskStatus, string> = {
  pending: "Pending",
  in_progress: "In progress",
  done: "Done",
};
