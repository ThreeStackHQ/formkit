import { NextRequest, NextResponse } from 'next/server';
import type Stripe from 'stripe';
import { eq } from 'drizzle-orm';
import { getStripe } from '@/lib/stripe';
import { getDb, subscriptions } from '@formkit/db';

export async function POST(req: NextRequest) {
  const body = await req.text();
  const sig = req.headers.get('stripe-signature');

  if (!sig) {
    return NextResponse.json({ error: 'Missing stripe-signature header' }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    const stripe = getStripe();
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch {
    return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 400 });
  }

  const db = getDb();

  if (event.type === 'checkout.session.completed') {
    const sess = event.data.object as Stripe.Checkout.Session;
    const workspaceId = sess.metadata?.workspaceId;
    if (!workspaceId) return NextResponse.json({ ok: true });

    const stripe = getStripe();
    const fullSession = await stripe.checkout.sessions.retrieve(sess.id, {
      expand: ['subscription', 'customer'],
    });

    const stripeSub = fullSession.subscription as Stripe.Subscription | null;
    if (!stripeSub) return NextResponse.json({ ok: true });

    const customerId =
      typeof fullSession.customer === 'string'
        ? fullSession.customer
        : (fullSession.customer as Stripe.Customer | null)?.id;

    const priceId = stripeSub.items.data[0]?.price.id;
    let tier: 'pro' | 'business' = 'pro';
    if (priceId === process.env.STRIPE_PRICE_BUSINESS) tier = 'business';

    await db
      .update(subscriptions)
      .set({
        tier,
        stripeCustomerId: customerId,
        stripeSubscriptionId: stripeSub.id,
        stripePriceId: priceId,
        stripeCurrentPeriodEnd: new Date(stripeSub.current_period_end * 1000),
        updatedAt: new Date(),
      })
      .where(eq(subscriptions.workspaceId, workspaceId));
  }

  if (
    event.type === 'customer.subscription.updated' ||
    event.type === 'customer.subscription.deleted'
  ) {
    const stripeSub = event.data.object as Stripe.Subscription;
    const priceId = stripeSub.items.data[0]?.price.id;

    let tier: 'free' | 'pro' | 'business' = 'free';
    if (stripeSub.status === 'active' || stripeSub.status === 'trialing') {
      if (priceId === process.env.STRIPE_PRICE_BUSINESS) tier = 'business';
      else if (priceId === process.env.STRIPE_PRICE_PRO) tier = 'pro';
    }

    await db
      .update(subscriptions)
      .set({
        tier,
        stripeCurrentPeriodEnd: new Date(stripeSub.current_period_end * 1000),
        updatedAt: new Date(),
      })
      .where(eq(subscriptions.stripeSubscriptionId, stripeSub.id));
  }

  return NextResponse.json({ ok: true });
}
