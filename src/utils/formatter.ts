import type { TourItem } from '../types/travel.ts';

/**
 * Convierte el nombre del tour y la región en un slug de búsqueda de Google:
 * minúsculas, sin acentos, sin signos de puntuación y espacios reemplazados por '+'.
 */
export function buildGoogleSearchSlug(tourName: string, region: string): string {
  const combined = `${tourName} ${region}`.trim();
  const normalized = combined
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return normalized.replace(/ /g, '+');
}

export function buildGoogleSearchUrl(tourName: string, region: string): string {
  const slug = buildGoogleSearchSlug(tourName, region);
  return `https://www.google.com/search?q=${slug}`;
}

export function buildGoogleNewsUrl(queryText: string, region: string): string {
  const slug = buildGoogleSearchSlug(queryText, region);
  return `https://www.google.com/search?q=${slug}&tbm=nws`;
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
