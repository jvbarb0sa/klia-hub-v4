import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/AuthProvider';

export function useNDA() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const queryKey = ['nda', user?.id];

  const query = useQuery({
    queryKey,
    queryFn: async () => {
      if (!user) return false;
      const { data, error } = await supabase
        .from('profiles')
        .select('nda_signed')
        .eq('id', user.id)
        .single();
      
      if (error) {
        console.error('Error fetching NDA status:', error);
        return false;
      }
      
      return !!data?.nda_signed;
    },
    enabled: !!user?.id,
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 10,
  });

  const mutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Usuário não autenticado');
      
      const { error } = await supabase
        .from('profiles')
        .update({ nda_signed: true })
        .eq('id', user.id);
      
      if (error) throw error;
      return true;
    },
    onMutate: async () => {
      // Optimistic update
      await queryClient.cancelQueries({ queryKey });
      const previousValue = queryClient.getQueryData(queryKey);
      
      queryClient.setQueryData(queryKey, true);

      return { previousValue };
    },
    onError: (err, variables, context) => {
      // Rollback
      if (context?.previousValue !== undefined) {
        queryClient.setQueryData(queryKey, context.previousValue);
      }
      console.error('Erro ao assinar NDA:', err);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey });
    }
  });

  return {
    isSigned: !!query.data,
    isLoading: query.isLoading,
    sign: mutation.mutateAsync,
    isSigning: mutation.isPending
  };
}
