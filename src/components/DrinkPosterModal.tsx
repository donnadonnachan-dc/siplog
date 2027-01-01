import { Download, Edit3, Share2, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { CATEGORY_META, formatPriceMinor } from '../i18n/zhCN';
import type { DrinkRecord } from '../types/drink';
import { shareOrDownloadPng } from '../utils/share';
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
  const dateDot = drink.date.replace(/-/g, '.');
  const noPadded = String(drink.collectionNo).padStart(3, '0');
  const noteText = drink.note?.trim();

  const handleExport = async () => {
    if (!cardRef.current) return;
    setExporting(true);
    setTip(null);
    try {
      const { toPng } = await import('html-to-image');
      const dataUrl = await toPng(cardRef.current, { cacheBust: true, pixelRatio: 2 });
      const a = document.createElement('a');
      a.download = `siplog-${drink.collectionNo}-${drink.drinkName}.png`;
      a.href = dataUrl;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTip('已保存收藏卡片');
    } catch {
      setTip('导出失败，请稍后重试');
    } finally {
      setExporting(false);
    }
  };

  const handleShare = async () => {
    if (!cardRef.current) return;
    setExporting(true);
    setTip(null);
    try {
      const { toPng } = await import('html-to-image');
      const dataUrl = await toPng(cardRef.current, { cacheBust: true, pixelRatio: 2 });
      const result = await shareOrDownloadPng(
        dataUrl,
        `siplog-${drink.collectionNo}-${drink.drinkName}.png`,
        `${drink.drinkName} · SipLog`
      );
      setTip(
        result === 'shared'
          ? '已打开系统分享，可发微信或小红书'
          : '已保存图片，可直接发微信或小红书'
      );
    } catch {
      setTip('分享失败，请点左侧保存图片');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-espresso/50 px-5 py-6 backdrop-blur-[4px]"
      onClick={onClose}
    >
      <div
        className="animate-pop-in my-auto w-full max-w-[340px] space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top actions */}
        <div className="flex items-center justify-between px-1">
          <button
            type="button"
            onClick={() => onEdit(drink)}
            className="inline-flex items-center gap-1 rounded-full bg-card/95 px-3.5 py-1.5 text-xs font-medium text-espresso shadow-sm active:scale-95"
          >
            <Edit3 className="h-3.5 w-3.5" />
            编辑
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="rounded-full bg-card/95 p-1.5 text-espresso shadow-sm active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Single clean, timeless collectible card */}
        <div
          ref={cardRef}
          className="rounded-[24px] bg-[#FAF7F2] px-5 py-6 text-[#3E352F] shadow-2xl"
        >
          <div className="flex items-center justify-between text-[11px] tracking-[0.14em] tabular-nums text-[#8E8277]">
            <span>
              <span className="font-display italic">SipLog</span> · NO.{noPadded}
            </span>
            <span>{dateDot}</span>
          </div>

          <div className="mt-3 overflow-hidden rounded-2xl bg-[#EFE9E0]">
            <DrinkPhotoImg
              photoId={drink.photoId}
              illustrationKey={drink.illustrationKey}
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
                {drink.tags.length > 0 ? ` · ${drink.tags.slice(0, 2).join(' ')}` : ''}
              </p>
            </div>
            {typeof drink.priceMinor === 'number' && (
              <span className="shrink-0 text-sm font-semibold tabular-nums text-[#3E352F]">
                {formatPriceMinor(drink.priceMinor, drink.currency)}
              </span>
            )}
          </div>

          {noteText && (
            <p className="mt-3 border-t border-[#3E352F]/10 pt-3 text-xs leading-relaxed text-[#514237]/90">
              “{noteText}”
            </p>
          )}

          <div className="mt-4 flex items-center justify-between border-t border-[#3E352F]/10 pt-2.5 text-[10px] tracking-[0.14em] text-[#9A8E83]">
            <span>A LITTLE MOMENT</span>
            <span>一杯一记</span>
          </div>
        </div>

        {tip && <p className="text-center text-xs font-medium text-white">{tip}</p>}

        <div className="grid grid-cols-5 gap-2">
          <button
            type="button"
            disabled={exporting}
            onClick={handleExport}
            className="col-span-2 flex items-center justify-center gap-1.5 rounded-full bg-card/95 py-3 text-xs font-medium text-espresso shadow-sm transition-transform active:scale-[0.98] disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5" />
            保存图片
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={handleShare}
            className="col-span-3 flex items-center justify-center gap-1.5 rounded-full bg-cocoa py-3 text-xs font-medium text-white shadow-lg transition-transform active:scale-[0.98] disabled:opacity-60"
          >
            <Share2 className="h-3.5 w-3.5" />
            分享海报
          </button>
        </div>
      </div>
    </div>
  );
}
