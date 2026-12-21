import type { LanguageCode } from '../i18n/translations.ts';

export type SeasonTier = 'alta' | 'media' | 'baja';

export interface EstimatedPriceDisplay {
  hasPrice: boolean;
  amountLabel: string;
  seasonTier: SeasonTier;
  seasonLabel: string;
  currencyCode: string;
  currencyRefLabel: string;
  disclaimer: string;
  unavailableLabel: string;
}

const SEASON_LABELS: Record<LanguageCode, Record<SeasonTier, string>> = {
  es: { alta: 'Temporada alta', media: 'Temporada media', baja: 'Temporada baja' },
  en: { alta: 'Peak season', media: 'Shoulder season', baja: 'Low season' },
  pt: { alta: 'Alta temporada', media: 'Média temporada', baja: 'Baixa temporada' },
  fr: { alta: 'Haute saison', media: 'Moyenne saison', baja: 'Basse saison' },
  it: { alta: 'Alta stagione', media: 'Media stagione', baja: 'Bassa stagione' },
  de: { alta: 'Hochsaison', media: 'Zwischensaison', baja: 'Nebensaison' },
};

const PRICE_COPY: Record<
  LanguageCode,
  { disclaimer: string; unavailable: string; currencyRef: string; approxPrefix: string }
> = {
  es: {
    disclaimer: 'Precio aproximado según temporada (sujeto a cambios y disponibilidad).',
    unavailable: 'Precio estimado no disponible · Consultar en Google',
    currencyRef: 'Moneda ref.',
    approxPrefix: 'Est.',
  },
  en: {
    disclaimer: 'Approximate seasonal price (subject to change and availability).',
    unavailable: 'Estimated price unavailable · Check on Google',
    currencyRef: 'Ref. currency',
    approxPrefix: 'Est.',
  },
  pt: {
    disclaimer: 'Preço aproximado conforme a temporada (sujeito a alterações e disponibilidade).',
    unavailable: 'Preço estimado indisponível · Consultar no Google',
    currencyRef: 'Moeda ref.',
    approxPrefix: 'Est.',
  },
  fr: {
    disclaimer: 'Prix approximatif selon la saison (sous réserve de modifications et de disponibilités).',
    unavailable: 'Prix estimé indisponible · Consulter sur Google',
    currencyRef: 'Devise réf.',
    approxPrefix: 'Est.',
  },
  it: {
    disclaimer: 'Prezzo approssimativo in base alla stagione (soggetto a variazioni e disponibilità).',
    unavailable: 'Prezzo stimato non disponibile · Consulta su Google',
    currencyRef: 'Valuta rif.',
    approxPrefix: 'Stima',
  },
  de: {
    disclaimer: 'Ungefährer Saisonpreis (Änderungen und Verfügbarkeit vorbehalten).',
    unavailable: 'Geschätzter Preis nicht verfügbar · Bei Google prüfen',
    currencyRef: 'Ref.-Währung',
    approxPrefix: 'Ca.',
  },
};

function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function detectSeasonTier(fecha: string): SeasonTier {
  const text = normalizeText(fecha);
  if (!text.trim()) return 'media';

  // Explicit season words take precedence over month guesses
  if (/\b(baja|low|off[\s-]?peak|baixa|basse|bassa|neben)/.test(text)) {
    return 'baja';
  }
  if (/\b(alta|high|peak|haute|hoch|pico)/.test(text)) {
    return 'alta';
  }
  if (/\b(media|mid|shoulder|moyenne|zwischen|intermedia)/.test(text)) {
    return 'media';
  }

  // Holiday / peak travel months & periods
  if (
    /\b(navidad|christmas|noel|natale|weihnachten|ano nuevo|new year|semana santa|easter|pascoa|paques|pasqua|ostern|verano|summer|verao|ete|estate|sommer|vacaciones|holidays?|feriado|carnaval|diciembre|december|dec|dezembro|dez|dicembre|julio|july|julho|juillet|luglio|juli|jul|agosto|august|aout|enero|january|janeiro|janvier|gennaio|januar|jan)\b/.test(
      text
    )
  ) {
    return 'alta';
  }

  // Typical low/off-peak months
  if (
    /\b(invierno|winter|inverno|hiver|lluvias?|rainy|febrero|february|fevereiro|fevrier|febbraio|februar|feb|noviembre|november|novembro|novembre|nov|septiembre|setiembre|september|setembro|septembre|settembre|sep)\b/.test(
      text
    )
  ) {
    return 'baja';
  }

  return 'media';
}

