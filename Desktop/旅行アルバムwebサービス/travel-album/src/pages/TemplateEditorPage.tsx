import { useState, useEffect, useCallback, useReducer, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Undo2, Redo2, Copy, Trash2, Save, Image, Receipt, Calendar,
  DollarSign, Sun, Star, MapPin, Bold, Italic, Underline,
} from 'lucide-react';
import {
  DndContext, useDraggable, type DragEndEvent, PointerSensor, useSensor, useSensors,
} from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { restrictToParentElement } from '@dnd-kit/modifiers';
import type {
  CanvasComponent, ComponentType, MyTemplate, BaseTemplateId,
} from '../types';
import { getTemplate, saveTemplate } from '../db';
import { nanoid } from '../utils/nanoid';
import { useToast } from '../components/ui/Toast';

const CANVAS_W = 716;
const CANVAS_H = 508;

// ─── Undo/Redo ─────────────────────────────────────────────────────────────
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

// ─── Defaults ──────────────────────────────────────────────────────────────
function defaultData(type: ComponentType): CanvasComponent['data'] {
  switch (type) {
    case 'photo':    return { imageId: undefined, frame: 'none', filter: 'none', opacity: 100 };
    case 'ticket':   return { imageId: undefined, label: '', frame: 'none', filter: 'none', opacity: 100 };
    case 'title':    return { text: 'タイトル', font: 'Playfair Display', fontSize: 24, color: '#3D2B1F', bold: true, italic: false, underline: false, align: 'left', bgColor: 'transparent', opacity: 100 };
    case 'text':     return { text: 'テキストを入力…', font: 'Noto Serif JP', fontSize: 14, color: '#3D2B1F', bold: false, italic: false, underline: false, bgColor: 'rgba(245,239,230,0.94)', opacity: 100 };
    case 'weather':  return { date: '', condition: 'sunny', tempHigh: 25, tempLow: 18, unit: 'C' };
    case 'rating':   return { label: 'Overall', score: 4, maxScore: 5 };
    case 'divider':  return { style: 'line', color: '#C8A97E' };
    case 'itinerary': return { items: [{ time: '09:00', place: '出発', note: '' }] };
    case 'location': return { name: '場所名', address: '', mapUrl: '' };
    case 'expense':  return { items: [{ label: '交通費', amount: 0 }], currency: 'JPY' };
    default:         return { decorType: 'shape', value: 'rect', color: '#C8A97E', opacity: 80 };
  }
}

function defaultSize(type: ComponentType): { w: number; h: number } {
  switch (type) {
    case 'photo': case 'ticket': return { w: 200, h: 160 };
    case 'title':    return { w: 280, h: 60 };
    case 'text':     return { w: 220, h: 100 };
    case 'weather':  return { w: 180, h: 90 };
    case 'rating':   return { w: 180, h: 50 };
    case 'divider':  return { w: 300, h: 20 };
    case 'itinerary': return { w: 340, h: 200 };
    case 'location': return { w: 240, h: 80 };
    case 'expense':  return { w: 260, h: 160 };
    default:         return { w: 120, h: 120 };
  }
}

// ─── Component Renderer (minimal preview) ─────────────────────────────────
function ComponentRenderer({ comp }: { comp: CanvasComponent }) {
  const d = comp.data as any;
  const base = {
    width: '100%', height: '100%', overflow: 'hidden', display: 'flex',
    alignItems: 'center', justifyContent: 'center', fontSize: 12,
    color: '#3D2B1F', background: '#F5EFE6', borderRadius: 2,
  } as React.CSSProperties;

  switch (comp.type) {
    case 'photo': case 'ticket':
      return <div style={{ ...base, background: '#EDE8E0', border: '1px solid #D4B896' }}>
        <Image size={24} color="#C8A97E" />
      </div>;
    case 'title':
      return <div style={{ ...base, background: d.bgColor || 'transparent', justifyContent: 'flex-start', padding: '0 8px' }}>
        <span style={{ fontFamily: d.font, fontSize: d.fontSize, color: d.color, fontWeight: d.bold ? 700 : 400, fontStyle: d.italic ? 'italic' : 'normal', textDecoration: d.underline ? 'underline' : 'none' }}>{d.text}</span>
      </div>;
    case 'text':
      return <div style={{ ...base, background: d.bgColor || 'rgba(245,239,230,0.94)', justifyContent: 'flex-start', alignItems: 'flex-start', padding: 8 }}>
        <span style={{ fontFamily: d.font, fontSize: d.fontSize, color: d.color }}>{d.text}</span>
      </div>;
    case 'divider':
      return <div style={{ ...base, background: 'transparent' }}>
        <div style={{ width: '100%', height: 1, background: d.color || '#C8A97E' }} />
      </div>;
    case 'weather':
      return <div style={{ ...base, background: '#EDE8E0', flexDirection: 'column', gap: 4 }}>
        <Sun size={20} color="#B5651D" /><span style={{ fontSize: 10 }}>{d.tempHigh}° / {d.tempLow}°</span>
      </div>;
    case 'rating':
      return <div style={{ ...base, background: '#EDE8E0', flexDirection: 'column', gap: 2 }}>
        <span style={{ fontSize: 10 }}>{d.label}</span>
        <div style={{ display: 'flex', gap: 2 }}>
          {Array.from({ length: d.maxScore }).map((_, i) => (
            <Star key={i} size={12} fill={i < d.score ? '#B5651D' : 'none'} color="#B5651D" />
          ))}
        </div>
      </div>;
    case 'location':
      return <div style={{ ...base, gap: 6 }}><MapPin size={16} color="#B5651D" /><span>{d.name}</span></div>;
    default:
      return <div style={base}><span style={{ fontSize: 10, color: '#A89E94' }}>{comp.type}</span></div>;
  }
}

