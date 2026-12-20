import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { EditorialPreview } from './components/EditorialPreview.tsx';
import { Header } from './components/Header.tsx';
import type { HeroSlide } from './components/HeroCarousel.tsx';
import { PipelineInspector } from './components/PipelineInspector.tsx';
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
import {
  buildStandaloneHtml,
  imageUrlToCompactDataUri,
} from './utils/htmlExporter.ts';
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

  const [selectedPresetId, setSelectedPresetId] = useState<string>('montana');
  const [manualPresetLock, setManualPresetLock] = useState(false);
  const [customImageDataUrl, setCustomImageDataUrl] = useState<string | null>(null);
  const [customImageName, setCustomImageName] = useState<string>('');

  const [realPhotos, setRealPhotos] = useState<DestinationPhoto[]>([]);
  const [realPhotosRegion, setRealPhotosRegion] = useState<string | null>(null);
  const [isLoadingPhotos, setIsLoadingPhotos] = useState(false);
  const photoRequestIdRef = useRef(0);

  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [isPlayingSlides, setIsPlayingSlides] = useState(true);

  const [activeSection, setActiveSection] = useState<'vista' | 'flujo' | 'html'>('vista');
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
  const [isExporting, setIsExporting] = useState(false);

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
          setRealPhotosRegion(data.region || cleanRegion);
          setCustomImageDataUrl(null);
          setCustomImageName('');
          setActiveSlideIndex(0);
        } else {
          setRealPhotos([]);
          setRealPhotosRegion(null);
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

  // Sync fallback preset when sector changes if no real/custom photos are locked
  useEffect(() => {
    if (manualPresetLock || customImageDataUrl || realPhotos.length > 0) return;
    if (!sector.trim() && !region.trim()) return;
    const matched = matchSectorPreset(sector, region);
    setSelectedPresetId(matched.id);
    const idx = SECTOR_PRESETS.findIndex((p) => p.id === matched.id);
    if (idx >= 0) {
      setActiveSlideIndex(idx);
    }
  }, [sector, region, manualPresetLock, customImageDataUrl, realPhotos.length]);

  // Build ordered gallery slides: custom upload first -> real destination photos -> sector fallback presets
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
      isRealPhoto: true,
    }));

    if (customImageDataUrl) {
      return [
        {
          id: 'custom',
          imageUrl: customImageDataUrl,
          label: t.customPhotoLabel,
          caption: customImageName || t.customPhotoLabel,
          isRealPhoto: true,
        },
        ...(destinationSlides.length > 0 ? destinationSlides : presetSlides),
      ];
    }

    return destinationSlides.length > 0 ? destinationSlides : presetSlides;
  }, [t, realPhotos, customImageDataUrl, customImageName]);

  // Put currently active slide first when generating standalone HTML slideshow
  const orderedSlideUrls = useMemo(() => {
    if (slides.length === 0) return [];
    const safeIdx = activeSlideIndex % slides.length;
    const rotated = [...slides.slice(safeIdx), ...slides.slice(0, safeIdx)];
    return rotated.map((s) => s.imageUrl);
  }, [slides, activeSlideIndex]);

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

  const standaloneHtml = useMemo(() => {
    if (!currentLocalizedSnapshot) return '';
    return buildStandaloneHtml(
      currentLocalizedSnapshot.query,
      orderedSlideUrls,
      currentLocalizedSnapshot.tours,
      language,
      t,
      currentLocalizedSnapshot.news
    );
  }, [currentLocalizedSnapshot, orderedSlideUrls, language, t]);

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

    setIsLoading(true);
    setError(null);
    setTranslationError(null);
    setActiveSection('vista');

    // Run real sector-matched photos AND destination news in parallel with live tours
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

  const handleSelectPresetImage = (presetId: string, sectorLabel?: string) => {
    setCustomImageDataUrl(null);
    setCustomImageName('');
    setSelectedPresetId(presetId);
    setManualPresetLock(true);
    if (sectorLabel) {
      setSector(sectorLabel);
      if (region.trim()) {
        void fetchRealPhotos(region, sectorLabel, language);
      } else {
        setRealPhotos([]);
        setRealPhotosRegion(null);
        const idx = SECTOR_PRESETS.findIndex((p) => p.id === presetId);
        if (idx >= 0) setActiveSlideIndex(idx);
      }
    }
  };

  const handleUploadCustomImage = (dataUrl: string, fileName: string) => {
    setCustomImageDataUrl(dataUrl);
    setCustomImageName(fileName);
    setActiveSlideIndex(0);
  };

  const handleExportHtml = async () => {
    if (!currentLocalizedSnapshot) return;
    setIsExporting(true);
    try {
      const embeddedSlides = await Promise.all(
        orderedSlideUrls.map((url) => imageUrlToCompactDataUri(url, 1280))
      );
      const exportDoc = buildStandaloneHtml(
        currentLocalizedSnapshot.query,
        embeddedSlides,
        currentLocalizedSnapshot.tours,
        language,
        t,
        currentLocalizedSnapshot.news
      );

      const safeFileSlug =
        currentLocalizedSnapshot.query.region
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || 'destino';

      const blob = new Blob([exportDoc], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `explora-y-viaja-${safeFileSlug}-${language}.html`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-[#0D0D0D] flex flex-col">
      <Header
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        onExportHtml={() => void handleExportHtml()}
        canExport={Boolean(currentLocalizedSnapshot)}
        isExporting={isExporting}
        t={t}
      />

      <SearchControls
        region={region}
        sector={sector}
        fecha={fecha}
        language={language}
        isTranslating={isTranslating}
        isLoadingPhotos={isLoadingPhotos}
        realPhotosRegion={realPhotosRegion}
        selectedImageId={selectedPresetId}
        hasCustomImage={Boolean(customImageDataUrl)}
        isLoading={isLoading}
        t={t}
        onRegionChange={setRegion}
        onSectorChange={(value) => {
          setManualPresetLock(false);
          setSector(value);
        }}
        onFechaChange={setFecha}
        onLanguageChange={(next) => void handleLanguageChange(next)}
        onRefreshRealPhotos={() => void fetchRealPhotos(region, sector, language)}
        onSelectPresetImage={handleSelectPresetImage}
        onUploadCustomImage={handleUploadCustomImage}
        onSubmit={handleSubmit}
      />

      {/* Pestañas visibles en móvil */}
      <div className="md:hidden w-full bg-[#F9F9F9] border-b border-[#E5E5E5] px-4 py-2 flex items-center gap-4 overflow-x-auto">
        {(
          [
            ['vista', t.navWebPreview],
            ['flujo', t.navPipeline],
            ['html', t.navHtmlCode],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveSection(key)}
            className={`text-[12px] font-semibold pb-0.5 whitespace-nowrap shrink-0 border-b ${
              activeSection === key
                ? 'text-[#0D0D0D] border-[#0D0D0D]'
                : 'text-[#555555] border-transparent'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="flex-1">
        {activeSection === 'vista' ? (
          <EditorialPreview
            query={activeQuery}
            slides={slides}
            activeSlideIndex={activeSlideIndex}
            isPlayingSlides={isPlayingSlides}
            isLoadingPhotos={isLoadingPhotos}
            onChangeSlideIndex={(idx) => {
              setActiveSlideIndex(idx);
              const slide = slides[idx];
              if (slide && !slide.isRealPhoto && slide.id !== 'custom') {
                setSelectedPresetId(slide.id);
              }
            }}
            onTogglePlaySlides={() => setIsPlayingSlides((p) => !p)}
            tours={activeTours}
            news={activeNews}
            citations={baseResult?.citations ?? []}
            isLoading={isLoading}
            isLoadingNews={isLoadingNews}
            isTranslating={isTranslating}
            error={error}
            newsError={newsError}
            translationError={translationError}
            t={t}
            onRetry={() => void runSearch()}
          />
        ) : (
          <PipelineInspector
            mode={activeSection}
            hasResult={Boolean(currentLocalizedSnapshot)}
            query={activeQuery}
            tours={activeTours}
            standaloneHtml={standaloneHtml}
            onDownloadHtml={() => void handleExportHtml()}
            isExporting={isExporting}
            t={t}
          />
        )}
      </div>

      <footer className="w-full bg-white border-t border-[#E5E5E5]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#555555]">
          <span>Explora &amp; Viaja</span>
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
