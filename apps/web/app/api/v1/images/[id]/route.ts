import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { db } from "@ogkit/db";
import { workspaceApiKeys, generatedImages } from "@ogkit/db";
import { eq, and } from "@ogkit/db";

async function authenticate(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!token) return null;

  const keyHash = crypto.createHash("sha256").update(token).digest("hex");
  const apiKey = await (db as any).query.workspaceApiKeys.findFirst({
    where: eq(workspaceApiKeys.keyHash, keyHash),
  });
  return apiKey ?? null;
}

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const apiKey = await authenticate(req);
  if (!apiKey) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const image = await (db as any).query.generatedImages.findFirst({
    where: and(
      eq(generatedImages.id, params.id),
      eq(generatedImages.workspaceId, apiKey.workspaceId)
    ),
  });

  if (!image) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({ image });
}
