import { useLiveQuery } from 'dexie-react-hooks';
import { Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { db } from '../db/database';
import { APP_TEXT, CATEGORY_META, formatPriceMinor } from '../i18n/zhCN';
import type { DrinkCategory } from '../types/drink';

export function StatisticsPage() {
  const records = useLiveQuery(() => db.records.toArray(), [], []);
  const now = new Date();
  const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const monthRecords = records.filter((r) => r.date.startsWith(monthPrefix));

  const total = monthRecords.length;
  const priced = monthRecords.filter((d) => typeof d.priceMinor === 'number');
  const unpricedCount = total - priced.length;
  const totalMinor = priced.reduce((sum, d) => sum + (d.priceMinor ?? 0), 0);

  const counts: Record<DrinkCategory, number> = {
    milk_tea: 0,
    coffee: 0,
    fruit_tea: 0,
    other: 0,
  };
  const brandFreq = new Map<string, { name: string; count: number }>();
  const drinkFreq = new Map<string, number>();

  monthRecords.forEach((d) => {
    counts[d.category] += 1;
    if (d.brandId && d.brandName) {
      const prev = brandFreq.get(d.brandId);
      brandFreq.set(d.brandId, {
        name: d.brandName,
        count: (prev?.count ?? 0) + 1,
      });
    }
    drinkFreq.set(d.drinkName, (drinkFreq.get(d.drinkName) ?? 0) + 1);
  });

  const topBrand = [...brandFreq.values()].sort((a, b) => b.count - a.count)[0];
  const topDrinkEntry = [...drinkFreq.entries()].sort((a, b) => b[1] - a[1])[0];

  return (
    <div className="space-y-5 pb-24">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-extrabold text-espresso">{APP_TEXT.stats.title}</h1>
        <span className="rounded-full border border-milk bg-card px-3 py-1 text-xs font-medium text-muted">
          {now.getFullYear()}年{now.getMonth() + 1}月
        </span>
      </header>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-milk bg-card p-4 shadow-card">
          <p className="text-xs text-muted">{APP_TEXT.stats.totalCups}</p>
          <p className="mt-1 font-mono text-3xl font-extrabold text-cocoa">{total}</p>
        </div>
        <div className="rounded-2xl border border-milk bg-card p-4 shadow-card">
          <p className="text-xs text-muted">{APP_TEXT.stats.recordedSpend}</p>
          <p className="mt-1 font-mono text-2xl font-extrabold text-espresso">
            {formatPriceMinor(totalMinor)}
          </p>
          {unpricedCount > 0 && (
            <p className="mt-1 text-[10px] text-muted">{APP_TEXT.stats.unpricedHint(unpricedCount)}</p>
          )}
        </div>
      </div>

      {/* Category Breakdown */}
      <section className="rounded-2xl border border-milk bg-card p-4 shadow-card">
        <h2 className="text-sm font-bold text-espresso">{APP_TEXT.stats.categoryTitle}</h2>
        <div className="mt-3 space-y-2.5">
          {(Object.keys(counts) as DrinkCategory[]).map((cat) => {
            const meta = CATEGORY_META[cat];
            const pct = total > 0 ? Math.round((counts[cat] / total) * 100) : 0;
            return (
              <div key={cat} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-espresso">
                    <img
                      src={meta.illustration}
                      alt={meta.label}
                      className="h-5 w-5 rounded-md object-cover"
                    />
                    {meta.label}
                  </span>
                  <span className="font-mono text-muted">
                    {counts[cat]} 杯 ({pct}%)
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-milk/50">
                  <div
                    className="h-full rounded-full bg-latte transition-all"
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
        <div className="rounded-2xl border border-milk bg-card p-4 shadow-card">
          <p className="text-xs text-muted">{APP_TEXT.stats.topBrand}</p>
          <p className="mt-1 truncate text-base font-bold text-espresso">
            {topBrand ? topBrand.name : '—'}
          </p>
          <p className="text-[11px] text-muted">
            {topBrand ? `${topBrand.count} 次` : '暂无数据'}
          </p>
        </div>
        <div className="rounded-2xl border border-milk bg-card p-4 shadow-card">
          <p className="text-xs text-muted">{APP_TEXT.stats.topDrink}</p>
          <p className="mt-1 truncate text-base font-bold text-espresso">
            {topDrinkEntry ? topDrinkEntry[0] : '—'}
          </p>
          <p className="text-[11px] text-muted">
            {topDrinkEntry ? `${topDrinkEntry[1]} 次` : '暂无数据'}
          </p>
        </div>
      </section>

      <Link
        to="/poster"
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-cocoa py-3.5 text-sm font-bold text-white shadow-float transition-transform active:scale-[0.99]"
      >
        <Sparkles className="h-4 w-4" />
        {APP_TEXT.stats.posterCta}
      </Link>
    </div>
  );
}
