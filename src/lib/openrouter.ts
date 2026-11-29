import { ChangeRequest, Project, ScopeItem, ScopeVersion } from '../types';
import { formatINR } from '../utils/format';
import { supabase, isSupabaseConfigured } from './supabase';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  modelUsed?: string;
  isError?: boolean;
}

export interface ProjectContextData {
  project?: Project;
  scopeItems: ScopeItem[];
  scopeVersions: ScopeVersion[];
  changeRequests: ChangeRequest[];
  allProjects?: Project[];
}

export const OPENROUTER_MODELS = [
  { id: 'google/gemini-2.5-flash', name: 'Gemini 2.5 Flash (Fast & Low Cost)', tag: 'High Speed & Precision' },
  { id: 'google/gemini-2.0-flash-exp:free', name: 'Gemini 2.0 Flash (Free Tier)', tag: '100% Free on OpenRouter' },
  { id: 'meta-llama/llama-3.3-70b-instruct:free', name: 'Llama 3.3 70B (Free Tier)', tag: '100% Free on OpenRouter' },
  { id: 'anthropic/claude-3.5-sonnet', name: 'Claude 3.5 Sonnet', tag: 'Best for Complex Contracts' },
  { id: 'deepseek/deepseek-chat', name: 'DeepSeek V3', tag: 'Cost Effective' },
  { id: 'openai/gpt-4o', name: 'OpenAI GPT-4o', tag: 'Multipurpose Enterprise' },
];

/**
 * Serializes real, actual project knowledge into structured context for the AI Assistant.
 */
export function buildRealProjectContext(data: ProjectContextData): string {
  const { project, scopeItems, scopeVersions, changeRequests, allProjects } = data;

  if (!project) {
    // Cross-project portfolio overview
    if (allProjects && allProjects.length > 0) {
      const summaryList = allProjects.map((p) => {
        const pCRs = changeRequests.filter((c) => c.projectId === p.id);
        const pApproved = pCRs
          .filter((c) => ['Approved', 'Completed', 'Payment Pending', 'Paid'].includes(c.status))
          .reduce((sum, c) => sum + c.finalAmount, 0);
        return `• Project: "${p.name}" (Client: ${p.clientName}, Location: ${p.location || 'N/A'}, Status: ${p.status}, Contract: ${formatINR(p.originalContractValue)}, Total Change Requests: ${pCRs.length}, Approved Extra Value: ${formatINR(pApproved)})`;
      });

      return `PORTFOLIO OVERVIEW (${allProjects.length} Active/Completed Projects):
${summaryList.join('\n')}

The user has not selected a specific project. Answer queries with knowledge of their full construction portfolio, or ask which project they want to drill into.`;
    }

    return 'No project currently selected. Ready to answer general construction change-order and scope queries.';
  }

  // Deep Single Project Dossier
  const projectScope = scopeItems.filter((s) => s.projectId === project.id);
  const projectVersions = scopeVersions.filter((v) => v.projectId === project.id);
  const projectCRs = changeRequests.filter((c) => c.projectId === project.id);

  const scopeList =
    projectScope.length > 0
      ? projectScope
          .map(
            (item, idx) =>
              `  ${idx + 1}. [${item.category}] ${item.itemName} — Qty: ${item.quantity} ${item.unit} @ ${formatINR(item.unitPrice)}/${item.unit} = Total: ${formatINR(item.totalPrice)}${item.description ? ` (${item.description})` : ''}`,
          )
          .join('\n')
      : '  (No scope items recorded yet for this project)';

  const crList =
    projectCRs.length > 0
      ? projectCRs
          .map(
            (cr) =>
              `  • ${cr.referenceNumber}: "${cr.title}"
    - Status: ${cr.status} | Priority: ${cr.priority} | Date: ${cr.dateReceived}
    - Client Instruction: "${cr.clientInstruction}"
    - Cost Breakdown: Materials: ${formatINR(cr.costEstimate.materialCost)}, Labour: ${formatINR(cr.costEstimate.labourCost)}, GST: ${cr.costEstimate.taxPercent}% -> Final: ${formatINR(cr.finalAmount)}
    - Payment: Paid ${formatINR(cr.paidAmount)}, Pending: ${formatINR(Math.max(0, cr.finalAmount - cr.paidAmount))}
    - Client Decision: ${cr.clientDecision || 'Pending'}${cr.clientDecisionName ? ` (by ${cr.clientDecisionName})` : ''}`,
          )
          .join('\n\n')
      : '  (No prior change requests logged for this project)';

  const versionList =
    projectVersions.length > 0
      ? projectVersions
          .map((v) => `  • Version v${v.versionNumber}: "${v.notes}" (Total: ${formatINR(v.totalValue)}, Snapshot items: ${v.itemsSnapshot.length})`)
          .join('\n')
      : '  (Initial baseline only)';

  return `ACTIVE PROJECT DOSSIER:
Project ID: ${project.id}
Project Name: ${project.name}
Client Name: ${project.clientName} (${project.clientEmail || 'No email on record'})
Site Location: ${project.location || 'Not specified'}
Project Status: ${project.status}
Original Contract Value: ${formatINR(project.originalContractValue)}
Timeline: Start: ${project.startDate || 'N/A'} | Expected Handover: ${project.expectedCompletionDate || 'N/A'}
Project Description: ${project.description || 'Turnkey construction / interior execution'}

RECORDED ORIGINAL BOQ SCOPE ITEMS (${projectScope.length} line items):
${scopeList}

SCOPE BASELINE VERSIONS:
${versionList}

EXISTING CHANGE ORDERS & CLIENT INSTRUCTIONS (${projectCRs.length} records):
${crList}
`;
}

