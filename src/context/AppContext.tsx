import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  ActivityLog,
  ChangeRequest,
  ChangeRequestStatus,
  MediaType,
  Project,
  ProjectMedia,
  ScopeItem,
  ScopeVersion,
  UserProfile,
} from '../types';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import {
  DEMO_ACTIVITY_LOGS,
  DEMO_CHANGE_REQUESTS,
  DEMO_PROJECTS,
  DEMO_PROJECT_MEDIA,
  DEMO_SCOPE_ITEMS,
  DEMO_SCOPE_VERSIONS,
  DEMO_USER,
} from '../data/demoSeed';
import { calculateCostBreakdown, generateReferenceNumber, generateSecureToken } from '../utils/format';

const STORAGE_KEY = 'changeorder_radar_demo_v1';

interface DemoStore {
  user: UserProfile | null;
  projects: Project[];
  projectMedia: ProjectMedia[];
  scopeItems: ScopeItem[];
  scopeVersions: ScopeVersion[];
  changeRequests: ChangeRequest[];
  activityLogs: ActivityLog[];
}

interface ApprovalPortalPayload {
  changeRequest: ChangeRequest;
  projectName: string;
  projectLocation: string;
  companyName: string;
  scopeItems: ScopeItem[];
}

interface AppContextValue {
  user: UserProfile | null;
  authLoading: boolean;
  isDemoMode: boolean;
  projects: Project[];
  projectMedia: ProjectMedia[];
  scopeItems: ScopeItem[];
  scopeVersions: ScopeVersion[];
  changeRequests: ChangeRequest[];
  activityLogs: ActivityLog[];
  // Auth
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (
    email: string,
    password: string,
    fullName: string,
    companyName: string,
  ) => Promise<{ error?: string; message?: string }>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<{ error?: string; message?: string }>;
  updatePassword: (newPassword: string) => Promise<{ error?: string; message?: string }>;
  enterDemoMode: (withSeedData?: boolean) => void;
  resetDemoToEmpty: () => void;
  resetDemoWithSampleData: () => void;
  // Projects
  createProject: (data: Omit<Project, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<Project>;
  updateProject: (id: string, updates: Partial<Project>) => Promise<void>;
  archiveProject: (id: string) => Promise<void>;
  // Media & Uploads
  uploadFile: (file: File, folder: string) => Promise<string>;
  addProjectMedia: (
    projectId: string,
    fileName: string,
    fileUrl: string,
    mediaType: MediaType,
    caption?: string,
  ) => Promise<void>;
  deleteProjectMedia: (id: string) => Promise<void>;
  // Scope
  addScopeItem: (
    item: Omit<ScopeItem, 'id' | 'totalPrice' | 'versionNumber' | 'createdAt' | 'updatedAt'>,
  ) => Promise<void>;
  updateScopeItem: (id: string, updates: Partial<ScopeItem>) => Promise<void>;
  deleteScopeItem: (id: string) => Promise<void>;
  saveScopeVersion: (projectId: string, notes: string) => Promise<void>;
  // Change Requests
  createChangeRequest: (
    data: Omit<
      ChangeRequest,
      'id' | 'userId' | 'referenceNumber' | 'finalAmount' | 'paidAmount' | 'createdAt' | 'updatedAt'
    >,
  ) => Promise<ChangeRequest>;
  updateChangeRequest: (id: string, updates: Partial<ChangeRequest>) => Promise<void>;
  updateChangeRequestStatus: (
    id: string,
    newStatus: ChangeRequestStatus,
    details?: string,
  ) => Promise<void>;
  recordPayment: (id: string, paymentAmount: number, note?: string) => Promise<void>;
  generateApprovalLink: (id: string) => Promise<string>;
  // Public Client Approval Portal
  getApprovalPortalData: (token: string) => Promise<ApprovalPortalPayload | null>;
  submitClientApproval: (
    token: string,
    decision: 'Approved' | 'Rejected',
    clientName: string,
    comments: string,
  ) => Promise<boolean>;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadDemoStore(): DemoStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as DemoStore;
  } catch {
    // ignore
  }
  return {
    user: null,
    projects: DEMO_PROJECTS,
    projectMedia: DEMO_PROJECT_MEDIA,
    scopeItems: DEMO_SCOPE_ITEMS,
    scopeVersions: DEMO_SCOPE_VERSIONS,
    changeRequests: DEMO_CHANGE_REQUESTS,
    activityLogs: DEMO_ACTIVITY_LOGS,
  };
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(!isSupabaseConfigured);

