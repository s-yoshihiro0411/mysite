import { useState, useEffect, useRef, useCallback, useReducer, useLayoutEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Undo2, Redo2, BringToFront, SendToBack, Copy, Trash2,
  Save, Eye, Plus, Image, Receipt, Calendar,
  DollarSign, Sun, Star, Minus, MapPin, Layers,
  Bold, Italic, Underline, Sticker,
} from 'lucide-react';
import type {
  Album, Page, CanvasComponent, ComponentType,
  PhotoData, TitleData, TextData, WeatherData, RatingData, DividerData,
  ItineraryData, LocationData, ExpenseData, FrameType, FilterType,
} from '../types';
import {
  getAlbum, getPagesByAlbum, savePage, savePages, deletePage,
  getComponentsByPage, saveComponents, deleteComponentsByPage,
} from '../db';
import { nanoid } from '../utils/nanoid';
import { useToast } from '../components/ui/Toast';
import { Modal } from '../components/ui/Modal';
import { ContextMenu, type ContextMenuItem } from '../components/ui/ContextMenu';
import { DeleteConfirmModal } from '../components/ui/DeleteConfirmModal';

const CANVAS_W = 716;
const CANVAS_H = 508;

// ─── Undo/Redo ────────────────────────────────────────────────────────────
type HistoryAction =
  | { type: 'SET'; payload: CanvasComponent[] }
  | { type: 'UNDO' }
  | { type: 'REDO' };

interface UndoState {
  past: CanvasComponent[][];
  present: CanvasComponent[];
  future: CanvasComponent[][];
}

function historyReducer(state: UndoState, action: HistoryAction): UndoState {
  switch (action.type) {
    case 'SET': return { past: [...state.past.slice(-19), state.present], present: action.payload, future: [] };
    case 'UNDO': {
      if (!state.past.length) return state;
      const prev = state.past[state.past.length - 1];
      return { past: state.past.slice(0, -1), present: prev, future: [state.present, ...state.future] };
    }
    case 'REDO': {
      if (!state.future.length) return state;
      return { past: [...state.past, state.present], present: state.future[0], future: state.future.slice(1) };
    }
    default: return state;
  }
}

// ─── Defaults ─────────────────────────────────────────────────────────────
function defaultData(type: ComponentType): CanvasComponent['data'] {
  switch (type) {
    case 'photo':    return { imageId: undefined, frame: 'none', filter: 'none', opacity: 100 };
    case 'ticket':   return { imageId: undefined, label: '', frame: 'none', filter: 'none', opacity: 100 };
    case 'title':    return { text: 'タイトル', font: 'Playfair Display', fontSize: 24, color: '#3D2B1F', bold: true, italic: false, underline: false, align: 'left', bgColor: 'transparent', opacity: 100 };
    case 'text':     return { text: 'テキストを入力…', font: 'Noto Serif JP', fontSize: 14, color: '#3D2B1F', bold: false, italic: false, underline: false, bgColor: 'rgba(245,239,230,0.94)', opacity: 100 };
    case 'weather':  return { date: '', condition: 'sunny', tempHigh: 25, tempLow: 18, unit: 'C' };
    case 'rating':   return { label: 'Overall', score: 4, maxScore: 5 };
    case 'divider':  return { style: 'line', color: '#C8A97E' };
    case 'itinerary': return { items: [{ time: '09:00', place: '出発', note: '' }, { time: '12:00', place: '昼食', note: '' }] };
    case 'location': return { name: '場所名', address: '', mapUrl: '' };
    case 'expense':  return { items: [{ label: '交通費', amount: 0 }, { label: '宿泊費', amount: 0 }], currency: 'JPY' };
    default:         return { decorType: 'shape', value: 'rect', color: '#C8A97E', opacity: 80 };
  }
}

function defaultSize(type: ComponentType): { w: number; h: number } {
  switch (type) {
    case 'photo': case 'ticket': return { w: 200, h: 160 };
    case 'title':    return { w: 280, h: 60 };
    case 'text':     return { w: 220, h: 100 };
    case 'weather':  return { w: 200, h: 60 };
    case 'rating':   return { w: 180, h: 50 };
    case 'divider':  return { w: 300, h: 20 };
    case 'itinerary': return { w: 300, h: 140 };
    case 'location': return { w: 200, h: 60 };
    case 'expense':  return { w: 240, h: 120 };
    default:         return { w: 160, h: 80 };
  }
}

// ─── ImageLoader ──────────────────────────────────────────────────────────
function ImageLoader({ imageId }: { imageId: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let objUrl: string;
    import('../db').then(({ getImage }) => getImage(imageId)).then(img => {
      if (img) { objUrl = URL.createObjectURL(img.data); setUrl(objUrl); }
    });
    return () => { if (objUrl) URL.revokeObjectURL(objUrl); };
  }, [imageId]);
  return url
    ? <img src={url} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="" />
    : <div style={{ width: '100%', height: '100%', background: '#D4B896' }} />;
}

