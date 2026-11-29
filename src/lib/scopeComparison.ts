import { supabase, isSupabaseConfigured } from './supabase';
import { ScopeComparisonEntry, ScopeComparisonResult, ScopeItem } from '../types';

interface CompareParams {
  projectName: string;
  originalScope: ScopeItem[];
  clientInstruction: string;
  detailedDescription?: string;
}

/**
 * Calls Supabase Edge Function `compare-scope` (which invokes Google Gemini securely server-side).
 * If Supabase or GEMINI_API_KEY is not configured, falls back to a clearly labeled
 * deterministic rule-based comparison mode without fabricating prices or missing specs.
 */
export async function runScopeComparison(
  params: CompareParams,
): Promise<ScopeComparisonResult> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase.functions.invoke('compare-scope', {
        body: {
          projectName: params.projectName,
          originalScope: params.originalScope.map((s) => ({
            item_name: s.itemName,
            description: s.description,
            quantity: s.quantity,
            unit: s.unit,
            category: s.category,
          })),
          clientInstruction: params.clientInstruction,
          detailedDescription: params.detailedDescription || '',
        },
      });

      if (!error && data?.mode === 'gemini-live' && data?.result) {
        return {
          mode: 'gemini-live',
          model: data.model || 'gemini-2.5-flash',
          generatedAt: data.generatedAt || new Date().toISOString(),
          reviewedByContractor: false,
          summary: data.result.summary || 'Scope comparison completed.',
          comparisons: Array.isArray(data.result.comparisons)
            ? data.result.comparisons
            : [],
          missingInformation: Array.isArray(data.result.missingInformation)
            ? data.result.missingInformation
            : [],
          potentialCostImplications: Array.isArray(
            data.result.potentialCostImplications,
          )
            ? data.result.potentialCostImplications
            : [],
          clarificationQuestions: Array.isArray(
            data.result.clarificationQuestions,
          )
            ? data.result.clarificationQuestions
            : [],
          assumptions: Array.isArray(data.result.assumptions)
            ? data.result.assumptions
            : [],
        };
      }
    } catch {
      // Fall through to deterministic demo rule-based comparison
    }
  }

  return runDeterministicRuleBasedComparison(params);
}

/**
 * Deterministic rule-based comparison used when Gemini API / Edge Function is unavailable.
 * Never fabricates prices or unstated specifications.
 */
