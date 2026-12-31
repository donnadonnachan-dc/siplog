# SipLog V1 技术开发方案（TECH_DESIGN）

## 1. 技术选型

| 层级 | 技术 | 说明 |
| --- | --- | --- |
| 前端框架 | React + TypeScript | 页面、交互、类型安全 |
| 构建工具 | Vite | 开发与静态打包 |
| 样式方案 | Tailwind CSS | 响应式与设计 Token |
| 本地数据库 | IndexedDB + Dexie.js | 存储记录、品牌、照片 Blob 与设置 |
| 图标 | Lucide React | 统一轻量图标 |
| 备份打包 | JSZip | 导出/导入完整 ZIP 备份（含照片） |
| 海报导出 | 优先验证 `html-to-image` 或原生 Canvas 2D | 重点兼容 iOS Safari 与清晰度 |
| 静态托管 | GitHub Pages（或 Cloudflare Pages / Vercel） | 无需自有后端服务器 |

> **为什么使用 IndexedDB 而不是 localStorage？**  
> 饮品记录可能积累数百条且包含照片 `Blob`，IndexedDB 支持大容量、二进制存储与异步读写，比 `localStorage` 更适合本项目。

---

## 2. 系统架构

第一版无后端服务器，数据完全隔离在各用户自己的浏览器中：

```text
用户浏览器（手机 / 平板 / 电脑）
  └── SipLog 前端应用（React SPA + PWA）
        ├── 饮品记录 / 收藏图鉴 / 数据统计 / 海报生成
        ├── IndexedDB（Dexie.js）：记录、品牌、照片 Blob、设置与元数据
        └── 导出 / 导入：用户自主保存的 ZIP 备份文件（data.json + photos/）
```

---

## 3. 数据结构设计

### 3.1 饮品分类枚举

使用固定英文键，避免统计与国际化耦合中文文案：

```ts
export type DrinkCategory = 'milk_tea' | 'coffee' | 'fruit_tea' | 'other';
```

### 3.2 DrinkRecord（饮品记录）

```ts
export interface DrinkRecord {
  id: string;
  collectionNo: number;      // 创建时从 meta.nextCollectionNo 分配，删除不重排不复用
  date: string;              // YYYY-MM-DD（饮用日期，与 createdAt 分离便于补录）
  category: DrinkCategory;
  brandId?: string;          // 关联 Brand.id，用于统一统计
  brandName?: string;        // 冗余展示名称
  shopName?: string;
  drinkName: string;
  tags: string[];
  priceMinor?: number;       // 可选，整数最小货币单位（如分），避免浮点精度误差
  currency?: string;         // 可选，记录创建时的货币代码（默认 CNY）
  photoId?: string;          // 关联 DrinkPhoto.id
  illustrationKey?: string;  // 无照片时匹配的默认插画键
  note?: string;
  createdAt: number;
  updatedAt: number;
}
```

### 3.3 Brand（品牌信息）

```ts
export interface Brand {
  id: string;
  name: string;              // 展示名（保留用户首选大小写）
  normalizedName: string;    // trim().toLowerCase()，用于防重复与合并统计
  createdAt: number;
}
```

### 3.4 DrinkPhoto（照片信息）

```ts
export interface DrinkPhoto {
  id: string;
  blob: Blob;                // 前端压缩后的 WebP/JPEG Blob
  mimeType: string;
  width: number;
  height: number;
  size: number;              // 字节数，便于容量估算与调试
}
```

### 3.5 AppMeta & Settings（元数据与设置）

```ts
export interface Settings {
  id: 'default';
  locale: 'zh-CN' | 'en-US';
  theme: string;
  posterStyle: string;
  currency: string;          // 默认 'CNY'
}

export interface AppMeta {
  id: 'default';
  schemaVersion: number;     // 备份与数据库迁移版本
  nextCollectionNo: number;  // 全局单调递增计数器（初始为 1）
  lastBackupAt?: number;     // 上次成功导出备份的时间戳
  recordsSinceBackup: number;
}
```

