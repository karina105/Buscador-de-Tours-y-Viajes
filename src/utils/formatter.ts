import type { TourItem } from '../types/travel.ts';

export type TravelSearchIntent = 'news' | 'guide' | 'compare' | 'tour';

export interface TravelGoogleUrlOptions {
  region: string;
  sector?: string;
  fecha?: string;
  queryText?: string;
  intent?: TravelSearchIntent;
  language?: string;
}

const SOUTHERN_HEMISPHERE_PATTERN =
  /\b(brasil|brazil|rio|sao paulo|florianopolis|bahia|argentina|mendoza|bariloche|ushuaia|buenos aires|salta|chile|patagonia|atacama|santiago|valparaiso|torres del paine|peru|cusco|cuzco|lima|arequipa|puno|machu picchu|bolivia|uyuni|la paz|uruguay|montevideo|punta del este|paraguay|australia|sydney|melbourne|nueva zelanda|new zealand|queenstown|auckland|sudafrica|south africa|ciudad del cabo|cape town|namibia|madagascar)\b/;

const SEASON_MONTHS: Record<'north' | 'south', Record<'verano' | 'otono' | 'invierno' | 'primavera', Record<string, string>>> = {
  south: {
    verano: {
      es: 'diciembre enero febrero marzo',
      en: 'december january february march',
      pt: 'dezembro janeiro fevereiro marco',
      fr: 'decembre janvier fevrier mars',
      it: 'dicembre gennaio febbraio marzo',
      de: 'dezember januar februar maerz',
    },
    otono: {
      es: 'abril mayo junio',
      en: 'april may june',
      pt: 'abril maio junho',
      fr: 'avril mai juin',
      it: 'aprile maggio giugno',
      de: 'april mai juni',
    },
    invierno: {
      es: 'junio julio agosto',
      en: 'june july august',
      pt: 'junho julho agosto',
      fr: 'juin juillet aout',
      it: 'giugno luglio agosto',
      de: 'juni juli august',
    },
    primavera: {
      es: 'septiembre octubre noviembre',
      en: 'september october november',
      pt: 'setembro outubro novembro',
      fr: 'septembre octobre novembre',
      it: 'settembre ottobre novembre',
      de: 'september oktober november',
    },
  },
  north: {
    verano: {
      es: 'junio julio agosto',
      en: 'june july august',
      pt: 'junho julho agosto',
      fr: 'juin juillet aout',
      it: 'giugno luglio agosto',
      de: 'juni juli august',
    },
    otono: {
      es: 'septiembre octubre noviembre',
      en: 'september october november',
      pt: 'setembro outubro novembro',
      fr: 'septembre octobre novembre',
      it: 'settembre ottobre novembre',
      de: 'september oktober november',
    },
    invierno: {
      es: 'diciembre enero febrero',
      en: 'december january february',
      pt: 'dezembro janeiro fevereiro',
      fr: 'decembre janvier fevrier',
      it: 'dicembre gennaio febbraio',
      de: 'dezember januar februar',
    },
    primavera: {
      es: 'marzo abril mayo',
      en: 'march april may',
      pt: 'marco abril maio',
      fr: 'mars avril mai',
      it: 'marzo aprile maggio',
      de: 'maerz april mai',
    },
  },
};

const NOISE_EXCLUSIONS: Record<string, string[]> = {
  es: ['protestas', 'disturbios', 'policia', 'violencia', 'elecciones', 'futbol'],
  en: ['protests', 'riots', 'police', 'violence', 'election', 'soccer'],
  pt: ['protestos', 'disturbios', 'policia', 'violencia', 'eleicoes', 'futebol'],
  fr: ['manifestations', 'emeutes', 'police', 'violence', 'elections', 'football'],
  it: ['proteste', 'scontri', 'polizia', 'violenza', 'elezioni', 'calcio'],
  de: ['proteste', 'krawalle', 'polizei', 'gewalt', 'wahlen', 'fussball'],
};

