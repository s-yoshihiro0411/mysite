// @ts-nocheck
import type { DividerData } from '../../../types';

interface Props { data: DividerData; onChange: (d: DividerData) => void; isSelected: boolean; }

export default function DividerEditor({ data, onChange, isSelected }: Props) {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center" onClick={e => e.stopPropagation()}>
      <div style={{ width: '100%', borderBottom: `2px ${data.style === 'dashed' ? 'dashed' : 'solid'} ${data.color}` }} />
      {isSelected && (
        <div className="flex gap-2 mt-2 text-xs">
          {(['solid', 'dashed', 'wavy'] as const).map(s => (
            <button key={s} onClick={e => { e.stopPropagation(); onChange({ ...data, style: s }); }}
              className={`px-2 py-0.5 rounded border ${data.style === s ? 'border-amber-400 bg-amber-50' : 'border-gray-200'}`}>
              {s === 'solid' ? '実線' : s === 'dashed' ? '破線' : '波線'}
            </button>
          ))}
          <input type="color" value={data.color} onChange={e => onChange({ ...data, color: e.target.value })}
            onClick={e => e.stopPropagation()} className="w-8 h-6 rounded cursor-pointer border-0" />
        </div>
      )}
    </div>
  );
}
