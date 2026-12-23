import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  buildSimpleDestinationNewsUrl,
  buildTravelGoogleUrl,
  formatStage1Output,
  formatStage2Output,
} from './src/utils/formatter.ts';
import {
  fetchProxiedWikimediaImage,
  fetchRealDestinationPhotos,
} from './server/destinationPhotos.ts';
import type { FallbackNewsCard, NewsItem, SourceCitation, TourItem } from './src/types/travel.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const GEMINI_TIMEOUT_MS = 4500;
const QUIET_FALLBACK_MESSAGE =
  'Mostrando accesos directos a Google; el resumen en vivo no está disponible por ahora.';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
      timeout: GEMINI_TIMEOUT_MS,
      retryOptions: { attempts: 1 },
    },
  });
}

function sanitizeHttpUrl(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const cleaned = raw
    .trim()
    .replace(/^\[|\]$/g, '')
    .replace(/^<|>$/g, '')
    .replace(/[),.;]+$/, '');

  // Handle markdown links like [text](https://...)
  const mdMatch = cleaned.match(/https?:\/\/[^\s)\]]+/i);
  const candidate = mdMatch ? mdMatch[0] : cleaned;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

function verifyGroundedUrl(
  candidateUrl: string | null,
  citations: SourceCitation[]
): string | null {
  if (!candidateUrl || citations.length === 0) return null;

  const exact = citations.find((c) => c.url === candidateUrl);
  if (exact) return exact.url;

  try {
    const cand = new URL(candidateUrl);
    const sameHost = citations.find((c) => {
      try {
        return new URL(c.url).hostname.replace(/^www\./, '') === cand.hostname.replace(/^www\./, '');
      } catch {
        return false;
      }
    });
    if (sameHost) return sameHost.url;
  } catch {
    return null;
  }
  return null;
}

interface ParsedRawItem {
  index: number;
  url: string | null;
  tour: string;
  precio: string;
  descripcion: string;
}

function parseStage1Text(rawText: string): ParsedRawItem[] {
  const items: ParsedRawItem[] = [];
  const blockRegex =
    /(?:\*{0,2}Item\s*(\d+)\*{0,2})\s*\n([\s\S]*?)(?=(?:\n\s*\*{0,2}Item\s*\d+\*{0,2}\s*\n)|$)/gi;

  let match: RegExpExecArray | null;
  while ((match = blockRegex.exec(rawText)) !== null) {
    const index = Number(match[1]) || items.length + 1;
    const body = match[2] || '';

    const extractField = (labels: string[]): string => {
      const pattern = new RegExp(
        `(?:^|\\n)\\s*(?:[-*]\\s*)?\\*{0,2}(?:${labels.join('|')})\\*{0,2}\\s*:\\s*([\\s\\S]*?)(?=(?:\\n\\s*(?:[-*]\\s*)?\\*{0,2}(?:URL|Tour|Precio|Descripci[oó]n)\\*{0,2}\\s*:)|$)`,
        'i'
      );
      const fieldMatch = body.match(pattern);
      return fieldMatch
        ? fieldMatch[1]
            .replace(/\*\*/g, '')
            .replace(/\s+/g, ' ')
            .trim()
        : '';
    };

    const rawUrl = extractField(['URL', 'Enlace', 'Link']);
    const tour = extractField(['Tour', 'Nombre']);
    const precio = extractField(['Precio', 'Costo', 'Tarifa']);
    const descripcion = extractField(['Descripci[oó]n', 'Resumen']);

    if (tour) {
      items.push({
        index,
        url: sanitizeHttpUrl(rawUrl),
        tour,
        precio: precio || 'Consultar precio actualizado',
        descripcion: descripcion || 'Experiencia turística disponible según temporada.',
      });
    }
  }

  return items.slice(0, 3);
}

const LANGUAGE_NAMES: Record<string, string> = {
  es: 'español',
  en: 'inglés (English)',
  pt: 'portugués (Português)',
  fr: 'francés (Français)',
  it: 'italiano (Italiano)',
  de: 'alemán (Deutsch)',
};

