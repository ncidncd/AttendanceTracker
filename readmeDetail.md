# readmeDetail.md：项目文档导览与开发维护手册

这份文档面向从 0 接手本项目的人。它先介绍根目录下每个 Markdown 文档分别解决什么问题，再说明项目结构、数据流、核心业务、PWA 构建部署、迁移交付和后续开发入口。

如果只想快速运行项目，先看 [README.md](README.md)。如果要继续开发、排查问题或改功能，从本文开始。

---

## 1. 项目里的每个文档

### 1.1 [README.md](README.md)

定位：项目快速入口。

适合读者：第一次拿到项目、只想安装依赖、启动、构建或了解基本功能的人。

主要内容：

- 项目是什么：一个 React Native + Expo 的本地考勤应用。
- 支持什么：Time-In、Time-Out、地点标签、本地历史记录。
- 怎么本地启动：`npm install`、`npx expo start`。
- 怎么构建 PWA：`npm run pwa:build`。
- 怎么给 iPhone 用户使用：部署 `dist/` 到 HTTPS，然后用 Safari 添加到主屏幕。
- 怎么构建 Android / iOS 原生包：EAS Build 基础命令。
- 重要限制：本地存储不自动同步，PWA 通知和 GPS 有平台限制。

建议：README 保持短而实用，不要塞太多内部实现细节。它应该回答“怎么跑、怎么用、怎么构建”。

### 1.2 [readmeDetail.md](readmeDetail.md)

定位：项目开发维护手册，也就是本文。

适合读者：准备读代码、改功能、迁移项目、排查数据和部署问题的人。

主要内容：

- 每个文档的用途。
- 项目技术栈和目录职责。
- UI、hooks、services、storage 的分层关系。
- 考勤记录的数据模型。
- Time-In、Time-Out、编辑、删除、恢复、永久删除的代码路径。
- PWA、定位、通知、EAS 构建的维护要点。
- 迁移到另一台电脑和最小打包清单。

建议：当代码结构、数据结构或部署方式发生变化时，同步更新本文。

### 1.3 [PWA_iPhone_安装说明.md](PWA_iPhone_安装说明.md)

定位：给 iPhone PWA 使用和安装的专项说明。

适合读者：要把这个应用发给别人用，尤其是不想购买 Apple Developer 账号、希望通过 Safari 添加到主屏幕的人。

主要内容：

- iPhone PWA 的使用限制。
- 本地开发预览方式。
- 构建 PWA 静态文件：`npm run pwa:build`。
- 部署到 HTTPS 后发给用户。
- 为什么不能发 `http://192.168.x.x:8081` 这种本地地址给异地用户。
- Expo tunnel 的作用和常见失败原因。
- iPhone Safari 添加到主屏幕的步骤。

建议：这份文档可以直接改成用户版安装说明。发给非开发者前，可以保留“安装方式”和“重要限制”，删掉开发命令。

### 1.4 [本地考勤PWA开发到部署全流程笔记.md](本地考勤PWA开发到部署全流程笔记.md)

定位：从开发到部署的完整过程笔记。

适合读者：想理解这个项目为什么采用 Expo + PWA、有哪些部署路径、常见问题怎么处理的人。

主要内容：

- 技术路线对比：Expo Go、PWA、Android APK/AAB、iOS 原生构建。
- 项目初始化和推荐目录结构。
- 本地数据设计建议。
- PWA 改造要点：manifest、service worker、`app.json` web 配置。
- PWA 构建与本地预览。
- Netlify、Cloudflare Pages、Vercel、GitHub Pages 等部署方式。
- iPhone 和 Android 用户测试方式。
- tunnel、端口占用、`expo-router`、白屏、PWA 数据丢失等常见问题。
- 发布前检查清单和后续增强建议。

建议：这份文档偏“经验笔记”，可以保留更多背景、踩坑和命令。它不需要像 README 那样精简。

### 1.5 [PURGE_功能修改说明.md](PURGE_功能修改说明.md)

