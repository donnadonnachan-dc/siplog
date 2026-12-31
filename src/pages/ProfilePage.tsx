import { useLiveQuery } from 'dexie-react-hooks';
import {
  Check,
  ChevronRight,
  Download,
  Image as ImageIcon,
  Palette,
  ShieldAlert,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import { clearAllData, exportBackupZip, importBackupZip } from '../db/backup';
import { db } from '../db/database';
import { APP_TEXT } from '../i18n/zhCN';
import { applyTheme, getSavedTheme, THEMES, type ThemeId } from '../theme/themes';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function ProfilePage() {
  const [theme, setTheme] = useState<ThemeId>(() => getSavedTheme());
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installTip, setInstallTip] = useState<string | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsStandalone(standalone);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  const handleInstallClick = async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      const res = await installPrompt.userChoice;
      if (res.outcome === 'accepted') {
        setInstallTip('已添加到主屏幕');
        setInstallPrompt(null);
      }
      return;
    }
    setInstallTip(
      'iPhone 请点 Safari 底部分享按钮 →「添加到主屏幕」；安卓请点浏览器菜单 →「添加到主屏幕」。如已有记录，建议先导出 ZIP 备份再导入桌面图标中。'
    );
  };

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
      return `当前共 ${totalRecords} 杯 · 尚未备份，数据保存在本机浏览器`;
    }
    const dateStr = new Date(meta.lastBackupAt).toLocaleDateString('zh-CN');
    const since = meta.recordsSinceBackup ?? 0;
    return since > 0
      ? `上次备份：${dateStr} · 之后新增 ${since} 杯`
      : `上次备份：${dateStr} · 当前数据已备份`;
  })();

  return (
    <div className="space-y-4 pb-24">
      <header>
        <p className="font-mono text-[10px] tracking-[0.2em] text-muted">PROFILE</p>
        <h1 className="mt-0.5 text-xl font-bold tracking-tight text-espresso">
          {APP_TEXT.profile.title}
        </h1>
      </header>

      {/* Poster Entry */}
      <Link
        to="/poster"
        className="flex items-center justify-between rounded-[22px] border border-espresso/[0.06] bg-[#FAF2EA] p-4 shadow-[0_6px_18px_-14px_rgba(81,66,55,0.16)] transition-transform active:scale-[0.99]"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-card text-espresso shadow-sm">
            <ImageIcon className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-semibold text-espresso">{APP_TEXT.profile.posterEntry}</p>
            <p className="text-[11px] text-muted">{APP_TEXT.profile.posterDesc}</p>
          </div>
        </div>
        <ChevronRight className="h-4 w-4 text-muted" />
      </Link>

      {/* Install PWA to Home Screen */}
      {!isStandalone && (
        <section className="rounded-[22px] border border-espresso/[0.06] bg-card p-4 shadow-[0_8px_24px_-16px_rgba(81,66,55,0.16)]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FAF2EA] text-espresso">
                <Smartphone className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-espresso">安装到桌面</p>
                <p className="text-[11px] text-muted">全屏体验像原生 App，离线也能打开</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleInstallClick}
              className="shrink-0 rounded-full bg-espresso px-3.5 py-1.5 text-[11px] font-medium text-white active:scale-95"
            >
              添加
            </button>
          </div>
          {installTip && (
            <p className="mt-2.5 rounded-xl bg-[#FAF2EA] px-3 py-2 text-[11px] leading-relaxed text-espresso/85">
              {installTip}
            </p>
          )}
        </section>
      )}

      {/* Local Data Backup */}
      <section className="rounded-[22px] border border-espresso/[0.06] bg-card p-4 shadow-[0_8px_24px_-16px_rgba(81,66,55,0.16)]">
        <h2 className="text-xs font-semibold tracking-wide text-espresso">
          {APP_TEXT.profile.backupTitle}
        </h2>
        <p className="mt-2 rounded-xl bg-[#FAF2EA] px-3 py-2 text-[11px] text-espresso/80">
          {backupBannerText}
        </p>

        {statusMsg && (
          <p className="mt-2 rounded-xl bg-matcha/30 px-3 py-2 text-[11px] font-medium text-espresso">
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
            className="flex w-full items-center gap-2.5 rounded-full border border-espresso/10 bg-paper/60 px-4 py-2.5 text-xs font-medium text-espresso active:bg-paper disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5 text-cocoa" />
            {APP_TEXT.profile.exportZip}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => importInputRef.current?.click()}
            className="flex w-full items-center gap-2.5 rounded-full border border-espresso/10 bg-paper/60 px-4 py-2.5 text-xs font-medium text-espresso active:bg-paper disabled:opacity-60"
          >
            <Upload className="h-3.5 w-3.5 text-cocoa" />
            {APP_TEXT.profile.importZip}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleClear}
            className="flex w-full items-center gap-2.5 rounded-full border border-red-200/70 px-4 py-2.5 text-xs font-medium text-red-600 active:bg-red-50 disabled:opacity-60"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {APP_TEXT.profile.clearAll}
          </button>
        </div>
      </section>

      {/* Theme Switcher */}
      <section className="rounded-[22px] border border-espresso/[0.06] bg-card p-4 shadow-[0_8px_24px_-16px_rgba(81,66,55,0.16)]">
        <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-espresso">
          <Palette className="h-3.5 w-3.5 text-cocoa" />
          视觉主题
        </div>
        <div className="mt-3 space-y-2">
          {THEMES.map((t) => {
            const active = theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => handleSelectTheme(t.id)}
                className={`flex w-full items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left transition-all ${
                  active
                    ? 'border-espresso/40 bg-[#FAF2EA]'
                    : 'border-espresso/[0.06] bg-card hover:bg-paper/60'
                }`}
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-espresso">{t.name}</span>
                    {active && <Check className="h-3 w-3 text-espresso" />}
                  </div>
                  <p className="text-[10px] text-muted">{t.desc}</p>
                </div>
                <div className="flex items-center gap-1">
                  {t.swatches.map((hex) => (
                    <span
                      key={hex}
                      className="h-3.5 w-3.5 rounded-full border border-black/10"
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
      <section className="rounded-[22px] border border-espresso/[0.06] bg-card p-4 shadow-[0_8px_24px_-16px_rgba(81,66,55,0.16)]">
        <h2 className="text-xs font-semibold tracking-wide text-espresso">
          {APP_TEXT.profile.settingsTitle}
        </h2>
        <div className="mt-2 divide-y divide-espresso/[0.06] text-xs">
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
      <section className="rounded-[22px] border border-espresso/[0.06] bg-card p-4 shadow-[0_8px_24px_-16px_rgba(81,66,55,0.16)]">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-espresso">
          <ShieldAlert className="h-3.5 w-3.5 text-cocoa" />
          {APP_TEXT.profile.iosTipTitle}
        </div>
        <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
          {APP_TEXT.profile.iosTipDesc}
        </p>
        <div className="my-2.5 border-t border-espresso/[0.08]" />
        <p className="text-[11px] leading-relaxed text-muted">{APP_TEXT.profile.privacyNote}</p>
      </section>
    </div>
  );
}