async function fetchToursOnce(
  ai: GoogleGenAI,
  region: string,
  sector: string,
  fecha: string,
  languageCode: string
) {
  const targetLanguage = LANGUAGE_NAMES[languageCode] ?? 'español';

  const systemInstruction = `Eres un investigador experto en turismo y viajes con anclaje de búsqueda en tiempo real.
Tu objetivo es encontrar EXACTAMENTE 3 tours, excursiones o experiencias turísticas REALES y disponibles que pertenezcan al sector y región indicados por el usuario, considerando la temporada o fecha solicitada.

Reglas estrictas:
1. Usa la herramienta de búsqueda de Google para verificar tours reales, operadores o plataformas existentes y precios aproximados vigentes.
2. Nunca inventes ni alucines URLs. Copia únicamente URLs reales provenientes de los resultados de búsqueda.
3. Todo el contenido generado (nombres de tours, precios descriptivos y descripciones) debe estar escrito 100% en ${targetLanguage}.
4. Mantén EXACTAMENTE las etiquetas de campo "Item 1", "Item 2", "Item 3", "URL:", "Tour:", "Precio:", "Descripción:" tal como aparecen en la plantilla para permitir el procesamiento estructurado.

Formato obligatorio (sin introducción ni conclusión extra):

Item 1
URL: [Link directo real]
Tour: [Nombre del tour o excursión en ${targetLanguage}]
Precio: [Precio estimado en USD o moneda local, escrito en ${targetLanguage}]
Descripción: [Resumen conciso de la experiencia y atracciones principales en 2 a 3 oraciones en ${targetLanguage}]

Item 2
URL: [Link directo real]
Tour: [Nombre del tour o excursión en ${targetLanguage}]
Precio: [Precio estimado en USD o moneda local]
Descripción: [Resumen conciso de la experiencia y atracciones principales en 2 a 3 oraciones en ${targetLanguage}]

Item 3
URL: [Link directo real]
Tour: [Nombre del tour o excursión en ${targetLanguage}]
Precio: [Precio estimado en USD o moneda local]
Descripción: [Resumen conciso de la experiencia y atracciones principales en 2 a 3 oraciones en ${targetLanguage}]`;

  const prompt = `Investiga 3 tours, actividades o atracciones turísticas reales y disponibles con estos datos:
* Región: ${region}
* Sector: ${sector}
* Fecha / Temporada: ${fecha}
* Idioma de respuesta: ${targetLanguage}

Asegúrate de responder únicamente con Item 1, Item 2 e Item 3 siguiendo la estructura exacta.`;

  const promise = ai.interactions.create({
    model: 'gemini-helium',
    input: prompt,
    system_instruction: systemInstruction,
    tools: [{ type: 'google_search' }],
    store: false,
  });
  // Prevent unhandled rejections if our short timeout wins the race
  promise.catch(() => {});
  return await withTimeout(promise, GEMINI_HARD_TIMEOUT_MS, 'UPSTREAM_TIMEOUT');
}

function classifyFallbackReason(err: unknown): 'rate_limit' | 'timeout' | 'unavailable' {
  const rawMessage = err instanceof Error ? err.message : String(err);
  if (rawMessage === 'UPSTREAM_TIMEOUT' || rawMessage === 'NEWS_TIMEOUT' || /timeout|abort/i.test(rawMessage)) {
    return 'timeout';
  }
  if (rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')) {
    return 'rate_limit';
  }
  return 'unavailable';
}

function mapGeminiError(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  if (rawMessage === 'UPSTREAM_TIMEOUT' || rawMessage === 'NEWS_TIMEOUT') {
    return { status: 504, message: QUIET_FALLBACK_MESSAGE };
  }
  if (rawMessage === 'MISSING_API_KEY') {
    return { status: 500, message: QUIET_FALLBACK_MESSAGE };
  }
  if (rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('400')) {
    return { status: 400, message: QUIET_FALLBACK_MESSAGE };
  }
  if (rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('403')) {
    return { status: 403, message: QUIET_FALLBACK_MESSAGE };
  }
  if (rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')) {
    return { status: 429, message: QUIET_FALLBACK_MESSAGE };
  }
  return { status: 502, message: QUIET_FALLBACK_MESSAGE };
}