定位：永久删除功能的专项变更说明。

适合读者：要理解或修改 Delete、Recycle Bin、Restore、Purge 行为的人。

主要内容：

- 主列表只显示 `Edit` 和 `Delete`。
- `Delete` 是软删除：移动到回收站。
- 回收站显示 `Restore` 和 `Purge`。
- `Restore` 是恢复记录，遇到同日期冲突时需要确认覆盖。
- `Purge` 是永久删除，不可恢复。
- 涉及文件：记录 service、useRecords hook、主页面接线、RecordCard、RecordList、RecycleBinModal。
- 修改 Purge UI 或逻辑时应该改哪里。

建议：只要删除/回收站逻辑有变化，就同步更新这份专题文档。

---

## 2. 推荐阅读顺序

如果你从 0 开始学这个项目，推荐这样读：

1. 先读 [README.md](README.md)，确认项目用途和启动命令。
2. 再读本文的“项目结构”和“核心数据流”。
3. 跑起来后，从 [App.js](App.js) 追到 [src/app/AttendanceScreen.js](src/app/AttendanceScreen.js)。
4. 读 [src/hooks/useRecords.js](src/hooks/useRecords.js)，理解页面状态和业务动作。
5. 读 [src/services/record.service.js](src/services/record.service.js)，理解数据怎么写入、删除、恢复。
6. 要部署给 iPhone，再读 [PWA_iPhone_安装说明.md](PWA_iPhone_安装说明.md)。
7. 要完整理解开发到部署过程，再读 [本地考勤PWA开发到部署全流程笔记.md](本地考勤PWA开发到部署全流程笔记.md)。
8. 要改永久删除或回收站，再读 [PURGE_功能修改说明.md](PURGE_功能修改说明.md)。

---

## 3. 项目概览

项目名称：Attendance Tracker。

项目类型：本地考勤记录应用。

核心能力：

- 上班打卡：Time-In。
- 下班打卡：Time-Out。
- 地点标签：例如 `RLIC`、`121`、`WFH` 或自定义地点。
- 今日记录和历史记录。
- 编辑记录。
- 删除到回收站。
- 从回收站恢复。
- 从回收站永久删除。
- 可选 GPS 记录。
- 可选提醒设置。
- Web/PWA 构建，支持 iPhone Safari 添加到主屏幕。

数据特点：

- 默认没有后端。
- 数据保存在用户设备本地。
- Web/PWA 环境主要使用浏览器本地存储。
- 原生移动端环境使用 AsyncStorage。
- 换设备、清理 Safari 网站数据、删除 PWA 都可能导致本地记录丢失。

---

## 4. 技术栈与命令

核心技术：

- Expo 54。
- React 19。
- React Native 0.81。
- React Native Web。
- AsyncStorage。
- date-fns。
- expo-location。
- expo-notifications。
- EAS Build。

常用命令见 [package.json](package.json)：

```bash
npm install
npm start
npm run android
npm run ios
npm run web
npm run pwa:build
npm run check
```

命令说明：

- `npm start`：启动 Expo 开发服务。
- `npm run android`：用 Expo 启动 Android 调试。
- `npm run ios`：用 Expo 启动 iOS 调试。
- `npm run web`：启动 Web 调试。
- `npm run pwa:build`：导出 Web/PWA 静态文件到 `dist/`。
- `npm run check`：运行 Expo Doctor 检查项目依赖和配置。

---

## 5. 根目录文件说明

根目录关键文件：

