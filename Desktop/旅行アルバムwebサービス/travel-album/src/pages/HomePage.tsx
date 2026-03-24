import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Album, TemplateType } from '../types';
import { getAllAlbums, saveAlbum, deleteAlbum, savePage, saveImage, getImage } from '../db';
import { nanoid } from '../utils/nanoid';

// ── Shared UI ──────────────────────────────────────────────────────────────

function SprocketStrip() {
  return (
    <div className="h-[18px] bg-film-900 flex items-center gap-[8px] px-3 overflow-hidden">
      {Array.from({ length: 80 }).map((_, i) => (
        <div key={i} className="flex-shrink-0 w-[13px] h-[9px] rounded-[2px] bg-film-800" />
      ))}
    </div>
  );
}

const FilmIcon = () => (
  <svg width="30" height="22" viewBox="0 0 30 22" fill="none" stroke="currentColor" strokeWidth="1.4">
    <rect x="1" y="1" width="28" height="20" rx="1" />
    <rect x="1" y="1" width="5" height="20" fill="currentColor" fillOpacity="0.25" stroke="none" />
    <rect x="24" y="1" width="5" height="20" fill="currentColor" fillOpacity="0.25" stroke="none" />
    {[3, 7, 11, 15, 19].map(y => (
      <g key={y}>
        <rect x="2"  y={y} width="3" height="1.8" rx="0.4" fill="currentColor" stroke="none" />
        <rect x="25" y={y} width="3" height="1.8" rx="0.4" fill="currentColor" stroke="none" />
      </g>
    ))}
    <rect x="7" y="4" width="16" height="14" rx="1" strokeWidth="1" />
  </svg>
);

// ── Album Card (Polaroid style) ────────────────────────────────────────────

const TILTS = [-2.2, 1.1, -1.0, 2.0, -1.6, 0.8, 0.5, -1.8];

function AlbumCard({
  album, index, onDelete, onClick,
}: {
  album: Album; index: number; onDelete: () => void; onClick: () => void;
}) {
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const tilt = TILTS[index % TILTS.length];
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (album.coverImageId) {
      getImage(album.coverImageId).then(img => {
        if (img) setCoverUrl(URL.createObjectURL(img.data));
      });
    }
    return () => { if (coverUrl) URL.revokeObjectURL(coverUrl); };
  }, [album.coverImageId]);

  const templateLabel =
    album.template === 'free' ? 'FREE' :
    album.template === 'daily' ? 'DAILY' : 'SCROLL';

  return (
    <div
      ref={cardRef}
      onClick={onClick}
      style={{
        transform: `rotate(${tilt}deg)`,
        transition: 'transform 0.35s cubic-bezier(.23,1.56,.32,1), box-shadow 0.35s ease',
      }}
      onMouseEnter={() => {
        if (cardRef.current) {
          cardRef.current.style.transform = 'rotate(0deg) scale(1.04)';
          cardRef.current.style.boxShadow = '0 22px 48px rgba(0,0,0,0.75), 0 8px 18px rgba(0,0,0,0.45)';
          cardRef.current.style.zIndex = '10';
        }
      }}
      onMouseLeave={() => {
        if (cardRef.current) {
          cardRef.current.style.transform = `rotate(${tilt}deg) scale(1)`;
          cardRef.current.style.boxShadow = '';
          cardRef.current.style.zIndex = '';
        }
      }}
      className="polaroid cursor-pointer group relative"
    >
      {/* ── Photo area ── */}
      <div className="p-3 pb-1">
        <div className="relative overflow-hidden bg-paper-300" style={{ paddingTop: '72%' }}>
          <div className="absolute inset-0">
            {coverUrl ? (
              <img
                src={coverUrl}
                alt={album.title}
                className="w-full h-full object-cover photo-film"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-paper-300">
                <svg width="36" height="36" viewBox="0 0 36 36" fill="none"
                  className="text-paper-500 opacity-50">
                  <rect x="2" y="9" width="32" height="23" rx="2.5"
                    stroke="currentColor" strokeWidth="1.4" />
                  <circle cx="18" cy="20.5" r="6.5"
                    stroke="currentColor" strokeWidth="1.4" />
                  <circle cx="18" cy="20.5" r="3"
                    stroke="currentColor" strokeWidth="1.4" />
                  <path d="M13 9V6.5a1.5 1.5 0 011.5-1.5h7A1.5 1.5 0 0123 6.5V9"
                    stroke="currentColor" strokeWidth="1.4" />
                  <circle cx="29" cy="14" r="1.5" fill="currentColor" />
                </svg>
              </div>
            )}
          </div>
          {/* Subtle grain overlay on photo */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='150' height='150'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='150' height='150' filter='url(%23n)'/%3E%3C/svg%3E")`,
              opacity: 0.05,
              mixBlendMode: 'multiply',
            }}
          />
        </div>
      </div>

      {/* ── Caption area ── */}
      <div className="px-4 pt-2 pb-5">
        <div className="font-elite text-[9px] text-copper tracking-[0.28em] mb-1">
          {templateLabel}
        </div>
        <h3 className="font-serif text-film-900 text-xl leading-snug truncate">
          {album.title}
        </h3>
        <p className="font-elite text-film-300 text-[9px] mt-1.5 tracking-[0.18em]">
          {album.startDate.replace(/-/g, '.')} — {album.endDate.replace(/-/g, '.')}
        </p>
      </div>

      {/* ── Delete button ── */}
      <button
        onClick={e => { e.stopPropagation(); onDelete(); }}
        className="absolute top-4 right-4 bg-film-900/75 text-paper-200 w-6 h-6 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-[11px] hover:bg-red-900/80"
      >
        ✕
      </button>
    </div>
  );
}

