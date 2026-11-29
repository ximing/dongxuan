# 东玄仓库约定

React 19 + Fastify 5 + PostgreSQL 18 单体（pnpm workspace，Node >= 22，pnpm 10）。业务围绕「命盘与快照、简单笔记、提示词模板」展开；紫微与八字已接入服务端计算，梅花仅保存原始草稿，奇门处于规划中。

## 架构基线

- 一张命盘就是一个人：称呼、关系、备注和出生资料都记在 `charts` 上，不新建独立人物表、客户/案例/回访工作台模型。
- 全部排盘与运限计算由服务端生成；前端不自行排星或起卦。生产代码不得读取 `docs/design` 原型数据或本机技能路径。
- 计算创建接口接受 `system: 'ziwei' | 'bazi'`，两体系在同一命盘下独立保存结果；梅花原始输入持久化独立于 `chart_snapshots`，不写成已计算快照，八字必须由独立服务端引擎计算，不能用紫微四柱替代。
- 本地开发和测试必须使用隔离 PostgreSQL 容器（`127.0.0.1:55439`），禁止指向远程或生产库；禁止提交 `.env`、密钥、数据库备份，或将它们打入 Docker 上下文。

## 常用命令

修改 `packages/dto` 后必须先重新构建 DTO，再执行检查、启动或测试：

```bash
pnpm --filter @dongxuan/dto build
pnpm typecheck
pnpm build
pnpm test
```

- `pnpm typecheck`：运行所有包的 TypeScript 类型检查，并在 `@dongxuan/web` 执行 `pnpm check:ui`。
- `pnpm test`：等价于 `pnpm --filter @dongxuan/dto build && pnpm --filter @dongxuan/server test && pnpm test:prompts`；服务端数据库集成测试默认跳过。
- 隔离本地库集成测试：先 `pnpm dev:local:db`，再 `pnpm test:local`（`node apps/server/scripts/local-env.mjs test`，会设置 `DONGXUAN_INTEGRATION=1` 并连接 `127.0.0.1:55439`）。
- 本地联调：`pnpm dev:local:db` → `pnpm dev:local:server` → 另一终端 `DONGXUAN_API_TARGET=http://127.0.0.1:3041 pnpm --filter @dongxuan/web dev`。

## 局部规则

这些目录另有专属约定。Codex 在仓库根启动时不会自动加载它们，改动对应目录时请阅读：

- `packages/dto/AGENTS.md`：共享契约与 Zod schema 约束
- `apps/server/AGENTS.md`：服务端分层、数据库写屏障、权限与紫微计算边界
- `apps/web/AGENTS.md`：前端统一 UI 控件、懒加载、状态服务与分页约定

## 项目技能

多步操作按需加载对应技能，不写进本文件：

- 本地隔离环境启动、后台预览与完整验证：`local-dev-verify`
- 生产发布、数据库版本化迁移、回填与恢复：`deploy-and-migrate`
