
-- 1. profiles: NDA signed flag
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS nda_signed boolean NOT NULL DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS nda_signed_at timestamptz;

-- 2. payments: campos usados pelo frontend
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS method text;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS receipt_url text;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

DROP TRIGGER IF EXISTS update_payments_updated_at ON public.payments;
CREATE TRIGGER update_payments_updated_at
  BEFORE UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 3. Inventário (Estoque) - novas tabelas
CREATE TABLE IF NOT EXISTS public.project_boards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id text REFERENCES public.projects(id) ON DELETE CASCADE,
  codigo text NOT NULL,
  tipo text NOT NULL DEFAULT '',
  norma text,
  detalhado boolean NOT NULL DEFAULT false,
  qtd integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.project_boards TO authenticated;
GRANT ALL ON public.project_boards TO service_role;
ALTER TABLE public.project_boards ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Internal manage boards" ON public.project_boards FOR ALL
  TO authenticated USING (public.has_role(auth.uid(), 'internal'))
  WITH CHECK (public.has_role(auth.uid(), 'internal'));

CREATE TABLE IF NOT EXISTS public.board_materials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  board_id uuid REFERENCES public.project_boards(id) ON DELETE CASCADE,
  codigo text NOT NULL,
  descricao text NOT NULL DEFAULT '',
  fabricante text NOT NULL DEFAULT '',
  tipo text NOT NULL DEFAULT '',
  necessaria integer NOT NULL DEFAULT 0,
  reservado integer NOT NULL DEFAULT 0,
  comprado integer NOT NULL DEFAULT 0,
  estoque integer NOT NULL DEFAULT 0,
  baixa boolean NOT NULL DEFAULT false,
  prazo text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.board_materials TO authenticated;
GRANT ALL ON public.board_materials TO service_role;
ALTER TABLE public.board_materials ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Internal manage materials" ON public.board_materials FOR ALL
  TO authenticated USING (public.has_role(auth.uid(), 'internal'))
  WITH CHECK (public.has_role(auth.uid(), 'internal'));

CREATE TABLE IF NOT EXISTS public.purchase_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id text REFERENCES public.projects(id) ON DELETE SET NULL,
  fornecedor text NOT NULL DEFAULT '',
  prazo text,
  status text NOT NULL DEFAULT 'pendente',
  total_unidades integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.purchase_orders TO authenticated;
GRANT ALL ON public.purchase_orders TO service_role;
ALTER TABLE public.purchase_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Internal manage purchase_orders" ON public.purchase_orders FOR ALL
  TO authenticated USING (public.has_role(auth.uid(), 'internal'))
  WITH CHECK (public.has_role(auth.uid(), 'internal'));

CREATE TABLE IF NOT EXISTS public.purchase_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid REFERENCES public.purchase_orders(id) ON DELETE CASCADE,
  material_code text NOT NULL,
  descricao text NOT NULL DEFAULT '',
  fabricante text NOT NULL DEFAULT '',
  quantidade integer NOT NULL DEFAULT 0,
  quadros_relacionados text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.purchase_items TO authenticated;
GRANT ALL ON public.purchase_items TO service_role;
ALTER TABLE public.purchase_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Internal manage purchase_items" ON public.purchase_items FOR ALL
  TO authenticated USING (public.has_role(auth.uid(), 'internal'))
  WITH CHECK (public.has_role(auth.uid(), 'internal'));

CREATE TABLE IF NOT EXISTS public.inventory_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  material_code text NOT NULL,
  descricao text,
  tipo text NOT NULL,
  quantidade integer NOT NULL DEFAULT 0,
  user_id uuid,
  board_id uuid REFERENCES public.project_boards(id) ON DELETE SET NULL,
  order_id uuid REFERENCES public.purchase_orders(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.inventory_logs TO authenticated;
GRANT ALL ON public.inventory_logs TO service_role;
ALTER TABLE public.inventory_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Internal manage inventory_logs" ON public.inventory_logs FOR ALL
  TO authenticated USING (public.has_role(auth.uid(), 'internal'))
  WITH CHECK (public.has_role(auth.uid(), 'internal'));

NOTIFY pgrst, 'reload schema';
