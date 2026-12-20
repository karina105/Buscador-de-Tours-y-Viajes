import { ChevronLeft, ChevronRight, ExternalLink, Pause, Play } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { UiDictionary } from '../i18n/translations.ts';

export interface HeroSlide {
  id: string;
  imageUrl: string;
  label: string;
  caption: string;
  sourcePageUrl?: string;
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

  return (
    <section className="w-full bg-[#F1F1F1]" aria-label={t.heroAlt}>
      {/* Escenario visual puro: cero texto, gradientes o controles superpuestos */}
      <div className="relative w-full h-[260px] sm:h-[340px] lg:h-[380px] overflow-hidden bg-[#F1F1F1]">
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
                  alt={isActive ? t.heroAlt : ''}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedUrls((prev) => ({ ...prev, [slide.imageUrl]: true }))
                  }
                  className={`w-full h-full object-cover block ${
                    isActive && isPlaying ? 'hero-ken-burns-active' : ''
                  }`}
                />
              ) : (
                <div className="w-full h-full bg-[#F1F1F1] flex items-center justify-center px-6 text-center">
                  <div>
                    <p className="font-serif text-[20px] text-[#0D0D0D]">{fallbackTitle}</p>
                    <p className="mt-1 text-[12px] text-[#555555]">{slide.caption}</p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Controles minimalistas y crédito de la foto real ubicados debajo de la fotografía */}
      <div className="w-full bg-white border-b border-[#E5E5E5]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-2 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="font-mono tabular-nums text-[11px] font-medium tracking-[0.08em] text-[#555555] shrink-0">
              {`${String(safeIndex + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`}
            </span>
            <span className="text-[#C8C8C8] shrink-0" aria-hidden="true">
              ·
            </span>
            <span className="text-[12px] text-[#555555] truncate">
              {isLoadingPhotos
                ? t.loadingRealPhotos
                : `${currentSlide?.label} — ${currentSlide?.caption}`}
            </span>
            {currentSlide?.sourcePageUrl && !isLoadingPhotos && (
              <a
                href={currentSlide.sourcePageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden md:inline-flex items-center gap-1 text-[11px] text-[#555555] hover:text-[#0D0D0D] underline underline-offset-2 shrink-0"
              >
                <span>{t.sourceCreditLabel}</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            )}
          </div>

          {slides.length > 1 && (
            <div className="flex items-center gap-3 shrink-0">
              <div className="hidden sm:flex items-center gap-1" role="tablist" aria-label={t.galleryLabel}>
                {slides.map((slide, idx) => {
                  const active = idx === safeIndex;
                  return (
                    <button
                      key={`bar-${slide.id}`}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={`${idx + 1} ${t.slideOf} ${slides.length}: ${slide.label}`}
                      onClick={() => onChangeIndex(idx)}
                      className={`h-1.5 rounded-none transition-all duration-300 ${
                        active ? 'w-7 bg-[#0D0D0D]' : 'w-3.5 bg-[#D4D4D4] hover:bg-[#888888]'
                      }`}
                    />
                  );
                })}
              </div>

              <div className="flex items-center border border-[#E5E5E5] bg-white">
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label={t.prevSlide}
                  className="w-8 h-8 inline-flex items-center justify-center text-[#0D0D0D] hover:bg-[#F1F1F1] border-r border-[#E5E5E5] rounded-none transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onTogglePlay}
                  aria-label={isPlaying ? t.pauseSlides : t.playSlides}
                  className="w-8 h-8 inline-flex items-center justify-center text-[#0D0D0D] hover:bg-[#F1F1F1] border-r border-[#E5E5E5] rounded-none transition-colors"
                >
                  {isPlaying ? (
                    <Pause className="w-3 h-3" aria-hidden="true" />
                  ) : (
                    <Play className="w-3 h-3" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label={t.nextSlide}
                  className="w-8 h-8 inline-flex items-center justify-center text-[#0D0D0D] hover:bg-[#F1F1F1] rounded-none transition-colors"
                >
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
