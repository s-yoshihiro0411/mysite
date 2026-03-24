import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Album, TemplateType } from '../types';
import { getAllAlbums, saveAlbum, deleteAlbum, savePage, saveImage, getImage } from '../db';
import { nanoid } from '../utils/nanoid';

function AlbumCard({ album, onDelete, onClick }: { album: Album; onDelete: () => void; onClick: () => void }) {
  const [coverUrl, setCoverUrl] = useState<string | null>(null);

  useEffect(() => {
    if (album.coverImageId) {
      getImage(album.coverImageId).then(img => {
        if (img) setCoverUrl(URL.createObjectURL(img.data));
      });
    }
    return () => { if (coverUrl) URL.revokeObjectURL(coverUrl); };
  }, [album.coverImageId]);

  return (
    <div
      onClick={onClick}
      className="bg-white rounded-2xl shadow-md hover:shadow-xl transition-all cursor-pointer overflow-hidden group"
    >
      <div className="relative h-40 bg-gradient-to-br from-amber-100 to-orange-200">
        {coverUrl ? (
          <img src={coverUrl} alt="カバー" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-6xl">✈️</div>
        )}
        <button
          onClick={e => { e.stopPropagation(); onDelete(); }}
          className="absolute top-2 right-2 bg-white/80 text-red-500 rounded-full w-7 h-7 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-sm hover:bg-red-50"
        >✕</button>
      </div>
      <div className="p-4">
        <h3 className="font-bold text-gray-800 text-lg truncate">{album.title}</h3>
        <p className="text-sm text-gray-500 mt-1">
          {album.startDate} 〜 {album.endDate}
        </p>
        <span className="inline-block mt-2 text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
          {album.template === 'free' ? 'フリーページ型' : album.template === 'daily' ? '日程別ページ型' : 'スクロール型'}
        </span>
      </div>
    </div>
  );
}

type FormStep = 'info' | 'template';

function CreateAlbumModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [step, setStep] = useState<FormStep>('info');
  const [title, setTitle] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [template, setTemplate] = useState<TemplateType>('free');
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleCoverChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setCoverFile(file);
      setCoverPreview(URL.createObjectURL(file));
    }
  };

  const handleCreate = async () => {
    if (!title || !startDate || !endDate) return;
    const albumId = nanoid();
    let coverImageId: string | undefined;

    if (coverFile) {
      coverImageId = nanoid();
      await saveImage({ id: coverImageId, name: coverFile.name, data: coverFile, uploadedAt: new Date().toISOString() });
    }

    const album: Album = {
      id: albumId,
      title,
      startDate,
      endDate,
      coverImageId,
      template,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await saveAlbum(album);

    // Generate pages based on template
    if (template === 'free') {
      await savePage({ id: nanoid(), albumId, order: 0, name: 'ページ 1' });
    } else if (template === 'daily') {
      const start = new Date(startDate);
      const end = new Date(endDate);
      let i = 0;
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1), i++) {
        const dateStr = `${d.getMonth() + 1}月${d.getDate()}日`;
        await savePage({ id: nanoid(), albumId, order: i, name: dateStr });
      }
    }
    // scroll type has no pages

    onCreated();
    onClose();
  };

  const templates = [
    { value: 'free' as TemplateType, label: 'フリーページ型', icon: '📄', desc: 'ページ数・内容を完全に自由に構成' },
    { value: 'daily' as TemplateType, label: '日程別ページ型', icon: '📅', desc: '旅行期間の日数分のページを自動生成' },
    { value: 'scroll' as TemplateType, label: 'スクロール型', icon: '📜', desc: '縦スクロールで続く日記スタイル' },
  ];

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        <div className="p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-4">新しいアルバムを作成</h2>

          {step === 'info' ? (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">旅行タイトル *</label>
                <input
                  type="text"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="例：沖縄旅行 2025"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">開始日 *</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={e => setStartDate(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">終了日 *</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={e => setEndDate(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">カバー画像</label>
                <div
                  onClick={() => fileRef.current?.click()}
                  className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center cursor-pointer hover:border-amber-400 transition-colors"
                >
                  {coverPreview ? (
                    <img src={coverPreview} alt="preview" className="h-24 mx-auto object-cover rounded" />
                  ) : (
                    <div className="text-gray-400">
                      <div className="text-3xl mb-1">📷</div>
                      <div className="text-sm">クリックして画像を選択</div>
                    </div>
                  )}
                </div>
                <input ref={fileRef} type="file" accept="image/*" onChange={handleCoverChange} className="hidden" />
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-gray-600">ページ構成のテンプレートを選択してください</p>
              {templates.map(t => (
                <div
                  key={t.value}
                  onClick={() => setTemplate(t.value)}
                  className={`border-2 rounded-xl p-4 cursor-pointer transition-all ${
                    template === t.value ? 'border-amber-400 bg-amber-50' : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{t.icon}</span>
                    <div>
                      <div className="font-medium text-gray-800">{t.label}</div>
                      <div className="text-sm text-gray-500">{t.desc}</div>
                    </div>
                    {template === t.value && <span className="ml-auto text-amber-500">✓</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="border-t px-6 py-4 flex justify-between gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            キャンセル
          </button>
          <div className="flex gap-2">
            {step === 'template' && (
              <button
                onClick={() => setStep('info')}
                className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                戻る
              </button>
            )}
            {step === 'info' ? (
              <button
                onClick={() => { if (title && startDate && endDate) setStep('template'); }}
                disabled={!title || !startDate || !endDate}
                className="px-5 py-2 bg-amber-500 text-white rounded-lg hover:bg-amber-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                次へ
              </button>
            ) : (
              <button
                onClick={handleCreate}
                className="px-5 py-2 bg-amber-500 text-white rounded-lg hover:bg-amber-600 transition-colors"
              >
                作成する
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  const [albums, setAlbums] = useState<Album[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const navigate = useNavigate();

  const load = async () => {
    const data = await getAllAlbums();
    setAlbums(data);
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (album: Album) => {
    if (!confirm(`「${album.title}」を削除しますか？`)) return;
    await deleteAlbum(album.id);
    load();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-3xl">✈️</span>
            <div>
              <h1 className="text-xl font-bold text-gray-800">旅行アルバム</h1>
              <p className="text-xs text-gray-500">思い出を冊子に残そう</p>
            </div>
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-xl font-medium transition-colors shadow-sm"
          >
            <span className="text-lg">+</span>
            新しいアルバム
          </button>
        </div>
      </header>

      {/* Main */}
      <main className="max-w-6xl mx-auto px-4 py-8">
        {albums.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-7xl mb-4">📸</div>
            <h2 className="text-2xl font-bold text-gray-600 mb-2">アルバムがまだありません</h2>
            <p className="text-gray-400 mb-6">旅行の思い出を記録しましょう</p>
            <button
              onClick={() => setShowCreate(true)}
              className="bg-amber-500 hover:bg-amber-600 text-white px-6 py-3 rounded-xl font-medium transition-colors"
            >
              最初のアルバムを作成
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-gray-700">
                アルバム一覧 <span className="text-amber-500">({albums.length})</span>
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {albums.map(album => (
                <AlbumCard
                  key={album.id}
                  album={album}
                  onClick={() => navigate(`/album/${album.id}`)}
                  onDelete={() => handleDelete(album)}
                />
              ))}
            </div>
          </>
        )}
      </main>

      {showCreate && (
        <CreateAlbumModal onClose={() => setShowCreate(false)} onCreated={load} />
      )}
    </div>
  );
}
