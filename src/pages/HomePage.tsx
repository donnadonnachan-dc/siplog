import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DrinkCard } from '../components/DrinkCard';
import { db } from '../db/database';
import { APP_TEXT } from '../i18n/zhCN';
import type { DrinkRecord } from '../types/drink';

interface HomePageProps {
  onAddClick: () => void;
  onEditDrink: (drink: DrinkRecord) => void;
}

export function HomePage({ onAddClick, onEditDrink }: HomePageProps) {
  const records = useLiveQuery(
    () => db.records.orderBy('createdAt').reverse().toArray(),
    [],
    []
  );

  const now = new Date();
  const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const monthRecords = records.filter((r) => r.date.startsWith(monthPrefix));
  const teaCount = monthRecords.filter(
    (r) => r.category === 'milk_tea' || r.category === 'fruit_tea'
  ).length;
  const coffeeCount = monthRecords.filter((r) => r.category === 'coffee').length;
  const brandCount = new Set(monthRecords.map((r) => r.brandId).filter(Boolean)).size;
  const recent = records.slice(0, 4);

  return (
    <div className="space-y-6 pb-24">
      <header className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium tracking-wider text-latte">{APP_TEXT.tagline}</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-espresso">
            {APP_TEXT.brand}
          </h1>
          <p className="mt-1 text-sm text-muted">{APP_TEXT.home.greeting}</p>
        </div>
        <button
          type="button"
          onClick={onAddClick}
          className="inline-flex items-center gap-1 rounded-full border border-milk bg-card px-3.5 py-2 text-xs font-semibold text-cocoa shadow-card active:scale-95"
        >
          <Sparkles className="h-3.5 w-3.5" />
          {APP_TEXT.home.quickAdd}
        </button>
      </header>

      {/* Monthly Overview Card */}
      <section className="relative rounded-3xl border border-milk bg-card p-5 shadow-card">
        <div className="tape-strip" aria-hidden="true" />
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted">
              {APP_TEXT.home.monthSummary} · {now.getFullYear()}年{now.getMonth() + 1}月
            </p>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-mono text-4xl font-extrabold text-cocoa">
                {monthRecords.length}
              </span>
              <span className="text-sm font-medium text-muted">杯</span>
            </div>
          </div>
          <Link
            to="/poster"
            className="rounded-2xl bg-blush/50 px-3.5 py-2 text-xs font-semibold text-espresso transition-transform active:scale-95"
          >
            本月海报 →
          </Link>
        </div>

        <div className="dashed-divider my-4" />

        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          <div>
            <p className="font-mono text-base font-bold text-espresso">{teaCount}</p>
            <p className="text-muted">茶饮</p>
          </div>
          <div>
            <p className="font-mono text-base font-bold text-espresso">{coffeeCount}</p>
            <p className="text-muted">咖啡</p>
          </div>
          <div>
            <p className="font-mono text-base font-bold text-espresso">{brandCount}</p>
            <p className="text-muted">品牌</p>
          </div>
        </div>
      </section>

      {/* Recent Drinks */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold text-espresso">{APP_TEXT.home.recentTitle}</h2>
          {records.length > 0 && (
            <Link
              to="/collection"
              className="inline-flex items-center gap-0.5 text-xs font-medium text-cocoa"
            >
              {APP_TEXT.home.viewAll}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>

        {recent.length === 0 ? (
          <div className="journal-card rounded-3xl border border-dashed border-latte/60 bg-card/90 p-7 text-center">
            <img
              src="./illustrations/milk_tea.jpg"
              alt="手绘奶茶插画"
              className="mx-auto h-24 w-24 rounded-2xl object-cover shadow-sm"
            />
            <p className="mt-3 text-sm font-bold text-espresso">你的收藏册还是空的</p>
            <p className="mt-1 text-xs text-muted">点击下方按钮，记录今天的第一杯饮品吧</p>
            <button
              type="button"
              onClick={onAddClick}
              className="mt-4 rounded-2xl bg-cocoa px-5 py-2.5 text-xs font-bold text-white shadow-float active:scale-95"
            >
              记录第一杯
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3.5">
            {recent.map((drink) => (
              <DrinkCard
                key={drink.id}
                drink={drink}
                compact
                onClick={() => onEditDrink(drink)}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
