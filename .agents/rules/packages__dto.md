---
trigger: model_decision
description: "packages/dto 共享契约约定。与 packages/dto/AGENTS.md 相同；那份文件已在上下文中时不要再读这一份。"
---

<!-- progressive-disclosure: generated from packages/dto/AGENTS.md -->

# packages/dto 共享契约约定

## 这个目录负责什么

- 维护前后端共享的 Zod schema、TypeScript 类型与纯数据转换（如 `base.ts`、`v2.ts`、`casting-time.ts`、`prompt-document.ts`）。

## 约束

- 仅依赖 `zod`，不引入 React、Fastify、Node I/O、数据库或排盘引擎依赖。
- TypeScript 使用 `NodeNext` 模块解析：包内相对导入必须显式带 `.js` 扩展名，公共符号统一通过 `src/index.ts` 导出。
- `package.json` 的 `exports` 指向 `./dist/index.js` 与 `./dist/index.d.ts`：改动 `src/` 后必须运行 `pnpm --filter @dongxuan/dto build`，否则 `apps/server`、`apps/web` 与测试仍读旧产物。
- 修改字段或 schema 后，需同步检查消费方并执行 `pnpm typecheck` 与 `pnpm test`。
