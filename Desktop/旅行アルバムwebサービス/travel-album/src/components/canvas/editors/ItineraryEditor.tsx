// @ts-nocheck
import type { ItineraryData } from '../../../types';

interface Props {
  data: ItineraryData;
  onChange: (data: ItineraryData) => void;
  isSelected: boolean;
}

export default function ItineraryEditor({ data, onChange, isSelected }: Props) {
  const addRow = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange({ ...data, rows: [...data.rows, { date: '', schedule: '' }] });
  };
  const removeRow = (e: React.MouseEvent, i: number) => {
    e.stopPropagation();
    onChange({ ...data, rows: data.rows.filter((_, idx) => idx !== i) });
  };

  return (
    <div className="w-full h-full bg-blue-50 rounded p-2 overflow-auto text-sm" onClick={e => e.stopPropagation()}>
      <input
        type="text"
        value={data.title}
        onChange={e => onChange({ ...data, title: e.target.value })}
        placeholder="タイトル"
        className="font-bold w-full bg-transparent border-b border-blue-200 mb-2 focus:outline-none text-blue-800"
      />
      <table className="w-full text-xs">
        <thead>
          <tr className="text-blue-600">
            <th className="text-left pr-2 pb-1 w-24">日付</th>
            <th className="text-left pb-1">スケジュール</th>
            {isSelected && <th className="w-6"></th>}
          </tr>
        </thead>
        <tbody>
          {data.rows.map((row, i) => (
            <tr key={i}>
              <td>
                <input
                  type="text"
                  value={row.date}
                  onChange={e => {
                    const rows = data.rows.map((r, idx) => idx === i ? { ...r, date: e.target.value } : r);
                    onChange({ ...data, rows });
                  }}
                  placeholder="1日目"
                  className="w-full bg-white/60 border-b border-blue-100 focus:outline-none px-1"
                />
              </td>
              <td>
                <input
                  type="text"
                  value={row.schedule}
                  onChange={e => {
                    const rows = data.rows.map((r, idx) => idx === i ? { ...r, schedule: e.target.value } : r);
                    onChange({ ...data, rows });
                  }}
                  placeholder="スケジュール"
                  className="w-full bg-white/60 border-b border-blue-100 focus:outline-none px-1"
                />
              </td>
              {isSelected && (
                <td>
                  <button onClick={e => removeRow(e, i)} className="text-red-400 hover:text-red-600 text-xs px-1">✕</button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {isSelected && (
        <button onClick={addRow} className="mt-2 text-blue-500 hover:text-blue-700 text-xs">+ 行を追加</button>
      )}
    </div>
  );
}
