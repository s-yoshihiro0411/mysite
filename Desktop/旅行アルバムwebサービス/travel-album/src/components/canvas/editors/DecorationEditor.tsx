// @ts-nocheck
import type { DecorationData } from '../../../types';
import { DECORATION_ICONS } from '../componentDefs';

interface Props { data: DecorationData; onChange: (d: DecorationData) => void; isSelected: boolean; size: number; }

export default function DecorationEditor({ data, onChange, isSelected, size }: Props) {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center" onClick={e => e.stopPropagation()}>
      <div style={{ fontSize: size * 0.55, color: data.color, lineHeight: 1 }}>{data.icon}</div>
      {isSelected && (
        <div className="absolute top-full left-0 z-50 mt-1 bg-white border border-gray-200 rounded-xl shadow-lg p-2 w-48">
          <div className="flex flex-wrap gap-1 mb-2">
            {DECORATION_ICONS.map(icon => (
              <button key={icon} onClick={e => { e.stopPropagation(); onChange({ ...data, icon }); }}
                className={`text-xl p-0.5 rounded hover:bg-amber-50 ${data.icon === icon ? 'bg-amber-100' : ''}`}>
                {icon}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-600">
            <span>色：</span>
            <input type="color" value={data.color} onChange={e => onChange({ ...data, color: e.target.value })}
              onClick={e => e.stopPropagation()} className="w-8 h-6 rounded cursor-pointer border-0" />
          </div>
        </div>
      )}
    </div>
  );
}
