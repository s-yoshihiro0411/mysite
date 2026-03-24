import { COMPONENT_DEFS, CATEGORIES } from './componentDefs';
import type { ComponentType } from '../../types';

interface Props {
  onAdd: (type: ComponentType) => void;
}

export default function ComponentPanel({ onAdd }: Props) {
  return (
    <div className="w-56 bg-white border-r border-gray-200 flex flex-col h-full overflow-y-auto">
      <div className="p-3 border-b">
        <h3 className="font-bold text-gray-700 text-sm">コンポーネント</h3>
      </div>
      <div className="flex-1 overflow-y-auto p-2">
        {CATEGORIES.map(cat => {
          const items = COMPONENT_DEFS.filter(d => d.category === cat);
          return (
            <div key={cat} className="mb-3">
              <div className="text-xs text-gray-400 font-medium px-1 mb-1">{cat}</div>
              <div className="space-y-1">
                {items.map(def => (
                  <button
                    key={def.type}
                    onClick={() => onAdd(def.type)}
                    className="w-full flex items-center gap-2 px-2 py-2 rounded-lg hover:bg-amber-50 hover:text-amber-700 transition-colors text-left text-sm text-gray-700 group"
                  >
                    <span className="text-lg w-7 text-center">{def.icon}</span>
                    <span className="flex-1 truncate">{def.label}</span>
                    <span className="text-gray-300 group-hover:text-amber-400 text-xs">+</span>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
