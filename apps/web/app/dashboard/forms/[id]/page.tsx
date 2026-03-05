import { auth } from '@/auth';
import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import { getDb, forms, submissions, workspaces } from '@formkit/db';
import { eq, and, desc } from 'drizzle-orm';
import { SubmissionsTable } from '@/components/forms/submissions-table';
import { ArrowLeft, FileText } from 'lucide-react';

export const dynamic = 'force-dynamic';

interface Params {
  params: Promise<{ id: string }>;
}

export default async function FormDetailPage({ params }: Params) {
  const { id } = await params;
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

  // Get form
  const [form] = await db
    .select()
    .from(forms)
    .where(and(eq(forms.id, id), eq(forms.workspaceId, workspace.id)))
    .limit(1);

  if (!form) notFound();

  // Get submissions
  const subs = await db
    .select()
    .from(submissions)
    .where(eq(submissions.formId, form.id))
    .orderBy(desc(submissions.createdAt));

  const serializedSubs = subs.map((s) => ({
    ...s,
    data: s.data as Record<string, unknown>,
    fileUrls: (s.fileUrls ?? {}) as Record<string, unknown>,
    createdAt: s.createdAt.toISOString(),
  }));

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Link
          href="/dashboard/forms"
          className="text-gray-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-teal-500/20 flex items-center justify-center">
            <FileText className="w-4 h-4 text-teal-400" />
          </div>
          <h1 className="text-xl font-semibold text-white">{form.name}</h1>
        </div>
        <div className="ml-auto text-sm text-gray-400">
          <span className="font-mono text-xs bg-gray-900 border border-gray-800 rounded px-2 py-1">
            {form.slug}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <div className="text-2xl font-bold text-white">{subs.length}</div>
          <div className="text-sm text-gray-400">Total Submissions</div>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <div className="text-2xl font-bold text-green-400">
            {subs.filter((s) => !s.isSpam).length}
          </div>
          <div className="text-sm text-gray-400">Clean</div>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <div className="text-2xl font-bold text-red-400">
            {subs.filter((s) => s.isSpam).length}
          </div>
          <div className="text-sm text-gray-400">Spam Blocked</div>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <div className="text-2xl font-bold text-white">
            {subs.length > 0
              ? `${Math.round((subs.filter((s) => s.isSpam).length / subs.length) * 100)}%`
              : '0%'}
          </div>
          <div className="text-sm text-gray-400">Spam Rate</div>
        </div>
      </div>

      <SubmissionsTable submissions={serializedSubs} formId={form.id} />
    </div>
  );
}
