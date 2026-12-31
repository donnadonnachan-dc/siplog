export type ThemeId = 'minimal' | 'scrapbook' | 'korean';

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  desc: string;
  swatches: string[];
}

export const THEMES: ThemeMeta[] = [
  {
    id: 'minimal',
    name: '极简咖啡',
    desc: '默认 · 留白 · 简洁耐看',
    swatches: ['#F7F6F3', '#EFECE7', '#8E857B', '#5C4B3B', '#2A2420'],
  },
  {
    id: 'scrapbook',
    name: '奶油手账',
    desc: '点阵纸 · 暖调 · 温柔治愈',
    swatches: ['#FAF6F0', '#F5ECE0', '#B68963', '#8C5E3C', '#3A322C'],
  },
  {
    id: 'korean',
    name: '韩系柔粉',
    desc: '柔和灰粉 · 杂志氛围感',
    swatches: ['#FCF8F7', '#F9EEED', '#C28080', '#A6939F', '#5C4B4A'],
  },
];

const THEME_STORAGE_KEY = 'siplog_theme';

export function getSavedTheme(): ThemeId {
  const saved = window.localStorage.getItem(THEME_STORAGE_KEY) as ThemeId | null;
  if (saved && THEMES.some((t) => t.id === saved)) return saved;
  return 'minimal';
}

export function applyTheme(themeId: ThemeId): void {
  document.documentElement.setAttribute('data-theme', themeId);
  window.localStorage.setItem(THEME_STORAGE_KEY, themeId);
}
