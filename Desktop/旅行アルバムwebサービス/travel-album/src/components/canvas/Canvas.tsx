import { useCallback } from 'react';
import type { CanvasComponent } from '../../types';
import ComponentWrapper from './ComponentWrapper';
import PhotoEditor from './editors/PhotoEditor';
import TitleEditor from './editors/TitleEditor';
import TextEditor from './editors/TextEditor';
import ItineraryEditor from './editors/ItineraryEditor';
import LocationEditor from './editors/LocationEditor';
import ExpenseEditor from './editors/ExpenseEditor';
import WeatherEditor from './editors/WeatherEditor';
import RatingEditor from './editors/RatingEditor';
import DividerEditor from './editors/DividerEditor';
import DecorationEditor from './editors/DecorationEditor';

interface Props {
  components: CanvasComponent[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onUpdate: (comp: CanvasComponent) => void;
  onDelete: (id: string) => void;
}

function renderEditor(comp: CanvasComponent, isSelected: boolean, onChange: (data: any) => void) {
  const d = comp.data as any;
  switch (comp.type) {
    case 'photo':
    case 'ticket':
      return <PhotoEditor data={d} onChange={onChange} />;
    case 'title':
      return <TitleEditor data={d} onChange={onChange} isSelected={isSelected} />;
    case 'text':
      return <TextEditor data={d} onChange={onChange} isSelected={isSelected} />;
    case 'itinerary':
      return <ItineraryEditor data={d} onChange={onChange} isSelected={isSelected} />;
    case 'location':
      return <LocationEditor data={d} onChange={onChange} />;
    case 'expense':
      return <ExpenseEditor data={d} onChange={onChange} isSelected={isSelected} />;
    case 'weather':
      return <WeatherEditor data={d} onChange={onChange} isSelected={isSelected} />;
    case 'rating':
      return <RatingEditor data={d} onChange={onChange} isSelected={isSelected} />;
    case 'divider':
      return <DividerEditor data={d} onChange={onChange} isSelected={isSelected} />;
    case 'decoration':
      return <DecorationEditor data={d} onChange={onChange} isSelected={isSelected} size={Math.min(comp.width, comp.height)} />;
    default:
      return <div className="w-full h-full bg-gray-100 rounded" />;
  }
}

export default function Canvas({ components, selectedId, onSelect, onUpdate, onDelete }: Props) {
  const handleBringForward = useCallback((comp: CanvasComponent) => {
    const maxZ = Math.max(...components.map(c => c.zIndex));
    onUpdate({ ...comp, zIndex: Math.min(comp.zIndex + 1, maxZ + 1) });
  }, [components, onUpdate]);

  const handleSendBackward = useCallback((comp: CanvasComponent) => {
    onUpdate({ ...comp, zIndex: Math.max(comp.zIndex - 1, 0) });
  }, [onUpdate]);

  const sorted = [...components].sort((a, b) => a.zIndex - b.zIndex);

  return (
    <div
      className="relative bg-white"
      style={{ width: '100%', minHeight: 700 }}
      onClick={() => onSelect(null)}
    >
      {sorted.map(comp => (
        <ComponentWrapper
          key={comp.id}
          component={comp}
          isSelected={comp.id === selectedId}
          onSelect={() => onSelect(comp.id)}
          onUpdate={updates => onUpdate({ ...comp, ...updates })}
          onDelete={() => onDelete(comp.id)}
          onBringForward={() => handleBringForward(comp)}
          onSendBackward={() => handleSendBackward(comp)}
        >
          {renderEditor(comp, comp.id === selectedId, (data) => onUpdate({ ...comp, data }))}
        </ComponentWrapper>
      ))}

      {components.length === 0 && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-200 pointer-events-none">
          <div className="text-6xl mb-3">📄</div>
          <p className="text-lg">左のパネルからコンポーネントを追加してください</p>
        </div>
      )}
    </div>
  );
}