- [App.js](App.js)：Expo 入口文件，把应用转发到 [src/app/App.js](src/app/App.js)。
- [app.json](app.json)：Expo 配置，包含应用名、图标、权限、插件、web 输出方式、Android/iOS 包名等。
- [babel.config.js](babel.config.js)：Babel 配置。
- [eas.json](eas.json)：EAS Build 配置，`preview` 构建 APK，`production` 构建 AAB。
- [package.json](package.json)：依赖和 npm scripts。
- [package-lock.json](package-lock.json)：npm 锁定文件，保证依赖版本更稳定。
- [README.md](README.md)：快速运行和部署说明。
- [readmeDetail.md](readmeDetail.md)：详细开发维护手册。
- [PWA_iPhone_安装说明.md](PWA_iPhone_安装说明.md)：iPhone PWA 安装专项说明。
- [PURGE_功能修改说明.md](PURGE_功能修改说明.md)：永久删除功能专项说明。
- [本地考勤PWA开发到部署全流程笔记.md](本地考勤PWA开发到部署全流程笔记.md)：开发到部署的完整笔记。

资源和脚本：

- [assets](assets)：Expo 原生应用图标、启动图等资源。
- [public](public)：Web/PWA 静态文件，例如 manifest、service worker、robots 和 PWA 图标资源。
- [scripts/copy-pwa-assets.js](scripts/copy-pwa-assets.js)：PWA 构建后复制静态资源到 `dist/` 的脚本。

---

## 6. src 目录职责

代码主体在 [src](src)：

```text
src/
  app/          页面组合层和应用根组件
  components/   UI 组件
  constants/    常量、默认 schema、storage key
  hooks/        页面状态和业务入口
  services/     存储、记录、迁移、定位、通知、PWA 等服务
  utils/        纯函数工具
```

### 6.1 [src/app](src/app)

- [src/app/App.js](src/app/App.js)：初始化 PWA，然后渲染主页面。
- [src/app/AttendanceScreen.js](src/app/AttendanceScreen.js)：主页面组合层，把 hooks 的数据和动作传给 UI 组件。

[src/app/AttendanceScreen.js](src/app/AttendanceScreen.js) 是读代码的第一重点。它不直接写存储，但负责把这些东西串起来：

- 当前记录。
- 历史记录。
- 回收站记录。
- 编辑弹窗状态。
- 回收站弹窗状态。
- 删除确认。
- 恢复冲突确认。
- Time-In / Time-Out 动作。

### 6.2 [src/components](src/components)

组件层主要负责展示和收集用户输入，尽量不直接碰本地存储。

- [src/components/AttendanceHeader.js](src/components/AttendanceHeader.js)：首页顶部区域，包含今日状态、Time-In、Time-Out、地点选择、提醒设置、回收站入口。
- [src/components/HeaderClock.js](src/components/HeaderClock.js)：日期和时钟显示。
- [src/components/RecordList.js](src/components/RecordList.js)：历史记录列表。
- [src/components/RecordCard.js](src/components/RecordCard.js)：单条记录卡片，包含编辑和删除入口。
- [src/components/EditRecordModal.js](src/components/EditRecordModal.js)：编辑记录弹窗。
- [src/components/RecycleBinModal.js](src/components/RecycleBinModal.js)：回收站弹窗，包含恢复和永久删除。
- [src/components/TimePickerModal.js](src/components/TimePickerModal.js)：提醒时间选择弹窗。

### 6.3 [src/hooks](src/hooks)

hooks 层是 UI 和 service 之间的桥。
   
- [src/hooks/useRecords.js](src/hooks/useRecords.js)：记录状态中心，暴露加载、打卡、编辑、删除、恢复、永久删除等动作。
- [src/hooks/useSettings.js](src/hooks/useSettings.js)：提醒设置状态中心，负责启用、关闭、更新时间并调用通知服务。
- [src/hooks/useClock.js](src/hooks/useClock.js)：提供实时日期/时间刷新。

### 6.4 [src/services](src/services)

services 层负责真正的业务规则和外部能力。

- [src/services/record.service.js](src/services/record.service.js)：考勤记录的核心业务层，负责读写、校验、软删除、恢复、永久删除和写入队列。
- [src/services/storage.service.js](src/services/storage.service.js)：本地存储封装，Web 使用 `localStorage`，非 Web 使用 AsyncStorage。
- [src/services/migration.service.js](src/services/migration.service.js)：旧数据迁移。
- [src/services/location.service.js](src/services/location.service.js)：GPS 获取和超时处理。
- [src/services/notification.service.js](src/services/notification.service.js)：提醒权限、提醒调度和取消。
- [src/services/pwa.service.js](src/services/pwa.service.js)：Web/PWA 初始化，例如 manifest、apple touch icon、service worker 等。

