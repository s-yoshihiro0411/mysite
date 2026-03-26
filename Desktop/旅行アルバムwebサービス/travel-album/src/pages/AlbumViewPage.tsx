// @ts-nocheck
import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { Album, Page, CanvasComponent } from '../types';
import { getAlbum, getPagesByAlbum, savePage, deletePage, savePages, getComponentsByPage } from '../db';
import { nanoid } from '../utils/nanoid';
import { renderComponentPreview as RenderComponentPreview } from '../components/canvas/ComponentPreview';

// ── Shared UI ───────────────────────────────────────────────────────────────

function SprocketStrip() {
  return (
    <div className="h-[18px] bg-film-900 flex items-center gap-[8px] px-3 overflow-hidden">
      {Array.from({ length: 80 }).map((_, i) => (
        <div key={i} className="flex-shrink-0 w-[13px] h-[9px] rounded-[2px] bg-film-800" />
      ))}
    </div>
  );
}

const BackIcon = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="none"
    stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
    <path d="M11 4L6 9l5 5" />
  </svg>
);

const EditIcon = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none"
    stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
    <path d="M2 11.5L5.5 11 11 5.5a1.77 1.77 0 00-2.5-2.5L3 8.5 2 11.5z" />
  </svg>
);

// ── Album View Page ─────────────────────────────────────────────────────────

