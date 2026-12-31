import { useLiveQuery } from 'dexie-react-hooks';
import { toPng } from 'html-to-image';
import { ArrowLeft, Download } from 'lucide-react';
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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

      {/* Scrapbook Poster Preview */}
      <div
        ref={posterRef}
        className="relative mx-auto w-full max-w-[360px] rounded-3xl border-2 border-dashed border-latte/60 bg-card p-6 shadow-card"
      >
        <div className="tape-strip" aria-hidden="true" />

        <div className="text-center">
          <p className="font-mono text-xs tracking-widest text-latte">SIPLOG JOURNAL</p>
          <h2 className="mt-1 text-2xl font-extrabold text-espresso">
            {mode === 'monthly' ? `${yearStr} · ${now.getMonth() + 1}月` : `${yearStr} 年度`}
          </h2>
          <p className="mt-1 text-xs text-muted">我的饮品收藏小结</p>
        </div>

        <div className="dashed-divider my-5" />

        <div className="text-center">
          <span className="font-mono text-5xl font-extrabold text-cocoa">{total}</span>
          <p className="mt-1 text-xs font-medium text-muted">共收藏的杯数</p>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 text-center text-xs">
          <div className="rounded-2xl bg-paper p-3">
            <p className="text-muted">最常喝品牌</p>
            <p className="mt-1 truncate font-bold text-espresso">
              {topBrand ? topBrand.name : '—'}
            </p>
          </div>
          <div className="rounded-2xl bg-paper p-3">
            <p className="text-muted">已记录金额</p>
            <p className="mt-1 font-mono font-bold text-cocoa">
              {formatPriceMinor(totalMinor)}
            </p>
            {unpricedCount > 0 && (
              <p className="mt-0.5 text-[10px] text-muted">另 {unpricedCount} 杯未填价</p>
            )}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-4 gap-2" aria-hidden="true">
          <img
            src="./illustrations/milk_tea.jpg"
            alt=""
            className="aspect-square w-full rounded-xl object-cover shadow-sm"
          />
          <img
            src="./illustrations/coffee.jpg"
            alt=""
            className="aspect-square w-full rounded-xl object-cover shadow-sm"
          />
          <img
            src="./illustrations/fruit_tea.jpg"
            alt=""
            className="aspect-square w-full rounded-xl object-cover shadow-sm"
          />
          <img
            src="./illustrations/other.jpg"
            alt=""
            className="aspect-square w-full rounded-xl object-cover shadow-sm"
          />
        </div>

        {/* Monthly Calendar View */}
        {mode === 'monthly' && (() => {
          const year = now.getFullYear();
          const monthIdx = now.getMonth();
          const firstWeekday = new Date(year, monthIdx, 1).getDay(); // 0=Sun
          const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
          const daySet = new Set(
            scoped.map((r) => Number(r.date.slice(8, 10))).filter((d) => !Number.isNaN(d))
          );
          const cells: (number | null)[] = [
            ...Array.from({ length: firstWeekday }, () => null),
            ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
          ];
          const weekdays = ['日', '一', '二', '三', '四', '五', '六'];

          return (
            <div className="mt-5 rounded-2xl bg-paper p-3">
              <p className="mb-2 text-center text-[10px] font-medium tracking-wider text-muted">
                本月饮品日历
              </p>
              <div className="grid grid-cols-7 gap-1 text-center text-[10px]">
                {weekdays.map((w) => (
                  <span key={w} className="text-muted/80">
                    {w}
                  </span>
                ))}
                {cells.map((day, idx) =>
                  day === null ? (
                    <span key={`empty-${idx}`} />
                  ) : (
                    <span
                      key={day}
                      className={`mx-auto flex h-6 w-6 items-center justify-center rounded-full font-mono text-[10px] ${
                        daySet.has(day)
                          ? 'bg-cocoa font-bold text-white shadow-sm'
                          : 'text-muted/70'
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

        <p className="mt-5 text-center font-mono text-[10px] text-muted">
          SipLog · 一杯一记 · 把回忆留下来
        </p>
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
