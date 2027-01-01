export type CardTemplateId = 'blank' | 'scrapbook' | 'magazine' | 'ticket';

export interface CardTemplateMeta {
  id: CardTemplateId;
  name: string;
  swatch: string;
}

/**
 * Extensible registry for single-cup collectible card templates.
 * Add new template definitions here and render them in DrinkPosterModal.
 */
export const CARD_TEMPLATES: CardTemplateMeta[] = [
  { id: 'blank', name: '空白', swatch: '#FFFFFF' },
  { id: 'scrapbook', name: '韩系手账', swatch: '#E9CFCB' },
  { id: 'magazine', name: '咖啡杂志', swatch: '#D9B49A' },
  { id: 'ticket', name: '复古票根', swatch: '#CBB994' },
];

export interface CardPaperOption {
  id: string;
  name: string;
  bg: string;
}

export const CARD_PAPERS: CardPaperOption[] = [
  { id: 'default', name: '默认', bg: '' },
  { id: 'white', name: '纯白', bg: '#FFFFFF' },
  { id: 'cream', name: '奶油', bg: '#FAF4EA' },
  { id: 'oat', name: '燕麦', bg: '#F2EBE1' },
  { id: 'blush', name: '灰粉', bg: '#F8EDEC' },
  { id: 'matcha', name: '浅抹茶', bg: '#EEF3EC' },
];

export const CARD_STAMPS = ['无', 'TODAY', 'FAVORITE', 'REPEAT'] as const;
export type CardStamp = (typeof CARD_STAMPS)[number];

export type CardFilterId = 'original' | 'cream' | 'film' | 'retro' | 'sketch';

export interface CardFilterOption {
  id: CardFilterId;
  name: string;
  css: string;
}

export const CARD_FILTERS: CardFilterOption[] = [
  { id: 'original', name: '原图', css: 'none' },
  {
    id: 'cream',
    name: '奶油',
    css: 'brightness(1.07) contrast(0.92) saturate(0.86) sepia(0.1)',
  },
  {
    id: 'film',
    name: '胶片',
    css: 'contrast(1.06) saturate(0.84) sepia(0.24) brightness(1.02)',
  },
  {
    id: 'retro',
    name: '复古',
    css: 'sepia(0.45) contrast(1.08) brightness(0.95) saturate(0.78)',
  },
  {
    id: 'sketch',
    name: '手绘',
    css: 'saturate(1.65) contrast(1.22) brightness(1.06) sepia(0.08)',
  },
];

export interface CardCustomConfig {
  paperId: string;
  filterId: CardFilterId;
  showPrice: boolean;
  showDate: boolean;
  showTags: boolean;
  showNote: boolean;
  showNo: boolean;
  stamp: CardStamp;
}

export const DEFAULT_CARD_CONFIG: CardCustomConfig = {
  paperId: 'default',
  filterId: 'original',
  showPrice: true,
  showDate: true,
  showTags: true,
  showNote: true,
  showNo: true,
  stamp: '无',
};

const STORAGE_KEY = 'siplog_card_config';

export function loadCardConfig(): CardCustomConfig {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_CARD_CONFIG;
    return { ...DEFAULT_CARD_CONFIG, ...(JSON.parse(raw) as Partial<CardCustomConfig>) };
  } catch {
    return DEFAULT_CARD_CONFIG;
  }
}

export function saveCardConfig(config: CardCustomConfig): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}
