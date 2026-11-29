import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Archive,
  Building,
  Calendar,
  MapPin,
  Plus,
  Search,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ProjectStatus } from '../types';
import { Card, Modal, StatusBadge } from '../components/ui';
import { formatDate, formatINR } from '../utils/format';

const STATUS_FILTERS: Array<'All' | ProjectStatus> = [
  'All',
  'Planning',
  'Active',
  'On Hold',
  'Completed',
  'Archived',
];

export const ProjectsPage: React.FC = () => {
  const { projects, changeRequests, createProject, archiveProject, uploadFile } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ProjectStatus>('All');
  const [modalOpen, setModalOpen] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [originalContractValue, setOriginalContractValue] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [expectedCompletionDate, setExpectedCompletionDate] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('Active');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);

  const filtered = useMemo(() => {
    return projects.filter((p) => {
      const matchesStatus = statusFilter === 'All' || p.status === statusFilter;
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.clientName.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [projects, statusFilter, search]);

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const url = await uploadFile(file, 'covers');
    setCoverImageUrl(url);
    setUploading(false);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await createProject({
      name,
      clientName,
      clientEmail,
      location,
      description,
      originalContractValue: Number(originalContractValue) || 0,
      startDate,
      expectedCompletionDate,
      status,
      coverImageUrl,
    });
    setModalOpen(false);
    setName('');
    setClientName('');
    setClientEmail('');
    setLocation('');
    setDescription('');
    setOriginalContractValue('');
    setCoverImageUrl('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Projects</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage construction &amp; interior projects, original scope baselines, and site photos.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition inline-flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          New Project
        </button>
      </div>

      {/* Search & Status Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by project, client, or location..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                statusFilter === st
                  ? 'bg-[#0B192C] text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Project Grid */}
      {filtered.length === 0 ? (
        <Card className="p-12 text-center">
          <Building className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-900">No matching projects</h3>
          <p className="text-sm text-slate-500 mt-1">
            Try clearing your search filter or create a new project.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((proj) => {
            const projCRs = changeRequests.filter((c) => c.projectId === proj.id);
            return (
              <Card key={proj.id} className="overflow-hidden flex flex-col justify-between hover:shadow-md transition">
                <div>
                  <Link to={`/app/projects/${proj.id}`} className="block relative h-40 bg-slate-100">
                    {proj.coverImageUrl ? (
                      <img
                        src={proj.coverImageUrl}
                        alt={proj.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 text-xs">
                        <Building className="w-8 h-8 mb-1 text-slate-300" />
                        No cover photo uploaded
                      </div>
                    )}
                    <div className="absolute top-3 right-3">
                      <StatusBadge status={proj.status} />
                    </div>
                  </Link>

                  <div className="p-5 space-y-3">
                    <div>
                      <Link
                        to={`/app/projects/${proj.id}`}
                        className="text-base font-bold text-slate-900 hover:text-blue-600 transition line-clamp-1"
                      >
                        {proj.name}
                      </Link>
                      <div className="text-xs text-slate-500 mt-1">Client: {proj.clientName}</div>
                    </div>

                    <div className="flex flex-wrap gap-3 text-xs text-slate-500">
                      {proj.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {proj.location}
                        </span>
                      )}
                      {proj.expectedCompletionDate && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          Due {formatDate(proj.expectedCompletionDate)}
                        </span>
                      )}
                    </div>

                    <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <div className="text-slate-400">Original Contract</div>
                        <div className="font-bold text-slate-900 mt-0.5">
                          {formatINR(proj.originalContractValue)}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400">Change Requests</div>
                        <div className="font-bold text-blue-700 mt-0.5">
                          {projCRs.length} logged
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                  <Link
                    to={`/app/projects/${proj.id}`}
                    className="text-xs font-semibold text-blue-600 hover:underline"
                  >
                    Open Project &amp; Scope →
                  </Link>
                  {proj.status !== 'Archived' && (
                    <button
                      type="button"
                      onClick={() => archiveProject(proj.id)}
                      title="Archive Project"
                      className="text-slate-400 hover:text-slate-700 p-1"
                    >
                      <Archive className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create Project Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create New Project">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Project Name *</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Skyview 3BHK Interior Execution"
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Client Name *</label>
              <input
                required
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Client Email</label>
              <input
                type="email"
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Location</label>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Bengaluru / Pune / Mumbai"
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Original Contract Value (₹)
              </label>
              <input
                type="number"
                min={0}
                value={originalContractValue}
                onChange={(e) => setOriginalContractValue(e.target.value)}
                placeholder="1850000"
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Expected Completion</label>
              <input
                type="date"
                value={expectedCompletionDate}
                onChange={(e) => setExpectedCompletionDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              >
                {STATUS_FILTERS.filter((s) => s !== 'All').map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief summary of contract scope..."
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Project Cover Photo (Optional)
            </label>
            <label className="flex items-center gap-2 px-3.5 py-2 rounded-lg border border-dashed border-slate-300 hover:border-blue-400 cursor-pointer text-xs text-slate-600">
              <Upload className="w-4 h-4 text-blue-600" />
              {uploading
                ? 'Uploading...'
                : coverImageUrl
                  ? 'Cover photo ready (click to replace)'
                  : 'Upload cover photo (JPG, PNG)'}
              <input type="file" accept="image/*" onChange={handleCoverUpload} className="hidden" />
            </label>
          </div>
          <button
            type="submit"
            disabled={uploading}
            className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition"
          >
            Save Project
          </button>
        </form>
      </Modal>
    </div>
  );
};
