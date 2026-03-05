import { NextRequest, NextResponse } from 'next/server';
import { eq, and, gte, count } from 'drizzle-orm';
import { getDb, forms, submissions, workspaces, users } from '@formkit/db';
import { getResend } from '@/lib/resend';

export async function GET(req: NextRequest) {
  // SEC-011: only accept secret via header, not query string (avoids log exposure)
  const secret = req.headers.get('x-cron-secret');

  if (!secret || secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const db = getDb();
  const resend = getResend();

  const startOfWeek = new Date();
  startOfWeek.setDate(startOfWeek.getDate() - 7);
  startOfWeek.setHours(0, 0, 0, 0);

  const allWorkspaces = await db.select().from(workspaces);
  let sent = 0;

  for (const workspace of allWorkspaces) {
    const [owner] = await db
      .select()
      .from(users)
      .where(eq(users.id, workspace.ownerId))
      .limit(1);

    if (!owner?.email) continue;

    const workspaceForms = await db
      .select()
      .from(forms)
      .where(eq(forms.workspaceId, workspace.id));

    if (workspaceForms.length === 0) continue;

    const formStats = await Promise.all(
      workspaceForms.map(async (form) => {
        const [totalResult] = await db
          .select({ count: count() })
          .from(submissions)
          .where(eq(submissions.formId, form.id));

        const [weeklyResult] = await db
          .select({ count: count() })
          .from(submissions)
          .where(
            and(
              eq(submissions.formId, form.id),
              gte(submissions.createdAt, startOfWeek),
            ),
          );

        const [spamResult] = await db
          .select({ count: count() })
          .from(submissions)
          .where(
            and(
              eq(submissions.formId, form.id),
              gte(submissions.createdAt, startOfWeek),
              eq(submissions.isSpam, true),
            ),
          );

        return {
          name: form.name,
          slug: form.slug,
          total: Number(totalResult?.count ?? 0),
          weekly: Number(weeklyResult?.count ?? 0),
          spam: Number(spamResult?.count ?? 0),
        };
      }),
    );

    const totalWeekly = formStats.reduce((s, f) => s + f.weekly, 0);
    if (totalWeekly === 0) continue;

    const formRows = formStats
      .map(
        (f) => `
      <tr>
        <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;color:#111827">${f.name}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;text-align:center;font-weight:600;color:#0d9488">${f.weekly}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;text-align:center;color:#ef4444">${f.spam}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;text-align:center;color:#6b7280">${f.total}</td>
      </tr>`,
      )
      .join('');

    const html = `<!DOCTYPE html>
<html>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#f0fdfa;padding:24px;margin:0">
  <div style="max-width:600px;margin:0 auto;background:white;border-radius:12px;padding:32px;box-shadow:0 1px 3px rgba(0,0,0,0.1)">
    <div style="margin-bottom:24px">
      <h1 style="color:#0d9488;margin:0 0 4px;font-size:24px">FormKit ⚡ Weekly Digest</h1>
      <p style="color:#6b7280;margin:0;font-size:14px">${workspace.name} — Week ending ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
    </div>
    <div style="background:#f0fdfa;border-radius:8px;padding:16px 20px;margin-bottom:24px">
      <p style="margin:0;font-size:32px;font-weight:700;color:#111827">${totalWeekly}</p>
      <p style="margin:4px 0 0;font-size:14px;color:#6b7280">new submissions this week</p>
    </div>
    <table style="width:100%;border-collapse:collapse">
      <thead>
        <tr style="background:#f9fafb">
          <th style="padding:8px 12px;text-align:left;font-size:12px;text-transform:uppercase;color:#6b7280;font-weight:600">Form</th>
          <th style="padding:8px 12px;text-align:center;font-size:12px;text-transform:uppercase;color:#6b7280;font-weight:600">This Week</th>
          <th style="padding:8px 12px;text-align:center;font-size:12px;text-transform:uppercase;color:#6b7280;font-weight:600">Spam</th>
          <th style="padding:8px 12px;text-align:center;font-size:12px;text-transform:uppercase;color:#6b7280;font-weight:600">Total</th>
        </tr>
      </thead>
      <tbody>${formRows}</tbody>
    </table>
    <div style="margin-top:24px;padding-top:16px;border-top:1px solid #e5e7eb">
      <a href="${process.env.NEXTAUTH_URL}/dashboard" style="display:inline-block;background:#0d9488;color:white;padding:10px 20px;border-radius:8px;text-decoration:none;font-size:14px;font-weight:500">View Dashboard →</a>
    </div>
    <p style="margin-top:16px;font-size:12px;color:#9ca3af">You're receiving this because you have an active FormKit workspace at formkit.threestack.io</p>
  </div>
</body>
</html>`;

    try {
      await resend.emails.send({
        from: 'FormKit <digest@formkit.threestack.io>',
        to: owner.email,
        subject: `FormKit Weekly: ${totalWeekly} new submission${totalWeekly !== 1 ? 's' : ''}`,
        html,
      });
      sent++;
    } catch (emailErr) {
      console.error('[digest email]', emailErr);
    }
  }

  return NextResponse.json({ ok: true, sent, processed: allWorkspaces.length });
}
