import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { db } from '../db/database';
import { APP_TEXT, CATEGORY_META, formatPriceMinor } from '../i18n/zhCN';
import type { DrinkCategory } from '../types/drink';

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

export function StatisticsPage() {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonthIdx = now.getMonth();

  const [scope, setScope] = useState<'monthly' | 'annual'>('monthly');
  const [viewYear, setViewYear] = useState(currentYear);
  const [viewMonthIdx, setViewMonthIdx] = useState(currentMonthIdx);

  const records = useLiveQuery(() => db.records.toArray(), [], []);

  const yearStr = String(viewYear);
  const monthNum = viewMonthIdx + 1;
  const monthPrefix = `${yearStr}-${String(monthNum).padStart(2, '0')}`;

  const isLatestPeriod =
    scope === 'monthly'
      ? viewYear === currentYear && viewMonthIdx === currentMonthIdx
      : viewYear === currentYear;

  const shiftPeriod = (delta: number) => {
    if (scope === 'monthly') {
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
        scope === 'monthly' ? r.date.startsWith(monthPrefix) : r.date.startsWith(yearStr)
      ),
    [records, scope, monthPrefix, yearStr]
  );

  const total = scoped.length;
  const priced = scoped.filter((d) => typeof d.priceMinor === 'number');
  const unpricedCount = total - priced.length;
  const totalMinor = priced.reduce((sum, d) => sum + (d.priceMinor ?? 0), 0);
  const avgMinor = priced.length > 0 ? Math.round(totalMinor / priced.length) : 0;
  const uniqueBrands = new Set(scoped.map((d) => d.brandId).filter(Boolean)).size;

  const counts: Record<DrinkCategory, number> = {
    milk_tea: 0,
    coffee: 0,
    fruit_tea: 0,
    other: 0,
  };
  const brandFreq = new Map<string, { name: string; count: number }>();
  const drinkFreq = new Map<string, number>();
  const weekdayFreq = new Map<number, number>();

  scoped.forEach((d) => {
    counts[d.category] += 1;
    if (d.brandId && d.brandName) {
      const prev = brandFreq.get(d.brandId);
      brandFreq.set(d.brandId, {
        name: d.brandName,
        count: (prev?.count ?? 0) + 1,
      });
    }
    drinkFreq.set(d.drinkName, (drinkFreq.get(d.drinkName) ?? 0) + 1);
    const dt = new Date(`${d.date}T00:00:00`);
    if (!Number.isNaN(dt.getTime())) {
      const wd = dt.getDay();
      weekdayFreq.set(wd, (weekdayFreq.get(wd) ?? 0) + 1);
    }
  });

  const topBrand = [...brandFreq.values()].sort((a, b) => b.count - a.count)[0];
  const topDrinkEntry = [...drinkFreq.entries()].sort((a, b) => b[1] - a[1])[0];
  const topWeekdayIdx = [...weekdayFreq.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const topWeekday = typeof topWeekdayIdx === 'number' ? WEEKDAYS[topWeekdayIdx] : '—';

  // Trend bar chart: 6 months ending at the selected month
  const monthlyTrend = useMemo(() => {
    const items: { label: string; year: number; monthIdx: number; count: number }[] = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(viewYear, viewMonthIdx - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const count = records.filter((r) => r.date.startsWith(key)).length;
      items.push({
        label: `${d.getMonth() + 1}月`,
        year: d.getFullYear(),
        monthIdx: d.getMonth(),
        count,
      });
    }
    return items;
  }, [records, viewYear, viewMonthIdx]);

  const handleMonthPick = (value: string) => {
    if (!value) return;
    const [y, m] = value.split('-').map(Number);
    if (!y || !m) return;
    setViewYear(y);
    setViewMonthIdx(m - 1);
  };

  const maxTrend = Math.max(1, ...monthlyTrend.map((m) => m.count));

  return (
    <div className="space-y-4 pb-24">
      <header className="flex items-end justify-between">
        <div>
          <p className="text-[11px] font-medium tracking-[0.18em] text-muted">STATS</p>
          <h1 className="mt-0.5 text-xl font-bold tracking-tight text-espresso">
            {APP_TEXT.stats.title}
          </h1>
        </div>
        <div className="inline-flex rounded-full bg-espresso/[0.06] p-0.5 text-xs font-medium">
          <button
            type="button"
            onClick={() => setScope('monthly')}
            className={`rounded-full px-3 py-1 transition-all ${
              scope === 'monthly' ? 'bg-card text-espresso shadow-sm' : 'text-muted'
            }`}
          >
            按月
          </button>
          <button
            type="button"
            onClick={() => setScope('annual')}
            className={`rounded-full px-3 py-1 transition-all ${
              scope === 'annual' ? 'bg-card text-espresso shadow-sm' : 'text-muted'
            }`}
          >
            按年
          </button>
        </div>
      </header>

      {/* Period Navigator (‹ 2026年12月 › or ‹ 2026年 ›) */}
      <div className="flex items-center justify-between rounded-full border border-espresso/[0.06] bg-card px-3 py-1.5 shadow-[0_4px_14px_-10px_rgba(42,36,32,0.12)]">
        <button
          type="button"
          onClick={() => shiftPeriod(-1)}
          aria-label="上一期"
          className="rounded-full p-1 text-muted transition-colors hover:bg-surface active:scale-90"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        {scope === 'monthly' ? (
          <label className="relative cursor-pointer rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-wide tabular-nums text-espresso transition-colors hover:bg-surface">
            {viewYear}年{monthNum}月
            <input
              type="month"
              value={monthPrefix}
              max={`${currentYear}-${String(currentMonthIdx + 1).padStart(2, '0')}`}
              onChange={(e) => handleMonthPick(e.target.value)}
              aria-label="选择月份"
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </label>
        ) : (
          <span className="text-xs font-semibold tracking-wide tabular-nums text-espresso">
            {viewYear}年度
          </span>
        )}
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

      {/* Warm Empty State when user has zero records overall */}
      {records.length === 0 ? (
        <section className="rounded-[22px] border border-dashed border-espresso/15 bg-card px-6 py-9 text-center">
          <img
            src="./illustrations/fruit_tea.webp"
            alt=""
            className="mx-auto h-20 w-20 rounded-2xl object-cover shadow-sm"
          />
          <p className="mt-3.5 text-sm font-semibold text-espresso">
            记下第一杯，这里会长出你的饮品曲线
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            常喝的品牌、偏爱的口味和每月趋势，都会自动帮你整理好。
          </p>
        </section>
      ) : (
        <>
          {/* Primary KPI Grid */}
          <section className="rounded-[22px] border border-espresso/[0.06] bg-card px-5 py-4 shadow-[0_8px_24px_-16px_rgba(42,36,32,0.14)]">
            <div className="grid grid-cols-2 gap-y-4">
              <div>
                <p className="text-[11px] text-muted">{APP_TEXT.stats.totalCups}</p>
                <p className="mt-1 font-display text-3xl leading-none tabular-nums text-espresso">
                  {String(total).padStart(2, '0')}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-muted">{APP_TEXT.stats.recordedSpend}</p>
                <p className="mt-1 font-display text-2xl leading-none tabular-nums text-espresso">
                  {formatPriceMinor(totalMinor)}
                </p>
                {unpricedCount > 0 && (
                  <p className="mt-1 text-[11px] text-muted">
                    {APP_TEXT.stats.unpricedHint(unpricedCount)}
                  </p>
                )}
              </div>
              <div>
                <p className="text-[11px] text-muted">不同品牌</p>
                <p className="mt-1 font-display text-xl leading-none tabular-nums text-espresso">
                  {uniqueBrands}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-muted">平均单杯 / 常喝日</p>
                <p className="mt-1 text-sm font-bold leading-snug tabular-nums text-espresso">
                  {priced.length > 0 ? formatPriceMinor(avgMinor) : '—'}
                  <span className="ml-1.5 text-xs font-medium text-muted">· {topWeekday}</span>
                </p>
              </div>
            </div>
          </section>

          {/* 6-Month Trend Bar Chart */}
          <section className="rounded-[22px] border border-espresso/[0.06] bg-card px-5 py-4 shadow-[0_8px_24px_-16px_rgba(42,36,32,0.14)]">
            <div className="flex items-baseline justify-between">
              <h2 className="text-xs font-semibold tracking-wide text-espresso">近 6 个月趋势</h2>
              <span className="text-[11px] tracking-wider text-muted">TREND</span>
            </div>

            <div className="mt-4 grid h-28 grid-cols-6 items-end gap-2.5">
              {monthlyTrend.map((m, idx) => {
                const pct = m.count > 0 ? Math.max(12, Math.round((m.count / maxTrend) * 100)) : 5;
                const isSelectedMonth = idx === monthlyTrend.length - 1;
                return (
                  <button
                    key={`${m.year}-${m.monthIdx}`}
                    type="button"
                    onClick={() => {
                      setScope('monthly');
                      setViewYear(m.year);
                      setViewMonthIdx(m.monthIdx);
                    }}
                    aria-label={`跳转到 ${m.year}年${m.label}`}
                    className="flex h-full flex-col items-center justify-end gap-1.5 active:scale-95"
                  >
                    <span className="text-[11px] tabular-nums text-muted">
                      {m.count > 0 ? m.count : ''}
                    </span>
                    <div className="flex w-full flex-1 items-end">
                      <div
                        className={`w-full rounded-t-lg transition-all duration-500 ${
                          isSelectedMonth ? 'bg-espresso' : 'bg-milk'
                        }`}
                        style={{ height: `${pct}%` }}
                      />
                    </div>
                    <span
                      className={`text-[11px] tabular-nums ${
                        isSelectedMonth ? 'font-semibold text-espresso' : 'text-muted'
                      }`}
                    >
                      {m.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Category Breakdown */}
          <section className="rounded-[22px] border border-espresso/[0.06] bg-card px-5 py-4 shadow-[0_8px_24px_-16px_rgba(42,36,32,0.14)]">
            <h2 className="text-xs font-semibold tracking-wide text-espresso">
              {APP_TEXT.stats.categoryTitle}
            </h2>
            <div className="mt-3.5 space-y-3">
              {(Object.keys(counts) as DrinkCategory[]).map((cat) => {
                const meta = CATEGORY_META[cat];
                const pct = total > 0 ? Math.round((counts[cat] / total) * 100) : 0;
                return (
                  <div key={cat} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-2 font-medium text-espresso">
                        <img
                          src={meta.illustration}
                          alt={meta.label}
                          className="h-5 w-5 rounded-md object-cover"
                        />
                        {meta.label}
                      </span>
                      <span className="text-[11px] tabular-nums text-muted">
                        {counts[cat]} 杯 · {pct}%
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-surface">
                      <div
                        className="h-full rounded-full bg-cocoa transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Favorites */}
          <section className="grid grid-cols-2 gap-3">
            <div className="rounded-[22px] border border-espresso/[0.06] bg-surface px-4 py-3.5 shadow-[0_6px_18px_-14px_rgba(42,36,32,0.14)]">
              <p className="text-[11px] text-muted">{APP_TEXT.stats.topBrand}</p>
              <p className="mt-1.5 truncate text-base font-bold text-espresso">
                {topBrand ? topBrand.name : '—'}
              </p>
              <p className="mt-0.5 text-[11px] tabular-nums text-muted">
                {topBrand ? `${topBrand.count} 次` : '该期暂无'}
              </p>
            </div>
            <div className="rounded-[22px] border border-espresso/[0.06] bg-surface px-4 py-3.5 shadow-[0_6px_18px_-14px_rgba(42,36,32,0.14)]">
              <p className="text-[11px] text-muted">{APP_TEXT.stats.topDrink}</p>
              <p className="mt-1.5 truncate text-base font-bold text-espresso">
                {topDrinkEntry ? topDrinkEntry[0] : '—'}
              </p>
              <p className="mt-0.5 text-[11px] tabular-nums text-muted">
                {topDrinkEntry ? `${topDrinkEntry[1]} 次` : '该期暂无'}
              </p>
            </div>
          </section>

          <Link
            to="/poster"
            state={{ mode: scope, year: viewYear, monthIdx: viewMonthIdx }}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-espresso py-3.5 text-sm font-medium tracking-wide text-white shadow-[0_8px_20px_-8px_rgba(42,36,32,0.4)] transition-transform active:scale-[0.98]"
          >
            <Sparkles className="h-4 w-4" />
            {scope === 'monthly'
              ? `生成 ${monthNum} 月杂志海报`
              : `生成 ${viewYear} 年度海报`}
          </Link>
        </>
      )}
    </div>
  );
}
