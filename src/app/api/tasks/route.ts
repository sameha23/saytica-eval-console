import { NextRequest, NextResponse } from "next/server";
import { getTasks } from "@/lib/store";

// Screen 2's data source. Optional filters let each view ask only for what it
// needs:
//   ?assignedTo=u_annotator  -> the annotator's own tasks
//   ?clientId=c1             -> every task under a client's projects
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const assignedTo = searchParams.get("assignedTo");
  const clientId = searchParams.get("clientId");

  let tasks = getTasks();
  if (assignedTo) tasks = tasks.filter((t) => t.assignedTo === assignedTo);
  if (clientId) tasks = tasks.filter((t) => t.clientId === clientId);

  return NextResponse.json({ tasks });
}
