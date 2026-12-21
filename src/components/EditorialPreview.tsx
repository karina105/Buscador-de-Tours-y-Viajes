import { ArrowRight, AlertCircle, Loader2, Newspaper, RotateCcw } from 'lucide-react';
import type { LanguageCode, UiDictionary } from '../i18n/translations.ts';
import type { NewsItem, SearchQuery, TourItem } from '../types/travel.ts';
import {
  buildSimpleDestinationNewsUrl,
  buildTravelGoogleUrl,
  type TravelSearchIntent,
} from '../utils/formatter.ts';
import { buildEstimatedPrice } from '../utils/pricing.ts';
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
  language: LanguageCode;
  isLoading: boolean;
  isLoadingNews: boolean;
  isTranslating: boolean;
  error: string | null;
  newsError: string | null;
  translationError: string | null;
  t: UiDictionary;
  hasSearched: boolean;
  onRetry: () => void;
}

const QUIET_FALLBACK_NOTE: Record<LanguageCode, string> = {
  es: 'Mostrando accesos directos a Google; el resumen en vivo no está disponible por ahora.',
  en: 'Showing direct Google links; the live summary is unavailable right now.',
  pt: 'Mostrando atalhos diretos para o Google; o resumo ao vivo não está disponível no momento.',
  fr: 'Liens directs vers Google affichés ; le résumé en direct est indisponible pour le moment.',
  it: 'Accessi diretti a Google mostrati; il riepilogo dal vivo non è disponibile al momento.',
  de: 'Direkte Google-Links werden angezeigt; die Live-Zusammenfassung ist derzeit nicht verfügbar.',
};

interface QuickNewsCard {
  id: string;
  label: string;
  meta: string;
  title: string;
  summary: string;
  url: string;
}

function buildFilteredGoogleUrl(
  region: string,
  sector: string,
  fecha: string,
  language: LanguageCode,
  intent: TravelSearchIntent,
  queryText?: string
): string {
  return buildTravelGoogleUrl({
    region,
    sector,
    fecha,
    queryText,
    intent,
    language,
  });
}

