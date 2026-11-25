---
trigger: glob
globs: "apps/server/src/**/*.test.ts, apps/web/tests/**/*.test.ts"
description: "后端 Vitest 与前端 node:test 测试文件的运行边界、隔离库门控与清理约定。"
---

# 测试约定

- `apps/server/src/**/*.test.ts` 使用 Vitest（`pnpm --filter @dongxuan/server test`）；涉及 PostgreSQL 的集成测试必须以 `process.env.DONGXUAN_INTEGRATION === '1'` 门控，校验 `PG_HOST === '127.0.0.1'` 且 `PG_PORT === '55439'`，并在 `afterAll` 清理本次创建的测试账号及关联数据。
- `apps/web/tests/**/*.test.ts` 使用 `node:test` 与 `node:assert/strict`（通过仓库根 `pnpm test:prompts` 运行），不引入 Vitest；替换 `globalThis.fetch` 或 DOM 全局对象后必须在 `afterEach` 恢复原值。
- 测试数据一律使用合成样例，不得依赖个人真实出生资料、`docs/design` 夹具或本机外部技能路径。
- 改动 `packages/dto` 后先执行 `pnpm --filter @dongxuan/dto build` 再跑测试。
