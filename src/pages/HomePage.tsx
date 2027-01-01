import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronLeft, ChevronRight, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { DrinkPhotoImg } from '../components/DrinkPhotoImg';
import { db } from '../db/database';
import { CATEGORY_META, formatPriceMinor } from '../i18n/zhCN';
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
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonthIdx = now.getMonth();

  const [viewYear, setViewYear] = useState(currentYear);
  const [viewMonthIdx, setViewMonthIdx] = useState(currentMonthIdx);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  const records = useLiveQuery(
    () => db.records.orderBy('createdAt').reverse().toArray(),
    [],
    []
  );

  const isCurrentMonth = viewYear === currentYear && viewMonthIdx === currentMonthIdx;
  const monthNum = viewMonthIdx + 1;
  const monthPrefix = `${viewYear}-${String(monthNum).padStart(2, '0')}`;

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonthIdx + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonthIdx(next.getMonth());
    setSelectedDay(null);
  };

  const monthRecords = records.filter((r) => r.date.startsWith(monthPrefix));
  const totalCups = records.length;
  const totalBrands = new Set(records.map((r) => r.brandId).filter(Boolean)).size;

  // Monthly preferences for the viewed month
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

  // Monthly calendar data: support MULTIPLE drinks per day
  const firstWeekday = new Date(viewYear, viewMonthIdx, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonthIdx + 1, 0).getDate();
  const dayRecordMap = new Map<number, DrinkRecord[]>();
  monthRecords.forEach((r) => {
    const day = Number(r.date.slice(8, 10));
    if (!Number.isNaN(day)) {
      const list = dayRecordMap.get(day) ?? [];
      list.push(r);
      dayRecordMap.set(day, list);
    }
  });
  const calendarCells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  const loggedDaysCount = dayRecordMap.size;
  const latestWithPhoto = records.find((r) => Boolean(r.photoId));
  const selectedDayDrinks = selectedDay ? dayRecordMap.get(selectedDay) ?? [] : [];

  const handleDayClick = (day: number, dayDrinks: DrinkRecord[]) => {
    if (dayDrinks.length === 1) {
      onEditDrink(dayDrinks[0]);
      return;
    }
    setSelectedDay(day);
  };

  return (
    <div className="space-y-4 pb-24">
      {/* Minimal header with time-based living greeting */}
      <header className="flex items-end justify-between pt-1">
        <div>
          <p className="font-display text-xs italic tracking-[0.12em] text-cocoa">SipLog</p>
          <h1 className="mt-0.5 text-[22px] font-bold tracking-tight text-espresso">
            {getDynamicGreeting()}
          </h1>
        </div>
        <button
          type="button"
          onClick={onAddClick}
          className="inline-flex items-center gap-1 rounded-full bg-cocoa px-3.5 py-2 text-xs font-medium text-white shadow-float transition-transform active:scale-95"
        >
          <Plus className="h-3.5 w-3.5" />
          记一杯
        </button>
      </header>

      {/* Level 1 Focus: Dynamic Hero Photo */}
      <section
        onClick={() => (latestWithPhoto ? onEditDrink(latestWithPhoto) : onAddClick())}
        className="group relative cursor-pointer overflow-hidden rounded-[24px] bg-card shadow-[0_14px_34px_-18px_rgba(38,32,28,0.22)]"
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
              <p className="text-[11px] tracking-[0.12em] tabular-nums text-white/85">
                最近实拍 · {latestWithPhoto.date.replace(/-/g, '.')}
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
              <p className="mt-1 text-xs text-muted">拍下的饮品会自动出现在这里</p>
            </div>
            <img
              src="./illustrations/coffee.webp"
              alt="SipLog"
              className="h-20 w-20 rounded-2xl object-cover shadow-sm transition-transform duration-300 group-hover:scale-105"
            />
          </div>
        )}
      </section>

      {/* Level 2: Clean borderless overview card */}
      <section className="rounded-[22px] bg-card px-5 py-4 shadow-[0_6px_20px_-14px_rgba(38,32,28,0.14)]">
        <h2 className="text-sm font-semibold tracking-wide text-espresso">我的饮品记录</h2>
        <div className="mt-3 grid grid-cols-3 divide-x divide-espresso/[0.08] text-center">
          <div>
            <p className="font-display text-3xl leading-none tabular-nums text-espresso">
              {totalCups}
            </p>
            <p className="mt-1.5 text-xs text-muted">总杯数</p>
          </div>
          <div>
            <p className="font-display text-3xl leading-none tabular-nums text-cocoa">
              {monthRecords.length}
            </p>
            <p className="mt-1.5 text-xs text-muted">
              {isCurrentMonth ? '本月' : `${monthNum}月`}
            </p>
          </div>
          <div>
            <p className="font-display text-3xl leading-none tabular-nums text-espresso">
              {totalBrands}
            </p>
            <p className="mt-1.5 text-xs text-muted">品牌</p>
          </div>
        </div>
      </section>

      {/* Level 3: Tinted preference strip (no outer shadow/border) */}
      <section className="rounded-[22px] bg-surface px-4 py-3.5">
        <p className="text-sm font-semibold tracking-wide text-espresso">
          {isCurrentMonth ? '本月偏好' : `${monthNum}月偏好`}
        </p>
        <div className="mt-2.5 flex items-center gap-3.5">
          <img
            src="./illustrations/milk_tea.webp"
            alt=""
            className="h-12 w-12 shrink-0 rounded-xl border border-card/80 object-cover shadow-sm"
          />
          <div className="min-w-0 space-y-1 text-xs text-espresso/90">
            <p className="truncate">
              <span className="text-muted">最常喝：</span>
              <span className="font-semibold">{topDrink || '等待你的下一杯'}</span>
            </p>
            <p className="truncate">
              <span className="text-muted">最爱品牌：</span>
              <span className="font-semibold">{topBrand || '等待你的下一杯'}</span>
            </p>
          </div>
        </div>
      </section>

      {/* Level 2: Monthly Drink Calendar View with Month Switcher */}
      <section className="rounded-[22px] bg-card px-4 py-4 shadow-[0_6px_20px_-14px_rgba(38,32,28,0.14)]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="上个月"
              className="rounded-full p-1 text-muted transition-colors hover:bg-surface active:scale-90"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <h2 className="text-sm font-semibold tracking-wide tabular-nums text-espresso">
              {viewYear}年{monthNum}月
            </h2>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              disabled={isCurrentMonth}
              aria-label="下个月"
              className="rounded-full p-1 text-muted transition-colors hover:bg-surface active:scale-90 disabled:opacity-30"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            {!isCurrentMonth && (
              <button
                type="button"
                onClick={() => {
                  setViewYear(currentYear);
                  setViewMonthIdx(currentMonthIdx);
                  setSelectedDay(null);
                }}
                className="ml-1 rounded-full bg-surface px-2 py-0.5 text-[11px] font-medium text-cocoa"
              >
                回本月
              </button>
            )}
          </div>
          <span className="text-[11px] tabular-nums text-muted">
            已喝 {loggedDaysCount} 天 · {monthRecords.length} 杯
          </span>
        </div>

        <div className="mt-3 grid grid-cols-7 gap-y-2 text-center">
          {WEEKDAYS.map((w) => (
            <span key={w} className="text-[11px] font-medium text-muted">
              {w}
            </span>
          ))}
          {calendarCells.map((day, idx) => {
            if (day === null) return <span key={`empty-${idx}`} />;
            const dayDrinks = dayRecordMap.get(day);
            const isToday = isCurrentMonth && day === now.getDate();

            return dayDrinks && dayDrinks.length > 0 ? (
              <button
                key={day}
                type="button"
                onClick={() => handleDayClick(day, dayDrinks)}
                aria-label={`${monthNum}月${day}日 ${dayDrinks.length} 杯`}
                className="relative mx-auto flex h-7 w-7 items-center justify-center rounded-full bg-cocoa text-[11px] font-bold tabular-nums text-white shadow-sm transition-transform active:scale-90"
              >
                {day}
                {dayDrinks.length > 1 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-espresso px-1 text-[10px] font-bold tabular-nums text-white ring-1 ring-card">
                    {dayDrinks.length}
                  </span>
                )}
              </button>
            ) : (
              <span
                key={day}
                className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full text-[11px] tabular-nums ${
                  isToday
                    ? 'border border-espresso/40 font-semibold text-espresso'
                    : 'text-muted'
                }`}
              >
                {day}
              </span>
            );
          })}
        </div>
      </section>

      {/* Multi-drink day selector sheet */}
      {selectedDay !== null && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-espresso/45 backdrop-blur-[3px]"
          onClick={() => setSelectedDay(null)}
        >
          <div
            className="animate-sheet-up w-full max-w-[480px] rounded-t-[26px] bg-paper p-5 pb-8 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] tracking-[0.14em] tabular-nums text-muted">
                  {viewYear}.{String(monthNum).padStart(2, '0')}.
                  {String(selectedDay).padStart(2, '0')}
                </p>
                <h3 className="text-sm font-bold text-espresso">
                  这一天喝了 {selectedDayDrinks.length} 杯
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDay(null)}
                aria-label="关闭"
                className="rounded-full bg-espresso/[0.06] p-1.5 text-espresso"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3.5 space-y-2">
              {selectedDayDrinks.map((drink) => {
                const meta = CATEGORY_META[drink.category];
                return (
                  <button
                    key={drink.id}
                    type="button"
                    onClick={() => {
                      setSelectedDay(null);
                      onEditDrink(drink);
                    }}
                    className="flex w-full items-center gap-3 rounded-2xl border border-espresso/[0.06] bg-card p-2.5 text-left shadow-sm transition-transform active:scale-[0.98]"
                  >
                    <DrinkPhotoImg
                      photoId={drink.photoId}
                      illustrationKey={drink.illustrationKey}
                      category={drink.category}
                      alt={drink.drinkName}
                      className="h-12 w-12 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-espresso">
                        {drink.drinkName}
                      </p>
                      <p className="truncate text-[11px] text-muted">
                        {drink.brandName || '自制'} · {meta.label}
                      </p>
                    </div>
                    {typeof drink.priceMinor === 'number' && (
                      <span className="shrink-0 text-xs font-medium tabular-nums text-cocoa">
                        {formatPriceMinor(drink.priceMinor, drink.currency)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
