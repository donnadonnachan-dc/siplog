import { useEffect, useState } from 'react';
import { db } from '../db/database';
import { CATEGORY_META } from '../i18n/zhCN';
import type { DrinkCategory } from '../types/drink';

interface DrinkPhotoImgProps {
  photoId?: string;
  category: DrinkCategory;
  alt: string;
  className?: string;
}

export function DrinkPhotoImg({ photoId, category, alt, className = 'h-28 w-full' }: DrinkPhotoImgProps) {
  const [url, setUrl] = useState<string | null>(null);
  const meta = CATEGORY_META[category];

  useEffect(() => {
    if (!photoId) {
      setUrl(null);
      return;
    }

    let active = true;
    let objectUrl: string | null = null;

    db.photos.get(photoId).then((photo) => {
      if (!active || !photo) return;
      objectUrl = URL.createObjectURL(photo.blob);
      setUrl(objectUrl);
    });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [photoId]);

  if (url) {
    return (
      <img
        src={url}
        alt={alt}
        className={`rounded-xl object-cover ${className}`}
      />
    );
  }

  return (
    <div className={`overflow-hidden rounded-xl ${meta.cardBg} ${className}`}>
      <img
        src={meta.illustration}
        alt={meta.label}
        className="h-full w-full object-cover"
      />
    </div>
  );
}
