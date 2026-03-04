/**
 * OGKit Integration Tests
 *
 * These tests verify the core API contracts using mocked database and queue layers.
 * They exercise the actual route handlers (Zod validation, auth, business logic)
 * without requiring a running database or Redis.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

// ---------------------------------------------------------------------------
// Mocks — set up BEFORE any route imports
// ---------------------------------------------------------------------------

// Mock DB
const mockDb = {
  query: {
    workspaceApiKeys: { findFirst: vi.fn() },
    workspaces: { findFirst: vi.fn() },
    templates: { findFirst: vi.fn(), findMany: vi.fn() },
    generatedImages: { findFirst: vi.fn() },
    subscriptions: { findFirst: vi.fn() },
  },
  insert: vi.fn().mockReturnValue({ values: vi.fn().mockResolvedValue(undefined) }),
  update: vi.fn().mockReturnValue({
    set: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) }),
  }),
  delete: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) }),
};

vi.mock("@ogkit/db", () => ({
  db: mockDb,
  generatedImages: { id: "id", workspaceId: "workspace_id", status: "status", createdAt: "created_at" },
  templates: { id: "id", workspaceId: "workspace_id", createdAt: "created_at" },
  workspaces: { id: "id", userId: "user_id", plan: "plan", imagesThisMonth: "images_this_month" },
  workspaceApiKeys: { id: "id", keyHash: "key_hash", workspaceId: "workspace_id" },
  subscriptions: { workspaceId: "workspace_id", stripeCustomerId: "stripe_customer_id" },
  webhookEndpoints: { id: "id", workspaceId: "workspace_id", isActive: "is_active" },
  users: { id: "id", email: "email" },
  eq: vi.fn((a: unknown, b: unknown) => ({ op: "eq", a, b })),
  and: vi.fn((...args: unknown[]) => ({ op: "and", args })),
  desc: vi.fn((col: unknown) => ({ op: "desc", col })),
  sql: vi.fn(),
  gte: vi.fn(),
}));

vi.mock("@/lib/queue", () => ({
  getRenderQueue: vi.fn(() => ({
    add: vi.fn().mockResolvedValue(undefined),
  })),
}));

vi.mock("@/lib/auth", () => ({
  auth: vi.fn(),
}));

vi.mock("@/lib/stripe", () => ({
  PLAN_LIMITS: {
    free: { imagesPerMonth: 100, templates: 5 },
    pro: { imagesPerMonth: -1, templates: 50 },
    business: { imagesPerMonth: -1, templates: -1 },
  },
  PLAN_PRICES: { pro: "price_pro", business: "price_business" },
  getStripe: vi.fn(),
}));

// Rate limiter — always allow unless we override
vi.mock("@/lib/rate-limit", () => ({
  rateLimit: vi.fn(() => true),
}));

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
import crypto from "node:crypto";

const API_KEY_RAW = "ok_live_" + crypto.randomBytes(24).toString("hex");
const API_KEY_HASH = crypto.createHash("sha256").update(API_KEY_RAW).digest("hex");

function makeRequest(url: string, init?: RequestInit) {
  return new Request(`http://localhost:3000${url}`, init);
}

function jsonReq(url: string, body: unknown, headers?: Record<string, string>) {
  return new Request(`http://localhost:3000${url}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

// ---------------------------------------------------------------------------
// 1. API key → generate OG image → returns 202 with id
// ---------------------------------------------------------------------------
describe("POST /api/v1/generate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 202 with image id on valid request", async () => {
    const { POST } = await import("@/app/api/v1/generate/route");

    mockDb.query.workspaceApiKeys.findFirst.mockResolvedValue({
      id: "key-1",
      workspaceId: "ws-1",
      keyHash: API_KEY_HASH,
    });
    mockDb.query.workspaces.findFirst.mockResolvedValue({
      id: "ws-1",
      plan: "pro",
      imagesThisMonth: 0,
    });
    mockDb.query.templates.findFirst.mockResolvedValue({
      id: "tpl-1",
      workspaceId: "ws-1",
      htmlSource: "<h1>{{title}}</h1>",
      width: 1200,
      height: 630,
    });
    mockDb.insert.mockReturnValue({ values: vi.fn().mockResolvedValue(undefined) });
    mockDb.update.mockReturnValue({
      set: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) }),
    });

    const req = jsonReq(
      "/api/v1/generate",
      { template_id: "550e8400-e29b-41d4-a716-446655440000", variables: { title: "Hello" } },
      { Authorization: `Bearer ${API_KEY_RAW}` }
    );

    const res = await POST(req as any);
    expect(res.status).toBe(202);
    const json = await res.json();
    expect(json).toHaveProperty("id");
    expect(json.status).toBe("pending");
  });

  it("returns 401 without auth", async () => {
    const { POST } = await import("@/app/api/v1/generate/route");
    const req = jsonReq("/api/v1/generate", { template_id: "test" });
    const res = await POST(req as any);
    expect(res.status).toBe(401);
  });

  it("returns 401 with invalid API key", async () => {
    const { POST } = await import("@/app/api/v1/generate/route");
    mockDb.query.workspaceApiKeys.findFirst.mockResolvedValue(null);

    const req = jsonReq(
      "/api/v1/generate",
      { template_id: "test" },
      { Authorization: "Bearer invalid_key" }
    );
    const res = await POST(req as any);
    expect(res.status).toBe(401);
  });

  it("returns 400 for invalid webhook_url (private IP / SSRF)", async () => {
    const { POST } = await import("@/app/api/v1/generate/route");

    mockDb.query.workspaceApiKeys.findFirst.mockResolvedValue({
      id: "key-1",
      workspaceId: "ws-1",
      keyHash: API_KEY_HASH,
    });
    mockDb.query.workspaces.findFirst.mockResolvedValue({
      id: "ws-1",
      plan: "pro",
      imagesThisMonth: 0,
    });

    const req = jsonReq(
      "/api/v1/generate",
      {
        template_id: "550e8400-e29b-41d4-a716-446655440000",
        variables: {},
        webhook_url: "http://169.254.169.254/latest/meta-data/",
      },
      { Authorization: `Bearer ${API_KEY_RAW}` }
    );

    const res = await POST(req as any);
    expect(res.status).toBe(400);
  });
});

// ---------------------------------------------------------------------------
// 2. Free plan limit enforcement → 403 when quota exceeded
// ---------------------------------------------------------------------------
describe("Free plan quota enforcement", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 403 when monthly quota exceeded on free plan", async () => {
    const { POST } = await import("@/app/api/v1/generate/route");

    mockDb.query.workspaceApiKeys.findFirst.mockResolvedValue({
      id: "key-1",
      workspaceId: "ws-1",
      keyHash: API_KEY_HASH,
    });
    mockDb.query.workspaces.findFirst.mockResolvedValue({
      id: "ws-1",
      plan: "free",
      imagesThisMonth: 100, // at limit
    });

    const req = jsonReq(
      "/api/v1/generate",
      { template_id: "550e8400-e29b-41d4-a716-446655440000", variables: {} },
      { Authorization: `Bearer ${API_KEY_RAW}` }
    );

    const res = await POST(req as any);
    expect(res.status).toBe(403);
    const json = await res.json();
    expect(json.error).toMatch(/quota/i);
  });

  it("returns 429 when rate limit exceeded", async () => {
    const { rateLimit } = await import("@/lib/rate-limit");
    (rateLimit as ReturnType<typeof vi.fn>).mockReturnValue(false);

    const { POST } = await import("@/app/api/v1/generate/route");

    mockDb.query.workspaceApiKeys.findFirst.mockResolvedValue({
      id: "key-1",
      workspaceId: "ws-1",
      keyHash: API_KEY_HASH,
    });

    const req = jsonReq(
      "/api/v1/generate",
      { template_id: "550e8400-e29b-41d4-a716-446655440000", variables: {} },
      { Authorization: `Bearer ${API_KEY_RAW}` }
    );

    const res = await POST(req as any);
    expect(res.status).toBe(429);

    // Reset for other tests
    (rateLimit as ReturnType<typeof vi.fn>).mockReturnValue(true);
  });
});

// ---------------------------------------------------------------------------
// 3. Template CRUD (create / update / delete)
// ---------------------------------------------------------------------------
describe("Template CRUD", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    const authModule = await import("@/lib/auth");
    (authModule.auth as ReturnType<typeof vi.fn>).mockResolvedValue({
      user: { id: "user-1", email: "test@test.com" },
    });
  });

  it("POST /api/templates — creates template (201)", async () => {
    const { POST } = await import("@/app/api/templates/route");

    mockDb.query.workspaces.findFirst.mockResolvedValue({ id: "ws-1", plan: "free" });
    mockDb.query.templates.findMany.mockResolvedValue([]); // 0 existing
    mockDb.insert.mockReturnValue({ values: vi.fn().mockResolvedValue(undefined) });
    mockDb.query.templates.findFirst.mockResolvedValue({
      id: "tpl-new",
      name: "Blog OG",
      workspaceId: "ws-1",
    });

    const req = jsonReq("/api/templates", {
      name: "Blog OG",
      htmlSource: "<h1>{{title}}</h1><p>{{description}}</p>",
      width: 1200,
      height: 630,
    });

    const res = await POST(req as any);
    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.template).toHaveProperty("id");
  });

  it("POST /api/templates — rejects when plan limit reached (403)", async () => {
    const { POST } = await import("@/app/api/templates/route");

    mockDb.query.workspaces.findFirst.mockResolvedValue({ id: "ws-1", plan: "free" });
    mockDb.query.templates.findMany.mockResolvedValue(
      Array(5).fill({ id: "t", workspaceId: "ws-1" })
    ); // 5 = free limit

    const req = jsonReq("/api/templates", {
      name: "Another",
      htmlSource: "<div>test</div>",
    });

    const res = await POST(req as any);
    expect(res.status).toBe(403);
  });

  it("PATCH /api/templates/:id — updates template", async () => {
    const { PATCH } = await import("@/app/api/templates/[id]/route");

    mockDb.query.workspaces.findFirst.mockResolvedValue({ id: "ws-1", plan: "free" });
    mockDb.query.templates.findFirst
      .mockResolvedValueOnce({ id: "tpl-1", workspaceId: "ws-1", name: "Old" })
      .mockResolvedValueOnce({ id: "tpl-1", workspaceId: "ws-1", name: "New Name" });
    mockDb.update.mockReturnValue({
      set: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) }),
    });

    const req = new Request("http://localhost:3000/api/templates/tpl-1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "New Name" }),
    });

    const res = await PATCH(req as any, { params: { id: "tpl-1" } });
    expect(res.status).toBe(200);
  });

  it("DELETE /api/templates/:id — deletes template", async () => {
    const { DELETE } = await import("@/app/api/templates/[id]/route");

    mockDb.query.workspaces.findFirst.mockResolvedValue({ id: "ws-1", plan: "free" });
    mockDb.query.templates.findFirst.mockResolvedValue({ id: "tpl-1", workspaceId: "ws-1" });
    mockDb.delete.mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) });

    const req = new Request("http://localhost:3000/api/templates/tpl-1", { method: "DELETE" });
    const res = await DELETE(req as any, { params: { id: "tpl-1" } });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
  });

  it("GET /api/templates/:id — 404 for wrong workspace", async () => {
    const { GET } = await import("@/app/api/templates/[id]/route");

    mockDb.query.workspaces.findFirst.mockResolvedValue({ id: "ws-1", plan: "free" });
    mockDb.query.templates.findFirst.mockResolvedValue(null); // not found — different workspace

    const req = makeRequest("/api/templates/nonexistent");
    const res = await GET(req as any, { params: { id: "nonexistent" } });
    expect(res.status).toBe(404);
  });
});

// ---------------------------------------------------------------------------
// 4. Stripe upgrade → quota increased
// ---------------------------------------------------------------------------
describe("Stripe checkout + webhook", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("POST /api/stripe/webhook — upgrades plan on checkout.session.completed", async () => {
    const { getStripe } = await import("@/lib/stripe");

    const mockStripeEvent = {
      type: "checkout.session.completed",
      data: {
        object: {
          metadata: { workspaceId: "ws-1", plan: "pro" },
          customer: "cus_123",
          subscription: "sub_456",
        },
      },
    };

    (getStripe as ReturnType<typeof vi.fn>).mockReturnValue({
      webhooks: {
        constructEvent: vi.fn().mockReturnValue(mockStripeEvent),
      },
    });

    mockDb.query.subscriptions.findFirst.mockResolvedValue({
      id: "sub-1",
      workspaceId: "ws-1",
      plan: "free",
    });
    mockDb.update.mockReturnValue({
      set: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) }),
    });

    const { POST } = await import("@/app/api/stripe/webhook/route");

    const req = new Request("http://localhost:3000/api/stripe/webhook", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "stripe-signature": "sig_test",
      },
      body: JSON.stringify(mockStripeEvent),
    });

    const res = await POST(req as any);
    expect(res.status).toBe(200);

    // Verify workspace plan was updated
    expect(mockDb.update).toHaveBeenCalled();
  });

  it("POST /api/stripe/webhook — rejects invalid plan in metadata", async () => {
    const { getStripe } = await import("@/lib/stripe");

    const mockStripeEvent = {
      type: "checkout.session.completed",
      data: {
        object: {
          metadata: { workspaceId: "ws-1", plan: "enterprise_hack" },
          customer: "cus_123",
          subscription: "sub_456",
        },
      },
    };

    (getStripe as ReturnType<typeof vi.fn>).mockReturnValue({
      webhooks: {
        constructEvent: vi.fn().mockReturnValue(mockStripeEvent),
      },
    });

    const { POST } = await import("@/app/api/stripe/webhook/route");

    // Reset mock to track calls
    mockDb.update.mockClear();

    const req = new Request("http://localhost:3000/api/stripe/webhook", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "stripe-signature": "sig_test",
      },
      body: JSON.stringify(mockStripeEvent),
    });

    const res = await POST(req as any);
    expect(res.status).toBe(200); // webhook always returns 200

    // The plan update should NOT have been called because "enterprise_hack" is invalid
    expect(mockDb.update).not.toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------------------
// 5. Unknown template ID → 404
// ---------------------------------------------------------------------------
describe("Unknown template ID", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 404 for unknown template in generate endpoint", async () => {
    const { POST } = await import("@/app/api/v1/generate/route");

    mockDb.query.workspaceApiKeys.findFirst.mockResolvedValue({
      id: "key-1",
      workspaceId: "ws-1",
      keyHash: API_KEY_HASH,
    });
    mockDb.query.workspaces.findFirst.mockResolvedValue({
      id: "ws-1",
      plan: "pro",
      imagesThisMonth: 0,
    });
    mockDb.query.templates.findFirst.mockResolvedValue(null); // not found

    const req = jsonReq(
      "/api/v1/generate",
      { template_id: "550e8400-e29b-41d4-a716-446655440000", variables: {} },
      { Authorization: `Bearer ${API_KEY_RAW}` }
    );

    const res = await POST(req as any);
    expect(res.status).toBe(404);
    const json = await res.json();
    expect(json.error).toMatch(/not found/i);
  });
});

// ---------------------------------------------------------------------------
// 6. SSRF protection validation
// ---------------------------------------------------------------------------
describe("URL validation (SSRF protection)", () => {
  it("blocks private IPs in webhook URLs", async () => {
    const { isPublicUrl } = await import("@/lib/url-validation");

    expect(isPublicUrl("http://127.0.0.1/admin")).toBe(false);
    expect(isPublicUrl("http://10.0.0.1/internal")).toBe(false);
    expect(isPublicUrl("http://172.16.0.1/secret")).toBe(false);
    expect(isPublicUrl("http://192.168.1.1/router")).toBe(false);
    expect(isPublicUrl("http://169.254.169.254/latest/meta-data/")).toBe(false);
    expect(isPublicUrl("http://localhost:3000/admin")).toBe(false);
    expect(isPublicUrl("http://0.0.0.0/")).toBe(false);
    expect(isPublicUrl("ftp://example.com/file")).toBe(false);
  });

  it("allows public URLs", async () => {
    const { isPublicUrl } = await import("@/lib/url-validation");

    expect(isPublicUrl("https://webhook.site/test")).toBe(true);
    expect(isPublicUrl("https://example.com/callback")).toBe(true);
    expect(isPublicUrl("http://api.myapp.com/webhook")).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// 7. Signup rate limiting
// ---------------------------------------------------------------------------
describe("Signup rate limiting", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 429 when signup rate limit exceeded", async () => {
    const { rateLimit } = await import("@/lib/rate-limit");
    (rateLimit as ReturnType<typeof vi.fn>).mockReturnValue(false);

    const { POST } = await import("@/app/api/auth/signup/route");

    const req = jsonReq("/api/auth/signup", {
      name: "Test",
      email: "test@test.com",
      password: "password123",
    });

    const res = await POST(req as any);
    expect(res.status).toBe(429);

    // Reset
    (rateLimit as ReturnType<typeof vi.fn>).mockReturnValue(true);
  });
});
