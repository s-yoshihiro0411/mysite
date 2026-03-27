// @ts-nocheck
import type { LocationData } from '../../../types';

interface Props { data: LocationData; onChange: (d: LocationData) => void; }

export default function LocationEditor({ data, onChange }: Props) {
  return (
    <div className="w-full h-full bg-green-50 rounded p-2 text-xs overflow-auto" onClick={e => e.stopPropagation()}>
      <div className="font-bold text-green-700 mb-1">📍 訪問場所</div>
      <input type="text" value={data.name} onChange={e => onChange({ ...data, name: e.target.value })}
        placeholder="場所名" className="w-full bg-white/60 border-b border-green-200 focus:outline-none mb-1 font-medium px-1" />
      <input type="text" value={data.address} onChange={e => onChange({ ...data, address: e.target.value })}
        placeholder="住所" className="w-full bg-white/60 border-b border-green-200 focus:outline-none mb-1 text-gray-500 px-1" />
      <textarea value={data.memo} onChange={e => onChange({ ...data, memo: e.target.value })}
        placeholder="ひとことメモ" rows={2}
        className="w-full bg-white/60 border border-green-200 rounded focus:outline-none resize-none px-1" />
      {data.address && (
        <a href={`https://www.google.com/maps/search/${encodeURIComponent(data.address)}`}
          target="_blank" rel="noreferrer"
          onClick={e => e.stopPropagation()}
          className="text-blue-500 underline mt-1 block">🗺️ Googleマップで見る</a>
      )}
    </div>
  );
}
