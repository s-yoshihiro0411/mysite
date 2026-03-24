import type { TextData } from '../../../types';

interface Props {
  data: TextData;
  onChange: (data: TextData) => void;
  isSelected: boolean;
}

export default function TextEditor({ data, onChange, isSelected }: Props) {
  return (
    <div className="w-full h-full">
      {isSelected ? (
        <textarea
          value={data.text}
          onChange={e => onChange({ ...data, text: e.target.value })}
          onClick={e => e.stopPropagation()}
          style={{ fontSize: data.fontSize, color: data.color, width: '100%', height: '100%', background: 'transparent', border: 'none', outline: 'none', resize: 'none', padding: 4 }}
        />
      ) : (
        <div style={{ fontSize: data.fontSize, color: data.color, whiteSpace: 'pre-wrap', wordBreak: 'break-word', padding: 4 }}>
          {data.text || 'テキスト'}
        </div>
      )}
    </div>
  );
}
