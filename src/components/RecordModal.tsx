import { Camera, ImagePlus, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { deleteDrinkRecord, saveDrinkRecord } from '../db/database';
import { APP_TEXT, CATEGORY_META } from '../i18n/zhCN';
import type { DrinkCategory, DrinkRecord } from '../types/drink';
import { DrinkPhotoImg } from './DrinkPhotoImg';

interface RecordModalProps {
  open: boolean;
  onClose: () => void;
  editingDrink?: DrinkRecord | null;
}

const CATEGORIES: DrinkCategory[] = ['milk_tea', 'coffee', 'fruit_tea', 'other'];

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
  const [note, setNote] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [removeExistingPhoto, setRemoveExistingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setPhotoFile(null);
    setRemoveExistingPhoto(false);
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
      setNote(editingDrink.note ?? '');
    } else {
      setCategory('milk_tea');
      setDrinkName('');
      setBrandName('');
      setDate(todayString());
      setPriceInput('');
      setNote('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editingDrink]);

  if (!open) return null;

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
      setError('请填写饮品名称');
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
        priceInput,
        note,
        photoFile,
        removeExistingPhoto,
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

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-espresso/40 backdrop-blur-[2px]">
      <div className="max-h-[92vh] w-full max-w-[480px] overflow-y-auto rounded-t-3xl bg-paper p-5 pb-8 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-espresso">
            {editingDrink ? '编辑饮品记录' : APP_TEXT.form.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="rounded-full p-1.5 text-muted hover:bg-milk/50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-3.5">
          {/* Photo upload / camera capture */}
          <div>
            <label className="text-xs font-medium text-muted">
              照片（选填，自动压缩保存）
            </label>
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

            {previewUrl || showExistingPhoto ? (
              <div className="relative mt-1.5 overflow-hidden rounded-2xl border border-milk bg-card p-2.5 shadow-card">
                <div className="relative overflow-hidden rounded-xl">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="饮品照片预览"
                      className="h-48 w-full object-cover"
                    />
                  ) : (
                    <DrinkPhotoImg
                      photoId={editingDrink?.photoId}
                      category={category}
                      alt={drinkName || '饮品照片'}
                      className="h-48 w-full rounded-none"
                    />
                  )}
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    aria-label="移除照片"
                    className="absolute right-2 top-2 rounded-full bg-espresso/70 p-1.5 text-white backdrop-blur-sm"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Polaroid poster watermark strip */}
                <div className="mt-2.5 flex items-end justify-between gap-2 px-1">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-espresso">
                      {drinkName.trim() || '未命名饮品'}
                    </p>
                    <p className="truncate text-[11px] text-muted">
                      {brandName.trim() || 'SipLog'}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-[10px] text-muted">{date}</span>
                </div>
                {note.trim() && (
                  <p className="mt-1.5 border-t border-dashed border-milk pt-1.5 px-1 text-[11px] italic text-espresso/80">
                    “{note.trim()}”
                  </p>
                )}
              </div>
            ) : (
              <div className="mt-1.5 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-latte/70 bg-card py-4 text-xs font-medium text-cocoa transition-colors active:bg-milk/30"
                >
                  <Camera className="h-4 w-4" />
                  拍照记录
                </button>
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-latte/70 bg-card py-4 text-xs font-medium text-cocoa transition-colors active:bg-milk/30"
                >
                  <ImagePlus className="h-4 w-4" />
                  上传照片
                </button>
              </div>
            )}
          </div>

          <div>
            <label className="text-xs font-medium text-muted">{APP_TEXT.form.category}</label>
            <div className="mt-1.5 grid grid-cols-4 gap-2">
              {CATEGORIES.map((key) => {
                const meta = CATEGORY_META[key];
                const active = category === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setCategory(key)}
                    className={`flex flex-col items-center gap-1.5 rounded-2xl border p-2 text-xs font-medium transition-all ${
                      active
                        ? 'border-cocoa bg-card text-cocoa shadow-card ring-1 ring-cocoa/20'
                        : 'border-milk/80 bg-card/70 text-muted'
                    }`}
                  >
                    <img
                      src={meta.illustration}
                      alt={meta.label}
                      className="h-11 w-11 rounded-xl object-cover"
                    />
                    <span>{meta.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted">{APP_TEXT.form.drinkName}</label>
              <input
                type="text"
                value={drinkName}
                onChange={(e) => setDrinkName(e.target.value)}
                placeholder={APP_TEXT.form.drinkNamePlaceholder}
                className="mt-1 w-full rounded-xl border border-milk bg-card px-3 py-2 text-sm text-espresso placeholder:text-muted/60 focus:border-cocoa focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted">{APP_TEXT.form.brand}</label>
              <input
                type="text"
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                placeholder={APP_TEXT.form.brandPlaceholder}
                className="mt-1 w-full rounded-xl border border-milk bg-card px-3 py-2 text-sm text-espresso placeholder:text-muted/60 focus:border-cocoa focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted">{APP_TEXT.form.date}</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-milk bg-card px-3 py-2 text-sm text-espresso focus:border-cocoa focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted">{APP_TEXT.form.price}</label>
              <input
                type="number"
                step="0.01"
                value={priceInput}
                onChange={(e) => setPriceInput(e.target.value)}
                placeholder={APP_TEXT.form.pricePlaceholder}
                className="mt-1 w-full rounded-xl border border-milk bg-card px-3 py-2 text-sm text-espresso placeholder:text-muted/60 focus:border-cocoa focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-muted">{APP_TEXT.form.note}</label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={APP_TEXT.form.notePlaceholder}
              className="mt-1 w-full resize-none rounded-xl border border-milk bg-card px-3 py-2 text-sm text-espresso placeholder:text-muted/60 focus:border-cocoa focus:outline-none"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-600">{error}</p>
          )}

          <div className="flex gap-2.5 pt-1">
            {editingDrink && (
              <button
                type="button"
                onClick={handleDelete}
                aria-label="删除记录"
                className="flex items-center justify-center rounded-2xl border border-red-200 bg-card px-4 text-red-600 active:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="flex-1 rounded-2xl bg-cocoa py-3 text-sm font-bold text-white shadow-float transition-transform active:scale-[0.99] disabled:opacity-60"
            >
              {saving ? '保存中...' : editingDrink ? '保存修改' : APP_TEXT.form.save}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
