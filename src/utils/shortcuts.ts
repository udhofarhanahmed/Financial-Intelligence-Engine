export interface KeyboardShortcut {
  key: string;
  description: string;
  category: string;
}

export const KEYBOARD_SHORTCUTS: KeyboardShortcut[] = [
  { key: 'g d', description: 'Go to Dashboard', category: 'Navigation' },
  { key: 'g f', description: 'Go to Data Doctor', category: 'Navigation' },
  { key: 'g m', description: 'Go to Metrics', category: 'Navigation' },
  { key: 'g r', description: 'Go to Risks', category: 'Navigation' },
  { key: 'g p', description: 'Go to Peers', category: 'Navigation' },
  { key: 'g s', description: 'Go to Scenarios', category: 'Navigation' },
  { key: 'g a', description: 'Go to Advanced', category: 'Navigation' },
  { key: 'g e', description: 'Go to Reports', category: 'Navigation' },
  { key: 'g t', description: 'Go to Settings', category: 'Navigation' },
  { key: '/', description: 'Search metrics', category: 'Actions' },
  { key: '?', description: 'Show keyboard shortcuts', category: 'Help' },
  { key: 'u', description: 'Upload CSV', category: 'Actions' },
  { key: 'e', description: 'Export report', category: 'Actions' },
  { key: 'r', description: 'Refresh data', category: 'Actions' },
  { key: 'Escape', description: 'Close modal', category: 'General' },
  { key: 'h', description: 'Toggle sidebar', category: 'General' },
];

export function setupKeyboardShortcuts(
  handlers: Record<string, () => void>
): () => void {
  let pendingG = false;
  let gTimeout: NodeJS.Timeout;

  function handleKeyDown(e: KeyboardEvent) {
    // Ignore if typing in input
    if (
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLTextAreaElement
    ) {
      return;
    }

    const key = e.key.toLowerCase();

    // Handle 'g' prefix shortcuts
    if (key === 'g') {
      pendingG = true;
      gTimeout = setTimeout(() => {
        pendingG = false;
      }, 800);
      return;
    }

    if (pendingG) {
      clearTimeout(gTimeout);
      pendingG = false;

      const shortcut = `g ${key}`;
      if (handlers[shortcut]) {
        e.preventDefault();
        handlers[shortcut]();
        return;
      }
    }

    // Single key shortcuts
    if (handlers[key]) {
      e.preventDefault();
      handlers[key]();
    }
  }

  document.addEventListener('keydown', handleKeyDown);

  return () => {
    document.removeEventListener('keydown', handleKeyDown);
    clearTimeout(gTimeout);
  };
}

export function getShortcutDisplay(shortcut: string): string {
  const keyMap: Record<string, string> = {
    ' ': 'Space',
    'g d': 'G → D',
    'g f': 'G → F',
    'g m': 'G → M',
    'g r': 'G → R',
    'g p': 'G → P',
    'g s': 'G → S',
    'g a': 'G → A',
    'g e': 'G → E',
    'g t': 'G → T',
  };

  return keyMap[shortcut] || shortcut.toUpperCase();
}
