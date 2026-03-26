import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { X, Film, Grid, AlignJustify, LayoutGrid, BookOpen, Star, FileImage, Layers } from 'lucide-react';
import type { BaseTemplateId, MyTemplate, Page, CanvasComponent } from '../types';
import { getAllTemplates, savePage, saveComponents } from '../db';
import { nanoid } from '../utils/nanoid';
import { useToast } from '../components/ui/Toast';

// ─── Template definitions ──────────────────────────────────────────────────
interface TemplateDef {
  id: BaseTemplateId;
  name: string;
  category: 'photo' | 'photo-text' | 'travel' | 'cover' | 'free';
  preview: React.CSSProperties;
  description: string;
}

const TEMPLATES: TemplateDef[] = [
  { id: 'full1', name: '写真1枚（全面）', category: 'photo', description: '全面写真＋左上タイトル', preview: { background: 'linear-gradient(145deg,#8B7355,#3D2B1F)' } },
  { id: '2h', name: '写真2枚（横）', category: 'photo', description: '左右2分割', preview: { background: 'linear-gradient(135deg,#5C7A6E 50%,#3D2B1F 50%)' } },
  { id: '2v', name: '写真2枚（縦）', category: 'photo', description: '上下2分割', preview: { background: 'linear-gradient(180deg,#8B7355 50%,#3D2B1F 50%)' } },
  { id: '3x', name: '写真3枚（1大+2小）', category: 'photo', description: '左大1＋右小2', preview: { background: 'linear-gradient(135deg,#9E7B4F,#4E3820)' } },
  { id: '4g', name: '写真4枚（2×2）', category: 'photo', description: '2列2行グリッド', preview: { background: 'linear-gradient(145deg,#6A6058,#2E2A26)' } },
  { id: '6g', name: '写真6枚（3×2）', category: 'photo', description: '3列2行グリッド', preview: { background: 'linear-gradient(145deg,#7B6E5A,#3A2E22)' } },
  { id: 'coll', name: 'コラージュ', category: 'photo', description: '3枚を傾けて配置', preview: { background: 'linear-gradient(145deg,#9B8A70,#6B5040)' } },
  { id: 'lr', name: '写真左＋テキスト右', category: 'photo-text', description: 'フィルムフレーム写真＋テキスト', preview: { background: 'linear-gradient(90deg,#5C7A6E 50%,#FAF7F2 50%)', border: '1px solid #EDE8E0' } },
  { id: 'itin', name: '旅程表', category: 'travel', description: '5行タイムラインレイアウト', preview: { background: '#FAF7F2', border: '1px solid #EDE8E0' } },
  { id: 'sched', name: '日程表', category: 'travel', description: '6行デイスケジュール', preview: { background: '#FAF7F2', border: '1px solid #EDE8E0' } },
  { id: 'cost', name: '費用まとめ', category: 'travel', description: '5項目＋合計行', preview: { background: '#FAF7F2', border: '1px solid #EDE8E0' } },
  { id: 'cover', name: 'アルバム表紙', category: 'cover', description: '写真＋タイトル＋期間', preview: { background: 'linear-gradient(145deg,#3D2B1F,#1C1A17)' } },
  { id: 'sum', name: '旅行サマリー', category: 'cover', description: '写真＋コメント＋評価', preview: { background: 'linear-gradient(145deg,#5C3D2B,#1C1A17)' } },
  { id: 'free', name: 'フリーキャンバス', category: 'free', description: '空白キャンバス', preview: { background: '#FAF7F2', border: '2px dashed #D4B896' } },
];

const CATEGORIES = [
  { id: 'all', label: 'すべて', icon: <Grid size={14} />, count: 14 },
  { id: 'photo', label: '写真レイアウト', icon: <FileImage size={14} />, count: 7 },
  { id: 'photo-text', label: '写真＋テキスト', icon: <AlignJustify size={14} />, count: 1 },
  { id: 'travel', label: '旅行記録', icon: <BookOpen size={14} />, count: 3 },
  { id: 'cover', label: '表紙・まとめ', icon: <Star size={14} />, count: 2 },
  { id: 'free', label: 'フリー', icon: <LayoutGrid size={14} />, count: 1 },
  { id: 'my', label: 'マイテンプレート', icon: <Layers size={14} />, count: 0 },
];

