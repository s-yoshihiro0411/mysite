import { useEffect, useRef, type ReactNode } from 'react';

export interface ContextMenuItem {
  label?: string;
  icon?: ReactNode;
  danger?: boolean;
  separator?: boolean;
  onClick?: () => void;
}

interface ContextMenuProps {
  open: boolean;
  x: number;
  y: number;
  items: ContextMenuItem[];
  onClose: () => void;
}

export function ContextMenu({ open, x, y, items, onClose }: ContextMenuProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent && e.key !== 'Escape') return;
      if (e instanceof MouseEvent && ref.current?.contains(e.target as Node)) return;
      onClose();
    };
    window.addEventListener('mousedown', handler);
    window.addEventListener('keydown', handler);
    return () => {
      window.removeEventListener('mousedown', handler);
      window.removeEventListener('keydown', handler);
    };
  }, [open, onClose]);

  if (!open) return null;

  // Prevent overflow
  const menuW = 168;
  const menuH = items.length * 36 + 8;
  const left = x + menuW > window.innerWidth ? x - menuW : x;
  const top = y + menuH > window.innerHeight ? y - menuH : y;

  return (
    <div
      ref={ref}
      className="fixed z-[5000] bg-[#FFFEFB] border border-[#EDE8E0] rounded shadow-[0_8px_24px_rgba(61,43,31,0.14)] overflow-hidden animate-menu"
      style={{ left, top, minWidth: menuW }}
    >
      {items.map((item, i) => (
        item.separator
          ? <div key={i} className="h-px bg-[#EDE8E0] my-1" />
          : (
            <button
              key={i}
              onClick={() => { item.onClick?.(); onClose(); }}
              className={`w-full text-left px-4 py-2.5 flex items-center gap-2 text-[12px] tracking-wider transition-colors ${
                item.danger
                  ? 'text-[#C0392B] hover:bg-[#FEF0EE]'
                  : 'text-[#1C1A17] hover:bg-[#F5EFE6]'
              }`}
              style={{ fontFamily: "'Lato', sans-serif", letterSpacing: '0.04em' }}
            >
              {item.icon && <span className="flex-shrink-0">{item.icon}</span>}
              {item.label}
            </button>
          )
      ))}
    </div>
  );
}
