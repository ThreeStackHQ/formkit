import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { getDb, forms, submissions, files } from '@formkit/db';
import { getResend } from '@/lib/resend';
import { getWebhookQueue } from '@/lib/queue';
import { canSubmit, canUploadFiles } from '@/lib/tier';
import { uploadToR2 } from '@/lib/r2';
import { parseMultipart } from '@/lib/multipart';

// ---------------------------------------------------------------------------
// In-memory rate limiter — 5 req/min per IP
// ---------------------------------------------------------------------------
interface RateEntry {
  count: number;
  resetAt: number;
}
const ipRequests = new Map<string, RateEntry>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = ipRequests.get(ip);
  if (!entry || now > entry.resetAt) {
    ipRequests.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 5) return false;
  entry.count++;
  return true;
}

// ---------------------------------------------------------------------------
// Spam scoring
// ---------------------------------------------------------------------------
const SPAM_KEYWORDS = [
  'viagra',
  'casino',
  'lottery',
  'winner',
  'click here',
  'buy now',
  'free money',
  'make money fast',
  'earn cash',
  'work from home',
];

function calculateSpamScore(
  data: Record<string, unknown>,
  honeypotField?: string | null,
): number {
  if (honeypotField && data[honeypotField]) return 1.0;
  const text = Object.values(data)
    .filter((v): v is string => typeof v === 'string')
    .join(' ')
    .toLowerCase();
  let score = 0;
  for (const kw of SPAM_KEYWORDS) {
    if (text.includes(kw)) score += 0.15;
  }
  return Math.min(score, 0.99);
}

// ---------------------------------------------------------------------------
// CORS helpers
// ---------------------------------------------------------------------------
function corsHeaders(): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
}

// ---------------------------------------------------------------------------
// Allowed file types for uploads
// ---------------------------------------------------------------------------
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

// ---------------------------------------------------------------------------
// Route handlers
// ---------------------------------------------------------------------------
export async function OPTIONS(): Promise<NextResponse> {
  return new NextResponse(null, { status: 204, headers: corsHeaders() });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
): Promise<NextResponse> {
  const { slug } = await params;
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? '127.0.0.1';

  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: 'Rate limit exceeded. Try again in 1 minute.' },
      { status: 429, headers: corsHeaders() },
    );
  }

  const db = getDb();
  const [form] = await db
    .select()
    .from(forms)
    .where(eq(forms.slug, slug))
    .limit(1);

  if (!form?.isActive) {
    return NextResponse.json(
      { error: 'Form not found' },
      { status: 404, headers: corsHeaders() },
    );
  }

  // Tier check
  const allowed = await canSubmit(form.workspaceId);
  if (!allowed) {
    return NextResponse.json(
      { error: 'Monthly submission limit reached. Upgrade your plan.' },
      { status: 403, headers: corsHeaders() },
    );
  }

  // Parse body
  const contentType = req.headers.get('content-type') ?? '';
  let data: Record<string, unknown> = {};
  let fileEntries: Array<{
    fieldname: string;
    filename: string;
    buffer: Buffer;
    mimeType: string;
  }> = [];

  if (contentType.includes('application/json')) {
    const body: unknown = await req.json();
    if (body && typeof body === 'object' && !Array.isArray(body)) {
      data = body as Record<string, unknown>;
    }
  } else if (contentType.includes('multipart/form-data')) {
    const result = await parseMultipart(req);
    data = result.fields;
    fileEntries = result.files;
  } else if (contentType.includes('application/x-www-form-urlencoded')) {
    const text = await req.text();
    const urlParams = new URLSearchParams(text);
    for (const [k, v] of urlParams.entries()) {
      data[k] = v;
    }
  }

  const spamScore = calculateSpamScore(data, form.honeypotField);
  const isSpam = spamScore > 0.7;

  const [submission] = await db
    .insert(submissions)
    .values({
      formId: form.id,
      data,
      fileUrls: {},
      ip,
      spamScore,
      isSpam,
    })
    .returning();

  // Handle file uploads
  const fileUrls: Record<string, string> = {};
  if (!isSpam && fileEntries.length > 0) {
    const canUpload = await canUploadFiles(form.workspaceId);
    if (canUpload) {
      for (const file of fileEntries) {
        if (!ALLOWED_MIME_TYPES.has(file.mimeType)) continue;
        if (file.buffer.length > MAX_FILE_SIZE) continue;
        const r2Key = `forms/${form.id}/submissions/${submission.id}/${file.filename}`;
        try {
          const url = await uploadToR2(r2Key, file.buffer, file.mimeType);
          fileUrls[file.fieldname] = url;
          await db.insert(files).values({
            submissionId: submission.id,
            r2Key,
            filename: file.filename,
            sizeBytes: file.buffer.length,
            mimeType: file.mimeType,
          });
        } catch (uploadErr) {
          console.error('[r2 upload]', uploadErr);
        }
      }
      if (Object.keys(fileUrls).length > 0) {
        await db
          .update(submissions)
          .set({ fileUrls })
          .where(eq(submissions.id, submission.id));
      }
    }
  }

  // Email notification
  if (!isSpam && form.notifyEmail) {
    try {
      const resend = getResend();
      await resend.emails.send({
        from: 'FormKit <noreply@formkit.threestack.io>',
        to: form.notifyEmail,
        subject: `New submission for "${form.name}"`,
        html: `<h2 style="color:#0d9488">New form submission</h2>
<p><strong>Form:</strong> ${form.name}</p>
<p><strong>Submitted at:</strong> ${new Date().toISOString()}</p>
<p><strong>IP:</strong> ${ip}</p>
<pre style="background:#f0fdfa;padding:16px;border-radius:8px;overflow:auto">${JSON.stringify(data, null, 2)}</pre>`,
      });
    } catch (emailErr) {
      console.error('[notify email]', emailErr);
    }
  }

  // Webhook job
  if (!isSpam && form.webhookUrl) {
    try {
      const queue = getWebhookQueue();
      await queue.add('submission', {
        webhookUrl: form.webhookUrl,
        payload: {
          event: 'form.submission',
          formId: form.id,
          submissionId: submission.id,
          slug: form.slug,
          data,
          fileUrls,
          createdAt: submission.createdAt,
        },
      });
    } catch (queueErr) {
      console.error('[webhook queue]', queueErr);
    }
  }

  // Redirect or JSON response
  if (form.redirectUrl && !contentType.includes('application/json')) {
    return NextResponse.redirect(form.redirectUrl, {
      status: 302,
      headers: corsHeaders(),
    });
  }

  return NextResponse.json(
    { ok: true, id: submission.id },
    { headers: corsHeaders() },
  );
}
