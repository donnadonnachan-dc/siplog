import Dexie, { type Table } from 'dexie';
import type { AppMeta, Brand, DrinkCategory, DrinkPhoto, DrinkRecord, Settings } from '../types/drink';
import { compressImage } from '../utils/image';

export class SipLogDatabase extends Dexie {
  records!: Table<DrinkRecord, string>;
  brands!: Table<Brand, string>;
  photos!: Table<DrinkPhoto, string>;
  settings!: Table<Settings, string>;
  meta!: Table<AppMeta, string>;

  constructor() {
    super('siplog_db');
    this.version(1).stores({
      records: 'id, collectionNo, date, category, brandId, createdAt',
      brands: 'id, &normalizedName, createdAt',
      photos: 'id',
      settings: 'id',
      meta: 'id',
    });
  }
}

export const db = new SipLogDatabase();

export function normalizeBrandName(name: string): string {
  return name.trim().toLowerCase();
}

export function createId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export async function ensureMeta(): Promise<AppMeta> {
  const existing = await db.meta.get('default');
  if (existing) return existing;
  const fresh: AppMeta = {
    id: 'default',
    schemaVersion: 1,
    nextCollectionNo: 1,
    recordsSinceBackup: 0,
  };
  await db.meta.put(fresh);
  return fresh;
}

export interface SaveDrinkInput {
  id?: string;
  date: string;
  category: DrinkCategory;
  drinkName: string;
  brandName?: string;
  shopName?: string;
  tags?: string[];
  priceInput?: string; // decimal string e.g. "18.50"
  note?: string;
  photoFile?: File | null;
  removeExistingPhoto?: boolean;
  illustrationKey?: string;
}

export function parsePriceToMinor(input?: string): number | undefined {
  if (!input) return undefined;
  const cleaned = input.trim();
  if (!cleaned) return undefined;
  const val = Number(cleaned);
  if (!Number.isFinite(val) || val < 0) return undefined;
  return Math.round(val * 100);
}

export async function saveDrinkRecord(input: SaveDrinkInput): Promise<DrinkRecord> {
  const now = Date.now();
  const trimmedDrink = input.drinkName.trim();
  const trimmedBrand = input.brandName?.trim() || '';
  const priceMinor = parsePriceToMinor(input.priceInput);

  // Compress photo outside the IndexedDB transaction (async Canvas work)
  let newPhoto: DrinkPhoto | undefined;
  if (input.photoFile) {
    const compressed = await compressImage(input.photoFile, 1200, 0.8);
    newPhoto = {
      id: createId('photo'),
      blob: compressed.blob,
      mimeType: compressed.mimeType,
      width: compressed.width,
      height: compressed.height,
      size: compressed.size,
    };
  }

  return db.transaction('rw', [db.records, db.brands, db.photos, db.meta], async () => {
    // Match or create brand by normalized name
    let brandId: string | undefined;
    let brandName: string | undefined;
    if (trimmedBrand) {
      const normalized = normalizeBrandName(trimmedBrand);
      const existingBrand = await db.brands.where('normalizedName').equals(normalized).first();
      if (existingBrand) {
        brandId = existingBrand.id;
        brandName = existingBrand.name;
      } else {
        const created: Brand = {
          id: createId('brand'),
          name: trimmedBrand,
          normalizedName: normalized,
          createdAt: now,
        };
        await db.brands.add(created);
        brandId = created.id;
        brandName = created.name;
      }
    }

    if (newPhoto) {
      await db.photos.add(newPhoto);
    }

    // Update existing record
    if (input.id) {
      const prev = await db.records.get(input.id);
      if (!prev) throw new Error('记录不存在');

      let photoId = prev.photoId;
      if (input.removeExistingPhoto && prev.photoId) {
        await db.photos.delete(prev.photoId);
        photoId = undefined;
      }
      if (newPhoto) {
        if (prev.photoId) await db.photos.delete(prev.photoId);
        photoId = newPhoto.id;
      }

      const updated: DrinkRecord = {
        ...prev,
        date: input.date,
        category: input.category,
        drinkName: trimmedDrink,
        brandId,
        brandName,
        shopName: input.shopName?.trim() || undefined,
        tags: input.tags ?? prev.tags,
        priceMinor,
        photoId,
        illustrationKey: input.illustrationKey,
        note: input.note?.trim() || undefined,
        updatedAt: now,
      };
      await db.records.put(updated);
      return updated;
    }

    // Create new record with monotonic collectionNo (never reused after deletion)
    const meta = (await db.meta.get('default')) ?? {
      id: 'default' as const,
      schemaVersion: 1,
      nextCollectionNo: 1,
      recordsSinceBackup: 0,
    };

    const collectionNo = meta.nextCollectionNo;
    await db.meta.put({
      ...meta,
      nextCollectionNo: collectionNo + 1,
      recordsSinceBackup: (meta.recordsSinceBackup ?? 0) + 1,
    });

    const record: DrinkRecord = {
      id: createId('drink'),
      collectionNo,
      date: input.date,
      category: input.category,
      brandId,
      brandName,
      shopName: input.shopName?.trim() || undefined,
      drinkName: trimmedDrink,
      tags: input.tags ?? [],
      priceMinor,
      currency: 'CNY',
      photoId: newPhoto?.id,
      illustrationKey: input.illustrationKey,
      note: input.note?.trim() || undefined,
      createdAt: now,
      updatedAt: now,
    };
    await db.records.add(record);
    return record;
  });
}

export async function deleteDrinkRecord(id: string): Promise<void> {
  await db.transaction('rw', [db.records, db.photos], async () => {
    const record = await db.records.get(id);
    if (!record) return;
    if (record.photoId) {
      await db.photos.delete(record.photoId);
    }
    await db.records.delete(id);
  });
}