### 6.5 [src/constants](src/constants)

- [src/constants/config.js](src/constants/config.js)：全局配置。当前 `SCHEMA_VERSION = 2`，`RECYCLE_BIN_MAX_AGE_DAYS = 30`，`GPS_TIMEOUT_MS = 2500`。
- [src/constants/storageKeys.js](src/constants/storageKeys.js)：本地存储 key。
- [src/constants/schema.js](src/constants/schema.js)：默认设置结构。

### 6.6 [src/utils](src/utils)

- [src/utils/dialog.utils.js](src/utils/dialog.utils.js)：跨平台对话框/确认框工具。
- [src/utils/id.utils.js](src/utils/id.utils.js)：生成记录 ID。
- [src/utils/time.utils.js](src/utils/time.utils.js)：日期、星期、时间格式化。
- [src/utils/validation.utils.js](src/utils/validation.utils.js)：安全 JSON 解析和基础校验工具。

---

## 7. 核心架构：UI -> Hooks -> Services -> Storage

项目主要数据流是：

```text
用户点击 UI
  -> component 通过 props 调用回调
  -> AttendanceScreen 调用 hook 暴露的方法
  -> hook 调用 service
  -> service 校验并读写 storage
  -> hook reload 重新加载数据
  -> React 重新渲染 UI
```

这样分层的好处：

- UI 组件只管展示和输入。
- hooks 统一管理页面状态和 `busy` 状态。
- services 统一处理数据一致性、字段校验和持久化。
- storage 封装平台差异，避免业务代码到处判断 Web/原生。

---

## 8. 考勤记录数据模型

典型记录结构：

```js
{
  id: 'string',
  date: 'YYYY-MM-DD',
  dayOfWeek: 'Monday',
  timeInAt: 'ISO string',
  timeOutAt: 'ISO string | null',
  location: {
    in: 'WFH',
    out: 'WFH | null'
  },
  gps: {
    lat: 0,
    lng: 0
  },
  createdAt: 'ISO string',
  updatedAt: 'ISO string',
  schemaVersion: 2,
  isManualEdited: true
}
```

字段说明：

- `id`：唯一 ID，由 [src/utils/id.utils.js](src/utils/id.utils.js) 生成。
- `date`：日期键，用于判断今天记录和同日冲突。
- `dayOfWeek`：星期显示。
- `timeInAt`：上班打卡时间。
- `timeOutAt`：下班打卡时间，未下班时为 `null`。
- `location.in`：Time-In 地点。
- `location.out`：Time-Out 地点。
- `gps`：可选字段，Time-In 后异步补写。
- `createdAt`：创建时间。
- `updatedAt`：更新时间。
- `schemaVersion`：数据结构版本。
- `isManualEdited`：是否经过手动编辑。

回收站记录在原记录基础上额外增加：

```js
{
  deletedAt: 'ISO string'
}
```

本地存储 key 见 [src/constants/storageKeys.js](src/constants/storageKeys.js)：

- `@attendance_records_v1`：正常记录。
- `@attendance_deleted_records_v1`：回收站记录。
- `@attendance_settings_v1`：提醒设置。

---

## 9. 记录相关核心流程

### 9.1 加载记录

入口：

- [src/hooks/useRecords.js](src/hooks/useRecords.js) 的 `reload()`。
- [src/services/record.service.js](src/services/record.service.js) 的 `loadRecords()` 和 `loadDeletedRecords()`。

流程：

```text
useRecords 初始化
  -> reload
  -> loadRecords + loadDeletedRecords
  -> migration.service 检查旧数据
  -> dispatch LOAD
  -> 页面显示 todayRecord / openRecord / historyRecords / deletedRecords
```

### 9.2 Time-In

入口：

