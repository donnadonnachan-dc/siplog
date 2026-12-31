import { useLiveQuery } from 'dexie-react-hooks';
import { Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { db } from '../db/database';
import { APP_TEXT, CATEGORY_META, formatPriceMinor } from '../i18n/zhCN';
import type { DrinkCategory } from '../types/drink';

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

export function StatisticsPage() {
  const [scope, setScope] = useState<'monthly' | 'annual'>('monthly');
  const records = useLiveQuery(() => db.records.toArray(), [], []);

  const now = new Date();
  const year = now.getFullYear();
  const yearStr = String(year);
  const monthNum = now.getMonth() + 1;
  const monthPrefix = `${yearStr}-${String(monthNum).padStart(2, '0')}`;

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

  // Trend bar chart: last 6 months (always real data from IndexedDB)
  const monthlyTrend = useMemo(() => {
    const items: { label: string; count: number }[] = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(year, now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const count = records.filter((r) => r.date.startsWith(key)).length;
      items.push({ label: `${d.getMonth() + 1}月`, count });
    }
    return items;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [records, year]);

  const maxTrend = Math.max(1, ...monthlyTrend.map((m) => m.count));

  return (
    <div className="space-y-4 pb-24">
      <header className="flex items-end justify-between">
        <div>
          <p className="font-mono text-[10px] tracking-[0.2em] text-muted">STATS</p>
          <h1 className="mt-0.5 text-xl font-bold tracking-tight text-espresso">
            {APP_TEXT.stats.title}
          </h1>
        </div>
        <div className="inline-flex rounded-full bg-espresso/[0.06] p-0.5 text-[11px] font-medium">
          <button
            type="button"
            onClick={() => setScope('monthly')}
            className={`rounded-full px-3 py-1 transition-all ${
              scope === 'monthly' ? 'bg-card text-espresso shadow-sm' : 'text-muted'
            }`}
          >
            {monthNum}月
          </button>
          <button
            type="button"
            onClick={() => setScope('annual')}
            className={`rounded-full px-3 py-1 transition-all ${
              scope === 'annual' ? 'bg-card text-espresso shadow-sm' : 'text-muted'
            }`}
          >
            {year}年
          </button>
        </div>
      </header>

      {/* Primary KPI Grid */}
      <section className="rounded-[22px] border border-espresso/[0.06] bg-card px-5 py-4 shadow-[0_8px_24px_-16px_rgba(42,36,32,0.14)]">
        <div className="grid grid-cols-2 gap-y-4">
          <div>
            <p className="text-[11px] text-muted">{APP_TEXT.stats.totalCups}</p>
            <p className="mt-1 font-mono text-3xl font-bold leading-none text-espresso">
              {String(total).padStart(2, '0')}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-muted">{APP_TEXT.stats.recordedSpend}</p>
            <p className="mt-1 font-mono text-2xl font-bold leading-none text-espresso">
              {formatPriceMinor(totalMinor)}
            </p>
            {unpricedCount > 0 && (
              <p className="mt-1 text-[10px] text-muted/85">
                {APP_TEXT.stats.unpricedHint(unpricedCount)}
              </p>
            )}
          </div>
          <div>
            <p className="text-[11px] text-muted">不同品牌</p>
            <p className="mt-1 font-mono text-xl font-bold leading-none text-espresso">
              {uniqueBrands}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-muted">平均单杯 / 常喝日</p>
            <p className="mt-1 font-mono text-sm font-bold leading-snug text-espresso">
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
          <span className="font-mono text-[10px] text-muted">CUP TREND</span>
        </div>

        <div className="mt-4 grid grid-cols-6 items-end gap-2.5 h-28">
          {monthlyTrend.map((m, idx) => {
            const pct = m.count > 0 ? Math.max(12, Math.round((m.count / maxTrend) * 100)) : 4;
            const isCurrent = idx === monthlyTrend.length - 1;
            return (
              <div key={m.label} className="flex h-full flex-col items-center justify-end gap-1.5">
                <span className="font-mono text-[10px] text-muted">
                  {m.count > 0 ? m.count : ''}
                </span>
                <div className="flex w-full flex-1 items-end">
                  <div
                    className={`w-full rounded-t-lg transition-all duration-500 ${
                      isCurrent ? 'bg-espresso' : 'bg-[#D9CEC2]'
                    }`}
                    style={{ height: `${pct}%` }}
                  />
                </div>
                <span
                  className={`text-[10px] ${
                    isCurrent ? 'font-semibold text-espresso' : 'text-muted'
                  }`}
                >
                  {m.label}
                </span>
              </div>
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
                  <span className="font-mono text-[11px] text-muted">
                    {counts[cat]} 杯 · {pct}%
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-[#EFE8DE]">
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
        <div className="rounded-[22px] border border-espresso/[0.06] bg-[#FAF2EA] px-4 py-3.5 shadow-[0_6px_18px_-14px_rgba(42,36,32,0.14)]">
          <p className="text-[11px] text-muted">{APP_TEXT.stats.topBrand}</p>
          <p className="mt-1.5 truncate text-base font-bold text-espresso">
            {topBrand ? topBrand.name : '—'}
          </p>
          <p className="mt-0.5 font-mono text-[10px] text-muted">
            {topBrand ? `${topBrand.count} 次` : '暂无记录'}
          </p>
        </div>
        <div className="rounded-[22px] border border-espresso/[0.06] bg-[#FAF2EA] px-4 py-3.5 shadow-[0_6px_18px_-14px_rgba(42,36,32,0.14)]">
          <p className="text-[11px] text-muted">{APP_TEXT.stats.topDrink}</p>
          <p className="mt-1.5 truncate text-base font-bold text-espresso">
            {topDrinkEntry ? topDrinkEntry[0] : '—'}
          </p>
          <p className="mt-0.5 font-mono text-[10px] text-muted">
            {topDrinkEntry ? `${topDrinkEntry[1]} 次` : '暂无记录'}
          </p>
        </div>
      </section>

      <Link
        to="/poster"
        className="flex w-full items-center justify-center gap-2 rounded-full bg-espresso py-3.5 text-sm font-medium tracking-wide text-white shadow-[0_8px_20px_-8px_rgba(42,36,32,0.4)] transition-transform active:scale-[0.98]"
      >
        <Sparkles className="h-4 w-4" />
        {scope === 'monthly' ? '生成本月杂志海报' : '生成年度杂志海报'}
      </Link>
    </div>
  );
}