### 关键约束
- **编号不撞号**：新增记录时在 Dexie 事务内读取并递增 `meta.nextCollectionNo`。
- **价格计算无浮点误差**：所有汇总运算均对 `priceMinor` 求和，仅在 UI 展示时按货币小数位格式化。
- **跨币种安全**：V1 统计按当前默认货币汇总；若未来混用多币种，则按 `currency` 分组或明确提示。

---

## 4. 图片上传与压缩策略

- 用户选择照片后，先使用 `Canvas` / `createImageBitmap` 在前端压缩：
  - 长边限制 **≤ 1200px**（保持宽高比）。
  - 优先输出 `image/webp`（quality `0.8`），若浏览器不支持则降级为 `image/jpeg`。
  - 目标单张体积控制在 **100KB–350KB**，大幅降低 IndexedDB 与 ZIP 备份压力。
- 读取展示时注意及时调用 `URL.revokeObjectURL` 释放内存。

---

## 5. 备份与恢复规范（ZIP）

统一采用 **ZIP 完整备份格式**（`.siplog.zip` 或 `.zip`）：

```text
siplog-backup-YYYYMMDD.zip
├── data.json          # { schemaVersion, exportedAt, meta, settings, brands, records }
└── photos/
    ├── <photoId>.webp
    └── ...
```

- **导入校验**：
  1. 解压并校验 `data.json` 存在且 `schemaVersion` 受支持。
  2. 校验 `records`、`brands` 字段类型与必要键（`id`、`collectionNo`、`date`、`category`、`drinkName`）。
  3. 仅导入 `records` 实际引用的照片文件。
  4. 导入后更新 `nextCollectionNo = Math.max(当前值, 导入meta值, 所有记录最大collectionNo + 1)`。

---

## 6. 海报生成技术注意点

- 优先在阶段 1/4 做 **iOS Safari 实机兼容性验证**，对比 `html-to-image` 与原生 `Canvas 2D`：
  - 若 DOM 截图出现虚线锯齿、纸张纹理模糊或导出空白，直接使用原生 **Canvas 2D** 绘制模板。
- **字体加载与体积控制**：
  - 完整中文字体通常 5–15MB，不建议全量打包。
  - 正文优先系统字体；如需手账手写感，仅对数字/英文标题使用轻量字体，或对中文标题做字符子集化。
- 导出前确保图片、字体均已加载完成（`document.fonts.ready`），并使用 `2x` / `3x` 倍率导出保证清晰度。

---

## 7. 部署与路由（GitHub Pages 兼容）

- 若部署在非根路径（如 `https://<user>.github.io/siplog/`），Vite 配置中需设置 `base: './'` 或 `base: '/siplog/'`。
- 前端路由使用 **`HashRouter`**（或配置 SPA 404 fallback），避免用户刷新子页面时出现 404。
- 阶段 5 接入 PWA（`manifest.webmanifest` + Service Worker），缓存静态资源与核心插画，支持离线打开与核心记录功能。

---

## 8. 推荐目录结构

```text
siplog/
├── public/
│   ├── icons/
│   ├── illustrations/    # V1 先准备 8～12 张原创/授权手绘插画
│   └── textures/
├── src/
│   ├── components/
│   │   ├── BottomNav/
│   │   ├── DrinkCard/
│   │   ├── DrinkForm/
│   │   └── Poster/
│   ├── pages/
│   │   ├── Home/
│   │   ├── Collection/
│   │   ├── Statistics/
│   │   ├── PosterPage/
│   │   └── Profile/
│   ├── db/
│   │   ├── database.ts
│   │   └── backup.ts
│   ├── hooks/
│   ├── i18n/             # 预留文案与格式化配置
│   ├── utils/
│   │   ├── image.ts      # 图片压缩
│   │   ├── statistics.ts # 统计计算
│   │   └── poster.ts     # 海报导出
│   ├── styles/
│   ├── types/
│   └── App.tsx
├── PRD.md
├── TECH_DESIGN.md
├── UI_DESIGN.md
├── TASKS.md
└── README.md
```
