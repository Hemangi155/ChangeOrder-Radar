import React, { useState } from 'react';
import { Download, FileText, QrCode, X } from 'lucide-react';
import { ChangeRequest, Project, UserProfile } from '../types';
import { formatDate, formatINR } from '../utils/format';

interface GstInvoiceModalProps {
  open: boolean;
  onClose: () => void;
  cr: ChangeRequest;
  project: Project;
  user: UserProfile | null;
}

export const GstInvoiceModal: React.FC<GstInvoiceModalProps> = ({
  open,
  onClose,
  cr,
  project,
  user,
}) => {
  const [gstType, setGstType] = useState<'intra' | 'inter'>('intra'); // intra = CGST+SGST (9%+9%), inter = IGST (18%)
  const [upiId, setUpiId] = useState('sharmabuildtech@icici');

  if (!open) return null;

  const taxableAmount = Math.max(0, cr.finalAmount / (1 + cr.costEstimate.taxPercent / 100));
  const totalTax = cr.finalAmount - taxableAmount;
  const cgst = totalTax / 2;
  const sgst = totalTax / 2;
  const igst = totalTax;

  // Generate UPI QR link for quick payment
  const upiUrl = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(user?.companyName || 'Contractor')}&am=${Math.round(cr.finalAmount)}&cu=INR&tn=${encodeURIComponent(`Payment for ${cr.referenceNumber}`)}`;
  const qrCodeImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(upiUrl)}`;

  const invoiceNumber = `INV-${cr.referenceNumber.replace('COR-', '')}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-[#0B192C] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-400" />
            <div>
              <h2 className="text-base font-bold">GST Proforma Tax Invoice</h2>
              <p className="text-[11px] text-slate-300">Compliant with Indian GST &amp; SAC 9954</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Invoice Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs text-slate-700">
          {/* Metadata bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div>
              <div className="font-bold text-slate-900 text-sm">{invoiceNumber}</div>
              <div className="text-slate-500">Date: {formatDate(new Date().toISOString())}</div>
            </div>
            <div>
              <span className="text-slate-500 mr-2">Tax Type:</span>
              <button
                type="button"
                onClick={() => setGstType('intra')}
                className={`px-2.5 py-1 rounded text-xs font-semibold mr-1.5 ${
                  gstType === 'intra'
                    ? 'bg-blue-600 text-white'
                    : 'bg-white border border-slate-300 text-slate-700'
                }`}
              >
                Intra-State (9% CGST + 9% SGST)
              </button>
              <button
                type="button"
                onClick={() => setGstType('inter')}
                className={`px-2.5 py-1 rounded text-xs font-semibold ${
                  gstType === 'inter'
                    ? 'bg-blue-600 text-white'
                    : 'bg-white border border-slate-300 text-slate-700'
                }`}
              >
                Inter-State (18% IGST)
              </button>
            </div>
          </div>

          {/* Supplier vs Client Info */}
          <div className="grid grid-cols-2 gap-6">
            <div className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-1">
              <div className="font-bold text-slate-900 uppercase tracking-wider text-[11px] text-blue-700">
                Service Provider (Contractor)
              </div>
              <div className="font-bold text-slate-800 text-sm">
                {user?.companyName || 'Sharma BuildTech & Interiors'}
              </div>
              <div>GSTIN: <span className="font-mono font-semibold">{user?.gstNumber || '27AABCS1429B1Z5'}</span></div>
              <div>Contact: {user?.phone || '+91 98204 55120'}</div>
              <div>State: Maharashtra (Code: 27)</div>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-1">
              <div className="font-bold text-slate-900 uppercase tracking-wider text-[11px] text-blue-700">
                Billed To (Client)
              </div>
              <div className="font-bold text-slate-800 text-sm">{project.clientName}</div>
              <div>Project: {project.name}</div>
              <div>Site Location: {project.location || 'Pune / Bengaluru'}</div>
              <div>Client Email: {project.clientEmail || 'client@example.com'}</div>
            </div>
          </div>

          {/* Itemized Table */}
          <table className="w-full border border-slate-200 rounded-xl overflow-hidden text-left">
            <thead className="bg-slate-100 text-[11px] font-semibold text-slate-700 border-b border-slate-200">
              <tr>
                <th className="p-2.5">Description of Extra Work</th>
                <th className="p-2.5">SAC Code</th>
                <th className="p-2.5 text-right">Taxable Amount</th>
                <th className="p-2.5 text-right">Tax (18%)</th>
                <th className="p-2.5 text-right">Total (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="p-2.5">
                  <div className="font-semibold text-slate-900">{cr.title}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{cr.clientInstruction}</div>
                </td>
                <td className="p-2.5 font-mono">9954</td>
                <td className="p-2.5 text-right font-medium">{formatINR(taxableAmount)}</td>
                <td className="p-2.5 text-right text-slate-600">{formatINR(totalTax)}</td>
                <td className="p-2.5 text-right font-bold text-slate-900">
                  {formatINR(cr.finalAmount)}
                </td>
              </tr>
            </tbody>
          </table>

          {/* Tax Breakdown & UPI QR Code */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            {/* UPI QR Payment Card */}
            <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/50 flex items-center gap-3">
              <img
                src={qrCodeImageUrl}
                alt="UPI Payment QR Code"
                className="w-24 h-24 rounded-lg border border-emerald-200 bg-white p-1"
              />
              <div className="space-y-1">
                <div className="font-bold text-emerald-900 flex items-center gap-1">
                  <QrCode className="w-4 h-4 text-emerald-700" />
                  Scan &amp; Pay via UPI
                </div>
                <div className="text-[11px] text-slate-600">
                  Amount: <strong className="text-emerald-800">{formatINR(cr.finalAmount)}</strong>
                </div>
                <input
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="your-vpa@bank"
                  className="px-2 py-1 rounded border border-emerald-300 text-[11px] w-full font-mono bg-white"
                />
              </div>
            </div>

            {/* Calculations */}
            <div className="space-y-1.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex justify-between text-slate-600">
                <span>Taxable Value:</span>
                <span>{formatINR(taxableAmount)}</span>
              </div>
              {gstType === 'intra' ? (
                <>
                  <div className="flex justify-between text-slate-600">
                    <span>CGST (9%):</span>
                    <span>{formatINR(cgst)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>SGST (9%):</span>
                    <span>{formatINR(sgst)}</span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between text-slate-600">
                  <span>IGST (18%):</span>
                  <span>{formatINR(igst)}</span>
                </div>
              )}
              <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-sm text-slate-900">
                <span>Total Invoice Amount:</span>
                <span className="text-blue-700">{formatINR(cr.finalAmount)}</span>
              </div>
              <div className="flex justify-between text-emerald-700 text-[11px] pt-1">
                <span>Payment Received:</span>
                <span>{formatINR(cr.paidAmount)}</span>
              </div>
              <div className="flex justify-between text-amber-700 font-semibold text-[11px]">
                <span>Balance Due:</span>
                <span>{formatINR(Math.max(0, cr.finalAmount - cr.paidAmount))}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Print / Save Invoice
          </button>
        </div>
      </div>
    </div>
  );
};
