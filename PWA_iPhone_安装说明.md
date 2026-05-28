# PWA iPhone 安装说明

这一版可以作为 Web/PWA 使用，不需要 Apple Developer 付费账号。适合安装到别人的 iPhone 上做本地打卡记录。

## 重要限制

- 数据保存在对方 iPhone 的 Safari/PWA 本地存储中，不会自动同步到你的电脑。
- iPhone PWA 的后台通知能力有限，当前提醒更适合在 App 已打开时使用。
- GPS 需要 HTTPS 环境，并且用户同意定位权限；定位失败不会影响打卡。
- 如果用户清除 Safari 网站数据、删除 PWA 或更换手机，记录可能丢失。

## 本地开发预览

```bash
npm install
npm run web
```

启动后，用同一局域网内的 iPhone Safari 打开 Expo 给出的 Web 地址。

## 构建 PWA 静态文件

```bash
npm install
npm run pwa:build
```

构建产物会输出到 `dist/`。把 `dist/` 部署到支持 HTTPS 的静态网站服务上，例如 Cloudflare Pages、Vercel、Netlify、GitHub Pages 或自己的 HTTPS 服务器。

## 远程测试推荐方式

如果对方和你不在同一个地方，不要发 `http://192.168.x.x:8081` 这类本地地址。这个地址只能在同一局域网访问。

推荐流程：

1. 在你的电脑上运行 `npm run pwa:build`。
2. 把生成的 `dist/` 文件夹上传到 HTTPS 静态网站服务。
3. 把公网 HTTPS 链接发给对方。
4. 对方用 iPhone Safari 打开链接并添加到主屏幕。

## Expo tunnel 说明

临时远程预览可以尝试：

```bash
npx expo start --web --tunnel
```

但 tunnel 依赖 ngrok。如果出现下面的错误：

```text
CommandError: ngrok tunnel took too long to connect.
```

通常是 ngrok 网络连接超时、代理限制或所在网络环境不稳定，不代表项目代码有问题。此时不要继续纠结 tunnel，直接走 `npm run pwa:build` + HTTPS 部署会更稳定。

如果提示 `Port 8081 is being used by another process`，说明已经有一个 Expo/Metro 服务占用了端口。可以关闭之前的终端，或者同意使用 8082。端口占用和 ngrok 超时是两个不同问题。

## iPhone 安装方式

1. 在 iPhone 上用 Safari 打开部署后的 HTTPS 地址。
2. 点击 Safari 底部分享按钮。
3. 选择“添加到主屏幕”。
4. 从主屏幕打开 Attendance。

## 给别人使用前建议

- 先在你自己的浏览器上确认 Time-In、Time-Out、编辑、删除、恢复都正常。
- 部署后让对方先试用一天，确认 Safari 本地存储没有被系统或清理工具清掉。
- 长期使用前，建议再加“导出 CSV/JSON 备份”功能，避免本地数据丢失。