const INTENT_KEYWORDS: Record<TravelSearchIntent, Record<string, string>> = {
  news: {
    es: 'viaje guia turismo',
    en: 'travel guide tourism',
    pt: 'viagem guia turismo',
    fr: 'voyage guide tourisme',
    it: 'viaggio guida turismo',
    de: 'reisen guide tourismus',
  },
  guide: {
    es: 'guia viaje rutas parques senderismo',
    en: 'travel guide trails parks hiking',
    pt: 'guia viagem trilhas parques',
    fr: 'guide voyage sentiers parcs',
    it: 'guida viaggio sentieri parchi',
    de: 'reisefuehrer routen parks wandern',
  },
  compare: {
    es: 'comparar operadores tours itinerarios precios',
    en: 'compare tour operators itineraries prices',
    pt: 'comparar operadoras passeios roteiros precos',
    fr: 'comparer operateurs excursions itineraires prix',
    it: 'confronta operatori tour itinerari prezzi',
    de: 'vergleich anbieter touren reiserouten preise',
  },
  tour: {
    es: 'tour operadores itinerario guia viaje',
    en: 'tour operators itinerary travel guide',
    pt: 'passeio operadoras roteiro guia viagem',
    fr: 'excursion operateurs itineraire guide voyage',
    it: 'tour operatori itinerario guida viaggio',
    de: 'tour anbieter reiseroute reisefuehrer',
  },
};