  const [projects, setProjects] = useState<Project[]>([]);
  const [projectMedia, setProjectMedia] = useState<ProjectMedia[]>([]);
  const [scopeItems, setScopeItems] = useState<ScopeItem[]>([]);
  const [scopeVersions, setScopeVersions] = useState<ScopeVersion[]>([]);
  const [changeRequests, setChangeRequests] = useState<ChangeRequest[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);

  const persistDemo = useCallback(
    (next: Partial<DemoStore>) => {
      const current = loadDemoStore();
      const merged: DemoStore = {
        user: next.user !== undefined ? next.user : current.user,
        projects: next.projects ?? projects,
        projectMedia: next.projectMedia ?? projectMedia,
        scopeItems: next.scopeItems ?? scopeItems,
        scopeVersions: next.scopeVersions ?? scopeVersions,
        changeRequests: next.changeRequests ?? changeRequests,
        activityLogs: next.activityLogs ?? activityLogs,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    },
    [projects, projectMedia, scopeItems, scopeVersions, changeRequests, activityLogs],
  );

  const hydrateFromDemoStore = useCallback((store: DemoStore) => {
    setUser(store.user);
    setProjects(store.projects);
    setProjectMedia(store.projectMedia);
    setScopeItems(store.scopeItems);
    setScopeVersions(store.scopeVersions);
    setChangeRequests(store.changeRequests);
    setActivityLogs(store.activityLogs);
  }, []);

  const loadSupabaseData = useCallback(async (userId: string, email: string, meta?: Record<string, string>) => {
    if (!supabase) return;
    const { data: profileRow } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    setUser({
      id: userId,
      email,
      fullName: profileRow?.full_name || meta?.full_name || email.split('@')[0],
      companyName: profileRow?.company_name || meta?.company_name || 'My Contracting Firm',
      phone: profileRow?.phone || '',
      gstNumber: profileRow?.gst_number || '',
    });

    const [pRes, mRes, sRes, svRes, crRes, actRes] = await Promise.all([
      supabase.from('projects').select('*').order('created_at', { ascending: false }),
      supabase.from('project_media').select('*').order('created_at', { ascending: false }),
      supabase.from('scope_items').select('*').order('created_at', { ascending: true }),
      supabase.from('scope_versions').select('*').order('version_number', { ascending: false }),
      supabase.from('change_requests').select('*').order('created_at', { ascending: false }),
      supabase.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(50),
    ]);

    if (pRes.data) {
      setProjects(
        pRes.data.map((r) => ({
          id: r.id,
          userId: r.user_id,
          name: r.name,
          clientName: r.client_name,
          clientEmail: r.client_email || '',
          location: r.location || '',
          description: r.description || '',
          originalContractValue: Number(r.original_contract_value) || 0,
          startDate: r.start_date || '',
          expectedCompletionDate: r.expected_completion_date || '',
          status: r.status,
          coverImageUrl: r.cover_image_url || '',
          createdAt: r.created_at,
          updatedAt: r.updated_at,
        })),
      );
    }
    if (mRes.data) {
      setProjectMedia(
        mRes.data.map((r) => ({
          id: r.id,
          projectId: r.project_id,
          fileName: r.file_name,
          fileUrl: r.file_url,
          mediaType: r.media_type,
          caption: r.caption || '',
          createdAt: r.created_at,
        })),
      );
    }
    if (sRes.data) {
      setScopeItems(
        sRes.data.map((r) => ({
          id: r.id,
          projectId: r.project_id,
          itemName: r.item_name,
          description: r.description || '',
          quantity: Number(r.quantity),
          unit: r.unit,
          unitPrice: Number(r.unit_price),
          totalPrice: Number(r.total_price ?? Number(r.quantity) * Number(r.unit_price)),
          category: r.category,
          versionNumber: r.version_number,
          createdAt: r.created_at,
          updatedAt: r.updated_at,
        })),
      );
    }
    if (svRes.data) {
      setScopeVersions(
        svRes.data.map((r) => ({
          id: r.id,
          projectId: r.project_id,
          versionNumber: r.version_number,
          notes: r.notes || '',
          itemsSnapshot: r.items_snapshot || [],
          totalValue: Number(r.total_value) || 0,
          createdAt: r.created_at,
        })),
      );
    }
    if (crRes.data) {
      setChangeRequests(
        crRes.data.map((r) => ({
          id: r.id,
          projectId: r.project_id,
          userId: r.user_id,
          referenceNumber: r.reference_number,
          title: r.title,
          clientInstruction: r.client_instruction,
          detailedDescription: r.detailed_description || '',
          dateReceived: r.date_received,
          requestedBy: r.requested_by || '',
          priority: r.priority,
          status: r.status,
          internalNotes: r.internal_notes || '',
          attachments: r.attachments || [],
          costEstimate: {
            materialCost: Number(r.material_cost) || 0,
            labourCost: Number(r.labour_cost) || 0,
            equipmentCost: Number(r.equipment_cost) || 0,
            transportationCost: Number(r.transportation_cost) || 0,
            otherExpenses: Number(r.other_expenses) || 0,
            taxPercent: Number(r.tax_percent) || 0,
            discountAmount: Number(r.discount_amount) || 0,
          },
          finalAmount: Number(r.final_amount) || 0,
          paidAmount: Number(r.paid_amount) || 0,
          aiComparison: r.ai_comparison || null,
          approvalToken: r.approval_token || undefined,
          clientDecision: r.client_decision || null,
          clientDecisionName: r.client_decision_name || '',
          clientDecisionComments: r.client_decision_comments || '',
          clientDecisionAt: r.client_decision_at || undefined,
          createdAt: r.created_at,
          updatedAt: r.updated_at,
        })),
      );
    }
    if (actRes.data) {
      setActivityLogs(
        actRes.data.map((r) => ({
          id: r.id,
          projectId: r.project_id || undefined,
          changeRequestId: r.change_request_id || undefined,
          action: r.action,
          oldStatus: r.old_status || undefined,
          newStatus: r.new_status || undefined,
          details: r.details || '',
          actorName: r.actor_name || '',
          createdAt: r.created_at,
        })),
      );
    }
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      if (isSupabaseConfigured && supabase) {
        const { data } = await supabase.auth.getSession();
        if (data.session?.user && active) {
          setIsDemoMode(false);
          await loadSupabaseData(
            data.session.user.id,
            data.session.user.email || '',
            data.session.user.user_metadata,
          );
          if (active) setAuthLoading(false);
          return;
        }
      }

      // Check if user previously entered demo mode
      const store = loadDemoStore();
      if (active) {
        if (store.user) {
          setIsDemoMode(true);
          hydrateFromDemoStore(store);
        }
        setAuthLoading(false);
      }
    };
    init();

    if (isSupabaseConfigured && supabase) {
      const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
        if (session?.user) {
          setIsDemoMode(false);
          loadSupabaseData(session.user.id, session.user.email || '', session.user.user_metadata);
        } else if (!loadDemoStore().user) {
          setUser(null);
        }
      });
      return () => {
        active = false;
        listener.subscription.unsubscribe();
      };
    }

