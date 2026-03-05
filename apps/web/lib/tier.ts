import { getDb, subscriptions, submissions, forms } from '@formkit/db';
import { eq, and, gte, count } from 'drizzle-orm';

export type Tier = 'free' | 'pro' | 'business';

const LIMITS: Record<Tier, { submissions: number; fileUpload: boolean }> = {
  free: { submissions: 100, fileUpload: false },
  pro: { submissions: 5000, fileUpload: true },
  business: { submissions: Infinity, fileUpload: true },
};

export async function getUserTier(workspaceId: string): Promise<Tier> {
  const db = getDb();
  const [sub] = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.workspaceId, workspaceId))
    .limit(1);
  return (sub?.tier ?? 'free') as Tier;
}

export async function canSubmit(workspaceId: string): Promise<boolean> {
  const tier = await getUserTier(workspaceId);
  if (tier === 'business') return true;

  const limit = LIMITS[tier].submissions;
  const db = getDb();
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const workspaceForms = await db
    .select({ id: forms.id })
    .from(forms)
    .where(eq(forms.workspaceId, workspaceId));

  if (workspaceForms.length === 0) return true;

  let total = 0;
  for (const form of workspaceForms) {
    const [result] = await db
      .select({ count: count() })
      .from(submissions)
      .where(
        and(
          eq(submissions.formId, form.id),
          gte(submissions.createdAt, startOfMonth),
        ),
      );
    total += Number(result?.count ?? 0);
  }

  return total < limit;
}

export async function canUploadFiles(workspaceId: string): Promise<boolean> {
  const tier = await getUserTier(workspaceId);
  return LIMITS[tier].fileUpload;
}
