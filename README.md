# OlivaDiceTrpgLogRender

青果核心 TRPG 日志渲染器（现代化重构版）。

将跑团聊天日志粘贴到页面，自动识别玩家与发言，按玩家着色，生成预览和论坛 BBCode，并支持导出 TXT / DOC。

## 功能

- 自动识别 6 种日志格式：赵骰、溯洄/塔、塔、PC QQ、本渲染器输出、新版 PC QQ
- 玩家名称、玩家 ID、颜色、可见性可编辑
- 预览视图、论坛 BBCode 视图、回声工坊 RGL 视图切换
- 回声工坊 RGL：从青果检定文本生成 `<dice>` 动画，复制即可粘贴
- 行内编辑、删除单行
- 导出原始 TXT、Word 兼容 DOC（MHTML）
- 远程日志：URL hash `#serverIndex-fileId` 加载，CRC32 校验、剩余时间倒计时
- 显示选项：在线图片、框架代码、场外发言、发言时间、骰指令（localStorage 记忆）
- F9 沉浸模式、复制结果、图片灯箱
- 亮色 / 暗色主题切换，默认跟随系统，手动选择会记住
- “关于”对话框：版本、归属、AGPL-3.0 许可与仓库链接
- 大日志使用 Web Worker 解析，不阻塞界面

## 浏览器基线

构建产出 modern + legacy 双 bundle：

- modern：Chrome 64+ / Safari 12+ / Firefox 60+
- legacy：更老内核由 `@vitejs/plugin-legacy` + core-js 兜底
- React 19 官方不支持更老内核，旧设备降级不保证完整可用

## 开发

要求 Node.js 22+。

```bash
npm install
npm run dev
```

## 构建

```bash
npm run build        # 多文件站点 → dist/
npm run build:single # 单文件 HTML → dist-single/index.html
```

## 回声工坊导出

在“回声工坊”视图查看 RGL 文本，点击“复制结果”即可复制。支持青果默认模板中的标准技能、SAN、成长、对抗、队伍、奖励/惩罚骰，并为对应消息生成 `<dice>` 预设动画。

切换到回声工坊视图后，次级菜单可以勾选“添加语音合成标记”。开启后，非检定对白会追加 `{*}`，用于回声工坊的语音合成；检定消息不加标记。

限制：

- 目标回声工坊工程的角色表必须已经包含对白中的角色，否则打开时会报 `UndefName`。
- 暗检定没有出目和目标值，不会生成 `<dice>`。
- 自定义过 `msgCustom` 模板、与默认格式不一致的消息会降级为普通对白。
- 单条消息最多生成 4 个骰子。

## 测试

```bash
npm test          # Vitest 单元测试
npm run test:e2e  # Playwright E2E（首次需 npx playwright install chromium）
npm run golden    # 重新采集旧版黄金样本（读取 legacy/index.html）
```

## 发布

GitHub Actions 在 PR / push 时执行 lint、typecheck、单元测试、构建与 E2E，并上传 `dist/` 与 `dist-single/` artifact。

发布时手动将 `dist/` 上传到静态服务器；需要单文件离线版时取 `dist-single/index.html`。

## 目录

```
src/domain/       解析、过滤、BBCode、颜色、CRC32、文件名
src/remote/       远程日志加载与 hash 解析
src/export/       TXT / DOC(MHTML) / 回声工坊 RGL 导出
src/ui/           React 组件与导出样式
legacy/           旧版单文件页面（只读对照）
tests/            fixtures、golden、单元测试、E2E
```

## 旧版对照

`legacy/index.html` 复制自旧项目 `TrpgLogRender`（commit `b12218a`），仅用于黄金样本对照，不再修改。

`tests/golden/` 保存旧版对六种日志格式的实际输出，重构后的解析与 BBCode 生成需与之逐字符对齐。

## 版权

Copyright ©2021-2026 仑质 / OlivOS-Team

## License

AGPL-3.0，见 [LICENSE](./LICENSE)。
