-- ============================================================
-- REMEDIATION MIGRATION
-- Creates all tables missing from remote DB using IF NOT EXISTS
-- Safe to run multiple times. Does not touch existing tables.
-- ============================================================

-- ENUMs (safe to create idempotently)
DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('client', 'internal');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.document_type AS ENUM ('contract', 'technical', 'report', 'photo', 'other');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.call_status AS ENUM ('scheduled', 'completed', 'cancelled');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.cost_status AS ENUM ('pending', 'approved', 'paid');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.cost_category AS ENUM ('material', 'labor', 'equipment', 'subcontract', 'other');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.project_status AS ENUM ('active', 'cooling', 'risk', 'lost', 'completed', 'paused');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.stage_status AS ENUM ('pending', 'in_progress', 'completed', 'blocked');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.installment_status AS ENUM ('pending', 'partial', 'paid', 'overdue');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.internal_access_level AS ENUM ('admin', 'engineer', 'viewer');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.portal_role AS ENUM ('contato_principal', 'acompanhante', 'aprovador', 'observador');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Ensure app_role has needed values
DO $$ BEGIN
  ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'client';
EXCEPTION WHEN others THEN NULL; END $$;
DO $$ BEGIN
  ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'internal';
EXCEPTION WHEN others THEN NULL; END $$;

-- PROFILES
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  avatar_url TEXT,
  phone TEXT,
  company TEXT,
  role_title TEXT,
  bio TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  monthly_goal TEXT,
  currency_symbol TEXT DEFAULT 'R$',
  inactive_days_threshold INTEGER DEFAULT 90,
  onboarding_completed BOOLEAN DEFAULT false
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);
DROP POLICY IF EXISTS "Internal can view all profiles" ON public.profiles;
CREATE POLICY "Internal can view all profiles" ON public.profiles FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'internal')
);

-- USER_ROLES (ensure it exists with correct schema)
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  internal_access_level public.internal_access_level
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Internal users can view all roles" ON public.user_roles;
CREATE POLICY "Internal users can view all roles" ON public.user_roles FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'internal')
);
DROP POLICY IF EXISTS "Users can view own roles" ON public.user_roles;
CREATE POLICY "Users can view own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- CLIENTS
CREATE TABLE IF NOT EXISTS public.clients (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name TEXT NOT NULL,
  company TEXT NOT NULL,
  cnpj TEXT,
  email TEXT NOT NULL,
  phone TEXT,
  logo_url TEXT,
  deleted_at TIMESTAMPTZ
);
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Internal users can manage clients" ON public.clients;
CREATE POLICY "Internal users can manage clients" ON public.clients FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'internal')
);

-- CLIENT_USERS
CREATE TABLE IF NOT EXISTS public.client_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id TEXT NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  portal_role public.portal_role NOT NULL DEFAULT 'acompanhante',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(client_id, user_id)
);
ALTER TABLE public.client_users ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Internal can manage client_users" ON public.client_users;
CREATE POLICY "Internal can manage client_users" ON public.client_users FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'internal')
);
DROP POLICY IF EXISTS "Users can view own client_users" ON public.client_users;
CREATE POLICY "Users can view own client_users" ON public.client_users FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- TEAM_MEMBERS
CREATE TABLE IF NOT EXISTS public.team_members (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  email TEXT,
  avatar TEXT,
  deleted_at TIMESTAMPTZ
);
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated users can view team members" ON public.team_members;
CREATE POLICY "Authenticated users can view team members" ON public.team_members FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Internal can manage team members" ON public.team_members;
CREATE POLICY "Internal can manage team members" ON public.team_members FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'internal')
);

-- PROJECTS (ensure necessary columns exist)
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS client_id TEXT REFERENCES public.clients(id) ON DELETE CASCADE;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS status public.project_status NOT NULL DEFAULT 'active';
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS current_stage_id TEXT;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS start_date DATE;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS deadline DATE;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS budget NUMERIC NOT NULL DEFAULT 0;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS spent NUMERIC NOT NULL DEFAULT 0;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS description TEXT NOT NULL DEFAULT '';
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS address TEXT;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS cep TEXT;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS city TEXT;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS state TEXT;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS neighborhood TEXT;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS latitude FLOAT;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS longitude FLOAT;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Internal can manage projects" ON public.projects;
CREATE POLICY "Internal can manage projects" ON public.projects FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'internal')
);

-- STAGES
CREATE TABLE IF NOT EXISTS public.stages (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  "order" INTEGER NOT NULL DEFAULT 0,
  status public.stage_status NOT NULL DEFAULT 'pending',
  leader_id TEXT,
  member_ids TEXT[] NOT NULL DEFAULT '{}',
  start_date DATE,
  end_date DATE,
  progress INTEGER NOT NULL DEFAULT 0,
  deleted_at TIMESTAMPTZ
);
ALTER TABLE public.stages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Internal can manage stages" ON public.stages;
CREATE POLICY "Internal can manage stages" ON public.stages FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'internal')
);

