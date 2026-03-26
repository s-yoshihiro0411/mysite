import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus, BookOpen, Grid, List, MoreHorizontal, Edit2, Copy, Trash2,
  Calendar, Image, Film, Pencil,
} from 'lucide-react';
import type { Album, MyTemplate } from '../types';
import {
  getAllAlbums, saveAlbum, deleteAlbum, duplicateAlbum,
  getAllTemplates, saveTemplate, deleteTemplate, savePage,
} from '../db';
import { nanoid } from '../utils/nanoid';
import { useToast } from '../components/ui/Toast';
import { Modal } from '../components/ui/Modal';
import { ContextMenu, type ContextMenuItem } from '../components/ui/ContextMenu';
import { DeleteConfirmModal } from '../components/ui/DeleteConfirmModal';

// ─── Cover gradients ───────────────────────────────────────────────────────
const GRADIENTS = [
  'linear-gradient(145deg,#8B7355,#3D2B1F)',
  'linear-gradient(145deg,#5C7A6E,#1F3830)',
  'linear-gradient(145deg,#9E7B4F,#4E3820)',
  'linear-gradient(145deg,#6A6058,#2E2A26)',
  'linear-gradient(145deg,#7B6E5A,#3A2E22)',
  'linear-gradient(145deg,#6B7B8A,#2A3A4A)',
];

// ─── Create Album Modal ────────────────────────────────────────────────────
interface CreateAlbumModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (album: Album) => void;
}

