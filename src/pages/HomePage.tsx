import { useLiveQuery } from 'dexie-react-hooks';
import { Plus } from 'lucide-react';
import { DrinkPhotoImg } from '../components/DrinkPhotoImg';
import { db } from '../db/database';
import type { DrinkRecord } from '../types/drink';

interface HomePageProps {
  onAddClick: () => void;
  onEditDrink: (drink: DrinkRecord) => void;
}

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

function getDynamicGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 11) return '早安，今天来杯提神的吗';
  if (hour < 14) return '午安，给自己一点轻松时光';
  if (hour < 18) return '下午好，刚好适合喝一杯';
  return '晚上好，慢慢享受这一刻';
}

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
  const latestWithPhoto = records.find((r) => Boolean(r.photoId));

  return (
    <div className="space-y-4 pb-24">
      {/* Minimal header with time-based living greeting */}
      <header className="flex items-end justify-between pt-1">
        <div>
          <p className="font-mono text-[10px] tracking-[0.2em] text-muted">SIPLOG</p>
          <h1 className="mt-0.5 text-lg font-bold tracking-tight text-espresso">
            {getDynamicGreeting()}
          </h1>
        </div>
        <button
          type="button"
          onClick={onAddClick}
          className="inline-flex items-center gap-1 rounded-full bg-espresso px-3.5 py-1.5 text-[11px] font-medium text-white transition-transform active:scale-95"
        >
          <Plus className="h-3.5 w-3.5" />
          记一杯
        </button>
      </header>

      {/* Dynamic Hero Photo (shows latest user drink photo, falls back to illustration) */}
      <section
        onClick={() => (latestWithPhoto ? onEditDrink(latestWithPhoto) : onAddClick())}
        className="group relative cursor-pointer overflow-hidden rounded-[22px] border border-espresso/[0.06] bg-card shadow-[0_8px_24px_-16px_rgba(42,36,32,0.16)]"
      >
        {latestWithPhoto ? (
          <div className="relative">
            <DrinkPhotoImg
              photoId={latestWithPhoto.photoId}
              category={latestWithPhoto.category}
              alt={latestWithPhoto.drinkName}
              className="h-44 w-full rounded-none object-cover transition-transform duration-500 group-hover:scale-[1.02]"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 via-black/20 to-transparent px-4 pb-3 pt-8 text-white">
              <p className="font-mono text-[9px] tracking-[0.18em] text-white/80">
                LATEST · {latestWithPhoto.date.replace(/-/g, '.')}
              </p>
              <p className="truncate text-sm font-semibold">
                {latestWithPhoto.drinkName}
                {latestWithPhoto.brandName ? ` · ${latestWithPhoto.brandName}` : ''}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between px-5 py-5">
            <div>
              <p className="text-sm font-semibold text-espresso">记录你的第一杯</p>
              <p className="mt-1 text-[11px] text-muted">
                拍下的饮品会自动出现在这里
              </p>
            </div>
            <img
              src="./illustrations/coffee.jpg"
              alt="SipLog"
              className="h-20 w-20 rounded-2xl object-cover shadow-sm transition-transform duration-300 group-hover:scale-105"
            />
          </div>
        )}
      </section>

      {/* Clean minimalist overview card */}
      <section className="rounded-[22px] border border-espresso/[0.06] bg-card px-5 py-4 shadow-[0_8px_24px_-16px_rgba(42,36,32,0.14)]">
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
