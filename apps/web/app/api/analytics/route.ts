import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@ogkit/db";
import { generatedImages, workspaces } from "@ogkit/db";
import { eq, sql, gte } from "@ogkit/db";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const workspace = await (db as any).query.workspaces.findFirst({
    where: eq(workspaces.userId, session.user.id),
  });
  if (!workspace) return NextResponse.json({ error: "No workspace" }, { status: 404 });

  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const [totalResult] = await (db as any)
    .select({ count: sql<number>`count(*)` })
    .from(generatedImages)
    .where(eq(generatedImages.workspaceId, workspace.id));

  const [monthResult] = await (db as any)
    .select({ count: sql<number>`count(*)` })
    .from(generatedImages)
    .where(
      sql`${generatedImages.workspaceId} = ${workspace.id} AND ${generatedImages.createdAt} >= ${startOfMonth}`
    );

  const [avgResult] = await (db as any)
    .select({ avg: sql<number>`avg(${generatedImages.renderMs})` })
    .from(generatedImages)
    .where(
      sql`${generatedImages.workspaceId} = ${workspace.id} AND ${generatedImages.status} = 'done'`
    );

  return NextResponse.json({
    totalImages: Number(totalResult?.count ?? 0),
    thisMonth: Number(monthResult?.count ?? 0),
    avgRenderMs: avgResult?.avg ? Math.round(Number(avgResult.avg)) : null,
    plan: workspace.plan,
    imagesThisMonth: workspace.imagesThisMonth,
  });
}