/**
 * Sends messages to OpenRouter via the secure backend route (Vite dev middleware or Supabase Edge Function).
 * Never exposes OPENROUTER_API_KEY on the client.
 */
export async function sendOpenRouterChat(params: {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  projectContext: string;
  model: string;
  customApiKey?: string;
}): Promise<{ content: string; modelUsed: string; error?: string }> {
  const activeKey = params.customApiKey || localStorage.getItem('openrouter_api_key') || '';

  // If Supabase is configured, prioritize Supabase Edge Function
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase.functions.invoke('openrouter-chat', {
        body: {
          messages: params.messages,
          projectContext: params.projectContext,
          model: params.model,
          customApiKey: activeKey,
        },
      });

      if (!error && data?.choices?.[0]?.message?.content) {
        return {
          content: data.choices[0].message.content,
          modelUsed: data.model || params.model,
        };
      }

      if (data?.error === 'OPENROUTER_API_KEY_NOT_CONFIGURED') {
        throw new Error(data.message);
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      if (msg.includes('OPENROUTER_API_KEY_NOT_CONFIGURED')) {
        throw e;
      }
      // Fallback to local API endpoint if running locally
    }
  }

  // Local / standard backend route
  const res = await fetch('/api/openrouter-chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(activeKey ? { 'x-openrouter-key': activeKey } : {}),
    },
    body: JSON.stringify({
      messages: params.messages,
      projectContext: params.projectContext,
      model: params.model,
      customApiKey: activeKey,
    }),
  });

  const rawText = await res.text();
  let data: Record<string, any> = {};
  try {
    data = rawText ? JSON.parse(rawText) : {};
  } catch {
    throw new Error(
      `API route returned invalid JSON (HTTP ${res.status}). If deployed on Vercel, ensure /api/openrouter-chat serverless function is deployed and redeployed.`,
    );
  }

  if (!res.ok) {
    const errorMsg =
      data?.error === 'OPENROUTER_API_KEY_NOT_CONFIGURED'
        ? data.message
        : data?.details || data?.message || data?.error || `HTTP error ${res.status}`;
    throw new Error(errorMsg);
  }

  const choice = data?.choices?.[0]?.message?.content;
  if (!choice) {
    throw new Error('Received empty response from OpenRouter API.');
  }

  return {
    content: choice,
    modelUsed: data?.model || params.model,
  };
}

/**
 * Sends a chat message to the n8n webhook via the backend proxy.
 * The n8n workflow handles the AI logic on the server side.
 */
export async function sendN8nChat(params: {
  chatInput: string;
  projectContext: string;
  sessionId: string;
}): Promise<{ content: string; modelUsed: string }> {
  const res = await fetch('/api/n8n-chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chatInput: params.chatInput,
      projectContext: params.projectContext,
      sessionId: params.sessionId,
    }),
  });

  const rawText = await res.text();
  let data: Record<string, any> = {};
  try {
    data = rawText ? JSON.parse(rawText) : {};
  } catch {
    throw new Error(
      `API route returned invalid JSON (HTTP ${res.status}). If deployed on Vercel, ensure /api/openrouter-chat serverless function is deployed and redeployed.`,
    );
  }

  if (!res.ok) {
    throw new Error(data?.message || data?.error || `n8n webhook error (HTTP ${res.status})`);
  }

  // n8n can return in various formats — handle the common ones
  let outputText = '';
  if (typeof data === 'string') {
    outputText = data;
  } else if (data?.output) {
    outputText = data.output;
  } else if (data?.text) {
    outputText = data.text;
  } else if (data?.response) {
    outputText = data.response;
  } else if (data?.message) {
    outputText = data.message;
  } else if (Array.isArray(data) && data.length > 0) {
    // n8n sometimes returns array of items
    const first = data[0];
    outputText = first?.output || first?.text || first?.response || JSON.stringify(first);
  } else {
    outputText = JSON.stringify(data);
  }

  if (!outputText || outputText === '{}' || outputText === '[]') {
    throw new Error('Received empty response from n8n workflow.');
  }

  return {
    content: outputText,
    modelUsed: 'n8n Workflow AI',
  };
}
