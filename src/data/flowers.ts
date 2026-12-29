export type FlowerRole = 'main' | 'filler' | 'leaf';

/** Visual archetype: decides which drawing routine renders the flower. */
export type FlowerShape =
  | 'gerbera'
  | 'rose'
  | 'tulip'
  | 'peony'
  | 'calla'
  | 'alstroemeria'
  | 'sprayRose'
  | 'delphinium'
  | 'lisianthus'
  | 'sweetPea'
  | 'queenAnnesLace'
  | 'chamomile'
  | 'nandina'
  | 'thlaspi'
  | 'steelGrass';

export interface FlowerColor {
  id: string;
  name: string;
  /** Petal base, petal highlight, petal shadow. */
  palette: [string, string, string];
  /** Colour-specific flower language, when it differs from the general one. */
  meaning?: string;
}

export interface FlowerDef {
  id: string;
  name: string;
  nameEn: string;
  role: FlowerRole;
  shape: FlowerShape;
  colors: FlowerColor[];
  /** General flower language. Omitted when there is no widely accepted one. */
  meaning?: string;
  /** Intent tags used by order scoring (M2). */
  tags: string[];
  avoidFor?: string[];
  unlockLevel: number;
  /** Rendered head size in stage pixels (width of the head sprite). */
  size: number;
}

const c = (id: string, name: string, palette: [string, string, string], meaning?: string): FlowerColor => ({
  id,
  name,
  palette,
  meaning,
});

