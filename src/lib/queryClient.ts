import { QueryClient, defaultShouldDehydrateQuery } from "@tanstack/react-query";

// Modo Batman: Configuração Extrema do React Query
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      networkMode: "offlineFirst", // Cache serve offline, tenta background
      staleTime: 1000 * 60 * 5, // 5 min de freshness para UI Otimista
      gcTime: 1000 * 60 * 60 * 24, // 24h em lixo
      retry: (failureCount, error) => {
        // Não retry 404s ou 401s
        if (error instanceof Error && error.message.includes("40")) return false;
        return failureCount < 3;
      },
      refetchOnWindowFocus: false, // Evita rajadas de ~300ms por request ao alternar abas
      refetchOnReconnect: "always",
    },
    mutations: {
      // 🦇 DBRE Rule: NUNCA usar retry automático para operações de escrita (POST/PATCH/DELETE)
      // Evita race conditions, duplicação e cobrança indevida em falhas de rede.
      retry: false,
      // 🦇 DBRE Rule: NUNCA usar fila offline invisível global para mutations
      networkMode: "online",
    },
  },
});
