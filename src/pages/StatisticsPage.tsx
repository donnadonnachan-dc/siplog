import { useLiveQuery } from 'dexie-react-hooks';
import { Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { db } from '../db/database';
import { APP_TEXT, CATEGORY_META, formatPriceMinor } from '../i18n/zhCN';
import type { DrinkCategory } from '../types/drink';

export function StatisticsPage() {
  const records = useLiveQuery(() => db.records.toArray(), [], []);
  const now = new Date();
  const year = now.getFullYear();
  const monthNum = now.getMonth() + 1;
  const monthPrefix = `${year}-${String(monthNum).padStart(2, '0')}`;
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
    <div className="space-y-4 pb-24">
      <header className="flex items-end justify-between">
        <div>
          <p className="font-mono text-[10px] tracking-[0.2em] text-muted">STATS</p>
          <h1 className="mt-0.5 text-xl font-bold tracking-tight text-espresso">
            {APP_TEXT.stats.title}
          </h1>
        </div>
        <span className="rounded-full border border-espresso/10 bg-card px-3 py-1 font-mono text-[11px] font-medium text-muted">
          {year} / {String(monthNum).padStart(2, '0')}
        </span>
      </header>

      {/* Summary KPIs */}
      <section className="rounded-[22px] border border-espresso/[0.06] bg-card px-5 py-4 shadow-[0_8px_24px_-16px_rgba(81,66,55,0.16)]">
        <div className="grid grid-cols-2 divide-x divide-espresso/[0.08]">
          <div className="pr-4">
            <p className="text-[11px] text-muted">{APP_TEXT.stats.totalCups}</p>
            <p className="mt-1 font-mono text-3xl font-bold text-espresso">
              {String(total).padStart(2, '0')}
            </p>
          </div>
          <div className="pl-5">
            <p className="text-[11px] text-muted">{APP_TEXT.stats.recordedSpend}</p>
            <p className="mt-1 font-mono text-2xl font-bold text-espresso">
              {formatPriceMinor(totalMinor)}
            </p>
            {unpricedCount > 0 && (
              <p className="mt-1 text-[10px] text-muted/85">
                {APP_TEXT.stats.unpricedHint(unpricedCount)}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Category Breakdown */}
      <section className="rounded-[22px] border border-espresso/[0.06] bg-card px-5 py-4 shadow-[0_8px_24px_-16px_rgba(81,66,55,0.16)]">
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
                    className="h-full rounded-full bg-cocoa transition-all duration-300"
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
        <div className="rounded-[22px] border border-espresso/[0.06] bg-[#FAF2EA] px-4 py-3.5 shadow-[0_6px_18px_-14px_rgba(81,66,55,0.16)]">
          <p className="text-[11px] text-muted">{APP_TEXT.stats.topBrand}</p>
          <p className="mt-1.5 truncate text-base font-bold text-espresso">
            {topBrand ? topBrand.name : '—'}
          </p>
          <p className="mt-0.5 font-mono text-[10px] text-muted">
            {topBrand ? `${topBrand.count} 次` : '暂无记录'}
          </p>
        </div>
        <div className="rounded-[22px] border border-espresso/[0.06] bg-[#FAF2EA] px-4 py-3.5 shadow-[0_6px_18px_-14px_rgba(81,66,55,0.16)]">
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
        className="flex w-full items-center justify-center gap-2 rounded-full bg-espresso py-3.5 text-sm font-medium tracking-wide text-white shadow-[0_8px_20px_-8px_rgba(62,53,47,0.42)] transition-transform active:scale-[0.98]"
      >
        <Sparkles className="h-4 w-4" />
        {APP_TEXT.stats.posterCta}
      </Link>
    </div>
  );
}
