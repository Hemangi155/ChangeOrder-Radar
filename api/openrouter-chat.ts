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
    const headerKey = req.headers['x-openrouter-key'] as string | undefined;
    const customApiKey = typeof parsed.customApiKey === 'string' ? parsed.customApiKey : undefined;
    const openrouterApiKey = process.env.OPENROUTER_API_KEY || headerKey || customApiKey;

    if (!openrouterApiKey) {
      res.statusCode = 503;
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          error: 'OPENROUTER_API_KEY_NOT_CONFIGURED',
          message:
            'OPENROUTER_API_KEY is not configured. Add OPENROUTER_API_KEY in Vercel Environment Variables or paste your key in the AI Assistant settings.',
        }),
      );
      return;
    }

    const messages = Array.isArray(parsed.messages) ? parsed.messages : [];
    const projectContext = typeof parsed.projectContext === 'string' ? parsed.projectContext : '';
    const model = typeof parsed.model === 'string' ? parsed.model : 'anthropic/claude-3.5-sonnet';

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

    const apiResponse = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${openrouterApiKey}`,
        'HTTP-Referer': 'https://changeorder-radar.vercel.app',
        'X-Title': 'ChangeOrder Radar AI Assistant',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'system', content: systemPrompt }, ...messages],
        temperature: 0.2,
        max_tokens: 1500,
      }),
    });

    const data = await apiResponse.text();
    res.statusCode = apiResponse.status;
    res.setHeader('Content-Type', 'application/json');
    res.end(data);
  } catch (err) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'INTERNAL_ERROR', message: String(err) }));
  }
}
