import { NextRequest, NextResponse } from 'next/server';
import bcryptjs from 'bcryptjs';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { getDb, users, workspaces, subscriptions } from '@formkit/db';

const SignupSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8),
});

// SEC-012: rate limit signup — 5 attempts per IP per 15 minutes
interface SignupRateEntry {
  count: number;
  resetAt: number;
}
const signupLimiter = new Map<string, SignupRateEntry>();
const SIGNUP_LIMIT = 5;
const SIGNUP_WINDOW_MS = 15 * 60_000;

function checkSignupRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = signupLimiter.get(ip);
  if (!entry || now > entry.resetAt) {
    signupLimiter.set(ip, { count: 1, resetAt: now + SIGNUP_WINDOW_MS });
    return true;
  }
  if (entry.count >= SIGNUP_LIMIT) return false;
  entry.count++;
  return true;
}

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get('x-real-ip') ??
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
      '127.0.0.1';

    if (!checkSignupRateLimit(ip)) {
      return NextResponse.json(
        { error: 'Too many signup attempts. Try again later.' },
        { status: 429 },
      );
    }

    const body: unknown = await req.json();
    const parsed = SignupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid input', issues: parsed.error.issues },
        { status: 422 },
      );
    }

    const db = getDb();
    const existing = await db
      .select()
      .from(users)
      .where(eq(users.email, parsed.data.email))
      .limit(1);

    if (existing.length > 0) {
      return NextResponse.json({ error: 'Email already registered' }, { status: 409 });
    }

    const passwordHash = await bcryptjs.hash(parsed.data.password, 12);

    const [user] = await db
      .insert(users)
      .values({
        email: parsed.data.email,
        name: parsed.data.name,
        passwordHash,
      })
      .returning();

    const [workspace] = await db
      .insert(workspaces)
      .values({
        name: `${parsed.data.name}'s Workspace`,
        ownerId: user.id,
      })
      .returning();

    await db.insert(subscriptions).values({
      workspaceId: workspace.id,
      tier: 'free',
    });

    return NextResponse.json({ ok: true, userId: user.id }, { status: 201 });
  } catch (err) {
    console.error('[signup]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
