import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db, generatedImages, templates, workspaces } from "@ogkit/db";
import { eq, desc, and, sql, inArray } from "@ogkit/db";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const workspace = await (db as any).query.workspaces.findFirst({
    where: eq(workspaces.userId, session.user.id),
  });
  if (!workspace) {
    return NextResponse.json({ error: "No workspace" }, { status: 404 });
  }

  const url = new URL(req.url);
  const page = Math.max(1, parseInt(url.searchParams.get("page") ?? "1"));
  const limit = 20;
  const offset = (page - 1) * limit;
  const statusFilter = url.searchParams.get("status") ?? "";
  const search = url.searchParams.get("search") ?? "";

  // Build where clause
  const baseCondition = eq(generatedImages.workspaceId, workspace.id);
  const whereClause =
    statusFilter && statusFilter !== "all"
      ? and(baseCondition, sql`${generatedImages.status} = ${statusFilter}`)
      : baseCondition;

  interface RawImage {
    id: string;
    status: string;
    cdnUrl: string | null;
    renderMs: number | null;
    createdAt: Date;
    templateId: string | null;
  }

  const rows: RawImage[] = await (db as any).query.generatedImages.findMany({
    where: whereClause,
    orderBy: [desc(generatedImages.createdAt)],
    limit,
    offset,
  });

  // Collect template IDs
  const templateIds = [
    ...new Set(
      rows.map((r) => r.templateId).filter((id): id is string => id !== null)
    ),
  ];

  const templateMap: Record<string, string> = {};
  if (templateIds.length > 0) {
    const tmplRows: Array<{ id: string; name: string }> = await (db as any)
      .select({ id: templates.id, name: templates.name })
      .from(templates)
      .where(inArray(templates.id, templateIds));
    for (const t of tmplRows) {
      templateMap[t.id] = t.name;
    }
  }

  // Filter by search if provided (client-side post-filter on template name)
  const filtered = search
    ? rows.filter((r) => {
        const tName = r.templateId ? (templateMap[r.templateId] ?? "") : "";
        return tName.toLowerCase().includes(search.toLowerCase());
      })
    : rows;

  // Count total for pagination
  const [countResult]: Array<{ count: number }> = await (db as any)
    .select({ count: sql<number>`count(*)` })
    .from(generatedImages)
    .where(whereClause);

  const total = Number(countResult?.count ?? 0);

  const images = filtered.map((r) => ({
    id: r.id,
    status: r.status,
    cdnUrl: r.cdnUrl,
    renderMs: r.renderMs,
    createdAt: r.createdAt,
    templateName: r.templateId ? (templateMap[r.templateId] ?? null) : null,
  }));

  return NextResponse.json({
    images,
    page,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  });
}
