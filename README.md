# Lite Down · 轻下载

一个安静、顺手的 Chrome / Edge 下载管理器。接管浏览器下载列表，替换自带的下载页，在完成或中断时给出克制的提醒。

![Lite Down 弹窗预览](docs/popup-preview.png)

## 特性

- 独立下载页：总进度、实时速度、剩余时间、速度曲线，以及进行中 / 已完成 / 已中断分组
- 工具栏弹窗：按下载开始时间倒序排列，每个进行中任务显示实时速度，已完成任务显示完成时间；支持搜索、筛选、暂停 / 继续 / 取消 / 重试 / 定位 / 删除，底部一键清除完成与中断记录
- `Ctrl + J`（macOS 为 `⌘ J` / `⌘ ⇧ J`）在网页中唤出弹窗，`Alt + J` 全局打开管理页
- 完成 / 出错系统通知与合成提示音，可分别开关
- 文件被移动或删除后自动识别，点删除直接移除失效记录
- 支持「双击打开文件」，暖纸色 / 深墨色双主题与四套强调色
- 界面支持中文 / English；默认跟随浏览器界面语言，也可在设置中固定为中文或 English
- 可选「开始下载时自动弹出弹窗」，下载一开始就自动打开进度弹窗（Chrome / Edge 127+）
- 无账号、无网络请求、无统计，所有设置只保存在本地

## 安装

1. 打开 `chrome://extensions`（Edge 为 `edge://extensions`），开启「开发者模式」
2. 点击「加载已解压的扩展程序」，选择本项目根目录（包含 `manifest.json` 的那一层）
3. 建议将 Lite Down 固定到工具栏

要求 Chrome / Edge 109+。也可以直接下载 [LiteDown-1.6.6.zip](docs/LiteDown-1.6.6.zip) 解压后加载。

## 文档

完整的功能说明、快捷键、设置项与本地预览方式见 [docs/README.md](docs/README.md)。

## 目录

```
manifest.json      扩展清单
background.js      Service Worker：下载事件、通知、UI 接管
content.js         Ctrl + J / ⌘ J 快捷键拦截
popup.html/.css/.js  工具栏弹层
downloads.html/...   下载管理器页面
options.html/...     设置页
assets/            样式、脚本、图标
docs/              README、预览图、可安装 zip
```

当前版本 **1.6.6**。
