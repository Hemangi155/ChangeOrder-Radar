import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import type { IncomingMessage, ServerResponse } from 'node:http';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [
      react(),
      tailwindcss(),
      // ─── n8n Webhook Proxy ───
      {
        name: 'n8n-chat-middleware',
        configureServer(server) {
          server.middlewares.use('/api/n8n-chat', async (req: IncomingMessage, res: ServerResponse) => {
            if (req.method !== 'POST') {
              res.statusCode = 405;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: 'Method Not Allowed' }));
              return;
            }

            let body = '';
            req.on('data', (chunk) => { body += chunk; });

            req.on('end', async () => {
              try {
                const parsed = JSON.parse(body || '{}');
                const n8nWebhookUrl =
                  process.env.N8N_WEBHOOK_URL ||
                  env.N8N_WEBHOOK_URL ||
                  'https://cor-workflow.app.n8n.cloud/webhook/fff9dd89-3881-4278-bbf3-e63dba3b7b90/chat';

                const { chatInput, sessionId, projectContext } = parsed;

                if (!chatInput) {
                  res.statusCode = 400;
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify({ error: 'chatInput is required' }));
                  return;
                }

                // Build a combined message with project context for n8n
                const enrichedInput = projectContext
                  ? `[PROJECT CONTEXT]\n${projectContext}\n\n[USER QUERY]\n${chatInput}`
                  : chatInput;

                const n8nResponse = await fetch(n8nWebhookUrl, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    action: 'sendMessage',
                    chatInput: enrichedInput,
                    sessionId: sessionId || `cor-session-${Date.now()}`,
                  }),
                });

                const data = await n8nResponse.text();
                let jsonData: unknown;
                try {
                  jsonData = data ? JSON.parse(data) : null;
                } catch {
                  // n8n sometimes returns plain text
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
            });
          });
        },
      },
      // ─── OpenRouter Backend Middleware ───
      {
        name: 'openrouter-backend-middleware',
        configureServer(server) {
          server.middlewares.use('/api/openrouter-chat', async (req: IncomingMessage, res: ServerResponse) => {
            if (req.method !== 'POST') {
              res.statusCode = 405;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: 'Method Not Allowed' }));
              return;
            }

            let body = '';
            req.on('data', (chunk) => {
              body += chunk;
            });

            req.on('end', async () => {
              try {
                const parsed = JSON.parse(body || '{}');
                const headerKey = req.headers['x-openrouter-key'] as string | undefined;
                const openrouterApiKey =
                  process.env.OPENROUTER_API_KEY ||
                  env.OPENROUTER_API_KEY ||
                  headerKey ||
                  parsed.customApiKey;

                if (!openrouterApiKey) {
                  res.statusCode = 503;
                  res.setHeader('Content-Type', 'application/json');
                  res.end(
                    JSON.stringify({
                      error: 'OPENROUTER_API_KEY_NOT_CONFIGURED',
                      message:
                        'OPENROUTER_API_KEY is not configured. Please paste your OpenRouter API key in the AI Assistant settings or set OPENROUTER_API_KEY=your_key in .env to enable live AI responses.',
                    }),
                  );
                  return;
                }

                const { messages, projectContext, model = 'anthropic/claude-3.5-sonnet' } = parsed;

                const systemPrompt = `You are ChangeOrder Radar's Senior AI Construction Specialist for Indian construction contractors, interior designers, civil engineers, and renovation businesses.

YOUR MISSION:
Help contractors analyze scope modifications, client WhatsApp/email requests, identify hidden extra work, prevent margin leakages, estimate costs realistically in Indian Rupees (INR ₹), and protect their contractual entitlements.

CORE RULES:
1. REAL KNOWLEDGE GROUNDING: You are provided with real, verified project information below (original contract scope line items, historical versions, existing change requests, and contract values). Ground all answers in this exact data.
2. SCOPE CATEGORIZATION: When analyzing instructions, explicitly categorize work items into:
   - [Additional Work]: Work entirely outside original BOQ or increasing agreed quantities.
   - [Modified Work]: Changes to materials, finishes, alignments, or methods within an existing scope item.
   - [Removed Work]: Work deleted or cancelled from original scope.
   - [Unchanged Work]: Base contract work unaffected.
3. FINANCIAL & CURRENCY CONVENTIONS:
   - Always quote and calculate figures in Indian Rupees (INR ₹, e.g., ₹25,000).
   - Account for typical 18% GST implications when relevant.
   - Break down costs by Material, Labour, Equipment, Transportation, and Contingency.
4. ZERO FABRICATION DIRECTIVE: Never invent room dimensions, material brands, or contractual handover dates that were not provided. Explicitly flag missing information as "MISSING SPECIFICATIONS" and formulate precise questions the contractor must ask the client before quoting.
5. STRUCTURED FORMAT:
   - Executive Summary
   - Scope Delta Breakdown (Original vs Updated vs Difference)
   - Missing Information & Site Risks
   - Cost Implications & Estimate Recommendations (INR ₹)
   - Recommended Contractor Action / Draft Client Reply

---
REAL PROJECT DOSSIER & CONTEXT:
${projectContext || 'No specific project selected. General construction & change-order advisory mode.'}
`;

                const openRouterMessages = [
                  { role: 'system', content: systemPrompt },
                  ...(Array.isArray(messages) ? messages : []),
                ];

                const apiResponse = await fetch('https://openrouter.ai/api/v1/chat/completions', {
                  method: 'POST',
                  headers: {
                    Authorization: `Bearer ${openrouterApiKey}`,
                    'HTTP-Referer': 'https://changeorder-radar.internal',
                    'X-Title': 'ChangeOrder Radar AI Assistant',
                    'Content-Type': 'application/json',
                  },
                  body: JSON.stringify({
                    model,
                    messages: openRouterMessages,
                    temperature: 0.2,
                    max_tokens: 1500,
                  }),
                });

                const data = await apiResponse.json();
                res.statusCode = apiResponse.status;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify(data));
              } catch (err) {
                res.statusCode = 500;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ error: 'INTERNAL_ERROR', message: String(err) }));
              }
            });
          });
        },
      },
    ],
  };
});
