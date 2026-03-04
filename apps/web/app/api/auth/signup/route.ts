import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { z } from "zod";
import { db } from "@ogkit/db";
import { users, workspaces, subscriptions, workspaceApiKeys } from "@ogkit/db";
import { eq } from "@ogkit/db";
import { rateLimit } from "@/lib/rate-limit";

const schema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email().max(255),
  password: z.string().min(8).max(128),
});

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (!rateLimit(`signup:${ip}`, 5, 15 * 60_000)) {
    return NextResponse.json({ error: "Too many signup attempts" }, { status: 429 });
  }
  try {
    const body = await req.json();
    const { name, email, password } = schema.parse(body);

    // Check existing user
    const existing = await (db as any).query.users.findFirst({
      where: eq(users.email, email),
    });
    if (existing) {
      return NextResponse.json({ error: "Email already in use" }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const userId = crypto.randomUUID();

    // Create user
    await (db as any).insert(users).values({
      id: userId,
      email,
      name,
      passwordHash,
    });

    // Create workspace
    const workspaceId = crypto.randomUUID();
    const slug = name.toLowerCase().replace(/[^a-z0-9]/g, "-") + "-" + crypto.randomBytes(4).toString("hex");
    await (db as any).insert(workspaces).values({
      id: workspaceId,
      userId,
      name: `${name}'s Workspace`,
      slug,
      plan: "free",
    });

    // Create subscription
    await (db as any).insert(subscriptions).values({
      id: crypto.randomUUID(),
      workspaceId,
      plan: "free",
      status: "active",
    });

    // Create API key
    const rawKey = "ok_live_" + crypto.randomBytes(24).toString("hex");
    const keyHash = crypto.createHash("sha256").update(rawKey).digest("hex");
    const keyPrefix = rawKey.substring(0, 16);
    await (db as any).insert(workspaceApiKeys).values({
      id: crypto.randomUUID(),
      workspaceId,
      name: "Default",
      keyHash,
      keyPrefix,
    });

    return NextResponse.json({
      success: true,
      apiKey: rawKey,
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors[0].message }, { status: 400 });
    }
    console.error(err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
