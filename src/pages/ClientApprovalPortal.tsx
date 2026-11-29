import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  MapPin,
  Radar,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ChangeRequest, ScopeItem } from '../types';
import { calculateCostBreakdown, formatDate, formatDateTime, formatINR } from '../utils/format';
import { StatusBadge } from '../components/ui';

export const ClientApprovalPortal: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const { getApprovalPortalData, submitClientApproval } = useApp();

  const [loading, setLoading] = useState(true);
  const [payload, setPayload] = useState<{
    changeRequest: ChangeRequest;
    projectName: string;
    projectLocation: string;
    companyName: string;
    scopeItems: ScopeItem[];
  } | null>(null);

  const [clientName, setClientName] = useState('');
  const [comments, setComments] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      const data = await getApprovalPortalData(token);
      if (mounted) {
        setPayload(data);
        if (data?.changeRequest?.requestedBy) {
          setClientName(data.changeRequest.requestedBy);
        }
        setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [token, getApprovalPortalData]);

  const handleDecision = async (decision: 'Approved' | 'Rejected') => {
    if (!token) return;
    if (!clientName.trim()) {
      setError('Please enter your full name before submitting your decision.');
      return;
    }
    setError('');
    setSubmitting(true);
    const ok = await submitClientApproval(token, decision, clientName.trim(), comments.trim());
    if (ok) {
      const refreshed = await getApprovalPortalData(token);
      setPayload(refreshed);
    } else {
      setError('Unable to record decision. Please contact your contractor.');
    }
    setSubmitting(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-600 text-sm">
        Loading change order details...
      </div>
    );
  }

  if (!payload) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-xs">
          <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-3" />
          <h1 className="text-lg font-bold text-slate-900">Approval Link Not Found</h1>
          <p className="text-sm text-slate-600 mt-2">
            This change-order approval link is invalid or has expired. Please request a fresh link from your contractor.
          </p>
        </div>
      </div>
    );
  }

  const { changeRequest: cr, projectName, projectLocation, companyName, scopeItems } = payload;
  const breakdown = calculateCostBreakdown(cr.costEstimate);

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Top Header */}
        <div className="bg-[#0B192C] text-white rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center">
                <Radar className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs text-slate-300 uppercase tracking-wider font-medium">
                  Client Change-Order Approval
                </div>
                <div className="text-lg font-bold">{companyName}</div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-300">Reference Number</div>
              <div className="text-base font-bold text-blue-300">{cr.referenceNumber}</div>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold">{projectName}</h1>
              {projectLocation && (
                <p className="text-sm text-slate-300 flex items-center gap-1 mt-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {projectLocation}
                </p>
              )}
            </div>
            <StatusBadge status={cr.status} />
          </div>
        </div>

        {/* Recorded Decision Banner */}
        {cr.clientDecision && (
          <div
            className={`rounded-2xl p-5 border flex items-start gap-3 ${
              cr.clientDecision === 'Approved'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-red-50 border-red-200 text-red-900'
            }`}
          >
            {cr.clientDecision === 'Approved' ? (
              <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
            )}
            <div>
              <div className="font-semibold">
                {cr.clientDecision} by {cr.clientDecisionName}
              </div>
              <div className="text-xs opacity-80 mt-0.5">
                Recorded on {formatDateTime(cr.clientDecisionAt)}
              </div>
              {cr.clientDecisionComments && (
                <p className="text-sm mt-2">Comments: &ldquo;{cr.clientDecisionComments}&rdquo;</p>
              )}
            </div>
          </div>
        )}

        {/* Scope & Instruction Comparison */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 shadow-xs">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Change Request
            </div>
            <h2 className="text-lg font-bold text-slate-900 mt-1">{cr.title}</h2>
            <p className="text-xs text-slate-500 mt-1">
              Date Received: {formatDate(cr.dateReceived)} • Requested by: {cr.requestedBy || 'Client'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-xs font-semibold text-slate-500 uppercase mb-2">
                Original Scope Reference
              </div>
              {scopeItems.length > 0 ? (
                <ul className="space-y-1.5 text-sm text-slate-700">
                  {scopeItems.slice(0, 5).map((s) => (
                    <li key={s.id} className="flex justify-between gap-2">
                      <span>{s.itemName}</span>
                      <span className="font-medium text-slate-900">
                        {s.quantity} {s.unit}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-500">Original scope baseline on file.</p>
              )}
            </div>

            <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200">
              <div className="text-xs font-semibold text-blue-700 uppercase mb-2">
                Updated Client Instruction
              </div>
              <p className="text-sm font-medium text-slate-900">{cr.clientInstruction}</p>
              {cr.detailedDescription && (
                <p className="text-xs text-slate-600 mt-2">{cr.detailedDescription}</p>
              )}
            </div>
          </div>

          {/* Attachments */}
          {cr.attachments.length > 0 && (
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Supporting Documents &amp; Site Photos
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {cr.attachments.map((att) => (
                  <a
                    key={att.id}
                    href={att.url}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2.5 rounded-xl border border-slate-200 hover:border-blue-300 flex items-center gap-2 text-xs text-slate-700"
                  >
                    <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                    <span className="truncate">{att.name}</span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Cost Estimation */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <h3 className="text-base font-bold text-slate-900 mb-4">
            Estimated Additional Cost (INR)
          </h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Materials</span>
              <span>{formatINR(cr.costEstimate.materialCost)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Labour</span>
              <span>{formatINR(cr.costEstimate.labourCost)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Equipment &amp; Transportation</span>
              <span>
                {formatINR(cr.costEstimate.equipmentCost + cr.costEstimate.transportationCost)}
              </span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Other Expenses</span>
              <span>{formatINR(cr.costEstimate.otherExpenses)}</span>
            </div>
            {breakdown.discount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount</span>
                <span>- {formatINR(breakdown.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>GST / Tax ({cr.costEstimate.taxPercent}%)</span>
              <span>{formatINR(breakdown.taxAmount)}</span>
            </div>
            <div className="pt-3 border-t border-slate-200 flex justify-between text-base font-bold text-slate-900">
              <span>Total Additional Amount</span>
              <span className="text-blue-700">{formatINR(breakdown.finalAmount)}</span>
            </div>
          </div>
        </div>

        {/* Explicit Action Box */}
        {!cr.clientDecision && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-slate-900 font-bold">
              <ShieldCheck className="w-5 h-5 text-blue-600" />
              Submit Your Explicit Decision
            </div>
            <p className="text-xs text-slate-500">
              Opening this page does not record approval. Please enter your name and click Approve or Reject below.
            </p>
            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                {error}
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Your Full Name *
              </label>
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Enter your name"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Comments (Optional)
              </label>
              <textarea
                rows={3}
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder="Add any instructions or notes for the contractor..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDecision('Approved')}
                className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <CheckCircle2 className="w-4 h-4" />
                Approve Additional Work ({formatINR(breakdown.finalAmount)})
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDecision('Rejected')}
                className="sm:w-44 py-3 px-4 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-semibold text-sm transition flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <XCircle className="w-4 h-4" />
                Reject
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
