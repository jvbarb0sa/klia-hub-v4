export type Board = {
  id: string;
  project_id: string | null;
  codigo: string;
  tipo: string;
  norma: string | null;
  detalhado: boolean;
  qtd: number;
  created_at: string;
};

export type BoardMaterial = {
  id: string;
  board_id: string | null;
  codigo: string;
  descricao: string;
  fabricante: string;
  tipo: string;
  necessaria: number;
  reservado: number;
  comprado: number;
  estoque: number;
  baixa: boolean;
  prazo: string | null;
  created_at: string;
};

export type PurchaseOrder = {
  id: string;
  project_id: string | null;
  fornecedor: string;
  prazo: string | null;
  status: 'pendente' | 'a_caminho' | 'entregue';
  total_unidades: number;
  created_at: string;
};

export type PurchaseItem = {
  id: string;
  order_id: string | null;
  material_code: string;
  descricao: string;
  fabricante: string;
  quantidade: number;
  quadros_relacionados: string | null;
  created_at: string;
};

export type InventoryLog = {
  id: string;
  material_code: string;
  descricao: string | null;
  tipo: 'entrada' | 'reserva' | 'baixa';
  quantidade: number;
  user_id: string | null;
  board_id: string | null;
  order_id: string | null;
  created_at: string;
};

export type BoardWithMaterials = Board & {
  materiais: BoardMaterial[];
};
