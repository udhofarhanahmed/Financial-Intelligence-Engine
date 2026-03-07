import React, { useEffect } from 'react';
import { X, Keyboard } from 'lucide-react';
import { Modal } from './Modal';
import { KEYBOARD_SHORTCUTS, getShortcutDisplay } from '../../utils/shortcuts';

interface KeyboardShortcutsProps {
  isOpen: boolean;
  onClose: () => void;
}

export function KeyboardShortcuts({ isOpen, onClose }: KeyboardShortcutsProps) {
  const categories = [...new Set(KEYBOARD_SHORTCUTS.map((s) => s.category))];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Keyboard Shortcuts" size="lg">
      <div className="space-y-6">
        <div className="flex items-center gap-2 text-slate-400 text-sm">
          <Keyboard size={16} />
          <span>Quick reference for all keyboard shortcuts</span>
        </div>

        {categories.map((category) => (
          <div key={category}>
            <h4 className="text-sm font-semibold text-slate-300 mb-3">{category}</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {KEYBOARD_SHORTCUTS.filter((s) => s.category === category).map((shortcut) => (
                <div
                  key={shortcut.key}
                  className="flex items-center justify-between bg-slate-700/50 rounded-lg px-3 py-2"
                >
                  <span className="text-sm text-slate-300">{shortcut.description}</span>
                  <kbd className="px-2 py-1 bg-slate-800 border border-slate-600 rounded text-xs font-mono text-slate-400">
                    {getShortcutDisplay(shortcut.key)}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        ))}

        <div className="border-t border-slate-700 pt-4">
          <p className="text-xs text-slate-500">
            Tip: Press <kbd className="px-1.5 py-0.5 bg-slate-800 rounded">?</kbd> anytime to open this help
          </p>
        </div>
      </div>
    </Modal>
  );
}
