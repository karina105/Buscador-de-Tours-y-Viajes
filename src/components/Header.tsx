import { Globe } from 'lucide-react';
import {
  LANGUAGE_OPTIONS,
  type LanguageCode,
  type UiDictionary,
} from '../i18n/translations.ts';

interface HeaderProps {
  language: LanguageCode;
  isTranslating: boolean;
  onLanguageChange: (code: LanguageCode) => void;
  t: UiDictionary;
}

export function Header({
  language,
  isTranslating,
  onLanguageChange,
  t,
}: HeaderProps) {
  return (
    <header className="w-full bg-white border-b border-[#E5E5E5]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
        <a
          href="#inicio"
          className="text-[13px] font-bold tracking-[0.14em] text-[#0D0D0D] whitespace-nowrap shrink-0 uppercase"
        >
          {t.brandName}
        </a>

        <label
          htmlFor="select-language"
          className="inline-flex items-center gap-1.5 px-2.5 h-8 bg-[#F9F9F9] border border-[#E5E5E5] text-[12px] text-[#0D0D0D] shrink-0"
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
      </div>
    </header>
  );
}
