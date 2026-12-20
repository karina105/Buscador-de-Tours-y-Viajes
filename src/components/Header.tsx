import { Download } from 'lucide-react';
import type { UiDictionary } from '../i18n/translations.ts';

interface HeaderProps {
  activeSection: 'vista' | 'flujo' | 'html';
  onSelectSection: (section: 'vista' | 'flujo' | 'html') => void;
  onExportHtml: () => void;
  canExport: boolean;
  isExporting: boolean;
  t: UiDictionary;
}

export function Header({
  activeSection,
  onSelectSection,
  onExportHtml,
  canExport,
  isExporting,
  t,
}: HeaderProps) {
  return (
    <header className="w-full bg-white border-b border-[#E5E5E5]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4 sm:gap-8">
        <a
          href="#inicio"
          onClick={(e) => {
            e.preventDefault();
            onSelectSection('vista');
          }}
          className="text-[13px] font-bold tracking-[0.14em] text-[#0D0D0D] whitespace-nowrap shrink-0 uppercase"
        >
          {t.brandName}
        </a>

        <nav className="hidden md:flex items-center gap-6 text-[13px] font-medium">
          <button
            type="button"
            onClick={() => onSelectSection('vista')}
            className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors border-b ${
              activeSection === 'vista'
                ? 'text-[#0D0D0D] border-[#0D0D0D]'
                : 'text-[#555555] border-transparent hover:text-[#0D0D0D]'
            }`}
          >
            {t.navWebPreview}
          </button>
          <button
            type="button"
            onClick={() => onSelectSection('flujo')}
            className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors border-b ${
              activeSection === 'flujo'
                ? 'text-[#0D0D0D] border-[#0D0D0D]'
                : 'text-[#555555] border-transparent hover:text-[#0D0D0D]'
            }`}
          >
            {t.navPipeline}
          </button>
          <button
            type="button"
            onClick={() => onSelectSection('html')}
            className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors border-b ${
              activeSection === 'html'
                ? 'text-[#0D0D0D] border-[#0D0D0D]'
                : 'text-[#555555] border-transparent hover:text-[#0D0D0D]'
            }`}
          >
            {t.navHtmlCode}
          </button>
        </nav>

        <button
          type="button"
          onClick={onExportHtml}
          disabled={!canExport || isExporting}
          className="inline-flex items-center gap-2 px-4 py-2 text-[12px] font-semibold tracking-[0.04em] bg-[#0D0D0D] text-white border border-[#0D0D0D] rounded-none hover:bg-[#2B2B2B] transition-colors disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{isExporting ? t.exporting : t.exportHtml}</span>
        </button>
      </div>
    </header>
  );
}
