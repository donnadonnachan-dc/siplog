import type { AppMeta, Brand, DrinkPhoto, DrinkRecord, Settings } from '../types/drink';
import { db, ensureMeta } from './database';

export interface BackupPayload {
  schemaVersion: number;
  exportedAt: number;
  meta: AppMeta;
  settings?: Settings;
  brands: Brand[];
  records: DrinkRecord[];
  photoManifest: Record<string, { path: string; mimeType: string; width: number; height: number }>;
}

function extFromMime(mimeType: string): string {
  if (mimeType.includes('webp')) return 'webp';
  if (mimeType.includes('png')) return 'png';
  return 'jpg';
}

function todayCompact(): string {
  const d = new Date();
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export async function exportBackupZip(): Promise<{ recordCount: number; photoCount: number }> {
  const { default: JSZip } = await import('jszip');
  const zip = new JSZip();
  const [meta, settings, brands, records, photos] = await Promise.all([
    ensureMeta(),
    db.settings.get('default'),
    db.brands.toArray(),
    db.records.toArray(),
    db.photos.toArray(),
  ]);

  const photoManifest: BackupPayload['photoManifest'] = {};
  const photosFolder = zip.folder('photos');

  for (const photo of photos) {
    const ext = extFromMime(photo.mimeType);
    const filename = `${photo.id}.${ext}`;
    const relPath = `photos/${filename}`;
    photoManifest[photo.id] = {
      path: relPath,
      mimeType: photo.mimeType,
      width: photo.width,
      height: photo.height,
    };
    photosFolder?.file(filename, photo.blob);
  }

  const payload: BackupPayload = {
    schemaVersion: 1,
    exportedAt: Date.now(),
    meta,
    settings,
    brands,
    records,
    photoManifest,
  };

  zip.file('data.json', JSON.stringify(payload, null, 2));

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `siplog-backup-${todayCompact()}.zip`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);

  await db.meta.put({
    ...meta,
    lastBackupAt: Date.now(),
    recordsSinceBackup: 0,
  });

  return { recordCount: records.length, photoCount: photos.length };
}

export async function importBackupZip(
  file: File
): Promise<{ recordCount: number; photoCount: number }> {
  const { default: JSZip } = await import('jszip');
  const zip = await JSZip.loadAsync(file);
  const dataFile = zip.file('data.json');
  if (!dataFile) {
    throw new Error('备份文件缺少 data.json，请选择正确的 SipLog ZIP 备份');
  }

  const rawText = await dataFile.async('string');
  let payload: BackupPayload;
  try {
    payload = JSON.parse(rawText) as BackupPayload;
  } catch {
    throw new Error('data.json 格式无效，无法解析');
  }

  if (
    !payload ||
    typeof payload.schemaVersion !== 'number' ||
    !Array.isArray(payload.records) ||
    !Array.isArray(payload.brands)
  ) {
    throw new Error('备份数据结构不完整或版本不受支持');
  }

  // Load referenced photos before entering the IndexedDB transaction
  const photosToImport: DrinkPhoto[] = [];
  const referencedIds = new Set(
    payload.records.map((r) => r.photoId).filter((id): id is string => Boolean(id))
  );

  const manifest = payload.photoManifest ?? {};
  for (const photoId of referencedIds) {
    const entry = manifest[photoId];
    if (!entry) continue;
    const zf = zip.file(entry.path);
    if (!zf) continue;
    const blob = await zf.async('blob');
    photosToImport.push({
      id: photoId,
      blob,
      mimeType: entry.mimeType || blob.type || 'image/webp',
      width: entry.width || 0,
      height: entry.height || 0,
      size: blob.size,
    });
  }

  await db.transaction('rw', [db.records, db.brands, db.photos, db.settings, db.meta], async () => {
    const currentMeta = (await db.meta.get('default')) ?? {
      id: 'default' as const,
      schemaVersion: 1,
      nextCollectionNo: 1,
      recordsSinceBackup: 0,
    };

    if (payload.brands.length > 0) await db.brands.bulkPut(payload.brands);
    if (photosToImport.length > 0) await db.photos.bulkPut(photosToImport);
    if (payload.records.length > 0) await db.records.bulkPut(payload.records);
    if (payload.settings) await db.settings.put(payload.settings);

    const maxRecordNo = payload.records.reduce(
      (max, r) => Math.max(max, r.collectionNo || 0),
      0
    );
    const nextCollectionNo = Math.max(
      currentMeta.nextCollectionNo || 1,
      payload.meta?.nextCollectionNo || 1,
      maxRecordNo + 1
    );

    await db.meta.put({
      ...currentMeta,
      nextCollectionNo,
      lastBackupAt: Date.now(),
      recordsSinceBackup: 0,
    });
  });

  return { recordCount: payload.records.length, photoCount: photosToImport.length };
}

export async function clearAllData(): Promise<void> {
  await db.transaction('rw', [db.records, db.brands, db.photos, db.settings, db.meta], async () => {
    await Promise.all([
      db.records.clear(),
      db.brands.clear(),
      db.photos.clear(),
      db.settings.clear(),
      db.meta.clear(),
    ]);
  });
}
