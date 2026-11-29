-- ChangeOrder Radar — Complete PostgreSQL Schema, RLS Policies, Storage & Public Approval RPC
-- Run this in your Supabase SQL Editor or via `supabase db push`

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Profiles table (linked to auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  company_name TEXT NOT NULL DEFAULT '',
  phone TEXT DEFAULT '',
  gst_number TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Projects table
CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  client_name TEXT NOT NULL,
  client_email TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  original_contract_value NUMERIC(14,2) NOT NULL DEFAULT 0,
  start_date DATE,
  expected_completion_date DATE,
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Planning', 'Active', 'On Hold', 'Completed', 'Archived')),
  cover_image_url TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Project Media / Gallery table
CREATE TABLE IF NOT EXISTS public.project_media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  media_type TEXT NOT NULL DEFAULT 'gallery' CHECK (media_type IN ('cover', 'gallery', 'progress', 'before_after', 'inspection', 'document')),
  caption TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Original Scope Versions (preserves historical scope snapshots)
CREATE TABLE IF NOT EXISTS public.scope_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL,
  notes TEXT DEFAULT '',
  items_snapshot JSONB NOT NULL DEFAULT '[]'::JSONB,
  total_value NUMERIC(14,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(project_id, version_number)
);

-- 5. Current Scope Items
CREATE TABLE IF NOT EXISTS public.scope_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  item_name TEXT NOT NULL,
  description TEXT DEFAULT '',
  quantity NUMERIC(12,2) NOT NULL DEFAULT 1,
  unit TEXT NOT NULL DEFAULT 'nos',
  unit_price NUMERIC(12,2) NOT NULL DEFAULT 0,
  total_price NUMERIC(14,2) GENERATED ALWAYS AS (quantity * unit_price) STORED,
  category TEXT NOT NULL DEFAULT 'General',
  version_number INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Change Requests
CREATE TABLE IF NOT EXISTS public.change_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reference_number TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  client_instruction TEXT NOT NULL,
  detailed_description TEXT DEFAULT '',
  date_received DATE NOT NULL DEFAULT CURRENT_DATE,
  requested_by TEXT NOT NULL DEFAULT '',
  priority TEXT NOT NULL DEFAULT 'Medium' CHECK (priority IN ('Low', 'Medium', 'High', 'Urgent')),
  status TEXT NOT NULL DEFAULT 'Draft' CHECK (status IN (
    'Draft', 'Pending Review', 'Pending Approval', 'Approved', 'Rejected',
    'In Progress', 'Completed', 'Payment Pending', 'Partially Paid', 'Paid'
  )),
  internal_notes TEXT DEFAULT '',
  attachments JSONB NOT NULL DEFAULT '[]'::JSONB,
  -- Cost estimation fields (INR)
  material_cost NUMERIC(14,2) NOT NULL DEFAULT 0,
  labour_cost NUMERIC(14,2) NOT NULL DEFAULT 0,
  equipment_cost NUMERIC(14,2) NOT NULL DEFAULT 0,
  transportation_cost NUMERIC(14,2) NOT NULL DEFAULT 0,
  other_expenses NUMERIC(14,2) NOT NULL DEFAULT 0,
  tax_percent NUMERIC(5,2) NOT NULL DEFAULT 18,
  discount_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  final_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  paid_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  -- AI Scope Comparison JSON
  ai_comparison JSONB,
  -- Client Approval Portal fields
  approval_token TEXT UNIQUE,
  client_decision TEXT CHECK (client_decision IN ('Approved', 'Rejected')),
  client_decision_name TEXT DEFAULT '',
  client_decision_comments TEXT DEFAULT '',
  client_decision_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Change Request Status History & Activity Log
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  change_request_id UUID REFERENCES public.change_requests(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  old_status TEXT,
  new_status TEXT,
  details TEXT DEFAULT '',
  actor_name TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scope_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scope_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.change_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- Policies: Users can only access their own records
CREATE POLICY "Users manage own profile" ON public.profiles
  FOR ALL USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE POLICY "Users manage own projects" ON public.projects
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own project media" ON public.project_media
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own scope versions" ON public.scope_versions
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own scope items" ON public.scope_items
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own change requests" ON public.change_requests
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own activity logs" ON public.activity_logs
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Public Client Approval Portal RPCs (token-gated, no login required, never leaks other records)
CREATE OR REPLACE FUNCTION public.get_change_request_by_token(p_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_cr public.change_requests%ROWTYPE;
  v_project public.projects%ROWTYPE;
  v_profile public.profiles%ROWTYPE;
  v_scope JSONB;
BEGIN
  SELECT * INTO v_cr FROM public.change_requests WHERE approval_token = p_token LIMIT 1;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_project FROM public.projects WHERE id = v_cr.project_id;
  SELECT * INTO v_profile FROM public.profiles WHERE id = v_cr.user_id;
  SELECT COALESCE(jsonb_agg(to_jsonb(si)), '[]'::JSONB) INTO v_scope
    FROM public.scope_items si WHERE si.project_id = v_cr.project_id;

  RETURN jsonb_build_object(
    'change_request', to_jsonb(v_cr),
    'project_name', v_project.name,
    'project_location', v_project.location,
    'company_name', COALESCE(NULLIF(v_profile.company_name, ''), v_profile.full_name, 'Contractor'),
    'scope_items', v_scope
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.submit_client_approval(
  p_token TEXT,
  p_decision TEXT,
  p_client_name TEXT,
  p_comments TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_cr public.change_requests%ROWTYPE;
  v_new_status TEXT;
BEGIN
  IF p_decision NOT IN ('Approved', 'Rejected') THEN
    RAISE EXCEPTION 'Invalid decision';
  END IF;

  SELECT * INTO v_cr FROM public.change_requests WHERE approval_token = p_token LIMIT 1;
  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;

  v_new_status := p_decision;

  UPDATE public.change_requests
  SET
    client_decision = p_decision,
    client_decision_name = p_client_name,
    client_decision_comments = COALESCE(p_comments, ''),
    client_decision_at = NOW(),
    status = v_new_status,
    updated_at = NOW()
  WHERE id = v_cr.id;

  INSERT INTO public.activity_logs (
    user_id, project_id, change_request_id, action, old_status, new_status, details, actor_name
  ) VALUES (
    v_cr.user_id,
    v_cr.project_id,
    v_cr.id,
    'Client ' || p_decision || ' Change Request',
    v_cr.status,
    v_new_status,
    COALESCE(p_comments, ''),
    p_client_name
  );

  RETURN TRUE;
END;
$$;

-- Storage bucket for project photos & change-request attachments
INSERT INTO storage.buckets (id, name, public)
VALUES ('project-files', 'project-files', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Authenticated users upload own project files"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'project-files' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Public read project files"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'project-files');

CREATE POLICY "Users delete own project files"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'project-files' AND (storage.foldername(name))[1] = auth.uid()::text);
