import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase as _typedSupabase } from '@/integrations/supabase/client';
// Inventory tables (project_boards, board_materials, purchase_orders, purchase_items,
// inventory_logs) are not yet in the generated Supabase types; cast to any so this
// hook keeps compiling until the schema is fully migrated.
const supabase: any = _typedSupabase;
import type { BoardWithMaterials, BoardMaterial, PurchaseOrder, PurchaseItem, InventoryLog } from '@/types/inventory';
import { QUADROS_NEXUS710 } from '@/data/nexus710';
import { QUADROS_LOTUS } from '@/data/lotusTower';

// --- QUERIES ---

export function useBoards(projectId?: string) {
  return useQuery({
    queryKey: ['inventory-boards', projectId],
    queryFn: async () => {
      // First try to fetch from Supabase. If tables don't exist yet, this might fail,
      // so we should handle errors gracefully or fallback to empty array.
      let query = supabase
        .from('project_boards')
        .select('*')
        .order('created_at', { ascending: true })
        .limit(500);
        
      if (projectId && projectId !== 'mock-nexus-710') {
        query = query.eq('project_id', projectId);
      }

      const { data: boardsData, error: boardsErr } = await query;

      if (boardsErr) {
        console.error('Error fetching boards:', boardsErr);
        if (boardsErr.code === '42P01') {
          console.warn('Tables missing. Run the migration SQL in your Supabase dashboard.');
        }
        // FALLBACK TO MOCK DATA if migration not applied yet
        if (projectId === 'mock-nexus-710' || projectId === 'mock-lotus-tower' || !projectId) {
          const mockSource = projectId === 'mock-lotus-tower' ? QUADROS_LOTUS : QUADROS_NEXUS710;
          return mockSource.map(q => ({
            ...q,
            project_id: null,
            created_at: new Date().toISOString(),
            materiais: q.materiais.map((m, idx) => ({
              ...m,
              id: `mock-mat-${q.id}-${idx}`,
              board_id: q.id,
              baixa: !!m.baixa,
              prazo: m.prazo || null,
              created_at: new Date().toISOString()
            }))
          })) as unknown as BoardWithMaterials[];
        }
        return [];
      }

      const { data: materialsData, error: materialsErr } = await supabase
        .from('board_materials')
        .select('*')
        .limit(2000); // Materials can be more than 500, but we still limit to prevent OOM

      if (materialsErr) throw new Error(materialsErr.message);

      // Link materials to boards
      const boards: BoardWithMaterials[] = (boardsData || []).map((b: any) => ({
        ...b,
        materiais: (materialsData || []).filter((m: any) => m.board_id === b.id)
      }));

      return boards;
    }
  });
}

export function usePurchases() {
  return useQuery({
    queryKey: ['inventory-purchases'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('purchase_orders')
        .select('*, purchase_items(*)')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching purchases:', error);
        if (error.code === '42P01') {
          console.warn('Tables missing for purchases. Returning mock data.');
          return [
            {
              id: 'mock-sc-1',
              fornecedor: 'WAGO Eletroeletrônicos Ltda',
              status: 'pendente',
              total_unidades: 240,
              prazo: '15/07/26',
              created_at: new Date().toISOString(),
              purchase_items: [
                { id: 'item-1', descricao: 'Borne de Passagem 2.5mm', fabricante: 'WAGO', material_code: 'WG-2002-1201', quantidade: 200, quadros_relacionados: 'QGBT-01, QGBT-02' },
                { id: 'item-2', descricao: 'Poste Final', fabricante: 'WAGO', material_code: 'WG-2009-115', quantidade: 40, quadros_relacionados: 'QGBT-01' }
              ]
            },
            {
              id: 'mock-sc-2',
              fornecedor: 'Schneider Electric Brasil',
              status: 'entregue',
              total_unidades: 12,
              prazo: '10/07/26',
              created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
              purchase_items: [
                { id: 'item-3', descricao: 'Disjuntor Motor 4-6.3A', fabricante: 'Schneider', material_code: 'GV2ME10', quantidade: 12, quadros_relacionados: 'CCM-01' }
              ]
            }
          ] as unknown as (PurchaseOrder & { purchase_items: PurchaseItem[] })[];
        }
        throw new Error(error.message);
      }
      return data as (PurchaseOrder & { purchase_items: PurchaseItem[] })[];
    }
  });
}

export function useInventoryLogs() {
  return useQuery({
    queryKey: ['inventory-logs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('inventory_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(500);

      if (error) throw new Error(error.message);
      return data as InventoryLog[];
    }
  });
}

// --- MUTATIONS ---