- UI：[src/components/AttendanceHeader.js](src/components/AttendanceHeader.js)。
- Hook：[src/hooks/useRecords.js](src/hooks/useRecords.js) 的 `addTimeIn(location)`。
- Service：[src/services/record.service.js](src/services/record.service.js) 的 `addTimeIn(location)`。

规则：

- 地点不能为空。
- 如果已有跨天未结束记录，不允许直接创建今天的 Time-In。
- 如果今天已有 Time-In，不重复打卡。
- 创建或更新今天记录后，异步尝试写入 GPS。
- GPS 失败不影响打卡成功。

### 9.3 Time-Out

入口：

- UI：[src/components/AttendanceHeader.js](src/components/AttendanceHeader.js)。
- Hook：[src/hooks/useRecords.js](src/hooks/useRecords.js) 的 `addTimeOut(location)`。
- Service：[src/services/record.service.js](src/services/record.service.js) 的 `addTimeOut(location)`。

规则：

- 地点不能为空。
- 必须存在一条已 Time-In、未 Time-Out 的打开记录。
- Time-Out 写入最近一条打开记录。

### 9.4 编辑记录

入口：

- UI：[src/components/EditRecordModal.js](src/components/EditRecordModal.js)。
- 页面接线：[src/app/AttendanceScreen.js](src/app/AttendanceScreen.js)。
- Hook：[src/hooks/useRecords.js](src/hooks/useRecords.js) 的 `updateRecord(id, patch)`。
- Service：[src/services/record.service.js](src/services/record.service.js) 的 `updateRecord(id, patch)`。

规则：

- service 会对 patch 做白名单式清洗。
- 支持更新 `timeInAt`、`timeOutAt`、`location`、`gps`。
- 不应该让 UI 直接把任意字段合并进记录。

### 9.5 删除到回收站

入口：

- UI：[src/components/RecordCard.js](src/components/RecordCard.js) 的 Delete。
- 页面接线：[src/app/AttendanceScreen.js](src/app/AttendanceScreen.js) 的 `handleDelete`。
- Hook：[src/hooks/useRecords.js](src/hooks/useRecords.js) 的 `deleteRecord(id)`。
- Service：[src/services/record.service.js](src/services/record.service.js) 的 `deleteRecord(id)`。

规则：

- Delete 是软删除。
- 记录从正常列表移除。
- 记录写入回收站，并增加 `deletedAt`。
- 回收站默认保留 30 天，配置在 [src/constants/config.js](src/constants/config.js)。

### 9.6 从回收站恢复

入口：

- UI：[src/components/RecycleBinModal.js](src/components/RecycleBinModal.js) 的 Restore。
- 页面接线：[src/app/AttendanceScreen.js](src/app/AttendanceScreen.js) 的 `handleRestore`。
- Hook：[src/hooks/useRecords.js](src/hooks/useRecords.js) 的 `restoreRecord(id, options)`。
- Service：[src/services/record.service.js](src/services/record.service.js) 的 `restoreRecord(id, options)`。

规则：

- 如果主列表里已存在同一天记录，默认返回 `date_conflict`。
- 页面收到冲突后询问是否覆盖。
- 用户确认覆盖时传入 `{ overwrite: true }`。

### 9.7 永久删除

入口：

- UI：[src/components/RecycleBinModal.js](src/components/RecycleBinModal.js) 的 Purge。
- 页面接线：[src/app/AttendanceScreen.js](src/app/AttendanceScreen.js) 的 `handlePurgeDeleted`。
- Hook：[src/hooks/useRecords.js](src/hooks/useRecords.js) 的 `purgeRecord(id)`。
- Service：[src/services/record.service.js](src/services/record.service.js) 的 `purgeRecord(id)`。

规则：

- Purge 是不可恢复删除。
- 当前实现会同时从正常记录和回收站记录里清理同一个 ID，避免脏数据残留。
- 更多说明见 [PURGE_功能修改说明.md](PURGE_功能修改说明.md)。

---