function CreateAlbumModal({ open, onClose, onCreated }: CreateAlbumModalProps) {
  const [title, setTitle] = useState('');
  const [destination, setDestination] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [memo, setMemo] = useState('');
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [titleError, setTitleError] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      setTitle(''); setDestination(''); setStartDate(''); setEndDate('');
      setMemo(''); setCoverFile(null); setCoverPreview(null); setTitleError(false);
    }
  }, [open]);

  const handleFile = (file: File) => {
    if (file.size > 10 * 1024 * 1024) { alert('画像は10MB以下にしてください'); return; }
    setCoverFile(file);
    const reader = new FileReader();
    reader.onload = e => setCoverPreview(e.target?.result as string);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async () => {
    if (!title.trim()) { setTitleError(true); return; }
    let coverImageId: string | undefined;
    if (coverFile) {
      coverImageId = nanoid();
      const { saveImage } = await import('../db');
      await saveImage({ id: coverImageId, name: coverFile.name, data: coverFile, uploadedAt: Date.now() });
    }
    const album: Album = {
      id: nanoid(), title: title.trim(),
      destination: destination.trim() || 'Unknown',
      startDate, endDate, coverImageId, memo,
      createdAt: Date.now(), updatedAt: Date.now(),
    };
    await saveAlbum(album);
    await savePage({ id: nanoid(), albumId: album.id, order: 0, name: 'Page 1' });
    onCreated(album);
    onClose();
  };

  const inp: React.CSSProperties = {
    width: '100%', padding: '10px 13px', background: '#FFFEFB',
    border: '1px solid #EDE8E0', borderRadius: 2,
    fontFamily: "'Lato', sans-serif", fontSize: 14, color: '#1C1A17', outline: 'none',
  };

  return (
    <Modal open={open} onClose={onClose} title="新しいアルバムを作成" width={600}>
      <div className="mb-5">
        <label className="block text-[9px] font-bold tracking-[.2em] text-[#B5651D] uppercase mb-2">カバー画像</label>
        <div
          className={`w-full h-[140px] border-[1.5px] border-dashed rounded flex flex-col items-center justify-center cursor-pointer transition-all relative overflow-hidden ${dragging ? 'border-[#B5651D] bg-[rgba(181,101,29,0.04)]' : 'border-[#D4B896] hover:border-[#B5651D]'}`}
          onClick={() => fileInputRef.current?.click()}
          onDragOver={e => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={e => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
        >
          {coverPreview
            ? <img src={coverPreview} className="absolute inset-0 w-full h-full object-cover" alt="" />
            : (
              <div className="flex flex-col items-center gap-2 text-[#A89E94]">
                <div className="w-9 h-9 rounded-full bg-[#EDE8E0] flex items-center justify-center"><Image size={16} /></div>
                <span className="text-[13px]">クリックまたはドラッグ&amp;ドロップ</span>
                <span className="text-[11px]">JPG / PNG / HEIC・最大10MB</span>
              </div>
            )}
          <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
        </div>
      </div>

      <div className="mb-4">
        <label className="block text-[9px] font-bold tracking-[.2em] text-[#B5651D] uppercase mb-2">アルバムタイトル *</label>
        <input
          style={{ ...inp, borderColor: titleError ? '#C0392B' : '#EDE8E0', fontFamily: "'Playfair Display', serif", fontSize: 15 }}
          placeholder="旅のタイトルを入力…"
          value={title}
          onChange={e => { setTitle(e.target.value); setTitleError(false); }}
        />
        {titleError && <p className="text-[11px] text-red-500 mt-1">タイトルは必須です</p>}
      </div>

      <div className="flex gap-3 mb-4">
        <div className="flex-1">
          <label className="block text-[10px] tracking-[.1em] text-[#7A7065] uppercase mb-1">出発日</label>
          <input type="date" style={inp} value={startDate} onChange={e => setStartDate(e.target.value)} />
        </div>
        <div className="flex-1">
          <label className="block text-[10px] tracking-[.1em] text-[#7A7065] uppercase mb-1">帰着日</label>
          <input type="date" style={inp} value={endDate} onChange={e => setEndDate(e.target.value)} />
        </div>
      </div>

      <div className="mb-4">
        <label className="block text-[10px] tracking-[.1em] text-[#7A7065] uppercase mb-1">旅行先</label>
        <input style={inp} placeholder="Tokyo, Japan" value={destination} onChange={e => setDestination(e.target.value)} />
      </div>

      <div className="mb-5">
        <label className="block text-[10px] tracking-[.1em] text-[#7A7065] uppercase mb-1">メモ</label>
        <textarea
          style={{ ...inp, height: 64, resize: 'none', fontFamily: "'Noto Serif JP', serif" } as React.CSSProperties}
          placeholder="旅の概要や一言メモ…"
          value={memo}
          onChange={e => setMemo(e.target.value)}
        />
      </div>

      <div className="flex justify-end gap-2.5">
        <button onClick={onClose} className="px-3.5 py-1.5 border border-[rgba(200,169,126,0.28)] rounded text-[12px] text-[#D4B896] hover:border-[#C8A97E] transition-all" style={{ fontFamily: "'Lato', sans-serif" }}>
          キャンセル
        </button>
        <button onClick={handleSubmit} className="inline-flex items-center gap-2 px-4 py-1.5 bg-[#B5651D] rounded text-[12px] font-bold text-white tracking-wider hover:bg-[#C97A2F] hover:-translate-y-px transition-all" style={{ fontFamily: "'Lato', sans-serif" }}>
          <Plus size={13} />アルバムを作成
        </button>
      </div>
    </Modal>
  );
}

// ─── Album Card ────────────────────────────────────────────────────────────
const TILTS = [-2.2, 1.1, -1.0, 2.0, -1.6, 0.8];

function AlbumCard({ album, index, onEdit, onDuplicate, onDelete }: {
  album: Album; index: number;
  onEdit: () => void; onDuplicate: () => void; onDelete: () => void;
}) {
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [ctx, setCtx] = useState<{ x: number; y: number } | null>(null);
  const tilt = TILTS[index % TILTS.length];

  useEffect(() => {
    if (!album.coverImageId) return;
    let url: string;
    import('../db').then(({ getImage }) => getImage(album.coverImageId!)).then(img => {
      if (img) { url = URL.createObjectURL(img.data); setCoverUrl(url); }
    });
    return () => { if (url) URL.revokeObjectURL(url); };
  }, [album.coverImageId]);

  const menuItems: ContextMenuItem[] = [
    { label: '開いて編集', icon: <Edit2 size={13} />, onClick: onEdit },
    { label: '複製', icon: <Copy size={13} />, onClick: onDuplicate },
    { separator: true },
    { label: '削除', icon: <Trash2 size={13} />, danger: true, onClick: onDelete },
  ];

  const grad = GRADIENTS[index % GRADIENTS.length];
  const fmt = (d: string) => d ? d.replace(/-/g, '.') : '';

  return (
    <>
      <div
        className="group bg-[#FFFEFB] border border-[#EDE8E0] rounded overflow-hidden cursor-pointer transition-all duration-300 shadow-card hover:-translate-y-1.5 hover:shadow-card-h hover:border-[#D4B896]"
        style={{ transform: `rotate(${tilt}deg)` }}
        onClick={onEdit}
        onContextMenu={e => { e.preventDefault(); e.stopPropagation(); setCtx({ x: e.clientX, y: e.clientY }); }}
      >
        <div className="h-[180px] relative overflow-hidden">
          <div className="w-full h-full transition-transform duration-400 group-hover:scale-[1.04]" style={{ background: coverUrl ? undefined : grad }}>
            {coverUrl && <img src={coverUrl} className="w-full h-full object-cover" alt="" />}
          </div>
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[rgba(28,26,23,0.55)]" />
          {album.destination && (
            <div className="absolute top-2.5 right-2.5 bg-[rgba(28,26,23,0.62)] text-[rgba(212,184,150,0.88)] border border-[rgba(212,184,150,0.18)] text-[9px] tracking-[.13em] px-2 py-[3px] rounded-sm uppercase">
              {album.destination}
            </div>
          )}
          <div className="absolute bottom-2 left-3 flex items-center gap-1.5 text-[rgba(255,255,255,0.62)] text-[10px]">
            <BookOpen size={11} />
          </div>
        </div>
        <div className="px-3.5 py-3">
          <h3 className="text-[14px] font-semibold text-[#3D2B1F] leading-snug mb-1 truncate" style={{ fontFamily: "'Playfair Display', serif" }}>
            {album.title}
          </h3>
          {(album.startDate || album.endDate) && (
            <div className="flex items-center gap-1.5 text-[11px] text-[#7A7065] tracking-wide mb-3">
              <Calendar size={11} />
              <span>{fmt(album.startDate)}{album.startDate && album.endDate ? ' — ' : ''}{fmt(album.endDate)}</span>
            </div>
          )}
          <div className="flex items-center justify-between">
            {album.destination && (
              <span className="text-[9px] tracking-[.1em] text-[#B5651D] border border-[rgba(181,101,29,0.26)] px-2 py-[2px] rounded-sm uppercase">
                {album.destination}
              </span>
            )}
            <div className="flex gap-1.5 ml-auto">
              <button onClick={e => { e.stopPropagation(); onEdit(); }} className="w-7 h-7 bg-[#EDE8E0] rounded flex items-center justify-center text-[#7A7065] hover:bg-[#D4B896] hover:text-[#3D2B1F] transition-all">
                <Edit2 size={13} />
              </button>
              <button onClick={e => { e.stopPropagation(); setCtx({ x: e.clientX, y: e.clientY }); }} className="w-7 h-7 bg-[#EDE8E0] rounded flex items-center justify-center text-[#7A7065] hover:bg-[#D4B896] hover:text-[#3D2B1F] transition-all">
                <MoreHorizontal size={13} />
              </button>
            </div>
          </div>
        </div>
      </div>
      <ContextMenu open={!!ctx} x={ctx?.x ?? 0} y={ctx?.y ?? 0} items={menuItems} onClose={() => setCtx(null)} />
    </>
  );
}

// ─── Template Card ─────────────────────────────────────────────────────────
function TemplateCard({ template, onEdit, onDelete, onRename }: {
  template: MyTemplate;
  onEdit: () => void; onDelete: () => void; onRename: (name: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(template.name);
  const inputRef = useRef<HTMLInputElement>(null);

  const confirm = () => {
    setEditing(false);
    if (name.trim()) onRename(name.trim());
    else setName(template.name);
  };

  useEffect(() => { if (editing) inputRef.current?.focus(); }, [editing]);

  return (
    <div className="bg-[#FFFEFB] border border-[#EDE8E0] rounded overflow-hidden cursor-pointer transition-all hover:-translate-y-1 hover:shadow-card-h hover:border-[#D4B896]">
      <div className="h-[148px] bg-[#EDE8E0] flex items-center justify-center overflow-hidden">
        <div className="flex items-center justify-center w-full h-full text-[#A89E94]">
          <Film size={28} className="opacity-40" />
        </div>
      </div>
      <div className="px-3.5 pb-3 pt-3">
        <div className="flex items-center gap-2 mb-1">
          <span className="flex-shrink-0 text-[9px] bg-[rgba(181,101,29,0.15)] text-[#B5651D] border border-[rgba(181,101,29,0.25)] px-2 py-[1px] rounded-sm tracking-wider">MY</span>
          {editing
            ? <input ref={inputRef} className="flex-1 px-1.5 py-0.5 border border-[#B5651D] rounded text-[13px] text-[#3D2B1F] outline-none bg-white" style={{ fontFamily: "'Noto Serif JP', serif" }} value={name} onChange={e => setName(e.target.value)} onBlur={confirm} onKeyDown={e => { if (e.key === 'Enter') confirm(); }} />
            : <span className="text-[13px] text-[#3D2B1F] font-medium truncate" style={{ fontFamily: "'Noto Serif JP', serif" }}>{template.name}</span>
          }
        </div>
        {template.memo && <p className="text-[10px] text-[#A89E94] mb-2 truncate">{template.memo}</p>}
        <div className="flex items-center gap-1.5 mt-2">
          <button onClick={onEdit} className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 bg-[#EDE8E0] rounded text-[11px] text-[#7A7065] hover:bg-[#D4B896] hover:text-[#3D2B1F] transition-all">
            <Edit2 size={11} />編集
          </button>
          <button onClick={() => setEditing(true)} className="w-7 h-7 bg-[#EDE8E0] rounded flex items-center justify-center text-[#7A7065] hover:bg-[#D4B896] hover:text-[#3D2B1F] transition-all">
            <Pencil size={11} />
          </button>
          <button onClick={onDelete} className="w-7 h-7 bg-[#EDE8E0] rounded flex items-center justify-center text-[#7A7065] hover:bg-red-100 hover:text-red-600 transition-all">
            <Trash2 size={11} />
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Home Page ─────────────────────────────────────────────────────────────
export default function HomePage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [tab, setTab] = useState<'albums' | 'templates'>('albums');
  const [albums, setAlbums] = useState<Album[]>([]);
  const [templates, setTemplates] = useState<MyTemplate[]>([]);
  const [listView, setListView] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'album' | 'template'; id: string; name: string } | null>(null);

  const loadAlbums = useCallback(async () => setAlbums(await getAllAlbums()), []);
  const loadTemplates = useCallback(async () => setTemplates(await getAllTemplates()), []);

  useEffect(() => { loadAlbums(); loadTemplates(); }, [loadAlbums, loadTemplates]);

  const handleCreated = (album: Album) => {
    showToast(`「${album.title}」を作成しました`);
    navigate(`/album/${album.id}/edit`);
  };

  const handleDuplicate = async (album: Album) => {
    const copy = await duplicateAlbum(album.id);
    if (copy) { await loadAlbums(); showToast(`「${copy.title}」を複製しました`); }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    if (deleteTarget.type === 'album') {
      await deleteAlbum(deleteTarget.id);
      await loadAlbums();
    } else {
      await deleteTemplate(deleteTarget.id);
      await loadTemplates();
    }
    showToast(`「${deleteTarget.name}」を削除しました`);
    setDeleteTarget(null);
  };

  const handleRenameTemplate = async (t: MyTemplate, name: string) => {
    await saveTemplate({ ...t, name, updatedAt: Date.now() });
    await loadTemplates();
    showToast('テンプレート名を変更しました');
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2]">
      {/* Header */}
      <header className="bg-[#3D2B1F] px-11 h-16 flex items-center justify-between border-b border-[rgba(200,169,126,0.14)]">
        <div className="flex items-center gap-3">
          <div className="w-[34px] h-[34px] rounded bg-gradient-to-br from-[#B5651D] to-[#8B4513] flex items-center justify-center">
            <Film size={16} className="text-white" />
          </div>
          <div>
            <div className="text-[18px] font-semibold text-[#F5EFE6] tracking-[.02em]" style={{ fontFamily: "'Playfair Display', serif" }}>旅行アルバム</div>
            <div className="text-[10px] tracking-[.13em] text-[rgba(212,184,150,0.55)] uppercase">Travel Album</div>
          </div>
        </div>
        {tab === 'albums' ? (
          <button onClick={() => setCreateOpen(true)} className="inline-flex items-center gap-2 px-4 py-2 bg-[#B5651D] rounded text-[12px] font-bold text-white tracking-wider hover:bg-[#C97A2F] hover:-translate-y-px hover:shadow-[0_4px_16px_rgba(181,101,29,0.35)] transition-all" style={{ fontFamily: "'Lato', sans-serif" }}>
            <Plus size={13} />新しいアルバム
          </button>
        ) : (
          <button onClick={() => navigate('/editor/template/new')} className="inline-flex items-center gap-2 px-3.5 py-1.5 border border-[rgba(200,169,126,0.28)] rounded text-[12px] text-[#D4B896] hover:border-[#C8A97E] transition-all" style={{ fontFamily: "'Lato', sans-serif" }}>
            <Plus size={13} />新しいテンプレート
          </button>
        )}
      </header>

      {/* Tabs */}
      <div className="flex gap-0 px-11 border-b border-[#EDE8E0] bg-[#FAF7F2]">
        {(['albums', 'templates'] as const).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{
              fontFamily: "'Lato', sans-serif", background: 'none', border: 'none',
              borderBottom: tab === t ? '2px solid #B5651D' : '2px solid transparent',
              cursor: 'pointer', position: 'relative', top: 1,
            }}
            className={`inline-flex items-center gap-2 h-[46px] px-4 text-[12px] tracking-[.06em] transition-all ${tab === t ? 'text-[#B5651D]' : 'text-[#7A7065] hover:text-[#3D2B1F]'}`}
          >
            {t === 'albums'
              ? <><BookOpen size={14} />アルバム<Badge count={albums.length} active={tab === t} /></>
              : <><Film size={14} />マイテンプレート<Badge count={templates.length} active={tab === t} /></>
            }
          </button>
        ))}
      </div>

      {/* Albums tab */}
      {tab === 'albums' && (
        <>
          <div className="px-11 py-4 flex items-center justify-between border-b border-[#EDE8E0]">
            <h2 className="text-[23px] text-[#3D2B1F]" style={{ fontFamily: "'Playfair Display', serif", fontWeight: 400 }}>
              My <em className="italic text-[#B5651D]">Albums</em>
            </h2>
            <div className="flex items-center gap-2">
              <button onClick={() => setListView(false)} className={`w-8 h-8 border rounded flex items-center justify-center transition-all ${!listView ? 'bg-[#EDE8E0] border-[#D4B896] text-[#3D2B1F]' : 'bg-white border-[#EDE8E0] text-[#7A7065] hover:border-[#C8A97E]'}`}><Grid size={14} /></button>
              <button onClick={() => setListView(true)} className={`w-8 h-8 border rounded flex items-center justify-center transition-all ${listView ? 'bg-[#EDE8E0] border-[#D4B896] text-[#3D2B1F]' : 'bg-white border-[#EDE8E0] text-[#7A7065] hover:border-[#C8A97E]'}`}><List size={14} /></button>
            </div>
          </div>
          <div className="px-11 pb-16">
            {albums.length === 0
              ? (
                <div className="flex flex-col items-center gap-3.5 py-20 text-[#7A7065]">
                  <div className="w-16 h-16 rounded-full bg-[#EDE8E0] flex items-center justify-center text-[#C8A97E] mb-1"><BookOpen size={28} /></div>
                  <h3 className="text-[18px] text-[#3D2B1F]" style={{ fontFamily: "'Playfair Display', serif" }}>まだアルバムがありません</h3>
                  <p className="text-[13px] text-center leading-relaxed">「新しいアルバム」ボタンから<br />旅の思い出を記録しましょう</p>
                  <button onClick={() => setCreateOpen(true)} className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 bg-[#B5651D] rounded text-[12px] font-bold text-white hover:bg-[#C97A2F] transition-all" style={{ fontFamily: "'Lato', sans-serif" }}>
                    <Plus size={13} />最初のアルバムを作成
                  </button>
                </div>
              )
              : (
                <div className={`grid gap-6 pt-6 ${listView ? 'grid-cols-1' : 'grid-cols-4'}`}>
                  {albums.map((album, i) => (
                    <AlbumCard
                      key={album.id} album={album} index={i}
                      onEdit={() => navigate(`/album/${album.id}/edit`)}
                      onDuplicate={() => handleDuplicate(album)}
                      onDelete={() => setDeleteTarget({ type: 'album', id: album.id, name: album.title })}
                    />
                  ))}
                </div>
              )
            }
          </div>
        </>
      )}

      {/* Templates tab */}
      {tab === 'templates' && (
        <div className="px-11 pb-16">
          {templates.length === 0
            ? (
              <div className="flex flex-col items-center gap-3.5 py-20 text-[#7A7065]">
                <div className="w-16 h-16 rounded-full bg-[#EDE8E0] flex items-center justify-center text-[#C8A97E] mb-1"><Film size={28} /></div>
                <h3 className="text-[18px] text-[#3D2B1F]" style={{ fontFamily: "'Playfair Display', serif" }}>テンプレートがありません</h3>
                <p className="text-[13px] text-center leading-relaxed">よく使うレイアウトをテンプレートとして保存できます</p>
                <button onClick={() => navigate('/editor/template/new')} className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 border border-[rgba(200,169,126,0.28)] rounded text-[12px] text-[#D4B896] hover:border-[#C8A97E] transition-all" style={{ fontFamily: "'Lato', sans-serif" }}>
                  <Plus size={13} />テンプレートを作成
                </button>
              </div>
            )
            : (
              <div className="grid grid-cols-4 gap-6 pt-6">
                {templates.map((t) => (
                  <TemplateCard
                    key={t.id} template={t}
                    onEdit={() => navigate(`/editor/template/${t.id}`)}
                    onDelete={() => setDeleteTarget({ type: 'template', id: t.id, name: t.name })}
                    onRename={name => handleRenameTemplate(t, name)}
                  />
                ))}
                <button onClick={() => navigate('/editor/template/new')} className="border-[1.5px] border-dashed border-[#D4B896] rounded flex flex-col items-center justify-center gap-2.5 text-[#A89E94] min-h-[240px] hover:border-[#B5651D] hover:text-[#B5651D] transition-all mt-6">
                  <div className="w-12 h-12 rounded-full bg-[#EDE8E0] flex items-center justify-center"><Plus size={20} /></div>
                  <span className="text-[12px] tracking-wider text-center leading-snug" style={{ fontFamily: "'Lato', sans-serif" }}>新しいテンプレートを作成</span>
                </button>
              </div>
            )
          }
        </div>
      )}

      <CreateAlbumModal open={createOpen} onClose={() => setCreateOpen(false)} onCreated={handleCreated} />

      <DeleteConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title={`${deleteTarget?.type === 'album' ? 'アルバム' : 'テンプレート'}を削除`}
        description={`「${deleteTarget?.name}」を削除しますか？この操作は取り消せません。`}
      />
    </div>
  );
}

function Badge({ count, active }: { count: number; active: boolean }) {
  return (
    <span className={`text-[10px] px-1.5 py-[1px] rounded-full border ml-1 ${active ? 'bg-[rgba(181,101,29,0.15)] text-[#B5651D] border-[rgba(181,101,29,0.25)]' : 'bg-[#EDE8E0] text-[#7A7065] border-[#D4B896]'}`}>
      {count}
    </span>
  );
}
