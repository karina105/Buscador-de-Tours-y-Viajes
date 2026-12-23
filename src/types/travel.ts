export interface SourceCitation {
  url: string;
  title?: string;
}

export interface TourItem {
  index: number;
  label: string;
  tour: string;
  precio: string;
  descripcion: string;
  sourceUrl: string | null;
  googleSearchUrl: string;
}

export interface SearchQuery {
  region: string;
  sector: string;
  fecha: string;
}

export interface SearchToursResponse {
  query: SearchQuery;
  tours: TourItem[];
  citations: SourceCitation[];
  stage1Text: string;
  stage2Text: string;
  fallback?: boolean;
  fallbackReason?: 'rate_limit' | 'timeout' | 'unavailable';
  message?: string;
  googleSearchUrl?: string;
  cached?: boolean;
}

export interface SectorPreset {
  id: string;
  label: string;
  keywords: string[];
  imageUrl: string;
  caption: string;
}

export interface DestinationPhoto {
  id: string;
  imageUrl: string;
  originalUrl: string;
  sourcePageUrl: string;
  label: string;
  caption: string;
  sourceName?: string;
}

export interface NewsItem {
  index: number;
  label: string;
  titulo: string;
  fecha: string;
  resumen: string;
  fuente: string;
  sourceUrl: string | null;
  googleSearchUrl: string;
}

export interface FallbackNewsCard {
  id: string;
  meta: string;
  title: string;
  summary: string;
  url: string;
}

export interface DestinationNewsResponse {
  query: SearchQuery;
  news: NewsItem[];
  citations: SourceCitation[];
  fallback?: boolean;
  fallbackReason?: 'rate_limit' | 'timeout' | 'unavailable';
  message?: string;
  fallbackCards?: FallbackNewsCard[];
  cached?: boolean;
}
