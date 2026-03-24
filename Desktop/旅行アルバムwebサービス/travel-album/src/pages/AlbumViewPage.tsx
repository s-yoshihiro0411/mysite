import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { Album, Page, CanvasComponent } from '../types';
import { getAlbum, getPagesByAlbum, savePage, deletePage, savePages, getComponentsByPage } from '../db';
import { nanoid } from '../utils/nanoid';
import { renderComponentPreview as RenderComponentPreview } from '../components/canvas/ComponentPreview';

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
      id: nanoid(),
      albumId,
      order: pages.length,
      name: `ページ ${pages.length + 1}`,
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

  if (!album) return <div className="flex items-center justify-center h-screen">読み込み中...</div>;

  const isScroll = album.template === 'scroll';

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      {/* Header */}
      <header className="bg-white shadow-sm z-10">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/')}
              className="text-gray-500 hover:text-gray-700 p-1 rounded-lg hover:bg-gray-100"
            >
              ← 戻る
            </button>
            <div>
              <h1 className="font-bold text-gray-800">{album.title}</h1>
              <p className="text-xs text-gray-500">{album.startDate} 〜 {album.endDate}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {editMode ? (
              <>
                <button
                  onClick={handleDeletePage}
                  className="px-3 py-1.5 text-red-500 border border-red-300 rounded-lg text-sm hover:bg-red-50 transition-colors"
                >
                  このページを削除
                </button>
                {!isScroll && (
                  <button
                    onClick={addPage}
                    className="px-3 py-1.5 text-gray-600 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 transition-colors"
                  >
                    + ページ追加
                  </button>
                )}
                <button
                  onClick={() => currentPage && navigate(`/album/${albumId}/page/${currentPage.id}/edit`)}
                  className="px-4 py-1.5 bg-amber-500 text-white rounded-lg text-sm font-medium hover:bg-amber-600 transition-colors"
                >
                  ✏️ このページを編集
                </button>
                <button
                  onClick={() => setEditMode(false)}
                  className="px-4 py-1.5 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 transition-colors"
                >
                  編集完了
                </button>
              </>
            ) : (
              <button
                onClick={() => setEditMode(true)}
                className="px-4 py-1.5 bg-amber-500 text-white rounded-lg text-sm font-medium hover:bg-amber-600 transition-colors"
              >
                ✏️ 編集モード
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Page navigation tabs */}
      {!isScroll && pages.length > 0 && (
        <div className="bg-white border-b overflow-x-auto">
          <div className="max-w-6xl mx-auto px-4">
            <div className="flex gap-1 py-2">
              {pages.map((page, idx) => (
                <button
                  key={page.id}
                  onClick={() => setCurrentPageIndex(idx)}
                  className={`px-3 py-1 rounded-lg text-sm whitespace-nowrap transition-colors ${
                    idx === currentPageIndex
                      ? 'bg-amber-100 text-amber-700 font-medium'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {page.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main content */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-6">
        {isScroll ? (
          <div className="bg-white rounded-2xl shadow min-h-[600px] p-8">
            {editMode && (
              <div className="text-center text-gray-400 text-sm mb-4">スクロール型：縦に続くコンテンツ</div>
            )}
            <div className="text-center text-gray-300 text-6xl py-20">📜</div>
            {editMode && (
              <div className="text-center">
                <button
                  onClick={() => {
                    const pid = nanoid();
                    savePage({ id: pid, albumId: albumId!, order: 0, name: 'スクロールページ' }).then(() => {
                      navigate(`/album/${albumId}/page/${pid}/edit`);
                    });
                  }}
                  className="px-5 py-2 bg-amber-500 text-white rounded-lg hover:bg-amber-600 transition-colors"
                >
                  + コンテンツを追加
                </button>
              </div>
            )}
          </div>
        ) : currentPage ? (
          <div className="relative">
            {/* Page name edit */}
            {editMode && (
              <div className="mb-3 flex items-center gap-2">
                <span className="text-sm text-gray-500">ページ名：</span>
                <input
                  type="text"
                  value={currentPage.name}
                  onChange={e => handlePageNameChange(e.target.value)}
                  className="border border-gray-300 rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                />
              </div>
            )}

            {/* Canvas preview */}
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden" style={{ minHeight: 600, position: 'relative' }}>
              {components.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full min-h-[500px] text-gray-300">
                  <div className="text-6xl mb-4">📄</div>
                  <p className="text-lg">まだコンテンツがありません</p>
                  {editMode && (
                    <button
                      onClick={() => navigate(`/album/${albumId}/page/${currentPage.id}/edit`)}
                      className="mt-4 px-5 py-2 bg-amber-500 text-white rounded-lg hover:bg-amber-600 transition-colors text-sm"
                    >
                      ✏️ 編集する
                    </button>
                  )}
                </div>
              ) : (
                <div style={{ position: 'relative', width: '100%', minHeight: 600 }}>
                  {components.map(comp => (
                    <RenderComponentPreview key={comp.id} component={comp} />
                  ))}
                </div>
              )}
            </div>

            {/* Navigation arrows */}
            {!editMode && (
              <div className="flex justify-between items-center mt-4">
                <button
                  onClick={goPrev}
                  disabled={currentPageIndex === 0}
                  className="flex items-center gap-2 px-4 py-2 bg-white rounded-xl shadow text-gray-600 hover:bg-amber-50 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  ← 前のページ
                </button>
                <span className="text-sm text-gray-500">
                  {currentPageIndex + 1} / {pages.length}
                </span>
                <button
                  onClick={goNext}
                  disabled={currentPageIndex === pages.length - 1}
                  className="flex items-center gap-2 px-4 py-2 bg-white rounded-xl shadow text-gray-600 hover:bg-amber-50 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  次のページ →
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow flex flex-col items-center justify-center min-h-[500px] text-gray-300">
            <div className="text-6xl mb-4">📚</div>
            <p className="text-lg">ページがありません</p>
            {editMode && (
              <button
                onClick={addPage}
                className="mt-4 px-5 py-2 bg-amber-500 text-white rounded-lg hover:bg-amber-600 transition-colors"
              >
                + ページを追加
              </button>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