// ── Create Album Modal ─────────────────────────────────────────────────────

type FormStep = 'info' | 'template';

function CreateAlbumModal({
  onClose, onCreated,
}: {
  onClose: () => void; onCreated: () => void;
}) {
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
      await saveImage({
        id: coverImageId, name: coverFile.name, data: coverFile,
        uploadedAt: new Date().toISOString(),
      });
    }
    const album: Album = {
      id: albumId, title, startDate, endDate, coverImageId, template,
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    };
    await saveAlbum(album);
    if (template === 'free') {
      await savePage({ id: nanoid(), albumId, order: 0, name: 'Page 1' });
    } else if (template === 'daily') {
      const start = new Date(startDate);
      const end = new Date(endDate);
      let i = 0;
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1), i++) {
        const dateStr = `${d.getMonth() + 1}/${d.getDate()}`;
        await savePage({ id: nanoid(), albumId, order: i, name: dateStr });
      }
    }
    onCreated();
    onClose();
  };

  const templates = [
    { value: 'free'   as TemplateType, label: 'FREE STYLE',  sub: 'ページ数・内容を完全に自由に構成' },
    { value: 'daily'  as TemplateType, label: 'DAY BY DAY',  sub: '旅行日数分のページを自動生成'     },
    { value: 'scroll' as TemplateType, label: 'SCROLL LOG',  sub: '縦スクロールで続く日記スタイル'   },
  ];

  const inputCls =
    'w-full bg-film-600 border border-film-400 text-paper-100 placeholder-film-300 ' +
    'px-3 py-2.5 focus:outline-none focus:border-gold transition-colors rounded-none text-sm';

  return (
    <div className="fixed inset-0 bg-film-900/88 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-film-700 border border-film-500 w-full max-w-md shadow-2xl">

        {/* Gold accent line */}
        <div className="h-[2px] bg-gradient-to-r from-gold via-gold-light to-transparent" />

        <div className="p-6">
          <div className="font-elite text-gold text-[10px] tracking-[0.32em] mb-1">
            {step === 'info' ? 'STEP 01 — INFO' : 'STEP 02 — TEMPLATE'}
          </div>
          <h2 className="font-serif text-paper-100 text-[1.6rem] leading-tight mb-5">
            {step === 'info' ? '新しいアルバム' : 'テンプレートを選択'}
          </h2>

          {step === 'info' ? (
            <div className="space-y-4">
              <div>
                <label className="block font-elite text-film-100 text-[10px] tracking-widest mb-1.5">
                  TITLE
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="例：沖縄旅行 2025"
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-elite text-film-100 text-[10px] tracking-widest mb-1.5">
                    FROM
                  </label>
                  <input type="date" value={startDate}
                    onChange={e => setStartDate(e.target.value)}
                    className={inputCls} />
                </div>
                <div>
                  <label className="block font-elite text-film-100 text-[10px] tracking-widest mb-1.5">
                    TO
                  </label>
                  <input type="date" value={endDate}
                    onChange={e => setEndDate(e.target.value)}
                    className={inputCls} />
                </div>
              </div>
              <div>
                <label className="block font-elite text-film-100 text-[10px] tracking-widest mb-1.5">
                  COVER PHOTO
                </label>
                <div
                  onClick={() => fileRef.current?.click()}
                  className="border border-dashed border-film-400 p-5 text-center cursor-pointer hover:border-gold transition-colors"
                >
                  {coverPreview ? (
                    <img
                      src={coverPreview}
                      alt="preview"
                      className="h-28 mx-auto object-cover photo-film"
                    />
                  ) : (
                    <div className="text-film-300">
                      <svg width="28" height="28" viewBox="0 0 28 28" fill="none"
                        className="mx-auto mb-2 opacity-60" stroke="currentColor" strokeWidth="1.3">
                        <rect x="1" y="6" width="26" height="19" rx="2" />
                        <circle cx="14" cy="15" r="4.5" />
                        <path d="M10 6V4.5A1.5 1.5 0 0111.5 3h5A1.5 1.5 0 0118 4.5V6" />
                      </svg>
                      <div className="font-elite text-[10px] tracking-widest">
                        CLICK TO SELECT
                      </div>
                    </div>
                  )}
                </div>
                <input
                  ref={fileRef} type="file" accept="image/*"
                  onChange={handleCoverChange} className="hidden"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {templates.map(t => (
                <div
                  key={t.value}
                  onClick={() => setTemplate(t.value)}
                  className={`border p-4 cursor-pointer transition-all ${
                    template === t.value
                      ? 'border-gold bg-film-600'
                      : 'border-film-400 hover:border-film-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className={`font-elite text-[11px] tracking-widest ${
                        template === t.value ? 'text-gold' : 'text-paper-200'
                      }`}>
                        {t.label}
                      </div>
                      <div className="text-film-100 text-xs mt-1">{t.sub}</div>
                    </div>
                    {template === t.value && (
                      <div className="w-2 h-2 rounded-full bg-gold flex-shrink-0" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-film-500 px-6 py-4 flex justify-between items-center">
          <button
            onClick={onClose}
            className="font-elite text-film-200 text-[10px] tracking-widest hover:text-paper-100 transition-colors"
          >
            CANCEL
          </button>
          <div className="flex gap-3 items-center">
            {step === 'template' && (
              <button
                onClick={() => setStep('info')}
                className="font-elite text-[10px] tracking-widest text-film-100 border border-film-400 px-4 py-2 hover:border-film-100 transition-colors"
              >
                ← BACK
              </button>
            )}
            {step === 'info' ? (
              <button
                onClick={() => { if (title && startDate && endDate) setStep('template'); }}
                disabled={!title || !startDate || !endDate}
                className="font-elite text-[10px] tracking-widest font-bold bg-gold text-film-900 px-5 py-2 hover:bg-gold-light transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                NEXT →
              </button>
            ) : (
              <button
                onClick={handleCreate}
                className="font-elite text-[10px] tracking-widest font-bold bg-gold text-film-900 px-5 py-2 hover:bg-gold-light transition-colors"
              >
                CREATE
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Home Page ──────────────────────────────────────────────────────────────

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
    <div className="min-h-screen bg-film-800">

      {/* ── Header ── */}
      <header className="sticky top-0 z-20">
        <SprocketStrip />
        <div className="bg-film-900 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="text-gold opacity-90">
              <FilmIcon />
            </div>
            <div>
              <div className="font-elite text-gold text-[9px] tracking-[0.42em] opacity-80">
                TRAVEL
              </div>
              <h1 className="font-serif text-paper-100 text-[1.6rem] leading-none tracking-wide">
                Film Diary
              </h1>
            </div>
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="font-elite text-[10px] tracking-[0.22em] font-bold bg-gold hover:bg-gold-light text-film-900 px-5 py-2.5 transition-colors flex items-center gap-2 shadow-lg"
          >
            <span className="text-base leading-none font-sans">+</span>
            NEW ALBUM
          </button>
        </div>
        <SprocketStrip />
      </header>

      {/* ── Main ── */}
      <main className="max-w-7xl mx-auto px-6 py-12">

        {albums.length === 0 ? (

          /* ── Empty state ── */
          <div className="flex flex-col items-center justify-center py-32 select-none">
            {/* Film roll illustration */}
            <div className="text-film-400 mb-8 opacity-60">
              <svg width="88" height="88" viewBox="0 0 88 88" fill="none">
                <circle cx="44" cy="44" r="40" stroke="currentColor" strokeWidth="1.8" />
                <circle cx="44" cy="44" r="16" stroke="currentColor" strokeWidth="1.8" />
                <circle cx="44" cy="44" r="5"  fill="currentColor" />
                {[0, 51.4, 102.9, 154.3, 205.7, 257.1, 308.6].map(deg => {
                  const r = (deg * Math.PI) / 180;
                  return (
                    <line
                      key={deg}
                      x1={44 + 20 * Math.cos(r)} y1={44 + 20 * Math.sin(r)}
                      x2={44 + 34 * Math.cos(r)} y2={44 + 34 * Math.sin(r)}
                      stroke="currentColor" strokeWidth="2"
                    />
                  );
                })}
                {[0, 45, 90, 135, 180, 225, 270, 315].map(deg => {
                  const r = (deg * Math.PI) / 180;
                  return (
                    <circle
                      key={deg}
                      cx={44 + 36 * Math.cos(r)} cy={44 + 36 * Math.sin(r)}
                      r="3" fill="#1a1714" stroke="currentColor" strokeWidth="1"
                    />
                  );
                })}
              </svg>
            </div>
            <h2 className="font-serif text-paper-200 text-3xl mb-2 tracking-wide">
              No frames yet
            </h2>
            <p className="font-elite text-film-300 text-[10px] tracking-[0.32em] mb-10">
              LOAD FILM TO BEGIN YOUR STORY
            </p>
            <button
              onClick={() => setShowCreate(true)}
              className="font-elite text-[10px] tracking-[0.28em] font-bold bg-gold hover:bg-gold-light text-film-900 px-8 py-3.5 transition-colors shadow-lg"
            >
              CREATE FIRST ALBUM
            </button>
          </div>

        ) : (

          /* ── Album grid ── */
          <>
            <div className="flex items-end justify-between mb-12">
              <div>
                <div className="font-elite text-gold text-[9px] tracking-[0.38em] mb-1 opacity-80">
                  YOUR COLLECTION
                </div>
                <h2 className="font-serif text-paper-100 text-2xl tracking-wide">
                  {albums.length}&ensp;{albums.length === 1 ? 'Album' : 'Albums'}
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-10">
              {albums.map((album, idx) => (
                <AlbumCard
                  key={album.id}
                  album={album}
                  index={idx}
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