export function useReserveMaterial() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ materialId, quantidade, boardId, codigo, descricao }: { materialId: string, quantidade: number, boardId: string, codigo: string, descricao: string }) => {
      // 1. Get current material
      const { data: mat, error: getErr } = await supabase
        .from('board_materials')
        .select('reservado, estoque')
        .eq('id', materialId)
        .single();
      
      if (getErr || !mat) throw new Error(getErr?.message || 'Material not found');

      const newReservado = mat.reservado + quantidade;
      const newEstoque = Math.max(0, mat.estoque - quantidade);

      // 2. Update material
      const { error: updateErr } = await supabase
        .from('board_materials')
        .update({ reservado: newReservado, estoque: newEstoque })
        .eq('id', materialId);

      if (updateErr) throw new Error(updateErr.message);

      // 3. Log transaction
      const { data: user } = await supabase.auth.getUser();
      const { error: logErr } = await supabase
        .from('inventory_logs')
        .insert({
          material_code: codigo,
          descricao,
          tipo: 'reserva',
          quantidade,
          user_id: user?.user?.id || null,
          board_id: boardId
        });

      if (logErr) throw new Error(logErr.message);
      return true;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory-boards'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-logs'] });
    }
  });
}

export function useBaixaMaterial() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ materialId, codigo, descricao }: { materialId: string, codigo: string, descricao: string }) => {
      const { error: updateErr } = await supabase
        .from('board_materials')
        .update({ baixa: true })
        .eq('id', materialId);

      if (updateErr) throw new Error(updateErr.message);

      const { data: user } = await supabase.auth.getUser();
      await supabase.from('inventory_logs').insert({
        material_code: codigo,
        descricao,
        tipo: 'baixa',
        quantidade: 0,
        user_id: user?.user?.id || null
      });

      return true;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory-boards'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-logs'] });
    }
  });
}

export function useCreatePurchaseOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ fornecedor, prazo, items }: { fornecedor: string, prazo: string | null, items: any[] }) => {
      const total_unidades = items.reduce((s, i) => s + i.quantidade, 0);

      // 1. Create order
      const { data: order, error: orderErr } = await supabase
        .from('purchase_orders')
        .insert({
          fornecedor,
          prazo,
          status: 'pendente',
          total_unidades
        })
        .select()
        .single();

      if (orderErr) throw new Error(orderErr.message);

      // 2. Insert items
      const insertItems = items.map(i => ({
        order_id: order.id,
        material_code: i.codigo,
        descricao: i.descricao,
        fabricante: i.fabricante,
        quantidade: i.quantidade,
        quadros_relacionados: i.quadroId
      }));

      const { error: itemsErr } = await supabase
        .from('purchase_items')
        .insert(insertItems);

      if (itemsErr) throw new Error(itemsErr.message);

      // 3. Update board materials (mark as comprado)
      for (const item of items) {
        // We need to distribute the "comprado" qty across materials that match the code
        // For simplicity in a single API call without RPC, we can just fetch all matching materials and update them iteratively
        const { data: mats } = await supabase
          .from('board_materials')
          .select('id, necessaria, reservado, comprado, estoque')
          .eq('codigo', item.codigo);
        
        if (mats) {
          let remainingToMark = item.quantidade;
          for (const m of mats) {
            if (remainingToMark <= 0) break;
            const falta = Math.max(0, m.necessaria - m.reservado - m.comprado - m.estoque);
            if (falta > 0) {
              const applied = Math.min(falta, remainingToMark);
              await supabase
                .from('board_materials')
                .update({ comprado: m.comprado + applied })
                .eq('id', m.id);
              remainingToMark -= applied;
            }
          }
        }
      }

      return order;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory-boards'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-purchases'] });
    }
  });
}

export function useReceivePurchase() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ orderId, items }: { orderId: string, items: any[] }) => {
      // 1. Update order status
      const { error: orderErr } = await supabase
        .from('purchase_orders')
        .update({ status: 'entregue' })
        .eq('id', orderId);

      if (orderErr) throw new Error(orderErr.message);

      const { data: user } = await supabase.auth.getUser();

      // 2. Add to inventory and log
      for (const item of items) {
        // Log entrada
        await supabase.from('inventory_logs').insert({
          material_code: item.material_code,
          descricao: item.descricao,
          tipo: 'entrada',
          quantidade: item.quantidade,
          user_id: user?.user?.id || null,
          order_id: orderId
        });

        // Add to global stock by updating materials (transform comprado -> estoque)
        const { data: mats } = await supabase
          .from('board_materials')
          .select('id, comprado, estoque')
          .eq('codigo', item.material_code);
        
        if (mats) {
          let remainingToAdd = item.quantidade;
          for (const m of mats) {
            if (remainingToAdd <= 0) break;
            // Distribute stock to those waiting for delivery
            if (m.comprado > 0) {
              const applied = Math.min(m.comprado, remainingToAdd);
              await supabase
                .from('board_materials')
                .update({ 
                  comprado: m.comprado - applied,
                  estoque: m.estoque + applied
                })
                .eq('id', m.id);
              remainingToAdd -= applied;
            }
          }
          
          // If there is still stock left, we just add it to the first material entry found,
          // or we ideally should have a global inventory table. But sticking to board_materials:
          if (remainingToAdd > 0 && mats.length > 0) {
            await supabase
              .from('board_materials')
              .update({ estoque: mats[0].estoque + remainingToAdd })
              .eq('id', mats[0].id);
          }
        }
      }
      return true;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory-boards'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-purchases'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-logs'] });
    }
  });
}
