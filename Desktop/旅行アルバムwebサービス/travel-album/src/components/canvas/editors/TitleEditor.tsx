import type { TitleData } from '../../../types';

interface Props {
  data: TitleData;
  onChange: (data: TitleData) => void;
  isSelected: boolean;
}

export default function TitleEditor({ data, onChange, isSelected }: Props) {
  return (
    <div className="w-full h-full flex items-center relative" style={{ justifyContent: data.align === 'center' ? 'center' : data.align === 'right' ? 'flex-end' : 'flex-start' }}>
      {isSelected ? (
        <input
          type="text"
          value={data.text}
          onChange={e => onChange({ ...data, text: e.target.value })}
          onClick={e => e.stopPropagation()}
          style={{
            fontSize: data.fontSize,
            fontWeight: data.bold ? 'bold' : 'normal',
            color: data.color,
            background: 'transparent',
            border: 'none',
            outline: 'none',
            width: '100%',
            textAlign: data.align,
          }}
        />
      ) : (
        <span style={{ fontSize: data.fontSize, fontWeight: data.bold ? 'bold' : 'normal', color: data.color, textAlign: data.align, width: '100%', display: 'block' }}>
          {data.text || 'タイトル'}
        </span>
      )}
    </div>
  );
}
