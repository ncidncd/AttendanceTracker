# 本地考勤 / PWA 项目开发到部署全流程笔记

本文记录从零开发一个类似“本地考勤打卡 App”的完整流程，覆盖 React Native + Expo、PWA、Android/iPhone 测试、静态部署、原生安装方案、常见问题和可用工具网站。

适用场景：

- 个人或小团队本地考勤记录。
- 不想搭后端，数据保存在用户自己的手机上。
- 想绕开 iPhone 付费开发者账号，用 PWA 方式安装到主屏幕。
- 后续可能扩展 Android APK、iOS TestFlight、数据备份、云同步等能力。

---

## 1. 技术路线选择

### 方案 A：Expo Go 开发预览

特点：最快开始，适合开发阶段。

适合：

- 自己开发调试。
- 手机和电脑在同一局域网。
- 快速验证 UI 和业务逻辑。

限制：

- 不是独立 App。
- 电脑和开发服务通常要保持运行。
- 通知、定位、后台行为可能和正式 App 不完全一致。
- 异地用户访问不方便，除非使用 tunnel。

常用命令：

```bash
npm install
npx expo start
```

Web 预览：

```bash
npm run web
```

---

### 方案 B：PWA 部署到公网 HTTPS

特点：不需要 Apple Developer 付费账号，可以让 iPhone 用户通过 Safari 添加到主屏幕。

适合：

- 给异地 iPhone 用户测试或长期轻量使用。
- 不想上架 App Store。
- 应用主要是表单、记录、本地存储、简单提醒。

限制：

- iPhone PWA 的后台通知能力有限。
- 数据存在 Safari/PWA 本地存储，不会自动同步。
- 用户清理 Safari 网站数据、删除 PWA、换手机时，记录可能丢失。
- GPS、通知等能力依赖 HTTPS 和浏览器权限。

构建命令：

```bash
npm install
npm run pwa:build
```

构建结果：

```text
dist/
```

把 `dist/` 部署到 HTTPS 静态网站后，发链接给用户。

---

### 方案 C：Android APK / AAB

特点：Android 上更容易安装独立 App。

适合：

- 给 Android 用户安装。
- 内部测试 APK。
- 后续发布到应用商店。

常用工具：Expo EAS Build。

命令示例：

```bash
npm install
npx eas login
npx eas build -p android --profile preview
```

如果要发布 Play Store：

```bash
npx eas build -p android --profile production
```

---

### 方案 D：iOS 原生安装

特点：最像真正 App，但成本和门槛最高。

可选方式：

- 免费 Apple ID + Xcode 本地安装：通常 7 天有效，需要 Mac，适合个人临时测试。
- Apple Developer 付费账号 + TestFlight / Ad Hoc / App Store：稳定，但需要年费。
- EAS iOS Build：通常仍需要 Apple 证书和开发者账号来签名。

如果不想买开发者账号，优先考虑 PWA。

---

## 2. 项目初始化

### 环境要求

推荐安装：

- Node.js LTS
- npm
- Git
- VS Code
- Expo CLI / EAS CLI（可用 `npx` 临时调用）

检查命令：

```bash
node -v
npm -v
npx expo --version
```

如果 npm 网络慢，可以临时切换镜像：

```bash
npm config set registry https://registry.npmmirror.com
```

恢复官方源：

```bash
npm config set registry https://registry.npmjs.org
```

---

## 3. 推荐项目结构

一个轻量本地考勤项目可以采用如下结构：

```text
App.js
app.json
package.json
src/
  app/
    App.js
    AttendanceScreen.js
  components/
    AttendanceHeader.js
    RecordCard.js
    RecordList.js
    EditRecordModal.js
    RecycleBinModal.js
    TimePickerModal.js
  hooks/
    useRecords.js
    useSettings.js
    useClock.js
  services/
    record.service.js
    storage.service.js
    migration.service.js
    location.service.js
    notification.service.js
    pwa.service.js
  constants/
    config.js
    schema.js
    storageKeys.js
  utils/
    id.utils.js
    time.utils.js
    validation.utils.js
public/
  manifest.webmanifest
  sw.js
  robots.txt
  assets/
```

