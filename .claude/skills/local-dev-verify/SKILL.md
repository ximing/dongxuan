---
name: local-dev-verify
description: "在隔离的本地 PostgreSQL 容器中启动东玄前后端、管理后台预览进程并执行完整类型、UI、单元与集成测试验证。用户要本地运行、联调、后台预览或跑全量验证时使用。"
---

<!-- progressive-disclosure: claude-skill-mirror of .agents/skills/local-dev-verify/SKILL.md -->
# 本地隔离开发与验证

详细背景见 `docs/implementation-local.md`。所有步骤均指向隔离的本地 Docker PostgreSQL（`127.0.0.1:55439`），禁止连向远程或生产库。

## 1. 启动隔离数据库与依赖构建

```bash
pnpm install
pnpm --filter @dongxuan/dto build
pnpm dev:local:db
```

`compose.local.yml` 仅绑定 `127.0.0.1:55439`。需要停止数据库但保留测试数据时用 `docker compose -f compose.local.yml stop`，不要随意删除 named volume。

## 2. 启动前后端联调

前台启动（Ctrl-C 停止）：

```bash
pnpm dev:local:server
```

在另一终端启动前端（Vite 默认 `http://localhost:5192`，`/api` 转发到 `3041`）：

```bash
DONGXUAN_API_TARGET=http://127.0.0.1:3041 pnpm --filter @dongxuan/web dev
```

需要在任务结束后保留本地后端预览时，使用托管脚本（PID 与日志在忽略提交的 `apps/server/.runtime.local/`）：

```bash
node apps/server/scripts/local-env.mjs background
curl -fsS http://127.0.0.1:3041/health
node apps/server/scripts/local-env.mjs stop
```

本地脚本自动清空 OIDC 变量；测试账号请在本地登录页直接注册，不要引入开发鉴权绕过。

## 3. 全量验证检查单

改完代码后按顺序执行：

```bash
pnpm --filter @dongxuan/dto build
pnpm typecheck
pnpm build
pnpm test
pnpm test:local
```

- `pnpm typecheck` 已包含 `apps/web` 的 `pnpm check:ui`（禁止业务代码直接使用原生表单/弹窗标签）。
- `pnpm test` 运行 `dto` 构建、服务端 Vitest 单测和 `pnpm test:prompts`（前端 `node:test`）。
- `pnpm test:local` 会确保 `dongxuan-dev-pg` 中存在 `dongxuan_test`，以 `DONGXUAN_INTEGRATION=1` 运行完整 PostgreSQL 集成测试并清理本次测试账号。

## 4. 迁移与回填本地演练

```bash
node apps/server/scripts/local-env.mjs migrate
node apps/server/scripts/local-env.mjs backfill
```
