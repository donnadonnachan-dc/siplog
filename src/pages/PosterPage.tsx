import { useLiveQuery } from 'dexie-react-hooks';
import { toPng } from 'html-to-image';
import { ArrowLeft, Download } from 'lucide-react';
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DrinkPhotoImg } from '../components/DrinkPhotoImg';
import { db } from '../db/database';
import { APP_TEXT, formatPriceMinor } from '../i18n/zhCN';

export function PosterPage() {
  const navigate = useNavigate();
  const posterRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<'monthly' | 'annual'>('monthly');
  const [exporting, setExporting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const records = useLiveQuery(() => db.records.toArray(), [], []);
  const now = new Date();
  const yearStr = String(now.getFullYear());
  const monthStr = `${yearStr}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  const scoped = records.filter((r) =>
    mode === 'monthly' ? r.date.startsWith(monthStr) : r.date.startsWith(yearStr)
  );
  const total = scoped.length;
  const priced = scoped.filter((r) => typeof r.priceMinor === 'number');
  const unpricedCount = total - priced.length;
  const totalMinor = priced.reduce((sum, r) => sum + (r.priceMinor ?? 0), 0);

  const brandCounts = new Map<string, { name: string; count: number }>();
  scoped.forEach((r) => {
    if (r.brandId && r.brandName) {
      const prev = brandCounts.get(r.brandId);
      brandCounts.set(r.brandId, { name: r.brandName, count: (prev?.count ?? 0) + 1 });
    }
  });
  const topBrand = [...brandCounts.values()].sort((a, b) => b.count - a.count)[0];

  const handleExportPng = async () => {
    if (!posterRef.current) return;
    setExporting(true);
    setMessage(null);
    try {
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
      setMessage('导出失败，请稍后重试（或长按/截图保存）');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-5 pb-10">
      <header className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1 rounded-full border border-milk bg-card px-3 py-1.5 text-xs font-medium text-espresso"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {APP_TEXT.poster.back}
        </button>
        <h1 className="text-base font-bold text-espresso">{APP_TEXT.poster.title}</h1>
        <div className="w-14" />
      </header>

      <div className="grid grid-cols-2 gap-2 rounded-2xl bg-milk/50 p-1">
        <button
          type="button"
          onClick={() => setMode('monthly')}
          className={`rounded-xl py-2 text-xs font-semibold transition-all ${
            mode === 'monthly' ? 'bg-card text-cocoa shadow-sm' : 'text-muted'
          }`}
        >
          {APP_TEXT.poster.monthly}
        </button>
        <button
          type="button"
          onClick={() => setMode('annual')}
          className={`rounded-xl py-2 text-xs font-semibold transition-all ${
            mode === 'annual' ? 'bg-card text-cocoa shadow-sm' : 'text-muted'
          }`}
        >
          {APP_TEXT.poster.annual}
        </button>
      </div>

      {/* Editorial Magazine / Korean Lifestyle Poster */}
      <div
        ref={posterRef}
        className="mx-auto w-full max-w-[360px] overflow-hidden rounded-[28px] border border-espresso/10 bg-[#FFF9F3] p-6 text-[#514237] shadow-[0_18px_40px_-20px_rgba(81,66,55,0.22)]"
      >
        {/* Asymmetric magazine masthead */}
        <div className="flex items-start justify-between">
          <div>
            <p className="font-mono text-[10px] tracking-[0.26em] text-[#9E8B7B]">
              SIPLOG · ISSUE {mode === 'monthly' ? String(now.getMonth() + 1).padStart(2, '0') : 'YEAR'}
            </p>
            <h2 className="mt-1 text-lg font-semibold tracking-wide text-[#514237]">
              {mode === 'monthly' ? `${yearStr}年${now.getMonth() + 1}月` : `${yearStr} 年度`}
              <span className="ml-1.5 text-sm font-normal text-[#9E8B7B]">饮品手记</span>
            </h2>
          </div>
          <div className="text-right leading-none">
            <span className="font-serif text-4xl font-light tracking-tight text-[#514237]">
              {mode === 'monthly' ? String(now.getMonth() + 1).padStart(2, '0') : yearStr.slice(2)}
            </span>
          </div>
        </div>

        {/* Hero photo collage (real user photos first, stickers as fallback) */}
        <div className="mt-5">
          {scoped.some((r) => Boolean(r.photoId)) ? (
            (() => {
              const photoRecords = scoped.filter((r) => Boolean(r.photoId)).slice(0, 4);
              if (photoRecords.length === 1) {
                return (
                  <div className="overflow-hidden rounded-2xl">
                    <DrinkPhotoImg
                      photoId={photoRecords[0].photoId}
                      category={photoRecords[0].category}
                      alt={photoRecords[0].drinkName}
                      className="h-56 w-full rounded-none object-cover"
                    />
                  </div>
                );
              }
              return (
                <div className="grid grid-cols-2 gap-1.5 overflow-hidden rounded-2xl">
                  {photoRecords.map((r, i) => (
                    <DrinkPhotoImg
                      key={r.id}
                      photoId={r.photoId}
                      category={r.category}
                      alt={r.drinkName}
                      className={`w-full rounded-none object-cover ${
                        photoRecords.length === 3 && i === 0 ? 'row-span-2 h-full' : 'h-28'
                      }`}
                    />
                  ))}
                </div>
              );
            })()
          ) : (
            <div className="grid grid-cols-3 gap-1.5 overflow-hidden rounded-2xl">
              <img
                src="./illustrations/milk_tea.jpg"
                alt=""
                className="col-span-2 row-span-2 h-44 w-full object-cover"
              />
              <img
                src="./illustrations/coffee.jpg"
                alt=""
                className="h-[85px] w-full object-cover"
              />
              <img
                src="./illustrations/fruit_tea.jpg"
                alt=""
                className="h-[85px] w-full object-cover"
              />
            </div>
          )}
        </div>

        {/* Clean editorial stats strip (no boxy nested cards) */}
        <div className="mt-5 grid grid-cols-3 divide-x divide-[#514237]/10 border-y border-[#514237]/10 py-3 text-center">
          <div>
            <p className="font-mono text-xl font-semibold text-[#514237]">{total}</p>
            <p className="mt-0.5 text-[10px] tracking-wider text-[#9E8B7B]">总杯数</p>
          </div>
          <div className="px-1">
            <p className="truncate text-sm font-semibold leading-7 text-[#514237]">
              {topBrand ? topBrand.name : '—'}
            </p>
            <p className="mt-0.5 text-[10px] tracking-wider text-[#9E8B7B]">最常喝</p>
          </div>
          <div>
            <p className="font-mono text-sm font-semibold leading-7 text-[#514237]">
              {formatPriceMinor(totalMinor)}
            </p>
            <p className="mt-0.5 text-[10px] tracking-wider text-[#9E8B7B]">
              {unpricedCount > 0 ? `已记金额` : '总金额'}
            </p>
          </div>
        </div>

        {/* Minimal monthly dot calendar */}
        {mode === 'monthly' && (() => {
          const year = now.getFullYear();
          const monthIdx = now.getMonth();
          const firstWeekday = new Date(year, monthIdx, 1).getDay();
          const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
          const daySet = new Set(
            scoped.map((r) => Number(r.date.slice(8, 10))).filter((d) => !Number.isNaN(d))
          );
          const cells: (number | null)[] = [
            ...Array.from({ length: firstWeekday }, () => null),
            ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
          ];
          const weekdays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

          return (
            <div className="mt-4">
              <div className="grid grid-cols-7 gap-y-1.5 text-center text-[10px]">
                {weekdays.map((w, i) => (
                  <span key={`${w}-${i}`} className="font-mono text-[9px] text-[#B3A192]">
                    {w}
                  </span>
                ))}
                {cells.map((day, idx) =>
                  day === null ? (
                    <span key={`empty-${idx}`} />
                  ) : (
                    <span
                      key={day}
                      className={`mx-auto flex h-5 w-5 items-center justify-center rounded-full font-mono text-[10px] ${
                        daySet.has(day)
                          ? 'bg-[#D9B49A] font-semibold text-[#FFF9F3]'
                          : 'text-[#8F7E70]/70'
                      }`}
                    >
                      {day}
                    </span>
                  )
                )}
              </div>
            </div>
          );
        })()}

        <div className="mt-5 flex items-center justify-between border-t border-[#514237]/10 pt-3 text-[9px] tracking-[0.18em] text-[#9E8B7B]">
          <span>一杯一记</span>
          <span className="font-mono">SIPLOG.APP</span>
        </div>
      </div>

      {message && (
        <p className="text-center text-xs font-medium text-cocoa">{message}</p>
      )}

      <button
        type="button"
        disabled={exporting}
        onClick={handleExportPng}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-cocoa py-3.5 text-sm font-bold text-white shadow-float transition-transform active:scale-[0.99] disabled:opacity-60"
      >
        <Download className="h-4 w-4" />
        {exporting ? '正在生成 PNG...' : APP_TEXT.poster.exportPng}
      </button>
    </div>
  );
}
