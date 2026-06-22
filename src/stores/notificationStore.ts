import { useSyncExternalStore } from 'react';

export interface Notification {
  id: string;
  title: string;
  description: string;
  projectId?: string;
  type: 'update' | 'stage' | 'document' | 'call' | 'cost' | 'system' | 'checklist' | 'approval' | 'message';
  read: boolean;
  createdAt: string;
}

let notifications: Notification[] = [];
const listeners = new Set<() => void>();
let version = 0;

function emit() { version++; listeners.forEach((l) => l()); }
function subscribe(l: () => void) { listeners.add(l); return () => listeners.delete(l); }
function getSnapshot() { return version; }

export function useNotificationStore() {
  useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return {
    notifications,
    unreadCount: notifications.filter((n) => !n.read).length,
  };
}

export function addNotification(data: Omit<Notification, 'id' | 'read' | 'createdAt'>) {
  const n: Notification = {
    ...data,
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    read: false,
    createdAt: new Date().toISOString(),
  };
  notifications = [n, ...notifications].slice(0, 50);
  emit();
  return n;
}

export function markAsRead(id: string) {
  notifications = notifications.map((n) => (n.id === id ? { ...n, read: true } : n));
  emit();
}

export function markAllAsRead() {
  notifications = notifications.map((n) => ({ ...n, read: true }));
  emit();
}

export function getNotifications() { return notifications; }

export function clearNotificationStore() {
  notifications = [];
  emit();
}