// ─── Draggable Comp ────────────────────────────────────────────────────────
function DraggableComp({ comp, selected, onSelect }: {
  comp: CanvasComponent; selected: boolean; onSelect: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({ id: comp.id });
  const dragTransform = CSS.Translate.toString(transform);

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      onClick={e => { e.stopPropagation(); onSelect(); }}
      style={{
        position: 'absolute',
        left: comp.x, top: comp.y, width: comp.width, height: comp.height,
        transform: `${dragTransform} rotate(${comp.rotation ?? 0}deg)`,
        zIndex: comp.zIndex,
        outline: selected ? '2px solid #B5651D' : 'none',
        outlineOffset: 1, cursor: 'move', userSelect: 'none',
      }}
    >
      <ComponentRenderer comp={comp} />
      {selected && (
        <>
          {(['tl', 'tr', 'bl', 'br'] as const).map(pos => (
            <div key={pos} style={{
              position: 'absolute', width: 8, height: 8,
              background: '#FFFEFB', border: '2px solid #B5651D', borderRadius: 1, zIndex: 11,
              ...(pos === 'tl' ? { top: -5, left: -5 }
                : pos === 'tr' ? { top: -5, right: -5 }
                : pos === 'bl' ? { bottom: -5, left: -5 }
                : { bottom: -5, right: -5 }),
            }} />
          ))}
        </>
      )}
    </div>
  );
}

// ─── Left Panel ────────────────────────────────────────────────────────────
const MATERIAL_ITEMS: { type: ComponentType; label: string; icon: React.ReactNode }[] = [
  { type: 'photo', label: '写真', icon: <Image size={18} /> },
  { type: 'ticket', label: 'チケット', icon: <Receipt size={18} /> },
  { type: 'itinerary', label: '旅程表', icon: <Calendar size={18} /> },
  { type: 'location', label: '訪問場所', icon: <MapPin size={18} /> },
  { type: 'expense', label: '費用メモ', icon: <DollarSign size={18} /> },
  { type: 'weather', label: '天気', icon: <Sun size={18} /> },
  { type: 'rating', label: '評価', icon: <Star size={18} /> },
];

const TEXT_ITEMS: { type: ComponentType; label: string; style: React.CSSProperties }[] = [
  { type: 'title', label: 'Heading', style: { fontSize: 18, fontFamily: "'Playfair Display',serif", fontWeight: 700 } },
  { type: 'text', label: 'Body', style: { fontSize: 13, fontFamily: "'Noto Serif JP',serif" } },
];

