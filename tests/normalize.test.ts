import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeModels, normalizeTask } from "../src/lib/normalize";
import type { RawModel, RawTask } from "../src/lib/types";

const rawModels: RawModel[] = [
  { id: "m1", name: "Aurora-7B", provider: "OpenForma", accuracy: 0.871, latencyMs: 240, costPer1k: 0.4, evaluatedAt: "2026-05-02" },
  { id: "m2", name: "aurora-7b-lite", provider: "openforma", accuracy: 0.871, latencyMs: 180, costPer1k: null, evaluatedAt: "2026-05-02" },
  { id: "m3", name: "Lingua-Max", provider: "Toloka", accuracy: null, latencyMs: 95, costPer1k: 1.2, evaluatedAt: "02/05/2026" },
  { id: "m4", name: "Vox-Mini", provider: "Outlier", accuracy: 0.992, latencyMs: 9999, costPer1k: 0.05, evaluatedAt: "2026-04-28" },
  { id: "m6", name: "  Polyglot-Pro ", provider: "Mercor", accuracy: 0.889, latencyMs: 420, costPer1k: 0.95, evaluatedAt: "2026-05-11" },
  { id: "m7", name: "Sonnet-Khulna", provider: "Saytica", accuracy: 0.913, latencyMs: 205, costPer1k: null, evaluatedAt: null },
];

test("provider casing is canonicalised to one spelling", () => {
  const ms = normalizeModels(rawModels);
  const aurora = ms.filter((m) => m.id === "m1" || m.id === "m2");
  assert.deepEqual(
    aurora.map((m) => m.provider),
    ["OpenForma", "OpenForma"],
  );
});

test("DD/MM/YYYY dates are converted to ISO", () => {
  const ms = normalizeModels(rawModels);
  assert.equal(ms.find((m) => m.id === "m3")!.evaluatedAt, "2026-05-02");
});

test("null metrics and dates are preserved as null", () => {
  const ms = normalizeModels(rawModels);
  const m7 = ms.find((m) => m.id === "m7")!;
  assert.equal(m7.costPer1k, null);
  assert.equal(m7.evaluatedAt, null);
  assert.equal(ms.find((m) => m.id === "m3")!.accuracy, null);
});

test("name whitespace is trimmed", () => {
  const ms = normalizeModels(rawModels);
  assert.equal(ms.find((m) => m.id === "m6")!.name, "Polyglot-Pro");
});

test("placeholder-looking latency is flagged", () => {
  const ms = normalizeModels(rawModels);
  assert.ok(ms.find((m) => m.id === "m4")!.flags.length > 0);
  assert.equal(ms.find((m) => m.id === "m1")!.flags.length, 0);
});

test("blank or null task status becomes pending", () => {
  const base: Omit<RawTask, "status"> = {
    id: "t",
    title: "x",
    projectId: "p",
    projectName: "P",
    clientId: "c",
    assignedTo: "u",
  };
  assert.equal(normalizeTask({ ...base, status: "" }).status, "pending");
  assert.equal(normalizeTask({ ...base, status: null }).status, "pending");
  assert.equal(normalizeTask({ ...base, status: "done" }).status, "done");
});

test("unassigned tasks keep a null assignedTo", () => {
  const t = normalizeTask({
    id: "t14",
    title: "Telugu OCR validation",
    projectId: "p2",
    projectName: "Project Beta",
    clientId: "c2",
    assignedTo: null,
    status: "pending",
  });
  assert.equal(t.assignedTo, null);
});
