import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import { getDb, forms, submissions, workspaces } from '@formkit/db';
import { eq, count, and, gte } from 'drizzle-orm';
import { FormsList } from '@/components/forms/forms-list';

export const dynamic = 'force-dynamic';

export default async function FormsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/login');

  const db = getDb();

  // Get workspace
  const [workspace] = await db
    .select()
    .from(workspaces)
    .where(eq(workspaces.ownerId, session.user.id))
    .limit(1);

  if (!workspace) redirect('/login');

  // Fetch forms with submission counts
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

  // Compute stats
  const totalSubmissions = formsWithCounts.reduce((acc, f) => acc + f.submissionCount, 0);

  // This month
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  let thisMonth = 0;
  let spamBlocked = 0;

  for (const form of formList) {
    const [monthCount] = await db
      .select({ count: count() })
      .from(submissions)
      .where(and(eq(submissions.formId, form.id), gte(submissions.createdAt, startOfMonth)));
    thisMonth += Number(monthCount?.count ?? 0);

    const [spamCount] = await db
      .select({ count: count() })
      .from(submissions)
      .where(and(eq(submissions.formId, form.id), eq(submissions.isSpam, true)));
    spamBlocked += Number(spamCount?.count ?? 0);
  }

  const stats = {
    totalForms: formList.length,
    totalSubmissions,
    thisMonth,
    spamBlocked,
  };

  return (
    <FormsList
      initialForms={formsWithCounts.map((f) => ({
        ...f,
        createdAt: f.createdAt.toISOString(),
        updatedAt: f.updatedAt.toISOString(),
      }))}
      stats={stats}
    />
  );
}