// ─── Template Preview ──────────────────────────────────────────────────────
function TemplatePreview({ template, onClick }: { template: TemplateDef; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="bg-white border border-[#EDE8E0] rounded overflow-hidden cursor-pointer transition-all hover:-translate-y-1 hover:shadow-card-h hover:border-[#D4B896] text-left group"
    >
      <div className="h-[130px] flex items-center justify-center overflow-hidden" style={template.preview}>
        <div className="opacity-0 group-hover:opacity-100 transition-opacity text-white text-[11px] font-bold tracking-wider" style={{ fontFamily: "'Lato', sans-serif", textShadow: '0 1px 3px rgba(0,0,0,0.5)' }}>
          選択
        </div>
      </div>
      <div className="px-3 py-2.5">
        <div className="text-[13px] font-medium text-[#3D2B1F] mb-1" style={{ fontFamily: "'Noto Serif JP', serif" }}>{template.name}</div>
        <div className="text-[10px] text-[#A89E94]" style={{ fontFamily: "'Lato', sans-serif" }}>{template.description}</div>
      </div>
    </button>
  );
}

// ─── Template Select Page ─────────────────────────────────────────────────
export default function TemplateSelectPage() {
  const { albumId } = useParams<{ albumId: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [category, setCategory] = useState('all');
  const [myTemplates, setMyTemplates] = useState<MyTemplate[]>([]);

  useEffect(() => { getAllTemplates().then(setMyTemplates); }, []);

  const filtered = category === 'all'
    ? TEMPLATES
    : category === 'my'
    ? []
    : TEMPLATES.filter(t => t.category === category);

  const handleSelect = async (templateId: BaseTemplateId, templateName: string) => {
    if (!albumId) return;

    // Get current pages count for order
    const { getPagesByAlbum: gpba } = await import('../db');
    const existingPages = await gpba(albumId);
    const order = existingPages.length;

    const newPage: Page = {
      id: nanoid(), albumId, order,
      name: `Page ${order + 1}`,
      baseTemplateId: templateId,
    };
    await savePage(newPage);

    // Create default components based on template
    const components = createTemplateComponents(templateId, newPage.id);
    if (components.length) await saveComponents(components);

    showToast(`「${templateName}」を追加しました`);
    navigate(`/album/${albumId}/edit`);
  };

  const handleMyTemplateSelect = async (template: MyTemplate) => {
    if (!albumId) return;
    const { getPagesByAlbum: gpba } = await import('../db');
    const existingPages = await gpba(albumId);
    const order = existingPages.length;

    const newPage: Page = { id: nanoid(), albumId, order, name: `Page ${order + 1}`, baseTemplateId: template.baseTemplateId };
    await savePage(newPage);

    const components: CanvasComponent[] = template.components.map(c => ({ ...c, id: nanoid(), pageId: newPage.id }));
    if (components.length) await saveComponents(components);

    showToast(`「${template.name}」を追加しました`);
    navigate(`/album/${albumId}/edit`);
  };

  const catCountsWithMy = CATEGORIES.map(c => c.id === 'my' ? { ...c, count: myTemplates.length } : c);

  return (
    <div className="flex h-screen bg-[#FAF7F2] overflow-hidden">
      {/* Left nav */}
      <div className="w-[200px] flex-shrink-0 bg-[#3D2B1F] flex flex-col">
        <div className="px-4 py-4 border-b border-[rgba(200,169,126,0.1)]">
          <div className="text-[13px] font-semibold text-[#F5EFE6]" style={{ fontFamily: "'Playfair Display', serif" }}>テンプレートを選択</div>
          <div className="text-[10px] text-[rgba(212,184,150,0.6)] mt-0.5" style={{ fontFamily: "'Lato', sans-serif" }}>レイアウトを選んでください</div>
        </div>
        <div className="flex-1 overflow-y-auto py-2">
          {catCountsWithMy.map(cat => (
            <button
              key={cat.id}
              onClick={() => setCategory(cat.id)}
              className={`w-full flex items-center justify-between px-4 py-2.5 text-[12px] text-left transition-all ${category === cat.id ? 'bg-[rgba(181,101,29,0.2)] text-[#F5EFE6]' : 'text-[rgba(212,184,150,0.7)] hover:bg-[rgba(200,169,126,0.08)] hover:text-[#F5EFE6]'}`}
              style={{ fontFamily: "'Lato', sans-serif", border: 'none', background: category === cat.id ? 'rgba(181,101,29,0.2)' : 'none', cursor: 'pointer' }}
            >
              <span className="flex items-center gap-2">{cat.icon}{cat.label}</span>
              <span className={`text-[10px] px-1.5 py-[1px] rounded-full ${category === cat.id ? 'bg-[rgba(181,101,29,0.3)] text-[#F5EFE6]' : 'bg-[rgba(200,169,126,0.15)] text-[rgba(212,184,150,0.6)]'}`}>{cat.count}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="h-14 flex items-center justify-between px-6 border-b border-[#EDE8E0] bg-white flex-shrink-0">
          <h1 className="text-[16px] text-[#3D2B1F]" style={{ fontFamily: "'Playfair Display', serif" }}>
            {catCountsWithMy.find(c => c.id === category)?.label ?? 'すべて'}
          </h1>
          <button onClick={() => navigate(`/album/${albumId}/edit`)} className="w-8 h-8 rounded border border-[#EDE8E0] flex items-center justify-center text-[#7A7065] hover:bg-[#EDE8E0] hover:text-[#3D2B1F] transition-all">
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {category !== 'my' ? (
            <>
              <div className="grid grid-cols-4 gap-4 mb-8">
                {filtered.map(t => (
                  <TemplatePreview key={t.id} template={t} onClick={() => handleSelect(t.id, t.name)} />
                ))}
              </div>

              {/* My Templates section at bottom for "all" */}
              {category === 'all' && myTemplates.length > 0 && (
                <>
                  <div className="flex items-center gap-3 mb-4">
                    <h2 className="text-[14px] text-[#3D2B1F]" style={{ fontFamily: "'Playfair Display', serif" }}>マイテンプレート</h2>
                    <div className="flex-1 h-px bg-[#EDE8E0]" />
                  </div>
                  <div className="grid grid-cols-4 gap-4">
                    {myTemplates.map(t => (
                      <button key={t.id} onClick={() => handleMyTemplateSelect(t)} className="bg-white border border-[#EDE8E0] rounded overflow-hidden cursor-pointer transition-all hover:-translate-y-1 hover:shadow-card-h hover:border-[#D4B896] text-left">
                        <div className="h-[130px] bg-[#EDE8E0] flex items-center justify-center">
                          <Film size={28} className="text-[#A89E94] opacity-40" />
                        </div>
                        <div className="px-3 py-2.5">
                          <div className="flex items-center gap-1.5 mb-1">
                            <span className="text-[9px] bg-[rgba(181,101,29,0.15)] text-[#B5651D] border border-[rgba(181,101,29,0.25)] px-1.5 py-[1px] rounded-sm">MY</span>
                            <span className="text-[13px] font-medium text-[#3D2B1F] truncate" style={{ fontFamily: "'Noto Serif JP', serif" }}>{t.name}</span>
                          </div>
                          {t.memo && <div className="text-[10px] text-[#A89E94]">{t.memo}</div>}
                        </div>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </>
          ) : (
            myTemplates.length === 0
              ? (
                <div className="flex flex-col items-center justify-center h-64 text-[#7A7065]">
                  <Film size={40} className="mb-3 opacity-30" />
                  <p className="text-[13px]">まだマイテンプレートがありません</p>
                </div>
              )
              : (
                <div className="grid grid-cols-4 gap-4">
                  {myTemplates.map(t => (
                    <button key={t.id} onClick={() => handleMyTemplateSelect(t)} className="bg-white border border-[#EDE8E0] rounded overflow-hidden cursor-pointer transition-all hover:-translate-y-1 hover:shadow-card-h hover:border-[#D4B896] text-left">
                      <div className="h-[130px] bg-[#EDE8E0] flex items-center justify-center">
                        <Film size={28} className="text-[#A89E94] opacity-40" />
                      </div>
                      <div className="px-3 py-2.5">
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="text-[9px] bg-[rgba(181,101,29,0.15)] text-[#B5651D] border border-[rgba(181,101,29,0.25)] px-1.5 py-[1px] rounded-sm">MY</span>
                          <span className="text-[13px] font-medium text-[#3D2B1F] truncate" style={{ fontFamily: "'Noto Serif JP', serif" }}>{t.name}</span>
                        </div>
                        {t.memo && <div className="text-[10px] text-[#A89E94]">{t.memo}</div>}
                      </div>
                    </button>
                  ))}
                </div>
              )
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Template component factory ────────────────────────────────────────────
function createTemplateComponents(id: BaseTemplateId, pageId: string): CanvasComponent[] {
  const base = (type: CanvasComponent['type'], x: number, y: number, w: number, h: number, data: CanvasComponent['data'], z = 1): CanvasComponent => ({
    id: nanoid(), pageId, type, x, y, width: w, height: h, rotation: 0, zIndex: z, data,
  });

  switch (id) {
    case 'full1': return [
      base('photo', 0, 0, 716, 508, { imageId: undefined, frame: 'none', filter: 'none', opacity: 100 }),
      base('title', 20, 20, 300, 70, { text: 'Album Title', font: 'Playfair Display', fontSize: 28, color: '#FFFEFB', bold: true, italic: true, underline: false, align: 'left', bgColor: 'transparent', opacity: 100 }, 2),
    ];
    case '2h': return [
      base('photo', 0, 0, 356, 508, { imageId: undefined, frame: 'none', filter: 'none', opacity: 100 }),
      base('photo', 358, 0, 358, 508, { imageId: undefined, frame: 'none', filter: 'none', opacity: 100 }),
    ];
    case '2v': return [
      base('photo', 0, 0, 716, 252, { imageId: undefined, frame: 'none', filter: 'none', opacity: 100 }),
      base('photo', 0, 254, 716, 254, { imageId: undefined, frame: 'none', filter: 'none', opacity: 100 }),
    ];
    case '3x': return [
      base('photo', 0, 0, 400, 508, { imageId: undefined, frame: 'none', filter: 'none', opacity: 100 }),
      base('photo', 404, 0, 312, 252, { imageId: undefined, frame: 'none', filter: 'none', opacity: 100 }),
      base('photo', 404, 254, 312, 254, { imageId: undefined, frame: 'none', filter: 'none', opacity: 100 }),
    ];
    case '4g': return [
      base('photo', 0, 0, 356, 252, { imageId: undefined, frame: 'none', filter: 'none', opacity: 100 }),
      base('photo', 358, 0, 358, 252, { imageId: undefined, frame: 'none', filter: 'none', opacity: 100 }),
      base('photo', 0, 254, 356, 254, { imageId: undefined, frame: 'none', filter: 'none', opacity: 100 }),
      base('photo', 358, 254, 358, 254, { imageId: undefined, frame: 'none', filter: 'none', opacity: 100 }),
    ];
    case '6g': return [0,1,2,3,4,5].map(i => base('photo', (i % 3) * 240, Math.floor(i / 3) * 260, 236, 256, { imageId: undefined, frame: 'none', filter: 'none', opacity: 100 }, i + 1));
    case 'lr': return [
      base('photo', 20, 20, 340, 468, { imageId: undefined, frame: 'film', filter: 'none', opacity: 100 }),
      base('title', 380, 40, 300, 60, { text: 'タイトル', font: 'Playfair Display', fontSize: 22, color: '#3D2B1F', bold: true, italic: false, underline: false, align: 'left', bgColor: 'transparent', opacity: 100 }, 2),
      base('text', 380, 120, 300, 150, { text: '旅の記録をここに記入してください。', font: 'Noto Serif JP', fontSize: 13, color: '#3D2B1F', bold: false, italic: false, underline: false, bgColor: 'transparent', opacity: 100 }, 2),
      base('weather', 380, 290, 200, 60, { date: '', condition: 'sunny', tempHigh: 25, tempLow: 18, unit: 'C' }, 2),
    ];
    case 'itin': return [
      base('title', 20, 20, 400, 50, { text: '旅程表', font: 'Playfair Display', fontSize: 22, color: '#3D2B1F', bold: true, italic: false, underline: false, align: 'left', bgColor: 'transparent', opacity: 100 }),
      base('itinerary', 20, 80, 676, 380, { items: Array.from({ length: 5 }, (_, i) => ({ time: `${8 + i * 2}:00`, place: `スポット ${i + 1}`, note: '' })) }),
    ];
    case 'cost': return [
      base('title', 20, 20, 400, 50, { text: '費用まとめ', font: 'Playfair Display', fontSize: 22, color: '#3D2B1F', bold: true, italic: false, underline: false, align: 'left', bgColor: 'transparent', opacity: 100 }),
      base('expense', 20, 80, 676, 380, { items: [{ label: '交通費', amount: 0 }, { label: '宿泊費', amount: 0 }, { label: '食費', amount: 0 }, { label: '観光費', amount: 0 }, { label: 'その他', amount: 0 }], currency: 'JPY' }),
    ];
    case 'cover': return [
      base('photo', 0, 0, 716, 360, { imageId: undefined, frame: 'none', filter: 'vintage', opacity: 100 }),
      base('title', 30, 280, 500, 80, { text: 'アルバムタイトル', font: 'Playfair Display', fontSize: 32, color: '#FFFEFB', bold: true, italic: true, underline: false, align: 'left', bgColor: 'transparent', opacity: 100 }, 2),
      base('text', 30, 380, 400, 50, { text: '2025.01.01 — 2025.01.07', font: 'Lato', fontSize: 14, color: '#3D2B1F', bold: false, italic: false, underline: false, bgColor: 'transparent', opacity: 100 }, 2),
    ];
    case 'sum': return [
      base('photo', 20, 20, 340, 260, { imageId: undefined, frame: 'polaroid', filter: 'vintage', opacity: 100 }),
      base('title', 380, 20, 300, 60, { text: '旅のまとめ', font: 'Playfair Display', fontSize: 22, color: '#3D2B1F', bold: true, italic: false, underline: false, align: 'left', bgColor: 'transparent', opacity: 100 }),
      base('text', 380, 100, 300, 150, { text: 'この旅の感想…', font: 'Noto Serif JP', fontSize: 13, color: '#3D2B1F', bold: false, italic: false, underline: false, bgColor: 'rgba(245,239,230,0.94)', opacity: 100 }),
      base('rating', 380, 270, 200, 55, { label: '総合評価', score: 5, maxScore: 5 }),
    ];
    default: return []; // 'free', 'sched', etc.
  }
}
