// @ts-nocheck
import { useRef, useEffect, useState } from 'react';
import type { PhotoData } from '../../../types';
import { saveImage, getImage } from '../../../db';
import { nanoid } from '../../../utils/nanoid';

interface Props {
  data: PhotoData;
  onChange: (data: PhotoData) => void;
  isViewing?: boolean;
}

export default function PhotoEditor({ data, onChange, isViewing }: Props) {
  const [url, setUrl] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let objUrl: string | null = null;
    if (data.imageId) {
      getImage(data.imageId).then(img => {
        if (img) { objUrl = URL.createObjectURL(img.data); setUrl(objUrl); }
      });
    } else {
      setUrl(null);
    }
    return () => { if (objUrl) URL.revokeObjectURL(objUrl); };
  }, [data.imageId]);

  const handleFile = async (file: File) => {
    const imageId = nanoid();
    await saveImage({ id: imageId, name: file.name, data: file, uploadedAt: new Date().toISOString() });
    onChange({ ...data, imageId });
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) handleFile(file);
  };

  return (
    <div className="w-full h-full flex flex-col" onDragOver={e => e.preventDefault()} onDrop={handleDrop}>
      {url ? (
        <>
          <img src={url} alt={data.caption || ''} className="flex-1 w-full object-cover" />
          {!isViewing && (
            <div className="p-1 bg-white/80 flex items-center gap-1">
              <input
                type="text"
                value={data.caption || ''}
                onChange={e => onChange({ ...data, caption: e.target.value })}
                placeholder="キャプション"
                className="flex-1 text-xs border border-gray-200 rounded px-1 py-0.5 focus:outline-none"
                onClick={e => e.stopPropagation()}
              />
              <button
                onClick={e => { e.stopPropagation(); fileRef.current?.click(); }}
                className="text-xs bg-gray-100 px-2 py-0.5 rounded hover:bg-gray-200"
              >変更</button>
            </div>
          )}
        </>
      ) : (
        <div
          onClick={e => { e.stopPropagation(); if (!isViewing) fileRef.current?.click(); }}
          className="flex-1 flex flex-col items-center justify-center bg-gray-50 border-2 border-dashed border-gray-300 rounded cursor-pointer hover:border-amber-400 hover:bg-amber-50 transition-colors"
        >
          <div className="text-4xl mb-2">📷</div>
          <div className="text-sm text-gray-400">クリックまたはドロップで画像を追加</div>
        </div>
      )}
      <input ref={fileRef} type="file" accept="image/*" className="hidden"
        onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
    </div>
  );
}
