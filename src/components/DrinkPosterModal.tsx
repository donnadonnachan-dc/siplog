import { toPng } from 'html-to-image';
import { Download, Edit3, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { CATEGORY_META, formatCollectionNo, formatPriceMinor } from '../i18n/zhCN';
import type { DrinkRecord } from '../types/drink';
import { DrinkPhotoImg } from './DrinkPhotoImg';

interface DrinkPosterModalProps {
  drink: DrinkRecord | null;
  onClose: () => void;
  onEdit: (drink: DrinkRecord) => void;
}

export function DrinkPosterModal({ drink, onClose, onEdit }: DrinkPosterModalProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState(false);
  const [tip, setTip] = useState<string | null>(null);

  if (!drink) return null;

  const meta = CATEGORY_META[drink.category];
  const dateDisplay = drink.date.replace(/-/g, ' / ');

  const handleExport = async () => {
    if (!cardRef.current) return;
    setExporting(true);
    setTip(null);
    try {
      const dataUrl = await toPng(cardRef.current, { cacheBust: true, pixelRatio: 2 });
      const a = document.createElement('a');
      a.download = `siplog-${drink.collectionNo}-${drink.drinkName}.png`;
      a.href = dataUrl;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTip('已保存单杯收藏海报');
    } catch {
      setTip('导出失败，请稍后重试');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/50 px-5 backdrop-blur-[4px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[340px] space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar actions */}
        <div className="flex items-center justify-between px-1">
          <button
            type="button"
            onClick={() => onEdit(drink)}
            className="inline-flex items-center gap-1 rounded-full bg-white/90 px-3 py-1.5 text-xs font-medium text-[#3E352F] shadow-sm active:scale-95"
          >
            <Edit3 className="h-3.5 w-3.5" />
            编辑
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="rounded-full bg-white/90 p-1.5 text-[#3E352F] shadow-sm active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Single-cup Boutique Magazine Poster */}
        <div
          ref={cardRef}
          className="rounded-[24px] border border-[#3E352F]/10 bg-[#FAF7F2] px-5 py-6 text-[#3E352F] shadow-2xl"
        >
          <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.16em] text-[#8E8277]">
            <span>SipLog · NO.{formatCollectionNo(drink.collectionNo)}</span>
            <span>{dateDisplay}</span>
          </div>

          <div className="mt-3 overflow-hidden rounded-2xl bg-[#EFE9E0]">
            <DrinkPhotoImg
              photoId={drink.photoId}
              category={drink.category}
              alt={drink.drinkName}
              className="aspect-[4/5] w-full rounded-none object-cover"
            />
          </div>

          <div className="mt-4 flex items-baseline justify-between gap-2">
            <div className="min-w-0">
              <h3 className="truncate text-xl font-bold tracking-tight text-[#3E352F]">
                {drink.drinkName}
              </h3>
              <p className="mt-0.5 truncate text-xs text-[#8E8277]">
                {drink.brandName || '自制 / 其他'} · {meta.label}
              </p>
            </div>
            {typeof drink.priceMinor === 'number' && (
              <span className="shrink-0 font-mono text-sm font-semibold text-[#3E352F]">
                {formatPriceMinor(drink.priceMinor, drink.currency)}
              </span>
            )}
          </div>

          {drink.note && (
            <p className="mt-3 border-t border-[#3E352F]/10 pt-3 text-xs leading-relaxed text-[#514237]/90">
              “{drink.note}”
            </p>
          )}

          <div className="mt-4 flex items-center justify-between border-t border-[#3E352F]/10 pt-2.5 font-mono text-[9px] tracking-[0.14em] text-[#9A8E83]">
            <span>A LITTLE MOMENT</span>
            <span>一杯一记</span>
          </div>
        </div>

        {tip && <p className="text-center text-xs font-medium text-white">{tip}</p>}

        <button
          type="button"
          disabled={exporting}
          onClick={handleExport}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-[#3E352F] py-3 text-xs font-medium tracking-wide text-[#FAF7F2] shadow-lg transition-transform active:scale-[0.98] disabled:opacity-60"
        >
          <Download className="h-3.5 w-3.5" />
          {exporting ? '正在生成...' : '保存这张收藏海报'}
        </button>
      </div>
    </div>
  );
}
