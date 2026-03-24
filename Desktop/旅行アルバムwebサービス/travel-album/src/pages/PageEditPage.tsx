import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { CanvasComponent, Page, ComponentType } from '../types';
import { getComponentsByPage, saveComponent, saveComponents, deleteComponent, getPagesByAlbum, getAlbum } from '../db';
import { nanoid } from '../utils/nanoid';
import { COMPONENT_DEFS } from '../components/canvas/componentDefs';
import ComponentPanel from '../components/canvas/ComponentPanel';
import Canvas from '../components/canvas/Canvas';

const AUTOSAVE_INTERVAL = 3000;

const BackIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none"
    stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
    <path d="M10 3.5L5.5 8l4.5 4.5" />
  </svg>
);

export default function PageEditPage() {
  const { albumId, pageId } = useParams<{ albumId: string; pageId: string }>();
  const navigate = useNavigate();

  const [albumTitle, setAlbumTitle] = useState('');
  const [page, setPage] = useState<Page | null>(null);
  const [components, setComponents] = useState<CanvasComponent[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);

  const pendingRef = useRef<CanvasComponent[]>([]);
  const dirtyRef = useRef(false);

  useEffect(() => {
    if (!albumId || !pageId) return;
    getAlbum(albumId).then(a => a && setAlbumTitle(a.title));
    getPagesByAlbum(albumId).then(pages => {
      const p = pages.find(pg => pg.id === pageId);
      if (p) setPage(p);
    });
    getComponentsByPage(pageId).then(comps => {
      setComponents(comps);
      pendingRef.current = comps;
    });
  }, [albumId, pageId]);

  // Auto-save
  useEffect(() => {
    const interval = setInterval(async () => {
      if (!dirtyRef.current) return;
      setSaving(true);
      await saveComponents(pendingRef.current);
      dirtyRef.current = false;
      setSaving(false);
      setLastSaved(new Date());
    }, AUTOSAVE_INTERVAL);
    return () => clearInterval(interval);
  }, []);

  const handleUpdate = useCallback((comp: CanvasComponent) => {
    setComponents(cs => {
      const updated = cs.map(c => c.id === comp.id ? comp : c);
      pendingRef.current = updated;
      dirtyRef.current = true;
      return updated;
    });
  }, []);

  const handleDelete = useCallback(async (id: string) => {
    await deleteComponent(id);
    setComponents(cs => {
      const updated = cs.filter(c => c.id !== id);
      pendingRef.current = updated;
      return updated;
    });
    if (selectedId === id) setSelectedId(null);
  }, [selectedId]);

  const handleAdd = useCallback((type: ComponentType) => {
    if (!pageId) return;
    const def = COMPONENT_DEFS.find(d => d.type === type);
    if (!def) return;
    const maxZ = components.length > 0 ? Math.max(...components.map(c => c.zIndex)) + 1 : 1;
    const comp: CanvasComponent = {
      id: nanoid(), pageId, type,
      x: 20 + (components.length % 5) * 10,
      y: 20 + (components.length % 5) * 10,
      width: def.defaultWidth,
      height: def.defaultHeight,
      zIndex: maxZ,
      data: { ...def.defaultData },
    };
    setComponents(cs => {
      const updated = [...cs, comp];
      pendingRef.current = updated;
      dirtyRef.current = true;
      return updated;
    });
    saveComponent(comp);
    setSelectedId(comp.id);
  }, [pageId, components]);

  const handleSaveAndExit = async () => {
    setSaving(true);
    await saveComponents(pendingRef.current);
    setSaving(false);
    navigate(`/album/${albumId}`);
  };

  const inputCls =
    'w-full bg-film-600 border border-film-500 text-paper-100 ' +
    'px-2 py-1.5 text-xs focus:outline-none focus:border-gold transition-colors rounded-none';

  return (
    <div className="h-screen flex flex-col bg-film-800">

      {/* ── Header ── */}
      <header className="bg-film-900 border-b border-film-600 flex-shrink-0 z-10">
        <div className="px-4 py-3 flex items-center justify-between">

          <div className="flex items-center gap-3">
            <button
              onClick={handleSaveAndExit}
              className="text-film-200 hover:text-paper-100 transition-colors flex items-center gap-1 p-1"
            >
              <BackIcon />
            </button>
            <div className="w-px h-7 bg-film-600" />
            <div>
              <div className="font-serif text-paper-100 text-sm leading-tight">{albumTitle}</div>
              <div className="font-elite text-film-200 text-[9px] tracking-widest">
                {page?.name} — EDITING
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {saving && (
              <span className="font-elite text-gold text-[9px] tracking-widest animate-pulse">
                SAVING...
              </span>
            )}
            {lastSaved && !saving && (
              <span className="font-elite text-film-300 text-[9px] tracking-widest">
                SAVED {lastSaved.toLocaleTimeString()}
              </span>
            )}
            <button
              onClick={handleSaveAndExit}
              className="font-elite text-[9px] tracking-widest font-bold bg-gold hover:bg-gold-light text-film-900 px-5 py-2 transition-colors"
            >
              SAVE & CLOSE
            </button>
          </div>
        </div>
      </header>

      {/* ── Editor area ── */}
      <div className="flex flex-1 overflow-hidden">

        {/* Left: Component panel */}
        <ComponentPanel onAdd={handleAdd} />

        {/* Center: Canvas */}
        <div
          className="flex-1 overflow-auto p-8"
          style={{ background: '#1a1714' }}
          onClick={() => setSelectedId(null)}
        >
          {/* Subtle grid dots */}
          <div
            className="min-h-full flex items-start justify-center"
            style={{
              backgroundImage: 'radial-gradient(circle, #3a3228 1px, transparent 1px)',
              backgroundSize: '24px 24px',
            }}
          >
            <div
              className="film-canvas rounded-none overflow-hidden flex-shrink-0"
              style={{ width: 840, minHeight: 720 }}
              onClick={e => e.stopPropagation()}
            >
              <Canvas
                components={components}
                selectedId={selectedId}
                onSelect={setSelectedId}
                onUpdate={handleUpdate}
                onDelete={handleDelete}
              />
            </div>
          </div>
        </div>

        {/* Right: Properties panel */}
        {selectedId && (() => {
          const comp = components.find(c => c.id === selectedId);
          if (!comp) return null;
          return (
            <div className="w-52 bg-film-900 border-l border-film-600 p-4 overflow-y-auto flex-shrink-0">
              <div className="font-elite text-gold text-[9px] tracking-widest mb-4 border-b border-film-600 pb-2">
                PROPERTIES
              </div>
              <div className="space-y-3">

                {/* Position & Size */}
                {[
                  { label: 'X', key: 'x', val: comp.x },
                  { label: 'Y', key: 'y', val: comp.y },
                  { label: 'W', key: 'width', val: comp.width },
                  { label: 'H', key: 'height', val: comp.height },
                ].map(({ label, key, val }) => (
                  <div key={key}>
                    <label className="block font-elite text-film-100 text-[9px] tracking-widest mb-1">
                      {label}
                    </label>
                    <input
                      type="number"
                      value={Math.round(val)}
                      onChange={e => handleUpdate({ ...comp, [key]: Number(e.target.value) })}
                      className={inputCls}
                    />
                  </div>
                ))}

                {/* Title-specific */}
                {comp.type === 'title' && (() => {
                  const d = comp.data as any;
                  return (
                    <>
                      <div className="border-t border-film-600 pt-3 mt-3">
                        <label className="block font-elite text-film-100 text-[9px] tracking-widest mb-1">
                          FONT SIZE
                        </label>
                        <input type="number" value={d.fontSize}
                          onChange={e => handleUpdate({ ...comp, data: { ...d, fontSize: Number(e.target.value) } })}
                          className={inputCls} />
                      </div>
                      <div>
                        <label className="block font-elite text-film-100 text-[9px] tracking-widest mb-1">
                          COLOR
                        </label>
                        <input type="color" value={d.color}
                          onChange={e => handleUpdate({ ...comp, data: { ...d, color: e.target.value } })}
                          className="w-full h-8 rounded cursor-pointer bg-film-600 border border-film-500" />
                      </div>
                      <div>
                        <label className="block font-elite text-film-100 text-[9px] tracking-widest mb-1">
                          ALIGN
                        </label>
                        <div className="flex gap-1">
                          {(['left', 'center', 'right'] as const).map(a => (
                            <button key={a} onClick={() => handleUpdate({ ...comp, data: { ...d, align: a } })}
                              className={`flex-1 py-1.5 font-elite text-[8px] tracking-widest transition-colors border ${
                                d.align === a
                                  ? 'border-gold text-gold bg-film-600'
                                  : 'border-film-500 text-film-200 hover:border-film-300'
                              }`}>
                              {a === 'left' ? 'L' : a === 'center' ? 'C' : 'R'}
                            </button>
                          ))}
                        </div>
                      </div>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" checked={d.bold}
                          onChange={e => handleUpdate({ ...comp, data: { ...d, bold: e.target.checked } })}
                          className="accent-gold" />
                        <span className="font-elite text-film-100 text-[9px] tracking-widest">BOLD</span>
                      </label>
                    </>
                  );
                })()}

                {/* Text-specific */}
                {comp.type === 'text' && (() => {
                  const d = comp.data as any;
                  return (
                    <>
                      <div className="border-t border-film-600 pt-3 mt-3">
                        <label className="block font-elite text-film-100 text-[9px] tracking-widest mb-1">
                          FONT SIZE
                        </label>
                        <input type="number" value={d.fontSize}
                          onChange={e => handleUpdate({ ...comp, data: { ...d, fontSize: Number(e.target.value) } })}
                          className={inputCls} />
                      </div>
                      <div>
                        <label className="block font-elite text-film-100 text-[9px] tracking-widest mb-1">
                          COLOR
                        </label>
                        <input type="color" value={d.color}
                          onChange={e => handleUpdate({ ...comp, data: { ...d, color: e.target.value } })}
                          className="w-full h-8 rounded cursor-pointer bg-film-600 border border-film-500" />
                      </div>
                    </>
                  );
                })()}

              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
