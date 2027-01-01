import { Calendar, ChevronDown, Download, Edit3, Heart, Share2, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { CATEGORY_META, formatPriceMinor } from '../i18n/zhCN';
import type { DrinkRecord } from '../types/drink';
import { shareOrDownloadPng } from '../utils/share';
import {
  CARD_FILTERS,
  CARD_PAPERS,
  CARD_STAMPS,
  CARD_TEMPLATES,
  loadCardConfig,
  saveCardConfig,
  type CardCustomConfig,
  type CardTemplateId,
} from './cardTemplates';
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
  const [template, setTemplate] = useState<CardTemplateId>('scrapbook');
  const [config, setConfig] = useState<CardCustomConfig>(() => loadCardConfig());
  const [showCustomize, setShowCustomize] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [tip, setTip] = useState<string | null>(null);

  if (!drink) return null;

  const updateConfig = (patch: Partial<CardCustomConfig>) => {
    setConfig((prev) => {
      const next = { ...prev, ...patch };
      saveCardConfig(next);
      return next;
    });
  };

  const meta = CATEGORY_META[drink.category];
  const dateDot = drink.date.replace(/-/g, '.');
  const weekday = getWeekdayLabel(drink.date);
  const noPadded = String(drink.collectionNo).padStart(3, '0');
  const noteText = drink.note?.trim() || '把今天的这一杯，留成温柔的回忆。';
  const paperBg = CARD_PAPERS.find((p) => p.id === config.paperId)?.bg || undefined;
  const filterCss = CARD_FILTERS.find((f) => f.id === config.filterId)?.css || 'none';
  const photoStyle = filterCss !== 'none' ? { filter: filterCss } : undefined;
  const hasStamp = config.stamp !== '无';
  const showPrice = config.showPrice && typeof drink.priceMinor === 'number';

  const handleExport = async () => {
    if (!cardRef.current) return;
    setExporting(true);
    setTip(null);
    try {
      const { toPng } = await import('html-to-image');
      const dataUrl = await toPng(cardRef.current, { cacheBust: true, pixelRatio: 2 });
      const a = document.createElement('a');
      a.download = `siplog-${template}-${drink.collectionNo}-${drink.drinkName}.png`;
      a.href = dataUrl;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTip('已保存收藏海报');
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
        `siplog-${template}-${drink.collectionNo}-${drink.drinkName}.png`,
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

  const stampBadge = hasStamp ? (
    <span className="pointer-events-none absolute right-4 top-4 z-10 -rotate-6 rounded-full border border-[#3E352F]/25 bg-white/80 px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.14em] text-[#514237] backdrop-blur-sm">
      {config.stamp}
    </span>
  ) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#3E352F]/55 px-4 py-6 backdrop-blur-[4px]"
      onClick={onClose}
    >
      <div
        className="animate-pop-in my-auto w-full max-w-[350px] space-y-3"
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

        {/* Template 0: 空白 / 无模板 (Pure Blank) */}
        {template === 'blank' && (
          <div
            ref={cardRef}
            style={paperBg ? { backgroundColor: paperBg } : undefined}
            className="relative overflow-hidden rounded-[22px] bg-white p-4 text-[#2A2420] shadow-2xl"
          >
            {stampBadge}
            <div className="overflow-hidden rounded-xl bg-[#F5F2EE]">
              <DrinkPhotoImg
                photoId={drink.photoId}
                category={drink.category}
                alt={drink.drinkName}
                style={photoStyle}
                className="aspect-[4/5] w-full rounded-none object-cover"
              />
            </div>
            <div className="mt-3.5 px-1">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="truncate text-base font-semibold text-[#2A2420]">
                  {drink.drinkName}
                </h3>
                {showPrice && (
                  <span className="shrink-0 text-xs tabular-nums text-[#6E6258]">
                    {formatPriceMinor(drink.priceMinor!, drink.currency)}
                  </span>
                )}
              </div>
              {(drink.brandName || config.showDate || (config.showTags && drink.tags.length > 0)) && (
                <p className="mt-0.5 text-[11px] text-[#8E8277]">
                  {[
                    drink.brandName || null,
                    config.showDate ? dateDot : null,
                    config.showTags && drink.tags.length > 0 ? drink.tags.join(' / ') : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              )}
              {config.showNote && drink.note?.trim() && (
                <p className="mt-2 text-xs leading-relaxed text-[#514237]">
                  {drink.note.trim()}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Template 1: 韩系手账 (Scrapbook) */}
        {template === 'scrapbook' && (
          <div
            ref={cardRef}
            className="relative overflow-hidden rounded-[26px] border border-[#E5D7C8] bg-[#FAF4EA] px-5 pb-5 pt-6 text-[#514237] shadow-[0_24px_48px_-20px_rgba(58,44,34,0.38)]"
            style={{
              backgroundColor: paperBg || '#FAF4EA',
              backgroundImage:
                'radial-gradient(rgba(140, 94, 60, 0.055) 1px, transparent 1px)',
              backgroundSize: '18px 18px',
            }}
          >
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
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-5 -right-5 h-20 w-20 rotate-12 rounded-2xl bg-[#EEDAC5]/55"
            />

            <div className="relative flex items-start justify-between">
              <div>
                <div className="inline-block -rotate-2">
                  <span className="font-display text-2xl italic tracking-tight text-[#5A4537]">
                    SipLog
                  </span>
                  <div className="mt-[-2px] h-[3px] w-full rounded-full bg-[#EBC6C2]/80" />
                </div>
                <p className="mt-1 pl-4 text-[11px] tracking-[0.18em] text-[#8E7B6B]">
                  一杯一记
                </p>
              </div>
              <div className="text-right text-[11px] leading-relaxed tracking-wider tabular-nums text-[#8E7B6B]">
                {config.showNo && (
                  <p className="border-b border-[#514237]/15 pb-0.5 font-semibold text-[#6E5B4C]">
                    No.{noPadded}
                  </p>
                )}
                {config.showDate && <p className="pt-0.5">{dateDot}</p>}
                {hasStamp && (
                  <p className="mt-0.5 text-[10px] font-semibold tracking-[0.12em] text-[#A87A76]">
                    {config.stamp}
                  </p>
                )}
              </div>
            </div>

            <div className="relative mt-4">
              <div className="relative mx-auto rotate-[-1deg] rounded-[18px] bg-white p-2.5 shadow-[0_12px_26px_-14px_rgba(81,66,55,0.28)]">
                <div className="overflow-hidden rounded-[12px] bg-[#F2EBE2]">
                  <DrinkPhotoImg
                    photoId={drink.photoId}
                    category={drink.category}
                    alt={drink.drinkName}
                    style={photoStyle}
                    className="aspect-square w-full rounded-none object-cover"
                  />
                </div>

                <div className="absolute -left-2 top-3 max-w-[68%] -rotate-2 rounded-xl bg-[#FAF4EA]/92 px-3 py-1.5 shadow-sm">
                  <h3 className="truncate text-lg font-bold tracking-wide text-[#4D3B2E]">
                    {drink.drinkName}
                  </h3>
                  <div className="mt-0.5 h-[2.5px] w-4/5 rounded-full bg-[#EFC9C5]" />
                </div>

                <div className="absolute -right-2 -top-2 flex h-8 w-8 rotate-6 items-center justify-center rounded-full border-2 border-[#FAF4EA] bg-[#EED6CE] text-[#6E5243] shadow-sm">
                  <Sparkles className="h-3.5 w-3.5" />
                </div>

                <div className="absolute -bottom-3 -left-2 -rotate-3 rounded-[4px] border border-[#E5D7C8] bg-[#F7EFE4] px-3 py-1.5 shadow-[0_6px_14px_-6px_rgba(81,66,55,0.3)]">
                  <span
                    aria-hidden="true"
                    className="absolute left-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#C8B7A6]"
                  />
                  <p className="pl-2 text-[11px] font-medium text-[#7A6656]">
                    {drink.brandName || '自制 / 其他'}
                  </p>
                  {showPrice && (
                    <p className="pl-2 text-sm font-bold tabular-nums text-[#4D3B2E]">
                      {formatPriceMinor(drink.priceMinor!, drink.currency)}
                    </p>
                  )}
                </div>

                <div className="absolute -bottom-3 -right-2 h-12 w-12 rotate-6 overflow-hidden rounded-xl border-2 border-white bg-[#FAF4EA] shadow-md">
                  <img src={meta.illustration} alt="" className="h-full w-full object-cover" />
                </div>
              </div>
            </div>

            {config.showTags && (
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
            )}

            {config.showNote && (
              <div className={`${config.showTags ? 'mt-4' : 'mt-7'} text-center`}>
                <div className="inline-block">
                  <p className="text-[15px] font-medium tracking-wide text-[#4D3B2E]">
                    {noteText}
                  </p>
                  <div className="mx-auto mt-1 h-[3px] w-3/4 rounded-full bg-[#EFC9C5]/75" />
                </div>
              </div>
            )}

            <div className="relative mt-5 flex items-center justify-center gap-4 border-t border-[#514237]/10 pt-3 text-[11px] text-[#7F6D5E]">
              {config.showDate && (
                <>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Calendar className="h-3 w-3" />
                    {dateDot} {weekday}
                  </span>
                  <span className="h-3 w-px bg-[#514237]/15" />
                </>
              )}
              <span className="relative font-medium tracking-[0.14em] text-[#5A4537]">
                一杯一记
                <span
                  aria-hidden="true"
                  className="absolute -bottom-0.5 left-0 h-[2px] w-full rounded-full bg-[#EFC9C5]"
                />
              </span>
            </div>
          </div>
        )}

        {/* Template 2: 咖啡杂志 (Magazine) */}
        {template === 'magazine' && (
          <div
            ref={cardRef}
            style={paperBg ? { backgroundColor: paperBg } : undefined}
            className="relative rounded-[24px] border border-[#3E352F]/10 bg-[#FAF7F2] px-5 py-6 text-[#3E352F] shadow-2xl"
          >
            {stampBadge}
            <div className="flex items-center justify-between text-[11px] tracking-[0.14em] tabular-nums text-[#8E8277]">
              <span>
                <span className="font-display italic">SipLog</span>
                {config.showNo ? ` · NO.${noPadded}` : ''}
              </span>
              {config.showDate && <span>{dateDot}</span>}
            </div>
            <div className="mt-3 overflow-hidden rounded-2xl bg-[#EFE9E0]">
              <DrinkPhotoImg
                photoId={drink.photoId}
                category={drink.category}
                alt={drink.drinkName}
                style={photoStyle}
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
                  {config.showTags && drink.tags.length > 0
                    ? ` · ${drink.tags.slice(0, 2).join(' ')}`
                    : ''}
                </p>
              </div>
              {showPrice && (
                <span className="shrink-0 text-sm font-semibold tabular-nums text-[#3E352F]">
                  {formatPriceMinor(drink.priceMinor!, drink.currency)}
                </span>
              )}
            </div>
            {config.showNote && (
              <p className="mt-3 border-t border-[#3E352F]/10 pt-3 text-xs leading-relaxed text-[#514237]/90">
                “{noteText}”
              </p>
            )}
            <div className="mt-4 flex items-center justify-between border-t border-[#3E352F]/10 pt-2.5 text-[10px] tracking-[0.14em] text-[#9A8E83]">
              <span>A LITTLE MOMENT</span>
              <span>一杯一记</span>
            </div>
          </div>
        )}

        {/* Template 3: 复古票根 (Retro Ticket) */}
        {template === 'ticket' && (
          <div
            ref={cardRef}
            style={paperBg ? { backgroundColor: paperBg } : undefined}
            className="relative overflow-hidden rounded-xl border-2 border-double border-[#A59275] bg-[#F3ECD8] px-5 py-5 text-[#3E2F23] shadow-2xl"
          >
            {stampBadge}
            <div className="flex items-center justify-between border-b border-dashed border-[#A59275] pb-2.5 text-[11px] tracking-[0.14em] tabular-nums">
              <span className="font-bold text-[#A84A3B]">SIP LOG · TICKET</span>
              {config.showNo && <span>NO.{noPadded}</span>}
            </div>

            <div className="mt-3.5 overflow-hidden rounded-md border border-[#CBB994] bg-white p-1.5">
              <DrinkPhotoImg
                photoId={drink.photoId}
                category={drink.category}
                alt={drink.drinkName}
                style={photoStyle}
                className="aspect-[4/3] w-full rounded-sm object-cover"
              />
            </div>

            <div className="mt-3.5 text-center">
              <h3 className="text-xl font-bold tracking-wider text-[#3E2F23]">
                {drink.drinkName}
              </h3>
              <p className="mt-0.5 text-xs tracking-widest text-[#6E5C49]">
                {drink.brandName || '自制茶饮'} · {meta.label}
              </p>
            </div>

            <div className="my-3.5 border-t border-dashed border-[#A59275]" />

            {(config.showDate || showPrice) && (
              <div className="flex items-center justify-between text-[11px] tabular-nums text-[#5C4B3B]">
                <span>{config.showDate ? `${dateDot} ${weekday}` : ''}</span>
                {showPrice && (
                  <span className="font-bold text-[#A84A3B]">
                    {formatPriceMinor(drink.priceMinor!, drink.currency)}
                  </span>
                )}
              </div>
            )}

            {config.showNote && (
              <p className="mt-2.5 text-center text-[11px] italic text-[#6E5C49]">
                {noteText}
              </p>
            )}
          </div>
        )}

        {/* Layer 2: Style Segmented Control */}
        <div className="space-y-1.5 pt-0.5">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-medium text-white/85">选择风格</span>
          </div>
          <div className="grid grid-cols-4 gap-1 rounded-full bg-white/15 p-1 backdrop-blur-sm">
            {CARD_TEMPLATES.map((t) => {
              const active = template === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTemplate(t.id)}
                  className={`rounded-full py-1.5 text-[11px] font-medium transition-all ${
                    active
                      ? 'bg-[#FAF4EA] text-[#3E352F] shadow-sm'
                      : 'text-white/85 hover:text-white'
                  }`}
                >
                  {t.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Layer 3: Collapsible Customize Bar (collapsed by default) */}
        <div className="overflow-hidden rounded-2xl bg-[#FAF4EA]/95 text-[#3E352F] shadow-lg backdrop-blur-sm">
          <button
            type="button"
            onClick={() => setShowCustomize((v) => !v)}
            className="flex w-full items-center justify-between px-3.5 py-2.5 text-left"
          >
            <div className="flex items-center gap-2.5">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#514237]" />
              <div>
                <p className="text-xs font-semibold text-[#3E352F]">调整海报</p>
                <p className="text-[11px] text-[#7A6A5D]">
                  点击后展开滤镜、纸色、文字和印章设置
                </p>
              </div>
            </div>
            <ChevronDown
              className={`h-4 w-4 text-[#7A6A5D] transition-transform duration-200 ${
                showCustomize ? 'rotate-180' : ''
              }`}
            />
          </button>

          {showCustomize && (
            <div className="space-y-2.5 border-t border-[#3E352F]/10 px-3.5 pb-3.5 pt-3">
            {/* Photo Filter (100% local, free) */}
            <div className="flex items-center justify-between gap-2">
              <span className="shrink-0 text-[11px] font-medium text-[#7A6A5D]">滤镜</span>
              <div className="flex flex-wrap justify-end gap-1">
                {CARD_FILTERS.map((fl) => {
                  const active = config.filterId === fl.id;
                  return (
                    <button
                      key={fl.id}
                      type="button"
                      onClick={() => updateConfig({ filterId: fl.id })}
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium transition-colors ${
                        active
                          ? 'bg-[#3E352F] text-white'
                          : 'border border-[#3E352F]/15 bg-white text-[#7A6A5D]'
                      }`}
                    >
                      {fl.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Paper Color */}
            <div className="flex items-center justify-between gap-2">
              <span className="shrink-0 text-[11px] font-medium text-[#7A6A5D]">纸色</span>
              <div className="flex items-center gap-1.5">
                {CARD_PAPERS.map((p) => {
                  const active = config.paperId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => updateConfig({ paperId: p.id })}
                      title={p.name}
                      aria-label={p.name}
                      className={`h-5 w-5 rounded-full border transition-transform ${
                        active ? 'scale-110 border-[#3E352F] ring-1 ring-[#3E352F]/30' : 'border-black/15'
                      }`}
                      style={{ backgroundColor: p.bg || '#EFE8DE' }}
                    />
                  );
                })}
              </div>
            </div>

            {/* Element Toggles */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ['showPrice', '价格'],
                  ['showDate', '日期'],
                  ['showTags', '标签'],
                  ['showNote', '随笔'],
                  ['showNo', '编号'],
                ] as const
              ).map(([key, label]) => {
                const active = config[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => updateConfig({ [key]: !active })}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                      active
                        ? 'bg-[#3E352F] text-white'
                        : 'border border-[#3E352F]/15 bg-white text-[#7A6A5D]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {/* Stamp Selector */}
            <div className="flex items-center justify-between gap-2">
              <span className="shrink-0 text-[11px] font-medium text-[#7A6A5D]">印章</span>
              <div className="flex flex-wrap justify-end gap-1">
                {CARD_STAMPS.map((st) => {
                  const active = config.stamp === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => updateConfig({ stamp: st })}
                      className={`rounded-full px-2 py-0.5 text-[10px] font-medium tracking-wider transition-colors ${
                        active
                          ? 'bg-[#3E352F] text-white'
                          : 'border border-[#3E352F]/15 bg-white text-[#7A6A5D]'
                      }`}
                    >
                      {st}
                    </button>
                  );
                })}
              </div>
            </div>
            </div>
          )}
        </div>

        {tip && <p className="text-center text-xs font-medium text-white">{tip}</p>}

        <div className="grid grid-cols-5 gap-2">
          <button
            type="button"
            disabled={exporting}
            onClick={handleExport}
            className="col-span-2 flex items-center justify-center gap-1.5 rounded-full bg-white/95 py-3 text-xs font-medium text-[#3E352F] shadow-sm transition-transform active:scale-[0.98] disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5" />
            保存图片
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={handleShare}
            className="col-span-3 flex items-center justify-center gap-1.5 rounded-full bg-[#514237] py-3 text-xs font-medium text-[#FAF4EA] shadow-lg transition-transform active:scale-[0.98] disabled:opacity-60"
          >
            <Share2 className="h-3.5 w-3.5" />
            分享海报
          </button>
        </div>
      </div>
    </div>
  );
}
