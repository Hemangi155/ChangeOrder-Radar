import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  FolderKanban,
  FolderPlus,
  IndianRupee,
  ShieldAlert,
  TrendingDown,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { Card, Modal, StatusBadge } from '../components/ui';
import { formatDateTime, formatINR } from '../utils/format';

export const DashboardPage: React.FC = () => {
  const { projects, changeRequests, activityLogs, createProject } = useApp();
  const navigate = useNavigate();
  const [quickOpen, setQuickOpen] = useState(false);
  const [projName, setProjName] = useState('');
  const [clientName, setClientName] = useState('');
  const [location, setLocation] = useState('');
  const [contractVal, setContractVal] = useState('');

  const stats = useMemo(() => {
    const activeProjects = projects.filter((p) => p.status === 'Active').length;
    const pendingApprovals = changeRequests.filter((c) =>
      ['Pending Review', 'Pending Approval', 'Draft'].includes(c.status),
    ).length;

    const approvedStatuses = [
      'Approved',
      'In Progress',
      'Completed',
      'Payment Pending',
      'Partially Paid',
      'Paid',
    ];
    const approvedCRs = changeRequests.filter((c) => approvedStatuses.includes(c.status));
    const approvedAmount = approvedCRs.reduce((sum, c) => sum + c.finalAmount, 0);
    const pendingPayments = approvedCRs.reduce(
      (sum, c) => sum + Math.max(0, c.finalAmount - c.paidAmount),
      0,
    );

    // Margin Leakage Radar
    const unprotectedStatuses = ['Draft', 'Pending Review'];
    const unprotectedValue = changeRequests
      .filter((c) => unprotectedStatuses.includes(c.status))
      .reduce((sum, c) => sum + c.finalAmount, 0);
    const protectedValue = changeRequests
      .filter((c) => !['Draft', 'Pending Review', 'Rejected'].includes(c.status))
      .reduce((sum, c) => sum + c.finalAmount, 0);

    return {
      totalProjects: projects.length,
      activeProjects,
      totalChangeRequests: changeRequests.length,
      pendingApprovals,
      approvedAmount,
      pendingPayments,
      unprotectedValue,
      protectedValue,
    };
  }, [projects, changeRequests]);

  // Monthly change-order value chart
  const monthlyChartData = useMemo(() => {
    const map = new Map<string, { month: string; approved: number; pending: number }>();
    for (const cr of changeRequests) {
      const d = new Date(cr.dateReceived || cr.createdAt);
      const key = Number.isNaN(d.getTime())
        ? 'Current'
        : d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
      const entry = map.get(key) || { month: key, approved: 0, pending: 0 };
      if (['Approved', 'In Progress', 'Completed', 'Payment Pending', 'Partially Paid', 'Paid'].includes(cr.status)) {
        entry.approved += cr.finalAmount;
      } else if (cr.status !== 'Rejected') {
        entry.pending += cr.finalAmount;
      }
      map.set(key, entry);
    }
    return Array.from(map.values());
  }, [changeRequests]);

  // Payment status chart
  const paymentChartData = useMemo(() => {
    const paid = changeRequests.reduce((s, c) => s + c.paidAmount, 0);
    const pending = changeRequests
      .filter((c) => c.status !== 'Rejected' && c.status !== 'Draft')
      .reduce((s, c) => s + Math.max(0, c.finalAmount - c.paidAmount), 0);
    return [
      { name: 'Paid', value: paid, color: '#10B981' },
      { name: 'Pending Balance', value: pending, color: '#F59E0B' },
    ].filter((x) => x.value > 0);
  }, [changeRequests]);

  // Project status overview
  const projectStatusCounts = useMemo(() => {
    const counts: Record<string, number> = {
      Planning: 0,
      Active: 0,
      'On Hold': 0,
      Completed: 0,
      Archived: 0,
    };
    for (const p of projects) {
      counts[p.status] = (counts[p.status] || 0) + 1;
    }
    return Object.entries(counts).map(([status, count]) => ({ status, count }));
  }, [projects]);

  const handleQuickCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const created = await createProject({
      name: projName,
      clientName,
      clientEmail: '',
      location,
      description: '',
      originalContractValue: Number(contractVal) || 0,
      startDate: new Date().toISOString().slice(0, 10),
      expectedCompletionDate: '',
      status: 'Active',
      coverImageUrl: '',
    });
    setQuickOpen(false);
    navigate(`/app/projects/${created.id}`);
  };

  if (projects.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-1">
            Welcome to ChangeOrder Radar — Never Lose Track of Extra Work.
          </p>
        </div>

        <Card className="p-10 sm:p-14 text-center max-w-2xl mx-auto">
          <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-5">
            <FolderPlus className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Create Your First Construction Project</h2>
          <p className="text-sm text-slate-600 mt-2 max-w-md mx-auto leading-relaxed">
            Record your original project scope, log new client instructions, run AI scope comparisons, and track every extra rupee from approval to payment.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setQuickOpen(true)}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition inline-flex items-center gap-2"
            >
              <FolderPlus className="w-4 h-4" />
              Create First Project
            </button>
            <Link
              to="/app/projects"
              className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium text-sm transition"
            >
              Go to Projects
            </Link>
          </div>
        </Card>

        <Modal open={quickOpen} onClose={() => setQuickOpen(false)} title="Create First Project">
          <form onSubmit={handleQuickCreate} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Project Name *</label>
              <input
                required
                value={projName}
                onChange={(e) => setProjName(e.target.value)}
                placeholder="e.g., Greenview Villa Renovation"
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Client Name *</label>
              <input
                required
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="e.g., Suresh Menon"
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Location</label>
                <input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Pune, MH"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Original Contract (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={contractVal}
                  onChange={(e) => setContractVal(e.target.value)}
                  placeholder="1500000"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm"
            >
              Create Project
            </button>
          </form>
        </Modal>
      </div>
    );
  }

  const summaryCards = [
    {
      label: 'Total Projects',
      value: String(stats.totalProjects),
      icon: FolderKanban,
      accent: 'text-slate-700 bg-slate-100',
    },
    {
      label: 'Active Projects',
      value: String(stats.activeProjects),
      icon: CheckCircle2,
      accent: 'text-blue-700 bg-blue-50',
    },
    {
      label: 'Total Change Requests',
      value: String(stats.totalChangeRequests),
      icon: ClipboardList,
      accent: 'text-indigo-700 bg-indigo-50',
    },
    {
      label: 'Pending Approvals',
      value: String(stats.pendingApprovals),
      icon: Clock,
      accent: 'text-amber-700 bg-amber-50',
    },
    {
      label: 'Approved Additional',
      value: formatINR(stats.approvedAmount),
      icon: IndianRupee,
      accent: 'text-emerald-700 bg-emerald-50',
    },
    {
      label: 'Pending Payments',
      value: formatINR(stats.pendingPayments),
      icon: Wallet,
      accent: 'text-red-700 bg-red-50',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Executive Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Real-time overview of projects, scope changes, approvals, and INR collections.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            to="/app/projects"
            className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium transition"
          >
            Manage Projects
          </Link>
          <Link
            to="/app/change-requests"
            className="px-4 py-2 rounded-lg bg-[#0B192C] hover:bg-[#13294B] text-white text-sm font-semibold transition"
          >
            + New Change Request
          </Link>
        </div>
      </div>

      {/* 6 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {summaryCards.map((c) => {
          const Icon = c.icon;
          return (
            <Card key={c.label} className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{c.label}</span>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${c.accent}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3 text-xl font-bold text-slate-900">{c.value}</div>
            </Card>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Monthly Change-Order Value (₹)</h2>
              <p className="text-xs text-slate-500">Approved vs pending additional work value</p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(val: number) => formatINR(val)} />
                <Bar dataKey="approved" name="Approved" fill="#10B981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="pending" name="Pending" fill="#F59E0B" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-5 p-5">
          <h2 className="text-base font-bold text-slate-900">Payment Tracking Status</h2>
          <p className="text-xs text-slate-500 mb-4">Collected vs pending approved change-order balance</p>
          {paymentChartData.length > 0 ? (
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={paymentChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={80}
                    paddingAngle={4}
                  >
                    {paymentChartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val: number) => formatINR(val)} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex justify-center gap-6 text-xs mt-1">
                {paymentChartData.map((d) => (
                  <div key={d.name} className="flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: d.color }}
                    />
                    <span className="text-slate-600">
                      {d.name}: <strong className="text-slate-900">{formatINR(d.value)}</strong>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="h-52 flex items-center justify-center text-sm text-slate-400">
              No approved change-order amounts yet.
            </div>
          )}
        </Card>
      </div>

      {/* Margin Leakage Radar */}
      {(stats.unprotectedValue > 0 || stats.protectedValue > 0) && (
        <Card className="p-5 border-l-4 border-l-red-400">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-red-500" />
              <div>
                <h2 className="text-base font-bold text-slate-900">Margin Leakage Radar</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Unprotected change orders = work done without formal approval = revenue leakage
                </p>
              </div>
            </div>
            <Link
              to="/app/change-requests"
              className="text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-1"
            >
              Fix Now <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-red-50 border border-red-200">
              <div className="flex items-center gap-1.5 text-xs font-medium text-red-600 mb-1">
                <TrendingDown className="w-3.5 h-3.5" />
                At Risk (Unapproved)
              </div>
              <div className="text-xl font-bold text-red-700">
                {formatINR(stats.unprotectedValue)}
              </div>
              <p className="text-xs text-red-600 mt-1">
                Draft / Pending Review — not yet protected
              </p>
            </div>
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
              <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-600 mb-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Protected by ChangeOrder Radar
              </div>
              <div className="text-xl font-bold text-emerald-700">
                {formatINR(stats.protectedValue)}
              </div>
              <p className="text-xs text-emerald-600 mt-1">
                Approved / In Progress / Completed
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-center">
              <p className="text-xs text-slate-600 leading-relaxed">
                <strong className="text-slate-900">Without tracking:</strong> Estimated{' '}
                <span className="text-red-600 font-semibold">{formatINR(stats.unprotectedValue)}</span>{' '}
                lost to undocumented work.
                <br />
                <strong className="text-slate-900">With ChangeOrder Radar:</strong>{' '}
                <span className="text-emerald-600 font-semibold">{formatINR(stats.protectedValue)}</span>{' '}
                already protected & documented.
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* Project Status Overview + Recent Change Requests + Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900">Recent Change Requests</h2>
            <Link
              to="/app/change-requests"
              className="text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-1"
            >
              View all <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {changeRequests.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No change requests logged yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-slate-500 border-b border-slate-100">
                    <th className="pb-2.5 font-medium">Ref #</th>
                    <th className="pb-2.5 font-medium">Title</th>
                    <th className="pb-2.5 font-medium">Amount</th>
                    <th className="pb-2.5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {changeRequests.slice(0, 5).map((cr) => (
                    <tr key={cr.id} className="hover:bg-slate-50/70">
                      <td className="py-3 font-semibold text-blue-700 whitespace-nowrap">
                        <Link to={`/app/change-requests/${cr.id}`} className="hover:underline">
                          {cr.referenceNumber}
                        </Link>
                      </td>
                      <td className="py-3 text-slate-800 max-w-xs truncate pr-3">{cr.title}</td>
                      <td className="py-3 font-medium text-slate-900 whitespace-nowrap">
                        {formatINR(cr.finalAmount)}
                      </td>
                      <td className="py-3 whitespace-nowrap">
                        <StatusBadge status={cr.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="lg:col-span-5 space-y-6">
          <Card className="p-5">
            <h2 className="text-base font-bold text-slate-900 mb-3">Project Status Overview</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {projectStatusCounts.map((ps) => (
                <div key={ps.status} className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="text-xs text-slate-500">{ps.status}</div>
                  <div className="text-lg font-bold text-slate-900 mt-0.5">{ps.count}</div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center gap-2 mb-3">
              <Activity className="w-4 h-4 text-blue-600" />
              <h2 className="text-base font-bold text-slate-900">Recent Activity</h2>
            </div>
            {activityLogs.length === 0 ? (
              <p className="text-sm text-slate-500">No recent activity.</p>
            ) : (
              <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                {activityLogs.slice(0, 6).map((act) => (
                  <div key={act.id} className="text-xs border-l-2 border-blue-200 pl-3 py-0.5">
                    <div className="font-semibold text-slate-800">{act.action}</div>
                    <div className="text-slate-600 mt-0.5">{act.details}</div>
                    <div className="text-slate-400 mt-0.5">
                      {act.actorName} • {formatDateTime(act.createdAt)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};
