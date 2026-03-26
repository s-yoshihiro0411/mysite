import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Edit2 } from 'lucide-react';
import type { Album, Page, CanvasComponent } from '../types';
import { getAlbum, getPagesByAlbum, getComponentsByPage } from '../db';
import { ComponentRenderer } from './ComponentRendererShared';

export default function ViewModePage() {
  const { albumId } = useParams<{ albumId: string }>();
  const navigate = useNavigate();
  const [album, setAlbum] = useState<Album | null>(null);
  const [pages, setPages] = useState<Page[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [components, setComponents] = useState<CanvasComponent[]>([]);

  useEffect(() => {
    if (!albumId) return;
    getAlbum(albumId).then(a => { if (a) setAlbum(a); });
    getPagesByAlbum(albumId).then(ps => { setPages(ps); });
  }, [albumId]);

  useEffect(() => {
    const page = pages[currentIdx];
    if (!page) return;
    getComponentsByPage(page.id).then(setComponents);
  }, [pages, currentIdx]);

  const CANVAS_W = 716;
  const CANVAS_H = 508;

  return (
    <div style={{ minHeight: '100vh', background: '#1C1A17', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ height: 52, background: 'rgba(61,43,31,0.8)', borderBottom: '1px solid rgba(200,169,126,0.1)', display: 'flex', alignItems: 'center', padding: '0 24px', justifyContent: 'space-between' }}>
        <span style={{ fontFamily: "'Playfair Display', serif", fontSize: 17, color: '#F5EFE6', fontStyle: 'italic' }}>
          {album?.title ?? ''}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: "'Lato', sans-serif", fontSize: 12, color: '#A89E94' }}>
            <button
              onClick={() => setCurrentIdx(i => Math.max(0, i - 1))}
              disabled={currentIdx === 0}
              style={{ width: 28, height: 28, border: '1px solid rgba(200,169,126,0.2)', borderRadius: 2, background: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', color: currentIdx === 0 ? 'rgba(200,169,126,0.2)' : '#A89E94', cursor: currentIdx === 0 ? 'not-allowed' : 'pointer' }}
            >
              <ChevronLeft size={14} />
            </button>
            <span>{currentIdx + 1} / {pages.length}</span>
            <button
              onClick={() => setCurrentIdx(i => Math.min(pages.length - 1, i + 1))}
              disabled={currentIdx === pages.length - 1}
              style={{ width: 28, height: 28, border: '1px solid rgba(200,169,126,0.2)', borderRadius: 2, background: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', color: currentIdx === pages.length - 1 ? 'rgba(200,169,126,0.2)' : '#A89E94', cursor: currentIdx === pages.length - 1 ? 'not-allowed' : 'pointer' }}
            >
              <ChevronRight size={14} />
            </button>
          </div>
          <button
            onClick={() => navigate(`/album/${albumId}/edit`)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 14px', background: '#B5651D', border: 'none', borderRadius: 2, fontFamily: "'Lato', sans-serif", fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', color: 'white', cursor: 'pointer', textTransform: 'uppercase' }}
          >
            <Edit2 size={12} />編集に戻る
          </button>
        </div>
      </div>

      {/* Canvas */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 40 }}>
        <div style={{ width: CANVAS_W, height: CANVAS_H, background: '#FAF7F2', borderRadius: 2, position: 'relative', overflow: 'hidden', boxShadow: '0 16px 64px rgba(0,0,0,0.7)' }}>
          {components.map(comp => (
            <div key={comp.id} style={{
              position: 'absolute',
              left: comp.x, top: comp.y,
              width: comp.width, height: comp.height,
              transform: `rotate(${comp.rotation ?? 0}deg)`,
              zIndex: comp.zIndex,
            }}>
              <ComponentRenderer comp={comp} />
            </div>
          ))}
        </div>
      </div>

      {/* Page dots */}
      {pages.length > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, paddingBottom: 24 }}>
          {pages.map((_, i) => (
            <button key={i} onClick={() => setCurrentIdx(i)} style={{ width: i === currentIdx ? 20 : 8, height: 8, borderRadius: 4, background: i === currentIdx ? '#B5651D' : 'rgba(200,169,126,0.3)', border: 'none', cursor: 'pointer', transition: 'all 0.2s' }} />
          ))}
        </div>
      )}
    </div>
  );
}
