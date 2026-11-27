'use client';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/Dialog.jsx';

const SHORTCUT_GROUPS = [
  {
    title: 'Global Navigation',
    items: [
      { keys: ['⌘K', 'Ctrl+K'], desc: 'Toggle interactive Command Palette' },
      { keys: ['/'], desc: 'Open Command Palette (when not typing)' },
      { keys: ['?'], desc: 'Open Keyboard Shortcuts reference' },
      { keys: ['Esc'], desc: 'Close active palette, dialog, or drawer' },
    ],
  },
  {
    title: 'List, Grid & Command Detail',
    items: [
      { keys: ['j', 'k'], desc: 'Move selection down / up in Category grids & Practice list' },
      { keys: ['Enter'], desc: 'Open highlighted command in Category grid' },
      { keys: ['c'], desc: 'Copy primary syntax block on Command detail page' },
    ],
  },
];

export default function ShortcutsDialog({ open, onOpenChange }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="ca-shortcuts-dialog">
        <DialogHeader>
          <DialogTitle>Keyboard Shortcuts</DialogTitle>
          <DialogDescription>
            Navigate CommandAtlas without leaving the keyboard. Single-key shortcuts pause
            automatically inside text inputs.
          </DialogDescription>
        </DialogHeader>

        <div className="ca-shortcuts-body">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.title} className="ca-shortcut-group">
              <h3 className="ca-shortcut-group-title">{group.title}</h3>
              <div className="ca-shortcut-rows">
                {group.items.map((item) => (
                  <div key={item.desc} className="ca-shortcut-row">
                    <span className="ca-shortcut-desc">{item.desc}</span>
                    <div className="ca-shortcut-keys">
                      {item.keys.map((k, idx) => (
                        <span key={k} className="ca-shortcut-key-wrap">
                          {idx > 0 && <span className="ca-shortcut-or">/</span>}
                          <kbd className="ca-kbd">{k}</kbd>
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
