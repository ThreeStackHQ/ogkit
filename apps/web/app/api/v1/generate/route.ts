import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { z } from "zod";
import { db } from "@ogkit/db";
import { generatedImages, templates, workspaces } from "@ogkit/db";
import { eq, and } from "@ogkit/db";
import { rateLimit } from "@/lib/rate-limit";
import { PLAN_LIMITS } from "@/lib/stripe";
import { getRenderQueue } from "@/lib/queue";
import { isPublicUrl } from "@/lib/url-validation";

const schema = z.object({
  template_id: z.string().uuid(),
  variables: z.record(z.string()).default({}),
  webhook_url: z
    .string()
    .url()
    .refine((u) => isPublicUrl(u), { message: "webhook_url must be a public URL" })
    .optional(),
});

export async function POST(req: NextRequest) {
  // API key auth
  const authHeader = req.headers.get("authorization");
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const keyHash = crypto.createHash("sha256").update(token).digest("hex");
  const apiKey = await (db as any).query.workspaceApiKeys.findFirst({
    where: (wk: any) => eq(wk.keyHash, keyHash),
  });
  if (!apiKey) return NextResponse.json({ error: "Invalid API key" }, { status: 401 });

  // Rate limit 60/min per API key
  const allowed = rateLimit(`generate:${apiKey.id}`, 60, 60_000);
  if (!allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  const workspace = await (db as any).query.workspaces.findFirst({
    where: eq(workspaces.id, apiKey.workspaceId),
  });
  if (!workspace) return NextResponse.json({ error: "Workspace not found" }, { status: 404 });

  // Quota check
  const limits = PLAN_LIMITS[workspace.plan as keyof typeof PLAN_LIMITS];
  if (limits.imagesPerMonth !== -1 && workspace.imagesThisMonth >= limits.imagesPerMonth) {
    return NextResponse.json({ error: "Monthly image quota exceeded" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0]?.message ?? "Validation failed" }, { status: 400 });
  }

  const { template_id, variables, webhook_url } = parsed.data;

  // Get template (IDOR: must belong to workspace)
  const template = await (db as any).query.templates.findFirst({
    where: and(eq(templates.id, template_id), eq(templates.workspaceId, workspace.id)),
  });
  if (!template) return NextResponse.json({ error: "Template not found" }, { status: 404 });

  // Create image record
  const imageId = crypto.randomUUID();
  await (db as any).insert(generatedImages).values({
    id: imageId,
    workspaceId: workspace.id,
    templateId: template.id,
    variablesJson: variables,
    status: "pending",
  });

  // Enqueue BullMQ job
  try {
    const queue = getRenderQueue();
    await queue.add("render", {
      imageId,
      workspaceId: workspace.id,
      htmlSource: template.htmlSource,
      variables,
      width: template.width,
      height: template.height,
      webhookUrl: webhook_url ?? null,
    });
  } catch (err) {
    console.error("Queue error:", err);
    // Don't fail — image record exists, worker can retry
  }

  // Update lastUsedAt
  await (db as any)
    .update(await import("@ogkit/db").then((m) => m.workspaceApiKeys))
    .set({ lastUsedAt: new Date() })
    .where(eq(apiKey.id, apiKey.id));

  return NextResponse.json({ id: imageId, status: "pending" }, { status: 202 });
}
