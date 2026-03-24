import { COMPONENT_DEFS, CATEGORIES } from './componentDefs';
import type { ComponentType } from '../../types';

interface Props {
  onAdd: (type: ComponentType) => void;
}

export default function ComponentPanel({ onAdd }: Props) {
  return (
    <div className="w-52 bg-film-900 border-r border-film-600 flex flex-col h-full overflow-y-auto flex-shrink-0">

      {/* Header */}
      <div className="px-4 py-3 border-b border-film-600">
        <div className="font-elite text-gold text-[9px] tracking-[0.32em]">COMPONENTS</div>
      </div>

      {/* Component list */}
      <div className="flex-1 overflow-y-auto p-3">
        {CATEGORIES.map(cat => {
          const items = COMPONENT_DEFS.filter(d => d.category === cat);
          return (
            <div key={cat} className="mb-5">
              {/* Category label */}
              <div className="font-elite text-film-300 text-[8px] tracking-[0.3em] px-1 mb-2 border-b border-film-700 pb-1.5">
                {cat.toUpperCase()}
              </div>

              <div className="space-y-0.5">
                {items.map(def => (
                  <button
                    key={def.type}
                    onClick={() => onAdd(def.type)}
                    className="w-full flex items-center gap-2.5 px-2 py-2 text-left transition-all group hover:bg-film-700"
                  >
                    {/* Icon area */}
                    <div className="w-6 h-6 flex items-center justify-center text-film-200 group-hover:text-gold transition-colors flex-shrink-0">
                      <span className="text-sm leading-none">{def.icon}</span>
                    </div>

                    {/* Label */}
                    <span className="flex-1 text-film-100 text-xs group-hover:text-paper-100 transition-colors truncate">
                      {def.label}
                    </span>

                    {/* Plus indicator */}
                    <span className="text-film-500 group-hover:text-gold text-xs transition-colors flex-shrink-0 font-elite">
                      +
                    </span>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer hint */}
      <div className="px-4 py-3 border-t border-film-700">
        <p className="font-elite text-film-400 text-[8px] tracking-widest leading-relaxed">
          CLICK TO ADD<br />TO CANVAS
        </p>
      </div>
    </div>
  );
}
