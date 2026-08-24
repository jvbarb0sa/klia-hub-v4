import { useEffect } from 'react';

export function useGlobalShortcuts() {
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const activeTag = (document.activeElement?.tagName || '').toLowerCase();
      const isInputActive = activeTag === 'input' || activeTag === 'textarea' || document.activeElement?.getAttribute('contenteditable') === 'true';

      // Tecla '/' para focar na busca da página
      if (e.key === '/' && !isInputActive) {
        e.preventDefault();
        const searchInput = document.querySelector<HTMLInputElement>(
          'input[type="search"], input[placeholder*="Buscar"], input[placeholder*="buscar"], input[placeholder*="Search"]'
        );
        if (searchInput) {
          searchInput.focus();
          searchInput.select();
        }
      }

      // Tecla 'n' ou 'N' para acionar criação rápida se não estiver digitando
      if ((e.key === 'n' || e.key === 'N') && !isInputActive && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const primaryActionButton = document.querySelector<HTMLButtonElement>(
          'button[data-primary-action="true"], button[title*="Novo"], button[title*="Criar"]'
        );
        if (primaryActionButton) {
          e.preventDefault();
          primaryActionButton.click();
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);
}
