export type FlavourId = 'berry' | 'kiwi' | 'banana' | 'strawberry';

export type ItemBox = readonly [x: number, y: number, w: number, h: number];

export type LayerName = 'word' | 'shadow' | 'bottle' | 'fruit' | 'corner';

export interface FruitPieceSpec {
  id: string;
  item: 1 | 2 | 3;
  x: number;
  y: number;
  w: number;
  rot: number;
  mirror: boolean;
  layer: 'fruit' | 'corner';
  bobDuration: number;
  bobDelay: number;
}

export interface ShadowSpec {
  id: string;
  cx: number;
  cy: number;
  w: number;
  h: number;
}

export interface FlavourSpec {
  id: FlavourId;
  word: string;
  bg: string;
  priceDa: number;
  subtitle: string;
  sheetUrl: string;
  items: readonly [ItemBox, ItemBox, ItemBox, ItemBox];
  bottle: {
    x: number;
    y: number;
    w: number;
  };
  pieces: readonly FruitPieceSpec[];
}

export const FRAME_W = 1440;
export const FRAME_H = 900;
export const SHEET_SIZE = 2048;

export const TRANSITION_MS = 970;
export const DRIFT_FACTOR = 0.14;
export const AUTOPLAY_MS = 2600;
export const INTERACTION_PAUSE_MS = 6000;
export const SWIPE_THRESHOLD_PX = 45;
export const OPENING_FAILSAFE_MS = 3000;

export const OPENING_EASING = 'cubic-bezier(0.22, 0.8, 0.3, 1)';
export const UNDERLINE_EASING = 'cubic-bezier(0.65, 0, 0.35, 1)';

export const PARALLAX_FACTORS: Record<LayerName, number> = {
  word: 0.4,
  shadow: 0.3,
  bottle: 0.15,
  fruit: 0.55,
  corner: 0.75,
};

export const LAYER_ORDER: readonly LayerName[] = [
  'word',
  'shadow',
  'bottle',
  'fruit',
  'corner',
];

export const COVER_TABLE: readonly (readonly [t: number, c: number])[] = [
  [0, 0],
  [0.031, 0.006],
  [0.134, 0.012],
  [0.206, 0.023],
  [0.278, 0.047],
  [0.34, 0.07],
  [0.412, 0.105],
  [0.485, 0.158],
  [0.546, 0.246],
  [0.583, 0.55],
  [0.62, 0.825],
  [0.69, 0.9],
  [0.79, 0.94],
  [0.85, 0.956],
  [0.93, 0.975],
  [1, 1],
];

export const FLOOR_SHADOWS: readonly ShadowSpec[] = [
  { id: 'left-fruit', cx: 345, cy: 650, w: 170, h: 24 },
  { id: 'bottle', cx: 720, cy: 708, w: 320, h: 30 },
  { id: 'right-fruit', cx: 1318, cy: 638, w: 160, h: 22 },
  { id: 'bottom-right-fruit', cx: 1045, cy: 760, w: 150, h: 22 },
];

export function getSheetProxyUrl(originalUrl: string): string {
  return `https://images.higgs.ai/?default=1&output=webp&w=2048&q=85&url=${encodeURIComponent(
    originalUrl,
  )}`;
}

const RAW_SHEETS: Record<FlavourId, string> = {
  berry:
    'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261117_053958_8803e421-29b1-4c24-8efd-54cae3f479b4.png',
  kiwi:
    'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261117_053958_b5695e60-72da-4b5b-bfb7-a091d528af75.png',
  banana:
    'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261117_053958_6cf14029-4bce-4c9a-b9fc-1c5b185082e3.png',
  strawberry:
    'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261117_055135_cbfb5a8d-c52b-4358-a6ee-d941c6c42285.png',
};

