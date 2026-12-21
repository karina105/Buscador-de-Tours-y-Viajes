import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { EditorialPreview } from './components/EditorialPreview.tsx';
import { Header } from './components/Header.tsx';
import type { HeroSlide } from './components/HeroCarousel.tsx';
import { SearchControls } from './components/SearchControls.tsx';
import {
  TRANSLATIONS,
  type LanguageCode,
} from './i18n/translations.ts';
import type {
  DestinationNewsResponse,
  DestinationPhoto,
  NewsItem,
  SearchQuery,
  SearchToursResponse,
  TourItem,
} from './types/travel.ts';
import { matchSectorPreset, SECTOR_PRESETS } from './utils/sectorMedia.ts';

interface LocalizedContentSnapshot {
  query: SearchQuery;
  tours: TourItem[];
  news: NewsItem[];
}

export default function App() {
  const [language, setLanguage] = useState<LanguageCode>('es');
  const t = TRANSLATIONS[language];

  // Empty inputs on boot so only clean watermark placeholders ('Ej, Perú', etc.) appear
  const [region, setRegion] = useState('');
  const [sector, setSector] = useState('');
  const [fecha, setFecha] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  const [realPhotos, setRealPhotos] = useState<DestinationPhoto[]>([]);
  const [isLoadingPhotos, setIsLoadingPhotos] = useState(false);
  const photoRequestIdRef = useRef(0);

  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [isPlayingSlides, setIsPlayingSlides] = useState(true);

  const [baseResult, setBaseResult] = useState<SearchToursResponse | null>(null);
  const [baseNews, setBaseNews] = useState<NewsItem[]>([]);
  const [isLoadingNews, setIsLoadingNews] = useState(false);
  const [newsError, setNewsError] = useState<string | null>(null);
  const newsRequestIdRef = useRef(0);
  const baseNewsRef = useRef<NewsItem[]>([]);

  const [translatedCache, setTranslatedCache] = useState<
    Partial<Record<LanguageCode, LocalizedContentSnapshot>>
  >({});
  const [isTranslating, setIsTranslating] = useState(false);
  const [translationError, setTranslationError] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync <html lang="..."> when switching languages
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const fetchRealPhotos = useCallback(
    async (targetRegion: string, targetSector: string, targetLang: LanguageCode) => {
      const cleanRegion = targetRegion.trim();
      if (!cleanRegion) return;

      const reqId = ++photoRequestIdRef.current;
      setIsLoadingPhotos(true);
      try {
        const res = await fetch('/api/destination-photos', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            region: cleanRegion,
            sector: targetSector.trim(),
            language: targetLang,
          }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as { region?: string; photos?: DestinationPhoto[] };
        if (reqId !== photoRequestIdRef.current) return;

        if (Array.isArray(data.photos) && data.photos.length > 0) {
          setRealPhotos(data.photos);
          setActiveSlideIndex(0);
        } else {
          setRealPhotos([]);
        }
      } catch {
        // Keep current gallery cleanly if photo lookup temporarily fails
      } finally {
        if (reqId === photoRequestIdRef.current) {
          setIsLoadingPhotos(false);
        }
      }
    },
    []
  );

  // Sync fallback preset when sector changes before real photos are loaded
  useEffect(() => {
    if (realPhotos.length > 0) return;
    if (!sector.trim() && !region.trim()) return;
    const matched = matchSectorPreset(sector, region);
    const idx = SECTOR_PRESETS.findIndex((p) => p.id === matched.id);
    if (idx >= 0) {
      setActiveSlideIndex(idx);
    }
  }, [sector, region, realPhotos.length]);

  const slides: HeroSlide[] = useMemo(() => {
    const presetSlides: HeroSlide[] = SECTOR_PRESETS.map((preset) => ({
      id: preset.id,
      imageUrl: preset.imageUrl,
      label: t.sectors[preset.id]?.label ?? preset.label,
      caption: t.sectors[preset.id]?.caption ?? preset.caption,
      isRealPhoto: false,
    }));

    const destinationSlides: HeroSlide[] = realPhotos.map((photo) => ({
      id: photo.id,
      imageUrl: photo.imageUrl,
      label: photo.label,
      caption: photo.caption,
      sourcePageUrl: photo.sourcePageUrl,
      sourceName: photo.sourceName,
      isRealPhoto: true,
    }));

    return destinationSlides.length > 0 ? destinationSlides : presetSlides;
  }, [t, realPhotos]);

  const currentLocalizedSnapshot: LocalizedContentSnapshot | null = useMemo(() => {
    if (!baseResult) return null;
    const cached = translatedCache[language];
    if (!cached) {
      return {
        query: baseResult.query,
        tours: baseResult.tours,
        news: baseNews,
      };
    }
    return {
      ...cached,
      news: cached.news.length > 0 ? cached.news : baseNews,
    };
  }, [baseResult, baseNews, translatedCache, language]);

  const activeQuery: SearchQuery = currentLocalizedSnapshot?.query ?? {
    region: region.trim(),
    sector: sector.trim(),
    fecha: fecha.trim(),
  };

  const activeTours = currentLocalizedSnapshot?.tours ?? [];
  const activeNews = currentLocalizedSnapshot?.news ?? baseNews;

  const handleLanguageChange = async (nextLang: LanguageCode) => {
    setLanguage(nextLang);
    setTranslationError(null);

    if (!baseResult) return;
    if (translatedCache[nextLang]) return;

    setIsTranslating(true);
    try {
      const response = await fetch('/api/translate-tours', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetLanguage: nextLang,
          query: baseResult.query,
          tours: baseResult.tours,
          news: baseNews,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          typeof data?.error === 'string'
            ? data.error
            : TRANSLATIONS[nextLang].translationErrorHeading
        );
      }

      setTranslatedCache((prev) => ({
        ...prev,
        [nextLang]: {
          query: data.query as SearchQuery,
          tours: data.tours as TourItem[],
          news: Array.isArray(data.news) ? (data.news as NewsItem[]) : baseNews,
        },
      }));
    } catch (err) {
      setTranslationError(
        err instanceof Error ? err.message : TRANSLATIONS[nextLang].translationErrorHeading
      );
    } finally {
      setIsTranslating(false);
    }
  };

  const runNewsSearch = async (
    cleanRegion: string,
    cleanSector: string,
    cleanFecha: string,
    lang: LanguageCode
  ) => {
    const reqId = ++newsRequestIdRef.current;
    setIsLoadingNews(true);
    setNewsError(null);
    baseNewsRef.current = [];
    setBaseNews([]);

    try {
      const res = await fetch('/api/destination-news', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          region: cleanRegion,
          sector: cleanSector,
          fecha: cleanFecha,
          language: lang,
        }),
      });
      const data = (await res.json()) as Partial<DestinationNewsResponse> & { error?: string };
      if (reqId !== newsRequestIdRef.current) return;
      if (!res.ok) {
        throw new Error(data.error || TRANSLATIONS[lang].newsErrorText);
      }

      const items = Array.isArray(data.news) ? data.news : [];
      baseNewsRef.current = items;
      setBaseNews(items);
      setTranslatedCache((prev) => {
        const existing = prev[lang];
        if (!existing) return prev;
        return {
          ...prev,
          [lang]: { ...existing, news: items },
        };
      });
    } catch (err) {
      if (reqId !== newsRequestIdRef.current) return;
      setNewsError(err instanceof Error ? err.message : TRANSLATIONS[lang].newsErrorText);
    } finally {
      if (reqId === newsRequestIdRef.current) {
        setIsLoadingNews(false);
      }
    }
  };

  const runSearch = async () => {
    const cleanRegion = region.trim();
    const cleanSector = sector.trim() || t.optionalSectorFallback;
    const cleanFecha = fecha.trim() || t.optionalDateFallback;

    if (!cleanRegion) {
      setError(t.errorHeading);
      return;
    }

    setHasSearched(true);
    setIsLoading(true);
    setError(null);
    setTranslationError(null);

    // Fetch real sector-matched photos AND destination news in parallel with live tours
    void fetchRealPhotos(cleanRegion, sector.trim(), language);
    void runNewsSearch(cleanRegion, cleanSector, cleanFecha, language);

    try {
      const response = await fetch('/api/search-tours', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          region: cleanRegion,
          sector: cleanSector,
          fecha: cleanFecha,
          language,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(typeof data?.error === 'string' ? data.error : t.errorHeading);
      }

      const typed = data as SearchToursResponse;
      setBaseResult(typed);
      setTranslatedCache({
        [language]: {
          query: typed.query,
          tours: typed.tours,
          news: baseNewsRef.current,
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : t.errorHeading);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runSearch();
  };

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-[#171C19] flex flex-col">
      <Header
        language={language}
        isTranslating={isTranslating}
        onLanguageChange={(next) => void handleLanguageChange(next)}
        t={t}
      />

      <SearchControls
        region={region}
        sector={sector}
        fecha={fecha}
        language={language}
        hasSearched={hasSearched}
        isLoading={isLoading}
        t={t}
        onRegionChange={setRegion}
        onSectorChange={setSector}
        onFechaChange={setFecha}
        onSubmit={handleSubmit}
      />

      <div className="flex-1">
        <EditorialPreview
          query={activeQuery}
          slides={slides}
          activeSlideIndex={activeSlideIndex}
          isPlayingSlides={isPlayingSlides}
          isLoadingPhotos={isLoadingPhotos}
          onChangeSlideIndex={setActiveSlideIndex}
          onTogglePlaySlides={() => setIsPlayingSlides((p) => !p)}
          tours={activeTours}
          news={activeNews}
          language={language}
          isLoading={isLoading}
          isLoadingNews={isLoadingNews}
          isTranslating={isTranslating}
          error={error}
          newsError={newsError}
          translationError={translationError}
          hasSearched={hasSearched}
          t={t}
          onRetry={() => void runSearch()}
        />
      </div>

      <footer className="w-full bg-[#F7F6F2] border-t border-[#E6E3DB]">
        <div className="max-w-[1140px] mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#4A554F]">
          <span className="font-serif text-[14px] text-[#171C19]">Explora &amp; Viaja</span>
          <span>
            {currentLocalizedSnapshot
              ? `${currentLocalizedSnapshot.query.region} · ${currentLocalizedSnapshot.query.sector} · ${currentLocalizedSnapshot.query.fecha}`
              : t.footerTagline}
          </span>
        </div>
      </footer>
    </div>
  );
}