职责建议：

- UI 组件只负责展示和收集输入。
- Hooks 负责页面状态和调用业务服务。
- Services 负责存储、定位、通知、迁移等外部能力。
- Utils 只放纯函数。
- Constants 统一管理 key、版本号、默认值。

---

## 4. 本地数据设计

### 数据存储

本地移动端常用：

- React Native / Expo：`@react-native-async-storage/async-storage`
- Web / PWA：AsyncStorage Web 适配通常会落到浏览器本地存储

注意：PWA 数据保存在用户设备上，不在服务器上。

### 考勤记录模型示例

```js
{
  id: 'string',
  date: 'YYYY-MM-DD',
  dayOfWeek: 'Thursday',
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
  isManualEdited: false
}
```

### 建议功能

- Time-In
- Time-Out
- 今日记录
- 历史记录
- 编辑记录
- 删除到回收站
- 回收站恢复
- 永久删除
- 数据导出 / 导入
- 数据迁移

### 数据安全建议

- 所有写入操作在 service 层做校验。
- `updateRecord` 不要直接合并任意 patch。
- 加 `schemaVersion`，方便以后迁移旧数据。
- 删除建议先进入回收站，保留 30 天。
- 长期使用一定要加导出备份功能。

---

## 5. 开发阶段运行

安装依赖：

```bash
npm install
```

启动 Expo：

```bash
npx expo start
```

启动 Web：

```bash
npm run web
```

如果 Android 和电脑在同一局域网，可以用 Android Chrome 打开类似地址：

```text
http://电脑局域网IP:8081
```

查看 Windows 局域网 IP：

```powershell
Get-NetAdapter | Where-Object { $_.Status -eq 'Up' } | Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -notmatch '^127\.' -and $_.IPAddress -notmatch '^169\.254\.' } | Select-Object IPAddress, InterfaceAlias, InterfaceDescription | Format-Table -AutoSize
```

常见地址类型：

- `192.168.x.x`：常见家庭 Wi-Fi
- `10.x.x.x`：常见内网
- `172.x.x.x`：可能是内网，也可能是虚拟网卡

如果手机打不开：

- 确认手机和电脑在同一 Wi-Fi。
- 检查 Windows 防火墙。
- 确认 Expo 服务还在运行。
- 确认使用的是物理网卡 IP，不是 WSL / Hyper-V / VirtualBox 的虚拟网卡 IP。

---

## 6. PWA 改造要点

### package.json 脚本

```json
{
  "scripts": {
    "web": "expo start --web",
    "pwa:build": "npx expo export --platform web",
    "check": "npx expo-doctor"
  }
}
```

Web 依赖：

```json
{
  "dependencies": {
    "react-dom": "19.1.0",
    "react-native-web": "^0.21.0"
  }
}
```

安装：

```bash
npm install
```

### app.json Web 配置

非 `expo-router` 项目建议使用：

```json
{
  "expo": {
    "web": {
      "favicon": "./assets/favicon.png",
      "bundler": "metro",
      "output": "single"
    }
  }
}
```

注意：如果配置成 `output: "static"`，Expo 可能要求安装并使用 `expo-router`。非路由项目用 `single` 更合适。

### public 文件

建议添加：

```text
public/
  manifest.webmanifest
  sw.js
  robots.txt
  assets/
    icon.png
    favicon.png
```

manifest 示例：

```json
{
  "name": "Attendance Tracker",
  "short_name": "Attendance",
  "start_url": "/",
  "scope": "/",
  "display": "standalone",
  "orientation": "portrait",
  "background_color": "#f7f7f7",
  "theme_color": "#f7f7f7",
  "icons": [
    {
      "src": "/assets/icon.png",
      "sizes": "1024x1024",
      "type": "image/png",
      "purpose": "any maskable"
    }
  ]
}
```

