import { auth } from '@/auth';
import { getDb, workspaces } from '@formkit/db';
import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import type { Session } from 'next-auth';
import type { InferSelectModel } from 'drizzle-orm';

type Workspace = InferSelectModel<typeof workspaces>;

type AuthResult =
  | { error: NextResponse; workspace: null; session: null }
  | { error: null; workspace: Workspace; session: Session };

export async function getAuthenticatedWorkspace(): Promise<AuthResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return {
      error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
      workspace: null,
      session: null,
    };
  }

  const db = getDb();
  const [workspace] = await db
    .select()
    .from(workspaces)
    .where(eq(workspaces.ownerId, session.user.id))
    .limit(1);

  if (!workspace) {
    return {
      error: NextResponse.json({ error: 'Workspace not found' }, { status: 404 }),
      workspace: null,
      session: null,
    };
  }

  return { error: null, workspace, session };
}
