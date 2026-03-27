// @ts-nocheck
import type { ExpenseData } from '../../../types';

interface Props { data: ExpenseData; onChange: (d: ExpenseData) => void; isSelected: boolean; }

export default function ExpenseEditor({ data, onChange, isSelected }: Props) {
  const total = data.rows.reduce((s, r) => s + (Number(r.amount) || 0), 0);

  return (
    <div className="w-full h-full bg-yellow-50 rounded p-2 text-xs overflow-auto" onClick={e => e.stopPropagation()}>
      <input type="text" value={data.title} onChange={e => onChange({ ...data, title: e.target.value })}
        placeholder="費用メモ" className="font-bold w-full bg-transparent border-b border-yellow-200 mb-2 focus:outline-none text-yellow-800" />
      <table className="w-full">
        <thead>
          <tr className="text-yellow-700">
            <th className="text-left">項目</th>
            <th className="text-right">金額</th>
            {isSelected && <th></th>}
          </tr>
        </thead>
        <tbody>
          {data.rows.map((row, i) => (
            <tr key={i}>
              <td>
                <input type="text" value={row.item}
                  onChange={e => { const r = data.rows.map((x, idx) => idx === i ? { ...x, item: e.target.value } : x); onChange({ ...data, rows: r }); }}
                  placeholder="項目名" className="w-full bg-white/60 border-b border-yellow-100 focus:outline-none" />
              </td>
              <td>
                <input type="number" value={row.amount || ''}
                  onChange={e => { const r = data.rows.map((x, idx) => idx === i ? { ...x, amount: Number(e.target.value) } : x); onChange({ ...data, rows: r }); }}
                  className="w-full bg-white/60 border-b border-yellow-100 focus:outline-none text-right" />
              </td>
              {isSelected && (
                <td><button onClick={e => { e.stopPropagation(); onChange({ ...data, rows: data.rows.filter((_, idx) => idx !== i) }); }} className="text-red-400 hover:text-red-600 px-1">✕</button></td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="border-t border-yellow-200 mt-1 pt-1 flex justify-between font-bold text-yellow-800">
        <span>合計</span>
        <span>{total.toLocaleString()}{data.currency}</span>
      </div>
      {isSelected && (
        <button onClick={e => { e.stopPropagation(); onChange({ ...data, rows: [...data.rows, { item: '', amount: 0, memo: '' }] }); }}
          className="mt-1 text-yellow-600 hover:text-yellow-800">+ 行を追加</button>
      )}
    </div>
  );
}
