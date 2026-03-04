import { Worker, type Job } from "bullmq";
import { chromium } from "playwright";
import sharp from "sharp";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import crypto from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "@ogkit/db";

const {
  DATABASE_URL = "",
  REDIS_HOST = "127.0.0.1",
  REDIS_PORT = "6379",
  REDIS_PASSWORD,
  R2_ENDPOINT = "",
  R2_ACCESS_KEY_ID = "",
  R2_SECRET_ACCESS_KEY = "",
  R2_BUCKET = "",
  R2_PUBLIC_URL = "",
} = process.env;

// Lazy DB
let _db: ReturnType<typeof drizzle<typeof schema>> | null = null;
function getDb() {
  if (!_db) {
    const sql = neon(DATABASE_URL);
    _db = drizzle(sql, { schema });
  }
  return _db;
}

// R2 client
const s3 = new S3Client({
  region: "auto",
  endpoint: R2_ENDPOINT,
  credentials: {
    accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_ACCESS_KEY,
  },
});

function injectVariables(html: string, variables: Record<string, string>): string {
  return html.replace(/\{\{(\w+)\}\}/g, (_, key) => variables[key] ?? "");
}

async function fireWebhook(url: string, secret: string, payload: unknown) {
  const body = JSON.stringify(payload);
  const sig = crypto
    .createHmac("sha256", secret)
    .update(body)
    .digest("hex");

  try {
    await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-OGKit-Signature": `sha256=${sig}`,
      },
      body,
    });
  } catch (err) {
    console.error("Webhook delivery failed:", err);
  }
}

interface RenderJob {
  imageId: string;
  workspaceId: string;
  htmlSource: string;
  variables: Record<string, string>;
  width: number;
  height: number;
  webhookUrl: string | null;
}

const worker = new Worker<RenderJob>(
  "og-render",
  async (job: Job<RenderJob>) => {
    const { imageId, workspaceId, htmlSource, variables, width, height, webhookUrl } = job.data;
    const db = getDb();
    const startMs = Date.now();

    // Update status to processing
    await (db as any)
      .update(schema.generatedImages)
      .set({ status: "processing" })
      .where(schema.eq(schema.generatedImages.id, imageId));

    let cdnUrl: string | null = null;

    try {
      const html = injectVariables(htmlSource, variables);

      // Playwright render
      const browser = await chromium.launch({
        args: [
          "--no-sandbox",
          "--disable-gpu",
          "--disable-dev-shm-usage",
          "--disable-extensions",
          "--disable-background-networking",
        ],
      });
      const page = await browser.newPage();
      await page.setViewportSize({ width, height });
      // Block outbound network requests from user HTML templates
      await page.route("**/*", (route) => {
        const url = route.request().url();
        if (url.startsWith("data:") || url === "about:blank") {
          return route.continue();
        }
        return route.abort("blockedbyclient");
      });
      await page.setContent(html, { waitUntil: "load", timeout: 15_000 });
      const pngBuffer = await page.screenshot({ type: "png", clip: { x: 0, y: 0, width, height } });
      await browser.close();

      // Sharp: convert to WebP
      const webpBuffer = await sharp(pngBuffer).webp({ quality: 85 }).toBuffer();

      // Upload to R2
      const key = `og/${workspaceId}/${imageId}.webp`;
      await s3.send(
        new PutObjectCommand({
          Bucket: R2_BUCKET,
          Key: key,
          Body: webpBuffer,
          ContentType: "image/webp",
          CacheControl: "public, max-age=31536000, immutable",
        })
      );

      cdnUrl = `${R2_PUBLIC_URL}/${key}`;
      const renderMs = Date.now() - startMs;

      // Update image record
      await (db as any)
        .update(schema.generatedImages)
        .set({ cdnUrl, renderMs, status: "done" })
        .where(schema.eq(schema.generatedImages.id, imageId));

      // Increment workspace counter
      await (db as any)
        .update(schema.workspaces)
        .set({
          imagesThisMonth: schema.sql`${schema.workspaces.imagesThisMonth} + 1`,
        })
        .where(schema.eq(schema.workspaces.id, workspaceId));

      // Fire workspace webhooks
      const hooks = await (db as any).query.webhookEndpoints.findMany({
        where: schema.and(
          schema.eq(schema.webhookEndpoints.workspaceId, workspaceId),
          schema.eq(schema.webhookEndpoints.isActive, true)
        ),
      });

      const payload = { event: "image.done", imageId, cdnUrl, renderMs };
      for (const hook of hooks) {
        if (hook.events?.includes("image.done")) {
          await fireWebhook(hook.url, hook.secret, payload);
        }
      }

      // One-time webhookUrl — use a proper HMAC secret derived from imageId + workspace
      if (webhookUrl) {
        const oneTimeSecret = crypto
          .createHash("sha256")
          .update(`${workspaceId}:${imageId}`)
          .digest("hex");
        await fireWebhook(webhookUrl, oneTimeSecret, payload);
      }

      console.log(`✅ Rendered image ${imageId} in ${renderMs}ms → ${cdnUrl}`);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      await (db as any)
        .update(schema.generatedImages)
        .set({ status: "failed", errorMessage })
        .where(schema.eq(schema.generatedImages.id, imageId));

      // Fire failure webhooks
      const hooks = await (db as any).query.webhookEndpoints.findMany({
        where: schema.and(
          schema.eq(schema.webhookEndpoints.workspaceId, workspaceId),
          schema.eq(schema.webhookEndpoints.isActive, true)
        ),
      });

      const payload = { event: "image.failed", imageId, error: errorMessage };
      for (const hook of hooks) {
        if (hook.events?.includes("image.failed")) {
          await fireWebhook(hook.url, hook.secret, payload);
        }
      }

      throw err;
    }
  },
  {
    connection: {
      host: REDIS_HOST,
      port: parseInt(REDIS_PORT),
      password: REDIS_PASSWORD,
    },
    concurrency: 3,
  }
);

worker.on("completed", (job) => {
  console.log(`Job ${job.id} completed`);
});

worker.on("failed", (job, err) => {
  console.error(`Job ${job?.id} failed:`, err.message);
});

console.log("🎨 OGKit Renderer worker started");
