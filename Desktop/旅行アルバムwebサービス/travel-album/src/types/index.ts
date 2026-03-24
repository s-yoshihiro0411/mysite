export type TemplateType = 'free' | 'daily' | 'scroll';

export type ComponentType =
  | 'photo'
  | 'ticket'
  | 'title'
  | 'text'
  | 'itinerary'
  | 'location'
  | 'expense'
  | 'weather'
  | 'rating'
  | 'divider'
  | 'decoration';

export interface Album {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  coverImageId?: string;
  template: TemplateType;
  createdAt: string;
  updatedAt: string;
}

export interface Page {
  id: string;
  albumId: string;
  order: number;
  name: string;
}

export interface CanvasComponent {
  id: string;
  pageId: string;
  type: ComponentType;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  data: ComponentData;
}

// --- Component Data Types ---
export interface PhotoData {
  imageId?: string;
  caption?: string;
}

export interface TicketData {
  imageId?: string;
  label?: string;
}

export interface TitleData {
  text: string;
  fontSize: number;
  bold: boolean;
  color: string;
  align: 'left' | 'center' | 'right';
}

export interface TextData {
  text: string;
  fontSize: number;
  color: string;
}

export interface ItineraryRow {
  date: string;
  schedule: string;
}

export interface ItineraryData {
  title: string;
  rows: ItineraryRow[];
}

export interface LocationData {
  name: string;
  address: string;
  memo: string;
}

export interface ExpenseRow {
  item: string;
  amount: number;
  memo: string;
}

export interface ExpenseData {
  title: string;
  rows: ExpenseRow[];
  currency: string;
}

export type WeatherType = 'sunny' | 'cloudy' | 'rainy' | 'snowy' | 'partly-cloudy';

export interface WeatherData {
  date: string;
  weather: WeatherType;
  temperature?: string;
  memo?: string;
}

export interface RatingData {
  name: string;
  rating: number;
  comment: string;
}

export interface DividerData {
  style: 'solid' | 'dashed' | 'wavy';
  color: string;
}

export interface DecorationData {
  icon: string;
  color: string;
}

export type ComponentData =
  | PhotoData
  | TicketData
  | TitleData
  | TextData
  | ItineraryData
  | LocationData
  | ExpenseData
  | WeatherData
  | RatingData
  | DividerData
  | DecorationData;

export interface ImageFile {
  id: string;
  name: string;
  data: Blob;
  uploadedAt: string;
}
