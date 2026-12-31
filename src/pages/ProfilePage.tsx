import { useLiveQuery } from 'dexie-react-hooks';
import { Check, Download, Image as ImageIcon, Palette, ShieldAlert, Trash2, Upload } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import { clearAllData, exportBackupZip, importBackupZip } from '../db/backup';
import { db } from '../db/database';
import { APP_TEXT } from '../i18n/zhCN';
import { applyTheme, getSavedTheme, THEMES, type ThemeId } from '../theme/themes';

export function ProfilePage() {
  const [theme, setTheme] = useState<ThemeId>(() => getSavedTheme());
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  const meta = useLiveQuery(() => db.meta.get('default'));
  const totalRecords = useLiveQuery(() => db.records.count(), [], 0);

  const handleSelectTheme = (id: ThemeId) => {
    setTheme(id);
    applyTheme(id);
  };

  const handleExport = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await exportBackupZip();
      setStatusMsg(`已导出备份：${res.recordCount} 条记录、${res.photoCount} 张照片`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : '导出失败，请重试');
    } finally {
      setBusy(false);
    }
  };

  const handleImportChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await importBackupZip(file);
      setStatusMsg(`恢复成功：导入 ${res.recordCount} 条记录、${res.photoCount} 张照片`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : '导入失败，请检查文件格式');
    } finally {
      setBusy(false);
    }
  };

  const handleClear = async () => {
    const first = window.confirm('确定要清空所有饮品记录和照片吗？此操作无法撤销。');
    if (!first) return;
    const second = window.confirm('再次确认：清空后如无 ZIP 备份，数据将永久丢失。继续吗？');
    if (!second) return;
    setBusy(true);
    try {
      await clearAllData();
      setStatusMsg('已清空所有本地数据');
    } finally {
      setBusy(false);
    }
  };

  const backupBannerText = (() => {
    if (!meta?.lastBackupAt) {
      return `当前共 ${totalRecords} 杯 · 尚未备份，数据保存在当前浏览器中`;
    }
    const dateStr = new Date(meta.lastBackupAt).toLocaleDateString('zh-CN');
    const since = meta.recordsSinceBackup ?? 0;
    return since > 0
      ? `上次备份：${dateStr} · 之后新增 ${since} 杯`
      : `上次备份：${dateStr} · 当前数据已备份`;
  })();

  return (
    <div className="space-y-5 pb-24">
      <header>
        <h1 className="text-xl font-extrabold text-espresso">{APP_TEXT.profile.title}</h1>
      </header>

      {/* Poster Entry */}
      <Link
        to="/poster"
        className="journal-card flex items-center justify-between rounded-2xl border border-milk bg-blush/35 p-4 active:scale-[0.99]"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-card text-cocoa shadow-sm">
            <ImageIcon className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-espresso">{APP_TEXT.profile.posterEntry}</p>
            <p className="text-xs text-muted">{APP_TEXT.profile.posterDesc}</p>
          </div>
        </div>
        <span className="text-sm text-cocoa">→</span>
      </Link>

      {/* Local Data Backup */}
      <section className="journal-card rounded-2xl border border-milk bg-card p-4">
        <h2 className="text-sm font-bold text-espresso">{APP_TEXT.profile.backupTitle}</h2>
        <p className="mt-1 rounded-xl bg-citrus/25 px-3 py-2 text-xs text-espresso/80">
          {backupBannerText}
        </p>

        {statusMsg && (
          <p className="mt-2 rounded-xl bg-matcha/35 px-3 py-2 text-xs font-medium text-espresso">
            {statusMsg}
          </p>
        )}

        <input
          ref={importInputRef}
          type="file"
          accept=".zip,application/zip"
          onChange={handleImportChange}
          className="hidden"
        />

        <div className="mt-3 space-y-2">
          <button
            type="button"
            disabled={busy}
            onClick={handleExport}
            className="flex w-full items-center gap-2.5 rounded-xl border border-milk px-3.5 py-2.5 text-sm font-medium text-espresso active:bg-paper disabled:opacity-60"
          >
            <Download className="h-4 w-4 text-cocoa" />
            {APP_TEXT.profile.exportZip}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => importInputRef.current?.click()}
            className="flex w-full items-center gap-2.5 rounded-xl border border-milk px-3.5 py-2.5 text-sm font-medium text-espresso active:bg-paper disabled:opacity-60"
          >
            <Upload className="h-4 w-4 text-cocoa" />
            {APP_TEXT.profile.importZip}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleClear}
            className="flex w-full items-center gap-2.5 rounded-xl border border-red-200/70 px-3.5 py-2.5 text-sm font-medium text-red-600 active:bg-red-50 disabled:opacity-60"
          >
            <Trash2 className="h-4 w-4" />
            {APP_TEXT.profile.clearAll}
          </button>
        </div>
      </section>

      {/* Theme Switcher */}
      <section className="journal-card rounded-2xl border border-milk bg-card p-4">
        <div className="flex items-center gap-2 text-sm font-bold text-espresso">
          <Palette className="h-4 w-4 text-cocoa" />
          视觉主题（5 套可切换）
        </div>
        <div className="mt-3 space-y-2">
          {THEMES.map((t) => {
            const active = theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => handleSelectTheme(t.id)}
                className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left transition-all ${
                  active
                    ? 'border-cocoa bg-paper ring-1 ring-cocoa/20'
                    : 'border-milk/80 bg-card hover:bg-paper/60'
                }`}
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-semibold text-espresso">{t.name}</span>
                    {active && <Check className="h-3.5 w-3.5 text-cocoa" />}
                  </div>
                  <p className="text-[11px] text-muted">{t.desc}</p>
                </div>
                <div className="flex items-center gap-1">
                  {t.swatches.map((hex) => (
                    <span
                      key={hex}
                      className="h-4 w-4 rounded-full border border-black/10"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Settings */}
      <section className="journal-card rounded-2xl border border-milk bg-card p-4">
        <h2 className="text-sm font-bold text-espresso">{APP_TEXT.profile.settingsTitle}</h2>
        <div className="mt-3 divide-y divide-milk/60 text-sm">
          <div className="flex items-center justify-between py-2.5">
            <span className="text-muted">{APP_TEXT.profile.currency}</span>
            <span className="font-mono font-medium text-espresso">CNY (¥)</span>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <span className="text-muted">{APP_TEXT.profile.language}</span>
            <span className="font-medium text-espresso">简体中文</span>
          </div>
        </div>
      </section>

      {/* iOS & Privacy Tip */}
      <section className="journal-card rounded-2xl border border-milk bg-card p-4">
        <div className="flex items-center gap-2 text-sm font-bold text-espresso">
          <ShieldAlert className="h-4 w-4 text-cocoa" />
          {APP_TEXT.profile.iosTipTitle}
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-muted">{APP_TEXT.profile.iosTipDesc}</p>
        <div className="dashed-divider my-3" />
        <p className="text-[11px] leading-relaxed text-muted">{APP_TEXT.profile.privacyNote}</p>
      </section>
    </div>
  );
}
