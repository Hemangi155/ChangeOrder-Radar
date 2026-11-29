// Supabase Edge Function: openrouter-chat
// Securely calls OpenRouter API server-side with real project knowledge context.
// Never exposes OPENROUTER_API_KEY to the frontend.

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { messages, projectContext, model = 'anthropic/claude-3.5-sonnet' } = await req.json();

    const openrouterApiKey = Deno.env.get('OPENROUTER_API_KEY');
    if (!openrouterApiKey) {
      return new Response(
        JSON.stringify({
          error: 'OPENROUTER_API_KEY_NOT_CONFIGURED',
          message:
            'OPENROUTER_API_KEY secret is not configured. Configure it in Supabase secrets via `supabase secrets set OPENROUTER_API_KEY=your_key` or in your local `.env`.',
        }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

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

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openrouterApiKey}`,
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

    if (!response.ok) {
      const errText = await response.text();
      return new Response(
        JSON.stringify({
          error: 'OPENROUTER_API_ERROR',
          status: response.status,
          details: errText,
        }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const data = await response.json();
    return new Response(JSON.stringify(data), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: 'INTERNAL_SERVER_ERROR', message: String(err) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
