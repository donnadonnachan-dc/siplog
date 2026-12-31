import { CATEGORY_META, formatCollectionNo, formatPriceMinor } from '../i18n/zhCN';
import type { DrinkRecord } from '../types/drink';
import { DrinkPhotoImg } from './DrinkPhotoImg';

interface DrinkCardProps {
  drink: DrinkRecord;
  compact?: boolean;
  onClick?: () => void;
}

export function DrinkCard({ drink, compact = false, onClick }: DrinkCardProps) {
  const meta = CATEGORY_META[drink.category];

  return (
    <article
      onClick={onClick}
      className="journal-card relative cursor-pointer rounded-2xl border border-milk/90 bg-card p-3 active:scale-[0.98]"
    >
      {!compact && <div className={meta.tapeClass} aria-hidden="true" />}

      <DrinkPhotoImg
        photoId={drink.photoId}
        category={drink.category}
        alt={drink.drinkName}
        className={compact ? 'h-24 w-full' : 'h-28 w-full'}
      />

      <div className="mt-2.5 flex items-center justify-between gap-1">
        <span className="font-mono text-[11px] font-semibold tracking-wide text-muted">
          {formatCollectionNo(drink.collectionNo)}
        </span>
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${meta.badgeBg}`}>
          {meta.label}
        </span>
      </div>

      <h3 className="mt-1 truncate text-sm font-bold text-espresso">{drink.drinkName}</h3>

      <div className="mt-0.5 flex items-center justify-between text-[11px] text-muted">
        <span className="truncate">{drink.brandName || '自制 / 其他'}</span>
        {typeof drink.priceMinor === 'number' ? (
          <span className="shrink-0 font-mono text-cocoa">
            {formatPriceMinor(drink.priceMinor, drink.currency)}
          </span>
        ) : (
          <span className="shrink-0 font-mono text-[10px] text-muted">
            {drink.date.slice(5)}
          </span>
        )}
      </div>
    </article>
  );
}