export function runDeterministicRuleBasedComparison(
  params: CompareParams,
): ScopeComparisonResult {
  const instructionLower = params.clientInstruction.toLowerCase();
  const comparisons: ScopeComparisonEntry[] = [];
  const missingInformation: string[] = [];
  const potentialCostImplications: string[] = [];
  const clarificationQuestions: string[] = [];
  const assumptions: string[] = [];

  // Extract numbers mentioned in the instruction
  const numberMatches = params.clientInstruction.match(/\d+(?:,\d+)*(?:\.\d+)?/g) || [];
  const extractedNums = numberMatches.map((n) => Number(n.replace(/,/g, '')));

  let matchedAnyScope = false;

  for (const item of params.originalScope) {
    const keywords = item.itemName
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 3);

    const isMentioned = keywords.some((kw) => instructionLower.includes(kw));
    if (!isMentioned) continue;

    matchedAnyScope = true;
    const isRemoval =
      instructionLower.includes('remove') ||
      instructionLower.includes('cancel') ||
      instructionLower.includes('drop') ||
      instructionLower.includes('exclude');

    // Find a plausible updated quantity from instruction
    const newQty = extractedNums.find((n) => n !== item.quantity) ?? extractedNums[0];

    if (isRemoval) {
      comparisons.push({
        changeType: 'Removed Work',
        originalRequirement: `${item.itemName}: ${item.quantity} ${item.unit}`,
        updatedRequirement: params.clientInstruction,
        difference: `Potential reduction/removal from ${item.quantity} ${item.unit}`,
        explanation: `The client instruction references "${item.itemName}" with removal/cancellation keywords.`,
        confidence: 'Medium',
      });
      potentialCostImplications.push(
        `Possible deduction or restocking impact for "${item.itemName}" depending on material procurement status.`,
      );
    } else if (newQty !== undefined && newQty > item.quantity) {
      const delta = newQty - item.quantity;
      comparisons.push({
        changeType: 'Additional Work',
        originalRequirement: `${item.itemName}: ${item.quantity} ${item.unit}`,
        updatedRequirement: `${item.itemName}: ${newQty} ${item.unit}`,
        difference: `+${delta} ${item.unit}`,
        explanation: `The updated instruction increases "${item.itemName}" from ${item.quantity} ${item.unit} to ${newQty} ${item.unit} (an addition of ${delta} ${item.unit}).`,
        confidence: 'High',
      });
      potentialCostImplications.push(
        `Additional material quantity (+${delta} ${item.unit}) and extra labour hours required for ${item.itemName}.`,
      );
    } else if (newQty !== undefined && newQty < item.quantity) {
      const delta = item.quantity - newQty;
      comparisons.push({
        changeType: 'Modified Work',
        originalRequirement: `${item.itemName}: ${item.quantity} ${item.unit}`,
        updatedRequirement: `${item.itemName}: ${newQty} ${item.unit}`,
        difference: `-${delta} ${item.unit}`,
        explanation: `The updated instruction reduces "${item.itemName}" from ${item.quantity} ${item.unit} to ${newQty} ${item.unit}.`,
        confidence: 'Medium',
      });
    } else {
      comparisons.push({
        changeType: 'Modified Work',
        originalRequirement: `${item.itemName}: ${item.quantity} ${item.unit}`,
        updatedRequirement: params.clientInstruction,
        difference: 'Specification or scope modification',
        explanation: `The client instruction modifies "${item.itemName}" without a clear numeric quantity delta.`,
        confidence: 'Medium',
      });
      potentialCostImplications.push(
        `Specification change on "${item.itemName}" may affect material grade, wastage, or labour time.`,
      );
    }
  }

  if (!matchedAnyScope) {
    comparisons.push({
      changeType: 'Additional Work',
      originalRequirement: 'Not present in original recorded scope',
      updatedRequirement: params.clientInstruction,
      difference: 'New scope item / instruction',
      explanation:
        'The client instruction does not match existing line items in the original scope and appears to be new additional work.',
      confidence: 'Medium',
    });
    potentialCostImplications.push(
      'New unbudgeted work item requiring material, labour, and timeline assessment.',
    );
  }

  // Check for missing specification details
  if (!/(brand|make|grade|finish|thickness|mm|sq\s*ft|sqft|rooms|brand)/i.test(params.clientInstruction)) {
    missingInformation.push(
      'Material brand, grade, or finish specification is not stated in the client instruction.',
    );
  }
  if (!/(date|deadline|timeline|days|week)/i.test(params.clientInstruction)) {
    missingInformation.push(
      'Impact on project completion timeline or handover date is not specified.',
    );
  }

  clarificationQuestions.push(
    'Should the additional work use the same material brand/grade as the original contract?',
    'Will the expected completion date be extended to accommodate this extra work?',
    'Is site access and electrical/water readiness confirmed for the updated area?',
  );

  assumptions.push(
    'Rule-based demo comparison matches keywords against recorded original scope items; contractor verification is required.',
    'No unit prices or market rates were estimated or assumed by the comparison engine.',
  );

  return {
    mode: 'demo-rule-based',
    generatedAt: new Date().toISOString(),
    reviewedByContractor: false,
    summary: `Identified ${comparisons.length} scope change item(s) by comparing the client instruction against ${params.originalScope.length} original scope item(s).`,
    comparisons,
    missingInformation,
    potentialCostImplications,
    clarificationQuestions,
    assumptions,
  };
}
