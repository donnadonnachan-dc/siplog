import type { DrinkCategory } from '../types/drink';

export const CATEGORY_META: Record<
  DrinkCategory,
  {
    label: string;
    emoji: string;
    badgeBg: string;
    cardBg: string;
    illustration: string;
    tapeClass: string;
  }
> = {
  milk_tea: {
    label: '奶茶',
    emoji: '🧋',
    badgeBg: 'bg-milk/70 text-cocoa',
    cardBg: 'bg-[#F5EADF]',
    illustration: './illustrations/milk_tea.webp',
    tapeClass: 'tape-strip',
  },
  coffee: {
    label: '咖啡',
    emoji: '☕',
    badgeBg: 'bg-[#E5D5C5] text-espresso',
    cardBg: 'bg-[#EFE3D6]',
    illustration: './illustrations/coffee.webp',
    tapeClass: 'tape-strip tape-strip-pink',
  },
  fruit_tea: {
    label: '果茶',
    emoji: '🍋',
    badgeBg: 'bg-citrus/50 text-[#7A5416]',
    cardBg: 'bg-[#FBF0D9]',
    illustration: './illustrations/fruit_tea.webp',
    tapeClass: 'tape-strip',
  },
  other: {
    label: '其他',
    emoji: '🥤',
    badgeBg: 'bg-matcha/50 text-[#3F5D3A]',
    cardBg: 'bg-[#EAF1E8]',
    illustration: './illustrations/other.webp',
    tapeClass: 'tape-strip tape-strip-mint',
  },
};

export const ILLUSTRATIONS = [
  { key: 'milk_tea', label: '黑糖波波', src: './illustrations/milk_tea.webp' },
  { key: 'coffee', label: '生椰拿铁', src: './illustrations/coffee.webp' },
  { key: 'fruit_tea', label: '柠檬葡萄', src: './illustrations/fruit_tea.webp' },
  { key: 'other', label: '抹茶燕麦', src: './illustrations/other.webp' },
  { key: 'taro_milk', label: '芋泥波波', src: './illustrations/taro_milk.webp' },
  { key: 'americano', label: '冰美式', src: './illustrations/americano.webp' },
  { key: 'strawberry_latte', label: '草莓拿铁', src: './illustrations/strawberry_latte.webp' },
  { key: 'peach_oolong', label: '蜜桃乌龙', src: './illustrations/peach_oolong.webp' },
] as const;

export const APP_TEXT = {
  brand: 'SipLog',
  tagline: '一杯一记 · 饮品收藏册',
  nav: {
    home: '首页',
    collection: '图鉴',
    stats: '统计',
    profile: '我的',
    add: '记一杯',
  },
  home: {
    greeting: '今天的这一杯，值得收藏',
    monthSummary: '本月收藏',
    recentTitle: '最近收藏',
    viewAll: '查看全部图鉴',
    quickAdd: '记录新的一杯',
  },
  collection: {
    title: '饮品图鉴',
    searchPlaceholder: '搜索品牌或饮品名称...',
    all: '全部',
    sortNewest: '最新',
    sortOldest: '最早',
  },
  stats: {
    title: '饮品统计',
    totalCups: '饮品总数',
    recordedSpend: '已记录金额',
    unpricedHint: (count: number) => `另有 ${count} 杯未填写价格`,
    categoryTitle: '分类分布',
    favoriteTitle: '最常喝',
    topBrand: '最常喝品牌',
    topDrink: '最常喝饮品',
    posterCta: '生成本月手账海报',
  },
  profile: {
    title: '我的收藏册',
    posterEntry: '月度 / 年度海报',
    posterDesc: '把这一段饮品回忆导出为 PNG',
    backupTitle: '本地数据备份',
    backupReminder: '尚未备份 · 数据保存在当前浏览器中',
    exportZip: '导出完整备份（ZIP）',
    importZip: '导入备份恢复（ZIP）',
    clearAll: '清空所有数据',
    settingsTitle: '偏好设置',
    currency: '默认货币',
    language: '界面语言',
    iosTipTitle: 'iOS Safari 小贴士',
    iosTipDesc: '可将本页「添加到主屏幕」，减少浏览器自动清理本地数据的风险。',
    privacyNote:
      'SipLog 无需注册，所有饮品记录和照片仅保存在你的设备浏览器中，不会上传到服务器。更换设备、浏览器或清除缓存可能导致数据丢失，请定期备份。',
  },
  poster: {
    title: '手账海报预览',
    back: '返回',
    monthly: '月度海报',
    annual: '年度海报',
    exportPng: '导出 PNG 图片',
    hint: '阶段 4 将接入高清 Canvas 导出与 iOS Safari 兼容优化',
  },
  form: {
    title: '记一杯新的',
    date: '饮用日期',
    category: '饮品类型',
    drinkName: '饮品名称',
    drinkNamePlaceholder: '例如：生椰拿铁',
    brand: '品牌（选填）',
    brandPlaceholder: '例如：瑞幸咖啡',
    price: '价格（选填）',
    pricePlaceholder: '0.00',
    tags: '口味标签（选填）',
    note: '随笔',
    notePlaceholder: '写一点当时的心情或口味感受...',
    save: '保存并生成收藏卡',
    phaseHint: '阶段 2 将接入 IndexedDB 本地保存与照片压缩',
  },
};

export function formatCollectionNo(no: number): string {
  return String(no);
}

export function formatPriceMinor(priceMinor: number, currency = 'CNY'): string {
  const symbol = currency === 'CNY' ? '¥' : currency === 'USD' ? '$' : `${currency} `;
  return `${symbol}${(priceMinor / 100).toFixed(2)}`;
}
