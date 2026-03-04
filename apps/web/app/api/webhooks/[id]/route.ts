import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@ogkit/db";
import { webhookEndpoints, workspaces } from "@ogkit/db";
import { eq, and } from "@ogkit/db";

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const workspace = await (db as any).query.workspaces.findFirst({
    where: eq(workspaces.userId, session.user.id),
  });
  if (!workspace) return NextResponse.json({ error: "No workspace" }, { status: 404 });

  const hook = await (db as any).query.webhookEndpoints.findFirst({
    where: and(
      eq(webhookEndpoints.id, params.id),
      eq(webhookEndpoints.workspaceId, workspace.id)
    ),
  });
  if (!hook) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await (db as any)
    .delete(webhookEndpoints)
    .where(and(eq(webhookEndpoints.id, params.id), eq(webhookEndpoints.workspaceId, workspace.id)));

  return NextResponse.json({ success: true });
}
