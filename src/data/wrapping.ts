export type WrapStyle = 'matte' | 'frosted' | 'tissue' | 'embossed' | 'cellophane' | 'lace';

export interface WrapDef {
  id: string;
  name: string;
  style: WrapStyle;
  /** Base, highlight, shadow. */
  palette: [string, string, string];
  /** 0..1, how see-through the paper is. */
  opacity: number;
  unlockLevel: number;
}

export interface RibbonDef {
  id: string;
  name: string;
  style: 'satin' | 'organza' | 'thin' | 'lace';
  palette: [string, string, string];
  unlockLevel: number;
}

export const WRAPS: WrapDef[] = [
  { id: 'matte_white', name: '白色霧面紙', style: 'matte', palette: ['#f3f0ea', '#ffffff', '#cfc8bb'], opacity: 1, unlockLevel: 1 },
  { id: 'matte_cream', name: '米色霧面紙', style: 'matte', palette: ['#ece2c8', '#f8f1dd', '#c9b994'], opacity: 1, unlockLevel: 3 },
  { id: 'frosted', name: '霧面半透明紙', style: 'frosted', palette: ['#eef0f2', '#ffffff', '#c3c9cf'], opacity: 0.72, unlockLevel: 5 },
  { id: 'tissue_pink', name: '粉色紗紙', style: 'tissue', palette: ['#efcbd0', '#fbe6e9', '#cf9ea6'], opacity: 0.82, unlockLevel: 7 },
  { id: 'embossed', name: '韓式壓紋紙', style: 'embossed', palette: ['#f1eee6', '#ffffff', '#cdc6b6'], opacity: 1, unlockLevel: 8 },
  { id: 'matte_black', name: '黑色霧面紙', style: 'matte', palette: ['#26272b', '#4a4b52', '#111114'], opacity: 1, unlockLevel: 9 },
  { id: 'cellophane', name: '透明玻璃紙', style: 'cellophane', palette: ['#e8f1f4', '#ffffff', '#a9bcc4'], opacity: 0.32, unlockLevel: 10 },
  { id: 'lace_mesh', name: '蕾絲網紗', style: 'lace', palette: ['#f4f2ee', '#ffffff', '#cfcac0'], opacity: 0.55, unlockLevel: 11 },
];

export const RIBBONS: RibbonDef[] = [
  { id: 'ribbon_white', name: '白色緞帶', style: 'satin', palette: ['#f4f1ea', '#ffffff', '#cbc3b4'], unlockLevel: 1 },
  { id: 'organza_bow', name: '雪紗蝴蝶結', style: 'organza', palette: ['#f3f5f7', '#ffffff', '#c6ced6'], unlockLevel: 6 },
  { id: 'ribbon_navy', name: '深藍細緞帶', style: 'thin', palette: ['#26366e', '#4b5fa6', '#141d45'], unlockLevel: 9 },
  { id: 'ribbon_lace', name: '蕾絲緞帶', style: 'lace', palette: ['#f5f3ee', '#ffffff', '#d2ccc0'], unlockLevel: 11 },
];

export const WRAP_BY_ID: Record<string, WrapDef> = Object.fromEntries(WRAPS.map((w) => [w.id, w]));
export const RIBBON_BY_ID: Record<string, RibbonDef> = Object.fromEntries(RIBBONS.map((r) => [r.id, r]));
