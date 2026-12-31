# SipLog V1 技术实现文档（TECH_DESIGN）

## 1. 技术栈

- **框架**：React 18 + TypeScript + Vite 6 + Tailwind CSS 3
- **路由**：`HashRouter`（兼容 GitHub Pages 子路径部署）
- **本地存储**：IndexedDB + Dexie.js（`records` / `brands` / `photos` / `settings` / `meta`）
- **备份**：`JSZip`（完整 ZIP 含 `data.json` 与 `photos/`，**动态懒加载**）
- **海报导出**：`html-to-image`（`2x` PNG，**动态懒加载**）+ Web Share API（`navigator.share` 调起系统分享微信/小红书，桌面端自动降级下载）
- **字体**：`@fontsource/dm-serif-display`（轻量英文衬线 woff2）
- **离线缓存**：PWA `manifest.webmanifest` + `192/512 PNG` 图标 + `public/sw.js`（`siplog-v2`）

## 2. 实际目录结构

```text
siplog/
├── .github/workflows/deploy.yml   # GitHub Pages 自动部署
├── public/
│   ├── icons/                     # 192x192 & 512x512 PNG PWA 图标
│   ├── illustrations/             # 4 张 512x512 WebP 兜底插画（共 ~49 KB）
│   ├── manifest.webmanifest
│   └── sw.js
└── src/
    ├── components/
    │   ├── BottomNav.tsx
    │   ├── DrinkPhotoImg.tsx      # 骨架屏防闪烁 + ObjectURL 自动释放
    │   ├── DrinkPosterModal.tsx   # 单杯收藏卡（懒加载）
    │   ├── RecordModal.tsx        # 表单、照片压缩预览、历史快捷与口味标签（懒加载）
    │   └── cardTemplates.ts       # 可扩展单杯模板注册表
    ├── db/
    │   ├── database.ts            # Dexie schema、单调递增编号、品牌归一化
    │   └── backup.ts              # ZIP 导出 / 校验恢复 / 清空
    ├── i18n/zhCN.ts
    ├── pages/
    │   ├── HomePage.tsx           # 动态问候、最新实拍头图、跨月日历（支持一天多杯）
    │   ├── CollectionPage.tsx     # 搜索筛选、排序、杂志网格 / 照片墙 / 列表
    │   ├── StatisticsPage.tsx     # 按月/按年、月份跳转、6 个月可点击趋势图
    │   ├── PosterPage.tsx         # 月度/年度杂志海报（懒加载）
    │   └── ProfilePage.tsx        # 3 步备份安装引导、ZIP 备份、主题切换
    ├── theme/themes.ts
    ├── types/drink.ts
    └── utils/
        ├── image.ts               # 前端照片压缩（长边 ≤ 1200px）
        └── share.ts               # Web Share API + 下载降级
```

## 3. 性能与打包策略

- 所有兜底插画已从 `.jpg`（共 ~1.78 MB）压缩为 512×512 `.webp`（共 ~49 KB）。
- `PosterPage`、`DrinkPosterModal`、`RecordModal`、`jszip` 与 `html-to-image` 均采用 `lazy()` / 动态 `import()` 拆分，首屏主包保持在 ~330 kB（gzip ~106 kB）。
