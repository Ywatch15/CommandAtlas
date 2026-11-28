'use client';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/Sheet.jsx';
import Kbd from '@/components/ui/Kbd.jsx';

const SHORTCUT_GROUPS = [
  {
    title: 'Global & Palette',
    items: [
      { keys: [['⌘K'], ['Ctrl+K']], desc: 'Toggle Command Palette' },
      { keys: [['/']], desc: 'Focus search / open Command Palette' },
      { keys: [['?']], desc: 'Open Keyboard Shortcuts sheet' },
      { keys: [['Esc']], desc: 'Close active palette, sheet, or drawer' },
    ],
  },
  {
    title: 'Go To Pages (Chord)',
    items: [
      { keys: [['g', 'h']], desc: 'Go to Home' },
      { keys: [['g', 'c']], desc: 'Go to Categories' },
      { keys: [['g', 'p']], desc: 'Go to Practice Labs' },
      { keys: [['g', 'i']], desc: 'Go to Interview Prep' },
    ],
  },
  {
    title: 'List, Grid & Command Detail',
    items: [
      { keys: [['j'], ['k']], desc: 'Move selection down / up in lists & grids' },
      { keys: [['Enter']], desc: 'Open highlighted command' },
      { keys: [['c']], desc: 'Copy primary syntax block on Command detail page' },
    ],
  },
];

export default function ShortcutsDialog({ open, onOpenChange }) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Keyboard Shortcuts</SheetTitle>
          <SheetDescription>
            Navigate CommandAtlas without leaving the keyboard. Single-key shortcuts pause
            automatically inside text inputs.
          </SheetDescription>
        </SheetHeader>

        <div className="ca-shortcuts-body">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.title} className="ca-shortcut-group">
              <h3 className="ca-shortcut-group-title">{group.title}</h3>
              <div className="ca-shortcut-rows">
                {group.items.map((item) => (
                  <div key={item.desc} className="ca-shortcut-row">
                    <span className="ca-shortcut-desc">{item.desc}</span>
                    <div className="ca-shortcut-keys">
                      {item.keys.map((seq, idx) => (
                        <span key={seq.join('+')} className="ca-shortcut-key-wrap">
                          {idx > 0 && <span className="ca-shortcut-or">/</span>}
                          <span className="inline-flex items-center gap-1">
                            {seq.map((k, kIdx) => (
                              <span key={k} className="inline-flex items-center gap-1">
                                {kIdx > 0 && <span className="ca-shortcut-or">then</span>}
                                <Kbd>{k}</Kbd>
                              </span>
                            ))}
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}
