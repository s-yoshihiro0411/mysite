// ─── Base Template IDs ────────────────────────────────────────────────────
export type BaseTemplateId =
  | 'full1' | '2h' | '2v' | '3x' | '4g' | '6g' | 'coll'
  | 'lr' | 'itin' | 'sched' | 'cost' | 'cover' | 'sum' | 'free';

// ─── Component Types ──────────────────────────────────────────────────────
export type ComponentType =
  | 'photo' | 'ticket' | 'title' | 'text'
  | 'itinerary' | 'location' | 'expense' | 'weather' | 'rating'
  | 'divider' | 'decoration';

export type FrameType = 'none' | 'film' | 'polaroid' | 'rounded' | 'circle' | 'shadow' | 'square';
export type FilterType = 'none' | 'mono' | 'sepia' | 'fade' | 'vintage' | 'vivid';
export type WeatherCondition = 'sunny' | 'cloudy' | 'rainy' | 'snowy' | 'partly-cloudy';

// ─── Component Data Types ─────────────────────────────────────────────────
export interface PhotoData {
  imageId?: string;
  frame: FrameType;
  filter: FilterType;
  opacity: number;
}

export interface TicketData {
  imageId?: string;
  label?: string;
  frame: FrameType;
  filter: FilterType;
  opacity: number;
}

export interface TitleData {
  text: string;
  font: string;
  fontSize: number;
  color: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  align: 'left' | 'center' | 'right';
  bgColor: string;
  opacity: number;
}

export interface TextData {
  text: string;
  font: string;
  fontSize: number;
  color: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  bgColor: string;
  opacity: number;
}

export interface ItineraryItem {
  time: string;
  place: string;
  note: string;
}

export interface ItineraryData {
  items: ItineraryItem[];
}

export interface LocationData {
  name: string;
  address: string;
  mapUrl: string;
}

export interface ExpenseItem {
  label: string;
  amount: number;
}

export interface ExpenseData {
  items: ExpenseItem[];
  currency: string;
}

export interface WeatherData {
  date: string;
  condition: WeatherCondition;
  tempHigh: number;
  tempLow: number;
  unit: 'C' | 'F';
}

export interface RatingData {
  label: string;
  score: number;
  maxScore: number;
}

export interface DividerData {
  style: 'line' | 'dots' | 'wave';
  color: string;
}

export interface DecorationData {
  decorType: 'sticker' | 'shape' | 'background';
  value: string;
  color: string;
  opacity: number;
}

export type ComponentData =
  | PhotoData | TicketData | TitleData | TextData
  | ItineraryData | LocationData | ExpenseData
  | WeatherData | RatingData | DividerData | DecorationData;

// ─── Canvas Component ─────────────────────────────────────────────────────
export interface CanvasComponent {
  id: string;
  pageId: string;
  type: ComponentType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
  data: ComponentData;
}

// ─── Page ─────────────────────────────────────────────────────────────────
export interface Page {
  id: string;
  albumId: string;
  order: number;
  name: string;
  baseTemplateId?: BaseTemplateId;
}

// ─── Album ────────────────────────────────────────────────────────────────
export interface Album {
  id: string;
  title: string;
  destination: string;
  startDate: string;
  endDate: string;
  coverImageId?: string;
  memo: string;
  createdAt: number;
  updatedAt: number;
}

// ─── My Template ──────────────────────────────────────────────────────────
export interface MyTemplate {
  id: string;
  name: string;
  memo: string;
  baseTemplateId: BaseTemplateId;
  components: Omit<CanvasComponent, 'pageId'>[];
  createdAt: number;
  updatedAt: number;
}

// ─── Image ────────────────────────────────────────────────────────────────
export interface ImageFile {
  id: string;
  name: string;
  data: Blob;
  uploadedAt: number;
}