function normalizeTokenText(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function detectHemisphere(region: string): 'north' | 'south' {
  const norm = normalizeTokenText(region);
  return SOUTHERN_HEMISPHERE_PATTERN.test(norm) ? 'south' : 'north';
}

export function expandSeasonQuery(fecha: string | undefined, region: string, language = 'es'): string {
  const cleaned = (fecha ?? '').trim();
  if (!cleaned) return '';

  const norm = normalizeTokenText(cleaned);
  // Ignore generic placeholder/fallback words
  if (/^(por definir|to define|proxima temporada|next season|actualidad)$/.test(norm)) {
    return '';
  }

  // If the user already typed a specific month or date number, keep their exact text
  const hasSpecificMonth =
    /\b(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre|january|february|march|april|may|june|july|august|september|october|november|december|janeiro|fevereiro|marco|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro|janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre|gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre|januar|februar|maerz|mai|juni|juli|august|oktober|dezember)\b/.test(
      norm
    );
  if (hasSpecificMonth) {
    return norm;
  }

  const hemi = detectHemisphere(region);
  const lang = SEASON_MONTHS.north.verano[language] ? language : 'es';
  const yearMatch = norm.match(/\b(20\d{2})\b/);
  const yearSuffix = yearMatch ? ` ${yearMatch[1]}` : '';

  if (/\b(verano|summer|verao|ete|estate|sommer)\b/.test(norm)) {
    return `${SEASON_MONTHS[hemi].verano[lang]}${yearSuffix}`;
  }
  if (/\b(otono|autumn|fall|outono|automne|autunno|herbst)\b/.test(norm)) {
    return `${SEASON_MONTHS[hemi].otono[lang]}${yearSuffix}`;
  }
  if (/\b(invierno|winter|inverno|hiver)\b/.test(norm)) {
    return `${SEASON_MONTHS[hemi].invierno[lang]}${yearSuffix}`;
  }
  if (/\b(primavera|spring|printemps|fruhling|fruehling)\b/.test(norm)) {
    return `${SEASON_MONTHS[hemi].primavera[lang]}${yearSuffix}`;
  }

  return norm;
}

function getSectorTravelKeywords(sector: string | undefined, language = 'es'): string {
  const norm = normalizeTokenText(sector ?? '');
  const lang = INTENT_KEYWORDS.news[language] ? language : 'es';

  if (!norm || /^(turismo|tourism|tourisme|tourismus|por definir)$/.test(norm)) {
    return {
      es: 'rutas parques senderismo turismo',
      en: 'routes parks hiking tourism',
      pt: 'trilhas parques turismo',
      fr: 'sentiers parcs tourisme',
      it: 'sentieri parchi turismo',
      de: 'routen parks wandern tourismus',
    }[lang]!;
  }

  if (/\b(montana|mountain|montanha|montagne|berg|trek|senderis|hike|andes)\b/.test(norm)) {
    return {
      es: 'rutas senderismo parques montana',
      en: 'hiking trails national parks mountain',
      pt: 'trilhas montanha parques',
      fr: 'randonnee sentiers parcs montagne',
      it: 'sentieri trekking parchi montagna',
      de: 'wanderwege berge nationalparks',
    }[lang]!;
  }

  if (/\b(playa|costa|beach|coast|praia|plage|spiaggia|strand)\b/.test(norm)) {
    return {
      es: 'playas costa rutas guia turismo',
      en: 'beaches coast travel guide',
      pt: 'praias litoral guia turismo',
      fr: 'plages cote guide tourisme',
      it: 'spiagge costa guida turismo',
      de: 'straende kueste reisefuehrer',
    }[lang]!;
  }

  if (/\b(cultura|historia|culture|history|heritage|museo|museum|patrimonio)\b/.test(norm)) {
    return {
      es: 'cultura museos patrimonio rutas',
      en: 'culture museums heritage tours',
      pt: 'cultura museus patrimonio roteiros',
      fr: 'culture musees patrimoine visites',
      it: 'cultura musei patrimonio tour',
      de: 'kultur museen sehenswuerdigkeiten',
    }[lang]!;
  }

  if (/\b(gastronom|comida|food|vino|wine|vinhedo|culinari|cuisine)\b/.test(norm)) {
    return {
      es: 'gastronomia rutas culinarias mercados',
      en: 'food tours culinary guide markets',
      pt: 'gastronomia roteiros culinarios',
      fr: 'gastronomie circuits culinaires',
      it: 'gastronomia tour culinari',
      de: 'kulinarik genussreisen maerkte',
    }[lang]!;
  }

  if (/\b(naturaleza|selva|nature|jungle|forest|bosque|parque|park|wildlife|eco)\b/.test(norm)) {
    return {
      es: 'parques naturales reservas senderismo',
      en: 'national parks nature reserves trails',
      pt: 'parques naturais reservas trilhas',
      fr: 'parcs naturels reserves randonnee',
      it: 'parchi naturali riserve sentieri',
      de: 'nationalparks naturschutzgebiete wandern',
    }[lang]!;
  }

  if (/\b(aventura|desierto|adventure|desert|dunas|canon|canyon|rafting|kayak)\b/.test(norm)) {
    return {
      es: 'aventura rutas parques excursiones',
      en: 'adventure routes parks excursions',
      pt: 'aventura trilhas parques passeios',
      fr: 'aventure itineraires parcs excursions',
      it: 'avventura percorsi parchi escursioni',
      de: 'abenteuer routen parks ausfluege',
    }[lang]!;
  }

  return `${norm} ${
    {
      es: 'rutas guia turismo',
      en: 'routes travel guide',
      pt: 'roteiros guia turismo',
      fr: 'itineraires guide tourisme',
      it: 'itinerari guida turismo',
      de: 'routen reisefuehrer',
    }[lang]
  }`;
}

/**
 * Convierte el nombre del tour y la región en un slug de búsqueda de Google:
 * minúsculas, sin acentos, sin signos de puntuación y espacios reemplazados por '+'.
 */
export function buildGoogleSearchSlug(tourName: string, region: string): string {
  const combined = `${tourName} ${region}`.trim();
  return normalizeTokenText(combined).replace(/ /g, '+');
}

export function buildGoogleSearchUrl(tourName: string, region: string): string {
  const slug = buildGoogleSearchSlug(tourName, region);
  return `https://www.google.com/search?q=${slug}`;
}

export function buildGoogleNewsUrl(queryText: string, region: string): string {
  const slug = buildGoogleSearchSlug(queryText, region);
  return `https://www.google.com/search?q=${slug}&tbm=nws`;
}

const SIMPLE_NEWS_EXCLUSIONS: Record<string, [string, string]> = {
  es: ['futbol', 'elecciones'],
  en: ['soccer', 'election'],
  pt: ['futebol', 'eleicoes'],
  fr: ['football', 'elections'],
  it: ['calcio', 'elezioni'],
  de: ['fussball', 'wahlen'],
};

const SIMPLE_TRAVEL_WORD: Record<string, string> = {
  es: 'turismo guia',
  en: 'travel guide',
  pt: 'turismo guia',
  fr: 'tourisme guide',
  it: 'turismo guida',
  de: 'tourismus reisefuehrer',
};

/**
 * Enlace simplificado para la tarjeta 01 / 03 (noticias y actualidad del destino):
 * destino + sector + (año o estación sin fecha DD/MM/AAAA) + filtro viaje/guía
 * y máximo 2 exclusiones, en búsqueda web general de Google (sin &tbm=nws)
 * para evitar resultados vacíos.
 */
export function buildSimpleDestinationNewsUrl({
  region,
  sector,
  fecha,
  language = 'es',
}: {
  region: string;
  sector?: string;
  fecha?: string;
  language?: string;
}): string {
  const lang = SIMPLE_NEWS_EXCLUSIONS[language] ? language : 'es';
  const regionPart = normalizeTokenText(region);
  const sectorRaw = normalizeTokenText(sector ?? '');
  const sectorPart =
    sectorRaw && !/^(turismo|tourism|tourisme|tourismus|por definir|to define)$/.test(sectorRaw)
      ? sectorRaw
      : '';

  // Strip exact DD/MM/YYYY or YYYY-MM-DD dates while keeping only season word or year
  const rawFecha = (fecha ?? '').trim();
  const fechaWithoutExactDate = rawFecha
    .replace(/\b\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}\b/g, ' ')
    .replace(/\b\d{4}[\/\-.]\d{1,2}[\/\-.]\d{1,2}\b/g, ' ');
  const fechaNorm = normalizeTokenText(fechaWithoutExactDate);
  const rawFechaNorm = normalizeTokenText(rawFecha);

  let seasonOrYear = '';
  if (!/^(por definir|to define|proxima temporada|next season|actualidad)$/.test(rawFechaNorm)) {
    const seasonMatch = fechaNorm.match(
      /\b(verano|otono|invierno|primavera|temporada|summer|autumn|fall|winter|spring|season|verao|outono|inverno|ete|automne|hiver|printemps|saison|estate|autunno|inverno|stagione|sommer|herbst|fruehling|fruhling)\b/
    );
    const yearMatch = rawFecha.match(/\b(20\d{2})\b/);
    seasonOrYear = [seasonMatch?.[1] ?? '', yearMatch?.[1] ?? ''].filter(Boolean).join(' ');
  }

  const rawTokens = [regionPart, sectorPart, seasonOrYear, SIMPLE_TRAVEL_WORD[lang]]
    .join(' ')
    .split(/\s+/)
    .filter(Boolean);

  const seen = new Set<string>();
  const uniqueTokens: string[] = [];
  for (const token of rawTokens) {
    if (!seen.has(token)) {
      seen.add(token);
      uniqueTokens.push(token);
    }
  }

  // Max 2 exclusions, general Google web search (no &tbm=nws) so it never returns empty
  const exclusions = SIMPLE_NEWS_EXCLUSIONS[lang].map((w) => `-${w}`);
  const finalQuery = [...uniqueTokens, ...exclusions].join('+');

  return `https://www.google.com/search?q=${finalQuery}`;
}