export const FLOWERS: FlowerDef[] = [
  {
    id: 'gerbera', name: '非洲菊', nameEn: 'Gerbera', role: 'main', shape: 'gerbera',
    colors: [
      c('white', '白', ['#f6f1e6', '#ffffff', '#d9cfbd']),
      c('pink', '粉', ['#f4b6bf', '#fde3e6', '#d98591']),
      c('orange', '橘', ['#f5a35c', '#ffd3a1', '#d87634']),
    ],
    meaning: '有毅力、互敬互愛', tags: ['鼓勵', '祝福'], unlockLevel: 1, size: 170,
  },
  {
    id: 'rose', name: '玫瑰', nameEn: 'Rose', role: 'main', shape: 'rose',
    colors: [
      c('red', '紅', ['#b8233a', '#e5566a', '#7a1024'], '熱戀'),
      c('white', '白', ['#f3eee4', '#ffffff', '#d3c8b6'], '純潔、尊敬'),
      c('pink', '粉', ['#efa3b2', '#fbd5dd', '#c9738a'], '初戀、感動'),
      c('blue', '藍', ['#3f63c9', '#7ea0f0', '#22388a'], '奇蹟'),
    ],
    meaning: '愛情', tags: ['告白', '感謝'], unlockLevel: 6, size: 150,
  },
  {
    id: 'tulip', name: '鬱金香', nameEn: 'Tulip', role: 'main', shape: 'tulip',
    colors: [
      c('pink', '粉', ['#f2a4b8', '#fcd6e0', '#cf7290'], '幸福、愛的告白'),
      c('white', '白', ['#f4f0e8', '#ffffff', '#d6ccbc']),
      c('yellow', '黃', ['#f6cf55', '#fff0a8', '#d7a52b']),
      c('purple', '紫', ['#a98ad1', '#dccbf2', '#7a5aa8'], '永恆的愛'),
    ],
    meaning: '博愛、體貼', tags: ['告白', '祝福'], unlockLevel: 2, size: 120,
  },
  {
    id: 'peony', name: '芍藥', nameEn: 'Peony', role: 'main', shape: 'peony',
    colors: [
      c('white', '白', ['#f6f0e6', '#ffffff', '#d9ccb8']),
      c('pink', '粉', ['#f2b9c4', '#fde4e9', '#d38c9c']),
    ],
    meaning: '情有所鍾、依依不捨', tags: ['告白', '思念'], unlockLevel: 11, size: 185,
  },
  {
    id: 'calla', name: '海芋', nameEn: 'Calla Lily', role: 'main', shape: 'calla',
    colors: [c('white', '白', ['#f5f2e8', '#ffffff', '#d4cdb8'])],
    meaning: '純潔、幸福', tags: ['祝福', '慶祝'], unlockLevel: 10, size: 120,
  },
  {
    id: 'alstroemeria', name: '六出花', nameEn: 'Alstroemeria', role: 'filler', shape: 'alstroemeria',
    colors: [
      c('pink', '粉', ['#ef8fa8', '#fbc9d6', '#c95f7c']),
      c('white', '白', ['#f5f0e6', '#ffffff', '#d5cab6']),
      c('orange', '橘', ['#f2a05d', '#ffd1a0', '#cf7433']),
    ],
    meaning: '友誼、期待重逢', tags: ['感謝', '思念'], unlockLevel: 1, size: 125,
  },
  {
    id: 'sprayRose', name: '多頭玫瑰', nameEn: 'Spray Rose', role: 'filler', shape: 'sprayRose',
    colors: [
      c('pink', '粉', ['#f0a7b3', '#fcd8de', '#c97482']),
      c('white', '白', ['#f3eee4', '#ffffff', '#d2c6b3']),
      c('champagne', '香檳', ['#ead2b4', '#f9ecdb', '#c4a07a']),
    ],
    meaning: '初戀、小小的愛意', tags: ['告白'], unlockLevel: 1, size: 115,
  },
  {
    id: 'delphinium', name: '飛燕草', nameEn: 'Delphinium', role: 'filler', shape: 'delphinium',
    colors: [
      c('lightblue', '淺藍', ['#9ec3ec', '#d7e8fb', '#6f97cc']),
      c('purple', '紫', ['#9a86d6', '#d3c8f3', '#6a55a8']),
    ],
    meaning: '清靜、輕盈', tags: ['祝福', '鼓勵'], unlockLevel: 1, size: 95,
  },
  {
    id: 'lisianthus', name: '洋桔梗', nameEn: 'Lisianthus', role: 'filler', shape: 'lisianthus',
    colors: [
      c('white', '白', ['#f4f1ea', '#ffffff', '#d3cdbf']),
      c('purple', '紫', ['#a57cc6', '#dcc6ef', '#73499a']),
      c('pink', '粉', ['#efb2c4', '#fcdde7', '#c87e96']),
    ],
    meaning: '真誠不變的愛', tags: ['告白', '感謝'], unlockLevel: 4, size: 115,
  },
  {
    id: 'sweetPea', name: '香豌豆', nameEn: 'Sweet Pea', role: 'filler', shape: 'sweetPea',
    colors: [
      c('pink', '粉', ['#f5bcc8', '#fde2e8', '#d68d9f']),
      c('purple', '紫', ['#b4a2e6', '#e1d8fa', '#8571c0']),
      c('white', '白', ['#f6f2ea', '#ffffff', '#d8cfbf']),
    ],
    meaning: '啟程、溫柔的回憶', tags: ['思念', '祝福'], avoidFor: ['探病'], unlockLevel: 7, size: 110,
  },
  {
    id: 'queenAnnesLace', name: '蕾絲花', nameEn: "Queen Anne's Lace", role: 'filler', shape: 'queenAnnesLace',
    colors: [c('white', '白', ['#f4f1e6', '#ffffff', '#cfc8b3'])],
    meaning: '惹人憐愛', tags: ['告白'], unlockLevel: 8, size: 110,
  },
  {
    id: 'chamomile', name: '洋甘菊', nameEn: 'Chamomile', role: 'filler', shape: 'chamomile',
    colors: [c('white', '白', ['#f7f4ea', '#ffffff', '#d6cfbb'])],
    meaning: '逆境中的力量', tags: ['鼓勵', '道歉'], unlockLevel: 3, size: 100,
  },
  {
    id: 'nandina', name: '南天竹', nameEn: 'Nandina', role: 'leaf', shape: 'nandina',
    colors: [c('green', '綠', ['#4f8a4a', '#8cc27a', '#2d5a2f'])],
    meaning: '好運、家庭幸福', tags: ['祝福'], unlockLevel: 1, size: 150,
  },
  {
    id: 'thlaspi', name: '遏藍菜', nameEn: 'Thlaspi', role: 'leaf', shape: 'thlaspi',
    colors: [c('green', '綠', ['#8fb15e', '#c4dc94', '#5f7f37'])],
    tags: [], unlockLevel: 5, size: 120,
  },
  {
    id: 'steelGrass', name: '熊草', nameEn: 'Steel Grass', role: 'leaf', shape: 'steelGrass',
    colors: [c('green', '綠', ['#5b7f45', '#8fae6c', '#3b5a2c'])],
    tags: [], unlockLevel: 9, size: 140,
  },
];

export const FLOWER_BY_ID: Record<string, FlowerDef> = Object.fromEntries(FLOWERS.map((f) => [f.id, f]));

export const ROLE_LABEL: Record<FlowerRole, string> = { main: '主花', filler: '配花', leaf: '葉材' };
