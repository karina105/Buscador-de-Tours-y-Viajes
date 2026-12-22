export interface DestinationPhotoItem {
  id: string;
  imageUrl: string;
  originalUrl: string;
  sourcePageUrl: string;
  label: string;
  caption: string;
  sourceName?: string;
}

const USER_AGENT = 'ExploraYViaja/1.0 (https://explora-viaja.local; editorial travel app)';

const ALLOWED_IMAGE_HOSTS = new Set([
  'upload.wikimedia.org',
  'thumb.wikimedia.org',
]);

const REJECT_TITLE_PATTERNS = [
  /\bmap\b/i,
  /\bmapa\b/i,
  /\bcarte\b/i,
  /\bkarte\b/i,
  /\bflag\b/i,
  /\bbandera\b/i,
  /\bbandeira\b/i,
  /\bdrapeau\b/i,
  /\bflagge\b/i,
  /\bcoat of arms\b/i,
  /\bescudo\b/i,
  /\bbras[aã]o\b/i,
  /\blogo\b/i,
  /\bicon\b/i,
  /\bdiagram\b/i,
  /\bchart\b/i,
  /\bgraph\b/i,
  /\bstamp\b/i,
  /\bsello\b/i,
  /\bcoin\b/i,
  /\bmoneda\b/i,
  /\blocator\b/i,
  /\blocation\b/i,
  /\bblank\b/i,
  /\bblueprint\b/i,
  /\bplan\b/i,
  /\bplano\b/i,
  /\bposter\b/i,
  /\bcartel\b/i,
  /\bmenu\b/i,
  /\bportrait\b/i,
  /\bretrato\b/i,
  /\bgrave\b/i,
  /\btomb\b/i,
  /\bemblem\b/i,
  /\bemblema\b/i,
  /\bseal\b/i,
  /\bplaque\b/i,
  /\bplaca\b/i,
  /\bsign\b/i,
  /\bletrero\b/i,
  /\bticket\b/i,
  /\bboleto\b/i,
  /\bnewspaper\b/i,
  /\bperiodico\b/i,
  /\bmanuscript\b/i,
  /\bcollage\b/i,
  /\bmontage\b/i,
  /\bpainting\b/i,
  /\bpintura\b/i,
  /\bengraving\b/i,
  /\bdrawing\b/i,
  /\bdibujo\b/i,
  /\bsketch\b/i,
  /\bscreenshot\b/i,
  /\bdocument\b/i,
  /\b18\d\d\b/,
  /\b19[0-4]\d\b/,
  /\bwiki\w*logo/i,
  /\bcommons\b/i,
  /\bstreet sign\b/i,
  /\btraffic\b/i,
  /\bbus stop\b/i,
  /\bairport\b/i,
  /\bparking\b/i,
  /\btoilet\b/i,
  /\bhotel room\b/i,
  /\bfood truck\b/i,
  /\bflag of\b/i,
  /\bsutra\b/i,
  /\bscroll\b/i,
  /\billustrated\b/i,
  /\billustration\b/i,
  /\bwoodblock\b/i,
  /\bartifact\b/i,
  /\bcalligraphy\b/i,
  /\bfolio\b/i,
  /\bpottery\b/i,
  /\bvase\b/i,
  /\btextile\b/i,
  /\bmuseum object\b/i,
  /\bmet dp\b/i,
  /\bmet dt\b/i,
  /\bcrest\b/i,
  /\bcatalog\b/i,
  /\bplate \d/i,
  /\bfigure \d/i,
  /\bherbarium\b/i,
  /\bspecimen\b/i,
  /\bwatercolor\b/i,
  /\blithograph\b/i,
  /\bfresco\b/i,
  /\bmosaic\b/i,
  /\bstatuette\b/i,
  /\bceramic\b/i,
  /\bceramica\b/i,
  /\blacquered\b/i,
  /\bparchment\b/i,
  /\bguarda corpo\b/i,
  /\btrash\b/i,
  /\bconstruction\b/i,
  /\bcemetery\b/i,
  /\bcementerio\b/i,
  /\bministro\b/i,
  /\bminister\b/i,
  /\bpresidente\b/i,
  /\bpresident\b/i,
  /\binauguraci[oó]n\b/i,
  /\bconferencia\b/i,
  /\bconference\b/i,
  /\bpress release\b/i,
  /\bficafe\b/i,
  /\bceremony\b/i,
  /\bceremonia\b/i,
  /\bcourthouse\b/i,
  /\bincendio\b/i,
  /\bwildfire\b/i,
  /\bforest fire\b/i,
  /\bflood\b/i,
  /\binundaci[oó]n\b/i,
  /\bearthquake\b/i,
  /\bterremoto\b/i,
  /\buss\s/i,
  /\bnavy\b/i,
  /\bwarship\b/i,
  /\bmilitary\b/i,
  /\banchors\b/i,
  /\bstern dock\b/i,
  /\bflea market\b/i,
  /\btrajan'?s market\b/i,
  /\bmercado de pulgas\b/i,
];

