import { useSyncExternalStore } from 'react';
import type { TeamMember } from '@/types';

let members: TeamMember[] = [];
const listeners = new Set<() => void>();
let version = 0;

function emit() { version++; listeners.forEach((l) => l()); }
function subscribe(l: () => void) { listeners.add(l); return () => listeners.delete(l); }
function getSnapshot() { return version; }

export function hydrateTeamMembers(data: TeamMember[]) {
  members = [...data];
  emit();
}

export function clearTeamStore() {
  members = [];
  emit();
}

export function useTeamStore() {
  useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return { members };
}

export function getTeamMembers() { return members; }
export function getTeamMember(id: string) { return members.find((m) => m.id === id); }

export function addTeamMember(data: Omit<TeamMember, 'id'>) {
  const newMember: TeamMember = { ...data, id: 'tm' + Date.now() };
  members = [...members, newMember];
  emit();
  return newMember;
}

export function updateTeamMember(id: string, data: Partial<Omit<TeamMember, 'id'>>) {
  members = members.map((m) => (m.id === id ? { ...m, ...data } : m));
  emit();
}

export function deleteTeamMember(id: string) {
  members = members.filter((m) => m.id !== id);
  emit();
}
