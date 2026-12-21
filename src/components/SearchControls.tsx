import { Search, Loader2 } from 'lucide-react';
import type { FormEvent } from 'react';
import type { LanguageCode, UiDictionary } from '../i18n/translations.ts';
import { SECTOR_PRESETS } from '../utils/sectorMedia.ts';

interface SearchControlsProps {
  region: string;
  sector: string;
  fecha: string;
  language: LanguageCode;
  hasSearched: boolean;
  isLoading: boolean;
  t: UiDictionary;
  onRegionChange: (value: string) => void;
  onSectorChange: (value: string) => void;
  onFechaChange: (value: string) => void;
  onSubmit: (e: FormEvent) => void;
}

const HERO_COPY: Record<LanguageCode, { title: string; subtitle: string }> = {
  es: {
    title: 'Descubre tu próximo destino',
    subtitle:
      'Explora tours reales, fotografías del lugar y noticias actualizadas en un solo sitio.',
  },
  en: {
    title: 'Discover your next destination',
    subtitle:
      'Explore real tours, destination photography, and fresh travel news in one place.',
  },
  pt: {
    title: 'Descubra seu próximo destino',
    subtitle:
      'Explore passeios reais, fotografias do lugar e notícias atualizadas em um só lugar.',
  },
  fr: {
    title: 'Découvrez votre prochaine destination',
    subtitle:
      'Explorez des excursions réelles, des photos du lieu et des actualités récentes au même endroit.',
  },
  it: {
    title: 'Scopri la tua prossima destinazione',
    subtitle:
      'Esplora tour reali, fotografie del luogo e notizie aggiornate in un unico spazio.',
  },
  de: {
    title: 'Entdecken Sie Ihr nächstes Reiseziel',
    subtitle:
      'Finden Sie echte Touren, Reisefotos und aktuelle Nachrichten an einem Ort.',
  },
};

const REGION_SUGGESTIONS = [
  'Cusco, Perú',
  'Patagonia, Chile',
  'Oaxaca, México',
  'Toscana, Italia',
  'Guanacaste, Costa Rica',
  'Mendoza, Argentina',
  'Kioto, Japón',
  'Río de Janeiro, Brasil',
  'Santorini, Grecia',
];

export function SearchControls({
  region,
  sector,
  fecha,
  language,
  hasSearched,
  isLoading,
  t,
  onRegionChange,
  onSectorChange,
  onFechaChange,
  onSubmit,
}: SearchControlsProps) {
  const heroCopy = HERO_COPY[language] ?? HERO_COPY.es;

  return (
    <section
      id="inicio"
      className={`w-full bg-[#F7F6F2] ${
        hasSearched ? 'pt-6 pb-4' : 'pt-14 pb-16 sm:pt-20 sm:pb-24'
      }`}
      aria-label={t.searchButton}
    >
      <div className="max-w-[1140px] mx-auto px-4 sm:px-6">
        {!hasSearched && (
          <div className="max-w-[680px] mx-auto text-center mb-8 sm:mb-10">
            <h1 className="font-serif text-[34px] sm:text-[46px] font-semibold leading-[1.12] tracking-[-0.02em] text-[#171C19] [text-wrap:balance]">
              {heroCopy.title}
            </h1>
            <p className="mt-3.5 text-[15px] sm:text-[17px] leading-[1.6] text-[#4A554F] [text-wrap:balance]">
              {heroCopy.subtitle}
            </p>
          </div>
        )}

        <div className={`editorial-card p-5 sm:p-7 ${!hasSearched ? 'max-w-[980px] mx-auto' : ''}`}>
          <form onSubmit={onSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
            <div className="md:col-span-4">
              <label
                htmlFor="input-region"
                className="block text-[12px] font-semibold text-[#2A322D] mb-1.5"
              >
                {t.regionLabel}
              </label>
              <input
                id="input-region"
                type="text"
                list="region-suggestions"
                value={region}
                onChange={(e) => onRegionChange(e.target.value)}
                placeholder={t.regionPlaceholder}
                maxLength={120}
                required
                className="w-full h-11 px-3.5 bg-[#FBFBF9] border border-[#DFDCD3] text-[14px] text-[#171C19] placeholder:text-[#6B746F] rounded-[10px] focus:border-[#1B4332] focus:bg-white focus:outline-none transition-colors"
              />
              <datalist id="region-suggestions">
                {REGION_SUGGESTIONS.map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
            </div>

            <div className="md:col-span-3">
              <label
                htmlFor="input-sector"
                className="block text-[12px] font-semibold text-[#2A322D] mb-1.5"
              >
                {t.sectorLabel}
              </label>
              <input
                id="input-sector"
                type="text"
                list="sector-suggestions"
                value={sector}
                onChange={(e) => onSectorChange(e.target.value)}
                placeholder={t.sectorPlaceholder}
                maxLength={80}
                className="w-full h-11 px-3.5 bg-[#FBFBF9] border border-[#DFDCD3] text-[14px] text-[#171C19] placeholder:text-[#6B746F] rounded-[10px] focus:border-[#1B4332] focus:bg-white focus:outline-none transition-colors"
              />
              <datalist id="sector-suggestions">
                {SECTOR_PRESETS.map((preset) => (
                  <option key={preset.id} value={t.sectors[preset.id]?.label ?? preset.label} />
                ))}
              </datalist>
            </div>

            <div className="md:col-span-3">
              <label
                htmlFor="input-fecha"
                className="block text-[12px] font-semibold text-[#2A322D] mb-1.5"
              >
                {t.dateLabel}
              </label>
              <input
                id="input-fecha"
                type="text"
                value={fecha}
                onChange={(e) => onFechaChange(e.target.value)}
                placeholder={t.datePlaceholder}
                maxLength={80}
                className="w-full h-11 px-3.5 bg-[#FBFBF9] border border-[#DFDCD3] text-[14px] text-[#171C19] placeholder:text-[#6B746F] rounded-[10px] focus:border-[#1B4332] focus:bg-white focus:outline-none transition-colors"
              />
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={isLoading || !region.trim()}
                className="w-full h-11 px-4 inline-flex items-center justify-center gap-2 bg-[#1B4332] text-white text-[13px] font-semibold tracking-[0.01em] rounded-[10px] hover:bg-[#143326] transition-colors disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shadow-[0_2px_8px_rgba(27,67,50,0.22)]"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                    <span>{t.searching}</span>
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t.searchButton}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