interface SectorSearchProfile {
  id: string;
  detectRegex: RegExp;
  commonsQueries: string[];
  globalFallbackQueries: string[];
  sectorLabels: Record<string, string>;
  mustMatchRegex: RegExp;
  antiMatchRegex?: RegExp;
}

const SECTOR_PROFILES: SectorSearchProfile[] = [
  {
    id: 'playa',
    detectRegex: /\b(playa|costa|mar|isla|bahia|oceano|caribe|snorkel|buceo|beach|coast|coastal|ocean|island|bay|cove|praia|plage|cote|spiaggia|mare|strand|kuste|litoral|cala)\b/i,
    commonsQueries: ['beach', 'playa', 'coast'],
    globalFallbackQueries: ['beach bay', 'coastline'],
    sectorLabels: {
      es: 'Playa y Costa',
      en: 'Beach & Coast',
      pt: 'Praia e Costa',
      fr: 'Plage & Côte',
      it: 'Mare e Costa',
      de: 'Strand & Küste',
    },
    mustMatchRegex: /\b(beach|beaches|playa|playas|praia|plage|spiaggia|strand|coast|coastal|costa|litoral|shore|shoreline|seaside|bay|bahia|baia|cove|cala|ocean|oceano|sea|mar|island|isla|ilha|surf|sand|arena|copacabana|ipanema|lagoon|turquoise|reef|arrecife|cliff|acantilado)\b/i,
    antiMatchRegex: /\b(bird|birds|ave|aves|campylorhynchus|wren|pelican|gull|parrot|wildlife|fauna|animal|monkey|mono|hotel|resort|lobby|bedroom|room|interior|night|edited|catedral|cathedral|church|iglesia|museum|museo|plaza de armas|castle|castillo|vineyard|vinedo|winery|bodega|restaurant|restaurante|market|mercado|turtle|tortuga|train|tren|station|estacion|food|comida|dish|plato|forest|bosque|jungle|selva|rainforest|waterfall|cascada|glacier|glaciar|snow|nieve)\b/i,
  },
  {
    id: 'montana',
    detectRegex: /\b(montana|montaña|andes|alpes|cordillera|volcan|glaciar|trekking|senderismo|cumbre|nevado|sierra|valle|mountain|mountains|alpine|peak|summit|montanha|montagne|montagna|berge|gebirge)\b/i,
    commonsQueries: ['mountain', 'cordillera', 'alpine'],
    globalFallbackQueries: ['alpine mountain', 'mountain peak'],
    sectorLabels: {
      es: 'Montaña',
      en: 'Mountain',
      pt: 'Montanha',
      fr: 'Montagne',
      it: 'Montagna',
      de: 'Berge',
    },
    mustMatchRegex: /\b(mountain|mountains|montana|montanas|montanha|montagne|montagna|berge|gebirge|peak|peaks|pico|summit|cumbre|andes|alps|alpes|alpine|cordillera|sierra|ridge|valley|valle|volcan|volcano|volcán|glacier|glaciar|snow|nieve|cerro|nevado|hiking|trekking|trek|trail|sendero|machu picchu|rainbow mountain|mirador|huayna|fitz roy|torres del paine|sugarloaf|pao de acucar)\b/i,
    antiMatchRegex: /\b(beach|playa|praia|plage|spiaggia|strand|surf|coral|reef|museum|museo|restaurant|restaurante|food|comida|dish|plato|market|mercado|hotel|desert|desierto|dunes|dunas|cathedral|catedral|church|iglesia|vineyard|vinedo|winery|jungle|selva|rainforest)\b/i,
  },
  {
    id: 'cultura',
    detectRegex: /\b(cultura|historia|historico|ciudad|urbano|arquitectura|museo|patrimonio|colonial|arqueologia|arte|pueblo|culture|history|heritage|museum|architecture|historic|histoire|storia|kultur|geschichte)\b/i,
    commonsQueries: ['historic plaza', 'cathedral', 'architecture'],
    globalFallbackQueries: ['historic architecture', 'old town square'],
    sectorLabels: {
      es: 'Cultura e Historia',
      en: 'Culture & History',
      pt: 'Cultura e História',
      fr: 'Culture & Histoire',
      it: 'Cultura e Storia',
      de: 'Kultur & Geschichte',
    },
    mustMatchRegex: /\b(cathedral|catedral|church|iglesia|basilica|temple|templo|shrine|pagoda|castle|castillo|palace|palacio|plaza|square|historic|historical|old town|colonial|architecture|arquitectura|ruins|ruinas|archaeological|arqueologic|monument|monumento|museum|museo|bridge|puente|notre dame|colosseum|louvre|acropolis|forum|fort|fortaleza|centro historico)\b/i,
    antiMatchRegex: /\b(beach|playa|surf|turtle|tortuga|shark|tiburon|coral|recipe|receta|salad|ensalada|food|comida|dish|plato|vineyard|vinedo|winery|jungle|selva|rainforest|waterfall|cascada|desert|desierto|dunas|dunes|glacier|glaciar|bird|ave|wildlife|fauna)\b/i,
  },
  {
    id: 'gastronomia',
    detectRegex: /\b(gastronomia|vino|vinedo|bodega|culinario|cocina|comida|cafe|cata|mercado|enoturismo|sabores|gastronomy|food|wine|vineyard|winery|cuisine|gastronomie|vin|wein|vinho)\b/i,
    commonsQueries: ['food', 'market', 'vineyard'],
    globalFallbackQueries: ['vineyard wine', 'food market'],
    sectorLabels: {
      es: 'Gastronomía',
      en: 'Gastronomy',
      pt: 'Gastronomia',
      fr: 'Gastronomie',
      it: 'Gastronomia',
      de: 'Gastronomie',
    },
    mustMatchRegex: /\b(vineyard|vineyards|vinedo|vinedos|winery|bodega|cantina|wine|vino|vinho|wein|restaurant|restaurante|trattoria|osteria|cafe|bistro|harvest|cosecha|grape|uva|market|mercado|cuisine|cocina|culinary|culinario|food|comida|dish|plato|meal|cheese|queso|bread|pan|pasta|taco|mole|pastry|bakery|panaderia|tapas|paella|ceviche|empanada|asado|ramen|sushi|gelato|gastronomy|gastronomia|chef|kitchen)\b/i,
    antiMatchRegex: /\b(forest|bosque|jungle|selva|rainforest|waterfall|cascada|glacier|glaciar|summit|cumbre|peak|beach|playa|coral|reef|bird|birds|ave|aves|wildlife|fauna|monkey|mono|snake|lizard|frog|butterfly|cemetery|airport|subway|highway|battle|war|raw fish|dead fish|fishmonger|fish market|pescaderia|peixaria|fish stall|herring|sardine|salmon fillet|butcher|carniceria|slaughter|carcass|raw meat|supermarket|grocery|vending|packaging|canned|label|logo|factory|warehouse|trash|dump|cathedral|catedral|church|iglesia|castle|castillo|desert|desierto|dunes|dunas|flea|vintage|antique|street|alley|delivery|motorcycle|truck|scooter|van|bus)\b/i,
  },
  {
    id: 'aventura',
    detectRegex: /\b(aventura|desierto|canon|dunas|safari|escalada|4x4|rafting|deporte|extremo|altiplano|salar|ruta|exploracion|adventure|desert|canyon|dunes|deserto|aventure|avventura|abenteuer|wuste)\b/i,
    commonsQueries: ['desert dunes', 'canyon', 'rafting'],
    globalFallbackQueries: ['desert dunes', 'canyon landscape'],
    sectorLabels: {
      es: 'Aventura y Desierto',
      en: 'Adventure & Desert',
      pt: 'Aventura e Deserto',
      fr: 'Aventure & Désert',
      it: 'Avventura e Deserto',
      de: 'Abenteuer & Wüste',
    },
    mustMatchRegex: /\b(desert|desierto|deserto|wuste|canyon|canon|dunes|dunas|rafting|kayak|climbing|escalada|expedition|altiplano|salar|rock formation|sandstone|atacama|gorge|desfiladero|rapids|rapidos|oasis|safari)\b/i,
    antiMatchRegex: /\b(cathedral|catedral|church|iglesia|museum|museo|indoor|restaurant|restaurante|food|comida|dish|plato|vineyard|vinedo|winery|beach|playa|rainforest|selva|jungle|waterfall|cascada|glacier|snow|nieve|bird|ave|parking|highway|street|roadtrip)\b/i,
  },
  {
    id: 'naturaleza',
    detectRegex: /\b(naturaleza|selva|bosque|jungla|fauna|flora|parque|ecoturismo|rio|cascada|catarata|reserva|aves|manglar|amazonas|nuboso|nature|forest|jungle|national park|waterfall|river|natureza|foret|natura|foresta|natur|wald)\b/i,
    commonsQueries: ['rainforest', 'national park', 'waterfall'],
    globalFallbackQueries: ['rainforest river', 'waterfall forest'],
    sectorLabels: {
      es: 'Naturaleza y Selva',
      en: 'Nature & Forest',
      pt: 'Natureza e Selva',
      fr: 'Nature & Forêt',
      it: 'Natura e Foresta',
      de: 'Natur & Wald',
    },
    mustMatchRegex: /\b(nature|naturaleza|natureza|forest|bosque|floresta|foret|wald|jungle|selva|rainforest|cloud forest|national park|parque nacional|waterfall|waterfalls|cascada|catarata|river|rio|lake|lago|laguna|wetland|mangrove|manglar|reserve|reserva|wildlife|fauna|flora|canopy|moss|meadow|lagoon|laguna|fjords?)\b/i,
    antiMatchRegex: /\b(cathedral|catedral|church|iglesia|skyscraper|rascacielos|subway|metro|traffic|mall|shopping|food|comida|dish|plato|restaurant|restaurante|vineyard|vinedo|winery|market|mercado|beach|playa|surf|desert|desierto|dunas|dunes|wine|vino|kitchen|cocina)\b/i,
  },
];

