import { useLiveQuery } from 'dexie-react-hooks';
import { Camera, ImagePlus, Palette, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import { db, deleteDrinkRecord, saveDrinkRecord } from '../db/database';
import { APP_TEXT, CATEGORY_META, ILLUSTRATIONS } from '../i18n/zhCN';
import type { DrinkCategory, DrinkRecord } from '../types/drink';
import { DrinkPhotoImg } from './DrinkPhotoImg';

interface RecordModalProps {
  open: boolean;
  onClose: () => void;
  editingDrink?: DrinkRecord | null;
}

const CATEGORIES: DrinkCategory[] = ['milk_tea', 'coffee', 'fruit_tea', 'other'];
const PRESET_TAGS = ['少糖', '三分糖', '不另加糖', '去冰', '少冰', '温热', '加珍珠', '换燕麦奶'];

function todayString(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function RecordModal({ open, onClose, editingDrink = null }: RecordModalProps) {
  const [category, setCategory] = useState<DrinkCategory>('milk_tea');
  const [drinkName, setDrinkName] = useState('');
  const [brandName, setBrandName] = useState('');
  const [date, setDate] = useState(todayString());
  const [priceInput, setPriceInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [customTagInput, setCustomTagInput] = useState('');
  const [note, setNote] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [removeExistingPhoto, setRemoveExistingPhoto] = useState(false);
  const [illustrationKey, setIllustrationKey] = useState<string | undefined>(undefined);
  const [showPicker, setShowPicker] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  // Pull historical records for recent brands, drinks, and custom tags
  const historyRecords = useLiveQuery(
    () => db.records.orderBy('createdAt').reverse().toArray(),
    [],
    []
  );

  const recentBrands = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const r of historyRecords) {
      const b = r.brandName?.trim();
      if (!b) continue;
      const norm = b.toLowerCase();
      if (!seen.has(norm)) {
        seen.add(norm);
        list.push(b);
        if (list.length >= 6) break;
      }
    }
    return list;
  }, [historyRecords]);

  const recentDrinks = useMemo(() => {
    const targetBrand = brandName.trim().toLowerCase();
    const seen = new Set<string>();
    const prioritized: { name: string; brand?: string; category: DrinkCategory }[] = [];

    const pushUnique = (r: DrinkRecord) => {
      const dn = r.drinkName.trim();
      if (!dn) return;
      const key = dn.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        prioritized.push({ name: dn, brand: r.brandName, category: r.category });
      }
    };

    if (targetBrand) {
      for (const r of historyRecords) {
        if ((r.brandName ?? '').trim().toLowerCase() === targetBrand) {
          pushUnique(r);
          if (prioritized.length >= 5) break;
        }
      }
    }
    for (const r of historyRecords) {
      if (prioritized.length >= 5) break;
      pushUnique(r);
    }
    return prioritized;
  }, [historyRecords, brandName]);

  const availableTags = useMemo(() => {
    const set = new Set<string>(PRESET_TAGS);
    for (const r of historyRecords) {
      for (const t of r.tags ?? []) {
        if (t.trim()) set.add(t.trim());
        if (set.size >= 14) break;
      }
      if (set.size >= 14) break;
    }
    for (const t of tags) {
      if (t.trim()) set.add(t.trim());
    }
    return [...set];
  }, [historyRecords, tags]);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setPhotoFile(null);
    setRemoveExistingPhoto(false);
    setCustomTagInput('');
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }

    if (editingDrink) {
      setCategory(editingDrink.category);
      setDrinkName(editingDrink.drinkName);
      setBrandName(editingDrink.brandName ?? '');
      setDate(editingDrink.date);
      setPriceInput(
        typeof editingDrink.priceMinor === 'number'
          ? (editingDrink.priceMinor / 100).toFixed(2)
          : ''
      );
      setTags(editingDrink.tags ?? []);
      setNote(editingDrink.note ?? '');
      setIllustrationKey(editingDrink.illustrationKey);
      setShowPicker(false);
    } else {
      setCategory('milk_tea');
      setDrinkName('');
      setBrandName('');
      setDate(todayString());
      setPriceInput('');
      setTags([]);
      setNote('');
      setIllustrationKey(undefined);
      setShowPicker(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editingDrink]);

  if (!open) return null;

  const toggleTag = (tag: string) => {
    setTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  const handleAddCustomTag = () => {
    const cleaned = customTagInput.trim();
    if (!cleaned) return;
    if (!tags.includes(cleaned)) {
      setTags((prev) => [...prev, cleaned]);
    }
    setCustomTagInput('');
  };

  const handleTagKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddCustomTag();
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPhotoFile(file);
    setRemoveExistingPhoto(false);
    setPreviewUrl(URL.createObjectURL(file));
    e.target.value = '';
  };

  const handleRemovePhoto = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setPhotoFile(null);
    if (editingDrink?.photoId) {
      setRemoveExistingPhoto(true);
    }
  };

  const handleSave = async () => {
    if (!drinkName.trim()) {
      setError('请先写下饮品名称');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await saveDrinkRecord({
        id: editingDrink?.id,
        date,
        category,
        drinkName,
        brandName,
        tags,
        priceInput,
        note,
        photoFile,
        removeExistingPhoto,
        illustrationKey,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存失败，请重试');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editingDrink) return;
    const ok = window.confirm(`确定要删除「${editingDrink.drinkName}」吗？`);
    if (!ok) return;
    await deleteDrinkRecord(editingDrink.id);
    onClose();
  };

  const showExistingPhoto = Boolean(editingDrink?.photoId && !removeExistingPhoto && !previewUrl);
  const hasPhoto = Boolean(previewUrl || showExistingPhoto);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-espresso/45 backdrop-blur-[3px]">
      <div className="animate-sheet-up flex max-h-[94vh] w-full max-w-[480px] flex-col overflow-hidden rounded-t-[28px] bg-paper shadow-2xl">
        {/* Native-app-style sheet grabber & minimal header */}
        <div className="shrink-0 px-5 pt-2.5">
          <div className="mx-auto h-1 w-9 rounded-full bg-espresso/15" />
          <div className="mt-3 flex items-center justify-between pb-2">
            <div>
              <p className="text-[11px] font-medium tracking-[0.18em] text-muted">
                {editingDrink ? 'EDIT ENTRY' : 'NEW ENTRY'}
              </p>
              <h2 className="text-base font-semibold tracking-wide text-espresso">
                {editingDrink ? '编辑这一杯' : '记录这一杯'}
              </h2>
            </div>
            <div className="flex items-center gap-1.5">
              {editingDrink && (
                <button
                  type="button"
                  onClick={handleDelete}
                  aria-label="删除记录"
                  className="rounded-full p-2 text-muted transition-colors hover:bg-red-50 hover:text-red-500"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="关闭"
                className="rounded-full bg-espresso/[0.06] p-2 text-espresso/80 transition-colors hover:bg-espresso/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable editorial content */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 pb-6 pt-2">
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileChange}
            className="hidden"
          />
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          {/* Magazine Photo / Polaroid Poster Preview */}
          {hasPhoto ? (
            <div className="overflow-hidden rounded-2xl border border-espresso/[0.08] bg-card p-2.5 shadow-[0_10px_28px_-16px_rgba(81,66,55,0.28)]">
              <div className="relative overflow-hidden rounded-xl">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="饮品照片预览"
                    className="aspect-[4/3] w-full object-cover"
                  />
                ) : (
                  <DrinkPhotoImg
                    photoId={editingDrink?.photoId}
                    category={category}
                    alt={drinkName || '饮品照片'}
                    className="aspect-[4/3] w-full rounded-none object-cover"
                  />
                )}
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  aria-label="移除照片"
                  className="absolute right-2.5 top-2.5 rounded-full bg-espresso/60 p-1.5 text-white backdrop-blur-sm"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mt-2.5 flex items-baseline justify-between gap-2 px-1">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-espresso">
                    {drinkName.trim() || '未命名饮品'}
                  </p>
                  <p className="truncate text-[11px] text-muted">
                    {brandName.trim() || 'SipLog'}
                    {tags.length > 0 ? ` · ${tags.join(' / ')}` : ''}
                  </p>
                </div>
                <span className="shrink-0 text-[11px] tracking-wider tabular-nums text-muted">
                  {date}
                </span>
              </div>
              {note.trim() && (
                <p className="mt-2 border-t border-espresso/[0.08] px-1 pt-2 text-xs leading-relaxed text-espresso/85">
                  “{note.trim()}”
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-3 rounded-2xl border border-espresso/[0.08] bg-card p-3.5">
              <div className="flex items-center gap-3">
                <img
                  src={
                    (illustrationKey &&
                      ILLUSTRATIONS.find((i) => i.key === illustrationKey)?.src) ||
                    CATEGORY_META[category].illustration
                  }
                  alt={CATEGORY_META[category].label}
                  className="h-20 w-20 shrink-0 rounded-xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-espresso">添一张实拍图，或挑一张手绘</p>
                  <p className="mt-0.5 text-[11px] text-muted">不选也会自动使用分类插画</p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="inline-flex items-center gap-1 rounded-full bg-espresso px-2.5 py-1.5 text-[11px] font-medium text-white active:scale-95"
                    >
                      <Camera className="h-3 w-3" />
                      拍照
                    </button>
                    <button
                      type="button"
                      onClick={() => galleryInputRef.current?.click()}
                      className="inline-flex items-center gap-1 rounded-full border border-espresso/15 bg-paper px-2.5 py-1.5 text-[11px] font-medium text-espresso active:scale-95"
                    >
                      <ImagePlus className="h-3 w-3" />
                      相册
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowPicker((v) => !v)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-medium active:scale-95 ${
                        showPicker
                          ? 'bg-cocoa text-white'
                          : 'border border-espresso/15 bg-paper text-espresso'
                      }`}
                    >
                      <Palette className="h-3 w-3" />
                      手绘
                    </button>
                  </div>
                </div>
              </div>

              {showPicker && (
                <div className="grid grid-cols-4 gap-2 border-t border-espresso/[0.08] pt-3">
                  {ILLUSTRATIONS.map((item) => {
                    const active = illustrationKey === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => {
                          setIllustrationKey(item.key);
                          setShowPicker(false);
                        }}
                        className={`flex flex-col items-center gap-1 rounded-xl p-1 transition-all active:scale-95 ${
                          active ? 'bg-surface ring-1 ring-cocoa' : 'hover:bg-paper'
                        }`}
                      >
                        <img
                          src={item.src}
                          alt={item.label}
                          className="aspect-square w-full rounded-lg object-cover"
                        />
                        <span className="truncate text-[10px] text-muted">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Sleek category pills */}
          <div>
            <p className="text-[11px] font-medium tracking-wider text-muted">分类</p>
            <div className="mt-1.5 flex gap-2 overflow-x-auto pb-0.5">
              {CATEGORIES.map((key) => {
                const meta = CATEGORY_META[key];
                const active = category === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setCategory(key)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                      active
                        ? 'bg-espresso text-white shadow-sm'
                        : 'border border-espresso/10 bg-card text-muted'
                    }`}
                  >
                    <img
                      src={meta.illustration}
                      alt=""
                      className="h-4 w-4 rounded-full object-cover"
                    />
                    {meta.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Editorial underline inputs + Brand/Drink history quick picks */}
          <div className="space-y-3.5 rounded-2xl border border-espresso/[0.07] bg-card px-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <label className="block border-b border-espresso/12 pb-1.5 focus-within:border-cocoa">
                <span className="text-[11px] tracking-wider text-muted">饮品名称 *</span>
                <input
                  type="text"
                  value={drinkName}
                  onChange={(e) => setDrinkName(e.target.value)}
                  placeholder="生椰拿铁"
                  className="mt-1 w-full bg-transparent text-sm font-medium text-espresso placeholder:text-muted/45 focus:outline-none"
                />
              </label>
              <label className="block border-b border-espresso/12 pb-1.5 focus-within:border-cocoa">
                <span className="text-[11px] tracking-wider text-muted">品牌</span>
                <input
                  type="text"
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="瑞幸咖啡"
                  className="mt-1 w-full bg-transparent text-sm font-medium text-espresso placeholder:text-muted/45 focus:outline-none"
                />
              </label>
            </div>

            {/* Historical brand & drink quick-select chips */}
            {(recentBrands.length > 0 || recentDrinks.length > 0) && (
              <div className="space-y-2 pt-0.5">
                {recentBrands.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-muted">常喝品牌：</span>
                    {recentBrands.map((b) => {
                      const active = brandName.trim().toLowerCase() === b.toLowerCase();
                      return (
                        <button
                          key={b}
                          type="button"
                          onClick={() => setBrandName(b)}
                          className={`rounded-full px-2.5 py-0.5 text-[11px] transition-colors ${
                            active
                              ? 'bg-espresso text-white'
                              : 'bg-surface text-espresso/85 hover:bg-milk/50'
                          }`}
                        >
                          {b}
                        </button>
                      );
                    })}
                  </div>
                )}
                {recentDrinks.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-muted">历史饮品：</span>
                    {recentDrinks.map((d) => {
                      const active = drinkName.trim().toLowerCase() === d.name.toLowerCase();
                      return (
                        <button
                          key={d.name}
                          type="button"
                          onClick={() => {
                            setDrinkName(d.name);
                            if (!brandName.trim() && d.brand) setBrandName(d.brand);
                            setCategory(d.category);
                          }}
                          className={`rounded-full px-2.5 py-0.5 text-[11px] transition-colors ${
                            active
                              ? 'bg-espresso text-white'
                              : 'bg-surface text-espresso/85 hover:bg-milk/50'
                          }`}
                        >
                          {d.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <label className="block border-b border-espresso/12 pb-1.5 focus-within:border-cocoa">
                <span className="text-[11px] tracking-wider text-muted">饮用日期</span>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="mt-1 w-full bg-transparent text-xs tabular-nums text-espresso focus:outline-none"
                />
              </label>
              <label className="block border-b border-espresso/12 pb-1.5 focus-within:border-cocoa">
                <span className="text-[11px] tracking-wider text-muted">价格（选填）</span>
                <input
                  type="number"
                  step="0.01"
                  value={priceInput}
                  onChange={(e) => setPriceInput(e.target.value)}
                  placeholder="0.00"
                  className="mt-1 w-full bg-transparent text-sm tabular-nums text-espresso placeholder:text-muted/45 focus:outline-none"
                />
              </label>
            </div>

            {/* Taste Tags (multi-select + custom tag) */}
            <div>
              <span className="text-[11px] tracking-wider text-muted">口味标签（可多选）</span>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {availableTags.map((tag) => {
                  const active = tags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        active
                          ? 'bg-espresso text-white'
                          : 'border border-espresso/10 bg-paper/70 text-muted'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
              <div className="mt-2 flex items-center gap-1.5">
                <input
                  type="text"
                  value={customTagInput}
                  onChange={(e) => setCustomTagInput(e.target.value)}
                  onKeyDown={handleTagKeyDown}
                  placeholder="自定义标签，如：微冰 / 大杯"
                  className="flex-1 rounded-full border border-espresso/10 bg-paper/60 px-3 py-1 text-xs text-espresso placeholder:text-muted/55 focus:border-cocoa focus:outline-none"
                />
                {customTagInput.trim() && (
                  <button
                    type="button"
                    onClick={handleAddCustomTag}
                    className="inline-flex items-center gap-0.5 rounded-full bg-espresso px-2.5 py-1 text-[11px] font-medium text-white active:scale-95"
                  >
                    <Plus className="h-3 w-3" />
                    添加
                  </button>
                )}
              </div>
            </div>

            <label className="block border-t border-espresso/[0.08] pt-3">
              <span className="text-[11px] tracking-wider text-muted">{APP_TEXT.form.note}</span>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="记下此刻的味道或心情..."
                className="mt-1.5 w-full resize-none bg-transparent text-sm leading-relaxed text-espresso placeholder:text-muted/45 focus:outline-none"
              />
            </label>
          </div>

          {error && (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-600">{error}</p>
          )}
        </div>

        {/* Sticky bottom primary action */}
        <div className="shrink-0 border-t border-espresso/[0.06] bg-paper/95 px-5 pb-6 pt-3 backdrop-blur-md safe-bottom">
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="w-full rounded-full bg-espresso py-3.5 text-sm font-medium tracking-wide text-white shadow-[0_8px_20px_-8px_rgba(81,66,55,0.45)] transition-transform active:scale-[0.98] disabled:opacity-60"
          >
            {saving ? '正在收录...' : editingDrink ? '保存修改' : '收录这一杯'}
          </button>
        </div>
      </div>
    </div>
  );
}
