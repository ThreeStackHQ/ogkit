import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { z } from "zod";
import { db } from "@ogkit/db";
import { templates, workspaces } from "@ogkit/db";
import { eq, and } from "@ogkit/db";

function extractVariables(html: string): string[] {
  const matches = html.matchAll(/\{\{(\w+)\}\}/g);
  const vars = new Set<string>();
  for (const m of matches) vars.add(m[1]);
  return Array.from(vars);
}

async function getWorkspaceForUser(userId: string) {
  return (db as any).query.workspaces.findFirst({
    where: eq(workspaces.userId, userId),
  });
}

async function getTemplate(id: string, workspaceId: string) {
  return (db as any).query.templates.findFirst({
    where: and(eq(templates.id, id), eq(templates.workspaceId, workspaceId)),
  });
}

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const workspace = await getWorkspaceForUser(session.user.id);
  if (!workspace) return NextResponse.json({ error: "No workspace" }, { status: 404 });

  const template = await getTemplate(params.id, workspace.id);
  if (!template) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({ template });
}

const MAX_HTML_SIZE = 512_000; // 512 KB

const updateSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  htmlSource: z.string().min(1).max(MAX_HTML_SIZE).optional(),
  thumbnailUrl: z.string().url().nullable().optional(),
  width: z.number().int().min(1).max(4096).optional(),
  height: z.number().int().min(1).max(4096).optional(),
  isPublic: z.boolean().optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const workspace = await getWorkspaceForUser(session.user.id);
  if (!workspace) return NextResponse.json({ error: "No workspace" }, { status: 404 });

  const template = await getTemplate(params.id, workspace.id);
  if (!template) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });

  const updates: Record<string, unknown> = { updatedAt: new Date() };
  if (parsed.data.name !== undefined) updates.name = parsed.data.name;
  if (parsed.data.htmlSource !== undefined) {
    updates.htmlSource = parsed.data.htmlSource;
    updates.variables = extractVariables(parsed.data.htmlSource);
  }
  if (parsed.data.thumbnailUrl !== undefined) updates.thumbnailUrl = parsed.data.thumbnailUrl;
  if (parsed.data.width !== undefined) updates.width = parsed.data.width;
  if (parsed.data.height !== undefined) updates.height = parsed.data.height;
  if (parsed.data.isPublic !== undefined) updates.isPublic = parsed.data.isPublic;

  await (db as any)
    .update(templates)
    .set(updates)
    .where(and(eq(templates.id, params.id), eq(templates.workspaceId, workspace.id)));

  const updated = await getTemplate(params.id, workspace.id);
  return NextResponse.json({ template: updated });
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const workspace = await getWorkspaceForUser(session.user.id);
  if (!workspace) return NextResponse.json({ error: "No workspace" }, { status: 404 });

  const template = await getTemplate(params.id, workspace.id);
  if (!template) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await (db as any)
    .delete(templates)
    .where(and(eq(templates.id, params.id), eq(templates.workspaceId, workspace.id)));

  return NextResponse.json({ success: true });
}