## 10. 设置、提醒、定位和 PWA

### 10.1 提醒设置

相关文件：

- [src/hooks/useSettings.js](src/hooks/useSettings.js)
- [src/services/notification.service.js](src/services/notification.service.js)
- [src/constants/schema.js](src/constants/schema.js)

默认设置结构：

```js
{
  reminderEnabled: false,
  reminder: { start: '09:00', end: '18:00' },
  scheduledIds: [],
  schemaVersion: 2
}
```

注意：iPhone PWA 后台通知能力有限，不能把它当成和原生 App 一样稳定的提醒系统。

### 10.2 GPS 定位

相关文件：

- [src/services/location.service.js](src/services/location.service.js)
- [src/services/record.service.js](src/services/record.service.js)
- [app.json](app.json)

定位策略：

- Time-In 成功后异步获取 GPS。
- GPS 超时时间由 `GPS_TIMEOUT_MS` 控制，当前是 2500ms。
- 获取失败时不阻塞打卡。
- Web/PWA 的 GPS 通常要求 HTTPS 和用户授权。

### 10.3 PWA 初始化

相关文件：

- [src/services/pwa.service.js](src/services/pwa.service.js)
- [public/manifest.webmanifest](public/manifest.webmanifest)
- [public/sw.js](public/sw.js)
- [scripts/copy-pwa-assets.js](scripts/copy-pwa-assets.js)

构建命令：

```bash
npm run pwa:build
```

构建结果：

```text
dist/
```

部署要求：

- 发给异地用户时，需要部署到公网 HTTPS。
- 不要把本机局域网地址发给异地用户。
- iPhone 用户要用 Safari 打开，再添加到主屏幕。

---

## 11. 开发和修改功能时怎么找入口

### 11.1 改 UI 样式或布局

优先看 [src/components](src/components)。

例子：

- 改顶部按钮、地点选择、今日状态：看 [src/components/AttendanceHeader.js](src/components/AttendanceHeader.js)。
- 改历史记录卡片：看 [src/components/RecordCard.js](src/components/RecordCard.js)。
- 改编辑弹窗：看 [src/components/EditRecordModal.js](src/components/EditRecordModal.js)。
- 改回收站弹窗：看 [src/components/RecycleBinModal.js](src/components/RecycleBinModal.js)。

### 11.2 改业务规则

优先看 [src/services/record.service.js](src/services/record.service.js)。

例子：

- 改 Time-In 是否允许重复。
- 改跨天未 Time-Out 的处理。
- 改删除和恢复规则。
- 新增字段校验。
- 改回收站清理策略。

### 11.3 改页面状态或动作暴露

优先看 [src/hooks/useRecords.js](src/hooks/useRecords.js) 和 [src/hooks/useSettings.js](src/hooks/useSettings.js)。

例子：

- 新增一个 service 方法后，需要暴露给页面。
- 修改 `busy` 或 `loading` 行为。
- 修改今日记录、历史记录、打开记录的派生逻辑。

### 11.4 改数据结构

通常需要同时改：

- [src/constants/config.js](src/constants/config.js)：更新 `SCHEMA_VERSION`。
- [src/services/migration.service.js](src/services/migration.service.js)：补迁移逻辑。
- [src/services/record.service.js](src/services/record.service.js)：新增字段的写入、校验、更新。
- [src/components/RecordCard.js](src/components/RecordCard.js)：展示字段。
- [src/components/EditRecordModal.js](src/components/EditRecordModal.js)：编辑字段。

---

## 12. 常见改动示例

### 12.1 新增默认地点

改 [src/app/AttendanceScreen.js](src/app/AttendanceScreen.js) 里的 `DEFAULT_LOCATIONS`：

```js
const DEFAULT_LOCATIONS = ['RLIC', '121', 'WFH'];
```

比如要加 `Office`，就把它加入数组。

### 12.2 修改回收站保留天数

改 [src/constants/config.js](src/constants/config.js)：

```js
export const RECYCLE_BIN_MAX_AGE_DAYS = 30;
```

