import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@ogkit/db";
import { workspaces, subscriptions } from "@ogkit/db";
import { eq } from "@ogkit/db";
import { getStripe, PLAN_PRICES } from "@/lib/stripe";
import { z } from "zod";

const schema = z.object({
  plan: z.enum(["pro", "business"]),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid plan" }, { status: 400 });

  const workspace = await (db as any).query.workspaces.findFirst({
    where: eq(workspaces.userId, session.user.id),
  });
  if (!workspace) return NextResponse.json({ error: "No workspace" }, { status: 404 });

  const priceId = PLAN_PRICES[parsed.data.plan];
  if (!priceId) return NextResponse.json({ error: "Price not configured" }, { status: 500 });

  const sub = await (db as any).query.subscriptions.findFirst({
    where: eq(subscriptions.workspaceId, workspace.id),
  });

  const stripe = getStripe();
  const checkoutSession = await stripe.checkout.sessions.create({
    mode: "subscription",
    payment_method_types: ["card"],
    line_items: [{ price: priceId, quantity: 1 }],
    customer: sub?.stripeCustomerId || undefined,
    metadata: { workspaceId: workspace.id, plan: parsed.data.plan },
    success_url: `${process.env.NEXTAUTH_URL}/dashboard?upgraded=true`,
    cancel_url: `${process.env.NEXTAUTH_URL}/dashboard`,
  });

  return NextResponse.json({ url: checkoutSession.url });
}