function LeftPanel({ onAdd }: { onAdd: (type: ComponentType) => void }) {
  const [tab, setTab] = useState<'material' | 'text'>('material');
  const tabStyle = (active: boolean): React.CSSProperties => ({
    flex: 1, padding: '8px 0', fontSize: 11, fontFamily: "'Lato',sans-serif",
    letterSpacing: '0.08em', textTransform: 'uppercase',
    background: active ? '#3D2B1F' : 'transparent',
    color: active ? '#FAF7F2' : '#A89E94',
    border: 'none', cursor: 'pointer', transition: 'all 0.15s',
  });
  return (
    <div style={{ width: 212, background: '#FAF7F2', borderRight: '1px solid #EDE8E0', display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
      <div style={{ display: 'flex', borderBottom: '1px solid #EDE8E0' }}>
        <button style={tabStyle(tab === 'material')} onClick={() => setTab('material')}>素材</button>
        <button style={tabStyle(tab === 'text')} onClick={() => setTab('text')}>テキスト</button>
      </div>
      <div style={{ flex: 1, overflowY: 'auto', padding: 12 }}>
        {tab === 'material' ? (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {MATERIAL_ITEMS.map(item => (
              <button
                key={item.type}
                onClick={() => onAdd(item.type)}
                style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
                  padding: '12px 8px', background: '#FFFEFB', border: '1px solid #EDE8E0',
                  borderRadius: 4, cursor: 'pointer', fontSize: 11, color: '#3D2B1F',
                  fontFamily: "'Lato',sans-serif", transition: 'border-color 0.15s',
                }}
                onMouseEnter={e => (e.currentTarget.style.borderColor = '#B5651D')}
                onMouseLeave={e => (e.currentTarget.style.borderColor = '#EDE8E0')}
              >
                <span style={{ color: '#B5651D' }}>{item.icon}</span>
                {item.label}
              </button>
            ))}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {TEXT_ITEMS.map(item => (
              <button
                key={item.type}
                onClick={() => onAdd(item.type)}
                style={{
                  padding: '12px', background: '#FFFEFB', border: '1px solid #EDE8E0',
                  borderRadius: 4, cursor: 'pointer', textAlign: 'left',
                  transition: 'border-color 0.15s', ...item.style,
                }}
                onMouseEnter={e => (e.currentTarget.style.borderColor = '#B5651D')}
                onMouseLeave={e => (e.currentTarget.style.borderColor = '#EDE8E0')}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Right Panel ───────────────────────────────────────────────────────────
function RightPanel({ comp, onChange }: {
  comp: CanvasComponent | null;
  onChange: (updated: CanvasComponent) => void;
}) {
  if (!comp) {
    return (
      <div style={{ width: 192, background: '#FAF7F2', borderLeft: '1px solid #EDE8E0', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <span style={{ fontSize: 11, color: '#A89E94', fontFamily: "'Lato',sans-serif", textAlign: 'center', padding: 16 }}>コンポーネントを<br />選択してください</span>
      </div>
    );
  }

  const d = comp.data as any;
  const set = (key: string, val: unknown) => onChange({ ...comp, data: { ...d, [key]: val } });
  const label = (txt: string) => (
    <label style={{ fontSize: 10, color: '#7A7065', fontFamily: "'Lato',sans-serif", letterSpacing: '0.06em', textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>{txt}</label>
  );
  const input = (key: string, type = 'number', min?: number, max?: number) => (
    <input
      type={type}
      value={d[key] ?? 0}
      min={min}
      max={max}
      onChange={e => set(key, type === 'number' ? +e.target.value : e.target.value)}
      style={{ width: '100%', padding: '4px 6px', border: '1px solid #EDE8E0', borderRadius: 3, fontSize: 12, background: '#FFFEFB', color: '#3D2B1F', marginBottom: 10 }}
    />
  );

  return (
    <div style={{ width: 192, background: '#FAF7F2', borderLeft: '1px solid #EDE8E0', overflowY: 'auto', padding: 12, flexShrink: 0 }}>
      <div style={{ fontSize: 10, color: '#A89E94', fontFamily: "'Lato',sans-serif", letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 12, borderBottom: '1px solid #EDE8E0', paddingBottom: 8 }}>
        {comp.type.toUpperCase()}
      </div>

      {/* Position / size */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 8 }}>
        {[['X', 'x'], ['Y', 'y'], ['W', 'width'], ['H', 'height']].map(([lbl, k]) => (
          <div key={k}>
            {label(lbl)}
            <input type="number" value={(comp as any)[k] ?? 0}
              onChange={e => onChange({ ...comp, [k]: +e.target.value })}
              style={{ width: '100%', padding: '4px 6px', border: '1px solid #EDE8E0', borderRadius: 3, fontSize: 12, background: '#FFFEFB', color: '#3D2B1F' }} />
          </div>
        ))}
      </div>

      {/* Type-specific */}
      {(comp.type === 'title' || comp.type === 'text') && (
        <>
          {label('テキスト')}
          <textarea
            value={d.text || ''}
            onChange={e => set('text', e.target.value)}
            rows={3}
            style={{ width: '100%', padding: '4px 6px', border: '1px solid #EDE8E0', borderRadius: 3, fontSize: 12, background: '#FFFEFB', color: '#3D2B1F', resize: 'vertical', marginBottom: 10 }}
          />
          {label('フォントサイズ')}
          {input('fontSize', 'number', 8, 96)}
          {label('色')}
          <input type="color" value={d.color || '#3D2B1F'} onChange={e => set('color', e.target.value)}
            style={{ width: '100%', height: 28, border: '1px solid #EDE8E0', borderRadius: 3, marginBottom: 10, cursor: 'pointer' }} />
          <div style={{ display: 'flex', gap: 4, marginBottom: 10 }}>
            {[
              { key: 'bold', icon: <Bold size={13} /> },
              { key: 'italic', icon: <Italic size={13} /> },
              { key: 'underline', icon: <Underline size={13} /> },
            ].map(({ key, icon }) => (
              <button key={key} onClick={() => set(key, !d[key])}
                style={{ flex: 1, padding: '4px 0', border: '1px solid #EDE8E0', borderRadius: 3, background: d[key] ? '#3D2B1F' : '#FFFEFB', color: d[key] ? '#FAF7F2' : '#3D2B1F', cursor: 'pointer' }}>
                {icon}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Template Editor Page ──────────────────────────────────────────────────
export default function TemplateEditorPage() {
  const { templateId } = useParams<{ templateId: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const isNew = templateId === 'new';

  const [templateName, setTemplateName] = useState('新しいテンプレート');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const [{ present: components }, dispatch] = useReducer(historyReducer, {
    past: [], present: [], future: [],
  });

  const setComponents = useCallback((comps: CanvasComponent[]) => {
    dispatch({ type: 'SET', payload: comps });
  }, []);

  // Load existing template
  useEffect(() => {
    if (!isNew && templateId) {
      getTemplate(templateId).then(tmpl => {
        if (!tmpl) { navigate('/'); return; }
        setTemplateName(tmpl.name);
        // Re-attach a dummy pageId for compatibility
        const comps = tmpl.components.map(c => ({ ...c, pageId: templateId }));
        dispatch({ type: 'SET', payload: comps });
      });
    }
  }, [templateId, isNew, navigate]);

  // Auto-save
  useEffect(() => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      setSaving(true);
      doSave().then(() => { setSaving(false); setSaved(true); setTimeout(() => setSaved(false), 2000); });
    }, 1800);
    return () => { if (saveTimerRef.current) clearTimeout(saveTimerRef.current); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [components, templateName]);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, delta } = event;
    setComponents(components.map(c => {
      if (c.id !== active.id) return c;
      return {
        ...c,
        x: Math.max(0, Math.min(CANVAS_W - c.width, c.x + delta.x)),
        y: Math.max(0, Math.min(CANVAS_H - c.height, c.y + delta.y)),
      };
    }));
  }, [components, setComponents]);

  const addComponent = useCallback((type: ComponentType) => {
    const { w, h } = defaultSize(type);
    const newComp: CanvasComponent = {
      id: nanoid(),
      pageId: templateId || 'template',
      type,
      x: Math.floor((CANVAS_W - w) / 2),
      y: Math.floor((CANVAS_H - h) / 2),
      width: w, height: h, rotation: 0,
      zIndex: components.length + 1,
      data: defaultData(type),
    };
    setComponents([...components, newComp]);
    setSelectedId(newComp.id);
  }, [components, setComponents, templateId]);

  const deleteSelected = useCallback(() => {
    if (!selectedId) return;
    setComponents(components.filter(c => c.id !== selectedId));
    setSelectedId(null);
  }, [selectedId, components, setComponents]);

  const duplicateSelected = useCallback(() => {
    const comp = components.find(c => c.id === selectedId);
    if (!comp) return;
    const copy: CanvasComponent = { ...comp, id: nanoid(), x: comp.x + 20, y: comp.y + 20, zIndex: components.length + 1 };
    setComponents([...components, copy]);
    setSelectedId(copy.id);
  }, [selectedId, components, setComponents]);

  const doSave = async () => {
    const id = isNew ? nanoid() : templateId!;
    const tmpl: MyTemplate = {
      id,
      name: templateName,
      memo: '',
      baseTemplateId: 'free' as BaseTemplateId,
      components: components.map(({ pageId: _pid, ...rest }) => rest as Omit<CanvasComponent, 'pageId'>),
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await saveTemplate(tmpl);
    return tmpl;
  };

  const handleSaveAndExit = async () => {
    try {
      await doSave();
      showToast('テンプレートを保存しました', 'success');
      navigate('/');
    } catch {
      showToast('保存に失敗しました', 'error');
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if ((e.target as HTMLElement).tagName === 'INPUT' || (e.target as HTMLElement).tagName === 'TEXTAREA') return;
        deleteSelected();
      }
      if (e.ctrlKey || e.metaKey) {
        if (e.key === 'z') { e.preventDefault(); dispatch({ type: 'UNDO' }); }
        if (e.key === 'y') { e.preventDefault(); dispatch({ type: 'REDO' }); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [deleteSelected]);

  const selectedComp = components.find(c => c.id === selectedId) ?? null;
  const updateComp = (updated: CanvasComponent) => setComponents(components.map(c => c.id === updated.id ? updated : c));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#1C1A17', overflow: 'hidden' }}>

      {/* Top Bar */}
      <div style={{ height: 52, background: '#FFFEFB', borderBottom: '1px solid #EDE8E0', display: 'flex', alignItems: 'center', padding: '0 16px', gap: 12, flexShrink: 0 }}>
        <button onClick={() => navigate('/')} style={{ fontFamily: "'Lato',sans-serif", fontSize: 12, color: '#7A7065', background: 'none', border: 'none', cursor: 'pointer', letterSpacing: '0.06em' }}>
          ← ホーム
        </button>
        <div style={{ width: 1, height: 24, background: '#EDE8E0' }} />
        <input
          value={templateName}
          onChange={e => setTemplateName(e.target.value)}
          style={{ fontSize: 15, fontFamily: "'Playfair Display',serif", color: '#1C1A17', background: 'none', border: 'none', outline: 'none', minWidth: 200 }}
          placeholder="テンプレート名"
        />
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
          {/* Undo/Redo */}
          <button onClick={() => dispatch({ type: 'UNDO' })} title="元に戻す" style={iconBtnStyle}><Undo2 size={15} /></button>
          <button onClick={() => dispatch({ type: 'REDO' })} title="やり直し" style={iconBtnStyle}><Redo2 size={15} /></button>
          <div style={{ width: 1, height: 20, background: '#EDE8E0' }} />
          {/* Component actions */}
          <button onClick={duplicateSelected} disabled={!selectedId} title="複製" style={iconBtnStyle}><Copy size={15} /></button>
          <button onClick={deleteSelected} disabled={!selectedId} title="削除" style={{ ...iconBtnStyle, color: selectedId ? '#C0392B' : '#D4B896' }}><Trash2 size={15} /></button>
          <div style={{ width: 1, height: 20, background: '#EDE8E0' }} />
          {/* Save indicator */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, fontFamily: "'Lato',sans-serif", color: '#A89E94', letterSpacing: '0.06em' }}>
            <div style={{ width: 6, height: 6, borderRadius: '50%', background: saving ? '#F59E0B' : saved ? '#10B981' : '#D4B896', transition: 'background 0.3s' }} />
            {saving ? '保存中...' : saved ? '保存済み' : ''}
          </div>
          <button onClick={handleSaveAndExit} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 16px', background: '#3D2B1F', color: '#FAF7F2', border: 'none', borderRadius: 3, fontSize: 12, fontFamily: "'Lato',sans-serif", letterSpacing: '0.06em', cursor: 'pointer' }}>
            <Save size={13} />保存して終了
          </button>
        </div>
      </div>

      {/* Main */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        <LeftPanel onAdd={addComponent} />

        {/* Canvas area */}
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'auto', background: '#2C2A27' }}
          onClick={() => setSelectedId(null)}>
          <DndContext sensors={sensors} modifiers={[restrictToParentElement]} onDragEnd={handleDragEnd}>
            <div style={{ width: CANVAS_W, height: CANVAS_H, flexShrink: 0, background: '#FAF7F2', borderRadius: 2, position: 'relative', overflow: 'hidden', boxShadow: '0 8px 48px rgba(0,0,0,0.62)' }}>
              <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', backgroundImage: 'radial-gradient(circle, rgba(200,169,126,0.065) 1px, transparent 1px)', backgroundSize: '24px 24px', zIndex: 0 }} />
              {components.map(comp => (
                <DraggableComp key={comp.id} comp={comp} selected={comp.id === selectedId} onSelect={() => setSelectedId(comp.id)} />
              ))}
            </div>
          </DndContext>
        </div>

        <RightPanel comp={selectedComp} onChange={updateComp} />
      </div>
    </div>
  );
}

const iconBtnStyle: React.CSSProperties = {
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  width: 30, height: 30, background: 'none', border: '1px solid #EDE8E0',
  borderRadius: 3, cursor: 'pointer', color: '#3D2B1F', transition: 'border-color 0.15s',
};