// Map common Spanish country names to English for better Wikimedia Commons recall
const COUNTRY_ALIASES: Record<string, string> = {
  peru: 'Peru',
  chile: 'Chile',
  mexico: 'Mexico',
  italia: 'Italy',
  francia: 'France',
  espana: 'Spain',
  brasil: 'Brazil',
  argentina: 'Argentina',
  japon: 'Japan',
  grecia: 'Greece',
  portugal: 'Portugal',
  colombia: 'Colombia',
  ecuador: 'Ecuador',
  bolivia: 'Bolivia',
  uruguay: 'Uruguay',
  'costa rica': 'Costa Rica',
  panama: 'Panama',
  cuba: 'Cuba',
  'republica dominicana': 'Dominican Republic',
  islandia: 'Iceland',
  noruega: 'Norway',
  suiza: 'Switzerland',
  alemania: 'Germany',
  reino: 'United Kingdom',
  inglaterra: 'England',
  escocia: 'Scotland',
  tailandia: 'Thailand',
  indonesia: 'Indonesia',
  vietnam: 'Vietnam',
  australia: 'Australia',
  'nueva zelanda': 'New Zealand',
  marruecos: 'Morocco',
  egipto: 'Egypt',
  turquia: 'Turkey',
  croacia: 'Croatia',
  estados: 'United States',
  canada: 'Canada',
};

