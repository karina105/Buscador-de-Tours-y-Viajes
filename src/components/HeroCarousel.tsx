import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { UiDictionary } from '../i18n/translations.ts';

export interface HeroSlide {
  id: string;
  imageUrl: string;
  label: string;
  caption: string;
  sourcePageUrl?: string;
  sourceName?: string;
  isRealPhoto?: boolean;
}

interface HeroCarouselProps {
  slides: HeroSlide[];
  activeIndex: number;
  isPlaying: boolean;
  isLoadingPhotos?: boolean;
  onChangeIndex: (nextIndex: number) => void;
  onTogglePlay: () => void;
  fallbackTitle: string;
  t: UiDictionary;
}

export function HeroCarousel({
  slides,
  activeIndex,
  isPlaying,
  isLoadingPhotos = false,
  onChangeIndex,
  onTogglePlay,
  fallbackTitle,
  t,
}: HeroCarouselProps) {
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});
  const safeIndex = activeIndex % Math.max(slides.length, 1);

  useEffect(() => {
    if (!isPlaying || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      onChangeIndex((safeIndex + 1) % slides.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [isPlaying, slides.length, safeIndex, onChangeIndex]);

  const currentSlide = slides[safeIndex];
  const handlePrev = () => onChangeIndex((safeIndex - 1 + slides.length) % slides.length);
  const handleNext = () => onChangeIndex((safeIndex + 1) % slides.length);

  // Single-line short credit: "Lugar, Estado/Provincia, País · Fuente: [Nombre]" only when verified attribution is required
  const shortCredit = currentSlide?.label?.trim() || fallbackTitle;
  const cleanCaption = currentSlide?.caption?.trim();
  const activeAltText =
    cleanCaption && cleanCaption !== shortCredit
      ? `${shortCredit} — ${cleanCaption}`
      : shortCredit;
  const cleanSourceName = currentSlide?.sourceName?.trim();
  const footerCredit = cleanSourceName
    ? `${shortCredit} · ${t.photoSourceLabel}: ${cleanSourceName}`
    : shortCredit;

  return (
    <section
      className="editorial-card overflow-hidden"
      aria-label={t.heroAlt}
    >
      {/* Escenario visual puro: cero texto, gradientes o controles superpuestos */}
      <div className="relative w-full h-[260px] sm:h-[360px] lg:h-[420px] overflow-hidden bg-[#ECEAE3]">
        {slides.map((slide, idx) => {
          const isActive = idx === safeIndex;
          const isFailed = failedUrls[slide.imageUrl];

          return (
            <div
              key={`${slide.id}-${slide.imageUrl}`}
              aria-hidden={!isActive}
              className={`absolute inset-0 transition-opacity duration-[900ms] ease-in-out ${
                isActive ? 'opacity-100 z-[1]' : 'opacity-0 z-0 pointer-events-none'
              }`}
            >
              {!isFailed ? (
                <img
                  src={slide.imageUrl}
                  alt={isActive ? activeAltText : ''}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedUrls((prev) => ({ ...prev, [slide.imageUrl]: true }))
                  }
                  className={`w-full h-full object-cover block ${
                    isActive && isPlaying ? 'hero-ken-burns-active' : ''
                  }`}
                />
              ) : (
                <div className="w-full h-full bg-[#ECEAE3] flex items-center justify-center px-6 text-center">
                  <p className="font-serif text-[22px] text-[#171C19]">{fallbackTitle}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Crédito corto de una línea y controles minimalistas debajo de la foto */}
      <div className="px-5 py-3.5 bg-white border-t border-[#ECEAE3] flex items-center justify-between gap-4">
        <span
          className="text-[13px] font-medium text-[#4A554F] truncate whitespace-nowrap"
          title={isLoadingPhotos ? undefined : footerCredit}
        >
          {isLoadingPhotos ? t.loadingRealPhotos : footerCredit}
        </span>

        {slides.length > 1 && (
          <div className="flex items-center gap-3 shrink-0">
            <div
              className="hidden sm:flex items-center gap-1.5"
              role="tablist"
              aria-label={t.galleryLabel}
            >
              {slides.map((slide, idx) => {
                const active = idx === safeIndex;
                return (
                  <button
                    key={`bar-${slide.id}`}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={slide.label}
                    onClick={() => onChangeIndex(idx)}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      active ? 'w-7 bg-[#1B4332]' : 'w-2 bg-[#CFCBC0] hover:bg-[#8E9B94]'
                    }`}
                  />
                );
              })}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handlePrev}
                aria-label={t.prevSlide}
                className="w-8 h-8 inline-flex items-center justify-center rounded-[8px] text-[#171C19] bg-[#F7F6F2] hover:bg-[#EAF0EC] hover:text-[#1B4332] transition-colors"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? t.pauseSlides : t.playSlides}
                className="w-8 h-8 inline-flex items-center justify-center rounded-[8px] text-[#171C19] bg-[#F7F6F2] hover:bg-[#EAF0EC] hover:text-[#1B4332] transition-colors"
              >
                {isPlaying ? (
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label={t.nextSlide}
                className="w-8 h-8 inline-flex items-center justify-center rounded-[8px] text-[#171C19] bg-[#F7F6F2] hover:bg-[#EAF0EC] hover:text-[#1B4332] transition-colors"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
