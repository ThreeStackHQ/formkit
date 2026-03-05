import crypto from 'crypto';

const RETRY_DELAYS_MS = [5_000, 25_000, 125_000];

export async function sendWebhook(
  webhookUrl: string,
  payload: Record<string, unknown>,
): Promise<void> {
  const body = JSON.stringify(payload);
  const timestamp = Date.now().toString();
  // SEC-002: require NEXTAUTH_SECRET — never use a predictable fallback
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) {
    throw new Error('NEXTAUTH_SECRET is required for webhook signing');
  }

  const signature = crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}.${body}`)
    .digest('hex');

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-FormKit-Signature': `sha256=${signature}`,
    'X-FormKit-Timestamp': timestamp,
  };

  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
    if (attempt > 0) {
      await new Promise((res) => setTimeout(res, RETRY_DELAYS_MS[attempt - 1]));
    }

    try {
      const res = await fetch(webhookUrl, { method: 'POST', headers, body });
      if (res.ok) return;
      lastError = new Error(`Webhook responded with ${res.status}`);
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
    }
  }

  throw lastError ?? new Error('Webhook failed after retries');
}
