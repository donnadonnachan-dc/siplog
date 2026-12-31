import { useLiveQuery } from 'dexie-react-hooks';
import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { DrinkCard } from '../components/DrinkCard';
import { db } from '../db/database';
import { APP_TEXT, CATEGORY_META } from '../i18n/zhCN';
import type { DrinkCategory, DrinkRecord } from '../types/drink';

type FilterKey = 'all' | DrinkCategory;
const FILTERS: { key: FilterKey; label: string }[] = [
  { key: 'all', label: APP_TEXT.collection.all },
  { key: 'milk_tea', label: CATEGORY_META.milk_tea.label },
  { key: 'coffee', label: CATEGORY_META.coffee.label },
  { key: 'fruit_tea', label: CATEGORY_META.fruit_tea.label },
  { key: 'other', label: CATEGORY_META.other.label },
];

interface CollectionPageProps {
  onEditDrink: (drink: DrinkRecord) => void;
}

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-');
  return `${y}年${Number(m)}月`;
}

export function CollectionPage({ onEditDrink }: CollectionPageProps) {
  const [filter, setFilter] = useState<FilterKey>('all');
  const [query, setQuery] = useState('');
  const [newestFirst, setNewestFirst] = useState(true);

  const records = useLiveQuery(() => db.records.toArray(), [], []);

  const groupedByMonth = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sorted = [...records]
      .filter((d) => (filter === 'all' ? true : d.category === filter))
      .filter((d) =>
        q
          ? d.drinkName.toLowerCase().includes(q) ||
            (d.brandName ?? '').toLowerCase().includes(q)
          : true
      )
      .sort((a, b) =>
        newestFirst
          ? b.date.localeCompare(a.date) || b.createdAt - a.createdAt
          : a.date.localeCompare(b.date) || a.createdAt - b.createdAt
      );

    const groups: { monthKey: string; items: DrinkRecord[] }[] = [];
    for (const item of sorted) {
      const monthKey = item.date.slice(0, 7);
      const last = groups[groups.length - 1];
      if (last && last.monthKey === monthKey) {
        last.items.push(item);
      } else {
        groups.push({ monthKey, items: [item] });
      }
    }
    return groups;
  }, [records, filter, query, newestFirst]);

  return (
    <div className="space-y-4 pb-24">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-extrabold text-espresso">{APP_TEXT.collection.title}</h1>
        <button
          type="button"
          onClick={() => setNewestFirst((v) => !v)}
          className="rounded-full border border-milk bg-card px-3 py-1 text-xs font-medium text-muted"
        >
          {newestFirst ? APP_TEXT.collection.sortNewest : APP_TEXT.collection.sortOldest}
        </button>
      </header>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={APP_TEXT.collection.searchPlaceholder}
          className="w-full rounded-2xl border border-milk bg-card py-2.5 pl-9 pr-3 text-sm text-espresso placeholder:text-muted/70 focus:border-cocoa focus:outline-none"
        />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((f) => {
          const active = filter === f.key;
          return (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                active ? 'bg-cocoa text-white' : 'border border-milk bg-card text-muted'
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {groupedByMonth.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-latte/60 bg-card/80 p-8 text-center text-xs text-muted">
          没有找到匹配的饮品记录
        </div>
      ) : (
        <div className="space-y-6 pt-1">
          {groupedByMonth.map(({ monthKey, items }) => (
            <section key={monthKey} className="space-y-3">
              <div className="flex items-baseline justify-between px-0.5">
                <h2 className="text-sm font-bold text-espresso">
                  {formatMonthLabel(monthKey)}
                </h2>
                <span className="font-mono text-xs text-muted">{items.length} 杯</span>
              </div>
              <div className="grid grid-cols-2 gap-4 pt-1">
                {items.map((drink) => (
                  <DrinkCard
                    key={drink.id}
                    drink={drink}
                    onClick={() => onEditDrink(drink)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