const PLACE_ALIASES: Record<string, string> = {
  toscana: 'Tuscany',
  florencia: 'Florence',
  venecia: 'Venice',
  napoles: 'Naples',
  roma: 'Rome',
  milan: 'Milan',
  londres: 'London',
  estambul: 'Istanbul',
  atenas: 'Athens',
  praga: 'Prague',
  viena: 'Vienna',
  lisboa: 'Lisbon',
  kioto: 'Kyoto',
  tokio: 'Tokyo',
  seul: 'Seoul',
  pekin: 'Beijing',
  'el cairo': 'Cairo',
  'nueva york': 'New York',
  munich: 'Munich',
  berlin: 'Berlin',
  paris: 'Paris',
};

export function isAllowedWikimediaUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return null;
    if (!ALLOWED_IMAGE_HOSTS.has(parsed.hostname)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function stripTrackingParams(rawUrl: string): string {
  const parsed = isAllowedWikimediaUrl(rawUrl);
  if (!parsed) return rawUrl;
  parsed.search = '';
  return parsed.toString();
}

function cleanFileTitle(rawTitle: string): string {
  return rawTitle
    .replace(/^File:/i, '')
    .replace(/\.(jpg|jpeg|webp|png)$/i, '')
    .replace(/\b(panoramio|wikimedia|commons|flickr|unsplash|shutterstock|getty)\b/gi, ' ')
    .replace(/\b(dsc|img|pxl|dji|gp|sam|mg|p)\s*[_-]?\d{3,}\w*\b/gi, ' ')
    .replace(/\b\d{4,}\b/g, ' ')
    .replace(/\s*\([^)]*\)/g, ' ')
    .replace(/\s*\[[^\]]*\]/g, ' ')
    .replace(/[_–—]+/g, ' ')
    .replace(/\s+-\s+/g, ', ')
    .replace(/\s*,\s*,+/g, ', ')
    .replace(/^[,\s-]+|[,\s-]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const GENERIC_CAPTION_WORDS = new Set([
  'view', 'vista', 'panorama', 'panoramic', 'panoramica', 'photo', 'foto', 'image', 'imagen',
  'landscape', 'paisaje', 'sunset', 'sunrise', 'atardecer', 'amanecer', 'morning', 'evening',
  'summer', 'winter', 'spring', 'autumn', 'fall', 'verano', 'invierno', 'primavera', 'otono',
  'by', 'the', 'from', 'near', 'and', 'del', 'las', 'los', 'con', 'para', 'por', 'una', 'uno',
  'crop', 'cropped', 'edited', 'hdr', 'raw', 'file', 'untitled', 'dsc', 'img', 'wiki',
  'north', 'south', 'east', 'west', 'central', 'old', 'new', 'great', 'high', 'big', 'small',
]);

function buildShortLocationCredit(
  rawTitle: string,
  cleanRegion: string,
  country: string | null,
  fromCountryFallback: boolean
): string {
  const baseLocation = fromCountryFallback && country ? country : cleanRegion;
  const cleaned = cleanFileTitle(rawTitle);
  if (!cleaned) return baseLocation;

  // Split into segments (e.g. "Montalcino, Toscana" -> ["Montalcino", "Toscana"])
  const segments = cleaned
    .split(/,/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 3 && s.length <= 28 && !/\d/.test(s));

  const baseNorm = normalizeToken(baseLocation);
  const firstSegment = segments[0] ?? '';
  const firstNorm = normalizeToken(firstSegment);
  const firstWords = firstNorm.split(/\s+/).filter(Boolean);

  const isAliasDuplicate = Object.entries(PLACE_ALIASES).some(
    ([esKey, enVal]) =>
      (baseNorm.includes(esKey) && firstNorm.includes(normalizeToken(enVal))) ||
      (baseNorm.includes(normalizeToken(enVal)) && firstNorm.includes(esKey))
  );

  const isUsefulSubPlace =
    firstSegment.length >= 3 &&
    firstSegment.length <= 24 &&
    firstWords.length >= 1 &&
    firstWords.length <= 2 &&
    !baseNorm.includes(firstNorm) &&
    !firstNorm.includes(baseNorm) &&
    !isAliasDuplicate &&
    !firstWords.every((w) => GENERIC_CAPTION_WORDS.has(w)) &&
    /^[a-zA-ZÀ-ÿ'’\s-]+$/.test(firstSegment) &&
    !/\b(by|photo|view|street|market|food|fish|plate|wine|bottle|glass|dish|meal|salad|cake|bread|soup|meat|chicken|dog|cat|car|bus|train|road|beach|playa|coast|scene|shot|vineyard|vineyards|winery|mountain|mountains|hills?|valley|in|of|at|on|over|above|around|near|quintessential|typical|beautiful|amazing|classic|morning|evening|afternoon|night|aerial|drone|looking|across|towards|between|outside|inside)\b/i.test(
      firstNorm
    );

  // Format cleanly as "Lugar, Estado/Provincia, País" when a clean sub-place is present
  if (isUsefulSubPlace && !fromCountryFallback) {
    const titleCased = firstSegment.replace(/\b[a-zà-ÿ]/g, (c) => c.toUpperCase());
    return `${titleCased}, ${baseLocation}`;
  }

  return baseLocation;
}

function normalizeToken(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function extractPlaceParts(region: string): {
  mainPlace: string;
  country: string | null;
  displayCountry: string | null;
} {
  const parts = region
    .split(/[,/|–—-]/)
    .map((p) => p.trim())
    .filter(Boolean);
  const rawMain = parts[0] || region.trim();
  const normMain = normalizeToken(rawMain);
  const mainPlace = PLACE_ALIASES[normMain] ?? rawMain;
  const rawCountry = parts.length > 1 ? parts[parts.length - 1] : null;
  if (!rawCountry) return { mainPlace, country: null, displayCountry: null };

  const normCountry = normalizeToken(rawCountry);
  for (const [esKey, enVal] of Object.entries(COUNTRY_ALIASES)) {
    if (normCountry === esKey || normCountry.startsWith(`${esKey} `)) {
      return { mainPlace, country: enVal, displayCountry: rawCountry };
    }
  }
  return { mainPlace, country: rawCountry, displayCountry: rawCountry };
}

function detectSectorProfile(sector: string): SectorSearchProfile | null {
  const norm = normalizeToken(sector);
  for (const profile of SECTOR_PROFILES) {
    if (profile.detectRegex.test(norm)) {
      return profile;
    }
  }
  return null;
}

function cleanHtml(input: string | undefined): string {
  if (!input) return '';
  return input
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

interface RawWikiCandidate {
  pageid: number;
  title: string;
  url: string;
  sourcePageUrl: string;
  width: number;
  height: number;
  mime: string;
  description: string;
  sourceName?: string;
  score: number;
  matchesSector: boolean;
  fromCountryFallback: boolean;
  fromGlobalSectorFallback?: boolean;
}

function resolveVerifiedWikimediaSourceName(
  sourcePageUrl: string,
  extmetadata?: {
    LicenseShortName?: { value?: string };
    AttributionRequired?: { value?: string };
    UsageTerms?: { value?: string };
  }
): string | undefined {
  try {
    const parsed = new URL(sourcePageUrl);
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'commons.wikimedia.org') {
      return undefined;
    }
  } catch {
    return undefined;
  }

  const licenseShort = cleanHtml(extmetadata?.LicenseShortName?.value);
  const usageTerms = cleanHtml(extmetadata?.UsageTerms?.value);
  const attributionRequired = cleanHtml(extmetadata?.AttributionRequired?.value).toLowerCase();

  // No verified license metadata -> omit source attribution
  if (!licenseShort && !usageTerms) return undefined;

  const combinedLicense = `${licenseShort} ${usageTerms}`;
  // Public domain / CC0 / explicit AttributionRequired=false -> no attribution required
  if (
    attributionRequired === 'false' ||
    /\b(cc0|creative commons zero|public domain|pd-|pd$)\b/i.test(combinedLicense)
  ) {
    return undefined;
  }

  if (
    attributionRequired === 'true' ||
    /\b(cc[- ]?by|creative commons attribution|gfdl|attribution)\b/i.test(combinedLicense)
  ) {
    return 'Wikimedia Commons';
  }

  return undefined;
}

function isValidTravelPhoto(
  title: string,
  mime: string,
  width: number,
  height: number,
  description: string
): boolean {
  if (mime !== 'image/jpeg' && mime !== 'image/webp') return false;
  if (width < 800 || height < 450) return false;
  const ratio = width / Math.max(height, 1);
  if (ratio < 1.25 || ratio > 2.65) return false;

  const textToCheck = `${title} ${description.slice(0, 220)}`;
  for (const rx of REJECT_TITLE_PATTERNS) {
    if (rx.test(textToCheck)) return false;
  }
  return true;
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 7000): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function searchWikimediaCommons(
  searchQuery: string,
  limit = 22,
  fromCountryFallback = false,
  fromGlobalSectorFallback = false
): Promise<Array<Omit<RawWikiCandidate, 'score' | 'matchesSector'>>> {
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    generator: 'search',
    gsrnamespace: '6',
    gsrlimit: String(limit),
    gsrsearch: `${searchQuery} filetype:bitmap`,
    prop: 'imageinfo',
    iiprop: 'url|size|mime|extmetadata',
    iiurlwidth: '1280',
  });

  const data = (await fetchJsonWithTimeout(
    `https://commons.wikimedia.org/w/api.php?${params.toString()}`
  )) as {
    query?: {
      pages?: Record<
        string,
        {
          pageid?: number;
          title?: string;
          imageinfo?: Array<{
            url?: string;
            thumburl?: string;
            width?: number;
            height?: number;
            mime?: string;
            descriptionurl?: string;
            extmetadata?: {
              ImageDescription?: { value?: string };
              Artist?: { value?: string };
              LicenseShortName?: { value?: string };
              AttributionRequired?: { value?: string };
              UsageTerms?: { value?: string };
            };
          }>;
        }
      >;
    };
  } | null;

  const pages = data?.query?.pages;
  if (!pages) return [];

  const results: Array<Omit<RawWikiCandidate, 'score' | 'matchesSector'>> = [];
  for (const page of Object.values(pages)) {
    const info = page.imageinfo?.[0];
    if (!info) continue;
    const rawUrl = info.thumburl || info.url;
    if (!rawUrl) continue;
    const cleanUrl = stripTrackingParams(rawUrl);
    if (!isAllowedWikimediaUrl(cleanUrl)) continue;

    const title = page.title || '';
    const description = cleanHtml(info.extmetadata?.ImageDescription?.value);
    const width = Number(info.width || 0);
    const height = Number(info.height || 0);
    const mime = String(info.mime || '');

    if (!isValidTravelPhoto(title, mime, width, height, description)) continue;

    const sourcePageUrl =
      info.descriptionurl || `https://commons.wikimedia.org/wiki/${encodeURIComponent(title)}`;
    const sourceName = resolveVerifiedWikimediaSourceName(sourcePageUrl, info.extmetadata);

    results.push({
      pageid: page.pageid || 0,
      title,
      url: cleanUrl,
      sourcePageUrl,
      width,
      height,
      mime,
      description,
      ...(sourceName ? { sourceName } : {}),
      fromCountryFallback,
      fromGlobalSectorFallback,
    });
  }

  return results;
}

function scoreCandidate(
  candidate: Omit<RawWikiCandidate, 'score' | 'matchesSector'>,
  placeTokens: string[],
  countryTokens: string[],
  customSectorTokens: string[],
  profile: SectorSearchProfile | null
): { score: number; matchesSector: boolean } {
  const titleNorm = normalizeToken(candidate.title);
  const descNorm = normalizeToken(candidate.description);
  const combined = `${titleNorm} ${descNorm}`;

  let score = 0;
  let matchesSector = false;

  // Strong priority for exact sector match
  if (profile) {
    const inTitle = profile.mustMatchRegex.test(titleNorm);
    const inDesc = profile.mustMatchRegex.test(descNorm);
    if (inTitle) {
      score += 50;
      matchesSector = true;
    } else if (inDesc) {
      score += 32;
      matchesSector = true;
    }

    if (
      profile.antiMatchRegex &&
      (profile.antiMatchRegex.test(titleNorm) || profile.antiMatchRegex.test(descNorm.slice(0, 260)))
    ) {
      score -= 80;
      matchesSector = false;
    }
  } else if (customSectorTokens.length > 0) {
    for (const tok of customSectorTokens) {
      if (tok.length >= 3 && titleNorm.includes(tok)) {
        score += 38;
        matchesSector = true;
      } else if (tok.length >= 3 && descNorm.includes(tok)) {
        score += 20;
        matchesSector = true;
      }
    }
  }

  // Prefer exact city/region over country fallback, and country fallback over global sector fallback
  if (!candidate.fromCountryFallback && !candidate.fromGlobalSectorFallback) {
    score += 22;
  } else if (candidate.fromCountryFallback && !candidate.fromGlobalSectorFallback) {
    score += 10;
  }

  // Relevance to destination place name
  for (const token of placeTokens) {
    if (token.length >= 3 && titleNorm.includes(token)) score += 10;
    else if (token.length >= 3 && descNorm.includes(token)) score += 4;
  }

  // Strongly prefer matching country (prevents e.g. "Paris, Kentucky" for "París, Francia")
  if (countryTokens.length > 0) {
    const matchesCountry = countryTokens.some((tok) => tok.length >= 3 && combined.includes(tok));
    if (matchesCountry) {
      score += 24;
    } else if (/\b(kentucky|texas|tennessee|illinois|indiana|ohio|arkansas|georgia|virginia|maine|ontario|usa|united states)\b/.test(combined)) {
      score -= 60;
    }
  }

  // Crisp landscape proportions
  const ratio = candidate.width / Math.max(candidate.height, 1);
  if (ratio >= 1.4 && ratio <= 2.0) score += 14;
  else if (ratio >= 1.28 && ratio <= 2.35) score += 8;

  // Prefer higher resolution originals
  if (candidate.width >= 2000) score += 8;
  else if (candidate.width >= 1200) score += 5;

  // Small boost for scenic cues
  if (/\b(panorama|panoramic|sunset|sunrise|aerial|vista|view|paisaje|landscape)\b/.test(combined)) {
    score += 6;
  }

  return { score, matchesSector };
}

export async function fetchRealDestinationPhotos(
  region: string,
  sector: string,
  language: string
): Promise<DestinationPhotoItem[]> {
  const cleanRegion = region.trim();
  const cleanSector = sector.trim();
  const { mainPlace, country, displayCountry } = extractPlaceParts(cleanRegion);
  const asciiMainPlace = normalizeToken(mainPlace).trim();
  const asciiSector = normalizeToken(cleanSector).trim();

  const profile = detectSectorProfile(cleanSector);
  const placeTokens = normalizeToken(mainPlace)
    .split(/[^a-z0-9]+/)
    .filter((tok) => tok.length >= 3);
  const countryTokens = country
    ? Array.from(
        new Set([
          ...normalizeToken(country).split(/[^a-z0-9]+/).filter((t) => t.length >= 3),
          ...normalizeToken(cleanRegion)
            .split(/[^a-z0-9]+/)
            .filter((t) => t.length >= 3 && !placeTokens.includes(t)),
        ])
      )
    : [];
  const customSectorTokens = asciiSector
    .split(/[^a-z0-9]+/)
    .filter((tok) => tok.length >= 3 && !['and', 'del', 'las', 'los', 'the'].includes(tok));

  // Build strict place + sector queries FIRST (include English country name when available to prevent namesake hits)
  const sectorTerms = profile ? profile.commonsQueries : customSectorTokens.slice(0, 2);
  const disambiguatedPlace =
    country && normalizeToken(country) !== asciiMainPlace
      ? `${asciiMainPlace} ${normalizeToken(country)}`
      : asciiMainPlace;
  const primaryQueries = [
    ...sectorTerms.map((term) => `${disambiguatedPlace} ${term}`),
    ...sectorTerms.slice(0, 1).map((term) => `${asciiMainPlace} ${term}`),
  ];

  const primaryResultsArrays = await Promise.all(
    primaryQueries.map((q) => searchWikimediaCommons(q, 24, false, false))
  );

  const allCandidates: Array<Omit<RawWikiCandidate, 'score' | 'matchesSector'>> = [];
  for (const arr of primaryResultsArrays) {
    allCandidates.push(...arr);
  }

  // Deduplicate & score candidates
  const allGeoTokens = Array.from(new Set([...placeTokens, ...countryTokens]));
  const geoTokenRegexes = allGeoTokens
    .filter((tok) => tok.length >= 3)
    .map((tok) => new RegExp(`\\b${tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i'));

  const evaluate = (
    items: Array<Omit<RawWikiCandidate, 'score' | 'matchesSector'>>,
    allowGlobal: boolean
  ) => {
    const seen = new Set<string>();
    const out: RawWikiCandidate[] = [];
    for (const item of items) {
      const key = normalizeToken(cleanFileTitle(item.title));
      if (!key || seen.has(key) || seen.has(item.url)) continue;
      seen.add(key);
      seen.add(item.url);

      // Strict geographic word-boundary check for Tier 1 & Tier 2; Tier 3 allows other destinations of the SAME sector
      if (!allowGlobal && !item.fromGlobalSectorFallback && geoTokenRegexes.length > 0) {
        const text = normalizeToken(`${item.title} ${item.description}`);
        const geoMatch = geoTokenRegexes.some((rx) => rx.test(text));
        if (!geoMatch) continue;
      }

      const { score, matchesSector } = scoreCandidate(
        item,
        placeTokens,
        countryTokens,
        customSectorTokens,
        profile
      );
      out.push({ ...item, score, matchesSector });
    }
    out.sort((a, b) => b.score - a.score);
    return out;
  };

  let scored = evaluate(allCandidates, false);
  let sectorStrict = scored.filter((c) => c.matchesSector && c.score > 10);

  // Tier 2: if city lacks enough strict sector matches, expand to country + SAME sector
  if (sectorStrict.length < 4 && country && normalizeToken(country) !== asciiMainPlace) {
    const countryQueries = sectorTerms.map((term) => `${normalizeToken(country)} ${term}`);
    const countryArrays = await Promise.all(
      countryQueries.map((q) => searchWikimediaCommons(q, 24, true, false))
    );
    for (const arr of countryArrays) {
      allCandidates.push(...arr);
    }
    scored = evaluate(allCandidates, false);
    sectorStrict = scored.filter((c) => c.matchesSector && c.score > 10);
  }

  // Tier 3: NEVER mix another sector! If destination + sector still has fewer than 3 verified matches,
  // pull verified photos of the SAME sector from other destinations.
  const hasExplicitSector = Boolean(profile || customSectorTokens.length > 0);
  if (hasExplicitSector && sectorStrict.length < 3) {
    const globalQueries = profile
      ? profile.globalFallbackQueries
      : [customSectorTokens.slice(0, 2).join(' ')];
    const globalArrays = await Promise.all(
      globalQueries.map((q) => searchWikimediaCommons(q, 22, true, true))
    );
    for (const arr of globalArrays) {
      allCandidates.push(...arr);
    }
    scored = evaluate(allCandidates, true);
    sectorStrict = scored.filter((c) => c.matchesSector && c.score > 10);
  }

  // When a sector was selected, strictly return ONLY sector-matching photos (empty -> client shows that sector's thematic fallback).
  // Only allow broad destination fallback when the user left Sector completely empty.
  const finalPool = hasExplicitSector ? sectorStrict : scored;
  const top = finalPool.slice(0, 6);

  const sectorDisplayLabel = profile
    ? profile.sectorLabels[language] ?? profile.sectorLabels.es
    : cleanSector;

  return top.map((item, idx) => {
    const shortCredit = item.fromGlobalSectorFallback
      ? sectorDisplayLabel
      : buildShortLocationCredit(
          item.title,
          cleanRegion,
          displayCountry ?? country,
          item.fromCountryFallback
        );
    return {
      id: `real-${item.pageid || idx}-${idx}`,
      imageUrl: `/api/image-proxy?url=${encodeURIComponent(item.url)}`,
      originalUrl: item.url,
      sourcePageUrl: item.sourcePageUrl,
      label: shortCredit,
      caption: shortCredit,
      ...(item.sourceName ? { sourceName: item.sourceName } : {}),
    };
  });
}

// Simple bounded in-memory cache for proxied destination photos (fast slide switching + export)
interface CachedImage {
  contentType: string;
  buffer: Buffer;
  timestamp: number;
}
const imageCache = new Map<string, CachedImage>();
const MAX_CACHE_ITEMS = 40;
const CACHE_TTL_MS = 1000 * 60 * 30; // 30 minutes
const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB cap

export async function fetchProxiedWikimediaImage(
  rawUrl: string
): Promise<{ contentType: string; buffer: Buffer } | { error: string; status: number }> {
  const safeUrl = isAllowedWikimediaUrl(rawUrl);
  if (!safeUrl) {
    return { error: 'URL de imagen no permitida.', status: 400 };
  }

  const cacheKey = safeUrl.toString();
  const cached = imageCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return { contentType: cached.contentType, buffer: cached.buffer };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);

  try {
    const upstream = await fetch(cacheKey, {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'image/webp,image/jpeg,image/*;q=0.8',
      },
    });

    if (upstream.url && !isAllowedWikimediaUrl(upstream.url)) {
      return { error: 'Redirección no permitida.', status: 403 };
    }

    if (!upstream.ok) {
      return { error: 'No se pudo cargar la fotografía.', status: upstream.status };
    }

    const contentType = upstream.headers.get('content-type') || 'image/jpeg';
    if (!contentType.startsWith('image/')) {
      return { error: 'El recurso no es una imagen válida.', status: 415 };
    }

    const arrayBuffer = await upstream.arrayBuffer();
    if (arrayBuffer.byteLength > MAX_IMAGE_BYTES) {
      return { error: 'La imagen supera el tamaño máximo permitido.', status: 413 };
    }

    const buffer = Buffer.from(arrayBuffer);

    if (imageCache.size >= MAX_CACHE_ITEMS) {
      const oldestKey = imageCache.keys().next().value;
      if (oldestKey) imageCache.delete(oldestKey);
    }
    imageCache.set(cacheKey, { contentType, buffer, timestamp: Date.now() });

    return { contentType, buffer };
  } catch {
    return { error: 'Error al descargar la fotografía de referencia.', status: 502 };
  } finally {
    clearTimeout(timer);
  }
}
