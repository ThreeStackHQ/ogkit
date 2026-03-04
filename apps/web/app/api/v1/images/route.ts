import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { db } from "@ogkit/db";
import { workspaceApiKeys, generatedImages, workspaces } from "@ogkit/db";
import { eq, desc } from "@ogkit/db";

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

export async function GET(req: NextRequest) {
  const apiKey = await authenticate(req);
  if (!apiKey) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const page = parseInt(url.searchParams.get("page") || "1");
  const limit = Math.min(parseInt(url.searchParams.get("limit") || "20"), 100);
  const offset = (page - 1) * limit;

  const images = await (db as any).query.generatedImages.findMany({
    where: eq(generatedImages.workspaceId, apiKey.workspaceId),
    orderBy: [desc(generatedImages.createdAt)],
    limit,
    offset,
  });

  return NextResponse.json({ images, page, limit });
}
