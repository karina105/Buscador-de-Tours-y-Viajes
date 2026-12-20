import { Globe, Search, Loader2, Upload, RefreshCw } from 'lucide-react';
import { useRef, type ChangeEvent, type FormEvent } from 'react';
import {
  LANGUAGE_OPTIONS,
  type LanguageCode,
  type UiDictionary,
} from '../i18n/translations.ts';
import { SECTOR_PRESETS } from '../utils/sectorMedia.ts';

interface SearchControlsProps {
  region: string;
  sector: string;
  fecha: string;
  language: LanguageCode;
  isTranslating: boolean;
  isLoadingPhotos: boolean;
  realPhotosRegion: string | null;
  selectedImageId: string;
  hasCustomImage: boolean;
  isLoading: boolean;
  t: UiDictionary;
  onRegionChange: (value: string) => void;
  onSectorChange: (value: string) => void;
  onFechaChange: (value: string) => void;
  onLanguageChange: (code: LanguageCode) => void;
  onRefreshRealPhotos: () => void;
  onSelectPresetImage: (presetId: string, sectorLabel?: string) => void;
  onUploadCustomImage: (dataUrl: string, fileName: string) => void;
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
  language,
  isTranslating,
  isLoadingPhotos,
  realPhotosRegion,
  selectedImageId,
  hasCustomImage,
  isLoading,
  t,
  onRegionChange,
  onSectorChange,
  onFechaChange,
  onLanguageChange,
  onRefreshRealPhotos,
  onSelectPresetImage,
  onUploadCustomImage,
  onSubmit,
}: SearchControlsProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        onUploadCustomImage(reader.result, file.name);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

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

        <div className="mt-4 pt-3 border-t border-[#E5E5E5] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium tracking-[0.06em] uppercase text-[#555555] mr-1.5">
              {realPhotosRegion
                ? `${t.realPhotosActiveLabel} ${realPhotosRegion}:`
                : t.galleryLabel}
            </span>
            <button
              type="button"
              onClick={onRefreshRealPhotos}
              disabled={isLoadingPhotos || !region.trim()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[12px] font-medium rounded-none border bg-[#0D0D0D] text-white border-[#0D0D0D] hover:bg-[#2B2B2B] transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              {isLoadingPhotos ? (
                <Loader2 className="w-3 h-3 animate-spin shrink-0" aria-hidden="true" />
              ) : (
                <RefreshCw className="w-3 h-3 shrink-0" aria-hidden="true" />
              )}
              <span>{isLoadingPhotos ? t.loadingRealPhotos : t.realPhotosButton}</span>
            </button>

            {SECTOR_PRESETS.map((preset) => {
              const label = t.sectors[preset.id]?.label ?? preset.label;
              const active =
                !hasCustomImage &&
                (selectedImageId === preset.id ||
                  sector.trim().toLowerCase() === label.toLowerCase());
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectPresetImage(preset.id, label)}
                  className={`px-2.5 py-1 text-[12px] font-medium rounded-none border transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#0D0D0D] text-white border-[#0D0D0D]'
                      : 'bg-white text-[#0D0D0D] border-[#E5E5E5] hover:border-[#0D0D0D]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <label
              htmlFor="select-language"
              className="inline-flex items-center gap-1.5 px-2.5 h-8 bg-[#F9F9F9] border border-[#E5E5E5] text-[12px] text-[#0D0D0D]"
            >
              <Globe className="w-3.5 h-3.5 text-[#555555] shrink-0" aria-hidden="true" />
              <span className="sr-only">{t.languageLabel}</span>
              <select
                id="select-language"
                value={language}
                disabled={isTranslating}
                onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
                className="bg-transparent text-[12px] font-medium text-[#0D0D0D] focus:outline-none cursor-pointer disabled:opacity-60"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.nativeName}
                  </option>
                ))}
              </select>
            </label>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="sr-only"
              aria-label={t.uploadPhoto}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`h-8 inline-flex items-center gap-1.5 px-3 text-[12px] font-medium rounded-none border transition-colors whitespace-nowrap ${
                hasCustomImage
                  ? 'bg-[#0D0D0D] text-white border-[#0D0D0D]'
                  : 'bg-[#F9F9F9] text-[#0D0D0D] border-[#E5E5E5] hover:border-[#0D0D0D]'
              }`}
            >
              <Upload className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{hasCustomImage ? t.changePhoto : t.uploadPhoto}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
