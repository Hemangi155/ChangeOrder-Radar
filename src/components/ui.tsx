import React from 'react';
import { ChangeRequestPriority, ChangeRequestStatus, ProjectStatus } from '../types';

export const StatusBadge: React.FC<{
  status: ProjectStatus | ChangeRequestStatus | string;
}> = ({ status }) => {
  const map: Record<string, string> = {
    // Green — Approved / Paid / Completed
    Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    // Electric Blue — Active / In Progress
    Active: 'bg-blue-50 text-blue-700 border-blue-200',
    'In Progress': 'bg-blue-50 text-blue-700 border-blue-200',
    // Subtle Orange — Pending / Warnings
    'Pending Approval': 'bg-amber-50 text-amber-700 border-amber-200',
    'Pending Review': 'bg-amber-50 text-amber-700 border-amber-200',
    'Payment Pending': 'bg-amber-50 text-amber-700 border-amber-200',
    'Partially Paid': 'bg-amber-50 text-amber-700 border-amber-200',
    'On Hold': 'bg-amber-50 text-amber-700 border-amber-200',
    // Red — Rejected / Overdue
    Rejected: 'bg-red-50 text-red-700 border-red-200',
    // Slate — Draft / Planning / Archived
    Draft: 'bg-slate-100 text-slate-700 border-slate-200',
    Planning: 'bg-slate-100 text-slate-700 border-slate-200',
    Archived: 'bg-slate-100 text-slate-500 border-slate-200',
  };

  const classes = map[status] || 'bg-slate-100 text-slate-700 border-slate-200';

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${classes}`}
    >
      {status}
    </span>
  );
};

export const PriorityBadge: React.FC<{ priority: ChangeRequestPriority }> = ({ priority }) => {
  const map: Record<ChangeRequestPriority, string> = {
    Low: 'bg-slate-100 text-slate-600',
    Medium: 'bg-blue-50 text-blue-700',
    High: 'bg-amber-50 text-amber-700',
    Urgent: 'bg-red-50 text-red-700',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${map[priority]}`}>
      {priority}
    </span>
  );
};

export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <div
    className={`bg-white rounded-xl border border-slate-200/80 shadow-xs ${className}`}
  >
    {children}
  </div>
);

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidth?: string;
}> = ({ open, onClose, title, children, maxWidth = 'max-w-xl' }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div
        className={`bg-white rounded-2xl shadow-xl border border-slate-200 w-full ${maxWidth} max-h-[90vh] flex flex-col overflow-hidden`}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 rounded-lg p-1 transition"
          >
            ✕
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};
