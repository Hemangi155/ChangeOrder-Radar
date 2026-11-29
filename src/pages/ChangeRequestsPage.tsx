import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ClipboardList,
  FileText,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AttachmentItem, ChangeRequestPriority, ChangeRequestStatus } from '../types';
import { Card, Modal, PriorityBadge, StatusBadge } from '../components/ui';
import { formatDate, formatINR } from '../utils/format';

const ALL_STATUSES: Array<'All' | ChangeRequestStatus> = [
  'All',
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

export const ChangeRequestsPage: React.FC = () => {
  const { projects, changeRequests, createChangeRequest, uploadFile } = useApp();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialProj = searchParams.get('projectId') || '';
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ChangeRequestStatus>('All');
  const [modalOpen, setModalOpen] = useState(Boolean(initialProj));

  // New Change Request form
  const [projectId, setProjectId] = useState(initialProj || projects[0]?.id || '');
  const [title, setTitle] = useState('');
  const [clientInstruction, setClientInstruction] = useState('');
  const [detailedDescription, setDetailedDescription] = useState('');
  const [dateReceived, setDateReceived] = useState(new Date().toISOString().slice(0, 10));
  const [requestedBy, setRequestedBy] = useState('');
  const [priority, setPriority] = useState<ChangeRequestPriority>('Medium');
  const [internalNotes, setInternalNotes] = useState('');
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [uploading, setUploading] = useState(false);

  const filtered = useMemo(() => {
    return changeRequests.filter((cr) => {
      const matchesStatus = statusFilter === 'All' || cr.status === statusFilter;
      const q = search.trim().toLowerCase();
      const proj = projects.find((p) => p.id === cr.projectId);
      const matchesSearch =
        !q ||
        cr.referenceNumber.toLowerCase().includes(q) ||
        cr.title.toLowerCase().includes(q) ||
        cr.clientInstruction.toLowerCase().includes(q) ||
        (proj?.name || '').toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [changeRequests, projects, statusFilter, search]);

  const handleAttachmentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    const added: AttachmentItem[] = [];
    for (const file of Array.from(files)) {
      const url = await uploadFile(file, 'attachments');
      const isImage = file.type.startsWith('image/');
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      added.push({
        id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        url,
        type: isImage ? 'image' : isPdf ? 'pdf' : 'drawing',
        size: file.size,
        uploadedAt: new Date().toISOString(),
      });
    }
    setAttachments((prev) => [...prev, ...added]);
    setUploading(false);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetProjectId = projectId || projects[0]?.id;
    if (!targetProjectId) return;
    const proj = projects.find((p) => p.id === targetProjectId);
    const created = await createChangeRequest({
      projectId: targetProjectId,
      title,
      clientInstruction,
      detailedDescription,
      dateReceived,
      requestedBy: requestedBy || proj?.clientName || 'Client',
      priority,
      status: 'Draft',
      internalNotes,
      attachments,
      costEstimate: {
        materialCost: 0,
        labourCost: 0,
        equipmentCost: 0,
        transportationCost: 0,
        otherExpenses: 0,
        taxPercent: 18,
        discountAmount: 0,
      },
      aiComparison: null,
      clientDecision: null,
    });
    setModalOpen(false);
    navigate(`/app/change-requests/${created.id}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Change Requests</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Document new client instructions, run AI scope comparison, estimate INR costs, and collect approvals.
          </p>
        </div>
        <button
          type="button"
          disabled={projects.length === 0}
          onClick={() => {
            if (!projectId && projects[0]) setProjectId(projects[0].id);
            setModalOpen(true);
          }}
          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition inline-flex items-center gap-2 disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          New Change Request
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by COR#, title, instruction, or project..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-white text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'All' | ChangeRequestStatus)}
          className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm"
        >
          {ALL_STATUSES.map((s) => (
            <option key={s} value={s}>
              Status: {s}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <Card className="p-12 text-center">
          <ClipboardList className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-900">No change requests found</h3>
          <p className="text-sm text-slate-500 mt-1">
            {projects.length === 0
              ? 'Create a project first before logging a change request.'
              : 'Log your first client instruction to track scope and cost changes.'}
          </p>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr className="text-left text-xs text-slate-500">
                  <th className="py-3 px-4 font-semibold">Ref #</th>
                  <th className="py-3 px-4 font-semibold">Project &amp; Title</th>
                  <th className="py-3 px-4 font-semibold">Date</th>
                  <th className="py-3 px-4 font-semibold">Priority</th>
                  <th className="py-3 px-4 font-semibold">Amount (₹)</th>
                  <th className="py-3 px-4 font-semibold">Paid (₹)</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((cr) => {
                  const proj = projects.find((p) => p.id === cr.projectId);
                  return (
                    <tr key={cr.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 font-bold text-blue-700 whitespace-nowrap">
                        <Link to={`/app/change-requests/${cr.id}`} className="hover:underline">
                          {cr.referenceNumber}
                        </Link>
                      </td>
                      <td className="py-3.5 px-4">
                        <Link
                          to={`/app/change-requests/${cr.id}`}
                          className="font-semibold text-slate-900 hover:text-blue-600"
                        >
                          {cr.title}
                        </Link>
                        <div className="text-xs text-slate-500">{proj?.name || 'Unknown Project'}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {formatDate(cr.dateReceived)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <PriorityBadge priority={cr.priority} />
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-900 whitespace-nowrap">
                        {formatINR(cr.finalAmount)}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                        {formatINR(cr.paidAmount)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusBadge status={cr.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* New Change Request Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Log New Change Request"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Project *</label>
              <select
                required
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as ChangeRequestPriority)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              >
                {(['Low', 'Medium', 'High', 'Urgent'] as ChangeRequestPriority[]).map((pr) => (
                  <option key={pr} value={pr}>
                    {pr}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Change Request Title *
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Additional Vitrified Tiling in 2 Extra Rooms"
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Client Instruction (Exact Quote / Requirement) *
            </label>
            <textarea
              required
              rows={2}
              value={clientInstruction}
              onChange={(e) => setClientInstruction(e.target.value)}
              placeholder="e.g., Install tiles in 12 rooms instead of 10 rooms."
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Detailed Description
            </label>
            <textarea
              rows={2}
              value={detailedDescription}
              onChange={(e) => setDetailedDescription(e.target.value)}
              placeholder="Context from site visit, WhatsApp message, or architect drawing..."
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Date Received</label>
              <input
                type="date"
                value={dateReceived}
                onChange={(e) => setDateReceived(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Requested By</label>
              <input
                value={requestedBy}
                onChange={(e) => setRequestedBy(e.target.value)}
                placeholder="Client or Architect name"
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Internal Contractor Notes
            </label>
            <input
              value={internalNotes}
              onChange={(e) => setInternalNotes(e.target.value)}
              placeholder="Private notes (not shown on client approval portal)"
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          {/* Attachments with preview before submission */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Visual Evidence &amp; Supporting Documents (Photos, Screenshots, PDFs, Drawings)
            </label>
            <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-dashed border-slate-300 hover:border-blue-400 cursor-pointer text-xs text-slate-600 bg-slate-50">
              <Upload className="w-4 h-4 text-blue-600" />
              {uploading ? 'Uploading files...' : 'Click to attach site photos, screenshots, or PDFs'}
              <input
                type="file"
                multiple
                accept="image/*,.pdf,.dwg,.dxf"
                onChange={handleAttachmentUpload}
                className="hidden"
              />
            </label>
            {attachments.length > 0 && (
              <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {attachments.map((att) => (
                  <div
                    key={att.id}
                    className="relative rounded-lg border border-slate-200 p-2 bg-white flex items-center gap-2"
                  >
                    {att.type === 'image' ? (
                      <img
                        src={att.url}
                        alt={att.name}
                        className="w-10 h-10 rounded object-cover shrink-0"
                      />
                    ) : (
                      <FileText className="w-8 h-8 text-blue-600 shrink-0" />
                    )}
                    <span className="text-xs text-slate-700 truncate flex-1">{att.name}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setAttachments((prev) => prev.filter((a) => a.id !== att.id))
                      }
                      className="text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={uploading}
            className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition"
          >
            Create Change Request &amp; Proceed to AI Comparison
          </button>
        </form>
      </Modal>
    </div>
  );
};
