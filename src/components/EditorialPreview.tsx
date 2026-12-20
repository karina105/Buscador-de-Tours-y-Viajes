import { ArrowRight, ArrowUpRight, AlertCircle, Loader2, Newspaper, RotateCcw } from 'lucide-react';
import type { UiDictionary } from '../i18n/translations.ts';
import type { NewsItem, SearchQuery, SourceCitation, TourItem } from '../types/travel.ts';
import { HeroCarousel, type HeroSlide } from './HeroCarousel.tsx';

interface EditorialPreviewProps {
  query: SearchQuery;
  slides: HeroSlide[];
  activeSlideIndex: number;
  isPlayingSlides: boolean;
  isLoadingPhotos: boolean;
  onChangeSlideIndex: (idx: number) => void;
  onTogglePlaySlides: () => void;
  tours: TourItem[];
  news: NewsItem[];
  citations: SourceCitation[];
  isLoading: boolean;
  isLoadingNews: boolean;
  isTranslating: boolean;
  error: string | null;
  newsError: string | null;
  translationError: string | null;
  t: UiDictionary;
  onRetry: () => void;
  onTriggerEmptySearch?: () => void;
}

export function EditorialPreview({
  query,
  slides,
  activeSlideIndex,
  isPlayingSlides,
  isLoadingPhotos,
  onChangeSlideIndex,
  onTogglePlaySlides,
  tours,
  news,
  citations,
  isLoading,
  isLoadingNews,
  isTranslating,
  error,
  newsError,
  translationError,
  t,
  onRetry,
}: EditorialPreviewProps) {
  const displayRegion = query.region.trim() || t.toDefine;
  const displaySector = query.sector.trim() || t.toDefine;
  const displayFecha = query.fecha.trim() || t.toDefine;

  const hasContent = tours.length > 0 || news.length > 0 || isLoading || isLoadingNews;

  return (
    <div className="w-full bg-white">
      {/* Sección Hero animada: fotografías limpias sin texto ni gradientes superpuestos */}
      <HeroCarousel
        slides={slides}
        activeIndex={activeSlideIndex}
        isPlaying={isPlayingSlides}
        isLoadingPhotos={isLoadingPhotos}
        onChangeIndex={onChangeSlideIndex}
        onTogglePlay={onTogglePlaySlides}
        fallbackTitle={displayRegion}
        t={t}
      />

      {/* Barra de Contexto justo debajo de la galería */}
      <div className="w-full bg-[#F1F1F1] border-b border-[#E5E5E5]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="text-[12px] font-semibold tracking-[0.06em] uppercase text-[#0D0D0D] flex flex-wrap items-center gap-y-1">
            <span>
              {t.contextDestination}: {displayRegion}
            </span>
            <span className="mx-2.5 text-[#555555] font-normal" aria-hidden="true">
              |
            </span>
            <span>
              {t.contextEnvironment}: {displaySector}
            </span>
            <span className="mx-2.5 text-[#555555] font-normal" aria-hidden="true">
              |
            </span>
            <span>
              {t.contextDate}: {displayFecha}
            </span>
          </div>

          {isTranslating && (
            <div className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#555555]">
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
              <span>{t.translating}</span>
            </div>
          )}
        </div>
      </div>

      {/* Aviso si falla la traducción de tours */}
      {translationError && (
        <div className="w-full bg-[#F9F9F9] border-b border-[#E5E5E5]">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-3 flex items-center gap-2.5 text-[13px] text-[#0D0D0D]">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              <strong>{t.translationErrorHeading}:</strong> {translationError}
            </span>
          </div>
        </div>
      )}

      {/* Mensaje de error si falla la consulta en tiempo real */}
      {error && (
        <div className="w-full bg-[#F9F9F9] border-b border-[#E5E5E5]">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-[#0D0D0D] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-[14px] font-semibold text-[#0D0D0D]">{t.errorHeading}</p>
                <p className="mt-0.5 text-[13px] text-[#555555]">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-2 px-4 py-2 text-[12px] font-semibold bg-white text-[#0D0D0D] border border-[#0D0D0D] rounded-none hover:bg-[#0D0D0D] hover:text-white transition-colors shrink-0 self-start sm:self-center"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.retry}</span>
            </button>
          </div>
        </div>
      )}

      {/* Feed de Experiencias: 3 bloques verticales apilados en una sola columna */}
      <main className="w-full bg-white">
        {isLoading ? (
          <div>
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className={`w-full border-b border-[#E5E5E5] ${
                  idx % 2 === 1 ? 'bg-[#F9F9F9]' : 'bg-white'
                }`}
              >
                <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-9">
                  <div className="max-w-[780px] animate-pulse">
                    <div className="h-3 w-16 bg-[#E5E5E5] mb-4" />
                    <div className="h-7 w-3/4 bg-[#E5E5E5] mb-3" />
                    <div className="h-6 w-40 bg-[#E5E5E5] mb-4" />
                    <div className="h-4 w-full bg-[#E5E5E5] mb-2" />
                    <div className="h-4 w-5/6 bg-[#E5E5E5] mb-5" />
                    <div className="h-4 w-44 bg-[#E5E5E5]" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : tours.length > 0 ? (
          <div className={isTranslating ? 'opacity-60 transition-opacity duration-200' : 'opacity-100 transition-opacity duration-200'}>
            {tours.map((item, idx) => {
              const isAlt = idx % 2 === 1;
              return (
                <article
                  key={`${item.index}-${item.tour}`}
                  className={`w-full border-b border-[#E5E5E5] ${
                    isAlt ? 'bg-[#F9F9F9]' : 'bg-white'
                  }`}
                >
                  <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-9">
                    <div className="max-w-[780px]">
                      <div className="font-mono tabular-nums text-[12px] font-medium tracking-[0.1em] text-[#555555] mb-3">
                        {item.label}
                      </div>

                      <h2 className="font-serif text-[22px] sm:text-[26px] font-bold leading-[1.25] text-[#0D0D0D] mb-3 [text-wrap:balance]">
                        {item.tour}
                      </h2>

                      <div className="inline-block px-2.5 py-1 bg-[#F1F1F1] text-[#0D0D0D] text-[13px] font-bold tabular-nums mb-4">
                        {item.precio}
                      </div>

                      <p className="text-[15px] leading-[1.68] text-[#2B2B2B] max-w-[68ch] mb-5">
                        {item.descripcion}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                        <a
                          href={item.googleSearchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#0D0D0D] border-b border-[#0D0D0D] pb-0.5 hover:text-[#555555] hover:border-[#555555] transition-colors"
                        >
                          <span>{t.viewDetails}</span>
                          <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        </a>

                        {item.sourceUrl && (
                          <a
                            href={item.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[12px] font-medium text-[#555555] hover:text-[#0D0D0D] transition-colors"
                          >
                            <span>{t.verifiedSource}</span>
                            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : !hasContent ? (
          <div className="w-full bg-white">
            <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 border-b border-[#E5E5E5]">
              <div className="max-w-[660px]">
                <p className="font-mono tabular-nums text-[12px] tracking-[0.1em] text-[#555555] mb-3">
                  01 — 03
                </p>
                <h2 className="font-serif text-[26px] sm:text-[30px] font-semibold leading-[1.2] text-[#0D0D0D] mb-3 [text-wrap:balance]">
                  {t.emptyHeadline}
                </h2>
                <p className="text-[15px] leading-[1.65] text-[#555555]">
                  {t.emptyBody}
                </p>
              </div>
            </div>

            {t.emptySteps.map((stepText, idx) => (
              <div
                key={idx}
                className={`w-full border-b border-[#E5E5E5] ${
                  idx % 2 === 1 ? 'bg-[#F9F9F9]' : 'bg-white'
                }`}
              >
                <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-6">
                  <span className="font-mono tabular-nums text-[12px] tracking-[0.1em] text-[#555555] shrink-0">
                    {`0${idx + 1} / 03`}
                  </span>
                  <span className="text-[14px] text-[#555555]">{stepText}</span>
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {/* Sección de Noticias del Destino y Tours con enlaces a Google */}
        {(isLoadingNews || news.length > 0 || newsError) && (
          <section
            aria-label={t.newsSectionTitle}
            className={`w-full bg-white ${
              isTranslating ? 'opacity-60 transition-opacity duration-200' : ''
            }`}
          >
            <div className="w-full bg-[#F9F9F9] border-b border-[#E5E5E5]">
              <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.1em] uppercase text-[#555555] mb-1.5">
                    <Newspaper className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{t.newsSectionKicker}</span>
                  </p>
                  <h2 className="font-serif text-[22px] sm:text-[26px] font-bold text-[#0D0D0D] leading-[1.2]">
                    {t.newsSectionTitle}
                  </h2>
                </div>
                {isLoadingNews && (
                  <div className="inline-flex items-center gap-1.5 text-[12px] text-[#555555]">
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
                    <span>{t.newsLoadingText}</span>
                  </div>
                )}
              </div>
            </div>

            {isLoadingNews ? (
              <div>
                {[0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    className={`w-full border-b border-[#E5E5E5] ${
                      idx % 2 === 1 ? 'bg-[#F9F9F9]' : 'bg-white'
                    }`}
                  >
                    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-7">
                      <div className="max-w-[780px] animate-pulse">
                        <div className="h-3 w-48 bg-[#E5E5E5] mb-3" />
                        <div className="h-6 w-4/5 bg-[#E5E5E5] mb-3" />
                        <div className="h-4 w-full bg-[#E5E5E5] mb-2" />
                        <div className="h-4 w-2/3 bg-[#E5E5E5]" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : news.length > 0 ? (
              <div className="divide-y divide-[#E5E5E5] border-b border-[#E5E5E5]">
                {news.map((item, idx) => (
                  <article
                    key={`${item.index}-${item.titulo}`}
                    className={`w-full ${idx % 2 === 1 ? 'bg-[#F9F9F9]' : 'bg-white'}`}
                  >
                    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-7">
                      <div className="max-w-[780px]">
                        <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#555555] mb-2.5">
                          <span className="font-mono tabular-nums tracking-[0.08em]">
                            {item.label}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-[#0D0D0D]">{item.fuente}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.fecha}</span>
                        </div>

                        <h3 className="font-serif text-[20px] sm:text-[22px] font-bold leading-[1.3] text-[#0D0D0D] mb-2.5 [text-wrap:balance]">
                          {item.titulo}
                        </h3>

                        <p className="text-[14px] leading-[1.65] text-[#2B2B2B] max-w-[68ch] mb-4">
                          {item.resumen}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                          <a
                            href={item.googleSearchUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#0D0D0D] border-b border-[#0D0D0D] pb-0.5 hover:text-[#555555] hover:border-[#555555] transition-colors"
                          >
                            <span>{t.newsViewOnGoogle}</span>
                            <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          </a>

                          {item.sourceUrl && (
                            <a
                              href={item.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[12px] font-medium text-[#555555] hover:text-[#0D0D0D] transition-colors"
                            >
                              <span>{t.verifiedSource}</span>
                              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="w-full border-b border-[#E5E5E5] bg-white">
                <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 text-[13px] text-[#555555]">
                  {newsError || t.newsEmptyHint}
                </div>
              </div>
            )}
          </section>
        )}

        {citations.length > 0 && (
          <section
            aria-label={t.verifiedSourcesHeading}
            className="w-full bg-white border-b border-[#E5E5E5]"
          >
            <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6">
              <p className="text-[11px] font-semibold tracking-[0.08em] uppercase text-[#555555] mb-3">
                {t.verifiedSourcesHeading}
              </p>
              <div className="flex flex-wrap gap-x-6 gap-y-2">
                {citations.slice(0, 6).map((citation) => (
                  <a
                    key={citation.url}
                    href={citation.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[12px] text-[#555555] hover:text-[#0D0D0D] underline underline-offset-4 decoration-[#C8C8C8] hover:decoration-[#0D0D0D] transition-colors max-w-[320px] truncate"
                  >
                    <span className="truncate">
                      {citation.title || citation.url.replace(/^https?:\/\/(www\.)?/, '')}
                    </span>
                    <ArrowUpRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
