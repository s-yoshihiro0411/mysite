// @ts-nocheck
import { useEffect, useState } from 'react';
import type { CanvasComponent, PhotoData, TitleData, TextData, ItineraryData, LocationData, ExpenseData, WeatherData, RatingData, DividerData, DecorationData } from '../../types';
import { getImage } from '../../db';
import { WEATHER_ICONS } from './componentDefs';

function PhotoPreview({ data }: { data: PhotoData }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (data.imageId) {
      getImage(data.imageId).then(img => img && setUrl(URL.createObjectURL(img.data)));
    }
  }, [data.imageId]);
  return (
    <div className="w-full h-full flex flex-col">
      {url ? (
        <img src={url} alt={data.caption || ''} className="flex-1 w-full object-cover" />
      ) : (
        <div className="flex-1 bg-gray-100 flex items-center justify-center text-gray-300 text-4xl">📷</div>
      )}
      {data.caption && <div className="text-xs text-center text-gray-500 py-1">{data.caption}</div>}
    </div>
  );
}

function ExpensePreview({ data }: { data: ExpenseData }) {
  const total = data.rows.reduce((sum, r) => sum + (r.amount || 0), 0);
  return (
    <div className="p-2 text-xs">
      <div className="font-bold mb-1">{data.title || '費用メモ'}</div>
      {data.rows.map((r, i) => (
        <div key={i} className="flex justify-between">
          <span className="truncate">{r.item}</span>
          <span>{r.amount.toLocaleString()}{data.currency}</span>
        </div>
      ))}
      <div className="border-t mt-1 pt-1 font-bold flex justify-between">
        <span>合計</span>
        <span>{total.toLocaleString()}{data.currency}</span>
      </div>
    </div>
  );
}

export function renderComponentPreview({ component }: { component: CanvasComponent }) {
  const style: React.CSSProperties = {
    position: 'absolute',
    left: component.x,
    top: component.y,
    width: component.width,
    height: component.height,
    zIndex: component.zIndex,
    overflow: 'hidden',
  };

  const d = component.data as any;

  switch (component.type) {
    case 'photo':
    case 'ticket':
      return (
        <div key={component.id} style={style} className="rounded overflow-hidden shadow-sm">
          <PhotoPreview data={d as PhotoData} />
        </div>
      );
    case 'title':
      const td = d as TitleData;
      return (
        <div key={component.id} style={{ ...style, display: 'flex', alignItems: 'center', justifyContent: td.align === 'center' ? 'center' : td.align === 'right' ? 'flex-end' : 'flex-start' }}>
          <span style={{ fontSize: td.fontSize, fontWeight: td.bold ? 'bold' : 'normal', color: td.color }}>
            {td.text}
          </span>
        </div>
      );
    case 'text':
      const txd = d as TextData;
      return (
        <div key={component.id} style={{ ...style, fontSize: txd.fontSize, color: txd.color, whiteSpace: 'pre-wrap', wordBreak: 'break-word', padding: 4 }}>
          {txd.text}
        </div>
      );
    case 'itinerary':
      const itd = d as ItineraryData;
      return (
        <div key={component.id} style={style} className="bg-blue-50 rounded p-2 text-xs overflow-auto">
          <div className="font-bold mb-1">{itd.title || '日程表'}</div>
          <table className="w-full">
            <tbody>
              {itd.rows.map((r, i) => (
                <tr key={i}><td className="font-medium pr-2 whitespace-nowrap">{r.date}</td><td>{r.schedule}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'location':
      const ld = d as LocationData;
      return (
        <div key={component.id} style={style} className="bg-green-50 rounded p-2 text-xs">
          <div className="font-bold">📍 {ld.name}</div>
          {ld.address && <div className="text-gray-500">{ld.address}</div>}
          {ld.memo && <div className="mt-1">{ld.memo}</div>}
          {ld.address && (
            <a href={`https://www.google.com/maps/search/${encodeURIComponent(ld.address)}`} target="_blank" rel="noreferrer"
              className="text-blue-500 underline mt-1 block">地図を見る</a>
          )}
        </div>
      );
    case 'expense':
      return (
        <div key={component.id} style={style} className="bg-yellow-50 rounded overflow-auto">
          <ExpensePreview data={d as ExpenseData} />
        </div>
      );
    case 'weather':
      const wd = d as WeatherData;
      return (
        <div key={component.id} style={style} className="bg-sky-50 rounded p-2 text-center text-xs flex flex-col items-center justify-center">
          <div className="text-3xl">{WEATHER_ICONS[wd.weather] || '🌤'}</div>
          {wd.date && <div className="font-medium">{wd.date}</div>}
          {wd.temperature && <div className="text-gray-500">{wd.temperature}</div>}
          {wd.memo && <div>{wd.memo}</div>}
        </div>
      );
    case 'rating':
      const rd = d as RatingData;
      return (
        <div key={component.id} style={style} className="bg-pink-50 rounded p-2 text-xs">
          <div className="font-bold">{rd.name}</div>
          <div className="text-yellow-400">{'★'.repeat(rd.rating)}{'☆'.repeat(5 - rd.rating)}</div>
          {rd.comment && <div className="text-gray-600 mt-1">{rd.comment}</div>}
        </div>
      );
    case 'divider':
      const dd = d as DividerData;
      return (
        <div key={component.id} style={{ ...style, display: 'flex', alignItems: 'center' }}>
          <div style={{ width: '100%', borderBottom: `2px ${dd.style === 'dashed' ? 'dashed' : dd.style === 'wavy' ? 'solid' : 'solid'} ${dd.color}` }} />
        </div>
      );
    case 'decoration':
      const dec = d as DecorationData;
      return (
        <div key={component.id} style={{ ...style, display: 'flex', alignItems: 'center', justifyContent: 'center', color: dec.color, fontSize: Math.min(component.width, component.height) * 0.6 }}>
          {dec.icon}
        </div>
      );
    default:
      return <div key={component.id} style={style} />;
  }
}
