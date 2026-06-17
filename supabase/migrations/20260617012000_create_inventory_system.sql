-- Migration: Create Inventory System

-- 1. Boards (Quadros)
CREATE TABLE IF NOT EXISTS public.project_boards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
    codigo TEXT NOT NULL,
    tipo TEXT NOT NULL,
    norma TEXT,
    detalhado BOOLEAN DEFAULT false,
    qtd INTEGER DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Board Materials (Materiais dos Quadros)
CREATE TABLE IF NOT EXISTS public.board_materials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    board_id UUID REFERENCES public.project_boards(id) ON DELETE CASCADE,
    codigo TEXT NOT NULL,
    descricao TEXT NOT NULL,
    fabricante TEXT NOT NULL,
    tipo TEXT NOT NULL,
    necessaria INTEGER NOT NULL DEFAULT 0,
    reservado INTEGER NOT NULL DEFAULT 0,
    comprado INTEGER NOT NULL DEFAULT 0,
    estoque INTEGER NOT NULL DEFAULT 0,
    baixa BOOLEAN DEFAULT false,
    prazo TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Purchase Orders (Pedidos de Compra)
CREATE TABLE IF NOT EXISTS public.purchase_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
    fornecedor TEXT NOT NULL,
    prazo TEXT,
    status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'a_caminho', 'entregue')),
    total_unidades INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Purchase Items (Itens do Pedido)
CREATE TABLE IF NOT EXISTS public.purchase_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES public.purchase_orders(id) ON DELETE CASCADE,
    material_code TEXT NOT NULL,
    descricao TEXT NOT NULL,
    fabricante TEXT NOT NULL,
    quantidade INTEGER NOT NULL DEFAULT 0,
    quadros_relacionados TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. Inventory Logs (Histórico de Estoque)
CREATE TABLE IF NOT EXISTS public.inventory_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    material_code TEXT NOT NULL,
    descricao TEXT,
    tipo TEXT NOT NULL CHECK (tipo IN ('entrada', 'reserva', 'baixa')),
    quantidade INTEGER NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    board_id UUID REFERENCES public.project_boards(id) ON DELETE SET NULL,
    order_id UUID REFERENCES public.purchase_orders(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Set up Row Level Security
ALTER TABLE public.project_boards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.board_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_logs ENABLE ROW LEVEL SECURITY;

-- Basic Policies (Authenticated users can perform CRUD)
CREATE POLICY "Enable read access for authenticated users" ON public.project_boards FOR SELECT TO authenticated USING (true);
CREATE POLICY "Enable insert access for authenticated users" ON public.project_boards FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Enable update access for authenticated users" ON public.project_boards FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Enable delete access for authenticated users" ON public.project_boards FOR DELETE TO authenticated USING (true);

CREATE POLICY "Enable read access for authenticated users" ON public.board_materials FOR SELECT TO authenticated USING (true);
CREATE POLICY "Enable insert access for authenticated users" ON public.board_materials FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Enable update access for authenticated users" ON public.board_materials FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Enable delete access for authenticated users" ON public.board_materials FOR DELETE TO authenticated USING (true);

CREATE POLICY "Enable read access for authenticated users" ON public.purchase_orders FOR SELECT TO authenticated USING (true);
CREATE POLICY "Enable insert access for authenticated users" ON public.purchase_orders FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Enable update access for authenticated users" ON public.purchase_orders FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Enable delete access for authenticated users" ON public.purchase_orders FOR DELETE TO authenticated USING (true);

CREATE POLICY "Enable read access for authenticated users" ON public.purchase_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "Enable insert access for authenticated users" ON public.purchase_items FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Enable update access for authenticated users" ON public.purchase_items FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Enable delete access for authenticated users" ON public.purchase_items FOR DELETE TO authenticated USING (true);

CREATE POLICY "Enable read access for authenticated users" ON public.inventory_logs FOR SELECT TO authenticated USING (true);
CREATE POLICY "Enable insert access for authenticated users" ON public.inventory_logs FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Enable update access for authenticated users" ON public.inventory_logs FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Enable delete access for authenticated users" ON public.inventory_logs FOR DELETE TO authenticated USING (true);
