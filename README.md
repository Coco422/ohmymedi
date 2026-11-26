# OhMyMedi · 家庭药箱管家小程序

基于 **uni-app（Vue 3 + TypeScript + Vite + Pinia）** 与 **微信云开发（CloudBase）** 打造的家庭药箱管理小程序，内置**云端同步模式**与**本地演示模式（零配置开箱体验）**双驱动。

## 核心功能

- **多家庭药箱与成员共享**：支持创建多个药箱（家庭常备、出差便携等）、通过 6 位邀请码加入家人药箱、微信转发分享卡片、自定义存放位置（客厅药箱、冰箱冷藏、卧室抽屉等）。
- **扫码 / 拍照 OCR 快捷录药**：
  - 扫条形码/药监码自动匹配药品词典；
  - 拍照识别药盒（云端调用微信 OCR 印刷体接口 + 结构化文本解析，提取药名、批准文号、有效期与用法）；
  - 支持「直接选择有效期」或「生产日期 + 保质期月数自动推算」，并支持滴眼液/糖浆的「开封后有效天数」折算。
- **效期预警与清理补货**：已过期 / 临期（支持 15/30/60/90 天自定义阈值）/ 余量不足三段看板，支持一键补货更新效期、一键标记已清理归档，内置过期药品安全丢弃指南。
- **家庭用药提醒与打卡**：按时间轴展示今日待服清单，支持按成员筛选、一键打卡「已服用/跳过」（自动扣减对应药品余量）、计划启停与微信订阅消息定时推送。

---

## 快速开始

### 1. 安装依赖与本地预览（H5）

```bash
npm install
npm run dev:h5
```

### 2. 编译并在微信开发者工具中运行

```bash
npm run build:mp-weixin
```

1. 打开 **微信开发者工具**，点击「导入项目」；
2. 项目目录选择本仓库根目录（根目录已配置 `project.config.json`，自动指向 `dist/build/mp-weixin/` 与 `cloudfunctions/`）；
3. 填入你的微信小程序 `AppID`（同步更新 `project.config.json` 与 `src/manifest.json` 中的 `mp-weixin.appid`）；
4. 即使暂未开通云开发，也可直接以**本地演示模式**完整体验全部功能。

### 3. 测试与类型检查

```bash
npm run type-check
npm test
npm run build:h5
npm run build:mp-weixin
```

---

## 接入微信云开发（CloudBase）

1. 在微信开发者工具顶部点击「云开发」，创建一个云环境并记录 **环境 ID**（如 `cloud1-xxxxxx`）。
2. 在云开发控制台 → **数据库** 中创建以下 5 个集合（权限设为「仅创建者可读写」或由云函数统一鉴权）：
   - `users`
   - `boxes`
   - `medicines`
   - `reminders`
   - `medication_logs`
3. 在微信开发者工具中右键 `cloudfunctions/` 下每个云函数目录，选择 **「上传并部署：云端安装依赖」**：
   - `box-service`：药箱管理与成员邀请
   - `medicine-service`：药品档案 CRUD、库存调整与补货清理
   - `recognition-service`：条码检索与药盒 OCR（已声明 `ocr.printedText` 权限）
   - `reminder-service`：服药计划管理与打卡扣减库存
   - `reminder-cron`：每 5 分钟定时触发器（`config.json` 已配置 `0 */5 * * * * *`），推送微信订阅消息
4. **配置订阅消息（可选）**：
   - 登录微信公众平台 →「订阅消息」→ 选用「用药提醒」类目模板，获取模板 ID；
   - 根据实际模板字段名核对 `cloudfunctions/reminder-cron/index.js` 中的 `data` 键名（默认 `thing1` / `thing2` / `time3`）。
5. 打开小程序「家庭」Tab → 右上角设置或「云开发状态」，填入云开发环境 ID 与订阅消息模板 ID 并保存，即切换为云端实时同步模式（也可直接在 `src/services/cloud.ts` 的 `DEFAULT_SETTINGS` 中写死默认值）。

---

## 美术占位资源说明

所有无法纯代码绘制的插画、药盒缩略图与头像均已预留可替换占位文件（统一由 `src/utils/assets.ts` 管理），直接替换同名文件或修改路径即可接入高清 3D PNG/WebP 资源：

| 资源路径 | 用途 | 建议替换规格 |
| :--- | :--- | :--- |
| `src/static/placeholders/hero-medkit.svg` | 首页顶部右上角家庭药箱插画 | 320×240 透明 PNG |
| `src/static/placeholders/med-cold.svg` 等 `med-*.svg` | 药品未上传照片时的分类默认缩略图 | 160×160 PNG |
| `src/static/placeholders/avatar-*.svg` | 家庭页个人及成员默认头像 | 128×128 PNG |
| `src/static/tabbar/*.png` | 底部 TabBar 图标（已生成 96×96 抗锯齿 PNG） | 96×96 透明 PNG |