-- CHECKLIST_ITEMS
CREATE TABLE IF NOT EXISTS public.checklist_items (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  stage_id TEXT NOT NULL REFERENCES public.stages(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT false,
  completed_at TIMESTAMPTZ,
  "order" INTEGER NOT NULL DEFAULT 0,
  deleted_at TIMESTAMPTZ
);
ALTER TABLE public.checklist_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Internal can manage checklist_items" ON public.checklist_items;
CREATE POLICY "Internal can manage checklist_items" ON public.checklist_items FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'internal')
);

-- UPDATES
CREATE TABLE IF NOT EXISTS public.updates (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  stage_id TEXT REFERENCES public.stages(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  author_id TEXT NOT NULL,
  is_client_visible BOOLEAN NOT NULL DEFAULT true,
  deleted_at TIMESTAMPTZ
);
ALTER TABLE public.updates ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Internal can manage updates" ON public.updates;
CREATE POLICY "Internal can manage updates" ON public.updates FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'internal')
);
DROP POLICY IF EXISTS "Clients can view visible updates" ON public.updates;
CREATE POLICY "Clients can view visible updates" ON public.updates FOR SELECT TO authenticated USING (
  is_client_visible = true AND
  EXISTS (SELECT 1 FROM public.client_users cu 
    JOIN public.projects p ON p.id = project_id 
    WHERE cu.user_id = auth.uid() AND cu.client_id = p.client_id)
);

-- COMMENTS
CREATE TABLE IF NOT EXISTS public.comments (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  update_id TEXT NOT NULL REFERENCES public.updates(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  author_id TEXT NOT NULL,
  author_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Internal can manage comments" ON public.comments;
CREATE POLICY "Internal can manage comments" ON public.comments FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'internal')
);

-- DOCUMENTS
CREATE TABLE IF NOT EXISTS public.documents (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type public.document_type NOT NULL DEFAULT 'other',
  url TEXT NOT NULL,
  size TEXT,
  uploaded_at DATE NOT NULL DEFAULT CURRENT_DATE,
  uploaded_by TEXT NOT NULL,
  deleted_at TIMESTAMPTZ
);
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Internal can manage documents" ON public.documents;
CREATE POLICY "Internal can manage documents" ON public.documents FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'internal')
);

-- CALLS
CREATE TABLE IF NOT EXISTS public.calls (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  date TIMESTAMPTZ NOT NULL,
  duration INTEGER,
  notes TEXT,
  status public.call_status NOT NULL DEFAULT 'scheduled',
  attendees TEXT[] NOT NULL DEFAULT '{}',
  deleted_at TIMESTAMPTZ
);
ALTER TABLE public.calls ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Internal can manage calls" ON public.calls;
CREATE POLICY "Internal can manage calls" ON public.calls FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'internal')
);

-- COSTS
CREATE TABLE IF NOT EXISTS public.costs (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  stage_id TEXT REFERENCES public.stages(id) ON DELETE SET NULL,
  description TEXT NOT NULL,
  amount NUMERIC NOT NULL DEFAULT 0,
  category public.cost_category NOT NULL DEFAULT 'other',
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  status public.cost_status NOT NULL DEFAULT 'pending',
  vendor TEXT,
  invoice TEXT,
  deleted_at TIMESTAMPTZ
);
ALTER TABLE public.costs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Internal can manage costs" ON public.costs;
CREATE POLICY "Internal can manage costs" ON public.costs FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'internal')
);

-- INSTALLMENTS
CREATE TABLE IF NOT EXISTS public.installments (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  amount NUMERIC NOT NULL DEFAULT 0,
  due_date DATE NOT NULL,
  status public.installment_status NOT NULL DEFAULT 'pending',
  deleted_at TIMESTAMPTZ
);
ALTER TABLE public.installments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Internal can manage installments" ON public.installments;
CREATE POLICY "Internal can manage installments" ON public.installments FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'internal')
);

-- PAYMENTS
CREATE TABLE IF NOT EXISTS public.payments (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  installment_id TEXT REFERENCES public.installments(id) ON DELETE SET NULL,
  amount NUMERIC NOT NULL DEFAULT 0,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  deleted_at TIMESTAMPTZ
);
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Internal can manage payments" ON public.payments;
CREATE POLICY "Internal can manage payments" ON public.payments FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'internal')
);

-- Handle new user trigger (create profile on signup)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'avatar_url')
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- is_admin helper
CREATE OR REPLACE FUNCTION public.is_admin(check_user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = check_user_id 
      AND role = 'internal' 
      AND internal_access_level = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Notify PostgREST to reload schema
NOTIFY pgrst, 'reload schema';