/**
 * Construye URLs de Google priorizando viajes, rutas, parques, temporada (según hemisferio)
 * y exclusiones básicas contra ruido (-protestas, -elecciones, -futbol, etc.).
 */
export function buildTravelGoogleUrl({
  region,
  sector,
  fecha,
  queryText,
  intent = 'news',
  language = 'es',
}: TravelGoogleUrlOptions): string {
  const lang = INTENT_KEYWORDS[intent][language] ? language : 'es';
  const regionPart = normalizeTokenText(region);
  const queryPart = normalizeTokenText(queryText ?? '');
  const sectorPart = getSectorTravelKeywords(sector, lang);
  const seasonPart = expandSeasonQuery(fecha, region, lang);
  const intentPart = INTENT_KEYWORDS[intent][lang];

  // Deduplicate repeated words while keeping natural order
  const rawTokens = [queryPart, regionPart, sectorPart, seasonPart, intentPart]
    .join(' ')
    .split(/\s+/)
    .filter(Boolean);

  const seen = new Set<string>();
  const uniqueTokens: string[] = [];
  for (const token of rawTokens) {
    if (!seen.has(token)) {
      seen.add(token);
      uniqueTokens.push(token);
    }
  }

  // Keep query compact so Google handles all operators cleanly
  const coreTokens = uniqueTokens.slice(0, 18);
  const exclusions = (NOISE_EXCLUSIONS[lang] ?? NOISE_EXCLUSIONS.es).map((w) => `-${w}`);
  const finalQuery = [...coreTokens, ...exclusions].join('+');
  const suffix = intent === 'news' ? '&tbm=nws' : '';

  return `https://www.google.com/search?q=${finalQuery}${suffix}`;
}

export function formatStage1Output(tours: TourItem[]): string {
  return tours
    .map((item) => {
      const urlLine = item.sourceUrl ?? 'No disponible en fuentes verificadas';
      return [
        `Item ${item.index}`,
        `URL: ${urlLine}`,
        `Tour: ${item.tour}`,
        `Precio: ${item.precio}`,
        `Descripción: ${item.descripcion}`,
      ].join('\n');
    })
    .join('\n\n');
}

export function formatStage2Output(tours: TourItem[]): string {
  return tours
    .map((item) =>
      [
        `Item ${item.index}`,
        `URL: ${item.googleSearchUrl}`,
        `Tour: ${item.tour}`,
        `Precio: ${item.precio}`,
        `Descripción: ${item.descripcion}`,
      ].join('\n')
    )
    .join('\n\n');
}
