import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { auth } from "@/lib/auth";
import { db } from "@ogkit/db";
import { webhookEndpoints, workspaces } from "@ogkit/db";
import { eq } from "@ogkit/db";
import { z } from "zod";
import { isPublicUrl } from "@/lib/url-validation";

const ALLOWED_EVENTS = ["image.done", "image.failed"] as const;

const createSchema = z.object({
  url: z
    .string()
    .url()
    .refine((u) => isPublicUrl(u), { message: "Webhook URL must be a public URL" }),
  events: z
    .array(z.enum(ALLOWED_EVENTS))
    .default(["image.done", "image.failed"]),
});

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const workspace = await (db as any).query.workspaces.findFirst({
    where: eq(workspaces.userId, session.user.id),
  });
  if (!workspace) return NextResponse.json({ error: "No workspace" }, { status: 404 });

  const webhooks = await (db as any).query.webhookEndpoints.findMany({
    where: eq(webhookEndpoints.workspaceId, workspace.id),
  });

  return NextResponse.json({ webhooks });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const workspace = await (db as any).query.workspaces.findFirst({
    where: eq(workspaces.userId, session.user.id),
  });
  if (!workspace) return NextResponse.json({ error: "No workspace" }, { status: 404 });

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });

  const secret = "whsec_" + crypto.randomBytes(24).toString("hex");
  const id = crypto.randomUUID();

  await (db as any).insert(webhookEndpoints).values({
    id,
    workspaceId: workspace.id,
    url: parsed.data.url,
    secret,
    events: parsed.data.events,
    isActive: true,
  });

  return NextResponse.json({ id, secret, url: parsed.data.url, events: parsed.data.events }, { status: 201 });
}
