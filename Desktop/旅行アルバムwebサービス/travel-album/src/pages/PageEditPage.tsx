import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { CanvasComponent, Page, ComponentType } from '../types';
import { getComponentsByPage, saveComponent, saveComponents, deleteComponent, getPagesByAlbum, getAlbum } from '../db';
import { nanoid } from '../utils/nanoid';
import { COMPONENT_DEFS } from '../components/canvas/componentDefs';
import ComponentPanel from '../components/canvas/ComponentPanel';
import Canvas from '../components/canvas/Canvas';

const AUTOSAVE_INTERVAL = 3000;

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
      id: nanoid(),
      pageId,
      type,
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

  return (
    <div className="h-screen flex flex-col bg-gray-100">
      {/* Header */}
      <header className="bg-white shadow-sm flex-shrink-0 z-10">
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={handleSaveAndExit} className="text-gray-500 hover:text-gray-700 px-2 py-1 rounded hover:bg-gray-100">
              ← 戻る
            </button>
            <div>
              <h1 className="font-bold text-gray-800 text-sm">{albumTitle}</h1>
              <p className="text-xs text-gray-400">{page?.name} を編集中</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {lastSaved && !saving && (
              <span className="text-xs text-gray-400">
                自動保存済み {lastSaved.toLocaleTimeString()}
              </span>
            )}
            {saving && <span className="text-xs text-amber-500">保存中...</span>}
            <button
              onClick={handleSaveAndExit}
              className="px-4 py-1.5 bg-amber-500 text-white rounded-lg text-sm font-medium hover:bg-amber-600 transition-colors"
            >
              保存して閉じる
            </button>
          </div>
        </div>
      </header>

      {/* Editor area */}
      <div className="flex flex-1 overflow-hidden">
        {/* Component panel */}
        <ComponentPanel onAdd={handleAdd} />

        {/* Canvas area */}
        <div
          className="flex-1 overflow-auto p-6"
          style={{ background: '#e5e7eb' }}
          onClick={() => setSelectedId(null)}
        >
          <div className="shadow-2xl rounded-lg overflow-hidden" style={{ minWidth: 800, minHeight: 700, background: 'white' }}
            onClick={e => e.stopPropagation()}>
            <Canvas
              components={components}
              selectedId={selectedId}
              onSelect={setSelectedId}
              onUpdate={handleUpdate}
              onDelete={handleDelete}
            />
          </div>
        </div>

        {/* Properties panel */}
        {selectedId && (() => {
          const comp = components.find(c => c.id === selectedId);
          if (!comp) return null;
          return (
            <div className="w-56 bg-white border-l border-gray-200 p-3 overflow-y-auto flex-shrink-0">
              <h3 className="font-bold text-gray-700 text-sm mb-3">プロパティ</h3>
              <div className="space-y-2 text-xs text-gray-600">
                <div>
                  <label className="block text-gray-500 mb-0.5">X位置</label>
                  <input type="number" value={Math.round(comp.x)}
                    onChange={e => handleUpdate({ ...comp, x: Number(e.target.value) })}
                    className="w-full border border-gray-200 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-amber-300" />
                </div>
                <div>
                  <label className="block text-gray-500 mb-0.5">Y位置</label>
                  <input type="number" value={Math.round(comp.y)}
                    onChange={e => handleUpdate({ ...comp, y: Number(e.target.value) })}
                    className="w-full border border-gray-200 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-amber-300" />
                </div>
                <div>
                  <label className="block text-gray-500 mb-0.5">幅</label>
                  <input type="number" value={Math.round(comp.width)}
                    onChange={e => handleUpdate({ ...comp, width: Number(e.target.value) })}
                    className="w-full border border-gray-200 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-amber-300" />
                </div>
                <div>
                  <label className="block text-gray-500 mb-0.5">高さ</label>
                  <input type="number" value={Math.round(comp.height)}
                    onChange={e => handleUpdate({ ...comp, height: Number(e.target.value) })}
                    className="w-full border border-gray-200 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-amber-300" />
                </div>

                {/* Type-specific extra props */}
                {(comp.type === 'title') && (() => {
                  const d = comp.data as any;
                  return (
                    <>
                      <div>
                        <label className="block text-gray-500 mb-0.5">フォントサイズ</label>
                        <input type="number" value={d.fontSize}
                          onChange={e => handleUpdate({ ...comp, data: { ...d, fontSize: Number(e.target.value) } })}
                          className="w-full border border-gray-200 rounded px-2 py-1 focus:outline-none" />
                      </div>
                      <div>
                        <label className="block text-gray-500 mb-0.5">色</label>
                        <input type="color" value={d.color}
                          onChange={e => handleUpdate({ ...comp, data: { ...d, color: e.target.value } })}
                          className="w-full h-8 rounded cursor-pointer" />
                      </div>
                      <div className="flex gap-1">
                        {(['left', 'center', 'right'] as const).map(a => (
                          <button key={a} onClick={() => handleUpdate({ ...comp, data: { ...d, align: a } })}
                            className={`flex-1 py-1 rounded border text-xs ${d.align === a ? 'border-amber-400 bg-amber-50' : 'border-gray-200'}`}>
                            {a === 'left' ? '左' : a === 'center' ? '中' : '右'}
                          </button>
                        ))}
                      </div>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" checked={d.bold} onChange={e => handleUpdate({ ...comp, data: { ...d, bold: e.target.checked } })} />
                        <span>太字</span>
                      </label>
                    </>
                  );
                })()}

                {(comp.type === 'text') && (() => {
                  const d = comp.data as any;
                  return (
                    <>
                      <div>
                        <label className="block text-gray-500 mb-0.5">フォントサイズ</label>
                        <input type="number" value={d.fontSize}
                          onChange={e => handleUpdate({ ...comp, data: { ...d, fontSize: Number(e.target.value) } })}
                          className="w-full border border-gray-200 rounded px-2 py-1 focus:outline-none" />
                      </div>
                      <div>
                        <label className="block text-gray-500 mb-0.5">色</label>
                        <input type="color" value={d.color}
                          onChange={e => handleUpdate({ ...comp, data: { ...d, color: e.target.value } })}
                          className="w-full h-8 rounded cursor-pointer" />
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
