import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { eq, and } from 'drizzle-orm';
import { getDb, forms } from '@formkit/db';
import { getAuthenticatedWorkspace } from '@/lib/auth-helpers';

const UpdateFormSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  redirectUrl: z.string().url().nullable().optional(),
  allowedOrigins: z.array(z.string()).optional(),
  honeypotField: z.string().nullable().optional(),
  notifyEmail: z.string().email().nullable().optional(),
  webhookUrl: z.string().url().nullable().optional(),
  isActive: z.boolean().optional(),
});

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const { error, workspace } = await getAuthenticatedWorkspace();
  if (error) return error;

  const { id } = await params;
  const db = getDb();
  const [form] = await db
    .select()
    .from(forms)
    .where(and(eq(forms.id, id), eq(forms.workspaceId, workspace.id)))
    .limit(1);

  if (!form) return NextResponse.json({ error: 'Form not found' }, { status: 404 });
  return NextResponse.json({ form });
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const { error, workspace } = await getAuthenticatedWorkspace();
  if (error) return error;

  const { id } = await params;
  const body: unknown = await req.json();
  const parsed = UpdateFormSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid input', issues: parsed.error.issues },
      { status: 422 },
    );
  }

  const db = getDb();
  const [existing] = await db
    .select()
    .from(forms)
    .where(and(eq(forms.id, id), eq(forms.workspaceId, workspace.id)))
    .limit(1);

  if (!existing) return NextResponse.json({ error: 'Form not found' }, { status: 404 });

  const [updated] = await db
    .update(forms)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(forms.id, id))
    .returning();

  return NextResponse.json({ form: updated });
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const { error, workspace } = await getAuthenticatedWorkspace();
  if (error) return error;

  const { id } = await params;
  const db = getDb();
  const [existing] = await db
    .select()
    .from(forms)
    .where(and(eq(forms.id, id), eq(forms.workspaceId, workspace.id)))
    .limit(1);

  if (!existing) return NextResponse.json({ error: 'Form not found' }, { status: 404 });

  await db.delete(forms).where(eq(forms.id, id));
  return new NextResponse(null, { status: 204 });
}
