# sehub.jp

- apps/www (主站), apps/tool (工具站): Next.js; apps/doc (文档站): Fumadocs.
- UI: 使用 ui-sdk。使用前阅读 `node_modules/@ui-sdk/react/docs/llms.txt`;新建组件时再查 `core.md` 与 `rendering.md`。
- 共享的带样式封装放在 `packages/ui` (`@sehub/ui`),www 与 tool 通过它使用。
