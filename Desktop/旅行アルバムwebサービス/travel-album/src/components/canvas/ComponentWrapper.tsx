import { useRef, useCallback } from 'react';
import type { CanvasComponent } from '../../types';

interface Props {
  component: CanvasComponent;
  isSelected: boolean;
  onSelect: () => void;
  onUpdate: (updates: Partial<CanvasComponent>) => void;
  onDelete: () => void;
  onBringForward: () => void;
  onSendBackward: () => void;
  children: React.ReactNode;
}

const MIN_SIZE = 40;

export default function ComponentWrapper({
  component,
  isSelected,
  onSelect,
  onUpdate,
  onDelete,
  onBringForward,
  onSendBackward,
  children,
}: Props) {
  const isDragging = useRef(false);
  const isResizing = useRef<string | null>(null);
  const startPos = useRef({ x: 0, y: 0 });
  const startRect = useRef({ x: 0, y: 0, w: 0, h: 0 });

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onSelect();
    isDragging.current = true;
    startPos.current = { x: e.clientX, y: e.clientY };
    startRect.current = { x: component.x, y: component.y, w: component.width, h: component.height };

    const onMove = (ev: MouseEvent) => {
      if (!isDragging.current) return;
      const dx = ev.clientX - startPos.current.x;
      const dy = ev.clientY - startPos.current.y;
      onUpdate({ x: Math.max(0, startRect.current.x + dx), y: Math.max(0, startRect.current.y + dy) });
    };
    const onUp = () => {
      isDragging.current = false;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, [component, onSelect, onUpdate]);

  const handleResizeMouseDown = useCallback((e: React.MouseEvent, handle: string) => {
    e.stopPropagation();
    e.preventDefault();
    isResizing.current = handle;
    startPos.current = { x: e.clientX, y: e.clientY };
    startRect.current = { x: component.x, y: component.y, w: component.width, h: component.height };

    const onMove = (ev: MouseEvent) => {
      if (!isResizing.current) return;
      const dx = ev.clientX - startPos.current.x;
      const dy = ev.clientY - startPos.current.y;
      const h = isResizing.current;
      let { x, y, w, h: ht } = startRect.current;

      if (h.includes('e')) w = Math.max(MIN_SIZE, w + dx);
      if (h.includes('s')) ht = Math.max(MIN_SIZE, ht + dy);
      if (h.includes('w')) { w = Math.max(MIN_SIZE, w - dx); x = x + startRect.current.w - w; }
      if (h.includes('n')) { ht = Math.max(MIN_SIZE, ht - dy); y = y + startRect.current.h - ht; }

      onUpdate({ x: Math.max(0, x), y: Math.max(0, y), width: w, height: ht });
    };
    const onUp = () => {
      isResizing.current = null;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, [component, onUpdate]);

  const handles = [
    { id: 'n', style: { top: -4, left: '50%', transform: 'translateX(-50%)', cursor: 'n-resize' } },
    { id: 's', style: { bottom: -4, left: '50%', transform: 'translateX(-50%)', cursor: 's-resize' } },
    { id: 'e', style: { right: -4, top: '50%', transform: 'translateY(-50%)', cursor: 'e-resize' } },
    { id: 'w', style: { left: -4, top: '50%', transform: 'translateY(-50%)', cursor: 'w-resize' } },
    { id: 'ne', style: { top: -4, right: -4, cursor: 'ne-resize' } },
    { id: 'nw', style: { top: -4, left: -4, cursor: 'nw-resize' } },
    { id: 'se', style: { bottom: -4, right: -4, cursor: 'se-resize' } },
    { id: 'sw', style: { bottom: -4, left: -4, cursor: 'sw-resize' } },
  ];

  return (
    <div
      style={{
        position: 'absolute',
        left: component.x,
        top: component.y,
        width: component.width,
        height: component.height,
        zIndex: component.zIndex,
        outline: isSelected ? '2px solid #f59e0b' : 'none',
        outlineOffset: 1,
      }}
      onMouseDown={handleMouseDown}
      className="group"
    >
      {children}

      {/* Resize handles */}
      {isSelected && handles.map(h => (
        <div
          key={h.id}
          style={{
            position: 'absolute',
            width: 8,
            height: 8,
            background: '#f59e0b',
            borderRadius: 2,
            ...h.style,
          }}
          onMouseDown={e => handleResizeMouseDown(e, h.id)}
        />
      ))}

      {/* Toolbar */}
      {isSelected && (
        <div
          style={{ position: 'absolute', top: -36, left: 0, zIndex: 1000 }}
          className="flex items-center gap-1 bg-gray-800 rounded-lg px-2 py-1 text-white text-xs whitespace-nowrap"
          onMouseDown={e => e.stopPropagation()}
        >
          <button onClick={onBringForward} className="hover:text-amber-300 px-1" title="前面へ">▲</button>
          <button onClick={onSendBackward} className="hover:text-amber-300 px-1" title="背面へ">▼</button>
          <button onClick={onDelete} className="hover:text-red-300 px-1 ml-1" title="削除">✕</button>
        </div>
      )}
    </div>
  );
}
