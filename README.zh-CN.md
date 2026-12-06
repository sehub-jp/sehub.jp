# sehub.jp

[日本語](README.md) | 简体中文

SeHub.JP — 主站、文档站、工具站的 monorepo(pnpm workspace)。

| 应用 | 目录 | 域名 | 技术 | 开发端口 |
| --- | --- | --- | --- | --- |
| 主站 | `apps/www` | sehub.jp | Next.js | 3000 |
| 文档站 | `apps/doc` | doc.sehub.jp | Next.js + [Fumadocs](https://fumadocs.dev) | 3001 |
| 工具站 | `apps/tool` | tool.sehub.jp | Next.js | 3002 |

共享 UI 在 `packages/ui`(`@sehub/ui`),基于 [`@ui-sdk/react`](https://ui-sdk.dev),
样式使用 `@ui-sdk/core` 自带的默认主题(`layer.css` + `web.css`)。

## 开发

需要 Node.js >= 22.12 和 pnpm 10。

```bash
pnpm install
pnpm dev          # 同时启动三个站
pnpm dev:www      # 只启动主站
pnpm dev:doc      # 只启动文档站
pnpm dev:tool     # 只启动工具站
pnpm build        # 构建全部
pnpm lint
```

## 目录

```text
apps/
  www/    主站
  doc/    文档站,内容在 content/docs/(MDX)
  tool/   工具站,工具清单在 lib/tools.ts
packages/
  ui/     @sehub/ui:对 @ui-sdk/react 的封装与默认主题
```

## 约定

- **样式层级:** `www` 和 `tool` 的 `globals.css` 开头声明
  `@layer theme, base, ui-sdk, components, utilities;`,让 Tailwind 的 preflight 不会覆盖
  ui-sdk 主题,而 Tailwind 工具类仍可覆盖它。`@sehub/ui/styles.css` 必须在
  `@import "tailwindcss"` 之前引入。
- **新增组件:** 先阅读 `node_modules/@ui-sdk/react/docs/llms.txt`,在 `packages/ui` 中按需引出。
  ui-sdk 目前是 beta,版本固定为 `0.1.0-beta.24`,升级需手动处理。
- **`cacheComponents`:** `www` 和 `tool` 开启了该选项,预渲染阶段不能使用 `new Date()`
  等不稳定的值。
- **新增工具:** 在 `apps/tool/lib/tools.ts` 添加条目,做好后把 `ready` 设为 `true`,
  卡片会链接到 `/<slug>`。
- **外部链接:** 主站通过环境变量 `NEXT_PUBLIC_DOC_URL`、`NEXT_PUBLIC_TOOL_URL` 指向文档站和
  工具站(默认是线上域名)。

## 许可

[MIT](LICENSE)
