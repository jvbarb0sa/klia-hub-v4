-- Fase P0.5: Hardening de RLS - Sistema de Estoque e Compras (Zero-Trust)

-- 1. Remover policies permissivas ("USING (true)") das tabelas de inventário e compras

-- PROJECT BOARDS
DROP POLICY IF EXISTS "Enable read access for authenticated users" ON public.project_boards;
DROP POLICY IF EXISTS "Enable insert access for authenticated users" ON public.project_boards;
DROP POLICY IF EXISTS "Enable update access for authenticated users" ON public.project_boards;
DROP POLICY IF EXISTS "Enable delete access for authenticated users" ON public.project_boards;

-- BOARD MATERIALS
DROP POLICY IF EXISTS "Enable read access for authenticated users" ON public.board_materials;
DROP POLICY IF EXISTS "Enable insert access for authenticated users" ON public.board_materials;
DROP POLICY IF EXISTS "Enable update access for authenticated users" ON public.board_materials;
DROP POLICY IF EXISTS "Enable delete access for authenticated users" ON public.board_materials;

-- PURCHASE ORDERS
DROP POLICY IF EXISTS "Enable read access for authenticated users" ON public.purchase_orders;
DROP POLICY IF EXISTS "Enable insert access for authenticated users" ON public.purchase_orders;
DROP POLICY IF EXISTS "Enable update access for authenticated users" ON public.purchase_orders;
DROP POLICY IF EXISTS "Enable delete access for authenticated users" ON public.purchase_orders;

-- PURCHASE ITEMS
DROP POLICY IF EXISTS "Enable read access for authenticated users" ON public.purchase_items;
DROP POLICY IF EXISTS "Enable insert access for authenticated users" ON public.purchase_items;
DROP POLICY IF EXISTS "Enable update access for authenticated users" ON public.purchase_items;
DROP POLICY IF EXISTS "Enable delete access for authenticated users" ON public.purchase_items;

-- INVENTORY LOGS
DROP POLICY IF EXISTS "Enable read access for authenticated users" ON public.inventory_logs;
DROP POLICY IF EXISTS "Enable insert access for authenticated users" ON public.inventory_logs;
DROP POLICY IF EXISTS "Enable update access for authenticated users" ON public.inventory_logs;
DROP POLICY IF EXISTS "Enable delete access for authenticated users" ON public.inventory_logs;


-- 2. Criar policies restritivas para usuários internos

-- PROJECT BOARDS
CREATE POLICY "Internal users can read project_boards" ON public.project_boards FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'internal'));
CREATE POLICY "Internal users can insert project_boards" ON public.project_boards FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'internal'));
CREATE POLICY "Internal users can update project_boards" ON public.project_boards FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'internal')) WITH CHECK (public.has_role(auth.uid(), 'internal'));
CREATE POLICY "Internal users can delete project_boards" ON public.project_boards FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'internal'));

-- BOARD MATERIALS
CREATE POLICY "Internal users can read board_materials" ON public.board_materials FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'internal'));
CREATE POLICY "Internal users can insert board_materials" ON public.board_materials FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'internal'));
CREATE POLICY "Internal users can update board_materials" ON public.board_materials FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'internal')) WITH CHECK (public.has_role(auth.uid(), 'internal'));
CREATE POLICY "Internal users can delete board_materials" ON public.board_materials FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'internal'));

-- PURCHASE ORDERS
CREATE POLICY "Internal users can read purchase_orders" ON public.purchase_orders FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'internal'));
CREATE POLICY "Internal users can insert purchase_orders" ON public.purchase_orders FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'internal'));
CREATE POLICY "Internal users can update purchase_orders" ON public.purchase_orders FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'internal')) WITH CHECK (public.has_role(auth.uid(), 'internal'));
CREATE POLICY "Internal users can delete purchase_orders" ON public.purchase_orders FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'internal'));

-- PURCHASE ITEMS
CREATE POLICY "Internal users can read purchase_items" ON public.purchase_items FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'internal'));
CREATE POLICY "Internal users can insert purchase_items" ON public.purchase_items FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'internal'));
CREATE POLICY "Internal users can update purchase_items" ON public.purchase_items FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'internal')) WITH CHECK (public.has_role(auth.uid(), 'internal'));
CREATE POLICY "Internal users can delete purchase_items" ON public.purchase_items FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'internal'));

-- INVENTORY LOGS
CREATE POLICY "Internal users can read inventory_logs" ON public.inventory_logs FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'internal'));
CREATE POLICY "Internal users can insert inventory_logs" ON public.inventory_logs FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'internal'));
CREATE POLICY "Internal users can update inventory_logs" ON public.inventory_logs FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'internal')) WITH CHECK (public.has_role(auth.uid(), 'internal'));
CREATE POLICY "Internal users can delete inventory_logs" ON public.inventory_logs FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'internal'));
