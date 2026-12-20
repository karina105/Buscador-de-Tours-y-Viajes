import { Check, Copy, Download, ExternalLink } from 'lucide-react';
import { useState } from 'react';
import type { UiDictionary } from '../i18n/translations.ts';
import type { SearchQuery, TourItem } from '../types/travel.ts';

interface PipelineInspectorProps {
  mode: 'flujo' | 'html';
  hasResult: boolean;
  query: SearchQuery;
  tours: TourItem[];
  standaloneHtml: string;
  onDownloadHtml: () => void;
  isExporting: boolean;
  t: UiDictionary;
}

export function PipelineInspector({
  mode,
  hasResult,
  tours,
  standaloneHtml,
  onDownloadHtml,
  isExporting,
  t,
}: PipelineInspectorProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const stage1Localized = tours
    .map((item) =>
      [
        `Item ${item.index}`,
        `${t.stage1FieldUrl}: ${item.sourceUrl ?? t.stage1NoUrl}`,
        `${t.stage1FieldTour}: ${item.tour}`,
        `${t.stage1FieldPrice}: ${item.precio}`,
        `${t.stage1FieldDesc}: ${item.descripcion}`,
      ].join('\n')
    )
    .join('\n\n');

  const stage2Localized = tours
    .map((item) =>
      [
        `Item ${item.index}`,
        `${t.stage1FieldUrl}: ${item.googleSearchUrl}`,
        `${t.stage1FieldTour}: ${item.tour}`,
        `${t.stage1FieldPrice}: ${item.precio}`,
        `${t.stage1FieldDesc}: ${item.descripcion}`,
      ].join('\n')
    )
    .join('\n\n');

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 2000);
    } catch {
      const el = document.createElement('textarea');
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 2000);
    }
  };

  if (!hasResult) {
    return (
      <section className="w-full bg-white border-b border-[#E5E5E5]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16">
          <p className="font-mono tabular-nums text-[12px] tracking-[0.1em] text-[#555555] mb-3">
            {mode === 'flujo' ? t.inspectorEmptyStage12 : t.inspectorEmptyStage4}
          </p>
          <h2 className="font-serif text-[26px] font-semibold text-[#0D0D0D] mb-2">
            {t.inspectorEmptyTitle}
          </h2>
          <p className="text-[14px] text-[#555555] max-w-[60ch]">
            {t.inspectorEmptyBody}
          </p>
        </div>
      </section>
    );
  }

  if (mode === 'flujo') {
    return (
      <section className="w-full bg-white border-b border-[#E5E5E5]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 border border-[#E5E5E5]">
            <div className="p-6 bg-white border-b lg:border-b-0 lg:border-r border-[#E5E5E5] flex flex-col">
              <div className="flex items-start justify-between gap-4 pb-4 mb-4 border-b border-[#E5E5E5]">
                <div>
                  <p className="font-mono tabular-nums text-[11px] tracking-[0.1em] text-[#555555] mb-1">
                    01 / 02
                  </p>
                  <h2 className="font-serif text-[20px] font-semibold text-[#0D0D0D]">
                    {t.stage1Title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy('stage1', stage1Localized)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium bg-white text-[#0D0D0D] border border-[#C8C8C8] rounded-none hover:border-[#0D0D0D] transition-colors shrink-0"
                >
                  {copiedKey === 'stage1' ? (
                    <>
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.copied}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.copy}</span>
                    </>
                  )}
                </button>
              </div>

              <pre className="flex-1 bg-[#F9F9F9] border border-[#E5E5E5] p-4 text-[12px] leading-[1.65] text-[#0D0D0D] font-mono whitespace-pre-wrap break-words overflow-x-auto">
                {stage1Localized}
              </pre>
            </div>

            <div className="p-6 bg-[#F9F9F9] flex flex-col">
              <div className="flex items-start justify-between gap-4 pb-4 mb-4 border-b border-[#E5E5E5]">
                <div>
                  <p className="font-mono tabular-nums text-[11px] tracking-[0.1em] text-[#555555] mb-1">
                    02 / 02
                  </p>
                  <h2 className="font-serif text-[20px] font-semibold text-[#0D0D0D]">
                    {t.stage2Title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy('stage2', stage2Localized)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium bg-white text-[#0D0D0D] border border-[#C8C8C8] rounded-none hover:border-[#0D0D0D] transition-colors shrink-0"
                >
                  {copiedKey === 'stage2' ? (
                    <>
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.copied}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.copy}</span>
                    </>
                  )}
                </button>
              </div>

              <pre className="flex-1 bg-white border border-[#E5E5E5] p-4 text-[12px] leading-[1.65] text-[#0D0D0D] font-mono whitespace-pre-wrap break-words overflow-x-auto">
                {stage2Localized}
              </pre>

              <div className="mt-4 pt-4 border-t border-[#E5E5E5] flex flex-col gap-2">
                {tours.map((item) => (
                  <a
                    key={item.index}
                    href={item.googleSearchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-between gap-2 px-3 py-2 bg-white border border-[#E5E5E5] text-[12px] text-[#0D0D0D] hover:border-[#0D0D0D] transition-colors"
                  >
                    <span className="truncate font-medium">
                      {item.label} · {item.tour}
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#555555] shrink-0" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="w-full bg-white border-b border-[#E5E5E5]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-6 border-b border-[#E5E5E5]">
          <div>
            <p className="font-mono tabular-nums text-[11px] tracking-[0.1em] text-[#555555] mb-1">
              {t.htmlSectionKicker}
            </p>
            <h2 className="font-serif text-[22px] font-semibold text-[#0D0D0D]">
              {t.htmlSectionTitle}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleCopy('html', standaloneHtml)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[12px] font-semibold bg-white text-[#0D0D0D] border border-[#0D0D0D] rounded-none hover:bg-[#F1F1F1] transition-colors whitespace-nowrap"
            >
              {copiedKey === 'html' ? (
                <>
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.htmlCopied}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.copyCode}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onDownloadHtml}
              disabled={isExporting}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[12px] font-semibold bg-[#0D0D0D] text-white border border-[#0D0D0D] rounded-none hover:bg-[#2B2B2B] transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isExporting ? t.generating : t.downloadHtml}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 border border-[#E5E5E5]">
          <div className="lg:col-span-6 p-5 bg-[#F9F9F9] border-b lg:border-b-0 lg:border-r border-[#E5E5E5]">
            <p className="text-[11px] font-semibold tracking-[0.08em] uppercase text-[#555555] mb-3">
              {t.iframePreviewLabel}
            </p>
            <div className="bg-white border border-[#C8C8C8] overflow-hidden">
              <iframe
                title={t.iframePreviewLabel}
                srcDoc={standaloneHtml}
                sandbox="allow-popups allow-popups-to-escape-sandbox"
                className="w-full h-[560px] border-0 bg-white block"
              />
            </div>
          </div>

          <div className="lg:col-span-6 p-5 bg-white flex flex-col">
            <p className="text-[11px] font-semibold tracking-[0.08em] uppercase text-[#555555] mb-3">
              {t.sourceCodeLabel}
            </p>
            <pre className="w-full h-[560px] bg-[#F9F9F9] border border-[#E5E5E5] p-4 text-[11px] leading-[1.6] text-[#0D0D0D] font-mono whitespace-pre overflow-auto">
              {standaloneHtml}
            </pre>
          </div>
        </div>
      </div>
    </section>
  );
}