function buildQuickSearchCards(
  region: string,
  sector: string,
  fecha: string,
  language: LanguageCode
): QuickNewsCard[] {
  const safeRegion = region.trim();
  const safeSector = sector.trim();
  const safeFecha = fecha.trim();
  const contextLabel = safeFecha || safeSector || safeRegion;

  const templates: Record<LanguageCode, QuickNewsCard[]> = {
    es: [
      {
        id: 'dest-news',
        label: '01 / 03',
        meta: `${safeRegion} · Viaje y temporada`,
        title: `Noticias de viaje en ${safeRegion}`,
        summary: `Novedades filtradas sobre turismo, parques y temporada ${safeFecha ? `(${safeFecha})` : ''} sin sucesos ni ruido.`.replace(/\s+/g, ' '),
        url: buildSimpleDestinationNewsUrl({
          region: safeRegion,
          sector: safeSector,
          fecha: safeFecha,
          language,
        }),
      },
      {
        id: 'sector-guide',
        label: '02 / 03',
        meta: `${safeSector || 'Rutas'} · ${safeRegion}`,
        title: `Guías, rutas y parques de ${safeSector || 'turismo'}`,
        summary: `Explora senderos, accesos, parques y recomendaciones actualizadas para visitar ${safeRegion}.`,
        url: buildFilteredGoogleUrl(safeRegion, safeSector, safeFecha, language, 'guide'),
      },
      {
        id: 'compare-ops',
        label: '03 / 03',
        meta: `${contextLabel} · Operadores`,
        title: `Comparar operadores e itinerarios`,
        summary: `Compara tours, rutas, agencias y rangos de precios estimados para ${safeRegion}${safeFecha ? ` en ${safeFecha}` : ''}.`,
        url: buildFilteredGoogleUrl(safeRegion, safeSector, safeFecha, language, 'compare'),
      },
    ],
    en: [
      {
        id: 'dest-news',
        label: '01 / 03',
        meta: `${safeRegion} · Travel & season`,
        title: `Travel news for ${safeRegion}`,
        summary: `Filtered tourism, park, and seasonal updates ${safeFecha ? `(${safeFecha})` : ''} without general noise.`.replace(/\s+/g, ' '),
        url: buildSimpleDestinationNewsUrl({
          region: safeRegion,
          sector: safeSector,
          fecha: safeFecha,
          language,
        }),
      },
      {
        id: 'sector-guide',
        label: '02 / 03',
        meta: `${safeSector || 'Routes'} · ${safeRegion}`,
        title: `${safeSector || 'Travel'} guides, trails & parks`,
        summary: `Browse current hiking routes, park access tips, and travel guides for ${safeRegion}.`,
        url: buildFilteredGoogleUrl(safeRegion, safeSector, safeFecha, language, 'guide'),
      },
      {
        id: 'compare-ops',
        label: '03 / 03',
        meta: `${contextLabel} · Operators`,
        title: `Compare operators & itineraries`,
        summary: `Compare local tour operators, routes, and estimated price ranges for ${safeRegion}${safeFecha ? ` in ${safeFecha}` : ''}.`,
        url: buildFilteredGoogleUrl(safeRegion, safeSector, safeFecha, language, 'compare'),
      },
    ],
    pt: [
      {
        id: 'dest-news',
        label: '01 / 03',
        meta: `${safeRegion} · Viagem e temporada`,
        title: `Notícias de viagem em ${safeRegion}`,
        summary: `Atualizações filtradas de turismo, parques e temporada ${safeFecha ? `(${safeFecha})` : ''} sem ruído geral.`.replace(/\s+/g, ' '),
        url: buildSimpleDestinationNewsUrl({
          region: safeRegion,
          sector: safeSector,
          fecha: safeFecha,
          language,
        }),
      },
      {
        id: 'sector-guide',
        label: '02 / 03',
        meta: `${safeSector || 'Rotas'} · ${safeRegion}`,
        title: `Guias, trilhas e parques de ${safeSector || 'turismo'}`,
        summary: `Consulte trilhas, acessos e guias práticos atualizados para conhecer ${safeRegion}.`,
        url: buildFilteredGoogleUrl(safeRegion, safeSector, safeFecha, language, 'guide'),
      },
      {
        id: 'compare-ops',
        label: '03 / 03',
        meta: `${contextLabel} · Operadoras`,
        title: `Comparar operadoras e roteiros`,
        summary: `Compare passeios, roteiros e faixas de preços estimados para ${safeRegion}${safeFecha ? ` em ${safeFecha}` : ''}.`,
        url: buildFilteredGoogleUrl(safeRegion, safeSector, safeFecha, language, 'compare'),
      },
    ],
    fr: [
      {
        id: 'dest-news',
        label: '01 / 03',
        meta: `${safeRegion} · Voyage et saison`,
        title: `Actualités voyage à ${safeRegion}`,
        summary: `Mises à jour filtrées sur le tourisme, les parcs et la saison ${safeFecha ? `(${safeFecha})` : ''}.`.replace(/\s+/g, ' '),
        url: buildSimpleDestinationNewsUrl({
          region: safeRegion,
          sector: safeSector,
          fecha: safeFecha,
          language,
        }),
      },
      {
        id: 'sector-guide',
        label: '02 / 03',
        meta: `${safeSector || 'Itinéraires'} · ${safeRegion}`,
        title: `Guides, sentiers et parcs (${safeSector || 'voyage'})`,
        summary: `Explorez les randonnées, accès aux parcs et guides pratiques pour ${safeRegion}.`,
        url: buildFilteredGoogleUrl(safeRegion, safeSector, safeFecha, language, 'guide'),
      },
      {
        id: 'compare-ops',
        label: '03 / 03',
        meta: `${contextLabel} · Opérateurs`,
        title: `Comparer opérateurs et itinéraires`,
        summary: `Comparez les agences, excursions et tarifs estimés pour ${safeRegion}${safeFecha ? ` en ${safeFecha}` : ''}.`,
        url: buildFilteredGoogleUrl(safeRegion, safeSector, safeFecha, language, 'compare'),
      },
    ],
    it: [
      {
        id: 'dest-news',
        label: '01 / 03',
        meta: `${safeRegion} · Viaggio e stagione`,
        title: `Notizie di viaggio su ${safeRegion}`,
        summary: `Aggiornamenti filtrati su turismo, parchi e stagione ${safeFecha ? `(${safeFecha})` : ''}.`.replace(/\s+/g, ' '),
        url: buildSimpleDestinationNewsUrl({
          region: safeRegion,
          sector: safeSector,
          fecha: safeFecha,
          language,
        }),
      },
      {
        id: 'sector-guide',
        label: '02 / 03',
        meta: `${safeSector || 'Percorsi'} · ${safeRegion}`,
        title: `Guide, sentieri e parchi (${safeSector || 'viaggi'})`,
        summary: `Esplora itinerari, accessi ai parchi e guide aggiornate per ${safeRegion}.`,
        url: buildFilteredGoogleUrl(safeRegion, safeSector, safeFecha, language, 'guide'),
      },
      {
        id: 'compare-ops',
        label: '03 / 03',
        meta: `${contextLabel} · Operatori`,
        title: `Confronta operatori e itinerari`,
        summary: `Confronta tour, agenzie e fasce di prezzo stimate per ${safeRegion}${safeFecha ? ` in ${safeFecha}` : ''}.`,
        url: buildFilteredGoogleUrl(safeRegion, safeSector, safeFecha, language, 'compare'),
      },
    ],
    de: [
      {
        id: 'dest-news',
        label: '01 / 03',
        meta: `${safeRegion} · Reise & Saison`,
        title: `Reisenachrichten für ${safeRegion}`,
        summary: `Gefilterte Updates zu Tourismus, Parks und Saison ${safeFecha ? `(${safeFecha})` : ''}.`.replace(/\s+/g, ' '),
        url: buildSimpleDestinationNewsUrl({
          region: safeRegion,
          sector: safeSector,
          fecha: safeFecha,
          language,
        }),
      },
      {
        id: 'sector-guide',
        label: '02 / 03',
        meta: `${safeSector || 'Routen'} · ${safeRegion}`,
        title: `Guides, Routen & Parks (${safeSector || 'Reisen'})`,
        summary: `Entdecken Sie Wanderwege, Parkzugänge und aktuelle Reiseführer für ${safeRegion}.`,
        url: buildFilteredGoogleUrl(safeRegion, safeSector, safeFecha, language, 'guide'),
      },
      {
        id: 'compare-ops',
        label: '03 / 03',
        meta: `${contextLabel} · Anbieter`,
        title: `Anbieter & Routen vergleichen`,
        summary: `Vergleichen Sie Touranbieter, Abläufe und geschätzte Preise für ${safeRegion}${safeFecha ? ` (${safeFecha})` : ''}.`,
        url: buildFilteredGoogleUrl(safeRegion, safeSector, safeFecha, language, 'compare'),
      },
    ],
  };

  return templates[language] ?? templates.es;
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
  language,
  isLoading,
  isLoadingNews,
  isTranslating,
  error,
  newsError,
  translationError,
  t,
  hasSearched,
  onRetry,
}: EditorialPreviewProps) {
  // Show photos, tours, and news ONLY after the visitor clicks "Buscar tours"
  if (!hasSearched) {
    return null;
  }

  const displayRegion = query.region.trim() || t.toDefine;
  const displaySector = query.sector.trim() || t.toDefine;
  const displayFecha = query.fecha.trim() || t.toDefine;

  const cleanRegion = query.region.trim() || displayRegion;
  const cleanSector = query.sector.trim();
  const cleanFecha = query.fecha.trim();

  const destinationNewsGoogleUrl = buildSimpleDestinationNewsUrl({
    region: cleanRegion,
    sector: cleanSector,
    fecha: cleanFecha,
    language,
  });

  const quickCards = buildQuickSearchCards(
    cleanRegion,
    cleanSector,
    cleanFecha,
    language
  );

  const fallbackPriceInfo = buildEstimatedPrice(null, displayFecha, displayRegion, language);
  const toursPriceGoogleUrl = buildFilteredGoogleUrl(
    cleanRegion,
    cleanSector,
    cleanFecha,
    language,
    'compare'
  );

  return (
    <main className="w-full bg-[#F7F6F2] pb-16">
      <div className="max-w-[1140px] mx-auto px-4 sm:px-6 space-y-6 pt-2">
        {/* Galería de fotografías reales del destino en tarjeta blanca de 14px */}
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

        {/* Franja de contexto editorial sin cajas innecesarias */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 py-1 text-[13px] text-[#4A554F]">
          <div className="flex flex-wrap items-center gap-y-1">
            <span>
              <strong className="font-semibold text-[#171C19]">{t.contextDestination}:</strong>{' '}
              {displayRegion}
            </span>
            <span className="mx-2.5 text-[#CFCBC0]" aria-hidden="true">
              ·
            </span>
            <span>
              <strong className="font-semibold text-[#171C19]">{t.contextEnvironment}:</strong>{' '}
              {displaySector}
            </span>
            <span className="mx-2.5 text-[#CFCBC0]" aria-hidden="true">
              ·
            </span>
            <span>
              <strong className="font-semibold text-[#171C19]">{t.contextDate}:</strong>{' '}
              {displayFecha}
            </span>
          </div>

          {isTranslating && (
            <div className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#1B4332]">
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
              <span>{t.translating}</span>
            </div>
          )}
        </div>

        {/* Aviso si falla la traducción */}
        {translationError && (
          <div className="editorial-card px-5 py-4 flex items-center gap-3 text-[13px] text-[#171C19]">
            <AlertCircle className="w-4 h-4 text-[#1B4332] shrink-0" aria-hidden="true" />
            <span>
              <strong>{t.translationErrorHeading}:</strong> {translationError}
            </span>
          </div>
        )}

        {/* Aviso discreto de una línea cuando el resumen en vivo no está disponible (incluyendo límite 429) */}
        {error && (
          <div className="space-y-4">
            <div className="px-1 flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#4A554F]">
              <span>{QUIET_FALLBACK_NOTE[language] ?? QUIET_FALLBACK_NOTE.es}</span>
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#1B4332] hover:underline shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.retry}</span>
              </button>
            </div>

            {tours.length === 0 && (
              <div className="editorial-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#4A554F]">
                    <span className="font-semibold text-[#1B4332]">
                      {fallbackPriceInfo.seasonLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{fallbackPriceInfo.currencyRefLabel}</span>
                  </div>
                  <p className="font-serif text-[20px] font-semibold text-[#171C19]">
                    {fallbackPriceInfo.unavailableLabel}
                  </p>
                  <p className="text-[13px] text-[#4A554F]">{fallbackPriceInfo.disclaimer}</p>
                </div>
                <a
                  href={toursPriceGoogleUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#1B4332] hover:bg-[#143326] text-white text-[13px] font-semibold rounded-[10px] transition-colors shrink-0 whitespace-nowrap self-start sm:self-center shadow-[0_2px_8px_rgba(27,67,50,0.18)]"
                >
                  <span>{t.newsViewOnGoogle}</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </a>
              </div>
            )}
          </div>
        )}

        {/* Tarjetas de Tours (01 / 03 – 03 / 03) */}
        {isLoading ? (
          <div className="space-y-4">
            {[0, 1, 2].map((idx) => (
              <div key={idx} className="editorial-card p-6 sm:p-8">
                <div className="max-w-[780px] animate-pulse">
                  <div className="h-3 w-16 bg-[#ECEAE3] rounded mb-4" />
                  <div className="h-7 w-3/4 bg-[#ECEAE3] rounded mb-3" />
                  <div className="h-4 w-36 bg-[#ECEAE3] rounded mb-4" />
                  <div className="h-4 w-full bg-[#ECEAE3] rounded mb-2" />
                  <div className="h-4 w-5/6 bg-[#ECEAE3] rounded mb-5" />
                  <div className="h-4 w-44 bg-[#ECEAE3] rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : tours.length > 0 ? (
          <section
            aria-label={t.searchButton}
            className={`space-y-4 ${
              isTranslating ? 'opacity-65 transition-opacity duration-200' : 'transition-opacity duration-200'
            }`}
          >
            {tours.map((item) => {
              const estPrice = buildEstimatedPrice(
                item.precio,
                displayFecha,
                displayRegion,
                language
              );
              const tourGoogleUrl = buildFilteredGoogleUrl(
                cleanRegion,
                cleanSector,
                cleanFecha,
                language,
                'tour',
                item.tour
              );
              const priceGoogleUrl = buildFilteredGoogleUrl(
                cleanRegion,
                cleanSector,
                cleanFecha,
                language,
                'compare',
                item.tour
              );

              return (
                <article
                  key={`${item.index}-${item.tour}`}
                  className="editorial-card-interactive p-6 sm:p-8"
                >
                  <div className="max-w-[780px]">
                    <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#4A554F] mb-2.5">
                      <span className="font-mono tabular-nums font-medium text-[#1B4332]">
                        {item.label}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#1B4332]">
                        {estPrice.seasonLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{estPrice.currencyRefLabel}</span>
                    </div>

                    <h2 className="font-serif text-[23px] sm:text-[27px] font-semibold leading-[1.24] text-[#171C19] mb-4 [text-wrap:balance]">
                      {item.tour}
                    </h2>

                    <div className="bg-[#F7F6F2] rounded-[10px] px-4 py-3 mb-4 space-y-1">
                      {estPrice.hasPrice ? (
                        <p className="text-[15px] font-bold text-[#171C19] tabular-nums">
                          {estPrice.amountLabel}
                        </p>
                      ) : (
                        <a
                          href={priceGoogleUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#1B4332] hover:underline"
                        >
                          <span>{estPrice.unavailableLabel}</span>
                          <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        </a>
                      )}
                      <p className="text-[12px] leading-[1.5] text-[#4A554F]">
                        {estPrice.disclaimer}
                      </p>
                    </div>

                    <p className="text-[15px] leading-[1.7] text-[#2A322D] max-w-[68ch] mb-5">
                      {item.descripcion}
                    </p>

                    <a
                      href={tourGoogleUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#1B4332] border-b border-[#1B4332]/40 pb-0.5 hover:border-[#1B4332] transition-colors"
                    >
                      <span>{t.viewDetails}</span>
                      <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                    </a>
                  </div>
                </article>
              );
            })}
          </section>
        ) : null}

        {/* Sección de Noticias: cuadrícula de tarjetas blancas de 14px con botón #1B4332 "Ver en Google" */}
        <section
          aria-label={t.newsSectionTitle}
          className={`pt-4 space-y-5 ${
            isTranslating ? 'opacity-65 transition-opacity duration-200' : 'transition-opacity duration-200'
          }`}
        >
          <div className="flex flex-wrap items-end justify-between gap-3 px-1">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[12px] font-medium tracking-[0.04em] uppercase text-[#1B4332] mb-1">
                <Newspaper className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t.newsSectionKicker}</span>
              </p>
              <h2 className="font-serif text-[24px] sm:text-[28px] font-semibold text-[#171C19] leading-[1.2]">
                {t.newsSectionTitle}
              </h2>
            </div>

            {isLoadingNews ? (
              <div className="inline-flex items-center gap-1.5 text-[13px] text-[#4A554F]">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1B4332] shrink-0" aria-hidden="true" />
                <span>{t.newsLoadingText}</span>
              </div>
            ) : (
              <a
                href={destinationNewsGoogleUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#1B4332] border-b border-[#1B4332]/40 pb-0.5 hover:border-[#1B4332] transition-colors shrink-0"
              >
                <span>{t.newsViewOnGoogle}</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </a>
            )}
          </div>

          {isLoadingNews ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[0, 1, 2].map((idx) => (
                <div key={idx} className="editorial-card p-6 flex flex-col h-full">
                  <div className="animate-pulse flex-1">
                    <div className="h-3 w-32 bg-[#ECEAE3] rounded mb-3" />
                    <div className="h-6 w-5/6 bg-[#ECEAE3] rounded mb-2" />
                    <div className="h-6 w-2/3 bg-[#ECEAE3] rounded mb-4" />
                    <div className="h-4 w-full bg-[#ECEAE3] rounded mb-2" />
                    <div className="h-4 w-4/5 bg-[#ECEAE3] rounded mb-6" />
                  </div>
                  <div className="h-10 w-36 bg-[#ECEAE3] rounded-[10px]" />
                </div>
              ))}
            </div>
          ) : news.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {news.map((item) => {
                const googleUrl = buildFilteredGoogleUrl(
                  cleanRegion,
                  cleanSector,
                  cleanFecha,
                  language,
                  'news',
                  item.titulo
                );
                return (
                  <article
                    key={`${item.index}-${item.titulo}`}
                    className="editorial-card-interactive p-6 flex flex-col h-full"
                  >
                    <div className="flex flex-wrap items-center gap-1.5 text-[12px] text-[#4A554F] mb-3">
                      <span className="font-medium text-[#171C19]">{item.fuente}</span>
                      {item.fecha && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{item.fecha}</span>
                        </>
                      )}
                    </div>

                    <h3 className="font-serif text-[20px] font-semibold leading-[1.3] text-[#171C19] mb-2.5 [text-wrap:balance]">
                      {item.titulo}
                    </h3>

                    <p className="text-[14px] leading-[1.65] text-[#2A322D] mb-6 flex-1">
                      {item.resumen}
                    </p>

                    <div className="mt-auto pt-1">
                      <a
                        href={googleUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#1B4332] hover:bg-[#143326] text-white text-[13px] font-semibold rounded-[10px] transition-colors whitespace-nowrap shadow-[0_2px_8px_rgba(27,67,50,0.18)]"
                      >
                        <span>{t.newsViewOnGoogle}</span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="space-y-4">
              {newsError && !error && (
                <p className="px-1 text-[13px] text-[#4A554F]">
                  {QUIET_FALLBACK_NOTE[language] ?? QUIET_FALLBACK_NOTE.es}
                </p>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {quickCards.map((card) => (
                  <article
                    key={card.id}
                    className="editorial-card-interactive p-6 flex flex-col h-full"
                  >
                    <p className="text-[12px] text-[#4A554F] mb-3">{card.meta}</p>

                    <h3 className="font-serif text-[20px] font-semibold leading-[1.3] text-[#171C19] mb-2.5 [text-wrap:balance]">
                      {card.title}
                    </h3>

                    <p className="text-[14px] leading-[1.65] text-[#2A322D] mb-6 flex-1">
                      {card.summary}
                    </p>

                    <div className="mt-auto pt-1">
                      <a
                        href={card.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#1B4332] hover:bg-[#143326] text-white text-[13px] font-semibold rounded-[10px] transition-colors whitespace-nowrap shadow-[0_2px_8px_rgba(27,67,50,0.18)]"
                      >
                        <span>{t.newsViewOnGoogle}</span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