### PWA 初始化

Web 启动时可以动态注入：

- manifest
- apple-touch-icon
- theme-color
- apple-mobile-web-app-capable
- service worker

这样 iPhone Safari 添加到主屏幕时更像 App。

---

## 7. 通知和定位

### 原生通知

Expo 原生可用：

- `expo-notifications`
- `Notifications.requestPermissionsAsync()`
- `Notifications.scheduleNotificationAsync()`

适合 Android / iOS 原生构建。

### PWA 通知

浏览器通知能力差异很大。

Android Chrome：支持较好。

iPhone Safari / PWA：后台通知和定时提醒限制较多，不要完全依赖。

建议策略：

- 原生平台走 `expo-notifications`。
- Web 平台走浏览器 `Notification`，失败时降级为提示信息。
- UI 文案说明 PWA 提醒限制。

### GPS 定位

Expo 原生：`expo-location`

Web/PWA：浏览器 Geolocation API 通常要求 HTTPS。

注意：定位失败不应该阻塞打卡，应该作为可选补充数据。

---

## 8. 构建 PWA

先安装依赖：

```bash
npm install
```

构建：

```bash
npm run pwa:build
```

成功输出类似：

```text
Exported: dist
```

`dist/` 里通常包含：

```text
index.html
favicon.ico
metadata.json
_expo/
```

如果你自定义了 PWA 文件，也要确认是否包含：

```text
manifest.webmanifest
sw.js
assets/icon.png
```

如果没有被自动带进去，可以手动复制到 `dist/`，或者调整构建脚本。

---

## 9. 本地预览 dist

可以使用静态服务器预览构建结果。

方式一：serve

```bash
npx serve dist
```

方式二：http-server

```bash
npx http-server dist
```

然后用浏览器打开命令输出的地址。

注意：本地 HTTP 预览不能完全代表 HTTPS PWA。GPS、通知、Service Worker 等能力最好在 HTTPS 部署后再测。

---

## 10. 部署方式

### Netlify Drop

最快测试方式。

网站：

```text
https://app.netlify.com/drop
```

步骤：

1. 运行 `npm run pwa:build`。
2. 打开 Netlify Drop。
3. 拖拽整个 `dist/` 文件夹。
4. 获取 `https://xxx.netlify.app` 链接。
5. 发给测试用户。

特点：

- 很快。
- 适合临时测试。
- 后续更新需要重新拖拽部署。

---

### Netlify Git 部署

适合长期维护。

流程：

1. 把项目上传到 GitHub。
2. Netlify 新建站点并连接 GitHub 仓库。
3. Build command 填：

```bash
npm run pwa:build
```

1. Publish directory 填：

```text
dist
```

1. 每次 push 后自动部署。

---

### Cloudflare Pages

网站：

```text
https://pages.cloudflare.com/
```

适合长期免费静态站点。

配置：

```text
Build command: npm run pwa:build
Output directory: dist
```

也可以使用 Direct Upload 上传 `dist/`。

---

### Vercel

网站：

```text
https://vercel.com/
```

配置：

```text
Build Command: npm run pwa:build
Output Directory: dist
```

适合已经使用 GitHub 的项目。

---

### GitHub Pages

适合纯静态站点，但首次配置稍微麻烦。

可选方式：

- 手动上传 dist 到 `gh-pages` 分支。
- 使用 GitHub Actions 自动构建部署。

注意：如果站点不是部署在域名根路径，而是 `/repo-name/` 子路径，可能需要额外配置资源路径。

---

## 11. iPhone 用户使用方式

给用户发公网 HTTPS 链接。

用户操作：

1. 用 iPhone Safari 打开链接。
2. 先测试 Time-In / Time-Out。
3. 点击 Safari 底部分享按钮。
4. 选择“添加到主屏幕”。
5. 从主屏幕打开 Attendance。

