import crypto from "node:crypto";
import { db } from "@ogkit/db";
import { workspaceApiKeys, workspaces } from "@ogkit/db";
import { eq } from "@ogkit/db";

export function generateApiKey(): { raw: string; hash: string; prefix: string } {
  const raw = "ok_live_" + crypto.randomBytes(24).toString("hex");
  const hash = crypto.createHash("sha256").update(raw).digest("hex");
  const prefix = raw.substring(0, 16);
  return { raw, hash, prefix };
}

export async function validateApiKey(
  bearerToken: string
): Promise<{ workspaceId: string; plan: string } | null> {
  if (!bearerToken) return null;
  const hash = crypto.createHash("sha256").update(bearerToken).digest("hex");

  const key = await (db as any).query.workspaceApiKeys.findFirst({
    where: eq(workspaceApiKeys.keyHash, hash),
    with: { workspace: true },
  });

  if (!key) return null;

  // Update last used
  await (db as any)
    .update(workspaceApiKeys)
    .set({ lastUsedAt: new Date() })
    .where(eq(workspaceApiKeys.id, key.id));

  const workspace = await (db as any).query.workspaces.findFirst({
    where: eq(workspaces.id, key.workspaceId),
  });

  return workspace ? { workspaceId: workspace.id, plan: workspace.plan } : null;
}
