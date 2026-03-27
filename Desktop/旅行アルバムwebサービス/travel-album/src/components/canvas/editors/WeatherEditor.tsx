// @ts-nocheck
import type { WeatherData, WeatherType } from '../../../types';
import { WEATHER_ICONS } from '../componentDefs';

interface Props { data: WeatherData; onChange: (d: WeatherData) => void; isSelected: boolean; }

const WEATHERS: WeatherType[] = ['sunny', 'partly-cloudy', 'cloudy', 'rainy', 'snowy'];
const WEATHER_LABELS: Record<WeatherType, string> = { sunny: '晴れ', 'partly-cloudy': '晴れ時々曇り', cloudy: '曇り', rainy: '雨', snowy: '雪' };

export default function WeatherEditor({ data, onChange, isSelected }: Props) {
  return (
    <div className="w-full h-full bg-sky-50 rounded p-2 text-xs flex flex-col items-center justify-center" onClick={e => e.stopPropagation()}>
      <div className="text-4xl mb-1">{WEATHER_ICONS[data.weather]}</div>
      <div className="text-sky-700 font-medium">{WEATHER_LABELS[data.weather]}</div>
      {isSelected ? (
        <>
          <div className="flex gap-1 my-1">
            {WEATHERS.map(w => (
              <button key={w} onClick={e => { e.stopPropagation(); onChange({ ...data, weather: w }); }}
                className={`text-lg rounded p-0.5 ${data.weather === w ? 'bg-sky-200' : 'hover:bg-sky-100'}`}
                title={WEATHER_LABELS[w]}>{WEATHER_ICONS[w]}</button>
            ))}
          </div>
          <input type="text" value={data.date} onChange={e => onChange({ ...data, date: e.target.value })}
            placeholder="日付" className="w-full bg-white/60 border border-sky-200 rounded text-center focus:outline-none mb-1 px-1" />
          <input type="text" value={data.temperature || ''} onChange={e => onChange({ ...data, temperature: e.target.value })}
            placeholder="気温 (例: 28°C)" className="w-full bg-white/60 border border-sky-200 rounded text-center focus:outline-none px-1" />
        </>
      ) : (
        <>
          {data.date && <div className="text-gray-600 font-medium">{data.date}</div>}
          {data.temperature && <div className="text-gray-500">{data.temperature}</div>}
        </>
      )}
    </div>
  );
}
