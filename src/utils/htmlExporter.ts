import type { LanguageCode, UiDictionary } from '../i18n/translations.ts';
import type { NewsItem, SearchQuery, TourItem } from '../types/travel.ts';

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeUrl(url: string): string {
  if (url.startsWith('data:image/')) {
    return url;
  }
  if (url.startsWith('/')) {
    return url;
  }
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '#';
  }
  return '#';
}

/**
 * Optimiza y convierte una imagen a Data URI JPEG (máx. 1280px ancho) para que
 * el carrusel animado completo se incruste de forma ligera y autónoma en el HTML.
 */
export async function imageUrlToCompactDataUri(url: string, maxWidth = 1280): Promise<string> {
  if (url.startsWith('data:image/')) {
    return url;
  }
  try {
    const res = await fetch(url);
    if (!res.ok) return url;
    const blob = await res.blob();
    const objectUrl = URL.createObjectURL(blob);

    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('No se pudo cargar la imagen.'));
        image.src = objectUrl;
      });

      const scale = Math.min(1, maxWidth / Math.max(img.naturalWidth, 1));
      const width = Math.round(img.naturalWidth * scale);
      const height = Math.round(img.naturalHeight * scale);

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return url;
      ctx.drawImage(img, 0, 0, width, height);
      return canvas.toDataURL('image/jpeg', 0.78);
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    return url;
  }
}

/**
 * Genera el documento HTML autónomo y autocontenido cumpliendo las directrices
 * de Generate 4 - Diseño Web: sin CDNs externas, bordes rectos (border-radius: 0),
 * cabecera limpia de 16px, carrusel fotográfico animado (CSS puro, sin texto superpuesto),
 * barra de contexto #F1F1F1, idioma localizado y feed alternando #FFFFFF / #F9F9F9 / #FFFFFF.
 */
