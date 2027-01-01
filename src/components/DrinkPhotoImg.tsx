import { useEffect, useState, type CSSProperties } from 'react';
import { db } from '../db/database';
import { CATEGORY_META, ILLUSTRATIONS } from '../i18n/zhCN';
import type { DrinkCategory } from '../types/drink';

interface DrinkPhotoImgProps {
  photoId?: string;
  illustrationKey?: string;
  category: DrinkCategory;
  alt: string;
  className?: string;
  style?: CSSProperties;
}

interface ResolvedPhoto {
  id: string;
  url: string | null;
}

export function DrinkPhotoImg({
  photoId,
  illustrationKey,
  category,
  alt,
  className = 'h-28 w-full',
  style,
}: DrinkPhotoImgProps) {
  const [resolved, setResolved] = useState<ResolvedPhoto | null>(null);
  const meta = CATEGORY_META[category];

  useEffect(() => {
    if (!photoId) {
      setResolved(null);
      return;
    }

    let active = true;
    let objectUrl: string | null = null;

    db.photos.get(photoId).then((photo) => {
      if (!active) return;
      if (!photo) {
        setResolved({ id: photoId, url: null });
        return;
      }
      objectUrl = URL.createObjectURL(photo.blob);
      setResolved({ id: photoId, url: objectUrl });
    });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [photoId]);

  // While IndexedDB is still fetching a real photo, show a calm skeleton instead of flashing the illustration
  if (photoId && resolved?.id !== photoId) {
    return (
      <div
        aria-hidden="true"
        className={`animate-pulse rounded-xl bg-milk/45 ${className}`}
      />
    );
  }

  if (photoId && resolved?.url) {
    return (
      <img
        src={resolved.url}
        alt={alt}
        style={style}
        className={`animate-img-fade rounded-xl object-cover ${className}`}
      />
    );
  }

  const chosenIllustration = illustrationKey
    ? ILLUSTRATIONS.find((i) => i.key === illustrationKey)?.src
    : undefined;

  return (
    <div className={`overflow-hidden rounded-xl ${meta.cardBg} ${className}`}>
      <img
        src={chosenIllustration || meta.illustration}
        alt={meta.label}
        style={style}
        className="h-full w-full object-cover"
      />
    </div>
  );
}
