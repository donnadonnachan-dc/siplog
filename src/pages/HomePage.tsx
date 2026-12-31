import { useLiveQuery } from 'dexie-react-hooks';
import { Heart } from 'lucide-react';
import { db } from '../db/database';
import type { DrinkRecord } from '../types/drink';

interface HomePageProps {
  onAddClick: () => void;
  onEditDrink: (drink: DrinkRecord) => void;
}

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

export function HomePage({ onAddClick, onEditDrink }: HomePageProps) {
  const records = useLiveQuery(
    () => db.records.orderBy('createdAt').reverse().toArray(),
    [],
    []
  );

  const now = new Date();
  const year = now.getFullYear();
  const monthIdx = now.getMonth();
  const monthNum = monthIdx + 1;
  const monthPrefix = `${year}-${String(monthNum).padStart(2, '0')}`;

  const monthRecords = records.filter((r) => r.date.startsWith(monthPrefix));
  const totalCups = records.length;
  const totalBrands = new Set(records.map((r) => r.brandId).filter(Boolean)).size;

  // Monthly preferences
  const drinkFreq = new Map<string, number>();
  const brandFreq = new Map<string, { name: string; count: number }>();
  monthRecords.forEach((r) => {
    drinkFreq.set(r.drinkName, (drinkFreq.get(r.drinkName) ?? 0) + 1);
    if (r.brandId && r.brandName) {
      const prev = brandFreq.get(r.brandId);
      brandFreq.set(r.brandId, {
        name: r.brandName,
        count: (prev?.count ?? 0) + 1,
      });
    }
  });
  const topDrink = [...drinkFreq.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const topBrand = [...brandFreq.values()].sort((a, b) => b.count - a.count)[0]?.name;

  // Monthly calendar data: map day number -> first drink record on that day
  const firstWeekday = new Date(year, monthIdx, 1).getDay();
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const dayRecordMap = new Map<number, DrinkRecord>();
  monthRecords.forEach((r) => {
    const day = Number(r.date.slice(8, 10));
    if (!Number.isNaN(day) && !dayRecordMap.has(day)) {
      dayRecordMap.set(day, r);
    }
  });
  const calendarCells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  const loggedDaysCount = dayRecordMap.size;

  return (
    <div className="space-y-4 pb-24">
      {/* Centered minimal brand title */}
      <header className="pt-1 text-center">
        <h1 className="font-serif text-xl font-bold tracking-wide text-espresso">SipLog</h1>
      </header>

      {/* Cozy Hero Banner */}
      <section className="relative overflow-hidden rounded-[24px] bg-[#EFE6DC]">
        <div className="flex items-center justify-between px-5 py-5">
          <img
            src="./illustrations/coffee.jpg"
            alt="SipLog"
            className="h-24 w-24 rounded-2xl object-cover shadow-md"
          />
          <button
            type="button"
            onClick={onAddClick}
            className="relative rotate-2 rounded-2xl border border-[#F2D9D4] bg-[#FBF0EC] px-4 py-3 text-center shadow-[0_8px_20px_-10px_rgba(81,66,55,0.22)] transition-transform active:scale-95"
          >
            <p className="font-serif text-sm font-semibold leading-snug text-[#514237]">
              今天也来
              <br />
              <span className="inline-flex items-center gap-1">
                一杯吧
                <Heart className="h-3.5 w-3.5 text-[#D19393]" />
              </span>
            </p>
          </button>
        </div>
      </section>

      {/* Rounded summary card overlapping subtly */}
      <section className="relative -mt-6 rounded-[24px] border border-espresso/[0.06] bg-card px-5 py-4 shadow-[0_10px_28px_-16px_rgba(81,66,55,0.18)]">
        <h2 className="text-xs font-semibold tracking-wide text-espresso">我的饮品记录</h2>
        <div className="mt-3 grid grid-cols-3 divide-x divide-espresso/[0.08] text-center">
          <div>
            <p className="font-mono text-2xl font-bold text-espresso">{totalCups}</p>
            <p className="mt-0.5 text-[11px] text-muted">总杯数</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-bold text-espresso">{monthRecords.length}</p>
            <p className="mt-0.5 text-[11px] text-muted">本月</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-bold text-espresso">{totalBrands}</p>
            <p className="mt-0.5 text-[11px] text-muted">品牌</p>
          </div>
        </div>
      </section>

      {/* Monthly Preference Card */}
      <section className="rounded-[22px] border border-espresso/[0.06] bg-[#FAF2EA] px-4 py-3.5 shadow-[0_6px_18px_-14px_rgba(81,66,55,0.2)]">
        <p className="text-xs font-semibold tracking-wide text-espresso">本月偏好</p>
        <div className="mt-2.5 flex items-center gap-3.5">
          <img
            src="./illustrations/milk_tea.jpg"
            alt=""
            className="h-12 w-12 shrink-0 rounded-xl border border-white/80 object-cover shadow-sm"
          />
          <div className="min-w-0 space-y-1 text-xs text-espresso/90">
            <p className="truncate">
              <span className="text-muted">最常喝：</span>
              <span className="font-semibold">{topDrink || '暂无记录'}</span>
            </p>
            <p className="truncate">
              <span className="text-muted">最爱品牌：</span>
              <span className="font-semibold">{topBrand || '暂无记录'}</span>
            </p>
          </div>
        </div>
      </section>

      {/* Monthly Drink Calendar View (replacing Recent Drinks) */}
      <section className="rounded-[22px] border border-espresso/[0.06] bg-card px-4 py-4 shadow-[0_8px_24px_-16px_rgba(81,66,55,0.18)]">
        <div className="flex items-baseline justify-between">
          <h2 className="text-xs font-semibold tracking-wide text-espresso">
            {year}年{monthNum}月 · 饮品日历
          </h2>
          <span className="font-mono text-[10px] text-muted">
            已喝 {loggedDaysCount} 天
          </span>
        </div>

        <div className="mt-3 grid grid-cols-7 gap-y-2 text-center">
          {WEEKDAYS.map((w) => (
            <span key={w} className="text-[10px] font-medium text-muted/80">
              {w}
            </span>
          ))}
          {calendarCells.map((day, idx) => {
            if (day === null) return <span key={`empty-${idx}`} />;
            const record = dayRecordMap.get(day);
            const isToday = day === now.getDate();

            return record ? (
              <button
                key={day}
                type="button"
                onClick={() => onEditDrink(record)}
                aria-label={`${monthNum}月${day}日 ${record.drinkName}`}
                className="mx-auto flex h-7 w-7 items-center justify-center rounded-full bg-cocoa font-mono text-[11px] font-bold text-white shadow-sm transition-transform active:scale-90"
              >
                {day}
              </button>
            ) : (
              <span
                key={day}
                className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full font-mono text-[11px] ${
                  isToday
                    ? 'border border-cocoa/40 font-semibold text-cocoa'
                    : 'text-muted/75'
                }`}
              >
                {day}
              </span>
            );
          })}
        </div>
      </section>
    </div>
  );
}
