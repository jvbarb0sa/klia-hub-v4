import { useSyncExternalStore } from 'react';
import { latestRelease } from '@/config/changelog';

const STORAGE_KEY = 'klia_last_viewed_changelog';

function readLastViewed(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    // Safari em modo privado / storage bloqueado: trate como "nunca visto".
    return null;
  }
}

function writeLastViewed(version: string) {
  try {
    localStorage.setItem(STORAGE_KEY, version);
  } catch {
    /* sem persistência o modal reabre no próximo boot — aceitável */
  }
}

let isOpen = false;
let lastViewed = readLastViewed();

interface ChangelogSnapshot {
  isOpen: boolean;
  /** true enquanto a release atual não tiver sido lida neste navegador */
  hasUnread: boolean;
}

// useSyncExternalStore exige snapshot estável: só recriamos o objeto no emit().
let snapshot: ChangelogSnapshot = {
  isOpen,
  hasUnread: lastViewed !== latestRelease.version,
};

const listeners: Set<() => void> = new Set();

function emit() {
  snapshot = { isOpen, hasUnread: lastViewed !== latestRelease.version };
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

function getSnapshot() {
  return snapshot;
}

export const changelogStoreActions = {
  open: () => {
    isOpen = true;
    emit();
  },
  /** Fecha e marca a release atual como lida. */
  close: () => {
    isOpen = false;
    lastViewed = latestRelease.version;
    writeLastViewed(latestRelease.version);
    emit();
  },
  setIsOpen: (value: boolean) => {
    if (value) changelogStoreActions.open();
    else changelogStoreActions.close();
  },
};

export function useChangelogStore() {
  const { isOpen: open, hasUnread } = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return { isOpen: open, hasUnread, ...changelogStoreActions };
}
