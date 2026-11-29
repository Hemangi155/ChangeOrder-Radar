import type { IncomingMessage, ServerResponse } from 'node:http';

interface VercelRequest extends IncomingMessage {
  body?: Record<string, unknown>;
}

async function readJsonBody(req: VercelRequest): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
    });
    req.on('end', () => {
      try {
        resolve(raw ? (JSON.parse(raw) as Record<string, unknown>) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

export default async function handler(req: VercelRequest, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Method Not Allowed' }));
    return;
  }

  try {
    const parsed = await readJsonBody(req);
    const n8nWebhookUrl =
      process.env.N8N_WEBHOOK_URL ||
      'https://cor-workflow.app.n8n.cloud/webhook/fff9dd89-3881-4278-bbf3-e63dba3b7b90/chat';

    const chatInput = typeof parsed.chatInput === 'string' ? parsed.chatInput : '';
    const sessionId =
      typeof parsed.sessionId === 'string' ? parsed.sessionId : `cor-session-${Date.now()}`;
    const projectContext = typeof parsed.projectContext === 'string' ? parsed.projectContext : '';

    if (!chatInput) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'chatInput is required' }));
      return;
    }

    const enrichedInput = projectContext
      ? `[PROJECT CONTEXT]\n${projectContext}\n\n[USER QUERY]\n${chatInput}`
      : chatInput;

    const n8nResponse = await fetch(n8nWebhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'sendMessage',
        chatInput: enrichedInput,
        sessionId,
      }),
    });

    const data = await n8nResponse.text();
    let jsonData: unknown;
    try {
      jsonData = data ? JSON.parse(data) : null;
    } catch {
      jsonData = { output: data };
    }

    if (!n8nResponse.ok) {
      const errMessage =
        n8nResponse.status === 404
          ? 'n8n webhook returned 404. Please make sure your n8n workflow is set to Active (Published) in n8n Cloud.'
          : (jsonData as { message?: string; error?: string })?.message ||
            (jsonData as { message?: string; error?: string })?.error ||
            `n8n webhook returned HTTP ${n8nResponse.status}`;
      res.statusCode = n8nResponse.status;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'N8N_WEBHOOK_ERROR', message: errMessage }));
      return;
    }

    res.statusCode = n8nResponse.status;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(jsonData ?? { output: data }));
  } catch (err) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'N8N_PROXY_ERROR', message: String(err) }));
  }
}
