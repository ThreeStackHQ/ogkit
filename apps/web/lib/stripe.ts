import Stripe from "stripe";

let _stripe: Stripe | null = null;

export function getStripe(): Stripe {
  if (!_stripe) {
    _stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
      apiVersion: "2023-10-16",
    });
  }
  return _stripe;
}

export const PLAN_LIMITS = {
  free: { imagesPerMonth: 100, templates: 5 },
  pro: { imagesPerMonth: -1, templates: 50 },
  business: { imagesPerMonth: -1, templates: -1 },
};

export const PLAN_PRICES: Record<string, string | undefined> = {
  pro: process.env.STRIPE_PRICE_PRO,
  business: process.env.STRIPE_PRICE_BUSINESS,
};
