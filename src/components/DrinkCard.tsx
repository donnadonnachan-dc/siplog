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
      className="group cursor-pointer overflow-hidden rounded-2xl border border-espresso/[0.07] bg-card shadow-[0_6px_20px_-14px_rgba(81,66,55,0.22)] transition-transform duration-200 active:scale-[0.98]"
    >
      {/* Xiaohongshu-style edge-to-edge vertical photo */}
      <div className="relative overflow-hidden bg-paper">
        <DrinkPhotoImg
          photoId={drink.photoId}
          category={drink.category}
          alt={drink.drinkName}
          className={`${compact ? 'aspect-[4/5]' : 'aspect-[3/4]'} w-full rounded-none object-cover transition-transform duration-300 group-hover:scale-[1.03]`}
        />

        {/* Subtle editorial index pill */}
        <span className="absolute left-2.5 top-2.5 rounded-full bg-espresso/55 px-2 py-0.5 font-mono text-[10px] font-medium tracking-wider text-white backdrop-blur-sm">
          {formatCollectionNo(drink.collectionNo)}
        </span>

        {/* Tiny category dot badge */}
        <span className="absolute bottom-2.5 right-2.5 rounded-full bg-card/85 px-2 py-0.5 text-[10px] font-medium text-espresso backdrop-blur-sm">
          {meta.label}
        </span>
      </div>

      {/* Minimal magazine caption area */}
      <div className="px-3 pb-3 pt-2.5">
        <h3 className="truncate text-[13px] font-semibold leading-snug text-espresso">
          {drink.drinkName}
        </h3>

        <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-muted">
          <span className="truncate">{drink.brandName || 'SipLog'}</span>
          {typeof drink.priceMinor === 'number' ? (
            <span className="shrink-0 font-mono text-[11px] font-medium text-cocoa">
              {formatPriceMinor(drink.priceMinor, drink.currency)}
            </span>
          ) : (
            <span className="shrink-0 font-mono text-[10px] text-muted/90">
              {drink.date.slice(5)}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
