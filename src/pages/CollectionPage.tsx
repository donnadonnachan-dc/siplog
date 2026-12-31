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
  onSelectDrink: (drink: DrinkRecord) => void;
}

export function CollectionPage({ onSelectDrink }: CollectionPageProps) {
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
      {/* Editorial magazine header */}
      <header className="flex items-end justify-between">
        <div>
          <p className="font-mono text-[10px] tracking-[0.2em] text-muted">ARCHIVE</p>
          <h1 className="mt-0.5 text-xl font-bold tracking-tight text-espresso">
            {APP_TEXT.collection.title}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setNewestFirst((v) => !v)}
          className="rounded-full border border-espresso/10 bg-card px-3 py-1 text-[11px] font-medium text-muted"
        >
          {newestFirst ? APP_TEXT.collection.sortNewest : APP_TEXT.collection.sortOldest}
        </button>
      </header>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={APP_TEXT.collection.searchPlaceholder}
          className="w-full rounded-full border border-espresso/10 bg-card py-2 pl-9 pr-4 text-xs text-espresso placeholder:text-muted/65 focus:border-cocoa focus:outline-none"
        />
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-0.5">
        {FILTERS.map((f) => {
          const active = filter === f.key;
          return (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-[11px] font-medium transition-colors ${
                active
                  ? 'bg-espresso text-white'
                  : 'border border-espresso/10 bg-card text-muted'
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {groupedByMonth.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-espresso/15 bg-card/80 p-10 text-center text-xs text-muted">
          没有找到匹配的饮品记录
        </div>
      ) : (
        <div className="space-y-6 pt-1">
          {groupedByMonth.map(({ monthKey, items }) => (
            <section key={monthKey} className="space-y-3">
              {/* Magazine issue divider */}
              <div className="flex items-baseline justify-between border-b border-espresso/10 pb-1.5">
                <h2 className="font-mono text-sm font-semibold tracking-wider text-espresso">
                  {monthKey.replace('-', ' / ')}
                </h2>
                <span className="font-mono text-[10px] tracking-widest text-muted">
                  {String(items.length).padStart(2, '0')} CUPS
                </span>
              </div>

              {/* Clean compact 2-col editorial grid; tap opens full magazine poster */}
              <div className="grid grid-cols-2 gap-3">
                {items.map((drink) => (
                  <DrinkCard
                    key={drink.id}
                    drink={drink}
                    onClick={() => onSelectDrink(drink)}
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
