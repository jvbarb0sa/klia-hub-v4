import { useQueryClient } from '@tanstack/react-query';

export type Ctx<T> = { previous: T | undefined };

export function optimistic<T>(qc: ReturnType<typeof useQueryClient>, key: string[], updater: (old: T[]) => T[]) {
  const previous = qc.getQueryData<T[]>(key);
  qc.setQueryData<T[]>(key, (old) => updater(old ?? []));
  return { previous };
}

export function rollback<T>(qc: ReturnType<typeof useQueryClient>, key: string[], ctx: Ctx<T[]> | undefined) {
  if (ctx?.previous) qc.setQueryData(key, ctx.previous);
}