export function buildStandaloneHtml(
  query: SearchQuery,
  heroImageSrcs: string[],
  tours: TourItem[],
  language: LanguageCode,
  t: UiDictionary,
  news: NewsItem[] = []
): string {
  const safeRegion = escapeHtml(query.region);
  const safeSector = escapeHtml(query.sector);
  const safeFecha = escapeHtml(query.fecha);
  const safeAlt = escapeHtml(t.heroAlt);
  const safeBrand = escapeHtml(t.brandName);
  const safeViewDetails = escapeHtml(t.viewDetails);
  const safeCtxDest = escapeHtml(t.contextDestination);
  const safeCtxEnv = escapeHtml(t.contextEnvironment);
  const safeCtxDate = escapeHtml(t.contextDate);
  const safeFooterGenerated = escapeHtml(t.footerGeneratedFor);

  const slides = heroImageSrcs.length > 0 ? heroImageSrcs : [''];
  const slideDurationSec = 6;
  const totalDurationSec = slides.length * slideDurationSec;

  const slideshowCss =
    slides.length > 1
      ? `
    .hero-galeria {
      position: relative;
      width: 100%;
      height: 380px;
      overflow: hidden;
      background-color: #F1F1F1;
    }

    .hero-slide {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      opacity: 0;
      animation: carrusel-movimiento ${totalDurationSec}s infinite ease-in-out;
      will-change: opacity, transform;
    }

    @keyframes carrusel-movimiento {
      0% {
        opacity: 0;
        transform: scale(1) translate3d(0, 0, 0);
      }
      ${(10 / slides.length).toFixed(2)}% {
        opacity: 1;
      }
      ${(100 / slides.length).toFixed(2)}% {
        opacity: 1;
      }
      ${(116 / slides.length).toFixed(2)}% {
        opacity: 0;
        transform: scale(1.07) translate3d(-1.5%, -0.6%, 0);
      }
      100% {
        opacity: 0;
        transform: scale(1.07) translate3d(-1.5%, -0.6%, 0);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .hero-slide {
        animation: none;
      }
      .hero-slide:first-child {
        opacity: 1;
      }
    }`
      : `
    .hero-galeria {
      width: 100%;
      background-color: #F1F1F1;
      overflow: hidden;
    }

    .hero-slide {
      width: 100%;
      max-height: 380px;
      object-fit: cover;
      display: block;
    }`;

  const slidesHtml = slides
    .map((src, idx) => {
      const safeSrc = escapeHtml(sanitizeUrl(src));
      const delay = idx * slideDurationSec;
      const inlineStyle =
        slides.length > 1
          ? `animation-delay: ${delay}s;`
          : `width: 100%; max-height: 380px; object-fit: cover; display: block;`;
      return `      <img class="hero-slide" src="${safeSrc}" alt="${idx === 0 ? safeAlt : ''}" style="${inlineStyle}" />`;
    })
    .join('\n');

  const cardsHtml = tours
    .map((item, idx) => {
      const bg = idx % 2 === 1 ? '#F9F9F9' : '#FFFFFF';
      const indexLabel = `${String(idx + 1).padStart(2, '0')} / ${String(tours.length).padStart(2, '0')}`;
      const safeTitle = escapeHtml(item.tour);
      const safePrice = escapeHtml(item.precio);
      const safeDesc = escapeHtml(item.descripcion);
      const safeLink = escapeHtml(sanitizeUrl(item.googleSearchUrl));

      return `      <article class="experiencia" style="background-color: ${bg};">
        <div class="experiencia-inner">
          <div class="indice">${indexLabel}</div>
          <h2 class="titulo">${safeTitle}</h2>
          <div class="precio">${safePrice}</div>
          <p class="descripcion">${safeDesc}</p>
          <a class="enlace" href="${safeLink}" target="_blank" rel="noopener noreferrer">${safeViewDetails} &rarr;</a>
        </div>
      </article>`;
    })
    .join('\n');

  return `<!DOCTYPE html>
<html lang="${language}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeBrand} — ${safeRegion}</title>
  <style>
    *, *::before, *::after {
      box-sizing: border-box;
      border-radius: 0;
    }

    html, body {
      margin: 0;
      padding: 0;
      background-color: #FFFFFF;
      color: #0D0D0D;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
      -webkit-font-smoothing: antialiased;
    }

    .contenedor {
      width: 100%;
      background-color: #FFFFFF;
    }

    .encabezado {
      width: 100%;
      padding: 16px 24px;
      background-color: #FFFFFF;
      border-bottom: 1px solid #E5E5E5;
    }

    .marca {
      margin: 0;
      font-size: 13px;
      font-weight: 700;
      letter-spacing: 0.14em;
      color: #0D0D0D;
      text-transform: uppercase;
    }
${slideshowCss}

    .barra-contexto {
      width: 100%;
      padding: 12px 24px;
      background-color: #F1F1F1;
      color: #0D0D0D;
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      border-bottom: 1px solid #E5E5E5;
      line-height: 1.6;
    }

    .barra-contexto .sep {
      color: #555555;
      margin: 0 10px;
      font-weight: 400;
    }

    .feed {
      width: 100%;
      background-color: #FFFFFF;
    }

    .experiencia {
      width: 100%;
      padding: 36px 24px;
      border-bottom: 1px solid #E5E5E5;
    }

    .experiencia-inner {
      max-width: 780px;
    }

    .indice {
      font-size: 12px;
      font-weight: 500;
      letter-spacing: 0.1em;
      color: #555555;
      font-variant-numeric: tabular-nums;
      margin-bottom: 12px;
    }

    .titulo {
      margin: 0 0 10px 0;
      font-family: Georgia, "Times New Roman", serif;
      font-size: 24px;
      font-weight: 700;
      line-height: 1.25;
      color: #0D0D0D;
    }

    .precio {
      display: inline-block;
      margin-bottom: 14px;
      padding: 4px 10px;
      background-color: #F1F1F1;
      color: #0D0D0D;
      font-size: 13px;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }

    .descripcion {
      margin: 0 0 18px 0;
      font-size: 15px;
      line-height: 1.65;
      color: #2B2B2B;
      max-width: 68ch;
    }

    .enlace {
      display: inline-block;
      font-size: 13px;
      font-weight: 700;
      color: #0D0D0D;
      text-decoration: none;
      border-bottom: 1px solid #0D0D0D;
      padding-bottom: 2px;
    }

    .enlace:hover {
      color: #555555;
      border-bottom-color: #555555;
    }

    .noticias-cabecera {
      padding: 28px 24px 16px 24px;
      background-color: #FFFFFF;
      border-bottom: 1px solid #E5E5E5;
    }

    .noticias-kicker {
      margin: 0 0 6px 0;
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.1em;
      color: #555555;
      text-transform: uppercase;
    }

    .noticias-titulo {
      margin: 0;
      font-family: Georgia, "Times New Roman", serif;
      font-size: 22px;
      font-weight: 700;
      color: #0D0D0D;
    }

    .noticia-meta {
      margin-bottom: 8px;
      font-size: 12px;
      color: #555555;
    }

    .pie {
      padding: 20px 24px;
      background-color: #FFFFFF;
      color: #555555;
      font-size: 12px;
    }

    @media (max-width: 600px) {
      .hero-galeria {
        height: 260px;
      }
      .encabezado, .barra-contexto, .experiencia, .pie {
        padding-left: 16px;
        padding-right: 16px;
      }
      .titulo {
        font-size: 20px;
      }
    }
  </style>
</head>
<body>
  <div class="contenedor">
    <header class="encabezado">
      <p class="marca">${safeBrand}</p>
    </header>

    <section class="hero-galeria">
${slidesHtml}
    </section>

    <div class="barra-contexto">
      <span>${safeCtxDest}: ${safeRegion}</span><span class="sep">|</span><span>${safeCtxEnv}: ${safeSector}</span><span class="sep">|</span><span>${safeCtxDate}: ${safeFecha}</span>
    </div>

    <main class="feed">
${cardsHtml}
    </main>
${
  news.length > 0
    ? `
    <section aria-label="${escapeHtml(t.newsSectionTitle)}">
      <div class="noticias-cabecera">
        <p class="noticias-kicker">${escapeHtml(t.newsSectionKicker)}</p>
        <h2 class="noticias-titulo">${escapeHtml(t.newsSectionTitle)}</h2>
      </div>
${news
  .map((item, idx) => {
    const bg = idx % 2 === 1 ? '#F9F9F9' : '#FFFFFF';
    return `      <article class="experiencia" style="background-color: ${bg};">
        <div class="experiencia-inner">
          <div class="noticia-meta">${escapeHtml(item.label)} &middot; ${escapeHtml(item.fuente)} &middot; ${escapeHtml(item.fecha)}</div>
          <h3 class="titulo" style="font-size: 20px;">${escapeHtml(item.titulo)}</h3>
          <p class="descripcion">${escapeHtml(item.resumen)}</p>
          <a class="enlace" href="${escapeHtml(sanitizeUrl(item.googleSearchUrl))}" target="_blank" rel="noopener noreferrer">${escapeHtml(t.newsViewOnGoogle)} &rarr;</a>
        </div>
      </article>`;
  })
  .join('\n')}
    </section>`
    : ''
}

    <footer class="pie">
      ${safeBrand} &mdash; ${safeFooterGenerated} ${safeRegion} (${safeFecha}).
    </footer>
  </div>
</body>
</html>`;
}
