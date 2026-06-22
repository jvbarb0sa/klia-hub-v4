import { useSyncExternalStore } from 'react';

let isOpen = false;
const listeners: Set<() => void> = new Set();

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

function getSnapshot() {
  return isOpen;
}

export const changelogStoreActions = {
  open: () => {
    isOpen = true;
    emit();
  },
  close: () => {
    isOpen = false;
    emit();
  },
  setIsOpen: (value: boolean) => {
    isOpen = value;
    emit();
  }
};

export function useChangelogStore() {
  const currentIsOpen = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return {
    isOpen: currentIsOpen,
    ...changelogStoreActions
  };
}
