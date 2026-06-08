import { NextRequest, NextResponse } from "next/server";
import { advanceTaskStatus } from "@/lib/store";

// Saves an annotator's status change through the backend.
// PATCH /api/tasks/:id  { "status": "in_progress" }
// The body is optional — with no status we just advance one step.
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  let to: string | undefined;
  try {
    const body = await req.json();
    if (body && typeof body.status === "string") to = body.status;
  } catch {
    // empty body is fine: advance by one
  }

  const result = advanceTaskStatus(params.id, to);
  if (result.ok) return NextResponse.json({ task: result.task });

  const code = result.reason === "not_found" ? 404 : 409;
  return NextResponse.json({ error: result.reason }, { status: code });
}