// ─── ComponentRenderer ────────────────────────────────────────────────────
function ComponentRenderer({ comp }: { comp: CanvasComponent }) {
  const base: React.CSSProperties = { width: '100%', height: '100%', overflow: 'hidden', borderRadius: 2 };

  if (comp.type === 'photo' || comp.type === 'ticket') {
    const d = comp.data as PhotoData;
    const frameStyles: Record<string, React.CSSProperties> = {
      film:     { border: '5px solid #1C1A17', borderTopWidth: 14, borderBottomWidth: 14 },
      polaroid: { border: '5px solid #FFFEFB', borderBottomWidth: 16, boxShadow: '0 4px 14px rgba(0,0,0,0.35)' },
      rounded:  { borderRadius: 12 },
      circle:   { borderRadius: '50%' },
      shadow:   { boxShadow: '0 8px 24px rgba(0,0,0,0.4)' },
      square:   { border: '2px solid #C8A97E' },
    };
    const filterStyles: Record<string, React.CSSProperties> = {
      mono:    { filter: 'grayscale(1)' },
      sepia:   { filter: 'sepia(0.8) contrast(1.05)' },
      fade:    { filter: 'brightness(1.1) saturate(0.6) contrast(0.9)' },
      vintage: { filter: 'sepia(0.35) contrast(1.1) brightness(0.93) saturate(0.9)' },
      vivid:   { filter: 'saturate(1.5) contrast(1.1)' },
    };
    return (
      <div style={{ ...base, ...(frameStyles[d.frame] ?? {}), ...(filterStyles[d.filter] ?? {}), opacity: (d.opacity ?? 100) / 100 }}>
        {d.imageId
          ? <ImageLoader imageId={d.imageId} />
          : <div style={{ width: '100%', height: '100%', background: 'linear-gradient(145deg,#9B8A70,#6B5040)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Image size={24} color="rgba(255,255,255,0.4)" /></div>
        }
      </div>
    );
  }

  if (comp.type === 'title') {
    const d = comp.data as TitleData;
    return (
      <div style={{ ...base, fontFamily: `'${d.font}', serif`, fontSize: d.fontSize, fontWeight: d.bold ? 700 : 400, fontStyle: d.italic ? 'italic' : 'normal', textDecoration: d.underline ? 'underline' : 'none', color: d.color, textAlign: d.align, background: d.bgColor || 'transparent', padding: '6px 8px', lineHeight: 1.2, opacity: (d.opacity ?? 100) / 100, display: 'flex', alignItems: 'flex-start' }}>
        {d.text}
      </div>
    );
  }

  if (comp.type === 'text') {
    const d = comp.data as TextData;
    return (
      <div style={{ ...base, fontFamily: `'${d.font}', serif`, fontSize: d.fontSize, fontWeight: d.bold ? 700 : 400, fontStyle: d.italic ? 'italic' : 'normal', textDecoration: d.underline ? 'underline' : 'none', color: d.color, background: d.bgColor || 'rgba(245,239,230,0.94)', border: '1px solid rgba(200,169,126,0.32)', padding: '10px 12px', lineHeight: 1.65, opacity: (d.opacity ?? 100) / 100 }}>
        {d.text}
      </div>
    );
  }

  if (comp.type === 'weather') {
    const d = comp.data as WeatherData;
    const icons: Record<string, string> = { sunny: '☀️', cloudy: '☁️', rainy: '🌧️', snowy: '❄️', 'partly-cloudy': '⛅' };
    return (
      <div style={{ ...base, background: 'rgba(245,239,230,0.91)', border: '1px solid rgba(200,169,126,0.28)', padding: '8px 11px', display: 'flex', alignItems: 'center', gap: 8, fontFamily: "'Lato', sans-serif", fontSize: 12, color: '#3D2B1F' }}>
        <span style={{ fontSize: 20 }}>{icons[d.condition] ?? '☀️'}</span>
        <div>
          <div style={{ fontWeight: 700 }}>{d.tempHigh}° / {d.tempLow}° {d.unit}</div>
          {d.date && <div style={{ fontSize: 10, color: '#7A7065' }}>{d.date}</div>}
        </div>
      </div>
    );
  }

  if (comp.type === 'rating') {
    const d = comp.data as RatingData;
    return (
      <div style={{ ...base, background: 'rgba(245,239,230,0.91)', border: '1px solid rgba(200,169,126,0.28)', padding: '8px 11px', fontFamily: "'Lato', sans-serif" }}>
        <div style={{ fontSize: 12, color: '#3D2B1F', fontWeight: 700, marginBottom: 3 }}>{d.label}</div>
        <div style={{ display: 'flex', gap: 2 }}>
          {Array.from({ length: d.maxScore }).map((_, i) => (
            <span key={i} style={{ color: i < d.score ? '#B5651D' : '#D4B896', fontSize: 14 }}>★</span>
          ))}
        </div>
      </div>
    );
  }

  if (comp.type === 'divider') {
    const d = comp.data as DividerData;
    return (
      <div style={{ ...base, display: 'flex', alignItems: 'center' }}>
        <div style={{ width: '100%', height: 1, background: `linear-gradient(90deg, transparent, ${d.color}, transparent)` }} />
      </div>
    );
  }

  if (comp.type === 'itinerary') {
    const d = comp.data as ItineraryData;
    return (
      <div style={{ ...base, background: 'rgba(245,239,230,0.91)', border: '1px solid rgba(200,169,126,0.28)', padding: '10px 12px', fontFamily: "'Lato', sans-serif", fontSize: 11, color: '#3D2B1F' }}>
        {d.items.slice(0, 5).map((item, i) => (
          <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 5 }}>
            <span style={{ color: '#B5651D', minWidth: 40 }}>{item.time}</span>
            <span style={{ fontWeight: 600 }}>{item.place}</span>
          </div>
        ))}
      </div>
    );
  }

  if (comp.type === 'location') {
    const d = comp.data as LocationData;
    return (
      <div style={{ ...base, background: 'rgba(245,239,230,0.91)', border: '1px solid rgba(200,169,126,0.28)', padding: '8px 11px', display: 'flex', alignItems: 'center', gap: 7, fontFamily: "'Lato', sans-serif", fontSize: 11, color: '#3D2B1F' }}>
        <MapPin size={14} color="#B5651D" />
        <div>
          <div style={{ fontWeight: 700 }}>{d.name}</div>
          {d.address && <div style={{ fontSize: 10, color: '#7A7065' }}>{d.address}</div>}
        </div>
      </div>
    );
  }

  if (comp.type === 'expense') {
    const d = comp.data as ExpenseData;
    const total = d.items.reduce((s, i) => s + (i.amount || 0), 0);
    return (
      <div style={{ ...base, background: 'rgba(245,239,230,0.91)', border: '1px solid rgba(200,169,126,0.28)', padding: '8px 11px', fontFamily: "'Lato', sans-serif", fontSize: 11, color: '#3D2B1F' }}>
        {d.items.slice(0, 4).map((item, i) => (
          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
            <span>{item.label}</span><span>{item.amount.toLocaleString()} {d.currency}</span>
          </div>
        ))}
        <div style={{ borderTop: '1px solid rgba(200,169,126,0.3)', marginTop: 4, paddingTop: 4, fontWeight: 700, display: 'flex', justifyContent: 'space-between' }}>
          <span>合計</span><span>{total.toLocaleString()} {d.currency}</span>
        </div>
      </div>
    );
  }

  return <div style={{ ...base, background: '#EDE8E0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, color: '#7A7065' }}>{comp.type}</div>;
}

// ─── Draggable Comp (Pointer Events) ────────────────────────────────────
function DraggableComp({ comp, selected, onSelect, onDragEnd }: {
  comp: CanvasComponent; selected: boolean; onSelect: () => void;
  onDragEnd: (id: string, x: number, y: number) => void;
}) {
  const nodeRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ sx: number; sy: number; cx: number; cy: number; active: boolean } | null>(null);

  // After every React re-render, re-apply drag offset if dragging
  useLayoutEffect(() => {
    if (drag.current?.active && nodeRef.current) {
      // nothing to reapply – position is kept via left/top style during drag
    }
  });

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    onSelect();
    drag.current = { sx: e.clientX, sy: e.clientY, cx: comp.x, cy: comp.y, active: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.current || !nodeRef.current) return;
    const dx = e.clientX - drag.current.sx;
    const dy = e.clientY - drag.current.sy;
    if (!drag.current.active && Math.abs(dx) + Math.abs(dy) < 4) return;
    drag.current.active = true;
    // Direct DOM mutation — no React re-render during drag
    nodeRef.current.style.transform = `translate(${dx}px, ${dy}px) rotate(${comp.rotation ?? 0}deg)`;
    nodeRef.current.style.zIndex = String(comp.zIndex + 100);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const { sx, sy, cx, cy, active } = drag.current;
    const dx = e.clientX - sx;
    const dy = e.clientY - sy;
    drag.current = null;
    if (nodeRef.current) {
      nodeRef.current.style.transform = `rotate(${comp.rotation ?? 0}deg)`;
      nodeRef.current.style.zIndex = String(comp.zIndex);
    }
    if (active) {
      const nx = Math.max(0, Math.min(CANVAS_W - comp.width, Math.round(cx + dx)));
      const ny = Math.max(0, Math.min(CANVAS_H - comp.height, Math.round(cy + dy)));
      onDragEnd(comp.id, nx, ny);
    }
  };

  return (
    <div
      ref={nodeRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onClick={e => { e.stopPropagation(); onSelect(); }}
      style={{
        position: 'absolute',
        left: comp.x, top: comp.y, width: comp.width, height: comp.height,
        transform: `rotate(${comp.rotation ?? 0}deg)`,
        zIndex: comp.zIndex,
        outline: selected ? '2px solid #B5651D' : 'none',
        outlineOffset: 1, cursor: 'move', userSelect: 'none', touchAction: 'none',
      }}
    >
      <ComponentRenderer comp={comp} />
      {selected && (
        <>
          {(['tl','tr','bl','br'] as const).map(pos => (
            <div key={pos} style={{
              position: 'absolute', width: 8, height: 8,
              background: '#FFFEFB', border: '2px solid #B5651D', borderRadius: 1, zIndex: 11,
              ...(pos === 'tl' ? { top: -5, left: -5, cursor: 'nw-resize' }
                : pos === 'tr' ? { top: -5, right: -5, cursor: 'ne-resize' }
                : pos === 'bl' ? { bottom: -5, left: -5, cursor: 'sw-resize' }
                : { bottom: -5, right: -5, cursor: 'se-resize' }),
            }} />
          ))}
          <div style={{ position: 'absolute', top: -22, left: '50%', transform: 'translateX(-50%)', width: 8, height: 8, background: '#4A9EFF', border: '2px solid #FFFEFB', borderRadius: '50%', cursor: 'grab', zIndex: 11 }} />
        </>
      )}
    </div>
  );
}

// ─── Left Panel ───────────────────────────────────────────────────────────
const MATERIAL_ITEMS: { type: ComponentType; label: string; icon: React.ReactNode }[] = [
  { type: 'photo', label: '写真', icon: <Image size={18} /> },
  { type: 'ticket', label: 'チケット', icon: <Receipt size={18} /> },
  { type: 'itinerary', label: '旅程表', icon: <Calendar size={18} /> },
  { type: 'location', label: '訪問場所', icon: <MapPin size={18} /> },
  { type: 'expense', label: '費用メモ', icon: <DollarSign size={18} /> },
  { type: 'weather', label: '天気', icon: <Sun size={18} /> },
  { type: 'rating', label: '評価', icon: <Star size={18} /> },
];

function LeftPanel({ onAdd }: { onAdd: (type: ComponentType) => void }) {
  const [tab, setTab] = useState<'素材' | 'テキスト' | '装飾'>('素材');
  const panelStyle: React.CSSProperties = { width: 212, flexShrink: 0, background: '#201C18', borderRight: '1px solid rgba(200,169,126,0.07)', display: 'flex', flexDirection: 'column', overflow: 'hidden' };
  const tabStyle = (active: boolean): React.CSSProperties => ({
    flex: 1, padding: '10px 4px', background: 'none', border: 'none',
    borderBottom: active ? '2px solid #B5651D' : '2px solid transparent',
    fontFamily: "'Lato', sans-serif", fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase',
    color: active ? '#B5651D' : '#7A7065', cursor: 'pointer', transition: 'all 0.15s',
  });

  return (
    <div style={panelStyle}>
      <div style={{ display: 'flex', borderBottom: '1px solid rgba(200,169,126,0.07)', flexShrink: 0 }}>
        {(['素材', 'テキスト', '装飾'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)} style={tabStyle(tab === t)}>{t}</button>
        ))}
      </div>
      <div style={{ flex: 1, overflowY: 'auto', padding: '10px 8px' }}>
        {tab === '素材' && (
          <>
            <PanelCat label="写真・画像" />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5, marginBottom: 5 }}>
              {MATERIAL_ITEMS.slice(0, 2).map(item => <PanelItem key={item.label} item={item} onAdd={onAdd} />)}
            </div>
            <PanelCat label="旅行記録" />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
              {MATERIAL_ITEMS.slice(2).map(item => <PanelItem key={item.label} item={item} onAdd={onAdd} />)}
            </div>
          </>
        )}
        {tab === 'テキスト' && (
          <>
            <PanelCat label="スタイル" />
            {[
              { type: 'title' as ComponentType, label: 'タイトル', style: { fontFamily: "'Playfair Display', serif", fontSize: 18, fontWeight: 700, color: '#C8A97E' } },
              { type: 'text' as ComponentType, label: '本文', style: { fontFamily: "'Noto Serif JP', serif", fontSize: 14, color: '#A89E94' } },
              { type: 'text' as ComponentType, label: 'キャプション', style: { fontFamily: "'Caveat', cursive", fontSize: 13, color: '#7A7065' } },
            ].map((item, i) => (
              <button
                key={i}
                draggable
                onClick={() => onAdd(item.type)}
                onDragStart={e => { e.dataTransfer.setData('text/plain', item.type); e.dataTransfer.effectAllowed = 'copy'; }}
                style={{ width: '100%', background: 'rgba(255,255,255,0.033)', border: '1px solid rgba(200,169,126,0.07)', borderRadius: 4, padding: 12, marginBottom: 5, textAlign: 'left', cursor: 'grab', transition: 'all 0.15s' }}
              >
                <div style={{ fontSize: 9, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#A89E94', marginBottom: 6, fontFamily: "'Lato', sans-serif" }}>{item.label}</div>
                <div style={item.style}>{item.label}</div>
              </button>
            ))}
            <PanelCat label="フォント" />
            {['Playfair Display', 'Caveat', 'Noto Serif JP', 'Lato'].map(font => (
              <div key={font} style={{ background: 'rgba(255,255,255,0.033)', border: '1px solid rgba(200,169,126,0.07)', borderRadius: 4, padding: 12, marginBottom: 5 }}>
                <div style={{ fontSize: 9, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#A89E94', marginBottom: 4, fontFamily: "'Lato', sans-serif" }}>{font}</div>
                <div style={{ fontFamily: `'${font}', serif`, color: '#C8A97E', fontSize: 14 }}>Travel</div>
              </div>
            ))}
          </>
        )}
        {tab === '装飾' && (
          <>
            <PanelCat label="素材" />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 5 }}>
              {[
                { type: 'divider' as ComponentType, label: '区切り線', icon: <Minus size={18} /> },
                { type: 'decoration' as ComponentType, label: 'ステッカー', icon: <Sticker size={18} /> },
              ].map(item => <PanelItem key={item.label} item={item} onAdd={onAdd} />)}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function PanelCat({ label }: { label: string }) {
  return (
    <div style={{ fontSize: 9, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'rgba(168,158,148,0.55)', padding: '8px 7px 4px', display: 'flex', alignItems: 'center', gap: 6, fontFamily: "'Lato', sans-serif" }}>
      {label}
      <div style={{ flex: 1, height: 1, background: 'rgba(200,169,126,0.07)' }} />
    </div>
  );
}

function PanelItem({ item, onAdd }: { item: { type: ComponentType; label: string; icon: React.ReactNode }; onAdd: (type: ComponentType) => void }) {
  return (
    <button
      draggable
      onClick={() => onAdd(item.type)}
      onDragStart={e => {
        e.dataTransfer.setData('text/plain', item.type);
        e.dataTransfer.effectAllowed = 'copy';
      }}
      style={{ background: 'rgba(255,255,255,0.033)', border: '1px solid rgba(200,169,126,0.07)', borderRadius: 4, padding: '10px 6px', cursor: 'grab', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, transition: 'all 0.15s', color: '#D4B896', fontSize: 9, letterSpacing: '0.03em', textAlign: 'center', userSelect: 'none', fontFamily: "'Lato', sans-serif" }}
    >
      {item.icon}
      {item.label}
    </button>
  );
}

// ─── Right Panel ──────────────────────────────────────────────────────────
function RightPanel({ comp, onChange }: { comp: CanvasComponent | null; onChange: (u: CanvasComponent) => void }) {
  const panelStyle: React.CSSProperties = { width: 192, flexShrink: 0, background: '#201C18', borderLeft: '1px solid rgba(200,169,126,0.07)', padding: '13px 11px', overflowY: 'auto' };
  const propInp: React.CSSProperties = { width: 74, padding: '4px 7px', background: 'rgba(255,255,255,0.045)', border: '1px solid rgba(200,169,126,0.13)', borderRadius: 2, color: '#D4B896', fontFamily: "'Lato', sans-serif", fontSize: 11, outline: 'none' };
  const sectionHead: React.CSSProperties = { fontSize: 9, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#B5651D', marginBottom: 9, paddingBottom: 4, borderBottom: '1px solid rgba(181,101,29,0.16)', fontFamily: "'Lato', sans-serif" };

  if (!comp) {
    return (
      <div style={{ ...panelStyle, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ fontFamily: "'Lato', sans-serif", fontSize: 11, color: '#7A7065', textAlign: 'center', lineHeight: 1.6 }}>コンポーネントを<br />選択してください</p>
      </div>
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const d = comp.data as any;
  const updatePos = (key: string, val: number) => onChange({ ...comp, [key]: val } as CanvasComponent);
  const updateData = (patch: Record<string, unknown>) => onChange({ ...comp, data: { ...comp.data, ...patch } as typeof comp.data });
  const isPhoto = comp.type === 'photo' || comp.type === 'ticket';
  const isText = comp.type === 'title' || comp.type === 'text';

  return (
    <div style={panelStyle}>
      <div style={{ marginBottom: 18 }}>
        <div style={sectionHead}>位置・サイズ</div>
        {[['X', 'x'], ['Y', 'y'], ['幅', 'width'], ['高さ', 'height'], ['回転', 'rotation']].map(([label, key]) => (
          <div key={key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
            <span style={{ fontSize: 10, color: '#A89E94', fontFamily: "'Lato', sans-serif" }}>{label}</span>
            <input type="number" style={propInp} value={Math.round((comp as unknown as Record<string, number>)[key] ?? 0)} onChange={e => updatePos(key, parseFloat(e.target.value) || 0)} />
          </div>
        ))}
      </div>

      {isPhoto && (
        <>
          <div style={{ marginBottom: 18 }}>
            <div style={sectionHead}>フレーム</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 5, marginBottom: 7 }}>
              {(['none', 'film', 'polaroid', 'rounded', 'circle', 'shadow'] as FrameType[]).map(f => (
                <button key={f} onClick={() => updateData({ frame: f })} style={{ height: 33, borderRadius: 2, border: `1px solid ${d.frame === f ? '#B5651D' : 'rgba(200,169,126,0.13)'}`, background: d.frame === f ? 'rgba(181,101,29,0.11)' : 'rgba(255,255,255,0.03)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: d.frame === f ? '#B5651D' : '#A89E94', fontSize: 9, fontFamily: "'Lato', sans-serif" }}>
                  {f === 'none' ? 'なし' : f}
                </button>
              ))}
            </div>
          </div>
          <div style={{ marginBottom: 18 }}>
            <div style={sectionHead}>フィルター</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 5 }}>
              {(['none', 'mono', 'sepia', 'fade', 'vintage', 'vivid'] as FilterType[]).map(f => {
                const bgs: Record<string, string> = { mono: 'linear-gradient(135deg,#888,#444)', sepia: 'linear-gradient(135deg,#C8A97E,#8B6340)', fade: 'linear-gradient(135deg,#D4D0CC,#9A9690)', vintage: 'linear-gradient(135deg,#C4AA80,#7A5830)', vivid: 'linear-gradient(135deg,#E8A030,#B84080)', none: 'linear-gradient(135deg,#9B8A70,#6B5040)' };
                return (
                  <button key={f} onClick={() => updateData({ filter: f })} style={{ height: 27, borderRadius: 2, border: `1px solid ${d.filter === f ? '#B5651D' : 'rgba(200,169,126,0.13)'}`, background: bgs[f], cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(255,255,255,0.8)', fontSize: 9 }}>
                    {f === 'none' ? '元' : f}
                  </button>
                );
              })}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
            <span style={{ fontSize: 10, color: '#A89E94', fontFamily: "'Lato', sans-serif" }}>不透明度</span>
            <input type="number" min={0} max={100} style={propInp} value={d.opacity as number ?? 100} onChange={e => updateData({ opacity: parseFloat(e.target.value) })} />
          </div>
        </>
      )}

      {isText && (
        <div style={{ marginBottom: 18 }}>
          <div style={sectionHead}>テキスト</div>
          <select style={{ ...propInp, width: '100%', marginBottom: 8 }} value={d.font as string} onChange={e => updateData({ font: e.target.value })}>
            {['Playfair Display', 'Caveat', 'Noto Serif JP', 'Lato'].map(f => <option key={f} value={f}>{f}</option>)}
          </select>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ fontSize: 10, color: '#A89E94', fontFamily: "'Lato', sans-serif" }}>サイズ</span>
            <input type="number" min={8} max={96} style={propInp} value={d.fontSize as number} onChange={e => updateData({ fontSize: parseFloat(e.target.value) })} />
          </div>
          <div style={{ display: 'flex', gap: 4, marginBottom: 8 }}>
            {([['bold', <Bold size={12} />], ['italic', <Italic size={12} />], ['underline', <Underline size={12} />]] as const).map(([key, icon]) => (
              <button key={key} onClick={() => updateData({ [key]: !d[key] })} style={{ flex: 1, height: 28, borderRadius: 2, border: `1px solid ${d[key] ? '#B5651D' : 'rgba(200,169,126,0.13)'}`, background: d[key] ? 'rgba(181,101,29,0.11)' : 'rgba(255,255,255,0.03)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: d[key] ? '#B5651D' : '#A89E94' }}>
                {icon}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ fontSize: 10, color: '#A89E94', fontFamily: "'Lato', sans-serif" }}>文字色</span>
            <input type="color" value={d.color as string} onChange={e => updateData({ color: e.target.value })} style={{ width: 32, height: 24, border: 'none', background: 'none', cursor: 'pointer' }} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ fontSize: 10, color: '#A89E94', fontFamily: "'Lato', sans-serif" }}>不透明度</span>
            <input type="number" min={0} max={100} style={propInp} value={d.opacity as number ?? 100} onChange={e => updateData({ opacity: parseFloat(e.target.value) })} />
          </div>
        </div>
      )}
    </div>
  );
}

// ─── SaveTemplate Modal ───────────────────────────────────────────────────
function SaveTemplateModal({ open, onClose, onSave }: { open: boolean; onClose: () => void; onSave: (name: string, memo: string) => void }) {
  const [name, setName] = useState('');
  const [memo, setMemo] = useState('');
  const inp: React.CSSProperties = { width: '100%', padding: '9px 12px', background: '#FFFEFB', border: '1px solid #EDE8E0', borderRadius: 2, fontFamily: "'Lato', sans-serif", fontSize: 13, color: '#1C1A17', outline: 'none' };
  return (
    <Modal open={open} onClose={onClose} title="テンプレートとして保存" width={440}>
      <div className="mb-4">
        <label className="block text-[9px] font-bold tracking-[.2em] text-[#B5651D] uppercase mb-2">テンプレート名 *</label>
        <input style={inp} placeholder="テンプレート名…" value={name} onChange={e => setName(e.target.value)} />
      </div>
      <div className="mb-4">
        <label className="block text-[9px] font-bold tracking-[.2em] text-[#B5651D] uppercase mb-2">メモ（任意）</label>
        <textarea style={{ ...inp, height: 60, resize: 'none' } as React.CSSProperties} placeholder="説明…" value={memo} onChange={e => setMemo(e.target.value)} />
      </div>
      <div className="flex items-center gap-2 p-3 rounded mb-4 text-[11px]" style={{ background: 'rgba(181,101,29,0.06)', color: '#7A7065', fontFamily: "'Lato', sans-serif" }}>
        ℹ️ 写真・テキストの内容は保存されません
      </div>
      <div className="flex justify-end gap-2.5">
        <button onClick={onClose} className="px-3.5 py-1.5 border border-[rgba(200,169,126,0.28)] rounded text-[12px] text-[#D4B896]" style={{ fontFamily: "'Lato', sans-serif" }}>キャンセル</button>
        <button onClick={() => { if (name.trim()) { onSave(name.trim(), memo); onClose(); } }} className="inline-flex items-center gap-2 px-4 py-1.5 bg-[#B5651D] rounded text-[12px] font-bold text-white hover:bg-[#C97A2F] transition-all" style={{ fontFamily: "'Lato', sans-serif" }}>
          <Save size={13} />保存
        </button>
      </div>
    </Modal>
  );
}

// ─── Page Edit Page ────────────────────────────────────────────────────────
export default function PageEditPage() {
  const { albumId } = useParams<{ albumId: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [album, setAlbum] = useState<Album | null>(null);
  const [pages, setPages] = useState<Page[]>([]);
  const [activePageId, setActivePageId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'unsaved'>('saved');
  const [saveTemplateOpen, setSaveTemplateOpen] = useState(false);
  const [pageCtx, setPageCtx] = useState<{ x: number; y: number; page: Page } | null>(null);
  const [deletePageTarget, setDeletePageTarget] = useState<Page | null>(null);

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const pageCompsCache = useRef<Record<string, CanvasComponent[]>>({});
  const canvasRef = useRef<HTMLDivElement>(null);

  const [history, dispatch] = useReducer(historyReducer, { past: [], present: [], future: [] });
  const components = history.present;
  const componentsRef = useRef(components);
  componentsRef.current = components;

  useEffect(() => {
    if (!albumId) return;
    let mounted = true;
    getAlbum(albumId).then(a => { if (mounted && a) setAlbum(a); });
    getPagesByAlbum(albumId).then(async ps => {
      if (!mounted || !ps.length) return;
      setPages(ps);
      setActivePageId(ps[0].id);
      const comps = await getComponentsByPage(ps[0].id);
      if (!mounted) return;
      dispatch({ type: 'SET', payload: comps });
      pageCompsCache.current[ps[0].id] = comps;
    });
    return () => { mounted = false; };
  }, [albumId]);

  const switchPage = useCallback(async (pageId: string) => {
    if (activePageId) pageCompsCache.current[activePageId] = components;
    setActivePageId(pageId);
    setSelectedId(null);
    const cached = pageCompsCache.current[pageId];
    if (cached) {
      dispatch({ type: 'SET', payload: cached });
    } else {
      const comps = await getComponentsByPage(pageId);
      dispatch({ type: 'SET', payload: comps });
      pageCompsCache.current[pageId] = comps;
    }
  }, [activePageId, components]);

  const triggerSave = useCallback((comps: CanvasComponent[]) => {
    setSaveStatus('unsaved');
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(async () => {
      setSaveStatus('saving');
      if (activePageId) {
        await deleteComponentsByPage(activePageId);
        if (comps.length) await saveComponents(comps);
      }
      setSaveStatus('saved');
    }, 1800);
  }, [activePageId]);

  const setComponents = useCallback((comps: CanvasComponent[]) => {
    dispatch({ type: 'SET', payload: comps });
    triggerSave(comps);
  }, [triggerSave]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) { e.preventDefault(); dispatch({ type: 'UNDO' }); }
      else if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) { e.preventDefault(); dispatch({ type: 'REDO' }); }
      else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId && !['INPUT','TEXTAREA'].includes((document.activeElement as HTMLElement)?.tagName)) {
        setComponents(components.filter(c => c.id !== selectedId));
        setSelectedId(null);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [selectedId, components, setComponents]);

  const addComponentAt = useCallback((type: ComponentType, cx: number, cy: number) => {
    if (!activePageId) return;
    const { w, h } = defaultSize(type);
    const x = Math.max(0, Math.min(CANVAS_W - w, Math.floor(cx - w / 2)));
    const y = Math.max(0, Math.min(CANVAS_H - h, Math.floor(cy - h / 2)));
    const maxZ = components.length ? Math.max(...components.map(c => c.zIndex)) : 0;
    const comp: CanvasComponent = {
      id: nanoid(), pageId: activePageId, type,
      x, y, width: w, height: h, rotation: 0, zIndex: maxZ + 1,
      data: defaultData(type),
    };
    setComponents([...components, comp]);
    setSelectedId(comp.id);
  }, [activePageId, components, setComponents]);

  const addComponent = useCallback((type: ComponentType) => {
    addComponentAt(type, CANVAS_W / 2, CANVAS_H / 2);
  }, [addComponentAt]);

  const handleComponentDragEnd = useCallback((id: string, x: number, y: number) => {
    setComponents(componentsRef.current.map(c => c.id === id ? { ...c, x, y } : c));
  }, [setComponents]);

  const selectedComp = components.find(c => c.id === selectedId) ?? null;
  const updateSelected = (updated: CanvasComponent) => setComponents(components.map(c => c.id === updated.id ? updated : c));

  const bringForward = () => {
    if (!selectedId) return;
    const maxZ = Math.max(...components.map(c => c.zIndex));
    setComponents(components.map(c => c.id === selectedId ? { ...c, zIndex: maxZ + 1 } : c));
  };

  const sendBackward = () => {
    if (!selectedId) return;
    setComponents(components.map(c => c.id === selectedId ? { ...c, zIndex: Math.max(0, c.zIndex - 1) } : c));
  };

  const duplicateSelected = () => {
    if (!selectedId || !activePageId) return;
    const comp = components.find(c => c.id === selectedId);
    if (!comp) return;
    const maxZ = Math.max(...components.map(c => c.zIndex));
    const copy = { ...comp, id: nanoid(), x: comp.x + 16, y: comp.y + 16, zIndex: maxZ + 1 };
    setComponents([...components, copy]);
    setSelectedId(copy.id);
  };

  const deleteSelected = () => {
    if (!selectedId) return;
    setComponents(components.filter(c => c.id !== selectedId));
    setSelectedId(null);
  };

  const deletePageAction = async (page: Page) => {
    if (pages.length <= 1) { showToast('最後のページは削除できません', 'error'); return; }
    await deletePage(page.id);
    const newPages = pages.filter(p => p.id !== page.id).map((p, i) => ({ ...p, order: i }));
    await savePages(newPages);
    setPages(newPages);
    if (activePageId === page.id) switchPage(newPages[0].id);
    showToast('ページを削除しました');
  };

  const movePage = async (page: Page, dir: 'prev' | 'next') => {
    const idx = pages.findIndex(p => p.id === page.id);
    const newIdx = dir === 'prev' ? idx - 1 : idx + 1;
    if (newIdx < 0 || newIdx >= pages.length) return;
    const arr = [...pages];
    [arr[idx], arr[newIdx]] = [arr[newIdx], arr[idx]];
    const ordered = arr.map((p, i) => ({ ...p, order: i }));
    await savePages(ordered);
    setPages(ordered);
  };

  const handleSaveTemplate = async (name: string, memo: string) => {
    const { saveTemplate: st } = await import('../db');
    await st({ id: nanoid(), name, memo, baseTemplateId: 'free', components: components.map(({ pageId: _, ...rest }) => rest), createdAt: Date.now(), updatedAt: Date.now() });
    showToast(`テンプレート「${name}」を保存しました`);
  };

  const manualSave = async () => {
    setSaveStatus('saving');
    if (activePageId) { await deleteComponentsByPage(activePageId); if (components.length) await saveComponents(components); }
    setSaveStatus('saved');
    showToast('保存しました');
  };

  const pageCtxItems: ContextMenuItem[] = pageCtx ? [
    { label: 'ページを複製', onClick: async () => {
      if (!pageCtx || !albumId) return;
      const newPage: Page = { id: nanoid(), albumId, order: pages.length, name: pageCtx.page.name + ' (コピー)' };
      await savePage(newPage);
      const comps = await getComponentsByPage(pageCtx.page.id);
      if (comps.length) await saveComponents(comps.map(c => ({ ...c, id: nanoid(), pageId: newPage.id })));
      setPages(ps => [...ps, newPage]);
      showToast('ページを複製しました');
    }},
    { label: '前に移動', onClick: () => pageCtx && movePage(pageCtx.page, 'prev') },
    { label: '後ろに移動', onClick: () => pageCtx && movePage(pageCtx.page, 'next') },
    { separator: true },
    { label: 'ページを削除', danger: true, icon: <Trash2 size={13} />, onClick: () => { if (pageCtx) setDeletePageTarget(pageCtx.page); } },
  ] : [];

  const tbBtn = (tip: string, icon: React.ReactNode, action: () => void, disabled?: boolean) => (
    <button key={tip} onClick={action} disabled={disabled} title={tip} style={{ width: 32, height: 32, background: 'none', border: 'none', borderRadius: 3, display: 'flex', alignItems: 'center', justifyContent: 'center', color: disabled ? 'rgba(200,169,126,0.3)' : '#D4B896', cursor: disabled ? 'not-allowed' : 'pointer' }}>
      {icon}
    </button>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden', background: '#201C18' }}>
      {/* Top Bar */}
      <div style={{ height: 52, background: '#3D2B1F', borderBottom: '1px solid rgba(200,169,126,0.1)', display: 'flex', alignItems: 'center', padding: '0 13px', gap: 8, flexShrink: 0 }}>
        <button onClick={() => navigate('/')} style={{ fontFamily: "'Playfair Display', serif", fontSize: 15, fontStyle: 'italic', color: '#F5EFE6', background: 'none', border: 'none', cursor: 'pointer', marginRight: 4 }}>
          旅行アルバム
        </button>
        <div style={{ width: 1, height: 18, background: 'rgba(200,169,126,0.16)', flexShrink: 0 }} />
        <span style={{ fontFamily: "'Lato', sans-serif", fontSize: 12, color: '#D4B896', letterSpacing: '0.04em' }}>{album?.title ?? '読み込み中…'}</span>
        <div style={{ flex: 1 }} />

        {tbBtn('元に戻す', <Undo2 size={14} />, () => dispatch({ type: 'UNDO' }), history.past.length === 0)}
        {tbBtn('やり直し', <Redo2 size={14} />, () => dispatch({ type: 'REDO' }), history.future.length === 0)}
        {tbBtn('前面へ', <BringToFront size={14} />, bringForward, !selectedId)}
        {tbBtn('背面へ', <SendToBack size={14} />, sendBackward, !selectedId)}
        {tbBtn('複製', <Copy size={14} />, duplicateSelected, !selectedId)}
        <button onClick={deleteSelected} disabled={!selectedId} title="削除" style={{ width: 32, height: 32, background: 'none', border: 'none', borderRadius: 3, display: 'flex', alignItems: 'center', justifyContent: 'center', color: !selectedId ? 'rgba(200,169,126,0.3)' : '#D4B896', cursor: !selectedId ? 'not-allowed' : 'pointer' }}>
          <Trash2 size={14} />
        </button>

        <div style={{ width: 1, height: 18, background: 'rgba(200,169,126,0.16)', flexShrink: 0 }} />

        {/* Save indicator */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontFamily: "'Lato', sans-serif", fontSize: 10, color: '#7A7065', flexShrink: 0 }}>
          <div style={{ width: 6, height: 6, borderRadius: '50%', background: saveStatus === 'saved' ? '#27AE60' : saveStatus === 'saving' ? '#F39C12' : '#7A7065' }} />
          {saveStatus === 'saved' ? '保存済み' : saveStatus === 'saving' ? '保存中…' : '未保存'}
        </div>

        <button onClick={() => setSaveTemplateOpen(true)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 13px', background: 'none', border: '1px solid rgba(200,169,126,0.23)', borderRadius: 2, fontFamily: "'Lato', sans-serif", fontSize: 11, letterSpacing: '0.06em', color: '#D4B896', cursor: 'pointer', flexShrink: 0 }}>
          <Layers size={12} />テンプレートとして保存
        </button>
        <button onClick={() => navigate(`/album/${albumId}/view`)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 13px', background: 'none', border: '1px solid rgba(200,169,126,0.23)', borderRadius: 2, fontFamily: "'Lato', sans-serif", fontSize: 11, letterSpacing: '0.06em', color: '#D4B896', cursor: 'pointer', flexShrink: 0 }}>
          <Eye size={12} />閲覧モード
        </button>
        <button onClick={manualSave} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 15px', background: '#B5651D', border: 'none', borderRadius: 2, fontFamily: "'Lato', sans-serif", fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', color: 'white', cursor: 'pointer', textTransform: 'uppercase', flexShrink: 0 }}>
          <Save size={12} />保存
        </button>
      </div>

      {/* Main */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden', minHeight: 0 }}>
        <LeftPanel onAdd={addComponent} />

          <div style={{ flex: 1, background: '#131110', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: 28, overflow: 'auto' }} onClick={() => setSelectedId(null)}>
            <div
              ref={canvasRef}
              style={{ width: CANVAS_W, height: CANVAS_H, flexShrink: 0, background: '#FAF7F2', borderRadius: 2, position: 'relative', overflow: 'hidden', boxShadow: '0 8px 48px rgba(0,0,0,0.62)' }}
              onDragOver={e => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; }}
              onDrop={e => {
                e.preventDefault();
                e.stopPropagation();
                const type = e.dataTransfer.getData('text/plain') as ComponentType;
                if (!type) return;
                const rect = canvasRef.current!.getBoundingClientRect();
                addComponentAt(type, e.clientX - rect.left, e.clientY - rect.top);
              }}
            >
              <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', backgroundImage: 'radial-gradient(circle, rgba(200,169,126,0.065) 1px, transparent 1px)', backgroundSize: '24px 24px', zIndex: 0 }} />
              {components.map(comp => (
                <DraggableComp key={comp.id} comp={comp} selected={comp.id === selectedId} onSelect={() => setSelectedId(comp.id)} onDragEnd={handleComponentDragEnd} />
              ))}
            </div>
          </div>

        <RightPanel comp={selectedComp} onChange={updateSelected} />
      </div>

      {/* Bottom thumbnails */}
      <div style={{ height: 88, flexShrink: 0, background: '#1C1A17', borderTop: '1px solid rgba(200,169,126,0.1)', display: 'flex', alignItems: 'center', gap: 8, padding: '0 12px', overflowX: 'auto' }}>
        {pages.map(page => (
          <button
            key={page.id}
            onClick={() => switchPage(page.id)}
            onContextMenu={e => { e.preventDefault(); setPageCtx({ x: e.clientX, y: e.clientY, page }); }}
            style={{ width: 92, height: 64, flexShrink: 0, border: `2px solid ${page.id === activePageId ? '#B5651D' : 'rgba(200,169,126,0.15)'}`, borderRadius: 2, background: '#FAF7F2', cursor: 'pointer', transition: 'border-color 0.15s', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 3 }}>
            <div style={{ width: 60, height: 36, background: page.id === activePageId ? 'rgba(181,101,29,0.1)' : '#EDE8E0', borderRadius: 1 }} />
            <span style={{ fontFamily: "'Lato', sans-serif", fontSize: 9, color: page.id === activePageId ? '#B5651D' : '#7A7065' }}>{page.name || `P${page.order + 1}`}</span>
          </button>
        ))}
        <button onClick={() => navigate(`/album/${albumId}/template`)} style={{ width: 36, height: 36, flexShrink: 0, border: '1.5px dashed rgba(200,169,126,0.3)', borderRadius: 2, background: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#7A7065', cursor: 'pointer' }}>
          <Plus size={16} />
        </button>
      </div>

      <ContextMenu open={!!pageCtx} x={pageCtx?.x ?? 0} y={pageCtx?.y ?? 0} items={pageCtxItems} onClose={() => setPageCtx(null)} />
      <DeleteConfirmModal open={!!deletePageTarget} onClose={() => setDeletePageTarget(null)} onConfirm={() => { if (deletePageTarget) deletePageAction(deletePageTarget); }} title="ページを削除" description={`「${deletePageTarget?.name}」を削除しますか？`} />
      <SaveTemplateModal open={saveTemplateOpen} onClose={() => setSaveTemplateOpen(false)} onSave={handleSaveTemplate} />
    </div>
  );
}
