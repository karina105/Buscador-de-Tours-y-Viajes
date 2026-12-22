import type { SectorPreset } from '../types/travel.ts';

export const SECTOR_PRESETS: SectorPreset[] = [
  {
    id: 'montana',
    label: 'Montaña',
    keywords: [
      'montana',
      'montaña',
      'andes',
      'alpes',
      'cordillera',
      'volcan',
      'volcán',
      'glaciar',
      'trekking',
      'senderismo',
      'cumbre',
      'patagonia',
      'nevado',
      'sierra',
      'valle',
      'mountain',
      'alpine',
      'montanha',
      'montagne',
      'montagna',
      'berge',
      'gebirge',
    ],
    imageUrl: '/src/assets/images/hero_montana_1797745880655.jpg',
    caption: 'Cordillera y laguna glaciar al amanecer',
  },
  {
    id: 'playa',
    label: 'Playa y Costa',
    keywords: [
      'playa',
      'costa',
      'mar',
      'isla',
      'oceano',
      'océano',
      'bahia',
      'bahía',
      'caribe',
      'buceo',
      'snorkel',
      'velero',
      'acantilado',
      'litoral',
      'archipielago',
      'archipiélago',
      'beach',
      'coast',
      'ocean',
      'praia',
      'plage',
      'cote',
      'spiaggia',
      'mare',
      'strand',
      'kuste',
    ],
    imageUrl: '/src/assets/images/hero_playa_1797745881545.jpg',
    caption: 'Bahía turquesa y acantilados al alba',
  },
  {
    id: 'cultura',
    label: 'Cultura e Historia',
    keywords: [
      'cultura',
      'historia',
      'historico',
      'histórico',
      'ciudad',
      'urbano',
      'arquitectura',
      'museo',
      'patrimonio',
      'colonial',
      'arqueologia',
      'arqueología',
      'arte',
      'pueblo',
      'centro',
      'culture',
      'history',
      'heritage',
      'museum',
      'histoire',
      'storia',
      'kultur',
      'geschichte',
    ],
    imageUrl: '/src/assets/images/hero_cultura_1797745883039.jpg',
    caption: 'Casco histórico y plaza al atardecer',
  },
  {
    id: 'gastronomia',
    label: 'Gastronomía',
    keywords: [
      'gastronomia',
      'gastronomía',
      'vino',
      'vinedo',
      'viñedo',
      'bodega',
      'culinario',
      'cocina',
      'comida',
      'cafe',
      'café',
      'cata',
      'mercado',
      'enoturismo',
      'sabores',
      'gastronomy',
      'food',
      'wine',
      'vineyard',
      'gastronomie',
      'vin',
      'wein',
      'vinho',
    ],
    imageUrl: '/src/assets/images/hero_gastronomia_1797745882321.jpg',
    caption: 'Terraza entre viñedos en luz matutina',
  },
  {
    id: 'aventura',
    label: 'Aventura y Desierto',
    keywords: [
      'aventura',
      'desierto',
      'canon',
      'cañón',
      'dunas',
      'safari',
      'escalada',
      '4x4',
      'rafting',
      'deporte',
      'extremo',
      'altiplano',
      'salar',
      'ruta',
      'exploracion',
      'exploración',
      'adventure',
      'desert',
      'canyon',
      'deserto',
      'aventure',
      'desert',
      'avventura',
      'abenteuer',
      'wuste',
    ],
    imageUrl: '/src/assets/images/hero_aventura_1797745884004.jpg',
    caption: 'Cañón desértico y sendero al amanecer',
  },
  {
    id: 'naturaleza',
    label: 'Naturaleza y Selva',
    keywords: [
      'naturaleza',
      'selva',
      'bosque',
      'jungla',
      'fauna',
      'flora',
      'parque',
      'ecoturismo',
      'rio',
      'río',
      'cascada',
      'catarata',
      'reserva',
      'aves',
      'manglar',
      'amazonas',
      'nuboso',
      'nature',
      'forest',
      'jungle',
      'natureza',
      'foret',
      'natura',
      'foresta',
      'natur',
      'wald',
    ],
    imageUrl: '/src/assets/images/hero_naturaleza_1797745882375.jpg',
    caption: 'Bosque nuboso y río entre bruma matinal',
  },
];

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function findMatchingSectorPreset(sectorInput: string): SectorPreset | null {
  const normInput = normalizeText(sectorInput).trim();
  if (!normInput) return null;

  for (const preset of SECTOR_PRESETS) {
    if (normalizeText(preset.label) === normInput) {
      return preset;
    }
  }

  let bestPreset: SectorPreset | null = null;
  let bestScore = 0;

  for (const preset of SECTOR_PRESETS) {
    let score = 0;
    for (const kw of preset.keywords) {
      const normalizedKw = normalizeText(kw);
      if (normInput.includes(normalizedKw)) {
        score += 3;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestPreset = preset;
    }
  }

  return bestPreset;
}

export function matchSectorPreset(sectorInput: string, regionInput = ''): SectorPreset {
  const strict = findMatchingSectorPreset(sectorInput);
  if (strict) return strict;

  const combined = normalizeText(`${sectorInput} ${regionInput}`);
  let bestPreset = SECTOR_PRESETS[0];
  let bestScore = 0;

  for (const preset of SECTOR_PRESETS) {
    let score = 0;
    for (const kw of preset.keywords) {
      if (combined.includes(normalizeText(kw))) {
        score += 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestPreset = preset;
    }
  }

  return bestPreset;
}
