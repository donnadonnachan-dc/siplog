import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowUpDown, Grid3X3, LayoutGrid, List, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { DrinkPhotoImg } from '../components/DrinkPhotoImg';
import { db } from '../db/database';
import { CATEGORY_META, formatPriceMinor } from '../i18n/zhCN';
import type { DrinkCategory, DrinkRecord } from '../types/drink';

type FilterKey = 'all' | DrinkCategory;
type SortMode = 'newest' | 'oldest' | 'price';
type ViewMode = 'grid' | 'wall' | 'list';

interface CollectionPageProps {
  onSelectDrink: (drink: DrinkRecord) => void;
}

function formatDateCN(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${Number(parts[1])}月${Number(parts[2])}日`;
}

export function CollectionPage({ onSelectDrink }: CollectionPageProps) {
  const [filter, setFilter] = useState<FilterKey>('all');
  const [query, setQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('newest');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  const records = useLiveQuery(() => db.records.toArray(), [], []);

  // Live category counts for pills
  const categoryCounts = useMemo(() => {
    const map: Record<FilterKey, number> = {
      all: records.length,
      milk_tea: 0,
      coffee: 0,
      fruit_tea: 0,
      other: 0,
    };
    records.forEach((r) => {
      map[r.category] += 1;
    });
    return map;
  }, [records]);

  const filterOptions: { key: FilterKey; label: string }[] = [
    { key: 'all', label: '全部' },
    { key: 'milk_tea', label: CATEGORY_META.milk_tea.label },
    { key: 'coffee', label: CATEGORY_META.coffee.label },
    { key: 'fruit_tea', label: CATEGORY_META.fruit_tea.label },
    { key: 'other', label: CATEGORY_META.other.label },
  ];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...records]
      .filter((d) => (filter === 'all' ? true : d.category === filter))
      .filter((d) =>
        q
          ? d.drinkName.toLowerCase().includes(q) ||
            (d.brandName ?? '').toLowerCase().includes(q)
          : true
      )
      .sort((a, b) => {
        if (sortMode === 'price') {
          return (b.priceMinor ?? -1) - (a.priceMinor ?? -1);
        }
        if (sortMode === 'oldest') {
          return a.date.localeCompare(b.date) || a.createdAt - b.createdAt;
        }
        return b.date.localeCompare(a.date) || b.createdAt - a.createdAt;
      });
  }, [records, filter, query, sortMode]);

  const groupedByMonth = useMemo(() => {
    if (sortMode === 'price') {
      return [{ monthKey: '价格排序', items: filtered }];
    }
    const groups: { monthKey: string; items: DrinkRecord[] }[] = [];
    for (const item of filtered) {
      const monthKey = item.date.slice(0, 7);
      const last = groups[groups.length - 1];
      if (last && last.monthKey === monthKey) {
        last.items.push(item);
      } else {
        groups.push({ monthKey, items: [item] });
      }
    }
    return groups;
  }, [filtered, sortMode]);

  const cycleSort = () => {
    setSortMode((prev) => (prev === 'newest' ? 'oldest' : prev === 'oldest' ? 'price' : 'newest'));
  };

  const sortLabel =
    sortMode === 'newest' ? '最新优先' : sortMode === 'oldest' ? '最早优先' : '价格优先';

  return (
    <div className="space-y-4 pb-24">
      {/* Zone 1: Overview Header */}
      <header className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-espresso">我的饮品图鉴</h1>
          <p className="mt-1 flex items-baseline gap-1.5 text-xs text-muted">
            <span className="font-display text-3xl leading-none tabular-nums text-cocoa">
              {records.length}
            </span>
            <span>杯收藏</span>
          </p>
          <p className="mt-1 text-xs text-muted">每一杯，都有自己的小故事。</p>
        </div>
        <span className="pt-1 font-display text-sm italic tracking-wide text-cocoa">SipLog</span>
      </header>

      {/* Zone 2: Search + Filter Pills with live counts */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索饮品名称或品牌..."
            className="w-full rounded-full border border-espresso/10 bg-card py-2 pl-9 pr-4 text-xs text-espresso placeholder:text-muted/65 focus:border-cocoa focus:outline-none"
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {filterOptions.map((f) => {
            const active = filter === f.key;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-espresso text-white'
                    : 'bg-transparent text-muted hover:bg-espresso/[0.05]'
                }`}
              >
                <span>{f.label}</span>
                <span
                  className={`text-[11px] tabular-nums ${
                    active ? 'text-white/80' : 'text-muted/80'
                  }`}
                >
                  {categoryCounts[f.key]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Sort & view switcher row */}
        <div className="flex items-center justify-between pt-0.5 text-xs text-muted">
          <span>按月收录</span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={cycleSort}
              className="inline-flex items-center gap-1 font-medium text-espresso/85 active:scale-95"
            >
              <ArrowUpDown className="h-3 w-3" />
              {sortLabel}
            </button>
            <div className="inline-flex items-center rounded-lg border border-espresso/10 bg-card p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="杂志网格"
                className={`rounded-md p-1 transition-colors ${
                  viewMode === 'grid' ? 'bg-espresso/10 text-espresso' : 'text-muted'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('wall')}
                aria-label="照片墙"
                className={`rounded-md p-1 transition-colors ${
                  viewMode === 'wall' ? 'bg-espresso/10 text-espresso' : 'text-muted'
                }`}
              >
                <Grid3X3 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-label="列表视图"
                className={`rounded-md p-1 transition-colors ${
                  viewMode === 'list' ? 'bg-espresso/10 text-espresso' : 'text-muted'
                }`}
              >
                <List className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Zone 3: Friendly Empty State vs Uniform Magazine Grid / Compact List */}
      {records.length === 0 ? (
        <div className="rounded-[22px] border border-dashed border-espresso/15 bg-card p-8 text-center">
          <img
            src="./illustrations/milk_tea.webp"
            alt=""
            className="mx-auto h-20 w-20 rounded-2xl object-cover shadow-sm"
          />
          <p className="mt-3 text-sm font-semibold text-espresso">还没有收录饮品</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            点底部「+」记下第一杯，这里会慢慢排成你的专属饮品图鉴。
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-espresso/15 bg-card/80 p-10 text-center text-xs text-muted">
          没有找到匹配的饮品记录
        </div>
      ) : (
        <div className="space-y-5">
          {groupedByMonth.map(({ monthKey, items }) => (
            <section key={monthKey} className="space-y-2.5">
              {sortMode !== 'price' && (
                <div className="flex items-baseline justify-between border-b border-espresso/[0.08] pb-1">
                  <h2 className="text-xs font-semibold tracking-wider tabular-nums text-espresso/85">
                    {monthKey.replace('-', ' / ')}
                  </h2>
                  <span className="text-[11px] tabular-nums text-muted">
                    {items.length} 杯
                  </span>
                </div>
              )}

              {viewMode === 'grid' ? (
                <div className="grid grid-cols-2 gap-3">
                  {items.map((drink) => {
                    const meta = CATEGORY_META[drink.category];
                    return (
                      <article
                        key={drink.id}
                        onClick={() => onSelectDrink(drink)}
                        className="group cursor-pointer overflow-hidden rounded-2xl bg-card shadow-[0_6px_18px_-14px_rgba(38,32,28,0.16)] transition-transform active:scale-[0.98]"
                      >
                        <div className="overflow-hidden bg-card">
                          <DrinkPhotoImg
                            photoId={drink.photoId}
                            illustrationKey={drink.illustrationKey}
                            category={drink.category}
                            alt={drink.drinkName}
                            className="aspect-square w-full rounded-none object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        </div>
                        <div className="px-3 py-2.5">
                          <h3 className="truncate text-[13px] font-bold text-espresso">
                            {drink.drinkName}
                          </h3>
                          <p className="mt-0.5 truncate text-[11px] text-muted">
                            {drink.brandName || '自制'} · {meta.label}
                          </p>
                          <p className="mt-0.5 text-[11px] tabular-nums text-muted">
                            {formatDateCN(drink.date)}
                          </p>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : viewMode === 'wall' ? (
                <div className="grid grid-cols-3 gap-1.5">
                  {items.map((drink) => (
                    <button
                      key={drink.id}
                      type="button"
                      onClick={() => onSelectDrink(drink)}
                      aria-label={`${drink.drinkName} ${formatDateCN(drink.date)}`}
                      className="group relative overflow-hidden rounded-xl bg-surface active:scale-95"
                    >
                      <DrinkPhotoImg
                        photoId={drink.photoId}
                        illustrationKey={drink.illustrationKey}
                        category={drink.category}
                        alt={drink.drinkName}
                        className="aspect-square w-full rounded-none object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </button>
                  ))}
                </div>
              ) : (
                <div className="divide-y divide-espresso/[0.08] overflow-hidden rounded-2xl border border-espresso/[0.06] bg-card">
                  {items.map((drink) => {
                    const meta = CATEGORY_META[drink.category];
                    return (
                      <article
                        key={drink.id}
                        onClick={() => onSelectDrink(drink)}
                        className="flex cursor-pointer items-center gap-3 p-2.5 transition-colors active:bg-paper"
                      >
                        <DrinkPhotoImg
                          photoId={drink.photoId}
                          illustrationKey={drink.illustrationKey}
                          category={drink.category}
                          alt={drink.drinkName}
                          className="h-14 w-14 shrink-0 rounded-xl object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <h3 className="truncate text-sm font-semibold text-espresso">
                            {drink.drinkName}
                          </h3>
                          <p className="mt-0.5 truncate text-[11px] text-muted">
                            {drink.brandName || '自制'} · {meta.label}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-[11px] tabular-nums text-muted">
                            {formatDateCN(drink.date)}
                          </p>
                          {typeof drink.priceMinor === 'number' && (
                            <p className="mt-0.5 text-[11px] font-medium tabular-nums text-cocoa">
                              {formatPriceMinor(drink.priceMinor, drink.currency)}
                            </p>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
