import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Bot,
  Calculator,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileDown,
  FileText,
  History,
  IndianRupee,
  Link2,
  MessageCircle,
  Receipt,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ChangeRequestStatus, CostEstimate } from '../types';
import { Card, PriorityBadge, StatusBadge } from '../components/ui';
import { calculateCostBreakdown, formatDate, formatDateTime, formatINR } from '../utils/format';
import { runScopeComparison } from '../lib/scopeComparison';
import { downloadChangeOrderPDF } from '../lib/pdfReport';
import { GstInvoiceModal } from '../components/GstInvoiceModal';

const STATUS_OPTIONS: ChangeRequestStatus[] = [
  'Draft',
  'Pending Review',
  'Pending Approval',
  'Approved',
  'Rejected',
  'In Progress',
  'Completed',
  'Payment Pending',
  'Partially Paid',
  'Paid',
];

export const ChangeRequestDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const {
    user,
    projects,
    scopeItems,
    changeRequests,
    activityLogs,
    updateChangeRequest,
    updateChangeRequestStatus,
    recordPayment,
    generateApprovalLink,
  } = useApp();

  const cr = changeRequests.find((c) => c.id === id);
  const project = projects.find((p) => p.id === cr?.projectId);
  const projectScope = useMemo(
    () => scopeItems.filter((s) => s.projectId === cr?.projectId),
    [scopeItems, cr?.projectId],
  );
  const crActivity = useMemo(
    () => activityLogs.filter((a) => a.changeRequestId === id),
    [activityLogs, id],
  );

  const [comparing, setComparing] = useState(false);
  const [showGstModal, setShowGstModal] = useState(false);
  const [costForm, setCostForm] = useState<CostEstimate>(
    cr?.costEstimate || {
      materialCost: 0,
      labourCost: 0,
      equipmentCost: 0,
      transportationCost: 0,
      otherExpenses: 0,
      taxPercent: 18,
      discountAmount: 0,
    },
  );
  const [costSaved, setCostSaved] = useState(false);
  const [paymentInput, setPaymentInput] = useState('');
  const [paymentNote, setPaymentNote] = useState('');
  const [approvalUrl, setApprovalUrl] = useState(
    cr?.approvalToken ? `${window.location.origin}/approve/${cr.approvalToken}` : '',
  );
  const [copied, setCopied] = useState(false);

  if (!cr || !project) {
    return (
      <div className="text-center py-16">
        <p className="text-slate-600">Change request not found.</p>
        <Link to="/app/change-requests" className="text-blue-600 text-sm font-medium mt-2 inline-block">
          ← Back to Change Requests
        </Link>
      </div>
    );
  }

  const breakdown = calculateCostBreakdown(costForm);
  const balancePending = Math.max(0, cr.finalAmount - cr.paidAmount);

  const handleRunComparison = async () => {
    setComparing(true);
    const result = await runScopeComparison({
      projectName: project.name,
      originalScope: projectScope,
      clientInstruction: cr.clientInstruction,
      detailedDescription: cr.detailedDescription,
    });
    await updateChangeRequest(cr.id, { aiComparison: result });
    setComparing(false);
  };

  const handleToggleReviewed = async () => {
    if (!cr.aiComparison) return;
    await updateChangeRequest(cr.id, {
      aiComparison: {
        ...cr.aiComparison,
        reviewedByContractor: !cr.aiComparison.reviewedByContractor,
      },
    });
  };

  const handleSaveCost = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateChangeRequest(cr.id, { costEstimate: costForm });
    setCostSaved(true);
    setTimeout(() => setCostSaved(false), 2000);
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(paymentInput);
    if (!amt || amt <= 0) return;
    await recordPayment(cr.id, amt, paymentNote);
    setPaymentInput('');
    setPaymentNote('');
  };

  const handleGenerateLink = async () => {
    const link = await generateApprovalLink(cr.id);
    setApprovalUrl(link);
  };

  const handleCopy = () => {
    if (!approvalUrl) return;
    navigator.clipboard.writeText(approvalUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/app/change-requests"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Change Requests
        </Link>
        <div className="flex items-center gap-2">
          <Link
            to={`/app/ai-assistant?projectId=${project.id}&prompt=${encodeURIComponent(`Analyze change order ${cr.referenceNumber} ("${cr.title}"): "${cr.clientInstruction}". Identify hidden extra work and cost drivers in INR.`)}`}
            className="px-3.5 py-2 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 text-xs font-semibold inline-flex items-center gap-1.5 transition"
          >
            <Bot className="w-3.5 h-3.5 text-indigo-600" />
            Analyze in AI Assistant
          </Link>
          <button
            type="button"
            onClick={() => setShowGstModal(true)}
            className="px-3.5 py-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 hover:bg-amber-100 text-xs font-semibold inline-flex items-center gap-1.5 transition"
          >
            <Receipt className="w-3.5 h-3.5 text-amber-600" />
            GST Invoice
          </button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`Namaste ${cr.requestedBy || project.clientName} ji,\n\nChange Order ${cr.referenceNumber} - "${cr.title}" has been raised.\n\nAmount: ₹${cr.finalAmount.toLocaleString('en-IN')}\n\nKindly review and approve:\n${approvalUrl || `${window.location.origin}/approve/${cr.approvalToken || 'pending'}`}`)}`}
            target="_blank"
            rel="noreferrer"
            className="px-3.5 py-2 rounded-lg bg-green-50 border border-green-200 text-green-800 hover:bg-green-100 text-xs font-semibold inline-flex items-center gap-1.5 transition"
          >
            <MessageCircle className="w-3.5 h-3.5 text-green-600" />
            WhatsApp Share
          </a>
          <button
            type="button"
            onClick={() =>
              downloadChangeOrderPDF(cr, project, user?.companyName || 'ChangeOrder Radar', projectScope)
            }
            className="px-4 py-2 rounded-lg bg-[#0B192C] hover:bg-[#13294B] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
          >
            <FileDown className="w-4 h-4" />
            Download PDF Report
          </button>
        </div>
      </div>

      {/* Header Card */}
      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-sm font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-md">
                {cr.referenceNumber}
              </span>
              <StatusBadge status={cr.status} />
              <PriorityBadge priority={cr.priority} />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">{cr.title}</h1>
            <p className="text-xs text-slate-500">
              Project:{' '}
              <Link to={`/app/projects/${project.id}`} className="text-blue-600 hover:underline font-medium">
                {project.name}
              </Link>{' '}
              • Received {formatDate(cr.dateReceived)} • Requested by {cr.requestedBy}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-slate-500">Status:</label>
            <select
              value={cr.status}
              onChange={(e) => updateChangeRequestStatus(cr.id, e.target.value as ChangeRequestStatus)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
            >
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5 pt-5 border-t border-slate-100">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xs font-semibold text-slate-500 uppercase mb-1.5">
              Client Instruction
            </div>
            <p className="text-sm font-medium text-slate-900">{cr.clientInstruction}</p>
            {cr.detailedDescription && (
              <p className="text-xs text-slate-600 mt-2">{cr.detailedDescription}</p>
            )}
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xs font-semibold text-slate-500 uppercase mb-1.5">
              Internal Contractor Notes
            </div>
            <p className="text-sm text-slate-700">{cr.internalNotes || 'No internal notes recorded.'}</p>
          </div>
        </div>

        {cr.attachments.length > 0 && (
          <div className="mt-4">
            <div className="text-xs font-semibold text-slate-500 uppercase mb-2">
              Visual Evidence &amp; Attachments
            </div>
            <div className="flex flex-wrap gap-3">
              {cr.attachments.map((att) => (
                <a
                  key={att.id}
                  href={att.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:border-blue-300 text-xs"
                >
                  <FileText className="w-4 h-4 text-blue-600" />
                  <span>{att.name}</span>
                </a>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* AI-Powered Scope Comparison */}
      <Card className="p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-blue-600" />
              <h2 className="text-lg font-bold text-slate-900">AI-Assisted Scope Comparison</h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Compares recorded original scope ({projectScope.length} items) against the new client instruction.
            </p>
          </div>
          <button
            type="button"
            disabled={comparing}
            onClick={handleRunComparison}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition inline-flex items-center gap-1.5 disabled:opacity-60"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {comparing
              ? 'Comparing Scope...'
              : cr.aiComparison
                ? 'Re-run Comparison'
                : 'Run AI Scope Comparison'}
          </button>
        </div>

        {cr.aiComparison ? (
          <div className="space-y-4">
            {/* Mode badge */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div className="flex items-center gap-2">
                <span
                  className={`px-2 py-0.5 rounded font-semibold ${
                    cr.aiComparison.mode === 'gemini-live'
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {cr.aiComparison.mode === 'gemini-live'
                    ? `Gemini Live (${cr.aiComparison.model})`
                    : 'Demo Rule-Based Comparison (Gemini API not configured)'}
                </span>
                <span className="text-slate-500">
                  Generated {formatDateTime(cr.aiComparison.generatedAt)}
                </span>
              </div>
              <label className="inline-flex items-center gap-2 font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cr.aiComparison.reviewedByContractor}
                  onChange={handleToggleReviewed}
                  className="rounded border-slate-300 text-blue-600"
                />
                Marked as Reviewed by Contractor
              </label>
            </div>

            <p className="text-sm text-slate-800 font-medium">{cr.aiComparison.summary}</p>

            {/* Comparison Table */}
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">Change Type</th>
                    <th className="py-2.5 px-3 font-semibold">Original Requirement</th>
                    <th className="py-2.5 px-3 font-semibold">Updated Requirement</th>
                    <th className="py-2.5 px-3 font-semibold">Difference</th>
                    <th className="py-2.5 px-3 font-semibold">Confidence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {cr.aiComparison.comparisons.map((c, idx) => (
                    <tr key={idx}>
                      <td className="py-3 px-3 font-semibold text-slate-900 whitespace-nowrap">
                        {c.changeType}
                      </td>
                      <td className="py-3 px-3 text-slate-600">{c.originalRequirement}</td>
                      <td className="py-3 px-3 text-slate-900 font-medium">{c.updatedRequirement}</td>
                      <td className="py-3 px-3 font-bold text-blue-700 whitespace-nowrap">
                        {c.difference}
                      </td>
                      <td className="py-3 px-3 text-xs">{c.confidence}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200">
                <div className="font-bold text-amber-900 mb-1.5">Missing Details &amp; Assumptions</div>
                <ul className="list-disc pl-4 space-y-1 text-amber-900">
                  {[...cr.aiComparison.missingInformation, ...cr.aiComparison.assumptions].map(
                    (item, i) => (
                      <li key={i}>{item}</li>
                    ),
                  )}
                </ul>
              </div>
              <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200">
                <div className="font-bold text-blue-900 mb-1.5">
                  Cost Implications &amp; Clarification Questions
                </div>
                <ul className="list-disc pl-4 space-y-1 text-blue-900">
                  {[
                    ...cr.aiComparison.potentialCostImplications,
                    ...cr.aiComparison.clarificationQuestions,
                  ].map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex items-start gap-2 text-[11px] text-slate-500 bg-slate-50 p-3 rounded-lg border border-slate-200">
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <span>
                AI comparison is assistance only—not legal advice, fabricated pricing, or proof of contractual agreement. Contractor review and explicit client approval are required.
              </span>
            </div>
          </div>
        ) : (
          <div className="p-6 rounded-xl bg-slate-50 border border-dashed border-slate-300 text-center text-sm text-slate-500">
            Click &ldquo;Run AI Scope Comparison&rdquo; to automatically compare the client instruction against your original scope.
          </div>
        )}
      </Card>

      {/* Cost Estimation + Client Approval + Payment Tracking */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Cost Estimation Module */}
        <Card className="lg:col-span-7 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Calculator className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-bold text-slate-900">Cost Estimation (INR ₹)</h2>
          </div>
          <form onSubmit={handleSaveCost} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              {[
                { key: 'materialCost', label: 'Material Cost (₹)' },
                { key: 'labourCost', label: 'Labour Cost (₹)' },
                { key: 'equipmentCost', label: 'Equipment Cost (₹)' },
                { key: 'transportationCost', label: 'Transportation Cost (₹)' },
                { key: 'otherExpenses', label: 'Other Expenses (₹)' },
                { key: 'discountAmount', label: 'Discount (₹)' },
                { key: 'taxPercent', label: 'Tax / GST (%)' },
              ].map((field) => (
                <div key={field.key}>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    {field.label}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={costForm[field.key as keyof CostEstimate]}
                    onChange={(e) =>
                      setCostForm((prev) => ({
                        ...prev,
                        [field.key]: Number(e.target.value) || 0,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              ))}
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatINR(breakdown.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Discount</span>
                <span>- {formatINR(breakdown.discount)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Tax ({costForm.taxPercent}%)</span>
                <span>{formatINR(breakdown.taxAmount)}</span>
              </div>
              <div className="pt-2 border-t border-slate-200 flex justify-between text-base font-bold text-slate-900">
                <span>Final Additional Amount</span>
                <span className="text-blue-700">{formatINR(breakdown.finalAmount)}</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#0B192C] hover:bg-[#13294B] text-white text-sm font-semibold transition"
              >
                Save Cost Estimate
              </button>
              {costSaved && (
                <span className="text-xs font-medium text-emerald-700 inline-flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" /> Saved
                </span>
              )}
            </div>
          </form>
        </Card>

        {/* Client Approval Portal + Payment Tracking */}
        <div className="lg:col-span-5 space-y-6">
          <Card className="p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Link2 className="w-5 h-5 text-blue-600" />
              <h2 className="text-base font-bold text-slate-900">Client Approval Link</h2>
            </div>
            <p className="text-xs text-slate-600">
              Share this unique link with your client. They can inspect the scope &amp; cost and approve or reject without creating an account.
            </p>
            {approvalUrl ? (
              <div className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <input
                    readOnly
                    value={approvalUrl}
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-700"
                  />
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="px-3 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-medium inline-flex items-center gap-1"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <Link
                  to={`/approve/${cr.approvalToken}`}
                  target="_blank"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                >
                  Open Client Approval View <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleGenerateLink}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
              >
                Generate Secure Approval Link
              </button>
            )}

            {cr.clientDecision && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                <strong>Client Decision:</strong> {cr.clientDecision} by {cr.clientDecisionName} on{' '}
                {formatDateTime(cr.clientDecisionAt)}
                {cr.clientDecisionComments && <div className="mt-1">&ldquo;{cr.clientDecisionComments}&rdquo;</div>}
              </div>
            )}
          </Card>

          <Card className="p-6 space-y-4">
            <div className="flex items-center gap-2">
              <IndianRupee className="w-5 h-5 text-emerald-600" />
              <h2 className="text-base font-bold text-slate-900">Payment Tracking</h2>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-50">
                <div className="text-slate-500">Paid So Far</div>
                <div className="text-base font-bold text-emerald-700 mt-0.5">
                  {formatINR(cr.paidAmount)}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50">
                <div className="text-slate-500">Balance Pending</div>
                <div className="text-base font-bold text-amber-700 mt-0.5">
                  {formatINR(balancePending)}
                </div>
              </div>
            </div>
            <form onSubmit={handleRecordPayment} className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={1}
                  placeholder="Amount (₹)"
                  value={paymentInput}
                  onChange={(e) => setPaymentInput(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
                <input
                  type="text"
                  placeholder="Ref / UPI / NEFT note"
                  value={paymentNote}
                  onChange={(e) => setPaymentNote(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                Record Payment Received
              </button>
            </form>
          </Card>
        </div>
      </div>

      {/* Status & Activity History */}
      <Card className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <History className="w-4 h-4 text-blue-600" />
          <h2 className="text-base font-bold text-slate-900">Change Request History</h2>
        </div>
        {crActivity.length === 0 ? (
          <p className="text-xs text-slate-500">No activity recorded yet.</p>
        ) : (
          <div className="space-y-3">
            {crActivity.map((act) => (
              <div key={act.id} className="text-xs border-l-2 border-blue-200 pl-3 py-0.5">
                <div className="font-semibold text-slate-900">{act.action}</div>
                <div className="text-slate-600">{act.details}</div>
                <div className="text-slate-400 mt-0.5">
                  {act.actorName} • {formatDateTime(act.createdAt)}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* GST Invoice Modal */}
      <GstInvoiceModal
        open={showGstModal}
        onClose={() => setShowGstModal(false)}
        cr={cr}
        project={project}
        user={user || null}
      />
    </div>
  );
};