    return () => {
      active = false;
    };
  }, [hydrateFromDemoStore, loadSupabaseData]);

  const appendActivity = useCallback(
    async (entry: Omit<ActivityLog, 'id' | 'createdAt'>) => {
      const newLog: ActivityLog = {
        ...entry,
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      setActivityLogs((prev) => {
        const next = [newLog, ...prev];
        if (isDemoMode) {
          const store = loadDemoStore();
          store.activityLogs = next;
          localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
        }
        return next;
      });
      if (!isDemoMode && supabase && user) {
        await supabase.from('activity_logs').insert({
          user_id: user.id,
          project_id: entry.projectId || null,
          change_request_id: entry.changeRequestId || null,
          action: entry.action,
          old_status: entry.oldStatus || null,
          new_status: entry.newStatus || null,
          details: entry.details,
          actor_name: entry.actorName,
        });
      }
    },
    [isDemoMode, user],
  );

  // Auth methods
  const signIn = async (email: string, password: string) => {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { error: error.message };
      if (data.user) {
        setIsDemoMode(false);
        await loadSupabaseData(data.user.id, data.user.email || email, data.user.user_metadata);
      }
      return {};
    }
    // Demo fallback login
    const store = loadDemoStore();
    const demoProfile: UserProfile = {
      ...DEMO_USER,
      email,
    };
    store.user = demoProfile;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    setIsDemoMode(true);
    hydrateFromDemoStore(store);
    return {};
  };

  const signUp = async (
    email: string,
    password: string,
    fullName: string,
    companyName: string,
  ) => {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName, company_name: companyName },
        },
      });
      if (error) return { error: error.message };
      if (data.user) {
        await supabase.from('profiles').upsert({
          id: data.user.id,
          full_name: fullName,
          company_name: companyName,
        });
      }
      return { message: 'Account created. Check your email if confirmation is enabled.' };
    }
    // Demo signup creates a fresh empty account so user sees the empty state
    const freshUser: UserProfile = {
      id: `user-${Date.now()}`,
      email,
      fullName,
      companyName,
    };
    const emptyStore: DemoStore = {
      user: freshUser,
      projects: [],
      projectMedia: [],
      scopeItems: [],
      scopeVersions: [],
      changeRequests: [],
      activityLogs: [],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(emptyStore));
    setIsDemoMode(true);
    hydrateFromDemoStore(emptyStore);
    return {};
  };

  const signOut = async () => {
    if (!isDemoMode && supabase) {
      await supabase.auth.signOut();
    }
    const store = loadDemoStore();
    store.user = null;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    setUser(null);
  };

  const requestPasswordReset = async (email: string) => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) return { error: error.message };
      return { message: 'Password reset link sent to your email.' };
    }
    return { message: 'Demo mode: Use the Reset Password page directly or sign in with any email.' };
  };

  const updatePassword = async (newPassword: string) => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) return { error: error.message };
      return { message: 'Password updated successfully.' };
    }
    return { message: 'Demo mode: Password updated.' };
  };

  const enterDemoMode = (withSeedData = true) => {
    const store: DemoStore = withSeedData
      ? {
          user: DEMO_USER,
          projects: DEMO_PROJECTS,
          projectMedia: DEMO_PROJECT_MEDIA,
          scopeItems: DEMO_SCOPE_ITEMS,
          scopeVersions: DEMO_SCOPE_VERSIONS,
          changeRequests: DEMO_CHANGE_REQUESTS,
          activityLogs: DEMO_ACTIVITY_LOGS,
        }
      : {
          user: DEMO_USER,
          projects: [],
          projectMedia: [],
          scopeItems: [],
          scopeVersions: [],
          changeRequests: [],
          activityLogs: [],
        };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    setIsDemoMode(true);
    hydrateFromDemoStore(store);
  };

  const resetDemoToEmpty = () => enterDemoMode(false);
  const resetDemoWithSampleData = () => enterDemoMode(true);

  // Projects
  const createProject = async (
    data: Omit<Project, 'id' | 'userId' | 'createdAt' | 'updatedAt'>,
  ): Promise<Project> => {
    const now = new Date().toISOString();
    let newProj: Project = {
      ...data,
      id: `proj-${Date.now()}`,
      userId: user?.id || 'demo-user-001',
      createdAt: now,
      updatedAt: now,
    };

    if (!isDemoMode && supabase && user) {
      const { data: inserted, error } = await supabase
        .from('projects')
        .insert({
          user_id: user.id,
          name: data.name,
          client_name: data.clientName,
          client_email: data.clientEmail,
          location: data.location,
          description: data.description,
          original_contract_value: data.originalContractValue,
          start_date: data.startDate || null,
          expected_completion_date: data.expectedCompletionDate || null,
          status: data.status,
          cover_image_url: data.coverImageUrl || '',
        })
        .select()
        .single();
      if (!error && inserted) {
        newProj = { ...newProj, id: inserted.id };
      }
    }

    const next = [newProj, ...projects];
    setProjects(next);
    if (isDemoMode) persistDemo({ projects: next });

    await appendActivity({
      projectId: newProj.id,
      action: 'Project Created',
      details: `Created project "${newProj.name}" for ${newProj.clientName}.`,
      actorName: user?.fullName || 'Contractor',
    });

    return newProj;
  };

  const updateProject = async (id: string, updates: Partial<Project>) => {
    const now = new Date().toISOString();
    const next = projects.map((p) => (p.id === id ? { ...p, ...updates, updatedAt: now } : p));
    setProjects(next);
    if (isDemoMode) persistDemo({ projects: next });

    if (!isDemoMode && supabase) {
      await supabase
        .from('projects')
        .update({
          name: updates.name,
          client_name: updates.clientName,
          client_email: updates.clientEmail,
          location: updates.location,
          description: updates.description,
          original_contract_value: updates.originalContractValue,
          start_date: updates.startDate,
          expected_completion_date: updates.expectedCompletionDate,
          status: updates.status,
          cover_image_url: updates.coverImageUrl,
          updated_at: now,
        })
        .eq('id', id);
    }
  };

  const archiveProject = async (id: string) => {
    await updateProject(id, { status: 'Archived' });
    await appendActivity({
      projectId: id,
      action: 'Project Archived',
      newStatus: 'Archived',
      details: 'Project moved to Archived status.',
      actorName: user?.fullName || 'Contractor',
    });
  };

  // File Upload
  const uploadFile = async (file: File, folder: string): Promise<string> => {
    if (!isDemoMode && supabase && user) {
      const safeName = `${user.id}/${folder}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const { error } = await supabase.storage.from('project-files').upload(safeName, file);
      if (!error) {
        const { data } = supabase.storage.from('project-files').getPublicUrl(safeName);
        return data.publicUrl;
      }
    }
    // In Demo mode, convert small files to base64 data URL so they persist in localStorage
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : URL.createObjectURL(file));
      reader.onerror = () => resolve(URL.createObjectURL(file));
      reader.readAsDataURL(file);
    });
  };

  const addProjectMedia = async (
    projectId: string,
    fileName: string,
    fileUrl: string,
    mediaType: MediaType,
    caption = '',
  ) => {
    const item: ProjectMedia = {
      id: `media-${Date.now()}`,
      projectId,
      fileName,
      fileUrl,
      mediaType,
      caption,
      createdAt: new Date().toISOString(),
    };
    if (!isDemoMode && supabase && user) {
      const { data } = await supabase
        .from('project_media')
        .insert({
          project_id: projectId,
          user_id: user.id,
          file_name: fileName,
          file_url: fileUrl,
          media_type: mediaType,
          caption,
        })
        .select()
        .single();
      if (data) item.id = data.id;
    }
    const next = [item, ...projectMedia];
    setProjectMedia(next);
    if (isDemoMode) persistDemo({ projectMedia: next });
  };

  const deleteProjectMedia = async (id: string) => {
    const next = projectMedia.filter((m) => m.id !== id);
    setProjectMedia(next);
    if (isDemoMode) persistDemo({ projectMedia: next });
    if (!isDemoMode && supabase) {
      await supabase.from('project_media').delete().eq('id', id);
    }
  };

  // Scope Management
  const addScopeItem = async (
    item: Omit<ScopeItem, 'id' | 'totalPrice' | 'versionNumber' | 'createdAt' | 'updatedAt'>,
  ) => {
    const now = new Date().toISOString();
    const existingVersions = scopeVersions.filter((v) => v.projectId === item.projectId);
    const currentVersion = existingVersions.length > 0 ? existingVersions[0].versionNumber + 1 : 1;
    const totalPrice = item.quantity * item.unitPrice;
    const newItem: ScopeItem = {
      ...item,
      id: `scope-${Date.now()}`,
      totalPrice,
      versionNumber: currentVersion,
      createdAt: now,
      updatedAt: now,
    };
    if (!isDemoMode && supabase && user) {
      const { data } = await supabase
        .from('scope_items')
        .insert({
          project_id: item.projectId,
          user_id: user.id,
          item_name: item.itemName,
          description: item.description,
          quantity: item.quantity,
          unit: item.unit,
          unit_price: item.unitPrice,
          category: item.category,
          version_number: currentVersion,
        })
        .select()
        .single();
      if (data) newItem.id = data.id;
    }
    const next = [...scopeItems, newItem];
    setScopeItems(next);
    if (isDemoMode) persistDemo({ scopeItems: next });
  };

  const updateScopeItem = async (id: string, updates: Partial<ScopeItem>) => {
    const now = new Date().toISOString();
    const next = scopeItems.map((s) => {
      if (s.id !== id) return s;
      const quantity = updates.quantity ?? s.quantity;
      const unitPrice = updates.unitPrice ?? s.unitPrice;
      return {
        ...s,
        ...updates,
        totalPrice: quantity * unitPrice,
        updatedAt: now,
      };
    });
    setScopeItems(next);
    if (isDemoMode) persistDemo({ scopeItems: next });

    if (!isDemoMode && supabase) {
      await supabase
        .from('scope_items')
        .update({
          item_name: updates.itemName,
          description: updates.description,
          quantity: updates.quantity,
          unit: updates.unit,
          unit_price: updates.unitPrice,
          category: updates.category,
          updated_at: now,
        })
        .eq('id', id);
    }
  };

  const deleteScopeItem = async (id: string) => {
    const next = scopeItems.filter((s) => s.id !== id);
    setScopeItems(next);
    if (isDemoMode) persistDemo({ scopeItems: next });
    if (!isDemoMode && supabase) {
      await supabase.from('scope_items').delete().eq('id', id);
    }
  };

  const saveScopeVersion = async (projectId: string, notes: string) => {
    const projectScope = scopeItems.filter((s) => s.projectId === projectId);
    const existing = scopeVersions.filter((v) => v.projectId === projectId);
    const nextVersionNum = existing.reduce((max, v) => Math.max(max, v.versionNumber), 0) + 1;
    const totalValue = projectScope.reduce((sum, i) => sum + i.totalPrice, 0);

    const snapshot: ScopeVersion = {
      id: `sv-${Date.now()}`,
      projectId,
      versionNumber: nextVersionNum,
      notes: notes || `Scope baseline v${nextVersionNum}`,
      itemsSnapshot: projectScope,
      totalValue,
      createdAt: new Date().toISOString(),
    };

    if (!isDemoMode && supabase && user) {
      const { data } = await supabase
        .from('scope_versions')
        .insert({
          project_id: projectId,
          user_id: user.id,
          version_number: nextVersionNum,
          notes: snapshot.notes,
          items_snapshot: projectScope,
          total_value: totalValue,
        })
        .select()
        .single();
      if (data) snapshot.id = data.id;
    }

    const next = [snapshot, ...scopeVersions];
    setScopeVersions(next);
    if (isDemoMode) persistDemo({ scopeVersions: next });

    await appendActivity({
      projectId,
      action: `Scope Version v${nextVersionNum} Saved`,
      details: snapshot.notes,
      actorName: user?.fullName || 'Contractor',
    });
  };

  // Change Requests
  const createChangeRequest = async (
    data: Omit<
      ChangeRequest,
      'id' | 'userId' | 'referenceNumber' | 'finalAmount' | 'paidAmount' | 'createdAt' | 'updatedAt'
    >,
  ): Promise<ChangeRequest> => {
    const now = new Date().toISOString();
    const referenceNumber = generateReferenceNumber(changeRequests.length);
    const { finalAmount } = calculateCostBreakdown(data.costEstimate);

    const newCR: ChangeRequest = {
      ...data,
      id: `cr-${Date.now()}`,
      userId: user?.id || 'demo-user-001',
      referenceNumber,
      finalAmount,
      paidAmount: 0,
      approvalToken: data.approvalToken || generateSecureToken(),
      createdAt: now,
      updatedAt: now,
    };

    if (!isDemoMode && supabase && user) {
      const { data: inserted } = await supabase
        .from('change_requests')
        .insert({
          project_id: data.projectId,
          user_id: user.id,
          reference_number: referenceNumber,
          title: data.title,
          client_instruction: data.clientInstruction,
          detailed_description: data.detailedDescription,
          date_received: data.dateReceived,
          requested_by: data.requestedBy,
          priority: data.priority,
          status: data.status,
          internal_notes: data.internalNotes,
          attachments: data.attachments,
          material_cost: data.costEstimate.materialCost,
          labour_cost: data.costEstimate.labourCost,
          equipment_cost: data.costEstimate.equipmentCost,
          transportation_cost: data.costEstimate.transportationCost,
          other_expenses: data.costEstimate.otherExpenses,
          tax_percent: data.costEstimate.taxPercent,
          discount_amount: data.costEstimate.discountAmount,
          final_amount: finalAmount,
          paid_amount: 0,
          ai_comparison: data.aiComparison || null,
          approval_token: newCR.approvalToken,
        })
        .select()
        .single();
      if (inserted) newCR.id = inserted.id;
    }

    const next = [newCR, ...changeRequests];
    setChangeRequests(next);
    if (isDemoMode) persistDemo({ changeRequests: next });

    await appendActivity({
      projectId: newCR.projectId,
      changeRequestId: newCR.id,
      action: `Created ${newCR.referenceNumber}`,
      newStatus: newCR.status,
      details: newCR.title,
      actorName: user?.fullName || 'Contractor',
    });

    return newCR;
  };

  const updateChangeRequest = async (id: string, updates: Partial<ChangeRequest>) => {
    const now = new Date().toISOString();
    const next = changeRequests.map((cr) => {
      if (cr.id !== id) return cr;
      const mergedEstimate = updates.costEstimate ?? cr.costEstimate;
      const { finalAmount } = calculateCostBreakdown(mergedEstimate);
      return {
        ...cr,
        ...updates,
        costEstimate: mergedEstimate,
        finalAmount: updates.costEstimate ? finalAmount : updates.finalAmount ?? cr.finalAmount,
        updatedAt: now,
      };
    });
    setChangeRequests(next);
    if (isDemoMode) persistDemo({ changeRequests: next });

    if (!isDemoMode && supabase) {
      const target = next.find((c) => c.id === id);
      if (target) {
        await supabase
          .from('change_requests')
          .update({
            title: target.title,
            client_instruction: target.clientInstruction,
            detailed_description: target.detailedDescription,
            priority: target.priority,
            status: target.status,
            internal_notes: target.internalNotes,
            attachments: target.attachments,
            material_cost: target.costEstimate.materialCost,
            labour_cost: target.costEstimate.labourCost,
            equipment_cost: target.costEstimate.equipmentCost,
            transportation_cost: target.costEstimate.transportationCost,
            other_expenses: target.costEstimate.otherExpenses,
            tax_percent: target.costEstimate.taxPercent,
            discount_amount: target.costEstimate.discountAmount,
            final_amount: target.finalAmount,
            paid_amount: target.paidAmount,
            ai_comparison: target.aiComparison,
            approval_token: target.approvalToken,
            updated_at: now,
          })
          .eq('id', id);
      }
    }
  };

  const updateChangeRequestStatus = async (
    id: string,
    newStatus: ChangeRequestStatus,
    details = '',
  ) => {
    const target = changeRequests.find((c) => c.id === id);
    if (!target) return;
    const oldStatus = target.status;
    await updateChangeRequest(id, { status: newStatus });
    await appendActivity({
      projectId: target.projectId,
      changeRequestId: id,
      action: `Status Changed (${target.referenceNumber})`,
      oldStatus,
      newStatus,
      details: details || `Changed from ${oldStatus} to ${newStatus}`,
      actorName: user?.fullName || 'Contractor',
    });
  };

  const recordPayment = async (id: string, paymentAmount: number, note = '') => {
    const target = changeRequests.find((c) => c.id === id);
    if (!target) return;
    const newPaid = Math.min(target.finalAmount, target.paidAmount + paymentAmount);
    const nextStatus: ChangeRequestStatus =
      newPaid >= target.finalAmount && target.finalAmount > 0
        ? 'Paid'
        : newPaid > 0
          ? 'Partially Paid'
          : target.status;

    await updateChangeRequest(id, { paidAmount: newPaid, status: nextStatus });
    await appendActivity({
      projectId: target.projectId,
      changeRequestId: id,
      action: `Payment Recorded (${target.referenceNumber})`,
      oldStatus: target.status,
      newStatus: nextStatus,
      details: `Recorded payment of ₹${paymentAmount.toLocaleString('en-IN')}. ${note}`.trim(),
      actorName: user?.fullName || 'Contractor',
    });
  };

  const generateApprovalLink = async (id: string): Promise<string> => {
    const target = changeRequests.find((c) => c.id === id);
    const token = target?.approvalToken || generateSecureToken();
    await updateChangeRequest(id, {
      approvalToken: token,
      status: target?.status === 'Draft' || target?.status === 'Pending Review' ? 'Pending Approval' : target?.status,
    });
    await appendActivity({
      projectId: target?.projectId,
      changeRequestId: id,
      action: `Client Approval Link Ready (${target?.referenceNumber})`,
      details: 'Generated secure client approval link.',
      actorName: user?.fullName || 'Contractor',
    });
    return `${window.location.origin}/approve/${token}`;
  };

  // Public Client Approval Portal
  const getApprovalPortalData = async (token: string): Promise<ApprovalPortalPayload | null> => {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.rpc('get_change_request_by_token', {
        p_token: token,
      });
      if (!error && data?.change_request) {
        const r = data.change_request;
        return {
          projectName: data.project_name,
          projectLocation: data.project_location || '',
          companyName: data.company_name || 'Contractor',
          scopeItems: (data.scope_items || []).map((s: Record<string, unknown>) => ({
            id: String(s.id),
            projectId: String(s.project_id),
            itemName: String(s.item_name),
            description: String(s.description || ''),
            quantity: Number(s.quantity),
            unit: String(s.unit),
            unitPrice: Number(s.unit_price),
            totalPrice: Number(s.total_price ?? Number(s.quantity) * Number(s.unit_price)),
            category: String(s.category || 'General'),
            versionNumber: Number(s.version_number || 1),
            createdAt: String(s.created_at),
            updatedAt: String(s.updated_at),
          })),
          changeRequest: {
            id: r.id,
            projectId: r.project_id,
            userId: r.user_id,
            referenceNumber: r.reference_number,
            title: r.title,
            clientInstruction: r.client_instruction,
            detailedDescription: r.detailed_description || '',
            dateReceived: r.date_received,
            requestedBy: r.requested_by || '',
            priority: r.priority,
            status: r.status,
            internalNotes: '',
            attachments: r.attachments || [],
            costEstimate: {
              materialCost: Number(r.material_cost) || 0,
              labourCost: Number(r.labour_cost) || 0,
              equipmentCost: Number(r.equipment_cost) || 0,
              transportationCost: Number(r.transportation_cost) || 0,
              otherExpenses: Number(r.other_expenses) || 0,
              taxPercent: Number(r.tax_percent) || 0,
              discountAmount: Number(r.discount_amount) || 0,
            },
            finalAmount: Number(r.final_amount) || 0,
            paidAmount: Number(r.paid_amount) || 0,
            aiComparison: r.ai_comparison || null,
            approvalToken: r.approval_token,
            clientDecision: r.client_decision || null,
            clientDecisionName: r.client_decision_name || '',
            clientDecisionComments: r.client_decision_comments || '',
            clientDecisionAt: r.client_decision_at || undefined,
            createdAt: r.created_at,
            updatedAt: r.updated_at,
          },
        };
      }
    }

    // Demo fallback: search localStorage
    const store = loadDemoStore();
    const found = store.changeRequests.find((c) => c.approvalToken === token);
    if (!found) return null;
    const proj = store.projects.find((p) => p.id === found.projectId);
    const scope = store.scopeItems.filter((s) => s.projectId === found.projectId);
    return {
      changeRequest: found,
      projectName: proj?.name || 'Construction Project',
      projectLocation: proj?.location || '',
      companyName: store.user?.companyName || DEMO_USER.companyName,
      scopeItems: scope,
    };
  };

  const submitClientApproval = async (
    token: string,
    decision: 'Approved' | 'Rejected',
    clientName: string,
    comments: string,
  ): Promise<boolean> => {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.rpc('submit_client_approval', {
        p_token: token,
        p_decision: decision,
        p_client_name: clientName,
        p_comments: comments,
      });
      if (!error && data === true) return true;
    }

    const store = loadDemoStore();
    const idx = store.changeRequests.findIndex((c) => c.approvalToken === token);
    if (idx === -1) return false;

    const now = new Date().toISOString();
    const target = store.changeRequests[idx];
    const oldStatus = target.status;

    store.changeRequests[idx] = {
      ...target,
      status: decision,
      clientDecision: decision,
      clientDecisionName: clientName,
      clientDecisionComments: comments,
      clientDecisionAt: now,
      updatedAt: now,
    };

    store.activityLogs = [
      {
        id: `act-${Date.now()}`,
        projectId: target.projectId,
        changeRequestId: target.id,
        action: `Client ${decision} Change Request`,
        oldStatus,
        newStatus: decision,
        details: comments || `Explicit ${decision.toLowerCase()} action submitted via portal.`,
        actorName: clientName,
        createdAt: now,
      },
      ...store.activityLogs,
    ];

    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    if (isDemoMode) {
      setChangeRequests(store.changeRequests);
      setActivityLogs(store.activityLogs);
    }
    return true;
  };

  return (
    <AppContext.Provider
      value={{
        user,
        authLoading,
        isDemoMode,
        projects,
        projectMedia,
        scopeItems,
        scopeVersions,
        changeRequests,
        activityLogs,
        signIn,
        signUp,
        signOut,
        requestPasswordReset,
        updatePassword,
        enterDemoMode,
        resetDemoToEmpty,
        resetDemoWithSampleData,
        createProject,
        updateProject,
        archiveProject,
        uploadFile,
        addProjectMedia,
        deleteProjectMedia,
        addScopeItem,
        updateScopeItem,
        deleteScopeItem,
        saveScopeVersion,
        createChangeRequest,
        updateChangeRequest,
        updateChangeRequestStatus,
        recordPayment,
        generateApprovalLink,
        getApprovalPortalData,
        submitClientApproval,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
