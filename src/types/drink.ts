export type DrinkCategory = 'milk_tea' | 'coffee' | 'fruit_tea' | 'other';

export interface DrinkRecord {
  id: string;
  collectionNo: number;
  date: string; // YYYY-MM-DD
  category: DrinkCategory;
  brandId?: string;
  brandName?: string;
  shopName?: string;
  drinkName: string;
  tags: string[];
  priceMinor?: number; // integer cents/fen to avoid float drift
  currency?: string;
  photoId?: string;
  illustrationKey?: string;
  note?: string;
  createdAt: number;
  updatedAt: number;
}

export interface Brand {
  id: string;
  name: string;
  normalizedName: string;
  createdAt: number;
}

export interface DrinkPhoto {
  id: string;
  blob: Blob;
  mimeType: string;
  width: number;
  height: number;
  size: number;
}

export interface Settings {
  id: 'default';
  locale: 'zh-CN' | 'en-US';
  theme: string;
  posterStyle: string;
  currency: string;
}

export interface AppMeta {
  id: 'default';
  schemaVersion: number;
  nextCollectionNo: number;
  lastBackupAt?: number;
  recordsSinceBackup: number;
}