interface CachedToursEntry {
  query: { region: string; sector: string; fecha: string };
  tours: TourItem[];
  citations: SourceCitation[];
  stage1Text: string;
  stage2Text: string;
  timestamp: number;
}

interface CachedNewsEntry {
  query: { region: string; sector: string; fecha: string };
  news: NewsItem[];
  citations: SourceCitation[];
  timestamp: number;
}

const toursCache = new Map<string, CachedToursEntry>();
const newsCache = new Map<string, CachedNewsEntry>();
const toursInFlight = new Map<string, Promise<CachedToursEntry | null>>();
const newsInFlight = new Map<string, Promise<CachedNewsEntry | null>>();

const MAX_CACHE_ITEMS = 60;
const CACHE_TTL_MS = 1000 * 60 * 15; // 15 minutes
const GEMINI_HARD_TIMEOUT_MS = 4800; // Strictly under gateway timeout
const QUOTA_COOLDOWN_MS = 1000 * 45; // 45s fast-fail cooldown after 429

let quotaCooldownUntil = 0;

function makeQueryCacheKey(region: string, sector: string, fecha: string, language: string): string {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  return `${norm(region)}|${norm(sector)}|${norm(fecha)}|${norm(language)}`;
}

function setBoundedCache<T>(map: Map<string, T>, key: string, value: T) {
  if (map.size >= MAX_CACHE_ITEMS) {
    const oldestKey = map.keys().next().value;
    if (oldestKey) map.delete(oldestKey);
  }
  map.set(key, value);
}

