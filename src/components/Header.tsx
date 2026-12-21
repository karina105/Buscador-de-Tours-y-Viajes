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
    <header className="w-full bg-[#F7F6F2] border-b border-[#E6E3DB]">
      <div className="max-w-[1140px] mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
        <a
          href="#inicio"
          className="font-serif text-[22px] sm:text-[24px] font-semibold tracking-[-0.01em] text-[#171C19] hover:text-[#1B4332] transition-colors whitespace-nowrap shrink-0"
        >
          Explora &amp; Viaja
        </a>

        <label
          htmlFor="select-language"
          className="inline-flex items-center gap-1.5 px-3 h-9 bg-white rounded-[10px] shadow-[0_1px_4px_rgba(23,28,25,0.06)] text-[13px] text-[#171C19] shrink-0"
        >
          <Globe className="w-3.5 h-3.5 text-[#1B4332] shrink-0" aria-hidden="true" />
          <span className="sr-only">{t.languageLabel}</span>
          <select
            id="select-language"
            value={language}
            disabled={isTranslating}
            onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
            className="bg-transparent text-[13px] font-medium text-[#171C19] focus:outline-none cursor-pointer disabled:opacity-60"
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