export function detectReferenceCurrency(region: string): string {
  const r = normalizeText(region);
  if (/\b(peru|cusco|lima|arequipa|puno|machu picchu)\b/.test(r)) return 'PEN';
  if (/\b(brasil|brazil|rio|sao paulo|bahia|florianopolis)\b/.test(r)) return 'BRL';
  if (/\b(mexico|oaxaca|cancun|tulum|cdmx|guadalajara)\b/.test(r)) return 'MXN';
  if (/\b(argentina|mendoza|buenos aires|bariloche|ushuaia)\b/.test(r)) return 'ARS';
  if (/\b(chile|santiago|patagonia|atacama|valparaiso)\b/.test(r)) return 'CLP';
  if (/\b(colombia|bogota|medellin|cartagena)\b/.test(r)) return 'COP';
  if (/\b(japon|japan|kioto|kyoto|tokio|tokyo|osaka)\b/.test(r)) return 'JPY';
  if (/\b(reino unido|uk|england|london|londres|escocia|scotland)\b/.test(r)) return 'GBP';
  if (/\b(suiza|switzerland|zurich|ginebra|geneva)\b/.test(r)) return 'CHF';
  if (
    /\b(espana|spain|madrid|barcelona|italia|italy|roma|toscana|florencia|venecia|francia|france|paris|alemania|germany|berlin|munich|grecia|greece|santorini|atenas|portugal|lisboa|oporto|europa|europe|austria|holanda|netherlands)\b/.test(
      r
    )
  ) {
    return 'EUR';
  }
  return 'USD';
}

function extractCurrencyFromPrice(rawPrice: string): string | null {
  const upper = rawPrice.toUpperCase();
  const codeMatch = upper.match(/\b(USD|EUR|PEN|BRL|MXN|ARS|CLP|COP|JPY|GBP|CHF|CAD|AUD)\b/);
  if (codeMatch) return codeMatch[1];
  if (/S\/\.?/.test(upper)) return 'PEN';
  if (/R\$/.test(rawPrice)) return 'BRL';
  if (/€/.test(rawPrice)) return 'EUR';
  if (/£/.test(rawPrice)) return 'GBP';
  if (/¥/.test(rawPrice)) return 'JPY';
  if (/\$/.test(rawPrice)) return 'USD';
  return null;
}

function formatNumber(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

function currencySymbol(code: string): string {
  switch (code) {
    case 'EUR':
      return '€';
    case 'GBP':
      return '£';
    case 'JPY':
      return '¥';
    case 'PEN':
      return 'S/ ';
    case 'BRL':
      return 'R$ ';
    default:
      return '$';
  }
}

export function buildEstimatedPrice(
  rawPrice: string | undefined | null,
  fecha: string,
  region: string,
  language: LanguageCode
): EstimatedPriceDisplay {
  const copy = PRICE_COPY[language] ?? PRICE_COPY.es;
  const seasonTier = detectSeasonTier(fecha);
  const seasonLabel = (SEASON_LABELS[language] ?? SEASON_LABELS.es)[seasonTier];
  const fallbackCurrency = detectReferenceCurrency(region);
  const cleaned = (rawPrice ?? '').trim();
  const norm = normalizeText(cleaned);

  const looksUnavailable =
    !cleaned ||
    /\b(consultar|no disponible|unavailable|indisponivel|indisponible|non disponibile|nicht verfugbar|sin precio|n\/a|tbd)\b/.test(
      norm
    );

  // Extract numeric values safely (supports commas/dots)
  const numericMatches = cleaned.match(/\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d{1,2})?/g) ?? [];
  const parsedNumbers = numericMatches
    .map((token) => {
      const normalized =
        token.includes(',') && token.includes('.')
          ? token.replace(/,/g, '')
          : token.includes(',') && /,\d{3}$/.test(token)
          ? token.replace(/,/g, '')
          : token.replace(',', '.');
      return Number.parseFloat(normalized);
    })
    .filter((v) => Number.isFinite(v) && v > 0);

  if (looksUnavailable || parsedNumbers.length === 0) {
    return {
      hasPrice: false,
      amountLabel: copy.unavailable,
      seasonTier,
      seasonLabel,
      currencyCode: fallbackCurrency,
      currencyRefLabel: `${copy.currencyRef}: ${fallbackCurrency}`,
      disclaimer: copy.disclaimer,
      unavailableLabel: copy.unavailable,
    };
  }

  const currencyCode = extractCurrencyFromPrice(cleaned) ?? fallbackCurrency;
  const sym = currencySymbol(currencyCode);

  let low = parsedNumbers[0];
  let high = parsedNumbers.length >= 2 ? Math.max(parsedNumbers[0], parsedNumbers[1]) : parsedNumbers[0];

  // Adjust range slightly based on season when only a single reference price is provided
  if (low === high) {
    if (seasonTier === 'alta') {
      high = Math.round(low * 1.25);
    } else if (seasonTier === 'baja') {
      low = Math.max(1, Math.round(low * 0.85));
    } else {
      low = Math.max(1, Math.round(low * 0.92));
      high = Math.round(high * 1.12);
    }
  } else if (seasonTier === 'alta') {
    high = Math.round(high * 1.12);
  } else if (seasonTier === 'baja') {
    low = Math.max(1, Math.round(low * 0.9));
  }

  const amountLabel =
    high > low
      ? `${copy.approxPrefix} ${sym}${formatNumber(low)} – ${sym}${formatNumber(high)} ${currencyCode}`
      : `${copy.approxPrefix} ${sym}${formatNumber(low)} ${currencyCode}`;

  return {
    hasPrice: true,
    amountLabel,
    seasonTier,
    seasonLabel,
    currencyCode,
    currencyRefLabel: `${copy.currencyRef}: ${currencyCode}`,
    disclaimer: copy.disclaimer,
    unavailableLabel: copy.unavailable,
  };
}
