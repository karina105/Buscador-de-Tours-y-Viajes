import { Search, Loader2 } from 'lucide-react';
import type { FormEvent } from 'react';
import type { UiDictionary } from '../i18n/translations.ts';
import { SECTOR_PRESETS } from '../utils/sectorMedia.ts';

interface SearchControlsProps {
  region: string;
  sector: string;
  fecha: string;
  isLoading: boolean;
  t: UiDictionary;
  onRegionChange: (value: string) => void;
  onSectorChange: (value: string) => void;
  onFechaChange: (value: string) => void;
  onSubmit: (e: FormEvent) => void;
}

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
  isLoading,
  t,
  onRegionChange,
  onSectorChange,
  onFechaChange,
  onSubmit,
}: SearchControlsProps) {
  return (
    <section
      id="inicio"
      className="w-full bg-white border-b border-[#E5E5E5]"
      aria-label={t.searchButton}
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-5">
        <form onSubmit={onSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4">
            <label
              htmlFor="input-region"
              className="block text-[11px] font-semibold tracking-[0.08em] uppercase text-[#555555] mb-1.5"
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
              className="w-full h-11 px-3 bg-white border border-[#C8C8C8] text-[14px] text-[#0D0D0D] placeholder:text-[#777777] rounded-none focus:border-[#0D0D0D] focus:outline-none transition-colors"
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
              className="block text-[11px] font-semibold tracking-[0.08em] uppercase text-[#555555] mb-1.5"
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
              className="w-full h-11 px-3 bg-white border border-[#C8C8C8] text-[14px] text-[#0D0D0D] placeholder:text-[#777777] rounded-none focus:border-[#0D0D0D] focus:outline-none transition-colors"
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
              className="block text-[11px] font-semibold tracking-[0.08em] uppercase text-[#555555] mb-1.5"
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
              className="w-full h-11 px-3 bg-white border border-[#C8C8C8] text-[14px] text-[#0D0D0D] placeholder:text-[#777777] rounded-none focus:border-[#0D0D0D] focus:outline-none transition-colors"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={isLoading || !region.trim()}
              className="w-full h-11 px-4 inline-flex items-center justify-center gap-2 bg-[#0D0D0D] text-white text-[13px] font-semibold tracking-[0.02em] border border-[#0D0D0D] rounded-none hover:bg-[#2B2B2B] transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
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
    </section>
  );
}