提醒用户：

- 不要用微信、QQ、邮件内置浏览器长期使用。
- 一定要用 Safari 添加到主屏幕。
- 数据保存在她自己的 iPhone 上，不会同步给开发者。
- 删除 PWA 或清 Safari 数据可能导致记录丢失。

可直接发给用户的话术：

```text
请用 iPhone Safari 打开这个链接：
你的部署链接

打开后先测试 Time In / Time Out。
然后点 Safari 底部分享按钮，选择“添加到主屏幕”。
以后从主屏幕的 Attendance 图标打开使用。
不要用微信或其他 App 内置浏览器长期打开。
```

---

## 12. Android 测试方式

Android Chrome 打开部署链接。

测试项目：

- Time-In
- Time-Out
- 编辑记录
- 删除记录
- 回收站恢复
- 刷新页面后数据是否保留
- 添加到主屏幕
- GPS 权限
- 通知权限

Android Chrome 的 PWA 能力通常比 iPhone Safari 更完整，但不能完全代表 iPhone 行为。

---

## 13. Expo tunnel

临时远程预览可以尝试：

```bash
npx expo start --web --tunnel
```

常见失败：

```text
CommandError: ngrok tunnel took too long to connect.
```

原因通常是：

- ngrok 网络连接超时。
- 所在网络限制 ngrok。
- 代理配置问题。
- 临时服务不稳定。

建议：

- 不要把 tunnel 当长期方案。
- 给异地用户测试时，优先部署 `dist/` 到 HTTPS。

端口占用提示：

```text
Port 8081 is being used by another process
```

处理：

- 关闭之前的 Expo/Metro 终端。
- 或同意使用 8082。
- 端口占用和 ngrok 超时是两个不同问题。

---

## 14. 原生 Android 构建

安装 EAS：

```bash
npm i -g eas-cli
```

登录：

```bash
eas login
```

构建 APK：

```bash
eas build -p android --profile preview
```

构建 AAB：

```bash
eas build -p android --profile production
```

适合：

- Android 用户长期安装。
- 不想依赖浏览器 PWA。
- 需要更稳定通知和定位能力。

---

## 15. 原生 iOS 构建

iOS 原生安装通常需要 Apple Developer 账号。

构建命令：

```bash
eas build -p ios --profile preview
```

限制：

- 需要 Apple 账号和签名。
- TestFlight / Ad Hoc / App Store 都有 Apple 生态门槛。
- 免费 Apple ID + Xcode 可临时安装，但通常有效期短，且需要 Mac。

如果目标是不花 Apple Developer 年费，优先用 PWA。

---

## 16. 常用工具和网站

开发工具：

- VS Code: `https://code.visualstudio.com/`
- Node.js: `https://nodejs.org/`
- Expo: `https://expo.dev/`
- React Native: `https://reactnative.dev/`

包管理：

- npm: `https://www.npmjs.com/`
- npm mirror: `https://npmmirror.com/`

部署：

- Netlify Drop: `https://app.netlify.com/drop`
- Netlify: `https://www.netlify.com/`
- Cloudflare Pages: `https://pages.cloudflare.com/`
- Vercel: `https://vercel.com/`
- GitHub Pages: `https://pages.github.com/`

测试：

- Chrome DevTools
- Safari Web Inspector（需要 Mac）
- Lighthouse
- PageSpeed Insights: `https://pagespeed.web.dev/`

静态服务器：

```bash
npx serve dist
npx http-server dist
```

---

## 17. 常见问题

### npm install 有漏洞提示怎么办

类似：

```text
17 vulnerabilities
npm audit fix
npm audit fix --force
```

建议：

- 不要立刻运行 `npm audit fix --force`。
- `--force` 可能升级破坏 Expo 兼容版本。
- 先确认项目能运行和构建。
- 后续再逐项处理依赖安全问题。

---

### expo-doctor 超时

如果：

