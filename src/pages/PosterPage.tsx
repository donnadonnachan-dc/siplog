import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, ChevronLeft, ChevronRight, Download, Share2 } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { DrinkPhotoImg } from '../components/DrinkPhotoImg';
import { db } from '../db/database';
import { APP_TEXT, CATEGORY_META, formatPriceMinor } from '../i18n/zhCN';
import type { DrinkCategory } from '../types/drink';
import { shareOrDownloadPng } from '../utils/share';

const WEEKDAY_NAMES = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

interface PosterRouteState {
  mode?: 'monthly' | 'annual';
  year?: number;
  monthIdx?: number;
}

export function PosterPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const routeState = (location.state as PosterRouteState | null) ?? null;

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonthIdx = now.getMonth();

  const posterRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<'monthly' | 'annual'>(routeState?.mode ?? 'monthly');
  const [viewYear, setViewYear] = useState<number>(routeState?.year ?? currentYear);
  const [viewMonthIdx, setViewMonthIdx] = useState<number>(routeState?.monthIdx ?? currentMonthIdx);
  const [exporting, setExporting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const records = useLiveQuery(() => db.records.toArray(), [], []);
  const yearStr = String(viewYear);
  const monthNumber = viewMonthIdx + 1;
  const monthNum = String(monthNumber).padStart(2, '0');
  const monthStr = `${yearStr}-${monthNum}`;

  const isLatestPeriod =
    mode === 'monthly'
      ? viewYear === currentYear && viewMonthIdx === currentMonthIdx
      : viewYear === currentYear;

  const shiftPeriod = (delta: number) => {
    setMessage(null);
    if (mode === 'monthly') {
      const next = new Date(viewYear, viewMonthIdx + delta, 1);
      setViewYear(next.getFullYear());
      setViewMonthIdx(next.getMonth());
    } else {
      setViewYear((y) => y + delta);
    }
  };

  const scoped = useMemo(
    () =>
      records.filter((r) =>
        mode === 'monthly' ? r.date.startsWith(monthStr) : r.date.startsWith(yearStr)
      ),
    [records, mode, monthStr, yearStr]
  );

  const total = scoped.length;
  const priced = scoped.filter((r) => typeof r.priceMinor === 'number');
  const unpricedCount = total - priced.length;
  const totalMinor = priced.reduce((sum, r) => sum + (r.priceMinor ?? 0), 0);
  const uniqueBrands = new Set(scoped.map((r) => r.brandId).filter(Boolean)).size;

  const brandFreq = new Map<string, { name: string; count: number }>();
  const drinkFreq = new Map<string, number>();
  const catCount = new Map<DrinkCategory, number>();
  const dayCount = new Map<number, number>();

  scoped.forEach((r) => {
    if (r.brandId && r.brandName) {
      const prev = brandFreq.get(r.brandId);
      brandFreq.set(r.brandId, { name: r.brandName, count: (prev?.count ?? 0) + 1 });
    }
    drinkFreq.set(r.drinkName, (drinkFreq.get(r.drinkName) ?? 0) + 1);
    catCount.set(r.category, (catCount.get(r.category) ?? 0) + 1);
    const dt = new Date(`${r.date}T00:00:00`);
    if (!Number.isNaN(dt.getTime())) {
      dayCount.set(dt.getDay(), (dayCount.get(dt.getDay()) ?? 0) + 1);
    }
  });

  const topBrand = [...brandFreq.values()].sort((a, b) => b.count - a.count)[0]?.name;
  const topDrink = [...drinkFreq.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const topCatKey = [...catCount.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const topCatLabel = topCatKey ? CATEGORY_META[topCatKey].label : '—';
  const topWeekdayIdx = [...dayCount.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const topWeekday = typeof topWeekdayIdx === 'number' ? WEEKDAY_NAMES[topWeekdayIdx] : '—';

  const photoRecords = scoped.filter((r) => Boolean(r.photoId)).slice(0, 4);

  // Annual 12-month bar chart data
  const yearMonths = useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => {
      const key = `${yearStr}-${String(i + 1).padStart(2, '0')}`;
      const count = records.filter((r) => r.date.startsWith(key)).length;
      return { month: i + 1, count };
    });
  }, [records, yearStr]);
  const maxMonthCount = Math.max(1, ...yearMonths.map((m) => m.count));

  const handleExportPng = async () => {
    if (!posterRef.current) return;
    setExporting(true);
    setMessage(null);
    try {
      const { toPng } = await import('html-to-image');
      const dataUrl = await toPng(posterRef.current, {
        cacheBust: true,
        pixelRatio: 2,
      });
      const a = document.createElement('a');
      a.download =
        mode === 'monthly'
          ? `siplog-poster-${monthStr}.png`
          : `siplog-poster-${yearStr}.png`;
      a.href = dataUrl;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setMessage('海报已导出为 PNG 图片');
    } catch {
      setMessage('导出失败，请稍后重试（或截图保存）');
    } finally {
      setExporting(false);
    }
  };

  const handleSharePng = async () => {
    if (!posterRef.current) return;
    setExporting(true);
    setMessage(null);
    try {
      const { toPng } = await import('html-to-image');
      const dataUrl = await toPng(posterRef.current, {
        cacheBust: true,
        pixelRatio: 2,
      });
      const filename =
        mode === 'monthly'
          ? `siplog-poster-${monthStr}.png`
          : `siplog-poster-${yearStr}.png`;
      const result = await shareOrDownloadPng(
        dataUrl,
        filename,
        mode === 'monthly' ? `${yearStr}年${monthNumber}月饮品手记` : `${yearStr}年度饮品报告`
      );
      setMessage(
        result === 'shared'
          ? '已打开分享面板，可发给微信好友或小红书'
          : '海报已保存，可直接发给微信好友或发小红书'
      );
    } catch {
      setMessage('分享失败，请先保存 PNG 图片');
    } finally {
      setExporting(false);
    }
  };

  const isCurrentActualMonth = viewYear === currentYear && viewMonthIdx === currentMonthIdx;

  return (
    <div className="space-y-4 pb-10">
      <header className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1 rounded-full border border-espresso/10 bg-card px-3 py-1.5 text-xs font-medium text-espresso"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {APP_TEXT.poster.back}
        </button>
        <h1 className="text-sm font-semibold tracking-wide text-espresso">
          {APP_TEXT.poster.title}
        </h1>
        <div className="w-14" />
      </header>

      <div className="grid grid-cols-2 gap-1.5 rounded-full bg-espresso/[0.06] p-1">
        <button
          type="button"
          onClick={() => setMode('monthly')}
          className={`rounded-full py-1.5 text-xs font-medium transition-all ${
            mode === 'monthly' ? 'bg-card text-espresso shadow-sm' : 'text-muted'
          }`}
        >
          {APP_TEXT.poster.monthly}
        </button>
        <button
          type="button"
          onClick={() => setMode('annual')}
          className={`rounded-full py-1.5 text-xs font-medium transition-all ${
            mode === 'annual' ? 'bg-card text-espresso shadow-sm' : 'text-muted'
          }`}
        >
          {APP_TEXT.poster.annual}
        </button>
      </div>

      {/* Month / Year Switcher */}
      <div className="mx-auto flex max-w-[360px] items-center justify-between rounded-full border border-espresso/[0.06] bg-card px-3 py-1.5">
        <button
          type="button"
          onClick={() => shiftPeriod(-1)}
          aria-label="上一期"
          className="rounded-full p-1 text-muted transition-colors hover:bg-surface active:scale-90"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="text-xs font-semibold tracking-wide tabular-nums text-espresso">
          {mode === 'monthly' ? `${yearStr}年${monthNumber}月` : `${yearStr}年度`}
        </span>
        <button
          type="button"
          onClick={() => shiftPeriod(1)}
          disabled={isLatestPeriod}
          aria-label="下一期"
          className="rounded-full p-1 text-muted transition-colors hover:bg-surface active:scale-90 disabled:opacity-30"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Editorial Magazine Poster (Monthly & Annual tailored) */}
      <div
        ref={posterRef}
        className="mx-auto w-full max-w-[360px] rounded-[24px] border border-espresso/[0.08] bg-[#FAF7F2] px-5 py-6 text-[#3E352F] shadow-[0_18px_40px_-24px_rgba(62,53,47,0.28)]"
      >
        {/* Micro-label header */}
        <div className="flex items-center justify-between text-[11px] tracking-[0.12em] text-[#7F7368]">
          <span>
            <span className="font-display italic">SipLog</span> ·{' '}
            {mode === 'monthly' ? 'MONTHLY JOURNAL' : 'ANNUAL REPORT'}
          </span>
          <span className="tabular-nums">
            {mode === 'monthly' ? `${yearStr} / ${monthNum}` : yearStr}
          </span>
        </div>

        {/* Two-line editorial headline */}
        <div className="mt-3.5">
          <h2 className="text-[22px] font-bold leading-[1.28] tracking-tight text-[#3E352F]">
            {mode === 'monthly'
              ? isCurrentActualMonth
                ? '这一月，'
                : `${monthNumber}月，`
              : `${yearStr}，`}
            <br />
            {mode === 'monthly' ? '喝了些好东西。' : '被饮品治愈的一年。'}
          </h2>
          <p className="mt-1.5 text-[10px] tracking-[0.12em] text-[#8E8277]">
            A LITTLE MOMENT IN EVERY CUP.
          </p>
        </div>

        {/* Hero visual: Photo collage */}
        <div className="mt-4 overflow-hidden rounded-2xl bg-[#EFE9E0]">
          {photoRecords.length === 0 ? (
            <div className="grid grid-cols-3 gap-1">
              <img
                src="./illustrations/milk_tea.webp"
                alt=""
                className="col-span-2 row-span-2 h-44 w-full object-cover"
              />
              <img
                src="./illustrations/coffee.webp"
                alt=""
                className="h-[86px] w-full object-cover"
              />
              <img
                src="./illustrations/fruit_tea.webp"
                alt=""
                className="h-[86px] w-full object-cover"
              />
            </div>
          ) : photoRecords.length === 1 ? (
            <DrinkPhotoImg
              photoId={photoRecords[0].photoId}
              illustrationKey={photoRecords[0].illustrationKey}
              category={photoRecords[0].category}
              alt={photoRecords[0].drinkName}
              className="aspect-[4/3] w-full rounded-none object-cover"
            />
          ) : (
            <div className="grid grid-cols-2 gap-1">
              {photoRecords.map((r, i) => (
                <DrinkPhotoImg
                  key={r.id}
                  photoId={r.photoId}
                  illustrationKey={r.illustrationKey}
                  category={r.category}
                  alt={r.drinkName}
                  className={`w-full rounded-none object-cover ${
                    photoRecords.length === 3 && i === 0 ? 'row-span-2 h-full' : 'h-28'
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        {/* Key Metrics: clean 2x2 editorial typography */}
        <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4">
          <div>
            <p className="font-display text-2xl leading-none tabular-nums text-[#3E352F]">
              {String(total).padStart(2, '0')}
            </p>
            <p className="mt-1.5 text-[11px] tracking-wide text-[#7F7368]">
              {mode === 'monthly' ? `${monthNumber}月饮品` : '全年饮品'}
            </p>
          </div>
          <div>
            <p className="font-display text-2xl leading-none tabular-nums text-[#3E352F]">
              {String(uniqueBrands).padStart(2, '0')}
            </p>
            <p className="mt-1.5 text-[11px] tracking-wide text-[#7F7368]">不同品牌</p>
          </div>
          <div>
            <p className="truncate text-base font-bold leading-none text-[#3E352F]">
              {topDrink || topCatLabel}
            </p>
            <p className="mt-1.5 text-[11px] tracking-wide text-[#7F7368]">
              {topDrink ? '最常喝饮品' : '最常喝类型'}
            </p>
          </div>
          <div>
            <p className="truncate text-base font-bold leading-none text-[#3E352F]">
              {topBrand || topWeekday}
            </p>
            <p className="mt-1.5 text-[11px] tracking-wide text-[#7F7368]">
              {topBrand ? '最爱品牌' : '最爱喝的日子'}
            </p>
          </div>
        </div>

        {/* Recorded spend subtle line */}
        <div className="mt-4 flex items-center justify-between border-t border-[#3E352F]/10 pt-3 text-[11px] text-[#7A6D62]">
          <span>已记录金额</span>
          <span className="font-semibold tabular-nums text-[#3E352F]">
            {formatPriceMinor(totalMinor)}
            {unpricedCount > 0 && (
              <span className="ml-1.5 text-[11px] font-normal text-[#8E8277]">
                (另 {unpricedCount} 杯未填)
              </span>
            )}
          </span>
        </div>

        {/* Monthly: Dot calendar | Annual: 12-month bar chart */}
        {mode === 'monthly' ? (
          (() => {
            const firstWeekday = new Date(viewYear, viewMonthIdx, 1).getDay();
            const daysInMonth = new Date(viewYear, viewMonthIdx + 1, 0).getDate();
            const daySet = new Set(
              scoped.map((r) => Number(r.date.slice(8, 10))).filter((d) => !Number.isNaN(d))
            );
            const cells: (number | null)[] = [
              ...Array.from({ length: firstWeekday }, () => null),
              ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
            ];
            const weekdays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

            return (
              <div className="mt-4 border-t border-[#3E352F]/10 pt-3.5">
                <div className="grid grid-cols-7 gap-y-1 text-center text-[11px]">
                  {weekdays.map((w, i) => (
                    <span key={`${w}-${i}`} className="text-[10px] font-medium text-[#9A8E83]">
                      {w}
                    </span>
                  ))}
                  {cells.map((day, idx) =>
                    day === null ? (
                      <span key={`empty-${idx}`} />
                    ) : (
                      <span
                        key={day}
                        className={`mx-auto flex h-5 w-5 items-center justify-center rounded-full text-[10px] tabular-nums ${
                          daySet.has(day)
                            ? 'bg-[#3E352F] font-semibold text-[#FAF7F2]'
                            : 'text-[#8E8277]/75'
                        }`}
                      >
                        {day}
                      </span>
                    )
                  )}
                </div>
              </div>
            );
          })()
        ) : (
          <div className="mt-4 border-t border-[#3E352F]/10 pt-3.5">
            <p className="mb-2 text-[10px] tracking-[0.14em] text-[#8E8277]">
              12-MONTH OVERVIEW
            </p>
            <div className="grid h-16 grid-cols-12 items-end gap-1">
              {yearMonths.map((m) => {
                const pct =
                  m.count > 0 ? Math.max(14, Math.round((m.count / maxMonthCount) * 100)) : 6;
                return (
                  <div
                    key={m.month}
                    className="flex h-full flex-col items-center justify-end gap-1"
                  >
                    <div className="flex w-full flex-1 items-end">
                      <div
                        className={`w-full rounded-t-[3px] ${
                          m.count > 0 ? 'bg-[#3E352F]' : 'bg-[#DED5C8]'
                        }`}
                        style={{ height: `${pct}%` }}
                      />
                    </div>
                    <span className="text-[10px] tabular-nums text-[#8E8277]">{m.month}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Magazine footer */}
        <div className="mt-4 flex items-center justify-between border-t border-[#3E352F]/10 pt-3 text-[10px] tracking-[0.1em] text-[#7F7368]">
          <span>
            COLLECTED WITH <span className="font-display italic">SipLog</span>
          </span>
          <span>一杯一记</span>
        </div>
      </div>

      {message && <p className="text-center text-xs font-medium text-cocoa">{message}</p>}

      <div className="mx-auto grid max-w-[360px] grid-cols-2 gap-2.5">
        <button
          type="button"
          disabled={exporting}
          onClick={handleExportPng}
          className="flex items-center justify-center gap-1.5 rounded-full border border-espresso/15 bg-card py-3 text-xs font-medium text-espresso transition-transform active:scale-[0.98] disabled:opacity-60"
        >
          <Download className="h-4 w-4" />
          保存 PNG
        </button>
        <button
          type="button"
          disabled={exporting}
          onClick={handleSharePng}
          className="flex items-center justify-center gap-1.5 rounded-full bg-espresso py-3 text-xs font-medium tracking-wide text-white shadow-[0_8px_20px_-8px_rgba(62,53,47,0.45)] transition-transform active:scale-[0.98] disabled:opacity-60"
        >
          <Share2 className="h-4 w-4" />
          分享微信 / 小红书
        </button>
      </div>
    </div>
  );
}