function withTimeout<T>(promise: Promise<T>, ms: number, errorCode: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(errorCode)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function buildFallbackNewsCards(
  region: string,
  sector: string,
  fecha: string,
  language: string
): FallbackNewsCard[] {
  const contextLabel = fecha || sector || region;
  const cleanSector = sector && sector.toLowerCase() !== 'turismo' ? sector : '';
  return [
    {
      id: 'dest-news',
      meta: `${region} · Viaje y temporada`,
      title: `Noticias de viaje en ${region}`,
      summary: `Novedades filtradas sobre turismo, parques y temporada${fecha ? ` (${fecha})` : ''}.`,
      url: buildSimpleDestinationNewsUrl({ region, sector, fecha, language }),
    },
    {
      id: 'sector-guide',
      meta: `${cleanSector || 'Rutas'} · ${region}`,
      title: `Guías, rutas y parques de ${cleanSector || 'turismo'}`,
      summary: `Explora senderos, accesos, parques y recomendaciones actualizadas para visitar ${region}.`,
      url: buildTravelGoogleUrl({ region, sector, fecha, intent: 'guide', language }),
    },
    {
      id: 'compare-ops',
      meta: `${contextLabel} · Operadores`,
      title: 'Comparar operadores e itinerarios',
      summary: `Compara tours, rutas, agencias y rangos de precios estimados para ${region}${fecha ? ` en ${fecha}` : ''}.`,
      url: buildTravelGoogleUrl({ region, sector, fecha, intent: 'compare', language }),
    },
  ];
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/search-tours', async (req: Request, res: Response) => {
    const region = typeof req.body?.region === 'string' ? req.body.region.trim() : '';
    const sector =
      typeof req.body?.sector === 'string' && req.body.sector.trim()
        ? req.body.sector.trim()
        : 'Turismo';
    const fecha =
      typeof req.body?.fecha === 'string' && req.body.fecha.trim()
        ? req.body.fecha.trim()
        : 'Próxima temporada';
    const language = typeof req.body?.language === 'string' ? req.body.language.trim() : 'es';

    if (!region) {
      res.status(400).json({
        error: 'Ingresa una región o destino (ej, Perú) antes de iniciar la búsqueda.',
      });
      return;
    }

    if (region.length > 120 || sector.length > 80 || fecha.length > 80) {
      res.status(400).json({
        error: 'Los campos ingresados exceden la longitud máxima permitida.',
      });
      return;
    }

    const forceRefresh = req.body?.forceRefresh === true;
    const cacheKey = makeQueryCacheKey(region, sector, fecha, language);
    const compareGoogleUrl = buildTravelGoogleUrl({
      region,
      sector,
      fecha,
      intent: 'compare',
      language,
    });

    const sendToursFallback = (reason: 'rate_limit' | 'timeout' | 'unavailable') => {
      res.status(200).json({
        query: { region, sector, fecha },
        tours: [],
        citations: [],
        stage1Text: '',
        stage2Text: '',
        fallback: true,
        fallbackReason: reason,
        message: QUIET_FALLBACK_MESSAGE,
        googleSearchUrl: compareGoogleUrl,
      });
    };

    if (!forceRefresh) {
      const cached = toursCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS && cached.tours.length > 0) {
        res.json({
          query: cached.query,
          tours: cached.tours,
          citations: cached.citations,
          stage1Text: cached.stage1Text,
          stage2Text: cached.stage2Text,
          cached: true,
        });
        return;
      }

      if (Date.now() < quotaCooldownUntil) {
        sendToursFallback('rate_limit');
        return;
      }
    }

    try {
      let pending = !forceRefresh ? toursInFlight.get(cacheKey) : undefined;
      if (!pending) {
        pending = (async (): Promise<CachedToursEntry | null> => {
          const ai = getGeminiClient();
          const interaction = await fetchToursOnce(ai, region, sector, fecha, language);

          const citationsMap = new Map<string, SourceCitation>();
          for (const step of interaction.steps ?? []) {
            if (step.type === 'model_output') {
              for (const block of step.content ?? []) {
                if (block.type === 'text') {
                  for (const ann of block.annotations ?? []) {
                    if (ann.type === 'url_citation' && ann.url) {
                      const safeUrl = sanitizeHttpUrl(ann.url);
                      if (safeUrl && !citationsMap.has(safeUrl)) {
                        citationsMap.set(safeUrl, {
                          url: safeUrl,
                          title: ann.title?.trim() || undefined,
                        });
                      }
                    }
                  }
                }
              }
            }
          }
          const citations = Array.from(citationsMap.values());

          let fullText = interaction.output_text?.trim() ?? '';
          if (!fullText) {
            const chunks: string[] = [];
            for (const step of interaction.steps ?? []) {
              if (step.type === 'model_output') {
                for (const block of step.content ?? []) {
                  if (block.type === 'text' && block.text) {
                    chunks.push(block.text);
                  }
                }
              }
            }
            fullText = chunks.join('\n').trim();
          }

          const parsedItems = parseStage1Text(fullText);
          if (parsedItems.length === 0) return null;

          const tours: TourItem[] = parsedItems.map((item, idx) => {
            const num = idx + 1;
            const verifiedUrl =
              verifyGroundedUrl(item.url, citations) ??
              (citations[idx]?.url ? citations[idx].url : null);

            return {
              index: num,
              label: `${String(num).padStart(2, '0')} / ${String(parsedItems.length).padStart(2, '0')}`,
              tour: item.tour,
              precio: item.precio,
              descripcion: item.descripcion,
              sourceUrl: verifiedUrl,
              googleSearchUrl: buildTravelGoogleUrl({
                region,
                sector,
                fecha,
                queryText: item.tour,
                intent: 'tour',
                language,
              }),
            };
          });

          const entry: CachedToursEntry = {
            query: { region, sector, fecha },
            tours,
            citations,
            stage1Text: formatStage1Output(tours),
            stage2Text: formatStage2Output(tours),
            timestamp: Date.now(),
          };
          setBoundedCache(toursCache, cacheKey, entry);
          return entry;
        })();

        toursInFlight.set(cacheKey, pending);
        pending
          .finally(() => {
            if (toursInFlight.get(cacheKey) === pending) {
              toursInFlight.delete(cacheKey);
            }
          })
          .catch(() => {});
      }

      const entry = await pending;
      if (!entry) {
        sendToursFallback('unavailable');
        return;
      }

      res.json({
        query: entry.query,
        tours: entry.tours,
        citations: entry.citations,
        stage1Text: entry.stage1Text,
        stage2Text: entry.stage2Text,
      });
    } catch (err) {
      const reason = classifyFallbackReason(err);
      if (reason === 'rate_limit') {
        quotaCooldownUntil = Date.now() + QUOTA_COOLDOWN_MS;
      }
      sendToursFallback(reason);
    }
  });

  app.post('/api/translate-tours', async (req: Request, res: Response) => {
    const targetLanguageCode =
      typeof req.body?.targetLanguage === 'string' ? req.body.targetLanguage.trim() : '';
    const targetLanguage = LANGUAGE_NAMES[targetLanguageCode];
    const query = req.body?.query;
    const rawTours = Array.isArray(req.body?.tours) ? req.body.tours : [];
    const rawNews = Array.isArray(req.body?.news) ? req.body.news : [];

    if (!targetLanguage) {
      res.status(400).json({ error: 'Idioma de destino no válido.' });
      return;
    }

    if (!query || (rawTours.length === 0 && rawNews.length === 0)) {
      res.status(400).json({ error: 'No hay contenido válido para traducir.' });
      return;
    }

    const sanitizedPayload = {
      query: {
        region: String(query.region ?? '').slice(0, 120),
        sector: String(query.sector ?? '').slice(0, 80),
        fecha: String(query.fecha ?? '').slice(0, 80),
      },
      tours: rawTours.slice(0, 6).map((t: Record<string, unknown>, idx: number) => ({
        index: Number(t.index) || idx + 1,
        tour: String(t.tour ?? '').slice(0, 240),
        precio: String(t.precio ?? '').slice(0, 120),
        descripcion: String(t.descripcion ?? '').slice(0, 800),
      })),
      news: rawNews.slice(0, 6).map((n: Record<string, unknown>, idx: number) => ({
        index: Number(n.index) || idx + 1,
        titulo: String(n.titulo ?? '').slice(0, 240),
        fecha: String(n.fecha ?? '').slice(0, 80),
        resumen: String(n.resumen ?? '').slice(0, 600),
        fuente: String(n.fuente ?? '').slice(0, 100),
      })),
    };

    try {
      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: `Eres un traductor editorial profesional especializado en turismo. Traduce fielmente los campos de texto al idioma ${targetLanguage}. Conserva nombres propios geográficos o de operadores, cifras monetarias exactas y códigos de divisa (como USD, EUR, PEN, BRL). No agregues explicaciones ni comentarios.`,
        input: JSON.stringify(sanitizedPayload),
        store: false,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              query: {
                type: 'object',
                properties: {
                  region: { type: 'string' },
                  sector: { type: 'string' },
                  fecha: { type: 'string' },
                },
                required: ['region', 'sector', 'fecha'],
              },
              tours: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    index: { type: 'number' },
                    tour: { type: 'string' },
                    precio: { type: 'string' },
                    descripcion: { type: 'string' },
                  },
                  required: ['index', 'tour', 'precio', 'descripcion'],
                },
              },
              news: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    index: { type: 'number' },
                    titulo: { type: 'string' },
                    fecha: { type: 'string' },
                    resumen: { type: 'string' },
                    fuente: { type: 'string' },
                  },
                  required: ['index', 'titulo', 'fecha', 'resumen', 'fuente'],
                },
              },
            },
            required: ['query', 'tours', 'news'],
          },
        },
      });

      const jsonStr = interaction.output_text?.trim() || '';
      const parsed = JSON.parse(jsonStr) as {
        query: { region: string; sector: string; fecha: string };
        tours: Array<{ index: number; tour: string; precio: string; descripcion: string }>;
        news: Array<{ index: number; titulo: string; fecha: string; resumen: string; fuente: string }>;
      };

      const translatedRegion = parsed.query?.region?.trim() || sanitizedPayload.query.region;
      const translatedSector = parsed.query?.sector?.trim() || sanitizedPayload.query.sector;
      const translatedFecha = parsed.query?.fecha?.trim() || sanitizedPayload.query.fecha;

      const translatedTours: TourItem[] = rawTours.map(
        (original: Record<string, unknown>, idx: number) => {
          const match = parsed.tours[idx] ?? parsed.tours.find((p) => p.index === idx + 1);
          const tourTitle = match?.tour?.trim() || String(original.tour ?? '');
          const total = rawTours.length;
          return {
            index: idx + 1,
            label: `${String(idx + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`,
            tour: tourTitle,
            precio: match?.precio?.trim() || String(original.precio ?? ''),
            descripcion: match?.descripcion?.trim() || String(original.descripcion ?? ''),
            sourceUrl:
              typeof original.sourceUrl === 'string' ? sanitizeHttpUrl(original.sourceUrl) : null,
            googleSearchUrl: buildTravelGoogleUrl({
              region: translatedRegion,
              sector: translatedSector,
              fecha: translatedFecha,
              queryText: tourTitle,
              intent: 'tour',
              language: targetLanguageCode,
            }),
          };
        }
      );

      const translatedNews: NewsItem[] = rawNews.map(
        (original: Record<string, unknown>, idx: number) => {
          const match = (parsed.news || [])[idx] ?? (parsed.news || []).find((n) => n.index === idx + 1);
          const title = match?.titulo?.trim() || String(original.titulo ?? '');
          const total = rawNews.length;
          return {
            index: idx + 1,
            label: `${String(idx + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`,
            titulo: title,
            fecha: match?.fecha?.trim() || String(original.fecha ?? ''),
            resumen: match?.resumen?.trim() || String(original.resumen ?? ''),
            fuente: match?.fuente?.trim() || String(original.fuente ?? ''),
            sourceUrl: null,
            googleSearchUrl: buildTravelGoogleUrl({
              region: translatedRegion,
              sector: translatedSector,
              fecha: translatedFecha,
              queryText: title,
              intent: 'news',
              language: targetLanguageCode,
            }),
          };
        }
      );

      res.json({
        query: {
          region: translatedRegion,
          sector: parsed.query?.sector?.trim() || sanitizedPayload.query.sector,
          fecha: parsed.query?.fecha?.trim() || sanitizedPayload.query.fecha,
        },
        tours: translatedTours,
        news: translatedNews,
        stage1Text: formatStage1Output(translatedTours),
        stage2Text: formatStage2Output(translatedTours),
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/destination-news', async (req: Request, res: Response) => {
    const region = typeof req.body?.region === 'string' ? req.body.region.trim() : '';
    const sector =
      typeof req.body?.sector === 'string' && req.body.sector.trim()
        ? req.body.sector.trim()
        : 'Turismo';
    const fecha =
      typeof req.body?.fecha === 'string' && req.body.fecha.trim()
        ? req.body.fecha.trim()
        : 'Actualidad';
    const language = typeof req.body?.language === 'string' ? req.body.language.trim() : 'es';
    const targetLanguage = LANGUAGE_NAMES[language] ?? 'español';

    if (!region) {
      res.status(400).json({ error: 'Indica una región o país para buscar noticias.' });
      return;
    }

    if (region.length > 120 || sector.length > 80 || fecha.length > 80) {
      res.status(400).json({ error: 'Los campos ingresados exceden la longitud permitida.' });
      return;
    }

    const forceRefresh = req.body?.forceRefresh === true;
    const cacheKey = makeQueryCacheKey(region, sector, fecha, language);

    const sendNewsFallback = (reason: 'rate_limit' | 'timeout' | 'unavailable') => {
      res.status(200).json({
        query: { region, sector, fecha },
        news: [],
        citations: [],
        fallback: true,
        fallbackReason: reason,
        message: QUIET_FALLBACK_MESSAGE,
        fallbackCards: buildFallbackNewsCards(region, sector, fecha, language),
      });
    };

    if (!forceRefresh) {
      const cached = newsCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS && cached.news.length > 0) {
        res.json({
          query: cached.query,
          news: cached.news,
          citations: cached.citations,
          cached: true,
        });
        return;
      }

      if (Date.now() < quotaCooldownUntil) {
        sendNewsFallback('rate_limit');
        return;
      }
    }

    try {
      let pending = !forceRefresh ? newsInFlight.get(cacheKey) : undefined;
      if (!pending) {
        pending = (async (): Promise<CachedNewsEntry | null> => {
          const ai = getGeminiClient();
          const interactionPromise = ai.interactions.create({
            model: 'gemini-helium',
            system_instruction: `Eres un editor de noticias de viajes y turismo con búsqueda en tiempo real.
Encuentra EXACTAMENTE 3 noticias, novedades o actualizaciones reales y recientes sobre destinos turísticos, aperturas, eventos, temporadas o recomendaciones de tours en la región y sector indicados.

Reglas estrictas:
1. Usa Google Search para encontrar noticias o avisos reales y recientes (2025-2026 en adelante o temporada vigente).
2. Nunca inventes URLs. Usa únicamente URLs reales provenientes de los resultados de búsqueda.
3. Escribe todo el contenido 100% en ${targetLanguage}.
4. Mantén EXACTAMENTE las etiquetas "Noticia 1", "Noticia 2", "Noticia 3", "URL:", "Título:", "Fecha:", "Fuente:" y "Resumen:".

Formato obligatorio (sin introducción ni conclusión extra):

Noticia 1
URL: [Link directo real]
Título: [Titular conciso en ${targetLanguage}]
Fecha: [Fecha aproximada o mes/año de la noticia]
Fuente: [Nombre del medio o portal]
Resumen: [Resumen informativo en 1 a 2 oraciones en ${targetLanguage}]

Noticia 2
URL: [Link directo real]
Título: [Titular conciso en ${targetLanguage}]
Fecha: [Fecha aproximada o mes/año de la noticia]
Fuente: [Nombre del medio o portal]
Resumen: [Resumen informativo en 1 a 2 oraciones en ${targetLanguage}]

Noticia 3
URL: [Link directo real]
Título: [Titular conciso en ${targetLanguage}]
Fecha: [Fecha aproximada o mes/año de la noticia]
Fuente: [Nombre del medio o portal]
Resumen: [Resumen informativo en 1 a 2 oraciones en ${targetLanguage}]`,
            input: `Busca 3 noticias recientes de turismo, destinos o tours para:
* Región / País: ${region}
* Sector: ${sector}
* Fecha / Temporada de interés: ${fecha}
* Idioma de respuesta: ${targetLanguage}`,
            tools: [{ type: 'google_search' }],
            store: false,
          });
          // Prevent unhandled rejections if the short timeout wins the race
          interactionPromise.catch(() => {});
          const interaction = await withTimeout(
            interactionPromise,
            GEMINI_HARD_TIMEOUT_MS,
            'UPSTREAM_TIMEOUT'
          );

          const citationsMap = new Map<string, SourceCitation>();
          for (const step of interaction.steps ?? []) {
            if (step.type === 'model_output') {
              for (const block of step.content ?? []) {
                if (block.type === 'text') {
                  for (const ann of block.annotations ?? []) {
                    if (ann.type === 'url_citation' && ann.url) {
                      const safeUrl = sanitizeHttpUrl(ann.url);
                      if (safeUrl && !citationsMap.has(safeUrl)) {
                        citationsMap.set(safeUrl, {
                          url: safeUrl,
                          title: ann.title?.trim() || undefined,
                        });
                      }
                    }
                  }
                }
              }
            }
          }
          const citations = Array.from(citationsMap.values());

          let fullText = interaction.output_text?.trim() ?? '';
          if (!fullText) {
            const chunks: string[] = [];
            for (const step of interaction.steps ?? []) {
              if (step.type === 'model_output') {
                for (const block of step.content ?? []) {
                  if (block.type === 'text' && block.text) chunks.push(block.text);
                }
              }
            }
            fullText = chunks.join('\n').trim();
          }

          const newsItems: NewsItem[] = [];
          const blockRegex =
            /(?:\*{0,2}Noticia\s*(\d+)\*{0,2})\s*\n([\s\S]*?)(?=(?:\n\s*\*{0,2}Noticia\s*\d+\*{0,2}\s*\n)|$)/gi;
          let match: RegExpExecArray | null;
          while ((match = blockRegex.exec(fullText)) !== null) {
            const body = match[2] || '';
            const extract = (labels: string[]): string => {
              const rx = new RegExp(
                `(?:^|\\n)\\s*(?:[-*]\\s*)?\\*{0,2}(?:${labels.join('|')})\\*{0,2}\\s*:\\s*([\\s\\S]*?)(?=(?:\\n\\s*(?:[-*]\\s*)?\\*{0,2}(?:URL|T[ií]tulo|Fecha|Fuente|Resumen)\\*{0,2}\\s*:)|$)`,
                'i'
              );
              const m = body.match(rx);
              return m ? m[1].replace(/\*\*/g, '').replace(/\s+/g, ' ').trim() : '';
            };

            const titulo = extract(['T[ií]tulo', 'Titular']);
            const fechaPub = extract(['Fecha', 'Date']);
            const fuente = extract(['Fuente', 'Medio', 'Source']);
            const resumen = extract(['Resumen', 'Descripci[oó]n']);

            if (titulo) {
              const idx = newsItems.length;
              newsItems.push({
                index: idx + 1,
                label: `${String(idx + 1).padStart(2, '0')} / 03`,
                titulo,
                fecha: fechaPub || fecha,
                resumen: resumen || titulo,
                fuente: fuente || 'Google News',
                sourceUrl: null,
                googleSearchUrl: buildTravelGoogleUrl({
                  region,
                  sector,
                  fecha,
                  queryText: titulo,
                  intent: 'news',
                  language,
                }),
              });
            }
          }

          const finalNews = newsItems.slice(0, 3).map((item, idx, arr) => ({
            ...item,
            index: idx + 1,
            label: `${String(idx + 1).padStart(2, '0')} / ${String(arr.length).padStart(2, '0')}`,
          }));

          if (finalNews.length === 0) return null;

          const entry: CachedNewsEntry = {
            query: { region, sector, fecha },
            news: finalNews,
            citations,
            timestamp: Date.now(),
          };
          setBoundedCache(newsCache, cacheKey, entry);
          return entry;
        })();

        newsInFlight.set(cacheKey, pending);
        pending
          .finally(() => {
            if (newsInFlight.get(cacheKey) === pending) {
              newsInFlight.delete(cacheKey);
            }
          })
          .catch(() => {});
      }

      const entry = await pending;
      if (!entry) {
        sendNewsFallback('unavailable');
        return;
      }

      res.json({
        query: entry.query,
        news: entry.news,
        citations: entry.citations,
      });
    } catch (err) {
      const reason = classifyFallbackReason(err);
      if (reason === 'rate_limit') {
        quotaCooldownUntil = Date.now() + QUOTA_COOLDOWN_MS;
      }
      sendNewsFallback(reason);
    }
  });

  app.post('/api/destination-photos', async (req: Request, res: Response) => {
    const region = typeof req.body?.region === 'string' ? req.body.region.trim() : '';
    const sector = typeof req.body?.sector === 'string' ? req.body.sector.trim() : '';
    const language = typeof req.body?.language === 'string' ? req.body.language.trim() : 'es';

    if (!region) {
      res.status(400).json({ error: 'Indica una región o lugar para buscar fotografías reales.' });
      return;
    }

    if (region.length > 120 || sector.length > 80) {
      res.status(400).json({ error: 'Los campos ingresados exceden la longitud permitida.' });
      return;
    }

    try {
      const photos = await fetchRealDestinationPhotos(region, sector, language);
      res.json({ region, photos });
    } catch {
      res.status(502).json({ error: 'No fue posible obtener fotografías reales del destino.' });
    }
  });

  app.get('/api/image-proxy', async (req: Request, res: Response) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    if (!rawUrl) {
      res.status(400).send('Falta el parámetro url.');
      return;
    }

    const result = await fetchProxiedWikimediaImage(rawUrl);
    if ('error' in result) {
      res.status(result.status).send(result.error);
      return;
    }

    res.setHeader('Content-Type', result.contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(result.buffer);
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Aplicación no compilada.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Explora & Viaja ejecutándose en http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Error al iniciar el servidor:', err);
  process.exit(1);
});