```text
npm error network request to https://registry.npmjs.org/expo-doctor failed
```

通常是 npm 网络问题，不一定是项目问题。

处理：

```bash
npm config set registry https://registry.npmmirror.com
npm run check
```

或等网络恢复后再试。

---

### web.output static 报 expo-router 错误

错误：

```text
static and server rendering requires the expo-router package
```

原因：项目不是 `expo-router` 项目，却配置了：

```json
"output": "static"
```

解决：

```json
"output": "single"
```

---

### Asset not found icon.png

错误：

```text
Asset not found: icon.png
```

解决：

- 确认 `app.json` 的 icon 路径正确。
- Web 开发服务器如果请求根路径 `/icon.png`，可以复制一份：

```powershell
Copy-Item assets\icon.png icon.png
```

---

### dist 部署后白屏

排查：

- 确认上传的是 `dist` 内容或整个 `dist` 文件夹，具体看平台要求。
- 网站根目录应能访问 `index.html`。
- 打开浏览器控制台看 JS 资源是否 404。
- 确认部署平台的 Publish directory 是 `dist`。

---

### PWA 添加到主屏幕后数据没了

可能原因：

- 用户在 Safari 和主屏幕 PWA 中打开的是不同域名或不同路径。
- 用户清理了 Safari 网站数据。
- 重新部署后域名变了。
- iOS 存储策略清理了长期未使用站点数据。

建议：

- 保持固定域名。
- 尽快做导出/导入备份。
- 每次重大更新前提醒用户导出备份。

---

## 18. 发布前检查清单

功能：

- [ ] Time-In 正常。
- [ ] Time-Out 正常。
- [ ] 地点必填校验正常。
- [ ] 地点不一致提醒正常。
- [ ] 编辑记录正常。
- [ ] 删除到回收站正常。
- [ ] 恢复记录正常。
- [ ] 永久删除正常。
- [ ] 刷新页面后数据仍在。
- [ ] 跨天未 Time-Out 场景可处理。

PWA：

- [ ] `npm run pwa:build` 成功。
- [ ] `dist/` 可部署。
- [ ] HTTPS 链接可访问。
- [ ] Android Chrome 可打开。
- [ ] iPhone Safari 可打开。
- [ ] 可以添加到主屏幕。
- [ ] 主屏幕打开后页面正常。

数据：

- [ ] 本地存储正常。
- [ ] 迁移旧数据正常。
- [ ] 删除前有确认。
- [ ] 回收站有保留策略。
- [ ] 有导出备份计划。

文档：

- [ ] README 有安装依赖说明。
- [ ] README 有构建说明。
- [ ] README 有部署说明。
- [ ] README 有 iPhone 使用说明。
- [ ] README 有限制说明。

---

## 19. 后续增强建议

最值得优先做：

1. 导出 CSV / JSON。
2. 导入 JSON 备份。
3. 显示数据备份提醒。
4. 增加简单统计，比如月度出勤天数。
5. 增加备注字段。
6. 增加固定人员名或设备名。
7. 增加版本号展示。
8. 增加 PWA 更新提示。

如果需要多人/管理端：

- 增加后端数据库。
- 增加登录。
- 增加云同步。
- 增加管理员导出。
- 增加权限和隐私说明。

可选后端服务：

- Supabase
- Firebase
- Appwrite
- 自建 Node.js API
- Cloudflare Workers + D1

---

## 20. 推荐最小流程总结

如果只是做一个低成本给别人 iPhone 使用的本地考勤工具，推荐流程是：

```bash
npm install
npm run web
```

本地确认没问题后：

```bash
npm run pwa:build
```

然后：

1. 上传 `dist/` 到 Netlify / Cloudflare Pages / Vercel。
2. 获取 HTTPS 链接。
3. 发给 iPhone 用户。
4. 用户用 Safari 打开。
5. 用户添加到主屏幕。
6. 后续从主屏幕使用。

长期使用前，务必补上导出备份功能。