export const STORE_INFO = {
  name: 'Boutique Fruvia',
  address: "12 Boulevard Larbi Ben M'hidi, 15000 Tizi Ouzou, Algérie",
  hours: 'Lun – Dim : 09h00 – 22h00',
  phone: '+213 26 11 22 33',
  deliveryNote:
    'Livraison à domicile disponible en centre-ville et communes voisines (30 – 45 min).',
  osmEmbedUrl:
    'https://www.openstreetmap.org/export/embed.html?bbox=4.0150%2C36.6950%2C4.0850%2C36.7300&layer=mapnik&marker=36.7118%2C4.0459',
  googleMapsUrl:
    'https://www.google.com/maps/search/?api=1&query=36.7118,4.0459',
} as const;

export const FLAVOURS: readonly FlavourSpec[] = [
  {
    id: 'berry',
    word: 'Baies',
    bg: '#C2B0DC',
    priceDa: 450,
    subtitle: 'Framboise, myrtille & mûre',
    sheetUrl: getSheetProxyUrl(RAW_SHEETS.berry),
    items: [
      [233, 60, 598, 917],
      [1209, 272, 569, 573],
      [265, 1230, 579, 572],
      [1192, 1192, 626, 641],
    ],
    bottle: { x: 518, y: 138, w: 372 },
    pieces: [
      { id: 'b-tl', item: 2, x: 383, y: 178, w: 104, rot: 0, mirror: false, layer: 'fruit', bobDuration: 3.7, bobDelay: -0.6 },
      { id: 'b-ur', item: 3, x: 960, y: 232, w: 118, rot: 0, mirror: false, layer: 'fruit', bobDuration: 4.3, bobDelay: -2.1 },
      { id: 'b-ml', item: 1, x: 295, y: 478, w: 129, rot: -8, mirror: false, layer: 'fruit', bobDuration: 4.1, bobDelay: -1.3 },
      { id: 'b-fr', item: 1, x: 1247, y: 455, w: 123, rot: 15, mirror: false, layer: 'fruit', bobDuration: 3.5, bobDelay: -3.2 },
      { id: 'b-lr', item: 2, x: 968, y: 590, w: 110, rot: 30, mirror: false, layer: 'fruit', bobDuration: 4.6, bobDelay: -0.9 },
      { id: 'b-cbl', item: 1, x: -15, y: 590, w: 255, rot: 0, mirror: false, layer: 'corner', bobDuration: 4.9, bobDelay: -2.7 },
      { id: 'b-ctr', item: 3, x: 1282, y: 40, w: 200, rot: 0, mirror: false, layer: 'corner', bobDuration: 4.4, bobDelay: -1.8 },
    ],
  },
  {
    id: 'kiwi',
    word: 'Kiwi',
    bg: '#B4D58A',
    priceDa: 450,
    subtitle: 'Kiwi vert frais pressé',
    sheetUrl: getSheetProxyUrl(RAW_SHEETS.kiwi),
    items: [
      [217, 90, 610, 874],
      [1204, 257, 619, 601],
      [250, 1197, 619, 522],
      [1200, 1186, 633, 650],
    ],
    bottle: { x: 504, y: 135, w: 403 },
    pieces: [
      { id: 'k-tl', item: 2, x: 376, y: 170, w: 144, rot: -150, mirror: true, layer: 'fruit', bobDuration: 3.9, bobDelay: -1.1 },
      { id: 'k-ur', item: 3, x: 960, y: 228, w: 152, rot: 0, mirror: false, layer: 'fruit', bobDuration: 4.5, bobDelay: -2.9 },
      { id: 'k-ml', item: 1, x: 303, y: 460, w: 168, rot: 0, mirror: false, layer: 'fruit', bobDuration: 3.6, bobDelay: -0.4 },
      { id: 'k-fr', item: 2, x: 1187, y: 462, w: 148, rot: -25, mirror: false, layer: 'fruit', bobDuration: 4.2, bobDelay: -3.5 },
      { id: 'k-lr', item: 2, x: 946, y: 606, w: 150, rot: 10, mirror: true, layer: 'fruit', bobDuration: 4.8, bobDelay: -1.7 },
      { id: 'k-cbl', item: 1, x: -10, y: 575, w: 260, rot: 0, mirror: false, layer: 'corner', bobDuration: 4.7, bobDelay: -2.3 },
      { id: 'k-ctr', item: 3, x: 1285, y: 30, w: 200, rot: 0, mirror: false, layer: 'corner', bobDuration: 3.8, bobDelay: -0.8 },
    ],
  },
  {
    id: 'banana',
    word: 'Banane',
    bg: '#F3DA8A',
    priceDa: 400,
    subtitle: 'Banane crémeuse naturelle',
    sheetUrl: getSheetProxyUrl(RAW_SHEETS.banana),
    items: [
      [194, 76, 579, 873],
      [1205, 228, 596, 597],
      [230, 1181, 624, 648],
      [1193, 1182, 646, 659],
    ],
    bottle: { x: 512, y: 135, w: 383 },
    pieces: [
      { id: 'ba-tl', item: 1, x: 387, y: 147, w: 123, rot: 0, mirror: false, layer: 'fruit', bobDuration: 4.0, bobDelay: -1.5 },
      { id: 'ba-ur', item: 2, x: 970, y: 223, w: 136, rot: -10, mirror: true, layer: 'fruit', bobDuration: 3.4, bobDelay: -2.6 },
      { id: 'ba-ml', item: 3, x: 298, y: 483, w: 132, rot: 15, mirror: false, layer: 'fruit', bobDuration: 4.7, bobDelay: -0.5 },
      { id: 'ba-fr', item: 2, x: 1245, y: 462, w: 150, rot: 20, mirror: false, layer: 'fruit', bobDuration: 3.8, bobDelay: -3.1 },
      { id: 'ba-lr', item: 3, x: 950, y: 582, w: 130, rot: -12, mirror: false, layer: 'fruit', bobDuration: 4.3, bobDelay: -1.9 },
      { id: 'ba-cbl', item: 3, x: 0, y: 585, w: 235, rot: 0, mirror: false, layer: 'corner', bobDuration: 4.9, bobDelay: -3.7 },
      { id: 'ba-ctr', item: 1, x: 1280, y: 30, w: 190, rot: 0, mirror: false, layer: 'corner', bobDuration: 4.1, bobDelay: -0.3 },
    ],
  },
  {
    id: 'strawberry',
    word: 'Fraise',
    bg: '#F2AFC0',
    priceDa: 450,
    subtitle: 'Fraises mûres mixées',
    sheetUrl: getSheetProxyUrl(RAW_SHEETS.strawberry),
    items: [
      [226, 88, 594, 887],
      [1190, 216, 561, 653],
      [257, 1168, 604, 662],
      [1240, 1169, 632, 686],
    ],
    bottle: { x: 512, y: 135, w: 386 },
    pieces: [
      { id: 's-tl', item: 1, x: 372, y: 142, w: 128, rot: 0, mirror: false, layer: 'fruit', bobDuration: 3.6, bobDelay: -0.7 },
      { id: 's-ur', item: 2, x: 955, y: 225, w: 117, rot: 20, mirror: false, layer: 'fruit', bobDuration: 4.4, bobDelay: -2.4 },
      { id: 's-ml', item: 3, x: 290, y: 455, w: 140, rot: -10, mirror: false, layer: 'fruit', bobDuration: 3.9, bobDelay: -1.2 },
      { id: 's-fr', item: 3, x: 1250, y: 432, w: 135, rot: 15, mirror: false, layer: 'fruit', bobDuration: 4.8, bobDelay: -3.4 },
      { id: 's-lr', item: 2, x: 962, y: 558, w: 146, rot: -15, mirror: false, layer: 'fruit', bobDuration: 4.2, bobDelay: -1.6 },
      { id: 's-cbl', item: 1, x: -10, y: 555, w: 245, rot: 0, mirror: false, layer: 'corner', bobDuration: 4.6, bobDelay: -2.8 },
      { id: 's-ctr', item: 1, x: 1285, y: 35, w: 200, rot: 20, mirror: false, layer: 'corner', bobDuration: 3.3, bobDelay: -0.2 },
    ],
  },
];
