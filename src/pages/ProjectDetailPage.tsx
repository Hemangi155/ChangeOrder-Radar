import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bot,
  Camera,
  Edit3,
  FileText,
  History,
  Plus,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MediaType, ProjectStatus, ScopeItem } from '../types';
import { Card, Modal, StatusBadge } from '../components/ui';
import { formatDate, formatDateTime, formatINR } from '../utils/format';

export const ProjectDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const {
    projects,
    scopeItems,
    scopeVersions,
    changeRequests,
    projectMedia,
    updateProject,
    addScopeItem,
    updateScopeItem,
    deleteScopeItem,
    saveScopeVersion,
    uploadFile,
    addProjectMedia,
    deleteProjectMedia,
  } = useApp();

  const project = projects.find((p) => p.id === id);
  const [tab, setTab] = useState<'scope' | 'changes' | 'media'>('scope');
  const [editOpen, setEditOpen] = useState(false);

  // Scope item form
  const [scopeModalOpen, setScopeModalOpen] = useState(false);
  const [editingScope, setEditingScope] = useState<ScopeItem | null>(null);
  const [itemName, setItemName] = useState('');
  const [itemDesc, setItemDesc] = useState('');
  const [itemQty, setItemQty] = useState('1');
  const [itemUnit, setItemUnit] = useState('rooms');
  const [itemUnitPrice, setItemUnitPrice] = useState('0');
  const [itemCategory, setItemCategory] = useState('Flooring');

  // Version snapshot modal
  const [versionOpen, setVersionOpen] = useState(false);
  const [versionNotes, setVersionNotes] = useState('');

  // Media upload
  const [mediaType, setMediaType] = useState<MediaType>('progress');
  const [mediaCaption, setMediaCaption] = useState('');
  const [uploadingMedia, setUploadingMedia] = useState(false);

  // Edit project state
  const [editName, setEditName] = useState(project?.name || '');
  const [editClient, setEditClient] = useState(project?.clientName || '');
  const [editLocation, setEditLocation] = useState(project?.location || '');
  const [editStatus, setEditStatus] = useState<ProjectStatus>(project?.status || 'Active');
  const [editValue, setEditValue] = useState(String(project?.originalContractValue || 0));

  const projectScope = useMemo(
    () => scopeItems.filter((s) => s.projectId === id),
    [scopeItems, id],
  );
  const projectVersions = useMemo(
    () => scopeVersions.filter((v) => v.projectId === id),
    [scopeVersions, id],
  );
  const projectCRs = useMemo(
    () => changeRequests.filter((c) => c.projectId === id),
    [changeRequests, id],
  );
  const mediaList = useMemo(
    () => projectMedia.filter((m) => m.projectId === id),
    [projectMedia, id],
  );

  if (!project) {
    return (
      <div className="text-center py-16">
        <p className="text-slate-600">Project not found.</p>
        <Link to="/app/projects" className="text-blue-600 text-sm font-medium mt-2 inline-block">
          ← Back to Projects
        </Link>
      </div>
    );
  }

  const scopeTotal = projectScope.reduce((sum, s) => sum + s.totalPrice, 0);

  const openAddScope = () => {
    setEditingScope(null);
    setItemName('');
    setItemDesc('');
    setItemQty('1');
    setItemUnit('rooms');
    setItemUnitPrice('0');
    setItemCategory('Flooring');
    setScopeModalOpen(true);
  };

  const openEditScope = (item: ScopeItem) => {
    setEditingScope(item);
    setItemName(item.itemName);
    setItemDesc(item.description);
    setItemQty(String(item.quantity));
    setItemUnit(item.unit);
    setItemUnitPrice(String(item.unitPrice));
    setItemCategory(item.category);
    setScopeModalOpen(true);
  };

  const handleSaveScopeItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingScope) {
      await updateScopeItem(editingScope.id, {
        itemName,
        description: itemDesc,
        quantity: Number(itemQty) || 0,
        unit: itemUnit,
        unitPrice: Number(itemUnitPrice) || 0,
        category: itemCategory,
      });
    } else {
      await addScopeItem({
        projectId: project.id,
        itemName,
        description: itemDesc,
        quantity: Number(itemQty) || 0,
        unit: itemUnit,
        unitPrice: Number(itemUnitPrice) || 0,
        category: itemCategory,
      });
    }
    setScopeModalOpen(false);
  };

  const handleSaveVersion = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveScopeVersion(project.id, versionNotes);
    setVersionNotes('');
    setVersionOpen(false);
  };

  const handleMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingMedia(true);
    const url = await uploadFile(file, `project-${project.id}`);
    await addProjectMedia(project.id, file.name, url, mediaType, mediaCaption);
    setMediaCaption('');
    setUploadingMedia(false);
  };

  const handleEditProject = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProject(project.id, {
      name: editName,
      clientName: editClient,
      location: editLocation,
      status: editStatus,
      originalContractValue: Number(editValue) || 0,
    });
    setEditOpen(false);
  };

  return (
    <div className="space-y-6">
      <Link
        to="/app/projects"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Projects
      </Link>

      {/* Project Header Card */}
      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-slate-900">{project.name}</h1>
              <StatusBadge status={project.status} />
            </div>
            <p className="text-sm text-slate-600">
              Client: <strong>{project.clientName}</strong>
              {project.location ? ` • ${project.location}` : ''}
              {project.startDate ? ` • Started ${formatDate(project.startDate)}` : ''}
            </p>
            {project.description && (
              <p className="text-sm text-slate-500 max-w-2xl pt-1">{project.description}</p>
            )}
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              to={`/app/ai-assistant?projectId=${project.id}`}
              className="px-3.5 py-2 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 text-xs font-semibold inline-flex items-center gap-1.5 transition"
            >
              <Bot className="w-3.5 h-3.5 text-indigo-600" />
              Ask AI about Scope
            </Link>
            <button
              type="button"
              onClick={() => {
                setEditName(project.name);
                setEditClient(project.clientName);
                setEditLocation(project.location);
                setEditStatus(project.status);
                setEditValue(String(project.originalContractValue));
                setEditOpen(true);
              }}
              className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Edit Project
            </button>
            <Link
              to={`/app/change-requests?projectId=${project.id}`}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              Log Change Request
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-5 border-t border-slate-100">
          <div>
            <div className="text-xs text-slate-400">Original Contract</div>
            <div className="text-base font-bold text-slate-900 mt-0.5">
              {formatINR(project.originalContractValue)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Recorded Scope Value</div>
            <div className="text-base font-bold text-slate-900 mt-0.5">{formatINR(scopeTotal)}</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Change Requests</div>
            <div className="text-base font-bold text-blue-700 mt-0.5">{projectCRs.length}</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Scope Versions Saved</div>
            <div className="text-base font-bold text-slate-900 mt-0.5">{projectVersions.length}</div>
          </div>
        </div>
      </Card>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200">
        {[
          { key: 'scope', label: `Original Scope (${projectScope.length})` },
          { key: 'changes', label: `Change Requests (${projectCRs.length})` },
          { key: 'media', label: `Site Photos & Docs (${mediaList.length})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key as typeof tab)}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition ${
              tab === t.key
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Original Scope & Versioning */}
      {tab === 'scope' && (
        <div className="space-y-6">
          <Card className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Original Scope of Work</h2>
                <p className="text-xs text-slate-500">
                  Save a version snapshot before making edits so previous contract baselines remain intact.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setVersionOpen(true)}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save Scope Version
                </button>
                <button
                  type="button"
                  onClick={openAddScope}
                  className="px-3.5 py-2 rounded-lg bg-[#0B192C] text-white text-xs font-semibold hover:bg-[#13294B] inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Scope Item
                </button>
              </div>
            </div>

            {projectScope.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                No scope items recorded yet. Add items like &ldquo;Vitrified Floor Tiling — 10 rooms&rdquo;.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-slate-500 border-b border-slate-100">
                      <th className="pb-2.5 font-medium">Item</th>
                      <th className="pb-2.5 font-medium">Category</th>
                      <th className="pb-2.5 font-medium">Qty</th>
                      <th className="pb-2.5 font-medium">Unit Price</th>
                      <th className="pb-2.5 font-medium">Total</th>
                      <th className="pb-2.5 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {projectScope.map((item) => (
                      <tr key={item.id}>
                        <td className="py-3 pr-4">
                          <div className="font-semibold text-slate-900">{item.itemName}</div>
                          {item.description && (
                            <div className="text-xs text-slate-500">{item.description}</div>
                          )}
                        </td>
                        <td className="py-3 text-xs text-slate-600">{item.category}</td>
                        <td className="py-3 font-medium text-slate-800 whitespace-nowrap">
                          {item.quantity} {item.unit}
                        </td>
                        <td className="py-3 text-slate-700 whitespace-nowrap">
                          {formatINR(item.unitPrice)}
                        </td>
                        <td className="py-3 font-semibold text-slate-900 whitespace-nowrap">
                          {formatINR(item.totalPrice)}
                        </td>
                        <td className="py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditScope(item)}
                            className="text-slate-400 hover:text-blue-600 p-1"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteScopeItem(item.id)}
                            className="text-slate-400 hover:text-red-600 p-1 ml-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          {/* Historical Scope Versions */}
          <Card className="p-5">
            <div className="flex items-center gap-2 mb-3">
              <History className="w-4 h-4 text-blue-600" />
              <h3 className="text-sm font-bold text-slate-900">Scope Version History</h3>
            </div>
            {projectVersions.length === 0 ? (
              <p className="text-xs text-slate-500">
                No snapshots saved yet. Click &ldquo;Save Scope Version&rdquo; to lock a historical baseline.
              </p>
            ) : (
              <div className="space-y-3">
                {projectVersions.map((v) => (
                  <div
                    key={v.id}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        Version v{v.versionNumber} — {v.itemsSnapshot.length} items
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">{v.notes}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        Saved {formatDateTime(v.createdAt)}
                      </div>
                    </div>
                    <div className="text-sm font-bold text-slate-900">{formatINR(v.totalValue)}</div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Tab 2: Project Change Requests */}
      {tab === 'changes' && (
        <Card className="p-5">
          {projectCRs.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              No change requests for this project yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {projectCRs.map((cr) => (
                <div key={cr.id} className="py-4 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <Link
                        to={`/app/change-requests/${cr.id}`}
                        className="font-bold text-blue-700 hover:underline text-sm"
                      >
                        {cr.referenceNumber}
                      </Link>
                      <StatusBadge status={cr.status} />
                    </div>
                    <div className="font-semibold text-slate-900 text-sm mt-1">{cr.title}</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Received {formatDate(cr.dateReceived)} • {cr.clientInstruction}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-slate-900">{formatINR(cr.finalAmount)}</div>
                    <Link
                      to={`/app/change-requests/${cr.id}`}
                      className="text-xs text-blue-600 font-medium hover:underline"
                    >
                      Compare &amp; Manage →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Tab 3: Site Photos & Supporting Documents */}
      {tab === 'media' && (
        <Card className="p-5 space-y-5">
          <div className="flex flex-wrap items-end gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Category</label>
              <select
                value={mediaType}
                onChange={(e) => setMediaType(e.target.value as MediaType)}
                className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
              >
                <option value="progress">Progress Photo</option>
                <option value="before_after">Before &amp; After</option>
                <option value="inspection">Site Inspection</option>
                <option value="gallery">Project Gallery</option>
                <option value="document">Supporting Document</option>
              </select>
            </div>
            <div className="flex-1 min-w-[180px]">
              <label className="block text-xs font-medium text-slate-600 mb-1">Caption</label>
              <input
                value={mediaCaption}
                onChange={(e) => setMediaCaption(e.target.value)}
                placeholder="e.g., Master bedroom electrical chasing completed"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
              />
            </div>
            <label className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5">
              <Upload className="w-3.5 h-3.5" />
              {uploadingMedia ? 'Uploading...' : 'Upload Photo / File'}
              <input type="file" accept="image/*,.pdf" onChange={handleMediaUpload} className="hidden" />
            </label>
          </div>

          {mediaList.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              <Camera className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              No site photos or documents uploaded yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {mediaList.map((m) => (
                <div key={m.id} className="rounded-xl border border-slate-200 overflow-hidden bg-white">
                  {m.mediaType === 'document' ? (
                    <div className="h-40 bg-slate-50 flex flex-col items-center justify-center p-4 text-center">
                      <FileText className="w-8 h-8 text-blue-600 mb-2" />
                      <div className="text-xs font-medium text-slate-700 truncate max-w-full">
                        {m.fileName}
                      </div>
                    </div>
                  ) : (
                    <div className="h-40 bg-slate-100 relative">
                      <img src={m.fileUrl} alt={m.caption || m.fileName} className="w-full h-full object-cover" />
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-slate-900/75 text-white text-[10px] uppercase">
                        {m.mediaType.replace('_', ' ')}
                      </span>
                    </div>
                  )}
                  <div className="p-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-slate-800 truncate">
                        {m.caption || m.fileName}
                      </div>
                      <div className="text-[11px] text-slate-400">{formatDate(m.createdAt)}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteProjectMedia(m.id)}
                      className="text-slate-400 hover:text-red-600 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Add / Edit Scope Item Modal */}
      <Modal
        open={scopeModalOpen}
        onClose={() => setScopeModalOpen(false)}
        title={editingScope ? 'Edit Scope Item' : 'Add Original Scope Item'}
      >
        <form onSubmit={handleSaveScopeItem} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Item Name *</label>
            <input
              required
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="e.g., Vitrified Floor Tiling"
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
            <input
              value={itemDesc}
              onChange={(e) => setItemDesc(e.target.value)}
              placeholder="e.g., Tiles in 10 rooms with adhesive & grouting"
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Quantity *</label>
              <input
                type="number"
                step="0.01"
                required
                value={itemQty}
                onChange={(e) => setItemQty(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Unit *</label>
              <input
                required
                value={itemUnit}
                onChange={(e) => setItemUnit(e.target.value)}
                placeholder="rooms / sq ft / points"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Unit Price (₹)</label>
              <input
                type="number"
                min={0}
                value={itemUnitPrice}
                onChange={(e) => setItemUnitPrice(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
            <input
              value={itemCategory}
              onChange={(e) => setItemCategory(e.target.value)}
              placeholder="Flooring / Electrical / Carpentry / Painting"
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm"
          >
            {editingScope ? 'Update Scope Item' : 'Add to Original Scope'}
          </button>
        </form>
      </Modal>

      {/* Save Scope Version Modal */}
      <Modal open={versionOpen} onClose={() => setVersionOpen(false)} title="Save Scope Version Snapshot">
        <form onSubmit={handleSaveVersion} className="space-y-4">
          <p className="text-xs text-slate-600">
            Creates an immutable snapshot of all {projectScope.length} current scope items ({formatINR(scopeTotal)}) so you never lose historical records.
          </p>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Version Notes</label>
            <input
              required
              value={versionNotes}
              onChange={(e) => setVersionNotes(e.target.value)}
              placeholder="e.g., Signed BOQ v2 after kitchen layout revision"
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#0B192C] text-white font-semibold text-sm"
          >
            Save Version Snapshot
          </button>
        </form>
      </Modal>

      {/* Edit Project Modal */}
      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit Project">
        <form onSubmit={handleEditProject} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Project Name</label>
            <input
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Client Name</label>
              <input
                required
                value={editClient}
                onChange={(e) => setEditClient(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Location</label>
              <input
                value={editLocation}
                onChange={(e) => setEditLocation(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as ProjectStatus)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              >
                {(['Planning', 'Active', 'On Hold', 'Completed', 'Archived'] as ProjectStatus[]).map(
                  (s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ),
                )}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Contract Value (₹)</label>
              <input
                type="number"
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-blue-600 text-white font-semibold text-sm"
          >
            Update Project
          </button>
        </form>
      </Modal>
    </div>
  );
};