export default function AlbumViewPage() {
  const { albumId } = useParams<{ albumId: string }>();
  const navigate = useNavigate();

  const [album, setAlbum] = useState<Album | null>(null);
  const [pages, setPages] = useState<Page[]>([]);
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [components, setComponents] = useState<CanvasComponent[]>([]);
  const [editMode, setEditMode] = useState(false);

  const load = useCallback(async () => {
    if (!albumId) return;
    const a = await getAlbum(albumId);
    if (!a) { navigate('/'); return; }
    setAlbum(a);
    const ps = await getPagesByAlbum(albumId);
    setPages(ps);
  }, [albumId, navigate]);

  useEffect(() => { load(); }, [load]);

  const currentPage = pages[currentPageIndex];

  useEffect(() => {
    if (!currentPage) return;
    getComponentsByPage(currentPage.id).then(setComponents);
  }, [currentPage]);

  const goNext = () => {
    if (currentPageIndex < pages.length - 1) setCurrentPageIndex(i => i + 1);
  };
  const goPrev = () => {
    if (currentPageIndex > 0) setCurrentPageIndex(i => i - 1);
  };

  const addPage = async () => {
    if (!albumId) return;
    const newPage: Page = {
      id: nanoid(), albumId, order: pages.length, name: `Page ${pages.length + 1}`,
    };
    await savePage(newPage);
    load();
    setCurrentPageIndex(pages.length);
  };

  const handleDeletePage = async () => {
    if (!currentPage) return;
    if (!confirm(`「${currentPage.name}」を削除しますか？`)) return;
    await deletePage(currentPage.id);
    const newPages = pages.filter(p => p.id !== currentPage.id).map((p, i) => ({ ...p, order: i }));
    await savePages(newPages);
    setCurrentPageIndex(Math.max(0, currentPageIndex - 1));
    load();
  };

  const handlePageNameChange = async (name: string) => {
    if (!currentPage) return;
    const updated = { ...currentPage, name };
    await savePage(updated);
    setPages(ps => ps.map(p => p.id === updated.id ? updated : p));
  };

  if (!album) {
    return (
      <div className="flex items-center justify-center h-screen bg-film-800">
        <div className="font-elite text-film-300 text-[10px] tracking-widest animate-pulse">
          LOADING...
        </div>
      </div>
    );
  }

  const isScroll = album.template === 'scroll';

  return (
    <div className="min-h-screen bg-film-800 flex flex-col">

      {/* ── Header ── */}
      <header className="sticky top-0 z-20">
        <SprocketStrip />
        <div className="bg-film-900 px-5 py-3 flex items-center justify-between">

          {/* Left: back + title */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/')}
              className="text-film-200 hover:text-paper-100 transition-colors p-1 flex items-center gap-1"
            >
              <BackIcon />
            </button>
            <div className="w-px h-7 bg-film-500" />
            <div>
              <h1 className="font-serif text-paper-100 text-lg leading-tight tracking-wide">
                {album.title}
              </h1>
              <p className="font-elite text-film-200 text-[9px] tracking-widest">
                {album.startDate.replace(/-/g, '.')}
                &ensp;—&ensp;
                {album.endDate.replace(/-/g, '.')}
              </p>
            </div>
          </div>

          {/* Right: edit controls */}
          <div className="flex items-center gap-2">
            {editMode ? (
              <>
                <button
                  onClick={handleDeletePage}
                  className="font-elite text-[9px] tracking-widest text-red-400 border border-red-900 px-3 py-1.5 hover:bg-red-900/30 transition-colors"
                >
                  DELETE PAGE
                </button>
                {!isScroll && (
                  <button
                    onClick={addPage}
                    className="font-elite text-[9px] tracking-widest text-film-100 border border-film-400 px-3 py-1.5 hover:border-film-100 transition-colors"
                  >
                    + ADD PAGE
                  </button>
                )}
                <button
                  onClick={() => currentPage && navigate(`/album/${albumId}/page/${currentPage.id}/edit`)}
                  className="font-elite text-[9px] tracking-widest font-bold bg-gold text-film-900 px-4 py-1.5 hover:bg-gold-light transition-colors flex items-center gap-1.5"
                >
                  <EditIcon />
                  EDIT PAGE
                </button>
                <button
                  onClick={() => setEditMode(false)}
                  className="font-elite text-[9px] tracking-widest text-film-100 border border-film-500 px-4 py-1.5 hover:border-film-100 transition-colors"
                >
                  DONE
                </button>
              </>
            ) : (
              <button
                onClick={() => setEditMode(true)}
                className="font-elite text-[9px] tracking-widest font-bold bg-gold hover:bg-gold-light text-film-900 px-4 py-1.5 transition-colors flex items-center gap-1.5"
              >
                <EditIcon />
                EDIT MODE
              </button>
            )}
          </div>
        </div>
        <SprocketStrip />
      </header>

      {/* ── Film strip page tabs ── */}
      {!isScroll && pages.length > 0 && (
        <div className="bg-film-750 border-b border-film-600 overflow-x-auto">
          <div className="flex gap-0 px-4 py-2 min-w-max">
            {pages.map((page, idx) => (
              <button
                key={page.id}
                onClick={() => setCurrentPageIndex(idx)}
                className={`font-elite text-[10px] tracking-widest px-4 py-1.5 transition-all border-b-2 whitespace-nowrap ${
                  idx === currentPageIndex
                    ? 'border-gold text-gold'
                    : 'border-transparent text-film-200 hover:text-paper-100'
                }`}
              >
                {page.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Main content ── */}
      <main className="flex-1 max-w-5xl mx-auto w-full px-6 py-8">

        {isScroll ? (

          /* Scroll template */
          <div className="film-canvas min-h-[600px] p-10">
            {editMode && (
              <div className="text-center mb-6">
                <span className="font-elite text-film-200 text-[10px] tracking-widest border border-film-400 px-3 py-1">
                  SCROLL TYPE
                </span>
              </div>
            )}
            <div className="flex flex-col items-center justify-center min-h-[400px] text-film-300">
              <svg width="48" height="48" viewBox="0 0 48 48" fill="none"
                stroke="currentColor" strokeWidth="1.3" className="opacity-30 mb-4">
                <path d="M14 4h20a4 4 0 014 4v32a4 4 0 01-4 4H14a4 4 0 01-4-4V8a4 4 0 014-4z" />
                <path d="M18 4v4a2 2 0 002 2h8a2 2 0 002-2V4" />
                <path d="M17 20h14M17 26h14M17 32h8" strokeLinecap="round" />
              </svg>
              <p className="font-elite text-[10px] tracking-widest opacity-40">SCROLL CONTENT</p>
            </div>
            {editMode && (
              <div className="text-center mt-6">
                <button
                  onClick={() => {
                    const pid = nanoid();
                    savePage({ id: pid, albumId: albumId!, order: 0, name: 'Scroll Page' }).then(() => {
                      navigate(`/album/${albumId}/page/${pid}/edit`);
                    });
                  }}
                  className="font-elite text-[10px] tracking-widest font-bold bg-gold text-film-900 px-6 py-2.5 hover:bg-gold-light transition-colors"
                >
                  + ADD CONTENT
                </button>
              </div>
            )}
          </div>

        ) : currentPage ? (

          /* Free / Daily page */
          <div className="relative">
            {/* Page name edit */}
            {editMode && (
              <div className="mb-4 flex items-center gap-3">
                <span className="font-elite text-film-200 text-[10px] tracking-widest">PAGE NAME</span>
                <input
                  type="text"
                  value={currentPage.name}
                  onChange={e => handlePageNameChange(e.target.value)}
                  className="bg-film-600 border border-film-400 text-paper-100 px-3 py-1.5 text-sm focus:outline-none focus:border-gold transition-colors rounded-none font-elite tracking-wider"
                />
              </div>
            )}

            {/* Canvas */}
            <div className="film-canvas overflow-hidden" style={{ minHeight: 620, position: 'relative' }}>
              {components.length === 0 ? (
                <div className="flex flex-col items-center justify-center min-h-[520px] text-film-300">
                  <svg width="44" height="44" viewBox="0 0 44 44" fill="none"
                    stroke="currentColor" strokeWidth="1.3" className="opacity-25 mb-4">
                    <rect x="3" y="3" width="38" height="38" rx="2" />
                    <path d="M3 14h38M14 3v38" strokeLinecap="round" />
                  </svg>
                  <p className="font-elite text-[10px] tracking-widest opacity-40 mb-4">EMPTY PAGE</p>
                  {editMode && (
                    <button
                      onClick={() => navigate(`/album/${albumId}/page/${currentPage.id}/edit`)}
                      className="font-elite text-[10px] tracking-widest font-bold bg-film-600 text-paper-200 border border-film-400 px-5 py-2 hover:border-gold hover:text-gold transition-colors"
                    >
                      + ADD CONTENT
                    </button>
                  )}
                </div>
              ) : (
                <div style={{ position: 'relative', width: '100%', minHeight: 620 }}>
                  {components.map(comp => (
                    <RenderComponentPreview key={comp.id} component={comp} />
                  ))}
                </div>
              )}
            </div>

            {/* Navigation */}
            {!editMode && pages.length > 1 && (
              <div className="flex justify-between items-center mt-6">
                <button
                  onClick={goPrev}
                  disabled={currentPageIndex === 0}
                  className="font-elite text-[10px] tracking-widest text-film-200 border border-film-500 px-5 py-2.5 hover:border-gold hover:text-gold transition-colors disabled:opacity-25 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  ← PREV
                </button>
                <div className="font-elite text-film-300 text-[10px] tracking-widest">
                  {currentPageIndex + 1}
                  <span className="mx-3 opacity-40">/</span>
                  {pages.length}
                </div>
                <button
                  onClick={goNext}
                  disabled={currentPageIndex === pages.length - 1}
                  className="font-elite text-[10px] tracking-widest text-film-200 border border-film-500 px-5 py-2.5 hover:border-gold hover:text-gold transition-colors disabled:opacity-25 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  NEXT →
                </button>
              </div>
            )}
          </div>

        ) : (

          /* No pages */
          <div className="film-canvas flex flex-col items-center justify-center min-h-[520px] text-film-300">
            <svg width="44" height="44" viewBox="0 0 44 44" fill="none"
              stroke="currentColor" strokeWidth="1.3" className="opacity-25 mb-4">
              <rect x="3" y="3" width="38" height="38" rx="2" />
            </svg>
            <p className="font-elite text-[10px] tracking-widest opacity-40 mb-6">NO PAGES</p>
            {editMode && (
              <button
                onClick={addPage}
                className="font-elite text-[10px] tracking-widest font-bold bg-gold text-film-900 px-6 py-2.5 hover:bg-gold-light transition-colors"
              >
                + ADD PAGE
              </button>
            )}
          </div>

        )}
      </main>
    </div>
  );
}
