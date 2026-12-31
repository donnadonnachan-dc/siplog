export type ThemeId = 'scrapbook' | 'minimal' | 'korean' | 'retro' | 'macaron';

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  desc: string;
  swatches: string[];
}

export const THEMES: ThemeMeta[] = [
  {
    id: 'scrapbook',
    name: '奶油手账',
    desc: '点阵纸 · 胶带 · 温暖治愈',
    swatches: ['#FAF6F0', '#B68963', '#8C5E3C', '#F2C6C2', '#C5D8C1'],
  },
  {
    id: 'minimal',
    name: '极简咖啡',
    desc: '留白 · 简洁 · 清晰耐看',
    swatches: ['#F7F6F3', '#D9D4CD', '#8E857B', '#5C4B3B', '#2A2420'],
  },
  {
    id: 'korean',
    name: '韩系柔粉',
    desc: '柔和 · 杂志感 · 氛围感',
    swatches: ['#FCF8F7', '#F5D7D6', '#C28080', '#A6939F', '#5C4B4A'],
  },
  {
    id: 'retro',
    name: '复古茶馆',
    desc: '横线旧纸 · 双框 · 怀旧',
    swatches: ['#F3ECD8', '#CBB994', '#6E7B52', '#A84A3B', '#3E2F23'],
  },
  {
    id: 'macaron',
    name: '马卡龙',
    desc: '彩色虚线 · 明亮 · 可爱',
    swatches: ['#FFFDF7', '#F9CDD5', '#BFE3D0', '#FCEBA7', '#D9CCF0'],
  },
];

const THEME_STORAGE_KEY = 'siplog_theme';

export function getSavedTheme(): ThemeId {
  const saved = window.localStorage.getItem(THEME_STORAGE_KEY) as ThemeId | null;
  if (saved && THEMES.some((t) => t.id === saved)) return saved;
  return 'scrapbook';
}

export function applyTheme(themeId: ThemeId): void {
  document.documentElement.setAttribute('data-theme', themeId);
  window.localStorage.setItem(THEME_STORAGE_KEY, themeId);
}
