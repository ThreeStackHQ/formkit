import { Queue, Worker } from 'bullmq';
import { sendWebhook } from './webhooks';

interface WebhookJobData {
  webhookUrl: string;
  payload: Record<string, unknown>;
}

function getConnectionOptions() {
  const url = process.env.REDIS_URL ?? 'redis://localhost:6379';
  try {
    const parsed = new URL(url);
    return {
      host: parsed.hostname,
      port: parseInt(parsed.port || '6379', 10),
      password: parsed.password || undefined,
      maxRetriesPerRequest: null as null,
    };
  } catch {
    return {
      host: 'localhost',
      port: 6379,
      maxRetriesPerRequest: null as null,
    };
  }
}

let _webhookQueue: Queue | null = null;

export function getWebhookQueue(): Queue {
  if (!_webhookQueue) {
    _webhookQueue = new Queue('formkit-webhooks', {
      connection: getConnectionOptions(),
    });
  }
  return _webhookQueue;
}

export function startWebhookWorker(): Worker {
  return new Worker(
    'formkit-webhooks',
    async (job) => {
      const { webhookUrl, payload } = job.data as WebhookJobData;
      await sendWebhook(webhookUrl, payload);
    },
    {
      connection: getConnectionOptions(),
    },
  );
}
