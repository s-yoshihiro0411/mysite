import { useState, useEffect } from 'react';
import { Image, MapPin } from 'lucide-react';
import type {
  CanvasComponent, PhotoData, TitleData, TextData, WeatherData,
  RatingData, DividerData, ItineraryData, LocationData, ExpenseData,
} from '../types';

function ImageLoader({ imageId }: { imageId: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let objUrl: string;
    import('../db').then(({ getImage }) => getImage(imageId)).then(img => {
      if (img) { objUrl = URL.createObjectURL(img.data); setUrl(objUrl); }
    });
    return () => { if (objUrl) URL.revokeObjectURL(objUrl); };
  }, [imageId]);
  return url
    ? <img src={url} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="" />
    : <div style={{ width: '100%', height: '100%', background: '#D4B896' }} />;
}

export function ComponentRenderer({ comp }: { comp: CanvasComponent }) {
  const base: React.CSSProperties = { width: '100%', height: '100%', overflow: 'hidden', borderRadius: 2 };

  if (comp.type === 'photo' || comp.type === 'ticket') {
    const d = comp.data as PhotoData;
    const frameStyles: Record<string, React.CSSProperties> = {
      film:     { border: '5px solid #1C1A17', borderTopWidth: 14, borderBottomWidth: 14 },
      polaroid: { border: '5px solid #FFFEFB', borderBottomWidth: 16, boxShadow: '0 4px 14px rgba(0,0,0,0.35)' },
      rounded:  { borderRadius: 12 },
      circle:   { borderRadius: '50%' },
      shadow:   { boxShadow: '0 8px 24px rgba(0,0,0,0.4)' },
      square:   { border: '2px solid #C8A97E' },
    };
    const filterStyles: Record<string, React.CSSProperties> = {
      mono:    { filter: 'grayscale(1)' },
      sepia:   { filter: 'sepia(0.8) contrast(1.05)' },
      fade:    { filter: 'brightness(1.1) saturate(0.6) contrast(0.9)' },
      vintage: { filter: 'sepia(0.35) contrast(1.1) brightness(0.93) saturate(0.9)' },
      vivid:   { filter: 'saturate(1.5) contrast(1.1)' },
    };
    return (
      <div style={{ ...base, ...(frameStyles[d.frame] ?? {}), ...(filterStyles[d.filter] ?? {}), opacity: (d.opacity ?? 100) / 100 }}>
        {d.imageId
          ? <ImageLoader imageId={d.imageId} />
          : <div style={{ width: '100%', height: '100%', background: 'linear-gradient(145deg,#9B8A70,#6B5040)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Image size={24} color="rgba(255,255,255,0.4)" /></div>
        }
      </div>
    );
  }

  if (comp.type === 'title') {
    const d = comp.data as TitleData;
    return (
      <div style={{ ...base, fontFamily: `'${d.font}', serif`, fontSize: d.fontSize, fontWeight: d.bold ? 700 : 400, fontStyle: d.italic ? 'italic' : 'normal', textDecoration: d.underline ? 'underline' : 'none', color: d.color, textAlign: d.align, background: d.bgColor || 'transparent', padding: '6px 8px', lineHeight: 1.2, opacity: (d.opacity ?? 100) / 100 }}>
        {d.text}
      </div>
    );
  }

  if (comp.type === 'text') {
    const d = comp.data as TextData;
    return (
      <div style={{ ...base, fontFamily: `'${d.font}', serif`, fontSize: d.fontSize, fontWeight: d.bold ? 700 : 400, fontStyle: d.italic ? 'italic' : 'normal', textDecoration: d.underline ? 'underline' : 'none', color: d.color, background: d.bgColor || 'rgba(245,239,230,0.94)', border: '1px solid rgba(200,169,126,0.32)', padding: '10px 12px', lineHeight: 1.65, opacity: (d.opacity ?? 100) / 100 }}>
        {d.text}
      </div>
    );
  }

  if (comp.type === 'weather') {
    const d = comp.data as WeatherData;
    const icons: Record<string, string> = { sunny: '☀️', cloudy: '☁️', rainy: '🌧️', snowy: '❄️', 'partly-cloudy': '⛅' };
    return (
      <div style={{ ...base, background: 'rgba(245,239,230,0.91)', border: '1px solid rgba(200,169,126,0.28)', padding: '8px 11px', display: 'flex', alignItems: 'center', gap: 8, fontFamily: "'Lato', sans-serif", fontSize: 12, color: '#3D2B1F' }}>
        <span style={{ fontSize: 20 }}>{icons[d.condition] ?? '☀️'}</span>
        <div>
          <div style={{ fontWeight: 700 }}>{d.tempHigh}° / {d.tempLow}° {d.unit}</div>
          {d.date && <div style={{ fontSize: 10, color: '#7A7065' }}>{d.date}</div>}
        </div>
      </div>
    );
  }

  if (comp.type === 'rating') {
    const d = comp.data as RatingData;
    return (
      <div style={{ ...base, background: 'rgba(245,239,230,0.91)', border: '1px solid rgba(200,169,126,0.28)', padding: '8px 11px', fontFamily: "'Lato', sans-serif" }}>
        <div style={{ fontSize: 12, color: '#3D2B1F', fontWeight: 700, marginBottom: 3 }}>{d.label}</div>
        <div style={{ display: 'flex', gap: 2 }}>
          {Array.from({ length: d.maxScore }).map((_, i) => <span key={i} style={{ color: i < d.score ? '#B5651D' : '#D4B896', fontSize: 14 }}>★</span>)}
        </div>
      </div>
    );
  }

  if (comp.type === 'divider') {
    const d = comp.data as DividerData;
    return (
      <div style={{ ...base, display: 'flex', alignItems: 'center' }}>
        <div style={{ width: '100%', height: 1, background: `linear-gradient(90deg, transparent, ${d.color}, transparent)` }} />
      </div>
    );
  }

  if (comp.type === 'itinerary') {
    const d = comp.data as ItineraryData;
    return (
      <div style={{ ...base, background: 'rgba(245,239,230,0.91)', border: '1px solid rgba(200,169,126,0.28)', padding: '10px 12px', fontFamily: "'Lato', sans-serif", fontSize: 11, color: '#3D2B1F' }}>
        {d.items.slice(0, 5).map((item, i) => (
          <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 5 }}>
            <span style={{ color: '#B5651D', minWidth: 40 }}>{item.time}</span>
            <span style={{ fontWeight: 600 }}>{item.place}</span>
          </div>
        ))}
      </div>
    );
  }

  if (comp.type === 'location') {
    const d = comp.data as LocationData;
    return (
      <div style={{ ...base, background: 'rgba(245,239,230,0.91)', border: '1px solid rgba(200,169,126,0.28)', padding: '8px 11px', display: 'flex', alignItems: 'center', gap: 7, fontFamily: "'Lato', sans-serif", fontSize: 11, color: '#3D2B1F' }}>
        <MapPin size={14} color="#B5651D" />
        <div>
          <div style={{ fontWeight: 700 }}>{d.name}</div>
          {d.address && <div style={{ fontSize: 10, color: '#7A7065' }}>{d.address}</div>}
        </div>
      </div>
    );
  }

  if (comp.type === 'expense') {
    const d = comp.data as ExpenseData;
    const total = d.items.reduce((s, i) => s + (i.amount || 0), 0);
    return (
      <div style={{ ...base, background: 'rgba(245,239,230,0.91)', border: '1px solid rgba(200,169,126,0.28)', padding: '8px 11px', fontFamily: "'Lato', sans-serif", fontSize: 11, color: '#3D2B1F' }}>
        {d.items.slice(0, 4).map((item, i) => (
          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
            <span>{item.label}</span><span>{item.amount.toLocaleString()} {d.currency}</span>
          </div>
        ))}
        <div style={{ borderTop: '1px solid rgba(200,169,126,0.3)', marginTop: 4, paddingTop: 4, fontWeight: 700, display: 'flex', justifyContent: 'space-between' }}>
          <span>合計</span><span>{total.toLocaleString()} {d.currency}</span>
        </div>
      </div>
    );
  }

  return <div style={{ ...base, background: '#EDE8E0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, color: '#7A7065' }}>{comp.type}</div>;
}
