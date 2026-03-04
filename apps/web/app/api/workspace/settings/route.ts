import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@ogkit/db";
import { workspaces } from "@ogkit/db";
import { eq } from "@ogkit/db";
import { z } from "zod";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const workspace = await (db as any).query.workspaces.findFirst({
    where: eq(workspaces.userId, session.user.id),
  });
  if (!workspace) return NextResponse.json({ error: "No workspace" }, { status: 404 });

  return NextResponse.json({ workspace });
}

const updateSchema = z.object({
  name: z.string().min(1).max(200),
});

export async function PATCH(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const workspace = await (db as any).query.workspaces.findFirst({
    where: eq(workspaces.userId, session.user.id),
  });
  if (!workspace) return NextResponse.json({ error: "No workspace" }, { status: 404 });

  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });

  await (db as any)
    .update(workspaces)
    .set({ name: parsed.data.name, updatedAt: new Date() })
    .where(eq(workspaces.id, workspace.id));

  const updated = await (db as any).query.workspaces.findFirst({
    where: eq(workspaces.id, workspace.id),
  });

  return NextResponse.json({ workspace: updated });
}
