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
// SEC-003: in-memory — won't share state across multiple instances.
// For multi-instance deployments, migrate to Redis-based rate limiting.
// ---------------------------------------------------------------------------
interface RateEntry {
  count: number;
  resetAt: number;
}
const ipRequests = new Map<string, RateEntry>();

// SEC-003: periodic cleanup to prevent memory leak from stale entries
const CLEANUP_INTERVAL_MS = 5 * 60_000; // 5 minutes
let lastCleanup = Date.now();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();

  // Purge expired entries periodically
  if (now - lastCleanup > CLEANUP_INTERVAL_MS) {
    for (const [key, entry] of ipRequests) {
      if (now > entry.resetAt) ipRequests.delete(key);
    }
    lastCleanup = now;
  }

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
// CORS helpers — SEC-001: enforce allowedOrigins from DB
// ---------------------------------------------------------------------------
function corsHeaders(
  origin?: string | null,
  allowedOrigins?: string[],
): Record<string, string> {
  let allowOrigin = '*';

  if (allowedOrigins && allowedOrigins.length > 0) {
    // Enforce the allowedOrigins whitelist
    if (origin && allowedOrigins.includes(origin)) {
      allowOrigin = origin;
    } else {
      // Origin not in whitelist — deny by not reflecting it
      allowOrigin = allowedOrigins[0];
    }
  }

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    ...(allowOrigin !== '*' ? { Vary: 'Origin' } : {}),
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

// SEC-006: allowed file extensions (validated independently of MIME)
const ALLOWED_EXTENSIONS = new Set([
  '.jpg', '.jpeg', '.png', '.gif', '.webp',
  '.pdf', '.doc', '.docx',
]);

// SEC-006: sanitize filename — strip path traversal and null bytes
function sanitizeFilename(raw: string): string {
  return raw
    .replace(/\0/g, '')               // strip null bytes
    .replace(/\.\./g, '')             // strip path traversal
    .replace(/[/\\]/g, '')            // strip directory separators
    .replace(/[<>:"|?*]/g, '_')       // replace problematic chars
    .slice(0, 255);                   // limit length
}

// SEC-008: escape HTML to prevent XSS in email notifications
function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

// ---------------------------------------------------------------------------
// Route handlers
// ---------------------------------------------------------------------------
export async function OPTIONS(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
): Promise<NextResponse> {
  const { slug } = await params;
  const origin = req.headers.get('origin');

  // Look up form to get allowedOrigins for preflight
  const db = getDb();
  const [form] = await db
    .select({ allowedOrigins: forms.allowedOrigins })
    .from(forms)
    .where(eq(forms.slug, slug))
    .limit(1);

  const headers = corsHeaders(
    origin,
    form?.allowedOrigins?.filter(Boolean) as string[] | undefined,
  );

  return new NextResponse(null, { status: 204, headers });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
): Promise<NextResponse> {
  const { slug } = await params;
  const origin = req.headers.get('origin');

  // SEC-004: prefer x-real-ip (set by reverse proxy), fall back to x-forwarded-for
  const ip =
    req.headers.get('x-real-ip') ??
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    '127.0.0.1';

  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: 'Rate limit exceeded. Try again in 1 minute.' },
      { status: 429, headers: corsHeaders(origin) },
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
      { status: 404, headers: corsHeaders(origin) },
    );
  }

  const cors = corsHeaders(
    origin,
    form.allowedOrigins?.filter(Boolean) as string[] | undefined,
  );

  // Tier check
  const allowed = await canSubmit(form.workspaceId);
  if (!allowed) {
    return NextResponse.json(
      { error: 'Monthly submission limit reached. Upgrade your plan.' },
      { status: 403, headers: cors },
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

        // SEC-006: sanitize filename and validate extension
        const safeName = sanitizeFilename(file.filename);
        if (!safeName) continue;
        const ext = safeName.includes('.')
          ? safeName.slice(safeName.lastIndexOf('.')).toLowerCase()
          : '';
        if (!ALLOWED_EXTENSIONS.has(ext)) continue;

        const r2Key = `forms/${form.id}/submissions/${submission.id}/${safeName}`;
        try {
          const url = await uploadToR2(r2Key, file.buffer, file.mimeType);
          fileUrls[file.fieldname] = url;
          await db.insert(files).values({
            submissionId: submission.id,
            r2Key,
            filename: safeName,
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

  // Email notification — SEC-008: escape user data to prevent XSS
  if (!isSpam && form.notifyEmail) {
    try {
      const resend = getResend();
      const safeData = escapeHtml(JSON.stringify(data, null, 2));
      await resend.emails.send({
        from: 'FormKit <noreply@formkit.threestack.io>',
        to: form.notifyEmail,
        subject: `New submission for "${escapeHtml(form.name)}"`,
        html: `<h2 style="color:#0d9488">New form submission</h2>
<p><strong>Form:</strong> ${escapeHtml(form.name)}</p>
<p><strong>Submitted at:</strong> ${new Date().toISOString()}</p>
<p><strong>IP:</strong> ${escapeHtml(ip)}</p>
<pre style="background:#f0fdfa;padding:16px;border-radius:8px;overflow:auto">${safeData}</pre>`,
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

  // SEC-013: Validate redirectUrl to prevent open redirects
  if (form.redirectUrl && !contentType.includes('application/json')) {
    try {
      const redirectTarget = new URL(form.redirectUrl);
      // Only allow http(s) redirects — no javascript: or data: URIs
      if (redirectTarget.protocol === 'https:' || redirectTarget.protocol === 'http:') {
        return NextResponse.redirect(form.redirectUrl, {
          status: 302,
          headers: cors,
        });
      }
    } catch {
      // Invalid URL — skip redirect
    }
  }

  return NextResponse.json(
    { ok: true, id: submission.id },
    { headers: cors },
  );
}
