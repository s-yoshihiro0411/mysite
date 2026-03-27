// @ts-nocheck
import type { RatingData } from '../../../types';

interface Props { data: RatingData; onChange: (d: RatingData) => void; isSelected: boolean; }

export default function RatingEditor({ data, onChange, isSelected }: Props) {
  return (
    <div className="w-full h-full bg-pink-50 rounded p-2 text-xs overflow-auto" onClick={e => e.stopPropagation()}>
      <input type="text" value={data.name} onChange={e => onChange({ ...data, name: e.target.value })}
        placeholder="お店・スポット名" className="font-bold w-full bg-transparent border-b border-pink-200 mb-1 focus:outline-none text-pink-800" />
      <div className="flex gap-1 my-1">
        {[1, 2, 3, 4, 5].map(n => (
          <button key={n}
            onClick={e => { e.stopPropagation(); if (isSelected) onChange({ ...data, rating: n }); }}
            className={`text-xl ${n <= data.rating ? 'text-yellow-400' : 'text-gray-300'} ${isSelected ? 'hover:text-yellow-300' : ''}`}
          >★</button>
        ))}
      </div>
      {isSelected ? (
        <textarea value={data.comment} onChange={e => onChange({ ...data, comment: e.target.value })}
          placeholder="コメント" rows={2}
          className="w-full bg-white/60 border border-pink-200 rounded focus:outline-none resize-none px-1" />
      ) : (
        data.comment && <div className="text-gray-600">{data.comment}</div>
      )}
    </div>
  );
}
