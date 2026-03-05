import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { getStripe } from '@/lib/stripe';
import { getAuthenticatedWorkspace } from '@/lib/auth-helpers';
import { getDb, subscriptions } from '@formkit/db';

export async function POST(req: NextRequest) {
  const { error, workspace, session } = await getAuthenticatedWorkspace();
  if (error) return error;

  const body: unknown = await req.json();
  const priceId = (body as Record<string, unknown>).priceId as string | undefined;
  if (!priceId) {
    return NextResponse.json({ error: 'priceId is required' }, { status: 400 });
  }

  const db = getDb();
  const [sub] = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.workspaceId, workspace.id))
    .limit(1);

  const stripe = getStripe();
  const checkoutSession = await stripe.checkout.sessions.create({
    mode: 'subscription',
    payment_method_types: ['card'],
    line_items: [{ price: priceId, quantity: 1 }],
    customer: sub?.stripeCustomerId ?? undefined,
    customer_email: !sub?.stripeCustomerId ? (session.user?.email ?? undefined) : undefined,
    success_url: `${process.env.NEXTAUTH_URL}/dashboard?upgrade=success`,
    cancel_url: `${process.env.NEXTAUTH_URL}/dashboard?upgrade=cancelled`,
    metadata: { workspaceId: workspace.id },
  });

  return NextResponse.json({ url: checkoutSession.url });
}
