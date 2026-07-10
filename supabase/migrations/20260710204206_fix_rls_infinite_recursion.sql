-- 1. Create a SECURITY DEFINER helper function to avoid recursion
CREATE OR REPLACE FUNCTION public.is_internal()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = auth.uid() 
      AND role = 'internal'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Drop all policies that caused the infinite recursion
DROP POLICY IF EXISTS "Internal can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Internal users can view all roles" ON public.user_roles;
DROP POLICY IF EXISTS "Internal users can manage clients" ON public.clients;
DROP POLICY IF EXISTS "Internal can manage client_users" ON public.client_users;
DROP POLICY IF EXISTS "Internal can manage team members" ON public.team_members;
DROP POLICY IF EXISTS "Internal can manage projects" ON public.projects;
DROP POLICY IF EXISTS "Internal can manage stages" ON public.stages;
DROP POLICY IF EXISTS "Internal can manage checklist_items" ON public.checklist_items;
DROP POLICY IF EXISTS "Internal can manage updates" ON public.updates;
DROP POLICY IF EXISTS "Internal can manage comments" ON public.comments;
DROP POLICY IF EXISTS "Internal can manage documents" ON public.documents;
DROP POLICY IF EXISTS "Internal can manage calls" ON public.calls;
DROP POLICY IF EXISTS "Internal can manage costs" ON public.costs;
DROP POLICY IF EXISTS "Internal can manage installments" ON public.installments;
DROP POLICY IF EXISTS "Internal can manage payments" ON public.payments;

-- 3. Recreate them using the helper function
CREATE POLICY "Internal can view all profiles" ON public.profiles FOR SELECT TO authenticated USING (public.is_internal());
CREATE POLICY "Internal users can view all roles" ON public.user_roles FOR SELECT TO authenticated USING (public.is_internal());
CREATE POLICY "Internal users can manage clients" ON public.clients FOR ALL TO authenticated USING (public.is_internal());
CREATE POLICY "Internal can manage client_users" ON public.client_users FOR ALL TO authenticated USING (public.is_internal());
CREATE POLICY "Internal can manage team members" ON public.team_members FOR ALL TO authenticated USING (public.is_internal());
CREATE POLICY "Internal can manage projects" ON public.projects FOR ALL TO authenticated USING (public.is_internal());
CREATE POLICY "Internal can manage stages" ON public.stages FOR ALL TO authenticated USING (public.is_internal());
CREATE POLICY "Internal can manage checklist_items" ON public.checklist_items FOR ALL TO authenticated USING (public.is_internal());
CREATE POLICY "Internal can manage updates" ON public.updates FOR ALL TO authenticated USING (public.is_internal());
CREATE POLICY "Internal can manage comments" ON public.comments FOR ALL TO authenticated USING (public.is_internal());
CREATE POLICY "Internal can manage documents" ON public.documents FOR ALL TO authenticated USING (public.is_internal());
CREATE POLICY "Internal can manage calls" ON public.calls FOR ALL TO authenticated USING (public.is_internal());
CREATE POLICY "Internal can manage costs" ON public.costs FOR ALL TO authenticated USING (public.is_internal());
CREATE POLICY "Internal can manage installments" ON public.installments FOR ALL TO authenticated USING (public.is_internal());
CREATE POLICY "Internal can manage payments" ON public.payments FOR ALL TO authenticated USING (public.is_internal());
