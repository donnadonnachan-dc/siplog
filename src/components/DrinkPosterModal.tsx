import { toPng } from 'html-to-image';
import { Calendar, Download, Edit3, Heart, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { CATEGORY_META, formatPriceMinor } from '../i18n/zhCN';
import type { DrinkRecord } from '../types/drink';
import { DrinkPhotoImg } from './DrinkPhotoImg';

interface DrinkPosterModalProps {
  drink: DrinkRecord | null;
  onClose: () => void;
  onEdit: (drink: DrinkRecord) => void;
}

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

function getWeekdayLabel(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return '';
  return WEEKDAYS[d.getDay()];
}

export function DrinkPosterModal({ drink, onClose, onEdit }: DrinkPosterModalProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState(false);
  const [tip, setTip] = useState<string | null>(null);

  if (!drink) return null;

  const meta = CATEGORY_META[drink.category];
  const dateDot = drink.date.replace(/-/g, '.');
  const weekday = getWeekdayLabel(drink.date);
  const noPadded = String(drink.collectionNo).padStart(3, '0');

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
      setTip('已保存这张韩系收藏海报');
    } catch {
      setTip('导出失败，请稍后重试');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#3E352F]/55 px-4 backdrop-blur-[4px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[350px] space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top external actions */}
        <div className="flex items-center justify-between px-1">
          <button
            type="button"
            onClick={() => onEdit(drink)}
            className="inline-flex items-center gap-1 rounded-full bg-[#FAF4EA]/95 px-3.5 py-1.5 text-xs font-medium text-[#514237] shadow-sm active:scale-95"
          >
            <Edit3 className="h-3.5 w-3.5" />
            编辑
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="rounded-full bg-[#FAF4EA]/95 p-1.5 text-[#514237] shadow-sm active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Korean Lifestyle Scrapbook Single-Cup Card */}
        <div
          ref={cardRef}
          className="relative overflow-hidden rounded-[26px] border border-[#E5D7C8] bg-[#FAF4EA] px-5 pb-5 pt-6 text-[#514237] shadow-[0_24px_48px_-20px_rgba(58,44,34,0.38)]"
          style={{
            backgroundImage:
              'radial-gradient(rgba(140, 94, 60, 0.055) 1px, transparent 1px)',
            backgroundSize: '18px 18px',
          }}
        >
          {/* Gingham masking tape at top */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-2 left-1/2 h-6 w-16 -translate-x-1/2 rotate-[-4deg] rounded-[2px] opacity-85 shadow-sm"
            style={{
              backgroundColor: '#E9CFCB',
              backgroundImage:
                'linear-gradient(45deg, rgba(255,255,255,0.45) 25%, transparent 25%, transparent 75%, rgba(255,255,255,0.45) 75%), linear-gradient(45deg, rgba(255,255,255,0.45) 25%, transparent 25%, transparent 75%, rgba(255,255,255,0.45) 75%)',
              backgroundSize: '8px 8px',
              backgroundPosition: '0 0, 4px 4px',
            }}
          />

          {/* Top corner torn paper accent */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-5 -right-5 h-20 w-20 rotate-12 rounded-2xl bg-[#EEDAC5]/55"
          />

          {/* Header row: script logo + No./date */}
          <div className="relative flex items-start justify-between">
            <div>
              <div className="inline-block -rotate-2">
                <span className="font-serif text-2xl font-semibold italic tracking-tight text-[#5A4537]">
                  SipLog
                </span>
                <div className="mt-[-2px] h-[3px] w-full rounded-full bg-[#EBC6C2]/80" />
              </div>
              <p className="mt-1 pl-4 text-[11px] tracking-[0.18em] text-[#8E7B6B]">
                一杯一记
              </p>
            </div>
            <div className="text-right font-mono text-[10px] leading-relaxed tracking-wider text-[#8E7B6B]">
              <p className="border-b border-[#514237]/15 pb-0.5 font-semibold text-[#6E5B4C]">
                No.{noPadded}
              </p>
              <p className="pt-0.5">{dateDot}</p>
            </div>
          </div>

          {/* Tilted polaroid frame + floating title / price tag / mini sticker */}
          <div className="relative mt-4">
            {/* Soft warm backing card */}
            <div className="relative mx-auto rotate-[-1deg] rounded-[18px] bg-[#FFFFFF] p-2.5 shadow-[0_12px_26px_-14px_rgba(81,66,55,0.28)]">
              <div className="overflow-hidden rounded-[12px] bg-[#F2EBE2]">
                <DrinkPhotoImg
                  photoId={drink.photoId}
                  category={drink.category}
                  alt={drink.drinkName}
                  className="aspect-[4/4] w-full rounded-none object-cover"
                />
              </div>

              {/* Drink title badge overlay at top-left */}
              <div className="absolute -left-2 top-3 max-w-[68%] -rotate-2 rounded-xl bg-[#FAF4EA]/92 px-3 py-1.5 shadow-sm backdrop-blur-[2px]">
                <h3 className="truncate font-serif text-lg font-bold tracking-wide text-[#4D3B2E]">
                  {drink.drinkName}
                </h3>
                <div className="mt-0.5 h-[2.5px] w-4/5 rounded-full bg-[#EFC9C5]" />
              </div>

              {/* Small circular category seal top-right */}
              <div className="absolute -right-2 -top-2 flex h-8 w-8 rotate-6 items-center justify-center rounded-full border-2 border-[#FAF4EA] bg-[#EED6CE] text-sm shadow-sm">
                <span role="img" aria-label={meta.label}>
                  {meta.emoji}
                </span>
              </div>

              {/* Floating paper price tag bottom-left */}
              <div className="absolute -bottom-3 -left-2 -rotate-3 rounded-[4px] border border-[#E5D7C8] bg-[#F7EFE4] px-3 py-1.5 shadow-[0_6px_14px_-6px_rgba(81,66,55,0.3)]">
                <span
                  aria-hidden="true"
                  className="absolute left-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#C8B7A6]"
                />
                <p className="pl-2 text-[10px] font-medium text-[#7A6656]">
                  {drink.brandName || '自制 / 其他'}
                </p>
                {typeof drink.priceMinor === 'number' && (
                  <p className="pl-2 font-mono text-sm font-bold text-[#4D3B2E]">
                    {formatPriceMinor(drink.priceMinor, drink.currency)}
                  </p>
                )}
              </div>

              {/* Mini sticker tucked at bottom-right */}
              <div className="absolute -bottom-3 -right-2 h-12 w-12 rotate-6 overflow-hidden rounded-xl border-2 border-white bg-[#FAF4EA] shadow-md">
                <img
                  src={meta.illustration}
                  alt=""
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Rounded pill metadata bar */}
          <div className="mt-7 flex items-center justify-center">
            <div className="inline-flex items-center gap-2.5 rounded-full bg-[#EFE6DA] px-4 py-1.5 text-[11px] font-medium text-[#6B5849]">
              <span>{meta.label}</span>
              <span className="h-2.5 w-px bg-[#6B5849]/25" />
              <span className="inline-flex items-center gap-1">
                <Heart className="h-3 w-3 text-[#C98B8B]" />
                {drink.tags[0] || '收藏卡'}
              </span>
              <span className="h-2.5 w-px bg-[#6B5849]/25" />
              <span>{drink.brandName ? '探店' : '日常'}</span>
            </div>
          </div>

          {/* Essay quote with blush underline */}
          <div className="mt-4 text-center">
            <div className="inline-block">
              <p className="font-serif text-[15px] font-medium tracking-wide text-[#4D3B2E]">
                {drink.note?.trim() ? drink.note.trim() : '把今天的这一杯，留成温柔的回忆。'}
              </p>
              <div className="mx-auto mt-1 h-[3px] w-3/4 rounded-full bg-[#EFC9C5]/75" />
            </div>
          </div>

          {/* Footer date + signature */}
          <div className="relative mt-5 flex items-center justify-center gap-4 border-t border-[#514237]/10 pt-3 text-[11px] text-[#7F6D5E]">
            <span className="inline-flex items-center gap-1 font-mono">
              <Calendar className="h-3 w-3" />
              {dateDot} {weekday}
            </span>
            <span className="h-3 w-px bg-[#514237]/15" />
            <span className="relative font-medium tracking-[0.14em] text-[#5A4537]">
              一杯一记
              <span
                aria-hidden="true"
                className="absolute -bottom-0.5 left-0 h-[2px] w-full rounded-full bg-[#EFC9C5]"
              />
            </span>
          </div>
        </div>

        {tip && <p className="text-center text-xs font-medium text-white">{tip}</p>}

        <button
          type="button"
          disabled={exporting}
          onClick={handleExport}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-[#514237] py-3 text-xs font-medium tracking-wide text-[#FAF4EA] shadow-lg transition-transform active:scale-[0.98] disabled:opacity-60"
        >
          <Download className="h-3.5 w-3.5" />
          {exporting ? '正在生成...' : '保存这张收藏海报'}
        </button>
      </div>
    </div>
  );
}
