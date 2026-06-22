import { useSyncExternalStore } from 'react';
import type { Client } from '@/types';

let clients: Client[] = [];
const listeners = new Set<() => void>();
let version = 0;

function emit() { version++; listeners.forEach((l) => l()); }
function subscribe(l: () => void) { listeners.add(l); return () => listeners.delete(l); }
function getSnapshot() { return version; }

export function hydrateClients(data: Client[]) {
  clients = [...data];
  emit();
}

export function clearClientStore() {
  clients = [];
  emit();
}

export function useClientStore() {
  useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return { clients };
}

export function getStoreClients() { return clients; }
export function getClient(id: string) { return clients.find((c) => c.id === id); }

export function addClient(data: Omit<Client, 'id'>) {
  const newClient: Client = { ...data, id: 'c' + Date.now() };
  clients = [...clients, newClient];
  emit();
  return newClient;
}

export function updateClient(id: string, data: Partial<Omit<Client, 'id'>>) {
  clients = clients.map((c) => (c.id === id ? { ...c, ...data } : c));
  emit();
}

export function deleteClient(id: string) {
  clients = clients.filter((c) => c.id !== id);
  emit();
}
