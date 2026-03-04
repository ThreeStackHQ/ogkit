import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { z } from "zod";
import { db } from "@ogkit/db";
import { templates, workspaces } from "@ogkit/db";
import { eq, desc } from "@ogkit/db";

const PLAN_TEMPLATE_LIMITS: Record<string, number> = {
  free: 5,
  pro: 50,
  business: -1,
};

function extractVariables(html: string): string[] {
  const matches = html.matchAll(/\{\{(\w+)\}\}/g);
  const vars = new Set<string>();
  for (const m of matches) vars.add(m[1]);
  return Array.from(vars);
}

const MAX_HTML_SIZE = 512_000; // 512 KB

const createSchema = z.object({
  name: z.string().min(1).max(200),
  htmlSource: z.string().min(1).max(MAX_HTML_SIZE),
  thumbnailUrl: z.string().url().optional(),
  width: z.number().int().min(1).max(4096).default(1200),
  height: z.number().int().min(1).max(4096).default(630),
  isPublic: z.boolean().default(false),
});

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const workspace = await (db as any).query.workspaces.findFirst({
    where: eq(workspaces.userId, session.user.id),
  });
  if (!workspace) return NextResponse.json({ error: "No workspace" }, { status: 404 });

  const list = await (db as any).query.templates.findMany({
    where: eq(templates.workspaceId, workspace.id),
    orderBy: [desc(templates.createdAt)],
  });

  return NextResponse.json({ templates: list });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const workspace = await (db as any).query.workspaces.findFirst({
    where: eq(workspaces.userId, session.user.id),
  });
  if (!workspace) return NextResponse.json({ error: "No workspace" }, { status: 404 });

  // Check plan limits
  const limit = PLAN_TEMPLATE_LIMITS[workspace.plan] ?? 5;
  if (limit !== -1) {
    const existing = await (db as any).query.templates.findMany({
      where: eq(templates.workspaceId, workspace.id),
    });
    if (existing.length >= limit) {
      return NextResponse.json(
        { error: `Template limit reached for ${workspace.plan} plan (max ${limit})` },
        { status: 403 }
      );
    }
  }

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
  }

  const { name, htmlSource, thumbnailUrl, width, height, isPublic } = parsed.data;
  const variables = extractVariables(htmlSource);
  const import_crypto = await import("node:crypto");
  const id = import_crypto.randomUUID();

  await (db as any).insert(templates).values({
    id,
    workspaceId: workspace.id,
    name,
    htmlSource,
    variables,
    thumbnailUrl: thumbnailUrl ?? null,
    width,
    height,
    isPublic,
  });

  const created = await (db as any).query.templates.findFirst({
    where: eq(templates.id, id),
  });

  return NextResponse.json({ template: created }, { status: 201 });
}
