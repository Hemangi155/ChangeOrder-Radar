// Supabase Edge Function: compare-scope
// Securely calls Google Gemini API server-side to compare Original Scope vs New Client Instructions.
// Never exposes GEMINI_API_KEY to the frontend.

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ScopeItemInput {
  item_name: string;
  description?: string;
  quantity: number;
  unit: string;
  category?: string;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { projectName, originalScope, clientInstruction, detailedDescription } = await req.json();

    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
    if (!geminiApiKey) {
      return new Response(
        JSON.stringify({
          error: 'GEMINI_API_KEY_NOT_CONFIGURED',
          message: 'GEMINI_API_KEY secret is not configured in Supabase Edge Functions.',
        }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const scopeSummary = (originalScope as ScopeItemInput[])
      .map(
        (item, idx) =>
          `${idx + 1}. ${item.item_name} — ${item.quantity} ${item.unit}${item.description ? ` (${item.description})` : ''}`,
      )
      .join('\n');

    const systemPrompt = `You are a construction scope-comparison assistant for Indian construction & interior contractors.
Compare the ORIGINAL SCOPE OF WORK against the NEW CLIENT INSTRUCTION.

STRICT RULES:
1. NEVER invent missing project details, dimensions, or specifications.
2. NEVER invent or fabricate material prices, labour rates, or rupee amounts.
3. Clearly distinguish observed facts from assumptions.
4. Return ONLY valid JSON matching the exact schema below.

JSON SCHEMA:
{
  "summary": "Brief 1-2 sentence overview of the scope change.",
  "comparisons": [
    {
      "changeType": "Additional Work" | "Modified Work" | "Removed Work" | "Unchanged Work",
      "originalRequirement": "Exact original scope item or 'Not in original scope'",
      "updatedRequirement": "Exact updated requirement from client instruction",
      "difference": "Concise delta, e.g. '+2 rooms' or 'Material upgraded'",
      "explanation": "Clear factual explanation of what changed.",
      "confidence": "High" | "Medium" | "Low"
    }
  ],
  "missingInformation": ["List of unclear specs, dimensions, brands, or site conditions"],
  "potentialCostImplications": ["Qualitative cost drivers without inventing rupee rates, e.g. 'Additional material quantity and labour days required'"],
  "clarificationQuestions": ["Specific questions contractor should ask client before quoting"],
  "assumptions": ["Any assumptions made due to incomplete text"]
}`;

    const userPrompt = `Project: ${projectName || 'Construction Project'}

ORIGINAL SCOPE OF WORK:
${scopeSummary || 'No original scope items recorded.'}

NEW CLIENT INSTRUCTION:
${clientInstruction}

ADDITIONAL DETAILS:
${detailedDescription || 'None provided.'}`;

    const model = Deno.env.get('GEMINI_MODEL') || 'gemini-2.5-flash';
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiApiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            { role: 'user', parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] },
          ],
          generationConfig: {
            temperature: 0.15,
            responseMimeType: 'application/json',
          },
        }),
      },
    );

    if (!response.ok) {
      const errText = await response.text();
      return new Response(
        JSON.stringify({ error: 'GEMINI_API_ERROR', details: errText }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsed = JSON.parse(rawText);

    return new Response(
      JSON.stringify({
        mode: 'gemini-live',
        model,
        generatedAt: new Date().toISOString(),
        result: parsed,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: 'INTERNAL_ERROR', message: String(err) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