### 12.3 增加备注字段

建议改动路径：

1. 在数据模型里增加 `note`。
2. 更新 [src/constants/config.js](src/constants/config.js) 的 `SCHEMA_VERSION`。
3. 在 [src/services/migration.service.js](src/services/migration.service.js) 给旧记录补默认 `note`。
4. 在 [src/services/record.service.js](src/services/record.service.js) 的新增和 `updateRecord` 校验里支持 `note`。
5. 在 [src/components/EditRecordModal.js](src/components/EditRecordModal.js) 增加输入框。
6. 在 [src/components/RecordCard.js](src/components/RecordCard.js) 展示备注。

### 12.4 增加导出备份

这是长期使用最值得优先加的功能。

建议路径：

1. 在 service 层增加导出正常记录、回收站记录和设置的函数。
2. Web/PWA 可下载 JSON 或 CSV。
3. 原生平台可考虑分享文件。
4. README 和 iPhone 安装说明里提醒用户定期备份。

---

## 13. 迁移到另一台电脑

### 13.1 环境要求

必需：

- Node.js LTS。
- npm。
- 网络可用，用于安装依赖和访问 Expo/EAS。

建议：

- Git。
- VS Code。
- Expo Go，用于手机调试。

### 13.2 启动步骤

```bash
npm install
npm start
```

Web 调试：

```bash
npm run web
```

PWA 构建：

```bash
npm run pwa:build
```

### 13.3 最小交付清单

建议包含：

- `src/`
- `assets/`
- `public/`
- `scripts/`
- `App.js`
- `app.json`
- `babel.config.js`
- `eas.json`
- `package.json`
- `package-lock.json`
- `README.md`
- `readmeDetail.md`
- 其他专项 Markdown 文档

不建议打包：

- `node_modules/`
- `.expo/`
- `.expo-shared/`
- `.git/`，除非你明确要保留完整 Git 历史。
- `dist/`，除非你要直接交付已经构建好的 PWA 静态文件。

---

## 14. EAS 构建说明

配置文件：[eas.json](eas.json)。

当前配置：

- `preview`：Android APK，适合内部测试。
- `production`：Android AAB，适合 Play Store。

常用命令：

```bash
npx eas login
npx eas build -p android --profile preview
npx eas build -p android --profile production
```

非交互式构建可使用 `EXPO_TOKEN`，但不要把 token 写入代码仓库、Markdown 文档或截图日志。

---

## 15. 发布前检查清单

功能检查：

- Time-In 正常。
- Time-Out 正常。
- 地点必填校验正常。
- 编辑记录正常。
- 删除到回收站正常。
- 回收站恢复正常。
- 永久删除正常。
- 刷新页面后记录仍在。
- 跨天未 Time-Out 场景符合预期。

PWA 检查：

- `npm run pwa:build` 成功。
- `dist/` 内容完整。
- HTTPS 部署后页面可打开。
- iPhone Safari 可打开。
- 可以添加到主屏幕。
- 主屏幕打开后功能正常。
- GPS 权限失败时不会阻塞打卡。

数据检查：

- 旧数据迁移正常。
- 删除前有确认。
- 回收站有保留策略。
- 长期使用前最好增加导出备份。

---

## 16. 后续增强建议

优先级较高：

1. 导出 JSON / CSV 备份。
2. 导入 JSON 恢复数据。
3. 增加备注字段。
4. 增加月度统计。
5. 增加 PWA 更新提示。
6. 增加版本号展示。

如果未来要多人使用或管理端：

1. 增加后端数据库。
2. 增加登录。
3. 增加云同步。
4. 增加管理员导出。
5. 增加隐私说明和权限说明。

---

## 17. 一句话总结

这个项目的主线很简单：组件负责界面，hooks 负责页面状态，services 负责业务和存储，PWA 文档负责部署给 iPhone 使用。读代码时先追 Time-In，再追 Delete -> Recycle Bin -> Restore/Purge，基本就能掌握整个项目。
