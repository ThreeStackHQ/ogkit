import { NextRequest, NextResponse } from "next/server";
import { db } from "@ogkit/db";
import { workspaces, subscriptions } from "@ogkit/db";
import { eq } from "@ogkit/db";
import { getStripe } from "@/lib/stripe";
import type Stripe from "stripe";

export async function POST(req: NextRequest) {
  const stripe = getStripe();
  const body = await req.text();
  const sig = req.headers.get("stripe-signature");

  if (!sig) return NextResponse.json({ error: "No signature" }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch (err) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const session = event.data.object as any;

  const VALID_PLANS = ["pro", "business"] as const;

  switch (event.type) {
    case "checkout.session.completed": {
      const { workspaceId, plan } = session.metadata ?? {};
      if (!workspaceId || !plan) break;
      if (!(VALID_PLANS as readonly string[]).includes(plan)) break;

      const stripeCustomerId = session.customer as string;
      const stripeSubscriptionId = session.subscription as string;

      await (db as any)
        .update(workspaces)
        .set({ plan })
        .where(eq(workspaces.id, workspaceId));

      const existing = await (db as any).query.subscriptions.findFirst({
        where: eq(subscriptions.workspaceId, workspaceId),
      });
      if (existing) {
        await (db as any)
          .update(subscriptions)
          .set({ plan, status: "active", stripeCustomerId, stripeSubscriptionId, updatedAt: new Date() })
          .where(eq(subscriptions.workspaceId, workspaceId));
      } else {
        const crypto = await import("node:crypto");
        await (db as any).insert(subscriptions).values({
          id: crypto.randomUUID(),
          workspaceId,
          plan,
          status: "active",
          stripeCustomerId,
          stripeSubscriptionId,
        });
      }
      break;
    }
    case "customer.subscription.updated": {
      const sub = session as Stripe.Subscription;
      const stripeCustomerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;

      const status = sub.status as any;
      await (db as any)
        .update(subscriptions)
        .set({ status, currentPeriodEnd: new Date(sub.current_period_end * 1000), updatedAt: new Date() })
        .where(eq(subscriptions.stripeCustomerId, stripeCustomerId));
      break;
    }
    case "customer.subscription.deleted": {
      const sub = session as Stripe.Subscription;
      const stripeCustomerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;

      const existing = await (db as any).query.subscriptions.findFirst({
        where: eq(subscriptions.stripeCustomerId, stripeCustomerId),
      });
      if (existing) {
        await (db as any)
          .update(subscriptions)
          .set({ status: "canceled", plan: "free", updatedAt: new Date() })
          .where(eq(subscriptions.stripeCustomerId, stripeCustomerId));
        await (db as any)
          .update(workspaces)
          .set({ plan: "free" })
          .where(eq(workspaces.id, existing.workspaceId));
      }
      break;
    }
  }

  return NextResponse.json({ received: true });
}
