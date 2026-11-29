# apps/server 服务端约定

## 这个目录负责什么

- Fastify API、账号认证与可选 OIDC、PostgreSQL 版本化迁移、紫微排盘/运限计算、提示词纯文本预览与梅花草稿持久化。

## 目录分工

- `src/domain/bazi/`：纯八字计算（锁定 lunar-typescript）、UTC+08:00 标准时间、显式日柱/起运流派；不得用紫微附带四柱代替。
- `src/domain/ziwei/`：纯紫微计算与文字输出（`iztro` + `lunar-lite`），禁止读写数据库或用户资料；`legacy.ts` 为冻结的旧版迁移重建器，禁止改动其既有输出语义。
- `src/v2/`：命盘、快照、笔记、提示词模板/预览、梅花草稿与游标分页接口。
- `src/auth/`：本地邮箱密码、Session/Cookie 与可选 Keycloak OIDC（五个 OIDC 变量全空时关闭、全有效时开启；不按同邮箱自动合并已有账号）。
- `src/db/`：连接池、Drizzle 表定义与版本化迁移；复合所有权外键、检查约束、基础快照部分唯一索引和写屏障触发器以 `src/db/migrate.ts` 中的 SQL 为准。
- `src/chart/`：过渡期旧 `/api/charts` 兼容层。

## 约束

- `charts` 表受 `charts_v2_write_barrier` 触发器保护：所有变更必须走 `src/v2/store.ts` 的 `transaction()`（事务内执行 `SET LOCAL dongxuan.snapshot_writer = 'v2'`），不要裸写 `charts`。
- 所有资源读写和外键关联必须校验当前账号 `user_id`（如 `owned()`）；无权访问的资源统一返回 404，不得通过笔记、摘要或预览绕过权限。
- 每张命盘每个术数仅允许一份当前 `kind = 'base'` 快照（`is_current`），历史基础盘保留；`view` 必须绑定同账号、同盘、同术数的基础 `base_snapshot_id`；`notes` 的 `chart_id` 与 `snapshot_id` 二选一；有笔记引用时拒绝删除（409），编辑校验 `revision` 冲突（409）。
- 视图保存必须校验服务端预览凭证与结果指纹，不接受客户端上传的计算结果。
- 提示词引擎仅做单次非递归纯文本替换，不使用 `eval` 或动态属性遍历，不得读取命盘 `remark` 或 `notes`。
- 列表接口支持 `?limit=1..100&cursor=...`，游标绑定账号与筛选条件；无分页参数请求保持兼容返回完整数组，不做 500 条截断。

## 验证命令

- 纯单元测试：`pnpm --filter @dongxuan/server test`（即 `vitest run`，未设置 `DONGXUAN_INTEGRATION=1` 时跳过集成测试）。
- 隔离库集成测试：`pnpm test:local`（仅允许连接 `127.0.0.1:55439`）。
- 迁移与回填演练：`node apps/server/scripts/local-env.mjs migrate`、`node apps/server/scripts/local-env.mjs backfill`。
