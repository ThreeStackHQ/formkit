import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { eq, count } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { getDb, forms, submissions } from '@formkit/db';
import { getAuthenticatedWorkspace } from '@/lib/auth-helpers';
import { getUserTier } from '@/lib/tier';

const CreateFormSchema = z.object({
  name: z.string().min(1).max(200),
  redirectUrl: z.string().url().optional(),
  allowedOrigins: z.array(z.string()).optional(),
  honeypotField: z.string().optional(),
  notifyEmail: z.string().email().optional(),
  webhookUrl: z.string().url().optional(),
});

export async function GET() {
  const { error, workspace } = await getAuthenticatedWorkspace();
  if (error) return error;

  const db = getDb();
  const formList = await db
    .select()
    .from(forms)
    .where(eq(forms.workspaceId, workspace.id));

  const formsWithCounts = await Promise.all(
    formList.map(async (form) => {
      const [result] = await db
        .select({ count: count() })
        .from(submissions)
        .where(eq(submissions.formId, form.id));
      return { ...form, submissionCount: Number(result?.count ?? 0) };
    }),
  );

  return NextResponse.json({ forms: formsWithCounts });
}

export async function POST(req: NextRequest) {
  const { error, workspace } = await getAuthenticatedWorkspace();
  if (error) return error;

  const tier = await getUserTier(workspace.id);
  if (tier === 'free') {
    const db = getDb();
    const [result] = await db
      .select({ count: count() })
      .from(forms)
      .where(eq(forms.workspaceId, workspace.id));
    if (Number(result?.count ?? 0) >= 3) {
      return NextResponse.json(
        { error: 'Free tier is limited to 3 forms. Upgrade to Pro.' },
        { status: 403 },
      );
    }
  }

  const body: unknown = await req.json();
  const parsed = CreateFormSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid input', issues: parsed.error.issues },
      { status: 422 },
    );
  }

  const db = getDb();
  const slug = `fk_${nanoid(12)}`;

  const [form] = await db
    .insert(forms)
    .values({
      workspaceId: workspace.id,
      name: parsed.data.name,
      slug,
      redirectUrl: parsed.data.redirectUrl,
      allowedOrigins: parsed.data.allowedOrigins ?? [],
      honeypotField: parsed.data.honeypotField,
      notifyEmail: parsed.data.notifyEmail,
      webhookUrl: parsed.data.webhookUrl,
    })
    .returning();

  return NextResponse.json({ form }, { status: 201 });
}
