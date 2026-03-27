// @ts-nocheck
import type { ComponentType, WeatherType } from '../../types';

export interface ComponentDef {
  type: ComponentType;
  label: string;
  icon: string;
  category: string;
  defaultWidth: number;
  defaultHeight: number;
  defaultData: object;
}

export const WEATHER_ICONS: Record<WeatherType, string> = {
  sunny: '☀️',
  cloudy: '☁️',
  rainy: '🌧️',
  snowy: '❄️',
  'partly-cloudy': '⛅',
};

export const DECORATION_ICONS = ['✈️', '📸', '🗺️', '🏝️', '🏔️', '🌸', '🍜', '🍻', '🎡', '🏛️', '🌊', '🌅', '⭐', '💫', '🎉', '🎊'];

export const COMPONENT_DEFS: ComponentDef[] = [
  {
    type: 'photo',
    label: '写真ブロック',
    icon: '📷',
    category: '写真・画像',
    defaultWidth: 300,
    defaultHeight: 220,
    defaultData: { imageId: undefined, caption: '' },
  },
  {
    type: 'ticket',
    label: 'チケット貼り付け',
    icon: '🎫',
    category: '写真・画像',
    defaultWidth: 280,
    defaultHeight: 160,
    defaultData: { imageId: undefined, label: 'チケット' },
  },
  {
    type: 'title',
    label: 'タイトル・見出し',
    icon: '🔤',
    category: 'テキスト',
    defaultWidth: 400,
    defaultHeight: 60,
    defaultData: { text: 'タイトル', fontSize: 28, bold: true, color: '#1f2937', align: 'center' },
  },
  {
    type: 'text',
    label: 'テキストボックス',
    icon: '📝',
    category: 'テキスト',
    defaultWidth: 350,
    defaultHeight: 150,
    defaultData: { text: 'ここにテキストを入力', fontSize: 14, color: '#374151' },
  },
  {
    type: 'itinerary',
    label: '日程表',
    icon: '📅',
    category: '旅行記録',
    defaultWidth: 400,
    defaultHeight: 200,
    defaultData: { title: '日程表', rows: [{ date: '1日目', schedule: '' }, { date: '2日目', schedule: '' }] },
  },
  {
    type: 'location',
    label: '訪問場所の記録',
    icon: '📍',
    category: '旅行記録',
    defaultWidth: 280,
    defaultHeight: 120,
    defaultData: { name: '場所名', address: '', memo: '' },
  },
  {
    type: 'expense',
    label: '費用メモ',
    icon: '💰',
    category: '旅行記録',
    defaultWidth: 300,
    defaultHeight: 180,
    defaultData: { title: '費用メモ', rows: [{ item: '交通費', amount: 0, memo: '' }], currency: '円' },
  },
  {
    type: 'weather',
    label: '天気記録',
    icon: '⛅',
    category: '旅行記録',
    defaultWidth: 140,
    defaultHeight: 140,
    defaultData: { date: '', weather: 'sunny', temperature: '', memo: '' },
  },
  {
    type: 'rating',
    label: '評価・星付け',
    icon: '⭐',
    category: '旅行記録',
    defaultWidth: 260,
    defaultHeight: 120,
    defaultData: { name: 'お店・スポット名', rating: 4, comment: '' },
  },
  {
    type: 'divider',
    label: '区切り線',
    icon: '〰️',
    category: '装飾',
    defaultWidth: 400,
    defaultHeight: 20,
    defaultData: { style: 'solid', color: '#d1d5db' },
  },
  {
    type: 'decoration',
    label: 'デコレーション',
    icon: '🎨',
    category: '装飾',
    defaultWidth: 80,
    defaultHeight: 80,
    defaultData: { icon: '✈️', color: '#f59e0b' },
  },
];

export const CATEGORIES = ['写真・画像', 'テキスト', '旅行記録', '装飾'];
